/**
 * DpadTest - 十字鍵精確度測試模組
 * 評估 D-pad 方向輸入的精確度與誤觸率
 */

export class DpadTest {
    constructor(gamepadManager, sessionData) {
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // 測試參數
        this.directions = ['up', 'down', 'left', 'right', 'up-right', 'down-right', 'down-left', 'up-left'];
        this.trialsPerDirection = 5; // Reduced slightly to keep 2min limit check
        this.totalTrials = this.directions.length * this.trialsPerDirection;
        this.currentTrial = 0;
        this.isRunning = false;

        // 當前狀態
        this.currentDirection = null;
        this.trialStartTime = 0;
        this.waitingForInput = false;
        this.lastInput = null;

        // Anti-bounce / Stability
        this.trialSuccessTime = 0; // Time when last trial completed

        // 試驗序列
        this.trialSequence = [];

        // UI 元素
        this.instructionEl = document.getElementById('dpad-instruction');
        this.progressEl = document.getElementById('dpad-progress');
        this.accuracyEl = document.getElementById('dpad-accuracy');
        this.mistouchEl = document.getElementById('dpad-mistouch');

        // D-pad 視覺化按鈕
        this.dpadButtons = {};
        document.querySelectorAll('.dpad-btn').forEach(btn => {
            const dir = btn.dataset.dir;
            this.dpadButtons[dir] = btn;
        });

        // 回調
        this.onComplete = null;

        // 輪詢 ID
        this.pollInterval = null;
    }

    _generateSequence() {
        // 為每個方向生成指定次數的試驗
        this.trialSequence = [];

        for (const dir of this.directions) {
            for (let i = 0; i < this.trialsPerDirection; i++) {
                this.trialSequence.push(dir);
            }
        }

        // 隨機打亂順序
        for (let i = this.trialSequence.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.trialSequence[i], this.trialSequence[j]] =
                [this.trialSequence[j], this.trialSequence[i]];
        }
    }

    start() {
        this.currentTrial = 0;
        this.isRunning = true;
        this._generateSequence();
        this._updateUI();

        // 開始延遲後顯示第一個方向
        setTimeout(() => {
            this._showNextDirection();
            this._startPolling();
        }, 1000);
    }

    stop() {
        this.isRunning = false;
        this._stopPolling();
        this._clearHighlights();
    }

    _startPolling() {
        this.pollInterval = setInterval(() => {
            if (!this.isRunning) return;

            const direction = this.gamepadManager.getDpadDirection();

            // 更新視覺化
            this._updateDpadVisual(direction);

            // 等待輸入
            if (this.waitingForInput) {
                // 強制冷卻時間 (從上一次成功後至少 300ms 防止連點)
                if (performance.now() - this.trialSuccessTime < 300) return;

                // 如果有方向輸入就處理
                if (direction) {
                    this._processInput(direction);
                }
            }
        }, 16); // ~60Hz
    }

    _stopPolling() {
        if (this.pollInterval) {
            clearInterval(this.pollInterval);
            this.pollInterval = null;
        }
    }

    _showNextDirection() {
        if (this.currentTrial >= this.totalTrials) {
            this._finish();
            return;
        }

        this.currentDirection = this.trialSequence[this.currentTrial];
        this.waitingForInput = true; // Start accepting input immediately
        this.trialStartTime = performance.now();
        this.lastInput = null;

        // 更新指令顯示
        const directionSymbols = {
            'up': '↑ 上',
            'down': '↓ 下',
            'left': '← 左',
            'right': '→ 右',
            'up-right': '↗ 右上',
            'down-right': '↘ 右下',
            'down-left': '↙ 左下',
            'up-left': '↖ 左上'
        };

        if (this.instructionEl) {
            this.instructionEl.textContent = directionSymbols[this.currentDirection];
            this.instructionEl.className = 'direction-instruction';
        }

        // 標記目標方向
        this._clearHighlights();
        if (this.dpadButtons[this.currentDirection]) {
            this.dpadButtons[this.currentDirection].classList.add('target');
        }
    }

    _processInput(inputDirection) {
        if (!this.waitingForInput) return;

        const reactionTime = performance.now() - this.trialStartTime;
        const isCorrect = inputDirection === this.currentDirection;

        // 記錄試驗數據
        this.sessionData.addDpadTrial({
            expected: this.currentDirection,
            actual: inputDirection,
            correct: isCorrect,
            reactionTime: reactionTime
        });

        // 視覺反饋
        this._showFeedback(inputDirection, isCorrect);

        this.trialSuccessTime = performance.now(); // Record success time
        this.waitingForInput = false; // Stop accepting input until next trial

        this.currentTrial++;
        this._updateUI();

        // 短暫延遲後顯示下一個
        setTimeout(() => {
            this._showNextDirection();
        }, 500);
    }

    _showFeedback(inputDirection, isCorrect) {
        this._clearHighlights();

        if (this.dpadButtons[inputDirection]) {
            this.dpadButtons[inputDirection].classList.add(isCorrect ? 'active' : 'error');
        }

        if (this.instructionEl) {
            this.instructionEl.textContent = isCorrect ? '✓ 正確' : '✗ 錯誤';
            this.instructionEl.className = `direction-instruction ${isCorrect ? 'success' : 'error'}`;
        }
    }

    _updateDpadVisual(direction) {
        // 清除非目標的 active 狀態
        Object.values(this.dpadButtons).forEach(btn => {
            if (!btn.classList.contains('target')) {
                btn.classList.remove('active');
            }
        });

        // 標記當前輸入
        if (direction && this.dpadButtons[direction]) {
            this.dpadButtons[direction].classList.add('active');
        }
    }

    _clearHighlights() {
        Object.values(this.dpadButtons).forEach(btn => {
            btn.classList.remove('active', 'target', 'error');
        });
    }

    _updateUI() {
        if (this.progressEl) {
            this.progressEl.textContent = `${this.currentTrial} / ${this.totalTrials}`;
        }

        const trials = this.sessionData.dpadData.trials;
        if (trials.length > 0) {
            const correct = trials.filter(t => t.correct).length;
            const accuracy = (correct / trials.length) * 100;

            if (this.accuracyEl) {
                this.accuracyEl.textContent = `${accuracy.toFixed(1)} %`;
            }

            if (this.mistouchEl) {
                this.mistouchEl.textContent = String(this.sessionData.dpadData.totalMistouch);
            }
        }
    }

    _finish() {
        this.isRunning = false;
        this._stopPolling();
        this._clearHighlights();

        if (this.instructionEl) {
            this.instructionEl.textContent = '測試完成';
        }

        // 計算最終指標
        this.sessionData.calculateDpadMetrics();

        if (this.onComplete) {
            this.onComplete(this.sessionData.dpadData);
        }
    }
}
