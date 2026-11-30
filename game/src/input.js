// Keyboard input: P1 (A/D/W/S/F/G/H), P2 (arrows/K/L/;), plus R/Space restart,
// P pause, any key to start from the title. Edge-triggered actions (punch,
// kick, super, jump) fire once per press; held keys do not repeat.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', super: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', super: 'Semicolon',
};

export function makeInput() {
  const held = new Set();
  const pressed = new Set(); // edge-triggered, consumed each frame
  const input = {
    p1: blank(), p2: blank(),
    anyKey: false,
    restart: false,
    pause: false,
  };

  function blank() {
    return { left: false, right: false, jump: false, block: false, punch: false, kick: false, super: false };
  }

  function map(code, set, value) {
    for (const [action, key] of Object.entries(P1_KEYS)) set.p1[action] = value && held.has(key);
    for (const [action, key] of Object.entries(P2_KEYS)) set.p2[action] = value && held.has(key);
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    input.anyKey = true;
    if (e.code === 'KeyR' || e.code === 'Space') input.restart = true;
    if (e.code === 'KeyP') input.pause = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); input.p1 = blank(); input.p2 = blank(); });

  input.poll = function poll() {
    // Held state.
    for (const [action, key] of Object.entries(P1_KEYS)) input.p1[action] = held.has(key);
    for (const [action, key] of Object.entries(P2_KEYS)) input.p2[action] = held.has(key);
    // Edge-triggered actions only on the frame they were pressed.
    for (const [action, key] of Object.entries(P1_KEYS)) {
      if (!['punch', 'kick', 'super', 'jump'].includes(action)) continue;
      input.p1[action] = pressed.has(key);
    }
    for (const [action, key] of Object.entries(P2_KEYS)) {
      if (!['punch', 'kick', 'super', 'jump'].includes(action)) continue;
      input.p2[action] = pressed.has(key);
    }
    pressed.clear();
    const r = { anyKey: input.anyKey, restart: input.restart, pause: input.pause };
    input.anyKey = false; input.restart = false; input.pause = false;
    return r;
  };

  // Drive an input struct from code (AI demo, staged shots, self-test).
  input.drive = function drive(which, patch) {
    Object.assign(input[which], patch);
  };

  return input;
}
