// Ember Clash — tuning constants. One file, one job: every number the fight
// runs on lives here, so balance changes never touch the state machine.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 648;
export const GRAVITY = 2600;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const WALK_MIN_X = 70;
export const WALK_MAX_X = 1210;
export const BODY_HALF_W = 31;
export const BODY_H = 196;

export const FIGHTERS = {
  kai: {
    key: 'kai', name: 'KAI', title: 'the Ember Fist',
    color: '#ff7a1a', dark: '#b73a00', glow: '#ffc46b', trail: 'ember',
    walk: 330, jumpVel: 1020, hp: 100,
    punch: { dmg: 7, range: 100, startup: 0.10, active: 0.07, recovery: 0.15, stun: 0.24, knock: 260 },
    kick: { dmg: 12, range: 132, startup: 0.16, active: 0.08, recovery: 0.25, stun: 0.34, knock: 430 },
    special: { name: 'EMBER BURST', dmg: 20, range: 360, color: '#ff5a00', slow: 0, stun: 0.5, knock: 520 },
  },
  rin: {
    key: 'rin', name: 'RIN', title: 'the Frost Blade',
    color: '#2fa8ff', dark: '#0a56b8', glow: '#9fe0ff', trail: 'frost',
    walk: 285, jumpVel: 960, hp: 100,
    punch: { dmg: 6, range: 92, startup: 0.09, active: 0.07, recovery: 0.14, stun: 0.22, knock: 240 },
    kick: { dmg: 10, range: 124, startup: 0.15, active: 0.08, recovery: 0.23, stun: 0.32, knock: 390 },
    special: { name: 'FROST NOVA', dmg: 18, range: 330, color: '#37c8ff', slow: 2.0, stun: 0.5, knock: 480 },
  },
};

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' },
};
export const RESTART_KEYS = ['KeyR', 'Space'];
export const PAUSE_KEY = 'KeyP';
