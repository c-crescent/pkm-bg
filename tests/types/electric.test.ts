/** Electric (docs/types-bg.md, Electric): the hand in combat, the Debuts it triggers, its two trainers, items and Audino, and how the AI plays it (docs/ai-plan.md, Electric). */
import { describe, expect, it } from 'vitest';
import { BUILDS, buildStates } from '../../src/core/ai-builds';
import { aiTurn, cardScore, planOf, unitScore } from '../../src/core/ai';
import { Combat } from '../../src/core/combat';
import { TRAINERS, RULES, card, item } from '../../src/core/data';
import { CARD_FX, TAUGHT_FX } from '../../src/core/effects';
import { Game } from '../../src/core/game';
import { Journal, apply, checksum, gameOptions, type Step } from '../../src/core/journal';
import { Rng } from '../../src/core/rng';
import type { HandCard, Keyword, Player, Unit } from '../../src/core/types';
import { isType, unitKeywords } from '../../src/core/units';
import { ELEC, give, newGame, playNamed, put, side, stats, unit, use } from '../helpers';

const electric = (trainer = 'Cynthia') => { const x = newGame(1, trainer, ELEC); x.p.badge = 6; x.p.gold = 30; return x; };

const handCards = (p: Player) => p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []));
const items = (p: Player) => p.hand.flatMap(h => (h.kind === 'item' ? [h.item] : []));
const kws = (u: Unit) => unitKeywords(u);
const BASE: Keyword[] = ['shield', 'revive', 'poisonous', 'doubleAttack', 'taunt', 'resilient'];

// ───────────── combat: the hand ─────────────
const blank = (atk: number, hp: number) => unit('Sunkern', { atk, hp });
const hand = (...us: Unit[]): HandCard[] => us.map(u => ({ kind: 'unit', unit: u }));
const fight = (a: Unit[], b: Unit[], ea: Parameters<typeof side>[1] = {}, seed = 1) => new Combat([side(a, ea), side(b)], new Rng(seed), { record: true });
const fromHand = (c: Combat) => c.frames.filter(f => f.ev.t === 'summon' && f.ev.hand);
const names = (c: Combat) => fromHand(c).map(f => f.boards[0][f.boards[0].length - 1].card);

describe('Electric in combat: the hand', () => {
  it('Shinx in the hand summons a copy with its stats and keywords, and the card stays', () => {
    const s = unit('Shinx', { atk: 7, hp: 8, kw: ['taunt'] });
    const c = fight([blank(1, 50)], [blank(1, 60)], { hand: hand(s) });
    const r = c.run();
    const f = fromHand(c)[0], copy = f.boards[0][f.boards[0].length - 1];
    expect([copy.card, copy.atk, copy.hp, copy.kw]).toEqual(['Shinx', 7, 8, ['taunt']]);
    expect(f.ev.t === 'summon' && f.ev.by).toBe(s.uid);
    expect(r.frames.length).toBeGreaterThan(2);
    expect([s.atk, s.hp, s.kw]).toEqual([7, 8, ['taunt']]); // The real card is as it was.
  });
  it('Shinx on the field does nothing, and a Shiny one in the hand summons one copy with double stats', () => {
    const onField = fight([unit('Shinx'), blank(1, 50)], [blank(1, 60)]);
    onField.run();
    expect(fromHand(onField)).toHaveLength(0);
    const shiny = unit('Shinx', { shiny: true }), { atk, hp } = shiny;
    const c = fight([blank(1, 50)], [blank(1, 60)], { hand: hand(shiny) });
    c.run();
    expect(fromHand(c)).toHaveLength(1);
    const copy = fromHand(c)[0].boards[0].find(u => u.card === 'Shinx')!;
    expect([copy.atk, copy.hp, copy.maxHp]).toEqual([atk * 2, hp * 2, hp * 2]);
    expect([shiny.atk, shiny.hp]).toEqual([atk, hp]);
  });
  it('Shinx needs room: with a full field there is no summon, and it counts as one for Spectrier', () => {
    const board = [unit('Spectrier'), ...Array.from({ length: 6 }, () => blank(1, 90))];
    const c = fight(board, [blank(1, 60)], { hand: hand(unit('Shinx')) });
    c.run();
    expect(fromHand(c)).toHaveLength(0);
    const first = c.frames.find(f => f.ev.t === 'attack')!;
    expect(first.boards[0][1].atk).toBe(1 + 3); // Spectrier: +3/+2 whenever it would summon on a full field.
  });
  it('Pincurchin, when it faints, summons the Electric Pokémon with the most HP in the hand (the left-most on a tie)', () => {
    const a = unit('Pikachu', { hp: 9 }), b = unit('Raikou', { hp: 9 }), n = unit('Machop', { hp: 99 }), t = unit('Elekid', { hp: 4 });
    const c = fight([unit('Pincurchin', { atk: 1, hp: 1 })], [blank(40, 500)], { hand: hand(t, n, a, b) });
    c.run();
    expect(names(c)).toEqual(['Pikachu']);
  });
  it('Pincurchin and Luxio never use one hand card twice, and Boxed cards are never summoned', () => {
    const big = unit('Raikou', { atk: 9, hp: 9 }), boxed = unit('Tapu Koko', { atk: 99, hp: 99 });
    const cards: HandCard[] = [...hand(big), { kind: 'unit', unit: boxed, boxed: 5 }];
    const c = fight([unit('Luxio'), unit('Pincurchin', { atk: 1, hp: 1 })], [blank(40, 500)], { hand: cards });
    c.run();
    expect(names(c)).toEqual(['Raikou']);
    expect(fromHand(c)).toHaveLength(1);
  });
  it('Luxio summons the Electric Pokémon with the most Atk once there is room, and only once', () => {
    const lo = unit('Pikachu', { atk: 3 }), hi = unit('Raichu', { atk: 12 }), other = unit('Machop', { atk: 50 });
    const c = fight([unit('Luxio')], [blank(1, 500)], { hand: hand(lo, other, hi, unit('Elekid', { atk: 12 })) });
    c.run();
    expect(names(c)).toEqual(['Raichu']);
  });
  it('Luxio waits for room: with a full field it summons after one has fainted', () => {
    const board = [unit('Luxio', { hp: 99 }), ...Array.from({ length: 6 }, () => blank(1, 1))];
    const c = fight(board, [blank(2, 500)], { hand: hand(unit('Raichu', { atk: 5 })) });
    c.run();
    expect(names(c)).toEqual(['Raichu']);
    expect(c.frames.findIndex(f => f.ev.t === 'summon' && f.ev.hand)).toBeGreaterThan(c.frames.findIndex(f => f.ev.t === 'faint'));
  });
  it('Luxio with nothing to summon does nothing, and a Shiny Luxio summons two', () => {
    const none = fight([unit('Luxio')], [blank(1, 50)], { hand: hand(unit('Machop')) });
    none.run();
    expect(fromHand(none)).toHaveLength(0);
    const two = fight([unit('Luxio', { shiny: true })], [blank(1, 500)], { hand: hand(unit('Pikachu', { atk: 4 }), unit('Raichu', { atk: 9 })) });
    two.run();
    expect(names(two)).toEqual(['Raichu', 'Pikachu']);
  });
  it('Xurkitree gains the Atk and HP of every Pokémon in the hand, Boxed ones left out; Luxray, the highest Atk', () => {
    const cards: HandCard[] = [...hand(unit('Machop', { atk: 3, hp: 4 }), unit('Pikachu', { atk: 5, hp: 6 })), { kind: 'unit', unit: unit('Tapu Koko', { atk: 40, hp: 40 }), boxed: 3 }, { kind: 'item', item: 'Potion', id: 1 }];
    const x = fight([unit('Xurkitree')], [blank(1, 500)], { hand: cards });
    x.run();
    const at = x.frames.find(f => f.ev.t === 'attack')!.boards[0][0];
    expect([at.atk, at.hp]).toEqual([6 + 8, 6 + 10]);
    const y = fight([unit('Luxray')], [blank(1, 500)], { hand: cards });
    y.run();
    expect(y.frames.find(f => f.ev.t === 'attack')!.boards[0][0].atk).toBe(4 + 5);
    const sh = fight([unit('Xurkitree', { shiny: true })], [blank(1, 500)], { hand: cards });
    sh.run();
    expect(sh.frames.find(f => f.ev.t === 'attack')!.boards[0][0].atk).toBe(12 + 16);
  });
  it('a ghost has no hand, so hand effects do nothing', () => {
    const c = fight([unit('Xurkitree'), unit('Luxray'), unit('Luxio'), unit('Shinx')], [blank(1, 500)]);
    c.run();
    const at = c.frames.find(f => f.ev.t === 'attack')!.boards[0];
    expect([at[0].atk, at[1].atk]).toEqual([6, 4]);
    expect(fromHand(c)).toHaveLength(0);
  });
  it('is deterministic, and never changes the real cards in the hand', () => {
    const cards = hand(unit('Shinx', { atk: 4, hp: 4 }), unit('Raichu', { atk: 9, hp: 9 }), unit('Pikachu'));
    const before = JSON.stringify(cards);
    const go = () => fight([unit('Luxio'), unit('Pincurchin', { hp: 2 }), unit('Xurkitree')], [blank(30, 120), blank(5, 80)], { hand: cards }, 7);
    const a = go(), b = go();
    const ra = a.run(), rb = b.run();
    expect(ra.frames.map(f => f.text)).toEqual(rb.frames.map(f => f.text));
    expect(JSON.stringify(cards)).toBe(before);
    expect(fromHand(a).length).toBeGreaterThan(0);
  });
  it('Pikachu, Morpeko and Yamper give their items from combat, to the owner', () => {
    const got: string[] = [], items: [number, boolean | undefined, number | undefined][] = [];
    const owner = { hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, itemBonus() {}, martBuff() {}, cardBuff() {}, addItem: (n: string) => { got.push(n); }, addCard() {}, addMove() {}, randomItem: (n: number, s?: boolean, b?: number) => { items.push([n, s, b]); }, randomPokemon: () => undefined, lobby: () => [] };
    const c = fight([unit('Pikachu', { hp: 1 }), unit('Morpeko', { hp: 1 }), unit('Yamper', { hp: 1 })], [blank(50, 500)], { owner });
    c.run();
    expect(got.sort()).toEqual(['Big Malasada', 'Cell Battery']);
    expect(items).toEqual([[1, false, 1]]);
  });
});

// ───────────── Debuts, Rests and what they give ─────────────
describe('Electric cards', () => {
  it('Elekid gains a random keyword it lacks, never Spread; a Shiny gains two; one with all six gains none', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { g, p } = newGame(seed, 'Cynthia', ELEC);
      const u = give(g, p, 'Elekid'); playNamed(g, p, 'Elekid');
      expect(kws(u)).toHaveLength(1);
      expect(BASE).toContain(kws(u)[0]);
    }
    const { g, p } = electric();
    const s = give(g, p, 'Elekid', { shiny: true }); playNamed(g, p, 'Elekid');
    expect(new Set(kws(s)).size).toBe(2);
    const full = give(g, p, 'Elekid'); full.kw = [...BASE];
    playNamed(g, p, 'Elekid');
    expect(kws(full).sort()).toEqual([...BASE].sort());
  });
  it('Mareep gives your other Electric Pokémon +2 HP, and +4 from a Shiny', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Pichu'), f = put(g, p, 'Machop');
    give(g, p, 'Mareep'); playNamed(g, p, 'Mareep');
    expect([stats(a), stats(f)]).toEqual([[2, 2 + 2], [card('Machop').atk, card('Machop').hp]]);
    expect(stats(p.board[2])).toEqual([2, 3]);
    give(g, p, 'Mareep', { shiny: true }); playNamed(g, p, 'Mareep');
    expect(a.hp).toBe(2 + 2 + 4);
  });
  it('Pichu and Tadbulb: Runaway gives a random Electric Pokémon, or raises your Mart items', () => {
    const { g, p } = electric();
    g.sell(0, put(g, p, 'Pichu').uid);
    expect(handCards(p).map(u => isType(u.card, 'Electric'))).toEqual([true]);
    g.sell(0, put(g, p, 'Pichu', { shiny: true }).uid);
    expect(handCards(p)).toHaveLength(3);
    g.sell(0, put(g, p, 'Tadbulb').uid);
    expect(p.itemBonus).toEqual([1, 1]);
    const t = put(g, p, 'Machop'), [a, h] = stats(t);
    use(g, p, 'Potion', t);
    expect(stats(t)).toEqual([a + 3, h + 3]);
    g.sell(0, put(g, p, 'Tadbulb', { shiny: true }).uid);
    expect(p.itemBonus).toEqual([3, 3]);
  });
  it('Morpeko has Taunt, and gives a Big Malasada on its Debut', () => {
    const { g, p } = electric();
    expect(CARD_FX.Morpeko.kw).toEqual(['taunt']);
    give(g, p, 'Morpeko'); playNamed(g, p, 'Morpeko');
    expect(items(p)).toEqual(['Big Malasada']);
  });
  it('Yamper gives a random Badge 1 Mart item, whatever your badge, and 2 from a Shiny', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { g, p } = newGame(seed, 'Cynthia', ELEC); p.badge = 6;
      give(g, p, 'Yamper', { shiny: seed % 2 === 0 }); playNamed(g, p, 'Yamper');
      expect(items(p)).toHaveLength(seed % 2 === 0 ? 2 : 1);
      for (const n of items(p)) expect(item(n).badge).toBe(1);
    }
  });
  it('Pikachu gives a Cell Battery on its Debut, 2 from a Shiny', () => {
    const { g, p } = electric();
    give(g, p, 'Pikachu'); playNamed(g, p, 'Pikachu');
    expect(items(p)).toEqual(['Cell Battery']);
    give(g, p, 'Pikachu', { shiny: true }); playNamed(g, p, 'Pikachu');
    expect(items(p)).toHaveLength(3);
  });
  it('Tapu Koko grows in the hand for each Electric Pokémon you play: not itself, not on the field, not Boxed', () => {
    const { g, p } = electric();
    const z = give(g, p, 'Tapu Koko'), boxed = give(g, p, 'Tapu Koko', { boxed: g.turn + 1 }), s = give(g, p, 'Tapu Koko', { shiny: true });
    give(g, p, 'Pichu'); give(g, p, 'Machop');
    const base = stats(z);
    playNamed(g, p, 'Machop');
    expect(stats(z)).toEqual(base);
    playNamed(g, p, 'Pichu');
    expect(stats(z)).toEqual([base[0] + 6, base[1] + 6]);
    expect(stats(s)).toEqual([base[0] * 2 + 12, base[1] * 2 + 12]);
    expect(stats(boxed)).toEqual(base);
    const w = give(g, p, 'Tapu Koko');
    g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit === w));
    expect(stats(w)).toEqual(base); // Played itself: nothing.
    give(g, p, 'Pichu'); playNamed(g, p, 'Pichu');
    expect(stats(w)).toEqual(base); // On the field it doesn't grow.
    expect(z.atk).toBe(base[0] + 18); // Pichu, the Tapu Koko played, Pichu.
  });
  it('Electabuzz gains +2/+2 and a keyword at Rest', () => {
    const { g, p } = electric();
    const u = put(g, p, 'Electabuzz');
    g.endShop();
    expect(stats(u)).toEqual([card('Electabuzz').atk + 2, card('Electabuzz').hp + 2]);
    expect(kws(u)).toHaveLength(1);
  });
  it('Raikou gives a Pokémon in your hand +6/+6, +4/+4 more for each Mart item used this turn; a Shiny doubles it', () => {
    const { g, p } = electric();
    const a = give(g, p, 'Machop'), b = give(g, p, 'Pichu'), boxed = give(g, p, 'Sunkern', { boxed: g.turn + 1 });
    give(g, p, 'Raikou'); playNamed(g, p, 'Raikou');
    expect(p.pending[0]).toMatchObject({ kind: 'option' });
    expect(p.pending[0].kind === 'option' && p.pending[0].art?.map(x => x.uid)).toEqual([a.uid, b.uid]); // Boxed ones aren't offered.
    const was = stats(b);
    g.choose(0, 1);
    expect(stats(b)).toEqual([was[0] + 6, was[1] + 6]);
    expect(stats(a)).toEqual([card('Machop').atk, card('Machop').hp]);
    expect(stats(boxed)).toEqual([card('Sunkern').atk, card('Sunkern').hp]);
    const t = put(g, p, 'Sunkern');
    use(g, p, 'Potion', t); use(g, p, 'Potion', t);
    give(g, p, 'Raikou'); playNamed(g, p, 'Raikou');
    g.choose(0, 0);
    expect(stats(a)).toEqual([card('Machop').atk + 14, card('Machop').hp + 14]);
    use(g, p, 'Potion', t);
    give(g, p, 'Raikou', { shiny: true }); playNamed(g, p, 'Raikou');
    g.choose(0, 0);
    expect(a.atk).toBe(card('Machop').atk + 14 + 2 * 18);
  });
  it('Raikou with one Pokémon in the hand gives it the stats at once, with none does nothing, and the stats stay when it is played', () => {
    const { g, p } = electric();
    const raikou = give(g, p, 'Raikou');
    playNamed(g, p, 'Raikou');
    expect(p.pending).toHaveLength(0);
    expect(raikou.atk).toBe(card('Raikou').atk);
    const a = give(g, p, 'Machop');
    give(g, p, 'Raikou'); playNamed(g, p, 'Raikou');
    expect(p.pending).toHaveLength(0);
    expect(a.atk).toBe(card('Machop').atk + 6);
    playNamed(g, p, 'Machop');
    expect(p.board.find(u => u.uid === a.uid)!.atk).toBe(card('Machop').atk + 6);
  });
  it('Flaaffy gives the left-most Pokémon in your hand +9/+9 when you use a card on it, not on others', () => {
    const { g, p } = electric();
    const f = put(g, p, 'Flaaffy'), other = put(g, p, 'Machop');
    p.hand.push({ kind: 'item', item: 'Potion', id: 3000 });
    const first = give(g, p, 'Machop', { boxed: g.turn + 1 }), second = give(g, p, 'Pichu'), third = give(g, p, 'Elekid');
    use(g, p, 'Potion', other);
    expect(stats(second)).toEqual([2, 2]);
    use(g, p, 'Potion', f);
    expect(stats(second)).toEqual([2 + 9, 2 + 9]);
    expect(stats(first)).toEqual([card('Machop').atk, card('Machop').hp]); // Boxed.
    expect(stats(third)).toEqual([2, 2]);
    p.hand.push({ kind: 'gem', id: 3001 });
    g.play(0, p.hand.length - 1, { target: f.uid });
    expect(second.atk).toBe(2 + 18 + 0);
    const sh = put(g, p, 'Flaaffy', { shiny: true });
    use(g, p, 'Potion', sh);
    expect(second.atk).toBe(2 + 18 + 18);
  });
  it('Bellibolt gets a Badge 3 Mart item after every 3 Pokémon you play, not counting itself', () => {
    const { g, p } = electric();
    put(g, p, 'Bellibolt');
    for (let i = 0; i < 2; i++) { give(g, p, 'Machop'); playNamed(g, p, 'Machop'); }
    expect(items(p)).toHaveLength(0);
    give(g, p, 'Machop'); playNamed(g, p, 'Machop');
    expect(items(p)).toHaveLength(1);
    expect(item(items(p)[0]).badge).toBe(3);
    p.board = p.board.slice(0, 1);
    for (let i = 0; i < 3; i++) { give(g, p, 'Pichu'); playNamed(g, p, 'Pichu'); }
    expect(items(p)).toHaveLength(2);
    const b = give(g, p, 'Bellibolt'); g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit === b));
    expect(items(p)).toHaveLength(2); // Its own play doesn't count.
  });
  it('Boltund Discovers an Electric Pokémon if you have another Electric Pokémon', () => {
    const { g, p } = electric();
    give(g, p, 'Boltund'); playNamed(g, p, 'Boltund');
    expect(p.pending).toHaveLength(0);
    put(g, p, 'Pichu');
    give(g, p, 'Boltund'); playNamed(g, p, 'Boltund');
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    expect(pd.kind === 'discover' && pd.options.every(n => isType(n, 'Electric') && n !== 'Boltund')).toBe(true);
    g.choose(0, 0);
    expect(handCards(p)).toHaveLength(1);
    give(g, p, 'Boltund', { shiny: true }); playNamed(g, p, 'Boltund');
    expect(p.pending).toHaveLength(2);
  });
  it('Raichu gives your other Pokémon +3/+2, once more for each different keyword on your field', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Machop'), b = put(g, p, 'Machop');
    b.kw = ['taunt', 'shield']; a.kw = ['taunt'];
    give(g, p, 'Raichu'); playNamed(g, p, 'Raichu');
    // Taunt and Stalwart: 2 keywords, so 3 times.
    expect(stats(a)).toEqual([card('Machop').atk + 9, card('Machop').hp + 6]);
    const c = put(g, p, 'Machop'); c.kw = ['poisonous']; // A third keyword on the field.
    const before = stats(c);
    give(g, p, 'Raichu', { shiny: true }); playNamed(g, p, 'Raichu');
    expect(stats(c)).toEqual([before[0] + 6 * 4, before[1] + 4 * 4]); // Shiny: 4 times, with doubled numbers.
  });
  it('Ampharos gives your Electric Pokémon +4/+4 after you play a card of Badge 3 or lower: Pokémon, items, Gems, TMs and Presents', () => {
    const { g, p } = electric();
    const e = put(g, p, 'Ampharos'), f = put(g, p, 'Pichu'), m = put(g, p, 'Machop');
    const play = (name: string) => { give(g, p, name); playNamed(g, p, name); };
    play('Sunkern');
    expect(stats(f)).toEqual([2 + 4, 2 + 4]);
    expect(stats(e)).toEqual([3 + 4, 7 + 4]);
    expect(stats(m)).toEqual([card('Machop').atk, card('Machop').hp]);
    const bump = f.atk;
    play('Zubat'); // Badge 1 token.
    expect(f.atk).toBe(bump + 4);
    const before = f.atk;
    play('Regigigas'); // Badge 6.
    expect(f.atk).toBe(before);
    use(g, p, 'Exp. Candy XL'); // Badge 6.
    expect(f.atk).toBe(before + 4); // Its own +2 twice only.
    use(g, p, 'Potion', m);
    expect(f.atk).toBe(before + 4 + 4);
    p.hand.push({ kind: 'gem', id: 3100 });
    g.play(0, p.hand.length - 1, { target: m.uid });
    expect(f.atk).toBe(before + 4 + 8);
    p.hand.push({ kind: 'present', badge: 5, from: 'x', id: 3101 });
    g.play(0, p.hand.length - 1);
    expect(f.atk).toBe(before + 4 + 8);
    g.choose(0, 0);
    p.hand.push({ kind: 'present', badge: 2, from: 'x', id: 3102 });
    g.play(0, p.hand.length - 1);
    expect(f.atk).toBe(before + 4 + 12);
    g.choose(0, 0);
    p.hand.push({ kind: 'move', from: 'Totodile', m: 1, id: 3103 });
    g.play(0, p.hand.length - 1, { target: m.uid });
    expect(f.atk).toBe(before + 4 + 16);
  });
});

// ───────────── Electivire ─────────────
describe('Electivire', () => {
  const seen = (g: Game) => { const out: string[] = []; g.onTrigger = (_p, u, kind) => out.push(`${u.card}:${kind}`); return out; };
  it('triggers the Debut on its left, then the one on its right', () => {
    const { g, p } = electric();
    put(g, p, 'Mareep'); put(g, p, 'Electivire'); put(g, p, 'Pichu');
    const e = p.board[1];
    p.board.push(g.newUnit('Elekid'));
    p.board.splice(2, 0, p.board.pop()!); // Mareep, Electivire, Elekid, Pichu
    const out = seen(g);
    g.endShop();
    expect(out.filter(x => x.endsWith(':rest') || x.endsWith(':debut'))).toEqual(['Electivire:rest', 'Mareep:debut', 'Elekid:debut']);
    expect(e.hp).toBe(card('Electivire').hp + 2); // Mareep's Debut: +2 HP to its other Electric Pokémon.
    expect(kws(p.board[2])).toHaveLength(1);
    expect(p.board[3].hp).toBe(2 + 2);
    expect(p.pending).toHaveLength(0);
  });
  it('at either end of the row it has one neighbour', () => {
    const { g, p } = electric();
    put(g, p, 'Electivire'); put(g, p, 'Mareep'); put(g, p, 'Pichu');
    g.endShop();
    expect(p.board[2].hp).toBe(2 + 2);
    const x = electric();
    put(x.g, x.p, 'Pichu'); put(x.g, x.p, 'Mareep'); put(x.g, x.p, 'Electivire');
    x.g.endShop();
    expect(x.p.board[0].hp).toBe(2 + 2);
  });
  it('does not trigger a Pokémon two places away, or a neighbour with no Debut', () => {
    const { g, p } = electric();
    put(g, p, 'Mareep'); put(g, p, 'Sunkern'); put(g, p, 'Electivire'); put(g, p, 'Sunkern'); put(g, p, 'Mareep');
    const out = seen(g);
    g.endShop();
    expect(out.filter(x => x.endsWith(':debut'))).toEqual([]);
    expect(p.board.map(u => u.hp)).toEqual([card('Mareep').hp, card('Sunkern').hp, card('Electivire').hp, card('Sunkern').hp, card('Mareep').hp]);
  });
  it('Terapagos doubles the Debuts, Castform repeats the Rest, and a Shiny triggers each Debut twice', () => {
    for (const [extra, hp] of [['Terapagos', 4], ['Castform', 4]] as const) {
      const { g, p } = electric();
      put(g, p, 'Mareep'); const e = put(g, p, 'Electivire'); put(g, p, extra);
      g.endShop();
      expect(e.hp, extra).toBe(card('Electivire').hp + hp);
    }
    const { g, p } = electric();
    put(g, p, 'Mareep'); const e = put(g, p, 'Electivire', { shiny: true });
    g.endShop();
    expect(e.hp).toBe(card('Electivire').hp * 2 + 4);
  });
  it('the rest of the Rest still happens, in order, after it', () => {
    const { g, p } = electric();
    put(g, p, 'Mareep'); put(g, p, 'Electivire'); const b = put(g, p, 'Electabuzz');
    g.endShop();
    expect(b.atk).toBe(card('Electabuzz').atk + 2);
    expect(g.rested).toBe(true);
  });
  it('Raikou beside it picks a random Pokémon in the hand (never a Boxed one), with no choice left open, and the same one for the same seed', () => {
    const pick = (seed: number) => {
      const { g, p } = newGame(seed, 'Cynthia', ELEC); p.badge = 6;
      put(g, p, 'Raikou'); put(g, p, 'Electivire');
      const us = [give(g, p, 'Machop'), give(g, p, 'Pichu'), give(g, p, 'Elekid')], boxed = give(g, p, 'Sunkern', { boxed: g.turn + 1 });
      g.endShop();
      expect(p.pending).toHaveLength(0);
      expect(boxed.atk).toBe(card('Sunkern').atk);
      const grown = us.filter(u => u.atk > card(u.card).atk);
      expect(grown).toHaveLength(1);
      expect(grown[0].atk - card(grown[0].card).atk).toBe(6);
      return us.indexOf(grown[0]);
    };
    const picks = [1, 2, 3, 4, 5, 6, 7, 8].map(pick);
    expect(new Set(picks).size).toBeGreaterThan(1);
    expect(picks).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map(pick));
  });
  it('Boltund beside it takes a random one of the options it would offer; with a full hand nothing is lost', () => {
    const { g, p } = electric();
    put(g, p, 'Pichu'); put(g, p, 'Boltund'); put(g, p, 'Electivire');
    const total = (x: Game) => Object.entries(x.pool).reduce((a, [n, c]) => a + (isType(n, 'Electric') ? c : 0), 0); // Electric copies left in the pool.
    const was = total(g);
    g.endShop();
    expect(p.pending).toHaveLength(0);
    expect(handCards(p)).toHaveLength(1);
    expect(isType(handCards(p)[0].card, 'Electric')).toBe(true);
    const run = (seed: number) => { const x = newGame(seed, 'Cynthia', ELEC); x.p.badge = 6; put(x.g, x.p, 'Pichu'); put(x.g, x.p, 'Boltund'); put(x.g, x.p, 'Electivire'); x.g.endShop(); return handCards(x.p).map(u => u.card); };
    expect(run(4)).toEqual(run(4));
    expect(total(g)).toBe(was - 1);
    // A full hand: the Discover finds no room, and the copy goes back to the pool.
    const f = electric();
    put(f.g, f.p, 'Pichu'); put(f.g, f.p, 'Boltund'); put(f.g, f.p, 'Electivire');
    f.p.hand = Array.from({ length: RULES.handSize }, (_, i) => ({ kind: 'gem' as const, id: 9000 + i }));
    const all = total(f.g);
    f.g.endShop();
    expect(f.p.pending).toHaveLength(0);
    expect(f.p.hand).toHaveLength(RULES.handSize);
    expect(total(f.g)).toBe(all);
  });
  it('is not a Rest for the Choose One of its neighbours', () => {
    const { g, p } = electric();
    put(g, p, 'Mankey'); put(g, p, 'Electivire');
    g.endShop();
    expect(p.pending).toHaveLength(0);
  });
});

// ───────────── Audino ─────────────
describe('Audino', () => {
  it('triggers a friendly Electric Pokémon\'s Debut for ₽0, once a turn, and again once Shiny', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Audino'), pi = put(g, p, 'Pichu'); put(g, p, 'Mareep');
    expect(g.activate(0, a.uid).ok).toBe(true);
    expect(pi.hp).toBe(2 + 2);
    expect(p.gold).toBe(30);
    expect(g.activate(0, a.uid).ok).toBe(false);
    use(g, p, 'Shiny Charm', a);
    expect(g.activate(0, a.uid).ok).toBe(true);
    expect(pi.hp).toBe(2 + 2 + 4); // Shiny: twice.
  });
  it('triggers the one the player names, and only an Electric Pokémon with a Debut', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Audino'), m = put(g, p, 'Mareep'), e = put(g, p, 'Elekid'); put(g, p, 'Spinda');
    expect(g.activate(0, a.uid, p.board[3].uid).ok).toBe(true); // Spinda isn't Electric: a valid one is picked instead.
    expect(m.hp + e.hp + kws(e).length).toBeGreaterThan(card('Mareep').hp + card('Elekid').hp);
    p.turn = {};
    const hp = m.hp, k = kws(e).length;
    expect(g.activate(0, a.uid, e.uid).ok).toBe(true);
    expect(kws(e).length).toBe(k + 1);
    expect(m.hp).toBe(hp);
  });
  it('can\'t be used with no Electric Pokémon that has a Debut', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Audino'); put(g, p, 'Pichu'); put(g, p, 'Machop');
    expect(g.activateInfo(p, a)).toMatchObject({ usable: false });
    expect(g.activate(0, a.uid).ok).toBe(false);
  });
  it('lets the player choose Raikou\'s Pokémon and Boltund\'s Discover, as usual', () => {
    const { g, p } = electric();
    const a = put(g, p, 'Audino'), r = put(g, p, 'Raikou'), x = give(g, p, 'Machop'), y = give(g, p, 'Pichu');
    expect(g.activate(0, a.uid, r.uid).ok).toBe(true);
    expect(p.pending[0]).toMatchObject({ kind: 'option' });
    g.choose(0, 1);
    expect([x.atk, y.atk]).toEqual([card('Machop').atk, 2 + 6]);
    const q = electric();
    const a2 = put(q.g, q.p, 'Audino'), b = put(q.g, q.p, 'Boltund'); put(q.g, q.p, 'Pichu');
    expect(q.g.activate(0, a2.uid, b.uid).ok).toBe(true);
    expect(q.p.pending[0].kind).toBe('discover');
    q.g.choose(0, 2);
    expect(handCards(q.p)).toHaveLength(1);
  });
  it('is a step of the journal that replays', () => {
    const setup = (g: Game) => {
      const p = g.players[0];
      put(g, p, 'Audino'); put(g, p, 'Raikou'); put(g, p, 'Pichu');
      give(g, p, 'Machop'); give(g, p, 'Elekid');
      return p;
    };
    const run = () => { const j = Journal.start(11, 'You'); j.act(['trainer', j.game.offers[0].find(n => TRAINERS.find(t => t.name === n)!.kind !== 'start')!]); /* Taunie skips this turn. */ j.act(['open']); const p = setup(j.game); return { j, p }; };
    const a = run();
    const steps: Step[] = [['activate', a.p.board[0].uid, a.p.board[1].uid], ['choose', 1], ['activate', a.p.board[0].uid, null]];
    a.j.act(steps[0] as never); expect(a.p.pending).toHaveLength(1);
    a.j.act(steps[1] as never); expect(a.p.pending).toHaveLength(0);
    expect(a.j.act(steps[2] as never).ok).toBe(false); // Once a turn.
    const stored = JSON.parse(JSON.stringify(a.j.steps)) as Step[];
    const b = run();
    for (const s of stored.slice(2)) apply(b.j.game, s);
    expect(checksum(b.j.game)).toBe(checksum(a.j.game));
    expect(handCards(b.p).map(u => [u.card, u.atk, u.hp])).toEqual(handCards(a.p).map(u => [u.card, u.atk, u.hp]));
  });
});

// ───────────── trainers ─────────────
describe('Elesa', () => {
  it('after every 5 sales, items included, gets a random Electric Pokémon at your badge or lower', () => {
    const { g, p } = newGame(1, 'Elesa', ELEC);
    p.badge = 2;
    for (let i = 0; i < 4; i++) g.sell(0, put(g, p, 'Sunkern').uid);
    expect(handCards(p)).toHaveLength(0);
    expect(g.highway(p)).toBe(4);
    const t = put(g, p, 'Sunkern'); put(g, p, 'Machop');
    use(g, p, 'Baton Pass', t);
    const got = handCards(p);
    expect(got).toHaveLength(1);
    expect(isType(got[0].card, 'Electric') && card(got[0].card).badge <= 2).toBe(true);
    expect(g.highway(p)).toBe(0);
    for (let i = 0; i < 5; i++) g.sell(0, put(g, p, 'Sunkern').uid);
    expect(handCards(p)).toHaveLength(2);
  });
  it('is shown as a passive: a counter that goes round, and only Elesa uses it', () => {
    const { g, p } = newGame(1, 'Cynthia', ELEC);
    for (let i = 0; i < 5; i++) g.sell(0, put(g, p, 'Sunkern').uid);
    expect(handCards(p)).toHaveLength(0);
  });
});

describe('Iono', () => {
  const setup = () => {
    const x = newGame(1, 'Iono', ELEC);
    x.p.badge = 3; x.p.shop = ['Machop', 'Pichu', 'Sunkern'].map((n, i) => { x.g.pool[n]--; return { card: n, atk: 0, hp: 0, frozen: i === 0, id: 7000 + i }; });
    return x;
  };
  it('opens on turn 4, costs ₽0, and is used once a turn', () => {
    const { g, p } = setup();
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Opens on turn 4', cost: 0, needsSlot: true, pokemonOnly: true });
    g.turn = 4;
    expect(g.skillInfo(p).usable).toBe(true);
    expect(g.useSkill(0, undefined, undefined, 7001).ok).toBe(true);
    g.choose(0, 0);
    expect(g.useSkill(0, undefined, undefined, 7002).ok).toBe(false);
    expect(p.gold).toBe(3);
  });
  it('asking whether it can be used draws nothing from the rng, so a saved game replays the same', () => {
    const { g, p } = setup();
    g.turn = 4;
    const before = checksum(g), next = g.rng.int(1000000);
    const x = setup(); x.g.turn = 4;
    for (let i = 0; i < 5; i++) x.g.skillInfo(x.p);
    expect(checksum(x.g)).toBe(before);
    expect(x.g.rng.int(1000000)).toBe(next);
    expect(p.shop).toHaveLength(3);
  });
  it('replaces the chosen Mart Pokémon with the Electric one Discovered, and the first goes back to the pool', () => {
    const { g, p } = setup();
    g.turn = 4;
    const before = g.pool.Machop;
    expect(g.useSkill(0, undefined, undefined, 7000).ok).toBe(true);
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    const options = pd.kind === 'discover' ? pd.options : [];
    expect(options.length).toBe(3);
    expect(options.every(n => isType(n, 'Electric') && card(n).badge <= 3)).toBe(true);
    const had = g.pool[options[1]];
    g.choose(0, 1);
    expect(p.shop.map(s => s?.card)).toEqual([options[1], 'Pichu', 'Sunkern']);
    expect(p.shop[0]!.frozen).toBe(true);
    expect(g.pool.Machop).toBe(before + 1);
    expect(g.pool[options[1]]).toBe(had - 1);
    expect(p.hand).toHaveLength(0);
  });
  it('with no slot named, replaces a random Mart Pokémon; replays through the journal', () => {
    let seed = 1;
    for (; seed < 800; seed++) {
      const x = new Game(gameOptions(seed, 'You'));
      if (x.offers[0].includes('Iono') && x.rotation.includes('Electric')) break;
    }
    const j = Journal.start(seed, 'You');
    j.act(['trainer', 'Iono']); j.act(['open']);
    const g = j.game, p = g.players[0];
    while (g.turn < RULES.streamerTurn) { j.act(['endShop']); j.fight(); j.act(['open']); }
    expect(g.skillInfo(p).usable).toBe(true);
    const slot = p.shop.find(Boolean)!;
    expect(j.act(['skill', null, null, slot.id]).ok).toBe(true);
    expect(p.pending[0].kind).toBe('discover');
    expect(j.act(['choose', 2]).ok).toBe(true);
    const r = Journal.replay(seed, 'You', JSON.parse(JSON.stringify(j.steps)) as Step[]);
    expect(checksum(r.game)).toBe(checksum(g));
    expect(r.game.players[0].shop.map(s => s?.card)).toEqual(p.shop.map(s => s?.card));
    expect(p.shop.some(s => s?.id === slot.id)).toBe(false);
  });
});

// ───────────── items ─────────────
describe('Electric items', () => {
  it('Cell Battery gives a Pokémon +2/+2 and your Electric Pokémon +2/+2, in the Mart too', () => {
    const { g, p } = electric();
    const e = put(g, p, 'Pichu'), m = put(g, p, 'Machop');
    use(g, p, 'Cell Battery', m);
    expect([stats(e), stats(m)]).toEqual([[4, 4], [card('Machop').atk + 2, card('Machop').hp + 2]]);
    use(g, p, 'Cell Battery', e);
    expect(stats(e)).toEqual([2 + 2 + 4, 2 + 2 + 4]);
    p.shop = [{ card: 'Machop', atk: 0, hp: 0, frozen: false, id: 7100 }];
    use(g, p, 'Cell Battery', undefined, { mart: 7100 });
    expect(p.shop[0]).toMatchObject({ atk: 2, hp: 2 });
    expect(e.atk).toBe(2 + 2 + 4 + 2);
  });
  it('Electric Memory gets a random Electric Pokémon and a copy of it', () => {
    const { g, p } = electric();
    use(g, p, 'Electric Memory');
    const got = handCards(p);
    expect(got).toHaveLength(2);
    expect(got[0].card).toBe(got[1].card);
    expect(isType(got[0].card, 'Electric')).toBe(true);
  });
  it('are Electric items at Badge 4, and the old Cell Battery (Rest: gain +2/+2) is gone', () => {
    expect([item('Cell Battery'), item('Electric Memory')].map(i => [i.type, i.badge, i.cost])).toEqual([['Electric', 4, 2], ['Electric', 4, 4]]);
    expect(Object.keys(TAUGHT_FX)).not.toContain('rest+2/+2');
  });
});

// ───────────── the lobby ─────────────
describe('the lobby', () => {
  it('draws Electric into some lobbies, and Audino is in the pool only with it', () => {
    const withElectric = [...Array(40).keys()].map(s => new Game({ seed: s + 1, humans: 1 })).filter(x => x.rotation.includes('Electric'));
    expect(withElectric.length).toBeGreaterThan(0);
    for (const x of withElectric) expect(x.lobbyCards()).toContain('Audino');
    const without = new Game({ seed: 1, humans: 1, rotation: ['Fire', 'Water', 'Grass', 'Fighting', 'Dark'] });
    expect(without.lobbyCards()).not.toContain('Audino');
    expect(without.lobbyCards().some(n => isType(n, 'Electric'))).toBe(false);
  });
});

// ───────────── the AI (docs/ai-plan.md, Electric): its three builds, the hand, the field order, and its trainers ─────────────
/** The AI player with this field and hand (taken from the pool), at Badge 4 with no ₽ and an empty Mart. */
function setup(field: string[], hand: string[] = [], o: { trainer?: string; gold?: number; badge?: number } = {}) {
  const { g, p } = newGame(1, o.trainer ?? 'Cynthia', ELEC);
  p.human = false;
  p.badge = o.badge ?? 4;
  p.gold = o.gold ?? 0;
  p.shop = []; p.itemShop = [];
  for (const n of field) put(g, p, n);
  for (const n of hand) { g.pool[n]--; p.hand.push({ kind: 'unit', unit: g.newUnit(n, { copies: { [n]: 1 } }) }); }
  return { g, p };
}
const fieldNames = (p: Player) => p.board.map(u => u.card);
const inHand = (g: Game, p: Player) => g.handUnits(p).map(u => u.card);
const SIX = ['Regigigas', 'Kyogre', 'Suicune', 'Spectrier', 'Yveltal', 'Ho-Oh'];

describe('Electric builds', () => {
  it('has the three builds, with real core cards', () => {
    expect(BUILDS.filter(b => b.type === 'Electric').map(b => b.id)).toEqual(['handbuff', 'debuts', 'apm']);
  });
  it('commits to hand buffing with a summoner, a reader and a buff, and wants whichever is missing', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree']);
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['handbuff', false]); // All 3 slots (user, 2026-12-22).
    const ref = setup([]);
    expect(cardScore(g, p, 'Raikou')).toBeGreaterThan(cardScore(ref.g, ref.p, 'Raikou') + 5);
    put(g, p, 'Flaaffy');
    expect(planOf(g, p)?.done).toBe(true);
    expect(cardScore(g, p, 'Raikou')).toBeLessThan(cardScore(setup(['Luxio', 'Xurkitree']).g, p, 'Raikou') + 1);
  });
  it('commits to end-of-turn Debuts with Electivire and Raichu', () => {
    const { g, p } = setup(['Electivire', 'Raichu']);
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['debuts', true]);
  });
  it('commits to cycling with Bellibolt and Ampharos, and counts the earlier stages', () => {
    const { g, p } = setup(['Flaaffy', 'Tadbulb']);
    const part = buildStates(p.board).find(s => s.build.id === 'apm')!;
    expect([part.done, part.progress > 0]).toEqual([false, true]);
    put(g, p, 'Ampharos'); put(g, p, 'Bellibolt');
    expect(planOf(g, p)?.done).toBe(false); // 4 other Electric Pokémon, for Ampharos to grow.
    put(g, p, 'Electabuzz');
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['apm', true]);
  });
  describe('with Ampharos on an Electric field', () => {
    const amped = (first = 'Ampharos') => setup([first, 'Pikachu', 'Electabuzz', 'Flaaffy', 'Boltund', 'Mareep']);
    it('buys cheap items first, whatever they do: each one grows every Electric Pokémon', () => {
      const { g, p } = amped();
      p.gold = 1; p.itemShop = [{ item: 'Poffin', frozen: false, id: 901 }];
      aiTurn(g, p);
      expect(p.board.find(u => u.card === 'Boltund')!.atk).toBe(card('Boltund').atk + 4);
    });
    it('buys Ampharos before it uses the cards in its hand, so they count', () => {
      const { g, p } = amped('Machamp');
      g.turn = 11; // Cynthia's skill would take ₽1 on turns 1 to 3.
      p.gold = 3; p.shop = [{ card: 'Ampharos', atk: 0, hp: 0, frozen: false, id: 900 }];
      p.hand.push({ kind: 'item', item: 'Poffin', id: 902 });
      aiTurn(g, p);
      expect(fieldNames(p)).toContain('Ampharos');
      expect(p.board.find(u => u.card === 'Boltund')!.atk).toBe(card('Boltund').atk + 4);
    });
    it('plays Shinx instead of keeping it in the hand', () => {
      const kept = (first: string) => { const { g, p } = setup([first, 'Luxio', 'Electabuzz', 'Flaaffy', 'Boltund'], ['Shinx']); aiTurn(g, p); return inHand(g, p).includes('Shinx'); };
      expect([kept('Machamp'), kept('Ampharos')]).toEqual([true, false]);
    });
  });
});

describe('Electric hand build', () => {
  it('keeps Shinx and Tapu Koko in the hand, plays the rest, and leaves the slot for the Shinx copy', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree', 'Machop', 'Gastly'], ['Shinx', 'Tapu Koko', 'Pichu', 'Elekid']);
    aiTurn(g, p);
    expect(inHand(g, p).sort()).toEqual(['Shinx', 'Tapu Koko']);
    expect(fieldNames(p)).toContain('Pichu');
    expect(fieldNames(p)).toContain('Elekid');
    expect(p.board.length).toBe(6); // Slot 7 is free for the summon.
    const z = g.handUnits(p).find(u => u.card === 'Tapu Koko')!;
    expect(z.atk).toBe(card('Tapu Koko').atk + 12); // It saw both Electric Pokémon played.
  });
  it("keeps big Pokémon for the readers: they aren't put into the slot or cycled", () => {
    const { g, p } = setup(['Xurkitree', 'Luxray', 'Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh'], ['Bulbasaur']);
    const u = p.hand[0] as { unit: { atk: number; hp: number } };
    u.unit.atk = 8; u.unit.hp = 7; // Big enough to keep, too weak to replace anyone.
    aiTurn(g, p);
    expect(p.board.length).toBe(6);
    expect(inHand(g, p)).toEqual(['Bulbasaur']);
  });
  it('fills the slot with a spare worth more than the summon, and keeps Shinx in the hand', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree', 'Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh'], ['Shinx', 'Bulbasaur']);
    const d = p.hand[1] as { unit: { atk: number; hp: number } };
    d.unit.atk = 7; d.unit.hp = 6; // 13 against Shinx's 6: the Pokémon is the better body.
    aiTurn(g, p);
    expect(inHand(g, p)).toEqual(['Shinx']);
    expect(p.board.length).toBe(7);
  });
  it("doesn't hold Tapu Koko in a hand nothing reads, even leaning toward the build", () => {
    const { g, p } = setup(['Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh', 'Spectrier'], ['Tapu Koko']);
    aiTurn(g, p);
    expect(fieldNames(p)).toContain('Tapu Koko');
    const lean = setup(['Flaaffy', 'Pincurchin', 'Kyogre', 'Suicune', 'Yveltal'], ['Tapu Koko']); // Pincurchin summons from the hand: a reader.
    aiTurn(lean.g, lean.p);
    expect(inHand(lean.g, lean.p)).toEqual(['Tapu Koko']);
  });
  it('plays a kept Pokémon when the field is thin', () => {
    const { g, p } = setup(['Xurkitree'], ['Shinx', 'Tapu Koko']);
    aiTurn(g, p);
    expect(fieldNames(p).sort()).toEqual(['Shinx', 'Tapu Koko', 'Xurkitree']);
  });
  it('never fills the hand: with it nearly full, nothing is kept, and the ₽ still buys', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree'], ['Shinx', 'Tapu Koko', 'Regigigas', 'Kyogre', 'Suicune', 'Spectrier', 'Yveltal', 'Ho-Oh', 'Machop']);
    p.gold = 4;
    g.pool.Sunkern--;
    p.shop = [{ card: 'Sunkern', atk: 1, hp: 1, frozen: false, id: 7001 }];
    expect(p.hand.length).toBe(9);
    aiTurn(g, p);
    expect(p.board.length).toBeGreaterThan(5);
    expect(p.hand.length).toBeLessThan(RULES.handSize);
    expect(p.gold).toBeLessThan(4); // The Mart was open to it.
  });
  it('plays Mart items before a Raikou, which then gives the hand +4/+4 more for each', () => {
    const run = (items: number) => {
      const { g, p } = setup(['Luxio', 'Machop', 'Gastly', 'Sunkern'], ['Raikou', 'Shinx']);
      for (let i = 0; i < items; i++) p.hand.push({ kind: 'item', item: 'Potion', id: 9000 + i });
      aiTurn(g, p);
      expect(fieldNames(p)).toContain('Raikou');
      return g.handUnits(p).find(u => u.card === 'Shinx')!.atk - card('Shinx').atk;
    };
    expect(run(0)).toBe(6);
    expect(run(2)).toBe(14);
  });
  it('uses an item on Flaaffy, so the hand gets +9/+9', () => {
    const { g, p } = setup(['Flaaffy', 'Luxio', 'Regigigas', 'Kyogre', 'Suicune'], ['Shinx']);
    p.hand.push({ kind: 'item', item: 'Potion', id: 9000 });
    aiTurn(g, p);
    expect(g.handUnits(p).find(u => u.card === 'Shinx')!.atk).toBe(card('Shinx').atk + 9);
  });
});

describe('Electric timing', () => {
  it('plays its Electric Pokémon before Tapu Koko, which grows in the hand', () => {
    const { g, p } = setup(['Machop', 'Gastly', 'Sunkern'], ['Tapu Koko', 'Pichu', 'Elekid']);
    aiTurn(g, p);
    const z = p.board.find(u => u.card === 'Tapu Koko')!;
    expect(z.atk).toBe(card('Tapu Koko').atk + 12);
  });
  it('cycles cheap cards with Ampharos on the field, so every Electric Pokémon grows', () => {
    const play = (first: string) => {
      const { g, p } = setup([first, 'Pikachu', 'Electabuzz', 'Flaaffy', 'Luxio', 'Mareep'], ['Machop', 'Sunkern']);
      aiTurn(g, p);
      return p.board.find(u => u.card === 'Pikachu')!.atk;
    };
    expect(play('Ampharos')).toBe(card('Pikachu').atk + 8); // Two cheap cards played, +4 each.
    expect(play('Regigigas')).toBe(card('Pikachu').atk);
  });
  it('cycles Pichu and Tadbulb: sells one for the next, and the Runaway fires', () => {
    const { g, p } = setup(SIX, ['Pichu', 'Tadbulb']);
    const before = new Set([...p.board, ...g.handUnits(p)].map(u => u.uid));
    aiTurn(g, p);
    expect(p.log.some(l => l.includes('Sold Pichu'))).toBe(true);
    expect([...p.board, ...g.handUnits(p)].some(u => !before.has(u.uid) && isType(u.card, 'Electric'))).toBe(true); // Pichu's gift.
  });
  it('sells a Pichu for the cheap card that follows it and counts the sale for Elesa when it completes her counter', () => {
    const run = (sales: number) => {
      const { g, p } = setup(SIX, ['Machop', 'Sunkern'], { trainer: 'Elesa' });
      p.counters.highway = sales;
      aiTurn(g, p);
      return p;
    };
    const due = run(RULES.highwaySells - 1), idle = run(0);
    expect(due.log.some(l => l.includes('Sold '))).toBe(true);
    expect(due.log.some(l => l.includes('Highway Star: got'))).toBe(true);
    expect(idle.log.some(l => l.includes('Sold '))).toBe(false); // Nothing to gain: a plain card isn't cycled.
  });
});

describe('Electric field order', () => {
  it("puts the two best Debuts beside Electivire, and Taunt still last", () => {
    const { g, p } = setup(['Machop', 'Electivire', 'Gastly', 'Raichu', 'Boltund', 'Elekid']);
    aiTurn(g, p);
    const order = fieldNames(p), at = order.indexOf('Electivire');
    expect(new Set([order[at - 1], order[at + 1]])).toEqual(new Set(['Raichu', 'Boltund']));
    expect(order.at(-1)).toBe('Gastly');
    expect(order[0]).toBe('Machop'); // Charge first.
  });
  it('puts a single Debut beside it, and leaves the field alone with none', () => {
    const one = setup(['Electivire', 'Machop', 'Sunkern', 'Raichu']);
    aiTurn(one.g, one.p);
    const o = fieldNames(one.p), at = o.indexOf('Electivire');
    expect([o[at - 1], o[at + 1]]).toContain('Raichu');
    const none = setup(['Machop', 'Electivire', 'Sunkern']);
    aiTurn(none.g, none.p);
    expect(fieldNames(none.p).sort()).toEqual(['Electivire', 'Machop', 'Sunkern']);
  });
});

describe('Audino', () => {
  it("activates for the Debut worth most to repeat, and uses what it gives", () => {
    const { g, p } = setup(['Audino', 'Machop', 'Mareep', 'Raichu']);
    aiTurn(g, p);
    const a = p.board.find(u => u.card === 'Audino')!;
    expect(p.turn[`activated${a.uid}`]).toBe(1);
    expect(p.board.find(u => u.card === 'Machop')!.atk).toBe(card('Machop').atk + 3); // Raichu's +3/+2, not Mareep's HP.
    expect(p.pending).toHaveLength(0);
  });
  it("answers the Discover of a Boltund it triggers, and plays the Pokémon it finds", () => {
    const { g, p } = setup(['Audino', 'Boltund', 'Pichu']);
    aiTurn(g, p);
    expect(p.pending).toHaveLength(0);
    expect(p.board.length + g.handUnits(p).length).toBe(4);
    expect(p.board.filter(u => !['Audino', 'Boltund', 'Pichu'].includes(u.card)).every(u => isType(u.card, 'Electric'))).toBe(true);
  });
  it("answers Raikou's question with a Pokémon in the hand it keeps", () => {
    const { g, p } = setup(['Audino', 'Raikou', 'Luxio', 'Kyogre', 'Suicune'], ['Shinx']);
    aiTurn(g, p);
    expect(p.pending).toHaveLength(0);
    expect(g.handUnits(p).find(u => u.card === 'Shinx')!.atk).toBeGreaterThanOrEqual(card('Shinx').atk + 6);
  });
});

describe('Iono', () => {
  const mart = (g: Game, p: Player, ...cards: string[]) => {
    p.shop = cards.map((n, i) => { g.pool[n]--; return { card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i }; });
  };
  it('turns the worst Pokémon in the Mart into an Electric one on turn 4', () => {
    const { g, p } = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    g.turn = 4;
    mart(g, p, 'Sunkern', 'Regigigas', 'Kyogre');
    aiTurn(g, p);
    expect(p.skillUses).toBe(1);
    expect(p.shop.map(s => s?.card).slice(1)).toEqual(['Regigigas', 'Kyogre']); // The two it wanted stay.
    expect(isType(p.shop[0]!.card, 'Electric')).toBe(true);
  });
  it("leaves a Mart that is already good, and waits for turn 4", () => {
    const good = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    good.g.turn = 4;
    mart(good.g, good.p, 'Regigigas', 'Kyogre', 'Suicune');
    aiTurn(good.g, good.p);
    expect(good.p.skillUses).toBe(0);
    const early = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    mart(early.g, early.p, 'Sunkern');
    aiTurn(early.g, early.p);
    expect(early.p.skillUses).toBe(0);
  });
});

describe('Electric AI is deterministic', () => {
  it('plays the same turns from the same seed, with Electric in the lobby', () => {
    const run = () => {
      const g = new Game({ seed: 11, humans: 0, rotation: ELEC });
      for (const p of g.players) if (!p.trainer) g.pickTrainer(p.id, g.offers[p.id][0] ?? g.freeTrainers()[0]);
      for (let i = 0; i < 8 && g.phase === 'recruit'; i++) g.endTurn(aiTurn);
      return g;
    };
    const a = run(), b = run();
    expect(checksum(a)).toBe(checksum(b));
    expect(a.players.every(p => p.pending.length === 0)).toBe(true);
    expect(unitScore(a.players[0], a.players[0].board[0] ?? a.newUnit('Machop'), a)).toBe(unitScore(b.players[0], b.players[0].board[0] ?? b.newUnit('Machop'), b));
  });
});
