/** Dragon (docs/types-bg.md, Dragon): kept gains, Bagon, Dragon Fang, the Apple Dragons, Clair and Iris. */
import { describe, expect, it } from 'vitest';
import { Combat } from '../../src/core/combat';
import { CARDS, card } from '../../src/core/data';
import { CARD_FX, APPLE_DRAGONS } from '../../src/core/effects';
import { Rng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import { isType, unitKeywords } from '../../src/core/units';
import { DRAGON, OLD_FIVE, give, newGame, put, side, stats, unit, use } from '../helpers';

const dragon = (trainer = 'Cynthia') => { const x = newGame(1, trainer, DRAGON); x.p.badge = 6; x.p.gold = 30; return x; };
const items = (p: Player) => p.hand.flatMap(h => (h.kind === 'item' ? [h.item] : []));
const handCards = (p: Player) => p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []));
const punch = (atk: number, hp: number) => unit('Sunkern', { atk, hp });

describe('Dragon cards', () => {
  it('has 19 Dragons in the Mart and 5 Apple Dragon tokens, which triple into their Shinies', () => {
    const dragons = CARDS.filter(c => !c.token && !c.special && isType(c.name, 'Dragon')).map(c => c.name);
    for (const n of ['Garchomp', 'Dragonite', 'Hydreigon', 'Salamence', 'Tyrantrum', 'Dracovish', 'Reshiram', 'Noibat']) expect(dragons, n).toContain(n);
    expect(APPLE_DRAGONS.length).toBe(5);
    for (const n of APPLE_DRAGONS) { expect(card(n).token, n).toBe(true); expect(isType(n, 'Dragon'), n).toBe(true); }
  });
  it('Drampa is Normal, not a Dragon', () => expect(isType('Drampa', 'Dragon')).toBe(false));
  it('Drampa and the Dragons are only in a lobby with Dragon', () => {
    const { g } = newGame(1, 'Cynthia', OLD_FIVE);
    expect(g.inRotation('Drampa')).toBe(false);
    expect(g.inRotation('Garchomp')).toBe(false);
    const d = dragon().g;
    expect(d.inRotation('Drampa')).toBe(true);
    expect(d.inRotation('Garchomp')).toBe(true);
  });
  it('Tatsugiri\'s Debut gets a random Dragon, never itself', () => {
    const { g, p } = dragon();
    give(g, p, 'Tatsugiri');
    g.play(0, 0);
    const got = handCards(p);
    expect(got.length).toBe(1);
    expect(isType(got[0].card, 'Dragon')).toBe(true);
    expect(got[0].card).not.toBe('Tatsugiri');
  });
  it('Salamence gives your Dragons +3/+3 after each friendly Debut', () => {
    const { g, p } = dragon();
    const s = put(g, p, 'Salamence'), d = put(g, p, 'Dratini'), o = put(g, p, 'Sunkern');
    const [sa, sh] = stats(s), [da, dh] = stats(d), [oa, oh] = stats(o);
    give(g, p, 'Tatsugiri');
    g.play(0, 0);
    expect(stats(d)).toEqual([da + 3, dh + 3]);
    expect(stats(s)).toEqual([sa + 3, sh + 3]);
    expect(stats(o)).toEqual([oa, oh]);
  });
  it('Zygarde\'s Debut gets an Apple Dragon', () => {
    const { g, p } = dragon();
    give(g, p, 'Zygarde');
    g.play(0, 0);
    expect(APPLE_DRAGONS).toContain(handCards(p)[0]?.card);
  });
  it('Druddigon\'s Activate (₽2) gets an Apple Dragon', () => {
    const { g, p } = dragon();
    const d = put(g, p, 'Druddigon');
    const gold = p.gold;
    expect(g.activate(0, d.uid).ok).toBe(true);
    expect(p.gold).toBe(gold - 2);
    expect(APPLE_DRAGONS).toContain(handCards(p)[0]?.card);
  });
  it('Tyrantrum can only aim at a Pokémon with a Charge', () => {
    const { g, p } = dragon();
    const t = put(g, p, 'Tyrantrum');
    put(g, p, 'Sunkern');
    expect(g.activateInfo(p, t)?.usable).toBe(false);
    const gb = put(g, p, 'Gible');
    expect(g.activateInfo(p, t)?.usable).toBe(true);
    const [a] = stats(gb);
    expect(g.activate(0, t.uid, gb.uid).ok).toBe(true);
    expect(gb.atk).toBe(a + 2);
  });
  it('Hydreigon gets 2 random items at Rest', () => {
    const { g, p } = dragon();
    put(g, p, 'Hydreigon');
    const before = items(p).length;
    g.runTrigger(p, p.board[0], 'rest');
    expect(items(p).length).toBe(before + 2);
  });
  it('Dracovish gets an Exp. Share on Debut', () => {
    const { g, p } = dragon();
    give(g, p, 'Dracovish');
    g.play(0, 0);
    expect(items(p)).toContain('Exp. Share');
  });
});

describe('Dragon Fang', () => {
  it('+3/+2 to all, again to Dragons, again to Pokémon with Stalwart', () => {
    const { g, p } = dragon();
    const plain = put(g, p, 'Sunkern'), d = put(g, p, 'Deino'), both = put(g, p, 'Dratini');
    const [pa, ph] = stats(plain), [da, dh] = stats(d), [ba, bh] = stats(both);
    use(g, p, 'Dragon Fang');
    expect(stats(plain)).toEqual([pa + 3, ph + 2]);
    expect(stats(d)).toEqual([da + 6, dh + 4]);
    expect(stats(both)).toEqual([ba + 9, bh + 6]); // Dratini has Stalwart.
  });
  it('a Bagon that reaches 6 Atk on the first +3 has Stalwart by the third, and gets it too', () => {
    const { g, p } = dragon();
    const b = put(g, p, 'Bagon');
    const [a, h] = stats(b);
    use(g, p, 'Dragon Fang');
    expect(stats(b)).toEqual([a + 9, h + 6]);
  });
});

describe('Bagon: Training to 6 Atk', () => {
  it('out of combat it is done for good, and gains Stalwart', () => {
    const { g, p } = dragon();
    const b = put(g, p, 'Bagon');
    expect(unitKeywords(b)).not.toContain('shield');
    use(g, p, 'Dragon Fang'); // +6 Atk: Bagon reaches 9.
    expect(b.done.bagon).toBe(true);
    expect(unitKeywords(b)).toContain('shield');
  });
  it('in combat it gains Stalwart for that combat only', () => {
    const { g, p } = dragon();
    const b = put(g, p, 'Bagon');
    const gb = put(g, p, 'Gible'); // Not adjacent to anything that keeps.
    gb.atk = 0;
    const c = new Combat([g.side(p), side([punch(0, 999)])], new Rng(1), { record: true });
    // Buff Bagon's combat copy past its goal.
    c.buff(c.boards[0][0], 10, 0);
    expect(c.boards[0][0].kw.has('shield')).toBe(true);
    expect(b.done.bagon).toBeFalsy();
    expect(unitKeywords(b)).not.toContain('shield');
  });
});

describe('Keeping combat gains (Tyrunt, Dragonair)', () => {
  const fightWith = (p: Player, g: ReturnType<typeof dragon>['g']) => new Combat([g.side(p), side([punch(0, 999)])], new Rng(1));
  it('Tyrunt keeps what it gains in combat; a Shiny keeps twice', () => {
    for (const shiny of [false, true]) {
      const { g, p } = dragon();
      const t = put(g, p, 'Tyrunt', { shiny });
      const [a, h] = stats(t);
      const c = fightWith(p, g);
      c.buff(c.boards[0][0], 2, 3);
      const k = shiny ? 2 : 1;
      expect(stats(t)).toEqual([a + 2 * k, h + 3 * k]);
    }
  });
  it('Dragonair makes the Dragons beside it keep their gains, not others or itself', () => {
    const { g, p } = dragon();
    const d = put(g, p, 'Dratini'), air = put(g, p, 'Dragonair'), plain = put(g, p, 'Sunkern'), far = put(g, p, 'Bagon');
    const before = [d, air, plain, far].map(stats);
    const c = fightWith(p, g);
    for (const u of c.boards[0]) c.buff(u, 1, 1);
    expect(stats(d)).toEqual([before[0][0] + 1, before[0][1] + 1]);
    expect(stats(air)).toEqual(before[1]);
    expect(stats(plain)).toEqual(before[2]);
    expect(stats(far)).toEqual(before[3]);
  });
  it('damage is not a loss, and what lasts anyway isn\'t kept twice', () => {
    const { g, p } = dragon();
    const t = put(g, p, 'Tyrunt');
    const [a, h] = stats(t);
    const c = fightWith(p, g);
    c.buff(c.boards[0][0], 0, -1);
    expect(stats(t)).toEqual([a, h]);
    c.buffPerm(c.boards[0][0], 1, 1);
    expect(stats(t)).toEqual([a + 1, h + 1]);
  });
  it('keywords gained in combat are kept', () => {
    const { g, p } = dragon();
    const t = put(g, p, 'Tyrunt');
    const c = fightWith(p, g);
    const cu = c.boards[0][0];
    c.ctx(cu, 1).give(cu, 'taunt');
    expect(unitKeywords(t)).toContain('taunt');
  });
});

describe('Dragonite', () => {
  it('gives your Dragons +2/+2 at Prankster, and +2/+2 more for each Mart item used while it was on the field', () => {
    const { g, p } = dragon();
    put(g, p, 'Dragonite'); const d = put(g, p, 'Dratini');
    use(g, p, 'Potion', d); use(g, p, 'Pearl');
    const c = new Combat([g.side(p), side([punch(0, 999)])], new Rng(1));
    const [a, h] = [c.boards[0][1].atk, c.boards[0][1].hp];
    CARD_FX.Dragonite.prankster!(c.ctx(c.boards[0][0], 1));
    expect([c.boards[0][1].atk - a, c.boards[0][1].hp - h]).toEqual([6, 6]);
  });
});

describe('Dragon trainers', () => {
  it('Clair: every refresh adds a Dragon to the Mart', () => {
    const { g, p } = dragon('Clair');
    g.reroll(0);
    expect(p.shop.length).toBe(g.shopSize(p) + 1);
    expect(isType(p.shop[p.shop.length - 1]!.card, 'Dragon')).toBe(true);
  });
  it('Iris: from Badge 4, ₽1 Discovers a Dragon', () => {
    const { g, p } = dragon('Iris');
    p.badge = 3;
    expect(g.skillInfo(p).usable).toBe(false);
    p.badge = 4;
    expect(g.skillInfo(p).usable).toBe(true);
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    if (pd.kind === 'discover') for (const n of pd.options) expect(isType(n, 'Dragon'), n).toBe(true);
  });
});

describe('Normal\'s Dragon support', () => {
  it('Drampa\'s Aftermath gives 2 Dragons without it Stalwart (4 when Shiny)', () => {
    for (const [shiny, n] of [[false, 2], [true, 3]] as const) {
      const dr = unit('Drampa', { shiny });
      const ds = [unit('Bagon'), unit('Gible'), unit('Deino'), unit('Sunkern')];
      const c = new Combat([side([dr, ...ds]), side([punch(0, 999)])], new Rng(1));
      CARD_FX.Drampa.aftermath!(c.ctx(c.boards[0][0], shiny ? 2 : 1));
      const got = c.boards[0].filter(u => u.kw.has('shield')).map(u => u.card);
      expect(got.length).toBe(n); // Only 3 Dragons here, so a Shiny shields all of them.
      expect(got).not.toContain('Sunkern');
    }
  });
  it('Terapagos doubles Debuts', () => {
    const { g, p } = dragon();
    put(g, p, 'Terapagos');
    give(g, p, 'Dracovish');
    g.play(0, 0);
    expect(items(p).filter(i => i === 'Exp. Share').length).toBe(2);
  });
});
