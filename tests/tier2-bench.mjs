import fs from 'node:fs'
import path from 'node:path'
import { apply } from '../index.mjs'
import { calcAiConcentration } from '../lib/local-rules.mjs'

const BASELINE_PATH = 'C:\\Users\\evilLA\\.gemini\\antigravity\\brain\\5d0280cb-6523-4910-abb8-60dac4c6f450\\scratch\\tier2-bench-baseline.json'
const SCALE = 1 / 40 // 1000ms simulated = 25ms real time

function sleepScaled(ms) {
  if (!ms || ms <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, Math.max(1, Math.round(ms * SCALE))))
}

const PROFILES = {
  qwen38_high_think: {
    label: 'Qwen 3.8 Flash (思考高)',
    model: 'qwen3.8-flash',
    reasoningEffort: 'high',
    ttftMs: 500,
    reasoningMs: 3800,
    decodeCharsPerSec: 110,
    maxConcurrent: 99,
  },
  flash_fast: {
    label: 'Flash 輕量 (無思考)',
    model: 'gemini-3-flash',
    reasoningEffort: '',
    ttftMs: 550,
    reasoningMs: 0,
    decodeCharsPerSec: 95,
    maxConcurrent: 99,
  },
  standard_slow_decode: {
    label: '標準通用模型 (慢解碼)',
    model: 'deepseek-chat',
    reasoningEffort: '',
    ttftMs: 1200,
    reasoningMs: 0,
    decodeCharsPerSec: 36,
    maxConcurrent: 99,
  },
  rate_limited_rpm3: {
    label: '限流通道 (並發<=3, 429)',
    model: 'qwen3.8-flash',
    reasoningEffort: 'low',
    ttftMs: 700,
    reasoningMs: 600,
    decodeCharsPerSec: 65,
    maxConcurrent: 3,
  },
}

const SAMPLE_PAIRS = [
  {
    bad: '屋裡的燈還亮著，窗外雨聲細碎，這不是他的錯，而是局勢逼人，他點了點頭，點頭的幅度極小，眼神深處似乎藏著某種說不清的東西。',
    good: '屋裡的燈還亮著，窗外雨聲細碎，局勢實在逼人，他極輕地點了下頭，眼底沉得讓人看不透。',
  },
  {
    bad: '她走到桌邊拿起青瓷茶杯看了一眼，再放回原處。這並非挑釁，而是無可奈何的試探，對於她來說，這筆帳早晚要算清。',
    good: '她走到桌邊拿起青瓷茶杯看了一眼便放回原處。這番試探實屬無奈，當年的恩怨她早晚要討個說法。',
  },
  {
    bad: '他扯了扯嘴角，說得對，可話不是這麼說的。「這不是我們能決定的，」他語氣很平，手指敲了敲桌面，「你必須明白，別無選擇。」',
    good: '他扯了扯嘴角，話卻不這麼說。「這事由不得我們挑，」他放低聲音敲了敲桌面，「眼下只能照這條路走。」',
  },
  {
    bad: '門外的寒風一陣一陣地吹進走廊，衣角掃過門檻。他瞧不出她的心思，也不打算瞧，只是靜靜站在原地沒有再回頭看一眼。',
    good: '門外的寒風吹進走廊，衣角掃過門檻。他摸不準她的心思，也沒再多問，只是靜靜站在原地轉身離開。',
  },
  {
    bad: '對於這件事而言，在雙方交涉的過程中，他們進行了討論並加以說明，最終做出決定把條件再壓低三分，表面客氣得過分。',
    good: '他們在交涉時反覆商量並說明原委，最終決定把條件再讓出一截，表面仍顯得十分客套。',
  },
  {
    bad: '這人向來先笑臉迎人，轉身才開口要價。屋裡那股壓不住的氣息慢慢散開，他站著，站到腳底發麻，卻依舊盯著對方的眼睛。',
    good: '這人見面總先笑臉寒暄，真談條件時半點不讓。屋裡沉悶的壓迫感慢慢散開，他站得腳底發麻，卻依舊盯著對方的眼睛。',
  },
  {
    bad: '自那以後，大量物資往宅裡送，這一關竟也轉眼熬了過去。她站在廊下想著，這不是結束，而是新的開始，往後人情帳最難還。',
    good: '入冬後大量物資往宅裡送，最難那陣風波總算穩了下來。她站在廊下心想，往後還有一場硬仗，欠下的人情往來最難回報。',
  },
  {
    bad: '街邊的雨絲一條一條往下落，巷口的燈火一盞一盞亮起來。他看著雨幕，他聽著風聲，他想著明天的盤算，心裡突然多了一絲煩躁。',
    good: '街邊的雨絲斜斜往下落，巷口燈火陸續亮起來。他站在廊下看雨聽風，心裡盤算明天的差事，莫名添了幾分煩躁。',
  },
  {
    bad: '這不是單純的意外，而是有人在背後推波助瀾。他摸了摸口袋裡的銅鑰匙，摸得指節泛白，以一種近乎冷漠的方式把話咽了回去。',
    good: '這場風波背後有人推波助瀾。他攥緊口袋裡的銅鑰匙，硬生生把到嘴邊的話嚥了回去。',
  },
  {
    bad: '她走進偏廳拉開椅子坐下，把信封擺在桌上再往回推了半尺。「我只說兩個字：不行。」她語氣冷淡三分，眼裡閃過一絲不易察覺的嘲弄。',
    good: '她走進偏廳拉開椅子坐下，把信封推回對面：「不成。」她臉色冷淡，眼底閃過些許嘲弄。',
  },
  {
    bad: '那不是怕，是顧忌。他見過三回這張臉，每一次都不由自主地想往後退，可身體卻紋絲不動，嘴角勾起一抹極淺的弧度。',
    good: '那並非畏懼，只是有所顧忌。他見過幾回這張臉，心裡本能想避開，腳下卻穩穩釘在原地，唇邊浮起點淺笑。',
  },
  {
    bad: '夜色一點一點沉下來，燭火一晃一晃地跳動。這番舉動暴露了他內心的動搖，他沒有再說第二句話，只是沉默地收拾起桌上的卷宗。',
    good: '夜色漸漸沉下來，燭火跟著風晃動。他沒再多說什麼，只是沉默地收拾起桌上的卷宗。',
  },
  {
    bad: '這筆舊帳在兩人之間橫了三年，如今一筆也不算顯得太過刻意。她低頭看著茶盞，彷彿在權衡某種比誰都快的算計。',
    good: '這樁舊怨在兩人之間橫了三年，如今想輕輕揭過反倒顯得刻意。她低頭看著茶盞，彷彿在權衡對方的來意。',
  },
  {
    bad: '他推門進來脫下披風掛上衣架，回頭掃了一眼窗邊再走近書案。當他走到案前時，發現紙條上寫著：「別問我，你猜猜看。」',
    good: '他推門進來掛好披風，掃了眼窗邊走近書案，走到案前便見紙條上寫著：「別多問，自己想。」',
  },
  {
    bad: '這不是寬容，而是徹底的冷漠。她聞聲抬起頭，見狀頓時心頭一緊，那種說不清的感覺再度湧上心頭，讓她差點維持不住面上的平靜。',
    good: '這算不上寬容，分明是徹底的冷漠。她聽到動靜抬起頭，心底猛地一沉，那股沉悶感再度湧上來，叫她差點維持不住平靜。',
  },
  {
    bad: '對於這批貨物而言，在沒有確鑿證據的情況下，他做出了不予追究的決定，只是比平時更客氣三分，這讓人心裡反而更發毛。',
    good: '手頭沒有確鑿證據，他決定暫不追究這批貨物，只是態度比平時更客氣了些，反倒叫人心裡發毛。',
  },
  {
    bad: '他伸手拉住門框，拉得木頭咯吱作響，再鬆開手轉過身。「問題並不在於錢，」他停頓一下，接著說道，「你永遠不會懂這其中的分寸。」',
    good: '他一把扣住門框捏得木頭咯吱作響，隨即鬆手轉過身：「這不是錢的事，裡頭的分寸講也講不明白。」',
  },
  {
    bad: '這不是運氣，而是長期累積的結果。他們又進行了一番商議，對於後續安排而言顯然已成定局，彼此都沒再多費唇舌。',
    good: '這回能成靠的是長期累積的底子。他們又商議了幾句，後續安排已成定局，彼此都沒再多費唇舌。',
  },
]

const NSFW_PAIRS = [
  {
    bad: '這不是誰的錯，而是情難自禁，他不由自主地含住她的乳頭，一絲難以言喻的熱意順著陰道漫開，動作慢得過分。',
    good: '情動難抑，他俯身吻上她胸口，滾燙的觸感一路蔓延開來，呼吸頓時沉了下去。',
  },
  {
    bad: '這並非強迫，而是彼此默許的放縱，他伸手揉弄她的陰蒂，她忍不住輕輕喘息，一陣一陣的熱浪湧上來。',
    good: '兩人呼吸交纏，他指尖輕撫過敏感處，她喉間溢出一聲低喘，整個人貼進他懷裡。',
  },
]

function buildLongText(count, { skewLong = false, includeNsfw = 0 } = {}) {
  const lines = []
  for (let i = 0; i < count; i++) {
    let base = SAMPLE_PAIRS[i % SAMPLE_PAIRS.length].bad
    if (skewLong && i < 2) {
      base = base + ' ' + SAMPLE_PAIRS[(i + 3) % SAMPLE_PAIRS.length].bad + ' ' + SAMPLE_PAIRS[(i + 5) % SAMPLE_PAIRS.length].bad
    }
    lines.push(base)
  }
  for (let j = 0; j < includeNsfw; j++) {
    lines.push(NSFW_PAIRS[j % NSFW_PAIRS.length].bad)
  }
  return lines.join('\n')
}

function findRewriteForContent(segText) {
  const clean = segText.replace(/^（[^）]+）\n/, '').trim()
  for (const p of [...SAMPLE_PAIRS, ...NSFW_PAIRS]) {
    if (clean.includes(p.bad.slice(0, 12))) return p.good
  }
  return clean
    .replace(/不是([^，。]{1,12})[，,]而是/g, '並非$1，實則是')
    .replace(/不由自主地/g, '')
    .replace(/這不是/g, '這並非')
}

function parseBatchSegmentsFromPrompt(userText) {
  const re = /(?:^|\n)(?:<<<SEG_(\d+)>>>|\[(\d+)\])\n（[^\n]*）\n([\s\S]*?)(?=\n\n(?:<<<SEG_\d+>>>|\[\d+\])\n|$)/g
  const items = []
  let m
  while ((m = re.exec(userText)) !== null) {
    items.push({
      num: Number(m[1] || m[2]),
      isSentinel: Boolean(m[1]),
      content: m[3].trim(),
    })
  }
  return items
}

async function runScenario(profileKey, scenario) {
  const prof = PROFILES[profileKey]
  const handlers = new Map()
  let curText = scenario.text
  let curVer = 'v1'
  let active = 0
  let peakActive = 0
  let rawCalls = 0
  let rateLimitedHits = 0

  const mockCtx = {
    _disableLog: true,
    llm: {
      async prepareCall(cfg, signal) {
        await sleepScaled(2)
        return {
          config: { ...cfg },
          async *stream(req) {
            rawCalls += 1
            active += 1
            if (active > peakActive) peakActive = active
            try {
              if (active > prof.maxConcurrent) {
                rateLimitedHits += 1
                await sleepScaled(120)
                throw Object.assign(new Error('429 Too Many Requests: rate limit exceeded'), { status: 429 })
              }

              const msg0 = req?.messages?.[0]?.content
              const userText = Array.isArray(msg0)
                ? msg0.map((p) => p?.text || '').join('')
                : String(msg0 || '')
              const isBatch = userText.includes('【批次局部校對')

              await sleepScaled(prof.ttftMs)
              if (signal?.aborted) throw signal.reason || new Error('aborted')

              if (scenario.fatalError) {
                throw Object.assign(new Error('402 insufficient quota'), { status: 402 })
              }
              if (scenario.toolUnsupported && Array.isArray(req.tools) && req.tools.length > 0) {
                throw new Error('tools is not supported by this provider')
              }

              if (prof.reasoningMs > 0) {
                const steps = 3
                for (let s = 0; s < steps; s++) {
                  if (signal?.aborted) throw signal.reason || new Error('aborted')
                  await sleepScaled(prof.reasoningMs / steps)
                  yield { type: 'reasoning-delta', text: '思考分析中...' }
                }
              }

              if (isBatch) {
                const items = parseBatchSegmentsFromPrompt(userText)
                for (let idx = 0; idx < items.length; idx++) {
                  if (signal?.aborted) throw signal.reason || new Error('aborted')
                  const it = items[idx]
                  const prefix = idx > 0 ? '\n\n' : ''
                  const marker = it.isSentinel ? `<<<SEG_${it.num}>>>` : `[${it.num}]`
                  let outBody = findRewriteForContent(it.content)
                  if (scenario.lazyBatch && (it.num === 2 || it.num === 7)) {
                    outBody = it.content
                  }
                  const segOut = `${prefix}${marker}\n${outBody}`
                  const chunkDelay = (segOut.length / prof.decodeCharsPerSec) * 1000
                  await sleepScaled(chunkDelay)
                  yield { type: 'text-delta', text: segOut }
                }
              } else {
                const match = userText.match(/【本段原文】\n\n([\s\S]*?)(?:\n\n【後文|$)/)
                const origSeg = match ? match[1].trim() : ''
                const outBody = findRewriteForContent(origSeg)
                const chunkDelay = (outBody.length / prof.decodeCharsPerSec) * 1000
                await sleepScaled(chunkDelay)
                yield { type: 'text-delta', text: outBody }
              }
            } finally {
              active -= 1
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
      async backgroundModel() {
        return {
          provider: 'mock',
          model: prof.model,
          ...(prof.reasoningEffort ? { reasoningEffort: prof.reasoningEffort } : {}),
        }
      },
      async getGameSettings() {
        return {
          enabled: true,
          tier2: true,
          mode: scenario.mode || 'standard',
          script: 'trad',
          nsfwRouting: scenario.nsfwRouting || 'bypass_local',
          tier2Route: scenario.tier2Route || 'text',
          bestOfN: scenario.bestOfN || '1',
          tier2BatchMode: 'batch',
          metaLeakGuard: 'clean',
          preCleanFillers: true,
          targetedFeedback: true,
          contrastiveExemplars: true,
          hallucinationGuard: 'strict',
        }
      },
      async getCard() { return { name: '基準測試角色', description: '繁體敘事測試。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) {
        curText = text
        curVer = 'v2'
        return { textVersion: curVer, text }
      },
    },
  }

  apply(mockCtx)
  const beforeScore = calcAiConcentration(scenario.text).score
  const t0 = performance.now()
  const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: `bench-${profileKey}-${scenario.id}`, turn: 1 })
  const realMs = performance.now() - t0
  const afterScore = calcAiConcentration(curText).score

  return {
    profile: profileKey,
    scenario: scenario.id,
    simWallMs: Math.round(realMs / SCALE),
    rawCalls,
    peakActive,
    rateLimitedHits,
    batchCalls: rpt.tier2?.batchCalls || 0,
    fallbackSingles: rpt.tier2?.fallbackSingles || 0,
    promptChars: rpt.tier2?.timing?.totalPromptChars || 0,
    outputChars: rpt.tier2?.timing?.totalOutputChars || 0,
    targetedSpans: rpt.tier2?.targetedSpans || 0,
    spansFixed: rpt.tier2?.spansFixed || 0,
    changed: rpt.tier2?.changed || 0,
    concDrop: Number((beforeScore - afterScore).toFixed(3)),
    errorCode: rpt.tier2?.errorCode || '',
  }
}

const SCENARIOS = [
  { id: 'std_12seg_mixed', text: buildLongText(12, { skewLong: true }), mode: 'standard' },
  { id: 'skew_6seg', text: buildLongText(6), mode: 'standard' },
  { id: 'agg_18seg', text: buildLongText(18), mode: 'aggressive' },
  { id: 'lazy_fallback_20pct', text: buildLongText(10), mode: 'standard', lazyBatch: true },
  { id: 'tool_unsupported', text: buildLongText(8), mode: 'standard', tier2Route: 'tool_then_text', toolUnsupported: true },
  { id: 'fatal_quota_err', text: buildLongText(10), mode: 'standard', fatalError: true },
  { id: 'nsfw_send_all', text: buildLongText(8, { includeNsfw: 2 }), mode: 'standard', nsfwRouting: 'send_all' },
  { id: 'smart2_mixed', text: buildLongText(10, { skewLong: true }), mode: 'standard', bestOfN: 'smart_2' },
]

async function main() {
  const args = new Set(process.argv.slice(2))
  const saveBaseline = args.has('--save-baseline')
  const compare = args.has('--compare')

  const profileKeys = Object.keys(PROFILES)
  const results = []
  for (const pk of profileKeys) {
    for (const sc of SCENARIOS) {
      results.push(await runScenario(pk, sc))
    }
  }

  let baselineMap = null
  if (compare && fs.existsSync(BASELINE_PATH)) {
    const baseData = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
    baselineMap = new Map(baseData.results.map(r => [`${r.profile}:${r.scenario}`, r]))
  }

  console.log('\n=== Tier 2 Benchmark Results (Simulated Wall Time) ===')
  for (const r of results) {
    const base = baselineMap?.get(`${r.profile}:${r.scenario}`)
    const deltaStr = base
      ? ` | vsBase: ${(((r.simWallMs - base.simWallMs) / Math.max(1, base.simWallMs)) * 100).toFixed(1)}% time, calls ${base.rawCalls}->${r.rawCalls}, tokIn ${(((r.promptChars - base.promptChars) / Math.max(1, base.promptChars)) * 100).toFixed(1)}%`
      : ''
    console.log(
      `${r.profile.padEnd(20)} | ${r.scenario.padEnd(20)} | ${String(r.simWallMs).padStart(6)}ms | calls=${String(r.rawCalls).padStart(2)} fb=${r.fallbackSingles} peak=${r.peakActive} 429=${r.rateLimitedHits} | in=${String(r.promptChars).padStart(5)} out=${String(r.outputChars).padStart(4)} | fixed=${r.spansFixed}/${r.targetedSpans} drop=${r.concDrop}${deltaStr}`
    )
  }

  if (baselineMap) {
    console.log('\n=== Summary by Profile ===')
    for (const pk of profileKeys) {
      const curRows = results.filter(r => r.profile === pk)
      const baseRows = curRows.map(r => baselineMap.get(`${pk}:${r.scenario}`)).filter(Boolean)
      const curTotal = curRows.reduce((s, r) => s + r.simWallMs, 0)
      const baseTotal = baseRows.reduce((s, r) => s + r.simWallMs, 0)
      const curIn = curRows.reduce((s, r) => s + r.promptChars, 0)
      const baseIn = baseRows.reduce((s, r) => s + r.promptChars, 0)
      const speedupPct = (((baseTotal - curTotal) / Math.max(1, baseTotal)) * 100).toFixed(1)
      const tokDeltaPct = (((curIn - baseIn) / Math.max(1, baseIn)) * 100).toFixed(1)
      console.log(`${pk.padEnd(20)}: total ${baseTotal}ms -> ${curTotal}ms (${speedupPct}% faster) | promptChars ${tokDeltaPct}%`)
    }
  }

  if (saveBaseline) {
    fs.mkdirSync(path.dirname(BASELINE_PATH), { recursive: true })
    fs.writeFileSync(BASELINE_PATH, JSON.stringify({ savedAt: new Date().toISOString(), results }, null, 2))
    console.log(`\nSaved baseline to ${BASELINE_PATH}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
