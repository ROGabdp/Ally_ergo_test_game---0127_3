/**
 * SensitivityCurve - 搖桿靈敏度曲線調整模組
 * 支援多種響應曲線類型與即時預覽
 */

export class SensitivityCurve {
    constructor(previewCanvas, gamepadManager) {
        this.canvas = previewCanvas;
        this.ctx = previewCanvas.getContext('2d');
        this.gamepadManager = gamepadManager;

        // 曲線參數
        this.curveType = 'linear';  // linear, exponential, scurve, custom
        this.exponent = 2.0;        // 指數曲線的冪次
        this.scurveMidpoint = 0.5;  // S曲線中點
        this.scurveSteepness = 5;   // S曲線陡峭度

        // 回調
        this.onCurveChange = null;

        // 動畫
        this.animationId = null;
        this.isVisible = false;

        this._resizeCanvas();
    }

    _resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;
    }

    // 設置曲線類型
    setCurveType(type) {
        this.curveType = type;
        this._notifyChange();
    }

    // 設置指數曲線參數
    setExponent(value) {
        this.exponent = Math.max(1, Math.min(4, value));
        this._notifyChange();
    }

    // 設置 S 曲線參數
    setSCurveParams(midpoint, steepness) {
        this.scurveMidpoint = Math.max(0.2, Math.min(0.8, midpoint));
        this.scurveSteepness = Math.max(1, Math.min(10, steepness));
        this._notifyChange();
    }

    // 應用曲線到輸入值
    apply(inputValue) {
        const sign = Math.sign(inputValue);
        const absValue = Math.abs(inputValue);

        let output;

        switch (this.curveType) {
            case 'linear':
                output = absValue;
                break;

            case 'exponential':
                output = Math.pow(absValue, this.exponent);
                break;

            case 'scurve':
                // Sigmoid 函數
                const x = (absValue - this.scurveMidpoint) * this.scurveSteepness;
                output = 1 / (1 + Math.exp(-x));
                // 正規化到 0-1
                const min = 1 / (1 + Math.exp(this.scurveMidpoint * this.scurveSteepness));
                const max = 1 / (1 + Math.exp(-(1 - this.scurveMidpoint) * this.scurveSteepness));
                output = (output - min) / (max - min);
                break;

            case 'smooth':
                // 平滑起始曲線 (Smoothstep)
                output = absValue * absValue * (3 - 2 * absValue);
                break;

            default:
                output = absValue;
        }

        return sign * Math.max(0, Math.min(1, output));
    }

    // 開始即時預覽
    startPreview() {
        this.isVisible = true;
        this._animate();
    }

    // 停止預覽
    stopPreview() {
        this.isVisible = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    _animate() {
        if (!this.isVisible) return;

        this.render();
        this.animationId = requestAnimationFrame(() => this._animate());
    }

    render() {
        const ctx = this.ctx;
        const w = this.canvasWidth;
        const h = this.canvasHeight;
        const padding = 30;
        const plotW = w - padding * 2;
        const plotH = h - padding * 2;

        // 清除
        ctx.fillStyle = '#111820';
        ctx.fillRect(0, 0, w, h);

        // 繪製網格
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;

        for (let i = 0; i <= 4; i++) {
            const x = padding + (plotW / 4) * i;
            const y = padding + (plotH / 4) * i;

            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, h - padding);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(w - padding, y);
            ctx.stroke();
        }

        // 繪製線性參考線
        ctx.beginPath();
        ctx.moveTo(padding, h - padding);
        ctx.lineTo(w - padding, padding);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // 繪製當前曲線
        ctx.beginPath();
        ctx.strokeStyle = '#00d9ff';
        ctx.lineWidth = 2;

        for (let i = 0; i <= plotW; i++) {
            const inputNorm = i / plotW;
            const outputNorm = this.apply(inputNorm);

            const x = padding + i;
            const y = h - padding - outputNorm * plotH;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // 繪製發光效果
        ctx.strokeStyle = 'rgba(0, 217, 255, 0.3)';
        ctx.lineWidth = 6;
        ctx.stroke();

        // 繪製當前輸入點
        if (this.gamepadManager && this.gamepadManager.isConnected) {
            const state = this.gamepadManager.getState();
            const inputX = Math.abs(state.axes[0]);
            const inputY = Math.abs(state.axes[1]);
            const input = Math.max(inputX, inputY);
            const output = this.apply(input);

            const pointX = padding + input * plotW;
            const pointY = h - padding - output * plotH;

            // 輸入點
            ctx.beginPath();
            ctx.arc(pointX, h - padding, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#ffaa00';
            ctx.fill();

            // 輸出點
            ctx.beginPath();
            ctx.arc(pointX, pointY, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#00ff9d';
            ctx.fill();

            // 連接線
            ctx.beginPath();
            ctx.moveTo(pointX, h - padding);
            ctx.lineTo(pointX, pointY);
            ctx.strokeStyle = 'rgba(0, 255, 157, 0.5)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // 座標軸標籤
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.textAlign = 'center';
        ctx.fillText('Input', w / 2, h - 5);

        ctx.save();
        ctx.translate(10, h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('Output', 0, 0);
        ctx.restore();

        // 曲線類型標籤
        ctx.textAlign = 'left';
        ctx.fillStyle = '#00d9ff';
        ctx.fillText(this._getCurveLabel(), padding + 5, padding + 15);
    }

    _getCurveLabel() {
        switch (this.curveType) {
            case 'linear': return 'Linear';
            case 'exponential': return `Exponential (n=${this.exponent.toFixed(1)})`;
            case 'scurve': return `S-Curve (k=${this.scurveSteepness.toFixed(1)})`;
            case 'smooth': return 'Smoothstep';
            default: return 'Custom';
        }
    }

    _notifyChange() {
        if (this.onCurveChange) {
            this.onCurveChange({
                type: this.curveType,
                exponent: this.exponent,
                scurveMidpoint: this.scurveMidpoint,
                scurveSteepness: this.scurveSteepness
            });
        }
    }

    // 獲取當前設定
    getSettings() {
        return {
            curveType: this.curveType,
            exponent: this.exponent,
            scurveMidpoint: this.scurveMidpoint,
            scurveSteepness: this.scurveSteepness
        };
    }
}
