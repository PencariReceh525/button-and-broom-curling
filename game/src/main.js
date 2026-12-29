// Button & Broom — match flow: aim, deliver, sweep, score, next end.

import { VIEW, SHEET, TEAMS, MATCH, PHYSICS, clamp } from './config.js';
import { makeStone, stepStones, anyMoving, scoreEnd, speedOf } from './physics.js';
import { chooseShot } from './ai.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import * as sound from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const state = {
  screen: 'title',
  stones: [], particles: [], counting: null,
  end: 1, scores: [0, 0], endScores: [null, null, null, null],
  hammer: 0, turnTeam: 1, thrown: [0, 0],
  aimAngle: 0, power: 0.31, turnDir: 1,
  message: '', subMessage: '', bannerTitle: '', bannerSub: '',
  deliveredId: -1, sweeping: false, sweepHeat: 0, overheated: false,
  paused: false, shotSweep: false,
};
window.__game = state; // handy for play-testing in the console

let chargeT = 0;
let aiTimer = 0;
let aiShot = null;
let holding = false;
let sweepSoundT = 0;
let lastTime = performance.now();

function say(msg) {
  state.message = msg;
  statusEl.textContent = msg;
}

function burst(x, y, colour, n = 14, spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * spread;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      r: 2 + Math.random() * 3.5, life: 0.7 + Math.random() * 0.5, colour,
    });
  }
}

function startMatch() {
  state.scores = [0, 0];
  state.endScores = [null, null, null, null];
  state.end = 1;
  state.hammer = Math.random() < 0.5 ? 0 : 1;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.counting = null;
  state.thrown = [0, 0];
  state.sweepHeat = 0;
  state.overheated = false;
  nextTurn();
  say(`End ${state.end} — ${TEAMS[state.hammer].name} has the hammer. ${TEAMS[state.turnTeam].name} throws first.`);
}

function nextTurn() {
  const thrownTotal = state.thrown[0] + state.thrown[1];
  if (thrownTotal >= MATCH.stonesPerEnd * 2) { finishEnd(); return; }
  const first = 1 - state.hammer;
  state.turnTeam = thrownTotal % 2 === 0 ? first : 1 - first;
  state.power = 0.31;
  state.aimAngle = 0;
  if (state.turnTeam === 1) {
    const skill = 0.45 + state.end * 0.11;
    aiShot = chooseShot(state.stones, state.end, MATCH.stonesPerEnd - state.thrown[1], skill);
    state.aimAngle = aiShot.angle;
    state.turnDir = aiShot.turn;
    state.power = (aiShot.speed - PHYSICS.minSpeed) / (PHYSICS.maxSpeed - PHYSICS.minSpeed);
    state.screen = 'aiAim';
    aiTimer = 1.25;
    say(aiShot.call + '…');
  } else {
    state.screen = 'aim';
    const left = MATCH.stonesPerEnd - state.thrown[0];
    say(left === 1 && state.hammer === 0
      ? 'Hammer stone, skip — make it count!'
      : 'Your stone: aim with the mouse, hold to charge, release to deliver.');
  }
}

function deliver(team, angle, speed, turn) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.turn = turn;
  stone.moving = true;
  state.stones.push(stone);
  state.deliveredId = stone.id;
  state.thrown[team]++;
  state.screen = 'slide';
  state.sweeping = false;
  sound.playRelease();
  say(team === 0 ? 'Away she goes — sweep her home!' : 'Wren delivers…');
}

function resolveSlide() {
  sound.stopRumble();
  const stone = state.stones.find((s) => s.id === state.deliveredId);
  if (stone && !stone.removed && !stone.crossedHog && !stone.touched) {
    stone.removed = true;
    say('Short of the hog line — stone removed!');
    sound.playBlank();
    setTimeout(() => { if (!shotName) nextTurn(); }, 900);
    state.screen = 'wait';
    return;
  }
  const standing = scoreEnd(state.stones);
  if (standing.team >= 0) {
    say(`${TEAMS[standing.team].name} lies ${standing.points} — ${standing.points > 1 ? 'stones' : 'stone'} counting.`);
  }
  nextTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.counting = result.counting;
  const row = [0, 0];
  if (result.team >= 0) {
    row[result.team] = result.points;
    state.scores[result.team] += result.points;
    state.bannerTitle = `${TEAMS[result.team].name.toUpperCase()} SCORES ${result.points}!`;
    state.bannerSub = result.team === 0
      ? 'Shot rock is yours. Frost takes the hammer.'
      : 'Wren steals the end. Ember takes the hammer.';
    state.hammer = 1 - result.team;
    sound.playScore(result.points);
    for (const s of result.counting) burst(s.x, s.y, '#f6c453', 18, 110);
  } else {
    state.bannerTitle = 'BLANK END';
    state.bannerSub = `Nobody home — ${TEAMS[state.hammer].name} keeps the hammer.`;
    sound.playBlank();
  }
  state.endScores[state.end - 1] = row;
  state.screen = 'endBanner';
  say(state.bannerTitle);
}

function finishMatch() {
  state.screen = 'matchEnd';
  if (state.scores[0] > state.scores[1]) {
    sound.playWin();
    for (let i = 0; i < 5; i++) {
      burst(300 + i * 170, 240 + (i % 2) * 120, TEAMS[0].light, 26, 180);
    }
  }
  say(`Match over: Ember ${state.scores[0]}, Frost ${state.scores[1]}.`);
}

// ---- input ---------------------------------------------------------------

function toGame(evt) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.w, rect.height / VIEW.h);
  const ox = (rect.width - VIEW.w * scale) / 2;
  const oy = (rect.height - VIEW.h * scale) / 2;
  return {
    x: (evt.clientX - rect.left - ox) / scale,
    y: (evt.clientY - rect.top - oy) / scale,
  };
}

function aimAt(p) {
  if (state.screen !== 'aim' && state.screen !== 'charge') return;
  const dx = Math.max(120, p.x - SHEET.hackX);
  state.aimAngle = clamp(Math.atan2(p.y - SHEET.centreY, dx), -0.17, 0.17);
}

function press() {
  sound.unlockAudio();
  if (state.paused) return;
  holding = true;
  if (state.screen === 'title') { sound.playClick(); startMatch(); }
  else if (state.screen === 'how') { state.screen = 'title'; }
  else if (state.screen === 'endBanner') {
    sound.playClick();
    if (state.end >= MATCH.ends) finishMatch();
    else { state.end++; startEnd(); }
  } else if (state.screen === 'matchEnd') { sound.playClick(); startMatch(); }
  else if (state.screen === 'aim') { state.screen = 'charge'; chargeT = 0; }
}

function release() {
  holding = false;
  if (state.screen === 'charge') {
    const speed = PHYSICS.minSpeed + state.power * (PHYSICS.maxSpeed - PHYSICS.minSpeed);
    deliver(0, state.aimAngle, speed, state.turnDir);
  }
}

canvas.addEventListener('pointermove', (e) => aimAt(toGame(e)));
canvas.addEventListener('pointerdown', (e) => { aimAt(toGame(e)); press(); });
window.addEventListener('pointerup', release);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); press(); }
  else if (k === 'a' || k === 'arrowleft') state.turnDir = -1;
  else if (k === 'd' || k === 'arrowright') state.turnDir = 1;
  else if (k === 'arrowup') state.aimAngle = clamp(state.aimAngle - 0.006, -0.17, 0.17);
  else if (k === 'arrowdown') state.aimAngle = clamp(state.aimAngle + 0.006, -0.17, 0.17);
  else if (k === 'm') sound.setMuted(!sound.isMuted());
  else if (k === 'p') state.paused = !state.paused;
  else if (k === 'h') {
    if (state.screen === 'title') state.screen = 'how';
    else if (state.screen === 'how') state.screen = 'title';
  } else if (k === 'enter' && state.screen !== 'aim') press();
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') release();
});

// ---- main loop -------------------------------------------------------------

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function update(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (shotName || state.paused) return;

  if (state.screen === 'charge') {
    chargeT += dt;
    const cycle = (chargeT * 0.85) % 2;
    state.power = cycle < 1 ? cycle : 2 - cycle;
  } else if (state.screen === 'aiAim') {
    aiTimer -= dt;
    if (aiTimer <= 0 && aiShot) deliver(1, aiShot.angle, aiShot.speed, aiShot.turn);
  } else if (state.screen === 'slide') {
    const stone = state.stones.find((s) => s.id === state.deliveredId);
    // Sweeping: the player holds; Wren sweeps her own when it looks short.
    if (state.turnTeam === 0) {
      state.sweeping = holding && !state.overheated && stone && stone.moving;
    } else {
      state.sweeping = !!(stone && stone.moving && speedOf(stone) < 200
        && stone.x < SHEET.teeX - 40 && Math.random() < 0.85);
    }
    if (state.sweeping) {
      state.sweepHeat = Math.min(1.15, state.sweepHeat + dt * 0.42);
      if (state.sweepHeat >= 1) state.overheated = true;
      sweepSoundT -= dt;
      if (sweepSoundT <= 0) { sound.playSweep(); sweepSoundT = 0.17; }
    } else {
      state.sweepHeat = Math.max(0, state.sweepHeat - dt * 0.3);
      if (state.overheated && state.sweepHeat < 0.35) state.overheated = false;
    }
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const hits = stepStones(state.stones, dt / steps, state.sweeping, state.deliveredId);
      for (const h of hits) {
        sound.playClack(h.force);
        burst(h.x, h.y, '#ffffff', Math.min(16, 4 + h.force / 18), 90);
      }
    }
    const fastest = Math.max(0, ...state.stones.filter((s) => !s.removed).map(speedOf));
    sound.setRumble(fastest / PHYSICS.maxSpeed);
    if (!anyMoving(state.stones)) {
      state.sweeping = false;
      resolveSlide();
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1b2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  drawScene(ctx, state, now / 1000);
  if (shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotName) stageShot(state, shotName);
else say('Button & Broom — click to play.');
requestAnimationFrame(frame);
