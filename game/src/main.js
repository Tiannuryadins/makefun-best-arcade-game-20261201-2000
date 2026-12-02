// VOIDBREAKER boot + loop.
//   ?shot=title|combat|boss|overdrive&seed=N  stages a screenshot state
//   (static: renders once, sets window.__shotReady for the capturer)
//   ?seed=N  plays a seeded run; best score persists in localStorage.
import { W, H } from './config.js';
import { createState, update } from './state.js';
import { render } from './render.js';
import { createInput, attachInput, axis, wasPressed } from './input.js';
import { shotState } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1337) || 1337;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fit();
window.addEventListener('resize', fit);

let best = 0;
try { best = Number(localStorage.getItem('voidbreaker-best') || 0) || 0; } catch { best = 0; }

let state = shotName ? shotState(shotName, seed) : createState(seed, best);
const input = createInput();
attachInput(input, canvas);

function readInput() {
  const a = axis(input);
  const pointer = input.pointer;
  const usePointer = pointer.active && pointer.down;
  const inp = {
    mx: a.x, my: a.y,
    px: usePointer ? pointer.x : null,
    py: usePointer ? pointer.y : null,
    fire: true,
    overdrive: wasPressed(input, 'x') || wasPressed(input, 'X'),
    pause: wasPressed(input, 'p') || wasPressed(input, 'P'),
    restart: wasPressed(input, 'r') || wasPressed(input, 'R'),
    start: wasPressed(input, 'Enter') || wasPressed(input, 'click'),
  };
  // clear the per-frame pressed set after reading
  input.pressed.clear();
  return inp;
}

function announce() {
  if (!statusEl) return;
  if (state.mode === 'title') statusEl.textContent = 'VOIDBREAKER. Press Enter to launch.';
  else if (state.mode === 'playing') statusEl.textContent = `Score ${state.score}, wave ${state.wave}, ${state.lives} lives.`;
  else if (state.mode === 'gameover') statusEl.textContent = `Game over. Final score ${state.score}. Press R to fly again.`;
}

let last = performance.now();
let announceT = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const inp = readInput();
  update(state, inp, dt);
  render(ctx, state);
  // persist best score
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem('voidbreaker-best', String(best)); } catch { /* private mode */ }
  }
  announceT += dt;
  if (announceT > 1) { announceT = 0; announce(); }
  requestAnimationFrame(frame);
}

if (shotName) {
  // staged shots are static: one render, then signal the capturer
  render(ctx, state);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
