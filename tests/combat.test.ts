/** Core combat (GDD §6.1): the fight, keywords, triggers, Gems and cards added to the hand. */
import { describe, expect, it } from 'vitest';
import { Combat, type Owner, simulate } from '../src/core/combat';
import { Rng } from '../src/core/rng';
import type { HandCard } from '../src/core/types';
import { side, unit } from './helpers';

const run = (a: ReturnType<typeof unit>[], b: ReturnType<typeof unit>[], seed = 1, ea = {}, eb = {}) =>
  new Combat([side(a, ea), side(b, eb)], new Rng(seed), { record: true });
/** A text-less Pokémon. */
const blank = (atk: number, hp: number, kw: ReturnType<typeof unit>['kw'] = []) => unit('Sunkern', { atk, hp, kw });
const punch = (atk = 50, hp = 100) => blank(atk, hp);
const texts = (c: Combat) => c.frames.map(f => f.text);
const count = (c: Combat, t: string) => texts(c).filter(x => x.includes(t)).length;
const owner = (o: Partial<Owner> = {}): Owner => ({
  hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, itemBonus() {}, martBuff() {}, cardBuff() {},
  addItem() {}, addCard() {}, addMove() {}, randomItem() {}, randomPokemon: () => undefined, lobby: () => [], ...o,
});

describe('combat core (GDD §6.1)', () => {
  it('deals simultaneous damage and makes both faint', () => {
    const r = run([blank(3, 3)], [blank(3, 3)]).run();
    expect(r.winner).toBeNull();
    expect(r.damage).toBe(0);
  });
  it('gives the side with more Pokémon the first attack', () => {
    const r = run([blank(1, 1), blank(1, 1)], [blank(1, 1)]).run();
    const firstAttack = r.frames.find(f => f.ev.t === 'attack')!;
    expect(firstAttack.ev.t === 'attack' && firstAttack.ev.side).toBe(0);
  });
  it('computes player damage as badge + surviving badges', () => {
    const r = simulate(side([unit('Reshiram', { atk: 50, hp: 50 }), unit('Totodile')], { badge: 4 }), side([blank(1, 1)]), 3);
    expect(r.winner).toBe(0);
    expect(r.damage).toBe(4 + 6 + 1);
  });
  it('has no type chart: Water deals Fire its plain Atk', () => {
    const c = run([unit('Totodile', { atk: 2, hp: 50 })], [unit('Charmander', { atk: 0, hp: 3 })]);
    c.run();
    expect(c.frames.find(f => f.ev.t === 'damage')!.ev).toMatchObject({ amount: 2 });
    expect(count(c, 'super effective')).toBe(0);
  });
  it('lets a 0-Atk Pokémon attack and take counter-damage without dealing any', () => {
    expect(run([blank(0, 5)], [blank(1, 5)]).run().winner).toBe(1);
  });
  it('stops endless fights and calls them a draw', () => {
    expect(run([blank(0, 5)], [blank(0, 5)]).run().winner).toBeNull();
  });
  it('is deterministic for a seed', () => {
    const mk = () => [unit('Houndoom'), unit('Machamp'), unit('Charizard'), unit('Volcarona')];
    const mk2 = () => [unit('Gengar'), unit('Kangaskhan'), unit('Golduck'), unit('Ferrothorn')];
    const a = simulate(side(mk()), side(mk2()), 42, { record: true });
    const b = simulate(side(mk()), side(mk2()), 42, { record: true });
    expect(a.frames.map(f => f.text)).toEqual(b.frames.map(f => f.text));
  });
});

describe('keywords', () => {
  it('Stalwart negates the first damage', () => {
    const r = run([blank(1, 1, ['shield'])], [blank(5, 2)]).run();
    expect(r.frames.some(f => f.ev.t === 'shield')).toBe(true);
  });
  it('Toxic makes the first damaged Pokémon faint, then is used up', () => {
    const c = run([blank(1, 50, ['poisonous'])], [blank(1, 50), blank(1, 50)]);
    c.run();
    expect(count(c, 'Toxic makes')).toBe(1);
  });
  it('Toxic does not break through Stalwart', () => {
    const c = run([blank(1, 50, ['poisonous'])], [blank(0, 50, ['shield'])]);
    c.run();
    expect(count(c, 'Toxic makes')).toBe(1);
  });
  it('Sturdy returns once with 1 HP and restores Toxic', () => {
    const r = run([blank(1, 1, ['poisonous', 'revive'])], [blank(5, 100), blank(5, 100)]).run();
    expect(r.frames.filter(f => f.ev.t === 'revive').length).toBe(1);
    expect(r.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(2);
  });
  it('Spread neighbours take the same damage and do not hit back', () => {
    const t = blank(0, 100, ['taunt']), l = blank(0, 100), r = blank(0, 100);
    const c = run([blank(3, 100, ['cleave'])], [l, t, r]);
    c.run();
    const ours = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.side === 0);
    const first = (uid: number) => c.frames.slice(ours).find(f => f.ev.t === 'damage' && f.ev.uid === uid)!.ev;
    for (const u of [l, t, r]) expect(first(u.uid)).toMatchObject({ amount: 3 });
  });
  it('Double Hit attacks twice', () => {
    const r = run([blank(1, 100, ['doubleAttack']), blank(0, 100)], [blank(0, 2)]).run();
    expect(r.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).length).toBe(2);
    expect(r.winner).toBe(0);
  });
  it('Resilient halves attack damage, rounded up, only when attacked', () => {
    const d = unit('Darumaka', { atk: 1, hp: 50 });
    const c = run([blank(5, 50)], [d]);
    c.run();
    const hits = c.frames.filter(f => f.ev.t === 'damage' && f.ev.uid === d.uid).map(f => (f.ev as { amount: number }).amount);
    expect(hits).toContain(3); // attacked by 5
    expect(hits).toContain(5); // hit back when it attacks
  });
});

describe('triggers', () => {
  it('Ditto makes Aftermath trigger an extra time', () => {
    const c = run([unit('Houndour', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Ditto', { atk: 0, hp: 500 })], [punch(1)]);
    c.run();
    expect(count(c, 'Houndour: Aftermath')).toBe(2);
    expect(c.frames.filter(f => f.ev.t === 'summon').length).toBe(4);
  });
  it('Retaliate (3) triggers after every 3 friendly Pokémon faint, and lasts', () => {
    const k = unit('Kangaskhan', { atk: 0, hp: 900 }), n = blank(0, 900);
    const c = run([blank(0, 1, ['taunt']), blank(0, 1, ['taunt']), blank(0, 1, ['taunt']), k, n], [punch(5, 900)], 1, { owner: owner() });
    c.run();
    expect(count(c, 'Kangaskhan: Retaliate')).toBe(1);
    expect(n.hp).toBe(900 + 2); // a permanent buff reaches the field
  });
  it('Alolan Rattata: one knocked out gives every Rattata +4/+2, wherever they are', () => {
    const buffs: [string, number, number][] = [];
    const a = unit('Alolan Rattata', { atk: 0, hp: 1, kw: ['taunt'] }), b = unit('Alolan Rattata', { atk: 0, hp: 50 });
    const c = run([a, b], [punch(1, 900)], 1, { owner: owner({ cardBuff: (n, x, y) => { buffs.push([n, x, y]); } }) });
    c.run();
    expect(buffs[0]).toEqual(['Alolan Rattata', 4, 2]);
    expect(c.frames.some(f => f.boards[0].length === 1 && f.boards[0][0].uid === b.uid && f.boards[0][0].atk === 4)).toBe(true);
  });
  it('Alolan Rattata: a Shiny one gets +8/+4 for each one knocked out', () => {
    const a = unit('Alolan Rattata', { atk: 0, hp: 1, kw: ['taunt'] }), b = unit('Alolan Rattata', { atk: 0, hp: 50, shiny: true });
    const c = run([a, b], [punch(1, 900)], 1, { owner: owner() });
    c.run();
    expect(c.frames.some(f => f.boards[0].length === 1 && f.boards[0][0].uid === b.uid && f.boards[0][0].atk === 8)).toBe(true);
  });
  it('Spectrier: a summon that finds the field full gives your Pokémon +3/+2 permanently', () => {
    const g = unit('Spectrier', { atk: 0, hp: 900 });
    const c = run([unit('Houndour', { atk: 0, hp: 1, kw: ['taunt'] }), g, ...Array.from({ length: 5 }, () => blank(0, 900))], [punch(1, 9000)], 1, { owner: owner() });
    c.run();
    expect(g.atk).toBe(3); // one Zubat fits, the second finds the field full
  });
  it('Doublade: a full summon gives the friend with the most HP +12/+12', () => {
    const big = blank(0, 999);
    const c = run([unit('Houndour', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Doublade', { atk: 0, hp: 50 }), big, ...Array.from({ length: 4 }, () => blank(0, 60))], [punch(1, 9000)]);
    c.run();
    const b = c.frames.find(f => f.text.includes('Doublade') && f.ev.t !== 'attack' && f.boards[0].some(u => u.uid === big.uid && u.hp > 999));
    expect(b).toBeTruthy();
  });
  it('Silvally strips Taunt, Sturdy and Resilient from its target before hitting it', () => {
    const wall = () => blank(0, 3, ['taunt', 'revive', 'resilient']);
    // A second Pokémon gives Silvally's side the first attack.
    const c = run([unit('Silvally', { atk: 4, hp: 50 }), blank(0, 50)], [wall()]);
    const r = c.run();
    expect(count(c, 'loses Taunt and Sturdy and Resilient')).toBe(1);
    expect(r.frames.filter(f => f.ev.t === 'revive').length).toBe(0);
    expect(r.winner).toBe(0);
    // Without Silvally's Charge the same wall comes back once.
    const r2 = run([blank(4, 50), blank(0, 50)], [wall()]).run();
    expect(r2.frames.filter(f => f.ev.t === 'revive').length).toBe(1);
  });
  it('Gengar: after a friend comes back with Sturdy, the right-most Dark gains its Atk', () => {
    const c = run([unit('Gastly', { atk: 3, hp: 1 }), unit('Gengar', { atk: 0, hp: 500 })], [punch(5, 900)]);
    c.run();
    const i = c.frames.findIndex(f => f.ev.t === 'revive');
    expect(i).toBeGreaterThan(0);
    const gengar = c.frames.slice(i).find(f => f.boards[0].find(u => u.card === 'Gengar')!.atk > 0)!.boards[0].find(u => u.card === 'Gengar')!;
    expect(gengar.atk).toBe(3);
  });
  it('Bouffalant takes down the Pokémon that knocked it out, through Stalwart', () => {
    const c = run([unit('Bouffalant', { atk: 0, hp: 1 })], [blank(50, 999, ['shield'])]);
    expect(c.run().winner).toBeNull();
    const uid = (card: string) => c.frames[0].boards.flat().find(u => u.card === card)!.uid;
    const i = c.frames.findIndex(f => f.ev.t === 'destroy'), ev = c.frames[i].ev;
    expect(ev).toMatchObject({ t: 'destroy', by: uid('Bouffalant') }); // So the screen can link the two.
    expect(c.frames.slice(0, i).some(f => f.ev.t === 'faint' && f.ev.uid === uid('Bouffalant'))).toBe(true);
  });
  it('Darmanitan grows when another Fire friend deals damage, Volcarona when any Fire friend does', () => {
    const d = unit('Darmanitan', { atk: 0, hp: 500 });
    const c = run([unit('Charmander', { atk: 1, hp: 500 }), d, unit('Volcarona', { atk: 0, hp: 500 })], [punch(0, 2)], 1, { owner: owner() });
    c.run();
    expect(d.atk).toBeGreaterThanOrEqual(2);
    expect(count(c, 'Volcarona')).toBeGreaterThan(0);
  });
  it('Darmanitan ignores damage from friends that are not Fire, and its own', () => {
    for (const [friendAtk, ownAtk] of [[1, 0], [0, 1]]) {
      const d = unit('Darmanitan', { atk: ownAtk, hp: 500 });
      const c = run([blank(friendAtk, 500), d], [punch(0, 2)], 1, { owner: owner() });
      c.run();
      expect(c.frames.some(f => f.ev.t === 'damage')).toBe(true);
      expect(d.atk).toBe(ownAtk);
    }
  });
  it('Volcarona buffs everyone but the Fire Pokémon that dealt the damage, itself included', () => {
    const fire = unit('Charmander', { atk: 1, hp: 500 }), normal = blank(0, 500), v = unit('Volcarona', { atk: 0, hp: 500 });
    const c = run([fire, normal, v], [punch(0, 2)]);
    c.run();
    const first = c.frames.find(f => f.boards[0].some(u => u.uid === v.uid && u.atk > 0))!;
    const atk = (u: { uid: number }) => first.boards[0].find(x => x.uid === u.uid)!.atk;
    expect([atk(fire), atk(normal), atk(v)]).toEqual([1, 2, 2]);
  });
  it('Kartana deals its excess damage to a neighbour of the target', () => {
    const l = blank(0, 100), t = blank(0, 1, ['taunt']), r = blank(0, 100);
    const c = run([unit('Kartana', { atk: 10, hp: 100 })], [l, t, r]);
    c.run();
    const hurt = c.frames.filter(f => f.ev.t === 'damage' && (f.ev.uid === l.uid || f.ev.uid === r.uid)).map(f => (f.ev as { amount: number }).amount);
    expect(hurt).toContain(9);
  });
  it('Blacephalon spares only friendly Fire Pokémon', () => {
    const fire = unit('Charmander', { atk: 0, hp: 50 }), other = blank(0, 50), foe = blank(5, 50), foeFire = unit('Charmander', { atk: 0, hp: 50 });
    const c = run([unit('Blacephalon', { atk: 0, hp: 1 }), fire, other], [foe, foeFire]);
    c.boards[0][0].kw.add('taunt');
    c.run();
    const hit = (u: { uid: number }) => c.frames.some(f => f.ev.t === 'damage' && f.ev.uid === u.uid && (f.ev as { amount: number }).amount === 2);
    expect([hit(fire), hit(other), hit(foe), hit(foeFire)]).toEqual([false, true, true, true]);
  });
  it('Wishiwashi reads the count of cards used this game', () => {
    const w = unit('Totodile', { atk: 0, hp: 500 });
    const c = run([unit('Wishiwashi', { atk: 0, hp: 1, kw: ['taunt'] }), w], [punch(5, 900)], 1, { counters: { used: 6 } });
    c.run();
    const i = c.frames.findIndex(f => f.text.includes('Wishiwashi: Aftermath'));
    expect(c.frames.slice(i).find(f => f.boards[0][0]?.atk)!.boards[0][0].atk).toBe(2 * 3);
  });
  it('Greninja casts Echoed Voice on a Water friend as it attacks, 3 times a combat', () => {
    const counters: Record<string, number> = {};
    const c = run([unit('Totodile', { atk: 0, hp: 900 }), unit('Greninja', { atk: 0, hp: 900 })], [punch(0, 900)], 1, { counters });
    c.run();
    expect(counters.deepBlues).toBe(3);
  });
  it('Kyogre repeats the Echoed Voice Greninja casts', () => {
    const counters: Record<string, number> = {};
    const c = run([unit('Totodile', { atk: 0, hp: 900 }), unit('Greninja', { atk: 0, hp: 900 }), unit('Kyogre', { atk: 0, hp: 900 })], [punch(0, 900)], 1, { counters });
    c.run();
    expect(counters.deepBlues).toBe(6);
  });
  it('Kyogre repeats the TM Quaxwell uses on itself', () => {
    const atk = (extra: string) => {
      const c = run([unit('Quaxwell', { atk: 0, hp: 100 }), unit(extra, { atk: 0, hp: 100 })], [punch(0, 900)], 1, { owner: owner({ lobby: () => ['Totodile'] }) });
      c.run();
      return c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][0].atk;
    };
    expect(atk('Sunkern')).toBe(2);
    expect(atk('Kyogre')).toBe(4);
  });
});

describe('Gems', () => {
  it('Charge uses Gems at their current value for this combat, without changing the board', () => {
    const p = unit('Machop', { atk: 2, hp: 100 });
    const c = run([p], [punch(0, 5)], 1, { gemBonus: [1, 2] });
    c.run();
    expect(c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][0]).toMatchObject({ atk: 4, hp: 103 });
    expect([p.atk, p.hp]).toEqual([2, 100]);
  });
  it('Primeape uses 4 Gems on itself for good', () => {
    const p = unit('Primeape', { atk: 1, hp: 100 });
    run([p], [punch(0, 900)], 1, { owner: owner() }).run();
    expect(p.atk).toBeGreaterThanOrEqual(1 + 4);
  });
  it('Toxicroak doubles combat Gems, Kyogre repeats them', () => {
    const atk = (extra: string) => {
      const c = run([unit('Machop', { atk: 0, hp: 100 }), unit(extra, { atk: 0, hp: 100 })], [punch(0, 900)]);
      c.run();
      return c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][0].atk;
    };
    expect(atk('Toxicroak')).toBe(2);
    expect(atk('Kyogre')).toBe(2);
    expect(atk('Sunkern')).toBe(1);
  });
  it("Kyogre repeats the Muddy Water Tapu Fini uses in combat", () => {
    const atk = (extra: string) => {
      const c = run([unit('Tapu Fini', { atk: 0, hp: 100 }), unit(extra, { atk: 0, hp: 100 })], [punch(0, 900)]);
      c.run();
      return c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][0].atk;
    };
    expect(atk('Sunkern')).toBe(6);
    expect(atk('Kyogre')).toBe(12);
  });
  it("Tapu Fini's Muddy Water in combat gives the extra stats of your Mart items, twice on Water", () => {
    const atk = (tapu: Parameters<typeof unit>[1], extra: string, i: number) => {
      const c = run([unit('Tapu Fini', { atk: 0, hp: 100, ...tapu }), unit(extra, { atk: 0, hp: 100 })], [punch(0, 900)]);
      c.sides[0].itemBonus = [2, 1];
      c.run();
      return c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][i].atk;
    };
    expect([atk({}, 'Sunkern', 0), atk({}, 'Sunkern', 1)]).toEqual([10, 5]);
    expect(atk({}, 'Kyogre', 0)).toBe(20);
    expect(atk({ shiny: true }, 'Sunkern', 0)).toBe(20);
  });
  it('the items Garchomp and Dracozolt use in combat give the extra stats once for each buff', () => {
    /** The Atk each Pokémon has more of with +100 on the player's items, in hundreds, at the first attack. */
    const hits = (...names: string[]) => {
      const run_ = (n: number) => {
        const c = run(names.map(x => unit(x, { atk: 0, hp: 9000 })), [punch(0, 90000)]);
        c.sides[0].itemBonus = [n, n];
        c.run();
        return c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0].map(u => u.atk);
      };
      const plain = run_(0);
      return run_(100).map((x, i) => (x - plain[i]) / 100);
    };
    expect(hits('Garchomp', 'Gible', 'Sunkern')).toEqual([3, 2, 1]);
    expect(hits('Garchomp', 'Kyogre')).toEqual([6, 2]);
    expect(hits('Dracozolt', 'Sunkern')).toEqual([2, 2]);
  });
  it('Okidogi uses its Gems on Fighting Pokémon only; Lucario passes its own on to any type', () => {
    const last = (...names: string[]) => {
      const r = simulate(side([unit('Okidogi', { atk: 0, hp: 1 }), ...names.map(n => unit(n, { atk: 0, hp: 500 }))]), side([blank(1, 3000)]), 1, { record: true });
      const i = r.frames.findIndex(f => f.text.includes('Okidogi: Aftermath')), next = r.frames.findIndex((f, j) => j > i && f.text.includes(' attacks '));
      return Object.fromEntries(r.frames[next].boards[0].map(u => [u.card, u.atk]));
    };
    const plain = last('Machop', 'Snorlax', 'Tyrantrum', 'Alolan Rattata');
    expect(plain).toMatchObject({ Machop: 3, Snorlax: 0, Tyrantrum: 0, 'Alolan Rattata': 0 });
    const passed = last('Lucario', 'Snorlax', 'Tyrantrum');
    expect([passed.Lucario, passed.Snorlax + passed.Tyrantrum]).toEqual([3, 3]);
  });
  it('a Gem from Lucario does not set off another Lucario', () => {
    const c = run([unit('Machop', { atk: 1, hp: 100 }), unit('Lucario', { atk: 0, hp: 100 }), unit('Lucario', { atk: 0, hp: 100 })], [punch(0, 200)], 1);
    c.ctx(c.boards[0][0], 1).useGem(c.boards[0][1]);
    expect(c.boards[0].reduce((n, u) => n + u.hp, 0)).toBe(302);
  });
  it('Annihilape: when a Charge Pokémon attacks, 3 Gems on each friend', () => {
    const c = run([unit('Machop', { atk: 0, hp: 100 }), unit('Annihilape', { atk: 0, hp: 100 })], [punch(0, 900)]);
    c.run();
    const b = c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0];
    expect(b[1].atk).toBe(3);
  });
});

describe('cards added to the hand', () => {
  it('shows up as its own frame right after the effect, and only when something was added', () => {
    const hand: HandCard[] = [];
    const o = owner({ hand: () => hand, randomPokemon: () => { hand.push({ kind: 'unit', unit: unit('Bulbasaur') }); return 'Bulbasaur'; } });
    const c = run([unit('Ferrothorn', { atk: 0, hp: 1 })], [punch(50, 100)], 1, { owner: o });
    c.run();
    const i = c.frames.findIndex(f => f.ev.t === 'gain');
    expect(i).toBeGreaterThan(c.frames.findIndex(f => f.ev.t === 'faint'));
    expect((c.frames[i].ev as { cards: HandCard[] }).cards).toEqual(hand);
    expect(c.frames.filter(f => f.ev.t === 'gain').length).toBe(1);
    const none = run([unit('Ferrothorn', { atk: 0, hp: 1 })], [punch(50, 100)], 1, { owner: owner() });
    none.run();
    expect(none.frames.some(f => f.ev.t === 'gain')).toBe(false);
  });
  it('Marshadow gets a plain copy of a random enemy', () => {
    const got: string[] = [];
    run([unit('Marshadow', { atk: 1, hp: 100 })], [unit('Golduck', { atk: 0, hp: 900 })], 1, { owner: owner({ addCard: n => { got.push(n); } }) }).run();
    expect(got[0]).toBe('Golduck');
  });
});
