/**
 * Card and item effects. Every effect is written once against the Ctx interface, which has a
 * recruit-phase implementation (game.ts) and a combat implementation (combat.ts). In the recruit phase
 * effects that need combat (tokens, attacks) do nothing and stat gains are permanent (items.md §1).
 * The cards and their rules are in docs/types-bg.md.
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
  /** A Pokémon or an item was bought. */
  | { type: 'buy'; what: 'pokemon' | 'item' }
  /** ₽ spent on anything. */
  | { type: 'spend'; amount: number }
  | { type: 'sell'; unit: FxUnit }
  /** A Mart item was used. Once per item, however often its effect triggers. Gems are not Mart items. */
  | { type: 'itemUsed' }
  | { type: 'moveUsed' }
  /** A card from your hand (a Move, a Mart item or a Gem) was used on this friendly Pokémon. */
  | { type: 'cast'; target: FxUnit }
  | { type: 'gemUsed'; target: FxUnit; fromLucario: boolean }
  | { type: 'combatFought' }
  | { type: 'summon'; unit: FxUnit }
  /** A summon found the board full. */
  | { type: 'summonFull' }
  | { type: 'faint'; unit: FxUnit }
  /** It came back through Sturdy. */
  | { type: 'revived'; unit: FxUnit }
  /** A friendly Pokémon attacks (after its Strike). */
  | { type: 'attack'; unit: FxUnit }
  /** A friendly Pokémon dealt damage. */
  | { type: 'dealt'; unit: FxUnit };

export type TriggerKind = 'debut' | 'chooseOne' | 'rest' | 'anticipation' | 'runaway' | 'teleport' | 'prankster' | 'aftermath' | 'strike' | 'moxie' | 'retaliate';
/**
 * What an "extra time" card can repeat. `use`: Mart items, Moves and Gems from the hand used on a friendly Pokémon.
 * `combatUse`: Moves and Gems used in combat.
 */
export type ExtraKind = TriggerKind | 'use' | 'combatUse';

export interface Filter { maxBadge?: number; badge?: number; types?: PType[]; names?: string[]; bonus?: [number, number] }

export interface Ctx {
  mode: 'recruit' | 'combat';
  self: FxUnit;
  /** 2 on a Shiny (doubled text numbers), else 1. */
  m: number;
  rng: Rng;
  friends(f?: (u: FxUnit) => boolean): FxUnit[];
  others(f?: (u: FxUnit) => boolean): FxUnit[];
  /** Combat: the living enemy Pokémon. None in the recruit phase. */
  enemies(f?: (u: FxUnit) => boolean): FxUnit[];
  is(u: FxUnit, ...types: PType[]): boolean;
  /** In combat, a Pokémon that already came back with Sturdy counts as having it: it can't use it again. */
  has(u: FxUnit, kw: Keyword): boolean;
  buff(u: FxUnit | FxUnit[] | undefined, atk: number, hp: number): void;
  /** In combat it also lasts after the fight ("permanently"). */
  buffPerm(u: FxUnit | FxUnit[] | undefined, atk: number, hp: number): void;
  /** What a Move gives: until your next turn (unless it lasts, Wailmer), or for this combat. */
  tempBuff(u: FxUnit | FxUnit[] | undefined, atk: number, hp: number, kw?: Keyword[]): void;
  give(u: FxUnit | undefined, kw: Keyword): void;
  /** Takes keywords away for this combat. */
  lose(u: FxUnit | undefined, ...kw: Keyword[]): void;
  /** Combat: effect damage. */
  hurt(u: FxUnit | FxUnit[] | undefined, n: number): void;
  /** The player's chosen target if it passes the filter, else a random one that does. */
  target(f: (u: FxUnit) => boolean): FxUnit | undefined;
  random<T>(list: T[]): T | undefined;
  adjacent(u: FxUnit): FxUnit[];
  gems(n: number): void;
  /** Uses a Gem on a Pokémon directly. In combat it lasts that combat, unless `perm`. */
  useGem(u: FxUnit | undefined, o?: { fromLucario?: boolean; perm?: boolean }): void;
  goldNow(n: number): void;
  goldNext(n: number): void;
  /** Your maximum ₽ goes up. */
  maxGold(n: number): void;
  /** Grass Pokémon in the Mart, for the rest of the game. */
  shopBuff(atk: number, hp: number): void;
  /** Every Pokémon in the Mart, for the rest of the game. */
  martBuff(atk: number, hp: number): void;
  /** Pokémon of these types (all with null) in the current Mart only. */
  buffShop(types: PType[] | null, atk: number, hp: number): void;
  /** The Atk and HP of the Mart Pokémon with the most HP. */
  martMostHp(): [number, number] | undefined;
  darkBuff(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  itemBonus(atk: number, hp: number): void;
  /** Extra stats from your Grass Pokémon's stat effects. */
  grassFx(atk: number, hp: number): void;
  armor(n: number): void;
  /** Reads or raises a counter; `turn:` ones reset each turn. */
  counter(key: string, delta?: number): number;
  /** True (and counted) while this Pokémon has used it fewer than `max` times this turn, or this combat. */
  limit(key: string, max: number): boolean;
  recoil(n: number): void;
  /** `into` Incinerates a Mart Pokémon: the player picks one (`ask`), the one with the most HP, or a random one. */
  incinerate(into: FxUnit, how?: 'ask' | 'mostHp' | 'random'): void;
  /** Recruit: knocks out a friendly Pokémon for good. Its Aftermath triggers. */
  knockOut(u: FxUnit | undefined): void;
  discover(kind: 'pokemon' | 'item', filter: Filter, title: string, then?: (name: string) => void): void;
  choose(title: string, options: string[], then: (choice: number) => void): void;
  addItem(name: string): void;
  addCard(name: string): void;
  /** A Move card from this Pokémon to the hand. */
  addMove(from: string): void;
  /** Random Mart items the player could use; `stats`: only ones that give stats. */
  randomItem(n: number, stats?: boolean): void;
  /** A random Pokémon from the pool, at the player's badge or lower unless the filter says. Returns its name if it reached the hand. */
  randomPokemon(f: PType | Filter): string | undefined;
  /** The Mart cards in this lobby. */
  lobbyCards(): string[];
  attackNow(u: FxUnit): void;
  /** Combat: the Pokémon this is attacking. */
  attackTarget(): FxUnit | undefined;
  /** Combat: what the last attack dealt past its target's HP, and the target's neighbours. */
  excess(): { n: number; near: FxUnit[] };
  /** Combat: makes the Pokémon that knocked this one out faint. */
  destroyKiller(): void;
  /** Combat: a token next to this one, if there is room. */
  summon(name: string, o?: { atk?: number; hp?: number; kw?: Keyword[] }): FxUnit | undefined;
  trigger(u: FxUnit | undefined, kind: TriggerKind): void;
  hasTrigger(u: FxUnit, kind: TriggerKind): boolean;
  /** How many extra times this kind triggers for this side. */
  extra(kind: ExtraKind): number;
  /** Per-unit persistent progress. */
  progress(u: FxUnit, key: string, delta: number): number;
  teach(u: FxUnit, t: Taught): void;
}

export type Fx = (c: Ctx) => void;
type Handlers = { [K in GameEvent['type']]?: (c: Ctx, ev: Extract<GameEvent, { type: K }>) => void };

export interface Training { key: string; goal: number; label: string; count: (c: Ctx, ev: GameEvent) => number; reward: Fx }
/**
 * A Move card: you get it each turn the Pokémon is on your field, and it's gone at the end of the turn.
 * `n` is 2 from a Shiny; `lvl` is the giver's improvement when the Move was given (Quaquaval).
 */
export interface MoveFx {
  name: string;
  aimed: boolean;
  text: (counter: (key: string) => number, lvl: number) => string;
  apply: (c: Ctx, t: FxUnit | undefined, n: number, lvl: number) => void;
}
/** Once per turn, discard a card to do this. `teleport`: the discarded card's Teleport triggers an extra time. */
export interface Outlet { fx?: Fx; teleport?: boolean }

export interface CardFx {
  kw?: Keyword[];
  debut?: Fx;
  /** Choose One: its own keyword, played like a Debut, but not a Debut (Drampa doesn't double it). */
  chooseOne?: Fx;
  rest?: Fx;
  /** At the start of your turn (not printed: Kecleon and Quaquaval improve then). */
  anticipation?: Fx;
  runaway?: Fx;
  teleport?: Fx;
  prankster?: Fx;
  aftermath?: Fx;
  strike?: Fx;
  moxie?: Fx;
  /** Retaliate (n): after every n friendly Pokémon are knocked out in a combat. */
  retaliate?: Fx;
  retaliateN?: number;
  training?: Training;
  on?: Handlers;
  /** "Your X trigger an extra time." */
  extra?: ExtraKind;
  move?: MoveFx;
  outlet?: Outlet;
  /** Undoes Recoil damage, with no limit (Game.recoil). Its gain is in `on.recoil`. */
  negates?: boolean;
  /** Rerolls each turn that cost Recoil 1 instead of ₽. */
  recoilRerolls?: number;
  /** The first time it faints each combat, it returns with full HP. */
  returns?: boolean;
  /** Magnet Pull: it can merge onto a friendly Pokémon of these types. */
  magnet?: PType[];
  /** Whenever one of these is knocked out, every one of them has +X/+Y for the rest of the game (Alolan Rattata). */
  koBuff?: [number, number];
  /** Which friendly Pokémon the player picks for this card's play effect, if any. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** For text that grows: what it gives now, from the player's counters and its own progress. */
  now?: (counter: (key: string) => number, prog: (key: string) => number) => string;
  /** Implemented in the engine (documented here so every card has an entry). */
  engine?: string;
}

const ours = (c: Ctx, ...types: PType[]) => c.friends(u => c.is(u, ...types));
const rest = (c: Ctx, ...types: PType[]) => c.others(u => c.is(u, ...types));
const times = (n: number, f: () => void) => { for (let i = 0; i < n; i++) f(); };
const gain = (atk: number, hp: number): Fx => c => c.buff(c.self, atk * c.m, hp * c.m);
const getCard = (name: string, n = 1): Fx => c => times(n * c.m, () => c.addCard(name));
const getItem = (name: string, n = 1): Fx => c => times(n * c.m, () => c.addItem(name));
const gemPower = (atk: number, hp: number): Fx => c => c.gemBonus(atk * c.m, hp * c.m);
const lastingDark = (atk: number, hp: number): Fx => c => c.darkBuff(atk * c.m, hp * c.m);
const training = (key: string, goal: number, label: string, count: Training['count'], reward: Fx): Training => ({ key, goal, label, count, reward });
const bought: Training['count'] = (_c, ev) => (ev.type === 'buy' ? 1 : 0);
const gemsOn = (n: number, who: (c: Ctx) => FxUnit[]): Fx => c => { for (const u of who(c)) times(n * c.m, () => c.useGem(u)); };
/** "After you play another <type> Pokémon". */
const onPlay = (types: PType[], f: Fx): Handlers['play'] => (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, ...types)) f(c); };
/** Water's count: the card's own amount again for every 3 Moves and items used from the hand this game. */
const tide = (counter: (key: string) => number) => 1 + Math.floor(counter('used') / 3);
const tideNow = (atk: number, hp: number) => (counter: (key: string) => number) => {
  const k = tide(counter), used = counter('used');
  return `Now +${atk * k}/+${hp * k}. ${used} used this game; improves again at ${(Math.floor(used / 3) + 1) * 3}.`;
};
/** Kecleon and Quaquaval: Badge 1, one more for every turn this has started on your field, up to 6. */
const climb = (lvl: number) => Math.min(6, 1 + lvl);
const improve: Fx = c => { if (c.progress(c.self, 'lvl', 0) < 5) c.progress(c.self, 'lvl', 1); };
/** Muddy Water (Battlegrounds' Queen's Command): your Pokémon +3/+3, and your Water Pokémon another +3/+3. */
const muddyWater = (c: Ctx) => times(c.m, () => { c.buff(c.friends(), 3, 3); c.buff(ours(c, 'Water'), 3, 3); });
/** Nature Power: every friendly Pokémon and every Pokémon in the current Mart that shares a type with `u` gets +2/+2 (Normal counts). */
const naturePower = (c: Ctx, u: FxUnit | undefined, k = 1) => {
  if (!u) return;
  const types = card(u.card).types;
  c.buff(c.friends(x => c.is(x, ...types)), 2 * k, 2 * k);
  c.buffShop(types, 2 * k, 2 * k);
};

/**
 * Tea: one Pokémon for each type, covering as many types as possible. A Pokémon covers one type,
 * so this is a maximum bipartite matching (Kuhn's augmenting paths). With at most 7 Pokémon and
 * 11 types it is a few hundred steps at worst. `order` shuffles who is tried first, for random ties.
 * Returns the indexes into `typesOf` that were picked, one per covered type.
 */
export function teaPicks(typesOf: readonly (readonly PType[])[], order: readonly number[] = typesOf.map((_, i) => i)): number[] {
  const owner = new Map<PType, number>(); // type → the Pokémon covering it
  const tryAssign = (i: number, seen: Set<PType>): boolean => {
    for (const t of typesOf[i]) {
      if (seen.has(t)) continue;
      seen.add(t);
      const o = owner.get(t);
      if (o === undefined || tryAssign(o, seen)) { owner.set(t, i); return true; }
    }
    return false;
  };
  for (const i of order) tryAssign(i, new Set());
  return [...owner.values()];
}
/** The Ballers: the card's amount plus 1 for every Baller sold this game, then the next ones improve. */
const baller = (atk: number, hp: number): CardFx => ({
  runaway: c => {
    const b = c.counter('ballers');
    c.buff(c.friends(), atk ? (atk + b) * c.m : 0, hp ? (hp + b) * c.m : 0);
    c.counter('ballers', c.m);
  },
  now: counter => {
    const b = counter('ballers');
    return atk && hp ? `Now +${atk + b}/+${hp + b}.` : atk ? `Now +${atk + b} Atk.` : `Now +${hp + b} HP.`;
  },
});
/** Deep Blues: +2/+2, and 2 more for each Deep Blues used this game. */
const deepBlues = (counter: (key: string) => number) => 2 + 2 * counter('deepBlues');
const castDeepBlues = (c: Ctx, u: FxUnit | undefined, n: number) => {
  if (!u) return;
  const k = deepBlues(c.counter) * n;
  c.tempBuff(u, k, k);
  c.counter('deepBlues', n);
};
/** Uses a Move from a Pokémon on `t` (or with no target), the extra times Kyogre adds in combat included. */
export function useMoveFx(c: Ctx, from: string, t: FxUnit | undefined, n: number, lvl = 0) {
  const mv = CARD_FX[from]?.move;
  if (!mv) return;
  const reps = 1 + (c.mode === 'combat' ? c.extra('combatUse') : 0);
  for (let i = 0; i < reps; i++) mv.apply(c, mv.aimed ? t : undefined, n, lvl);
}

const aimed = (name: string, text: string, apply: MoveFx['apply']): MoveFx => ({ name, aimed: true, text: () => text, apply });
const unaimed = (name: string, text: string, apply: MoveFx['apply']): MoveFx => ({ name, aimed: false, text: () => text, apply });

export const CARD_FX: Record<string, CardFx> = {
  // ───────────── Normal: doublers, generic payoffs, one card for each type ─────────────
  Munchlax: { training: training('munchlax', 4, 'buy 4 cards', bought, gain(4, 4)) },
  Chatot: {
    training: training('chatot', 1, 'fill your field', (c, ev) => (ev.type === 'play' && c.friends().length >= 7 ? 1 : 0), c => c.buff(c.friends(), 2 * c.m, c.m)),
  },
  Smeargle: { training: training('smeargle', 5, 'buy 5 cards', bought, c => times(c.m, () => c.discover('pokemon', { badge: 4 }, 'Smeargle: Discover a Badge 4 Pokémon'))) },
  Kecleon: {
    anticipation: improve,
    runaway: c => { const b = climb(c.progress(c.self, 'lvl', 0)); times(c.m, () => c.discover('pokemon', { badge: b }, `Kecleon: Discover a Badge ${b} Pokémon`)); },
    now: (_c, prog) => `Now Badge ${climb(prog('lvl'))}.`,
  },
  Audino: { aftermath: c => times(c.m, () => c.give(c.random(c.others(u => !c.has(u, 'shield'))), 'shield')) },
  Zangoose: { kw: ['poisonous'] },
  Snorlax: { debut: getItem('Poké Doll', 2) },
  "Farfetch'd": { chooseOne: c => c.choose("Farfetch'd: your Mart items give an extra", [`+${2 * c.m} Atk`, `+${2 * c.m} HP`], i => (i ? c.itemBonus(0, 2 * c.m) : c.itemBonus(2 * c.m, 0))) },
  Kangaskhan: { retaliateN: 3, retaliate: c => c.buffPerm(c.adjacent(c.self), 2 * c.m, 2 * c.m) },
  Spinda: {
    target: (c, u) => c.is(u, 'Dark') && u.uid !== c.self.uid,
    debut: c => {
      const u = c.target(x => c.is(x, 'Dark') && x.uid !== c.self.uid);
      if (!u) return;
      const name = plainCopy(u.card);
      c.knockOut(u);
      times(c.m, () => c.addCard(name));
    },
  },
  Meowth: { move: unaimed("Meowth's Move", 'Discover a Mart item.', (c, _t, n) => times(n, () => c.discover('item', {}, "Meowth: Discover a Mart item"))) },
  Indeedee: { on: { play: onPlay(['Grass'], c => c.shopBuff(3 * c.m, 3 * c.m)) } },
  Miltank: { kw: ['taunt'], on: { play: onPlay(['Fighting'], c => c.gems(c.m)) } },
  Cyclizar: { retaliateN: 4, retaliate: c => times(c.m, () => c.randomPokemon('Fire')) },
  Drampa: { extra: 'debut' },
  Castform: { extra: 'rest' },
  Ditto: { extra: 'aftermath' },
  Bouffalant: { aftermath: c => c.destroyKiller() },
  Oranguru: { extra: 'use' },
  Tauros: { debut: c => times(c.m, () => c.discover('item', {}, 'Tauros: Discover a Mart item')) },
  Regigigas: { debut: c => times(c.m, () => c.randomPokemon({ badge: 5 })) },

  // ───────────── Fire: Recoil for power, and Incinerate ─────────────
  Charmander: { on: { play: onPlay(['Fire'], c => { c.recoil(1); c.buff(c.self, 2 * c.m, 2 * c.m); }) } },
  Litleo: { debut: c => { c.counter('itemDiscount', c.m); } },
  Vulpix: { negates: true, on: { recoil: gain(0, 2) } },
  Numel: {
    target: (c, u) => c.is(u, 'Fire'),
    debut: c => { const u = c.target(x => c.is(x, 'Fire')); if (u) times(c.m, () => c.incinerate(u)); },
  },
  Darumaka: { kw: ['resilient'] },
  Charmeleon: { recoilRerolls: 2 },
  Darmanitan: { on: { dealt: (c, ev) => { if (ev.unit.uid !== c.self.uid) c.buffPerm(c.self, 2 * c.m, 2 * c.m); } } },
  Camerupt: { on: { recoil: gain(2, 2) } },
  Heatmor: { rest: c => times(c.m, () => c.incinerate(c.self, 'random')) },
  Ninetales: { negates: true, on: { recoil: c => c.buffShop(null, c.m, c.m) } },
  Pyroar: { kw: ['taunt'], aftermath: getItem('Honey') },
  Torkoal: { debut: c => times(c.m, () => c.discover('pokemon', { types: ['Fire'] }, 'Torkoal: Discover a Fire Pokémon', n => c.recoil(badgeOf(n)))) },
  Scovillain: { rest: c => times(c.m, () => c.incinerate(c.self, 'mostHp')) },
  Blacephalon: {
    kw: ['taunt'],
    aftermath: c => c.hurt([...c.others(), ...c.enemies()].filter(u => !c.is(u, 'Fire')), 2 * c.m),
  },
  Charizard: { on: { itemUsed: c => { c.recoil(1); c.buff(ours(c, 'Fire'), c.m, c.m); } } },
  Larvesta: { kw: ['taunt'], on: { play: onPlay(['Fire'], c => times(c.m, () => c.incinerate(c.self, 'random'))) } },
  'Oricorio (Baile Style)': { debut: c => c.martBuff(5 * c.m, 5 * c.m), aftermath: c => c.martBuff(5 * c.m, 5 * c.m) },
  Volcanion: { engine: 'Game.buy takes Recoil instead of ₽ for it.' },
  Volcarona: { on: { dealt: (c, ev) => { if (c.is(ev.unit, 'Fire')) c.buff(c.others(), 2 * c.m, c.m); } } },
  'Ho-Oh': { on: { itemUsed: c => times(c.m, () => { const u = c.random(rest(c, 'Fire')); if (u) c.incinerate(u, 'random'); }) } },
  Reshiram: { rest: c => c.itemBonus(c.m, c.m) },

  // ───────────── Water: Moves, and the count of what you used ─────────────
  Froakie: { move: aimed("Froakie's Move", 'Give a Pokémon +1/+2 and Taunt until your next turn.', (c, t, n) => c.tempBuff(t, n, 2 * n, ['taunt'])) },
  Totodile: { move: aimed("Totodile's Move", 'Give a Pokémon +2 Atk until your next turn.', (c, t, n) => c.tempBuff(t, 2 * n, 0)) },
  Quaxly: {
    move: {
      name: "Quaxly's Move", aimed: true,
      text: counter => `Give a Pokémon +${tide(counter)}/+${tide(counter)} until your next turn.`,
      apply: (c, t, n) => { const k = tide(c.counter) * n; c.tempBuff(t, k, k); },
    },
    now: tideNow(1, 1),
  },
  Shellder: { debut: getItem('Pearl') },
  Wailmer: { engine: 'The first Move used on it each turn is permanent (Game.useMove).' },
  Frogadier: {
    move: {
      name: 'Deep Blues', aimed: true,
      text: counter => `Give a Pokémon +${deepBlues(counter)}/+${deepBlues(counter)} until your next turn. Improve your future Deep Blues.`,
      apply: (c, t, n) => castDeepBlues(c, t, n),
    },
    now: counter => `Deep Blues now give +${deepBlues(counter)}/+${deepBlues(counter)}.`,
  },
  Croconaw: {
    move: aimed("Croconaw's Move", 'Give a Pokémon +2/+2 until your next turn. If it\'s a Water Pokémon, also give it Double Hit.',
      (c, t, n) => { if (t) c.tempBuff(t, 2 * n, 2 * n, c.is(t, 'Water') ? ['doubleAttack'] : []); }),
  },
  Quaxwell: {
    strike: c => times(c.m, () => {
      const from = c.random(c.lobbyCards().filter(n => CARD_FX[n]?.move));
      if (!from) return;
      c.addMove(from);
      if (CARD_FX[from].move!.aimed) useMoveFx(c, from, c.self, 1); // In combat a Move works only when it's aimed.
    }),
  },
  Relicanth: { move: unaimed("Relicanth's Move", 'Gain ₽1.', (c, _t, n) => c.goldNow(n)) },
  Feraligatr: { on: { cast: (c, ev) => c.buff(ev.target, 2 * c.m, 2 * c.m) } },
  Wailord: { engine: 'Once per turn, a Move used on it comes back to your hand (Game.useMove).' },
  Delibird: { move: unaimed("Delibird's Move", 'Get a random Mart item that gives stats.', (c, _t, n) => c.randomItem(n, true)) },
  Lapras: {
    move: unaimed("Lapras's Move", 'Choose One: give your Pokémon +4 Atk, or +4 HP, until your next turn.',
      (c, _t, n) => c.choose("Lapras's Move: give your Pokémon", [`+${4 * n} Atk`, `+${4 * n} HP`], i => c.tempBuff(c.friends(), i ? 0 : 4 * n, i ? 4 * n : 0))),
  },
  Alomomola: {
    move: aimed("Alomomola's Move", 'Give a Pokémon +2/+2 until your next turn. If it\'s a Water Pokémon, also give it Sturdy.',
      (c, t, n) => { if (t) c.tempBuff(t, 2 * n, 2 * n, c.is(t, 'Water') ? ['revive'] : []); }),
  },
  Quaquaval: {
    anticipation: improve,
    move: {
      name: "Quaquaval's Move", aimed: false,
      text: (_c, lvl) => `Get a random Badge ${climb(lvl)} Water Pokémon.`,
      apply: (c, _t, n, lvl) => times(n, () => c.randomPokemon({ types: ['Water'], badge: climb(lvl) })),
    },
    now: (_c, prog) => `Now Badge ${climb(prog('lvl'))}.`,
  },
  Cloyster: { kw: ['taunt'], move: aimed("Cloyster's Move", 'Give a Pokémon Stalwart until your next turn.', (c, t) => c.tempBuff(t, 0, 0, ['shield'])) },
  Wishiwashi: { aftermath: c => { const k = tide(c.counter) * c.m; c.buff(rest(c, 'Water'), 2 * k, k); }, now: tideNow(2, 1) },
  Kyogre: { extra: 'combatUse' },
  Greninja: {
    on: { attack: (c, ev) => { if (c.is(ev.unit, 'Water') && c.limit('greninja', 3 * c.m)) useMoveFx(c, 'Frogadier', ev.unit, 1); } },
    now: counter => `Deep Blues now give +${deepBlues(counter)}/+${deepBlues(counter)}.`,
  },
  'Tapu Fini': { debut: c => muddyWater(c), aftermath: c => muddyWater(c), strike: c => muddyWater(c) },
  Palkia: { on: { play: onPlay(['Water'], c => { const k = tide(c.counter) * c.m; c.buff(c.self, k, k); }) }, now: tideNow(1, 1) },

  // ───────────── Grass: the Mart grows, payoffs for playing and selling ─────────────
  Bulbasaur: { on: { play: onPlay(['Grass'], gain(0, 1)) } },
  Capsakid: { debut: c => c.shopBuff(c.m, c.m) },
  'Deerling (Summer Form)': baller(1, 0),
  'Deerling (Winter Form)': baller(0, 1),
  Sunflora: { runaway: getCard('Sunkern') },
  Ivysaur: { on: { sell: (c, ev) => { if (c.is(ev.unit, 'Grass')) c.buff(c.self, 4 * c.m, 4 * c.m); } } },
  Ferroseed: { magnet: ['Steel', 'Grass'] },
  Maractus: { debut: c => c.grassFx(2 * c.m, 0) },
  Kartana: { moxie: c => { const { n, near } = c.excess(); if (n > 0) c.hurt(c.random(near), n); } },
  Sawsbuck: baller(2, 2),
  Tropius: { aftermath: c => c.grassFx(0, 2 * c.m) },
  Petilil: { debut: c => { c.counter('freeRerolls', 2 * c.m); } },
  Comfey: { debut: c => times(c.m, () => c.randomPokemon('Grass')) },
  Lilligant: { on: { itemUsed: c => c.shopBuff(3 * c.m, 3 * c.m) } },
  Zarude: {
    training: training('zarude', 7, 'spend ₽7', (_c, ev) => (ev.type === 'spend' ? ev.amount : 0), c => { c.counter('zarude', c.m); }),
    engine: 'Game.reroll gives the +10/+10 once Training is done.',
  },
  Ferrothorn: { kw: ['taunt'], aftermath: c => times(c.m, () => c.randomPokemon('Grass')) },
  Celebi: { runaway: c => times(c.m, () => c.discover('pokemon', { types: ['Grass'], bonus: [c.self.atk, c.self.hp] }, `Celebi: Discover a Grass Pokémon with +${c.self.atk}/+${c.self.hp}`)) },
  Venusaur: { on: { play: onPlay(['Grass'], c => c.buff(ours(c, 'Grass'), 2 * c.m, 3 * c.m)) } },
  Shaymin: {
    on: {
      play: onPlay(['Grass'], c => {
        if (c.progress(c.self, 'grass', 1) % 3) return;
        const s = c.martMostHp();
        if (s) c.buff(c.self, s[0] * c.m, s[1] * c.m);
      }),
    },
    now: (_c, prog) => `${prog('grass') % 3} of 3 Grass Pokémon played.`,
  },
  Ogerpon: { kw: ['shield'], engine: 'Game.tripleStep counts it as a copy of any Grass Pokémon.' },
  Sunkern: {},

  // ───────────── Fighting: Gems ─────────────
  Machop: { strike: gemsOn(1, c => [c.self]) },
  Riolu: { debut: c => c.gems(2 * c.m) },
  Machoke: { strike: c => c.gems(c.m) },
  Timburr: { debut: gemPower(0, 1) },
  Mienshao: { aftermath: c => times(2, () => { const u = c.summon('Mienfoo'); if (u) c.useGem(u); }) },
  Mankey: { chooseOne: c => c.choose('Mankey: choose one', [`Your Gems give an extra +${c.m}/+${c.m}`, `Get ${4 * c.m} Gems`], i => (i ? c.gems(4 * c.m) : c.gemBonus(c.m, c.m))) },
  Croagunk: { aftermath: gemPower(1, 0) },
  Passimian: { rest: getItem('Gem Day') },
  Hawlucha: { chooseOne: c => c.choose('Hawlucha: choose one', [`Your next ${2 * c.m} rerolls are free`, `Get ${3 * c.m} Gems`], i => (i ? c.gems(3 * c.m) : c.counter('freeRerolls', 2 * c.m))) },
  Machamp: { kw: ['doubleAttack'], strike: gemsOn(1, c => c.others()) },
  Gurdurr: {
    strike: c => times(c.m, () => {
      const names = [...c.lobbyCards().filter(n => CARD_FX[n]?.chooseOne), ...CHOOSE_ONE_ITEMS];
      const n = c.random(names);
      if (!n) return;
      if (CHOOSE_ONE_ITEMS.includes(n)) c.addItem(n); else c.addCard(n);
    }),
  },
  Lucario: {
    kw: ['shield'],
    on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid && !ev.fromLucario) times(c.m, () => c.useGem(c.random(c.others()), { fromLucario: true })); } },
  },
  Throh: { chooseOne: c => c.choose('Throh: choose one', ['Get a random Fighting Pokémon', `Your maximum ₽ goes up by ${c.m}`], i => (i ? c.maxGold(c.m) : times(c.m, () => c.randomPokemon('Fighting')))) },
  'Iron Hands': { on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid && c.mode === 'recruit' && c.limit('ironHands', 1)) c.goldNow(2 * c.m); } } },
  Conkeldurr: { strike: gemPower(1, 1) },
  Primeape: { strike: c => times(4 * c.m, () => c.useGem(c.self, { perm: true })) },
  Okidogi: { aftermath: gemsOn(3, c => ours(c, 'Fighting')) },
  Virizion: { debut: gemsOn(2, c => c.others()) },
  Annihilape: { on: { attack: (c, ev) => { if (c.hasTrigger(ev.unit, 'strike')) gemsOn(3, x => x.friends())(c); } } },
  Toxicroak: { engine: 'Combat Gems give twice their stats with it (Combat ctx useGem).' },
  Koraidon: { debut: gemPower(1, 1), aftermath: gemPower(1, 1) },
  Mienfoo: { kw: ['taunt'] },

  // ───────────── Dark: Aftermath, tokens, Sturdy, Atk for the rest of the game ─────────────
  Houndour: { aftermath: c => times(2, () => c.summon('Zubat')) },
  Gastly: { kw: ['taunt', 'revive'] },
  Honedge: { kw: ['revive'], aftermath: c => c.buff(c.random(rest(c, 'Dark')), c.m, 2 * c.m) },
  Murkrow: { debut: lastingDark(1, 0) },
  'Alolan Rattata': { koBuff: [4, 2] },
  Houndoom: { aftermath: c => times(3, () => c.summon('Zubat')) },
  Haunter: { aftermath: c => times(c.m, () => c.give(c.random(c.others(u => c.is(u, 'Dark') && !c.has(u, 'revive'))), 'revive')) },
  Houndstone: { aftermath: c => { c.summon('Greavard'); } },
  Dhelmise: { kw: ['revive'], magnet: ['Steel', 'Dark'] },
  Doublade: { on: { summonFull: c => { const u = [...c.friends()].sort((a, b) => b.hp - a.hp)[0]; c.buff(u, 12 * c.m, 12 * c.m); } } },
  Spiritomb: {
    target: (c, u) => c.is(u, 'Dark') && u.uid !== c.self.uid,
    debut: c => {
      const u = c.target(x => c.is(x, 'Dark') && x.uid !== c.self.uid);
      if (!u) return;
      c.knockOut(u);
      times(c.m, () => c.discover('pokemon', { types: ['Dark'] }, 'Spiritomb: Discover a Dark Pokémon'));
    },
  },
  Rotom: { aftermath: c => c.itemBonus(c.m, 0) },
  Absol: { aftermath: c => c.darkBuff((c.mode === 'recruit' ? 6 : 3) * c.m, 0) },
  Marshadow: { strike: c => times(c.m, () => { const u = c.random(c.enemies()); if (u) c.addCard(plainCopy(u.card)); }) },
  Aegislash: { retaliateN: 5, retaliate: c => times(c.m, () => { const u = c.summon('Alolan Rattata'); if (u) c.attackNow(u); }) },
  Honchkrow: { on: { faint: (c, ev) => { if (c.hasTrigger(ev.unit, 'aftermath')) c.darkBuff(3 * c.m, 0); } } },
  Darkrai: { aftermath: getItem('Tomb Turning') },
  Hoopa: { kw: ['revive'], aftermath: c => { c.summon('Alolan Rattata'); } },
  Gengar: {
    on: {
      revived: (c, ev) => {
        const dark = c.friends(u => c.is(u, 'Dark'));
        const k = ev.unit.atk * c.m;
        c.buff(dark[dark.length - 1], k, k);
      },
    },
  },
  Giratina: { on: { summonFull: c => c.buffPerm(c.friends(), 3 * c.m, 2 * c.m) } },
  Yveltal: { strike: c => { const a = c.self.atk * c.m; c.buff(c.rng.sample(c.others(), 4), a, 0); } },
  Zubat: {},
  Greavard: { kw: ['revive'] },
};

/** A plain copy: the card as printed (types-bg.md, Dark). Tokens stay tokens. */
export function plainCopy(name: string): string {
  const c = card(name);
  return c.special && c.specialFrom ? c.specialFrom : name;
}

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
  /** It gives stats (Delibird). */
  stats?: boolean;
  /** It has Choose One (Gurdurr). */
  chooseOne?: boolean;
  engine?: string;
}

const ABILITIES = ['debut', 'rest'] as const;
const t = (...types: PType[]) => (c: Ctx, u: FxUnit) => c.is(u, ...types);

export const ITEM_FX: Record<string, ItemFx> = {
  Charcoal: { target: t('Fire'), stats: true, use: (c, u) => { c.recoil(1); c.buff(u, 4, 1); } },
  'Flame Orb': { target: t('Fire'), use: (c, u) => u && c.teach(u, 'recoil+1/+1') },
  'Life Orb': { stats: true, use: c => { c.recoil(3); c.buff(ours(c, 'Fire'), 3, 3); } },
  'Mystic Water': { target: (c, u) => c.is(u, 'Water') && c.hasTrigger(u, 'rest'), use: (c, u) => c.trigger(u, 'rest') },
  'Sea Incense': { use: () => {}, engine: 'Game.useItem gives every Water Pokémon\'s Move again.' },
  'Damp Rock': { use: c => { c.counter('turn:dampRock', 1); } },
  'Miracle Seed': { use: c => c.shopBuff(1, 1) },
  'Big Root': { target: t('Grass'), use: (c, u) => u && c.incinerate(u) },
  'Growth Mulch': { stats: true, use: c => { c.buff(ours(c, 'Grass'), 3, 3); c.buffShop(['Grass'], 3, 3); } },
  Protein: { use: c => c.gems(2) },
  'Black Belt': { target: t('Fighting'), use: (c, u) => u && c.teach(u, 'strike-gem') },
  'Macho Brace': { use: c => { c.gemBonus(1, 1); c.gems(1); } },
  'Black Glasses': { target: (c, u) => c.is(u, 'Dark') && c.hasTrigger(u, 'aftermath'), use: (c, u) => c.trigger(u, 'aftermath') },
  'Focus Sash': { target: (c, u) => c.is(u, 'Dark') && !c.has(u, 'revive'), use: (c, u) => c.give(u, 'revive') },
  'Black Sludge': { target: () => true, once: true, stats: true, use: c => c.buff(ours(c, 'Dark'), 3, 3), engine: 'Game.useItem knocks the target out for good first.' },
  'Poké Doll': { target: () => true, stats: true, use: (c, u) => { c.buff(u, 0, 3); c.give(u, 'taunt'); } },
  Potion: { target: () => true, stats: true, use: (c, u) => c.buff(u, 1, 2) },
  'X Attack': { target: () => true, stats: true, use: () => {}, engine: 'Game.useItem: the stats end next turn.' },
  'Poké Ball': { use: c => c.discover('pokemon', { maxBadge: 2 }, 'Poké Ball: Discover a Pokémon') },
  'Amulet Coin': { use: c => c.goldNext(2) },
  'Sitrus Berry': { stats: true, use: c => { for (const u of c.rng.sample(c.friends(), 3)) c.buff(u, 1, 1); } },
  'Super Potion': { target: () => true, stats: true, use: (c, u) => c.buff(u, 4, 4) },
  'Escape Rope': { use: () => {}, engine: 'Game.useItem refreshes the Mart from your current badge.' },
  Honey: { stats: true, use: c => c.martBuff(2, 2) },
  'Great Ball': { use: () => {}, engine: 'Game.useItem discovers at your current badge.' },
  'Exp. Share': { stats: true, use: c => c.buff(c.friends(), 1, 1) },
  'Full Restore': { use: c => c.armor(4) },
  'Nature Power': { target: () => true, stats: true, use: (c, u) => naturePower(c, u) },
  'Tomb Turning': { use: () => {}, engine: 'Game.useItem: Discover a Dark Pokémon, knocked out if played this turn.' },
  'Ability Capsule': {
    target: (c, u) => ABILITIES.some(k => c.hasTrigger(u, k)),
    use: (c, u) => { const k = u && ABILITIES.find(k => c.hasTrigger(u, k)); if (k) c.trigger(u, k); },
  },
  'Rare Candy': { target: () => true, once: true, use: () => {}, engine: 'Game.useItem evolves the target (no Present).' },
  'Master Ball': { use: c => c.discover('pokemon', { badge: 6 }, 'Master Ball: Discover a Badge 6 Pokémon') },
  'Exp. Candy XL': { target: () => true, stats: true, use: (c, u) => c.buff(u, 10, 10) },
  Pearl: { use: c => c.goldNow(1) },
  'Gem Day': { chooseOne: true, use: c => c.choose('Gem Day: your Gems give an extra', ['+1 Atk', '+1 HP'], i => (i ? c.gemBonus(0, 1) : c.gemBonus(1, 0))) },
};

/** Mart items with Choose One, for Gurdurr. */
export const CHOOSE_ONE_ITEMS = Object.keys(ITEM_FX).filter(n => ITEM_FX[n].chooseOne);
