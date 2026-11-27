// Gobble Run — Thanksgiving Escape: game loop and state machine.
// Title -> play -> paused / caught / escaped, with restart. Screenshot
// mode (?shot=...) renders one deterministic frame and stops.

import { VIEW, GROUND_Y } from './config.js';
import { createWorld, updateWorld, startRun } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot, parseShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const input = createInput(canvas);
const audio = createAudio();
const { shot, seed } = parseShot(window.location.search);
const world = createWorld(seed);
world.rng = world.rng; // seeded at construction

let lastTime = performance.now();
let shotRendered = false;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (shot) {
    // Deterministic screenshot mode: one fixed frame, then stop.
    if (!shotRendered) {
      applyShot(world, shot, seed);
      render(ctx, world);
      shotRendered = true;
      document.title = `Gobble Run — shot ${shot}`;
      window.__shotDone = true;
    }
    return;
  }

  // --- state transitions -----------------------------------------------------
  if (world.state === 'title') {
    world.time += dt;
    if (input.consumeKey('Enter') || input.consumeClick() || input.consumeJump()) {
      audio.unlock();
      startRun(world);
      audio.stage();
    }
  } else if (world.state === 'play') {
    if (input.consumeKey('KeyP')) {
      world.state = 'paused';
    } else if (input.consumeKey('KeyM')) {
      audio.toggleMute();
    } else {
      updateWorld(world, input, audio, dt);
    }
  } else if (world.state === 'paused') {
    if (input.consumeKey('KeyP')) world.state = 'play';
  } else if (world.state === 'caught' || world.state === 'escaped') {
    world.time += dt;
    if (input.consumeKey('KeyR') || input.consumeKey('Enter') || input.consumeClick()) {
      startRun(world);
    }
  }

  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);
