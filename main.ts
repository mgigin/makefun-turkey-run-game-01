// Gobble Run — Thanksgiving Escape: the entry program (Node 22, stdlib only).
//
// It hands the game in: copies this repository's game/ and screenshots/
// beside this file into the output directory and writes /output/dossier.json
// with the vendored make.fun game library. Everything it reads lives beside
// it, so it runs the same from any working directory — the grader's included.
//
// Run locally with MAKEFUN_OUTPUT_DIR set:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game for a human with: node serve.ts (http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output: game files, then screenshots, then the dossier that
// describes exactly what was copied.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });

const shotsDir = join(repoRoot, 'screenshots');
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's own limits: at most 4 screenshots of at most
// 256 KiB, at most 993 files / 48 MiB under game/.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`Gobble Run handed in to ${outDir}`);
