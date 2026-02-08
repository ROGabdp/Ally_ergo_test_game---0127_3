/**
 * FighterGame 6.0 - Step-by-Step Visual Feedback
 * Mode: Time Attack (30s)
 * Features: Each step of the combo lights up as correct/incorrect
 */

export class FighterGame {
    constructor(gamepadManager, sessionData) {
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // DOM
        this.dom = {
            container: document.getElementById('scene-fighter'),
            prompt: document.getElementById('fighter-combo-name'),
            display: document.getElementById('fighter-combo-display'),
            feedback: document.getElementById('fighter-feedback'),
            history: document.getElementById('fighter-input-history'),
            time: document.getElementById('fighter-time'),
            success: document.getElementById('fighter-success'),
            fail: document.getElementById('fighter-fail'),
            rate: document.getElementById('fighter-rate')
        };

        // Combos Pool (Mary's Moves)
        this.combos = [
            { id: 'HAMMER', name: '大錘擊 (特殊技)', seq: ['right', 'A'] },
            { id: 'CLIMB', name: '上升之箭 (特殊技)', seq: ['down-right', 'B'] },
            { id: 'SPIN', name: '旋轉下落 (必殺技)', seq: ['down', 'down-right', 'right', 'B'] },
            { id: 'SPIDER', name: '瑪麗蜘蛛固 (必殺技)', seq: ['down', 'down-right', 'right', 'A'] },
            { id: 'VERT', name: '垂直之箭 (必殺技)', seq: ['right', 'down', 'down-right', 'B'] }
        ];

        this.isRunning = false;
        this.phase = 'READY';

        this.currentCombo = null;
        this.currentStep = 0; // Index in combo sequence
        this.stepStatus = []; // 'pending', 'correct', 'wrong'

        this.stats = {
            completed: 0,
            failed: 0
        };

        this.prevDpad = null;
        this.prevBtns = [false, false, false, false];
        this.feedbackTimeout = null;
    }

    start() {
        this.isRunning = true;
        this._startReadyPhase();
        this._loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) cancelAnimationFrame(this.animationId);
        if (this.feedbackTimeout) clearTimeout(this.feedbackTimeout);
    }

    _startReadyPhase() {
        this.phase = 'READY';
        let cd = 3;
        this._showMessage(`準備... ${cd}`);

        const interval = setInterval(() => {
            cd--;
            if (cd > 0) this._showMessage(`準備... ${cd}`);
            else {
                clearInterval(interval);
                this._startTest();
            }
        }, 1000);
    }

    _startTest() {
        this.phase = 'TEST';
        this.startTime = performance.now();
        this.duration = 30000;
        this.stats = { completed: 0, failed: 0 };
        this._nextCombo();
    }

    _nextCombo() {
        this.currentCombo = this.combos[Math.floor(Math.random() * this.combos.length)];
        this.currentStep = 0;
        this.stepStatus = this.currentCombo.seq.map(() => 'pending');
        this._renderComboDisplay();
        this._clearFeedback();
    }

    _loop() {
        if (!this.isRunning) return;
        this._update();
        this.animationId = requestAnimationFrame(() => this._loop());
    }

    _update() {
        if (this.phase !== 'TEST') return;

        const now = performance.now();
        const elapsed = now - this.startTime;
        const remaining = Math.max(0, Math.ceil((this.duration - elapsed) / 1000));

        if (this.dom.time) this.dom.time.textContent = remaining;

        if (remaining <= 0) {
            this._finish();
            return;
        }

        // Input Processing
        this._processInput();

        // Update Stats Display
        this._updateStats();
    }

    _processInput() {
        const state = this.gamepadManager.getState();
        const dpad = this.gamepadManager.getDpadDirection();

        const target = this.currentCombo.seq;
        const expectedInput = target[this.currentStep];

        // Check D-pad change
        if (dpad && dpad !== this.prevDpad) {
            this._handleInput(dpad, expectedInput);
        }
        this.prevDpad = dpad;

        // Check Button press
        const btnMap = ['A', 'B', 'X', 'Y'];
        for (let i = 0; i < 4; i++) {
            if (state.buttons[i] && !this.prevBtns[i]) {
                this._handleInput(btnMap[i], expectedInput);
            }
            this.prevBtns[i] = state.buttons[i];
        }
    }

    _handleInput(actualInput, expectedInput) {
        // Update history display
        this._addToHistory(actualInput);

        if (actualInput === expectedInput) {
            // Correct!
            this.stepStatus[this.currentStep] = 'correct';
            this._renderComboDisplay();
            this.currentStep++;

            // Check if combo complete
            if (this.currentStep >= this.currentCombo.seq.length) {
                this.stats.completed++;
                this._showFeedback('✓ SUCCESS', 'success');
                setTimeout(() => this._nextCombo(), 500);
            }
        } else {
            // Wrong!
            this.stepStatus[this.currentStep] = 'wrong';
            this._renderComboDisplay();
            this.stats.failed++;
            this._showFeedback(`✕ FAIL (按了 ${this._getIcon(actualInput)})`, 'fail');

            // Reset after a short delay
            setTimeout(() => {
                this.currentStep = 0;
                this.stepStatus = this.currentCombo.seq.map(() => 'pending');
                this._renderComboDisplay();
                this._clearFeedback();
            }, 800);
        }
    }

    _renderComboDisplay() {
        if (!this.dom.display) return;

        // Build HTML for combo steps
        const seq = this.currentCombo.seq;
        let html = '<div class="combo-steps">';

        for (let i = 0; i < seq.length; i++) {
            const status = this.stepStatus[i];
            const icon = this._getIcon(seq[i]);
            let statusClass = '';
            if (status === 'correct') statusClass = 'step-correct';
            else if (status === 'wrong') statusClass = 'step-wrong';
            else if (i === this.currentStep) statusClass = 'step-current';

            html += `<span class="combo-step ${statusClass}">${icon}</span>`;

            // Add "+" before last element if it's a button
            if (i === seq.length - 2 && ['A', 'B', 'X', 'Y'].includes(seq[i + 1])) {
                html += '<span class="combo-plus">+</span>';
            }
        }

        html += '</div>';
        this.dom.display.innerHTML = html;

        // Update name
        if (this.dom.prompt) this.dom.prompt.textContent = this.currentCombo.name;
    }

    _showFeedback(text, type) {
        if (!this.dom.feedback) return;
        this.dom.feedback.textContent = text;
        this.dom.feedback.className = `fighter-feedback ${type}`;
    }

    _clearFeedback() {
        if (this.dom.feedback) {
            this.dom.feedback.textContent = '';
            this.dom.feedback.className = 'fighter-feedback';
        }
    }

    _addToHistory(input) {
        if (!this.dom.history) return;
        const icon = this._getIcon(input);
        // Append to existing content, limit to 10
        const current = this.dom.history.innerHTML;
        const items = current.split(' ').filter(x => x.trim());
        items.push(icon);
        if (items.length > 10) items.shift();
        this.dom.history.innerHTML = items.join(' ');
    }

    _getIcon(val) {
        const map = {
            'up': '⬆️', 'down': '⬇️', 'left': '⬅️', 'right': '➡️',
            'up-right': '↗️', 'down-right': '↘️', 'down-left': '↙️', 'up-left': '↖️',
            'A': 'A', 'B': 'B', 'X': 'X', 'Y': 'Y'
        };
        return map[val] || val;
    }

    _updateStats() {
        if (this.dom.success) this.dom.success.textContent = this.stats.completed;
        if (this.dom.fail) this.dom.fail.textContent = this.stats.failed;
        if (this.dom.rate) {
            const total = this.stats.completed + this.stats.failed;
            const rate = total > 0 ? Math.round((this.stats.completed / total) * 100) : 0;
            this.dom.rate.textContent = `${rate}%`;
        }
    }

    _showMessage(msg) {
        if (this.dom.display) this.dom.display.textContent = msg;
    }

    _finish() {
        this.phase = 'COMPLETE';
        this._showMessage('測試結束！');
        this._showFeedback(`成功: ${this.stats.completed} | 失敗: ${this.stats.failed}`, 'success');

        if (this.onComplete) this.onComplete();
        this.sessionData.fighterData = this.stats;
    }
}
