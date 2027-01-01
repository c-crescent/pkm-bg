/**
 * Trainer portraits and skill art, cut from Pokémon TCG cards on TCGdex. See docs/trainer-art.md.
 *
 *   npm run trainer-art -- missing                  which trainers still have no portrait or skill art
 *   npm run trainer-art -- search <name> [...]      find printings by exact card name; writes .art/search.png
 *   npm run trainer-art -- grid <cardId> [...]      cards with a 50px grid, to read crop boxes; writes .art/grid.png
 *   npm run trainer-art -- crop [trainer ...]       cut every entry of CROPS (or only these trainers) into src/ui/trainers
 *   npm run trainer-art -- sheet [trainer ...]      every crop of CROPS (or these trainers) on one sheet; writes .art/sheet.png
 *
 * Downloaded cards are cached in .art/cards (gitignored).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.art');
const cards = join(cache, 'cards');
const art = join(root, 'src/ui/trainers');
const API = 'https://api.tcgdex.net/v2/en';
/** TCGdex's high images are 600×825. Crop boxes are written in those coordinates. */
const W = 600, H = 825;

type Kind = 'portraits' | 'skills';
/** [kind, trainer file name, TCGdex card id, x0, y0, x1, y1] on a 600×825 card. Portraits are 16:10, or square when the face is near the card's edge (the UI crops 16:10 to its middle). Skills are square. */
type Crop = [Kind, string, string, number, number, number, number];

/** Where each piece of art came from. Art added before 2026-12-19 was made by hand and is not listed. */
export const CROPS: Crop[] = [
  ['portraits', 'skyla', 'swsh4.5-72', 50, 120, 470, 382],
  ['portraits', 'kahili', 'sm8-210', 105, 105, 567, 394],
  ['skills', 'skyla', 'xy8-148', 140, 135, 430, 425], // Skyliner: Skyla by her plane
  ['skills', 'kahili', 'sm8-179', 150, 122, 450, 422], // On Target: wings and feathers
  ['skills', 'mela', 'sv08.5-140', 40, 110, 420, 490], // Starfire
  ['skills', 'lana', 'sv06-219', 110, 160, 440, 490], // Lana's Aid: the card of the same name
  ['skills', 'gardenia', 'svp-123', 140, 100, 440, 400], // Solar Power: Teal Mask Ogerpon
  ['skills', 'iono', 'sv09-183', 65, 158, 348, 441], // Electric Streamer: Iono's Bellibolt ex, whose Ability has that name (user)
  ['skills', 'bea', 'swsh4-147', 140, 117, 450, 427], // Crossroads
  ['skills', 'agatha', 'swsh6-129', 120, 117, 430, 427], // Unnatural Selection
  ['skills', 'dawn', 'me02-129', 70, 110, 480, 520], // Grand Festival
  ['skills', 'briar', 'sv07-171', 120, 110, 500, 490], // Educated Guess: the Tera crystal
  ['skills', 'sada', 'sv04-256', 120, 172, 460, 512], // Paradox Rift: Professor Sada's Vitality
  ['skills', 'gloria', 'swsh9-141', 150, 118, 460, 428], // Champion Time
  ['skills', 'zinnia', 'swsh7-110', 20, 135, 380, 495], // Dragon Ascent: Rayquaza V
  ['skills', 'lusamine', 'sm2-116', 140, 112, 450, 422], // Paradise Reserve: Aether Paradise Conservation Area
  ['skills', 'nessa', 'swsh4-157', 160, 118, 470, 428], // Nessa's Ambitions
  ['skills', 'karen', 'swsh6-193', 70, 165, 410, 505], // Revival Blessing: Karen's Conviction
  ['portraits', 'iris', 'sv09-180', 40, 220, 520, 520],
  ['portraits', 'lyra', 'A4-197', 60, 190, 540, 490],
  ['portraits', 'serena', 'swsh12-193', 100, 215, 548, 495],
  ['portraits', 'drasna', 'sv08-231', 40, 125, 520, 425],
  ['skills', 'iris', 'sv09-149', 200, 125, 440, 365], // Fighting Spirit: Iris's Fighting Spirit
  ['skills', 'clair', 'svp-131', 170, 125, 530, 485], // Rising Current: Kingdra ex in rising waves (Clair has no TCG card)
  ['skills', 'lyra', 'A4-157', 155, 135, 445, 425], // How It's Done: Lyra's standard printing
  ['skills', 'serena', 'swsh12-164', 145, 138, 435, 428], // Upgrades, People!: Serena's standard printing
  ['skills', 'drasna', 'sv08-173', 165, 135, 465, 435], // At That Age: Drasna's standard printing
  ['portraits', 'geeta', 'sv03-218', 42, 118, 442, 368],
  ['skills', 'geeta', 'sv03-226', 130, 150, 490, 510], // Champion Assessment: Geeta reading (user)
  ['portraits', 'poppy', 'sv03-220', 85, 115, 517, 385],
  ['skills', 'poppy', 'sv03-227', 120, 160, 480, 520], // Tinker Time: asleep on Copperajah (user)
  ['portraits', 'jasmine', 'sv08-233', 110, 170, 558, 450],
  ['skills', 'jasmine', 'sv08-245', 110, 130, 490, 510], // Steel-Clad Defense (user)
  ['portraits', 'penny', 'sv01-239', 40, 118, 480, 393],
  ['skills', 'penny', 'sv04.5-239', 185, 115, 565, 495], // System Hack: with Umbreon (user)
  ['portraits', 'perrin', 'sv06-209', 108, 118, 532, 383],
  ['skills', 'perrin', 'sv06-220', 110, 115, 510, 515], // Retake: with their camera (user)
  ['portraits', 'mallow', 'A3-196', 118, 115, 534, 375],
  ['skills', 'mallow', 'sm2-145', 80, 106, 524, 550], // Mallow's Kitchen: ladle and berries (user)
  ['portraits', 'olympia', 'g1-66', 175, 138, 535, 363],
  ['skills', 'olympia', 'g1-RC15', 125, 115, 413, 403], // Twist of Fate: two Meowstic, her Pokémon in the anime; only one future happens
  ['portraits', 'hilda', 'sv10.5w-164', 40, 130, 520, 430],
  ['skills', 'hilda', 'sv10.5w-171', 90, 110, 520, 540], // Triple Battle: a Pokémon on each side of her
  ['portraits', 'whitney', 'A4a-083', 40, 128, 520, 428],
  ['skills', 'whitney', 'sm8-214', 130, 105, 560, 535], // Goldenrod Bargain: holding out her hand
  ['portraits', 'acerola', 'sm3-142', 45, 105, 525, 405],
  ['skills', 'acerola', 'swsh9-129', 50, 118, 360, 428], // Premonition: Acerola's Premonition
  ['portraits', 'rika', 'sv04-241', 275, 110, 565, 400],
  ['skills', 'rika', 'svp-041', 170, 120, 430, 380], // Muddy Partner: Paldean Wooper
  ['portraits', 'hapu', 'SM12a-195', 165, 152, 535, 522], // Japanese full art (Tag All Stars); stops above the card's text
  ['skills', 'hapu', 'sm2-76', 130, 100, 430, 400], // Grand Trial: Mudsdale, her partner
  ['portraits', 'marnie', 'svp-206', 60, 80, 310, 330],
  ['skills', 'marnie', 'swsh5-98', 180, 100, 470, 390], // Hangry Mode: Morpeko, hungry
  ['portraits', 'candice', 'swsh12-189', 40, 120, 520, 420],
  ['skills', 'candice', 'swsh12-043', 200, 105, 500, 405], // Snow Day: Froslass, with Candice behind it
  ['portraits', 'lillie', 'A3-197', 95, 190, 555, 478],
  ['skills', 'lillie', 'me01-119', 160, 120, 460, 420], // Lillie's Determination: the card of the same name
  ['portraits', 'raifort', 'sv08.5-142', 140, 113, 565, 538],
  ['skills', 'raifort', 'sv08-097', 205, 82, 507, 384], // Treasure Hunt: Gimmighoul in its chest (user)
  ['portraits', 'lisia', 'sv08-234', 152, 124, 567, 539],
  ['skills', 'lisia', 'sv08-246', 110, 115, 530, 535], // Ribbon Collection: Lisia's Appeal, with Altaria and streamers (user)
];
const SIZE: Record<Kind, [number, number]> = { portraits: [800, 500], skills: [192, 192] };

/** Japanese cards: TCGdex has their pictures, but doesn't list them. */
const UNLISTED: Record<string, string> = { 'SM12a-195': 'https://assets.tcgdex.net/ja/SM/SM12a/195' };

async function card(id: string): Promise<string> {
  const file = join(cards, `${id}.png`);
  if (existsSync(file)) return file;
  let image: string | undefined = UNLISTED[id];
  if (!image) {
    const r = await fetch(`${API}/cards/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(`TCGdex has no card ${id} (${r.status})`);
    ({ image } = await r.json() as { image?: string });
  }
  if (!image) throw new Error(`TCGdex has no image for ${id}`);
  const img = await fetch(`${image}/high.png`);
  if (!img.ok) throw new Error(`image for ${id}: ${img.status}`);
  mkdirSync(cards, { recursive: true });
  writeFileSync(file, Buffer.from(await img.arrayBuffer()));
  return file;
}

const label = (text: string, width: number) =>
  ({ input: Buffer.from(`<svg width="${width}" height="18"><text x="2" y="14" font-size="14" font-family="sans-serif">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`) });

/** Pictures in a grid, each with a label above it. */
async function contact(out: string, items: { label: string; file: string; w: number; h: number }[], cols: number) {
  const cw = Math.max(...items.map(i => i.w)) + 8, ch = Math.max(...items.map(i => i.h)) + 22;
  const parts = [];
  for (const [i, it] of items.entries()) {
    const left = (i % cols) * cw, top = Math.floor(i / cols) * ch;
    parts.push({ ...label(it.label, it.w), left, top });
    parts.push({ input: await sharp(it.file).resize(it.w, it.h, { fit: 'contain', background: '#fff' }).toBuffer(), left, top: top + 18 });
  }
  mkdirSync(cache, { recursive: true });
  await sharp({ create: { width: Math.min(cols, items.length) * cw, height: Math.ceil(items.length / cols) * ch, channels: 3, background: '#fff' } })
    .composite(parts).png().toFile(out);
  console.log(out);
}

async function search(names: string[]) {
  const found: { label: string; file: string; w: number; h: number }[] = [];
  for (const name of names) {
    const r = await fetch(`${API}/cards?name=${encodeURIComponent(name)}`);
    const list = (await r.json()) as { id: string; name: string; image?: string }[];
    // TCGdex matches substrings ("Rika" finds "Erika's Oddish"), so keep exact names only.
    const exact = list.filter(c => c.name.toLowerCase() === name.toLowerCase() && c.image);
    console.log(`${name}: ${exact.map(c => c.id).join(' ') || 'no card'}`);
    for (const c of exact) found.push({ label: c.id, file: await card(c.id), w: 180, h: 248 });
  }
  if (found.length) await contact(join(cache, 'search.png'), found, 8);
}

async function grid(ids: string[]) {
  let svg = `<svg width="${W}" height="${H}">`;
  for (let x = 0; x <= W; x += 50) svg += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${x % 100 ? '#0f0' : '#f0f'}" opacity=".7"/><text x="${x + 2}" y="12" font-size="11" fill="#f0f">${x}</text>`;
  for (let y = 0; y <= H; y += 50) svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${y % 100 ? '#0f0' : '#f0f'}" opacity=".7"/><text x="2" y="${y - 2}" font-size="11" fill="#f0f">${y}</text>`;
  svg += '</svg>';
  const parts = [];
  for (const [i, id] of ids.entries()) {
    const input = await sharp(await card(id)).resize(W, H, { fit: 'fill' }).composite([{ input: Buffer.from(svg) }]).toBuffer();
    parts.push({ ...label(id, W), left: i * (W + 10), top: 0 }, { input, left: i * (W + 10), top: 18 });
  }
  mkdirSync(cache, { recursive: true });
  const out = join(cache, 'grid.png');
  await sharp({ create: { width: ids.length * (W + 10), height: H + 18, channels: 3, background: '#fff' } }).composite(parts).png().toFile(out);
  console.log(out);
}

const pick = (only: string[]) => CROPS.filter(c => !only.length || only.includes(c[1]));

async function crop(only: string[]) {
  for (const [kind, trainer, id, x0, y0, x1, y1] of pick(only)) {
    const file = await card(id);
    const { width = W } = await sharp(file).metadata();
    const f = width / W;
    const w = SIZE[kind][0], h = x1 - x0 === y1 - y0 ? w : SIZE[kind][1];
    const out = join(art, kind, `${trainer}.webp`);
    await sharp(file)
      .extract({ left: Math.round(x0 * f), top: Math.round(y0 * f), width: Math.round((x1 - x0) * f), height: Math.round((y1 - y0) * f) })
      .resize(w, h, { fit: 'cover', kernel: 'lanczos3' }).webp({ quality: 86 }).toFile(out);
    console.log(`${kind}/${trainer}.webp  ← ${id}`);
  }
}

async function sheet(only: string[]) {
  const items = pick(only).map(([kind, trainer, id]) => ({
    label: `${kind === 'portraits' ? 'portrait' : 'skill'}: ${trainer} (${id})`,
    file: join(art, kind, `${trainer}.webp`),
    w: kind === 'portraits' ? 320 : 192, h: kind === 'portraits' ? 200 : 192,
  })).filter(i => existsSync(i.file));
  await contact(join(cache, 'sheet.png'), items, 5);
}

function missing() {
  const trainers = JSON.parse(readFileSync(join(root, 'src/data/trainers.json'), 'utf8')) as { name: string; skill: string; mvp?: boolean }[];
  const has = (kind: Kind, name: string) => ['webp', 'png', 'jpg'].some(ext => existsSync(join(art, kind, `${name.toLowerCase()}.${ext}`)));
  for (const t of trainers) {
    const gaps = (['portraits', 'skills'] as Kind[]).filter(k => !has(k, t.name)).map(k => k === 'portraits' ? 'portrait' : 'skill art');
    if (gaps.length) console.log(`${t.name} (${t.skill}${t.mvp ? '' : ', benched'}): no ${gaps.join(', no ')}`);
  }
}

const [cmd, ...args] = process.argv.slice(2);
const run: Record<string, () => unknown> = {
  missing, search: () => search(args), grid: () => grid(args), crop: () => crop(args), sheet: () => sheet(args),
};
if (!run[cmd]) { console.log('usage: npm run trainer-art -- missing | search <name>... | grid <cardId>... | crop [trainer...] | sheet [trainer...]'); process.exit(1); }
await run[cmd]();
