// Ember Clash v2 — keyboard input. Tracks held keys and per-frame presses.
// Movement keys are read every frame; attack keys fire on the press edge.

import { KEYS_P1, KEYS_P2, META_KEYS } from './config.js';

const held = new Set();
const pressed = new Set();
let anyKeyPressed = false;

export function installInput() {
  const gameKeys = new Set([
    ...Object.values(KEYS_P1),
    ...Object.values(KEYS_P2),
    ...META_KEYS,
  ]);
  window.addEventListener('keydown', (e) => {
    if (gameKeys.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      anyKeyPressed = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
}

// Call once per frame after the game has consumed input.
export function endFrameInput() {
  pressed.clear();
  anyKeyPressed = false;
}

export function isHeld(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function anyKey() {
  return anyKeyPressed;
}

// Read a player's directional + attack intent from the keyboard.
export function readPlayerInput(keys) {
  return {
    left: isHeld(keys.left),
    right: isHeld(keys.right),
    jump: wasPressed(keys.jump),
    block: isHeld(keys.block),
    punch: wasPressed(keys.punch),
    kick: wasPressed(keys.kick),
  };
}
