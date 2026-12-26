// Layer 1: Deterministic Invariants & Property-Based Fuzz Suite (1,200+ cases)
// Zero external dependencies, seeded PRNG for 100% reproducibility.

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  splitQuoteSafeSentences,
  planSentenceWindowIsolation,
  spliceSentenceWindow,
} from '../lib/sentence-window.mjs'
import { applyCharFixes, normalizeCjkAdjacentHalfwidthPunct } from '../lib/char-fixes.mjs'
import {
  diffProtected,
  diffTags,
  splitSegments,
  reassemble,
} from '../lib/html-protect.mjs'
import {
  DEFAULT_SETTINGS,
  SOFT_PLUGIN_DATA_TARGET_BYTES,
  prunePluginDataToBudget,
  utf8ByteLength,
} from '../lib/local-rules.mjs'
import { sanitizeLegacyHistoryEntries } from '../lib/multi-turn-thermostat.mjs'

function makeRng(seed = 20261226) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 0x100000000
  }
}

const RAND_FRAGS = [
  '他推開門', '她望向窗外', '雨水打在青石上', '燈光微弱地晃了晃', '走廊裡安靜極了',
  '「等等。真的要走？」', '「『這把鑰匙』你別亂動！」', '“‘別怕，’他低聲說。”',
  '（心裡其實早有數了。）', '「未閉合引號測試……', '……', '——', '。', '！', '？',
  '$$', '$&', "$'", '$1', '$`', '🔥', '🌃', '  ', '\r\n', '\n', 'v1.54.0', '3.14',
]

test('Fuzz 1a: 500 組隨機繁簡段落分句與位元組守恆不變量（含巢狀引號、CRLF、Emoji、$&/$$/$1）', () => {
  const rng = makeRng(42)
  for (let i = 0; i < 500; i++) {
    const len = 1 + Math.floor(rng() * 14)
    let para = ''
    for (let j = 0; j < len; j++) {
      para += RAND_FRAGS[Math.floor(rng() * RAND_FRAGS.length)]
    }
    const sents = splitQuoteSafeSentences(para)
    const rejoined = sents.map((x) => x.raw).join('')
    assert.equal(rejoined, para, `case ${i} byte conservation failed`)
    let cursor = 0
    for (const s of sents) {
      assert.equal(s.start, cursor, `case ${i} start offset mismatch`)
      assert.equal(para.slice(s.start, s.end), s.raw, `case ${i} slice mismatch`)
      cursor = s.end
    }
    assert.equal(cursor, para.length)
  }
})

test('Fuzz 1b: 200 組 spliceSentenceWindow 位移拼接免疫 $& / $$ / $1 / $\' 與鎖定前後綴零異動', () => {
  const traps = ['$$價格不變', '$&原樣保留', "$'後綴陷阱", '$1群組陷阱', '正常改寫句子。']
  for (let i = 0; i < 200; i++) {
    const prefix = `第${i}段開頭，雨水斜斜落在玻璃窗上，光影碎成一片。`
    const target = `這不是單純的失誤，而是有人刻意留下的破綻。`
    const suffix = `她收回視線，指尖按住冷掉的杯沿沒再開口。`
    const full = `${prefix}${target}${suffix}`
    const plan = planSentenceWindowIsolation({
      content: full,
      findings: ['paired_reversal'],
      _targetSnippets: ['不是單純的失誤，而是'],
    }, { minChars: 40, minSentences: 3, maxTargetRatio: 0.7 })
    assert.equal(plan.strategy, 'sentence_window', `case ${i} should isolate window`)
    const trap = traps[i % traps.length]
    const sp = spliceSentenceWindow(plan, trap)
    assert.equal(sp.ok, true)
    assert.ok(sp.text.startsWith(prefix), `case ${i} prefix mutated`)
    assert.ok(sp.text.endsWith(suffix), `case ${i} suffix mutated`)
    assert.ok(sp.text.includes(trap), `case ${i} special replacement token corrupted`)
  }
})

test('Fuzz 1c: 200 組繁中半形標點正規化（URL / HTML / 版本號 / 英文零誤傷）', () => {
  const safeFixtures = [
    'https://example.com/path?a=1&b=2#frag',
    'www.test.org/query?x=1!',
    '<div data-note="Wait?! Really...">測試</div>',
    '目前版本 v1.54.0，圓周率約 3.14159。',
    'She asked, "Really?! Wait..."',
    '`console.log("ok?!")`',
  ]
  for (let i = 0; i < 200; i++) {
    const safe = safeFixtures[i % safeFixtures.length]
    const dirty = `「等等...你確定?」太離譜了!${i % 2 === 0 ? '真假?!' : ''}`
    const mixed = `${safe} ${dirty}`
    const res = normalizeCjkAdjacentHalfwidthPunct(mixed)
    assert.ok(res.text.includes(safe), `case ${i} corrupted protected span: ${safe}`)
    assert.ok(res.text.includes('「等等……你確定？」'), `case ${i} failed CJK punct normalization`)
    assert.ok(res.text.includes('太離譜了！'), `case ${i} failed CJK bang normalization`)
    if (i % 2 === 0) assert.ok(res.text.includes('真假？！'), `case ${i} failed CJK ?! normalization`)
  }
  const fullOut = applyCharFixes('「再等一下...真的沒問題?」https://a.tw?k=1', { enablePhrases: true, toScript: 'trad' })
  assert.equal(fullOut.text, '「再等一下……真的沒問題？」https://a.tw?k=1')
})

test('Fuzz 1d: 300 組 HTML / MVU / Group-DM / Code Fence 保護區零損壞模糊測試', () => {
  const blocks = [
    '<mvu-status>{"hp":100,"note":"不是A，而是B"}</mvu-status>',
    '<izumiedit>保留標籤</izumiedit>',
    '<acg_think>思考中……不是意外，而是測試</acg_think>',
    '<details><summary>狀態</summary>內容...?</details>',
    '[[group_reply:reina]]\n「等等...你確定?」\n[[/group_reply]]',
    '```json\n{"tool":"query_lorebook","args":{"q":"test?"}}\n```',
  ]
  const rng = makeRng(999)
  for (let i = 0; i < 300; i++) {
    const prot = blocks[Math.floor(rng() * blocks.length)]
    const body = `屋裡的燈光亮著...這不是偶然!而是有人提前安排?`
    const raw = `${body}\n${prot}\n${body}`
    const segs = splitSegments(raw)
    for (const s of segs) {
      if (s.type === 'text') {
        s.content = applyCharFixes(s.content, { enablePhrases: true, toScript: 'trad' }).text
      }
    }
    const out = reassemble(segs)
    assert.equal(diffProtected(raw, out), '', `case ${i} protected zone drifted`)
    assert.equal(diffTags(raw, out), '', `case ${i} HTML tags drifted`)
  }
})

test('Invariant 1e: 高膨脹存檔 10 輪載入→清洗→收斂→落盤冪等測試 (<58 KB 且零遺失金鑰/卡設定)', () => {
  const makeBigStore = () => {
    const styleHistory = {}
    for (let g = 0; g < 18; g++) {
      const gid = g === 17 ? 'active-game' : `old-game-${g}`
      styleHistory[gid] = Array.from({ length: 14 }, (_, t) => ({
        turn: g * 20 + t + 1,
        keys: ['paired_reversal', 'dialogue_ai_tone'],
        concentration: 0.25,
        burstPhrases: ['淺川霧枝', '通訊', '車內', '電梯', '設備', '簾子', '進外套內', '指尖輕輕'],
        burstTics2: { 通訊: 4, 車內: 3, 敲著: 3, 辦公: 2 },
        stylo: { totalChars: 800, shortSentRatio: 30, avgParaLen: 60, dialogueRatio: 50, dashPer1k: 1, ellipsisPer1k: 2, sentLenStdDev: 9 },
      }))
    }
    return {
      styleHistory,
      globalSettings: { ...DEFAULT_SETTINGS },
      settingsByGame: { 'active-game': { ...DEFAULT_SETTINGS, writerTier: 'flash' } },
      settingsByCard: { 'id:demo-card': { ...DEFAULT_SETTINGS, styleCardText: '克制日輕筆觸。' } },
      durableLessonsByCard: { 'id:demo-card': [{ key: 'ledger_metaphor', text: '禁帳本腔', hits: 3, cleanStreak: 0, pending: false, updatedAt: Date.now() }] },
      decisionSecrets: { 'openai-compatible': { mode: 'stored', value: 'dummy-test-credential-000000' } },
      hostBaselineByGame: {},
      gainStats: { skippedLowSignal: 10 },
    }
  }

  let store = makeBigStore()
  const initialBytes = utf8ByteLength(JSON.stringify(store))
  assert.ok(initialBytes > 65000, `synthetic store should be bloated, got ${initialBytes}B`)

  for (let cycle = 0; cycle < 10; cycle++) {
    for (const arr of Object.values(store.styleHistory)) {
      sanitizeLegacyHistoryEntries(arr, ['淺川霧枝', '沈硯青'])
    }
    const pruned = prunePluginDataToBudget(store, SOFT_PLUGIN_DATA_TARGET_BYTES, {
      activeGameId: 'active-game',
      activeCardKey: 'id:demo-card',
    })
    assert.equal(pruned.exceeded, false, `cycle ${cycle} exceeded soft target`)
    assert.ok(pruned.bytes < 58 * 1024, `cycle ${cycle} bytes=${pruned.bytes} should stay < 58KB`)
    assert.equal(pruned.data.decisionSecrets['openai-compatible'].value, 'dummy-test-credential-000000')
    assert.equal(pruned.data.settingsByCard['id:demo-card'].styleCardText, '克制日輕筆觸。')
    assert.equal(pruned.data.durableLessonsByCard['id:demo-card'][0].key, 'ledger_metaphor')
    for (const arr of Object.values(pruned.data.styleHistory)) {
      for (const h of arr) {
        assert.ok(!h.burstPhrases.includes('淺川霧枝'))
        assert.ok(!h.burstPhrases.includes('通訊'))
        assert.ok(!h.burstPhrases.includes('車內'))
        assert.ok(!h.burstPhrases.includes('進外套內'))
        assert.equal(h.burstTics2['通訊'], undefined)
      }
    }
    store = pruned.data
  }
})
