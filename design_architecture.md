# HFE Test Suite Architecture Analysis

## 1. 系統概觀 (System Overview)

本專案是一個專為 **ASUS ROG Ally** 及 XInput 控制器設計的 Web-based 人因工程測試套件。採用原生 Web 技術 (HTML5, CSS3, ES6 Modules) 開發，無需複雜的建置工具 (Build Tools)，強調輕量化與直接執行能力 (需搭配 Local Server)。

### 核心技術堆疊
- **Frontend**: Vanilla JavaScript (ES6 Modules), HTML5 Canvas (for games), CSS3 (Flexbox/Grid).
- **External Libraries**:
    - `Chart.js`: 用於數據儀表板 (Dashboard) 的圖表繪製。
    - `jspdf`: 用於生成 PDF 測試報告。
- **Hardware Interface**: HTML5 Gamepad API (`navigator.getGamepads`).

---

## 2. 專案結構 (Directory Structure)

```
Root/
├── index.html          # 應用程式入口點 (Entry Point)
├── styles.css          # 全域樣式與 ROG 主題定義
├── js/                 # 核心邏輯模組
│   ├── app.js             # 主控制器 (Main Controller)
│   ├── gamepadManager.js  # 硬體輸入管理 (Input Layer)
│   ├── gameRunner.js      # 遊戲排程與生命週期管理
│   ├── sessionData.js     # 數據存儲與狀態中心
│   ├── testConfig.js      # 測試流程配置
│   ├── dashboard.js       # 數據視覺化模組
│   ├── inputMapper.js     # 輸入映射 (標準化不同手把)
│   └── [Info] 各別測試模組 (如 joystickTest.js, sniperGame.js 等)
└── assets/             # 靜態資源
```

---

## 3. 核心架構模組 (Core Modules)

### 3.1 應用程式入口 (`App` Class in `app.js`)
- **職責**: 負責初始化系統、管理全域 UI 事件、協調各個子模組。
- **流程控制**: 根據 state (如 `currentScene`) 切換 DOM 中的 `<section>` 顯示不同頁面 (Config -> Tutorial -> Tests -> Dashboard)。
- **開發模式**: 內建 `_enableDevMode()`，允許使用鍵盤模擬搖桿輸入進行除錯。

### 3.2 硬體抽象層 (`GamepadManager` + `InputMapper`)
- **GamepadManager**: 封裝 `navigator.getGamepads()`，提供事件驅動介面 (`onConnect`, `onDisconnect`, `onInput`)。
- **InputMapper**: 負責將不同瀏覽器或控制器回傳的原始按鍵/軸數據，映射為統一的標準格式 (Standard Gamepad Layout)。
- **Polling Loop**: 使用 `requestAnimationFrame` 或 `setInterval` 固定頻率輪詢硬體狀態。

### 3.3 測試運行器 (`GameRunner`)
- **核心設計**: 實現了「策略模式 (Strategy Pattern)」的變體。
- **功能**: 動態載入並執行具體的測試模組 (Test Class)。
- **生命週期管理**: 負責呼叫測試模組的 `start()` 和 `stop()` 方法，確保資源 (如 Animation Loop) 正確釋放。

### 3.4 數據中心 (`SessionData`)
- **職責**: 負責收集所有測試階段產生的數據。
- **功能**: 提供數據正規化、CSV 匯出逻辑、以及跨模組的數據共享。

---

## 4. 測試模組設計模式 (Test Module Pattern)

所有的測試遊戲 (如 `JoystickTest`, `SniperGame`) 皆遵循一致的介面設計，類似簡單的遊戲引擎結構：

```javascript
class TestModule {
    constructor(canvas, gamepadManager, sessionData) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        // ...初始化
    }

    start() {
        this.isRunning = true;
        this._loop(); // 啟動 Render Loop
    }

    stop() {
        this.isRunning = false;
        cancelAnimationFrame(this.animationId); // 停止 Loop
    }

    _loop() {
        this._update(); // 處理邏輯 (Input -> State)
        this._render(); // 處理畫面 (State -> Canvas)
        requestAnimationFrame(...)
    }
}
```

*   **獨立性**: 每個模組獨立擁有自己的 Canvas Context 與 State，互不干擾。
*   **輸入**: 透過 `gamepadManager.getState()` 獲取即時輸入。

---

## 5. 數據流 (Data Flow)

1.  **Input**: User 操作控制器 -> Browser Gamepad API -> `GamepadManager` (正規化)。
2.  **Process**: `GameRunner` 驅動當前 `TestModule` -> `_update()` 計算邏輯 (如 Fitts' Law 判定)。
3.  **Storage**: 測試完成 -> 結果寫入 `SessionData`。
4.  **Output**: 所有測試結束 -> `Dashboard` 讀取 `SessionData` -> 繪製 Chart.js 圖表 / 生成 PDF。

## 6. 總結

此專案架構清晰，採用了經典的 **MVC (Model-View-Controller)** 變體：
- **Model**: `SessionData` (數據), `InputMapper` (硬體狀態)。
- **View**: `index.html` (DOM UI), Test Modules (Canvas 繪圖), `Dashboard` (圖表)。
- **Controller**: `App` (主控), `GameRunner` (流程), `GamepadManager` (輸入控制)。

代碼結構模組化程度高，易於擴展新的測試項目 (只需實作標準介面的 Test Class 並加入配置即可)。
