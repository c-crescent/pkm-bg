import { describe, expect, it } from 'vitest';
import { BUILDS, TYPE_HELPERS, buildStates, earlier, isFuel, openSlots } from '../src/core/ai-builds';
import { aiTurn, cardScore, unitScore, nextFoe, planOf, states } from '../src/core/ai';
import { ITEMS, RULES, SHOP_CARDS, isCard } from '../src/core/data';
import { BUG, DRAGON, ELEC, OLD_FIVE, PSYCHIC, give, newGame, put, setShop } from './helpers';
import { isType, unitKeywords } from '../src/core/units';
import type { Game } from '../src/core/game';
import type { PType, Player, Unit } from '../src/core/types';

describe('AI builds (docs/ai-plan.md)', () => {
  it('names only real cards and items', () => {
    const names = [...BUILDS.flatMap(b => [...b.core.flat(), ...b.helpers, ...(b.many ?? []), ...(b.engine ?? []), ...(b.fuel?.cards ?? [])]), ...Object.values(TYPE_HELPERS).flat()];
    for (const n of names) expect(isCard(n) || ITEMS.some(i => i.name === n), n).toBe(true);
  });

  it('tags how every build is played: cycling needs fuel and an engine, rerolling is the exception', () => {
    for (const b of BUILDS) {
      if (b.style === 'reroll') { expect([b.fuel, b.engine], b.id).toEqual([undefined, undefined]); continue; }
      expect(b.engine!.length, b.id).toBeGreaterThan(0);
      expect(SHOP_CARDS.some(c => isFuel(b, c.name)), b.id).toBe(true);
      for (const n of b.engine!) expect([...b.core.flat(), ...b.helpers].includes(n), `${b.id}: ${n}`).toBe(true);
    }
    expect(BUILDS.filter(b => b.style === 'reroll').map(b => b.id)).toEqual(['overflow', 'eternal', 'garchomp', 'durant', 'swarm']);
  });

  it('cycles any Electric Pokémon for hand buffing while Tapu Koko waits in the hand', () => {
    const { g } = newGame(1), b = BUILDS.find(x => x.id === 'handbuff')!;
    expect(isFuel(b, 'Mareep')).toBe(true);
    expect(isFuel(b, 'Elekid')).toBe(false); // Its keyword is its own, and is sold with it.
    expect(isFuel(b, 'Elekid', [g.newUnit('Tapu Koko')])).toBe(true);
    expect(isFuel(b, 'Machop', [g.newUnit('Tapu Koko')])).toBe(false);
  });

  it('starts hand buffing on a reader, two Luxio, or a summoner and a buff, and wants all three', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', ELEC); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'handbuff')!; };
    for (const no of [['Luxio'], ['Pincurchin'], ['Luxio', 'Pincurchin', 'Shinx'], ['Luxio', 'Mareep'], ['Raikou', 'Flaaffy']]) expect(at(...no).progress, no.join()).toBeLessThan(0.5);
    for (const yes of [['Xurkitree'], ['Luxray'], ['Luxio', 'Luxio'], ['Pincurchin', 'Raikou'], ['Luxio', 'Tapu Koko']]) expect(at(...yes).progress, yes.join()).toBeGreaterThanOrEqual(0.5);
    expect(at('Luxio', 'Luxray').done).toBe(false);
    expect(at('Luxio', 'Luxray', 'Flaaffy').done).toBe(true);
  });

  it('collects Luxio for Luxray from the first copy, at Badge 3 and 4', () => {
    const turn = (badge: number, shop: string[], seed = 1) => {
      const { g, p } = newGame(seed, 'Gloria', ELEC);
      g.turn = 7; p.badge = badge; p.badgeCost = 99; p.gold = 10; p.hand = []; p.itemShop = [];
      p.shop = shop.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
      put(g, p, 'Luxio'); put(g, p, 'Flaaffy');
      give(g, p, 'Shinx'); give(g, p, 'Electabuzz'); // A target for each Luxio.
      for (let i = 2; i < 7; i++) { const u = put(g, p, 'Regigigas', { shiny: true }); u.atk = u.hp = 30 + i; }
      const before = p.stats.rerolls;
      aiTurn(g, p);
      return { rerolls: p.stats.rerolls - before, line: [...p.board, ...g.handUnits(p)].filter(u => ['Luxio', 'Luxray'].includes(u.card)).map(u => u.card) };
    };
    const b = BUILDS.find(x => x.id === 'handbuff')!, was = b.triple;
    for (const t of [turn(3, ['Luxio']), turn(4, ['Luxio'])]) expect(t.line.includes('Luxray') || t.line.length >= 2, t.line.join()).toBe(true); // A second copy, or the triple.
    expect(turn(3, ['Luxio', 'Luxio']).line).toContain('Luxray');
    // Over 40 seeds: one turn's rerolls depend on what the Mart happens to show.
    const total = (badge: number) => Array.from({ length: 40 }, (_, i) => turn(badge, [], i + 1).rerolls).reduce((a, c) => a + c, 0);
    const hunts = [total(3), total(4)];
    b.triple = undefined;
    const plain = [total(3), total(4)];
    b.triple = was;
    expect(hunts[0]).toBeGreaterThan(plain[0]);
    expect(hunts[1]).toBeGreaterThan(plain[1]);
  }, 30_000); // 163 AI turns: over the default 5 s on a busy machine.

  /** A late turn of the hand build: this field and hand, this Mart, and nothing else to buy. */
  const handTurn = (field: [string, number, number][], hand: [string, number, number][], shop: string[] = [], gold = 0) => {
    const { g, p } = newGame(1, 'Gloria', ELEC);
    g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = gold; p.hand = []; p.itemShop = [];
    p.shop = shop.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
    for (const [n, a, h] of field) { const u = put(g, p, n); u.atk = a; u.hp = h; }
    for (const [n, a, h] of hand) { const u = give(g, p, n); u.atk = a; u.hp = h; }
    const seen: string[] = [], buy = g.buy;
    g.buy = function (this: typeof g, id, i, ...rest) { const c = this.players[id].shop[i]?.card, r = buy.call(this, id, i, ...rest); if (this === g && r.ok) seen.push(c!); return r; };
    aiTurn(g, p);
    return { field: p.board.map(u => u.card), hand: g.handUnits(p).map(u => u.card), bought: seen };
  };
  const BODIES: [string, number, number][] = [['Regigigas', 40, 40], ['Machop', 41, 41], ['Kyogre', 42, 42]];

  it('buys a summoner only with a target in the hand for it as well', () => {
    const field: [string, number, number][] = [['Pincurchin', 9, 9], ['Flaaffy', 9, 9], ...BODIES];
    // It may reroll and buy something else.
    expect(handTurn(field, [], ['Luxio'], 3).bought).not.toContain('Luxio');
    expect(handTurn(field, [['Electabuzz', 4, 4]], ['Luxio'], 3).bought).not.toContain('Luxio'); // Pincurchin's.
    expect(handTurn(field, [['Electabuzz', 4, 4], ['Morpeko', 3, 3]], ['Luxio'], 3).bought).toEqual(['Luxio']);
  });

  it('keeps a target in the hand for each summoner, and buys one it lacks', () => {
    const field: [string, number, number][] = [['Luxio', 9, 9], ['Pincurchin', 9, 9], ['Flaaffy', 9, 9], ['Regigigas', 40, 40]];
    expect(handTurn(field, [['Electabuzz', 4, 4], ['Morpeko', 3, 3]]).hand.sort()).toEqual(['Electabuzz', 'Morpeko']);
    const full = handTurn([...field, ['Machop', 41, 41], ['Kyogre', 42, 42], ['Machamp', 43, 43]], [], ['Morpeko', 'Machoke'], 3);
    expect([full.bought, full.hand]).toEqual([['Morpeko'], ['Morpeko']]);
  });

  it('keeps Shinx in the hand for the first summoner, once something else is on the field', () => {
    const early = (field: string[]) => {
      const { g, p } = newGame(1, 'Gloria', ELEC);
      g.turn = 4; p.badge = 2; p.badgeCost = 99; p.gold = 0; p.hand = []; p.itemShop = []; p.shop = [];
      for (const n of field) put(g, p, n);
      give(g, p, 'Shinx');
      aiTurn(g, p);
      return g.handUnits(p).map(u => u.card);
    };
    expect([early([]), early(['Machop']), early(['Shinx', 'Machop'])]).toEqual([[], ['Shinx'], ['Shinx']]);
  });

  it('keeps Audino while Raikou is there, and holds Raikou until the hand has a Pokémon', () => {
    const field: [string, number, number][] = [['Luxio', 24, 14], ['Raikou', 6, 6], ['Audino', 5, 5], ['Pincurchin', 9, 9], ...BODIES];
    expect(handTurn(field, [['Shinx', 31, 31], ['Pincurchin', 12, 12], ['Morpeko', 3, 3]]).field).toEqual(expect.arrayContaining(['Raikou', 'Audino']));
    const five: [string, number, number][] = [['Luxio', 9, 9], ['Pincurchin', 9, 9], ...BODIES];
    expect(handTurn(five, [['Raikou', 6, 6]]).hand).toEqual(['Raikou']);
    expect(handTurn(five, [['Raikou', 6, 6], ['Shinx', 3, 3]]).field).toContain('Raikou');
  });

  it('plays a grown Luxio over a filler in slot 7, when it has a target', () => {
    const field: [string, number, number][] = [['Luxray', 68, 89], ['Shinx', 31, 38], ['Mareep', 24, 29], ['Raikou', 16, 14], ['Xurkitree', 10, 10], ['Pincurchin', 15, 10], ['Bouffalant', 10, 6]];
    const r = handTurn(field, [['Tapu Koko', 100, 100], ['Tapu Koko', 22, 22], ['Luxio', 8, 9], ['Corvisquire', 9, 10]]);
    expect(r.field).toContain('Luxio');
    expect(r.field).not.toContain('Bouffalant');
  });

  it('does not put a build barely started before one well under way', () => {
    const { g } = newGame(1, 'Cynthia', ELEC);
    const odds = () => ({ turns: 5, leadTurns: 0, seen: (n: string) => (['Corviknight', 'Braviary', 'Noivern', 'Pelipper'].includes(n) ? 9 : ['Luxray', 'Xurkitree', 'Raikou', 'Flaaffy', 'Tapu Koko'].includes(n) ? 0.6 : 0) });
    const all = buildStates(['Luxio', 'Luxio', 'Mareep', 'Rookidee'].map(n => g.newUnit(n)), () => true, odds);
    const at = (id: string) => all.find(s => s.build.id === id)!;
    expect(at('feathers').outlook).toBeGreaterThan(at('handbuff').outlook);
    expect(all[0].build.id).toBe('handbuff');
  });

  const FLY: PType[] = ['Flying', 'Fire', 'Water', 'Grass', 'Dragon'];
  /** A turn in a Flying lobby with nothing in the Mart; every sale and play of this turn, in order. */
  const flyTurn = (field: string[], set: (g: Game, p: Player) => void) => {
    const { g, p } = newGame(1, 'Gloria', FLY);
    g.turn = 9; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.itemShop = []; p.shop = [];
    for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 20; }
    set(g, p);
    const did: string[] = [], sell = g.sell, play = g.play;
    g.sell = function (this: Game, id, uid) { const c = this.players[id].board.find(u => u.uid === uid)?.card, r = sell.call(this, id, uid); if (this === g && r.ok) did.push(`sell ${c}`); return r; };
    g.play = function (this: Game, id, i, ...rest) { const h = this.players[id].hand[i], r = play.call(this, id, i, ...rest); if (this === g && r.ok && h.kind === 'unit') did.push(`play ${h.unit.card}`); return r; };
    aiTurn(g, p);
    return { g, p, did };
  };

  it('starts Feathers only with a card that makes cycling pay', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', FLY); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'feathers')!.progress; };
    for (const no of [['Corvisquire', 'Wingull', 'Rufflet'], ['Noibat', 'Corviknight'], ['Noibat', 'Drifloon']]) expect(at(...no), no.join()).toBeLessThan(0.5);
    for (const yes of [['Pelipper'], ['Tornadus', 'Noibat'], ['Drifblim']]) expect(at(...yes), yes.join()).toBeGreaterThanOrEqual(0.5);
  });

  it('buys a Pokémon to cycle before a Mart item once Feathers has a card that makes cycling pay', () => {
    const bought = (payoff: string) => flyTurn(['Corviknight', 'Bombirdier', payoff, 'Noibat', 'Machamp', 'Snorlax', 'Kangaskhan'], (_, p) => {
      p.gold = 3; p.shop = [{ card: 'Bulbasaur', atk: 0, hp: 0, frozen: false, id: 900 }]; p.itemShop = [{ item: 'Metronome', id: 901, frozen: false }] as never;
    }).did.includes('play Bulbasaur');
    expect([bought('Tornadus'), bought('Noivern')]).toEqual([true, false]);
  });

  it('cycles an off-type that pays off in any build, and leaves one that does not', () => {
    const did = (name: string) => flyTurn(['Charizard', 'Slowbro', 'Machamp', 'Tyrantrum', 'Snorlax', 'Kangaskhan', 'Venusaur'].filter(isCard), (g, p) => {
      for (const u of p.board) u.atk = u.hp = 60;
      while (p.board.length < 7) { const u = put(g, p, 'Kangaskhan'); u.atk = u.hp = 60; }
      p.gold = 3; p.shop = [{ card: name, atk: 0, hp: 0, frozen: false, id: 900 }];
    }).did.includes(`play ${name}`);
    expect(['Tatsugiri', 'Regigigas', 'Appletun'].map(did)).toEqual([true, true, false]);
  });

  it('sells a spare core card before a strong Pokémon from outside the build once every core slot is filled', () => {
    const { did } = flyTurn(['Pelipper', 'Noibat', 'Corviknight', 'Bombirdier', 'Bombirdier', 'Drifloon', 'Bellibolt'], (_, p) => {
      p.board[6].atk = 74; p.board[6].hp = 66;
      p.gold = 3; p.shop = [{ card: 'Kecleon', atk: 0, hp: 0, frozen: false, id: 900 }];
    });
    expect(did).toContain('sell Drifloon');
    expect(did).not.toContain('sell Bellibolt');
  });

  it('counts its extra item stats when it chooses a Mart item', () => {
    const buys = (power: number) => {
      const { p } = flyTurn(['Kangaskhan', 'Machamp', 'Charizard', 'Slowbro'].filter(isCard), (_, p) => {
        p.gold = 2; p.itemBonus = [power, power]; p.itemShop = [{ item: 'Health Feather', id: 901, frozen: false }, { item: 'Super Potion', id: 902, frozen: false }] as never;
      });
      return p.itemShop.map(s => s?.item);
    };
    expect([buys(0), buys(6)]).toEqual([['Health Feather', undefined], [undefined, 'Super Potion']]);
  });

  it('cycles Flying Pokémon with a payoff on the field, whatever build it plays', () => {
    const bought = (first: string, mart: string) => {
      const { p, did } = flyTurn([first, 'Machamp', 'Kangaskhan', 'Venusaur', 'Tapu Bulu', 'Regigigas', 'Bouffalant'], (_, p) => { // A Grass build.
        for (const u of p.board) u.atk = u.hp = 60;
        p.gold = 3; p.shop = [{ card: mart, atk: 0, hp: 0, frozen: false, id: 900 }];
      });
      return did.includes(`play ${mart}`) || [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))].some(u => u.card === mart);
    };
    for (const mart of ['Wingull', 'Doduo', 'Tornadus']) expect([bought('Pelipper', mart), bought('Machamp', mart)], mart).toEqual([true, false]);
    expect(bought('Machamp', 'Swablu')).toBe(true); // It sells for what it cost.
  });

  it('cycles what raises its item stats once it uses many items a turn', () => {
    const did = (items: number) => flyTurn(['Machamp', 'Kangaskhan', 'Machamp', 'Kangaskhan', 'Regigigas', 'Regigigas', 'Bouffalant'], (_, p) => { // No triple.
      for (const u of p.board) u.atk = u.hp = u.card === 'Bouffalant' ? 10 : 60;
      p.counters.aiItems = items; p.gold = 3; p.shop = [{ card: 'Comfey', atk: 0, hp: 0, frozen: false, id: 901 }, { card: 'Rookidee', atk: 0, hp: 0, frozen: false, id: 900 }];
    }).did.includes('play Rookidee');
    expect([did(0), did(6)]).toEqual([false, true]);
  });

  it('buys and uses an item that pays itself back before it spends its ₽ on anything else', () => {
    for (const [item, gold] of [['Pearl', 3], ['Pretty Feather', 3], ['Odd Keystone', 3]] as const) {
      const { p, did } = flyTurn(['Pelipper', 'Noibat', 'Corvisquire'], (_, p) => {
        p.gold = gold; p.itemShop = [{ item, id: 901, frozen: false }] as never;
        p.shop = [{ card: 'Tornadus', atk: 0, hp: 0, frozen: false, id: 900 }]; // A core piece takes all the ₽.
      });
      expect([p.itemShop[0]?.item, p.hand.some(h => h.kind === 'item'), did.includes('play Tornadus')], item).toEqual([undefined, false, true]);
    }
  });

  it('cycles on the turn after a level, rather than level twice in a row, once cycling pays', () => {
    const badge = (payoff: string, levelled: number) => flyTurn(['Corvisquire', 'Rufflet', payoff, 'Wingull', 'Machamp', 'Snorlax', 'Kangaskhan'], (g, p) => {
      p.badge = 3; p.badgeCost = 5; p.gold = 6; g.turn = 8; p.counters.aiLevelled = levelled;
    }).p.badge;
    expect([badge('Pelipper', 7), badge('Pelipper', 6)]).toEqual([3, 4]);
  });

  it('cycles only what gives something back while Feathers lacks a core piece, and rerolls for it', () => {
    const run = (field: string[], name: string) => flyTurn(field, (_, p) => { p.gold = 5; p.shop = [{ card: name, atk: 0, hp: 0, frozen: false, id: 900 }]; }).did.includes(`play ${name}`);
    const open = ['Pelipper', 'Noibat', 'Corvisquire', 'Wingull', 'Machamp', 'Kangaskhan', 'Machamp'], full = ['Pelipper', 'Noibat', 'Corviknight', 'Bombirdier', 'Machamp', 'Kangaskhan', 'Machamp'];
    expect([run(open, 'Bulbasaur'), run(open, 'Tatsugiri'), run(full, 'Bulbasaur')]).toEqual([false, true, true]);
  });

  describe('Salamence', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', DRAGON); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'salamence')!; };
    it('starts on Salamence, or on Shelgon with two more Dragons', () => {
      for (const no of [['Shelgon'], ['Terapagos'], ['Shelgon', 'Deino', 'Kangaskhan']]) expect(at(...no).progress, no.join()).toBeLessThan(0.5);
      for (const yes of [['Salamence'], ['Shelgon', 'Deino', 'Tyrunt']]) expect(at(...yes).progress, yes.join()).toBeGreaterThanOrEqual(0.5);
    });
    it('runs only with three other Dragons, and still buys Terapagos before anything else', () => {
      expect(at('Salamence', 'Terapagos', 'Deino', 'Tyrunt').done).toBe(false);
      expect(at('Salamence', 'Deino', 'Tyrunt', 'Zygarde').done).toBe(true);
      expect(turn([['Salamence', 20], ['Deino', 30], ['Tyrunt', 30], ['Zweilous', 30], ['Machamp', 30], ['Machamp', 30]], ['Tatsugiri', 'Terapagos'], ['Assault Vest'], 3).field).toContain('Terapagos');
    });
    /** One late turn with this field, Mart and items; nothing better to do. */
    const turn = (field: [string, number][], shop: string[], items: string[], gold: number, seed = 1) => {
      const { g, p } = newGame(seed, 'Gloria', DRAGON);
      g.turn = 11; p.badge = 5; p.badgeCost = 99; p.gold = gold; p.hand = [];
      p.shop = shop.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
      p.itemShop = items.map((item, i) => ({ item, id: 950 + i, frozen: false })) as never;
      for (const [n, s] of field) { const u = put(g, p, n); u.atk = u.hp = s; }
      const rolls = p.stats.rerolls;
      aiTurn(g, p);
      return { field: p.board.map(u => u.card), rolls: p.stats.rerolls - rolls };
    };
    it('keeps its Dragons over stronger Pokémon of other types', () => {
      const { field } = turn([['Salamence', 20], ['Terapagos', 5], ['Deino', 8], ['Tyrunt', 8], ['Zweilous', 8], ['Machamp', 25], ['Charizard', 30]].filter(([n]) => isCard(n as string)) as [string, number][], ['Tatsugiri', 'Dracovish'], [], 6);
      for (const n of ['Salamence', 'Terapagos']) expect(field).toContain(n);
      expect(field.filter(n => isType(n, 'Dragon')).length).toBeGreaterThanOrEqual(4);
    });
    it('rerolls for Debuts before it buys ordinary items', () => {
      const field: [string, number][] = [['Salamence', 20], ['Terapagos', 20], ['Deino', 40], ['Tyrunt', 40], ['Zweilous', 40], ['Dragonair', 40], ['Dragonair', 40]];
      // Over 20 seeds: one turn's rerolls depend on what the Mart happens to show.
      const rolls = () => Array.from({ length: 20 }, (_, i) => turn(field, [], ['Assault Vest', 'Spicy Curry'], 8, i + 1).rolls).reduce((a, b) => a + b, 0);
      const b = BUILDS.find(x => x.id === 'salamence')!, dug = rolls();
      b.digs = false;
      const plain = rolls();
      b.digs = true;
      expect(dug).toBeGreaterThan(plain);
    });
    it('counts Ninjask as a helper only while Zygarde is on the field', () => {
      const score = (other: string) => { const { g, p } = newGame(1, 'Gloria', DRAGON); for (const n of ['Salamence', 'Terapagos', 'Deino', 'Tyrunt', other]) put(g, p, n); return cardScore(g, p, 'Ninjask'); };
      expect(score('Zygarde')).toBeGreaterThan(score('Tatsugiri') + 3);
    });
  });

  describe('Dracozolt', () => {
    const all = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', DRAGON); return buildStates(names.map(n => g.newUnit(n))); };
    const at = (...names: string[]) => all(...names).find(s => s.build.id === 'dracozolt')!;
    it('starts on Dracozolt, and runs with a keeper and three other Dragons', () => {
      expect(at('Gabite', 'Tyrunt', 'Deino').progress).toBeLessThan(0.5);
      expect(at('Dracozolt').progress).toBeGreaterThanOrEqual(0.5);
      expect(at('Dracozolt', 'Tyrunt', 'Deino').done).toBe(false);
      expect(at('Dracozolt', 'Tyrunt', 'Deino', 'Gible').done).toBe(true);
      expect(at('Dracozolt', 'Shelgon', 'Deino', 'Gible').done).toBe(false);
    });
    it('gives way to a finished Dragonite or Garchomp', () => {
      const field = ['Dracozolt', 'Dragonair', 'Tyrunt', 'Gabite', 'Deino'];
      expect(all(...field)[0].build.id).toBe('dracozolt');
      for (const [n, id] of [['Dragonite', 'dragonite'], ['Garchomp', 'garchomp']]) expect(all(...field, n)[0].build.id).toBe(id);
    });
    it('cycles what raises item power', () => {
      const score = (...field: string[]) => { const { g, p } = newGame(1, 'Gloria', DRAGON); g.turn = 9; p.badge = 4; p.badgeCost = 99; p.gold = 3; p.hand = []; p.itemShop = []; for (const n of [...field, 'Tyrunt', 'Dragonair', 'Deino', 'Shelgon', 'Bagon']) put(g, p, n); p.shop = [{ card: 'Comfey', atk: 0, hp: 0, frozen: false, id: 901 }, { card: 'Rookidee', atk: 0, hp: 0, frozen: false, id: 900 }] as never; aiTurn(g, p); return p.itemBonus[0]; };
      expect(score('Tatsugiri')).toBe(0);
      expect(score('Dracozolt')).toBe(1);
    });
  });

  describe('Garchomp', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', DRAGON); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'garchomp')!; };
    /** One late turn with this field; what it did, in order. */
    const turn = (field: string[], set: (p: Player) => void) => {
      const { g, p } = newGame(1, 'Gloria', DRAGON);
      g.turn = 12; p.badge = 6; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      set(p);
      const did: string[] = [], sell = g.sell, act = g.activate, item = g.buyItem;
      g.sell = function (this: Game, id, uid) { const c = this.players[id].board.find(u => u.uid === uid)?.card, r = sell.call(this, id, uid); if (this === g && r.ok) did.push(`sell ${c}`); return r; };
      g.activate = function (this: Game, id, uid, ...rest) { const on = this.players[id].board.find(u => u.uid === rest[0])?.card, r = act.call(this, id, uid, ...rest); if (this === g && r.ok) did.push(`activate on ${on}`); return r; };
      g.buyItem = function (this: Game, ...a) { const r = item.apply(this, a); if (this === g && r.ok) did.push('item'); return r; };
      aiTurn(g, p);
      return { p, did };
    };
    const item = (...names: string[]) => names.map((item, i) => ({ item, id: 950 + i, frozen: false })) as never;

    it('starts on Garchomp or two Gabite, and runs with three other Dragons', () => {
      for (const no of [['Gabite'], ['Gabite', 'Tyrantrum']]) expect(at(...no).progress, no.join()).toBeLessThan(0.5);
      for (const yes of [['Garchomp'], ['Gabite', 'Gabite']]) expect(at(...yes).progress, yes.join()).toBeGreaterThanOrEqual(0.5);
      expect([at('Garchomp', 'Tyrunt', 'Bagon').done, at('Garchomp', 'Tyrantrum', 'Tyrunt', 'Bagon').done]).toEqual([false, true]);
    });
    it('keeps a second Garchomp when it cycles', () => {
      const { did } = turn(['Garchomp', 'Garchomp', 'Tyrantrum', 'Dragonair', 'Tyrunt', 'Bagon', 'Bagon'], p => {
        p.board[1].atk = p.board[1].hp = 5; p.gold = 4; p.shop = [{ card: 'Tatsugiri', atk: 0, hp: 0, frozen: false, id: 900 }];
      });
      expect(did.some(d => d.startsWith('sell'))).toBe(true);
      expect(did).not.toContain('sell Garchomp');
    });
    it('uses Tyrantrum on Garchomp, before it buys items', () => {
      const { did } = turn(['Garchomp', 'Tyrantrum', 'Gabite', 'Tyrunt', 'Bagon'], p => { p.gold = 4; p.itemShop = item('Super Potion', 'Muddy Water'); });
      expect(did[0]).toBe('activate on Garchomp');
      expect(did).toContain('item');
    });
    it('gives Garchomp no Taunt, and has it attack first even with one', () => {
      const vest = turn(['Garchomp', 'Tyrunt', 'Bagon'], p => { p.board[0].atk = p.board[0].hp = 90; p.hand = [{ kind: 'item', item: 'Assault Vest', id: 1 } as Player['hand'][number]]; }).p;
      expect(vest.hand).toEqual([]);
      expect(vest.board.find(u => u.card === 'Garchomp')!.kw).not.toContain('taunt');
      expect(turn(['Tyrunt', 'Bagon', 'Garchomp'], p => { p.board[2].kw.push('taunt'); }).p.board[0].card).toBe('Garchomp');
    });
    it('raises item power for its Dragon Fangs', () => {
      const buys = (first: string) => turn([first, 'Tyrunt', 'Tyrunt', 'Bagon', 'Dragonair', 'Dragonair', 'Bagon'], p => { p.gold = 3; p.shop = [{ card: "Farfetch'd", atk: 0, hp: 0, frozen: false, id: 900 }]; }).p.itemBonus.some(n => n > 0);
      expect([buys('Garchomp'), buys('Druddigon')]).toEqual([true, false]);
    });
  });

  describe('Charizard', () => {
    const at = (...names: string[]) => { const { g } = newGame(1); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'selfburn')!; };
    const turn = (field: string[], mart: string[], gold = 3) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = gold; p.hand = []; p.itemShop = [];
      p.shop = mart.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      const did: string[] = [], play = g.play, sell = g.sell;
      g.play = function (this: Game, id, i, ...rest) { const h = this.players[id].hand[i], r = play.call(this, id, i, ...rest); if (this === g && r.ok && h.kind === 'unit') did.push(`play ${h.unit.card}`); return r; };
      g.sell = function (this: Game, id, uid) { const c = this.players[id].board.find(u => u.uid === uid)?.card, r = sell.call(this, id, uid); if (this === g && r.ok) did.push(`sell ${c}`); return r; };
      aiTurn(g, p);
      return { did, field: p.board.map(u => u.card) };
    };

    it('starts on Charizard alone, and runs with Vulpix or Ninetales', () => {
      expect(at('Vulpix', 'Ninetales', 'Litleo', 'Larvesta', 'Charmeleon').progress).toBeLessThan(0.5);
      expect(at('Charizard').progress).toBeGreaterThanOrEqual(0.5);
      expect([at('Charizard', 'Vulpix').done, at('Charizard', 'Ninetales').done]).toEqual([true, true]);
    });
    it('buys Ninetales beside Vulpix, Larvesta, and another Charizard, and keeps them', () => {
      for (const n of ['Ninetales', 'Larvesta']) expect(turn(['Charizard', 'Vulpix', 'Machamp', 'Machamp', 'Kangaskhan', 'Kangaskhan', 'Regigigas'], ['Tapu Bulu', n]).field, n).toEqual(expect.arrayContaining(['Charizard', 'Vulpix', n]));
      const { did } = turn(['Charizard', 'Charizard', 'Vulpix', 'Ninetales', 'Larvesta', 'Machamp', 'Machamp'], ['Numel', 'Snorlax'], 6);
      expect(did.some(d => d === 'sell Machamp')).toBe(true);
      expect(did.some(d => ['sell Charizard', 'sell Ninetales', 'sell Larvesta'].includes(d))).toBe(false);
    });
    it('cycles any Fire Pokémon with Larvesta on the field', () => {
      const plays = (fifth: string) => turn(['Charizard', 'Vulpix', 'Ninetales', fifth, 'Machamp', 'Machamp', 'Kangaskhan'], ['Darumaka']).did.includes('play Darumaka');
      expect([plays('Larvesta'), plays('Kangaskhan')]).toEqual([true, false]);
    });
  });

  describe('Kyogre', () => {
    const at = (...names: string[]) => { const { g } = newGame(1); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'tide')!; };
    const setup = (field: string[], badge = 6, gold = 3) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 12; p.badge = badge; p.badgeCost = badge < 6 ? 5 : 0; p.gold = gold; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      return { g, p };
    };
    const move = (from: string, id: number) => ({ kind: 'move', from, m: 1, id }) as const;

    it('starts on Kyogre, and runs with Tapu Fini or Greninja', () => {
      expect(at('Tapu Fini', 'Frogadier', 'Wailmer').progress).toBeLessThan(0.5);
      expect(at('Kyogre').progress).toBeGreaterThanOrEqual(0.5);
      expect([at('Kyogre', 'Tapu Fini').done, at('Kyogre', 'Greninja').done]).toEqual([true, true]);
    });
    it('cycles Frogadier for its Echoed Voice, even with another on the field', () => {
      const { g, p } = setup(['Kyogre', 'Greninja', 'Wailmer', 'Frogadier', 'Machamp', 'Machamp', 'Kangaskhan']);
      p.shop = [{ card: 'Frogadier', atk: 0, hp: 0, frozen: false, id: 900 }];
      aiTurn(g, p);
      expect(p.counters.deepBlues).toBe(1);
    });
    it('gives Wailmer Echoed Voice first, before a TM that only adds Atk', () => {
      const { g, p } = setup(['Kyogre', 'Greninja', 'Wailmer'], 6, 0);
      p.counters.deepBlues = 5;
      p.hand = [move('Totodile', 1), move('Frogadier', 2)];
      const w = p.board[2], used: string[] = [], play = g.play;
      g.play = function (this: Game, id, i, ...rest) { const h = this.players[id].hand[i]; if (this === g && h.kind === 'move') used.push(h.from); return play.call(this, id, i, ...rest); };
      aiTurn(g, p);
      expect(used).toEqual(['Frogadier', 'Totodile']);
      expect(w.hp).toBe(42);
    });
    it('keeps a second Greninja', () => {
      const { g, p } = setup(['Kyogre', 'Tapu Fini', 'Greninja', 'Machamp', 'Machamp', 'Kangaskhan', 'Regigigas']);
      p.shop = [{ card: 'Greninja', atk: 0, hp: 0, frozen: false, id: 900 }];
      const sold: string[] = [], sell = g.sell;
      g.sell = function (this: Game, id, uid) { const c = this.players[id].board.find(u => u.uid === uid)?.card; if (this === g && c) sold.push(c); return sell.call(this, id, uid); };
      aiTurn(g, p);
      expect([...p.board, ...g.handUnits(p)].filter(u => u.card === 'Greninja').length).toBe(2);
      expect(sold.some(c => ['Kyogre', 'Tapu Fini', 'Greninja'].includes(c))).toBe(false);
    });
    it('levels to Badge 6 while it lacks Tapu Fini and Greninja', () => {
      const { g, p } = setup(['Kyogre', 'Wailmer', 'Frogadier', 'Machamp', 'Machamp', 'Kangaskhan', 'Regigigas'], 5, 8);
      aiTurn(g, p);
      expect(p.badge).toBe(6);
    });
  });

  describe('Suicune', () => {
    const setup = (field: string[], gold: number) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 12; p.badge = 6; p.badgeCost = 0; p.gold = gold; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      const did: string[] = [], play = g.play, sell = g.sell, reroll = g.reroll, item = g.buyItem;
      g.play = function (this: Game, id, i, ...rest) { const h = this.players[id].hand[i]; if (this === g) did.push(h.kind === 'unit' ? `play ${h.unit.card}` : 'use'); return play.call(this, id, i, ...rest); };
      g.sell = function (this: Game, id, uid) { const c = this.players[id].board.find(u => u.uid === uid)?.card; if (this === g) did.push(`sell ${c}`); return sell.call(this, id, uid); };
      g.reroll = function (this: Game, ...a) { if (this === g) did.push('reroll'); return reroll.apply(this, a); };
      g.buyItem = function (this: Game, ...a) { if (this === g) did.push('buy item'); return item.apply(this, a); };
      return { g, p, did };
    };
    const FULL = ['Suicune', 'Quaquaval', 'Machamp', 'Machamp', 'Kangaskhan', 'Kangaskhan', 'Regigigas'];

    it('runs on Suicune alone', () => {
      const { g } = newGame(1);
      expect(buildStates([g.newUnit('Suicune')]).find(s => s.build.id === 'suicune')!.done).toBe(true);
    });
    it('does not take over a field that holds more of another finished build', () => {
      const { g } = newGame(1);
      const top = (...names: string[]) => buildStates(names.map(n => g.newUnit(n)))[0].build.id;
      expect(top('Suicune', 'Toxicroak', 'Okidogi', 'Machop', 'Gurdurr')).toBe('gems-okidogi');
    });
    it('rerolls for Water before it buys ordinary items', () => {
      const { g, p, did } = setup(FULL, 6);
      p.itemShop = [{ item: 'Potion', frozen: false, id: 1 }];
      aiTurn(g, p);
      expect(did.find(d => d === 'reroll' || d === 'buy item')).toBe('reroll');
    });
    it('uses what is in the hand before it plays a Water Pokémon', () => {
      const { g, p, did } = setup(FULL, 0);
      p.hand = [{ kind: 'unit', unit: g.newUnit('Froakie') }, { kind: 'item', item: 'Potion', id: 1 }, { kind: 'move', from: 'Totodile', m: 1, id: 2 }, { kind: 'gem', id: 3 }];
      aiTurn(g, p);
      expect(did.filter(d => d === 'use' || d === 'play Froakie').slice(0, 4)).toEqual(['use', 'use', 'use', 'play Froakie']);
    });
    it('keeps Quaquaval, and takes a second Suicune whatever its stats', () => {
      const { g, p, did } = setup(FULL, 3);
      p.board[1].atk = p.board[1].hp = 5;
      p.shop = [{ card: 'Suicune', atk: 0, hp: 0, frozen: false, id: 900 }];
      aiTurn(g, p);
      expect(p.board.filter(u => u.card === 'Suicune').length).toBe(2);
      expect(did).not.toContain('sell Quaquaval');
    });
  });

  describe('Wishiwashi', () => {
    const at = (...names: string[]) => { const { g } = newGame(1); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'wishiwashi')!; };
    const setup = (field: string[], gold = 0) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 12; p.badge = 6; p.badgeCost = 0; p.gold = gold; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      return { g, p };
    };
    const WATER = ['Wishiwashi', 'Wailmer', 'Wailord', 'Feraligatr'];

    it('runs on Wishiwashi with 3 other Water Pokémon', () => {
      expect(at('Wishiwashi', 'Ditto', 'Wailmer', 'Wailord').done).toBe(false);
      expect(at(...WATER).done).toBe(true);
    });
    it('stays the build it was, and stays on the field, when a lone Suicune arrives', () => {
      const { g, p } = setup([...WATER, 'Machamp', 'Suicune', 'Regigigas']);
      p.board[0].atk = p.board[0].hp = 5;
      p.counters.aiPlan = BUILDS.findIndex(b => b.id === 'wishiwashi') + 1;
      expect(planOf(g, p)?.build.id).toBe('wishiwashi');
      p.counters.aiPlan = BUILDS.findIndex(b => b.id === 'suicune') + 1; g.turn++;
      p.hand = [{ kind: 'unit', unit: g.newUnit('Riolu') }];
      aiTurn(g, p);
      expect(p.board.some(u => u.card === 'Wishiwashi')).toBe(true);
    });
    it('uses Withdraw and Aqua Ring on Wishiwashi', () => {
      const { g, p } = setup([...WATER, 'Machamp']);
      p.board[0].atk = p.board[0].hp = 5;
      p.hand = [{ kind: 'move', from: 'Froakie', m: 1, id: 1 }, { kind: 'move', from: 'Alomomola', m: 1, id: 2 }];
      aiTurn(g, p);
      expect(unitKeywords(p.board.find(u => u.card === 'Wishiwashi')!)).toEqual(expect.arrayContaining(['taunt', 'revive']));
    });
    it('takes a second Wishiwashi whatever its stats, and cycles a Water Pokémon with a TM', () => {
      const field = [...WATER, 'Machamp', 'Kangaskhan', 'Regigigas'];
      const a = setup(field, 3);
      a.p.shop = [{ card: 'Wishiwashi', atk: 0, hp: 0, frozen: false, id: 900 }];
      aiTurn(a.g, a.p);
      expect(a.p.board.filter(u => u.card === 'Wishiwashi').length).toBe(2);
      const b = setup(field, 3);
      b.p.shop = [{ card: 'Totodile', atk: 0, hp: 0, frozen: false, id: 900 }];
      aiTurn(b.g, b.p);
      expect(b.p.counters.used).toBe(1);
    });
  });

  describe('Oricorio', () => {
    const OR = 'Oricorio (Baile Style)';
    const at = (...names: string[]) => { const { g } = newGame(1); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'martbuff')!; };
    const turn = (field: string[], mart: string[]) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 12; p.badge = 6; p.badgeCost = 99; p.gold = 3; p.hand = []; p.itemShop = [];
      p.shop = mart.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      aiTurn(g, p);
      return p.board.map(u => u.card);
    };

    it('starts on Oricorio, and runs with Larvesta or Ho-Oh and another Fire Pokémon', () => {
      expect(at('Ho-Oh', 'Larvesta', 'Pyroar').progress).toBeLessThan(0.5);
      expect(at(OR).progress).toBeGreaterThanOrEqual(0.5);
      expect([at(OR, 'Ho-Oh').done, at(OR, 'Ho-Oh', 'Pyroar').done, at(OR, 'Larvesta', 'Pyroar').done]).toEqual([false, true, true]);
    });
    it('runs without Oranguru, but wants it more than a second Ho-Oh', () => {
      expect(BUILDS.find(b => b.id === 'martbuff')!.core.flat()).not.toContain('Oranguru');
      const field = turn([OR, 'Ho-Oh', 'Larvesta', 'Pyroar', 'Machamp', 'Machamp', 'Kangaskhan'], ['Ho-Oh', 'Oranguru']);
      expect(field).toEqual(expect.arrayContaining([OR, 'Ho-Oh', 'Larvesta', 'Oranguru']));
      // With the field full of the build, the second Ho-Oh makes room for it.
      expect(turn([OR, 'Ho-Oh', 'Ho-Oh', 'Larvesta', 'Pyroar', 'Heatmor', 'Oranguru'], ['Snorlax'])).toContain('Oranguru');
    });
  });

  describe('Blacephalon', () => {
    const at = (...names: string[]) => { const { g } = newGame(1); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'blast')!; };
    const turn = (field: string[], set: (p: Player) => void) => {
      const { g, p } = newGame(1, 'Gloria');
      g.turn = 10; p.badge = 6; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      set(p); aiTurn(g, p);
      return p.board.map(u => u.card);
    };
    const mart = (...cards: string[]) => cards.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));

    it('runs on Blacephalon with Darmanitan or Volcarona, and starts on neither alone', () => {
      for (const no of [['Blacephalon'], ['Darmanitan'], ['Volcarona', 'Darmanitan', 'Ditto', 'Ninjask']]) expect(at(...no).progress, no.join()).toBeLessThan(0.5);
      expect([at('Blacephalon', 'Darmanitan').done, at('Blacephalon', 'Volcarona').done]).toEqual([true, true]);
    });
    it('then buys the other one, Ditto and Ninjask', () => {
      for (const missing of ['Darmanitan', 'Volcarona', 'Ditto', 'Ninjask']) {
        const rest = ['Blacephalon', 'Darmanitan', 'Volcarona', 'Ditto', 'Ninjask'].filter(n => n !== missing);
        expect(turn([...rest, 'Machamp', 'Machamp', 'Kangaskhan'], p => { p.gold = 3; p.shop = mart('Tapu Bulu', missing); }), missing).toEqual(expect.arrayContaining([...rest, missing]));
      }
    });
    it('levels for Volcarona once it runs, before upgrades, unless it is low on life', () => {
      const level = (second: string, hp = 30) => {
        const { g, p } = newGame(1, 'Gloria');
        g.turn = 9; p.badge = 5; p.badgeCost = 6; p.gold = 6; p.hp = hp; p.armor = 0; p.hand = []; p.shop = mart('Tapu Bulu'); p.itemShop = [];
        for (const n of ['Blacephalon', second, 'Machamp', 'Kangaskhan']) put(g, p, n);
        const did: string[] = [], up = g.buyBadge, buy = g.buy;
        g.buyBadge = function (this: Game, id) { const r = up.call(this, id); if (this === g && r.ok) did.push('level'); return r; };
        g.buy = function (this: Game, ...a) { const r = buy.apply(this, a); if (this === g && r.ok) did.push('buy'); return r; };
        aiTurn(g, p);
        return did[0];
      };
      expect(level('Darmanitan')).toBe('level');
      expect(level('Darmanitan', 8)).not.toBe('level');
    });
    it('keeps a second Blacephalon', () => {
      const field = turn(['Blacephalon', 'Blacephalon', 'Darmanitan', 'Volcarona', 'Ditto', 'Machamp', 'Machamp'], p => { p.board[1].atk = p.board[1].hp = 5; p.gold = 3; p.shop = mart('Tatsugiri', 'Snorlax'); });
      expect(field.filter(n => n === 'Blacephalon')).toHaveLength(2);
    });
    it('leaves Blacephalon the left-most Aftermath for Ninjask, however many others there are', () => {
      const field = turn(['Houndour', 'Pyroar', 'Machamp', 'Blacephalon', 'Darmanitan', 'Ninjask'], () => {});
      for (const n of ['Houndour', 'Pyroar']) expect(field.indexOf('Blacephalon'), n).toBeLessThan(field.indexOf(n));
      expect(field.indexOf('Blacephalon')).toBeGreaterThan(field.indexOf('Machamp'));
    });
  });

  describe('Dragonite', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', DRAGON); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'dragonite')!; };
    /** One late turn with this field: the field after it, and what it bought and played, in order. */
    const turn = (field: string[], set: (p: Player) => void) => {
      const { g, p } = newGame(1, 'Gloria', DRAGON);
      g.turn = 12; p.badge = 6; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      set(p);
      const did: string[] = [], play = g.play, item = g.buyItem;
      g.play = function (this: Game, id, i, ...rest) { const h = this.players[id].hand[i], r = play.call(this, id, i, ...rest); if (this === g && r.ok) did.push(h.kind === 'item' ? h.item : h.kind === 'unit' ? h.unit.card : h.kind); return r; };
      g.buyItem = function (this: Game, id, i) { const n = this.players[id].itemShop[i]?.item, r = item.call(this, id, i); if (this === g && r.ok) did.push(`buy ${n}`); return r; };
      aiTurn(g, p);
      return { field: p.board.map(u => u.card), did };
    };
    const mart = (card: string) => [{ card, atk: 0, hp: 0, frozen: false, id: 900 }];

    it('starts on Dragonite alone, and runs with three other Dragons', () => {
      expect(at('Dragonair', 'Dragonair', 'Tyrunt', 'Tyrantrum').progress).toBeLessThan(0.5);
      expect(at('Dragonite').progress).toBeGreaterThanOrEqual(0.5);
      expect([at('Dragonite', 'Tyrunt', 'Bagon').done, at('Dragonite', 'Tyrunt', 'Bagon', 'Deino').done]).toEqual([false, true]);
    });
    it('puts Dragonair between Dragons that need it', () => {
      const { field } = turn(['Dragonite', 'Machamp', 'Dragonair', 'Tyrunt', 'Machamp', 'Zweilous'], () => {});
      const i = field.indexOf('Dragonair');
      expect([field[i - 1], field[i + 1]].sort()).toEqual(['Dragonite', 'Zweilous']);
    });
    it('plays Dragonite before it uses the items it holds', () => {
      const { did } = turn(['Tyrunt', 'Bagon', 'Deino', 'Dragonair'], p => {
        p.gold = 3; p.shop = mart('Dragonite'); p.hand = [{ kind: 'item', item: 'Potion', id: 1 }, { kind: 'item', item: 'X Attack', id: 2 }] as Player['hand'];
      });
      expect(did[0]).toBe('Dragonite');
      expect(did).toEqual(expect.arrayContaining(['Potion', 'X Attack']));
    });
    it('buys cheap items before one dear one', () => {
      const { did } = turn(['Dragonite', 'Tyrunt', 'Bagon', 'Deino', 'Dragonair'], p => {
        p.gold = 4; p.itemShop = ['Scope Lens', 'Potion', 'X Attack'].map((item, i) => ({ item, id: 950 + i, frozen: false })) as never;
      });
      expect(did.filter(d => d.startsWith('buy')).slice(0, 2).sort()).toEqual(['buy Potion', 'buy X Attack']);
    });
    it('uses no Rare Candy on a core card', () => {
      const { field, did } = turn(['Dragonite', 'Tyrunt', 'Bagon', 'Deino'], p => { p.board[1].atk = p.board[1].hp = 90; p.hand = [{ kind: 'item', item: 'Rare Candy', id: 1 } as Player['hand'][number]]; });
      expect(did).toContain('Rare Candy');
      expect(field).toEqual(expect.arrayContaining(['Dragonite', 'Tyrunt']));
    });
    it('buys and keeps a second Dragonite', () => {
      const { field } = turn(['Dragonite', 'Tyrunt', 'Bagon', 'Deino', 'Dragonair', 'Machamp', 'Machamp'], p => { p.gold = 3; p.shop = mart('Dragonite'); });
      expect(field.filter(n => n === 'Dragonite')).toHaveLength(2);
    });
  });

  describe('Feraligatr', () => {
    const SEA: PType[] = ['Water', 'Fire', 'Grass', 'Electric', 'Fighting'];
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', SEA); return buildStates(names.map(n => g.newUnit(n.replace('*', ''), { shiny: n.startsWith('*') }))).find(s => s.build.id === 'cardplay'); };
    it('starts on two Feraligatr, or a Shiny one, and not on one', () => {
      expect(at('Feraligatr', 'Wailord', 'Froakie')).toBeUndefined();
      expect(at('Feraligatr', 'Feraligatr')?.done).toBe(true);
      expect(at('*Feraligatr')?.done).toBe(true);
    });
    it('uses its first TM on Wailord, and the copy on the smallest Pokémon', () => {
      const { g, p } = newGame(1, 'Gloria', SEA);
      g.turn = 9; p.badge = 4; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      const units = ['Feraligatr', 'Feraligatr', 'Wailord', 'Machamp', 'Kangaskhan'].map(n => { const u = put(g, p, n); u.atk = u.hp = 30; return u; });
      units[4].atk = units[4].hp = 10;
      p.hand = [{ kind: 'move', from: 'Totodile', m: 1, lvl: 0, id: 990 }];
      aiTurn(g, p);
      expect(units.map(u => u.hp)).toEqual([30, 30, 34, 30, 14]); // +2/+2 from each Feraligatr.
    });
  });

  describe('Rabsca', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', BUG); return buildStates(names.map(n => g.newUnit(n))); };
    const turn = (field: string[], set: (g: Game, p: Player) => void) => {
      const { g, p } = newGame(1, 'Gloria', BUG);
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 15; }
      set(g, p);
      const did: string[] = [], item = g.buyItem;
      g.buyItem = function (this: Game, id, i) { const n = this.players[id].itemShop[i]?.item, r = item.call(this, id, i); if (this === g && r.ok) did.push(n!); return r; };
      aiTurn(g, p);
      return { p, did, field: p.board.map(u => u.card) };
    };
    const FIELD = ['Rabsca', 'Ninjask', 'Sizzlipede', 'Pinsir', 'Ditto'];
    const items = (...names: string[]) => names.map((item, i) => ({ item, id: 950 + i, frozen: false })) as Player['itemShop'];

    it('starts on Rabsca, and runs with what brings more Rellor', () => {
      const own = (...names: string[]) => at(...names).find(s => s.build.id === 'rabsca')!;
      expect(own('Ninjask', 'Ditto', 'Sizzlipede').progress).toBe(0);
      expect(own('Rabsca')).toMatchObject({ done: false, progress: 0.5 });
      for (const n of ['Ditto', 'Ninjask', 'Accelgor']) expect(own('Rabsca', n).done, n).toBe(true);
    });
    it('leaves the field to a finished Vikavolt or Slither Wing build', () => {
      expect(at(...FIELD, 'Rabsca')[0].build.id).toBe('rabsca');
      expect(at(...FIELD, 'Kakuna', 'Vikavolt')[0].build.id).toBe('aftermath');
      expect(at(...FIELD, 'Kakuna', 'Slither Wing')[0].build.id).toBe('slitherwing');
    });
    it('buys cheap items before a dear one: each counts the same', () => {
      const { did } = turn(FIELD, (_, p) => { p.gold = 4; p.itemShop = items('Scope Lens', 'Potion', 'X Attack'); });
      expect(did.slice(0, 2).sort()).toEqual(['Potion', 'X Attack']);
    });
    it('stands behind the other Aftermaths and before Ditto, with Ninjask third', () => {
      expect(turn([...FIELD, 'Rabsca', 'Vespiquen'], () => {}).field).toEqual(['Pinsir', 'Sizzlipede', 'Ninjask', 'Vespiquen', 'Rabsca', 'Rabsca', 'Ditto']);
    });
    it('is worth more the more items were used', () => {
      const score = (used: number) => { const { g, p } = newGame(1, 'Gloria', BUG); p.counters.martUsed = used; put(g, p, 'Pinsir'); return cardScore(g, p, 'Rabsca'); };
      expect(score(10)).toBeGreaterThan(score(0) + 15);
    });
  });

  describe('Slither Wing', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', BUG); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'slitherwing'); };
    const turn = (field: string[], set: (g: Game, p: Player) => void) => {
      const { g, p } = newGame(1, 'Gloria', BUG);
      g.turn = 12; p.badge = 6; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = 30; }
      set(g, p);
      const did: string[] = [], play = g.play, item = g.buyItem;
      g.play = function (this: Game, id, i, args, ...rest) {
        const h = this.players[id].hand[i], on = this.players[id].board.find(u => u.uid === args?.target)?.card, r = play.call(this, id, i, args, ...rest);
        if (this === g && r.ok) did.push(`${h.kind === 'item' ? h.item : h.kind === 'unit' ? h.unit.card : h.kind}${on ? ` on ${on}` : ''}`);
        return r;
      };
      g.buyItem = function (this: Game, id, i) { const n = this.players[id].itemShop[i]?.item, r = item.call(this, id, i); if (this === g && r.ok) did.push(`buy ${n}`); return r; };
      aiTurn(g, p);
      return { p, did, field: p.board.map(u => u.card) };
    };
    const BUGS = ['Slither Wing', 'Pinsir', 'Shelmet', 'Kakuna', 'Volbeat'];
    const mart = (...cards: string[]) => cards.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
    const items = (...names: string[]) => names.map((item, i) => ({ item, id: 950 + i, frozen: false })) as Player['itemShop'];

    it('starts with two other Bugs, and runs with three', () => {
      expect([at('Slither Wing'), at('Slither Wing', 'Pinsir'), at('Pinsir', 'Kakuna', 'Rabsca')]).toEqual([undefined, undefined, undefined]);
      expect(at('Slither Wing', 'Pinsir', 'Kakuna')).toMatchObject({ done: false });
      expect(at('Slither Wing', 'Pinsir', 'Kakuna')!.progress).toBeGreaterThanOrEqual(0.5);
      expect(at('Slither Wing', 'Pinsir', 'Kakuna', 'Shelmet')!.done).toBe(true);
    });
    it('uses items, TMs and Gems on it', () => {
      const { p, did } = turn(BUGS, (_, p) => {
        p.board[1].atk = p.board[1].hp = 90; // The best Pokémon on the field is another one.
        p.hand = [{ kind: 'item', item: 'Potion', id: 1 }, { kind: 'gem', id: 2 }, { kind: 'move', from: 'Froakie', id: 3 }] as unknown as Player['hand'];
      });
      expect(did.sort()).toEqual(['Potion on Slither Wing', 'gem on Slither Wing', 'move on Slither Wing']);
      expect(p.typeBuff.Bug).toEqual([9, 9]);
    });
    it('buys items it can use on Slither Wing, and rerolls past the others', () => {
      const { did } = turn([...BUGS, 'Rabsca'], (_, p) => { p.gold = 6; p.itemShop = items('Exp. Candy XL', 'Potion'); });
      expect(did[0]).toBe('buy Potion');
      expect(did).not.toContain('buy Exp. Candy XL');
    });
    it('rerolls past Pokémon that give nothing for it, cycle cards and small Bugs too, once 6 are out', () => {
      const full = [...BUGS, 'Rabsca', 'Machamp'];
      for (const n of ['Regigigas', 'Kecleon', 'Nincada']) expect(turn(full, (_, p) => { p.gold = 4; p.shop = mart(n); }).did, n).not.toContain(n);
      expect(turn(full, (_, p) => { p.gold = 4; p.shop = mart('Mankey'); }).did).toContain('Mankey');
    });
    it('puts Beedrill in, whatever its stats: every body it brings has the lasting buff', () => {
      const { field } = turn([...BUGS, 'Rabsca', 'Machamp'], (_, p) => { p.gold = 3; p.shop = mart('Beedrill'); });
      expect(field).toContain('Beedrill');
      expect(field).not.toContain('Machamp');
      expect(field).toContain('Slither Wing');
    });
    it('values Slither Wing by the Bugs beside it', () => {
      const score = (...names: string[]) => { const { g, p } = newGame(1, 'Gloria', BUG); p.badge = 6; for (const n of names) put(g, p, n); return cardScore(g, p, 'Slither Wing'); };
      expect(score('Pinsir', 'Shelmet', 'Kakuna', 'Volbeat')).toBeGreaterThan(score('Machamp', 'Machop', 'Gurdurr', 'Primeape') + 25);
    });
    it('cycles what gives cards for it', () => {
      const b = BUILDS.find(x => x.id === 'slitherwing')!;
      for (const n of ['Snorlax', 'Mankey', 'Riolu', 'Totodile']) expect(isFuel(b, n), n).toBe(true);
      for (const n of ['Shellder', 'Bombirdier']) expect(isFuel(b, n), n).toBe(false); // What they give isn't used on a Pokémon.
    });
  });

  describe('Aftermaths: Vikavolt', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', BUG); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'aftermath')!; };
    /** A late turn on this field, with no ₽ unless `set` gives some; every Bug has the lasting buff. */
    const turn = (field: string[], set: (g: Game, p: Player) => void = () => {}, buff = 0) => {
      const { g, p } = newGame(1, 'Gloria', BUG);
      g.turn = 12; p.badge = 6; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n), b = isType(n, 'Bug') ? buff : 0; u.atk += 10 + b; u.hp += 10 + b; }
      if (buff) p.typeBuff = { Bug: [buff, buff] };
      set(g, p);
      aiTurn(g, p);
      return p;
    };
    const names = (p: Player) => p.board.map(u => u.card);
    const mart = (...cards: string[]) => cards.map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
    const FIELD = ['Rabsca', 'Beedrill', 'Charjabug', 'Vikavolt', 'Heracross'];

    it('starts on Vikavolt or two Charjabug, and runs with Vikavolt and three other Bugs', () => {
      expect(at('Charjabug', 'Ninjask').progress).toBeLessThan(0.5);
      expect(at('Charjabug', 'Charjabug').progress).toBeGreaterThanOrEqual(0.5);
      expect(at('Vikavolt', 'Kakuna')).toMatchObject({ done: false });
      expect(at('Vikavolt', 'Kakuna', 'Rabsca', 'Pinsir').done).toBe(true);
    });
    it('has Vikavolt attack first, or right behind Ninjask', () => {
      expect(names(turn(FIELD))[0]).toBe('Vikavolt');
      expect(names(turn([...FIELD, 'Accelgor']))[0]).toBe('Vikavolt');
      expect(names(turn([...FIELD, 'Ninjask'])).slice(0, 2)).toEqual(['Ninjask', 'Vikavolt']);
    });
    it("plays Shelmet for Vikavolt's Sturdy, then for the Bug that summons the most", () => {
      const kw = (first: boolean) => {
        const p = turn(FIELD, (g, p) => { if (first) p.board[3].kw.push('revive'); give(g, p, 'Shelmet'); });
        return p.board.filter(u => u.kw.includes('revive')).map(u => u.card).sort();
      };
      expect(kw(false)).toEqual(['Vikavolt']);
      expect(kw(true)).toEqual(['Beedrill', 'Vikavolt']);
    });
    it('gives no Taunt to Ninjask, nor to a Vikavolt it still has to trigger', () => {
      const p = turn([...FIELD, 'Ninjask'], (_, p) => {
        p.board[3].atk = 90; p.board[5].atk = 80;
        p.hand = [{ kind: 'item', item: 'Poké Doll', id: 1 }] as unknown as Player['hand'];
      });
      expect(p.board.filter(u => u.kw.includes('taunt')).map(u => u.card)).not.toEqual([]);
      for (const n of ['Ninjask', 'Vikavolt']) expect(p.board.find(u => u.card === n)!.kw, n).not.toContain('taunt');
    });
    it('sells no Bug to cycle another type once the lasting buff has grown', () => {
      const field = [...FIELD, 'Kakuna', 'Pinsir'], buy = (_: Game, p: Player) => { p.gold = 3; p.shop = mart('Snorlax'); };
      expect(names(turn(field, buy, 40)).sort()).toEqual([...field].sort());
    });
  });

  it('levels toward the generators once Feathers is started, unless life is low', () => {
    const badge = (hp: number) => flyTurn(['Corvisquire', 'Noibat', 'Pelipper'], (g, p) => { g.turn = 5; p.badge = 3; p.badgeCost = 5; // The curve is at Badge 3 here.
       p.gold = 6; p.hp = hp; p.armor = 0;
      p.shop = ['Kangaskhan', 'Druddigon'].map((card, i) => ({ card, atk: 20, hp: 20, frozen: false, id: 900 + i })); }).p.badge;
    expect([badge(25), badge(9)]).toEqual([4, 3]);
  });

  it('keeps Terapagos or Arceus until the Debuts in the hand are played', () => {
    for (const twice of ['Terapagos', 'Arceus']) for (const debut of ['Bombirdier', 'Altaria']) {
      const { did } = flyTurn(['Noibat', 'Rookidee', 'Corviknight', 'Tornadus', 'Corvisquire', 'Machamp'], (g, p) => { for (const n of [debut, twice]) give(g, p, n); });
      expect(did.indexOf(`play ${twice}`), did.join()).toBeGreaterThanOrEqual(0);
      expect(did.indexOf(`play ${debut}`), did.join()).toBeGreaterThan(did.indexOf(`play ${twice}`));
      expect(did.slice(0, did.indexOf(`play ${debut}`)), did.join()).not.toContain(`sell ${twice}`);
    }
  });

  it('stays with the build it leaned toward unless another is clearly better', () => {
    const { g, p } = newGame(1, 'Gloria', FLY);
    g.turn = 8; p.badge = 4;
    for (const n of ['Corvisquire', 'Pelipper', 'Gabite', 'Gabite']) put(g, p, n);
    const lean = (id: string) => { p.counters.aiPlan = BUILDS.findIndex(b => b.id === id) + 1; return planOf(g, p)!.build.id; };
    const near = states(g, p).filter(s => s.progress >= 0.5 && s.chance >= 0.25);
    expect(near.length).toBeGreaterThanOrEqual(2);
    const [top, next] = near;
    expect(next.outlook * 1.25).toBeGreaterThan(top.outlook);
    expect([lean(top.build.id), lean(next.build.id)]).toEqual([top.build.id, next.build.id]);
    for (const n of ['Garchomp', 'Tyrunt']) put(g, p, n); // Finished: that settles it.
    expect(lean('feathers')).toBe('garchomp');
  });

  it('uses an Explorer Kit from the hand whatever Recoil it has already taken: it is paid for', () => {
    const { p } = flyTurn(['Noibat', 'Corvisquire'], (_, p) => { p.hp = 9; p.armor = 0; p.hand.push({ kind: 'item', item: 'Explorer Kit', id: 1 } as Player['hand'][number]); });
    expect(p.hand).toEqual([]);
  });

  it('values Ninjask (Monstrous Macaw) in every build whose own Aftermaths it repeats', () => {
    const uses = ['blast', 'tide', 'wishiwashi', 'gems-okidogi', 'overflow', 'attack', 'eternal', 'handbuff', 'aftermath', 'slitherwing', 'swarm', 'rabsca', 'salamence', 'durant'];
    expect(BUILDS.filter(b => [...b.core.flat(), ...b.helpers].includes('Ninjask')).map(b => b.id).sort()).toEqual([...uses].sort());
  });

  it('counts an earlier stage toward its line, less than the card itself', () => {
    expect(earlier('Darmanitan')).toEqual(['Darumaka']);
    const { g, p } = newGame(1);
    put(g, p, 'Darumaka');
    const pre = buildStates(p.board).find(s => s.build.id === 'blast')!.progress;
    put(g, p, 'Darmanitan');
    const own = buildStates(p.board).find(s => s.build.id === 'blast')!.progress;
    expect(pre).toBeGreaterThan(0);
    expect(own).toBeGreaterThan(pre);
  });

  it('commits once every core card is owned, and values the missing core card most while leaning', () => {
    const { g, p } = newGame(1);
    put(g, p, 'Alolan Rattata'); put(g, p, 'Alolan Rattata');
    expect(planOf(g, p)?.build.id).toBe('eternal');
    expect(planOf(g, p)?.done).toBe(false);
    const ref = newGame(1);
    expect(cardScore(g, p, 'Hoopa')).toBeGreaterThan(cardScore(ref.g, ref.p, 'Hoopa') + 8);
    put(g, p, 'Hoopa');
    expect(planOf(g, p)?.done).toBe(true);
  });

  it('commits to Flying at any 2 different generators and 1 payoff, and still wants a second payoff', () => {
    const { g, p } = newGame(1);
    const at = () => buildStates(p.board).find(s => s.build.id === 'feathers')!;
    put(g, p, 'Corviknight'); put(g, p, 'Noivern');
    const two = at().progress;
    put(g, p, 'Corviknight'); put(g, p, 'Noivern');
    expect([at().progress, at().done]).toEqual([two, false]); // Second copies fill no slot.
    const pre = cardScore(g, p, 'Tornadus');
    put(g, p, 'Braviary');
    expect([at().done, planOf(g, p)?.build.id]).toEqual([true, 'feathers']);
    expect(cardScore(g, p, 'Tornadus')).toBeGreaterThan(pre - 4); // Its slot is still open.
    const open = cardScore(g, p, 'Tornadus');
    put(g, p, 'Pelipper');
    expect(cardScore(g, p, 'Tornadus')).toBeLessThan(open); // Filled now.
  });

  it('counts a summoner toward Swarm only once Golisopod, or its Wimpod, is there', () => {
    const { g, p } = newGame(1);
    const at = () => buildStates(p.board).find(s => s.build.id === 'swarm')!;
    put(g, p, 'Vespiquen');
    expect(at().progress).toBe(0);
    put(g, p, 'Wimpod');
    expect(at().progress).toBeGreaterThan(0);
    expect(at().progress).toBeLessThan(0.5); // One Wimpod starts nothing.
    put(g, p, 'Wimpod');
    expect(at().progress).toBeGreaterThanOrEqual(0.5);
    put(g, p, 'Golisopod');
    expect(at().done).toBe(false); // One summoner is too few.
    put(g, p, 'Vespiquen');
    expect(at().done).toBe(true); // A second copy counts.
  });

  it('lets Vikavolt lead over a finished swarm', () => {
    const { g, p } = newGame(1, 'Cynthia', BUG);
    for (const n of ['Golisopod', 'Beedrill', 'Vespiquen']) put(g, p, n);
    expect(planOf(g, p)!.build.id).toBe('swarm');
    put(g, p, 'Vikavolt');
    expect(planOf(g, p)!.build.id).toBe('aftermath');
  });

  it('values what a swarm summons beside Golisopod', () => {
    const { g, p } = newGame(1, 'Cynthia', BUG);
    const kakuna = cardScore(g, p, 'Kakuna'), ditto = cardScore(g, p, 'Ditto');
    put(g, p, 'Golisopod'); put(g, p, 'Beedrill');
    expect(cardScore(g, p, 'Kakuna')).toBeGreaterThan(kakuna);
    expect(cardScore(g, p, 'Ditto')).toBeGreaterThan(ditto + 8);
  });

  it('keeps Golisopod right of its summoners, Heracross behind it, and has Ninjask attack third', () => {
    const { g, p } = newGame(1, 'Cynthia', BUG);
    p.gold = 0; p.hand = [];
    for (const n of ['Golisopod', 'Heracross', 'Ninjask', 'Kakuna', 'Snorlax', 'Beedrill']) put(g, p, n);
    aiTurn(g, p);
    const at = (n: string) => p.board.findIndex(u => u.card === n);
    expect(at('Ninjask')).toBe(2);
    expect(at('Golisopod')).toBeGreaterThan(at('Beedrill'));
    expect(at('Golisopod')).toBeGreaterThan(at('Kakuna'));
    expect(at('Heracross')).toBeGreaterThan(at('Golisopod'));
  });

  describe('Venusaur', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', OLD_FIVE); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'surge')!; };
    const turn = (field: string[], shop: string, atk: number, big = 40) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 9; p.badge = 4; p.badgeCost = 99; p.gold = 3; p.hand = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = big; }
      p.shop = [{ card: shop, atk, hp: atk, frozen: false, id: 900 }];
      aiTurn(g, p);
      return p.board.map(u => u.card);
    };
    it('runs with 4 other Grass Pokémon', () => {
      expect(at('Venusaur', 'Petilil', 'Comfey', 'Maractus').done).toBe(false);
      expect(at('Venusaur', 'Petilil', 'Comfey', 'Maractus', 'Kartana').done).toBe(true);
    });
    it('buys the third Ivysaur, or Ogerpon in its place', () => {
      for (const n of ['Ivysaur', 'Ogerpon']) expect(turn(['Ivysaur', 'Ivysaur', 'Machamp', 'Kyogre', 'Ho-Oh', 'Maractus', 'Petilil'], n, 0), n).toContain('Venusaur');
    });
    it('keeps a second Venusaur, however small', () => {
      const field = turn(['Venusaur', 'Petilil', 'Comfey', 'Maractus', 'Kartana', 'Machamp', 'Kyogre'], 'Venusaur', 0);
      expect(field.filter(n => n === 'Venusaur')).toHaveLength(2);
    });
  });
  describe('Growing the Grass Mart', () => {
    const at = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', OLD_FIVE); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'shopbuff')!; };
    const setup = (field: string[], big = 30) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) { const u = put(g, p, n); u.atk = u.hp = big; }
      return { g, p };
    };
    const mart = (...m: [string, number][]) => m.map(([card, n], i) => ({ card, atk: n, hp: n, frozen: false, id: 900 + i }));
    it('starts on a grower, and runs with one that takes the growth', () => {
      expect(at('Indeedee').progress).toBeGreaterThanOrEqual(0.5);
      expect([at('Indeedee').done, at('Indeedee', 'Lilligant').done, at('Indeedee', 'Tropius').done, at('Lilligant', 'Tapu Bulu').done]).toEqual([false, false, true, true]);
    });
    it('keeps a small grower on a Grass field', () => {
      for (const n of ['Indeedee', 'Lilligant']) {
        const { g, p } = setup(['Machamp', 'Tropius', 'Maractus', 'Kartana', 'Comfey', 'Kyogre']);
        const u = put(g, p, n); u.atk = u.hp = 6;
        p.hand = [{ kind: 'unit', unit: g.newUnit('Snorlax') }];
        aiTurn(g, p);
        expect(p.board.some(x => x.card === n), n).toBe(true);
      }
    });
    it('uses Tropius on the biggest Mart Pokémon it can pay for', () => {
      const { g, p } = setup(['Tropius', 'Machamp', 'Kyogre', 'Ho-Oh', 'Volcarona', 'Tyrantrum']);
      p.gold = 4; p.shop = mart(['Bulbasaur', 0], ['Kartana', 20], ['Capsakid', 0]);
      aiTurn(g, p);
      expect(p.board.find(u => u.card === 'Tropius')!.atk).toBeGreaterThanOrEqual(30 + 26);
    });
    it('keeps a big Grass Pokémon it cycled, and sells a weaker one', () => {
      const { g, p } = setup(['Indeedee', 'Tropius', 'Machamp', 'Kyogre', 'Volcarona', 'Tyrantrum']);
      p.gold = 6; p.shop = mart(['Maractus', 80], ['Snorlax', 0]);
      aiTurn(g, p);
      expect(p.board.some(u => u.card === 'Maractus')).toBe(true);
    });
    it('uses Pokéblock on a Grass Pokémon', () => {
      const { g, p } = setup(['Indeedee', 'Tropius', 'Machamp', 'Kyogre']);
      p.board[2].atk = 90; p.hand = [{ kind: 'item', item: 'Pokéblock', id: 1 }] as Player['hand']; p.shop = mart(['Bulbasaur', 0], ['Machop', 0]);
      aiTurn(g, p);
      const s = p.shop.find(x => x?.card === 'Bulbasaur'); expect(s?.atk).toBeGreaterThanOrEqual(3);
    });
  });
  describe('Okidogi and Gems', () => {
    const field = (names: string[], turn = 10) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = turn; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of names) { const u = put(g, p, n); u.atk = u.hp = 20; }
      return { g, p };
    };
    it('runs on Okidogi, one card that boosts its Gems and 3 other Fighting Pokémon', () => {
      const { g } = newGame(1, 'Gloria', OLD_FIVE);
      const at = (...n: string[]) => buildStates(n.map(x => g.newUnit(x))).find(s => s.build.id === 'gems-okidogi');
      const three = ['Machoke', 'Machamp', 'Gurdurr'];
      expect(at('Okidogi', ...three)!.progress).toBeGreaterThanOrEqual(0.5);
      for (const n of ['Toxicroak', 'Kyogre', 'Ditto']) expect(at('Okidogi', n, ...three)!.done, n).toBe(true);
      expect(at('Okidogi', 'Ditto', 'Machoke')!.done).toBe(false);
      expect(at('Toxicroak', ...three)?.progress ?? 0).toBeLessThan(0.5);
    });
    it('puts Okidogi first, behind only Ninjask', () => {
      const { g, p } = field(['Toxicroak', 'Machamp', 'Gurdurr', 'Okidogi', 'Ninjask']);
      aiTurn(g, p);
      expect(p.board.slice(0, 2).map(u => u.card)).toEqual(['Ninjask', 'Okidogi']);
    });
    it('chooses the Gem bonus for a Fighting field; with Lucario, 4 Gems late', () => {
      const mankey = (names: string[], turn = 10) => { const { g, p } = field(names, turn); p.hand = [{ kind: 'unit', unit: g.newUnit('Mankey') }]; aiTurn(g, p); return p.gemBonus; };
      expect(mankey(['Okidogi', 'Machamp', 'Gurdurr', 'Machoke'])).toEqual([1, 1]);
      expect(mankey(['Okidogi', 'Machamp', 'Gurdurr', 'Lucario'])).toEqual([1, 1]);
      expect(mankey(['Okidogi', 'Machamp', 'Gurdurr', 'Lucario'], 14)).toEqual([0, 0]);
    });
    it('keeps the Atk and HP of the Gems level with Gem Day', () => {
      const { g, p } = field(['Okidogi', 'Machamp', 'Gurdurr', 'Machoke']);
      p.gemBonus = [0, 2]; p.hand = [{ kind: 'item', item: 'Gem Day', id: 1 }] as Player['hand'];
      aiTurn(g, p);
      expect(p.gemBonus).toEqual([1, 2]);
    });
    it('values Okidogi more the bigger its Gems are', () => {
      const { g, p } = field(['Machamp', 'Gurdurr', 'Machoke']);
      const before = cardScore(g, p, 'Okidogi'); p.gemBonus = [3, 3];
      expect(cardScore(g, p, 'Okidogi')).toBeGreaterThan(before + 5);
    });
  });
  describe('Annihilape', () => {
    const field = (names: string[], size = 12) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 11; p.badge = 6; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of names) { const u = put(g, p, n); u.atk = u.hp = size; }
      return { g, p };
    };
    const at = (...names: string[]) => { const { g } = newGame(1, 'Gloria', OLD_FIVE); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'gems-annihilape')!; };
    const three = ['Machamp', 'Gurdurr', 'Garchomp'];
    it('runs on Annihilape and 3 Pokémon with Charge of any type, and starts on 2', () => {
      expect(at('Annihilape', ...three).done).toBe(true);
      expect(at('Annihilape', 'Machamp', 'Gurdurr')).toMatchObject({ done: false });
      expect(at('Annihilape', 'Machamp', 'Gurdurr').progress).toBeGreaterThanOrEqual(0.5);
    });
    it('is not played for with one Pokémon with Charge, or before Annihilape is there', () => {
      expect(at('Annihilape', 'Toxicroak', 'Machamp', 'Snorlax', 'Kartana')).toBeUndefined();
      expect(at('Toxicroak', 'Primeape', 'Mankey', ...three)).toBeUndefined();
    });
    it('still looks for a partner: Toxicroak, Kyogre or a second Annihilape', () => {
      const { g } = newGame(1, 'Gloria', OLD_FIVE);
      const build = BUILDS.find(b => b.id === 'gems-annihilape')!, open = (...n: string[]) => openSlots(build, n.map(x => g.newUnit(x)));
      expect(open('Annihilape')).toEqual([['Toxicroak', 'Kyogre', 'Annihilape'], ['Toxicroak', 'Kyogre', 'Annihilape']]);
      expect(open('Annihilape', 'Annihilape', 'Kyogre')).toEqual([]);
    });
    it('is bought only with 2 Pokémon with Charge', () => {
      const buys = (names: string[]) => {
        const { g, p } = field(names, 5);
        p.gold = 3; p.shop = [{ card: 'Annihilape', atk: 0, hp: 0, frozen: false, id: 900 }];
        aiTurn(g, p);
        return [...p.board, ...g.handUnits(p)].some(u => u.card === 'Annihilape');
      };
      expect(buys(['Machamp', 'Gurdurr', 'Machoke', 'Conkeldurr', 'Snorlax'])).toBe(true);
      expect(buys(['Snorlax', 'Kartana', 'Maractus', 'Volcarona', 'Tauros', 'Kyogre', 'Audino'])).toBe(false);
    });
    it('joins a finished Garchomp build that has 3 Pokémon with Charge', () => {
      const { g, p } = field(['Garchomp', 'Gabite', 'Zweilous', 'Dragonair', 'Dratini', 'Bagon', 'Snorlax'], 12);
      p.gold = 3; p.shop = [{ card: 'Annihilape', atk: 0, hp: 0, frozen: false, id: 900 }];
      aiTurn(g, p);
      expect(p.board.some(u => u.card === 'Annihilape')).toBe(true);
    });
    it('stays on a field with Charge, though its body is the smallest', () => {
      const { g, p } = field(['Machamp', 'Gurdurr', 'Machoke', 'Snorlax', 'Kartana', 'Tauros']);
      put(g, p, 'Annihilape'); p.hand = [{ kind: 'unit', unit: g.newUnit('Maractus') }];
      aiTurn(g, p);
      expect(p.board.some(u => u.card === 'Annihilape')).toBe(true);
    });
  });
  describe('Lucario', () => {
    const field = (names: string[], gold = 0) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = gold; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of names) { const u = put(g, p, n); u.atk = u.hp = 15; }
      return { g, p };
    };
    it('runs on Lucario and one card that makes or repeats Gems', () => {
      const { g } = newGame(1, 'Gloria', OLD_FIVE);
      const at = (...n: string[]) => buildStates(n.map(x => g.newUnit(x))).find(s => s.build.id === 'lucario');
      for (const n of ['Oranguru', 'Miltank', 'Feraligatr']) expect(at('Lucario', n, 'Machamp', 'Gurdurr')!.done, n).toBe(true);
      expect(at('Lucario', 'Machamp', 'Gurdurr', 'Riolu')).toMatchObject({ done: false, progress: 0.5 });
      // One Lucario among others, or with only Terapagos, starts nothing.
      expect([at('Lucario'), at('Lucario', 'Terapagos', 'Tyrunt'), at('Lucario', 'Lucario', 'Machamp')]).toEqual([undefined, undefined, undefined]);
    });
    it('buys a Gem card to cycle over a bigger body, and uses its Gems', () => {
      const { g, p } = field(['Lucario', 'Miltank', 'Machamp', 'Kyogre', 'Ho-Oh', 'Volcarona', 'Tyrantrum'], 3);
      p.shop = [{ card: 'Regigigas', atk: 0, hp: 0, frozen: false, id: 900 }, { card: 'Hawlucha', atk: 0, hp: 0, frozen: false, id: 901 }];
      const before = p.board.reduce((n, u) => n + u.atk + u.hp, 0), l = p.board[0];
      aiTurn(g, p);
      expect(p.hand.some(h => h.kind === 'gem')).toBe(false);
      expect(l.atk).toBeGreaterThanOrEqual(15 + 4);
      expect(p.board.reduce((n, u) => n + u.atk + u.hp, 0)).toBeGreaterThan(before - 30);
    });
    it('rerolls past other types while it can still pay for a Fighting Pokémon', () => {
      const off = (names: string[], gold: number) => {
        const { g, p } = field(names, gold);
        const ids = ['Kecleon', 'Kecleon'].map((card, i) => ({ card, atk: 0, hp: 0, frozen: false, id: 900 + i }));
        p.shop = ids;
        const buy = g.buy.bind(g); let bought = 0;
        g.buy = (pid, i, ...rest) => { if (pid === p.id && ids.includes(p.shop[i]!)) bought++; return buy(pid, i, ...rest); };
        aiTurn(g, p);
        return bought;
      };
      const rest = ['Machamp', 'Gurdurr', 'Machoke', 'Croagunk', 'Iron Hands'];
      expect(off(['Lucario', 'Miltank', ...rest], 4)).toBe(0);
      expect(off(['Lucario', 'Miltank', ...rest], 3)).toBe(1); // The last ₽3 can't be a reroll and a buy.
    });
    it('keeps the better Lucario, and judges a second one by its stats', () => {
      const { g, p } = field(['Lucario', 'Miltank', 'Machamp', 'Kyogre', 'Ho-Oh', 'Volcarona']);
      const two = put(g, p, 'Lucario'); p.board[0].atk = p.board[0].hp = 12;
      p.board[0].atk = 16; p.hand = [{ kind: 'unit', unit: g.newUnit('Hawlucha') }];
      aiTurn(g, p);
      expect(p.board.includes(two)).toBe(false);
      expect(p.board.some(u => u.card === 'Lucario')).toBe(true);
    });
    it('uses Expert Belt on Lucario', () => {
      const { g, p } = field(['Lucario', 'Machamp', 'Gurdurr', 'Kyogre']);
      p.board[3].atk = 90; p.hand = [{ kind: 'item', item: 'Expert Belt', id: 1 }] as Player['hand'];
      aiTurn(g, p);
      expect(p.board.find(u => u.card === 'Lucario')!.atk).toBeGreaterThanOrEqual(18);
    });
  });
  describe('Overflow', () => {
    const field = (names: string[]) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 12; p.badge = 6; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of names) { const u = put(g, p, n); u.atk = u.hp = 15; }
      return { g, p };
    };
    it('starts with Spectrier, runs with Ninjask and a summoner, and still looks for Ditto', () => {
      const { g } = newGame(1, 'Gloria', OLD_FIVE);
      const at = (...n: string[]) => buildStates(n.map(x => g.newUnit(x))).find(s => s.build.id === 'overflow');
      expect(at('Spectrier', 'Ditto', 'Ninjask', 'Houndoom')).toMatchObject({ done: true });
      const three = at('Spectrier', 'Ninjask', 'Houndoom')!;
      expect(three.done).toBe(true);
      expect(openSlots(three.build, ['Spectrier', 'Ninjask', 'Houndoom'].map(x => g.newUnit(x)))).toEqual([['Ditto']]);
      expect(at('Spectrier', 'Ditto', 'Houndoom')!.done).toBe(false);
      expect(at('Ditto', 'Ninjask', 'Houndoom')?.progress ?? 0).toBe(0);
    });
    it('puts the summoner right of the left-most Ninjask, before any other Aftermath', () => {
      const { g, p } = field(['Hoopa', 'Machamp', 'Houndour', 'Spectrier', 'Houndoom', 'Ditto', 'Ninjask']);
      aiTurn(g, p);
      expect(p.board.slice(0, 2).map(u => u.card)).toEqual(['Ninjask', 'Houndoom']);
    });
    it('gives the summoner no Taunt before it has Sturdy', () => {
      const poke = (kw: Unit['kw'], item: string) => {
        const { g, p } = field(['Ninjask', 'Houndoom', 'Spectrier', 'Ditto', 'Kartana']);
        const h = p.board[1]; h.atk = h.hp = 60; h.kw.push(...kw);
        p.hand = [{ kind: 'item', item, id: 1 }] as Player['hand'];
        aiTurn(g, p);
        return h.kw.includes('taunt');
      };
      for (const item of ['Poké Doll', 'Poké Toy']) expect(poke([], item), item).toBe(false);
      expect(poke(['revive'], 'Poké Doll')).toBe(true);
    });
    it('gives it Sturdy with Karen', () => {
      const { g, p } = field(['Machamp', 'Ninjask', 'Houndoom', 'Spectrier', 'Ditto']);
      p.skill = 'Karen'; aiTurn(g, p);
      expect(p.board.find(u => u.card === 'Houndoom')!.kw.concat(p.board.find(u => u.card === 'Houndoom')!.temp.kw)).toContain('revive');
    });
  });
  describe('Dark Atk', () => {
    const field = (names: string[], hand: string[], darkAtk = 24) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 11; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.shop = []; p.itemShop = []; p.darkBuff = [darkAtk, 0];
      for (const n of names) put(g, p, n);
      p.hand = hand.map(n => ({ kind: 'unit' as const, unit: g.newUnit(n) }));
      return { g, p };
    };
    it('values a Dark Pokémon by the bodies it brings, more as their Atk grows', () => {
      const at = (dark: number, name: string) => { const { g, p } = field(['Absol', 'Honchkrow', 'Honedge'], [], dark); return cardScore(g, p, name); };
      expect(at(24, 'Houndoom') - at(24, 'Rotom')).toBeGreaterThan(at(0, 'Houndoom') - at(0, 'Rotom') + 5);
    });
    it('plays Spiritomb on a Sturdy Pokémon from a full field', () => {
      const { g, p } = field(['Absol', 'Honchkrow', 'Honedge', 'Houndoom', 'Haunter', 'Doublade', 'Kartana'], ['Spiritomb']);
      const honedge = p.board[2];
      aiTurn(g, p);
      expect(p.darkBuff[0]).toBe(27);
      expect(p.board).toContain(honedge); // It came back.
    });
    it('plays Spinda on an Absol without Sturdy, but not Spiritomb, nor on one that has grown', () => {
      const run = (name: string, grown = 0) => {
        const { g, p } = field(['Absol', 'Honchkrow', 'Houndoom', 'Haunter', 'Doublade', 'Rotom', 'Kartana'], [name]);
        p.board[0].hp += grown; aiTurn(g, p);
        return { atk: p.darkBuff[0], absol: [...p.board, ...g.handUnits(p)].some(u => u.card === 'Absol') };
      };
      expect(run('Spinda')).toEqual({ atk: 33, absol: true });
      expect(run('Spinda', 90)).toEqual({ atk: 24, absol: true });
      expect(run('Spiritomb')).toEqual({ atk: 24, absol: true });
    });
  });
  describe('Eternal', () => {
    const R = 'Alolan Rattata';
    const field = (names: string[], grown: [number, number] = [40, 20]) => {
      const { g, p } = newGame(1, 'Gloria', OLD_FIVE);
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = []; p.cardBuff = { [R]: grown };
      for (const n of names) put(g, p, n);
      return { g, p };
    };
    it('starts with two Rattata, and is finished with Hoopa', () => {
      const { g } = field([]);
      const at = (...n: string[]) => buildStates(n.map(x => g.newUnit(x))).find(s => s.build.id === 'eternal');
      expect(at(R)).toBeUndefined();
      expect(at(R, R)).toMatchObject({ done: false, progress: 0.5 });
      expect(at(R, 'Hoopa')!.done).toBe(true);
    });
    it('values Hoopa by the Rattata it summons', () => {
      const at = (grown: [number, number]) => { const { g, p } = field([R, 'Honedge'], grown); return cardScore(g, p, 'Hoopa'); };
      expect(at([40, 20]) - at([0, 0])).toBeCloseTo(18);
    });
    it("puts Karen's Sturdy on the biggest Rattata", () => {
      const { g, p } = field(['Machamp', R, R, 'Hoopa']);
      const big = p.board[2]; big.atk += 9; p.skill = 'Karen';
      aiTurn(g, p);
      expect([...big.kw, ...big.temp.kw]).toContain('revive');
    });
  });
  describe('Debuts', () => {
    const field = (names: string[]) => {
      const { g, p } = newGame(1, 'Gloria', ['Electric', 'Bug', 'Water', 'Fire', 'Grass']);
      g.turn = 10; p.badge = 5; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of names) put(g, p, n);
      return { g, p };
    };
    it('starts on Raichu, and is finished with Electivire or Audino', () => {
      const { g } = field([]);
      const at = (...n: string[]) => buildStates(n.map(x => g.newUnit(x))).find(s => s.build.id === 'debuts');
      expect(at('Audino')?.progress ?? 0).toBe(0);
      expect(at('Raichu')).toMatchObject({ done: false, progress: 0.5 });
      expect(at('Raichu', 'Audino')!.done).toBe(true);
      expect(at('Raichu', 'Electivire')!.done).toBe(true);
    });
    it('wants Castform only beside Electivire', () => {
      const at = (repeater: string) => { const { g, p } = field(['Raichu', repeater, 'Machamp']); return cardScore(g, p, 'Castform'); };
      expect(at('Electivire') - at('Audino')).toBeGreaterThan(15);
    });
    it('values Raichu by the Pokémon and keywords on the field', () => {
      const at = (kw: ('shield' | 'poisonous')[]) => { const { g, p } = field(['Machamp', 'Machamp', 'Machamp']); p.board[0].kw.push(...kw); return cardScore(g, p, 'Raichu'); };
      expect(at(['shield', 'poisonous']) - at([])).toBeCloseTo(3); // 2 Pokémon × 5 × 2 keywords × 0.15.
    });
    it('keeps a Pokémon with a keyword the field lacks over a Mareep, and wants Taunt once', () => {
      const { g, p } = field(['Raichu', 'Audino', 'Machamp', 'Mareep']);
      const [, , machamp, mareep] = p.board;
      expect(unitScore(p, machamp, g)).toBeGreaterThan(unitScore(p, mareep, g));
      const alone = unitScore(p, machamp, g);
      p.board[0].kw.push('doubleAttack'); // No longer the only Double Hit.
      expect(alone - unitScore(p, machamp, g)).toBeCloseTo(5);
      const taunt = () => cardScore(g, p, 'Morpeko');
      const first = taunt();
      put(g, p, 'Cloyster');
      expect(first - taunt()).toBeGreaterThanOrEqual(4);
    });
    it('buys the card that finishes the build, however unlikely it was to turn up', () => {
      const { g, p } = field(['Raichu', 'Machamp', 'Machamp', 'Cloyster', 'Cloyster', 'Snorlax', 'Snorlax']);
      for (const u of p.board) { u.atk += 40; u.hp += 40; }
      p.gold = 3; p.shop = [g.shopSlot(p, 'Audino')]; g.pool.Audino = 1; g.pool.Electivire = 0;
      expect(states(g, p).find(s => s.build.id === 'debuts')!.chance).toBeLessThan(0.25);
      aiTurn(g, p);
      expect(p.board.map(u => u.card)).toEqual(expect.arrayContaining(['Raichu', 'Audino']));
    });
    it('plays Raichu after the rest of the hand', () => {
      const { g, p } = field(['Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp']);
      p.hand = [{ kind: 'unit', unit: g.newUnit('Raichu') }, { kind: 'unit', unit: g.newUnit('Gurdurr') }];
      const atk = g.newUnit('Gurdurr').atk;
      aiTurn(g, p);
      expect(p.board.find(u => u.card === 'Gurdurr')!.atk).toBeGreaterThan(atk);
    });
  });
  describe('Bucks', () => {
    const LOBBY: PType[] = ['Grass', 'Dragon', 'Bug', 'Fire', 'Water'];
    const D = 'Deerling (Summer Form)';
    const setup = (field: string[], turn = 5, lobby = LOBBY) => {
      const { g, p } = newGame(1, 'Gloria', lobby);
      g.turn = turn; p.badge = 2; p.badgeCost = 99; p.gold = 0; p.hand = []; p.shop = []; p.itemShop = [];
      for (const n of field) put(g, p, n);
      return { g, p };
    };
    const plan = (...a: Parameters<typeof setup>) => { const { g, p } = setup(...a); return planOf(g, p)?.build.id; };
    it('starts early, on cheap Stalwart Pokémon, in a Grass lobby', () => {
      expect(plan(['Minior', 'Dratini', D])).toBe('bucks');
      expect(plan(['Minior', 'Dratini', 'Type: Null'])).toBe('bucks');
      expect(plan(['Minior', 'Dratini'])).not.toBe('bucks');
      expect(plan(['Minior', D, D, D])).not.toBe('bucks');
      expect(plan(['Minior', 'Dratini', D], 8)).not.toBe('bucks');
      expect(plan(['Minior', 'Dratini', 'Type: Null'], 5, DRAGON.map(t => (t === 'Grass' ? 'Bug' : t)))).not.toBe('bucks');
    });
    it('gives way to another finished build', () => {
      const { g, p } = setup(['Minior', 'Dratini', 'Salamence', 'Terapagos', 'Tyrunt', 'Druddigon'], 12);
      p.counters.aiPlan = BUILDS.findIndex(b => b.id === 'bucks') + 1;
      expect(planOf(g, p)?.build.id).toBe('salamence');
    });
    it('keeps its grown Pokémon over a fresh Stalwart one, once the field is up', () => {
      const { g, p } = setup(['Minior', 'Dratini', 'Machamp', 'Kyogre', 'Volcarona', 'Ho-Oh', 'Tyrantrum'], 12);
      p.counters.aiPlan = BUILDS.findIndex(b => b.id === 'bucks') + 1;
      for (const u of p.board) u.atk = u.hp = 40;
      p.gold = 3; p.hand = [{ kind: 'unit', unit: g.newUnit('Bagon') }];
      aiTurn(g, p);
      for (const n of ['Machamp', 'Kyogre', 'Volcarona', 'Ho-Oh', 'Tyrantrum']) expect(p.board.some(u => u.card === n), n).toBe(true);
    });
    it('is kept later once it was started', () => {
      const { g, p } = setup(['Minior', 'Dratini'], 9);
      p.counters.aiPlan = BUILDS.findIndex(b => b.id === 'bucks') + 1;
      expect(planOf(g, p)?.build.id).toBe('bucks');
    });
    it('sells Deerling with 3 others on the field, before it is full', () => {
      const { g, p } = setup(['Minior', 'Dratini', 'Type: Null']);
      p.gold = 2; p.hand = [{ kind: 'unit', unit: g.newUnit(D) }];
      aiTurn(g, p);
      expect(p.counters.ballers).toBe(1);
      expect(p.board.some(u => u.card === D)).toBe(false);
    });
    it('sells Deerling and Sawsbuck in any build once that gives more than their bodies', () => {
      const { g, p } = setup(['Machamp', 'Machamp', 'Kyogre', 'Machamp', 'Machamp', 'Machamp'], 10);
      p.counters.ballers = 3; p.hand = [D, 'Sawsbuck'].map(n => ({ kind: 'unit' as const, unit: g.newUnit(n) }));
      aiTurn(g, p);
      expect(p.counters.ballers).toBe(5);
    });
  });
});

describe('AI build play', () => {
  it('values filling a slot for Overflow while the field has room', () => {
    const { g, p } = newGame(1, 'Cynthia', ['Dark', 'Bug', 'Grass', 'Fighting', 'Fire']);
    put(g, p, 'Spectrier'); put(g, p, 'Ditto'); put(g, p, 'Houndoom');
    const open = cardScore(g, p, 'Bulbasaur');
    for (let i = 0; i < 4; i++) put(g, p, 'Machop');
    expect(cardScore(g, p, 'Bulbasaur')).toBe(open - 4);
  });
});

describe('AI with Oricorio', () => {
  const setup = (...field: string[]) => {
    const { g, p } = newGame(1);
    for (const n of field) put(g, p, n);
    p.hand = []; p.shop = []; p.itemShop = []; p.gold = 0;
    return { g, p };
  };
  const O = 'Oricorio (Baile Style)';

  it('uses its items, TMs and Gems on it, not on a bigger Pokémon', () => {
    const { g, p } = setup('Regigigas', O);
    p.hand = [{ kind: 'item', item: 'Potion', id: 1 }, { kind: 'move', from: 'Totodile', m: 1, id: 2 }, { kind: 'gem', id: 3 }];
    aiTurn(g, p);
    expect(p.hand).toEqual([]);
    expect(p.martBuff).toEqual([3, 6]);
  });
  it('keeps Rare Candy and Baton Pass off it', () => {
    for (const item of ['Rare Candy', 'Baton Pass']) {
      const { g, p } = setup('Machop', O, 'Sunkern');
      p.hand = [{ kind: 'item', item, id: 1 }];
      aiTurn(g, p);
      expect(p.hand.some(h => h.kind === 'item'), item).toBe(false);
      expect(p.board.some(u => u.card === O), item).toBe(true);
    }
  });
  it('buys an item to use on it that it would leave otherwise, and values it more with Oranguru', () => {
    const buys = (...field: string[]) => {
      const { g, p } = setup(...field);
      p.itemShop = [{ item: 'Poké Toy', frozen: false, id: 1 }, { item: 'Pearl', frozen: false, id: 2 }];
      p.gold = 1;
      aiTurn(g, p);
      return p.martBuff;
    };
    expect(buys(O)).toEqual([1, 2]);
    expect(buys(O, 'Oranguru')).toEqual([2, 4]);
    const plain = setup('Machop'), ora = setup('Oranguru'), dance = setup(O), toy = setup('Machop');
    toy.p.hand = [{ kind: 'item', item: 'Potion', id: 1 }];
    expect(cardScore(ora.g, ora.p, O)).toBeGreaterThan(cardScore(plain.g, plain.p, O));
    expect(cardScore(toy.g, toy.p, O)).toBeGreaterThan(cardScore(plain.g, plain.p, O));
    expect(cardScore(dance.g, dance.p, 'Oranguru')).toBeGreaterThan(cardScore(plain.g, plain.p, 'Oranguru')); // A bonus.
  });
  it('commits to Mart buff with Ho-Oh and Oricorio, without Oranguru', () => {
    const { g, p } = setup(O);
    const plain = setup('Machop');
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['martbuff', false]);
    const extra = (n: string) => cardScore(g, p, n) - cardScore(plain.g, plain.p, n);
    expect(extra('Ho-Oh')).toBeGreaterThan(extra('Oranguru')); // The missing core piece comes first.
    put(g, p, 'Ho-Oh'); put(g, p, 'Pyroar'); // Ho-Oh feeds another Fire Pokémon.
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['martbuff', true]);
  });
});

describe('AI field arrangement', () => {
  it('puts Charge first, then Spread, plain, Aftermath, field-strengtheners, and Taunt last', () => {
    const { g, p } = newGame(1);
    p.human = false;
    p.gold = 0;
    put(g, p, 'Gastly'); // Taunt
    put(g, p, 'Ditto'); // Aftermath again: strengthens the field
    put(g, p, 'Houndour'); // Aftermath
    put(g, p, 'Machop'); // Charge
    aiTurn(g, p);
    const order = p.board.map(u => u.card);
    expect(order.indexOf('Machop')).toBe(0);
    expect(order.indexOf('Houndour')).toBeLessThan(order.indexOf('Ditto'));
    expect(order.at(-1)).toBe('Gastly');
  });
});

describe('AI field arrangement with Ninjask', () => {
  it("puts the build's own Aftermath left-most, where Ninjask triggers it", () => {
    const order = (...first: string[]) => {
      const { g, p } = newGame(1, 'Gloria');
      p.gold = 0; p.shop = []; p.itemShop = []; p.hand = [];
      for (const n of [...first, 'Mienshao', 'Honedge', 'Absol', 'Honchkrow']) put(g, p, n);
      aiTurn(g, p);
      const f = p.board.map(u => u.card);
      return f.indexOf('Absol') < f.indexOf('Mienshao');
    };
    expect(order('Ninjask')).toBe(true);
    expect(order('Machop')).toBe(false); // Without it, the field keeps its order.
  });
});

describe('AI spending', () => {
  it("doesn't buy a Pokémon onto a full field that can't beat its weakest", () => {
    const { g, p } = newGame(1);
    p.human = false;
    for (const n of ['Regigigas', 'Kyogre', 'Suicune', 'Spectrier', 'Yveltal', 'Ho-Oh', 'Reshiram']) put(g, p, n);
    p.gold = RULES.buyCost; // One buy: a reroll leaves too little for a Pokémon to cycle.
    p.itemShop = []; // Only Pokémon to buy.
    setShop(p, 'Charmander', 'Machop');
    aiTurn(g, p);
    expect(p.hand.filter(h => h.kind === 'unit').length).toBe(0);
  });
});

describe('AI cycle slot (docs/ai-plan.md, Pass 3)', () => {
  const six = ['Regigigas', 'Kyogre', 'Suicune', 'Spectrier', 'Yveltal', 'Ho-Oh'];
  const setup = (hand: string[]) => {
    const { g, p } = newGame(1);
    p.human = false;
    for (const n of six) put(g, p, n);
    p.gold = 0;
    p.shop = []; p.itemShop = [];
    for (const n of hand) p.hand.push({ kind: 'unit', unit: g.newUnit(n) });
    return { g, p };
  };
  const field = (p: Player) => p.board.map(u => u.card);

  it('plays cycle cards through slot 7 and sells each when the next needs the slot', () => {
    const { g, p } = setup(['Snorlax', 'Litleo']);
    const gold = p.gold;
    aiTurn(g, p);
    expect(p.board.length).toBe(7);
    for (const n of six) expect(field(p)).toContain(n);
    expect(p.hand.some(h => h.kind === 'unit')).toBe(false);
    expect(p.gold).toBeGreaterThanOrEqual(gold + 1); // the first one was sold for ₽1
  });

  it('fills the slot right before combat, and keeps the 6', () => {
    const { g, p } = setup(['Zangoose']);
    aiTurn(g, p);
    expect(p.board.length).toBe(7);
    expect(field(p)).toContain('Zangoose');
    for (const n of six) expect(field(p)).toContain(n);
  });

  it("doesn't cycle a copy toward a triple, or a Shiny", () => {
    const { g, p } = setup(['Snorlax', 'Snorlax']);
    p.hand.push({ kind: 'unit', unit: g.newUnit('Litleo', { shiny: true }) });
    aiTurn(g, p);
    // One goes into the slot before combat; none is sold, and the others stay in the hand.
    expect(p.board.length).toBe(7);
    expect(g.handUnits(p).length).toBe(2);
    expect(p.log.some(l => l.includes('Sold'))).toBe(false);
  });
  it('opens the slot for a cycle card however big the Pokémon in it is, but never sells a piece of the build', () => {
    const { g, p } = newGame(1, 'Gloria');
    p.gold = 0; p.shop = []; p.itemShop = []; p.hand = [];
    put(g, p, 'Venusaur');
    for (let i = 0; i < 6; i++) { const u = put(g, p, 'Regigigas'); u.shiny = true; u.atk = u.hp = 60 + i; }
    p.hand.push({ kind: 'unit', unit: g.newUnit('Capsakid') });
    aiTurn(g, p);
    expect(field(p)).toContain('Venusaur');
    expect(field(p)).toContain('Capsakid');
    expect(p.board.filter(u => u.card === 'Regigigas').map(u => u.atk).sort()).toEqual([61, 62, 63, 64, 65]); // The weakest went.
  });
  /** Venusaur's build with small helpers, and big Pokémon outside it. */
  const built = (helpers: string[], big: number) => {
    const { g, p } = newGame(1, 'Gloria');
    p.badge = 6; p.gold = 0; p.shop = []; p.itemShop = []; p.hand = [];
    put(g, p, 'Venusaur');
    for (const n of helpers) put(g, p, n);
    for (let i = 0; i < big; i++) { const u = put(g, p, 'Regigigas'); u.shiny = true; u.atk = u.hp = 60 + i; }
    return { g, p };
  };
  it('gives up a Pokémon outside the build before a core card or a helper, however small they are', () => {
    const { g, p } = built(['Ferrothorn', 'Ogerpon', 'Maractus', 'Ivysaur'], 2);
    p.hand.push({ kind: 'unit', unit: g.newUnit('Capsakid') });
    aiTurn(g, p);
    for (const n of ['Venusaur', 'Ferrothorn', 'Ogerpon', 'Ivysaur']) expect(field(p), n).toContain(n);
  });
  it("doesn't put a big Pokémon from outside the build over a helper", () => {
    const { g, p } = built(['Ferrothorn', 'Ogerpon', 'Ivysaur', 'Bulbasaur', 'Terapagos', 'Machop'], 0);
    for (let i = 0; i < 2; i++) { const u = g.newUnit('Yveltal', { shiny: true }); u.atk = u.hp = 60; p.hand.push({ kind: 'unit', unit: u }); }
    aiTurn(g, p);
    for (const n of ['Venusaur', 'Ferrothorn', 'Ogerpon', 'Ivysaur', 'Bulbasaur', 'Terapagos']) expect(field(p), n).toContain(n);
    expect(field(p).filter(n => n === 'Yveltal').length).toBe(1); // Slot 7, in Machop's place.
  });
  it('buys fuel for a running build that its stats alone would never sell, and not without the engine', () => {
    const plays = (first: string) => {
      const { g, p } = newGame(1, 'Gloria');
      p.badge = 6; p.gold = 6; p.itemShop = []; p.hand = [];
      put(g, p, first);
      for (const n of ['Petilil', 'Zarude', 'Ferrothorn', 'Maractus', 'Kartana', 'Regigigas']) put(g, p, n); // Venusaur's build runs with 4 other Grass Pokémon.
      for (let i = 1; i < 7; i++) { const u = p.board[i]; u.shiny = true; u.atk = u.hp = 60 + i; }
      p.shop = ['Capsakid', 'Bulbasaur'].map((n, i) => ({ card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i }));
      aiTurn(g, p);
      return p.log.filter(l => /Played (Capsakid|Bulbasaur)/.test(l)).length;
    };
    expect(plays('Venusaur')).toBe(2);
    expect(plays('Kyogre')).toBe(0);
  });
  it('uses the items a Debut gives right before combat', () => {
    const { g, p } = setup(['Snorlax']);
    aiTurn(g, p);
    expect(field(p)).toContain('Snorlax');
    expect(p.hand.some(h => h.kind === 'item' && h.item === 'Poké Doll')).toBe(false);
  });
});

describe('AI levelling by trial turns', () => {
  it("plays its trial turns in forks without touching the other players", () => {
    const { g, p } = newGame(1);
    p.human = false;
    for (const q of g.players) if (q !== p) { put(g, q, 'Machop'); put(g, q, 'Gastly'); }
    put(g, p, 'Bulbasaur');
    p.gold = 10;
    p.badgeCost = 5;
    const others = () => JSON.stringify(g.players.filter(q => q !== p).map(q => [q.board, q.hand, q.gold, q.shop, q.hp]));
    const before = others();
    aiTurn(g, p);
    expect(others()).toBe(before);
  });
});

describe('Game.fork', () => {
  it('lets the AI buy, sell and play in a copy without touching the game', () => {
    const { g, p } = newGame(1);
    p.gold = 10;
    put(g, p, 'Bulbasaur');
    const before = JSON.stringify([p.board, p.hand, p.gold, p.shop, g.pool, g.rng.state, p.log]);
    const f = g.fork(p.id)!;
    expect(f.g.buy(f.p.id, 0).ok).toBe(true);
    expect(f.g.play(f.p.id, f.p.hand.length - 1).ok).toBe(true);
    expect(f.g.sell(f.p.id, f.p.board[0].uid).ok).toBe(true);
    expect(f.p.board.length).toBe(1);
    expect(JSON.stringify([p.board, p.hand, p.gold, p.shop, g.pool, g.rng.state, p.log])).toBe(before);
  });
});

describe('AI counters and fights', () => {
  it('draws the next fights as every turn opens, and values Silvally against walls', () => {
    const { g, p } = newGame(1);
    expect(g.nextPairs?.length).toBe(4);
    const foe = nextFoe(g, p)!;
    const before = cardScore(g, p, 'Silvally');
    for (let i = 0; i < 3; i++) foe.push(g.newUnit('Gastly')); // Taunt and Sturdy
    expect(cardScore(g, p, 'Silvally')).toBeGreaterThan(before + 5);
  });

  it('Briar bets on a random fight, and on the side she can see winning', () => {
    const { g } = newGame(2, 'Briar');
    const me = g.players[0];
    me.human = false;
    const fights = g.wagerFights(me);
    expect(fights.length).toBeGreaterThan(0);
    // In every fight she could get, the first player has a big field and the other none.
    for (const [a] of fights) for (let i = 0; i < 3; i++) a.board.push(g.newUnit('Regigigas'));
    me.gold = 1; // Only enough to bet, with nothing to buy for it.
    me.itemShop = [];
    aiTurn(g, me);
    expect(fights.some(([a, b]) => a.id === me.wager?.a && b.id === me.wager?.b)).toBe(true);
    expect(me.wager?.pick).toBe(me.wager?.a);
  });
});

describe('AI: finishing builds (docs/ai-plan.md, Pass 4)', () => {
  it('leans only toward builds this lobby has', () => {
    const at = (rotation: typeof OLD_FIVE) => {
      const { g, p } = newGame(1, 'Cynthia', rotation);
      put(g, p, 'Spectrier'); put(g, p, 'Ditto');
      return states(g, p).filter(s => s.build.id === 'overflow').map(s => s.build.id);
    };
    expect(at(['Dark', 'Bug', 'Grass', 'Fighting', 'Fire'])).toEqual(['overflow']);
    expect(at(OLD_FIVE)).toEqual([]); // Ninjask is Bug.
    expect(at(['Fire', 'Grass', 'Fighting', 'Flying', 'Electric'])).toEqual([]);
  });

  it('drops a build whose missing piece has no copies left, unless a triple still gives it', () => {
    const { g, p } = newGame(1);
    put(g, p, 'Absol');
    const leans = () => { g.turn++; return states(g, p).some(s => s.build.id === 'attack'); };
    expect(leans()).toBe(true);
    for (const q of g.players) q.shop = [];
    g.pool['Honchkrow'] = 0;
    expect(leans()).toBe(true); // Three Murkrow.
    g.pool['Murkrow'] = 2;
    expect(leans()).toBe(false);
  });

  it('values the first core piece of a build', () => {
    const { g, p } = newGame(1, 'Cynthia', DRAGON);
    const none = newGame(1, 'Cynthia', OLD_FIVE);
    expect(cardScore(g, p, 'Salamence')).toBeGreaterThanOrEqual(cardScore(none.g, none.p, 'Salamence') + 4);
  });

  /** A full field of big Pokémon with half of Attack scaling, and Honchkrow in the Mart. */
  const grown = () => {
    const { g, p } = newGame(1, 'Gloria');
    p.badge = 6; p.hand = []; p.itemShop = []; p.gold = 3;
    put(g, p, 'Absol');
    for (let i = 0; i < 6; i++) { const u = put(g, p, 'Regigigas'); u.shiny = true; u.atk = u.hp = 60 + i; }
    p.shop = [{ card: 'Honchkrow', atk: 0, hp: 0, frozen: false, id: 1 }];
    return { g, p };
  };
  it('buys the missing piece and plays it over a much bigger Pokémon, and keeps the pieces it has', () => {
    const { g, p } = grown();
    aiTurn(g, p);
    const field = p.board.map(u => u.card);
    expect(field).toContain('Honchkrow');
    expect(field).toContain('Absol');
    expect(field.length).toBe(7);
    expect(Math.min(...p.board.filter(u => u.card === 'Regigigas').map(u => u.atk))).toBeGreaterThan(60); // The weakest left.
  });
  it('puts the fight first when it is about to die', () => {
    const { g, p } = grown();
    p.hp = 4; p.armor = 0;
    aiTurn(g, p);
    expect(p.board.filter(u => u.card === 'Regigigas').length).toBe(6);
  });
  it('freezes a missing piece it cannot pay for, rather than rerolling it away', () => {
    const { g, p } = grown();
    p.gold = 2;
    aiTurn(g, p);
    expect(p.shop.some(s => s?.card === 'Honchkrow')).toBe(true);
    expect(g.isFrozen(p)).toBe(true);
  });

  it('spends its ₽ on rerolls for a single missing Badge 5 piece once it has the badge, and not before', () => {
    const once = (badge: number, seed: number) => {
      const { g, p } = newGame(seed, 'Gloria');
      g.turn = 9; p.badge = badge; p.badgeCost = 99; p.gold = 12; p.hand = []; p.itemShop = []; p.shop = [];
      put(g, p, 'Absol');
      for (let i = 0; i < 6; i++) { const u = put(g, p, 'Regigigas'); u.shiny = true; u.atk = u.hp = 60 + i; }
      const before = p.stats.rerolls;
      aiTurn(g, p);
      return { n: p.stats.rerolls - before, items: p.log.filter(l => l.includes('Bought')).length };
    };
    // The average over 40 seeds: one turn's rerolls depend on what the Mart happens to show.
    const rerolls = (badge: number) => {
      const all = Array.from({ length: 40 }, (_, i) => once(badge, i + 1));
      return { n: all.reduce((a, r) => a + r.n, 0) / 40, items: all.reduce((a, r) => a + r.items, 0) / 40 };
    };
    const early = rerolls(4), there = rerolls(5);
    expect(there.n).toBeGreaterThan(early.n + 1);
    expect(there.n).toBeGreaterThanOrEqual(5); // 5.6 over 200 seeds.
    expect(there.items).toBeLessThan(early.items);
  });

  it('prefers the build it can finish, not the one with the most slots filled', () => {
    const { g, p } = newGame(1);
    g.turn = 9; p.badge = 5;
    for (const q of g.players) if (q !== p) q.board = [];
    put(g, p, 'Absol'); put(g, p, 'Okidogi');
    const at = (id: string) => states(g, p).findIndex(s => s.build.id === id);
    g.pool['Honchkrow'] = 1; g.pool['Murkrow'] = 0; g.turn++;
    expect(at('gems-okidogi')).toBeLessThan(at('attack'));
    g.pool['Honchkrow'] = 9; g.pool['Toxicroak'] = 1; for (const n of ['Croagunk', 'Kyogre', 'Ditto']) g.pool[n] = 0; g.turn++;
    expect(at('attack')).toBeLessThan(at('gems-okidogi'));
  });
  it('thinks less of a build other players are already on, and of one that comes late', () => {
    const outlook = (rivals: number, turn: number) => {
      const { g, p } = newGame(1);
      g.turn = turn; p.badge = 5;
      put(g, p, 'Absol');
      g.players.forEach((q, i) => { if (q !== p) { q.board = []; if (i <= rivals) put(g, q, 'Absol'); } });
      return states(g, p).find(s => s.build.id === 'attack')!;
    };
    expect(outlook(3, 9).outlook).toBeLessThan(outlook(0, 9).outlook);
    expect(outlook(0, 13).chance).toBeLessThan(outlook(0, 9).chance);
  });

  it('gives up on Swarm when Golisopod has not come early', () => {
    const swarm = (turn: number) => {
      const { g, p } = newGame(1, 'Cynthia', BUG);
      g.turn = turn; p.badge = 5;
      put(g, p, 'Wimpod'); put(g, p, 'Vespiquen');
      return states(g, p).find(s => s.build.id === 'swarm')!;
    };
    expect(swarm(8).chance).toBeGreaterThan(0);
    expect(swarm(9).chance).toBe(0);
  });
});

describe('AI discards (docs/ai-plan.md, Psychic)', () => {
  const field = (...names: string[]) => {
    const { g, p } = newGame(1, 'Gloria', PSYCHIC);
    g.turn = 10; p.badge = 6; p.gold = 0; p.hand = [];
    const units = names.map(n => put(g, p, n));
    return { g, p, units };
  };
  it('discards every Solosis it can, one on Gothita and three on Alakazam', () => {
    const { g, p } = field('Alakazam', 'Gothita', 'Beheeyem', 'Gardevoir', 'Kadabra', 'Duosion');
    for (let i = 0; i < 4; i++) give(g, p, 'Solosis');
    aiTurn(g, p);
    expect(p.counters.solosis).toBe(4);
  });
  it('keeps a Solosis it can no longer discard for next turn', () => {
    const { g, p, units } = field('Gothita', 'Beheeyem', 'Kadabra', 'Snorlax', 'Tauros');
    p.turn[`activated${units[0].uid}`] = 1;
    give(g, p, 'Solosis');
    aiTurn(g, p);
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind))).toEqual(['Solosis']);
  });
  it("gives Gothita's Sturdy to a Duosion", () => {
    const { g, p, units } = field('Beheeyem', 'Alakazam', 'Gothita', 'Duosion');
    give(g, p, 'Solosis');
    aiTurn(g, p);
    expect(unitKeywords(units[3])).toContain('revive');
  });
  it('starts the Solosis build on Beheeyem and Gothita', () => {
    const { g, p } = field('Beheeyem', 'Gothita');
    expect(planOf(g, p)).toMatchObject({ build: { id: 'solosis' }, done: true });
  });
  it('starts the Emissary build on Kadabra and any Pokémon that discards, not on Kadabra alone', () => {
    for (const other of ['Kirlia', 'Gothita', 'Elgyem', 'Gothorita', 'Alakazam']) {
      const { g, p } = field('Kadabra', other);
      expect(planOf(g, p)).toMatchObject({ build: { id: 'emissary' }, done: true });
    }
    const { g, p } = field('Kadabra', 'Snorlax');
    expect(states(g, p).find(s => s.build.id === 'emissary')!.progress).toBeLessThan(0.5);
  });
  it('buys a Pokémon only to discard it once Cosmog has grown enough', () => {
    const discards = (lvl: number) => {
      const { g, p, units } = field('Cosmog', 'Elgyem', 'Reuniclus', 'Mewtwo', 'Cosmoem', 'Malamar', 'Sigilyph');
      for (const u of units) { u.atk = 30; u.hp = 30; }
      units[0].prog.lvl = lvl;
      p.gold = 3;
      setShop(p, 'Totodile');
      p.itemShop = [];
      g.reroll = () => ({ ok: false, error: 'No reroll in this test' });
      aiTurn(g, p);
      return p.counters.discards ?? 0;
    };
    expect(discards(0)).toBe(0);
    expect(discards(30)).toBe(1);
  });
  it('rerolls for its pieces from Badge 4 before it buys an ordinary Pokémon, even with one of each', () => {
    const first = (badge: number, ...names: string[]) => {
      const { g, p, units } = field(...names);
      p.badge = badge; p.gold = 4;
      for (const u of units) p.turn[`activated${u.uid}`] = 1; // Nothing left to discard for this turn.
      units.at(-1)!.atk = units.at(-1)!.hp = 1; // Conkeldurr is better than this one.
      setShop(p, 'Conkeldurr');
      p.itemShop = p.itemShop.map(() => null);
      const did: string[] = [], { buy, reroll } = g;
      g.buy = (pid, i) => { did.push(p.shop[i]!.card); return buy.call(g, pid, i); };
      g.reroll = pid => { did.push('reroll'); return reroll.call(g, pid); };
      aiTurn(g, p);
      return did[0];
    };
    const lacking = ['Kadabra', 'Kirlia', 'Gothita', 'Elgyem', 'Veluza', 'Snorlax', 'Tauros'];
    expect(first(3, ...lacking)).toBe('Conkeldurr');
    expect(first(4, ...lacking)).toBe('reroll');
    expect(first(6, 'Cosmog', 'Kadabra', 'Alakazam', 'Gothita', 'Gardevoir', 'Gardevoir', 'Tauros')).toBe('reroll');
  });
});

describe('AI: Unown (docs/ai-plan.md, `unown`)', () => {
  const field = (names: string[], discards = 0, trainer = 'Gloria') => {
    const { g, p } = newGame(1, trainer, PSYCHIC);
    g.turn = 10; p.badge = 6; p.gold = 0; p.hand = []; p.counters.discards = discards;
    // The other fields say how much an Unown is worth.
    for (const q of g.players) if (q !== p) { q.board = []; for (let i = 0; i < 5; i++) { const u = put(g, q, 'Machoke'); u.atk = u.hp = 30; } }
    const units = names.map(n => put(g, p, n));
    return { g, p, units };
  };
  const unown = (...names: string[]) => { const { g } = newGame(1, 'Cynthia', PSYCHIC); return buildStates(names.map(n => g.newUnit(n))).find(s => s.build.id === 'unown')!; };

  it('starts on two Malamar, or Malamar with Reuniclus, and runs with them', () => {
    for (const no of [['Malamar'], ['Reuniclus'], ['Malamar', 'Alakazam'], ['Malamar', 'Inkay']]) expect(unown(...no).progress, no.join()).toBeLessThan(0.5);
    for (const yes of [['Malamar', 'Malamar'], ['Malamar', 'Reuniclus']]) expect(unown(...yes).done, yes.join()).toBe(true);
  });
  it('counts a Shiny Malamar as two', () => {
    const { g } = newGame(1, 'Cynthia', PSYCHIC);
    expect(buildStates([g.newUnit('Malamar', { shiny: true })]).find(s => s.build.id === 'unown')!.done).toBe(true);
  });
  it("values Malamar's Atk above the same Atk on another Pokémon, up to what knocks things out", () => {
    const { g, p, units: [malamar, kadabra] } = field(['Malamar', 'Kadabra']);
    const gain = (u: Unit, n: number) => { const was = unitScore(p, u, g); u.atk += n; const now = unitScore(p, u, g); return now - was; };
    expect(gain(malamar, 10)).toBeGreaterThan(gain(kadabra, 10));
    malamar.atk = 200;
    expect(gain(malamar, 10)).toBeCloseTo(10);
  });
  it('wants a Psychic Pokémon more the more Atk Reuniclus gives it', () => {
    const score = (discards: number, name: string) => { const { g, p } = field(['Reuniclus', 'Malamar'], discards); return cardScore(g, p, name); };
    expect(score(4, 'Kadabra')).toBeGreaterThan(score(0, 'Kadabra'));
    expect(score(4, 'Machoke')).toBe(score(0, 'Machoke'));
  });
  it("gives Gothita's Sturdy to a Malamar, the Shiny one first", () => {
    const { g, p, units } = field(['Kadabra', 'Malamar', 'Gothita', 'Reuniclus', 'Snorlax']);
    const shiny = put(g, p, 'Malamar', { shiny: true });
    give(g, p, 'Solosis');
    aiTurn(g, p);
    expect(unitKeywords(shiny)).toContain('revive');
    expect(unitKeywords(units[1])).not.toContain('revive');
  });
  it('puts the two Pokémon that gain the most from it on the ends for Hilda, and keeps the field whole', () => {
    // With the two 40/40 on the ends, each knocks one out before the fight starts, and nothing is lost.
    const ends = (trainer: string) => {
      const { g, p, units } = field(['Machoke', 'Machoke', 'Machoke', 'Machoke'], 0, trainer);
      for (const u of units) u.atk = u.hp = 1;
      for (const u of [units[1], units[2]]) u.atk = u.hp = 40;
      for (const q of g.players) if (q !== p) { q.board.length = 2; for (const u of q.board) u.atk = u.hp = 40; }
      aiTurn(g, p);
      expect([...p.board].sort((a, b) => a.uid - b.uid)).toEqual([...units].sort((a, b) => a.uid - b.uid));
      return [p.board[0].atk, p.board[3].atk];
    };
    expect(ends('Hilda')).toEqual([40, 40]);
    expect(ends('Gloria')).toEqual([1, 1]);
  });
});

describe('AI opening', () => {
  const turn2 = (trainer: string, ...field: string[]) => {
    const { g, p } = newGame(1, trainer);
    g.turn = 2; p.gold = 4; p.badgeCost = 4; p.hand = [];
    for (const n of field) put(g, p, n);
    aiTurn(g, p);
    return p;
  };
  it('goes to Badge 2 on turn 2, before any skill or buy', () => {
    for (const t of ['Gloria', 'Serena', 'Lusamine']) expect(turn2(t, 'Machop').badge, t).toBe(2);
  });
  it('fields a Pokémon first when it has none, and leaves Cynthia her Amulet Coin', () => {
    expect(turn2('Gloria').badge).toBe(1);
    expect(turn2('Cynthia', 'Machop').badge).toBe(1);
  });
});
