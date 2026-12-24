import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { apply, __test } from '../index.mjs'

const {
  buildTurnConstraintHintWithMeta,
  calcAiConcentration,
  scoreRewriteCandidate,
  evaluateMonotonicImprovement,
  detectClauseOverload,
  detectAdjacentRestatement,
  buildBaselinePhraseProfile,
  discoverOverrepresentedPhrases,
  extractCardImmutableTraits,
  detectImmutableTraitDrift,
  checkVoiceConsistency,
  parseCharacterVoices,
  extractTurnStylometry,
  computeStyleDriftVector,
  updateCardDurableLessons,
  createEmptyGainStats,
  recordGainEvent,
  applySegmentRevert,
  buildSegmentDiffs,
  prunePluginDataToBudget,
  validateTier2Rewrite,
} = __test

test('Challenge A (S1a Fibb): GEPA 單調不退化門控 ＋ 1 次診斷式定向重修（退化退回／重修成功／雙退化保護）', async () => {
  // 1. 單元驗證：改寫版沒消掉病灶反而拉長囉唆＋加華麗空話 → 必判定 !improved
  const orig = '這不是一場普通的意外，而是有人提前安排的陷阱，她盯著桌上的茶盞。'
  const bloatedFluffy = '這並不是一場單純又普通的意外，而是在深淵與星辰之間有人提前精心安排好了的複雜陷阱，她靜靜地盯著桌面上的那隻青瓷茶盞久久發呆。'
  const monoBad = evaluateMonotonicImprovement(orig, bloatedFluffy, 'strict', {})
  assert.equal(monoBad.improved, false, '膨脹且加空話的改寫絕不可通過單調門控')

  // 2. 單元驗證：真正消減 AI 句式且簡潔的改寫 → improved === true
  const cleanFix = '這是有人提前安排的陷阱，她盯著桌上的茶盞。'
  const monoGood = evaluateMonotonicImprovement(orig, cleanFix, 'strict', {
    origCandidateKeys: ['paired_reversal'],
    countKeysFn: (t) => (/不是.*而是/.test(t) ? ['paired_reversal'] : []),
  })
  assert.equal(monoGood.improved, true, `實質修復病灶應通過單調門控：${JSON.stringify(monoGood)}`)

  // 3. E2E Case 1: 首版加華麗空話退化 → 觸發診斷重修 → 重修版簡潔修復 → 採納重修版！
  const runCase = async (outputs) => {
    let callIdx = 0
    let curText = '她停在門口看著他，這不是偶然的巧合，而是有人刻意佈下的局，心裡一陣發沉。'
    const handlers = new Map()
    const dispose = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream() {
              const out = outputs[Math.min(callIdx, outputs.length - 1)]
              callIdx += 1
              yield { type: 'text-delta', text: out }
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
        async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
        async getGameSettings() { return { enabled: true, tier2: true, tier2BatchMode: 'single', mode: 'standard', hallucinationGuard: 'strict' } },
        async getCard() { return { id: 'card-gepa', name: 'GEPA卡', description: '繁體。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
        async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
        async readTurnData() { return null },
        async saveTurnData() {},
      },
    })
    try {
      const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-gepa', turn: 1 })
      return { rpt, finalText: curText, calls: callIdx }
    } finally {
      dispose()
    }
  }

  const recoverRes = await runCase([
    // Pass 1: 膨脹加空話（未清掉 paired_reversal）→ 必須觸發診斷重修
    '她停在門口望著他，在深淵般的無盡夜色裡，這不是偶然的巧合，而是有人刻意佈下的局，靈魂深處一陣發沉。',
    // Pass 2 (診斷重修): 乾淨修復
    '她停在門口看著他。有人刻意佈下了這個局，她心裡一沉。',
  ])
  assert.ok(recoverRes.calls >= 2, '首版退化應觸發診斷重修呼叫')
  assert.ok((recoverRes.rpt.tier2.diagnosticRetries || 0) >= 1)
  assert.ok(recoverRes.finalText.includes('有人刻意佈下了這個局'), '應採納重修後的乾淨版本')
  assert.ok(!recoverRes.finalText.includes('深淵'))

  // 4. E2E Case 2: 首版與診斷重修版都退化 → 必須安全退回原文，絕不寫入劣化版！
  const rejectRes = await runCase([
    '她停在門口望著他，在深淵般的無盡夜色裡，這不是偶然的巧合，而是有人刻意佈下的局。',
    '她站在門邊盯著他，命運的齒輪在星辰與餘暉下悄然轉動，這不是偶然的巧合，而是有人刻意佈下的局。',
  ])
  assert.ok((rejectRes.rpt.tier2.monotonicRejected || 0) >= 1)
  assert.ok(!rejectRes.finalText.includes('深淵') && !rejectRes.finalText.includes('命運的齒輪'), '雙重退化必保留原文')
})

test('Challenge B (S1b Fibb): 單卡 Durable Lessons 跨會話晉升、上限 3 條、Flash 預算與 5 輪潔淨畢業', async () => {
  // 1. 單元生命週期：連兩次升級晉升 → 上限 3 條 → 連 5 輪潔淨畢業退役
  let state = []
  state = updateCardDurableLessons(state, { escalatedHabits: ['ledger_metaphor'] }).lessons
  assert.equal(state.filter((l) => !l.pending).length, 0, '第 1 次升級先進 pending 觀察')
  state = updateCardDurableLessons(state, { escalatedHabits: ['ledger_metaphor'], currentKeys: ['ledger_metaphor'] }).lessons
  assert.equal(state.filter((l) => !l.pending).length, 1, '第 2 次升級正式晉升 active')

  // 復發應立即晉升
  state = updateCardDurableLessons(state, { relapsedHabits: ['paired_reversal', 'pov_leak', 'strawman_self_defense'] }).lessons
  const actives = state.filter((l) => !l.pending)
  assert.equal(actives.length, 3, '單卡 active 長期教訓嚴格上限 3 條')

  // 連續 5 輪潔淨全部畢業
  for (let i = 0; i < 5; i++) {
    state = updateCardDurableLessons(state, { currentKeys: [], currentStructuralFlags: [] }).lessons
  }
  assert.equal(state.filter((l) => !l.pending).length, 0, '連續 5 輪潔淨後長期教訓應自動畢業退役')

  // 2. E2E 跨會話注入：Game 1 存檔沉澱 → 新建 Game 2（同角色卡）第 1 輪即注入且受 Flash 1400 字預算保護
  let savedPluginData = null
  const handlers = new Map()
  let turnSec = null
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(spec) { turnSec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async readPluginData() { return savedPluginData },
      async savePluginData({ data }) { savedPluginData = data },
      async getGameSettings() { return { enabled: true, tier2: false, writerTier: 'flash', mode: 'standard' } },
      async getCard() { return { id: 'card-shared-lesson', name: '共享卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '他靜靜地看著窗外的雨絲。' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    // 直接透過預載入資料模擬 Game 1 已沉澱 1 條長期教訓
    savedPluginData = {
      styleHistory: {},
      settingsByCard: {},
      durableLessonsByCard: {
        'id:card-shared-lesson': [
          { key: 'ledger_metaphor', text: '禁將人情與關係比喻成算帳／還帳／兩清／籌碼。', hits: 3, cleanStreak: 0, pending: false, updatedAt: Date.now() },
        ],
      },
    }
    // Reload via clear-lessons? No, create a fresh apply() instance reading savedPluginData!
  } finally {
    dispose()
  }

  let turnSec2 = null
  const handlers2 = new Map()
  const dispose2 = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(spec) { turnSec2 = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers2.set(name, fn) },
      async readPluginData() { return savedPluginData },
      async savePluginData({ data }) { savedPluginData = data },
      async getGameSettings() { return { enabled: true, tier2: false, writerTier: 'flash', mode: 'standard' } },
      async getCard() { return { id: 'card-shared-lesson', name: '共享卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '他靜靜地看著窗外的雨絲。' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    // First load plugin data via get-settings (as host UI does)
    const gs = await handlers2.get('dsh-tavern-autoproof/get-settings')({ gameId: 'game-2' })
    assert.equal(gs.durableLessons.length, 1)
    const injected = await turnSec2.text({ gameId: 'game-2', input: '繼續' })
    assert.ok(injected.includes('【單卡長期教訓】'), '新會話第 1 輪應自動注入同角色卡長期教訓')
    assert.ok(injected.length <= 1400, '長期教訓仍應受 Flash 1400 字上限保護')
    const clr = await handlers2.get('dsh-tavern-autoproof/clear-lessons')({ gameId: 'game-2' })
    assert.equal(clr.ok, true)
    assert.equal(clr.clearedCount, 1)
  } finally {
    dispose2()
  }
})

test('Challenge C (S2a slopometer): 短文本 tooShort 護欄（零污染 EWMA，仍正常修短句簡繁錯字）', async () => {
  // 1. 直接單元驗證：潔淨短文本 guardShort=true 回傳 tooShort=true、score=0；未開 guardShort 保持既有相容
  const shortClean = '「真的嗎？」他點了點頭，轉身走開。'
  const guarded = calcAiConcentration(shortClean, { guardShort: true, minHanzi: 80 })
  assert.equal(guarded.tooShort, true)
  assert.equal(guarded.score, 0)

  const shortText = '「真的嗎？」他嘴角勾起，眼底閃過一絲笑意。'
  const guardedWithDefect = calcAiConcentration(shortText, { guardShort: true, minHanzi: 80 })
  assert.equal(guardedWithDefect.tooShort, true, '含缺陷短文本仍應標記 tooShort 以排除 EWMA 漂移')
  assert.ok(guardedWithDefect.score > 0, '含明確 T1 缺陷的短文本不應被靜默成 score=0')
  const unguarded = calcAiConcentration(shortClean)
  assert.equal(unguarded.tooShort, false)

  // 2. Stylometry & EWMA 過濾超短輪次（連續 4 輪 25 字短對白不得激活漂移向量）
  const shortStylo = extractTurnStylometry(shortText)
  assert.equal(shortStylo.tooShort, true)
  const driftRes = computeStyleDriftVector([
    { turn: 1, stylo: shortStylo },
    { turn: 2, stylo: shortStylo },
    { turn: 3, stylo: shortStylo },
    { turn: 4, stylo: shortStylo },
  ], { styleCardText: '短句佔比55%｜對話行佔比60%' })
  assert.equal(driftRes.active, false, '純超短輪次絕不應拉偏 EWMA 漂移判定')

  // 3. E2E：短句內簡繁混用錯字（如 飘/里）仍須被 Tier 1 修正，同時 report.features.tooShort === true
  let curText = '他眼里闪过一丝笑意，门外的风轻轻飘进来。'
  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() { return { enabled: true, tier2: false, script: 'trad' } },
      async getCard() { return { id: 'card-short-guard', name: '短句卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-short', turn: 1 })
    assert.equal(rpt.features.tooShort, true)
    assert.ok(curText.includes('裡') || curText.includes('飄'), '短文本護欄不應阻止 Tier 1 簡繁修正')
  } finally {
    dispose()
  }
})

test('Challenge D (S2b slopometer): 分句過載與同義複述偵測（正例必抓 vs 對抗負例零誤殺）', () => {
  // 正例 1: 單句 6 段逗號長串解釋鏈 → triggered
  const overloadText = '他在門口停下腳步的時候，心裡其實已經把前因後果想明白，又擔心現在進去會打擾到裡頭正在商量正事的人，畢竟昨晚剛鬧過一場不大不小的誤會，再加上今天天氣實在太冷讓人提不起精神，最後還是決定先在廊下多站一會兒。'
  const oRes = detectClauseOverload(overloadText)
  assert.equal(oRes.triggered, true)
  assert.ok(oRes.maxSections >= 6)

  // 對抗負例 1: 快節奏短動作鏈（平均子句 <= 6 字且動作詞密）→ 不誤判分句解釋過載
  const fastAction = '他推開門，衝進雨巷，拔出短刃，翻身閃開，反手扣住來人手腕。'
  assert.equal(detectClauseOverload(fastAction).triggered, false)

  // 正例 2: 顯性「換句話說」同義複述 → triggered
  const restateExplicit = '這封信裡的條件表面上非常寬厚。換句話說，對方其實早已把所有退路都封死了。'
  assert.equal(detectAdjacentRestatement(restateExplicit).triggered, true)

  // 正例 3: 隱性高 2-gram 重疊墊話 → triggered
  const restateImplicit = '林清遠早已徹底看穿了這場交易背後的陷阱與風險。他心裡明白這場交易背後的陷阱與風險正是對方設下的。'
  assert.equal(detectAdjacentRestatement(restateImplicit).triggered, true)

  // 對抗負例 2: 對白口語重複與正常敘事推進 → 不誤殺
  const naturalDialogue = '「你確定要走？」「我確定要走。」\n她拎起行李箱走出客廳，反手輕輕帶上了大門。'
  assert.equal(detectAdjacentRestatement(naturalDialogue).triggered, false)
})

test('Challenge E (S2c slopometer): 單段撤銷 E2E 對抗（拆行重對齊、保留他段、全撤鎖定、手改版本衝突拒撤）', async () => {
  // 1. 純函式：buildSegmentDiffs 帶 afterStart/afterEnd，支援多行拆分單段還原（LCS 對齊）
  const before = ['不變開頭', '第一行原文', '不變中間', '第二行原文A', '不變結尾', '第三行原文'].join('\n')
  const after = ['不變開頭', '第一行精修', '不變中間', '第二行拆一\n第二行拆二', '不變結尾', '第三行精修'].join('\n')
  const ds = buildSegmentDiffs(before, after)
  assert.equal(ds.length, 3)
  const reverted2 = applySegmentRevert(after, ds[1])
  assert.equal(reverted2.ok, true)
  assert.equal(reverted2.text, ['不變開頭', '第一行精修', '不變中間', '第二行原文A', '不變結尾', '第三行精修'].join('\n'))

  // 2. E2E：一輪改 3 段 → 單撤第 2 段 → 驗證 1/3 保留、polish:false、剩餘 diffs 精準重對齊 → 續撤全數後轉 reverted=true
  let liveText = ['甲段原文錯字飘。', '乙段里头有错字。', '丙段原文錯字胆。'].join('\n')
  let liveVer = 'v1'
  const editCalls = []
  let savedTurn = null
  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() { return { enabled: true, tier2: false, script: 'trad' } },
      async getCard() { return { id: 'card-seg-rev', name: '單段還原卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: liveVer, rawText: liveText } },
      async editTurn({ text, polish }) {
        editCalls.push({ text, polish })
        liveText = text
        liveVer = `v${editCalls.length + 1}`
        return { textVersion: liveVer, text }
      },
      async readTurnData() { return savedTurn ? { data: savedTurn } : null },
      async saveTurnData({ data }) { savedTurn = data },
    },
  })
  try {
    const rpt0 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-seg', turn: 1 })
    assert.equal(rpt0.diffs.length, 3)

    // 單撤第 2 段（index 1）
    const r1 = await handlers.get('dsh-tavern-autoproof/revert-segment')({ gameId: 'g-seg', turn: 1, diffIndex: 1 })
    assert.equal(r1.ok, true)
    assert.equal(r1.remainingCount, 2)
    assert.equal(r1.allReverted, false)
    assert.equal(editCalls[editCalls.length - 1].polish, false)
    assert.ok(liveText.includes('飄') && liveText.includes('膽'), '第 1、3 段精修應保留')
    assert.ok(liveText.includes('乙段里头有错字。'), '第 2 段應精準恢復原文')

    // 對抗：玩家手動修改正文（版本跳變）後拒絕覆蓋手改！
    liveVer = 'v-manual-edit'
    const conflict = await handlers.get('dsh-tavern-autoproof/revert-segment')({ gameId: 'g-seg', turn: 1, diffIndex: 0 })
    assert.equal(conflict.ok, false)

    // 恢復正確版本後把剩餘 2 段也撤掉 → 自動轉 reverted: true
    liveVer = r1.report.textVersion
    const r2 = await handlers.get('dsh-tavern-autoproof/revert-segment')({ gameId: 'g-seg', turn: 1, diffIndex: 0 })
    assert.equal(r2.ok, true)
    assert.equal(r2.remainingCount, 1)
    const r3 = await handlers.get('dsh-tavern-autoproof/revert-segment')({ gameId: 'g-seg', turn: 1, diffIndex: 0 })
    assert.equal(r3.ok, true)
    assert.equal(r3.allReverted, true)
    assert.equal(r3.report.reverted, true)
    assert.equal(r3.report.canUndo, false)
  } finally {
    dispose()
  }
})

test('Challenge F (S3a CWB + S3b auto-antislop): 反評審偏差打分 ＋ 相對頻率新口癖自發現', () => {
  // 1. 反偏差：華麗空話膨脹版得分必顯著低於簡潔平實版
  const orig = '他停下腳步看著她，這不是意外，而是早就安排好的試探。'
  const concise = '他停下腳步看著她，這是早就安排好的試探。'
  const fluffy = '他停下腳步望著她，在深淵星辰下，這不是意外，而是早就安排好的試探。'
  const sConcise = scoreRewriteCandidate(orig, concise, 'standard')
  const sFluffy = scoreRewriteCandidate(orig, fluffy, 'standard')
  assert.equal(sConcise.ok, true)
  assert.equal(sFluffy.ok, true)
  assert.ok(sConcise.score > sFluffy.score + 10, `簡潔版(${sConcise.score})應遠勝華麗膨脹版(${sFluffy.score})`)

  // 2. 相對頻率新口癖自發現：小說原文高頻詞「青石板」豁免，專名「林清遠」豁免，模型自創高頻詞「眉尾一挑」必抓！
  const novelSample = ('他沿著青石板慢慢走回巷口，雨水打在青石板上發出輕響。'.repeat(12)) + '林清遠站在屋簷下。'.repeat(5)
  const baseline = buildBaselinePhraseProfile(novelSample, { maxEntries: 48, excludeTerms: ['林清遠'] })
  assert.ok(baseline.rates['青石板'] >= 0.8)

  const hist = [
    { turn: 1, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] },
    { turn: 2, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] },
    { turn: 3, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] },
    { turn: 4, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] },
  ]
  const discovered = discoverOverrepresentedPhrases(hist, baseline, { excludeTerms: ['林清遠'], minRecentHits: 3 })
  assert.ok(discovered.includes('眉尾一挑'), `應自動發現未知新口癖「眉尾一挑」：${JSON.stringify(discovered)}`)
  assert.ok(!discovered.includes('林清遠'), '專名不可誤抓')
  assert.ok(!discovered.includes('青石板'), '原作基準本身的高頻詞不可誤抓')
})

test('Challenge G (A4 rtk + A5 Recast): gainStats 體積 <300B ＋ 重災段解耦精修（單調保護 Pass 2）', async () => {
  // 1. gainStats 全事件累加與體積門檻
  const gs = createEmptyGainStats()
  recordGainEvent(gs, 'skipped_low_signal')
  recordGainEvent(gs, 'skipped_clean_streak')
  recordGainEvent(gs, 'skipped_decision_soft')
  recordGainEvent(gs, 'short_circuit_pre_route')
  recordGainEvent(gs, 'monotonic_rejected')
  recordGainEvent(gs, 'guard_rejected')
  recordGainEvent(gs, 'trait_drift_blocked')
  recordGainEvent(gs, 'decoupled_pass')
  recordGainEvent(gs, 'segment_revert')
  recordGainEvent(gs, 'full_revert')
  recordGainEvent(gs, 'habits', { keys: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'] })
  assert.equal(Object.keys(gs.habitCounts).length, 8, 'habitCounts 應上限 8 鍵')
  assert.ok(new TextEncoder().encode(JSON.stringify(gs)).length < 300, 'gainStats 序列化必須小於 300B')
  assert.ok(gs.estTokensSaved >= 1700)

  // 2. 重災段解耦 2-Pass：同時命中高危句法病灶 (>=2) ＋ 角色禁忌詞違規時必觸發 Pass 2；Pass 2 加空話退化時保留 Pass 1
  let calls = 0
  let curText = '林清遠不是沒察覺，而是早就看出陷阱，他語氣很平卻在進行討論，說道：「親愛的，別急著動手。」'
  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            calls += 1
            if (calls === 1) {
              // Pass 1: 清除了對舉與翻譯腔，但刻意保留「親愛的」觸發 Pass 2 聲線微調
              yield { type: 'text-delta', text: '林清遠早就看出陷阱，他與對方商量時說道：「親愛的，別急著動手。」' }
            } else {
              // Pass 2: 故意加華麗空話退化 → 必須被單調保護攔截，保留 Pass 1！
              yield { type: 'text-delta', text: '林清遠在深淵般的星辰與餘暉下說道：「先別急著動手，算了。」' }
            }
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
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          tier2BatchMode: 'single',
          decoupledHeavyPass: 'auto_severe',
          mode: 'standard',
          characterVoices: '林清遠 | 語氣=沉穩克制 | 口頭禪=算了 | 絕不說=親愛的',
        }
      },
      async getCard() { return { id: 'card-recast', name: '解耦測試卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-recast', turn: 1 })
    assert.ok((rpt.tier2.decoupledPasses || 0) >= 1, '雙重違規重災段應觸發解耦 Pass 2')
    assert.ok(!curText.includes('深淵'), 'Pass 2 退化時應保留 Pass 1 結果')
    assert.ok(curText.includes('林清遠早就看出陷阱'))
  } finally {
    dispose()
  }
})

test('Challenge H (A6 天命 + S1c Fibb): 不可變外觀特徵鎖 ＋ 證據鏈 ＋ 58KB 存檔淘汰保護', () => {
  // 1. 角色卡萃取不可變外觀屬性
  const card = {
    name: '銀月騎士',
    description: '林清遠是一位銀髮灰瞳的劍士，性格冷靜寡言。',
  }
  const traits = extractCardImmutableTraits(card)
  assert.ok(traits.global.hair.includes('silver_white'))
  assert.ok(traits.global.eyes.includes('grey_silver'))

  // 2. 直接改寫漂移攔截（銀髮→黑髮、灰瞳→碧眼）＋ 證據鏈結構
  const dHair = detectImmutableTraitDrift('林清遠甩開銀髮轉身離去。', '林清遠甩開黑髮轉身離去。', traits)
  assert.equal(dHair.drifted, true)
  assert.ok(dHair.reason.startsWith('immutable-trait-drift:hair:'))
  assert.equal(dHair.evidence.quote, '黑髮')
  assert.ok(dHair.evidence.expected.includes('銀'))

  const dEye = validateTier2Rewrite('他抬起灰瞳冷冷掃過大廳。', '他抬起碧眼冷冷掃過大廳。', 'strict', { immutableTraits: traits })
  assert.equal(dEye.ok, false)
  assert.ok(dEye.reason.startsWith('immutable-trait-drift:eyes:'))
  assert.ok(dEye.evidence && dEye.evidence.quote === '碧眼')

  // 3. checkVoiceConsistency 證據鏈
  const vProfs = parseCharacterVoices('林清遠 | 語氣=冷靜 | 絕不說=親愛的')
  const vRes = checkVoiceConsistency('林清遠冷聲說道：「親愛的，別鬧了。」', vProfs)
  assert.equal(vRes.evidenceList.length, 1)
  assert.equal(vRes.evidenceList[0].character, '林清遠')
  assert.ok(vRes.evidenceList[0].expected.includes('親愛的'))

  // 4. 58KB 存檔壓力淘汰：冷卡 baselineLexiconByCard & durableLessonsByCard 先退，當前卡與設定／金鑰嚴保！
  const payload = {
    styleHistory: {
      'cold-g': Array.from({ length: 10 }, (_, i) => ({ turn: i + 1, keys: ['x'.repeat(120)] })),
      'active-g': [{ turn: 5, keys: ['paired_reversal'] }],
    },
    baselineLexiconByCard: {
      'id:cold-card': { totalHanzi: 5000, rates: { '冷詞一': 5, '冷詞二': 4, '長詞條佔空間': 3, ['Padding'.repeat(20)]: 2 } },
      'id:active-card': { totalHanzi: 5000, rates: { '熱詞一': 5 } },
    },
    durableLessonsByCard: {
      'id:cold-card': [{ key: 'ledger_metaphor', text: '冷卡教訓', hits: 2, cleanStreak: 0, pending: false }],
      'id:active-card': [{ key: 'paired_reversal', text: '當前卡教訓', hits: 3, cleanStreak: 0, pending: false }],
    },
    gainStats: { skippedLowSignal: 12, estTokensSaved: 5400, habitCounts: { paired_reversal: 5 } },
    settingsByCard: { 'id:active-card': { styleCardText: '珍貴文風卡' } },
    decisionSecrets: { 'openai-compatible': { mode: 'stored', value: 'sk-keep-me' } },
  }
  const pruned = prunePluginDataToBudget(payload, 1400, { activeGameId: 'active-g', activeCardKey: 'id:active-card' })
  assert.equal(pruned.exceeded, false)
  assert.ok(!pruned.data.baselineLexiconByCard?.['id:cold-card'], '冷卡詞頻基線應優先淘汰')
  assert.equal(pruned.data.durableLessonsByCard?.['id:active-card']?.length, 1, '當前卡長期教訓必須保留')
  assert.equal(pruned.data.settingsByCard['id:active-card'].styleCardText, '珍貴文風卡')
  assert.equal(pruned.data.decisionSecrets['openai-compatible'].value, 'sk-keep-me')
  assert.equal(pruned.data.gainStats.skippedLowSignal, 12)
})

test('Challenge I (批次單調保護 + client.js UI 渲染與單段還原點擊)', async () => {
  // 1. 批次路徑單調不退化門控 E2E：第 1 段乾淨修復必套用，第 2 段篇幅膨脹＋堆砌華麗空話必被攔截並保留原文
  let batchCalls = 0
  const seg1Orig = '林清遠停下腳步看著她，這不是意外，而是早就安排好的試探，他心裡清楚這筆帳遲早要清算。'
  const seg2Orig = '蘇映雪轉身望向窗外，這不是錯覺，而是早已註定的結局，她不禁攥緊了手裡的信紙。'
  const seg1Clean = '林清遠停下腳步看著她，這是早就安排好的試探，他心裡清楚此事遲早要有個了斷。'
  const seg2Fluffy = '蘇映雪轉身望向窗外，在深淵星辰與宿命般的低語下，這不是錯覺，而是早已註定的結局，她不禁攥緊了手裡的信紙。'
  let liveText = `${seg1Orig}\n\n${seg2Orig}`
  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            batchCalls += 1
            if (batchCalls === 1) {
              // 批次輸出：[1] 乾淨精簡修復，[2] 膨脹且堆砌華麗空話
              yield { type: 'text-delta', text: `[1]\n${seg1Clean}\n\n[2]\n${seg2Fluffy}` }
            } else {
              // 單段退回與診斷重修也持續輸出膨脹空話，驗證兩道防線皆不放行
              yield { type: 'text-delta', text: seg2Fluffy }
            }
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
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          tier2BatchMode: 'batch',
          mode: 'standard',
          decisionMode: 'off',
        }
      },
      async getCard() { return { id: 'card-batch-mono', name: '批次單調測試卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: liveText } },
      async editTurn({ text }) { liveText = text; return { textVersion: 'v2', text } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-batch-mono', turn: 1 })
    assert.ok((rpt.tier2.monotonicRejected || 0) >= 1, `批次/退回膨脹段應被 monotonicRejected 攔截，實為 ${rpt.tier2.monotonicRejected}`)
    assert.ok(liveText.includes(seg1Clean), `第 1 段乾淨修復應套用，實際全文：\n${liveText}`)
    assert.ok(liveText.includes(seg2Orig), `第 2 段膨脹空話應被退回並保留原文，實際全文：\n${liveText}`)
    assert.ok(!liveText.includes('深淵') && !liveText.includes('宿命般'), '不應混入被攔截的華麗空話')
  } finally {
    dispose()
  }

  // 2. client.js Prism UI 渲染驗證：證據鏈對照、省流與防護戰績、↩ 僅還原此段按鈕點擊與舊版報告相容性
  const clientPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
  const source = fs.readFileSync(clientPath, 'utf8')
  let loaded = null
  const mockReact = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    Fragment: 'Fragment',
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
  }
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(spec) { loaded = spec },
      },
    },
    DecompressionStream: globalThis.DecompressionStream,
    TextDecoder: globalThis.TextDecoder,
    TextEncoder: globalThis.TextEncoder,
    URL: globalThis.URL,
    Blob: globalThis.Blob,
    Map, Set, Uint8Array, DataView, ArrayBuffer, Error, Promise, console, setTimeout, clearTimeout,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(loaded && typeof loaded.factory === 'function')
  const plugin = loaded.factory((id) => (id === 'react' ? mockReact : null))
  const ReportOverlay = plugin.__test?.ReportOverlay
  assert.equal(typeof ReportOverlay, 'function', 'client.js __test 應匯出 ReportOverlay')

  const hostCalls = []
  const mockUi = {
    async callHost(name, payload) {
      hostCalls.push({ name, payload })
      return { ok: true, report: { ...richReport, canUndo: false, reverted: true, diffs: [] } }
    },
  }
  const richReport = {
    mode: 'standard',
    canUndo: true,
    reverted: false,
    features: {
      evidenceFindings: [
        { quote: '黑髮', expected: '角色設定為銀髮（silver_white）' },
      ],
      gainStats: {
        estTokensSaved: 2400,
        skippedLowSignal: 3,
        skippedCleanStreak: 2,
        skippedDecisionSoft: 1,
        shortCircuitedPreRoute: 4,
        monotonicRejected: 1,
        traitDriftBlocked: 1,
        decoupledPasses: 1,
        segmentReverts: 1,
        habitCounts: { paired_reversal: 5, ledger_metaphor: 2 },
      },
    },
    diffs: [
      { index: 0, before: '甲原句', after: '甲改句', reasons: ['簡繁修正'] },
      { index: 2, before: '乙原句', after: '乙改句', reasons: ['Tier 2 批次校對'] },
    ],
  }

  const collectTexts = (node, out = []) => {
    if (node == null || typeof node === 'boolean') return out
    if (typeof node === 'string' || typeof node === 'number') {
      out.push(String(node))
      return out
    }
    if (Array.isArray(node)) {
      for (const ch of node) collectTexts(ch, out)
      return out
    }
    if (node && typeof node === 'object') {
      for (const ch of (node.children || [])) collectTexts(ch, out)
    }
    return out
  }
  const findButtons = (node, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (Array.isArray(node)) {
      for (const ch of node) findButtons(ch, out)
      return out
    }
    if (node.type === 'button') out.push(node)
    for (const ch of (node.children || [])) findButtons(ch, out)
    return out
  }

  const tree = ReportOverlay({ ui: mockUi, gameId: 'g-ui', turn: 2, initialReport: richReport, close: () => {} })
  const allText = collectTexts(tree).join('\n')
  assert.ok(allText.includes('證據鏈對照'), '應渲染證據鏈對照區塊')
  assert.ok(allText.includes('省流與防護戰績'), '應渲染省流與防護戰績區塊')
  assert.ok(allText.includes('↩ 僅還原此段'), '應渲染單段還原按鈕')

  const revertButtons = findButtons(tree).filter((b) => collectTexts(b).join('').includes('↩ 僅還原此段'))
  assert.equal(revertButtons.length, 2, '每段 diff 都應有一個單段還原按鈕')
  await revertButtons[0].props.onClick()
  assert.equal(hostCalls.length, 1)
  assert.equal(hostCalls[0].name, 'dsh-tavern-autoproof/revert-segment')
  assert.deepEqual({ ...hostCalls[0].payload }, { gameId: 'g-ui', turn: 2, diffIndex: 0 })

  // 舊版最小報告相容性（無 evidenceFindings / gainStats / diffs）
  const legacyTree = ReportOverlay({
    ui: mockUi,
    gameId: 'g-ui',
    turn: 1,
    initialReport: { features: {}, diffs: [], canUndo: false },
    close: () => {},
  })
  assert.ok(legacyTree, '舊版最小報告應無例外正常渲染')
})
