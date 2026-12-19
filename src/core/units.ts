import { card } from './data';
import { CARD_FX, TAUGHT_FX, type TriggerKind } from './effects';
import type { Gems, Keyword, PType, Taught, Unit } from './types';

/** Skarmory: every one is Shiny, the Mart's included. */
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

export function isType(name: string, ...types: PType[]): boolean {
  const ts = card(name).types;
  return types.some(t => ts.includes(t));
}

export function hasTrigger(name: string, taught: readonly Taught[], kind: TriggerKind): boolean {
  if (CARD_FX[name]?.[kind]) return true;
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
