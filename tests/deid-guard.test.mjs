// Automated De-Identification Guard (runs on every `npm test`)
// Protects against committing local paths, session/chat IDs, API keys, live turn numbers,
// or private-session identifiers/excerpts. Forbidden tokens are stored strictly as SHA-256
// prefixes so this test file itself contains zero private plaintext.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const STRUCTURAL_GUARDS = [
  { name: 'local-user-path', re: /(?:C:[\\/]+Users[\\/]+|\/Users\/[A-Za-z0-9._-]+\/|\\\.dsh\\|\/\.dsh\/)/i },
  { name: 'live-session-or-chat-id', re: /\b(?:session-[0-9a-f]{8}-[0-9a-f]{4}-|chat-[a-z0-9]{6,}-[a-z0-9]{5,})\b/i },
  { name: 'real-api-or-gh-token', re: /\b(?:gho_|ghp_|github_pat_|sk-[A-Za-z0-9]{20,})/ },
  { name: 'live-turn-number', re: /(?:\bTurn\s*1[45]\d\b|第\s*1[45]\d\s*輪|turn1[45]\d)/i },
]

// 16-char SHA-256 prefixes of lowercased blocked tokens
const BLOCKED_HASHES = new Set([
  "03b18d3209c9b009",
  "0469703fa1fb7699",
  "073c79f55ca48111",
  "074b858b9a7264a9",
  "0a198200f4c4ca76",
  "0b886623a09de870",
  "165f40e40b06ae0b",
  "1aa36956e775ccec",
  "1cf0af0951051192",
  "26d0a955117ead64",
  "2ac50dda34fe1d90",
  "4f4784f3650e2a23",
  "5027bc0e099c3df8",
  "528905d4a8d77c09",
  "589d440d2c58603b",
  "5d233c94b078463a",
  "5e0497bc22d957a0",
  "63dec37298891183",
  "647a8a2fe6069fd5",
  "6663e3e5d21f9862",
  "703d63083ee71fb3",
  "76ce5877bf2850dc",
  "7805176c8fa31324",
  "84eb4173756db61d",
  "85ede90e7f7fa4b5",
  "8b03e0395abb3036",
  "a39d43e0293a89a2",
  "a96ed6c2a8573a38",
  "aa32072365993ec1",
  "aacb472b359f72ae",
  "ac0db8bc9e627b07",
  "ac85b88d0f95b1fa",
  "ad4aaa2b2aed5a7d",
  "b2543b7cab9cfb46",
  "b3ad9099abde7b09",
  "b7cc6f5acb893e0c",
  "b85003a8bc5f8ba6",
  "c15c8867693d6411",
  "cb18f51d0fd4a149",
  "cc0919036feb8c39",
  "d7643599538f5b91",
  "db97eb5fc3042a53",
  "dc4c62fb78822754",
  "dcd1c75637ff4e5f",
  "e31bbda3c9a62952",
  "eaed2c9bde8ca5b0",
  "f17189fce7d4ca3e",
  "fb86ec517c2b6f8d",
  "fe4cc5a226b2eff5"
])

function hash16(token) {
  return crypto.createHash('sha256').update(token.toLowerCase(), 'utf8').digest('hex').slice(0, 16)
}

function collectFiles() {
  const list = ['README.md', 'README.zh-CN.md', 'CHANGELOG.md', 'AGENTS.md', 'package.json', 'index.mjs', 'client.js']
    .map((f) => path.join(REPO_ROOT, f))
    .filter((p) => fs.existsSync(p))
  for (const dir of ['lib', 'tests']) {
    const absDir = path.join(REPO_ROOT, dir)
    if (!fs.existsSync(absDir)) continue
    for (const entry of fs.readdirSync(absDir)) {
      if (!/\.(?:mjs|js|md|json)$/i.test(entry)) continue
      if (dir === 'tests' && entry === 'deid-guard.test.mjs') continue
      list.push(path.join(absDir, entry))
    }
  }
  return list
}

test('De-Identification Guard: zero private identifiers, local paths, session IDs, live turns, or real tokens in repo', () => {
  const violations = []
  for (const filePath of collectFiles()) {
    const rel = path.relative(REPO_ROOT, filePath).replace(/\\/g, '/')
    const text = fs.readFileSync(filePath, 'utf8')
    const lines = text.split(/\r?\n/)

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li]
      for (const g of STRUCTURAL_GUARDS) {
        if (g.re.test(line)) {
          violations.push(`${rel}:${li + 1} [structural:${g.name}]`)
        }
      }
      // Check ASCII identifier tokens
      const asciiTokens = line.match(/[A-Za-z][A-Za-z0-9_]{3,}/g) || []
      for (const tok of asciiTokens) {
        const h = hash16(tok)
        if (BLOCKED_HASHES.has(h)) {
          violations.push(`${rel}:${li + 1} [hash:${h}]`)
        }
      }
      // Check 2-to-6-char CJK sliding window tokens
      const cjkRuns = line.match(/[\u4e00-\u9fff]{2,}/g) || []
      for (const run of cjkRuns) {
        const maxLen = Math.min(6, run.length)
        for (let len = 2; len <= maxLen; len++) {
          for (let i = 0; i <= run.length - len; i++) {
            const sub = run.slice(i, i + len)
            const h = hash16(sub)
            if (BLOCKED_HASHES.has(h)) {
              violations.push(`${rel}:${li + 1} [hash:${h}]`)
            }
          }
        }
      }
    }
  }

  assert.equal(
    violations.length,
    0,
    `De-identification guard failed (${violations.length} hits):\n` + [...new Set(violations)].slice(0, 30).join('\n')
  )
})
