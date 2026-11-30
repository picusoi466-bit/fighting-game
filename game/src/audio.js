// WebAudio SFX, synthesised — no audio files, no network.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  const api = {
    unlock() {
      if (!ctx) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() { muted = !muted; return muted; },
    hit(hard) { blip(hard ? 160 : 220, 0.09, hard ? 0.5 : 0.3, 'square'); },
    block() { blip(320, 0.05, 0.18, 'triangle'); },
    ko() { sweep(900, 90, 0.7, 0.5, 'sawtooth'); },
    super() { sweep(180, 1400, 0.45, 0.5, 'sawtooth'); noise(0.35, 0.4); },
    round() { blip(660, 0.12, 0.3, 'sine'); blip(880, 0.18, 0.3, 'sine'); },
  };
  function blip(freq, dur, vol, type) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  }
  function sweep(f0, f1, dur, vol, type) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.buffer = buf;
    src.connect(g).connect(ctx.destination);
    src.start(t);
  }
  return api;
}
