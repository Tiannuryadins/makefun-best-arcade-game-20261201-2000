// Keyboard + pointer input. Pure state: the game reads `keys` and
// `pointer` each frame; nothing here touches the canvas or the state.
export function createInput() {
  return {
    keys: new Set(),
    pointer: { x: 0, y: 0, active: false, down: false },
    pressed: new Set(), // edge-triggered keys, consumed by the game loop
  };
}

export function attachInput(input, canvas) {
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    input.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    input.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  };
  const up = (e) => {
    input.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => input.keys.clear());

  const setPointer = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((e.clientX - rect.left) / rect.width) * 960;
    input.pointer.y = ((e.clientY - rect.top) / rect.height) * 720;
    input.pointer.active = true;
  };
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerdown', (e) => {
    setPointer(e);
    input.pointer.down = true;
    input.pressed.add('click');
  });
  window.addEventListener('pointerup', () => { input.pointer.down = false; });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

export function axis(input) {
  let x = 0, y = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('a')) x -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('d')) x += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('w')) y -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('s')) y += 1;
  if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
  return { x, y };
}

export function wasPressed(input, key) {
  if (input.pressed.has(key)) { input.pressed.delete(key); return true; }
  return false;
}
