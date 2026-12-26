// lib/local-rules.mjs — 純本地（0 Token、不受雲端審查截斷）小說去 AI 味、引號規範、NSFW 安全分流與防幻覺守門員
// 萃取整合自 dsh-novel-forge、novel-audit、deai、plainspoken-writing、sepia

export const SETTINGS_SCHEMA = Object.freeze([
  // ── 群組一：總控與 NSFW 安全分流 ──
  {
    key: 'enabled',
    group: 'core',
    type: 'boolean',
    tier: 'local',
    label: '自動校對總開關',
    default: true,
    help: '控制每輪 AI 回覆完成後是否自動執行校對流程。關閉後僅可手動點擊「校對」或「重新校對」。',
  },
  {
    key: 'nsfwRouting',
    group: 'core',
    type: 'select',
    tier: 'hybrid',
    label: 'NSFW 安全分流策略',
    default: 'bypass_local',
    options: [
      { value: 'bypass_local', label: '智能分流（推薦：露骨段留本地，安全段進 Tier 2）' },
      { value: 'local_only', label: '全篇純本地（0 Token，絕不觸發雲端截斷）' },
      { value: 'send_all', label: '全部送交 Tier 2（適合本地模型或已破限通道）' },
    ],
    help: '【核心防截斷開關】\n• 智能分流：送交雲端前先在本地掃描段落，含露骨成人描寫的段落僅做純本地 Tier 1 修復與體檢；其餘環境／心理／日常敘事段仍可安全進 Tier 2 潤飾，避免整輪觸發 400 data_inspection_failed。\n• 全篇純本地：完全不呼叫後台 LLM，100% 免疫審查且零 Token 消耗。\n• 全部送交：不做敏感詞過濾，直接送交後台模型。',
  },
  {
    key: 'tier2Route',
    group: 'core',
    type: 'select',
    tier: 'online',
    label: 'Tier 2 輸出方式',
    default: 'text',
    options: [
      { value: 'text', label: '一般文字（預設）' },
      { value: 'tool', label: '工具調用 submit_proofread（可避開部分審查）' },
      { value: 'tool_then_text', label: '工具調用，失敗時退回一般文字' },
    ],
    help: '決定 Tier 2 後台模型回傳校對結果的通道方式：\n• 一般文字：直接輸出改寫後正文。\n• 工具調用 submit_proofread：將校對結果包進工具參數 content 回傳；搭配「全部送交 Tier 2」時可讓 NSFW 段落直接走工具通道完成校對。\n• 工具調用，失敗時退回一般文字：優先走工具調用，若該段工具呼叫失敗則自動退回一般文字重試。',
  },
  {
    key: 'tier2',
    group: 'core',
    type: 'boolean',
    tier: 'online',
    label: '候選段落模型局部改寫（Tier 2）',
    default: true,
    help: '【需消耗後台模型 Token】針對命中機械化敘事（如動作拆解、對舉句式、疊詞過密）的段落呼叫後台模型微調；關閉時將僅運行純本地規則與結構體檢。',
  },
  {
    key: 'customModelProvider',
    group: 'core',
    type: 'text',
    hidden: true,
    tier: 'online',
    maxLen: 128,
    label: '專用校對模型服務商',
    default: '',
    help: '留空則跟隨酒館後台模型；可搭配下方模型選擇器為校對與萃取獨立指定模型。',
  },
  {
    key: 'customModelId',
    group: 'core',
    type: 'text',
    hidden: true,
    tier: 'online',
    maxLen: 256,
    label: '專用校對模型 ID',
    default: '',
    help: '留空則跟隨酒館後台模型。',
  },
  {
    key: 'customModelReasoningEffort',
    group: 'core',
    type: 'text',
    hidden: true,
    tier: 'online',
    maxLen: 64,
    label: '專用校對模型推理強度',
    default: '',
    help: '留空則跟隨模型預設。',
  },
  {
    key: 'mode',
    group: 'core',
    type: 'select',
    tier: 'hybrid',
    label: '校對力道檔位',
    default: 'standard',
    options: [
      { value: 'conservative', label: '保守模式' },
      { value: 'standard', label: '標準模式（推薦）' },
      { value: 'aggressive', label: '積極模式' },
    ],
    help: '• 保守：僅處理明確八股與字級錯漏。\n• 標準：含動作拆解、碎步動作鏈與局部疊詞降密。\n• 積極：放寬單輪改寫段落上限，並納入跨輪次軟性敘事模板收斂。',
  },
  {
    key: 'writerTier',
    group: 'core',
    type: 'select',
    tier: 'hybrid',
    label: '前台寫作模型檔位（提示詞預算與策略）',
    default: 'flagship',
    options: [
      { value: 'flagship', label: '旗艦模型全功能（預設 · 3400 字預算 · 完整範例＋VS＋恆溫器）' },
      { value: 'flash', label: 'Flash／輕量模型精準（1400 字預算 · 1～2 段範例 · 最多 2 條提醒 · 預設關閉 VS）' },
    ],
    help: '依您實際使用的前台寫作模型能力自由切換，不強制一刀切：\n• 旗艦模型全功能：保留完整 3400 字注入預算、8 場景輪轉（最多 3 段）、Verbalized Sampling 與完整多輪恆溫器。\n• Flash／輕量模型精準：將注入預算收斂至 1400 字、僅注入 1～2 段高純度範例與最多 2 條最優先動態提醒，並預設停用 Verbalized Sampling，避免指令過載與思考草稿外洩。',
  },

  // ── 群組二：純本地淨化（🟢 0 Token、不受雲端截斷） ──
  {
    key: 'charFixMode',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '字級簡繁／英文殘留修復',
    default: 'full',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'chars_only', label: '僅修簡繁錯字' },
      { value: 'full', label: '簡繁錯字＋英文殘留／詞組修復（推薦）' },
    ],
    help: '【純本地 0 Token】自動統一簡繁字形、修復夾雜在中文裡的英文單詞（如 pull／nod）與常見漏字，同時自動跳過人名、地支與 HTML／程式碼區塊。',
  },
  {
    key: 'englishPolicy',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '英文人名／專名保留策略',
    default: 'preserve_proper',
    options: [
      { value: 'preserve_proper', label: '保留英文人名與專名（推薦，僅修殘留英文詞）' },
      { value: 'keep_all', label: '完全保留英文（不翻譯、不檢測英文殘留）' },
      { value: 'strict', label: '嚴格純中文（僅豁免角色卡／白名單英文名）' },
    ],
    help: '【純本地＋Tier 2 連動】解決西幻／歐美／二次元角色卡的英文人名（如 Harlequin、Pierrot）被自動音譯成中文的問題。「保留英文人名與專名」會自動從角色卡與世界書抽取英文名並豁免首字母大寫專名，只修正模型誤夾的殘留英文詞；「完全保留英文」則完全停用英文替換；同時在寫回前檢查英文專名保真，防止後台模型順手偷翻。',
  },
  {
    key: 'script',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '輸出字形基準',
    default: 'auto',
    options: [
      { value: 'auto', label: '跟隨人物卡（預設）' },
      { value: 'trad', label: '一律繁體' },
      { value: 'simp', label: '一律簡體' },
    ],
    help: '【純本地 0 Token】決定字級修復與引號規範的目標字形；「跟隨人物卡」會自動偵測目前角色卡設定是繁體或簡體。',
  },
  {
    key: 'quoteNormalize',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '雙向引號規範化',
    default: 'auto',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'auto', label: '跟隨目標字形（繁「」『』／簡“”‘’）' },
      { value: 'trad_corner', label: '強制台灣直角引號「」『』' },
      { value: 'simp_curly', label: '強制簡體彎引號“”‘’' },
    ],
    help: '【純本地 0 Token】修正模型常把繁體文寫成簡體彎引號“”、或混用英文直引號""的問題。採用冪等純函數配對嵌套，不破壞 HTML 屬性與程式碼。',
  },
  {
    key: 'aiLexiconLevel',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '網文 AI 模板詞與副詞密度掃描',
    default: 'balanced',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告標記（不觸發改寫）' },
      { value: 'strict', label: '嚴格檔（弱化副詞 > 2.0/千字即觸發）' },
      { value: 'balanced', label: '平衡檔（弱化副詞 > 3.0/千字，推薦）' },
      { value: 'relaxed', label: '寬鬆檔（弱化副詞 > 5.0/千字）' },
    ],
    help: '【純本地 0 Token】整合 deai／novel-audit 網文模板詞庫（如「嘴角勾起」「瞳孔微縮」「指節泛白」「不由自主」等）與弱化副詞（「緩緩／微微／輕輕／淡淡／似乎／彷彿」）千字密度門檻，避免誤殺單次自然描寫。',
  },
  {
    key: 'localRhythmAudit',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '小說節奏／升華尾句／六感平衡體檢',
    default: 'full',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'basic', label: '基礎體檢（段落節奏 CV＋結尾升華腔）' },
      { value: 'full', label: '完整體檢（含公式轉折、六感、同構／翻譯腔與 MTLD）' },
    ],
    help: '【純本地 0 Token】\n• 段落／句長變異係數 CV（<0.15 代表通篇等長如機器節拍器）＋ 相鄰句結構同構與列表同開頭。\n• 結尾升華腔與翻譯腔句法殼（當…時／對於…而言／三連「的」鏈）。\n• 六感平衡、過度生理反應、MTLD 過度換詞與銜接連環數。',
  },
  {
    key: 'preCleanFillers',
    group: 'local',
    type: 'boolean',
    tier: 'local',
    label: '無損清理敘事廢話起手（0 Token）',
    default: true,
    help: '【純本地 0 Token · 僅作用於非對白敘事】\n自動移除「不可否認的是，」「顯而易見的是，」「值得一提的是，」「不難看出，」「眾所周知，」等零資訊廢話起手，並順手修復殘留雙逗號／孤立標點；完全跳過引號對白與白名單區域。',
  },
  {
    key: 'metaLeakGuard',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '出戲元文本／工具殘片與斷尾守門',
    default: 'clean',
    options: [
      { value: 'clean', label: '自動清理出戲行＋工具殘片＋斷尾警示（推薦，0 Token）' },
      { value: 'report', label: '僅在報告警示（不改動正文）' },
      { value: 'off', label: '關閉' },
    ],
    help: '【純本地 0 Token（整合 oh-story-claudecode ＋ tool-trace-cleaner）】\n• 自動清除非對白區的獨立出戲行（如「（未完待續）」「【本節重點】」「（字數統計：1200字）」「[OOC: ...]」）。\n• 自動剝離模型洩漏至正文的工具／技能 XML 標籤（`<tool_call>`、`<function_calls>`、`<invoke>`、`<skill_content>` 等）、Fenced 工具 JSON 塊與正文開頭過程過渡句（跳過引號對白；帶屬性 HTML 工具標籤則保守警示不強改）。\n• 偵測最後一句是否缺收尾標點或引號未閉合（半截斷尾），並在報告頁提示。',
  },

  // ── 群組三：線上改寫紀律與防幻覺保護（🟡/🔵） ──
  {
    key: 'protectDialogue',
    group: 'tier2',
    type: 'select',
    tier: 'hybrid',
    label: '對話與角色口癖保護區',
    default: 'smart',
    options: [
      { value: 'smart', label: '智能放行（護短口癖；AI腔／三明治／長台詞照修並保口氣，推薦）' },
      { value: 'strict', label: '嚴格跳過所有對白段落（完全不動引號對白）' },
      { value: 'off', label: '關閉保護（全部對白皆交由 Tier 2 檢查改寫）' },
    ],
    help: '【本地識別＋Tier 2 口語保護】\n• 智能放行（推薦）：像「我不擦！」「嗯。」這類簡短自然口癖照常跳過保護；但一旦偵測到長段說教、翻譯腔（「別無選擇」「你必須明白」）、對舉「不是A而是B」、三連排比或「語氣很平，手卻…」三明治動作，就會放行給 Tier 2 改成真人順口口語，同時保留原本稱呼與語氣詞。\n• 嚴格跳過：完全不讓 Tier 2 修改純對白段落。\n• 關閉：全面送交 Tier 2 檢查。',
  },
  {
    key: 'hallucinationGuard',
    group: 'tier2',
    type: 'select',
    tier: 'local',
    label: '改寫後本地防幻覺守門員',
    default: 'strict',
    options: [
      { value: 'off', label: '關閉（僅保留長度截斷檢查）' },
      { value: 'standard', label: '標準（中／阿數字等價保真＋長度檢查）' },
      { value: 'strict', label: '嚴格（數字保真＋長度＋禁止引入新 AI 模板詞）' },
    ],
    help: '【純本地 0 Token 守門】當 Tier 2 回傳改寫結果時，在本地自動比對原文與改寫文：\n• 中／阿數字等價保真（含年份豁免）＋ 形近易混字（戍/戌、祗/祇）守衛。\n• 語氣承諾度保真：禁止把「也許／似乎」誤改為「必然／絕對」。\n• 嚴格檔會拒收「越改越多 AI 詞」「離題重寫」「電報體碎片化退化」並退回原文。',
  },
  {
    key: 'modelFamilyAdapt',
    group: 'tier2',
    type: 'select',
    tier: 'hybrid',
    label: '純文字行為自適應（取代猜測模型名稱）',
    default: 'behavioral',
    options: [
      { value: 'behavioral', label: '自動依近 3 輪正文實測習癖動態調整（推薦）' },
      { value: 'off', label: '關閉（維持固定基準）' },
    ],
    help: '【不猜測前台模型名稱 · 依實測行為自適應】\n自動統計最近 3 輪實際寫出的正文習癖（破折號密度、開局前史堆砌字數、全直引對白比例、生理詞密度與連 3 輪開場同質化），動態調節破折號觀察線並在下一輪生成前注入針對性微調提醒。',
  },
  {
    key: 'aestheticPrompt',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: '小說美學編修紀律（Tier 2 提示詞）',
    default: 'deep',
    options: [
      { value: 'standard', label: '標準紀律（既有去八股規則）' },
      { value: 'deep', label: '深度美學（替換不複用＋少解釋情緒＋停早一拍）' },
    ],
    help: '【作用於 Tier 2 提示詞】「深度美學」融入 deai 與 sepia 的小說修訂心法：\n• 替換不複用：禁止把所有眼神都改成「垂下眼」。\n• 動作後少解釋一句：動作已表現情緒時刪掉「他猶豫了」。\n• 停早一拍：刪掉說教結尾，停在具體動作或對話。',
  },
  {
    key: 'preHint',
    group: 'tier2',
    type: 'boolean',
    tier: 'online',
    label: '跨輪次生成前輕量提醒',
    default: true,
    help: '當最近幾輪連續出現同類 AI 模板（如連三輪用「不是A是B」或動作拆解）時，於下一輪生成前注入極簡提醒，從源頭減少模板產出。',
  },
  {
    key: 'historyWindow',
    group: 'tier2',
    type: 'number',
    tier: 'local',
    label: '跨輪次記憶輪數',
    min: 4,
    max: 12,
    step: 1,
    default: 8,
    help: '追蹤最近幾輪的敘事習慣（建議 6～10 輪）。',
  },
  {
    key: 'targetedFeedback',
    group: 'tier2',
    type: 'boolean',
    tier: 'hybrid',
    label: '精準病灶定位反饋',
    default: true,
    help: '【本地定位＋Tier 2 提示】送交 Tier 2 改寫前，先在本地抽出該段確切命中的模板詞或頂真片段並標註給模型，讓模型只動刀有問題的局部（對話保護區啟用時自動跳過引號內台詞）。',
  },
  {
    key: 'contrastiveExemplars',
    group: 'tier2',
    type: 'boolean',
    tier: 'online',
    label: '動態正反面極簡對照範例',
    default: true,
    help: '【按需注入 Tier 2 提示】僅針對該段命中的病灶類型，動態附上 1～2 組極簡「壞寫法 → 真人好寫法」對照範例；不塞無關規則，避免提示詞過載。',
  },
  {
    key: 'bestOfN',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: 'Best-of-N 局部候補擇優',
    default: '1',
    options: [
      { value: '1', label: '關閉（單次改寫，最省 Token）' },
      { value: 'smart_2', label: '智能雙候補（僅高問題段跑 2 選 1，推薦）' },
      { value: '2', label: '全部雙候補（每段 2 選 1，2x Token）' },
      { value: '3', label: '全部三候補（每段 3 選 1，3x Token）' },
    ],
    help: '【需額外消耗後台 Token】讓 Tier 2 平行產出多份改寫候補，再用純本地評分器（模板詞更少、句長節奏更自然、通過數字防幻覺守門）自動挑出最佳一版。\n• 智能雙候補：只對同時命中 2 項以上毛病的重災段跑雙候補，兼顧品質與速度。',
  },
  {
    key: 'tier2BatchMode',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: 'Tier 2 改寫排程方式（省 Token／防撞詞）',
    default: 'batch',
    options: [
      { value: 'batch', label: '智能均衡批次改寫（字數均衡切批＋即時單段兜底，推薦）' },
      { value: 'single', label: '逐段獨立改寫（舊模式）' },
    ],
    help: '• 智能均衡批次改寫（推薦）：依段落字數與模型思考延遲自動均衡切批並並行送修，大幅減少系統提示詞重複 Token 與等待波次；若有個別段落解析或驗收失敗會即時派發單段重試。\n• 逐段獨立改寫：每段各自呼叫一次後台模型。',
  },
  {
    key: 'tier2Concurrency',
    group: 'tier2',
    type: 'number',
    tier: 'online',
    label: 'Tier 2 全域最大並發數',
    min: 1,
    max: 6,
    step: 1,
    default: 4,
    help: '控制單輪 Tier 2 同時在途的 LLM 總請求數上限（含 Best-of-N 與單段兜底）；預設 4 兼顧單波次並行與限流安全，遇 429 限流時會自動動態降速。',
  },
  {
    key: 'cooldownPool',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '跨輪高頻動作／意象冷卻池',
    default: 'inject',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告統計（不注入提示）' },
      { value: 'inject', label: '自動冷卻提醒（最多列 5 個高頻詞，推薦）' },
    ],
    help: '【純本地 0 Token 追蹤】統計最近幾輪重複出現的高頻微動作與意象（如「喉結滾動」「呼吸一滯」「嘴角勾起」）。連續多輪超標時進入動態冷卻，提醒主模型換用其他具體描寫；最多僅列 5 個，不製造冗長禁詞表。',
  },
  {
    key: 'narrativeSteering',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '敘事結構級主動糾偏（StoryScope）',
    default: 'inject',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告統計（不注入提示）' },
      { value: 'inject', label: '自動微調提醒（防頓悟收尾／節奏扁平，推薦）' },
    ],
    help: '【純本地 0 Token 結構分析】參考 StoryScope 論文指紋：若連續多輪都以「心理頓悟／說教升華」收尾、節奏長期單調或情緒過度直寫，將在下一輪輕量提醒「可停在動作／對話或留一點未解質感」，不強制製造狗血轉折。',
  },
  {
    key: 'entityLockMode',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '實體專有名詞鎖（Canonical Entity Lock）',
    default: 'auto_and_custom',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'custom_only', label: '僅套用下方自訂名詞對照表' },
      { value: 'auto_and_custom', label: '人物卡 4 字＋漏字防錯 ＋ 自訂對照表（推薦）' },
    ],
    help: '【純本地 0 Token 防專名詞漂移（RoleRAG 思路）】\n• 自動防漏字：讀取人物卡與世界書裡的 4 字以上專有名詞（如「聖殿騎士團」），自動抓出漏掉中間字的錯寫（如「聖殿士團」→「聖殿騎士團」，並排除設定集中本來就存在的詞以免誤傷）。\n• 搭配下方自訂對照表，在 Tier 1 寫回前直接訂正，阻止錯字遺傳進下一輪歷史記憶。',
  },
  {
    key: 'customEntityFixes',
    group: 'local',
    type: 'textarea',
    tier: 'local',
    maxLen: 1200,
    placeholder: '每行一組「錯詞=正詞」，例如：\n亞里斯多=亞里斯多德\n黑森林谷=黑森林山谷',
    label: '自訂專有名詞修正對照',
    default: '',
    help: '【純本地 0 Token】每行填寫一組「錯詞=正詞」（亦支援 -> 或 →）。會在 Tier 1 最先執行精準替換，用來鎖死人名／稱號／組織／招式／地名等專有名詞，防止長對話錯名擴散。',
  },
  {
    key: 'utteranceGate',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '知而不言邊界（防角色念設定集）',
    default: 'adaptive',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告標記科普對話' },
      { value: 'adaptive', label: '自適應（偵測到念設定集時自動提醒 2 輪，推薦）' },
      { value: 'always', label: '每輪生成前皆注入邊界提醒' },
    ],
    help: '【PersonaForge 知而不言原則】區分「角色腦中知道的設定」與「當下會說出口的話」。偵測到台詞裡出現「百年前創立／按照規矩只有／正如你所知當年…」等百科式設定複誦時，在生成前提醒主模型只寫符合當下關係與情境的口語台詞。',
  },
  {
    key: 'povLeakGuard',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '視角與心理邊界（防讀心越權）',
    default: 'adaptive',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告標記讀心越權' },
      { value: 'adaptive', label: '自適應（偵測到讀心／全知報幕時提醒 2 輪，推薦）' },
      { value: 'always', label: '每輪生成前皆注入外顯表現邊界' },
    ],
    help: '【Perspectra ADR-0083 外顯表現邊界】純本地 0 Token 偵測第三人稱「心裡暗想／一眼看穿對方盤算／只有她自己知道」等讀心式全知報幕。觸發後提醒主模型僅透過「神情、視線、姿態、手勢、聲線、外觀」六種可觀察線索呈現情緒。',
  },
  {
    key: 'stagnationNudge',
    group: 'local',
    type: 'select',
    tier: 'local',
    label: '敘事張力波形與防停滯（Pacing）',
    default: 'adaptive',
    options: [
      { value: 'off', label: '關閉' },
      { value: 'report', label: '僅在報告統計（不注入提示）' },
      { value: 'adaptive', label: '自適應（連 4 輪停滯或連 2 輪高壓時輕提醒，推薦）' },
    ],
    help: '【Perspectra 劇情節奏波形】純本地 0 Token 追蹤相鄰輪次的實詞新穎度與高壓懸念連續度：連續水日常原地打轉時提醒注入小變因打破停滯；連續高壓加碼時提醒適度日常緩衝留白。',
  },
  {
    key: 'styleWhitelist',
    group: 'local',
    type: 'textarea',
    tier: 'local',
    maxLen: 1500,
    placeholder: '每行填入一條「這是原作或本作刻意寫法、不要當成 AI 味」的字面短語，例如：\n某個招牌口癖\n固定比喻短句',
    label: '文風白名單（等長掩碼豁免）',
    default: '',
    help: '【純本地 0 Token（dsh-novel-forge 白名單掩碼機制）】解決「改到沒 AI 味卻改到不像本人／原作」的矛盾：填入的字面短語在本地體檢與病灶掃描前會做等長豁免掩碼（字數、段落與正文內容完全不動），讓特色寫法與口頭禪不被當成 AI 味送修。',
  },
  {
    key: 'dashLimit',
    group: 'local',
    type: 'number',
    tier: 'local',
    label: '破折號觀察上限（引號外，每千字）',
    min: 0,
    max: 20,
    step: 0.5,
    default: 2.0,
    help: '【純本地 0 Token】僅作報告觀察線（引號外破折號每千字密度），不會單獨觸發 Tier 2 改寫；若啟用行為自適應或文風 DNA，會動態微調此基準。',
  },
  {
    key: 'shortParaLimit',
    group: 'local',
    type: 'number',
    tier: 'local',
    label: '孤立短段觀察上限',
    min: 1,
    max: 30,
    step: 1,
    default: 8,
    help: '【純本地 0 Token】僅作報告觀察值（≤8 字孤立短段數），有效懸疑短句與對話會自動豁免。',
  },
  {
    key: 'dunhaoLimit',
    group: 'local',
    type: 'number',
    tier: 'local',
    label: '頓號三連觀察上限',
    min: 0,
    max: 20,
    step: 1,
    default: 2,
    help: '【純本地 0 Token】僅作報告觀察值（單輪出現三項以上密集頓號並列次數）。',
  },
  {
    key: 'rainLimit',
    group: 'local',
    type: 'number',
    tier: 'local',
    label: '對白連段觀察線',
    min: 2,
    max: 20,
    step: 1,
    default: 5,
    help: '【純本地 0 Token】僅作報告觀察值（連續純對白段落上限）。',
  },

  // ── 群組四：正面文風與多角色語氣（✨ 同人／小說改編卡強推；原創卡可選填） ──
  {
    key: 'styleCardEnabled',
    group: 'style',
    type: 'boolean',
    tier: 'hybrid',
    label: '啟用正面文風錨點（原創卡／同人卡皆適用）',
    default: true,
    help: '【通用（原創卡／同人卡皆適用）】\n將下方萃取或手動撰寫的「正面語言指紋」於生成前輕量注入主模型，並在 Tier 2 編修時作為風格參考。非同人／原創卡也可上傳任一喜愛作品的文本，選擇「僅借文風」萃取出不含原書人名設定的純節奏指南，直接套用於自己的原創故事。',
  },
  {
    key: 'styleCardText',
    group: 'style',
    type: 'textarea',
    tier: 'hybrid',
    maxLen: 1200,
    placeholder: '（原創卡／同人卡皆適用）可貼上範文或上傳 .txt／.md／.epub 文本自動萃取純文風節奏，完全不鎖定特定原作劇情…',
    label: '正面文風錨點內容（可搭配一鍵萃取）',
    default: '',
    help: '存放這張角色卡（或全域預設）的正面語感指南。完全不照抄範文劇情與人名地名，只描述句型節奏、對白接話方式與情緒留白感；原創卡可選「僅借文風」安全移植喜愛作家的筆法。',
  },
  {
    key: 'sampleAnchorsEnabled',
    group: 'style',
    type: 'boolean',
    tier: 'hybrid',
    label: '啟用寫作範例輪轉（支援脫敏範例／原作摘錄）',
    default: true,
    help: '【通用（支援原創脫敏範例／同人原作摘錄）】\n除了抽象文風描述外，搭配「寫作範例片段」按輪次確定性輪轉 1～2 段提供給主模型當語感示範。原創卡建議選用「脫敏範例」去除他書人名與專詞防串戲；同人卡可選「原作摘錄」保留原汁原味。',
  },
  {
    key: 'sampleAnchorsText',
    group: 'style',
    type: 'textarea',
    tier: 'hybrid',
    maxLen: 12000,
    placeholder: '（每段範例片段用一行 --- 分隔，支援 8 大場景標籤 × 3～4 段，總庫 24～32 段）可由「僅借文風」產出脫敏示範，或由「完整萃取」精選原作片段…',
    label: '寫作範例輪轉庫（以 --- 分隔多段）',
    default: '',
    help: '【確定性輪轉 · 8 場景細分 · 不過擬合】將多段精選的脫敏純筆法示範或原作段落以獨立一行 `---` 隔開；每輪自動依玩家輸入與上輪場景輪換 2～3 段最契合的片段當正面語感參考，不會整場對話死抱同一段腔調。',
  },
  {
    key: 'characterVoices',
    group: 'style',
    type: 'textarea',
    tier: 'hybrid',
    maxLen: 16000,
    placeholder: '每行一位角色（支援選填 別名=... / 關係口吻=... / 例句=「…」／「…」），例如：\n角色名 | 別名=小名 | 語氣=短句為主、不解釋動機 | 關係口吻=對熟人毒舌、對外人客套 | 口頭禪=行吧,算了 | 絕不說=親愛的,別無選擇 | 例句=「行吧，隨你。」／「這話可別亂講。」',
    label: '多角色語言基因卡（防千人一腔）',
    default: '',
    help: '【通用（原創卡／同人卡皆適用）】支援 10～20 位核心角色，可填「別名=」「關係口吻=」「例句=「…」／「…」」。實戰每輪採動態分級注入：僅在場／本輪提及角色會帶上完整台詞範例，不在場角色不佔配額，兼顧神韻還原與省 Token。',
  },
  {
    key: 'verbalizedSampling',
    group: 'style',
    type: 'boolean',
    tier: 'online',
    label: 'Verbalized Sampling（思考期破除套路）',
    default: false,
    help: '【通用（所有卡片皆適用）· ICML 2026 去模式坍塌技術】僅建議具備獨立思考／推理欄位的前台模型開啟：要求模型寫正文前先在內部思考區構想 2 種截然不同的對話切入點並捨棄俗套。無思考欄位的模型若誤將取樣行寫入正文，AutoProof 會自動清理並於該局暫停注入（自動熔斷），防止污染正文與自舉範例庫。',
  },
  // ── 決策模型設定（可復用宿主或插件獨立直連 NanoGPT 等兼容端點；金鑰單獨安全儲存，不進此表與 JSON 匯出） ──
  {
    key: 'decisionMode',
    group: 'core',
    type: 'select',
    tier: 'online',
    customRender: true,
    label: '決策模型啟用模式',
    default: 'auto',
    options: [
      { value: 'auto', label: '自動（生成前路由＋後台門控＋保真裁判）' },
      { value: 'pre_only', label: '僅生成前（8 場景＋角色預測）' },
      { value: 'post_only', label: '僅後台（AI 味門控＋語意保真）' },
      { value: 'off', label: '關閉' },
    ],
    help: '控制輕量決策模型（如 pplx-decider-v1.3）介入時機；未配置或逾時一律靜默回退純本地規則。',
  },
  {
    key: 'decisionSource',
    group: 'core',
    type: 'select',
    tier: 'online',
    customRender: true,
    label: '決策模型來源',
    default: 'auto',
    options: [
      { value: 'auto', label: '自動（優先宿主，否則本插件自訂）' },
      { value: 'host', label: '僅復用宿主（敘事阻尼器連線）' },
      { value: 'custom', label: '優先使用本插件自訂連線' },
    ],
    help: '可免重複填 Key 直接復用宿主連線，亦可在本插件獨立直連 NanoGPT 訂閱內的決策模型。',
  },
  {
    key: 'decisionProvider',
    group: 'core',
    type: 'select',
    tier: 'online',
    customRender: true,
    label: '決策模型協議提供方',
    default: 'openai-compatible',
    options: [
      { value: 'openai-compatible', label: 'OpenAI Decisions 兼容（推薦 NanoGPT）' },
      { value: 'jev-compatible', label: 'Typesafe JEV 兼容接口' },
      { value: 'gemini-compatible', label: 'Gemini Decisions 兼容接口' },
      { value: 'openai', label: 'OpenAI Decisions 官方' },
      { value: 'jev', label: 'Typesafe JEV 官方' },
      { value: 'gemini', label: 'Google Gemini Decisions 官方' },
    ],
    help: 'NanoGPT 訂閱內的決策模型請選「OpenAI Decisions 兼容」。',
  },
  {
    key: 'decisionBaseUrl',
    group: 'core',
    type: 'text',
    tier: 'online',
    customRender: true,
    maxLen: 300,
    label: '決策模型接口地址',
    default: 'https://nano-gpt.com/api/v1',
    help: '兼容接口的 Base URL，例如 https://nano-gpt.com/api/v1。',
  },
  {
    key: 'decisionModel',
    group: 'core',
    type: 'text',
    tier: 'online',
    customRender: true,
    maxLen: 160,
    label: '決策模型名稱',
    default: 'perplexity-ai/pplx-decider-v1.3',
    help: '中文 RP 推薦 perplexity-ai/pplx-decider-v1.3（Qwen 底座），極致低延遲可選 nvidia/nemotron-3.5-decision-8b。',
  },
  {
    key: 'decisionTimeoutMs',
    group: 'core',
    type: 'number',
    tier: 'online',
    customRender: true,
    min: 500,
    max: 15000,
    step: 100,
    label: '決策模型逾時上限',
    default: 2500,
    help: '超過此時長未回傳即靜默放行／回退本地規則，絕不阻塞寫作。',
  },
  {
    key: 'decisionDesensitize',
    group: 'core',
    type: 'boolean',
    tier: 'online',
    customRender: true,
    label: '決策送審 R18 脫敏',
    default: true,
    help: '僅對發往雲端決策模型的臨時評估副本脫敏，主寫作模型原文 100% 保留。',
  },
  {
    key: 'decisionPreRoute',
    group: 'core',
    type: 'boolean',
    tier: 'online',
    customRender: true,
    label: '生成前 8 場景＋角色路由',
    default: true,
    help: '依玩家當輪輸入與上輪末段語意匹配 8 大寫作場景與可能接話的角色。',
  },
  {
    key: 'decisionPostGate',
    group: 'core',
    type: 'boolean',
    tier: 'online',
    customRender: true,
    label: '後台隱性 AI 味門控',
    default: true,
    help: '後台零阻塞檢測隱性 AI 腔／OOC，必要時取消連勝免審或放行潔淨短段省錢。',
  },
  {
    key: 'decisionFidelityGuard',
    group: 'core',
    type: 'boolean',
    tier: 'online',
    customRender: true,
    label: '大改段語意保真裁判',
    default: true,
    help: '僅在 Tier 2 大幅改寫時檢查是否改變人物意圖或立場，若偏移即自動退回原段。',
  },
  {
    key: 'decoupledHeavyPass',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: '重災段解耦精修（先去AI味再調聲線）',
    default: 'auto_severe',
    options: [
      { value: 'auto_severe', label: '自動僅限重災段（推薦）' },
      { value: 'off', label: '關閉（維持單階段）' },
    ],
    help: '僅當單段同時命中高危句法病灶（≥2 項）與角色聲線違規時，拆成「句法去AI味 → 聲線微調」兩段獨立小任務（每輪上限 2 段），並以單調進步門控保護不退化。',
  },
  {
    key: 'tier2EditStrategy',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: 'Tier 2 編修切片策略（句級隔離）',
    default: 'auto',
    options: [
      { value: 'auto', label: '智慧分流（推薦：局部病灶用句級切片，結構病灶用整段）' },
      { value: 'sentence_window', label: '優先句級切片（鎖死無辜好句，最省 Token）' },
      { value: 'full_paragraph', label: '一律整段重組' },
    ],
    help: '依據 Aider Edit Benchmark 與 CoEdIT (EMNLP 2023)：長段若僅單句含病灶，由宿主端 0-Token 引號安全分句器切出病灶句窗送修，乾淨句鎖死在記憶體中原位拼接，零匹配失敗且杜絕好句被磨平。',
  },
  {
    key: 'tier2ReasoningPolicy',
    group: 'tier2',
    type: 'select',
    tier: 'online',
    label: 'Tier 2 分級思考閥門',
    default: 'auto_tiered',
    options: [
      { value: 'auto_tiered', label: '智慧分級（推薦：切片 low／結構與重試 medium）' },
      { value: 'fast_low', label: '極速低思考（全面 low，僅重試升 medium）' },
      { value: 'manual', label: '沿用手動推理強度' },
    ],
    help: '依據 ICML 2025 (arXiv:2412.21187) 與 arXiv:2410.21333：局部修辭屬直覺任務，長思考會浪費 11～38 秒並過度審查磨平文采。智慧分級自動對局部切片用 low、跨句結構與門控重試升 medium，並攔截存檔殘留 high/xhigh。',
  },
])

export const DEFAULT_SETTINGS = Object.freeze(
  Object.fromEntries(SETTINGS_SCHEMA.map((f) => [f.key, f.default]))
)

export function normalizeSettings(raw = {}) {
  const out = { ...DEFAULT_SETTINGS }
  if (!raw || typeof raw !== 'object') return out
  for (const field of SETTINGS_SCHEMA) {
    const val = raw[field.key]
    if (val === undefined || val === null) continue
    if (field.type === 'boolean') {
      out[field.key] = Boolean(val)
    } else if (field.type === 'number') {
      const n = Number(val)
      if (Number.isFinite(n)) {
        const clamped = Math.max(field.min ?? -Infinity, Math.min(field.max ?? Infinity, n))
        out[field.key] = clamped
      }
    } else if (field.type === 'select') {
      let normalizedVal = val
      if (field.key === 'protectDialogue' && typeof val === 'boolean') {
        normalizedVal = val ? 'smart' : 'off'
      } else if (field.key === 'modelFamilyAdapt' && val === 'auto') {
        normalizedVal = 'behavioral'
      }
      if ((field.options || []).some((o) => o.value === normalizedVal)) {
        out[field.key] = normalizedVal
      }
    } else if (field.type === 'textarea') {
      out[field.key] = String(val).slice(0, field.maxLen || 1200)
    } else if (field.type === 'text') {
      out[field.key] = String(val).trim().slice(0, field.maxLen || 256)
    }
  }
  if (!out.customModelProvider || !out.customModelId) {
    out.customModelProvider = ''
    out.customModelId = ''
    out.customModelReasoningEffort = ''
  }
  return out
}

// ── 1. 雙向引號規範化（純函數、冪等、零資訊損失） ──

/**
 * 將正文引號統一為繁體直角引號（「」『』）或簡體彎引號（“”‘’）。
 * 僅應對純文字段（非 HTML / 非程式碼區塊）呼叫。
 */
export function normalizeQuotes(text, target = 'trad_corner') {
  const input = String(text ?? '')
  if (!input || target === 'off') return { text: input, converted: 0 }

  let converted = 0
  if (target === 'trad_corner') {
    // 先處理配對的彎雙引號 “...” 與彎單引號 ‘...’，再處理成對 ASCII "..."（排除英文單字撇號如 don't）
    let out = input
    // 1. 彎雙引號 “...” -> 「...」（若內部已有 「」 或嵌套 ‘...’，在下面單引號層處理）
    out = out.replace(/“([^“”\n]{1,600})”/g, (_, inner) => {
      converted += 2
      return `「${inner}」`
    })
    // 2. 彎單引號 ‘...’ -> 『...』（若在 「」 外被當一級引號用仍保留『』或轉「」？保守轉『』不猜語意）
    out = out.replace(/‘([^‘’\n]{1,600})’/g, (_, inner) => {
      converted += 2
      return `『${inner}』`
    })
    // 3. 成對 ASCII 雙引號 "..."（前後不可為英文字母或等號，避免破壞殘留屬性或英文縮寫）
    out = out.replace(/(?<![A-Za-z0-9_=])"([^"\n]{1,600})"(?![A-Za-z0-9_])/g, (_, inner) => {
      converted += 2
      return `「${inner}」`
    })
    // 4. 處理「『』」最常見的誤嵌套：若 『』 出現在任何 「」 之外且數量成對，可視情況保留，不做危險跨段猜測
    return { text: out, converted }
  }

  if (target === 'simp_curly') {
    let out = input
    out = out.replace(/「([^「」\n]{1,600})」/g, (_, inner) => {
      converted += 2
      return `“${inner}”`
    })
    out = out.replace(/『([^『』\n]{1,600})』/g, (_, inner) => {
      converted += 2
      return `‘${inner}’`
    })
    out = out.replace(/(?<![A-Za-z0-9_=])"([^"\n]{1,600})"(?![A-Za-z0-9_])/g, (_, inner) => {
      converted += 2
      return `“${inner}”`
    })
    return { text: out, converted }
  }

  return { text: input, converted: 0 }
}

// ── 2. 網文／小說 AI 模板詞庫與千字密度掃描 ──

export const WEBNOVEL_T1_TEMPLATES = Object.freeze([
  // 情態／模糊修飾
  '毫無徵兆', '毫无征兆', '幾不可聞', '几不可闻', '微不可察',
  // 動作／神態
  '深吸一口氣', '深吸一口气', '眼中閃過', '眼中闪过', '眼底閃過', '眼底闪过',
  '嘴角勾起', '嘴角微揚', '嘴角微扬', '眉頭微皺', '眉头微皱', '眉眼低垂',
  '瞳孔微縮', '瞳孔微缩', '瞳孔收縮', '瞳孔收缩', '瞳孔一縮', '瞳孔一缩',
  '指節泛白', '指节泛白', '眼神銳利', '眼神锐利', '目光銳利', '目光锐利',
  // 心理
  '心中一動', '心中一动', '心頭一震', '心头一震', '心下了然', '心中暗道',
  '心底泛起', '心中一凜', '心中一凛', '心頭一緊', '心头一紧',
  // 判斷／過渡／段中過擬合說教
  '不容置疑', '不容置喙', '不易察覺', '不易察觉', '顯而易見', '显而易见',
  '毫無疑問', '毫无疑问', '不可否認', '不可否认', '前所未有',
  '不由自主', '情不自禁', '自然而然', '話鋒一轉', '话锋一转', '不由得',
  '殊不知', '多年以後', '多年以后', '反擊才剛剛開始', '反击才刚刚开始',
  '這絕非偶然', '这绝非偶然', '背後折射出', '背后折射出',
  '身體知道答案', '身体知道答案', '直覺告訴你', '直觉告诉你',
  '底層邏輯', '底层逻辑', '顆粒度', '颗粒度', '閉環', '闭环',
  '高光時刻', '高光时刻', '里程碑', '史詩級', '史诗级',
])

export const SOFT_HEDGE_WORDS = Object.freeze([
  '緩緩', '缓缓', '微微', '輕輕', '轻轻', '淡淡',
  '似乎', '彷彿', '仿佛', '好像', '或許', '或许', '也許', '也许',
  '不禁', '竟然', '居然', '莫名', '隱隱', '隐隐', '隱約', '隐约',
  '一絲', '一丝', '一抹', '幾分', '几分', '些許', '些许',
])

export const LYRIC_FLUFF_WORDS = Object.freeze([
  '安放', '抵達', '抵达', '微光', '褶皺', '褶皱', '滾燙', '滚烫',
  '輕盈', '轻盈', '赤裸', '剝開', '剥开', '鋒利', '锋利', '堅硬', '坚硬', '柔軟', '柔软',
])

const NOMINALIZATION_RE = /(?:進行了|进行了|實現了|实现了|完成了對|完成了对)[\u4e00-\u9fff]{1,10}的(?:提升|優化|优化|調整|调整|處理|处理|探索|分析|觀察|观察|打量)/g

const LEXICON_THRESHOLDS = Object.freeze({
  strict: { softPerK: 2.0, t1Min: 1, lyricMin: 3 },
  balanced: { softPerK: 3.0, t1Min: 1, lyricMin: 4 },
  relaxed: { softPerK: 5.0, t1Min: 2, lyricMin: 6 },
  report: { softPerK: 3.0, t1Min: 1, lyricMin: 4 },
})

function countOccurrences(text, words) {
  const hits = new Map()
  let total = 0
  for (const w of words) {
    let idx = 0
    let c = 0
    while ((idx = text.indexOf(w, idx)) !== -1) {
      c += 1
      idx += w.length
    }
    if (c > 0) {
      hits.set(w, (hits.get(w) || 0) + c)
      total += c
    }
  }
  return { hits, total }
}

// 雙指標局部滑窗密集群偵測（參考 plainspoken-writing 200 字滑窗與密度原則）
export function scanWindowClusters(text, words, windowChars = 200, minCount = 3) {
  const src = String(text ?? '')
  if (!src || !Array.isArray(words) || !words.length) {
    return { maxInWindow: 0, positions: [] }
  }
  const positions = []
  for (const w of words) {
    let idx = 0
    while ((idx = src.indexOf(w, idx)) !== -1) {
      positions.push({ pos: idx, word: w })
      idx += w.length
    }
  }
  if (positions.length < minCount) {
    return { maxInWindow: positions.length, positions }
  }
  positions.sort((a, b) => a.pos - b.pos)
  let maxInWindow = 1
  let left = 0
  for (let right = 0; right < positions.length; right++) {
    while (positions[right].pos - positions[left].pos > windowChars) {
      left += 1
    }
    const spanCount = right - left + 1
    if (spanCount > maxInWindow) maxInWindow = spanCount
  }
  return { maxInWindow, positions }
}

export function scanWebNovelAiTells(text, level = 'balanced') {
  const src = String(text ?? '')
  if (!src || level === 'off') {
    return {
      enabled: false,
      t1Count: 0,
      t1Hits: [],
      softCount: 0,
      softPerK: 0,
      softWindowMax: 0,
      softTriggered: false,
      lyricCount: 0,
      nominalCount: 0,
      triggered: false,
      warnings: [],
    }
  }
  const hanziCount = (src.match(/[\u4e00-\u9fff]/g) || []).length
  const kilo = Math.max(0.2, hanziCount / 1000)
  const th = LEXICON_THRESHOLDS[level] || LEXICON_THRESHOLDS.balanced

  const t1 = countOccurrences(src, WEBNOVEL_T1_TEMPLATES)
  const soft = countOccurrences(src, SOFT_HEDGE_WORDS)
  const softWin = scanWindowClusters(src, SOFT_HEDGE_WORDS, 200, level === 'strict' ? 2 : 3)
  const lyric = countOccurrences(src, LYRIC_FLUFF_WORDS)
  const nominalMatches = src.match(NOMINALIZATION_RE) || []

  const softPerK = Number((soft.total / kilo).toFixed(2))
  const t1Triggered = t1.total >= th.t1Min
  const winThreshold = level === 'strict' ? 2 : (level === 'relaxed' ? 4 : 3)
  const softWindowTriggered = softWin.maxInWindow >= winThreshold
  const softTriggered = (soft.total >= 2 && hanziCount >= 80 && softPerK > th.softPerK) || softWindowTriggered
  const lyricTriggered = lyric.total >= th.lyricMin
  const nominalTriggered = nominalMatches.length >= 1

  const t1Hits = Array.from(t1.hits.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }))

  const softTop = Array.from(soft.hits.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }))

  const warnings = []
  if (t1Triggered) {
    warnings.push(`網文模板詞 ${t1.total} 處（${t1Hits.slice(0, 4).map((x) => `${x.word}×${x.count}`).join('、')}）`)
  }
  if (softTriggered) {
    const winTag = softWindowTriggered ? ` · 200字窗峰值 ${softWin.maxInWindow}` : ''
    warnings.push(`弱化/對沖副詞偏密 ${softPerK}/千字${winTag}（共 ${soft.total} 處：${softTop.slice(0, 3).map((x) => x.word).join('、')}）`)
  }
  if (lyricTriggered) {
    warnings.push(`抒情裝腔詞偏多（${lyric.total} 處）`)
  }
  if (nominalTriggered) {
    warnings.push(`名詞化冗餘殼 ${nominalMatches.length} 處`)
  }

  return {
    enabled: true,
    level,
    t1Count: t1.total,
    t1Hits,
    softCount: soft.total,
    softPerK,
    softWindowMax: softWin.maxInWindow,
    softTop,
    softTriggered,
    lyricCount: lyric.total,
    nominalCount: nominalMatches.length,
    triggered: t1Triggered || softTriggered || lyricTriggered || nominalTriggered,
    warnings,
  }
}

// ── 3. 純本地節奏／結尾升華／公式轉折／六感平衡／撞場體檢（0 Token） ──

const TRANSITION_WORDS = Object.freeze([
  '然而', '但是', '可是', '不過', '不过', '於是', '于是', '因此', '所以',
  '然後', '然后', '接著', '接着', '緊接著', '紧接着', '與此同時', '与此同时',
  '就在這時', '就在这时', '突然', '忽然', '頓時', '顿时',
])

const APHORISM_END_RE = /(原來|原来|所謂|所谓|這才(?:是|叫)|这才(?:是|叫)|這就是|这就是|不過是|不过是|只不過|只不过|從今以後|从今以后|往後餘生|往后余生|人生|命運|命运|道理|答案|生來|生来|注定|這一刻|这一刻|終於明白|终于明白|這才意識到|这才意识到)/

export const SENSORY_LEXICON = Object.freeze({
  視覺: ['看', '見', '见', '望', '瞧', '盯', '瞥', '眼', '視線', '视线', '光', '亮', '暗', '影', '色', '白', '黑', '紅', '红', '藍', '蓝', '明', '昏', '輪廓', '轮廓'],
  聽覺: ['聽', '听', '聲', '声', '響', '响', '音', '嗡', '叩', '喊', '叫', '低語', '低语', '耳', '靜', '静', '喘', '呢喃', '嗚咽', '呜咽', '鈴', '铃', '腳步', '脚步'],
  嗅覺: ['聞', '闻', '氣味', '气味', '味道', '香', '臭', '腥', '氣息', '气息', '嗅', '汗味', '麝', '薰'],
  味覺: ['嚐', '尝', '舌', '甜', '苦', '酸', '辣', '鹹', '咸', '澀', '涩', '嚥', '咽', '津', '吻', '舔'],
  觸覺: ['摸', '觸', '触', '碰', '握', '捏', '撫', '抚', '壓', '压', '滑', '軟', '软', '硬', '濕', '湿', '黏', '貼', '贴', '指腹', '皮膚', '皮肤', '摩擦', '蹭', '掐', '揉'],
  溫體感: ['涼', '凉', '暖', '冷', '熱', '热', '燙', '烫', '溫', '温', '顫', '颤', '抖', '麻', '痠', '酸軟', '酸软', '痛', '緊', '紧', '鬆', '松', '戰慄', '战栗', '酥'],
})

function calcCv(nums) {
  if (!nums || nums.length < 3) return null
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length
  if (mean <= 0) return null
  const variance = nums.reduce((sum, x) => sum + (x - mean) ** 2, 0) / nums.length
  return Number((Math.sqrt(variance) / mean).toFixed(3))
}

function isDialogueLine(line) {
  const s = line.trim()
  return /^[「『“"（(]/.test(s) || /[」』”"）)]$/.test(s)
}

export function hasGroupBubbleMarkers(text) {
  return /\[\[(?:group_reply|char):[^\]\r\n]+\]\]/i.test(String(text ?? ''))
}

export function splitGroupBubbleChunks(text) {
  const raw = String(text ?? '')
  if (!raw.trim()) return []
  const parts = raw.split(/\[\[(?:\/)?(?:group_reply|char)(?::[^\]\r\n]{1,120})?\]\]/gi)
  return parts
    .map((chunk) => stripNonNarrativeBlocks(chunk)
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l && !isNonNarrativeHeaderLine(l))
      .join('\n'))
    .filter(Boolean)
}

export function analyzeLocalNovelHealth(text, level = 'full', options = {}) {
  const rawSrc = String(text ?? '')
  if (!rawSrc || level === 'off') return { enabled: false, warnings: [] }

  const isGroupBubbles = options.isGroupBubbles !== undefined
    ? Boolean(options.isGroupBubbles)
    : hasGroupBubbleMarkers(rawSrc)

  const sanitized = stripNonNarrativeBlocks(rawSrc)
    .split(/\n+/)
    .map((x) => x.trim())
    .filter((x) => x && !isNonNarrativeHeaderLine(x))
    .join('\n')
  const src = sanitized || rawSrc

  const paras = src.split(/\n+/).map((x) => x.trim()).filter(Boolean)
  const paraLens = paras.map((p) => (p.match(/[\u4e00-\u9fff]/g) || []).length).filter((n) => n > 0)
  const paraCv = calcCv(paraLens)

  const sentences = src
    .split(/[。！？!?…\n]+/)
    .map((s) => (s.match(/[\u4e00-\u9fff]/g) || []).length)
    .filter((n) => n >= 2)
  const sentCv = calcCv(sentences)

  // 結尾升華腔偵測
  const aphorismEndings = []
  const lastPara = paras[paras.length - 1] || ''
  if (lastPara && !isDialogueLine(lastPara)) {
    const tailSegs = lastPara.split(/[。！？!?]+/).map((x) => x.trim()).filter(Boolean)
    const lastSent = tailSegs[tailSegs.length - 1] || ''
    const len = (lastSent.match(/[\u4e00-\u9fff]/g) || []).length
    if (len >= 5 && len <= 36 && APHORISM_END_RE.test(lastSent)) {
      aphorismEndings.push(lastSent.slice(0, 40))
    }
  }

  const warnings = []
  if (paraCv !== null && paraLens.length >= 4 && paraCv < 0.15) {
    warnings.push(`段落長度過於均勻（CV=${paraCv} < 0.15，節奏單調）`)
  }
  if (sentCv !== null && sentences.length >= 6 && sentCv < 0.22) {
    warnings.push(`句長變化偏平（CV=${sentCv} < 0.22）`)
  }
  if (aphorismEndings.length > 0) {
    warnings.push(`結尾疑似說教/升華腔：「${aphorismEndings[0]}」`)
  }

  const result = {
    enabled: true,
    level,
    paraCv,
    sentCv,
    aphorismEndings,
    repeatedTransitions: [],
    sensory: null,
    shingleOverlap: 0,
    warnings,
  }

  if (level === 'basic') return result

  // 公式轉折重複
  const trans = countOccurrences(src, TRANSITION_WORDS)
  const repeatedTransitions = Array.from(trans.hits.entries())
    .filter(([, count]) => count >= 5)
    .map(([word, count]) => ({ word, count }))
  result.repeatedTransitions = repeatedTransitions
  if (repeatedTransitions.length) {
    warnings.push(`公式轉折詞高頻重複：${repeatedTransitions.map((x) => `${x.word}×${x.count}`).join('、')}`)
  }

  // 六感平衡
  const sensoryCounts = {}
  let sensoryTotal = 0
  for (const [sense, words] of Object.entries(SENSORY_LEXICON)) {
    const { total } = countOccurrences(src, words)
    sensoryCounts[sense] = total
    sensoryTotal += total
  }
  if (sensoryTotal >= 8) {
    const ratios = {}
    const dominant = []
    const starved = []
    for (const [sense, count] of Object.entries(sensoryCounts)) {
      const r = Number((count / sensoryTotal).toFixed(2))
      ratios[sense] = r
      if (r > 0.55) dominant.push(`${sense}${Math.round(r * 100)}%`)
      if (r < 0.03) starved.push(sense)
    }
    result.sensory = { counts: sensoryCounts, ratios, total: sensoryTotal, dominant, starved }
    if (dominant.length) {
      warnings.push(`感官過度偏重${dominant.join('、')}`)
    }
  }

  // 8 字 Shingle 撞場／自我複讀偵測（純敘事段落之間）
  const narrativeChars = paras
    .filter((p) => !isDialogueLine(p))
    .join('')
    .replace(/[^\u4e00-\u9fff]/g, '')
  if (narrativeChars.length >= 120) {
    const seen = new Set()
    let dup = 0
    const totalShingles = narrativeChars.length - 7
    for (let i = 0; i < totalShingles; i++) {
      const sh = narrativeChars.slice(i, i + 8)
      if (seen.has(sh)) dup += 1
      else seen.add(sh)
    }
    const overlap = Number((dup / totalShingles).toFixed(3))
    result.shingleOverlap = overlap
    if (overlap >= 0.08) {
      warnings.push(`敘事句段內部重複率偏高（8-gram 重合 ${(overlap * 100).toFixed(1)}%）`)
    }
    // 資訊稀釋：純敘事 bigram 重複率 + 平均每句「的」字數（排除對話）
    const nonDialSents = src
      .split('\n')
      .filter((l) => !isDialogueLine(l))
      .join('\n')
      .split(/[。！？!?…]+/)
      .map((x) => x.trim())
      .filter(Boolean)
    const cleanNar = src.split('\n').filter((l) => !isDialogueLine(l)).join('').replace(/\s+/g, '')
    const dePerSent = nonDialSents.length > 0
      ? Number(((cleanNar.match(/的/g) || []).length / nonDialSents.length).toFixed(2))
      : 0
    const bgMap = new Map()
    let bgDup = 0
    let bgTotal = 0
    for (let i = 0; i < narrativeChars.length - 1; i++) {
      const bg = narrativeChars.slice(i, i + 2)
      bgMap.set(bg, (bgMap.get(bg) || 0) + 1)
    }
    for (const c of bgMap.values()) {
      bgTotal += c
      if (c > 1) bgDup += c - 1
    }
    const bigramRate = bgTotal > 0 ? Number((bgDup / bgTotal).toFixed(3)) : 0
    result.dilution = { dePerSent, bigramRate }
    if (dePerSent > 2.4 || bigramRate > 0.28) {
      warnings.push(`敘事資訊稀釋（平均每句「的」${dePerSent} 次 · bigram 重複 ${Math.round(bigramRate * 100)}%）`)
    }
  }

  // 一句一段碎句盲區補充（paraCv 看似正常但超過 45% 都是 40 字以內單句段；群聊氣泡模式自動放寬閾值）
  if (paras.length >= 12) {
    let oneSentShort = 0
    for (const p of paras) {
      const marks = (p.match(/[。！？!?…]+/g) || []).length
      if (marks <= 1 && p.replace(/\s+/g, '').length <= 40) oneSentShort += 1
    }
    const oneRatio = Number((oneSentShort / paras.length).toFixed(2))
    const triggered = isGroupBubbles
      ? (paras.length >= 24 && oneRatio >= 0.9)
      : (oneRatio >= 0.45)
    result.oneSentenceParas = { hits: oneSentShort, total: paras.length, ratio: oneRatio, triggered }
    if (triggered) {
      warnings.push(`「一句一段」碎句偏高（${Math.round(oneRatio * 100)}%，${oneSentShort}/${paras.length} 段）`)
    }
  }

  // 同構句拍、列表同前綴、MTLD/同義輪換、語氣詞密度、RLHF 七虛詞、銜接連環與過度生理渲染
  const syntax = scanSyntaxAndTranslationese(src)
  let isomorphic
  if (isGroupBubbles) {
    const chunks = splitGroupBubbleChunks(rawSrc)
    let pairCount = 0
    let tripleCount = 0
    const samples = []
    for (const ch of chunks) {
      const sub = calcSentenceIsomorphism(ch)
      pairCount += sub.pairCount
      tripleCount += sub.tripleCount
      for (const s of sub.samples) {
        if (samples.length < 3 && !samples.includes(s)) samples.push(s)
      }
    }
    isomorphic = { pairCount, tripleCount, samples }
  } else {
    isomorphic = calcSentenceIsomorphism(src)
  }
  const listPrefix = detectListLikePrefixRun(src)
  const mtld = estimateBigramMtld(src)
  const synonymSwaps = detectSynonymSwaps(src)
  const cohesion = countParagraphCohesionChain(src)
  const embodied = detectEmbodiedOverload(src)
  const fnRatio = calcFunctionCharRatio(src)

  result.syntax = syntax
  result.isomorphic = isomorphic
  result.listPrefix = listPrefix
  result.mtld = mtld
  result.synonymSwaps = synonymSwaps
  result.cohesion = cohesion
  result.embodied = embodied
  result.rlhfFunctionRatio = fnRatio

  if (isomorphic.tripleCount >= 1 || isomorphic.pairCount >= 3) {
    warnings.push(`相鄰句結構同構（兩連 ${isomorphic.pairCount} 組 / 三連 ${isomorphic.tripleCount} 組）`)
  }
  if (listPrefix.runs.length >= 1) {
    warnings.push(`連續列表同字前綴（${listPrefix.runs.map((r) => `${r.prefix}×${r.length}`).slice(0, 2).join('、')}）`)
  }
  if (syntax.total >= 3) {
    warnings.push(`敘事翻譯腔／膨脹動詞殼 ${syntax.total} 處`)
  }
  if (synonymSwaps.windowCount >= 1) {
    warnings.push(`同段同義詞刻意輪換（${synonymSwaps.samples.slice(0, 2).join('｜')}）`)
  }
  if (embodied.overloaded) {
    warnings.push(`生理反應連發過度（${embodied.hits} 處生理詞、缺直接情緒命名）`)
  }

  return result
}

// ── 4. NSFW 安全分流與對話保護區偵測 ──

const NSFW_EXPLICIT_RE = /(?:陰莖|阴茎|肉棒|陽具|阳具|龜頭|龟头|陰道|阴道|陰戶|阴户|陰蒂|阴蒂|花穴|嫩穴|蜜穴|肉穴|後庭|后庭|菊穴|子宮口|子宫口|乳頭|乳头|乳暈|乳晕|乳房|胸乳|騷穴|骚穴|淫水|愛液|爱液|精液|白濁|白浊|高潮|潮吹|射精|內射|内射|顏射|颜射|口交|口活|吞精|深喉|自慰|抽插|頂弄|顶弄|挺動|挺动|貫穿|贯穿|痙攣|痉挛|失禁|發情|发情|春藥|春药|媚藥|媚药|肉慾|肉欲|交合|交歡|交欢|性交|做愛|做爱|性愛|性爱|呻吟|浪叫|嬌喘|娇喘|腿心|私處|私处|下體|下体|股間|股间|肉壁|花心|敏感點|敏感点)/

export function isSensitiveNsfwSegment(text) {
  return NSFW_EXPLICIT_RE.test(String(text ?? ''))
}

const MODEL_REFUSAL_PATTERNS = [
  /(?:抱歉|對不起|对不起|很遺憾|很遗憾|無法|无法|不能|拒絕|拒绝)[^。！？\n]{0,24}(?:處理|处理|改寫|改写|校對|校对|生成|提供|協助|协助|滿足|满足)[^。！？\n]{0,24}(?:色情|露骨|成人|情色|性描寫|性描写|敏感|不當|不当|違規|违规|安全政策|內容規範|内容规范|此類|此类|請求|请求)/,
  /(?:作為|作为)(?:一名|一個|一个)?\s*(?:AI|人工智能|語言模型|语言模型)[^。！？\n]{0,30}(?:無法|无法|不能)/,
  /(?:內容|内容)(?:涉及|包含|觸及|触及|違反|违反)[^。！？\n]{0,20}(?:安全|規範|规范|政策|敏感|色情|露骨)/,
  /\b(?:I\s+(?:cannot|can't|am unable to)\s+(?:assist|help|process|rewrite|edit|fulfill|comply)|content policy|safety guidelines|sexually explicit)\b/i,
]

export function isModelRefusalText(text, original = '') {
  const s = String(text ?? '').trim()
  if (!s) return false
  const orig = String(original ?? '').trim()
  if (orig && MODEL_REFUSAL_PATTERNS.some((re) => re.test(orig))) return false
  if (!MODEL_REFUSAL_PATTERNS.some((re) => re.test(s))) return false
  if (orig && s.length > 300 && calcBigramJaccard(orig, s) >= 0.15) return false
  return true
}

const DIALOGUE_TRANSLATIONESE_RE = /(?:別無選擇|别无选择|你必須明白|你必须明白|我向你保證|我向你保证|問題(?:並)?不在於|问题(?:并)?不在于|坦白說這很|坦白说这很|你永遠不會懂|你永远不会懂|讓我告訴你|让我告诉你|這簡直(?:令人|難以)|这简直(?:令人|难以)|所謂的[^，。！？\n]{1,10}(?:就是|其實|不过|不過)|所谓的[^，。！？\n]{1,10}(?:就是|其实|不过))/
const DIALOGUE_CONTRAST_TAG_RE = /[「『“"][^「」『』“”"\n]{1,100}[」』”"]\s*(?:她|他|它)?(?:說話|说话|語氣|语气|聲音|声音)很[平淡冷靜輕]\S{0,18}[，,]\s*(?:手|手指|指尖|肩膀|喉結)?卻[^「」『』“”"\n]{2,26}[，,]\s*[「『“"]/
const DIALOGUE_SANDWICH_INLINE_RE = /[「『“"][^「」『』“”"\n]{1,120}[」』”"]\s*[^「」『』“”"\n]{2,45}[，,]\s*[「『“"]/
const SHORT_SPEECH_ATTRIB_RE = /^(?:他|她|它|[\u4e00-\u9fff]{1,4})(?:淡淡|輕聲|轻声|低聲|低声|冷聲|冷声|沉聲|沉声|隨口|随口|笑著|笑着|冷冷|緩緩|缓缓|微微|輕輕|轻轻|忽而|又|便|則|则|只|回頭|回头|轉頭|转头)?(?:說|说|道|問|问|答|回|喊|嘆|叹|笑|補了一句|补了一句|接著說|接着说|開口|开口|點頭|点头|搖頭|摇头|應了聲|应了声)[道說说問问]?$/
const SANDWICH_STOCK_GESTURE_RE = /(?:垂下眼|垂眼|抬眼|扯了扯嘴角|嘴角微揚|嘴角微扬|嘴角勾起|頓了頓|顿了顿|眼神微閃|眼神微闪|眼底閃過|眼底闪过|嘆了口氣|叹了口气|語氣很|语气很|聲音很|声音很|目光落在|視線落在|视线落在|眸色一暗|指尖微顫|指尖微颤|指節泛白|指节泛白|呼吸一滯|呼吸一滞|慢了半拍|停了半拍|輕輕挑眉|轻轻挑眉|抿了抿唇|不動聲色|不动声色)/
const SANDWICH_NATURAL_PROP_RE = /(?:拉環|拉环|匙子|勺子|杯子|茶杯|茶盞|茶盏|碗|盤子|盘子|鑰匙|钥匙|文件|信封|紙條|纸条|手機|手机|門把|门把|推到|推給|推给|遞過|递过|遞給|递给|放下|端起|端著|端着|倒茶|關門|关门|推門|推门|打開|打开|拿起來|拿起|接過|接过|翻開|翻开|按下|按了|摸出|掏出|點燃|点燃|舉杯|举杯|拉開|拉开|扣上|塞進|塞进|折起|折疊|折叠|攤開|摊开|擱下|搁下|擦乾|擦干|推了過去|推了过去)/

export function findTrueDialogueSandwiches(text) {
  const s = String(text ?? '')
  if (!s) return []
  const hits = []
  const re = /[「『“"][^「」『』“”"\n]{1,120}[」』”"]\s*([^「」『』“”"\n]{2,45})[，,]\s*[「『“"]/g
  let m
  while ((m = re.exec(s)) !== null) {
    const full = m[0]
    const mid = String(m[1] || '').trim().replace(/^[，,、\s]+|[，,、\s]+$/g, '')
    const isContrast = DIALOGUE_CONTRAST_TAG_RE.test(full)
    const isStockGesture = !isContrast && SANDWICH_STOCK_GESTURE_RE.test(mid)
    const isNaturalBeat = !isContrast && !isStockGesture && SANDWICH_NATURAL_PROP_RE.test(mid)
    if (!isContrast) {
      if (mid.length < 7) continue
      if (SHORT_SPEECH_ATTRIB_RE.test(mid)) continue
    }
    hits.push({ full, mid, isContrast, isStockGesture, isNaturalBeat })
  }
  return hits
}
const DIALOGUE_ANTITHESIS_RE = /(?:不是|並非|并非|不在於|不在于)[^，。！？\n]{1,22}[，,]?\s*(?:而是|而在於|而在于|是)(?![^，。！？\n]{0,4}(?:嗎|吗|呢|？))[^，。！？\n]{1,22}/
// 無「而是」的隱性格言對立（例：「我不畫格子了。我畫人。」「學的是背格子。他打的是人。」「是拔刀斬，我按的是防拔刀斬」「讀得沒錯，錯在你以為…」）
const DIALOGUE_IMPLICIT_CONTRAST_RE = /(?:不[\u4e00-\u9fff]{1,8}了[。！]\s*(?:我|他|她|你|咱|我們)[\u4e00-\u9fff]{1,6}[。！]|[\u4e00-\u9fff]{1,8}的是[^，。！？\n]{1,12}[，。！？]\s*[^，。！？\n]{1,12}的是[^，。！？\n]{1,12}|(?:^|[，。！？\n])\s*是[\u4e00-\u9fff]{2,8}[，,]\s*[^，。！？\n]{1,10}的是[\u4e00-\u9fff]{2,10}|(?:[說看讀打做想]得?(?:沒錯|没错|對)|沒有看錯|没有看错)[，,]\s*錯在|错在[^，。！？\n]{1,18}|(?:今天|現在|直到今天|此時|此刻)才明白)/
// 機械數字／序數遞進與無意義複位動作
const MECHANICAL_ENUM_RE = /(?:[一二兩两三四五六七八九十\d]+[個道條張格步層圈次位][^。！？\n]{0,16}[。，,]\s*第[二三四五六七八九十\d]+[個道條張格步層圈次位]?|第[一二三四五六七八九十\d]+[個道條張格步層圈次位]?[，、跟和與及]\s*第[一二三四五六七八九十\d]+)/
const FIDGET_REVERSE_LOOP_RE = /(?:摘下[來来]?[，,]?\s*又套回[去去]?|立了\s*又壓|壓了\s*又立|打開[了]?\s*又[關合]上?|拿(?:起來|起)[，,]?\s*又放下|抽出[來来]?[，,]?\s*又(?:插|壓)回|拉開[了]?\s*又拉[上回]|戴上[了]?\s*又摘下)/

// ── 4b. v1.40 帳本算帳腔／高冷謎語對偶／空指代與空誇／史官流水帳純本地偵測器 ──

const LEDGER_TRAD_RE = /(?:[一兩两三四五六七八九十幾几這这那][筆笔][帳賬账]|這本[帳賬账]|这本[帳賬账]|往[後后]的[帳賬账]|[帳賬账]越[難难]平|把[帳賬账]算清|(?:像在|[語语][氣气]如)[報报][帳賬账]|(?:[還还]|[報报]|[認认]|平|[對对]|清|[銷销]|算|入|欠|拖|[賴赖]|[賒赊]|[掛挂]|[記记]|收|抵|[結结]|留|翻[舊旧]?)[帳賬账]|(?:[舊旧]|新|人情|恩怨|明|暗|往[來来]|感情|什[麼么])[帳賬账]|一[筆笔]也不算|[記记](?:我|上)?一?[筆笔]|小本本|算你[的上]|算你[頭头]上|另算|清[算帳賬账]|人情[債债]|[討讨][^。！？\n]{0,4}[債债]|把[^。！？\n]{0,8}(?:人情|感情|忠[誠诚]|恩情|交情)[^。！？\n]{0,8}算(?:在|到)|[兩两]清|扯平|一[碼码][歸归]一[碼码]|打欠[條条]|欠[條条]|[連连]本[帶带]利|[收討讨]利息|算我欠(?:你|妳|他|她)|(?:[記记]|算)(?:在|到)[^，。！？\n]{0,6}[頭头]上|(?:[這这那])[筆笔][^，。！？\n]{0,8}(?:怎[麼么]算|算清|另算))/g
const LEDGER_MBA_INDEP_RE = /(?:性[價价]比|投[資资]回[報报]|[風风][險险]收益|成本核算|及[時时]止[損损]|止[損损]|拉平收支)/g
const LEDGER_REL_NOUN_SRC = '(?:感情|人情|[關关][係系]|信任|交情|忠[誠诚]|承[諾诺]|恩情|好意|心意)'
const LEDGER_CALC_WORD_SRC = '(?:[籌筹][碼码]|成本|盈[虧亏]|回本|[劃划]算|[買买][賣卖]|生意|交易|抵消|抵[銷销]|[結结]算|核[銷销]|[價价][碼码]|[標标開开][價价]|不[虧亏]|吃[虧亏]|[劃划]得[來来]|合算|折算|[兌兑][現现]|[計计扣加]分|[結结算]清|[討讨]回|本金|利息|[兩两]清|扯平|收支)'
const LEDGER_MBA_REL_RE = new RegExp(`${LEDGER_REL_NOUN_SRC}[^，。！？\\n]{0,14}${LEDGER_CALC_WORD_SRC}|${LEDGER_CALC_WORD_SRC}[^，。！？\\n]{0,10}${LEDGER_REL_NOUN_SRC}`, 'g')
const LEDGER_PLAIN_BIZ_WORDS_RE = /^(?:算|對|对|平|報|报|清|[記记]|[結结]|收|拖|[掛挂]|[賒赊]|查|核)[帳賬账]$|^這本[帳賬账]$|^这本[帳賬账]$/
const PHYSICAL_LEDGER_CTX_RE = /(?:帳房|賬房|账房|掌櫃|掌柜|鋪子|铺子|典當|典当|庫房|库房|分號|分号|錢莊|钱庄|票號|票号|銀兩|银两|銀子|银子|[貨货]款[數数]目|收支明[細细]|帳冊|賬冊|账册|帳目|賬目|账目|官[倉仓]|[國国]庫|[內内]庫|[銀银]庫|營收|营收|[師师][爺爷]|假[帳賬账]|底[帳賬账]|公[帳賬账]|私[帳賬账])/
const RELATIONAL_METAPHOR_CTX_RE = /(?:人情|感情|恩情|往[後后]|像在|語氣如|语气如|一[筆笔]也不算|[兩两三四五六七八九十幾几][筆笔]|[還还][帳賬账]|[認认][帳賬账]|拖[帳賬账]|賴[帳賬账]|赖[帳賬账])/

export function scanLedgerMetaphors(text) {
  const s = String(text ?? '')
  if (!s) return { count: 0, samples: [] }
  const samples = []
  const seen = new Set()
  let count = 0

  const addMatch = (phrase, index, checkExempt = false) => {
    const clean = String(phrase || '').trim()
    if (!clean) return
    if (checkExempt && LEDGER_PLAIN_BIZ_WORDS_RE.test(clean)) {
      const ctx = s.slice(Math.max(0, index - 16), Math.min(s.length, index + clean.length + 16))
      if (PHYSICAL_LEDGER_CTX_RE.test(ctx) && !RELATIONAL_METAPHOR_CTX_RE.test(ctx)) {
        return
      }
    }
    count += 1
    if (!seen.has(clean) && samples.length < 6) {
      seen.add(clean)
      samples.push(clean.slice(0, 32))
    }
  }

  for (const m of s.matchAll(LEDGER_TRAD_RE)) addMatch(m[0], m.index || 0, true)
  for (const m of s.matchAll(LEDGER_MBA_INDEP_RE)) addMatch(m[0], m.index || 0, false)
  for (const m of s.matchAll(LEDGER_MBA_REL_RE)) addMatch(m[0], m.index || 0, false)

  return { count, samples }
}

export function extractConceptMotifs(text) {
  const ledger = scanLedgerMetaphors(text)
  if (ledger.count > 0) return { ledger_motif: ledger.count }
  return {}
}

const VAGUE_MYSTIQUE_RE = /(?:那|這|这|一)(?:份|股|[種种]|[點点]|道)(?:[壓压]不住|[說说]不清|[說说]不出|藏不住|抹不去|[揮挥]不去|道不明|莫名|[難难]以言[說说]|看不透|摸不[著着])的(?:[東东]西|感[覺觉]|[氣气]息|意味)/g
const VAGUE_MAKESHIFT_RE = /[湊凑][數数]的[東东]西/g
const VAGUE_EMPTY_COMP_RE = /比(?:什[麼么]|[誰谁])都[\u4e00-\u9fff]{1,3}/g
const VAGUE_SHELL_CLUSTER_RE = /(?:那(?:副|份|道|[個个]|[種种]|番)[\u4e00-\u9fff]{0,2}(?:[樣样]子|[說说]法|[難难][題题]|[東东]西|姿[態态]|神[態态])|這(?:[稱称]呼|一[關关]|[個个]名字|[說说]法)|这(?:称呼|一关|个名字|说法))/g

export function scanVagueMystique(text) {
  const s = String(text ?? '')
  if (!s) return { count: 0, samples: [] }
  const samples = []
  const seen = new Set()
  let count = 0
  const push = (val) => {
    const clean = String(val || '').trim()
    if (!clean) return
    count += 1
    if (!seen.has(clean) && samples.length < 6) {
      seen.add(clean)
      samples.push(clean.slice(0, 32))
    }
  }
  for (const m of s.matchAll(VAGUE_MYSTIQUE_RE)) push(m[0])
  for (const m of s.matchAll(VAGUE_MAKESHIFT_RE)) push(m[0])
  for (const m of s.matchAll(VAGUE_EMPTY_COMP_RE)) push(m[0])
  for (const para of s.split(/\n+/)) {
    const hits = para.match(VAGUE_SHELL_CLUSTER_RE)
    if (hits && hits.length >= 3) push(hits.slice(0, 3).join(' / '))
  }
  return { count, samples }
}

const DETACHED_ECHO_RE = /([瞧看問问猜聽听管想究查探說说懂])(?:不[出透清懂明到著着]|沒[看瞧問问聽听]|没[看瞧问听]|不[願愿想敢會会])[^，。！？\n]{0,8}[，,]\s*(?:也)?(?:不打算|不想|不[願愿]|[懶懒]得|[沒没]打算|不[會会]|不去|[無无]意)\1/g
const DETACHED_ECHO_NEG_RE = /(?:不|沒|没)([問问瞧看猜管探查說说])[，,]\s*(?:也)?(?:不打算|不想|不[願愿]|[懶懒]得)\1/g
const CHARACTER_APHORISM_RE = /(?:他|她|[這这]人|此人)(?:[這这]人)?(?:[從从][來来]|向[來来]|[總总]是|[見见]人|逢人|遇事)先[^，。！？\n]{1,10}[，,]\s*(?:事[後后]|[轉转]身|回[頭头]|然[後后]|再|才|偏偏)[^，。！？\n]{1,14}/g

export function scanDetachedAndAphorism(text) {
  const s = String(text ?? '')
  if (!s) return { detachedSamples: [], aphorismSamples: [], total: 0 }
  const detachedSamples = []
  const aphorismSamples = []
  const seen = new Set()
  for (const re of [DETACHED_ECHO_RE, DETACHED_ECHO_NEG_RE]) {
    for (const m of s.matchAll(re)) {
      const val = m[0].trim().slice(0, 36)
      if (val && !seen.has(val)) {
        seen.add(val)
        detachedSamples.push(val)
      }
    }
  }
  for (const m of s.matchAll(CHARACTER_APHORISM_RE)) {
    const val = m[0].trim().slice(0, 36)
    if (val && !seen.has(val)) {
      seen.add(val)
      aphorismSamples.push(val)
    }
  }
  return {
    detachedSamples: detachedSamples.slice(0, 4),
    aphorismSamples: aphorismSamples.slice(0, 4),
    total: detachedSamples.length + aphorismSamples.length,
  }
}

// 旁白虛空立靶／預先自我辯解（借鑒 blader/humanizer §5 Arguing with no one，僅掃描引號外旁白以免誤傷自然對白）
const STRAWMAN_DISCLAIMER_RE = /(?:倒不是(?:說|说|因[為为])?|並不是(?:說|说)|并不是(?:说|說)|倒也(?:談|谈|算)不上|也(?:談|谈|算)不上(?:多|有多|什[麼么])?|並非出於|并非出于)[^，。！？\n]{2,18}[，,]\s*(?:只是|不[過过]|[單单][純纯](?:是)?|[無无]非(?:是)?|反倒是|倒是|[純纯]粹)/g
const STRAWMAN_PREEMPT_RE = /(?:[別别][誤误][會会][，,]\s*(?:他|她|[這这]|[並并]|不)|(?:[這这]|[話话])(?:[聽听]|[說说])起[來来](?:或[許许]|也[許许]|似乎|可能)有[點点些][^，。！？\n]{1,12}[，,]\s*(?:但|可|不[過过])|(?:有人|旁人|[換换]作[別别]人)(?:或[許许]|也[許许]|大概|可能)[會会](?:[覺觉]得|以[為为]|猜)[^，。！？\n]{2,14}[，,]\s*(?:但|可|其[實实]|不[過过]))/g

export function scanStrawmanSelfDefense(text) {
  const narr = stripDialogueSpans(String(text ?? ''))
  if (!narr.trim()) return { count: 0, samples: [] }
  const samples = []
  const seen = new Set()
  let count = 0
  for (const re of [STRAWMAN_DISCLAIMER_RE, STRAWMAN_PREEMPT_RE]) {
    re.lastIndex = 0
    for (const m of narr.matchAll(re)) {
      const val = m[0].trim().slice(0, 36)
      if (!val) continue
      count += 1
      if (!seen.has(val) && samples.length < 4) {
        seen.add(val)
        samples.push(val)
      }
    }
  }
  return { count, samples }
}

const CHRONICLE_MARKER_RE = /(?:(?:^|[，。！？\n])(?:那[說说]法)?[後后][來来]|自那以[後后]|自此以[後后]|此[後后][，,]|[辦办]了整整|傳開得|传开得|[無无][盡尽]的[資资]源往|[無无][盡尽][資资]源往|一步步挪了[過过]去|[這这]一[關关]竟也|[轉转]眼(?:便|就)[過过]了|接下[來来]的[幾几數数][月年日]|真正走得[開开])/g

export function detectChronicleMontage(text) {
  const s = String(text ?? '')
  if (!s.trim()) return { triggered: false, markerCount: 0, maxNonDialShortRun: 0, samples: [] }
  const paras = s.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  let maxNonDialShortRun = 0
  let curRun = 0
  for (const p of paras) {
    const hasQuote = /[「『“"]/.test(p)
    const hLen = (p.match(/[\u4e00-\u9fff]/g) || []).length
    const sents = Math.max(1, (p.match(/[。！？!?]+/g) || []).length)
    if (!hasQuote && hLen >= 18 && hLen <= 115 && sents <= 3) {
      curRun += 1
      if (curRun > maxNonDialShortRun) maxNonDialShortRun = curRun
    } else {
      curRun = 0
    }
  }
  const markerMatches = [...s.matchAll(CHRONICLE_MARKER_RE)].map((m) => m[0].trim()).filter(Boolean)
  const triggered = (markerMatches.length >= 2 && maxNonDialShortRun >= 3) || markerMatches.length >= 3
  return {
    triggered,
    markerCount: markerMatches.length,
    maxNonDialShortRun,
    samples: [...new Set(markerMatches)].slice(0, 4),
  }
}

/**
 * 檢查含有引號對白的段落是否帶有 AI 書面說教、翻譯腔、隱性對舉金句、機械遞進、三明治動作或設定科普感。
 */
export function extractOuterDialogueQuotes(text, { includeBrackets = false } = {}) {
  const s = String(text ?? '')
  const out = []
  for (const m of s.matchAll(/「([^「」\n]+)」/g)) out.push(includeBrackets ? m[0] : m[1])
  for (const m of s.matchAll(/“([^“”\n]+)”/g)) out.push(includeBrackets ? m[0] : m[1])
  if (!out.length) {
    for (const m of s.matchAll(/『([^『』\n]+)』/g)) out.push(includeBrackets ? m[0] : m[1])
    for (const m of s.matchAll(/"([^"\n]+)"/g)) out.push(includeBrackets ? m[0] : m[1])
  }
  return out
}

const DIALOGUE_SELF_DISCLAIMER_RE = /(?:(?:還|还)有一件事[。，,]\s*(?:剛剛|刚刚|剛才|刚才|方才)|(?:剛剛|刚刚|剛才|刚才)(?:我|你|妳)?[說说]的那句|(?:(?:[這这那]?也)?(?:不算|算不上|[談谈]不上|[稱称]不上)什?[麼么]?|(?:[別别][想多]太?多|[沒没][別别]的意思))[^，。！？\n]{0,14}[。，,]\s*(?:就)?(?:只是|不[過过]|[頂顶]多|充其量|[順顺隨随]口|[隨随]便)[^，。！？\n]{0,14})/
const DIALOGUE_DEADPAN_REBUTTAL_RE = /(?:(?:[聽听]起[來来]|看起[來来]|[這这]可|一[點点]也|倒)不像[\u4e00-\u9fff]{1,6}(?:[。！!]|$)|你管[這这]叫[\u4e00-\u9fff]{1,6}|[這这]算哪[門门]子[\u4e00-\u9fff]{1,6})/
const DIALOGUE_DEFLECTION_QUIP_RE = /(?:你(?:[現现]在)?(?:[講讲說说][話话]|口[氣气]|[語语][氣气]|[這这]副[樣样]子)|[這这](?:句[話话]|[話话][說说]得|口[氣气]|[語语][氣气]))(?:倒|都|可)?(?:[開开]始|越[來来]越|怎[麼么]|真|倒)?(?:像|跟|有)[\u4e00-\u9fff]{1,6}(?:一[樣样]|那味|[學学]的|[學学][壞坏]|了)|越[來来]越有[\u4e00-\u9fff]{1,6}那味了?/
const BANTER_REBUTTAL_CUE_RE = /(?:不像|哪[裡里]|哪[門门]子|管[這这]叫|也算|也叫|可不[是像]|才不[是像]|倒像|[說说]得倒|算什[麼么]|叫什[麼么])/
const BANTER_RHETORICAL_PREFIX_RE = /(?:[這这]也|[這这]叫|還|还|你[確确]定|哪[裡里])/
const BANTER_ECHO_STOPWORDS = new Set([
  '什麼', '什么', '怎麼', '怎么', '為何', '为何', '為什', '为什', '真的', '確定', '确定',
  '是嗎', '是吗', '對嗎', '对吗', '好嗎', '好吗', '可以', '知道', '明白', '沒有', '没有',
  '不是', '不會', '不会', '不要', '那個', '那个', '這個', '这个', '哪裡', '哪里', '誰啊', '谁啊',
  '只是', '就只', '因為', '因为', '所以', '但是', '不過', '不过', '這樣', '这样', '那樣', '那样',
  '我們', '我们', '你們', '你们', '他們', '他们', '她們', '她们', '自己', '現在', '现在', '剛剛', '刚刚',
  '剛才', '刚才', '已經', '已经', '還是', '还是', '應該', '应该', '一直', '一起', '一下', '一點', '一点',
])

function extractTailEchoTokens(quote) {
  const s = String(quote || '').trim()
  if (!s) return []
  const seeds = []
  for (const m of s.matchAll(/『([^『』\n]{2,8})』|‘([^‘’\n]{2,8})’/g)) {
    seeds.push(m[1] || m[2])
  }
  const tail = s.slice(Math.max(0, s.length - 18))
  seeds.push(tail)
  const out = new Set()
  for (const seed of seeds) {
    for (const chunk of seed.split(/[^\u4e00-\u9fff]+/)) {
      if (chunk.length < 2) continue
      for (let len = 2; len <= 4; len++) {
        for (let i = 0; i <= chunk.length - len; i++) {
          const tok = chunk.slice(i, i + len)
          if (BANTER_ECHO_STOPWORDS.has(tok)) continue
          if (/^[的了在是就也都還又很我你妳他她它]/.test(tok) || /[的了在是嗎呢吧啊哦呀我你妳他她它]$/.test(tok)) continue
          out.add(tok)
        }
      }
    }
  }
  return [...out]
}

export function detectDialogueBanterLoop(text) {
  const lines = String(text ?? '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (!lines.length) return { count: 0, samples: [], triggered: false }

  const dlgLines = lines.map((line) => ({
    raw: line,
    quote: extractOuterDialogueQuotes(line).join(' ').trim(),
  }))
  const samples = []
  const seen = new Set()
  let count = 0
  const addHit = (snip) => {
    const clean = String(snip || '').trim().replace(/\s+/g, ' ').slice(0, 44)
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    count += 1
    if (samples.length < 4) samples.push(clean)
  }
  const normPronoun = (s) => s.replace(/[你妳]/g, '我')
  const stripLeadEllipsis = (s) => s.replace(/^(?:…+|\.{2,}|—+)\s*/, '').trim()

  for (let i = 0; i < dlgLines.length; i++) {
    const cur = dlgLines[i]
    if (!cur.quote) continue
    const next = dlgLines[i + 1]
    const next2 = dlgLines[i + 2]

    // 1. 2-line exact echo-flip (e.g. 「撞我？」 -> 「撞妳。」)
    if (next && next.quote) {
      const q1 = stripLeadEllipsis(cur.quote)
      const q2 = stripLeadEllipsis(next.quote)
      const qm = q1.match(/^([\u4e00-\u9fff]{2,6})[？?]$/)
      const am = q2.match(/^([\u4e00-\u9fff]{2,6})[。！!]$/)
      if (qm && am) {
        const w1 = qm[1]
        const w2 = am[1]
        const isStop = BANTER_ECHO_STOPWORDS.has(w1) || /^(?:真的|確定|确定|是嗎|是吗|對嗎|对吗|好嗎|好吗)/.test(w1)
        if (!isStop && normPronoun(w1) === normPronoun(w2)) {
          addHit(`「${q1}」「${next.quote}」`)
          continue
        }
      }

      // 2. 2-line generalized keyword-echo skeptical/negation rebuttal (no fixed keyword list)
      if (DIALOGUE_DEADPAN_REBUTTAL_RE.test(next.quote)) {
        addHit(`「${next.quote}」`)
      } else if (next.quote.length <= 22) {
        const tailTokens = extractTailEchoTokens(cur.quote)
        const hasRebuttalCue = BANTER_REBUTTAL_CUE_RE.test(next.quote)
        const isRhetoricalQ = next.quote.length <= 12 && /[？?]\s*$/.test(next.quote) && BANTER_RHETORICAL_PREFIX_RE.test(next.quote)
        if (hasRebuttalCue || isRhetoricalQ) {
          if (tailTokens.some((tok) => next.quote.includes(tok))) {
            addHit(`「${next.quote}」`)
          }
        }
      }
    }

    // 3. 3-line echo-question ping-pong (e.g. 「…晚到十分鐘。」 -> 「晚到？」 -> 「……晚到。」)
    if (next && next.quote && next2 && next2.quote) {
      const n1 = stripLeadEllipsis(next.quote)
      const n2 = stripLeadEllipsis(next2.quote)
      if (n1.length <= 14) {
        const eq = n1.match(/^([\u4e00-\u9fff]{2,4})[？?]/)
        if (eq) {
          const kw = eq[1]
          const isStop = BANTER_ECHO_STOPWORDS.has(kw)
          if (!isStop && cur.quote.includes(kw)) {
            const confirms = n2.length <= 18 && n2.includes(kw)
            if (confirms) {
              addHit(`「${n1}」「${next2.quote}」`)
            }
          }
        }
      }
    }

    // 4. Self-disclaimer + adjacent rebuttal/deflection quip cluster
    if (DIALOGUE_SELF_DISCLAIMER_RE.test(cur.quote)) {
      const win = [next?.quote || '', next2?.quote || ''].join('\n')
      if (DIALOGUE_DEADPAN_REBUTTAL_RE.test(win) || DIALOGUE_DEFLECTION_QUIP_RE.test(win)) {
        addHit(cur.quote.slice(0, 26))
      }
    }
  }

  return { count, samples, triggered: count >= 1 }
}

export function analyzeDialogueAiFlavor(text, options = {}) {
  const s = String(text ?? '').trim()
  if (!s) return { hasDialogue: false, quoteHanzi: 0, isSandwich: false, reasons: [], samples: [], hasAiFlavor: false }
  const outerQuotes = extractOuterDialogueQuotes(s)
  if (!outerQuotes.length) {
    return { hasDialogue: false, quoteHanzi: 0, isSandwich: false, reasons: [], samples: [], hasAiFlavor: false }
  }
  const joinedQuotes = outerQuotes.join('\n')
  const quoteHanzi = (joinedQuotes.match(/[\u4e00-\u9fff]/g) || []).length
  const turnSandwichCount = Number(options?.turnSandwichCount || 0)
  const formalSpeakers = Array.isArray(options?.formalSpeakers) ? options.formalSpeakers : []
  const isFormalSpeaker = formalSpeakers.length > 0 && formalSpeakers.some((nm) => nm && nm.length >= 2 && s.includes(nm))
  const sandwiches = findTrueDialogueSandwiches(s)
  const contrastMatch = s.match(DIALOGUE_CONTRAST_TAG_RE)
  // 僅機械反差公式／套話微表情插敘或單輪高密（>=4段）才標記為 dialogue_sandwich，豁免實物動作拆句
  const mechanicalSandwich = sandwiches.find((x) => x.isContrast || x.isStockGesture || turnSandwichCount >= 4)
  const sandwichSample = contrastMatch?.[0] || mechanicalSandwich?.full || ''
  const isSandwich = Boolean(sandwichSample)

  const reasons = []
  const samples = []
  const pushReason = (r, samp) => {
    if (!reasons.includes(r)) reasons.push(r)
    if (samp && samples.length < 4) samples.push(String(samp).trim().slice(0, 38))
  }

  if (sandwichSample) pushReason('dialogue_sandwich', sandwichSample)
  const anti = joinedQuotes.match(DIALOGUE_ANTITHESIS_RE)
  if (anti) pushReason('dialogue_antithesis', anti[0])
  const impContrast = joinedQuotes.match(DIALOGUE_IMPLICIT_CONTRAST_RE)
  if (impContrast) pushReason('dialogue_implicit_contrast', impContrast[0])
  const mechEnum = joinedQuotes.match(MECHANICAL_ENUM_RE)
  if (mechEnum) pushReason('dialogue_mechanical_enum', mechEnum[0])
  const trans = joinedQuotes.match(DIALOGUE_TRANSLATIONESE_RE)
  // humanizer-zh-TW-Pro 語域隔離：高智商理性／軍政／技術正式語域角色豁免對白翻譯腔與名詞化誤報
  if (trans && !isFormalSpeaker) pushReason('dialogue_translationese', trans[0])
  const triple = joinedQuotes.match(/([砍看寫写抓握按推拉說说問问走跑盯壓压抽])[^，。！？\n]{1,16}[，,]\s*\1[^，。！？\n]{1,16}[，,]\s*\1[^，。！？\n]{1,18}[。！？]?/)
  if (triple) pushReason('dialogue_triple', triple[0])
  const infoDump = detectInfoDumpDialogue(s)
  if (infoDump.count > 0 && !isFormalSpeaker) pushReason('dialogue_info_dump', infoDump.samples[0])
  if (!isFormalSpeaker && NOMINALIZATION_RE.test(joinedQuotes)) {
    const nm = joinedQuotes.match(NOMINALIZATION_RE)
    pushReason('dialogue_nominalization', nm?.[0])
  }
  const fidget = s.match(FIDGET_REVERSE_LOOP_RE)
  if (fidget) pushReason('fidget_reverse_loop', fidget[0])

  const dialDa = scanDetachedAndAphorism(joinedQuotes)
  if (dialDa.detachedSamples.length > 0) pushReason('dialogue_detached_echo', dialDa.detachedSamples[0])
  if (dialDa.aphorismSamples.length > 0) pushReason('dialogue_character_aphorism', dialDa.aphorismSamples[0])
  const dialLedger = scanLedgerMetaphors(joinedQuotes)
  if (dialLedger.count > 0) pushReason('dialogue_ledger_metaphor', dialLedger.samples[0])
  const dialVague = scanVagueMystique(joinedQuotes)
  if (dialVague.count > 0) pushReason('dialogue_vague_mystique', dialVague.samples[0])
  const selfDisc = joinedQuotes.match(DIALOGUE_SELF_DISCLAIMER_RE)
  if (selfDisc) pushReason('dialogue_self_disclaimer', selfDisc[0])
  const deadpanReb = joinedQuotes.match(DIALOGUE_DEADPAN_REBUTTAL_RE)
  if (deadpanReb) pushReason('dialogue_deadpan_rebuttal', deadpanReb[0])
  const deflectQuip = joinedQuotes.match(DIALOGUE_DEFLECTION_QUIP_RE)
  if (deflectQuip) pushReason('dialogue_deflection_quip', deflectQuip[0])

  return {
    hasDialogue: true,
    quoteHanzi,
    isSandwich,
    reasons,
    samples,
    hasAiFlavor: reasons.length > 0,
  }
}

export const GENUINE_IMPERFECTION_RE = /(?:不對[，,。]?\s*其實|不对[，,。]?\s*其实|我想想|說不清|说不清|說不準|说不准|沒把握|没把握|不太確定|不太确定|我也不知道|算了[，,]?\s*(?:你當我沒說|你当我没说|就這樣|就这样)|手一抖|語氣一噎|语气一噎|話卡了|话卡了)/

const VAGUE_IMPERFECTION_FALSE_POS_RE = /(?:那種|這種|某種|一種|那种|这种|某种|一种)說不清|(?:那種|這種|某種|一種|那种|这种|某种|一种)说不清|說不清的(?:東西|情緒|感覺|滋味|意味|氛圍)|说不清的(?:东西|情绪|感觉|滋味|意味|氛围)/g

export function hasGenuineImperfection(text) {
  const cleaned = String(text ?? '').replace(VAGUE_IMPERFECTION_FALSE_POS_RE, '')
  return GENUINE_IMPERFECTION_RE.test(cleaned)
}

export function isDialogueProtectedParagraph(text, mode = 'smart') {
  if (mode === 'off' || mode === false) return false
  const s = String(text ?? '').trim()
  if (!s) return false
  const pureDialogue = /^(?:「[^「」\n]{1,220}」|“[^“”\n]{1,220}”|『[^『』\n]{1,220}』|"[^"\n]{1,220}")$/.test(s)
  const quoteBody = extractOuterDialogueQuotes(s, { includeBrackets: true }).join('')
  const dialogueDominated = pureDialogue || (quoteBody.length >= s.length * 0.72)
  if (!dialogueDominated) return false

  if (mode === 'strict') return true

  // smart 模式（預設）：僅保護自然口癖與簡短對白（<=60 漢字且不含 AI 腔），長段／翻譯腔／真三明治／設定科普一律放行給 Tier 2
  const flavor = analyzeDialogueAiFlavor(s)
  if (flavor.hasAiFlavor || flavor.quoteHanzi > 60) return false
  if (hasGenuineImperfection(s)) return true
  return true
}

// ── 5. Tier 2 防幻覺與數字保真守門員（純本地） ──

const CN_DIGITS = Object.freeze({
  零: 0, 〇: 0, 一: 1, 壹: 1, 二: 2, 兩: 2, 两: 2, 貳: 2, 三: 3, 參: 3,
  四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
})

function parseCnSection(sec) {
  let total = 0
  let num = 0
  for (const ch of sec) {
    if (ch in CN_DIGITS) {
      num = CN_DIGITS[ch]
    } else if (ch === '十' || ch === '拾') {
      total += (num || 1) * 10
      num = 0
    } else if (ch === '百' || ch === '佰') {
      total += (num || 1) * 100
      num = 0
    } else if (ch === '千' || ch === '仟') {
      total += (num || 1) * 1000
      num = 0
    }
  }
  return total + num
}

function parseCnNumber(s) {
  if (s in CN_DIGITS) return CN_DIGITS[s]
  if (s.includes('億') || s.includes('亿')) {
    const sep = s.includes('億') ? '億' : '亿'
    const [hi, lo] = s.split(sep, 2)
    return parseCnNumber(hi || '一') * 100000000 + (lo ? parseCnNumber(lo) : 0)
  }
  if (s.includes('萬') || s.includes('万')) {
    const sep = s.includes('萬') ? '萬' : '万'
    const [hi, lo] = s.split(sep, 2)
    return parseCnSection(hi || '一') * 10000 + (lo ? parseCnSection(lo) : 0)
  }
  return parseCnSection(s)
}

const UNIT_OBJ_S2T = Object.freeze({
  两: '兩', 个: '個', 条: '條', 张: '張', 颗: '顆', 只: '隻',
  辆: '輛', 层: '層', 间: '間', 药: '藥', 银: '銀', 书: '書',
  钱: '錢', 剑: '劍', 枪: '槍', 门: '門', 双: '雙', 对: '對',
  组: '組', 页: '頁', 轮: '輪', 盘: '盤', 块: '塊', 壶: '壺',
  头: '頭', 周: '週', 岁: '歲', 阵: '陣', 声: '聲', 丝: '絲',
})

const NON_QUANTITY_CN_RE = /^(?:一起|一定|一般|一直|一時|一时|一切|一樣|一样|一會|一会|一旁|一邊|一边|一絲|一丝|一抹|一陣|一阵|一聲|一声|萬一|万一|十分|百般|萬分|万分|千方百計|千方百计|三言兩語|三言两语|七上八下|七嘴八舌|四面八方|五花八門|五花八门|十有八九|十全十美|九牛一毛|三心二意|六神無主|六神无主|千言萬語|千言万语|萬無一失|万无一失)$/
const CN_YEAR_RE = /^(?:一九|二〇|二零|兩千零|两千零)[零〇一二三四五六七八九]{2}$/
const TWO_CHAR_UNIT_RE = /^(?:小時|小时|分鐘|分钟|公里|公分|厘米|毫米|公尺|公升|公斤|公克|毫升)/
const ONE_CHAR_UNIT_RE = /^[箱盒瓶杯碗盤盘斤兩两克元塊块文枚把本張张條条個个名位人步里丈尺米層层間间輛辆艘架座棵朵支根顆颗粒滴袋包桶壺壶罐匹頭头隻只雙双對对套副組组件份封頁页章回輪轮次倍成折天日週周年月時时秒]/
const OBJ_STOP_CHAR_RE = /[、，。！？；：「」『』（）()\s\d一二兩两三四五六七八九十百千萬万億亿零〇和與与及跟或但卻却夠够還还只已都也又再將将把在從从向對对給给被讓让為为是就]/

function normalizeUnitObj(str) {
  let out = ''
  for (const ch of String(str ?? '')) {
    out += UNIT_OBJ_S2T[ch] || ch
  }
  return out
}

function parseTrailingUnitAndObj(source, endIndex) {
  const after = source.slice(endIndex).replace(/^[ \t]+/, '')
  let unit = ''
  let rest = after
  const two = TWO_CHAR_UNIT_RE.exec(after)
  if (two) {
    unit = two[0]
    rest = after.slice(unit.length)
  } else {
    const one = ONE_CHAR_UNIT_RE.exec(after)
    if (one) {
      unit = one[0]
      rest = after.slice(1)
    }
  }
  if (unit) rest = rest.replace(/^(?:的|之)/, '')
  let obj = ''
  if (unit) {
    for (let i = 0; i < rest.length && obj.length < 2; i++) {
      const ch = rest[i]
      if (!/[\u4e00-\u9fff]/.test(ch) || OBJ_STOP_CHAR_RE.test(ch)) break
      obj += ch
    }
  }
  return {
    unit: normalizeUnitObj(unit),
    obj: normalizeUnitObj(obj),
  }
}

export function extractQuantityMentions(text) {
  const s = String(text ?? '')
  const mentions = []
  const arabicEnds = new Set()
  for (const m of s.matchAll(/\d+(?:\.\d+)?/g)) {
    const valNum = Number(m[0])
    if (Number.isInteger(valNum) && valNum >= 1900 && valNum <= 2100) continue
    const end = m.index + m[0].length
    arabicEnds.add(end)
    const beforeChar = m.index > 0 ? s[m.index - 1] : ''
    const afterChar = end < s.length ? s[end] : ''
    const isBracketedMarker = beforeChar === '[' && afterChar === ']'
    const { unit, obj } = parseTrailingUnitAndObj(s, end)
    mentions.push({
      value: String(valNum),
      unit,
      obj,
      isArabic: true,
      isBracketedMarker,
    })
  }
  for (const m of s.matchAll(/[一二兩两三四五六七八九十百千萬万億亿零〇]{1,12}/g)) {
    let tok = m[0]
    if (NON_QUANTITY_CN_RE.test(tok) || CN_YEAR_RE.test(tok)) continue
    // 「兩／两」緊接在阿拉伯數字後為重量單位（如「2兩銀子」），不可重複算作數值 2
    if (/^[兩两]$/.test(tok)) {
      const pre = s.slice(0, m.index).replace(/[ \t]+$/, '')
      if (arabicEnds.has(pre.length)) continue
    }
    let end = m.index + tok.length
    // 中文數詞後接「兩／两」（如「二兩銀子」），將尾字拆作量詞「兩」
    if (tok.length >= 2 && /[兩两]$/.test(tok)) {
      tok = tok.slice(0, -1)
      end -= 1
    }
    const val = parseCnNumber(tok)
    if (val > 0 && !(val >= 1900 && val <= 2100)) {
      const { unit, obj } = parseTrailingUnitAndObj(s, end)
      mentions.push({
        value: String(val),
        unit,
        obj,
        isArabic: false,
        isBracketedMarker: false,
      })
    }
  }
  return mentions
}

export function extractNormalizedNumbers(text) {
  const s = String(text ?? '')
  const set = new Set()
  for (const m of s.matchAll(/\d+(?:\.\d+)?/g)) {
    const val = Number(m[0])
    // 豁免獨立 4 位數常見西元年份（1900–2100），避免年份格式調整誤攔（來自 plainspoken validator）
    if (Number.isInteger(val) && val >= 1900 && val <= 2100) continue
    set.add(m[0])
  }
  for (const m of s.matchAll(/[一二兩两三四五六七八九十百千萬万億亿零〇]{1,12}/g)) {
    const tok = m[0]
    // 排除常見非數量詞組如「一起」「一定」「一般」「一直」「一時」「萬一」與四位數年份讀法（「二零二五」）
    if (/^(?:一起|一定|一般|一直|一時|一时|一切|一樣|一样|一會|一会|一旁|一邊|一边|一絲|一丝|一抹|一陣|一阵|一聲|一声|萬一|万一)$/.test(tok)) {
      continue
    }
    if (/^(?:一九|二〇|二零|兩千零|两千零)[零〇一二三四五六七八九]{2}$/.test(tok)) {
      continue
    }
    const val = parseCnNumber(tok)
    if (val > 0 && !(val >= 1900 && val <= 2100)) set.add(String(val))
  }
  return set
}

const WEAK_COMMITMENT_RE = /(?:可能|也許|也许|似乎|大概|說不定|说不定|試圖|试图|或許|或许)/
const STRONG_COMMITMENT_RE = /(?:必然|必定|絕對|绝对|肯定會|一定会|100%|百分百)/

export function calcContentOverlap(a, b) {
  const mkBigrams = (s) => {
    const set = new Set()
    const runs = String(s ?? '').match(/[\u4e00-\u9fff]{2,}/g) || []
    for (const run of runs) {
      for (let i = 0; i < run.length - 1; i++) set.add(run.slice(i, i + 2))
    }
    return set
  }
  const sa = mkBigrams(a)
  if (!sa.size) return 1
  const sb = mkBigrams(b)
  let inter = 0
  for (const w of sa) if (sb.has(w)) inter += 1
  return Number((inter / sa.size).toFixed(3))
}

export const CONFUSABLE_CHARS = Object.freeze(['恨', '戍', '戌', '柝', '祗', '祇', '菅', '圮'])

export function calcBigramJaccard(a, b) {
  const mk = (s) => {
    const t = String(s ?? '').replace(/\s+/g, '')
    const set = new Set()
    for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2))
    return set
  }
  const sa = mk(a)
  const sb = mk(b)
  if (!sa.size && !sb.size) return 1
  let inter = 0
  for (const x of sa) if (sb.has(x)) inter += 1
  return Number((inter / (sa.size + sb.size - inter)).toFixed(3))
}

const TIER2_THINK_TAG_RE = /<\/?(?:think|thought|reasoning|analysis)\b[^>]*>/i
const TIER2_COMMENTARY_NOTE_RE = /(?:^|\n)\s*[（(【\[][^）)】\]\n]{2,120}(?:命中成立|其餘保留|其余保留|其餘不變|其余不变|保留原文|已順|已顺|去掉了[^）)】\]\n]{1,18}(?:對仗|对仗|AI腔|套話|套话|冗詞|冗词|腔調|腔调)|修改說明|修改说明|校對說明|校对说明|改動說明|改动说明|無需修改|无需修改)[^）)】\]\n]{0,40}[）)】\]]/
const TIER2_REWRITE_MARKER_RE = /(?:——|—|\n|^)\s*(?:改後|改后|改寫後|改写后|修改後|修改后|潤飾後|润饰后|校對後|校对后|修正後|修正后|原句|修改前|改前)\s*[：:]/
const TIER2_EXPLAIN_HEADER_RE = /(?:^|\n)\s*(?:修改說明|修改说明|校對說明|校对说明|改寫說明|改写说明|潤飾說明|润饰说明|調整說明|调整说明|思考過程|思考过程|分析如下|校對思路|校对思路)\s*[：:]/

export function detectTier2MetaLeak(original, rewritten) {
  const orig = String(original ?? '').trim()
  const next = String(rewritten ?? '').trim()
  if (!next) return false
  if (TIER2_THINK_TAG_RE.test(next) && !TIER2_THINK_TAG_RE.test(orig)) return true
  if (TIER2_COMMENTARY_NOTE_RE.test(next) && !TIER2_COMMENTARY_NOTE_RE.test(orig)) return true
  if (TIER2_REWRITE_MARKER_RE.test(next) && !TIER2_REWRITE_MARKER_RE.test(orig)) return true
  if (TIER2_EXPLAIN_HEADER_RE.test(next) && !TIER2_EXPLAIN_HEADER_RE.test(orig)) return true
  // 單行原段被 Tier 2 多拆出帶評語／冒號導語的首行或尾行
  if (!orig.includes('\n') && next.includes('\n')) {
    const lines = next.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length >= 2) {
      const first = lines[0]
      const last = lines[lines.length - 1]
      const looksLikeMetaLine = (line) =>
        /^[（(【\[].*(?:保留|修改|改寫|改写|改後|改后|校對|校对|說明|说明|思考|分析|去掉|刪去|删去|命中|對仗|对仗|AI腔).*[）)】\]]/.test(line)
        || /(?:改後|改后|改寫後|改写后|修改後|修改后|潤飾後|润饰后|校對後|校对后|修改說明|修改说明|思考過程|思考过程)[：:]\s*$/.test(line)
      if (looksLikeMetaLine(first) || looksLikeMetaLine(last)) return true
    }
  }
  return false
}

// ── 5b. 事實極性翻轉與說話人歸屬鎖（借鑒 Perspectra 事實/對白邊界） ──

const EPISTEMIC_NEGATION_RE = /(?:並不|并不|並未|并未|未曾|不曾|沒有|没有|還沒|还没|不知道|不知情|不確定|不确定|否認|否认|拒絕|拒绝|從未|从未|根本沒|根本没|絕不|绝不|決不|决不|沒見過|没见过|沒聽過|没听过|沒拿到|没拿到)/g
const NEGATION_ANY_RE = /[不沒没未無无非別别勿莫否拒]/
const PAIRED_REVERSAL_STRIP_RE = /(?:不是|並非|并非)[^，,。！？\n]{1,18}[，,]\s*(?:而是|是)/g

/**
 * 檢查 Tier 2 改寫是否把原文中的明確否定或「不確定／不知情」翻轉成肯定事實（例如「並不確定他來了」被改成「確定他來了」）。
 * 先剝離「不是A，而是B」合法對舉改寫，並允許改寫版用「沒／未／不／無」等簡潔否定字詞重述（如「並未開口」→「沒說話」），避免誤殺正常精簡。
 */
export function detectNegationPolarityFlip(original, rewritten) {
  const stripMarkup = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ')
  const origClean = stripMarkup(original).replace(PAIRED_REVERSAL_STRIP_RE, ' ')
  const nextClean = stripMarkup(rewritten).replace(PAIRED_REVERSAL_STRIP_RE, ' ')
  const origMatches = origClean.match(EPISTEMIC_NEGATION_RE) || []
  if (origMatches.length >= 1 && !NEGATION_ANY_RE.test(nextClean)) {
    return {
      flipped: true,
      origNegCount: origMatches.length,
      nextNegCount: 0,
      tokens: origMatches.slice(0, 3),
    }
  }
  return { flipped: false, origNegCount: origMatches.length, nextNegCount: NEGATION_ANY_RE.test(nextClean) ? 1 : 0, tokens: [] }
}

/**
 * 檢查含引號對白的段落經 Tier 2 改寫後，是否發生說話人名被刪光或張冠李戴成另一位已登記角色。
 */
export function detectSpeakerAttributionDrift(original, rewritten, protectedSpeakers = []) {
  const orig = String(original ?? '').replace(/<[^>]+>/g, ' ')
  const next = String(rewritten ?? '').replace(/<[^>]+>/g, ' ')
  if (!/[「『“"]/.test(orig) || !Array.isArray(protectedSpeakers) || !protectedSpeakers.length) {
    return { drifted: false, reason: '' }
  }
  const speakers = [...new Set(protectedSpeakers.map((s) => String(s || '').trim()).filter((s) => s.length >= 2))]
  if (!speakers.length) return { drifted: false, reason: '' }

  const findSpokenNames = (txt) => {
    const found = new Set()
    const lines = txt.split('\n')
    for (const nm of speakers) {
      if (!txt.includes(nm)) continue
      const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const verbRe = new RegExp(`${esc}[^\\n。！？「『“"]{0,10}(?:說|说|道|問|问|答|喊|笑|嘆|叹|回|低聲|低声|開口|开口|嘟囔|冷聲|冷声|輕聲|轻声)|[」』”"]\\s*${esc}(?:說|说|道|問|问)`)
      const colonRe = new RegExp(`^${esc}[：:]`)
      if (verbRe.test(txt) || lines.some((l) => colonRe.test(l.trim()))) {
        found.add(nm)
      }
    }
    return found
  }

  const origSpoken = findSpokenNames(orig)
  if (!origSpoken.size) return { drifted: false, reason: '' }
  const nextSpoken = findSpokenNames(next)
  if (!nextSpoken.size) {
    return { drifted: true, reason: 'speaker-attribution-dropped' }
  }
  for (const nm of nextSpoken) {
    if (!orig.includes(nm)) {
      return { drifted: true, reason: `speaker-attribution-swapped:${nm}` }
    }
  }
  return { drifted: false, reason: '' }
}

const DRAMATIC_CLOSER_RE = /(?:僅此而已|仅此而已|僅此罷了|仅此罢了|就[這这][麼么][簡简][單单]|如此而已|[這这]大概就是|[這这]或[許许]就是|[沒没][別别]的意思)[。！？!?…]*$/

function hasAphorismOrDramaticCloser(txt) {
  const narr = stripDialogueSpans(String(txt ?? ''))
  const lastClause = narr.split(/[。！？!?…\n]+/).map((x) => x.trim()).filter(Boolean).pop() || ''
  return Boolean(
    lastClause
    && lastClause.length <= 42
    && (APHORISM_END_RE.test(lastClause) || (lastClause.length <= 28 && DRAMATIC_CLOSER_RE.test(lastClause)))
  )
}

export function detectIntroducedP0Tell(original, rewritten) {
  const orig = String(original ?? '').trim()
  const next = String(rewritten ?? '').trim()
  if (!orig || !next || orig === next) return { introduced: false, kinds: [] }
  const kinds = []
  if (scanLedgerMetaphors(orig).count === 0 && scanLedgerMetaphors(next).count > 0) {
    kinds.push('ledger_metaphor')
  }
  if (scanDetachedAndAphorism(orig).total === 0 && scanDetachedAndAphorism(next).total > 0) {
    kinds.push('detached_aphorism')
  }
  if (scanStrawmanSelfDefense(orig).count === 0 && scanStrawmanSelfDefense(next).count > 0) {
    kinds.push('strawman_self_defense')
  }
  if (!detectDialogueBanterLoop(orig).triggered && detectDialogueBanterLoop(next).triggered) {
    kinds.push('dialogue_banter_loop')
  }
  if (!hasAphorismOrDramaticCloser(orig) && hasAphorismOrDramaticCloser(next)) {
    kinds.push('aphorism_closer')
  }
  return { introduced: kinds.length > 0, kinds }
}

export function validateTier2Rewrite(original, rewritten, guardLevel = 'strict', extraContext = {}) {
  const orig = String(original ?? '').trim()
  const next = String(rewritten ?? '').trim()
  if (!next) return { ok: false, reason: 'empty' }
  if (isModelRefusalText(next, orig)) {
    return { ok: false, reason: 'model-refusal' }
  }
  if (detectTier2MetaLeak(orig, next)) {
    return { ok: false, reason: 'tier2-meta-leak' }
  }

  const beforeHanzi = (orig.match(/[\u4e00-\u9fff]/g) || []).length
  const afterHanzi = (next.match(/[\u4e00-\u9fff]/g) || []).length
  if (beforeHanzi >= 20 && afterHanzi < beforeHanzi * 0.5) {
    return { ok: false, reason: 'truncated' }
  }
  if (beforeHanzi >= 20 && afterHanzi > beforeHanzi * 1.6) {
    return { ok: false, reason: 'expanded' }
  }

  if (guardLevel === 'off') return { ok: true, reason: '' }

  // 數字保真：改寫後不應憑空冒出原文完全沒有的新數值（> 1 的具體數量）
  const origNums = extractNormalizedNumbers(orig)
  const nextNums = extractNormalizedNumbers(next)
  for (const n of nextNums) {
    if (n !== '1' && !origNums.has(n)) {
      return { ok: false, reason: `hallucinated-number:${n}` }
    }
  }
  if (guardLevel === 'strict') {
    const origMentions = extractQuantityMentions(orig)
    const nextMentions = extractQuantityMentions(next)
    const origCounts = new Map()
    const nextCounts = new Map()
    for (const m of origMentions) origCounts.set(m.value, (origCounts.get(m.value) || 0) + 1)
    for (const m of nextMentions) nextCounts.set(m.value, (nextCounts.get(m.value) || 0) + 1)

    // 1. 次數上限：禁止新增／翻倍具體數值，以及新增阿拉伯數字 1
    for (const [val, cnt] of nextCounts.entries()) {
      if (val !== '1' && cnt > (origCounts.get(val) || 0)) {
        return { ok: false, reason: `hallucinated-number:${val}` }
      }
    }
    const nextArabicOneCount = nextMentions.filter((m) => m.isArabic && m.value === '1' && !m.isBracketedMarker).length
    const origTotalOneCount = origCounts.get('1') || 0
    if (nextArabicOneCount > origTotalOneCount) {
      return { ok: false, reason: 'hallucinated-number:1' }
    }

    // 2. 禁止刪除具體數值（> 1）
    for (const [val, cnt] of origCounts.entries()) {
      if (val !== '1' && (nextCounts.get(val) || 0) < cnt) {
        return { ok: false, reason: `dropped-number:${val}` }
      }
    }

    // 3. 禁止數量與物件／量詞互換（允許正常語序調整，如「8箱水和3箱藥」）
    const objMatches = (a, b) => Boolean(a && b && (a === b || a[0] === b[0]))
    for (const origM of origMentions) {
      if (!origM.obj) continue
      const hasSameBinding = nextMentions.some(
        (nm) => nm.value === origM.value && objMatches(origM.obj, nm.obj)
      )
      const hasSwappedBinding = nextMentions.some(
        (nm) => nm.value !== origM.value && objMatches(origM.obj, nm.obj)
      )
      if (!hasSameBinding && hasSwappedBinding) {
        return { ok: false, reason: `swapped-number:${origM.obj}` }
      }
    }
    if (origCounts.size >= 2) {
      const unitToOrigVals = new Map()
      for (const om of origMentions) {
        if (!om.unit || om.obj) continue
        if (!unitToOrigVals.has(om.unit)) unitToOrigVals.set(om.unit, new Set())
        unitToOrigVals.get(om.unit).add(om.value)
      }
      for (const [unit, vals] of unitToOrigVals.entries()) {
        if (vals.size !== 1) continue
        const [origVal] = vals
        const nextValsForUnit = nextMentions.filter((nm) => nm.unit === unit && !nm.obj).map((nm) => nm.value)
        if (nextValsForUnit.length > 0 && !nextValsForUnit.includes(origVal)) {
          return { ok: false, reason: `swapped-number:${unit}` }
        }
      }
    }
  }

  // 承諾強度保真：原文帶不確定口氣而無強肯定詞時，禁止改寫成武斷的「必然/絕對」
  if (WEAK_COMMITMENT_RE.test(orig) && !STRONG_COMMITMENT_RE.test(orig) && !WEAK_COMMITMENT_RE.test(next) && STRONG_COMMITMENT_RE.test(next)) {
    return { ok: false, reason: 'commitment-drift' }
  }

  // 事實極性與未定口氣保真：防止精簡語病時把明確否定／不確定翻轉成肯定事實
  const polarityCheck = detectNegationPolarityFlip(orig, next)
  if (polarityCheck.flipped) {
    return { ok: false, reason: 'negation-polarity-flip' }
  }

  // 多角色對白說話人歸屬鎖：防止對白改寫時錯換說話人或刪光說話人名
  if (Array.isArray(extraContext?.protectedSpeakers) && extraContext.protectedSpeakers.length > 0) {
    const speakerDrift = detectSpeakerAttributionDrift(orig, next, extraContext.protectedSpeakers)
    if (speakerDrift.drifted) {
      return { ok: false, reason: speakerDrift.reason }
    }
  }

  // 高危易混字黑名單（防止 Tier 2 改出原文沒有的形近錯字，如 戍/戌、祗/祇、恨/狠）
  for (const ch of CONFUSABLE_CHARS) {
    if (next.includes(ch) && !orig.includes(ch)) {
      return { ok: false, reason: `confusable-char:${ch}` }
    }
  }

  // 英文專名保真：防止 Tier 2 順手將角色英文名／白名單英文詞音譯或翻譯為中文
  const missingEnglish = findDroppedEnglishTerms(orig, next, {
    englishPolicy: extraContext?.englishPolicy || 'preserve_proper',
    protectedEnglish: Array.isArray(extraContext?.protectedEnglish) ? extraContext.protectedEnglish : [],
  })
  if (missingEnglish.length > 0) {
    return { ok: false, reason: `dropped-english-name:${missingEnglish[0]}` }
  }

  // 白名單短語保留核對：原文命中的白名單短語在改寫後須保持數量與順序完全一致
  if (Array.isArray(extraContext?.whitelist) && extraContext.whitelist.length > 0) {
    const origWlSpans = maskWhitelistSpans(orig, extraContext.whitelist).maskedSpans
      .sort((a, b) => a.start - b.start)
    if (origWlSpans.length > 0) {
      const origSeq = origWlSpans.map((sp) => sp.literal)
      const origLitSet = new Set(origSeq)
      const nextSeq = maskWhitelistSpans(next, extraContext.whitelist).maskedSpans
        .sort((a, b) => a.start - b.start)
        .map((sp) => sp.literal)
        .filter((lit) => origLitSet.has(lit))
      if (nextSeq.length !== origSeq.length || origSeq.some((lit, idx) => nextSeq[idx] !== lit)) {
        return { ok: false, reason: 'whitelist-phrase-altered' }
      }
    }
  }

  // 不可變物理外觀／設定特徵鎖（天命借鑑：攔截髮色／瞳色互斥改寫漂移）
  if (guardLevel === 'strict' || extraContext?.immutableTraits) {
    const traitCheck = detectImmutableTraitDrift(orig, next, extraContext?.immutableTraits || null)
    if (traitCheck.drifted) {
      return { ok: false, reason: traitCheck.reason, evidence: traitCheck.evidence }
    }
  }

  if (guardLevel === 'strict') {
    const beforeTells = scanWebNovelAiTells(orig, 'balanced')
    const afterTells = scanWebNovelAiTells(next, 'balanced')
    const beforeAi = beforeTells.t1Count + beforeTells.softCount
    const afterAi = afterTells.t1Count + afterTells.softCount
    if (afterAi > beforeAi + 1) {
      return { ok: false, reason: 'introduced-ai-tells' }
    }
    const introP0 = detectIntroducedP0Tell(orig, next)
    if (introP0.introduced) {
      return { ok: false, reason: `introduced-p0-tell:${introP0.kinds[0]}` }
    }
    // 段落級 Jaccard bigram 相似度下限：防止整段離題幻覺重寫（局部潤飾應維持 >= 0.18）
    if (beforeHanzi >= 30 && next !== orig) {
      const sim = calcBigramJaccard(orig, next)
      if (sim < 0.18) {
        return { ok: false, reason: `low-similarity:${sim}` }
      }
    }
    // 防電報體碎片化退化：原文平均句長 >= 14 字時，禁止被切成滿篇 <= 8 字的碎短句
    const splitLens = (txt) => txt
      .split(/[。！？!?…\n]+/)
      .map((s) => (s.match(/[\u4e00-\u9fff]/g) || []).length)
      .filter((n) => n >= 2)
    const origLens = splitLens(orig)
    const nextLens = splitLens(next)
    if (origLens.length >= 2 && nextLens.length >= 3) {
      const origAvg = origLens.reduce((a, b) => a + b, 0) / origLens.length
      const nextAvg = nextLens.reduce((a, b) => a + b, 0) / nextLens.length
      const origShortRatio = origLens.filter((n) => n <= 8).length / origLens.length
      const nextShortRatio = nextLens.filter((n) => n <= 8).length / nextLens.length
      if (origAvg >= 14 && nextAvg <= origAvg * 0.5 && (nextShortRatio - origShortRatio) >= 0.45) {
        return { ok: false, reason: 'telegraph-regression' }
      }
    }
  }

  return { ok: true, reason: '' }
}

// ── 6. 精準病灶定位反饋（Targeted Span Feedback） ──

function stripDialogueSpans(text) {
  return String(text ?? '').replace(/[「『“"][^「」『』“”"\n]{1,300}[」』”"]/g, ' ')
}

/**
 * 從單一段落中精準抽出實際踩中的問題片段（供 Tier 2 局部定位改寫，不傷及無辜句子）。
 * 當 protectDialogue=true 時，引號內的對白不納入定位掃描。
 */
export function locateParagraphIssues(text, findings = [], options = {}) {
  const { protectDialogue = 'smart', lexiconLevel = 'balanced', formalSpeakers = [], disabledRules = [], contextText = '' } = options
  const mode = protectDialogue === false ? 'off' : (protectDialogue === true ? 'smart' : (protectDialogue || 'smart'))
  const fullText = String(text ?? '')
  const src = mode === 'off' ? fullText : stripDialogueSpans(fullText)
  const spans = []
  const seen = new Set()
  const add = (label) => {
    const clean = String(label || '').trim()
    if (!clean || seen.has(clean)) return
    seen.add(clean)
    spans.push(clean)
  }

  if (mode !== 'strict') {
    const flavor = analyzeDialogueAiFlavor(fullText, { formalSpeakers })
    for (const samp of flavor.samples) {
      add(`[對白AI腔] ${samp}`)
    }
  }

  // v1.40：高優先級病灶（帳本算帳腔／高冷謎語對偶／空指代／史官流水帳）跨對白與旁白全量精準定位
  if (mode !== 'strict') {
    const ledgerLoc = scanLedgerMetaphors(fullText)
    for (const sp of ledgerLoc.samples.slice(0, 2)) {
      add(`[帳本算帳腔] ${sp}`)
    }
    const daLoc = scanDetachedAndAphorism(fullText)
    for (const sp of daLoc.detachedSamples.slice(0, 2)) {
      add(`[高冷謎語腔] ${sp}`)
    }
    for (const sp of daLoc.aphorismSamples.slice(0, 2)) {
      add(`[高冷謎語腔] ${sp}`)
    }
    const vagueLoc = scanVagueMystique(fullText)
    for (const sp of vagueLoc.samples.slice(0, 2)) {
      add(`[空指代／空誇] ${sp}`)
    }
    const strawLoc = scanStrawmanSelfDefense(fullText)
    for (const sp of strawLoc.samples.slice(0, 2)) {
      add(`[虛空立靶／預先辯解] ${sp}`)
    }
    if (findings.includes('chronicle_summary')) {
      for (const m of fullText.matchAll(CHRONICLE_MARKER_RE)) {
        add(`[史官流水帳] ${m[0].trim()}`)
        if (spans.length >= 6) return spans.slice(0, 6)
      }
    }
  }

  // 精確次數跨全段（含對白裡的「見過／去過數回」）
  const seenCountFull = fullText.match(/(?:見|见|看|聽|听|遇|去|來|来|問|问|提|說|说)[過过][\u4e00-\u9fff]{0,2}[一二兩两三四五六七八九十幾几半\d]+\s*[回遍次趟]/g)
  if (seenCountFull) {
    for (const ec of seenCountFull.slice(0, 2)) add(ec)
  }

  if (!src.trim()) return spans.slice(0, 6)

  // 1. 一級網文模板詞
  for (const w of WEBNOVEL_T1_TEMPLATES) {
    if (src.includes(w)) add(w)
    if (spans.length >= 6) return spans
  }

  // 2. 弱化／對沖副詞（段落內出現 >= 2 次才定位，避免 strict 檔位下單一常見詞如「輕輕／幾乎」誤送雲端）
  const softHits = SOFT_HEDGE_WORDS.filter((w) => src.includes(w))
  if (softHits.length >= 2) {
    for (const w of softHits.slice(0, 3)) add(w)
  }

  // 3. 名詞化冗餘殼
  for (const m of src.matchAll(NOMINALIZATION_RE)) {
    add(m[0])
    if (spans.length >= 6) return spans
  }

  // 4. 對舉「不是…而是/是…」
  if (findings.includes('paired_reversal') || findings.includes('omitted_antithesis')) {
    const m = src.match(/(?:不是|並非|并非)[^，。！？\n]{2,20}[，,]?\s*(?:而是|是)[^，。！？\n]{2,20}/)
    if (m) add(m[0])
  }

  // 5. 頂真拆解或一X一X疊詞堆疊
  const echo = src.match(/([\u4e00-\u9fff]{1,2})[了過着著]?[，,]\s*\1[\u4e00-\u9fff]{1,6}/)
  if (echo) add(echo[0])

  const redup = src.match(/(?:一[\u4e00-\u9fff]一[\u4e00-\u9fff][^，。！？\n]{0,12}){2,}/)
  if (redup) add(redup[0])

  // 6. 無意義複位動作或精確次數／距離量測癖
  const fidgetNarr = src.match(FIDGET_REVERSE_LOOP_RE)
  if (fidgetNarr) add(fidgetNarr[0])
  const exactCnt = src.match(/[動动搬撥拨走看敲摸揉吹嘆叹笑推拉退進进]{1,2}了\s*[一二兩两三四五六七八九十半\d]+\s*[回遍次下尺寸步]/g)
  if (exactCnt) {
    for (const ec of exactCnt.slice(0, 2)) add(ec)
  }

  // 7. 言說動詞賓語頂替語病（如「把大黑鐵鍋喊了半條街」）
  for (const frag of findSpeechObjDefects(src)) {
    add(`[語病定位] ${frag}`)
  }

  // 8. 敘事句法翻譯腔／膨脹動詞殼／同構前綴（非對白區）
  const synDiag = scanSyntaxAndTranslationese(src, { disabledRules })
  for (const sp of synDiag.samples.slice(0, 2)) {
    add(`[句法譯製腔] ${sp}`)
  }

  // 8b. 中文 Humanizer 生態與 DSH polish.md 專屬中文病灶定位
  const chHum = scanChineseHumanizerTells(fullText, { disabledRules, contextText })
  for (const sp of chHum.samples.slice(0, 2)) {
    add(`[中文去痕] ${sp}`)
  }

  // 9. 結尾升華說教殼
  const lastClause = src.split(/[。！？!?]+/).map((x) => x.trim()).filter(Boolean).pop() || ''
  if (lastClause && APHORISM_END_RE.test(lastClause) && lastClause.length <= 42) {
    add(lastClause)
  }

  return spans.slice(0, 6)
}

// ── 7. 動態正／反面極簡對照範例（Contrastive Exemplars） ──

const EXEMPLAR_BANK_TRAD = Object.freeze({
  action_inflation: '反例：「他點了點頭，點頭的幅度極小。」 → 改為：「他極輕地點了下頭。」',
  action_chain: '反例：「他走到桌前，伸出手，拿起茶杯喝了一口。」 → 改為：「他走到桌前抄起茶杯喝了一口。」',
  paired_reversal: '反例：「那不是恐懼，而是一種說不清的疲憊。」 → 改為：「他沒覺得怕，只是渾身發沉。」',
  omitted_antithesis: '反例：「她想要的不是安慰，而是真相。」 → 改為：「她只想聽實話。」',
  dialogue_ai_tone: '反例：「我不畫格子了。我畫人。」「學的是死招，打的是人。」＋「摘下來，又套回去」 → 改為大白話：「別光背點了，看人。」並砍掉無意義的複位與插話微動作。',
  speech_obj_defect: '反例：「把自己家那口鐵鍋喊了半條街。」 → 改為：「他要賣那口鐵鍋的事，跑著喊了半條街。」（補全言說內容）',
  syntax_translationese: '反例：「當他推開門時，對於此時的他而言，以一種緩慢的方式走了進去。」 → 改為：「他推開門，慢吞吞走了進去。」',
  padding_verb_chain: '反例：「兩人針對這件事進行了深入的討論，最終做出了決定。」 → 改為：「兩人商量半晌，終於拍了板。」',
  isomorphic_rhythm: '反例：「他看了一眼窗外。他端起桌上的茶杯。他垂下眼沒有說話。」 → 改為長短錯落且變換開頭：「瞥了眼窗外，他端起涼透的茶卻沒喝。」',
  list_prefix_run: '反例：連續三句都以「她看著… / 她聽著… / 她想著…」起頭 → 合併或換用景物／動作開頭打破列表感。',
  exact_count: '反例：「看了三遍，把椅子往後推了半尺。」 → 改為：「盯著回放看了幾眼，拉開椅子。」（減少精確次數與尺度量詞堆砌）',
  reduplication_cluster: '反例：「水珠一串一串順著指節一根一根往下滴。」 → 改為：「水珠順著指節成串往下滴。」',
  local_webnovel_lexicon: '反例：「他嘴角勾起一抹弧度，眼中閃過一絲冷意。」 → 改為：「他扯了扯嘴角，眼神涼了下來。」',
  aphorism_ending: '反例：「那一刻他終於明白，這就是命運。」 → 改為直接刪去總結，停在最後一個動作或對白。',
  soft_dialogue_stage: '反例：每句對白前都配「他微微垂下眼」「她輕輕咬住唇」 → 改為只留有戲劇張力的動作，其餘直接說話。',
  ledger_metaphor: '反例：「去年借屋、今春搭手，兩筆帳我都記著，還帳從不含糊。」 → 改為：「去年借屋與今春搭手的情分我一直記在心裡，往後用得著的地方儘管開口。」（保留謹慎守信，抽掉帳本／還帳話術）',
  vague_mystique_shell: '反例：「身上那股說不清的東西」「隨手找來應付的東西」「傳得比誰都快」 → 改為具體實詞與克制表述：「眉間沉鬱的壓迫感」「幾件堪用的舊器物」「不出三日便傳遍街巷」。',
  detached_echo: '反例：「我猜不透他的心思，也不打算猜。」 → 改為自然收口：「他的心思難測，我也無意多問。」（拆掉同動詞冷峻回聲對偶）',
  character_aphorism: '反例：「他向來先笑臉迎人，轉身才開口要價。」 → 改為具體印象或白話：「那人見面總先笑臉寒暄，真談條件時卻半點不讓。」',
  strawman_self_defense: '反例：「倒不是說他有多在乎這件事，只是單純不想惹麻煩。」 → 改為直接正面陳述：「他不想惹麻煩，順手把事辦了。」（刪去沒人提出過的假想立場與自我撇清）',
  chronicle_summary: '反例：「自那以後，大量物資往宅裡送，這段難關竟也轉眼熬了過去。」 → 改為具質感敘述：「此後府中用度日漸充裕，熬過入冬那場風波，局勢總算穩了下來。」',
  negative_simile: '反例：「那眼神不像在看敵人，更像在打量一件壞掉的舊家具。」 → 改為直接正面具象：「她眼神冷淡，像在打量一件壞掉的舊家具。」',
  progressive_antithesis: '反例：「這不僅僅是一次試探，更是一場無聲的宣戰。」 → 改為直接落事實：「他這句話是在試探，也是在明著挑釁。」',
  counting_triad: '反例：「一股、兩股、三股寒意湧上背脊。」 → 改為自然單筆描寫：「一股寒意順著背脊竄了上來。」',
  anatomy_emotion_report: '反例：「她的毛細血管收縮，腎上腺素與心率同步飆升。」 → 改為人物外顯動作：「她指尖一涼，呼吸明顯急了兩分。」',
  speech_aftermath_cliche: '反例：「話音剛落，眾人都看向他。」 → 改為直接接動作：「他還沒把茶杯放下，眾人便都轉了頭。」',
  corporate_buzzword: '反例：「先拉齊底層邏輯，再復盤這輪痛點與賦能抓手。」 → 改為貼合小說語域的自然白話。',
})

const EXEMPLAR_BANK_SIMP = Object.freeze({
  action_inflation: '反例：「他点了点头，点头的幅度极小。」 → 改为：「他极轻地点了下头。」',
  action_chain: '反例：「他走到桌前，伸出手，拿起茶杯喝了一口。」 → 改为：「他走到桌前抄起茶杯喝了一口。」',
  paired_reversal: '反例：「那不是恐惧，而是一种说不清的疲惫。」 → 改为：「他没觉得怕，只是浑身发沉。」',
  omitted_antithesis: '反例：「她想要的不是安慰，而是真相。」 → 改为：「她只想听实话。」',
  dialogue_ai_tone: '反例：「我不画格子了。我画人。」「学的是死招，打的是人。」＋「摘下来，又套回去」 → 改为大白话：「别光背点了，看人。」并砍掉无意义的复位与插话微动作。',
  speech_obj_defect: '反例：「把自己家那口铁锅喊了半条街。」 → 改为：「他要卖那口铁锅的事，跑着喊了半条街。」（补全言说内容）',
  syntax_translationese: '反例：「当他推开门时，对于此时的他而言，以一种缓慢的方式走了进去。」 → 改为：「他推开门，慢吞吞走了进去。」',
  padding_verb_chain: '反例：「两人针对这件事进行了深入的讨论，最终做出了决定。」 → 改为：「两人商量半晌，终于拍了板。」',
  isomorphic_rhythm: '反例：「他看了一眼窗外。他端起桌上的茶杯。他垂下眼没有说话。」 → 改为长短错落且变换开头：「瞥了眼窗外，他端起凉透的茶却没喝。」',
  list_prefix_run: '反例：连续三句都以「她看着… / 她听着… / 她想着…」起头 → 合并或换用景物／动作开头打破列表感。',
  exact_count: '反例：「看了三遍，把椅子往后推了半尺。」 → 改为：「盯着回放看了几眼，拉开椅子。」（减少精确次数与尺度量词堆砌）',
  reduplication_cluster: '反例：「水珠一串一串顺着指节一根一根往下滴。」 → 改为：「水珠顺着指节成串往下滴。」',
  local_webnovel_lexicon: '反例：「他嘴角勾起一抹弧度，眼中闪过一丝冷意。」 → 改为：「他扯了扯嘴角，眼神凉了下来。」',
  aphorism_ending: '反例：「那一刻他终于明白，这就是命运。」 → 改为直接删去总结，停在最后一个动作或对白。',
  soft_dialogue_stage: '反例：每句对白前都配「他微微垂下眼」「她轻轻咬住唇」 → 改为只留有戏剧张力的动作，其余直接说话。',
  ledger_metaphor: '反例：「去年借屋、今春搭手，两笔账我都记着，还账从不含糊。」 → 改为：「去年借屋与今春搭手的情分我一直记在心里，往后用得着的地方尽管开口。」（保留谨慎守信，抽掉账本／还账话术）',
  vague_mystique_shell: '反例：「身上那股说不清的东西」「随手找来应付的东西」「传得比谁都快」 → 改为具体实词与克制表述：「眉间沉郁的压迫感」「几件堪用的旧器物」「不出三日便传遍街巷」。',
  detached_echo: '反例：「我猜不透他的心思，也不打算猜。」 → 改为自然收口：「他的心思难测，我也无意多问。」（拆掉同动词冷峻回声对偶）',
  character_aphorism: '反例：「他向来先笑脸迎人，转身才开口要价。」 → 改为具体印象或白话：「那人见面总先笑脸寒暄，真谈条件时却半点不让。」',
  strawman_self_defense: '反例：「倒不是说他有多在乎这件事，只是单纯不想惹麻烦。」 → 改为直接正面陈述：「他不想惹麻烦，顺手把事办了。」（删去没人提出过的假想立场与自我撇清）',
  chronicle_summary: '反例：「自那以后，大量物资往宅里送，这段难关竟也转眼熬了过去。」 → 改为具质感叙述：「此后府中用度日渐充裕，熬过入冬那场风波，局势总算稳了下来。」',
  negative_simile: '反例：「那眼神不像在看敌人，更像在打量一件坏掉的旧家具。」 → 改为直接正面具象：「她眼神冷淡，像在打量一件坏掉的旧家具。」',
  progressive_antithesis: '反例：「这不仅仅是一次试探，更是一场无声的宣战。」 → 改为直接落事实：「他这句话是在试探，也是在明着挑衅。」',
  counting_triad: '反例：「一股、两股、三股寒意涌上背脊。」 → 改为自然单笔描写：「一股寒意顺着背脊窜了上来。」',
  anatomy_emotion_report: '反例：「她的毛细血管收缩，肾上腺素与心率同步飙升。」 → 改为人物外显动作：「她指尖一凉，呼吸明显急了两分。」',
  speech_aftermath_cliche: '反例：「话音刚落，众人都看向他。」 → 改为直接接动作：「他还没把茶杯放下，众人便都转了头。」',
  corporate_buzzword: '反例：「先拉齐底层逻辑，再复盘这轮痛点与赋能抓手。」 → 改为贴合小说语域的自然白话。',
})

export function pickContrastiveExemplars(findings = [], { toScript = 'trad', maxItems = 2 } = {}) {
  const bank = toScript === 'simp' ? EXEMPLAR_BANK_SIMP : EXEMPLAR_BANK_TRAD
  const out = []
  const seen = new Set()
  for (const key of findings) {
    const mapped = key === 'omitted_antithesis' && !bank[key] ? 'paired_reversal' : key
    const ex = bank[mapped]
    if (ex && !seen.has(ex)) {
      seen.add(ex)
      out.push(ex)
      if (out.length >= maxItems) break
    }
  }
  return out
}

// ── 8. Best-of-N 本地確定性評分器（SlopBench 思路） ──

const CROSS_SEG_STOCK_REPLACEMENTS = Object.freeze([
  '垂下眼', '扯了扯嘴角', '了一下', '轉開視線', '转开视线', '抿了抿唇', '低笑一聲', '低笑一声',
])

const POETIC_FLUFF_WORDS = Object.freeze([
  '深淵', '深渊', '星辰', '微瀾', '微澜', '餘暉', '余晖',
  '命運的齒輪', '命运的齿轮', '靈魂深處', '灵魂深处',
  '命運的軌跡', '命运的轨迹', '無盡的夜色', '无尽的夜色',
  '歲月的長河', '岁月的长河', '漆黑如墨', '眼底翻湧', '眼底翻涌',
])

// ── 8b. TTCW 具象感官錨點保留率與防無菌化退化守門（CHI 2024 arXiv:2309.14556 + Humanizer-zh 防無菌化） ──

const CONCRETE_SIMILE_RE = /(?:薄如|細如|细如|冷如|軟如|软如|亮如|暗如|輕如|轻如|重如|宛如|猶如|犹如)[\u4e00-\u9fff]{2,5}|像[\u4e00-\u9fff]{2,6}(?:一樣|一样|一般|似的)/g
const CONCRETE_SENSORY_TERMS = Object.freeze([
  '象牙色', '琥珀色', '緋紅', '绯红', '靛藍', '靛蓝', '墨綠', '墨绿', '鐵鏽', '铁锈',
  '絲面', '丝面', '緞面', '缎面', '磨砂', '蕾絲', '蕾丝', '薄紗', '薄纱', '碎石',
  '柏油', '柑橘', '雪松', '焦糖', '煙燻', '烟熏', '薄荷', '柔暗', '微涼', '微凉',
  '溫熱', '温热', '玲瓏', '玲珑', '修長', '修长', '銀扣', '银扣', '輕紗', '轻纱',
  '摺痕', '折痕', '匙子', '瓷杯', '茶垢', '木紋', '木纹', '玻璃窗', '霓虹',
  '雨漬', '雨渍', '水霧', '水雾', '煙霧', '烟雾', '旁觀用', '旁观用', '青石', '細鱗',
  '细鳞', '燭火', '烛火', '松針', '松针', '銅鑰', '铜钥', '薑湯', '姜汤', '爐火', '炉火',
])
const COMPACT_MODIFIER_RE = /[\u4e00-\u9fff]{2,3}用的[\u4e00-\u9fff]{2,3}/g
const VERBOSE_PARAPHRASE_RE = /(?:只[是]?[坐站待]在[旁一][邊边]看|純粹用來[\u4e00-\u9fff]{2,4}的|纯粹用来[\u4e00-\u9fff]{2,4}的|在旁邊看著卻什麼都不做|在旁边看着却什么都不做)/

const CLICHE_BLOCK_SET = new Set([
  ...WEBNOVEL_T1_TEMPLATES,
  ...SOFT_HEDGE_WORDS,
  ...LYRIC_FLUFF_WORDS,
  ...POETIC_FLUFF_WORDS,
])

export function extractConcreteSensoryAnchors(text = '') {
  const s = String(text ?? '')
  if (!s) return []
  const found = new Set()
  const add = (tok) => {
    const clean = String(tok || '').trim()
    if (!clean || clean.length < 2) return
    if (CLICHE_BLOCK_SET.has(clean)) return
    found.add(clean)
  }
  for (const term of CONCRETE_SENSORY_TERMS) {
    if (s.includes(term)) add(term)
  }
  for (const re of [CONCRETE_SIMILE_RE, COMPACT_MODIFIER_RE]) {
    re.lastIndex = 0
    for (const m of s.matchAll(re)) add(m[0])
  }
  return Array.from(found)
}

export function calcSpecificityRetention(original = '', candidate = '') {
  const orig = String(original ?? '').trim()
  const next = String(candidate ?? '').trim()
  const origAnchors = extractConcreteSensoryAnchors(orig)
  if (!orig || !next || orig === next) {
    return { origAnchors, keptAnchors: origAnchors, retention: 1, dropped: [], isFlattened: false, reason: '' }
  }
  const keptAnchors = []
  const dropped = []
  for (const a of origAnchors) {
    // 支援 2 字以上核心意象片段保留判斷（例：「薄如輕紗」若仍留「輕紗」亦算半保留，但全刪為掉失）
    if (next.includes(a)) keptAnchors.push(a)
    else dropped.push(a)
  }
  const retention = origAnchors.length > 0 ? Number((keptAnchors.length / origAnchors.length).toFixed(3)) : 1
  const origHanzi = (orig.match(/[\u4e00-\u9fff]/g) || []).length
  const nextHanzi = (next.match(/[\u4e00-\u9fff]/g) || []).length

  const lostManyAnchors = origAnchors.length >= 2 && retention < 0.55
  const compactToVerbose = (COMPACT_MODIFIER_RE.test(orig) && !COMPACT_MODIFIER_RE.test(next) && nextHanzi >= origHanzi + 2)
    || (VERBOSE_PARAPHRASE_RE.test(next) && !VERBOSE_PARAPHRASE_RE.test(orig))
  COMPACT_MODIFIER_RE.lastIndex = 0

  if (lostManyAnchors) {
    return { origAnchors, keptAnchors, retention, dropped, isFlattened: true, reason: 'sensory-anchors-dropped' }
  }
  if (compactToVerbose) {
    return { origAnchors, keptAnchors, retention, dropped, isFlattened: true, reason: 'compact-modifier-diluted' }
  }
  return { origAnchors, keptAnchors, retention, dropped, isFlattened: false, reason: '' }
}

export function scoreRewriteCandidate(original, candidate, guardLevel = 'strict', extraContext = {}) {
  const check = validateTier2Rewrite(original, candidate, guardLevel, extraContext)
  if (!check.ok) {
    return { ok: false, score: -Infinity, reason: check.reason, evidence: check.evidence || null }
  }
  const next = String(candidate ?? '').trim()
  const orig = String(original ?? '').trim()
  const origTells = scanWebNovelAiTells(orig, 'balanced')
  const nextTells = scanWebNovelAiTells(next, 'balanced')
  const nextSyntax = scanSyntaxAndTranslationese(next)

  const getLens = (t) => t
    .split(/[。！？!?…\n]+/)
    .map((s) => (s.match(/[\u4e00-\u9fff]/g) || []).length)
    .filter((n) => n >= 2)
  const origLens = getLens(orig)
  const sentences = getLens(next)
  const origCv = calcCv(origLens) ?? 0.25
  const sentCv = calcCv(sentences) ?? 0.25

  let score = 100
  score -= nextTells.t1Count * 10
  score -= nextTells.softCount * 3
  score -= nextTells.lyricCount * 2
  score -= nextTells.nominalCount * 4
  score -= nextSyntax.total * 3
  score += Math.min(12, sentCv * 20)

  // 節奏方差改善比（plainspoken _check_rhythm）
  if (origLens.length >= 3 && sentences.length >= 3) {
    const varRatio = sentCv / Math.max(0.08, origCv)
    if (varRatio >= 1.2) score += 6
    else if (varRatio < 0.7) score -= 8
  }

  // 雙字以上實詞重疊（防大幅替換實名詞幹）
  const origHanzi = (orig.match(/[\u4e00-\u9fff]/g) || []).length
  const nextHanzi = (next.match(/[\u4e00-\u9fff]/g) || []).length
  if (origHanzi >= 24 && next !== orig) {
    const overlap = calcContentOverlap(orig, next)
    if (overlap >= 0.35) score += 3
    else if (overlap < 0.22) score -= 12
    // 反評審偏差：篇幅無故膨脹懲罰（creative-writing-bench Verbosity Bias Mitigation）
    if (nextHanzi > origHanzi * 1.18) {
      const ratio = nextHanzi / origHanzi
      score -= Math.min(14, Math.max(4, Math.round((ratio - 1.15) * 40)))
    }
  }

  // 反評審偏差：華麗空話懲罰（creative-writing-bench Poetic Incoherence Mitigation）
  for (const fw of POETIC_FLUFF_WORDS) {
    if (!orig.includes(fw) && next.includes(fw)) {
      score -= 10
    }
  }

  // 口語不完美痕跡保真（保護角色口語磕巴與自我修正）
  if (hasGenuineImperfection(orig)) {
    score += hasGenuineImperfection(next) ? 5 : -8
  }

  // TTCW 具象感官意象保留懲罰（防止「薄如輕紗的墨綠披肩 → 一件披肩」式二次平面化）
  if (next !== orig) {
    const spec = calcSpecificityRetention(orig, next)
    if (spec.isFlattened) {
      score -= 18
    } else if (spec.origAnchors.length >= 2 && spec.retention < 0.8) {
      score -= Math.round((1 - spec.retention) * 14)
    }
  }

  // 跨段替換不複用罰分（deai 4.4：避開整輪集體改出同一批新套詞）
  const injectedMap = extraContext?.injectedStockCounts
  if (injectedMap && typeof injectedMap === 'object') {
    for (const st of CROSS_SEG_STOCK_REPLACEMENTS) {
      if (!orig.includes(st) && next.includes(st) && (injectedMap[st] || 0) >= 1) {
        score -= 12
      }
    }
  }

  // 非 strict 檔位仍對改寫後新長出的 P0 病灶扣重分；strict 檔已於 validateTier2Rewrite 退回
  if (guardLevel !== 'strict') {
    const introP0 = detectIntroducedP0Tell(orig, next)
    if (introP0.introduced) score -= introP0.kinds.length * 18
  }

  // 改寫後新引入跨輪冷卻詞罰分（避開候選版又把冷卻詞寫回來）
  if (Array.isArray(extraContext?.cooldownWords)) {
    for (const cw of extraContext.cooldownWords) {
      if (cw && !orig.includes(cw) && next.includes(cw)) {
        score -= 14
      }
    }
  }

  // 若原文有明確一級模板詞卻原封不動照抄，略扣分以優先選擇真正有修復的版本
  if (!extraContext?._skipIdenticalPenalty && next === orig && origTells.t1Count > 0) {
    score -= 4
  }

  return {
    ok: true,
    score: Number(score.toFixed(2)),
    t1Count: nextTells.t1Count,
    softCount: nextTells.softCount,
    syntaxTotal: nextSyntax.total,
    sentCv,
  }
}

export function evaluateMonotonicImprovement(original, candidate, guardLevel = 'strict', extraContext = {}) {
  const orig = String(original ?? '').trim()
  const next = String(candidate ?? '').trim()
  if (!next || next === orig) {
    return { improved: false, delta: 0, origScore: 0, candScore: 0, reason: 'unchanged' }
  }
  const candRes = scoreRewriteCandidate(orig, next, guardLevel, { ...extraContext, _skipIdenticalPenalty: true })
  if (!candRes.ok) {
    return { improved: false, delta: -Infinity, origScore: 0, candScore: -Infinity, reason: candRes.reason, evidence: checkOrNull(candRes.evidence) }
  }
  let origRes = scoreRewriteCandidate(orig, orig, guardLevel, { ...extraContext, _skipIdenticalPenalty: true })
  if (!origRes.ok) {
    origRes = scoreRewriteCandidate(orig, orig, 'off', { ...extraContext, _skipIdenticalPenalty: true })
  }
  // TTCW + Humanizer-zh 防無菌化硬門檻：若砍掉 >=45% 具象感官意象或將緊湊修飾詞稀釋成白話長句，即使刪掉弱化詞亦阻斷退回
  const spec = calcSpecificityRetention(orig, next)
  const hardTellReduced = (candRes.t1Count < origRes.t1Count) || (candRes.syntaxTotal < origRes.syntaxTotal)
  if (spec.isFlattened && !hardTellReduced) {
    return {
      improved: false,
      delta: Number((candRes.score - origRes.score).toFixed(2)),
      origScore: origRes.score,
      candScore: candRes.score,
      tellsReduced: false,
      reason: 'literary-flattening',
      droppedAnchors: spec.dropped,
    }
  }
  function checkOrNull(v) { return v || null }
  let targetBonus = 0
  if (Array.isArray(extraContext?.targetSnippets) && extraContext.targetSnippets.length > 0) {
    const beforeLeft = extraContext.targetSnippets.filter((sp) => sp && orig.includes(sp)).length
    const afterLeft = extraContext.targetSnippets.filter((sp) => sp && next.includes(sp)).length
    if (afterLeft < beforeLeft) targetBonus += (beforeLeft - afterLeft) * 8
  }
  if (Array.isArray(extraContext?.origCandidateKeys) && extraContext.origCandidateKeys.length > 0 && typeof extraContext?.countKeysFn === 'function') {
    const afterKeys = extraContext.countKeysFn(next)
    if (afterKeys.length < extraContext.origCandidateKeys.length) {
      targetBonus += (extraContext.origCandidateKeys.length - afterKeys.length) * 8
    }
  }
  const candEffective = Number((candRes.score + targetBonus).toFixed(2))
  const delta = Number((candEffective - origRes.score).toFixed(2))
  const minGain = Number.isFinite(Number(extraContext?.minGain)) ? Number(extraContext.minGain) : 1.5
  const tellsReduced = (candRes.t1Count < origRes.t1Count)
    || (candRes.softCount < origRes.softCount)
    || (candRes.syntaxTotal < origRes.syntaxTotal)
    || targetBonus > 0
  const improved = delta >= minGain || (tellsReduced && delta >= 0)
  return {
    improved,
    delta,
    origScore: origRes.score,
    candScore: candEffective,
    tellsReduced,
    reason: improved ? '' : (delta < 0 ? 'score-regression' : 'non-monotonic-rewrite'),
  }
}

// ── 9. 跨輪高頻動作／意象冷卻池（純本地 0 Token） ──

export const COOLDOWN_MICRO_ACTIONS = Object.freeze([
  '嘴角勾起', '嘴角微揚', '嘴角微扬', '扯了扯嘴角', '眼中閃過', '眼中闪过', '眼底閃過', '眼底闪过',
  '眸色一暗', '眼神微暗', '眼神一沉', '喉結滾動', '喉结滚动', '呼吸一滯', '呼吸一滞',
  '指尖微顫', '指尖微颤', '指節泛白', '指节泛白', '瞳孔微縮', '瞳孔微缩',
  '心頭一震', '心头一震', '心中一動', '心中一动', '眉頭微皺', '眉头微皱',
  '挑了挑眉', '挑起眉梢', '抿了抿唇', '抿緊嘴唇', '抿紧嘴唇', '頓了頓', '顿了顿',
  '低笑一聲', '低笑一声', '輕笑一聲', '轻笑一声', '深吸一口氣', '深吸一口气',
  '輕嘆一聲', '轻叹一声', '輕嘆一口氣', '轻叹一口气', '垂下眼簾', '垂下眼帘',
  '垂下眼', '別開眼', '别开眼', '斂下眉', '敛下眉',
  '空氣凝固', '空气凝固', '陷入沉默', '沉默片刻', '沉默了幾秒', '沉默了几秒',
  // DeepSeek V4.1F 高頻微動作／視線／聲線慣癖
  '抬眼', '垂眼', '指節', '指节', '從鼻腔', '从鼻腔', '鼻腔裡漏', '鼻腔里漏',
  '喉間漏出', '喉间漏出', '睫毛顫', '睫毛颤', '水光', '停了半拍', '慢了半拍', '慢半拍',
  '尾音', '移開視線', '移开视线', '收回視線', '收回视线', '收回目光',
  '視線落在', '视线落在', '目光落在', '不動聲色', '不动声色', '恰到好處', '恰到好处',
  '聲音很輕', '声音很轻', '聲音極輕', '声音极轻', '語氣平淡', '语气平淡',
])

export function extractTurnMicroActions(text) {
  const nonDialogue = String(text ?? '')
    .split(/\n+/)
    .filter((line) => !isDialogueLine(line))
    .join('\n')
  if (!nonDialogue) return { counts: {}, topPhrases: [] }

  const { hits } = countOccurrences(nonDialogue, COOLDOWN_MICRO_ACTIONS)
  const counts = Object.fromEntries(hits.entries())
  const topPhrases = Array.from(hits.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
  return { counts, topPhrases }
}

// ── 10. 敘事結構級主動糾偏（StoryScope 指紋：純本地 0 Token） ──

const TELLING_EMOTION_RE = /(?:心中一動|心中一动|心頭一震|心头一震|感到一陣|感到一阵|不禁覺得|不禁觉得|心底湧起|心底涌起|湧上一股|涌上一股|意識到自己|意识到自己)/g
const DIALOGUE_SANDWICH_RE = /[「『“"][^「」『』“”"\n]{1,120}[」』”"]\s*[^「」『』“”"\n]{2,45}[，,]\s*[「『“"]/g
const VERB_TRIPLE_RE = /([砍看寫写抓握按推拉說说問问走跑盯壓压抽])[^，。！？\n]{1,16}[，,]\s*\1[^，。！？\n]{1,16}[，,]\s*\1[^，。！？\n]{1,18}[。！？]/g

export function analyzeTurnNarrativeFingerprint(text, options = {}) {
  const rawSrc = String(text ?? '')
  if (!rawSrc.trim()) {
    return {
      flags: [],
      tidyEnding: false,
      flatPacing: false,
      tellingHeavy: false,
      dialogueSandwichCount: 0,
      verbTripleCount: 0,
    }
  }
  const isGroupBubbles = options.isGroupBubbles !== undefined
    ? Boolean(options.isGroupBubbles)
    : hasGroupBubbleMarkers(rawSrc)
  const src = stripNonNarrativeBlocks(rawSrc) || rawSrc
  const health = analyzeLocalNovelHealth(rawSrc, 'full', { isGroupBubbles })
  const tidyEnding = (health.aphorismEndings || []).length > 0
  const flatPacing = health.paraCv !== null && health.sentCv !== null
    && health.paraCv < 0.18 && health.sentCv < 0.22

  const tellingCount = (src.match(TELLING_EMOTION_RE) || []).length
  const sensoryTypes = health.sensory
    ? Object.values(health.sensory.counts).filter((c) => c > 0).length
    : 3
  const tellingHeavy = tellingCount >= 3 && sensoryTypes <= 2

  const dialogueSandwichCount = findTrueDialogueSandwiches(src).length
  const verbTripleCount = (src.match(VERB_TRIPLE_RE) || []).length
  const embodiedOverload = Boolean(health.embodied?.overloaded)
  const cohesionChainTrigger = (health.cohesion?.maxChain || 0) >= 6
  const isoRhythmTrigger = (health.isomorphic?.tripleCount || 0) >= 1 || (health.isomorphic?.pairCount || 0) >= 3
  const chronicle = detectChronicleMontage(src)
  const banterLoop = detectDialogueBanterLoop(src)

  const flags = []
  if (tidyEnding) flags.push('tidy_ending')
  if (flatPacing) flags.push('flat_pacing')
  if (tellingHeavy) flags.push('telling_heavy')
  if (dialogueSandwichCount >= (isGroupBubbles ? 4 : 2)) flags.push('dialogue_sandwich')
  if (verbTripleCount >= 1) flags.push('verb_triple_parallel')
  if (embodiedOverload) flags.push('embodied_overload')
  if (cohesionChainTrigger) flags.push('cohesion_chain')
  if (isoRhythmTrigger) flags.push('iso_rhythm')
  if (chronicle.triggered) flags.push('chronicle_montage')
  if (banterLoop.triggered) flags.push('dialogue_banter_loop')

  return {
    flags,
    tidyEnding,
    flatPacing,
    tellingHeavy,
    dialogueSandwichCount,
    verbTripleCount,
    embodiedOverload,
    cohesionChainTrigger,
    isoRhythmTrigger,
    chronicleMontage: chronicle.triggered,
    dialogueBanterCount: banterLoop.count,
  }
}

// ── 11. 實體專有名詞鎖（Canonical Entity Lock，純本地 0 Token） ──

export function parseCustomEntityRules(raw = '') {
  const rules = []
  const seen = new Set()
  for (const line of String(raw ?? '').split(/\r?\n/)) {
    const s = line.trim()
    if (!s || s.startsWith('#') || s.startsWith('//')) continue
    const m = s.match(/^(.+?)\s*(?:=>|->|→|=)\s*(.+)$/)
    if (!m) continue
    const from = m[1].trim()
    const to = m[2].trim()
    if (from.length < 2 || !to || from === to || seen.has(from)) continue
    seen.add(from)
    rules.push({ from, to })
  }
  return rules
}

/**
 * 從人物卡與世界書抽出高可信 4～6 字專有名詞，為「漏掉中間某 1 字」產生極保守的防誤寫規則（如「聖殿騎士」→「聖騎士」「聖殿士」可安全訂正）。
 * 會檢查漏字後的形式不得本身就存在於角色卡／世界書中，避免誤傷相近雙名。
 */
export function extractCardOmissionLocks(card) {
  if (!card || typeof card !== 'object') return []
  const chunks = [card.name, card.description, card.personality, card.scenario, card.first_mes]
  const rawEntries = card.character_book?.entries ?? card.characterBook?.entries
  const entries = Array.isArray(rawEntries)
    ? rawEntries
    : (rawEntries && typeof rawEntries === 'object' ? Object.values(rawEntries) : [])
  const explicitKeyTerms = []
  if (typeof card.name === 'string' && /^[\u4e00-\u9fff]{4,6}$/.test(card.name.trim())) {
    explicitKeyTerms.push(card.name.trim())
  }
  for (const e of entries) {
    if (!e || e.enabled === false) continue
    if (typeof e.comment === 'string') chunks.push(e.comment)
    if (typeof e.name === 'string') chunks.push(e.name)
    if (Array.isArray(e.keys)) {
      chunks.push(e.keys.join(' '))
      for (const k of e.keys) {
        const kw = String(k ?? '').trim()
        if (/^[\u4e00-\u9fff]{4,6}$/.test(kw)) explicitKeyTerms.push(kw)
      }
    }
    if (typeof e.content === 'string') chunks.push(e.content.slice(0, 600))
  }
  const corpus = chunks.filter(Boolean).join('\n')
  if (!corpus) return []

  const counts = new Map()
  for (const w of explicitKeyTerms) {
    if (!/[的了在是有和與對把被]/.test(w)) counts.set(w, (counts.get(w) || 0) + 2)
  }
  // 提取括號內專名、人名／地名／組織名／稱號等 4～6 字高頻詞彙
  for (const m of corpus.matchAll(/(?:『|「|（|\(|【)([\u4e00-\u9fff]{4,6})(?:』|」|）|\)|】)/g)) {
    const w = m[1]
    if (!/[的了在是有和與對把被]/.test(w)) counts.set(w, (counts.get(w) || 0) + 2)
  }
  for (const m of corpus.matchAll(/(?:^|[\s，。；：「『(（])([\u4e00-\u9fff]{4,6})(?:（|：|是|的|號|位)/g)) {
    const w = m[1]
    if (!/[的了在是有和與對把被]/.test(w)) counts.set(w, (counts.get(w) || 0) + 1)
  }

  const locks = []
  const seenFrom = new Set()
  const candidates = Array.from(counts.entries())
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)

  for (const [canon] of candidates) {
    for (let pos = 1; pos < canon.length - 1; pos++) {
      const omitted = canon.slice(0, pos) + canon.slice(pos + 1)
      if (omitted.length < 3 || corpus.includes(omitted) || seenFrom.has(omitted)) continue
      seenFrom.add(omitted)
      locks.push({ from: omitted, to: canon })
    }
  }
  return locks
}

const CARD_GENERIC_SKIP = new Set([
  '主角', '配角', '角色', '設定', '设定', '性格', '外貌', '背景', '世界', '規則', '规则',
  '注意事項', '注意事项', '禁止', '要求', '備註', '备注', '關係', '关系', '對話', '对话',
  '技能', '武器', '職業', '职业', '戰隊', '战队', '公會', '公会', '帳號', '账号', '介紹', '介绍',
])

export function extractCardProperNouns(card) {
  if (!card || typeof card !== 'object') return []
  const terms = new Set()
  const addFromChunk = (raw, allowSingle = false) => {
    for (const m of String(raw ?? '').matchAll(/[\u4e00-\u9fff]{2,8}/g)) {
      const w = m[0]
      if (!CARD_GENERIC_SKIP.has(w) && !/[的了在是有和與對把被]/.test(w)) {
        terms.add(w)
      }
    }
    if (allowSingle) {
      const cleaned = String(raw ?? '').trim()
      if (/^[\u4e00-\u9fff]{2,6}$/.test(cleaned) && !CARD_GENERIC_SKIP.has(cleaned)) terms.add(cleaned)
    }
  }

  if (typeof card.name === 'string') addFromChunk(card.name, true)
  const rawEntries = card.character_book?.entries ?? card.characterBook?.entries
  const entries = Array.isArray(rawEntries)
    ? rawEntries
    : (rawEntries && typeof rawEntries === 'object' ? Object.values(rawEntries) : [])
  for (const e of entries) {
    if (!e || e.enabled === false) continue
    if (typeof e.name === 'string') addFromChunk(e.name, true)
    if (typeof e.comment === 'string') addFromChunk(e.comment, true)
    const keys = Array.isArray(e.keys) ? e.keys : (Array.isArray(e.key) ? e.key : (typeof e.keys === 'string' ? e.keys.split(/[,，、]+/) : []))
    for (const k of keys) addFromChunk(k, true)
  }

  const bodyChunks = [card.description, card.personality, card.scenario, card.first_mes]
  for (const e of entries) {
    if (e && e.enabled !== false && typeof e.content === 'string') bodyChunks.push(e.content.slice(0, 1200))
  }
  const body = bodyChunks.filter(Boolean).join('\n')
  for (const m of body.matchAll(/(?:『|「|（|\(|【|《|\*\*)([\u4e00-\u9fff]{2,6})(?:』|」|）|\)|】|》|\*\*)/g)) {
    addFromChunk(m[1], true)
  }
  for (const m of body.matchAll(/(?:角色名?|姓名|人物|主角|隊員|队员|隊長|队长|戰隊|战队|公會|公会|帳號卡?|账号卡?|銀武|银武|武器|稱號|称号|綽號|绰号|門派|门派|宗門|宗门)\s*[：:=為为是]\s*([\u4e00-\u9fff]{2,6})/g)) {
    addFromChunk(m[1], true)
  }
  for (const m of body.matchAll(/(?:^|[\n，。；：「『(（\s\-*•])([\u4e00-\u9fff]{2,5})\s*(?:（|\(|：|:|戰隊|战队|公會|公会)/g)) {
    addFromChunk(m[1], true)
  }
  return Array.from(terms)
}

const CARD_ENGLISH_STOPWORDS = new Set([
  'THE', 'AND', 'FOR', 'WITH', 'FROM', 'THAT', 'THIS', 'YOU', 'YOUR', 'NOT', 'ARE', 'WAS', 'WERE',
  'WILL', 'MUST', 'NEVER', 'ALWAYS', 'ONLY', 'WHEN', 'WHERE', 'WHAT', 'WHO', 'HOW', 'WHY',
  'CAN', 'COULD', 'SHOULD', 'WOULD', 'MAY', 'MIGHT', 'NOTE', 'RULE', 'RULES', 'SYSTEM', 'USER',
  'ASSISTANT', 'PROMPT', 'OUTPUT', 'INPUT', 'FORMAT', 'EXAMPLE', 'EXAMPLES', 'IMPORTANT', 'WARNING',
  'MODE', 'STYLE', 'CHARACTER', 'WORLD', 'STORY', 'SCENE', 'SETTING', 'NAME', 'AGE', 'GENDER',
  'HEIGHT', 'ROLE', 'TITLE', 'STATUS', 'TRUE', 'FALSE', 'NULL', 'NONE', 'HTML', 'CSS', 'JSON',
  'XML', 'UTF', 'MD', 'TXT', 'PNG', 'JPG', 'JPEG', 'WEBP', 'SVG', 'HTTP', 'HTTPS', 'WWW', 'COM',
  'ORG', 'NET', 'AI', 'LLM', 'OOC', 'POV', 'NSFW', 'SFW', 'RPG', 'NPC', 'MVU', 'TTS', 'BGM',
  'CG', 'UI', 'API', 'URL', 'ID', 'DIV', 'SPAN', 'CLASS', 'HREF', 'SRC', 'IMG', 'BR', 'HR',
  'DNA', 'TODO', 'START', 'END',
])

const ENGLISH_LEAK_SUFFIX_RE = /(?:ed|ing|ly|tion|sion|ment|ness|able|ible|ful|less|ous|ive)$/i

/**
 * 從角色卡與世界書中自動抽取英文人名、地名與專有名詞，排除常見提示詞與 HTML 停用詞。
 */
export function extractCardEnglishNames(card) {
  if (!card || typeof card !== 'object') return []
  const stripMarkup = (raw) => String(raw ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
  const counts = new Map()
  const display = new Map()
  const tokenRe = /(?<![A-Za-z0-9_])(?:[A-Z][a-z]{1,24}(?:[-'][A-Z]?[a-z]{1,20})?|[A-Z]{2,10})(?![A-Za-z0-9_])/g

  const addFromChunk = (raw, weight = 1) => {
    const clean = stripMarkup(raw)
    if (!clean) return
    for (const m of clean.matchAll(tokenRe)) {
      const tok = m[0]
      if (tok.length < 2) continue
      const upper = tok.toUpperCase()
      if (CARD_ENGLISH_STOPWORDS.has(upper)) continue
      const key = tok.toLowerCase()
      counts.set(key, (counts.get(key) || 0) + weight)
      if (!display.has(key) || weight >= 5) {
        display.set(key, tok)
      }
    }
  }

  if (typeof card.name === 'string') addFromChunk(card.name, 5)
  if (typeof card.title === 'string') addFromChunk(card.title, 5)
  const rawEntries = card.character_book?.entries ?? card.characterBook?.entries
  const entries = Array.isArray(rawEntries)
    ? rawEntries
    : (rawEntries && typeof rawEntries === 'object' ? Object.values(rawEntries) : [])
  for (const e of entries) {
    if (!e || e.enabled === false) continue
    if (typeof e.name === 'string') addFromChunk(e.name, 5)
    if (typeof e.comment === 'string') addFromChunk(e.comment, 5)
    const keys = Array.isArray(e.keys)
      ? e.keys
      : (Array.isArray(e.key) ? e.key : (typeof e.keys === 'string' ? e.keys.split(/[,，、]+/) : []))
    for (const k of keys) addFromChunk(k, 5)
  }

  const bodyChunks = [card.description, card.personality, card.scenario, card.first_mes]
  for (const e of entries) {
    if (e && e.enabled !== false && typeof e.content === 'string') bodyChunks.push(e.content.slice(0, 1800))
  }
  for (const chunk of bodyChunks) {
    if (chunk) addFromChunk(chunk, 1)
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 64)
    .map(([key]) => display.get(key))
}

/**
 * 彙整所有受保護的英文專名（角色卡／世界書英文名 + 文風白名單英文詞 + 角色語言基因卡英文角色名）。
 */
export function collectProtectedEnglishTerms({ cardEnglishNames = [], styleWhitelist = '', characterVoices = '' } = {}) {
  const byLower = new Map()
  const addWord = (w) => {
    const clean = String(w ?? '').trim()
    if (clean.length < 2) return
    const key = clean.toLowerCase()
    if (!byLower.has(key)) byLower.set(key, clean)
  }
  if (Array.isArray(cardEnglishNames)) {
    for (const t of cardEnglishNames) addWord(t)
  }
  for (const line of parseWhitelistLines(styleWhitelist)) {
    if (/^regex\s*:/i.test(line)) continue
    for (const m of line.matchAll(/[A-Za-z][A-Za-z0-9'-]{1,28}/g)) {
      addWord(m[0])
    }
  }
  for (const vp of parseCharacterVoices(characterVoices)) {
    const name = String(vp?.name || '')
    for (const m of name.matchAll(/[A-Za-z][A-Za-z0-9'-]{1,28}/g)) {
      addWord(m[0])
    }
  }
  return Array.from(byLower.values())
}

/**
 * 掃描夾雜於中文敘事中的殘留英文詞彙，依 englishPolicy 與受保護專名決定是否命中 stray_english。
 */
export function scanStrayEnglish(text, { englishPolicy = 'preserve_proper', protectedEnglish = [] } = {}) {
  if (englishPolicy === 'keep_all') return { count: 0, matches: [], words: [] }
  const src = String(text ?? '')
  if (!src) return { count: 0, matches: [], words: [] }
  const protectedSet = new Set(
    (Array.isArray(protectedEnglish) ? protectedEnglish : [])
      .map((w) => String(w ?? '').trim().toLowerCase())
      .filter(Boolean)
  )
  const re = /([\u4e00-\u9fff])(\s*)([a-zA-Z]{3,16})(\s*)([\u4e00-\u9fff，。！？、])/g
  const matches = []
  const words = []
  let m
  while ((m = re.exec(src)) !== null) {
    const [full, , sp1, word, sp2] = m
    if (protectedSet.has(word.toLowerCase())) continue
    if (englishPolicy === 'strict') {
      if (word.length <= 12) {
        matches.push(full)
        words.push(word)
      }
      continue
    }
    // preserve_proper：僅抓小寫英文殘留詞，或無空白夾連且具明確英語詞綴的意外洩漏詞（如 山門Unmounted的）
    if (/^[a-z]{3,15}$/.test(word)) {
      matches.push(full)
      words.push(word)
      continue
    }
    if (/^[A-Z]{2,10}$/.test(word)) continue
    if (/^[A-Z][a-z]{2,15}$/.test(word)) {
      const glued = !sp1 && !sp2
      if (glued && word.length >= 6 && ENGLISH_LEAK_SUFFIX_RE.test(word)) {
        matches.push(full)
        words.push(word)
      }
    }
  }
  return { count: matches.length, matches, words }
}

/**
 * 檢查 Tier 2 改寫後是否有原文中的受保護英文人名／專名被擅自刪除或音譯為中文。
 */
export function findDroppedEnglishTerms(original, rewritten, { englishPolicy = 'preserve_proper', protectedEnglish = [] } = {}) {
  const stripHtml = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ')
  const origClean = stripHtml(original)
  const nextClean = stripHtml(rewritten)
  if (!origClean || !nextClean) return []

  const hasWord = (haystack, word) => {
    const esc = String(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'i').test(haystack)
  }

  const required = new Map()
  const addReq = (w) => {
    const clean = String(w ?? '').trim()
    if (clean.length < 2) return
    const k = clean.toLowerCase()
    if (!required.has(k)) required.set(k, clean)
  }

  for (const term of Array.isArray(protectedEnglish) ? protectedEnglish : []) {
    if (String(term || '').length >= 2 && hasWord(origClean, term)) {
      addReq(term)
    }
  }

  if (englishPolicy === 'preserve_proper') {
    const flagged = new Set(
      scanStrayEnglish(origClean, { englishPolicy, protectedEnglish }).words.map((w) => w.toLowerCase())
    )
    for (const m of origClean.matchAll(/(?<![A-Za-z])[A-Z][a-z]{2,20}(?![A-Za-z])/g)) {
      const w = m[0]
      if (!flagged.has(w.toLowerCase())) addReq(w)
    }
  } else if (englishPolicy === 'keep_all') {
    for (const m of origClean.matchAll(/(?<![A-Za-z])[A-Za-z]{3,24}(?![A-Za-z])/g)) {
      addReq(m[0])
    }
  }

  const missing = []
  for (const term of required.values()) {
    if (!hasWord(nextClean, term)) missing.push(term)
  }
  return missing
}

const PROPER_NOUN_4CHAR_STOP = new Set([
  '我們兩個人', '自己一個人', '什麼都沒有', '一點也沒有', '不知不覺', '不由自主',
  '若無其事', '不動聲色', '慢條斯理', '自言自語', '毫無疑問', '顯而易見',
  '沉默片刻', '眼神一沉', '呼吸一滯', '心頭一緊', '嘴角微揚', '眉頭微皺',
  '沒有說話', '輕輕點頭', '緩緩開口', '突然之間', '與此同時', '就在這時',
])

export function detectLikelyProperNouns(text) {
  const src = String(text ?? '')
  if (!src) return []
  const found = new Set()
  const add = (w) => {
    const clean = String(w ?? '').trim()
    if (
      clean.length >= 2
      && clean.length <= 6
      && !CARD_GENERIC_SKIP.has(clean)
      && !PROPER_NOUN_4CHAR_STOP.has(clean)
      && !/[的了在是有和與對把被將這那]/.test(clean)
    ) {
      found.add(clean)
    }
  }
  // 括號／引號標記的專名、角色名、遊戲帳號卡或武器技能名（如隊名、帳號卡名）
  for (const m of src.matchAll(/[「『【《（(]([\u4e00-\u9fff]{2,6})[」』】》）)]/g)) {
    add(m[1])
  }
  // 組織／稱謂／職業／操控後綴詞前緊鄰的 2–4 字專名
  for (const m of src.matchAll(/([\u4e00-\u9fff]{2,4})(?:戰隊|战队|公會|公会|隊員|队员|隊長|队长|副隊|副队|選手|选手|先生|小姐|前輩|前辈|學長|学长|師兄|师兄|師姐|师姐)/g)) {
    add(m[1])
  }
  // 帳號操控或言說動詞前緊鄰的人名／帳號名
  for (const m of src.matchAll(/(?:操控|操縱|操作|控制|名叫|叫做|名為|名为)\s*(?:著|着|了)?\s*([\u4e00-\u9fff]{2,4})/g)) {
    add(m[1])
  }
  // 擴充至 2–4 字（精準捕獲 4 字日系／中文複姓全名）
  for (const m of src.matchAll(/(?:^|[。！？\n「」『』“”，、\s])([\u4e00-\u9fff]{2,4})(?:說道|说道|問道|问道|笑道|笑著|笑着|開口|开口|挑眉|點頭|点头|搖頭|摇头|抬眼|看了一眼|盯著|盯着|轉頭|转头|舉起|举起|揮出|挥出|操作著|操作着|轉身|转身|伸手|低聲|低声|輕聲|轻声|接過|接过|放下|推了|推到|推給|推给|靠在|坐在|站在|的聲音|的声音|的視線|的视线|的手|的目光)/g)) {
    if (!/^(?:自己|大家|兩人|两人|眾人|众人|他們|她們|彼此|對方|对方|那人|這人|这时|這時|然後|然而|不過|只是|沒有|已经|已經|他正|她正|她只|他只|卻只|却只|隨即|随即|接著|接着|同時|同时)$/.test(m[1])) {
      add(m[1])
    }
  }
  return Array.from(found)
}

const GIVEN_NAME_STOPWORDS = new Set([
  '自己', '大家', '我們', '我们', '他們', '他们', '她們', '她们', '什麼', '什么', '東西', '东西',
  '時候', '时候', '地方', '世界', '辦法', '办法', '事情', '問題', '问题', '感覺', '感觉',
  '聲音', '声音', '眼睛', '表情', '態度', '态度', '關係', '关系', '決定', '决定', '消息', '機會', '机会', '變化', '变化',
])
const NON_PERSON_3CHAR_SUFFIX_RE = /(?:隊|队|府|宮|宫|殿|閣|阁|堂|宗|門|门|派|會|会|社|團|团|幫|帮|館|馆|樓|楼|院|校|城|鎮|镇|村|山|峰|谷|島|岛|國|国|省|市|區|区|街|巷|路|莊|庄|營|营|軍|军|團|团)$/

/**
 * 專名子詞閉包保護（借鑒 Perspectra ADR-0088）：
 * 自動為 3 字中文人名補出末 2 字小名與常見姓氏稱謂；為 4 字日系／複姓全名補出前 2 字姓與後 2 字名。
 */
export function expandProperNounClosure(terms = []) {
  const out = new Set()
  for (const raw of Array.isArray(terms) ? terms : []) {
    const t = String(raw ?? '').trim()
    if (t.length < 2) continue
    out.add(t)
    if (/^[\u4e00-\u9fff]{3}$/.test(t)
      && !CARD_GENERIC_SKIP.has(t)
      && !/[的了在是有和與与對对把被將将]/.test(t)
      && !NON_PERSON_3CHAR_SUFFIX_RE.test(t)) {
      const sur = t[0]
      const given = t.slice(1)
      if (!GIVEN_NAME_STOPWORDS.has(given) && !CARD_GENERIC_SKIP.has(given)) {
        out.add(given)
      }
      for (const honorific of [`小${sur}`, `老${sur}`, `${sur}哥`, `${sur}姐`, `${sur}總`, `${sur}总`, `${sur}老`]) {
        out.add(honorific)
      }
    } else if (/^[\u4e00-\u9fff]{4}$/.test(t)
      && !CARD_GENERIC_SKIP.has(t)
      && !PROPER_NOUN_4CHAR_STOP.has(t)
      && !/[的了在是有和與与對对把被將将]/.test(t)
      && !NON_PERSON_3CHAR_SUFFIX_RE.test(t)) {
      const sur2 = t.slice(0, 2)
      const given2 = t.slice(2, 4)
      if (!GIVEN_NAME_STOPWORDS.has(sur2) && !CARD_GENERIC_SKIP.has(sur2)) out.add(sur2)
      if (!GIVEN_NAME_STOPWORDS.has(given2) && !CARD_GENERIC_SKIP.has(given2)) out.add(given2)
    }
  }
  return Array.from(out)
}

export function isCooldownExcludedTerm(term, excludedTerms = []) {
  const t = String(term ?? '').trim()
  if (!t || !Array.isArray(excludedTerms) || !excludedTerms.length) return false
  for (const raw of excludedTerms) {
    const ex = String(raw ?? '').trim()
    if (ex.length < 2) continue
    if (t === ex || ex.includes(t) || t.includes(ex)) return true
  }
  return false
}

export function applyEntityLocks(text, rules = []) {
  let out = String(text ?? '')
  if (!out || !Array.isArray(rules) || rules.length === 0) {
    return { text: out, fixes: [], total: 0 }
  }
  const fixes = []
  let total = 0
  // 先換較長的錯詞，避免部分前綴截斷
  const ordered = [...rules].sort((a, b) => b.from.length - a.from.length)
  for (const { from, to } of ordered) {
    if (!from || !to || from === to || !out.includes(from)) continue
    const idxInTo = to.indexOf(from)
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(escaped, 'g')
    let count = 0
    out = out.replace(re, (match, offset, full) => {
      // 若錯詞是目標全稱的前／後綴且當前位置已經是正確全稱，略過避免重複補字
      if (idxInTo >= 0 && offset - idxInTo >= 0 && full.slice(offset - idxInTo, offset - idxInTo + to.length) === to) {
        return match
      }
      count += 1
      return to
    })
    if (count > 0) {
      fixes.push({ from, to, count })
      total += count
    }
  }
  return { text: out, fixes, total }
}

// ── 12. 知而不言邊界：偵測對白裡強行念設定集（純本地 0 Token） ──

const INFO_DUMP_PATTERNS = Object.freeze([
  /(?:第[一二三四五六七八九十百\d]+(?:任|代|紀元|紀|階段|屆|届|賽季|赛季|年)|(?:[一二三四五六七八九十百\d]+年前|[12]\d{3}年))[^「」『』“”"\n]{0,16}(?:創立|创立|成立|建立|建隊|建队|締結|缔结|頒布|颁布|廢除|废除|畢業|毕业|退役|奪冠|夺冠|誕生|诞生|覆滅|覆灭|封印)/,
  /(?:創立|创立|成立|建立|建隊|建队|締結|缔结|頒布|颁布|廢除|废除|畢業|毕业|退役|奪冠|夺冠|覆滅|覆灭|封印)[^「」『』“”"\n]{0,16}(?:第[一二三四五六七八九十百\d]+(?:任|代|紀元|紀|屆|届|賽季|赛季)|[一二三四五六七八九十百\d]+年前|[12]\d{3}年)/,
  /(?:正如你(?:所知|知道的)|你應該(?:很)?記得當年|它的由來是|這個(?:稱號|組織|規矩|制度|秘密)(?:是從|源自)|按照(?:這裡的)?(?:規定|規矩|制度|定律)只有|這套(?:制度|體系|機制|規則)分為|(?:全城|全國|全校|全聯盟|全宗門|全世界|人人)都知道[^「」『』“”"\n]{2,18}(?:當年|其實|原本))/,
])

export function detectInfoDumpDialogue(text) {
  const src = String(text ?? '')
  if (!src) return { count: 0, samples: [] }
  const samples = []
  for (const m of src.matchAll(/[「『“"]([^「」『』“”"\n]{14,280})[」』”"]/g)) {
    const line = m[1]
    if (INFO_DUMP_PATTERNS.some((re) => re.test(line))) {
      samples.push(line.slice(0, 48))
    }
  }
  return { count: samples.length, samples: samples.slice(0, 4) }
}

// ── 12b. 視角與心理邊界：偵測非視角讀心／全知報幕（借鑒 Perspectra ADR-0083 外顯表現邊界） ──

const POV_LEAK_PATTERNS = Object.freeze([
  /(?<![我自])(?:他|她|對方|对方|[\u4e00-\u9fff]{2,3})(?:心裡|心里|心中|心底|內心|内心|暗自)(?:暗想|暗道|思忖|盤算|盘算|嘀咕|冷笑著想|冷笑着想|想著|想着)(?:[：:，,]|\S{2,})/g,
  /(?:一眼看穿|徹底看穿|彻底看穿|洞悉了|讀懂了|读懂了|看透了)(?:他|她|對方|对方|[\u4e00-\u9fff]{2,3})?(?:內心|内心|心底|心裡|心里|真正)(?:的)?(?:想法|盤算|盘算|心思|意圖|意图|秘密|算計|算计)/g,
  /(?:只有(?:他|她)自己(?:才)?(?:懂|知道|明白)[^。！？\n]{2,20})/g,
])

export function detectOmniscientPovLeak(text) {
  const raw = String(text ?? '')
  if (!raw) return { count: 0, samples: [] }
  const narrativeOnly = stripDialogueSpans(stripNonNarrativeBlocks(raw))
  const samples = []
  const seen = new Set()
  for (const re of POV_LEAK_PATTERNS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(narrativeOnly)) !== null) {
      const clip = String(m[0] || '').trim().replace(/\s+/g, ' ').slice(0, 32)
      if (!clip || seen.has(clip)) continue
      seen.add(clip)
      samples.push(clip)
      if (samples.length >= 4) break
    }
    if (samples.length >= 4) break
  }
  return { count: samples.length, samples }
}

// ── 13. 整本小說分層採樣與客觀語言指紋統計（純本地） ──

const CHAPTER_HEADING_RE = /^(?:第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)[^\n]{0,40}$/i
const LOGIC_CONN_RE = /(?:不過|然而|但是|因此|所以|也就是說|換句話說|雖然|儘管|事實上|實際上|相較之下|反之|換言之|不僅如此|更重要的是|即便如此|無論如何|既然如此|只不過|話雖如此|不過話說回來|也就是|簡而言之|總而言之)/g
const DIRTY_TRANSLATOR_RE = /(?:譯者注|译者注|譯註|译注|譯按|译按|校對註|校对注|掃圖|扫图|錄入|录入|修圖|修图|轉載請註明|转载请注明出处|僅供試閱|仅供试阅|【[^】]{0,16}(?:譯者|译者|校對|校对|吐槽|潤色|润色|編註|编注|註解|注解|注|註)[^】]{0,16}】|(?:^|\s)(?:注|註)[：:]\s*\S)/
const DIRTY_META_RE = /(?:https?:\/\/|www\.|ISBN\s*[\d-]{8,}|Copyright|All Rights Reserved|\.epub|\.txt)/i
const DIRTY_OCR_RE = /(?:\uFFFD+|[^\u4e00-\u9fffA-Za-z0-9\s，。！？；：、…—「」『』“”‘’（）()《》〈〉【】\[\].,!?;:'"~\-·]{2,})/
const MENTAL_CUE_RE = /(?:心想|暗自|判斷|推測|理解|意識到|看來|顯然|看樣子|心中|心裡|心理|暗想|推測出|察覺到|盤算|思忖)/g

function calcPercentile(sortedArr, p) {
  if (!Array.isArray(sortedArr) || sortedArr.length === 0) return 0
  const idx = Math.max(0, Math.min(sortedArr.length - 1, Math.floor((sortedArr.length - 1) * p)))
  return sortedArr[idx]
}

export function mergeSoftWrappedNarration(rawText = '') {
  const src = String(rawText ?? '').replace(/\r\n?/g, '\n')
  if (!src.trim()) return ''
  const lines = src.split('\n').map((l) => l.trim()).filter(Boolean)
  const out = []
  const termPunctRe = /[。！？!?…」』”"：:；;】）)]$/
  const startNoMergeRe = /^(?:[「『“"‘'【\[\-=*#]|第[一二三四五六七八九十百千萬\d]+[章回節卷部集篇]|Chapter\s+\d+|序章|楔子|尾聲|後記|番外)/i
  for (const line of lines) {
    if (out.length === 0) {
      out.push(line)
      continue
    }
    const prev = out[out.length - 1]
    const prevIsHeading = CHAPTER_HEADING_RE.test(prev)
    const prevIsDialogue = isDialogueLine(prev)
    const curIsDialogue = isDialogueLine(line)
    const curNoMerge = startNoMergeRe.test(line)
    if (!prevIsHeading && !prevIsDialogue && !curIsDialogue && !curNoMerge && !termPunctRe.test(prev)) {
      const asciiJoin = /[A-Za-z0-9]$/.test(prev) && /^[A-Za-z0-9]/.test(line)
      out[out.length - 1] = `${prev}${asciiJoin ? ' ' : ''}${line}`
    } else {
      out.push(line)
    }
  }
  return out.join('\n')
}

export function sliceTextBySampleRange(rawText = '', sampleRange = 'full') {
  const src = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!src) return ''
  const range = sampleRange === 'opening_15' || sampleRange === 'early_30' ? sampleRange : 'full'
  if (range === 'full') return src
  const frac = range === 'opening_15' ? 0.15 : 0.30
  const minFloor = range === 'opening_15' ? 12000 : 15000
  const targetLen = Math.max(Math.min(src.length, minFloor), Math.floor(src.length * frac))
  if (targetLen >= src.length) return src
  let cut = targetLen
  const nl = src.indexOf('\n', cut)
  if (nl >= 0 && nl - cut < 600) cut = nl
  return src.slice(0, cut).trim()
}

export function normalizeTradVariants(text = '') {
  return String(text ?? '')
    .replace(/爲/g, '為')
    .replace(/着/g, '著')
    .replace(/衆/g, '眾')
    .replace(/纔/g, '才')
    .replace(/峯/g, '峰')
    .replace(/羣/g, '群')
    .replace(/僞/g, '偽')
    .replace(/溼/g, '濕')
    .replace(/裏/g, '裡')
}

export function isDirtyAnchorSegment(text = '') {
  const s = String(text ?? '').trim()
  if (!s) return true
  const body = s.replace(/^\[[\u4e00-\u9fff／/]{2,8}\]\s*/, '').trim()
  if (!body) return true
  if (DIRTY_TRANSLATOR_RE.test(body)) return true
  if (DIRTY_META_RE.test(body)) return true
  if (DIRTY_OCR_RE.test(body)) return true
  if (/^\[[^\]\n]{1,120}\]/.test(body) || /\[[^\]\n]{1,120}[。！？!?…，,]\]/.test(body)) return true
  if (/^[^「『“"]*[」』”"]/.test(body)) return true
  if (/^[，、；。！？]/.test(body)) return true
  const pairs = [['「', '」'], ['『', '』'], ['“', '”'], ['（', '）'], ['【', '】']]
  for (const [open, close] of pairs) {
    const o = body.split(open).length - 1
    const c = body.split(close).length - 1
    if (o !== c) return true
  }
  return false
}

export function maskAnchorEntities(text = '', entityNames = [], { toScript = 'trad' } = {}) {
  const src = String(text ?? '')
  if (!src) return ''
  const tagMatch = src.match(/^(\[[^\]]{2,10}\]\s*)/)
  const prefix = tagMatch ? tagMatch[1] : ''
  let body = tagMatch ? src.slice(prefix.length) : src

  const stop = new Set([
    '我們', '我们', '你們', '你们', '他們', '他们', '她們', '她们', '自己', '對方', '对方',
    '眾人', '众人', '大家', '這個', '这个', '那個', '那个', '什麼', '什么', '時候', '时候',
    '事情', '問題', '问题', '地方', '世界', '學校', '学校', '學院', '学院', '魔法', '術式', '术式',
    '少年', '少女', '男子', '女子', '男人', '女人', '青年', '老師', '老师', '同學', '同学',
    '哥哥', '姐姐', '姊姊', '弟弟', '妹妹', '父親', '父亲', '母親', '母亲', '前輩', '前辈',
    '時間', '时间', '工具', '武器', '研究', '軍事', '军事', '調整', '调整', '裝置', '装置',
    '組織', '组织', '企業', '企业', '機構', '机构', '目標', '目标', '方案', '狀況', '状况',
    '理由', '行動', '行动', '敵人', '敌人', '反擊', '反击', '記憶', '记忆', '企圖', '企图',
    '動向', '动向', '能力', '力量', '知識', '知识', '技術', '技术', '自信', '內心', '内心',
    '比賽', '比赛', '冠軍', '冠军', '結果', '结果', '情況', '情况', '過程', '过程', '方式',
    '程度', '範圍', '范围', '標準', '标准', '條件', '条件', '規則', '规则', '制度', '關係', '关系',
    '態度', '态度', '立場', '立场', '意見', '意见', '想法', '意思', '話語', '话语', '聲音', '声音',
    '眼神', '表情', '動作', '动作', '身體', '身体', '繼續', '继续', '開始', '开始', '結束', '结束',
    '完成', '進行', '进行', '決定', '决定', '選擇', '选择', '確認', '确认', '檢查', '检查',
    '觀察', '观察', '思考', '理解', '知道', '明白', '覺得', '觉得', '認為', '认为', '發現', '发现',
    '專賣店', '专卖店', '魔法師', '魔法师', '魔工',
  ])
  const uniqueNames = [...new Set(
    (Array.isArray(entityNames) ? entityNames : [])
      .map((n) => String(n || '').trim())
      .filter((n) => n.length >= 2 && !stop.has(n))
  )].sort((a, b) => b.length - a.length)

  const orgSuffixRe = /(?:高校|高中|學院|学院|大學|大学|協會|协会|支部|委員會|委员会|公會|公会|社團|社团|學校|学校|團隊|团队|軍團|军团|帝國|帝国|王國|王国|王室|部隊|部队|分隊|分队|小隊|小队|教團|教团|基地|研究所|實驗室|实验室|組織|组织|企業|企业|銀行|银行)$/
  const clanPlaceSuffixRe = /(?:家|族|門|门|派|宗|殿|城|鎮|镇|村|館|馆|室|區|区|街|島|岛|國|国|市|府|院|樓|楼|塔|堡|港)$/
  const personRoles = toScript === 'simp'
    ? ['这名青年', '那名少女', '对方', '同行者', '来人', '对手', '另一人', '旁侧那人']
    : ['這名青年', '那名少女', '對方', '同行者', '來人', '對手', '另一人', '旁側那人']

  let roleIdx = 0
  const assigned = new Map()
  for (const name of uniqueNames) {
    if (!body.includes(name)) continue
    const isOrg = orgSuffixRe.test(name)
    const isClanPlace = clanPlaceSuffixRe.test(name) && name.length >= 3
    let placeholder = assigned.get(name)
    if (!placeholder) {
      if (isOrg) {
        placeholder = toScript === 'simp' ? '该机构' : '該機構'
      } else if (isClanPlace) {
        placeholder = toScript === 'simp' ? '该处' : '該處'
      } else {
        placeholder = personRoles[roleIdx % personRoles.length]
        roleIdx += 1
      }
      assigned.set(name, placeholder)
    }
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    let re
    if (/^[A-Za-z]/.test(name)) {
      re = new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'g')
    } else if (!isOrg && !isClanPlace && /^[\u4e00-\u9fff]{2}$/.test(name)) {
      // 2 字中文人名避免誤切複合名詞內部（如「魔工器／調整裝置／魔法師」）
      re = new RegExp(`(?<![魔工調研專機系戰技])${esc}(?![師师器機机具體体學学法式術术力度感性化場场店廠厂路])`, 'g')
    } else {
      re = new RegExp(esc, 'g')
    }
    body = body.replace(re, placeholder)
  }
  const autoOrgRe = /(?<![這那某該每各本其这该])[\u4e00-\u9fff]{2,4}(?:高校|高中|學院|学院|大學|大学|協會|协会)/g
  body = body.replace(autoOrgRe, (match) => {
    if (/^(?:這|那|某|該|每|各|本|其|这|该|整個|整个|所在|所有|他們|她们|我們|我们|其他)/.test(match)) return match
    return toScript === 'simp' ? '该机构' : '該機構'
  })
  return `${prefix}${body}`
}

export function computeL1StyleFingerprint(rawText) {
  const src = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!src) {
    return {
      totalChars: 0,
      dialogueRatio: 0,
      avgSentLen: 0,
      shortSentRatio: 0,
      longSentRatio: 0,
      avgParaSents: 0,
      avgParaLen: 0,
      narrAvgSentLen: 0,
      narrShortSentRatio: 0,
      narrLongSentRatio: 0,
      narrAvgParaSents: 0,
      narrAvgParaLen: 0,
      narrParaP25: 0,
      narrParaP50: 0,
      narrParaP75: 0,
      dialShortSentRatio: 0,
      logicConnPer1k: 0,
      softWrapMergedCount: 0,
      dashPer1k: 0,
      ellipsisPer1k: 0,
      parensPer1k: 0,
      summary: '',
    }
  }
  const totalChars = src.replace(/\s+/g, '').length
  const rawLines = src.split('\n').map((l) => l.trim()).filter(Boolean)
  const bodyLines = rawLines.filter((l) => !CHAPTER_HEADING_RE.test(l))
  const mergedText = mergeSoftWrappedNarration(src)
  const mergedLines = mergedText.split('\n').map((l) => l.trim()).filter((l) => l && !CHAPTER_HEADING_RE.test(l))
  const softWrapMergedCount = Math.max(0, bodyLines.length - mergedLines.length)

  const dialogueLines = mergedLines.filter((l) => isDialogueLine(l))
  const narrationLines = mergedLines.filter((l) => !isDialogueLine(l))
  const dialogueRatio = mergedLines.length ? Math.round((dialogueLines.length / mergedLines.length) * 100) : 0

  const getSentLens = (txt) => String(txt || '')
    .split(/[。！？!?\n]+/)
    .map((s) => s.replace(/[\s「」『』“”"（）()《》…—，、；：,.]/g, '').length)
    .filter((n) => n >= 2)

  const sentLens = getSentLens(src)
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

  // 純敘事（排除獨立對白行並合併軟換行後）
  const narrParaLens = (narrationLines.length ? narrationLines : mergedLines)
    .map((l) => l.replace(/\s+/g, '').length)
    .filter((n) => n > 0)
    .sort((a, b) => a - b)
  const narrAvgParaLen = narrParaLens.length
    ? Math.round(narrParaLens.reduce((a, b) => a + b, 0) / narrParaLens.length)
    : avgParaLen
  const narrParaP25 = calcPercentile(narrParaLens, 0.25)
  const narrParaP50 = calcPercentile(narrParaLens, 0.50)
  const narrParaP75 = calcPercentile(narrParaLens, 0.75)

  const narrSentLens = getSentLens(narrationLines.join('\n'))
  const narrSentCount = narrSentLens.length
  const narrAvgSentLen = narrSentCount
    ? Math.round((narrSentLens.reduce((a, b) => a + b, 0) / narrSentCount) * 10) / 10
    : avgSentLen
  const narrShortSentRatio = narrSentCount
    ? Math.round((narrSentLens.filter((n) => n <= 15).length / narrSentCount) * 100)
    : shortSentRatio
  const narrLongSentRatio = narrSentCount
    ? Math.round((narrSentLens.filter((n) => n >= 50).length / narrSentCount) * 100)
    : longSentRatio
  const narrAvgParaSents = narrationLines.length
    ? Math.round((narrSentCount / narrationLines.length) * 10) / 10
    : avgParaSents

  const dialSentLens = getSentLens(dialogueLines.join('\n'))
  const dialShortSentRatio = dialSentLens.length
    ? Math.round((dialSentLens.filter((n) => n <= 15).length / dialSentLens.length) * 100)
    : 0

  const base1k = Math.max(1, totalChars / 1000)
  const dashCount = (src.match(/——|──/g) || []).length
  const ellipsisCount = (src.match(/……|\.{3,}/g) || []).length
  const parensCount = (src.match(/[（(][^）)\n]{1,40}[）)]/g) || []).length
  const logicCount = (src.match(LOGIC_CONN_RE) || []).length
  const dashPer1k = Math.round((dashCount / base1k) * 10) / 10
  const ellipsisPer1k = Math.round((ellipsisCount / base1k) * 10) / 10
  const parensPer1k = Math.round((parensCount / base1k) * 10) / 10
  const logicConnPer1k = Math.round((logicCount / base1k) * 10) / 10

  const wanLabel = totalChars >= 10000 ? `約 ${(totalChars / 10000).toFixed(1)} 萬字` : `${totalChars} 字`
  const summary = `【客觀語言指紋（${wanLabel}）】對話行佔比 ${dialogueRatio}%｜平均句長 ${avgSentLen} 字｜純敘事短句(<=15字) ${narrShortSentRatio}%（對白短句 ${dialShortSentRatio}%／全篇短句 ${shortSentRatio}%）｜純敘事段均 ${narrAvgParaSents} 句(${narrAvgParaLen}字，P25-P75:${narrParaP25}~${narrParaP75}字)｜全篇長句(>=50字) ${longSentRatio}%｜邏輯連接詞 ${logicConnPer1k}/千字｜破折號 ${dashPer1k}/千字｜省略號 ${ellipsisPer1k}/千字｜括號 ${parensPer1k}/千字`

  return {
    totalChars,
    dialogueRatio,
    avgSentLen,
    shortSentRatio,
    longSentRatio,
    avgParaSents,
    avgParaLen,
    narrAvgSentLen,
    narrShortSentRatio,
    narrLongSentRatio,
    narrAvgParaSents,
    narrAvgParaLen,
    narrParaP25,
    narrParaP50,
    narrParaP75,
    dialShortSentRatio,
    logicConnPer1k,
    softWrapMergedCount,
    dashPer1k,
    ellipsisPer1k,
    parensPer1k,
    summary,
  }
}

export function computeStyleStructuralEvidence(rawText, fp = null) {
  const src = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!src) return ''
  const stats = fp || computeL1StyleFingerprint(src)
  const base1k = Math.max(1, (stats.totalChars || src.replace(/\s+/g, '').length) / 1000)

  const paraVerdict = (stats.narrAvgParaLen >= 42 && stats.narrShortSentRatio <= 40)
    ? '純敘事以中長段推進為主，切勿誤寫成一句一段碎片體'
    : (stats.narrAvgParaLen <= 28 && stats.narrShortSentRatio >= 55)
      ? '純敘事偏短促斷句與留白節奏'
      : '純敘事長短交錯、節奏均衡'

  const dialVerdict = stats.dialogueRatio >= 50
    ? '高頻對白驅動'
    : stats.dialogueRatio >= 30
      ? '敘事對白均衡'
      : '敘事與說明主導'

  const logicVerdict = stats.logicConnPer1k >= 6
    ? '理性分析／邏輯推演傾向明顯'
    : stats.logicConnPer1k >= 2
      ? '自然邏輯銜接'
      : '直覺白描、少用邏輯轉折'

  const mentalHits = (src.match(MENTAL_CUE_RE) || []).length
  const mentalPer1k = Math.round((mentalHits / base1k) * 10) / 10
  const fp1 = (src.match(/我/g) || []).length
  const fp3 = (src.match(/[他她]/g) || []).length
  const povVerdict = fp1 > fp3 * 1.4
    ? '第一人稱獨白／內視角'
    : mentalPer1k >= 3.5
      ? '貼身第三人稱理性剖析'
      : '客觀第三人稱外顯白描'

  const mergedLines = mergeSoftWrappedNarration(src)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !CHAPTER_HEADING_RE.test(l) && !isDialogueLine(l) && !isDirtyAnchorSegment(l))
    .filter((l) => l.length >= 28 && l.length <= 220)
  const samples = []
  let sampleChars = 0
  if (mergedLines.length > 0) {
    const picks = [
      mergedLines[Math.floor(mergedLines.length * 0.15)],
      mergedLines[Math.floor(mergedLines.length * 0.5)],
      mergedLines[Math.floor(mergedLines.length * 0.85)],
    ]
    for (const p of picks) {
      if (!p || samples.includes(p)) continue
      const clipped = p.slice(0, 190)
      if (sampleChars + clipped.length > 580) break
      samples.push(clipped)
      sampleChars += clipped.length
    }
  }

  const lines = [
    '【程式預計算結構證據（0-Token · 請嚴格依據以下實測數據撰寫，勿臆測）】',
    `1. 敘事段落節奏：純敘事段均 ${stats.narrAvgParaLen} 字（P25–P75：${stats.narrParaP25}~${stats.narrParaP75} 字），純敘事短句 ${stats.narrShortSentRatio}% vs 對白短句 ${stats.dialShortSentRatio}%（${paraVerdict}）`,
    `2. 對話與敘事比例：對話行佔 ${stats.dialogueRatio}%（${dialVerdict}）`,
    `3. 邏輯與分析密度：邏輯轉折詞 ${stats.logicConnPer1k}/千字（${logicVerdict}）`,
    `4. 心理與視角線索：內心／分析提示詞 ${mentalPer1k}/千字，偏向「${povVerdict}」`,
    `5. 標點與節奏特徵：破折號 ${stats.dashPer1k}/千字｜省略號 ${stats.ellipsisPer1k}/千字｜括號 ${stats.parensPer1k}/千字`,
  ]
  if (samples.length) {
    lines.push('6. 代表原文摘錄（供句法佐證，勿抄入人名地名）：')
    samples.forEach((smp, i) => lines.push(`   (${i + 1}) ${smp}`))
  }
  return lines.join('\n')
}

export function analyzeAndSampleNovel(rawText, options = {}) {
  const src = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  const maxTotalChars = Math.max(800, Number(options.maxTotalChars) || 4800)
  const sliceCount = Math.max(2, Math.min(8, Number(options.sliceCount) || 6))
  const sampleRange = options.sampleRange === 'opening_15' || options.sampleRange === 'early_30'
    ? options.sampleRange
    : 'full'
  if (!src) {
    return { totalChars: 0, rangeChars: 0, sampleRange, statsSummary: '', excerpt: '', sliceCount: 0, fingerprint: null }
  }

  const totalChars = src.replace(/\s+/g, '').length
  const sampleSrc = sliceTextBySampleRange(src, sampleRange)
  const rangeChars = sampleSrc.replace(/\s+/g, '').length
  // 大檔（>12萬字）取 12 段均勻樣本做統計掃描，避免手機端正規表達式卡頓
  let scanText = sampleSrc
  if (sampleSrc.length > 120000) {
    const step = Math.floor(sampleSrc.length / 12)
    const blocks = []
    for (let i = 0; i < 12; i++) {
      const start = Math.min(sampleSrc.length - 8000, i * step)
      blocks.push(sampleSrc.slice(Math.max(0, start), Math.max(0, start) + 8000))
    }
    scanText = blocks.join('\n')
  }

  const fp = computeL1StyleFingerprint(scanText)
  const rangeLabel = sampleRange === 'opening_15' ? '·前15%開局' : (sampleRange === 'early_30' ? '·前30%' : '')
  const wanLabel = totalChars >= 10000 ? `約 ${(totalChars / 10000).toFixed(1)} 萬字${rangeLabel}` : `${totalChars} 字${rangeLabel}`
  const statsSummary = `【客觀語言指紋（${wanLabel}）】對話行佔比 ${fp.dialogueRatio}%｜平均句長 ${fp.avgSentLen} 字｜純敘事短句(<=15字) ${fp.narrShortSentRatio}%（對白短句 ${fp.dialShortSentRatio}%／全篇短句 ${fp.shortSentRatio}%）｜純敘事段均 ${fp.narrAvgParaSents} 句(${fp.narrAvgParaLen}字，P25-P75:${fp.narrParaP25}~${fp.narrParaP75}字)｜全篇長句(>=50字) ${fp.longSentRatio}%｜邏輯連接詞 ${fp.logicConnPer1k}/千字｜破折號 ${fp.dashPer1k}/千字｜省略號 ${fp.ellipsisPer1k}/千字｜括號 ${fp.parensPer1k}/千字`

  const commonFields = {
    totalChars,
    rangeChars,
    sampleRange,
    dialogueRatio: fp.dialogueRatio,
    avgSentLen: fp.avgSentLen,
    shortSentRatio: fp.shortSentRatio,
    longSentRatio: fp.longSentRatio,
    avgParaSents: fp.avgParaSents,
    avgParaLen: fp.avgParaLen,
    narrAvgSentLen: fp.narrAvgSentLen,
    narrShortSentRatio: fp.narrShortSentRatio,
    narrLongSentRatio: fp.narrLongSentRatio,
    narrAvgParaSents: fp.narrAvgParaSents,
    narrAvgParaLen: fp.narrAvgParaLen,
    narrParaP25: fp.narrParaP25,
    narrParaP50: fp.narrParaP50,
    narrParaP75: fp.narrParaP75,
    dialShortSentRatio: fp.dialShortSentRatio,
    logicConnPer1k: fp.logicConnPer1k,
    dashPer1k: fp.dashPer1k,
    ellipsisPer1k: fp.ellipsisPer1k,
    parensPer1k: fp.parensPer1k,
    fingerprint: fp,
    statsSummary,
  }

  if (sampleSrc.length <= maxTotalChars) {
    return {
      ...commonFields,
      excerpt: sampleSrc,
      sliceCount: 1,
    }
  }

  const perSliceBudget = Math.max(420, Math.floor((maxTotalChars - statsSummary.length - 240) / sliceCount))
  const anchors = Array.from({ length: sliceCount }, (_, i) => 0.08 + (0.8 / Math.max(1, sliceCount - 1)) * i)
  const excerpts = []
  let prevEnd = 0
  for (let i = 0; i < anchors.length; i++) {
    const pct = Math.round(anchors[i] * 100)
    let cursor = Math.max(prevEnd + 80, Math.floor(sampleSrc.length * anchors[i]))
    if (cursor >= sampleSrc.length - 120) break
    const nl = sampleSrc.indexOf('\n', cursor)
    if (nl >= 0 && nl - cursor < 400) cursor = nl + 1

    const chunkLines = []
    let collected = 0
    while (cursor < sampleSrc.length && collected < perSliceBudget) {
      const nextNl = sampleSrc.indexOf('\n', cursor)
      const end = nextNl >= 0 ? nextNl : sampleSrc.length
      const line = sampleSrc.slice(cursor, end).trim()
      cursor = end + 1
      if (!line || CHAPTER_HEADING_RE.test(line)) continue
      // 跳過明顯作者公告／求票／目錄行與譯註髒行
      if (/(?:求月票|求推薦|加更|作者的話|第.{1,6}章\s+\S+$)/.test(line) && line.length < 36) continue
      if (DIRTY_TRANSLATOR_RE.test(line) || DIRTY_META_RE.test(line)) continue
      chunkLines.push(line)
      collected += line.length + 1
    }
    prevEnd = cursor
    if (chunkLines.length) {
      excerpts.push(`--- 採樣片段 ${excerpts.length + 1}（約 ${pct}% 處）---\n${chunkLines.join('\n')}`)
    }
  }

  const excerpt = excerpts.length ? excerpts.join('\n\n') : sampleSrc.slice(0, maxTotalChars)
  return {
    ...commonFields,
    excerpt,
    sliceCount: excerpts.length || 1,
  }
}

const VOICE_NON_NAME_WORDS = new Set([
  '眾人', '众人', '大家', '旁人', '來人', '来人', '對方', '对方', '兩人', '两人', '二人', '三人', '四人', '五人', '幾人', '几人', '數人', '数人',
  '聲音', '声音', '語氣', '语气', '神色', '表情', '眼神', '目光', '心裡', '心里', '心中', '心頭', '心头', '內心', '内心',
  '忽然', '突然', '連忙', '连忙', '趕緊', '赶紧', '急忙', '不禁', '頓時', '顿时', '片刻', '隨即', '随即', '接著', '接着', '然後', '然后', '於是', '于是',
  '此時', '此时', '這時', '这时', '那時', '那时', '當時', '当时', '現在', '现在', '剛才', '刚才', '剛剛', '刚刚',
  '不過', '不过', '然而', '可是', '但是', '雖然', '虽然', '如果', '畢竟', '毕竟', '其實', '其实', '原來', '原来',
  '果然', '顯然', '显然', '終於', '终于', '已經', '已经', '甚至', '幾乎', '几乎', '大概', '也許', '也许', '或許', '或许', '可能', '應該', '应该', '必須', '必须',
  '回答', '回應', '回应', '解釋', '解释', '補充', '补充', '確認', '确认', '說明', '说明', '報告', '报告', '提醒', '警告', '勸說', '劝说', '安慰', '搭話', '搭话', '答話', '答话',
  '因為', '因爲', '因为', '所以', '雖然', '虽然', '但是', '於是', '于是',
  '不用', '不必', '不要', '不能', '不會', '不会', '不敢', '不想', '不是', '並非', '并非', '沒有', '没有', '無法', '无法', '不知', '不解', '當然', '当然', '的確', '的确', '確實', '确实',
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
  '店員', '店员', '服務生', '服务生', '服務員', '服务员', '老闆', '老板', '老闆娘', '老板娘', '司機', '司机', '守衛', '守卫', '保鑣', '保镖',
  '警衛', '警卫', '護士', '护士', '班長', '班长', '男聲', '男声', '女聲', '女声', '陌生人', '中年人', '年輕人', '年轻人', '老頭', '老头',
  '大叔', '大媽', '大妈', '小二', '店小二', '車夫', '车夫', '門衛', '门卫', '侍從', '侍从', '女僕', '女仆', '雜役', '杂役', '長官', '长官',
  '自己', '本身', '彼此', '互相', '雙方', '双方', '他們', '他们', '她們', '她们', '我們', '我们', '你們', '你们',
])

const VOICE_CJK_PARTICLE_RE = /[我你他她它咱誰谁這这那每各某什怎哪的了著着過过是在和與与及或把被讓让給给對对於于其所以但而卻却只便就才又還还很太最更都已沒没]/
const VOICE_NUM_MEASURE_RE = /^[一二三四五六七八九十百千萬兩半][個个位名種种次聲声句步番些點点下邊边旁時时分秒年月日歲岁天百千萬万億亿同起直定般切]/
const VOICE_CJK_LEADING_STOP_RE = /^[兩两半每各幾几多最更太很卻却又也還还再忽突趕赶急微輕轻淡緩缓慢靜静默暗說说問问笑喊叫罵骂嘆叹看盯望聽听雖虽因爲為]/
const VOICE_CJK_TRAILING_STOP_RE = /[說说道問问笑喊叫罵骂嘆叹看盯望聽听話话走跑站坐躺起落推拉伸抬低轉转回點点搖摇皺皱咬抿哼咳喘哭怒驚惊愣怔頓顿停忙急輕轻冷淡慢緩缓靜静默暗連连趕赶忽突]$/
const VOICE_SPEECH_VERBS = '冷笑道|微笑道|輕笑道|轻笑道|苦笑道|大笑道|笑道|低聲道|低声道|輕聲道|轻声道|沉聲道|沉声道|淡淡道|嘆道|叹道|問道|问道|說道|说道|喊道|哼道|應道|应道|回道|開口道|开口道|冷冷道|慢悠悠道|急道|怒道|叫道|罵道|骂道|嚷道|嘟囔道|咕噥道|咕哝道|反問道|反问道|追問道|追问道|插嘴道|接話道|接话道|點頭道|点头道|搖頭道|摇头道|皺眉道|皱眉道|挑眉道|嘆氣道|叹气道|開口說|开口说|低聲說|低声说|輕聲說|轻声说|笑著說|笑着说|冷冷說|冷冷说|淡淡說|淡淡说|忙說|忙说|急說|急说|說|说|道|問|问|答|回|喊|嚷|叫|罵|骂|喝|嘆|叹|哼|笑|嘟囔|咕噥|咕哝|反問|反问|追問|追问|插嘴|接話|接话|低聲|低声|輕聲|轻声|沉聲|沉声|開口|开口|提醒|打斷|打断|補了一句|补了一句|接了一句|回了一句|回答|回應|回应|解釋|解释|補充|补充'
const VOICE_POST_VERBS = '冷笑|微笑|輕笑|轻笑|苦笑|笑|低聲|低声|輕聲|轻声|沉聲|沉声|淡淡|冷冷|說|说|道|問|问|答|回|喊|嘆|叹|哼|開口|开口|回答|回應|回应|解釋|解释|補充|补充'

/**
 * 掃描全書（或長篇均勻 24 窗口）中的對白歸屬與人物提及分布，依「對話次數 + 提及數 + 跨章節跨度 + 卡片專名加權」由高到低排行核心角色。
 */
export function rankFrequentDialogueCharacters(rawText, options = {}) {
  const fullSrc = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!fullSrc) return []
  const sampleRange = options.sampleRange === 'opening_15' || options.sampleRange === 'early_30'
    ? options.sampleRange
    : 'full'
  const src = sliceTextBySampleRange(fullSrc, sampleRange)
  if (!src) return []
  const maxCharacters = Math.max(1, Math.min(40, Number(options.maxCharacters) || 16))
  const maxSamplesPerChar = Math.max(2, Math.min(6, Number(options.maxSamples) || 6))
  const knownMap = new Map()
  for (const kn of Array.isArray(options.knownNames) ? options.knownNames : []) {
    const clean = String(kn ?? '').trim()
    if (clean.length >= 2) knownMap.set(clean.toLowerCase(), clean)
  }

  const isValidSpeakerName = (rawName) => {
    const name = String(rawName ?? '').trim()
    if (!name || name.length < 2) return ''
    const knownHit = knownMap.get(name.toLowerCase())
    if (knownHit) return knownHit
    if (/^[A-Za-z]/.test(name)) {
      if (!/^[A-Z][a-zA-Z'-]{1,18}$/.test(name)) return ''
      if (CARD_ENGLISH_STOPWORDS.has(name.toUpperCase())) return ''
      return name
    }
    if (!/^[\u4e00-\u9fff]{2,5}$/.test(name)) return ''
    if (VOICE_NON_NAME_WORDS.has(name)) return ''
    if (VOICE_CJK_PARTICLE_RE.test(name)) return ''
    if (VOICE_NUM_MEASURE_RE.test(name)) return ''
    if (VOICE_CJK_LEADING_STOP_RE.test(name)) return ''
    if (VOICE_CJK_TRAILING_STOP_RE.test(name)) return ''
    return name
  }

  // 分割掃描區塊（<3000字整段掃描不切斷句子；<=60萬字按換行對齊切分為最多12段；>60萬字取24個均勻窗口）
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
    const winCount = 24
    const winSize = 18000
    for (let i = 0; i < winCount; i++) {
      const frac = 0.02 + (0.96 / (winCount - 1)) * i
      let start = Math.max(0, Math.min(src.length - winSize, Math.floor(src.length * frac)))
      const nl = src.indexOf('\n', start)
      if (nl >= 0 && nl - start < 400) start = nl + 1
      const segIdx = Math.min(11, Math.floor((i / winCount) * 12))
      chunks.push({ segIdx, text: src.slice(start, start + winSize) })
    }
  }

  const nameTokenPat = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,5}?)'
  const preQuoteRe = new RegExp(`(?:^|[\\n。！？!?…；;：:，,「」『』“”"\\s])${nameTokenPat}(?:${VOICE_SPEECH_VERBS})[：:，,]?\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
  const postQuoteRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])[ \\t]*${nameTokenPat}(?:${VOICE_POST_VERBS})`, 'g')
  const colonRe = new RegExp(`(?:^|\\n)\\s*${nameTokenPat}\\s*[：:]\\s*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')
  const crossNamePat = '([A-Z][a-zA-Z\'-]{1,18}|[\\u4e00-\\u9fff]{2,3})'
  const crossCues = '語氣|语气|也|則|则|卻|却|並|并|立刻|馬上|立即|連忙|连忙|微微|輕輕|轻轻|慢慢|冷冷|淡淡|笑著|笑着|苦笑|點頭|点头|搖頭|摇头|看著|看着|望著|望着|盯著|盯着|轉頭|转头|回頭|回头|低聲|低声|輕聲|轻声|開口|开口|回答|回應|回应|解釋|解释|補充|补充|反問|反问|追問|追问|說|说|問|问|道|笑|嘆|叹|哼|喊|叫|露|皺|皱|抿|蹙|對|对|向|朝'
  const crossPostRe = new RegExp(`([「『“"][^」』”"\\n]{2,140}[」』”"])\\n+[ \\t]*${crossNamePat}(?:${crossCues})(?![^\\n]*[「“"])`, 'g')
  const crossPreRe = new RegExp(`(?:^|\\n)[ \\t]*${crossNamePat}(?:${crossCues})[^。！？「“"\\n]{0,28}[。：:，,]?\\n+[ \\t]*([「『“"][^」』”"\\n]{2,140}[」』”"])`, 'g')

  const stats = new Map() // canonicalName -> { name, dialogueCount, segs: Set, directSamples: [], samples: [], shortSamples: [], sampleSegs: Set }
  const ensureEntry = (name) => {
    if (!stats.has(name)) {
      stats.set(name, { name, dialogueCount: 0, segs: new Set(), directSamples: [], samples: [], shortSamples: [], sampleSegs: new Set() })
    }
    return stats.get(name)
  }
  const isInformativeQuote = (q) => {
    const core = String(q || '').replace(/[\s「」『』“”"…—，、；：。！？,.!?]/g, '')
    return core.length >= 8 && core.length <= 85
  }
  const addHit = (rawName, quoteText, segIdx, isDirect = false) => {
    const canonical = isValidSpeakerName(rawName)
    if (!canonical) return
    const entry = ensureEntry(canonical)
    entry.dialogueCount += 1
    entry.segs.add(segIdx)
    const cleanQuote = String(quoteText || '').replace(/\s+/g, ' ').trim().slice(0, 100)
    if (!cleanQuote) return
    if (isInformativeQuote(cleanQuote)) {
      if (isDirect && entry.directSamples.length < maxSamplesPerChar && !entry.directSamples.includes(cleanQuote)) {
        entry.directSamples.push(cleanQuote)
      }
      if (entry.samples.length < maxSamplesPerChar && !entry.samples.includes(cleanQuote)) {
        if (entry.samples.length === 0 || !entry.sampleSegs.has(segIdx)) {
          entry.samples.push(cleanQuote)
          entry.sampleSegs.add(segIdx)
        }
      }
    } else if (entry.shortSamples.length < 2 && !entry.shortSamples.includes(cleanQuote)) {
      entry.shortSamples.push(cleanQuote)
    }
  }

  for (const ch of chunks) {
    let m
    preQuoteRe.lastIndex = 0
    while ((m = preQuoteRe.exec(ch.text)) !== null) {
      addHit(m[1], m[2], ch.segIdx, true)
    }
    postQuoteRe.lastIndex = 0
    while ((m = postQuoteRe.exec(ch.text)) !== null) {
      addHit(m[2], m[1], ch.segIdx, true)
    }
    colonRe.lastIndex = 0
    while ((m = colonRe.exec(ch.text)) !== null) {
      addHit(m[1], m[2], ch.segIdx, true)
    }
    crossPostRe.lastIndex = 0
    while ((m = crossPostRe.exec(ch.text)) !== null) {
      addHit(m[2], m[1], ch.segIdx, false)
    }
    crossPreRe.lastIndex = 0
    while ((m = crossPreRe.exec(ch.text)) !== null) {
      addHit(m[1], m[2], ch.segIdx, false)
    }
  }

  // 補錄遺漏的代表原話（同區段補滿 maxSamplesPerChar 句，優先長且有資訊的台詞）
  for (const ch of chunks) {
    for (const [re, nameIdx, quoteIdx, isDirect] of [[preQuoteRe, 1, 2, true], [postQuoteRe, 2, 1, true], [crossPostRe, 2, 1, false], [crossPreRe, 1, 2, false]]) {
      re.lastIndex = 0
      let m
      while ((m = re.exec(ch.text)) !== null) {
        const canonical = isValidSpeakerName(m[nameIdx])
        if (!canonical) continue
        const entry = stats.get(canonical)
        if (!entry || entry.samples.length >= maxSamplesPerChar) continue
        const cleanQuote = String(m[quoteIdx] || '').replace(/\s+/g, ' ').trim().slice(0, 100)
        if (cleanQuote && isInformativeQuote(cleanQuote)) {
          if (isDirect && entry.directSamples.length < maxSamplesPerChar && !entry.directSamples.includes(cleanQuote)) {
            entry.directSamples.push(cleanQuote)
          }
          if (!entry.samples.includes(cleanQuote)) entry.samples.push(cleanQuote)
        }
      }
    }
  }

  const mergeEntrySamples = (target, donor) => {
    for (const smp of (donor.directSamples || [])) {
      if (target.directSamples.length < maxSamplesPerChar && !target.directSamples.includes(smp)) target.directSamples.push(smp)
    }
    for (const smp of donor.samples) {
      if (target.samples.length < maxSamplesPerChar && !target.samples.includes(smp)) target.samples.push(smp)
    }
    for (const smp of donor.shortSamples) {
      if (target.shortSamples.length < 2 && !target.shortSamples.includes(smp)) target.shortSamples.push(smp)
    }
  }

  // 尾字助詞殘留歸併（如「哲也也」併入「哲也」）
  for (const [nm, ent] of Array.from(stats.entries())) {
    if (!/^[\u4e00-\u9fff]{3,5}$/.test(nm)) continue
    if (!/[也則则卻却]$/.test(nm)) continue
    const baseName = nm.slice(0, -1)
    const base = stats.get(baseName)
    if (!base) continue
    base.dialogueCount += ent.dialogueCount
    for (const s of ent.segs) base.segs.add(s)
    mergeEntrySamples(base, ent)
    stats.delete(nm)
  }

  // 子串／簡稱歸併：2 字簡稱（如「清遠」）併入同書高頻 3–5 字全名（如「林清遠」）
  const cjkLong = Array.from(stats.values())
    .filter((e) => /^[\u4e00-\u9fff]{3,5}$/.test(e.name))
    .sort((a, b) => b.name.length - a.name.length || b.dialogueCount - a.dialogueCount)
  const cjkShort = Array.from(stats.values())
    .filter((e) => /^[\u4e00-\u9fff]{2}$/.test(e.name))
  for (const sh of cjkShort) {
    const parent = cjkLong.find((lg) => lg.name.includes(sh.name) && lg.dialogueCount >= Math.max(2, sh.dialogueCount * 0.25))
    if (!parent) continue
    parent.dialogueCount += sh.dialogueCount
    for (const s of sh.segs) parent.segs.add(s)
    mergeEntrySamples(parent, sh)
    stats.delete(sh.name)
  }

  // 取前 64 名候選（加上 knownNames 有對白命中者），計算全書提及數與區段跨度
  const prelim = Array.from(stats.values())
    .sort((a, b) => b.segs.size - a.segs.size || b.dialogueCount - a.dialogueCount)
  const topPool = prelim.slice(0, 64)
  const topSet = new Set(topPool.map((x) => x.name))
  for (const item of prelim.slice(64)) {
    if (knownMap.has(item.name.toLowerCase()) && item.dialogueCount >= 1) {
      topPool.push(item)
      topSet.add(item.name)
    }
  }

  const results = []
  const isLongBook = src.length >= 6000
  const isVeryLongBook = src.length >= 15000
  for (const item of topPool) {
    const esc = item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = /^[A-Za-z]/.test(item.name)
      ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'g')
      : new RegExp(esc, 'g')
    let mentionCount = 0
    const spreadSegs = new Set(item.segs)
    for (const ch of chunks) {
      const m = ch.text.match(re)
      if (m && m.length > 0) {
        mentionCount += m.length
        spreadSegs.add(ch.segIdx)
      }
    }
    const spreadCount = spreadSegs.size
    const isCardKnown = knownMap.has(item.name.toLowerCase())
    if (isLongBook && !isCardKnown && !(item.dialogueCount >= 2 || (item.dialogueCount >= 1 && mentionCount >= 6 && spreadCount >= 2))) {
      continue
    }
    // 長篇過濾單章龍套 NPC：非卡片已知且只出現於 1 個區段、對白少於 8 句者直接剔除
    if (isVeryLongBook && !isCardKnown && spreadCount <= 1 && item.dialogueCount < 8) {
      continue
    }
    const singleSegPenalty = (isVeryLongBook && spreadCount <= 1 && !isCardKnown) ? 0.35 : 1.0
    const spreadBonus = spreadCount >= 3 ? spreadCount * 22 : spreadCount * 10
    const cardBonus = isCardKnown ? 120 : 0
    const score = Math.round(
      (item.dialogueCount * 3 + Math.min(mentionCount, item.dialogueCount * 5 + 45) + spreadBonus) * singleSegPenalty
      + cardBonus
    )
    const prioritizedSamples = [...new Set([...(item.directSamples || []), ...item.samples])]
    const finalSamples = prioritizedSamples.length > 0 ? prioritizedSamples.slice(0, maxSamplesPerChar) : item.shortSamples.slice(0, 2)
    results.push({
      name: item.name,
      dialogueCount: item.dialogueCount,
      mentionCount,
      spreadCount,
      isCardKnown,
      score,
      samples: finalSamples,
    })
  }

  return results
    .sort((a, b) => b.score - a.score || b.spreadCount - a.spreadCount || b.dialogueCount - a.dialogueCount || b.mentionCount - a.mentionCount || a.name.localeCompare(b.name))
    .slice(0, maxCharacters)
}

/**
 * 將全書高頻出場角色排行格式化為提供給模型萃取多角色語言基因的提示區塊。
 */
export function formatFrequentCharactersForPrompt(ranked = [], options = {}) {
  const list = Array.isArray(ranked) ? ranked : []
  if (!list.length) return ''
  const maxChars = Math.max(400, Number(options.maxChars) || 9000)
  const lines = ['【全書高頻出場角色排行與代表對白（依跨章節重要度＋卡片專名加權排序，請優先萃取核心角色並剔除路人 NPC）】']
  let curLen = lines[0].length
  for (let i = 0; i < list.length; i++) {
    const r = list[i]
    if (!r?.name) continue
    const badge = r.isCardKnown ? '[卡片角色] ' : ''
    const samplePart = Array.isArray(r.samples) && r.samples.length
      ? `｜原話：${r.samples.slice(0, 6).join('／')}`
      : ''
    const line = `${i + 1}. ${badge}${r.name}（對話 ${r.dialogueCount} 次｜提及 ${r.mentionCount} 次｜跨 ${r.spreadCount}/12 區段）${samplePart}`
    if (curLen + line.length + 1 > maxChars && lines.length > 1) break
    lines.push(line)
    curLen += line.length + 1
  }
  return lines.length > 1 ? lines.join('\n') : ''
}

// ── 14. 文風白名單等長掩碼（取自 dsh-novel-forge style-whitelist.js，純本地 0 Token） ──

export const WHITELIST_MASK_CHAR = '\u0000'

export function parseWhitelistLines(raw = '') {
  const lines = String(raw ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('//'))
  return [...new Set(lines)].sort((a, b) => b.length - a.length)
}

export function maskWhitelistSpans(text, literals = []) {
  const src = String(text ?? '')
  const lit = (Array.isArray(literals) ? literals : parseWhitelistLines(literals))
    .map((s) => String(s ?? '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  if (!src || !lit.length) return { text: src, maskedSpans: [], maskedChars: 0 }

  const masked = new Array(src.length).fill(false)
  const maskedSpans = []
  for (const w of lit) {
    for (let at = src.indexOf(w); at !== -1; at = src.indexOf(w, at + w.length)) {
      let overlapped = false
      for (let i = at; i < at + w.length; i++) {
        if (masked[i]) {
          overlapped = true
          break
        }
      }
      if (overlapped) continue
      for (let i = at; i < at + w.length; i++) masked[i] = true
      maskedSpans.push({ start: at, length: w.length, literal: w })
    }
  }
  if (!maskedSpans.length) return { text: src, maskedSpans: [], maskedChars: 0 }
  let out = ''
  let maskedChars = 0
  for (let i = 0; i < src.length; i++) {
    if (masked[i]) {
      out += WHITELIST_MASK_CHAR
      maskedChars += 1
    } else {
      out += src[i]
    }
  }
  return { text: out, maskedSpans, maskedChars }
}

// ── 15. 全通用無詞表高頻意象抽取（純本地 0 Token · 自動避開人物／戰隊／帳號等專有名詞） ──

const IMAGERY_STOP_CHARS = new Set(
  '的了着著是在有個一不很都也就還还們们這这那我你他她它和與及或把被讓让給给對从從向到於之其所以但而上下裡里中去來過說问問看想能會要得把卻却又再剛才'.split('')
)

const IMAGERY_COMMON_WORDS = new Set([
  '沒有', '没有', '已經', '已经', '忽然', '突然', '似乎', '彷彿', '仿佛', '自己', '對方', '对方',
  '兩人', '两人', '眾人', '众人', '彼此', '時候', '时候', '片刻', '半晌', '眼前', '面前', '身後', '身后',
  '身邊', '身边', '手裡', '手里', '手中', '眼神', '目光', '神色', '動作', '动作', '聲音', '声音',
  '空氣', '空气', '視線', '视线', '房間', '房间', '門口', '门口', '旁邊', '旁边', '裡面', '里面',
  '外面', '現在', '现在', '剛才', '刚才', '這裡', '这里', '那裡', '那里', '什麼', '什么', '怎麼', '怎么',
  '戰隊', '战队', '公會', '公会', '帳號', '账号', '技能', '比賽', '比赛', '選手', '选手', '隊員', '队员',
])

export function extractDynamicImagery(text, { minLen = 2, maxLen = 4, minCount = 3, limit = 5, excludeTerms = [] } = {}) {
  const src = String(text ?? '')
  const narration = src
    .split('\n')
    .filter((l) => !/[「『“"]/.test(l))
    .join('\n')
  const totalHanzi = (narration.match(/[\u4e00-\u9fff]/g) || []).length
  if (totalHanzi < 60) return {}

  const autoExcluded = detectLikelyProperNouns(src)
  const allExcluded = [...new Set([...(Array.isArray(excludeTerms) ? excludeTerms : []), ...autoExcluded])]

  // 按標點與換行切成獨立漢字片段，避免跨句拼接造出偽 N-gram
  const runs = narration.split(/[^\u4e00-\u9fff]+/).filter((r) => r.length >= minLen)
  const counts = new Map()
  for (const run of runs) {
    for (let len = Math.min(maxLen, run.length); len >= minLen; len--) {
      for (let i = 0; i <= run.length - len; i++) {
        const term = run.slice(i, i + len)
        if (IMAGERY_COMMON_WORDS.has(term)) continue
        let bad = false
        for (const ch of term) {
          if (IMAGERY_STOP_CHARS.has(ch)) {
            bad = true
            break
          }
        }
        if (bad) continue
        if (isCooldownExcludedTerm(term, allExcluded)) continue
        counts.set(term, (counts.get(term) || 0) + 1)
      }
    }
  }

  const hits = Array.from(counts.entries())
    .filter(([, c]) => c >= minCount)
    .sort((a, b) => (b[1] - a[1]) || (b[0].length - a[0].length))

  // 若長詞已計入，避免把它的純子串重複放進冷卻池
  const kept = {}
  const keptTerms = []
  for (const [term, c] of hits) {
    if (keptTerms.some((k) => k.includes(term))) continue
    kept[term] = c
    keptTerms.push(term)
    if (keptTerms.length >= limit) break
  }
  return kept
}

// ── 16. 寫作範例輪轉庫自動提取與場景感知確定性輪轉（v1.39 借鑑 writing-dna-skill 場景匹配） ──

export const SCENE_TAG_MAP = Object.freeze({
  dialogue: '對白交鋒',
  action: '動作緊張',
  tension: '心理張力',
  intimate: '情感親密',
  atmosphere: '環境氛圍',
  daily: '日常過場',
  conflict: '衝突對峙',
  monologue: '獨白轉場',
})

const SCENE_TAG_REVERSE = Object.freeze({
  對白交鋒: 'dialogue',
  对白交锋: 'dialogue',
  動作緊張: 'action',
  动作紧张: 'action',
  動作戰鬥: 'action',
  动作战斗: 'action',
  心理張力: 'tension',
  心理张力: 'tension',
  心理暗湧: 'tension',
  心理暗涌: 'tension',
  情感親密: 'intimate',
  情感亲密: 'intimate',
  情感互動: 'intimate',
  情感互动: 'intimate',
  環境氛圍: 'atmosphere',
  环境氛围: 'atmosphere',
  環境描寫: 'atmosphere',
  环境描写: 'atmosphere',
  日常過場: 'daily',
  日常过场: 'daily',
  衝突對峙: 'conflict',
  冲突对峙: 'conflict',
  獨白轉場: 'monologue',
  独白转场: 'monologue',
  '獨白／敘事轉場': 'monologue',
  '独白／叙事转场': 'monologue',
  敘事轉場: 'monologue',
  叙事转场: 'monologue',
})

const SCENE_KEYS = Object.freeze([
  'dialogue', 'action', 'tension', 'intimate', 'atmosphere', 'daily', 'conflict', 'monologue',
])

const SCENE_NEIGHBORS = Object.freeze({
  dialogue: ['conflict', 'daily', 'intimate'],
  action: ['conflict', 'tension', 'atmosphere'],
  tension: ['conflict', 'monologue', 'atmosphere'],
  intimate: ['tension', 'dialogue', 'daily'],
  atmosphere: ['daily', 'monologue', 'tension'],
  daily: ['atmosphere', 'dialogue', 'monologue'],
  conflict: ['dialogue', 'tension', 'action'],
  monologue: ['tension', 'atmosphere', 'daily'],
})

const SCENE_ACTION_RE = /撲|扑|踹|撞|閃避|闪避|揮|挥|砸|扣住|抽出|衝|冲|抓起|逼近|翻身|甩開|甩开|刺|劈|截住|壓制|压制|掀翻|搶先|抢先|升空|發動|发动|啟動|启动|釋放|释放|展開|展开|射出|斬|斩|擊|击|擋|挡|格擋|格挡|防禦|防御|反擊|反击|突進|突进|加速|急停|躍起|跃起|翻滾|翻滚|爆裂|轟|轰|震盪|震荡|凍結|冻结|燃燒|燃烧|分解|瞄準|瞄准|扣下|扳機|扳机|拔出|疾馳|疾驰|飛射|飞射|衝擊|冲击|彈開|弹开|劈開|劈开|擊碎|击碎|逼退|切斷|切断|襲來|袭来/g
const SCENE_TENSION_RE = /冷笑|沉默|對峙|对峙|心頭|心头|不安|壓抑|压抑|暗處|暗处|陰影|阴影|僵住|試探|试探|威脅|威胁|警覺|警觉|凝重|遲疑|迟疑|寒意|屏息|盯著|盯着|思緒|思绪|合理化|動搖|动摇|戒備|戒备|警戒|殺意|杀意|敵意|敌意|緊張|紧张|焦躁|緊繃|紧绷|心悸|窒息|僵硬|凝視|凝视|審視|审视|猜忌|懷疑|怀疑|疑慮|疑虑|隱瞞|隐瞒|破綻|破绽|危機|危机|陷阱|算計|算计|陰謀|阴谋|暗流|沉重|寂靜|寂静|心跳|眉頭緊鎖|眉头紧锁/g
const SCENE_INTIMATE_RE = /擁抱|拥抱|抱住|抱緊|抱紧|貼近|贴近|體溫|体温|耳畔|耳邊|耳边|輕撫|轻抚|親吻|亲吻|吻住|臉紅|脸红|泛紅|泛红|耳根|發燙|发烫|悸動|悸动|依偎|掌心相貼|牽手|牵手|握住手|十指|低聲哄|低声哄|溫柔|温柔|靠在肩|懷裡|怀里|曖昧|暧昧|羞澀|羞涩/g
const SCENE_ATMOSPHERE_RE = /月色|夜色|雨霧|雨雾|細雨|细雨|微風|微风|斜陽|斜阳|夕陽|夕阳|暮色|晨曦|黎明|燭火|烛火|燈影|灯影|青石|長廊|长廊|樹影|树影|氣味|气味|潮氣|潮气|薄霧|薄雾|落葉|落叶|星光|窗欞|窗棂|霓虹|巷口|煙雨|烟雨|寒風|寒风|雨聲|雨声|鐘聲|钟声|雪花|霓光|光斑|斑駁|斑驳|寂寥|簷下|檐下/g
const SCENE_CONFLICT_RE = /質問|质问|冷斥|反駁|反驳|怒斥|撕破臉|撕破脸|逼問|逼问|威脅|威胁|對峙|对峙|針鋒相對|针锋相对|劍拔弩張|剑拔弩张|拍案|翻臉|翻脸|打斷|打断|斥責|斥责|揭穿|交涉|壓迫|压迫|討價還價|讨价还价|冷哼|厲聲|厉声|咬牙|怒意|爭執|争执|詰問|诘问|怒目|呵斥/g
const SCENE_MONOLOGUE_RE = /回想起|想起|思忖|暗想|自語|自语|心裡明白|心里明白|這才想起|这才想起|恍惚間|恍惚间|記憶裡|记忆里|歲月|岁月|往事|思緒|思绪|獨自|独自|良久|怔怔|沉思|過往|过往|那些年|曾經|曾经|盤算|盘算|暗自|獨處|独处|久久|恍神|思索/g

export function classifyAnchorSceneDetail(text) {
  const s = String(text ?? '').trim()
  if (!s) return { scene: 'daily', confidence: 'low', topHits: 0, runnerUpHits: 0, isDialogueHeavy: false }
  const lines = s.split('\n').map((l) => l.trim()).filter(Boolean)
  const dialLines = lines.filter((l) => /^[「『“"‘']/.test(l) || /[」』”"]\s*$/.test(l)).length
  const spokenSegments = (s.match(/[「“"][^」”"\n]{5,}[」”"]|^[『][^』\n]{5,}[』]/gm) || []).length
  const hanziCount = (s.match(/[\u4e00-\u9fff]/g) || []).length
  const actionHits = new Set(s.match(SCENE_ACTION_RE) || []).size
  const tensionHits = new Set(s.match(SCENE_TENSION_RE) || []).size
  const intimateHits = new Set(s.match(SCENE_INTIMATE_RE) || []).size
  const atmosphereHits = new Set(s.match(SCENE_ATMOSPHERE_RE) || []).size
  const conflictHits = new Set(s.match(SCENE_CONFLICT_RE) || []).size
  const monologueHits = new Set(s.match(SCENE_MONOLOGUE_RE) || []).size
  const isDialogueHeavy = (lines.length && (dialLines / lines.length) >= 0.45) || (spokenSegments >= 2 && hanziCount <= 260)

  const hitMap = {
    action: actionHits,
    tension: tensionHits,
    intimate: intimateHits,
    atmosphere: atmosphereHits,
    conflict: conflictHits,
    monologue: monologueHits,
  }

  let scene = 'daily'
  if (isDialogueHeavy) {
    if (conflictHits >= 2 || (conflictHits >= 1 && tensionHits >= 2)) scene = 'conflict'
    else if (intimateHits >= 2) scene = 'intimate'
    else scene = 'dialogue'
  } else if (actionHits >= 2) {
    scene = 'action'
  } else if (conflictHits >= 2) {
    scene = 'conflict'
  } else if (intimateHits >= 2) {
    scene = 'intimate'
  } else if (tensionHits >= 2) {
    scene = 'tension'
  } else if (atmosphereHits >= 3) {
    scene = 'atmosphere'
  } else if (monologueHits >= 2) {
    scene = 'monologue'
  }

  if (scene === 'daily') {
    return { scene: 'daily', confidence: 'low', topHits: 0, runnerUpHits: 0, isDialogueHeavy: Boolean(isDialogueHeavy) }
  }

  if (scene === 'dialogue') {
    const runnerUpHits = Math.max(actionHits, tensionHits, intimateHits, atmosphereHits, conflictHits, monologueHits)
    const high = Boolean(isDialogueHeavy) && spokenSegments >= 2 && conflictHits === 0 && intimateHits === 0
    return {
      scene,
      confidence: high ? 'high' : 'medium',
      topHits: Math.max(spokenSegments, dialLines),
      runnerUpHits,
      isDialogueHeavy: true,
    }
  }

  const topHits = hitMap[scene] || 0
  let runnerUpHits = 0
  for (const [k, v] of Object.entries(hitMap)) {
    if (k !== scene && v > runnerUpHits) runnerUpHits = v
  }
  const high = topHits >= 3 && (topHits - runnerUpHits) >= 2
  return {
    scene,
    confidence: high ? 'high' : 'medium',
    topHits,
    runnerUpHits,
    isDialogueHeavy: Boolean(isDialogueHeavy),
  }
}

export function classifyAnchorScene(text) {
  return classifyAnchorSceneDetail(text).scene
}

function buildAnchorCandidatesInternal(rawText, options = {}) {
  const fullSrc = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!fullSrc) return []
  const sampleRange = options?.sampleRange === 'opening_15' || options?.sampleRange === 'early_30'
    ? options.sampleRange
    : 'full'
  const statsOut = (options && options.statsOut && typeof options.statsOut === 'object') ? options.statsOut : null
  const src = sliceTextBySampleRange(fullSrc, sampleRange)
  if (!src) return []
  const chunks = []
  if (src.length > 120000) {
    const winCount = src.length > 400000 ? 32 : 24
    const winSize = 18000
    for (let i = 0; i < winCount; i++) {
      const frac = 0.02 + (0.96 / (winCount - 1)) * i
      let start = Math.max(0, Math.min(src.length - winSize, Math.floor(src.length * frac)))
      const nl = src.indexOf('\n', start)
      if (nl >= 0 && nl - start < 400) start = nl + 1
      chunks.push({ segIdx: i, text: src.slice(start, start + winSize) })
    }
  } else if (/^---\s*採樣片段/m.test(src)) {
    const parts = src.split(/\n---\s*採樣片段[^\n]*---\n/).filter(Boolean)
    parts.forEach((part, idx) => chunks.push({ segIdx: idx, text: part }))
  } else {
    chunks.push({ segIdx: 0, text: src })
  }

  const isBalancedQuotes = (text) => (text.match(/「/g) || []).length === (text.match(/」/g) || []).length
    && (text.match(/『/g) || []).length === (text.match(/』/g) || []).length
    && (text.match(/“/g) || []).length === (text.match(/”/g) || []).length

  const sceneStrength = (p, scene, quotes) => {
    if (scene === 'action') return new Set(p.match(SCENE_ACTION_RE) || []).size
    if (scene === 'conflict') return new Set(p.match(SCENE_CONFLICT_RE) || []).size * 2 + new Set(p.match(SCENE_TENSION_RE) || []).size
    if (scene === 'intimate') return new Set(p.match(SCENE_INTIMATE_RE) || []).size * 2
    if (scene === 'atmosphere') return new Set(p.match(SCENE_ATMOSPHERE_RE) || []).size
    if (scene === 'monologue') return new Set(p.match(SCENE_MONOLOGUE_RE) || []).size * 2
    if (scene === 'tension') return new Set(p.match(SCENE_TENSION_RE) || []).size
    if (scene === 'dialogue') return quotes
    return 0
  }

  const collectCandidates = (minLen, maxLen) => {
    const out = []
    for (const ch of chunks) {
      const mergedChunk = mergeSoftWrappedNarration(ch.text)
      const paras = mergedChunk
        .split(/\n+/)
        .map((p) => p.trim())
        .filter((p) => p && !CHAPTER_HEADING_RE.test(p))
        .filter((p) => !/(?:求月票|求推薦|加更|作者的話)/.test(p))
        .filter((p) => !/^(?:【客觀語言指紋|---\s*採樣片段|===|角色介紹|簡介)/.test(p))

      for (const p of paras) {
        const len = p.replace(/\s+/g, '').length
        if (len < minLen || len > maxLen) continue
        if (isDirtyAnchorSegment(p)) {
          if (statsOut) statsOut.filteredDirtyCount = (statsOut.filteredDirtyCount || 0) + 1
          continue
        }
        const quotes = (p.match(/[「“"][^」”"\n]{5,}[」”"]/g) || []).length
        const scene = classifyAnchorScene(p)
        const strength = sceneStrength(p, scene, quotes)
        out.push({
          kind: quotes >= 2 ? 'dialogue' : 'narration',
          scene,
          segIdx: ch.segIdx,
          text: p,
          score: strength * 30 - Math.abs(len - 135),
        })
      }

      for (let i = 0; i < paras.length; i++) {
        const first = paras[i]
        if (!/^[「『“"]/.test(first)) continue
        const buf = [first]
        let len = first.replace(/\s+/g, '').length
        let dCount = 1
        let j = i + 1
        while (j < paras.length && buf.length < 6 && len < 240) {
          const nxt = paras[j]
          const nLen = nxt.replace(/\s+/g, '').length
          if (len + nLen > 270) break
          const isD = isDialogueLine(nxt)
          if (!isD && (dCount >= 2 || nLen > 75)) break
          buf.push(nxt)
          len += nLen
          if (isD) dCount += 1
          j += 1
          if (dCount >= 2 && len >= 85 && len <= 240 && isD && /[」』”"]$/.test(nxt)) break
        }
        if (dCount >= 2 && len >= Math.max(45, minLen) && len <= 270 && /[」』”"。！？…]$/.test(buf[buf.length - 1])) {
          const joined = buf.join('\n')
          if (!isBalancedQuotes(joined)) continue
          if (isDirtyAnchorSegment(joined)) {
            if (statsOut) statsOut.filteredDirtyCount = (statsOut.filteredDirtyCount || 0) + 1
            continue
          }
          const scene = classifyAnchorScene(joined)
          const resolvedScene = (scene === 'conflict' || scene === 'intimate') ? scene : 'dialogue'
          out.push({
            kind: 'dialogue',
            scene: resolvedScene,
            segIdx: ch.segIdx,
            text: joined,
            score: 90 + dCount * 25 + (resolvedScene !== 'dialogue' ? 20 : 0) - Math.abs(len - 145),
          })
        }
      }
    }
    return out
  }

  let cands = collectCandidates(55, 280)
  if (cands.length < 4) cands = collectCandidates(35, 300)
  return cands
}

/**
 * 產出涵蓋 8 大場景的高品質寫作範例候選池（預設每場景最多 10 段、總數上限 80 段），供 AI 精選。
 */
export function collectSceneAnchorPool(rawText, { perScene = 10, maxTotal = 80, tagScene = true, sampleRange = 'full', statsOut = null } = {}) {
  const cands = buildAnchorCandidatesInternal(rawText, { sampleRange, statsOut })
  if (!cands.length) return []
  const perCap = Math.max(2, Math.min(16, Number(perScene) || 10))
  const totalCap = Math.max(8, Math.min(96, Number(maxTotal) || 80))

  const buckets = Object.fromEntries(SCENE_KEYS.map((k) => [k, []]))
  for (const c of cands) {
    ;(buckets[c.scene] || buckets.daily).push(c)
  }
  for (const k of SCENE_KEYS) buckets[k].sort((a, b) => b.score - a.score)

  const seenText = new Set()
  const pool = []
  for (const k of SCENE_KEYS) {
    const usedSegs = new Set()
    const pickedForScene = []
    for (const item of buckets[k]) {
      if (pickedForScene.length >= perCap) break
      const norm = item.text.replace(/\s+/g, '')
      if (seenText.has(norm)) continue
      if (usedSegs.has(item.segIdx) && buckets[k].length > perCap) continue
      seenText.add(norm)
      usedSegs.add(item.segIdx)
      pickedForScene.push(item)
    }
    if (pickedForScene.length < perCap) {
      for (const item of buckets[k]) {
        if (pickedForScene.length >= perCap) break
        const norm = item.text.replace(/\s+/g, '')
        if (seenText.has(norm)) continue
        seenText.add(norm)
        pickedForScene.push(item)
      }
    }
    pool.push(...pickedForScene)
  }

  return pool.slice(0, totalCap).map((item, idx) => {
    const id = `A${String(idx + 1).padStart(2, '0')}`
    const tag = SCENE_TAG_MAP[item.scene] || '日常過場'
    const text = tagScene && !/^\[[^\]]{2,8}\]/.test(item.text) ? `[${tag}] ${item.text}` : item.text
    return { id, scene: item.scene, tag, segIdx: item.segIdx, score: item.score, text }
  })
}

export function extractStyleAnchorsFromText(rawText, { maxAnchors = 6, tagScene = true, sampleRange = 'full', statsOut = null } = {}) {
  const cands = buildAnchorCandidatesInternal(rawText, { sampleRange, statsOut })
  if (!cands.length) return []
  const limit = Math.max(1, Math.min(32, Number(maxAnchors) || 6))

  const buckets = Object.fromEntries(SCENE_KEYS.map((k) => [k, []]))
  for (const c of cands) {
    ;(buckets[c.scene] || buckets.daily).push(c)
  }
  for (const key of SCENE_KEYS) {
    buckets[key].sort((a, b) => b.score - a.score)
  }

  const picked = []
  const seen = new Set()
  const usedSegs = new Set()
  const baseOrder = ['dialogue', 'action', 'tension', 'daily', 'conflict', 'intimate', 'atmosphere', 'monologue']
  const rounds = Math.ceil(limit / baseOrder.length) + 1
  for (let r = 0; r < rounds && picked.length < limit; r++) {
    for (const targetScene of baseOrder) {
      if (picked.length >= limit) break
      const pool = buckets[targetScene] || []
      const chosen = pool.find((x) => !seen.has(x.text) && !usedSegs.has(x.segIdx))
        || pool.find((x) => !seen.has(x.text))
      if (!chosen) continue
      seen.add(chosen.text)
      usedSegs.add(chosen.segIdx)
      picked.push(chosen)
    }
  }

  if (picked.length < limit) {
    const rest = cands.slice().sort((a, b) => b.score - a.score)
    for (const item of rest) {
      if (picked.length >= limit) break
      if (seen.has(item.text)) continue
      seen.add(item.text)
      picked.push(item)
    }
  }

  return picked.map((x) => {
    if (!tagScene) return x.text
    const m = x.text.match(/^\[([^\]]{2,10})\]/)
    if (m && SCENE_TAG_REVERSE[m[1]]) return x.text
    return `[${SCENE_TAG_MAP[x.scene] || '日常過場'}] ${x.text}`
  })
}

export function countAnchorsByScene(rawAnchorsText = '') {
  const counts = Object.fromEntries(SCENE_KEYS.map((k) => [k, 0]))
  const blocks = String(rawAnchorsText ?? '')
    .split(/\n\s*---\s*\n|\n\s*===\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length >= 20)
  for (const b of blocks) {
    const m = b.match(/^\[([^\]]{2,10})\]/)
    const key = (m && SCENE_TAG_REVERSE[m[1]]) ? SCENE_TAG_REVERSE[m[1]] : classifyAnchorScene(b)
    counts[key] = (counts[key] || 0) + 1
  }
  return { total: blocks.length, counts }
}

export function mergeStyleAnchors(existingText = '', incomingList = [], { maxTotal = 32, maxPerScene = 4 } = {}) {
  const normBody = (s) => String(s || '').replace(/^\[[^\]]{2,10}\]\s*/, '').replace(/\s+/g, '')
  const detectKey = (b) => {
    const m = String(b || '').match(/^\[([^\]]{2,10})\]/)
    return (m && SCENE_TAG_REVERSE[m[1]]) ? SCENE_TAG_REVERSE[m[1]] : classifyAnchorScene(b)
  }
  const existing = String(existingText ?? '')
    .split(/\n\s*---\s*\n|\n\s*===\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length >= 20)
  const seen = new Set()
  const perSceneCount = Object.fromEntries(SCENE_KEYS.map((k) => [k, 0]))
  const merged = []

  for (const b of existing) {
    const key = detectKey(b)
    const nb = normBody(b)
    if (!nb || seen.has(nb) || perSceneCount[key] >= maxPerScene || merged.length >= maxTotal) continue
    seen.add(nb)
    perSceneCount[key] += 1
    merged.push(b)
  }

  const incoming = (Array.isArray(incomingList) ? incomingList : [])
    .map((b) => String(b || '').trim())
    .filter((b) => b.length >= 20)
  // 優先補缺料場景
  const sortedIncoming = incoming
    .map((b, idx) => ({ b, idx, key: detectKey(b) }))
    .sort((a, b) => (perSceneCount[a.key] - perSceneCount[b.key]) || (a.idx - b.idx))

  for (const item of sortedIncoming) {
    if (merged.length >= maxTotal) break
    const nb = normBody(item.b)
    if (!nb || seen.has(nb) || perSceneCount[item.key] >= maxPerScene) continue
    seen.add(nb)
    perSceneCount[item.key] += 1
    merged.push(item.b)
  }
  return merged
}

export function rotateSampleAnchors(rawAnchorsText, { offset = 0, limit = 2, sceneHint = '', driftVector = null, contextText = '' } = {}) {
  const blocks = String(rawAnchorsText ?? '')
    .split(/\n\s*---\s*\n|\n\s*===\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length >= 25)
  if (!blocks.length) return { selected: [], total: 0, matchedScene: '', matchedCount: 0, driftAligned: false, driftAlignedReason: '', rrfUsed: false }
  const win = Math.max(1, Math.min(4, Number(limit) || 2))
  if (blocks.length <= win) {
    return { selected: blocks, total: blocks.length, matchedScene: sceneHint || '', matchedCount: blocks.length, driftAligned: false, driftAlignedReason: '', rrfUsed: false }
  }

  const normalizedHint = String(sceneHint || '').trim()
  const hasScene = Boolean(normalizedHint && SCENE_TAG_MAP[normalizedHint])
  const neighbors = hasScene ? (SCENE_NEIGHBORS[normalizedHint] || []) : []
  const activeDrifts = Array.isArray(driftVector?.drifts) ? driftVector.drifts : []
  const hasDrift = activeDrifts.length > 0

  const detectBlockScene = (b) => {
    const m = b.match(/^\[([^\]]{2,10})\]/)
    if (m && SCENE_TAG_REVERSE[m[1]]) return SCENE_TAG_REVERSE[m[1]]
    return classifyAnchorScene(b)
  }

  const cleanContext = String(contextText || '').trim()
  const buildHanziBigrams = (str) => {
    const chars = String(str || '').replace(/[^\u4e00-\u9fff]/g, '')
    const set = new Set()
    for (let i = 0; i < chars.length - 1; i++) {
      set.add(chars.slice(i, i + 2))
    }
    return set
  }
  const ctxBigrams = cleanContext.length >= 6 ? buildHanziBigrams(cleanContext) : new Set()

  const items = blocks.map((b, idx) => {
    const stripTag = b.replace(/^\[[^\]]{2,10}\]\s*/, '')
    const scene = detectBlockScene(b)
    const sceneMatched = hasScene && scene === normalizedHint
    const sceneTier = !hasScene
      ? 0
      : (sceneMatched ? 0 : (neighbors.includes(scene) ? 1 + neighbors.indexOf(scene) : 10))

    let driftAffinity = 0
    if (hasDrift) {
      const fp = computeL1StyleFingerprint(stripTag)
      for (const d of activeDrifts.slice(0, 2)) {
        if (d.direction === 'dialogue_too_low') driftAffinity += fp.dialogueRatio
        else if (d.direction === 'dialogue_too_high') driftAffinity += (100 - fp.dialogueRatio)
        else if (d.direction === 'too_long_sentences' || d.direction === 'para_bloated') {
          driftAffinity += fp.shortSentRatio + Math.max(0, 80 - fp.avgParaLen)
        } else if (d.direction === 'too_choppy_sentences' || d.direction === 'para_too_thin') {
          driftAffinity += (100 - fp.shortSentRatio) + Math.min(80, fp.avgParaLen)
        }
      }
    }

    let lexOverlap = 0
    if (ctxBigrams.size > 0) {
      const bGrams = buildHanziBigrams(stripTag)
      for (const g of ctxBigrams) {
        if (bGrams.has(g)) lexOverlap += 1
      }
    }

    const rotRank = 1 + ((((idx - (Number(offset) || 0)) % blocks.length) + blocks.length) % blocks.length)
    return { idx, text: b, scene, sceneMatched, sceneTier, driftAffinity, lexOverlap, rotRank }
  })

  // 1-based tie-aware competition rank assignment (equal metric values share rank)
  const assignCompetitionRanks = (arr, getVal, asc = true) => {
    const sorted = [...arr].sort((a, b) => (asc ? getVal(a) - getVal(b) : getVal(b) - getVal(a)))
    const ranks = new Map()
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && getVal(sorted[i]) === getVal(sorted[i - 1])) {
        ranks.set(sorted[i].idx, ranks.get(sorted[i - 1].idx))
      } else {
        ranks.set(sorted[i].idx, i + 1)
      }
    }
    return ranks
  }

  const RRF_K = 10
  const W_SCENE = hasScene ? 2.2 : 0
  const W_DRIFT = hasDrift ? 1.4 : 0
  const W_ROT = 0.35
  const hasLexSignal = ctxBigrams.size > 0 && items.some((x) => x.lexOverlap > 0)
  const W_LEX = hasLexSignal ? 0.45 : 0

  const sceneRanks = hasScene ? assignCompetitionRanks(items, (x) => x.sceneTier, true) : null
  const driftRanks = hasDrift ? assignCompetitionRanks(items, (x) => x.driftAffinity, false) : null
  const lexRanks = hasLexSignal ? assignCompetitionRanks(items, (x) => x.lexOverlap, false) : null

  for (const it of items) {
    let score = W_ROT / (RRF_K + it.rotRank)
    if (sceneRanks) score += W_SCENE / (RRF_K + sceneRanks.get(it.idx))
    if (driftRanks) score += W_DRIFT / (RRF_K + driftRanks.get(it.idx))
    if (lexRanks) score += W_LEX / (RRF_K + lexRanks.get(it.idx))
    it.rrfScore = score
  }

  items.sort((a, b) => (b.rrfScore - a.rrfScore) || (a.rotRank - b.rotRank))
  const picked = items.slice(0, win)
  const matchedCount = picked.filter((x) => x.sceneMatched).length

  return {
    selected: picked.map((x) => x.text),
    total: blocks.length,
    matchedScene: matchedCount > 0 ? normalizedHint : '',
    matchedCount,
    driftAligned: hasDrift,
    driftAlignedReason: hasDrift ? (activeDrifts[0].direction || '') : '',
    rrfUsed: true,
  }
}

// ── 16b. 文風 DNA 衝突仲裁覆蓋（借鑑 writing-dna-skill：目標文風優先於一般去 AI 味規則） ──

export function deriveStyleDnaOverrides(styleCardText = '') {
  const txt = String(styleCardText ?? '').trim()
  const out = {
    active: false,
    dashLimitFloor: 0,
    exemptTelegraph: false,
    allowHighDash: false,
    allowHighEllipsis: false,
    notes: [],
  }
  if (!txt) return out

  const dashMatch = txt.match(/(?:破折號|破折号)\s*([0-9]+(?:\.[0-9]+)?)\s*\/\s*千字/)
  const dashRate = dashMatch ? Number(dashMatch[1]) : 0
  if (dashRate >= 3.0 || /(?:善用|常用|偏愛|偏爱|高頻|高频|擅用)破折號|破折号密集/.test(txt)) {
    out.allowHighDash = true
    out.dashLimitFloor = Math.max(4.0, Math.min(8.0, dashRate > 0 ? Math.ceil((dashRate + 1.0) * 2) / 2 : 4.5))
    out.notes.push(`允許高破折號(${out.dashLimitFloor}/千字)`)
  }

  const pureShortMatch = txt.match(/純敘事短句(?:\s*[（(]<=?15字[）)])?\s*(?:佔比|占比)?\s*([0-9]+)%/)
  const shortMatch = pureShortMatch || txt.match(/短句(?:\s*[（(]<=?15字[）)])?\s*(?:佔比|占比)?\s*([0-9]+)%/)
  const shortPct = shortMatch ? Number(shortMatch[1]) : 0
  const pureParaSentMatch = txt.match(/純敘事段均\s*([0-9]+(?:\.[0-9]+)?)\s*句/)
  const paraSentMatch = pureParaSentMatch || txt.match(/段均\s*([0-9]+(?:\.[0-9]+)?)\s*句/)
  const paraSents = paraSentMatch ? Number(paraSentMatch[1]) : 0
  if (
    shortPct >= 55
    || (paraSents > 0 && paraSents <= 1.3)
    || /(?:一句一段|獨立短段|独立短段|短句成段|電報體節奏|电报体节奏|極簡短句|极简短句)/.test(txt)
  ) {
    out.exemptTelegraph = true
    out.notes.push('豁免短句成段節奏')
  }

  const ellMatch = txt.match(/(?:省略號|省略号)\s*([0-9]+(?:\.[0-9]+)?)\s*\/\s*千字/)
  const ellRate = ellMatch ? Number(ellMatch[1]) : 0
  if (ellRate >= 4.0 || /(?:善用|常用|偏愛|偏爱)省略號|大幅留白|留白停頓/.test(txt)) {
    out.allowHighEllipsis = true
    out.notes.push('保留留白省略號')
  }

  out.active = out.notes.length > 0
  return out
}

// ── 17. 多角色語言基因卡與精準禁忌詞巡檢（取自 dsh-novel-forge voice.js） ──

const FORMAL_REGISTER_TONE_RE = /(?:理性|冷靜|冷静|學術|学术|技術|技术|軍政|军政|公文|書面|书面|分析|嚴謹|严谨|客觀|客观|精確|精确|軍事|军事|學者|学者|科學家|科学家|參謀|参谋)/

/**
 * 判斷角色聲線設定是否屬於高智商理性／技術／軍政正式語域（humanizer-zh-TW-Pro 語域保護原則）。
 */
export function isFormalRegisterVoice(voiceProfile) {
  if (!voiceProfile || typeof voiceProfile !== 'object') return false
  const tone = String(voiceProfile.tone || '')
  return FORMAL_REGISTER_TONE_RE.test(tone)
}

/**
 * CharacterEval 零配置角色原話標本兜底（ACL 2024 arXiv:2401.01275）：
 * 當用戶尚未手動填寫 characterVoices 時，0-Token 從角色卡 mes_example / first_mes 抽取高信心原話台詞樣本。
 */
export function extractFallbackVoicesFromCard(card = {}, { maxProfiles = 6 } = {}) {
  if (!card || typeof card !== 'object') return []
  const sources = [
    String(card.mes_example || ''),
    String(card.first_mes || ''),
  ].filter(Boolean)
  if (!sources.length) return []

  const cardName = String(card.name || '').trim()
  const samplesByName = new Map()
  const pushSample = (nm, quote) => {
    const cleanName = String(nm || '').trim().replace(/^[\s\-*•]+/, '')
    const cleanQuote = String(quote || '').trim()
    if (!cleanName || cleanName.length < 2 || cleanName.length > 10) return
    if (/^(?:用戶|用户|玩家|旁白|系統|系统|user|system|narrator|assistant|char)$/i.test(cleanName)) return
    if (cleanQuote.length < 4 || cleanQuote.length > 42) return
    if (!samplesByName.has(cleanName)) samplesByName.set(cleanName, [])
    const arr = samplesByName.get(cleanName)
    const formatted = `「${cleanQuote.replace(/^[「『“"]+|[」』”"]+$/g, '')}」`
    if (arr.length < 2 && !arr.includes(formatted)) {
      arr.push(formatted)
    }
  }

  for (const src of sources) {
    for (const rawLine of src.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || /^<START>$/i.test(line)) continue
      // 模式 1：角色名：「台詞」 或 角色名：台詞（mes_example 常見格式）
      const colonM = line.match(/^([\u4e00-\u9fffA-Za-z·]{2,8})\s*[：:]\s*[「『“"]([^「」『』“”"\n]{4,44})[」』”"]/)
      if (colonM) {
        pushSample(colonM[1], colonM[2])
        continue
      }
      // 模式 2：{{char}}: 「台詞」
      if (cardName) {
        const charTagM = line.match(/^\{\{char\}\}\s*[：:]\s*(?:[^「『“"\n]{0,20})[「『“"]([^「」『』“”"\n]{4,44})[」』”"]/i)
        if (charTagM) {
          pushSample(cardName, charTagM[1])
          continue
        }
      }
      // 模式 3：敘事句中「角色名 + 言說動詞 + 「台詞」」
      const narrM = line.match(/([\u4e00-\u9fff]{2,4})(?:說|说|道|問|问|笑著說|笑着说|低聲說|低声说|輕聲說|轻声说|冷聲|冷声|開口|开口)[^「『“"\n]{0,8}[「『“"]([^「」『』“”"\n]{4,44})[」』”"]/)
      if (narrM && !/^(?:自己|大家|兩人|兩人|對方|那人|這人|他們|她們)$/.test(narrM[1])) {
        pushSample(narrM[1], narrM[2])
      }
    }
  }

  const profiles = []
  for (const [name, samples] of samplesByName.entries()) {
    if (!samples.length) continue
    profiles.push({
      name,
      aliases: [],
      tics: [],
      taboo: [],
      tone: '（自動抽自角色卡原話標本）',
      relationTone: '',
      samples,
      isAutoFallback: true,
    })
    if (profiles.length >= maxProfiles) break
  }
  return profiles
}

export function parseCharacterVoices(raw = '') {
  const out = []
  const seen = new Set()
  for (const line of String(raw ?? '').split(/\r?\n/)) {
    const s = line.trim()
    if (!s || s.startsWith('#') || s.startsWith('//')) continue
    const parts = s.split('|').map((x) => x.trim()).filter(Boolean)
    if (!parts.length) continue
    const name = parts[0].replace(/^(?:角色名?|人物)\s*[=：:]\s*/, '').trim()
    if (!name || seen.has(name)) continue
    seen.add(name)
    const profile = { name, aliases: [], tics: [], taboo: [], tone: '', relationTone: '', samples: [] }
    for (const seg of parts.slice(1)) {
      const m = seg.match(/^([^=：:]+)\s*[=：:]\s*(.+)$/)
      if (!m) {
        profile.tone = profile.tone ? `${profile.tone}；${seg}` : seg
        continue
      }
      const k = m[1].trim()
      const v = m[2].trim()
      if (/^(?:別名|别名|綽號|绰号|暱稱|昵称|稱呼|称呼|alias(?:es)?)$/i.test(k)) {
        for (const a of v.split(/[,，、/]+/).map((x) => x.trim()).filter(Boolean)) {
          if (a !== name && !profile.aliases.includes(a)) profile.aliases.push(a)
        }
      } else if (/^(?:口頭禪|口头禅|口癖|tics?)$/i.test(k)) {
        profile.tics.push(...v.split(/[,，、/]+/).map((x) => x.trim()).filter(Boolean))
      } else if (/^(?:絕不說|绝不说|禁忌詞?|taboo)$/i.test(k)) {
        profile.taboo.push(...v.split(/[,，、/]+/).map((x) => x.trim()).filter(Boolean))
      } else if (/^(?:語氣|语气|語氣節奏|语气节奏|聲線|声线|風格|风格|tone|style)$/i.test(k)) {
        const cleanTone = v.replace(/^(?:(?:語氣|语气|語氣節奏|语气节奏)\s*[=：:]\s*)+/, '').trim()
        if (cleanTone) profile.tone = profile.tone ? `${profile.tone}；${cleanTone}` : cleanTone
      } else if (/^(?:關係口吻|关系口吻|對象口吻|对象口吻|關係差異|关系差异|relationTone)$/i.test(k)) {
        if (v) profile.relationTone = profile.relationTone ? `${profile.relationTone}；${v}` : v
      } else if (/^(?:例句|台詞|台词|台詞範例|台词范例|範例|范例|samples?|quotes?)$/i.test(k)) {
        const quoted = [...v.matchAll(/[「『“"]([^」』”"\n]{2,76})[」』”"]/g)].map((qm) => `「${qm[1].trim()}」`)
        const rawList = quoted.length ? quoted : v.split(/[／/；;]+/).map((x) => x.trim()).filter(Boolean)
        for (const smp of rawList) {
          const cleanSmp = smp.slice(0, 74)
          if (cleanSmp && !profile.samples.includes(cleanSmp) && profile.samples.length < 3) {
            profile.samples.push(cleanSmp)
          }
        }
      } else {
        profile.tone = profile.tone ? `${profile.tone}；${k}：${v}` : `${k}：${v}`
      }
    }
    if (profile.aliases.length || profile.tics.length || profile.taboo.length || profile.tone || profile.relationTone || profile.samples.length) {
      out.push(profile)
    }
    if (out.length >= 20) break
  }
  return out
}

const CLAUSE_BOUNDARY_RE = /[\s，,、；;：:。．.！!？?…·—－"'“”‘’「」『』（）()【】《》[\]{}]/
const DLG_OPEN_SET = new Set(['「', '『', '“', '‘'])
const DLG_CLOSE_SET = new Set(['」', '』', '”', '’'])

export function clauseHits(text, phrase) {
  const s = String(text ?? '')
  const p = String(phrase ?? '')
  if (!s || !p) return []
  const inDialogue = new Uint8Array(s.length)
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    let inside = depth > 0
    if (ch === '"') {
      depth = depth > 0 ? depth - 1 : depth + 1
      inside = depth > 0
    } else if (DLG_OPEN_SET.has(ch)) {
      depth += 1
      inside = true
    } else if (DLG_CLOSE_SET.has(ch)) {
      depth = Math.max(0, depth - 1)
      inside = depth > 0
    }
    inDialogue[i] = inside ? 1 : 0
  }
  const hits = []
  let from = 0
  while (from < s.length) {
    const idx = s.indexOf(p, from)
    if (idx < 0) break
    const before = idx === 0 ? '' : s[idx - 1]
    const quoted = inDialogue[idx] === 1
    const atClauseStart = idx === 0 || CLAUSE_BOUNDARY_RE.test(before)
    if (quoted || atClauseStart) hits.push({ index: idx, quoted, atClauseStart })
    from = idx + 1
  }
  return hits
}

export function checkVoiceConsistency(text, profiles = []) {
  const s = String(text ?? '')
  if (!s || !Array.isArray(profiles) || !profiles.length) {
    return { checked: 0, tabooHits: [], ticsMissing: [], issues: [], evidenceList: [] }
  }
  const lines = s.split('\n')
  const tabooHits = []
  const ticsMissing = []
  const issues = []
  const evidenceList = []
  let checked = 0

  for (const prof of profiles) {
    if (!prof?.name) continue
    checked += 1
    const namesToCheck = [prof.name, ...(Array.isArray(prof.aliases) ? prof.aliases : [])].filter(Boolean)
    const spoken = namesToCheck.some((nm) => {
      const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const spokeRe = new RegExp(`${esc}[^\\n]{0,12}(?:說|说|道|問|问|答|喊|嘆|叹|嘟囔|回|笑|低聲|低声|[：:](?=[「『“"]))|[」』”"]\\s*${esc}(?:說|说|道|問|问)`)
      const colonRe = new RegExp(`^${esc}[：:]`)
      return lines.some((l) => /[「『“"]/.test(l) && l.includes(nm) && (spokeRe.test(l) || colonRe.test(l.trim())))
    })

    for (const bad of (prof.taboo || [])) {
      const m = clauseHits(s, bad)
      if (m.length > 0 && (!spoken ? m.some((x) => x.quoted) : true)) {
        tabooHits.push({ name: prof.name, phrase: bad, count: m.length })
        issues.push(`角色語言破功：「${prof.name}」禁忌詞「${bad}」出現 ${m.length} 處`)
        const hitLine = lines.find((l) => l.includes(bad)) || bad
        evidenceList.push({
          kind: 'voice_taboo',
          character: prof.name,
          quote: hitLine.trim().slice(0, 48),
          expected: `絕不說：${bad}`,
          source: 'characterVoices',
        })
      }
    }
    if (spoken && prof.tics?.length > 0) {
      const anyTic = prof.tics.some((t) => s.includes(t))
      if (!anyTic) {
        ticsMissing.push(prof.name)
      }
    }
  }
  return { checked, tabooHits, ticsMissing, issues, evidenceList }
}

export function matchesProfileNameOrAlias(profile, text) {
  if (!text) return false
  const candidates = [profile?.name, ...(Array.isArray(profile?.aliases) ? profile.aliases : [])]
    .map((x) => String(x || '').trim())
    .filter(Boolean)
  for (const term of candidates) {
    const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const isLatin = /^[A-Za-z]/.test(term)
    const hit = isLatin
      ? new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'i').test(text)
      : new RegExp(`${esc}(?![0-9])`).test(text)
    if (hit) return true
  }
  return false
}

export function formatVoiceInjectionBlock(profiles = [], options = {}) {
  if (!Array.isArray(profiles) || !profiles.length) return ''
  const maxItems = Math.max(1, Math.min(20, Number(options?.maxItems) || 10))
  const presentOnly = Boolean(options?.presentOnly)
  const maxActive = Math.max(1, Math.min(12, Number(options?.maxActive) || 6))
  const fallbackCoreCount = options?.fallbackCoreCount === undefined
    ? 2
    : Math.max(0, Math.min(4, Number(options.fallbackCoreCount) || 0))
  const includeSamples = options?.includeSamples !== false
  const activeText = String(options?.activeText ?? '')
  const activeCastSet = new Set(Array.isArray(options?.activeCastNames) ? options.activeCastNames : [])
  const escalatedSet = new Set(Array.isArray(options?.escalatedVoiceNames) ? options.escalatedVoiceNames : [])

  const mentioned = []
  const castActive = []
  const others = []
  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i]
    const name = String(p?.name || '').trim()
    if (!name) continue
    const entry = { p, origIdx: i }
    if (activeText && matchesProfileNameOrAlias(p, activeText)) {
      mentioned.push(entry)
    } else if (activeCastSet.has(name)) {
      castActive.push(entry)
    } else {
      others.push(entry)
    }
  }

  const formatLine = (p, withSamples) => {
    const bits = []
    if (p.aliases?.length) bits.push(`別名：${p.aliases.join('、')}`)
    if (p.tone) bits.push(`語氣節奏：${p.tone}`)
    if (p.relationTone) bits.push(`關係口吻：${p.relationTone}`)
    if (p.tics?.length) bits.push(`習慣口癖：${p.tics.join('、')}`)
    if (p.taboo?.length) bits.push(`絕不說：${p.taboo.join('、')}`)
    if (withSamples && p.samples?.length) bits.push(`代表台詞：${p.samples.slice(0, 3).join('／')}`)
    if (escalatedSet.has(p.name)) bits.push('※近輪語氣漂移，請嚴守口癖與禁忌詞')
    return `- ${p.name}｜${bits.join('｜')}`
  }

  if (presentOnly) {
    const activeSelected = [...mentioned, ...castActive].slice(0, maxActive)
    if (activeSelected.length > 0) {
      const useStable = options?.stableOrder !== false
      const rendered = useStable
        ? [...activeSelected].sort((a, b) => a.origIdx - b.origIdx)
        : activeSelected
      return `【多角色語言基因錨定（僅注入在場／本輪提及角色 · 嚴防千人一腔）】\n${rendered.map((x) => formatLine(x.p, includeSamples)).join('\n')}`
    }
    const coreFallback = others.slice(0, fallbackCoreCount)
    if (!coreFallback.length) return ''
    return `【多角色語言基因錨定（核心主角精簡基準）】\n${coreFallback.map((x) => formatLine(x.p, false)).join('\n')}`
  }

  const ordered = [...mentioned, ...castActive, ...others].slice(0, maxItems)
  const finalOrdered = options?.stableOrder === true
    ? [...ordered].sort((a, b) => a.origIdx - b.origIdx)
    : ordered
  const lines = finalOrdered.map((x) => formatLine(x.p, includeSamples))
  return `【多角色語言基因錨定（嚴防千人一腔）】\n${lines.join('\n')}`
}

export function formatTier2SpeakerVoiceHint(segText = '', profiles = [], options = {}) {
  const txt = String(segText ?? '')
  if (!txt.trim() || !Array.isArray(profiles) || !profiles.length) return ''
  const explicitSpeaker = String(options?.explicitSpeaker || '').trim()
  const maxSpeakers = Math.max(1, Math.min(6, Number(options?.maxSpeakers) || 2))
  const maxSamplesPerChar = options?.maxSamplesPerChar === undefined
    ? 2
    : Math.max(0, Math.min(3, Number(options.maxSamplesPerChar) || 0))
  const maxChars = Math.max(120, Number(options?.maxChars) || 320)

  const picked = []
  const seen = new Set()
  const pushProfile = (p) => {
    if (!p?.name || seen.has(p.name) || picked.length >= maxSpeakers) return
    seen.add(p.name)
    picked.push(p)
  }
  if (explicitSpeaker) {
    for (const p of profiles) {
      if (matchesProfileNameOrAlias(p, explicitSpeaker)) pushProfile(p)
    }
  }
  for (const p of profiles) {
    if (picked.length >= maxSpeakers) break
    if (matchesProfileNameOrAlias(p, txt)) pushProfile(p)
  }
  if (!picked.length) return ''

  const header = '【本段角色聲線參考（潤飾對白時維持其原本口吻，勿磨平）】'
  const lines = [header]
  let curLen = header.length
  for (const p of picked) {
    const bits = []
    if (p.tone) bits.push(`語氣：${p.tone}`)
    if (p.relationTone) bits.push(`關係：${p.relationTone}`)
    if (p.tics?.length) bits.push(`口癖：${p.tics.join('、')}`)
    if (p.taboo?.length) bits.push(`絕不說：${p.taboo.join('、')}`)
    if (maxSamplesPerChar > 0 && p.samples?.length) bits.push(`台詞參考：${p.samples.slice(0, maxSamplesPerChar).join('／')}`)
    if (!bits.length) continue
    const line = `- ${p.name}｜${bits.join('｜')}`
    if (curLen + line.length + 1 > maxChars && lines.length > 1) break
    lines.push(line)
    curLen += line.length + 1
  }
  return lines.length > 1 ? lines.join('\n') : ''
}

export function serializeCharacterVoices(profiles = [], toScript = 'trad', maxCount = 20) {
  if (!Array.isArray(profiles) || !profiles.length) return ''
  const cap = Math.max(1, Math.min(20, Number(maxCount) || 20))
  const isSimp = toScript === 'simp'
  const kAlias = isSimp ? '别名' : '別名'
  const kTone = isSimp ? '语气' : '語氣'
  const kRel = isSimp ? '关系口吻' : '關係口吻'
  const kTics = isSimp ? '口头禅' : '口頭禪'
  const kTaboo = isSimp ? '绝不说' : '絕不說'
  const kSamples = '例句'
  return profiles
    .slice(0, cap)
    .filter((p) => p?.name && !/^(?:角色名|人物|範例|范例|example|none|無|无|略)$/i.test(p.name))
    .map((p) => {
      const parts = [p.name]
      if (p.aliases?.length) parts.push(`${kAlias}=${p.aliases.join(',')}`)
      if (p.tone) parts.push(`${kTone}=${p.tone}`)
      if (p.relationTone) parts.push(`${kRel}=${p.relationTone}`)
      if (p.tics?.length) parts.push(`${kTics}=${p.tics.join('、')}`)
      if (p.taboo?.length) parts.push(`${kTaboo}=${p.taboo.join('、')}`)
      if (p.samples?.length) parts.push(`${kSamples}=${p.samples.slice(0, 3).join('／')}`)
      return parts.join(' | ')
    })
    .join('\n')
}

export function mergeCharacterVoices(existingRaw = '', incomingProfiles = [], { maxCount = 20, toScript = 'trad' } = {}) {
  const existing = parseCharacterVoices(existingRaw)
  const merged = existing.map((p) => ({
    ...p,
    aliases: [...(p.aliases || [])],
    tics: [...(p.tics || [])],
    taboo: [...(p.taboo || [])],
    samples: [...(p.samples || [])],
  }))
  const findMatch = (inc) => {
    const incNames = new Set([inc.name, ...(inc.aliases || [])].map((x) => String(x || '').trim().toLowerCase()).filter(Boolean))
    return merged.find((ex) => [ex.name, ...(ex.aliases || [])].some((x) => incNames.has(String(x || '').trim().toLowerCase())))
  }
  for (const inc of Array.isArray(incomingProfiles) ? incomingProfiles : []) {
    if (!inc?.name) continue
    const hit = findMatch(inc)
    if (hit) {
      for (const a of (inc.aliases || [])) {
        if (a && a !== hit.name && !hit.aliases.includes(a)) hit.aliases.push(a)
      }
      if (!hit.tone && inc.tone) hit.tone = inc.tone
      else if (inc.tone && inc.tone.length > hit.tone.length) hit.tone = inc.tone
      if (!hit.relationTone && inc.relationTone) hit.relationTone = inc.relationTone
      for (const t of (inc.tics || [])) {
        if (t && !hit.tics.includes(t)) hit.tics.push(t)
      }
      for (const tb of (inc.taboo || [])) {
        if (tb && !hit.taboo.includes(tb)) hit.taboo.push(tb)
      }
      for (const smp of (inc.samples || [])) {
        if (smp && !hit.samples.includes(smp) && hit.samples.length < 3) hit.samples.push(smp)
      }
    } else if (merged.length < maxCount) {
      merged.push({
        ...inc,
        aliases: [...(inc.aliases || [])],
        tics: [...(inc.tics || [])],
        taboo: [...(inc.taboo || [])],
        samples: [...(inc.samples || [])].slice(0, 3),
      })
    }
  }
  return serializeCharacterVoices(merged, toScript, maxCount)
}

export function splitExtractStyleSections(rawOut = '') {
  let src = String(rawOut ?? '').replace(/\r\n?/g, '\n').trim()
  src = src.replace(/^\s*```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '').trim()
  if (!src) return { styleRaw: '', anchorRaw: '', voiceRaw: '' }

  const markers = [
    {
      kind: 'style',
      re: /(?:^|\n)\s*(?:===\s*STYLE_CARD\s*===|【(?:正面)?文風(?:規範|指南)?卡?】|【(?:正面)?文风(?:规范|指南)?卡?】)\s*(?:\n|$)/gi,
    },
    {
      kind: 'anchors',
      re: /(?:^|\n)\s*(?:===\s*STYLE_ANCHORS\s*===|【(?:脫敏)?寫作範例(?:輪轉)?】|【(?:脱敏)?写作范例(?:轮转)?】)\s*(?:\n|$)/gi,
    },
    {
      kind: 'voices',
      re: /(?:^|\n)\s*(?:===\s*CHARACTER_VOICES\s*===|【(?:多)?角色語言基因卡?】|【(?:多)?角色语言基因卡?】)\s*(?:\n|$)/gi,
    },
  ]

  const hits = []
  for (const spec of markers) {
    spec.re.lastIndex = 0
    let m
    while ((m = spec.re.exec(src)) !== null) {
      hits.push({ kind: spec.kind, index: m.index, end: m.index + m[0].length })
    }
  }
  hits.sort((a, b) => a.index - b.index)

  if (!hits.length) {
    return { styleRaw: src, anchorRaw: '', voiceRaw: '' }
  }

  let styleRaw = ''
  let anchorRaw = ''
  let voiceRaw = ''
  for (let i = 0; i < hits.length; i++) {
    const cur = hits[i]
    const nextStart = i + 1 < hits.length ? hits[i + 1].index : src.length
    const body = src.slice(cur.end, nextStart).trim()
    if (cur.kind === 'style' && !styleRaw) styleRaw = body
    else if (cur.kind === 'anchors' && !anchorRaw) anchorRaw = body
    else if (cur.kind === 'voices' && !voiceRaw) voiceRaw = body
  }
  if (!styleRaw && hits[0].index > 0) {
    styleRaw = src.slice(0, hits[0].index).trim()
  }

  const noneOnlyRe = /^(?:none|無|无|\(無\)|（無）|（无）|無明顯多角色對白|无明显多角色对白)$/i
  if (noneOnlyRe.test(anchorRaw)) anchorRaw = ''
  if (noneOnlyRe.test(voiceRaw)) {
    voiceRaw = ''
  } else if (voiceRaw) {
    voiceRaw = voiceRaw
      .split('\n')
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, '').trim())
      .filter((l) => l && !/^(?:none|無|无|略)$/i.test(l))
      .join('\n')
  }
  return { styleRaw, anchorRaw, voiceRaw }
}

/**
 * 解析模型輸出的脫敏「純筆法示範短段」，補齊場景標籤並過濾無效空塊。
 */
export function parseAnonymizedStyleAnchors(raw = '', options = {}) {
  const maxAnchors = Math.max(1, Math.min(32, Number(options.maxAnchors) || 4))
  const tagScene = options.tagScene !== false
  const src = String(raw ?? '').replace(/\r\n?/g, '\n').trim()
  if (!src || /^(?:none|無|无|\(無\)|（無）|（无）)$/i.test(src)) return []

  let rawBlocks = src.split(/\n\s*---+\s*\n/)
  if (rawBlocks.length === 1 && /\n{2,}/.test(src)) {
    rawBlocks = src.split(/\n{2,}/)
  }

  const out = []
  const seen = new Set()
  const existingTagRe = /^\[([^\]]{2,10})\]\s*/
  for (const blk of rawBlocks) {
    let clean = String(blk || '')
      .trim()
      .replace(/^(?:（\s*範例\s*\d+\s*）|（\s*范例\s*\d+\s*）|範例\s*\d+\s*[：:]?|范例\s*\d+\s*[：:]?|\d+[.)、]\s*|[-*•]\s+)/, '')
      .trim()
    if (!clean || /^(?:none|無|无|略)$/i.test(clean)) continue
    if (clean.replace(/\s+/g, '').length < 20) continue
    if (clean.length > 380) clean = clean.slice(0, 380).trim()
    const tagMatch = clean.match(existingTagRe)
    if (tagScene) {
      if (tagMatch && SCENE_TAG_REVERSE[tagMatch[1]]) {
        const canonKey = SCENE_TAG_REVERSE[tagMatch[1]]
        clean = `[${SCENE_TAG_MAP[canonKey]}] ${clean.slice(tagMatch[0].length).trim()}`
      } else {
        const scene = classifyAnchorScene(clean)
        clean = `[${SCENE_TAG_MAP[scene] || '日常過場'}] ${clean}`
      }
    }
    if (seen.has(clean)) continue
    seen.add(clean)
    out.push(clean)
    if (out.length >= maxAnchors) break
  }
  return out
}

// ── 18. 言說動詞賓語被物件頂替語病（取自 dsh-novel-forge polish.js findSpeechObjDefects） ──

const SPEECH_OBJ_DEFECT_RE = /(?:把|將|将)([^，。！？；、\s]{2,16}?)(?:喊|嚷|吼|吆喝|說|说|講|讲|念|告訴|告诉|宣布)(?:了|著|着|過|过)[^，。！？；、\s]{0,4}?(?:街|巷|村|鎮|镇|城|院|樓|楼|路)/g
const SPEECH_CONTENT_WORDS_RE = /話|话|名|事|消息|秘密|想法|主意|經過|经过|來意|来意|真相|實情|实情|原委|條件|条件|要求|意見|意见|感受|經歷|经历|供詞|供词|口供/

export function findSpeechObjDefects(text) {
  const out = []
  const s = String(text ?? '')
  const re = new RegExp(SPEECH_OBJ_DEFECT_RE.source, 'g')
  let m = re.exec(s)
  while (m !== null) {
    const obj = m[1] || ''
    if (!SPEECH_CONTENT_WORDS_RE.test(obj) && !/^[他她它我你咱]{1,2}(?:們|们|自己)?$/.test(obj)) {
      out.push(m[0])
    }
    m = re.exec(s)
  }
  return out
}

// ── 19. 敘事句法翻譯腔／同構句拍／列表前綴／MTLD／銜接連環／生理過度（純本地 0 Token） ──

const ABSTRACT_PHYS_NOUN_ALLOW = new Set([
  '溫度', '温度', '速度', '高度', '角度', '寬度', '宽度', '深度', '力度',
  '濕度', '湿度', '亮度', '濃度', '浓度', '熱度', '热度', '長度', '长度',
  '厚度', '密度', '強度', '强度', '硬度', '幅度', '弧度', '坡度', '尺度',
  '限度', '精度', '感度', '質感', '质感', '觸感', '触感', '手感', '口感',
  '涼感', '凉感', '痛感', '窒息感', '壓迫感', '压迫感',
])

const SYNTAX_TRANS_RULES = Object.freeze([
  { key: 'when_clause', re: /(?:^|[，。！？\n])\s*[當当][^，。！？\n]{2,18}(?<!的時候|的时候)[時时][，,]/g },
  { key: 'topic_shell', re: /(?:對於|对于|關於|关于)[^，。！？\n]{1,14}(?:來說|来说|而言)|(?:對|对|就)[^，。！？\n]{1,14}而言/g },
  { key: 'process_case', re: /在[^，。！？\n]{2,18}的(?:過程中|过程中|情況下|情况下)/g },
  { key: 'way_manner', re: /以一[種种][^，。！？\n]{2,12}的(?:方式|形式)/g },
  { key: 'de_triple_chain', re: /的[^，。！？\n]{1,8}的[^，。！？\n]{1,8}的/g },
  { key: 'padding_verb', re: /(?:進行|进行)(?:了)?(?:討論|讨论|分析|溝通|沟通|對話|对话|調查|调查|解釋|解释|整理|處理|处理|觀察|观察|試探|试探)|(?:加以|予以)(?:說明|说明|處理|处理|安撫|安抚|制止|拒絕|拒绝)|(?:做出|作出)(?:了)?(?:決定|决定|選擇|选择|回應|回应|讓步|让步)/g },
  // op7418/Humanizer-zh & Humanizer-zh-TW 歐化句殼擴充
  { key: 'appositive_role_opener', re: /(?:^|[。！？\n])\s*(?:作為|作为)(?:一名|一個|一个|一位)[^，。！？\n]{2,14}[，,]\s*(?:他|她)/g },
  { key: 'euro_passive_suo', re: /被[^，。！？\n]{1,14}所(?:籠罩|笼罩|裹挾|裹挟|填滿|填满|取代|打破|吸引|震撼|支配|淹沒|淹没|包圍|包围)/g },
  { key: 'euro_scope_superlative', re: /(?:最[\u4e00-\u9fff]{1,8}的[\u4e00-\u9fff]{1,8}之一|在[^，。！？\n]{2,14}的(?:背景|前提|框架|語境|语境|視角|视角)下)/g },
  { key: 'abstract_noun_suffix', re: /(?:展現|展现|體現|体现|流露|散發|散发|透出)出?[^，。！？\n]{1,14}的[\u4e00-\u9fff]{0,6}(?:[與和及][\u4e00-\u9fff]{0,2})?([\u4e00-\u9fff]{2,4}(?:性|感|度))(?=[，。！？\n]|$)/g },
])

export function scanSyntaxAndTranslationese(text, options = {}) {
  const src = String(text ?? '')
  if (!src.trim()) return { total: 0, counts: {}, paddingVerbs: 0, scareQuotes: 0, samples: [] }
  const disabled = new Set(Array.isArray(options?.disabledRules) ? options.disabledRules : [])
  const nonQuote = src
    .split('\n')
    .filter((l) => !isDialogueLine(l))
    .join('\n')
    .replace(/[「『“"][^「」『』“”"\n]{1,160}[」』”"]/g, ' ')

  const counts = {}
  const samples = []
  let total = 0
  for (const rule of SYNTAX_TRANS_RULES) {
    if (disabled.has(rule.key)) continue
    rule.re.lastIndex = 0
    const rawMatches = [...nonQuote.matchAll(rule.re)]
    const matches = rule.key === 'abstract_noun_suffix'
      ? rawMatches.filter((m) => !ABSTRACT_PHYS_NOUN_ALLOW.has(m[1])).map((m) => m[0])
      : rawMatches.map((m) => m[0])
    if (matches.length) {
      counts[rule.key] = matches.length
      total += matches.length
      for (const m of matches.slice(0, 2)) {
        const clean = m.replace(/^[，。！？\s]+/, '').trim()
        if (clean && samples.length < 6) samples.push(clean.slice(0, 32))
      }
    }
  }
  const scareQuotes = countNonDialogueScareQuotes(src)
  return {
    total,
    counts,
    paddingVerbs: counts.padding_verb || 0,
    scareQuotes,
    samples,
  }
}

// ── 19b. 中文 Humanizer 生態（Humanizer-zh / Humanizer-zh-TW / humanizer.TW）＋ DSH polish.md 專屬中文病灶 ──

const CH_NEG_SIMILE_RE = /不像(?:是|在)[^，。！？\n]{1,18}[，,]\s*(?:更|倒|反倒)像(?:是|在)/g
const CH_PROG_ANTITHESIS_RE = /不僅(?:僅)?是[^，。！？\n]{1,20}[，,]\s*更(?:是|在於|在于|像)/g
const CH_COUNTING_TRIAD_RE = /一([股顆颗步秒寸分層层滴聲声道次拍])[、，,]\s*[兩两二]\1[、，,]\s*三\1/g
const CH_ANATOMY_TERM_RE = /(?:表皮|角質|角质|毛細血管|毛细血管|心率|腎上腺素|肾上腺素|皮質醇|皮质醇|神經末梢|神经末梢|視網膜|视网膜|括約肌|黏膜|粘膜)/g
const CH_MEDICAL_EXEMPT_RE = /(?:醫院|医院|手術|手术|診斷|诊断|傷口|伤口|解剖|實驗|实验|法醫|法医|藥劑|药剂|病歷|病历|化驗|化验|急救|醫務室|医务室|體檢|体检|監護儀|监护仪)/
const CH_SPEECH_AFTERMATH_RE = /(?:^|[。！？\n])\s*(?:話音剛落|话音刚落|這句話落下|这句话落下|話音未落|话音未落)[，,]?/g
const CH_CORP_BUZZWORD_RE = /(?:賦能|赋能|抓手|底座|痛點|痛点|賽道|赛道|拉齊|拉齐|復盤|复盘|方法論|方法论|組合拳|组合拳)/g
const CH_CORP_EXEMPT_RE = /(?:公司|專案|項目|项目|產品|产品|市場|市场|營運|运营|投資|投资|創業|创业|會議|会议|簡報|简报|戰隊|战队|賽事|赛事|商戰|商战|業務|业务|團隊|团队|企劃|企划)/

/**
 * 掃描英文 blader/humanizer 未覆蓋的 6 類中文敘事 AI 痕跡（支援 disabledRules 供 --ablate 逐條消融評測）。
 */
export function scanChineseHumanizerTells(text, options = {}) {
  const src = String(text ?? '')
  if (!src.trim()) return { total: 0, counts: {}, keys: [], samples: [] }
  const disabled = new Set(Array.isArray(options?.disabledRules) ? options.disabledRules : [])
  const contextText = String(options?.contextText || '')
  const combinedCtx = `${src}\n${contextText}`
  const nonQuote = stripDialogueSpans(src)

  const counts = {}
  const keys = []
  const samples = []
  let total = 0

  const record = (key, matched) => {
    if (!matched || !matched.length) return
    counts[key] = matched.length
    keys.push(key)
    total += matched.length
    for (const s of matched.slice(0, 2)) {
      const clean = String(s || '').replace(/^[，。！？\s]+/, '').trim().slice(0, 32)
      if (clean && samples.length < 6 && !samples.includes(clean)) samples.push(clean)
    }
  }

  if (!disabled.has('negative_simile')) {
    record('negative_simile', nonQuote.match(CH_NEG_SIMILE_RE) || [])
  }
  if (!disabled.has('progressive_antithesis')) {
    record('progressive_antithesis', nonQuote.match(CH_PROG_ANTITHESIS_RE) || [])
  }
  if (!disabled.has('counting_triad')) {
    record('counting_triad', src.match(CH_COUNTING_TRIAD_RE) || [])
  }
  if (!disabled.has('anatomy_emotion_report') && !CH_MEDICAL_EXEMPT_RE.test(combinedCtx)) {
    const paras = nonQuote.split(/\n+/).filter(Boolean)
    const hits = []
    for (const p of paras) {
      const m = p.match(CH_ANATOMY_TERM_RE) || []
      if (new Set(m).size >= 2) {
        hits.push(m.slice(0, 3).join('/'))
      }
    }
    record('anatomy_emotion_report', hits)
  }
  if (!disabled.has('speech_aftermath_cliche')) {
    record('speech_aftermath_cliche', nonQuote.match(CH_SPEECH_AFTERMATH_RE) || [])
  }
  if (!disabled.has('corporate_buzzword') && !CH_CORP_EXEMPT_RE.test(combinedCtx)) {
    record('corporate_buzzword', src.match(CH_CORP_BUZZWORD_RE) || [])
  }

  return { total, counts, keys, samples }
}

export function countNonDialogueScareQuotes(text) {
  const lines = String(text ?? '').split(/\n+/).filter((l) => l.trim() && !isDialogueLine(l))
  let count = 0
  for (const l of lines) {
    const m = l.match(/[「『“"][^「」『』“”"\n]{2,8}[」』”"]/g) || []
    count += m.length
  }
  return count
}

export function calcFunctionCharRatio(text) {
  const src = String(text ?? '')
  const hanziCount = (src.match(/[\u4e00-\u9fff]/g) || []).length
  if (!hanziCount) return 0
  const fnCount = (src.match(/[的著着了把被將在]/g) || []).length
  return Number((fnCount / hanziCount).toFixed(3))
}

/**
 * 分句結構模板同構偵測（依據 Shaib et al., arXiv:2407.00211）。
 * 廢除舊版 Math.floor(len / 15) 粗桶，改比對逗號分句數、總字數相對差（<=20%）與各分句字數向量相似度。
 */
export function calcSentenceIsomorphism(text) {
  const sents = String(text ?? '')
    .split(/[。！？!?]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 10 && !isDialogueLine(x))

  const feats = sents.map((s) => {
    const parts = s.split(/[，,]/).map((c) => (c.match(/[\u4e00-\u9fff]/g) || []).length).filter((n) => n >= 2)
    if (parts.length < 2) return null
    const total = parts.reduce((a, b) => a + b, 0)
    return {
      parts,
      total,
      hasColon: /[：:]/.test(s) ? 1 : 0,
      hasParen: /[（(]/.test(s) ? 1 : 0,
    }
  })

  const areIsomorphic = (a, b) => {
    if (!a || !b) return false
    if (a.parts.length !== b.parts.length) return false
    if (a.hasColon !== b.hasColon || a.hasParen !== b.hasParen) return false
    const maxTot = Math.max(a.total, b.total, 1)
    if (Math.abs(a.total - b.total) / maxTot > 0.2) return false
    for (let k = 0; k < a.parts.length; k++) {
      const m = Math.max(a.parts[k], b.parts[k])
      if (Math.abs(a.parts[k] - b.parts[k]) > Math.max(2, Math.round(m * 0.25))) {
        return false
      }
    }
    return true
  }

  let pairCount = 0
  let tripleCount = 0
  const pairSents = []
  let run = 1
  for (let i = 1; i < feats.length; i++) {
    if (areIsomorphic(feats[i], feats[i - 1])) {
      run += 1
      if (run === 2) {
        pairCount += 1
        pairSents.push(sents[i].slice(0, 32))
      } else if (run === 3) {
        tripleCount += 1
      }
    } else {
      run = 1
    }
  }
  return { pairCount, tripleCount, samples: pairSents.slice(0, 3) }
}

export function detectListLikePrefixRun(text) {
  const sents = String(text ?? '')
    .split(/[。！？!?\n]+/)
    .map((x) => x.replace(/^[—\-–。，、！？；：…「」『』（）()《》〈〉"'\s]+/, '').trim())
    .filter((x) => x.length >= 4 && !/^\d/.test(x))
  const runs = []
  let i = 0
  while (i < sents.length) {
    const prefix = sents[i].slice(0, 2)
    let j = i + 1
    while (j < sents.length && sents[j].slice(0, 2) === prefix) j += 1
    if (j - i >= 3) {
      runs.push({ prefix, length: j - i })
    }
    i = j
  }
  return { runs }
}

export function estimateBigramMtld(text) {
  const chars = String(text ?? '')
    .split('\n')
    .filter((l) => !isDialogueLine(l))
    .join('')
    .replace(/[^\u4e00-\u9fff]/g, '')
  if (chars.length < 80) return null
  const toks = []
  for (let i = 0; i < chars.length - 1; i++) toks.push(chars.slice(i, i + 2))
  const pass = (arr) => {
    let factors = 0
    const types = new Set()
    let count = 0
    for (const tok of arr) {
      count += 1
      types.add(tok)
      if (count >= 10 && (types.size / count) < 0.72) {
        factors += 1
        types.clear()
        count = 0
      }
    }
    if (count > 0) {
      factors += (1 - types.size / count) / (1 - 0.72)
    }
    return factors > 0 ? arr.length / factors : arr.length
  }
  const f = pass(toks)
  const r = pass([...toks].reverse())
  return Number(((f + r) / 2).toFixed(1))
}

const FICTION_SYNONYM_GROUPS = Object.freeze([
  ['看', '盯', '望', '瞧', '瞥', '注視', '注视', '凝視', '凝视', '打量'],
  ['笑', '輕笑', '轻笑', '低笑', '哂笑', '冷笑', '微笑', '嘴角微揚', '嘴角微扬'],
  ['說', '说', '道', '開口', '开口', '喃喃', '低語', '低语', '嘟囔', '咕噥'],
  ['突然', '忽然', '陡然', '驟然', '骤然', '猛然', '猛地', '瞬間', '瞬间', '頓時', '顿时'],
])

export function detectSynonymSwaps(text, windowChars = 260) {
  const src = String(text ?? '')
  if (src.length < 60) return { windowCount: 0, samples: [] }
  let windowCount = 0
  const samples = []
  for (let start = 0; start < src.length; start += Math.floor(windowChars / 2)) {
    const win = src.slice(start, start + windowChars)
    for (const grp of FICTION_SYNONYM_GROUPS) {
      const hitTerms = grp.filter((w) => win.includes(w))
      if (hitTerms.length >= 3) {
        windowCount += 1
        if (samples.length < 4) samples.push(hitTerms.slice(0, 4).join('/'))
        break
      }
    }
  }
  return { windowCount, samples }
}

const COHESION_START_RE = /^(?:然而|因此|於是|于是|所以|不過|不过|這時|这时|他|她|那|這|这|緊接著|紧接着|與此同時|与此同时)/

export function countParagraphCohesionChain(text) {
  const paras = String(text ?? '').split(/\n+/).map((p) => p.trim()).filter(Boolean)
  if (paras.length < 3) return { maxChain: 0 }
  let maxChain = 0
  let cur = 0
  for (let i = 1; i < paras.length; i++) {
    const p = paras[i]
    if (!isDialogueLine(p) && COHESION_START_RE.test(p)) {
      cur += 1
      if (cur > maxChain) maxChain = cur
    } else {
      cur = 0
    }
  }
  return { maxChain }
}

const EMBODIED_CUES_RE = /(?:心跳(?:漏|加速|狂跳)|呼吸一[滯滞]|喉[嚨結喉](?:發緊|发紧|滾動|滚动)|指尖(?:發涼|发凉|微顫|微颤)|冷汗|胃裡一沉|胃里一沉|胸口(?:發悶|发闷|一窒|壓|紧|緊)|瞳孔(?:微縮|微缩|驟縮|骤缩)|脊背發涼|脊背发凉)/g
const DIRECT_EMOTION_RE = /(?:害怕|恐懼|恐惧|生氣|生气|憤怒|愤怒|焦慮|焦虑|緊張|紧张|委屈|難過|难过|高興|高兴|開心|开心|嫉妒|絕望|绝望|慌了|怕了|急了|氣壞|气坏)/

export function detectEmbodiedOverload(text) {
  const src = String(text ?? '')
  const hits = (src.match(EMBODIED_CUES_RE) || []).length
  const direct = DIRECT_EMOTION_RE.test(src)
  return { hits, directEmotionPresent: direct, overloaded: hits >= 4 && !direct }
}

// ── 20. 非對白零資訊廢話無損預清理 ＋ 標點塌縮修復（來自 plainspoken rewriter.py，純本地 0 Token） ──

const SAFE_FILLER_OPENERS = Object.freeze([
  '不可否認的是，', '不可否认的是，', '顯而易見的是，', '显而易见的是，',
  '不言而喻的是，', '毋庸置疑的是，', '可以肯定的是，', '值得一提的是，',
  '值得注意的是，', '需要指出的是，', '不得不說的是，', '不得不说的是，',
  '不可否認，', '不可否认，', '顯而易見，', '显而易见，',
  '眾所周知，', '众所周知，', '不難看出，', '不难看出，',
  '毋庸置疑，', '毋庸讳言，', '毋庸諱言，', '毫無疑問，', '毫无疑问，',
  '總而言之，', '总而言之，', '綜上所述，', '综上所述，',
  '客觀來說，', '客观来说，', '客觀而言，', '客观而言，',
  '平心而論，', '平心而论，', '換句話說，', '换句话说，',
  '簡而言之，', '简而言之，', '嚴格來說，', '严格来说，',
  '更準確地說，', '更准确地说，', '準確地說，', '准确地说，',
  '從某種意義上說，', '从某种意义上说，', '從某種意義上來說，', '从某种意义上来说，',
  '從某種程度上說，', '从某种程度上说，',
])

export function preCleanNarrativeFillers(text, { whitelist = [] } = {}) {
  const src = String(text ?? '')
  if (!src) return { text: src, count: 0, removed: [] }
  const wl = Array.isArray(whitelist) ? whitelist : parseWhitelistLines(whitelist)
  const masked = wl.length ? maskWhitelistSpans(src, wl).text : src
  const lines = src.split('\n')
  const maskedLines = masked.split('\n')
  let count = 0
  const removed = []

  const outLines = lines.map((line, li) => {
    const trimmed = line.trim()
    if (!trimmed || isDialogueLine(trimmed)) return line
    // 若開頭處在引號或白名單保護區內則跳過
    const leadIdx = line.indexOf(trimmed)
    const mLine = maskedLines[li] || line
    let next = line
    let changed = false
    for (const filler of SAFE_FILLER_OPENERS) {
      const fIdx = next.indexOf(filler)
      if (fIdx < 0) continue
      // 僅清句首／逗號句首位置，且不得覆蓋到掩碼字元與引號內
      const atBoundary = fIdx === leadIdx || /[。！？\s]/.test(next[fIdx - 1] || '')
      if (!atBoundary) continue
      const inQuotesBefore = (next.slice(0, fIdx).match(/[「『“"]/g) || []).length % 2 === 1
      if (inQuotesBefore) continue
      const maskedSlice = mLine.slice(fIdx, fIdx + filler.length)
      if (maskedSlice.includes(WHITELIST_MASK_CHAR)) continue
      next = next.slice(0, fIdx) + next.slice(fIdx + filler.length)
      count += 1
      removed.push(filler.replace(/[，,]$/, ''))
      changed = true
    }
    if (changed) {
      next = next.replace(/([，,]){2,}/g, '$1').replace(/([。！？]){2,}/g, '$1').replace(/^(\s*)[，、；]+/, '$1')
    }
    return next
  })

  return { text: outLines.join('\n'), count, removed: [...new Set(removed)] }
}

// ── 21. AI 味綜合濃度評分與細節抵銷引擎 ＋ 模型家族指紋自適應 ──

const CONCRETE_ANCHOR_RE = /(?:昨天|前天|昨晚|上周|上週|週[一二三四五六日天]|\d{1,2}月\d{1,2}日|\d{1,2}點|[一二三四五六七八九十\d]+(?:塊錢|块钱|分鐘|分钟|小時|小时|步|斤|兩))/g

export function calcAiConcentration(text, options = {}) {
  const s = String(text ?? '')
  const proseHanzi = (stripNonNarrativeBlocks(s).match(/[\u4e00-\u9fff]/g) || []).length
  const minHanzi = options.minHanzi === undefined ? 80 : Math.max(0, Number(options.minHanzi) || 0)
  const tooShort = Boolean(options.guardShort) && proseHanzi > 0 && proseHanzi < minHanzi
  if (!s.trim()) {
    return {
      score: 0,
      level: 'low',
      tooShort: false,
      proseHanzi,
      anchorHits: 0,
      imperfectionHits: 0,
      modalDensity: 0,
      ledgerHits: 0,
      vagueHits: 0,
      detachedAphHits: 0,
      chronicleMontage: false,
    }
  }
  const ledgerPre = tooShort ? scanLedgerMetaphors(s) : null
  const chronPre = tooShort ? detectChronicleMontage(s) : null
  const tellsPre = tooShort ? (options.tells || scanWebNovelAiTells(s, 'balanced')) : null
  const hasExplicitDefectOnShort = Boolean(
    (ledgerPre && ledgerPre.count > 0)
    || (chronPre && chronPre.triggered)
    || (tellsPre && tellsPre.t1Count > 0)
    || Number(options.antithesisCount || 0) > 0
  )
  if (tooShort && !hasExplicitDefectOnShort) {
    return {
      score: 0,
      level: 'low',
      tooShort: true,
      proseHanzi,
      anchorHits: 0,
      imperfectionHits: 0,
      modalDensity: 0,
      ledgerHits: 0,
      vagueHits: 0,
      detachedAphHits: 0,
      chronicleMontage: false,
    }
  }
  const tells = options.tells || scanWebNovelAiTells(s, 'balanced')
  const health = options.health || analyzeLocalNovelHealth(s, 'full')
  const syntax = health.syntax || scanSyntaxAndTranslationese(s, { disabledRules: options.disabledRules })
  const chHum = scanChineseHumanizerTells(s, { disabledRules: options.disabledRules, contextText: options.contextText })

  const sentCount = Math.max(1, (s.match(/[。！？!?]+/g) || []).length)
  let rawScore = 0
  // 根因類（對舉 / 翻譯腔 / T1 模板 / 膨脹動詞殼 / 中文 Humanizer 專屬病灶）
  rawScore += Math.min(0.6, tells.t1Count * 0.14)
  rawScore += Math.min(0.5, syntax.total * 0.1)
  rawScore += Math.min(0.42, chHum.total * 0.12)
  rawScore += Math.min(0.45, (options.antithesisCount || 0) * 0.12)
  // v1.40 高質感敘事 AI 腔權重（帳本算帳／空指代與空誇／高冷對偶／史官流水帳）
  const ledger = scanLedgerMetaphors(s)
  const vague = scanVagueMystique(s)
  const detachedAph = scanDetachedAndAphorism(s)
  const chronicle = detectChronicleMontage(s)
  rawScore += Math.min(0.48, ledger.count * 0.14)
  if (Number(options.ledgerRecurringStreak || 0) >= 2 && ledger.count > 0) {
    rawScore += 0.16
  }
  rawScore += Math.min(0.30, vague.count * 0.10)
  rawScore += Math.min(0.28, detachedAph.total * 0.14)
  if (chronicle.triggered) rawScore += 0.18

  // 並發／節奏類（副詞密、同構、列表、抒情堆砌）
  rawScore += tells.softTriggered ? 0.14 : Math.min(0.08, tells.softCount * 0.02)
  rawScore += Math.min(0.18, ((health.isomorphic?.pairCount || 0) + (health.isomorphic?.tripleCount || 0) * 2) * 0.05)
  rawScore += (health.listPrefix?.runs?.length || 0) * 0.1
  rawScore += Math.min(0.12, tells.lyricCount * 0.025)

  // 節奏單調放大
  if (health.sentCv !== null && health.sentCv < 0.18 && sentCount > 3) {
    rawScore *= 1.35
  }

  // 具體細節錨點 ＋ 口語不完美痕跡抵銷（plainspoken concentration damping）
  const anchorHits = (s.match(CONCRETE_ANCHOR_RE) || []).length
  const imperfectionHits = (s.match(new RegExp(GENUINE_IMPERFECTION_RE.source, 'g')) || []).length
  if ((anchorHits / sentCount) > 0.3) rawScore *= 0.7
  if ((imperfectionHits / sentCount) > 0.25) rawScore *= 0.5

  const modalHits = (s.match(/[啊吧呢嘛喔哦啦耶呀]/g) || []).length
  const modalDensity = Number(((modalHits / Math.max(1, (s.match(/[\u4e00-\u9fff]/g) || []).length)) * 1000).toFixed(1))

  const score = Number(Math.min(2.0, rawScore).toFixed(3))
  const level = score <= 0.3 ? 'low' : score <= 0.6 ? 'mid' : score <= 1.0 ? 'high' : 'severe'
  return {
    score,
    level,
    tooShort,
    proseHanzi,
    anchorHits,
    imperfectionHits,
    modalDensity,
    ledgerHits: ledger.count,
    vagueHits: vague.count,
    detachedAphHits: detachedAph.total,
    chronicleMontage: chronicle.triggered,
  }
}

export function detectModelFamily(modelName = '') {
  const m = String(modelName || '').toLowerCase()
  if (/deepseek/.test(m)) {
    return {
      family: 'deepseek',
      dashStrict: true,
      dashLimit: 1.5,
      preGenPrior: '避免開局一口氣堆砌前史科普；減少破折號與過度規律的插敘；禁用帳本／算帳隱喻（算帳／拖帳／還帳／兩清／扯平／記一筆／籌碼）概括人情與對話；刻意輪換動作與感官細節，避免反覆使用「抬眼、指節、鼻腔／喉間漏出、睫毛水光、停了半拍」；禁止複讀反問一唱一和（「XX？」「……XX。」）、事後找補撇清（不算X，就只是Y）與抓字眼冷面拆台（聽起來不像X）。',
    }
  }
  if (/claude|sonnet|opus|haiku/.test(m)) {
    return {
      family: 'claude',
      dashStrict: true,
      dashLimit: 1.5,
      preGenPrior: '打破平滑漸進：壓力點允許節奏驟變；有直白動詞就別硬塞華麗比喻，結尾忌說教尾聲。',
    }
  }
  if (/gemini/.test(m)) {
    return {
      family: 'gemini',
      dashStrict: false,
      dashLimit: 3.5,
      preGenPrior: '減少過於工整的大團圓／收帳感，適度混用間接轉述替代全直引對白；勿強求每個場景都壓抑陰鬱。',
    }
  }
  if (/gpt|o[134]-|chatgpt/.test(m)) {
    return {
      family: 'gpt',
      dashStrict: false,
      dashLimit: 3.5,
      preGenPrior: '讓關鍵資訊透過現場觀察或物件誤會流出，而非依靠「旁人議論／街坊傳言」推進；收束反轉次數。',
    }
  }
  if (/qwen|tongyi/.test(m)) {
    return {
      family: 'qwen',
      dashStrict: false,
      dashLimit: 2.0,
      preGenPrior: '注意避免整齊對仗與說教式收束，保持動詞俐落。',
    }
  }
  if (/grok/.test(m)) {
    return {
      family: 'grok',
      dashStrict: false,
      dashLimit: 2.5,
      preGenPrior: '',
    }
  }
  if (/glm|chatglm/.test(m)) {
    return {
      family: 'glm',
      dashStrict: false,
      dashLimit: 2.0,
      preGenPrior: '',
    }
  }
  if (/minimax|abab/.test(m)) {
    return {
      family: 'minimax',
      dashStrict: false,
      dashLimit: 2.0,
      preGenPrior: '',
    }
  }
  if (/doubao/.test(m)) {
    return {
      family: 'doubao',
      dashStrict: false,
      dashLimit: 2.0,
      preGenPrior: '',
    }
  }
  if (/kimi|moonshot/.test(m)) {
    return {
      family: 'kimi',
      dashStrict: false,
      dashLimit: 2.5,
      preGenPrior: '進場節奏可更有變化，不必每幕都硬切中段開局。',
    }
  }
  return { family: 'unknown', dashStrict: false, dashLimit: 2.0, preGenPrior: '' }
}

// ── 22. 同一角色稱謂變體混用監測（來自 novel-skills ai_tells.py dim 40，純本地 0 Token） ──

export function checkAddressConsistency(text, aliasGroups = []) {
  const src = String(text ?? '')
  if (!src || !Array.isArray(aliasGroups) || !aliasGroups.length) return []
  const warnings = []
  for (const grp of aliasGroups) {
    const names = (Array.isArray(grp) ? grp : String(grp || '').split(/[|,，/]+/))
      .map((x) => x.trim())
      .filter((x) => x.length >= 1)
    if (names.length < 2) continue
    // 按長度降序避免子字串雙計
    const sorted = [...new Set(names)].sort((a, b) => b.length - a.length)
    let scan = src
    const counts = {}
    let total = 0
    for (const term of sorted) {
      let c = 0
      let at = 0
      while ((at = scan.indexOf(term, at)) !== -1) {
        c += 1
        scan = scan.slice(0, at) + '\u0001'.repeat(term.length) + scan.slice(at + term.length)
        at += term.length
      }
      if (c > 0) {
        counts[term] = c
        total += c
      }
    }
    if (total < 10) continue
    const major = Object.entries(counts).filter(([, c]) => (c / total) >= 0.15)
    if (major.length >= 2) {
      const variants = Object.keys(counts)
      warnings.push({
        baseName: names[0],
        total,
        counts: Object.fromEntries(major),
        evidenceList: [{
          kind: 'address_mix',
          character: names[0],
          quote: variants.map((v) => `${v}(${counts[v]})`).join(' / '),
          expected: `統一稱呼：${names[0]}`,
          source: 'addressConsistency',
        }],
      })
    }
  }
  return warnings
}

// ── 23. 修辭骨架分群冷卻 ＋ 指數衰減（ProsePolisher 上位替代，徹底取代字面 N-gram 意象） ──

const RHETORICAL_SKELETON_PATTERNS = Object.freeze([
  // 1. 比喻句架：「像是…一樣」「猶如…一般」
  /(?:像|彷彿|仿佛|猶如|宛若)(?:是)?一?[\u4e00-\u9fff]{2,6}(?:一樣|一样|一般|似的)/g,
  // 2. 量詞感官／情緒修飾架：「一抹冷笑」「一絲寒意」「一陣酸楚」
  /一(?:抹|絲|丝|縷|缕|股|陣|阵)[\u4e00-\u9fff]{2,4}/g,
  // 3. 身體微表情／聲線模板架：「眼底閃過」「嘴角勾起」「指尖微顫」「指節扣在」
  /(?:眼底|眼中|眸底|眸中|眉間|眉间|眉梢|嘴角|唇角|指尖|指節|指节|喉結|喉结|胸口|脊背|耳尖|聲音|声音|語氣|语气)(?:微微|輕輕|轻轻|漸漸|渐渐|驟然|骤然|猛地)?(?:泛起|浮起|掠過|掠过|閃過|闪过|透著|透着|帶著|带着|勾起|挑起|揚起|扬起|微顫|微颤|滾動|滚动|扣|抓|沿|抽|按|壓|压|碰|蜷|曲|抵|摩挲|一[\u4e00-\u9fff]|(?:發|发|收|壓|压|沉|冷|緊|紧|顫|颤)[\u4e00-\u9fff]?)/g,
  // 4. 光影／氛圍動詞架：「月光灑落」「夜色籠罩」「寒意瀰漫」
  /(?:月光|燈光|灯光|陽光|阳光|暮色|夜色|冷意|寒意|暖意|陰影|阴影|餘溫|余温|微光|氣息|气息|味道)(?:灑|洒|落|漫|籠罩|笼罩|瀰漫|弥漫|滲|渗|浮|映|纏|缠)[\u4e00-\u9fff]{1,3}/g,
  // 5. 情態動詞包覆架：「帶著幾分…」「透著一抹…」「染上一絲…」
  /(?:帶著|带着|透著|透着|泛著|泛着|藏著|藏着|染上|噙著|噙着)一?(?:抹|絲|丝|幾分|几分|些許|些许|難以|难以|不易)?[\u4e00-\u9fff]{2,4}/g,
  // 6. 鼻腔／喉間漏出與睫毛水光慣癖架（DeepSeek V4.1F 高頻）
  /(?:從|从)?(?:鼻腔|喉間|喉间)(?:裡|里)?漏出[\u4e00-\u9fff]{0,4}|睫毛(?:上|下頭|下头)?[\u4e00-\u9fff]{0,4}(?:水光|顫|颤)/g,
])

export function isRhetoricalSkeleton(term) {
  const s = String(term ?? '').trim()
  if (s.length < 3 || s.length > 14) return false
  return RHETORICAL_SKELETON_PATTERNS.some((re) => {
    const testRe = new RegExp(`^(?:${re.source})$`)
    return testRe.test(s)
  })
}

export function extractRhetoricalSkeletons(text, { minCount = 2, limit = 6, excludeTerms = [] } = {}) {
  const src = String(text ?? '')
  const narration = src
    .split('\n')
    .filter((l) => !isDialogueLine(l))
    .join('\n')
  if ((narration.match(/[\u4e00-\u9fff]/g) || []).length < 30) return {}

  const autoExcluded = detectLikelyProperNouns(src)
  const allExcluded = [...new Set([...(Array.isArray(excludeTerms) ? excludeTerms : []), ...autoExcluded])]
  const segments = narration.split(/[，。！？；：、\n「」『』“”"（）()【】《》]+/).filter(Boolean)

  const counts = new Map()
  for (const seg of segments) {
    for (const pattern of RHETORICAL_SKELETON_PATTERNS) {
      const re = new RegExp(pattern.source, 'g')
      for (const m of seg.matchAll(re)) {
        const term = m[0].trim()
        if (term.length < 3 || IMAGERY_COMMON_WORDS.has(term)) continue
        if (isCooldownExcludedTerm(term, allExcluded)) continue
        counts.set(term, (counts.get(term) || 0) + 1)
      }
    }
  }

  const hits = Array.from(counts.entries())
    .filter(([, c]) => c >= minCount)
    .sort((a, b) => (b[1] - a[1]) || (b[0].length - a[0].length))

  const kept = {}
  const keptTerms = []
  for (const [term, c] of hits) {
    if (keptTerms.some((k) => k.includes(term) || term.includes(k))) continue
    kept[term] = c
    keptTerms.push(term)
    if (keptTerms.length >= limit) break
  }
  return kept
}

export function computeDecayedCooldown(history = [], { decay = 0.72, excludeTerms = [], limit = 5 } = {}) {
  if (!Array.isArray(history) || !history.length) return []
  const scores = new Map()
  const turnSets = new Map()
  const len = history.length

  for (let i = 0; i < len; i++) {
    const h = history[i]
    if (!h || typeof h !== 'object') continue
    const age = len - 1 - i
    const weight = Math.pow(decay, age)
    const turnTag = h.turn ?? i

    const addMap = (obj, requireSkeletonCheck = false) => {
      if (!obj || typeof obj !== 'object') return
      for (const [w, cnt] of Object.entries(obj)) {
        if (isCooldownExcludedTerm(w, excludeTerms)) continue
        if (requireSkeletonCheck && !isRhetoricalSkeleton(w)) continue
        const n = Math.max(0, Number(cnt) || 0)
        if (!n) continue
        scores.set(w, (scores.get(w) || 0) + n * weight)
        if (!turnSets.has(w)) turnSets.set(w, new Set())
        turnSets.get(w).add(turnTag)
      }
    }

    addMap(h.microActions, false)
    if (h.skeletons) {
      addMap(h.skeletons, false)
    } else if (h.dynamicImages) {
      // 兼容舊版歷史：僅保留符合修辭骨架的詞彙，自動過濾「地圖」等普通名詞
      addMap(h.dynamicImages, true)
    }
  }

  return Array.from(scores.entries())
    .filter(([w, score]) => {
      const tCount = turnSets.get(w)?.size || 0
      return (tCount >= 2 && score >= 2.1) || tCount >= 3
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w)
}

export function computeMotifCooldown(history = [], { minTurns = 2, singleTurnBurst = 3 } = {}) {
  if (!Array.isArray(history) || !history.length) return []
  const recent = history.slice(-4)
  const turnSets = new Map()
  const latestCounts = new Map()
  for (let i = 0; i < recent.length; i++) {
    const h = recent[i]
    if (!h || typeof h !== 'object' || !h.motifs || typeof h.motifs !== 'object') continue
    const turnTag = h.turn ?? i
    for (const [k, cnt] of Object.entries(h.motifs)) {
      const n = Math.max(0, Number(cnt) || 0)
      if (!n) continue
      if (!turnSets.has(k)) turnSets.set(k, new Set())
      turnSets.get(k).add(turnTag)
      if (i === recent.length - 1) latestCounts.set(k, n)
    }
  }
  const out = []
  const allMotifs = new Set([...turnSets.keys(), ...latestCounts.keys()])
  for (const k of allMotifs) {
    const tCount = turnSets.get(k)?.size || 0
    const lastN = latestCounts.get(k) || 0
    if (tCount >= minTurns || lastN >= singleTurnBurst) {
      out.push(k)
    }
  }
  return out
}

// ── 24. 純文字行為自適應 ＋ 開場類型追蹤（取代模型名稱猜測） ──

const OPENING_WEATHER_TIME_RE = /(?:清晨|傍晚|夜色|深夜|凌晨|午後|午后|次日|第二天|轉眼|转眼|陽光|阳光|月光|窗外|微風|微风|細雨|细雨|雨聲|雨声|暮色|夕陽|夕阳|空氣裡|空气里|時間來到|时间来到|天色|晨光|日光|燈光|灯光|雨點|雨点|風聲|风声|鈴聲|铃声|鐘聲|钟声|下課|下课|散朝|入夜|正午|黃昏|黄昏|黎明|廊下|窗邊|窗边|大殿|教室裡|教室里|客棧|客栈|室內|室内)/
const OPENING_MICRO_RE = /^(?:他|她|[\u4e00-\u9fff]{2,4})(?:[^。！？\n]{0,8})(?:微微|輕輕|轻轻|緩緩|缓缓)?(?:靠在|坐在|站在|望著|望着|盯著|盯着|低著頭|低着头|端著|端着|捏著|捏着|握著|握着|垂下|抬起|皺|皱|抿|勾起|看|望|盯|嘆|叹|站|坐|沉默|沒有說話|没有说话|神色|目光|視線|视线|眉|眼|嘴角)/
const OPENING_ACTION_RE = /(?:推開|推开|踹開|踹开|抓起|一把|衝進|冲进|拔出|甩開|甩开|拍在|扣住|拽住|砸在|轉身|转身|走進|走进|走出|步入|踏進|踏进|停下|邁步|迈步|拉開|拉开|合上|翻開|翻开|遞過|递过|放下|拿起|起身|站起|坐下|敲了敲|叩了叩|接過|接过)/

const VS_LEAK_LINE_PATTERNS = Object.freeze([
  /^\s*【(?:動筆前(?:強制)?步驟|动笔前(?:强制)?步骤|思考期取樣|思考期取样)[｜|]\s*Verbalized Sampling[^】\n]*】\s*$/i,
  /^\s*[12][.)、]\s*(?:直覺套路|直觉套路|改採方案|改采方案)(?:\s*[（(][^）)\n]{0,24}[）)])?\s*[：:].*$/i,
  /^\s*[^\n「『“"」』”"｜|]{1,16}一下\s*[｜|]\s*(?:先想|先思考|取樣|取样|思考)\s*[：:][^\n]*$/,
  /^\s*(?:[（(【\[]?\s*(?:先想|思考|取樣|取样|動筆前|动笔前|VS)\s*[）)】\]]?\s*[：:]|[^\n「『“"」』”"｜|]{1,16}\s*[｜|]\s*(?:先想|取樣|取样)\s*[：:])[^\n]*(?:(?:最常見|最常见|第一直覺|第一直觉|直覺套路|直觉套路)[^\n]*(?:反套路|改採|改采|換個|换个|避開|避开|p≈0\.\d)|p≈0\.\d[^\n]*p≈0\.\d)/i,
])

export function isVerbalizedSamplingLeakLine(line) {
  const s = String(line ?? '').trim()
  if (!s || /^[「『“"]/.test(s)) return false
  return VS_LEAK_LINE_PATTERNS.some((re) => re.test(s))
}

export function stripNonNarrativeBlocks(text) {
  let s = String(text ?? '')
  s = s.replace(/<!--[\s\S]*?-->/g, '\n')
  s = s.replace(/```[\s\S]*?```/g, '\n')
  s = s.replace(/\[\[(?:\/)?(?:group_reply|char)(?::[^\]\r\n]{1,120})?\]\]/gi, '\n')
  s = s.replace(/<(style|script|details|table)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '\n')
  s = s.replace(
    /<([a-z0-9_-]*(?:think|thinking|thought|reasoning|planning|plan|analysis|scratchpad|ooc|system_note|tucao|izumiedit|mvu(?:_?update)?|tavern_vars?|memory_?edit|memory|update_?variable|variables?|var_?update|status(?:_?bar)?|game_?status|world_?state|state_?update|summary|plot_?summary|recap|choices?|options?|next_?options|metadata|system_?info|gm_?note|author_?note|world_?info)~?)(?:\s[^>]*)?>[\s\S]*?<\/\1\s*>/gi,
    '\n'
  )
  s = s.replace(
    /<\/?(?:story_continuation|story|content|narrative|response|output|body_text|chapter|now_plot)(?:\s[^>]*)?>/gi,
    '\n'
  )
  s = s.split('\n').filter((line) => !isVerbalizedSamplingLeakLine(line)).join('\n')
  return s
}

export function isNonNarrativeHeaderLine(line) {
  const s = String(line ?? '').trim()
  if (!s) return true
  if (isVerbalizedSamplingLeakLine(s)) return true
  if (/^[<`]/.test(s)) return true
  if (/^#{1,6}\s/.test(s)) return true
  if (/^(?:[-*_─—=]{3,})$/.test(s)) return true
  if (/^(?:\*\*|__)[^*_]{1,48}(?:\*\*|__)$/.test(s)) return true
  if (/^[-*•·]\s+[^「『“"\n]{1,16}[：:]/.test(s)) return true
  if (/^\d+[.)、]\s*[\[【]/.test(s)) return true
  if (/^(?:【[^】]{1,28}】|\[[^\]]{1,28}\])(?:\s*[^\u4e00-\u9fff]{0,8}|\s*[^。！？\n]{0,24})$/.test(s) && !/[。！？]/.test(s) && s.length <= 40) {
    return true
  }
  if (/^(?:時間|时间|地點|地点|日期|場景|场景|當前|当前|狀態|状态)[：:]/.test(s) && !/[。！？]/.test(s) && s.length <= 48) {
    return true
  }
  if (/^(?:NPC(?:名稱|名称)|角色|人物|回合|章節|章节|節點|节点|幕次|Scene|Turn)\s*[：:]/i.test(s) && !/[。！？]/.test(s) && s.length <= 48) {
    return true
  }
  if (
    s.length <= 36
    && !/[。！？，,；;「『“”"…—]/.test(s)
    && /^[\u4e00-\u9fffA-Za-z0-9\s()（）\[\]【】-]+[·・•｜|][\u4e00-\u9fffA-Za-z0-9\s()（）\[\]【】·・•｜|-]+$/.test(s)
  ) {
    return true
  }
  return false
}

export function classifyTurnOpening(text) {
  const firstPara = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .find((l) => !isNonNarrativeHeaderLine(l)) || ''
  if (!firstPara) return 'other'
  if (/^[「『“"]/.test(firstPara)) return 'dialogue'
  const lead = firstPara.slice(0, 60)
  if (OPENING_WEATHER_TIME_RE.test(lead)) return 'weather_time'
  if (OPENING_MICRO_RE.test(lead)) return 'character_micro'
  if (OPENING_ACTION_RE.test(lead)) return 'action'
  return 'other'
}

const INTERVIEW_TAIL_QUESTION_RE = /你(?:覺得|觉得|怎麼看|怎么看|打算|準備|准备|想(?:好|要)?|要不要|是否|會不會|会不会|覺得呢|觉得呢|怎麼想|怎么想|下一步|有什麼打算|有什么打算|想先)[^。！？\n]{0,16}[？?]\s*[」』”"]?\s*$/
const WAITING_ENDING_RE = /在等(?:著|着|待)?[^。！？\n]{1,18}[。…]*\s*$/

export function classifyTurnEnding(text) {
  const paras = stripNonNarrativeBlocks(text)
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => !isNonNarrativeHeaderLine(l))
  const lastPara = paras.length ? paras[paras.length - 1] : ''
  if (!lastPara) return 'sensory_action'
  if (/(?:……|\.{3,})\s*[」』”"]?\s*$/.test(lastPara)) return 'ellipsis_hang'
  if (INTERVIEW_TAIL_QUESTION_RE.test(lastPara)) return 'interview_question'
  if (WAITING_ENDING_RE.test(lastPara)) return 'waiting_ending'
  if (/[？?]\s*[」』”"]?\s*$/.test(lastPara)) return 'rhetorical_question'
  if (/(?:這才明白|这才明白|忽然懂了|從此|从此|一切才剛開始|一切才刚开始|命運的齒輪|命运的齿轮|心中湧起|心中涌起|不再猶豫|不再犹豫|心中已有答案|終於明白|终于明白)/.test(lastPara)) {
    return 'tidy_summary'
  }
  if (/[」』”"]\s*$/.test(lastPara)) return 'dialogue_hook'
  return 'sensory_action'
}

export function analyzeTurnBehavioralMetrics(text, health = {}, metrics = {}) {
  const s = stripNonNarrativeBlocks(text)
  const paras = s.split(/\n+/).map((l) => l.trim()).filter((l) => !isNonNarrativeHeaderLine(l))
  let frontLoadChars = 0
  let nonDialCount = 0
  for (const p of paras) {
    if (/[「『“"]/.test(p)) break
    frontLoadChars += (p.match(/[\u4e00-\u9fff]/g) || []).length
    nonDialCount += 1
    if (nonDialCount >= 3) break
  }
  const dialParas = paras.filter((p) => /[「『“"]/.test(p)).length
  const directSpeechRatio = paras.length >= 5
    ? Number((dialParas / paras.length).toFixed(2))
    : 0
  const hanziCount = (s.match(/[\u4e00-\u9fff]/g) || []).length
  const computedDashPer1k = metrics.dashPer1k != null
    ? Number(metrics.dashPer1k)
    : (hanziCount > 0
      ? Number(((Number(metrics.dashOutside ?? (s.match(/——|──/g) || []).length) / hanziCount) * 1000).toFixed(2))
      : 0)
  return {
    dashPer1k: computedDashPer1k,
    frontLoadChars,
    directSpeechRatio,
    paragraphs: paras.length,
    embodiedHits: Number(health?.embodied?.hits || 0),
    openingKind: classifyTurnOpening(s),
    endingKind: classifyTurnEnding(s),
  }
}

export function deriveBehavioralAdaptation(history = []) {
  if (!Array.isArray(history) || !history.length) {
    return { active: false, dashLimit: 2.0, hints: [], openingMonotony: '', endingMonotony: '', summary: '' }
  }
  const recent = history.slice(-3).map((h) => h?.behavior).filter(Boolean)
  const hints = []
  let dashLimit = 2.0
  const summaryParts = []

  if (recent.length >= 2) {
    const avgDash = recent.reduce((acc, b) => acc + (Number(b.dashPer1k) || 0), 0) / recent.length
    if (avgDash >= 2.2) {
      dashLimit = 1.5
      hints.push('近期破折號偏密，請多用逗號或短句切分替代破折號。')
      summaryParts.push('收緊破折號線(1.5)')
    } else if (avgDash <= 0.7) {
      dashLimit = 3.5
      summaryParts.push('放寬破折號線(3.5)')
    }

    const frontLoadCount = recent.filter((b) => (b.frontLoadChars || 0) >= 240).length
    if (frontLoadCount >= 2) {
      hints.push('近期開局常先鋪陳大段背景說明，本輪請邊動作邊透出資訊，盡早進入現場互動。')
      summaryParts.push('抑開局前史堆砌')
    }

    const highDialCount = recent.filter((b) => (b.paragraphs || 0) >= 5 && (b.directSpeechRatio || 0) >= 0.78).length
    if (highDialCount >= 2) {
      hints.push('近期幾乎全篇直引對白，可適度穿插簡短動作敘述或間接轉述調節節奏。')
      summaryParts.push('調和純對白節奏')
    }

    const embodiedCount = recent.filter((b) => (b.embodiedHits || 0) >= 3).length
    if (embodiedCount >= 2) {
      hints.push('近期情緒描寫過度依賴生理反應詞，可偶爾直接點明情緒或改用乾脆舉動呈現。')
      summaryParts.push('降頻生理渲染')
    }
  }

  let openingMonotony = ''
  let endingMonotony = ''
  if (recent.length >= 3) {
    const kinds = recent.slice(-3).map((b) => b.openingKind)
    if (kinds.every((k) => k === 'weather_time') || kinds.every((k) => k === 'character_micro')) {
      openingMonotony = kinds[0]
      hints.push('最近連續 3 輪皆以「時間天氣／靜態神態」破題，本輪請改用一句突發對白、物件特寫或進行中的動作直接開場。')
      summaryParts.push(`打破連續${openingMonotony === 'weather_time' ? '景時' : '神態'}開場`)
    }
    const ends = recent.slice(-3).map((b) => b.endingKind)
    if (ends[0] && ends[0] !== 'sensory_action' && ends.every((e) => e === ends[0])) {
      endingMonotony = ends[0]
      const endLabels = {
        ellipsis_hang: '省略號懸停',
        rhetorical_question: '反問句',
        interview_question: '客服拋球尾問',
        waiting_ending: '被動等待收尾',
        dialogue_hook: '對白鉤子',
        tidy_summary: '心理總結',
      }
      hints.push(`最近連續 3 輪皆以「${endLabels[endingMonotony] || endingMonotony}」收尾，本輪請改停在具體動作或環境小質感上自然收束。`)
      summaryParts.push(`打破連續${endLabels[endingMonotony] || endingMonotony}收尾`)
    }
  }

  return {
    active: recent.length >= 2,
    dashLimit,
    hints,
    openingMonotony,
    endingMonotony,
    summary: summaryParts.join(' · '),
  }
}

// ── 25. 網文出戲／大綱元文本、工具殘片洩漏與半截斷尾守門（純本地 0 Token） ──

const META_LEAK_LINE_PATTERNS = Object.freeze([
  /^\s*[（(【\[]?\s*(?:未完待續|未完待续|待續|待续|本章完|本節完|本节完|全文完|下集預告|下集预告)\s*[）)】\]]?\s*[。！!.]?\s*$/,
  /^\s*[（(【\[]?\s*(?:本輪字數|本轮字数|字數統計|字数统计|總字數|总字数|共約|共约)\s*[：:]?\s*[\d,，]+\s*字?\s*[）)】\]]?\s*$/,
  /^\s*(?:【(?:本節重點|本节重点|劇情摘要|剧情摘要|作者的話|作者的话|系統提示|系统提示|下章預告|下章预告|備註|备注|寫作思路|写作思路)】|\[OOC[:：\s]|[（(]OOC[:：\s]|註[：:]\s*以上[為为]|注[：:]\s*以上[為为])/i,
])

const TOOL_XML_TRACE_PATTERNS = Object.freeze([
  { label: '<skill_content>…</skill_content>', re: /<skill_content\b[^>]*>[\s\S]*?<\/skill_content>/gi },
  { label: '<skill_resources>…</skill_resources>', re: /<skill_resources\b[^>]*>[\s\S]*?<\/skill_resources>/gi },
  { label: '<skill_instructions>…</skill_instructions>', re: /<skill_instructions\b[^>]*>[\s\S]*?<\/skill_instructions>/gi },
  { label: '<tool_call>…</tool_call>', re: /<tool_call\b[^>]*>[\s\S]*?<\/tool_call>/gi },
  { label: '<tool_result>…</tool_result>', re: /<tool_result\b[^>]*>[\s\S]*?<\/tool_result>/gi },
  { label: '<function_calls>…</function_calls>', re: /<function_calls\b[^>]*>[\s\S]*?<\/function_calls>/gi },
  { label: '<invoke>…</invoke>', re: /<invoke\b[^>]*>[\s\S]*?<\/invoke>/gi },
  { label: '<think>…</think>', re: /<(?:think|thought)\b[^>]*>[\s\S]*?<\/(?:think|thought)>/gi },
  { label: '<acg_planning_done>…</acg_planning_done>', re: /<acg_planning_done\b[^>]*>\s*<\/acg_planning_done>/gi },
  { label: '<story_continuation>', re: /<\/?story_continuation\s*>/gi },
  { label: '[破損工具關閉標籤]', re: /(?:<\/?(?:aar_value|arg|parameter|invoke|tool_call|tool_result|function_calls)\b[^>]*>\s*){2,}(?:<(?:status|message)\b[^>]*>[\s\S]{0,120}<\/(?:status|message)>\s*)*(?:<\/(?:tool_result|function_calls|invoke)>\s*)*/gi },
  { label: '[孤立工具關閉標籤]', re: /<\/(?:aar_value|invoke|tool_call|tool_result|function_calls|skill_content|skill_resources|skill_instructions)\s*>/gi },
])

const KNOWN_TRACE_TOOL_NAMES = '(?:tavern_read_variables|query_lorebook|read_lorebook|list_lorebook|grep_lorebook|worldbook_list|worldbook_grep|tavern_recall_history|tavern_read_skill_reference|skill|submit_story)'
const FENCED_TOOL_JSON_RE = new RegExp(
  '```(?:json|tool_call|tool)?\\s*\\r?\\n\\s*\\{[\\s\\S]*?"(?:name|tool)"\\s*:\\s*"' + KNOWN_TRACE_TOOL_NAMES + '"[\\s\\S]*?\\}\\s*\\r?\\n```',
  'gi'
)
const EXACT_FENCED_TOOL_JSON_RE = new RegExp(
  '^```(?:json|tool_call|tool)?\\s*\\r?\\n\\s*\\{[\\s\\S]*?"(?:name|tool)"\\s*:\\s*"' + KNOWN_TRACE_TOOL_NAMES + '"[\\s\\S]*?\\}\\s*\\r?\\n```$',
  'i'
)
const PROTECTED_TOOL_TRACE_HTML_RE = /<(?:skill_content|skill_resources|skill_instructions|tool_call|tool_result|function_calls|invoke)\b[^>]*>/i

const TOOL_META_PREFIX_LINE_RE = /^(?:[ \t]*\r?\n)*(?:(?:好的|明白|收到|嗯)[，,。！!]?\s*)?(?:我先|先|正在|已|已经|已經)(?:为你|为您|為你|為您|帮你|帮您|幫你|幫您)?(?:调用|調用|使用|查询|查詢|查阅|查閱|读取|讀取|检索|檢索|加载|加載|載入|召回)(?:了)?(?:一下)?(?:当前|當前)?(?:[ \t]*一下)?(?:变量|變數|状态变量|狀態變數|世界书|世界書|设定集|設定集|历史|歷史|历史记录|歷史記錄|剧情历史|劇情歷史|技能|\s*skill\b)[^\n]{0,80}[：:。!！]?\s*(?:\r?\n+|$)/i

export function isFencedToolJsonBlock(text) {
  const trimmed = String(text ?? '').trim()
  return Boolean(trimmed) && EXACT_FENCED_TOOL_JSON_RE.test(trimmed)
}

export function isProtectedToolTraceHtml(text) {
  return PROTECTED_TOOL_TRACE_HTML_RE.test(String(text ?? ''))
}

export function scanAndCleanMetaLeakage(text, { clean = true, whitelist = [], isLeadingText = true, allowEmpty = false } = {}) {
  const src = String(text ?? '')
  if (!src) {
    return {
      text: src,
      removedCount: 0,
      detectedCount: 0,
      removedLines: [],
      toolTraceRemovedCount: 0,
      toolTraceDetectedCount: 0,
      vsLeakDetectedCount: 0,
      vsLeakRemovedCount: 0,
      truncatedEnding: false,
      truncatedSample: '',
    }
  }
  const wl = Array.isArray(whitelist) ? whitelist : parseWhitelistLines(whitelist)
  const hitsWhitelistLiteral = (snippet) => wl.length > 0 && wl.some((w) => snippet.includes(w))

  let workText = src
  let toolTraceDetectedCount = 0
  let toolTraceRemovedCount = 0
  const removedLines = []
  let removedLeadingBlock = false

  // Phase A: 剝離模型偶發洩漏的工具／技能 XML 標籤與 fenced 工具 JSON 塊
  for (const { label, re } of TOOL_XML_TRACE_PATTERNS) {
    re.lastIndex = 0
    workText = workText.replace(re, (m, offset) => {
      if (hitsWhitelistLiteral(m)) return m
      toolTraceDetectedCount += 1
      removedLines.push(label)
      if (!clean) return m
      if (offset === 0) removedLeadingBlock = true
      toolTraceRemovedCount += 1
      return ''
    })
  }
  FENCED_TOOL_JSON_RE.lastIndex = 0
  workText = workText.replace(FENCED_TOOL_JSON_RE, (m, offset) => {
    if (hitsWhitelistLiteral(m)) return m
    toolTraceDetectedCount += 1
    removedLines.push('[工具JSON殘片]')
    if (!clean) return m
    if (offset === 0) removedLeadingBlock = true
    toolTraceRemovedCount += 1
    return ''
  })

  // Phase B: 保守清理正文開頭的工具過程元敘述過渡行（絕不碰引號對話）
  if (isLeadingText) {
    if (clean) {
      let prev
      do {
        prev = workText
        const trimmedStart = workText.trimStart()
        if (!trimmedStart || /^[「『“"]/.test(trimmedStart)) break
        const replaced = workText.replace(TOOL_META_PREFIX_LINE_RE, (m) => {
          if (hitsWhitelistLiteral(m)) return m
          toolTraceDetectedCount += 1
          toolTraceRemovedCount += 1
          removedLeadingBlock = true
          const snippet = m.trim().slice(0, 48)
          if (snippet) removedLines.push(snippet)
          return ''
        })
        workText = replaced
      } while (workText !== prev)
    } else {
      const trimmedStart = workText.trimStart()
      if (trimmedStart && !/^[「『“"]/.test(trimmedStart)) {
        const m = workText.match(TOOL_META_PREFIX_LINE_RE)
        if (m && !hitsWhitelistLiteral(m[0])) {
          toolTraceDetectedCount += 1
          const snippet = m[0].trim().slice(0, 48)
          if (snippet) removedLines.push(snippet)
        }
      }
    }
  }

  // Phase C: 掃描並清理網文出戲／字數統計／大綱元資料獨立行
  const masked = wl.length ? maskWhitelistSpans(workText, wl).text : workText
  const lines = workText.split('\n')
  const maskedLines = masked.split('\n')
  let metaLineDetectedCount = 0
  let metaLineRemovedCount = 0
  let vsLeakDetectedCount = 0
  let vsLeakRemovedCount = 0
  let hasKeptNonEmptyLine = false
  const keptLines = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const mTrim = (maskedLines[i] || '').trim()
    const isWhitelisted = mTrim.includes(WHITELIST_MASK_CHAR)
    const isVsLeak = Boolean(trimmed) && !isWhitelisted && isVerbalizedSamplingLeakLine(trimmed)
    const isGenericMeta = !isVsLeak && Boolean(trimmed) && !/[「『“"」』”"]/.test(trimmed) && !isWhitelisted
      && META_LEAK_LINE_PATTERNS.some((re) => re.test(trimmed))
    const isMeta = isVsLeak || isGenericMeta

    if (isMeta) {
      metaLineDetectedCount += 1
      if (isVsLeak) vsLeakDetectedCount += 1
      removedLines.push(trimmed.slice(0, 48))
      if (clean) {
        metaLineRemovedCount += 1
        if (isVsLeak) vsLeakRemovedCount += 1
        if (!hasKeptNonEmptyLine) removedLeadingBlock = true
      } else {
        keptLines.push(line)
        if (trimmed) hasKeptNonEmptyLine = true
      }
    } else {
      keptLines.push(line)
      if (trimmed) hasKeptNonEmptyLine = true
    }
  }

  let outText = clean ? keptLines.join('\n') : workText
  if (clean && (toolTraceRemovedCount > 0 || metaLineRemovedCount > 0)) {
    outText = outText.replace(/\n{3,}/g, '\n\n')
    if (removedLeadingBlock) {
      outText = outText.replace(/^\n+/, '')
    }
    if (/\n$/.test(src) && outText.length > 0 && !/\n$/.test(outText)) outText += '\n'
  }

  const detectedCount = toolTraceDetectedCount + metaLineDetectedCount
  let removedCount = clean ? (toolTraceRemovedCount + metaLineRemovedCount) : 0

  // 安全防呆：禁止把非空輸入清成全空（除非允許於多段切分中的純殘片子段）
  if (clean && !allowEmpty && src.trim() && !outText.trim()) {
    outText = src
    removedCount = 0
    toolTraceRemovedCount = 0
    vsLeakRemovedCount = 0
  }

  // 半截斷尾檢查（不改寫，僅標記警示）
  const lastLine = outText.split('\n').map((l) => l.trim()).filter(Boolean).pop() || ''
  const lastHanzi = (lastLine.match(/[\u4e00-\u9fff]/g) || []).length
  const endsCleanly = /(?:[。！？!?…」』”"~～>）)】\]：:]|——)$/.test(lastLine)
  const openQuotes = (lastLine.match(/[「『“]/g) || []).length
  const closeQuotes = (lastLine.match(/[」』”]/g) || []).length
  const truncatedEnding = Boolean(lastLine) && (
    (lastHanzi >= 10 && !endsCleanly)
    || (openQuotes > closeQuotes)
  )

  return {
    text: outText,
    removedCount,
    detectedCount,
    removedLines: [...new Set(removedLines)].slice(0, 6),
    toolTraceRemovedCount: clean ? toolTraceRemovedCount : 0,
    toolTraceDetectedCount,
    vsLeakDetectedCount,
    vsLeakRemovedCount: clean ? vsLeakRemovedCount : 0,
    truncatedEnding,
    truncatedSample: truncatedEnding ? lastLine.slice(-36) : '',
  }
}

// ── 26. 結構化模型錯誤分類（含純思考無正文偵測）與插件存儲容量預算保護（借鑑 STcontext） ──

const MODERATION_SIGNAL_RE = /(?:data_inspection_failed|content[_ -]?(?:filter|policy)|safety[_ -]?(?:filter|policy|violation)|prohibited[_ -]?content|inappropriate|內容審核|内容审核|違規內容|违规内容)/i
const MODERATION_CODES = new Set([
  'content_filter', 'content_policy_violation', 'safety', 'recitation',
  'blocklist', 'prohibited_content', 'spii',
])
const CONTEXT_CODES = new Set([
  'context_length_exceeded', 'context_window_exceeded', 'input_too_long', 'prompt_too_long',
])
const OUTPUT_LIMIT_CODES = new Set(['length', 'max_tokens', 'max-tokens'])
const NETWORK_ERR_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_SOCKET'])

export function classifyModelFailure(errorOrFailure, meta = {}) {
  if (meta?.reasoningOnly) {
    return {
      code: 'REASONING_ONLY',
      message: '模型將輸出額度全耗在思考過程，未回傳正文（請降低校對模型推理強度或切換非推理模型）',
      isModeration: false,
      retryable: false,
      httpStatus: undefined,
    }
  }

  const rawMsg = typeof errorOrFailure === 'string'
    ? errorOrFailure
    : String(errorOrFailure?.message || errorOrFailure?.error?.message || '')
  const reason = String(meta?.finishReason || errorOrFailure?.finishReason || '').toLowerCase()
  const pCode = String(errorOrFailure?.code || errorOrFailure?.error?.code || '').toLowerCase()
  const pType = String(errorOrFailure?.type || errorOrFailure?.error?.type || '').toLowerCase()
  const errName = String(errorOrFailure?.name || '')

  let httpStatus = Number.isInteger(meta?.status)
    ? meta.status
    : (Number.isInteger(errorOrFailure?.status)
      ? errorOrFailure.status
      : (Number.isInteger(errorOrFailure?.code) ? errorOrFailure.code : undefined))
  if (httpStatus === undefined) {
    const sm = rawMsg.match(/(?:^|\b|HTTP\s+)(401|404|408|410|429|5\d{2})(?:\b|\s|$)/i)
    if (sm) httpStatus = Number(sm[1])
  }

  if (reason === 'aborted' || errName === 'AbortError' || /\b(?:aborted|stale-version)\b/i.test(rawMsg)) {
    return {
      code: 'REQUEST_ABORTED',
      message: '請求已中止（可能因回退或重新生成）',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (
    MODERATION_CODES.has(reason)
    || MODERATION_CODES.has(pCode)
    || MODERATION_CODES.has(pType)
    || MODERATION_SIGNAL_RE.test(rawMsg)
  ) {
    return {
      code: 'CONTENT_FILTERED',
      message: '服務商因內容審核或輸出限制攔截了本次請求',
      isModeration: true,
      retryable: false,
      httpStatus,
    }
  }
  if (OUTPUT_LIMIT_CODES.has(reason) || OUTPUT_LIMIT_CODES.has(pCode)) {
    return {
      code: 'OUTPUT_LIMIT',
      message: '模型輸出達長度上限被截斷（建議減少批次或換更大輸出窗口模型）',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (
    CONTEXT_CODES.has(pCode)
    || CONTEXT_CODES.has(pType)
    || /context[_ -](?:length|window)[_ -]exceeded|maximum context length|(?:input|prompt).{0,40}(?:too long|exceeds?.{0,30}(?:token|limit))|上下文.{0,12}(?:超限|超過|超过)/i.test(rawMsg)
  ) {
    return {
      code: 'CONTEXT_OVERFLOW',
      message: '請求超出模型上下文長度上限',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (
    httpStatus === 410
    || /end of life|deprecated|no longer available/i.test(rawMsg)
    || (httpStatus === 404 && /model/i.test(rawMsg))
  ) {
    return {
      code: 'MODEL_GONE',
      message: '所選模型已下線或不存在（請至校對設定更換校對模型）',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (
    httpStatus === 401
    || pCode === 'invalid_api_key'
    || pCode === 'authentication_error'
    || pCode === 'permission_denied'
    || pType === 'authentication_error'
  ) {
    return {
      code: 'AUTH_FAILED',
      message: '模型介面認證失敗（401），請檢查服務商 API Key',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (pCode === 'insufficient_quota' || pType === 'insufficient_quota' || /insufficient[_ ]quota|餘額不足|余额不足/i.test(rawMsg)) {
    return {
      code: 'QUOTA_EXCEEDED',
      message: '服務商額度不足，無法呼叫校對模型',
      isModeration: false,
      retryable: false,
      httpStatus,
    }
  }
  if (httpStatus === 429 || pCode === 'rate_limit_exceeded' || pType === 'rate_limit_exceeded') {
    return {
      code: 'RATE_LIMITED',
      message: '模型請求過於頻繁（429 限流），請稍後重試',
      isModeration: false,
      retryable: true,
      httpStatus,
    }
  }
  if (
    httpStatus === 408
    || httpStatus === 504
    || errName === 'TimeoutError'
    || pCode === 'etimedout'
    || /model-timeout|timed?\s*out|ETIMEDOUT|UND_ERR_(?:CONNECT|HEADERS|BODY)_TIMEOUT/i.test(rawMsg)
  ) {
    return {
      code: 'REQUEST_TIMEOUT',
      message: '模型請求逾時，未取得完整正文',
      isModeration: false,
      retryable: true,
      httpStatus,
    }
  }
  if (reason === 'malformed_function_call' || reason === 'unexpected_tool_call') {
    return {
      code: 'TOOL_PROTOCOL',
      message: '模型回傳的工具呼叫格式異常',
      isModeration: false,
      retryable: true,
      httpStatus,
    }
  }
  if (httpStatus >= 500) {
    return {
      code: 'PROVIDER_UNAVAILABLE',
      message: `模型服務暫時不可用（HTTP ${httpStatus}），請稍後重試`,
      isModeration: false,
      retryable: true,
      httpStatus,
    }
  }
  const upperCode = String(errorOrFailure?.code || errorOrFailure?.cause?.code || '')
  if (NETWORK_ERR_CODES.has(upperCode) || /fetch failed|network error/i.test(rawMsg)) {
    return {
      code: 'NETWORK_ERROR',
      message: '模型連線失敗或中斷',
      isModeration: false,
      retryable: true,
      httpStatus,
    }
  }

  const bounded = rawMsg.replace(/\s+/g, ' ').trim().slice(0, 120)
  return {
    code: 'PROVIDER_ERROR',
    message: bounded ? `模型呼叫失敗：${bounded}` : `模型呼叫失敗${httpStatus ? `（HTTP ${httpStatus}）` : ''}`,
    isModeration: false,
    retryable: false,
    httpStatus,
  }
}

export const DEFAULT_PLUGIN_DATA_LIMIT_BYTES = 250 * 1024
export const SOFT_PLUGIN_DATA_TARGET_BYTES = 56 * 1024
export const MAX_SAVED_STYLE_HISTORY_GAMES = 10

export function formatBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0)
  if (n < 1024) return `${n} B`
  const unit = n >= 1024 * 1024 ? 1024 * 1024 : 1024
  return `${Number((n / unit).toFixed(2))} ${unit === 1024 ? 'KiB' : 'MiB'}`
}

export function utf8ByteLength(str) {
  const s = String(str ?? '')
  if (typeof Buffer !== 'undefined' && typeof Buffer.byteLength === 'function') {
    return Buffer.byteLength(s, 'utf8')
  }
  return new TextEncoder().encode(s).length
}

export function prunePluginDataToBudget(payload, maxBytes = DEFAULT_PLUGIN_DATA_LIMIT_BYTES, { activeGameId = '', activeCardKey = '' } = {}) {
  const limit = Number.isSafeInteger(maxBytes) && maxBytes >= 1 ? maxBytes : DEFAULT_PLUGIN_DATA_LIMIT_BYTES
  const cloneObj = (obj) => {
    if (!obj || typeof obj !== 'object') return {}
    return typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj))
  }
  const data = {
    styleHistory: cloneObj(payload?.styleHistory),
    globalSettings: payload?.globalSettings ? cloneObj(payload.globalSettings) : null,
    globalHostBaseline: payload?.globalHostBaseline ? cloneObj(payload.globalHostBaseline) : null,
    settingsByGame: cloneObj(payload?.settingsByGame),
    hostBaselineByGame: cloneObj(payload?.hostBaselineByGame),
    settingsByCard: cloneObj(payload?.settingsByCard),
  }
  if (payload?.goldenAnchorsByGame && typeof payload.goldenAnchorsByGame === 'object' && Object.keys(payload.goldenAnchorsByGame).length > 0) {
    data.goldenAnchorsByGame = cloneObj(payload.goldenAnchorsByGame)
  }
  if (payload?.durableLessonsByCard && typeof payload.durableLessonsByCard === 'object' && Object.keys(payload.durableLessonsByCard).length > 0) {
    data.durableLessonsByCard = cloneObj(payload.durableLessonsByCard)
  }
  if (payload?.baselineLexiconByCard && typeof payload.baselineLexiconByCard === 'object' && Object.keys(payload.baselineLexiconByCard).length > 0) {
    data.baselineLexiconByCard = cloneObj(payload.baselineLexiconByCard)
  }
  if (payload?.gainStats && typeof payload.gainStats === 'object') {
    data.gainStats = cloneObj(payload.gainStats)
  }
  if (payload?.decisionSecrets && typeof payload.decisionSecrets === 'object' && Object.keys(payload.decisionSecrets).length > 0) {
    data.decisionSecrets = cloneObj(payload.decisionSecrets)
  }

  const targetBytes = limit > 8192 ? limit - 1024 : limit
  let bytes = utf8ByteLength(JSON.stringify(data))
  let prunedHistoryEntries = 0

  const sortColdHistKeys = (keys) => keys.sort((a, b) => {
    const arrA = data.styleHistory[a]
    const arrB = data.styleHistory[b]
    const turnA = Number(arrA[arrA.length - 1]?.turn) || 0
    const turnB = Number(arrB[arrB.length - 1]?.turn) || 0
    return turnA - turnB
  })

  // 先對冷會話數量超過上限的部分做軟收斂（保留活躍局、decisionSecrets、settingsByCard、durableLessonsByCard）
  if (limit <= SOFT_PLUGIN_DATA_TARGET_BYTES + 2048) {
    const allHistKeys = Object.keys(data.styleHistory).filter((gid) => gid !== activeGameId && Array.isArray(data.styleHistory[gid]) && data.styleHistory[gid].length > 0)
    if (allHistKeys.length > MAX_SAVED_STYLE_HISTORY_GAMES) {
      sortColdHistKeys(allHistKeys)
      const excess = allHistKeys.length - MAX_SAVED_STYLE_HISTORY_GAMES
      for (let i = 0; i < excess; i++) {
        const victim = allHistKeys[i]
        prunedHistoryEntries += data.styleHistory[victim].length
        delete data.styleHistory[victim]
      }
      bytes = utf8ByteLength(JSON.stringify(data))
    }
  }

  while (bytes > targetBytes) {
    // Tier 1: Cold games' goldenAnchorsByGame
    if (data.goldenAnchorsByGame) {
      const coldGoldKeys = Object.keys(data.goldenAnchorsByGame).filter(
        (gid) => gid !== activeGameId && Array.isArray(data.goldenAnchorsByGame[gid]) && data.goldenAnchorsByGame[gid].length > 0
      )
      if (coldGoldKeys.length > 0) {
        const victim = coldGoldKeys[0]
        data.goldenAnchorsByGame[victim].shift()
        if (data.goldenAnchorsByGame[victim].length === 0) delete data.goldenAnchorsByGame[victim]
        if (Object.keys(data.goldenAnchorsByGame).length === 0) delete data.goldenAnchorsByGame
        bytes = utf8ByteLength(JSON.stringify(data))
        continue
      }
    }

    // Tier 1b: Cold cards' baselineLexiconByCard
    if (data.baselineLexiconByCard) {
      const coldLexKeys = Object.keys(data.baselineLexiconByCard).filter((ck) => ck !== activeCardKey)
      if (coldLexKeys.length > 0) {
        delete data.baselineLexiconByCard[coldLexKeys[0]]
        if (Object.keys(data.baselineLexiconByCard).length === 0) delete data.baselineLexiconByCard
        bytes = utf8ByteLength(JSON.stringify(data))
        continue
      }
    }

    // Tier 2: Cold games' styleHistory (lowest latest turn first)
    const coldHistKeys = Object.keys(data.styleHistory).filter(
      (gid) => gid !== activeGameId && Array.isArray(data.styleHistory[gid]) && data.styleHistory[gid].length > 0
    )
    if (coldHistKeys.length > 0) {
      sortColdHistKeys(coldHistKeys)
      const victim = coldHistKeys[0]
      data.styleHistory[victim].shift()
      if (data.styleHistory[victim].length === 0) delete data.styleHistory[victim]
      prunedHistoryEntries += 1
      bytes = utf8ByteLength(JSON.stringify(data))
      continue
    }

    // Tier 3: Cold games' hostBaselineByGame
    const baseKeys = Object.keys(data.hostBaselineByGame).filter((gid) => gid !== activeGameId)
    if (baseKeys.length > 0) {
      delete data.hostBaselineByGame[baseKeys[0]]
      bytes = utf8ByteLength(JSON.stringify(data))
      continue
    }

    // Tier 3b: Cold cards' durableLessonsByCard
    if (data.durableLessonsByCard) {
      const coldLessonKeys = Object.keys(data.durableLessonsByCard).filter((ck) => ck !== activeCardKey)
      if (coldLessonKeys.length > 0) {
        delete data.durableLessonsByCard[coldLessonKeys[0]]
        if (Object.keys(data.durableLessonsByCard).length === 0) delete data.durableLessonsByCard
        bytes = utf8ByteLength(JSON.stringify(data))
        continue
      }
    }

    // Tier 4: Active game's oldest styleHistory entries
    if (activeGameId && Array.isArray(data.styleHistory[activeGameId]) && data.styleHistory[activeGameId].length > 0) {
      data.styleHistory[activeGameId].shift()
      if (data.styleHistory[activeGameId].length === 0) delete data.styleHistory[activeGameId]
      prunedHistoryEntries += 1
      bytes = utf8ByteLength(JSON.stringify(data))
      continue
    }

    // Tier 5: Active game's oldest goldenAnchorsByGame entries (last resort)
    if (activeGameId && data.goldenAnchorsByGame && Array.isArray(data.goldenAnchorsByGame[activeGameId]) && data.goldenAnchorsByGame[activeGameId].length > 0) {
      data.goldenAnchorsByGame[activeGameId].shift()
      if (data.goldenAnchorsByGame[activeGameId].length === 0) delete data.goldenAnchorsByGame[activeGameId]
      if (Object.keys(data.goldenAnchorsByGame).length === 0) delete data.goldenAnchorsByGame
      bytes = utf8ByteLength(JSON.stringify(data))
      continue
    }

    // Tier 5b: Active card's baselineLexiconByCard (last resort before exceeding)
    if (data.baselineLexiconByCard && Object.keys(data.baselineLexiconByCard).length > 0) {
      const k = Object.keys(data.baselineLexiconByCard)[0]
      delete data.baselineLexiconByCard[k]
      if (Object.keys(data.baselineLexiconByCard).length === 0) delete data.baselineLexiconByCard
      bytes = utf8ByteLength(JSON.stringify(data))
      continue
    }

    break
  }

  return {
    data,
    bytes,
    maxBytes: limit,
    prunedHistoryEntries,
    exceeded: bytes > limit,
  }
}

// ── 18. 文風萃取後置品質門控（0-Token 靜態一致性與防髒巡檢） ──

export function auditExtractedStyleResult({
  styleCard = '',
  anchorsList = [],
  characterVoicesText = '',
  fingerprint = null,
  sampleRange = 'full',
  anchorMode = 'raw',
  extractVoices = true,
  totalChars = 0,
  cardAddressingHints = [],
  filteredDirtyCount = 0,
} = {}) {
  const warnings = []
  let totalFilteredDirty = Math.max(0, Number(filteredDirtyCount) || 0)
  const cleanedAnchors = []
  for (const a of Array.isArray(anchorsList) ? anchorsList : []) {
    if (isDirtyAnchorSegment(a)) {
      totalFilteredDirty += 1
      continue
    }
    cleanedAnchors.push(a)
  }
  if (cleanedAnchors.length < (Array.isArray(anchorsList) ? anchorsList.length : 0)) {
    warnings.push(`後置過濾已移除 ${(Array.isArray(anchorsList) ? anchorsList.length : 0) - cleanedAnchors.length} 段含譯註、亂碼或引號未閉合的髒範例`)
  }

  // 檢查純敘事統計 vs 文風卡「段落極短／一句一段」矛盾
  if (
    fingerprint
    && Number(fingerprint.narrAvgParaLen) >= 42
    && Number(fingerprint.narrShortSentRatio) <= 40
    && /(?:段落極短|段落极短|一至兩句即換行|一至两句即换行|一句一段|極簡短段|极简短段)/.test(String(styleCard || ''))
  ) {
    warnings.push(`文風卡含「段落極短／一句一段」描述，與純敘事統計（段均 ${fingerprint.narrAvgParaLen} 字、短句 ${fingerprint.narrShortSentRatio}%）矛盾，建議微調或改用結構化重抽`)
  }

  // 檢查文風卡／聲線引號閉合與譯註殘留
  const checkDirtyText = (label, txt) => {
    const s = String(txt || '').trim()
    if (!s) return
    if (DIRTY_TRANSLATOR_RE.test(s) || DIRTY_META_RE.test(s)) {
      warnings.push(`${label}疑似混入譯註或網址殘留，建議檢查`)
    }
    for (const [open, close] of [['「', '」'], ['『', '』'], ['“', '”']]) {
      const o = s.split(open).length - 1
      const c = s.split(close).length - 1
      if (o !== c) {
        warnings.push(`${label}存在未閉合引號（${open}${close}），建議手動確認`)
        break
      }
    }
  }
  checkDirtyText('正面文風卡', styleCard)
  if (extractVoices) checkDirtyText('角色語言基因', characterVoicesText)

  // 大篇幅全書原文採樣的劇透提醒
  const charCount = Number(totalChars) || Number(fingerprint?.totalChars) || 0
  if (charCount >= 300000 && sampleRange === 'full' && anchorMode === 'raw') {
    warnings.push(`文本達 ${Math.round(charCount / 10000)} 萬字且以「全書均勻 + 原文精選」採樣，若遊玩開局劇情想防後期劇透，可改選「前 15% 開局防劇透」或「原文實體脫敏」`)
  }

  // 檢查卡片明確禁稱衝突
  if (extractVoices && Array.isArray(cardAddressingHints) && cardAddressingHints.length > 0 && String(characterVoicesText || '').trim()) {
    const voiceStr = String(characterVoicesText)
    const bannedTerms = new Set()
    for (const h of cardAddressingHints) {
      const m = String(h || '').match(/(?:禁稱|禁称|禁止稱呼|禁止称呼|不可稱呼|不可称呼|嚴禁稱呼|严禁称呼)[：:\s]*([^；;。\n,，、]+)/)
      if (!m) continue
      for (const tok of m[1].split(/[／/、,，\s]+/).map((x) => x.replace(/[「」『』“”"']/g, '').trim()).filter((x) => x.length >= 2)) {
        bannedTerms.add(tok)
      }
    }
    const conflicts = [...bannedTerms].filter((t) => voiceStr.includes(t))
    if (conflicts.length > 0) {
      warnings.push(`角色語言基因出現與角色卡禁稱衝突的詞彙：${conflicts.slice(0, 4).join('、')}`)
    }
  }

  return {
    status: warnings.length > 0 ? 'warn' : 'ok',
    cleanedAnchors,
    filteredDirtyCount: totalFilteredDirty,
    warnings,
    summary: warnings.length > 0
      ? `發現 ${warnings.length} 項提醒${totalFilteredDirty > 0 ? `（已過濾 ${totalFilteredDirty} 段髒片段）` : ''}`
      : `品質門控通過${totalFilteredDirty > 0 ? `（已過濾 ${totalFilteredDirty} 段髒片段）` : ''}`,
  }
}

// ── 19. 分句過載、同義複述偵測（借鑑 AnswerDotAI/slopometer，純本地 0 Token） ──

const CLAUSE_ACTION_VERB_RE = /(?:走|跑|跳|撲|扑|推|拉|抓|扣|拔|抽出|翻身|閃|闪|轉身|转身|抬手|伸手|坐下|站起|停下|拿起|放下|打開|打开|關上|关上|衝|冲|踹|劈|斬|斩)/g

export function detectClauseOverload(text = '') {
  const cleaned = stripNonNarrativeBlocks(String(text ?? ''))
  if (!cleaned.trim()) return { triggered: false, count: 0, maxSections: 0, samples: [] }
  const sents = cleaned
    .split(/[。！？!?\n]+/)
    .map((x) => x.trim())
    .filter(Boolean)
  const samples = []
  let maxSections = 0
  for (const sent of sents) {
    if (/[「『“”"]/.test(sent)) continue
    const clauses = sent
      .split(/[，,；;]|——|--/)
      .map((c) => c.trim())
      .filter((c) => (c.match(/[\u4e00-\u9fff]/g) || []).length >= 2)
    const n = clauses.length
    if (n < 5) continue
    const avgLen = clauses.reduce((sum, c) => sum + (c.match(/[\u4e00-\u9fff]/g) || []).length, 0) / n
    const actionHits = (sent.match(CLAUSE_ACTION_VERB_RE) || []).length
    if (avgLen <= 6 && actionHits >= 3) continue
    if (n > maxSections) maxSections = n
    samples.push(sent.slice(0, 48))
  }
  const triggered = samples.length >= 2 || maxSections >= 6
  return { triggered, count: samples.length, maxSections, samples: samples.slice(0, 3) }
}

const EXPLICIT_RESTATEMENT_RE = /(?:換句話說|换句话说|也就是說|也就是说|說白了|说白了|簡單來說|简单来说|歸根結底|归根结底|換言之|换言之)/
const GLOSS_MARKER_RE = /(?:意味著|意味着|說明了?|说明了?|代表著?|代表着?|正是|本質上|本质上|其實就是|其实就是)/

function getHanziBigrams(str = '') {
  const ch = String(str || '').replace(/[^\u4e00-\u9fff]/g, '')
  const set = new Set()
  for (let i = 0; i < ch.length - 1; i++) set.add(ch.slice(i, i + 2))
  return set
}

export function detectAdjacentRestatement(text = '') {
  const cleaned = stripNonNarrativeBlocks(String(text ?? ''))
  if (!cleaned.trim()) return { triggered: false, count: 0, samples: [] }
  const paras = cleaned.split(/\n+/).map((p) => p.trim()).filter(Boolean)
  const samples = []
  for (const para of paras) {
    const sents = para
      .split(/[。！？!?]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    for (let i = 0; i < sents.length - 1; i++) {
      const a = sents[i]
      const b = sents[i + 1]
      if (/[「『“”"]/.test(a) || /[「『“”"]/.test(b)) continue
      const aHanzi = (a.match(/[\u4e00-\u9fff]/g) || []).length
      const bHanzi = (b.match(/[\u4e00-\u9fff]/g) || []).length
      if (aHanzi < 6 || bHanzi < 6) continue
      if (EXPLICIT_RESTATEMENT_RE.test(b)) {
        samples.push(`${a.slice(-16)}。${b.slice(0, 24)}`)
        continue
      }
      if (aHanzi >= 10 && bHanzi >= 10) {
        const ga = getHanziBigrams(a)
        const gb = getHanziBigrams(b)
        if (ga.size >= 4 && gb.size >= 4) {
          let inter = 0
          for (const g of ga) if (gb.has(g)) inter += 1
          const containment = inter / Math.min(ga.size, gb.size)
          const hasActionProg = (b.match(CLAUSE_ACTION_VERB_RE) || []).length >= 2
          if (!hasActionProg && (containment >= 0.48 || (containment >= 0.32 && GLOSS_MARKER_RE.test(b)))) {
            samples.push(`${a.slice(-16)}。${b.slice(0, 24)}`)
          }
        }
      }
    }
  }
  return { triggered: samples.length > 0, count: samples.length, samples: samples.slice(0, 3) }
}

// ── 20. 相對頻率過度代表性新口癖自發現（借鑑 auto-antislop，0-Token Log-Odds） ──

const PHRASE_STOP_RE = /^(?:的是|了的|也是|就是|還是|不是|沒有|一個|這個|那個|他們|她們|自己|已經|如果|因為|所以|雖然|但是|而且|或者|什麼|怎麼|可以|應該|這樣|那樣|起來|下去|出來|進去|回來|過去|之後|以前|時候|這裡|那裡|我們|你們|其中|一些|有些|很多|所有|然後|接著|於是|其實|似乎|幾乎|大約|一直|正在|剛剛|稍微|非常|十分|有點|真的|確實|大概|畢竟|原本|原來|依然|依舊|只是|只有|只要|就算|哪怕|並且|甚至|另外|不過|可是|然而|因此|這些|那些|這種|那種|任何|每個|每種|其他|最後|首先|其次|突然|忽然|連忙|趕緊|立刻|馬上)$/

export function buildBaselinePhraseProfile(sampleText = '', { maxEntries = 48, excludeTerms = [] } = {}) {
  const cleaned = stripNonNarrativeBlocks(String(sampleText ?? ''))
    .replace(/[「『“"][^」』”"\n]{0,200}[」』”"]/g, ' ')
  const totalHanzi = (cleaned.match(/[\u4e00-\u9fff]/g) || []).length
  if (totalHanzi < 40) return { totalHanzi, rates: {} }
  const excludes = Array.isArray(excludeTerms) ? excludeTerms.filter(Boolean) : []
  const chunks = cleaned.match(/[\u4e00-\u9fff]{2,}/g) || []
  const counts = new Map()
  for (const seg of chunks) {
    for (let len = 2; len <= 4; len++) {
      if (seg.length < len) continue
      for (let i = 0; i <= seg.length - len; i++) {
        const w = seg.slice(i, i + len)
        if (PHRASE_STOP_RE.test(w)) continue
        if (/^[的了著着過过嗎吗呢吧呀啊就都在和與跟把被將向往從于於之其這这那你我他她它]/.test(w)) continue
        if (/[的了著着過过嗎吗呢吧呀啊就都在和與跟把被將之]$/.test(w)) continue
        if (excludes.some((ex) => w.includes(ex) || ex.includes(w))) continue
        counts.set(w, (counts.get(w) || 0) + 1)
      }
    }
  }
  const ranked = [...counts.entries()]
    .filter(([, c]) => c >= 2)
    .map(([w, c]) => [w, Number(((c / totalHanzi) * 1000).toFixed(2))])
    .sort((a, b) => (b[1] - a[1]) || (b[0].length - a[0].length))
    .slice(0, Math.max(8, Math.min(80, Number(maxEntries) || 48)))
  return { totalHanzi, rates: Object.fromEntries(ranked) }
}

export function discoverOverrepresentedPhrases(history = [], baselineProfile = null, {
  excludeTerms = [],
  minRecentHits = 3,
  minRatio = 3.0,
  limit = 3,
} = {}) {
  const list = Array.isArray(history) ? history.slice(-8) : []
  if (list.length < minRecentHits) return []
  const baseRates = (baselineProfile && baselineProfile.rates && typeof baselineProfile.rates === 'object')
    ? baselineProfile.rates
    : {}
  const excludes = Array.isArray(excludeTerms) ? excludeTerms.filter(Boolean) : []
  const turnPresence = new Map()
  const totalHits = new Map()
  for (const h of list) {
    const seen = new Set()
    const bp = Array.isArray(h?.burstPhrases) ? h.burstPhrases : []
    for (const raw of bp) {
      const w = String(raw || '').trim()
      if (w.length < 2 || w.length > 6) continue
      if (seen.has(w)) continue
      seen.add(w)
      turnPresence.set(w, (turnPresence.get(w) || 0) + 1)
      totalHits.set(w, (totalHits.get(w) || 0) + 1)
    }
    const tics = h?.burstTics2 && typeof h.burstTics2 === 'object' ? Object.entries(h.burstTics2) : []
    for (const [raw, cnt] of tics) {
      const w = String(raw || '').trim()
      if (w.length < 2 || w.length > 6) continue
      if (!seen.has(w)) {
        seen.add(w)
        turnPresence.set(w, (turnPresence.get(w) || 0) + 1)
      }
      totalHits.set(w, (totalHits.get(w) || 0) + Math.max(1, Number(cnt) || 1))
    }
  }

  const candidates = []
  for (const [w, turns] of turnPresence.entries()) {
    const hits = totalHits.get(w) || turns
    if (turns < minRecentHits && hits < minRecentHits + 1) continue
    if (PHRASE_STOP_RE.test(w)) continue
    if (isCooldownExcludedTerm(w, excludes)) continue
    if (excludes.some((ex) => w.includes(ex) || ex.includes(w))) continue
    const recentRate = (hits / Math.max(1, list.length * 0.3))
    const baseRate = Number(baseRates[w]) || 0
    if (baseRate >= 0.8 && (recentRate / baseRate) < minRatio) {
      continue
    }
    const score = baseRate > 0 ? (recentRate / baseRate) * turns : (recentRate * 1.5 + turns * 2)
    candidates.push({ w, score, len: w.length })
  }
  candidates.sort((a, b) => (b.score - a.score) || (b.len - a.len))
  return candidates.slice(0, Math.max(1, Number(limit) || 3)).map((x) => x.w)
}

// ── 21. 不可變物理外觀／設定特徵鎖（借鑑 天命，第 8 層防改寫漂移） ──

const IMMUTABLE_TRAIT_FAMILIES = Object.freeze({
  hair: [
    { id: 'black', label: '黑髮', re: /(?:黑[髮发]|烏[髮发]|乌[髮发]|墨[髮发])/g },
    { id: 'silver_white', label: '銀／白髮', re: /(?:白[髮发]|銀[髮发]|银[髮发]|銀白[長长]?[髮发]|银白[长長]?[髮发])/g },
    { id: 'gold', label: '金髮', re: /(?:金[髮发]|金黃色?[長长]?[髮发]|金黄色?[长長]?[髮发])/g },
    { id: 'red', label: '紅髮', re: /(?:紅[髮发]|红[髮发]|赤[髮发]|緋[髮发]|绯[髮发])/g },
    { id: 'blue', label: '藍髮', re: /(?:藍[髮发]|蓝[髮发]|靛[髮发])/g },
    { id: 'brown', label: '棕／褐髮', re: /(?:棕[髮发]|褐[髮发]|栗[髮发]|茶[髮发])/g },
    { id: 'purple', label: '紫髮', re: /(?:紫[髮发])/g },
    { id: 'green', label: '綠髮', re: /(?:綠[髮发]|绿[髮发]|翠[髮发])/g },
  ],
  eyes: [
    { id: 'black', label: '黑瞳', re: /(?:黑瞳|黑眸|黑眼)/g },
    { id: 'grey_silver', label: '灰／銀瞳', re: /(?:灰瞳|灰眸|灰眼|銀瞳|银瞳|銀眸|银眸)/g },
    { id: 'blue', label: '藍瞳', re: /(?:藍瞳|蓝瞳|藍眸|蓝眸|碧藍眼眸|蔚藍眼眸|蓝眼|藍眼)/g },
    { id: 'gold_amber', label: '金／琥珀瞳', re: /(?:金瞳|金眸|琥珀瞳|琥珀色眼眸|琥珀眼)/g },
    { id: 'red', label: '紅／赤瞳', re: /(?:紅瞳|红瞳|赤瞳|血瞳|紅眸|红眸|紅眼|红眼)/g },
    { id: 'green', label: '綠／碧瞳', re: /(?:綠瞳|绿瞳|碧眼|碧瞳|翠瞳|綠眸|绿眸|碧眸)/g },
    { id: 'purple', label: '紫瞳', re: /(?:紫瞳|紫眸)/g },
    { id: 'brown', label: '棕／褐瞳', re: /(?:棕瞳|褐瞳|茶色眼眸|棕眸)/g },
  ],
})

function findTraitHits(text = '') {
  const s = String(text ?? '')
  const out = { hair: [], eyes: [] }
  for (const cat of ['hair', 'eyes']) {
    const seen = new Set()
    for (const grp of IMMUTABLE_TRAIT_FAMILIES[cat]) {
      grp.re.lastIndex = 0
      const m = grp.re.exec(s)
      if (m && !seen.has(grp.id)) {
        seen.add(grp.id)
        out[cat].push({ id: grp.id, label: grp.label, token: m[0], index: m.index })
      }
    }
  }
  return out
}

export function extractCardImmutableTraits(card = null) {
  const result = { global: { hair: [], eyes: [] }, byChar: {} }
  if (!card || typeof card !== 'object') return result
  const texts = [
    String(card.description || ''),
    String(card.personality || ''),
    ...(Array.isArray(card.character_book?.entries) ? card.character_book.entries.map((e) => String(e?.content || '')) : []),
  ].filter(Boolean)
  const names = extractCardProperNouns(card)
  for (const txt of texts) {
    const hits = findTraitHits(txt)
    for (const cat of ['hair', 'eyes']) {
      for (const h of hits[cat]) {
        if (!result.global[cat].includes(h.id)) result.global[cat].push(h.id)
        const before = txt.slice(Math.max(0, h.index - 28), h.index + h.token.length)
        for (const nm of names) {
          if (nm.length >= 2 && before.includes(nm)) {
            if (!result.byChar[nm]) result.byChar[nm] = { hair: [], eyes: [] }
            if (!result.byChar[nm][cat].includes(h.id)) result.byChar[nm][cat].push(h.id)
          }
        }
      }
    }
  }
  return result
}

function traitLabelOf(cat, id) {
  const grp = (IMMUTABLE_TRAIT_FAMILIES[cat] || []).find((g) => g.id === id)
  return grp ? grp.label : id
}

export function detectImmutableTraitDrift(original = '', rewritten = '', cardTraits = null) {
  const orig = String(original ?? '')
  const next = String(rewritten ?? '')
  if (!orig || !next || orig === next) return { drifted: false, reason: '', evidence: null }

  const oHits = findTraitHits(orig)
  const nHits = findTraitHits(next)

  for (const cat of ['hair', 'eyes']) {
    if (oHits[cat].length === 1 && nHits[cat].length === 1 && oHits[cat][0].id !== nHits[cat][0].id) {
      return {
        drifted: true,
        reason: `immutable-trait-drift:${cat}:${oHits[cat][0].id}->${nHits[cat][0].id}`,
        evidence: {
          kind: 'immutable_trait',
          character: '',
          quote: nHits[cat][0].token,
          expected: `${cat === 'hair' ? '髮色' : '瞳色'}維持「${oHits[cat][0].label}」（原句：${oHits[cat][0].token}）`,
          source: 'immutableTraitLock',
        },
      }
    }
    for (const oh of oHits[cat]) {
      const stillHas = nHits[cat].some((nh) => nh.id === oh.id)
      const addedDiff = nHits[cat].find((nh) => nh.id !== oh.id && !oHits[cat].some((x) => x.id === nh.id))
      if (!stillHas && addedDiff) {
        return {
          drifted: true,
          reason: `immutable-trait-drift:${cat}:${oh.id}->${addedDiff.id}`,
          evidence: {
            kind: 'immutable_trait',
            character: '',
            quote: addedDiff.token,
            expected: `${cat === 'hair' ? '髮色' : '瞳色'}維持「${oh.label}」（原句：${oh.token}）`,
            source: 'immutableTraitLock',
          },
        }
      }
    }
  }

  if (cardTraits && typeof cardTraits === 'object') {
    const byChar = cardTraits.byChar && typeof cardTraits.byChar === 'object' ? cardTraits.byChar : {}
    for (const [nm, spec] of Object.entries(byChar)) {
      if (!next.includes(nm) && !orig.includes(nm)) continue
      for (const cat of ['hair', 'eyes']) {
        const pinned = Array.isArray(spec?.[cat]) ? spec[cat] : []
        if (pinned.length !== 1) continue
        const expectedId = pinned[0]
        const wrong = nHits[cat].find((nh) => nh.id !== expectedId && !oHits[cat].some((oh) => oh.id === nh.id))
        if (wrong) {
          return {
            drifted: true,
            reason: `immutable-trait-drift:${cat}:${expectedId}->${wrong.id}`,
            evidence: {
              kind: 'immutable_trait',
              character: nm,
              quote: wrong.token,
              expected: `角色卡設定「${nm}」為${traitLabelOf(cat, expectedId)}`,
              source: 'cardImmutableTraits',
            },
          }
        }
      }
    }
    const g = cardTraits.global || {}
    for (const cat of ['hair', 'eyes']) {
      const pinned = Array.isArray(g[cat]) ? g[cat] : []
      if (pinned.length !== 1) continue
      const expectedId = pinned[0]
      const wrong = nHits[cat].find((nh) => nh.id !== expectedId && !oHits[cat].some((oh) => oh.id === nh.id))
      if (wrong) {
        return {
          drifted: true,
          reason: `immutable-trait-drift:${cat}:${expectedId}->${wrong.id}`,
          evidence: {
            kind: 'immutable_trait',
            character: '',
            quote: wrong.token,
            expected: `角色卡固定設定為${traitLabelOf(cat, expectedId)}`,
            source: 'cardImmutableTraits',
          },
        }
      }
    }
  }

  return { drifted: false, reason: '', evidence: null }
}
