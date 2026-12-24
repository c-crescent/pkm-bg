/** Steel (docs/types-bg.md, Steel): Magnet Pull, Stalwart lost in combat, Durant's count, and Porygon. */
import { describe, expect, it } from 'vitest';
import { aiTurn, cardScore, planOf, unitScore } from '../../src/core/ai';
import { buildStates } from '../../src/core/ai-builds';
import { Combat, type CombatSide, type Owner } from '../../src/core/combat';
import { CARDS, card } from '../../src/core/data';
import { Rng } from '../../src/core/rng';
import type { Unit } from '../../src/core/types';
import { itemExtra, unitKeywords } from '../../src/core/units';
import { STEEL, give, newGame, playNamed, put, settle, side, stats, unit, use } from '../helpers';

const game = (badge = 6) => { const t = newGame(1, 'Cynthia', STEEL); t.p.badge = badge; return t; };
/** What the owner of a side was given in combat. */
function owned() {
  const items: string[] = [], pokemon: unknown[] = [], bonus: [number, number][] = [], cards: [string, number, number][] = [];
  const owner: Owner = {
    hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, itemBonus: (a, h) => { bonus.push([a, h]); }, martBuff() {}, cardBuff: (n, a, h) => { cards.push([n, a, h]); },
    addItem: n => { items.push(n); }, addCard() {}, addMove() {}, randomItem() {}, randomPokemon: f => { pokemon.push(f); return undefined; }, lobby: () => [],
  };
  return { owner, items, pokemon, bonus, cards };
}
const combat = (mine: Unit[], foes: Unit[], extra: Partial<CombatSide> = {}) => new Combat([side(mine, extra), side(foes)], new Rng(1), { record: true });
/** A body with no text. */
const body = (atk: number, hp: number, o: Parameters<typeof unit>[1] = {}) => unit('Sunkern', { atk, hp, ...o });
const names = (us: { card: string }[]) => us.map(u => u.card);

describe('Steel: the roster', () => {
  it('has 21 Mart cards at 2-3-4-5-4-3, Ferroseed and Dhelmise included, and Klink', () => {
    const steel = CARDS.filter(c => c.types.includes('Steel') && !c.clay && c.badge <= 6 && !c.token);
    expect([1, 2, 3, 4, 5, 6].map(b => steel.filter(c => c.badge === b).length)).toEqual([2, 3, 4, 5, 4, 3]);
    expect(card('Klink').evolutions).toEqual([{ to: 'Klang', method: 'triple' }]);
  });
  it('Porygon and Steel cards are in the pool only with Steel in the lobby', () => {
    expect(['Porygon', 'Klang'].map(n => n in game().g.pool)).toEqual([true, true]);
    expect(['Porygon', 'Klang', 'Klink'].map(n => n in newGame().g.pool)).toEqual([false, false, false]);
  });
  it('merges onto Steel only, Ferroseed and Dhelmise included', () => {
    const { g, p } = game();
    put(g, p, 'Klang'); put(g, p, 'Dhelmise'); put(g, p, 'Bulbasaur');
    expect(names(g.magnetTargets(p, g.newUnit('Beldum')))).toEqual(['Klang', 'Dhelmise']);
  });
});

describe('Steel: your turn', () => {
  it('Magnemite and Klefki work from the Pokémon they joined', () => {
    const { g, p } = game();
    const k = put(g, p, 'Klang');
    for (const n of ['Magnemite', 'Klefki']) { give(g, p, n); playNamed(g, p, n, { target: k.uid }); }
    expect(stats(k)).toEqual([1 + 2 + 3, 1 + 2 + 3]);
    g.runTrigger(p, k, 'rest');
    expect(k.hp).toBe(7);
    const gold = p.gold;
    g.runTrigger(p, k, 'anticipation');
    expect(p.gold).toBe(gold + 1);
  });
  it('Beldum brings Stalwart and Taunt', () => {
    const { g, p } = game();
    const m = put(g, p, 'Magnemite');
    give(g, p, 'Beldum'); playNamed(g, p, 'Beldum', { target: m.uid });
    expect(unitKeywords(m).sort()).toEqual(['shield', 'taunt']);
  });
  it('Magnezone gives Mart items +1/+1 on the field and once merged, +2/+2 when Shiny', () => {
    const { g, p } = game();
    const k = put(g, p, 'Klang');
    expect(itemExtra(p)).toEqual([0, 0]);
    put(g, p, 'Magnezone', { shiny: true });
    give(g, p, 'Magnezone'); playNamed(g, p, 'Magnezone', { target: k.uid });
    expect(itemExtra(p)).toEqual([3, 3]);
  });
  it('Tinkatink gives +3/+1 to a Steel Pokémon you play, or to the one it merges onto, and to no other', () => {
    const { g, p } = game();
    put(g, p, 'Tinkatink');
    const k = put(g, p, 'Klang');
    for (const n of ['Durant', 'Bulbasaur', 'Tinkatink']) { give(g, p, n); playNamed(g, p, n); }
    const by = (n: string) => stats(p.board.filter(u => u.card === n).at(-1)!);
    expect([by('Durant'), by('Bulbasaur'), by('Tinkatink')]).toEqual([[6, 5], stats(g.newUnit('Bulbasaur')), [6, 2]]);
    p.board = p.board.slice(0, 2);
    give(g, p, 'Beldum'); playNamed(g, p, 'Beldum', { target: k.uid });
    expect(stats(k)).toEqual([1 + 2 + 3, 1 + 4 + 1]);
  });
  it('Tinkaton gives your Pokémon +5/+5 for each Magnet Pull, +10/+10 when Shiny', () => {
    const { g, p } = game();
    const t = put(g, p, 'Tinkaton'), s = put(g, p, 'Tinkaton', { shiny: true });
    give(g, p, 'Magnemite'); playNamed(g, p, 'Magnemite', { target: t.uid });
    expect([stats(t), stats(s)]).toEqual([[5 + 2 + 15, 5 + 2 + 15], [10 + 15, 10 + 15]]);
    give(g, p, 'Magnemite'); playNamed(g, p, 'Magnemite'); // Played on its own: no Magnet Pull.
    expect(stats(s)).toEqual([25, 25]);
  });
  it('Registeel gives +4/+5 for each card merged onto a Pokémon', () => {
    const { g, p } = game();
    const r = put(g, p, 'Registeel'), k = put(g, p, 'Klang');
    for (let i = 0; i < 2; i++) { give(g, p, 'Magnemite'); playNamed(g, p, 'Magnemite', { target: k.uid }); }
    const [a, h] = stats(k);
    g.runTrigger(p, r, 'rest');
    expect([stats(k), stats(r)]).toEqual([[a + 8, h + 10], [4, 5]]);
  });
  it('Orthworm Discovers a card with Magnet Pull onto the Steel Pokémon you chose, two when Shiny', () => {
    for (const shiny of [false, true]) {
      const { g, p } = game(3);
      put(g, p, 'Klang'); put(g, p, 'Bulbasaur');
      const k = put(g, p, 'Klang');
      give(g, p, 'Orthworm', { shiny });
      playNamed(g, p, 'Orthworm', { target: k.uid });
      const all = p.pending.flatMap(x => (x.kind === 'discover' ? x.options : []));
      for (const n of all) expect(['Magnemite', 'Beldum', 'Magneton', 'Klefki', 'Ferroseed', 'Dhelmise']).toContain(n);
      settle(g);
      expect(k.magnets?.length).toBe(shiny ? 2 : 1);
      expect(p.board[0].magnets).toBeUndefined();
    }
  });
  it('Orthworm does nothing with no other Steel Pokémon', () => {
    const { g, p } = game();
    put(g, p, 'Bulbasaur');
    give(g, p, 'Orthworm'); playNamed(g, p, 'Orthworm');
    expect(p.pending).toEqual([]);
  });
  it('Metagross uses Metal Coat for each item used on it, with the extra item stats, and it is no item you used', () => {
    const { g, p } = game();
    const m = put(g, p, 'Metagross'), k = put(g, p, 'Klang'), b = put(g, p, 'Bulbasaur');
    p.itemBonus = [1, 0];
    use(g, p, 'Potion', m); // +2/+2 and the extra Atk, then Metal Coat +4/+2 and the extra Atk.
    expect([stats(m), stats(k), stats(b)]).toEqual([[4 + 3 + 5, 8 + 2 + 2], [1 + 5, 1 + 2], stats(g.newUnit('Bulbasaur'))]);
    expect(p.counters.martUsed).toBe(1);
    use(g, p, 'Potion', k);
    expect(m.atk).toBe(12);
  });
});

describe('Steel: Durant', () => {
  const play = (g: ReturnType<typeof game>['g'], p: ReturnType<typeof game>['p'], n = 1) => { for (let i = 0; i < n; i++) { g.addCard(p, 'Durant'); playNamed(g, p, 'Durant'); } };
  it('has +4/+2 for each other one summoned, on the field, in the hand, in the Mart and in the ones to come', () => {
    const { g, p } = game();
    const d = put(g, p, 'Durant');
    d.prog.summoned = 1;
    p.cardBuff = { Durant: [4, 2] };
    p.shop = [{ card: 'Durant', atk: 4, hp: 2, frozen: false, id: 7000 }];
    const boxed = g.newUnit('Durant', { bonus: [4, 2] });
    p.hand.push({ kind: 'unit', unit: boxed, boxed: 99 }, { kind: 'unit', unit: g.newUnit('Durant', { bonus: [4, 2] }) });
    g.play(0, 1); // It doesn't count itself.
    expect(p.pending).toEqual([]);
    expect(p.board.map(stats)).toEqual([[7, 6], [7, 6]]);
    expect([stats(boxed), p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([[11, 8], 8, 4]);
  });
  it('keeps the count through a triple, a sale, and Shiny', () => {
    const { g, p } = game();
    play(g, p, 2);
    expect(p.board.map(stats)).toEqual([[7, 6], [7, 6]]);
    g.addCard(p, 'Durant'); // The third: they become a Shiny, 2 summoned so far.
    const s = p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))[0];
    expect([s.shiny, ...stats(s)]).toEqual([true, 6 + 2 * 8, 8 + 2 * 4]);
    playNamed(g, p, 'Durant');
    expect(stats(p.board[0])).toEqual([22, 16]); // Itself doesn't count.
    expect(p.cardBuff.Durant).toEqual([12, 6]);
  });
  it('a buffed one keeps its buffs, no more and no less, in a triple', () => {
    const { g, p } = game();
    play(g, p, 2);
    p.board[1].atk += 10;
    g.addCard(p, 'Durant');
    const s = p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))[0];
    expect(stats(s)).toEqual([22 + 10, 16]);
  });
  it('Shiny Charm doubles the bonus it has', () => {
    const { g, p } = game();
    play(g, p, 2);
    g.makeShiny(p, p.board[0]);
    expect(stats(p.board[0])).toEqual([14, 12]);
  });
  it("Lyra's copy counts as another one", () => {
    const { g, p } = newGame(1, 'Lyra', STEEL);
    p.gold = 10;
    play(g, p);
    expect(g.useSkill(0, p.board[0].uid).ok).toBe(true);
    expect(p.board.map(stats)).toEqual([[7, 6], [7, 6]]);
  });
  it('Magneton summons one in combat, that makes the others bigger for good', () => {
    const o = owned(), d = unit('Durant');
    const c = combat([unit('Magneton', { atk: 0, hp: 1, kw: ['taunt'] }), d], [body(1, 500)], { owner: o.owner, cardBuff: { Durant: [4, 2] } });
    c.run();
    const f = c.frames.find(x => x.ev.t === 'summon')!;
    const after = c.frames[c.frames.indexOf(f) + 1].boards[0].filter(u => u.card === 'Durant').map(u => [u.atk, u.hp]);
    expect(after).toEqual([[7, 6], [7, 6]]);
    expect(o.cards).toEqual([['Durant', 4, 2]]);
  });
  it('a Shiny Magneton merged onto a plain Pokémon summons a Shiny Durant', () => {
    const k = unit('Klang', { atk: 0, hp: 1, kw: [] });
    k.lost = ['shield'];
    k.magnets = [{ card: 'Magneton', shiny: true }];
    const c = combat([k], [body(1, 50)]);
    c.run();
    expect(c.frames.filter(f => f.ev.t === 'summon').map(f => f.boards[0].map(u => [u.card, u.shiny]))[1]).toContainEqual(['Durant', true]);
  });
});

describe('Steel: combat', () => {
  it('Klang leaves a Klink, Shiny from a Shiny', () => {
    for (const shiny of [false, true]) {
      const c = combat([unit('Klang', { shiny, atk: 0, hp: 1 })], [body(1, 50)]);
      c.run();
      const u = c.frames.find(f => f.ev.t === 'summon')!.boards[0][0];
      expect([u.card, u.atk, u.hp, u.shiny]).toEqual(['Klink', shiny ? 2 : 1, shiny ? 2 : 1, shiny]);
    }
  });
  it('Klinklang summons one Durant once there is room, with its own keywords', () => {
    const k = unit('Klinklang', { atk: 0, hp: 500, kw: ['shield', 'taunt'] });
    const c = combat([k, ...Array.from({ length: 6 }, () => body(0, 1))], [body(1, 100), body(1, 100)]);
    c.run();
    const s = c.frames.filter(f => f.ev.t === 'summon');
    expect(s).toHaveLength(1);
    expect(c.frames.findIndex(f => f.ev.t === 'faint')).toBeGreaterThan(-1);
    const d = s[0].boards[0].find(u => u.card === 'Durant')!;
    expect(d.kw).toContain('taunt');
    expect(d.kw.includes('shield')).toBe(s[0].boards[0].find(u => u.card === 'Klinklang')!.kw.includes('shield')); // What it has at that moment.
  });
  it('Klinklang with room from the start acts at once', () => {
    const c = combat([unit('Klinklang', { kw: ['doubleAttack'], shiny: true })], [body(0, 1)]);
    c.run();
    const d = c.frames[1].boards[0][1];
    expect([d.card, d.shiny, d.atk, d.hp, d.kw]).toEqual(['Durant', true, 6, 8, ['doubleAttack']]);
  });
  it('Varoom gets a Metal Coat; Revavroom and Metang get cards with Magnet Pull', () => {
    const o = owned();
    combat([unit('Varoom', { atk: 0, shiny: true }), unit('Revavroom', { atk: 0, hp: 1 })], [body(1, 500)], { owner: o.owner }).run();
    expect(o.items).toEqual(['Metal Coat', 'Metal Coat']);
    expect(o.pokemon).toMatchObject([{ magnet: true }]);
    const o2 = owned();
    const c = combat([unit('Metang')], [body(0, 9)], { owner: o2.owner });
    c.run();
    expect(o2.pokemon).toHaveLength(c.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).length); // One for each attack.
    expect(o2.pokemon.length).toBeGreaterThan(0);
  });
  it('Zacian and Tinkatuff react once for each Stalwart lost, their own too, after the damage', () => {
    const o = owned();
    const z = unit('Zacian', { atk: 1, hp: 100, kw: ['shield'] }), t = unit('Tinkatuff', { atk: 0, hp: 100 });
    t.prog.lvl = 2;
    const c = combat([z, t], [body(3, 2, { kw: ['taunt'] })], { owner: o.owner });
    c.run();
    expect(o.bonus).toEqual([[2, 0]]);
    // The foe took Zacian's 1 Atk in that attack: the +3/+3 came after it.
    const hit = c.frames.find(f => f.ev.t === 'damage' && f.ev.uid !== z.uid && f.ev.uid !== t.uid)!;
    expect(hit.ev).toMatchObject({ amount: 1 });
    expect(c.boards[0].map(u => u.atk)).toEqual([4, 3]);
  });
  it('an enemy losing Stalwart sets nothing off', () => {
    const o = owned();
    combat([unit('Zacian')], [body(0, 1, { kw: ['shield'] })], { owner: o.owner }).run();
    expect(o.bonus).toEqual([]);
  });
  it('Tinkatuff improves for good after each Magnet Pull', () => {
    const { g, p } = game();
    const t = put(g, p, 'Tinkatuff');
    give(g, p, 'Beldum'); playNamed(g, p, 'Beldum', { target: t.uid });
    expect(t.prog.lvl).toBe(1);
  });
  it('Zamazenta gives another Pokémon Stalwart before the damage of each attack on it, 2 when Shiny', () => {
    for (const shiny of [false, true]) {
      const z = unit('Zamazenta', { shiny, atk: 100 });
      const c = combat([z, body(0, 5), body(0, 5)], [body(1, 1, { kw: ['cleave'] }), body(0, 1), body(0, 1), body(0, 1)]);
      c.run();
      const at = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.to === z.uid);
      expect(c.frames[at].boards[0].filter(u => u.kw.includes('shield')).length).toBe(shiny ? 2 : 1);
      expect(c.frames[at].boards[0][0].kw).not.toContain('shield');
    }
  });
  it('Zamazenta ignores attacks on others', () => {
    const c = combat([unit('Zamazenta', { atk: 0, hp: 1000 }), unit('Sunkern', { atk: 0, hp: 1, kw: ['taunt'] })], [body(1, 1)]);
    c.pickTarget = side => c.living((1 - side) as 0 | 1).at(-1); // Always the Sunkern while it stands.
    c.run();
    const first = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.side === 1);
    expect(c.frames.slice(0, first + 1).some(f => f.boards[0].some(u => u.kw.includes('shield')))).toBe(false);
  });
  it('Porygon brings back plain copies of the first 2 Steel Pokémon that fainted, 4 when Shiny', () => {
    for (const shiny of [false, true]) {
      const fallen = [unit('Durant', { atk: 0, hp: 1, shiny: true }), body(0, 1), unit('Klang', { atk: 0, hp: 1 }), unit('Tinkatink', { atk: 0, hp: 1 })];
      fallen[2].lost = ['shield'];
      const p = unit('Porygon', { atk: 0, hp: 1, shiny });
      const c = combat([...fallen, p], [body(1, 1000)]);
      const order = [...fallen.map(u => u.uid), p.uid];
      c.pickTarget = side => { const l = c.living((1 - side) as 0 | 1); return side === 0 ? l[0] : l.find(u => u.uid === order.find(x => l.some(y => y.uid === x))) ?? l[0]; };
      c.run();
      const back = c.frames.filter(f => f.ev.t === 'summon' && 'by' in f.ev && f.ev.by === p.uid);
      const last = back.at(-1)!.boards[0].filter(u => u.uid < 0);
      expect(back).toHaveLength(shiny ? 4 : 2);
      expect(last.some(u => u.card === 'Durant' && !u.shiny)).toBe(true);
    }
  });
});

describe('Steel: the bots', () => {
  /** A computer player's turn with this field and hand, at Badge 6 with no ₽. */
  const turn = (field: string[], hand: string[], item?: string) => {
    const { g, p } = game();
    p.human = false; p.gold = 0; p.badgeCost = 99; p.shop = []; p.itemShop = []; p.hand = []; g.turn = 10;
    for (const n of field) put(g, p, n);
    for (const n of hand) give(g, p, n);
    if (item) p.hand.push({ kind: 'item', item, id: 901 });
    aiTurn(g, p);
    return { g, p };
  };
  it('merge early with Tinkaton or Registeel on the field, and keep the body otherwise', () => {
    const { p } = turn(['Tinkaton', 'Registeel', 'Metang', 'Tinkatink'], ['Magnemite']);
    expect(p.board.map(u => u.card).sort()).toEqual(['Metang', 'Registeel', 'Tinkatink', 'Tinkaton']);
    expect(p.board.flatMap(u => u.magnets ?? [])).toHaveLength(1);
    expect(turn(['Klang', 'Durant', 'Varoom'], ['Magnemite']).p.board).toHaveLength(4);
  });
  it('put Beldum on a Pokémon without Stalwart', () => {
    const { p } = turn(['Metagross', 'Registeel', 'Metang', 'Varoom'], ['Beldum']);
    expect(p.board.find(u => u.magnets)?.card).toBe('Registeel');
  });
  it('value the text of merged cards: the same body is worth more with it, and more again beside Registeel', () => {
    const { g, p } = game();
    g.turn = 10;
    const plain = put(g, p, 'Klang'), host = put(g, p, 'Klang');
    for (const n of ['Klefki', 'Magneton', 'Magnezone']) {
      host.magnets = [{ card: n, shiny: false }];
      expect(unitScore(p, host, g), n).toBeGreaterThan(unitScore(p, plain, g));
    }
    const before = unitScore(p, host, g) - unitScore(p, plain, g);
    put(g, p, 'Registeel');
    expect(unitScore(p, host, g) - unitScore(p, plain, g)).toBeGreaterThan(before + 9);
  });
  it('merge without selling the Pokémon in slot 7', () => {
    const { p } = turn(['Tinkaton', 'Metang', 'Klang', 'Klang', 'Beldum', 'Varoom', 'Tinkatink'], ['Klefki', 'Magneton']);
    expect(p.board).toHaveLength(7);
    expect(p.board.flatMap(u => u.magnets ?? [])).toHaveLength(2);
  });
  it('dig for cards to merge once Tinkaton is out, and buy them before anything else', () => {
    const { g, p } = game();
    p.human = false; p.gold = 7; p.badge = 5; p.badgeCost = 99; p.hand = []; g.turn = 10; p.itemShop = [];
    for (const n of ['Tinkaton', 'Metang', 'Klang', 'Klang', 'Varoom', 'Beldum']) put(g, p, n);
    p.shop = ['Charizard', 'Klefki', 'Magnemite'].map((n, i) => ({ ...p.shop[0]!, id: 9000 + i, card: n, atk: 0, hp: 0 }));
    aiTurn(g, p);
    const merged = p.board.flatMap(u => u.magnets ?? []).map(x => x.card);
    expect(merged).toContain('Klefki');
    expect(merged).toContain('Magnemite');
    expect(p.board.some(u => u.card === 'Charizard')).toBe(false);
  });
  it('merge after the turn\'s Pokémon are played, so Tinkaton grows them too', () => {
    const { p } = turn(['Tinkaton', 'Metang', 'Klang', 'Varoom'], ['Klefki', 'Durant']);
    const d = p.board.find(u => u.card === 'Durant')!;
    expect(stats(d)).toEqual([3 + 5, 4 + 5]);
  });
  it('start on Magnetize with two Tinkatuff, or one and two cards with Magnet Pull', () => {
    const lean = (...field: string[]) => { const { g } = game(); return buildStates(field.map(n => g.newUnit(n))).find(s => s.build.id === 'magnets')!.progress; };
    expect(lean('Tinkatuff', 'Tinkatuff', 'Klang')).toBeGreaterThanOrEqual(0.5);
    expect(lean('Tinkatuff', 'Klefki', 'Magnemite')).toBeGreaterThanOrEqual(0.5);
    expect(lean('Tinkatuff', 'Klang')).toBeLessThan(0.5);
  });
  it('use items on Metagross', () => {
    const { p } = turn(['Metagross', 'Metang', 'Varoom', 'Regigigas'], [], 'Potion');
    expect(stats(p.board.find(u => u.card === 'Metang')!)).toEqual([4 + 4, 6 + 2]);
  });
  it('lean to the build their cards make', () => {
    const lead = (...field: string[]) => { const { g, p } = game(); for (const n of field) put(g, p, n); return planOf(g, p)?.build.id; };
    expect(lead('Metagross', 'Zacian', 'Metang', 'Varoom', 'Beldum')).toBe('metalcoat');
    expect(lead('Tinkaton', 'Registeel', 'Revavroom')).toBe('magnets');
    expect(lead('Durant', 'Durant', 'Magneton')).toBe('durant');
  });
  describe('Metagross', () => {
    it('count Pokémon with Stalwart of any type, merged or their own, and Steel ones', () => {
      const done = (...field: string[]) => { const { g, p } = game(); for (const n of field) put(g, p, n); return planOf(g, p)?.build.id === 'metalcoat' && planOf(g, p)!.done; };
      expect(done('Metagross', 'Minior', 'Dratini')).toBe(true);
      expect(done('Metagross', 'Durant', 'Tinkatink')).toBe(true);
      expect(done('Metagross', 'Bulbasaur', 'Machamp')).toBe(false);
      const { g, p } = game();
      put(g, p, 'Metagross'); put(g, p, 'Dratini'); put(g, p, 'Bulbasaur').kw.push('shield');
      expect(planOf(g, p)).toMatchObject({ build: { id: 'metalcoat' }, done: true });
    });
    it('value a Pokémon with Stalwart more beside it, and more again the bigger the Metal Coats', () => {
      const worth = (field: string[], bonus: number) => { const { g, p } = game(); for (const n of [...field, 'Klang', 'Varoom']) put(g, p, n); p.itemBonus = [bonus, 0]; return cardScore(g, p, 'Minior'); };
      expect(worth(['Metagross'], 0)).toBeGreaterThan(worth(['Regigigas'], 0) + 10);
      expect(worth(['Metagross'], 3)).toBeGreaterThan(worth(['Metagross'], 0));
    });
    it('put Beldum on a Pokémon without Stalwart, on a small field too', () => {
      const { p } = turn(['Metagross', 'Tinkaton', 'Varoom'], ['Beldum']);
      expect(p.board.find(u => u.card === 'Tinkaton')!.magnets?.map(m => m.card)).toEqual(['Beldum']);
    });
  });
  describe('Durant', () => {
    const merged = (g: ReturnType<typeof game>['g'], p: ReturnType<typeof game>['p'], onto: string, card: string) => { const u = put(g, p, onto); u.magnets = [{ card, shiny: false }]; return u; };
    it('count a Magneton merged onto a Pokémon as a core card', () => {
      const { g, p } = game();
      put(g, p, 'Durant'); put(g, p, 'Durant');
      expect(planOf(g, p)).toMatchObject({ build: { id: 'durant' }, done: false });
      p.board[1].magnets = [{ card: 'Magneton', shiny: false }];
      expect(planOf(g, p)).toMatchObject({ build: { id: 'durant' }, done: true });
    });
    it('value Magneton, Klinklang and Porygon more, the bigger Durants have grown', () => {
      const at = (n: number, name: string) => { const { g, p } = game(); put(g, p, 'Durant'); put(g, p, 'Durant'); p.cardBuff = { Durant: [4 * n, 2 * n] }; return cardScore(g, p, name); };
      for (const n of ['Magneton', 'Klinklang', 'Porygon']) expect(at(8, n), n).toBeGreaterThan(at(2, n) + 10);
    });
    it('put Porygon behind the Steel Pokémon it brings back', () => {
      const { p } = turn(['Porygon', 'Durant', 'Durant', 'Magneton', 'Klinklang'], []);
      expect(p.board[4].card).toBe('Porygon');
    });
    it('put Dhelmise, for its Sturdy, on the Pokémon with Magneton', () => {
      const { g, p } = game();
      p.human = false; p.gold = 0; p.badgeCost = 99; p.shop = []; p.itemShop = []; p.hand = []; g.turn = 10;
      for (const n of ['Klinklang', 'Porygon', 'Machamp', 'Machamp', 'Durant']) put(g, p, n);
      p.board[4].atk += 20;
      const host = merged(g, p, 'Durant', 'Magneton');
      give(g, p, 'Dhelmise');
      aiTurn(g, p);
      expect(host.magnets?.map(m => m.card)).toEqual(['Magneton', 'Dhelmise']);
    });
    it('keep three Magneton as a Shiny one: a Magnezone summons no Durant', () => {
      const { g, p } = game();
      p.human = false; p.gold = 0; p.badgeCost = 99; p.shop = []; p.itemShop = []; p.hand = []; g.turn = 6;
      for (const n of ['Durant', 'Durant', 'Magneton', 'Magneton']) put(g, p, n);
      g.addCard(p, 'Magneton');
      aiTurn(g, p);
      expect([...p.board, ...g.handUnits(p)].filter(u => u.card === 'Magneton' || u.card === 'Magnezone').map(u => [u.card, u.shiny])).toEqual([['Magneton', true]]);
    });
    it('reroll for their own cards before buying anything else', () => {
      const { g, p } = game(4);
      p.human = false; p.gold = 10; p.badgeCost = 99; p.hand = []; p.itemShop = []; g.turn = 10;
      for (const n of ['Durant', 'Klinklang', 'Magneton', 'Porygon', 'Machamp', 'Machamp', 'Machamp']) { const u = put(g, p, n); u.atk += 30; u.hp += 30; u.shiny = n === 'Machamp'; }
      const calls: string[] = [], { buy, reroll } = g;
      g.buy = function (id, i) { const n = p.shop[i]?.card ?? '', gold = p.gold, r = buy.call(this, id, i); if (r.ok && this === g) calls.push(`${n} at ${gold}`); return r; };
      g.reroll = function (id) { if (this === g) calls.push('reroll'); return reroll.call(this, id); };
      p.shop = [{ card: 'Snorlax', atk: 0, hp: 0, frozen: false, id: 7001 }];
      aiTurn(g, p);
      expect(calls[0]).toBe('reroll');
    });
  });
});
