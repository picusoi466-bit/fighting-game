// Ember Clash — deterministic screenshot staging. ?shot=start|fight|ko|win
// puts the game into an exact, frozen scene so the four screenshots are real
// renders of the game's own code, taken in a browser, with nothing composited.

import { STAGE } from './config.js';

// A burst of sparks frozen mid-flight at the impact point.
function stagedSparks(world, x, y, big) {
  const n = big ? 14 : 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const sp = big ? 420 : 320;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * sp * (0.6 + (i % 3) * 0.2),
      vy: Math.sin(a) * sp * 0.6 - 60,
      life: 0.5, max: 0.5,
      color: i % 2 ? '#ffd23f' : '#ff7a1a',
      big,
    });
  }
}

export function applyShot(world, name) {
  const [kai, rin] = world.fighters;
  world.particles.length = 0;
  world.numbers.length = 0;
  world.shake = 0;
  world.flash = 0;
  world.hitstop = 0;
  world.timeScale = 1;
  world.t = 2.4; // a fixed clock, so lanterns and embers sit still
  kai.roundsWon = 0;
  rin.roundsWon = 0;
  kai.displayHp = kai.hp;
  rin.displayHp = rin.hp;

  if (name === 'start') {
    world.phase = 'title';
    world.timer = 60;
    world.round = 1;
    kai.reset(700);
    rin.reset(1000);
    kai.state = 'idle';
    rin.state = 'idle';
    world.banner = null;
  } else if (name === 'fight') {
    world.phase = 'fight';
    world.timer = 47;
    world.round = 1;
    kai.reset(742);
    rin.reset(878);
    kai.hp = 100;
    rin.hp = 76;
    kai.displayHp = 100;
    rin.displayHp = 76;
    // KAI's kick is mid-swing, its foot about to meet RIN's guard.
    kai.state = 'kick';
    kai.stateT = 12;
    kai.facing = 1;
    rin.state = 'hit';
    rin.stateT = 3;
    rin.flash = 5;
    rin.facing = -1;
    stagedSparks(world, 852, 560, true);
    world.numbers.push({ x: 878, y: 480, text: '-12', color: '#ffd23f', life: 0.7, max: 0.7 });
    world.banner = null;
  } else if (name === 'ko') {
    world.phase = 'roundEnd';
    world.timer = 32;
    world.round = 1;
    kai.reset(760);
    rin.reset(930);
    kai.hp = 58;
    rin.hp = 0;
    kai.displayHp = 58;
    rin.displayHp = 0;
    kai.roundsWon = 1;
    kai.state = 'idle';
    kai.facing = 1;
    rin.state = 'ko';
    rin.facing = -1;
    rin.x = 930;
    rin.y = STAGE.groundY;
    stagedSparks(world, 900, 600, true);
    world.banner = { text: 'K.O.!', sub: 'KAI takes round 1', color: '#ff5a3c', big: true, scale: 1 };
  } else if (name === 'win') {
    world.phase = 'over';
    world.timer = 0;
    world.round = 3;
    kai.reset(700);
    rin.reset(1000);
    kai.hp = 41;
    rin.hp = 0;
    kai.displayHp = 41;
    rin.displayHp = 0;
    kai.roundsWon = 2;
    rin.roundsWon = 0;
    kai.state = 'win';
    kai.facing = 1;
    rin.state = 'ko';
    rin.facing = -1;
    rin.x = 1000;
    rin.y = STAGE.groundY;
    world.banner = null;
  } else {
    world.phase = 'title';
    world.timer = 60;
    world.round = 1;
    kai.reset(700);
    rin.reset(1000);
    world.banner = null;
  }
}
