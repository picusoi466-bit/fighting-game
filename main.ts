// Ember Clash v4 — hand-in program for the best-two-player-fighting-game
// bounty. Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the output directory.
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const rootDir = new URL('.', import.meta.url).pathname;

mkdirSync(outDir, { recursive: true });
cpSync(join(rootDir, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(rootDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Count what was handed in so the log says what the dossier holds.
const gameFiles = readdirSync(join(outDir, 'game'), { recursive: true }).length;
const shots = readdirSync(join(outDir, 'screenshots')).filter((f) => !f.startsWith('.')).length;
if (shots < 3 || shots > 4) {
  console.error(`Ember Clash v4: expected 3 or 4 screenshots, found ${shots}`);
  process.exit(1);
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Ember Clash v4 handed in: ${gameFiles} game entries, ${shots} screenshots, ${outDir}/dossier.json (${dossier.length} bytes)`);
