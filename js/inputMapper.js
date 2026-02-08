/**
 * InputMapper - 處理不同控制器的按鍵映射
 * 負責將 Raw Gamepad Input 轉換為標準化的 State Object
 */

export class InputMapper {
    constructor() {
        this.currentProfile = 'standard';

        // 定義映射配置
        this.profiles = {
            // 標準 Gamepad API (XInput on browser)
            'standard': {
                buttons: {
                    0: 0,  // A
                    1: 1,  // B
                    2: 2,  // X
                    3: 3,  // Y
                    4: 4,  // LB
                    5: 5,  // RB
                    6: 6,  // L2 (Trigger)
                    7: 7,  // R2 (Trigger)
                    8: 8,  // Select / View
                    9: 9,  // Start / Menu
                    10: 10, // L3
                    11: 11, // R3
                    12: 12, // D-pad Up
                    13: 13, // D-pad Down
                    14: 14, // D-pad Left
                    15: 15  // D-pad Right
                },
                axes: {
                    leftStickX: 0,
                    leftStickY: 1,
                    rightStickX: 2,
                    rightStickY: 3
                }
            },
            // 針對某些 DirectInput 環境或 Raw Mapping (User Case)
            // 右搖桿 Y 軸在 Axis 5
            // 暫定 D-pad 可能在 Buttons 12-15 或 Axes 9 (Hat Switch)
            'raw_direct': {
                buttons: {
                    0: 0,  // A
                    1: 1,  // B
                    2: 2,  // X
                    3: 3,  // Y
                    4: 6,  // LB (User log confirmed Raw Button 6)
                    5: 7,  // RB (User log confirmed Raw Button 7)
                    // Remove 6/7 from here to avoid mapping them to triggers directly
                    // Triggers are handled via axes below
                    8: 8,  // Select
                    9: 9,  // Start
                    10: 10, // L3
                    11: 11, // R3
                    // Dpad fallback keys
                    12: 12, 13: 13, 14: 14, 15: 15
                },
                axes: {
                    leftStickX: 0,
                    leftStickY: 1,
                    rightStickX: 2,
                    rightStickY: 5, // FIXED: User reported Axis 5 for Right Stick Y
                    L2: 3,          // 常見 DirectInput: L2 是 Axis 3 (或 2, 4)
                    R2: 4           // 常見 DirectInput: R2 是 Axis 4
                }
            }
        };
    }

    /**
     * 偵測並選擇最適合的 Profile
     * @param {Gamepad} gp 
     */
    detectProfile(gp) {
        if (gp.mapping === 'standard') {
            return 'standard';
        }

        // 如果是 Raw Mapping，我們預設使用 raw_direct 修復右搖桿問題
        // 也可以根據 gp.id 進一步判斷
        console.warn(`⚠️ 檢測到 Raw Mapping (${gp.id})，切換至 raw_direct 模式`);
        return 'raw_direct';
    }

    /**
     * 從 Gamepad 物件提取標準化狀態
     * @param {Gamepad} gp 
     * @param {Object} targetState 引用要更新的狀態物件
     */
    mapInput(gp, targetState) {
        const profileName = this.detectProfile(gp);
        const profile = this.profiles[profileName];

        // 1. 軸映射
        const axes = profile.axes;

        targetState.axes[0] = this._getAxis(gp, axes.leftStickX);
        targetState.axes[1] = this._getAxis(gp, axes.leftStickY);
        targetState.axes[2] = this._getAxis(gp, axes.rightStickX);
        targetState.axes[3] = this._getAxis(gp, axes.rightStickY);

        targetState.leftStick = { x: targetState.axes[0], y: targetState.axes[1] };
        targetState.rightStick = { x: targetState.axes[2], y: targetState.axes[3] };

        // 2. 按鈕映射
        const mapping = profile.buttons;
        for (let i = 0; i < 17; i++) {
            // 如果 Profile 有定義該按鈕的來源索引
            if (mapping.hasOwnProperty(i)) {
                const sourceIndex = mapping[i];
                if (gp.buttons[sourceIndex]) {
                    targetState.buttons[i] = gp.buttons[sourceIndex].pressed;
                } else {
                    targetState.buttons[i] = false;
                }
            }
        }

        // 3. 特殊處理：L2/R2 (Trigger)
        // 在 standard 模式下，它們是 Button 6/7 (Value 0-1)
        // 在 raw_direct 模式下，它們可能是 Axes
        if (profileName === 'standard') {
            targetState.triggers.L2 = gp.buttons[6] ? gp.buttons[6].value : 0;
            targetState.triggers.R2 = gp.buttons[7] ? gp.buttons[7].value : 0;
            targetState.buttons[6] = targetState.triggers.L2 > 0.1;
            targetState.buttons[7] = targetState.triggers.R2 > 0.1;
        } else {
            // Raw 模式嘗試從 Axis 讀取 Trigger
            if (axes.L2 !== undefined) {
                // Axis 通常是 -1 到 1，或 0 到 1。
                targetState.triggers.L2 = (this._getRawAxis(gp, axes.L2) + 1) / 2;
                targetState.buttons[6] = targetState.triggers.L2 > 0.5;
            }
            if (axes.R2 !== undefined) {
                targetState.triggers.R2 = (this._getRawAxis(gp, axes.R2) + 1) / 2;
                targetState.buttons[7] = targetState.triggers.R2 > 0.5;
            }
        }

        // 4. 特殊處理：D-pad (統一策略)
        // ROG Ally 在某些模式下雖然報告 Standard Mapping，但 D-pad 實際上輸出到 Axis 9
        // 因此我們採用 Fallback 策略：先看按鈕，沒按鈕看 Axis 9。

        // 4.0 CRITICAL: Reset D-pad state FIRST (防止狀態卡住)
        targetState.dpad.up = false;
        targetState.dpad.down = false;
        targetState.dpad.left = false;
        targetState.dpad.right = false;

        // 4.1 Check Buttons (主要：標準按鈕 12-15)
        if (gp.buttons[12] && gp.buttons[12].pressed) targetState.dpad.up = true;
        if (gp.buttons[13] && gp.buttons[13].pressed) targetState.dpad.down = true;
        if (gp.buttons[14] && gp.buttons[14].pressed) targetState.dpad.left = true;
        if (gp.buttons[15] && gp.buttons[15].pressed) targetState.dpad.right = true;

        // 4.2 Check Axis 9 (次要：Fallback)
        // 只有當按鈕完全沒反應時，才檢查 Axis 9
        if (!targetState.dpad.up && !targetState.dpad.down && !targetState.dpad.left && !targetState.dpad.right) {
            let povVal = this._getRawAxis(gp, 9);

            // Filter idle (大於 1.5 視為無效)
            if (Math.abs(povVal) > 1.5) povVal = 0;

            if (Math.abs(povVal) > 0.01) {
                const EPSILON = 0.1;

                // 定義 Helper: 檢查數值是否在目標附近
                const isAround = (val, target) => Math.abs(val - target) < EPSILON;

                // 根據 User 截圖校正的數值 (Steps of 2/7 ~= 0.2857)
                // Up: -1.0
                // Right: -0.4286
                // Down: 0.1429
                // Left: 0.7143

                // Cardinals (單方向)
                if (isAround(povVal, -1.0)) targetState.dpad.up = true;
                else if (isAround(povVal, -0.4286)) targetState.dpad.right = true;
                else if (isAround(povVal, 0.1429)) targetState.dpad.down = true;
                else if (isAround(povVal, 0.7143)) targetState.dpad.left = true;

                // Diagonals (斜向 - 映射到兩個方向)
                else if (isAround(povVal, -0.7143)) { targetState.dpad.up = true; targetState.dpad.right = true; } // Up-Right (介於 Up 和 Right)
                else if (isAround(povVal, -0.1429)) { targetState.dpad.down = true; targetState.dpad.right = true; } // Down-Right (介於 Right 和 Down)
                else if (isAround(povVal, 0.4286)) { targetState.dpad.down = true; targetState.dpad.left = true; } // Down-Left (介於 Down 和 Left)
                else if (isAround(povVal, 1.0) || isAround(povVal, 0.99)) { targetState.dpad.up = true; targetState.dpad.left = true; } // Up-Left (介於 Left 和 Up)
            }
        }

        // 5. Apply Signal Latch (Debounce/Stability)
        // 用於解決訊號閃爍 (Flickering) 問題，將短訊號延長 50ms
        const now = performance.now();

        // 初始化 sticky state (如果不存在)
        if (!this.stickyDpad) this.stickyDpad = { up: 0, down: 0, left: 0, right: 0 };
        const STICKY_DURATION = 50;

        // 若偵測到輸入，更新時間戳
        if (targetState.dpad.up) this.stickyDpad.up = now;
        if (targetState.dpad.down) this.stickyDpad.down = now;
        if (targetState.dpad.left) this.stickyDpad.left = now;
        if (targetState.dpad.right) this.stickyDpad.right = now;

        // 輸出最终狀態：當前有按 OR 還在黏滯期內
        targetState.dpad.up = targetState.dpad.up || (now - this.stickyDpad.up < STICKY_DURATION);
        targetState.dpad.down = targetState.dpad.down || (now - this.stickyDpad.down < STICKY_DURATION);
        targetState.dpad.left = targetState.dpad.left || (now - this.stickyDpad.left < STICKY_DURATION);
        targetState.dpad.right = targetState.dpad.right || (now - this.stickyDpad.right < STICKY_DURATION);
    }

    _getAxis(gp, index) {
        return this._applyDeadzone(this._getRawAxis(gp, index));
    }

    _getRawAxis(gp, index) {
        if (!gp.axes || index === undefined || index >= gp.axes.length) return 0;
        return gp.axes[index];
    }

    _applyDeadzone(value, deadzone = 0.1) {
        if (Math.abs(value) < deadzone) return 0;
        return value;
    }
}
