// Ember Clash — sound. One file, one job: every effect is synthesised with
// the Web Audio API, so the game needs no audio files and never fetches
// anything. All calls are guarded: with no user gesture yet, or in a
// headless browser, the context simply stays quiet.
let ctx = null;
let muted = false;

export function initAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

export function setMuted(value) {
  muted = value;
}

function tone(freq, dur, type, vol, slideTo) {
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, cutoff) {
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function sfx(name) {
  if (!ctx || muted || ctx.state !== 'running') return;
  try {
    if (name === 'punch') { tone(190, 0.09, 'square', 0.16, 90); noiseBurst(0.06, 0.14, 900); }
    else if (name === 'kick') { tone(140, 0.12, 'square', 0.2, 60); noiseBurst(0.09, 0.18, 600); }
    else if (name === 'block') { tone(320, 0.06, 'triangle', 0.12, 240); noiseBurst(0.04, 0.08, 2400); }
    else if (name === 'jump') { tone(280, 0.12, 'sine', 0.08, 560); }
    else if (name === 'special') { tone(90, 0.5, 'sawtooth', 0.2, 720); noiseBurst(0.4, 0.2, 3000); }
    else if (name === 'ko') { tone(70, 0.7, 'sawtooth', 0.24, 30); noiseBurst(0.5, 0.24, 500); }
    else if (name === 'round') { tone(520, 0.1, 'square', 0.12); tone(780, 0.16, 'square', 0.12); }
    else if (name === 'select') { tone(660, 0.07, 'square', 0.1, 880); }
  } catch {
    // A failed effect never stops the fight.
  }
}
