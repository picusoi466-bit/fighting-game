// Ember Clash v2 — game loop, modes, rounds, camera, hitstop, slow-mo.
// Modes: title (AI attract demo) -> intro -> fight -> roundEnd -> matchEnd.
// The loop runs at a fixed 60 Hz step; hitstop freezes the fighters, KO
// slow-mo stretches the final blow, the camera zooms in on the finish.

import { VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME, WINS_TO_TAKE_MATCH, KEYS_P1, KEYS_P2, HITSTOP, SHAKE } from './config.js';
import { makeRng, rngRange } from './random.js';
import { sfx, ensureAudio } from './audio.js';
import { installInput, endFrameInput, readPlayerInput, wasPressed, anyKey } from './input.js';
import { makeFighter, updateFighter, aiInput, knockOut, celebrate } from './fighters.js';
import { drawGame } from './render.js';
import { makeEmbers, updateEmbers } from './stage.js';
import { getShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const { shot, seed } = getShotParams();
const rng = makeRng(seed);

const G = {
  mode: 'title',
  frame: 0,
  time: 0,
  round: 1,
  timer: ROUND_TIME,
  fighters: [],
  particles: [],
  dmgNums: [],
  embers: makeEmbers(9, 42),
  camera: { zoom: 1, shakeX: 0, shakeY: 0 },
  banner: null,
  bannerSub: null,
  bannerT: 0,
  paused: false,
  hitstop: 0,
  slowmo: 0,
  shakeMag: 0,
  modeT: 0,
  shot: null,
};
window.__game = G;

function resetFighters() {
  const a = makeFighter('kai', 430, 1);
  const b = makeFighter('rin', 850, -1);
  a.ai = { nextThink: 0, plan: {} };
  b.ai = { nextThink: 0, plan: {} };
  a._other = b;
  b._other = a;
  G.fighters = [a, b];
}

function startRound() {
  // Keep the match score: a new round resets positions and health, not wins.
  const aw = G.fighters[0] ? G.fighters[0].wins : 0;
  const bw = G.fighters[1] ? G.fighters[1].wins : 0;
  resetFighters();
  G.fighters[0].wins = aw;
  G.fighters[1].wins = bw;
  for (const f of G.fighters) { f.state = 'intro'; f.stateT = 0; }
  G.mode = 'intro';
  G.modeT = 0;
  G.timer = ROUND_TIME;
  G.banner = 'ROUND ' + G.round;
  G.bannerSub = null;
  G.bannerT = 0;
  G.camera.zoom = 1;
  sfx.round();
}

function startMatch() {
  G.round = 1;
  resetFighters();
  for (const f of G.fighters) f.wins = 0;
  startRound();
}

function endRound(winner, loser, reason) {
  G.mode = 'roundEnd';
  G.modeT = 0;
  G.bannerT = 0;
  winner.wins += 1;
  if (reason === 'ko') {
    G.banner = 'K.O.';
    G.bannerSub = winner.def.name + ' TAKES ROUND ' + G.round;
    knockOut(loser, winner.x < loser.x ? 1 : -1);
    G.hitstop = HITSTOP.ko;
    G.slowmo = 45;
    G.shakeMag = SHAKE.ko;
    sfx.ko();
  } else {
    G.banner = 'TIME UP';
    G.bannerSub = winner.def.name + ' TAKES ROUND ' + G.round;
    loser.state = 'hit';
    loser.stateT = 0;
    sfx.round();
  }
  celebrate(winner);
}

function spawnHitFx(e) {
  const r = rng;
  const count = e.kind === 'kick' ? 16 : 11;
  for (let i = 0; i < count; i++) {
    const a = rngRange(r, 0, Math.PI * 2);
    const sp = rngRange(r, 2, 7.5);
    G.particles.push({
      kind: 'spark', x: e.x, y: e.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      life: 12, maxLife: 16, size: 3,
    });
  }
  G.particles.push({ kind: 'ring', x: e.x, y: e.y, vx: 0, vy: 0, life: 9, maxLife: 13, size: 36 });
  G.dmgNums.push({
    x: e.x + rngRange(r, -8, 8), y: e.y - 34, vy: -1.4,
    life: 34, maxLife: 34, size: e.kind === 'kick' ? 36 : 30,
    text: String(e.dmg), color: e.kind === 'kick' ? '#ff5a4d' : '#ffd24d',
  });
  G.hitstop = HITSTOP[e.kind] || 5;
  G.shakeMag = SHAKE[e.kind] || 4;
  if (e.kind === 'kick') sfx.kick(); else sfx.punch();
}

function spawnBlockFx(e) {
  for (let i = 0; i < 6; i++) {
    const a = rngRange(rng, -0.9, 0.9) + (e.x < 640 ? 0 : Math.PI);
    G.particles.push({
      kind: 'spark', x: e.x, y: e.y,
      vx: Math.cos(a) * 4, vy: Math.sin(a) * 4,
      life: 8, maxLife: 11, size: 2,
    });
  }
  G.dmgNums.push({ x: e.x, y: e.y - 30, vy: -1, life: 24, maxLife: 24, size: 22, text: '1', color: '#9fd8ff' });
  sfx.block();
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      spawnHitFx(e);
      if (e.ko && G.mode === 'fight') {
        const loser = G.fighters.find((f) => f.hp <= 0);
        const winner = G.fighters.find((f) => f.hp > 0);
        if (loser && winner) endRound(winner, loser, 'ko');
      }
    } else if (e.type === 'block') {
      spawnBlockFx(e);
    } else if (e.type === 'swing') {
      sfx.swing();
    } else if (e.type === 'jump') {
      sfx.jump();
    }
  }
}

function updateParticles() {
  for (const p of G.particles) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'dust') { p.vx *= 0.96; p.vy *= 0.96; }
    p.life--;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const n of G.dmgNums) {
    n.y += n.vy;
    n.life--;
  }
  G.dmgNums = G.dmgNums.filter((n) => n.life > 0);
}

function step() {
  G.frame++;
  G.time += 1 / 60;
  G.modeT++;
  G.bannerT++;
  updateEmbers(G.embers, G.frame);
  updateParticles();

  // Camera: ease toward the target zoom, decay shake.
  const targetZoom = G.mode === 'roundEnd' ? 1.22 : 1.0;
  G.camera.zoom += (targetZoom - G.camera.zoom) * 0.05;
  G.shakeMag *= 0.86;
  if (G.shakeMag > 0.3) {
    G.camera.shakeX = (rng() - 0.5) * 2 * G.shakeMag;
    G.camera.shakeY = (rng() - 0.5) * 2 * G.shakeMag;
  } else {
    G.camera.shakeX = 0;
    G.camera.shakeY = 0;
  }
  if (G.slowmo > 0) G.slowmo--;

  if (G.hitstop > 0) {
    G.hitstop--;
    return; // fighters frozen, world still renders
  }

  const [a, b] = G.fighters;

  if (G.mode === 'title') {
    // Attract demo: AI fights AI behind the title screen.
    const events = [];
    updateFighter(a, aiInput(a, b, G.frame, rng), b, events);
    updateFighter(b, aiInput(b, a, G.frame, rng), a, events);
    handleEvents(events);
    if (a.hp <= 0 || b.hp <= 0) {
      // Demo round over: reset quietly and keep fighting.
      const aw = a.wins;
      const bw = b.wins;
      resetFighters();
      G.fighters[0].wins = aw;
      G.fighters[1].wins = bw;
    }
    return;
  }

  if (G.mode === 'intro') {
    if (G.modeT === 55) {
      G.banner = 'FIGHT!';
      G.bannerSub = null;
      G.bannerT = 0;
      sfx.fight();
    }
    if (G.modeT >= 85) {
      G.mode = 'fight';
      G.banner = null;
      for (const f of G.fighters) { f.state = 'idle'; f.stateT = 0; }
    }
    return;
  }

  if (G.mode === 'fight') {
    G.timer -= 1 / 60;
    if (G.timer <= 0) {
      G.timer = 0;
      const winner = a.hp === b.hp ? null : a.hp > b.hp ? a : b;
      if (winner) {
        const loser = winner === a ? b : a;
        endRound(winner, loser, 'time');
      } else {
        startRound(); // draw: replay the round
      }
      return;
    }
    const events = [];
    updateFighter(a, readPlayerInput(KEYS_P1), b, events);
    updateFighter(b, readPlayerInput(KEYS_P2), a, events);
    handleEvents(events);
    return;
  }

  if (G.mode === 'roundEnd') {
    const events = [];
    // Winner celebrates, loser stays down; no input.
    updateFighter(a, null, b, events);
    updateFighter(b, null, a, events);
    if (G.modeT >= 170) {
      const winner = a.wins > b.wins ? a : b;
      if (winner.wins >= WINS_TO_TAKE_MATCH) {
        G.mode = 'matchEnd';
        G.modeT = 0;
        sfx.win();
      } else {
        G.round++;
        startRound();
      }
    }
    return;
  }

  if (G.mode === 'matchEnd') {
    return;
  }
}

function handleMetaKeys() {
  if (G.mode === 'title' && anyKey()) {
    startMatch();
    return;
  }
  if (wasPressed('KeyP') && (G.mode === 'fight' || G.mode === 'intro')) {
    G.paused = !G.paused;
  }
  if (wasPressed('KeyR') && G.mode !== 'title') {
    startMatch();
  }
  if (G.mode === 'matchEnd' && anyKey()) {
    G.mode = 'title';
    G.modeT = 0;
    startDemo();
  }
}

function startDemo() {
  resetFighters();
  G.mode = 'title';
  G.modeT = 0;
  G.banner = null;
  G.camera.zoom = 1;
}

// Boot.
installInput();
window.addEventListener('keydown', () => ensureAudio(), { once: true });

if (shot) {
  // Deterministic screenshot scene: build the frozen state, render once.
  startDemo();
  applyShot(G, shot, seed);
  drawGame(ctx, G);
} else {
  startDemo();
  const STEP = 1 / 60;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (!G.paused) {
      acc += dt * (G.slowmo > 0 ? 0.35 : 1);
      let guard = 0;
      while (acc >= STEP && guard < 5) {
        handleMetaKeys();
        step();
        acc -= STEP;
        guard++;
      }
    } else {
      handleMetaKeys();
    }
    drawGame(ctx, G);
    endFrameInput();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
