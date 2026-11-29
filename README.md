# Ember Clash — Make the best two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

KAI the Ember Fist vs RIN the Frost Blade — a two-player fighting game on a
night rooftop under the moon, past a torii gate and paper lanterns, with the
city lights below. Best of 3 rounds, 60 seconds on the clock.

## How it plays

- **P1 — KAI** (orange, faster): A/D move, W jump, S block, F punch (7 dmg),
  G kick (12 dmg).
- **P2 — RIN** (blue, heavier): Arrow keys move, Up jump, Down block,
  K punch (6 dmg), L kick (10 dmg).
- P pauses, R or Space restarts from the win screen.
- The camera zooms 1.25x and tracks the fighters' midpoint. Hits freeze the
  action for a beat (hitstop), shake the screen, burst sparks and float damage
  numbers; a KO drops into slow motion with a red flash. All sound effects
  are synthesized with WebAudio — no audio files.

## Behind the title screen

An AI demo plays while the title is up: both fighters spar on their own, so
the game is alive before anyone presses Enter.

## Files

- `game/` — the playable game as plain static files (`index.html` + `src/`,
  no build step, no network requests, no libraries).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game's own code: title, mid-fight
  kick, K.O., and the win screen.

Serve it locally with any static server, e.g. `node serve.ts`, then open
`http://localhost:8080`.
