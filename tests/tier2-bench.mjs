import fs from 'node:fs'
import path from 'node:path'
import { apply } from '../index.mjs'
import { calcAiConcentration } from '../lib/local-rules.mjs'

const BASELINE_PATH = process.env.TIER2_BENCH_BASELINE || path.join(path.dirname(new URL(import.meta.url).pathname), '.tier2-bench-baseline.json')
const SCALE = 1 / 20 // 1000ms simulated = 50ms real time (reduces Windows 15.6ms timer jitter)

function sleepScaled(ms) {
  if (!ms || ms <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, Math.max(1, Math.round(ms * SCALE))))
}

const PROFILES = {
  deepseek_v41_flash_live: {
    label: 'DeepSeek V4.1 Flash (實戰 proof.log 校準)',
    model: 'deepseek/deepseek-v4.1-flash-1214-uncensored:thinking',
    reasoningEffort: 'high',
    ttftMs: 4500,
    reasoningMsByEffort: { high: 15000, xhigh: 18000, medium: 3800, low: 1200, '': 1200 },
    decodeCharsPerSec: 95,
    maxConcurrent: 99,
  },
  qwen38_high_think: {
    label: 'Qwen 3.8 Flash (思考高)',
    model: 'qwen3.8-flash',
    reasoningEffort: 'high',
    ttftMs: 500,
    reasoningMsByEffort: { high: 3800, medium: 1600, low: 600, '': 3800 },
    decodeCharsPerSec: 110,
    maxConcurrent: 99,
  },
  flash_fast: {
    label: 'Flash 輕量 (無思考)',
    model: 'gemini-3-flash',
    reasoningEffort: '',
    ttftMs: 550,
    reasoningMsByEffort: { '': 0, low: 0, medium: 0, high: 0 },
    decodeCharsPerSec: 95,
    maxConcurrent: 99,
  },
  rate_limited_rpm3: {
    label: '限流通道 (並發<=3, 429)',
    model: 'qwen3.8-flash',
    reasoningEffort: 'low',
    ttftMs: 700,
    reasoningMsByEffort: { low: 600, medium: 1000, high: 2000, '': 600 },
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
]

const LONG_WINDOW_TURN = [
  '窗外的雪粒子細碎敲打著玻璃，室內壁爐裡的松木偶爾爆出一星輕響，桌上的象牙色瓷杯還冒著淡淡熱氣，琥珀色的茶湯裡浮著兩片乾柑橘。這不是單純的寒意，而是她早已預料到的冷漠。她把毛織披肩往肩頭攏了半寸，指腹貼著微涼的木紋劃過一道舊裂縫，始終沒有急著先開口打斷這份安靜。',
  '廊下掛著的黃銅風鈴在穿堂風裡發出清脆聲響，遠處巷口的路燈一盞一盞亮了起來，把積雪映成淡青色。那道目光不像在看同行，更像在打量一件快報廢的零件。她收好摺疊好的舊地圖，拉開側門走進暮色裡，腳底踩在薄雪上發出咯吱咯吱的響聲。',
  '會議長桌的另一端鋪滿了泛黃的建築藍圖，角落那台舊檯燈把牆面照得暖黃，空氣裡浮著一點乾燥的紙張氣味。這不僅僅是一次試探，更是一場無聲的宣戰。她伸手把滑落的鉛筆推回筆記本旁，抬手看了一眼腕錶，確認距離下一班電車還有十二分鐘。',
  '書架最底層整齊碼著十幾冊線裝筆記，窗台上的薄荷盆栽被昨晚的雨水洗得發亮，葉片上還掛著幾顆細小水珠。話音剛落，整間偏廳突然安靜了下來。她端起茶壺給自己倒了半杯溫水，指節沿著杯壁緩緩轉了半圈，眼神始終沒有移開對面的木門。',
  '碼頭剛退潮，木樁上掛著幾串濕淋淋的海帶，遠方貨輪的汽笛聲低低地傳過水面，潮氣混著鹹味撲在臉上。整座庭院都被這股窒息的沉默所籠罩，連蟲鳴都停了下來。船長將濕透的帆布帽摘下來拍掉水珠，大步跨上搖晃的跳板走向棧橋盡頭。',
  '咖啡店靠窗的位置還留著剛擦過的抹布水痕，玻璃上凝了一層細密水霧，門口的風鈴隨著顧客進出斷斷續續響著。一股、兩股、三股寒意順著門縫悄無聲息地鑽了進來。她把圍巾重新繞緊兩圈，低頭翻開桌上那本已經捲邊的舊手札。',
].join('\n')

function buildLongText(count) {
  const lines = []
  for (let i = 0; i < count; i++) lines.push(SAMPLE_PAIRS[i % SAMPLE_PAIRS.length].bad)
  return lines.join('\n')
}

function findRewriteForContent(segText) {
  const clean = segText.replace(/^（[^）]+）\n/, '').trim()
  for (const p of SAMPLE_PAIRS) {
    if (clean.includes(p.bad.slice(0, 12))) return p.good
  }
  return clean
    .replace(/這不是單純的寒意，而是她早已預料到的冷漠。/g, '那份冷漠早在她預料之中。')
    .replace(/那道目光不像在看同行，更像在打量一件快報廢的零件。/g, '那道目光冷硬，像在打量一件快報廢的零件。')
    .replace(/這不僅僅是一次試探，更是一場無聲的宣戰。/g, '這是試探，也是明著宣戰。')
    .replace(/話音剛落，整間偏廳突然安靜了下來。/g, '偏廳一下靜了下來。')
    .replace(/整座庭院都被這股窒息的沉默所籠罩，連蟲鳴都停了下來。/g, '庭院裡死一般安靜，連蟲鳴都停了。')
    .replace(/一股、兩股、三股寒意順著門縫悄無聲息地鑽了進來。/g, '一股寒意順著門縫鑽了進來。')
}

function parseBatchSegmentsFromPrompt(userText) {
  const re = /(?:^|\n)(?:<<<SEG_(\d+)>>>|\[(\d+)\])\n（[^\n]*）\n([\s\S]*?)(?=\n\n(?:<<<SEG_\d+>>>|\[\d+\])\n|$)/g
  const items = []
  let m
  while ((m = re.exec(userText)) !== null) {
    items.push({ num: Number(m[1] || m[2]), isSentinel: Boolean(m[1]), content: m[3].trim() })
  }
  return items
}

async function runScenario(profileKey, scenario, extraSettings = {}) {
  const prof = PROFILES[profileKey]
  const handlers = new Map()
  let curText = scenario.text
  let curVer = 'v1'
  let active = 0
  let peakActive = 0
  let rawCalls = 0
  let reasoningEffortsSeen = []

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
                await sleepScaled(120)
                throw Object.assign(new Error('429 Too Many Requests'), { status: 429 })
              }
              const eff = String(cfg?.reasoningEffort || req?.reasoningEffort || prof.reasoningEffort || '').toLowerCase()
              reasoningEffortsSeen.push(eff)
              const msg0 = req?.messages?.[0]?.content
              const userText = Array.isArray(msg0) ? msg0.map((p) => p?.text || '').join('') : String(msg0 || '')
              const isBatch = userText.includes('【批次局部校對')

              await sleepScaled(prof.ttftMs)
              if (signal?.aborted) throw signal.reason || new Error('aborted')

              const reasMs = prof.reasoningMsByEffort[eff] ?? prof.reasoningMsByEffort[''] ?? 0
              if (reasMs > 0) {
                await sleepScaled(reasMs)
                yield { type: 'reasoning-delta', text: '思考分析中...' }
              }

              if (isBatch) {
                const items = parseBatchSegmentsFromPrompt(userText)
                for (let idx = 0; idx < items.length; idx++) {
                  const it = items[idx]
                  const prefix = idx > 0 ? '\n\n' : ''
                  const marker = it.isSentinel ? `<<<SEG_${it.num}>>>` : `[${it.num}]`
                  const outBody = findRewriteForContent(it.content)
                  const segOut = `${prefix}${marker}\n${outBody}`
                  await sleepScaled((segOut.length / prof.decodeCharsPerSec) * 1000)
                  yield { type: 'text-delta', text: segOut }
                }
              } else {
                const match = userText.match(/【(?:本段原文|待修病灶句[^】]*)】\n\n([\s\S]*?)(?:\n\n【(?:後文|同段後句)|$)/)
                const origSeg = match ? match[1].trim() : ''
                const outBody = findRewriteForContent(origSeg)
                await sleepScaled((outBody.length / prof.decodeCharsPerSec) * 1000)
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
          nsfwRouting: 'bypass_local',
          tier2Route: 'text',
          bestOfN: scenario.bestOfN || 'smart_2',
          tier2BatchMode: 'batch',
          tier2Concurrency: 4,
          metaLeakGuard: 'clean',
          preCleanFillers: true,
          targetedFeedback: true,
          contrastiveExemplars: true,
          hallucinationGuard: 'strict',
          customModelReasoningEffort: prof.reasoningEffort,
          ...extraSettings,
        }
      },
      async getCard() { return { name: '基準測試角色', description: '繁體敘事測試。' } },
      async getTurnState() { return { turn: 1 } },
      async getTurn({ turn }) { return { turn, textVersion: curVer, rawText: curText } },
      async readTurnData() { return null },
      async saveTurnData() {},
      async editTurn({ text }) { curText = text; curVer = 'v2'; return { textVersion: curVer, text } },
    },
  }

  apply(mockCtx)
  const beforeScore = calcAiConcentration(scenario.text).score
  const t0 = performance.now()
  const rpt = await handlers.get('dsh-tavern-autoproof/proof')({ gameId: `bench-${profileKey}-${scenario.id}-${Math.random()}`, turn: 1 })
  const realMs = performance.now() - t0
  const afterScore = calcAiConcentration(curText).score

  return {
    profile: profileKey,
    scenario: scenario.id,
    simWallMs: Number(rpt.tier2?.timing?.tier2Ms ? Math.round(rpt.tier2.timing.tier2Ms / SCALE) : Math.round(realMs / SCALE)),
    rawCalls,
    peakActive,
    winSegs: rpt.tier2?.sentenceWindowSegs || 0,
    fullSegs: rpt.tier2?.fullParagraphSegs || 0,
    promptChars: rpt.tier2?.timing?.totalPromptChars || 0,
    outputChars: rpt.tier2?.timing?.totalOutputChars || 0,
    efforts: [...new Set(reasoningEffortsSeen)].join('/'),
    concDrop: Number((beforeScore - afterScore).toFixed(3)),
  }
}

async function main() {
  console.log('\n=== Tier 2 Benchmark (Calibrated to live proof.log deepseek-v4.1-flash:thinking) ===')

  const v153 = await runScenario(
    'deepseek_v41_flash_live',
    { id: 'v153_6seg_full_high', text: LONG_WINDOW_TURN, mode: 'standard', bestOfN: 'smart_2' },
    { tier2EditStrategy: 'full_paragraph', tier2ReasoningPolicy: 'manual', customModelReasoningEffort: 'high' }
  )
  const v154 = await runScenario(
    'deepseek_v41_flash_live',
    { id: 'v154_6seg_win_auto', text: LONG_WINDOW_TURN, mode: 'standard', bestOfN: 'smart_2' },
    { tier2EditStrategy: 'auto', tier2ReasoningPolicy: 'auto_tiered', customModelReasoningEffort: 'high' }
  )

  const speedup = v153.simWallMs / Math.max(1, v154.simWallMs)
  const outPct = (((v154.outputChars - v153.outputChars) / Math.max(1, v153.outputChars)) * 100).toFixed(1)
  console.log(`v1.53.0 (full/high):   ${v153.simWallMs}ms | calls=${v153.rawCalls} | effort=${v153.efforts} | win/full=${v153.winSegs}/${v153.fullSegs} | out=${v153.outputChars} chars`)
  console.log(`v1.54.0 (win/tiered):  ${v154.simWallMs}ms | calls=${v154.rawCalls} | effort=${v154.efforts} | win/full=${v154.winSegs}/${v154.fullSegs} | out=${v154.outputChars} chars (${outPct}%)`)
  console.log(`Speedup: ${speedup.toFixed(2)}x faster (${v153.simWallMs}ms -> ${v154.simWallMs}ms)`)

  const other = [
    await runScenario('qwen38_high_think', { id: 'std_6seg', text: buildLongText(6), mode: 'standard', bestOfN: '1' }),
    await runScenario('flash_fast', { id: 'std_6seg', text: buildLongText(6), mode: 'standard', bestOfN: '1' }),
    await runScenario('rate_limited_rpm3', { id: 'std_6seg', text: buildLongText(6), mode: 'standard', bestOfN: '1' }),
  ]
  for (const r of other) {
    console.log(`${r.profile.padEnd(20)} | ${String(r.simWallMs).padStart(6)}ms | calls=${r.rawCalls} effort=${r.efforts} peak=${r.peakActive} out=${r.outputChars}`)
  }

  // Assert realistic target: v1.54.0 should beat v1.53.0 substantially and handle low-effort sentence windows
  if (v154.simWallMs >= 8500 || speedup < 2.2) {
    console.error(`BENCH WARN: v154=${v154.simWallMs}ms speedup=${speedup.toFixed(2)}x`)
    process.exit(1)
  }
  console.log('TIER 2 BENCH PASSED: calibrated speedup verified.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
