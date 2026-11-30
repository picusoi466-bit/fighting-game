// Staged scenes for the 4 screenshots. Each one sets up an exact frozen moment
// (positions, health, meters, effects) so the shot is deterministic: same seed,
// same frame, same pixels every time.
import { makeFighter, resetFighter } from './fighters.js';
import { FLOOR_Y } from './config.js';

// Build a fresh match state and pose it for the named shot.
export function stageShot(name, rng) {
  const p1 = makeFighter('kai', 560, 1);
  const p2 = makeFighter('rin', 720, -1);
  const state = {
    p1, p2,
    round: 1, wins: { p1: 0, p2: 0 },
    timer: 60, t: 0,
    fx: { rings: [], sparks: [], numbers: [] },
    flash: { t: 0, max: 1, color: '#ffffff' },
    shake: 0, hitstop: 0,
    banner: null,
    phase: 'fight',
    slowmo: 1,
  };

  if (name === 'clash') {
    // COVER: KAI fires EMBER BURST — full-screen orange flash, huge ring,
    // giant "20" over RIN, camera pushed in. This is the super as the star.
    p1.x = 560; p2.x = 700;
    p1.state = 'super'; p1.stateT = 0.3;
    p2.state = 'hit'; p2.stateT = 0.5;
    p2.hp = 68; p2.ghost = 88;
    p1.meter = 0; p2.meter = 55;
    state.timer = 52;
    state.flash = { t: 0.28, max: 0.6, color: '#ff8c1a' };
    state.shake = 14;
    state.fx.rings.push({ x: 640, y: FLOOR_Y - 90, r: 340, life: 0.5, max: 0.6, color: '#ffb347' });
    state.fx.rings.push({ x: 640, y: FLOOR_Y - 90, r: 220, life: 0.4, max: 0.6, color: '#ff5a00' });
    for (let i = 0; i < 26; i++) {
      const a = rng() * 6.28;
      const d = 40 + rng() * 150;
      state.fx.sparks.push({
        x: 640 + Math.cos(a) * d, y: FLOOR_Y - 90 + Math.sin(a) * d * 0.6,
        size: 8 + rng() * 12, rot: rng() * 3, life: 0.5, max: 0.6,
        color: i % 3 === 0 ? '#ffd23e' : i % 3 === 1 ? '#ff7a1a' : '#ffffff',
      });
    }
    state.fx.numbers.push({ x: 700, y: FLOOR_Y - 220, value: 20, size: 92, color: '#ffd23e', life: 0.5, max: 0.6 });
    state.zoom = 1.1;
  } else if (name === 'ko') {
    // K.O. moment: RIN flat on the floor with dizzy stars, huge banner,
    // KAI standing tall, super meter full and shouting READY.
    p1.x = 520; p2.x = 760;
    p2.state = 'ko'; p2.hp = 0; p2.ghost = 0;
    p1.state = 'win';
    p1.meter = 100; p2.meter = 30;
    state.wins.p1 = 1;
    state.timer = 41;
    state.banner = { text: 'K.O.!', sub: 'KAI takes the round' };
    state.fx.rings.push({ x: 760, y: FLOOR_Y - 40, r: 300, life: 0.55, max: 0.7, color: '#ffb347' });
    for (let i = 0; i < 18; i++) {
      const a = rng() * 6.28;
      const d = 30 + rng() * 130;
      state.fx.sparks.push({
        x: 760 + Math.cos(a) * d, y: FLOOR_Y - 60 + Math.sin(a) * d * 0.5,
        size: 7 + rng() * 10, rot: rng() * 3, life: 0.55, max: 0.7,
        color: i % 2 ? '#ffd23e' : '#ff7a1a',
      });
    }
    state.fx.numbers.push({ x: 760, y: FLOOR_Y - 240, value: 12, size: 72, color: '#ffffff', life: 0.55, max: 0.7 });
    state.zoom = 1.1;
    state.slowmo = 0.25;
  } else if (name === 'fight') {
    // Mid-super: RIN fires FROST NOVA — blue flash, frost streaks, KAI slowed.
    p1.x = 580; p2.x = 730;
    p2.state = 'super'; p2.stateT = 0.3;
    p1.state = 'hit'; p1.stateT = 0.4; p1.slowT = 1.6;
    p1.hp = 74; p1.ghost = 92;
    p1.meter = 100; p2.meter = 0;
    state.timer = 57;
    state.flash = { t: 0.3, max: 0.6, color: '#7ec8ff' };
    state.shake = 10;
    state.fx.rings.push({ x: 660, y: FLOOR_Y - 90, r: 320, life: 0.45, max: 0.6, color: '#a8d8ff' });
    for (let i = 0; i < 22; i++) {
      const a = rng() * 6.28;
      const d = 40 + rng() * 140;
      state.fx.sparks.push({
        x: 660 + Math.cos(a) * d, y: FLOOR_Y - 90 + Math.sin(a) * d * 0.6,
        size: 8 + rng() * 11, rot: rng() * 3, life: 0.45, max: 0.6,
        color: i % 3 === 0 ? '#ffffff' : '#a8d8ff',
      });
    }
    state.fx.numbers.push({ x: 580, y: FLOOR_Y - 210, value: 18, size: 84, color: '#a8d8ff', life: 0.45, max: 0.6 });
    state.zoom = 1.08;
  } else {
    // title: a live demo fight mid-swing behind the cover.
    p1.x = 560; p2.x = 700;
    p1.state = 'kick'; p1.stateT = 0.2;
    p2.hp = 82; p2.ghost = 94;
    p1.meter = 46; p2.meter = 61;
    state.timer = 56;
    state.phase = 'title';
    state.fx.numbers.push({ x: 690, y: FLOOR_Y - 200, value: 12, size: 54, color: '#ffffff', life: 0.5, max: 0.6 });
  }
  return state;
}

export function resetMatch(p1, p2) {
  resetFighter(p1, 480, 1);
  resetFighter(p2, 800, -1);
}
