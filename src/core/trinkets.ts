/** What a player is offered when trinkets come up (docs/trinkets.md). The game charges for the pick and keeps it (Game.offerTrinkets). */
import { RULES, TRINKETS } from './data';
import type { Rng } from './rng';
import type { PType, TrinketDef, TrinketSize } from './types';

export interface TrinketOffer { id: string; cost: number }

/**
 * Four different trinkets of this size, by Battlegrounds' rules: one for the most common type you are in, one neutral, and the others from the rest,
 * with no second one for any type but the most common. One for a type you aren't in is cheaper.
 * `count`: how many of the player's Pokémon have a type. `can`: the ones whose own condition holds (TrinketFx.offered); all of them if left out.
 */
export function drawTrinkets(rng: Rng, size: TrinketSize, lobby: readonly PType[], count: (t: PType) => number, can?: ReadonlySet<string>): TrinketOffer[] {
  const { options, inType, discount, cheap } = RULES.trinkets;
  const isIn = (t: PType) => count(t) >= inType[size];
  const price = (t: TrinketDef) => (t.type && !isIn(t.type) ? Math.max(0, t.cost - discount) : t.cost);
  const left = TRINKETS.filter(t => t.size === size && (!t.type || lobby.includes(t.type)) && (!can || can.has(t.id)));
  const offer: TrinketDef[] = [];
  const draw = (from: TrinketDef[]) => {
    const t = rng.pick(from);
    if (t) { offer.push(t); left.splice(left.indexOf(t), 1); }
  };

  const own = left.filter(t => t.type && isIn(t.type)), most = Math.max(0, ...own.map(t => count(t.type!)));
  draw(own.filter(t => count(t.type!) === most));
  const main = offer[0]?.type;
  draw(left.filter(t => !t.type));
  while (offer.length < options && left.length) {
    const rest = left.filter(t => !t.type || t.type === main || !offer.some(o => o.type === t.type));
    // The last one makes sure that something is cheap.
    const needsCheap = offer.length === options - 1 && !offer.some(t => price(t) <= cheap);
    draw(needsCheap ? rest.filter(t => price(t) <= cheap) : rest);
  }
  return offer.map(t => ({ id: t.id, cost: price(t) }));
}
