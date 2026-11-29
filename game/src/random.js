// Ember Clash v2 — deterministic seeded random numbers (mulberry32).
// Every visual or AI roll in the game comes from a seeded stream so that
// screenshot scenes and the attract demo are reproducible frame for frame.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Integer in [min, max] inclusive.
export function rngInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Float in [min, max).
export function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array.
export function rngPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
