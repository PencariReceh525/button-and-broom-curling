// Staged scenes for the entry screenshots (?shot=cover|title|aim|score).
// Each is a real game state drawn by the game's own renderer.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  s.crossedHog = true;
  return s;
}

export function stageShot(state, name) {
  const { teeX, centreY } = SHEET;
  if (name === 'title') {
    state.screen = 'title';
    state.stones = [
      placed(0, teeX - 18, centreY - 30, 0.4),
      placed(1, teeX + 44, centreY + 38, 2.1),
      placed(0, teeX + 96, centreY - 74, 1.2),
      placed(1, teeX - 120, centreY + 66, 2.8),
      placed(0, teeX - 210, centreY - 12, 0.9),
    ];
    state.message = '';
    return;
  }
  if (name === 'aim') {
    state.screen = 'aim';
    state.end = 1;
    state.scores = [0, 0];
    state.hammer = 0;
    state.turnTeam = 0;
    state.thrown = [1, 2];
    state.aimAngle = -0.045;
    state.power = 0.33;
    state.turnDir = 1;
    state.stones = [
      placed(1, teeX + 26, centreY + 20, 2.0),
      placed(1, teeX - 88, centreY - 58, 1.1),
      placed(0, teeX - 196, centreY + 8, 0.5),
    ];
    state.message = 'End 1 — draw around the guard to the button!';
    return;
  }
  if (name === 'score') {
    state.screen = 'endBanner';
    state.end = 2;
    state.scores = [3, 1];
    state.endScores = [[2, 0], [1, 1], null, null];
    state.hammer = 1;
    state.turnTeam = 1;
    state.thrown = [4, 4];
    state.bannerTitle = 'EMBER SCORES 1!';
    state.bannerSub = 'Shot rock on the button — Frost takes the hammer.';
    const a = placed(0, teeX - 8, centreY - 14, 0.4);
    const b = placed(1, teeX + 52, centreY + 34, 2.2);
    const c = placed(0, teeX + 104, centreY - 66, 1.4);
    state.stones = [a, b, c, placed(1, teeX - 150, centreY + 52, 2.9)];
    state.counting = [a];
    state.message = '';
    return;
  }
  // cover: mid-delivery, brooms down, both teams in the house.
  state.screen = 'slide';
  state.shotSweep = true;
  state.sweeping = true;
  state.end = 3;
  state.scores = [3, 2];
  state.endScores = [[2, 0], [0, 2], null, null];
  state.hammer = 0;
  state.turnTeam = 0;
  state.thrown = [3, 3];
  const sliding = placed(0, 806, centreY - 44, 0.8);
  sliding.moving = true;
  sliding.vx = 190; sliding.vy = 14;
  for (let i = 0; i < 26; i++) {
    sliding.trail.push({ x: 806 - i * 11, y: centreY - 44 - i * 1.0, life: 1 - i / 30 });
  }
  state.deliveredId = sliding.id;
  state.stones = [
    sliding,
    placed(1, teeX + 16, centreY + 24, 2.0),
    placed(1, teeX - 64, centreY - 72, 1.2),
    placed(0, teeX + 78, centreY - 52, 0.3),
    placed(0, teeX - 118, centreY + 84, 1.8),
    placed(1, teeX - 252, centreY + 74, 2.7),
  ];
  state.message = 'SWEEP! Ember draws for shot rock in End 3';
  state.sweepHeat = 0.45;
}
