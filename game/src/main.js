// Ember Clash — the shell. One file, one job: boot the canvas, run the
// fixed-step loop, wire keyboard input to the two fighters, and handle the
// three ways the game opens: played (?), staged for a screenshot
// (?shot=clash|title|ko|fight&seed=1), or self-tested (?selftest=1).
import { GROUND_Y, KEYS, PAUSE_KEY, RESTART_KEYS, STEP, VIEW_H, VIEW_W } from './config.js';
import { createStage, updateStage } from './stage.js';
import { aiInput, createMatch, stepMatch } from './fighters.js';
import { createKeyboard, readFighter, IDLE_INPUT } from './input.js';
import { drawFrame } from './render.js';
import { initAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

const stage = createStage(seed);
let match = createMatch(seed);
match.stage = stage;

function drainEvents() {
  for (const ev of match.events) {
    sfx(ev === 'specialHit' ? 'special' : ev);
  }
  match.events.length = 0;
}

if (shotName) {
  // A staged scene, rendered frozen: the same frame every time.
  const staged = stageShot(shotName, match);
  const render = () => {
    drawFrame(ctx, match, staged.screen);
    requestAnimationFrame(render);
  };
  render();
} else if (selftest) {
  runSelftest();
  drawFrame(ctx, match, 'fight');
} else {
  const kb = createKeyboard();
  let screen = 'title';
  let paused = false;

  const startFight = () => {
    if (screen !== 'title') return;
    initAudio();
    sfx('select');
    match = createMatch(seed);
    match.stage = stage;
    screen = 'fight';
  };
  window.addEventListener('keydown', (e) => {
    initAudio();
    if (screen === 'title') {
      startFight();
      return;
    }
    if (e.code === PAUSE_KEY) paused = !paused;
    if (RESTART_KEYS.includes(e.code) && match.phase === 'matchEnd') {
      match = createMatch(seed);
      match.stage = stage;
    }
  });
  canvas.addEventListener('pointerdown', () => {
    initAudio();
    startFight();
  });

  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        acc -= STEP;
        guard += 1;
        if (screen === 'title') {
          stepMatch(match, STEP, aiInput(match, match.kai, match.rin), aiInput(match, match.rin, match.kai));
        } else {
          stepMatch(match, STEP, readFighter(kb, KEYS.p1), readFighter(kb, KEYS.p2));
        }
        updateStage(match.stage, STEP, match.time);
        kb.clearEdges();
      }
      drainEvents();
    }
    drawFrame(ctx, match, screen);
  };
  requestAnimationFrame(frame);
}

// The self-test: scripted inputs drive the real rules and check each one.
// Results go to #selftest and window.__selftest, so a headless run can read them.
function runSelftest() {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  const m = createMatch(1);
  m.stage = createStage(1);

  for (let i = 0; i < 60; i += 1) stepMatch(m, STEP, IDLE_INPUT, IDLE_INPUT);
  check('intro-to-fight', m.phase === 'fight', m.phase);

  const d0 = Math.abs(m.kai.x - m.rin.x);
  for (let i = 0; i < 40; i += 1) stepMatch(m, STEP, { ...IDLE_INPUT, move: 1 }, { ...IDLE_INPUT, move: -1 });
  const d1 = Math.abs(m.kai.x - m.rin.x);
  check('walk-closes-distance', d1 < d0, `${d0.toFixed(0)}->${d1.toFixed(0)}`);

  let landed = false;
  const hpBefore = m.rin.hp;
  for (let i = 0; i < 300 && !landed; i += 1) {
    const inp = i % 40 === 0
      ? { ...IDLE_INPUT, punch: true }
      : Math.abs(m.kai.x - m.rin.x) > 130 ? { ...IDLE_INPUT, move: 1 } : IDLE_INPUT;
    stepMatch(m, STEP, inp, IDLE_INPUT);
    if (m.rin.hp < hpBefore) landed = true;
  }
  check('punch-deals-damage', landed, `rin hp ${m.rin.hp}`);

  // Each check below starts from a known duel stance, so a leftover
  // attack state from the previous check can never swallow its input.
  const stageDuel = () => {
    for (const f of [m.kai, m.rin]) {
      f.state = 'idle';
      f.t = 0;
      f.vx = 0;
      f.vy = 0;
      f.y = GROUND_Y;
      f.hasHit = false;
      f.specialFired = false;
      f.blockstun = 0;
    }
    m.kai.x = 440;
    m.kai.facing = 1;
    m.rin.x = 540;
    m.rin.facing = -1;
    m.kai.hp = 100;
    m.rin.hp = 100;
    m.kai.meter = 0;
    m.rin.meter = 0;
  };

  stageDuel();
  const hpB = m.rin.hp;
  // The punch goes out on frame 10, not frame 0: the previous check can
  // leave a few frames of hitstop behind, and inputs during hitstop are
  // frozen with everything else, so a frame-0 punch would be swallowed.
  for (let i = 0; i < 50; i += 1) {
    stepMatch(m, STEP, i === 10 ? { ...IDLE_INPUT, punch: true } : IDLE_INPUT, { ...IDLE_INPUT, block: true });
  }
  check('block-chips-only', m.rin.hp === hpB - 1, `hp ${hpB}->${m.rin.hp}`);

  stageDuel();
  m.kai.meter = 100;
  const hpS = m.rin.hp;
  for (let i = 0; i < 90; i += 1) {
    stepMatch(m, STEP, i === 0 ? { ...IDLE_INPUT, special: true } : IDLE_INPUT, IDLE_INPUT);
  }
  check('special-deals-damage', m.rin.hp < hpS, `hp ${hpS}->${m.rin.hp}`);
  check('special-consumes-meter', m.kai.meter < 100, `meter ${m.kai.meter}`);

  stageDuel();
  m.rin.hp = 5;
  for (let i = 0; i < 200 && m.phase !== 'roundEnd'; i += 1) {
    stepMatch(m, STEP, i % 30 === 0 ? { ...IDLE_INPUT, punch: true } : IDLE_INPUT, IDLE_INPUT);
  }
  check('ko-ends-round', m.phase === 'roundEnd' && m.roundWinner === m.kai, m.phase);
  const roundBefore = m.round;
  for (let i = 0; i < 140; i += 1) stepMatch(m, STEP, IDLE_INPUT, IDLE_INPUT);
  check('round-advances', m.round === roundBefore + 1 && m.kai.hp === 100, `round ${m.round}, hp ${m.kai.hp}`);

  const m2 = createMatch(1);
  check('restart-fresh', m2.round === 1 && m2.kai.hp === 100 && m2.phase === 'intro', '');

  const runDemo = () => {
    const a = createMatch(7);
    a.stage = createStage(7);
    for (let i = 0; i < 240; i += 1) stepMatch(a, STEP, aiInput(a, a.kai, a.rin), aiInput(a, a.rin, a.kai));
    return [a.kai.x.toFixed(2), a.kai.hp, a.rin.x.toFixed(2), a.rin.hp, a.round];
  };
  const demoA = runDemo();
  const demoB = runDemo();
  check('deterministic', JSON.stringify(demoA) === JSON.stringify(demoB), JSON.stringify(demoA));

  const passed = results.filter((r) => r.ok).length;
  const text = [
    `SELFTEST ${passed}/${results.length} passed`,
    ...results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name} ${r.detail}`),
  ].join('\n');
  document.getElementById('selftest').textContent = text;
  document.title = `selftest ${passed}/${results.length}`;
  window.__selftest = text;
}
