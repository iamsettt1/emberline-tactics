// EMBERLINE TACTICS — entrypoint for make.fun's "Make the best turn-based tactics game".
// Node 22, standard library only. The game itself is the static site under game/ (canvas,
// ES modules, no network, no libraries): five lantern-keepers — Warden, Longbow, Pyre Mage,
// Scout, Mender — fight Ashen wraiths on a 12x9 ember-terrace grid across three maps, with
// interleaved speed-based turn order, terrain that changes the plan, and a damage forecast
// before every strike. This program hands it in: it copies game/ and screenshots/ beside
// this file into /output and writes /output/dossier.json with the vendored make.fun library.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Hand-in dry run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse an entry the
// scorer would refuse (over 4 screenshots, one over 256 KiB, an oversized game tree).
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
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('emberline-tactics: game/, screenshots/ and dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name every obvious one so a local run
  // shows the whole repair list at once, then fail.
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/** Every plain refusal visible from directory listings: missing pieces, links, oversize shots. */
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const listing = (path: string): string[] => {
    try { return readdirSync(path); } catch { return []; }
  };
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  const walk = (rel: string): void => {
    for (const name of listing(join(gameDir, rel))) {
      const path = rel === '' ? name : rel + '/' + name;
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) walk(path);
      else if (!st.isFile()) found.push('game/' + path + ' is not a plain file');
    }
  };
  if (existsSync(gameDir)) walk('');
  const shots = listing(join(dir, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  if (shots.length === 0) found.push('screenshots/ holds no image');
  if (shots.length > 4) found.push('screenshots/ holds ' + shots.length + ' files (max 4)');
  for (const name of shots) {
    const bytes = lstatSync(join(dir, 'screenshots', name)).size;
    if (bytes > 262144) found.push('screenshots/' + name + ' is ' + bytes + ' bytes (max 262144)');
    if (!/\.(png|jpe?g)$/i.test(name)) found.push('screenshots/' + name + ' is not a PNG or JPEG name');
  }
  const lines = found.length ? found.map((f) => '  ' + f) : ['  (no listing-level cause found)'];
  return 'main.ts: no dossier.json written: buildDossier refused this entry\n'
    + lines.join('\n') + '\n  buildDossier said: ' + err.message;
}
