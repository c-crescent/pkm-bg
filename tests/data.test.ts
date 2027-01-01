/** Checks of the cards, items and trainers, plus engine coverage of every card and item. */
import { describe, expect, it } from 'vitest';
import { buildData } from '../scripts/build-data';
import cardsJson from '../src/data/cards.json';
import itemsJson from '../src/data/items.json';
import trainersJson from '../src/data/trainers.json';
import trinketsJson from '../src/data/trinkets.json';
import { CARDS, ITEMS, SHOP_CARDS, TRAINERS, card } from '../src/core/data';
import { isDeity } from '../src/core/deity';
import { CARD_FX, ITEM_FX } from '../src/core/effects';
import { SHINY_TEXT } from '../src/core/shiny';

const MVP_TYPES = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Electric'] as const;
const roster = SHOP_CARDS;

describe('generated data', () => {
  it('is in sync with the docs (run `npm run data` after editing docs)', () => {
    const d = buildData();
    expect(cardsJson).toEqual(JSON.parse(JSON.stringify(d.cards)));
    expect(itemsJson).toEqual(JSON.parse(JSON.stringify(d.items)));
    expect(trainersJson).toEqual(JSON.parse(JSON.stringify(d.trainers)));
    expect(trinketsJson).toEqual(JSON.parse(JSON.stringify(d.trinkets)));
  });
});

describe('roster (docs/types-bg.md)', () => {
  it('has 276 Mart cards, 26/39/49/72/53/37 per badge', () => {
    expect(roster.length).toBe(276);
    expect([1, 2, 3, 4, 5, 6].map(b => roster.filter(c => c.badge === b).length)).toEqual([26, 39, 49, 72, 53, 37]);
  });
  it('puts each stage above the last, and every evolution is a triple', () => {
    for (const c of CARDS) {
      if (!c.from) continue;
      // A token (Badge 1) may triple into a Badge 1 card: Kricketot into Kricketune, Combee into Vespiquen.
      if (card(c.from).token) expect(card(c.from).badge, `${c.name} from ${c.from}`).toBeLessThanOrEqual(c.badge);
      else expect(card(c.from).badge, `${c.name} above ${c.from}`).toBeLessThan(c.badge);
      expect(c.method, c.name).toBe('triple');
    }
  });
  it('gives each evolving Pokémon at most one triple branch', () => {
    for (const c of roster) expect(c.evolutions.filter(e => e.method === 'triple').length, c.name).toBeLessThanOrEqual(1);
  });
  it('has 17 legendaries or mythicals among the 37 Badge 6 cards', () => {
    const b6 = roster.filter(c => c.badge === 6);
    expect(b6.length).toBe(37);
    expect(b6.filter(c => c.legendary).length).toBe(17);
    // Raikou and Tapu Koko are legendary too, at Badge 4.
    expect(roster.filter(c => c.legendary && c.badge === 4).map(c => c.name).sort()).toContain('Raikou');
  });
  it('gates the Normal type-support cards, and Clay, on their type being in the lobby', () => {
    const gated = CARDS.filter(c => c.lobby && !c.clay).map(c => `${c.name}:${c.lobby}`).sort();
    expect(gated).toEqual(['Audino:Electric', 'Cyclizar:Fire', 'Drampa:Dragon', 'Dunsparce:Bug', 'Indeedee:Grass', 'Meowth:Water', 'Miltank:Fighting', 'Porygon:Steel', 'Spinda:Dark', 'Squawkabilly:Flying', 'Stantler:Psychic', 'Ursaluna:Ground']);
    expect(CARDS.filter(c => c.clay).every(c => c.lobby === 'Ground')).toBe(true);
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
  it('has 26 tokens, the 7 Fossil Pokémon included, none of them in the Mart', () => {
    expect(CARDS.filter(c => c.token).map(c => c.name).sort()).toEqual(['Aerodactyl', 'Appletun', 'Applin', 'Bastiodon', 'Combee', 'Cranidos', 'Dipplin', 'Ekans', 'Falinks', 'Flapple', 'Greavard', 'Hydrapple', 'Kabuto', 'Kabutops', 'Klink', 'Kricketot', 'Mienfoo', 'Paldean Wooper', 'Rampardos', 'Rellor', 'Shieldon', 'Solosis', 'Sunkern', 'Unown', 'Weedle', 'Zubat']);
    expect(SHOP_CARDS.length).toBe(276);
  });
  it('marks every TM, Training and triggered card as one', () => {
    for (const c of CARDS) {
      const fx = CARD_FX[c.name];
      expect(!!fx.move, c.name).toBe(/(^|\. )TM( \([^)]+\))?: /.test(c.text));
      expect(!!fx.training, c.name).toBe(/Training \(/.test(c.text));
      expect(fx.activate ? `Activate (₽${fx.activateCost ?? 0}): ` : null, c.name).toBe(/(?:^|\. )(Activate \(₽\d\): )/.exec(c.text)?.[1] ?? null);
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
    for (const k of Object.keys(CARD_FX)) expect(CARDS.some(c => c.name === k) || isDeity(k), k).toBe(true);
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
      expect(!!CARD_FX[c.name].magnet, c.name).toBe(/(^|\. )Magnet Pull\./.test(text));
    }
  });
  it('has a Shiny text for every card with text (a fossil is never Shiny), and it changes only where the golden card does', () => {
    const withText = CARDS.filter(c => c.text && !c.fossil).map(c => c.name);
    expect(Object.keys(SHINY_TEXT).sort()).toEqual([...withText].sort());
    // Keywords only, TM cards (the TM has its own Shiny text), and effects whose golden card reads the same.
    const same = CARDS.filter(c => SHINY_TEXT[c.name] === c.text).map(c => c.name).sort();
    expect(same).toEqual(['Bagon', 'Beldum', 'Bouffalant', 'Combee', 'Dratini', 'Weedle', 'Cloyster', 'Croconaw', 'Darumaka', 'Delibird', 'Dhelmise', 'Ferroseed', 'Froakie',
      'Frogadier', 'Gastly', 'Greavard', 'Ekans', 'Paldean Wooper', 'Golduck', 'Alomomola', 'Manaphy', 'Meowth', 'Mienfoo', 'Ogerpon', 'Quaquaval', 'Quaxly', 'Psyduck',
      'Shieldon', 'Silvally', 'Dodrio', 'Minior', 'Totodile', 'Ursaluna', 'Volcanion', 'Zangoose'].sort());
  });
  it('gives a TM from a Shiny its doubled text', () => {
    const mv = (n: string, k: number) => CARD_FX[n].move!.text(() => 0, 0, k);
    expect(mv('Totodile', 2)).toBe('Give a Pokémon +4 Atk until your next turn.');
    expect(mv('Froakie', 2)).toBe('Give a Pokémon +2/+4 and Taunt until your next turn.');
    expect(mv('Psyduck', 2)).toBe('Gain ₽2.');
    expect(mv('Cloyster', 2)).toBe(mv('Cloyster', 1));
  });
});

describe('capitals (GDD §6.3a)', () => {
  it('capitalises the terms in every text', () => {
    const texts = [...CARDS, ...ITEMS, ...TRAINERS, ...trinketsJson].map(x => x.text).concat(Object.values(SHINY_TEXT));
    expect(texts.filter(t => /\b(badge|trinket|lesser|greater|fossil|gem|mart|feather|secret|present|emissary|shiny|tm|discover|excavat|incinerat|reviv|recoil|boxed|debut|aftermath|prankster|taunt|sturdy|stalwart|toxic|magnet pull)/.test(t))).toEqual([]);
  });
});

describe('items (docs/items.md)', () => {
  it('has 68 items, all in the Mart: 22 gated to a type, 46 neutral', () => {
    expect(ITEMS.length).toBe(68);
    expect(ITEMS.filter(i => i.kind === 'Type').length).toBe(22);
    expect(ITEMS.filter(i => i.kind === 'Neutral').length).toBe(46);
  });
  it('has 58 Mart items in a lobby without Flying: the neutral ones and 10 gated to its types', () => {
    const gated = ITEMS.filter(i => i.kind === 'Type' && (MVP_TYPES as readonly string[]).includes(i.type!)).map(i => i.name);
    expect(gated.sort()).toEqual(['Big Root', 'Cell Battery', 'Electric Memory', 'Expert Belt', 'Gem Day', 'Lava Cookie', 'Miracle Seed', 'Muddy Water', 'Spell Tag', 'Weather Ball']);
  });
  it('has costs 1–5 and badges 1–6', () => {
    for (const i of ITEMS) { expect(i.cost).toBeGreaterThanOrEqual(1); expect(i.cost).toBeLessThanOrEqual(5); expect(i.badge).toBeGreaterThanOrEqual(1); expect(i.badge).toBeLessThanOrEqual(6); }
  });
  it('has an effect for every item', () => {
    for (const i of ITEMS) expect(ITEM_FX[i.name], i.name).toBeDefined();
  });
});

describe('trainers', () => {
  it('has 55 trainers: 29 active, 19 passive, 7 start-of-game', () => {
    expect(TRAINERS.map(t => t.name)).toEqual(['Flannery', 'Mela', 'Nessa', 'Lana', 'Erika', 'Gardenia', 'Sabrina', 'Olympia', 'Maylene', 'Bea', 'Karen', 'Agatha', 'Rika', 'Hapu', 'Skyla', 'Kahili', 'Elesa', 'Iono',
      'Viola', 'Katy', 'Nemona', 'Cynthia', 'Dawn', 'Taunie', 'Briar', 'Sada', 'Gloria', 'Zinnia', 'Lusamine', 'Sonia', 'Ariana', 'Rosa', 'Gwynn', 'Emma', 'Roxie', 'Canari',
      'Iris', 'Clair', 'Lyra', 'Serena', 'Drasna', 'Geeta', 'Poppy', 'Jasmine', 'Penny', 'Perrin', 'Mallow', 'Hilda', 'Whitney', 'Acerola', 'Marnie', 'Candice', 'Lillie', 'Raifort', 'Lisia']);
    expect(TRAINERS.filter(t => t.kind === 'active').length).toBe(29);
    expect(TRAINERS.filter(t => t.kind === 'passive').length).toBe(19);
    expect(TRAINERS.filter(t => t.kind === 'start').length).toBe(7);
  });
});
