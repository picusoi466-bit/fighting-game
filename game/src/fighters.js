// Fighters: state, movement, attacks, blocking, supers, damage, stun/knockback.
// Balance numbers come from config.js and are not retuned here.
import { FIGHTERS, FLOOR_Y, VIEW_W } from './config.js';

export function makeFighter(id, x, facing) {
  const c = FIGHTERS[id];
  return {
    id, cfg: c,
    x, y: FLOOR_Y,
    vx: 0, vy: 0,
    facing, // 1 = right, -1 = left
    hp: 100,
    ghost: 0, // ghost damage bar trails hp
    meter: 0, // 0..100, fills on landed hits
    state: 'idle', // idle | walk | jump | punch | kick | block | hit | ko | super | win
    stateT: 0,
    attackHasHit: false,
    superHasHit: false,
    blocking: false,
    slowT: 0, // frost slow remaining
    onGround: true,
    walkCycle: 0,
    trail: [], // {x, y, kind, life}
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = FLOOR_Y; f.vx = 0; f.vy = 0;
  f.facing = facing;
  f.hp = 100; f.ghost = 0; f.meter = 0;
  f.state = 'idle'; f.stateT = 0;
  f.attackHasHit = false; f.superHasHit = false;
  f.blocking = false; f.slowT = 0; f.onGround = true;
  f.trail.length = 0;
}

const GRAVITY = 2400;
const JUMP_V = -880;

function startAttack(f, kind) {
  const c = f.cfg;
  f.state = kind;
  f.stateT = kind === 'punch' ? c.punchTime : c.kickTime;
  f.attackHasHit = false;
  f.vx = 0;
}

export function startSuper(f) {
  if (f.meter < 100 || f.state === 'ko') return false;
  f.meter = 0;
  f.state = 'super';
  f.stateT = 0.55;
  f.superHasHit = false;
  f.vx = 0;
  return true;
}

// Apply one attack frame: returns {hit, dmg, blocked} or null.
export function attackHit(attacker, defender) {
  const c = attacker.cfg;
  const kind = attacker.state;
  if (kind !== 'punch' && kind !== 'kick' && kind !== 'super') return null;
  if (attacker.attackHasHit && kind !== 'super') return null;
  if (attacker.superHasHit && kind === 'super') return null;

  const reach = kind === 'punch' ? c.punchReach : kind === 'kick' ? c.kickReach : 260;
  const ax = attacker.x + attacker.facing * (attacker.cfg.width / 2);
  const dx = defender.x - ax;
  const inFront = Math.sign(dx) === attacker.facing || Math.abs(dx) < 10;
  const dist = Math.abs(dx);
  if (!inFront || dist > reach + defender.cfg.width / 2) return null;

  let dmg = kind === 'punch' ? c.punchDmg : kind === 'kick' ? c.kickDmg : c.superDmg;
  let blocked = false;
  if (defender.blocking && defender.state === 'block' && defender.state !== 'ko') {
    dmg = 1; // chip damage only
    blocked = true;
  }
  if (kind === 'super') attacker.superHasHit = true;
  else attacker.attackHasHit = true;

  defender.hp = Math.max(0, defender.hp - dmg);
  defender.ghost = Math.max(defender.ghost, defender.hp + dmg);
  if (defender.hp > 0) {
    defender.state = 'hit';
    defender.stateT = blocked ? 0.12 : kind === 'super' ? 0.55 : 0.28;
    defender.vx = attacker.facing * (kind === 'super' ? 620 : kind === 'kick' ? 380 : 220);
    if (kind === 'super' && attacker.id === 'rin') defender.slowT = attacker.cfg.superSlow;
  } else {
    defender.state = 'ko';
    defender.stateT = 0;
    defender.vx = attacker.facing * 300;
  }
  // Meter fills on landed hits (attacker only, unblocked).
  if (!blocked) attacker.meter = Math.min(100, attacker.meter + (kind === 'super' ? 0 : kind === 'kick' ? 14 : 9));
  return { hit: true, dmg, blocked, kind };
}

export function updateFighter(f, dt, input, foe) {
  const c = f.cfg;
  f.stateT = Math.max(0, f.stateT - dt);
  if (f.slowT > 0) f.slowT = Math.max(0, f.slowT - dt);
  const slow = f.slowT > 0 ? 0.55 : 1;
  const speed = c.walk * slow;

  // Ghost damage bar catches up to hp.
  if (f.ghost > f.hp) f.ghost = Math.max(f.hp, f.ghost - dt * 28);

  // Trail particles decay.
  for (const t of f.trail) t.life -= dt;
  f.trail = f.trail.filter((t) => t.life > 0);

  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= Math.max(0, 1 - dt * 6);
    f.x += f.vx * dt;
    f.x = clampX(f);
    return;
  }
  if (f.state === 'hit' || f.state === 'super') {
    if (f.state === 'hit' && f.stateT <= 0) f.state = 'idle';
    if (f.state === 'super' && f.stateT <= 0) f.state = 'idle';
    f.vx *= Math.max(0, 1 - dt * 4);
    f.x += f.vx * dt;
    f.x = clampX(f);
    return;
  }
  if ((f.state === 'punch' || f.state === 'kick') && f.stateT <= 0) {
    f.state = 'idle';
  }
  if (f.state === 'punch' || f.state === 'kick') {
    f.x += f.vx * dt;
    f.x = clampX(f);
    return;
  }

  // Grounded controls.
  f.blocking = false;
  const move = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  if (input.block && f.onGround) {
    f.state = 'block';
    f.blocking = true;
    f.vx = 0;
  } else if (input.jump && f.onGround) {
    f.state = 'jump';
    f.vy = JUMP_V;
    f.onGround = false;
    f.vx = move * speed;
  } else if (input.punch) {
    startAttack(f, 'punch');
  } else if (input.kick) {
    startAttack(f, 'kick');
  } else if (input.super) {
    startSuper(f);
  } else if (move !== 0 && f.onGround) {
    f.state = 'walk';
    f.vx = move * speed;
    f.walkCycle += dt * 11;
    f.facing = move;
  } else {
    f.state = 'idle';
    f.vx = 0;
  }

  // Air physics.
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') f.state = 'idle';
    }
  }
  f.x += f.vx * dt;
  f.x = clampX(f);

  // Face the foe when idle/walking.
  if (f.state === 'idle' || f.state === 'walk') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // Attack trail sparks while punching/kicking.
  if (f.state === 'punch' || f.state === 'kick') {
    const tx = f.x + f.facing * (c.width / 2 + 26);
    f.trail.push({ x: tx, y: f.y - c.height * 0.55, kind: c.trail, life: 0.22 });
  }
}

function clampX(f) {
  const half = f.cfg.width / 2;
  return Math.max(40 + half, Math.min(VIEW_W - 40 - half, f.x));
}
