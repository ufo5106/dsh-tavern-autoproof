import {
  stripNonNarrativeBlocks,
  isNonNarrativeHeaderLine,
  isVerbalizedSamplingLeakLine,
  computeL1StyleFingerprint,
  classifyAnchorScene,
  isCooldownExcludedTerm,
  detectLikelyProperNouns,
  detectDialogueBanterLoop,
} from './local-rules.mjs'

const CN_DIGIT_MAP = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }

const BURST_STOP_PHRASES = new Set([
  '的時候', '的时候', '了起來', '了起来', '一個人', '一个人', '不知道', '為什麼', '为什么',
  '並沒有', '并没有', '看著他', '看着他', '看著她', '看着她', '說了一句', '说了一句',
  '點了點頭', '点了点头', '搖了搖頭', '摇了摇头', '轉過頭', '转过头', '低下頭', '低下头',
  '抬起頭', '抬起头', '笑了一聲', '笑了一声', '嘆了口氣', '叹了口气', '忍不住', '不由得',
  '一時間', '一时间', '片刻後', '片刻后', '過了一會', '过了一会', '沒說什麼', '没说什么',
  '沒有說話', '没有说话', '下意識', '下意识', '幾乎是', '几乎是', '這時候', '这时候',
  '只覺得', '只觉得', '隱隱約約', '隐隐约约', '輕輕地', '轻轻地', '慢慢地', '靜靜地', '静静地',
])

const EDGE_FUNC_CHAR_RE = /^[的了在是有和與与把被將将就也都還还又再很太這这那我你他她它們们而並并卻却後后前裡里只才剛刚正已對对從从向往給给著着過过住讓让]/
const EDGE_FUNC_TAIL_RE = /[的了在是有和與与把被將将就也都還还又再很太這这那嗎吗呢吧啊哦呀不沒没對对從从之很最]$/
const DANGLING_DE_RE = /的[\u4e00-\u9fff]$|^[\u4e00-\u9fff]的/
const INNER_CLAUSE_SPLIT_RE = /[我你他她它誰谁把被將将與与跟而並并卻却嗎吗呢吧啊哦呀什怎]/
const BURST_ENTITY_SUFFIX_RE = /(?:同學|同学|老師|老师|教授|先生|小姐|姑娘|公子|大人|殿下|陛下|王爺|王爷|夫人|少爺|少爷|師兄|师兄|師姐|师姐|師父|师父|隊長|队长|會長|会长|學長|学长|學姐|学姐|前輩|前辈|教員|教员|隊|队|府|宮|宫|殿|閣|阁|堂|宗|門|门|派|會|会|社|團|团|幫|帮|館|馆|樓|楼|院|校|學園|学园|大學|大学|中學|中学|高中|商會|商会|客棧|客栈|貨棧|货栈|棧|栈|署|局|司|部|科|室|課|课|組|组|班|街|巷|路|城|鎮|镇|村|山|峰|谷|島|岛|國|国|省|市|區|区|台|臺)$/
const BURST_ENTITY_SPAN_RE = /[\u4e00-\u9fff]{1,4}(?:同學|同学|老師|老师|教授|先生|小姐|姑娘|公子|大人|殿下|陛下|王爺|王爷|夫人|少爺|少爷|師兄|师兄|師姐|师姐|師父|师父|隊長|队长|會長|会长|學長|学长|學姐|学姐|前輩|前辈|教員|教员|戰隊|战队|公會|公会|大樓|大楼|學園|学园|大學|大学|中學|中学|高中|商會|商会|客棧|客栈|貨棧|货栈|王府|府|宮|宫|隊|队)/g
const BURST_NUM_MEASURE_RE = /[一二兩两三四五六七八九十百千萬万\d]+(?:個|个|點|点|分|秒|天|日|月|年|頃|顷|寸|尺|步|次|回|遍|號|号|層|层|條|条|張|张|位|筆|笔)|^[一二兩两三四五六七八九十百千萬万\d]|[一二兩两三四五六七八九十百千萬万\d]$/

// slop-forensics：領域／空間／載具／通訊／器物名詞豁免清單（修復 proof.log 86% burstCooldown 誤傷）
const DOMAIN_SCENE_NOUN_STOP = new Set([
  '車內', '车内', '車廂', '车厢', '車門', '车门', '車窗', '车窗', '車外', '车外',
  '通訊', '通讯', '頻道', '频道', '電梯', '电梯', '設備', '设备', '儀器', '仪器',
  '螢幕', '屏幕', '畫面', '画面', '簾子', '帘子', '方向', '位置', '外圍', '外围',
  '回報', '回报', '報告', '报告', '底下', '辦公', '办公', '桌邊', '桌边', '窗邊', '窗边',
  '門邊', '门边', '走廊', '通道', '大廳', '大厅', '屋內', '屋内', '屋外', '室內', '室内',
  '室外', '樓下', '楼下', '樓上', '楼上', '路口', '街口', '現場', '现场', '目標', '目标',
  '任務', '任务', '情報', '情报', '資料', '资料', '檔案', '档案', '外套', '衣袋', '口袋',
  '袖口', '拉鍊', '拉链', '按鈕', '按钮', '按鍵', '按键', '開關', '开关', '耳機', '耳机',
  '麥克風', '麦克风', '終端', '终端', '系統', '系统', '數據', '数据', '訊號', '信号', '信號',
  '眼鏡', '眼镜', '看臺', '看台', '賽場', '赛场', '賽程', '赛程', '山麓', '座標', '坐标',
  '設計圖', '设计图', '選手', '选手', '前鋒', '前锋', '後衛', '后卫', '裁判', '觀眾', '观众',
])
const SCENE_COMPOUND_NOUN_RE = /(?:通道|走廊|大廳|大厅|山麓|山頂|山顶|看臺|看台|賽場|赛场|賽程|赛程|會場|会场|位置|區域|区域|範圍|范围|路線|路线|軌線|轨线|座標|坐标|終端|终端|螢幕|屏幕|信號|信号|訊號|讯号|數據|数据|紀錄|记录|名冊|名册|設計圖|设计图|封存袋|識別證|识别证|安全帶|安全带|擴音器|扩音器|攝影機|摄影机)/
const TRUNCATED_SCENE_SLICE_RE = /(?:^[手央衛卫][通位]|[\u4e00-\u9fff]{2}通$|^[\u4e00-\u9fff]通道$|清晨$|天光|微亮$)/
const BROKEN_2CHAR_SLICE_RE = /(?:^[然刻次步處处側侧方邊边內内外裡裏前][抬垂挑勾抿敲瞥盯笑嘆叹哼閃闪顫颤頓顿攥掐咬]$|^[臂腿膝][抬垂彎弯]$|^推眼$)/
const FRAGMENT_PREP_START_RE = /^[進出进從从往向朝到於于在把被給给對对沿順顺]/
const FRAGMENT_LOC_END_RE = /[內内外裡裏上下前後后左右旁中邊边間间]$/
const MANNERISM_POSITIVE_RE = /(?:指尖|指節|指节|指腹|骨節|骨节|手背|手腕|眉|眼|瞳|眸|唇|嘴角|喉|鼻|睫毛|肩|掌心|呼吸|尾音|語氣|语气|氣息|气息|輕輕|轻轻|緩緩|缓缓|微微|淡淡|敲|抿|挑|勾|垂|抬|閃|闪|顫|颤|頓|顿|嘆|叹|笑|哼|嗤|盯|瞥|移開|移开|收回|停頓|停顿|半拍|不自覺|不自觉|下意識|下意识|慢條斯理|慢条斯理|不動聲色|不动声色|攥|掐|咬)/

/**
 * 判斷跨輪候選冷卻詞是否真正屬於「敘事修辭／微動作口癖」，
 * 排除劇情場景名詞（如車內／通訊／電梯／設備／長廊通道／設計圖）與截斷殘片（如進外套內／然抬／臂抬／刻抬）。
 */
export function isStylisticMannerismCandidate(phrase = '') {
  const p = String(phrase || '').trim()
  if (p.length < 2) return false
  if (DOMAIN_SCENE_NOUN_STOP.has(p)) return false
  if (SCENE_COMPOUND_NOUN_RE.test(p) || TRUNCATED_SCENE_SLICE_RE.test(p)) return false
  if (p.length === 2 && BROKEN_2CHAR_SLICE_RE.test(p)) return false
  // 拒絕純介詞／趨向動詞＋方位詞的截斷殘片（如「進外套內」「往車外」）
  if (FRAGMENT_PREP_START_RE.test(p) && FRAGMENT_LOC_END_RE.test(p)) return false
  if (FRAGMENT_PREP_START_RE.test(p) && !MANNERISM_POSITIVE_RE.test(p)) return false
  // 2 字詞若結尾為方位字且非神態口癖，拒絕（避免「桌邊／門邊／車內」誤冷卻）
  if (p.length === 2 && FRAGMENT_LOC_END_RE.test(p) && !MANNERISM_POSITIVE_RE.test(p)) return false
  // 2 字詞必須有明確神態／微動作特徵；3–4 字以上只要非領域名詞與非殘片，允許追蹤跨輪重複意象／短語（如「窗邊掛著銅鈴」）
  if (p.length === 2 && !MANNERISM_POSITIVE_RE.test(p)) return false
  return true
}

/**
 * 載入舊存檔時無損清除已被證實為誤傷的舊冷卻詞（不刪除任何輪次與指標）。
 */
export function sanitizeLegacyHistoryEntries(history = [], excludeTerms = []) {
  if (!Array.isArray(history)) return { history: [], removedPhrases: 0, removedTics: 0 }
  let removedPhrases = 0
  let removedTics = 0
  for (const h of history) {
    if (!h || typeof h !== 'object') continue
    if (Array.isArray(h.burstPhrases)) {
      const before = h.burstPhrases.length
      h.burstPhrases = h.burstPhrases.filter((p) => (
        isStylisticMannerismCandidate(p) && !isCooldownExcludedTerm(p, excludeTerms)
      ))
      removedPhrases += Math.max(0, before - h.burstPhrases.length)
    }
    if (h.burstTics2 && typeof h.burstTics2 === 'object') {
      const next = {}
      for (const [k, v] of Object.entries(h.burstTics2)) {
        if (isStylisticMannerismCandidate(k) && !isCooldownExcludedTerm(k, excludeTerms)) {
          next[k] = v
        } else {
          removedTics += 1
        }
      }
      h.burstTics2 = next
    }
  }
  return { history, removedPhrases, removedTics }
}

// Flash 正向微對照庫（依據 Vrabcová et al. arXiv:2503.22395「粉紅大象效應」，全部 <=78 字）
export const FLASH_AFFIRMATIVE_MICRO_PAIRS = Object.freeze({
  dialogue_ai_tone: {
    trad: '❌「這不是意外，是代價。」→ ✅ 直接說大白話：「有人故意放他進來的。」',
    simp: '❌「这不是意外，是代价。」→ ✅ 直接说大白话：「有人故意放他进来的。」',
  },
  dialogue_sandwich: {
    trad: '❌ 每句都插「語氣很平，手卻攥緊」→ ✅ 改讓角色直接接話，偶爾配具體動作。',
    simp: '❌ 每句都插「语气很平，手却攥紧」→ ✅ 改让角色直接接话，偶尔配具体动作。',
  },
  iso_rhythm: {
    trad: '❌ 連續三句同長逗號句 → ✅ 拉開長短落差：短句斷節拍，長句帶動作。',
    simp: '❌ 连续三句同长逗号句 → ✅ 拉开长短落差：短句断节拍，长句带动作。',
  },
  comma_chain: {
    trad: '❌ 單句連打五個逗號解釋 → ✅ 拆成兩句，動詞直接往前推。',
    simp: '❌ 单句连打五个逗号解释 → ✅ 拆成两句，动词直接往前推。',
  },
  ending_monotony: {
    trad: '❌ 連三輪用同類句式收尾 → ✅ 改停在手邊物件小動作或現場聲響。',
    simp: '❌ 连三轮用同类句式收尾 → ✅ 改停在手边物件小动作或现场声响。',
  },
  interview_question: {
    trad: '❌ 句尾問「你打算怎麼做？」→ ✅ 停在角色動作或眼神，把球留給場景。',
    simp: '❌ 句尾问「你打算怎么做？」→ ✅ 停在角色动作或眼神，把球留给场景。',
  },
  waiting_ending: {
    trad: '❌ 段尾寫「他在等她開口。」→ ✅ 改寫正在發生的具體小動作或聲音。',
    simp: '❌ 段尾写「他在等她开口。」→ ✅ 改写正在发生的具体小动作或声音。',
  },
  ledger_metaphor: {
    trad: '❌「這筆人情帳兩清」→ ✅ 直接寫態度：「這回算我欠你，往後有用得著開口。」',
    simp: '❌「这笔人情账两清」→ ✅ 直接写态度：「这回算我欠你，往后用得着开口。」',
  },
  paired_reversal: {
    trad: '❌「不是害怕，而是清醒」→ ✅ 直接說正面狀態：「他沒慌，腦子反倒更清醒。」',
    simp: '❌「不是害怕，而是清醒」→ ✅ 直接说正面状态：「他没慌，脑子反倒更清醒。」',
  },
  negative_simile: {
    trad: '❌「不像在笑，更像在警告」→ ✅ 直接給畫面：「她笑意冷硬，分明是在警告。」',
    simp: '❌「不像在笑，更像在警告」→ ✅ 直接给画面：「她笑意冷硬，分明是在警告。」',
  },
  euro_passive_suo: {
    trad: '❌「被恐懼所籠罩」→ ✅ 換主動動詞：「寒意漫上背脊，他指尖一涼。」',
    simp: '❌「被恐惧所笼罩」→ ✅ 换主动动词：「寒意漫上背脊，他指尖一凉。」',
  },
  counting_triad: {
    trad: '❌「一步、兩步、三步逼近」→ ✅ 一筆寫實：「他踩著碎石緩步逼近。」',
    simp: '❌「一步、两步、三步逼近」→ ✅ 一笔写实：「他踩着碎石缓步逼近。」',
  },
  anatomy_emotion_report: {
    trad: '❌「心率與腎上腺素飆升」→ ✅ 寫身體動作：「她手心發汗，呼吸急了兩分。」',
    simp: '❌「心率与肾上腺素飙升」→ ✅ 写身体动作：「她手心发汗，呼吸急了两分。」',
  },
})

export function formatFlashAffirmativeHint(key = '', toScript = 'trad') {
  const entry = FLASH_AFFIRMATIVE_MICRO_PAIRS[key]
  if (!entry) return ''
  return toScript === 'simp' ? entry.simp : entry.trad
}

function hasPhraseOverlap(a, b) {
  if (!a || !b) return false
  if (a.includes(b) || b.includes(a)) return true
  if (Math.min(a.length, b.length) <= 5) {
    for (let i = 0; i <= a.length - 2; i++) {
      if (b.includes(a.slice(i, i + 2))) return true
    }
  }
  return false
}

export function parseStyleCardTargets(styleCardText = '') {
  const txt = String(styleCardText ?? '').trim()
  if (!txt) {
    return {
      hasCardTarget: false,
      shortSentRatio: null,
      avgParaLen: null,
      dialogueRatio: null,
      dashPer1k: null,
      ellipsisPer1k: null,
    }
  }

  const pureShortM = txt.match(/純敘事短句(?:\s*[（(]\s*(?:<=?|≤|小於等於|小于等于)?\s*15\s*字\s*[）)])?\s*(?:約|约)?\s*(?:佔比|占比|佔|占|為|为)?\s*(?:約|约)?\s*(\d{1,3})\s*%/)
  const shortM = pureShortM || txt.match(/短句(?:\s*[（(]\s*(?:<=?|≤|小於等於|小于等于)?\s*15\s*字\s*[）)])?\s*(?:約|约)?\s*(?:佔比|占比|佔|占|為|为)?\s*(?:約|约)?\s*(\d{1,3})\s*%/)
  const pureParaM = txt.match(/純敘事段均[^（(。\n]{0,14}[（(]\s*(?:約|约)?\s*(\d{1,4})\s*字/)
  const paraM = pureParaM || txt.match(/段均[^（(。\n]{0,14}[（(]\s*(?:約|约)?\s*(\d{1,4})\s*字\s*[）)]/) || txt.match(/平均段[長长]\s*(?:約|约)?\s*(\d{1,4})\s*字/)
  const dialPctM = txt.match(/(?:對話行|对话行|對白行|对白行|對話|对话|對白|对白)(?:佔比|占比|比例)?\s*(?:約|约|為|为|佔|占)?\s*(?:佔比|占比|佔|占)?\s*(?:約|约)?\s*(\d{1,3})\s*%/)
  const dialChengM = !dialPctM ? txt.match(/(?:對話行|对话行|對白行|对白行)[^。\n]{0,8}?([一二三四五六七八九])成(半)?/) : null
  const dashM = txt.match(/(?:破折號|破折号)\s*(?:約|约)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:次)?\s*\/\s*千字/)
  const ellM = txt.match(/(?:省略號|省略号)\s*(?:約|约)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:次)?\s*\/\s*千字/)

  const shortSentRatio = shortM ? Number(shortM[1]) : null
  const avgParaLen = paraM ? Number(paraM[1]) : null
  const dialogueRatio = dialPctM
    ? Number(dialPctM[1])
    : (dialChengM && CN_DIGIT_MAP[dialChengM[1]] ? CN_DIGIT_MAP[dialChengM[1]] * 10 + (dialChengM[2] ? 5 : 0) : null)
  const dashPer1k = dashM ? Number(dashM[1]) : null
  const ellipsisPer1k = ellM ? Number(ellM[1]) : null

  const hasCardTarget = [shortSentRatio, avgParaLen, dialogueRatio, dashPer1k, ellipsisPer1k].some((v) => v != null && Number.isFinite(v))
  return {
    hasCardTarget,
    shortSentRatio,
    avgParaLen,
    dialogueRatio,
    dashPer1k,
    ellipsisPer1k,
  }
}

export function extractTurnStylometry(text = '') {
  const cleaned = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
    .join('\n')

  if (!cleaned) {
    return {
      totalChars: 0,
      tooShort: true,
      shortSentRatio: 0,
      avgSentLen: 0,
      sentLenStdDev: 0,
      avgParaLen: 0,
      dialogueRatio: 0,
      dashPer1k: 0,
      ellipsisPer1k: 0,
    }
  }

  const fp = computeL1StyleFingerprint(cleaned)
  const sentLens = cleaned
    .split(/[。！？!?\n]+/)
    .map((s) => s.replace(/[\s「」『』“”"（）()《》…—，、；：,.]/g, '').length)
    .filter((n) => n >= 2)

  let sentLenStdDev = 0
  if (sentLens.length >= 2) {
    const mean = sentLens.reduce((a, b) => a + b, 0) / sentLens.length
    const variance = sentLens.reduce((a, b) => a + (b - mean) ** 2, 0) / sentLens.length
    sentLenStdDev = Math.round(Math.sqrt(variance) * 10) / 10
  }

  return {
    totalChars: fp.totalChars,
    tooShort: fp.totalChars < 80,
    shortSentRatio: fp.shortSentRatio,
    avgSentLen: fp.avgSentLen,
    sentLenStdDev,
    avgParaLen: fp.avgParaLen,
    narrShortSentRatio: fp.narrShortSentRatio,
    narrAvgParaLen: fp.narrAvgParaLen,
    dialogueRatio: fp.dialogueRatio,
    dashPer1k: fp.dashPer1k,
    ellipsisPer1k: fp.ellipsisPer1k,
  }
}

export function computeStyleDriftVector(history = [], { styleCardText = '', alpha = 0.45, isGroupChat = false, sceneKind = '' } = {}) {
  const empty = {
    active: false,
    source: 'none',
    ewma: null,
    baseline: null,
    drifts: [],
    hints: [],
    isGreen: true,
    summary: '',
  }
  if (!Array.isArray(history) || !history.length) return empty

  const allValid = history.filter((h) => h?.stylo && !h.stylo.tooShort && Number(h.stylo.totalChars) >= 100)
  const valid = allValid.slice(-6)
  if (valid.length < 2) return empty

  const k = Math.max(0.1, Math.min(0.9, Number(alpha) || 0.45))
  const dims = ['shortSentRatio', 'avgParaLen', 'dialogueRatio', 'dashPer1k', 'ellipsisPer1k', 'sentLenStdDev']
  const ewma = {}
  for (const dim of dims) {
    let val = Number(valid[0].stylo[dim]) || 0
    for (let i = 1; i < valid.length; i++) {
      const cur = Number(valid[i].stylo[dim]) || 0
      val = k * cur + (1 - k) * val
    }
    ewma[dim] = Math.round(val * 10) / 10
  }

  const cardTargets = parseStyleCardTargets(styleCardText)
  let source = cardTargets.hasCardTarget ? 'style_card' : 'none'
  const baseline = {
    shortSentRatio: cardTargets.shortSentRatio,
    avgParaLen: cardTargets.avgParaLen,
    dialogueRatio: cardTargets.dialogueRatio,
    dashPer1k: cardTargets.dashPer1k,
    ellipsisPer1k: cardTargets.ellipsisPer1k,
  }

  if (!cardTargets.hasCardTarget && allValid.length >= 3) {
    const cleanEarly = allValid.filter((h) => Number.isFinite(h.concentration) ? h.concentration < 0.25 : true).slice(0, 2)
    const anchors = cleanEarly.length >= 2 ? cleanEarly : allValid.slice(0, 2)
    source = 'session_anchor'
    for (const dim of ['shortSentRatio', 'avgParaLen', 'dialogueRatio', 'dashPer1k', 'ellipsisPer1k']) {
      const avg = anchors.reduce((s, h) => s + (Number(h.stylo[dim]) || 0), 0) / anchors.length
      baseline[dim] = Math.round(avg * 10) / 10
    }
  }

  const drifts = []
  if (baseline.shortSentRatio != null) {
    const t = baseline.shortSentRatio
    const c = Math.round(ewma.shortSentRatio)
    if (ewma.shortSentRatio <= t - 16) {
      drifts.push({
        dim: 'shortSentRatio',
        direction: 'too_long_sentences',
        target: t,
        current: c,
        severity: (t - ewma.shortSentRatio) / 16,
        hint: `【文風回正】近幾輪敘事句明顯拉長（短句佔比由基準 ${t}% 滑至 ${c}%），本輪請壓短敘事句、恢復短句呼吸。`,
      })
    } else if (ewma.shortSentRatio >= t + 22) {
      drifts.push({
        dim: 'shortSentRatio',
        direction: 'too_choppy_sentences',
        target: t,
        current: c,
        severity: (ewma.shortSentRatio - t) / 22,
        hint: `【文風回正】近幾輪短句過密（短句佔比升至 ${c}%，高於基準 ${t}%），本輪請適度銜接連貫長短句。`,
      })
    }
  }

  if (baseline.avgParaLen != null && baseline.avgParaLen > 0) {
    const t = Math.round(baseline.avgParaLen)
    const c = Math.round(ewma.avgParaLen)
    const hi = Math.max(t * 1.55, t + 28)
    if (ewma.avgParaLen >= hi) {
      drifts.push({
        dim: 'avgParaLen',
        direction: 'para_bloated',
        target: t,
        current: c,
        severity: ewma.avgParaLen / Math.max(1, hi),
        hint: `【文風回正】近幾輪段落明顯膨脹（段均由基準 ${t} 字升至 ${c} 字），本輪請適度拆分過長敘事段。`,
      })
    } else if (t >= 50 && ewma.avgParaLen <= t * 0.52) {
      drifts.push({
        dim: 'avgParaLen',
        direction: 'para_too_thin',
        target: t,
        current: c,
        severity: (t * 0.52) / Math.max(1, ewma.avgParaLen),
        hint: `【文風回正】近幾輪段落過碎（段均由基準 ${t} 字縮至 ${c} 字），本輪請合併連貫描寫成自然段落。`,
      })
    }
  }

  if (baseline.dialogueRatio != null) {
    const t = Math.round(baseline.dialogueRatio)
    const c = Math.round(ewma.dialogueRatio)
    const recentScenes = valid.slice(-2).map((h) => String(h?.sceneKind || '').trim())
    const isInteractiveScene = ['dialogue', 'intimate', 'conflict'].includes(String(sceneKind || '').trim())
      || recentScenes.some((sc) => ['dialogue', 'intimate', 'conflict'].includes(sc))
    const dialHiThreshold = isInteractiveScene ? Math.max(t + 42, 86) : (t + 24)
    if (ewma.dialogueRatio <= t - 22) {
      drifts.push({
        dim: 'dialogueRatio',
        direction: 'dialogue_too_low',
        target: t,
        current: c,
        severity: (t - ewma.dialogueRatio) / 22,
        hint: `【文風回正】近幾輪對白比例下滑（由基準 ${t}% 降至 ${c}%），本輪請減少大段旁白轉述，多用人物直接對白推進。`,
      })
    } else if (!isGroupChat && ewma.dialogueRatio >= dialHiThreshold) {
      drifts.push({
        dim: 'dialogueRatio',
        direction: 'dialogue_too_high',
        target: t,
        current: c,
        severity: (ewma.dialogueRatio - dialHiThreshold + 24) / 24,
        hint: `【文風回正】近幾輪對白佔比偏高（升至 ${c}%，高於基準 ${t}%），本輪請補回必要的現場動作與環境質感。`,
      })
    }
  }

  if (baseline.dashPer1k != null) {
    const t = baseline.dashPer1k
    const c = ewma.dashPer1k
    const hi = Math.max(t + 1.8, 2.4)
    if (c >= hi) {
      drifts.push({
        dim: 'dashPer1k',
        direction: 'dash_overload',
        target: t,
        current: c,
        severity: c / hi,
        hint: `【文風回正】近幾輪破折號偏密（${c}/千字，高於基準 ${t}/千字），本輪請改用逗號或短句切分。`,
      })
    }
  }

  if (baseline.ellipsisPer1k != null) {
    const t = baseline.ellipsisPer1k
    const c = ewma.ellipsisPer1k
    const hi = Math.max(t + 3.0, 5.5)
    if (c >= hi) {
      drifts.push({
        dim: 'ellipsisPer1k',
        direction: 'ellipsis_overload',
        target: t,
        current: c,
        severity: c / hi,
        hint: `【文風回正】近幾輪省略號過密（${c}/千字，高於基準 ${t}/千字），本輪請減少懸停省略號。`,
      })
    }
  }

  if (valid.slice(-3).length >= 3 && ewma.sentLenStdDev > 0 && ewma.sentLenStdDev < 5.5) {
    drifts.push({
      dim: 'sentLenStdDev',
      direction: 'flat_sentence_variance',
      target: 8,
      current: ewma.sentLenStdDev,
      severity: 5.5 / Math.max(0.5, ewma.sentLenStdDev),
      hint: `【文風回正】近幾輪句長方差過低（標準差僅 ${ewma.sentLenStdDev} 字），請刻意拉開一口氣長句與極短斷句的落差。`,
    })
  }

  drifts.sort((a, b) => b.severity - a.severity)
  const dirLabel = {
    too_long_sentences: '句長偏長',
    too_choppy_sentences: '短句過密',
    para_bloated: '段均膨脹',
    para_too_thin: '段落過碎',
    dialogue_too_low: '對白下滑',
    dialogue_too_high: '對白過滿',
    dash_overload: '破折號偏密',
    ellipsis_overload: '省略號偏密',
    flat_sentence_variance: '句長單一',
  }
  const summary = drifts.length
    ? drifts.slice(0, 2).map((d) => `${dirLabel[d.direction] || d.direction}(${d.current}←${d.target})`).join(' · ')
    : (source !== 'none' ? '綠區穩定' : '')

  return {
    active: source !== 'none' || drifts.length > 0,
    source,
    ewma,
    baseline,
    drifts,
    hints: drifts.slice(0, 2).map((d) => d.hint),
    isGreen: drifts.length === 0,
    summary,
  }
}

const COMMON_2CHAR_STOP = new Set([
  '一下', '出來', '出来', '進去', '进去', '一點', '一点', '沒有', '没有', '自己', '慢慢', '突然',
  '今天', '明天', '昨天', '昨晚', '今晚', '早上', '晚上', '下午', '中午', '時間', '时间', '時候', '时候',
  '地方', '聲音', '声音', '身體', '身体', '眼睛', '臉上', '脸上', '手裡', '手里', '身邊', '身边',
  '門口', '门口', '走廊', '房間', '房间', '桌子', '椅子', '衣服', '外套', '手機', '手机', '書包', '书包',
  '玻璃', '東西', '东西', '事情', '樣子', '样子', '表情', '動作', '动作', '目光', '視線', '视线',
  '呼吸', '語氣', '语气', '兩人', '两人', '個人', '个人', '一個', '一个', '兩個', '两个',
  '一次', '兩次', '一些', '這種', '这种', '那種', '那种', '這個', '这个', '那個', '那个', '這裡', '这里',
  '那裡', '那里', '裡面', '里面', '外面', '上面', '下面', '旁邊', '旁边', '前面', '後面', '后面',
  '下來', '下来', '起來', '起来', '過去', '过去', '過來', '过来', '回去', '回来', '回來', '出去',
  '開始', '开始', '繼續', '继续', '已經', '已经', '還是', '还是', '可以', '應該', '应该', '知道',
  '覺得', '觉得', '看到', '看見', '看见', '聽到', '听到', '聽見', '听见', '說話', '说话', '開口', '开口',
  '點頭', '点头', '搖頭', '摇头', '轉身', '转身', '停下', '站著', '站着', '坐著', '坐着', '走過', '走过',
  '看著', '看着', '跟著', '跟着', '最後', '最后', '然後', '然后', '因為', '因为', '所以', '但是',
  '不過', '不过', '雖然', '虽然', '如果', '只是', '就是', '不是', '不會', '不会', '不能',
  '什麼', '什么', '怎麼', '怎么', '哪裡', '哪里', '一直', '一起', '重新', '剛剛', '刚刚', '剛才', '刚才',
  '有些', '有點', '有点', '似乎', '好像', '仿佛', '彷彿', '幾乎', '几乎', '完全', '稍微', '輕輕', '轻轻',
  '緩緩', '缓缓', '漸漸', '渐渐', '依然', '依舊', '依旧', '終於', '终于', '立刻', '馬上', '马上',
  '十分', '非常', '相當', '相当', '確實', '确实', '果然', '自然', '本來', '本来', '原本', '其實', '其实',
  '順便', '顺便', '隨即', '随即', '緊接', '紧接', '同時', '同时', '另外', '除了', '包括', '關於', '关于',
  '沿著', '沿着', '朝著', '朝着', '對著', '对着', '為了', '为了', '由於', '由于', '即使', '儘管', '尽管',
])

function stripDialogueQuotesForBurst(text = '') {
  return String(text ?? '').replace(/「[^「」\n]*」|“[^“”\n]*”|『[^『』\n]*』|"[^"\n]*"/g, '｜')
}

export function extractTurn2CharTics(text = '', { excludeTerms = [], limit = 36 } = {}) {
  const body = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
    .join('\n')
  if (!body) return {}

  const autoExcluded = detectLikelyProperNouns(body)
  const allExcluded = [...new Set([...(Array.isArray(excludeTerms) ? excludeTerms : []), ...autoExcluded])]
  const narration = stripDialogueQuotesForBurst(body)
    .replace(BURST_ENTITY_SPAN_RE, '｜')
    .replace(/[一二兩两三四五六七八九十百千萬万\d]+(?:個|个|點|点|分|秒|天|日|月|年|頃|顷|寸|尺|步|次|回|遍|號|号|層|层|條|条|張|张|位|筆|笔)/g, '｜')

  const counts = new Map()
  const chunks = narration.split(/[^\u4e00-\u9fff]+/).filter((c) => c.length >= 2)
  for (const chunk of chunks) {
    for (let i = 0; i <= chunk.length - 2; i++) {
      const tok = chunk.slice(i, i + 2)
      if (COMMON_2CHAR_STOP.has(tok)) continue
      if (EDGE_FUNC_CHAR_RE.test(tok) || EDGE_FUNC_TAIL_RE.test(tok)) continue
      if (INNER_CLAUSE_SPLIT_RE.test(tok) || BURST_ENTITY_SUFFIX_RE.test(tok) || BURST_NUM_MEASURE_RE.test(tok)) continue
      if (isCooldownExcludedTerm(tok, allExcluded)) continue
      if (!isStylisticMannerismCandidate(tok)) continue
      counts.set(tok, (counts.get(tok) || 0) + 1)
    }
  }

  return Object.fromEntries(
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
  )
}

export function extractTurnBurstPhrases(text = '', { excludeTerms = [], limit = 64 } = {}) {
  const body = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
    .join('\n')
  if (!body) return []

  const autoExcluded = detectLikelyProperNouns(body)
  const allExcluded = [...new Set([...(Array.isArray(excludeTerms) ? excludeTerms : []), ...autoExcluded])]
  const isInvalidBurst = (sub) => (
    BURST_STOP_PHRASES.has(sub)
    || EDGE_FUNC_CHAR_RE.test(sub)
    || EDGE_FUNC_TAIL_RE.test(sub)
    || DANGLING_DE_RE.test(sub)
    || INNER_CLAUSE_SPLIT_RE.test(sub)
    || BURST_ENTITY_SUFFIX_RE.test(sub)
    || BURST_NUM_MEASURE_RE.test(sub)
    || isCooldownExcludedTerm(sub, allExcluded)
    || !isStylisticMannerismCandidate(sub)
  )

  const counts = new Map()
  const sanitizedBody = stripDialogueQuotesForBurst(body)
    .replace(BURST_ENTITY_SPAN_RE, '｜')
    .replace(/[一二兩两三四五六七八九十百千萬万\d]+(?:個|个|點|点|分|秒|天|日|月|年|頃|顷|寸|尺|步|次|回|遍|號|号|層|层|條|条|張|张|位|筆|笔)/g, '｜')
  const chunks = sanitizedBody.split(/[。！？!?，,；;：:「」『』“”"（）()｜\n\s]+/).filter((c) => /^[\u4e00-\u9fff]{3,18}$/.test(c))
  for (const chunk of chunks) {
    if (chunk.length <= 5) {
      if (!isInvalidBurst(chunk)) {
        counts.set(chunk, (counts.get(chunk) || 0) + 1)
      }
      continue
    }
    for (let len = 4; len >= 3; len--) {
      for (let i = 0; i <= chunk.length - len; i++) {
        const sub = chunk.slice(i, i + len)
        if (isInvalidBurst(sub)) continue
        counts.set(sub, (counts.get(sub) || 0) + 1)
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([p]) => p)
    .slice(0, limit)
}

export function computeCrossTurnBurstCooldown(history = [], { excludeTerms = [], minTurns = 3, limit = 4 } = {}) {
  if (!Array.isArray(history) || history.length < minTurns) return []
  const recent = history.slice(-6)
  const turnSets = new Map()
  const anchorTurns = new Map()
  const anchorPhrases = new Map()

  const isCleanPhrase = (p) => {
    if (p.length < 3 || BURST_STOP_PHRASES.has(p)) return false
    if (EDGE_FUNC_CHAR_RE.test(p) || EDGE_FUNC_TAIL_RE.test(p) || DANGLING_DE_RE.test(p) || INNER_CLAUSE_SPLIT_RE.test(p)) return false
    if (BURST_ENTITY_SUFFIX_RE.test(p) || BURST_NUM_MEASURE_RE.test(p)) return false
    if (isCooldownExcludedTerm(p, excludeTerms)) return false
    if (!isStylisticMannerismCandidate(p)) return false
    return true
  }

  for (let i = 0; i < recent.length; i++) {
    const h = recent[i]
    const list = Array.isArray(h?.burstPhrases) ? h.burstPhrases : []
    const tag = h?.turn ?? i
    for (const raw of list) {
      const p = String(raw || '').trim()
      if (!isCleanPhrase(p)) continue
      if (!turnSets.has(p)) turnSets.set(p, new Set())
      turnSets.get(p).add(tag)
      // 3-char anchor clustering so prefix-shifted windows (e.g. 窗邊掛著 vs 邊掛著銅) merge across turns
      for (let j = 0; j <= p.length - 3; j++) {
        const anc = p.slice(j, j + 3)
        if (!isCleanPhrase(anc)) continue
        if (!anchorTurns.has(anc)) {
          anchorTurns.set(anc, new Set())
          anchorPhrases.set(anc, new Map())
        }
        anchorTurns.get(anc).add(tag)
        const pm = anchorPhrases.get(anc)
        if (!pm.has(p)) pm.set(p, new Set())
        pm.get(p).add(tag)
      }
    }
  }

  const candidateScores = []
  const seenCand = new Set()
  for (const [p, set] of turnSets.entries()) {
    if (set.size >= minTurns) {
      candidateScores.push({ term: p, turns: set.size, total: set.size, len: p.length })
      seenCand.add(p)
    }
  }
  for (const [anc, set] of anchorTurns.entries()) {
    if (set.size < minTurns) continue
    const pm = anchorPhrases.get(anc)
    const bestPhrase = [...pm.entries()]
      .sort((a, b) => b[1].size - a[1].size || b[0].length - a[0].length)[0]?.[0] || anc
    if (!seenCand.has(bestPhrase)) {
      candidateScores.push({ term: bestPhrase, turns: set.size, total: set.size, len: bestPhrase.length })
      seenCand.add(bestPhrase)
    }
  }

  // Generalized 2-char narrator mannerism promotion (no fixed banned-word list needed)
  const turnSets2 = new Map()
  const total2 = new Map()
  for (let i = 0; i < recent.length; i++) {
    const h = recent[i]
    const tics = h?.burstTics2
    if (!tics || typeof tics !== 'object') continue
    const tag = h?.turn ?? i
    for (const [rawTok, rawCnt] of Object.entries(tics)) {
      const tok = String(rawTok || '').trim()
      if (tok.length !== 2 || COMMON_2CHAR_STOP.has(tok)) continue
      if (EDGE_FUNC_CHAR_RE.test(tok) || EDGE_FUNC_TAIL_RE.test(tok) || INNER_CLAUSE_SPLIT_RE.test(tok)) continue
      if (BURST_ENTITY_SUFFIX_RE.test(tok) || BURST_NUM_MEASURE_RE.test(tok)) continue
      if (isCooldownExcludedTerm(tok, excludeTerms)) continue
      if (!isStylisticMannerismCandidate(tok)) continue
      const n = Math.max(0, Number(rawCnt) || 0)
      if (!n) continue
      if (!turnSets2.has(tok)) turnSets2.set(tok, new Set())
      turnSets2.get(tok).add(tag)
      total2.set(tok, (total2.get(tok) || 0) + n)
    }
  }
  for (const [tok, set] of turnSets2.entries()) {
    const tot = total2.get(tok) || 0
    if (set.size >= Math.max(4, minTurns + 1) || (set.size >= minTurns && tot >= 5)) {
      candidateScores.push({ term: tok, turns: set.size, total: tot, len: 2 })
    }
  }

  candidateScores.sort((a, b) => (
    b.turns - a.turns
    || (b.len >= 3 ? 1 : 0) - (a.len >= 3 ? 1 : 0)
    || b.total - a.total
    || b.len - a.len
  ))

  const out = []
  for (const { term } of candidateScores) {
    if (out.some((kept) => hasPhraseOverlap(kept, term))) continue
    out.push(term)
    if (out.length >= limit) break
  }
  return out
}

export function extractHabitMirrorSnippets(text = '', { structuralFlags = [], keys = [] } = {}) {
  const body = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
    .join('\n')
  if (!body) return {}

  const active = new Set([...(structuralFlags || []), ...(keys || [])])
  const out = {}
  const trimClip = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 24)

  if (active.has('dialogue_sandwich')) {
    const contrastM = body.match(/(?:語氣|语气|聲音|声音)[^。！？\n]{1,8}[，,][^。！？\n]{0,4}卻[^。！？\n]{2,10}/)
    if (contrastM) {
      out.dialogue_sandwich = trimClip(contrastM[0])
    } else {
      const midM = body.match(/[」』”"]([^「『“”"\n。！？]{4,18})[「『“"]/)
      const inner = midM ? midM[1].trim().replace(/^[，,、\s]+|[，,、\s]+$/g, '') : ''
      if (inner && inner.length >= 5) {
        out.dialogue_sandwich = trimClip(`「…」${inner}「…」`)
      }
    }
  }
  if (active.has('paired_reversal') || active.has('omitted_antithesis')) {
    const m = body.match(/(?:不是|並非|并非)[^。！？\n]{2,10}[，,]\s*(?:而是|是)[^。！？\n]{2,10}/)
    if (m) out.paired_reversal = trimClip(m[0])
  }
  if (active.has('ledger_metaphor')) {
    const m = body.match(/[^，,。！？\n]{0,6}(?:幾筆帳|几笔账|人情帳|人情账|還帳|还账|算帳|算账|拖帳|拖账|賴帳|赖账|掛帳|挂账|記帳|记账|翻舊帳|翻旧账|一筆也不算|一笔也不算|報帳|报账|兩清|两清|扯平|一碼歸一碼|一码归一码|連本帶利|连本带利|欠條|欠条|籌碼|筹码)[^，,。！？\n]{0,6}/)
    if (m) out.ledger_metaphor = trimClip(m[0])
  }
  if (active.has('dialogue_ai_tone')) {
    const m = body.match(/[「『“"]([^」』”"\n]{4,22}(?:意味著|意味着|本質上|本质上|代價|代价|選擇|选择|命運|命运)[^」』”"\n]{0,8})[」』”"]/)
    if (m) out.dialogue_ai_tone = trimClip(m[1])
  }
  if (active.has('iso_rhythm') || active.has('isomorphic_rhythm')) {
    const clauses = body.split(/[。！？\n]+/).flatMap((s) => s.split(/[，,]+/)).map((c) => c.trim()).filter((c) => c.length >= 6 && c.length <= 16)
    for (let i = 0; i < clauses.length - 1; i++) {
      if (Math.abs(clauses[i].length - clauses[i + 1].length) <= 1) {
        out.iso_rhythm = trimClip(`${clauses[i]}，${clauses[i + 1]}`)
        break
      }
    }
  }
  if (active.has('dialogue_banter_loop')) {
    const bl = detectDialogueBanterLoop(body)
    if (bl.samples && bl.samples.length > 0) {
      out.dialogue_banter_loop = trimClip(bl.samples[0])
    }
  }

  const limited = {}
  for (const [k, v] of Object.entries(out)) {
    if (v) limited[k] = v
    if (Object.keys(limited).length >= 3) break
  }
  return limited
}

const HABIT_KEY_ALIAS = {
  isomorphic_rhythm: 'iso_rhythm',
  omitted_antithesis: 'paired_reversal',
}

// 整數半衰期衰減表（HALF_LIFE_TURNS = 4，×1000 整數化，最低保底 250）
const DECAY_HALF_LIFE_TABLE = Object.freeze(
  Array.from({ length: 17 }, (_, age) => Math.round(1000 * (0.25 + 0.75 * Math.pow(2, -age / 4))))
)

function integerHalfLifeDecay(age = 0) {
  const idx = Math.max(0, Math.floor(Number(age) || 0))
  return idx < DECAY_HALF_LIFE_TABLE.length ? DECAY_HALF_LIFE_TABLE[idx] : 250
}

export function computeDecayedRecurringHabits(history = [], options = {}) {
  const list = Array.isArray(history) ? history : []
  if (!list.length) {
    return { active: [], resolvedByCleanStreak: [], scores: {}, cleanStreaks: {} }
  }
  const field = options?.field === 'structuralFlags' ? 'structuralFlags' : 'keys'
  const fastKeys = options?.fastKeys instanceof Set
    ? options.fastKeys
    : new Set(Array.isArray(options?.fastKeys) ? options.fastKeys : [])
  const cleanCloseTurns = Number.isFinite(Number(options?.cleanCloseTurns))
    ? Math.max(1, Math.floor(Number(options.cleanCloseTurns)))
    : 2
  const fastThreshold = Number.isFinite(Number(options?.fastThreshold)) ? Number(options.fastThreshold) : 1350
  const stdThreshold = Number.isFinite(Number(options?.stdThreshold)) ? Number(options.stdThreshold) : 2200

  const allTurnsNumeric = list.every((h) => h && Number.isFinite(Number(h.turn)))
  const latestTurn = allTurnsNumeric ? Number(list[list.length - 1].turn) : list.length - 1
  const ageOf = (idx) => {
    if (allTurnsNumeric) return Math.max(0, latestTurn - Number(list[idx].turn))
    return Math.max(0, (list.length - 1) - idx)
  }

  const keyOrder = []
  const seenKey = new Set()
  const stats = new Map()
  for (let i = 0; i < list.length; i++) {
    const arr = Array.isArray(list[i]?.[field]) ? list[i][field] : []
    const uniq = new Set(arr.filter(Boolean))
    const decay = integerHalfLifeDecay(ageOf(i))
    for (const k of uniq) {
      if (!seenKey.has(k)) {
        seenKey.add(k)
        keyOrder.push(k)
        stats.set(k, { count: 0, score: 0, lastIdx: -1, order: keyOrder.length - 1 })
      }
      const st = stats.get(k)
      st.count += 1
      st.score += decay
      st.lastIdx = i
    }
  }

  const active = []
  const resolvedByCleanStreak = []
  const scores = {}
  const cleanStreaks = {}

  for (const k of keyOrder) {
    const st = stats.get(k)
    const cleanStreak = (list.length - 1) - st.lastIdx
    scores[k] = st.score
    cleanStreaks[k] = cleanStreak
    if (cleanStreak >= cleanCloseTurns) {
      resolvedByCleanStreak.push(k)
      continue
    }
    const isFast = fastKeys.has(k)
    const need = isFast ? 2 : 3
    const threshold = isFast ? fastThreshold : stdThreshold
    if (st.count >= need && st.score >= threshold) {
      active.push(k)
    }
  }

  active.sort((a, b) => (scores[b] - scores[a]) || (stats.get(a).order - stats.get(b).order))
  return { active, resolvedByCleanStreak, scores, cleanStreaks }
}

export function evaluateInterventionEfficacy(history = []) {
  const empty = {
    resolvedHabits: [],
    escalatedHabits: [],
    relapsedHabits: [],
    mirrorHints: [],
    vsMirrorNotes: [],
    summary: '',
  }
  if (!Array.isArray(history) || history.length < 2) return empty

  const latest = history[history.length - 1] || {}
  const prev = history[history.length - 2] || {}
  const prev2 = history.length >= 3 ? (history[history.length - 3] || {}) : null
  const norm = (k) => HABIT_KEY_ALIAS[k] || k

  const latestActive = new Set([
    ...(latest.keys || []).map(norm),
    ...(latest.structuralFlags || []).map(norm),
  ])
  const prevActive = new Set([
    ...(prev.keys || []).map(norm),
    ...(prev.structuralFlags || []).map(norm),
  ])
  const latestInjected = [...new Set((latest.injectedHabits || []).map(norm))]
  const prevInjected = new Set((prev.injectedHabits || []).map(norm))

  const resolvedHabits = latestInjected.filter((h) => !latestActive.has(h))
  const consecutiveEscalated = latestInjected.filter((h) => latestActive.has(h) && prevInjected.has(h))
  const consecutiveSet = new Set(consecutiveEscalated)

  const relapsedHabits = []
  if (prev2) {
    const prev2Active = new Set([
      ...(prev2.keys || []).map(norm),
      ...(prev2.structuralFlags || []).map(norm),
    ])
    const prev2Injected = new Set((prev2.injectedHabits || []).map(norm))
    for (const h of latestActive) {
      if (!consecutiveSet.has(h) && prev2Active.has(h) && prev2Injected.has(h) && !prevActive.has(h)) {
        relapsedHabits.push(h)
      }
    }
  }
  const relapsedSet = new Set(relapsedHabits)
  const escalatedHabits = [...new Set([...consecutiveEscalated, ...relapsedHabits])]
  const escalatedSet = new Set(escalatedHabits)

  const latestSnips = latest.mirrorSnippets || {}
  const prevSnips = prev.mirrorSnippets || {}
  const prev2Snips = prev2?.mirrorSnippets || {}
  const getSnip = (h) => {
    if (latestSnips[h]) return latestSnips[h]
    if (prevSnips[h]) return prevSnips[h]
    if (prev2Snips[h]) return prev2Snips[h]
    for (const [alias, canon] of Object.entries(HABIT_KEY_ALIAS)) {
      if (canon === h) return latestSnips[alias] || prevSnips[alias] || prev2Snips[alias] || ''
    }
    return ''
  }

  const mirrorHints = []
  const vsMirrorNotes = []
  for (const h of latestActive) {
    const snip = getSnip(h)
    if (!snip) continue
    if (relapsedSet.has(h)) {
      vsMirrorNotes.push(`隔輪復發「${snip}」類句架`)
    } else if (escalatedSet.has(h)) {
      vsMirrorNotes.push(`連 2 輪未改「${snip}」類句架`)
    } else if (mirrorHints.length < 2) {
      mirrorHints.push(`【原句自照鏡】上輪剛寫過「${snip}」，本輪禁止重演此套路句架。`)
    }
  }

  const parts = []
  if (resolvedHabits.length) parts.push(`收斂 ${resolvedHabits.length} 項`)
  if (escalatedHabits.length) parts.push(`升級 ${escalatedHabits.length} 項`)
  if (relapsedHabits.length) parts.push(`復發 ${relapsedHabits.length} 項`)
  return {
    resolvedHabits,
    escalatedHabits,
    relapsedHabits,
    mirrorHints: mirrorHints.slice(0, 2),
    vsMirrorNotes: vsMirrorNotes.slice(0, 2),
    summary: parts.join(' · '),
  }
}

export function isValidGoldenAnchorText(text = '') {
  const body = String(text ?? '')
    .replace(/^\[(?:對白交鋒|對白|動作緊張|動作|心理張力|張力|日常過場|日常|对白交锋|动作紧张|心理张力|日常过场)\]\s*/, '')
    .trim()
  if (body.length < 60 || /[<>]/.test(body)) return false
  const lines = body.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return false
  if (lines.some((l) => isVerbalizedSamplingLeakLine(l))) return false
  if (lines.some((l) => /^[-*•·]\s+[^「『“"\n]{1,16}[：:]/.test(l))) return false
  if (lines.filter((l) => /^[-*•·]\s+/.test(l)).length >= 2) return false
  const kvLines = lines.filter((l) => !/[「『“"]/.test(l) && /^[\u4e00-\u9fffA-Za-z0-9\s]{1,12}[：:]/.test(l))
  if (kvLines.length >= 2 || kvLines.length * 2 > lines.length) return false
  return true
}

export function harvestGoldenAnchor(text = '', {
  concentration = 1,
  targetSegments = 99,
  hasP0 = true,
  reverted = false,
  turn = 0,
} = {}) {
  if (reverted || hasP0 || concentration >= 0.14 || targetSegments > 2) return null

  const paras = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => (
      l
      && !isNonNarrativeHeaderLine(l)
      && !/^[-*•·]\s+/.test(l)
      && !/^\d+[.)、]\s+/.test(l)
      && !/[<>]/.test(l)
      && (/[「『“"]/.test(l) || !/^[\u4e00-\u9fffA-Za-z0-9\s]{1,12}[：:]/.test(l))
    ))
  if (!paras.length) return null

  let bestChunk = ''
  let bestScore = -Infinity
  for (let i = 0; i < paras.length; i++) {
    let chunk = ''
    for (let span = 1; span <= 3 && i + span <= paras.length; span++) {
      chunk = paras.slice(i, i + span).join('\n')
      if (chunk.length >= 90) break
    }
    if (chunk.length < 90 || chunk.length > 240) continue
    const ellCount = (chunk.match(/……|\.{3,}/g) || []).length
    const dashCount = (chunk.match(/——|──/g) || []).length
    if (ellCount > 2 || dashCount > 1) continue
    const hasDialogue = /[「『“"]/.test(chunk)
    const hasEndingPunct = /[。！？!?」』”"]$/.test(chunk)
    const score = (hasDialogue ? 30 : 0) + (hasEndingPunct ? 15 : 0) - ellCount * 8 - dashCount * 10 - Math.abs(chunk.length - 150) * 0.1
    if (score > bestScore) {
      bestScore = score
      bestChunk = chunk
    }
  }

  if (!bestChunk || !isValidGoldenAnchorText(bestChunk)) return null
  const scene = classifyAnchorScene(bestChunk)
  const sceneTagMap = { dialogue: '對白交鋒', action: '動作緊張', tension: '心理張力', daily: '日常過場' }
  const sceneTag = sceneTagMap[scene] || '日常過場'
  return {
    turn: Number(turn) || 0,
    scene,
    text: `[${sceneTag}] ${bestChunk}`,
    concentration: Number(Number(concentration).toFixed(3)),
  }
}

export function shouldBypassTier2ByCleanStreak({
  history = [],
  driftRes = null,
  concentration = 1,
  hasP0 = true,
  locatedSpanCount = 0,
  scriptViolation = false,
  mode = 'standard',
  force = false,
} = {}) {
  if (force || scriptViolation || hasP0) {
    return { bypass: false, reason: '', streakCount: 0 }
  }
  if (!driftRes || !driftRes.active || !driftRes.isGreen) {
    return { bypass: false, reason: '', streakCount: 0 }
  }
  const recent = Array.isArray(history) ? history.slice(-3) : []
  const streakCount = recent.filter((h) => Number.isFinite(h?.concentration) && h.concentration < 0.22).length
  if (streakCount < 2) {
    return { bypass: false, reason: '', streakCount }
  }

  const maxConc = mode === 'aggressive' ? 0.14 : 0.18
  const maxSpans = mode === 'aggressive' ? 0 : 2
  if (concentration < maxConc && locatedSpanCount <= maxSpans) {
    return { bypass: true, reason: 'clean-streak-bypass', streakCount }
  }
  return { bypass: false, reason: '', streakCount }
}

// ── 7. 跨輪在場角色 TTL 追蹤（借鑒 Perspectra ADR-0090 結構化線索） ──

const CAST_DEPART_VERBS = '(?:轉身離開|转身离开|離開了|离开了|走出了?|走遠了?|走远了?|關上門|关上门|掛斷了?|挂断了?|告辭|告辞|離去|离去|先行退下|退了出去)'

export function extractTurnCastActivity(text = '', profiles = [], options = {}) {
  const raw = String(text ?? '')
  const groupCast = Array.isArray(options?.groupCast) ? options.groupCast : []
  const body = stripNonNarrativeBlocks(raw)

  const mentioned = []
  const spoken = []
  const departed = []
  const pushUnique = (arr, name) => {
    const clean = String(name || '').trim()
    if (clean && !arr.includes(clean)) arr.push(clean)
  }

  // 解析群聊氣泡標記 [[group_reply:<id|name>]] / [[char:<id|name>]]，直接認定在場發言
  if (raw) {
    const markerHits = new Set()
    const markerRe = /\[\[(?:group_reply|char):([^\]\r\n]+)\]\]/gi
    let mm
    while ((mm = markerRe.exec(raw)) !== null) {
      const ref = String(mm[1] || '').trim()
      if (ref) markerHits.add(ref)
    }
    if (markerHits.size > 0) {
      const candidates = [...(Array.isArray(profiles) ? profiles : []), ...groupCast]
      for (const c of candidates) {
        const name = String(c?.name || '').trim()
        if (!name) continue
        const refs = [c?.id, c?.charId, name, ...(Array.isArray(c?.aliases) ? c.aliases : [])]
          .map((x) => String(x || '').trim())
          .filter(Boolean)
        if (refs.some((r) => markerHits.has(r))) {
          pushUnique(mentioned, name)
          pushUnique(spoken, name)
        }
      }
    }
  }

  if (!body) {
    return { mentioned, spoken, departed }
  }
  const mergedProfiles = []
  const seenProfNames = new Set()
  for (const p of [...(Array.isArray(profiles) ? profiles : []), ...groupCast]) {
    const name = String(p?.name || '').trim()
    if (!name || seenProfNames.has(name)) continue
    seenProfNames.add(name)
    mergedProfiles.push(p)
  }
  if (!mergedProfiles.length) {
    return { mentioned, spoken, departed }
  }

  const lines = body.split('\n')

  for (const prof of mergedProfiles) {
    const name = String(prof?.name || '').trim()
    if (!name) continue
    const terms = [name, ...(Array.isArray(prof.aliases) ? prof.aliases : [])]
      .map((x) => String(x || '').trim())
      .filter(Boolean)
    let isMentioned = mentioned.includes(name)
    let isSpoken = spoken.includes(name)
    let isDeparted = false

    for (const term of terms) {
      const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const isLatin = /^[A-Za-z]/.test(term)
      const hitRe = isLatin
        ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'i')
        : new RegExp(`${esc}(?![0-9])`)
      if (!hitRe.test(body)) continue
      isMentioned = true

      const spokeRe = new RegExp(`${esc}[^\\n]{0,12}(?:說|说|道|問|问|答|喊|嘆|叹|嘟囔|回|笑|低聲|低声|[：:](?=[「『“"]))|[」』”"]\\s*${esc}(?:說|说|道|問|问)`)
      const colonRe = new RegExp(`^${esc}[：:]`)
      if (lines.some((l) => /[「『“"]/.test(l) && l.includes(term) && (spokeRe.test(l) || colonRe.test(l.trim())))) {
        isSpoken = true
      }

      const departRe = new RegExp(`${esc}[^。！？\\n]{0,10}${CAST_DEPART_VERBS}`)
      if (departRe.test(body)) {
        isDeparted = true
      }
    }

    if (isMentioned) pushUnique(mentioned, name)
    if (isSpoken) pushUnique(spoken, name)
    if (isDeparted && !isSpoken) pushUnique(departed, name)
  }

  return { mentioned, spoken, departed }
}

export function computeActiveCastState(history = [], profiles = [], { currentText = '', ttlTurns = 4 } = {}) {
  const ttlCap = Math.max(1, Math.min(8, Number(ttlTurns) || 4))
  const validProfileNames = new Set((Array.isArray(profiles) ? profiles : []).map((p) => p?.name).filter(Boolean))
  const ttls = {}

  for (const h of Array.isArray(history) ? history : []) {
    for (const nm of Object.keys(ttls)) {
      if (ttls[nm] > 0) ttls[nm] -= 1
      if (ttls[nm] <= 0) delete ttls[nm]
    }
    const act = h?.castActivity
    if (!act || typeof act !== 'object') continue
    const touched = new Set([
      ...(Array.isArray(act.mentioned) ? act.mentioned : []),
      ...(Array.isArray(act.spoken) ? act.spoken : []),
    ])
    for (const nm of touched) {
      if (!validProfileNames.size || validProfileNames.has(nm)) {
        ttls[nm] = ttlCap
      }
    }
    for (const nm of Array.isArray(act.departed) ? act.departed : []) {
      delete ttls[nm]
    }
  }

  if (currentText && Array.isArray(profiles) && profiles.length) {
    const curAct = extractTurnCastActivity(currentText, profiles)
    for (const nm of new Set([...curAct.mentioned, ...curAct.spoken])) {
      ttls[nm] = ttlCap
    }
    for (const nm of curAct.departed) {
      delete ttls[nm]
    }
  }

  const activeNames = Object.entries(ttls)
    .filter(([, ttl]) => ttl > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([nm]) => nm)

  // 追蹤在場角色近 3 輪是否連續出現語氣漂移（忌詞／缺口癖）
  const driftCounts = new Map()
  const recent3 = (Array.isArray(history) ? history : []).slice(-3)
  for (const h of recent3) {
    for (const nm of Array.isArray(h?.voiceDriftNames) ? h.voiceDriftNames : []) {
      driftCounts.set(nm, (driftCounts.get(nm) || 0) + 1)
    }
  }
  const activeSet = new Set(activeNames)
  const voiceDriftEscalated = [...driftCounts.entries()]
    .filter(([nm, cnt]) => activeSet.has(nm) && cnt >= 2)
    .map(([nm]) => nm)

  return { activeNames, ttls, voiceDriftEscalated }
}

// ── 8. 敘事張力波形與防停滯偵測（借鑒 Perspectra story-pacing.md） ──

export function extractTurnNoveltyTokens(text = '', { limit = 40 } = {}) {
  const body = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
    .join('\n')
  if (!body) return { tokens: [], charCount: 0 }

  const seen = new Set()
  const tokens = []
  const chunks = body.split(/[。！？!?，,；;：:「」『』“”"（）()\n\s]+/)
  for (const chunk of chunks) {
    const cjk = chunk.match(/[\u4e00-\u9fff]{2,}/g) || []
    for (const seg of cjk) {
      for (let i = 0; i <= seg.length - 2; i++) {
        const bg = seg.slice(i, i + 2)
        if (EDGE_FUNC_CHAR_RE.test(bg[0]) || EDGE_FUNC_TAIL_RE.test(bg[1])) continue
        if (seen.has(bg)) continue
        seen.add(bg)
        tokens.push(bg)
        if (tokens.length >= limit) {
          return { tokens, charCount: body.length }
        }
      }
    }
  }
  return { tokens, charCount: body.length }
}

export function computePacingThermostat(history = [], {
  stagnationTurns = 4,
  noveltyFloor = 0.34,
  recoveryStreak = 2,
} = {}) {
  const list = Array.isArray(history) ? history : []
  if (!list.length) {
    return { state: 'balanced', avgNovelty: null, highTensionStreak: 0, stagnantTurns: 0, hint: '' }
  }

  let highTensionStreak = 0
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i]?.tensionLevel === 'high') highTensionStreak += 1
    else break
  }
  if (highTensionStreak >= recoveryStreak) {
    return {
      state: 'recovery',
      avgNovelty: null,
      highTensionStreak,
      stagnantTurns: 0,
      hint: '【張力緩衝節奏】連續多輪處於高壓懸念或危機加碼狀態，本輪可適度放緩節奏、安排自然的人物日常呼吸與留白，避免情緒疲勞。',
    }
  }

  const valid = list.filter((h) => Array.isArray(h?.noveltyTokens) && h.noveltyTokens.length >= 10)
  if (valid.length < stagnationTurns) {
    return { state: 'balanced', avgNovelty: null, highTensionStreak, stagnantTurns: 0, hint: '' }
  }

  const window = valid.slice(-stagnationTurns)
  const ratios = []
  for (let i = 1; i < window.length; i++) {
    const prevSet = new Set([
      ...(window[i - 1].noveltyTokens || []),
      ...(i >= 2 ? (window[i - 2].noveltyTokens || []) : []),
    ])
    const cur = window[i].noveltyTokens || []
    let novel = 0
    for (const tok of cur) {
      if (!prevSet.has(tok)) novel += 1
    }
    ratios.push(novel / Math.max(1, cur.length))
  }
  const avgNovelty = Number((ratios.reduce((a, b) => a + b, 0) / Math.max(1, ratios.length)).toFixed(3))
  const scenes = window.map((h) => String(h?.sceneKind || '').trim()).filter(Boolean)
  const sameScene = scenes.length === stagnationTurns && new Set(scenes).size === 1

  if ((sameScene && avgNovelty < noveltyFloor) || avgNovelty < 0.25) {
    return {
      state: 'stagnation',
      avgNovelty,
      highTensionStreak,
      stagnantTurns: stagnationTurns,
      hint: '【破除敘事停滯】最近數輪場景與互動停留在原地重複，本輪請讓在場角色基於自身動機主動做出具體舉動、轉換話題或引入一個自然的小變因，不必被動等待推動。',
    }
  }

  return { state: 'balanced', avgNovelty, highTensionStreak, stagnantTurns: 0, hint: '' }
}

// ── 單卡跨會話長期教訓（借鑑 Fibb Learn-from-Experience） ──

const DURABLE_LESSON_TEMPLATES = Object.freeze({
  ledger_metaphor: '禁將人情與關係比喻成算帳／還帳／兩清／籌碼。',
  paired_reversal: '減少「不是A，而是/是B」否定揭示對舉，直接正面敘述。',
  dialogue_banter_loop: '禁冷面互嗆、複讀反問與事後找補撇清，對話自然直白接話。',
  dialogue_sandwich: '減少「台詞＋動作＋台詞」三明治模板，不必每句都配微動作。',
  strawman_self_defense: '旁白禁虛空立靶或自我預先辯解（「倒不是說…只是…」）。',
  action_inflation: '避免頂真式動作膨脹與碎步分鏡流水，動作合併俐落推進。',
  vague_mystique_shell: '禁「某種說不清的東西」等空指代，改寫具體感官與實物。',
  pov_leak: '禁第三人稱讀心報幕內心獨白，改由六種外部線索呈現情緒。',
  chronicle_montage: '過場禁史官流水帳快進，選單一具體小場景寫實即可。',
  clause_overload: '拆開單句五段以上逗號解釋鏈，避免長串歐化補充句。',
  adjacent_restatement: '刪去相鄰同義墊話與「換句話說」複述，留給讀者推敲空間。',
  negative_simile: '減少「不像在A，更像在B」否定比喻對舉，直接正面寫畫面。',
  interview_question: '避免連續以「你打算怎麼做／你覺得呢」客服拋球問句收尾。',
  waiting_ending: '避免段尾寫「在等某人做某事」被動收尾，改停在具體動作。',
})

export function updateCardDurableLessons(existingLessons = [], ctx = {}) {
  const list = Array.isArray(existingLessons)
    ? existingLessons.filter((l) => l && l.key && l.text).map((l) => ({ ...l }))
    : []
  const byKey = new Map(list.map((l) => [l.key, l]))
  const norm = (k) => HABIT_KEY_ALIAS[k] || k

  const escalated = [...new Set((ctx.escalatedHabits || []).map(norm))].filter((k) => DURABLE_LESSON_TEMPLATES[k])
  const relapsed = [...new Set((ctx.relapsedHabits || []).map(norm))].filter((k) => DURABLE_LESSON_TEMPLATES[k])
  const activeSet = new Set([
    ...(ctx.currentKeys || []).map(norm),
    ...(ctx.currentStructuralFlags || []).map(norm),
    ...escalated,
    ...relapsed,
  ])
  const now = Number(ctx.updatedAt) || Date.now()
  const promoted = []
  const graduated = []

  // Existing lessons: reset cleanStreak if hit, else increment & graduate at 5 clean turns
  for (const [k, lesson] of [...byKey.entries()]) {
    if (activeSet.has(k)) {
      lesson.cleanStreak = 0
      lesson.hits = (Number(lesson.hits) || 1) + 1
      lesson.updatedAt = now
    } else {
      lesson.cleanStreak = (Number(lesson.cleanStreak) || 0) + 1
      if (lesson.cleanStreak >= 5 && !lesson.pending) {
        graduated.push(k)
        byKey.delete(k)
      }
    }
  }

  // Promote escalated / relapsed habits (relapse promotes immediately; escalated promotes after hits >= 2 or immediately when ctx.immediatePromote)
  for (const k of [...new Set([...relapsed, ...escalated])]) {
    const isRelapse = relapsed.includes(k)
    const cur = byKey.get(k)
    if (cur) {
      if (cur.pending && (isRelapse || cur.hits >= 2 || ctx.immediatePromote)) {
        cur.pending = false
        promoted.push(k)
      }
      cur.updatedAt = now
    } else {
      const promoteNow = isRelapse || Boolean(ctx.immediatePromote)
      byKey.set(k, {
        key: k,
        text: DURABLE_LESSON_TEMPLATES[k].slice(0, 55),
        hits: isRelapse ? 2 : 1,
        cleanStreak: 0,
        pending: !promoteNow,
        updatedAt: now,
      })
      if (promoteNow) promoted.push(k)
    }
  }

  // Keep active lessons capped at 3 (plus up to 3 lightweight pending counters)
  const activeLessons = [...byKey.values()]
    .filter((l) => !l.pending)
    .sort((a, b) => (b.hits - a.hits) || (b.updatedAt - a.updatedAt))
    .slice(0, 3)
  const pendingLessons = [...byKey.values()]
    .filter((l) => l.pending && (Number(l.cleanStreak) || 0) < 3)
    .sort((a, b) => (b.hits - a.hits) || (b.updatedAt - a.updatedAt))
    .slice(0, 3)

  return {
    lessons: [...activeLessons, ...pendingLessons],
    activeLessons,
    promoted,
    graduated,
  }
}

// ── 省流與防護戰績帳本（借鑑 rtk gain / discover，嚴格控制 <300B） ──

export function createEmptyGainStats() {
  return {
    skippedLowSignal: 0,
    skippedCleanStreak: 0,
    skippedDecisionSoft: 0,
    shortCircuitedPreRoute: 0,
    monotonicRejected: 0,
    guardRejected: 0,
    traitDriftBlocked: 0,
    decoupledPasses: 0,
    segmentReverts: 0,
    fullReverts: 0,
    estTokensSaved: 0,
    habitCounts: {},
  }
}

export function recordGainEvent(stats, event, extra = {}) {
  const s = (stats && typeof stats === 'object') ? stats : createEmptyGainStats()
  if (!s.habitCounts || typeof s.habitCounts !== 'object') s.habitCounts = {}
  const addTokens = Number.isFinite(Number(extra.estTokens)) ? Math.max(0, Math.round(Number(extra.estTokens))) : 0
  switch (event) {
    case 'skipped_low_signal':
      s.skippedLowSignal = (s.skippedLowSignal || 0) + 1
      s.estTokensSaved = (s.estTokensSaved || 0) + (addTokens || 450)
      break
    case 'skipped_clean_streak':
      s.skippedCleanStreak = (s.skippedCleanStreak || 0) + 1
      s.estTokensSaved = (s.estTokensSaved || 0) + (addTokens || 600)
      break
    case 'skipped_decision_soft':
      s.skippedDecisionSoft = (s.skippedDecisionSoft || 0) + 1
      s.estTokensSaved = (s.estTokensSaved || 0) + (addTokens || 550)
      break
    case 'short_circuit_pre_route':
      s.shortCircuitedPreRoute = (s.shortCircuitedPreRoute || 0) + 1
      s.estTokensSaved = (s.estTokensSaved || 0) + (addTokens || 180)
      break
    case 'monotonic_rejected':
      s.monotonicRejected = (s.monotonicRejected || 0) + 1
      break
    case 'guard_rejected':
      s.guardRejected = (s.guardRejected || 0) + 1
      break
    case 'trait_drift_blocked':
      s.traitDriftBlocked = (s.traitDriftBlocked || 0) + 1
      break
    case 'decoupled_pass':
      s.decoupledPasses = (s.decoupledPasses || 0) + 1
      break
    case 'segment_revert':
      s.segmentReverts = (s.segmentReverts || 0) + 1
      break
    case 'full_revert':
      s.fullReverts = (s.fullReverts || 0) + 1
      break
    case 'habits': {
      const keys = Array.isArray(extra.keys) ? extra.keys : []
      for (const raw of keys) {
        const k = String(raw || '').trim().slice(0, 28)
        if (!k) continue
        s.habitCounts[k] = (s.habitCounts[k] || 0) + 1
      }
      // Keep strictly top 8 keys so serialized JSON stays < 300B
      const top = Object.entries(s.habitCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
      s.habitCounts = Object.fromEntries(top)
      break
    }
    default:
      break
  }
  return s
}
