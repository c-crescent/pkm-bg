/** Downloads the sprites the game uses into public/sprites (gitignored). Run: npm run sprites */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, ITEMS } from '../src/core/data';
import { itemSlug } from '../src/ui/sprites';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public/sprites');
const REMOTE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
const want: string[] = [];
for (const c of CARDS) { want.push(`pokemon/${c.dex}.png`, `pokemon/shiny/${c.dex}.png`); }
for (const i of [...ITEMS.map(i => i.name), 'Normal Gem']) want.push(`items/${itemSlug(i)}.png`);

const got: string[] = [];
let failed = 0;
for (const rel of want) {
  const file = join(dir, rel);
  if (existsSync(file)) { got.push(rel); continue; }
  const r = await fetch(`${REMOTE}/${rel}`);
  if (!r.ok) { failed++; console.warn(`missing: ${rel}`); continue; }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  got.push(rel);
}
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(got));
console.log(`${got.length} sprites cached, ${failed} not found (the UI shows a placeholder for those).`);
