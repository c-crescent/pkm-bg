/**
 * Which trinket a bot buys (docs/trinkets.md): what each is worth on its field, less its price. A first pass by judgement: no games have been played to tune it.
 */
import { card, trinket } from './data';
import { eachTypePicks } from './effects';
import type { Game } from './game';
import type { Player } from './types';
import { hasTrigger, isType } from './units';

/** What ₽1 is worth, in the points below. A point is about +1/+1 on one Pokémon by the end. */
const PRICE = 3;
/** Worth on any field, and for each Pokémon there of the trinket's type. */
const WORTH: Record<string, [flat: number, each: number]> = {
  'Book of Medivh (Lesser)': [28, 0], 'Goblin Wallet (Lesser)': [24, 0], 'Explorer\'s Binoculars (Lesser)': [22, 0], 'Innkeeper\'s Hearth (Lesser)': [16, 0],
  'Reflective Pendant (Lesser)': [34, 0], 'Transcribing Typewriter (Lesser)': [14, 0],
  'Consuming Claw (Lesser)': [0, 9], 'Lorewalker Scroll (Lesser)': [10, 7], 'Nomi Sticker (Lesser)': [0, 9], 'Great Boar Sticker (Lesser)': [8, 8], 'Enigmatic Headstone (Lesser)': [0, 8],
  'Booty Bay Brew (Lesser)': [0, 12], 'Nerglish Phrasebook (Lesser)': [22, 3], 'Mama Bear Sticker (Lesser)': [0, 10], 'Dragonwing Glider (Lesser)': [0, 12],
  'Scraper Sticker (Lesser)': [8, 8], 'Corrupted Baton (Lesser)': [0, 9], 'Lockbox Portrait (Lesser)': [30, 2],
  'Bob\'s Tip Jar (Greater)': [40, 0], 'Guiding Candle (Greater)': [36, 0], 'Portable Factory (Greater)': [38, 0], 'Weighted Gauntlet (Greater)': [0, 0],
  'Pagle\'s Fishing Rod (Greater)': [55, 0], 'Warband Whistle (Greater)': [12, 0],
  'Ur\'zul Sticker (Greater)': [0, 12], 'Charming Panpipes (Greater)': [26, 6], 'Nomi Sticker (Greater)': [0, 11], 'Great Boar Sticker (Greater)': [14, 9], 'Artisanal Urn (Greater)': [0, 15],
  'Booty Bay Brew (Greater)': [0, 15], 'Slamma Sticker (Greater)': [0, 11], 'Faerie Dragon Scale (Greater)': [0, 12],
  'Electrode Attractor (Greater)': [6, 9], 'Evil Experiment (Greater)': [0, 10], 'Escapee Portrait (Greater)': [45, 4],
};

export function trinketWorth(_g: Game, p: Player, id: string): number {
  const { type } = trinket(id), types = eachTypePicks(p.board.map(u => card(u.card).types)).length;
  const having = (kind: 'rest' | 'debut', list = p.board) => list.filter(u => hasTrigger(u.card, u.taught, kind, u.magnets)).length;
  switch (id) {
    case 'Stuffed Coin Purse (Lesser)': return 8 * (p.badge - 1); // Worth more the sooner Badge 6 comes.
    case 'Glowing Crystal (Lesser)': return 9 * types;
    case 'Ghastly Sticker (Greater)': return 16 * having('rest');
    case 'Weighted Gauntlet (Greater)': return 11 * p.board.length;
    case 'Multilayered Shield (Greater)': return 8 * (1 + types);
    case 'Young Murk-Eye Sticker (Greater)': return 14 * Math.min(2, having('debut')) + 4 * p.board.filter(u => isType(u.card, 'Electric')).length;
  }
  const [flat, each] = WORTH[id];
  return flat + (type ? each * p.board.filter(u => isType(u.card, type)).length : 0);
}

/** The index of the trinket worth the most for its price, the cheaper one on a tie. */
export function pickTrinket(g: Game, p: Player, options: readonly string[], costs: readonly number[]): number {
  const score = (i: number) => trinketWorth(g, p, options[i]) - PRICE * costs[i];
  return options.reduce((best, _, i) => (score(i) > score(best) || (score(i) === score(best) && costs[i] < costs[best]) ? i : best), 0);
}
