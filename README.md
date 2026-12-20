<p align="center">
  <img src="./assets/banner.jpg" alt="澄文 · AutoProof 介紹圖" width="100%" />
</p>

# 澄文 · AutoProof — 敘事精修與去 AI 味引擎

> **LucidProse · AutoProof (`v1.50.3`)** —— 專為 [DSH Tavern](https://github.com/flizzywine/dsh-tavern) 打造的中文互動小說／長篇角色扮演 **文風保鮮、純本地免費清理、並行精修與可回溯校對插件**。

[![Version](https://img.shields.io/badge/version-v1.50.3-10b981)](#安裝與快速上手)
[![Platform](https://img.shields.io/badge/host-DSH%20Tavern-38bdf8)](#安裝與快速上手)
[![Zero Deps](https://img.shields.io/badge/dependencies-zero-6ee7b7)](#本地開發與技術文件)
[![Tests](https://img.shields.io/badge/tests-66%20passed-10b981)](#本地開發與技術文件)

> **語言切換**：繁體中文（當前） ｜ [**简体中文**](README.zh-CN.md)

---

## 定位與原則

長篇角色扮演聊久了，AI 常會慢慢出現**「不是 A，而是 B」對舉腔、動作描寫灌水、台詞夾微動作的三明治模板、開場千篇一律**，甚至誤輸出工具標籤或忘記原本的角色口吻。

**澄文 · AutoProof** 遵守四個原則：**最小干預、留住角色靈魂、本地免費優先、改後隨時可退**。在不改動劇情因果與人物關係的前提下，把文字拉回乾淨、自然、有呼吸感的人類敘事。

> **老用戶零痛升級**：更新至 **v1.50.3** 後，原本設定好的**正面文風卡、寫作範例、多角色語氣設定、專名鎖、白名單與歷史校對紀錄**都會完整保留，直接重啟酒館即可使用。

---

## 四步運作流程

```mermaid
flowchart LR
  S1["1. 生成前穩住文風<br/>根據前幾輪節奏微調提醒 · 貼合你設定的文風與角色語氣"] --> GEN["主模型寫出正文"]
  GEN --> S2["2. 純本地免費初清（0 花費）<br/>修錯別字與繁簡 · 清掉廢話開頭與工具殘片 · 專名與白名單保護"]
  S2 --> S3["3. 有需要才送線上並行精修<br/>本身已很自然就跳過省錢 · 支援獨立便宜校對模型 · 露骨段安全留本地"]
  S3 --> S4["4. 防改壞檢查 ＋ 可對比還原<br/>對照數字與角色語氣防改偏 · 查看改前改後差異 · 一鍵還原原文"]
```

---

## 核心功能亮點

- **越聊越穩的文風保鮮，不再越寫越水**：自動留意最近幾輪的句長節奏、對話比例與重複套路；若發現模型連續用同一種開場或結尾、在第三人稱視角硬「讀心」偷看別人心思，或連續幾輪日常停滯不前，會在下一輪生成前溫和提醒調整。
- **純本地免費清理（0 花費）**：不連網就能先處理一輪——修正簡繁混字與雙向引號、自動拿掉「值得一提的是」「顯而易見」這類廢話起手式、清掉不小心漏出來的工具／思考殘片，並替人物卡與世界書裡的專有名詞上鎖避免寫錯字。
- **借用你喜歡的文筆，原創／同人都好用**：在 **`正面文風 ✨`** 分頁貼上範文，或直接上傳 `.txt`／`.md`／無加密 `.epub` 小說：
  - **🎨 僅借文風（原創卡推薦）**：只學習作家的句子節奏與去人名後的示範段落，**不會覆蓋你原本寫好的角色語氣**。
  - **📚 完整萃取（同人／小說卡）**：同步整理全書主要角色的說話口癖、禁忌詞與原文示範片段，避免跨輪講話走音或稱呼混亂。
- **省錢又快的並行線上精修**：
  - 文本本身已經很乾淨時**自動跳過線上模型**，一毛不花。
  - 可指定一顆便宜快速的專用校對模型負責潤飾，並將長文自動切批並行處理；簡短自然的口癖對白會被保護保留，只重寫帶有濃厚 AI 腔或翻譯腔的句子。
  - 遇到敏感／露骨段落，預設自動留在本地做基礎微修（或依設定改走工具通道），降低無故拒答的機率。
- **改後可看對比，隨時一鍵反悔**：
  - 每次修改都會經過多道防改壞檢查（保護數字年份、不偷改肯定／否定語氣、不張冠李戴換掉說話人、不大幅刪減篇幅）。
  - 點開訊息下方的 **`校對結果`**，就能看到花費時間分析與**改前／改後對比**；不滿意就點 **`↩ 一鍵還原原文`**，系統還會鎖定該輪不再自動覆蓋。
- **v1.49.0 深度相容《群聊劇場》**：完整保護思考標籤與群聊氣泡標記不被誤改，分開計算每個角色的氣泡節奏避免誤判，並嚴格隔離全域設定與單卡專屬文風資產，切換角色卡絕不串味。
- **v1.50.2 全新 Prism 顯微艙介面與泛化去 AI 味**：帶來琉璃光學顯微艙三視圖介面、繁／簡與亮／暗即時切換、手機端適配與 `.apf-*` 樣式隔離；升級 LCS 精準差異對比，並強化泛化防算帳、跨輪高頻口癖冷卻與抖機靈反問對白壓制。

---

## 安裝與快速上手

### 1. 安裝或更新插件
打開 **DSH Tavern → 設定 → 酒館插件**，貼上以下 GitHub 位址點擊安裝（也可從 [Releases](https://github.com/ufo5106/dsh-tavern-autoproof/releases) 下載 ZIP 上傳，或解壓至 `data/plugins/dsh-tavern-autoproof`）：

```text
https://github.com/ufo5106/dsh-tavern-autoproof
```

> 安裝或更新完成後，請在插件管理重載或**重啟一次 DSH Tavern**，確保前後端同步載入最新版本。

### 2. 三檔一鍵預設（打開 **`校對設定`** 立即套用）

| 預設檔位 | 適合情境 | 特色說明 |
|---|---|---|
| **⚡ 純本地極速 (0 Token)** | 想零額度花費、只修明顯雜質 | 完全不呼叫線上校對模型，只做繁簡、專名、引號、廢話與殘片清理 |
| **⚖️ 日常長篇平衡（推薦）** | 大多數長篇角色扮演 | 露骨段留本地＋安全段自動分批精修＋保護自然對白＋全套本地防護 |
| **✨ 深度精修＋文風移植** | 追求極致文筆或已匯入作家範文 | 積極去 AI 味＋關鍵段雙候選擇優＋開啟正面文風與寫作範例輪轉 |

### 3. 四大設定分頁一眼看懂

點擊對話輸入框上方的 **`校對設定`**，可自由微調並選擇 **「儲存至本角色卡」** 或 **「設為全域預設」**：

- **總控與安全分流**：管理總開關、潤飾力道、繁簡輸出、敏感段落分流方式，以及可選配的「專用校對模型」（若使用高思考模型，建議將推理強度調為低或中，速度會快非常多）。
- **純本地淨化 🟢**：管理專有名詞防錯鎖、保留字白名單、廢話清理、視角讀心提醒與防拖戲提醒。
- **線上改寫與保護 🟡**：管理是否開啟線上精修、同時處理批數、對白保護策略與防改壞嚴格度。
- **正面文風 ✨**：上傳 `.txt`／`.md`／`.epub` 萃取文筆指南、管理多角色語氣卡片與寫作範例輪轉。

> **查看結果與重跑**：每輪結束後點訊息下方 **`校對結果`** 查看報告、耗時與改前改後對比；想更換設定後再校一次，點輸入列的 **`重新校對`** 即可。

---

## 常見問題

- **會不會額外花很多 API 額度？**
  不會。文字乾淨的輪次會自動免除線上校對；你可以選用 **`⚡ 純本地極速 (0 Token)`** 做到完全零花費，或在「總控與安全分流」替線上精修指定一顆便宜快速的輕量模型。
- **親密戲或敏感內容容易被校對模型拒答怎麼辦？**
  建議維持預設的「露骨段留本地微修，安全段才送線上」，既能潤飾日常劇情又不會撞到拒答。若仍想由線上模型處理，可切換為工具調用輸出通道。
- **原創角色卡想學喜歡的小說文風，會不會把原作人名帶進來？**
  不會。在 **`正面文風 ✨`** 選擇 **「🎨 僅借文風」**，系統會自動去除範文中的人名與專有設定，只留下純筆法與節奏示範，也不會動到你原本填好的角色語氣。
- **跟《群聊劇場》或其他清理插件一起用會衝突嗎？**
  **v1.49.0** 已針對群聊氣泡標記與常見思考／變數標籤加上不可變保護，並會自動配合其他插件的文字更新排程，可安心同時使用。

---

## 本地開發、技術文件與致謝

在插件根目錄可執行語法檢查、47 項自動化測試與速度基準測試（無任何外部依賴）：

```bash
npm test
node tests/tier2-bench.mjs
```

- 完整架構原理、排程器與恆溫器演算法、設定鍵值對照與診斷指令（供 AI 助手與開發者查閱），請見 **[AGENTS.md](./AGENTS.md)**；詳細版本紀錄請見 **[CHANGELOG.md](./CHANGELOG.md)**。
- **致謝與參考**：本插件在設計演進過程中借鑑了 [DSH Tavern](https://github.com/flizzywine/dsh-tavern)、[lieflat-less-ai-tone](https://github.com/larashero3-dotcom/lieflat-less-ai-tone)、[writing-dna-skill](https://github.com/larashero3-dotcom/writing-dna-skill)、[dsh-novel-forge](https://github.com/huangziyuan-general/dsh-novel-forge)、[novel-skills](https://github.com/aeopress/novel-skills)、[deai](https://github.com/wei125775-lab/deai)、[plainspoken-writing](https://github.com/taxueseek/plainspoken-writing)、[sepia](https://github.com/Nanako0129/sepia)、[dsh-tavern-STcontext](https://github.com/koabop/dsh-tavern-STcontext)、[dsh-tavern-tool-trace-cleaner](https://github.com/bigmalove/dsh-tavern-tool-trace-cleaner)、[slop-forensics](https://github.com/sam-paech/slop-forensics)、[sillytavern-SloppySeconds](https://github.com/pixelnull/sillytavern-SloppySeconds)、[SillyTavern-Repetition-Inspector](https://github.com/bbonvi/SillyTavern-Repetition-Inspector)、[llm-stylometry](https://github.com/ContextLab/llm-stylometry) 與 [Perspectra](https://github.com/YouLan5418/Perspectra) 等開源專案及相關學術研究。
