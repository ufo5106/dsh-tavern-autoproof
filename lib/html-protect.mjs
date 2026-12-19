// HTML 與 Markdown 程式碼圍欄保護切分（對齊 DSH Tavern 宿主口徑）

// ---- HTML 與自訂規劃區塊保護（對齊 DSH Tavern 宿主 body-editor.js / display-source.js 口徑） ----

export const HTML_ELEMENTS = new Set(('html head body title base link meta style script noscript template slot ' +
  'address article aside footer header h1 h2 h3 h4 h5 h6 hgroup main nav search section ' +
  'blockquote dd div dl dt figcaption figure hr li menu ol p pre ul a abbr b bdi bdo br cite code data dfn em i kbd mark q rp rt ruby s samp small span strong sub sup time u var wbr ' +
  'area audio img map track video embed iframe object picture source canvas svg math portal ' +
  'del ins caption col colgroup table tbody td tfoot th thead tr button datalist fieldset form input label legend meter optgroup option output progress select textarea ' +
  'details dialog summary acronym applet big center dir font frame frameset marquee noframes param strike tt xmp').split(' '))

export const VOID_TAGS = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))

// 宿主與常見記憶／狀態插件的非正文系統標籤（必須完整保留，禁止 Tier 1/2 改動）
// 注意：不包含 <think>/<thought>/<tool_call>/<skill_content> 等模型洩漏痕跡，以維持 scanAndCleanMetaLeakage 清理能力
export const NON_NARRATIVE_PROTECTED_TAGS = new Set([
  'acg_think', 'izumiedit', 'memory_edit', 'memoryedit',
  'update_variable', 'updatevariable', 'var_update', 'varupdate',
  'status_bar', 'statusbar', 'game_status', 'gamestatus',
  'world_state', 'worldstate', 'state_update', 'stateupdate',
  'mvu', 'mvu_update', 'tavern_var', 'tavern_vars',
  'plot_summary', 'summary_edit',
])

const PLUGIN_MARKER_RE = /\[\[(?:\/)?(?:group_reply|char)(?::[^\]\r\n]{1,120})?\]\]/gi

export function isNarrativeTag(tag, token) {
  if (!tag || NON_NARRATIVE_PROTECTED_TAGS.has(tag)) return false
  return !HTML_ELEMENTS.has(tag) && !/[-:]/.test(tag) && /^<\/?[a-z][\w]*\s*\/?\s*>$/i.test(token)
}

export function splitPluginMarkers(text) {
  const source = String(text ?? '')
  if (!source) return []
  PLUGIN_MARKER_RE.lastIndex = 0
  const out = []
  let cursor = 0
  let m
  while ((m = PLUGIN_MARKER_RE.exec(source)) !== null) {
    if (m.index > cursor) {
      out.push({ kind: 'text', text: source.slice(cursor, m.index) })
    }
    out.push({ kind: 'marker', text: m[0] })
    cursor = m.index + m[0].length
  }
  if (cursor < source.length) {
    out.push({ kind: 'text', text: source.slice(cursor) })
  }
  return out
}

export function isHtmlFenceSource(value, info = '') {
  const content = String(value ?? '')
  const language = String(info ?? '').trim().split(/\s+/, 1)[0].toLowerCase()
  if (language === 'text') {
    if (/^\s*(?:<!doctype\s+html\s*>\s*)?<html(?:\s[^<>]*?)?>[\s\S]*<\/html>\s*$/i.test(content)) return true
    return /^\s*<body(?:\s[^<>]*?)?>[\s\S]*<\/body>\s*$/i.test(content)
      && /<(?:script|iframe|object|embed)\b/i.test(content)
  }
  if (language !== '') return language === 'html' || language === 'htm'
  return /html>|<head>|<body/i.test(content)
}

export function fencedSegments(value) {
  const lines = String(value ?? '').match(/.*(?:\r?\n|$)/g) || []
  const segments = []
  let plain = ''
  let fence = null
  let fenced = ''
  let content = ''
  for (const line of lines) {
    const bare = line.replace(/\r?\n$/, '')
    if (fence === null) {
      const opening = bare.match(/^[ \t]{0,3}(`{3,}|~{3,})([^\r\n]*)$/)
      if (opening !== null) {
        fence = { character: opening[1][0], length: opening[1].length, info: opening[2] }
        fenced = line
        content = ''
      } else {
        plain += line
      }
      continue
    }
    fenced += line
    const closing = bare.match(/^[ \t]{0,3}(`+|~+)[ \t]*$/)
    if (closing !== null && closing[1][0] === fence.character && closing[1].length >= fence.length) {
      if (isHtmlFenceSource(content, fence.info)) {
        if (plain !== '') segments.push({ kind: 'text', text: plain })
        segments.push({ kind: 'html', text: fenced, fenced: true })
        plain = ''
      } else {
        // 非 HTML 圍欄（如 ```js / ```text）：宿主視為 text，但插件標記為 code 以免 Tier1/Tier2 誤改程式碼範例
        if (plain !== '') segments.push({ kind: 'text', text: plain })
        segments.push({ kind: 'code', text: fenced })
        plain = ''
      }
      fence = null
      fenced = ''
      content = ''
      continue
    }
    content += line
  }
  if (plain !== '') segments.push({ kind: 'text', text: plain })
  if (fence !== null) {
    const unclosedKind = isHtmlFenceSource(content, fence.info) ? 'html' : 'code'
    segments.push({
      kind: unclosedKind,
      text: fenced,
      unclosed: true,
      ...(unclosedKind === 'html' ? { fenced: true } : {}),
    })
  }
  return segments
}

export function splitHtmlBoundariesEditing(source) {
  const segments = []
  const stack = []
  const tokens = /<!--[\s\S]*?(?:-->|$)|<!doctype\b[^>]*>|<\/?([a-z][\w:-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*?>|(`+)[^\r\n]*?\2/gi
  let cursor = 0
  let start = -1
  let outerTag = ''
  function append(kind, value) {
    if (!value) return
    const previous = segments[segments.length - 1]
    if (previous && (previous.kind === kind || !value.trim())) {
      previous.text += value
    } else {
      segments.push({ kind, text: value })
    }
  }
  let token
  while ((token = tokens.exec(source))) {
    if (token[2]) continue // 行內反引號代碼不視為可執行 HTML
    const tag = (token[1] || '').toLowerCase()
    const closing = /^<\//.test(token[0])
    if (isNarrativeTag(tag, token[0])) {
      if (start < 0) {
        append('text', source.slice(cursor, token.index))
        append('text', token[0])
        cursor = tokens.lastIndex
      }
      continue
    }
    if (start < 0) {
      append('text', source.slice(cursor, token.index))
      start = token.index
      outerTag = closing ? '' : tag
    }
    if (closing) {
      const index = stack.lastIndexOf(tag)
      if (index >= 0) stack.length = index
    } else if (tag && !VOID_TAGS.has(tag) && !/\/\s*>$/.test(token[0])) {
      stack.push(tag)
      if (['script', 'style', 'textarea', 'title'].includes(tag)) {
        const end = new RegExp('</' + tag + '\\s*>', 'gi')
        end.lastIndex = tokens.lastIndex
        const match = end.exec(source)
        if (!match) { tokens.lastIndex = source.length; break }
        tokens.lastIndex = end.lastIndex
        stack.pop()
      }
    }
    if (!stack.length) {
      const blockKind = NON_NARRATIVE_PROTECTED_TAGS.has(outerTag) ? 'meta' : 'html'
      append(blockKind, source.slice(start, tokens.lastIndex))
      cursor = tokens.lastIndex
      start = -1
      outerTag = ''
    }
  }
  if (start >= 0) {
    const blockKind = NON_NARRATIVE_PROTECTED_TAGS.has(outerTag) ? 'meta' : 'html'
    append(blockKind, source.slice(start))
  } else {
    append('text', source.slice(cursor))
  }
  return segments
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function scanProtectedParts(rawText) {
  const source = String(rawText ?? '')
  if (!source) return []
  const out = []
  let plainBuf = ''

  const flushPlain = () => {
    if (!plainBuf) return
    for (const part of splitPluginMarkers(plainBuf)) {
      const prev = out[out.length - 1]
      if (part.kind === 'text' && prev && prev.kind === 'text') {
        prev.text += part.text
      } else {
        out.push(part)
      }
    }
    plainBuf = ''
  }

  const pushPart = (part) => {
    flushPlain()
    out.push(part)
  }

  const fenceOpenRe = /^[ \t]{0,3}(`{3,}|~{3,})([^\r\n]*)$/gm
  const tokenRe = /<!--[\s\S]*?(?:-->|$)|<!doctype\b[^>]*>|<\/?([a-z][\w:-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*?>|(`+)[^\r\n]*?\2/gi
  const rawHtmlTags = new Set(['script', 'style', 'textarea', 'title'])

  let cursor = 0
  while (cursor < source.length) {
    fenceOpenRe.lastIndex = cursor
    const fenceMatch = fenceOpenRe.exec(source)

    tokenRe.lastIndex = cursor
    const tokenMatch = tokenRe.exec(source)

    if (!fenceMatch && !tokenMatch) {
      plainBuf += source.slice(cursor)
      break
    }

    const useFence = fenceMatch && (!tokenMatch || fenceMatch.index <= tokenMatch.index)
    if (useFence) {
      if (fenceMatch.index > cursor) plainBuf += source.slice(cursor, fenceMatch.index)
      const openerChar = fenceMatch[1][0]
      const openerLen = fenceMatch[1].length
      const info = fenceMatch[2] || ''
      const rest = source.slice(fenceMatch.index)
      const lines = rest.match(/.*(?:\r?\n|$)/g) || []
      let fenced = ''
      let content = ''
      let closed = false
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li]
        if (!line) break
        fenced += line
        if (li === 0) continue
        const bare = line.replace(/\r?\n$/, '')
        const closing = bare.match(/^[ \t]{0,3}(`+|~+)[ \t]*$/)
        if (closing && closing[1][0] === openerChar && closing[1].length >= openerLen) {
          closed = true
          break
        }
        content += line
      }
      const fenceKind = isHtmlFenceSource(content, info) ? 'html' : 'code'
      const part = { kind: fenceKind, text: fenced }
      if (fenceKind === 'html') part.fenced = true
      if (!closed) part.unclosed = true
      pushPart(part)
      cursor = fenceMatch.index + fenced.length
      continue
    }

    // Token match
    if (tokenMatch.index > cursor) plainBuf += source.slice(cursor, tokenMatch.index)
    const tokText = tokenMatch[0]
    const tokEnd = tokenRe.lastIndex

    // Inline backtick code span (single line)
    if (tokenMatch[2]) {
      plainBuf += tokText
      cursor = tokEnd
      continue
    }

    // HTML comment or DOCTYPE
    if (tokText.startsWith('<!--') || /^<!doctype\b/i.test(tokText)) {
      pushPart({ kind: 'html', text: tokText })
      cursor = tokEnd
      continue
    }

    const tag = (tokenMatch[1] || '').toLowerCase()
    const isClosing = /^<\//.test(tokText)
    const isSelfClosing = VOID_TAGS.has(tag) || /\/\s*>$/.test(tokText)

    // Narrative tags (e.g. <now_plot>, <scene>) remain editable text
    if (isNarrativeTag(tag, tokText)) {
      plainBuf += tokText
      cursor = tokEnd
      continue
    }

    // Non-narrative protected tags (e.g. <UpdateVariable>, <IzumiEdit>, <acg_think>)
    if (NON_NARRATIVE_PROTECTED_TAGS.has(tag) && !isClosing && !isSelfClosing) {
      const sameTagRe = new RegExp('<(\\/)?' + escapeRegExp(tag) + '(?:\\s(?:"[^"]*"|\'[^\']*\'|[^\'">])*?)?\\s*(\\/)?>', 'gi')
      sameTagRe.lastIndex = tokEnd
      let depth = 1
      let endIdx = source.length
      let closed = false
      let m
      while ((m = sameTagRe.exec(source))) {
        const mClose = Boolean(m[1])
        const mSelf = Boolean(m[2])
        if (mClose) {
          depth -= 1
          if (depth === 0) {
            endIdx = sameTagRe.lastIndex
            closed = true
            break
          }
        } else if (!mSelf) {
          depth += 1
        }
      }
      const part = { kind: 'meta', text: source.slice(tokenMatch.index, endIdx) }
      if (!closed) part.unclosed = true
      pushPart(part)
      cursor = endIdx
      continue
    }

    // Stray closing tag or void/self-closing HTML tag
    if (isClosing || isSelfClosing) {
      pushPart({ kind: 'html', text: tokText })
      cursor = tokEnd
      continue
    }

    // Raw HTML tags: script / style / textarea / title
    if (rawHtmlTags.has(tag)) {
      const endRe = new RegExp('</' + escapeRegExp(tag) + '\\s*>', 'gi')
      endRe.lastIndex = tokEnd
      const endMatch = endRe.exec(source)
      if (!endMatch) {
        pushPart({ kind: 'html', text: source.slice(tokenMatch.index), unclosed: true })
        cursor = source.length
      } else {
        pushPart({ kind: 'html', text: source.slice(tokenMatch.index, endRe.lastIndex) })
        cursor = endRe.lastIndex
      }
      continue
    }

    // General non-void HTML element: keep stack across any nested Markdown fences
    const stack = [tag]
    const blockStart = tokenMatch.index
    const innerRe = /<!--[\s\S]*?(?:-->|$)|<!doctype\b[^>]*>|<\/?([a-z][\w:-]*)\b(?:"[^"]*"|'[^']*'|[^'">])*?>|(`+)[^\r\n]*?\2/gi
    innerRe.lastIndex = tokEnd
    let blockEnd = source.length
    let closed = false
    let inner
    while ((inner = innerRe.exec(source))) {
      if (inner[2]) continue
      const innerTok = inner[0]
      if (innerTok.startsWith('<!--') || /^<!doctype\b/i.test(innerTok)) continue
      const innerTag = (inner[1] || '').toLowerCase()
      if (!innerTag || isNarrativeTag(innerTag, innerTok)) continue
      const innerClose = /^<\//.test(innerTok)
      if (innerClose) {
        const idx = stack.lastIndexOf(innerTag)
        if (idx >= 0) stack.length = idx
      } else if (!VOID_TAGS.has(innerTag) && !/\/\s*>$/.test(innerTok)) {
        if (rawHtmlTags.has(innerTag)) {
          const rawEnd = new RegExp('</' + escapeRegExp(innerTag) + '\\s*>', 'gi')
          rawEnd.lastIndex = innerRe.lastIndex
          const rm = rawEnd.exec(source)
          if (!rm) {
            innerRe.lastIndex = source.length
            break
          }
          innerRe.lastIndex = rawEnd.lastIndex
        } else {
          stack.push(innerTag)
        }
      }
      if (!stack.length) {
        blockEnd = innerRe.lastIndex
        closed = true
        break
      }
    }
    const part = { kind: 'html', text: source.slice(blockStart, blockEnd) }
    if (!closed) part.unclosed = true
    pushPart(part)
    cursor = blockEnd
  }

  flushPlain()
  return out
}

export function editableParts(rawText) {
  return scanProtectedParts(rawText)
}

function isProtectedPartKind(kind) {
  return kind === 'html' || kind === 'meta' || kind === 'marker'
}

export function findProtectedSpans(source) {
  const s = String(source ?? '')
  const spans = []
  let offset = 0
  for (const part of editableParts(s)) {
    const len = part.text.length
    if (isProtectedPartKind(part.kind)) spans.push([offset, offset + len])
    offset += len
  }
  return spans
}

export function tagTokens(text) {
  return String(text ?? '').match(/<\/?[A-Za-z_][\w:.~-]*(?:\s[^>]*)?\/?>/g) || []
}

export function diffTags(rawA, rawB) {
  const aHtml = editableParts(rawA).filter(p => p.kind === 'html')
  const bHtml = editableParts(rawB).filter(p => p.kind === 'html')
  if (aHtml.length !== bHtml.length) return `HTML 區塊數 ${aHtml.length}→${bHtml.length}`
  for (let i = 0; i < aHtml.length; i++) {
    if (aHtml[i].text.trim() !== bHtml[i].text.trim()) {
      return `第 ${i + 1} 個 HTML 區塊與原文不一致`
    }
  }
  return ''
}

// 寫回前的硬校驗：對齊宿主 body-editor.js replaceText 的比對規則（含群聊標記與非正文系統標籤）
export function diffProtected(rawA, rawB) {
  const a = editableParts(rawA).filter(p => isProtectedPartKind(p.kind))
  const b = editableParts(rawB).filter(p => isProtectedPartKind(p.kind))
  if (a.length !== b.length) return `HTML／標記保護區數量 ${a.length}→${b.length}`
  for (let i = 0; i < a.length; i++) {
    if (a[i].kind !== b[i].kind || a[i].text.trim() !== b[i].text.trim()) {
      let k = 0
      while (k < a[i].text.length && k < b[i].text.length && a[i].text[k] === b[i].text[k]) k++
      const label = a[i].kind === 'marker' ? '群聊標記' : (a[i].kind === 'meta' ? '系統標籤區塊' : 'HTML 區段')
      return `第 ${i + 1} 個${label}在第 ${k} 字符處不同：「${a[i].text.slice(k, k + 20)}」→「${b[i].text.slice(k, k + 20)}」`
    }
  }
  return ''
}

function gapsOf(text, spans) {
  const gaps = []
  let cursor = 0
  for (const [s, e] of spans) { gaps.push([cursor, s]); cursor = e }
  gaps.push([cursor, text.length])
  return gaps
}

// 搶救式重拼：文字區用改寫後的內容，保護區位元組級取回原文
export function rebuildKeepingProtected(raw, rewritten) {
  const rawSpans = findProtectedSpans(raw)
  const finSpans = findProtectedSpans(rewritten)
  if (rawSpans.length !== finSpans.length) return null
  const rawGaps = gapsOf(raw, rawSpans)
  const finGaps = gapsOf(rewritten, finSpans)
  let out = ''
  for (let i = 0; i < rawSpans.length; i++) {
    out += String(rewritten).slice(finGaps[i][0], finGaps[i][1])
    out += String(raw).slice(rawSpans[i][0], rawSpans[i][1])
  }
  out += String(rewritten).slice(finGaps[finGaps.length - 1][0])
  return out
}

export function splitSegments(rawText) {
  const parts = editableParts(rawText)
  if (!parts.length) return [{ type: 'text', content: '' }]
  return parts.map(p => ({
    type: (p.kind === 'html' || p.kind === 'code' || p.kind === 'meta' || p.kind === 'marker') ? p.kind : 'text',
    content: p.text,
  }))
}

export function reassemble(segs) {
  return segs.map(seg => (seg.type === 'text' && seg.rewrite != null ? seg.rewrite : seg.content)).join('')
}
