// main.js — wires the rules (game.js) and the painters (paint.js) to the
// page: two canvases, a lantern clock, markers, particles and keyboard play.

import { SCENES, DIFFICULTIES } from './scenes.js';
import { PAINTERS, W, H } from './paint.js';
import { Round, bestStars, recordResult, formatClock } from './game.js';
import { playFound, playMiss, playHint, playClick, playTick, playWin, playLose, setSoundEnabled, soundEnabled } from './audio.js';
import { applyShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const els = {
  left: $('canvas-left'), right: $('canvas-right'),
  fxLeft: $('fx-left'), fxRight: $('fx-right'),
  found: $('hud-found'), time: $('hud-time'), score: $('hud-score'),
  streak: $('hud-streak'), fire: $('streak-fire'),
  chipTimer: $('chip-timer'), timebar: $('timebar'),
  sceneName: $('scene-name-left'), message: $('message'), status: $('status'),
  hint: $('btn-hint'), hintCount: $('hint-count'),
  pause: $('btn-pause'), restart: $('btn-restart'), sound: $('btn-sound'),
  dots: $('found-dots'), levels: $('levels'),
  overlay: $('overlay'), ovTitle: $('ov-title'), ovStars: $('ov-stars'),
  ovText: $('ov-text'), ovScore: $('ov-score'), ovTime: $('ov-time'),
  ovMisses: $('ov-misses'), ovReplay: $('ov-replay'), ovNext: $('ov-next'),
};

let sceneIndex = 0;
let difficultyKey = 'normal';
let round = null;
let markers = [];      // {x, y, born} found rings, drawn on both panels
let missesFx = [];     // {x, y, side, born} red X taps
let particles = [];    // {x, y, vx, vy, born, life, color, side}
let hintFx = null;     // {x, y, born}
let cursor = null;     // keyboard lantern cursor {x, y, side}
let lastTickSecond = -1;
let shotMode = false;

function paintPanels() {
  const painter = PAINTERS[round.scene.id];
  for (const [canvas, changed] of [[els.left, new Set()], [els.right, round.changedIds]]) {
    const c = canvas.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, W, H);
    painter(c, changed);
  }
}

function buildLevelCards() {
  els.levels.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const btn = document.createElement('button');
    btn.className = 'level-card' + (i === sceneIndex ? ' on' : '');
    const stars = bestStars(scene.id, difficultyKey);
    btn.innerHTML =
      `<span class="swatch" style="background:${scene.swatch}"></span>` +
      `<div class="no">Scene ${i + 1}</div><div class="nm">${scene.name}</div>` +
      `<div class="meta">${scene.blurb}</div>` +
      `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>`;
    btn.addEventListener('click', () => { playClick(); startRound(i, difficultyKey); });
    els.levels.appendChild(btn);
  });
}

function buildDots() {
  els.dots.innerHTML = '';
  for (let i = 0; i < round.total; i++) {
    const d = document.createElement('span');
    d.className = 'dot' + (i < round.found.size ? ' got' : '');
    els.dots.appendChild(d);
  }
}

function say(text, bad = false) {
  els.message.textContent = text;
  els.message.classList.toggle('bad', bad);
  els.status.textContent = text;
}

function syncHud() {
  els.found.innerHTML = `${round.found.size}<small> / ${round.total}</small>`;
  els.time.textContent = formatClock(round.secondsLeft);
  els.score.textContent = round.score;
  els.streak.textContent = round.streak;
  els.fire.textContent = round.streak >= 3 ? '🔥' : round.streak >= 1 ? '✦' : '·';
  els.hintCount.textContent = round.hintsLeft;
  els.hint.disabled = round.hintsLeft <= 0 || round.state !== 'playing';
  els.chipTimer.classList.toggle('warn', round.secondsLeft <= 30 && round.state === 'playing');
  const frac = Math.max(0, round.secondsLeft / round.difficulty.seconds);
  els.timebar.style.width = `${frac * 100}%`;
  els.timebar.classList.toggle('low', frac < 0.18);
  els.pause.textContent = round.state === 'paused' ? '▶ Resume' : '⏸ Pause';
  buildDots();
}

export function startRound(nextScene = sceneIndex, nextDiff = difficultyKey) {
  sceneIndex = ((nextScene % SCENES.length) + SCENES.length) % SCENES.length;
  difficultyKey = nextDiff;
  round = new Round(sceneIndex, difficultyKey);
  markers = []; missesFx = []; particles = []; hintFx = null; cursor = null;
  lastTickSecond = -1;
  els.overlay.classList.remove('show');
  els.sceneName.textContent = round.scene.name;
  document.querySelectorAll('.seg button').forEach((b) =>
    b.classList.toggle('on', b.dataset.diff === difficultyKey));
  paintPanels();
  buildLevelCards();
  syncHud();
  say(`${round.scene.name}: find ${round.total} differences before the lanterns dim.`);
}

function burst(x, y, side) {
  const colors = ['#ffc94d', '#39d0c4', '#ff6b81', '#fff3c4'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    particles.push({
      x, y, side, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
      born: performance.now(), life: 620 + Math.random() * 420,
      color: colors[i % colors.length], r: 2 + Math.random() * 3,
    });
  }
}

function finishRound() {
  if (round.state === 'won') {
    recordResult(round);
    playWin();
    const stars = round.stars();
    els.ovTitle.textContent = 'Scene cleared! 🏮';
    els.ovStars.innerHTML = '★'.repeat(stars) + `<span class="off">${'★'.repeat(3 - stars)}</span>`;
    els.ovText.textContent =
      stars === 3 ? 'Flawless lantern work — every change spotted with time to spare.'
      : stars === 2 ? 'Sharp eyes. The twin picture holds no more secrets.'
      : 'Cleared! A steadier streak earns more stars.';
    els.ovNext.textContent = sceneIndex === SCENES.length - 1 ? 'Back to scene 1 →' : 'Next scene →';
    say(`All ${round.total} differences found. Score ${round.score}.`);
  } else {
    playLose();
    els.ovTitle.textContent = 'The lanterns dimmed…';
    els.ovStars.innerHTML = `<span class="off">★★★</span>`;
    els.ovText.textContent =
      `${round.remaining} difference${round.remaining === 1 ? '' : 's'} stayed hidden. ` +
      'Hints pulse around one hiding place — spend them early.';
    els.ovNext.textContent = 'Try the next scene →';
    say('Time is out. The hidden differences are circled for study.', true);
    // Reveal what was missed so the loss teaches something.
    for (const diff of round.active) {
      if (!round.found.has(diff.id)) markers.push({ x: diff.x, y: diff.y, born: performance.now(), reveal: true });
    }
  }
  els.ovScore.textContent = round.score;
  els.ovTime.textContent = formatClock(round.secondsLeft);
  els.ovMisses.textContent = round.misses;
  els.overlay.classList.add('show');
  buildLevelCards();
  syncHud();
}

function tapAt(x, y, side) {
  const result = round.tap(x, y, performance.now());
  if (result.kind === 'found') {
    markers.push({ x: result.diff.x, y: result.diff.y, born: performance.now() });
    burst(result.diff.x, result.diff.y, side);
    burst(result.diff.x, result.diff.y, side === 'left' ? 'right' : 'left');
    playFound(round.streak);
    const praise = round.streak >= 4 ? 'On fire! ' : round.streak >= 2 ? 'Streaking! ' : '';
    say(`${praise}Found: ${result.diff.label} (+${result.points}). ${round.remaining} to go.`);
    if (round.state === 'won') finishRound();
  } else if (result.kind === 'already') {
    say(`Already found: ${result.diff.label}.`);
  } else if (result.kind === 'miss') {
    missesFx.push({ x, y, side, born: performance.now() });
    playMiss();
    say('Nothing changed there — minus 5 seconds, streak broken.', true);
    if (round.state === 'lost') finishRound();
  }
  syncHud();
  return result;
}

function useHint() {
  const diff = round.useHint();
  if (!diff) { say('No hints left in this scene.', true); return; }
  hintFx = { x: diff.x, y: diff.y, born: performance.now() };
  playHint();
  say('A hint glimmers around one hidden change…');
  syncHud();
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

for (const [canvas, side] of [[els.left, 'left'], [els.right, 'right']]) {
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event, canvas);
    cursor = { x: p.x, y: p.y, side };
    tapAt(p.x, p.y, side);
  });
}

els.hint.addEventListener('click', useHint);
els.restart.addEventListener('click', () => { playClick(); startRound(); });
els.pause.addEventListener('click', () => {
  round.pauseToggle();
  say(round.state === 'paused' ? 'Paused. The lanterns wait.' : 'Back to the hunt.');
  syncHud();
});
els.sound.addEventListener('click', () => {
  setSoundEnabled(!soundEnabled());
  els.sound.textContent = soundEnabled() ? '🔊 Sound' : '🔇 Muted';
  els.sound.setAttribute('aria-pressed', String(soundEnabled()));
  if (soundEnabled()) playClick();
});
document.querySelectorAll('.seg button').forEach((btn) => {
  btn.addEventListener('click', () => { playClick(); startRound(sceneIndex, btn.dataset.diff); });
});
els.ovReplay.addEventListener('click', () => { playClick(); startRound(sceneIndex, difficultyKey); });
els.ovNext.addEventListener('click', () => { playClick(); startRound(sceneIndex + 1, difficultyKey); });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { useHint(); return; }
  if (key === 'r') { startRound(); return; }
  if (key === 'p' || key === 'escape') { els.pause.click(); return; }
  if (key >= '1' && key <= '5') { startRound(Number(key) - 1, difficultyKey); return; }
  if (!cursor) cursor = { x: W / 2, y: H / 2, side: 'right' };
  const step = event.shiftKey ? 42 : 16;
  if (key === 'arrowleft') cursor.x = Math.max(8, cursor.x - step);
  else if (key === 'arrowright') cursor.x = Math.min(W - 8, cursor.x + step);
  else if (key === 'arrowup') cursor.y = Math.max(8, cursor.y - step);
  else if (key === 'arrowdown') cursor.y = Math.min(H - 8, cursor.y + step);
  else if (key === 'tab') { cursor.side = cursor.side === 'left' ? 'right' : 'left'; }
  else if (key === 'enter' || key === ' ') { tapAt(cursor.x, cursor.y, cursor.side); }
  else return;
  event.preventDefault();
});

/* ---------------- overlay effects loop ---------------- */

function drawFx(canvas, side, now) {
  const c = canvas.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, W, H);

  if (round.state === 'paused') {
    c.fillStyle = 'rgba(12,8,24,.55)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#f6ead2';
    c.font = '800 34px "Trebuchet MS", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('⏸ Paused', W / 2, H / 2);
  }

  // hint pulse: expanding rings around the hiding place
  if (hintFx) {
    const age = now - hintFx.born;
    if (age > 2600) hintFx = null;
    else {
      for (let i = 0; i < 3; i++) {
        const t = ((age / 900) + i / 3) % 1;
        c.beginPath();
        c.arc(hintFx.x, hintFx.y, 12 + t * 42, 0, Math.PI * 2);
        c.strokeStyle = `rgba(255,201,77,${0.85 * (1 - t)})`;
        c.lineWidth = 4;
        c.stroke();
      }
      c.beginPath();
      c.arc(hintFx.x, hintFx.y, 10 + Math.sin(now / 160) * 3, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,243,196,.95)';
      c.lineWidth = 3;
      c.stroke();
    }
  }

  // found rings settle in with a spring, then stay as gold circles
  for (const m of markers) {
    const age = Math.min(1, (now - m.born) / 380);
    const ease = 1 - Math.pow(1 - age, 3);
    const r = 30 * (0.55 + 0.45 * ease) + Math.sin(now / 700 + m.x) * 1.2;
    c.beginPath();
    c.arc(m.x, m.y, r, 0, Math.PI * 2);
    c.strokeStyle = m.reveal ? 'rgba(255,107,129,.95)' : 'rgba(255,201,77,.96)';
    c.lineWidth = 4.5;
    c.shadowColor = m.reveal ? 'rgba(255,107,129,.8)' : 'rgba(255,201,77,.85)';
    c.shadowBlur = 12;
    c.stroke();
    c.shadowBlur = 0;
    c.beginPath();
    c.arc(m.x, m.y, r + 5, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 1.6;
    c.stroke();
    if (!m.reveal) {
      c.fillStyle = '#ffc94d';
      c.font = '800 17px "Trebuchet MS", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('✓', m.x + r * 0.72, m.y - r * 0.72);
    }
  }

  // wrong taps flash a red X and fade
  missesFx = missesFx.filter((m) => now - m.born < 750);
  for (const m of missesFx) {
    if (m.side !== side) continue;
    const t = (now - m.born) / 750;
    const s = 15 + t * 7;
    c.strokeStyle = `rgba(255,82,102,${1 - t})`;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(m.x - s, m.y - s); c.lineTo(m.x + s, m.y + s);
    c.moveTo(m.x + s, m.y - s); c.lineTo(m.x - s, m.y + s);
    c.stroke();
  }

  // celebration sparks
  particles = particles.filter((p) => now - p.born < p.life);
  for (const p of particles) {
    if (p.side !== side) continue;
    const t = (now - p.born) / 1000;
    const x = p.x + p.vx * t;
    const y = p.y + p.vy * t + 190 * t * t;
    c.globalAlpha = Math.max(0, 1 - (now - p.born) / p.life);
    c.beginPath();
    c.arc(x, y, p.r, 0, Math.PI * 2);
    c.fillStyle = p.color;
    c.fill();
  }
  c.globalAlpha = 1;

  // keyboard lantern cursor
  if (cursor && cursor.side === side && round.state === 'playing') {
    const pulse = 15 + Math.sin(now / 220) * 2.5;
    c.beginPath();
    c.arc(cursor.x, cursor.y, pulse, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(57,208,196,.95)';
    c.lineWidth = 3;
    c.setLineDash([7, 6]);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(cursor.x, cursor.y, 3, 0, Math.PI * 2);
    c.fillStyle = '#39d0c4';
    c.fill();
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!shotMode && round.tick(dt)) finishRound();
  if (!shotMode && round.state === 'playing') {
    const whole = Math.ceil(round.secondsLeft);
    if (whole !== lastTickSecond) {
      lastTickSecond = whole;
      if (whole <= 10 && whole > 0) playTick();
      syncHud();
    }
  }
  drawFx(els.fxLeft, 'left', now);
  drawFx(els.fxRight, 'right', now);
  requestAnimationFrame(frame);
}

/* ---------------- boot + screenshot staging ---------------- */

startRound(0, 'normal');
shotMode = applyShot({
  startRound, tapAt, useHint,
  get round() { return round; },
  setCursor(c) { cursor = c; },
});
if (shotMode) syncHud();
requestAnimationFrame(frame);

// A small handle for automated play-testing in a real browser.
window.__twinLanterns = {
  startRound, tapAt, useHint,
  get round() { return round; },
  scenes: SCENES, difficulties: DIFFICULTIES,
};
