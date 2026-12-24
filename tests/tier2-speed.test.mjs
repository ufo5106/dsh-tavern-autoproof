import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  parseBatchOutput,
  numberedSegments,
  diffProtected,
  diffTags,
} from '../index.mjs'
import {
  calcAiConcentration,
  isModelRefusalText,
} from '../lib/local-rules.mjs'
import {
  resolveBatchProfile,
  planTier2Batches,
  createConcurrencyGate,
  classifyBatchFallbackPolicy,
  isToolCapabilityError,
  createModelLatencyTracker,
  KEEP_SENTINEL,
  isKeepSentinel,
  createBatchStreamScanner,
  createStreamAbortGuard,
} from '../lib/tier2-scheduler.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function createHarness({
  initialText = '',
  settings = {},
  bgModel = { provider: 'mock', model: 'qwen3.8-flash', reasoningEffort: 'high' },
  card = { name: '測試角色', description: '繁體敘事測試卡。' },
  streamFn,
  prepareCallFn = null,
  editTurnFn = null,
  versionSignalFn = null,
} = {}) {
  const handlers = new Map()
  let curText = initialText
  let curVer = 'v1'
  let curTurn = 1
  const turnData = new Map()
  const editCalls = []

  const ctx = {
    _disableLog: true,
    llm: {
      async prepareCall(cfg, signal) {
        if (typeof prepareCallFn === 'function') return await prepareCallFn(cfg, signal)
        return {
          config: { ...cfg },
          async *stream(req) {
            yield* streamFn(req, signal)
          },
        }
      },
    },
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return bgModel },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: 'standard',
          script: 'trad',
          tier2BatchMode: 'batch',
          tier2Concurrency: 4,
          metaLeakGuard: 'clean',
          preCleanFillers: true,
          targetedFeedback: true,
          contrastiveExemplars: true,
          hallucinationGuard: 'strict',
          ...settings,
        }
      },
      async getCard() { return card },
      async getTurnState() { return { turn: curTurn } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
      async readTurnData({ gameId, turn }) { return turnData.get(`${gameId}:${turn}`) || null },
      async saveTurnData({ gameId, turn, data }) { turnData.set(`${gameId}:${turn}`, { data }) },
      async editTurn(payload) {
        editCalls.push(payload)
        if (typeof editTurnFn === 'function') return await editTurnFn(payload, (t, v) => { curText = t; curVer = v })
        curText = payload.text
        curVer = 'v_' + (editCalls.length + 1)
        return { textVersion: curVer, text: curText }
      },
      ...(versionSignalFn ? { versionSignal: versionSignalFn } : {}),
    },
  }

  apply(ctx)
  return {
    handlers,
    getText: () => curText,
    setText: (t, v = 'v_ext') => { curText = t; curVer = v },
    getVer: () => curVer,
    setTurn: (t) => { curTurn = t },
    editCalls,
  }
}

function getPromptUser(req) {
  const c = req?.messages?.[0]?.content
  return Array.isArray(c) ? c.map((x) => x?.text || '').join('') : String(c || '')
}

// =====================================================================
// 維度一：速度與自適應切批排程驗證
// =====================================================================

test('維度1a：resolveBatchProfile 與 planTier2Batches 自適應分批、LPT 均衡與單波次策略', () => {
  assert.equal(resolveBatchProfile({ reasoningEffort: 'high' }), 'thinking')
  assert.equal(resolveBatchProfile({ reasoningEffort: 'medium' }), 'thinking')
  assert.equal(resolveBatchProfile({ observed: { emaReasoningMs: 2000, emaTtftMs: 800, samples: 1 } }), 'thinking')
  assert.equal(resolveBatchProfile({ observed: { emaReasoningMs: 0, emaTtftMs: 700, samples: 3 } }), 'fast')
  assert.equal(resolveBatchProfile({}), 'balanced')

  // 小輪次（2-3 短段）保持 1 批不無謂拆分
  const shortSegs = [
    { num: 1, content: '這不是錯，而是選擇。'.repeat(3), findings: ['paired_reversal'] },
    { num: 2, content: '他點了點頭，點頭的幅度極小。'.repeat(2), findings: ['action_inflation'] },
  ]
  const shortPlan = planTier2Batches(shortSegs, { concurrency: 4, profile: 'thinking', bestOfNMode: '1' })
  assert.equal(shortPlan.length, 1)
  assert.equal(shortPlan[0].segs.length, 2)

  // thinking 6 段不應縮成 1 批，應拆成 2 批並行
  const sixSegs = Array.from({ length: 6 }, (_, i) => ({
    num: i + 1,
    content: '屋裡的燈還亮著，這不是他的錯而是局勢逼人。'.repeat(3),
    findings: ['paired_reversal'],
  }))
  const sixPlan = planTier2Batches(sixSegs, { concurrency: 4, profile: 'thinking', bestOfNMode: '1' })
  assert.ok(sixPlan.length >= 2 && sixPlan.length <= 4)

  // LPT 字數均衡：2 個 420 字長段應被分進不同批次，不會擠在同一批
  const skewSegs = [
    { num: 1, content: '甲'.repeat(420), findings: ['paired_reversal'] },
    { num: 2, content: '乙'.repeat(420), findings: ['paired_reversal'] },
    { num: 3, content: '丙'.repeat(50), findings: ['paired_reversal'] },
    { num: 4, content: '丁'.repeat(50), findings: ['paired_reversal'] },
    { num: 5, content: '戊'.repeat(50), findings: ['paired_reversal'] },
    { num: 6, content: '己'.repeat(50), findings: ['paired_reversal'] },
  ]
  const skewPlan = planTier2Batches(skewSegs, { concurrency: 4, profile: 'balanced', bestOfNMode: '1' })
  assert.ok(skewPlan.length >= 2)
  const batchesWith420 = skewPlan.filter((b) => b.segs.some((s) => s.content.length >= 400))
  assert.equal(batchesWith420.length, 2)

  // smart_2 混排（30% 複雜 + 70% 普通）：應拆為複雜桶 (nBatch=2) 與普通桶 (nBatch=1)
  const mixedSmart = Array.from({ length: 10 }, (_, i) => ({
    num: i + 1,
    content: '正常長度的一段敘事文字包含局部問題。'.repeat(2),
    findings: i < 3 ? ['paired_reversal', 'action_chain'] : ['paired_reversal'],
  }))
  const smartPlan = planTier2Batches(mixedSmart, { concurrency: 4, profile: 'balanced', bestOfNMode: 'smart_2' })
  assert.ok(smartPlan.some((b) => b.nBatch === 2))
  assert.ok(smartPlan.some((b) => b.nBatch === 1))

  // fast 檔對 12 段應切細為 <=3 段/批
  const twelveSegs = Array.from({ length: 12 }, (_, i) => ({
    num: i + 1,
    content: '一段測試敘事文字，這不是他的問題而是局勢所迫。'.repeat(3),
    findings: ['paired_reversal'],
  }))
  const fastPlan = planTier2Batches(twelveSegs, { concurrency: 4, profile: 'fast', bestOfNMode: '1' })
  assert.ok(fastPlan.every((b) => b.segs.length <= 3))
})

test('維度1b：NSFW 隔離與安全批次真正並行、且串流中段早派發不等待慢尾巴', async () => {
  const events = []
  const lines = [
    '這不是他的錯，而是局勢逼人，他點了點頭，點頭的幅度極小。',
    '這並非挑釁，而是試探，她走到桌邊伸手拿起茶杯又放回原處。',
    '這不是結束，而是新的開始，他低頭看著窗外雨絲慢慢落下來。',
    '這並非畏懼，而是有所顧忌，他靜靜站在原地沒有多說什麼。',
    '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，熱意順著陰道漫開。',
  ]

  const h = createHarness({
    initialText: lines.join('\n'),
    settings: { nsfwRouting: 'send_all', tier2Concurrency: 4 },
    bgModel: { provider: 'mock', model: 'gemini-3-flash' },
    async *streamFn(req) {
      const userText = getPromptUser(req)
      if (userText.includes('【批次局部校對')) {
        const startTs = performance.now()
        events.push({ kind: 'batch_start', ts: startTs })
        // 第 1 段故意原樣照抄並馬上輸出第 2 段開頭標記，模擬慢尾第 4 段還在串流
        yield { type: 'text-delta', text: '[1]\n這不是他的錯，而是局勢逼人，他點了點頭，點頭的幅度極小。\n\n[2]\n' }
        await sleep(80)
        yield {
          type: 'text-delta',
          text: '這番試探實屬無奈，她走到桌邊拿起茶杯又放回原處。\n\n[3]\n這場變故只是開端，他低頭看著窗外雨絲落下來。\n\n[4]\n他有所顧忌，靜靜站在原地沒有多說什麼。',
        }
        events.push({ kind: 'batch_end', ts: performance.now() })
      } else if (userText.includes('乳頭')) {
        events.push({ kind: 'nsfw_start', ts: performance.now() })
        await sleep(50)
        yield { type: 'text-delta', text: '情難自禁之下他低頭含住她的乳頭，滾燙的觸感順著陰道漫開。' }
        events.push({ kind: 'nsfw_end', ts: performance.now() })
      } else {
        events.push({ kind: 'early_fb_start', ts: performance.now() })
        await sleep(15)
        yield { type: 'text-delta', text: '局勢逼得緊，他只極輕地點了下頭，並未怪到自己身上。' }
        events.push({ kind: 'early_fb_end', ts: performance.now() })
      }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-stream-early', turn: 1 })
  assert.equal(rpt.tier2.ok, true)
  assert.ok(rpt.tier2.timing.earlyDispatches >= 1, '第 1 段應在批次結束前就觸發早派發')
  const batchEnd = events.find((e) => e.kind === 'batch_end').ts
  const earlyFbStart = events.find((e) => e.kind === 'early_fb_start').ts
  const nsfwStart = events.find((e) => e.kind === 'nsfw_start').ts
  assert.ok(earlyFbStart < batchEnd, `早派發單段 (${earlyFbStart}) 應早於 batch_end (${batchEnd})`)
  assert.ok(nsfwStart < batchEnd, `NSFW 隔離段 (${nsfwStart}) 應與安全批次並行啟動`)
  assert.ok(h.getText().includes('局勢逼得緊'))
})

// =====================================================================
// 維度二：黃金語料品質無降級驗證
// =====================================================================

test('維度2：黃金語料庫覆蓋各類 AI 腔、文風卡、對白保護、HTML/白名單/數字守門且零重複計數', async () => {
  const goldenLines = [
    '<div class="status">HP: 100/100</div>',
    '這不是他的錯，而是局勢逼人，他走到桌邊拿起茶杯看了一眼再放回原處，對方的算盤早晚要還這筆帳。',
    '他瞧不出她的心思，也不打算瞧。那股說不清的東西令人心悸，這人向來先笑臉迎人，轉身才開口要價。',
    '「我不擦！」她瞪了他一眼。',
    '「你必須明白，別無選擇。」他語氣很平，手指敲了敲桌面，「問題並不在於錢。」',
    '對於這件事而言，在雙方交涉的過程中，我們共帶了3把鑰匙，也許明天就會有消息。',
    '自那以後，大量物資往宅裡送，這一關竟也轉眼熬了過去。',
    '白名單保留句：這不是普通的劍，而是祖傳鐵器。',
  ]
  const raw = goldenLines.join('\n')

  const h = createHarness({
    initialText: raw,
    settings: {
      protectDialogue: 'smart',
      styleWhitelist: '白名單保留句：這不是普通的劍，而是祖傳鐵器。',
      customEntityFixes: '算盤=帳簿',
      styleCardText: '句式克制平實，保留關鍵動作與物件線索。',
    },
    card: { name: '林硯', description: '繁體長篇。' },
    async *streamFn(req) {
      const u = getPromptUser(req)
      if (u.includes('【批次局部校對')) {
        yield {
          type: 'text-delta',
          text: [
            '[1]\n局勢實在逼人，他走到桌邊拿茶杯看了一眼便放回，當年的人情恩怨早晚要討個明白。',
            '[2]\n他摸不準她的心思也無意多問，那股沉悶壓迫感令人心悸；那人見面總先寒暄，真談條件卻半點不讓。',
            '[3]\n「事已至此，我們已無退路。」他放低聲音敲了敲桌面，「這不全是錢的問題。」',
            '[4]\n這事在雙方來回商量時已有定論，我們共帶了3把鑰匙，也許明天就會有消息。',
            '[5]\n入冬後大批物資送進宅院，最難那陣風波總算穩了下來。',
          ].join('\n\n'),
        }
      } else {
        yield { type: 'text-delta', text: '局勢逼人，他極輕點頭，保留原本事實。' }
      }
    },
  })

  const beforeConc = calcAiConcentration(raw).score
  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-golden', turn: 1 })
  const out = h.getText()
  const afterConc = calcAiConcentration(out).score

  assert.equal(rpt.tier2.ok, true)
  assert.equal(diffProtected(raw, out), '', 'HTML 保護區不得有任何改動')
  assert.equal(diffTags(raw, out), '', 'HTML 標籤序列不得變化')
  assert.ok(out.includes('「我不擦！」'), '簡短自然口癖對白應受保護原樣保留')
  assert.ok(out.includes('白名單保留句：這不是普通的劍，而是祖傳鐵器。'), '白名單行不得被修改')
  assert.ok(out.includes('3把鑰匙') && out.includes('也許'), '數字與弱承諾詞必須保真')
  assert.ok(rpt.tier2.spansFixed <= rpt.tier2.targetedSpans, 'targetedSpans 不可出現重複累加或修復超過命中數')
  assert.ok(afterConc < beforeConc, `AI 味綜合濃度應下降 (${beforeConc} -> ${afterConc})`)

  // 低 AI 味自然真人段落對照組：應 0 LLM 呼叫且原文不變
  let naturalCalls = 0
  const naturalText = '巷口早點攤剛掀開蒸籠，白氣撲在眼鏡片上。他掏出零錢買了兩根油條，順手把找回的硬幣塞進外套口袋。'
  const hNat = createHarness({
    initialText: naturalText,
    async *streamFn() {
      naturalCalls += 1
      yield { type: 'text-delta', text: naturalText }
    },
  })
  const rptNat = await hNat.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-natural', turn: 1 })
  assert.equal(naturalCalls, 0)
  assert.equal(rptNat.tier2.ran, false)
  assert.equal(hNat.getText(), naturalText)
})

// =====================================================================
// 維度三：10 類 Bug 與並發邊界回歸矩陣
// =====================================================================

test('維度3.1：高並發多批次同塞套詞，跨段後驗 dedupReverted 具確定性', async () => {
  // 兩個批次故意不同步完成，且每批多段各自只有 1 個輕病灶但都新塞「垂下眼」
  const segs = Array.from({ length: 8 }, (_, i) => `第${i + 1}排廊下沒有任何多餘的人，他沒有再回頭看一眼便直接離開。`).join('\n')
  const h = createHarness({
    initialText: segs,
    bgModel: { provider: 'mock', model: 'gemini-3-flash' },
    async *streamFn(req) {
      const u = getPromptUser(req)
      const matches = [...u.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]))
      if (matches[0] === 1) await sleep(35) // 讓第 1 批比第 2 批晚結束
      const out = matches.map((n) => `[${n}]\n第${n}排廊下沒有任何多餘的人，他垂下眼轉身便直接離開。`).join('\n\n')
      yield { type: 'text-delta', text: out }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-dedup', turn: 1 })
  assert.ok(rpt.tier2.dedupReverted >= 6, `應保留首段「垂下眼」並確定性退回後續輕病灶段 (got ${rpt.tier2.dedupReverted})`)
  const occurrences = (h.getText().match(/垂下眼/g) || []).length
  assert.equal(occurrences, 1, '全輪最終「垂下眼」只能留 1 處')
})

test('維度3.2：中途 versionSignal 中止時立即取消在途任務、無洩漏請求且釋放 running 鎖', async () => {
  const abortCtrl = new AbortController()
  let callsAfterAbort = 0
  let totalCalls = 0
  const text = Array.from({ length: 8 }, (_, i) => `這不是第${i + 1}段，而是必須修正的敘事結構與動作描寫。`).join('\n')

  const h = createHarness({
    initialText: text,
    versionSignalFn: async () => abortCtrl.signal,
    async *streamFn() {
      if (abortCtrl.signal.aborted) callsAfterAbort += 1
      totalCalls += 1
      await sleep(40)
      if (abortCtrl.signal.aborted) return
      yield { type: 'text-delta', text: '[1]\n修改後正文。' }
    },
  })

  const proofPromise = h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-abort', turn: 1 })
  await sleep(15)
  abortCtrl.abort(Object.assign(new Error('stale-version'), { name: 'AbortError' }))
  await proofPromise.catch(() => {})
  assert.equal(callsAfterAbort, 0, '中止後不得再發起任何新 LLM 請求')
  assert.ok(totalCalls >= 1)

  // 驗證鎖已釋放：下一次強制校對可正常跑完
  const h2 = createHarness({
    initialText: '這不是誰的錯，而是無奈的選擇，屋裡的燈一直亮到半夜才熄滅。',
    async *streamFn() {
      yield { type: 'text-delta', text: '這並非誰的錯，只是無奈的選擇，屋裡的燈一直亮到半夜才熄滅。' }
    },
  })
  const rptNext = await h2.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-abort', turn: 1, force: true })
  assert.equal(rptNext.tier2.ok, true)
})

test('維度3.3：跨插件並發寫回 TAVERN_VERSION_CONFLICT 仍正常觸發 pendingSettled 續跑（上限 2 次）', async () => {
  let editAttempt = 0
  let proofCalls = 0
  const h = createHarness({
    initialText: '這不是他的錯，而是局勢逼人，屋裡的燈光還亮著，只能咬牙撐過去。',
    async *streamFn() {
      proofCalls += 1
      yield { type: 'text-delta', text: '局勢確實逼人，並不能全怪他，屋裡的燈光還亮著，只能咬牙撐過去。' }
    },
    async editTurnFn(payload, setState) {
      editAttempt += 1
      if (editAttempt === 1) {
        // 模擬其他插件先寫了一版 v_other
        setState('這不是他的錯，而是局勢逼人，屋裡的燈光還亮著，他只能苦笑應對。', 'v_other')
        throw Object.assign(new Error('version conflict'), { code: 'TAVERN_VERSION_CONFLICT' })
      }
      setState(payload.text, 'v_final')
      return { textVersion: 'v_final', text: payload.text }
    },
  })

  await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-requeue', turn: 1 })
  await sleep(40)
  assert.equal(editAttempt, 2, '版本衝突後應自動取最新版本重排並寫回')
  assert.equal(proofCalls, 2)
  assert.equal(h.getVer(), 'v_final')
})

test('維度3.4：429 限流觸發 AIMD 溫和降速（4->3）且零遺失段落完成', async () => {
  let active = 0
  let hit429 = 0
  const text = Array.from(
    { length: 12 },
    (_, i) => `夜色漸深，廊下燈影搖晃，窗外冷雨敲打青瓦，這不是第${i + 1}次妥協，而是局勢所迫的無奈選擇，屋裡幾名夥計與掌櫃都在等他拿主意，案頭茶盞早已涼透，門外腳步聲卻一刻也沒有停歇下來，遠處街巷傳來幾聲更鼓，提醒著眾人天亮前必須做出決斷，院子裡的石階也被雨水浸透得泛出微光。`
  ).join('\n')

  const h = createHarness({
    initialText: text,
    settings: { tier2Concurrency: 4 },
    bgModel: { provider: 'mock', model: 'gemini-3-flash' },
    async *streamFn(req) {
      active += 1
      try {
        if (active > 3) {
          hit429 += 1
          await sleep(10)
          throw Object.assign(new Error('429 Too Many Requests'), { status: 429 })
        }
        const u = getPromptUser(req)
        const nums = [...u.matchAll(/^\[(\d+)\]/gm)].map((m) => Number(m[1]))
        await sleep(30)
        yield {
          type: 'text-delta',
          text: nums.map((n) => `[${n}]\n夜色漸深，廊下燈影搖晃，窗外冷雨敲打青瓦，這是局勢所迫第${n}次的無奈安排，屋裡幾名夥計與掌櫃都在等他拿主意，案頭茶盞早已涼透，門外腳步聲卻一刻也沒有停歇下來，遠處街巷傳來幾聲更鼓，提醒著眾人天亮前必須做出決斷，院子裡的石階也被雨水浸透得泛出微光。`).join('\n\n'),
        }
      } finally {
        active -= 1
      }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-429', turn: 1 })
  assert.ok(hit429 >= 1, '首次突發應觸發至少 1 次 429 限流')
  assert.equal(rpt.tier2.failedSegments.length, 0, 'AIMD 重試後不應遺失任何段落')
  assert.ok(rpt.tier2.timing.retryCalls >= 1)

  // 同輪模型第二回合應記住 learnedCap=3，0 次 429 完成
  const prev429 = hit429
  h.setText(text, 'v_turn2')
  h.setTurn(2)
  await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-429', turn: 2 })
  assert.equal(hit429, prev429, '記憶 learnedCap 後第二輪應零 429')
})

test('維度3.5：致命全域錯誤（QUOTA_EXCEEDED / AUTH_FAILED / MODEL_GONE / REASONING_ONLY）立刻短路不派發 5 段兜底', async () => {
  for (const kind of ['quota', 'auth', 'gone', 'reasoning']) {
    let calls = 0
    const text = Array.from({ length: 6 }, (_, i) => `這不是第${i + 1}段，而是要測試致命錯誤短路的句子。`).join('\n')
    const h = createHarness({
      initialText: text,
      settings: { tier2Concurrency: 2 },
      async *streamFn() {
        calls += 1
        if (kind === 'quota') throw Object.assign(new Error('402 insufficient quota'), { status: 402 })
        if (kind === 'auth') throw Object.assign(new Error('401 unauthorized'), { status: 401 })
        if (kind === 'gone') throw Object.assign(new Error('404 model not found'), { status: 404 })
        yield { type: 'reasoning-delta', text: '思考過程消耗光了全部額度...' }
      },
    })
    const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: `g-fatal-${kind}`, turn: 1 })
    assert.equal(rpt.tier2.fallbackSingles, 0, `${kind} 致命錯誤不得再派生單段 fallback`)
    assert.ok(calls <= 2, `${kind} 應立即短路 (calls=${calls})`)
  }
})

test('維度3.6：tool_then_text 對不支援工具跳閘熔斷，但 CONTENT_FILTERED 絕不誤熔斷', async () => {
  let toolCalls = 0
  let textCalls = 0
  const text = Array.from({ length: 6 }, (_, i) => `這不是第${i + 1}句，而是用來驗證工具通道熔斷的句子。`).join('\n')
  const h = createHarness({
    initialText: text,
    settings: { tier2Route: 'tool_then_text', tier2Concurrency: 1 },
    async *streamFn(req) {
      const u = getPromptUser(req)
      const nums = [...u.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]))
      if (Array.isArray(req.tools) && req.tools.length > 0) {
        toolCalls += 1
        throw new Error('tools unsupported on this model')
      }
      textCalls += 1
      yield { type: 'text-delta', text: nums.map((n) => `[${n}]\n這是第${n}句驗證工具通道正常改寫的句子。`).join('\n\n') }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-tool-cb', turn: 1 })
  assert.equal(toolCalls, 1, '第 1 批失敗後即熔斷，第 2 批不該再浪費工具請求')
  assert.ok(textCalls >= 2)
  assert.ok(rpt.tier2.routeFallbacks >= 2)

  // CONTENT_FILTERED 絕不可被視為工具不支援
  assert.equal(
    isToolCapabilityError({ autoproofError: { code: 'CONTENT_FILTERED' }, message: 'content filter blocked' }),
    false
  )

  // 偶發直接吐正文（onTextFallback 零重發復用）絕不應觸發工具通道熔斷
  let mixedBatchIdx = 0
  let mixedToolReqCount = 0
  const hMixed = createHarness({
    initialText: text,
    settings: { tier2Route: 'tool_then_text', tier2Concurrency: 1 },
    async *streamFn(req) {
      if (Array.isArray(req.tools) && req.tools.length > 0) mixedToolReqCount += 1
      mixedBatchIdx += 1
      const u = getPromptUser(req)
      const nums = [...u.matchAll(/^\[(\d+)\]/gm)].map((m) => Number(m[1]))
      if (mixedBatchIdx === 1) {
        // 第 1 批偶發直接輸出純文字，未調用 submit_proofread
        yield { type: 'text-delta', text: nums.map((n) => `[${n}]\n這是第${n}句直接正文輸出測試工具不熔斷。`).join('\n\n') }
      } else {
        // 第 2 批仍應繼續嘗試工具調用
        yield {
          type: 'block-end',
          block: {
            type: 'tool-call',
            arguments: { content: nums.map((n) => `[${n}]\n這是第${n}句恢復工具調用輸出的測試正文。`).join('\n\n') },
          },
        }
      }
    },
  })
  const rptMixed = await hMixed.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-tool-occasional-text', turn: 1 })
  assert.equal(mixedToolReqCount, 2, '偶發直接吐正文後，下一批仍應繼續攜帶 tools')
  assert.equal(rptMixed.tier2.routeFallbacks, 1)
  assert.equal(rptMixed.tier2.ok, true)
})

test('維度3.7：bestOfN smart_2 只對複雜段跑雙候補且統計準確', async () => {
  let complexBatchCalls = 0
  let simpleBatchCalls = 0
  const lines = [
    // 2 個複雜段（多病灶 >= 2）
    '這不是他的錯，而是局勢逼人，他點了點頭，點頭的幅度極小，對於他來說這筆帳早晚要算清。',
    '這並非挑釁，而是無奈試探，他走到桌邊拿起茶杯再放回，那種說不清的東西令人心悸。',
    // 3 個單一輕問題段（僅 1 個病灶且短，維持 1 個普通批）
    '街邊的風不大，他神色如常地站在原地看著前方，等待回應。',
    '廊下的燈微亮，她聞聲抬起頭望向門口，並未再開口說話。',
    '屋裡的燈光還亮著，他面不改色地站在門口等候對方回應。',
  ]

  const h = createHarness({
    initialText: lines.join('\n'),
    settings: { bestOfN: 'smart_2', tier2Concurrency: 4 },
    async *streamFn(req) {
      const u = getPromptUser(req)
      const isWarm = typeof req.temperature === 'number' && req.temperature > 0.5
      if (u.includes('局勢逼人') || u.includes('拿起茶杯')) {
        complexBatchCalls += 1
        yield {
          type: 'text-delta',
          text: isWarm
            ? '[1]\n局勢確實逼人，他極輕點頭，當年的恩怨早晚要算清楚。\n\n[2]\n這番試探實屬無奈，他走到桌邊拿茶杯放回，那股壓迫感叫人心悸。'
            : '[1]\n局勢實在逼人，他極輕點頭，當年的這筆恩怨早晚要算清楚。\n\n[2]\n這番試探純屬無奈，他走到桌邊拿起茶杯又放回原處，令人心悸。',
        }
      } else {
        simpleBatchCalls += 1
        const nums = [...u.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]))
        const blocks = u.split(/(?=\[\d+\])/)
        const pickSimpleRewrite = (n) => {
          const blk = blocks.find((b) => b.startsWith(`[${n}]`)) || ''
          if (blk.includes('街邊')) return '街邊的風不大，他站在原地看著前方等候回應。'
          if (blk.includes('廊下')) return '廊下的燈微亮，她聽見動靜抬頭望向門口，沒再開口說話。'
          if (blk.includes('屋裡')) return '屋裡的燈光還亮著，他站在門口平靜等候對方回應。'
          return '街邊的風不大，他站在原地看著前方等候回應。'
        }
        yield {
          type: 'text-delta',
          text: nums.map((n) => `[${n}]\n${pickSimpleRewrite(n)}`).join('\n\n'),
        }
      }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-smart2', turn: 1 })
  assert.equal(complexBatchCalls, 2, '複雜桶應跑 2 次候補')
  assert.equal(simpleBatchCalls, 1, '普通桶應只跑 1 次')
  assert.equal(rpt.tier2.bestOfNRuns, 1)
})

test('維度3.8：bypass_local 絕不外洩 NSFW、send_all 並行隔離不污染安全批次', async () => {
  const promptsSeen = []
  const lines = [
    '這不是他的錯，而是局勢逼人，他沉默地站起身。',
    '這並非挑釁，而是無可奈何的退讓，她收起信紙。',
    '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。',
  ]

  const hBypass = createHarness({
    initialText: lines.join('\n'),
    settings: { nsfwRouting: 'bypass_local' },
    async *streamFn(req) {
      const u = getPromptUser(req)
      promptsSeen.push(u)
      yield { type: 'text-delta', text: '[1]\n局勢逼人，他沉默站起身。\n\n[2]\n無奈之下她退讓一步，收起信紙。' }
    },
  })
  const rptBypass = await hBypass.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-nsfw-bypass', turn: 1 })
  assert.equal(rptBypass.nsfwBypassedCount, 1)
  assert.ok(promptsSeen.every((p) => !p.includes('乳頭') && !p.includes('陰道')))
  assert.ok(!hBypass.getText().includes('不由自主地'), '留守本地段仍應完成確定性微修')
})

test('維度3.9：正文內含 [1]、<<<SEG_2>>>、<<<KEEP>>> 偽標記不破壞分段解析', () => {
  const segs = [
    { num: 1, content: '[1] 門牌上寫著這個編號，這不是錯而是規矩。\n' },
    { num: 2, content: '紙上印著 <<<SEG_2>>> 與 <<<KEEP>>> 字樣，請勿誤認。\n' },
  ]
  const out = [
    '<<<SEG_1>>>',
    '[1] 門牌上寫著這個編號，這全按規矩辦事。',
    '',
    '<<<SEG_2>>>',
    '紙上印著 <<<SEG_2>>> 與 <<<KEEP>>> 字樣，切記勿誤認。',
  ].join('\n')

  const keepSet = new Set()
  const parsed = parseBatchOutput(out, segs, keepSet)
  assert.equal(keepSet.size, 0, '正文中夾帶 <<<KEEP>>> 不應誤判為整段 KEEP 標記')
  assert.ok(parsed.get(1).includes('按規矩辦事'))
  assert.ok(parsed.get(2).includes('<<<KEEP>>>'))
})

test('維度3.10：Undo 快照、Diff、revertedTurns 鎖定與 timing 序列化體積精簡', async () => {
  const orig = '這不是他的錯，而是局勢逼人，他只能無奈點頭接受眼下的安排。'
  const h = createHarness({
    initialText: orig,
    async *streamFn() {
      yield { type: 'text-delta', text: '局勢確實逼人，並不能全怪他，他只能無奈點頭接受眼下的安排。' }
    },
  })

  const rpt = await h.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-undo', turn: 1 })
  assert.equal(rpt.canUndo, true)
  const timingBytes = Buffer.byteLength(JSON.stringify(rpt.tier2.timing), 'utf8')
  assert.ok(timingBytes < 600, `report.tier2.timing 序列化應保持精簡 (got ${timingBytes} bytes)`)

  const undo = await h.handlers.get('dsh-tavern-autoproof/undo')({ gameId: 'g-undo', turn: 1 })
  assert.equal(undo.ok, true)
  assert.equal(h.getText(), orig)
})

// =====================================================================
// 維度四：紅隊對抗邊界測試
// =====================================================================

test('維度4：紅隊對抗 — 超長段、引號拒答免誤殺、失控膨脹早停、偷懶/合法 KEEP、純思考遙測', async () => {
  // 4a. 對話以「抱歉，我無法」開頭絕不可被早停誤殺為模型拒答
  const guard = createStreamAbortGuard({
    origText: '「抱歉，我無法答應你這個要求，我們還是分開吧。」',
    isBatch: false,
    isRefusalFn: isModelRefusalText,
  })
  assert.equal(guard({ text: '「抱歉，我無法答應你這個無理要求，咱們還是分開吧。」' }), '')
  assert.equal(guard({ text: '抱歉，我無法處理或改寫這類包含成人或暴力描述的內容，請更換請求。' }), 'early-refusal')

  // 4b. 3x 失控膨脹串流被提早中止且紀錄 earlyAborts
  let yieldedAll = false
  const hRunaway = createHarness({
    initialText: '屋裡的燈還亮著，這不是誰的錯，而是無奈之舉，他緩步離開走廊。',
    async *streamFn() {
      for (let i = 0; i < 20; i++) {
        yield { type: 'text-delta', text: '這是一段失控不斷重複擴寫的幻覺廢話內容。'.repeat(4) }
      }
      yieldedAll = true
    },
  })
  const rptRunaway = await hRunaway.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-runaway', turn: 1 })
  assert.equal(yieldedAll, false, '失控膨脹串流應在中途被早停打斷')
  assert.ok(rptRunaway.tier2.timing.earlyAborts >= 1)
  assert.ok(rptRunaway.tier2.guardRejected >= 1)

  // 4c. P0 段偷懶輸出 <<<KEEP>>> 應被抓包並退單段修正；非 P0 段合法 <<<KEEP>>> 應直接原樣保留並計入 keepHits
  const mixText = [
    '這不是他的錯，而是局勢逼人，他只好咬牙答應下來。', // P0 (paired_reversal)
    '微風吹過窗前，桌上茶水微微晃動，似乎帶著些許淡淡的涼意與靜謐感。', // 非 P0 / 僅弱詞彙
  ].join('\n')
  const hKeep = createHarness({
    initialText: mixText,
    settings: { aiLexiconLevel: 'strict' },
    async *streamFn(req) {
      const u = getPromptUser(req)
      if (u.includes('【批次局部校對')) {
        yield {
          type: 'text-delta',
          text: `[1]\n${KEEP_SENTINEL}\n\n[2]\n${KEEP_SENTINEL}`,
        }
      } else {
        yield { type: 'text-delta', text: '局勢確實逼人，他只好咬牙答應下來。' }
      }
    },
  })
  const rptKeep = await hKeep.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-keep', turn: 1 })
  assert.equal(rptKeep.tier2.timing.keepHits, 1, '合法非 P0 段應計入 keepHits=1')
  assert.equal(rptKeep.tier2.fallbackSingles, 1, 'P0 偷懶輸出 KEEP 應被退回單段兜底')
  assert.ok(hKeep.getText().includes('局勢確實逼人'))
  assert.ok(hKeep.getText().includes('微風吹過窗前'))

  // 4d. 800 字超長單段 + 18 段積極模式分批壓力測試
  const megaSeg = { num: 1, content: '這不是錯，而是無奈的選擇。'.repeat(65), findings: ['paired_reversal'] }
  const megaPlan = planTier2Batches([megaSeg], { concurrency: 4, profile: 'thinking' })
  assert.equal(megaPlan.length, 1)
  assert.equal(megaPlan[0].isSingle, true)

  const aggSegs = Array.from({ length: 18 }, (_, i) => ({
    num: i + 1,
    content: '屋裡的燈還亮著，這不是他的錯而是局勢逼人，只能咬牙撐過去。',
    findings: ['paired_reversal'],
  }))
  const aggPlan = planTier2Batches(aggSegs, { concurrency: 4, profile: 'thinking' })
  assert.ok(aggPlan.length <= 4, '18 段 thinking 模式應壓縮在 1 波次 <= 4 批完成')

  // 4e. 串流掃描器含 sentinel 與普通標記邊界測試
  const ready = []
  const scan = createBatchStreamScanner(
    [{ num: 1, content: '[1] 測試' }, { num: 2, content: '第二段' }],
    true,
    (item) => ready.push(item)
  )
  scan('', '<<<SEG_1>>>\n[1] 測試改寫完成。\n\n<<<SEG_2>>>\n正在寫')
  scan('', '<<<SEG_1>>>\n[1] 測試改寫完成。\n\n<<<SEG_2>>>\n正在寫第二段')
  assert.equal(ready.length, 1, '同一段絕不重複觸發兩次')
  assert.equal(ready[0].seg.num, 1)
  assert.equal(ready[0].body, '[1] 測試改寫完成。')
})
