// Keyboard and mouse input, gathered into one small object the game polls.
// Keys are tracked by physical code so layouts do not matter.

export const input = {
  left: false, right: false, up: false, down: false,
  run: false, jump: false,
  pressed: new Set(),   // codes pressed since the last frame
  mouseX: 640, mouseY: 400, clicked: false,
};

const BINDINGS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'run', ShiftRight: 'run',
  Space: 'jump',
};

export function initInput(canvas, onAnyKey) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = BINDINGS[event.code];
    if (action) input[action] = true;
    input.pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (onAnyKey) onAnyKey(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const action = BINDINGS[event.code];
    if (action) input[action] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
    input.run = input.jump = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', () => {
    input.clicked = true;
    if (onAnyKey) onAnyKey('Mouse');
  });
}

export function wasPressed(code) {
  return input.pressed.has(code);
}

export function endFrame() {
  input.pressed.clear();
  input.clicked = false;
}
