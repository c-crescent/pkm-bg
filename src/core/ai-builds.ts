/**
 * The AI's builds (docs/ai-plan.md, "Builds"). Each build has core slots: a slot is filled by any one of its
 * cards, and a card's earlier stages count toward it (Darumaka toward Darmanitan). Helpers aren't needed for the
 * build, but the AI values them once it leans toward it. `many` are core cards worth several copies.
 */
import { card, isCard } from './data';
import type { PType, Unit } from './types';

export interface Build {
  id: string;
  type: PType;
  core: string[][];
  helpers: string[];
  many?: string[];
  /** Taken only when this holds (Bucks: at least 3 Deerling early). */
  gate?: (owned: Unit[]) => boolean;
}

/** Cheap items that set off Charizard, Ho-Oh and Lilligant, and items that pay for themselves. */
const CHEAP_ITEMS = ['Potion', 'X Attack', 'Poffin', 'Poké Doll', 'Poké Toy', 'Pearl', 'Relic Coin', 'Pay Day', 'Explorer Kit', 'Coin Case'];
const HAND_ITEMS = ['Shellder', 'Snorlax', 'Dire Hit', 'Pyroar', 'Darkrai', 'Tauros', 'Mystery Gift', 'Meowth', 'Delibird', 'Litleo'];
const WATER_ECONOMY = ['Drampa', 'Shellder', 'Snorlax', 'Litleo', 'Tauros', 'Riolu', 'Petilil', 'Premier Ball', 'Relicanth', 'Delibird', 'Meowth',
  'Pearl', 'Relic Coin', 'Pay Day', 'Explorer Kit', 'Coin Case'];
export const DEERLING = ['Deerling (Summer Form)', 'Deerling (Winter Form)'];

export const BUILDS: Build[] = [
  // ── Fire ──
  { id: 'blast', type: 'Fire', core: [['Volcarona'], ['Blacephalon'], ['Darmanitan']],
    helpers: ['Ditto', 'Houndour', 'Houndoom', 'Charmander', 'Vulpix', 'Oricorio (Baile Style)', 'Pyroar', 'Type: Null', 'Dusk Ball', 'Torkoal',
      'Scope Lens', 'Cyclizar', 'Cloyster'] },
  { id: 'selfburn', type: 'Fire', core: [['Vulpix', 'Ninetales'], ['Charizard'], ['Charmeleon'], ['Numel', 'Heatmor', 'Scovillain', 'Larvesta', 'Ho-Oh']],
    helpers: ['Camerupt', 'Charmander', 'Torkoal', 'Volcanion', 'Reshiram', "Farfetch'd", 'Rotom', 'Castform', 'Drampa', 'Lava Cookie', ...CHEAP_ITEMS, ...HAND_ITEMS] },
  { id: 'martbuff', type: 'Fire', core: [['Larvesta'], ['Pyroar'], ['Ho-Oh']],
    helpers: ['Oricorio (Baile Style)', 'Honey', 'Reshiram', 'Jungle Healing', 'Pokéblock', 'Nature Power', 'Zarude', 'Numel', 'Heatmor', 'Scovillain',
      'Lava Cookie', 'Castform', 'Ditto', 'Drampa', 'Poké Radar', ...CHEAP_ITEMS, ...HAND_ITEMS] },
  // ── Water ──
  { id: 'tide', type: 'Water', core: [['Tapu Fini'], ['Kyogre'], ['Greninja']],
    helpers: ['Croconaw', 'Alomomola', 'Cloyster', 'Froakie', 'Frogadier', 'Ditto', 'Drampa', 'Quaxwell', 'Lapras'] },
  { id: 'palkia', type: 'Water', core: [['Palkia']], many: ['Palkia'],
    helpers: ['Quaquaval', 'Froakie', 'Totodile', 'Quaxly', 'Scope Lens', 'Friend Ball', 'Poké Flute', ...WATER_ECONOMY] },
  { id: 'wishiwashi', type: 'Water', core: [['Wishiwashi'], ['Ditto']], many: ['Wishiwashi'],
    helpers: ['Alomomola', 'Froakie', 'Dusk Ball', 'Palkia', ...WATER_ECONOMY] },
  // ── Grass ──
  { id: 'bucks', type: 'Grass', core: [DEERLING, ['Sawsbuck'], ['Petilil']], many: [...DEERLING, 'Sawsbuck'],
    gate: owned => owned.filter(u => [...DEERLING, 'Sawsbuck'].includes(u.card)).length >= 3,
    helpers: ['Weather Ball', 'Poké Flute', 'Friend Ball', 'Poké Radar', 'Hawlucha', 'Charmeleon', 'Ivysaur', 'Sunflora', 'Type: Null'] },
  { id: 'surge', type: 'Grass', core: [['Venusaur']],
    helpers: ['Celebi', 'Comfey', 'Ferrothorn', 'Sunflora', 'Weather Ball', 'Drampa', 'Ivysaur', 'Bulbasaur', 'Ogerpon', 'Capsakid', 'Maractus'] },
  { id: 'shopbuff', type: 'Grass', core: [['Shaymin'], ['Lilligant']],
    helpers: ['Ferroseed', 'Dhelmise', 'Capsakid', 'Indeedee', 'Miracle Seed', 'Honey', 'Oricorio (Baile Style)', 'Jungle Healing', 'Zarude', 'Pokéblock',
      'Nature Power', 'Big Root', 'Scovillain', 'Poké Flute', 'Petilil', 'Poké Radar', ...CHEAP_ITEMS] },
  // ── Fighting ── (each Toxicroak combo counts on its own)
  { id: 'gems-okidogi', type: 'Fighting', core: [['Toxicroak'], ['Okidogi']],
    helpers: ['Machamp', 'Machop', 'Machoke', 'Gurdurr', 'Conkeldurr', 'Primeape', 'Marshadow', 'Mienshao', 'Ditto', 'Kyogre', 'Lucario', 'Miltank', 'Annihilape'] },
  { id: 'gems-annihilape', type: 'Fighting', core: [['Toxicroak'], ['Annihilape']],
    helpers: ['Machamp', 'Machop', 'Machoke', 'Gurdurr', 'Conkeldurr', 'Primeape', 'Marshadow', 'Tapu Fini', 'Yveltal', 'Quaxwell', 'Mienshao', 'Kyogre',
      'Lucario', 'Miltank', 'Okidogi'] },
  { id: 'lucario', type: 'Fighting', core: [['Lucario'], ['Oranguru']], many: ['Lucario'],
    helpers: ['Iron Hands', 'Riolu', 'Hawlucha', 'Mankey', 'Machoke', 'Miltank', 'Gurdurr', 'Virizion', 'Expert Belt', 'Drampa', 'Timburr', 'Feraligatr', 'Throh'] },
  // ── Dark ──
  { id: 'overflow', type: 'Dark', core: [['Giratina'], ['Ditto'], ['Houndoom', 'Houndstone', 'Hoopa', 'Aegislash', 'Mienshao']],
    helpers: ['Doublade', 'Haunter', 'Hoopa', 'Honedge', 'Houndour', 'Houndoom', 'Houndstone', 'Aegislash', 'Mienshao'] },
  { id: 'attack', type: 'Dark', core: [['Absol'], ['Honchkrow']],
    helpers: ['Houndour', 'Houndoom', 'Houndstone', 'Hoopa', 'Yveltal', 'Honedge', 'Haunter', 'Gengar', 'Rotom', 'X Attack', 'Dire Hit', 'Thick Club', 'Ditto',
      'Spiritomb', 'Spinda'] },
  { id: 'eternal', type: 'Dark', core: [['Alolan Rattata'], ['Hoopa'], ['Aegislash']], many: ['Alolan Rattata'],
    helpers: ['Ditto', 'Haunter', 'Doublade', 'Giratina'] },
];

/** What every board of a type values, whatever its build (docs/ai-plan.md). */
export const TYPE_HELPERS: Partial<Record<PType, string[]>> = {
  Water: ['Froakie', 'Frogadier', 'Totodile', 'Croconaw', 'Feraligatr', 'Quaxly', 'Quaxwell', 'Quaquaval', 'Wailmer', 'Wailord', 'Shellder', 'Cloyster',
    'Relicanth', 'Alomomola', 'Lapras', 'Delibird', 'Meowth', 'Oranguru'],
  Grass: ['Maractus', 'Tropius'],
  Fighting: ['Timburr', 'Mankey', 'Croagunk', 'Conkeldurr', 'Koraidon', 'Passimian'],
};

/** The stages before a card, nearest first (Darmanitan: Darumaka). */
export function earlier(name: string): string[] {
  const out: string[] = [];
  for (let c = isCard(name) ? card(name).from : null; c; c = card(c).from) out.push(c);
  return out;
}

/** How far a slot is filled: 1 with the card; an earlier stage counts less the further back it is, more with copies. */
function slotFill(slot: string[], owned: Unit[]): number {
  let best = 0;
  for (const name of slot) {
    if (owned.some(u => u.card === name)) return 1;
    earlier(name).forEach((pre, d) => {
      const n = owned.filter(u => u.card === pre).length;
      if (n) best = Math.max(best, Math.min(0.9, 1 / (d + 2) + 0.15 * (n - 1)));
    });
  }
  return best;
}

export interface BuildState { build: Build; progress: number; done: boolean }

/** Every build's progress for this player, furthest first. */
export function buildStates(owned: Unit[]): BuildState[] {
  return BUILDS.filter(b => !b.gate || b.gate(owned)).map(build => {
    const fills = build.core.map(s => slotFill(s, owned));
    return { build, progress: fills.reduce((a, b) => a + b, 0) / fills.length, done: fills.every(f => f === 1) };
  }).sort((a, b) => Number(b.done) - Number(a.done) || b.progress - a.progress);
}

/** Every card that fills a core slot of this build, earlier stages included. */
export function coreCards(b: Build): Set<string> {
  return new Set(b.core.flat().flatMap(n => [n, ...earlier(n)]));
}
