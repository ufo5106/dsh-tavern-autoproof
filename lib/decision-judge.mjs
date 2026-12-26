// dsh-tavern-autoproof — 雙軌決策模型客戶端與 3 大語意判定任務（零依賴純 ESM）
// 支援：(1) 復用 DSH Tavern 宿主 tavern.judgeDecision (2) 插件自訂 HTTP 決策端點（NanoGPT / OpenAI / Gemini / JEV Decisions）

import { classifyAnchorSceneDetail, matchesProfileNameOrAlias } from './local-rules.mjs'

export const DECISION_PROVIDERS = Object.freeze({
  'openai-compatible': {
    label: 'OpenAI Decisions 兼容（推薦 NanoGPT）',
    defaultBaseUrl: 'https://nano-gpt.com/api/v1',
    defaultModel: 'perplexity-ai/pplx-decider-v1.3',
    defaultEnv: 'NANOGPT_API_KEY',
    customUrl: true,
  },
  'jev-compatible': {
    label: 'Typesafe JEV 兼容接口',
    defaultBaseUrl: 'https://nano-gpt.com/api/v1',
    defaultModel: 'jev-1.13.0',
    defaultEnv: 'TYPESAFE_API_KEY',
    customUrl: true,
  },
  'gemini-compatible': {
    label: 'Gemini Decisions 兼容接口',
    defaultBaseUrl: '',
    defaultModel: 'gemini-decision-1',
    defaultEnv: 'GEMINI_API_KEY',
    customUrl: true,
  },
  openai: {
    label: 'OpenAI Decisions 官方',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6-luna',
    defaultEnv: 'OPENAI_API_KEY',
    customUrl: false,
  },
  jev: {
    label: 'Typesafe JEV 官方',
    defaultBaseUrl: 'https://api.typesafe.ai/v1',
    defaultModel: 'jev-1.13.0',
    defaultEnv: 'TYPESAFE_API_KEY',
    customUrl: false,
  },
  gemini: {
    label: 'Google Gemini Decisions 官方',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-decision-1',
    defaultEnv: 'GEMINI_API_KEY',
    customUrl: false,
  },
})

export const SCENE_DECISION_CRITERIA = Object.freeze({
  dialogue: '對白交鋒：以人物一來一往自然聊天、交換情報或試探對話為主，無明顯激烈衝突或親密曖昧',
  action: '動作緊張：含打鬥、追逐、閃避、施法交鋒或急迫危險的肢體動作場景',
  tension: '心理張力：氣氛沉重壓抑、暗中猜忌試探、隱瞞秘密或無聲對峙的緊張心理戲',
  intimate: '情感親密：含曖昧拉近、擁抱貼近、溫柔安撫、親吻、臉紅心動或親密互動',
  atmosphere: '環境氛圍：以描寫光影、雨霧、風聲、夜色、空間質感或場景渲染為主',
  daily: '日常過場：平靜的吃喝起居、行路、整理物品或中性過渡互動',
  conflict: '衝突對峙：言語針鋒相對、質問怒斥、逼問、翻臉爭執或高壓談判交涉',
  monologue: '獨白轉場：內心獨白、回憶往事、獨處沉思或時間跳躍的敘事轉場',
})

const DECISION_ENV_NAME_RE = /^[A-Z][A-Z0-9_]{2,63}$/
const DECISION_KEY_PRINTABLE_RE = /^[\x21-\x7e]{1,4096}$/

export function getDecisionProviderMeta(provider = 'openai-compatible') {
  return DECISION_PROVIDERS[provider] || DECISION_PROVIDERS['openai-compatible']
}

export function resolveDecisionEndpoint(provider = 'openai-compatible', baseUrl = '') {
  const meta = getDecisionProviderMeta(provider)
  let raw = String(meta.customUrl ? (baseUrl || meta.defaultBaseUrl) : meta.defaultBaseUrl).trim()
  if (!raw) return ''
  if (!/^https?:\/\//i.test(raw)) {
    const isLoopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(raw)
    raw = `${isLoopback ? 'http' : 'https'}://${raw}`
  }
  raw = raw.replace(/\/+$/, '')
  if (/\/(?:decisions|decision|systemone)$/i.test(raw)) return raw

  if (provider === 'gemini' || provider === 'gemini-compatible') {
    if (/\/v1beta$/i.test(raw)) return `${raw}/decisions`
    return `${raw}/v1beta/decisions`
  }
  if (provider === 'jev' || provider === 'jev-compatible') {
    if (/\/v1$/i.test(raw)) return `${raw}/systemone`
    return `${raw}/v1/systemone`
  }
  if (/\/(?:api\/)?v1$/i.test(raw)) return `${raw}/decisions`
  return `${raw}/v1/decisions`
}

export function parseDecisionKeyInput(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return null
  if (DECISION_ENV_NAME_RE.test(trimmed)) {
    return { mode: 'env', envName: trimmed }
  }
  if (!DECISION_KEY_PRINTABLE_RE.test(trimmed)) {
    throw new Error('API Key 須為不含空格或中文的可見 ASCII 字元')
  }
  return { mode: 'stored', value: trimmed }
}

export function resolveDecisionSecret(rec, envObj = (typeof process !== 'undefined' ? process.env : {})) {
  if (!rec || typeof rec !== 'object') return ''
  if (rec.mode === 'env' && rec.envName) {
    return String(envObj?.[rec.envName] || '').trim()
  }
  if (rec.mode === 'stored' && rec.value) {
    return String(rec.value).trim()
  }
  return ''
}

export function maskDecisionSecret(rec, envObj = (typeof process !== 'undefined' ? process.env : {})) {
  if (!rec || typeof rec !== 'object') {
    return { configured: false, source: 'none', keyName: '' }
  }
  if (rec.mode === 'env' && rec.envName) {
    return {
      configured: Boolean(String(envObj?.[rec.envName] || '').trim()),
      source: 'env',
      keyName: String(rec.envName),
    }
  }
  if (rec.mode === 'stored' && rec.value) {
    return {
      configured: true,
      source: 'stored',
      keyName: '',
    }
  }
  return { configured: false, source: 'none', keyName: '' }
}

const EXPLICIT_HIGH_RE = /(?:陰莖|阴茎|肉棒|陽具|阳具|陰道|阴道|小穴|蜜穴|花穴|嫩穴|抽插|猛烈頂弄|射精|內射|内射|高潮|潮吹|口交|舔舐私處|吞精|自慰|強暴|强暴|輪姦|轮奸)/g
const EXPLICIT_MID_RE = /(?:乳頭|乳头|酥胸|雙乳|双乳|臀部|翹臀|翘臀|大腿內側|大腿内侧|愛液|爱液|淫水|濕透了|湿透了|赤裸|全裸|裸體|裸体|脫光|脱光|情欲|慾望|欲望|喘息聲|嬌喘|娇喘|呻吟|舌吻|深吻)/g

/**
 * 僅針對發往雲端決策模型的臨時評估副本進行分級脫敏；主寫作模型與正文永不觸碰。
 */
export function desensitizeForDecision(text) {
  const s = String(text ?? '')
  if (!s) return ''
  return s
    .replace(EXPLICIT_HIGH_RE, '[高強度親密接觸]')
    .replace(EXPLICIT_MID_RE, '[親密身體接觸]')
}

function toUnitProb(val) {
  if (val === null || val === undefined || val === '' || typeof val === 'boolean') return undefined
  const num = Number(val)
  return Number.isFinite(num) && num >= 0 && num <= 1 ? num : undefined
}

function extractYesProbFromMap(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined
  for (const k of ['yes', 'Yes', 'YES', 'true', 'True', 'TRUE', '1']) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      const p = toUnitProb(obj[k])
      if (p !== undefined) return p
    }
  }
  for (const k of ['no', 'No', 'NO', 'false', 'False', 'FALSE', '0']) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      const np = toUnitProb(obj[k])
      if (np !== undefined) return Number((1 - np).toFixed(4))
    }
  }
  return undefined
}

function normalizeAnswerEntry(val) {
  if (val === null || val === undefined) return {}
  if (typeof val === 'boolean') {
    return { probability: val ? 1 : 0 }
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return {}
    const out = { score: val }
    if (val >= 0 && val <= 1) out.probability = val
    return out
  }
  if (typeof val === 'string') {
    const trimmed = val.trim()
    const out = { choice: val }
    if (/^(?:yes|true)$/i.test(trimmed)) out.probability = 1
    else if (/^(?:no|false)$/i.test(trimmed)) out.probability = 0
    return out
  }
  if (typeof val !== 'object') return {}
  const out = {}

  if (typeof val.choice === 'string') out.choice = val.choice
  else if (val.choice && typeof val.choice === 'object') {
    if (typeof val.choice.label === 'string') out.choice = val.choice.label
    else if (typeof val.choice.value === 'string') out.choice = val.choice.value
  } else if (typeof val.label === 'string') out.choice = val.label
  else if (typeof val.selected === 'string') out.choice = val.selected
  else if (typeof val.answer === 'string') out.choice = val.answer
  else if (typeof val.value === 'string') out.choice = val.value

  const probMap = val.probabilities || val.probs || val.distribution
  if (!out.choice && probMap && typeof probMap === 'object' && !Array.isArray(probMap)) {
    let bestKey = ''
    let bestVal = -Infinity
    for (const [k, v] of Object.entries(probMap)) {
      const num = Number(v)
      if (Number.isFinite(num) && num > bestVal) {
        bestVal = num
        bestKey = k
      }
    }
    if (bestKey) out.choice = bestKey
  }

  let prob = toUnitProb(
    val.probability
    ?? val.prob
    ?? val.p
    ?? val.yes_probability
    ?? val.yesProbability
    ?? val.p_yes
    ?? val.pYes
    ?? val.p_true
    ?? val.pTrue
    ?? val.yes
    ?? val.true
  )

  if (prob === undefined && val.noul !== undefined) {
    if (typeof val.noul === 'boolean') prob = val.noul ? 1 : 0
    else if (val.noul && typeof val.noul === 'object') prob = normalizeAnswerEntry(val.noul).probability
    else prob = toUnitProb(val.noul)
  }

  if (prob === undefined) {
    prob = extractYesProbFromMap(val.probabilities || val.probs || val.distribution || val.scores)
  }

  if (prob === undefined) {
    for (const bf of [val.boolean, val.value, val.answer, val.matched, val.match, val.triggered]) {
      if (typeof bf === 'boolean') {
        prob = bf ? 1 : 0
        break
      }
    }
  }

  if (prob === undefined) {
    const rawStr = typeof val.answer === 'string'
      ? val.answer
      : (typeof val.choice === 'string' ? val.choice : (typeof val.value === 'string' ? val.value : ''))
    const trimmed = rawStr.trim()
    const conf = toUnitProb(val.confidence)
    if (/^(?:yes|true)$/i.test(trimmed)) {
      prob = conf !== undefined && conf >= 0.5 ? conf : 1
    } else if (/^(?:no|false)$/i.test(trimmed)) {
      prob = conf !== undefined && conf >= 0.5 ? Number((1 - conf).toFixed(4)) : 0
    }
  }

  if (val.result !== undefined) {
    const nested = normalizeAnswerEntry(val.result)
    if (prob === undefined && nested.probability !== undefined) prob = nested.probability
    if (!out.choice && nested.choice) out.choice = nested.choice
    if (nested.score !== undefined && val.score === undefined && val.rating === undefined && val.value === undefined) {
      out.score = nested.score
    }
  }

  if (prob === undefined) prob = toUnitProb(val.value)
  if (prob === undefined) prob = toUnitProb(val.score)
  if (prob !== undefined) out.probability = prob

  const sc = val.score ?? val.rating ?? val.value
  if (sc !== undefined && typeof sc !== 'boolean' && sc !== '' && Number.isFinite(Number(sc))) {
    out.score = Number(sc)
  }
  return out
}

function resolveDecisionContainer(data) {
  const root = (data && typeof data === 'object') ? data : {}
  if (root.answers && typeof root.answers === 'object' && !Array.isArray(root.answers)) return root.answers
  if (root.results && typeof root.results === 'object' && !Array.isArray(root.results)) return root.results
  if (root.decisions && typeof root.decisions === 'object' && !Array.isArray(root.decisions)) return root.decisions
  if (root.output && typeof root.output === 'object' && !Array.isArray(root.output)) return root.output
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    if (root.data.answers && typeof root.data.answers === 'object' && !Array.isArray(root.data.answers)) return root.data.answers
    return root.data
  }
  return root
}

/**
 * 僅回傳 JSON 結構鍵名摘要（絕不包含正文內容或機敏值），便於診斷未知回應格式。
 */
function describeRawDecisionShape(data, questions = []) {
  if (!data || typeof data !== 'object') return `root=${typeof data}`
  const parts = []
  parts.push(`root=[${Object.keys(data).slice(0, 8).join(',')}]`)
  const container = resolveDecisionContainer(data)
  if (container && container !== data && typeof container === 'object') {
    parts.push(`box=[${Object.keys(container).slice(0, 8).join(',')}]`)
  }
  for (const q of questions) {
    if (!q?.id) continue
    let entry
    if (container && Object.prototype.hasOwnProperty.call(container, q.id)) entry = container[q.id]
    else if (Array.isArray(data.results)) entry = data.results.find((r) => r?.id === q.id || r?.question_id === q.id)
    else if (Array.isArray(data.answers)) entry = data.answers.find((r) => r?.id === q.id || r?.question_id === q.id)
    if (entry === undefined) continue
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      parts.push(`${q.id}=[${Object.keys(entry).slice(0, 8).join(',')}]`)
    } else {
      parts.push(`${q.id}:${typeof entry}`)
    }
  }
  return parts.join('; ').slice(0, 120)
}

function normalizeDecisionAnswers(data, questions = []) {
  const root = (data && typeof data === 'object') ? data : {}
  const container = resolveDecisionContainer(root)

  const answers = {}
  for (const q of questions) {
    if (!q?.id) continue
    if (Object.prototype.hasOwnProperty.call(container, q.id)) {
      answers[q.id] = normalizeAnswerEntry(container[q.id])
    } else if (Array.isArray(root.results)) {
      const hit = root.results.find((r) => r?.id === q.id || r?.question_id === q.id)
      if (hit) answers[q.id] = normalizeAnswerEntry(hit)
    } else if (Array.isArray(root.answers)) {
      const hit = root.answers.find((r) => r?.id === q.id || r?.question_id === q.id)
      if (hit) answers[q.id] = normalizeAnswerEntry(hit)
    }
  }
  return answers
}

export async function callCustomDecisionEndpoint({
  provider = 'openai-compatible',
  baseUrl = '',
  model = '',
  apiKey = '',
  input = '',
  questions = [],
  desensitize = true,
  timeoutMs = 2500,
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('當前環境不支援 fetch')
  }
  const meta = getDecisionProviderMeta(provider)
  const endpoint = resolveDecisionEndpoint(provider, baseUrl)
  if (!endpoint) throw new Error('未填寫決策模型接口地址（Base URL）')
  const resolvedModel = String(model || meta.defaultModel || '').trim()
  if (!resolvedModel) throw new Error('未填寫決策模型名稱')
  const key = String(apiKey || '').trim()
  if (!key) throw new Error('尚未配置本插件決策模型 API Key')

  const questionsMap = {}
  for (const q of questions) {
    if (!q?.id) continue
    questionsMap[q.id] = {
      type: q.type || 'noul',
      instructions: String(q.instructions || ''),
      ...(q.criteria ? { criteria: q.criteria } : {}),
    }
  }
  const state = desensitize !== false ? desensitizeForDecision(input) : String(input ?? '')
  const headers = { 'Content-Type': 'application/json' }
  if (provider === 'gemini') {
    headers['x-goog-api-key'] = key
  } else if (provider === 'gemini-compatible') {
    headers['x-goog-api-key'] = key
    headers.Authorization = `Bearer ${key}`
  } else {
    headers.Authorization = `Bearer ${key}`
  }

  const boundedTimeout = Math.max(500, Math.min(15000, Number(timeoutMs) || 2500))
  const ctrl = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    try { ctrl.abort(new Error('decision-timeout')) } catch {}
  }, boundedTimeout)
  const onParentAbort = () => {
    try { ctrl.abort(signal.reason || new Error('aborted')) } catch {}
  }
  if (signal) {
    if (signal.aborted) onParentAbort()
    else signal.addEventListener('abort', onParentAbort, { once: true })
  }

  const t0 = Date.now()
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: resolvedModel, state, questions: questionsMap }),
      signal: ctrl.signal,
    })
    const ms = Date.now() - t0
    if (!res.ok) {
      let bodyText = ''
      try { bodyText = (await res.text()).slice(0, 180) } catch {}
      throw new Error(`HTTP ${res.status}${bodyText ? `：${bodyText}` : ''}`)
    }
    const json = await res.json()
    const answers = normalizeDecisionAnswers(json, questions)
    const rawShapeHint = describeRawDecisionShape(json, questions)
    return {
      ok: true,
      source: 'custom',
      provider,
      model: resolvedModel,
      endpoint,
      ms,
      answers,
      rawShapeHint,
    }
  } catch (err) {
    const ms = Date.now() - t0
    const msg = timedOut ? `決策模型逾時（${boundedTimeout}ms）` : String(err?.message || err).slice(0, 180)
    return { ok: false, source: 'custom', provider, model: resolvedModel, endpoint, ms, answers: {}, error: msg }
  } finally {
    clearTimeout(timer)
    if (signal) {
      try { signal.removeEventListener('abort', onParentAbort) } catch {}
    }
  }
}

export async function runDecisionJudge({
  tavern,
  gameId = '',
  cfg = {},
  secretRecord = null,
  input = '',
  questions = [],
  timeoutMs,
  signal,
  fetchImpl = globalThis.fetch,
  envObj,
} = {}) {
  if (!Array.isArray(questions) || !questions.length) {
    return { ok: false, source: 'none', answers: {}, error: 'no-questions' }
  }
  const sourcePref = cfg.decisionSource || 'auto'
  const boundedTimeout = Math.max(500, Math.min(15000, Number(timeoutMs ?? cfg.decisionTimeoutMs) || 2500))
  const desensitize = cfg.decisionDesensitize !== false

  const tryHost = async () => {
    if (!tavern?.capabilities?.decisionJudge || typeof tavern.decisionJudgeStatus !== 'function' || typeof tavern.judgeDecision !== 'function') {
      return { ok: false, source: 'host', answers: {}, error: 'host-decision-unavailable' }
    }
    let status = null
    try {
      status = await tavern.decisionJudgeStatus()
    } catch (err) {
      return { ok: false, source: 'host', answers: {}, error: String(err?.message || err).slice(0, 140) }
    }
    if (!status?.available) {
      return { ok: false, source: 'host', answers: {}, error: 'host-decision-not-configured' }
    }
    const t0 = Date.now()
    try {
      const response = await tavern.judgeDecision({
        ...(gameId ? { gameId } : {}),
        input: String(input ?? ''),
        questions,
        desensitize,
        timeoutMs: boundedTimeout,
        ...(signal ? { signal } : {}),
      })
      const ms = Date.now() - t0
      const answers = normalizeDecisionAnswers(response, questions)
      const rawShapeHint = describeRawDecisionShape(response, questions)
      return {
        ok: true,
        source: 'host',
        provider: String(response?.provider || status.provider || 'host'),
        model: String(response?.model || status.model || ''),
        endpoint: 'host:tavern.judgeDecision',
        ms,
        answers,
        rawShapeHint,
      }
    } catch (err) {
      return {
        ok: false,
        source: 'host',
        provider: String(status.provider || 'host'),
        model: String(status.model || ''),
        endpoint: 'host:tavern.judgeDecision',
        ms: Date.now() - t0,
        answers: {},
        error: String(err?.message || err).slice(0, 180),
      }
    }
  }

  const tryCustom = async () => {
    const apiKey = resolveDecisionSecret(secretRecord, envObj)
    if (!apiKey) {
      return { ok: false, source: 'custom', answers: {}, error: '尚未配置本插件決策模型 API Key' }
    }
    return callCustomDecisionEndpoint({
      provider: cfg.decisionProvider || 'openai-compatible',
      baseUrl: cfg.decisionBaseUrl || '',
      model: cfg.decisionModel || '',
      apiKey,
      input,
      questions,
      desensitize,
      timeoutMs: boundedTimeout,
      signal,
      fetchImpl,
    })
  }

  if (sourcePref === 'host') return tryHost()
  if (sourcePref === 'custom') return tryCustom()

  const hostRes = await tryHost()
  if (hostRes.ok) return hostRes
  const customRes = await tryCustom()
  if (customRes.ok) return customRes
  return {
    ok: false,
    source: 'none',
    answers: {},
    error: customRes.error || hostRes.error || 'decision-model-unavailable',
  }
}

export function evaluateLocalPreRouteConfidence({
  input = '',
  lastTurnText = '',
  activeCast = [],
  voiceProfiles = [],
  anchorsPool = '',
} = {}) {
  const cleanInput = String(input || '').trim()
  const cleanTail = String(lastTurnText || '').trim().slice(-400)
  const hasAnchors = Boolean(String(anchorsPool || '').trim())

  let sceneDetail = cleanInput.length >= 6
    ? classifyAnchorSceneDetail(cleanInput)
    : { scene: 'daily', confidence: 'low', topHits: 0, runnerUpHits: 0, isDialogueHeavy: false }
  let usedFusedTail = false
  if ((!sceneDetail.scene || sceneDetail.scene === 'daily' || sceneDetail.confidence !== 'high') && cleanTail) {
    const fused = `${cleanTail}\n${cleanInput}`
    const fusedDetail = classifyAnchorSceneDetail(fused)
    if (fusedDetail.scene && fusedDetail.scene !== 'daily' && (fusedDetail.confidence === 'high' || (fusedDetail.topHits >= 2 && fusedDetail.topHits > fusedDetail.runnerUpHits))) {
      sceneDetail = { ...fusedDetail, confidence: fusedDetail.confidence === 'high' ? 'high' : 'medium' }
      usedFusedTail = true
    } else if (sceneDetail.scene === 'daily' && fusedDetail.scene === 'daily' && cleanInput.length >= 4 && cleanTail.length >= 30) {
      sceneDetail = { ...sceneDetail, confidence: 'high' }
      usedFusedTail = true
    }
  }
  const sceneConfident = !hasAnchors || (
    sceneDetail.scene !== 'daily' && (
      sceneDetail.confidence === 'high'
      || (usedFusedTail && sceneDetail.confidence === 'medium' && sceneDetail.topHits > sceneDetail.runnerUpHits)
    )
  ) || (usedFusedTail && sceneDetail.scene === 'daily' && sceneDetail.confidence === 'high')

  const profiles = Array.isArray(voiceProfiles) ? voiceProfiles.filter((p) => p?.name) : []
  let matchedChars = cleanInput
    ? profiles.filter((p) => matchesProfileNameOrAlias(p, cleanInput)).map((p) => p.name)
    : []
  let charSource = matchedChars.length ? 'input' : ''
  if (!matchedChars.length && cleanTail && profiles.length >= 2) {
    const tailMatches = profiles.filter((p) => matchesProfileNameOrAlias(p, cleanTail)).map((p) => p.name)
    if (tailMatches.length === 1) {
      matchedChars = tailMatches
      charSource = 'last_turn_tail'
    }
  }
  if (!matchedChars.length && profiles.length >= 2) {
    const castNames = Array.isArray(activeCast?.activeNames)
      ? activeCast.activeNames
      : (Array.isArray(activeCast) ? activeCast : [])
    const validActive = castNames.filter((nm) => nm && profiles.some((p) => p.name === nm))
    if (validActive.length >= 1) {
      matchedChars = [validActive[0]]
      charSource = 'active_cast_ttl'
    }
  }
  const charConfident = profiles.length < 2 || matchedChars.length > 0
  const canShortCircuit = Boolean(cleanInput || cleanTail) && sceneConfident && charConfident

  return {
    canShortCircuit,
    sceneKind: sceneDetail.scene !== 'daily' ? sceneDetail.scene : '',
    sceneConfidence: sceneDetail.confidence,
    focusChar: matchedChars[0] || '',
    charSource,
    matchedChars,
    sceneConfident,
    charConfident,
    reason: canShortCircuit
      ? (charSource === 'active_cast_ttl' || charSource === 'last_turn_tail' ? 'local-dual-context' : 'local-high-confidence')
      : (!sceneConfident ? 'ambiguous-scene' : 'ambiguous-char'),
  }
}

export async function judgePreGenRoute({
  tavern,
  gameId = '',
  cfg = {},
  secretRecord = null,
  input = '',
  lastTurnText = '',
  voiceProfiles = [],
  timeoutMs,
  signal,
  fetchImpl,
  envObj,
} = {}) {
  const cleanInput = String(input || '').trim().slice(0, 650)
  const cleanPrev = String(lastTurnText || '').trim().slice(-550)
  if (!cleanInput && !cleanPrev) {
    return { ok: false, sceneKind: '', focusChar: '', source: 'none', ms: 0 }
  }
  const state = [
    cleanPrev ? `【上輪末段】\n${cleanPrev}` : '',
    cleanInput ? `【本輪玩家輸入】\n${cleanInput}` : '',
  ].filter(Boolean).join('\n\n')

  const questions = [
    {
      id: 'scene_kind',
      type: 'choice',
      instructions: '綜合上輪末段與本輪玩家輸入，判斷下一段小說正文最主要會進入哪一類場景：',
      criteria: { ...SCENE_DECISION_CRITERIA },
    },
  ]

  const profiles = Array.isArray(voiceProfiles) ? voiceProfiles.filter((p) => p?.name).slice(0, 15) : []
  const inputExplicitlyNames = profiles.some((p) => {
    const names = [p.name, ...(Array.isArray(p.aliases) ? p.aliases : [])].filter(Boolean)
    return names.some((nm) => cleanInput.includes(nm))
  })
  const charIdMap = new Map()
  if (profiles.length >= 2 && !inputExplicitlyNames) {
    const charCriteria = { none: '未明顯指向特定單一角色或為純環境／過場' }
    profiles.forEach((p, idx) => {
      const key = `char_${idx}`
      charIdMap.set(key, p.name)
      const brief = [p.aliases?.length ? `別名:${p.aliases.slice(0, 2).join('/')}` : '', p.tone ? String(p.tone).slice(0, 18) : ''].filter(Boolean).join('；')
      charCriteria[key] = `${p.name}${brief ? `（${brief}）` : ''}`
    })
    questions.push({
      id: 'focus_char',
      type: 'choice',
      instructions: '若本輪互動對象以代詞或上下文暗示指向某位角色，最可能接話或出場的核心角色是誰？',
      criteria: charCriteria,
    })
  }

  const res = await runDecisionJudge({
    tavern, gameId, cfg, secretRecord, input: state, questions, timeoutMs, signal, fetchImpl, envObj,
  })
  if (!res.ok) {
    return { ok: false, sceneKind: '', focusChar: '', source: res.source, ms: res.ms || 0, error: res.error || '' }
  }
  const rawScene = String(res.answers?.scene_kind?.choice || '').trim()
  const sceneKind = Object.prototype.hasOwnProperty.call(SCENE_DECISION_CRITERIA, rawScene) ? rawScene : ''
  const rawCharKey = String(res.answers?.focus_char?.choice || '').trim()
  const focusChar = charIdMap.get(rawCharKey) || ''
  return {
    ok: true,
    sceneKind,
    focusChar,
    source: res.source,
    provider: res.provider || '',
    model: res.model || '',
    ms: res.ms || 0,
  }
}

export async function judgePostTurnFlavor({
  tavern,
  gameId = '',
  cfg = {},
  secretRecord = null,
  turnText = '',
  hasHardP0 = false,
  timeoutMs,
  signal,
  fetchImpl,
  envObj,
} = {}) {
  const sample = String(turnText || '').trim().slice(0, 2400)
  if (sample.length < 30) {
    return { ok: false, hiddenAiProb: 0, voiceOocProb: 0, vetoCleanBypass: false, allowSoftSkip: false, source: 'none', ms: 0 }
  }
  const questions = [
    {
      id: 'hidden_ai_smell',
      type: 'noul',
      instructions: '這段中文小說正文是否明顯帶有機械 AI 腔（例如：隱性翻譯腔、生硬說教總結、把人情關係比喻成算帳／籌碼、一唱一和冷面抖機靈互嗆、或「不是A而是B」公式感）？',
    },
    {
      id: 'voice_ooc',
      type: 'noul',
      instructions: '文中的角色對白是否顯得千人一腔、書面說教感過重或像客服／旁白在背台詞，而不像真實人物自然口語？',
    },
  ]
  const res = await runDecisionJudge({
    tavern, gameId, cfg, secretRecord, input: sample, questions, timeoutMs, signal, fetchImpl, envObj,
  })
  if (!res.ok) {
    return { ok: false, hiddenAiProb: 0, voiceOocProb: 0, vetoCleanBypass: false, allowSoftSkip: false, source: res.source, ms: res.ms || 0, error: res.error || '' }
  }
  const rawHidden = res.answers?.hidden_ai_smell?.probability
  const rawOoc = res.answers?.voice_ooc?.probability
  if (!Number.isFinite(rawHidden) && !Number.isFinite(rawOoc)) {
    return {
      ok: false,
      hiddenAiProb: 0,
      voiceOocProb: 0,
      vetoCleanBypass: false,
      allowSoftSkip: false,
      tier2Steer: false,
      source: res.source,
      provider: res.provider || '',
      model: res.model || '',
      ms: res.ms || 0,
      error: `無法解析決策機率（${res.rawShapeHint || '無有效機率欄位'}）`,
    }
  }
  const hiddenAiProb = Number.isFinite(rawHidden) ? Math.max(0, Math.min(1, rawHidden)) : 0
  const voiceOocProb = Number.isFinite(rawOoc) ? Math.max(0, Math.min(1, rawOoc)) : 0
  return {
    ok: true,
    hiddenAiProb: Number(hiddenAiProb.toFixed(3)),
    voiceOocProb: Number(voiceOocProb.toFixed(3)),
    vetoCleanBypass: hiddenAiProb >= 0.65 || voiceOocProb >= 0.70,
    allowSoftSkip: !hasHardP0 && hiddenAiProb <= 0.25 && voiceOocProb <= 0.3,
    tier2Steer: hiddenAiProb >= 0.65 || voiceOocProb >= 0.65,
    source: res.source,
    provider: res.provider || '',
    model: res.model || '',
    ms: res.ms || 0,
  }
}

export async function judgeRewriteFidelity({
  tavern,
  gameId = '',
  cfg = {},
  secretRecord = null,
  original = '',
  rewritten = '',
  timeoutMs,
  signal,
  fetchImpl,
  envObj,
} = {}) {
  const orig = String(original || '').trim().slice(0, 1200)
  const next = String(rewritten || '').trim().slice(0, 1200)
  if (!orig || !next || orig === next) {
    return { ok: false, drifted: false, probability: 0, source: 'none', ms: 0 }
  }
  const state = `【原文】\n${orig}\n\n【改寫版】\n${next}`
  const questions = [
    {
      id: 'meaning_drifted',
      type: 'noul',
      instructions: '改寫版相較原文，是否改變了人物的真實意圖、情緒立場（如把諷刺／冷淡改寫成熱絡／誠懇）、因果關係或關鍵劇情事實（僅去除冗詞與潤飾文風不算改變）？',
    },
  ]
  const res = await runDecisionJudge({
    tavern, gameId, cfg, secretRecord, input: state, questions, timeoutMs, signal, fetchImpl, envObj,
  })
  if (!res.ok) {
    return { ok: false, drifted: false, probability: 0, source: res.source, ms: res.ms || 0, error: res.error || '' }
  }
  const rawProb = res.answers?.meaning_drifted?.probability
  if (!Number.isFinite(rawProb)) {
    return {
      ok: false,
      drifted: false,
      probability: 0,
      source: res.source,
      provider: res.provider || '',
      model: res.model || '',
      ms: res.ms || 0,
      error: `無法解析保真機率（${res.rawShapeHint || '無有效機率欄位'}）`,
    }
  }
  const probability = Math.max(0, Math.min(1, rawProb))
  return {
    ok: true,
    drifted: probability >= 0.72,
    probability: Number(probability.toFixed(3)),
    source: res.source,
    provider: res.provider || '',
    model: res.model || '',
    ms: res.ms || 0,
  }
}

/**
 * 推測式並行語意保真裁判（NVIDIA/NeMo-Guardrails 非同步並行護欄模式）：
 * 句級切片高重疊段（jaccard >= 0.58）免遠端抽檢；其餘候選段一律 Promise.all 並行判定。
 */
export async function judgeBatchRewriteFidelity(items = [], sharedCtx = {}) {
  const list = Array.isArray(items) ? items : []
  if (!list.length) return []
  const results = await Promise.all(list.map(async (it) => {
    const strategy = String(it?.strategy || 'full_paragraph')
    const jaccard = Number.isFinite(Number(it?.jaccard)) ? Number(it.jaccard) : 0
    if (strategy === 'sentence_window' && jaccard >= 0.58) {
      return { seg: it.seg, skipped: true, ok: true, drifted: false, probability: 0, source: 'window-high-overlap', ms: 0 }
    }
    const fid = await judgeRewriteFidelity({
      ...sharedCtx,
      original: it.original,
      rewritten: it.rewritten,
    })
    return { seg: it.seg, skipped: false, ...fid }
  }))
  return results
}
