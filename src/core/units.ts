import { card } from './data';
import { CARD_FX, TAUGHT_FX, type TriggerKind } from './effects';
import { trinketItemExtra } from './trinket-fx';
import type { Gems, Keyword, Magnet, Player, PType, Taught, Unit } from './types';

/** Minior: every one is Shiny, the Mart's included. */
export const alwaysShiny = (name: string): boolean => !!CARD_FX[name]?.alwaysShiny;

export function baseStats(name: string, shiny: boolean): [number, number] {
  const c = card(name);
  if (alwaysShiny(name)) return [c.atk, c.hp]; // Shiny as printed: nothing to double.
  return shiny ? [c.atk * 2, c.hp * 2] : [c.atk, c.hp];
}

export function cardKeywords(name: string): Keyword[] {
  return CARD_FX[name]?.kw ?? [];
}

export function unitKeywords(u: Unit): Keyword[] {
  return [...new Set([...cardKeywords(u.card), ...u.kw, ...u.temp.kw])].filter(k => !u.lost?.includes(k));
}

export function typesOf(name: string): PType[] {
  return card(name).types;
}
/** The types a card brings to a field, for weighing one type against another: a Clay's are all of them, so it only says Ground. */
export const leadTypes = (name: string): PType[] => (card(name).clay ? ['Ground'] : card(name).types);
/** "Fire and Bug", or "all" for a Clay's. */
export const typeList = (types: readonly PType[], and = ' and '): string => (types.length > 10 ? 'all' : types.join(and));

export function isType(name: string, ...types: PType[]): boolean {
  const ts = card(name).types;
  return types.some(t => ts.includes(t));
}

/** The triggers a card merged with Magnet Pull still has. The rest belong to a card that is played, used or in the hand. */
const MAGNET_TRIGGERS: readonly TriggerKind[] = ['rest', 'anticipation', 'runaway', 'prankster', 'aftermath', 'strike', 'moxie'];
/** The cards merged onto a Pokémon whose text has this trigger. */
export const magnetsWith = (magnets: readonly Magnet[] | undefined, kind: TriggerKind): Magnet[] =>
  (magnets && MAGNET_TRIGGERS.includes(kind) ? magnets.filter(x => CARD_FX[x.card]?.[kind]) : []);

/** The cards whose text works on a Pokémon: its own, then the ones merged onto it. */
export const textsOf = (u: Magnet & { magnets?: Magnet[] }): Magnet[] => (u.magnets ? [u, ...u.magnets] : [u]);

/** What these Pokémon add to the player's Mart items while they are on the field, merged cards included. */
export function itemAura(units: readonly (Magnet & { magnets?: Magnet[] })[]): [number, number] {
  const sum: [number, number] = [0, 0];
  for (const u of units) for (const t of textsOf(u)) {
    const b = CARD_FX[t.card]?.itemAura;
    if (b) { sum[0] += b[0] * (t.shiny ? 2 : 1); sum[1] += b[1] * (t.shiny ? 2 : 1); }
  }
  return sum;
}
/** The extra each of the player's Mart items gives now: what lasts for the game, and what their field adds. */
export function itemExtra(p: Player): [number, number] {
  const [a, h] = itemAura(p.board), [ta, th] = trinketItemExtra(p.trinkets, () => p.board.map(u => u.card));
  return [p.itemBonus[0] + a + ta, p.itemBonus[1] + h + th];
}

export function hasTrigger(name: string, taught: readonly Taught[], kind: TriggerKind, magnets?: readonly Magnet[]): boolean {
  if (CARD_FX[name]?.[kind] || magnetsWith(magnets, kind).length) return true;
  return (kind === 'strike' || kind === 'moxie' || kind === 'rest') && taught.some(t => TAUGHT_FX[t][kind]);
}

/** Stats one Gem gives. */
export const gemStats = (gemBonus: readonly [number, number]): [number, number] => [1 + gemBonus[0], 1 + gemBonus[1]];

/** Badge used for player damage: special forms use their base card's badge. */
export function damageBadge(name: string): number {
  return card(name).badge;
}

/** The Gems of two Pokémon together. */
export const addGems = (a?: Gems, b?: Gems): Gems | undefined => (a && b ? { n: a.n + b.n, atk: a.atk + b.atk, hp: a.hp + b.hp } : a ?? b);
