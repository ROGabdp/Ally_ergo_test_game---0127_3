/**
 * JoystickTest 2.0 - Dual Stick Fitts' Law Test
 * Features:
 * - Dual Stick Simultaneous Testing (Left & Right)
 * - 2 Rounds: Ballistic (Large/Far) & Precision (Small/Near)
 * - Advanced Metrics: Throughput, Overshoot, Efficiency
 */

export class JoystickTest {
    constructor(canvas, gamepadManager, sessionData) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.gamepadManager = gamepadManager;
        this.sessionData = sessionData;

        // Visuals
        this.colors = {
            left: { primary: '#ff0033', bg: 'rgba(255, 0, 51, 0.3)', cursor: '#ff0033' },
            right: { primary: '#00d9ff', bg: 'rgba(0, 217, 255, 0.3)', cursor: '#00d9ff' }
        };

        // State
        this.isRunning = false;
        this.phase = 'INSTRUCTION'; // INSTRUCTION, ROUND_1, ROUND_2, COMPLETE
        this.startTime = 0;

        // Configuration
        this.rounds = {
            1: { name: "Round 1: Ballistic", distance: 300, width: 60, trials: 10 }, // Scaled down for screen (800/120 ratio kept approx)
            2: { name: "Round 2: Precision", distance: 150, width: 20, trials: 10 }  // Scaled down (400/40 ratio kept approx)
        };
        // Note: Real pixels depend on canvas size, will scale 'distance' relative to screen height in _initRound

        this.leftSide = this._createSideState('left');
        this.rightSide = this._createSideState('right');

        // Stats UI
        this.ui = {
            overlay: document.getElementById('joystick-overlay'),
            startBtn: document.getElementById('btn-start-joystick-test'),
            l_tp: document.getElementById('joystick-l-tp'),
            l_overshoot: document.getElementById('joystick-l-overshoot'),
            r_tp: document.getElementById('joystick-r-tp'),
            r_overshoot: document.getElementById('joystick-r-overshoot'),
            eff: document.getElementById('joystick-efficiency')
        };

        // Bind Start Button
        if (this.ui.startBtn) {
            this.ui.startBtn.addEventListener('click', () => {
                if (this.phase === 'INSTRUCTION') {
                    this._startRound(1);
                }
            });
        }

        this._resizeCanvas();
        window.addEventListener('resize', () => this._resizeCanvas());

        // Initial Draw
        this._render();
    }

    _createSideState(side) {
        return {
            side: side,
            cursor: { x: 0, y: 0 },
            target: null, // {x, y, r}
            startPos: { x: 0, y: 0 }, // For path efficiency
            pathParams: { length: 0, maxDist: 0 },
            currentTrial: 0,
            trials: [], // { id, mt, dist, overshoot, efficiency }
            state: 'idle', // idle, moving, dwell
            dwellTime: 0
        };
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;

        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;

        // Center cursors if idle
        if (!this.isRunning) {
            this.leftSide.cursor = { x: this.canvasWidth * 0.25, y: this.canvasHeight / 2 };
            this.rightSide.cursor = { x: this.canvasWidth * 0.75, y: this.canvasHeight / 2 };
        }
    }

    start() {
        this._resizeCanvas();
        this.isRunning = true;
        // Skip Instruction, go straight to Round 1
        this._startRound(1);

        // Ensure overlay is hidden
        if (this.ui.overlay) {
            this.ui.overlay.classList.add('hidden');
        }

        this._loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) cancelAnimationFrame(this.animationId);
    }

    _startRound(roundId) {
        this.phase = `ROUND_${roundId}`;
        this.currentRoundConfig = this.rounds[roundId];

        // Hide overlay
        if (this.ui.overlay) this.ui.overlay.classList.add('hidden');

        // Reset states
        this._resetSide(this.leftSide);
        this._resetSide(this.rightSide);

        this._generateTarget(this.leftSide);
        this._generateTarget(this.rightSide);
    }

    _resetSide(sideState) {
        const centerX = sideState.side === 'left' ? this.canvasWidth * 0.25 : this.canvasWidth * 0.75;
        sideState.cursor = { x: centerX, y: this.canvasHeight / 2 };
        sideState.currentTrial = 0;
        sideState.trials = [];
    }

    _generateTarget(sideState) {
        const centerX = sideState.side === 'left' ? this.canvasWidth * 0.25 : this.canvasWidth * 0.75;
        const centerY = this.canvasHeight / 2;

        // Config: Scaling distance to be proportional to screen size but consistent
        // Use configured distance/width
        let dist = this.currentRoundConfig.distance;
        const width = this.currentRoundConfig.width;

        // Clamp distance to fit screen (accounting for split screen centers)
        // Center is at 25% width. Edge is at 0. Max radius ~ 25% width.
        // Height is full. Max radius ~ 50% height.
        const maxRadX = this.canvasWidth * 0.20; // Leave 5% margin
        const maxRadY = this.canvasHeight * 0.40; // Leave 10% margin
        const maxRad = Math.min(maxRadX, maxRadY);

        if (dist > maxRad) dist = maxRad;

        const radius = width / 2;

        // Random Angle
        const angle = Math.random() * Math.PI * 2;

        // Target Position
        const tx = centerX + Math.cos(angle) * dist;
        const ty = centerY + Math.sin(angle) * dist;

        sideState.target = { x: tx, y: ty, r: radius, startTime: performance.now() };
        sideState.startPos = { ...sideState.cursor };
        sideState.pathParams = { length: 0, maxDist: 0 };
        sideState.state = 'moving';
    }

    _loop() {
        if (!this.isRunning) return;

        // Safety dimension check - force resize if invalid
        if (!this.canvasWidth) this._resizeCanvas();

        this._update();
        this._render();
        this._updateStats();

        this.animationId = requestAnimationFrame(() => this._loop());
    }

    _update() {
        if (this.phase === 'COMPLETE') return;
        // Allow movement in INSTRUCTION for practice

        const state = this.gamepadManager.getState();
        const dt = 16.67; // approx ms

        // INSTRUCTION PHASE: Allow Start via Button 0 (A)
        if (this.phase === 'INSTRUCTION') {
            if (state.buttons[0] && !this.lastButtonState) {
                this._startRound(1);
            }
            this.lastButtonState = state.buttons[0];

            // Allow practice movement
            this._updateSide(this.leftSide, state.leftStick, dt);
            this._updateSide(this.rightSide, state.rightStick, dt);
            return;
        }

        // Update Left
        this._updateSide(this.leftSide, state.leftStick, dt);

        // Update Right
        this._updateSide(this.rightSide, state.rightStick, dt);

        // Check Round Completion
        const maxTrials = this.currentRoundConfig.trials;
        if (this.leftSide.currentTrial >= maxTrials && this.rightSide.currentTrial >= maxTrials) {
            if (this.phase === 'ROUND_1') {
                // Flash overlay for Round 2
                this._startRound(2); // Auto start for now or pause? Auto for flow.
            } else if (this.phase === 'ROUND_2') {
                this._completeTest();
            }
        }
    }

    _updateSide(sideState, stickInput, dt) {
        if (sideState.currentTrial >= this.currentRoundConfig.trials) return;

        // Move Cursor
        const speed = 15; // px per frame
        // Apply sensitivity curve if needed (using raw input for now, relying on gamepadManager for deadzone)
        const dx = stickInput.x * speed;
        const dy = stickInput.y * speed; // Non-inverted Y (Up is Up)

        sideState.cursor.x += dx;
        sideState.cursor.y += dy;

        // Clamp to screen
        sideState.cursor.x = Math.max(0, Math.min(this.canvasWidth, sideState.cursor.x));
        sideState.cursor.y = Math.max(0, Math.min(this.canvasHeight, sideState.cursor.y));

        // Calculate Path Metrics
        if (sideState.state === 'moving') {
            const moveDist = Math.sqrt(dx * dx + dy * dy);
            sideState.pathParams.length += moveDist;

            const distFromStart = Math.hypot(sideState.cursor.x - sideState.startPos.x, sideState.cursor.y - sideState.startPos.y);
            if (distFromStart > sideState.pathParams.maxDist) {
                sideState.pathParams.maxDist = distFromStart;
            }

            // Check Target Logic
            const distToTarget = Math.hypot(sideState.cursor.x - sideState.target.x, sideState.cursor.y - sideState.target.y);

            // Dwell Detection (Stop inside target)
            if (distToTarget < sideState.target.r) {
                // Inside target
                const speed = Math.hypot(stickInput.x, stickInput.y);
                if (speed < 0.1) { // Almost stopped
                    sideState.dwellTime += dt;
                    if (sideState.dwellTime > 200) { // 200ms dwell
                        this._completeTrial(sideState);
                    }
                } else {
                    sideState.dwellTime = 0;
                }
            } else {
                sideState.dwellTime = 0;
            }
        }
    }

    _completeTrial(sideState) {
        const now = performance.now();
        const mt = (now - sideState.target.startTime) / 1000; // seconds

        // Fitts ID
        const dist = Math.hypot(sideState.target.x - sideState.startPos.x, sideState.target.y - sideState.startPos.y);
        const width = sideState.target.r * 2;
        const id = Math.log2(dist / width + 1);

        // Overshoot ?
        // If maxDist > dist + width/2
        const overshootPx = Math.max(0, sideState.pathParams.maxDist - (dist + width / 2));
        const isOvershoot = overshootPx > 10; // Tolerance

        // Efficiency
        const efficiency = sideState.pathParams.length / dist;

        sideState.trials.push({
            id: id,
            mt: mt,
            tp: id / mt, // bits/s
            overshoot: isOvershoot,
            efficiency: efficiency
        });

        // Log to Global Session Data
        try {
            this.sessionData.addJoystickTrial({
                D: dist,
                W: width,
                MT: mt * 1000, // sessionData expects ms
                overshoot: isOvershoot,
                side: sideState.side,
                round: this.phase,
                efficiency: efficiency
            });
        } catch (e) { console.error("Session log error", e); }

        sideState.currentTrial++;
        sideState.state = 'idle';

        if (sideState.currentTrial < this.currentRoundConfig.trials) {
            this._generateTarget(sideState);
        }
    }

    _completeTest() {
        this.phase = 'COMPLETE';
        this.stop();
        if (this.onComplete) this.onComplete();
        // Show Overlay
        if (this.ui.overlay) {
            this.ui.overlay.classList.remove('hidden');
            this.ui.overlay.querySelector('h3').textContent = "Test Complete";
            this.ui.overlay.querySelector('p:first-of-type').textContent = "Great Job!";
            this.ui.startBtn.textContent = "Close";
            this.ui.startBtn.onclick = () => { this.ui.overlay.classList.add('hidden'); };
        }
    }

    _updateStats() {
        const calcStats = (trials) => {
            if (trials.length === 0) return { tp: 0, overshoot: 0, eff: 0 };
            const avgTp = trials.reduce((sum, t) => sum + t.tp, 0) / trials.length;
            const overshootRate = (trials.filter(t => t.overshoot).length / trials.length) * 100;
            const avgEff = trials.reduce((sum, t) => sum + t.efficiency, 0) / trials.length;
            return { tp: avgTp, overshoot: overshootRate, eff: avgEff };
        };

        const lStats = calcStats(this.leftSide.trials);
        const rStats = calcStats(this.rightSide.trials);

        if (this.ui.l_tp) this.ui.l_tp.textContent = `${lStats.tp.toFixed(1)} bps`;
        if (this.ui.l_overshoot) this.ui.l_overshoot.textContent = `${lStats.overshoot.toFixed(0)}%`;
        if (this.ui.r_tp) this.ui.r_tp.textContent = `${rStats.tp.toFixed(1)} bps`;
        if (this.ui.r_overshoot) this.ui.r_overshoot.textContent = `${rStats.overshoot.toFixed(0)}%`;

        const totalEff = (lStats.eff + rStats.eff) / 2 || 0;
        if (this.ui.eff) this.ui.eff.textContent = totalEff.toFixed(2);
    }

    _render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        // Background Split
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        ctx.strokeStyle = '#333';
        ctx.beginPath();
        ctx.moveTo(this.canvasWidth / 2, 0);
        ctx.lineTo(this.canvasWidth / 2, this.canvasHeight);
        ctx.stroke();

        this._renderSide(this.leftSide, this.colors.left);
        this._renderSide(this.rightSide, this.colors.right);
    }

    _renderSide(sideState, colors) {
        const ctx = this.ctx;

        // Draw Target
        if (sideState.target && sideState.currentTrial < this.currentRoundConfig.trials) {
            ctx.beginPath();
            ctx.arc(sideState.target.x, sideState.target.y, sideState.target.r, 0, Math.PI * 2);
            ctx.fillStyle = colors.bg;
            ctx.fill();
            ctx.strokeStyle = colors.primary;
            ctx.lineWidth = 2;
            ctx.stroke();

            // Dwell Indicator
            if (sideState.dwellTime > 0) {
                ctx.beginPath();
                ctx.arc(sideState.target.x, sideState.target.y, sideState.target.r * (sideState.dwellTime / 200), 0, Math.PI * 2);
                ctx.fillStyle = colors.primary;
                ctx.fill();
            }
        }

        // Draw Cursor
        ctx.beginPath();
        ctx.arc(sideState.cursor.x, sideState.cursor.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = colors.cursor;
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = colors.cursor;
        ctx.stroke();
        ctx.shadowBlur = 0;
    }
}
