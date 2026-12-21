/** Grass (docs/types-bg.md, Grass): its cards and items. */
import { describe, expect, it } from 'vitest';
import { SHOP_CARDS } from '../../src/core/data';
import { alwaysShiny } from '../../src/core/units';
import { INITIAL, give, newGame, playNamed, poolTotal, put, setShop, settle, stats, use } from '../helpers';

describe('Grass', () => {
  it('Grass Mart buffs reach only Grass, now and later', () => {
    const { g, p } = newGame();
    setShop(p, 'Sunkern', 'Charmander');
    give(g, p, 'Capsakid');
    playNamed(g, p, 'Capsakid');
    expect(p.shop.map(s => s && [s.atk, s.hp])).toEqual([[1, 1], [0, 0]]);
    expect(p.shopBuff).toEqual([1, 1]);
  });
  it('Maractus (Bountiful Bedrock) gets a random Grass Pokémon at the end of every 2nd turn, 2 when Shiny', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Maractus');
    expect(stats(m)).toEqual([3, 4]);
    // Cards taken from the pool (three of one would evolve, so the hand can't be counted).
    const taken = (() => { const n0 = () => Object.values(g.pool).reduce((a, b) => a + b, 0); const start = n0(); return () => start - n0(); })();
    g.runTrigger(p, m, 'rest');
    expect(taken()).toBe(0);
    g.runTrigger(p, m, 'rest');
    expect(taken()).toBe(1);
    g.runTrigger(p, m, 'rest');
    expect(taken()).toBe(1);
    use(g, p, 'Shiny Charm', m);
    g.runTrigger(p, p.board[0], 'rest');
    expect(taken()).toBe(3);
  });
  it('Tropius (Living Prison) Activates for ₽1 and gains the stats of the next Pokémon bought this turn, double when Shiny', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Tropius');
    expect(stats(t)).toEqual([4, 5]);
    p.gold = 30; p.hand = [];
    p.shop = [{ card: 'Bulbasaur', atk: 1, hp: 2, frozen: false, id: 7000 }, { card: 'Bulbasaur', atk: 0, hp: 0, frozen: false, id: 7001 }];
    expect(g.buy(0, 0).ok).toBe(true); // Not armed yet: nothing.
    expect(stats(t)).toEqual([4, 5]);
    p.shop = [{ card: 'Bulbasaur', atk: 1, hp: 2, frozen: false, id: 7002 }, { card: 'Bulbasaur', atk: 0, hp: 0, frozen: false, id: 7003 }];
    const gold = p.gold;
    expect(g.activate(0, t.uid).ok).toBe(true);
    expect(g.activate(0, t.uid).ok).toBe(false);
    expect(p.gold).toBe(gold - 1);
    expect(g.buy(0, 0).ok).toBe(true);
    expect(stats(t)).toEqual([4 + 3 + 1, 5 + 3 + 2]); // Bulbasaur 3/3, with the Mart's +1/+2.
    expect(g.buy(0, 1).ok).toBe(true); // Only the next one.
    expect(stats(t)).toEqual([8, 10]);
    // Shiny: it Activates again, and doubles.
    use(g, p, 'Shiny Charm', t);
    const [a, h] = stats(t);
    p.shop = [{ card: 'Bulbasaur', atk: 0, hp: 0, frozen: false, id: 7004 }];
    expect(g.activate(0, t.uid).ok).toBe(true);
    expect(g.buy(0, 0).ok).toBe(true);
    expect(stats(t)).toEqual([a + 6, h + 6]);
  });
  it('the Ballers improve each time one is sold', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Sunkern');
    const a = put(g, p, 'Deerling (Summer Form)');
    g.sell(0, a.uid);
    const b = put(g, p, 'Deerling (Summer Form)');
    g.sell(0, b.uid);
    expect(stats(t)).toEqual([3 + 1 + 2, 3]);
  });
  it('a triple of a Pokémon that can evolve asks: its next stage first, or its Shiny self', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    const pd = p.pending[0];
    if (pd?.kind !== 'form') throw new Error('no form choice');
    expect(pd.options).toEqual(['Charmeleon', 'Charmander']);
    expect(pd.shinies).toEqual([false, true]);
    expect(g.handUnits(p)).toEqual([]); // the three are gone, nothing is made until you choose
    g.choose(0, 1);
    const u = g.handUnits(p)[0];
    expect([u.card, u.shiny]).toEqual(['Charmander', true]);
    expect(p.hand.some(h => h.kind === 'present')).toBe(true);
    g.addCard(p, 'Charmander'); g.addCard(p, 'Charmander'); g.addCard(p, 'Charmander');
    expect(p.pending[0]?.kind).toBe('form'); // a Shiny does not count toward the next triple
  });
  it('knows when one more copy would complete a triple', () => {
    const { g, p } = newGame();
    expect(g.wouldEvolve(p, 'Charmander')).toBe(false);
    put(g, p, 'Charmander');
    expect(g.wouldEvolve(p, 'Charmander')).toBe(false);
    put(g, p, 'Charmander');
    expect(g.wouldEvolve(p, 'Charmander')).toBe(true);
    expect(g.wouldEvolve(p, 'Squirtle')).toBe(false);
  });
  it('skipping the choice evolves', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    g.choose(0, null);
    expect(g.handUnits(p).map(u => [u.card, u.shiny])).toEqual([['Charmeleon', false]]);
  });
  it('a Pokémon with no further stage still goes Shiny with no question', () => {
    const { g, p } = newGame();
    const last = SHOP_CARDS.find(c => c.from && !c.evolutions.length && !c.special && !alwaysShiny(c.name))!;
    for (let i = 0; i < 3; i++) g.addCard(p, last.name);
    expect(p.pending.length).toBe(0);
    expect(g.handUnits(p).some(u => u.card === last.name && u.shiny)).toBe(true);
  });
  it('Ogerpon triples with any Grass Pokémon', () => {
    const { g, p } = newGame();
    give(g, p, 'Bulbasaur'); give(g, p, 'Bulbasaur'); give(g, p, 'Ogerpon');
    g.checkEvolutions(p);
    settle(g);
    expect(g.handUnits(p).map(u => u.card)).toContain('Ivysaur');
  });
  it('Zarude: spending ₽7 gets a Jungle Healing; once used, each reroll gives a Mart Pokémon +10/+10', () => {
    const { g, p } = newGame();
    put(g, p, 'Zarude');
    p.gold = 20;
    for (let i = 0; i < 7; i++) g.reroll(0);
    expect(p.healing).toEqual([]);
    const i = p.hand.findIndex(h => h.kind === 'item' && h.item === 'Jungle Healing');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(g.play(0, i, {}).ok).toBe(true);
    expect(p.healing).toEqual([[10, 10]]);
    g.reroll(0);
    expect(p.shop.some(s => s && s.atk >= 10)).toBe(true);
  });
  it('Ferroseed merges onto a Grass Pokémon with Magnet Pull', () => {
    const { g, p } = newGame();
    const b = put(g, p, 'Bulbasaur');
    give(g, p, 'Ferroseed');
    expect(playNamed(g, p, 'Ferroseed', { target: b.uid }).ok).toBe(true);
    expect(p.board.length).toBe(1);
    expect(stats(b)).toEqual([3 + 5, 3 + 6]);
    expect(poolTotal(g)).toBe(INITIAL);
  });

  it('3 Sunkern become a Sunflora with a Present', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) g.addCard(p, 'Sunkern');
    settle(g);
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind))).toEqual(['Sunflora', 'present']);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});
