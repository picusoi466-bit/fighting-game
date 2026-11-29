// Ember Clash — a simple fighting-game brain for the attract-mode demo (both
// fighters AI-driven behind the title screen) and for a CPU stand-in. It reads
// the same input object a human keyboard produces, so the fighter code never
// knows who is pressing the buttons.

import { STAGE } from './config.js';

// A tiny seeded RNG so the demo plays the same way every time it is staged.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Brain {
  constructor(seed) {
    this.rng = mulberry32(seed);
    this.plan = 'approach';
    this.planT = 0;
    this.aggression = 0.55 + this.rng() * 0.3;
  }

  // Returns this frame's input for `me` against `foe`.
  decide(me, foe, dt) {
    this.planT -= dt;
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x >= me.x ? 1 : -1;
    const out = { left: false, right: false, jump: false, block: false, punch: false, kick: false };

    if (this.planT <= 0) {
      this.planT = 0.25 + this.rng() * 0.45;
      const r = this.rng();
      if (dist > 150) {
        this.plan = r < 0.75 ? 'approach' : 'jumpIn';
      } else if (dist < 70) {
        this.plan = r < 0.2 ? 'retreat' : r < 0.55 ? 'attack' : 'block';
      } else {
        this.plan = r < this.aggression ? 'attack' : r < 0.75 ? 'approach' : 'block';
      }
    }

    if (this.plan === 'approach') {
      if (dir > 0) out.right = true;
      else out.left = true;
    } else if (this.plan === 'retreat') {
      if (dir > 0) out.left = true;
      else out.right = true;
    } else if (this.plan === 'jumpIn') {
      if (dir > 0) out.right = true;
      else out.left = true;
      if (me.onGround && dist > 90) out.jump = true;
    } else if (this.plan === 'attack') {
      if (dist > 110) {
        if (dir > 0) out.right = true;
        else out.left = true;
      } else if (dist > 80) {
        out.kick = this.rng() < 0.7;
        out.punch = !out.kick;
      } else {
        out.punch = this.rng() < 0.65;
        out.kick = !out.punch;
      }
    } else if (this.plan === 'block') {
      out.block = true;
    }

    // Keep the fighters on the rooftop.
    if (me.x < STAGE.leftWall + 90) out.right = true;
    if (me.x > STAGE.rightWall - 90) out.left = true;
    return out;
  }
}
