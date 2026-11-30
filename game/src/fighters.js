// Ember Clash — the fight itself. One file, one job: fighter state, the
// match rules (rounds, timer, hitstop, meter, specials, KO) and the AI that
// plays the demo behind the title screen. The renderer only reads this
// state; it never changes it.
import {
  BODY_HALF_W, BODY_H, FIGHTERS, GRAVITY, GROUND_Y, ROUNDS_TO_WIN,
  ROUND_TIME, STEP, WALK_MAX_X, WALK_MIN_X,
} from './config.js';
import { mulberry32 } from './random.js';

export function createFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: def.hp, meter: 0, wins: 0,
    state: 'idle', t: 0, stun: 0, blockstun: 0,
    hasHit: false, specialFired: false, slowUntil: 0, flash: 0,
    trail: [], ai: { move: 0, block: false, cool: 0, attack: null, attackIn: 0, thinkIn: 0 },
  };
}

export function bodyBox(f) {
  return { x: f.x - BODY_HALF_W, y: f.y - BODY_H, w: BODY_HALF_W * 2, h: BODY_H };
}

// The box an attack can land with, only while its active window is open.
export function attackBox(f) {
  if (f.state !== 'punch' && f.state !== 'kick' && f.state !== 'special') return null;
  const move = f.state === 'special' ? f.def.special : f.def[f.state];
  const start = f.state === 'special' ? 0.28 : move.startup;
  const end = start + (f.state === 'special' ? 0.17 : move.active);
  if (f.t < start || f.t >= end) return null;
  const reach = move.range;
  const x = f.facing === 1 ? f.x + 8 : f.x - 8 - reach;
  const y = f.state === 'kick' ? f.y - 118 : f.y - 168;
  const h = f.state === 'special' ? 176 : f.state === 'kick' ? 48 : 42;
  return { x, y, w: reach, h };
}

function startAttack(f, kind, events) {
  f.state = kind;
  f.t = 0;
  f.hasHit = false;
  f.specialFired = false;
  f.vx = 0;
  if (kind === 'special') f.meter = 0;
  events.push(kind === 'special' ? 'special' : kind);
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function updateFighter(f, inp, dt, now, events) {
  f.t += dt;
  if (f.flash > 0) f.flash = Math.max(0, f.flash - dt * 3);
  if (f.blockstun > 0) f.blockstun -= dt;

  const slowed = now < f.slowUntil;
  const speed = f.def.walk * (slowed ? 0.55 : 1);

  if (f.state === 'idle' || f.state === 'walk') {
    if (f.blockstun > 0) {
      f.state = 'block';
      f.t = 0;
    } else if (inp.block) {
      f.state = 'block';
      f.t = 0;
      f.vx = 0;
    } else if (inp.jump && f.y >= GROUND_Y) {
      f.vy = -f.def.jumpVel;
      f.state = 'jump';
      f.t = 0;
      events.push('jump');
    } else if (inp.punch) {
      startAttack(f, 'punch', events);
    } else if (inp.kick) {
      startAttack(f, 'kick', events);
    } else if (inp.special && f.meter >= 100) {
      startAttack(f, 'special', events);
    } else {
      f.vx = inp.move * speed;
      f.state = inp.move !== 0 ? 'walk' : 'idle';
    }
  } else if (f.state === 'block') {
    f.vx = 0;
    if (f.blockstun <= 0 && !inp.block) {
      f.state = 'idle';
      f.t = 0;
    }
  } else if (f.state === 'jump') {
    f.vx = inp.move * speed * 0.7;
  } else if (f.state === 'punch' || f.state === 'kick') {
    const move = f.def[f.state];
    f.vx *= 0.85;
    if (f.t >= move.startup + move.active + move.recovery) {
      f.state = 'idle';
      f.t = 0;
    }
  } else if (f.state === 'special') {
    f.vx = 0;
    if (f.t >= 0.85) {
      f.state = 'idle';
      f.t = 0;
    }
  } else if (f.state === 'hit') {
    f.vx *= 0.86;
    if (f.t >= f.stun) {
      f.state = 'idle';
      f.t = 0;
    }
  } else if (f.state === 'ko' || f.state === 'win') {
    f.vx *= 0.9;
  }

  // Gravity and the floor.
  if (f.state === 'jump' || f.y < GROUND_Y) {
    f.vy += GRAVITY * dt;
    f.y += f.vy * dt;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.t = 0;
      }
    }
  }
  f.x += f.vx * dt;
  if (f.x < WALK_MIN_X) f.x = WALK_MIN_X;
  if (f.x > WALK_MAX_X) f.x = WALK_MAX_X;

  // Attack trails: the fist or foot leaves ember or frost behind it.
  if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
    const tip = f.state === 'kick'
      ? { x: f.x + f.facing * 70, y: f.y - 95 }
      : { x: f.x + f.facing * 62, y: f.y - 148 };
    f.trail.push({ x: tip.x, y: tip.y, t: 0 });
    if (f.trail.length > 9) f.trail.shift();
  } else if (f.trail.length > 0) {
    f.trail.shift();
  }
  for (const p of f.trail) p.t += dt;
}

// One landed attack: damage, meter, hitstop, sparks, a damage number.
function resolveHit(match, atk, def) {
  const box = attackBox(atk);
  if (!box || atk.hasHit) return;
  if (!boxesOverlap(box, bodyBox(def))) return;
  atk.hasHit = true;
  const move = atk.state === 'special' ? atk.def.special : atk.def[atk.state];
  const ix = (atk.x + def.x) / 2;
  const iy = def.y - 140;
  const blocked = def.state === 'block' && def.facing === -atk.facing;

  if (blocked) {
    const chip = atk.state === 'special' ? 3 : 1;
    def.hp = Math.max(0, def.hp - chip);
    def.blockstun = 0.16;
    def.t = 0;
    atk.meter = Math.min(100, atk.meter + 2);
    match.sparks.push({ x: ix, y: iy, t: 0, dur: 0.22, kind: 'block', color: '#cfe8ff' });
    match.numbers.push({ x: ix, y: iy - 26, text: 'BLOCK', color: '#cfe8ff', t: 0, dur: 0.5, size: 22 });
    match.events.push('block');
    match.shake = Math.max(match.shake, 3);
    return;
  }

  def.hp = Math.max(0, def.hp - move.dmg);
  def.state = 'hit';
  def.t = 0;
  def.stun = move.stun ?? 0.3;
  def.vx = atk.facing * (move.knock ?? 300);
  def.flash = 1;
  atk.meter = Math.min(100, atk.meter + 9);
  def.meter = Math.min(100, def.meter + 4);
  match.hitstop = atk.state === 'special' ? 0.12 : move.dmg >= 12 ? 0.09 : 0.06;
  match.shake = Math.max(match.shake, atk.state === 'special' ? 14 : move.dmg >= 12 ? 10 : 6);
  match.sparks.push({ x: ix, y: iy, t: 0, dur: 0.3, kind: 'hit', color: atk.def.glow });
  match.rings.push({ x: ix, y: iy, r: 12, vr: 420, t: 0, dur: 0.35, color: atk.def.color, width: 5 });
  match.numbers.push({ x: ix, y: iy - 30, text: String(move.dmg), color: atk.def.glow, t: 0, dur: 0.7, size: atk.state === 'special' ? 54 : 40 });
  if (atk.state === 'special') {
    match.flashes.push({ color: atk.def.special.color, alpha: 0.45, t: 0, dur: 0.4 });
    match.rings.push({ x: atk.x, y: atk.y - 100, r: 30, vr: 900, t: 0, dur: 0.5, color: atk.def.special.color, width: 8 });
    if (atk.def.special.slow > 0) def.slowUntil = match.time + atk.def.special.slow;
  }
  match.events.push(atk.state === 'special' ? 'specialHit' : atk.state);

  if (def.hp <= 0) endRound(match, atk, def, false);
}

function endRound(match, winner, loser, timeout) {
  match.phase = 'roundEnd';
  match.phaseT = 0;
  match.roundWinner = winner;
  match.timeout = timeout;
  loser.state = 'ko';
  loser.t = 0;
  loser.vx = winner.facing * 200;
  loser.hp = 0;
  winner.state = 'win';
  winner.t = 0;
  if (!timeout) winner.wins += 1;
  match.banner = { text: timeout ? 'TIME UP!' : 'K.O.!', sub: timeout ? '' : `${winner.def.name} takes the round`, t: 0, dur: 1.9 };
  match.zoomTarget = 1.22;
  match.slowmoT = 1.1;
  match.shake = 16;
  match.flashes.push({ color: '#ffffff', alpha: 0.35, t: 0, dur: 0.35 });
  match.rings.push({ x: loser.x, y: loser.y - 100, r: 20, vr: 1100, t: 0, dur: 0.6, color: winner.def.color, width: 9 });
  match.events.push('ko');
}

export function resetRound(match) {
  const { kai, rin } = match;
  kai.x = 440; kai.y = GROUND_Y; kai.vx = 0; kai.vy = 0; kai.facing = 1;
  rin.x = 840; rin.y = GROUND_Y; rin.vx = 0; rin.vy = 0; rin.facing = -1;
  for (const f of [kai, rin]) {
    f.hp = f.def.hp;
    f.meter = 0;
    f.state = 'idle';
    f.t = 0;
    f.stun = 0;
    f.blockstun = 0;
    f.hasHit = false;
    f.specialFired = false;
    f.slowUntil = 0;
    f.flash = 0;
    f.trail.length = 0;
  }
  match.timer = ROUND_TIME;
  match.phase = 'intro';
  match.phaseT = 0;
  match.hitstop = 0;
  match.zoomTarget = 1;
  match.slowmoT = 0;
  match.sparks.length = 0;
  match.rings.length = 0;
  match.numbers.length = 0;
  match.flashes.length = 0;
  match.banner = { text: `ROUND ${match.round}`, sub: 'First to two rounds', t: 0, dur: 0.9 };
}

export function createMatch(seed) {
  const match = {
    seed, rng: mulberry32(seed),
    kai: createFighter(FIGHTERS.kai, 440, 1),
    rin: createFighter(FIGHTERS.rin, 840, -1),
    stage: null,
    round: 1, timer: ROUND_TIME,
    phase: 'intro', phaseT: 0,
    hitstop: 0, shake: 0, zoom: 1, zoomTarget: 1, slowmoT: 0,
    time: 0, frame: 0, winner: null, roundWinner: null, timeout: false,
    sparks: [], rings: [], numbers: [], flashes: [],
    banner: { text: 'ROUND 1', sub: 'First to two rounds', t: 0, dur: 0.9 },
    events: [],
  };
  return match;
}

function stepFx(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    list[i].t += dt;
    if (list[i].t >= list[i].dur) list.splice(i, 1);
  }
}

export function stepMatch(match, dt, inKai, inRin) {
  match.time += dt;
  match.frame += 1;
  if (match.banner) {
    match.banner.t += dt;
    if (match.banner.t >= match.banner.dur) match.banner = null;
  }
  match.zoom += (match.zoomTarget - match.zoom) * Math.min(1, dt * 5);
  match.shake = Math.max(0, match.shake - dt * 26);

  if (match.phase === 'intro') {
    match.phaseT += dt;
    if (match.phaseT >= 0.9) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.banner = { text: 'FIGHT!', sub: '', t: 0, dur: 0.55 };
      match.events.push('round');
    }
    return;
  }

  if (match.phase === 'roundEnd') {
    match.phaseT += dt;
    stepFx(match.sparks, dt);
    stepFx(match.rings, dt);
    stepFx(match.numbers, dt);
    stepFx(match.flashes, dt);
    if (match.phaseT >= 1.9) {
      const winner = match.roundWinner;
      if (match.timeout) {
        // A draw on time: replay the round, nobody scores.
        match.roundWinner = null;
        resetRound(match);
        return;
      }
      if (winner && winner.wins >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseT = 0;
        match.winner = winner;
        match.zoomTarget = 1;
        match.banner = { text: `${winner.def.name} WINS!`, sub: 'Press R to rematch', t: 0, dur: 999 };
      } else {
        match.round += 1;
        resetRound(match);
      }
    }
    return;
  }

  if (match.phase !== 'fight') return;

  match.timer -= dt;
  if (match.timer <= 0) {
    match.timer = 0;
    const winner = match.kai.hp === match.rin.hp ? null : match.kai.hp > match.rin.hp ? match.kai : match.rin;
    if (winner === null) {
      match.phase = 'roundEnd';
      match.phaseT = 0;
      match.roundWinner = null;
      match.timeout = true;
      match.banner = { text: 'DRAW!', sub: 'Round replayed', t: 0, dur: 1.9 };
      return;
    }
    endRound(match, winner, winner === match.kai ? match.rin : match.kai, true);
    return;
  }

  // Hitstop freezes the fighters; the sparks still hang in the air.
  if (match.hitstop > 0) {
    match.hitstop -= dt;
    return;
  }
  let step = dt;
  if (match.slowmoT > 0) {
    match.slowmoT -= dt;
    step = dt * 0.3;
  }

  const { kai, rin } = match;
  kai.facing = kai.x <= rin.x ? 1 : -1;
  rin.facing = -kai.facing;
  updateFighter(kai, inKai, step, match.time, match.events);
  updateFighter(rin, inRin, step, match.time, match.events);

  // Bodies never pass through each other.
  const gap = 64;
  const dx = rin.x - kai.x;
  if (Math.abs(dx) < gap && kai.y >= GROUND_Y - 1 && rin.y >= GROUND_Y - 1) {
    const push = (gap - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    kai.x = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, kai.x - dir * push));
    rin.x = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, rin.x + dir * push));
  }

  resolveHit(match, kai, rin);
  resolveHit(match, rin, kai);

  stepFx(match.sparks, step);
  stepFx(match.rings, step);
  stepFx(match.numbers, step);
  stepFx(match.flashes, step);
}

// The demo brain: approaches, attacks in range, blocks telegraphed attacks,
// jumps now and then, and fires its super the moment the meter fills. It
// only ever reads the match's own seeded stream, so demos are repeatable.
export function aiInput(match, self, foe) {
  const ai = self.ai;
  const dist = Math.abs(foe.x - self.x);
  const toward = foe.x > self.x ? 1 : -1;
  ai.thinkIn -= 1;
  ai.cool -= 1;
  if (ai.attackIn > 0) ai.attackIn -= 1;

  if (ai.thinkIn <= 0) {
    ai.thinkIn = 10;
    ai.move = 0;
    ai.block = false;
    const foeAttacking = foe.state === 'punch' || foe.state === 'kick' || foe.state === 'special';
    if (foeAttacking && dist < 230 && match.rng() < 0.5) {
      ai.block = true;
    } else if (self.meter >= 100 && dist < 280 && match.rng() < 0.75) {
      ai.attack = 'special';
      ai.attackIn = 2;
    } else if (dist > 150) {
      ai.move = toward;
      if (match.rng() < 0.06) ai.jump = true;
    } else if (ai.cool <= 0) {
      const roll = match.rng();
      ai.attack = roll < 0.45 ? 'punch' : roll < 0.85 ? 'kick' : null;
      ai.attackIn = 1;
      ai.cool = 26 + Math.floor(match.rng() * 22);
      if (match.rng() < 0.12) ai.move = -toward;
    }
  }

  const out = {
    move: ai.move, jump: false, block: ai.block,
    punch: false, kick: false, special: false,
  };
  if (ai.jump) {
    out.jump = true;
    ai.jump = false;
  }
  if (ai.attack && ai.attackIn === 0) {
    out[ai.attack] = true;
    ai.attack = null;
  }
  return out;
}
