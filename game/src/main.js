// Ember Clash — the game loop: phases, rounds, the clock, hitstop, slow-mo,
// the camera, and the combat events that turn hits into sparks, numbers and
// sound. One fixed 60 fps step keeps the fight deterministic.

import { VIEW, STAGE, ROUND, CAMERA, MOVES } from './config.js';
import { Fighter } from './fighter.js';
import { Keyboard, P1_KEYS, P2_KEYS, readPlayerInput } from './input.js';
import { Sfx } from './audio.js';
import { Brain } from './ai.js';
import { drawFrame } from './render.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.keyboard = new Keyboard();
    this.keyboard.attach();
    this.sfx = new Sfx();
    this.fighters = [new Fighter('kai', 700), new Fighter('rin', 1000)];
    this.brains = [new Brain(11), new Brain(77)];
    this.particles = [];
    this.numbers = [];
    this.camera = { zoom: CAMERA.zoom };
    this.phase = 'title'; // title | intro | fight | roundEnd | over | paused
    this.prevPhase = 'title';
    this.round = 1;
    this.timer = ROUND.time;
    this.banner = null;
    this.bannerAge = 0;
    this.introT = 0;
    this.roundEndT = 0;
    this.hitstop = 0;
    this.timeScale = 1;
    this.shake = 0;
    this.flash = 0;
    this.t = 0;
    this.acc = 0;
    this.last = 0;
    this.frozen = false; // a ?shot= scene renders once and holds still
    this.events = [];
  }

  showBanner(text, sub, color, big = false) {
    this.banner = { text, sub: sub ?? null, color: color ?? '#ffffff', big };
    this.bannerAge = 0;
  }

  startMatch() {
    for (const f of this.fighters) f.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    const [kai, rin] = this.fighters;
    kai.reset(700);
    rin.reset(1000);
    this.particles.length = 0;
    this.numbers.length = 0;
    this.timer = ROUND.time;
    this.timeScale = 1;
    this.flash = 0;
    this.shake = 0;
    this.hitstop = 0;
    this.phase = 'intro';
    this.introT = 0;
    this.showBanner(`ROUND ${this.round}`, null, '#ffffff');
  }

  endRound(winner, reason) {
    winner.roundsWon += 1;
    this.phase = 'roundEnd';
    this.roundEndT = 0;
    this.timeScale = 0.3; // KO slow-motion
    this.flash = 30;
    if (reason === 'ko') {
      this.showBanner('K.O.!', `${winner.name} takes round ${this.round}`, '#ff5a3c', true);
    } else {
      this.showBanner('TIME UP', `${winner.name} takes round ${this.round}`, '#ffd23f', true);
    }
  }

  afterRound() {
    this.timeScale = 1;
    this.flash = 0;
    const [kai, rin] = this.fighters;
    const winner = kai.roundsWon >= ROUND.winsNeeded ? kai : rin.roundsWon >= ROUND.winsNeeded ? rin : null;
    if (winner) {
      winner.state = 'win';
      winner.stateT = 0;
      this.phase = 'over';
      this.banner = null;
      return;
    }
    this.round += 1;
    this.startRound();
  }

  // One combat event becomes particles, a number, a sound, or a freeze.
  handleEvents() {
    for (const e of this.events) {
      if (e.type === 'spark') {
        const n = e.big ? 14 : 9;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
          const sp = (e.big ? 430 : 300) * (0.6 + Math.random() * 0.5);
          this.particles.push({
            x: e.x, y: e.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 80,
            life: 0.35, max: 0.35,
            color: i % 2 ? '#ffd23f' : '#ff7a1a',
            big: e.big,
          });
        }
        this.shake = Math.max(this.shake, e.big ? 1.6 : 0.8);
      } else if (e.type === 'number') {
        this.numbers.push({ x: e.x, y: e.y, text: e.text, color: e.color, life: 0.8, max: 0.8 });
      } else if (e.type === 'block') {
        this.sfx.block();
        this.particles.push({
          x: e.x, y: e.y, vx: 0, vy: -40, life: 0.25, max: 0.25, color: '#9fd8ff', big: false,
        });
      } else if (e.type === 'ko') {
        this.sfx.ko();
        this.hitstop = Math.max(this.hitstop, 10);
      } else if (e.type === 'swing') {
        this.sfx.whiff();
      } else if (e.type === 'jump') {
        this.sfx.jump();
      }
    }
    this.events.length = 0;
  }

  update(dt) {
    this.t += dt;
    if (this.banner) {
      this.bannerAge += dt;
      this.banner.scale = easeOutBack(Math.min(1, this.bannerAge / 0.18));
    }
    if (this.flash > 0) this.flash -= dt * 60;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 4);

    // Ghost health bars drain toward real health.
    for (const f of this.fighters) {
      if (f.displayHp > f.hp) f.displayHp = Math.max(f.hp, f.displayHp - dt * 40);
      else f.displayHp = f.hp;
    }

    // Particles and floating numbers always animate.
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.numbers) {
      n.life -= dt;
      n.y -= 55 * dt;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);

    if (this.phase === 'title') {
      // The attract-mode demo: both fighters spar on AI behind the title.
      const [kai, rin] = this.fighters;
      const i1 = this.brains[0].decide(kai, rin, dt);
      const i2 = this.brains[1].decide(rin, kai, dt);
      kai.update(i1, rin, this.events, dt);
      rin.update(i2, kai, this.events, dt);
      kai.tryHit(rin, this.events);
      rin.tryHit(kai, this.events);
      this.handleEvents();
      if (!kai.alive || !rin.alive) {
        kai.reset(700);
        rin.reset(1000);
      }
      if (this.keyboard.pressed('Enter')) {
        this.sfx.ensure();
        this.sfx.select();
        this.startMatch();
      }
      return;
    }

    if (this.phase === 'intro') {
      this.introT += dt * 60;
      if (this.introT >= 90 && this.banner && this.banner.text !== 'FIGHT!') {
        this.showBanner('FIGHT!', null, '#ffd23f');
        this.sfx.bell();
      }
      if (this.introT >= ROUND.introFrames) {
        this.banner = null;
        this.phase = 'fight';
      }
      return;
    }

    if (this.phase === 'fight') {
      this.timer -= dt;
      if (this.hitstop > 0) {
        this.hitstop -= dt * 60;
        return;
      }
      const [kai, rin] = this.fighters;
      const dtScaled = dt * this.timeScale;
      const i1 = readPlayerInput(this.keyboard, P1_KEYS);
      const i2 = readPlayerInput(this.keyboard, P2_KEYS);
      kai.update(i1, rin, this.events, dtScaled);
      rin.update(i2, kai, this.events, dtScaled);
      const out1 = kai.tryHit(rin, this.events);
      const out2 = rin.tryHit(kai, this.events);
      if (out1 === 'hit' || out2 === 'hit') {
        this.hitstop = Math.max(this.hitstop, MOVES.kick.hitstop);
        this.sfx.punch();
      }
      if (out1 === 'ko' || out2 === 'ko') {
        const winner = kai.alive ? kai : rin;
        this.endRound(winner, 'ko');
      } else if (this.timer <= 0) {
        // Time over: the healthier fighter takes the round; a dead tie replays it.
        if (kai.hp !== rin.hp) {
          const winner = kai.hp > rin.hp ? kai : rin;
          const loser = winner === kai ? rin : kai;
          loser.state = 'ko';
          loser.stateT = 0;
          loser.hp = 0;
          this.endRound(winner, 'time');
        } else {
          this.showBanner('DRAW', 'round replayed', '#ffffff', true);
          this.phase = 'roundEnd';
          this.roundEndT = -40; // a beat longer before the replay
        }
      }
      this.handleEvents();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.roundEndT += dt * 60;
      if (this.roundEndT >= ROUND.koSlowFrames) {
        // A draw replays the round with no win awarded.
        if (this.banner && this.banner.text === 'DRAW') {
          this.startRound();
          return;
        }
        this.afterRound();
      }
      return;
    }

    if (this.phase === 'over') {
      if (this.keyboard.pressed('KeyR') || this.keyboard.pressed('Space')) {
        this.sfx.select();
        this.startMatch();
      }
      return;
    }
  }

  frame(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000 || STEP);
    this.last = now;
    if (!this.frozen) {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < 5) {
        this.update(STEP);
        this.acc -= STEP;
        steps++;
      }
      if (steps === 5) this.acc = 0;
    }
    drawFrame(this.ctx, this);
    this.keyboard.endFrame();
  }

  run() {
    const loop = (now) => {
      this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

function main() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  // Exposed for play-testing and screenshots (harmless in the shipped game).
  window.__game = game;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(game, shot);
    game.frozen = true;
  }
  // Any keypress wakes the audio engine (browsers require a gesture).
  window.addEventListener('keydown', () => game.sfx.ensure(), { once: true });
  window.addEventListener('pointerdown', () => game.sfx.ensure(), { once: true });
  game.run();
}

main();
