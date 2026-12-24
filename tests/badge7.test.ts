/** Badge 7 (docs/types-bg.md, Badge 7; docs/badge7-plan.md): Mythicals that are never in the Mart, one per type and two for Normal. */
import { describe, expect, it } from 'vitest';
import { Combat, type CombatSide } from '../src/core/combat';
import { CARDS, SHOP_CARDS, card } from '../src/core/data';
import { Rng } from '../src/core/rng';
import type { Unit } from '../src/core/types';
import { leadTypes } from '../src/core/units';
import { BUG, DRAGON, give, newGame, playNamed, put, setShop, side, stats, unit } from './helpers';

const B7 = ['Victini', 'Manaphy', 'Shaymin', 'Keldeo', 'Pecharunt', 'Lugia', 'Zeraora', 'Genesect', 'Rayquaza', 'Meloetta', 'Magearna', 'Mew', 'Diancie', 'Arceus'];
const blank = (atk: number, hp: number) => unit('Sunkern', { atk, hp });
const fight = (a: Unit[], b: Unit[], ea: Partial<CombatSide> = {}, seed = 1) => new Combat([side(a, ea), side(b)], new Rng(seed), { record: true });
const hand = (g: ReturnType<typeof newGame>['g'], p: ReturnType<typeof newGame>['p'], name: string, shiny = false) => {
  const u = g.newUnit(name, { shiny });
  p.hand.push({ kind: 'unit', unit: u });
  return u;
};

describe('Badge 7 cards', () => {
  it('has one card per type and two for Normal, none in the Mart or the pool', () => {
    const b7 = CARDS.filter(c => c.badge === 7);
    expect(b7.map(c => c.name).sort()).toEqual([...B7].sort());
    expect(b7.map(c => leadTypes(c.name)[0]).sort()).toEqual(['Bug', 'Dark', 'Dragon', 'Electric', 'Fighting', 'Fire', 'Flying', 'Grass', 'Ground', 'Normal', 'Normal', 'Psychic', 'Steel', 'Water']);
    expect(SHOP_CARDS.some(c => c.badge === 7)).toBe(false);
    const { g } = newGame(1, 'Cynthia', DRAGON);
    for (const n of B7) expect(n in g.pool, n).toBe(false);
  });
  it('the four Mart Mythicals that moved up left their texts to their replacements', () => {
    expect(card('Tapu Bulu').text).toMatch(/every 3 Grass/);
    expect(card('Spectrier').text).toMatch(/board full/);
    expect(card('Tapu Koko').text).toMatch(/in your hand/);
    expect(card('Slither Wing').text).toMatch(/use an item on this/);
    expect([card('Tapu Bulu').badge, card('Spectrier').badge, card('Tapu Koko').badge, card('Slither Wing').badge]).toEqual([6, 6, 4, 6]);
  });
});

describe('Badge 7 effects', () => {
  it('Victini: Debut gives Mart Pokémon +12/+12 for the rest of the game', () => {
    const { g, p } = newGame();
    setShop(p, 'Machop');
    hand(g, p, 'Victini');
    expect(playNamed(g, p, 'Victini').ok).toBe(true);
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([12, 12]);
  });
  it('Manaphy: Heart Swap gets a copy of a Mart Pokémon, and only goes on the Mart', () => {
    const { g, p } = newGame();
    setShop(p, 'Machop');
    p.hand.push({ kind: 'move', from: 'Manaphy', m: 1, id: 900 });
    expect(g.play(0, 0, { mart: 7000 }).ok).toBe(true);
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind))).toEqual(['Machop']);
    expect(p.shop[0]?.card).toBe('Machop');
    p.shop = [];
    p.hand = [{ kind: 'move', from: 'Manaphy', m: 1, id: 901 }];
    put(g, p, 'Machop');
    expect(g.play(0, 0, {}).ok).toBe(false);
  });
  it('Shaymin: has Taunt and gains the Atk and HP of a Grass Pokémon you sell', () => {
    const { g, p } = newGame();
    const s = put(g, p, 'Shaymin'), b = put(g, p, 'Bulbasaur'), m = put(g, p, 'Machop');
    b.atk = 5; b.hp = 7;
    g.sell(0, b.uid);
    g.sell(0, m.uid);
    expect(stats(s)).toEqual([4 + 5, 8 + 7]);
  });
  it('Keldeo: its Falinks, with its stats, attacks the target first', () => {
    const c = fight([unit('Keldeo')], [blank(1, 100)]);
    c.run();
    const attacks = c.frames.filter(f => f.ev.t === 'attack' && (f.ev as { side: number }).side === 0).slice(0, 2);
    const who = attacks.map(f => f.boards[0].find(u => u.uid === (f.ev as { from: number }).from)!);
    expect(who.map(u => [u.card, u.atk])).toEqual([['Falinks', 13], ['Keldeo', 13]]);
  });
  it('Pecharunt: knocks out the Pokémon to its left, and its Aftermath summons an exact copy', () => {
    const left = unit('Machop', { atk: 7, hp: 9, kw: ['shield'] });
    const c = fight([left, unit('Pecharunt', { hp: 1 })], [blank(50, 500)]);
    c.run();
    const faint = c.frames.findIndex(f => f.ev.t === 'faint' && (f.ev as { uid: number }).uid === left.uid);
    expect(faint).toBeGreaterThan(-1);
    const f = c.frames.find(x => x.ev.t === 'summon')!, copy = f.boards[0].find(u => u.uid === (f.ev as { uid: number }).uid)!;
    expect([copy.card, copy.atk, copy.hp, copy.kw.includes('shield')]).toEqual(['Machop', 7, 9, true]);
  });
  it('Lugia: makes a friendly Pokémon of Badge 6 or lower Shiny, never a Badge 7', () => {
    const { g, p } = newGame();
    const v = put(g, p, 'Victini'), m = put(g, p, 'Machop');
    hand(g, p, 'Lugia');
    expect(playNamed(g, p, 'Lugia', { target: v.uid }).ok).toBe(true);
    expect([v.shiny, m.shiny]).toEqual([false, true]);
    expect(stats(m)).toEqual([card('Machop').atk * 2, card('Machop').hp * 2]);
  });
  it('Zeraora: Rest gives its stats to the left-most Pokémon in the hand', () => {
    const { g, p } = newGame();
    put(g, p, 'Zeraora');
    const m = hand(g, p, 'Machop');
    g.runTrigger(p, p.board[0], 'rest');
    expect(stats(m)).toEqual([card('Machop').atk + 17, card('Machop').hp + 23]);
  });
  it('Genesect: gives a summoned Pokémon double its maximum stats, 3 times per combat', () => {
    const c = fight([unit('Genesect'), unit('Vespiquen', { hp: 1 }), unit('Vespiquen', { hp: 1 })], [blank(1, 1000)]);
    c.run();
    const combee = c.frames.filter(f => f.ev.t === 'summon').map(f => f.ev as { uid: number });
    expect(combee.length).toBeGreaterThanOrEqual(4);
    // The first 3 got +30/+60 on arrival; the fourth didn't.
    const at = (uid: number) => c.frames.filter(f => f.ev.t === 'summon' || f.ev.t === 'trigger').flatMap(f => f.boards[0].filter(u => u.uid === uid)).pop()!;
    expect(combee.slice(0, 3).map(e => at(e.uid).atk)).toEqual([30, 30, 30]);
    expect(at(combee[3].uid).atk).toBe(0);
  });
  it('Rayquaza: Charge deals its Atk to the target and one Pokémon next to it', () => {
    const foes = [blank(0, 100), blank(0, 100), blank(0, 100)];
    const c = fight([unit('Rayquaza')], foes);
    c.run();
    const hits = c.frames.filter(f => f.ev.t === 'damage' && (f.ev as { effect: boolean }).effect).slice(0, 2);
    expect(hits.map(f => (f.ev as { amount: number }).amount)).toEqual([11, 11]);
  });
  it('Meloetta: Debut gets a random Badge 6 Pokémon', () => {
    const { g, p } = newGame();
    hand(g, p, 'Meloetta');
    expect(playNamed(g, p, 'Meloetta').ok).toBe(true);
    expect(p.hand.map(h => (h.kind === 'unit' ? card(h.unit.card).badge : 0))).toEqual([6]);
  });
  it('Arceus: Debuts trigger twice, three times from a Shiny, and it adds nothing to Terapagos or another Arceus', () => {
    const dolls = (shiny: boolean, ...more: string[]) => {
      const { g, p } = newGame();
      put(g, p, 'Arceus', { shiny });
      for (const n of more) put(g, p, n);
      give(g, p, 'Snorlax');
      expect(playNamed(g, p, 'Snorlax').ok).toBe(true);
      return p.hand.filter(h => h.kind === 'item').length;
    };
    expect([dolls(false), dolls(true)]).toEqual([4, 6]);
    expect([dolls(false, 'Terapagos'), dolls(false, 'Arceus'), dolls(true, 'Terapagos'), dolls(true, 'Arceus')]).toEqual([4, 4, 6, 6]);
  });
  it('Arceus: Aftermaths trigger twice, three times from a Shiny, while it stands', () => {
    const zubats = (shiny: boolean, hp = 500) => {
      const c = fight([unit('Houndour', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Arceus', { atk: 0, hp, shiny })], [blank(1, 900)]);
      c.run();
      return c.frames.filter(f => f.ev.t === 'summon').length;
    };
    expect([zubats(false), zubats(true)]).toEqual([4, 6]);
    // Ditto says "an extra time", so it adds its own: three times.
    const d = fight([unit('Houndour', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Arceus', { atk: 0, hp: 500 }), unit('Ditto', { atk: 0, hp: 500 })], [blank(1, 900)]);
    d.run();
    expect(d.frames.filter(f => f.text.includes('Houndour: Aftermath')).length).toBe(3);
    // With no Taunt before it, Arceus faints first: Houndour's Aftermath is no longer repeated.
    const c = fight([unit('Arceus', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Houndour', { atk: 0, hp: 1 })], [blank(1, 900)]);
    c.run();
    expect(c.frames.filter(f => f.ev.t === 'summon').length).toBe(2);
  });
  it('Magearna: a Magnet Pull onto another Pokémon also merges onto it', () => {
    const { g, p } = newGame();
    const mg = put(g, p, 'Magearna'), b = put(g, p, 'Bulbasaur');
    hand(g, p, 'Ferroseed');
    expect(playNamed(g, p, 'Ferroseed', { target: b.uid }).ok).toBe(true);
    expect(stats(mg)).toEqual([5 + 5, 10 + 6]);
    hand(g, p, 'Ferroseed');
    expect(playNamed(g, p, 'Ferroseed', { target: mg.uid }).ok).toBe(true);
    expect(stats(mg)).toEqual([5 + 10, 10 + 12]); // Onto Magearna itself: once.
  });
});

describe('Badge 7 rules', () => {
  it('Copycat offers a Badge 7 copy, made fresh: buying and selling it touch no pool', () => {
    const { g, p } = newGame(1, 'Nemona', BUG);
    p.gold = 20;
    p.lastOpponentBoard = ['Genesect'];
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.shop.map(s => s?.card)).toEqual(['Genesect']);
    expect(g.buy(0, 0).ok).toBe(true);
    const u = (p.hand.at(-1) as { unit: Unit }).unit;
    p.hand.pop();
    p.board.push(u);
    expect(g.sell(0, u.uid).ok).toBe(true);
    expect('Genesect' in g.pool).toBe(false);
  });
  it('Rare Candy can\'t target a Badge 7 Pokémon', () => {
    const { g, p } = newGame();
    const v = put(g, p, 'Victini');
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 902 } as never);
    expect(g.play(0, 0, { target: v.uid }).ok).toBe(false);
    expect(v.card).toBe('Victini');
  });
});
