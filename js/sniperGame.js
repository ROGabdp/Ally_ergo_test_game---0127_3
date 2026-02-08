/**
 * SniperGame - The Sniper (精準射擊)
 * ISO 9241-9 多方向指向任務 (Discrete Tapping)
 * 測試核心：搖桿高度 (力臂) 與 凹面/凸面 (防滑)
 */

export class SniperGame {
    constructor(canvas, gamepadManager, sessionData) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // 遊戲參數
        this.duration = 120000; // 2 分鐘
        this.numTargets = 13;   // 環狀排列 13 個目標
        this.targetRadius = 25; // 目標圓圈半徑
        this.ringRadius = 0;    // 環的半徑 (根據畫布大小計算)

        // 游標參數 (1:1 線性控制)
        this.cursorRadius = 12;
        this.cursorSpeed = 6;   // 1:1 線性，無加速度

        // 狀態
        this.isRunning = false;
        this.startTime = 0;
        this.currentTrialStart = 0;
        this.trialsCompleted = 0;

        // 目標狀態
        this.targets = [];
        this.currentTargetIndex = -1;
        this.lastTargetIndex = -1;

        // 游標位置
        this.cursor = { x: 0, y: 0 };
        this.prevCursor = { x: 0, y: 0 };

        // 射擊狀態
        this.isAiming = false;
        this.rtPressed = false;
        this.rtPrevPressed = false;
        this.jitterSamples = []; // 射擊前的游標抖動記錄

        // UI 元素
        this.progressEl = document.getElementById('sniper-progress');
        this.timeEl = document.getElementById('sniper-time');
        this.avgTimeEl = document.getElementById('sniper-avg-time');
        this.jitterEl = document.getElementById('sniper-jitter');

        // 回調
        this.onComplete = null;

        // 動畫
        this.animationId = null;

        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();

        // 確保有有效尺寸
        if (rect.width === 0 || rect.height === 0) {
            console.warn('SniperGame: Canvas size is 0, skipping resize');
            return;
        }

        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;

        // 重置 transform 後再 scale (避免累積)
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;

        // 計算環半徑
        this.ringRadius = Math.min(this.canvasWidth, this.canvasHeight) * 0.35;

        // 初始化目標位置
        this._initTargets();

        // 游標起始位置 (中心)
        this.cursor.x = this.canvasWidth / 2;
        this.cursor.y = this.canvasHeight / 2;

        console.log(`SniperGame: Canvas resized to ${this.canvasWidth}x${this.canvasHeight}`);
    }

    _initTargets() {
        this.targets = [];
        const centerX = this.canvasWidth / 2;
        const centerY = this.canvasHeight / 2;

        for (let i = 0; i < this.numTargets; i++) {
            // 環狀排列，從正上方開始
            const angle = (i / this.numTargets) * Math.PI * 2 - Math.PI / 2;
            this.targets.push({
                x: centerX + Math.cos(angle) * this.ringRadius,
                y: centerY + Math.sin(angle) * this.ringRadius,
                angle: angle,
                index: i,
                active: false,
                hit: false
            });
        }
    }

    start() {
        // 重新初始化 Canvas 尺寸 (確保場景可見時正確計算)
        this._resizeCanvas();

        this.isRunning = true;
        this.startTime = performance.now();
        this.trialsCompleted = 0;
        this.jitterSamples = [];

        // 重置游標到中心
        this.cursor.x = this.canvasWidth / 2;
        this.cursor.y = this.canvasHeight / 2;

        // 選擇第一個目標
        this._selectRandomTarget();

        this._loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    _selectRandomTarget() {
        // 選擇對角線方向的目標 (強迫最大行程)
        let newIndex;

        if (this.lastTargetIndex === -1) {
            // 第一個目標隨機選擇
            newIndex = Math.floor(Math.random() * this.numTargets);
        } else {
            // 選擇對角線目標 (大約相隔 numTargets/2 個位置)
            const offset = Math.floor(this.numTargets / 2) + Math.floor(Math.random() * 3) - 1;
            newIndex = (this.lastTargetIndex + offset) % this.numTargets;
        }

        // 重置所有目標狀態
        this.targets.forEach(t => t.active = false);

        // 設置新目標
        this.currentTargetIndex = newIndex;
        this.targets[newIndex].active = true;
        this.lastTargetIndex = newIndex;

        // 記錄試驗開始時間
        this.currentTrialStart = performance.now();
        this.jitterSamples = [];
        this.isAiming = false;
    }

    _loop() {
        if (!this.isRunning) return;

        const elapsed = performance.now() - this.startTime;

        // 檢查是否完成
        if (elapsed >= this.duration) {
            this._finish();
            return;
        }

        this._update();
        this._render();
        this._updateUI(elapsed);

        this.animationId = requestAnimationFrame(() => this._loop());
    }

    _update() {
        const state = this.gamepadManager.getState();

        // 儲存前一幀位置
        this.prevCursor.x = this.cursor.x;
        this.prevCursor.y = this.cursor.y;

        // 1:1 線性控制 (無加速度、無輔助瞄準)
        this.cursor.x += state.axes[0] * this.cursorSpeed;
        this.cursor.y += state.axes[1] * this.cursorSpeed;

        // 邊界限制
        this.cursor.x = Math.max(this.cursorRadius, Math.min(this.canvasWidth - this.cursorRadius, this.cursor.x));
        this.cursor.y = Math.max(this.cursorRadius, Math.min(this.canvasHeight - this.cursorRadius, this.cursor.y));

        // 檢查是否在目標內
        const currentTarget = this.targets[this.currentTargetIndex];
        if (currentTarget) {
            const dist = Math.hypot(
                this.cursor.x - currentTarget.x,
                this.cursor.y - currentTarget.y
            );

            this.isAiming = dist <= this.targetRadius + this.cursorRadius;

            // 記錄瞄準時的抖動
            if (this.isAiming) {
                const jitter = Math.hypot(
                    this.cursor.x - this.prevCursor.x,
                    this.cursor.y - this.prevCursor.y
                );
                this.jitterSamples.push(jitter);
            }
        }

        // RT 扳機射擊檢測
        this.rtPrevPressed = this.rtPressed;
        this.rtPressed = state.triggers.R2 > 0.5;

        // 扳機剛按下 (上升沿)
        if (this.rtPressed && !this.rtPrevPressed) {
            this._handleShot();
        }
    }

    _handleShot() {
        const currentTarget = this.targets[this.currentTargetIndex];
        if (!currentTarget) return;

        const dist = Math.hypot(
            this.cursor.x - currentTarget.x,
            this.cursor.y - currentTarget.y
        );

        const hit = dist <= this.targetRadius + this.cursorRadius;
        const MT = performance.now() - this.currentTrialStart;

        // 計算射擊時的抖動
        const avgJitter = this.jitterSamples.length > 0
            ? this.jitterSamples.reduce((a, b) => a + b, 0) / this.jitterSamples.length
            : 0;

        // 記錄試驗數據
        this.sessionData.addSniperTrial({
            targetAngle: currentTarget.angle,
            targetIndex: this.currentTargetIndex,
            MT: MT,
            jitter: avgJitter,
            overshoot: !hit && this.jitterSamples.length > 5, // 瞄了一會但沒打中
            hit: hit,
            distance: dist,
            rtPressTime: performance.now()
        });

        if (hit) {
            currentTarget.hit = true;
            this.trialsCompleted++;

            // 選擇下一個目標
            setTimeout(() => {
                this._selectRandomTarget();
            }, 200);
        }
    }

    _render() {
        const ctx = this.ctx;
        const centerX = this.canvasWidth / 2;
        const centerY = this.canvasHeight / 2;

        // 清除畫布
        ctx.fillStyle = '#0a0e14';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        // 繪製環形參考線
        ctx.beginPath();
        ctx.arc(centerX, centerY, this.ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 繪製所有目標
        this.targets.forEach((target, i) => {
            ctx.beginPath();
            ctx.arc(target.x, target.y, this.targetRadius, 0, Math.PI * 2);

            if (target.active) {
                // 當前目標：綠色發光
                ctx.fillStyle = 'rgba(0, 255, 157, 0.3)';
                ctx.fill();
                ctx.strokeStyle = '#00ff9d';
                ctx.lineWidth = 3;
                ctx.stroke();

                // 發光效果
                ctx.beginPath();
                ctx.arc(target.x, target.y, this.targetRadius + 5, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(0, 255, 157, 0.3)';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else if (target.hit) {
                // 已命中：暗綠色
                ctx.fillStyle = 'rgba(0, 255, 157, 0.1)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(0, 255, 157, 0.3)';
                ctx.lineWidth = 1;
                ctx.stroke();
            } else {
                // 未激活：白色空心
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            // 繪製目標中心點
            ctx.beginPath();
            ctx.arc(target.x, target.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = target.active ? '#00ff9d' : 'rgba(255, 255, 255, 0.5)';
            ctx.fill();
        });

        // 繪製中心點
        ctx.beginPath();
        ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fill();

        // 繪製游標
        const cursorColor = this.isAiming ? '#00ff9d' : '#00d9ff';

        ctx.beginPath();
        ctx.arc(this.cursor.x, this.cursor.y, this.cursorRadius, 0, Math.PI * 2);
        ctx.fillStyle = cursorColor;
        ctx.fill();

        // 游標發光
        ctx.beginPath();
        ctx.arc(this.cursor.x, this.cursor.y, this.cursorRadius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = cursorColor.replace(')', ', 0.5)').replace('#', 'rgba(');
        ctx.strokeStyle = this.isAiming ? 'rgba(0, 255, 157, 0.5)' : 'rgba(0, 217, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 瞄準十字線
        ctx.beginPath();
        ctx.moveTo(this.cursor.x - 20, this.cursor.y);
        ctx.lineTo(this.cursor.x - 6, this.cursor.y);
        ctx.moveTo(this.cursor.x + 6, this.cursor.y);
        ctx.lineTo(this.cursor.x + 20, this.cursor.y);
        ctx.moveTo(this.cursor.x, this.cursor.y - 20);
        ctx.lineTo(this.cursor.x, this.cursor.y - 6);
        ctx.moveTo(this.cursor.x, this.cursor.y + 6);
        ctx.lineTo(this.cursor.x, this.cursor.y + 20);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // RT 提示
        if (this.isAiming) {
            ctx.font = '14px "JetBrains Mono", monospace';
            ctx.fillStyle = '#00ff9d';
            ctx.textAlign = 'center';
            ctx.fillText('按 RT 射擊', this.cursor.x, this.cursor.y + this.cursorRadius + 25);
        }
    }

    _updateUI(elapsed) {
        const remaining = Math.max(0, this.duration - elapsed);

        if (this.timeEl) {
            const secs = Math.ceil(remaining / 1000);
            const mins = Math.floor(secs / 60);
            const s = secs % 60;
            this.timeEl.textContent = `${mins}:${s.toString().padStart(2, '0')}`;
        }

        if (this.progressEl) {
            this.progressEl.textContent = `${this.trialsCompleted} 次命中`;
        }

        // 計算平均時間
        const trials = this.sessionData.sniperData.trials;
        if (trials.length > 0 && this.avgTimeEl) {
            const avgMT = trials.reduce((a, t) => a + t.MT, 0) / trials.length;
            this.avgTimeEl.textContent = `${avgMT.toFixed(0)} ms`;
        }

        // 計算平均抖動
        if (trials.length > 0 && this.jitterEl) {
            const avgJitter = trials.reduce((a, t) => a + t.jitter, 0) / trials.length;
            this.jitterEl.textContent = avgJitter.toFixed(2);
        }
    }

    _finish() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        // 計算最終指標
        this.sessionData.calculateSniperMetrics();

        if (this.onComplete) {
            this.onComplete(this.sessionData.sniperData);
        }
    }
}
