/**
 * Dashboard V2.0 - Professional HFE Analytics
 * Powered by Chart.js
 */

export class Dashboard {
    constructor(sessionData) {
        this.sessionData = sessionData;
        this.charts = {}; // Store Chart.js instances

        // Setup Chart.js Defaults
        if (window.Chart) {
            Chart.defaults.color = '#b0b0b0';
            Chart.defaults.borderColor = '#333';
            Chart.defaults.font.family = "'Inter', sans-serif";
        }
    }

    render() {
        // 1. Calculate Metrics
        this.sessionData.calculateTriggerMetrics();
        const data = this.sessionData.getAllData();
        console.log('[Dashboard V2] Render Data:', data);

        // 2. Render Components
        this._renderExperimentInfo();
        this._renderKPIGrid(data);
        this._renderCharts(data);
        this._generateRecommendations(data);
        this._renderComparisonTable(data);

        // 3. Init Interactive Features
        this.initSpecModal();
    }

    _renderExperimentInfo() {
        const container = document.getElementById('experiment-info-bar');
        if (!container) return;

        // Mock data if not available in sessionData yet, assuming Config is global or passed
        const handSize = localStorage.getItem('hfe_handSize') || 'Medium (P50)';
        const joystickHeight = localStorage.getItem('hfe_joystickHeight') || 'Standard (10mm)';
        const dpadSurface = localStorage.getItem('hfe_dpadSurface') || 'Dish';

        container.innerHTML = `
            <span>👤 受測者: <span class="highlight">Subject_001</span></span>
            <span>✋ 手型: <span class="highlight">${handSize}</span></span>
            <span>🎮 搖桿高度: <span class="highlight">${joystickHeight}</span></span>
            <span>🕹️ 十字鍵: <span class="highlight">${dpadSurface}</span></span>
            <span>📅 時間: <span class="highlight">${new Date().toLocaleTimeString()}</span></span>
        `;
    }

    _renderKPIGrid(data) {
        const setVal = (id, val, trend = null) => {
            const el = document.getElementById(id);
            if (!el) return;
            const valEl = el.querySelector('.kpi-value');
            if (valEl) valEl.textContent = val;
            // Trend logic can be added here
        };

        // Throughput
        const tp = data.joystick.throughput ? data.joystick.throughput.toFixed(2) : '--';
        setVal('kpi-throughput', tp);

        // Consistency (R2)
        const r2 = data.joystick.regression.rSquared ? data.joystick.regression.rSquared.toFixed(3) : '--';
        setVal('kpi-consistency', r2);

        // D-pad Accuracy
        const acc = data.dpad.accuracy ? data.dpad.accuracy.toFixed(1) + '%' : '--';
        setVal('kpi-accuracy', acc);

        // Fatigue Slope
        const fatigueStats = this.sessionData.calculateTriggerFatigueStats('L2');
        const slope = fatigueStats.slope ? fatigueStats.slope.toFixed(4) : '--';
        setVal('kpi-fatigue', slope);
    }

    _renderCharts(data) {
        this._renderFittsChart(data.joystick);
        this._renderSATChart(data.joystick);
        this._renderDriftCloud(data.dpad);
        this._renderRadarChart(data.dpad);
        this._renderFatigueChart();
    }

    // --- Chart Implementations ---

    _createChart(canvasId, config) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) {
            console.warn(`[Dashboard] Canvas not found: ${canvasId}`);
            return;
        }

        if (typeof Chart === 'undefined') {
            console.error('[Dashboard] Chart.js not loaded!');
            ctx.parentElement.innerHTML = '<div style="color:#ff4757;text-align:center;padding:20px;">Chart.js 未載入</div>';
            return;
        }

        // Destroy existing chart to prevent leak
        if (this.charts[canvasId]) {
            this.charts[canvasId].destroy();
        }

        try {
            this.charts[canvasId] = new Chart(ctx, config);
            console.log(`[Dashboard] Chart created: ${canvasId}`);
        } catch (e) {
            console.error(`[Dashboard] Chart error for ${canvasId}:`, e);
        }
    }

    _showNoData(canvasId, message) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        const container = canvas.parentElement;
        container.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                width: 100%;
                height: 100%;
                color: #666;
                font-size: 14px;
                text-align: center;
                background: rgba(17, 24, 32, 0.8);
            ">
                ${message}
            </div>
        `;
    }

    _renderFittsChart(joystickData) {
        const trials = joystickData.trials || [];
        const regression = joystickData.regression;

        // No Data Check
        if (trials.length === 0) {
            this._showNoData('chart-fitts', '等待搖桿測試數據中...');
            return;
        }

        // Scatter Points
        const points = trials.map(t => ({
            x: Math.log2(t.D / t.W + 1), // ID
            y: t.MT // Movement Time
        }));

        // Regression Line
        const maxID = Math.max(...points.map(p => p.x), 1) * 1.1;
        const lineData = [
            { x: 0, y: regression.a },
            { x: maxID, y: regression.a + regression.b * maxID }
        ];

        this._createChart('chart-fitts', {
            type: 'scatter',
            data: {
                datasets: [
                    {
                        label: 'Trials',
                        data: points,
                        backgroundColor: '#00d9ff',
                        borderColor: '#00d9ff',
                        pointRadius: 4
                    },
                    {
                        type: 'line',
                        label: 'Regression',
                        data: lineData,
                        borderColor: '#00ff9d',
                        borderWidth: 2,
                        pointRadius: 0,
                        borderDash: [5, 5]
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: 'Index of Difficulty (bits)' }, type: 'linear', position: 'bottom' },
                    y: { title: { display: true, text: 'Movement Time (ms)' } }
                },
                plugins: {
                    annotation: {
                        annotations: (regression.rSquared < 0.8) ? {
                            label1: {
                                type: 'label',
                                xValue: 1,
                                yValue: 100,
                                backgroundColor: 'rgba(255, 71, 87, 0.8)',
                                content: ['⚠️ 操作不穩定'],
                                color: '#fff'
                            }
                        } : {}
                    }
                }
            }
        });
    }

    _renderSATChart(joystickData) {
        // Prepare SAT Data (Group by ID)
        // Need to calculate aggregate error rate per ID bucket
        // For simplicity, reusing calculateJoystickSAT from sessionData which returns array
        const satData = this.sessionData.calculateJoystickSAT(); // [{ID, errorRate}, ...]

        // Sort by ID
        satData.sort((a, b) => a.ID - b.ID);

        this._createChart('chart-sat', {
            type: 'line',
            data: {
                labels: satData.map(d => d.ID.toFixed(1)),
                datasets: [{
                    label: 'Error Rate %',
                    data: satData.map(d => d.errorRate),
                    borderColor: '#ffaa00',
                    backgroundColor: 'rgba(255, 170, 0, 0.2)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { title: { display: true, text: 'Error Rate (%)' }, min: 0, max: 100 }
                },
                plugins: {
                    annotation: {
                        annotations: {
                            optimalZone: {
                                type: 'box',
                                xMin: 0,
                                xMax: satData.length / 2, // Approximating "Low ID" zone
                                yMin: 0,
                                yMax: 10,
                                backgroundColor: 'rgba(0, 255, 157, 0.1)',
                                borderColor: 'rgba(0, 255, 157, 0.3)',
                                label: { content: 'Sweet Spot', display: true, color: '#00ff9d' }
                            }
                        }
                    }
                }
            }
        });
    }

    _renderDriftCloud(dpadData) {
        const cloudData = this.sessionData.getDpadInputCloud(); // [{x,y,status,rt}]

        this._createChart('chart-drift', {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Inputs',
                    data: cloudData,
                    backgroundColor: (ctx) => ctx.raw && ctx.raw.status === 'error' ? '#ff4757' : '#00d9ff',
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1,
                scales: {
                    x: { min: -1.2, max: 1.2, grid: { color: '#444' } },
                    y: { min: -1.2, max: 1.2, grid: { color: '#444' } }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `RT: ${ctx.raw.rt}ms`
                        }
                    }
                }
            }
        });
    }

    _renderRadarChart(dpadData) {
        const stats = this.sessionData.calculateDpadDirectionalStats();

        this._createChart('chart-radar', {
            type: 'radar',
            data: {
                labels: stats.labels,
                datasets: [{
                    label: 'Reaction Time (ms)',
                    data: stats.rt,
                    borderColor: '#a855f7',
                    backgroundColor: 'rgba(168, 85, 247, 0.2)',
                    pointBackgroundColor: '#a855f7'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { color: '#444' },
                        grid: { color: '#333' },
                        pointLabels: { color: '#fff', font: { size: 12 } }
                    }
                }
            }
        });
    }

    _renderFatigueChart() {
        const l2Logs = this.sessionData.triggerTimingLogs.L2;
        const r2Logs = this.sessionData.triggerTimingLogs.R2;
        const stats = this.sessionData.calculateTriggerFatigueStats('L2');

        // Combined Data for visualization
        // To reduce clutter, maybe sample every Nth point if too many
        // For regression line: y = mx + c

        const maxTime = Math.max(
            l2Logs.length ? l2Logs[l2Logs.length - 1].time : 0,
            r2Logs.length ? r2Logs[r2Logs.length - 1].time : 0
        ) || 30;

        const regressionPoints = [
            { x: 0, y: stats.intercept },
            { x: maxTime, y: stats.intercept + stats.slope * maxTime }
        ];

        this._createChart('chart-fatigue-trend', {
            type: 'scatter',
            data: {
                datasets: [
                    {
                        type: 'line',
                        label: 'Fatigue Trend (L2)',
                        data: regressionPoints,
                        borderColor: '#ff4757',
                        borderWidth: 2,
                        borderDash: [5, 5],
                        pointRadius: 0,
                        order: 1
                    },
                    {
                        label: 'L2 Error',
                        data: l2Logs.map(l => ({ x: l.time, y: Math.abs(l.error) })),
                        backgroundColor: '#a855f7',
                        pointRadius: 2,
                        order: 2
                    },
                    {
                        label: 'R2 Error',
                        data: r2Logs.map(l => ({ x: l.time, y: Math.abs(l.error) })),
                        backgroundColor: '#00b4d8',
                        pointRadius: 2,
                        order: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { type: 'linear', title: { display: true, text: 'Time (s)' } },
                    y: { title: { display: true, text: 'Timing Error (ms)' }, min: 0 }
                },
                plugins: {
                    annotation: {
                        annotations: stats.criticalPoint ? {
                            line1: {
                                type: 'line',
                                xMin: stats.criticalPoint,
                                xMax: stats.criticalPoint,
                                borderColor: 'red',
                                borderWidth: 2,
                                label: {
                                    content: '💀 Critical Fatigue',
                                    display: true,
                                    position: 'start'
                                }
                            }
                        } : {}
                    }
                }
            }
        });
    }

    _generateRecommendations(data) {
        const container = document.getElementById('rec-list');
        if (!container) return;

        container.innerHTML = '';
        const recs = [];

        // 1. Joystick SAT Analysis
        const satData = this.sessionData.calculateJoystickSAT();
        if (satData.length > 0) {
            const highID = satData[satData.length - 1];
            if (highID.errorRate > 15) {
                recs.push({
                    title: '高難度下精準度不足',
                    desc: `在 ID=${highID.ID.toFixed(1)} 時錯誤率達 ${highID.errorRate.toFixed(1)}%。顯示末端微操控制力不足。`,
                    solution: '👉 建議更換 +4mm 搖桿帽以增加力臂，提升物理解析度。',
                    type: 'warning'
                });
            }
        }

        // 2. D-pad Drift
        const bias = this.sessionData.calculateDpadBiasVector();
        if (bias.magnitude > 0.1) {
            recs.push({
                title: '拇指握持中心偏移',
                desc: `檢測到 ${(bias.magnitude * 100).toFixed(0)}% 的操作重心偏移。可能是因為手掌支撐點不穩定。`,
                solution: '👉 建議嘗試更換圓盤式 D-pad 表面。',
                type: 'warning'
            });
        }

        // 3. Trigger Fatigue
        const fatigue = this.sessionData.calculateTriggerFatigueStats('L2');
        if (fatigue.slope > 0.05) {
            recs.push({
                title: '快速肌肉疲勞累積',
                desc: `L2 扳機操作誤差隨時間顯著增加 (Slope=${fatigue.slope.toFixed(3)})。`,
                solution: '👉 建議更換輕量化彈簧或調整按壓觸發行程。',
                type: 'alert'
            });
        }

        if (recs.length === 0) {
            recs.push({
                title: '設定優良',
                desc: '目前未檢測到顯著的人因操作問題。',
                solution: '✅ 目前配置適合您的手型與操作習慣。',
                type: 'success'
            });
        }

        recs.forEach(rec => {
            const div = document.createElement('div');
            div.className = 'rec-item';
            div.innerHTML = `
                <h4>${rec.title}</h4>
                <p>${rec.desc}</p>
                <div class="solution">${rec.solution}</div>
            `;
            container.appendChild(div);
        });
    }

    _renderComparisonTable(data) {
        const table = document.getElementById('comparison-table');
        if (!table) return;

        // Mock Comparison Data
        const rows = [
            { metric: 'Throughput', p5: '4.2', p50: '4.8', p95: '5.1', current: data.joystick.throughput ? data.joystick.throughput.toFixed(2) : '--' },
            { metric: 'D-pad Acc', p5: '92%', p50: '95%', p95: '98%', current: data.dpad.accuracy ? data.dpad.accuracy.toFixed(1) + '%' : '--' },
            { metric: 'Trigger Err', p5: '12ms', p50: '8ms', p95: '15ms', current: 'N/A' } // Simplified
        ];

        table.innerHTML = `
            <thead>
                <tr>
                    <th>指標</th>
                    <th>P5 (小手)</th>
                    <th>P50 (中手)</th>
                    <th>P95 (大手)</th>
                    <th>當前表現</th>
                </tr>
            </thead>
            <tbody>
                ${rows.map(row => `
                    <tr>
                        <td>${row.metric}</td>
                        <td>${row.p5}</td>
                        <td>${row.p50}</td>
                        <td>${row.p95}</td>
                        <td class="highlight-row">${row.current}</td>
                    </tr>
                `).join('')}
            </tbody>
        `;
    }

    // ==================== 規格書 Modal ====================

    initSpecModal() {
        const btnOpen = document.getElementById('btn-generate-spec');
        const btnClose = document.getElementById('btn-close-spec');
        const btnDownload = document.getElementById('btn-download-spec');
        const modal = document.getElementById('spec-modal');

        if (btnOpen) {
            btnOpen.addEventListener('click', () => this._showSpecModal());
        }

        if (btnClose) {
            btnClose.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        }

        if (btnDownload) {
            btnDownload.addEventListener('click', () => this._downloadSpecJSON());
        }

        // Close on outside click
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        }
    }

    _showSpecModal() {
        const modal = document.getElementById('spec-modal');
        if (!modal) return;

        // Generate scientific spec data
        const spec = this.sessionData.generateBiomechanicalSpec();
        console.log('[Dashboard] Generated Biomechanical Spec:', spec);

        // Render components
        this._renderSpecRadar(spec);
        this._renderSpecList(spec.items);
        this._renderSpecMatrix(spec.matrix);

        // Show modal
        modal.classList.remove('hidden');
    }

    _renderSpecRadar(spec) {
        // Calculate need scores based on items triggered
        const stickNeed = spec.items.find(i => i.category === 'STICK')?.triggered ? 80 : 20;
        const gripNeed = spec.items.find(i => i.category === 'GRIP')?.triggered ? 80 : 20;
        const triggerNeed = spec.items.find(i => i.category === 'TRIGGER')?.triggered ? 80 : 20;
        const dpadNeed = spec.items.find(i => i.category === 'DPAD')?.triggered ? 80 : 20;

        this._createChart('chart-spec-radar', {
            type: 'radar',
            data: {
                labels: ['搖桿精準', '握持支撐', '扳機耐力', 'D-pad 穩定'],
                datasets: [{
                    label: '輔助需求程度',
                    data: [stickNeed, gripNeed, triggerNeed, dpadNeed],
                    backgroundColor: 'rgba(168, 85, 247, 0.3)',
                    borderColor: '#a855f7',
                    borderWidth: 2,
                    pointBackgroundColor: '#a855f7'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        suggestedMin: 0,
                        suggestedMax: 100,
                        angleLines: { color: '#444' },
                        grid: { color: '#333' },
                        pointLabels: { color: '#fff', font: { size: 11 } },
                        ticks: { display: false }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    _renderSpecList(items) {
        const container = document.getElementById('spec-list');
        if (!container) return;

        container.innerHTML = '';

        if (items.length === 0) {
            container.innerHTML = '<div class="spec-item"><div class="spec-name">✅ 無需硬體調整</div></div>';
            return;
        }

        items.forEach(item => {
            const div = document.createElement('div');
            div.className = `spec-item ${item.triggered ? 'triggered' : ''}`;
            div.innerHTML = `
                <div class="spec-category">${item.category}</div>
                <div class="spec-name">${item.name}</div>
                <div class="spec-value">${item.value}</div>
                ${item.stlName ? `<div class="spec-stl">📦 ${item.stlName}</div>` : ''}
            `;
            container.appendChild(div);
        });
    }

    _renderSpecMatrix(matrix) {
        // Find or create matrix container
        let container = document.getElementById('spec-matrix');
        if (!container) {
            // Create container in modal body
            const modalBody = document.querySelector('.spec-modal-body');
            if (!modalBody) return;

            const section = document.createElement('div');
            section.className = 'spec-matrix-section';
            section.innerHTML = `
                <h3>📊 數據驅動客製化規格矩陣</h3>
                <div id="spec-matrix" class="spec-matrix"></div>
            `;
            modalBody.appendChild(section);
            container = document.getElementById('spec-matrix');
        }

        if (matrix.length === 0) {
            container.innerHTML = '<p style="color:#666;">無需調整項目</p>';
            return;
        }

        container.innerHTML = `
            <table class="matrix-table">
                <thead>
                    <tr>
                        <th>數據表現</th>
                        <th>生理病灶分析</th>
                        <th>改裝方案</th>
                        <th>科學依據</th>
                    </tr>
                </thead>
                <tbody>
                    ${matrix.map(row => `
                        <tr>
                            <td><span class="metric-badge">${row.metric}</span><br><strong>${row.value}</strong></td>
                            <td>${row.diagnosis}</td>
                            <td><code>${row.solution}</code></td>
                            <td class="basis">${row.scientific_basis}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    }

    _downloadSpecJSON() {
        const spec = this.sessionData.generateBiomechanicalSpec();
        const json = JSON.stringify(spec, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `HFE_Biomechanical_Spec_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
}
