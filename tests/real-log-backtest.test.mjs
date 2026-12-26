// Layer 3: Synthetic Regression Tests (100% de-identified fictional fixtures)
// Covers: tactical van false cooldowns, natural prop-beat dialogue, sensory anti-flattening, sentence-window savings,
//         tiered reasoning, batch window parsing, Taiwan zh-TW orthography, and compound scene noun filtering.

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  extractTurnBurstPhrases,
  extractTurn2CharTics,
  computeCrossTurnBurstCooldown,
  computeStyleDriftVector,
  isStylisticMannerismCandidate,
  sanitizeLegacyHistoryEntries,
} from '../lib/multi-turn-thermostat.mjs'
import {
  analyzeDialogueAiFlavor,
  evaluateMonotonicImprovement,
  detectLikelyProperNouns,
  expandProperNounClosure,
  calcSentenceIsomorphism,
  extractFallbackVoicesFromCard,
  classifyTurnEnding,
  normalizeTradVariants,
} from '../lib/local-rules.mjs'
import { applyCharFixes } from '../lib/char-fixes.mjs'
import { planSentenceWindowIsolation, spliceSentenceWindow } from '../lib/sentence-window.mjs'
import { resolveTier2ReasoningEffort, planTier2Batches } from '../lib/tier2-scheduler.mjs'
import { parseBatchOutput } from '../index.mjs'

test('Backtest 1: 戰術通訊車多輪語料 — 4 字日系人名與場景器物詞誤冷卻率 0%', () => {
  const turns = [
    '淺川霧枝拉開車內簾子，低聲透過通訊回報設備位置，指尖輕輕敲著扶手。',
    '淺川霧枝坐在車內調整通訊頻道，盯著外圍方向確認電梯與設備狀態，指尖輕輕敲著桌面。',
    '車內光線昏暗，淺川霧枝把收發器塞進外套內，轉身透過通訊回報底下辦公層方向無異常，指尖輕輕敲著膝蓋。',
    '電梯停在底下，淺川霧枝壓低通訊音量，再次確認車內設備與外圍簾子，指尖輕輕敲著門框。',
  ]
  const proper = expandProperNounClosure(turns.flatMap((t) => detectLikelyProperNouns(t)))
  assert.ok(proper.includes('淺川霧枝'), `應識別 4 字日系專名 淺川霧枝，實際：${proper.join('、')}`)

  const hist = turns.map((t, i) => ({
    turn: i + 1,
    burstPhrases: extractTurnBurstPhrases(t, { excludeTerms: proper }),
    burstTics2: extractTurn2CharTics(t, { excludeTerms: proper }),
  }))
  const cd = computeCrossTurnBurstCooldown(hist, { excludeTerms: proper, minTurns: 3, limit: 6 })
  const forbidden = ['淺川霧枝', '淺川', '霧枝', '通訊', '車內', '方向', '簾子', '電梯', '設備', '底下', '辦公', '外圍', '回報', '進外套內']
  for (const bad of forbidden) {
    assert.ok(!cd.some((x) => x === bad || x.includes(bad)), `不應誤冷卻「${bad}」，實際 cd=[${cd.join('、')}]`)
  }
  assert.ok(cd.some((x) => x.includes('指尖') || x.includes('輕輕')), `真實重複微動作口癖應進入冷卻，實際 cd=[${cd.join('、')}]`)
})

test('Backtest 2: 實物互動拆句對白免誤殺 + 互動場景對白率容忍', () => {
  const propBeat = '「熱茶剛泡好，自己拿。」杯蓋輕輕一響，她把茶杯連匙子一起推到林清遠面前，「趁熱喝……」'
  const dlg = analyzeDialogueAiFlavor(propBeat)
  assert.equal(dlg.reasons.includes('dialogue_sandwich'), false, '自然實物動作拆句對白不應誤判為 dialogue_sandwich')

  const mechContrast = '「你確定？」她語氣很平，手指卻把衣角攥成一團，「走錯了沒人救你。」'
  const dlgBad = analyzeDialogueAiFlavor(mechContrast)
  assert.equal(dlgBad.reasons.includes('dialogue_sandwich'), true, '機械反差公式三明治仍應精準命中')

  const hist = Array.from({ length: 4 }, (_, i) => ({
    turn: i + 1,
    sceneKind: 'dialogue',
    stylo: { totalChars: 600, shortSentRatio: 40, avgParaLen: 45, dialogueRatio: 81, dashPer1k: 0.5, ellipsisPer1k: 1, sentLenStdDev: 10 },
  }))
  const drift = computeStyleDriftVector(hist, {
    styleCardText: '對白佔比 35%。',
    sceneKind: 'dialogue',
  })
  assert.ok(!drift.drifts.some((d) => d.direction === 'dialogue_too_high'), '互動場景 81% 對白不應誤報對白過滿')
})

test('Backtest 3: TTCW 防文采退化攔截（二次平面化 100% 退回）', () => {
  const origA = '一襲薄如輕紗的墨綠披肩，銀扣斜落在肩線，絲面沿著摺痕浮起柔暗的光，氣息慢慢沉了下來。'
  const flatA = '一件普通的綠色外衣，扣子斜落在肩線，布面沿著摺痕浮起暗光，氣息慢慢沉了下來。'
  const resA = evaluateMonotonicImprovement(origA, flatA, 'strict')
  assert.equal(resA.improved, false, '砍掉薄如輕紗/墨綠/銀扣/絲面/柔暗等具象意象必須攔截')
  assert.equal(resA.reason, 'literary-flattening')

  const origB = '「這裡可不收旁觀用的閒客。」'
  const flatB = '「這裡可不收只站在旁邊看的閒客。」'
  const resB = evaluateMonotonicImprovement(origB, flatB, 'strict')
  assert.equal(resB.improved, false, '將緊湊修飾「旁觀用的閒客」稀釋成白話長句必須攔截')
  assert.equal(resB.reason, 'literary-flattening')

  // 正例：真正消除 AI T1 模板詞且保留具象意象應正常放行
  const origGood = '她披著一襲薄如輕紗的墨綠披肩，銀扣斜落在肩線，眼中閃過一絲冷意。'
  const nextGood = '她披著一襲薄如輕紗的墨綠披肩，銀扣斜落在肩線，眼神涼了下來。'
  const resGood = evaluateMonotonicImprovement(origGood, nextGood, 'strict')
  assert.equal(resGood.improved, true, '保留具象意象並消除 T1 套話的改寫應放行')
})

test('Backtest 4: 長段單句病灶句級切片隔離（目標字數縮減 >=55% 且非病灶句原封不動）', () => {
  const cleanHead = '窗外的雪粒子細碎敲打著玻璃，室內壁爐裡的松木偶爾爆出一星輕響，桌上的象牙色瓷杯還冒著淡淡熱氣，琥珀色的茶湯裡浮著兩片乾柑橘。'
  const badMid = '這不是單純的寒意，而是她早已預料到的冷漠。'
  const cleanTail = '她把毛織披肩往肩頭攏了半寸，指腹貼著微涼的木紋緩緩劃過一道舊裂縫，始終沒有急著先開口打斷這份安靜。'
  const para = `${cleanHead}${badMid}${cleanTail}`
  const plan = planSentenceWindowIsolation({
    content: para,
    findings: ['paired_reversal'],
    _targetSnippets: ['不是單純的寒意，而是'],
  })
  assert.equal(plan.strategy, 'sentence_window')
  assert.ok(plan.savingsRatio >= 0.55, `應減少 >=55% 送修字數，實際 ${(plan.savingsRatio * 100).toFixed(1)}%`)
  const sp = spliceSentenceWindow(plan, '那份冷意透著刻意的疏離。')
  assert.equal(sp.ok, true)
  assert.ok(sp.text.startsWith(cleanHead))
  assert.ok(sp.text.endsWith(cleanTail))
  assert.ok(sp.text.includes('那份冷意透著刻意的疏離。'))
})

test('Backtest 5: 分級思考閥門攔截 high、smart_2 不連坐普通段、同構句型／尾問／原話標本兜底', () => {
  // 攔截遺留 high 設定
  assert.equal(resolveTier2ReasoningEffort({ policy: 'auto_tiered', configuredEffort: 'high', strategy: 'sentence_window', isRetry: false }), 'low')
  assert.equal(resolveTier2ReasoningEffort({ policy: 'auto_tiered', configuredEffort: 'high', strategy: 'sentence_window', isRetry: true }), 'medium')
  assert.equal(resolveTier2ReasoningEffort({ policy: 'auto_tiered', configuredEffort: 'high', strategy: 'full_paragraph', isComplex: true }), 'medium')
  assert.equal(resolveTier2ReasoningEffort({ policy: 'manual', configuredEffort: 'high', strategy: 'sentence_window' }), 'high')

  // smart_2: 1 複雜段 + 1 句級切片普通段 -> 普通段必須保持 nBatch = 1
  const planned = planTier2Batches([
    { num: 1, content: 'A'.repeat(280), findings: ['ledger_metaphor', 'paired_reversal'], _editStrategy: 'full_paragraph' },
    { num: 2, content: 'B'.repeat(40), findings: ['paired_reversal'], _editStrategy: 'sentence_window', _editText: 'B'.repeat(20) },
  ], { concurrency: 4, profile: 'balanced', bestOfNMode: 'smart_2' })
  assert.equal(planned.find((b) => b.segs.some((s) => s.num === 1)).nBatch, 2)
  assert.equal(planned.find((b) => b.segs.some((s) => s.num === 2)).nBatch, 1)

  // 同構不再把不同分句結構但落在 15–29 字桶的句子誤判為同構
  const nonIso = '他推開門，走了進來。雨水順著帽簷滴在地板上，弄濕了他剛擦亮的那雙舊皮鞋。'
  assert.equal(calcSentenceIsomorphism(nonIso).pairCount, 0)

  // CharacterEval 客服拋球尾問 + 等待收尾 + 0-Token 原話兜底
  assert.equal(classifyTurnEnding('「接下來你打算怎麼做？」'), 'interview_question')
  assert.equal(classifyTurnEnding('她站在廊下，靜靜在等他給出答案。'), 'waiting_ending')
  const fbVoices = extractFallbackVoicesFromCard({
    name: '淺川霧枝',
    mes_example: '淺川霧枝：「茶快涼了，自己拿。」\n沈硯青：「數據沒有誤差。」',
  })
  assert.equal(fbVoices.length, 2)
  assert.equal(fbVoices[0].name, '淺川霧枝')
})

test('Backtest 6 (v1.54.1): parseBatchOutput 支援句級切片尾段長度口徑、單段 [N] 與回顯中繼標頭剝除', () => {
  const fullPara1 = '訓練場邊的擴音器還在反覆播報上一組的紀錄，觀眾席上旗海隨著山風一路起伏，記錄區裡的曲線緩慢跳動著微弱的光點。這不是練習用的模擬訊號，而是足以切斷整條迴路的強干擾。後方看臺上的喧鬧聲瞬間爆發出來，另一側也接連有人站起了身。'
  const win1 = planSentenceWindowIsolation({
    content: fullPara1,
    findings: ['paired_reversal'],
    _targetSnippets: ['不是練習用的模擬訊號，而是'],
  })
  assert.equal(win1.strategy, 'sentence_window')

  const seg1 = { num: 1, content: '窗外的風吹過屋簷，走廊盡頭亮起一盞微弱的壁燈。', _editText: '窗外的風吹過屋簷，走廊盡頭亮起一盞微弱的壁燈。' }
  const seg2 = { num: 2, content: fullPara1, _windowPlan: win1, _editText: win1.editText }

  const batchOut = [
    '[1]',
    '（命中=cliche ｜ 要求=微調）',
    '窗外山風掠過屋簷，走廊盡頭亮著一盞微弱壁燈。',
    '',
    '[2]',
    '（句級切片=只輸出改後病灶句 ｜ 命中=paired_reversal）',
    '這一道強干擾遠超練習訊號，足以切斷整條迴路。',
  ].join('\n')

  const parsed = parseBatchOutput(batchOut, [seg1, seg2])
  assert.equal(parsed.get(1), '窗外山風掠過屋簷，走廊盡頭亮著一盞微弱壁燈。', '應剝除回顯的（命中=...）標頭')
  assert.equal(parsed.get(2), '這一道強干擾遠超練習訊號，足以切斷整條迴路。', '批次尾端句級切片必須以 _editText 計長並完整保留')

  const singleParsed = parseBatchOutput('[1]\n（句級切片=只輸出改後病灶句）\n這一道強干擾足以切斷整條迴路。', [seg2])
  assert.equal(singleParsed.get(2), '這一道強干擾足以切斷整條迴路。')
})

test('Backtest 7 (v1.54.1): 台灣教育部標準正體字表 — 保護栗色、修復人羣／山峯／溼潤並區分戰慄', () => {
  const clean = applyCharFixes('林清遠坐在走廊盡頭的長椅上，栗色木箱已被雨水淋濕，遠處人群與山峰在霧氣裡分外清晰。', { toScript: 'trad' })
  assert.equal(clean.text, '林清遠坐在走廊盡頭的長椅上，栗色木箱已被雨水淋濕，遠處人群與山峰在霧氣裡分外清晰。')
  assert.equal(clean.total, 0, '標準台灣正體文本不應觸發任何誤轉')

  const variants = applyCharFixes('爲了觀衆着想，慄色木箱在溼潤空氣裏泛潮，人羣望向山峯。', { toScript: 'trad' })
  assert.ok(variants.text.includes('為了觀眾'), `應修為「為了觀眾」，實際：${variants.text}`)
  assert.ok(variants.text.includes('栗色木箱'), `應自癒「慄色」為「栗色」，實際：${variants.text}`)
  assert.ok(variants.text.includes('濕潤空氣裡'), `應修為「濕潤空氣裡」，實際：${variants.text}`)
  assert.ok(variants.text.includes('人群望向山峰'), `應修為「人群望向山峰」，實際：${variants.text}`)

  const shudder = applyCharFixes('令人不寒而栗的寒意让他浑身战栗，眼神惊栗。', { toScript: 'trad' })
  assert.ok(shudder.text.includes('不寒而慄') && shudder.text.includes('戰慄') && shudder.text.includes('驚慄'), `戰慄語境應轉為慄，實際：${shudder.text}`)

  assert.equal(normalizeTradVariants('那羣觀衆在溼潤的屋裏看見僞裝的峯頂。'), '那群觀眾在濕潤的屋裡看見偽裝的峰頂。')
})

test('Backtest 8 (v1.54.1): 複合場地詞與滑動截斷雙字冷卻淨化', () => {
  const falsePhrases = ['長廊通道', '長廊通', '廊通道', '西側通道', '西側通', '側通道', '北山山麓', '右翼位置', '訊號響', '設計圖', '隔日清晨', '天色微亮']
  for (const p of falsePhrases) {
    assert.equal(isStylisticMannerismCandidate(p), false, `不應將場景／場地複合詞「${p}」當作口癖`)
  }
  const falseTics = ['然抬', '臂抬', '刻抬', '推眼', '眼鏡']
  for (const t of falseTics) {
    assert.equal(isStylisticMannerismCandidate(t), false, `不應將截斷雙字／器物名詞「${t}」當作口癖`)
  }
  assert.equal(isStylisticMannerismCandidate('指尖'), true)
  assert.equal(isStylisticMannerismCandidate('輕輕'), true)
  assert.equal(isStylisticMannerismCandidate('窗邊掛著銅鈴'), true)

  const hist = [{ turn: 12, burstPhrases: [...falsePhrases, '窗邊掛著銅鈴'], burstTics2: { 然抬: 2, 臂抬: 2, 眼鏡: 3, 指尖: 4 } }]
  const cleaned = sanitizeLegacyHistoryEntries(hist)
  assert.deepEqual(cleaned.history[0].burstPhrases, ['窗邊掛著銅鈴'])
  assert.deepEqual(cleaned.history[0].burstTics2, { 指尖: 4 })
})
