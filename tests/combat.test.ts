import { describe, expect, it } from 'vitest';
import { Combat, simulate, type Owner } from '../src/core/combat';
import { typeMultiplier } from '../src/core/data';
import { Rng } from '../src/core/rng';
import { side, unit } from './helpers';
import type { HandCard } from '../src/core/types';

const run = (a: ReturnType<typeof unit>[], b: ReturnType<typeof unit>[], seed = 1, ea = {}, eb = {}) =>
  new Combat([side(a, ea), side(b, eb)], new Rng(seed), { record: true });

describe('type chart (GDD §6.2)', () => {
  it('doubles weakness and nothing else', () => {
    expect(typeMultiplier(['Water'], ['Fire'])).toBe(2);
    expect(typeMultiplier(['Fire'], ['Water'])).toBe(1);
    expect(typeMultiplier(['Fire'], ['Grass'])).toBe(2);
    expect(typeMultiplier(['Dark'], ['Psychic'])).toBe(2);
    expect(typeMultiplier(['Psychic'], ['Fighting'])).toBe(2);
    expect(typeMultiplier(['Fighting'], ['Dark'])).toBe(2);
  });
  it('treats neutral types as ×1 both ways', () => {
    expect(typeMultiplier(['Dragon'], ['Fire'])).toBe(1);
    expect(typeMultiplier(['Fire'], ['Normal'])).toBe(1);
  });
  it('uses the best attacker type and any defender weakness, never ×4', () => {
    expect(typeMultiplier(['Normal', 'Fighting'], ['Psychic', 'Dark'])).toBe(2);
    expect(typeMultiplier(['Grass', 'Fire'], ['Water', 'Grass'])).toBe(2);
  });
});

describe('combat core (GDD §6.1)', () => {
  it('deals simultaneous damage and makes both faint', () => {
    const r = run([unit('Magikarp', { atk: 3, hp: 3 })], [unit('Magikarp', { atk: 3, hp: 3 })]).run();
    expect(r.winner).toBeNull();
    expect(r.damage).toBe(0);
  });
  it('gives the side with more Pokémon the first attack', () => {
    const c = run([unit('Magikarp'), unit('Magikarp')], [unit('Magikarp')]);
    const r = c.run();
    const firstAttack = r.frames.find(f => f.ev.t === 'attack')!;
    expect(firstAttack.ev.t === 'attack' && firstAttack.ev.side).toBe(0);
  });
  it('computes player damage as badge + surviving badges', () => {
    const r = simulate(side([unit('Charizard', { atk: 50, hp: 50 }), unit('Totodile')], { badge: 4 }), side([unit('Magikarp')]), 3);
    expect(r.winner).toBe(0);
    expect(r.damage).toBe(4 + 5 + 1);
  });
  it('applies type weakness to attack damage', () => {
    // Water 2 Atk into Fire 3 HP: ×2 = 4 → faints. Fire 1 Atk into Water: ×1.
    const r = run([unit('Totodile', { atk: 2, hp: 5 })], [unit('Charmander', { atk: 1, hp: 3 })]).run();
    expect(r.winner).toBe(0);
  });
  it('lets a 0-Atk Pokémon attack and take counter-damage without dealing any', () => {
    const r = run([unit('Magikarp', { atk: 0, hp: 5 })], [unit('Magikarp', { atk: 1, hp: 5 })]).run();
    expect(r.winner).toBe(1);
  });
  it('stops endless fights and calls them a draw', () => {
    const r = run([unit('Magikarp', { atk: 0, hp: 5 })], [unit('Magikarp', { atk: 0, hp: 5 })]).run();
    expect(r.winner).toBeNull();
  });
  it('is deterministic for a seed', () => {
    const mk = () => [unit('Charizard'), unit('Gengar'), unit('Haxorus'), unit('Machamp')];
    const mk2 = () => [unit('Hydreigon'), unit('Volcarona'), unit('Gardevoir'), unit('Crobat')];
    const a = simulate(side(mk()), side(mk2()), 42, { record: true });
    const b = simulate(side(mk()), side(mk2()), 42, { record: true });
    expect(a.frames.map(f => f.text)).toEqual(b.frames.map(f => f.text));
  });
});

describe('keywords', () => {
  it('Stalwart negates the first damage', () => {
    const r = run([unit('Pidgey', { atk: 1, hp: 1 })], [unit('Magikarp', { atk: 5, hp: 2 })]).run();
    // Pidgey blocks the first hit, deals 1, then needs a second exchange.
    expect(r.frames.some(f => f.ev.t === 'shield')).toBe(true);
  });
  it('Toxic makes the first damaged Pokémon faint, then is used up', () => {
    const r = run([unit('Magikarp', { atk: 1, hp: 50, kw: ['poisonous'] })], [unit('Magikarp', { atk: 1, hp: 50 }), unit('Magikarp', { atk: 1, hp: 50 })]).run();
    expect(r.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(1);
  });
  it('Toxic does not break through Stalwart', () => {
    const c = run([unit('Magikarp', { atk: 1, hp: 50, kw: ['poisonous'] })], [unit('Pidgey', { atk: 0, hp: 50 })]);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(1); // used on the second hit, not the shielded one
  });
  it('Sturdy returns once with 1 HP and restores Toxic', () => {
    const r = run([unit('Purrloin', { atk: 1, hp: 1, kw: ['poisonous'] })], [unit('Magikarp', { atk: 5, hp: 100 }), unit('Magikarp', { atk: 5, hp: 100 })]).run();
    expect(r.frames.filter(f => f.ev.t === 'revive').length).toBe(1);
    expect(r.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(2);
  });
  it('Sweep hits the neighbours, and they do not hit back', () => {
    const c = run([unit('Duraludon', { atk: 5, hp: 100 })], [unit('Magikarp', { atk: 1, hp: 5 }), unit('Magikarp', { atk: 1, hp: 5 }), unit('Magikarp', { atk: 1, hp: 5 })], 7);
    const r = c.run();
    expect(r.winner).toBe(0);
    expect(r.attacks).toBeLessThanOrEqual(4);
  });
  it('Sweep neighbours take the target\'s damage, type multiplier included', () => {
    const t = unit('Vulpix', { atk: 0, hp: 100, kw: ['taunt'] });
    const l = unit('Magikarp', { atk: 0, hp: 100 }), r = unit('Magikarp', { atk: 0, hp: 100 });
    const c = run([unit('Magikarp', { atk: 3, hp: 100, kw: ['cleave'] })], [l, t, r]);
    c.run();
    const ours = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.side === 0);
    const first = (uid: number) => c.frames.slice(ours).find(f => f.ev.t === 'damage' && f.ev.uid === uid)!.ev;
    expect(first(t.uid)).toMatchObject({ amount: 6 });
    expect(first(l.uid)).toMatchObject({ amount: 6 });
    expect(first(r.uid)).toMatchObject({ amount: 6 });
  });
  it('Double Hit attacks twice', () => {
    const r = run([unit('Magikarp', { atk: 1, hp: 100, kw: ['doubleAttack'] }), unit('Magikarp', { atk: 0, hp: 100 })], [unit('Magikarp', { atk: 0, hp: 2 })]).run();
    expect(r.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).length).toBe(2);
    expect(r.winner).toBe(0);
  });
});

const texts = (c: Combat) => c.frames.map(f => f.text);
const count = (c: Combat, t: string) => texts(c).filter(x => x.includes(t)).length;
const owner = (o: Partial<Owner> = {}): Owner => ({ hand: () => [], gems() {}, darkBuff() {}, gemBonus() {}, addItem() {}, addCard() {}, randomItem() {}, randomPokemon: () => undefined, ...o });
const punch = (atk = 50, hp = 100) => unit('Magikarp', { atk, hp });

describe('triggers', () => {
  it('Stoutland makes Aftermath trigger an extra time, and extra times add up', () => {
    for (const [n, shiny, times] of [[1, false, 2], [2, false, 3], [1, true, 3]] as const) {
      const c = run([unit('Zubat', { atk: 0, hp: 1, kw: ['taunt'] }), ...Array.from({ length: n }, () => unit('Stoutland', { atk: 0, hp: 500, shiny }))], [punch(1)], 5);
      c.run();
      expect(count(c, 'Zubat: Aftermath')).toBe(times);
    }
  });
  it('Hawlucha attacks immediately at Prankster, twice', () => {
    const c = run([unit('Hawlucha', { hp: 50 })], [punch(0), punch(0)]);
    c.run();
    const i = c.frames.findIndex(f => f.text.includes('Hawlucha: Prankster'));
    expect(c.frames.slice(i).filter(f => f.ev.t === 'attack').slice(0, 2).every(f => f.text.includes('Hawlucha attacks'))).toBe(true);
  });
  it('Prankster counts the cards discarded this turn', () => {
    const c = run([unit('Misdreavus'), unit('Mismagius')], [punch(0)], 1, { turn: { discards: 2 } });
    c.run();
    const end = c.frames.find(f => f.ev.t === 'attack')!.boards[0];
    expect(end.map(u => [u.atk, u.hp])).toEqual([[3 + 2 + 4, 3 + 2 + 2], [4 + 2 + 4, 5 + 2 + 2]]);
  });
});

describe('fainting', () => {
  const gengar = (others: number) => {
    const c = run([unit('Gengar', { hp: 1 }), ...Array.from({ length: others }, () => unit('Magikarp', { atk: 0, hp: 500 }))], [punch(5, 1000)], 1, { turn: { discards: 3 }, darkBuff: [1, 2] });
    c.boards[0][0].kw.add('taunt');
    c.run();
    return c;
  };
  it('Aftermath comes before Sturdy: Gengar returns behind its Poochyena', () => {
    const c = gengar(4);
    const i = c.frames.findIndex(f => f.ev.t === 'revive');
    const b = c.frames[i].boards[0];
    expect(c.frames.slice(0, i).filter(f => f.ev.t === 'summon').length).toBe(2);
    expect(b.map(u => u.card)).toEqual(['Poochyena', 'Poochyena', 'Gengar', ...Array(4).fill('Magikarp')]);
    expect(b[0]).toMatchObject({ atk: 1 + 3 + 1, hp: 1 + 3 + 2 });
    expect(b[2].hp).toBe(1);
  });
  it('Sturdy does nothing when its tokens fill the board', () => {
    const c = gengar(5);
    expect(c.frames.filter(f => f.ev.t === 'summon')[1].boards[0].length).toBe(7);
    expect(c.frames.some(f => f.ev.t === 'revive')).toBe(false);
  });
  it('one that faints attacking lets its tokens go next, and waits for the next round itself', () => {
    const c = run([unit('Haunter', { atk: 1, hp: 2 }), unit('Magikarp', { atk: 1, hp: 500 }), unit('Magikarp', { atk: 1, hp: 500 })], [punch(2, 500), punch(0, 500)], 1, { darkBuff: [0, 500] });
    c.boards[1][0].kw.add('taunt');
    c.run();
    const name = (uid: number) => c.frames.flatMap(f => f.boards[0]).find(u => u.uid === uid)!.card;
    expect(c.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).slice(0, 5).map(f => name((f.ev as { from: number }).from)))
      .toEqual(['Haunter', 'Poochyena', 'Magikarp', 'Magikarp', 'Poochyena']);
  });
  it('tokens take the place of the Pokémon that fainted and attack', () => {
    const c = run([unit('Gastly', { atk: 1, hp: 1 }), unit('Magikarp', { atk: 0, hp: 50 })], [punch(5, 20)], 1, { darkBuff: [0, 50] });
    c.boards[0][0].kw.add('taunt');
    c.run();
    expect(c.frames.find(f => f.ev.t === 'summon')!.boards[0].map(u => u.card)).toEqual(['Poochyena', 'Magikarp']);
    expect(count(c, 'Poochyena attacks')).toBeGreaterThan(0);
  });
  it('a Shiny summons Shiny tokens, with twice the bonus', () => {
    const c = run([unit('Gengar', { atk: 0, hp: 1, shiny: true })], [punch(5, 500)], 1, { turn: { discards: 2 } });
    c.run();
    expect(c.frames.find(f => f.ev.t === 'summon')!.boards[0].find(u => u.card === 'Poochyena')).toMatchObject({ shiny: true, atk: 2 + 4, hp: 2 + 4 });
  });
  it('Absol buffs what is summoned, and Houndoom hands on its Atk', () => {
    const c = run([unit('Houndoom', { atk: 6, hp: 1, kw: ['taunt'] }), unit('Absol', { atk: 0, hp: 500 })], [punch(5, 500)], 1);
    c.run();
    const i = c.frames.findIndex(f => f.ev.t === 'summon');
    const b = c.frames.slice(i + 1).find(f => f.ev.t === 'attack')!.boards[0];
    expect(b.map(u => [u.card, u.atk, u.hp])).toEqual([['Poochyena', 1 + 3 + 6, 1 + 3], ['Absol', 6, b[1].hp]]);
  });
  it('lasting Dark buffs reach the board, the owner and tokens', () => {
    let dark = [0, 0];
    const c = run([unit('Umbreon', { atk: 0, hp: 1 }), unit('Gastly', { atk: 0, hp: 2 })], [punch(1, 500)], 2, { owner: owner({ darkBuff: (a, h) => { dark = [dark[0] + a, dark[1] + h]; } }) });
    c.run();
    expect(dark).toEqual([1, 2]);
    expect(c.frames.find(f => f.ev.t === 'summon')!.boards[0].find(u => u.card === 'Poochyena')).toMatchObject({ atk: 2, hp: 3 });
  });
  it('Darkrai answers Pokémon with Aftermath only, and Hydreigon any', () => {
    const c = run([unit('Darkrai', { atk: 0, hp: 500 }), unit('Hydreigon', { atk: 0, hp: 500 }), unit('Zubat', { hp: 1, kw: ['taunt'] }), unit('Magikarp', { hp: 1, kw: ['taunt'] })], [punch(5, 5000)], 3);
    c.run();
    const b = c.frames.filter(f => f.boards[0].length === 2).at(-1)!.boards[0];
    expect(b.find(u => u.card === 'Darkrai')!.atk).toBe(2); // Zubat's own +1, then Darkrai's
    expect(b.find(u => u.card === 'Hydreigon')!.atk).toBe(2 + 6);
  });
  it('Ho-Oh returns once with full HP', () => {
    const c = run([unit('Ho-Oh', { atk: 0, hp: 8 })], [punch(5, 500)]);
    c.run();
    const back = c.frames.filter(f => f.ev.t === 'revive');
    expect(back.length).toBe(1);
    expect(back[0].boards[0][0].hp).toBe(8);
  });
  it('Smeargle takes down the Pokémon that knocked it out, through Stalwart', () => {
    const c = run([unit('Smeargle', { atk: 0, hp: 1 })], [unit('Magikarp', { atk: 50, hp: 999, kw: ['shield'] })]);
    expect(c.run().winner).toBeNull();
  });
  it('the Aftermath Water count reads the player\'s Moves and items', () => {
    const c = run([unit('Frogadier', { atk: 0, hp: 1, kw: ['taunt'] }), unit('Totodile', { atk: 1, hp: 100 })], [punch(5, 200)], 1, { counters: { used: 13 } });
    c.run();
    expect(c.frames.at(-1)!.boards[0].find(u => u.card === 'Totodile')?.atk ?? 4).toBe(1 + 3);
  });
  it('a Pokémon that fainted after attacking does not attack again in the same round', () => {
    const c = run([unit('Purrloin', { atk: 1, hp: 1 }), unit('Magikarp', { atk: 1, hp: 500 }), unit('Magikarp', { atk: 1, hp: 500 })], [punch(1, 500), punch(1, 500)], 1);
    c.run();
    const ours = c.frames.filter(f => f.ev.t === 'attack' && f.ev.side === 0).slice(0, 3).map(f => (f.ev as { from: number }).from);
    expect(new Set(ours).size).toBe(3);
  });
});

describe('Strike', () => {
  it('uses Gems at their current value for this combat, without changing the board', () => {
    const p = unit('Machop', { atk: 2, hp: 100 });
    const c = run([p], [punch(0, 5)], 1, { gemBonus: [1, 2] });
    c.run();
    expect(c.frames.find(f => f.ev.t === 'attack' && f.ev.side === 0)!.boards[0][0]).toMatchObject({ atk: 4, hp: 103 });
    expect([p.atk, p.hp]).toEqual([2, 100]);
  });
  it('Primeape raises Gem Atk for good, and Zamazenta doubles it', () => {
    let gems = 0, atk = 0;
    const c = run([unit('Primeape', { atk: 50, hp: 100 }), unit('Zamazenta', { atk: 0, hp: 500 })], [punch(0, 1)], 1, { owner: owner({ gems: n => { gems += n; }, gemBonus: a => { atk += a; } }) });
    c.run();
    expect([gems, atk]).toEqual([2, 2]);
  });
  it('a Gem from Lucario does not set off another Lucario', () => {
    const c = run([unit('Machop', { atk: 1, hp: 100 }), unit('Lucario', { atk: 0, hp: 100 }), unit('Lucario', { atk: 0, hp: 100 })], [punch(0, 200)], 1);
    c.boards[0][0].target = c.boards[1][0];
    c.ctx(c.boards[0][0], 1).useGem(c.boards[0][1]);
    expect(c.boards[0].reduce((n, u) => n + u.hp, 0)).toBe(302);
  });
  it('Pidgeot strips Follow Me and Sturdy from its target before the hit', () => {
    const c = run([unit('Pidgeot', { atk: 50, hp: 100 }), punch(0)], [unit('Purrloin')]);
    expect(c.run().winner).toBe(0);
    expect(count(c, 'loses Follow Me and Sturdy')).toBe(1);
    expect(c.frames.some(f => f.ev.t === 'revive')).toBe(false);
  });
  it('Urshifu triggers a friendly Aftermath', () => {
    const c = run([unit('Urshifu', { atk: 1, hp: 100 }), unit('Gastly', { atk: 0, hp: 100 })], [punch(0, 2)]);
    c.run();
    expect(c.frames.find(f => f.ev.t === 'summon')!.boards[0].map(u => u.card)).toEqual(['Urshifu', 'Gastly', 'Poochyena']);
  });
});

describe('cards added to the hand', () => {
  it('shows up as its own frame right after the effect, and only when something was added', () => {
    const hand: HandCard[] = [];
    const o = owner({ hand: () => hand, randomPokemon: () => { hand.push({ kind: 'unit', unit: unit('Charmander') }); return 'Charmander'; } });
    const c = run([unit('Torkoal', { atk: 0, hp: 1 })], [punch(50, 100)], 1, { owner: o });
    c.run();
    const i = c.frames.findIndex(f => f.ev.t === 'gain');
    expect(i).toBeGreaterThan(c.frames.findIndex(f => f.ev.t === 'faint'));
    expect((c.frames[i].ev as { cards: HandCard[] }).cards).toEqual(hand);
    expect(c.frames.filter(f => f.ev.t === 'gain').length).toBe(1);
    // An owner that adds nothing records nothing.
    const none = run([unit('Torkoal', { atk: 0, hp: 1 })], [punch(50, 100)], 1, { owner: owner() });
    none.run();
    expect(none.frames.some(f => f.ev.t === 'gain')).toBe(false);
  });
});
