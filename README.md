# HFE Test Suite 2.0 (ROG Ally Edition) - 使用說明文件

這是一套專為手持遊戲裝置（特別針對 **ASUS ROG Ally** 優化）設計的專業人因工程 (HFE) 測試套件。透過一系列的互動遊戲，蒐集使用者的操作數據，以評估控制器的性能與人體工學設計。

## 🚀 功能特色

本套件包含多個核心測試模組，針對不同的操作維度進行分析：

### 1. 搖桿費茲定律測試 (Joystick Fitts' Law Test)
- **測試目標**: 評估雙搖桿的指向效率。
- **指標**: 吞吐量 (Throughput, TP)、超調 (Overshoot)、路徑效率 (Path Efficiency)。
- **特色**:
    - 支援左/右搖桿同時測試。
    - 包含兩個階段：彈道階段 (大幅移動) 與 精準階段 (微調)。

### 2. The Sniper - 精準射擊 (ISO 9241-9 Discrete Tapping)
- **測試目標**: 模擬 FPS 遊戲中的精準瞄準情境。
- **測試核心**: 評估搖桿高度 (力臂) 對精細操作的影響，以及蘑菇頭表面材質 (凹/凸) 的防滑性能。
- **機制**: 13 個環狀排列目標的隨機指向任務。

### 3. 扳機節奏測試 (Trigger Rhythm Test)
- **測試目標**: 評估 L2/R2 類比扳機的控制精度。
- **機制**: 90 BPM 的節奏遊戲。
- **指標**: 時間準確度 (RMSE) 以及 2 分鐘內的疲勞度分析。

### 4. 十字鍵精準度測試 (D-pad Precision Test)
- **測試目標**: 評估十字鍵 (D-pad) 的輸入準確性。
- **特色**: 8 方向測試 (包含上下左右與對角線)，並生成誤觸熱力圖 (Heatmap) 以分析連帶誤觸情況。

### 5. The Racer - 賽車 (Steering Law)
- **測試目標**: 評估搖桿在連續路徑上的軌跡追蹤能力。
- **機制**: 垂直捲動的雙搖桿軌跡維持任務 (Path Maintaining)。

### 6. The Fighter - 格鬥家 (Combo Input)
- **測試目標**: 評估複雜指令輸入的速度與成功率 (如格鬥遊戲招式)。

---

### 系統功能
- **雙搖桿偵測**: 標題列即時顯示 L/R 搖桿座標與視覺回饋。
- **ROG 主題**: 專為 7 吋螢幕設計的 Cyberpunk Pink (#ff00ff) 與深色 UI 風格。
- **數據儀表板**: 提供詳細的分析數據，並支援匯出為 CSV 或 PDF 報告。
- **相容性**: 完整支援 XInput 協定控制器 (Xbox / ROG Ally)。

## 🛠️ 安裝與使用方式

### 前置需求
- **瀏覽器**: 建議使用現代瀏覽器 (Edge / Chrome)。
- **本地伺服器**: 由於瀏覽器對 ES6 Modules 的安全性限制 (CORS)，本專案**無法**直接點擊 HTML 開啟，必須透過 Web Server 執行。

### 快速開始 (多種方式擇一)

由於瀏覽器安全性限制，**必須**啟動本地伺服器才能執行。以下提供幾種免安裝或簡易的啟動方式：

#### 方法 A: 使用 Python (如果已安裝 Python)
Windows 內建或開發者常用的 Python 通常已包含簡易伺服器：
```bash
# Python 3
python -m http.server 8080
```
然後開啟: `http://localhost:8080`

#### 方法 B: 使用 VS Code 套件 (推薦)
如果你使用 VS Code 編輯器：
1. 安裝 **Live Server** 擴充套件。
2. 右鍵點擊 `index.html`，選擇 "Open with Live Server"。

#### 方法 C: 使用 Node.js (npx 免安裝)
如果你有安裝 Node.js 但不想全域安裝套件，可以直接執行：
```bash
# 不需要 npm install -g，直接執行
npx http-server
```

### 在 ROG Ally 上使用
1.  確保右側控制中心 (Command Center) 的控制模式設為 **Gamepad Mode (遊戲手把模式)**，不要使用 Desktop Mode。
2.  開啟測試網址。
3.  按下任意按鍵以喚醒/連接控制器。
4.  操作說明:
    - **A 鍵**: 開始測試
    - **左搖桿** 或 **十字鍵**: 選單導航

## 📂 專案結構
- `index.html`: 程式入口點。
- `js/`: 核心邏輯模組 (包含 JoystickTest, GamepadManager, 各遊戲模組等)。
- `styles.css`: ROG 風格樣式表。
- `assets/`: 圖片與資源檔。

## 🔍 常見問題排除 (Troubleshooting)
- **偵測不到控制器**:
    - 請按一下手把上的任意按鍵喚醒它。
    - 檢查是否有其他軟體 (如 Steam Input) 佔用了控制器輸入。
- **畫面上的目標消失**:
    - 請嘗試清除瀏覽器快取 (Ctrl+F5) 並重新整理。
- **音效延遲**:
    - 部分瀏覽器可能會有輕微音效延遲，這屬於已知問題，不影響數據蒐集的準確性。

---
© 2026 HFE Lab. Built for ROG Ally.
