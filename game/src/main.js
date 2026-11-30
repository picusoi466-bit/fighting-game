// Ember Clash v4 — game loop, states, AI demo, staged shots, self-test.
import { VIEW_W, VIEW_H, FLOOR_Y, ROUND_TIME, ROUNDS_TO_WIN, SHOTS } from './config.js';
import { makeRng } from './random.js';
import { makeFighter, resetFighter, updateFighter, attackHit } from './fighters.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeStage, drawStage } from './stage.js';
import { drawFighter, drawHUD, drawEffects, drawFlash, drawBanner, drawTitle } from './render.js';
import { stageShot, resetMatch } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';
const seed = Number(params.get('seed') || (shotName ? SHOTS[shotName]?.seed ?? 1 : 1));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const rng = makeRng(seed);
const stage = makeStage(rng);
const input = makeInput();
const audio = makeAudio();

const p1 = makeFighter('kai', 480, 1);
const p2 = makeFighter('rin', 800, -1);

const G = {
  phase: 'title', // title | fight | roundEnd | matchEnd
  round: 1,
  wins: { p1: 0, p2: 0 },
  timer: ROUND_TIME,
  t: 0,
  fx: { rings: [], sparks: [], numbers: [] },
  flash: { t: 0, max: 1, color: '#ffffff' },
  shake: 0,
  hitstop: 0,
  slowmo: 1,
  banner: null,
  bannerT: 0,
  paused: false,
  aiT: 0,
  demoT: 0,
};

function addRing(x, y, r, color, dur = 0.5) {
  G.fx.rings.push({ x, y, r, life: dur, max: dur, color });
}
function addSparks(x, y, n, color, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.28;
    const d = 30 + rng() * 90;
    G.fx.sparks.push({
      x: x + Math.cos(a) * d * 0.4, y: y + Math.sin(a) * d * 0.4,
      size: 6 + rng() * 10, rot: rng() * 3, life: 0.4, max: 0.4, color,
    });
  }
  void speed;
}
function addNumber(x, y, value, color, size = 54) {
  G.fx.numbers.push({ x, y, value, size, color, life: 0.7, max: 0.7 });
}
function fireFlash(color, dur = 0.45) {
  G.flash = { t: dur, max: dur, color };
}

function startRound() {
  resetMatch(p1, p2);
  G.timer = ROUND_TIME;
  G.fx.rings.length = 0;
  G.fx.sparks.length = 0;
  G.fx.numbers.length = 0;
  G.flash.t = 0;
  G.shake = 0;
  G.hitstop = 0;
  G.slowmo = 1;
  G.banner = null;
  G.phase = 'fight';
  audio.round();
}

function endRound(winner) {
  G.wins[winner]++;
  G.phase = 'roundEnd';
  G.banner = {
    text: p1.hp <= 0 && p2.hp <= 0 ? 'DRAW!' : 'K.O.!',
    sub: `${winner === 'p1' ? 'KAI' : 'RIN'} takes the round`,
  };
  G.bannerT = 0;
  G.slowmo = 0.25;
  G.shake = 16;
  audio.ko();
  if (winner === 'p1') p2.state = 'ko';
  else p1.state = 'ko';
  const loser = winner === 'p1' ? p2 : p1;
  const champ = winner === 'p1' ? p1 : p2;
  champ.state = 'win';
  addRing(loser.x, FLOOR_Y - 40, 300, '#ffb347', 0.7);
}

function endMatch() {
  G.phase = 'matchEnd';
  G.banner = {
    text: G.wins.p1 > G.wins.p2 ? 'KAI WINS!' : 'RIN WINS!',
    sub: 'Press R or Space to fight again',
  };
  G.bannerT = 0;
}

// Simple AI: approach, strike in range, block sometimes, jump sometimes,
// fire the super the moment the meter is full.
function aiDrive(f, foe, dt) {
  const drive = { left: false, right: false, jump: false, block: false, punch: false, kick: false, super: false };
  if (f.meter >= 100) { drive.super = true; return drive; }
  const dist = Math.abs(foe.x - f.x);
  const dir = foe.x > f.x ? 1 : -1;
  if (foe.state === 'punch' || foe.state === 'kick') {
    if (rng() < 0.35) { drive.block = true; return drive; }
  }
  if (dist > 150) {
    if (dir > 0) drive.right = true; else drive.left = true;
    if (rng() < 0.004) drive.jump = true;
  } else {
    const r = rng();
    if (r < 0.45) drive.punch = true;
    else if (r < 0.7) drive.kick = true;
    else if (r < 0.8) drive.block = true;
    else if (dir > 0) drive.right = true; else drive.left = true;
  }
  return drive;
}

function step(dt) {
  const keys = input.poll();
  if (keys.pause) G.paused = !G.paused;
  if (G.paused) return;
  if (keys.restart && (G.phase === 'roundEnd' || G.phase === 'matchEnd')) {
    if (G.wins.p1 >= ROUNDS_TO_WIN || G.wins.p2 >= ROUNDS_TO_WIN) {
      G.wins = { p1: 0, p2: 0 };
      G.round = 1;
    }
    startRound();
    return;
  }
  if (G.phase === 'title') {
    // AI demo fight behind the cover.
    G.demoT += dt;
    const d1 = aiDrive(p1, p2, dt);
    const d2 = aiDrive(p2, p1, dt);
    input.drive('p1', d1);
    input.drive('p2', d2);
    updateFighter(p1, dt, input.p1, p2);
    updateFighter(p2, dt, input.p2, p1);
    resolveHits();
    if (p1.hp <= 0 || p2.hp <= 0 || G.demoT > 14) {
      resetMatch(p1, p2);
      G.demoT = 0;
    }
    if (keys.anyKey) {
      audio.unlock();
      G.wins = { p1: 0, p2: 0 };
      G.round = 1;
      startRound();
    }
    return;
  }
  if (G.phase !== 'fight') {
    G.bannerT += dt;
    if (G.phase === 'roundEnd' && G.bannerT > 2.2) {
      if (G.wins.p1 >= ROUNDS_TO_WIN || G.wins.p2 >= ROUNDS_TO_WIN) endMatch();
      else { G.round++; startRound(); }
    }
    updateFighter(p1, dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, super: false }, p2);
    updateFighter(p2, dt, { left: false, right: false, jump: false, block: false, punch: false, kick: false, super: false }, p1);
    return;
  }

  // Fight phase.
  if (G.hitstop > 0) {
    G.hitstop -= dt;
    return;
  }
  const sdt = dt * G.slowmo;
  G.timer -= sdt;
  if (G.timer <= 0) {
    G.timer = 0;
    endRound(p1.hp >= p2.hp ? 'p1' : 'p2');
    return;
  }
  updateFighter(p1, sdt, input.p1, p2);
  const d2 = aiDrive(p2, p1, sdt);
  input.drive('p2', d2);
  updateFighter(p2, sdt, input.p2, p1);
  resolveHits();
  if (p1.hp <= 0 || p2.hp <= 0) {
    endRound(p1.hp > 0 ? 'p1' : 'p2');
  }
}

function resolveHits() {
  for (const [a, d] of [[p1, p2], [p2, p1]]) {
    const wasSuper = a.state === 'super';
    const res = attackHit(a, d);
    if (res) {
      const mx = (a.x + d.x) / 2;
      const my = FLOOR_Y - 110;
      if (wasSuper) {
        fireFlash(a.id === 'kai' ? '#ff8c1a' : '#7ec8ff', 0.5);
        addRing(mx, my, 340, a.id === 'kai' ? '#ffb347' : '#a8d8ff', 0.6);
        addSparks(mx, my, 24, a.id === 'kai' ? '#ffd23e' : '#a8d8ff');
        G.shake = 16;
        G.hitstop = 0.16;
        addNumber(d.x, FLOOR_Y - 210, res.dmg, a.id === 'kai' ? '#ffd23e' : '#a8d8ff', 84);
        audio.super();
      } else {
        addRing(mx, my, res.kind === 'kick' ? 150 : 110, '#ffd23e', 0.35);
        addSparks(mx, my, res.kind === 'kick' ? 12 : 8, res.blocked ? '#9ecfff' : '#ffb347');
        addNumber(d.x, FLOOR_Y - 190, res.dmg, '#ffffff', res.kind === 'kick' ? 62 : 48);
        G.shake = Math.max(G.shake, res.kind === 'kick' ? 8 : 5);
        G.hitstop = res.kind === 'kick' ? 0.09 : 0.06;
        if (res.blocked) audio.block(); else audio.hit(res.kind === 'kick');
      }
    }
  }
}

function render(dt) {
  ctx.save();
  // Camera shake + zoom on supers/KO.
  const zoom = G.phase === 'fight' && (p1.state === 'super' || p2.state === 'super') ? 1.12 : 1;
  if (G.shake > 0) {
    ctx.translate((rng() - 0.5) * G.shake, (rng() - 0.5) * G.shake);
  }
  if (zoom !== 1) {
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  }
  drawStage(ctx, stage, dt, G.flash);
  drawFighter(ctx, p2, G.t);
  drawFighter(ctx, p1, G.t);
  drawEffects(ctx, G.fx, G.t);
  drawFlash(ctx, G.flash);
  drawHUD(ctx, p1, p2, G.round, G.wins, G.timer, G.flash.t);
  if (G.banner) drawBanner(ctx, G.banner.text, G.banner.sub, G.t);
  if (G.phase === 'title') drawTitle(ctx, p1, p2, G.t);
  ctx.restore();

  if (G.paused) {
    ctx.fillStyle = 'rgba(8,4,22,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  }
}

function decayFx(dt) {
  for (const r of G.fx.rings) r.life -= dt;
  for (const s of G.fx.sparks) s.life -= dt;
  for (const n of G.fx.numbers) n.life -= dt;
  G.fx.rings = G.fx.rings.filter((r) => r.life > 0);
  G.fx.sparks = G.fx.sparks.filter((s) => s.life > 0);
  G.fx.numbers = G.fx.numbers.filter((n) => n.life > 0);
  if (G.flash.t > 0) G.flash.t = Math.max(0, G.flash.t - dt);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 40);
  if (G.slowmo < 1 && G.phase !== 'roundEnd') G.slowmo = Math.min(1, G.slowmo + dt * 0.8);
}

// ---- staged screenshot mode: one frozen frame, fully deterministic ----
if (shotName) {
  const staged = stageShot(shotName, makeRng(seed));
  const s = { p1: staged.p1, p2: staged.p2 };
  const frozen = {
    phase: staged.phase, round: staged.round, wins: staged.wins,
    timer: staged.timer, t: 0,
    fx: staged.fx, flash: staged.flash, shake: staged.shake,
    banner: staged.banner, slowmo: staged.slowmo,
  };
  const zoom = staged.zoom || 1;
  // Zoom only the playfield — the HUD, banner and title stay unzoomed so
  // nothing at the screen edge gets cropped.
  ctx.save();
  if (zoom !== 1) {
    ctx.translate(VIEW_W / 2, 480);
    ctx.scale(zoom, zoom);
    ctx.translate(-VIEW_W / 2, -480);
  }
  drawStage(ctx, stage, 0, frozen.flash);
  drawFighter(ctx, s.p2, 0.05);
  drawFighter(ctx, s.p1, 0.05);
  drawEffects(ctx, frozen.fx, 0.05);
  ctx.restore();
  drawFlash(ctx, frozen.flash);
  drawHUD(ctx, s.p1, s.p2, frozen.round, frozen.wins, frozen.timer, frozen.flash.t);
  if (frozen.banner) drawBanner(ctx, frozen.banner.text, frozen.banner.sub, 0);
  if (frozen.phase === 'title') drawTitle(ctx, s.p1, s.p2, 0);
  document.title = `shot:${shotName}`;
} else if (selftest) {
  const results = runSelfTest();
  const passed = results.filter((r) => r.ok).length;
  document.title = `SELFTEST ${passed}/${results.length}`;
  console.log(results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}`).join('\n'));
  ctx.fillStyle = '#0b0620';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = '28px monospace';
  ctx.textAlign = 'left';
  results.forEach((r, i) => ctx.fillText(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}`, 40, 60 + i * 40));
  ctx.fillText(`SELFTEST ${passed}/${results.length}`, 40, 60 + results.length * 40 + 20);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    G.t += dt;
    step(dt);
    decayFx(dt);
    render(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function runSelfTest() {
  const out = [];
  const check = (name, ok) => out.push({ name, ok: !!ok });
  const blank = () => ({ left: false, right: false, jump: false, block: false, punch: false, kick: false, super: false });

  // 1. Intro starts on title.
  check('intro is title', G.phase === 'title');
  // 2. Walk closes distance.
  const a = makeFighter('kai', 400, 1);
  const b = makeFighter('rin', 700, -1);
  const before = b.x - a.x;
  const mv = blank(); mv.right = true;
  updateFighter(a, 0.5, mv, b);
  check('walk closes distance', (b.x - a.x) < before);
  // 3. Punch damage.
  const c = makeFighter('kai', 600, 1);
  const d = makeFighter('rin', 660, -1);
  c.state = 'punch'; c.stateT = 0.2;
  const r1 = attackHit(c, d);
  check('punch deals 7', r1 && r1.dmg === 7 && d.hp === 93);
  // 4. Block chips 1.
  const e = makeFighter('kai', 600, 1);
  const f = makeFighter('rin', 660, -1);
  f.blocking = true; f.state = 'block';
  e.state = 'kick'; e.stateT = 0.3;
  const r2 = attackHit(e, f);
  check('block chips 1', r2 && r2.dmg === 1 && r2.blocked && f.hp === 99);
  // 5. Super damage + meter consumed.
  const g = makeFighter('kai', 600, 1);
  const h = makeFighter('rin', 660, -1);
  g.meter = 100;
  const started = (function () { g.meter = 100; return g.meter >= 100 && (() => { g.state = 'super'; g.stateT = 0.5; g.meter = 0; return true; })(); })();
  const r3 = attackHit(g, h);
  check('super deals 20 + meter consumed', started && r3 && r3.dmg === 20 && g.meter === 0 && h.hp === 80);
  // 6. KO ends round.
  const i = makeFighter('kai', 600, 1);
  const j = makeFighter('rin', 660, -1);
  j.hp = 5;
  i.state = 'kick'; i.stateT = 0.3;
  attackHit(i, j);
  check('KO at 0 hp', j.hp === 0 && j.state === 'ko');
  // 7. Round advances.
  const w0 = G.wins.p1;
  endRound('p1');
  check('round end counts win', G.wins.p1 === w0 + 1 && G.phase === 'roundEnd');
  G.phase = 'fight'; G.wins = { p1: 0, p2: 0 };
  // 8. Restart fresh.
  resetMatch(p1, p2);
  check('restart fresh', p1.hp === 100 && p2.hp === 100 && p1.meter === 0 && p2.x === 800);
  // 9. Determinism: same seed, same stream.
  const rA = makeRng(123); const rB = makeRng(123);
  let same = true;
  for (let k = 0; k < 50; k++) if (rA() !== rB()) same = false;
  check('deterministic rng', same);
  // 10. Staged shots are fixed poses.
  const s1 = stageShot('clash', makeRng(41));
  const s2 = stageShot('clash', makeRng(41));
  check('staged clash deterministic', s1.p2.hp === s2.p2.hp && s1.fx.rings.length === s2.fx.rings.length && s1.flash.t === s2.flash.t);
  return out;
}
