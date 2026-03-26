# Beancount Sprout — VSCode Extension 設計規格

## 概述

Beancount Sprout 是一個輕量的 VSCode 擴充套件，提供 beancount 純文字記帳格式的編輯支援。設計目標是零 runtime 相依性，所有功能以純 TypeScript 實作，不依賴 Python 或其他外部工具。

## 功能範圍

1. **Syntax Highlighting** — 語法上色
2. **格式化對齊** — 金額小數點對齊
3. **千分位逗號** — 格式化時自動插入 `1,000` 格式的逗號
4. **帳號自動補齊** — 從檔案中解析帳號名稱提供補齊建議
5. **Document Link** — `include` 指令可點擊跳轉

## 架構

Extension 分為三個層次，核心邏輯與 VSCode API 完全分離：

```
┌─────────────────────────────────────────────────┐
│  Extension 入口層 (extension.ts)                 │
│  - 讀取設定、註冊 providers、管理生命週期         │
├─────────────────────────────────────────────────┤
│  VSCode Provider 層                              │
│  - CompletionItemProvider (帳號補齊)             │
│  - DocumentFormattingEditProvider (格式化)        │
│  - DocumentLinkProvider (include 連結)           │
├─────────────────────────────────────────────────┤
│  核心邏輯層 (純函式，無 VSCode API 相依)          │
│  - formatter.ts (對齊演算法)                     │
│  - numberFormatter.ts (千分位逗號)               │
│  - accountParser.ts (帳號解析)                   │
└─────────────────────────────────────────────────┘
```

核心邏輯層的所有模組皆為純函式（輸入字串，輸出結果），可直接用 Vitest 單元測試，不需要啟動 VSCode 環境。

## 模組設計

### formatter.ts — 格式化對齊

**職責：** 接收 beancount 文件內容字串，回傳格式化後的字串。

**對齊邏輯：** 沿用 vscode-beancount-formatter 的演算法：
- 用 regex 解析每行，將其拆分為 prefix（帳號等）、number（金額）、rest（貨幣及註解）
- 計算所有行的最大 prefix 寬度和最大 number 寬度
- 以此為基準填充空白，使小數點對齊
- 支援 `separatorColumn` 設定指定固定對齊欄位
- 格式化完成後進行 sanity check，確保只有空白被改變

**千分位逗號整合：** 格式化流程中，若 `insertCommas` 設定為 `true`，在對齊之前先對所有金額數字插入千分位逗號。

**CJK 支援：** 當 `fixedCJKWidth` 為 `true` 時，CJK 字元以雙倍寬度計算，確保對齊正確。

### numberFormatter.ts — 千分位逗號

**職責：** 將數字字串加入千分位逗號。

**規則：**
- `10000` → `10,000`
- `1234567.89` → `1,234,567.89`
- 已有逗號的數字先移除再重新格式化，確保一致性
- 只處理整數部分，小數部分不加逗號
- 負數正確處理：`-10000` → `-10,000`

### accountParser.ts — 帳號解析

**職責：** 從 beancount 檔案內容中解析帳號清單。

**解析策略：**
- 用 regex 匹配 `YYYY-MM-DD open Account:Name [Currency]` 格式
- 提取帳號名稱（如 `Assets:Bank:Checking`）
- 追蹤 `YYYY-MM-DD close Account:Name`，標記已關閉的帳號
- 處理 `include "path/to/file.bean"` 指令，遞迴解析被引入的檔案

**更新機制：**
- Extension 啟動時掃描工作區內所有 `.bean` / `.beancount` 檔案
- 監聽檔案儲存事件，重新掃描更新帳號清單
- 已關閉帳號在補齊建議中降低優先順序（sortText 排序靠後）

### providers/completionProvider.ts — 帳號自動補齊

**職責：** 實作 `vscode.CompletionItemProvider`，提供帳號名稱補齊。

**行為：**
- 觸發字元：輸入帳號首字母（大寫字母）時觸發
- 補齊項目：所有已知帳號，已關閉帳號排序靠後
- 補齊項目的 kind 為 `CompletionItemKind.Value`

### providers/formattingProvider.ts — 格式化 Provider

**職責：** 實作 `vscode.DocumentFormattingEditProvider`。

**行為：**
- 使用者執行 Format Document 或啟用自動格式化時觸發
- 讀取設定（`separatorColumn`、`insertCommas`、`fixedCJKWidth`）
- 呼叫核心 `formatter.ts` 處理全文
- 回傳 `TextEdit[]` 替換整個文件內容

### providers/documentLinkProvider.ts — Include 連結

**職責：** 實作 `vscode.DocumentLinkProvider`。

**行為：**
- 用 regex 匹配 `include "path/to/file.bean"` 或 `include "path/to/file.beancount"`
- 以當前檔案所在目錄為基準解析相對路徑
- 產生 `DocumentLink` 物件，點擊後開啟目標檔案

## Syntax Highlighting

採用 TextMate grammar（`.tmLanguage` 檔案），來源為 [vscode-beancount](https://github.com/Lencerf/vscode-beancount)（MIT 授權）。

在 grammar 檔案中標註來源：
```
<!-- Based on beancount.tmLanguage from vscode-beancount by Lencerf -->
<!-- Original source: https://github.com/Lencerf/vscode-beancount -->
<!-- Licensed under MIT License -->
```

涵蓋的語法元素：
- 日期（`YYYY-MM-DD`）
- 指令（`open`、`close`、`balance`、`pad`、`event`、`note`、`document`、`price`、`commodity`、`option`、`plugin`、`include`、`poptag`、`pushtag`）
- 交易（日期 + flag + payee + narration）
- 帳號名稱（`Assets:Bank:Checking`）
- 金額與貨幣
- 標籤（`#tag`）與連結（`^link`）
- 註解（`;` 開頭）

## 設定項

所有設定項以 `beancountSprout` 為前綴：

| 設定 | 類型 | 預設值 | 說明 |
|------|------|--------|------|
| `beancountSprout.separatorColumn` | `number \| null` | `null` | 貨幣對齊欄位。`null` 表示自動計算最佳寬度 |
| `beancountSprout.insertCommas` | `boolean` | `true` | 格式化時是否自動插入千分位逗號 |
| `beancountSprout.fixedCJKWidth` | `boolean` | `false` | 是否將 CJK 字元視為雙倍寬度進行對齊計算 |

## 專案結構

```
beancount-sprout/
├── src/
│   ├── extension.ts                  # Extension 入口
│   ├── formatter.ts                  # 格式化對齊核心邏輯
│   ├── numberFormatter.ts            # 千分位逗號邏輯
│   ├── accountParser.ts              # 帳號解析
│   └── providers/
│       ├── completionProvider.ts      # 帳號自動補齊 provider
│       ├── formattingProvider.ts      # 格式化 provider
│       └── documentLinkProvider.ts    # Include 連結 provider
├── syntaxes/
│   └── beancount.tmLanguage           # TextMate grammar (來自 vscode-beancount)
├── language-configuration.json        # 語言設定（括號配對、註解等）
├── package.json                       # Extension manifest
├── tsconfig.json
├── esbuild.mjs                        # Build script
├── docs/
│   └── superpowers/specs/             # 設計文件
├── reference/                         # 參考專案（不發佈）
│   ├── vscode-beancount/
│   └── vscode-beancount-formatter/
└── LICENSE                            # MIT License
```

## 技術棧

- **語言：** TypeScript
- **Bundler：** esbuild
- **測試：** Vitest
- **Production dependencies：** 零
- **DevDependencies：** typescript、esbuild、vitest、@types/vscode

## 測試策略

**核心邏輯（純函式）用 Vitest 單元測試：**

- `formatter.ts` — 輸入 beancount 文字，驗證對齊結果
- `numberFormatter.ts` — 各種數字的千分位逗號轉換
- `accountParser.ts` — 從範例 beancount 內容解析帳號清單

**測試範例情境：**
- 基本對齊：多筆 posting 的金額小數點對齊
- 千分位逗號：`10000` → `10,000`、已有逗號的數字、負數、小數
- 帳號解析：`open` 指令、`close` 指令、`include` 遞迴
- CJK 寬度：含中文帳號的對齊
- Document Link：`include` 路徑解析

**不在初版測試範圍：**
- VSCode 整合測試（需要啟動 VSCode 環境）
- Provider 層的測試（薄包裝層，邏輯在核心層）

## 授權

本專案採用 MIT 授權。

Syntax highlighting 的 TextMate grammar 檔案來自 [vscode-beancount](https://github.com/Lencerf/vscode-beancount)（MIT 授權，作者 Lencerf）。
格式化對齊演算法參考 [vscode-beancount-formatter](https://github.com/dongfg/vscode-beancount-formatter)（MIT 授權，作者 dongfg）。
