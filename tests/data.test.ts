/** The Python checks (tools/*.py) as automated tests, plus engine coverage of every card and item. */
import { describe, expect, it } from 'vitest';
import { buildData } from '../scripts/build-data';
import cardsJson from '../src/data/cards.json';
import itemsJson from '../src/data/items.json';
import trainersJson from '../src/data/trainers.json';
import { CARDS, ITEMS, RULES, TRAINERS, card } from '../src/core/data';
import { CARD_FX, ITEM_FX } from '../src/core/effects';

const MVP_TYPES = ['Fire', 'Water', 'Grass', 'Psychic', 'Fighting', 'Dark', 'Normal', 'Dragon'];
const roster = CARDS.filter(c => !c.special);

describe('generated data', () => {
  it('is in sync with the docs (run `npm run data` after editing docs)', () => {
    const d = buildData();
    expect(cardsJson).toEqual(JSON.parse(JSON.stringify(d.cards)));
    expect(itemsJson).toEqual(JSON.parse(JSON.stringify(d.items)));
    expect(trainersJson).toEqual(JSON.parse(JSON.stringify(d.trainers)));
  });
});

describe('roster (tools/roster_check.py)', () => {
  it('has 137 cards, 14/17/28/33/26/19 per badge', () => {
    expect(roster.length).toBe(137);
    expect([1, 2, 3, 4, 5, 6].map(b => roster.filter(c => c.badge === b).length)).toEqual([14, 17, 28, 33, 26, 19]);
  });
  it('hits 21 cards per type at the per-badge targets', () => {
    for (const t of MVP_TYPES) {
      const target = t === 'Dragon' ? [0, 1, 4, 6, 6, 4] : [2, 3, 4, 5, 4, 3];
      const got = [1, 2, 3, 4, 5, 6].map(b => roster.filter(c => c.badge === b && c.types.includes(t as never)).length);
      expect(got, t).toEqual(target);
    }
  });
  it('follows the full-lines rule and puts each stage above the last', () => {
    for (const c of roster) {
      if (!c.from) continue;
      const prev = card(c.from);
      expect(prev.badge, `${c.name} above ${c.from}`).toBeLessThan(c.badge);
    }
  });
  it('gives each evolving Pokémon at most one triple branch', () => {
    for (const c of roster) expect(c.evolutions.filter(e => e.method === 'triple').length, c.name).toBeLessThanOrEqual(1);
  });
  it('has 13 legendaries or mythicals among the 19 Badge 6 cards', () => {
    const b6 = roster.filter(c => c.badge === 6);
    expect(b6.filter(c => c.legendary).length).toBe(13);
  });
  it('has 5 special forms', () => {
    expect(CARDS.filter(c => c.special).map(c => c.name).sort()).toEqual(['G-Max Eevee', 'Mega Charizard X', 'Mega Charizard Y', 'Mega Gardevoir', 'Mega Gengar']);
  });
});

describe('cards (tools/cards_check.py)', () => {
  it('keeps every card with text under its badge budget', () => {
    for (const c of roster) expect(c.atk + c.hp, c.name).toBeLessThan(RULES.budget[c.badge - 1]);
  });
  it('has an effect entry for every card', () => {
    for (const c of CARDS) expect(CARD_FX[c.name], c.name).toBeDefined();
    for (const k of Object.keys(CARD_FX)) expect(CARDS.some(c => c.name === k), k).toBe(true);
  });
  it('gives the keyword cards their keywords', () => {
    const kw = (n: string) => CARD_FX[n].kw ?? [];
    for (const c of CARDS) {
      const text = c.text;
      if (/^Sturdy\.|\. Sturdy\.|Toxic\. Sturdy/.test(text)) expect(kw(c.name), c.name).toContain('revive');
      if (/(^|\. )Toxic\./.test(text)) expect(kw(c.name), c.name).toContain('poisonous');
      if (/(^|\. )Stalwart\./.test(text)) expect(kw(c.name), c.name).toContain('shield');
      if (/(^|\. )Sweep\./.test(text)) expect(kw(c.name), c.name).toContain('cleave');
      if (/(^|\. )Double Hit\./.test(text)) expect(kw(c.name), c.name).toContain('doubleAttack');
      if (/(^|\. )Magic Guard\./.test(text)) expect(kw(c.name), c.name).toContain('effectImmune');
      expect(kw(c.name).includes('taunt'), c.name).toBe(/(^|\. )Follow Me\./.test(text));
    }
  });
});

describe('items (tools/items_check.py)', () => {
  it('has 46 items: 21 type, 14 neutral, 11 evolution', () => {
    expect(ITEMS.length).toBe(46);
    expect(ITEMS.filter(i => i.kind === 'Type').length).toBe(21);
    expect(ITEMS.filter(i => i.kind === 'Neutral').length).toBe(14);
    expect(ITEMS.filter(i => i.kind === 'Evolution').length).toBe(11);
  });
  it('gives each type 3 items at Badges 3/4/5, and Normal none', () => {
    for (const t of MVP_TYPES) {
      const b = ITEMS.filter(i => i.type === t).map(i => i.badge).sort();
      expect(b, t).toEqual(t === 'Normal' ? [] : [3, 4, 5]);
    }
  });
  it('has costs 1–3 and badges 1–6', () => {
    for (const i of ITEMS) { expect(i.cost).toBeGreaterThanOrEqual(1); expect(i.cost).toBeLessThanOrEqual(3); expect(i.badge).toBeGreaterThanOrEqual(1); expect(i.badge).toBeLessThanOrEqual(6); }
  });
  it('matches evolution items to the roster exactly', () => {
    const need = roster.filter(c => c.from && c.method !== 'triple').map(c => `${c.from}>${c.name}>${c.method}`).sort();
    const have = ITEMS.filter(i => i.kind === 'Evolution').flatMap(i => i.evolutions!.map(e => `${e.from}>${e.to}>${i.name}`)).sort();
    expect(have).toEqual(need);
  });
  it('has an effect for every non-evolution item', () => {
    for (const i of ITEMS) if (i.kind !== 'Evolution') expect(ITEM_FX[i.name], i.name).toBeDefined();
  });
});

describe('trainers', () => {
  it('has 9 MVP trainers: 4 active, 3 passive, 2 start-of-game', () => {
    expect(TRAINERS.map(t => t.name)).toEqual(['Flannery', 'Nessa', 'Erika', 'Sabrina', 'Maylene', 'Karen', 'Nemona', 'Cynthia', 'Sonia']);
    expect(TRAINERS.filter(t => t.kind === 'active').length).toBe(4);
    expect(TRAINERS.filter(t => t.kind === 'passive').length).toBe(3);
    expect(TRAINERS.filter(t => t.kind === 'start').length).toBe(2);
  });
});
