/**
 * Card, item and trainer effects. Every effect is written once against the Ctx interface, which has a
 * recruit-phase implementation (game.ts) and a combat implementation (combat.ts). In the recruit phase
 * effects that need an enemy do nothing and stat gains are permanent (items.md §1).
 */
import type { Keyword, PType, Taught } from './types';
import type { Rng } from './rng';

export interface FxUnit { uid: number; card: string; atk: number; hp: number; shiny: boolean }

export type GameEvent =
  | { type: 'recoil'; amount: number }
  | { type: 'absorb'; by: FxUnit; atk: number; hp: number }
  | { type: 'discard'; unit: FxUnit | null }
  | { type: 'sell'; unit: FxUnit }
  | { type: 'buy'; unit: FxUnit }
  | { type: 'buyItem' }
  | { type: 'reroll' }
  | { type: 'play'; unit: FxUnit }
  | { type: 'sendOut'; unit: FxUnit }
  | { type: 'trainingComplete'; unit: FxUnit }
  | { type: 'gemUsed'; target: FxUnit }
  | { type: 'combatFought' }
  | { type: 'rage'; unit: FxUnit }
  | { type: 'atkGain'; unit: FxUnit; amount: number; fromFlareon: boolean }
  | { type: 'revived'; unit: FxUnit }
  | { type: 'aftermath'; unit: FxUnit }
  | { type: 'faint'; unit: FxUnit }
  | { type: 'moxie'; unit: FxUnit }
  | { type: 'toxicUsed'; unit: FxUnit }
  | { type: 'strike'; unit: FxUnit };

export type TriggerKind = 'sendOut' | 'rest' | 'anticipation' | 'runaway' | 'teleport' | 'prankster' | 'aftermath' | 'strike' | 'rage' | 'moxie';

export interface Ctx {
  mode: 'recruit' | 'combat';
  self: FxUnit;
  /** 2 on a Shiny (doubled text numbers), else 1. */
  m: number;
  rng: Rng;
  friends(f?: (u: FxUnit) => boolean): FxUnit[];
  others(f?: (u: FxUnit) => boolean): FxUnit[];
  enemies(): FxUnit[];
  is(u: FxUnit, ...types: PType[]): boolean;
  has(u: FxUnit, kw: Keyword): boolean;
  buff(u: FxUnit | FxUnit[] | undefined, atk: number, hp: number, permanent?: boolean): void;
  give(u: FxUnit | undefined, kw: Keyword, permanent?: boolean): void;
  damage(u: FxUnit | undefined, n: number): void;
  /** The player's chosen target if it passes the filter, else a random one that does. */
  target(f: (u: FxUnit) => boolean): FxUnit | undefined;
  random<T>(list: T[]): T | undefined;
  adjacent(u: FxUnit): FxUnit[];
  gems(n: number): void;
  /** Use a Gem on a Pokémon directly (Terrakion). In combat it lasts that combat. */
  useGem(u: FxUnit): void;
  goldNow(n: number): void;
  goldNext(n: number): void;
  unspentGold(): number;
  rerolledThisTurn(): boolean;
  shopBuff(atk: number, hp: number, scope: 'forever' | 'current'): void;
  darkBuff(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  armor(n: number): void;
  counter(key: string, delta?: number): number;
  recoil(n: number): void;
  absorb(into: FxUnit, how: 'choose' | 'highestHp'): [number, number] | null;
  discover(kind: 'pokemon' | 'item', filter: { maxBadge?: number; badge?: number; type?: PType; names?: string[] }, title: string): void;
  addItem(name: string): void;
  addCard(name: string, bonus?: [number, number]): void;
  attackNow(u: FxUnit): void;
  trigger(u: FxUnit | undefined, kind: TriggerKind): void;
  hasTrigger(u: FxUnit, kind: TriggerKind): boolean;
  /** Per-unit persistent progress (Training, once-per-combat flags live elsewhere). */
  progress(u: FxUnit, key: string, delta: number): number;
  isDone(u: FxUnit, key: string): boolean;
  markDone(u: FxUnit, key: string): void;
  emit(ev: GameEvent): void;
  /** Combat-only scratch flags on a unit. */
  flag(u: FxUnit, key: string, value?: boolean): boolean;
  teach(u: FxUnit, t: Taught): void;
  log(text: string): void;
}

export type Fx = (c: Ctx) => void;

export interface Training { key: string; goal: number; label: string; count: (c: Ctx, ev: GameEvent) => number; reward: Fx }

export interface CardFx {
  kw?: Keyword[];
  sendOut?: Fx;
  recoil?: [number, Fx];
  discard1?: Fx;
  absorb?: number;
  /** Frogadier: also do something with the absorbed stats. */
  afterAbsorb?: (c: Ctx, atk: number, hp: number) => void;
  rest?: Fx;
  anticipation?: Fx;
  runaway?: Fx;
  teleport?: Fx;
  prankster?: Fx;
  aftermath?: Fx;
  strike?: Fx;
  rage?: Fx;
  moxie?: Fx;
  training?: Training;
  on?: { [K in GameEvent['type']]?: (c: Ctx, ev: Extract<GameEvent, { type: K }>) => void };
  /** "Your X effects trigger an extra time." */
  extra?: TriggerKind;
  /** Which friendly Pokémon the player picks for this card's play effect, if any. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** Implemented in the engine (documented here so every card has an entry). */
  engine?: string;
}

const t = (...types: PType[]) => (c: Ctx, u: FxUnit) => c.is(u, ...types);
const other = (c: Ctx, u: FxUnit) => u.uid !== c.self.uid;
const otherOf = (...types: PType[]) => (c: Ctx, u: FxUnit) => u.uid !== c.self.uid && c.is(u, ...types);

function training(key: string, goal: number, label: string, count: Training['count'], reward: Fx): Training {
  return { key, goal, label, count, reward };
}

export const CARD_FX: Record<string, CardFx> = {
  // ───────────── Fire ─────────────
  Charmander: { kw: ['taunt'], rage: c => c.buff(c.self, 2 * c.m, 0) },
  Chimchar: {
    recoil: [1, c => c.buff(c.target(u => c.is(u, 'Fire')), 3 * c.m, 0)],
    target: t('Fire'),
  },
  Scorbunny: { on: { recoil: c => c.buff(c.self, c.m, c.m) } },
  Vulpix: { engine: 'First reroll each turn costs Recoil 1 instead of money (Game.reroll).' },
  Charmeleon: { rage: c => c.buff(c.friends(u => c.is(u, 'Fire')), 2 * c.m, 0) },
  Monferno: { recoil: [2, c => { c.buff(c.self, 2 * c.m, 2 * c.m); c.gems(c.m); }] },
  Charcadet: { rage: c => c.damage(c.random(c.enemies()), 3 * c.m) },
  Torkoal: { kw: ['taunt'], engine: 'First Recoil each turn costs no HP but still counts (Game.recoil).' },
  Raboot: { on: { recoil: c => c.buff(c.others(u => c.is(u, 'Fire')), c.m, 0) } },
  Ninetales: { on: { rage: c => c.buff(c.friends(u => c.is(u, 'Fire')), c.m, c.m) } },
  Charizard: {
    prankster: c => c.damage(highest(c.enemies(), 'atk', c), 4 * c.m),
    rage: c => c.buff(c.self, 4 * c.m, 0),
  },
  Infernape: {
    strike: c => c.buff(c.self, 2 * c.m, 0),
    moxie: c => c.buff(c.others(u => c.is(u, 'Fire')), 2 * c.m, 0),
  },
  Flareon: {
    on: {
      atkGain: (c, ev) => {
        if (ev.fromFlareon || ev.unit.uid === c.self.uid || !c.is(ev.unit, 'Fire') || ev.amount <= 0) return;
        if (!c.friends().some(u => u.uid === ev.unit.uid)) return;
        c.buff(c.self, ev.amount * c.m, 0, false);
      },
    },
  },
  Cinderace: { recoil: [2, c => c.buff(c.others(u => c.is(u, 'Fire')), 2 * c.m, 2 * c.m)] },
  'Ho-Oh': {
    prankster: c => { for (const u of c.friends(u => c.is(u, 'Fire'))) c.damage(u, 1); },
    extra: 'rage',
  },
  'Mega Charizard X': { kw: ['cleave'], moxie: c => c.buff(c.others(u => c.is(u, 'Fire')), 2 * c.m, 0) },
  'Mega Charizard Y': {
    prankster: c => {
      const top = [...c.enemies()].sort((a, b) => b.atk - a.atk).slice(0, 2);
      for (const u of top) c.damage(u, 6 * c.m);
    },
  },

  // ───────────── Water ─────────────
  Magikarp: {},
  Totodile: { rest: c => c.buff(c.self, c.m, 0) },
  Quaxly: { anticipation: c => c.buff(c.random(c.others(u => c.is(u, 'Water'))), c.m, c.m) },
  Froakie: { absorb: 1 },
  Wailmer: { kw: ['taunt'], on: { absorb: (c, ev) => { if (ev.by.uid !== c.self.uid) c.buff(c.self, c.m, 2 * c.m); } } },
  Croconaw: {
    rest: c => {
      const n = c.friends(u => c.is(u, 'Water')).length >= 3 ? 2 : 1;
      c.buff(c.self, n * c.m, n * c.m);
    },
  },
  Quaxwell: { rest: c => c.buff(c.random(c.friends(u => c.is(u, 'Water', 'Fighting'))), 2 * c.m, 0) },
  Psyduck: { rest: c => c.buff(c.random(c.friends()), 2 * c.m, c.m) },
  Shellder: { kw: ['taunt'], rest: c => c.buff(c.self, 0, 2 * c.m) },
  Frogadier: {
    absorb: 1,
    afterAbsorb: (c, atk, hp) => c.buff(c.random(c.others(u => c.is(u, 'Water'))), atk * c.m, hp * c.m),
  },
  Wailord: { rest: c => { c.absorb(c.self, 'highestHp'); } },
  Golduck: {
    anticipation: c => {
      for (let i = 0; i < c.m; i++) c.trigger(c.random(c.friends(u => c.hasTrigger(u, 'rest'))), 'rest');
    },
  },
  Cloyster: { rest: c => c.buff(c.self, c.friends(u => c.is(u, 'Water')).length * c.m, 0) },
  Feraligatr: { rest: c => c.buff(c.friends(u => c.is(u, 'Water')), c.m, c.m) },
  Quaquaval: {
    strike: c => c.buff(c.self, c.m, c.m),
    rest: c => c.buff(c.others(u => c.is(u, 'Water')), c.m, 0),
  },
  Vaporeon: { on: { absorb: (c, ev) => { if (ev.by.uid !== c.self.uid) c.buff(c.self, ev.atk * c.m, ev.hp * c.m); } } },
  Greninja: { kw: ['poisonous'], aftermath: c => c.buff(c.friends(u => c.is(u, 'Water')), 2 * c.m, 2 * c.m) },
  Gyarados: { prankster: c => c.buff(c.enemies(), -2 * c.m, 0) },
  Kyogre: { extra: 'rest' },

  // ───────────── Grass ─────────────
  Treecko: { sendOut: c => c.gems(c.m) },
  Rowlet: { kw: ['revive'] },
  Snivy: { kw: ['taunt'], sendOut: c => c.shopBuff(c.m, c.m, 'forever') },
  Grovyle: { sendOut: c => c.buff(c.others(u => c.is(u, 'Grass')), c.m, c.m) },
  Dartrix: { kw: ['doubleAttack'] },
  Tropius: { sendOut: c => c.gems(1), runaway: c => c.gems(c.m) },
  Servine: {
    on: {
      play: (c, ev) => {
        if (ev.unit.uid === c.self.uid || !c.is(ev.unit, 'Grass')) return;
        if (c.progress(c.self, 'grass', 1) % 3 === 0) c.shopBuff(c.m, c.m, 'forever');
      },
    },
  },
  Larvesta: { rage: c => c.buff(c.random(c.friends(u => c.is(u, 'Fire'))), 2 * c.m, 0) },
  Sceptile: { sendOut: c => c.buff(c.others(u => c.is(u, 'Grass')), 2 * c.m, 2 * c.m) },
  Decidueye: {
    kw: ['revive'],
    sendOut: c => {
      c.give(c.target(u => other(c, u) && !c.has(u, 'revive')), 'revive', true);
      for (let i = 1; i < c.m; i++) c.give(c.random(c.others(u => !c.has(u, 'revive'))), 'revive', true);
    },
    target: (c, u) => other(c, u),
  },
  Leafeon: { kw: ['taunt'], sendOut: c => c.shopBuff(2 * c.m, 2 * c.m, 'forever') },
  Serperior: {
    sendOut: c => {
      const n = c.friends(u => c.is(u, 'Grass')).length;
      c.buff(c.others(u => c.is(u, 'Grass')), n * c.m, n * c.m);
    },
  },
  Volcarona: { sendOut: c => c.buff(c.friends(u => c.is(u, 'Grass', 'Fire')), 3 * c.m, 3 * c.m) },
  Shaymin: { on: { sendOut: c => c.shopBuff(c.m, c.m, 'forever') } },

  // ───────────── Psychic ─────────────
  Abra: {
    teleport: c => {
      const bonus = c.counter('abraDiscarded');
      const n = (2 + bonus) * c.m;
      c.buff(c.random(c.friends(u => c.is(u, 'Psychic'))), n, n);
    },
    engine: 'Game.discard raises the Abra counter after the Teleport resolves.',
  },
  Spoink: { discard1: c => c.buff(c.self, 2 * c.m, 2 * c.m) },
  Ralts: { kw: ['taunt', 'revive'] },
  Gastly: { aftermath: c => { for (const u of c.rng.sample(c.others(u => !c.has(u, 'revive')), c.m)) c.give(u, 'revive'); } },
  Kadabra: { teleport: c => c.buff(c.friends(u => c.is(u, 'Psychic')), c.m, 2 * c.m) },
  Grumpig: { engine: 'After your first other Psychic each turn, Game.play offers a discard (2 Psychic +2/+2).' },
  Haunter: { kw: ['revive'], aftermath: c => c.damage(c.random(c.enemies()), 2 * c.m) },
  Misdreavus: { teleport: c => c.give(c.random(c.friends(u => !c.has(u, 'revive'))), 'revive', true) },
  Alakazam: { on: { discard: c => c.buff(c.friends(u => c.is(u, 'Psychic')), c.m, c.m) } },
  Kirlia: { kw: ['taunt'], on: { revived: (c, ev) => c.buff(ev.unit, 2 * c.m, 4 * c.m) } },
  Mismagius: { kw: ['revive'], aftermath: c => c.buff(c.others(u => c.is(u, 'Psychic')), 2 * c.m, c.m) },
  Armarouge: { kw: ['shield'], recoil: [2, c => c.buff(c.others(u => c.is(u, 'Fire', 'Psychic')), c.m, c.m)] },
  Espeon: { on: { discard: (c, ev) => { if (ev.unit) c.buff(c.self, ev.unit.atk * c.m, ev.unit.hp * c.m); } } },
  Gengar: { kw: ['poisonous', 'revive'] },
  Gallade: { kw: ['revive'], strike: c => c.buff(c.others(u => c.is(u, 'Psychic', 'Fighting')), c.m, 0) },
  Gardevoir: { on: { revived: c => c.buff(c.friends(u => c.is(u, 'Psychic')), 2 * c.m, 2 * c.m) } },
  Celebi: { sendOut: c => c.buff(c.friends(), 3 * c.m, 3 * c.m), teleport: c => c.buff(c.friends(), 3 * c.m, 3 * c.m) },
  Mewtwo: { extra: 'teleport', engine: 'After you play another Psychic, Game.play offers a discard.' },
  'Mega Gardevoir': {
    kw: ['shield'],
    on: {
      revived: (c, ev) => {
        c.give(ev.unit, 'shield');
        c.buff(c.friends(u => c.is(u, 'Psychic')), 3 * c.m, 3 * c.m);
      },
    },
  },
  'Mega Gengar': {
    kw: ['poisonous', 'revive'],
    aftermath: c => { for (const u of c.rng.sample(c.others(u => !c.has(u, 'poisonous')), 2 * c.m)) c.give(u, 'poisonous'); },
  },

  // ───────────── Fighting ─────────────
  Machop: { strike: c => c.buff(c.self, c.m, 0) },
  Riolu: { sendOut: c => c.counter('turn:fightingDiscount', c.m) },
  Mankey: {
    strike: c => {
      if (c.mode !== 'combat' || c.flag(c.self, 'mankeyGem')) return;
      c.flag(c.self, 'mankeyGem', true);
      c.gems(c.m);
    },
  },
  Timburr: { kw: ['taunt'], engine: 'Gems used on this give an extra +1/+1 (Game.useGem).' },
  Meditite: { discard1: c => c.gems(2 * c.m) },
  Machoke: { strike: c => c.buff(c.others(u => c.is(u, 'Fighting')), c.m, c.m) },
  Gurdurr: {
    training: training('gurdurr', 4, 'use 4 Gems', (_c, ev) => (ev.type === 'gemUsed' ? 1 : 0), c => c.gemBonus(c.m, c.m)),
  },
  Lucario: {
    on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid) c.buff(c.random(c.others(u => c.is(u, 'Fighting'))), c.m, c.m); } },
  },
  Machamp: { kw: ['doubleAttack'], strike: c => c.buff(c.self, c.m, c.m) },
  Primeape: { strike: c => c.buff(c.self, c.m, c.m, true) },
  Medicham: { on: { discard: c => c.gems(c.m) } },
  Hawlucha: { prankster: c => c.attackNow(c.self), strike: c => c.buff(c.self, 2 * c.m, 0) },
  Kubfu: {
    training: training('kubfu', 8, 'trigger 8 friendly Strikes', (_c, ev) => (ev.type === 'strike' ? 1 : 0), c => { for (let i = 0; i < c.m; i++) c.addItem('Scroll of Darkness'); }),
  },
  Conkeldurr: { engine: 'Gems give your Fighting Pokémon double stats (Game.useGem).' },
  Terrakion: {
    kw: ['shield'],
    strike: c => { for (let i = 0; i < c.m; i++) for (const u of c.others(u => c.is(u, 'Fighting'))) c.useGem(u); },
  },
  Urshifu: {
    strike: c => {
      for (let i = 0; i < c.m; i++) {
        const u = c.random(c.friends(u => c.hasTrigger(u, 'aftermath')));
        if (u) c.trigger(u, 'aftermath');
      }
    },
  },
  Zamazenta: { kw: ['taunt'], extra: 'strike' },

  // ───────────── Dark ─────────────
  Zubat: { aftermath: c => c.buff(c.random(c.others()), 2 * c.m, c.m) },
  Purrloin: { kw: ['taunt'], aftermath: c => c.goldNext(c.m) },
  Oddish: {
    sendOut: c => c.buff(c.target(u => otherOf('Grass', 'Dark')(c, u)), c.m, 2 * c.m),
    aftermath: c => c.buff(c.random(c.others(u => c.is(u, 'Grass', 'Dark'))), c.m, 2 * c.m),
    target: otherOf('Grass', 'Dark'),
  },
  Houndour: { aftermath: c => c.buff(c.friends(u => c.is(u, 'Dark', 'Fire')), c.m, 0) },
  Gloom: { kw: ['poisonous'] },
  Golbat: { aftermath: c => c.damage(c.random(c.enemies()), 3 * c.m) },
  Deino: { absorb: 1 },
  Vileplume: { kw: ['poisonous'], on: { toxicUsed: c => c.buff(c.friends(), c.m, c.m) } },
  Crobat: { kw: ['poisonous', 'doubleAttack'] },
  Liepard: { discard1: c => { for (let i = 0; i < c.m; i++) c.discover('pokemon', { type: 'Dark' }, 'Liepard: Discover a Dark Pokémon'); } },
  Houndoom: { rage: c => c.buff(c.self, 2 * c.m, 0), aftermath: c => c.damage(c.random(c.enemies()), c.self.atk * c.m) },
  Absol: { on: { aftermath: c => c.buff(c.self, c.m, c.m, true) } },
  Zweilous: { absorb: 2 },
  Umbreon: { kw: ['taunt'], aftermath: c => c.darkBuff(c.m, 2 * c.m) },
  Hydreigon: {
    kw: ['cleave'],
    on: { faint: (c, ev) => { if (ev.unit.uid !== c.self.uid) c.buff(c.self, 3 * c.m, 3 * c.m); } },
  },
  Darkrai: { extra: 'aftermath' },

  // ───────────── Normal ─────────────
  Pidgey: { runaway: c => c.shopBuff(c.m, c.m, 'current') },
  Meowth: { runaway: c => c.goldNow(c.m) },
  Eevee: { runaway: c => { for (let i = 0; i < c.m; i++) c.discover('item', {}, 'Eevee: Discover an evolution item'); } },
  'G-Max Eevee': { rest: c => c.buff(c.others(), 2 * c.m, 2 * c.m) },
  Lillipup: { kw: ['taunt'],
    training: training('lillipup', 4, 'buy 4 Pokémon', (_c, ev) => (ev.type === 'buy' ? 1 : 0), c => c.buff(c.self, 3 * c.m, 3 * c.m)),
  },
  Slakoth: { rest: c => { if (!c.rerolledThisTurn()) c.buff(c.self, c.m, c.m); } },
  Pidgeotto: {
    runaway: c => {
      const n = (1 + c.counter('pidgeottoSold')) * c.m;
      c.buff(c.others(u => c.is(u, 'Normal', 'Flying')), n, n);
    },
    engine: 'Game.sell raises the Pidgeotto counter after the Runaway resolves.',
  },
  Persian: { engine: 'The first time you sell a Pokémon each turn, gain 1 extra money (Game.sell).' },
  Porygon: {
    training: training('porygon', 2, 'buy 2 items', (_c, ev) => (ev.type === 'buyItem' ? 1 : 0), c => { for (let i = 0; i < c.m; i++) c.addItem('Up-Grade'); }),
  },
  Lickitung: { kw: ['taunt'], rest: c => c.buff(c.adjacent(c.self), c.m, c.m) },
  Pidgeot: { kw: ['doubleAttack'], prankster: c => c.buff(c.friends(u => c.is(u, 'Normal', 'Flying')), 2 * c.m, 0) },
  Herdier: { kw: ['taunt'],
    training: training('herdier', 5, 'play 5 Pokémon', (c, ev) => (ev.type === 'play' && ev.unit.uid !== c.self.uid ? 1 : 0), c => c.buff(c.friends(u => c.is(u, 'Normal')), 2 * c.m, 2 * c.m)),
  },
  Vigoroth: { on: { reroll: c => c.buff(c.self, c.m, 0) } },
  Porygon2: {
    training: training('porygon2', 3, 'buy 3 items', (_c, ev) => (ev.type === 'buyItem' ? 1 : 0), c => { for (let i = 0; i < c.m; i++) c.addItem('Dubious Disc'); }),
  },
  Smeargle: {
    training: training('smeargle', 3, 'sell 3 Pokémon', (_c, ev) => (ev.type === 'sell' ? 1 : 0), c => {
      const left = c.friends()[0];
      for (let i = 0; i < c.m; i++) if (left) c.addCard(left.card);
    }),
  },
  Stoutland: { on: { trainingComplete: c => c.buff(c.friends(), 2 * c.m, 2 * c.m) } },
  'Porygon-Z': { on: { buyItem: c => c.buff(c.self, 2 * c.m, 2 * c.m) } },
  Lickilicky: { rest: c => c.buff(c.adjacent(c.self), 2 * c.m, 2 * c.m) },
  Drampa: { on: { sell: c => c.buff(c.friends(u => c.is(u, 'Normal', 'Dragon')), c.m, c.m) } },
  Slaking: {
    kw: ['effectImmune'],
    rest: c => { const n = Math.min(3, c.unspentGold()) * 2 * c.m; c.buff(c.self, n, n); },
  },
  Terapagos: {
    training: training('terapagos', 5, 'play Pokémon of 5 different types', (c, ev) => {
      if (ev.type !== 'play' || ev.unit.uid === c.self.uid) return 0;
      // Types seen are stored as bits in the counter "terapagosTypes".
      const before = c.progress(c.self, 'terapagosTypes', 0);
      let bits = before;
      for (const ty of TYPE_BITS) if (c.is(ev.unit, ty)) bits |= 1 << TYPE_BITS.indexOf(ty);
      c.progress(c.self, 'terapagosTypes', bits - before);
      return popcount(bits) - popcount(before);
    }, c => c.buff(c.friends(), 6 * c.m, 6 * c.m)),
  },
  Regigigas: {
    training: training('regigigas', 3, 'fight 3 combats', (_c, ev) => (ev.type === 'combatFought' ? 1 : 0), c => {
      c.buff(c.self, 12 * c.m, 12 * c.m);
      c.give(c.self, 'effectImmune', true);
    }),
  },

  // ───────────── Dragon ─────────────
  Applin: { sendOut: c => c.buff(c.target(u => otherOf('Grass', 'Dragon')(c, u)), 2 * c.m, c.m), target: otherOf('Grass', 'Dragon') },
  Dratini: { kw: ['taunt'], moxie: c => c.buff(c.self, c.m, c.m, true) },
  Gible: { kw: ['shield'] },
  Axew: { moxie: c => c.buff(c.self, 3 * c.m, 0) },
  Flapple: { prankster: c => { for (const u of c.rng.sample(c.enemies(), 2)) c.damage(u, 3 * c.m); } },
  Appletun: { sendOut: c => c.shopBuff(c.m, 2 * c.m, 'forever') },
  Gabite: { moxie: c => c.give(c.self, 'shield') },
  Fraxure: { recoil: [2, c => c.buff(c.others(u => c.is(u, 'Dragon')), 2 * c.m, c.m)] },
  Tatsugiri: {
    prankster: c => {
      const u = c.others(u => c.is(u, 'Dragon', 'Water'))[0];
      if (u) c.buff(u, c.self.atk * c.m, c.self.hp * c.m);
    },
  },
  Duraludon: { kw: ['shield'], engine: 'Adjacent Dragons keep combat stat gains (combat end).' },
  Dragonair: { on: { moxie: c => c.buff(c.friends(u => c.is(u, 'Dragon')), c.m, c.m) } },
  Garchomp: { kw: ['cleave'], moxie: c => c.give(c.self, 'shield') },
  Haxorus: { kw: ['cleave'], moxie: c => { if (!c.flag(c.self, 'haxorusAgain')) { c.flag(c.self, 'haxorusAgain', true); c.attackNow(c.self); } } },
  Druddigon: { kw: ['taunt'], extra: 'sendOut' },
  Dragonite: { kw: ['cleave'], prankster: c => c.attackNow(c.self) },
  Reshiram: { kw: ['cleave'], on: { recoil: c => c.buff(c.friends(u => c.is(u, 'Fire', 'Dragon')), 2 * c.m, c.m) } },
  Palkia: { kw: ['cleave'], rest: c => c.buff(c.friends(u => c.is(u, 'Water', 'Dragon')), c.m, 2 * c.m) },
};

const TYPE_BITS: PType[] = ['Fire', 'Water', 'Grass', 'Psychic', 'Fighting', 'Dark', 'Normal', 'Dragon', 'Flying', 'Ground', 'Electric'];
function popcount(n: number) { let k = 0; while (n) { k += n & 1; n >>= 1; } return k; }

function highest(list: FxUnit[], key: 'atk' | 'hp', c: Ctx): FxUnit | undefined {
  if (!list.length) return undefined;
  const max = Math.max(...list.map(u => u[key]));
  return c.random(list.filter(u => u[key] === max));
}

/** Effects taught by items (Flame Orb, Black Belt, Haban Berry) and by Maylene. */
export const TAUGHT_FX: Record<Taught, Partial<Pick<CardFx, 'rage' | 'strike' | 'moxie'>>> = {
  'rage+4': { rage: c => c.buff(c.self, 4, 0) },
  'strike+2/+2': { strike: c => c.buff(c.self, 2, 2) },
  'moxie+3/+3': { moxie: c => c.buff(c.self, 3, 3) },
  'moxie+1/+1': { moxie: c => c.buff(c.self, 1, 1) },
};

export const TAUGHT_TEXT: Record<Taught, string> = {
  'rage+4': 'Rage: gain +4 Atk.',
  'strike+2/+2': 'Strike: gain +2/+2.',
  'moxie+3/+3': 'Moxie: gain +3/+3.',
  'moxie+1/+1': 'Moxie: gain +1/+1.',
};

// ───────────── Items ─────────────

export interface ItemFx {
  /** Which friendly Pokémon it can target; items with no target are used straight away. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** Discard 1 items: the effect only happens if a card is discarded. */
  discard1?: boolean;
  use: (c: Ctx, target: FxUnit | undefined) => void;
  engine?: string;
}

export const ITEM_FX: Record<string, ItemFx> = {
  Charcoal: { target: t('Fire'), use: (c, u) => { c.recoil(1); c.buff(u, 4, 1); } },
  'Flame Orb': { target: t('Fire'), use: (c, u) => u && c.teach(u, 'rage+4') },
  'Life Orb': { use: c => { c.recoil(3); c.buff(c.friends(u => c.is(u, 'Fire')), 3, 3); } },
  'Mystic Water': { target: (c, u) => c.is(u, 'Water') && c.hasTrigger(u, 'rest'), use: (c, u) => u && c.trigger(u, 'rest') },
  'Big Root': { target: t('Water'), use: (c, u) => { if (u) c.absorb(u, 'choose'); } },
  'Damp Rock': { use: c => c.counter('turn:dampRock', 1) },
  'Miracle Seed': { use: c => c.shopBuff(1, 1, 'forever') },
  'Grassy Seed': { use: c => c.counter('turn:grassySeed', 1) },
  'Growth Mulch': { use: c => { c.buff(c.friends(u => c.is(u, 'Grass')), 3, 3); c.shopBuff(3, 3, 'current'); } },
  'Twisted Spoon': { discard1: true, use: c => c.buff(c.friends(u => c.is(u, 'Psychic')), 1, 1) },
  'Focus Sash': { target: (c, u) => c.is(u, 'Psychic') && !c.has(u, 'revive'), use: (c, u) => c.give(u, 'revive', true) },
  'Odd Incense': { use: () => {}, engine: 'Game.useItem triggers every Teleport in hand.' },
  Protein: { use: c => c.gems(2) },
  'Black Belt': { target: t('Fighting'), use: (c, u) => u && c.teach(u, 'strike+2/+2') },
  'Macho Brace': { use: c => { c.gemBonus(1, 1); c.gems(1); } },
  'Black Glasses': { target: (c, u) => c.is(u, 'Dark') && c.hasTrigger(u, 'aftermath'), use: (c, u) => u && c.trigger(u, 'aftermath') },
  'Toxic Orb': { target: (c, u) => c.is(u, 'Dark') && !c.has(u, 'poisonous'), use: (c, u) => c.give(u, 'poisonous', true) },
  'Black Sludge': { target: () => true, use: () => {}, engine: 'Game.useItem removes the target (Aftermath first), then buffs Dark.' },
  'Dragon Fang': { target: t('Dragon'), use: (c, u) => c.buff(u, 3, 2) },
  'Haban Berry': { target: t('Dragon'), use: (c, u) => u && c.teach(u, 'moxie+3/+3') },
  'Draco Plate': { target: (c, u) => c.is(u, 'Dragon') && !c.has(u, 'cleave'), use: (c, u) => c.give(u, 'cleave', true) },
  Potion: { target: () => true, use: (c, u) => c.buff(u, 1, 2) },
  'X Attack': { target: () => true, use: () => {}, engine: 'Game.useItem: +4 Atk for the next combat.' },
  'Poké Ball': { use: c => c.discover('pokemon', { maxBadge: 2 }, 'Poké Ball: Discover a Pokémon') },
  'Amulet Coin': { use: c => c.goldNext(2) },
  'Sitrus Berry': { use: c => { for (const u of c.rng.sample(c.friends(), 3)) c.buff(u, 1, 1); } },
  'Super Potion': { target: () => true, use: (c, u) => c.buff(u, 4, 4) },
  'Escape Rope': { use: () => {}, engine: 'Game.useItem refreshes the shop from your current badge.' },
  'Great Ball': { use: () => {}, engine: 'Game.useItem discovers at your current badge.' },
  'Exp. Share': { use: c => c.buff(c.friends(), 1, 1) },
  'Full Restore': { use: c => c.armor(4) },
  'Ability Capsule': {
    target: (c, u) => c.hasTrigger(u, 'sendOut') || c.hasTrigger(u, 'anticipation') || c.hasTrigger(u, 'rest'),
    use: (c, u) => {
      if (!u) return;
      const kinds = (['sendOut', 'anticipation', 'rest'] as const).filter(k => c.hasTrigger(u, k));
      const k = kinds[0];
      if (k) c.trigger(u, k);
    },
  },
  'Rare Candy': { target: () => true, use: () => {}, engine: 'Game.useItem evolves the target (no Discover).' },
  'Master Ball': { use: c => c.discover('pokemon', { badge: 6 }, 'Master Ball: Discover a Badge 6 Pokémon') },
  'Exp. Candy XL': { target: () => true, use: (c, u) => c.buff(u, 10, 10) },
};
