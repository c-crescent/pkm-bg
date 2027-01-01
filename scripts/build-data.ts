/**
 * Builds the game's data files from the design docs, so the docs stay the source of truth.
 *   - Cards (badge, stats, text, lines, types, lobby): docs/types-bg.md
 *   - Items: docs/items.md
 *   - Trainers: docs/GDD.md §4.1
 *   - Trinkets: docs/trinkets.md
 * Run: npm run data   (writes src/data/*.json). tests/data.test.ts fails if the JSON is out of date.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

/** National Dex / PokeAPI sprite ids. */
export const DEX: Record<string, number> = {
  Munchlax: 446, Chatot: 441, Smeargle: 235, Kecleon: 352, 'Type: Null': 772, Silvally: 773, Zangoose: 335, Snorlax: 143, "Farfetch'd": 83,
  Kangaskhan: 115, Spinda: 327, Meowth: 52, Indeedee: 876, Miltank: 241, Cyclizar: 967, Drampa: 780, Terapagos: 1024, Castform: 351, Komala: 775,
  Ditto: 132, Bouffalant: 626, Oranguru: 765, Tauros: 128, Regigigas: 486,
  Charmander: 4, Litleo: 667, Vulpix: 37, Numel: 322, Darumaka: 554, Charmeleon: 5, Darmanitan: 555, Camerupt: 323,
  Heatmor: 631, Ninetales: 38, Pyroar: 668, Torkoal: 324, Scovillain: 952, Blacephalon: 806, 'Oricorio (Baile Style)': 741,
  Charizard: 6, Larvesta: 636, Volcanion: 721, Volcarona: 637, 'Ho-Oh': 250, Reshiram: 643,
  Froakie: 656, Totodile: 158, Quaxly: 912, Shellder: 90, Wailmer: 320, Frogadier: 657, Croconaw: 159, Quaxwell: 913,
  Psyduck: 54, Feraligatr: 160, Wailord: 321, Delibird: 225, Golduck: 55, Alomomola: 594, Quaquaval: 914, Cloyster: 91,
  Wishiwashi: 746, Kyogre: 382, Greninja: 658, 'Tapu Fini': 788, Suicune: 245,
  Bulbasaur: 1, Capsakid: 951, 'Deerling (Summer Form)': 585, 'Deerling (Winter Form)': 585, Sunflora: 192, Ivysaur: 2,
  Ferroseed: 597, Maractus: 556, Kartana: 798, Sawsbuck: 586, Tropius: 357, Petilil: 548, Comfey: 764, Lilligant: 549,
  Zarude: 893, Ferrothorn: 598, Celebi: 251, Venusaur: 3, 'Tapu Bulu': 787, Ogerpon: 1017,
  Machop: 66, Riolu: 447, Machoke: 67, Timburr: 532, Mienshao: 620, Mankey: 56, Croagunk: 453, Passimian: 766,
  Hawlucha: 701, Machamp: 68, Gurdurr: 533, Lucario: 448, Throh: 538, 'Iron Hands': 992, Conkeldurr: 534, Primeape: 57,
  Okidogi: 1014, Virizion: 640, Annihilape: 979, Toxicroak: 454, Buzzwole: 794,
  Houndour: 228, Gastly: 92, Honedge: 679, Murkrow: 198, 'Alolan Rattata': 10091, Houndoom: 229, Haunter: 93,
  Houndstone: 972, Dhelmise: 781, Doublade: 680, Spiritomb: 442, Rotom: 479, Absol: 359, Marshadow: 802, Aegislash: 681,
  Honchkrow: 430, Darkrai: 491, Hoopa: 720, Gengar: 94, Spectrier: 897, Yveltal: 717,
  Minior: 10136, Doduo: 84, Swablu: 333, Rookidee: 821, Wingull: 278, Corvisquire: 822, Cramorant: 845, Noibat: 714, Drifloon: 425,
  Dodrio: 85, Rufflet: 627, Altaria: 334, Squawkabilly: 931, Flamigo: 973, Pelipper: 279, Bombirdier: 962, Corviknight: 823, Drifblim: 426,
  Tornadus: 641, Braviary: 628, Noivern: 715,
  Elekid: 239, Electabuzz: 125, Electivire: 466, Shinx: 403, Luxio: 404, Luxray: 405, Pichu: 172, Pikachu: 25, Raichu: 26,
  Mareep: 179, Flaaffy: 180, Ampharos: 181, Tadbulb: 938, Bellibolt: 939, Yamper: 835, Boltund: 836, Pincurchin: 871, Morpeko: 877,
  'Tapu Koko': 785, Raikou: 243, Xurkitree: 796, Audino: 531,
  Dunsparce: 206,
  Kricketot: 401, Kricketune: 402, Combee: 415, Vespiquen: 416, Nincada: 290, Ninjask: 291, Grubbin: 736, Charjabug: 737, Vikavolt: 738,
  Weedle: 13, Kakuna: 14, Beedrill: 15, Shelmet: 616, Accelgor: 617, Sizzlipede: 850, Centiskorch: 851, Wimpod: 767, Golisopod: 768,
  Heracross: 214, Volbeat: 313, Pinsir: 127, Rellor: 953, Rabsca: 954, Pheromosa: 795, 'Slither Wing': 988,
  Bagon: 371, Shelgon: 372, Salamence: 373, Gible: 443, Gabite: 444, Garchomp: 445, Dratini: 147, Dragonair: 148, Dragonite: 149,
  Deino: 633, Zweilous: 634, Hydreigon: 635, Tyrunt: 696, Tyrantrum: 697, Druddigon: 621, Dracozolt: 880, Tatsugiri: 978, Zygarde: 718,
  Dracovish: 882,
  Sunkern: 191, Mienfoo: 619, Zubat: 41, Ekans: 23, Greavard: 971,
  Applin: 840, Flapple: 841, Appletun: 842, Dipplin: 1011, Hydrapple: 1019,
  Victini: 494, Manaphy: 490, Shaymin: 492, Keldeo: 647, Pecharunt: 1025, Lugia: 249, Zeraora: 807, Genesect: 649, Rayquaza: 384, Meloetta: 648,
  Magearna: 801, Falinks: 870,
  Klink: 599, Klang: 600, Klinklang: 601, Magnemite: 81, Magneton: 82, Magnezone: 462, Durant: 632, Beldum: 374, Metang: 375, Metagross: 376,
  Tinkatink: 957, Tinkatuff: 958, Tinkaton: 959, Klefki: 707, Varoom: 965, Revavroom: 966, Orthworm: 968, Registeel: 379, Porygon: 137, Ursaluna: 901, Stantler: 234,
  Ralts: 280, Kirlia: 281, Gardevoir: 282, Abra: 63, Kadabra: 64, Alakazam: 65, Inkay: 686, Malamar: 687, Girafarig: 203, Farigiraf: 981,
  Elgyem: 605, Beheeyem: 606, Veluza: 976, Sigilyph: 561, Gothita: 574, Gothorita: 575, Cosmog: 789, Cosmoem: 790, Solosis: 577, Duosion: 578,
  Reuniclus: 579, Mewtwo: 150, Mew: 151, Unown: 201,
  Diglett: 50, Dugtrio: 51, Baltoy: 343, Claydol: 344, Drilbur: 529, Excadrill: 530, Cubone: 104, Marowak: 105, Onix: 95, Steelix: 208,
  Golett: 622, Golurk: 623, Lunatone: 337, Solrock: 338, Relicanth: 369, Groudon: 383, Runerigus: 867, Diancie: 719, Arceus: 493,
  'Paldean Wooper': 10253,
  Kabuto: 140, Kabutops: 141, Cranidos: 408, Rampardos: 409, Shieldon: 410, Bastiodon: 411, Aerodactyl: 142,
  // Fossils are items: below 0 is a PokeAPI item id (src/ui/sprites.ts has their files).
  'Dome Fossil': -102, 'Old Amber': -103, 'Armor Fossil': -104, 'Skull Fossil': -105,
  Zacian: 10188, Zamazenta: 10189, // Their Crowned forms.
};

/** Legendary, mythical and paradox Pokémon. */
const LEGENDARY = new Set([
  'Regigigas', 'Volcanion', 'Ho-Oh', 'Reshiram', 'Blacephalon', 'Kyogre', 'Tapu Fini', 'Suicune', 'Kartana', 'Zarude', 'Celebi',
  'Tapu Bulu', 'Ogerpon', 'Iron Hands', 'Okidogi', 'Virizion', 'Buzzwole', 'Marshadow', 'Darkrai', 'Hoopa', 'Spectrier', 'Yveltal', 'Tornadus',
  'Raikou', 'Tapu Koko', 'Xurkitree', 'Pheromosa', 'Slither Wing', 'Zygarde', 'Terapagos',
  'Victini', 'Manaphy', 'Shaymin', 'Keldeo', 'Pecharunt', 'Lugia', 'Zeraora', 'Genesect', 'Rayquaza', 'Meloetta', 'Magearna',
  'Zamazenta', 'Zacian', 'Registeel', 'Cosmog', 'Cosmoem', 'Mewtwo', 'Mew', 'Groudon', 'Diancie', 'Arceus',
]);

/**
 * Tokens (types-bg.md, Decided 8 and each type's Token notes): never in the Mart, only from effects.
 * `triple` is what three of them evolve into; Zubat has none, so 3 Zubat make a Shiny Zubat (Solosis can't be tripled at all: `single` in effects.ts). `badge`: 1 unless given
 * (the Chromadrakes are Badge 3, as their legacy Tier 3 originals). The Fossil Pokémon are here too: only a fossil gives them (Revive).
 */
const TOKENS: { name: string; section: string; atk: number; hp: number; text: string; triple: string | null; badge?: number }[] = [
  { name: 'Sunkern', section: 'Grass', atk: 3, hp: 3, text: '', triple: 'Sunflora' },
  { name: 'Mienfoo', section: 'Fighting', atk: 1, hp: 1, text: 'Taunt.', triple: 'Mienshao' },
  { name: 'Falinks', section: 'Fighting', atk: 13, hp: 17, text: '', triple: null },
  { name: 'Zubat', section: 'Dark', atk: 1, hp: 1, text: '', triple: null },
  { name: 'Ekans', section: 'Dark', atk: 2, hp: 3, text: 'Toxic.', triple: null },
  { name: 'Greavard', section: 'Dark', atk: 2, hp: 1, text: 'Sturdy.', triple: 'Houndstone' },
  { name: 'Kricketot', section: 'Bug', atk: 1, hp: 1, text: '', triple: 'Kricketune' },
  { name: 'Combee', section: 'Bug', atk: 0, hp: 1, text: 'Taunt.', triple: 'Vespiquen' },
  { name: 'Weedle', section: 'Bug', atk: 2, hp: 2, text: 'Taunt.', triple: 'Kakuna' },
  { name: 'Rellor', section: 'Bug', atk: 2, hp: 2, text: '', triple: 'Rabsca' },
  { name: 'Klink', section: 'Steel', atk: 1, hp: 1, text: '', triple: 'Klang' },
  { name: 'Unown', section: 'Psychic', atk: 1, hp: 1, text: '', triple: null },
  { name: 'Solosis', section: 'Psychic', atk: 2, hp: 1, text: 'Teleport: give your Pokémon and Emissary +2/+1. Improve your future Solosis.', triple: null },
  { name: 'Paldean Wooper', section: 'Ground', atk: 2, hp: 2, text: 'Toxic.', triple: null },
  { name: 'Hydrapple', section: 'Dragon', atk: 4, hp: 6, text: 'Debut: your Mart items give an extra +1 HP for the rest of the game.', triple: null, badge: 3 },
  { name: 'Dipplin', section: 'Dragon', atk: 4, hp: 4, text: 'Debut: get a random ₽2 Mart item.', triple: null, badge: 3 },
  { name: 'Flapple', section: 'Dragon', atk: 5, hp: 3, text: 'Debut: give your other Dragons +3/+1.', triple: null, badge: 3 },
  { name: 'Appletun', section: 'Dragon', atk: 3, hp: 5, text: 'Debut: give your other Dragons +1/+3.', triple: null, badge: 3 },
  { name: 'Applin', section: 'Dragon', atk: 6, hp: 4, text: 'Debut: your Mart items give an extra +1 Atk for the rest of the game.', triple: null, badge: 3 },
  { name: 'Kabuto', section: 'Ground', atk: 4, hp: 5, text: 'Charge: gain +2/+1 permanently.', triple: 'Kabutops', badge: 2 },
  { name: 'Kabutops', section: 'Ground', atk: 10, hp: 10, text: 'Double Hit. Charge: give your Pokémon +3/+3 permanently.', triple: null, badge: 4 },
  { name: 'Cranidos', section: 'Ground', atk: 7, hp: 4, text: 'Debut: give a friendly Pokémon +4 Atk.', triple: 'Rampardos', badge: 3 },
  { name: 'Rampardos', section: 'Ground', atk: 24, hp: 12, text: 'Moxie: give your Pokémon +6 Atk permanently.', triple: null, badge: 5 },
  { name: 'Shieldon', section: 'Ground', atk: 5, hp: 14, text: 'Taunt. Resilient.', triple: 'Bastiodon', badge: 4 },
  { name: 'Bastiodon', section: 'Ground', atk: 12, hp: 30, text: 'Taunt. Resilient. Whenever this is attacked, give your other Pokémon +3/+3 permanently.', triple: null, badge: 6 },
  { name: 'Aerodactyl', section: 'Ground', atk: 10, hp: 8, text: "Stalwart. Prankster: attack immediately. Has +5/+5 for each Fossil you've Revived this game.", triple: null, badge: 5 },
];

/** `Badge 7` holds one card of each type, and a second Normal one (docs/types-bg.md): each one's section is its type. */
const SECTIONS = ['Normal', 'Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Flying', 'Electric', 'Bug', 'Dragon', 'Steel', 'Psychic', 'Ground', 'Badge 7'];
/** What a Clay card's types are: every one, Ground first (its section and its look). */
const CLAY = ['Ground', 'Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Flying', 'Electric', 'Bug', 'Dragon', 'Steel', 'Psychic', 'Normal'];

/** The docs' Markdown bold is not part of the game text; the UI bolds keywords itself. */
const plain = (s: string) => s.replace(/\*\*/g, '').trim();

interface Row { name: string; badge: number; atk: number; hp: number; text: string; lobby: string | null; section: string }

/** Each type's section of types-bg.md: its card table, its Lines and its Types. */
export function parseTypesDoc() {
  const txt = read('docs/types-bg.md');
  const parts = txt.split(/^## /m);
  const rows: Row[] = [];
  const lines: { section: string; chain: string[] }[] = [];
  const types = new Map<string, string[]>();
  for (const section of SECTIONS) {
    const body = parts.find(p => p.startsWith(`${section} (`));
    if (!body) throw new Error(`types-bg.md: no ${section} section`);
    for (const m of body.matchAll(/^\| (\d) \| ([^|]+?) \| (\d+)\/(\d+) \| (.+?) \| (.+?) \|$/gm)) {
      const lobby = m[6].match(/Only when (\w+) is in the lobby/)?.[1] ?? null;
      rows.push({ name: m[2].trim(), badge: +m[1], atk: +m[3], hp: +m[4], text: plain(m[5]), lobby, section });
    }
    const ln = body.match(/^\*\*Lines:\*\* (.+)$/m);
    if (ln) {
      const first = ln[1].split(/\. (?=[A-Z])/)[0];
      for (const chain of first.split('; ')) {
        const names = chain.split(' → ').map(n => n.replace(/ \(token\)$/, '').trim());
        if (names[0] === 'Deerling (Summer or Winter Form)') {
          lines.push({ section, chain: ['Deerling (Summer Form)', ...names.slice(1)] });
          lines.push({ section, chain: ['Deerling (Winter Form)', ...names.slice(1)] });
        } else lines.push({ section, chain: names });
      }
    }
    const ty = body.match(/^\*\*Types:\*\* (.+)$/m);
    if (ty) {
      const list = ty[1].split(/\. The rest/)[0];
      for (const m of list.matchAll(/([A-Z][\w'’ ()-]*?) ((?:Fire|Water|Grass|Psychic|Fighting|Dark|Normal|Dragon|Flying|Ground|Electric|Bug|Steel|Clay)(?:\/\w+)?)(?: \([^)]*\))?(?:, |$)/g)) {
        types.set(m[1].trim(), m[2] === 'Clay' ? CLAY : m[2].split('/'));
      }
    }
  }
  return { rows, lines, types };
}

export function parseItems() {
  const txt = read('docs/items.md');
  const re = /^\| ([^|]+) \| (\d) \| (\w+) \| (\d) \| (.+) \|$/gm;
  return [...txt.matchAll(re)].map(m => {
    const kind = m[3] === 'Neutral' || m[3] === 'Effect' ? m[3] : 'Type';
    return { name: m[1].trim(), badge: +m[2], kind, type: kind === 'Type' ? m[3] : null, cost: +m[4], text: plain(m[5]) };
  });
}

/** The Lesser and Greater tables. Every row has to be readable, so a typo can't drop a trinket. */
export function parseTrinkets() {
  return (['Lesser', 'Greater'] as const).flatMap(size => {
    const body = read('docs/trinkets.md').match(new RegExp(`^### ${size}\\n([\\s\\S]*?)(?=^#|^---|(?![\\s\\S]))`, 'm'))?.[1];
    if (!body) throw new Error(`trinkets.md: no ${size} section`);
    return body.split('\n').filter(l => /^\|(?!---| Trinket \|)/.test(l)).map(l => {
      const m = l.match(/^\| ([^|]+) \| (\w+) \| (\d) \| ([^|]+) \| [^|]+ \|$/); // The last is the Battlegrounds trinket it copies.
      if (!m) throw new Error(`trinkets.md: can't read "${l}"`);
      const name = m[1].trim();
      return { id: `${name} (${size})`, name, size, type: m[2] === 'Neutral' ? null : m[2], cost: +m[3], text: plain(m[4]) };
    });
  });
}

export function parseTrainers() {
  const txt = read('docs/GDD.md');
  const re = /^\| \*\*(\w+)\*\* \(([^)]+)\) \| (Active · (\d+)g|Passive|Start-of-game) \| \*([^*]+)\* \| (.+) \| (\d+) \|$/gm;
  return [...txt.matchAll(re)].map(m => {
    const tag = m[2];
    const postMvp = tag.includes('post-MVP');
    const t = tag.replace(/, .*$/, '');
    const type = ['Neutral'].includes(t) ? null : t;
    const kind = m[3].startsWith('Active') ? 'active' : m[3] === 'Passive' ? 'passive' : 'start';
    return { name: m[1], type, kind, cost: m[4] ? +m[4] : 0, skill: m[5].trim(), text: plain(m[6]), armor: +m[7], mvp: !postMvp };
  });
}

export function buildData() {
  const { rows, lines, types } = parseTypesDoc();
  const errors: string[] = [];
  const seen = new Map<string, Row>();
  for (const r of rows) {
    const prev = seen.get(r.name);
    if (prev && (prev.badge !== r.badge || prev.atk !== r.atk || prev.hp !== r.hp || prev.text !== r.text)) errors.push(`${r.name}: listed twice with different cards`);
    // A card in two lists (Scovillain) belongs to the later one, where its line is.
    seen.set(r.name, r);
  }
  const all = [...seen.values()];
  const from = new Map<string, string>();
  const familyOf = new Map<string, number>();
  lines.forEach((l, i) => {
    for (let k = 0; k < l.chain.length; k++) {
      if (k > 0 && !from.has(l.chain[k])) from.set(l.chain[k], l.chain[k - 1]);
      if (!familyOf.has(l.chain[k])) familyOf.set(l.chain[k], i + 1);
    }
  });
  const evolutionsOf = (name: string) => [...new Set(lines.flatMap(l => { const i = l.chain.indexOf(name); return i >= 0 && i < l.chain.length - 1 ? [l.chain[i + 1]] : []; }))]
    .map(to => ({ to, method: 'triple' }));
  /** "Revive (1): Kabuto." */
  const fossil = (text: string) => { const m = text.match(/^Revive \((\d)\): (.+)\.$/); return m ? { fossil: { into: m[2], turns: +m[1] } } : {}; };
  let solo = 1000;
  const typesFor = (name: string, section: string) => types.get(name) ?? [section];

  // A Badge 7 card's section is its type.
  for (const r of all) if (r.section === 'Badge 7') r.section = types.get(r.name)?.[0] ?? 'Badge 7';
  const cards = all.map(r => {
    if (!(r.name in DEX)) errors.push(`${r.name}: no dex number`);
    const t = typesFor(r.name, r.section);
    if (!t.includes(r.section)) errors.push(`${r.name}: not ${r.section}`);
    return {
      name: r.name, badge: r.badge, types: t, atk: r.atk, hp: r.hp, text: r.text,
      dex: DEX[r.name], legendary: LEGENDARY.has(r.name), section: r.section, line: familyOf.get(r.name) ?? solo++,
      from: from.get(r.name) ?? null, method: from.has(r.name) ? 'triple' : null,
      evolutions: evolutionsOf(r.name), token: false as boolean, special: false as boolean, specialFrom: null as string | null,
      // A Clay card counts as types that may be in without Ground, but it comes with Ground only.
      lobby: t === CLAY ? 'Ground' : r.lobby, ...(t === CLAY ? { clay: true } : {}), ...fossil(r.text),
    };
  });
  for (const t of TOKENS) {
    const types = typesFor(t.name, t.section);
    cards.push({
      name: t.name, badge: t.badge ?? 1, types, atk: t.atk, hp: t.hp, text: t.text, dex: DEX[t.name], legendary: false,
      section: t.section, line: familyOf.get(t.name) ?? solo++, from: null, method: null,
      evolutions: t.triple ? [{ to: t.triple, method: 'triple' }] : [], token: true, special: false, specialFrom: null,
      lobby: types === CLAY ? 'Ground' : null, ...(types === CLAY ? { clay: true } : {}),
    });
  }
  const names = new Set(cards.map(c => c.name));
  for (const l of lines) for (const n of l.chain) if (!names.has(n)) errors.push(`Lines: unknown card ${n}`);
  for (const n of types.keys()) if (!names.has(n)) errors.push(`Types: unknown card ${n}`);

  const items = parseItems();
  const trainers = parseTrainers();
  const trinkets = parseTrinkets();
  trinkets.forEach((t, i) => {
    if (t.type && (t.type === 'Normal' || !SECTIONS.includes(t.type))) errors.push(`${t.id}: unknown type ${t.type}`);
    if (trinkets.findIndex(x => x.id === t.id) < i) errors.push(`${t.id}: listed twice`);
  });
  for (const c of cards) if ('fossil' in c && !names.has((c as { fossil: { into: string } }).fossil.into)) errors.push(`${c.name}: revives into an unknown card`);
  if (errors.length) throw new Error('Data build failed:\n' + errors.join('\n'));
  return { cards, items, trainers, trinkets };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { cards, items, trainers, trinkets } = buildData();
  const w = (f: string, d: unknown) => writeFileSync(join(root, 'src/data', f), JSON.stringify(d, null, 1) + '\n');
  w('cards.json', cards);
  w('items.json', items);
  w('trainers.json', trainers);
  w('trinkets.json', trinkets);
  console.log(`cards: ${cards.length} (${cards.filter(c => c.token).length} tokens), items: ${items.length}, trainers: ${trainers.length} (${trainers.filter(t => t.mvp).length} MVP), trinkets: ${trinkets.length}`);
}
