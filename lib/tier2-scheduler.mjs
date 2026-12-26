// lib/tier2-scheduler.mjs — Tier 2 統一並發排程、字數均衡分批、錯誤熔斷與串流掃描輔助（零外部相依）

export const BATCH_PROFILE_PARAMS = Object.freeze({
  thinking: Object.freeze({
    maxBatchSegs: 5,
    maxBatchChars: 1100,
    targetBatchChars: 680,
    preferSingleWave: true,
  }),
  balanced: Object.freeze({
    maxBatchSegs: 4,
    maxBatchChars: 750,
    targetBatchChars: 420,
    preferSingleWave: true,
  }),
  fast: Object.freeze({
    maxBatchSegs: 3,
    maxBatchChars: 520,
    targetBatchChars: 320,
    preferSingleWave: false,
  }),
})

function countSegChars(seg) {
  const effective = (seg?._editStrategy === 'sentence_window' && typeof seg?._editText === 'string' && seg._editText.trim())
    ? seg._editText
    : seg?.content
  const s = String(effective ?? '').trim()
  const hz = (s.match(/[\u4e00-\u9fff]/g) || []).length
  return hz > 0 ? hz : s.length
}

const SMART2_HARD_P0_SET = new Set([
  'paired_reversal', 'omitted_antithesis', 'flip_inversion', 'negated_opener',
  'ledger_metaphor', 'taxonomy_emotion', 'stray_english', 'speech_obj_defect',
  'syntax_translationese', 'vague_mystique_shell', 'detached_echo',
  'character_aphorism', 'chronicle_summary', 'negative_simile',
  'progressive_antithesis', 'anatomy_emotion_report',
])

function isComplexForSmart2(seg) {
  if (seg?._editStrategy === 'sentence_window') return false
  const findings = Array.isArray(seg?.findings) ? seg.findings : []
  const findingsCount = findings.length
  const hardP0Count = findings.filter((k) => SMART2_HARD_P0_SET.has(k)).length
  const hasDialogueAi = findings.includes('dialogue_ai_tone') || findings.includes('dialogue_banter_loop')
  if (hardP0Count >= 1 && findingsCount >= 2) return true
  if (findingsCount >= 2 && hasDialogueAi) return true
  if (countSegChars(seg) >= 260 && findingsCount >= 2) return true
  return false
}

/**
 * 任務難度分級思考閥門（依據 ICML 2025 arXiv:2412.21187 與 arXiv:2410.21333）
 * - auto_tiered：句級切片／單病灶輕段使用 low（避免 11~38s 過度審查磨平文采）；
 *                跨句結構重組或門控未過重試自動升至 medium；攔截存檔殘留 high/xhigh。
 * - fast_low：全面 low（僅重試升 medium）。
 * - manual：100% 沿用用戶手動設定。
 */
export function resolveTier2ReasoningEffort({
  policy = 'auto_tiered',
  configuredEffort = '',
  strategy = 'sentence_window',
  isRetry = false,
  isComplex = false,
} = {}) {
  const normPolicy = policy === 'fast_low' || policy === 'manual' ? policy : 'auto_tiered'
  const rawEffort = String(configuredEffort ?? '').trim().toLowerCase()
  if (normPolicy === 'manual') {
    return rawEffort
  }
  if (normPolicy === 'fast_low') {
    return isRetry ? 'medium' : 'low'
  }
  // auto_tiered
  if (isRetry) return 'medium'
  if (strategy === 'full_paragraph' && isComplex) return 'medium'
  if (strategy === 'sentence_window' && !isComplex) return 'low'
  return 'low'
}

/**
 * Best-of-N 批次溫度配置：複雜對白／硬性 P0 雙溫直覺採樣 [0.55, 0.90]。
 */
export function getTier2BatchTemperatures(nBatch = 1, { hasComplexDialogue = false } = {}) {
  const n = Math.max(1, Math.min(3, Math.round(Number(nBatch) || 1)))
  if (n === 1) return [undefined]
  if (n === 2) {
    return hasComplexDialogue ? [0.55, 0.9] : [0.35, 0.72]
  }
  return [0.35, 0.65, 0.9]
}

/**
 * 依模型推理強度與實測延遲決定切批策略檔位：
 * - thinking：高推理/高 TTFT（如 qwen3.8-flash 思考開高），優先壓低波次
 * - fast：低 TTFT 快模型，切小批最大化並行解碼
 * - balanced：預設通用平衡檔
 */
export function resolveBatchProfile({ reasoningEffort = '', observed = null } = {}) {
  const eff = String(reasoningEffort ?? '').trim().toLowerCase()
  if (eff === 'high' || eff === 'medium' || eff === 'xhigh') {
    return 'thinking'
  }
  if (observed && (observed.emaReasoningMs >= 1500 || observed.emaTtftMs >= 3000)) {
    return 'thinking'
  }
  if (observed && observed.samples >= 2 && observed.emaTtftMs < 2000 && observed.emaReasoningMs < 500) {
    return 'fast'
  }
  return 'balanced'
}

/**
 * LPT 字數預算均衡分批 + Best-of-N (`smart_2`) 複雜度分桶隔離
 */
export function planTier2Batches(segs = [], { concurrency = 3, profile = 'balanced', bestOfNMode = '1' } = {}) {
  const list = Array.isArray(segs) ? segs : []
  if (!list.length) return []

  const params = BATCH_PROFILE_PARAMS[profile] || BATCH_PROFILE_PARAMS.balanced
  const capConcurrency = Math.max(1, Math.round(Number(concurrency) || 3))

  const packBucket = (bucket, nBatch) => {
    if (!bucket.length) return []
    if (bucket.length === 1) {
      return [{ segs: [...bucket], nBatch, totalChars: countSegChars(bucket[0]), isSingle: true }]
    }
    const totalChars = bucket.reduce((sum, s) => sum + countSegChars(s), 0)
    // 小輪次（<=3 段且字數不超目標）維持單批，避免無謂拆批多付 System Prompt
    if (bucket.length <= 3 && totalChars <= params.targetBatchChars) {
      return [{ segs: [...bucket], nBatch, totalChars, isSingle: false }]
    }

    const minK = Math.max(
      Math.ceil(bucket.length / params.maxBatchSegs),
      Math.ceil(totalChars / params.maxBatchChars)
    )
    const targetK = Math.max(1, Math.ceil(totalChars / params.targetBatchChars))
    const waveSlots = Math.max(1, Math.floor(capConcurrency / Math.max(1, nBatch)))
    const minParallelK = bucket.length >= 9
      ? Math.min(waveSlots, 3)
      : (bucket.length >= 4 ? Math.min(waveSlots, 2) : 1)

    let k
    if (params.preferSingleWave && minK <= waveSlots) {
      k = Math.min(waveSlots, Math.max(minK, minParallelK, Math.min(targetK, bucket.length)))
    } else {
      k = Math.max(minK, minParallelK, Math.min(targetK, bucket.length))
    }
    k = Math.max(1, Math.min(k, bucket.length))

    const bins = Array.from({ length: k }, () => ({ segs: [], totalChars: 0 }))
    const sorted = [...bucket].sort((a, b) => countSegChars(b) - countSegChars(a) || (a.num || 0) - (b.num || 0))

    for (const seg of sorted) {
      const sc = countSegChars(seg)
      let bestBin = null
      for (const bin of bins) {
        if (bin.segs.length >= params.maxBatchSegs) continue
        if (bin.segs.length > 0 && bin.totalChars + sc > params.maxBatchChars) continue
        if (!bestBin || bin.totalChars < bestBin.totalChars) bestBin = bin
      }
      if (!bestBin) {
        for (const bin of bins) {
          if (bin.segs.length >= params.maxBatchSegs) continue
          if (!bestBin || bin.totalChars < bestBin.totalChars) bestBin = bin
        }
      }
      if (!bestBin) {
        bestBin = { segs: [], totalChars: 0 }
        bins.push(bestBin)
      }
      bestBin.segs.push(seg)
      bestBin.totalChars += sc
    }

    return bins
      .filter((b) => b.segs.length > 0)
      .map((b) => {
        b.segs.sort((a, b2) => (a.num || 0) - (b2.num || 0))
        return {
          segs: b.segs,
          nBatch,
          totalChars: b.totalChars,
          isSingle: b.segs.length === 1,
        }
      })
      .sort((a, b) => b.totalChars - a.totalChars)
  }

  if (bestOfNMode === 'smart_2') {
    const complexSegs = list.filter(isComplexForSmart2)
    const normalSegs = list.filter((s) => !isComplexForSmart2(s))
    if (complexSegs.length > 0 && normalSegs.length > 0) {
      return [
        ...packBucket(complexSegs, 2),
        ...packBucket(normalSegs, 1),
      ].sort((a, b) => (b.totalChars * b.nBatch) - (a.totalChars * a.nBatch))
    }
    return packBucket(list, complexSegs.length > 0 ? 2 : 1)
  }

  const uniformN = bestOfNMode === '3' ? 3 : (bestOfNMode === '2' ? 2 : 1)
  return packBucket(list, uniformN)
}

/**
 * 全域總請求數閘道（單槽 Semaphore + 溫和漸降 429 AIMD 自適應限流與退避）
 */
export function createConcurrencyGate({
  maxInFlight = 4,
  minInFlight = 1,
  signal = null,
  now = () => Date.now(),
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  random = () => Math.random(),
} = {}) {
  const ceiling = Math.max(1, Math.min(6, Math.round(Number(maxInFlight) || 4)))
  const floor = Math.max(1, Math.min(ceiling, Math.round(Number(minInFlight) || 1)))
  let currentLimit = ceiling
  let inFlight = 0
  let peakInFlight = 0
  let cleanStreak = 0
  let consecutive429s = 0
  let backoffUntil = 0
  let closed = false
  let closeReason = null
  let backoffTimer = null
  let backoffTimerDue = 0
  const waiters = []

  const isAborted = () => closed || Boolean(signal?.aborted)

  const abortErr = () => {
    if (closeReason instanceof Error) return closeReason
    if (signal?.reason instanceof Error) return signal.reason
    const msg = String(closeReason || signal?.reason || 'aborted')
    return Object.assign(new Error(msg), { name: 'AbortError' })
  }

  const clearBackoffTimer = () => {
    if (backoffTimer !== null) {
      clearTimer(backoffTimer)
      backoffTimer = null
      backoffTimerDue = 0
    }
  }

  const rejectAllWaiters = () => {
    if (!waiters.length) return
    const err = abortErr()
    const pending = waiters.splice(0, waiters.length)
    for (const w of pending) w.reject(err)
  }

  const scheduleBackoffDrain = () => {
    if (isAborted() || waiters.length === 0) {
      clearBackoffTimer()
      return
    }
    const waitMs = backoffUntil - now()
    if (waitMs <= 0) {
      clearBackoffTimer()
      return
    }
    if (backoffTimer !== null && backoffTimerDue >= backoffUntil) return
    clearBackoffTimer()
    backoffTimerDue = backoffUntil
    backoffTimer = setTimer(() => {
      backoffTimer = null
      backoffTimerDue = 0
      drain()
    }, Math.max(1, Math.min(2000, waitMs)))
  }

  const drain = () => {
    if (isAborted()) {
      clearBackoffTimer()
      rejectAllWaiters()
      return
    }
    if (waiters.length === 0 || inFlight >= currentLimit) return
    if (backoffUntil - now() > 0) {
      scheduleBackoffDrain()
      return
    }
    clearBackoffTimer()
    while (waiters.length > 0 && inFlight < currentLimit) {
      if (isAborted()) {
        rejectAllWaiters()
        return
      }
      if (backoffUntil - now() > 0) {
        scheduleBackoffDrain()
        return
      }
      const next = waiters.shift()
      inFlight += 1
      if (inFlight > peakInFlight) peakInFlight = inFlight
      next.resolve()
    }
  }

  if (signal && !signal.aborted) {
    signal.addEventListener('abort', () => {
      clearBackoffTimer()
      rejectAllWaiters()
    }, { once: true })
  }

  const acquire = () => {
    if (isAborted()) return Promise.reject(abortErr())
    if (waiters.length === 0 && inFlight < currentLimit && backoffUntil - now() <= 0) {
      inFlight += 1
      if (inFlight > peakInFlight) peakInFlight = inFlight
      return Promise.resolve()
    }
    return new Promise((resolve, reject) => {
      waiters.push({ resolve, reject })
      drain()
    })
  }

  const release = () => {
    inFlight = Math.max(0, inFlight - 1)
    drain()
  }

  const abort = (reason) => {
    if (closed) return
    closed = true
    closeReason = reason instanceof Error
      ? reason
      : Object.assign(new Error(String(reason || 'gate-aborted')), { name: 'AbortError' })
    clearBackoffTimer()
    rejectAllWaiters()
  }

  return {
    async run(fn, hooks = {}) {
      await acquire()
      try {
        if (isAborted()) throw abortErr()
        return await fn()
      } catch (err) {
        if (typeof hooks?.onError === 'function') {
          try { hooks.onError(err) } catch { /* ignore hook error */ }
        }
        throw err
      } finally {
        release()
      }
    },
    abort,
    close(reason) {
      abort(reason)
    },
    onRateLimit(attempt = 1) {
      cleanStreak = 0
      consecutive429s += 1
      if (consecutive429s === 1) {
        currentLimit = Math.max(floor, currentLimit - 1)
      } else {
        currentLimit = Math.max(floor, Math.floor(currentLimit / 2))
      }
      const baseDelay = Math.min(2000, 80 * Math.pow(2, Math.max(0, attempt - 1)))
      const jitter = Math.floor(random() * 50)
      backoffUntil = Math.max(backoffUntil, now() + baseDelay + jitter)
      if (waiters.length > 0 && backoffUntil - now() > 0) {
        scheduleBackoffDrain()
      }
    },
    onSuccess() {
      consecutive429s = 0
      cleanStreak += 1
      if (cleanStreak >= 3 && currentLimit < ceiling) {
        currentLimit += 1
        cleanStreak = 0
        drain()
      }
    },
    stats() {
      return {
        peakInFlight,
        currentLimit,
        maxInFlight: ceiling,
        backoffUntil,
        aborted: isAborted(),
        waiting: waiters.length,
      }
    },
  }
}

/**
 * 批次錯誤降級策略：致命全域錯誤立刻短路，不灌爆單段 fallback
 */
export function classifyBatchFallbackPolicy(errInfo, { aborted = false } = {}) {
  const code = errInfo?.code || ''
  if (aborted || code === 'REQUEST_ABORTED' || code === 'AUTH_FAILED' || code === 'QUOTA_EXCEEDED' || code === 'MODEL_GONE' || code === 'REASONING_ONLY') {
    return 'abort_turn'
  }
  if (code === 'RATE_LIMITED') {
    return 'retry_with_backoff'
  }
  return 'isolate_singles'
}

/**
 * 判斷錯誤是否屬於「模型不支援工具調用 / 工具格式無效」（可安全熔斷至文字通道）
 */
export function isToolCapabilityError(err) {
  const code = err?.autoproofError?.code || ''
  if (['REQUEST_ABORTED', 'AUTH_FAILED', 'QUOTA_EXCEEDED', 'MODEL_GONE', 'CONTENT_FILTERED', 'RATE_LIMITED', 'REASONING_ONLY', 'EARLY_REFUSAL', 'EARLY_ABORT'].includes(code)) {
    return false
  }
  const msg = String(err?.message || err || '')
  return /(?:模型未調用 submit_proofread|submit_proofread|tool|function|unsupported|not supported|invalid.*schema|json)/i.test(msg)
}

/**
 * 跨輪有界模型延遲與工具能力追蹤器（EMA 移動平均 + 工具不支援短期熔斷）
 */
export function createModelLatencyTracker({ maxEntries = 32, toolFallbackTtlMs = 30 * 60 * 1000, rateLimitTtlMs = 10 * 60 * 1000 } = {}) {
  const stats = new Map()
  const toolUnsupported = new Map()
  const rateLimitCaps = new Map()

  const touchSet = (map, key, val) => {
    if (map.has(key)) map.delete(key)
    map.set(key, val)
    while (map.size > maxEntries) {
      const oldest = map.keys().next().value
      if (oldest === undefined) break
      map.delete(oldest)
    }
  }

  return {
    record(key, { ttftMs = 0, reasoningMs = 0 } = {}) {
      if (!key) return
      const prev = stats.get(key)
      const alpha = 0.35
      if (!prev) {
        touchSet(stats, key, {
          emaTtftMs: Math.max(0, Number(ttftMs) || 0),
          emaReasoningMs: Math.max(0, Number(reasoningMs) || 0),
          samples: 1,
        })
      } else {
        touchSet(stats, key, {
          emaTtftMs: Math.round(prev.emaTtftMs * (1 - alpha) + (Number(ttftMs) || 0) * alpha),
          emaReasoningMs: Math.round(prev.emaReasoningMs * (1 - alpha) + (Number(reasoningMs) || 0) * alpha),
          samples: prev.samples + 1,
        })
      }
    },
    get(key) {
      return key ? (stats.get(key) || null) : null
    },
    markToolUnsupported(modelKey) {
      if (!modelKey) return
      touchSet(toolUnsupported, modelKey, Date.now() + toolFallbackTtlMs)
    },
    isToolUnsupported(modelKey) {
      if (!modelKey) return false
      const exp = toolUnsupported.get(modelKey)
      if (!exp) return false
      if (Date.now() > exp) {
        toolUnsupported.delete(modelKey)
        return false
      }
      return true
    },
    noteRateLimitCap(modelKey, cap) {
      if (!modelKey || !Number.isFinite(cap)) return
      touchSet(rateLimitCaps, modelKey, { cap: Math.max(1, Math.round(cap)), exp: Date.now() + rateLimitTtlMs })
    },
    getRateLimitCap(modelKey) {
      if (!modelKey) return null
      const entry = rateLimitCaps.get(modelKey)
      if (!entry) return null
      if (Date.now() > entry.exp) {
        rateLimitCaps.delete(modelKey)
        return null
      }
      return entry.cap
    },
  }
}

export const KEEP_SENTINEL = '<<<KEEP>>>'

export function isKeepSentinel(text) {
  return /^(?:<<<\s*KEEP\s*>>>|=KEEP)$/i.test(String(text ?? '').trim())
}

/**
 * 串流中段掃描器：當批次輸出已寫到下一段開頭標記時，立刻切出前一段正文供提早驗收或派發兜底
 */
export function createBatchStreamScanner(batch = [], useSentinel = false, onSegmentReady = null) {
  if (!Array.isArray(batch) || batch.length < 2 || typeof onSegmentReady !== 'function') {
    return () => {}
  }
  const segByNum = new Map()
  const nums = []
  for (const seg of batch) {
    const n = Number(seg?.num)
    if (n > 0) {
      segByNum.set(n, seg)
      nums.push(n)
    }
  }
  if (nums.length < 2) return () => {}
  const numsAlt = nums.join('|')
  const headerRe = useSentinel
    ? new RegExp(`(?:^|\\n)\\s*<<<\\s*SEG_\\s*(${numsAlt})\\s*>>>\\s*`, 'g')
    : new RegExp(`(?:^|\\n)\\s*(?:<<<\\s*SEG_\\s*(${numsAlt})\\s*>>>|\\[\\s*(${numsAlt})\\s*\\]|【第\\s*(${numsAlt})\\s*段】|SEG_(${numsAlt}):)\\s*`, 'g')
  const emitted = new Set()

  return (_delta, accText) => {
    const text = String(accText ?? '')
    if (!text) return
    headerRe.lastIndex = 0
    const headers = []
    let m
    while ((m = headerRe.exec(text)) !== null) {
      const num = Number(m[1] || m[2] || m[3] || m[4])
      if (num > 0) {
        headers.push({
          num,
          matchIndex: m.index,
          bodyStart: m.index + m[0].length,
        })
      }
    }
    if (headers.length < 2) return
    for (let i = 0; i < headers.length - 1; i++) {
      const cur = headers[i]
      if (emitted.has(cur.num)) continue
      const seg = segByNum.get(cur.num)
      if (!seg) continue
      emitted.add(cur.num)
      const body = text.slice(cur.bodyStart, headers[i + 1].matchIndex).trim()
      onSegmentReady({ seg, body })
    }
  }
}

/**
 * 串流失控早停守衛：僅在極度確定的膨脹失控或非引號開頭拒答時提前中止串流
 */
export function createStreamAbortGuard({ origText = '', isBatch = false, maxTotalOrigChars = 0, isRefusalFn = null } = {}) {
  const origTrim = String(origText ?? '').trim()
  const maxAllowedChars = isBatch
    ? Math.max(1200, Math.round(maxTotalOrigChars * 2.5))
    : Math.max(500, Math.round(origTrim.length * 2.5))

  return ({ text = '' } = {}) => {
    const cur = String(text ?? '')
    if (!cur) return ''
    if (cur.length > maxAllowedChars) {
      return 'runaway-expansion'
    }
    if (!isBatch && typeof isRefusalFn === 'function') {
      const trimmed = cur.trim()
      if (trimmed.length >= 24 && !/^[「『“"]/.test(trimmed) && isRefusalFn(trimmed, origTrim)) {
        return 'early-refusal'
      }
    }
    return ''
  }
}
