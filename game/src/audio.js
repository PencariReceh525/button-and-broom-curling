// Synthesized rink sounds: slide rumble, stone clack, broom swish, cheers.

let ctx = null;
let muted = false;
let rumble = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; if (m) stopRumble(); }
export function isMuted() { return muted; }
export function unlockAudio() { ensure(); }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export function playRelease() { noise(0.25, 500, 0.08); tone(180, 0.2, 'sine', 0.05, 90); }
export function playClack(force) {
  const v = Math.min(1, force / 260);
  tone(1900 + Math.random() * 500, 0.09, 'triangle', 0.05 + v * 0.16);
  noise(0.06, 3200, 0.04 + v * 0.1);
}
export function playSweep() { noise(0.16, 1400 + Math.random() * 500, 0.05); }
export function playScore(points) {
  [523, 659, 784].slice(0, 1 + Math.min(2, points)).forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.11));
}
export function playBlank() { tone(330, 0.3, 'sine', 0.08, 262); }
export function playWin() {
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.14));
  noise(0.7, 900, 0.05, 0.2);
}
export function playClick() { tone(700, 0.07, 'triangle', 0.07); }

// Low granite-on-ice rumble while a stone slides; level follows its speed.
export function setRumble(level) {
  if (muted || !ensure()) return;
  if (level <= 0.01) { stopRumble(); return; }
  if (!rumble) {
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.92 + (Math.random() * 2 - 1) * 0.08; data[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
    rumble = { src, g };
  }
  rumble.g.gain.setTargetAtTime(Math.min(0.14, level * 0.14), ctx.currentTime, 0.08);
}

export function stopRumble() {
  if (!rumble) return;
  const r = rumble; rumble = null;
  if (ctx) {
    r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => { try { r.src.stop(); } catch { /* already stopped */ } }, 220);
  }
}
