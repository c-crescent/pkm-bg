/** Fire (docs/types-bg.md, Fire): its cards and items. */
import { describe, expect, it } from 'vitest';
import { card } from '../../src/core/data';
import { give, newGame, playNamed, put, setShop, settle, stats, use } from '../helpers';

describe('Fire', () => {
  it('Charmander takes Recoil 1 for +2/+2 after another Fire Pokémon, armor first', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander');
    give(g, p, 'Vulpix');
    p.board = [c]; // Vulpix would undo the Recoil
    const armor = p.armor;
    give(g, p, 'Heatmor');
    playNamed(g, p, 'Heatmor');
    expect(stats(c)).toEqual([1 + 2, 3 + 2]);
    expect(p.armor).toBe(armor - 1);
  });
  it('a lethal Recoil knocks you out at once', () => {
    const { g, p } = newGame();
    p.hp = 1; p.armor = 0;
    g.recoil(p, 3);
    expect(p.alive).toBe(false);
  });
  it('Vulpix undoes Recoil and gains +0/+2', () => {
    const { g, p } = newGame();
    const v = put(g, p, 'Vulpix');
    p.hp = 1; p.armor = 0;
    g.recoil(p, 3);
    expect([p.alive, p.hp]).toEqual([true, 1]);
    expect(stats(v)).toEqual([4, 2 + 2]);
  });
  it('Charmeleon pays for 2 rerolls a turn with Recoil', () => {
    const { g, p } = newGame();
    put(g, p, 'Charmeleon');
    p.gold = 0; p.armor = 0;
    const hp = p.hp;
    expect(g.reroll(0).ok).toBe(true);
    expect(g.reroll(0).ok).toBe(true);
    expect(g.reroll(0).ok).toBe(false);
    expect(p.hp).toBe(hp - 2);
  });
  it('a new Charmeleon has its own 2 rerolls, whether the used one was sold or stayed', () => {
    for (const sold of [true, false]) {
      const { g, p } = newGame();
      const old = put(g, p, 'Charmeleon');
      g.reroll(0); g.reroll(0);
      expect(g.rerollPrice(p)).toBe('gold');
      if (sold) expect(g.sell(0, old.uid).ok).toBe(true);
      give(g, p, 'Charmeleon');
      playNamed(g, p, 'Charmeleon');
      p.gold = 0;
      expect([g.reroll(0).ok, g.reroll(0).ok, g.reroll(0).ok]).toEqual([true, true, false]);
    }
  });
  it('two Charmeleon side by side still pay for 2 rerolls, and a Shiny one for 4', () => {
    for (const [shiny, n] of [[false, 2], [true, 4]] as const) {
      const { g, p } = newGame();
      put(g, p, 'Charmeleon'); put(g, p, 'Charmeleon', { shiny });
      p.gold = 0;
      for (let i = 0; i < n; i++) expect(g.reroll(0).ok).toBe(true);
      expect(g.reroll(0).ok).toBe(false);
    }
  });
  it('Volcanion costs Recoil 3 instead of ₽', () => {
    const { g, p } = newGame();
    setShop(p, 'Volcanion');
    p.gold = 0; p.armor = 0;
    const hp = p.hp;
    expect(g.buy(0, 0).ok).toBe(true);
    expect([p.hp, p.gold]).toEqual([hp - 3, 0]);
  });
  it('Numel makes a Fire Pokémon Incinerate a Mart Pokémon, returning its copy', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander');
    setShop(p, 'Sunkern');
    give(g, p, 'Numel');
    const told: unknown[] = [];
    g.onIncinerate = (_p, s, into) => { told.push([s.card, into.card, p.shop.includes(s)]); };
    playNamed(g, p, 'Numel', { target: c.uid });
    g.choose(0, 0);
    expect(told).toEqual([['Sunkern', 'Charmander', true]]); // Still in the Mart, so the screen can show it burn.
    expect(stats(c)).toEqual([1 + 2 + 3, 3 + 2 + 3]); // Numel is Fire too, so Charmander also takes its Recoil
    expect(p.shop.filter(Boolean).length).toBe(0);
  });
  it('Numel does nothing without another friendly Fire Pokémon, and never Incinerates for itself', () => {
    const { g, p } = newGame();
    setShop(p, 'Sunkern');
    give(g, p, 'Numel');
    playNamed(g, p, 'Numel');
    expect(p.pending.length).toBe(0);
    expect(p.shop.filter(Boolean).length).toBe(1);
  });
  it('Oricorio gives Mart Pokémon +1/+2 for the rest of the game for each card used on it, and Oranguru repeats it', () => {
    for (const [own, ora, per] of [[false, null, 1], [true, null, 2], [false, false, 2], [false, true, 3]] as const) {
      const { g, p } = newGame();
      const o = put(g, p, 'Oricorio (Baile Style)', { shiny: own }), other = put(g, p, 'Sunkern');
      if (ora !== null) put(g, p, 'Oranguru', { shiny: ora });
      const lit: string[] = [];
      g.onReact = (_p, u) => { lit.push(u.card); };
      use(g, p, 'Potion', other); // On another Pokémon, or on none: nothing.
      use(g, p, 'Pearl');
      expect([p.martBuff, lit]).toEqual([[0, 0], []]);
      use(g, p, 'Potion', o);
      expect(p.martBuff).toEqual([per, 2 * per]);
      p.hand = [{ kind: 'gem', id: 1 }];
      g.play(0, 0, { target: o.uid });
      p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 2 }];
      g.play(0, 0, { target: o.uid });
      expect(p.martBuff).toEqual([3 * per, 6 * per]);
      g.reroll(0);
      expect(p.shop.every(s => !s || (s.atk >= 3 * per && s.hp >= 6 * per))).toBe(true);
    }
  });
  it('Golduck gives Rain Dance each turn: Mart items give an extra +1/+1 for the rest of the game, and it adds up', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Sunkern');
    put(g, p, 'Oranguru'); // Rain Dance isn't used on a Pokémon, so it isn't repeated.
    give(g, p, 'Golduck');
    playNamed(g, p, 'Golduck');
    const rain = p.hand.findIndex(h => h.kind === 'move' && h.from === 'Golduck');
    expect(g.play(0, rain).ok).toBe(true);
    expect(p.itemBonus).toEqual([1, 1]);
    p.hand = [{ kind: 'move', from: 'Golduck', m: 2, id: 1 }]; // From a Shiny.
    g.play(0, 0);
    expect(p.itemBonus).toEqual([3, 3]);
    p.board = [t];
    use(g, p, 'Potion', t);
    expect(stats(t)).toEqual([3 + 2 + 3, 3 + 2 + 3]);
    p.hand = [{ kind: 'gem', id: 2 }]; // Not a Mart item.
    g.play(0, 0, { target: t.uid });
    expect(stats(t)).toEqual([9, 9]);
  });
  it('Litleo Incinerates a random Mart Pokémon, and a Shiny one for double its stats', () => {
    for (const shiny of [false, true]) {
      const { g, p } = newGame();
      setShop(p, 'Sunkern', 'Sunkern');
      p.hand = [{ kind: 'unit', unit: g.newUnit('Litleo', { shiny }) }];
      playNamed(g, p, 'Litleo');
      expect(p.shop.filter(Boolean).length).toBe(1);
      const k = shiny ? 2 : 1, s = card('Sunkern'), l = card('Litleo');
      expect(stats(p.board[0])).toEqual([(l.atk + s.atk) * k, (l.hp + s.hp) * k]);
    }
  });
  it("a Pokémon's Discover never offers a copy of itself (Torkoal, Spiritomb, Celebi, Kecleon)", () => {
    const { g, p } = newGame();
    p.badge = 6;
    for (const [name, kind] of [['Torkoal', 'debut'], ['Celebi', 'runaway'], ['Kecleon', 'runaway']] as const) {
      const u = put(g, p, name);
      if (name === 'Kecleon') u.prog.lvl = 1; // Badge 2, its own.
      for (let i = 0; i < 40; i++) {
        g.runTrigger(p, u, kind);
        const pd = p.pending.shift();
        expect(pd?.kind === 'discover' && pd.options.length > 0, name).toBe(true);
        expect(pd?.kind === 'discover' && pd.options, name).not.toContain(name);
      }
    }
  });
  it('Itemfinder never fills the Mart with Itemfinders', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { g, p } = newGame(seed);
      p.badge = 5;
      use(g, p, 'Itemfinder');
      expect(p.itemShop.length).toBeGreaterThan(0);
      expect(p.itemShop.map(s => s?.item)).not.toContain('Itemfinder');
    }
  });
  it('Mystery Gift never Discovers a Mystery Gift', () => {
    const { g, p } = newGame();
    p.badge = 5;
    for (let i = 0; i < 40; i++) {
      use(g, p, 'Mystery Gift');
      g.choose(0, 1);
      const pd = p.pending.shift();
      expect(pd?.kind === 'discover' && pd.options.length > 0).toBe(true);
      expect(pd?.kind === 'discover' && pd.options).not.toContain('Mystery Gift');
    }
  });
  it('End of Turn (Rest) runs as the Mart phase ends, before the fights, and closes the Mart', () => {
    const { g, p } = newGame();
    const u = put(g, p, 'Passimian');
    const turn = g.turn;
    g.endShop();
    expect(g.turn).toBe(turn);
    expect(p.hand.some(h => h.kind === 'item' && h.item === 'Gem Day')).toBe(true);
    expect(g.reroll(0).ok).toBe(false);
    expect(g.fight().length).toBeGreaterThan(0);
    expect(g.turn).toBe(turn + 1);
    expect(g.rested).toBe(false);
    expect(p.board).toContain(u);
  });
  it('a taught Rest stays through evolution (no Mart item teaches one since Leftovers left in 0.7)', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander');
    c.taught.push('rest+3/+3');
    g.runTrigger(p, c, 'rest');
    expect(stats(c)).toEqual([1 + 3, 3 + 3]);
    put(g, p, 'Charmander'); put(g, p, 'Charmander');
    g.checkEvolutions(p);
    settle(g);
    expect(g.handUnits(p)[0].taught).toEqual(['rest+3/+3']);
  });
});
