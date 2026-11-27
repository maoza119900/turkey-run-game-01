// Gobble Dash — keyboard and mouse input. Tracks held keys, one-shot actions
// (confirm / pause / dash) and the latest click in canvas coordinates.
import {
  KEY_CONFIRM,
  KEY_DASH,
  KEY_DOWN,
  KEY_LEFT,
  KEY_PAUSE,
  KEY_RIGHT,
  KEY_UP,
} from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let click = null;
  let mouse = { x: -1, y: -1 };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onKeyDown(event) {
    if (
      KEY_UP.includes(event.code) ||
      KEY_DOWN.includes(event.code) ||
      KEY_LEFT.includes(event.code) ||
      KEY_RIGHT.includes(event.code) ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (KEY_CONFIRM.includes(event.code)) actions |= ACTION_CONFIRM;
    if (KEY_PAUSE.includes(event.code)) actions |= ACTION_PAUSE;
    if (KEY_DASH.includes(event.code)) actions |= ACTION_DASH;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseMove(event) {
    mouse = canvasPoint(event);
  }

  function onMouseDown(event) {
    mouse = canvasPoint(event);
    click = mouse;
    actions |= ACTION_CONFIRM;
  }

  function onTouchStart(event) {
    if (event.touches.length === 0) return;
    event.preventDefault();
    const touch = event.touches[0];
    mouse = canvasPoint(touch);
    click = mouse;
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });

  return {
    direction() {
      let x = 0;
      let y = 0;
      if (KEY_LEFT.some((code) => held.has(code))) x -= 1;
      if (KEY_RIGHT.some((code) => held.has(code))) x += 1;
      if (KEY_UP.some((code) => held.has(code))) y -= 1;
      if (KEY_DOWN.some((code) => held.has(code))) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.sqrt(2);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
