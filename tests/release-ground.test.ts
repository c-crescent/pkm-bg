/** The five trainers of the Ground release (docs/GDD.md §4.1): Rika and Hapu for Ground; Marnie, Candice and Lillie, neutral. */
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { RULES, card } from '../src/core/data';
import { Game } from '../src/core/game';
import { Rng } from '../src/core/rng';
import type { Player } from '../src/core/types';
import { isType, unitKeywords } from '../src/core/units';
import { GROUND, give, newGame, put, setShop, side, unit, use } from './helpers';

const at = (trainer: string, badge = 1, seed = 1) => {
  const { g, p } = newGame(seed, trainer, GROUND);
  p.badge = badge; p.gold = 10;
  return { g, p };
};
const frozen = (p: Player) => [...p.shop, ...p.itemShop].filter(Boolean).map(s => s!.frozen);

describe('Rika: Muddy Partner', () => {
  it('starts with a 2/2 Paldean Wooper with Toxic, of every type', () => {
    const { g, p } = at('Rika');
    expect(p.board.map(u => [u.card, u.atk, u.hp])).toEqual([['Paldean Wooper', 2, 2]]);
    expect(unitKeywords(p.board[0])).toContain('poisonous');
    expect([...g.rotation, 'Normal' as const].every(t => isType('Paldean Wooper', t))).toBe(true);
    expect(card('Paldean Wooper').lobby).toBe('Ground');
    expect(g.players.filter(x => x !== p).every(x => !x.board.length)).toBe(true);
  });
  it('comes back with Toxic after spending it, if it has Sturdy', () => {
    const { g, p } = at('Rika');
    p.board[0].temp.kw.push('revive'); // As Karen's skill gives it.
    const c = new Combat([g.side(p), side([unit('Snorlax', { atk: 5, hp: 500 }), unit('Snorlax', { atk: 5, hp: 500 })])], new Rng(1), { record: true });
    const r = c.run();
    expect(r.frames.filter(f => f.text.includes("Paldean Wooper's Toxic makes")).length).toBe(2);
  });
  it('3 of them make a Shiny one', () => {
    const { g, p } = at('Rika');
    give(g, p, 'Paldean Wooper'); g.addCard(p, 'Paldean Wooper');
    expect([...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))].map(u => [u.card, u.shiny, u.atk, u.hp])).toEqual([['Paldean Wooper', true, 4, 4]]);
  });
});

describe('Hapu: Grand Trial', () => {
  it('Discovers a Pokémon of the turn\'s type, at your badge or lower, once a turn for ₽2', () => {
    const { g, p } = at('Hapu', 2);
    const type = p.trial!;
    expect(g.rotation).toContain(type);
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0];
    const options = pd.kind === 'discover' ? pd.options : [];
    expect(options.length).toBe(3);
    for (const n of options) { expect(isType(n, type), n).toBe(true); expect(card(n).badge).toBeLessThanOrEqual(2); }
    g.choose(0, 0);
    expect([p.gold, p.hand.length, g.useSkill(0).ok]).toEqual([8, 1, false]);
  });
  it('has another type every turn', () => {
    const { g, p } = at('Hapu');
    const seen = [p.trial!];
    for (let i = 0; i < 8; i++) { p.hp = 30; g.endTurn(); seen.push(p.trial!); }
    expect(seen.every((t, i) => g.rotation.includes(t) && t !== seen[i - 1])).toBe(true);
  });
});

describe('Marnie: Hangry Mode', () => {
  it('sells a Pokémon, and another one gains its Atk and HP', () => {
    const { g, p } = at('Marnie');
    const a = put(g, p, 'Snorlax'), b = put(g, p, 'Sunkern');
    a.atk = 7; a.hp = 9;
    const [atk, hp] = [b.atk, b.hp];
    expect(g.useSkill(0, a.uid).ok).toBe(true);
    expect(p.board).toEqual([b]);
    expect([b.atk, b.hp, p.gold, p.stats.sells]).toEqual([atk + 7, hp + 9, 11, 1]);
    put(g, p, 'Sunkern');
    expect(g.useSkill(0, b.uid).ok).toBe(false); // Once a turn.
  });
  it('sets off Runaway, and needs a second Pokémon', () => {
    const { g, p } = at('Marnie');
    const s = put(g, p, 'Sunflora');
    expect(g.skillInfo(p).usable).toBe(false);
    put(g, p, 'Snorlax');
    g.useSkill(0, s.uid);
    expect(p.hand.map(h => h.kind === 'unit' && h.unit.card)).toEqual(['Sunkern']);
  });
});

describe('Candice: Snow Day', () => {
  it('pays ₽2 for a Pokémon and sees one fewer', () => {
    const { g, p } = at('Candice');
    expect(p.shop.length).toBe(RULES.shopSlots[0] - 1);
    setShop(p, 'Sunkern');
    g.buy(0, 0);
    expect(p.gold).toBe(8);
  });
  it('keeps her Mart for the next turn and fills what she bought', () => {
    const { g, p } = at('Candice');
    g.buy(0, 0);
    const kept = p.shop[1]!.id, item = p.itemShop[0]!.id;
    g.endShop();
    expect(frozen(p)).toEqual([true, true]);
    g.fight();
    expect([p.shop[1]!.id, p.itemShop[0]!.id, p.shop.length, !!p.shop[0]]).toEqual([kept, item, 2, true]);
    expect(frozen(p)).toEqual([false, false, false]);
  });
});

describe("Lillie: Lillie's Determination", () => {
  it('gives ₽2 on turn 1 and ₽1 more each turn, once per game', () => {
    const { g, p } = at('Lillie');
    expect(g.determination(p)).toBe(2);
    g.endTurn(); g.endTurn();
    const had = p.gold;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(had + 4);
    g.endTurn();
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Already used this game' });
  });
  it('starts at ₽2 on the turn Ability Capsule gives it', () => {
    const { g, p } = at('Cynthia', 6);
    for (let i = 0; i < 4; i++) g.endTurn();
    p.skill = 'Lillie'; p.counters.skillSince = g.turn;
    expect(g.determination(p)).toBe(2);
  });
});

describe('Ability Capsule', () => {
  it('never offers Rika, and gives Hapu a type at once', () => {
    let got = false;
    for (let seed = 1; seed < 60; seed++) {
      const { g, p } = at('Cynthia', 6, seed);
      use(g, p, 'Ability Capsule');
      const pd = p.pending[0], names = pd.kind === 'option' ? pd.options.join(' ') : '';
      expect(names).not.toContain('Muddy Partner');
      const i = pd.kind === 'option' ? pd.options.findIndex(o => o.includes('Discover a Pokémon of one type')) : -1;
      if (i < 0) continue;
      g.choose(0, i);
      expect([p.skill, g.rotation.includes(p.trial!)]).toEqual(['Hapu', true]);
      got = true;
    }
    expect(got).toBe(true);
  });
});

it('bots play whole games with all five', () => {
  const g = new Game({ seed: 3, humans: 0, rotation: GROUND });
  const five = ['Rika', 'Hapu', 'Marnie', 'Candice', 'Lillie'];
  const names = [...five, 'Cynthia', 'Gloria', 'Rosa'];
  g.players.forEach((p, i) => { g.offers[p.id] = [names[i]]; g.pickTrainer(p.id, names[i]); });
  const used = new Set<string>();
  while (g.phase === 'recruit' && g.turn < 40) {
    g.endShop((x, p) => { aiTurn(x, p); if (p.skillUses && p.skill === p.trainer) used.add(p.trainer); });
    g.fight();
  }
  expect(g.phase).toBe('over');
  expect([...used].filter(n => five.includes(n)).sort()).toEqual(['Hapu', 'Lillie', 'Marnie']);
}, 60000);
