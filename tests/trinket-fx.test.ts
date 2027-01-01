/** What each trinket does (docs/trinkets.md), in the Mart and in a fight. */
import { describe, expect, it } from 'vitest';
import { pickTrinket, trinketWorth } from '../src/core/ai-trinkets';
import { Combat, type CombatSide } from '../src/core/combat';
import { RULES, TRINKETS, card } from '../src/core/data';
import { CARD_FX } from '../src/core/effects';
import { Game } from '../src/core/game';
import { Rng } from '../src/core/rng';
import { TRINKET_FX, canOffer } from '../src/core/trinket-fx';
import type { HandCard, PType, Player, ShopSlot, Unit } from '../src/core/types';
import { baseStats, isType, itemExtra, unitKeywords } from '../src/core/units';
import { BUG, DRAGON, ELEC, GROUND, OLD_FIVE, PSYCHIC, STEEL, give, playNamed, put, setShop, settle, side, stats, unit, use } from './helpers';

/** A game on turn 9 at Badge 5 with ₽30, an empty bench and no trinket yet. */
function game(rotation: PType[] = OLD_FIVE, field: string[] = [], o: { badge?: number; deity?: 'Necrozma' | 'Solgaleo' } = {}) {
  const g = new Game({ seed: 3, humans: 1, trainers: ['Cynthia'], rotation, trinkets: true, deity: o.deity });
  for (const q of g.players.slice(1)) { g.offers[q.id] = [g.freeTrainers()[0]]; g.pickTrainer(q.id, g.offers[q.id][0]); }
  g.pickTrainer(0, 'Cynthia');
  const p = g.players[0];
  p.skill = 'Brock'; // Nothing of a trainer's own.
  for (const n of field) put(g, p, n);
  g.turn = 9;
  Object.assign(p, { badge: o.badge ?? 5, gold: 30, hand: [], pending: [] });
  return { g, p };
}
/** Buys it, for free. */
function buy(g: Game, p: Player, id: string) {
  expect(TRINKET_FX[id], id).toBeDefined();
  p.pending.unshift({ kind: 'trinket', title: '', options: [id], costs: [0] });
  g.choose(0, 0);
}
/** On to the next turn: this one ends, and the fights are skipped. */
function next(g: Game) {
  const at = g.turn;
  for (const q of g.players) q.board.forEach(u => { if (q.id) u.atk = 0; });
  g.endShop();
  g.players.forEach(q => { q.hp = 30; });
  g.fight();
  expect(g.turn).toBe(at + 1);
}
const units = (p: Player) => p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []));
const names = (p: Player) => units(p).map(u => u.card);
const kinds = (p: Player, k: HandCard['kind']) => p.hand.filter(h => h.kind === k);
/** What it has over what its card says. */
const plus = (u: Unit) => { const [a, h] = baseStats(u.card, u.shiny); return [u.atk - a, u.hp - h]; };
const field = (p: Player) => p.board.map(plus);

it('every trinket does something', () => {
  expect(Object.keys(TRINKET_FX).sort()).toEqual(TRINKETS.map(t => t.id).sort());
});

describe('Lesser, neutral', () => {
  it('Pickup: a Mart item now and every turn', () => {
    const { g, p } = game();
    buy(g, p, 'Pickup (Lesser)');
    expect(p.pending[0]).toMatchObject({ kind: 'discover', what: 'item' });
    g.choose(0, 0);
    expect(kinds(p, 'item')).toHaveLength(1);
    next(g);
    expect(p.pending.filter(x => x.kind === 'discover')).toHaveLength(1);
  });
  it('Meowth\'s Charm: ₽1 more each turn', () => {
    const { g, p } = game();
    buy(g, p, 'Meowth\'s Charm (Lesser)');
    const max = p.maxGoldBonus;
    next(g); next(g);
    expect(p.maxGoldBonus - max).toBe(2);
  });
  it('Safari Zone: 3 Badge 4 Pokémon, whatever your badge', () => {
    const { g, p } = game(OLD_FIVE, [], { badge: 2 });
    buy(g, p, 'Safari Zone (Lesser)');
    expect(names(p).map(n => card(n).badge)).toEqual([4, 4, 4]);
  });
  it('Day Care: a Pokémon of your badge at 12/12', () => {
    const { g, p } = game(OLD_FIVE, [], { badge: 3 });
    buy(g, p, 'Day Care (Lesser)');
    g.choose(0, 0);
    expect(card(names(p)[0]).badge).toBe(3);
    expect(stats(units(p)[0])).toEqual([12, 12]);
  });
  it('Nugget Bridge: ₽14 with Badge 6, and it isn\'t offered after that', () => {
    const { g, p } = game();
    expect(canOffer(g, p).has('Nugget Bridge (Lesser)')).toBe(true);
    buy(g, p, 'Nugget Bridge (Lesser)');
    p.badgeCost = 5;
    g.buyBadge(0);
    expect(p.gold).toBe(30 - 5 + 14);
    p.trinkets = []; // One you have isn't offered anyway.
    expect(canOffer(g, p).has('Nugget Bridge (Lesser)')).toBe(false);
  });
  it('Tera Orb: ₽1 for each type from the next turn, and a Pokémon is only one of its types', () => {
    const { g, p } = game(OLD_FIVE, ['Litleo', 'Torkoal', 'Petilil']);
    buy(g, p, 'Tera Orb (Lesser)');
    expect(p.gold).toBe(30);
    next(g);
    const n = new Set(p.board.flatMap(u => card(u.card).types)).size;
    expect(p.gold).toBe(g.moneyMax(p) + Math.min(n, 3));
  });
  it('Cinnabar Lab: a plain copy of one of yours now and every turn', () => {
    const { g, p } = game();
    put(g, p, 'Litleo', { shiny: true }).atk = 50;
    buy(g, p, 'Cinnabar Lab (Lesser)');
    expect(names(p)).toEqual(['Litleo']);
    expect([units(p)[0].shiny, ...plus(units(p)[0])]).toEqual([false, 0, 0]);
    next(g);
    expect(names(p)).toEqual(['Litleo', 'Litleo']);
  });
  it('MissingNo.: copies of the next 2 Pokémon bought, not items', () => {
    const { g, p } = game();
    buy(g, p, 'MissingNo. (Lesser)');
    setShop(p, 'Litleo', 'Torkoal', 'Petilil');
    p.itemShop = [{ item: 'Pearl', frozen: false, id: 1 }];
    g.buyItem(0, 0);
    for (let i = 0; i < 3; i++) g.buy(0, i);
    expect(names(p)).toEqual(['Litleo', 'Litleo', 'Torkoal', 'Torkoal', 'Petilil']);
  });
});

describe('Lesser, of a type', () => {
  it('Flash Fire: keywords and +5/+5 more for a Fire Pokémon that Incinerates', () => {
    const { g, p } = game(OLD_FIVE);
    buy(g, p, 'Flash Fire (Lesser)');
    setShop(p, 'Pyroar');
    give(g, p, 'Litleo');
    playNamed(g, p, 'Litleo');
    const [a, h] = baseStats('Pyroar', false);
    expect(field(p)).toEqual([[a + 5, h + 5]]);
    expect(unitKeywords(p.board[0])).toContain('taunt');
  });
  it('Mystic Water: +4/+4 from every item used on a Pokémon, on the field or in the Mart', () => {
    const { g, p } = game(OLD_FIVE, ['Petilil']);
    buy(g, p, 'Mystic Water (Lesser)');
    use(g, p, 'Assault Vest', p.board[0]);
    expect(field(p)).toEqual([[11, 11]]);
    p.hand.push({ kind: 'gem', id: 1 });
    g.play(0, 0, { target: p.board[0].uid });
    expect(field(p)).toEqual([[16, 16]]);
    setShop(p, 'Litleo');
    p.hand.push({ kind: 'gem', id: 2 });
    g.play(0, 0, { mart: 7000 });
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([5, 5]);
    use(g, p, 'Pearl');
    expect(field(p)).toEqual([[16, 16]]);
  });
  it.each([['Floaroma Meadow (Lesser)', 3, 2], ['Grassy Terrain (Greater)', 5, 5]])('%s: the Mart\'s Grass has +%i/+%i after a Grass Pokémon', (id, a, h) => {
    const { g, p } = game();
    buy(g, p, id);
    give(g, p, 'Petilil'); give(g, p, 'Litleo');
    setShop(p, 'Petilil', 'Heatmor');
    playNamed(g, p, 'Petilil'); playNamed(g, p, 'Litleo');
    expect(p.shopBuff).toEqual([a, h]);
  });
  it.each([['Fighting Gem (Lesser)', 3, 2, 1], ['Power Gem (Greater)', 5, 3, 3]])('%s: %i Gems, each +%i/+%i more', (id, n, a, h) => {
    const { g, p } = game(OLD_FIVE, ['Petilil']);
    buy(g, p, id);
    expect(kinds(p, 'gem')).toHaveLength(n);
    g.play(0, 0, { target: p.board[0].uid });
    expect(field(p)).toEqual([[1 + a, 1 + h]]);
  });
  it('Pokémon Tower: your Dark Pokémon have +2 Atk more every turn', () => {
    const { g, p } = game();
    buy(g, p, 'Pokémon Tower (Lesser)');
    next(g); next(g);
    expect(p.darkBuff).toEqual([4, 0]);
  });
  it.each([['Flying Taxi (Lesser)', 3], ['Tailwind (Greater)', 8]])('%s: +%i to two Flying Pokémon whenever ₽ are spent', (id, n) => {
    const { g, p } = game(['Fire', 'Water', 'Grass', 'Fighting', 'Flying'], ['Doduo', 'Swablu', 'Rookidee', 'Petilil']);
    buy(g, p, id);
    expect(field(p).flat().every(x => x === 0)).toBe(true); // Its own price doesn't count.
    g.reroll(0);
    expect(field(p).map(x => x[0]).sort()).toEqual([0, 0, n, n]);
    expect(field(p)[3]).toEqual([0, 0]);
    p.counters.freeRerolls = 1;
    g.reroll(0);
    expect(field(p).reduce((s, x) => s + x[0], 0)).toBe(2 * n);
  });
  it('Power Plant: the left-most Pokémon on the bench, after one is played', () => {
    const { g, p } = game(ELEC);
    buy(g, p, 'Power Plant (Lesser)');
    p.hand.push({ kind: 'item', item: 'Pearl', id: 1 });
    give(g, p, 'Petilil'); give(g, p, 'Litleo'); give(g, p, 'Torkoal');
    playNamed(g, p, 'Petilil');
    expect(units(p).slice(0, 2).map(plus)).toEqual([[5, 5], [0, 0]]);
  });
  it('Dragon Dance: any card played gives a Dragon +4/+4', () => {
    const { g, p } = game(DRAGON, ['Bagon', 'Petilil']);
    buy(g, p, 'Dragon Dance (Lesser)');
    use(g, p, 'Pearl');
    give(g, p, 'Litleo');
    playNamed(g, p, 'Litleo');
    expect(plus(p.board[0])[1]).toBe(8);
    expect(plus(p.board[1])).toEqual([0, 0]);
  });
  it('Magnet Train: a Magnet Pull Pokémon now and every turn, from Badge 3', () => {
    const { g, p } = game(STEEL);
    buy(g, p, 'Magnet Train (Lesser)');
    next(g);
    expect(names(p)).toHaveLength(2);
    expect(names(p).every(n => CARD_FX[n].magnet)).toBe(true);
    p.badge = 2;
    expect(canOffer(g, p).has('Magnet Train (Lesser)')).toBe(false);
  });
  it('Sun and Moon Flutes: the Emissary grows with every Mart item', () => {
    const { g, p } = game(PSYCHIC);
    buy(g, p, 'Sun and Moon Flutes (Lesser)');
    const [a, h] = p.deity!;
    use(g, p, 'Pearl');
    p.hand = [{ kind: 'gem', id: 1 }];
    put(g, p, 'Petilil');
    g.play(0, 0, {});
    expect(p.deity).toEqual([a + 4, h + 4]); // A Gem isn't a Mart item.
  });
  it('Grand Underground: a Site, then 2 turns sooner on top of the turn that passes', () => {
    const { g, p } = game(GROUND);
    const left = () => g.siteOf(p)?.left;
    buy(g, p, 'Grand Underground (Lesser)');
    expect(left()).toBe(RULES.siteTurns);
    next(g);
    expect(left()).toBe(RULES.siteTurns - 3);
    next(g);
    expect(units(p).some(u => u.shiny)).toBe(true);
    expect(kinds(p, 'present')).toHaveLength(1);
  });
});

describe('Greater, neutral', () => {
  it('Prize Money: ₽4 now and every turn', () => {
    const { g, p } = game();
    const max = g.moneyMax(p);
    buy(g, p, 'Prize Money (Greater)');
    expect([p.gold, g.moneyMax(p)]).toEqual([34, max + 4]);
  });
  it('Victory Road: only Badge 6 in the first 2 rerolls of a turn, at any badge', () => {
    const { g, p } = game(OLD_FIVE, [], { badge: 4 });
    buy(g, p, 'Victory Road (Greater)');
    const badges = () => p.shop.map(s => card(s!.card).badge);
    for (let i = 0; i < 2; i++) { g.reroll(0); expect(badges()).toEqual(Array(g.shopSize(p)).fill(6)); expect(p.itemShop.length).toBeGreaterThan(0); }
    g.reroll(0);
    expect(Math.max(...badges())).toBeLessThanOrEqual(4);
    next(g);
    g.reroll(0);
    expect(Math.min(...badges())).toBe(6);
  });
  it('Battle Factory: the same Badge 6 Pokémon every turn, never a Normal one', () => {
    const { g, p } = game(OLD_FIVE, [], { badge: 4 });
    buy(g, p, 'Battle Factory (Greater)');
    g.choose(0, 1);
    const [n] = names(p);
    expect(card(n).badge).toBe(6);
    expect(isType(n, ...g.rotation)).toBe(true);
    next(g);
    expect(names(p)).toEqual([n, n]);
  });
  it('Sleep Talk: Rests trigger again, on top of Castform\'s, and it needs one to be offered', () => {
    const { g, p } = game(OLD_FIVE, ['Petilil']);
    const offered = () => canOffer(g, p).has('Sleep Talk (Greater)');
    expect(offered()).toBe(false);
    put(g, p, 'Heatmor');
    expect(offered()).toBe(true);
    buy(g, p, 'Sleep Talk (Greater)');
    expect(g.extraTimes(p, 'rest')).toBe(1);
    expect(g.extraTimes(p, 'debut')).toBe(0);
    setShop(p, 'Litleo', 'Litleo', 'Litleo');
    g.endShop();
    expect(p.shop.filter(Boolean)).toHaveLength(1);
    put(g, p, 'Castform');
    expect(g.extraTimes(p, 'rest')).toBe(2);
  });
  it('Dynamax Band: +7/+7, then double every turn', () => {
    const { g, p } = game(OLD_FIVE, ['Petilil', 'Torkoal']);
    buy(g, p, 'Dynamax Band (Greater)');
    next(g);
    expect(field(p)).toEqual([[7, 7], [7, 7]]);
    next(g);
    expect(field(p)).toEqual([[21, 21], [21, 21]]);
  });
  it('Super Rod: a Badge 7 Pokémon now and every turn', () => {
    const { g, p } = game();
    buy(g, p, 'Super Rod (Greater)');
    next(g);
    expect(names(p).map(n => card(n).badge)).toEqual([7, 7]);
    expect(names(p).every(n => g.inRotation(n))).toBe(true);
  });
  it('Silph Co.: Mart items give +1/+2, and that again for each type, in a fight too', () => {
    const { g, p } = game(DRAGON);
    buy(g, p, 'Silph Co. (Greater)');
    expect(itemExtra(p)).toEqual([1, 2]);
    put(g, p, 'Torkoal'); put(g, p, 'Torkoal'); put(g, p, 'Petilil');
    expect(itemExtra(p)).toEqual([3, 6]);
    use(g, p, 'Assault Vest', p.board[0]);
    expect(plus(p.board[0])).toEqual([10, 13]);
    // Exp. Share gives everyone +1/+1: Dracozolt uses it twice.
    const fight = (trinkets?: string[]) => {
      const c = new Combat([side([unit('Dracozolt', { atk: 0, hp: 50 })], { trinkets }), side([unit('Petilil', { atk: 0, hp: 50 })])], new Rng(1), { maxAttacks: 0 });
      c.run();
      return c.boards[0][0].hp;
    };
    expect(fight(['Silph Co. (Greater)']) - fight()).toBe(2 * 2 * (1 + 1));
  });
  it('Mass Outbreak: one free reroll with plain copies of the field', () => {
    const { g, p } = game();
    buy(g, p, 'Mass Outbreak (Greater)');
    expect(g.rerollPrice(p)).toBe('gold'); // It waits for a field to copy.
    put(g, p, 'Torkoal', { shiny: true }).atk = 90; put(g, p, 'Petilil');
    p.counters.freeRerolls = 1;
    g.reroll(0);
    expect(p.shop.map(s => [s!.card, s!.atk, s!.hp])).toEqual([['Torkoal', 0, 0], ['Petilil', 0, 0]]);
    expect([p.gold, p.counters.freeRerolls, p.counters.outbreak]).toEqual([30, 1, 0]);
    g.reroll(0);
    expect(p.shop).toHaveLength(g.shopSize(p));
  });
});

describe('Greater, of a type', () => {
  it('Mt. Chimney: another Fire Pokémon Incinerates, and the Mart has to have been buffed for it to be offered', () => {
    const { g, p } = game(OLD_FIVE, ['Torkoal', 'Petilil']);
    const offered = () => canOffer(g, p).has('Mt. Chimney (Greater)');
    expect(offered()).toBe(false);
    buy(g, p, 'Mt. Chimney (Greater)');
    setShop(p, 'Heatmor');
    give(g, p, 'Petilil'); give(g, p, 'Pyroar');
    playNamed(g, p, 'Petilil');
    expect(p.shop[0]).not.toBeNull();
    playNamed(g, p, 'Pyroar');
    expect(p.shop[0]).toBeNull();
    expect(plus(p.board[0])).toEqual(baseStats('Heatmor', false));
    p.trinkets = []; // One you have isn't offered anyway.
    expect(offered()).toBe(false);
    use(g, p, 'Honey');
    expect(offered()).toBe(true);
  });
  it('Sparkling Aria: +3/+3 to the left-most, and 3 more for each item used', () => {
    const { g, p } = game(OLD_FIVE, ['Petilil', 'Torkoal']);
    buy(g, p, 'Sparkling Aria (Greater)');
    next(g);
    expect(field(p)).toEqual([[3, 3], [0, 0]]);
    use(g, p, 'Pearl'); use(g, p, 'Pearl');
    next(g);
    expect(field(p)).toEqual([[12, 12], [0, 0]]);
  });
  it('Distortion World: +20 Atk for your Dark Pokémon, wherever they are', () => {
    const { g, p } = game();
    buy(g, p, 'Distortion World (Greater)');
    expect(p.darkBuff).toEqual([20, 0]);
    expect(g.side(p).darkBuff).toEqual([20, 0]);
  });
  it('Volt Switch: the Debuts at both ends, once for a lone Pokémon', () => {
    const { g, p } = game(ELEC, ['Petilil', 'Torkoal', 'Petilil']); // A Petilil gives 2 free rerolls.
    buy(g, p, 'Volt Switch (Greater)');
    g.endShop();
    expect(p.counters.freeRerolls).toBe(4);
    const lone = game(ELEC, ['Petilil']);
    buy(lone.g, lone.p, 'Volt Switch (Greater)');
    lone.g.endShop();
    expect(lone.p.counters.freeRerolls).toBe(2);
  });
  it('Mt. Coronet: Magnet Pull for ₽2, and one more in every Mart', () => {
    const { g, p } = game(STEEL);
    buy(g, p, 'Mt. Coronet (Greater)');
    g.reroll(0);
    expect(p.shop).toHaveLength(g.shopSize(p) + 1);
    const last = p.shop[p.shop.length - 1] as ShopSlot;
    expect(CARD_FX[last.card].magnet).toBeDefined();
    const had = p.gold;
    g.buy(0, p.shop.length - 1);
    expect(had - p.gold).toBe(2);
    setShop(p, 'Petilil');
    expect(g.buyCost(p, p.shop[0]!)).toBe(RULES.buyCost);
  });
  it('Mold Breaker: a Shiny Excadrill with its Present, and every Site a turn sooner', () => {
    const { g, p } = game(GROUND);
    g.excavate(p);
    buy(g, p, 'Mold Breaker (Greater)');
    expect(units(p).map(u => [u.card, u.shiny])).toEqual([['Excadrill', true]]);
    expect(kinds(p, 'present')).toHaveLength(1);
    expect(g.siteOf(p)!.left).toBe(RULES.siteTurns - 1);
    p.hand = [];
    g.excavate(p);
    expect(g.siteOf(p)!.left).toBe(RULES.siteTurns - 1);
  });
  it('Mold Breaker: on a full bench the Excadrill waits for room', () => {
    const { g, p } = game(GROUND);
    for (let i = 0; i < RULES.handSize; i++) p.hand.push({ kind: 'item', item: 'Pearl', id: i });
    buy(g, p, 'Mold Breaker (Greater)');
    expect(names(p)).toEqual([]);
    g.play(0, 0); g.play(0, 0);
    expect(names(p)).toEqual(['Excadrill']);
    expect(kinds(p, 'present')).toHaveLength(1);
  });
});

describe('in a fight', () => {
  const combat = (a: Unit[], extra: Partial<CombatSide>, foe = [unit('Petilil', { atk: 0, hp: 500 })], maxAttacks = 300) =>
    new Combat([side(a, extra), side(foe)], new Rng(2), { maxAttacks });

  it('Mama Bear: every Bug summoned, in the Mart too', () => {
    const { g, p } = game(BUG);
    buy(g, p, 'Bug-Catching Contest (Lesser)');
    give(g, p, 'Nincada'); give(g, p, 'Petilil');
    playNamed(g, p, 'Nincada'); playNamed(g, p, 'Petilil');
    settle(g);
    expect(field(p)).toEqual([[7, 7], [0, 0]]);
    const c = combat([unit('Petilil')], { trinkets: p.trinkets });
    const by = c.boards[0][0], [a, h] = baseStats('Nincada', false);
    expect(stats(c.summon(by, 'Nincada') as never)).toEqual([a + 7, h + 7]);
    expect(stats(c.summon(by, 'Torkoal') as never)).toEqual(baseStats('Torkoal', false));
  });
  it('Slamma: doubled after everything else a summoned Bug gets', () => {
    const c = combat([unit('Petilil')], { trinkets: ['Bug-Catching Contest (Lesser)', 'Swarm (Greater)'], viola: true });
    const [a, h] = baseStats('Nincada', false);
    expect(stats(c.summon(c.boards[0][0], 'Nincada') as never)).toEqual([2 * (a + 1 + 7), h + 2 + 7]);
    const { g, p } = game(BUG);
    buy(g, p, 'Swarm (Greater)');
    give(g, p, 'Nincada');
    playNamed(g, p, 'Nincada');
    expect(field(p)).toEqual([[0, 0]]);
  });
  it('Multiscale: 3 Stalwarts a combat, for Dragons', () => {
    const gives = (name: string) => {
      const c = new Combat([side([unit(name, { atk: 1, hp: 500 })], { trinkets: ['Multiscale (Greater)'] }), side([unit('Petilil', { atk: 1, hp: 500 })])], new Rng(2), { maxAttacks: 30, record: true });
      c.run();
      return c.frames.filter(f => f.ev.t === 'trigger' && f.ev.what === 'shield').length;
    };
    expect(gives('Bagon')).toBe(3);
    expect(gives('Petilil')).toBe(0);
  });
  it('Ultra Burst: an Emissary with Sturdy. Necrozma hangs on first, and only then sleeps again', () => {
    const c = new Combat([side(Array.from({ length: 4 }, () => unit('Abra', { atk: 0, hp: 1 })), { deity: { name: 'Necrozma', atk: 5, hp: 5 }, trinkets: ['Ultra Burst (Greater)'] }), side([unit('Petilil', { atk: 0, hp: 500 })])], new Rng(1));
    for (const u of c.boards[0].slice(0, 3)) u.hp = 0;
    c.processDeaths();
    const n = c.boards[0].find(u => u.card === 'Necrozma')!;
    expect(n.kw.has('revive')).toBe(true);
    n.hp = 0;
    c.processDeaths();
    expect([n.dead, n.hp, n.revived]).toEqual([false, 1, true]);
    n.hp = 0;
    c.processDeaths();
    expect([n.dead, n.asleep]).toEqual([true, true]);
  });
  it('the ghost of a knocked-out trainer keeps its trinkets, and a trial fight sees them', () => {
    const { g, p } = game();
    buy(g, p, 'Distortion World (Greater)');
    expect(g.trialSide(p).trinkets).toEqual(p.trinkets);
    p.hp = 0;
    (g as unknown as { eliminateDead(): void }).eliminateDead();
    expect(g.ghost!.side.trinkets).toEqual(['Distortion World (Greater)']);
  });
});

describe('what a bot buys', () => {
  it('has a worth for every trinket', () => {
    const { g, p } = game(OLD_FIVE, ['Torkoal']);
    for (const t of TRINKETS) expect(Number.isFinite(trinketWorth(g, p, t.id)), t.id).toBe(true);
  });
  it('fits its field, and weighs the price', () => {
    const { g, p } = game(OLD_FIVE, ['Petilil', 'Petilil', 'Petilil', 'Torkoal']);
    expect(pickTrinket(g, p, ['Distortion World (Greater)', 'Grassy Terrain (Greater)', 'Mt. Chimney (Greater)'], [0, 1, 0])).toBe(1);
    expect(pickTrinket(g, p, ['Grassy Terrain (Greater)', 'Grassy Terrain (Greater)'], [5, 1])).toBe(1);
  });
});
