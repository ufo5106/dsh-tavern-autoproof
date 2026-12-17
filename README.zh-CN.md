<p align="center">
  <img src="./assets/banner.jpg" alt="澄文 · AutoProof 介绍图" width="100%" />
</p>

# 澄文-AutoProof-自适应叙事精修与去AI味引擎

> **LucidProse · AutoProof (`v1.49.0`)** —— 专为 [DSH Tavern](https://github.com/flizzywine/dsh-tavern) 打造的中文互动小说／长篇角色扮演 **生成前多轮文风恒温器、纯本地 0-Token 净化、自适应并行精编与可回溯校审引擎**。

[![Version](https://img.shields.io/badge/version-v1.49.0-10b981)](#v1430-%E6%A0%B8%E5%BF%83%E6%9E%B6%E6%9E%84%E4%B8%8E%E8%83%BD%E5%8A%9B%E7%9F%A9%E9%98%B5)
[![Platform](https://img.shields.io/badge/host-DSH%20Tavern-38bdf8)](#%E5%AE%89%E8%A3%85%E4%B8%8E%E5%B9%B3%E6%BB%91%E5%8D%87%E7%BA%A7)
[![Dependency](https://img.shields.io/badge/dependencies-zero%20(Node%20ESM)-6ee7b7)](#%E6%B5%8B%E8%AF%95%E4%B8%8E%E8%AF%8A%E6%96%AD)

> **语言切换**：[**繁體中文**](README.md) ｜ 简体中文（当前）

---

## 定位与设计哲学

长篇互动小说与酒馆角色扮演在实战中最常遇到的，往往不是单纯错别字，而是模型在多轮生成后逐渐滑向**机械对举（“不是A，而是B”）、动作分镜膨胀、三明治对白模板、过度生理反应渲染、开场千篇一律，以及高成本的逐段重复润饰**。

**澄文 · AutoProof** 秉持 **“最小干预、留住角色灵魂、纯本地优先、改后可审可退”** 四项核心原则，在不改动既有事件、因果与角色关系的前提下，通过四阶段自适应流水线把文本拉回真实、干净、有呼吸感的真人叙事。

> **平滑升级保证**：为确保所有老用户零痛升级，底层插件识别 ID（`dsh-tavern-autoproof`）与事件通道维持不变；从旧版升级至 **v1.49.0** 后，既有**正面文风卡、写作范例、多角色语言基因卡、专名锁、白名单与历史校对数据**均完整继承，无需任何重新设置。

---

## 四阶段自适应精修流水线

```mermaid
flowchart LR
  S1["1. 生成前多轮恒温器 (turnSection)<br/>EWMA 漂移回正 · 自照镜闭环 · 黄金自举<br/>反漂移范例 · 稳态/动态双层 · VS 取样"] --> GEN["主模型生成回复"]
  GEN --> S2["2. Tier 1 纯本地净化 (0 Token)<br/>白名单掩码 · 专名锁 · 繁简字词 · 双向引号<br/>废话预清 · 出戏/工具残片清理 · 浓度评估"]
  S2 --> S3["3. 低信号过滤 ＋ Tier 2 并行精编<br/>独立模型与推理强度 · 思考/快慢自适应切批<br/>全域并发与 429 AIMD · 串流早派发与 NSFW 并行"]
  S3 --> S4["4. 多层防退化验收 ＋ 可回溯报告<br/>纯思考/审核错误识别 · 数字承诺保真<br/>改前／改后 Diff · 耗时分析 · 一键还原锁定"]
```

---

## v1.43.0 核心架构与能力矩阵

### 零、v1.43.0 Tier 2 零降质加速引擎与耗时遥测
- **自适应字数均衡切批 ＋ 复杂度分桶 (`lib/tier2-scheduler.mjs`)**：
  - 依推理强度 (`reasoningEffort`) 与 EMA 实测延迟自动切换 **`thinking`／`balanced`／`fast`** 切批档位：面对高思考模型优先以单波次并行压缩等待波次；并以汉字数 LPT 均衡切批，彻底消除长短段混排造成的长尾拖延。
  - 开启 `bestOfN: 'smart_2'` 时自动将复杂段与普通段分桶隔离，不再因单批内少数复杂段而拖累其余普通段跑双倍候补。
- **统一全域并发闸道 ＋ 打破三段串行瀑布 (`tier2Concurrency` 默认 `4`)**：
  - 安全批次、NSFW 隔离段与单段兜底共用全域闸道并行派发，不再等全部批次结束才处理兜底或 NSFW 段；单段重修直传前次失败诊断（`_fallbackHint`）提升首轮修复率。
  - 内置温和 **429 AIMD 自适应限流降速** 与短期上限记忆 (`learnedCap`)，既可跑满并发又不轻易撞爆个人 Key／中转站限流；设置页进阶区支持 `1～6` 自定义调节。
- **串流中段早派发 ＋ 失控早停 ＋ 非 P0 零复制保留 (`<<<KEEP>>>`)**：
  - 纯文字单候补批次串流期间，一读到下一段标记即切出前一段正文提前验收，遇漏段或照抄不等慢尾巴立即派发单段重修；对 `> 2.5×` 失控膨胀或非引号开头拒答提前中断串流（引号内角色台词免误杀）。
  - 含非 P0 弱候补的批次可通过 `<<<KEEP>>>` 省略无改动段重抄，若 P0 病灶段偷懒滥用会立即被拦截退回单段修正。
- **致命错误短路 ＋ 智慧工具熔断 ＋ 全阶段耗时分析**：
  - 遇配额耗尽、密钥失效、模型下线或纯思考耗尽立即整轮短路；`tool_then_text` 仅在模型真正不支持工具时短期熔断，偶发直接吐正文维持零重发复用。
  - `callHostModel` 精细量测 `TTFT`、思考耗时与解码时间，报告窗口新增 **“Tier 2 耗时分析”** 栏；当思考时间占比过高时自动提示可通过专用校对模型调低 `reasoningEffort`（如设为 `low`／`medium` 即可在保持高品质下显著提速）。

### 零之二、v1.41.0 ～ v1.42.1 稳定性、架构与标题兼容升级
- **工具调用残片与过程旁白清理 (`metaLeakGuard`)**：于纯本地 `0 Token` 剥离泄漏至正文的 `<tool_call>`、`<function_calls>`、`<invoke>`、`<skill_content>`、Fenced 工具 JSON 块，以及正文开头过程过渡句（避开引号对白；带属性 HTML 工具标签则保守不强改并于报告提示诊断）。
- **跨插件并发重排 ＋ 热重载清理 ＋ 有界缓存**：侦测其他插件（如 `tool-trace-cleaner`）先一步更新 `textVersion` 时自动以最新版本排入续校；`editTurn` 与一键还原皆显式带 `polish: false`；`apply(ctx)` 完整回收 disposer、监听 `onGameSettingsChanged`，并对报告／快照／卡片规格缓存加上有界上限。
- **生成前注入预算护栏 (`buildTurnConstraintHintWithMeta`) ＋ 统一 Tier 1 管线**：`turnSection` 注入设 `2,200` 字上限按优先级裁减并于报告呈现实际注入字数；`runLocalTier1Pipeline()` 统一线上与离线预处理；版本号单一来源自 `package.json`。
- **独立校对模型与推理强度 ＋ 容量监控 ＋ 一键预设与 JSON 备份**：可替 Tier 2 与文风萃取单独指定文本模型与 `reasoningEffort`；精准识别 `REASONING_ONLY`（思考耗尽无正文）与 `CONTENT_FILTERED`；接近宿主 `getPluginDataLimits()` 时自动优先淘汰冷 `styleHistory` 保护珍贵文风设置；设置窗口内置 3 档一键预设、进阶折叠与 JSON 导出／导入。
- **v1.40 ～ v1.40.3 账本算账腔全管线治理 ＋ 高质感隐性 AI 腔捕手 ＋ 宿主策略隔离**：`autoproofSessionId()` 隔离后台请求；`scanLedgerMetaphors()`／`vague_mystique_shell`／`character_aphorism`／`chronicle_montage` 全链路打通，并引入 `HOST_MANAGED_KEYS` 双面板基线对齐。

### 一、v1.39 轻量模型精准化 ＋ 高效率批次精编与可回溯审稿

- **L1 量化风格指纹 (`computeL1StyleFingerprint`) ＋ 规则冲突仲裁优先级（Flash 级模型专项强化）**
  - 本地 0-Token 计算“短句（<=15字）与长句（>=50字）占比、段落平均句数、破折号／省略号／括号千字密度”，在萃取正面文风卡时自动写入简短【量化节奏基准】，帮助 Flash 级轻量模型准确抓到目标文体的实际句法呼吸。
  - `buildRewriteSystem` 与 `turnSection` 新增明确的四阶 **规则冲突仲裁优先级**：`剧情事实 ＞ 本卡文风基准／角色基因 ＞ 已确诊 P0 病灶 ＞ 一般习惯提醒`；同时由 `deriveStyleDnaOverrides` 依文风基准自动放宽 `dashLimit` 或豁免 `telegraph_short_paras`，避免主模型学了原作风格后又在本地／Tier 2 被误判抹平。
- **场景感知写作范例轮转 (`classifyAnchorScene` / `rotateSampleAnchors`)**
  - 一键萃取自动帮每段范例标注轻量场景标签（`[对白交锋]`、`[动作紧张]`、`[心理张力]`、`[日常过场]`）；生成前 `turnSection` 依上一轮剧情场景（无损纯本地识别）优先抽取最贴近当下氛围的 2 段范例注入，取代单纯依回合数取余的盲抽。
- **Tier 2 自适应均衡批次改写 ＋ 即时单段兜底 (`tier2BatchMode`: `'batch'` 默认 / `'single'`)**
  - 多段候补依模型延迟档位与段落字数自动均衡切批，大幅压低重复的 System Prompt 与上下文 Token 消耗；内置 `[N]`、`<<<SEG_N>>>` 双格式安全边界与 `<<<KEEP>>>` 弱候补零复制标记。
  - 凡串流中段或批末侦测出漏段、防幻觉守门退回，或经 `targetSnippets` 判定模型偷懒原句照抄，即刻派发单段模式 (`runSingleSegment`) 并携带失败原因独立精修。
- **低信号空转过滤 (`skippedLowSignal`)**
  - 在进入线上 Tier 2 前预先评估每段信号强度；若同时满足“无繁简字形修正需求”、“精准定位 `locatedSpans` 为空”、“未命中 `P0_PRIORITY_KEYS` 重病灶”且“本轮 AI 味综合浓度 `< 0.12`”，直接免送线上模型（报告标记 `low-signal-filtered`），杜绝无效 API 开销。
- **报告内段落级 Diff 检视 ＋ 一键还原原文锁定 (`dsh-tavern-autoproof/undo`)**
  - 每次成功写回正文时，自动以 `buildSegmentDiffs` 计算“改前／改后”差异与修改原因标签，并通过 `saveTurnData` 封存改前快照 (`originalRaw`)。
  - 报告窗口内可直接展开 **改前／改后明细对比（`<details>`）**；第一层字级修复超过 `15` 种或总计超过 `25` 次时亦自动收合为明细面板。
  - 若不满意当轮改写，点击报告底部 **“↩ 一键还原原文”** 即可通过 `editTurn` 瞬时还原最新一轮原文，并将该轮写入 `revertedTurns` 锁定集合——在重开酒馆或外部小幅改动后，非手动触发 **“重新校对本轮”** 绝不再度自动覆写。
- **全皮肤自适应高定 UI ＋ 环形浓度仪 ＋ 连续旋转加载 (`client.js`)**
  - 完整联动酒馆 `--dsh-tavern-*`／`--dsw-alias-*` 皮肤变量（兼容 `dsh-tavern-skin-engine` 主题包及深浅／纸白／羊皮纸外观即时变色），报告顶部配备 **环形 SVG AI 味浓度仪表**，设置采用滑动开关与盾牌打勾徽章，“重新校对”具备连续 360° 旋转加载动效。

### 二、纯文字行为自适应与修辞骨架冷却

- **近 3 轮纯文字行为自适应（停止靠后台模型猜测前台）**
  - DSH Tavern API 的 `backgroundModel` 仅能取得后台校对／摘要模型，无法直接获知前台创作模型。自 **v1.38.0** 起，`modelFamilyAdapt` 全面转为纯文字实测驱动的 `'behavioral'` 模式（兼容旧版 `'auto'` 设置自动迁移）：
  - 通过 `analyzeTurnBehavioralMetrics` 与 `deriveBehavioralAdaptation`，自动追踪最近 2～3 轮正文的**引号外破折号密度 (`dashPer1k`)、开局无对白前史字数 (`frontLoadChars`)、纯直引对白比例 (`directSpeechRatio`)、生理词命中数 (`embodiedHits`)**，以及 **连续 3 轮相同开场类型 (`openingMonotony`：`weather_time`／`character_micro`)**，据此动态调节破折号观察线并在 `turnSection` 注入精准的【行为自适应平衡】提示。
  - `detectModelFamily` 保留作为后台诊断标识，并新增 `qwen` / `grok` / `glm` / `minimax` / `doubao` 家族识别（连同既有 `deepseek` / `claude` / `gpt` / `gemini` / `kimi`）。
- **修辞骨架分群冷却 ＋ 指数衰减 (`0.72^age`)**
  - 以 `extractRhetoricalSkeletons` 与 `isRhetoricalSkeleton` 取代容易误抓普通名词的字面 N-gram 抽取，只捕捉**比喻句架（“像…一样”“犹如…一般”）、量词感官／情绪架（“一抹冷笑”“一丝寒意”）、身体微表情与光影动词架**。
  - 搭配 `computeDecayedCooldown` 按回合衰减权重（`0.72^age`），结合角色卡／世界书／战队／账号卡／正文语境四层专名排除机制，并在读取或追踪时自动清洗旧版缓存中的误收普通名词。

### 三、纯本地 0-Token 深度净化与 AI 味综合评估

| 模块 | 设置键 | 核心机制与保护边界（全部于本地零 Token 执行） |
|---|---|---|
| **后设与截断守门** | `metaLeakGuard` | 默认 `'clean'`；自动清理非对白与非白名单行内的出戏残留（`（未完待续）`、`【本节重点】`、`（字数统计：…）`、`[OOC: ...]` 等），并针对缺收尾标点或引号未闭合发出 `truncatedEnding` 告警。 |
| **废话起手无损预清** | `preCleanFillers` | 仅作用于非对白叙事，直接移除零信息套话起手（如“不可否认的是，”“值得一提的是，”“显而易见的是，”）并自动修复残留逗号。 |
| **实体专有名词锁** | `entityLockMode` | 优先订正自定义 `错词=正词` 对照与人物卡／世界书自动抽取的 `4～6` 字专有名词漏字错误。 |
| **英文专名保留策略** | `englishPolicy` | 默认 `preserve_proper`：自动抽取角色卡／世界书英文人名（如 `Harlequin`、`Pierrot`）并豁免首字母大写专名，只修孤立小写残留英文词；可切换 `keep_all`（完全保留英文）或 `strict`。 |
| **文风白名单掩码** | `styleWhitelist` | 支持普通关键词与 `regex:/.../`；扫描阶段进行等长 `\u0000` 遮罩，绝不篡改白名单涵盖的原文句法。 |
| **知而不言边界** | `utteranceGate` | 检测熟人对话间突兀背诵公开设定的“设定集科普腔”（默认 `adaptive` 命中时提醒 2 轮）。 |
| **AI 味综合浓度引擎** | `calcAiConcentration` | 串联 **200 字局部滑窗**、句法翻译腔（自动豁免口语“的时候”）、相邻句结构同构、列表感开头、双字伪词 MTLD、刻意同义换词、一句一段电报体 (`>= 45%`) 与言说宾语语病；若句内富含具体细节锚点或真人口语犹豫（“不对，其实…”“我想想”），自动给予浓度折扣以免误伤扎实描写。 |

### 四、正面风格锚定与多角色一致性（原创卡／同人卡皆适用）

- **多角色语言基因卡 (`characterVoices`) ＋ 称谓混用监测（✨ 原创卡／同人卡皆适用）**
  - 支持 `角色名 | 语气=... | 口头禅=... | 绝不说=...` 格式（最多支持 20 位）；生成前依“本轮登场角色优先 ＋ 全书高频常驻补齐”注入说话人语气锚点，生成后于子句边界检查是否误触人物禁忌词，并由 `checkAddressConsistency` 监测单一角色多种称谓变体混用。
- **正面文风萃取 ＋ 脱敏／原作写作范例轮转（🎨 原创借文风 ／ 📚 同人完整萃取）**
  - 在输入栏 **`校对设置 → 正面文风 ✨`** 上传参考 `.txt`／`.md`（自动识别 UTF-8 / UTF-16LE / UTF-16BE / GB18030 / Big5）或无 DRM `.epub` 电子书（零依赖浏览器端解析 ZIP／OPF 阅读顺序、跳过插图与轻小说 `<rt>`／`<rp>` 注音并检测 DRM 加密），或直接贴入范文，依卡片类型选择萃取模式：
    - **`🎨 仅借文风（原创／通用，默认）`**：仅萃取纯笔法节奏指南 (`styleCardText`) 与完全去人名／设定词的**脱敏写作范例 (`sampleAnchorsText`)**，跳过人物分析且**不覆写既有 `characterVoices`**，原创卡也能安心移植喜爱作家的文笔与呼吸感。
    - **`📚 完整萃取（同人／小说）`**：同步以全书对白频率与跨度排行锁定常驻主角群、排除客串龙套，一次抽离最多 **14～16 位**主要人物的说话特征与禁忌词，并收录原作写作范例片段。
- **多轮文风恒温器与自我学习 (`lib/multi-turn-thermostat.mjs`)**：
  - **EWMA 漂移向量**：以 `0.45` 指数加权追踪句长、段长、对白占比与标点密度，对齐 `Style Card` 或会话早期洁净原点，仅在持续偏离时注入具体数值纠偏，平稳时零噪音。
  - **原句自照镜闭环 ＋ 结尾单调／爆发短语冷却**：已改善习惯自动撤除提醒；连犯 2 轮套路附上上轮真实切片升级进 `Verbalized Sampling`；同步捕捉连 3 轮同型结尾与跨轮爆发短语。
  - **反漂移选段 ＋ 黄金段落自举 ＋ 连胜免审省流**：漂移时优先挑选对位范例；原创卡自动采收洁净回合优秀段落；多轮 EWMA 绿区且无 P0 病灶时自动略过线上 Tier 2（`clean-streak-bypass`）。
- **破除模式坍塌 (`verbalizedSampling`)**：可选开启；置于 `turnSection` 动态导航层，要求主模型在思考／规划区先用 2 行完成“直觉套路（p≈0.7，舍弃）→ 改采方案（p≈0.2，采用）”取样，并优先带入连犯自照镜焦点。

### 五、智能对白保护、NSFW 安全分流与多层防退化护栏

- **对话与角色口癖保护区 (`protectDialogue`: `'smart'` 推荐)**
  - “我不擦！”“嗯。”类简短自然口癖与真实犹豫自动保护跳过；一旦台词命中翻译腔、对仗金句（`不X了。我Y。`、`V的是A。V的是B。`、`没错，错在…`）或“台词＋微动作＋台词”三明治结构，则精准放行至 Tier 2 改成真人自然口语，同时保留角色原有称呼与口癖。
- **NSFW 安全分流 (`nsfwRouting`) ＋ 工具调用通道 (`tier2Route`)**
  - 提供 **`bypass_local`（智能分流：含露骨词汇段落留守本地确定性微修，安全段落进 Tier 2）**、**`local_only`（全篇纯本地 0 Token）** 与 **`send_all`** 三档。
  - 支持通过 **`submit_proofread`** 工具调用输出（`tool` / `tool_then_text`）及 **`Best-of-N`** 多路评分择优，有效规避部分上游模型的纯文字拒答或过度洁癖。
- **写回前七道硬核护栏 (`hallucinationGuard` ＋ 全轮后验)**
  1. **中／阿数字与年份保真**（自动豁免 `1900–2100` 年份与中文读法转换）。
  2. **形近易混字守卫**（`CONFUSABLE_CHARS`，防止改出“戌／戊”“祗／祇”等错字）。
  3. **Jaccard 双字相似度下限 (`>= 0.18`)** 与 45% 字数底线，杜绝离题重写或过度腰斩。
  4. **承诺强度保真 (`commitment-drift`)**：原文带“也许／似乎／可能”且无强肯定词时，拒收偷改成“必然／绝对”的改写。
  5. **防电报体退化 (`telegraph-regression`)** 与 **C 级反误伤豁免**（正常被动句、自然设问、口语“的时候”不强制改写）。
  6. **跨段“替换不复用”去重 (`dedupReverted`)**：防止多段同时被塞入同一批常见套词（如“垂下眼”“扯了扯嘴角”）。
  7. **全轮最大删减比例护栏**（保守 `15%`／标准 `25%`／积极 `35%`）、**英文专名防音译保真 (`dropped-english-name`)** 与 **HTML 保护区／标签一致性校验暨抢救重拼**。

---

## 安装与平滑升级

### 方式一：DSH Tavern 一键安装（推荐）
打开 **DSH Tavern → 设置 → 酒馆插件**，在“粘贴插件作者的 GitHub 地址，或上传 ZIP 安装包”栏位贴入以下地址并点击安装：

```text
https://github.com/ufo5106/dsh-tavern-autoproof
```

### 方式二：Release ZIP / 手动更新
- 自本项目 [Releases](https://github.com/ufo5106/dsh-tavern-autoproof/releases) 下载最新版本压缩包，于酒馆插件面板点 **“上传 ZIP”**，或手动解压覆盖至 `data/plugins/dsh-tavern-autoproof`。
- **更新提醒**：通过面板升级或手动覆盖文件后，请在插件管理重载或**重启 DSH Tavern**，确保宿主侧 (`index.mjs`) 与浏览器侧 (`client.js`) 同步加载最新版本。

---

## 四大分页设置与场景推荐

在对话输入栏上方点击 **`校對設定`**（`校对设置`），即可开启含响应式排版、各选项 **`?`** 说明、**“储存至本角色卡”** 与 **“设为全域默认”** 的四分页控制台：

| 分页 | 代表设置项 | 原创角色卡推荐 | 同人／小说改编卡推荐 |
|---|---|---|---|
| **总控与安全分流** | `enabled`、`nsfwRouting`、`mode`、`script`、`metaLeakGuard`、`customModelId` | `bypass_local` ＋ `standard` ＋ `metaLeakGuard: clean`（若用高思考模型建议专用校对推理设 `low`/`medium`） | 同左（若原作简体或繁体固定，可锁定 `script`） |
| **纯本地净化 🟢** | `entityLockMode`、`styleWhitelist`、`preCleanFillers`、`utteranceGate`、`cooldownPool`、`narrativeSteering` | 建议开启 `preCleanFillers`、`entityLockMode`、`utteranceGate: adaptive` 与 `cooldownPool: inject` | 同左；可于 `entityLockMode` 补入易错译名／技能名 |
| **线上改写与保护 🟡** | `tier2`、`tier2BatchMode`、`tier2Concurrency`、`protectDialogue`、`modelFamilyAdapt`、`hallucinationGuard`、`tier2Route`、`bestOfN` | `tier2BatchMode: batch` ＋ `tier2Concurrency: 4` ＋ `protectDialogue: smart` ＋ `modelFamilyAdapt: behavioral` ＋ `hallucinationGuard: strict` | 同左；若遇特定模型偶发拒审可切 `tier2Route: tool_then_text` |
| **正面文风 ✨** | `styleCardText`、`sampleAnchorsText`、`characterVoices`、`verbalizedSampling` | 上传喜爱风格文本选 **仅借文风（脱敏范例＋保留手动 `characterVoices`）** | 切至 **完整萃取**，三栏联动填入高频角色基因与原作范例 |

> 查看效果：生成结束后点消息下方 **`校對結果`** 可检视三分区报告、**Tier 2 耗时分析**、展开 **改前／改后 Diff** 或执行 **↩ 一键还原原文**；点输入栏 **`重新校對`** 可强制重新跑完整流程。

---

## 测试与诊断

在插件根目录执行以下指令进行语法检查、45 项单元／整合／红队测试与 Tier 2 速度基准对比（无任何外部依赖）：

```bash
node --check index.mjs client.js lib/local-rules.mjs lib/multi-turn-thermostat.mjs lib/llm-client.mjs lib/tier2-scheduler.mjs
npm test                      # 执行 tests/autoproof.test.mjs 与 tests/tier2-speed.test.mjs（共 45 项）
node tests/tier2-bench.mjs    # 4 模型画像 × 8 实战场景 Tier 2 仿真基准测试
```

- 运行期日志文件为 `proof.log`（超过 256 KB 自动轮转截断保留最近 100 KB）。
- 自动化测试通过 `_disableLog: true` 与模拟宿主上下文隔离，不会污染线上记录。

---

## 参考项目与致谢

本引擎在设计与规则演进过程中深度参考并借鉴了以下开源项目与无微调生成研究：

- [lieflat-less-ai-tone](https://github.com/larashero3-dotcom/lieflat-less-ai-tone) 与 [writing-dna-skill](https://github.com/larashero3-dotcom/writing-dna-skill)：句法翻译腔、相邻句结构同构、MTLD／同义换词与 X 级反误伤基准，以及 **L1 句长与标点量化指纹、文风 DNA 优先于去 AI 味规则的冲突仲裁、场景导向语料挑选** 等方法论借鉴。
- [huangziyuan-general/dsh-novel-forge](https://github.com/huangziyuan-general/dsh-novel-forge)：白名单等长掩码、写作范例轮转、无词表动态意象思路、碎句稀释、多角色语言基因卡与形近字／言说语病规则。
- [aeopress/novel-skills](https://github.com/aeopress/novel-skills)：零依赖中文 `ai_tells`、列表同开头、称谓变体一致性与段落 CV／六感平衡指标。
- [wei125775-lab/deai](https://github.com/wei125775-lab/deai)：网文模板词库、“替换不复用”“动作后少解释一句”、C 级反误伤与最大删减比例护栏。
- [taxueseek/plainspoken-writing](https://github.com/taxueseek/plainspoken-writing)：AI 味浓度抵销引擎、200 字滑窗、无损废话预清理、口语不完美保护与承诺保真守门。
- [Nanako0129/sepia](https://github.com/Nanako0129/sepia)：中文语气词与双音节动词基准、叙事结构纠偏设计。
- **修辞骨架分群与元文本守门思路**：借鉴自 `ProsePolisher`（修辞模板分群＋时间指数衰减冷却）与 `oh-story-claudecode`（后设／字数／OOC 泄漏清理与半截断尾检测）。
- [koabop/dsh-tavern-STcontext](https://github.com/koabop/dsh-tavern-STcontext)：独立校对模型与推理强度选择、结构化错误分类／纯思考无正文侦测，以及插件存储容量预算保护设计。
- [bigmalove/dsh-tavern-tool-trace-cleaner](https://github.com/bigmalove/dsh-tavern-tool-trace-cleaner)：正文工具残片与过程过渡句保守清理、`editTurn` 显式 `polish: false`、热重载生命周期清理与 `onGameSettingsChanged` 同步思路。
- [sam-paech/slop-forensics](https://github.com/sam-paech/slop-forensics)、[pixelnull/sillytavern-SloppySeconds](https://github.com/pixelnull/sillytavern-SloppySeconds)、[bbonvi/SillyTavern-Repetition-Inspector](https://github.com/bbonvi/SillyTavern-Repetition-Inspector) 与 [ContextLab/llm-stylometry](https://github.com/ContextLab/llm-stylometry)：文体计量指纹空间、无固定词表的跨轮 N-gram 爆发冷却与跨消息重复热点比对思路。
- **多轮漂移控制与文风恒温研究**：`PersonaDrift`（EWMA／CUSUM 统计过程控制追踪跨轮渐进漂移）、`Prompting Against Persona Drift`（`arXiv:2609.24532`，具体行为差值纠偏与原句自照镜）、`Drift No More?`（多轮对话恢复力控制平衡点）、`AI Writers Have a Consistent Stylometric Footprint, but AI Editors Do Not`（生成前文体牵引优于单轮事后改写）、`Nautilus Compass`（行为基准锚点比对）与 `Beyond Static Persona Consistency`（PCC／PDS 介入有效度闭环）。
- **无微调方法与宿主环境**：`RoleRAG`（实体规范化锚定）、`PersonaForge`（角色认知与台词边界分离）、`Verbalized Sampling`（ICML 2026 免训练去模式坍塌）、`StoryScope`（叙事结构指纹）、[YouLan5418/Perspectra](https://github.com/YouLan5418/Perspectra)（`ADR-0083` 六通道可观察外显表现、`ADR-0088`/`ADR-0090` 结构化在场线索与可解释回执、`story-pacing` 张力波形与 `cognition-memory` 事实极性边界）及 [DSH Tavern](https://github.com/flizzywine/dsh-tavern)。
