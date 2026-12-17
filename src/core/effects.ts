/**
 * Card and item effects. Every effect is written once against the Ctx interface, which has a
 * recruit-phase implementation (game.ts) and a combat implementation (combat.ts). In the recruit phase
 * effects that need combat (tokens, attacks) do nothing and stat gains are permanent (items.md §1).
 * The rules behind them are in docs/type-rework.md.
 */
import type { Keyword, PType, Taught } from './types';
import { card } from './data';
import type { Rng } from './rng';

const badgeOf = (name: string) => card(name).badge;

export interface FxUnit { uid: number; card: string; atk: number; hp: number; shiny: boolean }

export type GameEvent =
  | { type: 'recoil'; amount: number }
  | { type: 'discard'; unit: FxUnit | null }
  | { type: 'reroll' }
  | { type: 'play'; unit: FxUnit }
  /** A shop item was used. Once per item, however often its effect triggers. */
  | { type: 'itemUsed' }
  | { type: 'moveUsed' }
  | { type: 'gemUsed'; target: FxUnit; fromLucario: boolean }
  | { type: 'combatFought' }
  | { type: 'summon'; unit: FxUnit }
  | { type: 'faint'; unit: FxUnit }
  | { type: 'strike'; unit: FxUnit };

export type TriggerKind = 'sendOut' | 'rest' | 'anticipation' | 'runaway' | 'teleport' | 'prankster' | 'aftermath' | 'strike' | 'moxie';
/** What an "extra time" card can repeat. `use`: shop items, Moves and Gems from the hand used on a friendly Pokémon. */
export type ExtraKind = TriggerKind | 'move' | 'use';

export interface Ctx {
  mode: 'recruit' | 'combat';
  self: FxUnit;
  /** 2 on a Shiny (doubled text numbers), else 1. */
  m: number;
  rng: Rng;
  friends(f?: (u: FxUnit) => boolean): FxUnit[];
  others(f?: (u: FxUnit) => boolean): FxUnit[];
  is(u: FxUnit, ...types: PType[]): boolean;
  /** In combat, a Pokémon that already came back with Sturdy counts as having it: it can't use it again. */
  has(u: FxUnit, kw: Keyword): boolean;
  buff(u: FxUnit | FxUnit[] | undefined, atk: number, hp: number): void;
  give(u: FxUnit | undefined, kw: Keyword): void;
  /** Takes keywords away for this combat. */
  lose(u: FxUnit | undefined, ...kw: Keyword[]): void;
  /** Its stats without what ends next turn. */
  lasting(u: FxUnit): [number, number];
  /** The player's chosen target if it passes the filter, else a random one that does. */
  target(f: (u: FxUnit) => boolean): FxUnit | undefined;
  random<T>(list: T[]): T | undefined;
  adjacent(u: FxUnit): FxUnit[];
  gems(n: number): void;
  /** Uses a Gem on a Pokémon directly. In combat it lasts that combat. */
  useGem(u: FxUnit | undefined, fromLucario?: boolean): void;
  goldNow(n: number): void;
  goldNext(n: number): void;
  /** Grass Pokémon in the shop, for the rest of the game. */
  shopBuff(atk: number, hp: number): void;
  /** Pokémon of these types in the current shop only. */
  buffShop(types: PType[], atk: number, hp: number): void;
  shopCount(type: PType): number;
  darkBuff(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  itemBonus(atk: number, hp: number): void;
  armor(n: number): void;
  /** Reads or raises a counter; `turn:` ones reset each turn. Combat only reads them. */
  counter(key: string, delta?: number): number;
  recoil(n: number): void;
  /** Asks which shop Pokémon `into` absorbs, or with `mostHp` takes the one with the most HP. */
  absorb(into: FxUnit, mostHp?: boolean): void;
  discover(kind: 'pokemon' | 'item', filter: { maxBadge?: number; badge?: number; types?: PType[]; names?: string[] }, title: string, then?: (name: string) => void): void;
  choose(title: string, options: string[], then: (choice: number) => void): void;
  addItem(name: string): void;
  addCard(name: string): void;
  /** Random shop items the player could use: at their badge or lower, neutral or for a type on their board. */
  randomItem(n: number): void;
  /** A random Pokémon of the type, at the player's badge or lower. Returns its name if it reached the hand. */
  randomPokemon(type: PType): string | undefined;
  attackNow(u: FxUnit): void;
  /** Combat: the Pokémon this is attacking. */
  attackTarget(): FxUnit | undefined;
  /** Combat: makes the Pokémon that knocked this one out faint. */
  destroyKiller(): void;
  /** Combat: a token next to this one, if there is room. */
  summon(name: string, o?: { atk?: number; hp?: number; kw?: Keyword[] }): FxUnit | undefined;
  trigger(u: FxUnit | undefined, kind: TriggerKind): void;
  hasTrigger(u: FxUnit, kind: TriggerKind): boolean;
  /** Per-unit persistent progress. */
  progress(u: FxUnit, key: string, delta: number): number;
  teach(u: FxUnit, t: Taught): void;
}

export type Fx = (c: Ctx) => void;
type Handlers = { [K in GameEvent['type']]?: (c: Ctx, ev: Extract<GameEvent, { type: K }>) => void };

export interface Training { key: string; goal: number; label: string; count: (c: Ctx, ev: GameEvent) => number; reward: Fx }
/** A Move card. Without `aimed` it needs no target. */
export interface MoveFx { name: string; text: string; aimed: boolean; atk: number; hp: number; kw: Keyword[] }
/** Once per turn, discard a card to do this. `teleport`: the discarded card's Teleport triggers an extra time. */
export interface Outlet { fx?: Fx; teleport?: boolean }

export interface CardFx {
  kw?: Keyword[];
  sendOut?: Fx;
  rest?: Fx;
  anticipation?: Fx;
  runaway?: Fx;
  teleport?: Fx;
  prankster?: Fx;
  aftermath?: Fx;
  strike?: Fx;
  moxie?: Fx;
  training?: Training;
  on?: Handlers;
  /** "Your X trigger an extra time." */
  extra?: ExtraKind;
  move?: MoveFx;
  outlet?: Outlet;
  /** Undoes Recoil damage, with no limit (Game.recoil). Its gain is in `on.recoil`. */
  negates?: boolean;
  /** Rerolls each turn that cost Recoil 1 instead of money. */
  recoilRerolls?: number;
  /** The first time it faints each combat, it returns with full HP. */
  returns?: boolean;
  /** Which friendly Pokémon the player picks for this card's play effect, if any. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** For text that grows: what it gives now, from the player's counters. */
  now?: (counter: (key: string) => number) => string;
  /** Implemented in the engine (documented here so every card has an entry). */
  engine?: string;
}

const t = (...types: PType[]) => (c: Ctx, u: FxUnit) => c.is(u, ...types);
const ours = (c: Ctx, ...types: PType[]) => c.friends(u => c.is(u, ...types));
const rest = (c: Ctx, ...types: PType[]) => c.others(u => c.is(u, ...types));
const times = (n: number, f: () => void) => { for (let i = 0; i < n; i++) f(); };

/** Fire's payers: after another Pokémon of these types is played, Recoil 1 and gain stats. */
const burnOnPlay = (atk: number, hp: number, ...types: PType[]): Handlers['play'] => (c, ev) => {
  if (ev.unit.uid === c.self.uid || !c.is(ev.unit, ...types)) return;
  c.recoil(1);
  c.buff(c.self, atk * c.m, hp * c.m);
};

/** Water's big numbers: +1, and 1 more for every `per` Moves and items used this game. */
const tide = (counter: (key: string) => number, per: number) => 1 + Math.floor(counter('used') / per);
const tideNow = (per: number) => (counter: (key: string) => number) =>
  `Now +${tide(counter, per)}/+${tide(counter, per)}. ${counter('used')} used this game; improves again at ${(Math.floor(counter('used') / per) + 1) * per}.`;
const onWater = (gain: (c: Ctx) => [number, number]): Handlers['play'] => (c, ev) => {
  if (ev.unit.uid === c.self.uid || !c.is(ev.unit, 'Water')) return;
  const [a, h] = gain(c);
  c.buff(c.self, a * c.m, h * c.m);
};

const moveText = (atk: number, hp: number, kw: string) => `Give a Pokémon ${atk ? `+${atk}/+${hp}` : `+${hp} HP`}${kw} until your next turn.`;
const waterMove = (card: string, atk: number, hp: number, kw: Keyword[] = [], kwText = ''): MoveFx =>
  ({ name: `${card}'s Move`, text: moveText(atk, hp, kwText), aimed: true, atk, hp, kw });
const SPLASH: MoveFx = { name: 'Splash', text: 'It does nothing.', aimed: false, atk: 0, hp: 0, kw: [] };

const ripen = (n: number): Fx => c => c.shopBuff(n * c.m, n * c.m);
const ripenOnGrass = (n: number): Handlers['play'] => (c, ev) => { if (c.is(ev.unit, 'Grass')) c.shopBuff(n * c.m, n * c.m); };
const absorb: Fx = c => times(c.m, () => c.absorb(c.self));
const absorbHp: Fx = c => times(c.m, () => c.absorb(c.self, true));
const absorbHpEvery = (n: number): Handlers['play'] => (c, ev) => {
  if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Grass') && c.progress(c.self, 'grass', 1) % n === 0) absorbHp(c);
};
const absorbEvery = (n: number): Handlers['play'] => (c, ev) => {
  if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Grass') && c.progress(c.self, 'grass', 1) % n === 0) absorb(c);
};

/** Oddish's line: the card's own amount plus what earlier sales added. */
function oddish(atk: number, hp: number): CardFx {
  const give: Fx = c => c.buff(c.friends(), (atk + c.counter('oddishAtk')) * c.m, (hp + c.counter('oddishHp')) * c.m);
  return {
    aftermath: give,
    // "Extra time" cards repeat the buff, and each sale improves the line once (Game.sell).
    runaway: give,
    now: counter => `Now +${atk + counter('oddishAtk')}/+${hp + counter('oddishHp')}.`,
  };
}
/** What selling one adds to the whole line. */
export const ODDISH: Record<string, [number, number]> = { Oddish: [0, 1], Gloom: [1, 1], Vileplume: [2, 2] };

const getCard = (name: string): Fx => c => times(c.m, () => c.addCard(name));
const getItems = (n: number): Fx => c => c.randomItem(n * c.m);
const perDiscard = (atk: number, hp: number): Fx => c => {
  const n = c.counter('turn:discards') * c.m;
  if (n) c.buff(ours(c, 'Psychic'), atk * n, hp * n);
};
const lastingDark = (atk: number, hp: number): Fx => c => c.darkBuff(atk * c.m, hp * c.m);
const itemPower = (atk: number, hp: number): Fx => c => c.itemBonus(atk * c.m, hp * c.m);
const gemPower = (atk: number, hp: number): Fx => c => c.gemBonus(atk * c.m, hp * c.m);
const gain = (atk: number, hp: number): Fx => c => c.buff(c.self, atk * c.m, hp * c.m);
const training = (key: string, goal: number, label: string, count: Training['count'], reward: Fx): Training => ({ key, goal, label, count, reward });
const count = (type: GameEvent['type']): Training['count'] => (_c, ev) => (ev.type === type ? 1 : 0);

export const CARD_FX: Record<string, CardFx> = {
  // ───────────── Fire: Recoil, rerolls ─────────────
  Charmander: { on: { play: burnOnPlay(2, 1, 'Fire') } },
  Charmeleon: { on: { play: burnOnPlay(2, 1, 'Fire'), reroll: gain(1, 1) } },
  Charizard: { on: { play: burnOnPlay(2, 1, 'Fire'), reroll: c => c.buff(ours(c, 'Fire'), c.m, c.m) } },
  'Mega Charizard X': { kw: ['cleave'], on: { play: burnOnPlay(4, 2, 'Fire', 'Dragon'), reroll: c => c.buff(ours(c, 'Fire', 'Dragon'), 2 * c.m, 2 * c.m) } },
  'Mega Charizard Y': { on: { play: burnOnPlay(4, 2, 'Fire'), reroll: c => c.buff(ours(c, 'Fire'), 3 * c.m, 3 * c.m) } },
  Vulpix: { negates: true, on: { recoil: gain(0, 2) } },
  Ninetales: { negates: true, on: { recoil: c => { c.buff(c.self, 0, 2 * c.m); c.buff(rest(c, 'Fire'), 0, c.m); } } },
  Flareon: { negates: true, on: { recoil: gain(2, 2) } },
  Scorbunny: { on: { recoil: gain(1, 1) } },
  Raboot: { on: { recoil: c => { c.buff(c.self, c.m, c.m); c.buff(rest(c, 'Fire'), c.m, 0); } } },
  Cinderace: { on: { recoil: c => c.buff(ours(c, 'Fire'), c.m, c.m) } },
  Chimchar: { sendOut: c => { c.recoil(1); c.gems(c.m); } },
  Monferno: { recoilRerolls: 2, sendOut: c => { c.recoil(1); c.gems(c.m); } },
  Infernape: { recoilRerolls: 2, sendOut: c => c.recoil(1), on: { recoil: c => c.gems(c.m) } },
  Charcadet: { sendOut: c => times(c.m, () => { const n = c.randomPokemon('Fire'); if (n) c.recoil(badgeOf(n)); }) },
  Armarouge: { sendOut: c => times(c.m, () => c.discover('pokemon', { types: ['Fire', 'Psychic'] }, 'Armarouge: Discover a Fire or Psychic Pokémon', n => c.recoil(badgeOf(n)))) },
  Torkoal: { kw: ['taunt'], aftermath: c => times(c.m, () => c.randomPokemon('Fire')) },
  'Ho-Oh': { returns: true },
  Reshiram: { kw: ['cleave'], on: { itemUsed: c => c.recoil(1), recoil: c => c.buff(ours(c, 'Fire', 'Dragon'), 2 * c.m, c.m) } },

  // ───────────── Water: Moves, the count, Rest ─────────────
  Magikarp: { move: SPLASH },
  Gyarados: { move: SPLASH, on: { moveUsed: gain(4, 4) } },
  Totodile: { on: { play: onWater(() => [1, 0]) } },
  Croconaw: { on: { play: onWater(c => { const n = tide(c.counter, 6); return [n, n]; }) }, now: tideNow(6) },
  Feraligatr: { on: { play: onWater(c => { const n = tide(c.counter, 4); return [n, n]; }) }, now: tideNow(4) },
  Froakie: { move: waterMove('Froakie', 1, 1) },
  Frogadier: { move: waterMove('Frogadier', 1, 1), aftermath: c => { const n = tide(c.counter, 6) * c.m; c.buff(ours(c, 'Water'), n, n); }, now: tideNow(6) },
  Greninja: { move: waterMove('Greninja', 1, 1), aftermath: c => { const n = tide(c.counter, 4) * c.m; c.buff(ours(c, 'Water', 'Dark'), n, n); }, now: tideNow(4) },
  Shellder: { move: waterMove('Shellder', 0, 4, ['taunt'], ' and Follow Me') },
  Cloyster: { move: waterMove('Cloyster', 0, 4, ['taunt', 'shield'], ', Follow Me and Stalwart') },
  Quaxly: { on: { moveUsed: gain(1, 0) } },
  Quaxwell: { on: { moveUsed: gain(1, 1) } },
  Quaquaval: { on: { moveUsed: c => { c.buff(c.self, c.m, c.m); c.gems(c.m); } } },
  Wailmer: { engine: 'Moves used on it are permanent (Game.useMove).' },
  Wailord: { engine: 'Moves used on it or the Pokémon next to it are permanent (Game.useMove).' },
  Kyogre: { extra: 'move' },
  Psyduck: { rest: c => c.buff(c.random(rest(c, 'Water')), c.m, c.m) },
  Golduck: { rest: c => c.buff(rest(c, 'Water'), c.m, c.m) },
  Vaporeon: { rest: c => c.buff(c.adjacent(c.self), 3 * c.m, 3 * c.m) },
  Tatsugiri: { rest: c => { const n = c.counter('turn:items') * c.m; if (n) c.buff(ours(c, 'Water', 'Dragon'), n, n); } },
  Palkia: { kw: ['cleave'], rest: c => { const n = (c.counter('turn:items') + c.counter('turn:moves')) * c.m; if (n) c.buff(ours(c, 'Water', 'Dragon'), n, n); } },

  // ───────────── Grass: shop buffs, Absorb, Sunkern, Runaway ─────────────
  Treecko: { sendOut: c => { const n = c.shopCount('Grass') * c.m; if (n) c.buff(c.self, n, n); } },
  Grovyle: { sendOut: absorb, on: { play: absorbEvery(3) } },
  Sceptile: { sendOut: absorbHp, on: { play: absorbHpEvery(2) } },
  Rowlet: { sendOut: c => c.buff(c.target(u => u.uid !== c.self.uid && c.is(u, 'Grass')), c.m, c.m), target: (c, u) => u.uid !== c.self.uid && c.is(u, 'Grass') },
  Dartrix: { sendOut: c => c.buff(rest(c, 'Grass'), c.m, c.m) },
  Decidueye: { sendOut: c => c.buff(ours(c, 'Grass', 'Psychic'), 3 * c.m, 3 * c.m), teleport: c => c.buff(ours(c, 'Grass', 'Psychic'), 3 * c.m, 3 * c.m) },
  Snivy: { sendOut: ripen(1) },
  Servine: { on: { play: ripenOnGrass(1) } },
  Serperior: { on: { play: ripenOnGrass(2) } },
  Oddish: oddish(0, 1),
  Gloom: oddish(1, 1),
  Vileplume: oddish(2, 2),
  Applin: { runaway: getCard('Sunkern') },
  Flapple: { runaway: getCard('Sunkern'), on: { itemUsed: c => c.shopBuff(c.m, 0) } },
  Appletun: { runaway: getCard('Sunkern'), on: { itemUsed: c => c.shopBuff(0, c.m) } },
  Larvesta: { on: { reroll: c => c.buffShop(['Fire', 'Grass'], c.m, c.m) } },
  Volcarona: { on: { reroll: c => c.buffShop(['Fire', 'Grass'], 3 * c.m, 3 * c.m) } },
  Tropius: { kw: ['taunt'], sendOut: getCard('Sunkern'), aftermath: getCard('Sunkern') },
  Leafeon: { rest: getCard('Sunkern') },
  Celebi: { on: { discard: ripen(1) } },
  Shaymin: { engine: 'Doubles lasting shop buffs (Game.shopBuff).' },
  Sunkern: {},
  Sunflora: { sendOut: ripen(1) },

  // ───────────── Psychic: discards, Prankster ─────────────
  Abra: {
    teleport: c => { const n = (1 + c.counter('abraDiscarded')) * c.m; c.buff(ours(c, 'Psychic'), n, n); },
    now: counter => `Now +${1 + counter('abraDiscarded')}/+${1 + counter('abraDiscarded')}.`,
    engine: 'Game.discard raises the Abra counter after the Teleport resolves.',
  },
  Kadabra: { sendOut: getCard('Abra'), aftermath: getCard('Abra') },
  Alakazam: { sendOut: getCard('Abra'), anticipation: getCard('Abra') },
  Spoink: { kw: ['taunt'], outlet: { fx: gain(2, 2) } },
  Grumpig: { kw: ['taunt'], outlet: { fx: c => { c.buff(c.self, 2 * c.m, 2 * c.m); c.randomItem(c.m); } } },
  Mewtwo: { outlet: { teleport: true } },
  Ralts: { on: { discard: gain(1, 1) } },
  Kirlia: { on: { discard: c => c.buff(ours(c, 'Psychic'), c.m, c.m) } },
  Gardevoir: { on: { discard: c => c.buff(ours(c, 'Psychic'), 3 * c.m, 3 * c.m) } },
  'Mega Gardevoir': { outlet: { fx: c => times(c.m, () => c.randomPokemon('Psychic')) }, on: { discard: c => c.buff(ours(c, 'Psychic'), 4 * c.m, 4 * c.m) } },
  Gallade: { kw: ['doubleAttack'], on: { discard: c => c.buff(ours(c, 'Psychic', 'Fighting'), c.m, c.m) } },
  Espeon: { on: { discard: (c, ev) => { if (ev.unit) c.buff(c.self, ev.unit.atk * c.m, ev.unit.hp * c.m); } } },
  Misdreavus: { prankster: perDiscard(1, 1) },
  Mismagius: { prankster: perDiscard(2, 1) },

  // ───────────── Fighting: Gems, Double Hit ─────────────
  Machop: { strike: c => times(c.m, () => c.useGem(c.self)) },
  Machoke: { strike: c => { for (const u of [c.self, ...c.adjacent(c.self)]) times(c.m, () => c.useGem(u)); } },
  Machamp: { kw: ['doubleAttack'], strike: c => { for (const u of c.friends()) times(c.m, () => c.useGem(u)); } },
  Riolu: { sendOut: c => c.gems(2 * c.m) },
  Lucario: {
    sendOut: c => c.gems(2 * c.m),
    on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid && !ev.fromLucario) times(c.m, () => c.useGem(c.random(c.others()), true)); } },
  },
  Meditite: { outlet: { fx: c => c.gems(2 * c.m) } },
  Medicham: { outlet: { fx: c => c.gems(2 * c.m) }, on: { discard: c => c.gems(c.m) } },
  Mankey: { strike: c => c.gems(c.m) },
  Primeape: { strike: c => { c.gems(c.m); c.gemBonus(c.m, 0); } },
  Timburr: { sendOut: gemPower(0, 1) },
  Gurdurr: { sendOut: gemPower(0, 1), aftermath: gemPower(0, 1) },
  Conkeldurr: { sendOut: gemPower(1, 1), aftermath: gemPower(1, 1) },
  Hawlucha: { kw: ['doubleAttack'], prankster: c => c.attackNow(c.self) },
  Kubfu: { training: training('kubfu', 8, 'trigger 8 friendly Strikes', count('strike'), c => times(c.m, () => c.addItem('Scroll of Darkness'))) },
  Urshifu: { strike: c => times(c.m, () => c.trigger(c.random(c.friends(u => c.hasTrigger(u, 'aftermath'))), 'aftermath')) },
  Zamazenta: { kw: ['taunt'], extra: 'strike' },
  Terrakion: { kw: ['shield'], rest: c => { for (const u of c.friends()) times(c.m, () => c.useGem(u)); } },

  // ───────────── Dark: tokens, lasting buffs, Sturdy ─────────────
  Zubat: { aftermath: c => c.buff(ours(c, 'Dark'), c.m, 0) },
  Golbat: { aftermath: lastingDark(1, 0) },
  Crobat: { aftermath: lastingDark(2, 0) },
  Umbreon: { kw: ['taunt'], aftermath: lastingDark(1, 2) },
  Darkrai: { on: { faint: (c, ev) => { if (c.hasTrigger(ev.unit, 'aftermath')) c.darkBuff(c.m, 0); } } },
  Purrloin: { kw: ['taunt', 'revive'] },
  Liepard: { kw: ['taunt', 'revive'], aftermath: c => times(c.m, () => c.give(c.random(c.others(u => c.is(u, 'Dark') && !c.has(u, 'revive'))), 'revive')) },
  Houndour: { aftermath: c => c.buff(c.random(c.others()), c.self.atk * c.m, 0) },
  Houndoom: {
    aftermath: c => {
      const pup = c.summon('Poochyena');
      const atk = c.self.atk * c.m;
      c.buff(pup, atk, 0);
      c.buff(c.random(c.others(u => u.uid !== pup?.uid)), atk, 0);
    },
  },
  Gastly: { aftermath: c => { c.summon('Poochyena'); } },
  Haunter: { kw: ['revive'], aftermath: c => { c.summon('Poochyena'); } },
  Gengar: { kw: ['revive'], aftermath: c => { const n = c.counter('turn:discards'); times(2, () => c.summon('Poochyena', { atk: n, hp: n })); } },
  'Mega Gengar': { kw: ['revive'], aftermath: c => { const n = 2 * c.counter('turn:discards'); times(2, () => c.summon('Poochyena', { atk: n, hp: n, kw: ['revive'] })); } },
  Deino: { aftermath: getItems(1) },
  Zweilous: { aftermath: getItems(2) },
  Hydreigon: { kw: ['cleave'], aftermath: getItems(2), on: { faint: (c, ev) => { if (ev.unit.uid !== c.self.uid) c.buff(c.self, 3 * c.m, 3 * c.m); } } },
  Absol: { on: { summon: (c, ev) => c.buff(ev.unit, 3 * c.m, 3 * c.m) } },
  Poochyena: {},

  // ───────────── Dragon: shop items, Sweep ─────────────
  Dratini: { on: { itemUsed: gain(1, 1) } },
  Dragonair: { on: { itemUsed: c => c.buff(ours(c, 'Dragon'), c.m, c.m) } },
  Dragonite: { on: { itemUsed: c => c.buff(ours(c, 'Dragon'), 2 * c.m, 2 * c.m) } },
  Axew: { sendOut: itemPower(1, 0) },
  Fraxure: { sendOut: itemPower(1, 0), rest: itemPower(1, 0) },
  Haxorus: { sendOut: itemPower(1, 1), rest: itemPower(1, 1) },
  Gible: { sendOut: getItems(1) },
  Gabite: { sendOut: getItems(1), rest: getItems(1) },
  Garchomp: { sendOut: getItems(2), rest: getItems(2) },
  Duraludon: { kw: ['shield', 'cleave'] },
  Druddigon: { kw: ['taunt'], engine: 'Doubles the stats of shop items used on it (Game.useItem).' },
  Drampa: { extra: 'sendOut' },

  // ───────────── Normal: doublers, utility, bodies ─────────────
  Lillipup: { kw: ['taunt'], aftermath: c => c.buff(c.random(c.others()), 2 * c.m, 2 * c.m) },
  Herdier: { kw: ['taunt'], aftermath: c => c.buff(c.friends(), 2 * c.m, 2 * c.m) },
  Stoutland: { kw: ['taunt'], aftermath: c => c.buff(c.friends(), 2 * c.m, 2 * c.m), extra: 'aftermath' },
  Lickitung: { kw: ['taunt'], rest: c => c.buff(c.adjacent(c.self), c.m, c.m) },
  Lickilicky: { kw: ['taunt'], rest: c => c.buff(c.adjacent(c.self), c.m, c.m), extra: 'rest' },
  Porygon: {
    sendOut: c => c.choose('Your Mart items give extra:', [`+${c.m} Atk`, `+${c.m} HP`], i => (i ? c.itemBonus(0, c.m) : c.itemBonus(c.m, 0))),
    training: training('porygon', 2, 'use 2 Mart items', count('itemUsed'), c => times(c.m, () => c.addItem('Up-Grade'))),
  },
  Porygon2: { sendOut: itemPower(1, 1), training: training('porygon2', 3, 'use 3 Mart items', count('itemUsed'), c => times(c.m, () => c.addItem('Dubious Disc'))) },
  'Porygon-Z': { sendOut: itemPower(1, 1), extra: 'use' },
  Smeargle: { aftermath: c => c.destroyKiller() },
  Pidgey: { kw: ['shield'] },
  Pidgeotto: { kw: ['shield', 'doubleAttack'] },
  Pidgeot: { kw: ['shield', 'doubleAttack'], strike: c => c.lose(c.attackTarget(), 'taunt', 'revive') },
  Meowth: { runaway: c => c.goldNow(c.m) },
  Persian: { sendOut: c => times(2 * c.m, () => c.addItem('Poké Doll')), runaway: c => c.goldNow(c.m) },
  Eevee: { runaway: c => times(c.m, () => c.discover('item', {}, 'Eevee: Discover an evolution item')) },
  'G-Max Eevee': { rest: c => c.buff(c.others(), c.m, c.m) },
  Slakoth: { rest: gain(1, 1) },
  Vigoroth: { rest: gain(2, 2) },
  Slaking: { rest: gain(5, 5) },
  Terapagos: { rest: c => { for (const ty of ALL_TYPES) c.buff(c.random(ours(c, ty)), 4 * c.m, 4 * c.m); } },
  Regigigas: {
    training: training('regigigas', 3, 'fight 3 combats', count('combatFought'), c => { const [a, h] = c.lasting(c.self); c.buff(c.self, a * c.m, h * c.m); }),
  },
};

const ALL_TYPES: PType[] = ['Fire', 'Water', 'Grass', 'Psychic', 'Fighting', 'Dark', 'Normal', 'Dragon', 'Flying', 'Ground', 'Electric'];

/** Effects taught by items (Flame Orb, Black Belt). */
export const TAUGHT_FX: Record<Taught, { strike?: Fx; moxie?: Fx; on?: Handlers }> = {
  'recoil+1/+1': { on: { recoil: c => c.buff(c.self, 1, 1) } },
  'strike-gem': { strike: c => c.useGem(c.self) },
};

export const TAUGHT_TEXT: Record<Taught, string> = {
  'recoil+1/+1': 'Whenever you take Recoil damage, gain +1/+1.',
  'strike-gem': 'Strike: use a Gem on this.',
};

// ───────────── Items ─────────────

export interface ItemFx {
  /** Which friendly Pokémon it can target; items with no target are used straight away. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** Discard 1 items: the effect only happens if a card is discarded. */
  discard1?: boolean;
  /** Its `buff` calls include the player's extra item stats. */
  use: (c: Ctx, target: FxUnit | undefined) => void;
  /** "Trigger an extra time" skips it: it changes or removes its target. */
  once?: boolean;
  engine?: string;
}

const restUnit = (c: Ctx, u: FxUnit) => c.is(u, 'Water') && c.hasTrigger(u, 'rest');
const ABILITIES = ['sendOut', 'anticipation', 'rest'] as const;

export const ITEM_FX: Record<string, ItemFx> = {
  Charcoal: { target: t('Fire'), use: (c, u) => { c.recoil(1); c.buff(u, 4, 1); } },
  'Flame Orb': { target: t('Fire'), use: (c, u) => u && c.teach(u, 'recoil+1/+1') },
  'Life Orb': { use: c => { c.recoil(3); c.buff(ours(c, 'Fire'), 3, 3); } },
  'Mystic Water': { target: restUnit, use: (c, u) => c.trigger(u, 'rest') },
  'Sea Incense': { use: () => {}, engine: 'Game.useItem gives every Water Pokémon\'s Move again.' },
  'Damp Rock': { use: c => { c.counter('turn:dampRock', 1); } },
  'Miracle Seed': { use: c => c.shopBuff(1, 1) },
  'Big Root': { target: t('Grass'), use: (c, u) => u && c.absorb(u) },
  'Growth Mulch': { use: c => { c.buff(ours(c, 'Grass'), 3, 3); c.buffShop(['Grass'], 3, 3); } },
  'Twisted Spoon': { discard1: true, use: c => c.buff(ours(c, 'Psychic'), 1, 1) },
  'Mental Herb': { use: c => times(2, () => c.addCard('Abra')) },
  'Odd Incense': { use: () => {}, engine: 'Game.useItem triggers every Teleport in hand.' },
  Protein: { use: c => c.gems(2) },
  'Black Belt': { target: t('Fighting'), use: (c, u) => u && c.teach(u, 'strike-gem') },
  'Macho Brace': { use: c => { c.gemBonus(1, 1); c.gems(1); } },
  'Black Glasses': { target: (c, u) => c.is(u, 'Dark') && c.hasTrigger(u, 'aftermath'), use: (c, u) => c.trigger(u, 'aftermath') },
  'Focus Sash': { target: (c, u) => c.is(u, 'Dark') && !c.has(u, 'revive'), use: (c, u) => c.give(u, 'revive') },
  'Black Sludge': { target: () => true, once: true, use: c => c.buff(ours(c, 'Dark'), 3, 3), engine: 'Game.useItem makes the target faint for good first.' },
  'Dragon Fang': { target: t('Dragon'), use: (c, u) => c.buff(u, 3, 2) },
  'Haban Berry': { target: t('Dragon'), use: (c, u) => { c.buff(u, 3, 3); c.randomItem(1); } },
  'Draco Plate': { target: (c, u) => c.is(u, 'Dragon') && !c.has(u, 'cleave'), use: (c, u) => c.give(u, 'cleave') },
  'Poké Doll': { target: () => true, use: (c, u) => { c.buff(u, 0, 3); c.give(u, 'taunt'); } },
  Potion: { target: () => true, use: (c, u) => c.buff(u, 1, 2) },
  'X Attack': { target: () => true, use: () => {}, engine: 'Game.useItem: the stats end next turn.' },
  'Poké Ball': { use: c => c.discover('pokemon', { maxBadge: 2 }, 'Poké Ball: Discover a Pokémon') },
  'Amulet Coin': { use: c => c.goldNext(2) },
  'Sitrus Berry': { use: c => { for (const u of c.rng.sample(c.friends(), 3)) c.buff(u, 1, 1); } },
  'Super Potion': { target: () => true, use: (c, u) => c.buff(u, 4, 4) },
  'Escape Rope': { use: () => {}, engine: 'Game.useItem refreshes the shop from your current badge.' },
  'Great Ball': { use: () => {}, engine: 'Game.useItem discovers at your current badge.' },
  'Exp. Share': { use: c => c.buff(c.friends(), 1, 1) },
  'Full Restore': { use: c => c.armor(4) },
  'Ability Capsule': {
    target: (c, u) => ABILITIES.some(k => c.hasTrigger(u, k)),
    use: (c, u) => { const k = u && ABILITIES.find(k => c.hasTrigger(u, k)); if (k) c.trigger(u, k); },
  },
  'Rare Candy': { target: () => true, once: true, use: () => {}, engine: 'Game.useItem evolves the target (no Present).' },
  'Master Ball': { use: c => c.discover('pokemon', { badge: 6 }, 'Master Ball: Discover a Badge 6 Pokémon') },
  'Exp. Candy XL': { target: () => true, use: (c, u) => c.buff(u, 10, 10) },
};
