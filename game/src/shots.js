// Deterministic screenshot scenes: ?shot=start|play|kitchen|end&seed=N
// Each scene builds a fixed world state and renders one frame, so the
// screenshots are reproducible and show the game at its best.

import { GROUND_Y, RULES } from './config.js';
import { createWorld, stageFor } from './world.js';

function place(world, spec) {
  // spec: {distance, turkeyY, turkeyVy, farmerGap, lives, score, corn,
  //        obstacles: [{kind, x, y?}], pickups: [{x, y}]}
  world.distance = spec.distance;
  world.score = spec.score ?? 1240;
  world.corn = spec.corn ?? 7;
  world.lives = spec.lives ?? 3;
  world.stage = stageFor(spec.distance);
  world.time = 3.7;
  const t = world.turkey;
  t.y = spec.turkeyY ?? GROUND_Y;
  t.vy = spec.turkeyVy ?? 0;
  t.onGround = (spec.turkeyY ?? GROUND_Y) >= GROUND_Y;
  t.runPhase = 1.2;
  world.farmer.gap = spec.farmerGap ?? 200;
  world.farmer.angry = (spec.farmerGap ?? 200) < 150;
  world.obstacles = (spec.obstacles || []).map((o) => ({
    kind: o.kind,
    x: o.x,
    y: o.y ?? GROUND_Y - 62,
    w: o.w ?? 40,
    h: o.h ?? 62,
    vy: 0,
    stuck: o.kind === 'knife' ? true : false,
    passed: false,
    flame: 1.1,
  }));
  world.pickups = (spec.pickups || []).map((p) => ({ kind: 'corn', x: p.x, y: p.y, taken: false, bob: 0.5 }));
  world.haystacks = (spec.haystacks || []).map((h) => ({ x: h.x, w: h.w ?? 110, used: false }));
  world.floaters = [];
  world.particles = [];
}

export function applyShot(world, shot, seed) {
  const fresh = createWorld(seed || 7);
  Object.assign(world, fresh);

  if (shot === 'start') {
    world.state = 'title';
    world.time = 0.6; // blink phase where the PLAY prompt is visible
    return;
  }
  if (shot === 'play') {
    world.state = 'play';
    place(world, {
      distance: 320,
      turkeyY: GROUND_Y - 150,
      turkeyVy: -300,
      farmerGap: 210,
      score: 1890,
      corn: 9,
      obstacles: [
        { kind: 'fence', x: 620, y: GROUND_Y - 62, w: 34, h: 62 },
        { kind: 'knife', x: 900, y: GROUND_Y - 96, w: 26, h: 96 },
        { kind: 'hay', x: 1060, y: GROUND_Y - 64, w: 110, h: 64 },
      ],
      pickups: [
        { x: 660, y: GROUND_Y - 150 },
        { x: 706, y: GROUND_Y - 150 },
        { x: 752, y: GROUND_Y - 150 },
      ],
      haystacks: [{ x: 1060, w: 110 }],
    });
    return;
  }
  if (shot === 'kitchen') {
    world.state = 'play';
    place(world, {
      distance: 860,
      turkeyY: GROUND_Y,
      farmerGap: 120,
      lives: 2,
      score: 4210,
      corn: 18,
      obstacles: [
        { kind: 'oven', x: 560, y: GROUND_Y - 120, w: 120, h: 120 },
        { kind: 'knife', x: 820, y: GROUND_Y - 96, w: 26, h: 96 },
        { kind: 'rolling', x: 1000, y: GROUND_Y - 34, w: 84, h: 34 },
        { kind: 'pot', x: 1150, y: GROUND_Y - 56, w: 64, h: 56 },
      ],
      pickups: [
        { x: 700, y: GROUND_Y - 170 },
        { x: 746, y: GROUND_Y - 170 },
      ],
    });
    world.alarmOn = true;
    return;
  }
  if (shot === 'end') {
    world.state = 'escaped';
    world.endReason = 'escaped';
    world.distance = 1500;
    world.stage = stageFor(1500); // forest gate backdrop, not the farmyard
    world.score = 9840;
    world.corn = 31;
    world.time = 5.2;
    world.endStats = {
      score: 9840,
      distance: 1500,
      corn: 31,
      time: '86.4',
      jumps: 47,
      dashes: 9,
      hides: 4,
      bonus: 900,
    };
    return;
  }
  // Unknown shot: fall back to the title screen.
  world.state = 'title';
  world.time = 2.4;
}

export function parseShot(search) {
  const params = new URLSearchParams(search || '');
  return {
    shot: params.get('shot') || null,
    seed: parseInt(params.get('seed') || '7', 10) || 7,
  };
}
