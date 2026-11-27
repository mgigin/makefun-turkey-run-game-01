// Keyboard + mouse input. Keys are edge-triggered where the game needs a
// press (jump, dash, pause) and level-triggered where it needs a hold.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys pressed since last consume()
  let click = false; // mouse click since last consume()
  let clickX = 0;
  let clickY = 0;

  const JUMP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);
  const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
  const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
  const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
  const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    clickX = e.clientX - rect.left;
    clickY = e.clientY - rect.top;
    click = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    get jumpHeld() {
      return [...JUMP_KEYS].some((k) => keys.has(k));
    },
    get downHeld() {
      return [...DOWN_KEYS].some((k) => keys.has(k));
    },
    get leftHeld() {
      return [...LEFT_KEYS].some((k) => keys.has(k));
    },
    get rightHeld() {
      return [...RIGHT_KEYS].some((k) => keys.has(k));
    },
    get dashHeld() {
      return [...DASH_KEYS].some((k) => keys.has(k));
    },
    // Edge-triggered reads: true once per physical press.
    consumeJump() {
      for (const k of JUMP_KEYS) {
        if (pressed.has(k)) {
          pressed.delete(k);
          return true;
        }
      }
      return false;
    },
    consumeDash() {
      for (const k of DASH_KEYS) {
        if (pressed.has(k)) {
          pressed.delete(k);
          return true;
        }
      }
      return false;
    },
    consumeClick() {
      if (!click) return null;
      click = false;
      return { x: clickX, y: clickY };
    },
    consumeKey(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    },
    consumeAnyKey() {
      if (pressed.size === 0) return null;
      const first = pressed.values().next().value;
      pressed.clear();
      return first;
    },
    // Called once per frame so stale presses never leak into the next frame.
    endFrame() {
      pressed.clear();
      click = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
