# Changelog

## 1.54.1

### Bugfix & Telemetry Tuning：實機日誌回饋 4 項精準熱修

- **修復 `parseBatchOutput` 句級切片長度門檻與標記剝除 (`index.mjs`)**：批次尾端 `sentence_window` 切片改依切片原長 `seg._editText`（而非整段 `seg.content`）計算 45% 截斷下限，並補上單段批次 `[N]`／`SEG_N:` 與回顯中繼標頭 `（命中=...）` 剝除，消除句級切片被誤判截斷而觸發 `fallbackSingles` 的問題。
- **潔淨輪低訊號段免硬改 ＋ 批次保真直留 ＋ 句級規則定位兜底 (`index.mjs`)**：全輪 `concentration <= 0.16` 且單段無定位病灶／無 P0 規則時，直接過濾未定位弱規則（`exact_count` / `soft_*` 等），解決極乾淨輪次（低 AI 濃度場景）`:thinking` 空轉 16.7 秒與序數詞（`第一次／第二次／第三次`）觸發無效 `fallbackSingles` 重試的問題；批次單調品質門控擋回無定位弱段時直接安全保留原文，不再派發多餘單段重試；並為 `planSentenceWindowIsolation()` 補上 `matchSentenceFn` 規則句級兜底。
- **修復台灣教育部標準正體字表誤轉與 Tier 2 收尾正規化 (`lib/char-fixes.mjs` / `lib/local-rules.mjs` / `index.mjs`)**：移除舊 OpenCC `s2t` 字表中 `"栗":"慄"`、`"峰":"峯"`、`"群":"羣"` 誤轉（修復實機 `栗色→慄色`、`人群→人羣`、`山峰→山峯`），新增 `PHRASE_FIXES` 語境區分（`战栗/不寒而栗→戰慄/不寒而慄`，並自癒 `慄色→栗色`）及港標異體字歸一化（`衆/僞/峯/羣/溼/爲/裏`），並於 Tier 2 寫回前統一套用字形與半形標點收尾。
- **強化複合場景名詞與滑動截斷雙字冷卻過濾 (`lib/multi-turn-thermostat.mjs`)**：`isStylisticMannerismCandidate()` 與 `sanitizeLegacyHistoryEntries()` 新增複合場地／器物詞（`長廊通道`、`山麓`、`設計圖`、`眼鏡` 等）與跨詞截斷雙字（`然抬`、`臂抬`、`刻抬`、`推眼`）過濾，自動清洗舊存檔。

## 1.54.0

### Feature & Optimization：論文＋高 Star 專案＋中文 Humanizer 生態實證升級（提速 4.5×＋防二次平面化＋五層消融驗證）

- **宿主錨定句級切片隔離 (`lib/sentence-window.mjs` / `index.mjs`)**：依 **Aider Edit Format Benchmark** 與 **CoEdIT (`arXiv:2305.09857`)**，新增引號／括號深度感知分句器 `splitQuoteSafeSentences()`、`planSentenceWindowIsolation()` 與純位移 `.slice()` 原位拼接 `spliceSentenceWindow()`（免疫 `$&`/`$$`/`$1` 替換污染）；長段局部病灶僅送修病灶句窗，乾淨句鎖死宿主記憶體。
- **任務難度分級思考閥門與 `smart_2` 分桶修復 (`lib/tier2-scheduler.mjs` / `index.mjs`)**：依 **ICML 2025 (`arXiv:2412.21187`)** 與 **`arXiv:2410.21333`**，新增 `tier2ReasoningPolicy`（預設 `'auto_tiered'`）：句級切片與輕段採 `'low'`、結構重組與重試升 `'medium'`，並攔截存檔遺留 `high`/`xhigh` 長思考。修復 `bestOfN: 'smart_2'` 將普通段強升 `nBatch=2` 導致串流早派發歸零的問題，並為複雜對白啟用雙溫直覺採樣 `[0.55, 0.90]`。
- **中文與繁中 Humanizer 生態 ＋ DSH `polish.md` 專屬去痕 (`lib/local-rules.mjs` / `lib/char-fixes.mjs`)**：整合 **`op7418/Humanizer-zh`**、**`Humanizer-zh-TW`**、**`humanizer.TW`**、**`humanizer-zh-TW-Pro`**、**`speak-human-tw`** 與 DSH 官方小說審稿規範，新增 4 類歐化句殼（`appositive_role_opener` / `euro_passive_suo` / `euro_scope_superlative` / `abstract_noun_suffix` 含物理量詞豁免）、6 類中文敘事病灶（`negative_simile` / `progressive_antithesis` / `counting_triad` / `anatomy_emotion_report` 含醫療豁免 / `speech_aftermath_cliche` / `corporate_buzzword` 含職場商戰豁免）、漢字鄰接半形標點正規化（`...`/`!`/`?` → `……`/`！`/`？`，保護 URL／HTML／小數／英文）及高智商正式語域角色豁免（`isFormalRegisterVoice()`）。
- **TTCW 防無菌化具象保真門控 (`lib/local-rules.mjs`)**：依 **CHI 2024 TTCW (`arXiv:2309.14556`)** 與 `Humanizer-zh` 防無菌化原則，新增 `extractConcreteSensoryAnchors()` 與 `calcSpecificityRetention()`，於 `evaluateMonotonicImprovement()` 阻斷砍除具象意象或將緊湊修飾詞稀釋成白話長句的改寫（標記 `literary-flattening`）。
- **Slop-Forensics 領域名詞豁免冷卻 ＋ 2～4 字日系專名閉包 (`lib/multi-turn-thermostat.mjs` / `lib/local-rules.mjs`)**：修復實戰 `burstCooldown` 誤傷（4 字日系／複姓人名、`通訊`、`車內`、`電梯`、`設備`、`進外套內` 等）；載入舊存檔時以 `sanitizeLegacyHistoryEntries()` 無損清洗；互動場景對白率容忍上限放寬至 `86%`；單段實物動作拆句豁免 `dialogue_sandwich`；句法同構改以分句字數向量相似度判定（`arXiv:2407.00211`）。
- **Flash 正向微對照、CharacterEval 原話兜底與推測式並行護欄 (`lib/multi-turn-thermostat.mjs` / `lib/decision-judge.mjs` / `index.mjs`)**：依 **`arXiv:2503.22395`** 於 Flash 檔位提供 `❌→✅` 正向微對照（保留長期教訓前綴）；新增 `extractFallbackVoicesFromCard()` 0-Token 原話標本兜底與 `interview_question` / `waiting_ending` 結尾分類；雙語境 `0ms` 生成前短路（`input + lastTurnTail + activeCast`，模糊輪 Flash 逾時 `<=950ms`）；必跑多段輪 `judgePostTurnFlavor` 與 Tier 2 並行；`judgeBatchRewriteFidelity()` 改為 `Promise.all` 並行；`<56 KB` 軟收斂淘汰冷會話歷史。
- **五層零 Bug ＋ 消融驗證**：新增 `tests/invariants-fuzz.test.mjs`（1,200+ 隨機模糊與冪等存檔測試）、`tests/real-log-backtest.test.mjs`（實戰翻車現場回測）、`tests/live-flash-ab-bench.mjs`（可選真機 A/B 腳本），並升級 `tests/corpus-eval.mjs --ablate`（64+ 配對語料逐條消融門檻）與 `tests/tier2-bench.mjs`（實機 `deepseek-v4.1-flash:thinking` 延遲校準基準）。

## 1.53.0

### Feature & Optimization：預算防截斷打包、RRF 範例輪轉、單調不退化門控、長期教訓、外觀硬鎖與單段精準撤銷

#### 1. Context-Mode 啟發引擎優化
- **預算感知防截斷打包 (`index.mjs`)**：新增 `fitStyleCardNoCut` 貪心防半句截斷裝箱，確保高優先級 P0 警告不被低分提示擠掉，並於恆溫器回執誠實記錄 `injectedItems` 與裁切項目。
- **KV-Cache 穩態前綴與高信心路由短路 (`lib/local-rules.mjs` / `lib/decision-judge.mjs` / `index.mjs`)**：`formatVoiceInjectionBlock()` 改採穩定字典序 `stableOrder` 減少前綴抖動；新增 `evaluateLocalPreRouteConfidence()` 於高信心本地判定時跳過額外路由請求。
- **RRF 雙通道範例輪轉 (`lib/local-rules.mjs`)**：新增 `classifyAnchorSceneDetail()` 與 `rotateSampleAnchors()`，依場景相關性與多樣性輪轉範例。
- **整數半衰期衰減與復發偵測 (`lib/multi-turn-thermostat.mjs`)**：新增 `computeDecayedRecurringHabits()` 支援舊習慣自然衰減、連續乾淨收斂關閉與復發偵測。
- **58 KB 價值分層淘汰保護 (`lib/local-rules.mjs`)**：`prunePluginDataToBudget()` 依活躍度與價值層級淘汰冷卡詞頻基線與冷卡教訓，優先保留當前卡教訓、`settingsByCard`、`decisionSecrets` 與 `gainStats`。

#### 2. Tier S 品質門控與可解釋體驗
- **單段＋批次單調不退化門控與反偏差評分 (`lib/local-rules.mjs` / `index.mjs`)**：單段 `rewriteOne` 與批次 `runBatch`（含 `isMidStream`）皆接入 `evaluateMonotonicImprovement()`；單段未優於原文時支援最多 1 次診斷式定向重修。`scoreRewriteCandidate()` 加入無故篇幅膨脹（`>1.18x`）與新增 `POETIC_FLUFF_WORDS` 華麗空話懲罰。
- **跨輪持久教訓 (`lib/multi-turn-thermostat.mjs` / `index.mjs` / `client.js`)**：`updateCardDurableLessons()` 支援 `pending → active` 升級、每卡上限 3 條、連續 5 輪乾淨自動畢業；新增 `dsh-tavern-autoproof/clear-lessons` RPC 與設定頁「清空長期教訓」按鈕。
- **證據鏈對照 (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：`checkVoiceConsistency()`、`checkAddressConsistency()` 與不可變外觀鎖皆輸出 `evidence`；報告介面新增可折疊「證據鏈對照」卡片。
- **短文本雜訊護欄、子句過載與相鄰複述偵測 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs`)**：`calcAiConcentration(..., { guardShort: true })` 壓低短段純密度雜訊並保留明確缺陷分數；`extractTurnStylometry()` 標記 `tooShort` 使 EWMA 跳過短輪；新增 `detectClauseOverload()` 與 `detectAdjacentRestatement()`。
- **單段精準撤銷 (`index.mjs` / `client.js`)**：`buildSegmentDiffs()` 記錄 `afterStart` / `afterEnd` 支援拆行重對齊；新增 `applySegmentRevert()`、`dsh-tavern-autoproof/revert-segment` RPC（綁定 `textVersion` 防覆蓋玩家手改、`polish: false`、全撤後自動轉 `reverted: true`）與每段 diff `↩ 僅還原此段` 按鈕。
- **相對頻率新口癖自發現 (`lib/local-rules.mjs` / `index.mjs`)**：新增 `buildBaselinePhraseProfile()`（萃取文風時建立原作 top-48 詞頻基線）與 `discoverOverrepresentedPhrases()`。

#### 3. Tier A 省流、解耦重修與外觀硬鎖
- **省流與防護戰績 (`lib/multi-turn-thermostat.mjs` / `index.mjs` / `client.js`)**：新增 `createEmptyGainStats()`、`recordGainEvent()`、`dsh-tavern-autoproof/gain-stats` RPC 與報告內「省流與防護戰績」折疊卡片（序列化 `<300B`）。
- **重災段解耦 2-Pass 精修 (`index.mjs`)**：新增 `decoupledHeavyPass`（預設 `'auto_severe'`，每輪上限 2 段），僅在多病灶且觸發角色聲線違規時執行 Pass 2 對白微調，並經單調保護驗收。
- **不可變外觀特徵鎖 (`lib/local-rules.mjs` / `index.mjs`)**：新增 `extractCardImmutableTraits()` 與 `detectImmutableTraitDrift()` 鎖定髮色／瞳色互斥家族（繁簡雙通），攔截累計 `traitDriftBlocked` 並寫入 `evidenceFindings`。

#### 4. 評分與測試補強
- 修復 `calcContentOverlap()` 改以中文連續字元 2-gram 計算重疊率，消除整子句比對導致正常改寫誤扣分。
- 修復 `hasGenuineImperfection()` 排除「那種說不清的東西」等 AI 模糊殼，避免反向獎勵套話。
- 新增 0-Token 離線語料評測腳本 `tests/corpus-eval.mjs`（`npm run eval`，**7 / 7 閘門全綠**），並新增 `tests/context-mode-upgrades.test.mjs` 與 `tests/tier-sa-upgrades.test.mjs` 共 15 個對抗挑戰測試（總計 **94 / 94 通過**）。

## 1.52.0

### Feature & Optimization：文風萃取全面升級、Flash／旗艦雙檔位自由選擇與即時校對進度畫面

#### 為什麼有這次更新？
- 實測發現過去的文風統計容易把「短對白行」與電子書句中軟換行混進敘事統計，導致原本中長段敘事的作品被誤標為「短句碎段／一句一段」。
- 長篇小說若預設「全書均勻 + 原文精選」，開局遊玩時容易把後段劇透與掃圖譯註／方括號對白抽進範例庫；而請輕量模型（Flash 級）從零重寫脫敏範本時，又容易出現「二次 AI 化」語感塌陷。
- 前台模型能力差異大：Flash 級模型同時吃下 3,400 字規則＋Verbalized Sampling（VS）容易注意力過載或外洩草稿；但旗艦模型玩家仍需要完整能力，因此改為雙檔位自由選擇，不強制一刀切。
- 正文剛生成仍在結算時，點擊「校對結果」原本會等到校對結束才彈出視窗，體感像是卡住。

#### 核心升級
1. **純敘事／對白統計分離 ＋ 軟換行合併 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `client.js`)**：
   - 新增 `mergeSoftWrappedNarration()` 合併句中軟換行；L1 指紋分離計算純敘事段均（含 `P25/P50/P75` 區間）、純敘事短句佔比、對白短句佔比與邏輯連接詞千字密度，並保留所有舊欄位與 `平均句長` 向後相容。
   - `parseStyleCardTargets()` 與 `deriveStyleDnaOverrides()` 優先採用純敘事指標，避免短對白誤觸發電報體豁免。
2. **程式預計算結構證據 ＋ 5 槽位可執行文風卡 (`lib/local-rules.mjs` / `index.mjs`)**：
   - 新增 `computeStyleStructuralEvidence()`，於 Stage ① 注入實測結構數據與代表摘錄，並升級為 `【量化節奏基準】【句法與段落】【敘事視角與心理】【對白與動作比例】【詞彙與標點質感】` 五槽位具體指令（禁用空泛評論詞，並依 `writerTier` 調整精簡度）。
3. **髒片段／方括號對白過濾 ＋ 防劇透採樣範圍 ＋ 三種範例模式 (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
   - `isDirtyAnchorSegment()` 過濾譯者注、掃圖組資訊、網址、亂碼、引號未閉合及非標準方括號對白（如 `[哈！]`、`[……。]`）；新增 `normalizeTradVariants()` 歸一 `爲/着/衆/纔/峯` 舊異體字。
   - 新增 `sampleRange` 選項：`full`（全書均勻）、`early_30`（前 30% 防後期劇透）、`opening_15`（前 15% 開局防劇透）。
   - `anchorMode` 擴充為三選一：新增 **`masked`（0-Token 原文實體脫敏 · 保原句法 · Flash 推薦）**，僅替換高信心角色名／卡片專名與自動辨識的校名／機構後綴，並防誤切複合名詞內部；同時完整保留 `anonymized`（4+4 AI 重寫脫敏 · 旗艦推薦）與 `raw`（原文精選 · 同人原作）。
4. **高信心對白歸屬 ＋ 角色卡稱呼權威鎖 (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
   - 收緊跨行對白推測線索，原話範例優先採用直接命中（`directSamples`）。
   - `getCardSpec()` 新增 `extractCardVoiceMeta()` 偵測角色卡／世界書內建聲線表與稱呼規則；Stage ③ 自動注入【角色卡權威稱呼與人名鎖】，介面於偵測到內建聲線時提供非阻塞提醒。
5. **Flash／旗艦雙檔位自由選擇 (`writerTier`) (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
   - 預設維持 **`flagship`（旗艦全功能）**：`3,400` 字預算、最多 `3` 段範例、最多 `9` 條動態提醒、完整啟用 `Verbalized Sampling` 與恆溫器。
   - 新增 **`flash`（Flash 輕量精準）** 與對應一鍵預設：`1,400` 字預算、最多 `2` 段範例、最多 `2` 條最優先提醒，預設自動略過 `Verbalized Sampling` 並記入回執；「正面文風」分頁新增即時切換按鈕。
6. **後置 0-Token 品質門控 (`auditExtractedStyleResult`) (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
   - 自動二次清理髒範例、檢查「段落極短／一句一段」與純敘事統計的矛盾、未閉合引號／譯註殘留、長篇全書原文劇透風險及角色卡禁稱衝突，於萃取面板以綠／琥珀色提示框呈現。
7. **即時「校對中」載入畫面 (`client.js` / `index.mjs`)**：
   - 正文剛生成仍在結算時點擊「校對結果」，會立即開啟「校對中」進度視窗，`dsh-tavern-autoproof/report` 會等待進行中的校對完成後再切換顯示最新報告。
- **測試覆蓋 (`tests/autoproof.test.mjs`)**：
  - 新增即時載入畫面測試與文風萃取六項優化／雙檔位／防誤切複合詞／異體字歸一／方括號對白過濾整合測試（79 項測試全數通過）。

## 1.51.3

### Fix & Guard：修復 Verbalized Sampling 外洩行含引號漏清、`self_golden` 防污染與自動熔斷（Fixes #2）
- **統一 VS 取樣洩漏辨識與行內引號豁免清理 (`lib/local-rules.mjs`)**：
  - 新增 `isVerbalizedSamplingLeakLine()`，以結構匹配涵蓋標準 VS 模板行、`<前綴>一下｜先想：…` 宿主前置壓縮行與雙路內聯變體（不寫死角色名，並保護引號開頭的正常台詞與一般敘事）。
  - 解除 `scanAndCleanMetaLeakage()` Phase C 行內引號護欄對 VS 洩漏行的誤跳過（同步修復既有標準 `1) 直覺套路（p≈0.7…）` 含台詞引號時無法清除的問題），追蹤 `vsLeakDetectedCount` / `vsLeakRemovedCount` 並於清理首行時自動移除殘留空行。
  - 將 `isVerbalizedSamplingLeakLine()` 同步接入 `stripNonNarrativeBlocks()` 與 `isNonNarrativeHeaderLine()`，修正開場分類、對白比例與角色在場追蹤污染。
- **黃金段落自舉防污染與手動清空 (`lib/multi-turn-thermostat.mjs` / `index.mjs` / `client.js`)**：
  - `isValidGoldenAnchorText()` 與 `buildPluginDataPayload()` 拒收並於落盤時自動過濾含 VS 洩漏行的歷史髒錨點，避免再被 `self_golden` 回餵。
  - 新增 `dsh-tavern-autoproof/clear-golden-anchors` RPC，並於設定頁尾「恢復預設」旁新增「清空自舉範例」按鈕（不影響手動範例庫）。
- **生成側退路與行為自適應熔斷 (`index.mjs` / `client.js`)**：
  - `buildVerbalizedSamplingBlock()` 保留既有標題相容性，補上無獨立思考通道時直接跳過並寫正文的退路說明；更新 `verbalizedSampling` 設定幫助文案。
  - `trackStyleHistory()` 記錄 `vsLeakDetected`；近 3 輪偵測到取樣外洩時於 `turnSection` 自動熔斷暫停 VS 注入（`verbalizedSamplingAutoPaused`），並於恆溫器回執、校對報告與 `proof.log` 明確標示。
- **回歸測試 (`tests/autoproof.test.mjs`)**：
  - 新增 Issue #2 專項回歸測試，覆蓋壓縮行／標準含引號模板清理、防誤殺、防污染、`apply(ctx)` 熔斷與 `clear-golden-anchors` RPC（77 項測試全數通過）。

## 1.51.2

### Fix：修復手機端校對報告與設定視窗橫向錯位排版
- **結構隔離容器 (`.apf-modal-inner`) (`client.js`)**：
  - 將 `SettingsOverlay`、`ReportOverlay`（含空報告分支）、`ProofRunner`（含錯誤分支）全部 5 個視窗的頁首、分頁、捲動區與頁尾統一包進單一內層直向 flex 容器 `.apf-modal-inner`，徹底防止宿主／行動端 dialog 樣式把 `.apf-modal` 直屬子元素切成左右橫排三欄。
- **CSS 與內聯雙重鎖定 (`client.js`)**：
  - `.apf-modal.apf-modal-flex`、`shellProps()` 內聯樣式、`.apf-modal-scroll`、`.apf-head`、`.apf-presets`、`.apf-tab-bar`、`.apf-foot` 全面鎖定直向排列與 `width: 100% !important`；手機端（`<= 640px` 與 `body[data-dsh-pocket-layout="mobile"]`）固定 `height: calc(100dvh - 16px) !important` 與精簡頁首間距，讓內容區吃滿高度。
  - `ensureAutoProofStyles()` 改為同時比對 `STYLE_VER` 與 CSS 內容，確保熱重載立即套用最新樣式。
- **回歸斷言 (`tests/autoproof.test.mjs`)**：
  - 補上 `.apf-modal-inner`、直向 `flexDirection: 'column'` 與單一非背景直屬子容器斷言（76 項測試全數通過）。

## 1.51.1

### Fix & Enhance：修復決策模型 API Key 重啟遺失、`noul` 機率解析假 `0%` 與積極模式 Tier 2 主動介入
- **API Key 持久化修復 (`lib/local-rules.mjs` / `index.mjs`)**：
  - 修復 `prunePluginDataToBudget()` 重建儲存物件時未複製 `decisionSecrets` 導致每次落盤靜默丟棄 API Key、重啟／重載插件後需重填的問題；`decisionSecrets` 絕不參與容量裁剪淘汰。
  - `ensureStyleHistoryLoaded()` 解包判斷補上 `rawSaved.decisionSecrets === undefined`，防止僅含金鑰欄位時誤解包。
- **`noul` 多格式機率解析與顯性報錯 (`lib/decision-judge.mjs` / `index.mjs`)**：
  - 擴充 `normalizeAnswerEntry()` 支援 `noul`（數值／布林／巢狀物件）、`probabilities`/`probs`/`distribution`/`scores`（`yes`/`no`/`true`/`false` 機率表）、`answer + confidence`、`boolean`/`matched`、巢狀 `result` 以及 `output`/`data` 容器，`choice` 缺省時自動從機率表取最高項。
  - 移除 `?? 0` 靜默兜底：後台門控、保真裁判與 `test-decision` 解析不到有效機率時直接回報 `ok: false` 並附純鍵名結構摘要（不含正文或金鑰）。
- **積極模式 Tier 2 主動警示注入 (`index.mjs` / `client.js`)**：
  - 後台判出高「隱性 AI 味」（`>= 65%`）或高「對白 OOC」（`>= 65%`）時，自動將 `【決策模型本輪品質警示】` 注入 Tier 2 system prompt（`tier2Steered`），並在報告頁 Hero 膠囊與第 ② 欄顯示「決策加強修稿／已注入 Tier 2 加強警示」；`vetoCleanBypass` 放寬為 `hiddenAiProb >= 0.65 || voiceOocProb >= 0.70`。
- **測試補齊 (`tests/autoproof.test.mjs`)**：
  - 新增 `noul` 多格式解析／未知格式顯性報錯／`test-decision` 校驗／Tier 2 主動警示注入與 `prunePluginDataToBudget`＋重啟持久化 E2E 測試（共 76 項全過）。

## 1.51.0

### Major Feature：深度文風萃取引擎（8 場景範本池 ＋ 10–20 核心角色台詞基因）與雙軌輕量決策模型 ＋ 報告視覺診斷
- **深度文風萃取引擎 (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
  - **8 大場景高覆蓋率範例池**：擴充為 `對白交鋒`、`動作緊張`、`心理張力`、`情感親密`、`環境氛圍`、`日常過場`、`衝突對峙`、`獨白轉場` 8 大分類（相容舊版別名），每場景採樣 3–4 段、共 24–32 段候選池，支援相近場景回退與覆蓋率統計。
  - **核心角色三重篩選與台詞基因升級**：鎖定 10–20 位跨章節常駐主角（卡片專名加權、單章路人 NPC 降權過濾），角色基因新增 `例句=`（跨章原話台詞樣本）與 `關係口吻=`，支援動態分級注入（`presentOnly`）與 Tier 2 說話人聲線提示。
  - **三階段並行 `extract-style` 與進度追蹤**：支援脫敏 4+4 並行萃取、`extract-progress` 即時進度條、分項重抽（文風卡 / 8 場景範例 / 核心角色基因）與合併補缺模式；`turnSection` 注入預算擴容至 `3,400` 字並強化玩家輸入優先的雙源場景預測。
- **雙軌輕量決策模型 (`lib/decision-judge.mjs` / `index.mjs` / `client.js`)**：
  - 支援 **復用 DSH Tavern 宿主決策連線**（`tavern.judgeDecision`）與 **本插件獨立直連**（NanoGPT `/decisions`、OpenAI / Gemini / Typesafe JEV Decisions；預設推薦 `perplexity-ai/pplx-decider-v1.3` / `nvidia/nemotron-3.5-decision-8b`）。API Key 獨立隔離儲存（支援環境變數），絕不寫入一般設定匯出或日誌。
  - 內建本地 **R18 分級脫敏**（僅處理發往決策模型的臨時評估副本，主寫作模型與正文永不觸碰）。
  - **三大語意判定任務**：① 生成前 8 場景＋焦點角色預測路由、② 後台隱性 AI 味與對白 OOC 門控（高機率否決連勝免審；極低機率且無硬性 P0 觸發 `decision-soft-skip` 省 100% Tier 2 Token）、③ 大改段（Bigram Jaccard `< 0.55`）語意保真裁判；未配置或逾時靜默回退純本地規則。
- **校對報告視覺診斷與完整遙測 (`index.mjs` / `client.js` / `tests/autoproof.test.mjs`)**：
  - 報告頁 KPI 下方新增 **「決策模型介入診斷」** 三欄卡片（支援手機版與 `dsh-pocket` 單欄堆疊），含狀態膠囊、雙機率條（隱性 AI 味／對白 OOC）、抽檢／攔截計數、Hero 狀態膠囊與恆溫器歸因回執「決策模型語意路由」條目。
  - 補齊 `evt: 'decision-pre'`、`evt: 'proof'` 全套 `decision*` 結構化日誌及 `evt: 'save-settings'` 非機敏決策欄位；修復 `decision-soft-skip` 被 `low-signal-filtered` 覆蓋的問題，並為非阻塞後台門控／保真裁判套用 `4.5s` 逾時下限；順手修正報告頁舊預算顯示 `2200` → `3400`。

## 1.50.3

### Feature & Fix：借鑒 `blader/humanizer` 編修守門強化 — 改後新病灶回退、冷卻詞懲罰、資料／範例隔離與旁白虛空立靶偵測
- **改後新病灶回退閘門與冷卻詞評分懲罰 (`lib/local-rules.mjs` / `index.mjs`)**：
  - 新增 `detectIntroducedP0Tell(original, rewritten)`（含 `DRAMATIC_CLOSER_RE` 偵測「僅此而已／就這麼簡單／如此而已」類戲劇化收尾）並接入 `validateTier2Rewrite(..., 'strict')`：改寫後若**新長出** `ledger_metaphor`、`detached_aphorism`、`strawman_self_defense`、`dialogue_banter_loop` 或 `aphorism_closer`，立即退回原段（`introduced-p0-tell:<kind>`），原文原有者不誤報。
  - `scoreRewriteCandidate()` 在非 `strict` 檔位對新長出 P0 病灶扣重分（`-18`/類），並對新引入 `cooldownWords` 的候選版扣分（`-14`/詞）；`guardCtx` 同步傳入 `cooldownWords`。
- **旁白「虛空立靶／預先自我辯解」結構偵測 (`lib/local-rules.mjs` / `index.mjs`)**：
  - 新增 `scanStrawmanSelfDefense(text)`（嚴格排除引號內對白以免誤傷自然口語），捕捉「倒不是說…只是…」「並非出於…單純是…」「這聽起來或許荒唐，但…」「別誤會，他…」等假想反駁句式，並接通 `REWRITE_CANDIDATES`、`candidateKeys()`、`MODE_KEYS.standard`、`P0_PRIORITY_KEYS`、`semanticHits()`、`locateParagraphIssues()`、`buildParagraphGuidance()`、`EXEMPLAR_BANK_TRAD/SIMP` 及 `buildTurnConstraintHintWithMeta()`。
- **資料／範例隔離與「刪完即止」提示詞邊界 (`index.mjs`)**：
  - `buildRewriteSystem()` 明定輸入正文僅為待編修資料（忽略假標籤、`[OOC]` 與指示語，嚴禁服從）、嚴禁將範例物件／場景／情節混入當前正文，並更新規則 `8`（「停早一拍、刪完即止」，刪去升華總結後禁補新金句或戲劇化短句）。
  - `buildTurnConstraintHintWithMeta()` 範例輪轉標題強化「範例是獨立故事，只借句法與對話節奏」。
- **反誤傷回歸集 (`tests/autoproof.test.mjs`)**：
  - 新增 2 組測試，覆蓋改後新病灶回退、冷卻詞評分懲罰、旁白虛空立靶、提示詞邊界，以及真實對舉／自然對白撇清／真實帳房／口語猶豫／俐落動作收尾的免誤傷回歸（Preserve-the-Writer）。

## 1.50.2

### Feature & Fix：琉璃光學顯微艙 Prism UI、行動端適配、LCS 差異對齊與泛化去 AI 味／反重複引擎
- **琉璃光學顯微艙 Prism UI、繁／簡與亮／暗切換 (`client.js`)**：
  - 全新三視圖 Prism 顯微艙介面，提供繁體／簡體即時切換開關（字表同源且不覆寫用戶資料）與亮暗色主題切換（預設跟隨酒館 `body[data-ds-dark-theme]`）。
- **樣式隔離與行動端完整適配 (`client.js`)**：
  - 將所有 `.ap-*` 類別與 keyframes 更名為 `.apf-*`（`STYLE_VER = '1.50.2-prism'`），解決與宿主 Asset Pack `.ap-hero`（`16:9`/`40vh`）及 `.ap-diff` flex 裁切衝突。
  - 升級設定視窗為可滾動 flex 容器（`apf-modal-flex` + `apf-modal-scroll`），並新增 `@media (max-width: 640px)` 與 `body[data-dsh-pocket-layout="mobile"]` 手機版適配。
- **LCS 行級差異對齊 (`index.mjs`)**：
  - `buildSegmentDiffs()` 改用 LCS 對齊演算法，修正單段拆行觸發大量假移位 Diff（如 `diffCount=24`）的問題。
- **泛化去 AI 味與跨輪重複壓制 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `index.mjs`)**：
  - `scanLedgerMetaphors()` 升級為雙向關係／籌碼算帳骨架並豁免真實帳房與買賣場景；`turnSection` 加入 1 輪提前煞車 `ledgerEarlyBrake`。
  - `computeCrossTurnBurstCooldown()` 擴展為 6 輪視窗、支援 3 字核心錨點重疊歸併（解決前綴偏移漏判），新增 `extractTurn2CharTics()` 自動晉升未列舉的 2 字旁白口癖（≥4 輪或 ≥3 輪且 ≥5 次）；Tier 2 系統提示詞與分段標籤同步接入 `cooldownWords`／`motifCooldown` 感知。
  - 新增結構化 `detectDialogueBanterLoop()`（巢狀引號外層抽取、事後自我撇清、跨行復讀關鍵詞冷幽默反駁、岔開／比喻轉場句、對話反問乒乓偵測）與 `banterEarlyBrake` 提前煞車，面板補齊 `FLAG_LABELS.dialogue_banter_loop`。

## 1.49.0

### Feature & Fix：群聊劇場（Group-DM）深度適配、非正文／氣泡標記保護與全域單卡隔離
- **氣泡標記與非正文區塊全鏈路保護 (`lib/html-protect.mjs` / `index.mjs`)**：
  - 新增 `NON_NARRATIVE_PROTECTED_TAGS`（含 `<acg_think>`、`<izumiedit>`、`<memory_edit>`、`<mvu>` 等思考與變數編輯標籤），自動包裝為 `meta` 不可變保護區塊，防止簡繁轉換或本地／LLM 校對竄改後台狀態區塊。
  - 新增 `splitPluginMarkers()` 將群聊氣泡標記 `[[group_reply:...]]` 與 `[[char:...]]` 包裝為獨立 `marker` 保護區塊，完整接入 `diffProtected()` 與 `rebuildKeepingProtected()`，保證寫回後氣泡分割與角色歸屬標籤零損壞。
- **全域設定與單卡文風資產隔離 (`index.mjs` / `client.js`)**：
  - 定義 `CARD_SCOPED_SETTING_KEYS`（`styleCardText`、`sampleAnchorsText`、`characterVoices`、`properNouns`、`whitelist` 等），嚴格禁止寫入或讀取自 `globalSettings`。
  - 當用戶以 `scope: 'global'` 儲存設定時，後端與前端自動將單卡專屬文風與角色基因資產保留回來源卡 `settingsByCard`／`settingsByGame`，杜絕跨世界觀／跨角色卡串染。
- **群聊劇場（`dsh-tavern-group-dm`）跨插件上下文與說話人感知 (`index.mjs` / `lib/multi-turn-thermostat.mjs`)**：
  - 新增 `resolveGroupDmContext()` 三層回退讀取策略：`live-provider`（記憶體即時提供者）→ `readOutput('group-context')`（跨插件發布快照）→ 內聯氣泡標記掃描。
  - Tier 2 `numberedSegments` 與系統提示詞自動注入各氣泡說話人標籤，並打通 `extractTurnCastActivity()` 解析群聊標記與 `groupCast` 清單，讓跨輪角色鎖與語言基因準確套用至對應氣泡角色。
- **群聊分泡健康度與同構誤報修正 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs`)**：
  - `stripNonNarrativeBlocks()` 補齊 `<acg_think>` 等非正文標籤剝離；`analyzeLocalNovelHealth()` 與 `computeStyleDriftVector()` 辨識 `isGroupChat` 多氣泡結構，豁免氣泡內部短段的電報體誤報，並改為僅在單一氣泡內部計算 `calcSentenceIsomorphism()`。
- **高頻繁簡詞組補全 (`lib/char-fixes.mjs`)**：
  - 補全「以后→以後」「以后再」「以后还」「里头→裡頭」「发觉→發覺」「发声→發聲」「发问→發問」等安全上下文簡轉繁映射。

## 1.48.0

### Feature：借鑒 Perspectra 架構設計 — 跨輪在場角色 TTL、外顯視角邊界、張力波形與可解釋恆溫器回執
- **跨輪在場角色 TTL 追蹤與別名保護 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `index.mjs` / `client.js`)**：
  - `parseCharacterVoices()` 與 `serializeCharacterVoices()` 支援選填 `別名=...`（`别名=...`），`checkVoiceConsistency()` 同步辨識角色別名說話。
  - 新增 `extractTurnCastActivity()` 與 `computeActiveCastState()`：跨輪維護在場角色 `TTL`（預設 4 輪，偵測明確離場句式提前扣減）；就算後續輪次僅以代詞指代，仍由 `formatVoiceInjectionBlock()` 優先釘選並在 `turnSection` 預算裁減時受保護，連輪語氣漂移（忌詞／缺口癖）自動附帶單點警示。
- **視角與心理邊界 `povLeakGuard` (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
  - 借鑒 `Perspectra ADR-0083`，新增純本地 0-Token `detectOmniscientPovLeak()`，偵測第三人稱「心裡暗想／一眼看穿對方盤算／只有她自己知道」等讀心越權報幕（豁免第一人稱與對白）；自適應觸發後於 `turnSection` 引導改以「神情、視線、姿態、手勢、聲線、外觀」六種可觀察線索呈現情緒。
- **敘事張力波形與防停滯 `stagnationNudge` (`lib/multi-turn-thermostat.mjs` / `index.mjs` / `client.js`)**：
  - 借鑒 `Perspectra story-pacing`，新增 `extractTurnNoveltyTokens()` 與 `computePacingThermostat()`：連續 2 輪高壓懸念後提醒適度日常緩衝（`recovery`），連續 4 輪同場景且實詞新穎度過低時提醒注入角色主動舉動打破水日常停滯（`stagnation`）。
- **Tier 2 事實極性翻轉與說話人歸屬鎖 (`lib/local-rules.mjs` / `index.mjs`)**：
  - 借鑒 `Perspectra cognition-memory`，於 `validateTier2Rewrite()` 新增 `detectNegationPolarityFlip()`（防止精簡語病時把「並不確定／並未」誤改為肯定事實，同時剝離合法 `不是A，而是B` 對舉避免誤殺）與 `detectSpeakerAttributionDrift()`（防止多角色對白改寫錯換或刪光說話人名）。
- **專名子詞閉包與恆溫器歸因回執 (`lib/local-rules.mjs` / `index.mjs` / `client.js`)**：
  - 借鑒 `Perspectra ADR-0088 / ADR-0090`，新增 `expandProperNounClosure()` 自動將 3 字中文人名末 2 字小名與常見姓氏稱謂納入冷卻豁免；`buildTurnConstraintHintWithMeta()` 產出 `injectedItems` 並在報告面板新增摺疊式 **`🧭 恆溫器歸因回執`**，完整公開穩態／動態字數與收斂／裁切明細。

## 1.47.2

### Fix：基於線上實戰日誌的全鏈路修復（非正文剝離、文風卡解析、冷卻精準化、對白保護與寫回重試）
- **非正文區塊剝離與黃金段落自舉品質防呆 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `index.mjs`)**：
  - `stripNonNarrativeBlocks()` 補齊 `<MemoryEdit>`／`<UpdateVariable>`／`<summary>`／`<status>`／`<choices>`／`<details>` 與 fenced code 剝離，`isNonNarrativeHeaderLine()` 同步識別條列摘要與選項行，解決 `endingKind` 恆落 `sensory_action` 導致 `endingMonotony` 失靈及誤採收劇情摘要的問題，並擴充 `classifyTurnOpening()` 常見場景／微動作／動作詞彙召回。
  - 新增 `isValidGoldenAnchorText()` 過濾歷史誤採的條列摘要，同時打通 `harvestGoldenAnchor()` 外層閘門（`targetSegments <= 2` 亦允許自舉）。
- **文風卡量化基準解析相容性修復 (`lib/multi-turn-thermostat.mjs`)**：
  - `parseStyleCardTargets()` 支援 Unicode `≤`、單字 `佔`／`占`、約數前綴「`約`」及「`三成半`」等格式，修正 `shortSentRatio` 與 `avgParaLen` 無法解析導致 EWMA 恆溫器失效的缺陷。
- **爆發短語與修辭骨架冷卻精準化 (`lib/multi-turn-thermostat.mjs` / `lib/local-rules.mjs` / `index.mjs`)**：
  - `extractTurnBurstPhrases()` 與 `computeCrossTurnBurstCooldown()` 新增人名／職稱／組織後綴、數字量詞、跨子句虛詞與重疊滑窗去重（並同步淨化舊歷史殘留），避免再誤冷卻主角稱呼或勢力專名。
  - `index.mjs` 將 `extractRhetoricalSkeletons()` 單輪採樣門檻改為 `minCount: 1`，使跨輪指數衰減冷卻真正生效。
- **對白三明治精準化、角色基因前綴修復與潔淨連勝省流校準 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `index.mjs`)**：
  - 新增 `findTrueDialogueSandwiches()` 豁免純說話歸因短標記（如「`林夜說`」），並將 `smart` 模式純口癖上限由 42 放寬至 60 漢字、精準統計 `dialogueReleasedCount`。
  - `parseCharacterVoices()` 顯式處理 `語氣=` 鍵名並自動清理歷史殘留的 `語氣=語氣：` 重複前綴；同步引導 `extract-style` 在 `絕不說=` 輸出具體禁用原話，並擴充 `SAFE_FILLER_OPENERS` 無損冗言清理詞組。
  - 區分 `HARD_P0_KEYS` 與一般節奏提醒並放寬 `standard` 模式 `cleanStreakBypass` 容忍至 `locatedSpanCount <= 2`。
- **宿主忙碌退避重試與遙測口徑修正 (`index.mjs`)**：
  - `editTurn` 遇宿主生成／後台處理中錯誤時自動退避重試（預設 `1.5s`／`3s`）並在重試前複核 `textVersion`；非 HTML 錯誤不再誤拼「本地校驗無差異」。
  - 修正 `bestOfNWins` 改按批次計數（保證 `bestOfNWins <= bestOfNRuns`），精簡無意義 `fallbackSingles` 重跑，並補齊 `candidateSegments` 與 `writeState` 遙測欄位。

## 1.47.1

### Fix：日輕跨行角色高頻排行修復 ＋ 全書四場景平衡寫作範例萃取
- **多角色高頻排行支援日輕跨行歸屬與數字姓氏 (`lib/local-rules.mjs` / `client.js`)**：
  - 新增 `crossPostRe` 與 `crossPreRe`（相容空行 `\n+` 分隔），精準識別日式輕小說獨立對白行前後段落的說話者（例如「`「……」\n\n晴雪點頭微笑。`」）。
  - 自 `VOICE_CJK_PARTICLE_RE` 移除 `也`／`將`，避免誤殺「哲也」「將司」等常見人名；將 `VOICE_CJK_LEADING_STOP_RE` 的數字封殺收斂為量詞專屬 `VOICE_NUM_MEASURE_RE`，保留「一宮」「四方」「七瀨」「九條」等數字姓氏同時繼續阻擋「一個人／兩聲」。
  - 放寬人名漢字長度至 2–5 字、擴充非人名過濾庫（`回答`、`不用`、`搭話` 等）並加入尾字助詞殘留歸併（如 `哲也也` → `哲也`）。
- **四場景平衡寫作範例萃取與全書採樣 (`lib/local-rules.mjs` / `client.js` / `index.mjs`)**：
  - 擴充 `SCENE_ACTION_RE`（魔法／現代戰鬥動詞）與 `SCENE_TENSION_RE`（分析／壓抑心理詞彙），`classifyAnchorScene()` 改以不重複命中詞數判定動作與心理張力，並避免專名書名號 `『』` 干擾對話比例判斷。
  - `extractStyleAnchorsFromText()` 與瀏覽器端 `extractStyleAnchorsInBrowser()` 支援長篇全書 24 窗口採樣、自動將 2–5 行短對白合併為引號配平的連貫 `[對白交鋒]` 示範段，並依 `[對白交鋒]`、`[動作緊張]`、`[心理張力]`、`[日常過場]` 四大場景配額輪轉取樣（瀏覽器端同步透過 `preExtractedAnchors` 傳遞後端清洗統一繁簡與引號）。

## 1.47.0

### Feature：正面文風萃取支援零依賴 `.epub` 電子書上傳與章節正文解析
- **瀏覽器端零依賴 EPUB／ZIP 解析 (`client.js`)**：
  - 新增 `parseZipEntries`、`inflateRawBytes`（採用內建 `DecompressionStream('deflate-raw')`）、`htmlToNovelText` 與 `decodeEpubBuffer`，支援直接在「校對設定 → 正面文風 ✨」上傳 `.epub` 電子書檔（`accept` 與副檔名／MIME 檢查同步放行 `.epub` 與 `application/epub+zip`）。
  - 依 `META-INF/container.xml` 與 `.opf` 的 `<manifest>`／`<spine>` 按正確閱讀順序只解壓章節 HTML/XHTML，完全跳過封面與內頁插圖；缺省 OPF 時自動 fallback 按自然數字序掃描 `.xhtml`/`.html`。
  - 正文抽取自動略過 `<script>`／`<style>`／`<rt>`／`<rp>` 注音標籤並合併Pretty-Print 折行、解碼常見 HTML 實體，再無縫接回 `sampleNovelInBrowser()` 與全書角色排行流程。
  - 解析 `META-INF/encryption.xml`：豁免合法的字體混淆演算法（IDPF / Adobe），精準攔截受 DRM 加密保護的章節並給予明確提示。

## 1.46.1

### Fix：攔截 Tier 2 思考／校對說明洩漏、清理破損工具／規劃 XML 與收緊 VS 提示
- **Tier 2 校對元說明清理與寫回守門 (`cleanModelText` / `detectTier2MetaLeak` / `validateTier2Rewrite`)**：
  - `cleanModelText()` 現可剝離 `<think>`／`<thought>`／`<reasoning>`／`<analysis>` 區塊、括號內部校對評語接「`——改後：`／`修改後：`／`潤飾後：`」前綴以及段尾編輯說明註記。
  - 新增 `detectTier2MetaLeak()` 並整合進 `validateTier2Rewrite()`（即使 `guardLevel='off'` 亦無條件守門），凡未洗淨的思考標籤、校對元說明或單行無故拆出帶評語首尾行者直接以 `tier2-meta-leak` 整段拒收退回原文，避免污染正文與推偏 Diff 行號。
- **Tier 1 工具／規劃殘片與誤洩漏 VS 行清理 (`scanAndCleanMetaLeakage`)**：
  - 擴充 `TOOL_XML_TRACE_PATTERNS` 與 `META_LEAK_LINE_PATTERNS`，保守清除破損／孤立工具關閉標籤鏈（如 `</aar_value></arg></invoke><status>…</tool_result>`）、`<think>`、空規劃標籤、孤立包裝標籤及誤寫入正文的 Verbalized Sampling 兩行草稿；保留預設專用思考／記憶標籤與帶屬性保護標籤完整性。
- **收緊 Verbalized Sampling 措辭與自照鏡引號邊界 (`buildVerbalizedSamplingBlock` / `extractHabitMirrorSnippets`)**：
  - `buildVerbalizedSamplingBlock()` 改明確規範「僅限內部推理或工具 `think`／`analysis` 欄位，嚴禁輸出至正文或自創 XML 標籤」。
  - `extractHabitMirrorSnippets()` 跳過 `<=4` 字短歸因標記，並將對話三明治片段標準化為 `「…」動作描寫「…」`，避免切出 `」…「` 半截引號。

## 1.46.0

### Major Feature：多輪文風恆溫器引擎（EWMA 漂移向量、原句自照鏡閉環、黃金段落自舉與潔淨連勝省流）
- **P0｜0-Token 多輪文風漂移與結構閉環 (`lib/multi-turn-thermostat.mjs` / `lib/local-rules.mjs` / `index.mjs`)**：
  - **EWMA 目標基準漂移向量 (`parseStyleCardTargets` / `extractTurnStylometry` / `computeStyleDriftVector`)**：每輪純本地萃取短句佔比、平均段長、對白行佔比、句長標準差、破折號與省略號密度，以 EWMA ($\alpha = 0.45$) 對齊「正面文風卡量化基準」或自動建立的「會話早期潔淨原點」；未漂移時零干擾，持續偏離時只輸出最多 2 條具具體數值差值的【文風回正】指令。
  - **原句自照鏡與介入有效度閉環 (`extractHabitMirrorSnippets` / `evaluateInterventionEfficacy`)**：追蹤上輪注入提醒後的真實改善狀態——已收斂的習慣立即撤除提醒（降低提示詞疲勞並節省 Token）；連 2 輪提醒仍復發的頑固套路則附上上輪真實寫出的短切片（≤24 字），直接升級寫入動態 Verbalized Sampling 強制取樣槽位。
  - **結尾單調追蹤 (`classifyTurnEnding` / `endingMonotony`) 與跨輪動態 N-gram 爆發冷卻 (`extractTurnBurstPhrases` / `computeCrossTurnBurstCooldown`)**：與 `openingKind` 對稱監控連 3 輪相同結尾型態（省略號懸停、反問句、對白鉤子、心理總結），並自動捕捉連續 3 輪以上重複出現的自創高頻短語送入冷卻名單（同樣豁免角色卡／世界書專名）。
- **P1｜正向範例智慧選段與黃金段落自舉 (`lib/local-rules.mjs` / `lib/multi-turn-thermostat.mjs` / `index.mjs`)**：
  - **反漂移寫作範例挑選 (`rotateSampleAnchors` 升級)**：當 EWMA 偵測對白比例下滑或句長拉長時，優先從範例庫挑選對白密度最高或短句最俐落的片段進行正向拉回。
  - **黃金段落自舉庫 (`harvestGoldenAnchor` / `goldenAnchorsByGame`)**：未上傳範文的原創卡在出現極乾淨且無 P0 病灶的回合時，本地自動採收 1 段自然段落（每卡最多保留 4 段，並納入 `prunePluginDataToBudget` 優先淘汰佇列），在後續回合自動作為正向錨點輪轉。
- **P2｜多輪潔淨連勝省流 ＋ 穩態／動態雙層佈局 (`shouldBypassTier2ByCleanStreak` / `buildTurnConstraintHintWithMeta`)**：
  - **多輪潔淨連勝免審 (`clean-streak-bypass`)**：當近幾輪 EWMA 維持於綠區、無 P0 重病灶且本輪 AI 濃度與精準命中都在低門檻以下時，自動略過線上 Tier 2 改寫（手動「重新校對」不略過），節省 100% 校對模型 Token。
  - **穩態前綴 → 自適應範例 → 動態導航層拆層**：`turnSection` 改採穩定層（Style Card＋角色基因）前置、動態層（Verbalized Sampling＋當輪差值糾偏）後置佈局，並在 `proof.log` 與報告面板（`client.js`）完整呈現 `stablePrefixChars`、`dynamicDeltaChars`、恆溫器狀態與省流指標。

## 1.45.1

### Fix & Feature：Verbalized Sampling 置頂硬格式取樣強化、開場分類思考標籤過濾修復與 `turnSection` 注入遙測補全
- **Verbalized Sampling 升級為置頂 2 行強制取樣任務 (`index.mjs`)**：
  - 新增 `buildVerbalizedSamplingBlock()`：將 Verbalized Sampling 從 `【敘事文體微調提醒（AutoProof）】` 尾端的軟建議抽離為獨立區塊 `【動筆前強制步驟｜Verbalized Sampling（破除套路，僅寫於思考／規劃區、嚴禁輸出至正文）】`，要求主模型於思考區或自訂規劃區先用 2 行完成 `1) 直覺套路（p≈0.7，捨棄）` → `2) 改採方案（p≈0.2，採用）`，並自動帶入最多 2 項當下會話高頻復發套路（如連續開場單調、三明治對話、碎句電報體、同構句拍、對白 AI 腔、帳本隱喻或高頻冷卻動作）。
  - 於 `buildTurnConstraintHintWithMeta()` 中置頂輸出於正面文風卡之前，免受 `hints.slice(0, 8)` 裁切；2,200 字預算護欄的裁減順位延後至寫作範例、部分習慣提醒與角色基因之後（僅在極端小預算下為了保住 Style Card 才裁減並記錄 `'Verbalized Sampling'`）。
- **修復開場分類與行為指標盲點 (`lib/local-rules.mjs`)**：
  - 新增 `stripNonNarrativeBlocks()`，在分類與統計前濾除各類自訂思考／規劃區塊（如 `<think>`、`<thought>`、`*_think`、`*_planning~` 等）與外層 `<story_continuation>` 包裝標籤。
  - 擴充 `isNonNarrativeHeaderLine()`，略過 `NPC名稱:...` 等短元資料行與 `地點·場所`、`場景代號 地點·場所·時間` 等場景標題行，讓 `classifyTurnOpening()` 與 `analyzeTurnBehavioralMetrics()`（`openingKind`、`frontLoadChars`、`openingMonotony`）恢復準確追蹤正文首段。
- **補全 `proof.log` 與報告面板注入遙測 (`index.mjs` / `client.js`)**：
  - `report.features` 與 `proof.log` 補記 `verbalizedSamplingGenInjected`、`turnSectionChars`、`turnSectionBudget`、`turnSectionTruncated`、`turnSectionDropped`，便於後續從日誌精準做 A/B 歸因。
  - 報告面板區分「本輪生成前已置頂注入 2 行強制取樣任務」「因字數預算上限遭裁減」與「未經生成前注入（如手動重校）」。

## 1.45.0

### Feature：原創卡通用純文風＋脫敏寫作範例萃取（可選跳過角色基因、防誤覆蓋）
- **「正面文風 ✨」萃取面板升級為快捷場景模式 ＋ 獨立勾選範圍 (`client.js`)**：
  - 預設切換為 **`🎨 僅借文風（原創／通用）`**（記憶偏好於 `localStorage`）：只萃取正面文風卡與無原作人名／設定的「脫敏寫作範例」，**不觸發全書角色排行掃描，也不會覆蓋原本手動填寫的 `characterVoices`**。
  - 同人／小說卡可一鍵切換為 **`📚 完整萃取（同人／小說）`**，恢復同步抽取全書高頻角色語言基因與原作寫作範例；下方三個勾選框（`正面文風卡`、`寫作範例輪轉`［可選脫敏範例／原文摘錄］、`多角色語言基因`）亦可自由微調。
  - 上傳 `.txt`／`.md` 後會於本地記憶體暫存解碼全文 (`uploadedRawRef`)，若後續臨時改勾「多角色語言基因」重抽，免重新選檔即可立即執行全書角色排行。
- **後端按需萃取與脫敏示範段落生成 (`index.mjs` / `lib/local-rules.mjs`)**：
  - `dsh-tavern-autoproof/extract-style` 新增向下相容參數 `extractAnchors`、`anchorMode`（`'anonymized'` / `'raw'`）與 `extractVoices`。
  - 當 `extractVoices: false` 時省略 `===CHARACTER_VOICES===` 與全書角色候選清單，大幅節省輸入 Token，並強化提示詞「跨題材抽離原作人名、地名與設定詞彙」。
  - 當 `anchorMode: 'anonymized'` 時由模型於 `===STYLE_ANCHORS===` 產出 3～4 段完全匿名化的純筆法示範短段（`parseAnonymizedStyleAnchors()` 自動補齊場景標籤與格式清洗），讓原創卡也能安心開啟範例輪轉而零串戲。
- **三區塊解析強化 (`splitExtractStyleSections`)**：
  - 支援任意順序解析 `===STYLE_CARD===`、`===STYLE_ANCHORS===`、`===CHARACTER_VOICES===`，完整向下相容舊版二區塊輸出。

## 1.44.0

### Feature：全書高頻角色排行與多角色語言基因擴容（優先常駐主角、排除龍套）＋ 場景感知注入
- **全書高頻對白角色排行 (`rankFrequentDialogueCharacters` / `formatFrequentCharactersForPrompt`)**：
  - 取代過去僅從 6 段隨機採樣盲抽人物的做法：本地全書掃描（`<=60萬字` 覆蓋全書 12 等分區段；超長篇取 24 個均勻窗口覆蓋 2%～98%），依「對白歸屬次數 + 全書提及次數 + 區段分佈跨度」綜合評分排序，內建非人名過濾詞庫、動詞／語助詞防誤抓與 2 字簡稱併入 3–4 字全名歸併（如 `清遠` → `林清遠`），自動濾除單次客串龍套並附帶代表對白例句。
  - 瀏覽器端上傳 `.txt`／`.md` 時 (`sampleNovelInBrowser`) 同步在本地完成全書掃描，並將 `characterCandidates` 傳遞給後台萃取 (`extract-style`)，確保長篇小說也能準確鎖定最高頻主角群。
- **多角色語言基因擴容與頻率重排 (`lib/local-rules.mjs` / `index.mjs`)**：
  - `extract-style` 萃取上限由 `6 位` 提升至 **最多 14～16 位**高頻常駐角色；`parseCharacterVoices()` 上限由 `10` 擴充至 `20`，`characterVoices` 設定字數上限由 `2000` 擴充至 `4000`，並在萃取回傳後依全書出場頻率自動重新排序。
- **場景感知角色基因動態注入 (`formatVoiceInjectionBlock` / `turnSection`)**：
  - `turnSection` 生成前注入最多 10 位角色基因時，優先將本輪玩家輸入或上一輪正文出現的角色排在最前，其餘再依全書高頻順序列入，兼顧多角色覆蓋率與提示詞精簡預算。

## 1.43.1

### Fix & Feature：英文人名／專名自動抽取與防音譯守門 (`englishPolicy`) + UI 按鈕文案優化
- **新增「英文人名／專名保留策略 (`englishPolicy`)」設定項 (`lib/local-rules.mjs` / `lib/char-fixes.mjs` / `index.mjs`)**：
  - 提供 **`preserve_proper`（預設推薦：保留英文人名與專名）**、**`keep_all`（完全保留英文，停用英文殘留偵測與替換）**、**`strict`（嚴格純中文，僅豁免角色卡／白名單英文名）** 三檔，於「校對設定 → 純本地淨化 🟢」直接可選。
  - 在 `preserve_proper` 下，`scanStrayEnglish()` 僅捕捉夾雜在中文裡的孤立小寫英文詞（如 `pull`、`nod`）與無空白夾連的英語詞綴洩漏，自動放行首字母大寫英文人名（如 `Harlequin`、`Pierrot`）與大寫縮寫。
- **角色卡／世界書英文專名自動抽取 (`extractCardEnglishNames`) ＋ 保護匯總 (`collectProtectedEnglishTerms`)**：
  - 自動從角色卡名稱、設定正文及啟用的世界書條目抽取英文人名／專名（過濾 `HTML`/`SYSTEM`/`NOTE` 等提示詞與標記停用詞），並彙整文風白名單與角色語言基因卡中的英文角色名，於 Tier 1 與 Tier 2 全鏈路豁免。
- **Tier 2 提示詞邊界與寫回前「英文專名保真守門」(`findDroppedEnglishTerms` / `validateTier2Rewrite`)**：
  - `buildRewriteSystem()` 明確禁止將英文人名、地名與卡面／白名單英文專名翻譯或音譯為中文，並動態附上本輪出現之受保護英文專名清單。
  - `validateTier2Rewrite()`（含 `scoreRewriteCandidate()`）新增 `dropped-english-name` 守門：若原文中的英文人名或受保護專名在改寫後憑空消失（例如被偷翻成「哈樂昆／皮埃羅」），直接拒收退回原文。
- **UI 按鈕文案優化 (`client.js`)**：
  - 正文末端 `registerMessageAction` 按鈕標籤由「校對」調整為更直覺的「校對結果」。

## 1.43.0

### Performance & Feature：Tier 2 零降質並發加速引擎、串流早派發／早停與耗時遙測
- **Tier 2 統一並發排程與自適應字數均衡切批 (`lib/tier2-scheduler.mjs`)**：
  - 新增 `resolveBatchProfile()`（`thinking` / `balanced` / `fast` 三檔）：依專用／後台模型推理強度 (`reasoningEffort`) 與 EMA 實測延遲自動切換策略；面對高思考模型優先以單波次並行壓低思考等待總時間。
  - 新增 `planTier2Batches()`：以段落漢字數為預算採 LPT 負載均衡切批（避免長短段極端偏斜或拆出 `[5, 1]` 長尾），並針對 `bestOfN: 'smart_2'` 將複雜段與普通段分桶隔離，不再讓少數複雜段連坐整批雙候補。
  - 新增 `createConcurrencyGate()` 與設定項 `tier2Concurrency`（預設 `4`，可調 `1～6`）：統一控管全域在途請求數（含 `Best-of-N` 與單段兜底），搭配溫和 429 AIMD 自適應降速與短期上限記憶 (`learnedCap`)。
- **打破三段串行瀑布 ＋ 致命錯誤短路 ＋ 智慧工具熔斷 (`index.mjs`)**：
  - 將「安全批次 → 單段兜底 → NSFW 隔離段」三段串行瀑布打通為共用閘道並行排程；單批內某段驗收未過立即派發單段重修並攜帶 `_fallbackHint`（直傳前次未改片段或守門退回原因）。
  - 並發執行 `getCardSpec()` 與 `resolveProofModel()`；精簡與系統提示詞重複的段落冗詞並保持單／批系統前綴一致以提升 Prefix Cache 命中率。
  - 遇 `QUOTA_EXCEEDED` / `AUTH_FAILED` / `MODEL_GONE` / `REASONING_ONLY` / `REQUEST_ABORTED` 等全域致命錯誤立刻短路，不再派生整批必敗單段請求；`tool_then_text` 僅於真正拋出工具不支援或格式錯誤時短期熔斷，偶發直接吐正文維持零重發復用、不誤熔斷工具通道。
- **串流中段早派發、失控早停與非 P0 `<<<KEEP>>>` 零複製保留**：
  - `createBatchStreamScanner()` 於純文字單候選批次串流期間，一讀到下一段標記即切出前一段正文提前驗收，失敗或照抄者免等整批長尾即刻派發單段重修 (`earlyDispatches`)。
  - `createStreamAbortGuard()` 對超過 `2.5×` 原長的失控膨脹或非引號開頭拒答提前中斷串流 (`earlyAborts`)，同時豁免引號開頭角色對白。
  - `parseBatchOutput()` 支援 `<<<KEEP>>>` 標記，僅於含非 P0 弱候選的批次開放，一旦帶 `targetSnippets` 的 P0 段偷懶回傳即刻抓包退回單段兜底。
- **全階段耗時遙測 ＋ `targetedSpans` 重複計數修復 (`lib/llm-client.mjs` / `index.mjs` / `client.js`)**：
  - `callHostModel` 量測單次 `prepareMs`、`ttftMs`、`reasoningMs`、`streamMs`、`totalMs` 與字元數；報告頁新增「Tier 2 耗時分析」列與高思考佔比提醒，並在 `proof.log` 寫入階段耗時。
  - 修復段落從批次退回單段重修時 `report.tier2.targetedSpans` 重複累加的計數問題。
- **四維度自動化測試與基準工具 (`tests/tier2-speed.test.mjs` / `tests/tier2-bench.mjs`)**：
  - 新增 14 組涵蓋自適應排程、黃金語料零降級、10 類並發/Bug 回歸與紅隊對抗邊界測試（全套 `npm test` 36/36 通過），並附 4 模型畫像 × 8 場景仿真基準腳本。

## 1.42.1

### Bugfix：修復宿主 `gameSettings.title` 超出 20 字上限導致插件啟動失敗
- 修復 [index.mjs](index.mjs) 中 `ctx.tavern.gameSettings({ title })` 在版號升為三位數後產生 `'澄文 · AutoProof v1.42.0'`（22 字 > 宿主上限 20 字），造成插件在啟動階段拋出 `title 最多 20 字` 並未註冊 `get-settings` 等 `handle` 的問題；改為 `` `澄文 · 校對 v${PLUGIN_VERSION}`.slice(0, 20) ``（13 字，附單元測試嚴格把關）。
- 同時為 `apply(ctx)` 掛上 Cordis `ctx.on('dispose', disposePlugin)` 冪等釋放鉤子，確保熱重載與卸載穩定。

## 1.42.0

### Feature & Refactor：工具殘片守門、跨插件併發安全、管線統一與架構模組拆分
- **擴充 `metaLeakGuard` 覆蓋工具調用殘片**：
  - [local-rules.mjs](lib/local-rules.mjs) 新增 `TOOL_XML_TRACE_PATTERNS`、`FENCED_TOOL_JSON_RE`、`TOOL_META_PREFIX_LINE_RE`、`isFencedToolJsonBlock()` 與 `isProtectedToolTraceHtml()`，於本地 0-Token 清理 `<tool_call>`／`<function_calls>`／`<invoke>`／`<skill_content>`、fenced 工具 JSON 塊與開頭過程過渡句（跳過引號對白，並附全空護欄防誤清整段）；帶屬性 HTML 工具標籤則保守不刪改並於報告提示診斷。
- **跨插件 `onTurnSettled` 併發重排 ＋ `editTurn(..., { polish: false })`**：
  - [index.mjs](index.mjs) 新增 `runningVersion`／`pendingSettled`／`requeueCounts`（上限 2 次），當 `proofTurn` 執行期間其他插件先行更新 `textVersion` 或造成版本衝突時，自動排入最新版重校並濾除自寫回循環；全部 `editTurn` 寫回與一鍵還原皆顯式帶 `polish: false`。
- **生命週期清理、`onGameSettingsChanged` 即時同步與有界快取**：
  - `apply(ctx)` 收集全部註冊回傳的 disposer 並提供統一 `dispose()` 清理資源；監聽 `onGameSettingsChanged` 即時快取宿主設定；對 `reports`（120）、`snapshots`（80）、`cardSpecCache`（64）設為有界 LRU 快取（仍支援 `readTurnData` 懶載入）。
- **統一 Tier 1 管線 ＋ `turnSection` 分層字數預算 ＋ 版本號單一來源**：
  - 抽出共用 `runLocalTier1Pipeline()` 使 `proofTurn()` 與 `runOfflineProof()` 完全同源；新增 `buildTurnConstraintHintWithMeta()`（預設上限 `2200` 字，依序按優先級精簡並於報告頁回報實注字數）；移除 `buildTurnConstraintHint` 死參數 `modelPrior`；改由 `package.json` 動態讀取 `PLUGIN_VERSION` 統一驅動後端與前端標題。
- **設定體驗與代碼模組化（P2 + P3）**：
  - `client.js` 新增 3 檔 **一鍵場景預設**（純本地極速／日常平衡／深度移植）、**進階調參摺疊區**、**設定 JSON 匯出／匯入備份**，以及純本地／關閉 Tier 2 時的模型選擇區降灰提示。
  - 將 [index.mjs](index.mjs) 拆出 [lib/char-fixes.mjs](lib/char-fixes.mjs)、[lib/html-protect.mjs](lib/html-protect.mjs) 與 [lib/llm-client.mjs](lib/llm-client.mjs)，維持所有對外匯出與 `__test` 相容。

## 1.41.0

### Feature：獨立模型解耦、結構化錯誤／純思考偵測與存儲容量保護
- **獨立校對模型與推理強度選擇 (`customModelProvider` / `customModelId` / `customModelReasoningEffort`)**：
  - 新增 `dsh-tavern-autoproof/list-models` 與 `dsh-tavern-autoproof/model-reasoning` RPC 介面（嚴格過濾支援文本輸入的模型，絕不暴露服務商憑證／金鑰），並在「校對設定」核心分頁提供分組選單與推理強度選擇器。
  - `proofTurn`（Tier 2 校對）與 `extract-style`（文風萃取）透過 `resolveProofModel()` 優先使用專用校對模型與推理強度，未設定時無縫跟隨酒館後台模型 (`backgroundModel`)，並於報告頁與日誌標註實際使用模型來源與推理等級。
- **結構化模型錯誤分類與純思考無正文偵測 (`classifyModelFailure` / `callHostModel`)**：
  - `callHostModel` 串流改依 `chunk.index` 分桶組裝正文與工具參數，並監聽 `reasoning-delta`／`reasoning` 區塊，精準捕捉「只思考未吐正文（`REASONING_ONLY`）」並在報告頁顯示調降推理強度建議。
  - 統一歸類 `CONTENT_FILTERED`（含 `data_inspection_failed` 與 `finishReason: content_filter`）、`OUTPUT_LIMIT`、`CONTEXT_OVERFLOW`、`MODEL_GONE`（410/404）、`AUTH_FAILED`（401）、`QUOTA_EXCEEDED`、`RATE_LIMITED`（429）、`REQUEST_TIMEOUT`、`TOOL_PROTOCOL`、`PROVIDER_UNAVAILABLE`（5xx）與 `NETWORK_ERROR`，其中 `CONTENT_FILTERED` 自動計入 `nsfwRefused` 並觸發純本地兜底微修。
- **插件存儲容量監控與冷資料保護 (`getPluginDataLimits` / `prunePluginDataToBudget` / `getStorageStatus`)**：
  - 讀取宿主 `ctx.tavern.getPluginDataLimits()`（舊宿主預設 250 KiB），於「校對設定」面板即時顯示已用空間與已保存角色卡文風數量。
  - 寫入 `savePluginData` 前先檢查容量預算；接近上限時優先淘汰最久未使用的 `styleHistory`（與可重建的 `hostBaselineByGame`），**完整保護所有 `settingsByCard`／`settingsByGame`／`globalSettings` 文風精華不遺失**；若設定自身仍超限則回滾記憶體狀態並回報清楚容量提示。

## 1.40.3

### Bugfix：全鏈路深度體檢修復（管線斷鏈、雙設定衝突、工具回退重發、開場誤判與前端體驗）
- **打通 Tier 2 斷鏈偵測項 (`semanticHits` / `numberedSegments` / `buildParagraphGuidance`)**：
  - 將 `isomorphic_rhythm`（相鄰句節拍同構）與 `list_prefix_run`（連續同字開頭列表感）接回 `semanticHits()`，並使 `speech_obj_defect` 在 `semanticHits()` 改走 `findSpeechObjDefects()` 與 `candidateKeys()` 口徑一致。
  - 打通 `aiLexiconLevel` 網文詞庫進段過濾：`numberedSegments()` 依段落級網文模板詞／抒情裝腔詞／名詞化冗餘殼／高密弱化副詞補標 `webnovel_lexicon` 並提供對應編修提示，使命中網文 AI 詞庫的段落不再停留在純報告而能實質送交 Tier 2（同時保持低訊號自然段落 0 LLM 呼叫）。
  - `numberedSegments()` 拆行時繼承 Tier 1 原文切片與 `_reasons` 原因標籤，修復多行正文下純 Tier 1 改動（`字級校對`、`引號規範`、`實體名詞鎖定`、`冗言起手清理`）在報告 Diff 明細缺少原因標籤的問題。
- **修復觀察上限與雙設定面板衝突 (`SETTINGS_SCHEMA` / `getEffectiveSettings`)**：
  - 將 `dashLimit`、`shortParaLimit`、`dunhaoLimit`、`rainLimit` 納入 `SETTINGS_SCHEMA`，修復透過 DSH Tavern 原生設定頁調整觀察線時被 `normalizeSettings()` 靜默清零的問題。
  - 引入 `HOST_MANAGED_KEYS` 宿主基線比對 (`hostBaselineByGame` / `globalHostBaseline`)：在插件「校對設定」存檔後，若使用者後續在 DSH Tavern 原生「遊戲設定」頁調整核心開關（如 `enabled`、`nsfwRouting`、`mode`、`tier2Route` 等），以較新變動的宿主設定為準，不再被整包覆寫。
- **`tool_then_text` 通道零重發復用 (`callHostModel`)**：
  - 當 `tier2Route: 'tool_then_text'` 下模型未呼叫 `submit_proofread` 而直接串流輸出正文時，直接復用已接收的正文並累計 `routeFallbacks`（不再丟棄已生成結果並重發第二次相同請求）。
- **精準化開場與行為追蹤 (`isNonNarrativeHeaderLine` / `classifyTurnOpening` / `analyzeTurnBehavioralMetrics`)**：
  - 自動略過 Markdown 標題 (`#`)、分隔線 (`---`)、純粗體標題與 `【狀態】`／`時間：` 等非正文標頭，讓 `openingKind` 與 `frontLoadChars` 真正對應首段敘事，恢復 `opening_monotony` 跨輪連發偵測。
- **清理死碼與補強前端 UI (`index.mjs` / `client.js`)**：
  - 移除 `turnSection` 內多餘未用的 `backgroundModel()` 呼叫與殘留 `modelFamily` 快照欄位。
  - 補全 `FLAG_LABELS` 全部 v1.40 與常見 `recurring` 中文標籤；修復空白報告頁點擊「立即校對」無進度條且直接關窗的問題（改用 `ProofRunner` 顯示進度並原地切為報告）；為工具列「重新校對」按鈕補上 `Number.isInteger(turn) && turn > 0` 防呆。

## 1.40.2

### Bugfix：NSFW 校對全鏈路修復 ＋ 文風萃取「保存至本角色卡」重啟持久化修復
- **根治 NSFW 內容原樣照搬與分流盲區 (`surgicalPolishParagraph` / `isModelRefusalText` / 批次隔離)**：
  - 重寫 `surgicalPolishParagraph` 為通用確定性純本地微修器（切分旁白與引號對白，僅潤飾旁白）：支援清除邊界廢話起手、量詞後空泛修飾殼（「一絲難以言喻的…」）、空洞「極致的」、機械反射副詞（「不由自主地／情不自禁地／下意識地」）、同段重複「微微／輕輕／緩緩」、過密「一X一X」疊詞壓縮與句首轉折膠水殼，讓 `bypass_local` 与本地兜底真正發揮作用且 100% 保留對白與成人詞彙。
  - 批次模式 (`batch`) 下自動將含露骨詞段落從 5 段安全批次中隔離出來獨立單段送審 (`nsfwIsolated`)，避免單段 NSFW 敏感拖垮整批或混批未改。
  - 新增 `isModelRefusalText` 並接入 `validateTier2Rewrite`（即使 `hallucinationGuard: 'off'` 亦強制攔截中英文審查拒答模板，防止拒答覆蓋正文），失敗時自動觸發純本地兜底精修。
  - 拆清統計口徑：`nsfwRewritten` 僅計入 Tier 2 成功改寫段數，新增 `nsfwAttempted`、`nsfwIsolated`、`nsfwRefused`、`nsfwUnchanged`、`nsfwLocalPolishedCount` 並在報告介面 (`client.js`) 顯示明確分流／拒答／原樣未改診斷提醒。
- **修復文風萃取「儲存至本角色卡」重開酒館後遺失 (`index.mjs` / `client.js`)**：
  - 修復 `ensureStyleHistoryLoaded()` 在 `readPluginData()` 尚未返回前就同步設為已載入、導致啟動併發呼叫 (`turnSection` / `tick` / `onGameRemoved`) 讀到空設定並以空物件反寫覆蓋磁碟檔的競態問題；改採單飛載入鎖 (`pluginDataLoadPromise`) 與載入未就緒寫入保護，失敗時可重試且絕不覆蓋既有檔案。
  - 序列化並真正 `await` `persistStyleHistory()` 寫入佇列；`save-settings` / `reset-settings` 若寫入失敗會明確回傳錯誤給前端提示，不再靜默成功。
  - 新增以穩定角色卡識別碼／名稱為鍵的 `settingsByCard` 雙鍵持久化（跨重啟與新建會話仍能自動帶回該角色卡的文風卡、寫作範例、角色聲紋與 `nsfwRouting` 等設定），且 `onGameRemoved` 刪除單一會話時不再清掉角色卡層級設定。

## 1.40.1

### Bugfix：修復 DSH Tavern v3.5+ 下 Tier 2 與文風萃取報 400 錯誤
- **隔離背景模型呼叫 `sessionId` (`autoproofSessionId` / `callHostModel`)**：
  - 修復 DSH Tavern v3.5+ 新增 `installPlayContextPolicy` 後，因插件 `callHostModel` 直接傳遞前台遊戲 `sessionId` 且未帶 `purpose`，導致宿主誤判為前台劇情生成、過濾掉插件 `user` 訊息與 `system` 提示詞並送出 `messages: []` 觸發上游 `400 invalid_parameter_error`（同時污染前台請求紀錄）的問題。
  - 新增 `autoproofSessionId()` 將背景呼叫隔離為 `dsh-autoproof:<gameId>`，並於 [tests/autoproof.test.mjs](tests/autoproof.test.mjs) 補充回歸測試（16 項全數通過）。

## 1.40.0

### 帳本算帳腔全管線治理 ＋ 高質感敘事 AI 腔專項偵測與煞車
- **帳本／算帳母題全管線打通 (`scanLedgerMetaphors` / `extractConceptMotifs` / `computeMotifCooldown`)**：
  - 擴充 `ledger_metaphor` 繁簡異體規則（覆蓋 `帳/賬/账`、`幾筆帳／還帳／報帳／認帳／平帳／人情帳／往後的帳／一筆也不算` 與商管算計腔 `性價比／止損／回本／籌碼`），並新增**實體帳房商業帳務防誤傷豁免**（不誤殺真正的掌櫃對帳或貨款收支描寫）。
  - 打通此前斷鏈的 5 個關鍵環節：
    1. 納入 `calcAiConcentration` 濃度權重，並在跨輪連發 (`ledgerRecurringStreak >= 2`) 時追加計分，修正「人際帳本化反覆出現但 AI 味濃度長期顯示低風險」的盲區。
    2. 新增跨輪**概念母題冷卻 (`motifCooldown`)**，把同母題異字變體（`還帳` → `報帳` → `幾筆帳`）統一歸併追蹤，連續 2 輪或單輪爆發 ≥3 次即觸發。
    3. 接入 `buildTurnConstraintHint` 與 `turnSection` 生成前主動煞車（近 4 輪命中 2 輪即提前警示前台禁止再用帳本隱喻）。
    4. 接入 `locateParagraphIssues`（跨對白與旁白精準定位 `[帳本算帳腔]`，不再受 `stripDialogueSpans` 遮蔽）、`buildParagraphGuidance`、`buildRewriteSystem` 及繁簡對照範例庫 (`EXEMPLAR_BANK_TRAD` / `SIMP`)。
    5. 消除 `proofTurn` 內部重複定義的局部 `P0_PRIORITY_KEYS`，統一複用頂層表，確保 `ledger_metaphor` 等重病灶不被 `skippedLowSignal` 略過。
- **高質感隱性 AI 腔三合一偵測 (`scanVagueMystique` / `scanDetachedAndAphorism` / `detectChronicleMontage`)**：
  - **`vague_mystique_shell`**：捕捉神秘化空指代（「某種說不清的東西」）、敷衍代詞、空誇比較級（「比誰都快」）與同段「這／那＋抽象殼」聚簇。
  - **`detached_echo` ＆ `character_aphorism`**：捕捉高冷謎語人對偶回聲（「V不出X，也不打算V」）與格言式評人（「向來先A，轉身才B」），並接入 `analyzeDialogueAiFlavor`，使 `protectDialogue: 'smart'` 不再把短對白裡的對偶／算帳台詞當成自然口語保護放過。
  - **`chronicle_summary` / `chronicle_montage`**：捕捉多段連續無引號短段搭配上帝視角快進語句（「後來辦了整整…」「自那以後…」「轉眼過去…」），同步計入結構指紋與 `calcAiConcentration`。
- **精確次數正則擴展 ＋ Tier 1 簡繁安全詞組補漏 (`PHRASE_FIXES`)**：
  - `exact_count` 補入「見／聽／去／來過 N 回／遍／次／趟」類跨全段精準定位。
  - `PHRASE_FIXES` 增補高頻時間 `后`（`後來／以後／事後／此後…`）、數量 `几`（`幾家／幾處／幾年／幾乎…`）、恢復類 `复`（`恢復／回復／反覆…`）與常見方位詞組（`盒裡／界裡／城裡／山裡…`）共 63 組無歧義規則。

## 1.39.0

### Flash 級輕量模型精準化與風格衝突仲裁（借鑑 `writing-dna-skill` 方法論）
- **L1 客觀量化語言指紋 (`computeL1StyleFingerprint`)**：
  - 於 [lib/local-rules.mjs](lib/local-rules.mjs) 與瀏覽器採樣端補齊統計：`<=15` 字短句與 `>=50` 字長句佔比、段落平均句數，以及破折號／省略號／括號千字密度；一鍵萃取文風時要求同時保留一句可執行【量化節奏基準】，提升 Flash 級模型對文字呼吸感的遵循度。
- **文風 DNA 優先於一般去 AI 味規則（衝突仲裁 ＋ 動態閾值覆蓋，`deriveStyleDnaOverrides`）**：
  - `buildRewriteSystem` 與 `turnSection` 確立明確 4 階優先級（`劇情事實 ＞ 本卡文風基準／角色基因 ＞ 已確診 P0 病灶 ＞ 從寬保留`）。
  - 當目標文風基準明確屬高破折號、極短句成段（如短句 `>=55%` 或段均 `<=1.3` 句）或高留白省略號流派時，自動調升 `dashLimit` 下限或豁免 `telegraph_short_paras`／「一句一段」告警，並在報告中標註 `DNA 優先` 狀態。
- **場景感知寫作範例輪轉 (`classifyAnchorScene` / `extractStyleAnchorsFromText` / `rotateSampleAnchors`)**：
  - 提取寫作範例時自動標記 `[對白交鋒]`、`[動作緊張]`、`[心理張力]`、`[日常過場]`；下一輪 `turnSection` 依上一輪場景類型（0 Token）優先輪轉最匹配的 2 段範例注入，報告頁同步顯示當前對齊場景。

## 1.38.0

### 品牌標題升級
- 正式升級展示標題為 **「澄文-AutoProof-自適應敘事精修與去AI味引擎」**（底層 `package.json` ID `dsh-tavern-autoproof` 與資料通道完全維持不變，確保老用戶覆蓋更新零設定與零歷史遺失）。

### 核心功能升級與效能革新
- **Tier 2 批次合併重寫 ＋ 單段兜底 (`tier2BatchMode`)**：
  - 預設啟用 `batch` 模式（可切回 `single`）：每 5 段合併為一組請求重寫，搭配 `[N]` / `<<<SEG_N>>>` 雙格式標記解析 (`parseBatchOutput`)；凡解析缺段、守門退回或命中 `targetSnippets` 照抄時，自動落入 `fallbackQueue` 改走單段重寫 (`runSingleSegment`)。
- **低訊號空轉過濾 (`skippedLowSignal`)**：
  - 預篩無簡繁修改需求、`locatedSpans.length === 0`、無 `P0_PRIORITY_KEYS` 命中且本輪 AI 味綜合濃度 `< 0.12` 之段落，直接免送線上 Tier 2（報告標記 `low-signal-filtered`）。
- **報告內段落級 Diff 檢視 ＋ 一鍵還原原文鎖定 (`dsh-tavern-autoproof/undo`)**：
  - `proofTurn` 計算改前／改後段落差異 (`buildSegmentDiffs`) 並保存 `snapshot`（`originalRaw`、`diffs`、`reverted`）；報告介面 (`ReportOverlay`) 支援摺疊展開 Diff 明細，並對超過 `15` 種或 `25` 次的 Tier 1 字級修復自動摺疊。
  - 新增報告底部 **「↩ 一鍵還原原文」** 按鈕，經 `editTurn` 退回改前全文並寫入 `revertedTurns` 鎖定，非手動「重新校對本輪」不重複自動覆寫。
- **修辭骨架分群冷卻 ＋ 指數衰減 (`0.72^age`)**：
  - 以 `extractRhetoricalSkeletons` 與 `computeDecayedCooldown` 取代字面 N-gram 動態意象，專抓比喻架、量詞感官情緒架、微表情與光影動詞架，杜絕將一般名詞（如「地圖」「隊友」）誤納冷卻池並自動清洗舊版雜訊緩存。
- **純文字近 3 輪行為自適應（取代依後台模型名猜測前台）**：
  - 新增 `classifyTurnOpening`、`analyzeTurnBehavioralMetrics`、`deriveBehavioralAdaptation`，依最近 2～3 輪實測的 `dashPer1k`、`frontLoadChars`、`directSpeechRatio`、`embodiedHits` 與連 3 輪開場同質度 (`openingMonotony`) 動態調節 `dashLimit` 與 `turnSection` 提醒，將 `modelFamilyAdapt` 預設由 `'auto'` 升級為 `'behavioral'`；同步擴充 `detectModelFamily` 診斷支援 `qwen` / `grok` / `glm` / `minimax` / `doubao`。
- **網文後設／系統元資料清理與截斷告警 (`metaLeakGuard` / `scanAndCleanMetaLeakage`)**：
  - 純本地 0-Token 移除引號外與白名單外之獨立出戲行（如 `（未完待續）`、`【本節重點】`、`（字數統計：…）`、`[OOC: ...]`），並對缺句末標點或引號未閉合發出 `truncatedEnding` 告警。
- **全皮膚自適應高定介面升級（相容 `dsh-tavern-skin-engine` 與深淺皮膚）**：
  - 透過 `--dsh-tavern-*` → `--dsw-alias-*` → `--gal-ui-*` 變數鏈即時連動酒館主題包底色、強調色、文字、字體與圓角（含 `body[data-ds-dark-theme]` 深淺高對比切換），並將設定與報告頁首換為極簡盾牌打勾 SVG 徽章。
  - 報告頂部新增 **環形 SVG AI 味綜合濃度儀表**，搭配滑動開關 `.ap-switch` 與微抬升流光按鈕 `.ap-btn`；「重新校對」執行視窗升級為漸層彗星弧線連續 360° 旋轉動效（每秒計時不重設旋轉進度）。

## 1.37.0

### 新增功能（多專案深度借鑑與本地 0-Token 升級）

- **AI 味綜合濃度評分與真實細節抵銷 (`calcAiConcentration`)**：
  - 依「根因類（翻譯腔／對舉／模板）」「並發／節奏類（弱副詞聚簇／同構句／列表開頭／抒情堆砌）」加權計分，並針對句長單調進行放大；若段落內帶有具體時間／數值細節錨點或真人口語猶豫痕跡，會自動給予折扣，避免寫得紮實卻因偶爾帶到副詞而被誤判重寫。
  - 新增「200 字局部滑窗聚簇偵測 (`scanWindowClusters`)」，解決長回合全文均值稀釋局部爆表的問題，並統計語氣詞（啊、吧、呢、嘛、喔、啦、耶）千字密度與 RLHF 七虛詞密度（`的著着了把被將在`）。
- **無損清理敘事廢話起手 (`preCleanFillers` / `preCleanNarrativeFillers`)**：
  - 純本地 0 Token，僅作用於非對白敘事且自動避開文風白名單；直接移除句首零資訊廢話殼（如 `不可否認的是，`、`顯而易見的是，`、`值得一提的是，`、`不難看出，`、`眾所周知，` 等）並修復殘留雙逗號與孤立標點。
- **敘事級句法翻譯腔、同構句拍、列表感與刻意換詞偵測 (`local-rules.mjs` / `index.mjs`)**：
  - 新增 `scanSyntaxAndTranslationese`：抓取 `當…時`（自動排除口語「的時候」）、`對於…來說／就…而言`、`在…的過程中／情況下`、`以一種…的方式`、三連「的」鏈、`進行討論／加以說明／做出決定` 雙音節膨脹動詞殼與非對白短引號自造金句 (`countNonDialogueScareQuotes`)，同步接入 `locateParagraphIssues` 精準定位與動態對照範例。
  - 新增 `calcSentenceIsomorphism`（逗號數＋長度桶兩連／三連同構節拍檢測）、`detectListLikePrefixRun`（連續 `>= 3` 句同前 2 字開頭列表感）、`estimateBigramMtld`（雙字偽詞 MTLD 估計）與 `detectSynonymSwaps`（同段同義詞刻意輪換檢測）。
- **依模型家族指紋自適應先驗 (`modelFamilyAdapt` / `detectModelFamily`) ＋ StoryScope+**：
  - 辨識後台／生成模型家族（`deepseek` / `claude` / `gpt` / `gemini` / `kimi`），自動調整引號外破折號觀察線（DeepSeek/Claude `1.5/千字`、Gemini/GPT `3.5/千字`）並在生成前與 Tier 2 系統提示注入簡要慣癖防範。
  - 擴充 `analyzeTurnNarrativeFingerprint` 與 `buildTurnConstraintHint`：納入 `detectEmbodiedOverload`（防止只靠心跳／冷汗／氣味表演情緒而缺乏直接情緒命名）與 `countParagraphCohesionChain`（偵測連續 `>= 6` 段平滑承接，適時提醒硬切呼吸感）。
- **同角色稱謂變體混用監測 (`checkAddressConsistency`)**：
  - 搭配 `characterVoices` 人物表純本地統計多變體稱謂混亂（總出現 `>= 10` 次且多個變體各佔 `>= 15%` 時於報告提醒，不做暴力替換）。

### 原有功能修復與核心改進

- **冷卻池專名防誤抓修復 (`extractCardProperNouns` / `detectLikelyProperNouns` / `isCooldownExcludedTerm`)**：
  - 修復動態意象抽取將角色卡、世界書（`character_book` keys／設定名詞）及正文內的遊戲角色、戰隊、帳號卡名稱（如戰隊名、帳號卡名）誤收進冷卻池的問題；採「按標點分段切詞 ＋ 卡面／世界書／白名單／名詞鎖／基因卡自動排除 ＋ 正文語境動態識別 ＋ 舊歷史緩存自動清洗」四層防護，且預設意象門檻調高為 `>= 3` 次。
- **防幻覺、承諾強度保真與整輪防退化護欄 (`validateTier2Rewrite` / `scoreRewriteCandidate` / `index.mjs`)**：
  - `extractNormalizedNumbers` 豁免 `1900–2100` 年份與「一九九九」類讀法，避免年份格式轉換被誤攔；`scoreRewriteCandidate` 納入 **節奏方差改善比** 與 **雙字以上實詞重疊率**。
  - 新增 **承諾強度保真 (`commitment-drift`)**：原文帶 `可能／也許／似乎` 且無強肯定詞時，拒收改寫成 `必然／絕對／肯定會`；保護 `hasGenuineImperfection` 真人口語猶豫與自我修正段落不被磨平。
  - 新增 **防電報體退化 (`telegraph-regression`)**、**跨段「替換不複用」去重 (`dedupReverted`)**（防止多段同時新塞進同一批套詞如 `垂下眼`）與 **最大刪減比例護欄 (`deletionGuardTripped`)**（保守 `15%` / 標準 `25%` / 積極 `35%`），並在 `buildRewriteSystem` 加入 C 級反誤傷豁免條款。
- **修正 `dunhaoTriples` 與詞庫重複鍵名**：
  - 修正 [index.mjs](index.mjs) 中 `analyze().metrics.dunhaoTriples` 原先要求 4 項才觸發的漏檢問題，調整為正確的 3 項頓號並列；清理 [lib/local-rules.mjs](lib/local-rules.mjs) 中 `EXEMPLAR_BANK_SIMP` 的重複鍵名。

## 1.36.0

- **文風白名單等長掩碼 (`styleWhitelist` / `maskWhitelistSpans`)**：純本地在掃描輸入端進行等長 `\u0000` 掩碼（原創卡與同人卡皆適用），絕不改動正文原文，保護角色招牌句法與專有寫法免被誤報。
- **一鍵同時萃取文風卡 ＋ 寫作範例輪轉庫 ＋ 多角色語言基因卡 (`extract-style`)**：
  - 介面明確標註「正面文風萃取與寫作範例輪轉」主要推薦用於 **同人卡／小說改編卡**（找不到參考原作的原創卡可完全留白略過）。
  - 執行「一鍵萃取文風與基因」或上傳 `.txt`/`.md` 小說檔時，同一輪可同時萃出 **正面文風錨點**、**寫作範例輪轉庫**（最多 6 段敘事／對白平衡段落，每輪確定性輪轉 2 段並附嚴禁照抄人名劇情邊界），以及 **多角色語言基因卡**（角色名｜語氣｜口頭禪｜絕不說，自動對齊繁簡字形）。
- **多角色語言基因卡 (`characterVoices`) ＋ 碎句稀釋體檢 ＋ 形近字／低相似度／言說語病守門**：
  - 新增 `parseCharacterVoices`、`clauseHits`（僅匹配引號與子句邊界，不誤判詞中子字串如「坐在下手」）與 `checkVoiceConsistency` 巡檢台詞禁忌詞。
  - 補充 `oneSentenceParas`（「一句一段」碎句比例 `>= 45%` 觸發 `telegraph_short_paras`）、純敘事 `dilution`（每句「的」字與 bigram 重複率）、`CONFUSABLE_CHARS` 形近錯字攔截、`calcBigramJaccard < 0.18` 離題重寫攔截與 `findSpeechObjDefects` 言說動詞賓語頂替語病偵測。

## 1.35.0

### 新增功能（無需模型微調的生成前後品質強化）

- **正面文風錨點（Style Card）與整本小說檔案一鍵萃取 (`styleCardEnabled` / `styleCardText` / `正面文風 ✨` 分頁)**：
  - 新增「正面文風 ✨」設定分頁，除可直接貼上範文外，也支援直接點擊 **「上傳整本小說 (.txt/.md)」** 進行全書分析萃取。
  - 瀏覽器端實作 `decodeNovelBuffer`（自動識別 UTF-8、UTF-16 LE/BE、GB18030/GBK 與 Big5 編碼）與 `analyzeAndSampleNovel`：先在本地計算全書語言指紋（總字數、對話行佔比、平均句長、短句 `<=12` 字佔比、平均段長；大於 12 萬字自動抽樣加速），並避開章節標題與作者公告，於全書約 `8%～88%` 的前／中／後期均勻分層採樣 6 段後交由後台模型萃取 130～240 字純文風指南。
  - 萃取邏輯 (`dsh-tavern-autoproof/extract-style`) 會自動對齊該角色卡的目標字形（`applyCharFixes`＋`normalizeQuotes`），抽離原作人名、地名、劇情物件與死板數字公式，避免生成「每句微動作」模板並寫入 `proof.log`；生成前由 `turnSection` 注入，Tier 2 改寫時亦同步作為 `【本卡文風基準】` 參照。
- **Verbalized Sampling（思考期破除套路，`verbalizedSampling`）**：
  - 可選開關（預設關閉，便於對照前後體感差異）；開啟後於每輪生成前引導主模型在思考區比較兩種截然不同的對話接法或切入角度並評估典型度，刻意捨棄最俗套的第一直覺高機率模板。
- **實體專有名詞鎖（Canonical Entity Lock，純本地 0 Token，`entityLockMode` / `customEntityFixes`）**：
  - 結合自動漏字防錯（掃描 `card.name`、世界書 `keys` 與設定集括號內 4～6 字高可信專有名詞，排除設定集內原有相近詞以免誤傷）與自訂多行對照表（支援 `=`、`->`、`=>`、`→`）。
  - `applyEntityLocks` 內建目標全稱上下文檢查，防止前／後綴錯詞誤將正確全稱重複補字；於 Tier 1 最先執行，阻斷長對話錯字遺傳進後續歷史記憶。
- **知而不言邊界（Utterance Gate，跨題材防角色念設定集，`utteranceGate`）**：
  - 純本地 `detectInfoDumpDialogue` 偵測對白內的百科式設定複誦（涵蓋奇幻／歷史／校園／都市／競技等題材的紀元年代沿革與「正如你所知／按照這裡的規矩只有…」說教口吻），支援 `off` / `report` / `adaptive`（預設自適應提醒 2 輪） / `always`。

### 原有功能修復與核心改進

- **智能對白口癖保護 (`protectDialogue`) 與隱性 AI 對白偵測（跨題材通用）**：
  - 將原本布林「對話保護區」升級為三檔模式（`smart` 智能放行預設／`strict` 嚴格跳過／`off` 關閉，自動向下相容舊版 `true`/`false` 設定）：僅跳過簡短自然口癖（`<= 42` 漢字且無 AI 腔），一旦對白出現翻譯腔、設定科普、三明治插動作或隱性 AI 金句對仗即自動放行送交 Tier 2。
  - 新增 `analyzeDialogueAiFlavor` 與 `dialogue_ai_tone`，並在 `isProtectedLine` 與 `semanticHits` 補齊放行與偵測規則，涵蓋：**無「而是」的隱性格言對舉**（`不X了。我Y。`、`V的是A。V的是B。`、`沒錯，錯在…`、`今天才明白`）、**行中連環三明治短插語**、**機械數字遞進**（`N個…第N+1個`、`第X跟第Y`）、**精確尺度癖**（`看了三遍／推了半尺`）以及 **無意義逆向複位動作**（`摘下來，又套回去`、`立了又壓`等）。
- **Tier 2 防偷懶照抄自動重試（Anti-Lazy-Copy Retry）與系統提示對齊**：
  - 修正 `buildRewriteSystem` 原本對白保護措辭與 User Prompt 衝突、導致輕量模型（如 Flash 級模型）對已確診對白返回原句的問題；改寫後若檢查先前標註的病灶片段仍被照抄，會自動觸發 1 次強制點名重試並驗證優劣。
- **校對報告面板三分區重構與日誌強化 (`client.js` / `index.mjs`)**：
  - 報告面板改為「一、基本寫回與正文指標」「二、新功能與主動防護應用狀態」「三、局部精編與 Tier 2 執行明細」三大區塊，補全正面文風、Verbalized Sampling、實體鎖明細、知而不言、冷卻池／StoryScope 中文標籤、`智能放行`統計與 **`病灶定位 X 處（已實質消除 Y 處）`／`照抄糾偏重試`** 透明度，未啟動 Tier 2 時亦顯示具體原因。
  - 擴充 `COOLDOWN_MICRO_ACTIONS` 常見高頻動作（如 `挑了挑眉`、`抿了抿唇`、`眸色一暗`、`垂下眼簾` 等），補齊 `proof.log` 全欄位記錄並以 `_disableLog` 隔離測試環境避免污染線上日誌。

## 1.34.0

- **手機版介面適配修復 (`client.js`)**：將設定與報告彈窗改為區塊流式響應式排版（`min(640px, calc(100vw - 24px))`），修復手機窄螢幕下設定視窗被橫向擠壓、清單區摺疊成細線與底部按鈕文字直排的問題。
- **三明治對話模板與動詞三連排比偵測 (`lib/local-rules.mjs` / `index.mjs`)**：純本地新增 `dialogue_sandwich`（「台詞」＋插入微動作＋「台詞」連續出現）與 `verb_triple_parallel`（動詞三連排比）偵測，並將跨輪觸發門檻調降為累計 2 輪即於 `turnSection` 生成前精準提醒主模型。
- **簡繁詞組與標點補強 (`index.mjs`)**：
  - 補齊 `团→團`、`一分鍾→一分鐘`、`分鍾→分鐘`，並自動將夾在兩個中文字之間的英文半形逗號 `,` 轉為全形 `，`。
  - 擴充 30 餘組常見「名詞＋里」詞組（`嘴裡／喉嚨裡／耳朵裡／杯裡／隊裡／腦子裡／鏡子裡／通道裡／訓練室裡／賽場裡／比賽裡` 等）與常見動作持續體（`帶著／壓著／翻著／含著／貼著／順著`），同時移除 `"吃":"吃"`、`"床":"床"` 無效映射與寫死的古風作品例句。

## 1.33.0

- **精準病灶定位反饋 (`targetedFeedback`)**：送交 Tier 2 前先由純本地定位器抽出該段實際命中的模板詞、對舉、頂真或名詞化冗餘殼，引導模型只動刀局部；對話保護區啟用時自動跳過引號內台詞。
- **動態正／反面極簡對照範例 (`contrastiveExemplars`)**：依段落命中類型按需附帶 1～2 組極簡「反例 → 真人好寫法」對照，取代冗長死板禁令，避免提示詞超載。
- **Best-of-N 局部候補擇優 (`bestOfN`)**：支援 `關閉`、`智能雙候補（僅重災段跑 2 選 1）`、`全部雙候補`、`全部三候補`，以本地確定性評分器（模板詞數、句長 CV 與數字防幻覺守門）挑出最佳改寫版本。
- **跨輪高頻動作／意象冷卻池 (`cooldownPool`)**：純本地 0 Token 統計最近多輪高頻微動作與意象（如「喉結滾動」「呼吸一滯」「嘴角勾起」），達門檻後於下一輪生成前動態提示避開（上限 5 個）。
- **敘事結構級主動糾偏 (`narrativeSteering`)**：參考 StoryScope（`arXiv:2604.03136`）結構指紋，純本地偵測連續頓悟收尾、節奏扁平或情緒直寫過多等傾向，於下一輪注入輕量結構建議。

## 1.32.0

- **新增 Tier 2 工具調用通道 (`tier2Route`)**：
  - 支援 `一般文字（預設）`、`工具調用 submit_proofread` 與 `工具調用（失敗時退回一般文字）` 三種輸出方式，經實測可讓 NSFW 段落通過工具參數 `content` 完成局部校對而不觸發一般文字輸出審查。
- **報告與日誌增強**：
  - 校對報告 (`client.js`) 新增顯示 `Tier 2 輸出方式`（含退回次數）、`改寫成功 / 有改動 / 失敗段數`、`含露骨詞段落改寫成功段數` 與 `NSFW 改寫預覽`（前後對照）。
  - `proof.log` 補齊記錄 `tier2Route`、`routeFallbacks`、`nsfwRouting`、`nsfwBypassed`、`nsfwRewritten`、`dialogueProtected`、`quoteConverted` 與 `guardRejected`，方便精準追蹤每輪運行狀態。
- **介面清理**：移除開發測試用的「工具調用實驗」按鈕，保留正式的 `校對設定` 與 `重新校對`。

## 1.31.0

- **NSFW 安全分流防截斷 (`nsfwRouting`)**：新增三檔安全分流策略（`智能分流` / `全篇純本地` / `全部送交 Tier 2`）。預設「智能分流」會在本地預先掃描含露骨成人描寫的段落並留守本地處理，僅將安全敘事段送交雲端 Tier 2，徹底避免整輪觸發 `400 data_inspection_failed` 審查截斷。
- **純本地 0-Token 去 AI 味與小說體檢 (`lib/local-rules.mjs`)**：
  - **網文／小說模板詞庫與千字密度門檻 (`aiLexiconLevel`)**：整合一級網文模板詞、弱化／對沖副詞千字密度與名詞化冗餘殼，支援 `off` / `report` / `strict` / `balanced` / `relaxed` 五檔可調，避免誤殺單次自然描寫。
  - **雙向引號規範化 (`quoteNormalize`)**：冪等純函數自動統一繁體直角引號 `「」『』` 或簡體彎引號 `“”‘’`，不破壞 HTML 與程式碼區塊。
  - **小說節奏／升華尾句／六感平衡體檢 (`localRhythmAudit`)**：純本地計算段落與句長變異係數 CV、結尾說教升華腔、公式轉折重複、視／聽／嗅／味／觸／溫體感六感佔比及 8-gram 撞場率。
- **改寫後本地防幻覺守門 (`hallucinationGuard`) 與對話保護區 (`protectDialogue`)**：支援中文數字（「三百」「一萬兩千」）與阿拉伯數字等價核對，嚴格檔禁止 Tier 2 改寫引入新 AI 模板詞；保護純對白與角色口癖不被磨平。
- **進階小說美學編修紀律 (`aestheticPrompt`)**：`buildRewriteSystem` 新增「替換不複用」「動作後少解釋一句」「停早一拍刪升華」紀律。
- **全新分項設定 UI 與 `?` 功能說明 (`client.js`)**：輸入列新增 `校對設定` 按鈕（報告視窗亦可一鍵切換），提供三大分頁獨立開關／檔位調整、運行層級徽章（純本地 0 Token／本地＋安全分流／線上 Tier 2）與每項專屬 `?` 說明氣泡，支援儲存至本角色卡或設為全域預設。

## 1.29.0

- **對齊宿主 HTML/標記切分口徑 (`editableParts` / `diffProtected`)**：移植 `dsh-tavern` 的 `fencedSegments`、`HTML_ELEMENTS`、行內反引號跳過、`isNarrativeTag` 與 `script`/`style`/`textarea` 邊界規則，解決 `editTurn` 報「正文里的 HTML 块要保持原样，只能改文字」的問題。
- **瀏覽器側 `client.js` 修復**：報告彈窗明確區分 `writeOk` 與僅分析狀態，透出 `writeError` 與 `note`；移除多餘的頁面載入自動 `tick` 輪詢，避免與宿主 `onTurnSettled` 重複觸發。
- **人物卡字形跟隨與【文風基準】對接**：`script: 'auto'` 實作 `detectCardScript` 讀取人物卡判斷繁簡；`buildRewriteSystem` 依目標字形動態切換繁/簡指令；支援讀取世界書 `【文風基準】` 條目的 JSON 閾值覆蓋與文風提示。
- **宿主契約對齊與持久化**：宣告可選依賴 `llm`；`callHostModel` 綁定 `ctx.tavern.versionSignal`（回退/重生成立即中止請求）與 `reasoningEffort`；使用 `saveTurnData`/`readTurnData` 與 `savePluginData`/`readPluginData` 持久化報告與跨輪文體記憶。
- **字表與正則微調**：將易誤傷人名／地支的 `于/范/丑` 移出單字表改走詞組白名單；泛化 `isProtectedLine`、收緊 `action_inflation` 與 `comma_chain` 誤報，並加入單輪送審段數上限與 `proof.log` 自動輪轉。

## 1.20.0

- **新增莫家莊古井回歸測試集 (`tests/regression-mo-manor.test.mjs`)**：將實際酒館生成的小說片段納入自動化回歸驗證。
- **P0 語義對舉與省略反轉檢測 (`omitted_antithesis` + 500字滑動窗口密度)**：支援辨識「不是A，是B」省略形式，並區分關鍵懸念揭示與解釋性慣性對舉。
- **P0 動作描寫膨脹與頂真拆解檢測 (`action_inflation`)**：辨識「點了點頭，點頭的幅度極小」「擰了兩下，擰出的水珠」「記了幾筆，記到一半抬頭」等機械式微動作拆分。
- **P0 第一層語文校對強化 (`applyCharFixes`)**：新增上下文安全的簡繁詞組修正（`里→裡`、`后→後`、`只→隻`、`并→並`、`松→鬆`、`点→點`、`别→別`）、單字修正（`飘/尸/坠/槛/胆/辈/节/递/墻`）、中英夾雜清除（`pull→吸力`）及漏字修復（`淤沒到底→淤泥沒到底`）。
- **P1 局部疊詞與量詞骨架密度控制 (`reduplication_cluster`)**：追蹤 350 字窗口內的 `一X一X` 疊詞密度。
- **P1 對話伴隨肢體動作比例統計 (`dialogueActionRatio` / `soft_dialogue_stage`)**。
- **P2 跨 6～10 輪敘事習慣追蹤與生成前 `turnSection` 輕量提醒**：支援保守／標準／積極三檔模式配置。
- **正面保護規則 (`isProtectedLine`)**：明確保護角色辨識度對話、人物關係互動及有效懸疑短句（「井底沒有底。」「都別下去。」「她在水下站著，站得很直。」）。

## 1.19.0

- 將模型改寫範圍從所有可見文字段縮小為命中候選的局部段落。
- 新增較高可信的候選：明確否定轉折對舉、情感帳本化、自問自答式賣關子、神情分類標籤、自我標榜式元陳述、道具揭底式收尾、三段式平行結構。
- 新增弱訊號跨輪觀察：程度副詞、沉默補白及套語須在最近六輪中至少三輪出現才進入複核。
- 使用 DSH `watchTurnState(gameId, listener)`，修復舊版錯誤呼叫 `getTurnState()` 導致的輪詢錯誤。
- 修正簡繁字級修復報告中替換字顯示錯誤。
