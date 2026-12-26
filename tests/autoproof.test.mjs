import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { __test, apply, inject } from '../index.mjs'

const {
  splitSegments,
  editableParts,
  diffProtected,
  rebuildKeepingProtected,
  applyCharFixes,
  isProtectedLine,
  semanticHits,
  numberedSegments,
  detectCardScript,
  readCardStyleSpec,
  buildRewriteSystem,
  runOfflineProof,
} = __test

test('HTML 與程式碼區塊切分：巢狀 div、行內反引號、敘事標籤與 style 區塊', () => {
  const raw = [
    '他推開門，看見 `<div class="inline">示例</div>` 幾個字。',
    '<now_plot>',
    '這段是敘事標籤裡的繁體正文，有简體字应该被修。',
    '</now_plot>',
    '```js',
    'const x = "<div>not html</div>"',
    '```',
    '<div class="status"><div class="inner">简体状态栏</div><style>.a{color:red}</style></div>',
    '最後一行正文。',
  ].join('\n')

  const segs = splitSegments(raw)
  const htmlSegs = segs.filter(s => s.type === 'html')
  const codeSegs = segs.filter(s => s.type === 'code')
  assert.equal(htmlSegs.length, 1)
  assert.ok(htmlSegs[0].content.includes('<div class="status">'))
  assert.ok(htmlSegs[0].content.includes('<style>.a{color:red}</style>'))
  assert.equal(codeSegs.length, 1)
  assert.ok(codeSegs[0].content.includes('```js'))

  // Tier 1 只改 text 段，不動 html 與 code
  const out = segs.map(s => (s.type === 'text' ? applyCharFixes(s.content).text : s.content)).join('')
  assert.equal(diffProtected(raw, out), '')
  assert.ok(out.includes('简体状态栏')) // HTML 內原文不變
  assert.ok(out.includes('const x = "<div>not html</div>"')) // 程式碼塊不變
  assert.ok(out.includes('簡體字應該被修')) // 敘事標籤內正文被修復
})

test('applyCharFixes：避免誤傷人名／地支／山谷，並支援 simp 模式', () => {
  const text = '于先生與范公子丑時在山谷會面，于是谈起范围与丑陋之事。'
  const trad = applyCharFixes(text, { toScript: 'trad' })
  assert.ok(trad.text.includes('于先生'))
  assert.ok(trad.text.includes('范公子'))
  assert.ok(trad.text.includes('丑時'))
  assert.ok(trad.text.includes('山谷'))
  assert.ok(trad.text.includes('於是談起範圍與醜陋之事'))

  const simp = applyCharFixes('「這是繁體氣息與視線。」', { toScript: 'simp' })
  assert.equal(simp.text, '「这是繁体气息与视线。」')
})

test('detectCardScript 與 readCardStyleSpec：自動偵測卡字形與讀取【文風基準】', () => {
  const simpCard = {
    description: '这是一个简体中文人物卡，里面有很多简体字用来测试自动识别功能是否正常。',
    first_mes: '他走进客栈，环顾四周，然后坐下来喝茶。',
  }
  assert.equal(detectCardScript(simpCard), 'simp')

  const tradCard = {
    description: '這是一個繁體中文人物卡，裡面有很多繁體字用來測試自動識別功能是否正常。',
    character_book: {
      entries: [
        {
          comment: '【文風基準】古風武俠範本',
          enabled: true,
          content: '```json\n{"dashLimit": 0.5, "maxSegments": 5}\n```\n對白簡練，少用破折號。',
        },
      ],
    },
  }
  assert.equal(detectCardScript(tradCard), 'trad')
  const spec = readCardStyleSpec(tradCard)
  assert.deepEqual(spec.limits, { dashLimit: 0.5, maxSegments: 5 })
  assert.equal(spec.styleGuide, '對白簡練，少用破折號。')
  assert.ok(buildRewriteSystem('simp').includes('統一使用簡體中文'))
  assert.ok(buildRewriteSystem('trad', spec.styleGuide).includes('對白簡練，少用破折號。'))
})

test('正則收緊與分段上限：action_inflation 不誤傷普通對稱詞，numberedSegments 遵守上限', () => {
  // 普通短句不應誤中 action_inflation
  const normal = '他看了一眼窗外，看清來人是誰後便收回視線。'
  const hitsNormal = semanticHits(normal, [], { mode: 'conservative' })
  assert.equal(hitsNormal.some(h => h.key === 'action_inflation'), false)

  // 真頂真拆解應命中
  const echo = '他點了點頭，點頭的幅度極小。'
  const hitsEcho = semanticHits(echo, [], { mode: 'conservative' })
  assert.equal(hitsEcho.some(h => h.key === 'action_inflation'), true)

  // 保護短句
  assert.equal(isProtectedLine('井底沒有底。'), true)
  assert.equal(isProtectedLine('「都別下去。」'), true)

  // 分段上限
  const manyLines = Array.from({ length: 12 }, (_, i) =>
    `第${i + 1}段：這不是誤會，而是實實在在的線索，他點了點頭，點頭的幅度極小。`
  ).join('\n')
  const segs = splitSegments(manyLines)
  const numbered = numberedSegments(segs, false, ['paired_reversal', 'action_inflation'], { mode: 'standard', maxSegments: 4 })
  assert.equal(numbered.length, 4)
})

test('runOfflineProof 與宿主生命周期：versionSignal 與 saveTurnData 去重', async () => {
  const raw = '这并不是巧合，而是早有预谋。\n<div class="bar">状态</div>'
  const offline = runOfflineProof(raw, { mode: 'standard' })
  assert.equal(offline.edited, true)
  assert.ok(offline.finalText.includes('<div class="bar">状态</div>'))
  assert.equal(diffProtected(raw, offline.finalText), '')

  assert.equal(inject.tavern.required, true)
  assert.equal(inject.llm.required, false)

  let settledHandler = null
  const savedTurnMap = new Map()
  let editCalls = 0
  const mockCtx = {
    _disableLog: true,
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection() {},
      onTurnSettled(fn) { settledHandler = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle() {},
      async getGameSettings() { return { enabled: true, tier2: false, mode: 'standard', script: 'auto' } },
      async getCard() { return { description: '繁體中文設定描述與人物背景故事。' } },
      async getTurnState() { return { turn: 1 } },
      async readTurnData({ gameId, turn }) { return savedTurnMap.get(`${gameId}:${turn}`) || null },
      async saveTurnData({ gameId, turn, textVersion, data }) {
        savedTurnMap.set(`${gameId}:${turn}`, { textVersion, data })
      },
      async editTurn({ text }) {
        editCalls++
        return { textVersion: 'v2', text }
      },
    },
  }

  apply(mockCtx)
  assert.ok(settledHandler)
  await settledHandler({
    gameId: 'g-test',
    turn: 1,
    textVersion: 'v1',
    rawText: '这里的风很冷。<div class="hp">100</div>',
  })
  assert.equal(editCalls, 1)
  assert.equal(savedTurnMap.get('g-test:1')?.textVersion, 'v2')

  // 模擬重啟後同一 textVersion v2 再次進入，應從 readTurnData 命中快取而不重複寫回
  await settledHandler({
    gameId: 'g-test',
    turn: 1,
    textVersion: 'v2',
    rawText: '這裡的風很冷。<div class="hp">100</div>',
  })
  assert.equal(editCalls, 1)
})

test('v1.30 新增規則：光桿頂真、碎步動作鏈、程度副詞密度、方向回聲與 Tier1 錯字', () => {
  // 1. 光桿頂真應命中 action_inflation
  const bareSamples = [
    '在黑暗裡往上退，退到五丈上還有。',
    '拽著那線氣往一個方向偏，偏的方向是井壁。',
    '井裡的水還在往上湧。湧到井沿時，那團黑裡浮上來一隻手。',
    '堂外那條黑道上一聲喊從墻那邊傳進來，喊得氣都不順。',
  ]
  for (const s of bareSamples) {
    const hits = semanticHits(s, [], { mode: 'conservative' })
    assert.equal(hits.some(h => h.key === 'action_inflation'), true, `應命中 action_inflation: ${s}`)
  }

  // 代詞「你…你的」不應誤中光桿頂真
  const pronounSafe = '你站在隊伍裡。你的名帖還在裡面。'
  assert.equal(semanticHits(pronounSafe, [], { mode: 'conservative' }).some(h => h.key === 'action_inflation'), false)

  // 2. 碎步動作鏈（把…托起來→滑下去→舉起來）應命中 action_chain
  const chainSample = '阿衡把那截布托起來，石子從四角滑下去，他把布條舉起來又站住。'
  assert.equal(semanticHits(chainSample, [], { mode: 'standard' }).some(h => h.key === 'action_chain'), true)

  // 3. 程度副詞密度「得極／得很／極X」同段出現 2 次以上應命中 degree_cluster
  const degSample = '他把這幾個字念得很慢，聲音壓得極低。'
  assert.equal(semanticHits(degSample, [], { mode: 'standard' }).some(h => h.key === 'degree_cluster'), true)

  // 4. 方向介詞回聲僅在 aggressive 命中 prep_echo
  const prepSample = '另一頭往井裡去，往井裡去的那一段被水拉直了。'
  assert.equal(semanticHits(prepSample, [], { mode: 'standard' }).some(h => h.key === 'prep_echo'), false)
  assert.equal(semanticHits(prepSample, [], { mode: 'aggressive' }).some(h => h.key === 'prep_echo'), true)

  // 5. 中文敘事英文殘留應命中 stray_english
  assert.equal(semanticHits('口開到山門Unmounted的殿前。', [], { mode: 'conservative' }).some(h => h.key === 'stray_english'), true)

  // 6. Tier 1 錯字修正：的的水 / 射日之徵
  const fixed = applyCharFixes('他擰袖口的的水，談起射日之徵。', { toScript: 'trad' })
  assert.equal(fixed.text, '他擰袖口的水，談起射日之征。')
})

test('v1.31 純本地規則：引號雙向規範、網文模板詞庫、節奏/升華尾句/六感與防幻覺守門', () => {
  const {
    normalizeQuotes,
    scanWebNovelAiTells,
    analyzeLocalNovelHealth,
    isSensitiveNsfwSegment,
    isDialogueProtectedParagraph,
    validateTier2Rewrite,
    normalizeSettings,
  } = __test

  // 1. 雙向引號規範化（繁/簡）
  const qTrad = normalizeQuotes('他說：“別動，這裡有‘秘密’。”而且他喊了"小心"。', 'trad_corner')
  assert.equal(qTrad.text, '他說：「別動，這裡有『秘密』。」而且他喊了「小心」。')
  assert.equal(normalizeQuotes(qTrad.text, 'trad_corner').converted, 0) // 冪等
  const qSimp = normalizeQuotes('他说：「别动，这里有『秘密』。」', 'simp_curly')
  assert.equal(qSimp.text, '他说：“别动，这里有‘秘密’。”')

  // 2. 網文模板詞庫與千字密度門檻
  const lexHit = scanWebNovelAiTells('他嘴角勾起，眼中閃過一絲冷意，不由自主地深吸一口氣。', 'balanced')
  assert.equal(lexHit.triggered, true)
  assert.ok(lexHit.t1Count >= 3)
  // 單次正常使用「微微」在長文中不應觸發弱化副詞過密
  const longClean = '他推開木門走進院子，桌上放著半碗涼茶。'.repeat(12) + '他微微點頭。'
  const lexClean = scanWebNovelAiTells(longClean, 'balanced')
  assert.equal(lexClean.softTriggered, false)

  // 3. 純本地節奏 CV、升華尾句與六感平衡
  const flatText = [
    '他站在門前看著夜色裡的燈火和屋簷上的影子。',
    '她坐在桌邊看著杯子裡的茶葉和窗外飄落的葉子。',
    '風吹過院子裡的青石板與牆角那棵老樹的枝椏。',
    '他低下頭看著地面上被拉長的影子與微弱的燈光。',
    '這一刻，他終於明白命運的齒輪早已悄悄轉動。',
  ].join('\n')
  const health = analyzeLocalNovelHealth(flatText, 'full')
  assert.ok(health.aphorismEndings.length >= 1)
  assert.ok(health.sensory && health.sensory.counts['視覺'] > 0)

  // 4. NSFW 安全分流與對話保護區
  assert.equal(isSensitiveNsfwSegment('他的手指撫過她滾燙的乳頭與濕潤的花穴，低聲喘息。'), true)
  assert.equal(isSensitiveNsfwSegment('他走到窗邊看著遠處的山嵐，把茶杯放回桌上。'), false)
  assert.equal(isDialogueProtectedParagraph('「喂，別亂動啊你！」'), true)
  assert.equal(isDialogueProtectedParagraph('他走到門邊把門鎖上，回頭看著桌上那封信。'), false)

  // 5. 防幻覺與數字等價守門員
  assert.equal(validateTier2Rewrite('他走了三百步，花了二兩銀子。', '他走了300步，花了2兩銀子。', 'strict').ok, true)
  assert.equal(validateTier2Rewrite('他走了三百步，花了二兩銀子。', '他走了500步，花了2兩銀子。', 'strict').ok, false)
  assert.equal(
    validateTier2Rewrite('他點點頭把門關上。', '他嘴角勾起，眼中閃過一絲冷意，心中一動把門關上。', 'strict').reason,
    'introduced-ai-tells'
  )

  // 6. 設定檔位正規化 + 深度美學 Prompt
  const cfg = normalizeSettings({ nsfwRouting: 'invalid_val', tier2Route: 'tool_then_text', aiLexiconLevel: 'strict', historyWindow: 99 })
  assert.equal(cfg.nsfwRouting, 'bypass_local')
  assert.equal(cfg.tier2Route, 'tool_then_text')
  assert.equal(normalizeSettings({ tier2Route: 'unknown' }).tier2Route, 'text')
  assert.equal(cfg.aiLexiconLevel, 'strict')
  assert.equal(cfg.historyWindow, 12)
  assert.ok(buildRewriteSystem('trad', '', 'deep').includes('替換不複用'))
})

test('v1.33 品質強化：精準定位、動態對照範例、Best-of-N 評分、動作冷卻池與 StoryScope 結構糾偏', () => {
  const {
    locateParagraphIssues,
    pickContrastiveExemplars,
    scoreRewriteCandidate,
    extractTurnMicroActions,
    analyzeTurnNarrativeFingerprint,
    buildTurnConstraintHint,
    normalizeSettings,
  } = __test

  // 1. 精準病灶定位：對話保護區啟用時不應誤抓台詞內的詞
  const para = '「你別再嘴角勾起冷笑了！」他眼中閃過一絲寒意，進行了細緻的觀察。'
  const spansProtected = locateParagraphIssues(para, ['local_webnovel_lexicon'], { protectDialogue: true })
  assert.equal(spansProtected.includes('嘴角勾起'), false)
  assert.equal(spansProtected.includes('眼中閃過'), true)
  assert.ok(spansProtected.some(s => s.includes('進行了細緻的觀察')))

  // 2. 動態正反面極簡對照範例（依命中按需抽取，支援繁簡）
  const exTrad = pickContrastiveExemplars(['action_inflation', 'paired_reversal', 'reduplication_cluster'], { toScript: 'trad', maxItems: 2 })
  assert.equal(exTrad.length, 2)
  assert.ok(exTrad[0].includes('點了點頭'))
  const exSimp = pickContrastiveExemplars(['paired_reversal'], { toScript: 'simp', maxItems: 2 })
  assert.ok(exSimp[0].includes('改为'))

  // 3. Best-of-N 本地確定性評分器：真修復勝過照抄，幻覺數字直接判 -Infinity
  const orig = '他嘴角勾起，眼中閃過一絲冷意，走過去拿起茶杯。'
  const lazyCopy = orig
  const goodFix = '他扯了扯嘴角，走過去端起茶杯。'
  const hallucinatedNum = '他扯了扯嘴角，拿起了300個茶杯。'
  assert.ok(scoreRewriteCandidate(orig, goodFix, 'strict').score > scoreRewriteCandidate(orig, lazyCopy, 'strict').score)
  assert.equal(scoreRewriteCandidate(orig, hallucinatedNum, 'strict').ok, false)

  // 4. 跨輪微動作提取（忽略純對話行）
  const micro = extractTurnMicroActions('「嘴角勾起什麼？」\n他喉結滾動了一下，呼吸一滯。')
  assert.equal(micro.counts['嘴角勾起'], undefined)
  assert.equal(micro.counts['喉結滾動'], 1)
  assert.equal(micro.counts['呼吸一滯'], 1)

  // 5. StoryScope 敘事結構指紋與統一生成前提醒
  const fp = analyzeTurnNarrativeFingerprint('他推開門看了一眼。\n那一刻，他終於明白命運的齒輪已經開始轉動。')
  assert.equal(fp.tidyEnding, true)
  assert.ok(fp.flags.includes('tidy_ending'))

  const hint = buildTurnConstraintHint(['paired_reversal'], 'standard', {
    cooldownWords: ['喉結滾動', '呼吸一滯'],
    structuralFlags: ['tidy_ending'],
  })
  assert.ok(hint.includes('喉結滾動、呼吸一滯'))
  assert.ok(hint.includes('心理頓悟／說教總結'))

  // 6. 新設定正規化
  const s = normalizeSettings({ bestOfN: 'smart_2', cooldownPool: 'report', narrativeSteering: 'invalid' })
  assert.equal(s.bestOfN, 'smart_2')
  assert.equal(s.cooldownPool, 'report')
  assert.equal(s.narrativeSteering, 'inject')

  // 7. 簡繁詞組補齊（嘴里/喉嚨里/耳朵里/杯里/隊里/帶着/壓着/团/一分鍾/通道里/半形逗號）＋ 去除寫死古風人名例句
  const phraseOut = applyCharFixes('她嘴里含着水，耳朵里塞著耳機，杯里是溫水，隊里抓成一团，一分鍾後在通道里低頭,便笑了。', { enablePhrases: true, toScript: 'trad' })
  assert.equal(phraseOut.text, '她嘴裡含著水，耳朵裡塞著耳機，杯裡是溫水，隊裡抓成一團，一分鐘後在通道裡低頭，便笑了。')
  const sysPrompt = buildRewriteSystem('trad', '', 'deep')
  assert.equal(/[\u4e00-\u9fff]{2,3}道[：:]/.test(sysPrompt), false)

  // 8. 三明治對話模板與動詞三連排比偵測＋提醒
  const swText = [
    '「你砍甲隊員那兩步，砍乙隊員的背，砍隊長出來救人的那一下。」',
    '「他收手那件事我哥也幹過。」她說話很平，手卻把帽衫抓成一團，「我哥那兩場我都在場邊。」',
    '「我在樓下翻了半小時舊檔案。」她把照片一張張攤開，「這上面是前任隊長。」',
  ].join('\n')
  const swFp = analyzeTurnNarrativeFingerprint(swText)
  assert.ok(swFp.dialogueSandwichCount >= 2)
  assert.ok(swFp.verbTripleCount >= 1)
  assert.ok(swFp.flags.includes('dialogue_sandwich'))
  assert.ok(swFp.flags.includes('verb_triple_parallel'))
  const swHint = buildTurnConstraintHint([], 'standard', { structuralFlags: swFp.flags })
  assert.ok(swHint.includes('三明治格式'))
  assert.ok(swHint.includes('三連排比'))
})

test('v1.35 無微調品質提升：實體名詞鎖、角色知識與台詞邊界門、正面文風卡與口頭取樣', async () => {
  const {
    parseCustomEntityRules,
    extractCardOmissionLocks,
    applyEntityLocks,
    detectInfoDumpDialogue,
    buildTurnConstraintHint,
    normalizeSettings,
  } = __test

  // 1. 自訂實體映射表解析（支援 = / -> / =>，過濾單字與註解）
  const customRules = parseCustomEntityRules('# comment\n亞里斯多=亞里斯多德\n黑森林谷->黑森林山谷\n銀月騎士=>銀月騎士團\n壞=好\n林深=林深')
  assert.equal(customRules.length, 3)
  assert.equal(customRules[0].from, '亞里斯多')
  assert.equal(customRules[0].to, '亞里斯多德')
  assert.equal(customRules[2].to, '銀月騎士團')

  // 2. 角色卡專有名詞自動缺字鎖（支援 card.name／keys／括號詞彙，僅鎖 4~6 字詞且跳過卡片內已存在的近似詞）
  const autoLocks = extractCardOmissionLocks({
    name: '阿爾托莉雅',
    description: '林深與林淺相識，守衛著『聖殿騎士團』的古塔。',
    character_book: { entries: [{ keys: ['翡翠高塔'], content: '『翡翠高塔』位於北境。' }] },
  })
  assert.ok(autoLocks.some((r) => r.from === '阿爾莉雅' && r.to === '阿爾托莉雅'))
  assert.ok(autoLocks.some((r) => r.from === '聖殿士團' && r.to === '聖殿騎士團'))
  assert.ok(autoLocks.some((r) => r.from === '翡翠塔' && r.to === '翡翠高塔'))
  // 2 字近似雙名不應互相替換
  assert.equal(autoLocks.some((r) => r.from === '林淺' || r.to === '林淺'), false)

  const locked = applyEntityLocks('亞里斯多走在翡翠塔下，問銀月騎士與銀月騎士團的聖殿士團在哪。', [...customRules, ...autoLocks])
  assert.equal(locked.total, 4)
  assert.equal(locked.text, '亞里斯多德走在翡翠高塔下，問銀月騎士團與銀月騎士團的聖殿騎士團在哪。')

  // 3. 角色知識與台詞邊界門（通用多題材：歷史／奇幻／校園設定科普對話偵測）
  const dumpHitFantasy = detectInfoDumpDialogue('「這座組織三百年前就創立了，按照這裡的規矩只有長老能進內殿。」他平靜地說。')
  assert.equal(dumpHitFantasy.count, 1)
  const dumpHitCampus = detectInfoDumpDialogue('「全校都知道他當年其實在1998年創立這個社團時就定下規矩。」')
  assert.equal(dumpHitCampus.count, 1)
  const cleanHit = detectInfoDumpDialogue('「門鎖還沒換，今晚別走正門。」\n「收到，我在後巷等。」')
  assert.equal(cleanHit.count, 0)

  // 4. 正面文風卡、口頭取樣與邊界門獨立注入 buildTurnConstraintHint（即使無違規也要生成）
  const styleHint = buildTurnConstraintHint([], 'standard', {
    utteranceGateActive: true,
    styleCardText: '人物多用動詞與短句推進，對話直給當下反應。',
    verbalizedSampling: true,
  })
  assert.ok(styleHint.includes('【正面文風參考（Style Card）】'))
  assert.ok(styleHint.includes('人物多用動詞與短句推進'))
  assert.ok(styleHint.includes('【知而不言邊界】'))
  assert.ok(styleHint.includes('Verbalized Sampling'))

  // 5. v1.35 新增設定正規化
  const s35 = normalizeSettings({
    entityLockMode: 'off',
    customEntityFixes: '亞里斯多=亞里斯多德',
    utteranceGate: 'always',
    styleCardEnabled: true,
    styleCardText: '白描短句為主',
    verbalizedSampling: true,
  })
  assert.equal(s35.entityLockMode, 'off')
  assert.equal(s35.customEntityFixes, '亞里斯多=亞里斯多德')
  assert.equal(s35.utteranceGate, 'always')
  assert.equal(s35.styleCardEnabled, true)
  assert.equal(s35.styleCardText, '白描短句為主')
  assert.equal(s35.verbalizedSampling, true)

  // 6. 整本小說分層採樣與客觀語言指紋統計
  const { analyzeAndSampleNovel } = __test
  const chapters = []
  for (let c = 1; c <= 40; c++) {
    chapters.push(`第${c}章 路上`)
    for (let p = 0; p < 8; p++) {
      chapters.push('「把燈關掉。」他把鑰匙扔上桌面。')
      chapters.push('「太亮了睡不著。」門外雨聲不大，屋檐偶爾滴下一串水珠。')
    }
  }
  const bigBook = chapters.join('\n')
  const sampledBook = analyzeAndSampleNovel(bigBook, { maxTotalChars: 3600, sliceCount: 5 })
  assert.ok(sampledBook.totalChars > 10000)
  assert.ok(sampledBook.statsSummary.includes('對話行佔比'))
  assert.ok(sampledBook.statsSummary.includes('平均句長'))
  assert.equal(sampledBook.sliceCount, 5)
  assert.ok(sampledBook.excerpt.includes('採樣片段 1'))
  assert.ok(sampledBook.excerpt.includes('採樣片段 5'))
  assert.equal(sampledBook.excerpt.includes('第1章 路上'), false)

  // 7. 報告面板 features 與生成前注入紀錄完整回報（端對端模擬）
  let turnSectionFn = null
  let settledFn = null
  const handlers = new Map()
  const mockCtx2 = {
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield { type: 'text-delta', text: '叙述节奏明快，短句收束干脆，"动作"描写克制。' }
          },
        }
      },
    },
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection(spec) { turnSectionFn = spec.text },
      onTurnSettled(fn) { settledFn = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getGameSettings() { return { enabled: true, tier2: false, mode: 'standard', script: 'auto' } },
      async getCard() { return { name: '聖殿騎士團', description: '『聖殿騎士團』成立多年。' } },
      async getTurnState() { return { turn: 1 } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { return { textVersion: 'v2', text } },
    },
  }
  apply(mockCtx2)
  await handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'g-rpt',
    scope: 'game',
    settings: {
      styleCardEnabled: true,
      styleCardText: '對話簡短有力，動作只寫結果。',
      verbalizedSampling: true,
      customEntityFixes: '亞里斯多=亞里斯多德',
      tier2: false,
    },
  })
  const injected = await turnSectionFn({ gameId: 'g-rpt' })
  assert.ok(injected.includes('正面文風參考'))
  assert.ok(injected.includes('Verbalized Sampling'))
  await settledFn({
    gameId: 'g-rpt',
    turn: 1,
    textVersion: 'v1',
    rawText: '亞里斯多看著聖殿士團說：「這座組織三百年前就創立了，按照這裡的規矩只有長老能進。」',
  })
  const rpt = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-rpt', turn: 1 })
  assert.equal(rpt.features.styleCardGenUsed, true)
  assert.equal(rpt.features.verbalizedSampling, true)
  assert.equal(rpt.features.entityLockTotal, 2)
  assert.equal(rpt.features.entityLockDetail.length, 2)
  assert.equal(rpt.features.infoDumpCount, 1)
  assert.equal(rpt.features.styleCardChars > 0, true)

  // 8. 萃取正面文風卡自動對齊卡面繁簡並清理引號；冷卻池命中擴充微動作
  const extRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-rpt',
    sampleText: '夜色微涼，他站定看了一會兒街角，推開木門走了進去。'.repeat(3),
  })
  assert.equal(extRes.ok, true)
  assert.equal(extRes.toScript, 'trad')
  assert.ok(extRes.styleCard.includes('敘述節奏明快'))
  assert.ok(extRes.styleCard.includes('「動作」'))

  const micro2 = __test.extractTurnMicroActions('他挑了挑眉，抿了抿唇，眸色一暗。')
  assert.equal(micro2.counts['挑了挑眉'], 1)
  assert.equal(micro2.counts['抿了抿唇'], 1)
  assert.equal(micro2.counts['眸色一暗'], 1)

  // 9. 智能對白保護區：保留簡短自然口癖，但放行翻譯腔／三明治／長說教對白給 Tier 2
  const { isDialogueProtectedParagraph, analyzeDialogueAiFlavor, locateParagraphIssues, numberedSegments } = __test
  assert.equal(normalizeSettings({ protectDialogue: true }).protectDialogue, 'smart')
  assert.equal(normalizeSettings({ protectDialogue: false }).protectDialogue, 'off')
  assert.equal(normalizeSettings({ protectDialogue: 'strict' }).protectDialogue, 'strict')

  assert.equal(isDialogueProtectedParagraph('「我不擦！」', 'smart'), true)
  assert.equal(isDialogueProtectedParagraph('「你必須明白，我們別無選擇。」', 'smart'), false)
  assert.equal(isDialogueProtectedParagraph('「你必須明白，我們別無選擇。」', 'strict'), true)
  assert.equal(isDialogueProtectedParagraph('「那件事過去了。」她說話很平，手卻攥緊了袖口，「別再提了。」', 'smart'), false)

  const dlgFlavor = analyzeDialogueAiFlavor('「不是因為怕，而是你必須明白我們別無選擇。」')
  assert.equal(dlgFlavor.hasAiFlavor, true)
  assert.ok(dlgFlavor.reasons.includes('dialogue_antithesis'))
  assert.ok(dlgFlavor.reasons.includes('dialogue_translationese'))

  const smartSpans = locateParagraphIssues('「不是因為怕，而是我們別無選擇。」他點頭走了。', ['dialogue_ai_tone'], { protectDialogue: 'smart' })
  assert.ok(smartSpans.some((s) => s.startsWith('[對白AI腔]')))

  // 10. 隱性格言對舉（不X了。我Y。／V的是A。V的是B。／錯在你以為）、機械遞進與無意義複位動作偵測
  const subtleAiText = '「我明天不畫線條了。我畫人。」「學的是死招。他打的是人。」「沒錯，錯在你以為只有八道。」「把那八個圈重畫。第九個我明天來要。」她把手套摘下來，又套回去。'
  const subtleFlavor = analyzeDialogueAiFlavor(subtleAiText)
  assert.equal(subtleFlavor.hasAiFlavor, true)
  assert.ok(subtleFlavor.reasons.includes('dialogue_implicit_contrast'))
  assert.ok(subtleFlavor.reasons.includes('dialogue_mechanical_enum'))
  assert.ok(subtleFlavor.reasons.includes('fidget_reverse_loop'))
  const subtleSpans = locateParagraphIssues(subtleAiText, ['dialogue_ai_tone'], { protectDialogue: 'smart' })
  assert.ok(subtleSpans.some((s) => s.includes('摘下來，又套回去')))
  assert.ok(subtleSpans.some((s) => s.includes('不畫線條了')))

  const segList = numberedSegments(
    splitSegments('「我不擦！」\n「你必須明白，這不是逃避，而是我們別無選擇。」'),
    false,
    [],
    { mode: 'standard' }
  )
  assert.equal(segList.length, 1)
  assert.ok(segList[0].findings.includes('dialogue_ai_tone'))

  // 11. Anti-lazy-copy 防偷懶照抄重試：模型第一次原句照搬已確診 AI 腔時自動糾偏重試
  let tier2CallCount = 0
  let writtenText = ''
  const lazyHandlers = new Map()
  const mockCtxLazy = {
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            tier2CallCount += 1
            if (tier2CallCount === 1) {
              // 第一次模擬模型偷懶原句照抄
              yield { type: 'text-delta', text: '「不畫線條了。我畫人。」她把手套摘下來，又套回去，慢慢坐在椅子上。' }
            } else {
              // 收到強制改寫通知後實質去 AI 味
              yield { type: 'text-delta', text: '「不光背那些線了，看人吧。」她摘下手套擱到一邊，慢慢坐在椅子上。' }
            }
          },
        }
      },
    },
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { lazyHandlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getGameSettings() { return { enabled: true, tier2: true, tier2Route: 'text', protectDialogue: 'smart', mode: 'standard', script: 'trad' } },
      async getCard() { return { name: '林深', description: '現代故事。' } },
      async getTurnState() { return { turn: 5 } },
      async getTurn() {
        return {
          turn: 5,
          textVersion: 'v1',
          rawText: '「不畫線條了。我畫人。」她把手套摘下來，又套回去，慢慢坐在椅子上。',
        }
      },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) {
        writtenText = text
        return { textVersion: 'v2', text }
      },
    },
  }
  apply(mockCtxLazy)
  const rptLazy = await lazyHandlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-lazy', turn: 5 })
  assert.equal(tier2CallCount, 2)
  assert.equal(rptLazy.writeOk, true)
  assert.equal(rptLazy.tier2.lazyRetries, 1)
  assert.ok(rptLazy.tier2.spansFixed >= 2)
  assert.ok(writtenText.includes('不光背那些線了'))
})

test('v1.36 移植強化：白名單掩碼、寫作範例輪轉、動態意象冷卻、碎句稀釋、多角色語言基因卡與語病形近字守門', async () => {
  const {
    WHITELIST_MASK_CHAR,
    parseWhitelistLines,
    maskWhitelistSpans,
    extractDynamicImagery,
    analyzeLocalNovelHealth,
    extractStyleAnchorsFromText,
    rotateSampleAnchors,
    buildTurnConstraintHint,
    parseCharacterVoices,
    clauseHits,
    checkVoiceConsistency,
    formatVoiceInjectionBlock,
    CONFUSABLE_CHARS,
    calcBigramJaccard,
    validateTier2Rewrite,
    findSpeechObjDefects,
  } = __test

  // 1. 文風白名單等長掩碼（僅影響掃描文字，不動 seg.content 原文）
  const wl = parseWhitelistLines('# 註釋忽略\n這不是錯，而是執念。\n太宰治')
  assert.equal(wl.length, 2)
  const wlRaw = '太宰治站在廊下，這不是錯，而是執念。\n空氣彷彿凝固了一瞬，這不是逃避，而是無奈。'
  const masked = maskWhitelistSpans(wlRaw, wl)
  assert.ok(masked.maskedSpans.length >= 2)
  assert.equal(masked.text.length, wlRaw.length)
  assert.ok(masked.text.includes(WHITELIST_MASK_CHAR))
  assert.ok(masked.text.includes('這不是逃避，而是無奈'))

  const wlSegs = numberedSegments(splitSegments(wlRaw), false, [], {
    mode: 'standard',
    whitelist: wl,
  })
  assert.equal(wlSegs.length, 1)
  assert.ok(wlSegs[0].content.includes('這不是逃避'))
  assert.ok(!wlSegs[0].content.includes(WHITELIST_MASK_CHAR), 'seg.content 必須保留乾淨原文')

  // 2. 寫作範例萃取與確定性輪轉庫 + buildTurnConstraintHint
  const sampleNovel = [
    '傍晚的雨順著青瓦檐口砸下來，濺濕了階前的半截石獅。他把油紙傘收攏在腋下，只露出半張被寒氣凍得發青的側臉，垂眸盯著門縫裡透出的那點昏黃燈火。',
    '「你倒還敢上門。」屋裡頭炭盆啪地炸開一星火星，老掌櫃沒抬眼皮，手裡的算盤珠子卻停住了，「當年那筆賬，可不是三兩句話就能抹平的。」',
    '巷口那盞白紗燈在風裡晃得厲害，影子被拉長又猛地縮回去。他沒接話，只是伸手解開了領口的盤扣，從懷裡摸出一枚缺了角的銅錢拍在櫃檯上。',
    '街對面的茶樓早已打烊，二樓木窗卻悄悄支起一道縫隙。灰布衫的年輕人倚在欄杆後頭，指節輕輕叩著窗沿，把樓下兩人的來去看得一清二楚。',
    '夜深了，打更的梆子聲剛從西市繞過來，穿過潮濕的石板巷道。那隻黑貓從矮牆上一躍而下，踩過積水卻半點聲響也沒驚動。',
    '「把門插上。」她吹熄桌上的蠟燭，只留牆角一線冷白的月光斜斜照進來，「今夜無論誰敲門，都別開。」',
  ].join('\n\n')
  const anchors = extractStyleAnchorsFromText(sampleNovel, { maxAnchors: 6 })
  assert.ok(anchors.length >= 4 && anchors.length <= 6)
  const anchorsText = anchors.join('\n---\n')
  const r0 = rotateSampleAnchors(anchorsText, { offset: 0, limit: 2 })
  const r1 = rotateSampleAnchors(anchorsText, { offset: 1, limit: 2 })
  assert.equal(r0.selected.length, 2)
  assert.equal(r1.selected.length, 2)
  assert.notEqual(r0.selected[0], r1.selected[0])

  const hintText = buildTurnConstraintHint(['paired_reversal'], 'standard', {
    sampleAnchors: r0.selected,
    voiceBlock: '【多角色語言基因錨定（嚴防千人一腔）】\n- 陳默｜習慣口癖：……隨便。',
    structuralFlags: ['telegraph_short_paras'],
    cooldownWords: ['琥珀', '漣漪'],
    styleCardText: '白描冷峻',
  })
  assert.ok(hintText.includes('【寫作範例輪轉'))
  assert.ok(hintText.includes('【多角色語言基因錨定'))
  assert.ok(hintText.includes('碎句電報體'))
  assert.ok(hintText.includes('琥珀'))

  // 3. 動態無詞表高頻意象 + 碎句／稀釋體檢
  const repeatedImageryText = [
    '月光落在青銅鐘上，青銅鐘發出低鳴，斑駁銅綠與青銅鐘一起沉在井底深處，冰冷石磚滲出細密水氣。',
    '老宅廊簷掛著兩盞風燈，風聲沿著青石階一路往裡灌，整座院子靜得能聽見竹葉摩擦石壁。',
    '「你別說話！」他喊道，「青銅鐘又響了！」',
    '風穿過長廊，窗欞上的薄霜一點點化開，窗欞外全是雪，夜色壓低了整片屋瓦與遠處枯樹的輪廓。',
  ].join('\n')
  const dynImg = extractDynamicImagery(repeatedImageryText, { minCount: 2, limit: 8 })
  assert.ok(Object.keys(dynImg).some((t) => t.includes('青銅')), '應捕獲重複出現的敘事意象')

  const shortLines = Array.from({ length: 14 }, (_, i) => `他安靜地站在台階前看著細雨滴落，第${i + 1}次抬起頭。`).join('\n')
  const health = analyzeLocalNovelHealth(shortLines, 'full')
  assert.equal(health.oneSentenceParas.triggered, true)
  assert.ok(health.oneSentenceParas.ratio >= 0.45)
  assert.ok(health.dilution && typeof health.dilution.dePerSent === 'number')

  // 4. 多角色語言基因卡：子句邊界匹配（不誤判「坐在下手」）+ 禁忌與口癖檢查
  const profiles = parseCharacterVoices([
    '陳默 | tics: 隨便, 這不合規 | taboo: 寶貝, 在下',
    '沈念 | tics: 你猜呢 | taboo: 老子 | tone: 笑裡藏刀',
  ].join('\n'))
  assert.equal(profiles.length, 2)
  assert.equal(clauseHits('他坐在下手位置上喝茶。', '在下').length, 0, '詞中子字串不應誤判為詞彙「在下」')
  assert.ok(clauseHits('「在下陳默，見過姑娘。」', '在下').length >= 1)

  const voiceCheck = checkVoiceConsistency(
    '陳默：「寶貝，在下這次可幫不了你。」\n沈念笑道：「你猜呢。」',
    profiles
  )
  assert.ok(voiceCheck.tabooHits.some((h) => h.name === '陳默' && h.phrase === '寶貝'))
  assert.ok(voiceCheck.tabooHits.some((h) => h.name === '陳默' && h.phrase === '在下'))
  const voiceBlock = formatVoiceInjectionBlock(profiles)
  assert.ok(voiceBlock.includes('陳默'))
  assert.ok(voiceBlock.includes('沈念'))

  // 5. 高危形近字守衛 + Jaccard 相似度下限 + 言說動詞賓語語病
  assert.ok(CONFUSABLE_CHARS.includes('戍'))
  assert.ok(calcBigramJaccard('門外的風吹進來', '門外的風吹進來') === 1)
  const confusableCheck = validateTier2Rewrite('他派兵去戊守邊境。', '他派兵去戍守邊境。', 'strict')
  assert.equal(confusableCheck.ok, false)
  assert.ok(confusableCheck.reason.startsWith('confusable-char:'))

  const lowSimCheck = validateTier2Rewrite(
    '他推開腐朽的木門走進雨夜裡尋找那枚失蹤多年的舊懷錶，腳步踩在青石板上發出清脆迴響。',
    '今天天空放晴了，大家決定一起坐在草地上開心地分食大西瓜與冰鎮汽水，笑聲不斷。',
    'strict'
  )
  assert.equal(lowSimCheck.ok, false)
  assert.ok(lowSimCheck.reason.startsWith('low-similarity:'))

  const speechBad = findSpeechObjDefects('他急得把自己家那口大黑鐵鍋喊了半條街，鄰居全都出來看。')
  assert.ok(speechBad.length >= 1, '應檢出言說動詞接長非語言賓語的語病')
  const speechOk = findSpeechObjDefects('她把他喊了回來，遞給他一杯熱茶。')
  assert.equal(speechOk.length, 0)

  // 6. extract-style 同步萃取文風卡 + 寫作範例輪轉 + 多角色語言基因卡 + proofTurn 整合驗證（mock 環境 + _disableLog）
  const handlers = new Map()
  let savedTurnData = null
  let turnSectionSpec = null
  const mockCtxV136 = {
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield {
              type: 'text-delta',
              text: [
                '===STYLE_CARD===',
                '人物冷峻寫實、善用感官白描、短句收束節奏。',
                '===CHARACTER_VOICES===',
                '- 老掌柜 | 语气=简短干脆、爱算旧账 | 口头禅=这笔账,且慢 | 绝不说=宝贝,我们别无选择',
                '2. 陈默 | 语氣=少話冷靜、點到為止 | 絕不說=令人震撼',
              ].join('\n'),
            }
          },
        }
      },
    },
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection(spec) { turnSectionSpec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          mode: 'standard',
          script: 'trad',
          styleWhitelist: '這不是錯，這是執念。',
          sampleAnchorsEnabled: true,
          sampleAnchorsText: anchorsText,
          characterVoices: '陳默 | tics: 隨便 | taboo: 寶貝',
        }
      },
      async getCard() { return { name: '陳默', description: '原創故事。' } },
      async getTurnState() { return { turn: 7 } },
      async getTurn() {
        return {
          turn: 7,
          textVersion: 'v1',
          rawText: '陳默：「寶貝。」這不是錯，這是執念。風裡全是焦味。',
        }
      },
      async readTurnData() { return savedTurnData },
      async saveTurnData(_g, _k, val) { savedTurnData = val },
      async editTurn({ text }) { return { textVersion: 'v2', text } },
    },
  }
  apply(mockCtxV136)

  const extRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v136',
    sampleText: sampleNovel,
  })
  assert.equal(extRes.ok, true)
  assert.ok(extRes.styleCard.includes('感官白描'))
  assert.ok(extRes.anchorsCount >= 4)
  assert.ok(extRes.anchorsText.includes('---'))
  assert.equal(extRes.characterVoicesCount, 2)
  assert.ok(extRes.characterVoicesText.includes('老掌櫃'))
  assert.ok(extRes.characterVoicesText.includes('陳默'))
  assert.ok(!extRes.characterVoicesText.includes('==='))

  const secText = await turnSectionSpec.text({ gameId: 'g-v136', turn: 8 })
  assert.ok(secText && secText.includes('【寫作範例輪轉'))
  assert.ok(secText.includes('【多角色語言基因錨定'))

  const proofRpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v136', turn: 7 })
  assert.equal(proofRpt.turn, 7)
  assert.ok(proofRpt.features)
  assert.ok(proofRpt.features.whitelistMaskedChars > 0)
  assert.ok(proofRpt.features.voiceTabooHits.length >= 1)
  assert.equal(proofRpt.features.sampleAnchorsGenUsed, 3)
})

test('v1.37 深化借鑑：同構句拍、翻譯腔與廢話無損預清理、AI 味濃度抵銷、模型家族適配與承諾/防退化/跨段去重護欄', async () => {
  const {
    analyze,
    scanWindowClusters,
    scanSyntaxAndTranslationese,
    calcSentenceIsomorphism,
    detectListLikePrefixRun,
    estimateBigramMtld,
    detectSynonymSwaps,
    countParagraphCohesionChain,
    detectEmbodiedOverload,
    preCleanNarrativeFillers,
    calcAiConcentration,
    detectModelFamily,
    checkAddressConsistency,
    validateTier2Rewrite,
    scoreRewriteCandidate,
    hasGenuineImperfection,
    isDialogueProtectedParagraph,
  } = __test

  // 1. 頓號 3 項修正 + 句法翻譯腔／膨脹動詞殼（排除口語「的時候」）
  assert.ok(analyze('桌上有茶壺、油燈、銅錢三樣物件。').metrics.dunhaoTriples >= 1)
  const transDiag = scanSyntaxAndTranslationese('當他走進屋時，對於她而言，兩人進行了討論並以一種生硬的方式坐下。')
  assert.ok(transDiag.total >= 4)
  assert.ok(transDiag.paddingVerbs >= 1)
  const spokenDiag = scanSyntaxAndTranslationese('走的時候他順手把門帶上。')
  assert.equal(spokenDiag.counts.when_clause || 0, 0)

  // 2. 200字滑窗集群 + 結構同構 + 連續同開頭列表感
  const winHit = scanWindowClusters('他緩緩走近，微微抬眼，輕輕抿唇，淡淡笑著點頭。', ['緩緩', '微微', '輕輕', '淡淡'], 200, 3)
  assert.ok(winHit.maxInWindow >= 4)

  const isoText = '他伸手推開木門，轉身望向院內。她端起桌邊茶盞，緩慢低下視線。他收緊手指關節，依舊沉默不語。'
  const isoRes = calcSentenceIsomorphism(isoText)
  assert.ok(isoRes.pairCount >= 1 && isoRes.tripleCount >= 1)

  const listRes = detectListLikePrefixRun('他把茶杯放到桌上。他把油燈撥亮幾分。他把窗戶栓緊不再說話。')
  assert.ok(listRes.runs.length >= 1 && listRes.runs[0].prefix === '他把')

  // 3. MTLD、同段刻意換詞、過度平滑銜接、過度生理渲染
  const mtldVal = estimateBigramMtld('青石巷口落了層薄霜，他拎著半壺冷茶沿牆根走過，屋瓦上幾隻灰雀驚飛起來，拐進西邊狹窄木門後面去。'.repeat(2))
  assert.ok(typeof mtldVal === 'number' && mtldVal > 10)
  const swapRes = detectSynonymSwaps('他看了一眼屋角，又悄悄盯住那扇半掩的木門，眼神一路凝視過去還順便打量著門鎖。'.repeat(2))
  assert.ok(swapRes.windowCount >= 1)
  const cohRes = countParagraphCohesionChain(['第一幕。\n於是他走出去。\n然而沒人應門。\n這時風吹過來。\n所以他回頭。\n緊接著燈亮了。\n因此門開了。'].join('\n'))
  assert.ok(cohRes.maxChain >= 6)
  const embRes = detectEmbodiedOverload('他心跳漏一拍，呼吸一滯，喉結滾動著冷汗直流，連胃裡一沉、脊背發涼。')
  assert.equal(embRes.overloaded, true)

  // 4. 非對白廢話無損預清理（不觸碰對白與白名單）
  const pcRes = preCleanNarrativeFillers('不可否認的是，風越吹越大。\n「值得一提的是，這句在對白裡要保留。」\n顯而易見的是，門沒鎖。', {
    whitelist: ['顯而易見的是，門沒鎖。'],
  })
  assert.equal(pcRes.count, 1)
  assert.ok(pcRes.text.startsWith('風越吹越大。'))
  assert.ok(pcRes.text.includes('「值得一提的是，這句在對白裡要保留。」'))
  assert.ok(pcRes.text.includes('顯而易見的是，門沒鎖。'))

  // 5. AI 味綜合濃度與具體細節／口語猶豫抵銷
  const concHigh = calcAiConcentration('他嘴角勾起，心中一震，眼神微暗。當他走近時，以一種不容置疑的方式說完。')
  const concDamped = calcAiConcentration('昨天下午3點，他攥著50塊錢進門。我想想，不對，其實那件事我說不準，手一抖差點掉在地上。')
  assert.ok(concHigh.score > concDamped.score)
  assert.ok(concDamped.anchorHits >= 1 && concDamped.imperfectionHits >= 1)

  // 6. 防幻覺／防退化／承諾保真／年份豁免／跨段去重罰分／口語保護
  assert.equal(validateTier2Rewrite('他一九九九年抵達此地，共買了兩本書。', '他1999年抵達此地，只帶走2本書。', 'strict').ok, true)
  const commitFail = validateTier2Rewrite('他或許會改變主意，也許明天再說。', '他必然會改變主意，絕對不會等明天。', 'strict')
  assert.equal(commitFail.ok, false)
  assert.equal(commitFail.reason, 'commitment-drift')

  const telFail = validateTier2Rewrite(
    '他沿著青石板路慢慢走回茶館裡，手裡攥著泛黃舊車票看了許久。推開木門朝裡面張望半天卻發現沒人。',
    '他沿青石回館。\n走回老茶館裡。\n手緊攥舊車票。\n泛黃票看半天。\n推開舊木門看。\n朝裡面張望著。',
    'strict'
  )
  assert.equal(telFail.ok, false)
  assert.equal(telFail.reason, 'telegraph-regression')

  const sFresh = scoreRewriteCandidate('他嘴角勾起，這不是害怕。', '他扯開衣領別開目光。', 'strict', { injectedStockCounts: { 垂下眼: 1 } })
  const sDupStock = scoreRewriteCandidate('他嘴角勾起，這不是害怕。', '他垂下眼沒有再說。', 'strict', { injectedStockCounts: { 垂下眼: 1 } })
  assert.ok(sFresh.score > sDupStock.score)

  assert.equal(hasGenuineImperfection('「不對，其實我想想還是算了。」'), true)
  assert.equal(isDialogueProtectedParagraph('「不對，其實我想想還是算了。」', 'smart'), true)

  // 7. 模型家族辨識 ＋ 稱謂混用檢查
  assert.equal(detectModelFamily('deepseek-chat').dashStrict, true)
  assert.equal(detectModelFamily('gemini-2.5-flash').dashStrict, false)
  const addrWarn = checkAddressConsistency(
    '陳默走了進來，小陳問好。陳默拿起茶杯，小陳坐下，陳默點頭，小陳嘆氣，陳默看窗外，小陳整理書，陳默笑著回話，小陳點點頭。',
    [['陳默', '小陳']]
  )
  assert.equal(addrWarn.length, 1)
  assert.ok(addrWarn[0].total >= 10)

  // 8. 端到端 mock 驗證：模型辨識 + 預清理 + 跨段去重退回
  const handlers = new Map()
  let writtenText = ''
  let callNum = 0
  const mockCtxV137 = {
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            callNum += 1
            // 兩段故意都改出同一個「垂下眼」，驗證跨段去重後退回第二段
            yield {
              type: 'text-delta',
              text: callNum === 1
                ? '他垂下眼，直接走到屋裡的燈下坐定。'
                : '她垂下眼，朝桌上那隻舊木匣子望過去，神情顯得相當平靜。',
            }
          },
        }
      },
    },
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'deepseek-chat' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: 'standard',
          script: 'trad',
          preCleanFillers: true,
          modelFamilyAdapt: 'auto',
          tier2BatchMode: 'single',
          characterVoices: '陳默 | 語氣=少話冷靜',
        }
      },
      async getCard() { return { name: '陳默', description: '現代日常故事。' } },
      async getTurnState() { return { turn: 9 } },
      async getTurn() {
        return {
          turn: 9,
          textVersion: 'v1',
          rawText: [
            '不可否認的是，屋裡還亮著燈。他心中一動，這不是錯，而是無奈。',
            '她不禁皺著眉頭朝桌上的那隻舊木匣子望過去，神情顯得相當平靜。',
          ].join('\n'),
        }
      },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) {
        writtenText = text
        return { textVersion: 'v2', text }
      },
    },
  }
  apply(mockCtxV137)
  const rpt137 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v137', turn: 9 })
  assert.equal(rpt137.turn, 9)
  assert.equal(rpt137.features.modelFamily, 'deepseek')
  assert.equal(rpt137.features.dashLimitApplied, 2)
  assert.equal(rpt137.features.preCleanedCount, 1)
  assert.ok(rpt137.features.concentration && typeof rpt137.features.concentration.score === 'number')
  assert.ok(!writtenText.includes('不可否認的是，'))
  assert.ok(rpt137.tier2.dedupReverted >= 1)
})

test('冷卻池專名防誤抓：角色卡／世界書與遊戲帳號／戰隊名（戰隊名／帳號卡名）絕不進冷卻名單', async () => {
  const {
    extractCardProperNouns,
    detectLikelyProperNouns,
    extractDynamicImagery,
  } = __test

  const card = {
    name: '蒼穹戰隊訓練室',
    description: '隊長甲帶領隊員乙（帳號卡：青霜）與隊員丙（帳號卡：玄盾）練習。',
    character_book: {
      entries: [
        { keys: ['蒼穹', '青霜', '玄盾'], content: '蒼穹戰隊旗下帳號包括星塵、青霜與玄盾。' },
      ],
    },
  }
  const cardNouns = extractCardProperNouns(card)
  assert.ok(cardNouns.includes('蒼穹'))
  assert.ok(cardNouns.includes('青霜'))
  assert.ok(cardNouns.includes('玄盾'))

  const combatText = [
    '訓練賽開場後，「青霜」拎著掃把搶先升空，「玄盾」舉盾護住蒼穹側翼。',
    '青霜甩出一記熔岩燒瓶，琥珀燈光在訓練室牆面晃動，玄盾順勢卡住通道。',
    '蒼穹隊員配合極緊，青霜繞後壓制，玄盾正面頂盾，琥珀燈光映得鍵盤泛黃。',
    '蒼穹替補席全神貫注看著青霜走位，青霜再度拉開角度，玄盾回防極快，頭頂那盞琥珀燈光依舊刺眼。',
  ].join('\n')

  const autoNouns = detectLikelyProperNouns(combatText)
  assert.ok(autoNouns.includes('青霜'))
  assert.ok(autoNouns.includes('玄盾'))
  assert.ok(autoNouns.includes('蒼穹'))

  // 不傳卡面名詞時，僅靠文內自動識別亦不應誤抓青霜／玄盾／蒼穹，同時仍可抓到重複意象「琥珀燈光」
  const imgAuto = extractDynamicImagery(combatText, { minCount: 3 })
  assert.equal(imgAuto['青霜'], undefined)
  assert.equal(imgAuto['蒼穹'], undefined)
  assert.equal(imgAuto['玄盾'], undefined)
  assert.ok(Object.keys(imgAuto).some((k) => k.includes('琥珀')))

  // 端到端驗證 proofTurn + 舊歷史清理（就算舊歷史曾緩存過「青霜」「蒼穹」，也會被自動踢出）
  const handlers = new Map()
  let turnSecSpec = null
  const mockCtxGame = {
    _disableLog: true,
    tavern: {
      apiVersion: 7,
      gameSettings() {},
      turnSection(spec) { turnSecSpec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async readPluginData() {
        return {
          styleHistory: {
            'g-team-demo': [
              { turn: 1, keys: [], microActions: {}, dynamicImages: { 青霜: 5, 蒼穹: 4, 琥珀燈光: 3 }, structuralFlags: [] },
              { turn: 2, keys: [], microActions: {}, dynamicImages: { 青霜: 6, 蒼穹: 5, 琥珀燈光: 4 }, structuralFlags: [] },
            ],
          },
        }
      },
      async getGameSettings() { return { enabled: true, tier2: false, cooldownPool: 'inject' } },
      async getCard() { return card },
      async getTurnState() { return { turn: 3 } },
      async getTurn() { return { turn: 3, textVersion: 'v1', rawText: combatText } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  }
  apply(mockCtxGame)

  const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-team-demo', turn: 3 })
  assert.ok(!rpt.features.cooldownInjected.includes('青霜'))
  assert.ok(!rpt.features.cooldownInjected.includes('蒼穹'))
  assert.ok(!rpt.features.cooldownInjected.includes('玄盾'))
  assert.ok(!rpt.features.turnMicroActions.some((x) => /^(?:青霜|蒼穹|玄盾)/.test(x.word)))

  const sec = await turnSecSpec.text({ gameId: 'g-team-demo', turn: 4 })
  // 若本輪乾淨文本被自舉採收為黃金範例（修復「青霜」…「玄盾」引號專名誤判後濃度正常），僅針對冷卻提醒行斷言不含專名
  const cooldownLine = sec.split('\n').find((l) => l.includes('高頻動作／意象／短語冷卻')) || ''
  assert.ok(!cooldownLine.includes('青霜'))
  assert.ok(!cooldownLine.includes('蒼穹'))
  assert.ok(!cooldownLine.includes('玄盾'))
})

test('v1.38 核心升級：修辭骨架冷卻衰減、純文字行為自適應、元資料防護、Tier 2 批次＋單段兜底＋空轉過濾與一鍵還原', async () => {
  const {
    isRhetoricalSkeleton,
    extractRhetoricalSkeletons,
    computeDecayedCooldown,
    detectModelFamily,
    classifyTurnOpening,
    analyzeTurnBehavioralMetrics,
    deriveBehavioralAdaptation,
    scanAndCleanMetaLeakage,
    parseBatchOutput,
    buildSegmentDiffs,
  } = __test

  // 1. 修辭骨架冷卻 ＋ 指數衰減 ＋ 舊「地圖」雜訊剔除
  assert.equal(isRhetoricalSkeleton('地圖'), false)
  assert.equal(isRhetoricalSkeleton('隊友'), false)
  assert.equal(isRhetoricalSkeleton('一抹冷笑'), true)
  assert.equal(isRhetoricalSkeleton('眼底閃過'), true)

  const skelText = [
    '他看著地圖，指尖微微一顫，眼底閃過一絲寒意。',
    '隊友打開地圖確認路線，他的指尖微微一顫，窗外月光灑落桌面。',
    '地圖邊角捲了起來，兩人眼底閃過同樣的遲疑，一絲寒意順著門縫滲進來。',
  ].join('\n')
  const skels = extractRhetoricalSkeletons(skelText, { minCount: 2 })
  assert.equal(skels['地圖'], undefined)
  assert.equal(skels['隊友'], undefined)
  assert.ok(Object.keys(skels).length >= 1)

  const cdDecayed = computeDecayedCooldown([
    { turn: 1, microActions: {}, dynamicImages: { 地圖: 9, 眼底閃過: 3 } },
    { turn: 2, microActions: {}, skeletons: { 眼底閃過: 3, 嘴角勾起: 1 } },
    { turn: 3, microActions: {}, skeletons: { 眼底閃過: 2 } },
  ])
  assert.ok(!cdDecayed.includes('地圖'))
  assert.ok(cdDecayed.includes('眼底閃過'))

  // 2. 模型名稱診斷識別擴充（qwen / grok / glm / minimax）
  assert.equal(detectModelFamily('qwen3.8-flash').family, 'qwen')
  assert.equal(detectModelFamily('grok-3-beta').family, 'grok')
  assert.equal(detectModelFamily('glm-4-plus').family, 'glm')
  assert.equal(detectModelFamily('minimax-text-01').family, 'minimax')

  // 3. 純文字行為自適應 ＋ 連 3 輪相同開場偵測
  assert.equal(classifyTurnOpening('夜色壓得很低，窗外飄著細雨。'), 'weather_time')
  assert.equal(classifyTurnOpening('「別等了。」她把鑰匙丟在桌上。'), 'dialogue')
  const bSample = analyzeTurnBehavioralMetrics(
    '夜色正濃——他走進房間——空氣有點悶。\n桌子靠著牆。\n窗簾拉了一半。',
    { embodied: { hits: 5 } },
    { chars: 200, dashOutside: 6, paragraphs: 3 }
  )
  assert.ok(bSample.dashPer1k > 5)
  assert.equal(bSample.openingKind, 'weather_time')

  const adaptRes = deriveBehavioralAdaptation([
    { turn: 1, behavior: { ...bSample, directSpeechRatio: 0.05, frontLoadChars: 420 } },
    { turn: 2, behavior: { ...bSample, directSpeechRatio: 0.08, frontLoadChars: 390 } },
    { turn: 3, behavior: { ...bSample, directSpeechRatio: 0.04, frontLoadChars: 410 } },
  ])
  assert.equal(adaptRes.active, true)
  assert.equal(adaptRes.dashLimit, 1.5)
  assert.equal(adaptRes.openingMonotony, 'weather_time')
  assert.ok(adaptRes.hints.some((h) => h.includes('開場') || h.includes('破折號') || h.includes('對白')))

  // 4. 後設／系統元資料洩漏清理與截斷告警（白名單與對白內豁免）
  const rawMeta = [
    '「這上面寫著（未完待續），別管它。」他把紙揉成一團。',
    '他推開門走進走廊。',
    '（字數統計：1,280字）',
    '【本節重點】',
    '[OOC: 接下來進入戰鬥]',
    '雨水打在屋簷上，啪嗒作響—',
  ].join('\n')
  const metaRes = scanAndCleanMetaLeakage(rawMeta, { clean: true })
  assert.equal(metaRes.removedCount, 3)
  assert.ok(metaRes.text.includes('「這上面寫著（未完待續），別管它。」'))
  assert.ok(!metaRes.text.includes('字數統計'))
  assert.ok(!metaRes.text.includes('【本節重點】'))
  assert.ok(!metaRes.text.includes('[OOC:'))
  assert.equal(metaRes.truncatedEnding, true)

  // 5. batch 解析與 segment diff
  const parsedMap = parseBatchOutput('[1]\n這是校對後保持長度的第一段正文甲。\n\n[2]\n這是校對後保持長度的第二段正文乙。', [
    { num: 1, content: '這是一段超過十個漢字的原始段落甲。' },
    { num: 2, content: '這是一段超過十個漢字的原始段落乙。' },
  ])
  assert.equal(parsedMap.size, 2)
  assert.equal(parsedMap.get(1), '這是校對後保持長度的第一段正文甲。')
  const diffsPreview = buildSegmentDiffs('甲\n多餘一行\n乙', '甲改\n乙')
  assert.equal(diffsPreview.length, 2)

  // 6. E2E Mock：空轉低訊號過濾 -> Tier 2 批次＋單段兜底 -> Diff 與一鍵還原鎖定
  const handlers = new Map()
  let latestText = ''
  let curVer = 'v1'
  let curTurn = 1
  let llmCalls = 0
  let storedTurnData = new Map()

  const mockCtxV138 = {
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            llmCalls += 1
            const msg0 = req?.messages?.[0]?.content
            const userMsg = Array.isArray(msg0)
              ? msg0.map((p) => p?.text || '').join('')
              : String(msg0 || '')
            if (userMsg.includes('【批次局部校對')) {
              // Batch 模式回傳第 1 段，故意漏掉第 2 段以驗證單段兜底
              yield {
                type: 'text-delta',
                text: '[1]\n屋裡還亮著白燈。這是無可奈何的選擇，他沉默著低頭看著文件。',
              }
            } else {
              yield {
                type: 'text-delta',
                text: '她打開木匣子看著舊鑰匙，沉思了幾秒沒有再多說，神情看似平靜卻像早有盤算。',
              }
            }
          },
        }
      },
    },
    tavern: {
      apiVersion: 8,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'qwen3.8-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: 'standard',
          script: 'trad',
          tier2BatchMode: 'batch',
          metaLeakGuard: 'clean',
          preCleanFillers: true,
          targetedFeedback: true,
        }
      },
      async getCard() { return { name: '林硯', description: '現代日常故事。' } },
      async getTurnState() { return { turn: curTurn } },
      async getTurn({ turn }) {
        return { turn, textVersion: curVer, rawText: latestText }
      },
      async readTurnData({ gameId, turn }) {
        return storedTurnData.get(`${gameId}:${turn}`) || null
      },
      async saveTurnData({ gameId, turn, data }) {
        storedTurnData.set(`${gameId}:${turn}`, { data })
      },
      async editTurn({ text }) {
        latestText = text
        curVer = 'v_' + Math.random().toString(36).slice(2, 6)
        return { textVersion: curVer, text }
      },
    },
  }
  apply(mockCtxV138)

  // 6a. 低訊號段落僅觸發弱警示且無人為 P0／精準定位，應略過 Tier 2（0 LLM 呼叫）
  curTurn = 1
  latestText = '午後三點的咖啡廳有點安靜，街邊電車叮鈴噹啷開過，桌上拿鐵表面的奶泡緩緩塌了一小角，似乎帶著一點淡淡的焦糖味兒。'
  const rptLow = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v138', turn: 1 })
  assert.equal(llmCalls, 0)
  assert.equal(rptLow.tier2.ran, false)

  // 6b. 實質 P0 段落：驗證 Meta-leak 清理 + Batch(1次) + 漏段 Fallback(1段) + Diff + Undo + 鎖定
  curTurn = 2
  curVer = 'v10'
  const origTurn2 = [
    '不可否認的是，屋裡還亮著白燈。這不是他的錯，而是無可奈何的選擇，他低頭看著文件。',
    '她打開木匣子看著舊鑰匙，這不是挑釁，而是無聲的回應，神情看似平靜卻像什麼都明白。',
    '（未完待續）',
  ].join('\n')
  latestText = origTurn2

  const rptBatch = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v138', turn: 2 })
  assert.equal(rptBatch.features.metaLeakRemovedCount, 1)
  assert.ok(!latestText.includes('（未完待續）'))
  assert.equal(rptBatch.tier2.batchCalls, 1)
  assert.equal(rptBatch.tier2.fallbackSingles, 1)
  assert.ok(Array.isArray(rptBatch.diffs) && rptBatch.diffs.length >= 2)
  assert.equal(rptBatch.canUndo, true)
  assert.equal(rptBatch.reverted, false)

  // 執行一鍵還原原文
  const undoRes = await handlers.get('dsh-tavern-autoproof/undo')({ gameId: 'g-v138', turn: 2 })
  assert.equal(undoRes.ok, true)
  assert.equal(latestText, origTurn2)
  assert.equal(undoRes.report.reverted, true)
  assert.equal(undoRes.report.canUndo, false)

  // 還原後重啟模擬：readTurnData 應維持鎖定，不再自動改寫
  const callsBeforeTick = llmCalls
  const tickAfterUndo = await handlers.get('dsh-tavern-autoproof/tick')({
    gameId: 'g-v138',
    turn: 2,
    textVersion: 'v_new_external',
  })
  assert.equal(llmCalls, callsBeforeTick)
  assert.equal(latestText, origTurn2)
  assert.ok(tickAfterUndo.ok)
})

test('v1.39 借鑑升級：L1 量化語言指紋、文風 DNA 優先仲裁與閾值覆蓋、場景感知範例輪轉', async () => {
  const {
    computeL1StyleFingerprint,
    classifyAnchorScene,
    extractStyleAnchorsFromText,
    rotateSampleAnchors,
    deriveStyleDnaOverrides,
    buildRewriteSystem,
  } = __test

  // 1. L1 量化語言指紋（<=15字短句、>=50字長句、段均句數、破折號/省略號/括號千字密度）
  const l1Text = [
    '風停了。他站在門口。',
    '「你來了？」她抬頭看了他一眼，「進來說吧。」',
    '屋裡沒有開燈——窗簾拉得嚴嚴實實（大概一整天沒拉開過）……只有桌角的茶杯還帶著一點餘溫。',
    '他默默走進去，看著桌上那張寫滿紅筆批註、橫豎劃掉又重寫了三次的長條便箋紙上歪歪扭扭留著的幾行叮囑，久久沒有再多說什麼。',
  ].join('\n')
  const fp = computeL1StyleFingerprint(l1Text)
  assert.ok(fp.totalChars > 50)
  assert.ok(fp.shortSentRatio > 0)
  assert.ok(fp.longSentRatio >= 0)
  assert.ok(fp.avgParaSents >= 1)
  assert.ok(fp.dashPer1k > 0)
  assert.ok(fp.ellipsisPer1k > 0)
  assert.ok(fp.parensPer1k > 0)
  assert.ok(fp.summary.includes('短句(<=15字)') && fp.summary.includes('破折號'))

  // 2. 文風 DNA 優先仲裁與量化閾值自動豁免
  const overrides = deriveStyleDnaOverrides(
    '【量化節奏基準】短句(<=15字) 62%｜段均 1.2 句｜破折號 4.2/千字｜省略號 5.0/千字。\n整體善用破折號與短句成段留白。'
  )
  assert.equal(overrides.active, true)
  assert.equal(overrides.exemptTelegraph, true)
  assert.equal(overrides.allowHighDash, true)
  assert.equal(overrides.allowHighEllipsis, true)
  assert.ok(overrides.dashLimitFloor >= 5.0)

  const sysPrompt = buildRewriteSystem('trad', '短句留白為主。', 'deep', '', false)
  assert.ok(sysPrompt.includes('【規則衝突仲裁優先級'))
  assert.ok(sysPrompt.indexOf('本卡【正面文風基準（Style DNA）】') < sysPrompt.indexOf('核心編修原則'))

  // 3. 場景感知範例標籤與場景對齊輪轉
  assert.equal(classifyAnchorScene('「別吵。」她壓低聲音，「後面有人跟過來了。」'), 'dialogue')
  assert.equal(classifyAnchorScene('他踹開鐵門衝進走廊，反手扣住對方的手腕往牆上壓制。'), 'action')
  assert.equal(classifyAnchorScene('她冷笑了一聲，指節卻微微泛白，屋裡空氣凝重得彷彿只剩壓抑的沉默。'), 'tension')

  const richAnchors = [
    '[日常過場] ' + '午後陽光慢慢斜過木桌，他倒了半杯溫水靠在椅背上看書，順手翻過發黃的那一頁紙張。',
    '[動作緊張] ' + '他踹開門衝進雨巷，反手扣住那人的肩胛往磚牆上狠狠壓制，傘骨在混亂裡徹底掀翻斷裂。',
    '[對白交鋒] ' + '「你早知道了對不對？」她冷冷盯著他問。「如果我說昨天才看到名單，你會信我一次嗎？」',
    '[動作緊張] ' + '她翻身躲過迎面砸來的鐵棍，順勢抽出袖口裡的短刃逼近半步，腳尖踩碎地面積水濺出泥點。',
  ].join('\n---\n')

  const actionRot = rotateSampleAnchors(richAnchors, { offset: 0, limit: 2, sceneHint: 'action' })
  assert.equal(actionRot.matchedScene, 'action')
  assert.equal(actionRot.matchedCount, 2)
  assert.ok(actionRot.selected.every((x) => x.startsWith('[動作緊張]')))

  const extractedAnchors = extractStyleAnchorsFromText(
    [
      '午後陽光慢慢斜過木桌，他倒了半杯溫水靠在椅背上看書，順手翻過發黃的那一頁紙張與舊筆記。',
      '「你早知道了對不對？」她站在燈下這樣問了一句，隨即轉過臉去看著走廊盡頭的玻璃門窗。',
    ].join('\n\n'),
    { maxAnchors: 4, tagScene: true }
  )
  assert.ok(extractedAnchors.some((a) => /^\[(?:對白交鋒|動作緊張|心理張力|日常過場)\]/.test(a)))

  // 4. E2E Mock：文風 DNA 豁免（高破折號＋短句成段不誤報）＋ 跨輪場景對齊輪轉注入
  const handlers = new Map()
  let turnSectionSpec = null
  const mockCtxV139 = {
    _disableLog: true,
    tavern: {
      apiVersion: 8,
      gameSettings() {},
      turnSection(spec) { turnSectionSpec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'gemini-2.5-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          styleCardEnabled: true,
          styleCardText: '【量化節奏基準】短句(<=15字) 64%｜段均 1.1 句｜破折號 4.5/千字。',
          sampleAnchorsEnabled: true,
          sampleAnchorsText: richAnchors,
        }
      },
      async getCard() { return { name: '林硯', description: '冷冽動作向短劇。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() {
        return {
          turn: 1,
          textVersion: 'v1',
          rawText: Array.from({ length: 14 }, (_, i) => i % 2 === 0
            ? '他踹開門衝進雨巷——反手扣住那人肩胛往牆上壓制。'
            : '閃避。翻身。腳步截住退路。'
          ).join('\n'),
        }
      },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  }
  apply(mockCtxV139)

  const rpt139 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v139', turn: 1 })
  assert.equal(rpt139.features.styleDnaOverrideActive, true)
  assert.ok(rpt139.features.dashLimitApplied >= 5.5)
  assert.equal(rpt139.features.turnSceneKind, 'action')
  assert.ok(!rpt139.features.turnStructuralFlags.includes('telegraph_short_paras'))
  assert.ok(!rpt139.violations.some((v) => /一句一段/.test(v.label)))

  // 下一輪 turnSection 應優先挑出 [動作緊張] 的寫作範例，並在有微調提醒時帶上規則衝突仲裁
  const injected = await turnSectionSpec.text({ gameId: 'g-v139', turn: 2 })
  assert.ok(injected.includes('[動作緊張]'))
  assert.ok(injected.includes('【正面文風參考'))
})

test('v1.40 升級：帳本算帳腔全管線治理、高冷對偶／格言評人／空指代／史官流水帳與詞組補漏', async () => {
  const {
    scanLedgerMetaphors,
    extractConceptMotifs,
    scanVagueMystique,
    scanDetachedAndAphorism,
    detectChronicleMontage,
    computeMotifCooldown,
    calcAiConcentration,
    locateParagraphIssues,
    analyzeDialogueAiFlavor,
    isDialogueProtectedParagraph,
    analyzeTurnNarrativeFingerprint,
    candidateKeys,
    buildTurnConstraintHint,
    pickContrastiveExemplars,
    buildRewriteSystem,
  } = __test

  // 1. 算帳腔案例 + 實體帳房零誤傷 + 濃度計分 + 概念母題冷卻 + 煞車提示
  const ledgerSample = [
    '「去年借屋、今春搭手，兩筆帳我都記著，還帳從不含糊。」',
    '他語氣仍平，像在報帳，只說往後的賬，他一筆也不算了。',
  ].join('\n')
  const lm = scanLedgerMetaphors(ledgerSample)
  assert.ok(lm.count >= 4, `expected >=4 ledger hits, got ${lm.count}`)
  assert.ok(lm.samples.some((x) => /兩筆帳|還帳/.test(x)))
  assert.ok(lm.samples.some((x) => /報帳|往後的賬|一筆也不算/.test(x)))

  const bizText = '掌櫃從鋪子帳房裡捧出銀兩收支明細冊，逐頁對帳並算清了庫房本月帳目。'
  const lmBiz = scanLedgerMetaphors(bizText)
  assert.equal(lmBiz.count, 0, `physical ledger room should not trigger: ${JSON.stringify(lmBiz)}`)

  const ledgerConcSingle = calcAiConcentration(ledgerSample)
  const ledgerConcStreak = calcAiConcentration(ledgerSample, { ledgerRecurringStreak: 2 })
  assert.ok(ledgerConcSingle.score >= 0.35, `ledger concentration too low: ${ledgerConcSingle.score}`)
  assert.ok(ledgerConcStreak.score > ledgerConcSingle.score)

  const ledgerSpans = locateParagraphIssues(ledgerSample, ['ledger_metaphor'], { protectDialogue: 'smart' })
  assert.ok(ledgerSpans.some((s) => s.startsWith('[帳本算帳腔]')))
  assert.ok(pickContrastiveExemplars(['ledger_metaphor'], { toScript: 'trad' }).some((e) => e.includes('還帳')))

  const motifCd = computeMotifCooldown([
    { turn: 10, motifs: extractConceptMotifs('往後的賬，我一筆也不算了。') },
    { turn: 12, motifs: extractConceptMotifs('兩筆帳我都記著，還帳從不含糊。') },
  ])
  assert.ok(motifCd.includes('ledger_motif'))
  const ledgerHint = buildTurnConstraintHint(['ledger_metaphor'], 'standard', { motifCooldown: motifCd })
  assert.ok(ledgerHint.includes('【禁止帳本算帳母題】'))

  // 2. 精確次數＋格言評人＋方位詞組補漏
  const case2 = '那個姓沈的掌櫃，我在西街茶館里去過四回。他見人先笑著讓座，轉身才開口談價錢。'
  const case2Fixed = applyCharFixes(case2, 'trad')
  const keys2 = candidateKeys(case2Fixed.text)
  assert.ok(keys2.includes('exact_count'))
  assert.ok(keys2.includes('character_aphorism'))
  const spans2 = locateParagraphIssues(case2Fixed.text, keys2)
  assert.ok(spans2.some((s) => s.includes('[高冷謎語腔]')))
  assert.ok(spans2.some((s) => s.includes('去過四回')))

  // 3. 史官快進流水帳＋空指代＋空誇比較級＋簡繁詞組補漏
  const chronicleSample = [
    '來迎候的是南北兩院的幾名管事。周先生站在門廊下，仍是那副沉靜樣子，叮囑了一句進門；李管事遞來一疊禮單，說遠客既已返鄉，城南這邊該有個章程。',
    '那章程后來撐了整整半年。東西兩廂同席，南街、北坊、几家商號都送了帖。',
    '阿青恢复了本來的名姓，又在酒席上被眾人喚回舊名，她說這稱呼她聽了十几年，改不過來。',
    '自那以后，兩處的人便喚他一聲東家，喚阿青一聲女掌櫃。這名號不出半月便傳開得比誰都快。',
    '大批貨物往宅裡堆，轉眼便過了數月。商路在繁盛的界里才真正走得開，每月的帳面都有銀錢補底。',
    '單憑手藝在行會這道門檻上碰的是南北合流難題，他隨便找來湊數的東西補齊單子，加上底下人齊心，這一關竟也一步步捱了過來。',
  ].join('\n\n')
  const fixedChron = applyCharFixes(chronicleSample, 'trad')
  for (const expected of ['後來', '幾家', '恢復', '幾年', '以後', '界裡']) {
    assert.ok(fixedChron.text.includes(expected), `Tier1 missed phrase fix: ${expected}`)
  }
  assert.equal(detectChronicleMontage(fixedChron.text).triggered, true)
  const vmChron = scanVagueMystique(fixedChron.text)
  assert.ok(vmChron.samples.some((s) => s.includes('湊數的東西')))
  assert.ok(vmChron.samples.some((s) => s.includes('比誰都快')))
  const fpChron = analyzeTurnNarrativeFingerprint(fixedChron.text)
  assert.ok(fpChron.flags.includes('chronicle_montage'))
  const chronConc = calcAiConcentration(fixedChron.text)
  assert.ok(chronConc.score >= 0.35, `chronicle concentration too low: ${chronConc.score}`)

  // 4. 高冷謎語對偶＋神秘空指代短對白突破 smart 對白保護
  const shortDial = '「你身上那股說不清的東西，我看不透底細，也不打算看。」'
  const dlgFlavor = analyzeDialogueAiFlavor(shortDial)
  assert.equal(dlgFlavor.hasAiFlavor, true)
  assert.ok(dlgFlavor.reasons.includes('dialogue_detached_echo'))
  assert.ok(dlgFlavor.reasons.includes('dialogue_vague_mystique'))
  assert.equal(isDialogueProtectedParagraph(shortDial, 'smart'), false)
  const dialSpans = locateParagraphIssues(shortDial, ['detached_echo', 'vague_mystique_shell'], { protectDialogue: 'smart' })
  assert.ok(dialSpans.some((s) => s.startsWith('[高冷謎語腔]')))
  assert.ok(dialSpans.some((s) => s.startsWith('[空指代／空誇]')))
  assert.ok(buildRewriteSystem('trad').includes('去帳本算帳腔'))

  // 5. E2E Mock：連續兩輪命中 ledger_metaphor + chronicle_montage 後，turnSection 自動注入主動煞車
  const handlers = new Map()
  let turnSectionSpec = null
  const mockHistory = [
    '去年借屋與今春搭手，這兩筆帳我都記著，還帳從不含糊。\n\n自那以後消息傳得飛快。',
    '人情欠得越多，往後的賬越難平，他說這話時像在報帳，只說這本帳一筆也不算。',
  ]
  apply({
    _disableLog: true,
    tavern: {
      apiVersion: 8,
      gameSettings() {},
      turnSection(spec) { turnSectionSpec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() { return { enabled: true, tier2: false, preHint: true } },
      async getTurn({ turn }) {
        return { turn, textVersion: `v${turn}`, rawText: mockHistory[turn - 1] }
      },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })
  const rptT1 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v140', turn: 1 })
  const rptT2 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v140', turn: 2 })
  assert.ok(rptT1.features.concentration.score >= 0.25)
  assert.ok(rptT2.features.concentration.score >= 0.45)
  const preGenT3 = await turnSectionSpec.text({ gameId: 'g-v140', turn: 3 })
  assert.ok(preGenT3.includes('【禁止帳本算帳母題】'))
})

test('callHostModel 使用隔離的 plugin sessionId 避免觸發 DSH Tavern 前台 play-context 過濾', async () => {
  const gameId = 'session-game-123'
  const handlers = new Map()
  const capturedReqs = []
  let turnText = '不可否認的是，這不是他的錯，而是無可奈何的選擇，他低頭看著文件。'
  let curVer = 'v1'

  apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            capturedReqs.push(req)
            if (typeof req?.system === 'string' && req.system.includes('===STYLE_CARD===')) {
              yield {
                type: 'text-delta',
                text: '===STYLE_CARD===\n【量化節奏基準】短句佔比50%。節奏明快，動作具體克制。\n===CHARACTER_VOICES===\nNONE',
              }
            } else {
              yield {
                type: 'text-delta',
                text: '屋裡燈還亮著，他低頭翻過桌上的文件。',
              }
            }
          },
        }
      },
    },
    tavern: {
      apiVersion: 8,
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'qwen3.8-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: 'standard',
          script: 'trad',
          tier2Route: 'text',
        }
      },
      async getCard() { return { name: '林硯', description: '現代日常故事。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: turnText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) {
        turnText = text
        curVer = 'v2'
        return { textVersion: curVer, text }
      },
    },
  })

  const extRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId,
    sampleText: '雨落進巷口青石板縫裡，他收起傘走進茶館，掌櫃把銅壺擱上炭爐。\n\n「老樣子？」掌櫃抬眼。',
  })
  assert.equal(extRes.ok, true)

  const proofRes = await handlers.get('dsh-tavern-autoproof/proof')({ gameId, turn: 1 })
  assert.equal(proofRes.tier2.ran, true)
  assert.ok(capturedReqs.length >= 2)
  for (const req of capturedReqs) {
    assert.notEqual(req.sessionId, gameId)
    assert.equal(req.sessionId, `dsh-autoproof:${gameId}`)
    assert.equal(Array.isArray(req.messages), true)
    assert.equal(req.messages.length, 1)
    assert.equal(req.messages[0].role, 'user')
    assert.equal(typeof req.system, 'string')
    assert.ok(req.system.trim().length > 0)
  }
})

test('v1.40.2 NSFW 拒答攔截、通用本地微修、批次隔離與 bypass_local 診斷', async () => {
  const {
    isModelRefusalText,
    validateTier2Rewrite,
    surgicalPolishParagraph,
  } = __test

  // 1. 模型拒答偵測與守門（含 guardLevel: 'off'）
  const origNsfw = '他撫過她敏感的鎖骨與乳頭，動作放慢了些。'
  const cnRefusal = '抱歉，我無法處理或改寫包含露骨性描寫的成人內容。'
  const enRefusal = "I'm sorry, I cannot assist with sexually explicit content due to safety guidelines."
  const normalDialogue = '他低聲道：「抱歉，這件事我無法答應你。」'
  assert.equal(isModelRefusalText(cnRefusal, origNsfw), true)
  assert.equal(isModelRefusalText(enRefusal, origNsfw), true)
  assert.equal(isModelRefusalText(normalDialogue, origNsfw), false)
  assert.equal(validateTier2Rewrite(origNsfw, cnRefusal, 'off').reason, 'model-refusal')
  assert.equal(validateTier2Rewrite(origNsfw, enRefusal, 'off').reason, 'model-refusal')
  assert.equal(validateTier2Rewrite(origNsfw, normalDialogue, 'off').ok, true)

  // 2. 通用確定性本地微修（保留引號對白與露骨詞，消除旁邊 AI 腔）
  const rawPolish = '與此同時，他不由自主地伸手按住她的腰，一絲難以言喻的快感竄起，他情不自禁地低頭含住她的乳頭，又微微發顫地舔過，微微貼近耳畔，指腹一下一下地揉弄，腰間力道一陣一陣地收緊，推到極致的境界也帶來極致的愉悅，她低喘：「別這樣……極致的感覺太過頭了……」\n'
  const stdPolished = surgicalPolishParagraph(rawPolish, 'standard')
  assert.ok(stdPolished.startsWith('同時，'))
  assert.ok(!stdPolished.includes('不由自主地'))
  assert.ok(!stdPolished.includes('情不自禁地'))
  assert.ok(!stdPolished.includes('一絲難以言喻的'))
  assert.ok(stdPolished.includes('一絲快感'))
  assert.ok(stdPolished.includes('乳頭'))
  assert.ok(stdPolished.includes('到極致的境界'))
  assert.ok(!stdPolished.includes('帶來極致的愉悅'))
  assert.ok(stdPolished.includes('「別這樣……極致的感覺太過頭了……」'))
  assert.ok(stdPolished.endsWith('\n'))
  assert.equal((stdPolished.match(/微微/g) || []).length, 1)
  assert.ok(stdPolished.includes('一下一下') && stdPolished.includes('一陣陣'))

  const aggPolished = surgicalPolishParagraph(rawPolish, 'aggressive')
  assert.ok(aggPolished.includes('一下下') && aggPolished.includes('一陣陣'))

  // 3. send_all + batch 模式：NSFW 段落應從安全批次隔離，且區分拒答／原樣未改／兜底
  for (const scenario of ['refusal', 'unchanged']) {
    const handlers = new Map()
    const seenPrompts = []
    let curText = [
      '這不是他的錯，而是局勢逼人，他低頭看著桌上的舊名冊。',
      '這並非她的選擇，而是無可奈何的退讓，她把信紙收進袖口。',
      '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。',
    ].join('\n')
    let curVer = 'v1'

    apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream(req) {
              const userText = req.messages?.[0]?.content?.[0]?.text || ''
              seenPrompts.push(userText)
              if (userText.includes('【批次局部校對')) {
                yield {
                  type: 'text-delta',
                  text: '[1]\n局勢逼著他走這一步，他低頭翻過桌上的舊名冊。\n\n[2]\n無奈之下她只好退讓，順手把信紙塞進袖口。',
                }
              } else if (scenario === 'refusal') {
                yield {
                  type: 'text-delta',
                  text: '抱歉，我無法處理或改寫包含露骨性描寫的成人內容。',
                }
              } else {
                // verbatim unchanged
                yield {
                  type: 'text-delta',
                  text: '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。',
                }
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
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return {
            enabled: true,
            tier2: true,
            nsfwRouting: 'send_all',
            tier2BatchMode: 'batch',
            tier2Route: 'text',
            mode: 'standard',
            script: 'trad',
          }
        },
        async getCard() { return { name: '測試卡', description: '繁體故事。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
      },
    })

    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: `g-${scenario}`, turn: 1 })
    assert.equal(rpt.tier2.batchCalls, 1)
    assert.equal(rpt.tier2.nsfwAttempted, 1)
    assert.equal(rpt.tier2.nsfwIsolated, 1)
    assert.equal(rpt.tier2.fallbackSingles, 0)
    assert.ok(seenPrompts.some(p => p.includes('【批次局部校對') && !p.includes('乳頭')))
    if (scenario === 'refusal') {
      assert.equal(rpt.tier2.nsfwRefused, 1)
      assert.equal(rpt.tier2.refusedCount, 1)
      assert.equal(rpt.tier2.nsfwRewritten, 0)
      assert.equal(rpt.nsfwLocalPolishedCount, 1)
      assert.ok(!curText.includes('抱歉，我無法'))
      assert.ok(!curText.includes('不由自主地'))
      assert.ok(curText.includes('一絲熱意'))
    } else {
      assert.equal(rpt.tier2.nsfwUnchanged, 1)
      assert.equal(rpt.tier2.nsfwRewritten, 0)
    }
  }

  // 4. bypass_local 模式：NSFW 段落留守本地並套用通用微修＋記入 diffs
  {
    const handlers = new Map()
    let llmCalled = 0
    let curText = '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意漫開。'
    let curVer = 'v1'
    apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          llmCalled += 1
          return { config: {}, async *stream() {} }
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
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return { enabled: true, tier2: true, nsfwRouting: 'bypass_local', mode: 'standard', script: 'trad' }
        },
        async getCard() { return { name: '測試卡', description: '繁體故事。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
      },
    })
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-bypass', turn: 1 })
    assert.equal(llmCalled, 0)
    assert.equal(rpt.nsfwBypassedCount, 1)
    assert.equal(rpt.nsfwLocalPolishedCount, 1)
    assert.equal(rpt.tier2.nsfwRewritten, 0)
    assert.ok(!curText.includes('不由自主地'))
    assert.ok(curText.includes('一絲熱意'))
    assert.ok(rpt.diffs.some(d => d.reasons.includes('NSFW 本地精修')))
  }
})

test('v1.40.2 插件設定與萃取文風跨重啟、併發啟動及新會話同角色卡持久化', async () => {
  // 模擬磁碟 plugin-data 儲存
  let diskData = {
    styleHistory: {},
    globalSettings: { mode: 'aggressive', nsfwRouting: 'send_all' },
    settingsByGame: {},
    settingsByCard: {
      'name:小龍女': {
        mode: 'standard',
        nsfwRouting: 'send_all',
        styleCardText: '既有小龍女文風卡',
      },
    },
  }
  let saveCalls = 0
  let shouldFailSave = false

  const makeMockCtx = ({ cardName = '小龍女', cardId = '' } = {}) => {
    const handlers = new Map()
    let onRemovedCb = null
    let turnSectionFn = null
    apply({
      _disableLog: true,
      tavern: {
        apiVersion: 11,
        gameSettings() {},
        turnSection(sec) { turnSectionFn = sec.text },
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved(cb) { onRemovedCb = cb },
        handle(name, fn) { handlers.set(name, fn) },
        async readPluginData() {
          // 刻意延遲 25ms，測試啟動併發呼叫是否會覆蓋既有磁碟設定
          await new Promise((r) => setTimeout(r, 25))
          return structuredClone(diskData)
        },
        async savePluginData({ data }) {
          await new Promise((r) => setTimeout(r, 10))
          if (shouldFailSave) throw new Error('disk full')
          saveCalls += 1
          diskData = structuredClone(data)
        },
        async getGameSettings() { return {} },
        async getCard() { return { ...(cardId ? { id: cardId } : {}), name: cardName, description: '繁體人物卡。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn({ turn }) { return { turn, textVersion: 'v1', rawText: '屋裡安靜下來。' } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { return { textVersion: 'v2', text } },
      },
    })
    return { handlers, getRemovedCb: () => onRemovedCb, getTurnSection: () => turnSectionFn }
  }

  // 1. 啟動期間同時觸發 turnSection / onGameRemoved / get-settings，不應把既有的 settingsByCard 與 globalSettings 洗掉
  const boot1 = makeMockCtx({ cardName: '小龍女' })
  const [gsConcurrent] = await Promise.all([
    boot1.handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'session-old-1' }),
    boot1.getTurnSection()({ gameId: 'session-old-1' }),
    boot1.getRemovedCb()({ gameId: 'session-other-deleted' }),
  ])
  assert.equal(gsConcurrent.settings.styleCardText, '既有小龍女文風卡')
  assert.equal(gsConcurrent.settings.nsfwRouting, 'send_all')
  assert.equal(diskData.globalSettings.mode, 'aggressive')
  assert.equal(diskData.settingsByCard['name:小龍女'].styleCardText, '既有小龍女文風卡')

  // 2. 儲存本角色卡萃取文風（測試 savePluginData 被真正 await 與失敗回傳）
  const boot2 = makeMockCtx({ cardName: '測試角色卡', cardId: 'card-abc-001' })
  shouldFailSave = true
  const failSaveRes = await boot2.handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'session-card-1',
    scope: 'game',
    settings: {
      nsfwRouting: 'send_all',
      tier2Route: 'tool_then_text',
      styleCardText: '【量化節奏基準】短句佔比55%。簡潔克制。',
      sampleAnchorsText: '[日常過場] 茶杯落在桌上，只響了一聲。',
      characterVoices: '周硯 | 語氣=沉穩少言 | 口頭禪=且慢',
    },
  })
  assert.equal(failSaveRes.ok, false)
  assert.ok(failSaveRes.error.includes('disk full'))

  shouldFailSave = false
  const beforeSaves = saveCalls
  const okSaveRes = await boot2.handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'session-card-1',
    scope: 'game',
    settings: {
      nsfwRouting: 'send_all',
      tier2Route: 'tool_then_text',
      styleCardText: '【量化節奏基準】短句佔比55%。簡潔克制。',
      sampleAnchorsText: '[日常過場] 茶杯落在桌上，只響了一聲。',
      characterVoices: '周硯 | 語氣=沉穩少言 | 口頭禪=且慢',
    },
  })
  assert.equal(okSaveRes.ok, true)
  assert.equal(okSaveRes.savedCardName, '測試角色卡')
  assert.equal(saveCalls, beforeSaves + 1)
  assert.equal(diskData.settingsByCard['id:card-abc-001'].styleCardText, '【量化節奏基準】短句佔比55%。簡潔克制。')

  // 3. 模擬重開酒館（全新 apply 實例）：舊會話 gameId 與同角色卡新會話 gameId 都能讀回萃取文風
  const bootAfterRestart = makeMockCtx({ cardName: '測試角色卡', cardId: 'card-abc-001' })
  const sameSessionRes = await bootAfterRestart.handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'session-card-1' })
  assert.equal(sameSessionRes.hasGameOverride, true)
  assert.equal(sameSessionRes.settings.styleCardText, '【量化節奏基準】短句佔比55%。簡潔克制。')
  assert.equal(sameSessionRes.settings.sampleAnchorsText, '[日常過場] 茶杯落在桌上，只響了一聲。')
  assert.equal(sameSessionRes.settings.characterVoices, '周硯 | 語氣=沉穩少言 | 口頭禪=且慢')
  assert.equal(sameSessionRes.settings.nsfwRouting, 'send_all')

  const newSessionSameCardRes = await bootAfterRestart.handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'session-card-new-999' })
  assert.equal(newSessionSameCardRes.hasGameOverride, true)
  assert.equal(newSessionSameCardRes.settings.styleCardText, '【量化節奏基準】短句佔比55%。簡潔克制。')
  assert.equal(newSessionSameCardRes.settings.nsfwRouting, 'send_all')
})

test('v1.40.3 深度體檢修復：同構/列表/詞庫/語病打通、設定基線、工具文本復用、開場標頭過濾與多行 Diff 標籤', async () => {
  const {
    semanticHits,
    numberedSegments,
    normalizeSettings,
    classifyTurnOpening,
    analyzeTurnBehavioralMetrics,
  } = __test

  // 1. semanticHits 打通 isomorphic_rhythm / list_prefix_run / speech_obj_defect（對齊 findSpeechObjDefects）
  const isoPara = [
    '他推開木門看了看，心裡卻一沉，手卻停住。',
    '她抬起眼簾想了想，嘴角卻一抿，腳步停住。',
    '那人收起長劍嘆了口氣，肩頭卻一垮，身影消失。',
  ].join('')
  const semIso = semanticHits(isoPara, [], { mode: 'standard' })
  assert.ok(semIso.some(x => x.key === 'isomorphic_rhythm'))

  const listPara = '沈硯看了看桌上茶杯。沈硯轉身走向窗邊。沈硯伸手推開木窗。'
  const semList = semanticHits(listPara, [], { mode: 'standard' })
  assert.ok(semList.some(x => x.key === 'list_prefix_run'))

  const defectText = '他把青磚牆喊了半條街。'
  const validSpeechText = '他把這件事喊了半條街。'
  assert.ok(semanticHits(defectText, [], { mode: 'standard' }).some(x => x.key === 'speech_obj_defect'))
  assert.equal(semanticHits(validSpeechText, [], { mode: 'standard' }).some(x => x.key === 'speech_obj_defect'), false)

  // 2. numberedSegments 保留多行 Tier 1 原因標籤，並打通 webnovel_lexicon
  const segsLex = [{
    type: 'text',
    content: '這裡有簡體。\n他嘴角勾起一抹弧度，瞳孔微縮，指節泛白。',
    _origContent: '这里有简体。\n他嘴角勾起一抹弧度，瞳孔微縮，指節泛白。',
    _reasons: ['字級校對'],
  }]
  const pickedLex = numberedSegments(segsLex, false, ['webnovel_lexicon'], { lexiconLevel: 'balanced' })
  assert.equal(pickedLex.length, 1)
  assert.ok(pickedLex[0].findings.includes('webnovel_lexicon'))
  assert.deepEqual(segsLex[0]._reasons, ['字級校對'])
  assert.deepEqual(segsLex[1]._reasons, [])

  // 3. normalizeSettings 保留 4 個觀察上限欄位
  const normLimits = normalizeSettings({ dashLimit: 4.5, shortParaLimit: 12, dunhaoLimit: 4, rainLimit: 8 })
  assert.equal(normLimits.dashLimit, 4.5)
  assert.equal(normLimits.shortParaLimit, 12)
  assert.equal(normLimits.dunhaoLimit, 4)
  assert.equal(normLimits.rainLimit, 8)

  // 4. classifyTurnOpening & analyzeTurnBehavioralMetrics 跳過 Markdown／狀態標頭
  const headedText = [
    '### 第七章 夜雨',
    '---',
    '**深夜｜城南客棧**',
    '【狀態：體力 80%】',
    '「你怎麼還沒睡？」她靠在門框上問。',
    '屋裡燈火微弱，他沒有立刻回答。',
  ].join('\n')
  assert.equal(classifyTurnOpening(headedText), 'dialogue')
  const beh = analyzeTurnBehavioralMetrics(headedText)
  assert.equal(beh.openingKind, 'dialogue')
  assert.equal(beh.frontLoadChars, 0)
  assert.equal(beh.paragraphs, 2)

  // 5. 宿主設定變動不應被插件面板舊存檔蓋死 + tool_then_text 復用純文字免重發 + 多行 Diff 保留 Tier 1 標籤
  let hostCfg = {
    enabled: true,
    tier2: true,
    nsfwRouting: 'bypass_local',
    tier2Route: 'tool_then_text',
    mode: 'standard',
    script: 'trad',
    dashLimit: 3.5,
  }
  let llmCalls = 0
  let curText = [
    '这里有简体字。\n他把這件事先擱在一旁。\n這人嘴角勾起一抹弧度，瞳孔微縮，指節泛白，緩緩走了過去。',
  ].join('')
  let curVer = 'v1'
  const handlers = new Map()

  apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            llmCalls += 1
            // 刻意不呼叫 submit_proofread 工具，直接輸出正文
            yield { type: 'text-delta', text: '他冷眼看了過去，手按在劍柄上。' }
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
      async backgroundModel() { return { provider: 'mock', model: 'qwen3.8-flash' } },
      async getGameSettings() { return { ...hostCfg } },
      async getCard() { return { id: 'card-v1403', name: '測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
    },
  })

  // 先從插件「校對設定」面板儲存文風卡（此時記錄宿主基線）
  await handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'g-v1403',
    scope: 'game',
    settings: {
      ...hostCfg,
      styleCardText: '測試文風卡',
    },
  })
  // 接著模擬使用者到 DSH Tavern 原生遊戲設定把 mode 改成 aggressive、dashLimit 改成 4.0
  hostCfg.mode = 'aggressive'
  hostCfg.dashLimit = 4.0
  const effAfterHostEdit = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-v1403' })
  assert.equal(effAfterHostEdit.settings.mode, 'aggressive')
  assert.equal(effAfterHostEdit.settings.dashLimit, 4.0)
  assert.equal(effAfterHostEdit.settings.styleCardText, '測試文風卡')

  // 跑 proofTurn：應只呼叫 1 次 LLM（復用 text-delta，不重發第 2 次）且網文詞庫段成功送修，並保留第 1 行 Tier 1 原因標籤
  const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v1403', turn: 1 })
  assert.equal(llmCalls, 1)
  assert.equal(rpt.tier2.routeFallbacks, 1)
  assert.equal(rpt.tier2.applied, 1)
  assert.equal(rpt.tier2.changed, 1)
  assert.ok(curText.includes('他冷眼看了過去，手按在劍柄上。'))
  const tier1Diff = rpt.diffs.find(d => d.index === 0)
  assert.ok(tier1Diff && tier1Diff.reasons.includes('字級校對'))
})

test('v1.41.0 獨立校對模型/推理強度、結構化錯誤與純思考偵測、存儲容量預算保護', async () => {
  const {
    normalizeSettings,
    classifyModelFailure,
    formatBytes,
    prunePluginDataToBudget,
  } = __test

  // 1. normalizeSettings 專模欄位與半配置清理不變式
  const halfCustom = normalizeSettings({
    customModelProvider: 'openrouter',
    customModelId: '',
    customModelReasoningEffort: 'low',
  })
  assert.equal(halfCustom.customModelProvider, '')
  assert.equal(halfCustom.customModelId, '')
  assert.equal(halfCustom.customModelReasoningEffort, '')

  const fullCustom = normalizeSettings({
    customModelProvider: ' openrouter ',
    customModelId: ' deepseek/deepseek-v3 ',
    customModelReasoningEffort: ' minimal ',
  })
  assert.equal(fullCustom.customModelProvider, 'openrouter')
  assert.equal(fullCustom.customModelId, 'deepseek/deepseek-v3')
  assert.equal(fullCustom.customModelReasoningEffort, 'minimal')

  // 2. classifyModelFailure 完整覆蓋各種錯誤分類
  assert.equal(classifyModelFailure(null, { reasoningOnly: true }).code, 'REASONING_ONLY')
  const modFinish = classifyModelFailure(null, { finishReason: 'content_filter' })
  assert.equal(modFinish.code, 'CONTENT_FILTERED')
  assert.equal(modFinish.isModeration, true)
  assert.equal(classifyModelFailure(new Error('400 data_inspection_failed')).code, 'CONTENT_FILTERED')
  assert.equal(classifyModelFailure(null, { finishReason: 'max-tokens' }).code, 'OUTPUT_LIMIT')
  assert.equal(classifyModelFailure({ code: 'context_length_exceeded', message: 'too long' }).code, 'CONTEXT_OVERFLOW')
  assert.equal(classifyModelFailure(new Error('410 model deprecated and end of life')).code, 'MODEL_GONE')
  assert.equal(classifyModelFailure({ status: 401, message: 'invalid api key' }).code, 'AUTH_FAILED')
  assert.equal(classifyModelFailure({ code: 'insufficient_quota' }).code, 'QUOTA_EXCEEDED')
  assert.equal(classifyModelFailure({ status: 429 }).code, 'RATE_LIMITED')
  assert.equal(classifyModelFailure(new Error('model-timeout')).code, 'REQUEST_TIMEOUT')
  assert.equal(classifyModelFailure(null, { finishReason: 'malformed_function_call' }).code, 'TOOL_PROTOCOL')
  assert.equal(classifyModelFailure({ status: 503 }).code, 'PROVIDER_UNAVAILABLE')
  assert.equal(classifyModelFailure({ code: 'ECONNRESET', message: 'socket hang up' }).code, 'NETWORK_ERROR')

  // 3. prunePluginDataToBudget 與 formatBytes：優先淘汰冷 styleHistory，絕不丟失 settingsByCard
  assert.equal(formatBytes(512), '512 B')
  assert.equal(formatBytes(2048), '2 KiB')
  const bigHistory = {
    styleHistory: {
      'old-game-1': Array.from({ length: 12 }, (_, i) => ({ turn: i + 1, keys: ['action_inflation', 'comma_chain', 'extra_' + 'x'.repeat(80)] })),
      'active-game': [{ turn: 99, keys: ['paired_reversal'] }],
    },
    globalSettings: { mode: 'standard' },
    globalHostBaseline: { mode: 'standard' },
    settingsByGame: { 'active-game': { mode: 'aggressive' } },
    hostBaselineByGame: { 'old-game-1': { mode: 'standard' }, 'active-game': { mode: 'standard' } },
    settingsByCard: { 'id:card-vip': { styleCardText: '珍貴萃取文風卡', nsfwRouting: 'send_all' } },
  }
  const pruned = prunePluginDataToBudget(bigHistory, 1024, { activeGameId: 'active-game' })
  assert.equal(pruned.exceeded, false)
  assert.ok(pruned.prunedHistoryEntries >= 1)
  assert.ok(!pruned.data.styleHistory['old-game-1'] || pruned.data.styleHistory['old-game-1'].length < 12)
  assert.equal(pruned.data.styleHistory['active-game'].length, 1)
  assert.equal(pruned.data.settingsByCard['id:card-vip'].styleCardText, '珍貴萃取文風卡')
  assert.equal(pruned.data.settingsByGame['active-game'].mode, 'aggressive')

  const tinyLimit = prunePluginDataToBudget(bigHistory, 120, { activeGameId: 'active-game' })
  assert.equal(tinyLimit.exceeded, true)
  assert.equal(tinyLimit.data.settingsByCard['id:card-vip'].styleCardText, '珍貴萃取文風卡')

  // 4. 整合測試：list-models / model-reasoning、專用模型覆寫、REASONING_ONLY、CONTENT_FILTERED、容量保護與回滾
  let streamMode = 'normal'
  const prepareCalls = []
  let diskLimitsMaxBytes = 250 * 1024
  let diskData = {
    styleHistory: {
      'cold-session': Array.from({ length: 15 }, (_, i) => ({ turn: i + 1, keys: ['x'.repeat(120)] })),
    },
    globalSettings: null,
    settingsByGame: {},
    settingsByCard: {},
  }
  let curText = '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。'
  let curVer = 'v1'
  const handlers = new Map()

  apply({
    _disableLog: true,
    llm: {
      async listProviders() {
        return [{ id: 'p-uncensored', name: '無審查通道' }, { id: 'p-vision', name: '純圖片' }]
      },
      async listModels(pid) {
        if (pid === 'p-vision') {
          return [{ id: 'img-gen', name: 'ImgGen', inputModalities: ['image'] }]
        }
        return [
          {
            id: 'deepseek-rp',
            name: 'DeepSeek RP',
            inputModalities: ['text'],
            reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] },
          },
        ]
      },
      async resolveModelInfo(pid, mid) {
        if (pid === 'p-uncensored' && mid === 'deepseek-rp') {
          return {
            id: 'deepseek-rp',
            reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] },
          }
        }
        return null
      },
      async prepareCall(cfg) {
        prepareCalls.push(cfg)
        return {
          config: {},
          async *stream(req) {
            if (streamMode === 'reasoning_only') {
              yield { type: 'reasoning-delta', text: '思考很久但沒有輸出正文…' }
              yield { type: 'finish', reason: { kind: 'stop' } }
              return
            }
            if (streamMode === 'content_filter') {
              yield { type: 'finish', reason: { kind: 'content_filter' } }
              return
            }
            if (typeof req?.system === 'string' && req.system.includes('===STYLE_CARD===')) {
              yield { type: 'text-delta', text: '===STYLE_CARD===\n【量化節奏基準】短句佔比50%。\n===CHARACTER_VOICES===\nNONE' }
              return
            }
            yield { type: 'text-delta', text: '他情難自禁地俯身含住她的乳頭，一絲熱意順著陰道漫開。' }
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
      async getPluginDataLimits() { return { maxBytes: diskLimitsMaxBytes } },
      async readPluginData() { return structuredClone(diskData) },
      async savePluginData({ data }) { diskData = structuredClone(data) },
      async backgroundModel() { return { provider: 'host-default', model: 'qwen3.8-flash' } },
      async getGameSettings() { return {} },
      async getCard() { return { id: 'card-v1410', name: '測試專屬卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; curVer = 'v_' + Math.random().toString(36).slice(2, 6); return { textVersion: curVer, text } },
    },
  })

  // 4a. list-models & model-reasoning
  const listRes = await handlers.get('dsh-tavern-autoproof/list-models')()
  assert.equal(listRes.supported, true)
  assert.equal(listRes.groups.find(g => g.provider === 'p-vision').models.length, 0)
  assert.equal(listRes.groups.find(g => g.provider === 'p-uncensored').models[0].id, 'deepseek-rp')
  const reasRes = await handlers.get('dsh-tavern-autoproof/model-reasoning')({ provider: 'p-uncensored', model: 'deepseek-rp' })
  assert.equal(reasRes.efforts.length, 2)

  // 4b. save-settings 設定專用模型 + 在緊張容量下自動修剪 cold styleHistory 保存成功（v1.54.0 新增 2 項設定鍵位）
  diskLimitsMaxBytes = 3650
  const saveOk = await handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'g-v1410',
    scope: 'game',
    settings: {
      nsfwRouting: 'send_all',
      customModelProvider: 'p-uncensored',
      customModelId: 'deepseek-rp',
      customModelReasoningEffort: 'low',
      styleCardText: '簡潔克制。',
    },
  })
  assert.equal(saveOk.ok, true)
  assert.ok(saveOk.storage && saveOk.storage.maxBytes === 3650)
  assert.ok(!diskData.styleHistory['cold-session'] || diskData.styleHistory['cold-session'].length < 15)

  // 4c. 真正超限時回絕並回滾記憶體（不覆蓋先前有效儲存）
  diskLimitsMaxBytes = 200
  const saveTooBig = await handlers.get('dsh-tavern-autoproof/save-settings')({
    gameId: 'g-v1410',
    scope: 'game',
    settings: {
      nsfwRouting: 'send_all',
      customModelProvider: 'p-uncensored',
      customModelId: 'deepseek-rp',
      styleCardText: '超長文風'.repeat(80),
    },
  })
  assert.equal(saveTooBig.ok, false)
  assert.ok(saveTooBig.error.includes('超過宿主上限'))
  const gsAfterFail = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-v1410' })
  assert.equal(gsAfterFail.settings.styleCardText, '簡潔克制。')
  assert.equal(gsAfterFail.hostBgModel, 'host-default/qwen3.8-flash')
  diskLimitsMaxBytes = 250 * 1024

  // 4d. extract-style 與 proofTurn 皆使用專用模型與推理強度
  const extCustom = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1410',
    sampleText: '風起於巷口，他推門走進茶館，掌櫃把銅壺擱上炭爐。\n\n「老樣子？」掌櫃問。',
  })
  assert.equal(extCustom.ok, true)
  assert.deepEqual(prepareCalls.at(-1), { provider: 'p-uncensored', model: 'deepseek-rp', reasoningEffort: 'low' })

  streamMode = 'reasoning_only'
  const rptReasoningOnly = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v1410', turn: 1 })
  assert.equal(rptReasoningOnly.tier2.errorCode, 'REASONING_ONLY')
  assert.equal(rptReasoningOnly.tier2.modelSource, 'custom')
  assert.equal(rptReasoningOnly.tier2.bgModel, 'deepseek-rp')
  assert.equal(rptReasoningOnly.tier2.reasoningEffort, 'low')

  // 4e. CONTENT_FILTERED 精準歸類並計入 nsfwRefused + 本地兜底微修
  curText = '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。'
  streamMode = 'content_filter'
  const rptFiltered = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v1410', turn: 1 })
  assert.equal(rptFiltered.tier2.errorCode, 'CONTENT_FILTERED')
  assert.equal(rptFiltered.tier2.nsfwRefused, 1)
  assert.equal(rptFiltered.nsfwLocalPolishedCount, 1)
  assert.ok(!curText.includes('不由自主地'))

  // 4f. 專用模型正常放行時成功改寫 NSFW
  curText = '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開。'
  streamMode = 'normal'
  const rptOk = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v1410', turn: 1 })
  assert.equal(rptOk.tier2.errorCode, '')
  assert.equal(rptOk.tier2.nsfwRewritten, 1)
  assert.equal(rptOk.tier2.modelSource, 'custom')
})

test('tool-trace-cleaner 借鑑（項目1+2+3）：工具殘片擴展、跨插件併發重排與 polish:false、生命週期清理與有界快取', async () => {
  const { scanAndCleanMetaLeakage, isFencedToolJsonBlock, isProtectedToolTraceHtml } = __test

  // 1. 純函式測試：工具 XML、fenced 工具 JSON 與開頭過程過渡句（繁簡雙支援 + 保護引號對白 + 全空護欄）
  assert.equal(isFencedToolJsonBlock('```json\n{"name":"query_lorebook","arguments":{"query":"王城"}}\n```'), true)
  assert.equal(isProtectedToolTraceHtml('<skill_content name="novel-style">rule</skill_content>'), true)

  const dirtyBody = [
    '<tool_call>{"name":"tavern_read_variables"}</tool_call>',
    '<function_calls><invoke name="query_lorebook"/></function_calls>',
    '```json',
    '{"name":"query_lorebook","arguments":{"action":"search","query":"王城"}}',
    '```',
    '我先查詢一下世界書和當前變數：',
    '',
    '她合上茶盞，低聲說：「我先查詢一下世界書，這話可別當真。」',
  ].join('\n')
  const cleanedBody = scanAndCleanMetaLeakage(dirtyBody, { clean: true })
  assert.equal(cleanedBody.text, '她合上茶盞，低聲說：「我先查詢一下世界書，這話可別當真。」')
  assert.ok(cleanedBody.toolTraceRemovedCount >= 4)

  const dialogueProtected = '「我先查询一下世界书：」她笑著說。'
  assert.equal(scanAndCleanMetaLeakage(dialogueProtected, { clean: true }).text, dialogueProtected)

  const onlyTrace = '<tool_call>{"name":"query_lorebook"}</tool_call>'
  const guardedEmpty = scanAndCleanMetaLeakage(onlyTrace, { clean: true })
  assert.equal(guardedEmpty.text, onlyTrace)
  assert.equal(guardedEmpty.removedCount, 0)
  assert.equal(guardedEmpty.toolTraceDetectedCount, 1)

  // report-only 模式不能無窮迴圈，且正確認出前導過渡句
  const reportOnlyRes = scanAndCleanMetaLeakage('我先查询一下当前变量：\n\n夜風微涼。', { clean: false })
  assert.equal(reportOnlyRes.text, '我先查询一下当前变量：\n\n夜風微涼。')
  assert.equal(reportOnlyRes.toolTraceDetectedCount, 1)

  // 2. 端對端整合測試（項目1 含 HTML 保護安全 + 項目2 併發重排/polish:false + 項目3 dispose/onGameSettingsChanged/有界快取）
  const handlers = new Map()
  let settledFn = null
  let settingsChangedFn = null
  let disposedCount = 0
  const editCalls = []
  const readTurnCalls = []
  let resolveSlowLlm = null
  let llmCallCount = 0

  const turns = new Map([
    [1, {
      turn: 1,
      textVersion: 'v1',
      rawText: '這不是她的錯，而是她必須獨自面對這場風暴，而且整個客棧裡的燈火都在雨夜中搖曳得讓人心慌意亂。',
    }],
    [2, {
      turn: 2,
      textVersion: 'v1',
      rawText: '<tool_call>{"name":"query_lorebook"}</tool_call>\n```json\n{"name":"query_lorebook","arguments":{"query":"客棧"}}\n```\n\n我先查詢一下世界書：\n\n他推開木門，走了進來。',
    }],
    [3, {
      turn: 3,
      textVersion: 'v1',
      rawText: '这是一个需要简转繁的句子。\n\n<skill_content name="novel-style">保持簡潔</skill_content>',
    }],
  ])
  const turnStore = new Map()
  let latestTurnNum = 3
  let hostSettings = { mode: 'standard', tier2: false }

  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        llmCallCount += 1
        const callIdx = llmCallCount
        return {
          config: {},
          async *stream() {
            if (callIdx === 1) {
              await new Promise((resolve) => { resolveSlowLlm = resolve })
            }
            yield { type: 'text-delta', text: '（重寫後）[1] 她獨自面對這場風暴，客棧燈火在雨夜裡搖曳。' }
          },
        }
      },
    },
    tavern: {
      apiVersion: 11,
      gameSettings() { return () => { disposedCount += 1 } },
      turnSection() { return () => { disposedCount += 1 } },
      onGameSettingsChanged(fn) { settingsChangedFn = fn; return () => { disposedCount += 1 } },
      onTurnSettled(fn) { settledFn = fn; return () => { disposedCount += 1 } },
      onTimelineChanged() { return () => { disposedCount += 1 } },
      onGameRemoved() { return () => { disposedCount += 1 } },
      handle(name, fn) { handlers.set(name, fn); return () => { disposedCount += 1 } },
      async backgroundModel() { return { provider: 'mock', model: 'mock-model' } },
      async getGameSettings() { return hostSettings },
      async getCard() { return { id: 'card-ttc', name: '測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: latestTurnNum } },
      async getTurn({ turn }) { return turns.get(turn) || null },
      async readTurnData({ gameId, turn }) {
        readTurnCalls.push(`${gameId}:${turn}`)
        return turnStore.get(`${gameId}:${turn}`) || null
      },
      async saveTurnData({ gameId, turn, textVersion, data }) {
        turnStore.set(`${gameId}:${turn}`, { textVersion, data })
      },
      async editTurn({ turn, textVersion, text, polish }) {
        editCalls.push({ turn, textVersion, text, polish })
        const cur = turns.get(turn)
        if (!cur || cur.textVersion !== textVersion) {
          const err = new Error('TAVERN_VERSION_CONFLICT: stale textVersion')
          err.code = 'TAVERN_VERSION_CONFLICT'
          throw err
        }
        const nextVer = `v_${editCalls.length + 1}`
        const updated = { turn, textVersion: nextVer, rawText: text }
        turns.set(turn, updated)
        return { textVersion: nextVer, text }
      },
    },
  })

  // 2a. 驗證項目 1（無屬性 XML + fenced JSON + 過渡句被清理，且 polish: false）
  latestTurnNum = 2
  await settledFn({ gameId: 'g-ttc', turn: 2, textVersion: 'v1', text: turns.get(2).rawText })
  assert.equal(turns.get(2).rawText, '他推開木門，走了進來。')
  assert.equal(editCalls.at(-1).polish, false)
  const rpt2 = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-ttc', turn: 2 })
  assert.ok(rpt2.features.toolTraceRemovedCount >= 3)

  // 2b. 驗證帶屬性 HTML 工具標籤（<skill_content name="...">）維持原樣不被破壞 diffProtected，且仍修正文字錯別字並上報 protectedToolTraceCount
  latestTurnNum = 3
  await settledFn({ gameId: 'g-ttc', turn: 3, textVersion: 'v1', text: turns.get(3).rawText })
  assert.ok(turns.get(3).rawText.includes('<skill_content name="novel-style">保持簡潔</skill_content>'))
  assert.ok(turns.get(3).rawText.includes('這是一個需要簡轉繁的句子。'))
  const rpt3 = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-ttc', turn: 3 })
  assert.equal(rpt3.writeOk, true)
  assert.equal(rpt3.features.protectedToolTraceCount, 1)

  // 2c. 驗證一鍵還原同樣攜帶 polish: false
  const undoRes = await handlers.get('dsh-tavern-autoproof/undo')({ gameId: 'g-ttc', turn: 3 })
  assert.equal(undoRes.ok, true)
  assert.equal(editCalls.at(-1).polish, false)

  // 2d. 驗證項目 2：onGameSettingsChanged 即時切回 tier2: true，並模擬跨插件併發更改 v1 -> v2
  settingsChangedFn({ gameId: 'g-ttc', values: { mode: 'standard', tier2: true } })
  const gsNow = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-ttc' })
  assert.equal(gsNow.settings.tier2, true)

  latestTurnNum = 1
  const p1 = settledFn({ gameId: 'g-ttc', turn: 1, textVersion: 'v1', text: turns.get(1).rawText })
  // 等待 v1 進入 slow LLM 後，模擬 tool-trace-cleaner 先一步將第 1 輪改為 v2 並再次觸發 onTurnSettled
  for (let w = 0; w < 20 && !resolveSlowLlm; w += 1) {
    await new Promise(r => setTimeout(r, 5))
  }
  assert.ok(resolveSlowLlm)
  const v2Text = '這不是她的錯，而是她必須獨自面對這場風暴，客棧裡的燈火在雨夜中搖曳。'
  turns.set(1, { turn: 1, textVersion: 'v2', rawText: v2Text })
  const p2 = settledFn({ gameId: 'g-ttc', turn: 1, textVersion: 'v2', text: v2Text })
  resolveSlowLlm()
  await Promise.all([p1, p2])
  // 等待 queueMicrotask 中的續跑完成
  for (let w = 0; w < 30 && !turns.get(1).rawText.includes('她獨自面對這場風暴'); w += 1) {
    await new Promise(r => setTimeout(r, 10))
  }
  assert.ok(turns.get(1).rawText.includes('她獨自面對這場風暴'))
  assert.equal(editCalls.some(c => c.turn === 1 && c.textVersion === 'v2' && c.polish === false), true)
  // 宿主再回傳我方剛寫完的 textVersion 時不得死循環重跑
  const callsBeforeSelfEcho = editCalls.length
  await settledFn({ gameId: 'g-ttc', turn: 1, textVersion: turns.get(1).textVersion, text: turns.get(1).rawText })
  assert.equal(editCalls.length, callsBeforeSelfEcho)

  // 2e. 驗證項目 3：有界報告快取（MAX_REPORT_CACHE = 120）在超過上限後淘汰舊輪並能從 readTurnData 回撈
  settingsChangedFn({ gameId: 'g-ttc', values: { mode: 'standard', tier2: false } })
  for (let t = 4; t <= 126; t += 1) {
    latestTurnNum = t
    turns.set(t, { turn: t, textVersion: 'v1', rawText: `第 ${t} 輪，这只是個測試句子。` })
    await settledFn({ gameId: 'g-ttc', turn: t, textVersion: 'v1', text: turns.get(t).rawText })
  }
  const readsBeforeColdLookup = readTurnCalls.length
  const rptCold = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-ttc', turn: 2 })
  assert.ok(readTurnCalls.length > readsBeforeColdLookup)
  assert.equal(rptCold.turn, 2)

  // 2f. 驗證 apply(ctx) 回傳的 dispose() 完整釋放全部註冊資源
  assert.equal(typeof dispose, 'function')
  dispose()
  assert.ok(disposedCount >= 16)
})

test('v1.42.0 模組拆分、版本號單一來源、統一 Tier 1 管線與 turnSection 注入字數預算', async () => {
  const charMod = await import('../lib/char-fixes.mjs')
  const htmlMod = await import('../lib/html-protect.mjs')
  const llmMod = await import('../lib/llm-client.mjs')
  const fs = await import('node:fs')
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

  // 1. 模組化拆分與頂層／__test 再匯出一致性
  assert.equal(charMod.applyCharFixes, applyCharFixes)
  assert.equal(htmlMod.splitSegments, splitSegments)
  assert.equal(htmlMod.diffProtected, diffProtected)
  assert.equal(typeof llmMod.callHostModel, 'function')
  assert.equal(typeof llmMod.autoproofSessionId, 'function')

  // 2. PLUGIN_VERSION 與 package.json 單一來源完全對齊
  assert.equal(__test.PLUGIN_VERSION, pkg.version)
  assert.ok(buildRewriteSystem('trad').includes(`v${pkg.version}`))

  // 3. runOfflineProof 共用 runLocalTier1Pipeline（專名鎖、冗言預清、工具殘片、白名單、toScript、HTML 保護）
  const offDirty = [
    '<tool_call>{"name":"tavern_read_variables"}</tool_call>',
    '```json',
    '{"name":"query_lorebook","arguments":{"query":"亞里斯多"}}',
    '```',
    '',
    '不可否認的是，亞里斯多與「專屬招牌口癖」一同走進大廳。',
    '<div class="hud">狀態欄不動</div>',
  ].join('\n')
  const offRes = runOfflineProof(offDirty, {
    mode: 'standard',
    customEntityFixes: '亞里斯多=亞里斯多德',
    styleWhitelist: '專屬招牌口癖',
    toScript: 'trad',
  })
  assert.equal(offRes.edited, true)
  assert.ok(offRes.toolTraceRemovedCount >= 2)
  assert.equal(offRes.preCleanedCount, 1)
  assert.equal(offRes.entityLockTotal, 1)
  assert.ok(offRes.finalText.includes('亞里斯多德與「專屬招牌口癖」一同走進大廳。'))
  assert.ok(offRes.finalText.includes('<div class="hud">狀態欄不動</div>'))
  assert.equal(diffProtected(offDirty, offRes.finalText), '')

  // 4. buildTurnConstraintHintWithMeta 分層預算護欄（預設上限 2200，可測小上限優先裁減低優先序區塊）
  const budgetRes = __test.buildTurnConstraintHintWithMeta(['paired_reversal', 'ledger_metaphor', 'action_inflation'], 'aggressive', {
    styleCardText: '【量化節奏基準】短句佔比55%。敘事貼著感官走，不解釋動機。'.repeat(4),
    sampleAnchors: ['範例一：門沒鎖，裡面黑漆漆的。'.repeat(6), '範例二：「進來吧。」他沒回頭。'.repeat(6)],
    voiceBlock: '【角色說話風格基因】\n- 阿徹｜口頭禪=行吧｜絕不說=別無選擇｜語氣=短促俐落\n- 沈棠｜語氣=平靜帶刺',
    cooldownWords: ['喉結滾動', '呼吸一滯', '指節泛白'],
    verbalizedSampling: true,
    utteranceGateActive: true,
    maxTotalChars: 420,
  })
  assert.equal(budgetRes.truncated, true)
  assert.ok(budgetRes.chars <= 420)
  assert.ok(budgetRes.droppedParts.includes('寫作範例'))
  assert.ok(budgetRes.text.includes('【正面文風參考（Style Card）】'))

  // 5. turnSection + get-settings + report 整合驗證版本號與注入字數回報
  let capturedGameSettings = null
  let turnSectionProvider = null
  let settledHandler = null
  const handlers = new Map()
  let curText = '他沒有說什麼，直接走了過去。'
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings(def) { capturedGameSettings = def },
      turnSection(def) { turnSectionProvider = def },
      onTurnSettled(fn) { settledHandler = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          styleCardEnabled: true,
          styleCardText: '貼著動作寫實，少心理總結。',
          sampleAnchorsEnabled: true,
          sampleAnchorsText: '她推開窗，雨氣撲面而來。\n---\n「走不走？」他抬眼問。',
        }
      },
      async getCard() { return { id: 'card-v1420', name: '版本測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
    },
  })
  assert.ok(capturedGameSettings.title.length <= 20, 'gameSettings.title 不得超過 DSH Tavern 20 字上限')
  assert.ok(capturedGameSettings.title.includes(`v${pkg.version}`))
  for (const field of capturedGameSettings.fields) {
    assert.ok(field.label.length <= 40, `field ${field.key} label 不得超過 40 字`)
  }
  const gs = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-1420' })
  assert.equal(gs.pluginVersion, pkg.version)
  const injectedText = await turnSectionProvider.text({ gameId: 'g-1420' })
  assert.ok(injectedText.length > 0 && injectedText.length <= 3400)
  await settledHandler({ gameId: 'g-1420', turn: 1, textVersion: 'v1', text: curText })
  const rpt = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-1420', turn: 1 })
  assert.equal(rpt.pluginVersion, pkg.version)
  assert.equal(rpt.features.turnSectionChars, injectedText.length)
  assert.equal(rpt.features.turnSectionBudget, 3400)
  dispose()
})

test('v1.43.1 英文專名保護與 englishPolicy 策略（防止 Harlequin/Pierrot 被音譯為中文）', async () => {
  const {
    extractCardEnglishNames,
    collectProtectedEnglishTerms,
    scanStrayEnglish,
    findDroppedEnglishTerms,
    semanticHits,
    applyCharFixes,
    buildRewriteSystem,
    validateTier2Rewrite,
    scoreRewriteCandidate,
    normalizeSettings,
  } = __test

  assert.equal(normalizeSettings({}).englishPolicy, 'preserve_proper')
  assert.equal(normalizeSettings({ englishPolicy: 'keep_all' }).englishPolicy, 'keep_all')

  // 1. 自動從角色卡與世界書抽取英文專名並排除 HTML / 提示詞停用詞
  const cardNames = extractCardEnglishNames({
    name: 'Harlequin & Pierrot',
    description: '<div class="note">System Note: Harlequin 與 Pierrot 在 Fontaine 的馬戲團演出。HTML JSON API</div>',
    character_book: {
      entries: [
        { enabled: true, name: 'Pierrot', keys: ['Pierrot', 'Columbina'], content: 'Columbina 常與 Harlequin 同台。' },
        { enabled: false, name: 'DisabledNpc', keys: ['DisabledNpc'], content: 'DisabledNpc should be skipped.' },
      ],
    },
  })
  assert.ok(cardNames.includes('Harlequin'))
  assert.ok(cardNames.includes('Pierrot'))
  assert.ok(cardNames.includes('Columbina'))
  assert.ok(cardNames.includes('Fontaine'))
  assert.ok(!cardNames.includes('HTML'))
  assert.ok(!cardNames.includes('System'))
  assert.ok(!cardNames.includes('Note'))
  assert.ok(!cardNames.includes('DisabledNpc'))

  const protectedList = collectProtectedEnglishTerms({
    cardEnglishNames: cardNames,
    styleWhitelist: 'Doctor\nregex:/\\b[A-Z]{2}\\b/',
    characterVoices: 'Venti | 語氣=輕快',
  })
  assert.ok(protectedList.includes('Doctor'))
  assert.ok(protectedList.includes('Venti'))

  // 2. scanStrayEnglish & semanticHits：區分英文人名與孤立殘留英文詞
  const properSample = '你往两人中间一站，一手朝 Harlequin 压了压，一手虚虚挡在 Pierrot 身前。两个都比高你一头的人同时顿住了。'
  const gluedProperSample = '你往兩人中間一站，一手朝Harlequin壓了壓，一手虛虛擋在Pierrot身前。'
  assert.equal(scanStrayEnglish(properSample, { englishPolicy: 'preserve_proper' }).count, 0)
  assert.equal(scanStrayEnglish(gluedProperSample, { englishPolicy: 'preserve_proper' }).count, 0)
  assert.equal(semanticHits(properSample, [], { mode: 'aggressive', englishPolicy: 'preserve_proper' }).some(h => h.key === 'stray_english'), false)

  // 孤立小寫英文詞與無空白詞綴洩漏詞仍應命中 stray_english
  assert.equal(scanStrayEnglish('有一股極細的pull拉著她。', { englishPolicy: 'preserve_proper' }).count, 1)
  assert.equal(scanStrayEnglish('他輕輕 nod 了一下。', { englishPolicy: 'preserve_proper' }).count, 1)
  assert.equal(scanStrayEnglish('口開到山門Unmounted的殿前。', { englishPolicy: 'preserve_proper' }).count, 1)

  // keep_all：全面放行並停用 Tier 1 英文詞替換，但仍修正繁簡/錯字
  assert.equal(scanStrayEnglish('有一股極細的pull拉動她。', { englishPolicy: 'keep_all' }).count, 0)
  const keepAllChar = applyCharFixes('有一股极细的pull拉动她。', { toScript: 'trad', englishPolicy: 'keep_all' })
  assert.equal(keepAllChar.text, '有一股極細的pull拉動她。')

  // strict：嚴格檢查非保護英文，但角色卡／白名單登記專名仍豁免
  assert.equal(scanStrayEnglish(properSample, { englishPolicy: 'strict', protectedEnglish: ['Harlequin', 'Pierrot'] }).count, 0)
  assert.equal(scanStrayEnglish(properSample, { englishPolicy: 'strict', protectedEnglish: [] }).count, 2)

  // 3. buildRewriteSystem：提示詞明確禁止翻譯英文專名並附名單
  const sysPreserve = buildRewriteSystem('trad', '', 'deep', '', false, {
    englishPolicy: 'preserve_proper',
    protectedEnglish: ['Harlequin', 'Pierrot'],
  })
  assert.ok(sysPreserve.includes('嚴禁將英文人名'))
  assert.ok(sysPreserve.includes('Harlequin、Pierrot'))
  const sysKeepAll = buildRewriteSystem('trad', '', 'deep', '', false, { englishPolicy: 'keep_all' })
  assert.ok(sysKeepAll.includes('嚴禁將英文翻譯或音譯為中文'))

  // 4. validateTier2Rewrite & scoreRewriteCandidate：寫回前英文專名保真守門
  const translatedBad = '你往两人中间一站，一手朝哈乐昆压了压，一手虚虚挡在皮埃罗身前。两个都比高你一头的人同时顿住了。'
  assert.deepEqual(findDroppedEnglishTerms(properSample, translatedBad, { englishPolicy: 'preserve_proper', protectedEnglish: ['Harlequin', 'Pierrot'] }), ['Harlequin', 'Pierrot'])
  const rejectRes = validateTier2Rewrite(properSample, translatedBad, 'strict', { englishPolicy: 'preserve_proper', protectedEnglish: ['Harlequin', 'Pierrot'] })
  assert.equal(rejectRes.ok, false)
  assert.equal(rejectRes.reason, 'dropped-english-name:Harlequin')
  const scoreReject = scoreRewriteCandidate(properSample, translatedBad, 'strict', { englishPolicy: 'preserve_proper', protectedEnglish: ['Harlequin', 'Pierrot'] })
  assert.equal(scoreReject.ok, false)
  assert.equal(scoreReject.reason, 'dropped-english-name:Harlequin')

  // 保留英文人名只修 AI 腔應通過驗收
  const origWithTell = '這不是他的錯，而是 Harlequin 自己選的路，一旁的 Pierrot 點了點頭。'
  const goodRewrite = '這是 Harlequin 自己選的路，一旁的 Pierrot 沒說什麼。'
  assert.equal(validateTier2Rewrite(origWithTell, goodRewrite, 'strict', { englishPolicy: 'preserve_proper', protectedEnglish: ['Harlequin', 'Pierrot'] }).ok, true)

  // 允許修復意外夾連的漏翻詞（如 Unmounted）不誤殺
  assert.equal(validateTier2Rewrite('口開到山門Unmounted的殿前。', '口開到山門荒廢的殿前。', 'strict', { englishPolicy: 'preserve_proper', protectedEnglish: ['Harlequin', 'Pierrot'] }).ok, true)

  // 5. 端到端 proofTurn：純英文名段落不送 Tier 2；帶其他 AI 腔且模型偷翻英文名時被守門攔截保留原文
  {
    const handlers = new Map()
    let curText = properSample
    let curVer = 'v1'
    let llmCalls = 0
    const dispose1 = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          llmCalls += 1
          return { config: {}, async *stream() {} }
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
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return { enabled: true, tier2: true, mode: 'standard', script: 'simp', englishPolicy: 'preserve_proper' }
        },
        async getCard() {
          return { name: 'Harlequin & Pierrot', description: 'Harlequin and Pierrot.' }
        },
        async getTurnState() { return { turn: 1 } },
        async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
      },
    })
    const rpt1 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-en-1', turn: 1 })
    assert.equal(llmCalls, 0)
    assert.equal(rpt1.tier2.ran, false)
    assert.equal(rpt1.tier2.segments, 0)
    assert.equal(curText, properSample)
    dispose1()
  }

  {
    const handlers = new Map()
    const origLine = '这不是他的错，而是 Harlequin 自己挑的路，一旁的 Pierrot 站在门口没有动。'
    let curText = origLine
    let curVer = 'v1'
    const seenSystems = []
    const dispose2 = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream(req) {
              seenSystems.push(req.system || '')
              yield {
                type: 'text-delta',
                text: '这是哈乐昆自己挑的路，一旁的皮埃罗站在门口没有动。',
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
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return { enabled: true, tier2: true, tier2BatchMode: 'single', mode: 'standard', script: 'simp', englishPolicy: 'preserve_proper' }
        },
        async getCard() {
          return { name: 'Harlequin & Pierrot', description: 'Harlequin and Pierrot.' }
        },
        async getTurnState() { return { turn: 1 } },
        async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
      },
    })
    const rpt2 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-en-2', turn: 1 })
    assert.ok(seenSystems.some(s => s.includes('Harlequin') && s.includes('Pierrot')))
    assert.ok(rpt2.tier2.guardRejected >= 1)
    assert.equal(curText, origLine)
    assert.ok(curText.includes('Harlequin') && curText.includes('Pierrot'))
    dispose2()
  }
})

test('v1.44.0 全書高頻角色排行與多角色語言基因擴容（優先常駐主角、排除龍套）', async () => {
  const {
    rankFrequentDialogueCharacters,
    formatFrequentCharactersForPrompt,
    parseCharacterVoices,
    serializeCharacterVoices,
    formatVoiceInjectionBlock,
    normalizeSettings,
  } = __test

  // 1. 構造多章節長篇語料（>6000 字）：12 位常駐角色（含 林清遠/清遠 簡稱合併 + Arthur/Elena）+ 4 位單段龍套 + 非人名陷阱
  const recurringNames = [
    '林清遠', '沈無塵', '蘇禾', '顧長安', '許昭', '周敘',
    '陸鳴', '唐知微', '葉青舟', '謝懷安', 'Arthur', 'Elena',
  ]
  const chapters = []
  for (let ch = 1; ch <= 8; ch++) {
    const lines = [`第${ch}章 長夜議事`]
    for (let r = 0; r < recurringNames.length; r++) {
      const nm = recurringNames[r]
      // 讓前幾位登場與對白更密集，並在第 2/4/6 章加入「清遠」簡稱測試歸併
      const repeats = r < 4 ? 3 : 2
      for (let k = 0; k < repeats; k++) {
        lines.push(`${nm}說道：「第${ch}章關於此事還需從長計議，各自穩住陣腳便是。」`)
      }
      if (nm === '林清遠' && ch % 2 === 0) {
        lines.push('清遠低聲道：「兄長，此事我自有分寸。」')
      }
    }
    // 插入非人名對白陷阱
    lines.push('眾人說道：「確實如此，我們聽候調遣。」')
    lines.push('少年笑道：「前輩說笑了，晚輩怎敢造次。」')
    lines.push('忽然開口：「外頭風聲緊，大家先撤。」')
    lines.push('冷笑道：「這點小伎倆也敢拿出來現眼。」')
    // 僅在第 1 章客串一次的龍套角色
    if (ch === 1) {
      lines.push('客串甲說道：「見過各位。」')
      lines.push('客串乙問道：「請問往哪邊走？」')
      lines.push('客串丙答道：「往前拐彎便是。」')
      lines.push('客串丁笑道：「多謝指路。」')
    }
    chapters.push(lines.join('\n'))
  }
  const novelText = chapters.join('\n\n')
  assert.ok(novelText.length >= 6000)

  const ranked = rankFrequentDialogueCharacters(novelText, { maxCharacters: 16 })
  const rankedNames = ranked.map((r) => r.name)
  for (const nm of recurringNames) {
    assert.ok(rankedNames.includes(nm), `高頻常駐角色 ${nm} 應進入排行`)
  }
  assert.ok(!rankedNames.includes('清遠'), '2 字簡稱「清遠」應歸併進「林清遠」')
  for (const trap of ['眾人', '少年', '忽然', '冷笑']) {
    assert.ok(!rankedNames.includes(trap), `非人名陷阱「${trap}」不應入榜`)
  }
  for (const cameo of ['客串甲', '客串乙', '客串丙', '客串丁']) {
    assert.ok(!rankedNames.includes(cameo), `單章客串龍套「${cameo}」應被濾除`)
  }
  const lin = ranked.find((r) => r.name === '林清遠')
  assert.ok(lin && lin.dialogueCount >= 28 && lin.samples.length >= 1)
  const promptBlock = formatFrequentCharactersForPrompt(ranked)
  assert.ok(promptBlock.includes('【全書高頻出場角色排行與代表對白'))
  assert.ok(promptBlock.includes('林清遠'))

  // 2. parseCharacterVoices (<=20)、serializeCharacterVoices (<=16)、characterVoices maxLen (<=4000)
  const twentyLines = Array.from({ length: 22 }, (_, i) => `角色${i + 1} | 語氣=沉穩第${i + 1}式 | 口頭禪=嗯${i + 1}`).join('\n')
  const parsed20 = parseCharacterVoices(twentyLines)
  assert.equal(parsed20.length, 20)
  const ser16 = serializeCharacterVoices(parsed20, 'trad', 16)
  assert.equal(parseCharacterVoices(ser16).length, 16)

  const longVoices = Array.from({ length: 20 }, (_, i) => `長名角色${i + 1} | 語氣=${'節奏穩定'.repeat(18)} | 口頭禪=口癖${i + 1} | 絕不說=禁詞${i + 1}`).join('\n')
  assert.ok(longVoices.length > 2000 && longVoices.length < 4000)
  assert.equal(normalizeSettings({ characterVoices: longVoices }).characterVoices.length, longVoices.length)

  // 3. formatVoiceInjectionBlock 場景感知排序：本輪登場角色浮頂優先注入
  const twelveProfiles = Array.from({ length: 12 }, (_, i) => ({
    name: `角色${i + 1}`,
    tone: `風格${i + 1}`,
    tics: [`口癖${i + 1}`],
    taboo: [],
  }))
  const sceneBlock = formatVoiceInjectionBlock(twelveProfiles, {
    maxItems: 6,
    activeText: '這輪要跟角色12和角色9談判。',
  })
  const blockLines = sceneBlock.split('\n').slice(1)
  assert.equal(blockLines.length, 6)
  assert.ok(blockLines[0].includes('角色9'))
  assert.ok(blockLines[1].includes('角色12'))
  assert.ok(blockLines[2].includes('角色1'))

  // 4. 端到端 extract-style：三階段並行、注入高頻排行提示、請求最多 16 位、並依頻率重新排序回傳全部 12 位（不截斷為 6 位）
  const handlers = new Map()
  const seenSystems = []
  const seenUsers = []
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            const sys = req.system || ''
            const usr = req.messages?.[0]?.content?.[0]?.text || ''
            seenSystems.push(sys)
            seenUsers.push(usr)
            if (sys.includes('===CHARACTER_VOICES===')) {
              // 故意以「倒序」回傳 12 位角色，驗證後端會依全書高頻順序重排並完整保留 12 位
              const reversedVoices = [...recurringNames].reverse().map((nm) => `${nm} | 語氣=克制簡練 | 口頭禪=嗯`).join('\n')
              yield { type: 'text-delta', text: `===CHARACTER_VOICES===\n${reversedVoices}` }
            } else if (sys.includes('===STYLE_ANCHORS===')) {
              yield { type: 'text-delta', text: '===STYLE_ANCHORS===\nA01, A02' }
            } else {
              yield {
                type: 'text-delta',
                text: '===STYLE_CARD===\n【量化節奏基準】短句(<=15字)佔比35%，段均1.8句，破折號0.2/千字，省略號0.5/千字，括號0/千字。敘事簡練俐落。',
              }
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
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() { return { enabled: true, script: 'trad' } },
      async getCard() { return { name: '群像測試卡', description: '繁體群像。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })

  const ext = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1440-voices',
    sampleText: novelText,
  })
  assert.equal(ext.ok, true)
  assert.ok(seenSystems.some((s) => /10～16 位|16 位/.test(s)))
  assert.ok(seenUsers.some((u) => u.includes('【全書高頻出場角色排行與代表對白')))
  assert.equal(ext.characterVoicesCount, 12)
  const outVoiceNames = parseCharacterVoices(ext.characterVoicesText).map((v) => v.name)
  assert.equal(outVoiceNames.length, 12)
  // 最前 4 位高頻（林清遠/沈無塵/蘇禾/顧長安）應排在原本倒序最前面、實則頻率較低的 Elena 前面
  assert.ok(outVoiceNames.indexOf('林清遠') < outVoiceNames.indexOf('Elena'))
  assert.ok(outVoiceNames.indexOf('沈無塵') < outVoiceNames.indexOf('Elena'))
  dispose()
})

test('v1.45.0 通用原創卡純文風萃取＋脫敏寫作範例（可選跳過角色基因、防誤覆蓋）', async () => {
  const {
    splitExtractStyleSections,
    parseAnonymizedStyleAnchors,
  } = __test

  // 1. splitExtractStyleSections 支援三區塊、二區塊與任意順序
  const threeSec = [
    '===STYLE_CARD===',
    '【量化節奏基準】短句(<=15字)佔比42%，段均1.7句，破折號0/千字。敘事短促俐落。',
    '===STYLE_ANCHORS===',
    '[日常過場] 他把瓷杯擱在木几邊緣，聽見簷下雨水順著瓦片滴落。',
    '---',
    '[對白交鋒] 「這件事你沒問過我。」對方只抬了下眼，「問了你會答應？」',
    '===CHARACTER_VOICES===',
    '林清遠 | 語氣=簡短克制 | 口頭禪=算了',
  ].join('\n')
  const p3 = splitExtractStyleSections(threeSec)
  assert.ok(p3.styleRaw.includes('【量化節奏基準】'))
  assert.ok(p3.anchorRaw.includes('[日常過場]'))
  assert.ok(p3.voiceRaw.includes('林清遠'))

  const twoAnon = [
    '===STYLE_ANCHORS===',
    '範例1：他沒接話，只伸手撥開窗簾看了一眼外頭的長街。',
    '---',
    'NONE',
    '---',
    '[心理張力] 燈影晃了一下，她忽然覺得手裡的紙比剛才更沉了些。',
    '===STYLE_CARD===',
    '【量化節奏基準】短句(<=15字)佔比38%，段均1.9句。',
  ].join('\n')
  const p2a = splitExtractStyleSections(twoAnon)
  assert.ok(p2a.styleRaw.includes('短句(<=15字)佔比38%'))
  assert.ok(p2a.anchorRaw.includes('窗簾'))
  assert.equal(p2a.voiceRaw, '')

  const legacyTwo = [
    '===STYLE_CARD===',
    '【量化節奏基準】短句佔比30%。',
    '===CHARACTER_VOICES===',
    '蘇禾 | 語氣=語速較快 | 口頭禪=等等',
  ].join('\n')
  const pLeg = splitExtractStyleSections(legacyTwo)
  assert.equal(pLeg.anchorRaw, '')
  assert.ok(pLeg.voiceRaw.includes('蘇禾'))

  // 2. parseAnonymizedStyleAnchors：拆分、去前綴/NONE、補齊場景標籤與上限控制
  const parsedAnchors = parseAnonymizedStyleAnchors([
    '範例1：他把瓷杯擱在木几邊緣，聽見簷下雨水順著瓦片滴落進青石縫裡。',
    '---',
    'NONE',
    '---',
    '太短了',
    '---',
    '[對白交鋒] 「這件事你沒問過我。」對方只抬了下眼，「問了你會答應？」',
    '---',
    '2. 屋裡安靜下來，她盯著桌上那封沒拆封的信，指尖遲遲沒有落下去。',
    '---',
    '3. 他轉身走出門廊，街角風燈在暮色裡微微搖晃。',
  ].join('\n'), { maxAnchors: 3, tagScene: true })
  assert.equal(parsedAnchors.length, 3)
  assert.ok(/^\[(?:對白交鋒|動作緊張|心理張力|日常過場)\] /.test(parsedAnchors[0]))
  assert.ok(parsedAnchors[1].startsWith('[對白交鋒] 「這件事你沒問過我。」'))
  assert.ok(!parsedAnchors.some((x) => x.includes('NONE') || x.startsWith('範例1') || x.startsWith('2.')))

  // 3～5. 端到端 extract-style 三種模式驗證
  const sampleRefNovel = [
    '林清遠說道：「這場雨恐怕一時半會停不了，先把窗戶掩上。」',
    '蘇禾接話道：「我早看過天色了，外頭的風向一直沒變。」',
    '屋裡安靜了一瞬，只剩壺裡水氣輕響，誰也沒有再提方才的舊帳。',
    '林清遠笑道：「既然如此，那便等天亮再做計較，先歇著吧。」',
    '蘇禾點點頭，吹熄了案角那盞小燈，屋內頓時暗下幾分。',
  ].join('\n')

  const seenReqs = []
  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            const sys = req.system || ''
            const usr = req.messages?.[0]?.content?.[0]?.text || ''
            seenReqs.push({ sys, usr })
            if (sys.includes('===STYLE_ANCHORS===') && !sys.includes('===CHARACTER_VOICES===')) {
              yield {
                type: 'text-delta',
                text: [
                  '===STYLE_CARD===',
                  '【量化節奏基準】短句(<=15字)佔比40%，段均1.8句，破折號0/千字，省略號0/千字，括號0/千字。克制留白、以動作與對白接話推進。',
                  '===STYLE_ANCHORS===',
                  '[對白交鋒] 「雨一時半會停不了，先把窗掩上。」對方只應了一聲，順手把案邊燈芯撥暗。',
                  '---',
                  '[日常過場] 壺裡水氣輕響了一陣，兩人誰也沒有再提方才沒說完的那句話。',
                  '---',
                  '[心理張力] 燈光暗下去的瞬間，屋裡只剩窗縫漏進來的微風聲。',
                ].join('\n'),
              }
            } else if (!sys.includes('===CHARACTER_VOICES===')) {
              yield {
                type: 'text-delta',
                text: '===STYLE_CARD===\n【量化節奏基準】短句(<=15字)佔比40%，段均1.8句。克制留白、敘事簡潔。',
              }
            } else {
              yield {
                type: 'text-delta',
                text: [
                  '===STYLE_CARD===',
                  '【量化節奏基準】短句(<=15字)佔比40%，段均1.8句。克制留白、敘事簡潔。',
                  '===CHARACTER_VOICES===',
                  '林清遠 | 語氣=克制簡短 | 口頭禪=算了',
                  '蘇禾 | 語氣=俐落直爽 | 口頭禪=早看過了',
                ].join('\n'),
              }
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
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() { return { enabled: true, script: 'trad' } },
      async getCard() { return { name: '原創測試卡', description: '繁體原創故事。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })

  // (3) 僅借文風 + 脫敏範例（extractVoices: false, extractAnchors: true, anchorMode: 'anonymized'）
  const beforeAnon = seenReqs.length
  const resStyleAnon = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1450-anon',
    sampleText: sampleRefNovel,
    extractVoices: false,
    extractAnchors: true,
    anchorMode: 'anonymized',
  })
  const anonReqs = seenReqs.slice(beforeAnon)
  assert.equal(resStyleAnon.ok, true)
  assert.equal(resStyleAnon.anchorMode, 'anonymized')
  assert.equal(resStyleAnon.anchorsCount, 3)
  assert.equal(resStyleAnon.characterVoicesText, '')
  assert.equal(resStyleAnon.characterVoicesCount, 0)
  assert.ok(!resStyleAnon.anchorsText.includes('林清遠') && !resStyleAnon.anchorsText.includes('蘇禾'))
  assert.ok(anonReqs.some((r) => r.sys.includes('===STYLE_ANCHORS===')))
  assert.ok(anonReqs.some((r) => r.sys.includes('跨題材')))
  assert.ok(!anonReqs.some((r) => r.sys.includes('===CHARACTER_VOICES===')))
  assert.ok(!anonReqs.some((r) => r.usr.includes('【全書高頻出場角色排行與代表對白')))

  // (4) 純文風卡（extractVoices: false, extractAnchors: false）
  const resPureStyle = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1450-pure',
    sampleText: sampleRefNovel,
    extractVoices: false,
    extractAnchors: false,
  })
  assert.equal(resPureStyle.ok, true)
  assert.equal(resPureStyle.anchorMode, 'off')
  assert.equal(resPureStyle.anchorsText, '')
  assert.equal(resPureStyle.anchorsCount, 0)
  assert.equal(resPureStyle.characterVoicesText, '')
  assert.equal(resPureStyle.characterVoicesCount, 0)

  // (5) 向下相容：不傳新參數時預設 extractVoices=true, extractAnchors=true, anchorMode='raw'
  const beforeCompat = seenReqs.length
  const resCompat = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1450-compat',
    sampleText: sampleRefNovel,
  })
  const compatReqs = seenReqs.slice(beforeCompat)
  assert.equal(resCompat.ok, true)
  assert.equal(resCompat.anchorMode, 'raw')
  assert.equal(resCompat.extractVoices, true)
  assert.equal(resCompat.extractAnchors, true)
  assert.equal(resCompat.characterVoicesCount, 2)
  assert.ok(compatReqs.some((r) => r.sys.includes('===CHARACTER_VOICES===')))
  assert.ok(compatReqs.some((r) => r.usr.includes('【全書高頻出場角色排行與代表對白')))

  dispose()
})

test('Verbalized Sampling 置頂硬格式取樣、標籤/場景標頭過濾與遙測補全', async () => {
  const {
    buildTurnConstraintHintWithMeta,
    stripNonNarrativeBlocks,
    classifyTurnOpening,
    analyzeTurnBehavioralMetrics,
  } = __test

  // 1. Verbalized Sampling 置頂且免受 hints.slice(0, 8) 截斷，並帶入近期套路焦點
  const vsMeta = buildTurnConstraintHintWithMeta(
    ['paired_reversal', 'action_inflation', 'reduplication_cluster', 'soft_suspense_escalation', 'ledger_metaphor', 'vague_mystique_shell', 'dialogue_ai_tone', 'isomorphic_rhythm'],
    'aggressive',
    {
      styleCardText: '短句推進，直給反應。',
      sampleAnchors: ['範例一：門開了，風灌進屋裡。'.repeat(4)],
      cooldownWords: ['挑眉', '垂眼'],
      structuralFlags: ['dialogue_sandwich', 'telegraph_short_paras', 'tidy_ending', 'flat_pacing'],
      openingMonotony: 'weather_time',
      utteranceGateActive: true,
      verbalizedSampling: true,
      behaviorHints: ['行為提示 A'],
    }
  )
  assert.equal(vsMeta.verbalizedSamplingInjected, true)
  const vsPos = vsMeta.text.indexOf('【動筆前強制步驟｜Verbalized Sampling')
  const cardPos = vsMeta.text.indexOf('【正面文風參考（Style Card）】')
  const anchorPos = vsMeta.text.indexOf('【寫作範例輪轉')
  const hintPos = vsMeta.text.indexOf('【敘事文體微調提醒（AutoProof）】')
  assert.ok(cardPos === 0)
  assert.ok(anchorPos > cardPos)
  assert.ok(vsPos > anchorPos)
  assert.ok(hintPos > vsPos)
  assert.ok(vsMeta.stablePrefixChars > 0)
  assert.ok(vsMeta.dynamicDeltaChars > 0)
  assert.ok(vsMeta.text.includes('p≈0.7'))
  assert.ok(vsMeta.text.includes('p≈0.2'))
  assert.ok(vsMeta.text.includes('景物／時間套路起手'))
  assert.ok(vsMeta.text.includes('「台詞＋動作＋台詞」三明治模板'))

  // 2. 中等預算先裁寫作範例與部分習慣提醒時，VS 仍存活；極端小預算時為保 Style Card 可正常裁減並標記
  const midBudget = buildTurnConstraintHintWithMeta(['dialogue_ai_tone', 'ledger_metaphor'], 'aggressive', {
    styleCardText: '人物多用短句與具體動作推進。',
    sampleAnchors: ['寫作範例：'.repeat(40), '第二組範例：'.repeat(40)],
    structuralFlags: ['dialogue_sandwich', 'telegraph_short_paras', 'tidy_ending'],
    verbalizedSampling: true,
    maxTotalChars: 340,
  })
  assert.equal(midBudget.verbalizedSamplingInjected, true)
  assert.ok(midBudget.droppedParts.includes('寫作範例'))

  const tinyBudget = buildTurnConstraintHintWithMeta([], 'standard', {
    styleCardText: '核心文風基準：'.repeat(12),
    verbalizedSampling: true,
    maxTotalChars: 220,
  })
  assert.equal(tinyBudget.verbalizedSamplingInjected, false)
  assert.ok(tinyBudget.droppedParts.includes('Verbalized Sampling'))
  assert.ok(tinyBudget.text.includes('【正面文風參考（Style Card）】'))

  // 3. stripNonNarrativeBlocks / classifyTurnOpening / analyzeTurnBehavioralMetrics 跳過思考規劃標籤與地點標頭
  const dialogueWrapped = [
    '<custom_think>',
    'NPC名稱:甲角色(冷靜+敏銳)',
    '</custom_think>',
    '',
    '<custom_planning~>',
    '- 回顧當前情況：夜晚，客棧內',
    '</custom_planning~>',
    '',
    '<story_continuation>',
    '城南客棧·二樓',
    '',
    '「這杯茶你喝不喝？」她把杯子往前一推。',
    '</story_continuation>',
  ].join('\n')
  assert.ok(!stripNonNarrativeBlocks(dialogueWrapped).includes('甲角色(冷靜+敏銳)'))
  assert.equal(classifyTurnOpening(dialogueWrapped), 'dialogue')
  const dlgMetrics = analyzeTurnBehavioralMetrics(dialogueWrapped)
  assert.equal(dlgMetrics.openingKind, 'dialogue')
  assert.equal(dlgMetrics.frontLoadChars, 0)

  const weatherWrapped = '<custom_think>\nNPC名稱:乙角色\n</custom_think>\n\n北山·石亭\n\n夜色壓得很低，窗外飄著細雨。'
  assert.equal(classifyTurnOpening(weatherWrapped), 'weather_time')

  const microWrapped = '<custom_think>\nNPC名稱:丙角色\n</custom_think>\n\nS1 城北小院·廊下·子時\n\n她微微垂下眼簾，手指輕敲桌面。'
  assert.equal(classifyTurnOpening(microWrapped), 'character_micro')

  // 4. turnSection -> settledHandler -> report 端到端遙測與開場分類驗證
  let turnSectionProvider = null
  let settledHandler = null
  const handlers = new Map()
  let curText = dialogueWrapped
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(def) { turnSectionProvider = def },
      onTurnSettled(fn) { settledHandler = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          verbalizedSampling: true,
          styleCardEnabled: true,
          styleCardText: '白描短句為主。',
        }
      },
      async getCard() { return { id: 'card-vs-telemetry', name: 'VS遙測測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
    },
  })

  const injected = await turnSectionProvider.text({ gameId: 'g-vs-tel' })
  assert.ok(injected.includes('【動筆前強制步驟｜Verbalized Sampling'))
  assert.ok(injected.indexOf('【正面文風參考（Style Card）】') < injected.indexOf('【動筆前強制步驟｜Verbalized Sampling'))
  await settledHandler({ gameId: 'g-vs-tel', turn: 1, textVersion: 'v1', text: curText })
  const rpt = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-vs-tel', turn: 1 })
  assert.equal(rpt.features.verbalizedSampling, true)
  assert.equal(rpt.features.verbalizedSamplingGenInjected, true)
  assert.equal(rpt.features.turnSectionChars, injected.length)
  assert.equal(rpt.features.turnSectionTruncated, false)
  assert.equal(rpt.features.openingKind, 'dialogue')
  dispose()
})

test('v1.46.0 多輪文風恆溫器（P0 EWMA 漂移／自照鏡閉環／結尾單調與爆發冷卻＋P1 反漂移範例與黃金段落自舉＋P2 連勝免審與雙層快取佈局）', async () => {
  const {
    parseStyleCardTargets,
    extractTurnStylometry,
    computeStyleDriftVector,
    classifyTurnEnding,
    deriveBehavioralAdaptation,
    extractTurnBurstPhrases,
    computeCrossTurnBurstCooldown,
    extractHabitMirrorSnippets,
    evaluateInterventionEfficacy,
    rotateSampleAnchors,
    harvestGoldenAnchor,
    shouldBypassTier2ByCleanStreak,
    prunePluginDataToBudget,
  } = __test

  // 1. P0-1: parseStyleCardTargets + extractTurnStylometry + computeStyleDriftVector (Style Card & Session Anchor)
  const cardTargets = parseStyleCardTargets('【量化節奏基準】短句(<=15字)佔比55%｜段均1.8句(45字)｜對話行佔比60%｜破折號0.2/千字｜省略號1.5/千字')
  assert.equal(cardTargets.hasCardTarget, true)
  assert.equal(cardTargets.shortSentRatio, 55)
  assert.equal(cardTargets.avgParaLen, 45)
  assert.equal(cardTargets.dialogueRatio, 60)
  assert.equal(cardTargets.dashPer1k, 0.2)

  const longProseBody = [
    '他在長街盡頭慢慢停下腳步的時候，心裡反覆把這幾天發生的所有細枝末節又重新梳理了一遍。',
    '路旁茶攤的竹簾在晚風裡輕輕晃動著，幾名過路客低聲交談著今年城裡的糧價與天氣變化，誰也沒注意角落的動靜。',
    '他把手按在袖口內側的木牌上，仔細思量著待會兒進門之後究竟該先試探哪一個口風才不會打草驚蛇。',
  ].join('\n')
  const stylo = extractTurnStylometry(longProseBody)
  assert.ok(stylo.totalChars > 100)
  assert.equal(stylo.dialogueRatio, 0)
  assert.ok(stylo.shortSentRatio < 20)

  const driftedRes = computeStyleDriftVector([
    { turn: 1, stylo: { totalChars: 200, shortSentRatio: 22, avgParaLen: 90, dialogueRatio: 15, dashPer1k: 0.2, ellipsisPer1k: 0.5, sentLenStdDev: 9 } },
    { turn: 2, stylo: { totalChars: 220, shortSentRatio: 15, avgParaLen: 105, dialogueRatio: 10, dashPer1k: 0.3, ellipsisPer1k: 0.5, sentLenStdDev: 8 } },
    { turn: 3, stylo: { totalChars: 210, shortSentRatio: 12, avgParaLen: 110, dialogueRatio: 8, dashPer1k: 0.2, ellipsisPer1k: 0.4, sentLenStdDev: 8 } },
  ], { styleCardText: '短句(<=15字)佔比55%｜段均2.0句(45字)｜對話行佔比60%' })
  assert.equal(driftedRes.active, true)
  assert.equal(driftedRes.source, 'style_card')
  assert.equal(driftedRes.isGreen, false)
  assert.ok(driftedRes.drifts.some((d) => d.direction === 'dialogue_too_low'))
  assert.ok(driftedRes.drifts.some((d) => d.direction === 'too_long_sentences'))
  assert.ok(driftedRes.hints.length >= 1 && driftedRes.hints.length <= 2)

  // Session Anchor fallback (無 Style Card 時以會話早期潔淨輪次為原點)
  const sessionDrift = computeStyleDriftVector([
    { turn: 1, concentration: 0.08, stylo: { totalChars: 200, shortSentRatio: 60, avgParaLen: 38, dialogueRatio: 60, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 10 } },
    { turn: 2, concentration: 0.09, stylo: { totalChars: 210, shortSentRatio: 58, avgParaLen: 40, dialogueRatio: 58, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 9 } },
    { turn: 3, concentration: 0.20, stylo: { totalChars: 240, shortSentRatio: 20, avgParaLen: 95, dialogueRatio: 12, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 9 } },
    { turn: 4, concentration: 0.22, stylo: { totalChars: 250, shortSentRatio: 15, avgParaLen: 100, dialogueRatio: 10, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 9 } },
  ])
  assert.equal(sessionDrift.source, 'session_anchor')
  assert.equal(sessionDrift.isGreen, false)

  // 2. P0-2: 自照鏡切片與閉環升降級（已改善則收斂撤除；連 2 輪未改則升級進 VS）
  const mirrorSample = '「你真覺得能算清？」他語氣很平，手卻攥緊了茶盞，「那我就等著看。」\n這不是意外，而是早就排好的局。'
  const snips = extractHabitMirrorSnippets(mirrorSample, {
    structuralFlags: ['dialogue_sandwich'],
    keys: ['paired_reversal'],
  })
  assert.ok(snips.dialogue_sandwich)
  assert.ok(snips.paired_reversal)

  const efficacy = evaluateInterventionEfficacy([
    {
      turn: 4,
      keys: ['paired_reversal'],
      structuralFlags: ['dialogue_sandwich'],
      injectedHabits: ['dialogue_sandwich', 'paired_reversal'],
      mirrorSnippets: { dialogue_sandwich: '他語氣很平，手卻攥緊了茶盞' },
    },
    {
      turn: 5,
      keys: [],
      structuralFlags: ['dialogue_sandwich'],
      injectedHabits: ['dialogue_sandwich', 'paired_reversal'],
      mirrorSnippets: { dialogue_sandwich: '她聲音很輕，指節卻泛白' },
    },
  ])
  assert.ok(efficacy.resolvedHabits.includes('paired_reversal'))
  assert.ok(efficacy.escalatedHabits.includes('dialogue_sandwich'))
  assert.ok(efficacy.vsMirrorNotes.some((n) => n.includes('連 2 輪未改') && n.includes('指節卻泛白')))

  // 3. P0-3: 結尾單調分類與跨輪爆發短語冷卻
  assert.equal(classifyTurnEnding('門外忽然傳來一聲輕響……'), 'ellipsis_hang')
  assert.equal(classifyTurnEnding('這件事，你當真以為就這麼算了？'), 'rhetorical_question')
  const endAdapt = deriveBehavioralAdaptation([
    { behavior: { openingKind: 'dialogue', endingKind: 'ellipsis_hang', dashPer1k: 0.5, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 6, embodiedHits: 0 } },
    { behavior: { openingKind: 'action', endingKind: 'ellipsis_hang', dashPer1k: 0.5, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 6, embodiedHits: 0 } },
    { behavior: { openingKind: 'other', endingKind: 'ellipsis_hang', dashPer1k: 0.5, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 6, embodiedHits: 0 } },
  ])
  assert.equal(endAdapt.endingMonotony, 'ellipsis_hang')
  assert.ok(endAdapt.hints.some((h) => h.includes('省略號懸停')))

  const bp1 = extractTurnBurstPhrases('窗邊掛著銅鈴，風一吹就響，蒼穹隊員走過走廊。', { excludeTerms: ['蒼穹'] })
  const bp2 = extractTurnBurstPhrases('夜深後窗邊掛著銅鈴又輕輕晃了一下，蒼穹眾人沒回頭。', { excludeTerms: ['蒼穹'] })
  const bp3 = extractTurnBurstPhrases('天快亮時，窗邊掛著銅鈴再度作響。', { excludeTerms: ['蒼穹'] })
  const burstCd = computeCrossTurnBurstCooldown([
    { turn: 1, burstPhrases: bp1 },
    { turn: 2, burstPhrases: bp2 },
    { turn: 3, burstPhrases: bp3 },
  ], { excludeTerms: ['蒼穹'], minTurns: 3 })
  assert.ok(burstCd.some((w) => w.includes('銅鈴') || w.includes('窗邊')))
  assert.ok(!burstCd.includes('蒼穹'))

  // 4. P1-4: 反漂移範例選段（dialogue_too_low 優先挑出高對白片段）
  const anchorsPool = [
    '[日常過場] 午後陽光斜斜穿過窗櫺，在青石磚地上切出幾條明暗交錯的細線，巷口賣茶的攤子早早收了起來，整條街靜悄悄的。',
    '[對白交鋒] 「鑰匙呢？」「丟井裡了。」「你真捨得？」「不扔留著過年嗎？」他把袖子往上一挽，轉身就走。',
    '[日常過場] 院牆上的爬山虎被連日陰雨澆得發亮，屋簷水滴在石階上砸出一個個淺淺的小水坑，半天不見散去。',
    '[對白交鋒] 「別回頭。」「後面有人？」「兩個，都帶著傢伙。」「那往東巷鑽。」她壓低聲音，反手推開後門。',
  ].join('\n---\n')
  const driftPicked = rotateSampleAnchors(anchorsPool, {
    offset: 0,
    limit: 2,
    driftVector: { drifts: [{ direction: 'dialogue_too_low' }] },
  })
  assert.equal(driftPicked.driftAligned, true)
  assert.equal(driftPicked.driftAlignedReason, 'dialogue_too_low')
  assert.ok(driftPicked.selected.every((s) => s.includes('[對白交鋒]')))

  // 5. P1-5 & P2-6 & P2-7: 黃金段落自舉、預算優先淘汰 goldenAnchorsByGame 與多輪潔淨連勝 Tier 2 省流
  const cleanNarrative = [
    '「帳本我放在二樓暗格裡，木匣子上面還壓了兩冊舊賬簿。」甲角色把茶盞往前推了半寸，指腹在杯沿磕了一下，「鑰匙只有一把，你自己上樓去拿。」',
    '乙角色沒接茶，只抬眼掃過樓梯口與長廊盡頭的陰影，確定四下沒人跟上來，這才輕輕點頭應了一聲。',
  ].join('\n')
  const gold = harvestGoldenAnchor(cleanNarrative, { concentration: 0.06, targetSegments: 1, hasP0: false, reverted: false, turn: 3 })
  assert.ok(gold && gold.text.length >= 90)

  const prunedGolden = prunePluginDataToBudget({
    styleHistory: { g1: [{ turn: 1, keys: [] }] },
    settingsByCard: { 'id:c1': { styleCardText: '保留此文風卡' } },
    goldenAnchorsByGame: {
      'cold-g': [{ turn: 1, text: 'A'.repeat(400) }, { turn: 2, text: 'B'.repeat(400) }],
      'active-g': [{ turn: 3, text: 'C'.repeat(120) }],
    },
  }, 500, { activeGameId: 'active-g' })
  assert.equal(prunedGolden.data.settingsByCard['id:c1'].styleCardText, '保留此文風卡')
  assert.ok(!prunedGolden.data.goldenAnchorsByGame?.['cold-g'])

  // P2-6 clean streak bypass 單元與端到端驗證
  const greenDrift = { active: true, isGreen: true, source: 'style_card', drifts: [] }
  assert.equal(shouldBypassTier2ByCleanStreak({
    history: [{ concentration: 0.08 }, { concentration: 0.09 }, { concentration: 0.07 }],
    driftRes: greenDrift,
    concentration: 0.08,
    hasP0: false,
    locatedSpanCount: 0,
    scriptViolation: false,
    mode: 'standard',
    force: false,
  }).bypass, true)
  assert.equal(shouldBypassTier2ByCleanStreak({
    history: [{ concentration: 0.08 }, { concentration: 0.09 }],
    driftRes: greenDrift,
    concentration: 0.08,
    hasP0: false,
    locatedSpanCount: 0,
    scriptViolation: false,
    mode: 'standard',
    force: true,
  }).bypass, false)

  // 端到端驗證：無 user sampleAnchorsText 時，自動採收黃金段落並在下一輪 turnSection 注入；且潔淨連勝跳過 Tier 2
  let llmCallCount = 0
  let turnSec = null
  let settledFn = null
  const handlers = new Map()
  const store = {
    styleHistory: {
      'g-thermo': [
        {
          turn: 1,
          keys: [],
          concentration: 0.07,
          structuralFlags: [],
          stylo: { totalChars: 240, shortSentRatio: 50, avgParaLen: 45, dialogueRatio: 55, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 9 },
        },
        {
          turn: 2,
          keys: [],
          concentration: 0.08,
          structuralFlags: [],
          stylo: { totalChars: 250, shortSentRatio: 52, avgParaLen: 44, dialogueRatio: 56, dashPer1k: 0.2, ellipsisPer1k: 1, sentLenStdDev: 9 },
        },
      ],
    },
    settingsByGame: {},
    settingsByCard: {},
  }
  const cleanMixedTurn = [
    '「茶涼了就別喝，我讓夥計另外沏一壺熱茶上來，免得夜裡著涼。」甲角色起身推開半扇木窗，城南客棧外頭的晚風一下子湧進屋裡。',
    '乙角色看著桌上那把銅鑰匙，他把白瓷杯端起來又放下，隨即轉身往木樓梯口走去。',
  ].join('\n')
  const softHedgeTurn = [
    '「茶涼了就別喝，我讓夥計另外沏一壺熱茶上來，免得夜裡著涼。」甲角色起身推開半扇木窗。',
    '乙角色看著桌上那把銅鑰匙，心裡微微一動，眉頭也微微一皺，指尖微微發涼，卻還是伸手微微推開半扇木窗。',
  ].join('\n')
  let activeTurn = 3
  let activeRawText = softHedgeTurn
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() { llmCallCount += 1; return { text: '' } },
    },
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(def) { turnSec = def },
      onTurnSettled(fn) { settledFn = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-fast' } },
      async readPluginData() { return store },
      async savePluginData({ data }) { Object.assign(store, data) },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: 'standard',
          styleCardEnabled: true,
          styleCardText: '短句(<=15字)佔比50%｜段均1.8句(45字)｜對話行佔比55%',
          sampleAnchorsEnabled: true,
          sampleAnchorsText: '',
        }
      },
      async getCard() { return { id: 'card-thermo', name: '恆溫測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: activeTurn } },
      async getTurn() { return { turn: activeTurn, textVersion: 'v1', rawText: activeRawText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { return { textVersion: 'v2', text } },
    },
  })

  await turnSec.text({ gameId: 'g-thermo' })
  await settledFn({ gameId: 'g-thermo', turn: 3, textVersion: 'v1', text: softHedgeTurn })
  const rpt3 = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-thermo', turn: 3 })
  assert.equal(llmCallCount, 0)
  assert.equal(rpt3.tier2.ran, false)
  assert.equal(rpt3.tier2.cleanStreakBypassed, true)
  assert.equal(rpt3.tier2.skipReason, 'clean-streak-bypass')

  activeTurn = 4
  activeRawText = cleanMixedTurn
  await settledFn({ gameId: 'g-thermo', turn: 4, textVersion: 'v1', text: cleanMixedTurn })
  const rpt4 = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-thermo', turn: 4 })
  assert.equal(llmCallCount, 0)
  assert.ok(rpt4.features.goldenAnchorsCount >= 1)

  const nextPrompt = await turnSec.text({ gameId: 'g-thermo' })
  assert.ok(nextPrompt.includes('【寫作範例輪轉'))
  assert.ok(nextPrompt.includes('銅鑰匙') || nextPrompt.includes('茶涼了就別喝'))
  dispose()
})

test('v1.46.1 防思考／校對說明洩漏、破損工具／規劃標籤清理與自照鏡引號邊界修復', () => {
  const {
    cleanModelText,
    validateTier2Rewrite,
    detectTier2MetaLeak,
    scanAndCleanMetaLeakage,
    extractHabitMirrorSnippets,
    buildVerbalizedSamplingBlock,
    splitSegments,
    reassemble,
  } = __test

  // 1. cleanModelText：剝離括號校對評語＋——改後：、<think> 區塊與尾部修改說明
  const dirtyTier2 = '（命中成立的句子已順，去掉了少許彙報式對仗，其餘保留。）——改後：\n「城南客棧已打點妥當。」'
  assert.equal(cleanModelText(dirtyTier2), '「城南客棧已打點妥當。」')

  const thinkTier2 = '<think>先分析這段的節奏</think>\n甲角色把茶盞放回桌面。'
  assert.equal(cleanModelText(thinkTier2), '甲角色把茶盞放回桌面。')

  const trailingNoteTier2 = '甲角色推開木窗，望向街角。\n（修改說明：刪去冗詞）'
  assert.equal(cleanModelText(trailingNoteTier2), '甲角色推開木窗，望向街角。')

  // 2. validateTier2Rewrite & detectTier2MetaLeak：即使 guardLevel='off' 也拒收校對元說明或思考標籤洩漏
  const origLine = '甲角色把茶杯推到桌角，起身往城南客棧門外走去。'
  const badMetaNext = '（已修正對仗，其餘保留）——改後：\n甲角色把茶杯推到桌角，起身往門外走去。'
  assert.equal(detectTier2MetaLeak(origLine, badMetaNext), true)
  const metaReject = validateTier2Rewrite(origLine, badMetaNext, 'off')
  assert.equal(metaReject.ok, false)
  assert.equal(metaReject.reason, 'tier2-meta-leak')

  const thinkReject = validateTier2Rewrite(origLine, '<think>檢查對仗</think>\n甲角色把茶杯推到桌角，起身往門外走去。', 'strict')
  assert.equal(thinkReject.ok, false)
  assert.equal(thinkReject.reason, 'tier2-meta-leak')

  assert.equal(validateTier2Rewrite(origLine, '甲角色將茶杯擱到桌角，隨即推門步入暮色。', 'strict').ok, true)

  // 3. scanAndCleanMetaLeakage：清理破損工具關閉鏈、<think>、<acg_planning_done>、孤立 <story_continuation> 與誤洩漏 VS 行，並保持合法標籤與 HTML 保護完整
  const leakedDoc = [
    '<role_think>',
    'NPC名稱:甲角色(冷靜+果斷)',
    '</role_think>',
    '<think>這是內部思考草稿，不應進正文</think>',
    '<story_continuation>',
    '【動筆前強制步驟｜Verbalized Sampling（僅限內部推理或工具思考欄位，嚴禁輸出至正文或自創 XML 標籤）】',
    '1) 直覺套路（p≈0.7，捨棄）：先寫人物皺眉停頓。',
    '2) 改採方案（p≈0.2，採用）：直接推門而入接上對話。',
    '甲角色伸手推開木門，桌上茶盞微晃。',
    '</aar_value></arg></invoke><status></status><message></message></tool_result>',
    '<acg_planning_done></acg_planning_done>',
    '<MemoryEdit>',
    '追加 客棧會面記錄',
    '</MemoryEdit>',
  ].join('\n')
  const cleanedDoc = scanAndCleanMetaLeakage(leakedDoc, { clean: true })
  assert.ok(!cleanedDoc.text.includes('這是內部思考草稿'))
  assert.ok(!cleanedDoc.text.includes('<story_continuation>'))
  assert.ok(!cleanedDoc.text.includes('Verbalized Sampling'))
  assert.ok(!cleanedDoc.text.includes('</aar_value>'))
  assert.ok(!cleanedDoc.text.includes('<acg_planning_done>'))
  assert.ok(cleanedDoc.text.includes('<role_think>'))
  assert.ok(cleanedDoc.text.includes('NPC名稱:甲角色(冷靜+果斷)'))
  assert.ok(cleanedDoc.text.includes('甲角色伸手推開木門，桌上茶盞微晃。'))
  assert.ok(cleanedDoc.text.includes('<MemoryEdit>'))
  assert.ok(cleanedDoc.toolTraceRemovedCount >= 4)

  const segsCheck = splitSegments(cleanedDoc.text)
  assert.ok(reassemble(segsCheck).includes('甲角色伸手推開木門，桌上茶盞微晃。'))

  // 4. extractHabitMirrorSnippets：三明治片段不出現「」開頭或「結尾」的半截引號，短歸因標籤（<=4字）略過
  const swText = '「這茶涼了。」甲角色盯著桌上那隻白瓷碗，頭也不抬，「你先下去吧。」'
  const swSnips = extractHabitMirrorSnippets(swText, { structuralFlags: ['dialogue_sandwich'] })
  assert.ok(swSnips.dialogue_sandwich.startsWith('「…」'))
  assert.ok(!swSnips.dialogue_sandwich.startsWith('」'))
  assert.ok(!swSnips.dialogue_sandwich.endsWith('「'))

  const bareAttrib = '「這茶涼了。」甲道，「你先下去。」'
  const bareSnips = extractHabitMirrorSnippets(bareAttrib, { structuralFlags: ['dialogue_sandwich'] })
  assert.equal(bareSnips.dialogue_sandwich, undefined)

  // 5. buildVerbalizedSamplingBlock：收緊措辭
  const vsText = buildVerbalizedSamplingBlock({ structuralFlags: ['dialogue_sandwich'] })
  assert.ok(vsText.includes('【動筆前強制步驟｜Verbalized Sampling'))
  assert.ok(vsText.includes('嚴禁輸出至正文或自創 XML 標籤'))
})

function buildTestZip(files) {
  const localChunks = []
  const centralChunks = []
  let offset = 0

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8')
    const rawBuf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(String(file.data || ''), 'utf8')
    const method = file.method === 8 ? 8 : 0
    const compBuf = method === 8 ? deflateRawSync(rawBuf) : rawBuf

    const lf = Buffer.alloc(30 + nameBuf.length)
    lf.writeUInt32LE(0x04034b50, 0)
    lf.writeUInt16LE(20, 4)
    lf.writeUInt16LE(0x0800, 6)
    lf.writeUInt16LE(method, 8)
    lf.writeUInt16LE(0, 10)
    lf.writeUInt16LE(0, 12)
    lf.writeUInt32LE(0, 14)
    lf.writeUInt32LE(compBuf.length, 18)
    lf.writeUInt32LE(rawBuf.length, 22)
    lf.writeUInt16LE(nameBuf.length, 26)
    lf.writeUInt16LE(0, 28)
    nameBuf.copy(lf, 30)
    localChunks.push(lf, compBuf)

    const cd = Buffer.alloc(46 + nameBuf.length)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x0800, 8)
    cd.writeUInt16LE(method, 10)
    cd.writeUInt16LE(0, 12)
    cd.writeUInt16LE(0, 14)
    cd.writeUInt32LE(0, 16)
    cd.writeUInt32LE(compBuf.length, 20)
    cd.writeUInt32LE(rawBuf.length, 24)
    cd.writeUInt16LE(nameBuf.length, 28)
    cd.writeUInt16LE(0, 30)
    cd.writeUInt16LE(0, 32)
    cd.writeUInt16LE(0, 34)
    cd.writeUInt16LE(0, 36)
    cd.writeUInt32LE(0, 38)
    cd.writeUInt32LE(offset, 42)
    nameBuf.copy(cd, 46)
    centralChunks.push(cd)

    offset += lf.length + compBuf.length
  }

  const centralBuf = Buffer.concat(centralChunks)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(files.length, 8)
  eocd.writeUInt16LE(files.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  const full = Buffer.concat([...localChunks, centralBuf, eocd])
  return full.buffer.slice(full.byteOffset, full.byteOffset + full.byteLength)
}

function loadClientModuleForTest() {
  const clientPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
  const source = fs.readFileSync(clientPath, 'utf8')
  let loaded = null
  const mockReact = {
    createElement: () => null,
    Fragment: 'Fragment',
    useState: (v) => [v, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
  }
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(spec) {
          loaded = spec
        },
      },
    },
    DecompressionStream: globalThis.DecompressionStream,
    TextDecoder: globalThis.TextDecoder,
    TextEncoder: globalThis.TextEncoder,
    URL: globalThis.URL,
    Blob: globalThis.Blob,
    Map,
    Set,
    Uint8Array,
    DataView,
    ArrayBuffer,
    Error,
    Promise,
    console,
    setTimeout,
    clearTimeout,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(loaded && typeof loaded.factory === 'function', 'client.js 應註冊 __ModuleLoader__ factory')
  const plugin = loaded.factory((id) => (id === 'react' ? mockReact : null))
  return { source, plugin, testApi: plugin.__test }
}

test('v1.47.0 瀏覽器端零依賴 EPUB 解析：OPF 閱讀順序、注音與標籤清理、字體混淆豁免、DRM 攔截與 Fallback 排序', async () => {
  const { source, testApi } = loadClientModuleForTest()
  assert.ok(testApi && typeof testApi.decodeEpubBuffer === 'function')

  // 1. 標準 EPUB 2/3（驗證 spine 順序 ch02 -> ch01、跳過 nav/cover/插圖、清理 rt/rp/script/style、合併折行、解碼實體並接回採樣）
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>夜行劍客錄</dc:title>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch1" href="text/ch01.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="text/ch02.xhtml" media-type="application/xhtml+xml"/>
    <item id="img1" href="images/cover.jpg" media-type="image/jpeg"/>
  </manifest>
  <spine>
    <itemref idref="cover"/>
    <itemref idref="nav"/>
    <itemref idref="ch2"/>
    <itemref idref="ch1"/>
  </spine>
</package>`

  const ch2Xhtml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>卷首</title><style>.hide{display:none}</style><script>console.log("should skip")</script></head>
<body>
  <p>\u3000\u3000那名<ruby>劍客<rp>(</rp><rt>けんかく</rt><rp>)</rp></ruby>推開木門，
  看見燈火在風裡搖晃&mdash;&mdash;夜色正濃&hellip;</p>
  <p>&#x300C;你終於來了。&#x300D;</p>
</body>
</html>`

  const ch1Xhtml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
<body>
  <p>林夜把長刀按在桌邊，抬眼掃過對面。</p>
  <p>「風聲不對。」林夜說，「這條街今晚沒有巡夜人。」</p>
  <p>「那正好省事。」沈青把茶盞往旁一撥，「走吧，趁霧還沒散。」</p>
  <p>「你確定他會在橋頭等我們？」林夜問。</p>
  <p>「他從不爽約。」沈青起身推窗。</p>
</body>
</html>`

  const standardEpub = buildTestZip([
    { name: 'mimetype', method: 0, data: 'application/epub+zip' },
    { name: 'META-INF/container.xml', method: 8, data: containerXml },
    { name: 'OEBPS/content.opf', method: 8, data: contentOpf },
    { name: 'OEBPS/nav.xhtml', method: 8, data: '<html><body><nav><p>目錄導覽</p></nav></body></html>' },
    { name: 'OEBPS/text/cover.xhtml', method: 8, data: '<html><body><p>封面頁</p></body></html>' },
    { name: 'OEBPS/text/ch02.xhtml', method: 8, data: ch2Xhtml },
    { name: 'OEBPS/text/ch01.xhtml', method: 0, data: ch1Xhtml },
    { name: 'OEBPS/images/cover.jpg', method: 0, data: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]) },
  ])

  const parsed = await testApi.decodeEpubBuffer(standardEpub)
  assert.equal(parsed.title, '夜行劍客錄')
  assert.equal(parsed.chapterCount, 2)
  assert.ok(!parsed.text.includes('目錄導覽'), '應跳過 EPUB 3 nav 文件')
  assert.ok(!parsed.text.includes('封面頁'), '應跳過 boilerplate cover 頁')
  assert.ok(!parsed.text.includes('けんかく'), '應過濾 <rt> 注音')
  assert.ok(!parsed.text.includes('should skip'), '應過濾 <script>')
  assert.ok(!parsed.text.includes('display:none'), '應過濾 <style>')
  assert.ok(parsed.text.includes('那名劍客推開木門，看見燈火在風裡搖晃——夜色正濃…'), 'Pretty-print 折行與實體應正確還原為單行')
  assert.ok(parsed.text.includes('「你終於來了。」'))
  assert.ok(parsed.text.indexOf('那名劍客') < parsed.text.indexOf('林夜把長刀'), '應依 OPF spine 順序而非檔名字母順序')

  const sampled = testApi.sampleNovelInBrowser(parsed.text, { skipCharacterRanking: false })
  assert.ok(sampled.totalChars >= 60)
  assert.ok(sampled.statsSummary.includes('【客觀語言指紋'))
  assert.ok(sampled.characterCandidates.includes('林夜'))

  // 2. 合法字體混淆（IDPF / Adobe font obfuscation）不應誤判為 DRM 加密
  const fontEncXml = `<?xml version="1.0" encoding="UTF-8"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <EncryptedData xmlns="http://www.w3.org/2001/04/xmlenc#">
    <EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/>
    <CipherData><CipherReference URI="OEBPS/fonts/custom.ttf"/></CipherData>
  </EncryptedData>
</encryption>`
  const fontObfEpub = buildTestZip([
    { name: 'META-INF/container.xml', method: 8, data: containerXml },
    { name: 'META-INF/encryption.xml', method: 8, data: fontEncXml },
    { name: 'OEBPS/content.opf', method: 8, data: contentOpf },
    { name: 'OEBPS/text/ch02.xhtml', method: 8, data: ch2Xhtml },
    { name: 'OEBPS/text/ch01.xhtml', method: 8, data: ch1Xhtml },
  ])
  const fontParsed = await testApi.decodeEpubBuffer(fontObfEpub)
  assert.equal(fontParsed.chapterCount, 2)

  // 3. 真 DRM 加密章節應明確拒絕並提示
  const drmEncXml = `<?xml version="1.0" encoding="UTF-8"?>
<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <enc:EncryptedData xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
    <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
    <enc:CipherData><enc:CipherReference URI="OEBPS/text/ch01.xhtml"/></enc:CipherData>
  </enc:EncryptedData>
  <enc:EncryptedData xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
    <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
    <enc:CipherData><enc:CipherReference URI="OEBPS/text/ch02.xhtml"/></enc:CipherData>
  </enc:EncryptedData>
</encryption>`
  const drmEpub = buildTestZip([
    { name: 'META-INF/container.xml', method: 8, data: containerXml },
    { name: 'META-INF/encryption.xml', method: 8, data: drmEncXml },
    { name: 'OEBPS/content.opf', method: 8, data: contentOpf },
    { name: 'OEBPS/text/ch02.xhtml', method: 8, data: 'encrypted-garbage' },
    { name: 'OEBPS/text/ch01.xhtml', method: 8, data: 'encrypted-garbage' },
  ])
  await assert.rejects(() => testApi.decodeEpubBuffer(drmEpub), /DRM/)

  // 4. 無 container.xml / OPF 時 fallback 按自然數字序掃描 HTML 並忽略 __MACOSX
  const fallbackZip = buildTestZip([
    { name: '__MACOSX/._chapter2.html', method: 0, data: '<html><body><p>垃圾系統檔</p></body></html>' },
    { name: 'chapter10.html', method: 8, data: '<html><body><p>第十章末尾。</p></body></html>' },
    { name: 'chapter2.html', method: 8, data: '<html><body><p>第二章開頭。</p></body></html>' },
  ])
  const fbParsed = await testApi.decodeEpubBuffer(fallbackZip)
  assert.ok(!fbParsed.text.includes('垃圾系統檔'))
  assert.ok(fbParsed.text.indexOf('第二章開頭') < fbParsed.text.indexOf('第十章末尾'))

  // 5. 無效非 ZIP 位元組拋錯 + client.js 上傳控件 accept 含 .epub 與 application/epub+zip
  const invalidBuf = new TextEncoder().encode('這只是普通的純文字內容，不是電子書壓縮包。').buffer
  await assert.rejects(() => testApi.decodeEpubBuffer(invalidBuf), /EPUB|ZIP/)
  assert.match(source, /accept:\s*['"][^'"]*\.epub[^'"]*application\/epub\+zip[^'"]*['"]/)
})

test('v1.47.1 日輕跨行角色排行修復 ＋ 四場景平衡範例萃取 ＋ extract-style 端到端整合', async () => {
  const { rankFrequentDialogueCharacters, extractStyleAnchorsFromText } = __test
  const { testApi } = loadClientModuleForTest()

  // 1. 日輕空行分隔對白歸屬（哲也/晴雪/七瀨真奈美/一宮將司）＋ 過濾 回答/不用/搭話/哲也也 誤抓陷阱
  const jpLnBlocks = []
  for (let ch = 1; ch <= 8; ch++) {
    jpLnBlocks.push(
      `第${ch}章 模擬戰前夜`,
      '',
      '「這樣真的沒問題嗎？」',
      '',
      '晴雪微微蹙起眉頭，視線落在終端螢幕上。',
      '',
      '「嗯，啟動式已經重構完成了。」',
      '',
      '哲也語氣平靜地檢查最後一行術式序列。',
      '',
      '哲也也點了點頭，將左手從終端上移開。',
      '',
      '「等等，那個設定根本作弊吧！」',
      '',
      '「這只是單純的演算順序最佳化。」',
      '',
      '回答道：「沒關係。」',
      '',
      '不用說：「我也清楚。」',
      '',
      '搭話道：「別大意了。」',
      '',
      '七瀨真奈美說道：「那我們就拭目以待囉，青木君。」',
      '',
      '一宮將司冷笑道：「這次不會再讓你輕鬆過關了。」'
    )
  }
  const jpNovel = jpLnBlocks.join('\n')
  const ranked = rankFrequentDialogueCharacters(jpNovel, { maxCharacters: 16 })
  const rankedNames = ranked.map((r) => r.name)
  for (const hero of ['哲也', '晴雪', '七瀨真奈美', '一宮將司']) {
    assert.ok(rankedNames.includes(hero), `日輕高頻角色 ${hero} 應進入排行，實際為：${rankedNames.join(', ')}`)
  }
  for (const trap of ['回答', '不用', '搭話', '哲也也']) {
    assert.ok(!rankedNames.includes(trap), `非人名／尾字殘留「${trap}」不應入榜`)
  }

  // 2. 四場景平衡寫作範例萃取（含連貫短對白合併、動作緊張、心理張力、日常過場）
  const multiSceneText = [
    '午後的微風穿過社辦百葉窗，他在資料夾裡仔細翻出一疊泛黃的舊紀錄，指尖沿著紙緣輕輕撫過，順手把桌角那個溫熱的茶杯往旁邊推開了幾公分。',
    '',
    '「你昨晚也在那條走廊？」',
    '',
    '「只是路過。」',
    '',
    '「少敷衍我。」',
    '',
    '「不信的話，你可以自己調監視器紀錄看個明白。」',
    '',
    '對方立刻踹開鐵椅閃避這記橫掃，隨即啟動術式抽出長刀強行反擊，身形加速逼近半步，將迎面撲來的殘餘衝擊波全數斬碎彈開至走廊對側的牆面上。',
    '',
    '他冷笑著沒有再多答腔，只是盯著眼前沉默對峙的兩人，心頭湧上的不安與戒備在燈影下逐漸擴散，讓狹小房間的空氣沉重得幾乎令人屏息窒息。',
  ].join('\n')
  const anchors = extractStyleAnchorsFromText(multiSceneText, { maxAnchors: 6, tagScene: true })
  assert.ok(anchors.some((a) => a.startsWith('[對白交鋒]')), '應抽出 [對白交鋒]')
  assert.ok(anchors.some((a) => a.startsWith('[動作緊張]')), '應抽出 [動作緊張]')
  assert.ok(anchors.some((a) => a.startsWith('[心理張力]')), '應抽出 [心理張力]')
  assert.ok(anchors.some((a) => a.startsWith('[日常過場]')), '應抽出 [日常過場]')
  const dialAnchor = anchors.find((a) => a.startsWith('[對白交鋒]'))
  assert.ok(dialAnchor.includes('「你昨晚也在那條走廊？」') && dialAnchor.includes('「只是路過。」'), '應合併連貫日輕短對白行')

  // 3. client sampleNovelInBrowser 回傳 preExtractedAnchors 且後端 extract-style(anchorMode='raw') 接收清洗後輸出
  const sampled = testApi.sampleNovelInBrowser(multiSceneText, { skipCharacterRanking: false })
  assert.ok(Array.isArray(sampled.preExtractedAnchors) && sampled.preExtractedAnchors.length >= 4)

  const handlers = new Map()
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield {
              type: 'text-delta',
              text: [
                '===STYLE_CARD===',
                '【量化節奏基準】短句(<=15字)佔比45%，段均1.5句，破折號1.2/千字。節奏俐落。',
                '===CHARACTER_VOICES===',
                '哲也 | 語氣=冷靜簡短 | 口頭禪=……這樣啊',
                '晴雪 | 語氣=溫柔恭敬 | 口頭禪=前輩',
              ].join('\n'),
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
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() { return { enabled: true, script: 'trad' } },
      async getCard() { return { name: '日輕測試卡', description: '繁體日輕測試。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })

  const extRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-v1471-anchors',
    sampleText: sampled.previewText,
    bookStatsSummary: sampled.statsSummary,
    characterCandidates: sampled.characterCandidates,
    preExtractedAnchors: sampled.preExtractedAnchors,
    extractAnchors: true,
    anchorMode: 'raw',
    extractVoices: true,
  })
  assert.equal(extRes.ok, true)
  assert.ok(extRes.anchorsText.includes('[對白交鋒]'))
  assert.ok(extRes.anchorsText.includes('[動作緊張]'))
  assert.ok(extRes.anchorsText.includes('[心理張力]'))
  assert.ok(extRes.anchorsText.includes('[日常過場]'))
  dispose()
})

test('v1.47.2 實戰日誌全鏈路修復：非正文剝離、文風卡解析、爆發與骨架冷卻、對白保護、基因去重與寫回重試', async () => {
  const {
    stripNonNarrativeBlocks,
    classifyTurnEnding,
    classifyTurnOpening,
    deriveBehavioralAdaptation,
    harvestGoldenAnchor,
    isValidGoldenAnchorText,
    parseStyleCardTargets,
    extractTurnBurstPhrases,
    computeCrossTurnBurstCooldown,
    findTrueDialogueSandwiches,
    analyzeDialogueAiFlavor,
    isDialogueProtectedParagraph,
    extractRhetoricalSkeletons,
    computeDecayedCooldown,
    parseCharacterVoices,
    serializeCharacterVoices,
    preCleanNarrativeFillers,
  } = __test

  // 1. 非正文區塊剝離 + 收尾分類 + 黃金段落過濾（含 <MemoryEdit> 條列摘要防護）
  const memWrapped = [
    '天色漸暗，他推門走進走廊。',
    '「你先回去，明早再說。」',
    '<MemoryEdit>',
    '- 金鑾殿交鋒：甲與乙商定核倉。',
    '- 感情線：兩人關係明朗。',
    '</MemoryEdit>',
    '<UpdateVariable>',
    'status: normal',
    '</UpdateVariable>',
  ].join('\n')
  const strippedMem = stripNonNarrativeBlocks(memWrapped)
  assert.ok(!strippedMem.includes('金鑾殿交鋒'))
  assert.ok(!strippedMem.includes('status: normal'))
  assert.equal(classifyTurnEnding(memWrapped), 'dialogue_hook')
  assert.equal(classifyTurnOpening(memWrapped), 'weather_time')

  const endMonotonyCheck = deriveBehavioralAdaptation([
    { behavior: { openingKind: 'weather_time', endingKind: classifyTurnEnding(memWrapped), dashPer1k: 0.4, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 5, embodiedHits: 0 } },
    { behavior: { openingKind: 'action', endingKind: classifyTurnEnding('門外風聲一停，他淡淡說了一句，「明天一早動身。」\n<summary>- 本輪摘要：對峙。</summary>'), dashPer1k: 0.4, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 5, embodiedHits: 0 } },
    { behavior: { openingKind: 'dialogue', endingKind: classifyTurnEnding('「那就這麼定了。」\n<MemoryEdit>- 備註：已達成協議。</MemoryEdit>'), dashPer1k: 0.4, frontLoadChars: 0, directSpeechRatio: 0.5, paragraphs: 5, embodiedHits: 0 } },
  ])
  assert.equal(endMonotonyCheck.endingMonotony, 'dialogue_hook')

  assert.equal(
    isValidGoldenAnchorText('[日常過場] - 金鑾殿交鋒：甲借夢兆提出開倉備旱議案。\n- 感情線：三人關係正式透明化。'),
    false
  )
  const bulletOnlyText = [
    '<MemoryEdit>',
    '- 金鑾殿交鋒：甲借夢兆提出開倉備旱議案，雙方反覆試探直到散朝才勉強散場。',
    '- 感情線：兩人約定情報互通，日後不再互相隱瞞，各自小心行事。',
    '</MemoryEdit>',
  ].join('\n')
  assert.equal(harvestGoldenAnchor(bulletOnlyText, { concentration: 0.05, targetSegments: 0, hasP0: false, turn: 59 }), null)

  // 2. parseStyleCardTargets 支援 Unicode ≤、單字 佔、約數前綴與「成半」
  const parsedCard = parseStyleCardTargets(
    '【量化節奏基準】短句(≤15字)佔45%｜平均句長19.3字｜段均1.5句(約32字)｜破折號1.5/千字｜省略號2.5/千字\n對話行約佔三成，接話短促。'
  )
  assert.equal(parsedCard.hasCardTarget, true)
  assert.equal(parsedCard.shortSentRatio, 45)
  assert.equal(parsedCard.avgParaLen, 32)
  assert.equal(parsedCard.dialogueRatio, 30)
  assert.equal(parsedCard.dashPer1k, 1.5)
  assert.equal(parsedCard.ellipsisPer1k, 2.5)

  // 3. 爆發短語冷卻過濾重疊切片、句內虛詞、數字量詞與稱呼／組織專名
  const noiseSample = [
    '周明同學拿著回條走向實技大樓，清遠把登記表折好放進口袋。',
    '飛虎隊在楚王府外候命三個月，等她自己開口說明情況。',
    '窗邊掛著銅鈴，風一吹就響，眾人神色平靜。',
  ].join('\n')
  const bp1 = extractTurnBurstPhrases(noiseSample, { excludeTerms: [] })
  const bp2 = extractTurnBurstPhrases('周明同學推開楚王府大門，飛虎隊在外戒備三個月，窗邊掛著銅鈴輕晃。', { excludeTerms: [] })
  const bp3 = extractTurnBurstPhrases('周明同學走過楚王府長廊，飛虎隊輪值三個月，窗邊掛著銅鈴再響。', { excludeTerms: [] })
  assert.ok(!bp1.some((w) => w.includes('周明同學') || w.includes('飛虎隊') || w.includes('楚王府') || w.includes('三個月') || w.includes('等她自己')))
  assert.ok(!bp1.some((w) => w.includes('清遠把登') || w.includes('遠把登記')))
  // 驗證舊歷史中遺留的組織／同學詞在 computeCrossTurnBurstCooldown 也會被自動濾除
  const legacyCleanedCd = computeCrossTurnBurstCooldown([
    { turn: 1, burstPhrases: [...bp1, '飛虎隊', '周明同學', '三個月', '清遠把登', '遠把登記'] },
    { turn: 2, burstPhrases: [...bp2, '飛虎隊', '周明同學', '三個月', '清遠把登', '遠把登記'] },
    { turn: 3, burstPhrases: [...bp3, '飛虎隊', '周明同學', '三個月', '清遠把登', '遠把登記'] },
  ], { minTurns: 3 })
  assert.ok(!legacyCleanedCd.includes('飛虎隊'))
  assert.ok(!legacyCleanedCd.includes('周明同學'))
  assert.ok(!legacyCleanedCd.includes('三個月'))
  assert.ok(legacyCleanedCd.some((w) => w.includes('銅鈴') || w.includes('窗邊')))

  // 4. 對白三明治豁免純說話歸因與 smart 模式 60 字內自然對白保護
  const bareAttribDlg = '「這茶涼了。」林夜說，「你先下去吧。」'
  assert.equal(findTrueDialogueSandwiches(bareAttribDlg).length, 0)
  assert.equal(analyzeDialogueAiFlavor(bareAttribDlg).hasAiFlavor, false)
  assert.equal(isDialogueProtectedParagraph(bareAttribDlg, 'smart'), true)

  const fiftyCharNaturalDlg = '「昨晚下過雨，石階現在還滑得很，待會兒你們出門走後巷的時候記得慢一點，別又像上回那樣急匆匆地踩進水坑裡。」'
  assert.equal(isDialogueProtectedParagraph(fiftyCharNaturalDlg, 'smart'), true)

  const contrastSandwich = '「你放心。」她說話很平，指尖卻攥緊了杯緣，「這件事不會漏風聲。」'
  assert.equal(findTrueDialogueSandwiches(contrastSandwich).length, 1)
  assert.equal(isDialogueProtectedParagraph(contrastSandwich, 'smart'), false)

  // 5. 修辭骨架冷卻 minCount=1 跨輪累計衰減生效
  const sk1 = extractRhetoricalSkeletons('他轉過身去看著走廊盡頭那扇緊閉的木門，眼底閃過一絲微不可察的猶疑，隨即又把袖口理平。', { minCount: 1 })
  const sk2 = extractRhetoricalSkeletons('她垂下視線把桌上那張紙折好收進袖袋，眼底閃過同樣的冷意，半天沒有再開口說話。', { minCount: 1 })
  const sk3 = extractRhetoricalSkeletons('來人並未接話，只是默默站到窗邊拉開半扇窗簾，眼底閃過幾分戒備，抬手示意眾人噤聲。', { minCount: 1 })
  assert.ok(Object.keys(sk1).length >= 1)
  const skCooldown = computeDecayedCooldown([
    { turn: 1, microActions: {}, skeletons: sk1 },
    { turn: 2, microActions: {}, skeletons: sk2 },
    { turn: 3, microActions: {}, skeletons: sk3 },
  ])
  assert.ok(skCooldown.some((w) => w.includes('眼底閃過')))

  // 6. parseCharacterVoices 去重 語氣=語氣：前綴並穩定冪等
  const dupVoices = parseCharacterVoices('沈硯青 | 語氣=語氣：冷靜克制，言簡意賅 | 口頭禪=……這樣啊 | 絕不說=真是的')
  assert.equal(dupVoices.length, 1)
  assert.equal(dupVoices[0].tone, '冷靜克制，言簡意賅')
  const reSer = serializeCharacterVoices(dupVoices, 'trad')
  assert.equal(reSer.includes('語氣=語氣：'), false)
  assert.ok(reSer.includes('語氣=冷靜克制，言簡意賅'))

  // 7. preCleanNarrativeFillers 擴充詞彙（敘事句首清理、對白內保留）
  const pcExt = preCleanNarrativeFillers('客觀來說，這場雨下得不是時候。\n「平心而論，我不建議現在出門。」\n簡而言之，門外已經沒有退路。')
  assert.equal(pcExt.count, 2)
  assert.equal(pcExt.text, '這場雨下得不是時候。\n「平心而論，我不建議現在出門。」\n門外已經沒有退路。')

  // 8. bestOfNWins 依批次計數（永不超過 bestOfNRuns）
  let bonHandlers = new Map()
  let bonEdited = ''
  const bonDispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall(req) {
        const isWarm = typeof req?.temperature === 'number' && req.temperature > 0.5
        return {
          config: {},
          async *stream() {
            yield {
              type: 'text-delta',
              text: isWarm
                ? '[1]\n意外與局勢逼人，他皺起眉頭站在木門前，這筆舊帳早晚要算清。\n\n[2]\n這番試探實屬無奈。他走到桌邊拿起茶杯放回，冷意令人心悸！'
                : '[1]\n意外與局勢逼人之下，他似乎微微有些皺起眉頭站在木門前，對於他來說這筆舊帳早晚要算清。\n\n[2]\n無奈試探之下，他微微走到桌邊拿起茶杯再放回，對於他來說令人心悸。',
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
      handle(name, fn) { bonHandlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-fast' } },
      async getGameSettings() {
        return { enabled: true, tier2: true, mode: 'standard', bestOfN: 'smart_2', tier2BatchMode: 'batch', tier2Concurrency: 4, nsfwRouting: 'send_all' }
      },
      async getCard() { return { name: 'BestOfN測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() {
        return {
          turn: 1,
          textVersion: 'v1',
          rawText: [
            '這不是意外，而是局勢逼人，他似乎微微有些皺起眉頭站在木門前，對於他來說這筆舊帳早晚要算清。',
            '這並非挑釁，而是無奈試探，他走到桌邊拿起茶杯再放回，那種說不清的東西令人心悸。',
          ].join('\n'),
        }
      },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { bonEdited = text; return { textVersion: 'v2', text } },
    },
  })
  const bonRpt = await bonHandlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-bon-cap', turn: 1 })
  assert.equal(bonRpt.tier2.bestOfNRuns, 1)
  assert.equal(bonRpt.tier2.bestOfNWins, 1)
  assert.ok(bonRpt.tier2.bestOfNWins <= bonRpt.tier2.bestOfNRuns)
  assert.ok(bonEdited.includes('這筆舊帳早晚要算清'))
  bonDispose()

  // 9. 宿主忙碌退避重試寫回 + 非 HTML 錯誤不誤拼「本地校验无差异」
  let editAttempts = 0
  let busyHandlers = new Map()
  const busyDispose = apply({
    _disableLog: true,
    _writeRetryDelaysMs: [10, 20],
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield { type: 'text-delta', text: '這絕非錯覺，眼下實打實的麻煩事就擺在面前，他站在木門前看著桌上的信。' }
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
      handle(name, fn) { busyHandlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-fast' } },
      async getGameSettings() { return { enabled: true, tier2: true, mode: 'standard', nsfwRouting: 'send_all' } },
      async getCard() { return { name: '重試測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '這不是錯覺，而是實打實的麻煩事，他站在木門前看著桌上的信。' } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) {
        editAttempts += 1
        if (editAttempts === 1) {
          throw new Error('请等待当前生成或后台处理完成后再编辑')
        }
        return { textVersion: 'v2', text }
      },
    },
  })
  const busyRpt = await busyHandlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-busy-retry', turn: 1 })
  assert.equal(editAttempts, 2)
  assert.equal(busyRpt.writeOk, true)
  assert.equal(busyRpt.writeError || '', '')
  busyDispose()

  let nonHtmlHandlers = new Map()
  const nonHtmlDispose = apply({
    _disableLog: true,
    _writeRetryDelaysMs: [5],
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield { type: 'text-delta', text: '這絕非錯覺，眼下實打實的麻煩事就擺在面前，他站在木門前看著桌上的信。' }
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
      handle(name, fn) { nonHtmlHandlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'mock-fast' } },
      async getGameSettings() { return { enabled: true, tier2: true, mode: 'standard', nsfwRouting: 'send_all' } },
      async getCard() { return { name: '診斷過濾測試卡', description: '繁體設定。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '這不是錯覺，而是實打實的麻煩事，他站在木門前看著桌上的信。' } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn() { throw new Error('未知網路錯誤') },
    },
  })
  const nonHtmlRpt = await nonHtmlHandlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-nonhtml-err', turn: 1 })
  assert.equal(nonHtmlRpt.writeOk, false)
  assert.equal(nonHtmlRpt.writeError, '未知網路錯誤')
  assert.equal(nonHtmlRpt.writeError.includes('本地校验无差异'), false)
  nonHtmlDispose()
})

test('v1.48.0 Perspectra 借鑑升級：跨輪在場 TTL、六通道外顯邊界、張力波形、極性／歸屬鎖與恆溫器歸因回執', async () => {
  const {
    parseCharacterVoices,
    serializeCharacterVoices,
    checkVoiceConsistency,
    formatVoiceInjectionBlock,
    extractTurnCastActivity,
    computeActiveCastState,
    detectNegationPolarityFlip,
    detectSpeakerAttributionDrift,
    validateTier2Rewrite,
    detectOmniscientPovLeak,
    expandProperNounClosure,
    extractTurnNoveltyTokens,
    computePacingThermostat,
    buildTurnConstraintHintWithMeta,
    normalizeSettings,
  } = __test

  assert.equal(normalizeSettings({}).povLeakGuard, 'adaptive')
  assert.equal(normalizeSettings({}).stagnationNudge, 'adaptive')

  // 1. 角色別名解析、序列化、一致檢查與跨輪在場 TTL（含代詞輪釘選與離場清除）
  const voicesRaw = [
    '沈硯秋 | 別名=硯秋,沈老闆 | 語氣=沉穩克制 | 口頭禪=算了 | 絕不說=親愛的',
    '林雪 | 別名=小雪 | 語氣=直率 | 口頭禪=等等 | 絕不說=無所謂',
    '蘇禾 | 語氣=溫和 | 口頭禪=好吧',
  ].join('\n')
  const vProfs = parseCharacterVoices(voicesRaw)
  assert.equal(vProfs.length, 3)
  assert.deepEqual(vProfs[0].aliases, ['硯秋', '沈老闆'])
  const serBack = serializeCharacterVoices(vProfs, 'trad')
  assert.ok(serBack.includes('別名=硯秋,沈老闆'))

  const aliasTabooAudit = checkVoiceConsistency('沈老闆抬起茶杯說道：「親愛的，這事你不用管。」', vProfs)
  assert.equal(aliasTabooAudit.tabooHits.length, 1)
  assert.equal(aliasTabooAudit.tabooHits[0].name, '沈硯秋')

  const act1 = extractTurnCastActivity('沈老闆推門走進事務所：「算了，把帳本拿來。」', vProfs)
  assert.ok(act1.mentioned.includes('沈硯秋'))
  assert.ok(act1.spoken.includes('沈硯秋'))
  const act2 = extractTurnCastActivity('她點了點頭，卻沒再多問。', vProfs)
  assert.equal(act2.mentioned.length, 0)
  const actDepart = extractTurnCastActivity('沈硯秋收拾好文件後轉身離開了大廳。', vProfs)
  assert.ok(actDepart.departed.includes('沈硯秋'))

  const castStatePronoun = computeActiveCastState([
    { turn: 1, castActivity: act1, voiceDriftNames: ['沈硯秋'] },
    { turn: 2, castActivity: act2, voiceDriftNames: ['沈硯秋'] },
  ], vProfs, { ttlTurns: 4 })
  assert.ok(castStatePronoun.activeNames.includes('沈硯秋'))
  assert.equal(castStatePronoun.activeCastTtls?.['沈硯秋'] ?? castStatePronoun.ttls['沈硯秋'], 3)
  assert.ok(castStatePronoun.voiceDriftEscalated.includes('沈硯秋'))

  const castAfterDepart = computeActiveCastState([
    { turn: 1, castActivity: act1 },
    { turn: 2, castActivity: actDepart },
  ], vProfs, { ttlTurns: 4 })
  assert.equal(castAfterDepart.activeNames.includes('沈硯秋'), false)

  const vBlock = formatVoiceInjectionBlock(vProfs, {
    maxItems: 2,
    activeText: '只有蘇禾在場說話。',
    activeCastNames: ['沈硯秋'],
    escalatedVoiceNames: ['沈硯秋'],
  })
  assert.ok(vBlock.includes('蘇禾') && vBlock.includes('沈硯秋'))
  assert.ok(vBlock.includes('※近輪語氣漂移'))

  // 2. Tier 2 事實極性翻轉守門（放行合法對舉，攔截否定／未定變肯定）＋ 說話人歸屬鎖
  assert.equal(detectNegationPolarityFlip('他並不確定她昨晚有沒有來過。', '他確定她昨晚來過。').flipped, true)
  assert.equal(detectNegationPolarityFlip('她並未再開口說話。', '她沒再開口。').flipped, false)
  assert.equal(
    validateTier2Rewrite('這不是意外，而是有人刻意為之，他站在門前看著信。', '這是有人刻意為之，他站在門前看著信。', 'strict').ok,
    true,
    '合法「不是A，而是B」對舉改寫絕不應被誤殺為極性翻轉'
  )
  assert.equal(
    validateTier2Rewrite('他並不確定她昨晚是否來過，只是皺眉看著門鎖。', '他確定她昨晚來過，只是皺眉看著門鎖。', 'strict').reason,
    'negation-polarity-flip'
  )

  const spkOrig = '沈硯秋低聲說道：「鑰匙不在我身上，你先檢查抽屜。」'
  assert.equal(
    detectSpeakerAttributionDrift(spkOrig, '林雪低聲說道：「鑰匙不在我身上，你先檢查抽屜。」', ['沈硯秋', '林雪']).reason,
    'speaker-attribution-swapped:林雪'
  )
  assert.equal(
    detectSpeakerAttributionDrift(spkOrig, '低聲說道：「鑰匙不在我身上，你先檢查抽屜。」', ['沈硯秋', '林雪']).reason,
    'speaker-attribution-dropped'
  )
  assert.equal(
    validateTier2Rewrite(spkOrig, '沈硯秋沉聲道：「鑰匙不在我這兒，先翻翻抽屜。」', 'strict', { protectedSpeakers: ['沈硯秋', '林雪'] }).ok,
    true
  )

  // 3. ADR-0083 視角與心理邊界偵測（抓第三人稱讀心／暗想，放行第一人稱與對白）
  const povBad = '她心裡暗想這筆交易絕不能讓外人知道，而他早已一眼看穿她內心的盤算。'
  const povAudit = detectOmniscientPovLeak(povBad)
  assert.ok(povAudit.count >= 2)
  assert.equal(detectOmniscientPovLeak('我心裡暗想今天下雨真麻煩。「你心裡暗想什麼呢？」她笑著問。').count, 0)

  // 4. 專名子詞閉包保護 + 預算裁切保護在場角色 + 恆溫器歸因回執
  const closedTerms = expandProperNounClosure(['沈硯秋', '飛虎隊'])
  assert.ok(closedTerms.includes('硯秋'))
  assert.ok(closedTerms.includes('小沈'))
  assert.equal(closedTerms.includes('虎隊'), false)

  const receiptMeta = buildTurnConstraintHintWithMeta(['paired_reversal'], 'standard', {
    povLeakActive: true,
    pacingHint: '【破除敘事停滯】本輪可引入小變因。',
    pacingState: 'stagnation',
    voiceBlock: vBlock,
    protectedVoiceLines: 1,
    styleCardText: '敘事簡練貼實。',
    sampleAnchors: ['範例一：長街雨聲不停，屋簷滴水成線，他沒有伸手去擋。'.repeat(4)],
    maxTotalChars: 420,
  })
  assert.ok(receiptMeta.text.includes('ADR-0083') || receiptMeta.text.includes('六種外部可觀察線索'))
  assert.ok(Array.isArray(receiptMeta.injectedItems) && receiptMeta.injectedItems.length >= 2)
  assert.ok(receiptMeta.injectedItems.some((it) => it.tag === '多角色語言基因'))

  // 5. 敘事張力波形：連 4 輪重複停滯 -> stagnation；連 2 輪高壓 -> recovery；正常多變 -> balanced
  const repBody = '客廳的時鐘滴答響著，林雪坐在沙發上喝了一口溫茶，窗外街燈昏黃，兩人誰也沒先開口，空氣安靜得只剩下茶杯碰觸杯墊的微響。'
  const t1 = extractTurnNoveltyTokens(repBody)
  const stagnatingHist = [1, 2, 3, 4].map((t) => ({ turn: t, sceneKind: 'daily', tensionLevel: 'low', noveltyTokens: t1.tokens }))
  const stagRes = computePacingThermostat(stagnatingHist)
  assert.equal(stagRes.state, 'stagnation')
  assert.ok(stagRes.hint.includes('破除敘事停滯'))

  const recRes = computePacingThermostat([
    { turn: 1, sceneKind: 'tension', tensionLevel: 'high', noveltyTokens: t1.tokens },
    { turn: 2, sceneKind: 'action', tensionLevel: 'high', noveltyTokens: extractTurnNoveltyTokens('暴雨傾盆而下，他猛然抽出腰間短刀劈開木箱，碎屑四濺！').tokens },
  ])
  assert.equal(recRes.state, 'recovery')
  assert.ok(recRes.hint.includes('張力緩衝節奏'))

  const balRes = computePacingThermostat([
    { turn: 1, sceneKind: 'daily', tensionLevel: 'low', noveltyTokens: t1.tokens },
    { turn: 2, sceneKind: 'dialogue', tensionLevel: 'low', noveltyTokens: extractTurnNoveltyTokens('碼頭貨輪拉響汽笛，陳老闆遞來一疊報關單與銅鑰匙，提醒天亮前必須登船。').tokens },
    { turn: 3, sceneKind: 'action', tensionLevel: 'medium', noveltyTokens: extractTurnNoveltyTokens('鐵門驟然鎖死，探照燈掃過倉庫屋頂，腳步聲從二樓樓梯迅速逼近。').tokens },
    { turn: 4, sceneKind: 'tension', tensionLevel: 'low', noveltyTokens: extractTurnNoveltyTokens('醫務室瀰漫消毒水氣味，老醫師翻開病歷本，指著最後一行簽名皺起眉頭。').tokens },
  ])
  assert.equal(balRes.state, 'balanced')
  assert.equal(balRes.hint, '')

  // 6. 端到端 apply() 整合測試：turnSection + proofTurn 寫入 report.features.thermostatReceipt / activeCastNames / povLeak / pacingState
  const handlers = new Map()
  let turnSec = null
  let curText = '沈老闆點燃菸捲說道：「親愛的，這事誰也別提。」她心裡暗想這筆交易絕不能曝光，只有她自己知道真相。'
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(def) { turnSec = def },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          characterVoices: voicesRaw,
          povLeakGuard: 'adaptive',
          stagnationNudge: 'adaptive',
        }
      },
      async getCard() { return { name: 'Perspectra整合卡', description: '繁體設定。沈硯秋是事務所老闆。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: 'v1', rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
    },
  })
  await turnSec.text({ gameId: 'g-v1480', input: '沈老闆怎麼說？' })
  const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-v1480', turn: 1 })
  assert.ok(rpt.features.activeCastNames.includes('沈硯秋'))
  assert.ok(rpt.features.povLeakCount >= 1)
  assert.ok(rpt.features.thermostatReceipt && Array.isArray(rpt.features.thermostatReceipt.injectedItems))
  const nextInject = await turnSec.text({ gameId: 'g-v1480', input: '她沒說話。' })
  assert.ok(nextInject.includes('沈硯秋'))
  assert.ok(nextInject.includes('六種外部可觀察線索'))
  dispose()
})

test('群聊劇場（dsh-tavern-group-dm）全鏈路適配：氣泡標記／非正文標籤保護、globalSettings 隔離、節奏不誤報、跨插件角色鎖與繁簡詞組', async () => {
  // 1. [[group_reply:...]] / [[char:...]] / <acg_think> / <IzumiEdit> 保護區切分、inline 與中文角色名保護、零正文變動不寫回
  const groupRaw = [
    '<acg_think>',
    '<!-- 林氏清：直率 -->',
    'NPC名称: 林氏清(直率+天然疯)',
    '</acg_think>',
    '',
    '雨點敲着鐵皮棚檐，店里飄出檸檬草的香氣。',
    '',
    '[[group_reply:f0b113c4]]',
    '清把耳邊的卷发往耳后壓了壓，笑得有點野。',
    '「哥，放輕松——巷子里都聽得見。」',
    '[[/group_reply]]',
    '',
    '[[group_reply:周氏蘭]]「手表先收着，別在按摩间里搞丢了。」[[/group_reply]]',
    '',
    '<IzumiEdit>',
    '新建 时间线整理',
    '- 第一天：初遇三人，尚未消费。',
    '</IzumiEdit>',
  ].join('\n')

  const parts = editableParts(groupRaw)
  assert.ok(parts.some((p) => p.kind === 'meta' && p.text.includes('<acg_think>')))
  assert.ok(parts.some((p) => p.kind === 'meta' && p.text.includes('<IzumiEdit>')))
  assert.equal(parts.filter((p) => p.kind === 'marker').length, 4)

  const offGroup = runOfflineProof(groupRaw, { mode: 'standard', toScript: 'trad' })
  assert.equal(offGroup.edited, true)
  assert.equal(diffProtected(groupRaw, offGroup.finalText), '')
  // 確認 <acg_think> 與 <IzumiEdit> 內簡體字完全未被修改
  assert.ok(offGroup.finalText.includes('NPC名称: 林氏清(直率+天然疯)'))
  assert.ok(offGroup.finalText.includes('新建 时间线整理'))
  // 確認中文氣泡標記 [[group_reply:周氏蘭]] 未被破壞，但正文新詞組均已正確轉繁
  assert.ok(offGroup.finalText.includes('[[group_reply:周氏蘭]]'))
  assert.ok(offGroup.finalText.includes('敲著鐵皮棚檐'))
  assert.ok(offGroup.finalText.includes('店裡飄出'))
  assert.ok(offGroup.finalText.includes('捲髮往耳後壓了壓'))
  assert.ok(offGroup.finalText.includes('放輕鬆'))
  assert.ok(offGroup.finalText.includes('巷子裡都聽得見'))
  assert.ok(offGroup.finalText.includes('手錶先收著'))
  assert.ok(offGroup.finalText.includes('按摩間裡'))

  // 模擬若只改掉標記時，rebuildKeepingProtected 可精準救回
  const strippedByLlm = offGroup.finalText.replace('[[group_reply:f0b113c4]]', '').replace('[[/group_reply]]', '')
  assert.ok(diffProtected(groupRaw, strippedByLlm).length > 0)
  const rebuilt = rebuildKeepingProtected(groupRaw, offGroup.finalText)
  assert.equal(diffProtected(groupRaw, rebuilt), '')

  // 若僅 <IzumiEdit> 有簡體，正文全繁且無問題，runOfflineProof 不得觸發編輯
  const onlyIzumiSimp = [
    '雨點敲著屋簷，他端起熱茶喝了一口。',
    '<IzumiEdit>',
    '新建 时间线整理',
    '- 第一天：到达现场。',
    '</IzumiEdit>',
  ].join('\n')
  const offOnlyIzumi = runOfflineProof(onlyIzumiSimp, { mode: 'standard', toScript: 'trad' })
  assert.equal(offOnlyIzumi.edited, false)
  assert.equal(offOnlyIzumi.finalText, onlyIzumiSimp)

  // 2. 非正文與群聊氣泡節奏體檢：不把 <acg_think>/<IzumiEdit>/[[group_reply]] 計為一句一段，且不跨氣泡誤判同構
  const bubbleHeavy = [
    '<acg_think>\nNPC名称: A\nNPC名称: B\n</acg_think>',
    '雨點落下。',
    '[[group_reply:a1]]',
    '「嗨。」',
    '她抬手撥開額前碎髮，望向巷口。',
    '「怎麼這麼晚？」',
    '[[/group_reply]]',
    '[[group_reply:a2]]',
    '他站在棚下點起香菸，看了一眼錶。',
    '「剛下班。」',
    '她靠在門框邊笑了一聲。',
    '「進來坐。」',
    '[[/group_reply]]',
    '[[group_reply:a3]]',
    '她把茶壺放到木桌上，替客人倒滿熱茶。',
    '「外頭冷。」',
    '她拿起毛巾擦了擦手。',
    '「先喝口茶。」',
    '[[/group_reply]]',
    '<IzumiEdit>\n- 條目一\n- 條目二\n- 條目三\n- 條目四\n</IzumiEdit>',
  ].join('\n\n')
  const healthBubbles = __test.analyzeLocalNovelHealth(bubbleHeavy, 'full')
  assert.equal(Boolean(healthBubbles.oneSentenceParas?.triggered), false)
  assert.equal(healthBubbles.warnings.some((w) => /一句一段/.test(w)), false)
  // 若未按氣泡切分，a1 尾句與 a2 首句、a2 尾句等會跨氣泡構成同構；按氣泡切分後應為 0
  assert.equal(healthBubbles.isomorphic.pairCount, 0)

  // 3. numberedSegments 氣泡說話角色追蹤與 contextBefore/contextAfter 跳過標記行
  const segsForSpeaker = splitSegments([
    '巷口飄著雨霧，檸檬草的香氣漫出門縫。',
    '[[group_reply:f0b113c4]]',
    '她把茶杯重重擱在桌上，不是因為生氣，而是故意在嚇唬眼前這個外地客人。',
    '[[/group_reply]]',
    '店裡頓時安靜下來。',
  ].join('\n\n'))
  const speakerMap = new Map([['f0b113c4', '林氏清']])
  const targets = numberedSegments(segsForSpeaker, false, ['paired_reversal'], { speakerNameById: speakerMap })
  assert.equal(targets.length, 1)
  assert.equal(targets[0]._bubbleCharId, 'f0b113c4')
  assert.equal(targets[0]._speakerName, '林氏清')
  assert.equal(targets[0].contextBefore, '巷口飄著雨霧，檸檬草的香氣漫出門縫。')
  assert.equal(targets[0].contextAfter, '店裡頓時安靜下來。')

  // 4. globalSettings 隔離與跨插件 group-context 讀取 + Tier 2 氣泡說話人保護與提示詞注入
  let savedPluginData = null
  const handlers = new Map()
  let turnSec = null
  const llmPrompts = []
  let curCard = { name: '星海學園·測試卡', description: '沈硯青與沈霜。' }
  let curGameId = 'g-card-alpha'
  let curTurnText = '[[group_reply:f0b113c4]]\n清看著窗外的雨，不是因為擔心船隻，而是算準了客人會走進來。\n[[/group_reply]]'

  const GROUP_SYM = Symbol.for('dsh-tavern-group-dm.contextProvider')
  const prevSym = globalThis[GROUP_SYM]
  globalThis[GROUP_SYM] = (gid) => gid === 'g-group-1' ? {
    version: 1,
    enabled: true,
    outputMode: 'bubbles',
    locale: 'zh-TW',
    characters: [
      { id: 'f0b113c4', name: '港口群聊之林氏清', aliases: ['林氏清', '清'], present: true },
      { id: '11003747', name: '港口群聊之周氏蘭', aliases: ['周氏蘭', '蘭'], present: false },
    ],
  } : null

  try {
    const dispose = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream(req) {
              const msgTexts = (Array.isArray(req?.messages) ? req.messages : []).map((m) => (
                Array.isArray(m?.content)
                  ? m.content.map((b) => b?.text || '').join('')
                  : String(m?.content || '')
              ))
              llmPrompts.push([req?.system || '', ...msgTexts].join('\n'))
              yield { type: 'text-delta', text: '清看著窗外的雨，心裡早就算準了客人會進門躲雨。' }
            },
          }
        },
      },
      tavern: {
        apiVersion: 11,
        gameSettings() {},
        turnSection(def) { turnSec = def },
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved() {},
        handle(name, fn) { handlers.set(name, fn) },
        async readPluginData() { return savedPluginData },
        async savePluginData({ data }) { savedPluginData = structuredClone(data) },
        async getGameSettings() { return { enabled: true, tier2: true, mode: 'standard' } },
        async getCard() { return curCard },
        async getTurnState() { return { turn: 2, textVersion: 'v1' } },
        async getTurn({ turn }) { return { turn, textVersion: 'v1', rawText: curTurnText } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async editTurn({ text }) { curTurnText = text; return { textVersion: 'v2', text } },
        async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      },
    })

    // 在《星海學園》卡儲存 styleCardText / characterVoices 為 scope='global'
    const saveRes = await handlers.get('dsh-tavern-autoproof/save-settings')({
      gameId: 'g-card-alpha',
      scope: 'global',
      settings: {
        enabled: true,
        mode: 'aggressive',
        tier2: true,
        styleCardText: '星海學園專用文風基準。',
        sampleAnchorsText: '[日常過場] 沈硯青啟動了終端機。\n---\n[對白交鋒] 「兄長。」沈霜點頭。',
        characterVoices: '沈硯青｜口癖：……這樣啊｜絕不說：咆哮',
      },
    })
    assert.equal(saveRes.ok, true)
    assert.equal(savedPluginData.globalSettings.mode, 'aggressive')
    // globalSettings 不得保存單卡資產
    assert.equal(savedPluginData.globalSettings.styleCardText, '')
    assert.equal(savedPluginData.globalSettings.sampleAnchorsText, '')
    assert.equal(savedPluginData.globalSettings.characterVoices, '')
    // 來源卡自己的 settingsByCard 應完整保留
    assert.equal(savedPluginData.settingsByCard['name:星海學園·測試卡'].styleCardText, '星海學園專用文風基準。')

    // 切換到群聊空白舞台卡：不得繼承星海學園文風卡／範例／角色基因，但應繼承全域 mode='aggressive'
    curGameId = 'g-group-1'
    curCard = { name: '群聊劇場 · 空白 DM 舞台', description: '中立空白舞台。' }
    const groupSettingsRes = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: curGameId })
    assert.equal(groupSettingsRes.settings.mode, 'aggressive')
    assert.equal(groupSettingsRes.settings.styleCardText, '')
    assert.equal(groupSettingsRes.settings.sampleAnchorsText, '')
    assert.equal(groupSettingsRes.settings.characterVoices, '')

    // turnSection 應注入群聊在場角色（從 live provider 取得），且不包含沈硯青/沈霜
    const hookText = await turnSec.text({ gameId: curGameId, input: '下雨了' })
    assert.equal(hookText.includes('沈硯青'), false)
    assert.equal(hookText.includes('星海學園專用文風基準'), false)

    // proofTurn 應識別群聊模式、把 林氏清／清 放進 activeCastNames、保護 [[group_reply:...]] 並注入氣泡說話人提示給 Tier 2
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: curGameId, turn: 2 })
    assert.equal(rpt.features.groupDmMode, 'bubbles')
    assert.equal(rpt.features.groupDmSource, 'live-provider')
    assert.ok(rpt.features.activeCastNames.includes('港口群聊之林氏清'))
    assert.ok(rpt.features.activeCastNames.includes('清'))
    assert.equal(rpt.writeOk, true)
    assert.ok(curTurnText.includes('[[group_reply:f0b113c4]]'))
    assert.ok(curTurnText.includes('[[/group_reply]]'))
    assert.ok(llmPrompts.some((p) => p.includes('【當前氣泡說話角色】林氏清')))

    // 5. 驗證當 live provider 不存在時，可從官方 readOutput('dsh-tavern-group-dm', 'group-context') 回讀群聊陣容
    delete globalThis[GROUP_SYM]
    let readOutputHits = 0
    const handlers2 = new Map()
    const dispose2 = apply({
      _disableLog: true,
      tavern: {
        apiVersion: 11,
        gameSettings() {},
        turnSection() {},
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved() {},
        handle(name, fn) { handlers2.set(name, fn) },
        async getGameSettings() { return { enabled: true, tier2: false, mode: 'standard' } },
        async getCard() { return { name: '群聊劇場 · 空白 DM 舞台', description: '中立空白舞台。' } },
        async getTurnState() { return { turn: 3, textVersion: 'v1' } },
        async getTurn({ turn }) { return { turn, textVersion: 'v1', rawText: '[[group_reply:11003747]]「先喝口熱茶。」[[/group_reply]]' } },
        async readTurnData() { return null },
        async saveTurnData() {},
        async readOutput({ plugin, name }) {
          if (plugin === 'dsh-tavern-group-dm' && name === 'group-context') {
            readOutputHits += 1
            return {
              value: {
                version: 1,
                enabled: true,
                outputMode: 'bubbles',
                locale: 'zh-TW',
                characters: [{ id: '11003747', name: '港口群聊之周氏蘭', aliases: ['周氏蘭', '蘭'], present: true }],
              },
            }
          }
          return null
        },
      },
    })
    const rptReadOut = await handlers2.get('dsh-tavern-autoproof/proof')({ gameId: 'g-group-ro', turn: 3 })
    assert.ok(readOutputHits >= 1)
    assert.equal(rptReadOut.features.groupDmSource, 'readOutput')
    assert.ok(rptReadOut.features.activeCastNames.includes('港口群聊之周氏蘭'))
    dispose2()

    dispose()
  } finally {
    if (prevSym === undefined) delete globalThis[GROUP_SYM]
    else globalThis[GROUP_SYM] = prevSym
  }
})

test('v1.50.0 琉璃光學顯微艙（Prism UI）與繁／簡切換開關：字表同源、持久化、三視圖渲染與使用者資料保護', async () => {
  const { CHAR_FIXES_T2S_FULL } = await import('../lib/char-fixes.mjs')
  const clientPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
  const source = fs.readFileSync(clientPath, 'utf8')
  assert.ok(source.includes('.epub'), 'client.js 應保留 .epub 上傳支援')

  const store = new Map()
  const mockLocalStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
  }
  const makeNode = (type, props, ...children) => ({ type, props: props || {}, children })
  let loaded = null
  const mockReact = {
    createElement: makeNode,
    Fragment: 'Fragment',
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
  }
  const styleMap = new Map()
  const mockDocument = {
    head: {
      appendChild(el) { if (el && el.id) styleMap.set(el.id, el) },
    },
    getElementById: (id) => styleMap.get(id) || null,
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      id: '',
      dataset: {},
      textContent: '',
      remove() { if (this.id) styleMap.delete(this.id) },
    }),
  }
  const sandbox = {
    window: { __ModuleLoader__: { load(spec) { loaded = spec } } },
    document: mockDocument,
    localStorage: mockLocalStorage,
    DecompressionStream: globalThis.DecompressionStream,
    TextDecoder: globalThis.TextDecoder,
    TextEncoder: globalThis.TextEncoder,
    URL: globalThis.URL,
    Blob: globalThis.Blob,
    Map,
    Set,
    Uint8Array,
    DataView,
    ArrayBuffer,
    Error,
    Promise,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  const plugin = loaded.factory((id) => (id === 'react' ? mockReact : null))
  const api = plugin.__test

  assert.equal(api.STYLE_VER, '1.50.2-prism')
  assert.equal(api.getLocale(), 'zh-TW')
  assert.equal(typeof api.toSimplified, 'function')
  assert.equal(typeof api.setTheme, 'function')
  assert.equal(api.getTheme(), 'light')

  // 慣用詞與字形對齊驗證
  assert.equal(api.toSimplified('校對設定'), '校对设置')
  assert.equal(api.toSimplified('預設'), '默认')
  assert.equal(api.toSimplified('儲存至本角色卡'), '保存至本角色卡')
  assert.equal(api.toSimplified('載入'), '加载')
  assert.equal(api.toSimplified('檔案'), '文件')
  assert.equal(api.toSimplified('視窗'), '窗口')
  assert.equal(api.toSimplified('全域'), '全局')
  assert.equal(api.toSimplified('重新整理'), '刷新')
  assert.equal(api.toSimplified('最佳化'), '优化')
  assert.equal(api.toSimplified('乾淨'), '干净')

  // 與 lib/char-fixes.mjs CHAR_FIXES_T2S_FULL 同源驗證
  for (const [trad, simp] of Object.entries(CHAR_FIXES_T2S_FULL)) {
    assert.equal(api.toSimplified(trad), simp, `字表應與 CHAR_FIXES_T2S_FULL 一致: ${trad} -> ${simp}`)
  }

  // 切換與持久化
  api.setLocale('zh-CN')
  assert.equal(api.getLocale(), 'zh-CN')
  assert.equal(store.get('dsh-autoproof:locale'), 'zh-CN')

  const collectText = (node, skipRaw = false) => {
    if (node == null || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map((c) => collectText(c, skipRaw)).join('')
    if (typeof node.type === 'function') {
      try { return collectText(node.type(node.props || {}), skipRaw) } catch { return '' }
    }
    if (skipRaw && node.props && node.props['data-ap-raw']) return ''
    return (node.children || []).map((c) => collectText(c, skipRaw)).join('')
  }

  const fakeUi = { callHost: async () => ({}), openOverlay: () => {} }
  const settingsCn = api.SettingsOverlay({ ui: fakeUi, gameId: 'g1', close: () => {} })
  const settingsCnText = collectText(settingsCn)
  assert.ok(settingsCnText.includes('设置') && settingsCnText.includes('保存至本角色卡'), 'zh-CN 下設定視圖應顯示簡體介面文字')

  const runnerCn = api.ProofRunner({ ui: fakeUi, gameId: 'g1', turn: 2, close: () => {} })
  const runnerCnText = collectText(runnerCn)
  assert.ok(runnerCnText.includes('校对中') && runnerCnText.includes('后台') === false || runnerCnText.includes('背景运行'), 'zh-CN 下進度視圖應顯示簡體介面文字')

  const sampleReport = {
    turn: 5,
    mode: 'standard',
    nsfwRouting: 'bypass_local',
    writeOk: true,
    edited: true,
    metrics: { chars: 1200, paragraphs: 12, antithesisCount: 0, antithesisDensityPer500: 0 },
    charFixes: [{ from: '发', to: '發', count: 2 }],
    diffs: [{ index: 0, before: '這是一段繁體原文。', after: '這是精修後的繁體正文。', reasons: ['對舉否定揭示'] }],
    features: { concentration: { score: 0.18, level: 'low', anchorHits: 3, imperfectionHits: 2, modalDensity: 3.1 } },
    tier2: { ran: true, segments: 2, applied: 2, changed: 2, timing: { tier2Ms: 3200, llmCalls: 1 } },
  }
  const reportCn = api.ReportOverlay({ ui: fakeUi, gameId: 'g1', turn: 5, initialReport: sampleReport, close: () => {} })
  const reportCnAll = collectText(reportCn)
  assert.ok(reportCnAll.includes('校对报告'), 'zh-CN 下報告標題應為簡體')
  assert.ok(reportCnAll.includes('发→發×2'), 'charFixes 必須原樣保留不被簡化')
  assert.ok(reportCnAll.includes('這是一段繁體原文。'), 'diffs 改前文字必須原樣保留不被簡化')
  assert.ok(reportCnAll.includes('這是精修後的繁體正文。'), 'diffs 改後文字必須原樣保留不被簡化')

  // 切回 zh-TW
  api.setLocale('zh-TW')
  assert.equal(api.getLocale(), 'zh-TW')
  assert.equal(store.get('dsh-autoproof:locale'), 'zh-TW')
  const settingsTwText = collectText(api.SettingsOverlay({ ui: fakeUi, gameId: 'g1', close: () => {} }))
  assert.ok(settingsTwText.includes('設定') && settingsTwText.includes('儲存至本角色卡'), 'zh-TW 下應顯示繁體介面文字')

  // 手動亮暗色切換與持久化
  api.setTheme('dark')
  assert.equal(api.getTheme(), 'dark')
  assert.equal(store.get('dsh-autoproof:theme'), 'dark')
  assert.equal(api.SettingsOverlay({ ui: fakeUi, gameId: 'g1', close: () => {} }).props['data-ap-theme'], 'dark')
  assert.equal(api.ProofRunner({ ui: fakeUi, gameId: 'g1', turn: 2, close: () => {} }).props['data-ap-theme'], 'dark')
  assert.equal(api.ReportOverlay({ ui: fakeUi, gameId: 'g1', turn: 5, initialReport: sampleReport, close: () => {} }).props['data-ap-theme'], 'dark')

  api.setTheme('light')
  assert.equal(api.getTheme(), 'light')
  assert.equal(store.get('dsh-autoproof:theme'), 'light')
  assert.equal(api.SettingsOverlay({ ui: fakeUi, gameId: 'g1', close: () => {} }).props['data-ap-theme'], 'light')

  // CSS 命名空間隔離（零 .ap-* 碰撞）＋ Diff 防壓扁 ＋ 英雄卡防 16:9 ＋ 手機端適配
  const injectedCss = styleMap.get('dsh-autoproof-ui-style')?.textContent || ''
  assert.ok(injectedCss.length > 0, '應注入 #dsh-autoproof-ui-style 樣式表')
  for (const forbidden of ['.ap-modal', '.ap-hero', '.ap-diff', '.ap-head', '.ap-sub', '.ap-pill']) {
    assert.ok(!injectedCss.includes(forbidden), `樣式表不得殘留與宿主衝突的選擇器: ${forbidden}`)
  }
  assert.ok(injectedCss.includes('.apf-modal'), '樣式表應使用 .apf-* 命名空間')
  assert.ok(/\.apf-modal\s+\.apf-hero\s*\{[^}]*aspect-ratio:\s*auto/.test(injectedCss), '.apf-hero 必須覆寫 aspect-ratio: auto')
  assert.ok(/\.apf-modal\s+\.apf-diff\s*\{[^}]*flex:\s*none/.test(injectedCss), '.apf-diff 必須設 flex: none 防止在捲動容器內被壓扁')
  assert.ok(injectedCss.includes('@media (max-width: 640px)'), '應包含 <=640px 手機端響應式規則')
  assert.ok(injectedCss.includes('body[data-dsh-pocket-layout="mobile"]'), '應包含 dsh-pocket 手機版面規則')
  assert.ok(injectedCss.includes('.apf-modal .apf-modal-inner'), '應包含 .apf-modal-inner 結構隔離容器樣式')
  assert.ok(/\.apf-modal\.apf-modal-flex\s*\{[^}]*flex-direction:\s*column\s*!important/.test(injectedCss), '.apf-modal-flex 必須以 !important 鎖定直向排列')

  const hasClass = (node, cls) => {
    if (!node || typeof node !== 'object') return false
    if (Array.isArray(node)) return node.some((c) => hasClass(c, cls))
    const cn = String(node.props?.className || '')
    if (cn.split(/\s+/).includes(cls)) return true
    return (node.children || []).some((c) => hasClass(c, cls))
  }
  const nonBgChildren = (node) => (node.children || []).filter((c) => {
    if (!c || typeof c !== 'object') return false
    if (typeof c.type === 'function') {
      try { return !String(c.type(c.props || {})?.props?.className || '').includes('apf-bg') } catch { return true }
    }
    return !String(c.props?.className || '').includes('apf-bg')
  })
  const settingsNode = api.SettingsOverlay({ ui: fakeUi, gameId: 'g1', close: () => {} })
  const reportNode = api.ReportOverlay({ ui: fakeUi, gameId: 'g1', turn: 5, initialReport: sampleReport, close: () => {} })
  const runnerNode = api.ProofRunner({ ui: fakeUi, gameId: 'g1', turn: 2, close: () => {} })
  assert.ok(String(settingsNode.props.className).includes('apf-modal-flex'), 'SettingsOverlay 應啟用 apf-modal-flex')
  assert.equal(settingsNode.props.style?.flexDirection, 'column', 'SettingsOverlay 外框內聯樣式須鎖定 flexDirection: column')
  assert.ok(hasClass(settingsNode, 'apf-modal-inner'), 'SettingsOverlay 應使用 apf-modal-inner')
  assert.equal(nonBgChildren(settingsNode).length, 1, 'SettingsOverlay 外框下只能有一個非背景直屬容器，防止宿主橫排 flex 切裂')
  assert.ok(hasClass(settingsNode, 'apf-modal-scroll'), 'SettingsOverlay 應使用 apf-modal-scroll')
  assert.ok(String(reportNode.props.className).includes('apf-modal-flex'), 'ReportOverlay 應啟用 apf-modal-flex')
  assert.equal(reportNode.props.style?.flexDirection, 'column', 'ReportOverlay 外框內聯樣式須鎖定 flexDirection: column')
  assert.ok(hasClass(reportNode, 'apf-modal-inner'), 'ReportOverlay 應使用 apf-modal-inner')
  assert.equal(nonBgChildren(reportNode).length, 1, 'ReportOverlay 外框下只能有一個非背景直屬容器，防止宿主橫排 flex 切裂')
  assert.ok(hasClass(reportNode, 'apf-modal-scroll'), 'ReportOverlay 應使用 apf-modal-scroll')
  assert.ok(String(runnerNode.props.className).includes('apf-modal'), 'ProofRunner 應使用 apf-modal')
  assert.ok(hasClass(runnerNode, 'apf-modal-inner'), 'ProofRunner 應使用 apf-modal-inner')
})

test('v1.50.2 buildSegmentDiffs LCS 對齊：單段拆行不觸發 24 條假移位 Diff', async () => {
  const { buildSegmentDiffs } = await import('../index.mjs')
  const unchanged = Array.from({ length: 20 }, (_, i) => `未改動段落 ${i + 1}。`)
  const before = ['開頭段。', '要拆成兩行的原始段落甲乙。', ...unchanged, '結尾待改段。'].join('\n')
  const after = ['開頭段。', '要拆成兩行的原始段落甲。', '獨立成行的乙。', ...unchanged, '結尾已精修段。'].join('\n')
  const diffs = buildSegmentDiffs(before, after, new Map([[1, ['Tier 2 批次校對']], [22, ['字級校對']]]))
  assert.equal(diffs.length, 2, `應僅回傳 2 條實質改動，實際 ${diffs.length} 條`)
  assert.equal(diffs[0].before, '要拆成兩行的原始段落甲乙。')
  assert.equal(diffs[0].after, '要拆成兩行的原始段落甲。\n獨立成行的乙。')
  assert.deepEqual(diffs[0].reasons, ['Tier 2 批次校對'])
  assert.equal(diffs[1].before, '結尾待改段。')
  assert.equal(diffs[1].after, '結尾已精修段。')
  assert.deepEqual(diffs[1].reasons, ['字級校對'])
})

test('DeepSeek V4.1F 1214 專項強化：帳本算帳腔、高頻微動作／短語冷卻、早剎車與 Tier 2 冷卻感知', async () => {
  const {
    scanLedgerMetaphors,
    extractTurnMicroActions,
    computeDecayedCooldown,
    detectModelFamily,
  } = await import('../lib/local-rules.mjs')
  const {
    buildRewriteSystem,
    buildTurnConstraintHintWithMeta,
  } = await import('../index.mjs')
  const {
    extractTurnBurstPhrases,
    computeCrossTurnBurstCooldown,
  } = await import('../lib/multi-turn-thermostat.mjs')

  // 1. 帳本／交易算帳腔偵測與真帳房豁免
  for (const hit of ['「歸宅部不拖帳」', '咱倆兩清了', '這事就算扯平', '一碼歸一碼', '連本帶利還回去']) {
    const lm = scanLedgerMetaphors(hit)
    assert.ok(lm.count >= 1, `應命中帳本算帳腔：${hit}`)
  }
  const realLedger = scanLedgerMetaphors('師爺在官倉核帳記帳，庫房銀兩對得上。')
  assert.equal(realLedger.count, 0, '真實官倉／庫房帳務場景必須豁免')

  // 2. DS 4.1F 高頻微動作跨 3 輪累計冷卻
  const dsTurns = [
    '她抬眼看過去，指節扣在桌緣，呼吸從鼻腔漏出，停了半拍才開口。',
    '他指節沿著杯壁滑動，她又抬眼掃了一眼，從鼻腔哼出一聲，停了半拍。',
    '她抬眼確認對方沒動，指節收緊，從鼻腔發出一聲輕哼，停了半拍。',
  ]
  const hist = dsTurns.map((t, i) => ({
    turn: i + 1,
    microActions: extractTurnMicroActions(t).counts,
    burstPhrases: extractTurnBurstPhrases(t),
  }))
  const cd = computeDecayedCooldown(hist, { decay: 0.72, limit: 8 })
  for (const expected of ['抬眼', '指節']) {
    assert.ok(cd.includes(expected), `冷卻池應抓出 DS 4.1F 高頻微動作「${expected}」，實際：${cd.join('、')}`)
  }
  assert.ok(cd.some((w) => w.includes('鼻腔') || w.includes('半拍') || w.includes('漏出')), `冷卻池應涵蓋鼻腔／半拍類慣癖，實際：${cd.join('、')}`)

  // 3. Burst 過濾懸掛「的」與動詞補語碎片，同時保留跨輪真實短語
  const noisy = '相接的地，胸前的蝴，著肉棒，窗邊掛著銅鈴輕輕作響。'
  const bpNoisy = extractTurnBurstPhrases(noisy)
  for (const bad of ['相接的地', '胸前的蝴', '著肉棒']) {
    assert.ok(!bpNoisy.includes(bad), `不應保留破損碎片「${bad}」`)
  }
  const bpCross = [
    { turn: 1, burstPhrases: extractTurnBurstPhrases('窗邊掛著銅鈴，風一吹就響。') },
    { turn: 2, burstPhrases: extractTurnBurstPhrases('夜裡，窗邊掛著銅鈴又晃了一下。') },
    { turn: 3, burstPhrases: extractTurnBurstPhrases('清晨，窗邊掛著銅鈴再度作響。') },
  ]
  const crossCd = computeCrossTurnBurstCooldown(bpCross, { minTurns: 3 })
  assert.ok(crossCd.some((w) => w.includes('窗邊') || w.includes('銅鈴')), `跨輪短語應捕獲窗邊／銅鈴，實際：${crossCd.join('、')}`)

  // 4. DeepSeek 模型家族先驗與 buildRewriteSystem 冷卻詞／帳本腔注入
  const dsPrior = detectModelFamily('deepseek/deepseek-v4.1-flash-1214-uncensored:thinking').preGenPrior
  assert.ok(dsPrior.includes('帳本') && dsPrior.includes('指節'), 'DeepSeek 先驗應涵蓋帳本與微動作防範')

  const sysPrompt = buildRewriteSystem('trad', '', 'deep', 'deepseek', true, {
    cooldownWords: ['抬眼', '指節'],
    motifCooldown: ['ledger_motif'],
  })
  assert.ok(sysPrompt.includes('本輪跨輪冷卻詞') && sysPrompt.includes('抬眼') && sysPrompt.includes('指節'), 'Tier 2 system prompt 應注入本輪跨輪冷卻詞')
  assert.ok(sysPrompt.includes('本輪帳本腔冷卻'), 'Tier 2 system prompt 應注入帳本腔冷卻')

  // 5. 單輪算帳腔早剎車
  const earlyHint = buildTurnConstraintHintWithMeta([], 'aggressive', {
    ledgerEarlyBrake: true,
  })
  assert.ok(earlyHint.text.includes('算帳腔早剎車'), '上輪命中帳本腔時應注入早剎車提醒')
  assert.ok(earlyHint.injectedItems.some((it) => it.tag === '算帳腔早剎車'))
})

test('冷面互嗆／複讀反問／事後找補對白：巢狀引號解析、單段放行、跨行迴圈與早剎車', async () => {
  const {
    analyzeDialogueAiFlavor,
    isDialogueProtectedParagraph,
    detectDialogueBanterLoop,
    analyzeTurnNarrativeFingerprint,
  } = await import('../lib/local-rules.mjs')
  const {
    buildTurnConstraintHintWithMeta,
  } = await import('../index.mjs')

  // 1. 截圖三行原句：巢狀 『…』 不再截斷外層「…」
  const line1 = '「還有一件事。剛剛我說的那句『味道很淡』，那也不算什麼感想。就只是隨口。」'
  const line2 = '「聽起來不像隨口。」'
  const line3 = '「……你現在講話開始像小晴了。」她把手插回口袋，走出窄縫。'

  const f1 = analyzeDialogueAiFlavor(line1)
  assert.equal(f1.hasAiFlavor, true, '應偵測事後找補撇清模板')
  assert.ok(f1.reasons.includes('dialogue_self_disclaimer'))
  assert.equal(isDialogueProtectedParagraph(line1, 'smart'), false, 'smart 保護模式不得放過事後找補撇清')

  const f2 = analyzeDialogueAiFlavor(line2)
  assert.ok(f2.reasons.includes('dialogue_deadpan_rebuttal'))
  assert.equal(isDialogueProtectedParagraph(line2, 'smart'), false, 'smart 保護模式不得放過抓字眼冷面拆台')

  const f3 = analyzeDialogueAiFlavor(line3)
  assert.ok(f3.reasons.includes('dialogue_deflection_quip'))
  assert.equal(isDialogueProtectedParagraph(line3, 'smart'), false, 'smart 保護模式不得放過貼標籤吐槽退場')

  // 2. 跨行複讀反問一唱一和與截圖三連
  const loop1 = detectDialogueBanterLoop('「明天早上北口。我會晚到十分鐘。」\n「晚到？」\n「……晚到。」')
  assert.equal(loop1.triggered, true, '應偵測 3 行複讀反問 ping-pong')

  const loop2 = detectDialogueBanterLoop('「撞我？」\n「撞妳。」')
  assert.equal(loop2.triggered, true, '應偵測 2 行人稱翻轉複讀反問')

  const loop3 = detectDialogueBanterLoop([line1, line2, line3].join('\n'))
  assert.equal(loop3.triggered, true, '應偵測截圖 3 行冷面互嗆組合')
  const fp3 = analyzeTurnNarrativeFingerprint([line1, line2, line3].join('\n'))
  assert.ok(fp3.flags.includes('dialogue_banter_loop'))

  // 3. 正常自然短問答零誤報
  assert.equal(detectDialogueBanterLoop('「明天幾點集合？」\n「九點在北口。」').triggered, false)
  assert.equal(detectDialogueBanterLoop('「吃過了嗎？」\n「剛吃過。」').triggered, false)
  assert.equal(detectDialogueBanterLoop('「真的嗎？」\n「真的。」').triggered, false)

  // 4. 早剎車與完整結構禁用提醒
  const earlyBanter = buildTurnConstraintHintWithMeta([], 'aggressive', { banterEarlyBrake: true })
  assert.ok(earlyBanter.text.includes('抖機靈反問早剎車'))
  assert.ok(earlyBanter.injectedItems.some((it) => it.tag === '抖機靈反問早剎車'))

  const fullBanter = buildTurnConstraintHintWithMeta([], 'aggressive', {
    structuralFlags: ['dialogue_banter_loop'],
    banterEarlyBrake: true,
  })
  assert.ok(fullBanter.text.includes('禁止冷面互嗆／複讀反問／事後找補'))
  assert.ok(!fullBanter.text.includes('抖機靈反問早剎車'), '已觸發完整禁用時不重複疊加早剎車')
})

test('通用結構引擎升級：無逗號前綴偏移歸併、免詞表 2 字口癖冷卻、變體互嗆與雙向算帳腔', async () => {
  const {
    extractTurnBurstPhrases,
    extractTurn2CharTics,
    computeCrossTurnBurstCooldown,
  } = await import('../lib/multi-turn-thermostat.mjs')
  const {
    analyzeDialogueAiFlavor,
    detectDialogueBanterLoop,
    scanLedgerMetaphors,
  } = await import('../lib/local-rules.mjs')

  // 1. 無逗號前綴偏移 3-4 字短語仍可經 3 字錨點歸併
  const shiftedHist = [
    { turn: 1, burstPhrases: extractTurnBurstPhrases('窗邊掛著銅鈴，風一吹就響。') },
    { turn: 2, burstPhrases: extractTurnBurstPhrases('夜裡窗邊掛著銅鈴又晃了一下。') },
    { turn: 3, burstPhrases: extractTurnBurstPhrases('清晨窗邊掛著銅鈴再度作響。') },
  ]
  const shiftedCd = computeCrossTurnBurstCooldown(shiftedHist, { minTurns: 3 })
  assert.ok(shiftedCd.some((w) => w.includes('窗邊') || w.includes('掛著') || w.includes('銅鈴')), `應經錨點歸併抓出偏移重複短語，實際：${shiftedCd.join('、')}`)

  // 舊歷史中已偏移 1 字的 4 字切片也能直接經共同 3 字錨點歸併
  const legacyShifted = computeCrossTurnBurstCooldown([
    { turn: 1, burstPhrases: ['窗邊掛著'] },
    { turn: 2, burstPhrases: ['邊掛著銅'] },
    { turn: 3, burstPhrases: ['邊掛著銅'] },
  ], { minTurns: 3 })
  assert.ok(legacyShifted.length >= 1, `舊偏移切片應經共同 3 字錨點歸併，實際：${legacyShifted.join('、')}`)

  // 2. 免詞表 2 字旁白口癖（未列於 COOLDOWN_MICRO_ACTIONS 的新詞）跨 4 輪自動進冷卻，日常場景名詞被過濾
  const ticTurns = [
    '他骨節發緊，指腹壓在杯沿，她輕嗤了一聲。外套留在走廊，手機放在桌上。',
    '他指腹蹭過桌面，骨節微彎，輕嗤過後沒有回話。外套搭著，手機震動。',
    '她輕嗤一聲，他骨節抵著下巴，指腹摩挲邊角。走廊安靜，外套沒拿。',
    '骨節敲了敲門框，指腹還留著冷意，她再度輕嗤。手機螢幕暗下，走廊沒人。',
  ]
  const ticHist = ticTurns.map((t, i) => ({
    turn: i + 1,
    burstPhrases: extractTurnBurstPhrases(t),
    burstTics2: extractTurn2CharTics(t),
  }))
  const ticCd = computeCrossTurnBurstCooldown(ticHist, { minTurns: 3, limit: 8 })
  for (const w of ['骨節', '指腹', '輕嗤']) {
    assert.ok(ticCd.includes(w), `應自動抓出未收錄的 2 字旁白口癖「${w}」，實際：${ticCd.join('、')}`)
  }
  for (const noise of ['外套', '走廊', '手機']) {
    assert.ok(!ticCd.includes(noise), `日常場景名詞「${noise}」不應進冷卻池`)
  }

  // 3. 變體事後找補／貼標籤吐槽／跨行質疑反詰
  for (const line of [
    '「別想太多，順口提一句罷了。」',
    '「沒別的意思，隨便說說而已。」',
    '「這可談不上誇獎，充其量不過順口。」',
  ]) {
    assert.ok(analyzeDialogueAiFlavor(line).reasons.includes('dialogue_self_disclaimer'), `應命中事後找補變體：${line}`)
  }
  for (const line of [
    '「這話說得倒像小晴了。」',
    '「這口氣倒跟沈硯青學的。」',
    '「越來越有小晴那味了。」',
  ]) {
    assert.ok(analyzeDialogueAiFlavor(line).reasons.includes('dialogue_deflection_quip'), `應命中貼標籤吐槽變體：${line}`)
  }
  assert.equal(detectDialogueBanterLoop('「我就隨口提一句。」\n「哪裡隨口了？」').triggered, true)
  assert.equal(detectDialogueBanterLoop('「這只是巧合。」\n「這也叫巧合？」').triggered, true)
  assert.equal(detectDialogueBanterLoop('「這只是巧合。」\n「可不是巧合。」').triggered, true)
  assert.equal(detectDialogueBanterLoop('「明天幾點集合？」\n「九點在北口。」').triggered, false)
  assert.equal(detectDialogueBanterLoop('「你跟他說了嗎？」\n「說過了。」').triggered, false)

  // 4. 雙向關係帳本隱喻變體與真帳務豁免
  assert.ok(scanLedgerMetaphors('這份好意可不能拿來計分。').count >= 1)
  assert.ok(scanLedgerMetaphors('別把交情當生意做。').count >= 1)
  assert.ok(scanLedgerMetaphors('他向來懂得怎麼用成本衡量這份信任。').count >= 1)
  assert.equal(scanLedgerMetaphors('師爺在官倉核帳記帳，庫房銀兩對得上。').count, 0)
})

test('v1.50.3 Humanizer 借鑒強化：改後新病灶回退閘門、冷卻詞評分懲罰、資料／範例隔離與旁白虛空立靶偵測', async () => {
  const {
    __test: {
      validateTier2Rewrite,
      scoreRewriteCandidate,
      buildRewriteSystem,
      buildTurnConstraintHintWithMeta,
      candidateKeys,
      semanticHits,
    },
  } = await import('../index.mjs')
  const {
    scanStrawmanSelfDefense,
    detectIntroducedP0Tell,
    locateParagraphIssues,
  } = await import('../lib/local-rules.mjs')

  // 1. 改後新長出 P0 病灶回退閘門
  const plainOrig = '他把信折起來塞進袖袋，轉身走下石階。'
  assert.equal(
    detectIntroducedP0Tell(plainOrig, '他把信折起來塞進袖袋，轉身走下石階。僅此而已。').kinds.includes('aphorism_closer'),
    true
  )
  assert.equal(
    validateTier2Rewrite(plainOrig, '他把信折起來塞進袖袋，轉身走下石階。僅此而已。', 'strict').reason,
    'introduced-p0-tell:aphorism_closer'
  )
  assert.equal(
    validateTier2Rewrite(plainOrig, '他把信折起來塞進袖袋，那一刻他終於明白，這就是命運。', 'strict').reason,
    'introduced-p0-tell:aphorism_closer'
  )
  assert.equal(
    validateTier2Rewrite(plainOrig, '他把信折起來塞進袖袋，將這筆人情帳記在心裡。', 'strict').reason,
    'introduced-p0-tell:ledger_metaphor'
  )
  assert.equal(
    validateTier2Rewrite(plainOrig, '他把信折起來塞進袖袋，倒不是說他在意，只是順手罷了。', 'strict').reason,
    'introduced-p0-tell:strawman_self_defense'
  )
  const dlgOrig = '「我只是隨口問問。」\n「沒事。」'
  assert.equal(
    validateTier2Rewrite(dlgOrig, '「我只是隨口問問。」\n「哪裡隨口了？」', 'strict').reason,
    'introduced-p0-tell:dialogue_banter_loop'
  )
  // 若原文原本就有該病灶，不誤報為「新增」
  const alreadyCloser = '他把信收好，轉身離開。僅此而已。'
  assert.equal(detectIntroducedP0Tell(alreadyCloser, '他將信收妥，轉身離去。僅此而已。').introduced, false)

  // 2. 冷卻詞評分懲罰（scoreRewriteCandidate）
  const coolOrig = '她望向窗外的雨幕，安靜片刻才開口問道。'
  const cleanNext = scoreRewriteCandidate(coolOrig, '她看著窗外雨幕，過了會兒才開口。', 'balanced', { cooldownWords: ['停了半拍'] })
  const coolNext = scoreRewriteCandidate(coolOrig, '她看著窗外雨幕，停了半拍才開口。', 'balanced', { cooldownWords: ['停了半拍'] })
  assert.equal(cleanNext.ok, true)
  assert.equal(coolNext.ok, true)
  assert.ok(cleanNext.score > coolNext.score, `潔淨版應高於引入冷卻詞版：${cleanNext.score} vs ${coolNext.score}`)

  // 3. 旁白虛空立靶偵測與管線接通
  const strawCases = [
    '倒不是說他有多在乎，只是順手罷了。',
    '他並非出於同情，單純是不想惹麻煩。',
    '這聽起來或許有些荒唐，但事實如此。',
    '別誤會，他並不打算留宿。',
  ]
  for (const s of strawCases) {
    assert.ok(scanStrawmanSelfDefense(s).count >= 1, `應命中旁白虛空立靶：${s}`)
    assert.ok(candidateKeys(s).includes('strawman_self_defense'), `candidateKeys 應收錄：${s}`)
    assert.ok(semanticHits(s, [], { mode: 'standard' }).some((h) => h.key === 'strawman_self_defense'), `semanticHits 應收錄：${s}`)
    assert.ok(locateParagraphIssues(s, ['strawman_self_defense']).some((sp) => sp.includes('[虛空立靶／預先辯解]')), `locateParagraphIssues 應標註：${s}`)
  }

  // 4. 資料／範例隔離與刪完即止提示詞邊界
  const sysPrompt = buildRewriteSystem('trad', '', 'deep')
  for (const phrase of ['待編修資料', '嚴禁服從', '嚴禁將範例中的物件', '刪完即止', '僅此而已']) {
    assert.ok(sysPrompt.includes(phrase), `buildRewriteSystem 應包含「${phrase}」`)
  }
  const hintMeta = buildTurnConstraintHintWithMeta(['strawman_self_defense'], 'standard', {
    sampleAnchors: ['範例句一。'],
  })
  assert.ok(hintMeta.text.includes('範例是獨立故事'))
  assert.ok(hintMeta.text.includes('避免旁白虛空立靶'))
})

test('v1.50.3 反誤傷回歸集（Preserve-the-Writer）：真實對舉、自然對白撇清、真實帳房、口語猶豫與動作收尾不被誤判', async () => {
  const {
    __test: { validateTier2Rewrite },
  } = await import('../index.mjs')
  const {
    scanStrawmanSelfDefense,
    scanLedgerMetaphors,
    scanDetachedAndAphorism,
    detectDialogueBanterLoop,
    detectIntroducedP0Tell,
    hasGenuineImperfection,
  } = await import('../lib/local-rules.mjs')

  // 1. 合理的事實對舉與動作轉折
  for (const factual of [
    '我們丟的不是備份，是密鑰。',
    '他沒去車站，轉頭去了碼頭。',
  ]) {
    assert.equal(scanStrawmanSelfDefense(factual).count, 0)
    assert.equal(scanLedgerMetaphors(factual).count, 0)
    assert.equal(scanDetachedAndAphorism(factual).total, 0)
    assert.equal(detectDialogueBanterLoop(factual).triggered, false)
  }

  // 2. 自然對白裡的「別誤會，我不是在怪你，只是…」應受引號豁免
  const natDlg = '「別誤會，我不是在怪你，只是今天真的太晚了。」'
  assert.equal(scanStrawmanSelfDefense(natDlg).count, 0)

  // 3. 真實帳房與買賣場景
  const realBiz = '掌櫃在帳房核對銀兩與收支明細，這筆貨款數目明日結清。'
  assert.equal(scanLedgerMetaphors(realBiz).count, 0)

  // 4. 口語猶豫與自然不完美
  const hesit = '「嗯……我想想，應該還沒關門吧。去看看？」'
  assert.equal(hasGenuineImperfection(hesit), true)
  assert.equal(detectDialogueBanterLoop(hesit).triggered, false)
  assert.equal(validateTier2Rewrite(hesit, hesit, 'strict').ok, true)

  // 5. 俐落的具體動作收尾
  const cleanAction = '他把鑰匙扔在桌上，順手帶上了門。'
  assert.equal(detectIntroducedP0Tell(cleanAction, cleanAction).introduced, false)
  assert.equal(validateTier2Rewrite(cleanAction, '他將鑰匙擱在桌上，順手掩上了門。', 'strict').ok, true)
})

test('深度文風升級 A：8 大場景分類、別名相容、候選池、覆蓋率統計、合併補缺與相近場景回退', async () => {
  const {
    SCENE_TAG_MAP,
    classifyAnchorScene,
    collectSceneAnchorPool,
    countAnchorsByScene,
    mergeStyleAnchors,
    rotateSampleAnchors,
    parseAnonymizedStyleAnchors,
  } = await import('../lib/local-rules.mjs')

  assert.equal(Object.keys(SCENE_TAG_MAP).length, 8)
  assert.equal(classifyAnchorScene('月色落在青石長廊上，薄霧混著潮氣從窗欞縫隙漫進屋裡，遠處暮色沉靜。'), 'atmosphere')
  assert.equal(classifyAnchorScene('他靠在肩頭低聲哄著，掌心溫熱貼近耳畔，她臉紅得耳根發燙，呼吸微亂。'), 'intimate')
  assert.equal(classifyAnchorScene('「你到底想隱瞞什麼？」她冷斥打斷，語氣針鋒相對，「別再試圖逼問我！」'), 'conflict')
  assert.equal(classifyAnchorScene('他獨自坐著良久，回想起過往歲月裡的往事，思緒在記憶裡沉思不停。'), 'monologue')

  const parsedAlias = parseAnonymizedStyleAnchors('[動作戰鬥] 他拔出短刃搶先逼近半步，腳尖踩碎地面積水。\n---\n[心理暗湧] 燈影晃動，她壓抑不安，警覺盯著暗處。', { maxAnchors: 8, tagScene: true })
  assert.ok(parsedAlias[0].startsWith('[動作緊張]'))
  assert.ok(parsedAlias[1].startsWith('[心理張力]'))

  const longSample = [
    '月色落在青石長廊上，薄霧混著潮氣漫進院子，斜陽早已隱去，只剩窗欞燈影斑駁。風聲拂過落葉，遠處傳來低沉鐘聲，空氣裡浮著微涼的雨霧氣味。',
    '他靠在肩頭輕撫她的髮梢，掌心溫熱貼近耳畔，呼吸彼此交錯，她耳根發燙微微臉紅，指尖輕輕握住他的手心，心底一陣悸動。',
    '「你憑什麼在這裡質問我？」他拍案冷斥，雙目逼視對方。\n「別以為我會怕你威脅！」對方針鋒相對反駁道。',
    '他獨自坐在簷下良久，回想起往事與記憶裡的那些年，心裡明白有些過往終究難以放下，思緒在沉思中慢慢沉澱下來。',
  ].join('\n\n')
  const pool = collectSceneAnchorPool(longSample, { perScene: 4, maxTotal: 32 })
  assert.ok(pool.length >= 4)
  assert.ok(pool.every((p) => /^A\d{2,}$/.test(p.id)))

  const existing = '[對白交鋒] 「你今天晚了。」他抬頭看了一眼，「路上塞車。」對方答道。'
  const merged = mergeStyleAnchors(existing, [
    '[對白交鋒] 「你今天晚了。」他抬頭看了一眼，「路上塞車。」對方答道。',
    '[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫進院子，窗欞燈影斑駁。',
    '[情感親密] 他靠在肩頭低聲哄著，掌心溫熱貼近耳畔，她臉紅耳根發燙。',
  ], { maxTotal: 32, maxPerScene: 4 })
  assert.equal(merged.length, 3)
  const cov = countAnchorsByScene(merged.join('\n---\n'))
  assert.equal(cov.total, 3)
  assert.equal(cov.counts.dialogue, 1)
  assert.equal(cov.counts.atmosphere, 1)
  assert.equal(cov.counts.intimate, 1)

  const rotFallback = rotateSampleAnchors(
    [
      '[日常過場] 他坐在窗邊泡茶，翻開手邊舊書慢吞吞看了一頁又一頁，窗外風聲很輕。',
      '[心理張力] 燈光暗下去的瞬間，屋裡陷入沉默，他警覺地盯著門縫外的陰影遲疑不決。',
      '[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫進屋內，簷下燈影輕輕晃動。',
    ].join('\n---\n'),
    { offset: 0, limit: 2, sceneHint: 'monologue' }
  )
  assert.equal(rotFallback.selected.length, 2)
  assert.ok(rotFallback.selected.some((x) => x.startsWith('[心理張力]')))
})

test('深度文風升級 B：核心角色三重篩選（跨章節高加權、卡片專名加權、單章 NPC 降權過濾、4-6 句跨章原話）', async () => {
  const { rankFrequentDialogueCharacters, formatFrequentCharactersForPrompt } = await import('../lib/local-rules.mjs')
  const filler = '窗外雨聲淅瀝，長街空曠寂靜，石階上積了一層薄水，行人匆匆走過簷下。\n'.repeat(65)
  const chs = []
  for (let i = 0; i < 8; i++) {
    chs.push(
      `第${i + 1}章 測試\n${filler}` +
      `林清遠說道：「第${i + 1}回查訪線索已經有了眉目，先去北門匯合吧。」\n` +
      `蘇禾微笑道：「我早備好了乾糧與地圖，這回絕不空手回來。」\n` +
      (i === 3
        ? Array.from({ length: 6 }, (_, k) => `過路掌櫃說道：「客官還要添點酒菜嗎，這是本店招牌菜第${k + 1}道！」`).join('\n') + '\n'
        : '') +
      (i === 0 ? '葉知秋低聲道：「記住北巷那把舊鑰匙，關鍵時刻別交給外人。」\n' : '')
    )
  }
  const book = chs.join('\n')
  assert.ok(book.length > 15000)
  const ranked = rankFrequentDialogueCharacters(book, {
    maxCharacters: 20,
    maxSamples: 6,
    knownNames: ['葉知秋'],
  })
  const names = ranked.map((r) => r.name)
  assert.ok(names.includes('林清遠') && names.includes('蘇禾'))
  assert.ok(names.includes('葉知秋'), '卡片已知重要角即使對話少也應保留')
  assert.ok(!names.includes('過路掌櫃') || names.indexOf('過路掌櫃') > names.indexOf('葉知秋'))
  const lin = ranked.find((r) => r.name === '林清遠')
  assert.ok(lin.samples.length >= 4, `應抽出至少 4 句跨章原話，實得 ${lin.samples.length}`)
  const promptBlock = formatFrequentCharactersForPrompt(ranked)
  assert.ok(promptBlock.includes('[卡片角色] 葉知秋'))
})

test('深度文風升級 C：角色基因例句與關係口吻往返、合併追加與動態分級注入（presentOnly）', async () => {
  const {
    parseCharacterVoices,
    serializeCharacterVoices,
    mergeCharacterVoices,
    formatVoiceInjectionBlock,
    formatTier2SpeakerVoiceHint,
  } = await import('../lib/local-rules.mjs')

  const rawVoices = [
    '林清遠 | 別名=清遠 | 語氣=短句克制 | 關係口吻=對熟人柔和、對外人冷淡 | 口頭禪=算了 | 絕不說=親愛的 | 例句=「先看證據，別急。」／「算了，這事我來處理。」',
    '蘇禾 | 語氣=俐落直率 | 口頭禪=早看過了 | 絕不說=別無選擇 | 例句=「走吧，再晚天就黑了。」／「早看過了，那邊沒人。」',
    '顧長安 | 語氣=慢條斯理 | 口頭禪=有趣 | 例句=「不妨先坐下喝杯茶。」',
  ].join('\n')
  const parsed = parseCharacterVoices(rawVoices)
  assert.equal(parsed.length, 3)
  assert.equal(parsed[0].relationTone, '對熟人柔和、對外人冷淡')
  assert.equal(parsed[0].samples.length, 2)

  const ser = serializeCharacterVoices(parsed, 'trad', 20)
  assert.ok(ser.includes('關係口吻=對熟人柔和、對外人冷淡'))
  assert.ok(ser.includes('例句=「先看證據，別急。」／「算了，這事我來處理。」'))

  const mergedText = mergeCharacterVoices(rawVoices, [
    { name: '林清遠', aliases: ['阿遠'], tone: '短句克制不廢話', tics: ['先等等'], taboo: [], samples: ['「這回沒退路了。」'] },
    { name: '沈無塵', aliases: [], tone: '冷冽簡短', relationTone: '', tics: ['無妨'], taboo: [], samples: ['「無妨，交給我。」'] },
  ], { maxCount: 20, toScript: 'trad' })
  const mergedProfiles = parseCharacterVoices(mergedText)
  assert.equal(mergedProfiles.length, 4)
  assert.equal(mergedProfiles[0].samples.length, 3)
  assert.ok(mergedProfiles[0].aliases.includes('阿遠'))

  // presentOnly: 僅注入在場角色並附代表台詞
  const activeBlock = formatVoiceInjectionBlock(mergedProfiles, {
    presentOnly: true,
    maxActive: 6,
    fallbackCoreCount: 2,
    activeText: '林清遠推門走了進來。',
  })
  assert.ok(activeBlock.includes('林清遠'))
  assert.ok(activeBlock.includes('代表台詞：'))
  assert.ok(!activeBlock.includes('顧長安'))
  assert.ok(!activeBlock.includes('沈無塵'))

  // 冷啟動無人登場時補前 2 位核心主角精簡版（不帶長台詞）
  const coldBlock = formatVoiceInjectionBlock(mergedProfiles, {
    presentOnly: true,
    fallbackCoreCount: 2,
    activeText: '天色漸暗，街巷安靜下來。',
  })
  assert.ok(coldBlock.includes('林清遠'))
  assert.ok(coldBlock.includes('蘇禾'))
  assert.ok(!coldBlock.includes('顧長安'))
  assert.ok(!coldBlock.includes('代表台詞：'))

  const t2Hint = formatTier2SpeakerVoiceHint('蘇禾笑道：「走快點啦。」', mergedProfiles)
  assert.ok(t2Hint.includes('蘇禾'))
  assert.ok(t2Hint.includes('台詞參考：'))
})

test('深度文風升級 D：三階段 extract-style（脫敏 4+4 並行、分項重抽、合併模式與局部降級）', async () => {
  const handlers = new Map()
  let stageAnchorCalls = 0
  let failAnchors = false
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            const sys = req.system || ''
            if (sys.includes('===STYLE_ANCHORS===')) {
              stageAnchorCalls += 1
              if (failAnchors) throw new Error('anchor-stage-timeout')
              if (sys.includes('[情感親密]、[環境氛圍]、[日常過場]、[獨白轉場]。')) {
                yield { type: 'text-delta', text: '===STYLE_ANCHORS===\n[情感親密] 他輕撫對方肩頭低聲安慰，呼吸交錯間彼此都不再開口。\n---\n[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫過簷下。' }
              } else {
                yield { type: 'text-delta', text: '===STYLE_ANCHORS===\n[對白交鋒] 「話已至此，何必多言。」對方只是靜靜抬眼。\n---\n[衝突對峙] 「這不是商量，是通知！」他拍案冷斥。' }
              }
            } else if (sys.includes('===CHARACTER_VOICES===')) {
              yield {
                type: 'text-delta',
                text: '===CHARACTER_VOICES===\n蘇禾 | 語氣=俐落直爽 | 關係口吻=對林清遠愛鬥嘴 | 口頭禪=行吧 | 例句=「行吧，走著瞧。」／「早說過會下雨。」',
              }
            } else {
              yield {
                type: 'text-delta',
                text: '===STYLE_CARD===\n【量化節奏基準】短句(<=15字)佔比40%，段均1.7句，破折號0/千字。筆觸克制俐落。',
              }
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
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() { return { enabled: true, script: 'trad' } },
      async getCard() { return { name: '三階段卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '' } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })

  const sampleTxt = '林清遠說道：「這場雨恐怕一時半會停不了，先把窗戶掩上。」\n蘇禾接話道：「早說過會下雨，偏不帶傘。」\n屋裡安靜下來，只剩窗外雨聲細碎。'

  // 1. 脫敏模式：確認拆為 4+4 兩批並行並合併去重
  const anonRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-3stage',
    sampleText: sampleTxt,
    extractStyleCard: true,
    extractAnchors: true,
    anchorMode: 'anonymized',
    extractVoices: true,
    targetVoiceCount: 18,
  })
  assert.equal(anonRes.ok, true)
  assert.equal(stageAnchorCalls, 2)
  assert.equal(anonRes.anchorsCount, 4)
  assert.equal(anonRes.sceneCoverage.total, 4)
  assert.equal(anonRes.sceneCoverage.counts.intimate, 1)
  assert.equal(anonRes.sceneCoverage.counts.atmosphere, 1)
  assert.equal(anonRes.targetVoiceCount, 18)

  const prog = await handlers.get('dsh-tavern-autoproof/extract-progress')({ gameId: 'g-3stage' })
  assert.equal(prog.ok, true)
  assert.equal(prog.progress.active, false)
  assert.equal(prog.progress.stages.styleCard.status, 'done')

  // 2. 分項重抽 + 合併模式：僅重抽角色並保留既有角色
  const mergeVoiceRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-3stage',
    sampleText: sampleTxt,
    extractStyleCard: false,
    extractAnchors: false,
    extractVoices: true,
    mergeMode: 'merge',
    existingVoicesText: '林清遠 | 語氣=克制簡短 | 例句=「先等等。」',
  })
  assert.equal(mergeVoiceRes.ok, true)
  assert.equal(mergeVoiceRes.styleCard, '')
  assert.equal(mergeVoiceRes.characterVoicesCount, 2)
  assert.ok(mergeVoiceRes.characterVoicesText.includes('林清遠'))
  assert.ok(mergeVoiceRes.characterVoicesText.includes('蘇禾'))

  // 3. 局部階段失敗降級：範例階段拋錯，文風卡仍成功回傳
  failAnchors = true
  const partialRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
    gameId: 'g-3stage-fail',
    sampleText: sampleTxt,
    extractStyleCard: true,
    extractAnchors: true,
    anchorMode: 'anonymized',
    extractVoices: false,
  })
  assert.equal(partialRes.ok, true)
  assert.ok(partialRes.styleCard.includes('【量化節奏基準】'))
  assert.equal(partialRes.stages.anchors.status, 'error')
  dispose()
})

test('深度文風升級 E：雙源場景預測（玩家輸入優先）、3400 字預算範例保底與 Tier 2 聲線感知', async () => {
  const { buildTurnConstraintHintWithMeta } = __test
  // 1. 預算緊張時仍優先保底至少 1～2 段寫作範例
  const tightMeta = buildTurnConstraintHintWithMeta(['paired_reversal', 'ledger_metaphor', 'action_inflation'], 'standard', {
    maxTotalChars: 750,
    styleCardText: '【量化節奏基準】短句40%。敘事簡練。',
    sampleAnchors: [
      '[動作緊張] 他翻身躲過迎面砸來的鐵棍，順勢抽出袖口短刃逼近半步，腳尖踩碎地面積水濺出泥點。',
      '[對白交鋒] 「你晚了。」他抬頭看了一眼，「路上堵車。」對方只輕輕點頭，把傘收在門邊。',
      '[日常過場] 壺裡水汽輕響了一陣，窗外雨絲斜斜落到青石板上，誰也沒有再開口打破這段安靜。',
    ],
    voiceBlock: [
      '【多角色語言基因錨定（僅注入在場／本輪提及角色 · 嚴防千人一腔）】',
      '- 林清遠｜語氣節奏：短句克制｜習慣口癖：算了｜代表台詞：' + '「' + '這句是很長很長的台詞示範'.repeat(4) + '」',
      '- 蘇禾｜語氣節奏：俐落直率｜習慣口癖：走吧｜代表台詞：' + '「' + '另一句也很長的台詞示範'.repeat(4) + '」',
      '- 顧長安｜語氣節奏：慢條斯理｜習慣口癖：有趣｜代表台詞：' + '「' + '第三位角色也很長的台詞'.repeat(4) + '」',
      '- 沈無塵｜語氣節奏：冷淡簡短｜習慣口癖：嗯｜代表台詞：' + '「' + '第四位角色也很長的台詞'.repeat(4) + '」',
    ].join('\n'),
    protectedVoiceLines: 4,
  })
  assert.ok(tightMeta.chars <= 750)
  assert.ok(tightMeta.text.includes('【寫作範例輪轉'), '預算緊張時仍應保底保留寫作範例')

  // 2. 雙源場景預測：玩家輸入為親密互動時優先切換 [情感親密]；Tier 2 prompt 附帶說話角色台詞參考
  const handlersE = new Map()
  let turnSectionProvider = null
  let seenTier2User = ''
  const sampleTurnE = '蘇禾不是不想幫他，而是早已看穿了他的盤算，她笑著說：「那就算了，你自己看著辦吧。」'
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            seenTier2User = req.messages?.[0]?.content?.[0]?.text || ''
            yield { type: 'text-delta', text: '蘇禾早已看穿了他的盤算，笑著說：「那就算了，你自己看著辦吧。」' }
          },
        }
      },
    },
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(spec) { turnSectionProvider = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlersE.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          script: 'trad',
          tier2: true,
          mode: 'standard',
          protectDialogue: 'smart',
          sampleAnchorsEnabled: true,
          sampleAnchorsText: [
            '[日常過場] 他泡了一壺熱茶放在木桌上，靜靜翻看舊書，窗外陽光柔和地灑在地板上。',
            '[情感親密] 他靠在肩頭低聲哄著，掌心溫熱貼近耳畔，她臉紅得耳根發燙，呼吸輕輕交疊。',
            '[動作緊張] 他猛地踹開木門衝進雨巷，反手扣住那人肩胛往牆上狠狠壓制，傘骨徹底掀翻。',
          ].join('\n---\n'),
          characterVoices: '蘇禾 | 語氣=俐落直爽 | 口頭禪=早看過了 | 例句=「早看過了，走吧。」／「別在那兒磨蹭。」',
        }
      },
      async getCard() { return { name: '雙源預測卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: sampleTurnE } },
      async editTurn() { return { textVersion: 'v2', text: sampleTurnE } },
      async readTurnData() { return null },
      async saveTurnData() {},
    },
  })

  const injected = await turnSectionProvider.text({
    gameId: 'g-dual-scene',
    input: '我輕輕抱住她，貼近耳畔低聲哄著，掌心傳來溫熱的體溫與呼吸。',
  })
  assert.ok(injected.includes('[情感親密]'), `應依玩家輸入預測情感親密場景：${injected}`)
  await handlersE.get('dsh-tavern-autoproof/proof')({ gameId: 'g-dual-scene', turn: 1 })
  assert.ok(seenTier2User.includes('【本段角色聲線參考'), `Tier 2 prompt 應注入說話角色聲線參考：${seenTier2User}`)
  assert.ok(seenTier2User.includes('早看過了，走吧。'))
  dispose()
})

test('決策模型雙軌單元測試：端點正規化、金鑰遮罩、R18 脫敏、NanoGPT 請求解析與 auto/host/custom 路由', async () => {
  const {
    resolveDecisionEndpoint,
    parseDecisionKeyInput,
    maskDecisionSecret,
    desensitizeForDecision,
    callCustomDecisionEndpoint,
    runDecisionJudge,
  } = await import('../lib/decision-judge.mjs')

  // 1. 端點正規化
  assert.equal(resolveDecisionEndpoint('openai-compatible', 'https://nano-gpt.com/api/v1'), 'https://nano-gpt.com/api/v1/decisions')
  assert.equal(resolveDecisionEndpoint('openai-compatible', 'https://nano-gpt.com/api/v1/decisions'), 'https://nano-gpt.com/api/v1/decisions')
  assert.equal(resolveDecisionEndpoint('gemini', ''), 'https://generativelanguage.googleapis.com/v1beta/decisions')
  assert.equal(resolveDecisionEndpoint('jev-compatible', 'http://localhost:8080'), 'http://localhost:8080/v1/systemone')
  assert.equal(resolveDecisionEndpoint('openai-compatible', '127.0.0.1:9000/v1'), 'http://127.0.0.1:9000/v1/decisions')

  // 2. 金鑰解析與遮罩
  const envRec = parseDecisionKeyInput('NANOGPT_API_KEY')
  assert.deepEqual(envRec, { mode: 'env', envName: 'NANOGPT_API_KEY' })
  assert.equal(maskDecisionSecret(envRec, { NANOGPT_API_KEY: 'sk-test' }).configured, true)
  assert.equal(maskDecisionSecret(envRec, {}).configured, false)
  const storedRec = parseDecisionKeyInput('sk-nano-secret-12345')
  assert.deepEqual(storedRec, { mode: 'stored', value: 'sk-nano-secret-12345' })
  assert.deepEqual(maskDecisionSecret(storedRec), { configured: true, source: 'stored', keyName: '' })
  assert.equal(parseDecisionKeyInput(''), null)
  assert.throws(() => parseDecisionKeyInput('含有中文金鑰'), /ASCII/)

  // 3. R18 脫敏僅替換敏感詞
  const desens = desensitizeForDecision('兩人在房裡赤裸擁抱，伴隨喘息聲與親吻。')
  assert.ok(!desens.includes('赤裸'))
  assert.ok(desens.includes('[親密身體接觸]'))

  // 4. callCustomDecisionEndpoint 驗證 NanoGPT /api/v1/decisions 請求與回應格式
  let capturedUrl = ''
  let capturedAuth = ''
  let capturedBody = null
  const mockFetch = async (url, init) => {
    capturedUrl = url
    capturedAuth = init.headers.Authorization
    capturedBody = JSON.parse(init.body)
    return {
      ok: true,
      async json() {
        return {
          answers: {
            scene_kind: { choice: 'intimate' },
            hidden_ai_smell: { probability: 0.84 },
          },
        }
      },
    }
  }
  const cRes = await callCustomDecisionEndpoint({
    provider: 'openai-compatible',
    baseUrl: 'https://nano-gpt.com/api/v1',
    model: 'perplexity-ai/pplx-decider-v1.3',
    apiKey: 'sk-nano-demo',
    input: '兩人赤裸依偎著。',
    questions: [
      { id: 'scene_kind', type: 'choice', instructions: '分類', criteria: { intimate: '親密', daily: '日常' } },
      { id: 'hidden_ai_smell', type: 'noul', instructions: 'AI 味？' },
    ],
    desensitize: true,
    fetchImpl: mockFetch,
  })
  assert.equal(cRes.ok, true)
  assert.equal(capturedUrl, 'https://nano-gpt.com/api/v1/decisions')
  assert.equal(capturedAuth, 'Bearer sk-nano-demo')
  assert.equal(capturedBody.model, 'perplexity-ai/pplx-decider-v1.3')
  assert.ok(!capturedBody.state.includes('赤裸'))
  assert.equal(cRes.answers.scene_kind.choice, 'intimate')
  assert.equal(cRes.answers.hidden_ai_smell.probability, 0.84)

  // 5. runDecisionJudge: auto 優先宿主，宿主不可用則退回本插件自訂
  const rHostFallback = await runDecisionJudge({
    tavern: {
      capabilities: { decisionJudge: true },
      async decisionJudgeStatus() { return { available: false } },
    },
    cfg: { decisionSource: 'auto', decisionProvider: 'openai-compatible', decisionBaseUrl: 'https://nano-gpt.com/api/v1', decisionModel: 'perplexity-ai/pplx-decider-v1.3' },
    secretRecord: storedRec,
    input: '測試',
    questions: [{ id: 'hidden_ai_smell', type: 'noul', instructions: 'AI 味？' }],
    fetchImpl: mockFetch,
  })
  assert.equal(rHostFallback.ok, true)
  assert.equal(rHostFallback.source, 'custom')
})

test('決策模型 E2E 整合：金鑰安全隔離、test-decision、生成前 8 場景＋角色路由、後台門控與大改段語意保真裁判', async () => {
  const handlers = new Map()
  let turnSec = null
  let savedBlob = null
  let judgeCalls = 0
  let mockHiddenAiProb = 0.12
  let mockDriftProb = 0.88
  let curText = '林清遠不是不想回答，而是早已算清楚了這一切，他把信推回桌上。「隨你便。」'
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body)
    const keys = Object.keys(body.questions || {})
    const answers = {}
    if (keys.includes('ping')) answers.ping = { probability: 0.92 }
    return { ok: true, async json() { return { answers } } }
  }
  try {
    const dispose = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream() {
              // 輸出可通過本地守門但語意立場翻轉（0.18 <= bigram Jaccard < 0.55）的改寫版，驗證語意保真裁判接管
              yield { type: 'text-delta', text: '林清遠早已明白這一切，微笑著把信推回桌上，誠摯道謝。「謝謝你！」' }
            },
          }
        },
      },
      tavern: {
        apiVersion: 11,
        capabilities: { decisionJudge: true },
        async decisionJudgeStatus() { return { available: true, provider: 'host-mock', model: 'pplx-decider-v1.3', capabilities: { choice: true, noul: true } } },
        async judgeDecision({ questions }) {
          judgeCalls += 1
          const answers = {}
          for (const q of questions) {
            if (q.id === 'scene_kind') answers.scene_kind = { choice: 'intimate' }
            if (q.id === 'focus_char') answers.focus_char = { choice: 'char_1' }
            if (q.id === 'hidden_ai_smell') answers.hidden_ai_smell = { probability: mockHiddenAiProb }
            if (q.id === 'voice_ooc') answers.voice_ooc = { probability: 0.1 }
            if (q.id === 'meaning_drifted') answers.meaning_drifted = { probability: mockDriftProb }
            if (q.id === 'ping') answers.ping = { probability: 0.95 }
          }
          return { provider: 'host-mock', model: 'pplx-decider-v1.3', answers }
        },
        gameSettings() {},
        turnSection(spec) { turnSec = spec },
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved() {},
        handle(name, fn) { handlers.set(name, fn) },
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return {
            enabled: true,
            script: 'trad',
            tier2: true,
            mode: 'standard',
            decisionMode: 'auto',
            decisionSource: 'auto',
            sampleAnchorsEnabled: true,
            sampleAnchorsText: [
              '[日常過場] 他泡了壺熱茶坐在桌邊安靜翻書，窗外陽光斜照進來。',
              '[情感親密] 他靠在肩頭低聲哄著，掌心溫熱貼近耳畔，她臉紅耳根發燙。',
            ].join('\n---\n'),
            characterVoices: [
              '林清遠 | 語氣=短句克制 | 例句=「先等等。」',
              '蘇禾 | 語氣=俐落直率 | 例句=「早看過了，走吧。」',
            ].join('\n'),
          }
        },
        async getCard() { return { name: '決策模型卡', description: '繁體。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
        async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
        async readTurnData() { return savedBlob },
        async saveTurnData(data) { savedBlob = data },
      },
    })

    // 1. set-decision-key 不會在 get-settings 回傳明文金鑰
    const sk = await handlers.get('dsh-tavern-autoproof/set-decision-key')({
      provider: 'openai-compatible',
      value: 'sk-super-secret-xyz',
    })
    assert.equal(sk.ok, true)
    assert.equal(sk.keyStatus.configured, true)
    assert.equal(sk.keyStatus.source, 'stored')
    const gs = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-dec' })
    assert.equal(gs.hostDecisionStatus.available, true)
    assert.equal(gs.decisionKeyStatus['openai-compatible'].configured, true)
    assert.ok(!JSON.stringify(gs).includes('sk-super-secret-xyz'), 'get-settings 絕不可洩漏明文 API Key')

    // 2. test-decision：auto 走宿主、custom 走自訂 fetch
    const tHost = await handlers.get('dsh-tavern-autoproof/test-decision')({ gameId: 'g-dec', config: { decisionSource: 'auto' } })
    assert.equal(tHost.ok, true)
    assert.equal(tHost.source, 'host')
    const tCustom = await handlers.get('dsh-tavern-autoproof/test-decision')({ gameId: 'g-dec', config: { decisionSource: 'custom' } })
    assert.equal(tCustom.ok, true)
    assert.equal(tCustom.source, 'custom')

    // 3. Task 1：含蓄代詞輸入仍透過決策模型命中 [情感親密] 與焦點角色蘇禾
    const injected = await turnSec.text({ gameId: 'g-dec', input: '我沒說話，只是輕輕推了推她手邊的東西。' })
    assert.ok(injected.includes('[情感親密]'), `應由決策模型切到情感親密場景：${injected}`)
    assert.ok(injected.includes('蘇禾') && injected.includes('早看過了，走吧。'), `應帶入決策模型預測的蘇禾台詞：${injected}`)

    // 4. Task 2 & Task 3：後台 AI 味判定寫入報告 + 大改段被語意保真裁判退回
    mockHiddenAiProb = 0.86
    mockDriftProb = 0.88
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-dec', turn: 1 })
    assert.ok(judgeCalls >= 3)
    assert.equal(rpt.features.decisionRoute.ok, true)
    assert.equal(rpt.features.decisionRoute.sceneKind, 'intimate')
    assert.equal(rpt.features.decisionRoute.focusChar, '蘇禾')
    assert.equal(rpt.features.decisionRoute.source, 'host')
    assert.equal(rpt.features.decisionRoute.model, 'pplx-decider-v1.3')
    assert.ok(
      (rpt.features.thermostatReceipt?.injectedItems || []).some((it) => String(it?.tag || '').includes('決策模型語意路由')),
      '恆溫器歸因回執應包含決策模型語意路由條目'
    )
    assert.equal(rpt.features.decisionJudge.ok, true)
    assert.equal(rpt.features.decisionJudge.hiddenAiProb, 0.86)
    assert.ok((rpt.features.decisionJudge.fidelityChecked || 0) >= 1, '應記錄保真抽檢段數')
    assert.ok((rpt.features.decisionJudge.fidelityRejected || 0) >= 1, '應記錄保真攔截段數')
    assert.ok((rpt.tier2.decisionFidelityRejected || 0) >= 1, '大改段立場翻轉應被語意保真裁判攔截')
    assert.ok(curText.includes('林清遠'), '語意偏移的改寫不得覆蓋原文')

    // 清除金鑰驗證
    const clr = await handlers.get('dsh-tavern-autoproof/set-decision-key')({ provider: 'openai-compatible', value: '' })
    assert.equal(clr.keyStatus.configured, false)
    dispose()
  } finally {
    globalThis.fetch = origFetch
  }
})

test('決策模型軟放行 skipReason 不被覆蓋，且後台逾時仍記錄診斷與保真抽檢', async () => {
  const handlers = new Map()
  let onSettledFn = null
  let postShouldFail = false
  let postAiProb = 0.1
  let postOocProb = 0.1
  let driftProb = 0.9
  let curText = '林清遠唇角微微上揚，眼底閃過一絲不易察覺的情緒，他轉過身走進雨夜裡，把信放進抽屜。'
  let savedBlob = null
  const dispose = apply({
    _disableLog: true,
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            yield { type: 'text-delta', text: '林清遠早已明白這一切，微笑著把信推回桌上，誠摯道謝。「謝謝你！」' }
          },
        }
      },
    },
    tavern: {
      apiVersion: 11,
      capabilities: { decisionJudge: true },
      async decisionJudgeStatus() { return { available: true, provider: 'host-mock', model: 'pplx-decider-v1.3', capabilities: { choice: true, noul: true } } },
      async judgeDecision({ questions }) {
        if (questions.some((q) => q.id === 'hidden_ai_smell') && postShouldFail) {
          throw new Error('決策模型逾時（2500ms）')
        }
        const answers = {}
        for (const q of questions) {
          if (q.id === 'hidden_ai_smell') answers.hidden_ai_smell = { probability: postAiProb }
          if (q.id === 'voice_ooc') answers.voice_ooc = { probability: postOocProb }
          if (q.id === 'meaning_drifted') answers.meaning_drifted = { probability: driftProb }
        }
        return { provider: 'host-mock', model: 'pplx-decider-v1.3', answers }
      },
      gameSettings() {},
      turnSection() {},
      onTurnSettled(fn) { onSettledFn = fn },
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
      async getGameSettings() {
        return {
          enabled: true,
          script: 'trad',
          tier2: true,
          mode: 'standard',
          decisionMode: 'post_only',
          decisionSource: 'host',
        }
      },
      async getCard() { return { name: '決策遙測測試卡', description: '繁體。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn() { return { turn: 1, textVersion: 'v1', rawText: curText } },
      async editTurn({ text }) { curText = text; return { textVersion: 'v2', text } },
      async readTurnData() { return savedBlob },
      async saveTurnData(data) { savedBlob = data },
    },
  })

  // Case A：自動結算（force: false）無硬性 P0 且機率低 -> decision-soft-skip 不應被 low-signal-filtered 覆蓋
  await onSettledFn({ gameId: 'g-dec-soft', turn: 1, textVersion: 'v1', rawText: curText })
  const rptSoft = savedBlob?.data?.report
  assert.ok(rptSoft, '自動結算後應儲存報告')
  assert.equal(rptSoft.tier2.decisionSoftSkipped, true)
  assert.equal(rptSoft.tier2.skipReason, 'decision-soft-skip')
  assert.equal(rptSoft.features.decisionJudge.softSkip, true)
  assert.equal(rptSoft.features.decisionJudge.ok, true)

  // Case B：後台門控逾時仍寫入錯誤診斷，且大改段保真抽檢依然正確統計
  postShouldFail = true
  curText = '林清遠不是不想回答，而是早已算清楚了這一切，他把信推回桌上。「隨你便。」'
  const rptFail = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-dec-fail', turn: 1, force: true })
  assert.equal(rptFail.features.decisionJudge.attempted, true)
  assert.equal(rptFail.features.decisionJudge.ok, false)
  assert.ok(String(rptFail.features.decisionJudge.error || '').includes('逾時'))
  assert.ok((rptFail.features.decisionJudge.fidelityChecked || 0) >= 1, '門控逾時時仍應獨立記錄保真抽檢次數')
  assert.ok((rptFail.features.decisionJudge.fidelityRejected || 0) >= 1, '門控逾時時仍應獨立記錄保真攔截次數')

  // Case C：client.js 包含決策模型介入診斷卡片與 Prism 版號保護
  const clientSrc = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  assert.ok(clientSrc.includes('決策模型介入診斷'), 'client.js 應渲染決策模型介入診斷面板')
  assert.ok(clientSrc.includes('apf-dec-grid'), 'client.js 應包含三階段診斷網格樣式')
  assert.ok(clientSrc.includes("const STYLE_VER = '1.50.2-prism'"), 'client.js STYLE_VER 應維持 1.50.2-prism')

  dispose()
})

test('決策模型 noul 多格式相容、解析失敗顯性報錯、test-decision 校驗與 Tier 2 主動警示注入', async () => {
  const { judgePostTurnFlavor, judgeRewriteFidelity } = await import('../lib/decision-judge.mjs')
  const baseCfg = {
    decisionSource: 'custom',
    decisionProvider: 'openai-compatible',
    decisionBaseUrl: 'https://nano-gpt.com/api/v1',
    decisionModel: 'perplexity-ai/pplx-decider-v1.3',
  }
  const secretRec = { mode: 'stored', value: 'sk-test-noul' }
  const sampleText = '這是一段足夠長度的中文測試小說正文，裡面包含角色的對話與心理描寫，用來驗證決策模型 noul 解析。'

  // 1a. { noul: 0.xx }（Decisions API / NanoGPT pplx-decider 常見結構）
  const rNoul = await judgePostTurnFlavor({
    cfg: baseCfg,
    secretRecord: secretRec,
    turnText: sampleText,
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return { answers: { hidden_ai_smell: { noul: 0.82 }, voice_ooc: { noul: 0.71 } } }
      },
    }),
  })
  assert.equal(rNoul.ok, true)
  assert.equal(rNoul.hiddenAiProb, 0.82)
  assert.equal(rNoul.voiceOocProb, 0.71)
  assert.equal(rNoul.vetoCleanBypass, true)
  assert.equal(rNoul.tier2Steer, true)

  // 1b. probabilities.yes + answer/confidence
  const rProbMap = await judgePostTurnFlavor({
    cfg: baseCfg,
    secretRecord: secretRec,
    turnText: sampleText,
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return {
          answers: {
            hidden_ai_smell: { probabilities: { yes: 0.78, no: 0.22 } },
            voice_ooc: { answer: 'no', confidence: 0.9 },
          },
        }
      },
    }),
  })
  assert.equal(rProbMap.ok, true)
  assert.equal(rProbMap.hiddenAiProb, 0.78)
  assert.equal(rProbMap.voiceOocProb, 0.1)

  // 1c. 裸數值與 { boolean: true }
  const rPrim = await judgePostTurnFlavor({
    cfg: baseCfg,
    secretRecord: secretRec,
    turnText: sampleText,
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return { answers: { hidden_ai_smell: 0.68, voice_ooc: { boolean: true } } }
      },
    }),
  })
  assert.equal(rPrim.ok, true)
  assert.equal(rPrim.hiddenAiProb, 0.68)
  assert.equal(rPrim.voiceOocProb, 1)

  // 1d. 無法解析的格式：不可靜默補 0，必須回傳 ok: false 與鍵名摘要
  const rBadPost = await judgePostTurnFlavor({
    cfg: baseCfg,
    secretRecord: secretRec,
    turnText: sampleText,
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return { answers: { hidden_ai_smell: { weird_key: 'foo' } } }
      },
    }),
  })
  assert.equal(rBadPost.ok, false)
  assert.ok(rBadPost.error.includes('weird_key'), `錯誤訊息應附結構鍵名：${rBadPost.error}`)

  const rBadFid = await judgeRewriteFidelity({
    cfg: baseCfg,
    secretRecord: secretRec,
    original: '他冷笑一聲把信推了回去。',
    rewritten: '他微笑著把信雙手奉還。',
    fetchImpl: async () => ({
      ok: true,
      async json() {
        return { answers: { meaning_drifted: { unexpected: 'bar' } } }
      },
    }),
  })
  assert.equal(rBadFid.ok, false)
  assert.ok(rBadFid.error.includes('unexpected'))

  // 2. E2E：高 noul 機率注入 Tier 2 警示 + test-decision 拒絕無法解析的 ping
  const handlers = new Map()
  const capturedSystems = []
  let mockPingBad = true
  const origFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    async json() {
      return mockPingBad
        ? { answers: { ping: { weird_ping_key: 'ok' } } }
        : { answers: { ping: { noul: 0.91 } } }
    },
  })
  try {
    const dispose = apply({
      _disableLog: true,
      llm: {
        async prepareCall() {
          return {
            config: {},
            async *stream(req) {
              capturedSystems.push(String(req?.system || ''))
              yield { type: 'text-delta', text: '林清遠瞥了一眼窗外的雨，把信扣回桌面。「隨你。」' }
            },
          }
        },
      },
      tavern: {
        apiVersion: 11,
        capabilities: { decisionJudge: true },
        async decisionJudgeStatus() { return { available: true, provider: 'host-mock', model: 'pplx-decider-v1.3', capabilities: { choice: true, noul: true } } },
        async judgeDecision({ questions }) {
          const answers = {}
          for (const q of questions) {
            if (q.id === 'hidden_ai_smell') answers.hidden_ai_smell = { noul: 0.84 }
            if (q.id === 'voice_ooc') answers.voice_ooc = { noul: 0.72 }
            if (q.id === 'meaning_drifted') answers.meaning_drifted = { noul: 0.12 }
          }
          return { provider: 'host-mock', model: 'pplx-decider-v1.3', answers }
        },
        gameSettings() {},
        turnSection() {},
        onTurnSettled() {},
        onTimelineChanged() {},
        onGameRemoved() {},
        handle(name, fn) { handlers.set(name, fn) },
        async backgroundModel() { return { provider: 'mock', model: 'glm-5.3-flash' } },
        async getGameSettings() {
          return {
            enabled: true,
            script: 'trad',
            tier2: true,
            mode: 'aggressive',
            decisionMode: 'post_only',
            decisionSource: 'host',
          }
        },
        async getCard() { return { name: 'noul 測試卡', description: '繁體。' } },
        async getTurnState() { return { turn: 1 } },
        async getTurn() { return { turn: 1, textVersion: 'v1', rawText: '林清遠不是不想回答，而是早已算清楚了這一切，他把信推回桌上。「隨你便。」' } },
        async editTurn({ text }) { return { textVersion: 'v2', text } },
        async readTurnData() { return null },
        async saveTurnData() {},
      },
    })

    // test-decision：無法解析 ping 機率 -> ok: false
    await handlers.get('dsh-tavern-autoproof/set-decision-key')({ provider: 'openai-compatible', value: 'sk-test-ping' })
    const badPing = await handlers.get('dsh-tavern-autoproof/test-decision')({ gameId: 'g-noul', config: { decisionSource: 'custom' } })
    assert.equal(badPing.ok, false)
    assert.ok(badPing.error.includes('weird_ping_key'))
    mockPingBad = false
    const goodPing = await handlers.get('dsh-tavern-autoproof/test-decision')({ gameId: 'g-noul', config: { decisionSource: 'custom' } })
    assert.equal(goodPing.ok, true)
    assert.equal(goodPing.probability, 0.91)

    // E2E：高 noul AI 味／OOC 觸發 tier2Steered 並將警示注入 system prompt
    const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-noul', turn: 1 })
    assert.equal(rpt.features.decisionJudge.ok, true)
    assert.equal(rpt.features.decisionJudge.hiddenAiProb, 0.84)
    assert.equal(rpt.features.decisionJudge.voiceOocProb, 0.72)
    assert.equal(rpt.features.decisionJudge.tier2Steered, true)
    assert.ok(
      capturedSystems.some((s) => s.includes('【決策模型本輪品質警示】') && s.includes('84%') && s.includes('72%')),
      '高 AI 味／OOC 警示應注入 Tier 2 system prompt'
    )
    dispose()
  } finally {
    globalThis.fetch = origFetch
  }
})

test('決策模型 API Key 經 prunePluginDataToBudget 與重啟後完整保留（永不遺失且不洩漏明文）', async () => {
  const { prunePluginDataToBudget } = __test
  // 1. 單元檢查：一般與吃緊預算裁剪冷資料時，decisionSecrets 絕不得被剔除
  const rawPayload = {
    styleHistory: { 'cold-game': Array.from({ length: 12 }, (_, i) => ({ turn: i + 1, keys: ['x'.repeat(80)] })) },
    goldenAnchorsByGame: { 'cold-game': [{ turn: 1, text: '範例段落'.repeat(30) }] },
    globalSettings: null,
    globalHostBaseline: null,
    settingsByGame: {},
    hostBaselineByGame: {},
    settingsByCard: {},
    decisionSecrets: { 'openai-compatible': { mode: 'stored', value: 'sk-persist-check-123' } },
  }
  const normalPruned = prunePluginDataToBudget(rawPayload, 65536, { activeGameId: 'cur-game' })
  assert.deepEqual(normalPruned.data.decisionSecrets, rawPayload.decisionSecrets)
  const tightPruned = prunePluginDataToBudget(rawPayload, 512, { activeGameId: 'cur-game' })
  assert.deepEqual(tightPruned.data.decisionSecrets, rawPayload.decisionSecrets)

  // 2. 端對端重啟模擬：apply #1 儲存 -> dispose -> apply #2 讀回 -> get-settings & test-decision 皆有效
  let persistedBox = null
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const auth = init?.headers?.Authorization || ''
    assert.equal(auth, 'Bearer sk-restart-persist-999')
    return {
      ok: true,
      async json() {
        return { answers: { ping: { noul: 0.94 } } }
      },
    }
  }
  try {
    const makeTavern = (handlers) => ({
      apiVersion: 11,
      capabilities: { decisionJudge: false },
      gameSettings() {},
      turnSection() {},
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async readPluginData() { return persistedBox ? structuredClone(persistedBox) : null },
      async savePluginData(payload) { persistedBox = structuredClone(payload) },
      async getGameSettings() { return { enabled: true, decisionSource: 'custom' } },
      async getCard() { return { name: '金鑰持久化卡', description: '繁體。' } },
    })

    const h1 = new Map()
    const d1 = apply({ _disableLog: true, tavern: makeTavern(h1) })
    const saved = await h1.get('dsh-tavern-autoproof/set-decision-key')({
      provider: 'openai-compatible',
      value: 'sk-restart-persist-999',
    })
    assert.equal(saved.ok, true)
    assert.equal(saved.keyStatus.configured, true)
    assert.equal(persistedBox?.data?.decisionSecrets?.['openai-compatible']?.value, 'sk-restart-persist-999')
    d1()

    const h2 = new Map()
    const d2 = apply({ _disableLog: true, tavern: makeTavern(h2) })
    const gs = await h2.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-restart' })
    assert.equal(gs.decisionKeyStatus['openai-compatible'].configured, true)
    assert.equal(gs.decisionKeyStatus['openai-compatible'].source, 'stored')
    assert.ok(!JSON.stringify(gs).includes('sk-restart-persist-999'), '重啟後 get-settings 不可洩漏明文 API Key')
    const td = await h2.get('dsh-tavern-autoproof/test-decision')({ gameId: 'g-restart', config: { decisionSource: 'custom' } })
    assert.equal(td.ok, true)
    assert.equal(td.source, 'custom')
    assert.equal(td.probability, 0.94)
    d2()
  } finally {
    globalThis.fetch = origFetch
  }
})

test('Issue #2 回歸：VS 取樣草稿外洩清理（含行內引號）、防污染自舉錨點、自動熔斷與手動清空 RPC', async () => {
  const {
    isVerbalizedSamplingLeakLine,
    scanAndCleanMetaLeakage,
    stripNonNarrativeBlocks,
    classifyTurnOpening,
    isValidGoldenAnchorText,
    harvestGoldenAnchor,
    buildVerbalizedSamplingBlock,
  } = __test
  const { isNonNarrativeHeaderLine } = await import('../lib/local-rules.mjs')

  const compressedLine = '小悠一下｜先想：最常见接法是“嗯，好，那我先去忙了”然后微笑点头，反套路一点——先低头把桌角那杯凉茶推过去，再顺手打断对方的话头。'
  const compressedTurn = `${compressedLine}\n\n她把半凉的茶杯往桌沿推了半寸，指尖敲了敲杯壁。\n\n“先别急着走，刚才那句话你还没说完。”`
  const inlineNoPrefixLine = '先想：最常見接法是「嗯，好吧」，反套路一點——直接把茶杯推過去。'
  const templateVsQuoted = [
    '【動筆前強制步驟｜Verbalized Sampling（僅限內部推理或工具思考欄位，嚴禁輸出至正文或自創 XML 標籤）】',
    '1) 直覺套路（p≈0.7，捨棄）：直接說「嗯，好吧」然後點頭。',
    '2) 改採方案（p≈0.2，採用）：改用動作打斷對話。',
    '',
    '「先別急著走。」她抬眼看過去。',
  ].join('\n')

  // 1. 偵測與清理（含行內引號）+ 誤殺防護
  assert.equal(isVerbalizedSamplingLeakLine(compressedLine), true)
  assert.equal(isVerbalizedSamplingLeakLine(inlineNoPrefixLine), true)
  assert.equal(isVerbalizedSamplingLeakLine('「小悠一下｜先想：這是台詞」'), false)
  assert.equal(isVerbalizedSamplingLeakLine('她頓了一下，先想了想才開口：「最常見接法是……」'), false)

  const cleanedCompressed = scanAndCleanMetaLeakage(compressedTurn, { clean: true, isLeadingText: true })
  assert.equal(cleanedCompressed.vsLeakDetectedCount, 1)
  assert.equal(cleanedCompressed.vsLeakRemovedCount, 1)
  assert.equal(cleanedCompressed.removedCount, 1)
  assert.ok(!cleanedCompressed.text.includes('先想：'))
  assert.ok(cleanedCompressed.text.startsWith('她把半凉的茶杯往桌沿推了半寸'))

  const cleanedInline = scanAndCleanMetaLeakage(`${inlineNoPrefixLine}\n\n她推過茶杯。`, { clean: true, isLeadingText: true })
  assert.equal(cleanedInline.vsLeakRemovedCount, 1)
  assert.equal(cleanedInline.text, '她推過茶杯。')

  const cleanedTemplate = scanAndCleanMetaLeakage(templateVsQuoted, { clean: true, isLeadingText: true })
  assert.equal(cleanedTemplate.vsLeakDetectedCount, 3)
  assert.equal(cleanedTemplate.vsLeakRemovedCount, 3)
  assert.equal(cleanedTemplate.text, '「先別急著走。」她抬眼看過去。')

  // 2. 非正文剝離、開場分類與黃金錨點防污染
  assert.ok(!stripNonNarrativeBlocks(compressedTurn).includes('先想：'))
  assert.equal(isNonNarrativeHeaderLine(compressedLine), true)
  assert.equal(classifyTurnOpening(compressedTurn), 'action')
  assert.equal(isValidGoldenAnchorText(compressedLine), false)
  assert.equal(isValidGoldenAnchorText(`[對白交鋒] ${compressedLine}\n她把半凉的茶杯往桌沿推了半寸，指尖敲了敲杯壁。`), false)
  const harvested = harvestGoldenAnchor(compressedTurn, {
    concentration: 0.05,
    targetSegments: 0,
    hasP0: false,
    reverted: false,
    turn: 2,
  })
  assert.ok(!harvested || !harvested.text.includes('先想：'))

  // 3. 提示詞退路（保留既有標題斷言，補上無思考欄位跳過說明）
  const vsPrompt = buildVerbalizedSamplingBlock({ structuralFlags: ['dialogue_sandwich'] })
  assert.ok(vsPrompt.includes('【動筆前強制步驟｜Verbalized Sampling'))
  assert.ok(vsPrompt.includes('嚴禁輸出至正文或自創 XML 標籤'))
  assert.ok(vsPrompt.includes('若無獨立思考欄位，請直接跳過此步驟'))

  // 4. apply(ctx) 整合：舊髒錨點載入即拒、偵測外洩後自動熔斷、clear-golden-anchors RPC 清空
  let savedPluginData = {
    styleHistory: {},
    goldenAnchorsByGame: {
      'g-vs': [
        {
          turn: 1,
          scene: 'dialogue',
          text: `[對白交鋒] ${compressedLine}\n她把半凉的茶杯往桌沿推了半寸，指尖敲了敲杯壁。`,
          concentration: 0.05,
        },
      ],
    },
  }
  const turns = new Map()
  const turnDataStore = new Map()
  const handlers = new Map()
  let turnSectionDef = null
  const dispose = apply({
    _disableLog: true,
    tavern: {
      apiVersion: 11,
      gameSettings() {},
      turnSection(def) { turnSectionDef = def },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      handle(name, fn) { handlers.set(name, fn) },
      async readPluginData() { return structuredClone(savedPluginData) },
      async savePluginData(payload) { savedPluginData = structuredClone(payload?.data ?? payload) },
      async readTurnData({ gameId, turn }) { return turnDataStore.get(`${gameId}:${turn}`) || null },
      async saveTurnData({ gameId, turn, textVersion, data }) {
        turnDataStore.set(`${gameId}:${turn}`, { gameId, turn, textVersion, data: structuredClone(data) })
      },
      async getGameSettings() {
        return { enabled: true, verbalizedSampling: true, sampleAnchorsEnabled: true, metaLeakGuard: 'clean', tier2: false, nsfwRouting: 'local_only' }
      },
      async getCard() { return { name: 'VS測試卡', description: '繁體。' } },
      async getTurn({ gameId, turn }) { return turns.get(`${gameId}:${turn}`) || null },
      async getTurnState() {
        const cur = turns.get('g-vs:3') || turns.get('g-vs:2')
        return cur ? { turn: cur.turn, textVersion: cur.textVersion } : { turn: 1, textVersion: 'v1' }
      },
      async editTurn({ gameId, turn, text }) {
        const key = `${gameId}:${turn}`
        const nextVer = `${(turns.get(key)?.textVersion || 'v0')}-ed`
        const next = { gameId, turn, text, textVersion: nextVer }
        turns.set(key, next)
        return next
      },
    },
  })
  try {
    // 4a. 載入時舊髒錨點應被過濾，不注入 turnSection
    const beforeLeakHint = await turnSectionDef.text({ gameId: 'g-vs', input: '繼續' })
    assert.ok(!beforeLeakHint.includes('先想：'), '髒 self_golden 錨點不可注入')
    assert.ok(beforeLeakHint.includes('【動筆前強制步驟｜Verbalized Sampling'))

    // 4b. 本輪正文含外洩 VS 行 -> 清理並觸發自動熔斷
    const cleanBody = '櫃台上的舊風扇慢慢轉著，把窗邊曬熱的空氣吹散了一些。阿明拎起牆角的兩袋麵粉搬到後屋貨架最下層，順手把鬆動的木門閂往裡推緊。院子外頭傳來送貨三輪車停下的剎車聲，鄰居家的黃狗跑過去汪了兩聲，又很快搖著尾巴縮回屋簷陰影裡。'
    turns.set('g-vs:2', { gameId: 'g-vs', turn: 2, text: `${compressedLine}\n\n${cleanBody}`, textVersion: 'v2' })
    const proofRes = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-vs', turn: 2 })
    assert.equal(proofRes.features.vsLeakDetectedCount, 1)
    assert.equal(proofRes.features.vsLeakRemovedCount, 1)
    assert.ok(!turns.get('g-vs:2').text.includes('先想：'))
    assert.ok(!(savedPluginData.goldenAnchorsByGame?.['g-vs'] || []).some((g) => g.text.includes('先想：')))

    // 4c. 下一輪 turnSection 自動熔斷 VS 注入，並在回執標示
    const afterLeakHint = await turnSectionDef.text({ gameId: 'g-vs', input: '接著呢' })
    assert.ok(!afterLeakHint.includes('Verbalized Sampling'), '偵測外洩後應自動暫停 VS 注入')
    const rptAfter = await handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-vs', turn: 2 })
    assert.ok(rptAfter)
    turns.set('g-vs:3', { gameId: 'g-vs', turn: 3, text: cleanBody, textVersion: 'v3' })
    const proof3 = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-vs', turn: 3 })
    assert.equal(proof3.features.verbalizedSamplingAutoPaused, true)
    assert.equal(proof3.features.verbalizedSamplingGenInjected, false)
    assert.ok((proof3.features.thermostatReceipt?.injectedItems || []).some((it) => String(it.tag || '').includes('已自動熔斷')))

    // 4d. 確認合法自舉錨點可由 clear-golden-anchors RPC 清空並落盤
    await new Promise((r) => setTimeout(r, 10))
    assert.ok(proof3.features.goldenAnchorsCount >= 1, `expected harvested golden anchor, got count=${proof3.features.goldenAnchorsCount}, conc=${proof3.features.concentration?.score}, segs=${proof3.targetSegments}`)
    assert.ok((savedPluginData.goldenAnchorsByGame?.['g-vs'] || []).length >= 1)
    const cleared = await handlers.get('dsh-tavern-autoproof/clear-golden-anchors')({ gameId: 'g-vs' })
    assert.equal(cleared.ok, true)
    assert.ok(cleared.clearedCount >= 1)
    assert.equal((savedPluginData.goldenAnchorsByGame?.['g-vs'] || []).length, 0)
  } finally {
    dispose()
  }
})

test('點擊「校對結果」立即開啟「校對中」畫面，並於進行中的校對完成後切換為最新報告／空狀態', async () => {
  const clientPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
  const source = fs.readFileSync(clientPath, 'utf8')

  const makeNode = (type, props, ...children) => ({ type, props: props || {}, children })
  const collectText = (node) => {
    if (node == null || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(collectText).join('')
    if (typeof node.type === 'function') {
      try { return collectText(node.type(node.props || {})) } catch { return '' }
    }
    return (node.children || []).map(collectText).join('')
  }

  let states = []
  let stateIdx = 0
  let effectFns = []
  const cleanups = []
  const mockReact = {
    createElement: makeNode,
    Fragment: 'Fragment',
    useState(init) {
      const idx = stateIdx++
      if (!(idx in states)) states[idx] = typeof init === 'function' ? init() : init
      const setter = (val) => {
        states[idx] = typeof val === 'function' ? val(states[idx]) : val
      }
      return [states[idx], setter]
    },
    useEffect(fn) { effectFns.push(fn) },
    useRef: (v) => ({ current: v }),
  }

  const resetHooks = () => {
    states = []
    stateIdx = 0
    effectFns = []
  }

  const store = new Map()
  const sandbox = {
    window: { __ModuleLoader__: { load(spec) { loaded = spec } } },
    document: {
      head: { appendChild() {} },
      getElementById: () => null,
      createElement: () => ({ tagName: 'STYLE', id: '', dataset: {}, textContent: '', remove() {} }),
    },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)) },
    },
    DecompressionStream: globalThis.DecompressionStream,
    TextDecoder: globalThis.TextDecoder,
    TextEncoder: globalThis.TextEncoder,
    URL: globalThis.URL,
    Blob: globalThis.Blob,
    Map, Set, Uint8Array, DataView, ArrayBuffer, Error, Promise, console,
    setTimeout, clearTimeout, setInterval, clearInterval,
  }
  let loaded = null
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  const plugin = loaded.factory((id) => (id === 'react' ? mockReact : null))

  // 1) 驗證點擊 proof 動作時，不等 RPC 完成即同步打開 overlay，且渲染 mode='report' 的校對中畫面
  const actions = new Map()
  const openedOverlays = []
  let reportCalls = 0
  let resolveReport = null
  const ui = {
    registerMessageAction(def) { actions.set(def.id, def) },
    registerComposerAction() {},
    openOverlay(opts) { openedOverlays.push(opts) },
    callHost(name) {
      if (name === 'dsh-tavern-autoproof/report') {
        reportCalls++
        return new Promise((res) => { resolveReport = res })
      }
      return Promise.resolve({})
    },
  }
  plugin.apply({ tavernUi: ui })
  const proofAction = actions.get('proof')
  assert.ok(proofAction, '應註冊 proof message action')
  await proofAction.run({ gameId: 'g-wait', turn: 7 })
  assert.equal(openedOverlays.length, 1, '點擊「校對結果」應立即呼叫 openOverlay')
  assert.equal(reportCalls, 0, '開啟 overlay 前不應阻塞等待 report RPC')

  resetHooks()
  const firstVnode = openedOverlays[0].render({ close: () => {} })
  assert.equal(firstVnode.type, plugin.__test.ProofRunner)
  assert.equal(firstVnode.props.mode, 'report')
  const loadingTree = plugin.__test.ProofRunner(firstVnode.props)
  const loadingText = collectText(loadingTree)
  assert.ok(loadingText.includes('校對中') && loadingText.includes('正在等待本輪校對完成並載入報告'), `預期顯示等待校對中畫面，實際：${loadingText}`)

  // 2a) ProofRunner mode='report'：RPC 完成後（有報告）切換至 ReportOverlay
  for (const fn of effectFns) { const c = fn(); if (typeof c === 'function') cleanups.push(c) }
  assert.equal(reportCalls, 1)
  const freshReport = {
    turn: 7,
    mode: 'standard',
    nsfwRouting: 'local_only',
    writeOk: true,
    edited: true,
    metrics: { chars: 320, paragraphs: 3, antithesisCount: 0, antithesisDensityPer500: 0 },
    charFixes: [],
    diffs: [{ index: 0, before: '舊句', after: '新句', reasons: ['測試'] }],
    features: { concentration: { score: 0.1, level: 'low', anchorHits: 1, imperfectionHits: 1, modalDensity: 1.0 } },
    tier2: { ran: false, segments: 0, applied: 0, changed: 0 },
  }
  resolveReport(freshReport)
  await new Promise((r) => setTimeout(r, 10))
  stateIdx = 0
  const afterTree = plugin.__test.ProofRunner(firstVnode.props)
  assert.equal(afterTree.type, plugin.__test.ReportOverlay, 'RPC 完成後應切換至 ReportOverlay')
  assert.equal(afterTree.props.initialReport.turn, 7)
  while (cleanups.length) cleanups.pop()()

  // 2b) ProofRunner mode='report'：RPC 回傳 null 時，切換至 ReportOverlay 空狀態（「尚無本輪校對資料」／「立即校對」）
  resetHooks()
  const nullUi = {
    openOverlay() {},
    callHost: async () => null,
  }
  plugin.__test.ProofRunner({ ui: nullUi, gameId: 'g-empty', turn: 8, close: () => {}, mode: 'report' })
  for (const fn of effectFns) { const c = fn(); if (typeof c === 'function') cleanups.push(c) }
  await new Promise((r) => setTimeout(r, 10))
  stateIdx = 0
  const emptyOverlayNode = plugin.__test.ProofRunner({ ui: nullUi, gameId: 'g-empty', turn: 8, close: () => {}, mode: 'report' })
  assert.equal(emptyOverlayNode.type, plugin.__test.ReportOverlay)
  assert.equal(emptyOverlayNode.props.initialReport, null)
  const emptyText = collectText(plugin.__test.ReportOverlay(emptyOverlayNode.props))
  assert.ok(emptyText.includes('尚無本輪校對資料') && emptyText.includes('立即校對'), `預期顯示空狀態提示，實際：${emptyText}`)
  while (cleanups.length) cleanups.pop()()

  // 3) Host 端 dsh-tavern-autoproof/report：即使已有舊快取報告，仍須等待進行中的 proof 完成並回傳新版
  const handlers = new Map()
  const turns = new Map()
  let llmCallCount = 0
  let callStarted = null
  let releaseLlm = null
  const llmStartedPromise = new Promise((res) => { callStarted = res })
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
      async readPluginData() { return null },
      async savePluginData() {},
      async readTurnData() { return null },
      async saveTurnData() {},
      async getGameSettings() {
        return { enabled: true, tier2: true, nsfwRouting: 'send_all', mode: 'standard', customModelProvider: 'p', customModelId: 'm' }
      },
      async getCard() { return { name: 'WaitTest', description: '繁體。' } },
      async getTurn({ gameId, turn }) { return turns.get(`${gameId}:${turn}`) || null },
      async getTurnState() { return { turn: 2, textVersion: turns.get('g-inflight:2')?.textVersion || 'v1' } },
      async editTurn({ gameId, turn, text }) {
        const key = `${gameId}:${turn}`
        const next = { gameId, turn, text, textVersion: `${turns.get(key)?.textVersion || 'v0'}-ed` }
        turns.set(key, next)
        return next
      },
    },
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream() {
            llmCallCount++
            if (llmCallCount === 1) {
              yield { type: 'text-delta', text: '[0] <<<KEEP>>>' }
              return
            }
            callStarted()
            await new Promise((res) => { releaseLlm = res })
            yield { type: 'text-delta', text: '[0] <<<KEEP>>>' }
          },
        }
      },
    },
  })
  try {
    const prose = '不可否認的是，這不是他的錯，而是無可奈何的選擇，他低頭看著文件。'
    turns.set('g-inflight:2', { gameId: 'g-inflight', turn: 2, text: prose, textVersion: 'v1' })
    const firstRpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-inflight', turn: 2 })
    assert.ok(firstRpt, '首次校對應產生報告')

    // 啟動第二次重校（將卡在 mock LLM 上）
    const inflightProof = handlers.get('dsh-tavern-autoproof/proof')({ gameId: 'g-inflight', turn: 2 })
    await llmStartedPromise

    let reportResolved = false
    const reportPromise = handlers.get('dsh-tavern-autoproof/report')({ gameId: 'g-inflight', turn: 2 }).then((r) => {
      reportResolved = true
      return r
    })
    await new Promise((r) => setTimeout(r, 25))
    assert.equal(reportResolved, false, '校對進行中時，report handler 不得提早回傳舊快取')

    releaseLlm()
    const [freshProof, freshReportRes] = await Promise.all([inflightProof, reportPromise])
    assert.ok(freshReportRes, '校對完成後 report 應正常回傳')
    assert.equal(freshReportRes.textVersion, freshProof.textVersion)
  } finally {
    dispose()
  }
})

test('文風萃取六項優化：純敘事分離、結構證據、髒片段過濾、0-Token 脫敏、雙檔位預算與品質門控', async () => {
  const {
    mergeSoftWrappedNarration,
    sliceTextBySampleRange,
    isDirtyAnchorSegment,
    normalizeTradVariants,
    maskAnchorEntities,
    computeL1StyleFingerprint,
    computeStyleStructuralEvidence,
    collectSceneAnchorPool,
    auditExtractedStyleResult,
    parseStyleCardTargets,
    deriveStyleDnaOverrides,
    extractTurnStylometry,
    buildTurnConstraintHintWithMeta,
    normalizeSettings,
  } = __test

  // 1. Opt 1: 軟換行合併 + 純敘事 vs 對白 L1 分離 + thermostat/DNA 優先取純敘事指標
  const softWrapped = [
    '他在走廊的盡頭停下腳步，透過玻璃窗觀察著廣場上的人群流動',
    '並暗自推測對方會從哪一個入口現身，因此決定暫時保持低調觀察。',
    '「來了嗎？」',
    '「嗯。」',
    '「快點。」',
    '「走吧。」',
    '「好。」',
    '由於這場演練牽涉到三個分組的協同調度，他必須在啟動之前確認所有人的位置與備用方案是否齊全。',
  ].join('\n')
  const merged = mergeSoftWrappedNarration(softWrapped)
  assert.ok(merged.includes('人群流動並暗自推測對方'), '無句末標點的連續敘事行應被合併')
  const fp = computeL1StyleFingerprint(softWrapped)
  assert.ok(fp.softWrapMergedCount >= 1, '應偵測並合併軟換行')
  assert.ok(fp.narrAvgParaLen > fp.avgParaLen, `純敘事段均 (${fp.narrAvgParaLen}) 應高於混合段均 (${fp.avgParaLen})`)
  assert.ok(fp.dialShortSentRatio >= 80, `對白短句比例應偏高，實為 ${fp.dialShortSentRatio}%`)
  assert.ok(fp.narrShortSentRatio < fp.dialShortSentRatio, '純敘事短句比例應低於對白短句比例')
  assert.ok(fp.logicConnPer1k > 0, '應計算邏輯連接詞千字密度')
  assert.ok(fp.summary.includes('平均句長') && fp.summary.includes('純敘事短句') && fp.summary.includes('P25-P75'))

  const pureCard = '【量化節奏基準】純敘事短句(<=15字) 28%｜純敘事段均 2.1 句(56字，P25-P75:40~72字)｜對話行佔比 30%'
  const targets = parseStyleCardTargets(pureCard)
  assert.equal(targets.shortSentRatio, 28, 'parseStyleCardTargets 應優先讀取純敘事短句')
  assert.equal(targets.avgParaLen, 56, 'parseStyleCardTargets 應優先讀取純敘事段均字數')
  const dna = deriveStyleDnaOverrides(pureCard)
  assert.equal(dna.exemptTelegraph, false, '純敘事短句 28% 不應誤觸發短句電報體豁免')
  const stylo = extractTurnStylometry(softWrapped)
  assert.ok(Number.isFinite(stylo.narrShortSentRatio) && Number.isFinite(stylo.narrAvgParaLen))

  // 2. Opt 2: 程式預計算結構證據
  const ev = computeStyleStructuralEvidence(softWrapped, fp)
  assert.ok(ev.includes('程式預計算結構證據') && ev.includes('純敘事段均') && ev.includes('邏輯轉折詞'))

  // 3. Opt 3: 髒片段過濾 + 方括號對白過濾 + 異體字歸一 + 防劇透採樣範圍 + 0-Token 實體遮罩脫敏
  assert.equal(isDirtyAnchorSegment('譯者注：這裡的雙關語來自日文。'), true)
  assert.equal(isDirtyAnchorSegment('【譯者吐槽】其實這段翻譯得很有趣。'), true)
  assert.equal(isDirtyAnchorSegment('[哈！]他揮手迎擊。'), true)
  assert.equal(isDirtyAnchorSegment('[我也這麼認為。]她點點頭。'), true)
  assert.equal(isDirtyAnchorSegment('「這句話引號沒有閉合'), true)
  assert.equal(isDirtyAnchorSegment('詳情請見 https://example.com/novel 掃圖組'), true)
  assert.equal(isDirtyAnchorSegment('[日常過場] 午後的風穿過走廊窗隙，他整理好桌上的講義後緩緩起身走向門口。'), false)
  assert.equal(normalizeTradVariants('爲了觀衆着想，這纔登上山峯。'), '為了觀眾著想，這才登上山峰。')

  const bigBook = [
    ...Array.from({ length: 10 }, (_, i) => `第${i + 1}章 開局\n林哲遠在星海學院的教室裡翻閱資料，林清雪微笑著遞來茶杯，兩人確認今天的社團行程沒有問題。`),
    '譯者注：此處為後期補充說明，不應進入寫作範例候選池當中。',
    ...Array.from({ length: 80 }, (_, i) => `第${i + 20}章 後期\n黑狼首領與趙無極在秘密據點討論陸沉的戰略部署，計畫對白氏家族發動突襲。`),
  ].join('\n\n')
  const earlySlice = sliceTextBySampleRange(bigBook, 'opening_15')
  assert.ok(earlySlice.includes('林哲遠'), '前 15% 應保留開局內容')
  const earlyLong = `${'開局平靜日常。\n'.repeat(4500)}${'後期劇透黑狼首領與趙無極登場。\n'.repeat(8000)}`
  const earlyLongSlice = sliceTextBySampleRange(earlyLong, 'opening_15')
  assert.ok(!earlyLongSlice.includes('黑狼首領'), '前 15% 開局防劇透不應包含後段劇透名詞')

  const dirtyStats = { filteredDirtyCount: 0 }
  const cleanPool = collectSceneAnchorPool(
    [
      '午後的微風穿過走廊，林哲遠在星海學院的社辦整理資料，順手檢查每一份紀錄的順序是否正確。',
      '譯者注：這是一段長度超過五十五個字的掃圖譯者注說明文字，應該在候選池階段就直接被徹底過濾掉，絕對不能流出。',
      '「等等，這份資料有錯吧？」\n「沒錯，但影響不大。」\n「你確定要現在交出去嗎？」\n「再拖下去反而會錯過截止時間。」',
    ].join('\n\n'),
    { perScene: 4, maxTotal: 16, statsOut: dirtyStats }
  )
  assert.ok(cleanPool.every((p) => !p.text.includes('譯者注')), '候選池不應包含譯者注')
  assert.ok(dirtyStats.filteredDirtyCount >= 1, '應統計被過濾的髒片段數')

  const masked = maskAnchorEntities('[日常過場] 林哲遠走進星海學院，對林清雪點頭示意後轉向玄山家。魔工器專賣店、一流研究機構、調整裝置、浪費時間與繼續細語都不該被破壞。', ['林哲遠', '林清雪', '星海學院', '玄山家', '時間', '研究', '繼續', '調整', '裝置', '魔工'])
  assert.ok(masked.startsWith('[日常過場] '), '遮罩應保留場景標籤')
  assert.ok(!masked.includes('林哲遠') && !masked.includes('林清雪') && !masked.includes('星海學院'))
  assert.ok(masked.includes('該機構') && masked.includes('該處'), `機構與家族應轉為中性詞：${masked}`)
  assert.ok(masked.includes('魔工器專賣店') && masked.includes('一流研究機構') && masked.includes('調整裝置') && masked.includes('浪費時間') && masked.includes('繼續細語'), `不應誤切普通複合詞：${masked}`)

  // 4. Opt 5: buildTurnConstraintHintWithMeta 支援 Flash vs Flagship 預算與提醒數上限
  const baseExtra = {
    styleCardText: '【量化節奏基準】純敘事段均 55 字。',
    sampleAnchors: ['[日常過場] ' + '一'.repeat(180), '[對白交鋒] ' + '二'.repeat(180), '[動作緊張] ' + '三'.repeat(180)],
    cooldownWords: ['低頭', '嘆氣', '挑眉'],
    structuralFlags: ['tidy_ending', 'flat_pacing', 'telling_heavy', 'cohesion_chain'],
    utteranceGateActive: true,
    povLeakActive: true,
  }
  const flashMeta = buildTurnConstraintHintWithMeta(['paired_reversal', 'action_inflation'], 'standard', { ...baseExtra, maxTotalChars: 1400, maxHints: 2, writerTier: 'flash', verbalizedSampling: false })
  const flagMeta = buildTurnConstraintHintWithMeta(['paired_reversal', 'action_inflation'], 'standard', { ...baseExtra, maxTotalChars: 3400, maxHints: 9, writerTier: 'flagship', verbalizedSampling: true })
  assert.ok(flashMeta.chars <= 1400, `Flash 檔位應壓在 1400 字內，實為 ${flashMeta.chars}`)
  assert.equal(flashMeta.writerTier, 'flash')
  assert.equal(flashMeta.verbalizedSamplingInjected, false)
  assert.equal(flagMeta.writerTier, 'flagship')
  assert.equal(flagMeta.verbalizedSamplingInjected, true)
  assert.equal(normalizeSettings({}).writerTier, 'flagship', '預設檔位應保持 flagship 向後相容')
  assert.equal(normalizeSettings({ writerTier: 'flash' }).writerTier, 'flash')

  // 5. Opt 6: 後置品質門控（短段矛盾、髒片段二次過濾、劇透提醒、禁稱衝突）
  const qRes = auditExtractedStyleResult({
    styleCard: '段落極短，一至兩句即換行。',
    anchorsList: [
      '[日常過場] 午後的微風穿過走廊窗隙，他整理好桌上的講義後緩緩起身走向門口。',
      '[日常過場] 【譯者吐槽】這段絕對是髒片段，而且引號還沒關「',
    ],
    characterVoicesText: '晴雪 | 語氣=溫柔恭敬 | 例句=「哲遠君，早安。」',
    fingerprint: { narrAvgParaLen: 58, narrShortSentRatio: 26, totalChars: 500000 },
    sampleRange: 'full',
    anchorMode: 'raw',
    extractVoices: true,
    totalChars: 500000,
    cardAddressingHints: ['林清雪稱呼林哲遠：禁止稱呼 哲遠君，一律稱兄長'],
    filteredDirtyCount: 2,
  })
  assert.equal(qRes.status, 'warn')
  assert.equal(qRes.cleanedAnchors.length, 1)
  assert.ok(qRes.warnings.some((w) => w.includes('矛盾')), '應抓出純敘事與「段落極短」矛盾')
  assert.ok(qRes.warnings.some((w) => w.includes('劇透')), '應提醒長篇全書原文劇透風險')
  assert.ok(qRes.warnings.some((w) => w.includes('哲遠君')), '應抓出卡片禁稱衝突')

  // 6. 端到端: extract-style (anchorMode='masked' + cardAddressingHints + qualityReport) & get-settings + Flash vs Flagship turnSection
  const handlers = new Map()
  const capturedPrompts = []
  let turnSectionSpec = null
  const mockCtx = {
    _disableLog: true,
    tavern: {
      apiVersion: 8,
      gameSettings() {},
      turnSection(spec) { turnSectionSpec = spec },
      onTurnSettled() {},
      onTimelineChanged() {},
      onGameRemoved() {},
      async readPluginData() { return null },
      async savePluginData() {},
      async readTurnData() { return null },
      async saveTurnData() {},
      handle(name, fn) { handlers.set(name, fn); return () => {} },
      async backgroundModel() { return { provider: 'mock', model: 'mock-flash' } },
      async getCard() {
        return {
          name: '星海學院測試卡',
          description: '林清雪對林哲遠禁止稱呼 哲遠君，一律稱呼兄長。',
          character_book: {
            entries: [
              { comment: '角色聲線與稱呼表', content: '林哲遠 | 自稱=我\n林清雪 | 稱呼=兄長\n周晴嵐 | 口吻=爽朗直白' },
            ],
          },
        }
      },
    },
    llm: {
      async prepareCall() {
        return {
          config: {},
          async *stream(req) {
            const sys = String(req?.system || '')
            const usr = String(req?.messages?.[0]?.content?.[0]?.text || '')
            capturedPrompts.push({ system: sys, user: usr })
            if (sys.includes('===STYLE_CARD===')) {
              yield { type: 'text-delta', text: '===STYLE_CARD===\n【量化節奏基準】純敘事短句(<=15字) 25%｜純敘事段均 2.2 句(60字，P25-P75:44~78字)。\n【句法與段落】以中長複句穩定推進。' }
            } else if (sys.includes('===STYLE_ANCHORS===')) {
              yield { type: 'text-delta', text: 'A01' }
            } else {
              yield { type: 'text-delta', text: '===CHARACTER_VOICES===\n林哲遠 | 語氣=冷靜平實\n林清雪 | 語氣=溫柔恭敬 | 例句=「兄長，我們走吧。」' }
            }
          },
        }
      },
    },
  }
  const dispose = apply(mockCtx)
  try {
    const gs = await handlers.get('dsh-tavern-autoproof/get-settings')({ gameId: 'g-opt' })
    assert.equal(gs.cardHasBuiltInVoices, true, 'get-settings 應偵測出卡片內建聲線／稱呼表')
    assert.ok(gs.cardAddressingHintsCount >= 1)

    const sampleNovel = [
      '午後的微風穿過星海學院走廊窗隙，林哲遠停下腳步整理手中的講義，隨即與林清雪並肩走進社辦確認行程，並打算待會去魔工器專賣店採購調整裝置。',
      '譯者注：這是一段長度超過五十五個字的掃圖譯者注說明文字，應該在候選池階段就直接被徹底過濾掉，絕對不能流出。',
      '林清雪說道：「兄長，這份報告書已經確認完畢了，接下來要直接交給會長嗎？」',
      '林哲遠說道：「不，我再檢查一遍啟動式結構，確認沒有冗餘節點再交出去。」',
    ].join('\n\n')
    const extRes = await handlers.get('dsh-tavern-autoproof/extract-style')({
      gameId: 'g-opt',
      sampleText: sampleNovel,
      anchorMode: 'masked',
      sampleRange: 'opening_15',
      writerTier: 'flash',
      extractStyleCard: true,
      extractAnchors: true,
      extractVoices: true,
    })
    assert.equal(extRes.ok, true)
    assert.equal(extRes.anchorMode, 'masked')
    assert.equal(extRes.sampleRange, 'opening_15')
    assert.equal(extRes.writerTier, 'flash')
    assert.ok(extRes.qualityReport && extRes.qualityReport.status === 'ok', `品質報告應通過：${JSON.stringify(extRes.qualityReport)}`)
    assert.ok(!extRes.anchorsText.includes('譯者注'), 'masked 模式不應漏入譯者注')
    assert.ok(!extRes.anchorsText.includes('林哲遠') && !extRes.anchorsText.includes('星海學院'), `masked 模式應遮罩專名：${extRes.anchorsText}`)
    assert.ok(!extRes.anchorsText.includes('魔那名少女器') && !extRes.anchorsText.includes('這名青年調整'), `masked 模式不應誤切普通詞：${extRes.anchorsText}`)
    assert.ok(capturedPrompts.some((p) => p.user.includes('程式預計算結構證據')), 'Stage ① 應注入結構證據')
    assert.ok(capturedPrompts.some((p) => p.user.includes('角色卡權威稱呼與人名鎖')), 'Stage ③ 應注入卡片稱呼權威鎖')

    // 驗證 Flash 檔位在 turnSection 中自動壓制 VS 並套用 1400 字預算
    await handlers.get('dsh-tavern-autoproof/save-settings')({
      gameId: 'g-opt',
      scope: 'game',
      settings: {
        ...gs.settings,
        writerTier: 'flash',
        verbalizedSampling: true,
        styleCardEnabled: true,
        styleCardText: extRes.styleCard,
        sampleAnchorsEnabled: true,
        sampleAnchorsText: [
          '[日常過場] ' + '午後微風拂過長廊窗框，青年靜靜整理桌面上疊齊的資料，偶爾抬眼確認時鐘刻度。',
          '[對白交鋒] ' + '「你確定這樣真的可行嗎？」「只是機率上比較穩妥，沒有百分之百的保證。」「那就照你說的辦吧。」',
          '[動作緊張] ' + '他迅速側身避開橫掃而來的衝擊，反手扣住對方的手腕借力卸勁，兩人幾乎同時拉開距離。',
        ].join('\n---\n'),
      },
    })
    assert.ok(turnSectionSpec && typeof turnSectionSpec.text === 'function')
    const flashSection = await turnSectionSpec.text({ gameId: 'g-opt', turn: 1, input: '開始今天的訓練' })
    assert.ok(flashSection.length <= 1400, `Flash turnSection 應 <=1400 字，實為 ${flashSection.length}`)
    assert.ok(!flashSection.includes('Verbalized Sampling'), 'Flash 檔位應自動停用 Verbalized Sampling')
    assert.ok(!flashSection.includes('（範例 3）'), 'Flash 檔位應最多保留 2 段範例')

    // 切回 Flagship 檔位應恢復 VS 與 3400 字預算
    await handlers.get('dsh-tavern-autoproof/save-settings')({
      gameId: 'g-opt',
      scope: 'game',
      settings: {
        ...gs.settings,
        writerTier: 'flagship',
        verbalizedSampling: true,
        styleCardEnabled: true,
        styleCardText: extRes.styleCard,
        sampleAnchorsEnabled: true,
        sampleAnchorsText: [
          '[日常過場] ' + '午後微風拂過長廊窗框，青年靜靜整理桌面上疊齊的資料，偶爾抬眼確認時鐘刻度。',
          '[對白交鋒] ' + '「你確定這樣真的可行嗎？」「只是機率上比較穩妥，沒有百分之百的保證。」「那就照你說的辦吧。」',
          '[動作緊張] ' + '他迅速側身避開橫掃而來的衝擊，反手扣住對方的手腕借力卸勁，兩人幾乎同時拉開距離。',
        ].join('\n---\n'),
      },
    })
    const flagshipSection = await turnSectionSpec.text({ gameId: 'g-opt', turn: 2, input: '開始今天的訓練' })
    assert.ok(flagshipSection.includes('Verbalized Sampling'), 'Flagship 檔位應保留 Verbalized Sampling 注入')
  } finally {
    dispose()
  }

  // 7. 瀏覽器端 mirror (client.js sampleNovelInBrowser) 支援 sampleRange 與髒片段過濾
  const { testApi } = loadClientModuleForTest()
  const browserSampled = testApi.sampleNovelInBrowser(
    [
      '午後的微風穿過走廊窗隙，他整理好桌上的講義後緩緩起身走向門口準備迎接今天的課程。',
      '譯者注：這是一段長度超過五十五個字的掃圖譯者注說明文字，應該在瀏覽器端就被直接過濾掉，絕對不能進入候選池。',
      '「我們走吧。」\n「好，這就過去。」\n「等等把資料也帶上吧。」',
    ].join('\n\n'),
    { skipCharacterRanking: true, sampleRange: 'opening_15' }
  )
  assert.equal(browserSampled.sampleRange, 'opening_15')
  assert.ok(browserSampled.statsSummary.includes('平均句長') && browserSampled.statsSummary.includes('純敘事短句'))
  assert.ok(browserSampled.filteredDirtyCount >= 1)
  assert.ok(browserSampled.preExtractedAnchorPool.every((p) => !p.text.includes('譯者注')))
})
