import type { CombatSide } from '../src/core/combat';
import type { Keyword, Taught, Unit } from '../src/core/types';
import { baseStats } from '../src/core/units';

let uid = 1000;
export function unit(name: string, opts: { atk?: number; hp?: number; shiny?: boolean; kw?: Keyword[]; taught?: Taught[] } = {}): Unit {
  const [a, h] = baseStats(name, !!opts.shiny);
  return {
    uid: uid++, card: name, atk: opts.atk ?? a, hp: opts.hp ?? h, shiny: !!opts.shiny, kw: opts.kw ?? [], taught: opts.taught ?? [],
    copies: {}, prog: {}, done: {}, temp: { atk: 0, hp: 0, kw: [] },
  };
}

export function side(units: Unit[], extra: Partial<CombatSide> = {}): CombatSide {
  return { units, badge: 1, owner: null, gemBonus: [0, 0], name: 'S', ...extra };
}
