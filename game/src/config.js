// Ember Clash v2 — configuration: view, stage, fighters, attacks.
// Written from scratch for the best-two-player-fighting-game-20261129-1200 bounty.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 648; // rooftop floor line
export const GRAVITY = 0.9;
export const ROUND_TIME = 60;
export const WINS_TO_TAKE_MATCH = 2;

// Fighter definitions. KAI is the heavier brawler (faster walk, harder hits);
// RIN is the quicker blade (longer reach on the kick, lighter hits).
export const FIGHTER_DEFS = {
  kai: {
    key: 'kai',
    name: 'KAI',
    title: 'THE EMBER FIST',
    color: '#ff7a1a',
    dark: '#a83c00',
    light: '#ffb347',
    glow: 'rgba(255,122,26,0.55)',
    walk: 330,
    jumpVel: -16.5,
    hp: 100,
    height: 132,
    width: 46,
    punch: { dmg: 7, range: 82, startup: 5, active: 4, recover: 9, reach: 66, height: 34 },
    kick: { dmg: 12, range: 106, startup: 9, active: 5, recover: 13, reach: 88, height: 30 },
  },
  rin: {
    key: 'rin',
    name: 'RIN',
    title: 'THE FROST BLADE',
    color: '#3aa0ff',
    dark: '#17457f',
    light: '#8fd0ff',
    glow: 'rgba(58,160,255,0.55)',
    walk: 285,
    jumpVel: -15.5,
    hp: 100,
    height: 126,
    width: 42,
    punch: { dmg: 6, range: 76, startup: 5, active: 4, recover: 9, reach: 62, height: 32 },
    kick: { dmg: 10, range: 100, startup: 9, active: 5, recover: 13, reach: 84, height: 28 },
  },
};

// Attack frame data, shared by both fighters (frames at 60 fps).
export const ATTACK_FRAMES = {
  punch: { startup: 5, active: 4, recover: 9 },
  kick: { startup: 9, active: 5, recover: 13 },
};

// Hitstop (frozen frames) and shake (pixels) per event.
export const HITSTOP = { punch: 5, kick: 7, ko: 14 };
export const SHAKE = { punch: 4, kick: 7, ko: 12 };

// Keyboard layout: P1 on the left hand, P2 on the right hand.
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL',
};
export const META_KEYS = ['KeyR', 'Space', 'KeyP', 'Enter'];

// Stage dressing: lantern positions (x on the rooftop edge, sway phase).
export const LANTERNS = [
  { x: 120, y: 300, r: 26, phase: 0.0 },
  { x: 300, y: 262, r: 22, phase: 1.3 },
  { x: 980, y: 268, r: 22, phase: 2.1 },
  { x: 1160, y: 306, r: 26, phase: 0.7 },
];

// City windows are seeded per layer so the skyline never changes between runs.
export const SKYLINE = {
  far: { baseY: 560, color: '#241a3d', windows: 90, seed: 101 },
  near: { baseY: 600, color: '#160f28', windows: 60, seed: 202 },
};
