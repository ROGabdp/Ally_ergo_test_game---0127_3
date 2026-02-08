import { GamepadManager } from './gamepadManager.js?v=11.0';
import { SessionData } from './sessionData.js?v=11.0';
import { GameRunner } from './gameRunner.js?v=11.0';
import { Dashboard } from './dashboard.js?v=11.0';
import { Tutorial } from './tutorial.js?v=11.0';
import { SensitivityCurve } from './sensitivityCurve.js?v=11.0';
import { PDFReport } from './pdfReport.js?v=24.0';
import { TEST_SEQUENCE } from './testConfig.js?v=24.0';

class App {
    constructor() {
        // 核心模組
        this.gamepadManager = new GamepadManager();
        this.sessionData = new SessionData();

        // 遊戲執行器 (負責動態載入)
        this.gameRunner = new GameRunner(this.gamepadManager, this.sessionData);

        // 靜態模組 (不需要頻繁修改的)
        this.dashboard = null;
        this.tutorial = null;
        this.sensitivityCurve = null;
        this.pdfReport = null;

        // 場景狀態 (更新場景流程)
        this.testConfig = TEST_SEQUENCE;
        this.currentScene = 'config';
        this.scenes = ['config', 'tutorial', 'joystick', 'dpad', 'trigger', 'sniper', 'racer', 'fighter', 'dashboard'];

        // UI 元素
        this.controllerWarning = document.getElementById('controller-warning');
        this.app = document.getElementById('app');
        this.controllerName = document.getElementById('controller-name');
        this.samplingRate = document.getElementById('sampling-rate');
        this.controllerStatusText = document.getElementById('controller-status-text');

        // 取樣率更新間隔
        this.samplingRateInterval = null;

        // 開發模式標誌
        this.devMode = false;

        // 手把導航狀態
        this.navState = {
            currentFocusIndex: 0,
            focusableElements: [],
            lastNavTime: 0
        };

        this._init();
    }

    _init() {
        // 設置控制器事件
        this._setupGamepadEvents();

        // 設置 UI 事件
        this._setupUIEvents();

        // 開始取樣率監測
        this._startSamplingRateMonitor();

        // 檢查是否已有控制器連接
        this._checkExistingGamepads();

        // 初始化靈敏度曲線
        this._initSensitivityCurve();

        // 初始化手把導航
        this._initGamepadNavigation();

        // 啟動輸入監控 (UI Visualizer)
        this._startInputVisualizer();

        console.log('🎮 HFE 測試套件已初始化');
    }

    _startInputVisualizer() {
        this.stickStatusElement = document.getElementById('stick-status');
        setInterval(() => {
            if (!this.gamepadManager.isConnected) {
                if (this.stickStatusElement) this.stickStatusElement.style.display = 'none';
                return;
            }

            const state = this.gamepadManager.getState();
            if (this.stickStatusElement && state.leftStick && state.rightStick) {
                this.stickStatusElement.style.display = 'inline-block';
                // Using fixed width font or formatting to prevent jitter
                const lx = state.leftStick.x.toFixed(2);
                const ly = state.leftStick.y.toFixed(2);
                const rx = state.rightStick.x.toFixed(2);
                const ry = state.rightStick.y.toFixed(2);
                this.stickStatusElement.textContent = `L: (${lx}, ${ly}) | R: (${rx}, ${ry})`;

                // Color coding for activity
                if (Math.abs(state.leftStick.x) > 0.1 || Math.abs(state.leftStick.y) > 0.1) {
                    this.stickStatusElement.style.borderBottom = '2px solid #ff00ff';
                } else if (Math.abs(state.rightStick.x) > 0.1 || Math.abs(state.rightStick.y) > 0.1) {
                    this.stickStatusElement.style.borderBottom = '2px solid #00bbff';
                } else {
                    this.stickStatusElement.style.borderBottom = 'none';
                }
            }
        }, 50); // 20FPS update for smooth text
    }

    _setupGamepadEvents() {
        // WebGamepad 激活偵聽器
        this.gamepadManager.onConnect = (gamepad) => {
            console.log('✅ 控制器已連接:', gamepad.id);

            // 更新 UI
            this._hideControllerWarning();

            if (this.controllerName) {
                this.controllerName.textContent = this.gamepadManager.getControllerName();
            }

            if (this.controllerStatusText) {
                this.controllerStatusText.textContent = '控制器已連接';
                const statusDot = this.controllerStatusText.previousElementSibling;
                if (statusDot) {
                    statusDot.classList.remove('disconnected');
                    statusDot.classList.add('connected');
                }
            }
        };

        this.gamepadManager.onDisconnect = () => {
            console.log('❌ 控制器已斷開');
            this._showControllerWarning();

            if (this.controllerName) {
                this.controllerName.textContent = '--';
            }
        };
    }

    _checkExistingGamepads() {
        // 檢查是否已有控制器連接 (頁面重新載入時)
        const gamepads = navigator.getGamepads();
        let found = false;

        for (const gp of gamepads) {
            if (gp) {
                found = true;
                // 模擬連接事件
                window.dispatchEvent(new GamepadEvent('gamepadconnected', { gamepad: gp }));
                break;
            }
        }

        if (!found) {
            this._showControllerWarning();
        }
    }

    _showControllerWarning() {
        if (this.controllerWarning) {
            this.controllerWarning.classList.remove('hidden');
        }
        if (this.app) {
            this.app.classList.add('hidden');
        }
    }

    _hideControllerWarning() {
        if (this.controllerWarning) {
            this.controllerWarning.classList.add('hidden');
        }
        if (this.app) {
            this.app.classList.remove('hidden');
        }
    }

    _setupUIEvents() {
        // 配置選項
        this._setupConfigOptions('hand-size-options', 'handSize');
        this._setupConfigOptions('stick-height-options', 'stickHeight');
        this._setupConfigOptions('dpad-surface-options', 'dpadSurface');

        // 開始教學按鈕
        const btnStartTutorial = document.getElementById('btn-start-tutorial');
        if (btnStartTutorial) {
            btnStartTutorial.addEventListener('click', () => this._startTutorial());
        }

        // 跳過教學直接測試按鈕
        const btnSkipToTest = document.getElementById('btn-skip-to-test');
        if (btnSkipToTest) {
            btnSkipToTest.addEventListener('click', () => this._startTests());
        }

        // 開發模式按鈕
        const btnDevMode = document.getElementById('btn-dev-mode');
        if (btnDevMode) {
            btnDevMode.addEventListener('click', () => this._enableDevMode());
        }

        // 匯出原始數據 (JSON) 按鈕
        const btnExport = document.getElementById('btn-export-csv');
        if (btnExport) {
            btnExport.addEventListener('click', () => this.sessionData.downloadDataPackage());
        }

        // PDF 功能已移除

        // 重新測試按鈕
        const btnRestart = document.getElementById('btn-restart');
        if (btnRestart) {
            btnRestart.addEventListener('click', () => this._restart());
        }

        // 儲存至本地 (Excel CSV) 按鈕 - 核心功能
        const btnSaveLocal = document.getElementById('btn-save-local');
        if (btnSaveLocal) {
            btnSaveLocal.addEventListener('click', () => this.sessionData.saveMasterCSVToLocal());
        }

        // Subject Name Input (受測者姓名)
        const subjectNameInput = document.getElementById('input-subject-name');
        if (subjectNameInput) {
            subjectNameInput.addEventListener('input', (e) => {
                this.sessionData.setConfig('subjectName', e.target.value.trim());
            });
        }

        // EMG 設備切換
        const emgToggle = document.getElementById('emg-toggle');
        if (emgToggle) {
            emgToggle.addEventListener('change', (e) => {
                const hasEMG = e.target.checked;
                this.sessionData.setConfig('hasEMG', hasEMG);

                const emgStatus = document.getElementById('emg-status');
                if (emgStatus) {
                    emgStatus.textContent = hasEMG ? 'Connected (已連接)' : 'Not Connected (未連接)';
                    emgStatus.className = `emg-status ${hasEMG ? 'connected' : ''}`;
                }
            });
        }

        // 靈敏度設定切換按鈕
        const btnToggleSensitivity = document.getElementById('btn-toggle-sensitivity');
        if (btnToggleSensitivity) {
            btnToggleSensitivity.addEventListener('click', () => this._toggleSensitivityPanel());
        }

        // 曲線類型選項
        this._setupCurveTypeOptions();

        // ==================== 跳過測試按鈕 ====================

        // 跳過搖桿測試
        const btnSkipJoystick = document.getElementById('btn-skip-joystick');
        if (btnSkipJoystick) {
            btnSkipJoystick.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'JoystickTest') {
                    this.gameRunner.stopCurrentGame();
                    this._onJoystickComplete();
                }
            });
        }

        // 跳過 D-pad 測試
        const btnSkipDpad = document.getElementById('btn-skip-dpad');
        if (btnSkipDpad) {
            btnSkipDpad.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'DpadTest') {
                    this.gameRunner.stopCurrentGame();
                    this._onDpadComplete();
                }
            });
        }

        // 跳過扳機測試
        const btnSkipTrigger = document.getElementById('btn-skip-trigger');
        if (btnSkipTrigger) {
            btnSkipTrigger.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'TriggerTest') {
                    this.gameRunner.stopCurrentGame();
                    this._onTriggerComplete();
                }
            });
        }

        // 跳過 The Sniper
        const btnSkipSniper = document.getElementById('btn-skip-sniper');
        if (btnSkipSniper) {
            btnSkipSniper.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'SniperGame') {
                    this.gameRunner.stopCurrentGame();
                    this._onSniperComplete();
                }
            });
        }

        // 跳過 The Racer
        const btnSkipRacer = document.getElementById('btn-skip-racer');
        if (btnSkipRacer) {
            btnSkipRacer.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'RacerGame') {
                    this.gameRunner.stopCurrentGame();
                    this._onRacerComplete();
                }
            });
        }

        // 跳過 The Fighter
        const btnSkipFighter = document.getElementById('btn-skip-fighter');
        if (btnSkipFighter) {
            btnSkipFighter.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === 'FighterGame') {
                    this.gameRunner.stopCurrentGame();
                    this._onFighterComplete();
                }
            });
        }

        // 指數滑桿
        this._setupExponentSlider();
    }

    _setupConfigOptions(containerId, configKey) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.addEventListener('click', (e) => {
            const btn = e.target.closest('.config-btn');
            if (!btn) return;

            // 更新選中狀態
            container.querySelectorAll('.config-btn').forEach(b => {
                b.classList.remove('selected');
            });
            btn.classList.add('selected');

            // 更新配置
            this.sessionData.setConfig(configKey, btn.dataset.value);
            console.log(`📝 配置更新: ${configKey} = ${btn.dataset.value}`);
        });
    }

    _initSensitivityCurve() {
        const curveCanvas = document.getElementById('sensitivity-curve-canvas');
        if (curveCanvas) {
            this.sensitivityCurve = new SensitivityCurve(curveCanvas, this.gamepadManager);
            this.sensitivityCurve.onCurveChange = (settings) => {
                console.log('📈 靈敏度曲線更新:', settings);
                // 如果搖桿測試正在運行，更新其靈敏度設定
                if (this.joystickTest) {
                    this.joystickTest.sensitivityCurve = this.sensitivityCurve;
                }
            };
        }
    }

    _setupCurveTypeOptions() {
        const container = document.getElementById('curve-type-options');
        if (!container) return;

        container.addEventListener('click', (e) => {
            const btn = e.target.closest('.curve-btn');
            if (!btn || !this.sensitivityCurve) return;

            // 更新選中狀態
            container.querySelectorAll('.curve-btn').forEach(b => {
                b.classList.remove('selected');
            });
            btn.classList.add('selected');

            // 更新曲線
            this.sensitivityCurve.setCurveType(btn.dataset.curve);

            // 顯示/隱藏指數控制
            const exponentControl = document.getElementById('exponent-control');
            if (exponentControl) {
                exponentControl.style.display = btn.dataset.curve === 'exponential' ? 'flex' : 'none';
            }
        });
    }

    _setupExponentSlider() {
        const slider = document.getElementById('exponent-slider');
        const valueDisplay = document.getElementById('exponent-value');

        if (slider && this.sensitivityCurve) {
            slider.addEventListener('input', () => {
                const value = parseFloat(slider.value);
                if (valueDisplay) {
                    valueDisplay.textContent = value.toFixed(1);
                }
                this.sensitivityCurve.setExponent(value);
            });
        }
    }

    _toggleSensitivityPanel() {
        const panel = document.getElementById('sensitivity-panel');
        if (panel) {
            panel.classList.toggle('hidden');

            if (!panel.classList.contains('hidden') && this.sensitivityCurve) {
                this.sensitivityCurve.startPreview();
            } else if (this.sensitivityCurve) {
                this.sensitivityCurve.stopPreview();
            }
        }
    }

    _startSamplingRateMonitor() {
        this.samplingRateInterval = setInterval(() => {
            if (this.samplingRate && this.gamepadManager.isConnected) {
                const rate = this.gamepadManager.getSamplingRate();
                this.samplingRate.textContent = `${rate} Hz`;

                // 低取樣率警告
                if (rate > 0 && rate < 55) {
                    this.samplingRate.style.color = '#ffaa00';
                } else {
                    this.samplingRate.style.color = '';
                }
            }
        }, 500);
    }

    _switchScene(sceneName) {
        // 隱藏所有場景
        document.querySelectorAll('.scene').forEach(scene => {
            scene.classList.remove('active');
        });

        // 顯示目標場景
        const targetScene = document.getElementById(`scene-${sceneName}`);
        if (targetScene) {
            targetScene.classList.add('active');
            this.currentScene = sceneName;
            console.log(`🎬 切換至場景: ${sceneName}`);
        }
    }

    _startTutorial() {
        // 開始新會話
        this.sessionData.startSession();
        console.log('📚 開始引導教學');

        // 初始化教學模組
        this.tutorial = new Tutorial(this.gamepadManager, () => {
            console.log('✅ 教學完成，開始正式測試');
            this._startTestsAfterTutorial();
        });

        // 切換到教學場景
        this._switchScene('tutorial');

        // 開始教學
        setTimeout(() => {
            this.tutorial.start();
        }, 300);
    }

    // =========================================================================
    // 模組化測試管理器 (Test Manager)
    // =========================================================================

    /**
     * Start the test sequence (from index 0 or specified index)
     */
    _startTests(startIndex = 0) {
        // Import config dynamically to ensure we get fresh state if needed
        import('./testConfig.js').then(config => {
            this.testConfig = config.TEST_SEQUENCE;
            this.finalScene = config.FINAL_SCENE_ID;

            this.sessionData.startSession();
            console.log('🚀 開始模組化測試流程');

            this._runTest(startIndex);
        });
    }

    _startTestsAfterTutorial() {
        this._startTests(0);
    }

    /**
     * Generic method to run a test by index
     */
    _runTest(index) {
        if (index >= this.testConfig.length) {
            this._onAllTestsComplete();
            return;
        }

        const test = this.testConfig[index];
        this.currentTestIndex = index;

        console.log(`📌 準備測試 [${index + 1}/${this.testConfig.length}]: ${test.name} (${test.id})`);

        // 1. Switch Scene
        this._switchScene(test.sceneId.replace('scene-', '')); // Helper expects 'joystick' not 'scene-joystick'

        // 2. Setup Skip Button
        this._setupDynamicSkipButton(test);

        // 3. Prepare Extra Config
        const extraConfig = { ...test.extraConfig };
        if (extraConfig.useSensitivityCurve && this.sensitivityCurve) {
            extraConfig.sensitivityCurve = this.sensitivityCurve;
        }

        // 4. Load and Start
        this.gameRunner.loadAndStartAddress(
            test.modulePath,
            test.className,
            test.canvasId,
            () => {
                console.log(`✅ ${test.name} 完成`);
                this._runNextTest();
            },
            extraConfig
        );
    }

    _runNextTest() {
        this._runTest(this.currentTestIndex + 1);
    }

    _setupDynamicSkipButton(test) {
        const btn = document.getElementById(test.skipButtonId);
        if (btn) {
            // Remove old listeners (cloning is a clean way to wipe listeners)
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);

            newBtn.addEventListener('click', () => {
                if (this.gameRunner.currentGameModule === test.className) {
                    console.log(`⏭️ 跳過測試: ${test.name}`);
                    this.gameRunner.stopCurrentGame();
                    // Manually trigger complete callback logic
                    console.log(`✅ ${test.name} (跳過)`);

                    // Stop any previews (like sensitivity curve)
                    if (test.extraConfig && test.extraConfig.useSensitivityCurve && this.sensitivityCurve) {
                        this.sensitivityCurve.stopPreview();
                    }

                    this._runNextTest();
                }
            });
        }
    }

    _onAllTestsComplete() {
        console.log('📊 所有測試完成，生成報告...');

        // Stop any running game
        this.gameRunner.stopCurrentGame();

        // Switch to Dashboard
        this._switchScene('dashboard');

        // Render Dashboard
        if (!this.dashboard) {
            this.dashboard = new Dashboard(this.sessionData);
        }
        setTimeout(() => this.dashboard.render(), 100);
    }

    // =========================================================================
    _resetUI() {
        // 重置搖桿測試 UI
        const joystickProgress = document.getElementById('joystick-progress');
        const joystickAvgTime = document.getElementById('joystick-avg-time');
        const joystickThroughput = document.getElementById('joystick-throughput');

        if (joystickProgress) joystickProgress.textContent = '0 / 20';
        if (joystickAvgTime) joystickAvgTime.textContent = '-- ms';
        if (joystickThroughput) joystickThroughput.textContent = '-- bits/s';

        // 重置 D-pad 測試 UI
        const dpadProgress = document.getElementById('dpad-progress');
        const dpadAccuracy = document.getElementById('dpad-accuracy');
        const dpadMistouch = document.getElementById('dpad-mistouch');
        const dpadInstruction = document.getElementById('dpad-instruction');

        if (dpadProgress) dpadProgress.textContent = '0 / 24';
        if (dpadAccuracy) dpadAccuracy.textContent = '-- %';
        if (dpadMistouch) dpadMistouch.textContent = '0';
        if (dpadInstruction) dpadInstruction.textContent = '準備中...';

        // 清除 D-pad 按鈕狀態
        document.querySelectorAll('.dpad-btn').forEach(btn => {
            btn.classList.remove('active', 'target', 'error');
        });

        // 重置扳機測試 UI
        const triggerTime = document.getElementById('trigger-time');
        const triggerRmse = document.getElementById('trigger-rmse');
        const triggerFatigue = document.getElementById('trigger-fatigue');
        const gaugeL2 = document.getElementById('gauge-l2');
        const gaugeR2 = document.getElementById('gauge-r2');
        const valueL2 = document.getElementById('l2-value');
        const valueR2 = document.getElementById('r2-value');

        if (triggerTime) triggerTime.textContent = '30s';
        if (triggerRmse) triggerRmse.textContent = '--';
        if (triggerFatigue) triggerFatigue.textContent = '--';
        if (gaugeL2) gaugeL2.style.height = '0%';
        if (gaugeR2) gaugeR2.style.height = '0%';
        if (valueL2) valueL2.textContent = '0%';
        if (valueR2) valueR2.textContent = '0%';

        // 隱藏靈敏度面板
        const sensitivityPanel = document.getElementById('sensitivity-panel');
        if (sensitivityPanel) {
            sensitivityPanel.classList.add('hidden');
        }

        // 重置教學進度
        const tutorialProgress = document.getElementById('tutorial-progress');
        if (tutorialProgress) {
            tutorialProgress.style.width = '0%';
        }

        document.querySelectorAll('.tutorial-step-indicator').forEach(indicator => {
            indicator.classList.remove('active', 'completed');
        });
    }

    // ==================== 開發模式 ====================

    _enableDevMode() {
        this.devMode = true;
        console.log('🛠️ 開發模式已啟用 (無控制器)');

        // 隱藏警告並顯示應用程式
        this._hideControllerWarning();

        // 更新控制器名稱顯示
        if (this.controllerName) {
            this.controllerName.textContent = '開發模式';
            this.controllerName.style.color = '#ffaa00';
        }

        if (this.samplingRate) {
            this.samplingRate.textContent = 'N/A';
        }

        // 顯示提示
        alert('⚠️ 開發模式已啟用\n\n您可以使用鍵盤操作：\n• 方向鍵：導航\n• Enter/Space：選擇\n• WASD：模擬搖桿\n• Q/E：模擬扳機\n\n注意：此模式下的測試數據僅供開發參考');
    }

    // ==================== 手把/鍵盤導航 ====================

    _initGamepadNavigation() {
        // 鍵盤導航支援
        document.addEventListener('keydown', (e) => this._handleKeyboardNav(e));

        // 手把導航輪詢
        this._startNavigationPolling();
    }

    _handleKeyboardNav(e) {
        // 只在配置頁面或測試頁面時啟用導航
        if (this.currentScene === 'config' || this.devMode) {
            this._updateFocusableElements();

            switch (e.key) {
                case 'ArrowDown':
                case 'ArrowRight':
                    e.preventDefault();
                    this._navigateFocus(1);
                    break;
                case 'ArrowUp':
                case 'ArrowLeft':
                    e.preventDefault();
                    this._navigateFocus(-1);
                    break;
                case 'Enter':
                case ' ':
                    e.preventDefault();
                    this._activateFocusedElement();
                    break;
            }
        }

        // 開發模式下的搖桿/扳機模擬
        if (this.devMode && this.currentScene === 'joystick' && this.joystickTest) {
            this._handleDevModeControls(e);
        }
    }

    _handleDevModeControls(e) {
        // WASD 模擬搖桿輸入
        if (!this.devModeInput) {
            this.devModeInput = { x: 0, y: 0 };
        }

        const speed = 0.1;
        switch (e.key.toLowerCase()) {
            case 'w': this.devModeInput.y = Math.max(-1, this.devModeInput.y - speed); break;
            case 's': this.devModeInput.y = Math.min(1, this.devModeInput.y + speed); break;
            case 'a': this.devModeInput.x = Math.max(-1, this.devModeInput.x - speed); break;
            case 'd': this.devModeInput.x = Math.min(1, this.devModeInput.x + speed); break;
        }
    }

    _startNavigationPolling() {
        setInterval(() => {
            if (!this.gamepadManager.isConnected) return;

            const state = this.gamepadManager.getState();
            const now = performance.now();

            // 防止過快導航
            if (now - this.navState.lastNavTime < 200) return;

            // 使用左搖桿或 D-pad 導航
            const threshold = 0.5;
            let direction = 0;

            if (state.axes[1] < -threshold || state.dpad.up) {
                direction = -1;
            } else if (state.axes[1] > threshold || state.dpad.down) {
                direction = 1;
            }

            if (direction !== 0) {
                this._updateFocusableElements();
                this._navigateFocus(direction);
                this.navState.lastNavTime = now;
            }

            // A 按鈕確認
            if (state.buttons[0] && now - this.navState.lastNavTime > 300) {
                this._activateFocusedElement();
                this.navState.lastNavTime = now;
            }
        }, 50);
    }

    _updateFocusableElements() {
        // 獲取當前場景的可聚焦元素
        const activeScene = document.querySelector('.scene.active');
        if (!activeScene) return;

        this.navState.focusableElements = Array.from(
            activeScene.querySelectorAll('button:not([disabled]), .config-btn, .curve-btn')
        );
    }

    _navigateFocus(direction) {
        const elements = this.navState.focusableElements;
        if (elements.length === 0) return;

        // 移除舊的焦點樣式
        elements.forEach(el => el.classList.remove('gamepad-focus'));

        // 更新焦點索引
        this.navState.currentFocusIndex += direction;
        if (this.navState.currentFocusIndex < 0) {
            this.navState.currentFocusIndex = elements.length - 1;
        } else if (this.navState.currentFocusIndex >= elements.length) {
            this.navState.currentFocusIndex = 0;
        }

        // 添加新的焦點樣式
        const focused = elements[this.navState.currentFocusIndex];
        if (focused) {
            focused.classList.add('gamepad-focus');
            focused.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    _activateFocusedElement() {
        const elements = this.navState.focusableElements;
        const focused = elements[this.navState.currentFocusIndex];

        if (focused) {
            focused.click();
        }
    }

    // ==================== 重新測試與 PDF 匯出 ====================

    /**
     * 重新開始測試 - 清空數據並返回配置頁面
     */
    _restart() {
        console.log('[App] 重新開始測試...');

        // 1. 停止當前遊戲（如果有）
        if (this.gameRunner) {
            this.gameRunner.stopCurrentGame();
        }

        // 2. 保存當前數據到累積列表（如果有測試數據）
        if (this.sessionData.joystickData.trials.length > 0 ||
            this.sessionData.dpadData.trials.length > 0 ||
            this.sessionData.triggerTimingLogs.L2.length > 0) {
            this.sessionData.archiveCurrentSession();
        }

        // 3. 清空當前受測者的數據
        this.sessionData.resetData();

        // 4. 重置測試索引
        this.currentTestIndex = 0;

        // 5. 清空儀表板 UI
        this._resetUI();

        // 6. 切換回配置頁面
        this._switchScene('config');

        console.log('[App] ✅ 已重置，返回配置頁面');
    }

    /**
     * 清空儀表板上的殘留數值與圖表
     */
    _resetUI() {
        // 清空統計卡片
        const statValues = document.querySelectorAll('.stat-value');
        statValues.forEach(el => {
            if (el.id !== 'controller-name' && el.id !== 'sampling-rate') {
                el.textContent = '--';
            }
        });

        // 清空建議區域
        const recommendations = document.getElementById('recommendations');
        if (recommendations) {
            recommendations.innerHTML = '<p class="no-data">等待測試數據中...</p>';
        }

        // 銷毀圖表（如果 dashboard 存在）
        if (this.dashboard && this.dashboard.charts) {
            Object.values(this.dashboard.charts).forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
            this.dashboard.charts = {};
        }
    }

    /**
     * 匯出 PDF 報告
     */
    _exportPDF() {
        console.log('[App] 匯出 PDF 報告...');

        // 檢查 jsPDF 是否載入
        if (!window.jspdf || !window.jspdf.jsPDF) {
            console.error('[App] ❌ jsPDF 未載入');
            alert('PDF 功能尚未準備好，請確認 jsPDF 已正確載入。');
            return;
        }

        try {
            // 實例化 PDFReport
            this.pdfReport = new PDFReport(this.sessionData);

            // 生成報告
            this.pdfReport.generate();

            console.log('[App] ✅ PDF 報告已生成');
        } catch (error) {
            console.error('[App] ❌ PDF 生成失敗:', error);
            alert(`PDF 生成失敗: ${error.message}`);
        }
    }

    /**
     * 手動觸發數據包下載
     */
    _downloadDataPackage() {
        this.sessionData.downloadDataPackage();
    }
}

// 啟動應用程式
document.addEventListener('DOMContentLoaded', () => {
    window.hfeApp = new App();
});
