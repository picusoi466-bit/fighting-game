// Ember Clash — synthesized sound effects. No audio files: every sound is a
// small WebAudio patch (oscillator sweeps and filtered noise) built on the fly.
// The context is created lazily on the first user gesture so browsers allow it.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  ensure() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _tone(freqA, freqB, dur, type, vol, when = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, cutoff, vol, when = 0) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  punch() {
    this._noise(0.09, 900, 0.9);
    this._tone(160, 60, 0.1, 'sine', 0.8);
  }

  kick() {
    this._noise(0.14, 500, 1.0);
    this._tone(110, 40, 0.16, 'sine', 0.9);
  }

  block() {
    this._tone(2200, 1400, 0.05, 'square', 0.22);
    this._noise(0.04, 4000, 0.25);
  }

  whiff() {
    this._noise(0.08, 2400, 0.18);
  }

  jump() {
    this._tone(280, 520, 0.12, 'sine', 0.2);
  }

  hit() {
    this.punch();
  }

  ko() {
    this._noise(0.35, 300, 1.0);
    this._tone(220, 30, 0.6, 'sawtooth', 0.5);
    this._tone(440, 55, 0.5, 'sine', 0.4, 0.05);
  }

  bell() {
    this._tone(880, 880, 0.35, 'sine', 0.5);
    this._tone(1320, 1320, 0.5, 'sine', 0.3, 0.02);
    this._tone(880, 880, 0.4, 'sine', 0.45, 0.45);
  }

  select() {
    this._tone(660, 990, 0.08, 'square', 0.18);
  }
}
