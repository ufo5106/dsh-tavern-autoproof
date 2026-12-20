<p align="center">
  <img src="./assets/banner.jpg" alt="澄文 · AutoProof 介绍图" width="100%" />
</p>

# 澄文 · AutoProof — 叙事精修与去 AI 味引擎

> **LucidProse · AutoProof (`v1.50.2`)** —— 专为 [DSH Tavern](https://github.com/flizzywine/dsh-tavern) 打造的中文互动小说／长篇角色扮演 **文风保鲜、纯本地免费清理、并行精修与可回溯校对插件**。

[![Version](https://img.shields.io/badge/version-v1.50.2-10b981)](#安装与快速上手)
[![Platform](https://img.shields.io/badge/host-DSH%20Tavern-38bdf8)](#安装与快速上手)
[![Zero Deps](https://img.shields.io/badge/dependencies-zero-6ee7b7)](#本地开发与技术文档)
[![Tests](https://img.shields.io/badge/tests-64%20passed-10b981)](#本地开发与技术文档)

> **语言切换**：[**繁體中文**](README.md) ｜ 简体中文（当前）

---

## 定位与原则

长篇角色扮演聊久了，AI 常会慢慢出现**“不是 A，而是 B”对举腔、动作描写灌水、台词夹微动作的三明治模板、开场千篇一律**，甚至误输出工具标签或忘记原本的角色口吻。

**澄文 · AutoProof** 遵守四个原则：**最小干预、留住角色灵魂、本地免费优先、改后随时可退**。在不改动剧情因果与人物关系的前提下，把文字拉回干净、自然、有呼吸感的人类叙事。

> **老用户零痛升级**：更新至 **v1.50.2** 后，原本设置好的**正面文风卡、写作范例、多角色语气设置、专名锁、白名单与历史校对记录**都会完整保留，直接重启酒馆即可使用。

---

## 四步运作流程

```mermaid
flowchart LR
  S1["1. 生成前稳住文风<br/>根据前几轮节奏微调提醒 · 贴合你设置的文风与角色语气"] --> GEN["主模型写出正文"]
  GEN --> S2["2. 纯本地免费初清（0 花费）<br/>修错别字与繁简 · 清掉废话开头与工具残片 · 专名与白名单保护"]
  S2 --> S3["3. 有需要才送线上并行精修<br/>本身已很自然就跳过省钱 · 支持独立便宜校对模型 · 露骨段安全留本地"]
  S3 --> S4["4. 防改坏检查 ＋ 可对比还原<br/>对照数字与角色语气防改偏 · 查看改前改后差异 · 一键还原原文"]
```

---

## 核心功能亮点

- **越聊越稳的文风保鲜，不再越写越水**：自动留意最近几轮的句长节奏、对话比例与重复套路；若发现模型连续用同一种开场或结尾、在第三人称视角硬“读心”偷看别人心思，或连续几轮日常停滞不前，会在下一轮生成前温和提醒调整。
- **纯本地免费清理（0 花费）**：不联网就能先处理一轮——修正简繁混字与双向引号、自动拿掉“值得一提的是”“显而易见”这类废话起手式、清掉不小心漏出来的工具／思考残片，并替人物卡与世界书里的专有名词上锁避免写错字。
- **借用你喜欢的文笔，原创／同人都好用**：在 **`正面文风 ✨`** 分页贴上范文，或直接上传 `.txt`／`.md`／无加密 `.epub` 小说：
  - **🎨 仅借文风（原创卡推荐）**：只学习作家的句子节奏与去人名后的示范段落，**不会覆盖你原本写好的角色语气**。
  - **📚 完整萃取（同人／小说卡）**：同步整理全书主要角色的说话口癖、禁忌词与原文示范片段，避免跨轮讲话走音或称呼混乱。
- **省钱又快的并行线上精修**：
  - 文本本身已经很干净时**自动跳过线上模型**，一毛不花。
  - 可指定一颗便宜快速的专用校对模型负责润饰，并将长文自动切批并行处理；简短自然的口癖对白会被保护保留，只重写带有浓厚 AI 腔或翻译腔的句子。
  - 遇到敏感／露骨段落，默认自动留在本地做基础微修（或依设置改走工具通道），降低无故拒答的概率。
- **改后可看对比，随时一键反悔**：
  - 每次修改都会经过多道防改坏检查（保护数字年份、不偷改肯定／否定语气、不张冠李戴换掉说话人、不大幅删减篇幅）。
  - 点开消息下方的 **`校对结果`**，就能看到花费时间分析与**改前／改后对比**；不满意就点 **`↩ 一键还原原文`**，系统还会锁定该轮不再自动覆盖。
- **v1.49.0 深度兼容《群聊剧场》**：完整保护思考标签与群聊气泡标记不被误改，分开计算每个角色的气泡节奏避免误判，并严格隔离全局设置与单卡专属文风资产，切换角色卡绝不串味。
- **v1.50.2 全新 Prism 显微舱界面与泛化去 AI 味**：带来琉璃光学显微舱三视图界面、繁／简与亮／暗实时切换、手机端适配与 `.apf-*` 样式隔离；升级 LCS 精准差异对比，并强化泛化防算账、跨轮高频口癖冷却与抖机灵反问对白压制。

---

## 安装与快速上手

### 1. 安装或更新插件
打开 **DSH Tavern → 设置 → 酒馆插件**，粘贴以下 GitHub 地址点击安装（也可从 [Releases](https://github.com/ufo5106/dsh-tavern-autoproof/releases) 下载 ZIP 上传，或解压至 `data/plugins/dsh-tavern-autoproof`）：

```text
https://github.com/ufo5106/dsh-tavern-autoproof
```

> 安装或更新完成后，请在插件管理重载或**重启一次 DSH Tavern**，确保前后端同步载入最新版本。

### 2. 三档一键预设（打开 **`校对设置`** 立即套用）

| 预设档位 | 适用场景 | 特色说明 |
|---|---|---|
| **⚡ 纯本地极速 (0 Token)** | 想零额度花费、只修明显杂质 | 完全不调用线上校对模型，只做繁简、专名、引号、废话与残片清理 |
| **⚖️ 日常长篇平衡（推荐）** | 大多数长篇角色扮演 | 露骨段留本地＋安全段自动分批精修＋保护自然对白＋全套本地防护 |
| **✨ 深度精修＋文风移植** | 追求极致文笔或已导入作家范文 | 积极去 AI 味＋关键段双候选择优＋开启正面文风与写作范例轮转 |

### 3. 四大设置分页一眼看懂

点击对话输入框上方的 **`校对设置`**，可自由微调并选择 **“保存至本角色卡”** 或 **“设为全局默认”**：

- **总控与安全分流**：管理总开关、润饰力度、繁简输出、敏感段落分流方式，以及可选配的“专用校对模型”（若使用高思考模型，建议将推理强度调为低或中，速度会快非常多）。
- **纯本地净化 🟢**：管理专有名词防错锁、保留字白名单、废话清理、视角读心提醒与防拖戏提醒。
- **线上改写与保护 🟡**：管理是否开启线上精修、同时处理批数、对白保护策略与防改坏严格度。
- **正面文风 ✨**：上传 `.txt`／`.md`／`.epub` 萃取文笔指南、管理多角色语气卡片与写作范例轮转。

> **查看结果与重跑**：每轮结束后点消息下方 **`校对结果`** 查看报告、耗时与改前改后对比；想更换设置后再校一次，点输入栏的 **`重新校对`** 即可。

---

## 常见问题

- **会不会额外花很多 API 额度？**
  不会。文字干净的轮次会自动免除线上校对；你可以选用 **`⚡ 纯本地极速 (0 Token)`** 做到完全零花费，或在“总控与安全分流”替线上精修指定一颗便宜快速的轻量模型。
- **亲密戏或敏感内容容易被校对模型拒答怎么办？**
  建议维持默认的“露骨段留本地微修，安全段才送线上”，既能润饰日常剧情又不会撞到拒答。若仍想由线上模型处理，可切换为工具调用输出通道。
- **原创角色卡想学喜欢的小说文风，会不会把原作人名带进来？**
  不会。在 **`正面文风 ✨`** 选择 **“🎨 仅借文风”**，系统会自动去除范文中的人名与专有设置，只留下纯笔法与节奏示范，也不会动到你原本填好的角色语气。
- **跟《群聊剧场》或其他清理插件一起用会冲突吗？**
  **v1.49.0** 已针对群聊气泡标记与常见思考／变量标签加上不可变保护，并会自动配合其他插件的文字更新排程，可安心同时使用。

---

## 本地开发与技术文档

在插件根目录可执行语法检查、47 项自动化测试与速度基准测试（无任何外部依赖）：

```bash
npm test
node tests/tier2-bench.mjs
```

- 完整架构原理、调度器与恒温器算法、设置键值对照与诊断指令（供 AI 助手与开发者查阅），请见 **[AGENTS.md](./AGENTS.md)**；详细版本记录请见 **[CHANGELOG.md](./CHANGELOG.md)**。
- **致谢与参考**：本插件在设计演进过程中借鉴了 [DSH Tavern](https://github.com/flizzywine/dsh-tavern)、[lieflat-less-ai-tone](https://github.com/larashero3-dotcom/lieflat-less-ai-tone)、[writing-dna-skill](https://github.com/larashero3-dotcom/writing-dna-skill)、[dsh-novel-forge](https://github.com/huangziyuan-general/dsh-novel-forge)、[novel-skills](https://github.com/aeopress/novel-skills)、[deai](https://github.com/wei125775-lab/deai)、[plainspoken-writing](https://github.com/taxueseek/plainspoken-writing)、[sepia](https://github.com/Nanako0129/sepia)、[dsh-tavern-STcontext](https://github.com/koabop/dsh-tavern-STcontext)、[dsh-tavern-tool-trace-cleaner](https://github.com/bigmalove/dsh-tavern-tool-trace-cleaner)、[slop-forensics](https://github.com/sam-paech/slop-forensics)、[sillytavern-SloppySeconds](https://github.com/pixelnull/sillytavern-SloppySeconds)、[SillyTavern-Repetition-Inspector](https://github.com/bbonvi/SillyTavern-Repetition-Inspector)、[llm-stylometry](https://github.com/ContextLab/llm-stylometry) 与 [Perspectra](https://github.com/YouLan5418/Perspectra) 等开源项目及相关学术研究。
