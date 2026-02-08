/**
 * RacerGame 4.0 - Steering Law Evaluation (Accot-Zhai)
 * Specs:
 * - Vertical Scroller (Fixed Speed)
 * - Control: Left Stick X
 * - Task: Keep cursor in track
 * - Events: Cornering (Max Excursion), Straight (Hold Max)
 * - Metrics: TOB, Stick Jitter (StdDev during Hold)
 */

export class RacerGame {
    constructor(canvas, gamepadManager, sessionData) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // Configuration
        this.baseTrackWidth = 150; // Starting width
        this.minTrackWidth = 80;   // Ending width (High difficulty)
        this.scrollSpeed = 8.3;
        this.maxOffset = 180;

        // State
        this.isRunning = false;
        this.phase = 'INSTRUCTION';
        this.timerDom = document.getElementById('racer-time');

        this.trackY = 0;

        // Player
        this.player = {
            x: 0,
            y: 0,
            offTrack: false,
            tobTime: 0
        };

        // Metrics
        this.jitterSamples = [];
        this.totalDeviation = 0;
        this.totalSamples = 0;

        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());

        this.clickHandler = () => {
            if (this.phase === 'INSTRUCTION') this._startPhase('TEST');
            else if (this.phase === 'COMPLETE') { /* .. */ }
        };
        this.canvas.addEventListener('click', this.clickHandler);
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        const width = rect.width > 0 ? rect.width : window.innerWidth;
        const height = rect.height > 0 ? rect.height : 400;

        this.canvas.width = width * window.devicePixelRatio;
        this.canvas.height = height * window.devicePixelRatio;
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.canvasWidth = width;
        this.canvasHeight = height;

        this.player.y = this.canvasHeight - 120;
    }

    _getTrackCenter(dist) {
        const period = 12000;
        const d = dist % period;
        const max = this.maxOffset;

        if (d < 1000) return 0; // Center
        if (d < 2000) { // 0 to -max (Sine Ease)
            const p = (d - 1000) / 1000;
            return -max * Math.sin(p * Math.PI / 2);
        }
        if (d < 4500) return -max; // Hold Left
        if (d < 5500) { // -max to 0
            const p = (d - 4500) / 1000;
            return -max * Math.cos(p * Math.PI / 2);
        }
        if (d < 6500) return 0; // Center
        if (d < 7500) { // 0 to max
            const p = (d - 6500) / 1000;
            return max * Math.sin(p * Math.PI / 2);
        }
        if (d < 10000) return max; // Hold Right
        // 10000-12000 Return
        const p = (d - 10000) / 2000;
        return max * Math.cos(p * Math.PI / 2);
    }

    _getSegmentType(dist) {
        const period = 12000;
        const d = dist % period;
        if ((d >= 2000 && d < 4500) || (d >= 7500 && d < 10000)) return 'HOLD';
        return 'MOVE';
    }

    start() {
        this._resizeCanvas();
        this.isRunning = true;
        this._startPhase('TEST'); // Start directly in TEST for real-time stats
        this._loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.canvas.removeEventListener('click', this.clickHandler);
    }

    _startPhase(phase) {
        this.phase = phase;
        this.startTime = performance.now();
        this.trackY = 0;
        this.testDuration = 60000;

        this.player.tobTime = 0;
        this.jitterSamples = [];
        this.totalDeviation = 0;
        this.totalSamples = 0;
    }

    _loop() {
        if (!this.isRunning) return;
        this._update();
        this._render();
        this.animationId = requestAnimationFrame(() => this._loop());
    }

    _update() {
        if (this.phase === 'COMPLETE') return;

        const now = performance.now();
        const elapsed = now - this.startTime;

        if (this.phase === 'TEST' && elapsed > this.testDuration) {
            this._finalizeMetrics();
            this.phase = 'COMPLETE';
            if (this.onComplete) this.onComplete();
            return;
        }

        // Scroll
        this.trackY += this.scrollSpeed;

        const state = this.gamepadManager.getState();
        const stick = state.leftStick || { x: 0, y: 0 };

        // Steering
        const center = this.canvasWidth / 2;
        this.player.x = center + (stick.x * this.maxOffset);

        // Check Bounds
        const distAtPlayer = this.trackY + (this.canvasHeight - this.player.y);
        const trackOffset = this._getTrackCenter(distAtPlayer);
        const laneX = center + trackOffset;
        const distFromLane = Math.abs(this.player.x - laneX);

        // Dynamic Track Width
        const currentWidth = this._getCurrentTrackWidth(elapsed);

        if (distFromLane > currentWidth / 2) {
            this.player.offTrack = true;
            this.player.tobTime += 16.67;
        } else {
            this.player.offTrack = false;
        }

        // Real-time Stats Accumulation
        if (this.phase === 'TEST') {
            this.totalDeviation += distFromLane;
            this.totalSamples++;

            // Jitter Collection (Collect samples for calculation)
            const segType = this._getSegmentType(distAtPlayer);
            if (segType === 'HOLD') {
                this.jitterSamples.push(stick.x);
            }

            // Real-time DOM Update
            // To avoid performance hit, update every 10 frames or so if needed. 
            // But checking frame delta is cleaner. For now, simple per-frame update.

            const currentAvgDev = this.totalDeviation / (this.totalSamples || 1);
            const currentTobPct = (this.player.tobTime / elapsed) * 100;
            const currentAcc = Math.max(0, 100 - currentTobPct);
            const currentJitter = this._calculateJitter();

            this._updateDOMStats(currentAvgDev, currentAcc, currentJitter);
        }
    }

    _getCurrentTrackWidth(elapsed) {
        if (elapsed <= 0) return this.baseTrackWidth;
        const progress = Math.min(1, elapsed / this.testDuration);
        return this.baseTrackWidth - (progress * (this.baseTrackWidth - this.minTrackWidth));
    }

    _calculateJitter() {
        if (this.jitterSamples.length < 2) return 0;
        const n = this.jitterSamples.length;
        const mean = this.jitterSamples.reduce((a, b) => a + b, 0) / n;
        const variance = this.jitterSamples.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
        return Math.sqrt(variance);
    }

    _finalizeMetrics() {
        let jitter = this._calculateJitter();
        const avgDeviation = this.totalDeviation / (this.totalSamples || 1);
        const tobPct = (this.player.tobTime / this.testDuration) * 100;
        const accuracy = 100 - tobPct;

        if (this.sessionData.racerData) {
            this.sessionData.racerData.collisions = 0;
            this.sessionData.racerData.outOfTrackTime = this.player.tobTime;
            this.sessionData.racerData.trackAccuracy = accuracy;
            this.sessionData.racerData.jitter = jitter.toFixed(4);
            this.sessionData.racerData.avgDeviation = avgDeviation;
        }

        this._updateDOMStats(avgDeviation, accuracy, jitter);
    }

    _updateDOMStats(deviation, accuracy, jitter) {
        const errorEl = document.getElementById('racer-error');
        if (errorEl) errorEl.textContent = deviation.toFixed(1) + ' px';

        const accuracyEl = document.getElementById('racer-accuracy');
        if (accuracyEl) accuracyEl.textContent = accuracy.toFixed(1) + '%';

        const jitterEl = document.getElementById('racer-jitter');
        if (jitterEl) jitterEl.textContent = jitter.toFixed(4);
    }

    _render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        // Render Track
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#fff';
        const center = this.canvasWidth / 2;

        const now = performance.now();
        const elapsed = (this.phase === 'TEST') ? (now - this.startTime) : 0;
        const currentWidth = this._getCurrentTrackWidth(elapsed);

        // Left Line
        ctx.beginPath();
        for (let y = 0; y <= this.canvasHeight; y += 10) {
            const dist = this.trackY + (this.canvasHeight - y);
            const offset = this._getTrackCenter(dist);
            const x = center + offset - currentWidth / 2;
            if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Right Line
        ctx.beginPath();
        for (let y = 0; y <= this.canvasHeight; y += 10) {
            const dist = this.trackY + (this.canvasHeight - y);
            const offset = this._getTrackCenter(dist);
            const x = center + offset + currentWidth / 2;
            if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Center Line (Dashed)
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        for (let y = 0; y <= this.canvasHeight; y += 20) {
            const dist = this.trackY + (this.canvasHeight - y);
            const offset = this._getTrackCenter(dist);
            const x = center + offset;
            if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Player
        ctx.fillStyle = this.player.offTrack ? '#ff0055' : '#00ffaa';
        ctx.shadowBlur = 15;
        ctx.shadowColor = ctx.fillStyle;

        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // HUD
        this._renderHUD();
    }

    _renderHUD() {
        const ctx = this.ctx;
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px Inter';
        ctx.textAlign = 'left';

        const now = performance.now();
        const elapsed = (this.phase === 'TEST') ? (now - this.startTime) : 0;
        const remaining = Math.max(0, Math.ceil((this.testDuration - elapsed) / 1000));

        const minutes = Math.floor(remaining / 60);
        const seconds = (remaining % 60).toString().padStart(2, '0');
        const timeStr = `${minutes}:${seconds}`;

        ctx.fillText(`Time: ${remaining}s`, 20, 40);

        if (this.timerDom) this.timerDom.textContent = timeStr;
    }
}
