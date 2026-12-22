// Neon Monsoon Kart GP — hands the game, its screenshots and the dossier to /output.
// Caps mirror the competition gate: 160 KiB dossier text, 4 shots of at most 256 KiB,
// at most 993 game entries / 48 MiB / 1000-byte paths. Deterministic: same bytes twice.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
if (dossier.length > 1572864) throw new Error(`dossier ${dossier.length} bytes exceeds the 1.5 MiB gate`);
console.log(`dossier.json ${dossier.length} bytes -> ${out}`);
