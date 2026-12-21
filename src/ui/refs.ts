/** Other cards a card's text names: Pokémon it summons or gets, and items it uses. The popup shows them beside it. */
import { CARDS, ITEMS } from '../core/data';

export interface CardRef { kind: 'card' | 'item'; name: string }

const KIND = new Map<string, CardRef['kind']>([...ITEMS.map(i => [i.name, 'item'] as const), ...CARDS.map(c => [c.name, 'card'] as const)]);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Longest first, so "Alolan Rattata" wins over "Rattata". A plural s is allowed ("2 Jungle Healings"). */
export const REF_RE = new RegExp(`(?<![\\w-])(${[...KIND.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})s?(?![\\w-])`, 'g');

/** Each card the text names once, in reading order, leaving out the ones in `skip` (the card itself). */
export function cardRefs(text: string, skip: readonly string[] = []): CardRef[] {
  const names = new Set([...text.matchAll(REF_RE)].map(m => m[1]).filter(n => !skip.includes(n)));
  return [...names].map(name => ({ kind: KIND.get(name)!, name }));
}
