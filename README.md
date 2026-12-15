# 🏮🏮 Twin Lanterns — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/pasukangaming/best-spot-the-difference-game-20261215/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/pasukangaming/best-spot-the-difference-game-20261215/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

An entry for the make.fun bounty
**[Make the best spot the difference game](https://make.fun/c/best-spot-the-difference-game-20261215-0400)**.

Two pictures hang side by side like twin lanterns. The right one has been
quietly meddled with — a moon filled in, a cat wandered off, a kettle changed
colour. Find every difference before the lantern clock dims.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts          # then open http://localhost:8080
```

No build step, no network requests, no assets — every scene is drawn from
scratch with canvas paths and every sound is synthesized with WebAudio.

## The game

- **Five original scenes**, each painted procedurally in code:
  Night Market · Harbor Dawn · Moonbase Picnic · Cozy Kitchen · Garden Park
- **9 registered differences per scene** (objects vanish, colours change,
  signs are rewritten, clocks jump) — Easy plays 5, Normal 7, Hard all 9
- Click a difference in **either** picture; found changes get a gold ring
  and a burst of sparks on both panels
- **Lantern clock** with a draining time bar; a wrong click costs 5 seconds,
  30 points and your streak
- **Streak scoring**: chained finds pay more, quick finds pay a bonus,
  leftover time converts to points
- **Limited hints** that pulse around one hiding place
- **Stars per scene** (saved progress), level cards, pause, restart,
  win/lose screens — losing reveals the differences you missed
- **Keyboard play**: `H` hint, `R` restart, `P` pause, `1`–`5` scenes,
  arrow keys move the lantern cursor, `Tab` switches picture, `Enter` taps
- Synthesized sound: lantern chimes that climb with your streak, hint
  shimmers, a small win fanfare

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | page, HUD, level cards, overlay |
| `game/src/scenes.js` | scene registry + every difference (position, radius, label) |
| `game/src/paint.js` | the five procedural scene painters |
| `game/src/game.js` | round rules: scoring, streaks, hints, stars, progress |
| `game/src/audio.js` | WebAudio synth (no audio files) |
| `game/src/main.js` | canvases, markers, particles, input, clock |
| `game/src/shots.js` | screenshot staging via `?shot=` (plays real moves) |
| `main.ts` | make.fun entry program: copies `game/` + `screenshots/`, writes the dossier |
| `vendor/makefun-game.ts` | kit library, unchanged |
| `screenshots/` | four real renders of the game mid-play |

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see [LICENSE](LICENSE).
