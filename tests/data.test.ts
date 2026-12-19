/** Checks of the cards, items and trainers, plus engine coverage of every card and item. */
import { describe, expect, it } from 'vitest';
import { buildData } from '../scripts/build-data';
import cardsJson from '../src/data/cards.json';
import itemsJson from '../src/data/items.json';
import trainersJson from '../src/data/trainers.json';
import { CARDS, ITEMS, SHOP_CARDS, TRAINERS, card } from '../src/core/data';
import { CARD_FX, ITEM_FX } from '../src/core/effects';
import { SHINY_TEXT } from '../src/core/shiny';

const MVP_TYPES = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark'] as const;
const roster = CARDS.filter(c => !c.special && !c.token);

describe('generated data', () => {
  it('is in sync with the docs (run `npm run data` after editing docs)', () => {
    const d = buildData();
    expect(cardsJson).toEqual(JSON.parse(JSON.stringify(d.cards)));
    expect(itemsJson).toEqual(JSON.parse(JSON.stringify(d.items)));
    expect(trainersJson).toEqual(JSON.parse(JSON.stringify(d.trainers)));
  });
});

describe('roster (docs/types-bg.md)', () => {
  it('has 148 Mart cards, 14/21/28/36/29/20 per badge', () => {
    expect(roster.length).toBe(148);
    expect([1, 2, 3, 4, 5, 6].map(b => roster.filter(c => c.badge === b).length)).toEqual([14, 21, 28, 36, 29, 20]);
  });
  it('puts each stage above the last, and every evolution is a triple', () => {
    for (const c of CARDS) {
      if (!c.from) continue;
      expect(card(c.from).badge, `${c.name} above ${c.from}`).toBeLessThan(c.badge);
      expect(c.method, c.name).toBe('triple');
    }
  });
  it('gives each evolving Pokémon at most one triple branch', () => {
    for (const c of roster) expect(c.evolutions.filter(e => e.method === 'triple').length, c.name).toBeLessThanOrEqual(1);
  });
  it('has 10 legendaries or mythicals among the 20 Badge 6 cards', () => {
    const b6 = roster.filter(c => c.badge === 6);
    expect(b6.length).toBe(20);
    expect(b6.filter(c => c.legendary).length).toBe(10);
  });
  it('gates the Normal type-support cards on their type being in the lobby', () => {
    const gated = CARDS.filter(c => c.lobby).map(c => `${c.name}:${c.lobby}`).sort();
    expect(gated).toEqual(['Cyclizar:Fire', 'Indeedee:Grass', 'Meowth:Water', 'Miltank:Fighting', 'Spinda:Dark', 'Squawkabilly:Flying']);
  });
  it('has no Psychic cards', () => {
    expect(CARDS.filter(c => c.types.includes('Psychic') && c.types[0] === 'Psychic')).toEqual([]);
  });
});

describe('stats', () => {
  it('never lowers Atk or HP on evolution', () => {
    for (const c of CARDS) {
      if (!c.from) continue;
      const prev = card(c.from);
      expect(c.atk, c.name).toBeGreaterThanOrEqual(prev.atk);
      expect(c.hp, c.name).toBeGreaterThanOrEqual(prev.hp);
    }
  });
  it('has 4 tokens, none of them in the Mart', () => {
    expect(CARDS.filter(c => c.token).map(c => c.name).sort()).toEqual(['Greavard', 'Mienfoo', 'Sunkern', 'Zubat']);
    expect(SHOP_CARDS.length).toBe(148);
  });
  it('marks every TM, Training and triggered card as one', () => {
    for (const c of CARDS) {
      const fx = CARD_FX[c.name];
      expect(!!fx.move, c.name).toBe(/(^|\. )TM( \([^)]+\))?: /.test(c.text));
      expect(!!fx.training, c.name).toBe(/Training \(/.test(c.text));
      expect(fx.activate ? `Activate (₽${fx.activateCost}): ` : null, c.name).toBe(/(?:^|\. )(Activate \(₽\d\): )/.exec(c.text)?.[1] ?? null);
      expect(!!fx.chooseOne, `${c.name} Choose One`).toBe(/^Choose One: /.test(c.text));
      expect(!!fx.retaliate, `${c.name} Retaliate`).toBe(/Retaliate \(\d\)/.test(c.text));
      for (const [word, kind] of [['Rest', 'rest'], ['Aftermath', 'aftermath'], ['Debut', 'debut'], ['Runaway', 'runaway'], ['Charge', 'strike']] as const) {
        // A trigger list such as "Debut, Aftermath and Charge: " names each of its triggers.
        const lists = [...c.text.matchAll(/(?:^|\. )([A-Z]\w*(?:, [A-Z]\w*)*(?: and [A-Z]\w*)?): /g)].map(m => m[1].split(/, | and /));
        expect(!!fx[kind], `${c.name} ${word}`).toBe(lists.some(l => l.includes(word)));
      }
    }
  });
});

describe('cards', () => {
  it('has an effect entry for every card', () => {
    for (const c of CARDS) expect(CARD_FX[c.name], c.name).toBeDefined();
    for (const k of Object.keys(CARD_FX)) expect(CARDS.some(c => c.name === k), k).toBe(true);
  });
  it('gives the keyword cards their keywords', () => {
    const kw = (n: string) => CARD_FX[n].kw ?? [];
    for (const c of CARDS) {
      const text = c.text;
      if (/(^|\. )Sturdy\./.test(text)) expect(kw(c.name), c.name).toContain('revive');
      if (/(^|\. )Toxic\./.test(text)) expect(kw(c.name), c.name).toContain('poisonous');
      if (/(^|\. )Stalwart\./.test(text)) expect(kw(c.name), c.name).toContain('shield');
      expect(kw(c.name).includes('cleave'), c.name).toBe(/(^|\. )Spread\./.test(text));
      if (/(^|\. )Double Hit\./.test(text)) expect(kw(c.name), c.name).toContain('doubleAttack');
      expect(kw(c.name).includes('resilient'), c.name).toBe(/(^|\. )Resilient\./.test(text));
      expect(kw(c.name).includes('taunt'), c.name).toBe(/(^|\. )Taunt\./.test(text));
      expect(!!CARD_FX[c.name].magnet, c.name).toBe(/Magnet Pull/.test(text));
    }
  });
  it('has a Shiny text for every card with text, and it changes only where the effect doubles', () => {
    const withText = CARDS.filter(c => c.text).map(c => c.name);
    expect(Object.keys(SHINY_TEXT).sort()).toEqual([...withText].sort());
    // Keywords only, TM cards (the TM has its own Shiny text), and effects with nothing that doubles.
    const same = CARDS.filter(c => SHINY_TEXT[c.name] === c.text).map(c => c.name).sort();
    expect(same).toEqual(['Bouffalant', 'Cloyster', 'Croconaw', 'Darumaka', 'Delibird', 'Dhelmise', 'Ferroseed', 'Froakie',
      'Frogadier', 'Gastly', 'Greavard', 'Kartana', 'Lapras', 'Alomomola', 'Meowth', 'Mienfoo', 'Ogerpon', 'Quaquaval', 'Quaxly', 'Relicanth',
      'Silvally', 'Dodrio', 'Skarmory', 'Totodile', 'Volcanion', 'Zangoose'].sort());
  });
  it('gives a TM from a Shiny its doubled text', () => {
    const mv = (n: string, k: number) => CARD_FX[n].move!.text(() => 0, 0, k);
    expect(mv('Totodile', 2)).toBe('Give a Pokémon +4 Atk until your next turn.');
    expect(mv('Froakie', 2)).toBe('Give a Pokémon +2/+4 and Taunt until your next turn.');
    expect(mv('Relicanth', 2)).toBe('Gain ₽2.');
    expect(mv('Cloyster', 2)).toBe(mv('Cloyster', 1));
  });
});

describe('items (docs/items.md)', () => {
  it('has 67 items, all in the Mart: 19 gated to a type, 48 neutral', () => {
    expect(ITEMS.length).toBe(67);
    expect(ITEMS.filter(i => i.kind === 'Type').length).toBe(19);
    expect(ITEMS.filter(i => i.kind === 'Neutral').length).toBe(48);
  });
  it('has 56 Mart items in a lobby without Flying: the neutral ones and 8 gated to its types', () => {
    const gated = ITEMS.filter(i => i.kind === 'Type' && (MVP_TYPES as readonly string[]).includes(i.type!)).map(i => i.name);
    expect(gated.sort()).toEqual(['Big Root', 'Expert Belt', 'Gem Day', 'Lava Cookie', 'Miracle Seed', 'Muddy Water', 'Spell Tag', 'Weather Ball']);
  });
  it('has costs 1–5 and badges 1–6', () => {
    for (const i of ITEMS) { expect(i.cost).toBeGreaterThanOrEqual(1); expect(i.cost).toBeLessThanOrEqual(5); expect(i.badge).toBeGreaterThanOrEqual(1); expect(i.badge).toBeLessThanOrEqual(6); }
  });
  it('has an effect for every item', () => {
    for (const i of ITEMS) expect(ITEM_FX[i.name], i.name).toBeDefined();
  });
});

describe('trainers', () => {
  it('has 23 trainers: 12 active, 8 passive, 3 start-of-game', () => {
    expect(TRAINERS.map(t => t.name)).toEqual(['Flannery', 'Mela', 'Nessa', 'Lana', 'Erika', 'Gardenia', 'Sabrina', 'Maylene', 'Bea', 'Karen', 'Agatha', 'Skyla', 'Kahili',
      'Nemona', 'Cynthia', 'Dawn', 'Taunie', 'Briar', 'Sada', 'Gloria', 'Zinnia', 'Lusamine', 'Sonia']);
    expect(TRAINERS.filter(t => t.kind === 'active').length).toBe(12);
    expect(TRAINERS.filter(t => t.kind === 'passive').length).toBe(8);
    expect(TRAINERS.filter(t => t.kind === 'start').length).toBe(3);
  });
});
