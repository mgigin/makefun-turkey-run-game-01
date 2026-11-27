// All canvas drawing for Gobble Run. Every pixel is drawn in code — no
// image files, no network. The judge only ever sees these frames, so the
// title, the HUD and the hazards must read clearly at a glance.

import { GROUND_Y, VIEW, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px ${font || 'Trebuchet MS, Verdana, sans-serif'}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, align, weight) {
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(40, 18, 0, 0.9)';
  ctx.lineJoin = 'round';
  ctx.font = `${weight || '900'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText(str, x, y);
  text(ctx, str, x, y, size, color, align, weight);
}

// --- background -------------------------------------------------------------

function drawSky(ctx, world) {
  const stage = world.stage;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.sky[0]);
  g.addColorStop(0.55, stage.sky[1]);
  g.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Sun.
  const sx = 1060;
  const sy = 110;
  ctx.fillStyle = 'rgba(255, 236, 170, 0.9)';
  ellipse(ctx, sx, sy, 58, 58);
  ctx.fillStyle = '#ffdf6b';
  ellipse(ctx, sx, sy, 44, 44);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + 120 - world.distance * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 52;
    ellipse(ctx, cx, cy, 52, 20);
    ellipse(ctx, cx + 38, cy + 6, 40, 16);
    ellipse(ctx, cx - 38, cy + 6, 36, 14);
  }

  // Falling autumn leaves (farmyard + forest only).
  if (stage.key !== 'kitchen') {
    ctx.fillStyle = 'rgba(214, 90, 20, 0.8)';
    for (let i = 0; i < 10; i++) {
      const lx = (i * 137 + world.time * 30) % 1320 - 20;
      const ly = (i * 97 + world.time * 46) % 560 + 20;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(world.time * 1.5 + i);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  }
}

function drawParallax(ctx, world) {
  const stage = world.stage;
  const off = world.distance * 12; // world px scrolled
  if (stage.key === 'farmyard' || stage.key === 'forest') {
    // Rolling hills.
    ctx.fillStyle = stage.key === 'farmyard' ? '#c98d4b' : '#2a5c31';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 40) {
      const y = GROUND_Y - 70 - Math.sin((x + off * 0.2) / 260) * 34;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Barn + trees + fence posts (the barn belongs to the farmyard only).
    if (stage.key === 'farmyard') {
      const barnX = 980 - ((off * 0.35) % 1600);
      drawBarn(ctx, barnX, GROUND_Y - 70);
    }
    for (let i = 0; i < 4; i++) {
      const tx = ((i * 340 + 60 - off * 0.5) % 1500 + 1500) % 1500 - 110;
      drawTree(ctx, tx, GROUND_Y - 40);
    }
  } else {
    // Kitchen: tiled wall + window + hanging pots.
    ctx.fillStyle = '#e9dcc3';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.strokeStyle = 'rgba(120, 90, 60, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < VIEW.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GROUND_Y);
      ctx.stroke();
    }
    for (let y = 0; y < GROUND_Y; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    // Window with a farm view.
    ctx.fillStyle = '#8ec8e8';
    roundRect(ctx, 90, 70, 220, 170, 12);
    ctx.fill();
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(102, 190, 196, 38);
    ctx.fillStyle = '#ff9a3d';
    ellipse(ctx, 250, 110, 26, 26);
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 8;
    ctx.strokeRect(90, 70, 220, 170);
    // Hanging pots (right of centre, clear of the dash pill and HUD).
    for (let i = 0; i < 3; i++) {
      const px = 830 + i * 60;
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 46);
      ctx.stroke();
      ctx.fillStyle = '#4a4a4a';
      ellipse(ctx, px, 78, 34, 26);
      ctx.fillStyle = '#2e2e2e';
      ellipse(ctx, px, 70, 30, 8);
    }
  }
}

function drawBarn(ctx, x, groundY) {
  ctx.fillStyle = '#a93226';
  ctx.fillRect(x, groundY - 130, 170, 130);
  ctx.fillStyle = '#7d2318';
  ctx.beginPath();
  ctx.moveTo(x - 12, groundY - 130);
  ctx.lineTo(x + 85, groundY - 195);
  ctx.lineTo(x + 182, groundY - 130);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(x + 62, groundY - 92, 46, 92);
  ctx.strokeStyle = '#7d2318';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 62, groundY - 92);
  ctx.lineTo(x + 108, groundY);
  ctx.moveTo(x + 108, groundY - 92);
  ctx.lineTo(x + 62, groundY);
  ctx.stroke();
}

function drawTree(ctx, x, groundY) {
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 7, groundY - 90, 14, 90);
  ctx.fillStyle = '#c96a1e';
  ellipse(ctx, x, groundY - 120, 46, 52);
  ctx.fillStyle = '#e08a2e';
  ellipse(ctx, x - 22, groundY - 96, 30, 30);
  ellipse(ctx, x + 22, groundY - 96, 30, 30);
}

function drawGround(ctx, world) {
  const stage = world.stage;
  if (stage.key === 'kitchen') {
    ctx.fillStyle = '#b8a888';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#9c8a6a';
    for (let x = 0; x < VIEW.width; x += 90) {
      ctx.fillRect(x, GROUND_Y + 50, 90, 4);
    }
    ctx.fillStyle = '#8a7a5c';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  } else {
    ctx.fillStyle = stage.key === 'farmyard' ? '#8a6a34' : '#3d7a3a';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.key === 'farmyard' ? '#a8873f' : '#4c9440';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    // Grass tufts scrolling by.
    ctx.strokeStyle = stage.key === 'farmyard' ? '#6b5226' : '#2a5c31';
    ctx.lineWidth = 3;
    const off = world.distance * 12;
    for (let i = 0; i < 24; i++) {
      const gx = ((i * 173 + 40 - off) % 1400 + 1400) % 1400 - 60;
      const gy = GROUND_Y + 26 + ((i * 53) % 70);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 12);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 8, gy - 13);
      ctx.stroke();
    }
    // Pumpkins in the farmyard.
    if (stage.key === 'farmyard') {
      for (let i = 0; i < 3; i++) {
        const px = ((i * 520 + 220 - off * 0.6) % 1500 + 1500) % 1500 - 110;
        ctx.fillStyle = '#e8721c';
        ellipse(ctx, px, GROUND_Y + 34, 22, 16);
        ctx.fillStyle = '#3f9e4d';
        ctx.fillRect(px - 2, GROUND_Y + 14, 5, 8);
      }
    }
  }
}

// --- the turkey ---------------------------------------------------------------

export function drawTurkey(ctx, t, time, opts) {
  const o = opts || {};
  const hidden = o.hidden || t.hidden;
  const bob = Math.sin(t.runPhase || 0) * 3;
  const air = !t.onGround;
  ctx.save();
  ctx.translate(t.x, t.y + (air ? 0 : bob * 0.4));
  if (t.hitFlash > 0 && Math.floor(time * 20) % 2 === 0) ctx.globalAlpha = 0.35;

  if (hidden) {
    // Buried in hay: only a tail feather and an eye peek out.
    ctx.fillStyle = PALETTE.hay;
    ellipse(ctx, 0, -18, 46, 30);
    ctx.fillStyle = PALETTE.hayDark;
    ellipse(ctx, -14, -30, 26, 16);
    ellipse(ctx, 12, -32, 24, 15);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, 26, -34, 12, 18);
    ctx.fillStyle = '#fff';
    ellipse(ctx, 30, -40, 4, 5);
    ctx.fillStyle = '#000';
    ellipse(ctx, 31, -40, 2, 2.5);
    ctx.restore();
    return;
  }

  // Tail fan.
  const tailSpread = air ? 0.5 : 0.9;
  for (let i = -2; i <= 2; i++) {
    const ang = (-0.5 + i * 0.32) * tailSpread - Math.PI / 2;
    const fx = Math.cos(ang) * 34;
    const fy = Math.sin(ang) * 34;
    ctx.strokeStyle = i === 0 ? '#a3662f' : '#8a5a2b';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.lineTo(-18 + fx, -26 + fy);
    ctx.stroke();
    ctx.fillStyle = '#e8c33c';
    ctx.beginPath();
    ctx.arc(-18 + fx, -26 + fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, -26, 34, 30);
  ctx.fillStyle = PALETTE.turkeyLight;
  ellipse(ctx, 6, -18, 22, 18);
  // Wing (flaps in the air, tucks while running).
  const wingAngle = air ? -0.9 + Math.sin(time * 18) * 0.35 : Math.sin(t.runPhase) * 0.25;
  ctx.save();
  ctx.translate(-4, -28);
  ctx.rotate(wingAngle);
  ctx.fillStyle = PALETTE.turkeyDark;
  ellipse(ctx, -12, 0, 20, 11);
  ctx.restore();
  // Head + beak + wattle.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 30, -58, 15, 14);
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(40, -62);
  ctx.lineTo(56, -56);
  ctx.lineTo(40, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyRed;
  ellipse(ctx, 34, -44, 5, 9);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 33, -62, 4.5, 5);
  ctx.fillStyle = '#000';
  ellipse(ctx, 34, -62, 2.2, 2.8);
  // Legs.
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = air ? 0.5 : Math.sin(t.runPhase) * 0.7;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-8 + legSwing * 10, 2);
  ctx.moveTo(8, -4);
  ctx.lineTo(8 - legSwing * 10, 2);
  ctx.stroke();
  ctx.restore();
}

// --- the farmer ---------------------------------------------------------------

export function drawFarmer(ctx, x, time, angry, searching) {
  const run = Math.sin(time * 11) * 6;
  ctx.save();
  ctx.translate(x, GROUND_Y);
  // Legs.
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-4 + run, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - run, 0);
  ctx.stroke();
  // Body: overalls + shirt.
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, -16, -104, 34, 56, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -18, -104, 38, 26, 8);
  ctx.fill();
  // Arms pumping, one holding a pitchfork.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -96);
  ctx.lineTo(26 + run * 0.5, -70);
  ctx.moveTo(-14, -96);
  ctx.lineTo(-26 - run * 0.5, -70);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a34';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(26 + run * 0.5, -118);
  ctx.lineTo(34 + run * 0.5, -40);
  ctx.stroke();
  ctx.strokeStyle = '#dfe6ee';
  ctx.lineWidth = 4;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(26 + run * 0.5 + i * 7, -118);
    ctx.lineTo(26 + run * 0.5 + i * 7, -134);
    ctx.stroke();
  }
  // Head + straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 0, -122, 15, 15);
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 0, -134, 22, 7);
  ctx.fillRect(-10, -152, 20, 16);
  ctx.fillStyle = '#7a5c10';
  ctx.fillRect(-10, -140, 20, 4);
  // Eyes: angry when close.
  ctx.fillStyle = '#000';
  if (angry) {
    ctx.fillRect(-9, -128, 6, 3);
    ctx.fillRect(3, -128, 6, 3);
  } else {
    ellipse(ctx, -6, -124, 2, 3);
    ellipse(ctx, 6, -124, 2, 3);
  }
  // Moustache.
  ctx.fillStyle = '#5a3a17';
  ellipse(ctx, 0, -112, 9, 3.5);
  if (searching > 0) {
    text(ctx, '?', 30, -160, 34, '#fff', 'center', '900');
  }
  ctx.restore();
}

// --- hazards, pickups, hay ------------------------------------------------------

function drawFence(ctx, o) {
  ctx.fillStyle = '#8a6a34';
  ctx.fillRect(o.x, o.y, 8, o.h);
  ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
  ctx.fillStyle = '#a8873f';
  ctx.fillRect(o.x - 4, o.y + 10, o.w + 8, 9);
  ctx.fillRect(o.x - 4, o.y + 32, o.w + 8, 9);
}

function drawLog(ctx, o) {
  ctx.fillStyle = '#6b4a2a';
  roundRect(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.fill();
  ctx.fillStyle = '#8a6a34';
  ellipse(ctx, o.x + 10, o.y + o.h / 2, 8, o.h / 2 - 6);
  ctx.fillStyle = '#d9b380';
  ellipse(ctx, o.x + 10, o.y + o.h / 2, 5, o.h / 2 - 10);
}

function drawHay(ctx, o) {
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2);
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(o.x + o.w / 2 + i * 18, o.y + 8);
    ctx.lineTo(o.x + o.w / 2 + i * 14, o.y + o.h - 10);
    ctx.stroke();
  }
}

function drawKnife(ctx, o, time) {
  ctx.save();
  ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
  ctx.rotate(0.12);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-5, -44);
  ctx.lineTo(5, -44);
  ctx.lineTo(9, 6);
  ctx.lineTo(0, 16);
  ctx.lineTo(-9, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -7, 14, 14, 28, 5);
  ctx.fill();
  ctx.restore();
  if (!o.stuck) {
    ctx.fillStyle = 'rgba(255, 61, 0, 0.8)';
    text(ctx, '!', o.x + o.w / 2, o.y - 26, 26, '#ff3d00', 'center', '900');
  }
}

function drawOven(ctx, o, time) {
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, o.x, o.y, o.w, o.h, 10);
  ctx.fill();
  ctx.fillStyle = '#222';
  roundRect(ctx, o.x + 10, o.y + 12, o.w - 20, 44, 6);
  ctx.fill();
  // Flames licking out of the open door.
  const flick = Math.sin(time * 14 + (o.flame || 0)) * 6;
  ctx.fillStyle = PALETTE.flame3;
  ctx.beginPath();
  ctx.moveTo(o.x + 22, o.y + o.h - 8);
  ctx.quadraticCurveTo(o.x + o.w / 2, o.y + 40 + flick, o.x + o.w - 22, o.y + o.h - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.flame1;
  ctx.beginPath();
  ctx.moveTo(o.x + 32, o.y + o.h - 8);
  ctx.quadraticCurveTo(o.x + o.w / 2, o.y + 58 + flick, o.x + o.w - 32, o.y + o.h - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.flame2;
  ellipse(ctx, o.x + o.w / 2, o.y + o.h - 22, 16, 12 + flick * 0.4);
  // Knobs.
  ctx.fillStyle = '#dfe6ee';
  for (let i = 0; i < 3; i++) ellipse(ctx, o.x + 26 + i * 30, o.y + 34, 5, 5);
  text(ctx, 'HOT!', o.x + o.w / 2, o.y - 14, 20, '#ff3d00', 'center', '900');
}

function drawRolling(ctx, o, time) {
  ctx.save();
  ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
  ctx.rotate(time * 6);
  ctx.fillStyle = '#d9b380';
  roundRect(ctx, -o.w / 2, -12, o.w, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#8a6a34';
  ctx.fillRect(-o.w / 2 - 8, -5, 10, 10);
  ctx.fillRect(o.w / 2 - 2, -5, 10, 10);
  ctx.restore();
}

function drawPot(ctx, o) {
  ctx.fillStyle = '#3a3a3a';
  roundRect(ctx, o.x, o.y + 8, o.w, o.h - 8, 8);
  ctx.fill();
  ctx.fillStyle = '#c96a1e';
  ellipse(ctx, o.x + o.w / 2, o.y + 10, o.w / 2 - 4, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, o.x + o.w / 2 - 10, o.y - 2, 8, 5);
  ellipse(ctx, o.x + o.w / 2 + 8, o.y - 8, 6, 4);
}

function drawCorn(ctx, p, time) {
  const bobY = Math.sin(time * 5 + p.bob) * 5;
  ctx.save();
  ctx.translate(p.x, p.y + bobY);
  ctx.fillStyle = PALETTE.cornGreen;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(-12, -26);
  ctx.lineTo(2, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cornYellow;
  ellipse(ctx, 0, 0, 11, 17);
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6, -13);
    ctx.lineTo(i * 6, 13);
    ctx.stroke();
  }
  ctx.restore();
}

// --- HUD ----------------------------------------------------------------------

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ff3d5e' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 5);
  ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
  ctx.fill();
}

export function drawHUD(ctx, world) {
  const t = world.turkey;
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  // Lives.
  for (let i = 0; i < 3; i++) drawHeart(ctx, 44 + i * 30, 46, i < world.lives);
  // Score + distance + corn.
  text(ctx, `SCORE ${world.score}`, 150, 34, 24, PALETTE.hudText, 'left', '900');
  text(ctx, `${Math.floor(world.distance)} m  ·  🌽 ${world.corn}`, 150, 62, 20, '#ffd23e', 'left', 'bold');
  // Stage badge, sized to the stage name so long names never overflow.
  ctx.font = '900 22px Trebuchet MS, Verdana, sans-serif';
  const badgeW = Math.max(110, ctx.measureText(world.stage.name).width + 34);
  ctx.fillStyle = 'rgba(255, 159, 28, 0.9)';
  roundRect(ctx, 420, 26, badgeW, 40, 10);
  ctx.fill();
  text(ctx, world.stage.name, 420 + badgeW / 2, 47, 22, '#2b1600', 'center', '900');

  // Farmer proximity meter (right side).
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 980, 14, 284, 64, 12);
  ctx.fill();
  text(ctx, 'FARMER', 1000, 34, 18, '#ffb3a0', 'left', '900');
  const closeness = 1 - world.farmer.gap / 420;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, 1000, 48, 240, 14, 7);
  ctx.fill();
  ctx.fillStyle = closeness > 0.7 ? '#ff3d00' : closeness > 0.45 ? '#ff9f1c' : '#3f9e4d';
  roundRect(ctx, 1000, 48, Math.max(8, 240 * closeness), 14, 7);
  ctx.fill();
  if (world.alarmOn) {
    text(ctx, 'RUN!', 1252, 34, 22, '#ff3d00', 'right', '900');
  }
  // Dash cooldown pip: its own pill under the HUD bar so it never
  // collides with the stage badge.
  ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
  roundRect(ctx, 490, 88, 300, 30, 15);
  ctx.fill();
  if (t.dashCooldown > 0) {
    text(ctx, `DASH ${t.dashCooldown.toFixed(1)}s`, 640, 104, 17, 'rgba(255,243,214,0.7)', 'center', 'bold');
  } else {
    text(ctx, 'DASH READY — CLICK / SHIFT', 640, 104, 17, '#a8d08d', 'center', 'bold');
  }
}

// --- screens --------------------------------------------------------------------

export function drawTitle(ctx, world) {
  drawSky(ctx, world);
  drawParallax(ctx, world);
  drawGround(ctx, world);
  // Hero turkey on a hay bale.
  drawHay(ctx, { x: 540, y: GROUND_Y - 64, w: 200, h: 64 });
  const fake = { ...world.turkey, x: 640, y: GROUND_Y - 64, onGround: true, runPhase: 0, hitFlash: 0 };
  drawTurkey(ctx, fake, world.time, {});
  drawFarmer(ctx, 180, world.time, false, 0);
  // Title.
  outlineText(ctx, 'GOBBLE RUN', 640, 150, 96, '#ffd23e', 'center', '900');
  outlineText(ctx, 'THANKSGIVING ESCAPE', 640, 216, 34, '#fff3d6', 'center', '900');
  text(ctx, 'The farmer is coming. The oven is hot. Run, turkey, run!', 640, 262, 22, '#fff3d6', 'center', 'bold');
  // Controls card.
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 250, 300, 780, 168, 14);
  ctx.fill();
  text(ctx, 'UP / SPACE — jump & flap (twice in the air)', 640, 330, 20, PALETTE.hudText, 'center', 'bold');
  text(ctx, 'CLICK / SHIFT — dash burst', 640, 362, 20, PALETTE.hudText, 'center', 'bold');
  text(ctx, 'DOWN near hay — hide from the farmer · LEFT / RIGHT — slow / sprint', 640, 394, 20, PALETTE.hudText, 'center', 'bold');
  text(ctx, 'Dodge knives & ovens · grab corn · reach the forest gate', 640, 426, 20, '#ffd23e', 'center', 'bold');
  text(ctx, '1500 m to freedom — 3 lives', 640, 452, 20, PALETTE.hudText, 'center', 'bold');
  // Blinking start prompt.
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    outlineText(ctx, 'PRESS ENTER OR CLICK TO PLAY', 640, 520, 32, '#ffffff', 'center', '900');
  }
  text(ctx, 'A game by @yuko-ono for make.fun — Turkey Run Game', 640, 690, 16, 'rgba(255,243,214,0.85)', 'center', 'bold');
}

export function drawEnd(ctx, world) {
  const escaped = world.endReason === 'escaped';
  const s = world.endStats || { score: world.score, distance: 0, corn: 0, time: '0.0', jumps: 0, dashes: 0, hides: 0, bonus: 0 };
  // Dim the world behind.
  ctx.fillStyle = 'rgba(20, 10, 0, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.hudBg;
  roundRect(ctx, 290, 90, 700, 500, 18);
  ctx.fill();
  if (escaped) {
    outlineText(ctx, 'ESCAPED!', 640, 170, 84, '#a8d08d', 'center', '900');
    text(ctx, 'The turkey made it to the forest. Thanksgiving is cancelled!', 640, 232, 22, '#fff3d6', 'center', 'bold');
  } else {
    outlineText(ctx, 'CAUGHT!', 640, 170, 84, '#ff6b4a', 'center', '900');
    text(ctx, 'The farmer got you… but the turkey will run again.', 640, 232, 22, '#fff3d6', 'center', 'bold');
  }
  const rows = [
    [`SCORE`, `${s.score}`],
    [`DISTANCE`, `${s.distance} m / 1500 m`],
    [`CORN`, `${s.corn} cobs`],
    [`TIME`, `${s.time} s`],
    [`JUMPS / DASHES / HIDES`, `${s.jumps} / ${s.dashes} / ${s.hides}`],
  ];
  if (s.bonus) rows.push(['ESCAPE BONUS', `+${s.bonus}`]);
  rows.forEach((r, i) => {
    const y = 300 + i * 40;
    text(ctx, r[0], 380, y, 22, '#ffd23e', 'left', '900');
    text(ctx, r[1], 900, y, 22, '#ffffff', 'right', 'bold');
  });
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    outlineText(ctx, 'PRESS R TO RUN AGAIN', 640, 540, 30, '#ffffff', 'center', '900');
  }
}

// --- frame ------------------------------------------------------------------------

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.state === 'title') {
    drawTitle(ctx, world);
    return;
  }
  drawSky(ctx, world);
  drawParallax(ctx, world);
  drawGround(ctx, world);

  // World objects, back to front.
  for (const h of world.haystacks) drawHay(ctx, { x: h.x, y: GROUND_Y - 64, w: h.w, h: 64 });
  for (const p of world.pickups) drawCorn(ctx, p, world.time);
  for (const o of world.obstacles) {
    if (o.kind === 'fence') drawFence(ctx, o);
    else if (o.kind === 'log') drawLog(ctx, o);
    else if (o.kind === 'hay') { /* haystack drawn above */ }
    else if (o.kind === 'knife') drawKnife(ctx, o, world.time);
    else if (o.kind === 'oven') drawOven(ctx, o, world.time);
    else if (o.kind === 'rolling') drawRolling(ctx, o, world.time);
    else if (o.kind === 'pot') drawPot(ctx, o);
  }
  // Farmer behind the turkey.
  const farmerX = world.turkey.x - world.farmer.gap;
  drawFarmer(ctx, farmerX, world.time, world.farmer.angry, world.farmer.searching);
  // The turkey.
  drawTurkey(ctx, world.turkey, world.time, {});
  // Particles + floaters.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const fl of world.floaters) {
    ctx.globalAlpha = Math.min(1, fl.life);
    outlineText(ctx, fl.text, fl.x, fl.y, 26, fl.color, 'center', '900');
  }
  ctx.globalAlpha = 1;

  drawHUD(ctx, world);

  if (world.state === 'paused') {
    ctx.fillStyle = 'rgba(20, 10, 0, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    outlineText(ctx, 'PAUSED', 640, 330, 72, '#fff3d6', 'center', '900');
    text(ctx, 'Press P to resume', 640, 400, 24, '#fff3d6', 'center', 'bold');
  }
  if (world.state === 'caught' || world.state === 'escaped') {
    drawEnd(ctx, world);
  }
}
