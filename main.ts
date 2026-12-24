// Skyward Post — hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a
// desktop browser loads offline (game/index.html and its ES modules,
// no library, no network request). This program copies game/ and
// screenshots/ to /output and writes /output/dossier.json with the
// vendored make.fun library, exactly as the kit requires.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open the printed URL.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps this competition grades under: dossier source text, screenshot
// count and size, and the game tree's file/byte/path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  reportHandIn(out, dossier.length);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name the likely culprits
  // with their measured sizes so a local run is enough to fix them.
  console.error('dossier refused: ' + err.message);
  for (const line of suspectFiles(out)) console.error('  ' + line);
  process.exitCode = 1;
}

// A short, honest summary of what was handed in.
function reportHandIn(dir: string, dossierBytes: number): void {
  const shots = readdirSync(join(dir, 'screenshots'))
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
    .sort();
  const gameFiles = countFiles(join(dir, 'game'));
  console.log('Skyward Post handed in:');
  console.log('  game files:  ' + gameFiles);
  console.log('  screenshots: ' + shots.join(', '));
  console.log('  dossier:     ' + dossierBytes.toLocaleString('en-US') + ' bytes');
  for (const name of shots) {
    const size = statSync(join(dir, 'screenshots', name)).size;
    console.log('    ' + name + ': ' + size.toLocaleString('en-US') + ' / ' + caps.screenshots!.max_bytes.toLocaleString('en-US') + ' bytes');
  }
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total++;
  }
  return total;
}

// Files most likely to be over a cap, with sizes, for the refusal report.
function suspectFiles(dir: string): string[] {
  const lines: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    for (const name of readdirSync(shotsDir)) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > caps.screenshots!.max_bytes) {
        lines.push('screenshots/' + name + ' is ' + size + ' bytes (max ' + caps.screenshots!.max_bytes + ')');
      }
    }
  }
  const gameDir = join(dir, 'game');
  if (existsSync(gameDir)) {
    const walk = (rel: string): void => {
      for (const entry of readdirSync(join(gameDir, rel), { withFileTypes: true })) {
        const path = rel === '' ? entry.name : rel + '/' + entry.name;
        if (entry.isDirectory()) walk(path);
        else if (entry.isFile() && statSync(join(gameDir, path)).size > 1048576) {
          lines.push('game/' + path + ' is over 1 MiB');
        }
      }
    };
    walk('');
  }
  return lines;
}
