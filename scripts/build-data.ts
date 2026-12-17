/**
 * Builds the game's data files from the design docs, so the docs stay the source of truth.
 *   - Roster (badges, types, evolution): tools/roster_check.py
 *   - Stats and card text: docs/cards-*.md
 *   - Items: docs/items.md
 *   - Trainers: docs/GDD.md §4.1
 * Run: npm run data   (writes src/data/*.json). tests/data.test.ts fails if the JSON is out of date.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const TYPE_NAMES: Record<string, string> = {
  Fi: 'Fire', W: 'Water', G: 'Grass', P: 'Psychic', Fg: 'Fighting', D: 'Dark',
  N: 'Normal', Dr: 'Dragon', Fl: 'Flying', Gr: 'Ground', E: 'Electric',
};

/** National Dex / PokeAPI sprite ids. */
export const DEX: Record<string, number> = {
  Charmander: 4, Charmeleon: 5, Charizard: 6, Chimchar: 390, Monferno: 391, Infernape: 392,
  Scorbunny: 813, Raboot: 814, Cinderace: 815, Vulpix: 37, Ninetales: 38, Charcadet: 935,
  Armarouge: 936, Torkoal: 324, Reshiram: 643, 'Ho-Oh': 250,
  Totodile: 158, Croconaw: 159, Feraligatr: 160, Quaxly: 912, Quaxwell: 913, Quaquaval: 914,
  Froakie: 656, Frogadier: 657, Greninja: 658, Magikarp: 129, Gyarados: 130, Wailmer: 320,
  Wailord: 321, Psyduck: 54, Golduck: 55, Shellder: 90, Cloyster: 91, Tatsugiri: 978,
  Kyogre: 382, Palkia: 484,
  Treecko: 252, Grovyle: 253, Sceptile: 254, Rowlet: 722, Dartrix: 723, Decidueye: 724,
  Snivy: 495, Servine: 496, Serperior: 497, Oddish: 43, Gloom: 44, Vileplume: 45, Applin: 840,
  Flapple: 841, Appletun: 842, Larvesta: 636, Volcarona: 637, Tropius: 357, Celebi: 251, Shaymin: 492,
  Abra: 63, Kadabra: 64, Alakazam: 65, Spoink: 325, Grumpig: 326, Gastly: 92, Haunter: 93,
  Gengar: 94, Ralts: 280, Kirlia: 281, Gardevoir: 282, Gallade: 475, Misdreavus: 200,
  Mismagius: 429, Mewtwo: 150,
  Machop: 66, Machoke: 67, Machamp: 68, Riolu: 447, Lucario: 448, Meditite: 307, Medicham: 308,
  Mankey: 56, Primeape: 57, Timburr: 532, Gurdurr: 533, Conkeldurr: 534, Hawlucha: 701,
  Kubfu: 891, Urshifu: 892, Zamazenta: 889, Terrakion: 639,
  Zubat: 41, Golbat: 42, Crobat: 169, Purrloin: 509, Liepard: 510, Houndour: 228, Houndoom: 229,
  Deino: 633, Zweilous: 634, Hydreigon: 635, Absol: 359, Darkrai: 491,
  Pidgey: 16, Pidgeotto: 17, Pidgeot: 18, Meowth: 52, Persian: 53, Eevee: 133, Vaporeon: 134,
  Flareon: 136, Leafeon: 470, Espeon: 196, Umbreon: 197, Lillipup: 506, Herdier: 507,
  Stoutland: 508, Slakoth: 287, Vigoroth: 288, Slaking: 289, Porygon: 137, Porygon2: 233,
  'Porygon-Z': 474, Lickitung: 108, Lickilicky: 463, Smeargle: 235, Terapagos: 1024, Regigigas: 486,
  Dratini: 147, Dragonair: 148, Dragonite: 149, Gible: 443, Gabite: 444, Garchomp: 445,
  Axew: 610, Fraxure: 611, Haxorus: 612, Duraludon: 884, Druddigon: 621, Drampa: 780,
  Sunkern: 191, Sunflora: 192, Poochyena: 261,
  'Mega Charizard X': 10034, 'Mega Charizard Y': 10035, 'Mega Gardevoir': 10051,
  'Mega Gengar': 10038, 'G-Max Eevee': 10205,
};

interface RosterRow { name: string; badge: number; types: string[]; from: string | null; method: string | null; legendary: boolean; section: string; line: number }

export function parseRoster(): RosterRow[] {
  const py = read('tools/roster_check.py');
  const m = py.match(/R="""\n([\s\S]*?)"""/);
  if (!m) throw new Error('roster block not found in tools/roster_check.py');
  const rows: RosterRow[] = [];
  let section = '';
  let line = 0;
  for (const raw of m[1].trim().split('\n')) {
    if (raw.startsWith('#')) { section = TYPE_NAMES[raw.slice(1)] ?? raw.slice(1); continue; }
    line++;
    for (let part of raw.split(';')) {
      part = part.trim();
      const legendary = part.endsWith('*');
      part = part.replace(/[*\s]+$/, '');
      const [head, evo] = part.split(' <');
      const [name, badge, types] = head.split(' ');
      let from: string | null = null, method: string | null = null;
      if (evo) { const i = evo.indexOf(' '); from = evo.slice(0, i); method = evo.slice(i + 1); }
      rows.push({ name, badge: +badge, types: types.split('/').map(t => TYPE_NAMES[t]), from, method, legendary, section, line });
    }
  }
  return rows;
}

/** The docs' Markdown bold is not part of the game text; the UI bolds keywords itself. */
const plain = (s: string) => s.replace(/\*\*/g, '').trim();

interface TextRow { name: string; badge: number | null; from: string | null; types: string[]; atk: number; hp: number; text: string; file: string }

export function parseCardFiles(): TextRow[] {
  const out: TextRow[] = [];
  const files = readdirSync(join(root, 'docs')).filter(f => /^cards-.*\.md$/.test(f)).sort();
  const normal = /^\| \**([\w-]+)\** \| (\d) \| ([\w/]+) \| (\d+)\/(\d+) \| (.+) \|$/gm;
  const special = /^\| ([\w -]+?) \| ([\w-]+) ×3 \| ([\w/]+) \| (\d+)\/(\d+) \| (.+) \|$/gm;
  for (const f of files) {
    const txt = read(join('docs', f));
    for (const m of txt.matchAll(normal)) out.push({ name: m[1], badge: +m[2], from: null, types: m[3].split('/'), atk: +m[4], hp: +m[5], text: plain(m[6]), file: f });
    for (const m of txt.matchAll(special)) out.push({ name: m[1], badge: null, from: m[2], types: m[3].split('/'), atk: +m[4], hp: +m[5], text: plain(m[6]), file: f });
  }
  return out;
}

/** Tokens: never in the shop or the roster. `triple` is what three of them evolve into. */
export function parseTokens() {
  const re = /^\| ([\w-]+) \| token (\d)(?:, triple → (\w+))? \| (\w+) \| (\d+)\/(\d+) \| (.+) \|$/gm;
  return [...read('docs/cards-psychic-fighting-dark.md').matchAll(re)]
    .map(m => ({ name: m[1], badge: +m[2], triple: m[3] as string | undefined, type: m[4], atk: +m[5], hp: +m[6], text: plain(m[7]) }));
}

export function parseItems() {
  const txt = read('docs/items.md');
  const re = /^\| ([^|]+) \| (\d) \| (\w+) \| (\d) \| (.+) \|$/gm;
  return [...txt.matchAll(re)].map(m => {
    const kind = m[3] === 'Neutral' || m[3] === 'Evolution' ? m[3] : 'Type';
    const evolutions = kind === 'Evolution' ? [...m[5].matchAll(/([\w-]+) → ([\w-]+)/g)].map(e => ({ from: e[1], to: e[2] })) : undefined;
    return { name: m[1].trim(), badge: +m[2], kind, type: kind === 'Type' ? m[3] : null, cost: +m[4], text: plain(m[5]), ...(evolutions ? { evolutions } : {}) };
  });
}

export function parseTrainers() {
  const txt = read('docs/GDD.md');
  const re = /^\| \*\*(\w+)\*\* \(([^)]+)\) \| (Active · (\d)g|Passive|Start-of-game) \| \*([^*]+)\* \| (.+) \| (\d+) \|$/gm;
  return [...txt.matchAll(re)].map(m => {
    const tag = m[2];
    const postMvp = tag.includes('post-MVP');
    const t = tag.replace(/, .*$/, '');
    const type = ['Neutral'].includes(t) ? null : t;
    const kind = m[3].startsWith('Active') ? 'active' : m[3] === 'Passive' ? 'passive' : 'start';
    return { name: m[1], type, kind, cost: m[4] ? +m[4] : 0, power: m[5].trim(), text: plain(m[6]), armor: +m[7], mvp: !postMvp };
  });
}

export function buildData() {
  const roster = parseRoster();
  const texts = parseCardFiles();
  const byName = new Map(texts.map(t => [t.name, t]));
  const errors: string[] = [];

  const cards = roster.map(r => {
    const t = byName.get(r.name);
    if (!t) { errors.push(`${r.name}: no card text`); return null; }
    if (t.badge !== r.badge) errors.push(`${r.name}: badge ${t.badge} vs roster ${r.badge}`);
    if ([...t.types].sort().join() !== [...r.types].sort().join()) errors.push(`${r.name}: types ${t.types} vs roster ${r.types}`);
    if (!(r.name in DEX)) errors.push(`${r.name}: no dex number`);
    const evolutions = roster.filter(x => x.from === r.name).map(x => ({ to: x.name, method: x.method === 'T' ? 'triple' : x.method! }));
    return {
      name: r.name, badge: r.badge, types: r.types, atk: t.atk, hp: t.hp, text: t.text,
      dex: DEX[r.name], legendary: r.legendary, section: r.section, line: r.line,
      from: r.from, method: r.method === null ? null : r.method === 'T' ? 'triple' : r.method,
      evolutions, token: false as boolean, special: false as boolean, specialFrom: null as string | null,
    };
  }).filter(<T>(x: T | null): x is T => x !== null);

  for (const t of texts.filter(t => t.from)) {
    const base = cards.find(c => c.name === t.from);
    if (!base) { errors.push(`${t.name}: base ${t.from} missing`); continue; }
    if (!(t.name in DEX)) errors.push(`${t.name}: no dex number`);
    cards.push({
      name: t.name, badge: base.badge, types: t.types, atk: t.atk, hp: t.hp, text: t.text,
      dex: DEX[t.name], legendary: base.legendary, section: base.section, line: base.line,
      from: t.from, method: 'special', evolutions: [], token: false, special: true, specialFrom: t.from,
    });
  }
  for (const t of texts) if (!t.from && !roster.some(r => r.name === t.name)) errors.push(`${t.name}: in card files but not in roster`);

  const tokens = parseTokens();
  for (const t of tokens) {
    const from = tokens.find(x => x.triple === t.name)?.name ?? null;
    cards.push({
      name: t.name, badge: t.badge, types: [t.type], atk: t.atk, hp: t.hp, text: t.text, dex: DEX[t.name], legendary: false,
      section: t.type, line: 0, from, method: from ? 'triple' : null,
      evolutions: t.triple ? [{ to: t.triple, method: 'triple' }] : [], token: true, special: false, specialFrom: null,
    });
  }

  const items = parseItems();
  const trainers = parseTrainers();
  if (errors.length) throw new Error('Data build failed:\n' + errors.join('\n'));
  return { cards, items, trainers };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { cards, items, trainers } = buildData();
  const w = (f: string, d: unknown) => writeFileSync(join(root, 'src/data', f), JSON.stringify(d, null, 1) + '\n');
  w('cards.json', cards);
  w('items.json', items);
  w('trainers.json', trainers);
  console.log(`cards: ${cards.length} (${cards.filter(c => c.special).length} special forms), items: ${items.length}, trainers: ${trainers.length} (${trainers.filter(t => t.mvp).length} MVP)`);
}
