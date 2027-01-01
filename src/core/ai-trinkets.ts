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
  'Pickup (Lesser)': [28, 0], 'Meowth\'s Charm (Lesser)': [24, 0], 'Safari Zone (Lesser)': [22, 0], 'Day Care (Lesser)': [16, 0],
  'Cinnabar Lab (Lesser)': [34, 0], 'MissingNo. (Lesser)': [14, 0],
  'Flash Fire (Lesser)': [0, 9], 'Mystic Water (Lesser)': [10, 7], 'Floaroma Meadow (Lesser)': [0, 9], 'Fighting Gem (Lesser)': [8, 8], 'Pokémon Tower (Lesser)': [0, 8],
  'Flying Taxi (Lesser)': [0, 12], 'Power Plant (Lesser)': [22, 3], 'Bug-Catching Contest (Lesser)': [0, 10], 'Dragon Dance (Lesser)': [0, 12],
  'Magnet Train (Lesser)': [8, 8], 'Sun and Moon Flutes (Lesser)': [0, 9], 'Grand Underground (Lesser)': [30, 2],
  'Prize Money (Greater)': [40, 0], 'Victory Road (Greater)': [36, 0], 'Battle Factory (Greater)': [38, 0], 'Dynamax Band (Greater)': [0, 0],
  'Super Rod (Greater)': [55, 0], 'Mass Outbreak (Greater)': [12, 0],
  'Mt. Chimney (Greater)': [0, 12], 'Sparkling Aria (Greater)': [26, 6], 'Grassy Terrain (Greater)': [0, 11], 'Power Gem (Greater)': [14, 9], 'Distortion World (Greater)': [0, 15],
  'Tailwind (Greater)': [0, 15], 'Swarm (Greater)': [0, 11], 'Multiscale (Greater)': [0, 12],
  'Mt. Coronet (Greater)': [6, 9], 'Ultra Burst (Greater)': [0, 10], 'Mold Breaker (Greater)': [45, 4],
};

export function trinketWorth(_g: Game, p: Player, id: string): number {
  const { type } = trinket(id), types = eachTypePicks(p.board.map(u => card(u.card).types)).length;
  const having = (kind: 'rest' | 'debut', list = p.board) => list.filter(u => hasTrigger(u.card, u.taught, kind, u.magnets)).length;
  switch (id) {
    case 'Nugget Bridge (Lesser)': return 8 * (p.badge - 1); // Worth more the sooner Badge 6 comes.
    case 'Tera Orb (Lesser)': return 9 * types;
    case 'Sleep Talk (Greater)': return 16 * having('rest');
    case 'Dynamax Band (Greater)': return 11 * p.board.length;
    case 'Silph Co. (Greater)': return 8 * (1 + types);
    case 'Volt Switch (Greater)': return 14 * Math.min(2, having('debut')) + 4 * p.board.filter(u => isType(u.card, 'Electric')).length;
  }
  const [flat, each] = WORTH[id];
  return flat + (type ? each * p.board.filter(u => isType(u.card, type)).length : 0);
}

/** The index of the trinket worth the most for its price, the cheaper one on a tie. */
export function pickTrinket(g: Game, p: Player, options: readonly string[], costs: readonly number[]): number {
  const score = (i: number) => trinketWorth(g, p, options[i]) - PRICE * costs[i];
  return options.reduce((best, _, i) => (score(i) > score(best) || (score(i) === score(best) && costs[i] < costs[best]) ? i : best), 0);
}
