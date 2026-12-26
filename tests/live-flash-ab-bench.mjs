// Layer 5: Opt-in Live Flash A/B Benchmark Script
// Usage (PowerShell 5.1):
//   $env:NANOGPT_API_KEY = "sk-..."; node tests/live-flash-ab-bench.mjs
// Optional env vars: AUTOPROOF_BENCH_BASE_URL, AUTOPROOF_BENCH_MODEL

import { planSentenceWindowIsolation, spliceSentenceWindow } from '../lib/sentence-window.mjs'
import { calcSpecificityRetention } from '../lib/local-rules.mjs'
import { resolveTier2ReasoningEffort } from '../lib/tier2-scheduler.mjs'

const API_KEY = process.env.NANOGPT_API_KEY || process.env.OPENAI_API_KEY || ''
const BASE_URL = (process.env.AUTOPROOF_BENCH_BASE_URL || (process.env.NANOGPT_API_KEY ? 'https://nano-gpt.com/api/v1' : 'https://api.openai.com/v1')).replace(/\/+$/, '')
const MODEL = process.env.AUTOPROOF_BENCH_MODEL || 'deepseek/deepseek-v4.1-flash-1214-uncensored:thinking'

const SAMPLES = [
  {
    id: 'S1-sensory-and-t1',
    text: '窗外的雪粒子細碎敲打著玻璃，室內壁爐裡的松木偶爾爆出一星輕響。她披著一襲薄如輕紗的墨綠披肩，銀扣斜落在肩線，眼中閃過一絲冷意。桌上那枚象牙色瓷杯還冒著淡淡熱氣。',
    snippet: '眼中閃過',
  },
  {
    id: 'S2-negative-simile',
    text: '會議室裡安靜得連空調嗡鳴都清晰可聞，每個人都盯著投影幕上的舊地圖。那道目光不像在看同行，更像在打量一件快報廢的零件。他合上筆記本，沒有多問第二句。',
    snippet: '不像在看同行，更像在打量',
  },
]

async function callChat(system, user, reasoningEffort) {
  const t0 = performance.now()
  const body = {
    model: MODEL,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    temperature: 0.4,
    ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
  }
  const resp = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  })
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text()}`)
  const data = await resp.json()
  return {
    ms: Math.round(performance.now() - t0),
    text: String(data?.choices?.[0]?.message?.content || '').trim(),
    usage: data?.usage || {},
  }
}

async function main() {
  if (!API_KEY) {
    console.log('SKIP: No NANOGPT_API_KEY / OPENAI_API_KEY set. Provide an API key to run live Flash A/B benchmark.')
    console.log('Example: $env:NANOGPT_API_KEY="sk-..."; node tests/live-flash-ab-bench.mjs')
    return
  }
  const sys = '你是中文小說精修編輯，只改寫病灶片段，保留具象感官意象與原有人稱事實，只輸出改寫後正文。'
  for (const s of SAMPLES) {
    const plan = planSentenceWindowIsolation({ content: s.text, findings: ['webnovel_lexicon'], _targetSnippets: [s.snippet] }, { minChars: 40 })
    const oldRes = await callChat(sys, s.text, 'high')
    const newEffort = resolveTier2ReasoningEffort({ policy: 'auto_tiered', configuredEffort: 'high', strategy: plan.strategy })
    const newRes = await callChat(sys, plan.editText, newEffort)
    const spliced = plan.strategy === 'sentence_window' ? spliceSentenceWindow(plan, newRes.text).text : newRes.text
    const oldSpec = calcSpecificityRetention(s.text, oldRes.text)
    const newSpec = calcSpecificityRetention(s.text, spliced)
    console.log(`\n=== ${s.id} (strategy=${plan.strategy}, effort: high -> ${newEffort}) ===`)
    console.log(`v1.53 (full/high): ${oldRes.ms}ms tokens=${oldRes.usage.total_tokens || '?'} retention=${oldSpec.retention} -> ${oldRes.text}`)
    console.log(`v1.54 (win/${newEffort}): ${newRes.ms}ms tokens=${newRes.usage.total_tokens || '?'} retention=${newSpec.retention} -> ${spliced}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
