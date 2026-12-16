import { describe, expect, it } from 'vitest';
import { Combat, simulate, type Owner } from '../src/core/combat';
import { typeMultiplier } from '../src/core/data';
import { Rng } from '../src/core/rng';
import { side, unit } from './helpers';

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
    const r = run([unit('Gible', { atk: 1, hp: 1 })], [unit('Magikarp', { atk: 5, hp: 2 })]).run();
    // Gible blocks the first hit, deals 1, then needs a second exchange.
    expect(r.frames.some(f => f.ev.t === 'shield')).toBe(true);
  });
  it('Toxic makes the first damaged Pokémon faint, then is used up', () => {
    const r = run([unit('Gloom', { atk: 1, hp: 50 })], [unit('Magikarp', { atk: 1, hp: 50 }), unit('Magikarp', { atk: 1, hp: 50 })]).run();
    expect(r.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(1);
  });
  it('Toxic does not break through Stalwart', () => {
    const c = run([unit('Gloom', { atk: 1, hp: 50 })], [unit('Gible', { atk: 0, hp: 50 })]);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(1); // used on the second hit, not the shielded one
  });
  it('Sturdy returns once with 1 HP and restores Toxic', () => {
    const r = run([unit('Gengar', { atk: 1, hp: 1 })], [unit('Magikarp', { atk: 5, hp: 100 }), unit('Magikarp', { atk: 5, hp: 100 })]).run();
    expect(r.frames.filter(f => f.ev.t === 'revive').length).toBe(1);
    expect(r.frames.filter(f => f.text.includes('Toxic makes')).length).toBe(2);
  });
  it('Sweep hits the neighbours, and they do not hit back', () => {
    const c = run([unit('Haxorus', { atk: 5, hp: 100 })], [unit('Magikarp', { atk: 1, hp: 5 }), unit('Magikarp', { atk: 1, hp: 5 }), unit('Magikarp', { atk: 1, hp: 5 })], 7);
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
    const r = run([unit('Dartrix', { atk: 1, hp: 100 })], [unit('Magikarp', { atk: 0, hp: 4 })]).run();
    expect(r.frames.filter(f => f.ev.t === 'attack').length).toBe(2);
    expect(r.winner).toBe(0);
  });
  it('Magic Guard ignores effect damage', () => {
    const r = run([unit('Golbat', { atk: 0, hp: 1 })], [unit('Slaking', { atk: 1, hp: 1 })], 1).run();
    expect(r.frames.some(f => f.ev.t === 'damage' && f.ev.effect)).toBe(false);
  });
});

describe('triggers', () => {
  it('Rage triggers once, on the first damage taken', () => {
    const c = run([unit('Charmander', { atk: 1, hp: 20 })], [unit('Magikarp', { atk: 1, hp: 30 })]);
    c.run();
    expect(c.frames.filter(f => f.text.endsWith('Rage')).length).toBe(1);
  });
  it('Ho-Oh makes Rage trigger an extra time and pings Fire Pokémon at Prankster', () => {
    const c = run([unit('Ho-Oh'), unit('Charmander', { atk: 1, hp: 5 })], [unit('Magikarp', { atk: 0, hp: 100 })]);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Charmander: Rage')).length).toBe(2);
  });
  it('Moxie triggers at most once per attack, even with Sweep', () => {
    const c = run([unit('Garchomp', { atk: 10, hp: 100 })], [unit('Magikarp'), unit('Magikarp'), unit('Magikarp')], 3);
    c.run();
    const firstAttackMoxies = c.frames.findIndex(f => f.ev.t === 'attack' && f.ev.side === 0);
    const moxies = c.frames.slice(firstAttackMoxies).filter(f => f.text.includes('Moxie'));
    expect(moxies.length).toBeLessThanOrEqual(2);
  });
  it('Darkrai makes Aftermath trigger an extra time', () => {
    const c = run([unit('Darkrai', { atk: 0, hp: 100 }), unit('Golbat', { atk: 0, hp: 1 })], [unit('Magikarp', { atk: 1, hp: 100 })], 5);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Golbat: Aftermath')).length).toBe(2);
  });
  it('Strike fires before damage and permanent Strike writes back to the board', () => {
    const p = unit('Primeape', { atk: 5, hp: 50 });
    run([p], [unit('Magikarp', { atk: 0, hp: 12 })]).run();
    expect(p.atk).toBeGreaterThan(5);
  });
  it('Hawlucha attacks immediately at Prankster', () => {
    const c = run([unit('Hawlucha')], [unit('Magikarp', { atk: 0, hp: 1 }), unit('Magikarp', { atk: 0, hp: 1 })]);
    c.run();
    const i = c.frames.findIndex(f => f.ev.t === 'attack');
    expect(c.frames[i].text).toContain('Hawlucha attacks');
  });
  it('Gyarados lowers enemy Atk to no less than 0', () => {
    const c = run([unit('Gyarados')], [unit('Magikarp', { atk: 1, hp: 50 })]);
    c.run();
    const f = c.frames[c.frames.findIndex(f => f.text.includes('Gyarados: Prankster')) + 1];
    expect(f.boards[1][0].atk).toBe(0);
  });
  it('Shiny Aftermath triggers once, twice as strong', () => {
    const c = run([unit('Golbat', { atk: 0, hp: 1, shiny: true })], [unit('Magikarp', { atk: 1, hp: 100 })]);
    c.run();
    const i = c.frames.findIndex(f => f.text.includes('Golbat: Aftermath'));
    expect(c.frames.filter(f => f.text.includes('Golbat: Aftermath')).length).toBe(1);
    expect(c.frames.slice(i).find(f => f.ev.t === 'damage')!.ev).toMatchObject({ amount: 6, effect: true });
  });
  it('extra-time cards stack: two Darkrai make Aftermath trigger three times', () => {
    const c = run([unit('Darkrai', { atk: 0, hp: 100 }), unit('Darkrai', { atk: 0, hp: 100 }), unit('Golbat', { atk: 0, hp: 1 })], [unit('Magikarp', { atk: 1, hp: 100 })], 5);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Golbat: Aftermath')).length).toBe(3);
  });
  it('a Shiny extra-time card counts twice', () => {
    const c = run([unit('Darkrai', { atk: 0, hp: 100, shiny: true }), unit('Golbat', { atk: 0, hp: 1 })], [unit('Magikarp', { atk: 1, hp: 100 })], 5);
    c.run();
    expect(c.frames.filter(f => f.text.includes('Golbat: Aftermath')).length).toBe(3);
  });
  it('Duraludon lets adjacent Dragons keep combat stats', () => {
    const axew = unit('Axew', { atk: 4, hp: 50 });
    const owner: Owner = { gems() {}, goldNext() {}, darkBuff() {}, gemBonus() {}, addItem() {}, addCard() {}, armor() {}, counter: () => 0 };
    new Combat([side([axew, unit('Duraludon')], { owner }), side([unit('Magikarp', { atk: 0, hp: 1 })])], new Rng(2)).run();
    expect(axew.atk).toBe(7);
  });
  it('Umbreon writes its Dark buff back to the owner', () => {
    let dark = 0;
    const owner: Owner = { gems() {}, goldNext() {}, darkBuff: a => { dark += a; }, gemBonus() {}, addItem() {}, addCard() {}, armor() {}, counter: () => 0 };
    new Combat([side([unit('Umbreon', { atk: 0, hp: 1 })], { owner }), side([unit('Magikarp', { atk: 5, hp: 5 })])], new Rng(2)).run();
    expect(dark).toBe(1);
  });
  it('Cynthia gives the left-most Pokémon +badge/+badge', () => {
    const c = run([unit('Magikarp'), unit('Magikarp')], [unit('Magikarp')], 1, { aceBonus: 4 });
    expect(c.boards[0][0].atk).toBe(5);
    expect(c.boards[0][1].atk).toBe(1);
  });
});
