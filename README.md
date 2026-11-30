[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/picusoi466-bit/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

KAI the Ember Fist (orange fire, fast) versus RIN the Frost Blade (blue
frost, patient) on a night rooftop under a full moon. Best of 3 rounds,
60-second timer, hitstop, screen shake, shockwave rings, damage numbers,
KO slow-mo with a 1.22x zoom — and a super meter that fills as you land
hits: **EMBER BURST** for KAI, **FROST NOVA** for RIN (which also slows
your opponent). An AI demo fight plays behind the title screen.

## Controls

| | Move | Jump | Block | Punch | Kick | Super |
|---|---|---|---|---|---|---|
| Player 1 (KAI) | A / D | W | S | F | G | H (or F+G) |
| Player 2 (RIN) | ← / → | ↑ | ↓ | K | L | ; (or K+L) |

R or Space restarts after a match, P pauses.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
requests, no libraries. Sound is synthesised with the Web Audio API.

## What's new in v3

- **Screenshot drama**: the clash and KO shots freeze on the impact frame
  — shockwave rings, hit sparks, a big damage number, KO zoom and slow-mo.
- **Fighter distinction**: KAI and RIN read instantly even as thumbnails —
  broader ember-orange silhouette with spiky hair and a flame mark versus
  a slimmer frost-blue silhouette with a ponytail and a katana, plus ember
  vs frost attack trails.
- **Supers**: a meter per fighter, charged by landing hits; a full meter
  unlocks a screen-shaking special with a full-screen flash.
- **Readable HUD**: bigger trapezoid health bars with ghost damage, round
  pips, a large centre timer, and super meters that shout when ready.
- **Title as a cover**: big logo, character portraits with stat cards,
  "PRESS ANY KEY TO FIGHT", live AI demo behind it.

## Entry

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
`main.ts` copies `game/` and `screenshots/` to the output and writes
`dossier.json` with the vendored `vendor/makefun-game.ts`.
