// input.js — keyboard and mouse, translated into game intentions:
// a held direction, a dash, a pause, a clicked tile or button.

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

export function makeInput(canvas, handlers) {
  const held = [];
  const input = {
    heldDir() {
      return held.length > 0 ? KEY_DIRS[held[held.length - 1]] : null;
    },
  };

  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
      handlers.onMoveKey();
    } else if (event.code === "ShiftLeft" || event.code === "ShiftRight" || event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) handlers.onDash();
    } else if (event.code === "KeyP" || event.code === "Escape") {
      handlers.onPause();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyM") {
      handlers.onMute();
    } else if (/^Digit[1-5]$/.test(event.code)) {
      handlers.onWingKey(Number(event.code.slice(5)) - 1);
    } else if (event.code === "Enter") {
      handlers.onConfirm();
    }
  });
  window.addEventListener("keyup", (event) => {
    const i = held.indexOf(event.code);
    if (i >= 0) held.splice(i, 1);
  });
  window.addEventListener("blur", () => { held.length = 0; });

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener("pointerdown", (event) => {
    const p = toCanvas(event);
    handlers.onPointer(p.x, p.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    const p = toCanvas(event);
    handlers.onHover(p.x, p.y);
  });

  return input;
}
