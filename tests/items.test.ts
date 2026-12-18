import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { aiPickTrainer } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { card } from '../src/core/data';
import type { Player, Unit } from '../src/core/types';
import { unitKeywords } from '../src/core/units';

function newGame(seed = 1, trainer = 'Cynthia'): { g: Game; p: Player } {
  const g = new Game({ seed, humans: 1, trainers: [trainer] });
  for (const pl of g.players) if (!pl.human) aiPickTrainer(g, pl.id);
  g.pickTrainer(0, trainer);
  return { g, p: g.players[0] };
}
function put(g: Game, p: Player, name: string): Unit {
  const u = g.newUnit(name);
  p.board.push(u);
  return u;
}
const stats = (u: Unit) => [u.atk, u.hp];
function use(g: Game, p: Player, item: string, target?: Unit, args = {}) {
  p.hand.push({ kind: 'item', item, id: 5000 });
  return g.play(0, p.hand.length - 1, { target: target?.uid, ...args });
}
/** A Mart of these Pokémon, their copies taken from the pool. */
function setShop(g: Game, p: Player, ...names: string[]) {
  for (const s of p.shop) if (s) g.pool[s.card]++;
  p.shop = names.map((n, i) => { g.pool[n]--; return { card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i }; });
}
const settle = (g: Game) => { for (let i = 0; i < 20 && g.players[0].pending.length; i++) g.choose(0, null); };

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
    expect(use(g, p, 'Leftovers', undefined, { mart: 7000 }).ok).toBe(false);
  });
  it('Gems work on the Mart', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    p.hand.push({ kind: 'gem', id: 900 });
    expect(g.play(0, p.hand.length - 1, { mart: 7000 }).ok).toBe(true);
    expect([p.shop[0]!.atk, p.shop[0]!.hp, p.shop[0]!.gems]).toEqual([1, 1, 1]);
  });
  it('what lasts until your next turn ends in the Mart too', () => {
    const { g, p } = newGame();
    setShop(g, p, 'Charmander');
    const s = p.shop[0]!;
    g.withMart(p, s, u => { u.atk += 3; u.temp.atk += 3; });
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
    expect(names).not.toContain('Gem Day');
    expect(names).toContain('Pearl');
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
    use(g, p, 'Shiny Charm', u);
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
