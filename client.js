// dsh-tavern-autoproof v1.47.2 瀏覽器側模組（澄文 · AutoProof：支援 .epub 電子書零依賴解析 + 日輕跨行高頻角色排行 + 四場景平衡範例萃取 + 實戰全鏈路修復 + Tier 2 加速排程 + 高定 UI）
window.__ModuleLoader__.load({
  id: 'dsh-tavern-autoproof',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement

    function ensureAutoProofStyles() {
      if (typeof document === 'undefined' || !document.head) return
      const existing = document.getElementById('dsh-autoproof-ui-style')
      if (existing && existing.dataset.ver === '1.40-adaptive') return
      if (existing) existing.remove()
      const style = document.createElement('style')
      style.id = 'dsh-autoproof-ui-style'
      style.dataset.ver = '1.40-adaptive'
      style.textContent = `
        @keyframes ap-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes ap-fade-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ap-sheen {
          from { transform: translateX(-130%) skewX(-18deg); }
          to { transform: translateX(240%) skewX(-18deg); }
        }
        .ap-modal {
          --ap-surface: var(--dsh-tavern-accent-surface, var(--dsw-alias-bg-layer-1, var(--gal-ui-surface, #1e293b)));
          --ap-bg: var(--dsh-tavern-accent-cream, var(--dsw-alias-bg-base, #0f172a));
          --ap-accent: var(--dsh-tavern-accent, var(--dsw-alias-brand-primary, var(--gal-ui-accent, #38bdf8)));
          --ap-accent-ink: var(--dsw-alias-brand-text, var(--gal-ui-accent-ink, #ffffff));
          --ap-accent-soft: var(--dsh-tavern-accent-soft, color-mix(in srgb, var(--ap-accent) 14%, transparent));
          --ap-accent-border: var(--dsh-tavern-accent-border, color-mix(in srgb, var(--ap-accent) 42%, transparent));
          --ap-ink: var(--dsh-tavern-accent-ink, var(--dsw-alias-label-primary, var(--gal-ui-ink, #f8fafc)));
          --ap-muted: var(--dsh-tavern-accent-muted, var(--dsw-alias-label-secondary, #94a3b8));
          --ap-border: var(--dsh-tavern-accent-hairline, var(--dsw-alias-border-l1, rgba(148, 163, 184, 0.24)));
          --ap-panel: color-mix(in srgb, var(--ap-bg) 46%, var(--ap-surface) 54%);
          --ap-panel-soft: color-mix(in srgb, var(--ap-bg) 74%, var(--ap-surface) 26%);
          --ap-good: #059669;
          --ap-good-soft: color-mix(in srgb, #10b981 13%, transparent);
          --ap-good-border: color-mix(in srgb, #10b981 36%, transparent);
          --ap-warn: #b45309;
          --ap-warn-soft: color-mix(in srgb, #f59e0b 14%, transparent);
          --ap-warn-border: color-mix(in srgb, #f59e0b 40%, transparent);
          --ap-bad: var(--dsh-tavern-accent-error, #dc2626);
          --ap-bad-soft: color-mix(in srgb, var(--ap-bad) 13%, transparent);
          --ap-bad-border: color-mix(in srgb, var(--ap-bad) 36%, transparent);
          --ap-radius: var(--dsh-tavern-radius-lg, 14px);
          --ap-radius-md: var(--dsh-tavern-radius-md, 9px);
          --ap-radius-sm: var(--dsh-tavern-radius-sm, 6px);
          --ap-font: var(--dsh-tavern-font-sans, system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif);
          --ap-display-font: var(--dsh-tavern-font-display, var(--ap-font));
          --ap-shadow: 0 22px 54px rgba(15, 23, 42, 0.28);
          display: block;
          box-sizing: border-box;
          font-family: var(--ap-font);
          background: var(--ap-surface);
          color: var(--ap-ink);
          border: 1px solid var(--ap-border);
          border-radius: var(--ap-radius);
          box-shadow: var(--ap-shadow);
          animation: ap-fade-in 0.22s ease-out both;
        }
        body[data-ds-dark-theme] .ap-modal {
          --ap-good: #34d399;
          --ap-warn: #fbbf24;
          --ap-bad: var(--dsh-tavern-accent-error, #f87171);
          --ap-shadow: 0 26px 62px rgba(0, 0, 0, 0.58);
        }
        .ap-modal * { box-sizing: border-box; }
        .ap-modal .ap-title {
          margin: 0;
          font-family: var(--ap-display-font);
          font-size: 15px;
          font-weight: 700;
          line-height: 1.35;
          color: var(--ap-ink);
        }
        .ap-modal .ap-sub {
          font-size: 11px;
          color: var(--ap-muted);
          margin-top: 2px;
        }
        .ap-modal .ap-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 6px 12px;
          border-radius: var(--ap-radius-sm);
          font-size: 12px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: transform 0.15s ease, filter 0.15s ease, background 0.18s ease, border-color 0.18s ease;
          white-space: nowrap;
        }
        .ap-modal .ap-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          filter: brightness(1.06);
        }
        .ap-modal .ap-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.985);
        }
        .ap-modal .ap-btn:disabled {
          opacity: 0.6;
          cursor: wait;
        }
        .ap-modal .ap-btn-primary::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.24), transparent);
          transform: translateX(-140%) skewX(-18deg);
          pointer-events: none;
        }
        .ap-modal .ap-btn-primary:hover:not(:disabled)::after {
          animation: ap-sheen 0.65s ease;
        }
        .ap-modal .ap-tab-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding: 4px;
          border-radius: var(--ap-radius-md);
          background: var(--ap-panel-soft);
          border: 1px solid var(--ap-border);
          margin-bottom: 12px;
        }
        .ap-modal .ap-tab {
          flex: 1 1 auto;
          padding: 6px 10px;
          border-radius: var(--ap-radius-sm);
          border: none;
          font-size: 12px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.18s ease, color 0.18s ease;
        }
        .ap-modal .ap-field {
          padding: 10px 12px;
          border-radius: var(--ap-radius-md);
          background: var(--ap-panel);
          border: 1px solid var(--ap-border);
          margin-bottom: 8px;
          transition: border-color 0.18s ease;
        }
        .ap-modal .ap-field:hover {
          border-color: var(--ap-accent-border);
        }
        .ap-modal .ap-switch {
          position: relative;
          width: 40px;
          height: 22px;
          border-radius: 999px;
          padding: 0;
          border: 1px solid var(--ap-border);
          background: var(--ap-panel-soft);
          cursor: pointer;
          flex-shrink: 0;
          transition: background 0.2s ease, border-color 0.2s ease;
        }
        .ap-modal .ap-switch[data-on="true"] {
          background: var(--ap-accent);
          border-color: var(--ap-accent);
        }
        .ap-modal .ap-switch-thumb {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 16px;
          height: 16px;
          border-radius: 999px;
          background: var(--ap-ink);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
          transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s ease;
        }
        .ap-modal .ap-switch[data-on="true"] .ap-switch-thumb {
          transform: translateX(18px);
          background: var(--ap-accent-ink);
        }
        .ap-modal .ap-input,
        .ap-modal .ap-select,
        .ap-modal .ap-textarea {
          border-radius: var(--ap-radius-sm);
          border: 1px solid var(--ap-border);
          background: var(--ap-panel-soft);
          color: var(--ap-ink);
          font-size: 12px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.16s ease;
        }
        .ap-modal .ap-input:focus,
        .ap-modal .ap-select:focus,
        .ap-modal .ap-textarea:focus {
          border-color: var(--ap-accent);
        }
        .ap-modal .ap-help-box {
          margin-top: 8px;
          padding: 8px 10px;
          border-radius: var(--ap-radius-sm);
          background: var(--ap-accent-soft);
          border-left: 3px solid var(--ap-accent);
          color: var(--ap-ink);
          font-size: 12px;
          line-height: 1.55;
          white-space: pre-line;
          animation: ap-fade-in 0.18s ease-out both;
        }
        .ap-modal .ap-spinner-ring {
          animation: ap-spin 1.05s linear infinite;
          transform-origin: 50% 50%;
          will-change: transform;
        }
        .ap-modal .ap-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
        .ap-modal .ap-scroll::-webkit-scrollbar-track { background: transparent; }
        .ap-modal .ap-scroll::-webkit-scrollbar-thumb {
          background: color-mix(in srgb, var(--ap-muted) 35%, transparent);
          border-radius: 999px;
        }
      `
      document.head.appendChild(style)
    }

    function renderBrandLogo(boxSize = 36) {
      const iconSize = Math.round(boxSize * 0.56)
      return h(
        'div',
        {
          style: {
            width: `${boxSize}px`,
            height: `${boxSize}px`,
            borderRadius: 'var(--ap-radius-md)',
            background: 'var(--ap-accent-soft)',
            border: '1px solid var(--ap-accent-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          },
        },
        h(
          'svg',
          { width: iconSize, height: iconSize, viewBox: '0 0 24 24', fill: 'none' },
          h('path', {
            d: 'M12 3L4 7V12C4 16.97 7.42 21.5 12 22.5C16.58 21.5 20 16.97 20 12V7L12 3Z',
            stroke: 'var(--ap-accent)',
            strokeWidth: 1.8,
            strokeLinejoin: 'round',
          }),
          h('path', {
            d: 'M9 12.2L11.2 14.4L15.5 9.8',
            stroke: 'var(--ap-accent)',
            strokeWidth: 1.9,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          })
        )
      )
    }

    const TIER_BADGE = {
      local: { text: '純本地 0 Token', bg: 'var(--ap-good-soft)', color: 'var(--ap-good)', border: '1px solid var(--ap-good-border)' },
      hybrid: { text: '本地＋安全分流', bg: 'var(--ap-warn-soft)', color: 'var(--ap-warn)', border: '1px solid var(--ap-warn-border)' },
      online: { text: '線上 Tier 2', bg: 'var(--ap-accent-soft)', color: 'var(--ap-accent)', border: '1px solid var(--ap-accent-border)' },
    }

    const GROUP_TABS = [
      { id: 'core', label: '總控與安全分流' },
      { id: 'local', label: '純本地淨化 🟢' },
      { id: 'tier2', label: '線上改寫與保護 🟡' },
      { id: 'style', label: '正面文風 ✨' },
    ]

    const ADVANCED_FIELD_KEYS = new Set([
      'dashLimit', 'shortParaLimit', 'dunhaoLimit', 'rainLimit',
      'historyWindow', 'targetedFeedback', 'contrastiveExemplars', 'bestOfN', 'tier2BatchMode', 'tier2Concurrency',
    ])

    const SETTINGS_PRESETS = [
      {
        id: 'local_fast',
        label: '⚡ 純本地極速 (0 Token)',
        desc: '完全不呼叫雲端模型，僅於本地修復簡繁／專名／引號／廢話／工具殘片並執行行為統計',
        values: {
          enabled: true, nsfwRouting: 'local_only', tier2: false, mode: 'standard',
          charFixMode: 'full', aiLexiconLevel: 'balanced', localRhythmAudit: 'full',
          preCleanFillers: true, metaLeakGuard: 'clean', cooldownPool: 'inject',
          narrativeSteering: 'inject', entityLockMode: 'auto_and_custom', utteranceGate: 'adaptive',
          povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
        },
      },
      {
        id: 'balanced',
        label: '⚖️ 日常長篇平衡（推薦）',
        desc: 'NSFW 留本地＋安全段 5 批送修＋智能對話保護＋全本地防護全開',
        values: {
          enabled: true, nsfwRouting: 'bypass_local', tier2: true, tier2Route: 'text',
          mode: 'standard', charFixMode: 'full', aiLexiconLevel: 'balanced',
          localRhythmAudit: 'full', preCleanFillers: true, metaLeakGuard: 'clean',
          protectDialogue: 'smart', hallucinationGuard: 'strict', modelFamilyAdapt: 'behavioral',
          aestheticPrompt: 'deep', preHint: true, targetedFeedback: true,
          contrastiveExemplars: true, bestOfN: '1', tier2BatchMode: 'batch',
          cooldownPool: 'inject', narrativeSteering: 'inject', entityLockMode: 'auto_and_custom',
          utteranceGate: 'adaptive', povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
        },
      },
      {
        id: 'deep_style',
        label: '✨ 深度精修＋文風移植',
        desc: '積極力道＋智能雙候補 Best-of-N＋Verbalized Sampling＋開啟正面文風與範例輪轉',
        values: {
          enabled: true, nsfwRouting: 'bypass_local', tier2: true, mode: 'aggressive',
          charFixMode: 'full', aiLexiconLevel: 'strict', localRhythmAudit: 'full',
          preCleanFillers: true, metaLeakGuard: 'clean', protectDialogue: 'smart',
          hallucinationGuard: 'strict', modelFamilyAdapt: 'behavioral', aestheticPrompt: 'deep',
          preHint: true, targetedFeedback: true, contrastiveExemplars: true,
          bestOfN: 'smart_2', tier2BatchMode: 'batch', cooldownPool: 'inject',
          narrativeSteering: 'inject', entityLockMode: 'auto_and_custom', utteranceGate: 'adaptive',
          povLeakGuard: 'adaptive', stagnationNudge: 'adaptive',
          styleCardEnabled: true, sampleAnchorsEnabled: true, verbalizedSampling: true,
        },
      },
    ]

    function decodeNovelBuffer(buf) {
      const bytes = new Uint8Array(buf)
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2))
      }
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2))
      }
      if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
        return new TextDecoder('utf-8').decode(bytes.subarray(3))
      }
      try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      } catch {
        // 常見繁簡小說檔案使用 GB18030 / GBK 或 Big5 編碼
        let bestText = ''
        let bestScore = -Infinity
        for (const enc of ['gb18030', 'big5', 'utf-8']) {
          try {
            const decoded = new TextDecoder(enc).decode(bytes)
            const probe = decoded.slice(0, 6000)
            const bad = (probe.match(/\uFFFD/g) || []).length
            const cjk = (probe.match(/[\u4e00-\u9fff]/g) || []).length
            const score = cjk - bad * 40
            if (score > bestScore) {
              bestScore = score
              bestText = decoded
            }
          } catch {
            // 瀏覽器不支援該編碼時略過
          }
        }
        return bestText || new TextDecoder('utf-8').decode(bytes)
      }
    }

    function parseZipEntries(buf) {
      const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
      if (bytes.length < 22) {
        throw new Error('無效的 EPUB／ZIP 檔案結構（檔案過小）')
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      const minEocd = Math.max(0, bytes.length - 65557)
      let eocdPos = -1
      let fallbackEocd = -1
      for (let pos = bytes.length - 22; pos >= minEocd; pos--) {
        if (view.getUint32(pos, true) !== 0x06054b50) continue
        const commentLen = view.getUint16(pos + 20, true)
        if (pos + 22 + commentLen === bytes.length) {
          eocdPos = pos
          break
        }
        if (fallbackEocd < 0 && pos + 22 + commentLen <= bytes.length) {
          fallbackEocd = pos
        }
      }
      if (eocdPos < 0) eocdPos = fallbackEocd
      if (eocdPos < 0) {
        throw new Error('無效的 EPUB／ZIP 檔案結構（找不到目錄結尾）')
      }

      let entryCount = view.getUint16(eocdPos + 10, true)
      let cdSize = view.getUint32(eocdPos + 12, true)
      let cdOffset = view.getUint32(eocdPos + 16, true)

      if (entryCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
        const locPos = eocdPos - 20
        if (locPos >= 0 && view.getUint32(locPos, true) === 0x07064b50) {
          const z64Offset = Number(view.getBigUint64(locPos + 8, true))
          if (z64Offset >= 0 && z64Offset + 56 <= bytes.length && view.getUint32(z64Offset, true) === 0x06064b50) {
            entryCount = Number(view.getBigUint64(z64Offset + 32, true))
            cdSize = Number(view.getBigUint64(z64Offset + 40, true))
            cdOffset = Number(view.getBigUint64(z64Offset + 48, true))
          }
        }
      }

      if (cdOffset < 0 || cdOffset >= bytes.length) {
        throw new Error('無效的 EPUB／ZIP 目錄位移')
      }

      const entries = []
      const byPath = new Map()
      const byLowerPath = new Map()
      let ptr = cdOffset
      const cdLimit = Math.min(bytes.length, cdOffset + cdSize)

      for (let i = 0; i < entryCount && ptr + 46 <= cdLimit; i++) {
        if (view.getUint32(ptr, true) !== 0x02014b50) break
        const flags = view.getUint16(ptr + 8, true)
        const method = view.getUint16(ptr + 10, true)
        let compSize = view.getUint32(ptr + 20, true)
        let uncompSize = view.getUint32(ptr + 24, true)
        const nameLen = view.getUint16(ptr + 28, true)
        const extraLen = view.getUint16(ptr + 30, true)
        const commentLen = view.getUint16(ptr + 32, true)
        let localHeaderOffset = view.getUint32(ptr + 42, true)

        const nameStart = ptr + 46
        const extraStart = nameStart + nameLen
        const nextPtr = extraStart + extraLen + commentLen
        if (nextPtr > bytes.length) break

        if (uncompSize === 0xffffffff || compSize === 0xffffffff || localHeaderOffset === 0xffffffff) {
          let ex = extraStart
          const exEnd = extraStart + extraLen
          while (ex + 4 <= exEnd) {
            const headerId = view.getUint16(ex, true)
            const dataSize = view.getUint16(ex + 2, true)
            if (headerId === 0x0001) {
              let fPos = ex + 4
              const fEnd = Math.min(exEnd, fPos + dataSize)
              if (uncompSize === 0xffffffff && fPos + 8 <= fEnd) {
                uncompSize = Number(view.getBigUint64(fPos, true))
                fPos += 8
              }
              if (compSize === 0xffffffff && fPos + 8 <= fEnd) {
                compSize = Number(view.getBigUint64(fPos, true))
                fPos += 8
              }
              if (localHeaderOffset === 0xffffffff && fPos + 8 <= fEnd) {
                localHeaderOffset = Number(view.getBigUint64(fPos, true))
              }
              break
            }
            ex += 4 + dataSize
          }
        }

        const nameBytes = bytes.subarray(nameStart, nameStart + nameLen)
        let rawName = ''
        if ((flags & 0x0800) !== 0) {
          rawName = new TextDecoder('utf-8').decode(nameBytes)
        } else {
          try {
            rawName = new TextDecoder('utf-8', { fatal: true }).decode(nameBytes)
          } catch {
            rawName = decodeNovelBuffer(nameBytes)
          }
        }
        const normName = rawName.replace(/\\/g, '/').replace(/^(?:\.\/|\/)+/, '')
        if (normName && !normName.endsWith('/')) {
          const entry = { name: normName, method, compSize, uncompSize, localHeaderOffset }
          entries.push(entry)
          byPath.set(normName, entry)
          byLowerPath.set(normName.toLowerCase(), entry)
        }
        ptr = nextPtr
      }

      if (!entries.length) {
        throw new Error('EPUB／ZIP 檔案中找不到任何項目')
      }
      return { bytes, view, entries, byPath, byLowerPath }
    }

    async function inflateRawBytes(compressed) {
      if (typeof DecompressionStream !== 'function') {
        throw new Error('當前環境不支援內建解壓（DecompressionStream），請升級瀏覽器或先轉存為 .txt')
      }
      const ds = new DecompressionStream('deflate-raw')
      const reader = ds.readable.getReader()
      const writer = ds.writable.getWriter()

      const readPromise = (async () => {
        const chunks = []
        let total = 0
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          if (value && value.byteLength) {
            chunks.push(value)
            total += value.byteLength
          }
        }
        const out = new Uint8Array(total)
        let offset = 0
        for (const chunk of chunks) {
          out.set(chunk, offset)
          offset += chunk.byteLength
        }
        return out
      })()

      const payload = compressed.byteOffset === 0 && compressed.byteLength === compressed.buffer.byteLength
        ? compressed
        : compressed.slice()
      try {
        await writer.write(payload)
        await writer.close()
      } catch (err) {
        readPromise.catch(() => {})
        throw err
      }
      return readPromise
    }

    async function readZipEntryBytes(bytes, view, entry) {
      const lh = entry.localHeaderOffset
      if (lh < 0 || lh + 30 > bytes.length || view.getUint32(lh, true) !== 0x04034b50) {
        throw new Error(`EPUB 項目標頭損毀：${entry.name}`)
      }
      const lfNameLen = view.getUint16(lh + 26, true)
      const lfExtraLen = view.getUint16(lh + 28, true)
      const dataStart = lh + 30 + lfNameLen + lfExtraLen
      const dataEnd = dataStart + entry.compSize
      if (dataStart < 0 || dataEnd > bytes.length) {
        throw new Error(`EPUB 項目資料範圍無效：${entry.name}`)
      }
      const slice = bytes.subarray(dataStart, dataEnd)
      if (entry.method === 0) return slice
      if (entry.method === 8) return inflateRawBytes(slice)
      throw new Error(`不支援的 ZIP 壓縮方式 (method ${entry.method})`)
    }

    function resolveZipRelativePath(baseDir, href) {
      const cleanHref = String(href || '').split('#')[0].split('?')[0].trim()
      if (!cleanHref) return ''
      let decodedHref = cleanHref
      try {
        decodedHref = decodeURIComponent(cleanHref)
      } catch {
        // 保留原路徑以避免無效百分比編碼拋錯
      }
      const joined = decodedHref.startsWith('/')
        ? decodedHref.slice(1)
        : (baseDir ? `${baseDir}/${decodedHref}` : decodedHref)
      const parts = joined.replace(/\\/g, '/').split('/')
      const out = []
      for (const seg of parts) {
        if (!seg || seg === '.') continue
        if (seg === '..') {
          if (out.length) out.pop()
        } else {
          out.push(seg)
        }
      }
      return out.join('/')
    }

    function parseXmlAttrs(tagStr) {
      const attrs = Object.create(null)
      const re = /([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
      let m
      while ((m = re.exec(tagStr)) !== null) {
        attrs[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : (m[3] || '')
      }
      return attrs
    }

    function decodeHtmlEntities(str) {
      const NAMED = {
        nbsp: ' ',
        ensp: ' ',
        emsp: '\u3000',
        amp: '&',
        lt: '<',
        gt: '>',
        quot: '"',
        apos: "'",
        mdash: '—',
        ndash: '–',
        hellip: '…',
        ldquo: '“',
        rdquo: '”',
        lsquo: '‘',
        rsquo: '’',
      }
      return String(str || '').replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (full, ent) => {
        if (ent.startsWith('#x') || ent.startsWith('#X')) {
          const cp = parseInt(ent.slice(2), 16)
          return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full
        }
        if (ent.startsWith('#')) {
          const cp = parseInt(ent.slice(1), 10)
          return Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full
        }
        const key = ent.toLowerCase()
        return Object.prototype.hasOwnProperty.call(NAMED, key) ? NAMED[key] : full
      })
    }

    function collapseInlineWhitespace(str) {
      let s = String(str || '')
      let prev
      do {
        prev = s
        s = s.replace(/([\u3000-\u9fff\uf900-\ufaff\uff00-\uffef])[\r\n\t ]+([\u3000-\u9fff\uf900-\ufaff\uff00-\uffef])/g, '$1$2')
      } while (s !== prev)
      return s.replace(/[\r\n\t]+/g, ' ')
    }

    function htmlToNovelText(html) {
      const raw = String(html || '')
      if (!raw.trim()) return ''
      let combined = ''
      if (typeof DOMParser === 'function') {
        const doc = new DOMParser().parseFromString(raw, 'text/html')
        const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'MATH', 'TEMPLATE', 'HEAD', 'RT', 'RP'])
        const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'TR', 'DT', 'DD', 'HR', 'PRE'])
        const parts = []
        const walk = (node) => {
          if (!node) return
          if (node.nodeType === 3) {
            parts.push(collapseInlineWhitespace(node.nodeValue || ''))
            return
          }
          if (node.nodeType !== 1) return
          const tag = String(node.tagName || '').toUpperCase()
          if (SKIP_TAGS.has(tag)) return
          if (tag === 'BR') {
            parts.push('\n')
            return
          }
          const isBlock = BLOCK_TAGS.has(tag)
          if (isBlock) parts.push('\n')
          const children = node.childNodes || []
          for (let i = 0; i < children.length; i++) walk(children[i])
          if (isBlock) parts.push('\n')
        }
        walk(doc.body || doc.documentElement)
        combined = parts.join('')
      } else {
        let s = raw
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<(head|script|style|noscript|svg|math|template|rt|rp)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        s = collapseInlineWhitespace(s)
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|section|article|tr|dt|dd|hr|pre)\b[^>]*>/gi, '\n')
          .replace(/<[^>]+>/g, '')
        combined = decodeHtmlEntities(s)
      }
      return combined
        .split('\n')
        .map((line) => line.replace(/^[\s\u3000\u00a0]+|[\s\u3000\u00a0]+$/g, ''))
        .filter(Boolean)
        .join('\n')
    }

    async function decodeEpubBuffer(buf) {
      const { bytes, view, entries, byPath, byLowerPath } = parseZipEntries(buf)
      const findEntry = (p) => {
        const norm = String(p || '').replace(/\\/g, '/').replace(/^(?:\.\/|\/)+/, '')
        return byPath.get(norm) || byLowerPath.get(norm.toLowerCase()) || null
      }

      const drmEncryptedPaths = new Set()
      const encEntry = findEntry('META-INF/encryption.xml')
      if (encEntry) {
        try {
          const encBytes = await readZipEntryBytes(bytes, view, encEntry)
          const encXml = decodeNovelBuffer(encBytes)
          const blockRe = /<([a-zA-Z0-9_-]+:)?EncryptedData\b[\s\S]*?<\/\1EncryptedData>/gi
          let bm
          while ((bm = blockRe.exec(encXml)) !== null) {
            const block = bm[0]
            const algMatch = block.match(/EncryptionMethod\b[^>]*\bAlgorithm\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
            const alg = String(algMatch?.[1] ?? algMatch?.[2] ?? '').trim()
            if (alg === 'http://www.idpf.org/2008/embedding' || alg === 'http://ns.adobe.com/pdf/enc#RC') {
              continue
            }
            const uriMatch = block.match(/CipherReference\b[^>]*\bURI\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
            const uri = String(uriMatch?.[1] ?? uriMatch?.[2] ?? '').trim()
            if (uri) {
              drmEncryptedPaths.add(resolveZipRelativePath('', uri).toLowerCase())
            }
          }
        } catch {
          // 忽略損毀的非標準 encryption.xml
        }
      }

      let opfEntry = null
      const containerEntry = findEntry('META-INF/container.xml')
      if (containerEntry) {
        try {
          const cBytes = await readZipEntryBytes(bytes, view, containerEntry)
          const cXml = decodeNovelBuffer(cBytes)
          const rfRe = /<rootfile\b([^>]*)\/?>/gi
          let rm
          while ((rm = rfRe.exec(cXml)) !== null) {
            const attrs = parseXmlAttrs(rm[1] || '')
            if (attrs['full-path']) {
              opfEntry = findEntry(attrs['full-path'])
              if (opfEntry) break
            }
          }
        } catch {
          // fallback 至掃描 .opf
        }
      }
      if (!opfEntry) {
        opfEntry = entries.find((en) => /\.opf$/i.test(en.name) && !en.name.startsWith('__MACOSX/')) || null
      }

      let title = ''
      let chapters = []
      if (opfEntry) {
        try {
          const opfBytes = await readZipEntryBytes(bytes, view, opfEntry)
          const opfXml = decodeNovelBuffer(opfBytes)
          const opfSlash = opfEntry.name.lastIndexOf('/')
          const opfDir = opfSlash >= 0 ? opfEntry.name.slice(0, opfSlash) : ''

          const titleMatch = opfXml.match(/<(?:[a-zA-Z0-9_-]+:)?title\b[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?title>/i)
          if (titleMatch) {
            title = decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, '')).trim()
          }

          const manifestById = new Map()
          const itemRe = /<item\b([^>]*)\/?>/gi
          let im
          while ((im = itemRe.exec(opfXml)) !== null) {
            const attrs = parseXmlAttrs(im[1] || '')
            if (attrs.id && attrs.href) {
              manifestById.set(attrs.id, {
                href: attrs.href,
                mediaType: String(attrs['media-type'] || '').toLowerCase(),
                properties: String(attrs.properties || '').toLowerCase(),
              })
            }
          }

          const allSpineRefs = []
          const refRe = /<itemref\b([^>]*)\/?>/gi
          let srm
          while ((srm = refRe.exec(opfXml)) !== null) {
            const attrs = parseXmlAttrs(srm[1] || '')
            if (attrs.idref) {
              allSpineRefs.push({
                idref: attrs.idref,
                linear: String(attrs.linear || 'yes').toLowerCase(),
              })
            }
          }

          const primaryRefs = allSpineRefs.some((r) => r.linear !== 'no')
            ? allSpineRefs.filter((r) => r.linear !== 'no')
            : allSpineRefs

          const resolved = []
          const seenPaths = new Set()
          const BOILERPLATE_IDS = new Set(['cover', 'toc', 'nav', 'titlepage', 'copyright', 'colophon'])
          for (const ref of primaryRefs) {
            const item = manifestById.get(ref.idref)
            if (!item) continue
            const targetPath = resolveZipRelativePath(opfDir, item.href)
            if (!targetPath || /\.(?:ncx|opf)$/i.test(targetPath)) continue
            const isHtml = item.mediaType.includes('html') || item.mediaType.includes('xhtml') || /\.(?:xhtml|html|htm)$/i.test(targetPath)
            if (!isHtml) continue
            const entry = findEntry(targetPath)
            if (!entry || seenPaths.has(entry.name)) continue
            seenPaths.add(entry.name)
            const props = item.properties.split(/\s+/).filter(Boolean)
            const isNav = props.includes('nav')
            const isBoilerplate = BOILERPLATE_IDS.has(ref.idref.toLowerCase())
            resolved.push({ entry, skipCandidate: isNav || isBoilerplate })
          }
          const nonSkip = resolved.filter((r) => !r.skipCandidate)
          chapters = (nonSkip.length ? nonSkip : resolved).map((r) => r.entry)
        } catch {
          chapters = []
        }
      }

      if (!chapters.length) {
        chapters = entries
          .filter((en) => /\.(?:xhtml|html|htm)$/i.test(en.name) && !/^__MACOSX\//i.test(en.name) && !/^META-INF\//i.test(en.name))
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      }

      if (!chapters.length) {
        throw new Error('EPUB 檔案中找不到可讀取的章節文本')
      }

      let drmMatchedCount = 0
      const readableChapters = chapters.filter((ch) => {
        if (drmEncryptedPaths.has(ch.name.toLowerCase())) {
          drmMatchedCount += 1
          return false
        }
        return true
      })
      if (drmMatchedCount > 0 && readableChapters.length === 0) {
        throw new Error('此 EPUB 檔案受 DRM 加密保護，無法直接讀取正文（請使用無 DRM 版本或先轉存為 .txt）')
      }

      const MAX_HTML_BYTES = 40 * 1024 * 1024
      const MAX_TEXT_CHARS = 15_000_000
      let totalHtmlBytes = 0
      let totalTextChars = 0
      const textChunks = []
      let extractedChapters = 0

      for (const ch of readableChapters) {
        if (totalHtmlBytes >= MAX_HTML_BYTES || totalTextChars >= MAX_TEXT_CHARS) break
        try {
          const rawBytes = await readZipEntryBytes(bytes, view, ch)
          totalHtmlBytes += rawBytes.byteLength
          const html = decodeNovelBuffer(rawBytes)
          const txt = htmlToNovelText(html)
          if (txt) {
            textChunks.push(txt)
            totalTextChars += txt.length
            extractedChapters += 1
          }
        } catch {
          // 單一非關鍵章節解壓異常時跳過，避免整本書中斷
        }
      }

      const text = textChunks.join('\n\n')
      if (!text.trim() && drmEncryptedPaths.size > 0) {
        throw new Error('此 EPUB 檔案受 DRM 加密保護，無法直接讀取正文（請使用無 DRM 版本或先轉存為 .txt）')
      }
      return { text, title, chapterCount: extractedChapters || readableChapters.length }
    }

    function rankFrequentCharactersInBrowser(src) {
      if (!src) return { block: '', count: 0 }
      const NON_NAMES = new Set([
        '眾人', '众人', '大家', '旁人', '來人', '来人', '對方', '对方', '兩人', '两人', '二人', '三人', '四人', '五人', '幾人', '几人', '數人', '数人',
        '聲音', '声音', '語氣', '语气', '神色', '表情', '眼神', '目光', '心裡', '心里', '心中', '心頭', '心头', '內心', '内心',
        '忽然', '突然', '連忙', '连忙', '趕緊', '赶紧', '急忙', '不禁', '頓時', '顿时', '片刻', '隨即', '随即', '接著', '接着', '然後', '然后', '於是', '于是',
        '此時', '此时', '這時', '这时', '那時', '那时', '當時', '当时', '現在', '现在', '剛才', '刚才', '剛剛', '刚刚',
        '不過', '不过', '然而', '可是', '但是', '雖然', '虽然', '如果', '畢竟', '毕竟', '其實', '其实', '原來', '原来',
        '果然', '顯然', '显然', '終於', '终于', '已經', '已经', '甚至', '幾乎', '几乎', '大概', '也許', '也许', '或許', '或许', '可能', '應該', '应该', '必須', '必须',
        '回答', '回應', '回应', '解釋', '解释', '補充', '补充', '確認', '确认', '說明', '说明', '報告', '报告', '提醒', '警告', '勸說', '劝说', '安慰', '搭話', '搭话', '答話', '答话',
        '因為', '因爲', '因为', '所以', '雖然', '虽然', '但是', '於是', '于是',
        '不用', '不必', '不要', '不能', '不會', '不会', '不敢', '不想', '不是', '並非', '并非', '沒有', '没有', '無法', '无法', '不知', '不解', '當然', '当然', '的確', '的确', '確實', '確實',
        '總之', '总之', '反正', '實際', '实际', '完全', '根本', '簡直', '简直', '結果', '结果', '最後', '最后', '時間', '时间', '問題', '问题', '事情', '情況', '情况', '世界', '地方',
        '學校', '学校', '學院', '学院', '魔法', '術式', '术式', '系統', '系统',
        '話音', '话音', '說罷', '说罢', '說完', '说完', '聽罷', '听罢', '聽完', '听完', '聞言', '闻言', '見狀', '见状',
        '抬頭', '抬头', '低頭', '低头', '轉頭', '转头', '回頭', '回头', '轉身', '转身', '起身', '點頭', '点头', '搖頭', '摇头', '皺眉', '皱眉', '挑眉',
        '冷笑', '微笑', '輕笑', '轻笑', '苦笑', '大笑', '一笑', '乾笑', '干笑', '嘆氣', '叹气', '嘆息', '叹息', '開口', '开口',
        '低聲', '低声', '輕聲', '轻声', '沉聲', '沉声', '大聲', '大声', '小聲', '小声',
        '淡淡', '冷冷', '緩緩', '缓缓', '慢慢', '輕輕', '轻轻', '微微', '靜靜', '静静', '默默', '暗暗',
        '一個', '一个', '兩個', '两个', '幾個', '几个', '一些', '一點', '一点', '一聲', '一声', '一句', '一旁', '一邊', '一边', '一起', '一下', '一次', '一時', '一时',
        '身後', '身后', '身旁', '身邊', '身边', '眼前', '面前', '耳邊', '耳边', '口中', '嘴裡', '嘴里', '手中', '手裡', '手里',
        '心道', '暗道', '自語', '自语', '低語', '低语', '喃喃',
        '少年', '少女', '男子', '女子', '男人', '女人', '老人', '老者', '青年', '中年', '女孩', '男孩', '女生', '男生', '孩子', '小孩', '女性', '男性', '人物', '人類', '人类',
        '哥哥', '姐姐', '姊姊', '弟弟', '妹妹', '兄長', '兄长', '父親', '父亲', '母親', '母亲', '爸爸', '媽媽', '妈妈', '爺爺', '爷爷', '奶奶', '叔父', '伯父', '姑母', '阿姨',
        '黑衣', '白衣', '青衣', '紅衣', '红衣', '侍女', '丫鬟', '小廝', '小厮', '夥計', '伙计', '掌櫃', '掌柜',
        '路人', '弟子', '護衛', '护卫', '侍衛', '侍卫', '士兵', '管家', '僕人', '仆人', '學生', '学生', '前輩', '前辈', '學長', '学长', '學姊', '学姐', '學妹', '学妹', '學弟', '学弟',
        '長老', '长老', '宗主', '家主', '門主', '门主', '當家', '当家', '師父', '师父', '師尊', '师尊', '老師', '老师', '同學', '同学', '教授', '博士', '醫師', '医生',
        '會長', '会长', '副會', '委員', '委员', '部長', '部长', '隊長', '队长', '教練', '教练', '記者', '记者', '解說', '解说', '主持人', '少佐', '中佐', '大佐', '將軍', '将军', '司令', '警官',
        '敵人', '敌人', '對手', '对手', '同伴', '夥伴', '伙伴', '朋友', '將來', '将来', '將近', '将近', '將要', '将要',
        '自己', '本身', '彼此', '互相', '雙方', '双方', '他們', '他们', '她們', '她们', '我們', '我们', '你們', '你们',
      ])
      const EN_STOP = new Set([
        'THE', 'AND', 'FOR', 'WITH', 'FROM', 'THAT', 'THIS', 'YOU', 'YOUR', 'NOT', 'ARE', 'WAS', 'WERE',
        'WILL', 'MUST', 'NEVER', 'ALWAYS', 'ONLY', 'WHEN', 'WHERE', 'WHAT', 'WHO', 'HOW', 'WHY',
        'NOTE', 'RULE', 'SYSTEM', 'USER', 'PROMPT', 'HTML', 'CSS', 'JSON', 'XML', 'AI', 'LLM', 'NPC',
      ])
      const PARTICLE_RE = /[我你他她它咱誰谁這这那每各某什怎哪的了著着過过是在和與与及或把被讓让給给對对於于其所以但而卻却只便就才又還还很太最更都已沒没]/
      const NUM_MEASURE_RE = /^[一二三四五六七八九十百千萬兩半][個个位名種种次聲声句步番些點点下邊边旁時时分秒年月日歲岁天百千萬万億亿同起直定般切]/
      const LEAD_RE = /^[兩两半每各幾几多最更太很卻却又也還还再忽突趕赶急微輕轻淡緩缓慢靜静默暗說说問问笑喊叫罵骂嘆叹看盯望聽听雖虽因爲為]/
      const TRAIL_RE = /[說说道問问笑喊叫罵骂嘆叹看盯望聽听話话走跑站坐躺起落推拉伸抬低轉转回點点搖摇皺皱咬抿哼咳喘哭怒驚惊愣怔頓顿停忙急輕轻冷淡慢緩缓靜静默暗連连趕赶忽突]$/
      const isValid = (raw) => {
        const w = String(raw || '').trim()
        if (!w || w.length < 2) return ''
        if (/^[A-Za-z]/.test(w)) {
          if (!/^[A-Z][a-zA-Z'-]{1,18}$/.test(w)) return ''
          return EN_STOP.has(w.toUpperCase()) ? '' : w
        }
        if (!/^[\u4e00-\u9fff]{2,5}$/.test(w)) return ''
        if (NON_NAMES.has(w) || PARTICLE_RE.test(w) || NUM_MEASURE_RE.test(w) || LEAD_RE.test(w) || TRAIL_RE.test(w)) return ''
        return w
      }
      const chunks = []
      if (src.length < 3000) {
        chunks.push({ segIdx: 0, text: src })
      } else if (src.length <= 600000) {
        const numSegs = Math.min(12, Math.max(2, Math.floor(src.length / 600)))
        let cursor = 0
        for (let s = 0; s < numSegs && cursor < src.length; s++) {
          let end = s === numSegs - 1 ? src.length : Math.floor(((s + 1) / numSegs) * src.length)
          if (end < src.length) {
            const nl = src.indexOf('\n', end)
            if (nl >= 0 && nl - end < 500) end = nl + 1
          }
          if (end > cursor) {
            chunks.push({ segIdx: Math.min(11, Math.floor((s / numSegs) * 12)), text: src.slice(cursor, end) })
            cursor = end
          }
        }
      } else {
        for (let i = 0; i < 24; i++) {
          let start = Math.max(0, Math.min(src.length - 18000, Math.floor(src.length * (0.02 + (0.96 / 23) * i))))
          const nl = src.indexOf('\n', start)
          if (nl >= 0 && nl - start < 400) start = nl + 1
          chunks.push({ segIdx: Math.min(11, Math.floor((i / 24) * 12)), text: src.slice(start, start + 18000) })
        }
      }
      const VERBS = '冷笑道|微笑道|輕笑道|轻笑道|苦笑道|大笑道|笑道|低聲道|低声道|輕聲道|轻声道|沉聲道|沉声道|淡淡道|嘆道|叹道|問道|问道|說道|说道|喊道|哼道|應道|应道|回道|開口道|开口道|冷冷道|慢悠悠道|急道|怒道|叫道|罵道|骂道|嚷道|嘟囔道|咕噥道|咕哝道|反問道|反问道|追問道|追问道|插嘴道|接話道|接话道|點頭道|点头道|搖頭道|摇头道|皺眉道|皱眉道|挑眉道|嘆氣道|叹气道|開口說|开口说|低聲說|低声说|輕聲說|轻声说|笑著說|笑着说|冷冷說|冷冷说|淡淡說|淡淡说|忙說|忙说|急說|急说|說|说|道|問|问|答|回|喊|嚷|叫|罵|骂|喝|嘆|叹|哼|笑|嘟囔|咕噥|咕哝|反問|反问|追問|追问|插嘴|接話|接话|低聲|低声|輕聲|轻声|沉聲|沉声|開口|开口|提醒|打斷|打断|補了一句|补了一句|接了一句|回了一句|回答|回應|回应|解釋|解释|補充|补充'
      const PVERBS = '冷笑|微笑|輕笑|轻笑|苦笑|笑|低聲|低声|輕聲|轻声|沉聲|沉声|淡淡|冷冷|說|说|道|問|问|答|回|喊|嘆|叹|哼|開口|开口|回答|回應|回应|解釋|解释|補充|补充'
      const NAME_PAT = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,5}?)'
      const preRe = new RegExp(`(?:^|[\\n。！？!?…；;：:，,「」『』“”"\\s])${NAME_PAT}(?:${VERBS})[：:，,]?\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const postRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])[ \\t]*${NAME_PAT}(?:${PVERBS})`, 'g')
      const colRe = new RegExp(`(?:^|\\n)\\s*${NAME_PAT}\\s*[：:]\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const crossNamePat = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,3})'
      const crossCues = '的|也|則|则|卻|却|並|并|立刻|馬上|立即|連忙|连忙|微微|輕輕|轻轻|慢慢|冷冷|淡淡|笑著|笑着|苦笑|點頭|点头|搖頭|摇头|看著|看着|望著|望着|盯著|盯着|轉頭|转头|回頭|回头|低聲|低声|輕聲|轻声|開口|开口|回答|回應|回应|解釋|解释|補充|补充|反問|反问|追問|追问|說|说|問|问|道|笑|嘆|叹|哼|喊|叫|露|皺|皱|抿|對|对|向|朝|把|將|将|聽|听|聞|闻'
      const crossPostRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])\\n+[ \\t]*${crossNamePat}(?:${crossCues})(?![^\\n]*[「“"])`, 'g')
      const crossPreRe = new RegExp(`(?:^|\\n)[ \\t]*${crossNamePat}(?:${crossCues})[^。！？「“"\\n]{0,28}[。：:，,]?\\n+[ \\t]*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
      const stats = new Map()
      const hit = (rawName, quote, segIdx) => {
        const name = isValid(rawName)
        if (!name) return
        if (!stats.has(name)) stats.set(name, { name, dialogueCount: 0, segs: new Set(), samples: [], sampleSegs: new Set() })
        const e = stats.get(name)
        e.dialogueCount += 1
        e.segs.add(segIdx)
        const q = String(quote || '').replace(/\s+/g, ' ').trim().slice(0, 120)
        if (q && e.samples.length < 2 && (e.samples.length === 0 || (!e.sampleSegs.has(segIdx) && e.samples[0] !== q))) {
          e.samples.push(q)
          e.sampleSegs.add(segIdx)
        }
      }
      for (const ch of chunks) {
        let m
        preRe.lastIndex = 0
        while ((m = preRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx)
        postRe.lastIndex = 0
        while ((m = postRe.exec(ch.text)) !== null) hit(m[2], m[1], ch.segIdx)
        colRe.lastIndex = 0
        while ((m = colRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx)
        crossPostRe.lastIndex = 0
        while ((m = crossPostRe.exec(ch.text)) !== null) hit(m[2], m[1], ch.segIdx)
        crossPreRe.lastIndex = 0
        while ((m = crossPreRe.exec(ch.text)) !== null) hit(m[1], m[2], ch.segIdx)
      }
      for (const [nm, ent] of Array.from(stats.entries())) {
        if (!/^[\u4e00-\u9fff]{3,5}$/.test(nm) || !/[也則则卻却]$/.test(nm)) continue
        const base = stats.get(nm.slice(0, -1))
        if (!base) continue
        base.dialogueCount += ent.dialogueCount
        for (const s of ent.segs) base.segs.add(s)
        for (const smp of ent.samples) if (base.samples.length < 2 && !base.samples.includes(smp)) base.samples.push(smp)
        stats.delete(nm)
      }
      const cjkLong = Array.from(stats.values()).filter((e) => /^[\u4e00-\u9fff]{3,5}$/.test(e.name)).sort((a, b) => b.name.length - a.name.length || b.dialogueCount - a.dialogueCount)
      const cjkShort = Array.from(stats.values()).filter((e) => /^[\u4e00-\u9fff]{2}$/.test(e.name))
      for (const sh of cjkShort) {
        const parent = cjkLong.find((lg) => lg.name.includes(sh.name) && lg.dialogueCount >= Math.max(2, sh.dialogueCount * 0.25))
        if (!parent) continue
        parent.dialogueCount += sh.dialogueCount
        for (const s of sh.segs) parent.segs.add(s)
        for (const smp of sh.samples) if (parent.samples.length < 2 && !parent.samples.includes(smp)) parent.samples.push(smp)
        stats.delete(sh.name)
      }
      const prelim = Array.from(stats.values()).sort((a, b) => b.dialogueCount - a.dialogueCount || b.segs.size - a.segs.size).slice(0, 48)
      const isLong = src.length >= 6000
      const ranked = []
      for (const item of prelim) {
        const esc = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const re = /^[A-Za-z]/.test(item.name) ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'g') : new RegExp(esc, 'g')
        let mentionCount = 0
        const spreadSegs = new Set(item.segs)
        for (const ch of chunks) {
          const mm = ch.text.match(re)
          if (mm && mm.length) {
            mentionCount += mm.length
            spreadSegs.add(ch.segIdx)
          }
        }
        const spreadCount = spreadSegs.size
        if (isLong && !(item.dialogueCount >= 2 || (item.dialogueCount >= 1 && mentionCount >= 6 && spreadCount >= 2))) continue
        const score = item.dialogueCount * 3 + Math.min(mentionCount, item.dialogueCount * 5 + 40) + spreadCount * 12
        ranked.push({ name: item.name, dialogueCount: item.dialogueCount, mentionCount, spreadCount, score, samples: item.samples })
      }
      ranked.sort((a, b) => b.score - a.score || b.dialogueCount - a.dialogueCount || b.mentionCount - a.mentionCount)
      const top = ranked.slice(0, 16)
      if (!top.length) return { block: '', count: 0 }
      const lines = ['【全書高頻出場角色排行與代表對白（依全書出場頻率由高到低排序，請優先萃取下列高頻人物）】']
      let len = lines[0].length
      for (let i = 0; i < top.length; i++) {
        const r = top[i]
        const sp = r.samples.length ? `｜例句：${r.samples.join('／')}` : ''
        const line = `${i + 1}. ${r.name}（對話 ${r.dialogueCount} 次｜提及 ${r.mentionCount} 次｜跨 ${r.spreadCount}/12 區段）${sp}`
        if (len + line.length + 1 > 3400 && lines.length > 1) break
        lines.push(line)
        len += line.length + 1
      }
      return { block: lines.length > 1 ? lines.join('\n') : '', count: top.length }
    }

    function extractStyleAnchorsInBrowser(rawText, maxAnchors = 6) {
      const src = String(rawText || '').replace(/\r\n?/g, '\n').trim()
      if (!src) return []
      const limit = Math.max(1, Math.min(8, Number(maxAnchors) || 6))
      const SCENE_TAG = { dialogue: '對白交鋒', action: '動作緊張', tension: '心理張力', daily: '日常過場' }
      const ACT_RE = /撲|扑|踹|撞|閃避|闪避|揮|挥|砸|扣住|抽出|衝|冲|抓起|逼近|翻身|甩開|甩开|刺|劈|截住|壓制|压制|掀翻|搶先|抢先|升空|發動|发动|啟動|启动|釋放|释放|展開|展开|射出|斬|斩|擊|击|擋|挡|格擋|格挡|防禦|防御|反擊|反击|突進|突进|加速|急停|躍起|跃起|翻滾|翻滚|爆裂|轟|轰|震盪|震荡|凍結|冻结|燃燒|燃烧|分解|瞄準|瞄准|扣下|扳機|扳机|拔出|疾馳|疾驰|飛射|飞射|衝擊|冲击|彈開|弹开|劈開|劈开|擊碎|击碎|逼退|切斷|切断|襲來|袭来/g
      const TEN_RE = /冷笑|沉默|對峙|对峙|心頭|心头|不安|壓抑|压抑|暗處|暗处|陰影|阴影|僵住|試探|试探|威脅|威胁|警覺|警觉|凝重|遲疑|迟疑|寒意|屏息|盯著|盯着|思緒|思绪|合理化|動搖|动摇|戒備|戒备|警戒|殺意|杀意|敵意|敌意|緊張|紧张|焦躁|緊繃|紧绷|心悸|窒息|僵硬|凝視|凝视|審視|审视|猜忌|懷疑|怀疑|疑慮|疑虑|隱瞞|隐瞒|破綻|破绽|危機|危机|陷阱|算計|算计|陰謀|阴谋|暗流|沉重|寂靜|寂静|心跳|眉頭緊鎖|眉头紧锁/g
      const CHAP_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外|===|簡介|角色介紹)[^\n]{0,40}$/i
      const isDial = (l) => /^[「『“"‘']/.test(l) || /[」』”"]\s*$/.test(l)
      const classify = (txt) => {
        const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean)
        const dialLines = lines.filter(isDial).length
        const spokenSegments = (txt.match(/[「“"][^」”"\n]{5,}[」”"]|^[『][^』\n]{5,}[』]/gm) || []).length
        const hanzi = (txt.match(/[\u4e00-\u9fff]/g) || []).length
        if ((lines.length && (dialLines / lines.length) >= 0.45) || (spokenSegments >= 2 && hanzi <= 260)) return 'dialogue'
        if (new Set(txt.match(ACT_RE) || []).size >= 2) return 'action'
        if (new Set(txt.match(TEN_RE) || []).size >= 2) return 'tension'
        return 'daily'
      }
      const isBal = (t) => (t.match(/「/g) || []).length === (t.match(/」/g) || []).length
        && (t.match(/『/g) || []).length === (t.match(/』/g) || []).length
        && (t.match(/“/g) || []).length === (t.match(/”/g) || []).length
      const chunks = []
      if (src.length > 120000) {
        for (let i = 0; i < 24; i++) {
          let start = Math.max(0, Math.min(src.length - 18000, Math.floor(src.length * (0.02 + (0.96 / 23) * i))))
          const nl = src.indexOf('\n', start)
          if (nl >= 0 && nl - start < 400) start = nl + 1
          chunks.push({ segIdx: i, text: src.slice(start, start + 18000) })
        }
      } else {
        chunks.push({ segIdx: 0, text: src })
      }
      const collect = (minLen, maxLen) => {
        const out = []
        for (const ch of chunks) {
          const paras = ch.text
            .split(/\n+/)
            .map((p) => p.trim())
            .filter((p) => p && !CHAP_RE.test(p) && !/(?:求月票|求推薦|加更|作者的話)/.test(p) && !/^(?:【客觀語言指紋|---\s*採樣片段|===|角色介紹|簡介)/.test(p))
          for (const p of paras) {
            const len = p.replace(/\s+/g, '').length
            if (len < minLen || len > maxLen || /^[^「『“"]*[」』”"]/.test(p)) continue
            const scene = classify(p)
            const q = (p.match(/[「“"][^」”"\n]{5,}[」”"]/g) || []).length
            const strength = scene === 'action' ? new Set(p.match(ACT_RE) || []).size : (scene === 'tension' ? new Set(p.match(TEN_RE) || []).size : (scene === 'dialogue' ? q : 0))
            out.push({ scene, segIdx: ch.segIdx, text: p, score: strength * 30 - Math.abs(len - 135) })
          }
          for (let i = 0; i < paras.length; i++) {
            const first = paras[i]
            if (!/^[「『“"]/.test(first)) continue
            const buf = [first]
            let len = first.replace(/\s+/g, '').length
            let dCount = 1
            let j = i + 1
            while (j < paras.length && buf.length < 5 && len < 220) {
              const nxt = paras[j]
              const nLen = nxt.replace(/\s+/g, '').length
              if (len + nLen > 240) break
              const isD = isDial(nxt)
              if (!isD && nLen > 75) break
              buf.push(nxt)
              len += nLen
              if (isD) dCount += 1
              j += 1
              if (dCount >= 2 && len >= 85 && len <= 220 && isD && /[」』”"]$/.test(nxt)) break
            }
            if (dCount >= 2 && len >= Math.max(45, minLen) && len <= 240 && /[」』”"。！？…]$/.test(buf[buf.length - 1])) {
              const joined = buf.join('\n')
              if (isBal(joined)) out.push({ scene: 'dialogue', segIdx: ch.segIdx, text: joined, score: 90 + dCount * 25 - Math.abs(len - 140) })
            }
          }
        }
        return out
      }
      let cands = collect(55, 260)
      if (cands.length < 2) cands = collect(35, 280)
      if (!cands.length) return []
      const buckets = { dialogue: [], action: [], tension: [], daily: [] }
      for (const c of cands) (buckets[c.scene] || buckets.daily).push(c)
      for (const k of Object.keys(buckets)) buckets[k].sort((a, b) => b.score - a.score)
      const picked = []
      const seen = new Set()
      const usedSegs = new Set()
      for (const targetScene of ['dialogue', 'action', 'tension', 'daily', 'dialogue', 'tension', 'action', 'daily']) {
        if (picked.length >= limit) break
        const pool = buckets[targetScene] || []
        const chosen = pool.find((x) => !seen.has(x.text) && !usedSegs.has(x.segIdx)) || pool.find((x) => !seen.has(x.text))
        if (!chosen) continue
        seen.add(chosen.text)
        usedSegs.add(chosen.segIdx)
        picked.push(chosen)
      }
      if (picked.length < limit) {
        for (const item of cands.slice().sort((a, b) => b.score - a.score)) {
          if (picked.length >= limit) break
          if (seen.has(item.text)) continue
          seen.add(item.text)
          picked.push(item)
        }
      }
      return picked.map((x) => `[${SCENE_TAG[x.scene] || '日常過場'}] ${x.text}`)
    }

    function sampleNovelInBrowser(rawText, options = {}) {
      const CHAPTER_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)[^\n]{0,40}$/i
      const src = String(rawText || '').replace(/\r\n?/g, '\n').trim()
      if (!src) return { totalChars: 0, statsSummary: '', previewText: '', characterCandidates: '', topCharacterCount: 0 }
      const totalChars = src.replace(/\s+/g, '').length
      let scanText = src
      if (src.length > 120000) {
        const step = Math.floor(src.length / 12)
        const blocks = []
        for (let i = 0; i < 12; i++) {
          const start = Math.min(src.length - 8000, i * step)
          blocks.push(src.slice(Math.max(0, start), Math.max(0, start) + 8000))
        }
        scanText = blocks.join('\n')
      }
      const bodyLines = scanText.split('\n').map((l) => l.trim()).filter(Boolean).filter((l) => !CHAPTER_RE.test(l))
      const dialogueLines = bodyLines.filter((l) => /^[「『“"‘']/.test(l) || /[」』”"]\s*$/.test(l))
      const dialogueRatio = bodyLines.length ? Math.round((dialogueLines.length / bodyLines.length) * 100) : 0
      const sentLens = scanText
        .split(/[。！？!?\n]+/)
        .map((s) => s.replace(/[\s「」『』“”"（）()《》…—，、；：,.]/g, '').length)
        .filter((n) => n >= 2)
      const sentCount = sentLens.length
      const avgSentLen = sentCount
        ? Math.round((sentLens.reduce((a, b) => a + b, 0) / sentCount) * 10) / 10
        : 0
      const shortSentRatio = sentCount
        ? Math.round((sentLens.filter((n) => n <= 15).length / sentCount) * 100)
        : 0
      const longSentRatio = sentCount
        ? Math.round((sentLens.filter((n) => n >= 50).length / sentCount) * 100)
        : 0
      const paraLens = bodyLines.map((l) => l.replace(/\s+/g, '').length).filter((n) => n > 0)
      const avgParaLen = paraLens.length
        ? Math.round(paraLens.reduce((a, b) => a + b, 0) / paraLens.length)
        : 0
      const avgParaSents = bodyLines.length
        ? Math.round((sentCount / bodyLines.length) * 10) / 10
        : 0
      const scanChars = Math.max(1, scanText.replace(/\s+/g, '').length / 1000)
      const dashPer1k = Math.round((((scanText.match(/——|──/g) || []).length) / scanChars) * 10) / 10
      const ellipsisPer1k = Math.round((((scanText.match(/……|\.{3,}/g) || []).length) / scanChars) * 10) / 10
      const parensPer1k = Math.round((((scanText.match(/[（(][^）)\n]{1,40}[）)]/g) || []).length) / scanChars) * 10) / 10
      const wanLabel = totalChars >= 10000 ? `約 ${(totalChars / 10000).toFixed(1)} 萬字` : `${totalChars} 字`
      const statsSummary = `【客觀語言指紋（${wanLabel}）】對話行佔比 ${dialogueRatio}%｜平均句長 ${avgSentLen} 字｜短句(<=15字) ${shortSentRatio}%｜長句(>=50字) ${longSentRatio}%｜段均 ${avgParaSents} 句(${avgParaLen}字)｜破折號 ${dashPer1k}/千字｜省略號 ${ellipsisPer1k}/千字｜括號 ${parensPer1k}/千字`

      const charRank = options?.skipCharacterRanking ? { block: '', count: 0 } : rankFrequentCharactersInBrowser(src)
      const preExtractedAnchors = options?.skipRawAnchors ? [] : extractStyleAnchorsInBrowser(src, 6)
      if (src.length <= 5400) {
        return {
          totalChars,
          statsSummary,
          previewText: `${statsSummary}\n\n${src}`,
          characterCandidates: charRank.block,
          topCharacterCount: charRank.count,
          preExtractedAnchors,
        }
      }
      const sliceCount = 6
      const perSlice = 820
      const anchors = Array.from({ length: sliceCount }, (_, i) => 0.08 + (0.8 / (sliceCount - 1)) * i)
      const excerpts = []
      let prevEnd = 0
      for (let i = 0; i < anchors.length; i++) {
        const pct = Math.round(anchors[i] * 100)
        let cursor = Math.max(prevEnd + 80, Math.floor(src.length * anchors[i]))
        if (cursor >= src.length - 120) break
        const nl = src.indexOf('\n', cursor)
        if (nl >= 0 && nl - cursor < 400) cursor = nl + 1
        const chunkLines = []
        let collected = 0
        while (cursor < src.length && collected < perSlice) {
          const nextNl = src.indexOf('\n', cursor)
          const end = nextNl >= 0 ? nextNl : src.length
          const line = src.slice(cursor, end).trim()
          cursor = end + 1
          if (!line || CHAPTER_RE.test(line)) continue
          if (/(?:求月票|求推薦|加更|作者的話|第.{1,6}章\s+\S+$)/.test(line) && line.length < 36) continue
          chunkLines.push(line)
          collected += line.length + 1
        }
        prevEnd = cursor
        if (chunkLines.length) {
          excerpts.push(`--- 採樣片段 ${excerpts.length + 1}（約 ${pct}% 處）---\n${chunkLines.join('\n')}`)
        }
      }
      const previewText = `${statsSummary}\n\n${excerpts.join('\n\n') || src.slice(0, 5200)}`
      return {
        totalChars,
        statsSummary,
        previewText,
        characterCandidates: charRank.block,
        topCharacterCount: charRank.count,
        preExtractedAnchors,
      }
    }

    const formatBytes = (bytes) => {
      const n = Math.max(0, Number(bytes) || 0)
      if (n < 1024) return `${n} B`
      const unit = n >= 1024 * 1024 ? 1024 * 1024 : 1024
      return `${Number((n / unit).toFixed(2))} ${unit === 1024 ? 'KiB' : 'MiB'}`
    }

    function SettingsOverlay({ ui, gameId, close }) {
      ensureAutoProofStyles()
      const [loading, setLoading] = React.useState(true)
      const [schema, setSchema] = React.useState([])
      const [draft, setDraft] = React.useState({})
      const [activeTab, setActiveTab] = React.useState('core')
      const [openHelpKey, setOpenHelpKey] = React.useState(null)
      const [statusMsg, setStatusMsg] = React.useState('')
      const [saving, setSaving] = React.useState(false)
      const [sampleText, setSampleText] = React.useState('')
      const [uploadedBookMeta, setUploadedBookMeta] = React.useState('')
      const [extracting, setExtracting] = React.useState(false)
      const [hostBgModel, setHostBgModel] = React.useState('')
      const [pluginVersion, setPluginVersion] = React.useState('')
      const [storageInfo, setStorageInfo] = React.useState(null)
      const [modelCatalog, setModelCatalog] = React.useState({ supported: true, loading: false, groups: [], error: '' })
      const [reasoningState, setReasoningState] = React.useState({ key: '', efforts: [], loading: false, error: '' })
      const EXTRACT_PREFS_KEY = 'dsh-autoproof-extract-prefs'
      const DEFAULT_EXTRACT_PREFS = {
        mode: 'style_only',
        extractAnchors: true,
        anchorMode: 'anonymized',
        extractVoices: false,
      }
      const [extractPrefs, setExtractPrefs] = React.useState(() => {
        try {
          const rawSaved = typeof localStorage !== 'undefined' ? localStorage.getItem(EXTRACT_PREFS_KEY) : ''
          if (!rawSaved) return DEFAULT_EXTRACT_PREFS
          const parsed = JSON.parse(rawSaved)
          if (!parsed || typeof parsed !== 'object') return DEFAULT_EXTRACT_PREFS
          return {
            mode: parsed.mode === 'full_novel' ? 'full_novel' : 'style_only',
            extractAnchors: parsed.extractAnchors !== false,
            anchorMode: parsed.anchorMode === 'raw' ? 'raw' : 'anonymized',
            extractVoices: Boolean(parsed.extractVoices),
          }
        } catch {
          return DEFAULT_EXTRACT_PREFS
        }
      })
      const fileInputRef = React.useRef(null)
      const importJsonRef = React.useRef(null)
      const uploadedRawRef = React.useRef('')

      const saveExtractPrefs = (updater) => {
        setExtractPrefs((prev) => {
          const next = typeof updater === 'function' ? updater(prev) : updater
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(EXTRACT_PREFS_KEY, JSON.stringify(next))
            }
          } catch {}
          return next
        })
      }

      const applyExtractMode = (mode) => {
        if (mode === 'full_novel') {
          saveExtractPrefs({ mode: 'full_novel', extractAnchors: true, anchorMode: 'raw', extractVoices: true })
        } else {
          saveExtractPrefs({ mode: 'style_only', extractAnchors: true, anchorMode: 'anonymized', extractVoices: false })
        }
      }

      const runExtractStyle = async (textOverride, meta = {}) => {
        const target = String(textOverride ?? sampleText ?? '').trim()
        if (!target) {
          setStatusMsg('請先上傳小說／參考文本檔案（.txt / .md / .epub），或直接貼上一段範文')
          return
        }
        const prefs = meta.prefsOverride || extractPrefs
        setExtracting(true)
        setStatusMsg(meta.preMsg || '')
        try {
          let charCands = ''
          if (prefs.extractVoices) {
            charCands = meta.characterCandidates || ''
            if (!charCands && uploadedRawRef.current) {
              charCands = rankFrequentCharactersInBrowser(uploadedRawRef.current).block
            }
          }
          let preExtractedAnchors = []
          if (prefs.extractAnchors && prefs.anchorMode === 'raw') {
            preExtractedAnchors = Array.isArray(meta.preExtractedAnchors) && meta.preExtractedAnchors.length
              ? meta.preExtractedAnchors
              : (uploadedRawRef.current ? extractStyleAnchorsInBrowser(uploadedRawRef.current, 6) : [])
          }
          const res = await ui.callHost('dsh-tavern-autoproof/extract-style', {
            gameId: gameId || '',
            sampleText: target,
            bookStatsSummary: meta.statsSummary || '',
            fileName: meta.fileName || '',
            characterCandidates: charCands,
            preExtractedAnchors,
            extractAnchors: prefs.extractAnchors,
            anchorMode: prefs.anchorMode,
            extractVoices: prefs.extractVoices,
          })
          if (res?.ok && res.styleCard) {
            setDraft((prev) => ({
              ...prev,
              styleCardText: res.styleCard,
              styleCardEnabled: true,
              ...(prefs.extractAnchors && res.anchorsText ? { sampleAnchorsText: res.anchorsText, sampleAnchorsEnabled: true } : {}),
              ...(prefs.extractVoices && res.characterVoicesText ? { characterVoices: res.characterVoicesText } : {}),
            }))
            const extras = []
            if (res.anchorsCount) {
              extras.push(`${res.anchorsCount} 段${res.anchorMode === 'anonymized' ? '脫敏' : '輪轉'}寫作範例`)
            }
            if (res.characterVoicesCount) extras.push(`${res.characterVoicesCount} 位高頻角色語言基因`)
            const extraNote = extras.length ? `（同時收錄 ${extras.join('、')}）` : ''
            const keptVoiceNote = (!prefs.extractVoices && String(draft.characterVoices || '').trim())
              ? '（保留既有角色基因未動）'
              : ''
            setStatusMsg(`✓ 已萃取出正面文風卡${extraNote}${keptVoiceNote}，請記得點擊下方「儲存至本角色卡」`)
          } else {
            setStatusMsg(`萃取失敗：${res?.error || '未回傳有效文風卡'}`)
          }
        } catch (err) {
          setStatusMsg(`萃取失敗：${err?.message || String(err)}`)
        } finally {
          setExtracting(false)
        }
      }

      const handleExtractStyle = () => runExtractStyle()

      const handleNovelFileChange = async (e) => {
        const file = e.target.files?.[0]
        if (e.target) e.target.value = ''
        if (!file) return
        const lowerName = (file.name || '').toLowerCase()
        const isEpub = /\.epub$/i.test(lowerName) || file.type === 'application/epub+zip'
        const isPlain = /\.(txt|md|markdown)$/i.test(lowerName) || (file.type && file.type.startsWith('text/'))
        if (!isEpub && !isPlain) {
          setStatusMsg('僅支援小說／文本檔（.txt / .md / .epub）；若為 .pdf 請先轉存為 .txt 或 .epub 再上傳')
          return
        }
        try {
          setExtracting(true)
          setStatusMsg(
            isEpub
              ? `正在解析電子書《${file.name}》章節並進行全書統計與均勻採樣…`
              : `正在讀取《${file.name}》並進行全書統計與均勻採樣…`
          )
          const buf = await file.arrayBuffer()
          let decoded = ''
          let epubMeta = ''
          if (isEpub) {
            const epub = await decodeEpubBuffer(buf)
            decoded = epub.text
            epubMeta = epub.chapterCount ? `｜EPUB ${epub.chapterCount} 章` : ''
          } else {
            decoded = decodeNovelBuffer(buf)
          }
          uploadedRawRef.current = decoded
          const skipVoices = !extractPrefs.extractVoices
          const sampled = sampleNovelInBrowser(decoded, { skipCharacterRanking: skipVoices })
          if (sampled.totalChars < 60) {
            setExtracting(false)
            setStatusMsg('檔案內容過短或無法解碼（請確認為有效 .txt / .md / .epub 檔，且非掃描圖檔或 DRM 加密書）')
            return
          }
          setSampleText(sampled.previewText)
          setUploadedBookMeta(`${file.name}${epubMeta}｜${sampled.statsSummary.replace(/^【客觀語言指紋（|）】/g, (m) => (m === '）】' ? '：' : ''))}${sampled.topCharacterCount ? `｜偵測高頻角色 ${sampled.topCharacterCount} 位` : ''}`)
          const modeLabel = extractPrefs.extractVoices
            ? '全書統計與高頻角色排行'
            : (extractPrefs.extractAnchors && extractPrefs.anchorMode === 'anonymized' ? '純文風與脫敏範例採樣' : '純文風節奏採樣')
          await runExtractStyle(sampled.previewText, {
            fileName: file.name,
            statsSummary: sampled.statsSummary,
            characterCandidates: sampled.characterCandidates || '',
            preExtractedAnchors: sampled.preExtractedAnchors || [],
            preMsg: `已讀取《${file.name}》完成${modeLabel}，正在調用後台模型萃取…`,
          })
        } catch (err) {
          setExtracting(false)
          setStatusMsg(`讀取檔案失敗：${err?.message || String(err)}`)
        }
      }

      const refreshModelCatalog = async () => {
        setModelCatalog((prev) => ({ ...prev, loading: true, error: '' }))
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/list-models', {})
          setModelCatalog({
            supported: res?.supported !== false,
            loading: false,
            groups: Array.isArray(res?.groups) ? res.groups : [],
            error: res?.error || '',
          })
        } catch (e) {
          setModelCatalog((prev) => ({ ...prev, loading: false, error: String(e?.message || e).slice(0, 100) }))
        }
      }

      React.useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const [res, modelRes] = await Promise.all([
              ui.callHost('dsh-tavern-autoproof/get-settings', { gameId }),
              ui.callHost('dsh-tavern-autoproof/list-models', {}).catch(() => null),
            ])
            if (!alive) return
            setSchema(Array.isArray(res?.schema) ? res.schema : [])
            setDraft(res?.settings && typeof res.settings === 'object' ? res.settings : {})
            setHostBgModel(res?.hostBgModel || '')
            setPluginVersion(res?.pluginVersion || '')
            setStorageInfo(res?.storage || null)
            if (modelRes) {
              setModelCatalog({
                supported: modelRes?.supported !== false,
                loading: false,
                groups: Array.isArray(modelRes?.groups) ? modelRes.groups : [],
                error: modelRes?.error || '',
              })
            }
          } catch (e) {
            if (alive) setStatusMsg('讀取設定失敗：' + String(e?.message || e).slice(0, 120))
          } finally {
            if (alive) setLoading(false)
          }
        })()
        return () => { alive = false }
      }, [])

      const selectedModelKey = (draft.customModelProvider && draft.customModelId)
        ? JSON.stringify({ provider: draft.customModelProvider, model: draft.customModelId })
        : ''

      React.useEffect(() => {
        if (!selectedModelKey) {
          setReasoningState({ key: '', efforts: [], loading: false, error: '' })
          return
        }
        let alive = true
        setReasoningState({ key: selectedModelKey, efforts: [], loading: true, error: '' })
        ;(async () => {
          try {
            const sel = JSON.parse(selectedModelKey)
            const res = await ui.callHost('dsh-tavern-autoproof/model-reasoning', sel)
            if (!alive) return
            setReasoningState({
              key: selectedModelKey,
              efforts: Array.isArray(res?.efforts) ? res.efforts : [],
              loading: false,
              error: res?.error || '',
            })
          } catch (e) {
            if (alive) {
              setReasoningState({
                key: selectedModelKey,
                efforts: [],
                loading: false,
                error: String(e?.message || e).slice(0, 100),
              })
            }
          }
        })()
        return () => { alive = false }
      }, [selectedModelKey])

      const updateField = (key, value) => {
        setDraft((prev) => ({ ...prev, [key]: value }))
        setStatusMsg('')
      }

      const handleSave = async (scope) => {
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/save-settings', {
            gameId,
            settings: draft,
            scope,
          })
          if (res?.ok === false) {
            setStatusMsg('儲存失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          if (res?.settings) setDraft(res.settings)
          if (res?.storage) setStorageInfo(res.storage)
          setStatusMsg(
            scope === 'global'
              ? '✓ 已設為全域預設（引擎參數全域共用；文風卡／範例／角色基因保留於本卡）'
              : `✓ 已儲存至本角色卡${res?.savedCardName ? `（${res.savedCardName}）` : ''}`
          )
        } catch (e) {
          setStatusMsg('儲存失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const handleReset = async () => {
        setSaving(true)
        setStatusMsg('')
        try {
          const res = await ui.callHost('dsh-tavern-autoproof/reset-settings', { gameId, scope: 'game' })
          if (res?.ok === false) {
            setStatusMsg('重設失敗：' + String(res.error || '寫入插件資料失敗'))
            return
          }
          if (res?.settings) setDraft(res.settings)
          if (res?.storage) setStorageInfo(res.storage)
          setStatusMsg('✓ 已恢復為預設設定')
        } catch (e) {
          setStatusMsg('重設失敗：' + String(e?.message || e).slice(0, 120))
        } finally {
          setSaving(false)
        }
      }

      const applyPreset = (preset) => {
        if (!preset || !preset.values) return
        setDraft((prev) => ({ ...prev, ...preset.values }))
        setStatusMsg(`✓ 已套用「${preset.label}」預設（保留既有文風卡／白名單／專用模型），請點擊下方「儲存」生效`)
      }

      const handleExportSettings = () => {
        try {
          const payload = {
            format: 'dsh-tavern-autoproof-settings',
            version: pluginVersion || '1.47.2',
            exportedAt: new Date().toISOString(),
            settings: draft,
          }
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `autoproof-settings-${gameId || 'global'}.json`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          setStatusMsg('✓ 已匯出設定 JSON 備份檔')
        } catch (err) {
          setStatusMsg('匯出失敗：' + String(err?.message || err).slice(0, 100))
        }
      }

      const handleImportSettingsChange = async (e) => {
        const file = e.target.files?.[0]
        if (e.target) e.target.value = ''
        if (!file) return
        try {
          const text = await file.text()
          const parsed = JSON.parse(text)
          const src = (parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object')
            ? parsed.settings
            : parsed
          if (!src || typeof src !== 'object' || Array.isArray(src)) {
            setStatusMsg('匯入失敗：JSON 結構不正確')
            return
          }
          const allowedKeys = new Set(schema.map((f) => f.key))
          const picked = {}
          let count = 0
          for (const [k, v] of Object.entries(src)) {
            if (allowedKeys.size === 0 || allowedKeys.has(k)) {
              picked[k] = v
              count += 1
            }
          }
          if (!count) {
            setStatusMsg('匯入失敗：未在檔案中找到任何有效設定欄位')
            return
          }
          setDraft((prev) => ({ ...prev, ...picked }))
          setStatusMsg(`✓ 已匯入 ${count} 項設定至草稿，請點擊下方「儲存」生效`)
        } catch (err) {
          setStatusMsg('匯入失敗：' + String(err?.message || err).slice(0, 120))
        }
      }

      const tabFields = schema.filter((f) => !f.hidden && (f.group || 'core') === activeTab)
      const primaryFields = tabFields.filter((f) => !ADVANCED_FIELD_KEYS.has(f.key))
      const advancedFields = tabFields.filter((f) => ADVANCED_FIELD_KEYS.has(f.key))

      const renderControl = (field) => {
        const val = draft[field.key] ?? field.default
        if (field.type === 'boolean') {
          const on = Boolean(val)
          return h(
            'button',
            {
              type: 'button',
              role: 'switch',
              'aria-checked': on,
              'aria-label': field.label,
              'data-on': on ? 'true' : 'false',
              className: 'ap-switch',
              onClick: () => updateField(field.key, !on),
              title: on ? '已開啟（點擊關閉）' : '已關閉（點擊開啟）',
            },
            h('span', { className: 'ap-switch-thumb' })
          )
        }
        if (field.type === 'number') {
          return h('input', {
            type: 'number',
            className: 'ap-input',
            min: field.min,
            max: field.max,
            step: field.step || 1,
            value: Number(val ?? field.default ?? 8),
            onChange: (e) => updateField(field.key, Number(e.target.value)),
            style: {
              width: '76px',
              padding: '5px 8px',
              textAlign: 'right',
            },
          })
        }
        if (field.type === 'select') {
          const opts = field.options || []
          return h(
            'select',
            {
              className: 'ap-select',
              value: String(val ?? field.default ?? ''),
              onChange: (e) => updateField(field.key, e.target.value),
              style: {
                width: '100%',
                maxWidth: '260px',
                minWidth: '150px',
                padding: '6px 8px',
                cursor: 'pointer',
              },
            },
            ...opts.map((o) => h('option', { key: o.value, value: o.value }, o.label))
          )
        }
        if (field.type === 'textarea') {
          return h('textarea', {
            className: 'ap-textarea',
            value: String(val ?? ''),
            rows: field.rows || 3,
            placeholder: field.placeholder || '',
            onChange: (e) => updateField(field.key, e.target.value),
            style: {
              width: '100%',
              minHeight: '78px',
              marginTop: '8px',
              padding: '7px 9px',
              lineHeight: 1.5,
              resize: 'vertical',
            },
          })
        }
        return null
      }

      const renderFieldRow = (field) => {
        const badge = TIER_BADGE[field.tier] || TIER_BADGE.local
        const helpOpen = openHelpKey === field.key
        const isTextarea = field.type === 'textarea'
        return h(
          'div',
          {
            key: field.key,
            className: 'ap-field',
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', flex: '1 1 200px', minWidth: 0 } },
              h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--ap-ink)' } }, field.label),
              h(
                'button',
                {
                  type: 'button',
                  title: field.help || '',
                  onClick: () => setOpenHelpKey(helpOpen ? null : field.key),
                  style: {
                    width: '18px',
                    height: '18px',
                    borderRadius: '999px',
                    border: helpOpen ? '1px solid var(--ap-accent)' : '1px solid var(--ap-border)',
                    background: helpOpen ? 'var(--ap-accent-soft)' : 'transparent',
                    color: helpOpen ? 'var(--ap-accent)' : 'var(--ap-muted)',
                    fontSize: '11px',
                    fontWeight: 700,
                    lineHeight: '16px',
                    padding: 0,
                    cursor: 'pointer',
                    flexShrink: 0,
                  },
                },
                '?'
              ),
              h(
                'span',
                {
                  style: {
                    fontSize: '10px',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    background: badge.bg,
                    color: badge.color,
                    border: badge.border,
                    whiteSpace: 'nowrap',
                  },
                },
                badge.text
              )
            ),
            isTextarea ? null : renderControl(field)
          ),
          isTextarea ? renderControl(field) : null,
          helpOpen && field.help
            ? h('div', { className: 'ap-help-box' }, field.help)
            : null
        )
      }

      return h(
        'div',
        {
          className: 'ap-modal',
          style: {
            width: 'min(640px, calc(100vw - 24px))',
            maxWidth: '100%',
            margin: '16px auto',
            padding: '16px',
          },
        },
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid var(--ap-border)' } },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
            renderBrandLogo(36),
            h(
              'div',
              { style: { minWidth: 0 } },
              h('h3', { className: 'ap-title' }, `澄文 · AutoProof${pluginVersion ? ` v${pluginVersion}` : ''} 設定`),
              h('div', { className: 'ap-sub' }, '點擊各項目 ? 查看細節 · 配色自動跟隨酒館皮膚')
            )
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: close,
              className: 'ap-btn',
              style: {
                padding: '5px 10px',
                border: '1px solid var(--ap-border)',
                background: 'transparent',
                color: 'var(--ap-muted)',
                flexShrink: 0,
              },
            },
            '✕'
          )
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'wrap',
              marginBottom: '8px',
            },
          },
          h('span', { style: { fontSize: '11px', color: 'var(--ap-muted)', fontWeight: 600 } }, '一鍵預設：'),
          ...SETTINGS_PRESETS.map((p) =>
            h(
              'button',
              {
                key: p.id,
                type: 'button',
                disabled: saving,
                title: p.desc,
                onClick: () => applyPreset(p),
                className: 'ap-btn',
                style: {
                  padding: '3px 9px',
                  fontSize: '11px',
                  border: '1px solid var(--ap-border)',
                  background: 'var(--ap-panel)',
                  color: 'var(--ap-ink)',
                },
              },
              p.label
            )
          )
        ),
        h(
          'div',
          { className: 'ap-tab-bar' },
          ...GROUP_TABS.map((t) =>
            h(
              'button',
              {
                key: t.id,
                type: 'button',
                onClick: () => setActiveTab(t.id),
                className: 'ap-tab',
                style: {
                  background: activeTab === t.id ? 'var(--ap-accent)' : 'transparent',
                  color: activeTab === t.id ? 'var(--ap-accent-ink)' : 'var(--ap-muted)',
                },
              },
              t.label
            )
          )
        ),
        h(
          'div',
          { className: 'ap-scroll', style: { overflowY: 'auto', maxHeight: '58vh', paddingRight: '2px' } },
          loading
            ? h('div', { style: { padding: '24px', textAlign: 'center', color: 'var(--ap-muted)', fontSize: '13px' } }, '載入設定中…')
            : h(
                React.Fragment,
                null,
                activeTab === 'style'
                  ? h(
                      'div',
                      {
                        style: {
                          padding: '12px',
                          borderRadius: 'var(--ap-radius-md)',
                          background: 'linear-gradient(135deg, var(--ap-accent-soft), var(--ap-panel))',
                          border: '1px solid var(--ap-accent-border)',
                          marginBottom: '10px',
                        },
                      },
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' } },
                        h('span', { style: { fontSize: '13px', fontWeight: 700, color: 'var(--ap-accent)' } }, '一鍵從範文／小說萃取文風（原創卡／同人卡皆適用）'),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                          h('input', {
                            ref: fileInputRef,
                            type: 'file',
                            accept: '.txt,.md,.epub,text/plain,text/markdown,application/epub+zip',
                            onChange: handleNovelFileChange,
                            style: { display: 'none' },
                          }),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: () => fileInputRef.current?.click(),
                              className: 'ap-btn',
                              style: {
                                border: '1px solid var(--ap-good-border)',
                                background: 'var(--ap-good-soft)',
                                color: 'var(--ap-good)',
                              },
                            },
                            '上傳文本 (.txt/.md/.epub)'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: extracting,
                              onClick: handleExtractStyle,
                              className: 'ap-btn ap-btn-primary',
                              style: {
                                border: '1px solid var(--ap-accent)',
                                background: 'var(--ap-accent)',
                                color: 'var(--ap-accent-ink)',
                              },
                            },
                            extracting
                              ? '萃取中…'
                              : (extractPrefs.extractVoices
                                ? '✦ 一鍵萃取文風與基因'
                                : (extractPrefs.extractAnchors
                                  ? (extractPrefs.anchorMode === 'anonymized' ? '✦ 萃取純文風＋脫敏範例' : '✦ 萃取純文風＋範例')
                                  : '✦ 僅萃取正面文風'))
                          )
                        )
                      ),
                      h(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '8px',
                            padding: '7px 9px',
                            borderRadius: 'var(--ap-radius-sm)',
                            background: 'var(--ap-panel-soft)',
                            border: '1px solid var(--ap-border)',
                          },
                        },
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                          [
                            { id: 'style_only', label: '🎨 僅借文風（原創／通用）' },
                            { id: 'full_novel', label: '📚 完整萃取（同人／小說）' },
                          ].map((mOpt) => {
                            const active = extractPrefs.mode === mOpt.id
                            return h(
                              'button',
                              {
                                key: mOpt.id,
                                type: 'button',
                                disabled: extracting,
                                onClick: () => applyExtractMode(mOpt.id),
                                className: 'ap-btn',
                                style: {
                                  padding: '3px 9px',
                                  fontSize: '11px',
                                  border: `1px solid ${active ? 'var(--ap-accent)' : 'var(--ap-border)'}`,
                                  background: active ? 'var(--ap-accent)' : 'transparent',
                                  color: active ? 'var(--ap-accent-ink)' : 'var(--ap-ink)',
                                },
                              },
                              mOpt.label
                            )
                          })
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', fontSize: '11px', color: 'var(--ap-ink)' } },
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', opacity: 0.78 } },
                            h('input', { type: 'checkbox', checked: true, disabled: true }),
                            '正面文風卡'
                          ),
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              disabled: extracting,
                              checked: Boolean(extractPrefs.extractAnchors),
                              onChange: (e) => {
                                const checked = Boolean(e.target.checked)
                                saveExtractPrefs((prev) => ({
                                  ...prev,
                                  extractAnchors: checked,
                                  mode: prev.extractVoices ? 'full_novel' : 'style_only',
                                }))
                              },
                            }),
                            '寫作範例輪轉'
                          ),
                          extractPrefs.extractAnchors
                            ? h(
                                'select',
                                {
                                  'aria-label': '寫作範例類型',
                                  className: 'ap-select',
                                  disabled: extracting,
                                  value: extractPrefs.anchorMode,
                                  onChange: (e) => {
                                    const nextMode = e.target.value === 'raw' ? 'raw' : 'anonymized'
                                    saveExtractPrefs((prev) => ({ ...prev, anchorMode: nextMode }))
                                  },
                                  style: { padding: '2px 6px', fontSize: '11px', cursor: 'pointer' },
                                },
                                h('option', { value: 'anonymized' }, '脫敏範例（防串戲）'),
                                h('option', { value: 'raw' }, '原文摘錄（同人）')
                              )
                            : null,
                          h(
                            'label',
                            { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
                            h('input', {
                              type: 'checkbox',
                              disabled: extracting,
                              checked: Boolean(extractPrefs.extractVoices),
                              onChange: (e) => {
                                const checked = Boolean(e.target.checked)
                                saveExtractPrefs((prev) => ({
                                  ...prev,
                                  extractVoices: checked,
                                  mode: checked ? 'full_novel' : 'style_only',
                                }))
                              },
                            }),
                            '多角色語言基因'
                          )
                        )
                      ),
                      h(
                        'div',
                        {
                          style: {
                            fontSize: '11px',
                            color: 'var(--ap-muted)',
                            background: 'var(--ap-panel-soft)',
                            border: '1px solid var(--ap-border)',
                            borderRadius: 'var(--ap-radius-sm)',
                            padding: '7px 9px',
                            marginBottom: '8px',
                            lineHeight: 1.5,
                          },
                        },
                        '📌 適用說明：原創／非同人卡可用預設「僅借文風」，只抽出純筆法節奏與去人名／設定的「脫敏範例」，不會覆寫你手動填寫的角色語言基因；同人／小說卡切到「完整萃取」即可同步抽取出場高頻角色基因與原作摘錄。'
                      ),
                      uploadedBookMeta
                        ? h(
                            'div',
                            {
                              style: {
                                fontSize: '11px',
                                color: 'var(--ap-accent)',
                                marginBottom: '6px',
                                lineHeight: 1.45,
                                wordBreak: 'break-word',
                              },
                            },
                            `已載入：${uploadedBookMeta}`
                          )
                        : null,
                      h('textarea', {
                        className: 'ap-textarea',
                        value: sampleText,
                        rows: 4,
                        placeholder: '可點「上傳文本 (.txt/.md/.epub)」自動統計節奏並採樣（支援 UTF-8／GBK／Big5 與無 DRM 電子書），或直接貼上一段範文後按上方萃取按鈕…',
                        onChange: (e) => setSampleText(e.target.value),
                        style: {
                          width: '100%',
                          minHeight: '86px',
                          padding: '7px 9px',
                          lineHeight: 1.5,
                          resize: 'vertical',
                        },
                      })
                    )
                  : null,
                activeTab === 'core'
                  ? (() => {
                      const flatCatalogKeys = new Set()
                      for (const g of modelCatalog.groups) {
                        for (const m of (g.models || [])) {
                          flatCatalogKeys.add(JSON.stringify({ provider: g.provider, model: m.id }))
                        }
                      }
                      const selectedInCatalog = !selectedModelKey || flatCatalogKeys.has(selectedModelKey)
                      const catalogModel = selectedModelKey
                        ? modelCatalog.groups
                            .find((g) => g.provider === draft.customModelProvider)
                            ?.models?.find((m) => m.id === draft.customModelId)
                        : null
                      const efforts = (reasoningState.key === selectedModelKey && reasoningState.efforts.length > 0)
                        ? reasoningState.efforts
                        : (catalogModel?.efforts || [])
                      const savedEffort = String(draft.customModelReasoningEffort || '')
                      const savedEffortInList = !savedEffort || efforts.some((ef) => ef.id === savedEffort)
                      const tier2Inactive = draft.nsfwRouting === 'local_only' || draft.tier2 === false

                      return h(
                        'div',
                        {
                          style: {
                            padding: '10px 12px',
                            borderRadius: 'var(--ap-radius-md)',
                            background: 'var(--ap-panel)',
                            border: '1px solid var(--ap-border)',
                            marginBottom: '8px',
                            opacity: tier2Inactive ? 0.72 : 1,
                            transition: 'opacity 150ms ease',
                          },
                        },
                        h(
                          'div',
                          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' } },
                          h(
                            'div',
                            { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                            h('span', { style: { fontSize: '13px', fontWeight: 600, color: 'var(--ap-ink)' } }, '專用校對模型與推理強度（可選）'),
                            tier2Inactive
                              ? h('span', { className: 'ap-pill', style: { color: 'var(--ap-warn)', background: 'var(--ap-warn-soft)', borderColor: 'var(--ap-warn-border)' } }, '僅供文風萃取（自動校對不調用雲端）')
                              : h('span', { className: 'ap-pill', style: { color: 'var(--ap-accent)', background: 'var(--ap-accent-soft)', borderColor: 'var(--ap-accent-border)' } }, '🔵 線上校對／萃取')
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              disabled: saving || modelCatalog.loading || !modelCatalog.supported,
                              onClick: refreshModelCatalog,
                              className: 'ap-btn',
                              style: {
                                padding: '3px 9px',
                                fontSize: '11px',
                                border: '1px solid var(--ap-border)',
                                background: 'transparent',
                                color: 'var(--ap-muted)',
                              },
                            },
                            modelCatalog.loading ? '讀取中…' : '重新整理模型'
                          )
                        ),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
                          h(
                            'select',
                            {
                              'aria-label': '專用校對模型',
                              className: 'ap-select',
                              disabled: saving || (!modelCatalog.supported && !selectedModelKey),
                              value: selectedModelKey,
                              onChange: (e) => {
                                const val = e.target.value
                                if (!val) {
                                  setDraft((prev) => ({
                                    ...prev,
                                    customModelProvider: '',
                                    customModelId: '',
                                    customModelReasoningEffort: '',
                                  }))
                                } else {
                                  const parsed = JSON.parse(val)
                                  setDraft((prev) => ({
                                    ...prev,
                                    customModelProvider: parsed.provider,
                                    customModelId: parsed.model,
                                    customModelReasoningEffort: '',
                                  }))
                                }
                                setStatusMsg('')
                              },
                              style: { flex: '2 1 220px', minWidth: '170px', padding: '6px 8px', cursor: 'pointer' },
                            },
                            h('option', { value: '' }, `跟隨酒館後台模型${hostBgModel ? `（目前：${hostBgModel}）` : ''}`),
                            !selectedInCatalog
                              ? h('option', { value: selectedModelKey }, `${draft.customModelProvider}/${draft.customModelId}（目前清單未列出）`)
                              : null,
                            ...modelCatalog.groups
                              .filter((g) => (g.models || []).length > 0)
                              .map((g) =>
                                h(
                                  'optgroup',
                                  { key: g.provider, label: g.providerName || g.provider },
                                  ...(g.models || []).map((m) => {
                                    const val = JSON.stringify({ provider: g.provider, model: m.id })
                                    return h('option', { key: val, value: val }, m.name || m.id)
                                  })
                                )
                              )
                          ),
                          h(
                            'select',
                            {
                              'aria-label': '專用校對模型推理強度',
                              className: 'ap-select',
                              disabled: saving || !selectedModelKey || (reasoningState.loading && !efforts.length && !savedEffort),
                              value: savedEffort,
                              onChange: (e) => updateField('customModelReasoningEffort', e.target.value),
                              style: { flex: '1 1 130px', minWidth: '120px', padding: '6px 8px', cursor: 'pointer' },
                            },
                            h('option', { value: '' }, reasoningState.loading ? '讀取推理等級…' : '推理：模型預設'),
                            !savedEffortInList
                              ? h('option', { value: savedEffort }, `${savedEffort}（未在清單中找到）`)
                              : null,
                            ...efforts.map((ef) => h('option', { key: ef.id, value: ef.id }, `推理：${ef.name || ef.id}`))
                          )
                        ),
                        h(
                          'div',
                          { style: { fontSize: '11px', color: 'var(--ap-muted)', marginTop: '6px', lineHeight: 1.45 } },
                          modelCatalog.error
                            ? `模型列表讀取失敗：${modelCatalog.error}`
                            : (!modelCatalog.supported
                              ? '目前宿主介面不支援動態列出模型，將沿用酒館設定的後台模型。'
                              : (tier2Inactive
                                ? '目前設定為「全篇純本地」或已關閉 Tier 2：每輪自動校對 0 Token 不呼叫雲端模型，僅在「文風萃取」時使用此設定。'
                                : '可為 Tier 2 局部改寫與文風萃取單獨指定無審查或關閉思考鏈的模型，不影響酒館其他功能。'))
                        )
                      )
                    })()
                  : null,
                ...primaryFields.map(renderFieldRow),
                advancedFields.length > 0
                  ? h(
                      'details',
                      {
                        style: {
                          marginTop: '6px',
                          borderRadius: 'var(--ap-radius-md)',
                          border: '1px solid var(--ap-border)',
                          background: 'var(--ap-panel-soft)',
                          padding: '6px 10px',
                        },
                      },
                      h(
                        'summary',
                        { style: { cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--ap-muted)', padding: '2px 0' } },
                        `⚙️ 進階調參與觀察門檻（${advancedFields.length} 項，預設已最佳化）`
                      ),
                      h('div', { style: { marginTop: '8px' } }, ...advancedFields.map(renderFieldRow))
                    )
                  : null
              )
        ),
        h(
          'div',
          {
            style: {
              marginTop: '8px',
              fontSize: '11px',
              color: storageInfo && storageInfo.ratio >= 0.9
                ? 'var(--ap-bad)'
                : (storageInfo && storageInfo.ratio >= 0.75 ? 'var(--ap-warn)' : 'var(--ap-muted)'),
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            },
          },
          storageInfo
            ? h('span', null, `💾 儲存：${formatBytes(storageInfo.usedBytes)} / ${formatBytes(storageInfo.maxBytes)}（${Math.round((storageInfo.ratio || 0) * 100)}%）· 已存 ${storageInfo.savedCardCount || 0} 張卡文風`)
            : h('span', null, ''),
          h(
            'div',
            { style: { display: 'flex', gap: '6px', alignItems: 'center' } },
            h('input', {
              ref: importJsonRef,
              type: 'file',
              accept: '.json,application/json',
              onChange: handleImportSettingsChange,
              style: { display: 'none' },
            }),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: handleExportSettings,
                className: 'ap-btn',
                style: { padding: '2px 8px', fontSize: '11px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
              },
              '匯出 JSON'
            ),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => importJsonRef.current?.click(),
                className: 'ap-btn',
                style: { padding: '2px 8px', fontSize: '11px', border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-muted)' },
              },
              '匯入 JSON'
            )
          )
        ),
        statusMsg
          ? h(
              'div',
              {
                style: {
                  marginTop: '8px',
                  padding: '7px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: statusMsg.startsWith('✓')
                    ? 'var(--ap-good-soft)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? 'var(--ap-accent-soft)'
                      : 'var(--ap-bad-soft)',
                  border: statusMsg.startsWith('✓')
                    ? '1px solid var(--ap-good-border)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? '1px solid var(--ap-accent-border)'
                      : '1px solid var(--ap-bad-border)',
                  color: statusMsg.startsWith('✓')
                    ? 'var(--ap-good)'
                    : /^(?:正在|已讀取)/.test(statusMsg)
                      ? 'var(--ap-accent)'
                      : 'var(--ap-bad)',
                  fontSize: '12px',
                },
              },
              statusMsg
            )
          : null,
        h(
          'div',
          { style: { display: 'flex', gap: '8px', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--ap-border)', flexWrap: 'wrap' } },
          h(
            'button',
            {
              type: 'button',
              disabled: saving,
              onClick: handleReset,
              className: 'ap-btn',
              style: {
                border: '1px solid var(--ap-border)',
                background: 'transparent',
                color: 'var(--ap-muted)',
              },
            },
            '恢復預設'
          ),
          h(
            'div',
            { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' } },
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => handleSave('global'),
                className: 'ap-btn',
                style: {
                  border: '1px solid var(--ap-accent-border)',
                  background: 'var(--ap-accent-soft)',
                  color: 'var(--ap-accent)',
                },
              },
              '設為全域預設'
            ),
            h(
              'button',
              {
                type: 'button',
                disabled: saving,
                onClick: () => handleSave('game'),
                className: 'ap-btn ap-btn-primary',
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              '儲存至本角色卡'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'ap-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
        )
      )
    }

    // v1.21：點「重新校對」立刻出這個窗口——先顯示連續旋轉進度，跑完原地換成報告，失敗也顯示原因
    function ProofRunner({ ui, gameId, turn, close }) {
      ensureAutoProofStyles()
      const [report, setReport] = React.useState(null)
      const [error, setError] = React.useState('')
      const [elapsed, setElapsed] = React.useState(0)
      React.useEffect(() => {
        let alive = true
        const timer = setInterval(() => { if (alive) setElapsed(v => v + 1) }, 1000)
        ;(async () => {
          try {
            const r = await ui.callHost('dsh-tavern-autoproof/proof', { gameId, turn })
            if (alive) setReport(r || { turn, metrics: {}, violations: [], edited: false })
          } catch (e) {
            if (alive) setError(String((e && e.message) || e).slice(0, 220))
          }
        })()
        return () => { alive = false; clearInterval(timer) }
      }, [])
      if (error) {
        return h(
          'div',
          { className: 'ap-modal', style: { width: 'min(420px, calc(100vw - 24px))', margin: '10vh auto', padding: '18px' } },
          h('div', { style: { color: 'var(--ap-bad)', fontWeight: 600, fontSize: '13px', marginBottom: '12px', lineHeight: 1.55 } }, '校對失敗：' + error),
          h('button', { type: 'button', onClick: close, className: 'ap-btn', style: { border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-ink)' } }, '關閉')
        )
      }
      if (report) return renderReportOverlay(ui, gameId, turn, report, close)

      const gradId = 'ap-spin-grad'
      return h(
        'div',
        {
          className: 'ap-modal',
          style: {
            width: 'min(440px, calc(100vw - 24px))',
            margin: '8vh auto',
            padding: '22px 20px',
            textAlign: 'center',
          },
        },
        h(
          'div',
          { style: { position: 'relative', width: '76px', height: '76px', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
          h(
            'svg',
            { className: 'ap-spinner-ring', width: 76, height: 76, viewBox: '0 0 76 76', style: { position: 'absolute', inset: 0 } },
            h(
              'defs',
              null,
              h(
                'linearGradient',
                { id: gradId, x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
                h('stop', { offset: '0%', stopColor: 'var(--ap-accent)', stopOpacity: 1 }),
                h('stop', { offset: '70%', stopColor: 'var(--ap-accent)', stopOpacity: 0.45 }),
                h('stop', { offset: '100%', stopColor: 'var(--ap-accent)', stopOpacity: 0.06 })
              )
            ),
            h('circle', {
              cx: 38,
              cy: 38,
              r: 31,
              fill: 'none',
              stroke: 'var(--ap-border)',
              strokeWidth: 4.5,
            }),
            h('circle', {
              cx: 38,
              cy: 38,
              r: 31,
              fill: 'none',
              stroke: `url(#${gradId})`,
              strokeWidth: 4.5,
              strokeDasharray: '146 50',
              strokeLinecap: 'round',
            })
          ),
          renderBrandLogo(38)
        ),
        h('div', { className: 'ap-title', style: { fontSize: '15px' } }, `澄文 · AutoProof 校對中（第 ${turn} 輪）`),
        h('div', { className: 'ap-sub', style: { fontSize: '12px', marginTop: '6px', lineHeight: 1.6 } }, `已執行 ${elapsed} 秒 · 採用 5 段批次精編與低訊號過濾`),
        h(
          'div',
          {
            style: {
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: 'var(--ap-radius-md)',
              background: 'var(--ap-panel)',
              border: '1px solid var(--ap-border)',
              fontSize: '11px',
              color: 'var(--ap-muted)',
              lineHeight: 1.55,
              textAlign: 'left',
            },
          },
          '處理流程：Tier 1 本地 0-Token 淨化與濃度掃描 → 低訊號段落跳過 → Tier 2 批次精修寫回。含模型改寫時約需 15 秒～2 分鐘，可先關掉視窗，跑完後點訊息下方「校對」查看結果。'
        ),
        h(
          'div',
          { style: { marginTop: '14px', display: 'flex', justifyContent: 'center' } },
          h('button', { type: 'button', onClick: close, className: 'ap-btn', style: { border: '1px solid var(--ap-border)', background: 'transparent', color: 'var(--ap-ink)', padding: '6px 16px' } }, '背景運行並關閉')
        )
      )
    }

    function openSettingsModal(ui, gameId) {
      if (typeof ui.openOverlay !== 'function') return
      ui.openOverlay({
        gameId,
        dismissible: true,
        render: ({ close }) => h(SettingsOverlay, { ui, gameId, close }),
      })
    }

    const FLAG_LABELS = {
      paired_reversal: '對舉否定揭示',
      omitted_antithesis: '密集對舉句式',
      action_inflation: '動作拆解／頂真',
      soft_dialogue_stage: '對話舞台動作偏高',
      reduplication_cluster: '疊詞量詞群聚',
      soft_suspense_escalation: '懸念加碼模板',
      tidy_ending: '心理頓悟／說教收尾',
      flat_pacing: '句長／段長扁平',
      telling_heavy: '心理直寫偏多',
      dialogue_sandwich: '三明治對話模板',
      verb_triple_parallel: '動詞三連排比',
      info_dump_dialogue: '台詞設定百科科普',
      dialogue_ai_tone: '對白書面／AI 腔',
      telegraph_short_paras: '一句一段碎句過高',
      speech_obj_defect: '言說賓語頂替語病',
      syntax_translationese: '敘事句法翻譯腔殼',
      padding_verb_chain: '雙音節膨脹動詞殼',
      isomorphic_rhythm: '相鄰句節拍同構',
      list_prefix_run: '連續同開頭列表感',
      embodied_overload: '生理反應連發過度',
      cohesion_chain: '段落過度平滑承接',
      iso_rhythm: '句拍同構重複',
      opening_monotony: '連續三輪相同開場',
      ledger_metaphor: '帳本算帳腔隱喻',
      vague_mystique_shell: '神秘空指代／空誇',
      detached_echo: '高冷謎語對偶回聲',
      character_aphorism: '格言式評人對偶',
      chronicle_summary: '史官快進流水帳',
      chronicle_montage: '連段史官快進過場',
      action_chain: '動作分鏡流水',
      comma_chain: '單句逗號分句過密',
      degree_abstract: '抽象程度副詞過密',
      soft_degree: '程度副詞反覆出現',
      exact_count: '刻板精確次數／尺度',
      comparative_virtue: '反覆比較級誇飾',
      stray_english: '中文敘事殘留英文',
      soft_negative_turn: '否定轉折句式反覆',
      soft_silence: '沉默補白反覆出現',
      soft_cliche: '成語套話反覆出現',
      soft_turn_back: '冷峻未回頭收尾反覆',
      webnovel_lexicon: '網文模板詞／弱副詞密度',
    }

    const fmtFlags = (arr = []) => arr.map((k) => FLAG_LABELS[k] || k).join('、')

    function renderReportOverlay(ui, gameId, turn, report, close) {
      return h(ReportOverlay, { ui, gameId, turn, initialReport: report, close })
    }

    function ReportOverlay({ ui, gameId, turn, initialReport, close }) {
      ensureAutoProofStyles()
      const [report, setReport] = React.useState(initialReport)
      const [undoBusy, setUndoBusy] = React.useState(false)
      const [undoError, setUndoError] = React.useState('')

      const item = (label, value, color) =>
        h(
          'div',
          {
            key: label + String(value),
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '12px',
              padding: '6px 0',
              borderBottom: '1px solid var(--ap-border)',
              fontSize: '13px',
            },
          },
          h('span', { style: { color: 'var(--ap-muted)', flexShrink: 0 } }, label),
          h(
            'strong',
            { style: { textAlign: 'right', wordBreak: 'break-word', color: color || 'var(--ap-ink)' } },
            String(value ?? '-')
          )
        )

      const section = (title) =>
        h(
          'div',
          {
            key: `sec-${title}`,
            style: {
              marginTop: '14px',
              marginBottom: '4px',
              paddingBottom: '4px',
              borderBottom: '1px solid var(--ap-accent-border)',
              fontSize: '12px',
              fontWeight: 700,
              fontFamily: 'var(--ap-display-font)',
              color: 'var(--ap-accent)',
              letterSpacing: '0.03em',
            },
          },
          title
        )

      if (!report) {
        return h(
          'div',
          {
            className: 'ap-modal',
            style: {
              width: 'min(520px, calc(100vw - 24px))',
              margin: '8vh auto',
              padding: '20px',
            },
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' } },
            renderBrandLogo(36),
            h('h3', { className: 'ap-title', style: { fontSize: '16px' } }, `澄文 · AutoProof 報告（第 ${turn} 輪）`)
          ),
          h('p', { style: { fontSize: '13px', color: 'var(--ap-muted)', margin: 0 } }, '尚無本輪校對資料，請點擊下方按鈕執行校對。'),
          h(
            'div',
            { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px', flexWrap: 'wrap' } },
            h(
              'button',
              {
                type: 'button',
                onClick: () => {
                  close()
                  openSettingsModal(ui, gameId)
                },
                className: 'ap-btn',
                style: {
                  border: '1px solid var(--ap-accent-border)',
                  background: 'var(--ap-accent-soft)',
                  color: 'var(--ap-accent)',
                },
              },
              '⚙ 設定'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => {
                  close()
                  ui.openOverlay({
                    gameId,
                    dismissible: true,
                    render: ({ close: close2 }) => h(ProofRunner, { ui, gameId, turn, close: close2 }),
                  })
                },
                className: 'ap-btn ap-btn-primary',
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              '立即校對'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'ap-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
        )
      }

      const m = report.metrics || {}
      const f = report.features || null
      const writeStatus = report.writeOk === true
        ? ('是（已寫回正文' + (report.htmlSalvaged ? '，已保護 HTML' : '') + '）')
        : (report.edited ? '否（寫回失敗／僅本地分析）' : '否（原文保留）')

      const nsfwLabel = report.nsfwRouting === 'local_only'
        ? '全篇純本地（0 Token）'
        : report.nsfwRouting === 'send_all'
          ? '全部送交 Tier 2'
          : `智能分流（留守本地 ${report.nsfwBypassedCount || 0} 段）`

      const rows = [
        section('一、基本寫回與正文指標'),
        item('校對模式 / NSFW 分流', `${report.mode === 'conservative' ? '保守' : report.mode === 'aggressive' ? '積極' : '標準'} / ${nsfwLabel}`),
        item('是否已寫回正文', writeStatus, report.reverted ? 'var(--ap-warn)' : report.writeOk ? 'var(--ap-good)' : undefined),
        item('正文字數 / 段落數', `${m.chars ?? 0} 字 / ${m.paragraphs ?? 0} 段`),
        item('對舉句式 / 每500字密度', `${m.antithesisCount ?? 0} 處（${m.antithesisDensityPer500 ?? 0}/500字）`),
        item('動作拆解 / 疊詞350字峰值', `${m.actionEchoCount ?? 0} 處 / ${m.maxRedupIn350 ?? 0} 處`),
        item('對話伴隨動作比例', m.dialogueActionRatio != null ? `${Math.round(m.dialogueActionRatio * 100)}%` : '-'),
      ]

      if (report.nsfwRouting === 'bypass_local' && (report.nsfwBypassedCount || 0) > 0) {
        const localDone = report.nsfwLocalPolishedCount || 0
        rows.splice(
          2,
          0,
          item(
            'NSFW 分流提醒',
            `本輪有 ${report.nsfwBypassedCount} 段含露骨詞已留守本地（未送 Tier 2 模型，僅本地微修 ${localDone} 段）。若希望由模型潤飾露骨段落，請到「校對設定」將 NSFW 分流改為「全部送交 Tier 2」並搭配「工具調用（失敗退回文字）」。`,
            'var(--ap-warn)'
          )
        )
      }

      if (report.quoteConverted > 0) {
        rows.push(item('雙向引號規範化', `已統一 ${report.quoteConverted} 處引號`))
      }

      const fixes = report.charFixes || []
      const totalFixCount = fixes.reduce((sum, x) => sum + (Number(x.count) || 0), 0)
      if (fixes.length > 0) {
        const fixesSummary = fixes.map(x => `${x.from}→${x.to}×${x.count}`).join('、')
        if (fixes.length > 15 || totalFixCount > 25) {
          rows.push(
            h(
              'details',
              {
                key: 'char-fixes-fold',
                style: {
                  padding: '6px 0',
                  borderBottom: '1px solid var(--ap-border)',
                  fontSize: '13px',
                },
              },
              h(
                'summary',
                { style: { cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--ap-muted)' } },
                h('span', null, '第一層字級與詞組修復'),
                h('span', { style: { color: 'var(--ap-good)', fontSize: '12px', fontWeight: 600 } }, `共 ${fixes.length} 種 / ${totalFixCount} 次（展開明細 ▾）`)
              ),
              h(
                'div',
                {
                  style: {
                    marginTop: '6px',
                    padding: '8px',
                    borderRadius: 'var(--ap-radius-sm)',
                    background: 'var(--ap-panel-soft)',
                    border: '1px solid var(--ap-border)',
                    fontSize: '12px',
                    lineHeight: 1.55,
                    color: 'var(--ap-ink)',
                    wordBreak: 'break-all',
                  },
                },
                fixesSummary
              )
            )
          )
        } else {
          rows.push(item('第一層字級與詞組修復', fixesSummary))
        }
      }
      if (f && (f.preCleanedCount || 0) > 0) {
        rows.push(
          item(
            '無損廢話起手預清理（0 Token）',
            `已清 ${f.preCleanedCount} 處（${(f.preCleanedRemoved || []).slice(0, 3).join('、')}）`,
            'var(--ap-good)'
          )
        )
      }
      if (f && ((f.metaLeakRemovedCount || 0) > 0 || (f.metaLeakDetectedCount || 0) > 0 || f.truncatedEnding)) {
        const mlParts = []
        if (f.metaLeakRemovedCount > 0) {
          const toolNote = (f.toolTraceRemovedCount || 0) > 0 ? `（含 ${f.toolTraceRemovedCount} 處工具痕跡）` : ''
          mlParts.push(`已清理 ${f.metaLeakRemovedCount} 條出戲／工具殘留${toolNote}`)
        } else if (f.metaLeakDetectedCount > 0) {
          mlParts.push(`檢出 ${f.metaLeakDetectedCount} 條殘留（僅標記）`)
        }
        if ((f.protectedToolTraceCount || 0) > 0) {
          mlParts.push(`另有 ${f.protectedToolTraceCount} 處帶屬性工具標籤受宿主 HTML 保護（建議並裝 tool-trace-cleaner 於串流層剝離）`)
        }
        if (f.truncatedEnding) {
          mlParts.push(`疑似截斷／未閉合引號（${f.truncatedSample || '結尾異常'}）`)
        }
        rows.push(
          item(
            '後設／工具殘片與截斷防護',
            mlParts.join(' · '),
            f.truncatedEnding ? 'var(--ap-bad)' : ((f.protectedToolTraceCount || 0) > 0 ? 'var(--ap-warn)' : 'var(--ap-good)')
          )
        )
      }
      if (f && f.concentration) {
        const lvlMap = { low: '低（自然）', mid: '中（有痕跡）', high: '高（明顯 AI 味）', severe: '極高' }
        const c = f.concentration
        const dampNote = (c.anchorHits > 0 || c.imperfectionHits > 0)
          ? ` · 具體細節/口語抵銷(${c.anchorHits}/${c.imperfectionHits})`
          : ''
        rows.push(
          item(
            'AI 味綜合濃度評分',
            `${c.score} · ${lvlMap[c.level] || c.level}${dampNote} · 語氣詞 ${c.modalDensity}/千字`,
            c.level === 'low' ? 'var(--ap-good)' : c.level === 'mid' ? 'var(--ap-warn)' : 'var(--ap-bad)'
          )
        )
      }
      if (f && (f.behaviorAdaptActive || (f.modelFamily && f.modelFamily !== 'unknown') || f.dashLimitApplied != null)) {
        const bgNote = (f.modelFamily && f.modelFamily !== 'unknown') ? ` · 後台 ${f.modelFamily}` : ''
        const adaptVal = f.behaviorAdaptActive
          ? `近 3 輪自適應調整（${f.behaviorAdaptSummary || '已平衡'} · 破折號門檻 ${f.dashLimitApplied}/千字）`
          : `基準監測中（破折號門檻 ${f.dashLimitApplied ?? 2}/千字${bgNote}）`
        rows.push(item('純文字行為自適應', adaptVal, f.behaviorAdaptActive ? 'var(--ap-warn)' : undefined))
      }

      const lex = report.localAudit?.lexicon
      if (lex && lex.enabled) {
        rows.push(
          item(
            '網文 AI 模板詞 / 弱化副詞',
            `模板 ${lex.t1Count || 0} 處 · 弱副詞 ${lex.softPerK || 0}/千字`
          )
        )
      }
      const rhy = report.localAudit?.rhythm
      if (rhy && rhy.enabled) {
        const cvStr = `段CV ${rhy.paraCv ?? '-'} / 句CV ${rhy.sentCv ?? '-'}`
        rows.push(item('純本地節奏變異係數', cvStr))
        if (rhy.sensory && rhy.sensory.ratios) {
          const summary = Object.entries(rhy.sensory.ratios)
            .filter(([, v]) => v > 0)
            .map(([k, v]) => `${k}${Math.round(v * 100)}%`)
            .join(' · ')
          if (summary) rows.push(item('六感分佈（純本地）', summary))
        }
      }

      rows.push(section('二、新功能與主動防護應用狀態'))

      if (f) {
        if ((f.turnSectionChars || 0) > 0) {
          const layerTxt = (f.stablePrefixChars || f.dynamicDeltaChars)
            ? `（穩態 ${f.stablePrefixChars || 0} ＋ 動態 ${f.dynamicDeltaChars || 0}）`
            : ''
          rows.push(
            item(
              '生成前注入字數（turnSection）',
              `本輪實注 ${f.turnSectionChars} 字${layerTxt}（上限 ${f.turnSectionBudget || 2200} 字）${f.turnSectionTruncated ? ` · 已依優先序精簡：${(f.turnSectionDropped || []).join('、')}` : ''}`,
              f.turnSectionTruncated ? 'var(--ap-warn)' : 'var(--ap-good)'
            )
          )
        }
        // 1. 正面文風卡
        let styleVal = '未啟用'
        let styleColor = 'var(--ap-muted)'
        if (f.styleCardEnabled) {
          if (f.styleCardChars > 0) {
            const apps = []
            if (f.styleCardGenUsed) apps.push('已注入主模型生成')
            if (f.styleCardTier2Used) apps.push('已帶入本輪 Tier 2 修稿')
            if (!apps.length) {
              apps.push(report.tier2?.ran ? '已待命' : '本輪原文免修；下輪／重Roll生成會注入')
            }
            styleVal = `已啟用（${f.styleCardChars} 字）· ${apps.join(' ＋ ')}`
            if (f.styleDnaOverrideActive && (f.styleDnaOverrideNotes || []).length > 0) {
              styleVal += ` · DNA 優先（${f.styleDnaOverrideNotes.join('／')}）`
            }
            styleColor = (f.styleCardGenUsed || f.styleCardTier2Used) ? 'var(--ap-good)' : 'var(--ap-warn)'
          } else {
            styleVal = '尚未設定內容（可至「正面文風 ✨」上傳小說萃取）'
            styleColor = 'var(--ap-muted)'
          }
        }
        rows.push(item('正面文風錨點（Style Card）', styleVal, styleColor))

        // 1b. 寫作範例確定性輪轉（含場景感知、反漂移與黃金段落自舉）
        let anchorVal = '未啟用'
        let anchorColor = 'var(--ap-muted)'
        const sceneLabels = { dialogue: '對白交鋒', action: '動作緊張', tension: '心理張力', daily: '日常過場' }
        if (f.sampleAnchorsEnabled) {
          if ((f.sampleAnchorsTotal || 0) > 0 || (f.goldenAnchorsCount || 0) > 0) {
            const srcLabel = f.anchorSource === 'self_golden' ? '黃金段落自舉' : '範例庫'
            const totalCnt = f.sampleAnchorsTotal || f.goldenAnchorsCount || 0
            const sceneNote = f.sampleAnchorsScene
              ? ` · 場景對齊「${sceneLabels[f.sampleAnchorsScene] || f.sampleAnchorsScene}」`
              : ''
            const driftNote = f.driftAligned ? ' · 反漂移選段' : ''
            anchorVal = `${srcLabel}收錄 ${totalCnt} 段 · ${f.sampleAnchorsGenUsed > 0 ? `生成前輪轉注入 ${f.sampleAnchorsGenUsed} 段` : '下輪／重Roll起輪轉注入'}${sceneNote}${driftNote}`
            anchorColor = f.sampleAnchorsGenUsed > 0 ? 'var(--ap-good)' : 'var(--ap-warn)'
          } else {
            anchorVal = '尚未設定（可上傳範文，或潔淨回合將自動採收黃金段落）'
          }
        }
        rows.push(item('寫作範例輪轉', anchorVal, anchorColor))

        // 1c. 多角色語言基因卡
        let voiceVal = '未設定'
        let voiceColor = 'var(--ap-muted)'
        if ((f.voiceProfileCount || 0) > 0) {
          const vParts = [`監控 ${f.voiceProfileCount} 位角色`]
          if (f.voiceGenUsed > 0) vParts.push('生成前已注入')
          if ((f.voiceTabooHits || []).length > 0) {
            vParts.push(`誤觸禁忌：${f.voiceTabooHits.map(x => `${x.name}(${x.phrase})`).join('、')}`)
            voiceColor = 'var(--ap-bad)'
          } else {
            vParts.push('未誤觸禁忌詞')
            voiceColor = 'var(--ap-good)'
          }
          if ((f.voiceTicsMissing || []).length > 0) {
            vParts.push(`口癖提醒：${f.voiceTicsMissing.join('、')}`)
          }
          voiceVal = vParts.join(' · ')
        }
        rows.push(item('多角色語言基因卡', voiceVal, voiceColor))

        if (Array.isArray(f.activeCastNames) && f.activeCastNames.length > 0) {
          const castList = f.activeCastNames.map((nm) => `${nm}(${f.activeCastTtls?.[nm] ?? '?'}輪)`).join('、')
          const driftTxt = (f.voiceDriftEscalated || []).length > 0 ? ` · ⚠️ 連輪語氣漂移：${f.voiceDriftEscalated.join('、')}` : ''
          rows.push(item(
            '在場角色跨輪 TTL',
            `${castList}${driftTxt}`,
            (f.voiceDriftEscalated || []).length > 0 ? 'var(--ap-warn)' : 'var(--ap-good)'
          ))
        }

        // 1d. 文風白名單掩碼
        rows.push(
          item(
            '文風白名單豁免',
            (f.whitelistRuleCount || 0) > 0
              ? `已登記 ${f.whitelistRuleCount} 條（本輪掃描豁免 ${f.whitelistMaskedChars || 0} 字）`
              : '未登記（所有寫法皆參與掃描）',
            (f.whitelistMaskedChars || 0) > 0 ? 'var(--ap-good)' : 'var(--ap-muted)'
          )
        )

        // 2. Verbalized Sampling
        let vsVal = '未開啟（預設關閉）'
        let vsColor = 'var(--ap-muted)'
        if (f.verbalizedSampling) {
          if (f.verbalizedSamplingGenInjected) {
            vsVal = '已開啟（本輪生成前已於動態導航層注入 2 行強制取樣任務）'
            vsColor = 'var(--ap-good)'
          } else if (f.turnSectionTruncated && (f.turnSectionDropped || []).includes('Verbalized Sampling')) {
            vsVal = '已開啟（本輪因字數預算上限遭裁減）'
            vsColor = 'var(--ap-warn)'
          } else {
            vsVal = '已開啟（本輪未經生成前注入，如手動重校或重啟後首輪）'
          }
        }
        rows.push(
          item(
            'Verbalized Sampling（破套路）',
            vsVal,
            vsColor
          )
        )

        // 3. 實體專有名詞鎖
        let entityVal = '已關閉'
        let entityColor = 'var(--ap-muted)'
        if (f.entityLockMode !== 'off') {
          const scope = `監控 ${f.entityLockRuleCount} 條（自訂 ${f.entityLockCustomCount} / 卡面 ${f.entityLockCardCount}）`
          if (f.entityLockTotal > 0) {
            const detail = (f.entityLockDetail || []).map(x => `${x.from}→${x.to}×${x.count}`).join('、')
            entityVal = `已訂正 ${f.entityLockTotal} 處（${detail}）｜${scope}`
            entityColor = 'var(--ap-good)'
          } else {
            entityVal = `${scope} · 本輪無專名詞錯寫`
          }
        }
        rows.push(item('實體專有名詞鎖', entityVal, entityColor))

        // 4. 知而不言邊界
        const ugLabels = { off: '關閉', report: '僅標記', adaptive: '自適應', always: '每輪注入' }
        let ugVal = '關閉'
        let ugColor = 'var(--ap-muted)'
        if (f.utteranceGateMode !== 'off') {
          const modeTxt = ugLabels[f.utteranceGateMode] || f.utteranceGateMode
          const genTxt = f.utteranceGateGenInjected ? '（生成前已注入）' : ''
          if (f.infoDumpCount > 0) {
            const samp = (f.infoDumpSamples || []).slice(0, 1).join('')
            ugVal = `${modeTxt}${genTxt} · 檢出 ${f.infoDumpCount} 處科普${samp ? `（${samp}）` : ''}`
            ugColor = 'var(--ap-warn)'
          } else {
            ugVal = `${modeTxt}${genTxt} · 本輪台詞自然（未見設定科普）`
          }
        }
        rows.push(item('知而不言邊界（防念設定集）', ugVal, ugColor))

        if (f.povLeakMode && f.povLeakMode !== 'off') {
          const modeTxt = ugLabels[f.povLeakMode] || f.povLeakMode
          const genTxt = f.povLeakGenInjected ? '（生成前已注入外顯邊界）' : ''
          let povVal = `${modeTxt}${genTxt} · 視角乾淨`
          let povColor = undefined
          if ((f.povLeakCount || 0) > 0) {
            const samp = (f.povLeakSamples || []).slice(0, 1).join('')
            povVal = `${modeTxt}${genTxt} · 檢出 ${f.povLeakCount} 處讀心／全知報幕${samp ? `（${samp}）` : ''}`
            povColor = 'var(--ap-warn)'
          }
          rows.push(item('視角與心理邊界（ADR-0083）', povVal, povColor))
        }

        // 5. 高頻動作冷卻池 & StoryScope 敘事結構
        const turnActions = (f.turnMicroActions || []).map(x => `${x.word}×${x.count}`).join('、')
        const cdInjected = (f.cooldownInjected || []).join('、')
        const cdMode = f.cooldownMode === 'off' ? '關閉' : f.cooldownMode === 'report' ? '僅統計' : '自動冷卻'
        const cdParts = [cdMode]
        cdParts.push(turnActions ? `本輪命中：${turnActions}` : '本輪未見高頻動作套詞')
        if (cdInjected) cdParts.push(`冷卻中：${cdInjected}`)
        rows.push(item('跨輪高頻動作冷卻池', cdParts.join(' · '), cdInjected ? 'var(--ap-warn)' : undefined))

        const turnStruct = fmtFlags(f.turnStructuralFlags || [])
        const recurStruct = fmtFlags(f.structuralRecurring || [])
        const nsMode = f.narrativeSteeringMode === 'off' ? '關閉' : f.narrativeSteeringMode === 'report' ? '僅統計' : '自動糾偏'
        const nsParts = [nsMode]
        nsParts.push(turnStruct ? `本輪檢出：${turnStruct}` : '本輪結構正常')
        if (recurStruct) nsParts.push(`跨輪提醒中：${recurStruct}`)
        rows.push(item('敘事結構指紋（StoryScope）', nsParts.join(' · '), recurStruct ? 'var(--ap-warn)' : undefined))

        if (f.openingKind || f.endingKind) {
          const openMap = { dialogue: '對白破題', weather_time: '景物／時間起手', character_micro: '人物微動作起手', action: '動作切入', other: '一般敘事' }
          const endMap = { dialogue_hook: '對白鉤子', ellipsis_hang: '省略號懸停', rhetorical_question: '反問句', tidy_summary: '心理總結', sensory_action: '具體動作／感官' }
          const openTxt = f.openingMonotony
            ? `${openMap[f.openingKind] || f.openingKind} · ⚠️ 連 3 輪相同開場`
            : (openMap[f.openingKind] || f.openingKind || '—')
          const endTxt = f.endingKind
            ? (f.endingMonotony ? `${endMap[f.endingKind] || f.endingKind} · ⚠️ 連 3 輪相同收尾` : (endMap[f.endingKind] || f.endingKind))
            : ''
          rows.push(item(
            '本輪開場／結尾類型',
            endTxt ? `開場：${openTxt} ｜ 收尾：${endTxt}` : openTxt,
            (f.openingMonotony || f.endingMonotony) ? 'var(--ap-warn)' : undefined
          ))
        }

        if (f.driftActive || (f.resolvedHabits || []).length > 0 || (f.escalatedHabits || []).length > 0 || (f.burstCooldown || []).length > 0) {
          const srcTxt = f.driftSource === 'style_card' ? '對齊文風卡' : (f.driftSource === 'session_anchor' ? '對齊會話原點' : '多輪追蹤中')
          const parts = [f.driftActive ? `${srcTxt}：${f.driftSummary || '綠區穩定'}` : '多輪樣本累積中']
          if ((f.resolvedHabits || []).length > 0) parts.push(`已收斂撤除 ${f.resolvedHabits.length} 項`)
          if ((f.escalatedHabits || []).length > 0) parts.push(`升級進 VS ${f.escalatedHabits.length} 項`)
          if ((f.burstCooldown || []).length > 0) parts.push(`跨輪爆發冷卻：${f.burstCooldown.join('、')}`)
          rows.push(item(
            '多輪文風恆溫器（EWMA）',
            parts.join(' · '),
            (f.driftIsGreen === false || (f.escalatedHabits || []).length > 0) ? 'var(--ap-warn)' : 'var(--ap-good)'
          ))
        }

        if (f.pacingMode && f.pacingMode !== 'off') {
          const stateMap = { balanced: '綠區平衡', stagnation: '⚠️ 偵測停滯（提醒注入新變因）', recovery: '🌿 高壓緩衝期（提醒日常留白）' }
          const pTxt = [
            stateMap[f.pacingState || 'balanced'] || f.pacingState,
            f.pacingNovelty != null ? `新穎度 ${Math.round(f.pacingNovelty * 100)}%` : '',
            f.pacingGenInjected ? '生成前已提醒' : '',
          ].filter(Boolean).join(' · ')
          rows.push(item(
            '敘事張力波形（Pacing）',
            pTxt,
            f.pacingState === 'stagnation' ? 'var(--ap-warn)' : (f.pacingState === 'recovery' ? 'var(--ap-accent)' : 'var(--ap-good)')
          ))
        }

        // 6. 碎句／稀釋／語病補充掃描
        const deepNotes = []
        if (f.oneSentenceParas && f.oneSentenceParas.total >= 12) {
          deepNotes.push(`一句一段 ${Math.round((f.oneSentenceParas.ratio || 0) * 100)}%`)
        }
        if (f.dilution) {
          deepNotes.push(`的字 ${f.dilution.dePerSent}/句 · bigram重複 ${Math.round((f.dilution.bigramRate || 0) * 100)}%`)
        }
        if ((f.speechObjDefectsCount || 0) > 0) {
          deepNotes.push(`言說賓語語病 ${f.speechObjDefectsCount} 處`)
        }
        if (deepNotes.length > 0) {
          rows.push(item('深度稀釋與語病掃描', deepNotes.join(' · '), (f.speechObjDefectsCount || 0) > 0 ? 'var(--ap-warn)' : undefined))
        }
        const extraDiag = []
        if ((f.isomorphicPairs || 0) > 0 || (f.isomorphicTriples || 0) > 0) {
          extraDiag.push(`句構同構 ${f.isomorphicPairs} 組(三連 ${f.isomorphicTriples})`)
        }
        if ((f.listPrefixRuns || 0) > 0) extraDiag.push(`列表同字開頭 ${f.listPrefixRuns} 組`)
        if ((f.translationeseCount || 0) > 0) extraDiag.push(`句法翻譯腔／膨脹詞 ${f.translationeseCount} 處`)
        if ((f.synonymSwapWindows || 0) > 0) extraDiag.push(`刻意換詞窗 ${f.synonymSwapWindows}`)
        if (f.mtldEstimate != null) extraDiag.push(`MTLD ${f.mtldEstimate}`)
        if ((f.maxCohesionChain || 0) >= 6) extraDiag.push(`過渡連環 ${f.maxCohesionChain} 段`)
        if (f.embodiedOverload) extraDiag.push(`生理詞連發 ${f.embodiedHits} 處`)
        if (extraDiag.length > 0) {
          rows.push(item('句拍／翻譯腔／StoryScope+', extraDiag.join(' · ')))
        }
        if ((f.addressWarnings || []).length > 0) {
          const aw = f.addressWarnings.map(w => `${w.baseName}（${Object.entries(w.counts).map(([k, v]) => `${k}×${v}`).join('/')}）`).join('；')
          rows.push(item('稱謂變體混用提醒', aw, 'var(--ap-warn)'))
        }
      } else {
        // 兼容舊版歷史報告
        if (report.entityLockFixes > 0) {
          rows.push(item('實體專有名詞鎖訂正', `自動修正 ${report.entityLockFixes} 處`))
        }
        if (report.localAudit?.infoDump?.count > 0) {
          const samples = (report.localAudit.infoDump.samples || []).slice(0, 2).join('｜')
          rows.push(item('台詞設定科普警示', `${report.localAudit.infoDump.count} 處${samples ? `（${samples}）` : ''}`))
        }
        if ((report.localAudit?.cooldownWords || []).length) {
          rows.push(item('高頻動作冷卻池', report.localAudit.cooldownWords.join('、')))
        }
        if ((report.localAudit?.structuralRecurring || []).length) {
          rows.push(item('敘事結構提醒（StoryScope）', fmtFlags(report.localAudit.structuralRecurring)))
        }
      }

      if ((report.recurringStyleKeys || []).length) {
        rows.push(item('跨輪重複句式習慣', fmtFlags(report.recurringStyleKeys)))
      }

      rows.push(section('三、局部精編與 Tier 2 執行明細'))
      if (f) {
        const pdMode = f.protectDialogueMode || 'smart'
        const pdTxt = pdMode === 'off'
          ? `關閉（對白皆交由 Tier 2 檢查 · 本輪送校 ${f.dialogueReleasedCount || 0} 段）`
          : pdMode === 'strict'
            ? `嚴格跳過（已完全保護 ${report.dialogueProtectedCount || 0} 段對白）`
            : `智能放行（已護短口癖 ${report.dialogueProtectedCount || 0} 段 · 放行 AI 腔對白送修 ${f.dialogueReleasedCount || 0} 段）`
        rows.push(item('對話與口癖保護區', pdTxt, (f.dialogueReleasedCount || 0) > 0 ? 'var(--ap-good)' : undefined))
      } else if (report.dialogueProtectedCount > 0) {
        rows.push(item('對話口癖保護區', `已跳過 ${report.dialogueProtectedCount} 段`))
      }
      if (report.rewriteCandidates != null) {
        rows.push(item('候選問題 / 送校段落', `${report.rewriteCandidates} 項 / ${report.targetSegments ?? 0} 段`))
      }
      if (report.tier2 && report.tier2.ran) {
        const guardInfo = report.tier2.guardRejected ? `，防幻覺退回 ${report.tier2.guardRejected} 段` : ''
        const bonInfo = report.tier2.bestOfNRuns ? `，Best-of-N 擇優 ${report.tier2.bestOfNRuns} 次（勝出 ${report.tier2.bestOfNWins || 0} 次）` : ''
        const retryInfo = report.tier2.lazyRetries ? `，照抄糾偏重試 ${report.tier2.lazyRetries} 次` : ''
        const extraGuardInfo = [
          report.tier2.dedupReverted ? `跨段去重退回 ${report.tier2.dedupReverted} 段` : '',
          report.tier2.deletionGuardTripped ? '已觸發刪減比例護欄' : '',
          (report.tier2.batchCalls || 0) > 0 ? `批次合併 ${report.tier2.batchCalls} 次` : '',
          (report.tier2.fallbackSingles || 0) > 0 ? `單段兜底 ${report.tier2.fallbackSingles} 段` : '',
          (report.tier2.skippedLowSignal || 0) > 0 ? `略過低訊號 ${report.tier2.skippedLowSignal} 段` : '',
        ].filter(Boolean).join('、')
        rows.push(
          item(
            '第二層局部校對狀態',
            report.tier2.error
              ? `異常：${report.tier2.error}`
              : `完成（處理 ${report.tier2.segments} 段${guardInfo}${bonInfo}${retryInfo}${extraGuardInfo ? `，${extraGuardInfo}` : ''}）`,
            report.tier2.error ? 'var(--ap-bad)' : 'var(--ap-good)'
          )
        )
        rows.push(
          item(
            'Tier 2 精編增強策略',
            [
              report.tier2.targetedSpans > 0
                ? `病灶定位 ${report.tier2.targetedSpans} 處（已實質消除 ${report.tier2.spansFixed ?? 0} 處）`
                : '精準定位待命',
              report.tier2.contrastiveExemplarsUsed ? '對照範例已按需附帶' : '未開對照範例',
              report.tier2.styleCardUsed ? '已參照正面文風卡' : '未帶正面文風卡',
            ].join(' · ')
          )
        )
        if (report.tier2.bgModel) {
          const srcLabel = report.tier2.modelSource === 'custom'
            ? '（插件專用）'
            : (report.tier2.modelSource === 'host' ? '（跟隨酒館後台）' : '')
          const effLabel = report.tier2.reasoningEffort ? ` · 推理=${report.tier2.reasoningEffort}` : ''
          rows.push(item('Tier 2 使用模型', `${report.tier2.bgModel}${srcLabel}${effLabel}`))
        }
        if (report.tier2.errorCode === 'REASONING_ONLY') {
          rows.push(
            item(
              '純思考無正文提醒',
              '所選校對模型將輸出額度全耗在思考過程，建議到「校對設定」調低推理強度（如 low／minimal）或改用非推理模型。',
              'var(--ap-warn)'
            )
          )
        }
        if (report.tier2.route) {
          const routeName = report.tier2.route === 'tool' ? '工具調用' : report.tier2.route === 'tool_then_text' ? '工具調用（失敗退回文字）' : '一般文字'
          const fb = report.tier2.routeFallbacks ? `，退回文字 ${report.tier2.routeFallbacks} 次` : ''
          rows.push(item('Tier 2 輸出方式', routeName + fb))
          rows.push(item('改寫成功 / 有改動 / 失敗', `${report.tier2.applied ?? 0} / ${report.tier2.changed ?? 0} / ${(report.tier2.failedSegments || []).length} 段`))
        }
        const tm = report.tier2.timing
        if (tm && tm.tier2Ms > 0) {
          const sec = (ms) => `${(ms / 1000).toFixed(1)}s`
          const parts = [
            `總計 ${sec(tm.tier2Ms)}`,
            `請求 ${tm.llmCalls || 0} 次`,
            tm.avgTtftMs > 0 ? `首字/思考 ${sec(tm.avgTtftMs)}` : '',
            tm.batchProfile ? `策略=${tm.batchProfile}` : '',
            tm.keepHits > 0 ? `零複製保留 ${tm.keepHits} 段` : '',
          ].filter(Boolean)
          rows.push(item('Tier 2 耗時分析', parts.join(' · ')))
          if (tm.reasoningRatio >= 0.55 && tm.tier2Ms >= 6000) {
            rows.push(
              item(
                '思考耗時偏高提醒',
                `思考階段約佔單次請求 ${Math.round(tm.reasoningRatio * 100)}%（平均 ${sec(tm.avgReasoningMs)}）；若希望明顯提速，可在「校對設定 → 專用校對模型」嘗試將推理強度設為 low 或 medium。`,
                'var(--ap-warn)'
              )
            )
          }
        }
        const nsfwAtt = report.tier2.nsfwAttempted || 0
        const nsfwRew = report.tier2.nsfwRewritten || 0
        const nsfwUnc = report.tier2.nsfwUnchanged || 0
        const nsfwRef = report.tier2.nsfwRefused || 0
        const nsfwIso = report.tier2.nsfwIsolated || 0
        if (nsfwAtt > 0) {
          const isoTxt = nsfwIso > 0 ? `（批次隔離單送 ${nsfwIso} 段）` : ''
          rows.push(
            item(
              '含露骨詞段落',
              `已送審 ${nsfwAtt} 段${isoTxt}｜改寫成功 ${nsfwRew} / 原樣未改 ${nsfwUnc} / 拒答攔截 ${nsfwRef}`
            )
          )
        } else if (report.tier2.nsfwRewritten != null) {
          rows.push(item('含露骨詞段落改寫成功', `${nsfwRew} 段`))
        }
        if (report.nsfwRouting === 'send_all' && nsfwRef > 0) {
          const localFb = report.nsfwLocalPolishedCount || 0
          rows.push(
            item(
              'NSFW 模型拒答／審查攔截',
              `有 ${nsfwRef} 段露骨內容遭後台模型拒答或審查攔截${localFb > 0 ? `（已自動執行本地兜底微修 ${localFb} 段）` : '（已保留原文防覆蓋）'}，建議切換「工具調用 submit_proofread」或改用無審查／破限模型。`,
              'var(--ap-warn)'
            )
          )
        }
        if (report.nsfwRouting === 'send_all' && nsfwUnc > 0 && nsfwRew === 0) {
          rows.push(
            item(
              'NSFW 原樣未改提示',
              `後台模型已接收 ${nsfwUnc} 段露骨段落但原文照抄返回（無實質改動），建議改用「工具調用（失敗退回文字）」或將校對力道調為「積極模式」。`,
              'var(--ap-warn)'
            )
          )
        }
        if (report.nsfwRouting === 'send_all' && report.tier2.route === 'text' && nsfwAtt > 0 && nsfwRew === 0) {
          rows.push(
            item(
              'NSFW 通道建議',
              '目前使用「一般文字」通道且露骨段落 0 段改寫成功，建議在「校對設定」將「Tier 2 輸出方式」改為「工具調用（失敗退回文字）」以提升通過率。',
              'var(--ap-warn)'
            )
          )
        }
      } else {
        const skipMap = {
          'no-issues': '未觸發（本輪未命中需改寫問題，保留原文）',
          'too-short': '未觸發（本輪正文過短，不送交改寫）',
          'local-only': '純本地模式（僅執行本地確定性微修）',
          'low-signal-filtered': `略過 ${report.tier2?.skippedLowSignal || 0} 段低訊號段（無確診病灶，節省 100% Tier 2 Token）`,
          'clean-streak-bypass': `多輪潔淨連勝免審（EWMA 綠區，節省 100% Tier 2 Token）`,
          'all-filtered': '全部命中段均受對話保護或留守本地，未送線上模型',
        }
        rows.push(item('第二層局部校對狀態', skipMap[report.tier2?.skipReason] || '本輪未啟動 Tier 2'))
      }
      if (report.tier2 && (report.tier2.nsfwPreview || []).length) {
        report.tier2.nsfwPreview.forEach((p, i) => {
          rows.push(item(`NSFW 改寫預覽 ${i + 1}（前）`, p.before))
          rows.push(item(`NSFW 改寫預覽 ${i + 1}（後）`, p.after))
        })
      }

      const violationText = (report.violations || []).length
        ? '觀察到的候選／指標（不代表每項都會改寫）：' + report.violations.map(v => v.label).join('；')
        : '沒有觀察到候選問題。'

      const renderConcentrationCard = () => {
        const c = f?.concentration || null
        const score = c ? Math.max(0, Math.min(1, Number(c.score) || 0)) : 0
        const lvl = c?.level || 'low'
        const lvlMap = { low: '低（自然真人筆感）', mid: '中（有模板痕跡）', high: '高（明顯 AI 味）', severe: '極高（建議重校）' }
        const ringColor = lvl === 'low' ? 'var(--ap-good)' : lvl === 'mid' ? 'var(--ap-warn)' : 'var(--ap-bad)'
        const radius = 24
        const circ = 2 * Math.PI * radius
        const dashOffset = circ * (1 - score)
        const subDesc = c
          ? `具體細節/口語抵銷 (${c.anchorHits || 0}/${c.imperfectionHits || 0}) · 語氣詞 ${c.modalDensity ?? 0}/千字`
          : `第 ${turn} 輪校對完成 · ${report.writeOk ? '已寫回正文' : '保留原文'}`
        const pills = []
        if ((report.tier2?.batchCalls || 0) > 0) pills.push(`${report.tier2.batchCalls} 批合併`)
        if (report.tier2?.cleanStreakBypassed) pills.push('連勝免審省流')
        else if ((report.tier2?.skippedLowSignal || 0) > 0) pills.push(`略過空轉 ${report.tier2.skippedLowSignal} 段`)
        if ((report.nsfwBypassedCount || 0) > 0) pills.push(`NSFW留本地 ${report.nsfwBypassedCount}段`)
        if ((report.tier2?.nsfwIsolated || 0) > 0) pills.push(`NSFW隔離單送 ${report.tier2.nsfwIsolated}段`)
        if ((f?.metaLeakRemovedCount || 0) > 0) pills.push(`清理殘留 ${f.metaLeakRemovedCount}`)
        if (report.reverted) pills.push('已還原鎖定')
        else if (report.canUndo) pills.push(report.sessionOnlyUndo ? '僅本次會話可還原' : '可一鍵還原')

        return h(
          'div',
          {
            style: {
              padding: '12px 14px',
              borderRadius: 'var(--ap-radius-md)',
              background: 'var(--ap-panel)',
              border: '1px solid var(--ap-border)',
              marginBottom: '10px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            },
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 240px' } },
            c
              ? h(
                  'div',
                  { style: { position: 'relative', width: '56px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 } },
                  h(
                    'svg',
                    { width: 56, height: 56, viewBox: '0 0 56 56', style: { transform: 'rotate(-90deg)' } },
                    h('circle', { cx: 28, cy: 28, r: radius, fill: 'none', stroke: 'var(--ap-border)', strokeWidth: 5 }),
                    h('circle', {
                      cx: 28,
                      cy: 28,
                      r: radius,
                      fill: 'none',
                      stroke: ringColor,
                      strokeWidth: 5,
                      strokeLinecap: 'round',
                      strokeDasharray: circ.toFixed(1),
                      strokeDashoffset: dashOffset.toFixed(1),
                      style: { transition: 'stroke-dashoffset 0.55s ease-out' },
                    })
                  ),
                  h(
                    'span',
                    { style: { position: 'absolute', fontSize: '12px', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: ringColor } },
                    score.toFixed(2)
                  )
                )
              : null,
            h(
              'div',
              { style: { minWidth: 0 } },
              h(
                'div',
                { style: { fontSize: '13px', fontWeight: 700, color: c ? ringColor : 'var(--ap-ink)' } },
                c ? `AI 味綜合濃度：${lvlMap[lvl] || lvl}` : '校對摘要'
              ),
              h('div', { style: { fontSize: '11px', color: 'var(--ap-muted)', marginTop: '3px', lineHeight: 1.45 } }, subDesc)
            )
          ),
          pills.length
            ? h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                ...pills.map((txt, idx) =>
                  h(
                    'span',
                    {
                      key: `pill-${idx}`,
                      style: {
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '3px 8px',
                        borderRadius: '999px',
                        background: idx === pills.length - 1 && report.reverted ? 'var(--ap-warn-soft)' : 'var(--ap-accent-soft)',
                        color: idx === pills.length - 1 && report.reverted ? 'var(--ap-warn)' : 'var(--ap-accent)',
                        border: idx === pills.length - 1 && report.reverted ? '1px solid var(--ap-warn-border)' : '1px solid var(--ap-accent-border)',
                      },
                    },
                    txt
                  )
                )
              )
            : null
        )
      }

      const statusPillText = report.reverted
        ? '已還原原文並鎖定'
        : report.writeOk
          ? '已精修寫回'
          : report.edited
            ? '未寫回／僅分析'
            : '原文保留'
      const statusPillColor = report.reverted ? 'var(--ap-warn)' : report.writeOk ? 'var(--ap-good)' : 'var(--ap-muted)'
      const statusPillBg = report.reverted ? 'var(--ap-warn-soft)' : report.writeOk ? 'var(--ap-good-soft)' : 'var(--ap-panel)'
      const statusPillBorder = report.reverted ? 'var(--ap-warn-border)' : report.writeOk ? 'var(--ap-good-border)' : 'var(--ap-border)'

      return h(
        'div',
        {
          className: 'ap-modal ap-scroll',
          style: {
            width: 'min(620px, calc(100vw - 24px))',
            maxWidth: '100%',
            margin: '16px auto',
            padding: '16px',
            maxHeight: '88vh',
            overflowY: 'auto',
          },
        },
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingBottom: '12px', marginBottom: '12px', borderBottom: '1px solid var(--ap-border)' } },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 } },
            renderBrandLogo(36),
            h(
              'div',
              { style: { minWidth: 0 } },
              h('h3', { className: 'ap-title', style: { fontSize: '15px' } }, `澄文 · AutoProof${report?.pluginVersion ? ` v${report.pluginVersion}` : ''} 校對報告`),
              h('div', { className: 'ap-sub' }, `第 ${turn} 輪 · 配色與字體自動跟隨酒館皮膚`)
            )
          ),
          h(
            'span',
            {
              style: {
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: '999px',
                background: statusPillBg,
                color: statusPillColor,
                border: `1px solid ${statusPillBorder}`,
                whiteSpace: 'nowrap',
              },
            },
            `第 ${turn} 輪 · ${statusPillText}`
          )
        ),
        renderConcentrationCard(),
        h('div', null, ...rows),
        f?.thermostatReceipt && ((f.thermostatReceipt.injectedItems || []).length > 0 || (f.thermostatReceipt.droppedParts || []).length > 0)
          ? h(
              'details',
              {
                style: {
                  marginTop: '10px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-panel-soft)',
                  border: '1px solid var(--ap-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '8px 12px',
                    color: 'var(--ap-muted)',
                    fontWeight: 600,
                  },
                },
                `🧭 恆溫器歸因回執（生成前注入 ${f.thermostatReceipt.chars || 0}/${f.thermostatReceipt.budget || 2200} 字：穩態 ${f.thermostatReceipt.stablePrefixChars || 0} / 動態 ${f.thermostatReceipt.dynamicDeltaChars || 0}）`
              ),
              h(
                'div',
                { style: { padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '5px', lineHeight: 1.5 } },
                ...(f.thermostatReceipt.injectedItems || []).map((it, idx) =>
                  h(
                    'div',
                    { key: `tr-item-${idx}`, style: { display: 'flex', justifyContent: 'space-between', gap: '8px' } },
                    h('span', { style: { color: 'var(--ap-text)' } }, `[${it.layer || 'dynamic'}] ${it.tag}`),
                    h('span', { style: { color: 'var(--ap-muted)', textAlign: 'right' } }, it.detail || '')
                  )
                ),
                (f.thermostatReceipt.droppedParts || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-warn)' } }, `超預算裁切：${f.thermostatReceipt.droppedParts.join('、')}`)
                  : null,
                (f.thermostatReceipt.resolvedHabits || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-good)' } }, `上輪已收斂撤除：${f.thermostatReceipt.resolvedHabits.join('、')}`)
                  : null,
                (f.thermostatReceipt.escalatedHabits || []).length > 0
                  ? h('div', { style: { color: 'var(--ap-warn)' } }, `連犯升級提示：${f.thermostatReceipt.escalatedHabits.join('、')}`)
                  : null
              )
            )
          : null,
        Array.isArray(report.diffs) && report.diffs.length > 0
          ? h(
              'details',
              {
                style: {
                  marginTop: '12px',
                  borderRadius: 'var(--ap-radius-md)',
                  background: 'var(--ap-panel-soft)',
                  border: '1px solid var(--ap-accent-border)',
                  overflow: 'hidden',
                  fontSize: '12px',
                },
              },
              h(
                'summary',
                {
                  style: {
                    cursor: 'pointer',
                    padding: '9px 12px',
                    background: 'var(--ap-accent-soft)',
                    color: 'var(--ap-accent)',
                    fontWeight: 600,
                  },
                },
                `📝 本輪實質改動明細（共 ${report.diffs.length} 段，點擊展開改前／改後對比）`
              ),
              h(
                'div',
                { className: 'ap-scroll', style: { padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' } },
                ...report.diffs.map((d, dIdx) =>
                  h(
                    'div',
                    {
                      key: `diff-${dIdx}-${d.index}`,
                      style: {
                        padding: '8px 10px',
                        borderRadius: 'var(--ap-radius-sm)',
                        background: 'var(--ap-panel)',
                        border: '1px solid var(--ap-border)',
                        lineHeight: 1.5,
                      },
                    },
                    h(
                      'div',
                      { style: { color: 'var(--ap-muted)', marginBottom: '5px', fontSize: '11px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' } },
                      h('span', { style: { fontWeight: 600 } }, `第 ${Number(d.index) + 1} 行`),
                      Array.isArray(d.reasons) && d.reasons.length
                        ? h('span', { style: { color: 'var(--ap-accent)' } }, d.reasons.join(' / '))
                        : null
                    ),
                    h(
                      'div',
                      { style: { padding: '5px 7px', borderRadius: 'var(--ap-radius-sm)', background: 'var(--ap-bad-soft)', border: '1px solid var(--ap-bad-border)', color: 'var(--ap-bad)', marginBottom: '4px', whiteSpace: 'pre-wrap' } },
                      `改前：${d.before || '（空）'}`
                    ),
                    h(
                      'div',
                      { style: { padding: '5px 7px', borderRadius: 'var(--ap-radius-sm)', background: 'var(--ap-good-soft)', border: '1px solid var(--ap-good-border)', color: 'var(--ap-good)', whiteSpace: 'pre-wrap' } },
                      `改後：${d.after || '（已整行清理）'}`
                    )
                  )
                )
              )
            )
          : null,
        undoError
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-bad-soft)',
                  border: '1px solid var(--ap-bad-border)',
                  color: 'var(--ap-bad)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '還原失敗：' + undoError
            )
          : null,
        report.writeError
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-bad-soft)',
                  border: '1px solid var(--ap-bad-border)',
                  color: 'var(--ap-bad)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '寫回失敗：' + report.writeError
            )
          : null,
        report.note
          ? h(
              'p',
              {
                style: {
                  marginTop: '10px',
                  padding: '9px 10px',
                  borderRadius: 'var(--ap-radius-sm)',
                  background: 'var(--ap-warn-soft)',
                  border: '1px solid var(--ap-warn-border)',
                  color: 'var(--ap-warn)',
                  fontSize: '12px',
                  lineHeight: 1.5,
                },
              },
              '提示：' + report.note
            )
          : null,
        h(
          'p',
          {
            style: {
              marginTop: '12px',
              padding: '10px',
              borderRadius: 'var(--ap-radius-sm)',
              background: 'var(--ap-panel-soft)',
              border: '1px solid var(--ap-border)',
              color: 'var(--ap-muted)',
              fontSize: '12px',
              lineHeight: 1.6,
            },
          },
          violationText
        ),
        h(
          'div',
          { style: { display: 'flex', gap: '8px', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--ap-border)', flexWrap: 'wrap' } },
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                close()
                openSettingsModal(ui, gameId)
              },
              className: 'ap-btn',
              style: {
                border: '1px solid var(--ap-accent-border)',
                background: 'var(--ap-accent-soft)',
                color: 'var(--ap-accent)',
              },
            },
            '⚙ 功能設定'
          ),
          h(
            'div',
            { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
            (report.canUndo && !report.reverted)
              ? h(
                  'button',
                  {
                    type: 'button',
                    disabled: undoBusy,
                    className: 'ap-btn',
                    onClick: async () => {
                      if (undoBusy) return
                      setUndoBusy(true)
                      setUndoError('')
                      try {
                        const res = await ui.callHost('dsh-tavern-autoproof/undo', { gameId, turn })
                        if (res && res.ok && res.report) {
                          setReport({ ...res.report })
                        } else if (res && res.ok) {
                          setReport(prev => ({ ...prev, reverted: true, canUndo: false, note: '已手動一鍵還原原文（已鎖定，非手動「重新校對」不再自動改寫）' }))
                        } else {
                          setUndoError((res && res.error) || '還原失敗')
                        }
                      } catch (e) {
                        setUndoError(String((e && e.message) || e).slice(0, 140))
                      } finally {
                        setUndoBusy(false)
                      }
                    },
                    style: {
                      border: '1px solid var(--ap-warn-border)',
                      background: 'var(--ap-warn-soft)',
                      color: 'var(--ap-warn)',
                    },
                  },
                  undoBusy ? '還原中…' : (report.sessionOnlyUndo ? '↩ 還原原文（僅本次會話）' : '↩ 一鍵還原原文')
                )
              : null,
            h(
              'button',
              {
                type: 'button',
                className: 'ap-btn ap-btn-primary',
                onClick: async () => {
                  try {
                    close()
                    ui.openOverlay({
                      gameId,
                      dismissible: true,
                      render: ({ close: close2 }) => h(ProofRunner, { ui, gameId, turn, close: close2 }),
                    })
                  } catch (e) {
                    ui.callHost('dsh-tavern-autoproof/clientlog', { rerunError: String((e && e.message) || e).slice(0, 120) }).catch(() => {})
                  }
                },
                style: {
                  border: '1px solid var(--ap-accent)',
                  background: 'var(--ap-accent)',
                  color: 'var(--ap-accent-ink)',
                },
              },
              '重新校對本輪'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: close,
                className: 'ap-btn',
                style: {
                  border: '1px solid var(--ap-border)',
                  background: 'transparent',
                  color: 'var(--ap-ink)',
                },
              },
              '關閉'
            )
          )
        )
      )
    }

    return {
      name: 'dsh-tavern-autoproof',
      inject: ['tavernUi'],
      apply(ctx) {
        try {
          if (!ctx || !ctx.tavernUi) return
          ensureAutoProofStyles()
          const ui = ctx.tavernUi

          try {
            ui.callHost('dsh-tavern-autoproof/clientlog', {
              boot: true,
              apiVersion: ui.apiVersion,
              hasWatchTurnState: typeof ui.watchTurnState,
              hasGetTurnState: typeof ui.getTurnState,
            }).catch(() => {})
          } catch {}

          ui.registerMessageAction({
            id: 'proof',
            label: '校對結果',
            when: ({ settled }) => settled,
            run: async ({ gameId, turn }) => {
              const report = await ui.callHost('dsh-tavern-autoproof/report', { gameId, turn }).catch(() => null)
              if (typeof ui.openOverlay === 'function') {
                ui.openOverlay({
                  gameId,
                  dismissible: true,
                  render: ({ close }) => renderReportOverlay(ui, gameId, turn, report, close),
                })
              }
            },
          })

          ui.registerComposerAction({
            id: 'rerun-proof',
            label: '重新校對',
            when: ({ busy, turn }) => !busy && Number.isInteger(turn) && turn > 0,
            run: async ({ gameId, turn }) => {
              if (typeof ui.openOverlay === 'function') {
                ui.openOverlay({
                  gameId,
                  dismissible: true,
                  render: ({ close }) => h(ProofRunner, { ui, gameId, turn, close }),
                })
                return
              }
              await ui.callHost('dsh-tavern-autoproof/proof', { gameId, turn }).catch(() => null)
            },
          })

          ui.registerComposerAction({
            id: 'proof-settings',
            label: '校對設定',
            when: () => true,
            run: async ({ gameId }) => {
              openSettingsModal(ui, gameId)
            },
          })
        } catch {
          // 瀏覽器側拋錯會拖垮整個頁面，吞掉並放棄功能
        }
      },
      __test: {
        decodeNovelBuffer,
        parseZipEntries,
        htmlToNovelText,
        decodeEpubBuffer,
        sampleNovelInBrowser,
      },
    }
  },
})
