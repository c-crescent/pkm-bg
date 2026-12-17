/** The Python checks (tools/*.py) as automated tests, plus engine coverage of every card and item. */
import { describe, expect, it } from 'vitest';
import { buildData } from '../scripts/build-data';
import cardsJson from '../src/data/cards.json';
import itemsJson from '../src/data/items.json';
import trainersJson from '../src/data/trainers.json';
import { CARDS, ITEMS, RULES, SHOP_CARDS, TRAINERS, card } from '../src/core/data';
import { CARD_FX, ITEM_FX } from '../src/core/effects';

const MVP_TYPES = ['Fire', 'Water', 'Grass', 'Psychic', 'Fighting', 'Dark', 'Normal', 'Dragon'];
const roster = CARDS.filter(c => !c.special && !c.token);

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

describe('stat guide (docs/type-rework.md)', () => {
  it('gives every card the total of its level, except Magikarp', () => {
    const levels = [[4, 5], [5, 6, 7], [6, 7, 8], [8, 9, 11], [10, 11, 13], [12, 14, 16]];
    for (const c of roster) if (c.name !== 'Magikarp') expect(levels[c.badge - 1], c.name).toContain(c.atk + c.hp);
  });
  it('never lowers Atk or HP on evolution', () => {
    for (const c of CARDS) {
      if (!c.from) continue;
      const prev = card(c.from);
      expect(c.atk, c.name).toBeGreaterThanOrEqual(prev.atk);
      expect(c.hp, c.name).toBeGreaterThanOrEqual(prev.hp);
    }
  });
  it('has 3 tokens, none of them in the shop', () => {
    expect(CARDS.filter(c => c.token).map(c => c.name)).toEqual(['Sunkern', 'Sunflora', 'Poochyena']);
    expect(SHOP_CARDS.length).toBe(137);
  });
  it('marks every Move, outlet and Training card as one', () => {
    for (const c of CARDS) {
      const fx = CARD_FX[c.name];
      expect(!!fx.move, c.name).toBe(/(^|\. )Move: /.test(c.text));
      expect(!!fx.outlet, c.name).toBe(/Outlet: /.test(c.text));
      expect(!!fx.training, c.name).toBe(/Training \(/.test(c.text));
      for (const [word, kind] of [['Rest', 'rest'], ['Aftermath', 'aftermath'], ['Send Out', 'sendOut'], ['Runaway', 'runaway'], ['Prankster', 'prankster'], ['Strike', 'strike'], ['Teleport', 'teleport']] as const) {
        expect(!!fx[kind], `${c.name} ${word}`).toBe(new RegExp(`(^|\\. )(\\w+( Out)? and )?${word}( and \\w+)?(, and [^:]+)?: `).test(c.text));
      }
    }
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
  it('has 47 items: 21 type, 15 neutral, 11 evolution', () => {
    expect(ITEMS.length).toBe(47);
    expect(ITEMS.filter(i => i.kind === 'Type').length).toBe(21);
    expect(ITEMS.filter(i => i.kind === 'Neutral').length).toBe(15);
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
  it('has 9 MVP trainers: 5 active, 3 passive, 1 start-of-game', () => {
    expect(TRAINERS.map(t => t.name)).toEqual(['Flannery', 'Nessa', 'Erika', 'Sabrina', 'Maylene', 'Karen', 'Nemona', 'Cynthia', 'Sonia']);
    expect(TRAINERS.filter(t => t.kind === 'active').length).toBe(5);
    expect(TRAINERS.filter(t => t.kind === 'passive').length).toBe(3);
    expect(TRAINERS.filter(t => t.kind === 'start').length).toBe(1);
  });
});
