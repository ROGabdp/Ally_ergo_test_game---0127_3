/**
 * GamepadManager - WebGamepad API 整合模組
 * 處理控制器連接、輪詢與輸入狀態
 */

import { InputMapper } from './inputMapper.js';

export class GamepadManager {
    constructor() {
        this.inputMapper = new InputMapper();
        this.gamepad = null;
        this.isConnected = false;
        this.pollingInterval = null;
        this.lastPollTime = 0;
        this.pollCount = 0;
        this.samplingRate = 0;

        // 輸入狀態
        this.state = {
            axes: [0, 0, 0, 0],      // 左搖桿X, 左搖桿Y, 右搖桿X, 右搖桿Y
            buttons: new Array(17).fill(false),
            triggers: { L2: 0, R2: 0 },
            dpad: { up: false, down: false, left: false, right: false },
            leftStick: { x: 0, y: 0 },
            rightStick: { x: 0, y: 0 }
        };

        // 回調函數
        this.onConnect = null;
        this.onDisconnect = null;
        this.onInput = null;

        // 取樣率計算
        this.sampleTimes = [];

        this._setupEventListeners();
    }

    _setupEventListeners() {
        window.addEventListener('gamepadconnected', (e) => {
            console.log("Gamepad Connected:", e.gamepad.id);
            this.gamepad = e.gamepad;
            this.isConnected = true;
            this._startPolling();
            if (this.onConnect) this.onConnect(e.gamepad);
        });

        window.addEventListener('gamepaddisconnected', (e) => {
            console.log("Gamepad Disconnected:", e.gamepad.id);
            this.gamepad = null;
            this.isConnected = false;
            this._stopPolling();
            if (this.onDisconnect) this.onDisconnect(e.gamepad);
        });
    }

    _startPolling() {
        if (this.pollingInterval) clearInterval(this.pollingInterval);
        this.pollingInterval = setInterval(() => this._poll(), 4); // ~250Hz polling attempt
    }

    _stopPolling() {
        if (this.pollingInterval) clearInterval(this.pollingInterval);
        this.pollingInterval = null;
    }

    _poll() {
        const now = performance.now();

        // 獲取最新狀態
        const gamepads = navigator.getGamepads();
        const gp = this.gamepad ? gamepads[this.gamepad.index] : null; // Safe check

        if (gp) {
            this._updateState(gp);

            // Calculate polling rate
            this.pollCount++;
            if (now - this.lastPollTime >= 1000) {
                this.samplingRate = this.pollCount;
                this.pollCount = 0;
                this.lastPollTime = now;
            }

            if (this.onInput) this.onInput(this.state);
        }
    }

    _updateState(gp) {
        // 使用 InputMapper 進行狀態映射
        this.inputMapper.mapInput(gp, this.state);
    }

    _applyDeadzone(value, deadzone = 0.1) {
        if (Math.abs(value) < deadzone) return 0;
        return value;
    }

    // 獲取八方向 D-pad 狀態
    getDpadDirection() {
        const { up, down, left, right } = this.state.dpad;

        // 優先檢測斜向
        if (up && right) return 'up-right';
        if (up && left) return 'up-left';
        if (down && right) return 'down-right';
        if (down && left) return 'down-left';
        if (up) return 'up';
        if (down) return 'down';
        if (left) return 'left';
        if (right) return 'right';

        return null;
    }

    // 獲取控制器名稱
    getControllerName() {
        if (!this.gamepad) return null;

        const id = this.gamepad.id.toLowerCase();
        if (id.includes('xbox') || id.includes('xinput')) {
            return 'XInput 控制器';
        } else if (id.includes('rog') || id.includes('ally')) {
            return 'ROG Ally';
        } else if (id.includes('playstation') || id.includes('dualshock')) {
            return 'PlayStation 控制器';
        }

        return this.gamepad.id.substring(0, 20);
    }

    getSamplingRate() {
        return this.samplingRate;
    }

    getState() {
        return this.state;
    }
}
