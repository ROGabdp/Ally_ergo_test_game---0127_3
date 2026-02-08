/**
 * Tutorial - 互動式引導教學模組
 * 確保測試者在正確握姿下進行測量
 */

export class Tutorial {
    constructor(gamepadManager, onComplete) {
        this.gamepadManager = gamepadManager;
        this.onComplete = onComplete;

        // 教學步驟
        this.steps = [
            {
                id: 'welcome',
                title: '歡迎使用 HFE 測試套件',
                description: '本測試將評估您的控制器操作效能，包含搖桿精準度、十字鍵精確度與扳機控制能力。',
                instruction: '按下任意按鈕繼續',
                validation: () => this._anyButtonPressed(),
                icon: '🎮'
            },
            {
                id: 'grip',
                title: '握持姿勢確認',
                description: '請以您平常遊戲時的握姿持握控制器。確保拇指自然放置在搖桿上，食指放置在扳機上。',
                instruction: '調整好握姿後，同時按住 LB + RB 確認',
                validation: () => this._bumpersCombination(),
                icon: '✋'
            },
            {
                id: 'joystick_warmup',
                title: '搖桿暖身',
                description: '讓我們先熱身一下！請將左搖桿依序推向四個方向的最大位置。',
                instruction: '完成：上 → 右 → 下 → 左',
                validation: (state) => this._joystickWarmup(state),
                icon: '🕹️',
                substeps: ['up', 'right', 'down', 'left'],
                currentSubstep: 0
            },
            {
                id: 'dpad_warmup',
                title: '十字鍵暖身',
                description: '接下來測試十字鍵。請依序按壓四個方向。',
                instruction: '完成：↑ → → → ↓ → ←',
                validation: (state, lastState) => this._dpadWarmup(state, lastState),
                icon: '✚',
                substeps: ['up', 'right', 'down', 'left'],
                currentSubstep: 0
            },
            {
                id: 'trigger_warmup',
                title: '扳機暖身',
                description: '最後測試扳機。請緩慢完全按下 L2，然後釋放，再對 R2 做同樣動作。',
                instruction: '完成：L2 按壓 → L2 釋放 → R2 按壓 → R2 釋放',
                validation: (state) => this._triggerWarmup(state),
                icon: '🎯',
                substeps: ['L2_press', 'L2_release', 'R2_press', 'R2_release'],
                currentSubstep: 0
            },
            {
                id: 'ready',
                title: '準備就緒！',
                description: '太棒了！您已完成所有暖身動作。現在可以開始正式測試了。',
                instruction: '按下 A 按鈕開始測試',
                validation: () => this._aButtonPressed(),
                icon: '🚀'
            }
        ];

        this.currentStepIndex = 0;
        this.isRunning = false;
        this.pollInterval = null;

        // 暖身狀態追蹤
        this.warmupState = {
            joystick: { up: false, right: false, down: false, left: false },
            dpad: { up: false, right: false, down: false, left: false },
            trigger: { L2_pressed: false, L2_released: false, R2_pressed: false, R2_released: false },
            waitingForNeutral: false, // Prevents double-triggering
            neutralTimer: 0 // For stability check
        };

        // UI 元素
        this.container = document.getElementById('scene-tutorial');
        this.titleEl = document.getElementById('tutorial-title');
        this.descEl = document.getElementById('tutorial-description');
        this.instructionEl = document.getElementById('tutorial-instruction');
        this.iconEl = document.getElementById('tutorial-icon');
        this.progressEl = document.getElementById('tutorial-progress');
        this.skipBtn = document.getElementById('btn-skip-tutorial');

        this._setupEventListeners();
    }

    _setupEventListeners() {
        if (this.skipBtn) {
            this.skipBtn.addEventListener('click', () => this._skip());
        }
    }

    start() {
        this.currentStepIndex = 0;
        this.isRunning = true;
        this._resetWarmupState();
        this._showCurrentStep();
        this._startPolling();
    }

    stop() {
        this.isRunning = false;
        this._stopPolling();
    }

    _resetWarmupState() {
        this.warmupState = {
            joystick: { up: false, right: false, down: false, left: false },
            dpad: { up: false, right: false, down: false, left: false },
            trigger: { L2_pressed: false, L2_released: false, R2_pressed: false, R2_released: false }
        };

        // 重置子步驟
        this.steps.forEach(step => {
            if (step.substeps) {
                step.currentSubstep = 0;
            }
        });
    }

    _startPolling() {
        this.lastState = null; // Reset last state
        this.pollInterval = setInterval(() => {
            if (!this.isRunning) return;

            const step = this.steps[this.currentStepIndex];
            const state = this.gamepadManager.getState();

            // 建立上次狀態的 Deep Copy (若不存在則視為全空)
            const lastState = this.lastState || {
                buttons: [], axes: [], triggers: { L2: 0, R2: 0 },
                dpad: { up: false, down: false, left: false, right: false }
            };

            if (step.validation(state, lastState)) {
                this._nextStep();
            }

            // Clone state for next frame
            this.lastState = JSON.parse(JSON.stringify(state));
        }, 50);
    }

    _stopPolling() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
        this.lastState = null;
    }

    _showCurrentStep() {
        const step = this.steps[this.currentStepIndex];

        if (this.titleEl) this.titleEl.textContent = step.title;
        if (this.descEl) this.descEl.textContent = step.description;
        if (this.instructionEl) this.instructionEl.textContent = step.instruction;
        if (this.iconEl) this.iconEl.textContent = step.icon;

        // 更新進度條
        if (this.progressEl) {
            const progress = ((this.currentStepIndex + 1) / this.steps.length) * 100;
            this.progressEl.style.width = `${progress}%`;
        }

        // 更新進度指示器
        this._updateProgressIndicators();
    }

    _updateProgressIndicators() {
        const indicators = document.querySelectorAll('.tutorial-step-indicator');
        indicators.forEach((indicator, i) => {
            indicator.classList.remove('active', 'completed');
            if (i < this.currentStepIndex) {
                indicator.classList.add('completed');
            } else if (i === this.currentStepIndex) {
                indicator.classList.add('active');
            }
        });
    }

    _nextStep() {
        this.currentStepIndex++;

        if (this.currentStepIndex >= this.steps.length) {
            this._complete();
        } else {
            this._showCurrentStep();
        }
    }

    _skip() {
        this._complete();
    }

    _complete() {
        this.isRunning = false;
        this._stopPolling();

        if (this.onComplete) {
            this.onComplete();
        }
    }

    // === 驗證函數 ===

    _anyButtonPressed() {
        const state = this.gamepadManager.getState();
        return state.buttons.some(b => b);
    }

    _bumpersCombination() {
        const state = this.gamepadManager.getState();
        // LB = button 4, RB = button 5
        return state.buttons[4] && state.buttons[5];
    }

    _aButtonPressed() {
        const state = this.gamepadManager.getState();
        // A = button 0
        return state.buttons[0];
    }

    _joystickWarmup(state) {
        const step = this.steps.find(s => s.id === 'joystick_warmup');
        const axes = state.axes;
        const threshold = 0.9;

        // 檢查當前子步驟
        const substep = step.substeps[step.currentSubstep];
        let completed = false;

        switch (substep) {
            case 'up':
                completed = axes[1] < -threshold;
                break;
            case 'right':
                completed = axes[0] > threshold;
                break;
            case 'down':
                completed = axes[1] > threshold;
                break;
            case 'left':
                completed = axes[0] < -threshold;
                break;
        }

        if (completed) {
            step.currentSubstep++;
            this._updateSubstepIndicator(step);
        }

        return step.currentSubstep >= step.substeps.length;
    }

    _dpadWarmup(state, lastState) {
        const step = this.steps.find(s => s.id === 'dpad_warmup');
        const dpad = state.dpad;
        const lastDpad = lastState.dpad;

        const substep = step.substeps[step.currentSubstep];
        let completed = false;

        // Rising Edge Detection: 當前按著 且 上一幀沒按
        switch (substep) {
            case 'up':
                completed = dpad.up && !lastDpad.up;
                break;
            case 'right':
                completed = dpad.right && !lastDpad.right;
                break;
            case 'down':
                completed = dpad.down && !lastDpad.down;
                break;
            case 'left':
                completed = dpad.left && !lastDpad.left;
                break;
        }

        if (completed && !this.warmupState.dpad[substep]) {
            this.warmupState.dpad[substep] = true;
            step.currentSubstep++;
            this._updateSubstepIndicator(step);
        }

        return step.currentSubstep >= step.substeps.length;
    }

    _triggerWarmup(state) {
        const step = this.steps.find(s => s.id === 'trigger_warmup');
        const triggers = state.triggers;

        const substep = step.substeps[step.currentSubstep];
        let completed = false;

        switch (substep) {
            case 'L2_press':
                completed = triggers.L2 > 0.9;
                break;
            case 'L2_release':
                completed = triggers.L2 < 0.1 && this.warmupState.trigger.L2_pressed;
                break;
            case 'R2_press':
                completed = triggers.R2 > 0.9;
                break;
            case 'R2_release':
                completed = triggers.R2 < 0.1 && this.warmupState.trigger.R2_pressed;
                break;
        }

        // 追蹤按壓狀態
        if (substep === 'L2_press' && triggers.L2 > 0.9) {
            this.warmupState.trigger.L2_pressed = true;
        }
        if (substep === 'R2_press' && triggers.R2 > 0.9) {
            this.warmupState.trigger.R2_pressed = true;
        }

        if (completed) {
            step.currentSubstep++;
            this._updateSubstepIndicator(step);
        }

        return step.currentSubstep >= step.substeps.length;
    }

    _updateSubstepIndicator(step) {
        // 更新指令文字以顯示進度
        if (this.instructionEl && step.substeps) {
            const completed = step.substeps.slice(0, step.currentSubstep).map(s => '✓').join(' ');
            const remaining = step.substeps.slice(step.currentSubstep).join(' → ');
            this.instructionEl.textContent = `${completed} ${remaining}`;
        }
    }
}
