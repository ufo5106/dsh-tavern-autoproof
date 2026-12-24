// 0-Token Offline Golden Corpus & Multi-Subsystem Regression Evaluator for dsh-tavern-autoproof
// Usage: node tests/corpus-eval.mjs  (or npm run eval)
// Zero LLM calls, zero external dependencies, deterministic pass/fail gates.

import { __test, candidateKeys, semanticHits } from '../index.mjs'
import {
  calcAiConcentration,
  detectOmniscientPovLeak,
  scanLedgerMetaphors,
  scanStrawmanSelfDefense,
  detectDialogueBanterLoop,
  findTrueDialogueSandwiches,
  scanVagueMystique,
  scanDetachedAndAphorism,
  detectChronicleMontage,
  scanSyntaxAndTranslationese,
  rotateSampleAnchors,
  formatVoiceInjectionBlock,
  parseCharacterVoices,
  scoreRewriteCandidate,
  detectClauseOverload,
  detectAdjacentRestatement,
  buildBaselinePhraseProfile,
  discoverOverrepresentedPhrases,
  extractCardImmutableTraits,
  detectImmutableTraitDrift,
} from '../lib/local-rules.mjs'
import {
  computeDecayedRecurringHabits,
  evaluateInterventionEfficacy,
} from '../lib/multi-turn-thermostat.mjs'

const { buildTurnConstraintHintWithMeta } = __test

// ── Suite A: 10 Human Golden Literary Excerpts (should keep Hard-P0 FPR low) ──
const HUMAN_GOLDEN = [
  {
    id: 'H01-crisp-action',
    text: '門軸吱呀一聲被撞開，他側身讓過劈來的木棍，反手扣住那人肩胛往牆邊按去。木屑混著雨水濺了滿地，誰都沒先鬆手。',
  },
  {
    id: 'H02-natural-dialogue',
    text: '「鑰匙真在你那兒？」\n「桌上壓著呢，自己拿。」\n他把冷掉的茶倒進窗外花盆，拉開抽屜找出那枚舊銅鑰，隨手拋了過去。',
  },
  {
    id: 'H03-atmosphere',
    text: '薄霧貼著青石河面往橋洞裡鑽，兩岸燈籠一盞盞亮起來，光影在水波裡碎成細鱗。收攤的船夫解開纜繩，竹篙點了一下岸邊石階。',
  },
  {
    id: 'H04-intimate-restraint',
    text: '她把濕透的外套搭上椅背，順手替他把額前亂髮撥開。他沒躲，只是往爐火邊挪了半寸，把那碗剛溫好的薑湯推到她手邊。',
  },
  {
    id: 'H05-monologue',
    text: '離開北鎮那年他才十七歲，如今再走進巷口，牆皮已經剝落了一大片。他伸手摸過門框上早年刻下的那道淺痕，想起母親從前總愛把傘倚在這兒。',
  },
  {
    id: 'H06-legitimate-contrast',
    text: '「這件青衫不是我給阿弟縫的，是上月掌櫃託人拿來改袖口的舊料。」阿婆戴上老花鏡，捏起銀針在燈下仔細穿了過去。',
  },
  {
    id: 'H07-real-shop-ledger',
    text: '掌櫃翻開櫃台後的厚賬本，撥了兩下算盤珠子說：「上月東市米行欠的貨款已經對過數目，今早連本帶息都結進庫房裡了。」',
  },
  {
    id: 'H08-colloquial-hesitation',
    text: '「我……我也不知道怎麼講，反正昨天傍晚經過巷尾的時候，門是虛掩著的。你要不要陪我過去看一下？」',
  },
  {
    id: 'H09-short-suspense',
    text: '蠟燭滅了。門外有人停下腳步。',
  },
  {
    id: 'H10-observable-emotion',
    text: '聽見這個消息，她把茶盞放回托盤，瓷底磕出輕脆一響。她的視線落在桌面木紋上，許久沒抬起來，握著湯匙的指尖微微收緊。',
  },
]

// ── Suite B: 10 Typical AI-Slop Archetypes (should achieve high recall) ──
const AI_SLOP_CORPUS = [
  {
    id: 'A01-paired-reversal',
    expect: 'paired_reversal',
    text: '他停下腳步，望著長廊盡頭的陰影。這不是單純的偶然失誤，而是有人早已精心布置好的陷阱，每一步都等著他們踩進去。',
    check: (t) => candidateKeys(t).some((k) => ['paired_reversal', 'omitted_antithesis'].includes(k)),
  },
  {
    id: 'A02-relational-ledger',
    expect: 'ledger_metaphor',
    text: '她盯著對方笑了笑：「這筆人情帳我替你記在小本本上了，往後遲早要連本帶利還帳，我這個人從來不喜歡欠人情債。」',
    check: (t) => scanLedgerMetaphors(t).count > 0,
  },
  {
    id: 'A03-banter-pingpong',
    expect: 'dialogue_banter_loop',
    text: '「剛剛我說的那句不算威脅，就只是提醒。」\n「提醒？」\n「……提醒。」\n她抬眼看著他：「你現在講話越來越像老狐狸了。」',
    check: (t) => detectDialogueBanterLoop(t).triggered === true,
  },
  {
    id: 'A04-strawman-self-defense',
    expect: 'strawman_self_defense',
    text: '倒不是說他真的害怕那封信裡的秘密，只是現在還不到翻臉的時機。這聽起來或許荒唐，但他確實一直在等一個合適的藉口。',
    check: (t) => scanStrawmanSelfDefense(t).count > 0,
  },
  {
    id: 'A05-action-inflation',
    expect: 'action_inflation/action_chain',
    text: '他點了點頭，點頭的幅度極小，接著走到桌邊，蹲下身子，伸手接過紙條，翻過來，又舉到燈下看了起來。',
    check: (t) => candidateKeys(t).some((k) => ['action_inflation', 'action_chain'].includes(k)),
  },
  {
    id: 'A06-dialogue-sandwich',
    expect: 'dialogue_sandwich',
    text: '「你確定要走這條路？」他的語氣很平靜，垂在身側的手指卻微微攥緊了衣角，「一旦踏進去就沒有回頭的機會了。」',
    check: (t) => findTrueDialogueSandwiches(t).length > 0 || candidateKeys(t).includes('dialogue_ai_tone'),
  },
  {
    id: 'A07-syntax-translationese',
    expect: 'syntax_translationese/padding_verb',
    text: '當雨聲停下時，對於他而言，在這個漫長的過程中進行討論並加以說明，最終還是做出決定，以一種克制的方式結束了這場對話。',
    check: (t) => scanSyntaxAndTranslationese(t).total > 0 || candidateKeys(t).some((k) => ['syntax_translationese', 'padding_verb_chain'].includes(k)),
  },
  {
    id: 'A08-mystique-detached',
    expect: 'vague_mystique/detached_echo',
    text: '空氣裡浮著一種說不清的東西，他瞧不出她眼底藏著什麼，也不打算瞧，只覺得這消息傳得比誰都快。',
    check: (t) => scanVagueMystique(t).count > 0 || scanDetachedAndAphorism(t).detachedSamples.length > 0,
  },
  {
    id: 'A09-omniscient-pov-leak',
    expect: 'pov_leak',
    text: '她心裡暗想這件事絕對不能讓任何人發現，而對面的少年早已一眼看穿她內心的盤算，心中盤算著下一步該如何施壓。',
    check: (t) => detectOmniscientPovLeak(t).count > 0,
  },
  {
    id: 'A10-chronicle-montage',
    expect: 'chronicle_montage',
    text: '自那以後，這件事在城裡傳開得比誰都快。\n\n那說法後來辦了整整三個月。\n\n無盡的資源往北境匯聚，這一關竟也一步步挪了過去。',
    check: (t) => detectChronicleMontage(t).triggered === true || candidateKeys(t).includes('chronicle_summary'),
  },
]

let failed = 0
const reportLine = (ok, label, detail) => {
  if (!ok) failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${label} | ${detail}`)
}

// Evaluate Suite A
const HARD_P0_KEYS = new Set([
  'ledger_metaphor', 'strawman_self_defense', 'vague_mystique_shell',
  'detached_echo', 'character_aphorism', 'chronicle_summary',
  'syntax_translationese', 'padding_verb_chain', 'action_inflation',
  'speech_obj_defect', 'dialogue_ai_tone',
])
let humanFp = 0
let humanConcSum = 0
const humanFpDetails = []
for (const sample of HUMAN_GOLDEN) {
  const hits = semanticHits(sample.text, [], { mode: 'standard' })
  const hardHits = hits.filter((h) => HARD_P0_KEYS.has(h.key))
  const ledgerHits = scanLedgerMetaphors(sample.text).count
  const povHits = detectOmniscientPovLeak(sample.text).count
  const conc = Number(calcAiConcentration(sample.text)?.ratio ?? calcAiConcentration(sample.text)?.score ?? 0)
  humanConcSum += conc
  if (hardHits.length > 0 || ledgerHits > 0 || povHits > 0) {
    humanFp += 1
    humanFpDetails.push(`${sample.id}(${[...hardHits.map((x) => x.key), ledgerHits ? 'ledger_raw' : '', povHits ? 'pov' : ''].filter(Boolean).join(',')})`)
  }
}
const humanFpr = humanFp / HUMAN_GOLDEN.length
const humanMeanConc = humanConcSum / HUMAN_GOLDEN.length
reportLine(
  humanFpr <= 0.10,
  'Suite A: Human Golden FPR',
  `${humanFp}/${HUMAN_GOLDEN.length} (${(humanFpr * 100).toFixed(1)}%) avgConc=${humanMeanConc.toFixed(3)}${humanFpDetails.length ? ` hits=[${humanFpDetails.join('; ')}]` : ''}`
)

// Evaluate Suite B
let slopHits = 0
const slopMisses = []
for (const sample of AI_SLOP_CORPUS) {
  const ok = Boolean(sample.check(sample.text))
  if (ok) slopHits += 1
  else slopMisses.push(`${sample.id}:${sample.expect}`)
}
const slopRecall = slopHits / AI_SLOP_CORPUS.length
reportLine(
  slopRecall >= 0.90,
  'Suite B: AI-Slop Recall',
  `${slopHits}/${AI_SLOP_CORPUS.length} (${(slopRecall * 100).toFixed(1)}%)${slopMisses.length ? ` missed=[${slopMisses.join('; ')}]` : ''}`
)

// Evaluate Suite C: Budget Packing Stress (Flash 1400 & Flagship 3400)
const fiveSlotCard = [
  '【量化節奏基準】純敘事短句(<=15字) 35%｜純敘事段均 1.8 句(48字)。',
  '【句法與段落】貼著動作寫實推進，長短句自然錯落。',
  '【感官與留白】少做心理總結，讓物件與停頓自己說話。',
  '【對白質感】口語自然，保留停頓與語序倒裝。',
  '【禁忌與收尾】禁止格言升華收尾與關係帳本隱喻。',
].join('\n')

const flashStress = buildTurnConstraintHintWithMeta(
  ['reduplication_cluster', 'soft_suspense_escalation', 'ledger_metaphor'],
  'aggressive',
  {
    writerTier: 'flash',
    maxTotalChars: 1400,
    maxHints: 2,
    driftHints: ['【EWMA 漂移回正】對白偏少，可增加短對白。', '【EWMA 漂移回正】句子偏長，可適度拆短。'],
    mirrorHints: ['【原句自照鏡】上輪出現「不是A而是B」。'],
    behaviorHints: ['【行為平衡】減少段首景物鋪陳。'],
    structuralFlags: ['tidy_ending', 'flat_pacing', 'telling_heavy'],
    povLeakActive: true,
    styleCardText: fiveSlotCard,
    sampleAnchors: ['[動作緊張] 他翻身閃過木棍，反手扣住來人肩胛按在牆上。'.repeat(3)],
  }
)
const flashP0Survived = flashStress.selectedHintIds.includes('ledger_hard_ban')
  && flashStress.selectedHintIds.includes('pov_leak')
  && flashStress.chars <= 1400

const cardOnlyStress = buildTurnConstraintHintWithMeta([], 'standard', {
  styleCardText: fiveSlotCard,
  maxTotalChars: 110,
})
const cardNoMidCut = cardOnlyStress.chars <= 110 && !cardOnlyStress.text.endsWith('…') && cardOnlyStress.text.includes('【量化節奏基準】')
const receiptHonest = flashStress.injectedItems
  .filter((it) => it.tag === 'EWMA 漂移回正' || it.tag === '原句自照鏡')
  .length === 0

reportLine(
  flashP0Survived && cardNoMidCut && receiptHonest,
  'Suite C: Budget Packing (Flash/No-Cut/Receipt)',
  `flashChars=${flashStress.chars}/1400 p0=${flashP0Survived} selected=[${flashStress.selectedHintIds.join(',')}] cardNoMidCut=${cardNoMidCut} receiptHonest=${receiptHonest}`
)

// Evaluate Suite D: RRF Anchor Matrix (6 scenarios)
const rrfPool = [
  '[動作緊張] 他翻身躲過飛來的鐵棍，順手抽出短刃逼退對方兩步，腳尖踩碎地面積水。',
  '[動作緊張] 「躲開！」他猛地拉住她往牆角閃避，「右邊屋頂還有人！」「我掩護你！」兩人背靠石柱反擊。',
  '[日常過場] 「今天早點吃嗎？」「隨便煮點麵吧。」「加顆蛋？」「好啊，多放點蔥。」兩人邊聊邊走回巷子裡。',
  '[日常過場] 午後的陽光斜斜照在舊木桌上，他翻開書頁慢慢讀著，窗外偶爾傳來幾聲蟬鳴。',
  '[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫過簷下，燈影在水窪裡輕輕晃動。',
  '[情感親密] 「還冷嗎？」「還好。」他輕輕握住她冰涼的手指，靠在肩頭低聲哄著，「馬上到家了。」',
].join('\n---\n')

const rrfChecks = [
  {
    name: 'action+dialogue_too_low anti-hijack',
    res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, sceneHint: 'action', driftVector: { drifts: [{ direction: 'dialogue_too_low' }] } }),
    ok: (r) => r.selected[0].includes('[動作緊張]') && r.selected[0].includes('躲開') && r.selected.every((x) => x.includes('[動作緊張]')),
  },
  {
    name: 'no-scene pure dialogue_too_low',
    res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, driftVector: { drifts: [{ direction: 'dialogue_too_low' }] } }),
    ok: (r) => r.selected.every((x) => x.includes('「')),
  },
  {
    name: 'missing-scene neighbor fallback (conflict -> dialogue)',
    res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, sceneHint: 'conflict' }),
    ok: (r) => r.selected.some((x) => x.includes('[日常過場]') || x.includes('[動作緊張]')),
  },
  {
    name: 'intimate exact match',
    res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 1, sceneHint: 'intimate' }),
    ok: (r) => r.selected[0].includes('[情感親密]'),
  },
  {
    name: 'atmosphere exact match',
    res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 1, sceneHint: 'atmosphere' }),
    ok: (r) => r.selected[0].includes('[環境氛圍]'),
  },
  {
    name: 'rotation diversity offset=0 vs offset=2',
    res: rotateSampleAnchors(rrfPool, { offset: 2, limit: 2 }),
    ok: (r) => r.selected[0] !== rotateSampleAnchors(rrfPool, { offset: 0, limit: 2 }).selected[0],
  },
]
const rrfPass = rrfChecks.filter((c) => c.ok(c.res)).length
reportLine(
  rrfPass === rrfChecks.length,
  'Suite D: RRF Anchor Matrix',
  `${rrfPass}/${rrfChecks.length} passed${rrfPass < rrfChecks.length ? ` failed=[${rrfChecks.filter((c) => !c.ok(c.res)).map((c) => c.name).join(', ')}]` : ''}`
)

// Evaluate Suite E: Half-Life Decay & Structural Closure Matrix (5 trajectories)
const decayChecks = [
  {
    name: 'cured habit closes after 2 clean turns',
    ok: (() => {
      const r = computeDecayedRecurringHabits([
        { turn: 1, keys: ['paired_reversal'] },
        { turn: 2, keys: ['paired_reversal'] },
        { turn: 3, keys: ['paired_reversal'] },
        { turn: 4, keys: [] },
        { turn: 5, keys: [] },
      ], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 })
      return !r.active.includes('paired_reversal') && r.resolvedByCleanStreak.includes('paired_reversal')
    })(),
  },
  {
    name: 'fresh 3x habit activates',
    ok: (() => {
      const r = computeDecayedRecurringHabits([
        { turn: 1, keys: [] },
        { turn: 2, keys: ['paired_reversal'] },
        { turn: 3, keys: ['paired_reversal'] },
        { turn: 4, keys: ['paired_reversal'] },
      ], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 })
      return r.active.includes('paired_reversal')
    })(),
  },
  {
    name: 'fast ledger triggers at 2 recent hits',
    ok: (() => {
      const r = computeDecayedRecurringHabits([
        { turn: 1, keys: [] },
        { turn: 2, keys: ['ledger_metaphor'] },
        { turn: 3, keys: ['ledger_metaphor'] },
      ], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 })
      return r.active.includes('ledger_metaphor')
    })(),
  },
  {
    name: 'ancient sparse hits fail decayed threshold',
    ok: (() => {
      const r = computeDecayedRecurringHabits([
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
      return !r.active.includes('paired_reversal')
    })(),
  },
  {
    name: 'relapse detected on 3-turn dip-and-return',
    ok: (() => {
      const e = evaluateInterventionEfficacy([
        { turn: 1, keys: ['paired_reversal'], injectedHabits: ['paired_reversal'], mirrorSnippets: { paired_reversal: '不是意外，而是安排' } },
        { turn: 2, keys: [], injectedHabits: ['paired_reversal'] },
        { turn: 3, keys: ['paired_reversal'], injectedHabits: [], mirrorSnippets: { paired_reversal: '不是誤會，而是陷阱' } },
      ])
      return e.relapsedHabits.includes('paired_reversal') && e.escalatedHabits.includes('paired_reversal')
    })(),
  },
]
const decayPass = decayChecks.filter((c) => c.ok).length
reportLine(
  decayPass === decayChecks.length,
  'Suite E: Half-Life Decay / Closure Matrix',
  `${decayPass}/${decayChecks.length} passed`
)

// Evaluate Suite F: KV-Cache Prefix Determinism (4-turn permutation)
const castProfiles = parseCharacterVoices([
  '林清遠 | 語氣=沉穩克制 | 口頭禪=算了 | 例句=「先等等。」',
  '蘇禾 | 語氣=俐落直率 | 口頭禪=走吧 | 例句=「早看過了。」',
  '顧長安 | 語氣=慢條斯理 | 口頭禪=有趣 | 例句=「不妨坐下聊聊。」',
].join('\n'))
const allThree = ['林清遠', '蘇禾', '顧長安']
const permutations = [
  { activeText: '顧長安輕敲桌面。', activeCastNames: ['林清遠', '蘇禾', '顧長安'] },
  { activeText: '蘇禾轉身看來。', activeCastNames: ['顧長安', '林清遠', '蘇禾'] },
  { activeText: '林清遠把茶推過去。', activeCastNames: ['蘇禾', '顧長安', '林清遠'] },
  { activeText: '她只是沉默不語。', activeCastNames: ['顧長安', '蘇禾', '林清遠'] },
]
const blocks = permutations.map((p) => formatVoiceInjectionBlock(castProfiles, {
  presentOnly: true,
  stableOrder: true,
  maxActive: 6,
  activeText: p.activeText,
  activeCastNames: p.activeCastNames,
}))
const kvIdentical = blocks.every((b) => b === blocks[0])
reportLine(
  kvIdentical,
  'Suite F: KV-Cache Prefix Determinism',
  kvIdentical ? `4/4 turns byte-identical (${blocks[0].length} chars)` : 'MISMATCH across turn permutations'
)

// Evaluate Suite G: Tier S/A Quality Gates (Anti-Bias, Trait Lock, Relative Phrase Discovery, Clause/Restatement)
const gOrig = '他停下腳步看著她，這不是意外，而是早就安排好的試探。'
const gClean = scoreRewriteCandidate(gOrig, '他停下腳步看著她，這是早就安排好的試探。', 'standard')
const gFluff = scoreRewriteCandidate(gOrig, '他在深淵與星辰的餘暉下停下腳步，這並不是意外，而是命運的齒輪早就安排好的試探。', 'standard')
const gAntiBiasOk = gClean.ok && gFluff.ok && gClean.score > gFluff.score + 10

const gTraits = extractCardImmutableTraits({ name: '測試卡', description: '林清遠是銀髮灰瞳。' })
const gTraitBlocked = detectImmutableTraitDrift('林清遠甩開銀髮。', '林清遠甩開黑髮。', gTraits).drifted === true

const gBase = buildBaselinePhraseProfile('雨水落在青石板上。'.repeat(12), { maxEntries: 32, excludeTerms: ['林清遠'] })
const gOverrep = discoverOverrepresentedPhrases(
  [1, 2, 3, 4].map((t) => ({ turn: t, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] })),
  gBase,
  { excludeTerms: ['林清遠'], minRecentHits: 3 }
)
const gOverrepOk = gOverrep.includes('眉尾一挑') && !gOverrep.includes('青石板') && !gOverrep.includes('林清遠')

const gClauseOk = detectClauseOverload('他在門口停下腳步的時候，心裡其實已經把前因後果想明白，又擔心現在進去會打擾到裡頭正在商量正事的人，畢竟昨晚剛鬧過一場誤會，再加上今天天氣實在太冷讓人提不起精神，最後還是決定先在廊下多站一會兒。').triggered === true
  && detectClauseOverload('他推開門，衝進雨巷，拔出短刃，翻身閃開，反手扣住來人手腕。').triggered === false

const gRestateOk = detectAdjacentRestatement('這封信條件表面寬厚。換句話說，對方已經封死所有退路。').triggered === true
  && detectAdjacentRestatement('「你確定要走？」「我確定要走。」\n她拎起行李箱走出客廳。').triggered === false

const gPass = [gAntiBiasOk, gTraitBlocked, gOverrepOk, gClauseOk, gRestateOk].filter(Boolean).length
reportLine(
  gPass === 5,
  'Suite G: Tier S/A Engines',
  `${gPass}/5 passed (antiBias=${gAntiBiasOk} traitLock=${gTraitBlocked} overrep=${gOverrepOk} clause=${gClauseOk} restate=${gRestateOk})`
)

console.log('---')
if (failed > 0) {
  console.error(`CORPUS EVAL FAILED: ${failed} gate(s) failed`)
  process.exit(1)
}
console.log('CORPUS EVAL PASSED: 7/7 gates green')
