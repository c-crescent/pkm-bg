import type { CombatSide } from '../src/core/combat';
import { aiPickTrainer } from '../src/core/ai';
import { LOBBY_POOL, RULES, SHOP_CARDS } from '../src/core/data';
import { Game } from '../src/core/game';
import type { Keyword, PType, Player, Taught, Unit } from '../src/core/types';
import { baseStats } from '../src/core/units';

/** The lobby most tests are written for: without Flying, whose Feathers and cards would join random pools. */
export const OLD_FIVE: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark'];
/** A lobby with Psychic. */
export const PSYCHIC: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Psychic'];
/** A lobby with Electric. */
export const ELEC: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Electric'];
/** A lobby with Bug. */
export const BUG: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Bug'];
/** A lobby with Dragon. */
export const DRAGON: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dragon'];

/** A lobby with Steel. */
export const STEEL: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Steel'];

/** A lobby with Ground. */
export const GROUND: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Ground'];

/** A one-human game with every bot's trainer picked, and the human on `trainer`. `bot`: the first bot's trainer, for a test that plays its turns. */
export function newGame(seed = 1, trainer = 'Cynthia', rotation: PType[] = OLD_FIVE, bot?: string): { g: Game; p: Player } {
  const g = new Game({ seed, humans: 1, trainers: bot ? [trainer, bot] : [trainer], rotation });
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

/** Puts a specific card into the human's hand (taking a pool copy, like a buy). */
export function give(g: Game, p: Player, name: string, o: { boxed?: number; shiny?: boolean } = {}): Unit {
  g.pool[name]--;
  const u = g.newUnit(name, { copies: { [name]: 1 }, shiny: o.shiny });
  p.hand.push({ kind: 'unit', unit: u, ...(o.boxed ? { boxed: o.boxed } : {}) });
  return u;
}

/** Every pool copy of every card, wherever it is: the pool, the Marts, the fields and the hands. A card outside the pool has none (a Badge 7 Pokémon that Nemona's Copycat put in the Mart). */
export function poolTotal(g: Game): number {
  const pooled = (copies: Record<string, number>) => Object.entries(copies).reduce((a, [name, k]) => a + (name in g.pool ? k : 0), 0);
  let n = pooled(g.pool);
  for (const p of g.players) {
    for (const s of p.shop) if (s) n += pooled({ [s.card]: 1 });
    if (!p.alive) continue;
    for (const r of p.reviving) n += pooled(r.copies);
    for (const u of [...p.board, ...g.handUnits(p)]) n += pooled(u.copies);
  }
  return n;
}

/** The pool of the tests' lobby, which has no Flying, Electric, Bug, Dragon, Steel, Psychic or Ground. */
const OUT = ['Flying', 'Electric', 'Bug', 'Dragon', 'Steel', 'Psychic', 'Ground'];
export const LOBBY_CARDS = SHOP_CARDS.filter(c => !OUT.includes(c.lobby ?? '') && (c.types as string[]).some(t => t === 'Normal' || (!OUT.includes(t) && (LOBBY_POOL as string[]).includes(t))));
/** The copies a game in that lobby starts with. */
export const INITIAL = LOBBY_CARDS.reduce((s, c) => s + RULES.copies[c.badge - 1], 0);

/** Gives and uses a Mart item. */
export function use(g: Game, p: Player, item: string, target?: Unit, args = {}) {
  p.hand.push({ kind: 'item', item, id: 5000 });
  return g.play(0, p.hand.length - 1, { target: target?.uid, ...args });
}

/** Plays the first card of this name from the human's hand. */
export const playNamed = (g: Game, p: Player, name: string, args = {}) => g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit.card === name), args);
/** Sets the human's Mart to these cards, without taking them from the pool. */
export function setShop(p: Player, ...names: string[]) { p.shop = names.map((n, i) => ({ card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i })); }

/** A computer player on `trainer` in a Bug lobby, with this field, at Badge 3 (or `badge`) with no ₽ (or `gold`) and an empty Mart. */
export function bugAiGame(trainer: string, field: string[], o: { gold?: number; badge?: number } = {}) {
  const { g, p } = newGame(1, trainer, BUG);
  p.human = false;
  p.badge = o.badge ?? 3;
  p.badgeCost = RULES.badgeCosts[p.badge] ?? 0;
  p.gold = o.gold ?? 0;
  p.shop = []; p.itemShop = [];
  for (const n of field) put(g, p, n);
  return { g, p };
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
