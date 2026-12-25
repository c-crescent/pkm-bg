/** Ground: Excavate, Revive and Clay, and what each card does (docs/types-bg.md, Ground). */
import { describe, expect, it } from 'vitest';
import { aiPickTrainer, aiTurn } from '../../src/core/ai';
import { Combat } from '../../src/core/combat';
import { CARDS, FOSSILS, FOSSIL_POKEMON, RULES, card } from '../../src/core/data';
import { Game } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import type { HandCard, PType, Player, Unit } from '../../src/core/types';
import { isType } from '../../src/core/units';
import { GROUND, OLD_FIVE, give, newGame, playNamed, poolTotal, put, setShop, side, stats, unit, use } from '../helpers';

/** A turn in a lobby with Ground, with ₽ and an empty Mart. */
const start = (o: { badge?: number; types?: PType[]; trainer?: string } = {}) => {
  const { g, p } = newGame(1, o.trainer ?? 'Cynthia', o.types ?? GROUND);
  p.gold = 10; p.badge = o.badge ?? 1; p.shop = []; p.itemShop = [];
  return { g, p };
};
const names = (p: Player) => p.hand.map(h => (h.kind === 'unit' ? `${h.unit.shiny ? 'Shiny ' : ''}${h.unit.card}` : h.kind === 'item' ? h.item : h.kind));
const left = (p: Player) => p.hand.filter((h): h is Extract<HandCard, { kind: 'site' }> => h.kind === 'site').map(h => h.left);
const fossils = (p: Player) => p.reviving.map(r => [r.fossil, r.left]);
const fill = (p: Player, n: number) => { while (p.hand.length < n) p.hand.push({ kind: 'item', item: 'Potion', id: 8000 + p.hand.length }); };
const buy = (g: Game, p: Player, name: string) => { g.pool[name]--; setShop(p, name); return g.buy(0, 0); };
/** Ends the turn: a fight, and the next one starts with nothing in the Mart. */
const next = (g: Game, p: Player) => { p.board.forEach(u => { u.hp = Math.max(u.hp, 1); }); g.endTurn(); for (const x of p.shop) if (x) g.pool[x.card]++; p.shop = []; p.itemShop = []; p.gold = 10; };
const battle = (g: Game, p: Player, foes = [unit('Snorlax', { atk: 0, hp: 9999 })]) => new Combat([g.side(p), side(foes)], new Rng(1));
const drop = (c: Combat, u: Unit) => { c.boards[0].find(x => x.uid === u.uid)!.hp = 0; c.processDeaths(); };
const both = <T>(f: (shiny: boolean) => T) => [f(false), f(true)];

describe('Excavate', () => {
  it('gets a Site, then brings it closer, a Shiny 2 turns at a time', () => {
    const { g, p } = start();
    give(g, p, 'Drilbur'); give(g, p, 'Drilbur', { shiny: true });
    playNamed(g, p, 'Drilbur');
    expect(left(p)).toEqual([5]);
    playNamed(g, p, 'Drilbur');
    expect(left(p)).toEqual([3]);
  });
  it('counts down each turn, and opens in its own slot into a Shiny of any type in the lobby', () => {
    const { g, p } = start({ badge: 3 });
    g.excavate(p); fill(p, 2);
    for (let t = 1; t < RULES.siteTurns; t++) { next(g, p); expect(left(p)).toEqual([RULES.siteTurns - t]); }
    next(g, p);
    const got = p.hand[0];
    expect(got.kind === 'unit' && got.unit.shiny && card(got.unit.card).badge <= 3 && g.inRotation(got.unit.card)).toBe(true);
    expect(got.kind === 'unit' && got.unit.copies).toEqual({});
    expect(p.hand.flatMap(h => (h.kind === 'present' ? [h.badge] : []))).toEqual([4]); // As a triple does.
  });
  it('its Present waits for room on a full bench', () => {
    const { g, p } = start();
    g.excavate(p); fill(p, 10);
    for (let i = 1; i < RULES.siteTurns; i++) g.excavate(p);
    g.excavate(p);
    expect(names(p)).not.toContain('present');
    put(g, p, 'Snorlax'); use(g, p, 'Pearl'); p.hand.pop(); g.reroll(0);
    expect(names(p).filter(n => n === 'present').length).toBe(1);
  });
  it('never holds a fossil, a Fossil Pokémon, a Badge 7 or Minior', () => {
    const { g, p } = start({ badge: 6, types: ['Flying', 'Ground', 'Fire', 'Water', 'Dark'] });
    const c = g.siteCands(p);
    expect(c.length).toBeGreaterThan(80);
    for (const n of [...FOSSILS, ...FOSSIL_POKEMON, 'Diancie', 'Minior', 'Pikachu']) expect(c, n).not.toContain(n);
  });
  it('opens at once at 0 in the Mart phase, and the next Excavate starts a new one', () => {
    const { g, p } = start();
    for (let i = 0; i <= RULES.siteTurns; i++) g.excavate(p);
    expect([names(p).length, names(p)[0].startsWith('Shiny '), names(p)[1]]).toEqual([2, true, 'present']);
    g.excavate(p);
    expect(left(p)).toEqual([5]);
  });
  it('does nothing with a full bench and no Site, and nothing hears of it', () => {
    const { g, p } = start(); const d = put(g, p, 'Diglett');
    fill(p, 10);
    expect(g.excavate(p)).toBe(false);
    expect(stats(d)).toEqual([2, 3]);
  });
  it('can\'t be played or discarded, and Rosa passes over it', () => {
    const { g, p } = start({ trainer: 'Rosa' });
    g.excavate(p); fill(p, 2);
    expect([g.play(0, 0).ok, g.canDiscard(p, 0), g.canDiscard(p, 1)]).toEqual([false, false, true]);
    p.counters.skillSince = g.turn - 2;
    g.endShop();
    expect(names(p)).toEqual(['site', 'Potion', 'Potion']);
  });
  it('in a fight, one brought to 0 opens on the next turn, and later ones start another', () => {
    const { g, p } = start(); const u = put(g, p, 'Dugtrio');
    g.excavate(p); const s = p.hand[0]; if (s.kind === 'site') s.left = 1;
    (g as unknown as { fighting: boolean }).fighting = true;
    const c = battle(g, p); drop(c, u);
    expect(left(p)).toEqual([0]);
    g.excavate(p);
    expect(left(p)).toEqual([0, 5]);
    (g as unknown as { fighting: boolean }).fighting = false;
    p.board = [];
    next(g, p);
    expect([names(p)[0].startsWith('Shiny '), left(p)]).toEqual([true, [4]]);
  });
});

describe('Revive', () => {
  it('a fossil never reaches the bench; its Pokémon comes after its turns', () => {
    const { g, p } = start({ badge: 5 });
    const total = poolTotal(g);
    buy(g, p, 'Dome Fossil'); buy(g, p, 'Old Amber');
    expect([names(p), fossils(p), p.gold]).toEqual([[], [['Dome Fossil', 1], ['Old Amber', 2]], 4]);
    next(g, p);
    expect([names(p), fossils(p)]).toEqual([['Kabuto'], [['Old Amber', 1]]]);
    next(g, p);
    expect(names(p)).toEqual(['Kabuto', 'Aerodactyl']);
    expect(p.hand.some(h => h.kind === 'present')).toBe(false);
    for (const u of g.handUnits(p)) { p.board.push(u); }
    p.hand = [];
    for (const u of [...p.board]) g.sell(0, u.uid);
    expect(poolTotal(g)).toBe(total); // The copies went back.
  });
  it('another copy makes it a turn sooner, and what each was given adds up', () => {
    const { g, p } = start({ badge: 2 });
    g.pool['Dome Fossil'] -= 2;
    setShop(p, 'Dome Fossil', 'Dome Fossil');
    p.shop[0]!.atk = 3; p.shop[1]!.hp = 4; p.shop[1]!.kw = ['taunt'];
    g.buy(0, 0); expect(names(p)).toEqual([]);
    g.buy(0, 1);
    const u = g.handUnits(p)[0];
    expect([u.card, ...stats(u), u.kw, u.copies, p.reviving]).toEqual(['Kabuto', 7, 9, ['taunt'], { 'Dome Fossil': 2 }, []]);
  });
  it('an item used on one in the Mart gives only its own stats', () => {
    const { g, p } = start({ badge: 2 });
    setShop(p, 'Dome Fossil');
    use(g, p, 'X Attack', undefined, { mart: 7000 });
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([4, 0]);
  });
  it('can be got with a full bench, and waits there for room; a copy meanwhile starts a new one', () => {
    const { g, p } = start({ badge: 2 });
    fill(p, 10);
    expect(buy(g, p, 'Dome Fossil').ok).toBe(true);
    buy(g, p, 'Dome Fossil'); buy(g, p, 'Dome Fossil');
    expect([p.hand.length, fossils(p)]).toEqual([10, [['Dome Fossil', 0], ['Dome Fossil', 1]]]);
    put(g, p, 'Snorlax');
    use(g, p, 'Pearl');
    p.hand.pop(); g.reroll(0);
    expect(names(p)).toContain('Kabuto');
    expect(fossils(p)).toEqual([['Dome Fossil', 1]]);
  });
  it('starts from a Discover and a random Pokémon too', () => {
    const { g, p } = start({ badge: 2 });
    g.randomPokemon(p, { names: ['Dome Fossil'] });
    expect(fossils(p)).toEqual([['Dome Fossil', 1]]);
    g.pushDiscover(p, ['Skull Fossil'], ''); g.choose(0, 0);
    expect(fossils(p)).toEqual([['Dome Fossil', 1], ['Skull Fossil', 1]]);
  });
  it('one brought to 0 in a fight comes at the start of the next turn', () => {
    const { g, p } = start({ badge: 2 });
    buy(g, p, 'Dome Fossil');
    const inner = g as unknown as { fighting: boolean };
    inner.fighting = true; g.addCard(p, 'Dome Fossil'); inner.fighting = false;
    expect([names(p), fossils(p)]).toEqual([[], [['Dome Fossil', 0]]]);
    next(g, p);
    expect(names(p)).toEqual(['Kabuto']);
  });
  it('3 Kabuto make a Kabutops or a Shiny Kabuto, with a Present', () => {
    const { g, p } = start({ badge: 2 });
    for (let i = 0; i < 4; i++) { p.gold = 10; buy(g, p, 'Dome Fossil'); }
    p.gold = 10;
    expect(g.wouldEvolve(p, 'Dome Fossil')).toBe(false);
    buy(g, p, 'Dome Fossil');
    expect(g.wouldEvolve(p, 'Dome Fossil')).toBe(true);
    buy(g, p, 'Dome Fossil');
    const pd = p.pending[0];
    expect(pd.kind === 'form' && pd.options).toEqual(['Kabutops', 'Kabuto']);
    g.choose(0, 0);
    expect(names(p)).toEqual(['Kabutops', 'present']);
    expect(g.handUnits(p)[0].copies).toEqual({ 'Dome Fossil': 6 });
  });
  it('Fossil Pokémon are never in the Mart, the pool, a Discover or Rare Candy', () => {
    const { g, p } = start({ badge: 6 });
    for (const n of FOSSIL_POKEMON) { expect(g.pool[n], n).toBeUndefined(); expect(g.discoverCands({}), n).not.toContain(n); }
    for (let i = 0; i < 40; i++) { const u = put(g, p, 'Golett'); use(g, p, 'Rare Candy', u); expect(card(p.board[0].card).fossil, p.board[0].card).toBeUndefined(); p.board = []; }
  });
});

describe('Clay', () => {
  it('is every type, and in the lobby only with Ground', () => {
    const clay = CARDS.filter(c => c.clay).map(c => c.name);
    expect(clay.sort()).toEqual(['Baltoy', 'Claydol', 'Diancie', 'Golett', 'Golurk', 'Paldean Wooper', 'Runerigus']);
    const { g } = start(), { g: old } = newGame(1, 'Cynthia', OLD_FIVE);
    for (const n of clay) {
      expect([g.inRotation(n), old.inRotation(n)], n).toEqual([true, false]);
      for (const t of ['Fire', 'Psychic', 'Normal', 'Ground'] as const) expect(isType(n, t)).toBe(true);
    }
    expect(g.discoverCands({ types: ['Fire'], badge: 1 })).toContain('Baltoy');
  });
  it('never decides which type is ahead', () => {
    const { g, p } = start();
    put(g, p, 'Golett'); put(g, p, 'Claydol'); put(g, p, 'Totodile');
    expect(g.mostCommonType(p)).toBe('Water');
    p.board.pop();
    for (let i = 0; i < 20; i++) expect([...GROUND, 'Normal']).toContain(g.mostCommonType(p));
  });
  it('lasting buffs of several types add up on it', () => {
    const { g, p } = start(); const u = put(g, p, 'Golett');
    g.applyTypeBuff(p, 'Bug', 2, 2); g.applyTypeBuff(p, 'Dark', 3, 0);
    expect(stats(u)).toEqual([8, 5]);
    g.addCard(p, 'Baltoy');
    expect(stats(g.handUnits(p)[0])).toEqual([7, 4]);
  });
  it('a friendly Pokémon of each type: every Clay is one of them', () => {
    const { g, p } = start();
    const a = put(g, p, 'Totodile'), b = put(g, p, 'Froakie'), c = put(g, p, 'Golett');
    give(g, p, 'Baltoy'); playNamed(g, p, 'Baltoy');
    const water = [stats(a)[0] - card('Totodile').atk, stats(b)[0] - card('Froakie').atk].sort();
    expect([water, stats(c), stats(p.board[3])]).toEqual([[0, 1], [4, 4], [3, 3]]);
  });
});

describe('what each Ground card does, plain and Shiny', () => {
  it('Diglett grows with each Excavate and fossil', () => {
    expect(both(shiny => { const { g, p } = start({ badge: 2 }); const u = put(g, p, 'Diglett', { shiny }); g.excavate(p); buy(g, p, 'Dome Fossil'); return stats(u); })).toEqual([[4, 5], [8, 10]]);
  });
  it('Cubone needs a fossil on its way', () => {
    expect([false, true].map(has => { const { g, p } = start({ badge: 2 }); if (has) buy(g, p, 'Dome Fossil'); give(g, p, 'Cubone'); playNamed(g, p, 'Cubone'); return left(p); })).toEqual([[], [5]]);
  });
  it('Onix gets fossils at your badge or lower, with a full bench too', () => {
    const got = both(shiny => { const { g, p } = start({ badge: 3 }); give(g, p, 'Onix', { shiny }); fill(p, 10); playNamed(g, p, 'Onix'); return p.counters.fossils; });
    expect(got).toEqual([1, 2]);
  });
  it('Golett and Claydol give to each type', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Golett', { shiny }), w = put(g, p, 'Totodile'); drop(battle(g, p), u); return stats(w).map((x, i) => x - [card('Totodile').atk, card('Totodile').hp][i]); })).toEqual([[2, 2], [4, 4]]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Claydol', { shiny }), base = stats(u); return [0, 0].map(() => { g.runTrigger(p, u, 'rest'); return u.atk - base[0]; }); })).toEqual([[2, 5], [4, 10]]);
  });
  it('Marowak, Relicanth and Aerodactyl count revived fossils', () => {
    expect(both(shiny => {
      const { g, p } = start({ badge: 5 }); put(g, p, 'Marowak', { shiny }); const r = put(g, p, 'Relicanth', { shiny }), a = put(g, p, 'Aerodactyl', { shiny });
      const was = [r.atk, a.atk]; g.excavate(p); buy(g, p, 'Dome Fossil'); buy(g, p, 'Dome Fossil');
      return [left(p), r.atk - was[0], a.atk - was[1]];
    })).toEqual([[[4], 7, 12], [[3], 14, 24]]);
  });
  it('Relicanth gets a random fossil each Rest, with a full bench too', () => {
    expect(both(shiny => { const { g, p } = start({ badge: 5 }); const u = put(g, p, 'Relicanth', { shiny }); fill(p, 10); g.runTrigger(p, u, 'rest'); return p.counters.fossils; })).toEqual([1, 2]);
  });
  it('an Aerodactyl that arrives counts its own fossil', () => {
    const { g, p } = start({ badge: 5 });
    for (let i = 0; i < 3; i++) buy(g, p, 'Old Amber');
    expect(stats(g.handUnits(p)[0])).toEqual([15, 13]);
  });
  it('Lunatone brings fossils closer, and needs one', () => {
    const { g, p } = start({ badge: 5 }); const u = put(g, p, 'Lunatone');
    expect(g.activate(0, u.uid)).toMatchObject({ ok: false, error: 'No fossil is reviving' });
    buy(g, p, 'Dome Fossil'); buy(g, p, 'Old Amber');
    expect(g.activate(0, u.uid).ok).toBe(true);
    expect([names(p), fossils(p)]).toEqual([['Kabuto'], [['Old Amber', 1]]]);
  });
  it('Solrock gives Shiny ones more', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Solrock', { shiny }), a = put(g, p, 'Snorlax'), b = put(g, p, 'Snorlax', { shiny: true }); const was = [a.atk, b.atk]; g.runTrigger(p, u, 'rest'); return [a.atk - was[0], b.atk - was[1]]; })).toEqual([[2, 6], [4, 12]]);
  });
  it('Excadrill Excavates for every ₽5 spent', () => {
    const { g, p } = start(); put(g, p, 'Excadrill');
    for (let i = 0; i < 9; i++) g.reroll(0);
    expect(left(p)).toEqual([5]);
    g.reroll(0);
    expect(left(p)).toEqual([4]);
  });
  it('Golurk reacts to a Mart item; Runerigus to one used on it, and its Light Clay is no item', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Golurk', { shiny }), was = stats(u); use(g, p, 'Pearl'); return [u.atk - was[0], u.hp - was[1]]; })).toEqual([[2, 2], [4, 4]]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Runerigus', { shiny }), k = put(g, p, 'Golurk'), was = [u.atk, k.atk]; use(g, p, 'Potion', k); const first = k.atk - was[1]; use(g, p, 'Potion', u); return [first, k.atk - was[1], u.atk - was[0]]; }))
      .toEqual([[4, 9, 2 + 2 + 3 + 2], [4, 12, 2 + 2 + 6 + 2]]);
  });
  it('Runerigus ignores TMs and Gems', () => {
    const { g, p } = start(); const u = put(g, p, 'Runerigus');
    p.hand.push({ kind: 'gem', id: 1 }); g.play(0, 0, { target: u.uid });
    expect(stats(u)).toEqual([11, 11]);
  });
  it('Groudon adds a Shiny to each Site, with a Present too, and pays for every Shiny you get', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Groudon', { shiny }), was = u.atk; for (let i = 0; i <= RULES.siteTurns; i++) g.excavate(p); return [p.hand.length, u.atk - was]; })).toEqual([[4, 12], [6, 36]]);
    const { g, p } = start(); const u = put(g, p, 'Groudon'), s = put(g, p, 'Totodile');
    g.makeShiny(p, s);
    expect(stats(u)).toEqual([16, 16]);
  });
  it('Steelix gives your other Ground Pokémon stats for each Discover, more for every Shiny you played', () => {
    /** What Steelix, a Diglett, a Clay and a Snorlax gain from the Discover in a Present, after so many Shinies played. */
    const gains = (shiny: boolean, played: number) => {
      const { g, p } = start({ badge: 3 });
      for (let i = 0; i < played; i++) { give(g, p, 'Totodile', { shiny: true }); playNamed(g, p, 'Totodile'); p.board.pop(); }
      give(g, p, 'Snorlax'); playNamed(g, p, 'Snorlax'); p.board.pop(); p.hand = [];
      const us = [put(g, p, 'Steelix', { shiny }), ...['Diglett', 'Golett', 'Snorlax'].map(n => put(g, p, n))], was = us.map(stats);
      g.discover(p, 'item', {}, 'A Discover');
      expect(us.map(stats)).toEqual(was); // Nothing until a card is picked.
      g.choose(0, 0);
      return us.map((u, i) => { const [a, h] = stats(u); expect(a - was[i][0]).toBe(h - was[i][1]); return a - was[i][0]; });
    };
    expect(gains(false, 0)).toEqual([0, 2, 2, 0]);
    expect(gains(false, 3)).toEqual([0, 8, 8, 0]);
    expect(gains(true, 3)).toEqual([0, 16, 16, 0]);
  });
  it('Steelix counts a Shiny from a Site once it is played, not one that turns Shiny on the field', () => {
    const { g, p } = start();
    g.makeShiny(p, put(g, p, 'Totodile'));
    expect(p.counters.shinyPlayed ?? 0).toBe(0);
    for (let i = 0; i <= RULES.siteTurns; i++) g.excavate(p);
    expect(p.counters.shinyPlayed ?? 0).toBe(0);
    const at = p.hand.findIndex(h => h.kind === 'unit');
    g.play(0, at);
    expect(p.counters.shinyPlayed).toBe(1);
  });
  it('the Fossil Pokémon', () => {
    const hit = (name: string, shiny: boolean) => { const { g, p } = start(); const u = put(g, p, name, { shiny }), s = put(g, p, 'Snorlax'); const was = [...stats(u), ...stats(s)], c = battle(g, p, [unit('Snorlax', { atk: 0, hp: name === 'Rampardos' ? 1 : 9999 }), unit('Snorlax', { atk: 0, hp: 9999 })]); c.hit(c.boards[0][0], c.boards[1][0]); return [...stats(u), ...stats(s)].map((x, i) => x - was[i]); };
    expect(both(s => hit('Kabuto', s))).toEqual([[2, 1, 0, 0], [4, 2, 0, 0]]);
    expect(both(s => hit('Kabutops', s))).toEqual([[3, 3, 3, 3], [6, 6, 6, 6]]);
    expect(both(s => hit('Rampardos', s))).toEqual([[6, 0, 6, 0], [12, 0, 12, 0]]);
    expect(both(shiny => { const { g, p } = start(); const s = put(g, p, 'Snorlax'); give2(g, p, 'Cranidos', shiny); g.play(0, 0, { target: s.uid }); return s.atk - card('Snorlax').atk; })).toEqual([4, 8]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Bastiodon', { shiny }), s = put(g, p, 'Snorlax'), was = [u.atk, s.atk]; const c = battle(g, p); c.hit(c.boards[1][0], c.boards[0][0]); c.hit(c.boards[1][0], c.boards[0][1]); return [u.atk - was[0], s.atk - was[1]]; })).toEqual([[0, 3], [0, 6]]);
    const { g, p } = start(); put(g, p, 'Aerodactyl'); const c = battle(g, p); c.runTrigger(c.boards[0][0], 'prankster');
    expect(c.boards[1][0].hp).toBe(9989);
  });
  it('Diancie grows for good with every attack', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Diancie', { shiny }), was = u.atk; const c = battle(g, p); return [0, 0].map(() => { c.hit(c.boards[0][0]); return u.atk - was; }); })).toEqual([[8, 24], [24, 80]]);
  });
});
const give2 = (g: Game, p: Player, name: string, shiny: boolean) => p.hand.push({ kind: 'unit', unit: g.newUnit(name, { shiny }) });

describe('Ursaluna', () => {
  /** The types in the Mart after it's played beside these. */
  const mart = (board: string[], shiny = false) => {
    const { g, p } = start({ badge: 6 });
    for (const n of board) put(g, p, n);
    p.itemShop = [{ item: 'Potion', frozen: false, id: 9000 }];
    give(g, p, 'Ursaluna', { shiny });
    const total = poolTotal(g);
    playNamed(g, p, 'Ursaluna');
    expect(poolTotal(g)).toBe(total);
    expect(p.itemShop.map(s => s?.item)).toEqual(['Potion']);
    return p.shop.flatMap(s => (s ? [s.card] : []));
  };
  it('refreshes the Mart with your most common type, itself left out, and leaves the items', () => {
    for (const shiny of [false, true]) {
      const got = mart(['Diglett', 'Onix', 'Snorlax'], shiny);
      expect(got.length).toBeGreaterThan(3);
      expect(got.every(n => isType(n, 'Ground'))).toBe(true);
    }
    expect(mart(['Snorlax']).every(n => isType(n, 'Normal'))).toBe(true);
    expect(mart(['Diglett']).every(n => isType(n, 'Ground'))).toBe(true); // Not a tie with its own Normal.
  });
  it('refreshes with any Pokémon when nothing else is on the field', () => {
    expect(mart([]).length).toBeGreaterThan(3);
  });
  it('is in the pool only with Ground', () => {
    expect(['Ursaluna' in start().g.pool, 'Ursaluna' in newGame(1, 'Cynthia', OLD_FIVE).g.pool]).toEqual([true, false]);
  });
});

describe('with everything else', () => {
  it('a copy of the game for the AI has its own fossils and Site', () => {
    const { g, p } = start({ badge: 2 });
    buy(g, p, 'Dome Fossil'); g.excavate(p);
    const f = g.fork(0)!; f.g.excavate(f.p); f.g.hastenFossils(f.p, 1);
    expect([left(p), fossils(p), left(f.p), f.p.reviving.length]).toEqual([[5], [['Dome Fossil', 1]], [4], 0]);
  });
  it('bots with Steelix play a Shiny before they open a Present', () => {
    const { g, p } = start({ badge: 6 });
    for (const n of ['Steelix', 'Diglett', 'Golett']) put(g, p, n);
    p.gold = 0; p.hand.push({ kind: 'present', badge: 6, from: 'Onix', id: 9500 });
    give(g, p, 'Tauros', { shiny: true });
    aiTurn(g, p);
    const did = p.log.flatMap(l => l.match(/Played Tauros|Opened a Badge 6 Present/) ?? []);
    expect(did.slice(0, 2)).toEqual(['Played Tauros', 'Opened a Badge 6 Present']);
  });
  it('bots play whole games with it, and every copy is accounted for', () => {
    for (const seed of [1, 2]) {
      const g = new Game({ seed, humans: 0, rotation: ['Fire', 'Bug', 'Dark', 'Psychic', 'Ground'] });
      for (const p of g.players) aiPickTrainer(g, p.id);
      const total = poolTotal(g);
      let got = 0;
      const over = () => g.phase === 'over';
      while (g.phase === 'recruit' && g.turn < 40) { g.endTurn(aiTurn); got = Math.max(got, ...g.players.map(p => p.counters.revived ?? 0)); if (!over() && !g.players.some(p => p.pending.length)) expect(poolTotal(g)).toBe(total); }
      expect(over()).toBe(true);
      expect(got).toBeGreaterThan(0);
    }
  }, 60000);
});
