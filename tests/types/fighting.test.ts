/** Fighting (docs/types-bg.md, Fighting): its cards and items. */
import { describe, expect, it } from 'vitest';
import { Combat } from '../../src/core/combat';
import { Game } from '../../src/core/game';
import type { Player } from '../../src/core/types';
import { give, newGame, playNamed, put, settle, stats, use } from '../helpers';

describe('Fighting', () => {
  it('Choose One asks, and is not repeated by Terapagos', () => {
    const { g, p } = newGame();
    put(g, p, 'Terapagos');
    give(g, p, 'Mankey'); playNamed(g, p, 'Mankey');
    expect(p.pending.length).toBe(1);
    g.choose(0, 1);
    expect(p.hand.filter(h => h.kind === 'gem').length).toBe(4);
    expect(p.pending.length).toBe(0);
  });
  it('Gems count as cards used, and Iron Hands pays ₽2 once a turn', () => {
    const { g, p } = newGame();
    const h = put(g, p, 'Iron Hands');
    p.hand = [{ kind: 'gem', id: 1 }, { kind: 'gem', id: 2 }];
    const gold = p.gold;
    g.play(0, 0, { target: h.uid }); g.play(0, 0, { target: h.uid });
    expect(p.gold).toBe(gold + 2);
    expect(p.counters.used).toBe(2);
  });
  it('Lucario passes a Gem on to another Pokémon', () => {
    const { g, p } = newGame();
    const l = put(g, p, 'Lucario'), o = put(g, p, 'Sunkern');
    g.useGem(p, l);
    expect(stats(o)).toEqual([4, 4]);
  });
  it('Throh can raise your maximum ₽', () => {
    const { g, p } = newGame();
    give(g, p, 'Throh'); playNamed(g, p, 'Throh');
    g.choose(0, 1);
    expect(p.maxGoldBonus).toBe(1);
  });

  it('Expert Belt uses 3 Gems and takes the Gems used on the neighbours', () => {
    const { g, p } = newGame();
    const l = put(g, p, 'Riolu'), m = put(g, p, 'Machop'), r = put(g, p, 'Sunkern');
    const [la, lh] = stats(l), [ma, mh] = stats(m);
    p.hand.push({ kind: 'gem', id: 900 });
    g.play(0, p.hand.length - 1, { target: l.uid });
    use(g, p, 'Expert Belt', m);
    expect(stats(l)).toEqual([la, lh]);
    expect(stats(m)).toEqual([ma + 4, mh + 4]);
    expect(m.gems).toEqual({ n: 4, atk: 4, hp: 4 });
    expect(l.gems).toBeUndefined();
    expect(r.gems).toBeUndefined();
  });
  it('Expert Belt moves what the Gems gave, not what a Gem gives now', () => {
    const { g, p } = newGame();
    const l = put(g, p, 'Riolu'), m = put(g, p, 'Machop'), r = put(g, p, 'Throh');
    const was = [l, m, r].map(stats);
    g.useGem(p, l); g.useGem(p, l); g.useGem(p, r);
    p.gemBonus = [3, 3];
    use(g, p, 'Expert Belt', m);
    expect(stats(l)).toEqual(was[0]);
    expect(stats(r)).toEqual(was[2]);
    expect(stats(m)).toEqual([was[1][0] + 12 + 3, was[1][1] + 12 + 3]);
    expect(m.gems).toEqual({ n: 6, atk: 15, hp: 15 });
  });
  it('Expert Belt on a Mart Pokémon takes the Gems of its Mart neighbours', () => {
    const { g, p } = newGame();
    const slot = (name: string, id: number) => ({ card: name, atk: 0, hp: 0, frozen: false, id });
    p.shop = [slot('Riolu', 7001), null, slot('Machop', 7002), slot('Throh', 7003)]; // A gap closes up.
    const [l, , m, r] = p.shop, f = put(g, p, 'Riolu');
    g.useGem(p, f);
    for (const s of [l!, l!, r!]) g.withMart(s, u => g.useGem(p, u));
    p.gemBonus = [3, 3];
    p.hand.push({ kind: 'item', item: 'Expert Belt', id: 900 });
    expect(g.play(0, p.hand.length - 1, { mart: 7002 }).ok).toBe(true);
    expect([l!.atk, l!.hp, l!.gems]).toEqual([0, 0, undefined]);
    expect([r!.atk, r!.hp, r!.gems]).toEqual([0, 0, undefined]);
    expect([m!.atk, m!.hp, m!.gems]).toEqual([15, 15, { n: 6, atk: 15, hp: 15 }]);
    expect(f.gems!.n).toBe(1); // The field is left alone.
  });
  it('Expert Belt never takes more than the Pokémon still has', () => {
    const { g, p } = newGame();
    const l = put(g, p, 'Riolu'), m = put(g, p, 'Machop');
    const [a, h] = stats(m);
    for (let i = 0; i < 4; i++) g.useGem(p, l);
    l.hp = 2;
    use(g, p, 'Expert Belt', m);
    expect(l.hp).toBe(1);
    expect(stats(m)).toEqual([a + 3 + 4, h + 3 + 1]);
  });
  it("Primeape's Gems from combat count as Gems used on it", () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Primeape'), foe = g.newUnit('Snorlax');
    u.hp = 50; foe.atk = 0; foe.hp = 5; // It lives through attacking first, so Primeape always attacks.
    const [a, h] = stats(u);
    const side = (g as unknown as { side(p: Player): ReturnType<Game['trialSide']> }).side(p);
    new Combat([side, { ...side, units: [foe], owner: null }], g.rng.fork(), { record: false }).run();
    expect(u.gems!.n).toBeGreaterThanOrEqual(4);
    expect(stats(u)).toEqual([a + u.gems!.atk, h + u.gems!.hp]);
  });
  it('a Pokémon keeps its Gems when it evolves', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) g.useGem(p, put(g, p, 'Machop'));
    g.checkEvolutions(p);
    settle(g);
    const u = [...p.board, ...g.handUnits(p)].find(x => x.card === 'Machoke')!;
    expect(u.gems).toEqual({ n: 3, atk: 3, hp: 3 });
  });
});
