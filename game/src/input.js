// Ember Clash — input. One file, one job: keyboard state with edge
// detection, plus the per-frame input shape every fighter update reads, so
// human keys, the AI and scripted shot sequences all speak the same shape.
export function createKeyboard() {
  const down = new Set();
  const pressed = new Set();
  const onDown = (e) => {
    if (e.repeat) return;
    down.add(e.code);
    pressed.add(e.code);
  };
  const onUp = (e) => down.delete(e.code);
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  return {
    down,
    pressed,
    clearEdges() {
      pressed.clear();
    },
    isDown(code) {
      return down.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
  };
}

export const IDLE_INPUT = Object.freeze({
  move: 0, jump: false, block: false, punch: false, kick: false, special: false,
});

// One frame of intent for one fighter. Edge fields are true only on the
// frame the button went down, so holding punch never auto-combos.
export function readFighter(kb, keys) {
  const left = kb.isDown(keys.left);
  const right = kb.isDown(keys.right);
  const punchEdge = kb.wasPressed(keys.punch);
  const kickEdge = kb.wasPressed(keys.kick);
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: kb.wasPressed(keys.jump),
    block: kb.isDown(keys.block),
    punch: punchEdge,
    kick: kickEdge,
    // A dedicated super key, or punch + kick on the same frame.
    special: kb.wasPressed(keys.special) || (punchEdge && kickEdge),
  };
}
