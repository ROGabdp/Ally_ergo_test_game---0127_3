/**
 * SessionData - 測驗數據與配置管理模組
 */

export class SessionData {
    constructor() {
        // 硬體配置
        this.config = {
            subjectName: '',        // Subject name (受測者姓名)
            handSize: 'P50',        // P5, P50, P95
            stickHeight: '10mm',    // 6mm, 10mm, 12.5mm
            dpadSurface: 'convex',  // concave, convex, flat
            hasEMG: false           // EMG 設備連接狀態
        };

        // 測驗時間戳
        this.timestamp = null;

        // 測試時長配置 (2分鐘 = 120000ms)
        this.testDuration = 120000;

        // ==================== Excel 欄位映射表 (Bilingual) ====================
        this.HEADER_MAP = {
            // Basic Info (基本資訊)
            'subject_name': 'Subject Name (受測者姓名)',
            'subject_id': 'Subject ID (受測者編號)',
            'timestamp': 'Test Time (測試時間)',
            'hand_size': 'Hand Size (手型尺寸)',
            'stick_height': 'Stick Height (搖桿高度)',
            'dpad_surface': 'D-pad Surface (十字鍵表面)',

            // Joystick Metrics (搖桿科學指標)
            'joystick_throughput': 'Throughput bps (吞吐量)',
            'joystick_r2': 'Consistency R² (一致性)',
            'joystick_rmse': 'Stability RMSE ms (穩定性誤差)',
            'joystick_overshoot': 'Overshoot Count (過衝次數)',
            'joystick_trials': 'Joystick Trials (搖桿測試次數)',

            // D-pad Metrics (十字鍵指標)
            'dpad_accuracy': 'D-pad Accuracy % (正確率)',
            'dpad_trials': 'D-pad Trials (測試次數)',
            'dpad_bias_x': 'Bias Offset X (偏移X)',
            'dpad_bias_y': 'Bias Offset Y (偏移Y)',
            'dpad_bias_magnitude': 'Bias Magnitude % (偏移幅度)',

            // Trigger Metrics (扳機指標)
            'trigger_l2_rmse': 'L2 RMSE ms (L2誤差)',
            'trigger_l2_slope': 'L2 Fatigue Slope (L2疲勞斜率)',
            'trigger_r2_rmse': 'R2 RMSE ms (R2誤差)',
            'trigger_r2_slope': 'R2 Fatigue Slope (R2疲勞斜率)',

            // Recommendations (改裝建議)
            'rec_stick_ext': 'Rec. Stick Ext mm (建議搖桿增高)',
            'rec_grip_mod': 'Rec. Grip Mod mm (建議握把加厚)',
            'rec_dpad_offset_x': 'Rec. D-pad X mm (建議偏移X)',
            'rec_dpad_offset_y': 'Rec. D-pad Y mm (建議偏移Y)',
            'rec_trigger_stop': 'Rec. Trigger Stop mm (建議扳機限程)'
        };

        // ==================== 暖身測試數據 ====================

        // 搖桿測試數據 (暖身)
        this.joystickData = {
            trials: [],              // [{D, W, MT, overshoot, startTime, endTime}, ...]
            throughput: 0,
            regression: { a: 0, b: 0, rSquared: 0 },
            overshootCount: 0
        };

        // D-pad 測試數據 (暖身)
        this.dpadData = {
            trials: [],              // [{expected, actual, correct, reactionTime}, ...]
            accuracy: 0,
            mistouchMap: {
                'up': { 'up-right': 0, 'up-left': 0 },
                'down': { 'down-right': 0, 'down-left': 0 },
                'left': { 'up-left': 0, 'down-left': 0 },
                'right': { 'up-right': 0, 'down-right': 0 }
            },
            totalMistouch: 0
        };

        // 扳機測試數據 (暖身)
        this.triggerData = {
            L2: {
                samples: [],
                rmse: 0,
                fatigueSlope: 0
            },
            R2: {
                samples: [],
                rmse: 0,
                fatigueSlope: 0
            },
            duration: 120000  // 2分鐘
        };

        // ==================== 主要遊戲數據 ====================

        // The Sniper (精準射擊) - ISO 9241-9
        this.sniperData = {
            trials: [],              // [{targetAngle, MT, jitter, overshoot, rtPressTime}, ...]
            throughput: 0,
            avgJitter: 0,            // 平均手震
            maxJitter: 0,            // 最大手震
            jasaScore: 0,            // APB 肘短外展肌 JASA 指標
            coContractionPeak: 0,    // FDI 第一骨間肌 Co-contraction
            duration: 120000
        };

        // The Racer (軌跡追蹤) - Continuous Tracking
        this.racerData = {
            samples: [],             // [{time, errorDistance, jitter, inTrack}, ...]
            avgError: 0,             // 平均偏離
            maxError: 0,             // 最大偏離
            avgJitter: 0,            // 平均抖動
            mdfSlope: 0,             // 前臂伸肌 MDF 斜率
            microTremor: 0,          // 微震顏指標
            outOfTrackTime: 0,       // 跑出軌道時間
            trackAccuracy: 0,        // 軌道維持率
            duration: 120000
        };

        // The Fighter (極限搞招) - Scripted Input
        this.fighterData = {
            combos: [],              // [{name, success, time, inputHistory, diagonalDrops}, ...]
            totalSuccess: 0,
            totalFail: 0,
            totalAttempts: 0,
            avgTime: 0,              // 每招平均時間
            successRate: 0,
            diagonalDropRate: 0,     // Diagonal Drop 漏輸入率
            meanAmplitude: 0,        // FDI 平均振幅
            pressurePeak: 0,         // 拇指壓力峰值
            duration: 120000
        };

        // ==================== EMG 數據 (可選) ====================

        this.emgData = {
            enabled: false,
            apb: {                   // 拇短外展肌
                rms: [],
                mdf: [],
                jasa: 0
            },
            fdi: {                   // 第一骨間肌
                amplitude: [],
                coContraction: 0
            },
            extensors: {             // 前臂伸肌
                mdfSlope: 0
            },
            thumbTip: {              // 拇指指腹
                pressurePeak: 0
            }
        };

        // ==================== 全時軌跡追蹤 (125Hz) ====================

        this.rawTrajectories = {
            joystick: [],      // [{t, x, y, targetX, targetY}, ...]
            dpad: [],          // [{t, direction, expected, correct}, ...]
            trigger: {
                L2: [],        // [{t, value}, ...]
                R2: []
            },
            racer: [],         // [{t, steerX, throttle, errorDist}, ...]
            sniper: []         // [{t, aimX, aimY, fired}, ...]
        };

        // 軌跡採樣設定
        this.trajectorySampleRate = 125; // Hz
        this.lastSampleTime = 0;

        // ==================== 多受測者數據累積 ====================
        this.allParticipantsData = []; // 累積所有受測者的完整數據
        this.masterRecords = [];       // 主紀錄總表 (平整化數據，用於 Excel CSV)
    }

    // 設置硬體配置
    setConfig(key, value) {
        if (this.config.hasOwnProperty(key)) {
            this.config[key] = value;
        }
    }

    getConfig() {
        return { ...this.config };
    }

    // 開始新的測驗會話
    startSession() {
        this.timestamp = new Date().toISOString();
        this.resetData();
    }

    /**
     * 獲取所有當前數據 (用於 PDF 報告)
     */
    getAllData() {
        return {
            timestamp: this.timestamp || new Date().toISOString(),
            config: { ...this.config },
            joystick: { ...this.joystickData },
            dpad: { ...this.dpadData },
            trigger: {
                L2: { ...this.triggerData.L2 },
                R2: { ...this.triggerData.R2 },
                timingLogs: this.triggerTimingLogs
            },
            sniper: { ...this.sniperData },
            racer: { ...this.racerData },
            fighter: { ...this.fighterData },
            trajectories: this.rawTrajectories,
            biomechanicalSpec: this.generateBiomechanicalSpec()
        };
    }

    resetData() {
        // 暖身測試
        this.joystickData = {
            trials: [],
            throughput: 0,
            regression: { a: 0, b: 0, rSquared: 0 },
            overshootCount: 0
        };

        this.dpadData = {
            trials: [],
            accuracy: 0,
            mistouchMap: {
                'up': { 'up-right': 0, 'up-left': 0 },
                'down': { 'down-right': 0, 'down-left': 0 },
                'left': { 'up-left': 0, 'down-left': 0 },
                'right': { 'up-right': 0, 'down-right': 0 }
            },
            totalMistouch: 0
        };

        this.triggerData = {
            L2: { samples: [], rmse: 0, fatigueSlope: 0 },
            R2: { samples: [], rmse: 0, fatigueSlope: 0 },
            duration: 120000
        };

        this.triggerTimingLogs = {
            L2: [],
            R2: []
        };

        // 主要遊戲
        this.sniperData = {
            trials: [],
            throughput: 0,
            avgJitter: 0,
            maxJitter: 0,
            jasaScore: 0,
            coContractionPeak: 0,
            duration: 120000
        };

        this.racerData = {
            samples: [],
            avgError: 0,
            maxError: 0,
            avgJitter: 0,
            mdfSlope: 0,
            microTremor: 0,
            outOfTrackTime: 0,
            trackAccuracy: 0,
            duration: 120000
        };

        this.fighterData = {
            combos: [],
            totalSuccess: 0,
            totalFail: 0,
            totalAttempts: 0,
            avgTime: 0,
            successRate: 0,
            diagonalDropRate: 0,
            meanAmplitude: 0,
            pressurePeak: 0,
            duration: 120000
        };

        // EMG 數據
        this.emgData = {
            enabled: this.config.hasEMG,
            apb: { rms: [], mdf: [], jasa: 0 },
            fdi: { amplitude: [], coContraction: 0 },
            extensors: { mdfSlope: 0 },
            thumbTip: { pressurePeak: 0 }
        };

        // 軌跡數據重置
        this.rawTrajectories = {
            joystick: [],
            dpad: [],
            trigger: { L2: [], R2: [] },
            racer: [],
            sniper: []
        };
        this.lastSampleTime = 0;
    }

    // ==================== 搖桿測試 ====================

    addJoystickTrial(trial) {
        this.joystickData.trials.push(trial);
    }

    calculateJoystickMetrics() {
        const trials = this.joystickData.trials;
        if (trials.length === 0) return;

        // 計算 ID 與 MT
        const data = trials.map(t => ({
            ID: Math.log2(t.D / t.W + 1),
            MT: t.MT
        }));

        // 費茲法則回歸分析: MT = a + b * ID
        const regression = this._linearRegression(data);
        this.joystickData.regression = regression;

        // Throughput = 1 / b (bits/s)
        if (regression.b > 0) {
            this.joystickData.throughput = 1 / regression.b * 1000; // 轉換為 bits/s
        }

        // 過衝次數
        this.joystickData.overshootCount = trials.filter(t => t.overshoot).length;

        return this.joystickData;
    }

    _linearRegression(data) {
        const n = data.length;
        if (n < 2) return { a: 0, b: 0, rSquared: 0 };

        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;

        for (const d of data) {
            sumX += d.ID;
            sumY += d.MT;
            sumXY += d.ID * d.MT;
            sumX2 += d.ID * d.ID;
            sumY2 += d.MT * d.MT;
        }

        const b = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const a = (sumY - b * sumX) / n;

        // 計算 R²
        const yMean = sumY / n;
        let ssTotal = 0, ssResidual = 0;

        for (const d of data) {
            const yPred = a + b * d.ID;
            ssTotal += Math.pow(d.MT - yMean, 2);
            ssResidual += Math.pow(d.MT - yPred, 2);
        }

        const rSquared = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;

        return { a, b, rSquared };
    }

    // ==================== D-pad 測試 ====================

    addDpadTrial(trial) {
        this.dpadData.trials.push(trial);

        // 更新誤觸熱點圖
        if (!trial.correct && trial.expected && trial.actual) {
            // 判斷是否為正向 -> 斜向誤觸
            const cardinals = ['up', 'down', 'left', 'right'];
            const diagonals = ['up-right', 'up-left', 'down-right', 'down-left'];

            if (cardinals.includes(trial.expected) && diagonals.includes(trial.actual)) {
                if (this.dpadData.mistouchMap[trial.expected] &&
                    this.dpadData.mistouchMap[trial.expected][trial.actual] !== undefined) {
                    this.dpadData.mistouchMap[trial.expected][trial.actual]++;
                    this.dpadData.totalMistouch++;
                }
            }
        }
    }

    calculateDpadMetrics() {
        const trials = this.dpadData.trials;
        if (trials.length === 0) return;

        const correct = trials.filter(t => t.correct).length;
        this.dpadData.accuracy = (correct / trials.length) * 100;

        return this.dpadData;
    }

    // ==================== 扳機測試 ====================

    addTriggerSample(trigger, time, value) {
        if (trigger === 'L2' || trigger === 'R2') {
            this.triggerData[trigger].samples.push({ time, value });
            if (this.triggerData[trigger].samples.length % 100 === 0) {
                console.log(`[SessionData] ${trigger} sample count: ${this.triggerData[trigger].samples.length}`);
            }
        }
    }

    addTriggerTimingLog(trigger, error, time) {
        if (this.triggerTimingLogs[trigger]) {
            this.triggerTimingLogs[trigger].push({ time, error: Math.abs(error) }); // Store absolute error
        }
    }

    calculateTriggerMetrics() {
        for (const trigger of ['L2', 'R2']) {
            const samples = this.triggerData[trigger].samples;
            if (samples.length === 0) continue;

            // Filter only "pressed" samples (value > 0.3) for meaningful analysis
            const pressedSamples = samples.filter(s => s.value > 0.3);
            if (pressedSamples.length < 2) continue;

            // Calculate overall control variance (jitter when pressed)
            const values = pressedSamples.map(s => s.value);
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / values.length;
            this.triggerData[trigger].rmse = Math.sqrt(variance); // Using variance as "control error"

            // Calculate fatigue slope (compare first half vs second half variance)
            const midpoint = Math.floor(pressedSamples.length / 2);
            if (midpoint > 0) {
                const firstHalf = pressedSamples.slice(0, midpoint).map(s => s.value);
                const secondHalf = pressedSamples.slice(midpoint).map(s => s.value);

                const varFirst = this._calculateVariance(firstHalf);
                const varSecond = this._calculateVariance(secondHalf);

                console.log(`[SessionData] ${trigger} Variance: First=${varFirst.toFixed(6)}, Second=${varSecond.toFixed(6)}`);

                if (varFirst > 0) {
                    this.triggerData[trigger].fatigueSlope = (varSecond - varFirst) / varFirst;
                }
            }
        }
        console.log('[SessionData] Trigger Metrics Calculated:', JSON.stringify(this.triggerData));
        return this.triggerData;
    }

    _calculateVariance(values) {
        if (values.length === 0) return 0;
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        return values.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / values.length;
    }

    _calculateRMSE(samples, target) {
        if (samples.length === 0) return 0;
        let sum = 0;
        for (const s of samples) {
            sum += Math.pow(s.value - target, 2);
        }
        return Math.sqrt(sum / samples.length);
    }

    // ==================== CSV 匯出 ====================

    exportToCSV() {
        const lines = [];

        // 標題
        lines.push('# HFE 測試報告');
        lines.push(`# 時間戳: ${this.timestamp}`);
        lines.push('');

        // 硬體配置
        lines.push('## 硬體配置');
        lines.push('設定項目,數值');
        lines.push(`手型大小,${this.config.handSize}`);
        lines.push(`搖桿高度,${this.config.stickHeight}`);
        lines.push(`十字鍵表面,${this.config.dpadSurface}`);
        lines.push('');

        // 搖桿測試數據
        lines.push('## 搖桿精準度測試');
        lines.push('Trial,D (px),W (px),MT (ms),ID (bits),Overshoot');
        this.joystickData.trials.forEach((t, i) => {
            const ID = Math.log2(t.D / t.W + 1).toFixed(3);
            lines.push(`${i + 1},${t.D.toFixed(1)},${t.W.toFixed(1)},${t.MT.toFixed(1)},${ID},${t.overshoot ? 1 : 0}`);
        });
        lines.push('');
        lines.push(`Throughput (bits/s),${this.joystickData.throughput.toFixed(2)}`);
        lines.push(`回歸係數 a,${this.joystickData.regression.a.toFixed(4)}`);
        lines.push(`回歸係數 b,${this.joystickData.regression.b.toFixed(4)}`);
        lines.push(`R²,${this.joystickData.regression.rSquared.toFixed(4)}`);
        lines.push(`過衝次數,${this.joystickData.overshootCount}`);
        lines.push('');

        // D-pad 測試數據
        lines.push('## 十字鍵精確度測試');
        lines.push('Trial,Expected,Actual,Correct,ReactionTime (ms)');
        this.dpadData.trials.forEach((t, i) => {
            lines.push(`${i + 1},${t.expected},${t.actual || 'none'},${t.correct ? 1 : 0},${t.reactionTime.toFixed(1)}`);
        });
        lines.push('');
        lines.push(`正確率 (%),${this.dpadData.accuracy.toFixed(1)}`);
        lines.push(`誤觸總數,${this.dpadData.totalMistouch}`);
        lines.push('');

        // 誤觸熱點圖
        lines.push('## 誤觸熱點圖');
        lines.push('期望方向,誤觸方向,次數');
        for (const [expected, mistouches] of Object.entries(this.dpadData.mistouchMap)) {
            for (const [actual, count] of Object.entries(mistouches)) {
                lines.push(`${expected},${actual},${count}`);
            }
        }
        lines.push('');

        // 扳機測試數據
        lines.push('## 扳機控制測試');
        lines.push('Time (ms),L2 Value,R2 Value');
        const maxLen = Math.max(
            this.triggerData.L2.samples.length,
            this.triggerData.R2.samples.length
        );
        for (let i = 0; i < maxLen; i++) {
            const l2 = this.triggerData.L2.samples[i];
            const r2 = this.triggerData.R2.samples[i];
            const time = l2?.time || r2?.time || 0;
            lines.push(`${time.toFixed(1)},${l2?.value.toFixed(4) || ''},${r2?.value.toFixed(4) || ''}`);
        }
        lines.push('');
        lines.push(`L2 RMSE,${this.triggerData.L2.rmse.toFixed(4)}`);
        lines.push(`R2 RMSE,${this.triggerData.R2.rmse.toFixed(4)}`);
        lines.push(`L2 疲勞斜率,${this.triggerData.L2.fatigueSlope.toFixed(4)}`);
        lines.push(`R2 疲勞斜率,${this.triggerData.R2.fatigueSlope.toFixed(4)}`);

        return lines.join('\n');
    }

    downloadCSV() {
        const csv = this.exportToCSV();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `HFE_Report_${this.timestamp.replace(/[:.]/g, '-')}.csv`;
        link.click();

        URL.revokeObjectURL(url);
    }

    // 獲取完整數據
    getAllData() {
        return {
            config: this.config,
            timestamp: this.timestamp,
            // 暖身測試
            joystick: this.joystickData,
            dpad: this.dpadData,
            trigger: this.triggerData,
            triggerTiming: this.triggerTimingLogs, // Include timing logs
            // 主要遊戲
            sniper: this.sniperData,
            racer: this.racerData,
            fighter: this.fighterData,
            // EMG
            emg: this.emgData
        };
    }

    // ==================== Sniper 遊戲 ====================

    addSniperTrial(trial) {
        this.sniperData.trials.push(trial);
    }

    calculateSniperMetrics() {
        const trials = this.sniperData.trials;
        if (trials.length === 0) return;

        // 平均手震
        const jitters = trials.map(t => t.jitter);
        this.sniperData.avgJitter = jitters.reduce((a, b) => a + b, 0) / jitters.length;
        this.sniperData.maxJitter = Math.max(...jitters);

        // Throughput (簡化計算)
        const MTs = trials.map(t => t.MT);
        const avgMT = MTs.reduce((a, b) => a + b, 0) / MTs.length;
        this.sniperData.throughput = (Math.log2(2) / avgMT) * 1000;

        // JASA 模擬 (基於抖動與時間遍歷)
        this.sniperData.jasaScore = this._calculateJASA(trials);

        // Co-contraction 模擬
        this.sniperData.coContractionPeak = this._calculateCoContraction(trials);

        return this.sniperData;
    }

    _calculateJASA(trials) {
        // JASA = RMS上升 + MDF下降 的綜合指標
        // 模擬: 基於後期試驗的抖動增加
        if (trials.length < 4) return 0;

        const firstHalf = trials.slice(0, Math.floor(trials.length / 2));
        const secondHalf = trials.slice(Math.floor(trials.length / 2));

        const firstAvgJitter = firstHalf.reduce((a, t) => a + t.jitter, 0) / firstHalf.length;
        const secondAvgJitter = secondHalf.reduce((a, t) => a + t.jitter, 0) / secondHalf.length;

        return (secondAvgJitter - firstAvgJitter) / firstAvgJitter;
    }

    _calculateCoContraction(trials) {
        // Co-contraction: 爆發瞬間的振幅峰值
        return Math.max(...trials.map(t => t.jitter));
    }

    // ==================== Racer 遊戲 ====================

    addRacerSample(sample) {
        this.racerData.samples.push(sample);
    }

    calculateRacerMetrics() {
        const samples = this.racerData.samples;
        if (samples.length === 0) return;

        // 平均偏離
        const errors = samples.map(s => s.errorDistance);
        this.racerData.avgError = errors.reduce((a, b) => a + b, 0) / errors.length;
        this.racerData.maxError = Math.max(...errors);

        // 平均抖動
        const jitters = samples.map(s => s.jitter);
        this.racerData.avgJitter = jitters.reduce((a, b) => a + b, 0) / jitters.length;

        // 軌道維持率
        const inTrackCount = samples.filter(s => s.inTrack).length;
        this.racerData.trackAccuracy = (inTrackCount / samples.length) * 100;
        this.racerData.outOfTrackTime = (samples.length - inTrackCount) * (1000 / 60); // 假設60fps

        // MDF Slope 模擬
        this.racerData.mdfSlope = this._calculateMDFSlope(samples);

        // Micro-tremor 模擬
        this.racerData.microTremor = this._calculateMicroTremor(samples);

        return this.racerData;
    }

    _calculateMDFSlope(samples) {
        // MDF 斜率: 檢驗前臂疲勞
        if (samples.length < 10) return 0;

        const windowSize = Math.floor(samples.length / 4);
        const firstWindow = samples.slice(0, windowSize);
        const lastWindow = samples.slice(-windowSize);

        const firstAvgError = firstWindow.reduce((a, s) => a + s.errorDistance, 0) / windowSize;
        const lastAvgError = lastWindow.reduce((a, s) => a + s.errorDistance, 0) / windowSize;

        return (lastAvgError - firstAvgError) / firstAvgError;
    }

    _calculateMicroTremor(samples) {
        // Micro-tremor: EMG 變異數模擬
        const jitters = samples.map(s => s.jitter);
        const mean = jitters.reduce((a, b) => a + b, 0) / jitters.length;
        const variance = jitters.reduce((a, j) => a + Math.pow(j - mean, 2), 0) / jitters.length;
        return Math.sqrt(variance);
    }

    // ==================== Fighter 遊戲 ====================

    addFighterCombo(combo) {
        this.fighterData.combos.push(combo);
        this.fighterData.totalAttempts++;

        if (combo.success) {
            this.fighterData.totalSuccess++;
        } else {
            this.fighterData.totalFail++;
        }
    }

    calculateFighterMetrics() {
        const combos = this.fighterData.combos;
        if (combos.length === 0) return;

        // 成功率
        this.fighterData.successRate = (this.fighterData.totalSuccess / combos.length) * 100;

        // 平均時間
        const times = combos.map(c => c.time);
        this.fighterData.avgTime = times.reduce((a, b) => a + b, 0) / times.length;

        // Diagonal Drop 率
        const totalDrops = combos.reduce((a, c) => a + (c.diagonalDrops || 0), 0);
        this.fighterData.diagonalDropRate = (totalDrops / combos.length) * 100;

        // Mean Amplitude 模擬
        this.fighterData.meanAmplitude = this._calculateMeanAmplitude(combos);

        // Pressure Peak 模擬
        this.fighterData.pressurePeak = this._calculatePressurePeak(combos);

        return this.fighterData;
    }

    _calculateMeanAmplitude(combos) {
        // FDI 平均振幅: 基於操作速度
        if (combos.length === 0) return 0;
        const avgTime = combos.reduce((a, c) => a + c.time, 0) / combos.length;
        return 1000 / avgTime; // 每秒操作數
    }

    _calculatePressurePeak(combos) {
        // 拇指壓力峰值: 基於失敗率和速度
        const failRate = this.fighterData.totalFail / combos.length;
        const avgTime = combos.reduce((a, c) => a + c.time, 0) / combos.length;
        return failRate * (1000 / avgTime);
    }

    // ==================== EMG 數據輸入 ====================

    // ==================== HFE 進階分析 (科學計量) ====================

    /**
     * 計算扳機疲勞趨勢 (Timing Error)
     * 用於檢測長時間操作下的肌肉疲勞導致的控制抖動增加
     */
    calculateFatigueTrend(trigger) {
        if (!this.triggerTimingLogs[trigger]) return [];
        return this.triggerTimingLogs[trigger];
    }

    /**
     * 計算扳機疲勞回歸統計 (Trigger Fatigue Regression)
     * @param {string} trigger 'L2' or 'R2'
     * @returns {Object} { slope, intercept, rSquared, criticalPoint }
     */
    calculateTriggerFatigueStats(trigger) {
        const logs = this.triggerTimingLogs[trigger];
        if (!logs || logs.length < 5) return { slope: 0, intercept: 0, rSquared: 0, criticalPoint: null };

        // X: Time (sec), Y: Absolute Error (ms)
        const n = logs.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
        let sumY2 = 0;

        const data = logs.map(l => ({ x: l.time, y: Math.abs(l.error) }));

        for (const p of data) {
            sumX += p.x;
            sumY += p.y;
            sumXY += p.x * p.y;
            sumXX += p.x * p.x;
            sumY2 += p.y * p.y;
        }

        const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;

        // R Squared
        const ssTot = sumY2 - (sumY * sumY) / n;
        const ssRes = sumY2 - intercept * sumY - slope * sumXY; // Simplified
        const rSquared = 1 - (ssRes / ssTot);

        // Critical Point (e.g. where error consistently exceeds trend + 1 std dev)
        // For simplicity, we just mark where local slope exceeds threshold 0.05 drastically
        // Or essentially, where the error > 30ms consistently.
        let criticalPoint = null;
        for (let i = 0; i < logs.length; i++) {
            const predicted = intercept + slope * logs[i].time;
            if (Math.abs(logs[i].error) > predicted * 1.5 && Math.abs(logs[i].error) > 40) {
                criticalPoint = logs[i].time;
                break; // First point of failure
            }
        }

        return { slope, intercept, rSquared, criticalPoint };
    }

    /**
     * 計算十字鍵方向性統計 (D-pad Directional Stats)
     * @returns {Object} { labels: [], rt: [], accuracy: [] }
     */
    calculateDpadDirectionalStats() {
        const trials = this.dpadData.trials || [];
        const dirs = ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'];
        const stats = {};

        dirs.forEach(d => stats[d] = { total: 0, correct: 0, rtSum: 0 });

        trials.forEach(t => {
            if (stats[t.expected]) {
                stats[t.expected].total++;
                if (t.correct) stats[t.expected].correct++;
                stats[t.expected].rtSum += t.rt;
            }
        });

        const labels = [];
        const rt = [];
        const accuracy = [];

        dirs.forEach(d => {
            labels.push(d.toUpperCase());
            const s = stats[d];
            if (s.total > 0) {
                rt.push(s.rtSum / s.total);
                accuracy.push((s.correct / s.total) * 100);
            } else {
                rt.push(0);
                accuracy.push(0);
            }
        });

        return { labels, rt, accuracy };
    }

    /**
     * 生成十字鍵輸入雲數據 (D-pad Input Cloud)
     * 模擬每個輸入的落點 (Jittered)
     */
    getDpadInputCloud() {
        const trials = this.dpadData.trials || [];
        const points = [];

        const dirMap = {
            'up': { x: 0, y: -1 }, 'down': { x: 0, y: 1 },
            'left': { x: -1, y: 0 }, 'right': { x: 1, y: 0 },
            'up-right': { x: 0.7, y: -0.7 }, 'down-right': { x: 0.7, y: 0.7 },
            'down-left': { x: -0.7, y: 0.7 }, 'up-left': { x: -0.7, y: -0.7 }
        };

        trials.forEach(t => {
            // Visualize the ACTUAL input performed
            const targetVec = dirMap[t.expected] || { x: 0, y: 0 };
            // Use 'actual' for position, or 'expected' if we want to show drift?
            // "Input Drift" implies we show where the USER pressed relative to Target.
            // If user pressed 'up-right' when expected 'up', we plot at 'up-right'.

            const actualVec = dirMap[t.actual] || { x: 0, y: 0 };

            // Add jitter
            const jitterX = (Math.random() - 0.5) * 0.2;
            const jitterY = (Math.random() - 0.5) * 0.2;

            points.push({
                x: actualVec.x + jitterX,
                y: actualVec.y + jitterY,
                r: 5, // radius
                status: t.correct ? 'correct' : 'error',
                rt: t.rt
            });
        });
        return points;
    }

    /**
     * 計算十字鍵拇指軸心偏差向量 (Thumb Pivot Bias)
     * 用於分析握持姿勢是否導致特定方向的施力困難
     */
    calculateDpadBiasVector() {
        const map = this.dpadData.mistouchMap;
        let vector = { x: 0, y: 0 };
        let totalMistouches = 0;

        // 定義各方向的單位向量
        const vectors = {
            'up-right': { x: 0.7, y: -0.7 },
            'down-right': { x: 0.7, y: 0.7 },
            'down-left': { x: -0.7, y: 0.7 },
            'up-left': { x: -0.7, y: -0.7 }
        };

        // 累加誤觸向量
        for (const [expected, mistouches] of Object.entries(map)) {
            for (const [actual, count] of Object.entries(mistouches)) {
                if (vectors[actual]) {
                    vector.x += vectors[actual].x * count;
                    vector.y += vectors[actual].y * count;
                    totalMistouches += count;
                }
            }
        }

        // 正規化
        if (totalMistouches > 0) {
            vector.x /= totalMistouches;
            vector.y /= totalMistouches;
        }

        return { vector, magnitude: Math.hypot(vector.x, vector.y), total: totalMistouches };
    }

    /**
     * 計算搖桿速度-準確度權衡 (Speed-Accuracy Tradeoff)
     * 分析不同難度 (ID) 下的誤差分佈
     */
    calculateJoystickSAT() {
        const trials = this.joystickData.trials;
        if (trials.length === 0) return [];

        // 按 ID 分組
        const groups = {};
        trials.forEach(t => {
            const ID = Math.log2(t.D / t.W + 1).toFixed(1);
            if (!groups[ID]) groups[ID] = { total: 0, overshoot: 0, mtSum: 0, count: 0 };

            groups[ID].total++;
            groups[ID].count++;
            groups[ID].mtSum += t.MT;
            if (t.overshoot) groups[ID].overshoot++;
        });

        // 轉換為陣列
        return Object.entries(groups).map(([id, stats]) => ({
            ID: parseFloat(id),
            errorRate: (stats.overshoot / stats.total) * 100,
            avgMT: stats.mtSum / stats.count
        })).sort((a, b) => a.ID - b.ID);
    }

    // ==================== 硬體客製化規格生成 ====================

    /**
     * 計算搖桿 RMSE (均方根誤差)
     * 基於 overshoot 和 MT 變異性
     */
    calculateJoystickRMSE() {
        const trials = this.joystickData.trials;
        if (trials.length < 5) return 0;

        // Calculate target MT using regression: MT = a + b * ID
        const { a, b } = this.joystickData.regression;
        let sumSquaredError = 0;

        trials.forEach(t => {
            const ID = Math.log2(t.D / t.W + 1);
            const predictedMT = a + b * ID;
            const error = t.MT - predictedMT;
            sumSquaredError += error * error;
        });

        return Math.sqrt(sumSquaredError / trials.length);
    }

    /**
     * 生成硬體客製化規格書
     * @returns {Object} 包含所有 3D 列印參數的規格物件
     */
    generateHardwareSpec() {
        const spec = {
            timestamp: new Date().toISOString(),
            handModel: this.config.handSize,
            items: [],
            summary: {
                precision: 0,   // 精準度維度分數 (0-100)
                endurance: 0,   // 耐力維度分數 (0-100)
                stability: 0    // 穩定度維度分數 (0-100)
            }
        };

        // 1. 握把填充 (基於手型)
        const gripMap = { 'P5': '+2mm', 'P50': '+5mm', 'P95': '+8mm' };
        const gripThickness = gripMap[this.config.handSize] || '+5mm';
        spec.items.push({
            category: 'GRIP',
            name: '握把體積填充 (Grip Mod)',
            condition: `手型: ${this.config.handSize}`,
            value: gripThickness,
            stlName: `Grip_T${gripThickness.replace('+', '').replace('mm', '')}mm.stl`,
            triggered: true
        });

        // 2. 搖桿延長蓋 (基於 RMSE)
        const joystickRMSE = this.calculateJoystickRMSE();
        const stickTriggered = joystickRMSE > 40;
        spec.items.push({
            category: 'STICK',
            name: '搖桿力臂增長 (Stick Extender)',
            condition: `Joystick RMSE: ${joystickRMSE.toFixed(1)}ms ${stickTriggered ? '> 40' : '≤ 40'}`,
            value: stickTriggered ? '+4.0mm' : 'N/A',
            stlName: stickTriggered ? 'Stick_Ext_4mm.stl' : null,
            triggered: stickTriggered
        });
        spec.summary.precision = Math.max(0, 100 - joystickRMSE);

        // 3. 扳機行程限制 (基於疲勞斜率)
        const fatigueStats = this.calculateTriggerFatigueStats('L2');
        const triggerTriggered = fatigueStats.slope > 0.08;
        spec.items.push({
            category: 'TRIGGER',
            name: '扳機行程限制 (Trigger Stop)',
            condition: `Fatigue Slope: ${fatigueStats.slope.toFixed(4)} ${triggerTriggered ? '> 0.08' : '≤ 0.08'}`,
            value: triggerTriggered ? '2.5mm 物理墊片' : 'N/A',
            stlName: triggerTriggered ? 'Trigger_Stop_25.stl' : null,
            triggered: triggerTriggered
        });
        spec.summary.endurance = Math.max(0, 100 - fatigueStats.slope * 500);

        // 4. D-pad 中心偏移補償 (基於偏差向量)
        const bias = this.calculateDpadBiasVector();
        const dpadTriggered = bias.magnitude > 0.1;
        const offsetX = (bias.vector.x * 2).toFixed(1);
        const offsetY = (bias.vector.y * 2).toFixed(1);
        spec.items.push({
            category: 'DPAD',
            name: 'D-pad 中心位移補償 (Base Offset)',
            condition: `Bias Magnitude: ${(bias.magnitude * 100).toFixed(0)}% ${dpadTriggered ? '> 10%' : '≤ 10%'}`,
            value: dpadTriggered ? `X: ${offsetX}mm, Y: ${offsetY}mm` : 'N/A',
            stlName: dpadTriggered ? 'Dpad_Base_Offset.stl' : null,
            triggered: dpadTriggered
        });
        spec.summary.stability = Math.max(0, 100 - bias.magnitude * 200);

        // Clamp summary values
        spec.summary.precision = Math.min(100, Math.max(0, spec.summary.precision));
        spec.summary.endurance = Math.min(100, Math.max(0, spec.summary.endurance));
        spec.summary.stability = Math.min(100, Math.max(0, spec.summary.stability));

        return spec;
    }

    // ==================== 軌跡追蹤方法 ====================

    /**
     * 記錄搖桿軌跡點 (125Hz)
     */
    addJoystickTrajectoryPoint(x, y, targetX = null, targetY = null) {
        const now = performance.now();
        const interval = 1000 / this.trajectorySampleRate;

        if (now - this.lastSampleTime >= interval) {
            this.rawTrajectories.joystick.push({
                t: now,
                x, y,
                targetX, targetY
            });
            this.lastSampleTime = now;
        }
    }

    /**
     * 記錄扳機軌跡點
     */
    addTriggerTrajectoryPoint(trigger, value) {
        const now = performance.now();
        const interval = 1000 / this.trajectorySampleRate;

        if (now - this.lastSampleTime >= interval) {
            this.rawTrajectories.trigger[trigger].push({
                t: now,
                value
            });
            this.lastSampleTime = now;
        }
    }

    /**
     * 記錄賽車軌跡點
     */
    addRacerTrajectoryPoint(steerX, throttle, errorDist) {
        const now = performance.now();
        this.rawTrajectories.racer.push({
            t: now,
            steerX, throttle, errorDist
        });
    }

    /**
     * 記錄狙擊軌跡點
     */
    addSniperTrajectoryPoint(aimX, aimY, fired = false) {
        const now = performance.now();
        this.rawTrajectories.sniper.push({
            t: now,
            aimX, aimY, fired
        });
    }

    /**
     * 計算路徑效率 (Path Efficiency)
     * @returns {number} 0-1, 1 = 完美效率
     */
    calculatePathEfficiency(trajectoryType = 'joystick') {
        const trajectory = this.rawTrajectories[trajectoryType];
        if (trajectory.length < 2) return 1;

        // 計算實際路徑長度
        let actualLength = 0;
        for (let i = 1; i < trajectory.length; i++) {
            const dx = trajectory[i].x - trajectory[i - 1].x;
            const dy = trajectory[i].y - trajectory[i - 1].y;
            actualLength += Math.sqrt(dx * dx + dy * dy);
        }

        // 計算理想路徑長度 (起點到終點直線)
        const start = trajectory[0];
        const end = trajectory[trajectory.length - 1];
        const idealLength = Math.sqrt(
            Math.pow(end.x - start.x, 2) +
            Math.pow(end.y - start.y, 2)
        );

        if (actualLength === 0) return 1;
        return Math.min(1, idealLength / actualLength);
    }

    /**
     * 獲取最近 N 毫秒的軌跡點 (用於視覺化)
     */
    getRecentTrajectory(trajectoryType, durationMs = 1000) {
        const trajectory = this.rawTrajectories[trajectoryType];
        if (trajectory.length === 0) return [];

        const now = performance.now();
        const cutoff = now - durationMs;

        return trajectory.filter(p => p.t >= cutoff);
    }

    // ==================== 生物力學規格引擎 (Scientific Constraints) ====================

    /**
     * 生成科學化硬體規格書
     * 包含生理病灶分析與製造依據
     */
    generateBiomechanicalSpec() {
        const spec = {
            timestamp: new Date().toISOString(),
            handModel: this.config.handSize,
            items: [],
            matrix: [] // 數據-病灶-方案 矩陣
        };

        const joystickRMSE = this.calculateJoystickRMSE();
        const fatigueStats = this.calculateTriggerFatigueStats('L2');
        const bias = this.calculateDpadBiasVector();
        const rSquared = this.joystickData.regression.rSquared || 0;

        // 1. 搖桿力臂增高 (科學約束: 最大 +2.0mm)
        // 公式: H_add = Max(0, Min(2, (1 - R²) * 5)), 以 0.5mm 為階梯
        let stickExtension = Math.max(0, Math.min(2.0, (1 - rSquared) * 5));
        stickExtension = Math.round(stickExtension * 2) / 2; // 0.5mm 階梯

        // P5 小手特殊邏輯
        if (this.config.handSize === 'P5' && joystickRMSE > 40) {
            spec.matrix.push({
                metric: 'Joystick RMSE',
                value: `${joystickRMSE.toFixed(1)}ms`,
                diagnosis: '拇指較短，增加力臂會導致 CMC 關節過度伸展',
                solution: 'Stick_Cap_Textured.stl',
                scientific_basis: 'P5 手型優先增加摩擦力而非高度，避免關節負擔'
            });
            spec.items.push({
                category: 'STICK',
                name: '搖桿帽摩擦力提升',
                value: '紋理表面',
                stlName: 'Stick_Cap_Textured.stl',
                triggered: true
            });
        } else if (stickExtension > 0) {
            spec.matrix.push({
                metric: 'Joystick R²',
                value: rSquared.toFixed(3),
                diagnosis: '拇指控制力矩解析度不足',
                solution: `Stick_Ext_${stickExtension.toFixed(1)}mm.stl`,
                scientific_basis: '槓桿原理：增加力臂長度可提升角位移解析度'
            });
            spec.items.push({
                category: 'STICK',
                name: '搖桿力臂增長 (Stick Extender)',
                value: `+${stickExtension.toFixed(1)}mm`,
                stlName: `Stick_Ext_${stickExtension.toFixed(1)}mm.stl`,
                triggered: stickExtension > 0
            });
        }

        // 2. 握把體積填充 (基於疲勞斜率)
        // 若 Fatigue Slope > 0.05，代表需要增加支撐面積
        const slopeScore = Math.max(0, (fatigueStats.slope - 0.05) * 20);
        let gripThickness = Math.round(slopeScore * 2) / 2; // 0.5mm 階梯
        gripThickness = Math.min(3.0, gripThickness); // 上限 3mm

        if (gripThickness > 0) {
            spec.matrix.push({
                metric: 'Fatigue Slope',
                value: fatigueStats.slope.toFixed(4),
                diagnosis: '握持肌群靜態收縮負擔過大',
                solution: `Grip_T${gripThickness.toFixed(1)}mm.stl`,
                scientific_basis: '中性握姿理論：增加支撐面積減少肌肉等長收縮'
            });
            spec.items.push({
                category: 'GRIP',
                name: '握把體積填充 (Grip Mod)',
                value: `+${gripThickness.toFixed(1)}mm`,
                stlName: `Grip_T${gripThickness.toFixed(1)}mm.stl`,
                triggered: true
            });
        }

        // 3. 扳機行程限制 (肌肉疲勞閾值)
        if (fatigueStats.slope > 0.08) {
            spec.matrix.push({
                metric: 'Fatigue Slope',
                value: fatigueStats.slope.toFixed(4),
                diagnosis: '扳機行程過長導致屈指肌群快速疲勞',
                solution: 'Trigger_Stop_2.5mm.stl',
                scientific_basis: '縮短行程可減少肌肉收縮幅度，延緩疲勞累積'
            });
            spec.items.push({
                category: 'TRIGGER',
                name: '扳機行程限制 (Trigger Stop)',
                value: '2.5mm 物理墊片',
                stlName: 'Trigger_Stop_2.5mm.stl',
                triggered: true
            });
        }

        // 4. D-pad 軸心偏移補償
        if (bias.magnitude > 0.1) {
            // 以 0.5mm 為階梯，最大 ±1.5mm
            let offsetX = Math.round(bias.vector.x * 4) / 2; // 0.5mm 階梯
            let offsetY = Math.round(bias.vector.y * 4) / 2;
            offsetX = Math.max(-1.5, Math.min(1.5, offsetX));
            offsetY = Math.max(-1.5, Math.min(1.5, offsetY));

            spec.matrix.push({
                metric: 'Bias Vector',
                value: `(${bias.vector.x.toFixed(2)}, ${bias.vector.y.toFixed(2)})`,
                diagnosis: '拇指自然落點偏離 D-pad 中心',
                solution: `Dpad_Offset_X${offsetX >= 0 ? '+' : ''}${offsetX.toFixed(1)}_Y${offsetY >= 0 ? '+' : ''}${offsetY.toFixed(1)}.stl`,
                scientific_basis: '直接補償偏移量，對齊拇指自然落點與物理中心'
            });
            spec.items.push({
                category: 'DPAD',
                name: 'D-pad 中心位移補償',
                value: `X: ${offsetX >= 0 ? '+' : ''}${offsetX.toFixed(1)}mm, Y: ${offsetY >= 0 ? '+' : ''}${offsetY.toFixed(1)}mm`,
                stlName: `Dpad_Offset_X${offsetX >= 0 ? '+' : ''}${offsetX.toFixed(1)}_Y${offsetY >= 0 ? '+' : ''}${offsetY.toFixed(1)}.stl`,
                triggered: true
            });
        }

        return spec;
    }

    // ==================== 多受測者數據管理 ====================

    /**
     * 歸檔當前受測者的完整數據
     */
    archiveCurrentSession() {
        const sessionSnapshot = {
            id: `Subject_${Date.now()}_${this.config.handSize}`,
            timestamp: this.timestamp || new Date().toISOString(),
            config: { ...this.config },
            joystickData: JSON.parse(JSON.stringify(this.joystickData)),
            dpadData: JSON.parse(JSON.stringify(this.dpadData)),
            triggerData: JSON.parse(JSON.stringify(this.triggerData)),
            triggerTimingLogs: JSON.parse(JSON.stringify(this.triggerTimingLogs)),
            sniperData: JSON.parse(JSON.stringify(this.sniperData)),
            racerData: JSON.parse(JSON.stringify(this.racerData)),
            fighterData: JSON.parse(JSON.stringify(this.fighterData)),
            rawTrajectories: JSON.parse(JSON.stringify(this.rawTrajectories)),
            biomechanicalSpec: this.generateBiomechanicalSpec()
        };

        this.allParticipantsData.push(sessionSnapshot);
        console.log(`[SessionData] ✅ 已歸檔受測者 #${this.allParticipantsData.length}: ${sessionSnapshot.id}`);

        return sessionSnapshot;
    }

    /**
     * 獲取所有已歸檔的受測者數據
     */
    getAllParticipantsData() {
        return this.allParticipantsData;
    }

    /**
     * 下載單一受測者數據包 (JSON)
     */
    downloadSingleParticipant(participantData) {
        const json = JSON.stringify(participantData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `${participantData.id}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * 下載完整數據包 (所有受測者)
     */
    downloadDataPackage() {
        // 先歸檔當前數據（如果有）
        if (this.joystickData.trials.length > 0 ||
            this.dpadData.trials.length > 0 ||
            this.triggerTimingLogs.L2.length > 0) {
            this.archiveCurrentSession();
        }

        if (this.allParticipantsData.length === 0) {
            alert('目前沒有可下載的測試數據。');
            return;
        }

        const packageData = {
            exportDate: new Date().toISOString(),
            totalParticipants: this.allParticipantsData.length,
            participants: this.allParticipantsData
        };

        const json = JSON.stringify(packageData, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const date = new Date().toISOString().slice(0, 10);
        const a = document.createElement('a');
        a.href = url;
        a.download = `HFE_DataPackage_${date}_${this.allParticipantsData.length}participants.json`;
        a.click();
        URL.revokeObjectURL(url);

        console.log(`[SessionData] ✅ 已下載數據包，包含 ${this.allParticipantsData.length} 位受測者`);
    }

    /**
     * 嘗試使用 File System Access API 儲存至本地
     * 備選方案：自動觸發下載
     */
    async saveToLocalDrive() {
        // 先歸檔當前數據
        const currentSession = this.archiveCurrentSession();

        // 檢查是否支援 File System Access API
        if ('showDirectoryPicker' in window) {
            try {
                // 讓使用者選擇目錄
                const dirHandle = await window.showDirectoryPicker({
                    mode: 'readwrite'
                });

                // 建立日期子目錄
                const date = new Date().toISOString().slice(0, 10);
                let dateDir;
                try {
                    dateDir = await dirHandle.getDirectoryHandle(date, { create: true });
                } catch {
                    dateDir = dirHandle;
                }

                // 建立檔案
                const fileName = `${currentSession.id}.json`;
                const fileHandle = await dateDir.getFileHandle(fileName, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(JSON.stringify(currentSession, null, 2));
                await writable.close();

                console.log(`[SessionData] ✅ 已儲存至本地: ${date}/${fileName}`);
                alert(`數據已儲存: ${date}/${fileName}`);
                return true;
            } catch (error) {
                console.warn('[SessionData] File System Access API 失敗，使用備選方案:', error);
            }
        }

        // 備選方案：觸發下載
        this.downloadSingleParticipant(currentSession);
        return false;
    }

    // ==================== Excel 總表數據採集系統 ====================

    /**
     * 將當前受測者數據平整化為單一列格式
     * @returns {Object} 平整化的數據物件
     */
    generateFlattenedRecord() {
        const bias = this.calculateDpadBiasVector();
        const fatigueL2 = this.calculateTriggerFatigueStats('L2');
        const fatigueR2 = this.calculateTriggerFatigueStats('R2');
        const spec = this.generateBiomechanicalSpec();

        // 從 spec 中提取建議數值
        const stickRec = spec.items.find(i => i.category === 'STICK');
        const gripRec = spec.items.find(i => i.category === 'GRIP');
        const dpadRec = spec.items.find(i => i.category === 'DPAD');
        const triggerRec = spec.items.find(i => i.category === 'TRIGGER');

        return {
            // Basic Info (基本資訊)
            subject_name: this.config.subjectName || 'Anonymous',
            subject_id: `S${Date.now()}`,
            timestamp: this.timestamp || new Date().toISOString(),
            hand_size: this.config.handSize,
            stick_height: this.config.stickHeight,
            dpad_surface: this.config.dpadSurface,

            // 搖桿科學指標
            joystick_throughput: this.joystickData.throughput?.toFixed(2) || '0',
            joystick_r2: this.joystickData.regression?.rSquared?.toFixed(4) || '0',
            joystick_rmse: this.calculateJoystickRMSE()?.toFixed(2) || '0',
            joystick_overshoot: this.joystickData.overshootCount || 0,
            joystick_trials: this.joystickData.trials?.length || 0,

            // 十字鍵指標
            dpad_accuracy: (this.dpadData.accuracy * 100)?.toFixed(1) || '0',
            dpad_trials: this.dpadData.trials?.length || 0,
            dpad_bias_x: bias.vector.x?.toFixed(3) || '0',
            dpad_bias_y: bias.vector.y?.toFixed(3) || '0',
            dpad_bias_magnitude: (bias.magnitude * 100)?.toFixed(1) || '0',

            // 扳機指標
            trigger_l2_rmse: this.triggerData.L2.rmse?.toFixed(2) || '0',
            trigger_l2_slope: fatigueL2.slope?.toFixed(5) || '0',
            trigger_r2_rmse: this.triggerData.R2.rmse?.toFixed(2) || '0',
            trigger_r2_slope: fatigueR2.slope?.toFixed(5) || '0',

            // 改裝建議 (從 spec 提取數值)
            rec_stick_ext: stickRec?.triggered ? stickRec.value.replace(/[^\d.]/g, '') : '0',
            rec_grip_mod: gripRec?.triggered ? gripRec.value.replace(/[^\d.]/g, '') : '0',
            rec_dpad_offset_x: dpadRec?.triggered ? spec.matrix.find(m => m.metric === 'Bias Vector')?.solution.match(/X([+-]?\d+\.?\d*)/)?.[1] || '0' : '0',
            rec_dpad_offset_y: dpadRec?.triggered ? spec.matrix.find(m => m.metric === 'Bias Vector')?.solution.match(/Y([+-]?\d+\.?\d*)/)?.[1] || '0' : '0',
            rec_trigger_stop: triggerRec?.triggered ? '2.5' : '0'
        };
    }

    /**
     * 將當前受測者推入主紀錄總表
     */
    pushCurrentToMaster() {
        const flatRecord = this.generateFlattenedRecord();
        this.masterRecords.push(flatRecord);
        console.log(`[SessionData] ✅ 已推入主紀錄總表，目前共 ${this.masterRecords.length} 筆`);
        return flatRecord;
    }

    /**
     * 獲取主紀錄總表
     */
    getMasterRecords() {
        return this.masterRecords;
    }

    /**
     * 生成 Excel 友善的 CSV 內容
     * @returns {string} CSV 格式字串 (UTF-8 BOM for Excel)
     */
    generateMasterCSV() {
        if (this.masterRecords.length === 0) {
            return null;
        }

        // 獲取所有欄位 key
        const keys = Object.keys(this.HEADER_MAP);

        // 生成標題列 (使用中文標題)
        const headerRow = keys.map(key => this.HEADER_MAP[key]).join(',');

        // 生成數據列
        const dataRows = this.masterRecords.map(record => {
            return keys.map(key => {
                const value = record[key] ?? '';
                // 處理包含逗號的值
                if (String(value).includes(',') || String(value).includes('"')) {
                    return `"${String(value).replace(/"/g, '""')}"`;
                }
                return value;
            }).join(',');
        });

        // 組合 CSV (加入 UTF-8 BOM 讓 Excel 正確識別編碼)
        const BOM = '\uFEFF';
        return BOM + headerRow + '\n' + dataRows.join('\n');
    }

    /**
     * 下載主紀錄總表為 CSV
     */
    downloadMasterCSV() {
        // 先推入當前數據（如果有）
        if (this.joystickData.trials.length > 0 ||
            this.dpadData.trials.length > 0 ||
            this.triggerTimingLogs.L2.length > 0) {
            this.pushCurrentToMaster();
        }

        const csv = this.generateMasterCSV();
        if (!csv) {
            alert('目前沒有測試數據可供匯出。');
            return;
        }

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const date = new Date().toISOString().slice(0, 10);
        const a = document.createElement('a');
        a.href = url;
        a.download = `HFE_Master_Report_${date}.csv`;
        a.click();
        URL.revokeObjectURL(url);

        console.log(`[SessionData] ✅ 已下載 CSV，包含 ${this.masterRecords.length} 筆紀錄`);
    }

    /**
     * 儲存主紀錄總表至本地 (File System Access API)
     */
    async saveMasterCSVToLocal() {
        // 先推入當前數據
        if (this.joystickData.trials.length > 0 ||
            this.dpadData.trials.length > 0 ||
            this.triggerTimingLogs.L2.length > 0) {
            this.pushCurrentToMaster();
        }

        const csv = this.generateMasterCSV();
        if (!csv) {
            alert('目前沒有測試數據可供儲存。');
            return false;
        }

        const date = new Date().toISOString().slice(0, 10);
        const fileName = `HFE_Master_Report_${date}.csv`;

        // 檢查是否支援 File System Access API
        if ('showDirectoryPicker' in window) {
            try {
                // 讓使用者選擇目錄
                const dirHandle = await window.showDirectoryPicker({
                    mode: 'readwrite'
                });

                // 建立日期子目錄
                let dateDir;
                try {
                    dateDir = await dirHandle.getDirectoryHandle(date, { create: true });
                } catch {
                    dateDir = dirHandle;
                }

                // 建立檔案
                const fileHandle = await dateDir.getFileHandle(fileName, { create: true });
                const writable = await fileHandle.createWritable();
                await writable.write(csv);
                await writable.close();

                console.log(`[SessionData] ✅ 已儲存至本地: ${date}/${fileName}`);
                alert(`✅ 數據已儲存!\n\n路徑: ${date}/${fileName}\n紀錄數: ${this.masterRecords.length} 筆\n\n請使用 Excel 開啟 CSV 檔案。`);
                return true;
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log('[SessionData] 使用者取消選擇目錄');
                    return false;
                }
                console.warn('[SessionData] File System Access API 失敗，使用備選方案:', error);
            }
        }

        // 備選方案：觸發下載
        this.downloadMasterCSV();
        return false;
    }
}
