import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { Combat } from '../src/core/combat';
import { ITEMS, RULES, card, item } from '../src/core/data';
import { ITEM_FX } from '../src/core/effects';
import type { Player } from '../src/core/types';
import { unitKeywords } from '../src/core/units';
import { PSYCHIC, newGame, put, stats, use } from './helpers';
/** A Mart of these Pokémon, their copies taken from the pool. */
function setShop(g: Game, p: Player, ...names: string[]) {
  for (const s of p.shop) if (s) g.pool[s.card]++;
  p.shop = names.map((n, i) => { g.pool[n]--; return { card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i }; });
}

describe('Mart targeting', () => {
  it('"a Pokémon" can be in the Mart, and keeps what it got when bought', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    expect(use(g, p, 'Potion', undefined, { mart: 7000 }).ok).toBe(true);
    expect(use(g, p, 'Poké Doll', undefined, { mart: 7000 }).ok).toBe(true);
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([2, 5]);
    p.gold = 10;
    g.buy(0, 0);
    const u = g.handUnits(p)[0];
    expect(stats(u)).toEqual([1 + 2, 3 + 5]);
    expect(unitKeywords(u)).toContain('taunt');
  });
  it('"a friendly Pokémon" can\'t be in the Mart', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    expect(use(g, p, 'Baton Pass', undefined, { mart: 7000 }).ok).toBe(false);
  });
  it('Gems work on the Mart', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    p.hand.push({ kind: 'gem', id: 900 });
    expect(g.play(0, p.hand.length - 1, { mart: 7000 }).ok).toBe(true);
    expect([p.shop[0]!.atk, p.shop[0]!.hp, p.shop[0]!.gems]).toEqual([1, 1, { n: 1, atk: 1, hp: 1 }]);
  });
  it('what lasts until your next turn ends in the Mart too', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    const s = p.shop[0]!;
    g.withMart(s, u => { u.atk += 3; u.temp.atk += 3; });
    s.frozen = true;
    expect(s.atk).toBe(3);
    g.endTurn(); // Combat, then the next turn starts.
    expect(p.shop.find(x => x?.id === 7000)?.atk).toBe(0);
  });
});

describe('Mart items', () => {
  it('gated items need their type in the lobby, not on the field', () => {
    const { g, p } = newGame();
    p.badge = 5;
    const names = g.martItems(p);
    expect(names).toContain('Lava Cookie');
    expect(names).toContain('Spell Tag');
    expect(names).not.toContain('Health Feather');
    expect(names).toContain('Pearl');
  });
  it('Gem Day is in the Mart from Badge 3 while Fighting is in the lobby', () => {
    const { g, p } = newGame();
    p.badge = 2;
    expect(g.martItems(p)).not.toContain('Gem Day');
    p.badge = 3;
    expect(g.martItems(p)).toContain('Gem Day');
    g.rotation = ['Fire', 'Water', 'Grass', 'Dark'] as never;
    expect(g.martItems(p)).not.toContain('Gem Day');
  });
  it('Explorer Kit costs Recoil 3, not ₽', () => {
    const { g, p } = newGame();
    p.itemShop = [{ item: 'Explorer Kit', frozen: false, id: 1 }];
    p.gold = 0;
    const hp = p.hp + p.armor;
    expect(g.buyItem(0, 0).ok).toBe(true);
    expect(p.hp + p.armor).toBe(hp - 3);
  });
  it('Lure Ball takes a random Mart Pokémon for free', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    p.gold = 0;
    use(g, p, 'Lure Ball');
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Charmander']);
    expect(p.shop[0]).toBeNull();
  });
  it('Careful Mint gives +4/+6 more at the start of the next turn after a win', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Charmander');
    use(g, p, 'Careful Mint', u);
    expect(stats(u)).toEqual([3, 6]);
    (g as unknown as { afterCombat(p: Player, won: boolean | null): void }).afterCombat(p, true);
    (g as unknown as { resolveLater(p: Player): void }).resolveLater(p);
    expect(stats(u)).toEqual([7, 12]);
  });
  it('Pay Day: ₽3 after a win, ₽1 after a tie, nothing after a loss', () => {
    for (const [won, gold] of [[true, 3], [null, 1], [false, 0]] as const) {
      const { g, p } = newGame();
      use(g, p, 'Pay Day');
      const before = p.goldNext;
      (g as unknown as { afterCombat(p: Player, won: boolean | null): void }).afterCombat(p, won);
      expect(p.goldNext - before).toBe(gold);
    }
  });
  it('Prankster items happen at the start of the next combat, once', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Machop');
    use(g, p, 'Thick Club');
    use(g, p, 'False Swipe');
    expect(p.prank.map(x => x.item)).toEqual(['Thick Club', 'False Swipe']);
    const foe = g.newUnit('Snorlax');
    const cb = new Combat([{ ...g.side(p), units: [u] }, { units: [foe], badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true });
    cb.run();
    const start = cb.frames.find(f => f.text.startsWith('Thick Club'))!;
    expect(start.boards[0][0].atk).toBe(card('Machop').atk * 2);
    expect(cb.frames.some(f => f.text.startsWith('False Swipe') && f.boards[1][0].hp === 1)).toBe(true);
  });
  it('Poké Toy gives Taunt, or takes it away, printed or not', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Charmander');
    use(g, p, 'Poké Toy', u);
    expect(unitKeywords(u)).toContain('taunt');
    use(g, p, 'Poké Toy', u);
    expect(unitKeywords(u)).not.toContain('taunt');
    expect(stats(u)).toEqual([1 + 2, 3 + 4]);
  });
  it('Nature Power and Pokéblock buff the Mart Pokémon they are used on, once', () => {
    for (const [name, n] of [['Nature Power', 2], ['Pokéblock', 3]] as const) {
      const { g, p } = newGame();
      const slot = (id: number) => ({ card: 'Machop', atk: 1, hp: 1, frozen: false, id });
      p.shop = [slot(7000), slot(7001)];
      expect(use(g, p, name, undefined, { mart: 7000 }).ok).toBe(true);
      expect(p.shop.map(s => [s!.atk, s!.hp])).toEqual([[1 + n, 1 + n], [1 + n, 1 + n]]);
    }
  });

  it('Pokéblock buffs a Mart Pokémon once, even if it shares both types', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Charmander');
    use(g, p, 'Pokéblock', u);
    expect(p.typeMart).toEqual([{ types: ['Fire'], atk: 3, hp: 3 }]);
    g.refreshShop(p);
    for (const s of p.shop) if (s) expect(s.atk >= 3).toBe(card(s.card).types.includes('Fire'));
  });
  it('Big Root gives half the stats of the Mart Pokémon with the most HP, which stays', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Sunkern');
    setShop(g, p, 'Charmander');
    p.shop[0]!.atk = 4; p.shop[0]!.hp = 5; // 5/8
    use(g, p, 'Big Root', u);
    expect(stats(u)).toEqual([card('Sunkern').atk + 2, card('Sunkern').hp + 4]);
    expect(p.shop[0]?.card).toBe('Charmander');
  });
  it('Shiny Charm doubles printed stats and keeps what it gained', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Charmander');
    u.atk += 5;
    const told: (number | string)[][] = [];
    g.onShiny = (_p, x) => { told.push([x.card, x.atk]); };
    use(g, p, 'Shiny Charm', u);
    expect(told).toEqual([['Charmander', 1 + 5]]); // Before the stats, so the screen can show the flash first.
    expect(u.shiny).toBe(true);
    expect(stats(u)).toEqual([2 + 5, 6]);
    expect(use(g, p, 'Shiny Charm', u).ok).toBe(false);
  });
  it('Baton Pass sells a Pokémon and gives its stats to another', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Charmander'), b = put(g, p, 'Machop');
    const gold = p.gold;
    use(g, p, 'Baton Pass', a);
    expect(p.board).toEqual([b]);
    expect(p.gold).toBe(gold + 1);
    expect(stats(b)).toEqual([card('Machop').atk + 1, card('Machop').hp + 3]);
  });
  it('Itemfinder fills the Mart with items until it is refreshed', () => {
    const { g, p } = newGame();
    const n = g.shopSize(p) + p.itemShop.length;
    use(g, p, 'Itemfinder');
    expect(p.shop).toEqual([]);
    expect(p.itemShop.length).toBe(n);
    g.refreshShop(p);
    expect(p.shop.length).toBe(g.shopSize(p));
  });
  it('Poké Flute refreshes the Mart with Pokémon sharing a type', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Charmander');
    use(g, p, 'Poké Flute', u);
    expect(p.shop.filter(Boolean).length).toBeGreaterThan(0);
    for (const s of p.shop) if (s) expect(card(s.card).types).toContain('Fire');
  });
  it('Ability Capsule replaces the trainer skill, not the trainer', () => {
    const { g, p } = newGame();
    use(g, p, 'Ability Capsule');
    expect(p.pending[0]).toMatchObject({ kind: 'option' });
    g.choose(0, 0);
    expect(p.skill).not.toBe('Cynthia');
    expect(p.trainer).toBe('Cynthia');
  });
  it('Odd Keystone raises maximum ₽ by 2 when discarded', () => {
    const { g, p } = newGame();
    p.hand.push({ kind: 'item', item: 'Odd Keystone', id: 1 });
    const max = p.maxGoldBonus;
    g.discard(p, p.hand.length - 1);
    expect(p.maxGoldBonus).toBe(max + 2);
  });
  it('Escape Rope gets a plain copy from the last opponent\'s field', () => {
    const { g, p } = newGame();
    p.lastOpponentBoard = ['Machamp'];
    use(g, p, 'Escape Rope');
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Machamp']);
  });
  it('Metronome uses 2 random Mart items', () => {
    const { g, p } = newGame();
    put(g, p, 'Charmander');
    expect(use(g, p, 'Metronome', p.board[0]).ok).toBe(true);
    expect(p.log.filter(l => l.includes('Metronome used')).length).toBeLessThanOrEqual(2);
  });
  it('Jungle Healing gives a random Mart Pokémon +10/+10 after each reroll', () => {
    const { g, p } = newGame();
    use(g, p, 'Jungle Healing');
    p.gold = 5;
    g.reroll(0);
    expect(p.shop.some(s => s && s.atk >= 10 && s.hp >= 10)).toBe(true);
  });
});

describe('extra stats on Mart items', () => {
  /** Every stat the player has anywhere after using the item: now, waiting, and for the rest of the game. */
  const total = (name: string, extra: [number, number], option: number) => {
    const { g, p } = newGame(3, 'Cynthia', item(name).type === 'Psychic' ? PSYCHIC : undefined);
    p.badge = 6;
    const [u] = ['Bulbasaur', 'Suicune', 'Murkrow', 'Machop'].map(n => put(g, p, n)); // One for every item that asks for a type.
    u.kw.push('shield'); // Metal Coat.
    p.hand = [{ kind: 'item', item: name, id: 5000 }];
    p.itemBonus = extra;
    expect((ITEM_FX[name].target ? g.play(0, 0, { target: u.uid }) : g.play(0, 0, {})).ok, `${name} is used`).toBe(true);
    for (let i = 0; i < 10 && p.pending.length; i++) g.choose(0, option);
    const held = [...p.board, ...p.shop, ...p.prank, ...p.later, ...p.typeMart].map(x => (x && 'atk' in x ? [x.atk, x.hp] : [0, 0]));
    const all = [...held, p.shopBuff, p.martBuff, p.darkBuff, ...p.healing, ...Object.values(p.typeBuff), p.deity ?? [0, 0]];
    return [0, 1].map(k => all.reduce((s, b) => s + b[k], 0));
  };
  it.each(ITEMS.filter(i => ITEM_FX[i.name].stats).map(i => i.name))('%s gives them', name => {
    for (const option of [0, 1]) {
      const plain = total(name, [0, 0], option), more = total(name, [1, 1], option);
      expect(more[0], 'Atk').toBeGreaterThan(plain[0]);
      expect(more[1], 'HP').toBeGreaterThan(plain[1]);
    }
  });
  it('they count again each time an item buffs the same Pokémon', () => {
    /** How many times each Pokémon gets the extra: the target (first), then the rest. */
    const hits = (name: string, field: string[], later = false) => {
      const run = (n: number) => {
        const { g, p } = newGame(), us = field.map(x => put(g, p, x));
        p.itemBonus = [n, n];
        use(g, p, name, us[0]);
        while (p.pending.length) g.choose(0, later ? 1 : 0);
        if (later) (g as unknown as { resolveLater(p: Player): void }).resolveLater(p);
        return us.map(u => stats(u)[0]);
      };
      const plain = run(0);
      return run(100).map((x, i) => (x - plain[i]) / 100);
    };
    expect(hits('Muddy Water', ['Totodile', 'Charmander'])).toEqual([2, 1]);
    expect(hits('Dragon Fang', ['Garchomp', 'Gible', 'Metagross', 'Totodile'])).toEqual([3, 2, 2, 1]);
    expect(hits('Cell Battery', ['Pichu', 'Shinx', 'Totodile'])).toEqual([2, 1, 0]);
    expect(hits('Exp. Candy XL', ['Totodile', 'Charmander'])).toEqual([2, 2]);
    expect(hits('Enigma Berry', ['Totodile', 'Charmander'])).toEqual([2, 0]);
    expect(hits('Quick Claw', ['Totodile', 'Charmander'], true)).toEqual([2, 2]);
    expect(hits('Big Malasada', ['Totodile', 'Metagross'])).toEqual([2, 0]); // Stalwart is on the field.
    expect(hits('Light Clay', ['Totodile', 'Charmander'])).toEqual([1, 1]);
    expect(hits('Potion', ['Runerigus', 'Totodile'])).toEqual([2, 1]); // The Potion, then its Light Clay.
  });
  it('every item with stats in its text is marked as giving them', () => {
    // Gem Day is about Gems.
    const not = ['Gem Day'];
    expect(ITEMS.filter(i => /\+\d/.test(i.text) && !ITEM_FX[i.name].stats).map(i => i.name).sort()).toEqual(not);
  });
  it('Jungle Healing keeps the extra it was used with', () => {
    const { g, p } = newGame();
    p.gold = 10;
    p.itemBonus = [2, 1];
    use(g, p, 'Jungle Healing');
    p.itemBonus = [5, 5];
    g.reroll(0);
    expect(p.shop.filter(s => s && s.atk === 12 && s.hp === 11)).toHaveLength(1);
  });
});

describe('The item pool', () => {
  const show = (p: Player, ...names: string[]) => { p.itemShop = names.map((n, i) => ({ item: n, frozen: false, id: 8000 + i })); };
  const full = (n: string) => RULES.itemCopies[item(n).badge - 1];
  /** Marts with no items, so every copy is in the pool. */
  const clear = (g: Game) => { for (const q of g.players) q.itemShop = []; };

  it('has 5/7/9/11/9/7 copies by badge, less those in any Mart', () => {
    expect(RULES.itemCopies).toEqual([5, 7, 9, 11, 9, 7]);
    const { g, p } = newGame();
    clear(g);
    for (const i of g.martItems({ ...p, badge: 6 })) expect(g.itemsLeft(i)).toBe(full(i));
    show(p, 'Potion'); show(g.players[3], 'Potion');
    expect(g.itemsLeft('Potion')).toBe(3);
  });
  it('gets a copy back when it is bought, not when it is used', () => {
    const { g, p } = newGame();
    clear(g); show(p, 'Potion'); p.gold = 10;
    expect(g.itemsLeft('Potion')).toBe(4);
    expect(g.buyItem(0, 0).ok).toBe(true);
    expect(p.hand.some(h => h.kind === 'item' && h.item === 'Potion')).toBe(true);
    expect(g.itemsLeft('Potion')).toBe(5);
  });
  it('never offers an item with every copy in other Marts', () => {
    const { g, p } = newGame();
    clear(g);
    const names = g.martItems(p), only = names[0];
    names.slice(1).forEach((n, i) => { const q = g.players[1 + (i % 7)]; for (let k = 0; k < full(n); k++) q.itemShop.push({ item: n, frozen: false, id: 8100 + i * 20 + k }); });
    for (let i = 0; i < 20; i++) { g.refreshShop(p); expect(p.itemShop.map(s => s?.item)).toEqual([only]); }
    for (let k = 0; k < full(only); k++) g.players[1].itemShop.push({ item: only, frozen: false, id: 9000 + k });
    g.refreshShop(p);
    expect(p.itemShop).toEqual([null]);
  });
  it('rolls each item as often as it has copies, and no item twice in a Mart', () => {
    const { g, p } = newGame();
    clear(g); p.badge = 6;
    const seen = [0, 0, 0, 0, 0, 0], n = 6000;
    for (let i = 0; i < n; i++) {
      g.refreshShop(p);
      const [a, b] = p.itemShop.map(s => s!.item);
      expect(a).not.toBe(b);
      seen[item(a).badge - 1]++;
    }
    const names = g.martItems(p), total = names.reduce((s, x) => s + full(x), 0);
    for (let b = 1; b <= 6; b++) {
      const want = names.filter(x => item(x).badge === b).length * RULES.itemCopies[b - 1] / total;
      expect(Math.abs(seen[b - 1] / n - want), `Badge ${b}`).toBeLessThan(0.025);
    }
  });
  it('keeps to the copies there are when a Mart fills with items', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { g, p } = newGame(seed);
      p.badge = 2; // The fewest items to fill a Mart with, once Itemfinder is out.
      use(g, p, 'Itemfinder');
      const n = new Map<string, number>();
      for (const q of g.players) for (const s of q.itemShop) if (s) n.set(s.item, (n.get(s.item) ?? 0) + 1);
      for (const [x, k] of n) expect(k, x).toBeLessThanOrEqual(full(x));
      expect(p.itemShop.every(Boolean)).toBe(true);
    }
  });
});
