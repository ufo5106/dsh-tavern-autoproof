import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, __test } from '../index.mjs'

const {
  buildTurnConstraintHintWithMeta,
  formatVoiceInjectionBlock,
  parseCharacterVoices,
  rotateSampleAnchors,
  classifyAnchorSceneDetail,
  evaluateLocalPreRouteConfidence,
  computeDecayedRecurringHabits,
  evaluateInterventionEfficacy,
  prunePluginDataToBudget,
} = __test

test('Challenge 1: 預算貪婪評分裝箱（Flash P0 保衛戰、升級加權、No-Cut 跳過裝短與誠實回執）', () => {
  // 1a. Flash maxHints=2: 塞滿低分 drift/mirror/behavior/P1 時，高危 P0 (ledgerHardBan + povLeakActive) 必須壓倒性存活
  const flashRes = buildTurnConstraintHintWithMeta(
    ['reduplication_cluster', 'soft_suspense_escalation', 'ledger_metaphor'],
    'aggressive',
    {
      writerTier: 'flash',
      maxTotalChars: 1400,
      maxHints: 2,
      driftHints: ['【EWMA 漂移回正】對白佔比偏低，本輪可拉高。', '【EWMA 漂移回正】句長偏長，本輪可拆短。'],
      mirrorHints: ['【原句自照鏡】上輪出現「不是A，而是B」。', '【原句自照鏡】上輪出現「語氣很平」。'],
      behaviorHints: ['減少段首景物鋪陳。'],
      structuralFlags: ['tidy_ending', 'flat_pacing', 'telling_heavy'],
      povLeakActive: true,
      styleCardText: '【量化節奏基準】短句40%。',
    }
  )
  assert.deepEqual(flashRes.selectedHintIds, ['ledger_hard_ban', 'pov_leak'])
  assert.ok(flashRes.droppedHintIds.includes('drift_0'))
  assert.ok(flashRes.droppedHintIds.includes('mirror_0'))
  assert.ok(flashRes.text.includes('【禁止帳本算帳母題】'))
  assert.ok(flashRes.text.includes('ADR-0083') || flashRes.text.includes('六種外部可觀察線索'))
  // 誠實回執：未被選中的 drift / mirror 不可出現在 injectedItems
  assert.ok(!flashRes.injectedItems.some((it) => it.tag === 'EWMA 漂移回正'))
  assert.ok(!flashRes.injectedItems.some((it) => it.tag === '原句自照鏡'))

  // 1b. 升級加權 (+200)：被標記 escalated 的 dialogue_sandwich (650+200=850) 應超越一般 drift (550) 與 mirror (750)
  const escalatedRes = buildTurnConstraintHintWithMeta(
    ['paired_reversal'],
    'standard',
    {
      maxHints: 2,
      maxTotalChars: 2000,
      structuralFlags: ['dialogue_sandwich'],
      escalatedHabits: ['dialogue_sandwich'],
      mirrorHints: ['【原句自照鏡】上輪出現微動作。'],
      driftHints: ['【EWMA 漂移回正】對白偏少。'],
    }
  )
  assert.ok(escalatedRes.selectedHintIds.includes('dialogue_sandwich'))
  assert.ok(escalatedRes.selectedHintIds.includes('paired_reversal'))
  assert.equal(escalatedRes.selectedHintIds[0], 'dialogue_sandwich')

  // 1c. No-Cut 裝箱：極小預算下，較長的高分提示裝不下時應整條跳過，並裝入較短的次高分提示（不腰斬、不超預算）
  const skipFitRes = buildTurnConstraintHintWithMeta(
    ['ledger_metaphor'],
    'standard',
    {
      maxHints: 3,
      maxTotalChars: 118,
      pacingHint: '【節奏】可引入小變因。',
      pacingState: 'stagnation',
      behaviorHints: ['少用破折號。'],
    }
  )
  assert.ok(skipFitRes.chars <= 118, `不得超預算：${skipFitRes.chars}`)
  assert.ok(!skipFitRes.selectedHintIds.includes('ledger_hard_ban'), '超長 ledger_hard_ban 應整條跳過')
  assert.ok(skipFitRes.selectedHintIds.includes('pacing_hint'), '短 pacing_hint 應成功裝入')
  assert.ok(!skipFitRes.text.endsWith('…'), '不應出現半句腰斬省略號')

  // 1d. 5 槽位文風卡 No-Cut：預算只能裝下前幾行時，整行保留，絕不半行腰斬
  const fiveSlotCard = [
    '【量化節奏基準】純敘事短句 35%｜段均 1.8 句。',
    '【句法與段落】貼著動作寫實推進，長短句錯落。',
    '【感官與留白】少做心理總結，多用觸覺與聲音。',
    '【對白質感】自然口語，保留停頓與倒裝。',
    '【禁忌與收尾】禁止格言升華與帳本隱喻。',
  ].join('\n')
  const cardRes = buildTurnConstraintHintWithMeta([], 'standard', {
    styleCardText: fiveSlotCard,
    maxTotalChars: 90,
  })
  assert.ok(cardRes.chars <= 90)
  assert.ok(cardRes.text.includes('【量化節奏基準】'))
  assert.ok(cardRes.text.includes('【句法與段落】'))
  assert.ok(!cardRes.text.includes('【感官與留白】'), '第三行裝不下時應整行排除')
  assert.ok(!cardRes.text.includes('…'), '多行文風卡縮減不應半句腰斬')
})

test('Challenge 2: KV-Cache 穩定前綴（formatVoiceInjectionBlock 規範順序 byte-for-byte 一致）', () => {
  const profiles = parseCharacterVoices([
    '林清遠 | 語氣=沉穩克制 | 口頭禪=算了 | 例句=「先等等。」',
    '蘇禾 | 語氣=俐落直率 | 口頭禪=走吧 | 例句=「早看過了。」',
    '顧長安 | 語氣=慢條斯理 | 口頭禪=有趣 | 例句=「不妨坐下聊聊。」',
    '沈無塵 | 語氣=冷冽簡短 | 口頭禪=無妨 | 例句=「無妨，交給我。」',
    '葉知秋 | 語氣=溫柔仔細 | 口頭禪=記得 | 例句=「記得帶傘。」',
  ].join('\n'))

  // 2a. 4 輪中在場集合都是前 3 位，但每輪提及/置頂順序不同 → 輸出必須逐位元組完全相同
  const turns = [
    { activeText: '顧長安端起茶杯。', activeCastNames: ['林清遠', '蘇禾', '顧長安'] },
    { activeText: '林清遠抬眼看向門口。', activeCastNames: ['顧長安', '蘇禾', '林清遠'] },
    { activeText: '蘇禾笑著擺了擺手。', activeCastNames: ['顧長安', '林清遠', '蘇禾'] },
    { activeText: '她只是沉默地看著窗外。', activeCastNames: ['顧長安', '蘇禾', '林清遠'] },
  ]
  const rendered = turns.map((t) => formatVoiceInjectionBlock(profiles, {
    presentOnly: true,
    stableOrder: true,
    maxActive: 6,
    activeText: t.activeText,
    activeCastNames: t.activeCastNames,
  }))
  for (let i = 1; i < rendered.length; i++) {
    assert.strictEqual(rendered[i], rendered[0], `第 ${i + 1} 輪 voiceBlock 前綴必須與第 1 輪逐位元組相同`)
  }
  assert.ok(rendered[0].indexOf('林清遠') < rendered[0].indexOf('蘇禾'))
  assert.ok(rendered[0].indexOf('蘇禾') < rendered[0].indexOf('顧長安'))

  // 2b. 溢出搶位：5 位皆在場但 maxActive=2，本輪點名第 4 與第 5 位 → 必搶下名額，且仍依原定義順序渲染
  const overflow = formatVoiceInjectionBlock(profiles, {
    presentOnly: true,
    stableOrder: true,
    maxActive: 2,
    activeText: '葉知秋與沈無塵同時轉過身來。',
    activeCastNames: ['林清遠', '蘇禾', '顧長安', '沈無塵', '葉知秋'],
  })
  assert.ok(overflow.includes('沈無塵') && overflow.includes('葉知秋'))
  assert.ok(!overflow.includes('林清遠') && !overflow.includes('蘇禾'))
  assert.ok(overflow.indexOf('沈無塵') < overflow.indexOf('葉知秋'), '搶位後仍應依角色卡原始定義順序輸出')

  // 2c. 非 presentOnly 舊行為向後相容（不傳 stableOrder 時提及角浮頂）
  const legacyBlock = formatVoiceInjectionBlock(profiles, {
    maxItems: 3,
    activeText: '這輪找葉知秋談話。',
  })
  assert.ok(legacyBlock.split('\n')[1].includes('葉知秋'))
})

test('Challenge 3: E2E 生成前決策路由高信心短路（含正例與 3 種對抗負例）', async () => {
  const twoChars = [
    '林清遠 | 語氣=沉穩克制 | 例句=「先等等。」',
    '蘇禾 | 語氣=俐落直率 | 例句=「早看過了。」',
  ].join('\n')
  const anchors = [
    '[日常過場] 他泡了壺熱茶坐在桌邊翻書，窗外陽光斜照進屋裡。',
    '[動作緊張] 他踹開木門衝進雨巷，反手抽出短刃逼退對方兩步。',
    '[情感親密] 他靠在肩頭低聲哄著，掌心溫熱貼近耳畔，她臉紅耳根發燙。',
  ].join('\n---\n')

  // 單元檢查：衝突關鍵詞並列 → confidence 不可為 high
  const mixedConf = classifyAnchorSceneDetail('他踹開木門拔出短刃逼退對方，同時拍案冷斥怒目質問。')
  assert.notEqual(mixedConf.confidence, 'high', 'action 與 conflict 同時命中 2+ 詞時不可誤判 high')

  const makeHarness = (voiceStr) => {
    let judgeCalls = 0
    let turnSec = null
    const handlers = new Map()
    const dispose = apply({
      _disableLog: true,
      tavern: {
        apiVersion: 11,
        capabilities: { decisionJudge: true },
        async decisionJudgeStatus() {
          return { available: true, provider: 'host-mock', model: 'mock-decider', capabilities: { choice: true, noul: true } }
        },
        async judgeDecision({ questions }) {
          judgeCalls += 1
          const answers = {}
          for (const q of questions) {
            if (q.id === 'scene_kind') answers.scene_kind = { choice: 'action' }
            if (q.id === 'focus_char') answers.focus_char = { choice: 'char_1' }
          }
          return { provider: 'host-mock', model: 'mock-decider', answers }
        },
        gameSettings() {},
        turnSection(spec) { turnSec = spec },
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved() {},
        handle(name, fn) { handlers.set(name, fn) },
        async getGameSettings() {
          return {
            enabled: true,
            tier2: false,
            decisionMode: 'auto',
            decisionSource: 'auto',
            sampleAnchorsEnabled: true,
            sampleAnchorsText: anchors,
            characterVoices: voiceStr,
          }
        },
        async getCard() { return { id: 'card-short', name: '短路測試卡', description: '繁體。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '他衝出門外閃避攻擊，林清遠緊隨其後。' } },
        async readTurnData() { return null },
        async saveTurnData() {},
      },
    })
    return {
      getCalls: () => judgeCalls,
      turnSec,
      handlers,
      dispose,
    }
  }

  // Case A (正例): 多角色卡 + 明確高信心 action + 明確點名林清遠 → 必短路 (judgeCalls === 0)
  const hA = makeHarness(twoChars)
  const txtA = await hA.turnSec.text({
    gameId: 'g-sc-a',
    input: '林清遠猛然拔出長刀衝上前格擋劈來的鐵棍，順勢反擊逼退刺客！',
  })
  assert.equal(hA.getCalls(), 0, 'Case A 高信心場景+明確點名應短路跳過決策模型')
  assert.ok(txtA.includes('[動作緊張]'))
  assert.ok(txtA.includes('林清遠'))
  const rptA = await hA.handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-sc-a', turn: 1 })
  assert.equal(rptA.features.decisionRoute.skipped, true)
  assert.equal(rptA.features.decisionRoute.source, 'local-shortcut')
  assert.ok((rptA.features.thermostatReceipt?.injectedItems || []).some((it) => it.tag.includes('本地高信心短路')))
  hA.dispose()

  // Case B (正例): 單角色卡 + 明確高信心 intimate → 必短路 (judgeCalls === 0)
  const hB = makeHarness('蘇禾 | 語氣=溫柔 | 例句=「別怕。」')
  const txtB = await hB.turnSec.text({
    gameId: 'g-sc-b',
    input: '我輕輕擁抱住她貼近耳畔低聲哄著，掌心溫熱讓她臉紅發燙。',
  })
  assert.equal(hB.getCalls(), 0, 'Case B 單角色卡+高信心 intimate 應短路')
  assert.ok(txtB.includes('[情感親密]'))
  hB.dispose()

  // Case C (對抗負例): 多角色卡 + 高信心 action 但只有代詞「她」→ 不可短路 (judgeCalls === 1)
  const hC = makeHarness(twoChars)
  await hC.turnSec.text({
    gameId: 'g-sc-c',
    input: '我拉著她翻身躲過劈來的長刀，立刻拔出短刃反擊格擋！',
  })
  assert.equal(hC.getCalls(), 1, 'Case C 代詞模糊不可短路，必須交給決策模型')
  hC.dispose()

  // Case D (對抗負例): 多角色卡 + 點名林清遠 + 模糊 daily 輸入（存在範例池）→ 不可短路 (judgeCalls === 1)
  const hD = makeHarness(twoChars)
  await hD.turnSec.text({
    gameId: 'g-sc-d',
    input: '我看了林清遠一眼，隨口問他接下來打算怎麼辦。',
  })
  assert.equal(hD.getCalls(), 1, 'Case D 模糊 daily 場景不可短路')
  hD.dispose()

  // Case E (對抗負例): 多角色卡 + 點名林清遠 + 混雜衝突關鍵詞（action + conflict 並列）→ 不可短路 (judgeCalls === 1)
  const hE = makeHarness(twoChars)
  await hE.turnSec.text({
    gameId: 'g-sc-e',
    input: '林清遠踹開木門拔出短刃逼退對方，同時拍案冷斥怒目質問。',
  })
  assert.equal(hE.getCalls(), 1, 'Case E 場景信號衝突（confidence != high）不可短路')
  hE.dispose()

  // 直接單元驗證 evaluateLocalPreRouteConfidence 回傳結構
  const uRes = evaluateLocalPreRouteConfidence({
    input: '林清遠拔出長刀衝上前格擋劈來的鐵棍，順勢反擊逼退刺客！',
    voiceProfiles: parseCharacterVoices(twoChars),
    anchorsPool: anchors,
  })
  assert.equal(uRes.canShortCircuit, true)
  assert.equal(uRes.sceneKind, 'action')
  assert.equal(uRes.focusChar, '林清遠')
})

test('Challenge 4: RRF 範例輪轉（防漂移劫持場景、純漂移拉回、鄰居回退與詞彙重疊平手打破）', () => {
  const mixedPool = [
    '[日常過場] 「走了嗎？」「剛出門。」「帶傘沒？」「帶了。」「早點回來。」「知道了。」兩人道別後便各自散去。',
    '[日常過場] 「你吃過沒？」「吃了麵。」「好吃嗎？」「還行。」「那待會見。」「好。」簡短寒暄兩句後他掛斷了電話。',
    '[動作緊張] 他翻身躲過迎面砸來的鐵棍，反手抽出腰間短刃劈開木箱，腳尖踩碎地面積水逼退來人。',
    '[動作緊張] 「低頭！」他猛地扯開她閃過飛射而來的弩箭，「右翼還有一組！」「交給我！」兩人同時突進反擊。',
    '[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫進屋內，遠處暮色沉靜無聲。',
  ].join('\n---\n')

  // 4a. 防劫持：sceneHint='action' + drift='dialogue_too_low' 時，絕不可被高對白 [日常過場] 搶走前兩名
  const antiHijack = rotateSampleAnchors(mixedPool, {
    offset: 0,
    limit: 2,
    sceneHint: 'action',
    driftVector: { drifts: [{ direction: 'dialogue_too_low' }] },
  })
  assert.equal(antiHijack.rrfUsed, true)
  assert.equal(antiHijack.matchedScene, 'action')
  assert.equal(antiHijack.matchedCount, 2)
  assert.ok(antiHijack.selected[0].includes('低頭！'), '有對白的 [動作緊張] 應同時命中雙榜排第 1')
  assert.ok(antiHijack.selected[1].includes('[動作緊張]'), '第 2 名仍應是 [動作緊張]，不可被 [日常過場] 劫持')

  // 4b. 純漂移（無 sceneHint）：too_long_sentences 偏愛短句/高 shortSentRatio；dialogue_too_low 偏愛純對白
  const driftDial = rotateSampleAnchors(mixedPool, {
    offset: 0,
    limit: 2,
    driftVector: { drifts: [{ direction: 'dialogue_too_low' }] },
  })
  assert.ok(driftDial.selected.every((s) => s.includes('「')))

  // 4c. 詞彙重疊平手打破（同為 [動作緊張]，contextText 提到「弩箭」應把弩箭範例排第一）
  const lexTie = rotateSampleAnchors(mixedPool, {
    offset: 0,
    limit: 1,
    sceneHint: 'action',
    contextText: '屋頂突然飛射出數支弩箭！',
  })
  assert.ok(lexTie.selected[0].includes('弩箭'), '同場景平手時應由 contextText 詞彙重疊勝出')
})

test('Challenge 5: 半衰期衰減、結構性結案、隔輪復發偵測與 E2E 6 輪恆溫器回放', async () => {
  // 5a. 單調性與遠古稀疏失效
  const ancient = computeDecayedRecurringHabits([
    { turn: 1, keys: ['paired_reversal'] },
    { turn: 2, keys: [] },
    { turn: 3, keys: [] },
    { turn: 4, keys: [] },
    { turn: 5, keys: ['paired_reversal'] },
    { turn: 6, keys: [] },
    { turn: 7, keys: [] },
    { turn: 8, keys: [] },
    { turn: 9, keys: ['paired_reversal'] },
  ], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 })
  assert.ok(!ancient.active.includes('paired_reversal'), '隔 4 輪才出現一次的遠古舊帳不應跨過半衰期門檻')
  assert.ok(ancient.scores.paired_reversal < 2200)

  // 5b. 連 2 輪潔淨結構性結案
  const cured = computeDecayedRecurringHabits([
    { turn: 1, keys: ['paired_reversal'] },
    { turn: 2, keys: ['paired_reversal'] },
    { turn: 3, keys: ['paired_reversal'] },
    { turn: 4, keys: [] },
    { turn: 5, keys: [] },
  ], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 })
  assert.ok(!cured.active.includes('paired_reversal'))
  assert.ok(cured.resolvedByCleanStreak.includes('paired_reversal'))

  // 5c. 隔輪復發偵測
  const relapse = evaluateInterventionEfficacy([
    { turn: 1, keys: ['paired_reversal'], injectedHabits: ['paired_reversal'], mirrorSnippets: { paired_reversal: '不是意外，而是安排' } },
    { turn: 2, keys: [], injectedHabits: ['paired_reversal'] },
    { turn: 3, keys: ['paired_reversal'], injectedHabits: [], mirrorSnippets: { paired_reversal: '不是誤會，而是算計' } },
  ])
  assert.ok(relapse.relapsedHabits.includes('paired_reversal'))
  assert.ok(relapse.escalatedHabits.includes('paired_reversal'))
  assert.ok(relapse.vsMirrorNotes.some((n) => n.includes('隔輪復發')))

  // 5d. E2E 6 輪回放：T1-T3 連續犯 paired_reversal → T4-T5 乾淨 → T6 turnSection 應不再注入 paired_reversal
  const handlers = new Map()
  let turnSec = null
  const turnTexts = {
    1: '這不是意外，而是早就安排好的局。他盯著桌面上的茶杯。',
    2: '這並非巧合，而是有人刻意為之。她輕輕推開木門。',
    3: '這不是誤會，而是他早已看穿了一切。門外風聲漸大。',
    4: '他推開木門走進院子，雨水沿著屋簷落在石階上。',
    5: '她把茶壺提回爐邊，窗外天色已經漸漸暗了下來。',
  }
  let curTurn = 1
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
      async getGameSettings() { return { enabled: true, tier2: false, preHint: true, mode: 'standard' } },
      async getCard() { return { id: 'card-decay-e2e', name: '衰減測試卡', description: '繁體。' } },
      async getTurnState() { return { turn: curTurn } },
      async getTurn({ turn }) { return { turn, textVersion: `v${turn}`, rawText: turnTexts[turn] || '' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  try {
    for (let t = 1; t <= 3; t++) {
      curTurn = t
      await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-decay-e2e', turn: t })
    }
    const hintAfterT3 = await turnSec.text({ gameId: 'g-decay-e2e', input: '繼續' })
    assert.ok(hintAfterT3.includes('不是A，而是/是B'), 'T3 連犯後應注入 paired_reversal 提醒')

    for (let t = 4; t <= 5; t++) {
      curTurn = t
      await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-decay-e2e', turn: t })
    }
    const hintAfterT5 = await turnSec.text({ gameId: 'g-decay-e2e', input: '繼續' })
    assert.ok(!hintAfterT5.includes('不是A，而是/是B'), 'T4-T5 連續兩輪潔淨後，結構性結案應撤除 paired_reversal 提醒')
  } finally {
    dispose()
  }
})

test('Challenge 6: prunePluginDataToBudget 價值分層淘汰（冷存檔歷史優先於當前局黃金範例）', () => {
  const payload = {
    styleHistory: {
      'cold-old': Array.from({ length: 12 }, (_, i) => ({ turn: i + 1, keys: ['x'.repeat(120)] })),
      'active-game': [{ turn: 10, keys: ['paired_reversal'] }],
    },
    goldenAnchorsByGame: {
      'active-game': [{ turn: 9, text: '當前局珍貴黃金範例'.repeat(12) }],
    },
    settingsByCard: { 'id:vip': { styleCardText: '珍貴文風卡' } },
    settingsByGame: { 'active-game': { mode: 'standard' } },
    hostBaselineByGame: { 'cold-old': { mode: 'standard' } },
    decisionSecrets: { 'openai-compatible': { mode: 'stored', value: 'sk-keep-me' } },
  }

  // 1200 B 預算下，應淘汰冷局 styleHistory 而完整保留當前局 goldenAnchorsByGame
  const res = prunePluginDataToBudget(payload, 1200, { activeGameId: 'active-game' })
  assert.equal(res.exceeded, false)
  assert.ok(res.prunedHistoryEntries >= 1)
  assert.equal(res.data.goldenAnchorsByGame?.['active-game']?.length, 1, '當前局黃金範例絕不可被冷局歷史先淘汰掉')
  assert.equal(res.data.styleHistory?.['active-game']?.length, 1, '當前局歷史也應優先保留')
  assert.equal(res.data.settingsByCard['id:vip'].styleCardText, '珍貴文風卡')
  assert.equal(res.data.decisionSecrets['openai-compatible'].value, 'sk-keep-me')

  // 極端超小預算仍須安全終止並保護設定與金鑰
  const extreme = prunePluginDataToBudget(payload, 150, { activeGameId: 'active-game' })
  assert.equal(extreme.exceeded, true)
  assert.equal(extreme.data.settingsByCard['id:vip'].styleCardText, '珍貴文風卡')
  assert.equal(extreme.data.decisionSecrets['openai-compatible'].value, 'sk-keep-me')
  assert.ok(!extreme.data.goldenAnchorsByGame, '極端壓力下最後一線才會清空當前局黃金範例')
})
