/**
 * Stand-ins for the Psychic cards (0.10), under their Battlegrounds names, so the Deity and the discards can be tested before the
 * Pokémon are picked. A test file adds the cards with `vi.mock('../src/data/cards.json', …stubJson)` and their effects with `stubEffects()`.
 * Once the real cards are in, test those instead and delete this.
 */
import type { CARD_FX as Fx, CardFx, Ctx, FxUnit } from '../src/core/effects';
import type { CardDef, PType } from '../src/core/types';

const CARDS: [name: string, badge: number, atk: number, hp: number, token?: boolean][] = [
  ['Joyous', 1, 2, 3], ['Zoatroid', 1, 3, 2],
  ['Brain Rotter', 2, 3, 4], ['Underrot Spawn', 2, 2, 1], ['Wandering Willbreaker', 2, 1, 3],
  ['Abyssal Envoy', 3, 2, 2], ['Drifting Sacrifice', 3, 2, 1], ['Erupting Eyestalk', 3, 1, 6], ['Faceless Necromancer', 3, 5, 1],
  ["Cutthroat K'Thir", 4, 4, 4], ['Faceless Operative', 4, 4, 2], ['Mindbending Recruiter', 4, 6, 2], ['Sickly Ooze', 4, 4, 6], ['Underrot Infestor', 4, 6, 4],
  ["Harbinger Aph'lass", 5, 3, 6], ["Mindbender Ghur'sha", 5, 3, 9], ['Ominous Ooze', 5, 5, 3], ['Shambling Shadowfiend', 5, 4, 8],
  ['Merciless Warden', 6, 5, 11], ['Tainted Tormentor', 6, 6, 11], ['The Shadow of Doubt', 6, 10, 10],
  ['Tentacle', 1, 1, 1, true], ['Growing Ooze', 1, 2, 1, true],
];
const defs: CardDef[] = CARDS.map(([name, badge, atk, hp, token], i) => ({
  name, badge, atk, hp, types: ['Psychic'], text: '', dex: 201, legendary: false, section: 'Psychic', line: 9000 + i,
  from: null, method: null, evolutions: [], token: !!token, special: false, specialFrom: null, lobby: null,
}));
export const stubJson = (real: { default: unknown }) => ({ default: [...(real.default as CardDef[]), ...defs] });

export const PSYCHIC: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Psychic'];

const psychic = (c: Ctx, u: FxUnit) => c.is(u, 'Psychic');
const FX: Record<string, CardFx> = {
  Tentacle: {},
  'Growing Ooze': { teleport: c => { const k = c.counter('oozes', 1); c.buff(c.friends(), 2 * k, k); c.deity(2 * k, k); } },
  Joyous: { debut: c => c.deity(2 * c.m, c.m) },
  Zoatroid: { runaway: c => c.addCard('Tentacle') },
  'Brain Rotter': { activateDiscard: 'one', activate: c => c.deity(2 * c.m, 2 * c.m) },
  'Underrot Spawn': { aftermath: c => { c.summon('Tentacle'); c.buff(c.friends(), c.m, 0); } },
  'Wandering Willbreaker': { runaway: c => c.getPair('item') },
  'Abyssal Envoy': { activateDiscard: 'one', activate: c => c.randomItem(c.m) },
  'Drifting Sacrifice': { kw: ['taunt', 'revive'], aftermath: c => c.deity(2 * c.m, c.m) },
  'Erupting Eyestalk': { on: { summon: (c, ev) => { if (psychic(c, ev.unit) && ev.unit.uid !== c.self.uid) { c.buff(c.self, 2, 1); c.deity(2, 1); } } } },
  'Faceless Necromancer': { kw: ['revive'], activateDiscard: 'one', activate: c => c.tempBuff(c.friends(u => psychic(c, u) && !c.has(u, 'revive'))[0], 0, 0, ['revive']) },
  "Cutthroat K'Thir": { on: { discard: c => { c.buff(c.self, 4 * c.m, 4 * c.m); c.deity(4 * c.m, 4 * c.m); } } },
  'Faceless Operative': { runaway: c => c.getPair('pokemon', { types: ['Psychic'] }) },
  'Mindbending Recruiter': { activateDiscard: 'one', activate: c => { c.randomPokemon({ types: ['Psychic'] }); } },
  'Sickly Ooze': { strike: c => c.addCard('Growing Ooze') },
  'Underrot Infestor': { aftermath: c => { for (let i = 0; i < 2; i++) c.summon('Tentacle', { atk: c.self.atk }); } },
  "Harbinger Aph'lass": { on: { discard: c => { const k = c.progress(c.self, 'lvl', 1); c.deity(k, k); } } },
  "Mindbender Ghur'sha": { on: { discard: c => c.buff(c.others(), 4 * c.m, 4 * c.m) } },
  'Ominous Ooze': { debut: c => c.addCard('Growing Ooze'), aftermath: c => c.addCard('Growing Ooze') },
  'Shambling Shadowfiend': { activateDiscard: 'near', activate: c => c.goldNow(c.discarded() * c.m) },
  'Merciless Warden': { retaliateN: 4, retaliate: c => { const l = c.enemies(); if (l.length) c.hurt(l.reduce((a, b) => (b.hp > a.hp ? b : a)), c.self.atk); } },
  'Tainted Tormentor': { on: { summon: (c, ev) => { if (psychic(c, ev.unit) && ev.unit.uid !== c.self.uid) c.buff(ev.unit, 5 * (1 + c.counter('discards')), 0); } } },
  'The Shadow of Doubt': { on: { bench: c => c.deity(5 * c.m, 5 * c.m) } },
};
export const stubEffects = (to: typeof Fx) => { Object.assign(to, FX); };
