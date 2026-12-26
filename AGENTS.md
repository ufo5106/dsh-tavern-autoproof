# AGENTS.md — `dsh-tavern-autoproof` Technical & AI Reference

This document contains the engineering architecture, pipeline stages, scheduler/thermostat algorithms, guardrails, module map, config keys, and diagnostic commands for **LucidProse · AutoProof (`dsh-tavern-autoproof`, v1.54.1)**, intended for AI agents and maintainers.

For end-user installation and plain-language usage, see [README.md](./README.md) (繁體中文), [README.zh-CN.md](./README.zh-CN.md) (简体中文), or [CHANGELOG.md](./CHANGELOG.md).

---

## 1. Architecture & 4-Stage Pipeline Overview

- **Host Target**: DSH Tavern native plugin (`index.mjs` + `client.js`, zero external npm dependencies, pure Node.js ESM).
- **Plugin Identity**: `dsh-tavern-autoproof`, version single-sourced from `package.json`.
- **Session & Concurrency Hygiene**: Uses `autoproofSessionId()` to isolate background LLM requests; detects concurrent `textVersion` bumps from sibling plugins (e.g., `tool-trace-cleaner`) to re-queue against the latest version; `editTurn` and one-click undo pass `polish: false`; `apply(ctx)` disposes all registered hooks/listeners and listens to `onGameSettingsChanged`.

```mermaid
flowchart LR
  S1["1. Pre-Gen Thermostat (turnSection)<br/>EWMA Drift Vector · Habit Mirror · Golden Anchors<br/>Anti-Drift Exemplars · Stable/Dynamic Layers · VS"] --> GEN["Main Model Generation"]
  GEN --> S2["2. Tier 1 Local Purification (0 Token)<br/>runLocalTier1Pipeline() · Whitelist Mask · Entity Lock<br/>Script/Quotes · PreClean · MetaLeak · Concentration"]
  S2 --> S3["3. Low-Signal Filter + Tier 2 Parallel Rewrite<br/>Custom Model & reasoningEffort · Adaptive LPT Batching<br/>Global Gate + 429 AIMD · Mid-Stream Dispatch · NSFW Routing"]
  S3 --> S4["4. Anti-Regression Guardrails + Traceable Report<br/>validateTier2Rewrite() · Polarity/Speaker Locks<br/>buildSegmentDiffs() · TTFT Telemetry · Undo Lock"]
```

---

## 2. Module Map

- `index.mjs`: Host lifecycle (`apply(ctx)`), `turnSection` injection (with `ledgerEarlyBrake` & `banterEarlyBrake`), Tier 1/Tier 2 orchestration (including `cooldownWords`/`motifCooldown` forwarding), cross-plugin `dsh-tavern-group-dm` integration (`resolveGroupDmContext()`), LCS-aligned `buildSegmentDiffs()`, bounded report/snapshot/card caches, `getPluginDataLimits()` cold `styleHistory` eviction, `saveTurnData` snapshots, and `dsh-tavern-autoproof/undo` RPC.
- `client.js`: Browser UI with `.apf-*`-isolated Prism UI (`STYLE_VER = '1.50.2-prism'`), zh-TW/zh-CN toggle, light/dark toggle (`body[data-ds-dark-theme]` fallback), mobile layout adaptation (`@media (max-width: 640px)` & `body[data-dsh-pocket-layout="mobile"]`), adapting to `--dsh-tavern-*` / `--dsw-alias-*` skin variables (compatible with `dsh-tavern-skin-engine`), SVG ring AI concentration gauge, 4-tab scrollable modal settings, 3 one-click presets (`local_fast`, `balanced`, `deep_style`), JSON export/import, zero-dependency browser `.epub`/ZIP/OPF parser (`parseZipEntries`, `inflateRawBytes` via `DecompressionStream('deflate-raw')`, `htmlToNovelText`, `decodeEpubBuffer`, DRM detection via `META-INF/encryption.xml` while exempting IDPF/Adobe font obfuscation), and character encoding auto-detection (`UTF-8`, `UTF-16LE`, `UTF-16BE`, `GB18030`, `Big5`).
- `lib/local-rules.mjs`: `runLocalTier1Pipeline()`, `calcAiConcentration()` (200-char sliding window, syntactic translationese with colloquial exemptions, adjacent structural isomorphism, list openers, bigram MTLD, synonym cycling, `>= 45%` telegraph short paragraphs, speech-verb object errors, and concrete-detail/hesitation discounts), `scanAndCleanMetaLeakage()`, `stripNonNarrativeBlocks()`, `extractRhetoricalSkeletons()` + `isRhetoricalSkeleton()`, `computeL1StyleFingerprint()`, `deriveStyleDnaOverrides()`, `classifyAnchorScene()`, `rotateSampleAnchors()`, `scanLedgerMetaphors()` (bidirectional relational-accounting skeleton + physical treasury/shop exemptions), `detectDialogueBanterLoop()` (outer nested-quote extraction, self-disclaimer, cross-line echo rebuttal, deflection quip, echo-question ping-pong), `scanStrawmanSelfDefense()` (dialogue-exempt narrator strawman detection), `detectIntroducedP0Tell()` (anti-self-inflicted P0 & dramatic-closer gate), `analyzeTurnBehavioralMetrics()`, `deriveBehavioralAdaptation()`, `detectOmniscientPovLeak()`, `findTrueDialogueSandwiches()`, `parseCharacterVoices()`, `serializeCharacterVoices()`, `checkVoiceConsistency()`, `checkAddressConsistency()`, `expandProperNounClosure()`, `validateTier2Rewrite()`, `detectNegationPolarityFlip()`, `detectSpeakerAttributionDrift()`, `detectTier2MetaLeak()`, `cleanModelText()`, `extractTurnCastActivity()`, `computeActiveCastState()`.
- `lib/multi-turn-thermostat.mjs`: EWMA drift vector (`α = 0.45`, `parseStyleCardTargets`, `extractTurnStylometry`, `computeStyleDriftVector`), `extractHabitMirrorSnippets()`, `evaluateInterventionEfficacy()`, `classifyTurnOpening()`, `classifyTurnEnding()`, `extractTurnBurstPhrases()`, `extractTurn2CharTics()`, `computeCrossTurnBurstCooldown()` (6-turn window + 3-char anchor overlap clustering + 2-char narrator tic promotion), `harvestGoldenAnchor()`, `isValidGoldenAnchorText()`, `computePacingThermostat()`, `extractTurnNoveltyTokens()`, `shouldBypassTier2ByCleanStreak()`, `buildVerbalizedSamplingBlock()`, `buildTurnConstraintHintWithMeta()`.
- `lib/sentence-window.mjs`: Host-anchored quote-safe sentence windowing (`splitQuoteSafeSentences()` with strict byte-conservation invariant, `planSentenceWindowIsolation()` isolating localized defects while locking clean sentences, and `spliceSentenceWindow()` using `.slice()` concatenation immune to `$&`/`$$`/`$1` corruption).
- `lib/tier2-scheduler.mjs`: Adaptive batching (`thinking` / `balanced` / `fast` profiles by `reasoningEffort` and EMA latency), `resolveTier2ReasoningEffort()` (`auto_tiered` / `fast_low` / `manual`, intercepting legacy `high`/`xhigh` and escalating `low → medium` on retry), `getTier2BatchTemperatures()` (`[0.55, 0.90]` dual-temp intuitive sampling for complex dialogue), Chinese-character LPT load-balanced batching, fixed `bestOfN: 'smart_2'` complexity bucketing (keeps `sentence_window` at `nBatch=1` for active mid-stream dispatch), global concurrency gate, gentle 429 AIMD backoff + `learnedCap`, `<<<KEEP>>>`, single-segment fallback, fatal error short-circuit, and `tool_then_text` circuit breaker.
- `lib/llm-client.mjs`: `callHostModel()` wrapper supporting `submit_proofread` tool channel (`tool` / `tool_then_text` / `text`), `TTFT` / thinking / decode timing telemetry.
- `lib/decision-judge.mjs`: Dual-track lightweight decision model client (`runDecisionJudge`, `callCustomDecisionEndpoint`, `resolveDecisionEndpoint`, `desensitizeForDecision`, `maskDecisionSecret`) reusing host `tavern.judgeDecision` or connecting directly to NanoGPT / OpenAI / Gemini / Typesafe JEV Decisions with isolated secret storage and 3 semantic tasks (`judgePreGenRoute`, `judgePostTurnFlavor`, `judgeRewriteFidelity`).
- `lib/html-protect.mjs`: `NON_NARRATIVE_PROTECTED_TAGS` (`<acg_think>`, `<izumiedit>`, `<memory_edit>`, `<mvu>`, etc. as immutable `meta` blocks), `splitPluginMarkers()` for `[[group_reply:...]]` / `[[char:...]]` as `marker` blocks, `diffProtected()`, `rebuildKeepingProtected()`.
- `lib/char-fixes.mjs`: Traditional/Simplified orthography, contextual phrase conversions (including v1.49.0 additions like `以后→以後`, `里头→裡頭`, `发觉→發覺`, `发声→發聲`, `发问→發問`), and `CONFUSABLE_CHARS`.

---

## 3. Key Subsystems & Invariants

### 3.1 Pre-Gen Thermostat & Behavioral Adaptation (`v1.45`–`v1.49`)
- **Behavioral Mode (`modelFamilyAdapt: 'behavioral'`)**: Because DSH `backgroundModel` does not expose the foreground writer model, tracks recent 2–3 turns via `analyzeTurnBehavioralMetrics()` (`dashPer1k`, `frontLoadChars`, `directSpeechRatio`, `embodiedHits`, `openingMonotony`) and injects balanced deltas; `detectModelFamily()` covers `qwen`, `grok`, `glm`, `minimax`, `doubao`, `deepseek`, `claude`, `gpt`, `gemini`, `kimi`.
- **Conflict Arbitration Priority**: `Plot Facts > Card Style Baseline / Character DNA > Confirmed P0 Flaws > General Habit Hints`. `deriveStyleDnaOverrides()` relaxes `dashLimit` or exempts `telegraph_short_paras` when matching the target style baseline.
- **Budget & Layering (`buildTurnConstraintHintWithMeta`)**: `3,400`-char ceiling on `turnSection` injection, layered as Stable Prefix (`Style Card` + `characterVoices` for 10–20 core cast with `例句=`/`關係口吻=` and `presentOnly` tiered injection) → Adaptive Exemplars (8-scene quota rotation `[對白交鋒]`/`[動作緊張]`/`[心理張力]`/`[情感親密]`/`[環境氛圍]`/`[日常過場]`/`[衝突對峙]`/`[獨白轉場]`, player-input-first dual prediction) → Dynamic Delta (`Verbalized Sampling` 2-line sampling + EWMA/habit mirror deltas). Outputs `injectedItems` for the collapsible `🧭 恆溫器歸因回執` drawer.
- **Dual-Track Decision Model (`v1.51.0`)**: Optionally runs `judgePreGenRoute` in `turnSection` (logged as `decision-pre` and attached to `lastGenHooks.decisionRoute` + `thermostatReceipt.injectedItems`), `judgePostTurnFlavor` in `proofTurn` (background `>= 4.5s` timeout floor; vetoes clean-streak bypass on high hidden AI smell or triggers `decision-soft-skip` when clean without hard P0), and `judgeRewriteFidelity` on heavy edits (`bigramJaccard < 0.55`). Always populates `report.features.decisionJudge` (including timeout/fallback telemetry) and renders the responsive 3-stage diagnostic card in `client.js`.
- **Perspectra-Inspired Guards (`v1.48.0`)**:
  - **Active Cast TTL**: `computeActiveCastState()` tracks present cast across turns (default `TTL = 4`, decremented early on explicit exit phrasing), pinning voices even under pronoun-only turns.
  - **`povLeakGuard`**: `detectOmniscientPovLeak()` catches 3rd-person mind-reading narration (exempting 1st-person & dialogue) and steers toward 6 observable cues (expression, gaze, posture, gesture, vocal tone, appearance).
  - **`stagnationNudge`**: `computePacingThermostat()` triggers `recovery` after 2 high-tension turns and `stagnation` after 4 same-scene low-novelty turns.

### 3.2 Card Isolation & `dsh-tavern-group-dm` Integration (`v1.49.0`)
- **`CARD_SCOPED_SETTING_KEYS`**: `styleCardText`, `sampleAnchorsText`, `characterVoices`, `properNouns`, `whitelist`, etc. are strictly barred from `globalSettings`; saving with `scope: 'global'` preserves card-scoped assets in `settingsByCard` / `settingsByGame`. `HOST_MANAGED_KEYS` aligns host/client baselines.
- **`resolveGroupDmContext()`**: 3-tier fallback (`live-provider` → `readOutput('group-context')` → inline bubble marker scan). Feeds speaker labels into Tier 2 `numberedSegments` and `extractTurnCastActivity()`, skips false telegraph alarms inside short dialogue bubbles, and restricts `calcSentenceIsomorphism()` to intra-bubble scope.

### 3.3 Tier 1 & Tier 2 Write-Back Guardrails
- **Low-Signal Filter (`skippedLowSignal` / `cleanStreakBypass`)**: Skips online Tier 2 when no char-fix is needed, `locatedSpans` is empty (or `<= 2` in `standard` clean streak), no `HARD_P0_KEYS` hit, AI concentration `< 0.12`, and EWMA is green.
- **7-Layer Validation (`validateTier2Rewrite`)**:
  1. Chinese/Arabic numeral & `1900–2100` year fidelity.
  2. `CONFUSABLE_CHARS` protection.
  3. Bigram Jaccard `>= 0.18` & `>= 45%` length floor.
  4. `commitment-drift` & `detectNegationPolarityFlip()` (strips valid `不是A，而是B` antitheses).
  5. `detectSpeakerAttributionDrift()` & `telegraph-regression` guard + C-level anti-false-positive exemptions.
  6. Cross-segment `dedupReverted` (prevents repeated cliché insertion across segments).
  7. Max turn deletion budget (Conservative `15%` / Standard `25%` / Aggressive `35%`), `dropped-english-name`, `detectTier2MetaLeak()`, and HTML/marker tag integrity rescue.

---

## 4. Configuration Keys Reference

| Tab | Key Settings |
|---|---|
| **總控與安全分流** | `enabled`, `nsfwRouting` (`bypass_local` \| `local_only` \| `send_all`), `mode`, `script`, `metaLeakGuard` (`clean`), `customModelId`, `reasoningEffort`, `decisionMode`, `decisionSource`, `decisionProvider`, `decisionBaseUrl`, `decisionModel`, `decisionTimeoutMs`, `decisionDesensitize`, `decisionPreRoute`, `decisionPostGate`, `decisionFidelityGuard` |
| **純本地淨化 🟢** | `entityLockMode`, `styleWhitelist` (plain / `regex:/.../`), `preCleanFillers`, `englishPolicy` (`preserve_proper` \| `keep_all` \| `strict`), `utteranceGate` (`adaptive`), `povLeakGuard`, `stagnationNudge`, `cooldownPool` (`inject`), `narrativeSteering` |
| **線上改寫與保護 🟡** | `tier2`, `tier2EditStrategy` (`auto` \| `sentence_window` \| `full_paragraph`), `tier2ReasoningPolicy` (`auto_tiered` \| `fast_low` \| `manual`), `tier2BatchMode` (`batch` \| `single`), `tier2Concurrency` (`1–6`, default `4`), `protectDialogue` (`smart`), `modelFamilyAdapt` (`behavioral`), `hallucinationGuard` (`strict`), `tier2Route` (`text` \| `tool` \| `tool_then_text`), `bestOfN` (`1` \| `smart_2`) |
| **正面文風 ✨** | `styleCardText`, `sampleAnchorsText`, `characterVoices` (`角色名 \| 語氣=... \| 口頭禪=... \| 絕不說=... \| 別名=...`, max 20), `verbalizedSampling` |

---

## 5. Verification, Logs & Research References

Run syntax checks, the 108-test suite (including `tests/deid-guard.test.mjs`), corpus ablation, and Tier 2 benchmark from `dsh-tavern-autoproof-repo/`:

```bash
node --check index.mjs client.js lib/local-rules.mjs lib/multi-turn-thermostat.mjs lib/llm-client.mjs lib/tier2-scheduler.mjs lib/decision-judge.mjs lib/sentence-window.mjs lib/char-fixes.mjs
npm test
npm run eval
node tests/tier2-bench.mjs
```

- **Mandatory Release De-Identification Gate**: Never commit private chat excerpts, real card/OC names, local machine paths, session/chat IDs, live turn numbers, or API keys. This invariant is enforced automatically via SHA-256 token hashes and regex checks in `tests/deid-guard.test.mjs` on every `npm test`.

- Runtime log: `proof.log` (auto-rotates above `256 KB`, retaining the latest `100 KB`). Tests isolate via `_disableLog: true`.
- **Key Research & Open-Source References**:
  - `lieflat-less-ai-tone` & `writing-dna-skill` (L1 stylometric fingerprints, DNA-over-deAI priority, scene-aware exemplars)
  - `dsh-novel-forge`, `novel-skills`, `deai`, `plainspoken-writing`, `sepia`, `ProsePolisher`, `oh-story-claudecode`
  - `dsh-tavern-STcontext` (custom model/`reasoningEffort`, `REASONING_ONLY`, storage budget eviction) & `dsh-tavern-tool-trace-cleaner` (tool trace cleaning, `polish: false`, reload cleanup)
  - `slop-forensics`, `sillytavern-SloppySeconds`, `SillyTavern-Repetition-Inspector`, `llm-stylometry`
  - `PersonaDrift` (EWMA/CUSUM), `Prompting Against Persona Drift` (`arXiv:2609.24532`), `Drift No More?`, `Nautilus Compass`, `Beyond Static Persona Consistency`, `RoleRAG`, `PersonaForge`, `Verbalized Sampling` (ICML 2026), `StoryScope`, `Perspectra` (`ADR-0083`, `ADR-0088`, `ADR-0090`, `story-pacing`, `cognition-memory`), and `DSH Tavern`.
