// Button & Broom — sheet geometry, teams and tuning in one place.

export const VIEW = { w: 1280, h: 720 };

// The sheet runs left to right: hack on the left, house on the right.
export const SHEET = {
  left: 56, right: 1224, top: 118, bottom: 612,
  hackX: 168, hogX: 712, teeX: 1036, centreY: 365,
  houseR: 152, stoneR: 17,
};

export const TEAMS = [
  { id: 0, name: 'Ember', skip: 'You, the skip', main: '#e4572e', dark: '#9c3517', light: '#ffb59d', broom: '#f2a03d' },
  { id: 1, name: 'Frost', skip: 'Skip Wren (AI)', main: '#1b9aaa', dark: '#0f5f68', light: '#a7e8ee', broom: '#7fd1e8' },
];

export const MATCH = {
  ends: 4,            // ends in a match
  stonesPerEnd: 4,    // stones per team per end
};

export const PHYSICS = {
  friction: 66,        // px/s^2 of ice drag on a sliding stone
  sweepFriction: 0.52, // friction multiplier while the brooms are down
  curl: 15,            // lateral px/s^2 from the stone's rotation
  sweepCurl: 0.55,     // sweeping straightens the line too
  restitution: 0.93,   // stone-on-stone bounce
  stopSpeed: 4,        // below this a stone is at rest
  minSpeed: 220,       // softest delivery
  maxSpeed: 610,       // full takeout weight
};

// Speed that stops a stone exactly `dist` px away on clean ice.
export function drawSpeed(dist) {
  return Math.sqrt(2 * PHYSICS.friction * Math.max(0, dist));
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
