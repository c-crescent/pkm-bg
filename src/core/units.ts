import { card } from './data';
import { CARD_FX, TAUGHT_FX, type TriggerKind } from './effects';
import type { Keyword, PType, Taught, Unit } from './types';

export function baseStats(name: string, shiny: boolean): [number, number] {
  const c = card(name);
  return shiny ? [c.atk * 2, c.hp * 2] : [c.atk, c.hp];
}

export function cardKeywords(name: string): Keyword[] {
  return CARD_FX[name]?.kw ?? [];
}

export function unitKeywords(u: Unit): Keyword[] {
  return [...new Set([...cardKeywords(u.card), ...u.kw])];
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
  if (kind === 'sendOut' || kind === 'rest' || kind === 'anticipation' || kind === 'runaway' || kind === 'teleport' || kind === 'prankster' || kind === 'aftermath') return false;
  return taught.some(t => TAUGHT_FX[t][kind as 'rage' | 'strike' | 'moxie']);
}

/** Stats one Gem gives a target (GDD C3, Timburr, Conkeldurr). */
export function gemStats(gemBonus: readonly [number, number], targetCard: string, targetShiny: boolean, friendCards: { card: string; shiny: boolean }[]): [number, number] {
  let a = 1 + gemBonus[0], h = 1 + gemBonus[1];
  if (targetCard === 'Timburr') { const k = targetShiny ? 2 : 1; a += k; h += k; }
  if (isType(targetCard, 'Fighting')) {
    const conk = friendCards.filter(f => f.card === 'Conkeldurr');
    if (conk.length) { const k = 1 + Math.max(...conk.map(f => (f.shiny ? 2 : 1))); a *= k; h *= k; }
  }
  return [a, h];
}

/** Badge used for player damage: special forms use their base card's badge. */
export function damageBadge(name: string): number {
  return card(name).badge;
}

export function displayName(u: { card: string; shiny: boolean }): string {
  return (u.shiny ? '✨ ' : '') + u.card;
}
