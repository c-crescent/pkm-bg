/**
 * Card and item effects. Every effect is written once against the Ctx interface, which has a
 * recruit-phase implementation (game.ts) and a combat implementation (combat.ts). In the recruit phase
 * effects that need combat (attacks) do nothing, and stat gains and summoned Pokémon are permanent (items.md §1).
 * The cards and their rules are in docs/types-bg.md.
 */
import { KEYWORD_NAMES, type Choice, type Keyword, type PType, type Taught } from './types';
import { FOSSILS, card } from './data';
import type { Rng } from './rng';

const badgeOf = (name: string) => card(name).badge;

export interface FxUnit { uid: number; card: string; atk: number; hp: number; shiny: boolean }

export type GameEvent =
  | { type: 'recoil'; amount: number }
  | { type: 'discard'; unit: FxUnit | null }
  | { type: 'reroll' }
  | { type: 'play'; unit: FxUnit }
  /** A card left the hand for its effect: a Pokémon (`uid`), a Mart item, a Gem, a TM or a Present. `badge` is its own (Gems and TMs have 0). */
  | { type: 'played'; badge: number; uid?: number }
  /** A Pokémon or an item was bought. A Pokémon comes with the Atk and HP it had in the Mart. */
  | { type: 'buy'; what: 'pokemon' | 'item'; atk?: number; hp?: number }
  /** ₽ spent on anything. */
  | { type: 'spend'; amount: number }
  /** ₽ gained: from an effect, a sale, or "₽ next turn" as it arrives (once per source). A turn's own ₽ isn't a gain. */
  | { type: 'gain'; amount: number }
  /** A card was Discovered, whatever offered it (a Pokémon, an item, a Present or a trainer skill). */
  | { type: 'discover' }
  /** Any card reached the bench, whatever its kind and however it came. In combat, the Pokémon still fighting hear of it. */
  | { type: 'bench' }
  /** A Pokémon reached the bench: bought, found, given or evolved. */
  | { type: 'get'; unit: FxUnit }
  | { type: 'sell'; unit: FxUnit }
  /** A Mart item was used. Once per item, however often its effect triggers. Gems are not Mart items. */
  | { type: 'itemUsed' }
  | { type: 'moveUsed' }
  /** A card from your hand (a TM, a Mart item or a Gem) was used on this friendly Pokémon. */
  | { type: 'cast'; target: FxUnit; /** A Mart item, not a TM or a Gem. */ item?: boolean }
  | { type: 'gemUsed'; target: FxUnit; fromLucario: boolean }
  | { type: 'combatFought' }
  | { type: 'summon'; unit: FxUnit }
  /** You Excavated: got an Excavation Site, or brought yours closer. */
  | { type: 'excavate' }
  /** You got a fossil. */
  | { type: 'fossil' }
  /** A fossil revived: its Pokémon just reached the bench. */
  | { type: 'fossilRevived'; unit: FxUnit }
  /** You got a Shiny Pokémon: one reached the bench, or one of yours turned Shiny. */
  | { type: 'shiny'; unit: FxUnit }
  /** The player merged a card onto `onto` with Magnet Pull. `unit` is the card, already merged (Magearna). */
  | { type: 'magnet'; unit: FxUnit; onto: FxUnit }
  /** A summon found the board full. */
  | { type: 'summonFull' }
  | { type: 'faint'; unit: FxUnit }
  /** Combat: a friendly Pokémon's Stalwart blocked a hit, and is gone. After the whole attack's damage. */
  | { type: 'shieldLost'; unit: FxUnit }
  /** Combat: an enemy attacks this friendly Pokémon, before the damage. */
  | { type: 'attacked'; unit: FxUnit }
  /** It came back through Sturdy. */
  | { type: 'revived'; unit: FxUnit }
  /** A friendly Pokémon attacks (after its Charge). */
  | { type: 'attack'; unit: FxUnit }
  /** A friendly Pokémon dealt damage. */
  | { type: 'dealt'; unit: FxUnit }
  /** A friendly Pokémon's Debut triggered (once for every time it triggers: Terapagos's repeat too). */
  | { type: 'debut'; unit: FxUnit };

export type TriggerKind = 'debut' | 'chooseOne' | 'rest' | 'anticipation' | 'runaway' | 'teleport' | 'prankster' | 'aftermath' | 'strike' | 'moxie' | 'retaliate' | 'activate';
/**
 * What an "extra time" card can repeat. `use`: Mart items, TMs and Gems from the hand used on a friendly Pokémon.
 * `combatUse`: TMs, Gems and items (Tapu Fini's Muddy Water) used in combat. `feather`: Feathers from the hand.
 * `summon`: each Pokémon a friendly Pokémon's effect summons (Maushold).
 */
export type ExtraKind = TriggerKind | 'use' | 'combatUse' | 'feather' | 'summon';

/** `not`: cards or items left out (a Discover never offers a copy of the card or item doing it). */
/**
 * How a summon is made. `atk`/`hp`: a bonus, doubled from a Shiny. `plain`: never Shiny, even from a Shiny (a random Pokémon:
 * Wimpod, Centiskorch). `set`: its stats are set to these, before what is added on arrival (Wimpod).
 */
export interface SummonOpts { atk?: number; hp?: number; kw?: Keyword[]; plain?: boolean; set?: [number, number] }

export interface Filter { maxBadge?: number; badge?: number; types?: PType[]; names?: string[]; not?: string[]; bonus?: [number, number]; /** Only cards with Magnet Pull. */ magnet?: boolean }

export interface Ctx {
  mode: 'recruit' | 'combat';
  self: FxUnit;
  /** 2 on a Shiny, else 1. A Shiny does what its golden BG card does: usually doubled numbers, sometimes `times(c.m, …)` (src/core/shiny.ts). */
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
  /** What a TM gives: until your next turn (unless it lasts, Wailmer), or for this combat. */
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
  /** Refreshes the Mart's Pokémon with ones of this type, then takes `n` random ones to the hand. */
  raidMart(type: PType, n: number): void;
  /** Refreshes the Mart's Pokémon with ones of your most common type, this card left out. */
  refreshCommon(): void;
  /** The Atk and HP of the Mart Pokémon with the most HP. */
  martMostHp(): [number, number] | undefined;
  darkBuff(atk: number, hp: number): void;
  /** The player's Deity has +X/+Y for the rest of the game, asleep or awake. Nothing in a lobby without one. */
  deity(atk: number, hp: number): void;
  /** Pokémon of this type have +X/+Y for the rest of the game, wherever they are (Silver Powder, Vikavolt). In combat, so do the ones summoned later. */
  typeBuff(type: PType, atk: number, hp: number): void;
  /** Combat: your Pokémon have +X/+Y for the rest of this combat, the ones summoned later too (Nincada). Nothing in the recruit phase. */
  aura(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  itemBonus(atk: number, hp: number): void;
  armor(n: number): void;
  /** Reads or raises a counter; `turn:` ones reset each turn. */
  counter(key: string, delta?: number): number;
  /** True (and counted) while this Pokémon has used it fewer than `max` times this turn, or this combat. */
  limit(key: string, max: number): boolean;
  recoil(n: number): void;
  /** `into` Incinerates a Mart Pokémon: the player picks one (`ask`), the one with the most HP, or a random one. */
  /** `mult` multiplies the stats gained (a Shiny's double, as golden Consume). */
  incinerate(into: FxUnit, how?: 'ask' | 'mostHp' | 'random', mult?: number): void;
  /** Recruit: knocks out a friendly Pokémon for good. Its Aftermath triggers. */
  knockOut(u: FxUnit | undefined): void;
  /** Combat: knocks out a Pokémon whatever protects it, and returns an exact copy of it as it was (Pecharunt). Recruit: nothing. */
  destroy(u: FxUnit | undefined): FxUnit | undefined;
  /** Combat: summons an exact copy (from `destroy`) next to this one, if there is room. Recruit: nothing. */
  summonCopy(u: FxUnit): void;
  /** Get an Excavation Site, or bring yours `n` turns closer (a Shiny: 2). In combat it opens on your next turn. */
  excavate(n: number): void;
  /** Recruit: your fossils revive `n` turns sooner. */
  hastenFossils(n: number): void;
  /** Recruit: how many fossils you are reviving. */
  reviving(): number;
  /** Recruit: the Pokémon turns Shiny where it stands, with no Present (Lugia). Combat: nothing. */
  shine(u: FxUnit | undefined): void;
  discover(kind: 'pokemon' | 'item', filter: Filter, title: string, then?: (name: string) => void): void;
  choose(title: string, options: Choice[], then: (choice: number) => void): void;
  addItem(name: string): void;
  addCard(name: string): void;
  /** A TM card from this Pokémon to the hand. */
  addMove(from: string): void;
  /** Random Mart items the player could use; `stats`: only ones that give stats; `badge`: only ones of exactly this badge; `cost`: only ones of this price. */
  randomItem(n: number, stats?: boolean, badge?: number, cost?: number): void;
  /**
   * The card uses a Mart item with no target (Tapu Fini's Muddy Water, Garchomp's Dragon Fang, Dracozolt's Exp. Share): the player's extra item stats apply,
   * but it isn't an item the player used, so nothing that counts items hears of it. In combat Kyogre repeats it.
   */
  useItem(name: string): void;
  /** A random Pokémon from the pool, at the player's badge or lower unless the filter says. Returns its name if it reached the hand. */
  randomPokemon(f: PType | Filter): string | undefined;
  /**
   * Recruit: gets 2 random cards linked to each other: when the player plays one, the other is discarded. With room for only one, it comes alone.
   * `n` (a Shiny's 2): twice as many, and the others go once the player has played this many.
   */
  getPair(kind: 'pokemon' | 'item', f?: Filter, n?: number): void;
  /** How many cards the Activate now running discarded to pay for itself (`activateDiscard`). */
  discarded(): number;
  /** The Mart cards in this lobby. */
  lobbyCards(): string[];
  /** Combat: the Pokémon attacks now; with `target`, its first hit goes there (nowhere if that one has fainted). */
  attackNow(u: FxUnit, target?: FxUnit): void;
  /** Combat: the Pokémon this is attacking. */
  attackTarget(): FxUnit | undefined;
  /** Combat: what the last attack dealt past its target's HP, and the target's neighbours. */
  excess(): { n: number; near: FxUnit[] };
  /** Combat: makes the Pokémon that knocked this one out faint. */
  destroyKiller(): void;
  /** A Pokémon next to this one, if there is room, and as many more as Maushold adds. Returns the ones that found room. */
  summon(name: string, o?: SummonOpts): FxUnit[];
  trigger(u: FxUnit | undefined, kind: TriggerKind): void;
  /** Recruit: like `trigger`, but every choice the card asks for is made at random (Electivire's Rest: the turn is over). */
  triggerAtRandom(u: FxUnit | undefined, kind: TriggerKind): void;
  /** The Pokémon in the owner's hand that count: Boxed ones don't. Combat: the hand as it stands, none for a ghost; `unused` leaves out the ones already summoned this fight. */
  hand(unused?: boolean): FxUnit[];
  /** Recruit: a Pokémon in the hand has these stats for good. Combat: nothing. */
  buffHand(u: FxUnit | undefined, atk: number, hp: number): void;
  /** Combat: summons a copy of a Pokémon in the hand (the card stays in the hand, whatever happens to the copy) at the right end of the field. `times`: the copy has its stats this many times over. */
  summonFromHand(u: FxUnit | undefined, o?: { once?: boolean; times?: number }): void;
  hasTrigger(u: FxUnit, kind: TriggerKind): boolean;
  /** Combat: the player's Pokémon of this type that fainted so far, in order, by name. None in the recruit phase. */
  fallen(type: PType): string[];
  /** Combat: summons the first `n` of the player's Psychic Pokémon that fainted this fight, each as printed but with the full stats it had (never a Deity). */
  returnFallen(n: number): void;
  /** Combat: this Deity, which has fainted, goes back to sleep and counts from 0 again. */
  sleepAgain(): void;
  /** How many extra times this kind triggers for this side. */
  extra(kind: ExtraKind): number;
  /** Per-unit persistent progress. */
  progress(u: FxUnit, key: string, delta: number): number;
  teach(u: FxUnit, t: Taught): void;
  /** How many cards are merged onto a Pokémon. */
  magnets(u: FxUnit): number;
  /** Recruit: `onto` gains what a merged card brings (stats, keywords and text), without it being a Magnet Pull of the player's (Magearna). Combat: nothing. */
  absorb(onto: FxUnit, u: FxUnit): void;
  /** Recruit: Discover a card with Magnet Pull that can merge onto this Pokémon, and Magnet Pull it there. Combat: nothing. */
  discoverMagnet(onto: FxUnit | undefined, title: string): void;
}

export type Fx = (c: Ctx) => void;
type Handlers = { [K in GameEvent['type']]?: (c: Ctx, ev: Extract<GameEvent, { type: K }>) => void };

/**
 * `reach`: the goal is the Pokémon's Atk, however it got it (Bagon). Reached out of combat, the Training is done; in combat,
 * the reward lasts that combat and the Training isn't done (dragon rule 3).
 */
export interface Training { key: string; goal: number; label: string; count: (c: Ctx, ev: GameEvent) => number; reward: Fx; reach?: boolean }
/**
 * A TM card: you get it each turn the Pokémon is on your field, and it's gone at the end of the turn.
 * `n` is 2 from a Shiny; `lvl` is the giver's improvement when the TM was given (Quaquaval).
 */
export interface MoveFx {
  name: string;
  aimed: boolean;
  /** It can only be used on a Mart Pokémon (Manaphy). */
  mart?: boolean;
  /** `n`: 2 for a TM from a Shiny, whose numbers are doubled. */
  text: (counter: (key: string) => number, lvl: number, n: number) => string;
  apply: (c: Ctx, t: FxUnit | undefined, n: number, lvl: number) => void;
}

/** Counts events on one Pokémon, over and over (Pelipper: every ₽5 spent). */
export interface Tally { key: string; goal: number; count: (c: Ctx, ev: GameEvent) => number; fire: Fx }

export interface CardFx {
  kw?: Keyword[];
  debut?: Fx;
  /** Choose One: its own keyword, played like a Debut, but not a Debut (Terapagos doesn't double it). */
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
  /** Activate (₽n): the player uses it for `activateCost`, once a turn (Game.activate). */
  activate?: Fx;
  activateCost?: number;
  /** Which friendly Pokémon the player picks for its Activate, if any (Audino). */
  activateTarget?: (c: Ctx, u: FxUnit) => boolean;
  /**
   * "Discard a card to…": its Activate asks which card in the hand to discard first, and can't be used without one.
   * `near`: the cards on both sides of it go too, the ones that can (never a Boxed one).
   */
  activateDiscard?: 'one' | 'near';
  /** It can't be tripled, not even into a Shiny (Solosis). */
  single?: boolean;
  /** A Deity: "After this awakens". */
  awaken?: Fx;
  /** Prankster, but only from the hand: the card is not on the field (Shinx). */
  handPrankster?: Fx;
  /** "Once you have room each combat": it acts the first time its side has room, once (Luxio). It returns false while it has nothing to summon, and waits. */
  room?: (c: Ctx) => boolean;
  /** Reacts to events while it is in the hand (Tapu Koko). Boxed cards don't. */
  hand?: Handlers;
  /** "Whenever this gains Atk from another source": the HP it gains, as lasting as the Atk. Twice that for a Shiny. */
  gainAtk?: number;
  /** "Whenever you do this `goal` times": the engine counts (in `prog[key]`) and runs `fire` each time the goal is reached; what is left over counts on. */
  tally?: Tally;
  /** "Improves … permanently": the `prog` key its improvements are counted in. A triple's Shiny keeps the highest count (Game.merge). */
  improves?: string;
  /** Shiny wherever it is, with its printed stats. It never evolves. */
  alwaysShiny?: boolean;
  training?: Training;
  /**
   * Keeps what it gains in combat, for good (Tyrunt, `self`), or makes the Dragons beside it keep theirs (Dragonair, `near`).
   * Combat.keep does the work (types-bg.md, Dragon rule 2).
   */
  keeps?: 'self' | 'near';
  /** Whether its Activate would do anything. */
  activateIf?: (c: Ctx) => boolean;
  /** Why its Activate can't be used, when no friendly Pokémon passes `activateTarget`, or `activateIf` says no. */
  activateNone?: string;

  /** Its `on.cast` and `on.attacked` hear only of this Pokémon itself, not of its friends. */
  onSelf?: boolean;
  on?: Handlers;
  /** "Your X trigger twice." A list repeats each of its kinds (Arceus). */
  extra?: ExtraKind | readonly ExtraKind[];
  /** It says "an extra time", not "twice", so it adds to the others (`extraTimes`). */
  adds?: boolean;
  move?: MoveFx;
  /** Undoes Recoil damage, with no limit (Game.recoil). Its gain is in `on.recoil`. */
  negates?: boolean;
  /** Rerolls each turn that cost Recoil 1 instead of ₽. */
  recoilRerolls?: number;
  /**
   * Magnet Pull: it can merge onto a friendly Pokémon of these types. Its keywords, `on`, `itemAura` and the triggers in
   * `MAGNET_TRIGGERS` (units.ts) work from there; nothing else on the card does.
   */
  magnet?: PType[];
  /** "Your Mart items give an extra +X/+Y" while this is on the field, merged or not. Twice that for a Shiny. */
  itemAura?: [number, number];
  /** Every one of these has +X/+Y for each other one its player summoned this game, wherever it is (Durant). */
  summonBuff?: [number, number];
  /** Every one of these has +X/+Y for each fossil its player revived this game, wherever it is (Aerodactyl). */
  perFossil?: [number, number];
  /** Extra Shiny Pokémon from each Excavation Site that opens while this is on the field (Groudon). Twice that for a Shiny. */
  extraSite?: number;
  /** Whenever one of these is knocked out, every one of them has +X/+Y for the rest of the game (Alolan Rattata). */
  koBuff?: [number, number];
  /** Which friendly Pokémon the player picks for this card's play effect, if any. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** For text that grows: what it gives now, from the player's counters and its own progress. `m` is 2 on a Shiny. */
  now?: (counter: (key: string) => number, prog: (key: string) => number, m: number) => string;
  /** Implemented in the engine (documented here so every card has an entry). */
  engine?: string;
}

/** Shares out this Pokémon's stats among the others, evenly. What doesn't divide goes to the left-most ones, a point each. */
const splitStats: Fx = c => {
  const others = c.others(), n = others.length, atk = c.self.atk * c.m, hp = c.self.hp * c.m;
  const part = (total: number, i: number) => Math.floor(total / n) + (i < total % n ? 1 : 0);
  others.forEach((u, i) => c.buff(u, part(atk, i), part(hp, i)));
};
const ours = (c: Ctx, ...types: PType[]) => c.friends(u => c.is(u, ...types));
const rest = (c: Ctx, ...types: PType[]) => c.others(u => c.is(u, ...types));
const times = (n: number, f: () => void) => { for (let i = 0; i < n; i++) f(); };
const gain = (atk: number, hp: number): Fx => c => c.buff(c.self, atk * c.m, hp * c.m);
const getCard = (name: string, n = 1): Fx => c => times(n * c.m, () => c.addCard(name));
const getItem = (name: string, n = 1): Fx => c => times(n * c.m, () => c.addItem(name));
/** Battlegrounds' Bounties: the Mart items gated to Flying. */
export const FEATHERS = ['Clever Feather', 'Health Feather', 'Muscle Feather', 'Swift Feather', 'Pretty Feather'];
const getFeather: Fx = c => times(c.m, () => c.addItem(c.random(FEATHERS)!));
/** Electric's random combat keyword, and Penny's: never Spread. */
export const RANDOM_KEYWORDS: Keyword[] = ['shield', 'revive', 'poisonous', 'doubleAttack', 'taunt', 'resilient'];
const ALL_KEYWORDS = Object.keys(KEYWORD_NAMES) as Keyword[];
/** `n` random combat keywords for `u`, each one it doesn't have yet. With all six, nothing. */
const randomKeywords = (c: Ctx, u: FxUnit, n: number) => times(n, () => { const k = c.random(RANDOM_KEYWORDS.filter(x => !c.has(u, x))); if (k) c.give(u, k); });
/** The Pokémon in the hand that hold the most of something (the left-most on a tie). */
const mostIn = (list: FxUnit[], key: (u: FxUnit) => number): FxUnit | undefined => list.reduce<FxUnit | undefined>((best, u) => (!best || key(u) > key(best) ? u : best), undefined);
const spent = (_c: Ctx, ev: GameEvent) => (ev.type === 'spend' ? ev.amount : 0);
/** Altaria: +2 HP, and 1 more for every ₽ spent this turn. */
const grown = (n: number) => 2 + n;
const gemPower = (atk: number, hp: number): Fx => c => c.gemBonus(atk * c.m, hp * c.m);
const lastingDark = (atk: number, hp: number): Fx => c => c.darkBuff(atk * c.m, hp * c.m);
const training = (key: string, goal: number, label: string, count: Training['count'], reward: Fx): Training => ({ key, goal, label, count, reward });
/** The Apple Dragons (Dragon tokens), which Zygarde and Druddigon get at random. */
export const APPLE_DRAGONS = ['Hydrapple', 'Dipplin', 'Flapple', 'Appletun', 'Applin'];
const getAppleDragon: Fx = c => times(c.m, () => c.addCard(c.random(APPLE_DRAGONS)!));
/** "Get a random Dragon": a lobby Dragon at your badge or lower, never itself (dragon rule 5). */
const getDragon: Fx = c => times(c.m, () => c.randomPokemon({ types: ['Dragon'], not: [c.self.card] }));
/** "Get a random Pokémon with Magnet Pull": one in the lobby, at your badge or lower. */
const getMagnet: Fx = c => times(c.m, () => c.randomPokemon({ magnet: true, not: [c.self.card] }));
/** Tinkatuff: +1/+1, and 1 more of each for every Magnet Pull while it was on the field. */
const hammered = (n: number) => 1 + n;
/** Dragonite: +2/+2, and 2 more of each for every Mart item used while it was on the field. */
const evoke = (n: number) => 2 + 2 * n;
/** Solosis: once, and once more for every Solosis discarded this game. */
const budding = (n: number) => 1 + n;
const getSolosis: Fx = c => times(c.m, () => c.addCard('Solosis'));
/** "Whenever you summon a Psychic Pokémon", which this itself isn't. */
const onPsychic = (f: (c: Ctx, u: FxUnit) => void): Handlers['summon'] => (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Psychic')) f(c, ev.unit); };
const bought: Training['count'] = (_c, ev) => (ev.type === 'buy' ? 1 : 0);
const gemsOn = (n: number, who: (c: Ctx) => FxUnit[]): Fx => c => { for (const u of who(c)) times(n * c.m, () => c.useGem(u)); };
/** "After you play another <type> Pokémon". */
const onPlay = (types: PType[], f: Fx): Handlers['play'] => (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, ...types)) f(c); };
/** Water's count: the card's own amount again for every 3 items used from the hand this game. */
const tide = (counter: (key: string) => number) => 1 + Math.floor(counter('used') / 3);
const tideNow = (atk: number, hp: number) => (counter: (key: string) => number, _prog: unknown, m = 1) => {
  const k = tide(counter) * m, used = counter('used');
  return `Now +${atk * k}/+${hp * k}. ${used} used this game; improves again at ${(Math.floor(used / 3) + 1) * 3}.`;
};
/** Kecleon and Quaquaval: Badge 1, one more for every turn this has started on your field, up to 6. */
const climb = (lvl: number) => Math.min(6, 1 + lvl);
const improve: Fx = c => { if (c.progress(c.self, 'lvl', 0) < 5) c.progress(c.self, 'lvl', 1); };
/**
 * Tapu Fini uses Muddy Water as an item, so the player's extra item stats apply: a Water Pokémon is buffed twice and gets them twice.
 * In combat Kyogre repeats it (`useItem`).
 */
const muddyWater: Fx = c => times(c.m, () => c.useItem('Muddy Water'));
/** Nature Power: every friendly Pokémon and every Pokémon in the current Mart that shares a type with `u` gets +2/+2 (Normal counts). */
const naturePower = (c: Ctx, u: FxUnit | undefined, k = 1) => {
  if (!u) return;
  const types = card(u.card).types;
  c.buff(c.friends(x => c.is(x, ...types)), 2 * k, 2 * k);
  c.buffShop(types, 2 * k, 2 * k);
};

/**
 * Light Clay: one Pokémon for each type, covering as many types as possible. A Pokémon covers one type,
 * so this is a maximum bipartite matching (Kuhn's augmenting paths). With at most 7 Pokémon and
 * 11 types it is a few hundred steps at worst. `order` shuffles who is tried first, for random ties.
 * Returns the indexes into `typesOf` that were picked, one per covered type.
 */
export function eachTypePicks(typesOf: readonly (readonly PType[])[], order: readonly number[] = typesOf.map((_, i) => i)): number[] {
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
/** "A friendly Pokémon of each type": the same picks as Light Clay. A Clay is always one of them. */
const ofEachType = (c: Ctx): FxUnit[] => { const fs = c.friends(); return eachTypePicks(fs.map(u => card(u.card).types)).map(i => fs[i]); };
const excavate: Fx = c => c.excavate(c.m);
/** The Ballers: the card's amount plus 1 for every Baller sold this game, then the next ones improve. */
const baller = (atk: number, hp: number): CardFx => ({
  runaway: c => {
    const b = c.counter('ballers');
    c.buff(c.friends(), atk ? (atk + b) * c.m : 0, hp ? (hp + b) * c.m : 0);
    c.counter('ballers', 1); // A Shiny doubles the buff, but improves the future ones once (golden).
  },
  now: (counter, _prog, m) => {
    const b = counter('ballers'), a = (atk + b) * m, h = (hp + b) * m;
    return atk && hp ? `Now +${a}/+${h}.` : atk ? `Now +${a} Atk.` : `Now +${h} HP.`;
  },
});
/** Echoed Voice (Frogadier's TM): +2/+2, and 2 more for each one used this game. */
const deepBlues = (counter: (key: string) => number) => 2 + 2 * counter('deepBlues');
const castDeepBlues = (c: Ctx, u: FxUnit | undefined, n: number) => {
  if (!u) return;
  const k = deepBlues(c.counter) * n;
  c.tempBuff(u, k, k);
  c.counter('deepBlues', 1); // A Shiny's doubles the buff, but improves the future ones once (golden).
};
/** Uses a TM from a Pokémon on `t` (or with no target), the extra times Kyogre adds in combat included. */
export function useMoveFx(c: Ctx, from: string, t: FxUnit | undefined, n: number, lvl = 0) {
  const mv = CARD_FX[from]?.move;
  if (!mv) return;
  const reps = 1 + (c.mode === 'combat' ? c.extra('combatUse') : 0);
  for (let i = 0; i < reps; i++) mv.apply(c, mv.aimed ? t : undefined, n, lvl);
}

/** `text` gets `n`, 2 for a TM from a Shiny. */
const aimed = (name: string, text: (n: number) => string, apply: MoveFx['apply']): MoveFx => ({ name, aimed: true, text: (_c, _l, n) => text(n), apply });
const unaimed = (name: string, text: (n: number) => string, apply: MoveFx['apply']): MoveFx => ({ name, aimed: false, text: (_c, _l, n) => text(n), apply });

export const CARD_FX: Record<string, CardFx> = {
  // ───────────── Normal: doublers, generic payoffs, one card for each type ─────────────
  Munchlax: { training: training('munchlax', 4, 'buy 4 cards', bought, gain(4, 4)) },
  Chatot: {
    // However the last place was filled: played, summoned or back through Sturdy, in a fight too.
    training: training('chatot', 1, 'fill your field', (c, ev) => ((ev.type === 'play' || ev.type === 'summon' || ev.type === 'revived') && c.friends().length >= 7 ? 1 : 0), c => c.buffPerm(c.friends(), 2 * c.m, c.m)),
  },
  Smeargle: { training: training('smeargle', 5, 'buy 5 cards', bought, c => times(c.m, () => c.discover('pokemon', { badge: 4, not: [c.self.card] }, 'Smeargle: Discover a Badge 4 Pokémon'))) },
  Kecleon: {
    improves: 'lvl',
    anticipation: improve,
    runaway: c => { const b = climb(c.progress(c.self, 'lvl', 0)); times(c.m, () => c.discover('pokemon', { badge: b, not: [c.self.card] }, `Kecleon: Discover a Badge ${b} Pokémon`)); },
    now: (_c, prog) => `Now Badge ${climb(prog('lvl'))}.`,
  },
  'Type: Null': { aftermath: c => times(c.m, () => c.give(c.random(c.others(u => !c.has(u, 'shield'))), 'shield')) },
  Zangoose: { kw: ['poisonous'] },
  Komala: {}, // Sells for ₽5 (₽10 Shiny) after a lost combat: see Game.sellGold.
  Snorlax: { debut: getItem('Poké Doll', 2) },
  "Farfetch'd": { chooseOne: c => c.choose("Farfetch'd: your Mart items give an extra", [{ text: `+${2 * c.m} Atk`, art: { of: 'items', stats: [2 * c.m, 0] } }, { text: `+${2 * c.m} HP`, art: { of: 'items', stats: [0, 2 * c.m] } }], i => (i ? c.itemBonus(0, 2 * c.m) : c.itemBonus(2 * c.m, 0))) },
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
  Meowth: { move: unaimed('Thief', n => (n > 1 ? 'Discover a Mart item, twice.' : 'Discover a Mart item.'), (c, _t, n) => times(n, () => c.discover('item', {}, "Meowth: Discover a Mart item"))) },
  Indeedee: { on: { play: onPlay(['Grass'], c => c.shopBuff(3 * c.m, 3 * c.m)) } },
  Miltank: { kw: ['taunt'], on: { play: onPlay(['Fighting'], c => c.gems(c.m)) } },
  Cyclizar: { retaliateN: 4, retaliate: c => times(c.m, () => c.randomPokemon('Fire')) },
  Squawkabilly: { runaway: c => c.raidMart('Flying', c.m) },
  Terapagos: { extra: 'debut' },
  Drampa: { aftermath: c => times(2 * c.m, () => c.give(c.random(c.friends(u => c.is(u, 'Dragon') && !c.has(u, 'shield'))), 'shield')) },
  Castform: { extra: 'rest' },
  Ditto: { extra: 'aftermath', adds: true },
  Silvally: { kw: ['shield', 'doubleAttack'], strike: c => c.lose(c.attackTarget(), 'taunt', 'revive', 'resilient') },
  Bouffalant: { aftermath: c => c.destroyKiller() },
  Oranguru: { extra: 'use' },
  Tauros: { debut: c => times(c.m, () => c.discover('item', {}, 'Tauros: Discover a Mart item')) },
  Regigigas: { debut: c => times(c.m, () => c.randomPokemon({ badge: 5 })) },
  Audino: {
    activateTarget: (c, u) => c.is(u, 'Electric') && c.hasTrigger(u, 'debut'),
    activate: c => {
      const u = c.target(x => c.is(x, 'Electric') && c.hasTrigger(x, 'debut'));
      if (u) times(c.m, () => c.trigger(u, 'debut'));
    },
  },
  Porygon: { aftermath: c => { for (const n of c.fallen('Steel').slice(0, 2 * c.m)) c.summon(plainCopy(n), { plain: true }); } },
  Ursaluna: { debut: c => c.refreshCommon() },
  Maushold: { extra: 'summon' },
  Dunsparce: { retaliateN: 3, retaliate: c => c.itemBonus(2 * c.m, c.m) },

  // ───────────── Fire: Recoil for power, and Incinerate ─────────────
  Charmander: { on: { play: onPlay(['Fire'], c => times(c.m, () => { c.recoil(1); c.buff(c.self, 2, 2); })) } },
  Litleo: { debut: c => c.incinerate(c.self, 'random', c.m) },
  Vulpix: { negates: true, on: { recoil: gain(0, 2) } },
  Numel: {
    target: (c, u) => c.is(u, 'Fire') && u.uid !== c.self.uid,
    debut: c => { const u = c.target(x => c.is(x, 'Fire') && x.uid !== c.self.uid); if (u) c.incinerate(u, 'random', c.m); },
  },
  Darumaka: { kw: ['resilient'] },
  Charmeleon: { recoilRerolls: 2 },
  Darmanitan: { on: { dealt: (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Fire')) c.buffPerm(c.self, 2 * c.m, 2 * c.m); } } },
  Camerupt: { on: { recoil: gain(2, 2) } },
  Heatmor: { rest: c => c.incinerate(c.self, 'random', c.m) },
  Ninetales: { negates: true, on: { recoil: c => c.buffShop(null, c.m, c.m) } },
  Pyroar: { kw: ['taunt'], aftermath: getItem('Honey') },
  Torkoal: { debut: c => times(c.m, () => c.discover('pokemon', { types: ['Fire'], not: [c.self.card] }, 'Torkoal: Discover a Fire Pokémon', n => c.recoil(badgeOf(n)))) },
  Scovillain: { rest: c => c.incinerate(c.self, 'mostHp', c.m) },
  Blacephalon: {
    kw: ['taunt'],
    aftermath: c => times(c.m, () => c.hurt([...c.others(u => !c.is(u, 'Fire')), ...c.enemies()], 2)),
  },
  Charizard: { on: { itemUsed: c => times(c.m, () => { c.recoil(1); c.buff(ours(c, 'Fire'), 1, 1); }) } },
  Larvesta: { kw: ['taunt'], on: { play: onPlay(['Fire'], c => c.incinerate(c.self, 'random', c.m)) } },
  'Oricorio (Baile Style)': { onSelf: true, on: { cast: c => c.martBuff(c.m, 2 * c.m) } },
  Volcanion: { engine: 'Game.buy takes Recoil instead of ₽ for it.' },
  // Everyone but the one that dealt the damage, so Volcarona too when it was another.
  Volcarona: { on: { dealt: (c, ev) => { if (c.is(ev.unit, 'Fire')) c.buff(c.friends(u => u.uid !== ev.unit.uid), 2 * c.m, c.m); } } },
  'Ho-Oh': { on: { itemUsed: c => { const u = c.random(rest(c, 'Fire')); if (u) c.incinerate(u, 'random', c.m); } } },
  Reshiram: { rest: c => c.itemBonus(c.m, c.m) },

  // ───────────── Water: TMs, and the count of what you used ─────────────
  Froakie: { move: aimed('Withdraw', n => `Give a Pokémon +${n}/+${2 * n} and Taunt until your next turn.`, (c, t, n) => c.tempBuff(t, n, 2 * n, ['taunt'])) },
  Totodile: { move: aimed('Howl', n => `Give a Pokémon +${2 * n} Atk until your next turn.`, (c, t, n) => c.tempBuff(t, 2 * n, 0)) },
  Quaxly: {
    move: {
      name: 'Work Up', aimed: true,
      text: (counter, _l, n) => `Give a Pokémon +${tide(counter) * n}/+${tide(counter) * n} until your next turn. Improves by +${n}/+${n} for every 3 items you've used from your hand this game.`,
      apply: (c, t, n) => { const k = tide(c.counter) * n; c.tempBuff(t, k, k); },
    },
    now: tideNow(1, 1),
  },
  Shellder: { debut: getItem('Pearl') },
  Wailmer: { engine: 'The first TM used on it each turn (2 on a Shiny) is permanent (Game.useMove).' },
  Frogadier: {
    move: {
      name: 'Echoed Voice', aimed: true,
      text: (counter, _l, n) => `Give a Pokémon +${deepBlues(counter) * n}/+${deepBlues(counter) * n} until your next turn. Improve your future Echoed Voices.`,
      apply: (c, t, n) => castDeepBlues(c, t, n),
    },
    now: counter => `Echoed Voice now gives +${deepBlues(counter)}/+${deepBlues(counter)}.`,
  },
  Croconaw: {
    move: aimed('Brine', n => `Give a Pokémon +${2 * n}/+${2 * n} until your next turn. If it's a Water Pokémon, also give it Double Hit.`,
      (c, t, n) => { if (t) c.tempBuff(t, 2 * n, 2 * n, c.is(t, 'Water') ? ['doubleAttack'] : []); }),
  },
  Quaxwell: {
    strike: c => times(c.m, () => {
      const from = c.random(c.lobbyCards().filter(n => CARD_FX[n]?.move));
      if (!from) return;
      c.addMove(from);
      if (CARD_FX[from].move!.aimed) useMoveFx(c, from, c.self, 1); // In combat a TM works only when it's aimed.
    }),
  },
  Psyduck: { move: unaimed('Make It Rain', n => `Gain ₽${n}.`, (c, _t, n) => c.goldNow(n)) },
  Feraligatr: { on: { cast: (c, ev) => c.buff(ev.target, 2 * c.m, 2 * c.m) } },
  Wailord: { engine: 'Once per turn, a TM used on it comes back to your hand, 2 copies on a Shiny (Game.useMove).' },
  Delibird: { move: unaimed('Bestow', n => (n > 1 ? 'Get 2 random Mart items that give stats.' : 'Get a random Mart item that gives stats.'), (c, _t, n) => c.randomItem(n, true)) },
  Golduck: { move: unaimed('Rain Dance', n => `Your Mart items give an extra +${n}/+${n} for the rest of the game.`, (c, _t, n) => c.itemBonus(n, n)) },
  Alomomola: {
    move: aimed('Aqua Ring', n => `Give a Pokémon +${2 * n}/+${2 * n} until your next turn. If it's a Water Pokémon, also give it Sturdy.`,
      (c, t, n) => { if (t) c.tempBuff(t, 2 * n, 2 * n, c.is(t, 'Water') ? ['revive'] : []); }),
  },
  Quaquaval: {
    improves: 'lvl',
    anticipation: improve,
    move: {
      name: 'Aqua Step', aimed: false,
      text: (_c, lvl, n) => (n > 1 ? `Get 2 random Badge ${climb(lvl)} Water Pokémon.` : `Get a random Badge ${climb(lvl)} Water Pokémon.`),
      apply: (c, _t, n, lvl) => times(n, () => c.randomPokemon({ types: ['Water'], badge: climb(lvl) })),
    },
    now: (_c, prog) => `Now Badge ${climb(prog('lvl'))}.`,
  },
  Cloyster: { kw: ['taunt'], move: aimed('Protect', () => 'Give a Pokémon Stalwart until your next turn.', (c, t) => c.tempBuff(t, 0, 0, ['shield'])) },
  Wishiwashi: { aftermath: c => { const k = tide(c.counter) * c.m; c.buff(rest(c, 'Water'), 2 * k, k); }, now: tideNow(2, 1) },
  Kyogre: { extra: 'combatUse', adds: true },
  Greninja: {
    on: { attack: (c, ev) => { if (c.is(ev.unit, 'Water') && c.limit('greninja', 3)) times(c.m, () => useMoveFx(c, 'Frogadier', ev.unit, c.m)); } }, // A Shiny: 2 Shiny Echoed Voices (golden +4/+6 twice).
    now: counter => `Echoed Voice now gives +${deepBlues(counter)}/+${deepBlues(counter)}.`,
  },
  'Tapu Fini': { debut: muddyWater, aftermath: muddyWater, strike: muddyWater },
  Suicune: { on: { play: onPlay(['Water'], c => { const k = tide(c.counter) * c.m; c.buff(c.self, k, k); }) }, now: tideNow(1, 1) },

  // ───────────── Grass: the Mart grows, payoffs for playing and selling ─────────────
  Bulbasaur: { on: { play: onPlay(['Grass'], gain(0, 1)) } },
  Capsakid: { debut: c => c.shopBuff(c.m, c.m) },
  'Deerling (Summer Form)': baller(1, 0),
  'Deerling (Winter Form)': baller(0, 1),
  Sunflora: { runaway: getCard('Sunkern') },
  Ivysaur: { on: { sell: (c, ev) => { if (c.is(ev.unit, 'Grass')) c.buff(c.self, 4 * c.m, 4 * c.m); } } },
  Ferroseed: { magnet: ['Steel', 'Grass'] },
  Maractus: {
    rest: c => { if (c.progress(c.self, 'turns', 1) % 2 === 0) times(c.m, () => c.randomPokemon('Grass')); },
    now: (_c, prog) => `${2 - (prog('turns') % 2)} turn${prog('turns') % 2 ? '' : 's'} left!`,
  },
  Kartana: { moxie: c => { const { n, near } = c.excess(); if (n > 0) c.hurt(c.m > 1 ? near : c.random(near), n); } }, // A Shiny hits both neighbours (golden).
  Sawsbuck: baller(2, 2),
  Tropius: {
    activateCost: 1,
    // Arms it for this turn (again on a Shiny's second Activate, but never twice over); the next Pokémon bought sets it off.
    activate: c => { const k = `turn:prison${c.self.uid}`; c.counter(k, 1 - c.counter(k)); },
    on: {
      buy: (c, ev) => {
        const k = `turn:prison${c.self.uid}`;
        if (ev.what !== 'pokemon' || !c.counter(k)) return;
        c.counter(k, -1);
        c.buff(c.self, (ev.atk ?? 0) * c.m, (ev.hp ?? 0) * c.m);
      },
    },
  },
  Petilil: { debut: c => { c.counter('freeRerolls', 2 * c.m); } },
  Comfey: { debut: c => times(c.m, () => c.randomPokemon('Grass')) },
  Lilligant: { on: { itemUsed: c => c.shopBuff(3 * c.m, 3 * c.m) } },
  Zarude: {
    training: training('zarude', 7, 'spend ₽7', (_c, ev) => (ev.type === 'spend' ? ev.amount : 0), getItem('Jungle Healing')),
    engine: 'Training puts a Jungle Healing in your hand; using it starts the +10/+10 after each reroll (Game.reroll).',
  },
  Ferrothorn: { kw: ['taunt'], aftermath: c => times(c.m, () => c.randomPokemon('Grass')) },
  Celebi: { runaway: c => times(c.m, () => c.discover('pokemon', { types: ['Grass'], not: [c.self.card], bonus: [c.self.atk, c.self.hp] }, `Celebi: Discover a Grass Pokémon with +${c.self.atk}/+${c.self.hp}`)) },
  Venusaur: { on: { play: onPlay(['Grass'], c => c.buff(ours(c, 'Grass'), 2 * c.m, 3 * c.m)) } },
  'Tapu Bulu': {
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
  Mienshao: { aftermath: c => times(2, () => { for (const u of c.summon('Mienfoo')) times(c.m, () => c.useGem(u)); }) },
  Mankey: { chooseOne: c => c.choose('Mankey: choose one', [{ text: `Your Gems give an extra +${c.m}/+${c.m}`, art: { of: 'gem', stats: [c.m, c.m] } }, { text: `Get ${4 * c.m} Gems`, art: { of: 'gem', times: 4 * c.m } }], i => (i ? c.gems(4 * c.m) : c.gemBonus(c.m, c.m))) },
  Croagunk: { aftermath: gemPower(1, 0) },
  Passimian: { rest: getItem('Gem Day') },
  Hawlucha: { chooseOne: c => c.choose('Hawlucha: choose one', [{ text: `Your next ${2 * c.m} rerolls are free`, art: { of: 'reroll', times: 2 * c.m } }, { text: `Get ${3 * c.m} Gems`, art: { of: 'gem', times: 3 * c.m } }], i => (i ? c.gems(3 * c.m) : c.counter('freeRerolls', 2 * c.m))) },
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
    on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid && !ev.fromLucario) { const u = c.random(c.others()); times(c.m, () => c.useGem(u, { fromLucario: true })); } } },
  },
  Throh: { chooseOne: c => c.choose('Throh: choose one', [{ text: c.m > 1 ? `Get ${c.m} random Fighting Pokémon` : 'Get a random Fighting Pokémon', art: { of: 'pokemon', type: 'Fighting', times: c.m } }, { text: `Your maximum ₽ goes up by ${c.m}`, art: { of: 'money', plus: c.m } }], i => (i ? c.maxGold(c.m) : times(c.m, () => c.randomPokemon('Fighting')))) },
  'Iron Hands': { on: { gemUsed: (c, ev) => { if (ev.target.uid === c.self.uid && c.mode === 'recruit' && c.limit('ironHands', 1)) c.goldNow(2 * c.m); } } },
  Conkeldurr: { strike: gemPower(1, 1) },
  Primeape: { strike: c => times(4 * c.m, () => c.useGem(c.self, { perm: true })) },
  Okidogi: { aftermath: gemsOn(3, c => ours(c, 'Fighting')) },
  Virizion: { debut: gemsOn(2, c => c.others()) },
  Annihilape: { on: { attack: (c, ev) => { if (c.hasTrigger(ev.unit, 'strike')) gemsOn(3, x => x.friends())(c); } } },
  Toxicroak: { engine: 'Combat Gems give twice their stats with it (Combat ctx useGem).' },
  Buzzwole: { debut: gemPower(1, 1), aftermath: gemPower(1, 1) },
  Mienfoo: { kw: ['taunt'] },

  // ───────────── Dark: Aftermath, tokens, Sturdy, Atk for the rest of the game ─────────────
  Houndour: { aftermath: c => times(2 * c.m, () => c.summon('Zubat', { plain: true })) }, // A Shiny: twice as many plain tokens (golden).
  Gastly: { kw: ['taunt', 'revive'] },
  Honedge: { kw: ['revive'], aftermath: c => c.buff(c.random(rest(c, 'Dark')), c.m, 2 * c.m) },
  Murkrow: { debut: lastingDark(1, 0) },
  'Alolan Rattata': { koBuff: [4, 2] },
  Houndoom: { aftermath: c => times(3 * c.m, () => c.summon('Zubat', { plain: true })) },
  Haunter: { aftermath: c => times(c.m, () => c.give(c.random(c.others(u => c.is(u, 'Dark') && !c.has(u, 'revive'))), 'revive')) },
  Houndstone: { aftermath: c => times(c.m, () => c.summon('Greavard', { plain: true })) },
  Dhelmise: { kw: ['revive'], magnet: ['Steel', 'Dark'] },
  Doublade: { on: { summonFull: c => { const u = [...c.friends()].sort((a, b) => b.hp - a.hp)[0]; c.buff(u, 12 * c.m, 12 * c.m); } } },
  Spiritomb: {
    target: (c, u) => c.is(u, 'Dark') && u.uid !== c.self.uid,
    debut: c => {
      const u = c.target(x => c.is(x, 'Dark') && x.uid !== c.self.uid);
      if (!u) return;
      c.knockOut(u);
      times(c.m, () => c.discover('pokemon', { types: ['Dark'], not: [c.self.card] }, 'Spiritomb: Discover a Dark Pokémon'));
    },
  },
  Rotom: { aftermath: c => c.itemBonus(c.m, 0) },
  Absol: { aftermath: c => c.darkBuff((c.mode === 'recruit' ? 6 : 3) * c.m, 0) },
  Marshadow: { strike: c => { const u = c.random(c.enemies()); if (u) times(c.m, () => c.addCard(plainCopy(u.card))); } },
  Aegislash: { retaliateN: 5, retaliate: c => { for (const u of c.summon('Alolan Rattata')) c.attackNow(u); } }, // A Shiny's is one Shiny Rattata (golden).
  Honchkrow: { on: { faint: (c, ev) => { if (c.hasTrigger(ev.unit, 'aftermath')) c.darkBuff(3 * c.m, 0); } } },
  Darkrai: { aftermath: getItem('Spell Tag') },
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
  Spectrier: { on: { summonFull: c => c.buffPerm(c.friends(), 3 * c.m, 2 * c.m) } },
  Yveltal: { strike: c => times(c.m, () => c.buff(c.rng.sample(c.others(), 4), c.self.atk, 0)) }, // A Shiny: the whole effect twice (golden).
  Zubat: {},
  Ekans: { kw: ['poisonous'] },
  'Paldean Wooper': { kw: ['poisonous'] },
  Greavard: { kw: ['revive'] },

  // ───────────── Flying: ₽, Feathers, and payoffs for spending ─────────────
  Minior: { kw: ['shield'], alwaysShiny: true },
  Doduo: { debut: c => c.goldNext(c.m) },
  Swablu: {}, // Sells for ₽3 (₽6 Shiny): see Game.sellGold.
  Rookidee: { debut: c => c.itemBonus(c.m, 0) },
  Wingull: { gainAtk: 1 },
  Corvisquire: { activateCost: 1, activate: c => c.goldNext(2 * c.m) },
  Cramorant: { kw: ['taunt'], rest: getFeather },
  Noibat: { on: { itemUsed: c => times(c.m, () => c.buff(c.friends(), 1, 0)) } }, // A Shiny: +1 Atk twice (golden), so Wingull reacts twice.
  Drifloon: { aftermath: getItem('Pearl') },
  Dodrio: { kw: ['cleave'] },
  Rufflet: { strike: getFeather },
  Altaria: {
    target: (c, u) => c.is(u, 'Flying') && u.uid !== c.self.uid,
    debut: c => c.buff(c.target(u => c.is(u, 'Flying') && u.uid !== c.self.uid), 0, grown(c.counter('turn:spent')) * c.m),
    now: (counter, _prog, m) => `Now +${grown(counter('turn:spent')) * m} HP.`,
  },
  Flamigo: {
    tally: { key: 'got', goal: 4, count: (c, ev) => (ev.type === 'get' && c.is(ev.unit, 'Flying') ? 1 : 0), fire: c => c.maxGold(c.m) },
    now: (_c, prog) => `${prog('got') % 4} of 4 Flying Pokémon.`,
  },
  Pelipper: {
    tally: { key: 'spent', goal: 5, count: spent, fire: c => times(c.m, () => c.buff(ours(c, 'Flying'), 3, 1)) },
    now: (_c, prog) => `₽${prog('spent') % 5} of ₽5 spent.`,
  },
  Bombirdier: { debut: getFeather, aftermath: getFeather },
  Corviknight: { extra: 'feather' },
  Drifblim: {
    tally: { key: 'gained', goal: 5, count: (_c, ev) => (ev.type === 'gain' ? 1 : 0), fire: c => c.randomItem(c.m) },
    now: (_c, prog) => `Gained ₽ ${prog('gained') % 5} of 5 times.`,
  },
  Tornadus: { on: { gain: c => times(c.m, () => c.buff(ours(c, 'Flying'), 1, 1)) } },
  Braviary: {
    tally: { key: 'spent', goal: 10, count: spent, fire: getFeather },
    now: (_c, prog) => `₽${prog('spent') % 10} of ₽10 spent.`,
  },
  Noivern: { on: { itemUsed: c => times(c.m, () => c.buff(ours(c, 'Flying'), 3, 2)) } },

  // ───────────── Electric: the hand, Murlocs, and the Debuts ─────────────
  Elekid: { debut: c => randomKeywords(c, c.self, c.m) },
  Shinx: { handPrankster: c => { c.summonFromHand(c.self, { once: false, times: c.m }); } },
  Pichu: { runaway: c => times(c.m, () => c.randomPokemon('Electric')) },
  Tadbulb: { runaway: c => c.itemBonus(c.m, c.m) },
  Mareep: { debut: c => c.buff(rest(c, 'Electric'), 0, 2 * c.m) },
  Pincurchin: { aftermath: c => times(c.m, () => c.summonFromHand(mostIn(c.hand(true).filter(u => c.is(u, 'Electric')), u => u.hp))) },
  Luxio: {
    room: c => {
      const from = c.hand(true).filter(u => c.is(u, 'Electric')).length;
      times(c.m, () => c.summonFromHand(mostIn(c.hand(true).filter(u => c.is(u, 'Electric')), u => u.atk)));
      return from > 0;
    },
  },
  Morpeko: { kw: ['taunt'], debut: getItem('Big Malasada'), aftermath: getItem('Big Malasada') },
  Yamper: { debut: c => c.randomItem(c.m, false, 1), aftermath: c => c.randomItem(c.m, false, 1) },
  'Tapu Koko': { hand: { play: (c, ev) => { if (c.is(ev.unit, 'Electric')) c.buffPerm(c.self, 6 * c.m, 6 * c.m); } } },
  Electabuzz: { rest: c => { c.buff(c.self, 2 * c.m, 2 * c.m); randomKeywords(c, c.self, c.m); } },
  Pikachu: { debut: getItem('Cell Battery'), aftermath: getItem('Cell Battery') },
  Raikou: {
    debut: c => {
      const n = (6 + 4 * c.counter('turn:martUsed')) * c.m, mine = c.hand();
      if (!mine.length) return;
      if (mine.length === 1) return c.buffHand(mine[0], n, n);
      c.choose(`Raikou: give a Pokémon in your hand +${n}/+${n}`, mine.map(u => ({ text: `${u.card} (${u.atk}/${u.hp})`, art: { of: 'target', uid: u.uid, stats: [n, n] } })), i => c.buffHand(mine[i], n, n));
    },
    now: (counter, _prog, m) => `Now +${(6 + 4 * counter('turn:martUsed')) * m}/+${(6 + 4 * counter('turn:martUsed')) * m}. ${counter('turn:martUsed')} Mart item${counter('turn:martUsed') === 1 ? '' : 's'} used this turn.`,
  },
  Flaaffy: { onSelf: true, on: { cast: c => { const u = c.hand()[0]; if (u) c.buffHand(u, 9 * c.m, 9 * c.m); } } },
  Bellibolt: {
    tally: { key: 'played', goal: 3, count: (c, ev) => (ev.type === 'play' && ev.unit.uid !== c.self.uid ? 1 : 0), fire: c => c.randomItem(c.m, false, 3) },
    now: (_c, prog) => `${prog('played') % 3} of 3 Pokémon played.`,
  },
  Luxray: { kw: ['shield'], prankster: c => { const u = mostIn(c.hand(), x => x.atk); if (u) c.buff(c.self, u.atk * c.m, 0); } },
  Boltund: { debut: c => { if (c.others(u => c.is(u, 'Electric')).length) times(c.m, () => c.discover('pokemon', { types: ['Electric'], not: [c.self.card] }, 'Boltund: Discover an Electric Pokémon')); } },
  Raichu: {
    debut: c => {
      const kws = new Set(c.friends().flatMap(u => ALL_KEYWORDS.filter(k => c.has(u, k))));
      times(1 + kws.size, () => c.buff(c.others(), 3 * c.m, 2 * c.m));
    },
  },
  Xurkitree: { prankster: c => { const h = c.hand(); c.buff(c.self, h.reduce((n, u) => n + u.atk, 0) * c.m, h.reduce((n, u) => n + u.hp, 0) * c.m); } },
  Electivire: { rest: c => { for (const u of c.adjacent(c.self)) times(c.m, () => c.triggerAtRandom(u, 'debut')); } },
  Ampharos: { on: { played: (c, ev) => { if (ev.badge <= 3 && ev.uid !== c.self.uid) c.buff(ours(c, 'Electric'), 4 * c.m, 4 * c.m); } } },

  // ───────────── Bug: Aftermath tokens, and buffs for what you summon ─────────────
  Kricketune: { debut: c => { c.summon('Kricketot'); } },
  Vespiquen: { aftermath: c => times(2 * c.m, () => c.summon('Combee', { plain: true })) }, // A Shiny: four plain Combee (golden).
  Nincada: { prankster: c => c.aura(c.m, 0) },
  Grubbin: { prankster: c => times(c.m, () => { const near = c.adjacent(c.self); c.hurt(near, 1); c.buff(near, 4, 0); }) }, // A Shiny: the whole effect twice (golden).
  Kakuna: { aftermath: c => { c.summon('Weedle'); } },
  Shelmet: {
    target: (c, u) => c.is(u, 'Bug') && u.uid !== c.self.uid,
    chooseOne: c => {
      const u = c.target(x => c.is(x, 'Bug') && x.uid !== c.self.uid);
      if (!u) return;
      c.choose(`Shelmet: give ${u.card}`, [
        { text: `+${c.m}/+${c.m} and Sturdy`, art: { of: 'target', uid: u.uid, stats: [c.m, c.m] } },
        { text: `+${4 * c.m} Atk and Double Hit`, art: { of: 'target', uid: u.uid, stats: [4 * c.m, 0] } },
      ], i => {
        if (i) { c.buff(u, 4 * c.m, 0); c.give(u, 'doubleAttack'); } else { c.buff(u, c.m, c.m); c.give(u, 'revive'); }
      });
    },
  },
  Sizzlipede: { aftermath: getItem('Potion', 2) },
  Wimpod: {
    aftermath: c => {
      const name = c.random(c.lobbyCards().filter(n => n !== c.self.card && card(n).types.includes('Bug')));
      if (name) c.summon(name, { plain: true, set: [6 * c.m, 6 * c.m] });
    },
  },
  Charjabug: { strike: c => c.buff(c.others(), 4 * c.m, c.m) },
  Heracross: { on: { summon: (c, ev) => { if (c.mode === 'combat' && ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Bug')) c.buff(ev.unit, ev.unit.atk * c.m, 0); } } },
  Volbeat: { debut: c => times(c.m, () => c.discover('pokemon', { types: ['Bug'], not: [c.self.card] }, 'Volbeat: Discover a Bug')) },
  Pinsir: { strike: c => times(c.m, () => c.randomPokemon({ types: ['Bug'], not: [c.self.card] })) },
  Ninjask: {
    strike: c => {
      const u = c.friends(x => x.uid !== c.self.uid && c.hasTrigger(x, 'aftermath'))[0];
      if (u) times(c.m, () => c.trigger(u, 'aftermath'));
    },
  },
  Rabsca: {
    aftermath: c => { const n = c.counter('martUsed'); c.summon('Rellor', { atk: 2 * n, hp: 2 * n }); },
    now: (counter, _prog, m) => `Now a ${(2 + 2 * counter('martUsed')) * m}/${(2 + 2 * counter('martUsed')) * m}.`,
  },
  Centiskorch: {
    aftermath: c => {
      const names = c.lobbyCards().filter(n => n !== c.self.card && !!CARD_FX[n]?.aftermath);
      times(2 * c.m, () => { const n = c.random(names); if (n) c.summon(n, { plain: true }); });
    },
  },
  Golisopod: {
    improves: 'lurk',
    on: {
      summon: (c, ev) => {
        if (ev.unit.uid === c.self.uid || !c.is(ev.unit, 'Bug')) return;
        c.buff(ev.unit, 3 * (1 + c.progress(c.self, 'lurk', 0)) * c.m, 0);
        c.progress(c.self, 'lurk', 1);
      },
    },
    now: (_c, prog, m) => `Now +${3 * (1 + prog('lurk')) * m} Atk.`,
  },
  Beedrill: { aftermath: c => times(2, () => c.summon('Kakuna')) },
  Pheromosa: { aftermath: c => c.randomItem(c.m) },
  'Slither Wing': { onSelf: true, on: { cast: c => c.typeBuff('Bug', 3 * c.m, 3 * c.m) } },
  Vikavolt: { aftermath: c => c.typeBuff('Bug', 6 * c.m, 6 * c.m) },
  Accelgor: {
    prankster: c => {
      for (const u of c.friends(x => x.uid !== c.self.uid && c.hasTrigger(x, 'aftermath')).slice(0, 2)) times(c.m, () => c.trigger(u, 'aftermath'));
    },
  },
  Kricketot: {},
  Combee: { kw: ['taunt'] },
  Weedle: { kw: ['taunt'] },
  Rellor: {},

  // ───────────── Dragon: Debut and Prankster growth, keeping combat gains, and Mart items ─────────────
  Bagon: { training: { ...training('bagon', 6, 'reach 6 Atk', () => 0, c => c.give(c.self, 'shield')), reach: true } },
  Gible: { strike: c => c.buff(c.self, 2 * c.m, 0) },
  Tyrunt: { keeps: 'self' },
  Deino: { debut: c => c.buff(rest(c, 'Dragon'), c.m, c.m), prankster: c => c.buff(rest(c, 'Dragon'), c.m, c.m) },
  Dratini: { kw: ['shield', 'revive'] },
  Gabite: { strike: c => c.itemBonus(0, c.m) },
  Shelgon: {
    kw: ['taunt'],
    prankster: c => { for (const u of c.rng.sample(rest(c, 'Dragon'), c.m)) { c.buff(u, 2, 2); c.give(u, 'shield'); } }, // A Shiny: two other Dragons (golden).
  },
  Druddigon: { activateCost: 2, activate: getAppleDragon },
  Dragonair: { kw: ['shield'], keeps: 'near' },
  Dracozolt: { prankster: c => times(2 * c.m, () => c.useItem('Exp. Share')) },
  Zweilous: { strike: getDragon },
  Tatsugiri: { debut: getDragon },
  Tyrantrum: {
    activateCost: 1,
    activateTarget: (c, u) => c.hasTrigger(u, 'strike'),
    activateNone: 'No Pokémon with a Charge',
    activate: c => { const u = c.target(x => c.hasTrigger(x, 'strike')); if (u) times(c.m, () => c.trigger(u, 'strike')); },
  },
  Salamence: { on: { debut: c => c.buff(ours(c, 'Dragon'), 3 * c.m, 3 * c.m) } },
  Hydreigon: { rest: c => c.randomItem(2 * c.m) },
  Zygarde: { debut: getAppleDragon, aftermath: getAppleDragon },
  Dracovish: { debut: getItem('Exp. Share'), aftermath: getItem('Exp. Share') },
  Garchomp: { kw: ['shield', 'doubleAttack'], strike: c => times(c.m, () => c.useItem('Dragon Fang')) },
  Dragonite: {
    improves: 'evoke',
    prankster: c => { const k = evoke(c.progress(c.self, 'evoke', 0)) * c.m; c.buff(ours(c, 'Dragon'), k, k); },
    on: { itemUsed: c => { c.progress(c.self, 'evoke', 1); } },
    now: (_c, prog, m) => { const k = evoke(prog('evoke')) * m; return `Now +${k}/+${k}.`; },
  },
  Hydrapple: { debut: c => c.itemBonus(0, c.m) },
  Dipplin: { debut: c => c.randomItem(c.m, false, undefined, 2) },
  Flapple: { debut: c => c.buff(rest(c, 'Dragon'), 3 * c.m, c.m) },
  Appletun: { debut: c => c.buff(rest(c, 'Dragon'), c.m, 3 * c.m) },
  Applin: { debut: c => c.itemBonus(c.m, 0) },

  // ───────────── Steel: Magnet Pull and Stalwart ─────────────
  Klink: {},
  Klang: { kw: ['shield'], aftermath: c => { c.summon('Klink'); } },
  Klinklang: { room: c => c.summon('Durant', { kw: ALL_KEYWORDS.filter(k => c.has(c.self, k)) }).length > 0 },
  Magnemite: { magnet: ['Steel'], rest: gain(0, 1) },
  Magneton: { magnet: ['Steel'], aftermath: c => { c.summon('Durant'); } },
  Magnezone: { magnet: ['Steel'], itemAura: [1, 1] },
  Durant: { summonBuff: [4, 2] },
  Beldum: { magnet: ['Steel'], kw: ['shield', 'taunt'] },
  Metang: { kw: ['shield'], strike: getMagnet },
  // Its Metal Coat is a Mart item the card uses, as Garchomp's Dragon Fang.
  Metagross: { kw: ['shield'], onSelf: true, on: { cast: c => times(c.m, () => c.useItem('Metal Coat')) } },
  Tinkatink: {
    on: {
      play: (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Steel')) c.buff(ev.unit, 3 * c.m, c.m); },
      magnet: (c, ev) => { if (c.is(ev.unit, 'Steel')) c.buff(ev.onto, 3 * c.m, c.m); },
    },
  },
  Tinkatuff: {
    improves: 'lvl',
    on: {
      shieldLost: c => { const k = hammered(c.progress(c.self, 'lvl', 0)) * c.m; c.buff(c.friends(), k, k); },
      magnet: c => { c.progress(c.self, 'lvl', 1); },
    },
    now: (_c, prog, m) => { const k = hammered(prog('lvl')) * m; return `Now +${k}/+${k}.`; },
  },
  Tinkaton: { on: { magnet: c => c.buff(c.friends(), 5 * c.m, 5 * c.m) } },
  Klefki: { magnet: ['Steel'], anticipation: c => c.goldNow(c.m) },
  Varoom: { kw: ['taunt', 'shield'], aftermath: getItem('Metal Coat') },
  Revavroom: { aftermath: getMagnet },
  Orthworm: {
    target: (c, u) => c.is(u, 'Steel') && u.uid !== c.self.uid,
    debut: c => {
      const u = c.target(x => c.is(x, 'Steel') && x.uid !== c.self.uid);
      if (u) times(c.m, () => c.discoverMagnet(u, `Orthworm: Discover a Pokémon to Magnet Pull onto ${u.card}`));
    },
  },
  Zamazenta: {
    kw: ['taunt'], onSelf: true,
    on: { attacked: c => times(c.m, () => c.give(c.random(c.others(u => !c.has(u, 'shield'))), 'shield')) },
  },
  Zacian: { on: { shieldLost: c => c.itemBonus(2 * c.m, 0) } },
  Registeel: { rest: c => { for (const u of c.friends()) { const k = c.magnets(u) * c.m; if (k) c.buff(u, 4 * k, 5 * k); } } },

  // ───────────── Ground: Excavate, Revive (fossils) and Clay (docs/types-bg.md) ─────────────
  Diglett: { on: { excavate: gain(1, 1), fossil: gain(1, 1) } },
  Baltoy: { debut: c => c.buff(ofEachType(c), c.m, c.m) },
  Drilbur: { debut: excavate },
  Cubone: { debut: c => { if (c.reviving()) excavate(c); } },
  Dugtrio: { aftermath: excavate },
  Onix: { debut: c => times(c.m, () => c.randomPokemon({ names: FOSSILS })) },
  Golett: { kw: ['taunt'], aftermath: c => c.buffPerm(ofEachType(c), 2 * c.m, 2 * c.m) },
  Claydol: {
    improves: 'lvl',
    rest: c => { const k = 1 + c.progress(c.self, 'lvl', 1); c.buff(ofEachType(c), k * c.m, k * c.m); },
    now: (_c, prog, m) => { const k = (2 + prog('lvl')) * m; return `Now +${k}/+${k}.`; },
  },
  Marowak: { on: { fossilRevived: excavate } },
  Lunatone: { activate: c => c.hastenFossils(c.m), activateIf: c => c.reviving() > 0, activateNone: 'No fossil is reviving' },
  Solrock: { rest: c => { for (const u of c.friends()) { const k = (u.shiny ? 6 : 2) * c.m; c.buff(u, k, k); } } },
  Excadrill: { tally: { key: 'excavate', goal: 5, count: spent, fire: excavate } },
  Golurk: { on: { itemUsed: c => c.buff(ofEachType(c), 2 * c.m, 2 * c.m) } },
  Relicanth: { rest: c => times(c.m, () => c.randomPokemon({ names: FOSSILS })), on: { fossilRevived: c => c.buff(c.friends(), 7 * c.m, 7 * c.m) } },
  Groudon: { extraSite: 1, on: { shiny: c => c.buff(c.friends(), 6 * c.m, 6 * c.m) } },
  Steelix: {
    on: { discover: c => { const k = 2 * (1 + c.counter('shinyPlayed')) * c.m; c.buff(c.others(u => c.is(u, 'Ground')), k, k); } },
    now: (counter, _prog, m) => { const n = counter('shinyPlayed'), k = 2 * (1 + n) * m; return `Now +${k}/+${k}, from ${n} Shin${n === 1 ? 'y' : 'ies'}.`; },
  },
  // `useItem`: its Light Clay is no item the player used, so Golurk and the rest don't hear of it.
  Runerigus: { onSelf: true, on: { cast: (c, ev) => { if (ev.item) times(c.m, () => c.useItem('Light Clay')); } } },
  ...Object.fromEntries(FOSSILS.map(n => [n, { engine: 'Game.startRevive: it never reaches the hand.' }])),
  Kabuto: { strike: c => c.buffPerm(c.self, 2 * c.m, c.m) },
  Kabutops: { kw: ['doubleAttack'], strike: c => c.buffPerm(c.friends(), 3 * c.m, 3 * c.m) },
  Cranidos: {
    target: (c, u) => u.uid !== c.self.uid,
    debut: c => c.buff(c.target(u => u.uid !== c.self.uid), 4 * c.m, 0),
  },
  Rampardos: { moxie: c => c.buffPerm(c.friends(), 6 * c.m, 0) },
  Shieldon: { kw: ['taunt', 'resilient'] },
  Bastiodon: { kw: ['taunt', 'resilient'], onSelf: true, on: { attacked: c => c.buffPerm(c.others(), 3 * c.m, 3 * c.m) } },
  Aerodactyl: {
    kw: ['shield'], perFossil: [5, 5], prankster: c => c.attackNow(c.self),
    now: (counter, _prog, m) => { const n = counter('revived'); return `Now +${5 * n * m}/+${5 * n * m}, from ${n} fossil${n === 1 ? '' : 's'}.`; },
  },

  // ───────────── Badge 7: Mythicals, never in the Mart (docs/types-bg.md) ─────────────
  Victini: { debut: c => c.martBuff(12 * c.m, 12 * c.m), aftermath: c => c.martBuff(12 * c.m, 12 * c.m) },
  Manaphy: {
    move: {
      ...aimed('Heart Swap', n => (n > 1 ? 'Choose a Pokémon in the Mart and get 2 copies of it.' : 'Choose a Pokémon in the Mart and get a copy of it.'),
        (c, t, n) => { if (t && t.card !== 'Manaphy') times(n, () => c.addCard(t.card)); }),
      mart: true,
    },
  },
  Shaymin: { kw: ['taunt'], on: { sell: (c, ev) => { if (ev.unit.uid !== c.self.uid && c.is(ev.unit, 'Grass')) c.buffPerm(c.self, ev.unit.atk * c.m, ev.unit.hp * c.m); } } },
  Keldeo: {
    // The Falinks has this Pokémon's stats (double on a Shiny, as golden) and hits Keldeo's target before Keldeo does.
    strike: c => {
      const t = c.attackTarget(), all = c.summon('Falinks', { set: [c.self.atk * c.m, c.self.hp * c.m] });
      if (t) for (const g of all) c.attackNow(g, t);
    },
  },
  Pecharunt: {
    // A Shiny knocks out both neighbours, as golden. The copies are of them as they were, never of a Pecharunt.
    prankster: c => {
      const f = c.friends(), i = f.indexOf(c.self), near = c.m > 1 ? [f[i - 1], f[i + 1]] : [f[i - 1]];
      const got = salvaged.get(c.self) ?? [];
      for (const u of near) { const x = u && c.destroy(u); if (x && x.card !== 'Pecharunt') got.push(x); }
      salvaged.set(c.self, got);
    },
    aftermath: c => { for (const u of salvaged.get(c.self) ?? []) c.summonCopy(u); },
  },
  Lugia: {
    target: (c, u) => shinyable(c, u),
    debut: c => {
      const u = c.target(x => shinyable(c, x));
      c.shine(u);
      if (c.m > 1) c.shine(c.random(c.others(x => shinyable(c, x))));
    },
  },
  Zeraora: { rest: c => { const u = c.hand()[0]; if (u) c.buffHand(u, c.self.atk * c.m, c.self.hp * c.m); } },
  Genesect: {
    on: {
      summon: (c, ev) => {
        if (c.mode !== 'combat' || ev.unit.uid === c.self.uid || !c.limit('kodo', 3)) return;
        const k = c.m > 1 ? 3 : 2, max = (c.self as FxUnit & { maxHp?: number }).maxHp ?? c.self.hp;
        c.buff(ev.unit, c.self.atk * k, max * k);
      },
    },
  },
  Rayquaza: {
    strike: c => {
      const t = c.attackTarget();
      if (!t) return;
      const e = c.enemies(), i = e.indexOf(t), near = [e[i - 1], e[i + 1]].filter((x): x is FxUnit => !!x);
      const also = c.m > 1 ? near : near.length ? [c.random(near)!] : [];
      c.hurt([t, ...also], c.self.atk);
    },
  },
  Meloetta: {
    debut: c => times(c.m, () => c.randomPokemon({ badge: 6 })),
    aftermath: c => times(c.m, () => c.randomPokemon({ badge: 6 })),
    strike: c => times(c.m, () => c.randomPokemon({ badge: 6 })),
  },
  Magearna: {
    on: {
      magnet: (c, ev) => {
        if (ev.onto.uid === c.self.uid) return;
        times(c.m, () => c.absorb(c.self, ev.unit));
      },
    },
  },
  Falinks: {},

  Diancie: {
    improves: 'lvl',
    strike: c => times(c.m, () => { const k = 8 * c.progress(c.self, 'lvl', 1); c.buffPerm(ofEachType(c), k, k); }), // A Shiny does it all twice, the improvement too.
    now: (_c, prog) => { const k = 8 * (1 + prog('lvl')); return `Now +${k}/+${k}.`; },
  },
  Arceus: { extra: ['debut', 'aftermath'] },
  Mew: { on: { itemUsed: c => { c.buff(c.friends(), 3 * c.m, 3 * c.m); c.deity(3 * c.m, 3 * c.m); } } },

  // ───────────── Psychic (Aberrations): c.deity is the Emissary ─────────────
  Unown: {},
  Solosis: {
    single: true,
    teleport: c => { const k = budding(c.counter('solosis')) * c.m; c.buff(c.friends(), 2 * k, k); c.deity(2 * k, k); c.counter('solosis', 1); }, // A Shiny improves the later ones once.
    now: (counter, _prog, m) => { const k = budding(counter('solosis')) * m; return `Now +${2 * k}/+${k}.`; },
  },
  Ralts: { debut: c => c.deity(2 * c.m, c.m) },
  Abra: { runaway: c => times(c.m, () => c.addCard('Unown')) },
  Kirlia: { activateDiscard: 'one', activate: c => c.deity(2 * c.m, 2 * c.m) },
  Inkay: { aftermath: c => { times(c.m, () => c.summon('Unown', { plain: true })); c.buff(c.friends(), c.m, 0); } },
  Girafarig: { runaway: c => c.getPair('item', {}, c.m) },
  Elgyem: { activateDiscard: 'one', activate: c => c.randomItem(c.m) },
  Veluza: { kw: ['taunt', 'revive'], aftermath: c => c.deity(2 * c.m, c.m) },
  Sigilyph: { on: { summon: onPsychic(c => { c.buff(c.self, 2 * c.m, c.m); c.deity(2 * c.m, c.m); }) } },
  Gothita: { kw: ['revive'], activateDiscard: 'one', activate: c => c.tempBuff(ours(c, 'Psychic').filter(u => !c.has(u, 'revive')).slice(0, c.m), 0, 0, ['revive']) },
  Kadabra: { on: { discard: c => { c.buff(c.self, 4 * c.m, 4 * c.m); c.deity(4 * c.m, 4 * c.m); } } },
  Farigiraf: { runaway: c => c.getPair('pokemon', { types: ['Psychic'], not: [c.self.card] }, c.m) },
  Gothorita: { activateDiscard: 'one', activate: c => times(c.m, () => c.randomPokemon({ types: ['Psychic'], not: [c.self.card] })) },
  Beheeyem: { strike: getSolosis },
  Malamar: { aftermath: c => times(2 * c.m, () => c.summon('Unown', { atk: c.self.atk, plain: true })) }, // A Shiny: four plain ones (golden).
  Cosmog: {
    improves: 'lvl',
    on: { discard: c => { const k = c.progress(c.self, 'lvl', 1) * c.m; c.deity(k, k); } },
    now: (_c, prog, m) => { const k = (prog('lvl') + 1) * m; return `Now +${k}/+${k}.`; },
  },
  Gardevoir: { on: { discard: c => c.buff(c.others(), 4 * c.m, 4 * c.m) } },
  Duosion: { debut: getSolosis, aftermath: getSolosis },
  Alakazam: { activateDiscard: 'near', activate: c => c.goldNow(c.discarded() * c.m) },
  Cosmoem: { retaliateN: 4, retaliate: c => times(c.m, () => c.hurt(c.enemies().reduce<FxUnit | undefined>((a, b) => (b.hp > (a?.hp ?? 0) ? b : a), undefined), c.self.atk)) },
  Reuniclus: {
    on: { summon: onPsychic((c, u) => c.buff(u, 5 * (1 + c.counter('discards')) * c.m, 0)) },
    now: (counter, _prog, m) => `Now +${5 * (1 + counter('discards')) * m} Atk.`,
  },
  Mewtwo: { on: { bench: c => c.deity(5 * c.m, 5 * c.m) } },

  // ───────────── The Emissaries (deity.ts). They count, awaken and grow in combat.ts. ─────────────
  Solgaleo: { awaken: splitStats },
  Lunala: { aftermath: c => c.returnFallen(2 * c.m) },
  Necrozma: { kw: ['taunt'], aftermath: c => c.sleepAgain() },
};

/** Pecharunt: the exact copies its Prankster took, for its Aftermath. Kept by the combat unit, so each fight starts empty. */
const salvaged = new WeakMap<FxUnit, FxUnit[]>();
/** Lugia: a friendly Pokémon of Badge 6 or lower that isn't Shiny yet. */
const shinyable = (c: Ctx, u: FxUnit) => u.uid !== c.self.uid && !u.shiny && card(u.card).badge <= 6;

/** A plain copy: the card as printed (types-bg.md, Dark). Tokens stay tokens. */
export function plainCopy(name: string): string {
  const c = card(name);
  return c.special && c.specialFrom ? c.specialFrom : name;
}

/** Effects taught by items. The first two came from 0.2's Flame Orb and Black Belt, the third from Leftovers (gone in 0.7); no item teaches them now. */
export const TAUGHT_FX: Record<Taught, { strike?: Fx; moxie?: Fx; rest?: Fx; on?: Handlers }> = {
  'recoil+1/+1': { on: { recoil: c => c.buff(c.self, 1, 1) } },
  'strike-gem': { strike: c => c.useGem(c.self) },
  'rest+3/+3': { rest: c => c.buff(c.self, 3, 3) },
};

export const TAUGHT_TEXT: Record<Taught, string> = {
  'recoil+1/+1': 'Whenever you take Recoil damage, gain +1/+1.',
  'strike-gem': 'Charge: use a Gem on this.',
  'rest+3/+3': 'Rest: gain +3/+3.',
};

// ───────────── Items ─────────────

export interface ItemFx {
  /** Which Pokémon it can target; items with no target are used straight away. */
  target?: (c: Ctx, u: FxUnit) => boolean;
  /** "a Pokémon": the target can also be one in the Mart. Without it, only a friendly one ("a friendly Pokémon"). */
  mart?: boolean;
  /** Discard 1 items: the effect only happens if a card is discarded. */
  discard1?: boolean;
  /** Its `buff` calls include the player's extra item stats. */
  use: (c: Ctx, target: FxUnit | undefined) => void;
  /** It gives stats: Delibird can find it, and it must give the player's extra item stats (tests/items.test.ts checks every one). */
  stats?: boolean;
  /** It has Choose One (Gurdurr). */
  chooseOne?: boolean;
  /** "If you discard this": what happens when it is discarded from the hand, whatever did it. Its stats include the player's extra item stats. */
  discarded?: (c: Ctx) => void;
  /** Game.useItem does the work; `use` is not called. */
  engine?: string;
}

const t = (...types: PType[]) => (c: Ctx, u: FxUnit) => c.is(u, ...types);
const any = () => true;
/** A random handful of your Pokémon. */
const some = (c: Ctx, n: number) => c.rng.sample(c.friends(), n);
const E = (engine: string, more: Partial<ItemFx> = {}): ItemFx => ({ use: () => {}, engine, ...more });

/** Twisted Spoon and Sparkling Stone, which are used twice when discarded. */
const bendAll: Fx = c => c.buff(c.friends(), 1, 1), emissaryGift: Fx = c => c.deity(7, 7);

export const ITEM_FX: Record<string, ItemFx> = {
  // Badge 1
  'Poké Ball': { use: c => c.discover('pokemon', { badge: 1 }, 'Poké Ball: Discover a Badge 1 Pokémon') },
  'Lure Ball': E('Takes a random Mart Pokémon to the hand for free.'),
  'Poké Doll': { target: any, mart: true, stats: true, use: (c, u) => { c.buff(u, 0, 3); c.give(u, 'taunt'); } },
  'X Attack': { target: any, mart: true, stats: true, use: (c, u) => c.buff(u, 4, 0) },
  'Odd Egg': { use: c => { c.randomPokemon({ badge: 1 }); } },
  Pearl: { use: c => c.goldNow(1) },
  Potion: { target: any, mart: true, stats: true, use: (c, u) => c.buff(u, 2, 2) },
  Poffin: { stats: true, use: c => c.buffShop(null, 1, 2) },
  // Badge 2
  'Friend Ball': E('Gets a random different Pokémon sharing a type with the target.', { target: any, mart: true }),
  'X Speed': E('Adds a Prankster item for the next combat.', { stats: true }),
  'Explorer Kit': { use: c => c.goldNow(1), engine: 'Game.buyItem takes Recoil 3 for it instead of ₽.' },
  'Poké Radar': { use: c => { c.counter('freeRerolls', 2); } },
  'Spicy Curry': { stats: true, use: c => { for (const u of some(c, 4)) c.buff(u, 1, 2); } },
  'Great Ball': E('Discovers a Pokémon of your badge, Boxed until your next turn.'),
  'Coin Case': { use: c => c.maxGold(1) },
  'Careful Mint': E('+2/+3 now; +4/+6 at the start of the next turn after a win.', { target: any, mart: true, stats: true }),
  // Badge 3
  'Relic Coin': { use: c => c.goldNext(2) },
  'Escape Rope': E('Gets a plain copy of a random Pokémon from your last opponent\'s field.'),
  'Clever Feather': E('Gets a random Pokémon of your most common type.'),
  'Health Feather': { stats: true, use: c => { for (const u of some(c, 4)) c.buff(u, 0, 4); } },
  'Muscle Feather': { stats: true, use: c => { for (const u of some(c, 4)) c.buff(u, 4, 0); } },
  'Pay Day': E('₽3 next turn after a win, ₽1 after a tie.'),
  'Scope Lens': E('Discovers a Pokémon of your most common type.'),
  'Super Potion': { target: any, mart: true, stats: true, use: (c, u) => c.buff(u, 4, 8) },
  'Big Malasada': E('+1/+1, again for each different keyword on your field.', { target: any, mart: true, stats: true }),
  'Swift Feather': { stats: true, use: c => c.buff(c.friends()[0], 6, 6) },
  'Exp. Share': { stats: true, use: c => c.buff(c.friends(), 1, 1) },
  Honey: { stats: true, use: c => c.martBuff(2, 2) },
  'Quick Claw': E('Choose One; the second option waits for the next turn.', { stats: true, chooseOne: true }),
  'Poké Toy': E('+1/+2, then Taunt on or off.', { target: any, mart: true, stats: true }),
  'Pretty Feather': { use: c => c.goldNow(2) },
  // Badge 4
  'Miracle Seed': { stats: true, use: c => c.shopBuff(3, 3) },
  'Big Root': {
    target: t('Grass'), stats: true,
    use: (c, u) => { const s = c.martMostHp(); if (s) c.buff(u, Math.floor(s[0] / 2), Math.floor(s[1] / 2)); },
  },
  'Electric Memory': E('Gets a random Electric Pokémon and a copy of it.'),
  'Cell Battery': { target: any, mart: true, stats: true, use: (c, u) => { c.buff(u, 2, 2); c.buff(ours(c, 'Electric'), 2, 2); } },
  'Assault Vest': { target: any, mart: true, stats: true, use: (c, u) => { c.buff(u, 7, 7); c.give(u, 'taunt'); } },
  'Jungle Healing': E('After each reroll, a random Mart Pokémon gets +10/+10.', { stats: true }),
  Pokéblock: E('Mart Pokémon sharing a type with the target have +3/+3 for the rest of the game.', { target: any, mart: true, stats: true }),
  'Expert Belt': E('3 Gems on the target, then it takes the Gems used on its neighbours.', { target: any, mart: true }),
  'Silver Powder': E('Bug Pokémon have +2/+2 wherever they are, for the rest of the game.', { stats: true }),
  'Light Clay': {
    stats: true,
    use: c => c.buff(ofEachType(c), 3, 3),
  },
  'Nature Power': { target: any, mart: true, stats: true, use: (c, u) => naturePower(c, u) },
  'Metal Coat': { stats: true, use: c => c.buff(c.friends(u => c.has(u, 'shield')), 4, 2) },
  'Dragon Fang': { stats: true, use: c => { c.buff(c.friends(), 3, 2); c.buff(ours(c, 'Dragon'), 3, 2); c.buff(c.friends(u => c.has(u, 'shield')), 3, 2); } },
  'Weather Ball': { use: c => { c.addCard('Deerling (Summer Form)'); c.addCard('Deerling (Winter Form)'); } },
  'Spell Tag': E('Discovers a Dark Pokémon that is knocked out if played this turn.'),
  Metronome: E('Uses 2 random Mart items, on the target if they can.', { target: any, mart: true }),
  'Twisted Spoon': { stats: true, use: bendAll, discarded: c => times(2, () => bendAll(c)) },
  'Dire Hit': { use: c => { for (let i = 0; i < 3; i++) c.addItem('X Attack'); } },
  // Badge 5
  'Max Repel': E('Sets armor to 5.'),
  'Mystery Gift': E('Choose One: Discover a Pokémon of your badge, or a Mart item of your badge.', { chooseOne: true }),
  'Thick Club': E('Adds a Prankster item for the next combat.'),
  'Baton Pass': E('Sells the target and gives its stats to a random friendly Pokémon.', { target: any }),
  'Dusk Ball': E('Discovers an Aftermath Pokémon.'),
  'Odd Keystone': { use: c => c.goldNow(2), discarded: c => c.maxGold(2) },
  'Sparkling Stone': { stats: true, use: emissaryGift, discarded: c => times(2, () => emissaryGift(c)) },
  'Lava Cookie': { target: t('Fire'), use: (c, u) => { if (u) for (let i = 0; i < 3; i++) c.incinerate(u, 'random'); } },
  'Enigma Berry': E('Choose One: +6/+6 twice on the target, or +2/+2 to your Pokémon.', { target: any, mart: true, stats: true, chooseOne: true }),
  'Rare Candy': E('Turns the target into a random Pokémon of the next badge (Badge 6: another Badge 6), with the same stats.', { target: (_c, u) => card(u.card).badge <= 6, mart: true }),
  'Premier Ball': E('Discovers a Debut Pokémon.'),
  Itemfinder: E('Fills the Mart with items until it is refreshed.'),
  'Ability Capsule': E('Offers 3 trainer skills; the one picked replaces yours.'),
  'False Swipe': E('Adds a Prankster item for the next combat.'),
  /** Battlegrounds' Queen's Command. */
  'Muddy Water': { stats: true, use: c => { c.buff(c.friends(), 3, 3); c.buff(ours(c, 'Water'), 3, 3); } },
  // Badge 6
  'Exp. Candy XL': { stats: true, use: c => { c.buff(c.friends(), 2, 2); c.buff(c.friends(), 2, 2); } },
  'Shiny Charm': E('Makes the target Shiny (no Present).', { target: (_c, u) => !u.shiny && card(u.card).badge <= 4 }),
  'Poké Flute': E('Refreshes the Mart with Pokémon sharing a type with the target.', { target: any, mart: true }),
  // Only from Pokémon
  'Gem Day': { chooseOne: true, use: c => c.choose('Gem Day', [
    { text: 'Your Gems give an extra +1 Atk for the rest of the game.', art: { of: 'item', item: 'Power Bracer', name: 'Arm Day', stats: [1, 0] } },
    { text: 'Your Gems give an extra +1 HP for the rest of the game.', art: { of: 'item', item: 'Power Weight', name: 'Leg Day', stats: [0, 1] } },
  ], i => (i ? c.gemBonus(0, 1) : c.gemBonus(1, 0))) },
};

/** Mart items with Choose One, for Gurdurr. */
export const CHOOSE_ONE_ITEMS = Object.keys(ITEM_FX).filter(n => ITEM_FX[n].chooseOne);

/** The kinds of effects a card makes trigger again while it is on the field. */
export const extraKinds = (name: string): readonly ExtraKind[] => { const x = CARD_FX[name]?.extra; return typeof x === 'string' ? [x] : x ?? []; };
export const triggersAgain = (name: string, kind: ExtraKind): boolean => extraKinds(name).includes(kind);
/**
 * How many extra times effects of these kinds trigger with these Pokémon on the field (docs/prototype.md §3, rule 6): twice stays twice, so of
 * the cards that say "twice" (or "three times", from a Shiny) only the highest counts. Those that say "an extra time" (`adds`) come on top.
 */
export function extraTimes(units: readonly { card: string; shiny: boolean }[], ...kinds: ExtraKind[]): number {
  let most = 0, more = 0;
  for (const u of units) {
    if (!kinds.some(k => triggersAgain(u.card, k))) continue;
    const n = u.shiny ? 2 : 1;
    if (CARD_FX[u.card].adds) more += n;
    else most = Math.max(most, n);
  }
  return most + more;
}
