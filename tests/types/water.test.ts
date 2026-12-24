/** Water (docs/types-bg.md, Water): its cards and items. */
import { describe, expect, it } from 'vitest';
import { SHOP_CARDS, card } from '../../src/core/data';
import { CARD_FX } from '../../src/core/effects';
import { give, newGame, playNamed, poolTotal, put, stats, use } from '../helpers';

describe('Water', () => {
  it("Tapu Fini's Debut uses Muddy Water: +3/+3, and Water another +3/+3", () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Totodile'), f = put(g, p, 'Charmander');
    give(g, p, 'Tapu Fini');
    playNamed(g, p, 'Tapu Fini');
    expect(stats(w)).toEqual([1 + 6, 4 + 6]);
    expect(stats(f)).toEqual([1 + 3, 3 + 3]);
  });
  it('the extra stats of your Mart items count twice on Water Pokémon, from the item and from Tapu Fini', () => {
    for (const from of ['item', 'Tapu Fini']) {
      const { g, p } = newGame();
      p.itemBonus = [2, 1];
      const w = put(g, p, 'Totodile'), f = put(g, p, 'Charmander');
      if (from === 'item') use(g, p, 'Muddy Water');
      else { give(g, p, 'Tapu Fini'); playNamed(g, p, 'Tapu Fini'); }
      expect(stats(w), from).toEqual([1 + 2 * (3 + 2), 4 + 2 * (3 + 1)]);
      expect(stats(f), from).toEqual([1 + 3 + 2, 3 + 3 + 1]);
    }
  });
  it('gives a TM when played and each turn; its stats wash away, but the count stays', () => {
    const { g, p } = newGame();
    give(g, p, 'Totodile');
    playNamed(g, p, 'Totodile');
    const t = p.board[0];
    expect(p.hand.map(h => h.kind)).toEqual(['move']);
    expect(g.play(0, 0, { target: t.uid }).ok).toBe(true);
    expect(stats(t)).toEqual([1 + 2, 4]);
    expect(p.counters.used).toBe(1);
    g.endTurn();
    expect(stats(t)).toEqual([1, 4]);
    expect(p.hand.filter(h => h.kind === 'move').length).toBe(1);
  });
  it('Wailmer keeps the first TM used on it each turn', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Wailmer');
    const base = stats(w);
    p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 1 }, { kind: 'move', from: 'Totodile', m: 1, id: 2 }];
    g.play(0, 0, { target: w.uid });
    g.play(0, 0, { target: w.uid });
    expect(w.temp.atk).toBe(2);
    expect(stats(w)).toEqual([base[0] + 4, base[1]]);
  });
  it('Wailord gets a new copy of a TM used on it, once per turn', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Wailord');
    p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 1 }];
    g.play(0, 0, { target: w.uid });
    expect(p.hand.map(h => h.kind)).toEqual(['move']);
    g.play(0, 0, { target: w.uid });
    expect(p.hand.length).toBe(0);
  });
  it('a Shiny Wailmer keeps the first 2 TMs used on it each turn', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Wailmer', { shiny: true });
    p.hand = [1, 2, 3].map(id => ({ kind: 'move' as const, from: 'Totodile', m: 1, id }));
    for (let i = 0; i < 3; i++) g.play(0, 0, { target: w.uid });
    expect(w.temp.atk).toBe(2);
  });
  it('a Shiny Wailord gets 2 new copies of a TM used on it, once per turn', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Wailord', { shiny: true });
    p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 1 }];
    g.play(0, 0, { target: w.uid });
    expect(p.hand.map(h => h.kind === 'move' && h.from)).toEqual(['Totodile', 'Totodile']);
    g.play(0, 0, { target: w.uid });
    expect(p.hand.length).toBe(1);
  });
  it('Echoed Voice improves each time', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Totodile');
    p.hand = [{ kind: 'move', from: 'Frogadier', m: 1, id: 1 }, { kind: 'move', from: 'Frogadier', m: 1, id: 2 }];
    g.play(0, 0, { target: t.uid });
    g.play(0, 0, { target: t.uid });
    expect(t.temp.atk).toBe(2 + 4);
  });
  it('Feraligatr gives +2/+2 to a friend you use a card on, and Oranguru repeats both', () => {
    const { g, p } = newGame();
    put(g, p, 'Feraligatr');
    const t = put(g, p, 'Sunkern');
    use(g, p, 'Potion', t);
    expect(stats(t)).toEqual([3 + 2 + 2, 3 + 2 + 2]);
    put(g, p, 'Oranguru');
    use(g, p, 'Potion', t);
    expect(stats(t)).toEqual([7 + 4 + 4, 7 + 4 + 4]);
    p.hand = [{ kind: 'gem', id: 1 }];
    g.play(0, 0, { target: t.uid });
    expect(stats(t)).toEqual([15 + 2 + 4, 15 + 2 + 4]);
  });
  it('Oranguru repeats what reacts to a Mart item used on a friend, like Charizard', () => {
    for (const [shiny, times] of [[false, 2], [true, 3]] as const) {
      const { g, p } = newGame();
      const c = put(g, p, 'Charizard');
      const t = put(g, p, 'Sunkern');
      put(g, p, 'Oranguru', { shiny });
      const health = p.hp + p.armor, used = p.counters.used ?? 0;
      use(g, p, 'Potion', t);
      expect(stats(c)).toEqual([5 + times, 5 + times]);
      expect(p.hp + p.armor).toBe(health - times); // Its Recoil too.
      expect(p.counters.used).toBe(used + times); // Water's count.
      use(g, p, 'Pearl'); // Not used on a Pokémon: once.
      expect(stats(c)).toEqual([5 + times + 1, 5 + times + 1]);
      use(g, p, 'X Attack', t); // Every item used on a friend is cast that often.
      expect(stats(c)).toEqual([5 + times * 2 + 1, 5 + times * 2 + 1]);
    }
  });
  it('Oranguru casts Rare Candy again on what the Pokémon became, and Feraligatr buffs that one', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Machop');
    put(g, p, 'Oranguru'); put(g, p, 'Feraligatr');
    const total = poolTotal(g), was = stats(t);
    use(g, p, 'Rare Candy', t);
    expect(card(p.board[0].card).badge).toBe(Math.min(6, card('Machop').badge + 2));
    expect(stats(p.board[0])).toEqual([was[0] + 4, was[1] + 4]);
    expect(poolTotal(g)).toBe(total);
  });
  it('Oranguru casts every other item on a friend twice too', () => {
    const fresh = (card: string) => { const { g, p } = newGame(); const t = put(g, p, card); put(g, p, 'Oranguru'); p.counters.used = 0; return { g, p, t }; };
    {
      const { g, p, t } = fresh('Charmander');
      p.hand = [];
      use(g, p, 'Friend Ball', t);
      expect(p.hand).toHaveLength(2);
    }
    {
      const { g, p, t } = fresh('Charmander');
      use(g, p, 'Pokéblock', t);
      expect(p.typeMart).toHaveLength(2);
    }
    {
      const { g, p, t } = fresh('Charmander');
      let burns = 0;
      g.onIncinerate = () => burns++;
      p.shop = Array.from({ length: 7 }, (_, i) => ({ card: 'Machop', atk: 0, hp: 0, frozen: false, id: 7000 + i }));
      use(g, p, 'Lava Cookie', t);
      expect(burns).toBe(6);
    }
    {
      const { g, p, t } = fresh('Charmander');
      use(g, p, 'Metronome', t);
      expect(p.log.filter(l => l.includes('Metronome used')).length).toBeGreaterThan(2);
    }
    {
      const { g, p, t } = fresh('Sunkern'); // Shiny once: the second cast finds it Shiny already.
      use(g, p, 'Shiny Charm', t);
      expect([t.shiny, ...stats(t)]).toEqual([true, card('Sunkern').atk * 2, card('Sunkern').hp * 2]);
      expect(p.counters.used).toBe(2);
    }
    {
      const { g, p, t } = fresh('Charmander'); // Sold once.
      const gold = p.gold, o = stats(p.board[1]);
      use(g, p, 'Baton Pass', t);
      expect(p.gold).toBe(gold + 1);
      expect(stats(p.board[0])).toEqual([o[0] + card('Charmander').atk, o[1] + card('Charmander').hp]);
      expect(p.counters.used).toBe(2);
    }
  });
  it('Oranguru leaves cards used on a Mart Pokémon at one cast', () => {
    const { g, p } = newGame();
    put(g, p, 'Oranguru');
    const c = put(g, p, 'Charizard');
    p.counters.used = 0;
    p.shop = [{ card: 'Machop', atk: 0, hp: 0, frozen: false, id: 7000 }];
    const slot = () => [p.shop[0]!.atk, p.shop[0]!.hp];
    use(g, p, 'Potion', undefined, { mart: 7000 });
    expect(slot()).toEqual([2, 2]);
    expect(stats(c)).toEqual([6, 6]);
    p.hand = [{ kind: 'gem', id: 1 }];
    g.play(0, 0, { mart: 7000 });
    expect(slot()).toEqual([3, 3]);
    p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 2 }];
    g.play(0, 0, { mart: 7000 });
    expect(slot()).toEqual([5, 3]);
    expect(p.counters.used).toBe(3);
  });
  it('each time Oranguru repeats a TM counts for Water, and the next one already has it', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Sunkern');
    put(g, p, 'Oranguru');
    const water = Object.keys(CARD_FX).find(n => CARD_FX[n].move?.text(() => 0, 0, 1).includes("for every 3 items you've used"))!;
    p.counters.used = 2;
    p.hand = [{ kind: 'move', from: water, m: 1, id: 1 }];
    g.play(0, 0, { target: t.uid });
    expect(stats(t)).toEqual([3 + 1 + 2, 3 + 1 + 2]);
    expect(p.counters.used).toBe(4);
  });
  it('a Shiny Feraligatr gives +4/+4', () => {
    const { g, p } = newGame();
    put(g, p, 'Feraligatr', { shiny: true });
    const t = put(g, p, 'Sunkern');
    use(g, p, 'Potion', t);
    expect(stats(t)).toEqual([3 + 2 + 4, 3 + 2 + 4]);
  });
  it('Water counts go up every 3 cards used from the hand', () => {
    const { g, p } = newGame();
    const pa = put(g, p, 'Suicune');
    const base = stats(pa);
    p.counters.used = 3;
    give(g, p, 'Totodile');
    playNamed(g, p, 'Totodile');
    expect(stats(pa)).toEqual([base[0] + 2, base[1] + 2]);
  });
  it('Quaquaval gives a higher-badge Water Pokémon each turn it starts on your field', () => {
    const { g, p } = newGame();
    const q = put(g, p, 'Quaquaval');
    g.startTurn(); g.startTurn();
    expect(q.prog.lvl).toBe(2);
    const mv = p.hand.filter(h => h.kind === 'move').at(-1);
    expect(mv && mv.kind === 'move' && mv.lvl).toBe(2);
    p.hand = p.hand.filter(h => h.kind === 'move');
    g.play(0, p.hand.length - 1);
    const got = g.handUnits(p);
    expect(got.length).toBe(1);
    expect(SHOP_CARDS.find(c => c.name === got[0].card)!.badge).toBe(3);
  });
});
