// audio.js — tiny WebAudio synth: no audio files, every sound is made here.

let ctx = null;
let enabled = true;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = ensure();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setSoundEnabled(on) {
  enabled = on;
  if (on) ensure();
}
export function soundEnabled() { return enabled; }

// A found difference: a little lantern chime that climbs with the streak.
export function playFound(streak = 0) {
  const base = 660 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.15);
  tone(base * 2, 0.14, 0.38, 'triangle', 0.1);
}

// A wrong tap: a soft wooden thunk, never a harsh buzzer.
export function playMiss() {
  tone(180, 0, 0.16, 'triangle', 0.16, 110);
  tone(90, 0.02, 0.2, 'sine', 0.12, 64);
}

// Hint: a shimmering arpeggio, like fireflies gathering.
export function playHint() {
  [880, 1174, 1568, 2093].forEach((f, i) => tone(f, i * 0.09, 0.34, 'sine', 0.09));
}

export function playClick() {
  tone(520, 0, 0.07, 'triangle', 0.07);
}

export function playTick() {
  tone(980, 0, 0.05, 'square', 0.035);
}

// Scene cleared: a small fanfare with a sparkle tail.
export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.16));
  [1568, 2093, 2637].forEach((f, i) => tone(f, 0.55 + i * 0.1, 0.5, 'sine', 0.09));
  tone(262, 0, 0.7, 'sine', 0.1);
  tone(392, 0.26, 0.7, 'sine', 0.09);
}

// Time out: two low, kind notes.
export function playLose() {
  tone(392, 0, 0.4, 'triangle', 0.14);
  tone(311, 0.32, 0.65, 'triangle', 0.14);
}
