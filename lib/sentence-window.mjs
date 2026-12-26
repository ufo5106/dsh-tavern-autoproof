// lib/sentence-window.mjs — 宿主錨定句級切片隔離與引號安全原位拼接引擎（零外部相依）
// 依據：Aider-AI/aider Edit Format Benchmark（短區塊 whole 格式 >99% 遵從率）
//       CoEdIT (EMNLP Findings 2023, arXiv:2305.09857) 句級指令編修架構
//       sam-paech/antislop-sampler 局部回溯保護

export const STRUCTURAL_FULL_PARA_KEYS = Object.freeze(new Set([
  'action_chain',
  'chronicle_summary',
  'pov_leak',
  'isomorphic_rhythm',
  'list_prefix_run',
  'dialogue_banter_loop',
  'adjacent_restatement',
  'clause_overload',
]))

const OPEN_TO_CLOSE = Object.freeze({
  '「': '」',
  '『': '』',
  '“': '”',
  '‘': '’',
  '（': '）',
  '(': ')',
})

const CLOSE_SET = new Set(Object.values(OPEN_TO_CLOSE))

const TERMINAL_PUNCT = new Set(['。', '！', '？', '!', '?'])

function countHanzi(s) {
  return (String(s ?? '').match(/[\u4e00-\u9fff]/g) || []).length
}

function countPairBalance(text, openCh, closeCh) {
  let open = 0
  let close = 0
  for (const ch of String(text ?? '')) {
    if (ch === openCh) open += 1
    else if (ch === closeCh) close += 1
  }
  return { open, close, diff: open - close }
}

/**
 * 逐字元引號／括號深度感知安全分句器。
 * 嚴格滿足位元組守恆不變量：sentences.map(s => s.raw).join('') === paragraph
 */
export function splitQuoteSafeSentences(paragraph = '') {
  const src = String(paragraph ?? '')
  if (!src) return []

  // 若段落內存在偶數個 ASCII 雙引號才將其視為成對引號，避免單一未閉合引號吞沒整段
  let straightQuoteCount = 0
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '"') straightQuoteCount += 1
  }
  const trackStraightQuote = straightQuoteCount >= 2 && straightQuoteCount % 2 === 0

  const stack = []
  let inStraightQuote = false
  const sentences = []
  let start = 0
  let i = 0

  while (i < src.length) {
    const ch = src[i]

    if (trackStraightQuote && ch === '"') {
      inStraightQuote = !inStraightQuote
      i += 1
      continue
    }

    if (!inStraightQuote) {
      if (Object.prototype.hasOwnProperty.call(OPEN_TO_CLOSE, ch)) {
        stack.push(OPEN_TO_CLOSE[ch])
        i += 1
        continue
      }
      if (CLOSE_SET.has(ch) && stack.length > 0) {
        // 容許跨層異常未閉合時安全收斂
        const matchIdx = stack.lastIndexOf(ch)
        if (matchIdx !== -1) {
          stack.splice(matchIdx, 1)
        }
        i += 1
        continue
      }
    }

    if (stack.length === 0 && !inStraightQuote) {
      let termLen = 0
      if (TERMINAL_PUNCT.has(ch)) {
        termLen = 1
        // 吞併連用的句末標點（如 ？！、！！、……）
        while (i + termLen < src.length && TERMINAL_PUNCT.has(src[i + termLen])) {
          termLen += 1
        }
      } else if (ch === '…' && src[i + 1] === '…') {
        let k = 2
        while (src[i + k] === '…') k += 1
        // 若省略號後面緊接空白／換行／非續接漢字且段落仍有後續句子，視為句末
        const nextCh = src[i + k]
        if (nextCh === undefined || nextCh === '\n' || nextCh === '\r' || nextCh === ' ' || nextCh === '\t') {
          termLen = k
        }
      } else if (ch === '.' && src[i + 1] === '.' && src[i + 2] === '.') {
        let k = 3
        while (src[i + k] === '.') k += 1
        const nextCh = src[i + k]
        if (nextCh === undefined || nextCh === '\n' || nextCh === '\r' || nextCh === ' ' || nextCh === '\t') {
          termLen = k
        }
      }

      if (termLen > 0) {
        let end = i + termLen
        // 吸收緊跟在句末標點後的閉合引號／括號
        while (end < src.length && (CLOSE_SET.has(src[end]) || (trackStraightQuote && src[end] === '"'))) {
          end += 1
        }
        // 吸收句末後的水平空白或 CRLF / LF 換行（維持下一句起點乾淨，且拼接零損失）
        while (end < src.length && (src[end] === ' ' || src[end] === '\t')) {
          end += 1
        }
        if (end < src.length && src[end] === '\r' && src[end + 1] === '\n') {
          end += 2
        } else if (end < src.length && (src[end] === '\n' || src[end] === '\r')) {
          end += 1
        }
        const raw = src.slice(start, end)
        sentences.push({
          index: sentences.length,
          start,
          end,
          raw,
          hanzi: countHanzi(raw),
        })
        start = end
        i = end
        continue
      }
    }

    i += 1
  }

  if (start < src.length) {
    const raw = src.slice(start)
    sentences.push({
      index: sentences.length,
      start,
      end: src.length,
      raw,
      hanzi: countHanzi(raw),
    })
  }

  return sentences
}

function makeFullParaPlan(content) {
  const src = String(content ?? '')
  return {
    strategy: 'full_paragraph',
    editText: src,
    lockedPrefix: '',
    lockedSuffix: '',
    contextBefore: '',
    contextAfter: '',
    windowStart: 0,
    windowEnd: src.length,
    sentenceCount: 0,
    targetSentenceCount: 0,
    savingsRatio: 0,
  }
}

/**
 * 宿主錨定句級切片隔離規劃器。
 * 僅在長段（>=minChars、>=minSentences）且不含跨句結構病灶時，鎖死無辜乾淨句，僅送修病灶句窗。
 */
export function planSentenceWindowIsolation(seg, options = {}) {
  const content = String(seg?.content ?? '')
  const strategy = options.strategy || 'auto'
  if (!content || strategy === 'full_paragraph' || strategy === 'full') {
    return makeFullParaPlan(content)
  }

  const minChars = Number.isFinite(Number(options.minChars)) ? Number(options.minChars) : 110
  const minSentences = Number.isFinite(Number(options.minSentences)) ? Number(options.minSentences) : 3
  const maxTargetRatio = Number.isFinite(Number(options.maxTargetRatio)) ? Number(options.maxTargetRatio) : 0.55

  const findings = Array.isArray(seg?.findings) ? seg.findings : []
  if (findings.some((k) => STRUCTURAL_FULL_PARA_KEYS.has(k))) {
    return makeFullParaPlan(content)
  }
  if (countHanzi(content) < minChars && content.trim().length < minChars) {
    return makeFullParaPlan(content)
  }

  const sentences = splitQuoteSafeSentences(content)
  if (sentences.length < minSentences) {
    return makeFullParaPlan(content)
  }

  const rawSnippets = Array.isArray(seg?._targetSnippets) ? seg._targetSnippets : []
  const snippets = rawSnippets
    .map((s) => String(s || '').trim())
    .filter((s) => s.length >= 2)
  const matchSentenceFn = typeof options.matchSentenceFn === 'function' ? options.matchSentenceFn : null

  const hitIndexes = []
  for (let i = 0; i < sentences.length; i++) {
    const sRaw = sentences[i].raw
    const matchedBySnippet = snippets.some((sn) => sRaw.includes(sn))
    const matchedByFn = !matchedBySnippet && matchSentenceFn ? Boolean(matchSentenceFn(sRaw, i, sentences)) : false
    if (matchedBySnippet || matchedByFn) {
      hitIndexes.push(i)
    }
  }

  // 處理跨句邊界的 snippet：若無單句命中但整段有命中，退回整段重組
  if (!hitIndexes.length) {
    return makeFullParaPlan(content)
  }

  const firstIdx = hitIndexes[0]
  const lastIdx = hitIndexes[hitIndexes.length - 1]
  if (firstIdx === 0 && lastIdx === sentences.length - 1) {
    return makeFullParaPlan(content)
  }

  const windowStart = sentences[firstIdx].start
  const windowEnd = sentences[lastIdx].end
  const windowRaw = content.slice(windowStart, windowEnd)
  const ratio = windowRaw.length / Math.max(1, content.length)

  if (ratio > maxTargetRatio) {
    return makeFullParaPlan(content)
  }

  return {
    strategy: 'sentence_window',
    editText: windowRaw,
    lockedPrefix: content.slice(0, windowStart),
    lockedSuffix: content.slice(windowEnd),
    contextBefore: firstIdx > 0 ? sentences[firstIdx - 1].raw.trim() : '',
    contextAfter: lastIdx + 1 < sentences.length ? sentences[lastIdx + 1].raw.trim() : '',
    windowStart,
    windowEnd,
    sentenceCount: sentences.length,
    targetSentenceCount: lastIdx - firstIdx + 1,
    savingsRatio: Number((1 - ratio).toFixed(3)),
  }
}

/**
 * 原位切片拼接（嚴格使用 .slice() / 字串相加，絕不使用 String.prototype.replace，徹底免疫 $& / $$ / $1 污染）。
 */
export function spliceSentenceWindow(windowPlan, rewrittenWindow) {
  const nextRaw = String(rewrittenWindow ?? '')
  if (!windowPlan || windowPlan.strategy !== 'sentence_window') {
    return { ok: true, text: nextRaw, reason: '' }
  }

  const origWin = String(windowPlan.editText ?? '')
  const origTrim = origWin.trim()
  let cleanWin = nextRaw.trim()
  if (!cleanWin) {
    return { ok: false, text: '', reason: 'window-empty' }
  }

  // 對齊原句窗首尾空白與換行對稱性
  const leadWs = origWin.match(/^[ \t]*/)?.[0] || ''
  const trailWs = origWin.match(/[ \t]*\r?\n?$/)?.[0] || ''
  // 若模型多加或漏掉句窗原本不含的尾巴換行，精準還原
  cleanWin = cleanWin.replace(/\r?\n+$/, '')
  const assembled = `${leadWs}${cleanWin}${trailWs}`

  // 校驗成對引號平衡（允許原本就不平衡的輸入維持同樣差值）
  const quotePairs = [
    ['「', '」'],
    ['『', '』'],
    ['“', '”'],
  ]
  for (const [openCh, closeCh] of quotePairs) {
    const origBal = countPairBalance(origTrim, openCh, closeCh)
    const nextBal = countPairBalance(cleanWin, openCh, closeCh)
    if (Math.abs(nextBal.diff - origBal.diff) > 0 && Math.abs(nextBal.diff) >= 1) {
      return { ok: false, text: '', reason: 'window-quote-imbalance' }
    }
  }

  const text = `${windowPlan.lockedPrefix}${assembled}${windowPlan.lockedSuffix}`
  return { ok: true, text, reason: '' }
}
