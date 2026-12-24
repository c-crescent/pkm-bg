/** Downloads the art the game uses and converts it to webp in public/sprites (gitignored). Run: npm run sprites */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { CARDS, ITEMS } from '../src/core/data';
import { ART_ONLY, GEM, itemFile, itemRemote, pokemonFile, pokemonRemote } from '../src/ui/sprites';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public/sprites');
/** Cards are drawn up to about 200px wide, so this stays sharp on high-density screens. */
const SIZE = 384;
const want: { file: string; from: string[] }[] = [];
for (const c of CARDS) for (const shiny of c.fossil ? [false] : [false, true]) want.push({ file: pokemonFile(c.dex, shiny), from: pokemonRemote(c.dex, shiny) });
for (const name of [...ITEMS.map(i => i.name), GEM, ...ART_ONLY]) want.push({ file: itemFile(name), from: itemRemote(name) });

const got: string[] = [];
let failed = 0;
async function cache({ file, from }: { file: string; from: string[] }) {
  const out = join(dir, file);
  if (existsSync(out)) { got.push(file); return; }
  for (const [i, url] of from.entries()) {
    const r = await fetch(url);
    if (!r.ok) continue;
    if (i) console.warn(`smaller art only: ${file}`);
    const img = sharp(Buffer.from(await r.arrayBuffer()));
    const { width = 0 } = await img.metadata();
    const webp = await img.resize({ width: SIZE, height: SIZE, fit: 'inside', withoutEnlargement: true }).webp(width > 128 ? { quality: 84 } : { lossless: true }).toBuffer();
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, webp);
    got.push(file);
    return;
  }
  failed++;
  console.warn(`missing: ${file}`);
}
const queue = [...want];
await Promise.all(Array.from({ length: 12 }, async () => { for (let w = queue.shift(); w; w = queue.shift()) await cache(w); }));
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(got.sort()));
console.log(`${got.length} images cached, ${failed} not found (the UI shows a placeholder for those).`);
