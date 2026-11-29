// Ember Clash v2 — fighters: state, physics, attacks, blocking, AI.
// A fighter is a plain state object; updateFighter steps it one 60 fps frame
// and returns events (hits, sounds) for the game loop to turn into effects.

import { GRAVITY, GROUND_Y, FIGHTER_DEFS, ATTACK_FRAMES } from './config.js';
import { rngRange } from './random.js';

export function makeFighter(defKey, x, dir) {
  const def = FIGHTER_DEFS[defKey];
  return {
    defKey,
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    dir, // 1 faces right, -1 faces left
    state: 'idle', // idle | walk | jump | attack | hit | block | ko | win | intro
    stateT: 0,
    hp: def.hp,
    hpGhost: def.hp, // trailing white bar, catches up slowly
    wins: 0,
    blocking: false,
    attackKind: null,
    attackHasHit: false,
    onGround: true,
    flash: 0, // white hit flash frames
    ai: null, // { nextThink, plan } when computer-controlled
  };
}

export function fighterBodyBox(f) {
  const w = f.def.width;
  const h = f.state === 'ko' ? 30 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

// Attack hitbox while the attack is in its active frames, else null.
export function fighterAttackBox(f) {
  if (f.state !== 'attack' || !f.attackKind) return null;
  const spec = f.def[f.attackKind];
  const frames = ATTACK_FRAMES[f.attackKind];
  const t = f.stateT;
  if (t < frames.startup || t >= frames.startup + frames.active) return null;
  const reach = spec.reach;
  const x0 = f.dir === 1 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  return {
    x: x0,
    y: f.y - spec.height - (f.attackKind === 'kick' ? 26 : 52),
    w: reach,
    h: spec.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function startAttack(f, kind) {
  f.state = 'attack';
  f.stateT = 0;
  f.attackKind = kind;
  f.attackHasHit = false;
  f.vx = 0;
}

// Resolve one attack against the other fighter. Returns a hit event or null.
function resolveAttack(att, def, events) {
  const box = fighterAttackBox(att);
  if (!box || att.attackHasHit) return;
  const body = fighterBodyBox(def);
  if (!boxesOverlap(box, body)) return;
  att.attackHasHit = true;
  const spec = att.def[att.attackKind];
  const blocked = def.state === 'block' || (def.blocking && def.state !== 'hit' && def.state !== 'attack');
  const facingAttacker = (def.dir === 1 && att.x < def.x) || (def.dir === -1 && att.x > def.x);
  const dmg = blocked && facingAttacker ? 1 : spec.dmg;
  def.hp = Math.max(0, def.hp - dmg);
  def.flash = 4;
  if (blocked && facingAttacker) {
    def.state = 'block';
    def.stateT = 0;
    def.vx = def.dir * 0; // chip: no knockback
    events.push({ type: 'block', x: def.x - def.dir * 30, y: def.y - 80, dmg });
  } else {
    def.state = 'hit';
    def.stateT = 0;
    def._lastHitKind = att.attackKind;
    def.vx = (att.x < def.x ? 1 : -1) * (att.attackKind === 'kick' ? 7 : 4.5);
    def.vy = att.attackKind === 'kick' ? -3 : 0;
    def.onGround = att.attackKind === 'kick' ? false : def.onGround;
    const cx = (box.x + box.w / 2 + body.x + body.w / 2) / 2;
    const cy = (box.y + box.h / 2 + body.y + body.h / 2) / 2;
    events.push({ type: 'hit', kind: att.attackKind, x: cx, y: cy, dmg, ko: def.hp <= 0 });
  }
}

// Step one fighter for one frame. `input` is {left,right,jump,block,punch,kick}
// (or null when the fighter is controlled by the round flow), `other` is the
// opponent for facing and hit checks. Mutates `events` with hit/block events.
export function updateFighter(f, input, other, events) {
  f.stateT++;
  if (f.flash > 0) f.flash--;
  // Trailing ghost health bar catches up to real health.
  if (f.hpGhost > f.hp) f.hpGhost = Math.max(f.hp, f.hpGhost - 0.35);

  if (f.state === 'ko' || f.state === 'win' || f.state === 'intro') {
    // No control while down, celebrating, or posing for the intro.
    if (f.state === 'ko') { f.vx *= 0.8; }
    applyPhysics(f);
    return;
  }

  // Face the opponent while standing.
  if (f.state !== 'attack' && f.state !== 'hit') {
    f.dir = other.x >= f.x ? 1 : -1;
  }

  if (f.state === 'hit') {
    // Hitstun: punch 14 frames, kick 20. Then recover.
    const limit = f._lastHitKind === 'kick' ? 20 : 14;
    if (f.stateT >= limit) { f.state = 'idle'; f.stateT = 0; }
    applyPhysics(f);
    return;
  }

  if (f.state === 'attack') {
    const frames = ATTACK_FRAMES[f.attackKind];
    resolveAttack(f, other, events);
    if (f.stateT >= frames.startup + frames.active + frames.recover) {
      f.state = 'idle';
      f.stateT = 0;
      f.attackKind = null;
    }
    applyPhysics(f);
    return;
  }

  if (f.state === 'block') {
    if (f.stateT >= 8 && !(input && input.block)) {
      f.state = 'idle';
      f.stateT = 0;
    }
    applyPhysics(f);
    return;
  }

  // Grounded control.
  f.blocking = !!(input && input.block && f.onGround);
  if (input && input.block && f.onGround) {
    f.state = 'block';
    f.stateT = 0;
    f.vx = 0;
  } else if (input && input.punch) {
    startAttack(f, 'punch');
    events.push({ type: 'swing', kind: 'punch' });
  } else if (input && input.kick) {
    startAttack(f, 'kick');
    events.push({ type: 'swing', kind: 'kick' });
  } else if (input && input.jump && f.onGround) {
    f.vy = f.def.jumpVel;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    events.push({ type: 'jump' });
  } else if (input && (input.left || input.right)) {
    const dir = input.left ? -1 : 1;
    f.vx = dir * f.def.walk / 60;
    f.state = f.onGround ? 'walk' : 'jump';
  } else {
    f.vx = 0;
    if (f.onGround) f.state = 'idle';
  }
  applyPhysics(f);
}

function applyPhysics(f) {
  f.x += f.vx;
  f.y += f.vy;
  if (!f.onGround) {
    f.vy += GRAVITY;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  // Rooftop bounds.
  const minX = 70;
  const maxX = 1210;
  if (f.x < minX) f.x = minX;
  if (f.x > maxX) f.x = maxX;
  // Fighters cannot pass through each other on the ground.
  if (f._other) {
    const o = f._other;
    const gap = (f.def.width + o.def.width) / 2 - 6;
    if (f.onGround && o.onGround && Math.abs(f.y - o.y) < 40 && Math.abs(f.x - o.x) < gap) {
      f.x = o.x + (f.x < o.x ? -gap : gap);
    }
  }
}

// --- Simple AI: approach, strike in range, block sometimes, jump rarely. ---
export function makeAi(seed) {
  return { rng: null, seed, nextThink: 0, plan: { left: false, right: false, jump: false, block: false, punch: false, kick: false } };
}

export function aiInput(f, other, frame, rng) {
  const ai = f.ai;
  const plan = { left: false, right: false, jump: false, block: false, punch: false, kick: false };
  if (frame < ai.nextThink) return ai.plan;
  ai.nextThink = frame + 8 + Math.floor(rng() * 10);
  const dist = Math.abs(other.x - f.x);
  const toward = other.x > f.x ? 'right' : 'left';
  const roll = rng();
  if (other.state === 'attack' && dist < 140 && roll < 0.35) {
    plan.block = true;
  } else if (dist > 110) {
    plan[toward] = true;
    if (roll < 0.06) plan.jump = true;
  } else if (dist > 60) {
    plan[toward] = true;
    if (roll < 0.45) plan.punch = true;
  } else {
    if (roll < 0.4) plan.kick = true;
    else if (roll < 0.7) plan.punch = true;
    else plan.block = true;
  }
  // Occasional retreat after attacking.
  if (f.state === 'attack' && roll < 0.2) plan[toward === 'right' ? 'left' : 'right'] = true;
  ai.plan = plan;
  return plan;
}

// Knock a fighter down for the KO.
export function knockOut(f, dir) {
  f.state = 'ko';
  f.stateT = 0;
  f.vx = dir * 6;
  f.vy = -6;
  f.onGround = false;
  f.hp = 0;
}

export function celebrate(f) {
  f.state = 'win';
  f.stateT = 0;
  f.vx = 0;
}
