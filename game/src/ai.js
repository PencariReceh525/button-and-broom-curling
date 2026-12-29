// Skip Wren, the Frost AI: reads the house and calls draw, guard or takeout.

import { SHEET, PHYSICS, drawSpeed, clamp } from './config.js';
import { scoreEnd } from './physics.js';

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

// Decide Wren's shot. `skill` 0..1 tightens her line and weight errors.
// Returns { angle, speed, turn, call } from the hack.
export function chooseShot(stones, end, stonesLeft, skill) {
  const live = stones.filter((s) => !s.removed);
  const mine = live.filter((s) => s.team === 1);
  const theirs = live.filter((s) => s.team === 0);
  const standing = scoreEnd(stones);
  const tee = { x: SHEET.teeX, y: SHEET.centreY };
  const distToTee = (s) => Math.hypot(s.x - tee.x, s.y - tee.y);
  const bestTheirs = theirs.slice().sort((a, b) => distToTee(a) - distToTee(b))[0];
  const bestMine = mine.slice().sort((a, b) => distToTee(a) - distToTee(b))[0];
  const lastStone = stonesLeft === 1;

  let target, weight, call;
  if (bestTheirs && distToTee(bestTheirs) < SHEET.houseR
      && (!bestMine || distToTee(bestTheirs) < distToTee(bestMine))
      && (lastStone || Math.random() < 0.72)) {
    // Takeout: hit their shot stone with extra weight and roll away.
    target = { x: bestTheirs.x, y: bestTheirs.y };
    weight = drawSpeed(target.x - SHEET.hackX) * 1.34;
    call = 'Takeout! Wren calls the hit';
  } else if (standing.team === 1 && standing.points >= 1 && !lastStone && Math.random() < 0.55) {
    // Guard the house she is winning.
    target = { x: SHEET.hogX + 118, y: SHEET.centreY + (bestMine.y - SHEET.centreY) * 0.4 };
    weight = drawSpeed(target.x - SHEET.hackX);
    call = 'Guard up — Wren protects the house';
  } else if (bestMine && distToTee(bestMine) < 60 && Math.random() < 0.5) {
    // Freeze onto her own stone near the button.
    target = { x: bestMine.x - 40, y: bestMine.y };
    weight = drawSpeed(target.x - SHEET.hackX);
    call = 'Freeze! Wren nestles in';
  } else {
    // Draw to the button, shaded to the open side of the house.
    const shade = theirs.length ? (bestTheirs.y > SHEET.centreY ? -46 : 46) : 0;
    target = { x: tee.x + (Math.random() * 30 - 15), y: tee.y + shade * Math.random() };
    weight = drawSpeed(target.x - SHEET.hackX);
    call = lastStone ? 'Hammer draw to the button' : 'Draw to the button';
  }

  // Aim a touch wide so the curl brings the stone back onto the target.
  const turn = target.y >= SHEET.centreY ? 1 : -1;
  const aimY = target.y - turn * 34;
  let angle = Math.atan2(aimY - SHEET.centreY, target.x - SHEET.hackX);
  const wobble = 1 - skill * 0.55;
  angle += gauss() * 0.011 * wobble;
  const speed = clamp(weight * (1 + gauss() * 0.045 * wobble), PHYSICS.minSpeed, PHYSICS.maxSpeed);
  return { angle, speed, turn, call, end };
}
