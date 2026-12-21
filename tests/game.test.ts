import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { aiPickTrainer, aiTurn } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { CARDS, ITEMS, RULES, SHOP_CARDS, card, isCard } from '../src/core/data';
import { CARD_FX, CHOOSE_ONE_ITEMS, FEATHERS, ITEM_FX, teaPicks } from '../src/core/effects';
import type { Player, Unit } from '../src/core/types';
import { alwaysShiny, isType, unitKeywords } from '../src/core/units';
import { lastingEffects } from '../src/core/lasting';
import { GEM, itemRemote } from '../src/ui/sprites';
import { INITIAL, LOBBY_CARDS, give, newGame, poolTotal, put, settle, stats, use } from './helpers';

describe('setup and economy (GDD §3)', () => {
  it('fills the pool from every Mart card, and keeps every copy', () => {
    const { g } = newGame();
    expect(INITIAL).toBe(LOBBY_CARDS.reduce((s, c) => s + RULES.copies[c.badge - 1], 0));
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('starts with 3 gold, 3 shop slots, 1 item slot and 30 HP plus armor', () => {
    const { g, p } = newGame();
    expect(g.turn).toBe(1);
    expect(p.gold).toBe(3);
    expect(p.shop.length).toBe(3);
    expect(p.itemShop.length).toBe(1);
    expect(p.hp).toBe(30);
    expect(p.armor).toBe(17); // Cynthia
  });
  it('raises gold by 1 per turn to a cap of 12, and drops the badge cost by 1', () => {
    const { g, p } = newGame();
    expect(p.badgeCost).toBe(5);
    for (let t = 2; t <= 12; t++) {
      g.endTurn();
      if (!p.alive || g.phase !== 'recruit') return;
      expect(p.gold).toBe(Math.min(12, t + 2) + 0);
    }
  });
  it('lets you buy a badge, which resets the cost', () => {
    const { g, p } = newGame();
    p.gold = 10;
    expect(g.buyBadge(0).ok).toBe(true);
    expect(p.badge).toBe(2);
    expect(p.badgeCost).toBe(7);
  });
  it('buys for 3, sells for 1 and returns copies to the pool', () => {
    const { g, p } = newGame();
    p.shop = [{ card: 'Charmander', atk: 0, hp: 0, frozen: false, id: 900 }]; // A card whose Debut or sale changes nothing here.
    const slot = 0;
    const name = p.shop[slot]!.card;
    const before = g.pool[name];
    expect(g.buy(0, slot).ok).toBe(true);
    expect(p.gold).toBe(0);
    expect(g.play(0, 0).ok).toBe(true);
    const u = p.board[0];
    expect(g.sell(0, u.uid).ok).toBe(true);
    expect(g.pool[name]).toBe(before + 1);
    expect(p.gold).toBe(1);
  });
  it('rerolls for 1 gold and returns the old shop', () => {
    const { g, p } = newGame();
    const total = poolTotal(g);
    expect(g.reroll(0).ok).toBe(true);
    expect(p.gold).toBe(2);
    expect(poolTotal(g)).toBe(total);
  });
  it('keeps a frozen shop for the next turn', () => {
    const { g, p } = newGame();
    const names = p.shop.map(s => s!.card);
    g.freeze(0);
    g.endTurn();
    expect(p.shop.slice(0, 3).map(s => s?.card)).toEqual(names);
  });
  it('refills the slots bought from a frozen shop, and keeps the rest', () => {
    const { g, p } = newGame();
    const names = p.shop.map(s => s!.card);
    g.freeze(0);
    expect(g.buy(0, 1).ok).toBe(true);
    expect(p.shop[1]).toBeNull();
    g.endTurn();
    expect(p.shop[0]?.card).toBe(names[0]);
    expect(p.shop[2]?.card).toBe(names[2]);
    expect(p.shop[1]).not.toBeNull();
    expect(p.shop.every(s => s && !s.frozen)).toBe(true);
  });
});

describe('evolution (GDD §8)', () => {
  it('gives every player a different trainer, with bots picking after you and named after theirs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Game({ seed, humans: 1, humanName: 'Ana' });
      const mine = g.offers[0][3];
      expect(g.pickTrainer(0, mine).ok).toBe(true);
      expect(g.phase).toBe('trainer');
      g.offers[1] = [mine];
      expect(g.pickTrainer(1, mine).ok).toBe(false);
      g.offers[1] = [];
      for (const p of g.players) if (!p.human) aiPickTrainer(g, p.id);
      expect(g.phase).toBe('recruit');
      expect(new Set(g.players.map(p => p.trainer)).size).toBe(8);
      expect(g.players.map(p => p.name)).toEqual(['Ana', ...g.players.slice(1).map(p => p.trainer)]);
    }
  });

  it('keeps a Present until it is played, at the badge it was earned for', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    settle(g);
    p.badge = 4;
    g.endTurn();
    expect(p.pending.length).toBe(0);
    const i = p.hand.findIndex(h => h.kind === 'present');
    expect(g.play(0, i).ok).toBe(true);
    expect(p.hand.some(h => h.kind === 'present')).toBe(false);
    const pd = p.pending[0];
    if (pd?.kind !== 'discover') throw new Error('no Discover');
    expect(pd.options.length).toBe(3);
    expect(pd.options.every(n => SHOP_CARDS.find(c => c.name === n)!.badge === 2)).toBe(true);
    g.choose(0, 1);
    expect(g.handUnits(p).some(u => u.card === pd.options[1])).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Rare Candy turns a Pokémon into one of the next badge, keeping its stats', () => {
    const { g, p } = newGame();
    give(g, p, 'Machop');
    g.play(0, 0);
    p.board[0].atk = 9; p.board[0].hp = 9;
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(card(p.board[0].card).badge).toBe(card('Machop').badge + 1);
    expect(stats(p.board[0])).toEqual([9, 9]);
    expect(p.hand.length).toBe(0);
    expect(p.pending.length).toBe(0);
  });
  it('Rare Candy turns a Badge 6 Pokémon into a different Badge 6 one', () => {
    const { g, p } = newGame();
    const top = g.lobbyCards().find(n => card(n).badge === 6)!;
    give(g, p, top);
    g.play(0, 0);
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(card(p.board[0].card).badge).toBe(6);
    expect(p.board[0].card).not.toBe(top);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Rare Candy reports its evolution, so the screen can play it', () => {
    const { g, p } = newGame();
    give(g, p, 'Machop');
    g.play(0, 0);
    const before = p.board[0];
    const seen: { from: Unit[]; item?: string; to: Unit }[] = [];
    g.onEvolve = (_p, e) => seen.push(e);
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    g.play(0, 0, { target: before.uid });
    expect(seen).toHaveLength(1);
    expect(seen[0].to.card).not.toBe('Machop');
    expect(seen[0]).toMatchObject({ from: [before], item: 'Rare Candy', to: p.board[0] });
  });
});

const playNamed = (g: Game, p: Player, name: string, args = {}) => g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit.card === name), args);
function setShop(p: Player, ...names: string[]) { p.shop = names.map((n, i) => ({ card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i })); }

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
  it('Litleo Incinerates a random Mart Pokémon, and a Shiny one two', () => {
    for (const [shiny, left] of [[false, 1], [true, 0]] as const) {
      const { g, p } = newGame();
      setShop(p, 'Sunkern', 'Sunkern');
      p.hand = [{ kind: 'unit', unit: g.newUnit('Litleo', { shiny }) }];
      playNamed(g, p, 'Litleo');
      expect(p.shop.filter(Boolean).length).toBe(left);
      expect(p.board[0].atk).toBeGreaterThan(card('Litleo').atk * (shiny ? 2 : 1));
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

describe('Water', () => {
  it("Tapu Fini's Debut uses Muddy Water: +3/+3, and Water another +3/+3", () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Totodile'), f = put(g, p, 'Charmander');
    give(g, p, 'Tapu Fini');
    playNamed(g, p, 'Tapu Fini');
    expect(stats(w)).toEqual([1 + 6, 4 + 6]);
    expect(stats(f)).toEqual([1 + 3, 3 + 3]);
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
  it('a Shiny Wailord gets a new copy of a TM used on it, twice per turn', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Wailord', { shiny: true });
    p.hand = [{ kind: 'move', from: 'Totodile', m: 1, id: 1 }];
    for (let i = 0; i < 3; i++) g.play(0, 0, { target: w.uid });
    expect(p.hand.length).toBe(0);
    expect(p.turn[`wailord${w.uid}`]).toBe(2);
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

describe('Dark', () => {
  it('Spiritomb knocks out a Dark Pokémon for good, with its Aftermath, and Discovers a Dark one', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Murkrow');
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: m.uid });
    expect(p.board.map(u => u.card)).toEqual(['Spiritomb']);
    expect(p.pending[0]).toMatchObject({ kind: 'discover' });
    g.choose(0, 0);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Alolan Rattata knocked out outside combat raises every Rattata for good', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Alolan Rattata'), b = put(g, p, 'Alolan Rattata');
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: a.uid });
    settle(g);
    expect(b.atk).toBe(SHOP_CARDS.find(c => c.name === 'Alolan Rattata')!.atk + 4);
    expect(p.cardBuff['Alolan Rattata']).toEqual([4, 2]);
  });
  it('a Shiny Alolan Rattata gets +8/+4 for each Rattata knocked out this game, also ones before it went Shiny', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Alolan Rattata'), b = put(g, p, 'Alolan Rattata'), s = put(g, p, 'Alolan Rattata', { shiny: true });
    const base = stats(s);
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: a.uid });
    settle(g);
    expect(stats(s)).toEqual([base[0] + 8, base[1] + 4]);
    use(g, p, 'Shiny Charm', b);
    const plain = SHOP_CARDS.find(c => c.name === 'Alolan Rattata')!;
    expect(stats(b)).toEqual([plain.atk * 2 + 8, plain.hp * 2 + 4]);
  });
  it('Spell Tag finds a Dark Pokémon that is knocked out if played this turn', () => {
    const { g, p } = newGame();
    use(g, p, 'Spell Tag');
    g.choose(0, 0);
    const u = g.handUnits(p)[0];
    expect(u.prog.doomed).toBe(g.turn);
    const sturdy = unitKeywords(u).includes('revive');
    g.play(0, p.hand.findIndex(h => h.kind === 'unit'));
    settle(g);
    // With Sturdy it hangs on at 1 HP (Sturdy works in the Mart phase too).
    expect(p.board.some(x => x.uid === u.uid)).toBe(sturdy);
    if (sturdy) expect(u.hp).toBe(1);
  });

  it('a Spell Tag knock-out triggers the Pokémon\'s Aftermath', () => {
    const { g, p } = newGame();
    const absol = give(g, p, 'Absol');
    absol.prog.doomed = g.turn;
    const before = p.darkBuff[0];
    playNamed(g, p, 'Absol');
    settle(g);
    expect(p.board.includes(absol)).toBe(false); // Knocked out…
    expect(p.darkBuff[0]).toBe(before + 6); // …and its Aftermath gave Dark Pokémon +6 Atk.
    const darkrai = give(g, p, 'Darkrai');
    darkrai.prog.doomed = g.turn;
    const items = p.hand.filter(h => h.kind === 'item').length;
    playNamed(g, p, 'Darkrai');
    settle(g);
    expect(p.hand.filter(h => h.kind === 'item' && h.item === 'Spell Tag').length).toBeGreaterThan(0);
    expect(p.hand.filter(h => h.kind === 'item').length).toBe(items + 1);
  });
  it('tokens only appear in combat', () => {
    const { g, p } = newGame();
    const x = put(g, p, 'Gastly');
    g.runTrigger(p, x, 'aftermath');
    expect(p.board.length).toBe(1);
  });
});

describe('Normal', () => {
  it('Nature Power also buffs Mart Pokémon that share a type', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Totodile');
    setShop(p, 'Froakie', 'Charmander');
    use(g, p, 'Nature Power', w);
    expect(stats(w)).toEqual([1 + 2, 4 + 2]);
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([2, 2]);
    expect([p.shop[1]!.atk, p.shop[1]!.hp]).toEqual([0, 0]);
  });
  it('Tea covers the most types: a dual type gives way to a single type', () => {
    // Greedy would give Fire to the Fire/Water Pokémon and leave Water uncovered.
    expect(teaPicks([['Fire', 'Water'], ['Fire']]).sort()).toEqual([0, 1]);
    expect(teaPicks([['Fire'], ['Fire'], ['Grass', 'Normal']])).toHaveLength(2);
    expect(teaPicks([])).toEqual([]);
  });
  it('Pearl and Gem Day count as Mart items', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charizard');
    use(g, p, 'Pearl');
    expect(stats(c)).toEqual([5 + 1, 5 + 1]);
    use(g, p, 'Gem Day');
    settle(g);
    expect(stats(c)).toEqual([5 + 2, 5 + 2]);
    expect(p.gemBonus).toEqual([1, 0]); // Arm Day
  });
  it('type-support cards only appear when their type is in the lobby', () => {
    const g = new Game({ seed: 1, humans: 1 });
    g.rotation = ['Fire', 'Water', 'Grass', 'Dark'] as never;
    expect(g.inRotation('Miltank')).toBe(false);
    expect(g.inRotation('Cyclizar')).toBe(true);
  });
  it('Terapagos repeats Debut', () => {
    const { g, p } = newGame();
    put(g, p, 'Terapagos');
    give(g, p, 'Snorlax'); playNamed(g, p, 'Snorlax');
    expect(p.hand.filter(h => h.kind === 'item').length).toBe(4);
  });
  it('Munchlax finishes Training after 4 buys', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Munchlax');
    p.gold = 20;
    for (let i = 0; i < 4; i++) { setShop(p, 'Sunkern'); g.buy(0, 0); }
    expect(stats(m)).toEqual([SHOP_CARDS.find(c => c.name === 'Munchlax')!.atk + 4, SHOP_CARDS.find(c => c.name === 'Munchlax')!.hp + 4]);
  });
  it('Honey gives every Mart Pokémon +2/+2 for the rest of the game', () => {
    const { g, p } = newGame();
    use(g, p, 'Honey');
    expect(p.martBuff).toEqual([2, 2]);
    g.reroll(0);
    expect(p.shop.every(s => !s || s.atk === 2)).toBe(true);
  });
  it('Nature Power buffs every Pokémon sharing a type with the target', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Charmander'), b = put(g, p, 'Scovillain'), c = put(g, p, 'Sunkern');
    use(g, p, 'Nature Power', a);
    expect([a.atk, b.atk, c.atk]).toEqual([1 + 2, 4 + 2, 3]); // Scovillain is Grass/Fire
  });
  it('random and discovered items are Mart items the player can use', () => {
    const { g, p } = newGame();
    p.badge = 6;
    put(g, p, 'Charmander');
    g.randomItem(p, 30);
    for (const h of p.hand) {
      if (h.kind !== 'item') continue;
      const d = ITEMS.find(i => i.name === h.item)!;
      // Type items are gated by the lobby's types, not by the field (0.3).
      expect(d.kind === 'Neutral' || (d.kind === 'Type' && g.rotation.includes(d.type!)), h.item).toBe(true);
    }
  });

  it('trainer skills cost money and have a per-turn limit', () => {
    const { g, p } = newGame(1, 'Cynthia');
    p.gold = 10;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(7);
    expect(g.useSkill(0).ok).toBe(false);
  });
});

describe('every card and item', () => {
  const settleAll = (g: Game) => { for (let i = 0; i < 50 && g.players[0].pending.length; i++) g.choose(0, null); expect(g.players[0].pending.length).toBe(0); };
  const sane = (p: Player, what: string) => {
    for (const u of [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))]) {
      expect(Number.isFinite(u.atk) && Number.isFinite(u.hp) && u.atk >= 0 && u.hp >= 1, `${what}: ${u.card} ${u.atk}/${u.hp}`).toBe(true);
    }
    expect(p.hand.length, what).toBeLessThanOrEqual(RULES.handSize);
    expect(p.board.length, what).toBeLessThanOrEqual(RULES.boardSize);
  };
  const COMPANY = ['Oranguru', 'Terapagos', 'Castform', 'Ditto'];
  const ready = (card: string, shiny = false) => {
    const { g, p } = newGame();
    p.badge = 6; p.armor = 500; p.gold = 50;
    g.reroll(0);
    for (const n of COMPANY) put(g, p, n);
    p.hand = [{ kind: 'gem', id: 1 }, { kind: 'unit', unit: g.newUnit('Sunkern') }];
    if (card) p.hand.push({ kind: 'unit', unit: g.newUnit(card, { shiny }) });
    return { g, p };
  };
  for (const shiny of [false, true]) {
    it(`works in the shop and in a fight${shiny ? ' when Shiny' : ''}`, () => {
      for (const c of CARDS) {
        const { g, p } = ready(c.name, shiny);
        const total = poolTotal(g);
        expect(g.play(0, 2).ok, c.name).toBe(true); settleAll(g);
        const u = p.board.find(x => x.card === c.name)!;
        for (const h of [...p.hand]) if (h.kind === 'move') { g.play(0, p.hand.indexOf(h), { target: u.uid }); settleAll(g); }
        g.discard(p, 0); settleAll(g);
        g.reroll(0); settleAll(g);
        use(g, p, 'Exp. Share'); settleAll(g);
        g.recoil(p, 1); settleAll(g);
        for (const k of ['rest', 'anticipation', 'aftermath'] as const) { g.runTrigger(p, u, k); settleAll(g); }
        sane(p, c.name);
        const units = [u, ...COMPANY.slice(0, 3).map(n => g.newUnit(n)), g.newUnit('Houndour')];
        const foes = ['Machamp', 'Honchkrow', 'Kangaskhan', 'Annihilape', 'Gengar'].map(n => g.newUnit(n));
        const r = new Combat([{ ...g.side(p), units }, { units: foes, badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
        for (const f of r.frames) for (const b of f.boards) expect(b.length, c.name).toBeLessThanOrEqual(RULES.boardSize);
        expect(new Set(r.frames.at(-1)!.boards.flat().map(x => x.uid)).size).toBe(r.frames.at(-1)!.boards.flat().length);
        sane(p, c.name);
        if (p.board.includes(u)) { g.sell(0, u.uid); settleAll(g); }
        g.startTurn(); settleAll(g);
        sane(p, c.name);
        expect(poolTotal(g), c.name).toBe(total);
      }
    });
  }
});

describe('the computer player', () => {
  it('uses its TMs and Gems and answers questions', () => {
    const { g } = newGame(5);
    const p = g.players[1];
    p.shop = []; p.itemShop = []; p.gold = 0; p.board = []; p.hand = []; p.pending = [];
    put(g, p, 'Wailmer');
    give(g, p, 'Froakie'); give(g, p, 'Mankey');
    aiTurn(g, p);
    expect(p.pending.length).toBe(0);
    expect(p.hand.filter(h => h.kind === 'move' || h.kind === 'gem').length).toBe(0);
    expect(p.counters.used).toBeGreaterThan(0);
  });
  it("Cynthia's AI takes Amulet Coin first on turns 1, 2 and 3", () => {
    const { g } = newGame(5);
    const p = g.players[1];
    p.skill = 'Cynthia';
    for (let t = 1; t <= 3; t++) {
      expect(g.turn).toBe(t);
      aiTurn(g, p);
      expect(p.maxGoldBonus, `turn ${t}`).toBe(t);
      g.endTurn(aiTurn);
      if (!p.alive) break;
    }
  });
  it('knocks out only Sturdy Pokémon outside combat (Spiritomb, Spell Tag, Agatha)', () => {
    const { g } = newGame(5);
    const p = g.players[1];
    p.skill = 'Cynthia'; // A skill that leaves the field alone (Lyra would copy the Rattata).
    const bare = () => { p.shop = []; p.itemShop = []; p.gold = 0; p.pending = []; };
    // Spiritomb waits while its only target would be gone for good…
    bare(); p.board = []; p.hand = [];
    const rattata = put(g, p, 'Alolan Rattata');
    give(g, p, 'Spiritomb');
    aiTurn(g, p);
    expect(p.board.map(u => u.card)).toEqual(['Alolan Rattata']);
    expect(p.board[0]).toBe(rattata);
    // …and knocks out a Sturdy one, which comes back.
    bare(); const gastly = put(g, p, 'Gastly');
    aiTurn(g, p);
    expect(p.board.some(u => u.card === 'Spiritomb')).toBe(true);
    expect(p.board).toContain(gastly);
    expect(p.board).toContain(rattata);
    // A Spell Tag find waits a turn, unless it has Sturdy.
    bare(); p.board = []; p.hand = [];
    give(g, p, 'Absol').prog.doomed = g.turn;
    aiTurn(g, p);
    expect(p.board.length).toBe(0);
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Absol']);
    // Agatha's skill skips a Pokémon without Sturdy.
    bare(); p.hand = []; p.board = [];
    put(g, p, 'Alolan Rattata');
    p.skill = 'Agatha'; p.badge = 6; p.gold = 1;
    aiTurn(g, p);
    expect(p.board.map(u => u.card)).toEqual(['Alolan Rattata']);
  });
  it('endless mode: at the end of every turn the rivals\' fields grow by 1.5x, rounded down', () => {
    const { g, p } = newGame();
    const [, a, b, ...rest] = g.players;
    p.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    p.hp = 17; p.armor = 0;
    for (const q of rest) g.recoil(q, 99);
    for (const q of [a, b]) { q.board = []; q.hp = 1; q.armor = 0; }
    for (let i = 0; i < 6 && g.phase !== 'over'; i++) g.endTurn();
    expect(g.keepGoing(0).ok).toBe(true);
    const mine = p.board[0], theirs = a.board[0] ?? g.newUnit('Sunkern');
    a.board = [theirs]; b.board = [];
    theirs.atk = 200; theirs.hp = 200;
    const [pa, ph] = [mine.atk, mine.hp];
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) { g.endTurn(); seen.push(theirs.atk); expect(theirs.hp).toBe(theirs.atk); }
    expect(seen.slice(0, 3)).toEqual([300, 450, 675]);
    expect(seen[3]).toBe(1012);
    expect([mine.atk, mine.hp]).toEqual([pa, ph]); // The champion's own field stays as it is.
  });
  it('endless mode: the champion keeps going, and #2 and #3 come back, with more ₽ every turn', () => {
    const { g, p } = newGame();
    const [, a, b, ...rest] = g.players;
    const win = () => { for (const q of [a, b]) { q.board = []; q.hp = 1; q.armor = 0; } };
    expect(g.keepGoing(0).ok).toBe(false); // Nobody has won yet.
    p.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    p.hp = 17; p.armor = 0;
    for (const q of rest) g.recoil(q, 99);
    put(g, b, 'Sunkern');
    for (let i = 0; i < 6 && g.phase !== 'over'; i++) { win(); g.endTurn(); }
    expect([p.placement, g.phase]).toEqual([1, 'over']);
    expect(g.endlessGold(a)).toBe(0);

    const turn = g.turn;
    expect(g.keepGoing(0).ok).toBe(true);
    expect([g.phase, g.turn, p.hp, g.endless!.rounds]).toEqual(['recruit', turn + 1, 17, 0]);
    expect(g.alive().map(q => q.id)).toEqual([0, 1, 2]);
    expect([a.hp, b.hp]).toEqual([1, 1]);
    expect([a.gold, b.gold]).toEqual([p.gold + 1, p.gold + 1]);
    expect(a.shop.length).toBeGreaterThan(0);
    // The champion meets a living rival, and both in turn.
    const foe = () => { const f = g.nextPairs!.find(x => x.includes(p))!; return f[0] === p ? f[1] : f[0]; };
    const first = foe();
    expect(first).not.toBe('ghost');
    g.ghost!.board = [];
    for (const q of [a, b]) q.board = [];
    g.endTurn();
    expect(g.endless!.rounds).toBe(1);
    expect([a, b]).toContain(foe());
    expect([a.gold, b.gold]).toEqual([p.gold + 2, p.gold + 2]);
    expect(foe()).not.toBe(first);

    // Nothing hurts them: they stay in, and the extra money keeps growing.
    expect(g.lastPairings.find(x => x.a === 0 || x.b === 0)).toMatchObject({ damageTo: expect.any(Number), damage: 0 });
    g.recoil(a, 50);
    for (let i = 0; i < 3; i++) { for (const q of [a, b]) q.board = []; g.endTurn(); }
    expect([a.alive, b.alive, a.hp, b.hp, g.endless!.rounds, g.phase]).toEqual([true, true, 1, 1, 4, 'recruit']);
    expect([a.gold, b.gold]).toEqual([p.gold + 5, p.gold + 5]);

    // It ends with the champion, whoever else is left.
    const rounds = g.endless!.rounds;
    p.board = []; p.hp = 1;
    for (const q of [a, b]) q.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    g.endTurn();
    expect([g.phase, p.alive, g.endless!.rounds]).toEqual(['over', false, rounds]);
    expect(g.keepGoing(0).ok).toBe(false);
  });
});

describe('Maylene', () => {
  it('Bulk Up gets 2 Gems for ₽1, twice a turn', () => {
    const { g, p } = newGame(1, 'Maylene');
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.hand.map(h => h.kind), p.gold]).toEqual([['gem', 'gem'], 2]);
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.hand.length, p.gold]).toEqual([4, 1]);
    expect(g.skillInfo(p).reason).toBe('Already used twice this turn');
  });
});

describe('Bea', () => {
  it('Crossroads opens at Badge 4 and Discovers a Fighting Pokémon at your badge or lower for ₽1', () => {
    const { g, p } = newGame(1, 'Bea');
    p.gold = 10;
    p.badge = 3;
    expect(g.skillInfo(p).reason).toBe('Opens at Badge 4');
    p.badge = 4;
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('discover');
    expect(pd.options.length).toBe(3);
    for (const n of pd.options) { expect(card(n).types, n).toContain('Fighting'); expect(card(n).badge).toBeLessThanOrEqual(4); }
    expect(p.gold).toBe(9);
    expect(g.choose(0, 0).ok).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Flannery', () => {
  it('counts the damage her Pokémon deal in combat, attacks and effects', () => {
    const { g, p } = newGame(1, 'Flannery');
    const mine = [g.newUnit('Darumaka'), g.newUnit('Charmander')];
    const foes = [g.newUnit('Machop')];
    const r = new Combat([{ ...g.side(p), units: mine }, { units: foes, badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng).run();
    expect(r.dealt[0]).toBeGreaterThan(0);
    expect(r.dealt[1]).toBeGreaterThan(0);
  });
  it('after 150 damage, gets 2 random Fire Pokémon at the start of each turn', () => {
    const { g, p } = newGame(1, 'Flannery');
    p.counters.flameDealt = RULES.flameChargeDamage - 1;
    g.startTurn();
    expect(p.hand.length).toBe(0);
    p.counters.flameDealt = RULES.flameChargeDamage;
    g.startTurn();
    const got = g.handUnits(p).map(u => SHOP_CARDS.find(c => c.name === u.card)!);
    expect(got.length).toBe(2);
    expect(got.every(c => c.types.includes('Fire') && c.badge <= p.badge)).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Nessa', () => {
  it("Nessa's Ambitions opens at 30 Atk on the field, stays open, and Discovers a Water Pokémon for ₽1", () => {
    const { g, p } = newGame(1, 'Nessa');
    p.gold = 5;
    const u = g.newUnit('Totodile');
    p.board.push(u);
    expect(g.skillInfo(p).reason).toBe('Opens at 30 Atk on your field');
    u.atk = 30;
    g.checkEvolutions(p);
    u.atk = 1; // Selling or shrinking afterwards doesn't close it again.
    expect(g.skillInfo(p).usable).toBe(true);
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('discover');
    for (const n of pd.options) expect(card(n).types).toContain('Water');
    expect(g.choose(0, 0).ok).toBe(true);
    expect(g.handUnits(p).map(x => x.card)).toEqual([pd.options[0]]);
    expect(p.gold).toBe(4);
  });
});

describe('Lana', () => {
  it("Lana's Aid gives a random TM at the start of each turn, from a Pokémon at your badge or lower", () => {
    const { g, p } = newGame(1, 'Lana');
    expect(p.hand.filter(h => h.kind === 'move').length).toBe(1); // Turn 1 has one too.
    for (let t = 0; t < 3; t++) g.startTurn();
    const moves = p.hand.filter(h => h.kind === 'move');
    expect(moves.length).toBe(4);
    for (const m of moves) if (m.kind === 'move') expect(card(m.from).badge).toBeLessThanOrEqual(p.badge);
  });
});

describe('Erika', () => {
  it('Overgrowth: every 3 Grass Pokémon played take ₽3 off the next badge', () => {
    const { g, p } = newGame(1, 'Erika');
    p.badgeCost = 5;
    for (const n of ['Bulbasaur', 'Charmander', 'Capsakid']) { give(g, p, n); playNamed(g, p, n); }
    expect(p.badgeCost).toBe(5);
    give(g, p, 'Sunkern'); playNamed(g, p, 'Sunkern');
    expect(p.badgeCost).toBe(2);
    expect(g.overgrowth(p)).toBe(0);
  });
});

describe('Gardenia', () => {
  it('Solar Power: an Ogerpon for every 10 cards bought', () => {
    const { g, p } = newGame(1, 'Gardenia');
    const buyOne = (k: number) => {
      p.gold = 10; p.hand = [];
      if (k % 2) { setShop(p, 'Charmander'); expect(g.buy(0, 0).ok).toBe(true); }
      else { p.itemShop = [{ id: 900 + k, item: 'Potion', frozen: false }]; expect(g.buyItem(0, 0).ok).toBe(true); }
    };
    for (let k = 0; k < 9; k++) buyOne(k);
    expect(g.solarPower(p)).toBe(9);
    buyOne(9);
    expect(g.handUnits(p).map(u => u.card)).toContain('Ogerpon');
    expect(g.solarPower(p)).toBe(0);
    for (let k = 10; k < 19; k++) buyOne(k);
    expect(g.handUnits(p).map(u => u.card)).not.toContain('Ogerpon'); // buyOne clears the hand
    buyOne(19);
    expect(g.handUnits(p).map(u => u.card)).toContain('Ogerpon');
  });
});

describe('Karen', () => {
  it('gives a friendly Pokémon Sturdy until her next turn, for ₽0', () => {
    const { g, p } = newGame(1, 'Karen');
    const u = put(g, p, 'Charmander');
    put(g, p, 'Gastly'); // Already has Sturdy, so it can't be picked.
    expect(g.canTarget(p, p.board[1])).toBe(false);
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    expect(unitKeywords(u)).toContain('revive');
    expect(p.gold).toBe(3);
    g.startTurn();
    expect(unitKeywords(u)).not.toContain('revive');
  });
});

describe('Agatha', () => {
  it('opens at Badge 2: knocks out a friendly Dark Pokémon for a random one, for ₽1', () => {
    const { g, p } = newGame(1, 'Agatha');
    p.gold = 5;
    const h = put(g, p, 'Murkrow');
    const c = put(g, p, 'Charmander');
    expect(g.skillInfo(p).reason).toBe('Opens at Badge 2');
    p.badge = 2;
    expect(g.canTarget(p, c)).toBe(false);
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.includes(h)).toBe(false);
    const got = g.handUnits(p).map(u => card(u.card));
    expect(got.length).toBe(1);
    expect(got[0].types).toContain('Dark');
    expect(got[0].badge).toBeLessThanOrEqual(2);
    expect(p.gold).toBe(4);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Sturdy in the Mart phase', () => {
  it('a Pokémon with Sturdy knocked out on your turn stays with its Atk and 1 HP, after its Aftermath, and loses Sturdy', () => {
    const { g, p } = newGame(1, 'Agatha');
    p.badge = 2; p.gold = 5;
    const h = put(g, p, 'Honedge'); // Sturdy. Aftermath: a friendly Dark Pokémon +1/+2.
    const gastly = put(g, p, 'Gastly');
    h.atk = 7;
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.indexOf(h)).toBe(0);
    expect(stats(h)).toEqual([7, 1]);
    expect(unitKeywords(h)).not.toContain('revive');
    expect(stats(gastly)).toEqual([card('Gastly').atk + 1, card('Gastly').hp + 2]);
    expect(g.handUnits(p).length).toBe(1); // Agatha's Dark Pokémon still comes.
    // Knocked out again, it's gone.
    p.skillUses = 0;
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.includes(h)).toBe(false);
  });
  it("Karen's Revival Blessing works the same way", () => {
    const { g, p } = newGame(1, 'Karen');
    const u = put(g, p, 'Houndour');
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    g.knockOut(p, u);
    expect(p.board.includes(u)).toBe(true);
    expect(u.hp).toBe(1);
    g.startTurn();
    expect(u.hp).toBe(1);
  });
});

describe('Recoil reports', () => {
  it('reports each Recoil before the damage, and whether it is undone', () => {
    const { g, p } = newGame();
    const seen: [number, boolean, number][] = [];
    g.onRecoil = (q, n, undone) => { if (q === p) seen.push([n, undone, q.hp + q.armor]); };
    const all = p.hp + p.armor;
    g.recoil(p, 3);
    put(g, p, 'Vulpix');
    g.recoil(p, 2);
    expect(seen).toEqual([[3, false, all], [2, true, all - 3]]);
    expect(p.hp + p.armor).toBe(all - 3);
  });
});

describe('Summons in the Mart phase', () => {
  const names = (p: Player) => p.board.map(u => u.card);
  it('what an Aftermath summons takes the place of the one knocked out, and stays', () => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax'); const h = put(g, p, 'Houndour'); put(g, p, 'Riolu');
    p.darkBuff = [2, 1];
    g.knockOut(p, h);
    expect(names(p)).toEqual(['Munchlax', 'Zubat', 'Zubat', 'Riolu']);
    expect(stats(p.board[1])).toEqual([card('Zubat').atk + 2, card('Zubat').hp + 1]);
  });
  it('Sturdy comes after the Aftermath: Hoopa returns to the right of its Rattata', () => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax'); const h = put(g, p, 'Hoopa'); put(g, p, 'Riolu');
    g.knockOut(p, h);
    expect(names(p)).toEqual(['Munchlax', 'Alolan Rattata', 'Hoopa', 'Riolu']);
    expect(h.hp).toBe(1);
    expect(unitKeywords(h)).not.toContain('revive');
  });
  it('with a full field the Rattata takes the last place, so Hoopa does not return', () => {
    const { g, p } = newGame();
    const h = put(g, p, 'Hoopa');
    for (const n of ['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Chatot', 'Snorlax']) put(g, p, n);
    const pool = g.pool['Hoopa'];
    g.knockOut(p, h);
    expect(names(p)[0]).toBe('Alolan Rattata');
    expect(p.board.length).toBe(RULES.boardSize);
    expect(p.board.includes(h)).toBe(false);
    expect(g.pool['Hoopa']).toBeGreaterThanOrEqual(pool);
  });
  it('a summon with no room sets off Pecharunt', () => {
    const { g, p } = newGame();
    const h = put(g, p, 'Houndour'), gi = put(g, p, 'Pecharunt');
    for (const n of ['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Machop']) put(g, p, n);
    const [a, b] = stats(gi);
    g.knockOut(p, h); // One Zubat fits, the other doesn't.
    expect(names(p).filter(n => n === 'Zubat').length).toBe(1);
    expect(stats(gi)).toEqual([a + 3, b + 2]);
  });
  it("a Shiny's summons are Shiny, and three of a token evolve", () => {
    const { g, p } = newGame(1, 'Agatha');
    p.badge = 2; p.gold = 5;
    const s = put(g, p, 'Houndour'); s.shiny = true;
    g.knockOut(p, s);
    expect(p.board.map(u => u.shiny)).toEqual([true, true]);
    p.board = [];
    const h = put(g, p, 'Houndoom');
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    const all = [...p.board, ...g.handUnits(p)].filter(u => u.card === 'Zubat');
    expect(all.length).toBe(1);
    expect(all[0].shiny).toBe(true);
  });
  it('one that Sturdy brings back has the lasting buffs it was away for', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Absol'), atk = a.atk;
    a.kw.push('revive');
    g.knockOut(p, a); // Its own Aftermath: Dark Pokémon have +6 Atk for good.
    expect(stats(a)).toEqual([atk + 6, 1]);
  });
});

describe('Dawn', () => {
  it('skips turn 1, Discovers a Badge 6, 4 and 2 Pokémon, and gets each at its badge', () => {
    const { g, p } = newGame(1, 'Dawn');
    expect(g.skipping(p)).toBe(true);
    expect(g.reroll(0).ok).toBe(false);
    const picked: string[] = [];
    for (const badge of [6, 4, 2]) {
      const pd = p.pending[0] as { kind: string; options: string[] };
      expect(pd.kind).toBe('discover');
      for (const n of pd.options) expect(card(n).badge).toBe(badge);
      picked.push(pd.options[0]);
      expect(g.choose(0, 0).ok).toBe(true);
    }
    expect(p.hand.length).toBe(0);
    g.startTurn();
    expect(g.skipping(p)).toBe(false);
    p.gold = 10; p.badgeCost = 0;
    expect(g.buyBadge(0).ok).toBe(true);
    expect(g.handUnits(p).map(u => u.card)).toEqual([picked[2]]);
    expect(p.festival.map(f => f.badge)).toEqual([6, 4]);
  });
});

describe('Taunie', () => {
  it('skips turns 1 and 2, then Discovers a Badge 3 and a Badge 4 Pokémon', () => {
    const { g, p } = newGame(1, 'Taunie');
    expect(g.skipping(p)).toBe(true);
    g.startTurn();
    expect(g.skipping(p)).toBe(true);
    expect(p.pending.length).toBe(0);
    g.startTurn();
    expect(g.skipping(p)).toBe(false);
    const badges = p.pending.map(pd => (pd as { options: string[] }).options.map(n => card(n).badge));
    expect(badges.map(b => [...new Set(b)])).toEqual([[3], [4]]);
  });
});

describe('Briar', () => {
  it('bets ₽1 on a fight between two other players, and gets 3 Pearls if right', () => {
    const { g, p } = newGame(1, 'Briar');
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('option');
    expect(g.choose(0, 0).ok).toBe(true);
    const w = p.wager!;
    expect([w.a, w.b]).not.toContain(p.id);
    expect(w.pick).toBe(w.a);
    expect(g.skillInfo(p).usable).toBe(false);
    const settle = (winner: 0 | 1) => (g as unknown as { settleWager: (p: Player, out: unknown[]) => void })
      .settleWager(p, [{ a: w.a, b: w.b, result: { winner } }]);
    settle(0);
    expect(p.hand.map(h => h.kind === 'item' && h.item)).toEqual(['Pearl', 'Pearl', 'Pearl']);
    p.hand = [];
    p.wager = { ...w };
    settle(1);
    expect(p.hand.length).toBe(0);
    expect(p.wager).toBeUndefined();
  });
  it('the fights she can bet on are the ones that happen', () => {
    const { g, p } = newGame(1, 'Briar');
    const planned = g.nextPairs!.map(([a, b]) => [a.id, b === 'ghost' ? 'ghost' : b.id].join('-')).sort();
    const fought = g.endTurn(aiTurn).map(x => [x.a, x.b].join('-')).sort();
    expect(fought).toEqual(planned);
    void p;
  });
});

describe('Professor Sada', () => {
  it('opens on turn 3: Discovers a plain copy of a Pokémon that fainted last combat, for ₽2', () => {
    const { g, p } = newGame(1, 'Sada');
    p.gold = 5;
    p.lastFainted = ['Charmander', 'Charmander', 'Zubat'];
    expect(g.skillInfo(p).reason).toBe('Opens on turn 3');
    g.startTurn(); g.startTurn();
    p.gold = 5;
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { options: string[] };
    expect([...pd.options].sort()).toEqual(['Charmander', 'Zubat']);
    expect(g.choose(0, 0).ok).toBe(true);
    expect(g.handUnits(p).map(u => [u.card, u.atk, u.hp])).toEqual([[pd.options[0], card(pd.options[0]).atk, card(pd.options[0]).hp]]);
    expect(p.gold).toBe(3);
  });
  it('combat reports the Pokémon that fainted on each side', () => {
    const { g, p } = newGame(1, 'Sada');
    const r = new Combat([{ ...g.side(p), units: [g.newUnit('Charmander')] }, { units: [g.newUnit('Regigigas')], badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng).run();
    expect(r.fainted[0]).toEqual(['Charmander']);
    expect(r.attacksBy[0] + r.attacksBy[1]).toBe(r.attacks);
  });
});

describe('Gloria', () => {
  it('after 14 attacks, the first Pokémon she buys each turn is free', () => {
    const { g, p } = newGame(1, 'Gloria');
    p.gold = 10; setShop(p, 'Charmander', 'Charmander');
    expect(g.buyCost(p, p.shop[0]!)).toBe(3);
    p.counters.championAttacks = RULES.championAttacks;
    expect(g.buyCost(p, p.shop[0]!)).toBe(0);
    expect(g.buy(0, 0).ok).toBe(true);
    expect(p.gold).toBe(10);
    expect(g.buyCost(p, p.shop[1]!)).toBe(3);
    g.startTurn();
    expect(g.buyCost(p, p.shop.find(Boolean)!)).toBe(0);
  });
});

describe('Zinnia', () => {
  it('from turn 7, summons a copy of her Pokémon with the most HP once there is room', () => {
    const { g, p } = newGame(1, 'Zinnia');
    expect(g.side(p).ascent).toBe(false);
    for (let t = 1; t < RULES.ascentTurn; t++) g.startTurn();
    expect(g.side(p).ascent).toBe(true);
    const big = g.newUnit('Charmander'); big.atk = 2; big.hp = 9;
    const r = new Combat([{ ...g.side(p), units: [g.newUnit('Charmander'), big] }, { units: [g.newUnit('Machop')], badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const first = r.frames.find(f => f.text.startsWith('Dragon Ascent'))!;
    expect(first.boards[0].map(u => [u.atk, u.hp])).toEqual([[1, 3], [2, 9], [2, 9]].map(([a, h], i) => i === 0 ? [card('Charmander').atk, card('Charmander').hp] : [a, h]));
    expect(r.frames.filter(f => f.text.startsWith('Dragon Ascent')).length).toBe(1);
  });
  it('with a full field, waits until there is room', () => {
    const { g, p } = newGame(1, 'Zinnia');
    for (let t = 1; t < RULES.ascentTurn; t++) g.startTurn();
    const units = Array.from({ length: RULES.boardSize }, () => g.newUnit('Charmander'));
    const r = new Combat([{ ...g.side(p), units }, { units: [g.newUnit('Regigigas')], badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const i = r.frames.findIndex(f => f.text.startsWith('Dragon Ascent'));
    expect(i).toBeGreaterThan(r.frames.findIndex(f => f.ev.t === 'faint'));
  });
});

describe('Ability Capsule', () => {
  it('never offers a start-of-game skill (Sonia, Dawn, Taunie)', () => {
    const { g, p } = newGame(1, 'Nemona');
    for (let i = 0; i < 200; i++) {
      const opts = (g as unknown as { skillOptions: (p: Player) => { kind: string }[] }).skillOptions(p);
      expect(opts.every(t => t.kind !== 'start')).toBe(true);
    }
  });
});

describe('a passive reports each time it triggers', () => {
  const watch = (trainer: string) => { const { g, p } = newGame(1, trainer); const seen = { n: 0 }; g.onPassive = x => { if (x === p) seen.n++; }; return { g, p, seen }; };
  it('Flannery only once it is open, and Lana each turn', () => {
    const f = watch('Flannery');
    f.g.startTurn(); expect(f.seen.n).toBe(0);
    f.p.counters.flameDealt = RULES.flameChargeDamage;
    f.g.startTurn(); expect(f.seen.n).toBe(1);
    const l = watch('Lana');
    l.p.hand = []; l.g.startTurn(); expect(l.seen.n).toBe(1);
  });
  it('Gloria for the free Pokémon only, and Lusamine for each sale', () => {
    const { g, p, seen } = watch('Gloria');
    p.gold = 10; p.counters.championAttacks = RULES.championAttacks;
    setShop(p, 'Charmander', 'Charmander');
    g.buy(0, 0); g.buy(0, 1);
    expect(seen.n).toBe(1);
    const l = watch('Lusamine');
    l.g.sell(0, put(l.g, l.p, 'Charmander').uid);
    expect(l.seen.n).toBe(1);
  });
  it('Erika on the third Grass Pokémon, and Gardenia on the tenth card', () => {
    const { g, p, seen } = watch('Erika');
    for (const n of ['Bulbasaur', 'Capsakid']) { give(g, p, n); playNamed(g, p, n); }
    expect(seen.n).toBe(0);
    give(g, p, 'Sunkern'); playNamed(g, p, 'Sunkern');
    expect(seen.n).toBe(1);
    const s = watch('Gardenia');
    s.p.gold = 10; s.p.counters.solarBought = RULES.solarPowerBuys - 2;
    setShop(s.p, 'Charmander', 'Charmander');
    s.g.buy(0, 0); expect(s.seen.n).toBe(0);
    s.g.buy(0, 1); expect(s.seen.n).toBe(1);
  });
});

describe('Lusamine', () => {
  it('each Pokémon she sells also gives ₽1 next turn', () => {
    const { g, p } = newGame(1, 'Lusamine');
    const u = put(g, p, 'Charmander');
    expect(g.sell(0, u.uid).ok).toBe(true);
    expect(p.goldNext).toBe(1);
  });
  it('a sale made by an item counts too (Baton Pass)', () => {
    const { g, p } = newGame(1, 'Lusamine');
    const u = put(g, p, 'Charmander');
    put(g, p, 'Machop');
    use(g, p, 'Baton Pass', u);
    expect(p.goldNext).toBe(1);
  });
});

describe('Flying trainers', () => {
  const start = (t: string) => newGame(1, t, ['Fire', 'Water', 'Grass', 'Dark', 'Flying']);
  it('are only offered when Flying is in the lobby', () => {
    for (const t of ['Skyla', 'Kahili']) {
      expect(new Game({ seed: 1, humans: 1, rotation: ['Fire', 'Water', 'Grass', 'Dark', 'Flying'] }).freeTrainers()).toContain(t);
      expect(newGame().g.freeTrainers()).not.toContain(t);
    }
  });
  it('Skyla gains ₽1 for each Flying Pokémon she buys, second types included, and it counts as a gain', () => {
    const { g, p } = start('Skyla');
    let beats = 0;
    g.onPassive = x => { if (x === p) beats++; };
    const t = put(g, p, 'Tornadus');
    p.gold = 10;
    setShop(p, 'Doduo', 'Yveltal', 'Charmander');
    g.buy(0, 0); expect(p.gold).toBe(8);
    g.buy(0, 1); expect(p.gold).toBe(6);
    g.buy(0, 2); expect(p.gold).toBe(3);
    expect([beats, t.atk, t.hp]).toEqual([2, 3 + 2, 7 + 2]);
    g.addCard(p, 'Doduo');
    expect(p.gold).toBe(3); // Given, not bought.
  });
  it('Kahili gets a random Feather for ₽2, once a turn, from turn 3', () => {
    const { g, p } = start('Kahili');
    p.gold = 10;
    expect(g.skillInfo(p).reason).toBe('Opens on turn 3');
    while (g.turn < 3) g.startTurn();
    p.hand = []; p.gold = 10;
    expect(g.skillInfo(p).needsTarget).toBe(false);
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(8);
    expect(p.hand.map(h => h.kind === 'item' && FEATHERS.includes(h.item))).toEqual([true]);
    expect(g.useSkill(0).ok).toBe(false);
    g.startTurn();
    p.gold = 10;
    p.hand = Array.from({ length: RULES.handSize }, (_, i) => ({ kind: 'gem' as const, id: 8000 + i }));
    expect(g.useSkill(0).ok).toBe(false);
    expect(p.gold).toBe(10);
  });
});

describe('Mela', () => {
  it('Starfire takes a Mart Pokémon, with what was used on it, for ₽2 and Recoil 2', () => {
    const { g, p } = newGame(1, 'Mela');
    p.gold = 5;
    const s = p.shop[0]!;
    s.atk = 2; s.hp = 1;
    const hp = p.hp + p.armor;
    expect(g.skillInfo(p).needsSlot).toBe(true);
    expect(g.useSkill(0, undefined, undefined, s.id).ok).toBe(true);
    expect(p.shop[0]).toBeNull();
    const u = g.handUnits(p)[0];
    expect([u.card, u.atk, u.hp]).toEqual([s.card, card(s.card).atk + 2, card(s.card).hp + 1]);
    expect([p.gold, p.hp + p.armor]).toEqual([3, hp - 2]);
    expect(poolTotal(g)).toBe(INITIAL);
    expect(g.useSkill(0, undefined, undefined, p.shop[1]!.id).ok).toBe(false);
  });
  it('Starfire takes a Mart item', () => {
    const { g, p } = newGame(1, 'Mela');
    const s = p.itemShop[0]!;
    expect(g.useSkill(0, undefined, undefined, s.id).ok).toBe(true);
    expect(p.hand.map(h => h.kind === 'item' && h.item)).toEqual([s.item]);
  });
  it('Starfire needs a card in the Mart and room on the bench', () => {
    const { g, p } = newGame(1, 'Mela');
    p.shop = []; p.itemShop = [];
    expect(g.skillInfo(p).reason).toBe('The Mart is empty');
  });
});

describe('Nemona', () => {
  it('Copycat ignores your badge and fills only as many slots as fit', () => {
    const { g, p } = newGame(1, 'Nemona');
    p.gold = 5;
    p.lastOpponentBoard = ['Machop', 'Charmander', 'Riolu', 'Mankey', 'Machoke', 'Zubat', 'Machamp'];
    expect(p.badge).toBe(1);
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.shop.length).toBe(g.shopSize(p));
    p.lastOpponentBoard = ['Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp'];
    p.skillUses = 0;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.shop.every(s => s?.card === 'Machamp')).toBe(true);
  });
});

describe('Sonia', () => {
  it('Discovers a Badge 1 stage 1 with a stage 3, then gets a copy on every odd turn, Boxed until the next turn', () => {
    const { g, p } = newGame(1, 'Sonia');
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    const options = (pd as { options: string[] }).options;
    expect(options.length).toBe(3);
    for (const n of options) {
      const c = SHOP_CARDS.find(x => x.name === n)!;
      expect(c.badge).toBe(1);
      expect(c.from).toBeNull();
      const mid = SHOP_CARDS.find(x => x.name === c.evolutions[0].to)!;
      expect(mid.evolutions.length).toBeGreaterThan(0);
    }
    expect(g.choose(0, 1).ok).toBe(true);
    const name = options[1];
    expect(p.starter).toBe(name);
    /** Copies that can be used, and Boxed ones. */
    const copies = () => [g.readyUnits(p), g.handUnits(p)].map(us => us.filter(u => u.card === name).length);
    expect(copies()).toEqual([0, 1]);
    expect(g.play(0, 0).ok).toBe(false);
    g.startTurn(); // turn 2: it opens, and no other comes
    expect(copies()).toEqual([1, 1]);
    g.startTurn(); // turn 3
    expect(copies()).toEqual([1, 2]);
    g.startTurn(); // turn 4
    expect(copies()).toEqual([2, 2]);
    g.startTurn(); // turn 5: the third is Boxed, so nothing evolves yet
    expect(copies()).toEqual([2, 3]);
    g.startTurn(); // turn 6: it opens, and the three triple into the next stage
    settle(g);
    expect([...g.handUnits(p), ...p.board].some(u => u.card === SHOP_CARDS.find(x => x.name === name)!.evolutions[0].to)).toBe(true);
  });
});

describe('Boxed cards', () => {
  const boxed = () => {
    const { g, p } = newGame();
    const name = 'Charmander';
    give(g, p, name);
    (p.hand[0] as { boxed?: number }).boxed = 4;
    return { g, p, name };
  };
  it('takes a hand slot at once, but cannot be played or discarded', () => {
    const { g, p, name } = boxed();
    expect(p.hand).toMatchObject([{ kind: 'unit', unit: { card: name }, boxed: 4 }]);
    expect(g.play(0, 0).ok).toBe(false);
    expect(g.canDiscard(p, 0)).toBe(false);
    expect(p.board.length).toBe(0);
  });
  it('does not count toward a triple until it opens', () => {
    const { g, p, name } = boxed();
    give(g, p, name); give(g, p, name);
    g.checkEvolutions(p);
    expect(p.hand.length).toBe(3);
    delete (p.hand[0] as { boxed?: number }).boxed;
    g.checkEvolutions(p);
    expect(p.stats.triples).toBe(1);
  });
  it('opens at the start of turn 4', () => {
    const { g, p, name } = boxed();
    p.hp = 1000;
    for (let t = 2; t <= 4; t++) {
      expect(g.isBoxed(p.hand[0])).toBe(true);
      g.endTurn();
      expect(g.turn).toBe(t);
    }
    expect(g.isBoxed(p.hand[0])).toBe(false);
    expect(g.play(0, 0).ok).toBe(true);
    expect(p.board.map(u => u.card)).toContain(name);
  });
});

describe('damage cap (GDD §6.1)', () => {
  it('is 5, then 10 from turn 4 and 15 from turn 8, until the top 4', () => {
    const caps = (left: number) => [1, 3, 4, 7, 8, 20].map(t => RULES.damageCap(t, left));
    expect(caps(8)).toEqual([5, 5, 10, 10, 15, 15]);
    expect(caps(5)).toEqual(caps(8));
    expect(caps(4)).toEqual(Array(6).fill(Infinity));
  });
  it.each([[1, 8, 5], [3, 8, 5], [4, 8, 10], [7, 8, 10], [8, 8, 15], [12, 6, 15], [12, 4, 48], [2, 4, 48]])(
    'on turn %i with %i players left, a 48-damage win deals %i', (turn, left, dealt) => {
      const { g, p } = newGame();
      g.turn = turn;
      g.players.forEach((q, i) => { q.board = []; q.hp = 1000; q.armor = 0; q.alive = i < left; });
      p.badge = 6;
      p.board = SHOP_CARDS.filter(c => c.badge === 6).slice(0, 7).map(c => g.newUnit(c.name)); // All different, so none evolve.
      const fight = g.endTurn().find(x => x.a === 0 || x.b === 0)!;
      expect(fight.result.damage).toBe(48);
      expect(fight.damage).toBe(dealt);
      expect(g.players[fight.damageTo!].hp).toBe(1000 - dealt);
    });
});

describe('AI turns as a turn opens', () => {
  it('fills the AI boards before End turn, and does not let them move twice', () => {
    const { g } = newGame(3);
    g.playAI(aiTurn);
    const others = g.players.slice(1);
    expect(others.every(p => p.board.length > 0 || g.skipping(p))).toBe(true); // Dawn and Taunie skip turn 1.
    const before = others.map(p => [p.gold, p.board.map(u => u.uid)]);
    let calls = 0;
    g.playAI(() => { calls++; });
    g.endTurn(() => { calls++; });
    expect(calls).toBe(0);
    expect(others.map(p => p.board.map(u => u.uid))).toEqual(before.map(b => b[1]));
    g.playAI(() => { calls++; });
    expect(calls).toBe(g.alive().length - 1);
  });
});

describe('Komala', () => {
  it('sells for ₽5 only after a lost combat', () => {
    const { g, p } = newGame(1);
    const k = put(g, p, 'Komala');
    expect(g.sellGold(p, k)).toBe(1);
    p.fights.push({ turn: 1, opponent: 'X', result: 'won', damage: 0 });
    expect(g.sellGold(p, k)).toBe(1);
    p.fights.push({ turn: 2, opponent: 'X', result: 'lost', damage: 3 });
    const gold = p.gold;
    g.sell(0, k.uid);
    expect(p.gold - gold).toBe(5);
  });
  it('a Shiny one sells for ₽10', () => {
    const { g, p } = newGame(1);
    const k = put(g, p, 'Komala', { shiny: true });
    p.fights.push({ turn: 1, opponent: 'X', result: 'lost', damage: 3 });
    expect(g.sellGold(p, k)).toBe(10);
  });
});

describe('what lasts for the rest of the game', () => {
  const shown = (p: Player, uses = false) => Object.fromEntries(lastingEffects(p, uses).map(l => [l.name, l.value]));
  it('lists nothing at the start, and nothing from the trainer skill', () => {
    const { g, p } = newGame();
    expect(lastingEffects(p)).toEqual([]);
    p.gold = 10;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.maxGoldBonus).toBe(1);
    expect(lastingEffects(p)).toEqual([]);
    use(g, p, 'Coin Case');
    expect(shown(p)).toEqual({ 'Max ₽': '+1' });
  });
  it('lists what items gave, with the extra from Mart items', () => {
    const { g, p } = newGame();
    const riolu = put(g, p, 'Riolu');
    use(g, p, 'Honey');
    p.itemBonus = [1, 0];
    use(g, p, 'Honey'); use(g, p, 'Miracle Seed'); use(g, p, 'Silver Powder'); use(g, p, 'Jungle Healing');
    use(g, p, 'Pokéblock', riolu); use(g, p, 'Pokéblock', riolu);
    p.gemBonus = [2, 1];
    expect(shown(p)).toEqual({
      Gems: '+3/+2', 'Mart items': '+1/+0', Mart: '+5/+4', 'Grass in Mart': '+4/+3', 'Fighting in Mart': '+8/+6', Bug: '+3/+2', 'Jungle Healing': '+11/+10',
    });
    expect(shown(p, true)['Items used']).toBe('7');
  });
});

describe("Chatot's Training", () => {
  const six = (g: Game, p: Player, ...first: string[]) => first.concat(['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Snorlax', 'Machop']).slice(0, 5).map(n => put(g, p, n));
  it('completes when a summon fills the field in the Mart phase', () => {
    const { g, p } = newGame(), seen: number[][] = [];
    const chatot = put(g, p, 'Chatot'), [houndour] = six(g, p, 'Houndour');
    g.onTrained = (_p, u, was, goal) => { seen.push([u.uid, was, goal]); };
    const before = stats(chatot);
    g.knockOut(p, houndour); // 5 left, and two Zubat.
    expect(p.board.length).toBe(RULES.boardSize);
    expect(stats(chatot)).toEqual([before[0] + 2, before[1] + 1]);
    expect(seen).toEqual([[chatot.uid, 0, 1]]);
  });
  it('completes when a Pokémon back through Sturdy fills the field', () => {
    const { g, p } = newGame();
    const chatot = put(g, p, 'Chatot'), [hoopa] = six(g, p, 'Hoopa');
    g.knockOut(p, hoopa); // 5 left, a Rattata, then Hoopa.
    expect(p.board.length).toBe(RULES.boardSize);
    expect(chatot.done.chatot).toBe(true);
  });
  it('completes when a summon fills the field in a fight, once', () => {
    const { g, p } = newGame();
    const chatot = put(g, p, 'Chatot'), [houndour] = six(g, p, 'Houndour');
    for (const u of p.board) u.hp = 60;
    houndour.hp = 1; houndour.kw.push('taunt');
    const kept = stats(chatot), riolu = p.board.find(u => u.card === 'Riolu')!, other = stats(riolu);
    const foe = g.newUnit('Machop'); foe.hp = 40;
    const r = new Combat([g.side(p), { units: [foe], badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const i = r.frames.findIndex(f => f.ev.t === 'trigger' && f.ev.what === 'training');
    expect(i).toBeGreaterThan(0);
    expect(r.frames.filter(f => f.ev.t === 'trigger' && f.ev.what === 'training')).toHaveLength(1);
    const atk = (k: number) => r.frames[k].boards[0].find(u => u.uid === chatot.uid)!.atk;
    expect(atk(r.frames.length - 1)).toBe(atk(i) + 2);
    expect(chatot.done.chatot).toBe(true);
    // "Permanently": the Pokémon on the field keep it after the fight.
    expect(stats(chatot)).toEqual([kept[0] + 2, kept[1] + 1]);
    expect(stats(riolu)).toEqual([other[0] + 2, other[1] + 1]);
  });
});

describe('Choose One pictures', () => {
  const cards = [...CARDS.filter(c => CARD_FX[c.name]?.chooseOne).map(c => c.name), ...CHOOSE_ONE_ITEMS];
  it.each(cards)('%s has a different picture on each option', name => {
    const { g, p } = newGame();
    p.badge = 6; p.gold = 9;
    const t = put(g, p, name === 'Shelmet' ? 'Nincada' : 'Riolu'); // Shelmet's choice is for a Bug.
    p.hand = [isCard(name) ? { kind: 'unit', unit: g.newUnit(name) } : { kind: 'item', item: name, id: g.newId() }];
    expect(g.play(0, 0, ITEM_FX[name]?.target ? { target: t.uid } : {}).ok).toBe(true);
    const pd = p.pending[0];
    if (pd?.kind !== 'option' || !pd.art) throw new Error('no pictures');
    expect(pd.art).toHaveLength(pd.options.length);
    expect(new Set(pd.art.map(a => JSON.stringify(a))).size).toBe(pd.options.length);
    expect(pd.card).toBe(name);
    expect(pd.uid).toBe(CARD_FX[name]?.chooseOne ? p.board[1].uid : undefined);
  });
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
  it('a lobby draws 5 of the 9 types', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) { const r = new Game({ seed, humans: 1 }).rotation; expect(new Set(r).size).toBe(5); r.forEach(t => seen.add(t)); }
    expect(seen.size).toBe(9);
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

it('no item looks like a Gem', () => {
  expect(ITEMS.filter(i => itemRemote(i.name)[0] === itemRemote(GEM)[0]).map(i => i.name)).toEqual([]);
});
