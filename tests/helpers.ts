import type { CombatSide } from '../src/core/combat';
import { aiPickTrainer } from '../src/core/ai';
import { Game } from '../src/core/game';
import type { Keyword, PType, Player, Taught, Unit } from '../src/core/types';
import { baseStats } from '../src/core/units';

/** The lobby most tests are written for: without Flying, whose Feathers and cards would join random pools. */
export const OLD_FIVE: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark'];

/** A one-human game with every bot's trainer picked, and the human on `trainer`. */
export function newGame(seed = 1, trainer = 'Cynthia', rotation: PType[] = OLD_FIVE): { g: Game; p: Player } {
  const g = new Game({ seed, humans: 1, trainers: [trainer], rotation });
  for (const pl of g.players) if (!pl.human) aiPickTrainer(g, pl.id);
  g.pickTrainer(0, trainer);
  return { g, p: g.players[0] };
}

/** Puts a Pokémon straight on the board, with no Send Out. */
export function put(g: Game, p: Player, name: string, opts: { shiny?: boolean } = {}): Unit {
  const u = g.newUnit(name, opts);
  p.board.push(u);
  return u;
}

export const stats = (u: Unit) => [u.atk, u.hp];

/** Gives and uses a Mart item. */
export function use(g: Game, p: Player, item: string, target?: Unit, args = {}) {
  p.hand.push({ kind: 'item', item, id: 5000 });
  return g.play(0, p.hand.length - 1, { target: target?.uid, ...args });
}

/** Answers every pending question of the human with "nothing". */
export const settle = (g: Game) => { for (let i = 0; i < 20 && g.players[0].pending.length; i++) g.choose(0, null); };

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
