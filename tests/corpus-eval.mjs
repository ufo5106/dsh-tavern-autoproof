// 0-Token Offline Golden Corpus, Chinese Humanizer Ablation & Multi-Subsystem Evaluator
// Usage:
//   node tests/corpus-eval.mjs
//   node tests/corpus-eval.mjs --ablate
// Zero LLM calls, zero external dependencies, deterministic hard release gates.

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
  scanChineseHumanizerTells,
  isFormalRegisterVoice,
  analyzeDialogueAiFlavor,
  classifyTurnEnding,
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
import { normalizeCjkAdjacentHalfwidthPunct } from '../lib/char-fixes.mjs'
import {
  computeDecayedRecurringHabits,
  evaluateInterventionEfficacy,
} from '../lib/multi-turn-thermostat.mjs'

const { buildTurnConstraintHintWithMeta } = __test
const RUN_ABLATE = process.argv.includes('--ablate')

// ── Suite A: 32 Human Golden Literary Excerpts (TW Light Novel, Formal Voice, Medical/Biz Exemptions, Natural Split Dialogue) ──
const HUMAN_GOLDEN = [
  { id: 'H01-crisp-action', text: '門軸吱呀一聲被撞開，他側身讓過劈來的木棍，反手扣住那人肩胛往牆邊按去。木屑混著雨水濺了滿地，誰都沒先鬆手。' },
  { id: 'H02-natural-dialogue', text: '「鑰匙真在你那兒？」\n「桌上壓著呢，自己拿。」\n他把冷掉的茶倒進窗外花盆，拉開抽屜找出那枚舊銅鑰，隨手拋了過去。' },
  { id: 'H03-atmosphere', text: '薄霧貼著青石河面往橋洞裡鑽，兩岸燈籠一盞盞亮起來，光影在水波裡碎成細鱗。收攤的船夫解開纜繩，竹篙點了一下岸邊石階。' },
  { id: 'H04-intimate-restraint', text: '她把濕透的外套搭上椅背，順手替他把額前亂髮撥開。他沒躲，只是往爐火邊挪了半寸，把那碗剛溫好的薑湯推到她手邊。' },
  { id: 'H05-monologue', text: '離開北鎮那年他才十七歲，如今再走進巷口，牆皮已經剝落了一大片。他伸手摸過門框上早年刻下的那道淺痕，想起母親從前總愛把傘倚在這兒。' },
  { id: 'H06-legitimate-contrast', text: '「這件青衫不是我給阿弟縫的，是上月掌櫃託人拿來改袖口的舊料。」阿婆戴上老花鏡，捏起銀針在燈下仔細穿了過去。' },
  { id: 'H07-real-shop-ledger', text: '掌櫃翻開櫃台後的厚賬本，撥了兩下算盤珠子說：「上月東市米行欠的貨款已經對過數目，今早連本帶息都結進庫房裡了。」' },
  { id: 'H08-colloquial-hesitation', text: '「我……我也不知道怎麼講，反正昨天傍晚經過巷尾的時候，門是虛掩著的。你要不要陪我過去看一下？」' },
  { id: 'H09-short-suspense', text: '蠟燭滅了。門外有人停下腳步。' },
  { id: 'H10-observable-emotion', text: '聽見這個消息，她把茶盞放回托盤，瓷底磕出輕脆一響。她的視線落在桌面木紋上，許久沒抬起來，握著湯匙的指尖微微收緊。' },
  { id: 'H11-prop-beat', text: '「熱茶剛泡好，自己拿。」杯蓋輕輕一響，她把茶杯連匙子一起推到林清遠面前，「一人一半……」' },
  { id: 'H12-tw-ln-campus', text: '放學鐘聲剛停，走廊盡頭的自動販賣機就吐出一罐熱可可。她拉開瓶蓋吹了口氣，偏頭看旁邊背著舊帆布包的學弟，「今天值日輪到你吧？」' },
  { id: 'H13-chinese-dash-legit', text: '他拉開抽屜，裡頭只剩一樣東西——那張三年前沒寄出的車票，邊角早被指腹磨得發軟。' },
  { id: 'H14-formal-voice-exempt', formalSpeakers: ['沈硯青'], text: '沈硯青看了一眼終端機：「目前的條件無法進行了有效的補償，我向你保證這組相位參數已經完成了校準。」' },
  { id: 'H15-medical-scene-exempt', contextText: '急診室手術紀錄', text: '醫院急救台上監護儀響個不停，醫師檢查傷口周圍的表皮與毛細血管出血狀況，同時盯著心率曲線下令準備藥劑。' },
  { id: 'H16-lab-forensic-exempt', contextText: '法醫實驗室報告', text: '法醫在實驗室放大鏡下核對角質層與黏膜採樣，並將化驗後的腎上腺素濃度數據記入病歷。' },
  { id: 'H17-business-scene-exempt', contextText: '科技公司產品會議', text: '產品團隊在公司會議上複盤本季營運簡報，討論如何針對企業市場痛點調整平台底座與後續賦能方案。' },
  { id: 'H18-esports-scene-exempt', contextText: '電競戰隊賽事複盤', text: '戰隊教練在賽事後帶著選手拉齊戰術細節，逐波復盤團戰失誤，幫大家理清下半賽季的團隊節奏。' },
  { id: 'H19-phys-noun-temperature', text: '灶房鐵鍋散發出驚人的熱度，剛出籠的包子帶著溫熱手感，叫人忍不住換手捧著。' },
  { id: 'H20-phys-noun-texture', text: '舊皮衣在雨後散發出粗糙的質感，領口還留著一點冷冽的涼感。' },
  { id: 'H21-wuxia-action', text: '長劍貼著青銅盾面滑開，迸出一溜橘紅火星。老鏢頭借力退開兩步，反手將鐵尺別回後腰，胸口起伏不定。' },
  { id: 'H22-kitchen-warm', text: '砂鍋邊緣冒起白煙，油蔥酥的香味很快漫過半間屋子。外婆掀開鍋蓋撇去浮沫，拿木匙舀了半口吹涼嚐鹹淡。' },
  { id: 'H23-night-train', text: '末班電車穿過河堤鐵橋，車窗玻璃震出細碎低鳴。對座乘客早就靠著扶手睡著了，手裡的報紙滑落半張到走道上。' },
  { id: 'H24-sensory-shawl', text: '一襲薄如輕紗的墨綠披肩，銀扣斜落在肩線，絲面沿著摺痕浮起柔暗的光。' },
  { id: 'H25-tactical-van', text: '車廂裡燈光壓得很低，雨刮器隔幾秒掃過前擋玻璃一次。她把耳機塞回耳廓，低聲對麥克風報出路口方位。' },
  { id: 'H26-quiet-study', text: '書桌上堆著三本翻毛邊的詞典，黃銅檯燈把字跡照得發暖。窗外梧桐葉落了一地，偶爾有自行車鈴聲從巷口擦過。' },
  { id: 'H27-harbor-morning', text: '碼頭剛退潮，木樁上掛著幾串濕淋淋的海帶。漁船靠岸時繩纜吱呀作響，賣魚的婦女早早支起了塑膠雨棚。' },
  { id: 'H28-mountain-rain', text: '山霧順著松針一滴滴砸在雨衣兜帽上，石階滑得讓人不得不放慢腳步。前方涼亭的石桌已經積了一層薄水。' },
  { id: 'H29-tea-house', text: '「這壺烏龍火候剛好，趁熱喝。」老闆娘把小瓷杯推到他面前，順手將桌角那包紙巾挪遠了些，免得被水漬沾濕。' },
  { id: 'H30-bookstore', text: '木地板隨著腳步輕微嘎吱作響，書架最底層塞滿了褪色的舊漫畫。他蹲下來抽出第三本，翻到折角那頁看了半晌。' },
  { id: 'H31-natural-short-reply', text: '「明天還來嗎？」「看天氣吧，沒下雨就早點過來。」她把帆布包甩上肩膀，揮揮手推門走進暮色裡。' },
  { id: 'H32-clean-simile', text: '街燈的光暈透進水霧裡，淡得像一層沒洗乾淨的舊粉筆灰。他拉高毛衣領口，快步穿過空無一人的斑馬線。' },
]

// ── Suite B: 32 Chinese AI-Slop Archetypes (Original 10 + Humanizer-zh / zh-TW / polish.md / CharacterEval) ──
const AI_SLOP_CORPUS = [
  // Original 10 core archetypes
  { id: 'A01-paired-reversal', expect: 'paired_reversal', text: '他停下腳步，望著長廊盡頭的陰影。這不是單純的偶然失誤，而是有人早已精心布置好的陷阱。', check: (t) => candidateKeys(t).some((k) => ['paired_reversal', 'omitted_antithesis'].includes(k)) },
  { id: 'A02-relational-ledger', expect: 'ledger_metaphor', text: '她盯著對方笑了笑：「這筆人情帳我替你記在小本本上了，往後遲早要連本帶利還帳，我這個人從來不喜歡欠人情債。」', check: (t) => scanLedgerMetaphors(t).count > 0 },
  { id: 'A03-banter-pingpong', expect: 'dialogue_banter_loop', text: '「剛剛我說的那句不算威脅，就只是提醒。」\n「提醒？」\n「……提醒。」\n她抬眼看著他：「你現在講話越來越像老狐狸了。」', check: (t) => detectDialogueBanterLoop(t).triggered === true },
  { id: 'A04-strawman-self-defense', expect: 'strawman_self_defense', text: '倒不是說他真的害怕那封信裡的秘密，只是現在還不到翻臉的時機。這聽起來或許荒唐，但他確實一直在等一個合適的藉口。', check: (t) => scanStrawmanSelfDefense(t).count > 0 },
  { id: 'A05-action-inflation', expect: 'action_inflation/action_chain', text: '他點了點頭，點頭的幅度極小，接著走到桌邊，蹲下身子，伸手接過紙條，翻過來，又舉到燈下看了起來。', check: (t) => candidateKeys(t).some((k) => ['action_inflation', 'action_chain'].includes(k)) },
  { id: 'A06-dialogue-sandwich', expect: 'dialogue_sandwich', text: '「你確定要走這條路？」他的語氣很平靜，垂在身側的手指卻微微攥緊了衣角，「一旦踏進去就沒有回頭的機會了。」', check: (t) => analyzeDialogueAiFlavor(t).reasons.includes('dialogue_sandwich') },
  { id: 'A07-syntax-translationese', expect: 'syntax_translationese/padding_verb', text: '當雨聲停下時，對於他而言，在這個漫長的過程中進行討論並加以說明，最終還是做出決定，以一種克制的方式結束了這場對話。', check: (t) => scanSyntaxAndTranslationese(t).total > 0 },
  { id: 'A08-mystique-detached', expect: 'vague_mystique/detached_echo', text: '空氣裡浮著一種說不清的東西，他瞧不出她眼底藏著什麼，也不打算瞧，只覺得這消息傳得比誰都快。', check: (t) => scanVagueMystique(t).count > 0 || scanDetachedAndAphorism(t).detachedSamples.length > 0 },
  { id: 'A09-omniscient-pov-leak', expect: 'pov_leak', text: '她心裡暗想這件事絕對不能讓任何人發現，而對面的少年早已一眼看穿她內心的盤算，心中盤算著下一步該如何施壓。', check: (t) => detectOmniscientPovLeak(t).count > 0 },
  { id: 'A10-chronicle-montage', expect: 'chronicle_montage', text: '自那以後，這件事在城裡傳開得比誰都快。\n\n那說法後來辦了整整三個月。\n\n無盡的資源往北境匯聚，這一關竟也一步步挪了過去。', check: (t) => detectChronicleMontage(t).triggered === true },

  // Humanizer-zh / Humanizer-zh-TW / humanizer.TW syntactic patterns
  { id: 'Z01-appositive-opener', rule: 'appositive_role_opener', expect: 'appositive_role_opener', text: '作為一名經驗豐富的劍士，他立刻察覺了門後微弱的呼吸聲。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.appositive_role_opener > 0 },
  { id: 'Z02-appositive-opener-2', rule: 'appositive_role_opener', expect: 'appositive_role_opener', text: '夜風吹過長廊。作為一個剛轉學的少女，她小心地把書包抱在胸前。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.appositive_role_opener > 0 },
  { id: 'Z03-euro-passive-suo', rule: 'euro_passive_suo', expect: 'euro_passive_suo', text: '整座庭院都被這股窒息的沉默所籠罩，連蟲鳴都停了下來。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.euro_passive_suo > 0 },
  { id: 'Z04-euro-passive-suo-2', rule: 'euro_passive_suo', expect: 'euro_passive_suo', text: '她原本平靜的心緒，徹底被眼前這道光芒所震撼。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.euro_passive_suo > 0 },
  { id: 'Z05-euro-scope-superlative', rule: 'euro_scope_superlative', expect: 'euro_scope_superlative', text: '在這樣的背景下，這座鐘樓成為城裡最古老的建築之一。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.euro_scope_superlative > 0 },
  { id: 'Z06-euro-scope-frame', rule: 'euro_scope_superlative', expect: 'euro_scope_superlative', text: '在沒有退路的前提下，他只好先把底牌攤在桌面上。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.euro_scope_superlative > 0 },
  { id: 'Z07-abstract-noun-suffix', rule: 'abstract_noun_suffix', expect: 'abstract_noun_suffix', text: '他的舉手投足間流露出一種難以言喻的優雅性，叫旁人不敢造次。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.abstract_noun_suffix > 0 },
  { id: 'Z08-abstract-noun-suffix-2', rule: 'abstract_noun_suffix', expect: 'abstract_noun_suffix', text: '整段開場畫面展現出極強的戲劇張力與疏離感。', check: (t, o) => scanSyntaxAndTranslationese(t, o).counts.abstract_noun_suffix > 0 },

  // DSH polish.md & Humanizer-zh-TW narrative tells
  { id: 'P01-negative-simile', rule: 'negative_simile', expect: 'negative_simile', text: '那道目光不像在看同行，更像在打量一件快報廢的零件。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.negative_simile > 0 },
  { id: 'P02-negative-simile-2', rule: 'negative_simile', expect: 'negative_simile', text: '她的笑聲不像是在高興，反倒像是在掩飾某種煩躁。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.negative_simile > 0 },
  { id: 'P03-progressive-antithesis', rule: 'progressive_antithesis', expect: 'progressive_antithesis', text: '這不僅僅是一次試探，更是一場無聲的宣戰。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.progressive_antithesis > 0 },
  { id: 'P04-progressive-antithesis-2', rule: 'progressive_antithesis', expect: 'progressive_antithesis', text: '他留在這裡不僅是為了守約，更是為了確認那個人會不會回頭。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.progressive_antithesis > 0 },
  { id: 'P05-counting-triad', rule: 'counting_triad', expect: 'counting_triad', text: '一股、兩股、三股寒意順著門縫悄無聲息地鑽了進來。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.counting_triad > 0 },
  { id: 'P06-counting-triad-2', rule: 'counting_triad', expect: 'counting_triad', text: '他一步、兩步、三步逼近牆角，影子越拉越長。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.counting_triad > 0 },
  { id: 'P07-anatomy-emotion', rule: 'anatomy_emotion_report', expect: 'anatomy_emotion_report', text: '聽見腳步聲靠近，她的毛細血管瞬間收縮，腎上腺素與心率同步飆升。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.anatomy_emotion_report > 0 },
  { id: 'P08-anatomy-emotion-2', rule: 'anatomy_emotion_report', expect: 'anatomy_emotion_report', text: '那抹笑意落在視網膜上，他表皮起了一層寒意，神經末梢也跟著發緊。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.anatomy_emotion_report > 0 },
  { id: 'P09-speech-aftermath', rule: 'speech_aftermath_cliche', expect: 'speech_aftermath_cliche', text: '話音剛落，整間偏廳突然安靜了下來。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.speech_aftermath_cliche > 0 },
  { id: 'P10-speech-aftermath-2', rule: 'speech_aftermath_cliche', expect: 'speech_aftermath_cliche', text: '這句話落下，眾人不約而同轉過頭盯著門口。', check: (t, o) => scanChineseHumanizerTells(t, o).counts.speech_aftermath_cliche > 0 },
  { id: 'P11-corporate-buzzword', rule: 'corporate_buzzword', expect: 'corporate_buzzword', text: '師兄皺眉道：「你這套劍陣缺乏抓手與底座，根本無法解決實戰痛點。」', check: (t, o) => scanChineseHumanizerTells(t, o).counts.corporate_buzzword > 0 },
  { id: 'P12-corporate-buzzword-2', rule: 'corporate_buzzword', expect: 'corporate_buzzword', text: '江湖客冷哼一聲：「咱們先拉齊訊息，再針對這樁舊怨做個復盤。」', check: (t, o) => scanChineseHumanizerTells(t, o).counts.corporate_buzzword > 0 },

  // CharacterEval endings & speak-human-tw punctuation
  { id: 'C01-interview-question', expect: 'interview_question', text: '他合上筆記本看著你：「接下來你打算怎麼做？」', check: (t) => classifyTurnEnding(t) === 'interview_question' },
  { id: 'C02-waiting-ending', expect: 'waiting_ending', text: '走廊上的燈暗了半盞，她靠著柱子，靜靜在等他開口。', check: (t) => classifyTurnEnding(t) === 'waiting_ending' },
  { id: 'C03-halfwidth-punct', expect: 'speak_human_tw_punct', text: '「等等...你確定這樣沒問題?」太扯了!', check: (t) => normalizeCjkAdjacentHalfwidthPunct(t).text === '「等等……你確定這樣沒問題？」太扯了！' },
]

const HARD_P0_KEYS = new Set([
  'ledger_metaphor', 'strawman_self_defense', 'vague_mystique_shell',
  'detached_echo', 'character_aphorism', 'chronicle_summary',
  'syntax_translationese', 'padding_verb_chain', 'action_inflation',
  'speech_obj_defect', 'dialogue_ai_tone',
  'negative_simile', 'progressive_antithesis', 'counting_triad', 'anatomy_emotion_report',
])

const NEW_CHINESE_RULES = [
  'appositive_role_opener',
  'euro_passive_suo',
  'euro_scope_superlative',
  'abstract_noun_suffix',
  'negative_simile',
  'progressive_antithesis',
  'counting_triad',
  'anatomy_emotion_report',
  'speech_aftermath_cliche',
  'corporate_buzzword',
]

function evalSuites(disabledRules = []) {
  let humanFp = 0
  let humanConcSum = 0
  let cleanSkipped = 0
  const humanFpDetails = []

  for (const sample of HUMAN_GOLDEN) {
    const opts = {
      mode: 'standard',
      disabledRules,
      contextText: sample.contextText || '',
      formalSpeakers: sample.formalSpeakers || [],
    }
    const hits = semanticHits(sample.text, [], opts)
    const hardHits = hits.filter((h) => HARD_P0_KEYS.has(h.key))
    const syn = scanSyntaxAndTranslationese(sample.text, opts)
    const chHum = scanChineseHumanizerTells(sample.text, opts)
    const ledgerHits = scanLedgerMetaphors(sample.text).count
    const povHits = detectOmniscientPovLeak(sample.text).count
    const dlg = analyzeDialogueAiFlavor(sample.text, { formalSpeakers: sample.formalSpeakers || [] })
    const conc = Number(calcAiConcentration(sample.text, opts)?.score ?? 0)
    humanConcSum += conc

    const isFp = hardHits.length > 0 || ledgerHits > 0 || povHits > 0 || dlg.reasons.includes('dialogue_sandwich') || chHum.total > 0 || syn.total >= 2
    if (isFp) {
      humanFp += 1
      humanFpDetails.push(`${sample.id}(${[
        ...hardHits.map((x) => x.key),
        ...Object.keys(syn.counts),
        ...chHum.keys,
        ledgerHits ? 'ledger_raw' : '',
        povHits ? 'pov' : '',
        dlg.reasons.includes('dialogue_sandwich') ? 'sandwich' : '',
      ].filter(Boolean).join(',')})`)
    } else if (conc < 0.14) {
      cleanSkipped += 1
    }
  }

  let slopHits = 0
  const slopMisses = []
  for (const sample of AI_SLOP_CORPUS) {
    const ok = Boolean(sample.check(sample.text, { disabledRules }))
    if (ok) slopHits += 1
    else slopMisses.push(`${sample.id}:${sample.expect}`)
  }

  const fpr = humanFp / HUMAN_GOLDEN.length
  const recall = slopHits / AI_SLOP_CORPUS.length
  const precision = slopHits / Math.max(1, slopHits + humanFp)
  const f1 = (precision + recall) > 0 ? (2 * precision * recall) / (precision + recall) : 0
  const skipRate = cleanSkipped / Math.max(1, HUMAN_GOLDEN.length - humanFp)

  return {
    humanFp,
    humanFpr: fpr,
    humanMeanConc: humanConcSum / HUMAN_GOLDEN.length,
    humanFpDetails,
    skipRate,
    slopHits,
    slopRecall: recall,
    slopMisses,
    f1,
  }
}

let failed = 0
const reportLine = (ok, label, detail) => {
  if (!ok) failed += 1
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${label} | ${detail}`)
}

const baseRes = evalSuites([])
reportLine(
  baseRes.humanFpr <= 0.05,
  'Suite A: Human Golden FPR (<=5%)',
  `${baseRes.humanFp}/${HUMAN_GOLDEN.length} (${(baseRes.humanFpr * 100).toFixed(1)}%) avgConc=${baseRes.humanMeanConc.toFixed(3)} cleanSkip=${(baseRes.skipRate * 100).toFixed(1)}%${baseRes.humanFpDetails.length ? ` hits=[${baseRes.humanFpDetails.join('; ')}]` : ''}`
)
reportLine(
  baseRes.skipRate >= 0.85,
  'Suite A2: Clean Low-Signal Skip (>=85%)',
  `${(baseRes.skipRate * 100).toFixed(1)}%`
)
reportLine(
  baseRes.slopRecall >= 0.92,
  'Suite B: Chinese AI-Slop Recall (>=92%)',
  `${baseRes.slopHits}/${AI_SLOP_CORPUS.length} (${(baseRes.slopRecall * 100).toFixed(1)}%) F1=${baseRes.f1.toFixed(3)}${baseRes.slopMisses.length ? ` missed=[${baseRes.slopMisses.join('; ')}]` : ''}`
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
const cardOnlyStress = buildTurnConstraintHintWithMeta([], 'standard', { styleCardText: fiveSlotCard, maxTotalChars: 110 })
const cardNoMidCut = cardOnlyStress.chars <= 110 && !cardOnlyStress.text.endsWith('…') && cardOnlyStress.text.includes('【量化節奏基準】')
const receiptHonest = flashStress.injectedItems.filter((it) => it.tag === 'EWMA 漂移回正' || it.tag === '原句自照鏡').length === 0
reportLine(
  flashP0Survived && cardNoMidCut && receiptHonest,
  'Suite C: Budget Packing (Flash/No-Cut/Receipt)',
  `flashChars=${flashStress.chars}/1400 p0=${flashP0Survived} cardNoMidCut=${cardNoMidCut} receiptHonest=${receiptHonest}`
)

// Evaluate Suite D: RRF Anchor Matrix
const rrfPool = [
  '[動作緊張] 他翻身躲過飛來的鐵棍，順手抽出短刃逼退對方兩步，腳尖踩碎地面積水。',
  '[動作緊張] 「躲開！」他猛地拉住她往牆角閃避，「右邊屋頂還有人！」「我掩護你！」兩人背靠石柱反擊。',
  '[日常過場] 「今天早點吃嗎？」「隨便煮點麵吧。」「加顆蛋？」「好啊，多放點蔥。」兩人邊聊邊走回巷子裡。',
  '[日常過場] 午後的陽光斜斜照在舊木桌上，他翻開書頁慢慢讀著，窗外偶爾傳來幾聲蟬鳴。',
  '[環境氛圍] 月色落在青石長廊上，薄霧混著潮氣漫過簷下，燈影在水窪裡輕輕晃動。',
  '[情感親密] 「還冷嗎？」「還好。」他輕輕握住她冰涼的手指，靠在肩頭低聲哄著，「馬上到家了。」',
].join('\n---\n')
const rrfChecks = [
  { name: 'action+dial', res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, sceneHint: 'action', driftVector: { drifts: [{ direction: 'dialogue_too_low' }] } }), ok: (r) => r.selected[0].includes('[動作緊張]') && r.selected[0].includes('躲開') },
  { name: 'pure-dial', res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, driftVector: { drifts: [{ direction: 'dialogue_too_low' }] } }), ok: (r) => r.selected.every((x) => x.includes('「')) },
  { name: 'conflict-fallback', res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 2, sceneHint: 'conflict' }), ok: (r) => r.selected.some((x) => x.includes('[日常過場]') || x.includes('[動作緊張]')) },
  { name: 'intimate', res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 1, sceneHint: 'intimate' }), ok: (r) => r.selected[0].includes('[情感親密]') },
  { name: 'atmosphere', res: rotateSampleAnchors(rrfPool, { offset: 0, limit: 1, sceneHint: 'atmosphere' }), ok: (r) => r.selected[0].includes('[環境氛圍]') },
  { name: 'rotation', res: rotateSampleAnchors(rrfPool, { offset: 2, limit: 2 }), ok: (r) => r.selected[0] !== rotateSampleAnchors(rrfPool, { offset: 0, limit: 2 }).selected[0] },
]
const rrfPass = rrfChecks.filter((c) => c.ok(c.res)).length
reportLine(rrfPass === rrfChecks.length, 'Suite D: RRF Anchor Matrix', `${rrfPass}/${rrfChecks.length} passed`)

// Evaluate Suite E: Half-Life Decay
const decayChecks = [
  computeDecayedRecurringHabits([{ turn: 1, keys: ['paired_reversal'] }, { turn: 2, keys: ['paired_reversal'] }, { turn: 3, keys: ['paired_reversal'] }, { turn: 4, keys: [] }, { turn: 5, keys: [] }], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 }).resolvedByCleanStreak.includes('paired_reversal'),
  computeDecayedRecurringHabits([{ turn: 1, keys: [] }, { turn: 2, keys: ['paired_reversal'] }, { turn: 3, keys: ['paired_reversal'] }, { turn: 4, keys: ['paired_reversal'] }], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 }).active.includes('paired_reversal'),
  computeDecayedRecurringHabits([{ turn: 1, keys: [] }, { turn: 2, keys: ['ledger_metaphor'] }, { turn: 3, keys: ['ledger_metaphor'] }], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 }).active.includes('ledger_metaphor'),
  !computeDecayedRecurringHabits([{ turn: 1, keys: ['paired_reversal'] }, { turn: 2, keys: [] }, { turn: 3, keys: [] }, { turn: 4, keys: [] }, { turn: 5, keys: ['paired_reversal'] }, { turn: 6, keys: [] }, { turn: 7, keys: [] }, { turn: 8, keys: [] }, { turn: 9, keys: ['paired_reversal'] }], { field: 'keys', fastKeys: new Set(['ledger_metaphor']), cleanCloseTurns: 2 }).active.includes('paired_reversal'),
  evaluateInterventionEfficacy([{ turn: 1, keys: ['paired_reversal'], injectedHabits: ['paired_reversal'], mirrorSnippets: { paired_reversal: '不是意外，而是安排' } }, { turn: 2, keys: [], injectedHabits: ['paired_reversal'] }, { turn: 3, keys: ['paired_reversal'], injectedHabits: [], mirrorSnippets: { paired_reversal: '不是誤會，而是陷阱' } }]).relapsedHabits.includes('paired_reversal'),
]
reportLine(decayChecks.every(Boolean), 'Suite E: Half-Life Decay / Closure Matrix', `${decayChecks.filter(Boolean).length}/5 passed`)

// Evaluate Suite F: KV-Cache Prefix Determinism
const castProfiles = parseCharacterVoices([
  '林清遠 | 語氣=沉穩克制 | 口頭禪=算了 | 例句=「先等等。」',
  '蘇禾 | 語氣=俐落直率 | 口頭禪=走吧 | 例句=「早看過了。」',
  '顧長安 | 語氣=慢條斯理 | 口頭禪=有趣 | 例句=「不妨坐下聊聊。」',
].join('\n'))
const blocks = [
  { activeText: '顧長安輕敲桌面。', activeCastNames: ['林清遠', '蘇禾', '顧長安'] },
  { activeText: '蘇禾轉身看來。', activeCastNames: ['顧長安', '林清遠', '蘇禾'] },
  { activeText: '林清遠把茶推過去。', activeCastNames: ['蘇禾', '顧長安', '林清遠'] },
  { activeText: '她只是沉默不語。', activeCastNames: ['顧長安', '蘇禾', '林清遠'] },
].map((p) => formatVoiceInjectionBlock(castProfiles, { presentOnly: true, stableOrder: true, maxActive: 6, activeText: p.activeText, activeCastNames: p.activeCastNames }))
reportLine(blocks.every((b) => b === blocks[0]), 'Suite F: KV-Cache Prefix Determinism', blocks.every((b) => b === blocks[0]) ? `4/4 turns byte-identical (${blocks[0].length} chars)` : 'MISMATCH')

// Evaluate Suite G: Tier S/A Quality Gates + Formal Voice Helper
const gOrig = '他停下腳步看著她，這不是意外，而是早就安排好的試探。'
const gClean = scoreRewriteCandidate(gOrig, '他停下腳步看著她，這是早就安排好的試探。', 'standard')
const gFluff = scoreRewriteCandidate(gOrig, '他在深淵與星辰的餘暉下停下腳步，這並不是意外，而是命運的齒輪早就安排好的試探。', 'standard')
const gAntiBiasOk = gClean.ok && gFluff.ok && gClean.score > gFluff.score + 10
const gTraits = extractCardImmutableTraits({ name: '測試卡', description: '林清遠是銀髮灰瞳。' })
const gTraitBlocked = detectImmutableTraitDrift('林清遠甩開銀髮。', '林清遠甩開黑髮。', gTraits).drifted === true
const gBase = buildBaselinePhraseProfile('雨水落在青石板上。'.repeat(12), { maxEntries: 32, excludeTerms: ['林清遠'] })
const gOverrep = discoverOverrepresentedPhrases([1, 2, 3, 4].map((t) => ({ turn: t, burstPhrases: ['眉尾一挑', '青石板', '林清遠'] })), gBase, { excludeTerms: ['林清遠'], minRecentHits: 3 })
const gOverrepOk = gOverrep.includes('眉尾一挑') && !gOverrep.includes('青石板') && !gOverrep.includes('林清遠')
const gClauseOk = detectClauseOverload('他在門口停下腳步的時候，心裡其實已經把前因後果想明白，又擔心現在進去會打擾到裡頭正在商量正事的人，畢竟昨晚剛鬧過一場誤會，再加上今天天氣實在太冷讓人提不起精神，最後還是決定先在廊下多站一會兒。').triggered === true
  && detectClauseOverload('他推開門，衝進雨巷，拔出短刃，翻身閃開，反手扣住來人手腕。').triggered === false
const gRestateOk = detectAdjacentRestatement('這封信條件表面寬厚。換句話說，對方已經封死所有退路。').triggered === true
  && detectAdjacentRestatement('「你確定要走？」「我確定要走。」\n她拎起行李箱走出客廳。').triggered === false
const gFormalOk = isFormalRegisterVoice({ name: '沈硯青', tone: '冷靜理性、分析嚴謹' }) === true
  && isFormalRegisterVoice({ name: '林曉晴', tone: '活潑直率' }) === false
const gPass = [gAntiBiasOk, gTraitBlocked, gOverrepOk, gClauseOk, gRestateOk, gFormalOk].filter(Boolean).length
reportLine(gPass === 6, 'Suite G: Tier S/A + Formal Voice Engines', `${gPass}/6 passed`)

// Per-rule ablation gate (--ablate)
if (RUN_ABLATE) {
  console.log('\n=== Per-Rule Chinese Humanizer Ablation Table (ON vs OFF) ===')
  console.log('Rule                     | Human FPR Δ | Slop Recall Δ | F1 Δ    | Verdict')
  console.log('-------------------------|-------------|---------------|---------|--------')
  for (const rule of NEW_CHINESE_RULES) {
    const offRes = evalSuites([rule])
    const fprDelta = (baseRes.humanFpr - offRes.humanFpr) * 100
    const recDelta = (baseRes.slopRecall - offRes.slopRecall) * 100
    const f1Delta = baseRes.f1 - offRes.f1
    const ok = fprDelta <= 0.1 && f1Delta > 0
    if (!ok) failed += 1
    console.log(
      `${rule.padEnd(24)} | ${(fprDelta >= 0 ? '+' : '') + fprDelta.toFixed(1).padStart(9)}% | ${(recDelta >= 0 ? '+' : '') + recDelta.toFixed(1).padStart(11)}% | ${(f1Delta >= 0 ? '+' : '') + f1Delta.toFixed(3).padStart(6)} | ${ok ? 'KEEP' : 'DROP/TUNE'}`
    )
  }
}

console.log('---')
if (failed > 0) {
  console.error(`CORPUS EVAL FAILED: ${failed} gate(s) failed`)
  process.exit(1)
}
console.log(`CORPUS EVAL PASSED: ALL gates green (${HUMAN_GOLDEN.length} human + ${AI_SLOP_CORPUS.length} slop)`)
