// The neutral trainers added in 0.5: Ariana, Rosa and Gwynn (docs/GDD.md §4.1).
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../src/core/ai';
import { ITEMS, RULES } from '../src/core/data';
import { newGame, put } from './helpers';

const item = (n: string, id = 5000) => ({ kind: 'item' as const, item: n, id });

describe('Ariana', () => {
  const at = (turn: number) => { const x = newGame(1, 'Ariana'); x.g.turn = turn; x.p.gold = 20; return x; };
  it('costs ₽11 on turn 1, ₽1 less each turn, and never less than ₽0', () => {
    for (const [turn, cost] of [[1, 11], [5, 7], [12, 0], [15, 0]]) { const { g, p } = at(turn); expect(g.skillInfo(p).cost).toBe(cost); }
    const { g, p } = at(5);
    p.gold = 6;
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Not enough ₽' });
  });
  it('takes the whole Mart without buying it, and the price starts over', () => {
    const { g, p } = at(5);
    p.shop[0]!.atk += 3;
    const cards = p.shop.filter(Boolean).map(s => s!.card), items = p.itemShop.filter(Boolean).map(s => s!.item), atk = p.shop[0]!.atk;
    const before = { ...p.counters };
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(13);
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind === 'item' ? h.item : ''))).toEqual([...cards, ...items]);
    const first = p.hand[0];
    expect(first.kind === 'unit' && first.unit.atk).toBe(g.newUnit(cards[0]).atk + atk);
    expect([...p.shop, ...p.itemShop].some(Boolean)).toBe(false);
    expect(p.counters).toEqual({ ...before, skillSince: 5 });
    expect(g.skillCost(p)).toBe(11);
    g.turn = 6;
    expect(g.skillCost(p)).toBe(10);
  });
  it('leaves what the bench has no room for', () => {
    const { g, p } = at(5);
    const n = [...p.shop, ...p.itemShop].filter(Boolean).length;
    while (p.hand.length < RULES.handSize - 1) p.hand.push({ kind: 'gem', id: 6000 + p.hand.length });
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.hand.length).toBe(RULES.handSize);
    expect([...p.shop, ...p.itemShop].filter(Boolean).length).toBe(n - 1);
  });
});

describe('Rosa', () => {
  const end = (turn: number, fill: (x: ReturnType<typeof newGame>) => void) => { const x = newGame(1, 'Rosa'); x.g.turn = turn; fill(x); x.g.endShop(); return x.p; };
  it('works at the end of every 3rd turn, and counts down to it', () => {
    const { g, p } = newGame(1, 'Rosa');
    expect([1, 2, 3, 4, 5, 6].map(t => { g.turn = t; return g.encourageLeft(p); })).toEqual([3, 2, 1, 3, 2, 1]);
    for (const [turn, n] of [[1, 1], [2, 1], [3, 2], [4, 1], [6, 2]]) expect(end(turn, x => x.p.hand.push(item('Potion'))).hand.length).toBe(n);
  });
  it('gives a plain copy of a Pokémon', () => {
    const p = end(3, ({ g, p }) => { const u = g.newUnit('Machop', { shiny: true }); u.atk += 9; p.hand.push({ kind: 'unit', unit: u }, item('Potion')); });
    const h = p.hand[2];
    expect(h.kind === 'unit' && [h.unit.card, h.unit.shiny]).toEqual(['Machop', false]);
    expect(h.kind === 'unit' && p.hand[0].kind === 'unit' && h.unit.atk < p.hand[0].unit.atk).toBe(true);
  });
  it('passes over a Boxed Pokémon and TMs, and copies Gems and Presents', () => {
    const p = end(3, ({ g, p }) => p.hand.push({ kind: 'unit', unit: g.newUnit('Machop'), boxed: 9 }, { kind: 'move', from: 'Psyduck', m: 1, id: 1 }, { kind: 'present', badge: 4, from: 'Machoke', id: 2 }));
    expect(p.hand.map(h => h.kind)).toEqual(['unit', 'present', 'present']);
    expect(p.hand[2]).toMatchObject({ badge: 4 });
    expect((p.hand[2] as { id: number }).id).not.toBe(2);
    expect(end(3, x => x.p.hand.push({ kind: 'gem', id: 1 })).hand.length).toBe(2);
  });
  it('gives nothing with an empty or a full bench', () => {
    expect(end(3, () => {}).hand).toEqual([]);
    expect(end(3, ({ p }) => { while (p.hand.length < RULES.handSize) p.hand.push({ kind: 'gem', id: p.hand.length }); }).hand.length).toBe(RULES.handSize);
  });
  it('starts counting on the turn Ability Capsule gives it', () => {
    const { g, p } = newGame(1, 'Rosa');
    p.counters.skillSince = 5;
    expect([5, 6, 7, 8].map(t => { g.turn = t; return g.encourageLeft(p); })).toEqual([3, 2, 1, 3]);
  });
});

describe('Gwynn', () => {
  it('fills the Mart with Mart items for ₽0, once a turn', () => {
    const { g, p } = newGame(1, 'Gwynn');
    const n = p.shop.length + p.itemShop.length, gold = p.gold, pool = { ...g.pool }, was = p.shop.map(s => s!.card);
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.gold, p.shop.length, p.itemShop.length]).toEqual([gold, 0, n]);
    expect(p.itemShop.every(s => ITEMS.find(i => i.name === s!.item)!.badge <= p.badge)).toBe(true);
    for (const c of was) pool[c]++;
    expect(g.pool).toEqual(pool); // The Pokémon went back.
    expect(g.useSkill(0)).toMatchObject({ ok: false });
  });
});

describe('the AI with them', () => {
  it('plays whole turns, and Ariana and Gwynn use their skills', () => {
    const run = (name: string, turn: number) => {
      const { g, p } = newGame(3, name);
      g.turn = turn; p.gold = 10; p.badge = 2;
      for (const n of ['Machop', 'Sunkern']) put(g, p, n);
      aiTurn(g, p);
      return p.log.some(l => l.includes('Used'));
    };
    expect(run('Ariana', 8)).toBe(true);
    expect(run('Gwynn', 3)).toBe(true);
  });
});
