// Ember Clash — keyboard input. Tracks held keys and one-frame presses, and
// keeps the page from scrolling when the fighters use arrows or space.

const PREVENT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export class Keyboard {
  constructor() {
    this.down = new Set();
    this.justPressed = new Set();
    this._onDown = (e) => {
      if (PREVENT.has(e.code)) e.preventDefault();
      if (!e.repeat) this.justPressed.add(e.code);
      this.down.add(e.code);
    };
    this._onUp = (e) => {
      this.down.delete(e.code);
    };
    this._onBlur = () => {
      this.down.clear();
      this.justPressed.clear();
    };
  }

  attach() {
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
    window.addEventListener('blur', this._onBlur);
  }

  // Call once per frame after the game has read the presses.
  endFrame() {
    this.justPressed.clear();
  }

  held(code) {
    return this.down.has(code);
  }

  pressed(code) {
    return this.justPressed.has(code);
  }
}

// Per-player control maps: P1 on WASD + F/G, P2 on the arrows + K/L.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'KeyK',
  kick: 'KeyL',
};

// Reads one player's intent out of the keyboard: a plain object the fighter
// and the AI both speak, so human and computer inputs are interchangeable.
export function readPlayerInput(keyboard, keys) {
  return {
    left: keyboard.held(keys.left),
    right: keyboard.held(keys.right),
    jump: keyboard.pressed(keys.jump),
    block: keyboard.held(keys.block),
    punch: keyboard.pressed(keys.punch),
    kick: keyboard.pressed(keys.kick),
  };
}
