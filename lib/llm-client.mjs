// DSH Tavern 宿主 LLM 呼叫、串流分桶聚合與請求隔離

import { classifyModelFailure } from './local-rules.mjs'

// ---- DSH Tavern 宿主側插件註冊 ----

export function combineSignals(a, b) {
  if (!a) return b
  if (!b) return a
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([a, b])
  }
  const ctrl = new AbortController()
  const forward = (src) => {
    if (!ctrl.signal.aborted) ctrl.abort(src.reason)
  }
  if (a.aborted) forward(a)
  else if (b.aborted) forward(b)
  else {
    a.addEventListener('abort', () => forward(a), { once: true })
    b.addEventListener('abort', () => forward(b), { once: true })
  }
  return ctrl.signal
}

export function autoproofSessionId(sessionId) {
  const id = String(sessionId ?? '').trim()
  if (!id) return ''
  // 不可將前台遊戲原始 sessionId 直接傳進 llm/stream，否則 DSH Tavern v3.5+ 的
  // installPlayContextPolicy 會誤判為前台劇情請求並清空 plugin 訊息與 system，導致 messages: [] 報 400。
  return id.startsWith('dsh-autoproof:') ? id : `dsh-autoproof:${id}`
}

// v1.21：宿主 llm 服务没有 chat()，必须走 prepareCall + stream。
// 带超时，避免卡死后 running 锁永不释放；v1.29 綁定 versionSignal，回退／重生成立即中止。
export async function callHostModel({ llm, provider, model, reasoningEffort, temperature, system, user, sessionId, pluginName = 'dsh-tavern-autoproof', signal: externalSignal, timeoutMs = 120000, asTool = false, allowTextFallback = false, onTextFallback = null }) {
  if (!llm || typeof llm.prepareCall !== 'function') throw new Error('llm 服务不可用（缺 prepareCall）')
  const ctrl = new AbortController()
  const timer = setTimeout(() => { try { ctrl.abort(new Error('model-timeout')) } catch { /* ignore */ } }, Math.max(10000, timeoutMs))
  const signal = combineSignals(ctrl.signal, externalSignal)
  try {
    if (signal.aborted) throw signal.reason || new Error('aborted')
    const cfg = { provider, model }
    if (reasoningEffort !== undefined && reasoningEffort !== '') cfg.reasoningEffort = reasoningEffort
    if (typeof temperature === 'number' && provider !== 'openai-codex') cfg.temperature = temperature
    const prepared = await llm.prepareCall(cfg, signal)
    if (signal.aborted) throw signal.reason || new Error('aborted')
    const scopedSessionId = autoproofSessionId(sessionId)
    const req = Object.assign({}, prepared.config, {
      system,
      messages: [{
        id: `autoproof-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        role: 'user',
        content: [{ type: 'text', text: user }],
        source: { kind: 'plugin', plugin: pluginName },
      }],
      ...(scopedSessionId ? { sessionId: scopedSessionId } : {}),
      signal,
    })
    if (asTool) {
      req.tools = [{
        name: 'submit_proofread',
        description: '提交校對後的完整段落正文（只放正文，不放說明）。',
        parameters: { type: 'object', additionalProperties: false, properties: { content: { type: 'string' } }, required: ['content'] },
      }]
    }
    const stream = prepared.stream(req)
    const textByIndex = new Map()
    const toolArgsByIndex = new Map()
    const toolBlockArgsByIndex = new Map()
    let hasReasoning = false
    let failure = null
    for await (const chunk of stream) {
      if (signal.aborted) throw signal.reason || new Error('aborted')
      const idx = chunk.index ?? 0
      if (chunk.type === 'text-delta') {
        textByIndex.set(idx, (textByIndex.get(idx) || '') + (chunk.text || ''))
      } else if (chunk.type === 'tool-call-delta' && typeof chunk.argumentsDelta === 'string') {
        toolArgsByIndex.set(idx, (toolArgsByIndex.get(idx) || '') + chunk.argumentsDelta)
      } else if (chunk.type === 'block-end' && chunk.block?.type === 'tool-call') {
        const argStr = typeof chunk.block.arguments === 'string'
          ? chunk.block.arguments
          : (chunk.block.arguments && typeof chunk.block.arguments === 'object' ? JSON.stringify(chunk.block.arguments) : '')
        if (argStr) toolBlockArgsByIndex.set(idx, argStr)
      } else if (chunk.type === 'reasoning-delta' || (chunk.type === 'block-end' && chunk.block?.type === 'reasoning')) {
        hasReasoning = true
      } else if (chunk.type === 'finish' && chunk.reason && chunk.reason.kind !== 'stop' && chunk.reason.kind !== 'tool-calls') {
        failure = chunk.reason
      }
    }
    if (failure) {
      const info = classifyModelFailure(failure.failure || failure, { finishReason: failure.kind })
      throw Object.assign(new Error(info.message), { autoproofError: info })
    }
    const text = [...textByIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v).join('')
    const rawArgs = (
      [...toolBlockArgsByIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v.trim()).find(Boolean)
      || [...toolArgsByIndex.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v.trim()).find(Boolean)
      || ''
    )
    if (!text.trim() && !rawArgs && hasReasoning) {
      const info = classifyModelFailure(null, { reasoningOnly: true })
      throw Object.assign(new Error(info.message), { autoproofError: info })
    }
    if (asTool) {
      if (rawArgs) {
        let parsed
        try { parsed = JSON.parse(rawArgs) } catch { parsed = null }
        const content = typeof parsed?.content === 'string' ? parsed.content.trim() : ''
        if (content) return content
        if (allowTextFallback && text.trim()) {
          if (typeof onTextFallback === 'function') onTextFallback()
          return text.trim()
        }
        if (parsed === null) throw new Error('submit_proofread 參數不是有效 JSON')
        throw new Error('submit_proofread 的 content 為空')
      }
      if (allowTextFallback && text.trim()) {
        if (typeof onTextFallback === 'function') onTextFallback()
        return text.trim()
      }
      throw new Error('模型未調用 submit_proofread')
    }
    return text.trim()
  } catch (err) {
    if (
      err?.autoproofError
      || err?.name === 'AbortError'
      || /^(?:模型未調用 submit_proofread|submit_proofread |llm 服务不可用)/.test(String(err?.message || ''))
    ) {
      throw err
    }
    const info = classifyModelFailure(err)
    throw Object.assign(new Error(info.message), { autoproofError: info, cause: err })
  } finally {
    clearTimeout(timer)
  }
}
