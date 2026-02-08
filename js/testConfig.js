/**
 * testConfig.js - 定義所有測試模組的順序與配置
 * 
 * 優點：
 * 1. 統一管理測試流程，不需要修改 app.js 即可調整順序
 * 2. 每個測試模組獨立配置 (ID, Canvas, UI)
 */

export const TEST_SEQUENCE = [
    {
        id: 'joystick', // 唯一標識符
        name: '搖桿測試',
        modulePath: './joystickTest.js?v=24.0',
        className: 'JoystickTest',
        sceneId: 'scene-joystick',      // 對應 index.html 的 <div id="scene-joystick">
        canvasId: 'joystick-canvas',    // 對應 canvas 元素 ID
        skipButtonId: 'btn-skip-joystick', // 對應跳過按鈕 ID
        description: '測試類比搖桿的精確度與漂移情況',
        extraConfig: { useSensitivityCurve: true } // 特殊配置標記
    },
    {
        id: 'dpad',
        name: '十字鍵測試',
        modulePath: './dpadTest.js?v=24.0',
        className: 'DpadTest',
        sceneId: 'scene-dpad',
        canvasId: null, // 無 Canvas
        skipButtonId: 'btn-skip-dpad',
        description: '測試十字鍵的方向判定與誤觸率'
    },
    {
        id: 'trigger',
        name: '扳機測試',
        modulePath: './triggerTest.js?v=24.0',
        className: 'TriggerTest',
        sceneId: 'scene-trigger',
        canvasId: 'trigger-waveform',
        skipButtonId: 'btn-skip-trigger',
        description: '測試類比扳機的線性度與穩定性'
    },
    {
        id: 'sniper',
        name: 'The Sniper',
        modulePath: './sniperGame.js?v=24.0',
        className: 'SniperGame',
        sceneId: 'scene-sniper',
        canvasId: 'sniper-canvas',
        skipButtonId: 'btn-skip-sniper',
        description: '精確瞄準測試 (考驗微操能力)'
    },
    {
        id: 'racer',
        name: 'The Racer',
        modulePath: './racerGame.js?v=24.0',
        className: 'RacerGame',
        sceneId: 'scene-racer',
        canvasId: 'racer-canvas',
        skipButtonId: 'btn-skip-racer',
        description: '動態追蹤測試 (考驗持續追蹤能力)'
    },
    {
        id: 'fighter',
        name: 'The Fighter',
        modulePath: './fighterGame.js?v=24.0',
        className: 'FighterGame',
        sceneId: 'scene-fighter',
        canvasId: null,
        skipButtonId: 'btn-skip-fighter',
        description: '反應速度與連招測試 (考驗按鍵反應)'
    }
];

// 匯出最後的結算場景 ID，方便流程結束後跳轉
export const FINAL_SCENE_ID = 'scene-dashboard';
