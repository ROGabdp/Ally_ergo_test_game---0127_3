# HFE Test Suite 技術棧分析 (Technology Stack Analysis)

## 1. 程式語言 (Programming Languages)

本專案主要使用以下三種核心 Web 技術：

-   **JavaScript (ES6+)**: 
    -   核心邏輯、遊戲引擎、硬體 API 整合。
    -   採用 **ES Modules (ESM)** 模組化規範，利用 `import` 與 `export` 進行檔案管理。
    -   使用 **Class-based (類別化)** 架構，確保每個測試模組具有一致的介面與生命週期。
-   **HTML5**: 
    -   結構化頁面與 `Canvas` 繪圖表面。使用語義化標籤 (如 `<section>`, `<main>`, `<header>`)。
-   **CSS3**: 
    -   介面開發與 **ROG 主題** 視覺效果。
    -   使用 **CSS Variables (變數)** 進行色調管理 (#ff00ff, #00bbff)。
    -   採用 **Flexbox** 與 **Grid** 進行響應式佈局 (特別針對 7 吋掌機螢幕)。

---

## 2. 軟體架構與結構 (Architectural Structure)

### 2.1 模組化設計 (Modular Design)
專案不依賴打包工具 (如 Webpack 或 Vite)，直接利用瀏覽器的 ESM 支援。
-   每個 JS 檔案代表一個功能單元（如 `gamepadManager.js` 負責輸入，`sessionData.js` 負責數據）。
-   透過檔案名稱後的版本號 (如 `app.js?v=24.0`) 解決瀏覽器快取問題。

### 2.2 類別化介面 (Class Interface)
所有的「遊戲/測試」模組均繼承相似的模式：
-   `constructor(canvas, gamepadManager, sessionData)`: 初始化並注入相依性。
-   `start() / stop()`: 生命週期控管。
-   `_update() / _render()`: 典型的遊戲循環 (Game Loop) 結構。

### 2.3 數據驅動流程 (Data-Driven Flow)
-   `testConfig.js`: 作為配置中心，定義測試順序、類別名稱與場景 ID。這使得增加或移除測試項目只需修改代碼配置，不需改動核心逻辑。

---

## 3. 使用的框架與第三方庫 (Frameworks & Libraries)

**本專案採用的基本原則是 "Vanilla JS First" (原生技術優先)，不使用如 React 或 Vue 的大型前端框架。**

### 3.1 第三方庫 (Libraries)
-   **[Chart.js](https://www.chartjs.org/)**: 
    -   **用途**: 在 Dashboard 頁面生成統計圖表 (Fitts 回歸、速度-準確度曲線、雷達圖等)。
    -   **載入方式**: 透過 CDN 引入。
-   **[jsPDF](https://github.com/parallax/jsPDF)**: 
    -   **用途**: 將測試結果生成 PDF 格式的專業報告。
    -   **載入方式**: 透過 CDN 引入。

### 3.2 內建瀏覽器 API (Web APIs)
-   **Gamepad API**: 核心硬體互動接口，用於讀取手把按鍵與搖桿偏移量。
-   **Canvas API**: 處理高性能的 2D 遊戲繪圖與動態波形顯示。
-   **Web Speech API (潛在/計畫中)**: 用於未來的功能擴充，如語音到文字。

---

## 4. 總結 (Summary)

| 項次 | 類別 | 使用技術 |
| :--- | :--- | :--- |
| 1 | **前端框架** | 無 (Vanilla JavaScript) |
| 2 | **模組化系統** | ES Modules (Native ESM) |
| 3 | **繪圖引擎** | HTML5 Canvas 2D Context |
| 4 | **圖表工具** | Chart.js |
| 5 | **報告生成** | jsPDF |
| 6 | **硬體整合** | W3C Gamepad API |
| 7 | **開發風格** | Class-based OOP |

這種「無框架 (Framework-less)」的設計非常適合此類專門的測試工具，因為它能確保**最低的延遲**、**最快的啟動速度**，且易於在手持裝置的瀏覽器中穩定執行。
