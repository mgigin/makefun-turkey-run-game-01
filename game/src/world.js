// World state: the turkey, the farmer, hazards, corn, haystacks and stages.
// Pure game logic — no drawing here, no DOM here. Everything deterministic
// from the seed: the same seed always spawns the same world.

import { GROUND_Y, PHYSICS, RULES, STAGES } from './config.js';
import { makeRng, range, chance, pick } from './random.js';

export function stageFor(distance) {
  let current = STAGES[0];
  for (const s of STAGES) {
    if (distance >= s.from) current = s;
  }
  return current;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    time: 0,
    distance: 0, // metres travelled
    score: 0,
    corn: 0,
    lives: RULES.maxLives,
    state: 'title', // title | play | paused | caught | escaped
    stage: STAGES[0],
    stageIndex: 0,
    // The turkey.
    turkey: {
      x: 300,
      y: GROUND_Y,
      vy: 0,
      onGround: true,
      flaps: 0, // air flaps used (max 1 extra)
      hidden: false,
      hideTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      invincibleTimer: 0,
      facing: 1,
      runPhase: 0,
      hitFlash: 0,
    },
    // The farmer chasing from behind (screen x of his feet).
    farmer: {
      gap: RULES.farmerStartGap, // px behind the turkey
      speed: RULES.farmerBaseSpeed,
      searching: 0, // seconds left of searching a haystack
      runPhase: 0,
      angry: false,
    },
    obstacles: [], // {kind, x, y, w, h, passed, seed}
    pickups: [], // {kind: 'corn', x, y, taken}
    haystacks: [], // {x, w, used}
    particles: [], // {x, y, vx, vy, life, color, size, kind}
    floaters: [], // {x, y, text, life, color}
    spawnX: 1350, // next spawn cursor (world px ahead)
    nextSpawnAt: 420, // distance (m) of the next spawn batch
    alarmOn: false,
    stats: { jumps: 0, dashes: 0, hides: 0, hits: 0, cornCollected: 0 },
    endReason: null, // 'caught' | 'escaped'
    endStats: null,
  };
}

function spawnBatch(world) {
  const { rng } = world;
  const d = world.distance;
  const stage = stageFor(d);
  const kinds = [];
  // Farmyard: fences, hay bales, corn rows, falling knives (rare).
  // Kitchen: ovens, falling knives, rolling pins, pots.
  // Forest: fences, knives, logs.
  if (stage.key === 'farmyard') {
    kinds.push('fence', 'fence', 'hay', 'corn', 'corn', 'knife', 'hay');
  } else if (stage.key === 'kitchen') {
    kinds.push('oven', 'knife', 'knife', 'corn', 'rolling', 'oven', 'pot');
  } else {
    kinds.push('fence', 'log', 'knife', 'corn', 'hay', 'knife');
  }
  const kind = pick(rng, kinds);
  const x = world.spawnX + range(rng, 0, 260);

  if (kind === 'corn') {
    // A row of 3 corn cobs floating at jump height.
    const baseY = GROUND_Y - range(rng, 70, 170);
    for (let i = 0; i < 3; i++) {
      world.pickups.push({ kind: 'corn', x: x + i * 46, y: baseY, taken: false, bob: rng() * 6.28 });
    }
    world.spawnX = x + 220;
    return;
  }
  if (kind === 'hay') {
    world.haystacks.push({ x, w: 110, used: false });
    world.obstacles.push({ kind: 'hay', x, y: GROUND_Y - 64, w: 110, h: 64, passed: false });
    world.spawnX = x + 260;
    return;
  }
  if (kind === 'fence') {
    world.obstacles.push({ kind: 'fence', x, y: GROUND_Y - 62, w: 34, h: 62, passed: false });
  } else if (kind === 'log') {
    world.obstacles.push({ kind: 'log', x, y: GROUND_Y - 44, w: 96, h: 44, passed: false });
  } else if (kind === 'knife') {
    // A carving knife drops from the sky ahead of the turkey.
    world.obstacles.push({
      kind: 'knife',
      x,
      y: -90,
      w: 26,
      h: 96,
      vy: range(rng, 420, 560),
      passed: false,
      stuck: false,
    });
  } else if (kind === 'oven') {
    world.obstacles.push({ kind: 'oven', x, y: GROUND_Y - 120, w: 120, h: 120, passed: false, flame: rng() * 6.28 });
  } else if (kind === 'rolling') {
    world.obstacles.push({ kind: 'rolling', x, y: GROUND_Y - 34, w: 84, h: 34, vx: -range(rng, 60, 120), passed: false });
  } else if (kind === 'pot') {
    world.obstacles.push({ kind: 'pot', x, y: GROUND_Y - 56, w: 64, h: 56, passed: false });
  }
  // After a hazard, sometimes add corn as a reward line.
  if (chance(rng, 0.45)) {
    const baseY = GROUND_Y - range(rng, 90, 180);
    for (let i = 0; i < 2; i++) {
      world.pickups.push({ kind: 'corn', x: x + 150 + i * 46, y: baseY, taken: false, bob: rng() * 6.28 });
    }
  }
  world.spawnX = x + range(rng, 260, 420);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function turkeyBox(t) {
  // Tight hitbox: the turkey body, not its tail feathers.
  return { x: t.x - 26, y: t.y - 52, w: 52, h: 52 };
}

export function updateWorld(world, input, audio, dt) {
  const t = world.turkey;
  const f = world.farmer;

  if (world.state !== 'play') return;
  world.time += dt;

  // --- stage changes -------------------------------------------------------
  const stage = stageFor(world.distance);
  if (stage.key !== world.stage.key) {
    world.stage = stage;
    world.stageIndex += 1;
    world.floaters.push({ x: 640, y: 200, text: stage.name + '!', life: 2.2, color: '#ffd23e' });
    audio.stage();
  }

  // --- turkey vertical physics ---------------------------------------------
  const speed = currentSpeed(world, input);
  if (t.hidden) {
    t.hideTimer -= dt;
    if (t.hideTimer <= 0) {
      t.hidden = false;
      world.floaters.push({ x: t.x, y: t.y - 90, text: 'PHEW!', life: 1.2, color: '#a8d08d' });
    }
  } else {
    t.vy += PHYSICS.gravity * dt;
    if (t.vy > PHYSICS.maxFall) t.vy = PHYSICS.maxFall;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
      t.flaps = 0;
    } else {
      t.onGround = false;
    }
    t.runPhase += dt * (speed / 34);
  }
  if (t.invincibleTimer > 0) t.invincibleTimer -= dt;
  if (t.hitFlash > 0) t.hitFlash -= dt;
  if (t.dashTimer > 0) t.dashTimer -= dt;
  if (t.dashCooldown > 0) t.dashCooldown -= dt;

  // --- jump / flap ----------------------------------------------------------
  if (input.consumeJump()) {
    if (t.hidden) {
      // Hopping out of the haystack.
      t.hidden = false;
    } else if (t.onGround) {
      t.vy = PHYSICS.jumpVelocity;
      t.onGround = false;
      t.flaps = 0;
      world.stats.jumps += 1;
      audio.jump();
      burst(world, t.x, t.y + 4, 6, '#e8dcc0');
    } else if (t.flaps < 1) {
      t.vy = PHYSICS.flapVelocity;
      t.flaps += 1;
      world.stats.jumps += 1;
      audio.flap();
      burst(world, t.x, t.y + 10, 8, '#ffffff');
    }
  }

  // --- dash (mouse click or Shift) ------------------------------------------
  const click = input.consumeClick();
  if ((input.consumeDash() || click) && t.dashCooldown <= 0 && !t.hidden) {
    t.dashTimer = PHYSICS.dashTime;
    t.dashCooldown = PHYSICS.dashCooldown;
    world.stats.dashes += 1;
    audio.dash();
    burst(world, t.x - 20, t.y - 20, 10, '#ffd23e');
  }

  // --- hide in a haystack (Down near hay) ------------------------------------
  if (input.downHeld && t.onGround && !t.hidden) {
    const hay = world.haystacks.find((h) => !h.used && Math.abs(h.x + h.w / 2 - t.x) < 70);
    if (hay) {
      hay.used = true;
      t.hidden = true;
      t.hideTimer = PHYSICS.hideTime;
      world.stats.hides += 1;
      audio.hide();
      f.searching = PHYSICS.hideTime + 0.6;
      world.floaters.push({ x: t.x, y: t.y - 100, text: 'SHHH…', life: 1.4, color: '#a8d08d' });
    }
  }

  // --- distance & score -------------------------------------------------------
  const metres = (speed * dt) / 12;
  world.distance += metres;
  world.score += Math.round(metres * RULES.distanceScorePerMetre);

  // --- spawn ahead ------------------------------------------------------------
  while (world.distance + 90 > world.nextSpawnAt) {
    world.nextSpawnAt += 34;
    spawnBatch(world);
  }

  // --- move the world left ------------------------------------------------------
  const dx = speed * dt;
  for (const o of world.obstacles) {
    o.x -= dx;
    if (o.kind === 'knife' && !o.stuck) {
      o.y += o.vy * dt;
      if (o.y + o.h >= GROUND_Y) {
        o.y = GROUND_Y - o.h;
        o.stuck = true;
      }
    }
    if (o.kind === 'rolling') o.x += o.vx * dt;
  }
  for (const p of world.pickups) p.x -= dx;
  for (const h of world.haystacks) h.x -= dx;
  world.spawnX -= dx;

  // --- farmer AI ------------------------------------------------------------------
  // The farmer runs after the turkey. Hitting things slows the turkey's escape
  // (handled by shrinking the gap on hits); hiding makes him search and lose ground.
  f.runPhase += dt * 9;
  if (f.searching > 0) {
    f.searching -= dt;
    f.gap += (RULES.farmerBaseSpeed * 0.9 + 40) * dt; // he falls behind while searching
    if (f.searching <= 0) f.gap -= RULES.farmerSearchPenalty * 0; // already accounted
  } else {
    // He closes in when the turkey is slow, falls back when it sprints.
    // gap grows when the turkey outruns him, shrinks when it dawdles.
    // No floor: if the gap reaches zero he catches the turkey.
    const closing = (speed - f.speed) * dt;
    f.gap += closing * 0.55;
  }
  if (f.gap > 420) f.gap = 420;
  const wasAlarm = world.alarmOn;
  world.alarmOn = f.gap < 130 && f.searching <= 0;
  if (world.alarmOn && !wasAlarm) audio.alarm();
  f.angry = f.gap < 150;

  // --- collisions -------------------------------------------------------------------
  const box = turkeyBox(t);
  if (!t.hidden && t.invincibleTimer <= 0) {
    for (const o of world.obstacles) {
      if (o.passed) continue;
      const ob = obstacleBox(o);
      if (!ob) continue;
      if (rectsOverlap(box, ob)) {
        takeHit(world, audio, o);
        break;
      }
      // Clearing a ground obstacle scores a little bonus.
      if (o.x + o.w < t.x - 30 && !o.passed && o.kind !== 'knife') {
        o.passed = true;
        world.score += 10;
      }
    }
  }
  // Corn pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const pb = { x: p.x - 14, y: p.y - 16, w: 28, h: 32 };
    if (rectsOverlap(box, pb)) {
      p.taken = true;
      world.corn += 1;
      world.score += RULES.cornScore;
      world.stats.cornCollected += 1;
      audio.corn();
      world.floaters.push({ x: p.x, y: p.y - 24, text: '+50', life: 0.9, color: '#ffd23e' });
      burst(world, p.x, p.y, 5, '#ffd23e');
    }
  }

  // --- prune --------------------------------------------------------------------------
  world.obstacles = world.obstacles.filter((o) => o.x > -220);
  world.pickups = world.pickups.filter((p) => p.x > -80 && !p.taken);
  world.haystacks = world.haystacks.filter((h) => h.x + h.w > -80);

  // --- particles & floaters --------------------------------------------------------------
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const fl of world.floaters) {
    fl.y -= 34 * dt;
    fl.life -= dt;
  }
  world.floaters = world.floaters.filter((fl) => fl.life > 0);

  // --- caught / escaped ----------------------------------------------------------------------
  if (f.gap <= RULES.farmerCatchGap) {
    endRun(world, audio, 'caught');
  } else if (world.distance >= RULES.escapeDistance) {
    endRun(world, audio, 'escaped');
  }
}

export function currentSpeed(world, input) {
  const t = world.turkey;
  if (t.hidden) return 0;
  if (t.dashTimer > 0) return PHYSICS.dashSpeed;
  // Holding Right sprints (the farmer falls behind, but obstacles come
  // faster); holding Left slows down to time a jump.
  if (input && input.rightHeld && !input.leftHeld) return PHYSICS.sprintSpeed;
  if (input && input.leftHeld && !input.rightHeld) return 260;
  return PHYSICS.baseSpeed;
}

function obstacleBox(o) {
  if (o.kind === 'fence') return { x: o.x + 4, y: o.y + 8, w: o.w - 8, h: o.h - 8 };
  if (o.kind === 'log') return { x: o.x + 4, y: o.y + 10, w: o.w - 8, h: o.h - 10 };
  if (o.kind === 'hay') return { x: o.x + 8, y: o.y + 14, w: o.w - 16, h: o.h - 14 };
  if (o.kind === 'knife') return { x: o.x + 6, y: o.y + 6, w: o.w - 12, h: o.h - 12 };
  if (o.kind === 'oven') return { x: o.x + 6, y: o.y + 30, w: o.w - 12, h: o.h - 30 };
  if (o.kind === 'rolling') return { x: o.x + 4, y: o.y + 6, w: o.w - 8, h: o.h - 6 };
  if (o.kind === 'pot') return { x: o.x + 4, y: o.y + 8, w: o.w - 8, h: o.h - 8 };
  return null;
}

function takeHit(world, audio, obstacle) {
  const t = world.turkey;
  world.lives -= 1;
  world.stats.hits += 1;
  t.invincibleTimer = PHYSICS.invincibleTime;
  t.hitFlash = 0.35;
  world.farmer.gap -= 70; // a stumble lets the farmer close in
  audio.hit();
  burst(world, t.x, t.y - 30, 12, '#ff3d00');
  world.floaters.push({ x: t.x, y: t.y - 90, text: 'OUCH!', life: 1.1, color: '#ff6b4a' });
  if (world.lives <= 0) {
    endRun(world, audio, 'caught');
  }
}

function burst(world, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 60 + world.rng() * 140;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: 0.5 + world.rng() * 0.4,
      color,
      size: 3 + world.rng() * 4,
      kind: 'dot',
    });
  }
}

function endRun(world, audio, reason) {
  if (world.state !== 'play') return;
  world.state = reason === 'escaped' ? 'escaped' : 'caught';
  world.endReason = reason;
  const bonus = reason === 'escaped' ? 500 + world.lives * 200 : 0;
  world.score += bonus;
  world.endStats = {
    score: world.score,
    distance: Math.floor(world.distance),
    corn: world.corn,
    time: world.time.toFixed(1),
    jumps: world.stats.jumps,
    dashes: world.stats.dashes,
    hides: world.stats.hides,
    bonus,
  };
  if (reason === 'escaped') audio.win();
  else audio.lose();
}

export function startRun(world) {
  const fresh = createWorld(world.seed);
  // Keep the seed, reset everything else.
  Object.assign(world, fresh);
  world.state = 'play';
}

export function turkeyBoxForRender(t) {
  return turkeyBox(t);
}
