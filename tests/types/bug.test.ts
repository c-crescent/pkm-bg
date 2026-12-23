/** Bug (docs/types-bg.md, Bug): Aftermath tokens, buffs for what you summon, lasting Bug buffs, Dunsparce the two Bug trainers, and the AI's items on Slither Wing (docs/ai-plan.md, Bug). */
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../../src/core/ai';
import { Combat, type CombatSide } from '../../src/core/combat';
import { Rng } from '../../src/core/rng';
import type { HandCard, Unit } from '../../src/core/types';
import { isType } from '../../src/core/units';
import { BUG, bugAiGame, newGame, put, side, stats, unit, use } from '../helpers';

const bug = (trainer = 'Cynthia') => { const x = newGame(1, trainer, BUG); x.p.badge = 6; x.p.gold = 30; return x; };
const blank = (atk: number, hp: number) => unit('Sunkern', { atk, hp });
const fight = (a: Unit[], b: Unit[], ea: Partial<CombatSide> = {}, seed = 1) => new Combat([side(a, ea), side(b)], new Rng(seed), { record: true });
/** The first Pokémon of a card summoned on side 0, as it arrived (after its arrival buffs and the field's summon triggers). */
const summoned = (c: Combat, name: string) => {
  const f = c.frames.find(x => x.ev.t === 'summon' && x.boards[0].some(u => u.uid === (x.ev as { uid: number }).uid && u.card === name));
  if (!f || f.ev.t !== 'summon') return undefined;
  const uid = f.ev.uid;
  // Read it after the summon triggers ran: on the next summon or attack, whose picture is from before it acts.
  const i = c.frames.indexOf(f), j = c.frames.findIndex((x, k) => k > i && (x.ev.t === 'summon' || x.ev.t === 'attack'));
  const at = c.frames[j < 0 ? c.frames.length - 1 : j];
  return (at.boards[0].find(u => u.uid === uid) ?? f.boards[0].find(u => u.uid === uid))!;
};
const pair = (u: { atk: number; hp: number }) => [u.atk, u.hp];
const item = (name: string): HandCard => ({ kind: 'item', item: name } as HandCard);
const firstAttack = (c: Combat) => c.frames.find(f => f.ev.t === 'attack')!;

describe('Bug tokens and Aftermaths', () => {
  it('Kricketune summons a 1/1 Kricketot when played, a 2/2 Shiny one from a Shiny', () => {
    const { g, p } = bug();
    p.hand = [{ kind: 'unit', unit: g.newUnit('Kricketune') }, { kind: 'unit', unit: g.newUnit('Kricketune', { shiny: true }) }];
    expect(g.play(0, 0).ok).toBe(true);
    expect(g.play(0, 0).ok).toBe(true);
    expect(p.board.map(u => [u.card, u.shiny, ...stats(u)])).toEqual([
      ['Kricketune', false, 1, 1], ['Kricketot', false, 1, 1], ['Kricketune', true, 2, 2], ['Kricketot', true, 2, 2],
    ]);
  });
  it('Kakuna summons a 2/2 Weedle with Taunt; Beedrill two Kakuna', () => {
    const c = fight([unit('Beedrill', { hp: 1 })], [blank(50, 500)]);
    c.run();
    const kakuna = c.frames.filter(f => f.ev.t === 'summon').map(f => f.boards[0].find(u => u.uid === (f.ev as { uid: number }).uid)!.card);
    expect(kakuna.slice(0, 2)).toEqual(['Kakuna', 'Kakuna']);
    const w = summoned(c, 'Weedle')!;
    expect([w.atk, w.hp, w.kw.includes('taunt')]).toEqual([2, 2, true]);
  });
  it('Vespiquen summons two 0/1 Combee with Taunt', () => {
    const c = fight([unit('Vespiquen', { hp: 1 })], [blank(50, 500)]);
    c.run();
    const combee = c.frames.filter(f => f.ev.t === 'summon').map(f => f.boards[0].find(u => u.uid === (f.ev as { uid: number }).uid)!);
    expect(combee.map(u => [u.card, u.atk, u.hp, u.kw.includes('taunt')])).toEqual([['Combee', 0, 1, true], ['Combee', 0, 1, true]]);
  });
  it('Wimpod summons a random plain Bug at 6/6, never Wimpod; a Shiny one at 12/12', () => {
    for (const shiny of [false, true]) {
      const c = fight([unit('Wimpod', { hp: 1, shiny })], [blank(50, 500)]);
      c.run();
      const f = c.frames.find(x => x.ev.t === 'summon')!, u = f.boards[0].find(x => x.uid === (f.ev as { uid: number }).uid)!;
      expect(isType(u.card, 'Bug') && u.card !== 'Wimpod').toBe(true);
      expect([u.atk, u.hp, u.shiny]).toEqual(shiny ? [12, 12, false] : [6, 6, false]);
    }
  });
  it('Rabsca summons a Rellor with +2/+2 for each Mart item used this game', () => {
    const { g, p } = bug();
    const t = put(g, p, 'Machop');
    use(g, p, 'Potion', t);
    use(g, p, 'Potion', t);
    expect(p.counters.martUsed).toBe(2);
    const c = fight([unit('Rabsca', { hp: 1 })], [blank(50, 500)], { counters: { martUsed: 2 } });
    c.run();
    expect(pair(summoned(c, 'Rellor')!)).toEqual([6, 6]);
  });
  it('Centiskorch summons 2 random plain Pokémon with an Aftermath', () => {
    const c = fight([unit('Centiskorch', { hp: 1, shiny: true })], [blank(50, 900)]);
    c.run();
    const first = c.frames.filter(f => f.ev.t === 'summon').slice(0, 4).map(f => f.boards[0].find(u => u.uid === (f.ev as { uid: number }).uid)!);
    expect(first).toHaveLength(4);
    for (const u of first) expect([u.shiny, u.card === 'Centiskorch']).toEqual([false, false]);
  });
});

describe('Bug: buffs in combat', () => {
  it('Nincada gives your Pokémon +1 Atk for the fight, the ones summoned later too', () => {
    const c = fight([unit('Nincada'), unit('Kakuna', { hp: 1 })], [blank(50, 500)]);
    c.run();
    expect(firstAttack(c).boards[0].map(u => u.atk)).toEqual([2, 4]);
    expect(pair(summoned(c, 'Weedle')!)).toEqual([3, 2]);
  });
  it('Grubbin deals 1 damage to its neighbours and gives them +4 Atk', () => {
    const c = fight([blank(1, 5), unit('Grubbin'), blank(2, 5)], [blank(1, 500)]);
    c.run();
    expect(firstAttack(c).boards[0].map(u => [u.atk, u.hp])).toEqual([[5, 4], [3, 4], [6, 4]]);
  });
  it('Heracross doubles the Atk of a Bug you summon in combat, and Golisopod adds +3, +6 and on', () => {
    const c = fight([unit('Heracross', { hp: 900 }), unit('Beedrill', { hp: 1 })], [blank(50, 900)]);
    c.run();
    expect(summoned(c, 'Kakuna')!.atk).toBe(6);
    const d = fight([unit('Golisopod', { hp: 900 }), unit('Vespiquen', { hp: 1 })], [blank(50, 900)]);
    d.run();
    const attack = d.frames.find(f => f.ev.t === 'attack' && f.boards[0].some(u => u.card === 'Combee'))!;
    expect(attack.boards[0].filter(u => u.card === 'Combee').map(u => u.atk).sort()).toEqual([3, 6]);
  });
  it('Golisopod reacts to the Bugs you play, before their Debut, and keeps what it learned', () => {
    const { g, p } = bug();
    const golisopod = put(g, p, 'Golisopod');
    p.hand = ['Grubbin', 'Snorlax', 'Kricketune', 'Golisopod'].map(n => ({ kind: 'unit', unit: g.newUnit(n) }));
    const base = Object.fromEntries(['Grubbin', 'Snorlax', 'Kricketune', 'Kricketot', 'Golisopod'].map(n => [n, g.newUnit(n).atk]));
    const atk = (name: string) => p.board.filter(u => u.card === name).at(-1)!.atk - base[name];
    for (let i = 0; i < 4; i++) expect(g.play(0, 0).ok).toBe(true);
    expect(atk('Grubbin')).toBe(3);
    expect(atk('Snorlax')).toBe(0); // Not a Bug.
    expect(atk('Kricketune')).toBe(6);
    expect(atk('Kricketot')).toBe(9); // Summoned by its Debut, so after it.
    expect(atk('Golisopod')).toBe(12); // The second one: the first reacts to it, and it doesn't react to itself.
    expect(golisopod.prog.lurk).toBe(4);
    expect(p.board.at(-1)!.prog.lurk ?? 0).toBe(0);
  });
  it('Charjabug gives your other Pokémon +4/+1 when it attacks', () => {
    const c = fight([unit('Charjabug', { hp: 90 }), blank(1, 5)], [blank(0, 500)]);
    c.run();
    const after = c.frames.filter(f => f.ev.t === 'attack')[1];
    expect(after.boards[0].map(u => [u.atk, u.hp])).toEqual([[3, 90], [5, 6]]);
  });
  it('Ninjask triggers the left-most other Aftermath; Accelgor the two left-most at the start', () => {
    const c = fight([unit('Kakuna', { hp: 90 }), unit('Ninjask', { hp: 90 })], [blank(0, 500)], {}, 2);
    c.run();
    expect(summoned(c, 'Weedle')).toBeDefined();
    const d = fight([unit('Accelgor'), unit('Kakuna'), unit('Sizzlipede'), unit('Vespiquen')], [blank(1, 500)]);
    d.run();
    expect(d.frames.filter(f => f.ev.t === 'summon').map(f => f.boards[0].find(u => u.uid === (f.ev as { uid: number }).uid)!.card).slice(0, 1)).toEqual(['Weedle']);
    expect(firstAttack(d).boards[0].map(u => u.card)).not.toContain('Combee'); // Vespiquen is third.
  });
  it('Vikavolt gives your Bugs +6/+6 for the rest of the fight, and the Bugs summoned after it', () => {
    const c = fight([unit('Vikavolt', { hp: 1 }), unit('Kakuna', { atk: 0, hp: 90 }), blank(1, 90)], [blank(50, 900)]);
    c.run();
    const after = c.frames.find(x => x.ev.t === 'attack' && x.boards[0][0].card === 'Kakuna')!;
    expect(after.boards[0].map(u => [u.atk, u.hp])).toEqual([[6, 96], [1, 90]]);
  });
});

describe('Bug: lasting buffs', () => {
  it('Vikavolt and Slither Wing give every Bug +X/+Y wherever it is, and the ones bought later', () => {
    const { g, p } = bug();
    const gen = put(g, p, 'Slither Wing'), m = put(g, p, 'Machop');
    p.hand = [{ kind: 'unit', unit: g.newUnit('Wimpod') }];
    use(g, p, 'Potion', gen);
    expect(p.typeBuff.Bug).toEqual([3, 3]);
    expect(stats(gen)).toEqual([12 + 2 + 3, 8 + 2 + 3]);
    expect(stats(m)).toEqual([g.newUnit('Machop').atk, g.newUnit('Machop').hp]);
    const w = p.hand[0];
    expect(w.kind === 'unit' && stats(w.unit)).toEqual([1 + 3, 3 + 3]);
    use(g, p, 'Potion', m); // Not on Slither Wing: nothing.
    expect(p.typeBuff.Bug).toEqual([3, 3]);
  });
  it('the combat side carries the Bug buff onto tokens', () => {
    const c = fight([unit('Kakuna', { hp: 1 })], [blank(50, 500)], { typeBuff: { Bug: [5, 5] } });
    c.run();
    expect(pair(summoned(c, 'Weedle')!)).toEqual([7, 7]);
  });
});

describe('Shelmet and Dunsparce', () => {
  it('Shelmet gives a Bug +1/+1 and Sturdy, or +4 Atk and Double Hit', () => {
    for (const [i, want] of [[0, [2, 4, 'revive']], [1, [5, 3, 'doubleAttack']]] as const) {
      const { g, p } = bug();
      const n = put(g, p, 'Nincada');
      p.hand = [{ kind: 'unit', unit: g.newUnit('Shelmet') }];
      expect(g.play(0, 0, { target: n.uid }).ok).toBe(true);
      expect(g.choose(0, i).ok).toBe(true);
      expect([n.atk, n.hp, n.kw.includes(want[2])]).toEqual([want[0], want[1], true]);
    }
  });
  it('Dunsparce is in the Mart only with Bug in the lobby', () => {
    expect(newGame(1, 'Cynthia', BUG).g.lobbyCards().includes('Dunsparce')).toBe(true);
    expect(newGame(1, 'Cynthia').g.lobbyCards().includes('Dunsparce')).toBe(false);
  });
});

describe('Viola', () => {
  it('Pokémon you summon in combat get +1/+2 and Taunt, before Heracross doubles them', () => {
    const c = fight([unit('Heracross', { hp: 900 }), unit('Kakuna', { hp: 1 })], [blank(50, 900)], { viola: true });
    c.run();
    const w = summoned(c, 'Weedle')!;
    expect([w.atk, w.hp, w.kw.includes('taunt')]).toEqual([6, 4, true]);
  });
  it('is on the combat side of a Viola player', () => {
    const { g, p } = newGame(1, 'Viola', BUG);
    expect(g.side(p).viola).toBe(true);
  });
});

describe('Katy', () => {
  it('goes before Accelgor: its lowest-Atk Pokémon gets an Aftermath that gives its current stats', () => {
    const c = fight([blank(1, 4), unit('Accelgor')], [blank(1, 500)], { katy: true });
    c.run();
    expect(firstAttack(c).boards[0].map(u => [u.atk, u.hp])).toEqual([[1, 4], [7, 6]]);
  });
  it('a knocked-out Pokémon gives only its Atk', () => {
    const c = fight([blank(2, 1), blank(5, 50)], [blank(10, 500)], { katy: true });
    c.run();
    const after = c.frames.find(f => f.ev.t === 'attack' && f.boards[0].length === 1)!;
    expect([after.boards[0][0].atk, after.boards[0][0].hp]).toEqual([5 + 2, 50]);
  });
  it('is on the combat side of a Katy player', () => {
    const { g, p } = newGame(1, 'Katy', BUG);
    expect(g.side(p).katy).toBe(true);
  });
});

describe('AI: items on Slither Wing', () => {
  it('uses an item on Slither Wing, not on the strongest Pokémon', () => {
    const { g, p } = bugAiGame('Cynthia', ['Pinsir', 'Volbeat', 'Slither Wing']);
    p.hand.push(item('X Attack'));
    const bugs = () => g.players[0].board.map(u => u.atk + u.hp);
    const before = bugs();
    aiTurn(g, p);
    // Slither Wing's cast gave every Bug +3/+3 (the item's own buff goes to Slither Wing).
    expect(p.hand.some(h => h.kind === 'item')).toBe(false);
    const after = p.board.map(u => u.atk + u.hp);
    expect(after[0] - before[0]).toBeGreaterThanOrEqual(6);
    expect(after[2] - before[2]).toBeGreaterThan(after[0] - before[0]);
  });
});
