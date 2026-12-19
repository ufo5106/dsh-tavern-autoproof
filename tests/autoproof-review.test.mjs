import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  editableParts,
  diffProtected,
  runOfflineProof,
  surgicalPolishParagraph,
} from '../index.mjs'
import {
  validateTier2Rewrite,
  utf8ByteLength,
} from '../lib/local-rules.mjs'
import {
  createConcurrencyGate,
} from '../lib/tier2-scheduler.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * 貼近 DSH Tavern 插件宿主契約的模擬宿主：
 * - readTurnData({ gameId, turn }) 會依契約向前回查「當前劇情線上第 turn 輪及之前最新的一條」，並帶頂層 turn / textVersion
 * - saveTurnData 強制 64 KB 單筆上限與可設定的整局總容量上限，並嚴格檢查 textVersion
 * - editTurn 嚴格檢查 textVersion 一致性
 * - 完整維護 rollback / undo-rollback / regenerate / edit 的版本樹與回退快照
 */
function createDshContractHost({
  gameId = 'g-review',
  settings = {},
  bgModel = { provider: 'mock', model: 'mock-proof-model' },
  card = { name: '林硯', description: '繁體中文測試卡。' },
  streamFn = null,
  maxTurnBytes = 64 * 1024,
  maxTotalBytes = 8 * 1024 * 1024,
  saveTurnDataOverride = null,
  editTurnOverride = null,
} = {}) {
  const handlers = new Map()
  const turnSections = []
  let settledHandler = null
  let timelineHandler = null
  let settingsChangedHandler = null

  // turns: turnNum -> Array<{ textVersion, rawText, savedData? }> (active timeline)
  const activeTurns = new Map()
  // savedByVersion: `${gameId}:${turn}:${textVersion}` -> { gameId, turn, textVersion, data }
  const savedByVersion = new Map()
  // rollbackStack: Array<{ removedTurns: Map<number, { textVersion, rawText, savedEntry }> }>
  const rollbackStack = []
  let pluginData = null
  let verSeq = 0
  let totalSavedBytes = 0

  const editCalls = []
  const saveTurnCalls = []
  const savePluginCalls = []
  const llmRequests = []

  const nextVer = (prefix = 'v') => `${prefix}_${++verSeq}`

  const getLatestTurnNum = () => {
    const nums = [...activeTurns.keys()].sort((a, b) => a - b)
    return nums.length ? nums[nums.length - 1] : 0
  }

  const getCurTurn = (turn) => activeTurns.get(Number(turn)) || null

  const setTurn = (turn, rawText, textVersion = nextVer()) => {
    const t = Number(turn)
    activeTurns.set(t, { turn: t, textVersion, rawText })
    return { turn: t, textVersion, rawText }
  }

  const getCtx = () => ({
    _disableLog: true,
    llm: {
      async prepareCall(cfg) {
        return {
          config: cfg,
          stream(req) {
            llmRequests.push(req)
            if (!streamFn) {
              return (async function* () {
                yield { type: 'text-delta', text: '' }
              })()
            }
            return streamFn(req, llmRequests.length)
          },
        }
      },
    },
    tavern: {
      apiVersion: 11,
      gameSettings() { return () => {} },
      turnSection(def) { turnSections.push(def); return () => {} },
      onGameSettingsChanged(fn) { settingsChangedHandler = fn; return () => {} },
      onTurnSettled(fn) { settledHandler = fn; return () => {} },
      onTimelineChanged(fn) { timelineHandler = fn; return () => {} },
      onGameRemoved() { return () => {} },
      handle(name, fn) { handlers.set(name, fn); return () => {} },
      async backgroundModel() { return bgModel },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: false,
          mode: 'standard',
          script: 'trad',
          tier2BatchMode: 'batch',
          tier2Concurrency: 4,
          nsfwRouting: 'bypass_local',
          metaLeakGuard: 'clean',
          ...settings,
        }
      },
      async getCard() { return card },
      async getTurnState() {
        const latest = getLatestTurnNum()
        const cur = getCurTurn(latest)
        return latest ? { turn: latest, textVersion: cur?.textVersion } : { turn: 0 }
      },
      async getTurn({ turn }) {
        const cur = getCurTurn(turn)
        return cur ? { turn: cur.turn, textVersion: cur.textVersion, rawText: cur.rawText } : null
      },
      async readTurnData({ gameId: gId, turn }) {
        if (gId !== gameId) return null
        const target = Number(turn)
        const nums = [...activeTurns.keys()].filter((n) => n <= target).sort((a, b) => b - a)
        for (const n of nums) {
          const t = activeTurns.get(n)
          const entry = savedByVersion.get(`${gId}:${n}:${t.textVersion}`)
          if (entry) {
            return { turn: n, textVersion: t.textVersion, data: JSON.parse(JSON.stringify(entry.data)) }
          }
        }
        return null
      },
      async saveTurnData(payload) {
        saveTurnCalls.push(payload)
        if (saveTurnDataOverride) return await saveTurnDataOverride(payload)
        const { gameId: gId, turn, textVersion, data } = payload
        const cur = getCurTurn(turn)
        if (!cur) throw new Error('turn not found')
        if (textVersion && cur.textVersion !== textVersion) {
          const err = new Error('TAVERN_VERSION_CONFLICT: stale textVersion on saveTurnData')
          err.code = 'TAVERN_VERSION_CONFLICT'
          throw err
        }
        const rawJson = JSON.stringify(data)
        const bytes = utf8ByteLength(rawJson)
        if (bytes > maxTurnBytes) {
          throw new Error(`turn data exceeds limit: ${bytes} > ${maxTurnBytes}`)
        }
        if (totalSavedBytes + bytes > maxTotalBytes) {
          throw new Error(`plugin game turn data quota exceeded: ${totalSavedBytes + bytes} > ${maxTotalBytes}`)
        }
        totalSavedBytes += bytes
        const ver = textVersion || cur.textVersion
        savedByVersion.set(`${gId}:${Number(turn)}:${ver}`, {
          gameId: gId,
          turn: Number(turn),
          textVersion: ver,
          data: JSON.parse(rawJson),
        })
        return { turn: Number(turn), textVersion: ver }
      },
      async editTurn(payload) {
        editCalls.push(payload)
        if (editTurnOverride) return await editTurnOverride(payload)
        const { turn, textVersion, text } = payload
        const cur = getCurTurn(turn)
        if (!cur || cur.textVersion !== textVersion) {
          const err = new Error(`TAVERN_VERSION_CONFLICT: expected ${cur?.textVersion}, got ${textVersion}`)
          err.code = 'TAVERN_VERSION_CONFLICT'
          throw err
        }
        const nv = nextVer('v_edit')
        activeTurns.set(Number(turn), { turn: Number(turn), textVersion: nv, rawText: text })
        return { turn: Number(turn), textVersion: nv, text }
      },
      async readPluginData() {
        return pluginData ? JSON.parse(JSON.stringify(pluginData)) : null
      },
      async savePluginData({ data }) {
        savePluginCalls.push(data)
        pluginData = JSON.parse(JSON.stringify(data))
      },
      async getPluginDataLimits() {
        return { maxBytes: 256 * 1024, legacy: false }
      },
    },
  })

  let dispose = apply(getCtx())

  const restart = () => {
    if (typeof dispose === 'function') dispose()
    handlers.clear()
    turnSections.length = 0
    dispose = apply(getCtx())
  }

  const rollbackTo = (targetTurn) => {
    const t = Number(targetTurn)
    const removed = new Map()
    for (const [num, rec] of [...activeTurns.entries()]) {
      if (num > t) {
        removed.set(num, rec)
        activeTurns.delete(num)
      }
    }
    rollbackStack.push(removed)
    const cur = getCurTurn(t)
    timelineHandler?.({ gameId, kind: 'rollback', turn: t, textVersion: cur?.textVersion })
  }

  const undoRollback = () => {
    const removed = rollbackStack.pop()
    if (!removed) return
    for (const [num, rec] of removed.entries()) {
      activeTurns.set(num, rec)
    }
    const latest = getLatestTurnNum()
    const cur = getCurTurn(latest)
    timelineHandler?.({ gameId, kind: 'undo-rollback', turn: latest, textVersion: cur?.textVersion })
  }

  const regenerateTurn = (turn, newText) => {
    const t = Number(turn)
    for (const num of [...activeTurns.keys()]) {
      if (num > t) activeTurns.delete(num)
    }
    const rec = setTurn(t, newText, nextVer('v_regen'))
    timelineHandler?.({ gameId, kind: 'regenerate', turn: t, textVersion: rec.textVersion })
    return rec
  }

  const manualEditTurn = (turn, newText) => {
    const t = Number(turn)
    const rec = setTurn(t, newText, nextVer('v_manual'))
    timelineHandler?.({ gameId, kind: 'edit', turn: t, textVersion: rec.textVersion })
    return rec
  }

  return {
    gameId,
    handlers,
    turnSections,
    getSettledHandler: () => settledHandler,
    getTimelineHandler: () => timelineHandler,
    getSettingsChangedHandler: () => settingsChangedHandler,
    setTurn,
    getTurn: getCurTurn,
    rollbackTo,
    undoRollback,
    regenerateTurn,
    manualEditTurn,
    restart,
    dispose: () => dispose?.(),
    editCalls,
    saveTurnCalls,
    savePluginCalls,
    llmRequests,
    savedByVersion,
  }
}

function getAllRequestText(req) {
  const parts = [String(req?.system || '')]
  for (const m of req?.messages || []) {
    if (Array.isArray(m.content)) {
      for (const c of m.content) parts.push(String(c?.text || ''))
    } else {
      parts.push(String(m.content || ''))
    }
  }
  if (req?.tools) parts.push(JSON.stringify(req.tools))
  return parts.join('\n')
}

// =====================================================================
// T1 (#1)：跨輪快照與撤銷隔離（模擬向前回查 <= turn 語意）
// =====================================================================
test('T1 (#1)：上一輪快照不可覆蓋當前輪正文，且上一輪已撤銷不影響下一輪結算', async () => {
  const host = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  const t2Orig = '这里的风很冷，他推开木门走了进去。'
  const t2Rec = host.setTurn(2, t2Orig, 'v2_1')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 2, textVersion: t2Rec.textVersion, rawText: t2Orig })
  assert.notEqual(host.getTurn(2).rawText, t2Orig, '第 2 輪應已簡轉繁改寫')

  // 第 3 輪無改寫、無自有存檔（readTurnData 向前回查會拿到第 2 輪！）
  const t3Orig = '屋裡安靜下來，窗外沒有一點風聲。'
  const t3Rec = host.setTurn(3, t3Orig, 'v3_1')
  const rpt3 = await host.handlers.get('dsh-tavern-autoproof/report')({ gameId: host.gameId, turn: 3 })
  assert.equal(rpt3.canUndo, false, '第 3 輪無自有快照時不可顯示可撤銷')
  assert.equal(rpt3.hasSnapshot, false)

  const undo3 = await host.handlers.get('dsh-tavern-autoproof/undo')({ gameId: host.gameId, turn: 3 })
  assert.equal(undo3.ok, false, '第 3 輪不可用第 2 輪快照撤銷')
  assert.equal(host.getTurn(3).rawText, t3Orig, '第 3 輪正文必須保持不變')

  // 若第 2 輪先執行撤銷（標記 reverted），第 3 輪的 onTurnSettled 仍不得被誤跳過
  const host2 = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  const h2t2Orig = '这里的灯很亮，他轻轻关上了门。'
  const h2t2 = host2.setTurn(2, h2t2Orig, 'v2_1')
  await host2.getSettledHandler()({ gameId: host2.gameId, turn: 2, textVersion: h2t2.textVersion, rawText: h2t2Orig })
  const undo2 = await host2.handlers.get('dsh-tavern-autoproof/undo')({ gameId: host2.gameId, turn: 2 })
  assert.equal(undo2.ok, true)

  const h2t3Orig = '这里很安静，窗外的雨已经停了。'
  const h2t3 = host2.setTurn(3, h2t3Orig, 'v3_1')
  await host2.getSettledHandler()({ gameId: host2.gameId, turn: 3, textVersion: h2t3.textVersion, rawText: h2t3Orig })
  assert.ok(host2.getTurn(3).rawText.includes('安靜') && host2.getTurn(3).rawText.includes('已經'), '第 2 輪撤銷鎖定不可誤攔第 3 輪校對')
})

// =====================================================================
// T2 (#1)：手改正文後禁撤銷、重啟後可撤銷、同輪連續校對僅最新快照有效
// =====================================================================
test('T2 (#1)：手改後拒絕撤銷、重啟後版本一致可撤銷、同輪連續校對綁定最新版本', async () => {
  const host = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  const orig = '这里的风很冷，门外站着一个人。'
  const rec = host.setTurn(1, orig, 'v1_1')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 1, textVersion: rec.textVersion, rawText: orig })

  const rptBefore = await host.handlers.get('dsh-tavern-autoproof/report')({ gameId: host.gameId, turn: 1 })
  assert.equal(rptBefore.canUndo, true)

  // 模擬重啟（記憶體清空但宿主保存了同版本快照），仍應可撤銷
  host.restart()
  const rptAfterRestart = await host.handlers.get('dsh-tavern-autoproof/report')({ gameId: host.gameId, turn: 1 })
  assert.equal(rptAfterRestart.canUndo, true, '重啟後版本一致仍應可撤銷')

  // 玩家手動修改正文（版本變化）
  const playerText = '這是玩家自己手動改寫的正文。'
  host.manualEditTurn(1, playerText)
  const rptAfterEdit = await host.handlers.get('dsh-tavern-autoproof/report')({ gameId: host.gameId, turn: 1 })
  assert.equal(rptAfterEdit.canUndo, false, '手改後報告不可顯示可撤銷')

  const undoAfterEdit = await host.handlers.get('dsh-tavern-autoproof/undo')({ gameId: host.gameId, turn: 1 })
  assert.equal(undoAfterEdit.ok, false, '手改後必須拒絕撤銷')
  assert.equal(host.getTurn(1).rawText, playerText)

  // 同輪連續校對：第 1 次寫成 vA，第 2 次寫成 vB，撤銷只還原到 vA 前一刻的原文（即第 2 次輸入）
  const hostC = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  const c1 = hostC.setTurn(1, '这里的风很冷。', 'vc_1')
  await hostC.handlers.get('dsh-tavern-autoproof/proof')({ gameId: hostC.gameId, turn: 1 })
  const afterFirst = hostC.getTurn(1).rawText
  const manualMid = afterFirst + '门外有灯火。'
  hostC.setTurn(1, manualMid, 'vc_mid')
  await hostC.handlers.get('dsh-tavern-autoproof/proof')({ gameId: hostC.gameId, turn: 1 })
  const undoC = await hostC.handlers.get('dsh-tavern-autoproof/undo')({ gameId: hostC.gameId, turn: 1 })
  assert.equal(undoC.ok, true)
  assert.equal(hostC.getTurn(1).rawText, manualMid)
  assert.ok(c1.turn === 1)
})

// =====================================================================
// T3 (S1)：回退後同輪號新正文不得命中舊記憶體快取
// =====================================================================
test('T3 (S1)：從第 3 輪回退至第 2 輪再生成新第 3 輪，不得命中舊第 3 輪快照', async () => {
  const host = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  host.setTurn(2, '第二輪安靜的雨夜。', 'v2_1')
  const t3Old = '这里的旧剧情会被回退。'
  const r3Old = host.setTurn(3, t3Old, 'v3_old')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 3, textVersion: r3Old.textVersion, rawText: t3Old })
  assert.ok(host.getTurn(3).rawText.includes('舊劇情'))

  // 回退到第 2 輪
  host.rollbackTo(2)
  // 重新生成全新的第 3 輪（同輪號 3、不同版本與正文）
  const t3New = '全新的第三輪正文內容，沒有任何錯字。'
  host.setTurn(3, t3New, 'v3_new')
  const rptNew = await host.handlers.get('dsh-tavern-autoproof/report')({ gameId: host.gameId, turn: 3 })
  assert.equal(rptNew.canUndo, false)
  const undoNew = await host.handlers.get('dsh-tavern-autoproof/undo')({ gameId: host.gameId, turn: 3 })
  assert.equal(undoNew.ok, false)
  assert.equal(host.getTurn(3).rawText, t3New)
})

// =====================================================================
// T4 (#2)：NSFW 鄰段上下文零洩漏（前、後、批次退回單段、長段敏感詞在 180 字外）
// =====================================================================
test('T4 (#2)：bypass_local 鄰段上下文絕不帶出已攔截 NSFW 段落（含長段敏感詞截斷邊界）', async () => {
  const token = 'NSFW_LEAK_TOKEN_XYZ'
  const nsfwShort = `這不是錯覺，而是情難自禁，他低頭含住她的乳頭喘息著，${token}。`
  const candA = '這不是他的錯，而是局勢逼人，他站在門口看著冷雨落下。'
  const candB = '這並非挑釁，而是無可奈何的選擇，她收起桌面上的信紙。'
  const filler = '窗外庭院裡的石階被雨水浸透，遠處偶爾傳來幾聲更鼓，屋裡燈影微微搖曳。'.repeat(8)
  const nsfwLongHead = `他伸手觸碰她的陰道，${filler}${token}`

  const scenarios = [
    { name: 'before', text: [nsfwShort, candA].join('\n'), mode: 'single' },
    { name: 'after', text: [candA, nsfwShort].join('\n'), mode: 'single' },
    { name: 'batch-fallback', text: [nsfwShort, candA, candB].join('\n'), mode: 'batch' },
    { name: 'long-head-outside-180', text: [nsfwLongHead, candA].join('\n'), mode: 'single' },
  ]

  for (const sc of scenarios) {
    const host = createDshContractHost({
      settings: { tier2: true, nsfwRouting: 'bypass_local', tier2BatchMode: sc.mode, tier2Concurrency: 1 },
      async *streamFn(req) {
        const user = getAllRequestText(req)
        // 批次模式刻意回空，強制退回單段重修路徑（會使用 contextBefore/contextAfter）
        if (user.includes('【批次局部校對')) {
          yield { type: 'text-delta', text: '' }
          return
        }
        yield { type: 'text-delta', text: '局勢逼人，他沉默站在門口看著冷雨落下。' }
      },
    })
    host.setTurn(1, sc.text, 'v1')
    const rpt = await host.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host.gameId, turn: 1 })
    assert.ok(rpt.nsfwBypassedCount >= 1 || sc.name === 'long-head-outside-180')
    assert.ok(host.llmRequests.length >= 1, `${sc.name}: 應至少送出 1 次安全段請求`)
    for (const req of host.llmRequests) {
      const fullReq = getAllRequestText(req)
      assert.equal(fullReq.includes(token), false, `${sc.name}: 請求不得包含被攔截標記 ${token}`)
    }
  }
})

// =====================================================================
// T5 (#3)：巢狀 Markdown 圍欄、相鄰多保護塊、未閉合保護塊與正常正文
// =====================================================================
test('T5 (#3)：嵌套圍欄不破壞變數塊保護，未閉合塊跳過改寫，正常正文照常校對', () => {
  const nested = [
    '这里的风很冷。',
    '',
    '<UpdateVariable>',
    '```text',
    'note',
    '```',
    '[{"op":"replace","path":"/stat_data/门","value":1}]',
    '</UpdateVariable>',
    '',
    '这是最后一段正文。',
  ].join('\n')

  const parts = editableParts(nested)
  const metaParts = parts.filter((p) => p.kind === 'meta')
  assert.equal(metaParts.length, 1, 'UpdateVariable 必須保持為單一完整 meta 塊')
  assert.ok(metaParts[0].text.includes('/stat_data/门'))

  const off = runOfflineProof(nested, { mode: 'standard', toScript: 'trad' })
  assert.ok(off.finalText.includes('/stat_data/门'), '變數路徑不可簡轉繁')
  assert.ok(off.finalText.includes('"path":"/stat_data/门"'), 'ASCII 雙引號不可被改壞')
  assert.ok(off.finalText.includes('這') && off.finalText.includes('風很冷。'), '保護塊外正常正文仍應簡轉繁')
  assert.ok(off.finalText.includes('這是最後一段正文。'))
  assert.equal(diffProtected(nested, off.finalText), '')

  const mutated = nested.replace('/stat_data/门', '/stat_data/門')
  assert.notEqual(diffProtected(nested, mutated), '', 'diffProtected 必須檢出變數塊內的篡改')

  // 相鄰多個保護塊
  const adjacent = '开头正文。\n<UpdateVariable>\na:"门"\n</UpdateVariable>\n<IzumiEdit>\nb:"里"\n</IzumiEdit>\n结尾正文。'
  const adjParts = editableParts(adjacent).filter((p) => p.kind === 'meta')
  assert.equal(adjParts.length, 2, '相鄰多個保護塊應保持各自獨立')
  const adjOff = runOfflineProof(adjacent, { mode: 'standard', toScript: 'trad' })
  assert.ok(adjOff.finalText.includes('a:"门"') && adjOff.finalText.includes('b:"里"'))
  assert.ok(adjOff.finalText.includes('開頭正文。') && adjOff.finalText.includes('結尾正文。'))

  // 未閉合 <UpdateVariable> 保護其後全部內容，未閉合頂層圍欄亦跳過改寫
  const unclosedTag = '正常开头。\n<UpdateVariable>\n这里的变量不应改动。'
  const unclosedTagOff = runOfflineProof(unclosedTag, { mode: 'standard', toScript: 'trad' })
  assert.ok(unclosedTagOff.finalText.includes('正常開頭。'))
  assert.ok(unclosedTagOff.finalText.includes('这里的变量不应改动。'))

  const unclosedFence = '正常开头。\n```text\n这里的未闭合围栏不应改动。'
  const unclosedFenceOff = runOfflineProof(unclosedFence, { mode: 'standard', toScript: 'trad' })
  assert.ok(unclosedFenceOff.finalText.includes('正常開頭。'))
  assert.ok(unclosedFenceOff.finalText.includes('这里的未闭合围栏不应改动。'))
})

// =====================================================================
// T6 (#4)：回退後已撤銷內容不再注入下輪範本，撤銷回退後只恢復一次
// =====================================================================
test('T6 (#4)：回退後黃金範例不再洩漏，撤銷回退後只恢復一次，手工範例不受影響', async () => {
  const host = createDshContractHost({
    settings: {
      tier2: false,
      script: 'trad',
      sampleAnchorsEnabled: true,
      sampleAnchorsText: '',
    },
  })
  host.setTurn(1, '第一輪：雨停在巷口青石板上，他收起傘走進茶鋪，櫃台後方水壺正冒著白氣。', 'v1_1')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 1, textVersion: 'v1_1', rawText: host.getTurn(1).rawText })
  host.setTurn(2, '第二輪：掌櫃擦淨木桌，推來一碗溫熱薑茶，窗外街燈剛亮起昏黃微光。', 'v2_1')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 2, textVersion: 'v2_1', rawText: host.getTurn(2).rawText })
  const t3Text = '他掀開木櫃底下的舊抽屜，摸到一封折角泛黃的白鷺密函，上頭封蠟還完好無缺。櫃台後方水壺發出輕微的沸騰聲，窗外石板路已經乾得差不多，巷口早點攤正忙著生爐子。他把密函收進口袋，順手替門栓落了鎖，這才提著布袋往街口走去。'
  host.setTurn(3, t3Text, 'v3_1')
  await host.getSettledHandler()({ gameId: host.gameId, turn: 3, textVersion: 'v3_1', rawText: t3Text })

  const hook = host.turnSections[0]
  assert.ok(hook)
  const beforeRollback = await hook.text({ gameId: host.gameId })
  assert.ok(beforeRollback.includes('白鷺密函'), '第 3 輪採收後應注入黃金範例「白鷺密函」')

  // 回退至第 2 輪
  host.rollbackTo(2)
  const afterRollback = await hook.text({ gameId: host.gameId })
  assert.equal(afterRollback.includes('白鷺密函'), false, '回退到第 2 輪後不得再出現「白鷺密函」')

  // 撤銷回退回第 3 輪，應只恢復一次
  host.undoRollback()
  const afterUndoRollback = await hook.text({ gameId: host.gameId })
  const matches = afterUndoRollback.match(/白鷺密函/g) || []
  assert.equal(matches.length, 1, `撤銷回退後「白鷺密函」應只恢復 1 次 (got ${matches.length})`)

  // 重新生成第 3 輪後舊範例應消失
  host.regenerateTurn(3, '全新第三輪：門外雪停了，庭院裡的燈籠安靜晃著。')
  const afterRegen = await hook.text({ gameId: host.gameId })
  assert.equal(afterRegen.includes('白鷺密函'), false, '重生成後不得保留舊第 3 輪範例')

  // 玩家手工匯入範例在回退後必須保持不動
  const manualHost = createDshContractHost({
    settings: {
      tier2: false,
      script: 'trad',
      sampleAnchorsEnabled: true,
      sampleAnchorsText: '青銅羅盤指針在寒夜裡靜靜定格於北，甲板木板被海浪打得發黑，燈塔的光柱每隔十秒掃過濕漉漉的帆索，遠處傳來港口浮標低沉的鈴聲。',
    },
  })
  manualHost.setTurn(1, '第一輪正文。', 'vm_1')
  manualHost.setTurn(2, '第二輪正文。', 'vm_2')
  manualHost.rollbackTo(1)
  const manualInjected = await manualHost.turnSections[0].text({ gameId: manualHost.gameId })
  assert.ok(manualInjected.includes('青銅羅盤指針'), '手工匯入範例不可被回退刪除')
})

// =====================================================================
// T7 (#5)：64 KB 去重裁剪、超限改建議模式、總容量失敗不靜默
// =====================================================================
test('T7 (#5)：20 段 ~4500 字去重裁剪可持久化重啟撤銷；原文超 64 KB 僅展示建議；容量耗盡標記僅本次會話', async () => {
  // (a) 20 段 ~4,500 字（含簡轉繁改動）
  const baseLine = '这里的廊下灯影摇晃，窗外冷雨敲打青瓦，屋里几名伙计和掌柜都在静静等候消息，案头茶盏早已凉透，门外脚步声却迟迟没有停歇，远处街巷传来低沉更鼓，石阶被雨水浸透得泛出微光，众人都明白天亮之前必须拿出一个妥善安排，谁也没有先开口说话，只是默默整理手边的账册与灯笼，连檐角水滴落入陶缸的声音都听得格外清楚。'
  const lines20 = Array.from({ length: 20 }, (_, i) => `第${i + 1}段：${baseLine}`).join('\n')
  assert.ok(lines20.length > 3000)

  const host = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  host.setTurn(1, lines20, 'v1')
  const rpt = await host.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host.gameId, turn: 1 })
  assert.equal(rpt.writeOk, true)
  assert.equal(rpt.snapshotPersisted, true, '去重裁剪後應成功保存至 64 KB 宿主限制內')
  assert.equal(rpt.sessionOnlyUndo, false)
  const savedPayload = host.saveTurnCalls.at(-1)?.data
  assert.ok(savedPayload)
  assert.equal(savedPayload.snapshot.diffs, undefined, 'snapshot 內不應重複保存 diffs')
  assert.ok(utf8ByteLength(JSON.stringify(savedPayload)) <= 64 * 1024)

  host.restart()
  const undoAfterRestart = await host.handlers.get('dsh-tavern-autoproof/undo')({ gameId: host.gameId, turn: 1 })
  assert.equal(undoAfterRestart.ok, true)
  assert.equal(host.getTurn(1).rawText, lines20)

  // (b) 單輪原文 > 64 KB：不呼叫 editTurn，改標 suggestionOnly
  const hugeLine = '这里的灯火很亮。' + '夜色微涼，屋內燈影靜靜搖晃。'.repeat(2000)
  assert.ok(utf8ByteLength(hugeLine) > 64 * 1024)
  const hugeHost = createDshContractHost({ settings: { tier2: false, script: 'trad' } })
  hugeHost.setTurn(1, hugeLine, 'vh_1')
  const hugeRpt = await hugeHost.handlers.get('dsh-tavern-autoproof/proof')({ gameId: hugeHost.gameId, turn: 1 })
  assert.equal(hugeHost.editCalls.length, 0, '原文快照超 64 KB 時不應呼叫 editTurn')
  assert.equal(hugeRpt.suggestionOnly, true)
  assert.equal(hugeRpt.canUndo, false)
  assert.equal(hugeRpt.snapshotPersisted, false)
  assert.ok(hugeRpt.note.includes('建議'))

  // (c) 模擬總容量耗盡導致 saveTurnData 失敗：不靜默，明確標示僅本次會話可還原
  const quotaHost = createDshContractHost({
    settings: { tier2: false, script: 'trad' },
    maxTotalBytes: 100,
  })
  quotaHost.setTurn(1, '这里的风很冷，他推开木门走进屋里。', 'vq_1')
  const qRpt = await quotaHost.handlers.get('dsh-tavern-autoproof/proof')({ gameId: quotaHost.gameId, turn: 1 })
  assert.equal(qRpt.writeOk, true)
  assert.equal(qRpt.snapshotPersisted, false)
  assert.equal(qRpt.sessionOnlyUndo, true)
  assert.ok(qRpt.note.includes('僅本次會話可還原'))
  assert.ok(qRpt.saveTurnDataError)
})

// =====================================================================
// T8 (#7)：致命錯誤立即關閉佇列，不再放行後續排隊請求
// =====================================================================
test('T8 (#7)：單段模式並發 1 首請求 401 僅發出 1 次；並發 2 首請求致命錯誤不新增請求', async () => {
  const lines = Array.from({ length: 6 }, (_, i) => `這不是第${i + 1}段，而是必須修正的敘事結構與動作描寫。`).join('\n')

  let calls1 = 0
  const host1 = createDshContractHost({
    settings: { tier2: true, tier2BatchMode: 'single', tier2Concurrency: 1 },
    async *streamFn() {
      calls1 += 1
      throw Object.assign(new Error('401 Unauthorized'), { status: 401 })
    },
  })
  host1.setTurn(1, lines, 'v1')
  const rpt1 = await host1.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host1.gameId, turn: 1 })
  assert.equal(calls1, 1, `並發 1 遇 401 必須只發出 1 次請求 (got ${calls1})`)
  assert.equal(rpt1.tier2.errorCode, 'AUTH_FAILED')

  for (const [status, msg, code] of [
    [401, '401 Unauthorized', 'AUTH_FAILED'],
    [402, '402 insufficient quota', 'QUOTA_EXCEEDED'],
    [404, '404 model not found', 'MODEL_GONE'],
  ]) {
    let calls2 = 0
    const host2 = createDshContractHost({
      settings: { tier2: true, tier2BatchMode: 'single', tier2Concurrency: 2 },
      async *streamFn() {
        calls2 += 1
        throw Object.assign(new Error(msg), { status })
      },
    })
    host2.setTurn(1, lines, 'v1')
    const rpt2 = await host2.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host2.gameId, turn: 1 })
    assert.ok(calls2 <= 2, `${code}: 並發 2 遇致命錯誤後不得再新增請求 (got ${calls2})`)
    assert.equal(rpt2.tier2.errorCode, code)
  }
})

// =====================================================================
// T9 (#8)：429 退避統一約束已排隊與新入隊任務（可控時鐘 + 端對端）
// =====================================================================
test('T9 (#8)：createConcurrencyGate 假時鐘冷卻期零放行、單計時器、取消不重複喚醒；端對端並發 1 延後重試', async () => {
  let fakeNow = 1000
  let timerSeq = 0
  const timers = new Map()
  const fakeSetTimer = (fn, ms) => {
    const id = ++timerSeq
    timers.set(id, { fn, due: fakeNow + ms })
    return id
  }
  const fakeClearTimer = (id) => {
    timers.delete(id)
  }
  const gate = createConcurrencyGate({
    maxInFlight: 1,
    now: () => fakeNow,
    setTimer: fakeSetTimer,
    clearTimer: fakeClearTimer,
    random: () => 0,
  })

  const started = []
  const runTask = (label, should429 = false) => gate.run(async () => {
    started.push({ label, at: fakeNow })
    if (should429) {
      throw Object.assign(new Error('429'), { status: 429 })
    }
    return label
  }, {
    onError(err) {
      if (err.status === 429) gate.onRateLimit(1)
    },
  })

  const p1 = runTask('t1', true).catch(() => '429')
  const p2 = runTask('t2')
  const p3 = runTask('t3')
  await p1
  assert.equal(started.length, 1, '冷卻期間不得放行已排隊的 t2/t3')
  assert.equal(timers.size, 1, '冷卻期間只應安排 1 個喚醒計時器')

  // 推進到冷卻期內（未滿 80ms）
  fakeNow = 1040
  assert.equal(started.length, 1)

  // 推進至到期觸發喚醒
  fakeNow = 1080
  const dueTimer = [...timers.values()][0]
  timers.clear()
  dueTimer.fn()
  await p2
  await p3
  assert.equal(started.length, 3)
  assert.ok(started[1].at >= 1080)

  // 取消後計時器必須清除且不再喚醒
  const p4 = gate.run(async () => { throw Object.assign(new Error('429'), { status: 429 }) }, {
    onError() { gate.onRateLimit(1) },
  }).catch(() => '429')
  const p5 = gate.run(async () => 'never').catch((e) => e.name)
  await p4
  assert.equal(timers.size, 1)
  gate.abort(new Error('cancel-test'))
  assert.equal(timers.size, 0, 'abort 後必須清理待觸發計時器')
  assert.equal(await p5, 'Error')

  // 端對端：單段 6 候選、並發 1、首請求 429 -> 第 2 個請求啟動時間必須晚於退避期
  const lines = Array.from({ length: 6 }, (_, i) => `這不是第${i + 1}段，而是必須修正的敘事結構與動作描寫。`).join('\n')
  const startTimes = []
  let reqCount = 0
  const host = createDshContractHost({
    settings: { tier2: true, tier2BatchMode: 'single', tier2Concurrency: 1 },
    async *streamFn() {
      reqCount += 1
      startTimes.push(Date.now())
      if (reqCount === 1) throw Object.assign(new Error('429 Too Many Requests'), { status: 429 })
      yield { type: 'text-delta', text: '這是經過自然改寫的敘事句子與動作描寫。' }
    },
  })
  host.setTurn(1, lines, 'v1')
  await host.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host.gameId, turn: 1 })
  assert.ok(startTimes.length >= 2)
  assert.ok((startTimes[1] - startTimes[0]) >= 70, `429 後第 2 次請求應受退避約束 (delta=${startTimes[1] - startTimes[0]}ms)`)
})

// =====================================================================
// T10 (#9)：卸載後即使底層忽略 signal，也不得再提交任何寫回
// =====================================================================
test('T10 (#9)：串流中途卸載插件，恢復後忽略 signal 吐正文仍零寫回', async () => {
  let resumeStream = null
  let streamStarted = null
  const startedPromise = new Promise((r) => { streamStarted = r })

  const host = createDshContractHost({
    settings: { tier2: true, tier2BatchMode: 'single', tier2Concurrency: 1 },
    async *streamFn() {
      streamStarted()
      await new Promise((r) => { resumeStream = r })
      // 故意忽略 signal，強行輸出修改後正文
      yield { type: 'text-delta', text: '這場變故實在無奈，他靜靜站在門前看著窗外雨絲。' }
    },
  })
  const orig = '這不是他的錯，而是局勢逼人，他靜靜站在門前看著窗外雨絲。'
  host.setTurn(1, orig, 'v1')
  const job = host.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host.gameId, turn: 1 })
  await startedPromise

  // 立即卸載插件，重置卸載前歷史儲存計數後再恢復串流
  host.dispose()
  const editBefore = host.editCalls.length
  const saveTurnBefore = host.saveTurnCalls.length
  const savePluginBefore = host.savePluginCalls.length
  resumeStream()
  await job.catch(() => {})

  assert.equal(host.editCalls.length, editBefore, '卸載後 editTurn 呼叫數必須為 0')
  assert.equal(host.saveTurnCalls.length, saveTurnBefore, '卸載後 saveTurnData 呼叫數必須為 0')
  assert.equal(host.savePluginCalls.length, savePluginBefore, '卸載後 savePluginData 呼叫數必須為 0')
})

// =====================================================================
// T11 (#10)：白名單在純本地精修與 Tier 2 均嚴格保留原文
// =====================================================================
test('T11 (#10)：白名單在局部精修與 Tier 2 均受保護，不被誤刪或調序', async () => {
  const input = '她不由自主地後退了半步，心中湧起一絲難以言喻的恐懼。'
  const out = surgicalPolishParagraph(input, 'standard', { whitelist: ['不由自主地'] })
  assert.ok(out.includes('不由自主地後退了半步'), `白名單短語必須保留 (got: ${out})`)
  assert.ok(!out.includes('難以言喻的'), '非白名單病灶仍應正常精簡')

  const host = createDshContractHost({
    settings: { tier2: false, script: 'trad', styleWhitelist: '不由自主地' },
  })
  host.setTurn(1, input, 'v1')
  await host.handlers.get('dsh-tavern-autoproof/proof')({ gameId: host.gameId, turn: 1 })
  assert.ok(host.getTurn(1).rawText.includes('不由自主地'))

  const wl = ['不由自主地', '輕輕地']
  const origWl = '她不由自主地後退半步，輕輕地關上門。'
  assert.equal(
    validateTier2Rewrite(origWl, '她後退半步，輕輕地關上門。', 'strict', { whitelist: wl }).reason,
    'whitelist-phrase-altered'
  )
  assert.equal(
    validateTier2Rewrite(origWl, '她輕輕地後退半步，不由自主地關上門。', 'strict', { whitelist: wl }).reason,
    'whitelist-phrase-altered'
  )
  assert.equal(
    validateTier2Rewrite(origWl, '她不由自主地退了半步，輕輕地帶上門。', 'strict', { whitelist: wl }).ok,
    true
  )
})

// =====================================================================
// T12 (#11)：嚴格數字保真攔截新增、互換、刪除與改 1，放行正常語序與中文數字
// =====================================================================
test('T12 (#11)：嚴格數字檢查完整涵蓋新增、互換、刪除、改 1、語序調整與中文數字', () => {
  const orig = '倉庫裡還剩3箱藥、8箱水，夠撐一週。'
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩4箱藥、8箱水，夠撐一週。', 'strict').ok, false)
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩8箱藥、3箱水，夠撐一週。', 'strict').ok, false)
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩藥、水，夠撐一週。', 'strict').ok, false)
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩1箱藥、8箱水，夠撐一週。', 'strict').ok, false)

  // 正常語序調整與等值中文數字應通過
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩8箱水和3箱藥，夠撐一週。', 'strict').ok, true)
  assert.equal(validateTier2Rewrite(orig, '倉庫裡還剩三箱藥、八箱水，夠撐一週。', 'strict').ok, true)
})
