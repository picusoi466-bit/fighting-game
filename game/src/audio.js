// Ember Clash v2 — WebAudio sound effects, synthesized, no audio files.
// Every sound is a tiny oscillator/noise recipe. The context is created lazily
// on the first key press (browsers block audio before a gesture) and every call
// is guarded so the game runs silently in headless screenshots.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch (e) {
    ctx = null;
  }
}

function tone(freq0, freq1, dur, type, vol) {
  if (!ctx || !master) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (e) { /* silent */ }
}

function noise(dur, vol, lowpass) {
  if (!ctx || !master) return;
  try {
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  } catch (e) { /* silent */ }
}

// Named effects used by the game loop.
export const sfx = {
  swing() { noise(0.09, 0.35, 3200); },
  punch() { noise(0.1, 0.8, 900); tone(160, 55, 0.12, 'sine', 0.9); },
  kick() { noise(0.14, 0.9, 700); tone(120, 40, 0.16, 'sine', 1.0); },
  block() { tone(420, 300, 0.06, 'square', 0.25); },
  jump() { tone(280, 520, 0.12, 'sine', 0.3); },
  land() { noise(0.06, 0.3, 500); },
  round() { tone(660, 660, 0.1, 'square', 0.3); tone(880, 880, 0.22, 'square', 0.3); },
  fight() { tone(523, 523, 0.09, 'square', 0.35); tone(784, 784, 0.2, 'square', 0.35); },
  ko() { noise(0.5, 1.0, 400); tone(90, 28, 0.5, 'sine', 1.0); },
  win() { tone(523, 523, 0.12, 'triangle', 0.4); tone(659, 659, 0.12, 'triangle', 0.4); tone(784, 784, 0.3, 'triangle', 0.45); },
};
