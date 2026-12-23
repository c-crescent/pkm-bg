/** The three neutral trainers of the Psychic release (docs/GDD.md §4.1): Hilda, Whitney and Acerola. Sabrina and Olympia are in their type's tests. */
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../src/core/ai';
import { Combat, type CombatSide } from '../src/core/combat';
import { RULES, card } from '../src/core/data';
import { Game } from '../src/core/game';
import { Rng } from '../src/core/rng';
import type { Player, Unit } from '../src/core/types';
import { newGame, put, setShop, side, unit } from './helpers';

const blank = (atk: number, hp: number) => unit('Sunkern', { atk, hp });
const fight = (a: Unit[], b: Unit[], ea: Partial<CombatSide> = {}, eb: Partial<CombatSide> = {}) => {
  const c = new Combat([side(a, ea), side(b, eb)], new Rng(1), { record: true });
  return { c, res: c.run() };
};
const attacks = (c: Combat) => c.frames.flatMap(f => (f.ev.t === 'attack' ? [{ side: f.ev.side, from: f.ev.from, boards: f.boards }] : []));

describe('Hilda: Triple Battle', () => {
  it('gives the two ends +2/+1, then they attack, the left one first', () => {
    const { c } = fight([blank(1, 50), blank(1, 50), blank(1, 50)], [blank(0, 500)], { hilda: true });
    const start = c.frames[0].boards[0].map(u => u.uid), [first, second] = attacks(c);
    expect([first.from, second.from]).toEqual([start[0], start[2]]);
    expect(first.boards[0].map(u => [u.atk, u.hp])).toEqual([[3, 51], [1, 50], [3, 51]]);
  });
  it('a lone Pokémon gets it once and attacks once', () => {
    const { c } = fight([blank(1, 50)], [blank(0, 500), blank(0, 500)], { hilda: true });
    const list = attacks(c);
    expect([list[0].boards[0][0].atk, list[0].boards[0][0].hp]).toEqual([3, 51]);
    expect(list[1].side).toBe(1); // Two foes: they attack first once the fight starts.
  });
  it('goes before the other Pranksters, and an empty field does nothing', () => {
    const { c } = fight([blank(8, 50)], [unit('Accelgor', { atk: 1, hp: 1 })], { hilda: true });
    expect(c.frames.some(f => f.ev.t === 'trigger' && f.boards[1].length > 0 && f.boards[1].some(u => u.uid === (f.ev as { uid: number }).uid))).toBe(false);
    expect(fight([], [blank(1, 1)], { hilda: true }).res.winner).toBe(1);
  });
  it('the second one stays put when the first ends the fight', () => {
    const { c, res } = fight([blank(5, 5), blank(5, 5)], [blank(0, 1)], { hilda: true });
    expect(attacks(c).length).toBe(1);
    expect(res.winner).toBe(0);
  });
  it('the +2/+1 is gone after the combat', () => {
    const { g, p } = newGame(1, 'Hilda');
    const u = put(g, p, 'Sunkern'), had = [u.atk, u.hp];
    expect(g.side(p).hilda).toBe(true);
    g.endTurn(() => {});
    expect([p.board[0].atk, p.board[0].hp]).toEqual(had);
  });
});

describe('Whitney: Goldenrod Bargain', () => {
  const NAMES = ['Machop', 'Zubat', 'Darumaka'];
  const buy = (g: Game, p: Player, name: string) => { setShop(p, name); p.gold = 10; expect(g.buy(p.id, 0).ok).toBe(true); };
  const cards = (p: Player) => p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind));
  it('gives a plain copy of one of the 3 Pokémon bought, once per turn', () => {
    const { g, p } = newGame(1, 'Whitney');
    buy(g, p, NAMES[0]); buy(g, p, NAMES[1]);
    expect(g.bargainLeft(p)).toBe(1);
    expect(p.hand.length).toBe(2);
    buy(g, p, NAMES[2]);
    expect(p.hand.length).toBe(4);
    expect(NAMES).toContain(cards(p)[3]);
    p.hand = [];
    for (const n of NAMES) buy(g, p, n);
    expect(p.hand.length).toBe(3);
    expect(g.bargainLeft(p)).toBe(3);
  });
  it('the count carries over to the next turn', () => {
    const { g, p } = newGame(1, 'Whitney');
    buy(g, p, NAMES[0]); buy(g, p, NAMES[1]);
    g.startTurn();
    expect(g.bargainLeft(p)).toBe(1);
    buy(g, p, NAMES[2]);
    expect(p.hand.length).toBe(4);
  });
  it('the copy completes a triple', () => {
    const { g, p } = newGame(1, 'Whitney');
    put(g, p, 'Zubat');
    p.bargain = ['Zubat', 'Zubat'];
    buy(g, p, 'Zubat');
    expect(p.board.length).toBe(0);
    expect(cards(p)).toEqual(['Zubat', 'present']); // A Shiny Zubat, and the triple's Present.
  });
  it('a full bench loses the copy', () => {
    const { g, p } = newGame(1, 'Whitney');
    p.bargain = ['Machop', 'Machop'];
    p.hand = Array.from({ length: RULES.handSize - 1 }, (_, i) => ({ kind: 'gem' as const, id: 9000 + i }));
    buy(g, p, 'Zubat');
    expect(p.hand.length).toBe(RULES.handSize);
    expect(g.bargainDone(p)).toBe(true);
  });
  it('only counts for her', () => {
    const { g, p } = newGame(1, 'Cynthia');
    for (const n of NAMES) buy(g, p, n);
    expect(p.hand.length).toBe(3);
  });
});

describe('Acerola: Premonition', () => {
  const foeOf = (g: Game, p: Player) => { const f = g.nextPairs!.find(([a, b]) => a === p || b === p)!; return (f[0] === p ? f[1] : f[0]) as Player; };
  const ready = () => {
    const x = newGame(1, 'Acerola');
    expect(x.g.skillInfo(x.p).reason).toBe('Opens on turn 2');
    x.g.startTurn();
    const foe = foeOf(x.g, x.p);
    foe.lastBoard = ['Machop', 'Machop'];
    return { ...x, foe };
  };
  const ask = (g: Game, p: Player) => {
    expect(g.useSkill(p.id).ok).toBe(true);
    const pd = p.pending[0];
    if (pd.kind !== 'option') throw new Error('no choice');
    return pd;
  };
  it('shows one they had and one they did not; the right guess gets a Pearl', () => {
    const { g, p, foe } = ready();
    const pd = ask(g, p);
    expect(pd.options.length).toBe(2);
    expect(pd.options.filter(n => n === 'Machop').length).toBe(1);
    expect(card(pd.options.find(n => n !== 'Machop')!).badge).toBeLessThanOrEqual(foe.badge);
    expect(pd.title).toContain(foe.name);
    g.choose(p.id, pd.options.indexOf('Machop'));
    expect(p.hand.map(h => h.kind === 'item' && h.item)).toEqual(['Pearl']);
    expect(g.skillInfo(p).usable).toBe(false);
  });
  it('the wrong guess gets nothing', () => {
    const { g, p } = ready();
    const pd = ask(g, p);
    g.choose(p.id, 1 - pd.options.indexOf('Machop'));
    expect(p.hand.length).toBe(0);
  });
  it('can\'t be used when the opponent had no Pokémon', () => {
    const { g, p, foe } = ready();
    foe.lastBoard = [];
    expect(g.skillInfo(p).usable).toBe(false);
  });
  it('goes by the field each player fought with, not the one they have now', () => {
    const { g, p } = newGame(1, 'Acerola');
    g.endTurn(aiTurn);
    const foe = foeOf(g, p), fought = foe.lastBoard;
    expect(fought.length).toBeGreaterThan(0);
    foe.board = [];
    expect(g.premonitionFoe(p)!.had.every(n => fought.length > 0 && !card(n).special)).toBe(true);
  });
  it('a bot guesses every turn', () => {
    const { g, p } = ready();
    aiTurn(g, p);
    expect(p.skillUses).toBe(1);
    expect(p.pending.length).toBe(0);
  });
});
