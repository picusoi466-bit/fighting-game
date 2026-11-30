// Ember Clash v4 — tuning constants. Balance numbers are fixed by the brief:
// KAI (fast, heavy) vs RIN (patient, frost). Do not retune without a reason.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const FLOOR_Y = 668;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTERS = {
  kai: {
    id: 'kai',
    name: 'KAI',
    title: 'the Ember Fist',
    color: '#ff7a1a',
    dark: '#c24e00',
    glow: '#ffb347',
    trail: 'ember',
    walk: 330,
    punchDmg: 7,
    punchReach: 100,
    punchTime: 0.22,
    kickDmg: 12,
    kickReach: 132,
    kickTime: 0.34,
    superName: 'EMBER BURST',
    superDmg: 20,
    superKey: 'H',
    width: 64,
    height: 148,
  },
  rin: {
    id: 'rin',
    name: 'RIN',
    title: 'the Frost Blade',
    color: '#3fa9ff',
    dark: '#1c5fae',
    glow: '#a8d8ff',
    trail: 'frost',
    walk: 285,
    punchDmg: 6,
    punchReach: 92,
    punchTime: 0.22,
    kickDmg: 10,
    kickReach: 124,
    kickTime: 0.34,
    superName: 'FROST NOVA',
    superDmg: 18,
    superSlow: 2.0,
    superKey: ';',
    width: 56,
    height: 142,
  },
};

// Staged scenes (?shot=...) — fixed seeds and frames so screenshots are
// byte-identical on re-shot.
export const SHOTS = {
  clash: { seed: 41, frame: 0 },
  title: { seed: 7, frame: 0 },
  ko: { seed: 99, frame: 0 },
  fight: { seed: 23, frame: 0 },
};
