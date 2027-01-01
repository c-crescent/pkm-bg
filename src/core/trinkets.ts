/** What a player is offered when trinkets come up (docs/trinkets.md). The game charges for the pick and keeps it (Game.offerTrinkets). */
import { RULES, TRINKETS } from './data';
import type { Rng } from './rng';
import type { PType, TrinketDef, TrinketSize } from './types';

export interface TrinketOffer { id: string; cost: number }

/**
 * Four different trinkets of this size: one for the most common type (of those with enough Pokémon), one neutral, and the others from the rest.
 * `count`: how many of the player's Pokémon have a type.
 */
export function drawTrinkets(rng: Rng, size: TrinketSize, lobby: readonly PType[], count: (t: PType) => number): TrinketOffer[] {
  const { options, settled, switchDiscount, cheap } = RULES.trinkets;
  const switches = (t: TrinketDef) => !!t.type && count(t.type) < settled;
  const price = (t: TrinketDef) => (switches(t) ? Math.max(0, t.cost - switchDiscount) : t.cost);
  const left = TRINKETS.filter(t => t.size === size && (!t.type || lobby.includes(t.type)));
  const offer: TrinketDef[] = [];
  const draw = (from: TrinketDef[]) => {
    const t = rng.pick(from);
    if (t) { offer.push(t); left.splice(left.indexOf(t), 1); }
  };

  const own = left.filter(t => t.type && !switches(t)), most = Math.max(0, ...own.map(t => count(t.type!)));
  draw(own.filter(t => count(t.type!) === most));
  draw(left.filter(t => !t.type));
  while (offer.length < options && left.length) {
    const rest = left.filter(t => !switches(t) || !offer.some(switches));
    // The last one makes sure that something is cheap.
    const needsCheap = offer.length === options - 1 && !offer.some(t => price(t) <= cheap);
    draw(needsCheap ? rest.filter(t => price(t) <= cheap) : rest);
  }
  return offer.map(t => ({ id: t.id, cost: price(t) }));
}
