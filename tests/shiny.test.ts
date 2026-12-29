/** A Shiny does what its Battlegrounds original's golden card does (prototype.md §3, rule 5): the 31 cards where that isn't "double the numbers". */
import { describe, expect, it } from 'vitest';
import { Combat, type CombatSide } from '../src/core/combat';
import { card } from './../src/core/data';
import { CARD_FX } from '../src/core/effects';
import { Rng } from '../src/core/rng';
import type { Unit } from '../src/core/types';
import { newGame, playNamed, put, setShop, side, stats, unit, use } from './helpers';

const blank = (atk: number, hp: number) => unit('Sunkern', { atk, hp });
const fight = (a: Unit[], b: Unit[], ea: Partial<CombatSide> = {}, seed = 1) => new Combat([side(a, ea), side(b)], new Rng(seed), { record: true });
/** The fields as they stood right before the first attack. */
const beforeFirstAttack = (c: Combat) => c.frames.find(f => f.ev.t === 'attack')!.boards;
/** The fields right before the next attack after `who`'s first attack. */
const afterAttackBy = (c: Combat, who: Unit) => {
  const i = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.from === who.uid);
  return c.frames.find((f, k) => k > i && f.ev.t === 'attack')!.boards;
};
const of = (boards: { uid: number; atk: number; hp: number }[][], u: Unit) => boards.flat().find(x => x.uid === u.uid)!;

describe('the whole effect twice: Recoil too', () => {
  it('Shiny Charizard: Recoil 1 and +1/+1 to Fire, twice, so Vulpix undoes it twice', () => {
    const { g, p } = newGame();
    const z = put(g, p, 'Charizard', { shiny: true }), v = put(g, p, 'Vulpix');
    use(g, p, 'Pearl');
    expect(p.stats.recoilTaken).toBe(2);
    expect(stats(z)).toEqual([10 + 2, 10 + 2]);
    expect(stats(v)).toEqual([4 + 2, 2 + 2 + 2 * 2]); // +2 HP for each Recoil undone.
  });
  it('Shiny Charmander: Recoil 1 and +2/+2, twice', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander', { shiny: true }), [a, h] = stats(c);
    p.hand = [{ kind: 'unit', unit: g.newUnit('Litleo') }];
    playNamed(g, p, 'Litleo');
    expect(p.stats.recoilTaken).toBe(2);
    expect(stats(c)).toEqual([a + 4, h + 4]);
  });
  it('Shiny Blacephalon: two waves of 2 damage', () => {
    const other = blank(0, 50), foe = blank(5, 50);
    const b = unit('Blacephalon', { atk: 0, hp: 1, shiny: true, kw: ['taunt'] });
    const c = fight([b, other], [foe]);
    c.run();
    const hits = c.frames.filter(f => f.ev.t === 'damage' && f.ev.uid === other.uid && (f.ev as { amount: number }).amount === 2);
    expect(hits.length).toBe(2);
  });
  it('Shiny Grubbin: 1 damage and +4 Atk to its neighbours, twice', () => {
    const c = fight([blank(1, 5), unit('Grubbin', { shiny: true }), blank(2, 5)], [blank(1, 500)]);
    c.run();
    const [l, , r] = beforeFirstAttack(c)[0];
    expect([[l.atk, l.hp], [r.atk, r.hp]]).toEqual([[9, 3], [10, 3]]);
  });
});

describe('Incinerate (golden Consume): one Mart Pokémon, for double its stats', () => {
  it('Shiny Ho-Oh: one Fire friend eats one Mart Pokémon for double', () => {
    const { g, p } = newGame();
    put(g, p, 'Ho-Oh', { shiny: true });
    const f = put(g, p, 'Charmander'), [a, h] = stats(f);
    setShop(p, 'Sunkern', 'Sunkern');
    use(g, p, 'Pearl');
    const s = card('Sunkern');
    expect(p.shop.filter(Boolean).length).toBe(1);
    expect(stats(f)).toEqual([a + 2 * s.atk, h + 2 * s.hp]);
  });
});

describe('improvements and limits stay as they are', () => {
  it('a Shiny Deerling gives +2 Atk and improves the future ones once', () => {
    const { g, p } = newGame();
    const d = put(g, p, 'Deerling (Summer Form)', { shiny: true }), m = put(g, p, 'Machop');
    const atk = m.atk;
    g.sell(0, d.uid);
    expect(m.atk).toBe(atk + 2);
    expect(p.counters.ballers).toBe(1);
  });
  it("a Shiny's Echoed Voice gives double and improves the future ones once", () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Totodile');
    p.hand = [{ kind: 'move', from: 'Frogadier', m: 2, id: 1 }];
    g.play(0, 0, { target: t.uid });
    expect(t.temp.atk).toBe(4);
    expect(p.counters.deepBlues).toBe(1);
  });
  it('Shiny Greninja: two Shiny Echoed Voices an attack, on 3 attacks a combat', () => {
    const counters: Record<string, number> = {};
    fight([unit('Totodile', { atk: 0, hp: 900 }), unit('Greninja', { atk: 0, hp: 900, shiny: true })], [blank(0, 900)], { counters }).run();
    expect(counters.deepBlues).toBe(6);
  });
});

describe('tokens: twice as many plain ones, or one Shiny one', () => {
  const knocked = (name: string) => {
    const { g, p } = newGame(1, 'Agatha');
    const u = put(g, p, name, { shiny: true });
    g.knockOut(p, u);
    return p.board.map(x => [x.card, x.shiny, x.atk, x.hp]);
  };
  it('Shiny Houndoom: six plain Zubat (the field holds 7)', () => {
    expect(knocked('Houndoom').length).toBe(6);
    expect(knocked('Houndoom').every(x => x[1] === false)).toBe(true);
  });
  it('Shiny Houndstone: two plain Greavard', () => {
    expect(knocked('Houndstone').map(x => x.slice(0, 2))).toEqual([['Greavard', false], ['Greavard', false]]);
  });
  it('Shiny Vespiquen: four plain 0/1 Combee', () => {
    expect(knocked('Vespiquen').map(x => x.slice(0, 2))).toEqual(Array(4).fill(['Combee', false]));
  });
  it('Shiny Mienshao: two Shiny Mienfoo, with 2 Gems each', () => {
    const plain = (() => { const { g, p } = newGame(1, 'Agatha'); g.knockOut(p, put(g, p, 'Mienshao')); return p.board[0]; })();
    const [base] = [unit('Mienfoo')];
    const gem = plain.atk - base.atk;
    const shiny = knocked('Mienshao');
    const sBase = unit('Mienfoo', { shiny: true });
    expect(shiny.map(x => [x[1], (x[2] as number) - sBase.atk])).toEqual([[true, 2 * gem], [true, 2 * gem]]);
  });
  it('Shiny Aegislash: one Shiny Alolan Rattata', () => {
    const ae = unit('Aegislash', { atk: 0, hp: 900, shiny: true });
    const c = fight([ae, ...Array.from({ length: 5 }, () => blank(0, 1))], [blank(50, 900), blank(0, 900), blank(0, 900), blank(0, 900), blank(0, 900), blank(0, 900), blank(0, 900)]);
    c.run();
    const triggers = c.frames.filter(f => f.text.includes('Aegislash: Retaliate')).length;
    const summons = c.frames.filter(f => f.ev.t === 'summon' && (f.ev as { by: number }).by === ae.uid);
    expect(triggers).toBeGreaterThan(0);
    expect(summons.length).toBe(triggers); // One Rattata a Retaliate, not two.
    const r = summons[0].boards.flat().find(u => u.uid === (summons[0].ev as { uid: number }).uid)!;
    expect(r.shiny).toBe(true);
  });
});

describe('targets: two of them, or one picked once', () => {
  it('Shiny Kartana hits both neighbours of the target', () => {
    const l = blank(0, 100), t = blank(0, 1, ), r = blank(0, 100);
    t.kw = ['taunt'];
    const c = fight([unit('Kartana', { atk: 10, hp: 100, shiny: true })], [l, t, r]);
    c.run();
    const hit = (u: Unit) => c.frames.some(f => f.ev.t === 'damage' && f.ev.uid === u.uid && (f.ev as { amount: number }).amount === 9);
    expect([hit(l), hit(r)]).toEqual([true, true]);
  });
  it('Shiny Shelgon gives two other Dragons +2/+2 and Stalwart', () => {
    const a = unit('Bagon'), b = unit('Dratini'), start = [[a.atk, a.hp], [b.atk, b.hp]];
    const c = fight([unit('Shelgon', { shiny: true }), a, b], Array.from({ length: 4 }, () => blank(0, 500)));
    c.run();
    const boards = beforeFirstAttack(c);
    expect([of(boards, a), of(boards, b)].map(u => [u.atk, u.hp])).toEqual(start.map(([x, y]) => [x + 2, y + 2]));
  });
  it('Shiny Marshadow gets 2 plain copies of one enemy', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const got: string[] = [];
      const owner = { hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, itemBonus() {}, martBuff() {}, cardBuff() {}, addItem() {}, addCard: (n: string) => { got.push(n); }, addMove() {}, randomItem() {}, randomPokemon: () => undefined, lobby: () => [] };
      const c = new Combat([side([unit('Marshadow', { atk: 1, hp: 100, shiny: true })], { owner } as Partial<CombatSide>), side([unit('Golduck', { atk: 0, hp: 900 }), unit('Psyduck', { atk: 0, hp: 900 })])], new Rng(seed), { record: true });
      c.run();
      expect(got.length).toBeGreaterThanOrEqual(2);
      expect(got[1]).toBe(got[0]);
    }
  });
  it('Shiny Lucario puts both Gems on one other Pokémon', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { g, p } = newGame(seed);
      const l = put(g, p, 'Lucario', { shiny: true }), a = put(g, p, 'Machop'), b = put(g, p, 'Riolu');
      const before = [a.atk, b.atk];
      p.hand = [{ kind: 'gem', id: 1 }];
      g.play(0, 0, { target: l.uid });
      const gains = [a.atk - before[0], b.atk - before[1]].sort();
      expect(gains[0]).toBe(0);
      expect(gains[1]).toBeGreaterThan(0);
    }
  });
});

describe('"+N, twice" is two buffs, so Wingull reacts twice', () => {
  it('Shiny Noibat', () => {
    const { g, p } = newGame();
    put(g, p, 'Noibat', { shiny: true });
    const w = put(g, p, 'Wingull'), [a, h] = stats(w);
    use(g, p, 'Pearl');
    expect(stats(w)).toEqual([a + 2, h + 2]);
  });
  it('Shiny Noivern', () => {
    const { g, p } = newGame();
    put(g, p, 'Noivern', { shiny: true });
    const w = put(g, p, 'Wingull'), [a, h] = stats(w);
    use(g, p, 'Pearl');
    expect(stats(w)).toEqual([a + 6, h + 4 + 2]);
  });
  it('Shiny Yveltal gives 4 others its Atk, twice', () => {
    const y = unit('Yveltal', { atk: 3, hp: 900, shiny: true });
    const others = Array.from({ length: 4 }, () => blank(0, 900));
    const c = fight([y, ...others], [blank(0, 900)]);
    c.run();
    expect(others.map(o => of(afterAttackBy(c, y), o).atk)).toEqual([6, 6, 6, 6]);
  });
});

describe('going Shiny keeps what the card has improved', () => {
  const improving = Object.keys(CARD_FX).filter(n => CARD_FX[n].improves);
  /** Triples a card whose copies improved 1, 4 and 2 times, and picks the Shiny or the next stage. */
  const triple = (name: string, shiny: boolean) => {
    const { g, p } = newGame();
    const key = CARD_FX[name].improves!;
    for (const n of [1, 4, 2]) put(g, p, name).prog[key] = n;
    g.checkEvolutions(p);
    const ask = p.pending[0];
    if (ask?.kind === 'form') { p.pending.shift(); ask.resolve(ask.shinies.indexOf(shiny)); }
    return { u: g.handUnits(p)[0], key };
  };
  it('covers every card that counts its own improvements', () => {
    expect(improving.sort()).toEqual(['Claydol', 'Cosmog', 'Diancie', 'Dragonite', 'Golisopod', 'Kecleon', 'Quaquaval', 'Tinkatuff']);
  });
  it.each(improving)('%s: a triple keeps the highest count, Shiny Charm its own', name => {
    const { u, key } = triple(name, true);
    expect([u.card, u.shiny, u.prog[key]]).toEqual([name, true, 4]);
    const { g, p } = newGame();
    const c = put(g, p, name);
    c.prog[key] = 3;
    g.makeShiny(p, c);
    expect([c.shiny, c.prog[key]]).toEqual([true, 3]);
  });
  it('a next stage starts fresh', () => {
    const { u } = triple('Tinkatuff', false);
    expect([u.card, u.prog]).toEqual(['Tinkaton', {}]);
  });
});
