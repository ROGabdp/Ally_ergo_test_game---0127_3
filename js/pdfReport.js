/**
 * PDFReport - PDF 人因分析報告生成模組
 * 使用 jsPDF 生成專業排版的測試報告
 */

export class PDFReport {
    constructor(sessionData) {
        this.sessionData = sessionData;
        this.jsPDF = window.jspdf?.jsPDF;
    }

    async generate() {
        if (!this.jsPDF) {
            console.error('jsPDF 未載入');
            alert('PDF 生成庫載入失敗，請重新整理頁面');
            return;
        }

        const doc = new this.jsPDF('p', 'mm', 'a4');
        const data = this.sessionData.getAllData();
        const pageWidth = 210;
        const pageHeight = 297;
        const margin = 20;
        const contentWidth = pageWidth - margin * 2;

        // 設定字體 (使用內建字體)
        doc.setFont('helvetica');

        // === 封面 ===
        this._drawCover(doc, data, pageWidth, pageHeight);

        // === 第二頁：搖桿測試結果 ===
        doc.addPage();
        this._drawJoystickResults(doc, data.joystick, margin, contentWidth);

        // === 第三頁：D-pad 測試結果 ===
        doc.addPage();
        this._drawDpadResults(doc, data.dpad, margin, contentWidth);

        // === 第四頁：扳機測試結果 ===
        doc.addPage();
        this._drawTriggerResults(doc, data.trigger, margin, contentWidth);

        // === 第五頁：人因工程建議 ===
        doc.addPage();
        this._drawRecommendations(doc, data, margin, contentWidth);

        // 下載 PDF
        const filename = `HFE_Report_${data.timestamp.replace(/[:.]/g, '-')}.pdf`;
        doc.save(filename);
    }

    _drawCover(doc, data, pageWidth, pageHeight) {
        const config = data.config;

        // 背景色塊
        doc.setFillColor(10, 14, 20);
        doc.rect(0, 0, pageWidth, 80, 'F');

        // 標題
        doc.setTextColor(0, 217, 255);
        doc.setFontSize(28);
        doc.text('HFE Test Report', pageWidth / 2, 35, { align: 'center' });

        doc.setFontSize(14);
        doc.setTextColor(136, 146, 164);
        doc.text('Human Factors Engineering Analysis', pageWidth / 2, 48, { align: 'center' });

        // 日期
        doc.setFontSize(10);
        doc.text(`Generated: ${new Date(data.timestamp).toLocaleString()}`, pageWidth / 2, 62, { align: 'center' });

        // 配置摘要區塊
        const boxY = 100;
        doc.setFillColor(20, 27, 38);
        doc.roundedRect(30, boxY, pageWidth - 60, 80, 5, 5, 'F');

        doc.setTextColor(232, 237, 245);
        doc.setFontSize(14);
        doc.text('Hardware Configuration', pageWidth / 2, boxY + 15, { align: 'center' });

        doc.setFontSize(11);
        doc.setTextColor(136, 146, 164);

        const handSizeLabels = { 'P5': 'Small (P5)', 'P50': 'Medium (P50)', 'P95': 'Large (P95)' };
        const stickHeightLabels = { '6mm': 'Low (6mm)', '10mm': 'Standard (10mm)', '12.5mm': 'High (12.5mm)' };
        const dpadLabels = { 'concave': 'Concave', 'convex': 'Convex', 'flat': 'Flat' };

        const configItems = [
            { label: 'Hand Size', value: handSizeLabels[config.handSize] || config.handSize },
            { label: 'Stick Height', value: stickHeightLabels[config.stickHeight] || config.stickHeight },
            { label: 'D-pad Surface', value: dpadLabels[config.dpadSurface] || config.dpadSurface }
        ];

        configItems.forEach((item, i) => {
            const y = boxY + 35 + i * 15;
            doc.setTextColor(136, 146, 164);
            doc.text(`${item.label}:`, 50, y);
            doc.setTextColor(0, 255, 157);
            doc.text(item.value, 120, y);
        });

        // 頁腳
        doc.setTextColor(90, 101, 119);
        doc.setFontSize(8);
        doc.text('Handheld Human Factors Engineering Test Suite', pageWidth / 2, pageHeight - 20, { align: 'center' });
    }

    _drawJoystickResults(doc, joystick, margin, contentWidth) {
        let y = 20;

        // 標題
        doc.setFillColor(0, 217, 255);
        doc.rect(0, 0, 210, 5, 'F');

        doc.setTextColor(0, 217, 255);
        doc.setFontSize(18);
        doc.text("Joystick Precision Test (Fitts's Law)", margin, y + 10);
        y += 25;

        // 指標卡片
        doc.setFillColor(20, 27, 38);
        doc.roundedRect(margin, y, contentWidth, 40, 3, 3, 'F');

        const metrics = [
            { label: 'Throughput', value: `${joystick.throughput.toFixed(2)} bits/s`, color: [0, 217, 255] },
            { label: 'Overshoot Count', value: String(joystick.overshootCount), color: [255, 170, 0] },
            { label: 'R² (Regression)', value: joystick.regression.rSquared.toFixed(3), color: [0, 255, 157] }
        ];

        const colWidth = contentWidth / 3;
        metrics.forEach((m, i) => {
            const x = margin + colWidth * i + colWidth / 2;
            doc.setFontSize(9);
            doc.setTextColor(136, 146, 164);
            doc.text(m.label, x, y + 12, { align: 'center' });
            doc.setFontSize(16);
            doc.setTextColor(...m.color);
            doc.text(m.value, x, y + 28, { align: 'center' });
        });
        y += 50;

        // 回歸方程式
        doc.setFontSize(11);
        doc.setTextColor(232, 237, 245);
        doc.text('Regression Model:', margin, y);
        y += 8;

        doc.setFontSize(10);
        doc.setTextColor(0, 255, 157);
        const a = joystick.regression.a.toFixed(2);
        const b = joystick.regression.b.toFixed(2);
        doc.text(`MT = ${a} + ${b} × ID`, margin + 5, y);
        y += 15;

        // 試驗數據表格
        doc.setTextColor(232, 237, 245);
        doc.setFontSize(11);
        doc.text('Trial Data:', margin, y);
        y += 8;

        // 表格標題
        doc.setFillColor(26, 35, 50);
        doc.rect(margin, y, contentWidth, 8, 'F');
        doc.setFontSize(8);
        doc.setTextColor(136, 146, 164);

        const headers = ['Trial', 'D (px)', 'W (px)', 'MT (ms)', 'ID (bits)', 'Overshoot'];
        const colWidths = [20, 30, 30, 30, 30, 30];
        let xPos = margin + 2;
        headers.forEach((h, i) => {
            doc.text(h, xPos, y + 5.5);
            xPos += colWidths[i];
        });
        y += 10;

        // 表格數據 (最多顯示 15 行)
        const trials = joystick.trials.slice(0, 15);
        trials.forEach((t, i) => {
            if (i % 2 === 0) {
                doc.setFillColor(17, 24, 32);
                doc.rect(margin, y, contentWidth, 6, 'F');
            }

            doc.setFontSize(7);
            doc.setTextColor(232, 237, 245);

            xPos = margin + 2;
            const ID = Math.log2(t.D / t.W + 1);
            const row = [
                String(i + 1),
                t.D.toFixed(0),
                t.W.toFixed(0),
                t.MT.toFixed(0),
                ID.toFixed(2),
                t.overshoot ? 'Yes' : 'No'
            ];

            row.forEach((cell, j) => {
                if (j === 5 && t.overshoot) {
                    doc.setTextColor(255, 170, 0);
                } else {
                    doc.setTextColor(232, 237, 245);
                }
                doc.text(cell, xPos, y + 4);
                xPos += colWidths[j];
            });
            y += 6;
        });

        if (joystick.trials.length > 15) {
            doc.setFontSize(8);
            doc.setTextColor(136, 146, 164);
            doc.text(`... and ${joystick.trials.length - 15} more trials`, margin + 5, y + 5);
        }
    }

    _drawDpadResults(doc, dpad, margin, contentWidth) {
        let y = 20;

        // 標題
        doc.setFillColor(0, 255, 157);
        doc.rect(0, 0, 210, 5, 'F');

        doc.setTextColor(0, 255, 157);
        doc.setFontSize(18);
        doc.text('D-pad Precision Test', margin, y + 10);
        y += 25;

        // 指標卡片
        doc.setFillColor(20, 27, 38);
        doc.roundedRect(margin, y, contentWidth, 40, 3, 3, 'F');

        const metrics = [
            { label: 'Accuracy', value: `${dpad.accuracy.toFixed(1)}%`, color: dpad.accuracy >= 90 ? [0, 255, 157] : [255, 170, 0] },
            { label: 'Total Mistouches', value: String(dpad.totalMistouch), color: dpad.totalMistouch <= 2 ? [0, 255, 157] : [255, 71, 87] },
            { label: 'Total Trials', value: String(dpad.trials.length), color: [0, 217, 255] }
        ];

        const colWidth = contentWidth / 3;
        metrics.forEach((m, i) => {
            const x = margin + colWidth * i + colWidth / 2;
            doc.setFontSize(9);
            doc.setTextColor(136, 146, 164);
            doc.text(m.label, x, y + 12, { align: 'center' });
            doc.setFontSize(16);
            doc.setTextColor(...m.color);
            doc.text(m.value, x, y + 28, { align: 'center' });
        });
        y += 55;

        // 誤觸熱點圖 (文字版)
        doc.setTextColor(232, 237, 245);
        doc.setFontSize(11);
        doc.text('Mistouch Heatmap:', margin, y);
        y += 10;

        const mistouchMap = dpad.mistouchMap;
        const directions = ['up', 'down', 'left', 'right'];
        const dirLabels = { up: 'Up', down: 'Down', left: 'Left', right: 'Right' };

        directions.forEach(dir => {
            const mistouches = mistouchMap[dir];
            let totalMistouch = 0;
            let details = [];

            for (const [diag, count] of Object.entries(mistouches)) {
                if (count > 0) {
                    totalMistouch += count;
                    details.push(`${diag}: ${count}`);
                }
            }

            doc.setFontSize(9);
            doc.setTextColor(136, 146, 164);
            doc.text(`${dirLabels[dir]}:`, margin + 5, y);

            if (totalMistouch > 0) {
                doc.setTextColor(255, 71, 87);
                doc.text(`${totalMistouch} mistouches (${details.join(', ')})`, margin + 35, y);
            } else {
                doc.setTextColor(0, 255, 157);
                doc.text('No mistouches', margin + 35, y);
            }
            y += 7;
        });
    }

    _drawTriggerResults(doc, trigger, margin, contentWidth) {
        let y = 20;

        // 標題
        doc.setFillColor(168, 85, 247);
        doc.rect(0, 0, 210, 5, 'F');

        doc.setTextColor(168, 85, 247);
        doc.setFontSize(18);
        doc.text('Trigger Control Test', margin, y + 10);
        y += 25;

        // 指標卡片
        doc.setFillColor(20, 27, 38);
        doc.roundedRect(margin, y, contentWidth, 50, 3, 3, 'F');

        const avgRmse = (trigger.L2.rmse + trigger.R2.rmse) / 2;
        const avgFatigue = (trigger.L2.fatigueSlope + trigger.R2.fatigueSlope) / 2;

        const metrics = [
            { label: 'L2 RMSE', value: trigger.L2.rmse.toFixed(3), color: [0, 217, 255] },
            { label: 'R2 RMSE', value: trigger.R2.rmse.toFixed(3), color: [168, 85, 247] },
            {
                label: 'Avg Fatigue', value: `${avgFatigue >= 0 ? '+' : ''}${(avgFatigue * 100).toFixed(1)}%`,
                color: Math.abs(avgFatigue) < 0.15 ? [0, 255, 157] : [255, 170, 0]
            }
        ];

        const colWidth = contentWidth / 3;
        metrics.forEach((m, i) => {
            const x = margin + colWidth * i + colWidth / 2;
            doc.setFontSize(9);
            doc.setTextColor(136, 146, 164);
            doc.text(m.label, x, y + 15, { align: 'center' });
            doc.setFontSize(16);
            doc.setTextColor(...m.color);
            doc.text(m.value, x, y + 32, { align: 'center' });
        });
        y += 60;

        // 詳細分析
        doc.setTextColor(232, 237, 245);
        doc.setFontSize(11);
        doc.text('Detailed Analysis:', margin, y);
        y += 10;

        const details = [
            `Test Duration: 30 seconds`,
            `Target Value: 50%`,
            `L2 Samples: ${trigger.L2.samples.length}`,
            `R2 Samples: ${trigger.R2.samples.length}`,
            `L2 Fatigue Slope: ${(trigger.L2.fatigueSlope * 100).toFixed(1)}%`,
            `R2 Fatigue Slope: ${(trigger.R2.fatigueSlope * 100).toFixed(1)}%`
        ];

        doc.setFontSize(9);
        doc.setTextColor(136, 146, 164);
        details.forEach(d => {
            doc.text(`• ${d}`, margin + 5, y);
            y += 7;
        });
    }

    _drawRecommendations(doc, data, margin, contentWidth) {
        let y = 20;

        // 標題
        doc.setFillColor(255, 170, 0);
        doc.rect(0, 0, 210, 5, 'F');

        doc.setTextColor(255, 170, 0);
        doc.setFontSize(18);
        doc.text('Ergonomic Recommendations', margin, y + 10);
        y += 30;

        const recommendations = this._generateRecommendations(data);

        recommendations.forEach((rec, i) => {
            // 建議卡片
            const cardHeight = 25;

            // 背景色根據類型
            const colors = {
                warning: [50, 40, 20],
                success: [20, 50, 30],
                info: [20, 35, 50],
                suggestion: [40, 25, 50]
            };

            const bgColor = colors[rec.type] || colors.info;
            doc.setFillColor(...bgColor);
            doc.roundedRect(margin, y, contentWidth, cardHeight, 2, 2, 'F');

            // 圖示
            doc.setFontSize(12);
            const icons = { warning: '!', success: '✓', info: 'i', suggestion: '?' };
            doc.setTextColor(255, 255, 255);
            doc.text(icons[rec.type] || 'i', margin + 8, y + 10);

            // 文字
            doc.setFontSize(9);
            doc.setTextColor(232, 237, 245);

            // 自動換行
            const lines = doc.splitTextToSize(rec.text, contentWidth - 25);
            doc.text(lines, margin + 18, y + 8);

            y += Math.max(cardHeight, lines.length * 5 + 15) + 5;
        });

        // 頁腳簽名
        doc.setFontSize(8);
        doc.setTextColor(90, 101, 119);
        doc.text('This report was automatically generated by the HFE Test Suite.', margin, 280);
        doc.text('For professional ergonomic consultation, please contact a certified specialist.', margin, 285);
    }

    _generateRecommendations(data) {
        const recommendations = [];
        const config = data.config;

        // 搖桿建議
        if (data.joystick.throughput < 3) {
            recommendations.push({
                type: 'warning',
                text: `Joystick throughput is low (${data.joystick.throughput.toFixed(2)} bits/s). Consider adjusting stick sensitivity or trying a different stick cap that matches your hand size.`
            });
        }

        if (data.joystick.overshootCount > 5) {
            if (config.stickHeight === '12.5mm') {
                recommendations.push({
                    type: 'suggestion',
                    text: `Detected ${data.joystick.overshootCount} overshoots with high stick (12.5mm). Try using standard or low height stick for better control precision.`
                });
            }
        }

        // D-pad 建議
        if (data.dpad.accuracy < 85) {
            recommendations.push({
                type: 'warning',
                text: `D-pad accuracy is below average (${data.dpad.accuracy.toFixed(1)}%). Consider trying a different D-pad surface type for better directional guidance.`
            });
        }

        // 扳機建議
        const avgRmse = (data.trigger.L2.rmse + data.trigger.R2.rmse) / 2;
        const avgFatigue = (data.trigger.L2.fatigueSlope + data.trigger.R2.fatigueSlope) / 2;

        if (avgFatigue > 0.2) {
            recommendations.push({
                type: 'warning',
                text: `Significant muscle fatigue detected (${(avgFatigue * 100).toFixed(1)}% increase in error). For ${config.handSize} hand size, consider using lighter trigger springs or adjusting grip posture.`
            });
        }

        if (recommendations.length === 0) {
            recommendations.push({
                type: 'success',
                text: 'Overall performance is excellent! Your current hardware configuration is well-suited to your operating habits.'
            });
        }

        return recommendations;
    }
}
