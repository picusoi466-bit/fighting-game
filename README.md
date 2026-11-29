# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the make.fun bounty
**"Best two-player fighting game"** (slug `best-two-player-fighting-game-20261129-1200`).
KAI the Ember Fist (orange, fast brawler) fights RIN the Frost Blade (blue,
longer reach) on a night rooftop under a big moon, between paper lanterns and
a torii gate, above a glowing city skyline. Best of 3 rounds, 60 seconds each.

## How it plays

- **Moves:** punch (fast, 7/6 damage), kick (slower, harder, 12/10 damage),
  jump, block (chip damage only), walk. Attacks have startup, active and
  recovery frames; hits freeze the action (hitstop), shake the screen, burst
  sparks, and float a damage number.
- **Rounds:** ROUND 1 / FIGHT! intro, K.O. or TIME UP finish, KO slow-mo with
  a zoomed camera, winner celebration, then the next round. First to 2 rounds
  takes the match.
- **Feel:** layered parallax skyline, glowing lanterns, drifting embers,
  floating dust, screen shake, hitstop, WebAudio sound effects synthesized
  live (no audio files), and an AI demo fight running behind the title screen.
- **Deterministic screenshots:** `?shot=title|clash|ko|fight&seed=1` renders
  one frozen scene, byte-identical on every run.

## Controls

| | Move | Jump | Block | Punch | Kick |
|---|---|---|---|---|---|
| **P1 (KAI)** | A / D | W | S | F | G |
| **P2 (RIN)** | ← / → | ↑ | ↓ | K | L |

R restarts the match, P pauses, any key starts from the title screen.

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Hand in (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `buildDossier`.
- `game/index.html` — the page (1280×800 canvas, one module script).
- `game/src/config.js` — view, stage, fighter and attack data.
- `game/src/random.js` — seeded RNG (mulberry32) for deterministic scenes.
- `game/src/audio.js` — WebAudio sound effects, synthesized, no files.
- `game/src/input.js` — keyboard state, held keys and press edges.
- `game/src/fighters.js` — fighter state, physics, attacks, blocking, AI.
- `game/src/stage.js` — parallax night rooftop: sky, moon, skyline, torii,
  lanterns, floor, foreground roof.
- `game/src/render.js` — posed fighters, particles, HUD, banners, title.
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes.
- `game/src/main.js` — game loop, modes, rounds, camera, hitstop, slow-mo.
- `serve.ts` — tiny static file server for local play and screenshots.
- `vendor/makefun-game.ts` — make.fun's dossier library, copied unchanged.
- `screenshots/` — 4 renders of the game (title, clash, KO, fight).
