// Keyboard and mouse input, translated into the game's own terms. The wisp is
// steered by WASD or the arrow keys, or by holding the mouse toward a point;
// Space or a mouse click dashes; Enter or a click confirms on menus; P or
// Escape pauses; M mutes. Edge-triggered actions are consumed once per frame.
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_DASH = 'dash';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const CONFIRM_KEYS = new Set(['Enter', 'Space', 'NumpadEnter']);
const DASH_KEYS = new Set(['Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);
const STEER_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2, down: false, inside: false };
  let mouseClicked = false;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const sx = VIEW.width / rect.width;
    const sy = VIEW.height / rect.height;
    mouse.x = (event.clientX - rect.left) * sx;
    mouse.y = (event.clientY - rect.top) * sy;
  }

  window.addEventListener('keydown', (event) => {
    if (STEER_KEYS.has(event.code) || event.code === 'Space') event.preventDefault();
    if (!event.repeat) {
      held.add(event.code);
      pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    toGameCoords(event);
    mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    toGameCoords(event);
    mouse.down = true;
    mouseClicked = true;
    pressed.add('MouseClick');
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function hasCode(set) {
    for (const code of set) if (pressed.has(code)) return true;
    return false;
  }

  return {
    mouse,
    /** The steering vector from keys, or null when no steer key is held. */
    steerKeys() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** True while the mouse button is held and the pointer is over the canvas. */
    steeringWithMouse() {
      return mouse.down && mouse.inside;
    },
    consume(action) {
      if (action === ACTION_CONFIRM) return hasCode(CONFIRM_KEYS) || mouseClicked;
      if (action === ACTION_DASH) return hasCode(DASH_KEYS) || mouseClicked;
      if (action === ACTION_PAUSE) return hasCode(PAUSE_KEYS);
      if (action === ACTION_MUTE) return hasCode(MUTE_KEYS);
      return false;
    },
    /** Drop this frame's edge-triggered presses; call once per frame. */
    endFrame() {
      pressed.clear();
      mouseClicked = false;
    },
  };
}
