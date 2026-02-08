/**
 * TriggerTest 2.0 - Rhythm Test with Center Timing & Variable patterns
 * Vertical Scroll Layout (L2 Left, R2 Right)
 */

console.log('[[ triggerTest.js LOADED ]]'); // Immediate check

export class TriggerTest {
    constructor(waveformCanvas, gamepadManager, sessionData) {
        this.waveformCanvas = waveformCanvas;
        this.ctx = waveformCanvas.getContext('2d');
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // DOM Gauges
        this.gaugeL = document.getElementById('gauge-l2');
        this.gaugeR = document.getElementById('gauge-r2');
        this.valL = document.getElementById('l2-value');
        this.valR = document.getElementById('r2-value');

        this.isRunning = false;
        this.phase = 'INSTRUCTION';
        this.startTime = 0;

        this.judgeLineY = 0;
        this.speed = 0.2; // px per ms (Slower)

        this.beats = [];
        this.completedBeats = 0;
        this.prevL2 = false;
        this.prevR2 = false;

        this.score = { perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0 };
        this.hitEffects = [];

        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());

        this.startHandler = (e) => {
            if (this.phase === 'INSTRUCTION') this._startPhase('PRACTICE');
            else if (this.phase === 'PRACTICE_DONE') this._startPhase('TEST');
        };
        this.waveformCanvas.addEventListener('click', this.startHandler);
    }

    _resizeCanvas() {
        const rect = this.waveformCanvas.getBoundingClientRect();
        if (rect.width === 0) return;
        this.waveformCanvas.width = rect.width * window.devicePixelRatio;
        this.waveformCanvas.height = rect.height * window.devicePixelRatio;
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;

        // Target Line at Bottom
        this.judgeLineY = this.canvasHeight - 60; // Slightly lower

        // Lanes spread out
        this.laneL = this.canvasWidth * 0.3;
        this.laneR = this.canvasWidth * 0.7;
    }

    start() {
        this._resizeCanvas();
        this.isRunning = true;
        this._resetScore();
        // Direct Start
        this._startPhase('TEST');
        console.log('[TriggerTest] Started phase TEST');
        this._loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) cancelAnimationFrame(this.animationId);
        this.waveformCanvas.removeEventListener('click', this.startHandler);
    }

    _resetScore() {
        this.score = { perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0 };
    }

    _startPhase(phase) {
        this.phase = phase;
        this.startTime = performance.now();
        this.beats = [];
        this.hitEffects = [];
        this._resetScore();

        if (phase === 'PRACTICE') {
            this._generateTrack(20000, 'STEADY');
        } else if (phase === 'TEST') {
            this._generateTrack(120000, 'VARIABLE');
        }
    }

    _generateTrack(durationMs, type) {
        let currentTime = 2000; // Start delay

        const addBeat = (time, type) => {
            this.beats.push({ time: time, type: type, hit: false, result: null });
        };

        if (type === 'STEADY') {
            const interval = 60000 / 90;
            while (currentTime < durationMs) {
                addBeat(currentTime, 'L2');
                addBeat(currentTime + interval / 2, 'R2');
                currentTime += interval;
            }
        } else {
            let currentBpm = 90;
            while (currentTime < durationMs) {
                const interval = 60000 / currentBpm;

                // BPM Changes
                if (currentTime > 30000 && currentTime < 60000) currentBpm = 110;
                if (currentTime > 60000 && currentTime < 90000) currentBpm = 100;
                if (currentTime > 90000) currentBpm = 120;

                // Simple Alternating Pattern (No RANDOM BOTH)
                if (currentTime > 60000 && currentTime < 90000) {
                    // Fast section: L2 - R2 - L2 - R2
                    addBeat(currentTime, 'L2');
                    addBeat(currentTime + interval * 0.5, 'R2');
                } else {
                    // Normal: L2 ... R2 ...
                    addBeat(currentTime, 'L2');
                    addBeat(currentTime + interval / 2, 'R2');
                }
                currentTime += interval;
            }
        }
    }

    _loop() {
        if (!this.isRunning) return;
        const now = performance.now();
        const elapsed = now - this.startTime;
        this._update(elapsed);
        this._render(elapsed);
        this.animationId = requestAnimationFrame(() => this._loop());
    }

    _update(elapsed) {
        if (this.phase === 'COMPLETE') return;

        const state = this.gamepadManager.getState();
        if (this.phase === 'INSTRUCTION') return;

        const l2 = state.triggers.L2 > 0.5;
        const r2 = state.triggers.R2 > 0.5;
        const l2Hit = l2 && !this.prevL2;
        const r2Hit = r2 && !this.prevR2;

        this.prevL2 = l2;
        this.prevR2 = r2;

        // Log continuous trigger samples for HFE Fatigue Trend Analysis
        if (elapsed % 100 < 17) { // Log roughly every ~100ms to avoid console spam but verify flow
            console.log(`[TriggerTest] Logging sample: L2=${state.triggers.L2.toFixed(2)} R2=${state.triggers.R2.toFixed(2)} at ${elapsed.toFixed(0)}ms`);
        }
        this.sessionData.addTriggerSample('L2', elapsed, state.triggers.L2);
        this.sessionData.addTriggerSample('R2', elapsed, state.triggers.R2);

        // Update Gauges (Vertical Height)
        if (this.gaugeL) this.gaugeL.style.height = (state.triggers.L2 * 100) + '%';
        if (this.gaugeR) this.gaugeR.style.height = (state.triggers.R2 * 100) + '%';
        if (this.valL) this.valL.textContent = Math.round(state.triggers.L2 * 100) + '%';
        if (this.valR) this.valR.textContent = Math.round(state.triggers.R2 * 100) + '%';

        const windowPerfect = 50;
        const windowGood = 150;

        this.beats.forEach(beat => {
            if (beat.hit || beat.result === 'miss') return;
            const diff = beat.time - elapsed;

            let hitType = null;
            if (beat.type === 'L2' && l2Hit) hitType = 'L2';
            else if (beat.type === 'R2' && r2Hit) hitType = 'R2';
            // Removed 'BOTH' check entirely

            if (hitType) {
                if (Math.abs(diff) <= windowGood) {
                    beat.hit = true;
                    const quality = Math.abs(diff) <= windowPerfect ? 'perfect' : 'good';
                    this.score[quality]++;
                    this.score.combo++;
                    if (this.score.combo > this.score.maxCombo) this.score.maxCombo = this.score.combo;

                    this.hitEffects.push({
                        x: beat.type === 'L2' ? this.laneL : this.laneR,
                        y: this.judgeLineY,
                        text: quality.toUpperCase(),
                        alpha: 1.0,
                        color: quality === 'perfect' ? '#00ff9d' : '#ffaa00'
                    });

                    // Log Timing Error for Fatigue Analysis
                    this.sessionData.addTriggerTimingLog(beat.type, diff, elapsed);
                    console.log(`[TriggerTest] Hit ${beat.type}: Error=${diff.toFixed(1)}ms`);
                }
            }

            // Miss
            if (diff < -windowGood && !beat.hit) { // Ensure it's not already hit
                beat.result = 'miss';
                this.score.miss++;
                this.score.combo = 0;
                this.hitEffects.push({
                    x: beat.type === 'L2' ? this.laneL : this.laneR,
                    y: this.judgeLineY + 50,
                    text: 'MISS',
                    alpha: 1.0,
                    color: '#ff4757'
                });
            }
        });

        if (this.beats.length > 0 && elapsed > this.beats[this.beats.length - 1].time + 2000) {
            if (this.phase === 'PRACTICE') this.phase = 'PRACTICE_DONE';
            else if (this.phase === 'TEST') {
                this.phase = 'COMPLETE';
                if (this.onComplete) this.onComplete();
            }
        }
    }

    _render(elapsed) {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        // Draw Lanes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(this.laneL - 50, 0, 100, this.canvasHeight);
        ctx.fillRect(this.laneR - 50, 0, 100, this.canvasHeight);

        // Draw Judge Line
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, this.judgeLineY);
        ctx.lineTo(this.canvasWidth, this.judgeLineY);
        ctx.stroke();

        // Draw Key Prompts (Visual Anchor)
        ctx.fillStyle = '#ff0033';
        ctx.font = 'bold 20px Inter';
        ctx.textAlign = 'center';
        ctx.fillText("L2", this.laneL, this.judgeLineY + 40);
        ctx.fillStyle = '#00d9ff';
        ctx.fillText("R2", this.laneR, this.judgeLineY + 40);

        if (this.phase === 'COMPLETE') {
            this._drawOverlay("TEST COMPLETE", `Max Combo: ${this.score.maxCombo}`, "Done");
            return;
        }

        const visibleRange = 2000;

        this.beats.forEach(beat => {
            if (beat.hit || beat.result === 'miss') return;

            const diff = beat.time - elapsed;
            if (diff < -200 || diff > visibleRange) return;

            // Vertical scrolling: Target (Bottom) - distance
            const y = this.judgeLineY - (diff * this.speed);

            // X based on type (L2 or R2 only)
            let x = 0;
            if (beat.type === 'L2') x = this.laneL;
            else if (beat.type === 'R2') x = this.laneR;
            // No 'BOTH' type anymore

            ctx.beginPath();
            ctx.arc(x, y, 20, 0, Math.PI * 2);
            ctx.fillStyle = beat.type === 'L2' ? '#ff0033' : '#00d9ff';
            // No purple color for BOTH
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.stroke();
        });

        // Effects
        this.hitEffects.forEach((fx, i) => {
            ctx.globalAlpha = fx.alpha;
            ctx.fillStyle = fx.color;
            ctx.font = 'bold 24px Inter';
            ctx.textAlign = 'center';
            ctx.fillText(fx.text, fx.x, fx.y - 10);
            fx.alpha -= 0.05;
            if (fx.alpha <= 0) this.hitEffects.splice(i, 1);
        });
        ctx.globalAlpha = 1;

        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = '16px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`Combo: ${this.score.combo}`, 20, 30);
    }

    _drawOverlay(title, sub, action) {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = 'bold 32px Inter';
        ctx.fillText(title, this.canvasWidth / 2, this.canvasHeight / 2 - 20);
        ctx.font = '20px Inter';
        ctx.fillText(sub, this.canvasWidth / 2, this.canvasHeight / 2 + 20);
    }
}
