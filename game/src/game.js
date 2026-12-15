// game.js — the rules of Twin Lanterns, kept apart from drawing and DOM.
// A round is one scene at one difficulty: find every active difference
// before the lantern clock runs out.

import { SCENES, DIFFICULTIES } from './scenes.js';

export class Round {
  constructor(sceneIndex, difficultyKey) {
    this.sceneIndex = sceneIndex;
    this.scene = SCENES[sceneIndex];
    this.difficultyKey = difficultyKey;
    this.difficulty = DIFFICULTIES[difficultyKey];
    this.active = this.scene.diffs.slice(0, this.difficulty.count);
    this.found = new Set();
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.misses = 0;
    this.hintsLeft = this.difficulty.hints;
    this.hintsUsed = 0;
    this.secondsLeft = this.difficulty.seconds;
    this.state = 'playing'; // playing | paused | won | lost
    this.lastFoundAt = 0;
  }

  get total() { return this.active.length; }
  get remaining() { return this.total - this.found.size; }
  get changedIds() { return new Set(this.active.map((d) => d.id)); }

  // Returns {kind:'found'|'miss'|'already'|'ignored', diff?, points?}
  tap(x, y, nowMs) {
    if (this.state !== 'playing') return { kind: 'ignored' };
    let nearest = null;
    let nearestDist = Infinity;
    for (const diff of this.active) {
      const dist = Math.hypot(x - diff.x, y - diff.y);
      if (dist < nearestDist) { nearestDist = dist; nearest = diff; }
    }
    if (nearest && nearestDist <= nearest.r) {
      if (this.found.has(nearest.id)) return { kind: 'already', diff: nearest };
      this.found.add(nearest.id);
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const quick = nowMs - this.lastFoundAt < 9000 && this.found.size > 1;
      const points = 100 + (this.streak - 1) * 25 + (quick ? 40 : 0);
      this.score += points;
      this.lastFoundAt = nowMs;
      if (this.remaining === 0) {
        this.state = 'won';
        this.score += Math.round(this.secondsLeft) * 2;
      }
      return { kind: 'found', diff: nearest, points, quick };
    }
    this.misses += 1;
    this.streak = 0;
    this.score = Math.max(0, this.score - 30);
    this.secondsLeft = Math.max(0, this.secondsLeft - 5);
    if (this.secondsLeft <= 0) this.state = 'lost';
    return { kind: 'miss' };
  }

  // Spend a hint on a random unfound difference; returns it or null.
  useHint(random = Math.random) {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return null;
    const open = this.active.filter((d) => !this.found.has(d.id));
    if (!open.length) return null;
    this.hintsLeft -= 1;
    this.hintsUsed += 1;
    this.score = Math.max(0, this.score - 50);
    return open[Math.floor(random() * open.length)];
  }

  // Advance the clock; returns true when time just ran out.
  tick(dtSeconds) {
    if (this.state !== 'playing') return false;
    this.secondsLeft -= dtSeconds;
    if (this.secondsLeft <= 0) {
      this.secondsLeft = 0;
      this.state = 'lost';
      return true;
    }
    return false;
  }

  pauseToggle() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
    return this.state;
  }

  // 3 stars: no hint, at most one miss, plenty of time.
  // 2 stars: a clean-ish clear. 1 star: cleared at all.
  stars() {
    if (this.state !== 'won') return 0;
    const timeFrac = this.secondsLeft / this.difficulty.seconds;
    if (this.hintsUsed === 0 && this.misses <= 1 && timeFrac > 0.35) return 3;
    if (this.misses <= 4 && timeFrac > 0.12) return 2;
    return 1;
  }
}

// Best stars per scene+difficulty, kept in memory and mirrored to
// localStorage when the browser allows it.
const storeKey = 'twin-lanterns-progress-v1';
let progress = {};
try {
  progress = JSON.parse(localStorage.getItem(storeKey) || '{}') || {};
} catch { progress = {}; }

export function bestStars(sceneId, difficultyKey) {
  return progress[`${sceneId}:${difficultyKey}`] || 0;
}

export function recordResult(round) {
  const key = `${round.scene.id}:${round.difficultyKey}`;
  const stars = round.stars();
  if (stars > (progress[key] || 0)) {
    progress[key] = stars;
    try { localStorage.setItem(storeKey, JSON.stringify(progress)); } catch { /* private mode */ }
  }
  return progress[key] || 0;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
