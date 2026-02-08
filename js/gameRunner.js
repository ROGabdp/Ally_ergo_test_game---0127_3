/**
 * GameRunner - 負責動態載入與管理遊戲生命週期
 * 實現 "隔離執行" 模式，避免單一遊戲錯誤影響整體
 */

export class GameRunner {
    constructor(gamepadManager, sessionData) {
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;
        this.currentGame = null;
        this.currentGameModule = null; // Store the module name
    }

    /**
     * 動態載入並啟動遊戲
     * @param {string} modulePath 模組路徑 (e.g., './joystickTest.js')
     * @param {string} className 類別名稱 (e.g., 'JoystickTest')
     * @param {string} canvasId Canvas ID
     * @param {Function} onComplete 完成回調
     * @param {Object} extraConfig 額外的配置 (如 sensitivityCurve)
     */
    async loadAndStartAddress(modulePath, className, canvasId, onComplete, extraConfig = {}) {
        // 1. 停止當前遊戲
        this.stopCurrentGame();

        try {
            console.log(`🔄 正在載入模組: ${modulePath}`);

            // 2. 動態載入模組
            console.log(`[GameRunner] Importing module: ${modulePath}`);
            const module = await import(modulePath);
            const GameClass = module[className];

            if (!GameClass) {
                console.error(`[GameRunner] Class ${className} not found in module!`);
                throw new Error(`類別 ${className} 不存在於 ${modulePath}`);
            }

            // 3. 準備 Canvas
            let canvas = null;
            if (canvasId) {
                canvas = document.getElementById(canvasId);
                if (!canvas) console.warn(`Canvas ${canvasId} 找不到，遊戲可能無法渲染`);
            }

            // 4. 實例化遊戲
            console.log(`[GameRunner] Instantiating ${className}...`);

            if (canvas) {
                this.currentGame = new GameClass(canvas, this.gamepadManager, this.sessionData);
            } else {
                this.currentGame = new GameClass(this.gamepadManager, this.sessionData);
            }
            console.log(`[GameRunner] Instance created:`, this.currentGame);

            // 注入額外依賴
            if (extraConfig.sensitivityCurve && this.currentGame.hasOwnProperty('sensitivityCurve')) {
                this.currentGame.sensitivityCurve = extraConfig.sensitivityCurve;
            }

            // 設置完成回調
            this.currentGame.onComplete = () => {
                if (onComplete) onComplete();
            };

            // 5. 啟動遊戲
            setTimeout(() => {
                if (this.currentGame && this.currentGame.start) {
                    console.log(`[GameRunner] Calling start() on ${className}`);
                    this.currentGame.start();
                    this.currentGameModule = className;
                    console.log(`✅ ${className} 已啟動`);
                } else {
                    console.error(`[GameRunner] Failed to start ${className}: instance or start method missing`);
                }
            }, 100);

            return true;

        } catch (error) {
            console.error(`❌ 載入遊戲失敗 (${className}):`, error);
            alert(`載入遊戲失敗: ${error.message}\n請檢查該遊戲程式碼是否有誤。`);
            return false;
        }
    }

    stopCurrentGame() {
        if (this.currentGame) {
            console.log(`⏹️ 停止當前遊戲: ${this.currentGameModule}`);
            if (typeof this.currentGame.stop === 'function') {
                this.currentGame.stop();
            }
            this.currentGame = null;
            this.currentGameModule = null;
        }
    }
}
