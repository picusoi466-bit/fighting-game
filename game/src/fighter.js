// Ember Clash — one fighter: movement, jumps, attacks, blocks, hit reactions
// and the KO fall. A fighter is a small state machine stepped at 60 fps; the
// game loop feeds it an input object ({left, right, jump, block, punch, kick})
// and it reports hits back through the shared combat events list.

import { FIGHTERS, MOVES, HIT, PHYSICS, STAGE } from './config.js';

// Frame counts inside one attack: startup (wind-up), active (the hit lands),
// recover (the fighter is open again).
function movePhase(move, t) {
  if (t < move.startup) return 'startup';
  if (t < move.startup + move.active) return 'active';
  return 'recover';
}

export class Fighter {
  constructor(id, x) {
    this.cfg = FIGHTERS[id];
    this.id = id;
    this.name = this.cfg.name;
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = id === 'kai' ? 1 : -1;
    this.hp = 100;
    this.displayHp = 100; // the ghost bar drains toward hp, so hits read
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | punch | kick | block | hit | ko | win
    this.stateT = 0; // frames spent in the current state
    this.attackHasHit = false;
    this.onGround = true;
    this.walkCycle = 0;
    this.flash = 0; // white flash frames after taking a hit
  }

  get width() {
    return this.cfg.width;
  }

  get height() {
    return this.cfg.height;
  }

  get alive() {
    return this.hp > 0;
  }

  get attacking() {
    return this.state === 'punch' || this.state === 'kick';
  }

  get blocking() {
    return this.state === 'block';
  }

  // The hurtbox: the body the opponent's attacks test against.
  hurtbox() {
    const crouch = this.state === 'ko' ? 0.45 : 1;
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height * crouch,
      w: this.width,
      h: this.height * crouch,
    };
  }

  // The attack's reach box while its active frames run.
  attackBox() {
    if (!this.attacking) return null;
    const move = MOVES[this.state];
    const t = this.stateT;
    if (movePhase(move, t) !== 'active') return null;
    const reach = move.range;
    const front = this.facing === 1 ? this.x + this.width / 2 : this.x - this.width / 2 - reach;
    const isKick = this.state === 'kick';
    return {
      x: front,
      y: this.y - (isKick ? this.height * 0.72 : this.height * 0.78),
      w: reach,
      h: isKick ? 30 : 26,
    };
  }

  startAttack(kind) {
    this.state = kind;
    this.stateT = 0;
    this.attackHasHit = false;
    this.vx = 0;
  }

  takeHit(damage, push, events, attacker) {
    if (!this.alive || this.state === 'ko') return;
    const blocked = this.blocking && this.facing === -attacker.facing;
    if (blocked) {
      this.hp = Math.max(1, this.hp - MOVES[attacker.state].chip);
      this.state = 'hit';
      this.stateT = 0;
      this.vx = attacker.facing * push * 0.5;
      events.push({ type: 'block', x: this.x - attacker.facing * this.width * 0.6, y: this.y - this.height * 0.7 });
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - damage);
    this.flash = 5;
    this.vx = attacker.facing * push;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vy = -420;
      events.push({ type: 'ko', x: this.x, y: this.y - this.height });
      return 'ko';
    }
    this.state = 'hit';
    this.stateT = 0;
    return 'hit';
  }

  update(input, opponent, events, dt) {
    const dtF = dt * 60; // frames this step, so the machine is framerate-independent
    this.stateT += dtF;
    if (this.flash > 0) this.flash -= dtF;

    if (this.state === 'ko') {
      // A knocked-out fighter slides, settles, and stays down.
      this.vy += PHYSICS.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= STAGE.groundY) {
        this.y = STAGE.groundY;
        this.vy = 0;
      }
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.02, dt);
      return;
    }

    if (this.state === 'win') {
      this.stateT += 0; // victory pose holds
      return;
    }

    if (this.state === 'hit') {
      this.x += this.vx * dt;
      this.vx *= Math.pow(0.02, dt);
      if (this.stateT >= HIT.stunFrames) {
        this.state = 'idle';
        this.stateT = 0;
        this.vx = 0;
      }
      return;
    }

    if (this.attacking) {
      const move = MOVES[this.state];
      const total = move.startup + move.active + move.recover;
      if (this.stateT >= total) {
        this.state = 'idle';
        this.stateT = 0;
      }
      return;
    }

    // Grounded, actionable: walk, jump, block, or start an attack.
    if (input.block && this.onGround) {
      if (this.state !== 'block') {
        this.state = 'block';
        this.stateT = 0;
      }
      this.vx = 0;
    } else if (input.punch && this.onGround) {
      this.startAttack('punch');
      events.push({ type: 'swing', who: this.id });
    } else if (input.kick && this.onGround) {
      this.startAttack('kick');
      events.push({ type: 'swing', who: this.id });
    } else if (input.jump && this.onGround) {
      this.vy = this.cfg.jumpV;
      this.onGround = false;
      this.state = 'jump';
      this.stateT = 0;
      events.push({ type: 'jump', who: this.id });
    } else if ((input.left || input.right) && this.onGround) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * this.cfg.walk;
      this.state = 'walk';
      this.walkCycle += dt * 11;
    } else if (this.onGround) {
      this.state = 'idle';
      this.vx = 0;
    }

    // Air control: a jumping fighter can still drift.
    if (!this.onGround) {
      if (input.left) this.vx = -this.cfg.walk * 0.8;
      else if (input.right) this.vx = this.cfg.walk * 0.8;
      this.vy += PHYSICS.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= STAGE.groundY) {
        this.y = STAGE.groundY;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
        this.stateT = 0;
      }
    }

    // Face the opponent, always.
    this.facing = opponent.x >= this.x ? 1 : -1;

    // Integrate and stay on the rooftop.
    this.x += this.vx * dt;
    if (this.x < STAGE.leftWall + this.width / 2) this.x = STAGE.leftWall + this.width / 2;
    if (this.x > STAGE.rightWall - this.width / 2) this.x = STAGE.rightWall - this.width / 2;
  }

  // Resolve one attack against the opponent: called every frame while either
  // fighter is in an active attack. Returns the outcome string or null.
  tryHit(opponent, events) {
    if (!this.attacking || this.attackHasHit || !opponent.alive) return null;
    const box = this.attackBox();
    if (!box) return null;
    const hb = opponent.hurtbox();
    const overlap =
      box.x < hb.x + hb.w && box.x + box.w > hb.x &&
      box.y < hb.y + hb.h && box.y + box.h > hb.y;
    if (!overlap) return null;
    this.attackHasHit = true;
    const move = MOVES[this.state];
    const damage = this.state === 'punch' ? this.cfg.punchDamage : this.cfg.kickDamage;
    const outcome = opponent.takeHit(damage, move.push, events, this);
    events.push({
      type: 'spark',
      x: opponent.x - this.facing * opponent.width * 0.5,
      y: box.y + box.h / 2,
      big: this.state === 'kick',
    });
    events.push({
      type: 'number',
      x: opponent.x,
      y: opponent.y - opponent.height - 18,
      text: outcome === 'blocked' ? 'BLOCK' : `-${damage}`,
      color: outcome === 'blocked' ? '#9fd8ff' : '#ffd23f',
    });
    return outcome;
  }

  reset(x) {
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.displayHp = 100;
    this.state = 'idle';
    this.stateT = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.flash = 0;
  }
}
