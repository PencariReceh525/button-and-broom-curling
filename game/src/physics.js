// Stone physics: ice friction, curl, sweeping and stone-on-stone hits.

import { SHEET, PHYSICS } from './config.js';

let nextId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    turn: 1, angle: Math.random() * Math.PI * 2,
    moving: false, removed: false, touched: false, crossedHog: false,
    trail: [],
  };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

export function anyMoving(stones) {
  return stones.some((s) => !s.removed && s.moving);
}

// Advance every stone one fixed step. `sweeping` is true while the
// delivered stone's team has the brooms down. Returns hit events for sound.
export function stepStones(stones, dt, sweeping, deliveredId) {
  const hits = [];
  for (const s of stones) {
    if (s.removed || !s.moving) continue;
    const sp = speedOf(s);
    if (sp <= PHYSICS.stopSpeed) { s.moving = false; s.vx = 0; s.vy = 0; continue; }
    const swept = sweeping && s.id === deliveredId;
    const drag = PHYSICS.friction * (swept ? PHYSICS.sweepFriction : 1);
    // Curl grows as the stone slows: rotation bites late in the slide.
    const curlAmt = PHYSICS.curl * s.turn * (swept ? PHYSICS.sweepCurl : 1)
      * Math.min(1.6, 190 / Math.max(60, sp));
    const ux = s.vx / sp, uy = s.vy / sp;
    s.vx += (-ux * drag - uy * curlAmt) * dt;
    s.vy += (-uy * drag + ux * curlAmt) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.turn * dt * (2.2 - Math.min(1.6, sp / 320));
    if (s.x > SHEET.hogX) s.crossedHog = true;
    // Brush trail: remember where the brooms polished the ice.
    if (swept && sp > 30) {
      s.trail.push({ x: s.x + 26, y: s.y, life: 1 });
      if (s.trail.length > 90) s.trail.shift();
    }
    if (s.x > SHEET.right + 30 || s.y < SHEET.top - 26 || s.y > SHEET.bottom + 26) {
      s.removed = true; s.moving = false;
    }
  }
  // Stone-on-stone: equal masses, exchange the normal component.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.removed || b.removed) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYSICS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) > PHYSICS.stopSpeed;
      b.moving = speedOf(b) > PHYSICS.stopSpeed;
      a.touched = true; b.touched = true;
      if (b.x > SHEET.hogX) b.crossedHog = true;
      hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: rel });
    }
  }
  for (const s of stones) {
    for (const t of s.trail) t.life -= dt * 0.16;
    s.trail = s.trail.filter((t) => t.life > 0);
  }
  return hits;
}

// Simulate a delivery on clean ice for the dotted aim preview.
export function previewPath(x, y, angle, speed, turn) {
  const pts = [];
  let px = x, py = y, vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  const dt = 1 / 30;
  for (let i = 0; i < 260; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp <= PHYSICS.stopSpeed) break;
    const curlAmt = PHYSICS.curl * turn * Math.min(1.6, 190 / Math.max(60, sp));
    const ux = vx / sp, uy = vy / sp;
    vx += (-ux * PHYSICS.friction - uy * curlAmt) * dt;
    vy += (-uy * PHYSICS.friction + ux * curlAmt) * dt;
    px += vx * dt; py += vy * dt;
    if (i % 4 === 0) pts.push({ x: px, y: py });
    if (px > SHEET.right) break;
  }
  pts.push({ x: px, y: py, end: true });
  return pts;
}

// Who scores the end: stones in the house closer than the other team's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.removed
    && Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY) <= SHEET.houseR + SHEET.stoneR);
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const ranked = inHouse
    .map((s) => ({ s, d: Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY) }))
    .sort((a, b) => a.d - b.d);
  const winner = ranked[0].s.team;
  const counting = [];
  for (const r of ranked) {
    if (r.s.team !== winner) break;
    counting.push(r.s);
  }
  return { team: winner, points: counting.length, counting };
}
