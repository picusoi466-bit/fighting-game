// Ember Clash — screenshot scenes. One file, one job: drive the real match
// forward from a fresh seeded world, with scripted inputs or the demo AI,
// and freeze it on the frame each screenshot needs. Every pixel still
// comes from the game's own render code, and the same seed always gives
// the same frame.
import { STEP } from './config.js';
import { aiInput, createMatch, stepMatch } from './fighters.js';
import { IDLE_INPUT } from './input.js';

function run(match, frames, script) {
  for (let i = 0; i < frames; i += 1) {
    const [inKai, inRin] = script(i);
    stepMatch(match, STEP, inKai, inRin);
  }
}

function both(moveKai, moveRin) {
  return () => [{ ...IDLE_INPUT, move: moveKai }, { ...IDLE_INPUT, move: moveRin }];
}

// Title: five seconds of AI demo behind the cover screen.
function titleScene(match) {
  run(match, 300, () => [aiInput(match, match.kai, match.rin), aiInput(match, match.rin, match.kai)]);
  return { screen: 'title' };
}

// Clash: both walk in, KAI kicks as RIN steps in to punch — frozen on the
// frame the kick lands, ring, sparks and a big "12" in the air. The camera
// is pushed in a little so the fighters fill the cover frame.
function clashScene(match) {
  match.zoom = 1.12;
  match.zoomTarget = 1.12;
  run(match, 60, both(0, 0)); // let the ROUND 1 intro play out
  run(match, 30, both(1, -1));
  let frozen = false;
  for (let i = 0; i < 90 && !frozen; i += 1) {
    const inKai = { ...IDLE_INPUT };
    const inRin = { ...IDLE_INPUT };
    if (i === 0) inKai.kick = true;
    if (i === 6) inRin.punch = true;
    stepMatch(match, STEP, inKai, inRin);
    if (match.hitstop > 0) frozen = true;
  }
  return { screen: 'fight' };
}

// Fight: a real exchange — punches, a blocked kick, a kick back — ending
// mid-kick with KAI's super meter full and RIN's nearly there.
function fightScene(match) {
  match.kai.meter = 100;
  match.rin.meter = 58;
  run(match, 60, both(0, 0));
  run(match, 30, both(1, -1));
  const script = (i) => {
    const inKai = { ...IDLE_INPUT };
    const inRin = { ...IDLE_INPUT };
    if (i === 0) inKai.punch = true;
    if (i === 26) inKai.punch = true;
    if (i >= 48 && i < 66) inRin.block = true;
    if (i === 52) inKai.kick = true;
    if (i === 78) inRin.kick = true;
    if (i === 108) inKai.punch = true;
    if (i === 128) inRin.punch = true;
    if (i === 148) inKai.kick = true;
    if (i >= 150) inKai.move = 0;
    return [inKai, inRin];
  };
  run(match, 162, script);
  return { screen: 'fight' };
}

// KO: the genuine round-end state, staged at its most dramatic frame —
// RIN down, KAI in his win pose, K.O. banner up, camera zoomed in.
function koScene(match) {
  run(match, 60, both(0, 0));
  run(match, 30, both(1, -1));
  const { kai, rin } = match;
  rin.hp = 0;
  rin.state = 'ko';
  rin.t = 0.6;
  rin.vx = -200;
  rin.x = kai.x + 170;
  kai.state = 'win';
  kai.t = 0.5;
  kai.wins = 1;
  kai.meter = 100;
  match.phase = 'roundEnd';
  match.phaseT = 0.6;
  match.roundWinner = kai;
  match.timeout = false;
  match.timer = 41;
  match.zoom = 1.22;
  match.zoomTarget = 1.22;
  match.slowmoT = 0.4;
  match.shake = 8;
  match.banner = { text: 'K.O.!', sub: 'KAI takes the round', t: 0.6, dur: 1.9 };
  match.rings.push({ x: rin.x, y: rin.y - 100, r: 60, vr: 700, t: 0.1, dur: 0.6, color: '#ff7a1a', width: 9 });
  match.sparks.push({ x: rin.x - 40, y: rin.y - 140, t: 0.05, dur: 0.3, kind: 'hit', color: '#ffc46b' });
  match.numbers.push({ x: rin.x - 40, y: rin.y - 190, text: '12', color: '#ffc46b', t: 0.05, dur: 0.7, size: 40 });
  return { screen: 'fight' };
}

export function stageShot(name, match) {
  if (name === 'title') return titleScene(match);
  if (name === 'clash') return clashScene(match);
  if (name === 'fight') return fightScene(match);
  if (name === 'ko') return koScene(match);
  return titleScene(match);
}

// A fresh match with its stage, for the shot and self-test modes.
export function freshMatch(seed, createStage) {
  const match = createMatch(seed);
  match.stage = createStage(seed);
  return match;
}
