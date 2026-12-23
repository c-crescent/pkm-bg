/** Flying (docs/types-bg.md, Flying): the lobby, its cards, Feathers and Flying in combat. */
import { describe, expect, it } from 'vitest';
import { Combat, type Owner } from '../../src/core/combat';
import { RULES } from '../../src/core/data';
import { CARD_FX, FEATHERS } from '../../src/core/effects';
import { Game } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import { isType } from '../../src/core/units';
import { give, newGame, playNamed, poolTotal, put, setShop, side, stats, unit, use } from '../helpers';

const run = (a: ReturnType<typeof unit>[], b: ReturnType<typeof unit>[], seed = 1, ea = {}, eb = {}) =>
  new Combat([side(a, ea), side(b, eb)], new Rng(seed), { record: true });
/** A text-less Pokémon. */
const blank = (atk: number, hp: number, kw: ReturnType<typeof unit>['kw'] = []) => unit('Sunkern', { atk, hp, kw });
const punch = (atk = 50, hp = 100) => blank(atk, hp);
const owner = (o: Partial<Owner> = {}): Owner => ({
  hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, itemBonus() {}, martBuff() {}, cardBuff() {},
  addItem() {}, addCard() {}, addMove() {}, randomItem() {}, randomPokemon: () => undefined, lobby: () => [], ...o,
});

describe('for Flying', () => {
  /** Counts an event on a Munchlax, which has no reaction of its own. */
  const counting = (type: 'gain' | 'discover', run: (seen: number[]) => void) => {
    const fx = CARD_FX.Munchlax, had = fx.on, seen: number[] = [];
    fx.on = { [type]: (_c: unknown, ev: { amount?: number }) => { seen.push(ev.amount ?? 1); } } as never;
    try { run(seen); } finally { fx.on = had; }
  };
  it('a card is in the lobby when any of its types is', () => {
    const g = new Game({ seed: 1, humans: 1 });
    g.rotation = ['Water', 'Grass', 'Dark', 'Flying'] as never;
    for (const n of ['Charizard', 'Ho-Oh', 'Reshiram', 'Buzzwole', 'Hawlucha', 'Drampa', 'Garchomp']) expect(g.inRotation(n), n).toBe(false);
    for (const n of ['Murkrow', 'Tropius', 'Suicune', 'Terapagos', 'Chatot', 'Noibat', 'Scovillain', 'Yveltal', 'Dracovish']) expect(g.inRotation(n), n).toBe(true);
    g.rotation = ['Fire', 'Fighting'] as never;
    for (const n of ['Scovillain', 'Reshiram', 'Buzzwole']) expect(g.inRotation(n), n).toBe(true);
    for (const n of ['Yveltal', 'Suicune', 'Noibat']) expect(g.inRotation(n), n).toBe(false);
  });
  it('₽ gained: effects and sales now, next turn\'s ₽ once per source as it arrives, never the turn\'s own', () => counting('gain', seen => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax');
    const sold = put(g, p, 'Riolu');
    use(g, p, 'Pearl');
    g.sell(0, sold.uid);
    expect(seen).toEqual([1, 1]);
    use(g, p, 'Relic Coin'); use(g, p, 'Relic Coin');
    expect(seen).toEqual([1, 1]);
    g.startTurn();
    expect(seen).toEqual([1, 1, 2, 2]);
    g.startTurn();
    expect(seen).toEqual([1, 1, 2, 2]);
  }));
  const flying = () => { const x = newGame(1, 'Cynthia', ['Fire', 'Water', 'Grass', 'Dark', 'Flying']); x.p.gold = 30; return x; };
  it('a lobby draws 5 of the 11 types', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) { const r = new Game({ seed, humans: 1 }).rotation; expect(new Set(r).size).toBe(5); r.forEach(t => seen.add(t)); }
    expect(seen.size).toBe(11);
  });
  it('Minior is always Shiny at 2/2, and three of them do not evolve', () => {
    const { g, p } = flying();
    for (let i = 0; i < 3; i++) g.addCard(p, 'Minior');
    expect(g.handUnits(p).map(u => [u.card, u.shiny, u.atk, u.hp])).toEqual(Array(3).fill(['Minior', true, 2, 2]));
  });
  it('Corvisquire activates once a turn for ₽1, and again once Shiny', () => {
    const { g, p } = flying();
    const u = put(g, p, 'Corvisquire');
    expect(g.activate(0, u.uid).ok).toBe(true);
    expect(g.activate(0, u.uid).ok).toBe(false);
    expect([p.gold, p.goldNext]).toEqual([29, 2]);
    use(g, p, 'Shiny Charm', u);
    expect(g.activate(0, u.uid).ok).toBe(true);
    expect(p.goldNext).toBe(6);
  });
  it('Corviknight repeats Feathers, and each time counts as an item used', () => {
    const { g, p } = flying();
    const k = put(g, p, 'Corviknight'); put(g, p, 'Noibat');
    use(g, p, 'Pretty Feather');
    expect(p.gold).toBe(34);
    expect(p.counters.used).toBe(2);
    expect(k.atk).toBe(8 + 2);
  });
  it('Altaria gives 2 HP and 1 more per ₽ spent', () => {
    const { g, p } = flying();
    const t = put(g, p, 'Tornadus');
    p.turn.spent = 5;
    give(g, p, 'Altaria'); playNamed(g, p, 'Altaria', { target: t.uid });
    expect(stats(t)).toEqual([3, 7 + 7]);
  });
  it('Pelipper counts ₽ spent past each 5; Flamigo counts Flying Pokémon got; Wingull gains HP with Atk', () => {
    const { g, p } = flying();
    const w = put(g, p, 'Wingull'), s = put(g, p, 'Flamigo'), pe = put(g, p, 'Pelipper');
    pe.prog.spent = 4;
    setShop(p, 'Doduo'); g.buy(0, 0);
    expect(stats(w)).toEqual([2 + 3, 5 + 1 + 1]);
    expect([pe.prog.spent, s.prog.got]).toEqual([7, 1]);
  });
  it('Squawkabilly, sold, refreshes the Mart with Flying Pokémon and takes a random one, or 2 Shiny', () => {
    const { g, p } = flying();
    p.badge = 4;
    const total = () => poolTotal(g);
    for (const shiny of [false, true]) {
      p.hand = []; setShop(p, 'Machop');
      g.pool.Machop--;
      const items = p.itemShop.map(s => s?.item), before = total();
      g.sell(0, put(g, p, 'Squawkabilly', { shiny }).uid);
      const got = g.handUnits(p), left = p.shop.filter(s => !!s);
      expect(got).toHaveLength(shiny ? 2 : 1);
      expect([...got, ...left].every(x => isType(x.card, 'Flying'))).toBe(true);
      expect(left).toHaveLength(p.shop.length - got.length);
      expect(p.itemShop.map(s => s?.item)).toEqual(items);
      expect(total()).toBe(before); // No copy is made or lost.
    }
    p.hand = Array.from({ length: RULES.handSize }, (_, i) => ({ kind: 'gem' as const, id: 8000 + i }));
    g.sell(0, put(g, p, 'Squawkabilly').uid);
    expect(g.handUnits(p)).toHaveLength(0);
    expect(p.shop.every(s => !!s)).toBe(true);
  });
  it('Swablu sells for ₽3, or ₽6 Shiny', () => {
    const { g, p } = flying();
    expect([false, true].map(shiny => { const u = put(g, p, 'Swablu', { shiny }), had = p.gold; g.sell(0, u.uid); return p.gold - had; })).toEqual([3, 6]);
  });
  const items = (p: Player) => p.hand.flatMap(h => (h.kind === 'item' ? [h.item] : []));
  it('Doduo pays ₽1 next turn, and ₽2 Shiny', () => {
    const { g, p } = flying();
    give(g, p, 'Doduo'); playNamed(g, p, 'Doduo');
    expect(p.goldNext).toBe(1);
    give(g, p, 'Doduo').shiny = true; playNamed(g, p, 'Doduo');
    expect(p.goldNext).toBe(3);
  });
  it('Rookidee raises the Atk your Mart items give, for the rest of the game', () => {
    const { g, p } = flying();
    give(g, p, 'Rookidee'); playNamed(g, p, 'Rookidee');
    const t = put(g, p, 'Machop'), [atk, hp] = stats(t);
    use(g, p, 'Super Potion', t);
    expect(stats(t)).toEqual([atk + 4 + 1, hp + 8]);
  });
  it('Cramorant gets a Feather at the end of the turn, and Bombirdier one on its Debut and one on its Aftermath', () => {
    const { g, p } = flying();
    const c = put(g, p, 'Cramorant');
    g.runTrigger(p, c, 'rest');
    expect(items(p)).toHaveLength(1);
    give(g, p, 'Bombirdier'); playNamed(g, p, 'Bombirdier');
    expect(items(p)).toHaveLength(2);
    g.runTrigger(p, p.board.find(u => u.card === 'Bombirdier')!, 'aftermath');
    expect(items(p)).toHaveLength(3);
    for (const n of items(p)) expect(FEATHERS).toContain(n);
  });
  it('Drifloon leaves a Pearl, and 2 Shiny', () => {
    const { g, p } = flying();
    g.runTrigger(p, put(g, p, 'Drifloon'), 'aftermath');
    expect(items(p)).toEqual(['Pearl']);
    g.runTrigger(p, put(g, p, 'Drifloon', { shiny: true }), 'aftermath');
    expect(items(p)).toEqual(['Pearl', 'Pearl', 'Pearl']);
  });
  it('Noibat gives every Pokémon Atk for each Mart item used, and Noivern only Flying ones; a Gem is not a Mart item', () => {
    const { g, p } = flying();
    const bat = put(g, p, 'Noibat'), vern = put(g, p, 'Noivern'), m = put(g, p, 'Machop');
    const was = [bat, vern, m].map(stats);
    const grew = () => [bat, vern, m].map((u, i) => [u.atk - was[i][0], u.hp - was[i][1]]);
    use(g, p, 'Pearl');
    expect(grew()).toEqual([[4, 2], [4, 2], [1, 0]]);
    p.hand.push({ kind: 'gem', id: 6000 });
    g.play(0, p.hand.length - 1, { target: m.uid });
    expect(grew().slice(0, 2)).toEqual([[4, 2], [4, 2]]);
  });
  it('Tornadus gives your Flying Pokémon +1/+1 for each gain, itself included', () => {
    const { g, p } = flying();
    const t = put(g, p, 'Tornadus'), m = put(g, p, 'Machop'), sold = put(g, p, 'Riolu'), had = stats(m);
    use(g, p, 'Pearl');
    g.sell(0, sold.uid);
    expect(stats(t)).toEqual([3 + 2, 7 + 2]);
    expect(stats(m)).toEqual(had);
    use(g, p, 'Relic Coin');
    expect(stats(t)).toEqual([5, 9]);
    g.startTurn();
    expect(stats(t)).toEqual([6, 10]);
  });
  it('Drifblim gets a Mart item on every 5th gain, whatever the amount', () => {
    const { g, p } = flying();
    const d = put(g, p, 'Drifblim');
    for (let i = 0; i < 4; i++) use(g, p, 'Pearl');
    expect([d.prog.gained, items(p).length]).toEqual([4, 0]);
    use(g, p, 'Pretty Feather');
    expect([d.prog.gained, items(p).length]).toEqual([5, 1]);
  });
  it('Braviary gets a Feather for every ₽10 spent, and keeps what is left over', () => {
    const { g, p } = flying();
    const b = put(g, p, 'Braviary');
    b.prog.spent = 9;
    setShop(p, 'Doduo'); g.buy(0, 0);
    expect(items(p)).toHaveLength(1);
    expect(FEATHERS).toContain(items(p)[0]);
    expect(b.prog.spent % 10).toBe(2);
  });
  it('Discover is heard once per choice, for Pokémon and items', () => counting('discover', seen => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax');
    g.discover(p, 'pokemon', { badge: 1 }, 'x');
    expect(seen).toHaveLength(0);
    g.choose(0, 0);
    expect(seen).toHaveLength(1);
    g.discover(p, 'item', {}, 'x');
    g.choose(0, 0);
    expect(seen).toHaveLength(2);
  }));
});

describe('Flying in combat', () => {
  it('Rufflet gets a Feather each time it attacks (not when attacked), and Drifloon a Pearl when it faints', () => {
    const got: string[] = [];
    const o = owner({ addItem: n => { got.push(n); } });
    const c = run([unit('Rufflet', { atk: 1, hp: 100 })], [blank(0, 9)], 1, { owner: o });
    c.run();
    const attacks = c.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).length;
    expect(attacks).toBeGreaterThan(1);
    expect(got).toHaveLength(attacks);
    for (const n of got) expect(FEATHERS).toContain(n);
    got.length = 0;
    run([unit('Drifloon', { hp: 1 })], [punch()], 1, { owner: o }).run();
    expect(got).toEqual(['Pearl']);
  });
  it('Dodrio also hits the Pokémon beside its target', () => {
    const c = run([unit('Dodrio', { atk: 3, hp: 100 })], [blank(0, 3), blank(0, 3, ['taunt']), blank(0, 3)]);
    expect(c.run().winner).toBe(0);
    expect(c.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0)).toHaveLength(1);
  });
  it('Wingull gains HP with the Atk it gets in combat', () => {
    const w = unit('Wingull', { atk: 1, hp: 10 });
    const c = run([w], [blank(0, 1)]), cu = c.boards[0][0];
    c.buff(cu, 2, 0);
    expect([cu.atk, cu.hp]).toEqual([3, 11]);
  });
});
