// Drawing the rink: pebbled ice, the house, stones, brooms and the HUD.

import { VIEW, SHEET, TEAMS, MATCH, PHYSICS } from './config.js';
import { previewPath } from './physics.js';

// Fixed ice pebble so the sheet texture never shimmers between frames.
const PEBBLE = [];
{
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 900; i++) {
    PEBBLE.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.7, a: 0.05 + rand() * 0.13,
    });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, state, time) {
  drawArena(ctx);
  drawSheet(ctx);
  drawTrails(ctx, state);
  if (state.screen === 'aim' || state.screen === 'charge' || state.screen === 'aiAim') {
    drawAim(ctx, state, time);
  }
  for (const s of state.stones) if (!s.removed) drawStone(ctx, s, state);
  drawSweepers(ctx, state, time);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  drawBottomBar(ctx, state, time);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'how') drawHow(ctx);
  if (state.screen === 'endBanner') drawEndBanner(ctx, state);
  if (state.screen === 'matchEnd') drawMatchEnd(ctx, state, time);
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,18,34,0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, 'PAUSED — press P to resume', VIEW.w / 2, VIEW.h / 2, 34, '#ffffff');
  }
}

function drawArena(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#132a47');
  g.addColorStop(0.5, '#0d1f36');
  g.addColorStop(1, '#0a1829');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Crowd sparkle in the dark stands.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 130; i++) {
    const x = (i * 173) % VIEW.w;
    const y = i % 2 ? 8 + (i * 37) % 26 : VIEW.h - 12 - (i * 29) % 20;
    ctx.fillRect(x, y, 3, 3);
  }
}

function drawSheet(ctx) {
  const { left, right, top, bottom, centreY, teeX, houseR, hogX, hackX } = SHEET;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  const ice = ctx.createLinearGradient(left, top, right, bottom);
  ice.addColorStop(0, '#dceef7');
  ice.addColorStop(0.55, '#cfe7f4');
  ice.addColorStop(1, '#e6f3fa');
  ctx.fillStyle = ice;
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  for (const p of PEBBLE) {
    ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // House: blue 12-foot, white 8-foot, red 4-foot, white button.
  const rings = [
    [houseR, '#2b6cb0'], [houseR * 0.66, '#f7fafc'],
    [houseR * 0.34, '#d64541'], [houseR * 0.12, '#f7fafc'],
  ];
  for (const [r, colour] of rings) {
    ctx.beginPath(); ctx.arc(teeX, centreY, r, 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,50,80,0.35)'; ctx.stroke();
  }

  ctx.globalAlpha = 0.16;
  for (const r of [houseR, houseR * 0.66, houseR * 0.34]) {
    ctx.beginPath(); ctx.arc(hackX + 30, centreY, r * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = '#2b6cb0'; ctx.lineWidth = 10; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(430, centreY - 128);
  text(ctx, 'B U T T O N   &   B R O O M', 0, 0, 30, 'rgba(43,108,176,0.28)');
  ctx.restore();

  // Lines: centre, hog, tee, back.
  ctx.strokeStyle = 'rgba(43,108,176,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(left + 8, centreY); ctx.lineTo(right - 8, centreY); ctx.stroke();
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(hogX, top + 6); ctx.lineTo(hogX, bottom - 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(43,108,176,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(teeX, top + 6); ctx.lineTo(teeX, bottom - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(teeX + houseR, top + 6); ctx.lineTo(teeX + houseR, bottom - 6); ctx.stroke();
  text(ctx, 'HOG LINE', hogX, top + 22, 15, '#b23a36');
  text(ctx, 'THE HOUSE', teeX, top + 22, 15, '#2b6cb0');
  text(ctx, 'BUTTON', teeX, centreY + houseR + 20, 14, '#2b6cb0');

  // Hacks: the rubber footholds the delivery pushes from.
  for (const dy of [-26, 26]) {
    ctx.fillStyle = '#33475e';
    roundRect(ctx, hackX - 34, centreY + dy - 7, 40, 14, 5);
    ctx.fill();
  }
  text(ctx, 'HACK', hackX - 14, centreY + 62, 14, '#4a6a8a');
  ctx.restore();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7fb3d9';
  roundRect(ctx, left, top, right - left, bottom - top, 18);
  ctx.stroke();
}

// Polished streaks the brooms leave ahead of a swept stone.
function drawTrails(ctx, state) {
  for (const s of state.stones) {
    if (!s.trail.length) continue;
    ctx.save();
    ctx.lineCap = 'round';
    for (const t of s.trail) {
      ctx.globalAlpha = Math.max(0, t.life) * 0.2;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 19;
      ctx.beginPath();
      ctx.moveTo(t.x - 16, t.y);
      ctx.lineTo(t.x + 20, t.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStone(ctx, s, state) {
  const team = TEAMS[s.team];
  const r = SHEET.stoneR;
  ctx.save();
  ctx.fillStyle = 'rgba(20,45,70,0.28)';
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + r * 0.72, r * 0.95, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  const granite = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, r);
  granite.addColorStop(0, '#8d99a6');
  granite.addColorStop(0.7, '#5d6b78');
  granite.addColorStop(1, '#3d4854');
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fillStyle = granite; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#2c3641'; ctx.stroke();
  // Running band and the coloured handle on top.
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.78, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = team.main; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = team.dark; ctx.stroke();
  // Handle bar, turned by the stone's rotation so curl reads on screen.
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.fillStyle = team.light;
  roundRect(ctx, -r * 0.42, -3.4, r * 0.84, 6.8, 3.4);
  ctx.fill();
  ctx.restore();
  if (state.counting && state.counting.includes(s)) {
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 3.5; ctx.stroke();
  }
}

// Two sweepers skating beside the sliding stone, brooms scrubbing.
function drawSweepers(ctx, state, time) {
  if (state.screen !== 'slide' && !state.shotSweep) return;
  const stone = state.stones.find((s) => s.id === state.deliveredId && !s.removed);
  if (!stone || (!stone.moving && !state.shotSweep)) return;
  const team = TEAMS[stone.team];
  const scrub = state.sweeping || state.shotSweep ? Math.sin(time * 26) * 9 : 0;
  for (const side of [-1, 1]) {
    const px = stone.x + 34;
    const py = stone.y + side * 44;
    ctx.save();
    ctx.translate(px, py);
    // Broom: shaft from hands to the ice in front of the stone.
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, side * -6);
    ctx.lineTo(24 + scrub, side * -30);
    ctx.stroke();
    ctx.fillStyle = team.broom;
    ctx.save();
    ctx.translate(26 + scrub, side * -31);
    ctx.rotate(side * 0.5);
    roundRect(ctx, -13, -4.5, 26, 9, 4);
    ctx.fill();
    ctx.restore();
    // Player: jacket, head, cap in team colours.
    ctx.fillStyle = 'rgba(20,45,70,0.25)';
    ctx.beginPath(); ctx.ellipse(2, 14, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.main;
    roundRect(ctx, -11, -12, 22, 27, 9);
    ctx.fill();
    ctx.fillStyle = '#f2c9a4';
    ctx.beginPath(); ctx.arc(0, -19, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.dark;
    ctx.beginPath(); ctx.arc(0, -21, 8.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(2, -23, 10, 3.5);
    ctx.restore();
  }
  if (state.sweeping || state.shotSweep) {
    text(ctx, 'SWEEP! SWEEP!', stone.x + 40, stone.y - 74, 21, '#b23a36');
  }
}

function drawAim(ctx, state, time) {
  const team = TEAMS[state.turnTeam];
  const sx = SHEET.hackX, sy = SHEET.centreY;
  const speed = PHYSICS.minSpeed + state.power * (PHYSICS.maxSpeed - PHYSICS.minSpeed);
  const pts = previewPath(sx, sy, state.aimAngle, speed, state.turnDir);
  ctx.save();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.end) continue;
    ctx.globalAlpha = 0.25 + 0.55 * (i / pts.length);
    ctx.fillStyle = team.main;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const end = pts[pts.length - 1];
  if (end) {
    ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR, 0, Math.PI * 2);
    ctx.strokeStyle = team.main; ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  // The skip's broom marks the line to throw at.
  const bx = sx + Math.cos(state.aimAngle) * 300;
  const by = sy + Math.sin(state.aimAngle) * 300;
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, by + 26); ctx.lineTo(bx, by - 6); ctx.stroke();
  ctx.fillStyle = team.broom;
  roundRect(ctx, bx - 15, by - 14, 30, 10, 5); ctx.fill();
  // Stone waiting in the hack, handle wiggling with anticipation.
  drawStone(ctx, {
    x: sx, y: sy, team: state.turnTeam, angle: Math.sin(time * 2.4) * 0.35, id: -1, trail: [],
  }, state);
  // Curl direction arrow.
  const dir = state.turnDir > 0 ? 'curls DOWN' : 'curls UP';
  text(ctx, `⟳ ${dir}  (A/D to flip)`, sx + 6, sy - 58, 17, '#23486b');
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function hammerIcon(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-2.5, -2, 5, 20);
  ctx.fillStyle = colour;
  roundRect(ctx, -11, -12, 22, 11, 3);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Scoreboard strip across the top.
  ctx.fillStyle = 'rgba(10,24,42,0.92)';
  roundRect(ctx, 40, 34, VIEW.w - 80, 66, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,179,217,0.5)'; ctx.lineWidth = 2; ctx.stroke();

  for (const team of TEAMS) {
    const leftSide = team.id === 0;
    const x = leftSide ? 76 : VIEW.w - 76;
    const align = leftSide ? 'left' : 'right';
    text(ctx, team.name.toUpperCase(), x, 54, 25, team.light, align);
    text(ctx, team.skip, x, 80, 14, '#9fc3de', align, 600);
    const scoreX = leftSide ? 300 : VIEW.w - 300;
    text(ctx, String(state.scores[team.id]), scoreX, 68, 46, '#ffffff');
    if (state.hammer === team.id) {
      hammerIcon(ctx, scoreX + (leftSide ? 44 : -44), 62, '#f6c453');
      text(ctx, 'HAMMER', scoreX + (leftSide ? 44 : -44), 88, 11, '#f6c453');
    }
    // Stones still to throw this end.
    const left = MATCH.stonesPerEnd - state.thrown[team.id];
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      const px = (leftSide ? 398 : VIEW.w - 398) + (leftSide ? i * 24 : -i * 24);
      ctx.beginPath(); ctx.arc(px, 68, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? team.main : 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  text(ctx, `END ${Math.min(state.end, MATCH.ends)} / ${MATCH.ends}`, VIEW.w / 2, 56, 26, '#ffffff');
  const turnName = state.screen === 'matchEnd' ? 'MATCH OVER'
    : `${TEAMS[state.turnTeam].name} to throw`;
  text(ctx, turnName, VIEW.w / 2, 84, 16, TEAMS[state.turnTeam].light, 'center', 700);
}

function drawBottomBar(ctx, state, time) {
  const y = 626;
  ctx.fillStyle = 'rgba(10,24,42,0.92)';
  roundRect(ctx, 40, y, VIEW.w - 80, 72, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,179,217,0.5)'; ctx.lineWidth = 2; ctx.stroke();

  if (state.message) {
    text(ctx, state.message, VIEW.w / 2, y + 24, 23, '#ffffff');
  }
  if (state.screen === 'aim' || state.screen === 'charge') {
    // Power meter with weight zones: guard, draw, takeout.
    const bx = 340, bw = 600, by = y + 44;
    const zones = [[0, 0.24, '#7fb3d9', 'GUARD'], [0.24, 0.42, '#58b368', 'DRAW'], [0.42, 1, '#d64541', 'TAKEOUT']];
    for (const [a, b, colour, label] of zones) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(bx + a * bw, by, (b - a) * bw, 16);
      ctx.globalAlpha = 1;
      text(ctx, label, bx + ((a + b) / 2) * bw, by + 8, 12, '#dff1fc', 'center', 700);
    }
    ctx.fillStyle = state.screen === 'charge' ? '#f6c453' : 'rgba(246,196,83,0.55)';
    ctx.fillRect(bx, by, state.power * bw, 16);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 16);
    text(ctx, 'POWER', bx - 14, by + 8, 15, '#9fc3de', 'right');
    text(ctx, state.screen === 'charge' ? 'RELEASE TO DELIVER!' : 'HOLD, release to throw',
      bx + bw + 16, by + 8, 15, '#f6c453', 'left');
  } else if (state.screen === 'slide') {
    const heat = state.sweepHeat;
    text(ctx, state.turnTeam === 0 ? 'HOLD mouse / SPACE to SWEEP — brooms make it run straighter and farther!'
      : 'Wren\'s stone is sliding…', VIEW.w / 2, y + 50, 17, '#f6c453');
    if (state.turnTeam === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(490, y + 60, 300, 7);
      ctx.fillStyle = '#f2a03d';
      ctx.fillRect(490, y + 60, 300 * heat, 7);
    }
  } else if (state.subMessage) {
    text(ctx, state.subMessage, VIEW.w / 2, y + 50, 16, '#9fc3de', 'center', 600);
  }
  void time;
}

function panel(ctx, w, h) {
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2 - 16;
  ctx.fillStyle = 'rgba(7,18,33,0.88)';
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#7fb3d9'; ctx.lineWidth = 3; ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state, time) {
  const { y } = panel(ctx, 780, 430);
  text(ctx, 'BUTTON & BROOM', VIEW.w / 2, y + 72, 64, '#ffffff');
  text(ctx, 'HOUSE PARTY CURLING', VIEW.w / 2, y + 122, 26, '#f6c453');
  text(ctx, 'Four ends against Skip Wren and the Frost rink.', VIEW.w / 2, y + 168, 20, '#cfe7f4', 'center', 600);
  text(ctx, 'Draw to the button, guard the house, smash takeouts —', VIEW.w / 2, y + 198, 20, '#cfe7f4', 'center', 600);
  text(ctx, 'then sweep your stone home. Closest stone scores!', VIEW.w / 2, y + 228, 20, '#cfe7f4', 'center', 600);
  const pulse = 1 + Math.sin(time * 3.2) * 0.04;
  ctx.save();
  ctx.translate(VIEW.w / 2, y + 300);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = TEAMS[0].main;
  roundRect(ctx, -190, -30, 380, 60, 30);
  ctx.fill();
  text(ctx, '▶  CLICK TO PLAY', 0, 2, 27, '#ffffff');
  ctx.restore();
  text(ctx, 'H  how to play      M  sound on/off      P  pause', VIEW.w / 2, y + 372, 16, '#9fc3de', 'center', 600);
  void state;
}

function drawHow(ctx) {
  const { y } = panel(ctx, 860, 470);
  text(ctx, 'HOW TO CURL', VIEW.w / 2, y + 48, 38, '#ffffff');
  const lines = [
    ['AIM', 'Move the mouse (or ↑ ↓) — the dotted line is your stone\'s path.'],
    ['CURL', 'A / D flips the rotation: the stone bends late as it slows.'],
    ['DELIVER', 'Hold mouse or SPACE to charge the power meter, release to throw.'],
    ['SWEEP', 'While your stone slides, hold mouse / SPACE: brooms polish'],
    ['', 'the ice so it runs farther and straighter. Watch the heat!'],
    ['SCORE', 'After 8 stones, only the team closest to the button scores —'],
    ['', 'one point per stone inside the other team\'s best.'],
    ['HAMMER', 'Last stone of the end. Lose an end, gain the hammer.'],
    ['HOG LINE', 'A stone that stops short of the red line (untouched) is removed.'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, VIEW.w / 2 - 380, y + 104 + i * 36, 18, '#f6c453', 'left');
    text(ctx, body, VIEW.w / 2 - 238, y + 104 + i * 36, 18, '#e6f3fa', 'left', 600);
  });
  text(ctx, 'Click or press H to go back', VIEW.w / 2, y + 438, 16, '#9fc3de', 'center', 600);
}

function scoreTable(ctx, state, cy) {
  const cellW = 64, x0 = VIEW.w / 2 - (MATCH.ends + 2) * cellW / 2;
  const heads = ['TEAM', ...Array.from({ length: MATCH.ends }, (_, i) => `E${i + 1}`), 'TOTAL'];
  heads.forEach((h, i) => text(ctx, h, x0 + i * cellW + cellW / 2, cy, 15, '#9fc3de'));
  TEAMS.forEach((team, t) => {
    const ry = cy + 34 + t * 34;
    text(ctx, team.name.toUpperCase(), x0 + cellW / 2, ry, 18, team.light);
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      text(ctx, v === null ? '·' : String(v), x0 + (e + 1) * cellW + cellW / 2, ry, 19, '#ffffff');
    }
    text(ctx, String(state.scores[t]), x0 + (MATCH.ends + 1) * cellW + cellW / 2, ry, 22, '#f6c453');
  });
}

function drawEndBanner(ctx, state) {
  const { y } = panel(ctx, 700, 360);
  text(ctx, state.bannerTitle, VIEW.w / 2, y + 58, 40, '#ffffff');
  text(ctx, state.bannerSub, VIEW.w / 2, y + 104, 20, '#cfe7f4', 'center', 600);
  scoreTable(ctx, state, y + 158);
  text(ctx, state.end >= MATCH.ends ? 'Click for the final result' : `Click to start End ${state.end + 1}`,
    VIEW.w / 2, y + 316, 18, '#f6c453');
}

function drawMatchEnd(ctx, state, time) {
  const { y } = panel(ctx, 760, 440);
  const winner = state.scores[0] === state.scores[1] ? -1 : (state.scores[0] > state.scores[1] ? 0 : 1);
  // Trophy cup.
  ctx.save();
  ctx.translate(VIEW.w / 2, y + 92 + Math.sin(time * 2.2) * 5);
  ctx.fillStyle = '#f6c453';
  ctx.beginPath();
  ctx.moveTo(-42, -46); ctx.lineTo(42, -46); ctx.lineTo(34, 6);
  ctx.quadraticCurveTo(0, 34, -34, 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(-52, -26, 17, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(52, -26, 17, Math.PI * 1.4, Math.PI * 0.5); ctx.stroke();
  ctx.fillRect(-7, 26, 14, 22);
  ctx.fillRect(-30, 48, 60, 10);
  ctx.restore();
  const title = winner === -1 ? 'A DRAW ON THE ICE!'
    : winner === 0 ? 'EMBER WINS THE HOUSE!' : 'FROST TAKES THE HOUSE';
  text(ctx, title, VIEW.w / 2, y + 196, 42, '#ffffff');
  text(ctx, `${state.scores[0]} — ${state.scores[1]} after ${MATCH.ends} ends`, VIEW.w / 2, y + 238, 22, '#cfe7f4', 'center', 600);
  scoreTable(ctx, state, y + 282);
  text(ctx, 'Click to play a rematch', VIEW.w / 2, y + 404, 19, '#f6c453');
}
