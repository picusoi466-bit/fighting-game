// Ember Clash — tuning constants. One place for every number the fight runs on,
// so the match-up can be read at a glance: KAI is the fast brawler, RIN the
// slower, harder-hitting duelist.

export const VIEW = { w: 1280, h: 800 };

export const STAGE = {
  width: 1700, // the rooftop is wider than the screen; the camera pans across it
  groundY: 668, // the rooftop floor line in world pixels
  leftWall: 60,
  rightWall: 1640,
};

export const CAMERA = {
  zoom: 1.25, // the fight is shot 1.25x in, tracking the fighters' midpoint
};

export const ROUND = {
  time: 60, // seconds on the clock per round
  winsNeeded: 2, // best of 3
  introFrames: 150, // ROUND 1 / FIGHT! beats before the timer starts
  koSlowFrames: 75, // slow-motion beats after a KO before the round banner
};

export const PHYSICS = {
  gravity: 3000, // px per second squared
  friction: 2400, // px per second squared, ground slide
  pushback: 260, // px per second shove when bodies overlap
};

export const FIGHTERS = {
  kai: {
    id: 'kai',
    name: 'KAI',
    title: 'the Ember Fist',
    color: '#ff7a1a', // ember orange
    dark: '#b34a00',
    accent: '#ffd23f', // scarf + sparks
    skin: '#f2c79b',
    hair: '#2b1a12',
    walk: 330, // px per second — the faster fighter
    jumpV: -1180,
    punchDamage: 7,
    kickDamage: 12,
    width: 62,
    height: 148,
  },
  rin: {
    id: 'rin',
    name: 'RIN',
    title: 'the Frost Blade',
    color: '#3fa7ff', // frost blue
    dark: '#1d5fb8',
    accent: '#bfe9ff', // shoulder pads + blade glint
    skin: '#eed3b3',
    hair: '#101c33',
    walk: 285, // px per second — slower, heavier hits
    jumpV: -1100,
    punchDamage: 6,
    kickDamage: 10,
    width: 66,
    height: 152,
  },
};

// Move frames are counted at 60 fps. Punch is quick and short; kick is slow,
// long and heavy. Damage is filled in from the fighter above.
export const MOVES = {
  punch: { startup: 6, active: 4, recover: 9, range: 96, hitstop: 4, push: 150, chip: 1 },
  kick: { startup: 11, active: 5, recover: 15, range: 132, hitstop: 7, push: 260, chip: 1 },
};

export const HIT = {
  stunFrames: 14, // how long a clean hit freezes the victim
  blockStunFrames: 8, // how long a blocked hit holds the defender
  koFlashFrames: 30, // red flash beats on a KO
};
