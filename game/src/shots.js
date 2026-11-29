// Ember Clash v2 — deterministic screenshot scenes (?shot=title|clash|ko|fight).
// Each scene builds one frozen game state and the page renders it once, so a
// screenshot is the same image on every run. No game loop ticks in shot mode.

import { GROUND_Y } from './config.js';
import { makeFighter, knockOut, celebrate } from './fighters.js';
import { makeRng, rngRange } from './random.js';

export function getShotParams() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot') || null,
    seed: parseInt(q.get('seed') || '1', 10) || 1,
  };
}

function sparkBurst(G, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    const a = rngRange(rng, 0, Math.PI * 2);
    const sp = rngRange(rng, 2, 7);
    G.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1,
      life: 10, maxLife: 14,
      size: 3,
    });
  }
  G.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 8, maxLife: 12, size: 34 });
}

function dustPuff(G, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      kind: 'dust',
      x: x + rngRange(rng, -14, 14),
      y: y + rngRange(rng, -4, 2),
      vx: rngRange(rng, -1, 1),
      vy: rngRange(rng, -0.6, -0.1),
      life: 16, maxLife: 22,
      size: rngRange(rng, 3, 6),
    });
  }
}

// Build the frozen state for one named shot. Mutates G and returns it.
export function applyShot(G, name, seed) {
  const rng = makeRng(seed * 7919 + name.length * 131);
  G.shot = name;
  G.particles = [];
  G.dmgNums = [];
  G.camera.zoom = 1;
  G.camera.shakeX = 0;
  G.camera.shakeY = 0;
  G.banner = null;
  G.bannerSub = null;
  G.paused = false;

  if (name === 'title') {
    // Title screen over a live-looking attract fight: KAI mid-punch, RIN reeling.
    G.mode = 'title';
    G.frame = 240;
    G.time = 4;
    const kai = makeFighter('kai', 520, 1);
    const rin = makeFighter('rin', 640, -1);
    kai.state = 'attack';
    kai.attackKind = 'punch';
    kai.stateT = 6;
    rin.state = 'hit';
    rin.stateT = 3;
    rin._lastHitKind = 'punch';
    rin.hp = 82;
    rin.hpGhost = 88;
    G.fighters = [kai, rin];
    sparkBurst(G, 660, 520, 10, rng);
    G.dmgNums.push({ x: 690, y: 470, vy: 0, life: 20, maxLife: 30, size: 30, text: '7', color: '#ffd24d' });
    return G;
  }

  if (name === 'clash') {
    // Mid-fight clash: KAI's punch lands on RIN, sparks + damage number frozen.
    G.mode = 'fight';
    G.frame = 420;
    G.time = 7;
    G.round = 1;
    G.timer = 47;
    const kai = makeFighter('kai', 560, 1);
    const rin = makeFighter('rin', 660, -1);
    kai.state = 'attack';
    kai.attackKind = 'punch';
    kai.stateT = 6;
    rin.state = 'hit';
    rin.stateT = 4;
    rin._lastHitKind = 'punch';
    rin.hp = 78;
    rin.hpGhost = 85;
    rin.vx = 2;
    G.fighters = [kai, rin];
    G.camera.zoom = 1.3;
    sparkBurst(G, 690, 520, 22, rng);
    dustPuff(G, 560, GROUND_Y, 5, rng);
    G.dmgNums.push({ x: 720, y: 460, vy: 0, life: 22, maxLife: 30, size: 42, text: '7', color: '#ffd24d' });
    return G;
  }

  if (name === 'ko') {
    // KO moment: RIN down, KAI celebrating, big K.O. banner, zoomed camera.
    G.mode = 'roundEnd';
    G.frame = 600;
    G.time = 10;
    G.round = 2;
    G.timer = 23;
    const kai = makeFighter('kai', 560, 1);
    const rin = makeFighter('rin', 700, -1);
    celebrate(kai);
    kai.stateT = 24;
    kai.hp = 62;
    kai.hpGhost = 62;
    kai.wins = 1;
    knockOut(rin, 1);
    rin.x = 720;
    rin.y = GROUND_Y;
    G.fighters = [kai, rin];
    G.camera.zoom = 1.22;
    G.banner = 'K.O.';
    G.bannerSub = 'KAI TAKES ROUND 2';
    G.bannerT = 10;
    sparkBurst(G, 700, 560, 18, rng);
    for (let i = 0; i < 8; i++) {
      G.particles.push({
        kind: 'ember', x: 640 + rngRange(rng, -80, 140), y: 480 + rngRange(rng, -60, 60),
        vx: 0, vy: 0, life: 20, maxLife: 30, size: rngRange(rng, 2, 4),
      });
    }
    G.dmgNums.push({ x: 760, y: 440, vy: 0, life: 18, maxLife: 30, size: 40, text: '12', color: '#ff5a4d' });
    return G;
  }

  // 'fight': a second angle — KAI's jumping kick into RIN's block.
  G.mode = 'fight';
  G.frame = 300;
  G.time = 5;
  G.round = 2;
  G.timer = 38;
  const kai = makeFighter('kai', 500, 1);
  const rin = makeFighter('rin', 640, -1);
  kai.state = 'attack';
  kai.attackKind = 'kick';
  kai.stateT = 11;
  kai.y = GROUND_Y - 60;
  kai.onGround = false;
  rin.state = 'block';
  rin.stateT = 4;
  rin.hp = 71;
  rin.hpGhost = 72;
  kai.hp = 84;
  kai.hpGhost = 84;
  kai.wins = 1;
  rin.wins = 1;
  G.fighters = [kai, rin];
  G.camera.zoom = 1.15;
  dustPuff(G, 500, GROUND_Y, 8, rng);
  sparkBurst(G, 668, 540, 8, rng);
  G.dmgNums.push({ x: 700, y: 480, vy: 0, life: 20, maxLife: 30, size: 26, text: '1', color: '#9fd8ff' });
  return G;
}
