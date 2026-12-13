// Dawn Cast — The Quiet Lake: hands the entry in.
// Node 22, standard library only. Copies this repository's game/ (the static fishing game,
// plain canvas, no library, no network) and screenshots/ into the output directory, then
// writes dossier.json with the vendored make.fun library so the judge reads the same summary
// the scorer rebuilds. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 4 screenshots of at most 256 KiB, a game tree of at most 993 entries
// and 48 MiB, paths under game/ of at most 1000 bytes, and 160 KiB of dossier text.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('Dawn Cast: game/index.html is missing beside main.ts; nothing handed in.');
  process.exit(1);
}
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`Dawn Cast: screenshots/ holds ${shots.length} images; the entry needs 3 or 4.`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(
    `Dawn Cast: game, ${shots.length} screenshots (cover ${shots[0]}) and a ` +
    `${dossier.length}-byte dossier.json written to ${out}`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`Dawn Cast: buildDossier refused this entry: ${err.message}`);
  process.exitCode = 1;
}
