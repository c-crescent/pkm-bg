import cardsJson from '../data/cards.json';
import itemsJson from '../data/items.json';
import trainersJson from '../data/trainers.json';
import trinketsJson from '../data/trinkets.json';
import { DEITY_CARDS } from './deity';
import type { CardDef, ItemDef, PType, TrainerDef, TrinketDef, TrinketSize } from './types';

export const CARDS = cardsJson as CardDef[];
export const ITEMS = itemsJson as ItemDef[];
export const ALL_TRAINERS = trainersJson as TrainerDef[];
export const TRINKETS = trinketsJson as TrinketDef[];
export const TRAINERS = ALL_TRAINERS.filter(t => t.mvp);

const cardMap = new Map([...CARDS, ...DEITY_CARDS].map(c => [c.name, c]));
const itemMap = new Map(ITEMS.map(i => [i.name, i]));
const trainerMap = new Map(ALL_TRAINERS.map(t => [t.name, t]));
const trinketMap = new Map(TRINKETS.map(t => [t.id, t]));

/** Whether a name is a card (a choice can come from a trainer or an item instead). */
export const isCard = (name: string): boolean => cardMap.has(name);

export function card(name: string): CardDef {
  const c = cardMap.get(name);
  if (!c) throw new Error(`Unknown card ${name}`);
  return c;
}
export function item(name: string): ItemDef {
  const i = itemMap.get(name);
  if (!i) throw new Error(`Unknown item ${name}`);
  return i;
}
export function trainer(name: string): TrainerDef {
  const t = trainerMap.get(name);
  if (!t) throw new Error(`Unknown trainer ${name}`);
  return t;
}
export function trinket(id: string): TrinketDef {
  const t = trinketMap.get(id);
  if (!t) throw new Error(`Unknown trinket ${id}`);
  return t;
}
/** Mart cards: every card but the tokens and Badge 7 (docs/types-bg.md), which are never in the Mart or the pool. */
export const SHOP_CARDS = CARDS.filter(c => !c.special && !c.token && c.badge <= 6);

/** The fossils (Revive), and the Pokémon only they lead to. */
export const FOSSILS = CARDS.filter(c => c.fossil).map(c => c.name);
export const FOSSIL_POKEMON = new Set(FOSSILS.flatMap(n => { const into = card(n).fossil!.into; return [into, ...card(into).evolutions.map(e => e.to)]; }));

export const RULES = {
  /** Turns until an Excavation Site opens (BG Lockbox: 5). */
  siteTurns: 5,
  startHp: 30,
  /** Trainers you choose from at the start (user, 2027-01-01). A bot picks at random from 4 (ai.ts), which more would not change. */
  trainerChoices: 6,
  boardSize: 7,
  handSize: 10,
  goldCap: 12,
  /** Hard mode: from turn `from`, the bots' money grows by `step` a turn instead of 1, up to `cap` (user, 2026-12-23; the cap is a first pass). */
  hardGold: { from: 5, step: 2, cap: 24 },
  /** Trinkets, in games started with them, and for the trainers who buy one of their own in any game (docs/trinkets.md). */
  trinkets: {
    /** The turn each size is offered. */
    turns: { Lesser: 6, Greater: 9 },
    /** The trainers who buy one more, whether the game has trinkets or not (BG Marin the Manager and Buttons). */
    trainers: { Raifort: { turn: 5, size: 'Lesser' }, Lisia: { turn: 8, size: 'Greater' } } as Record<string, { turn: number; size: TrinketSize } | undefined>,
    options: 4,
    /** Pokémon of a type on the field for you to be in it, as in Battlegrounds. A trinket for any other type costs `discount` less. */
    inType: { Lesser: 2, Greater: 3 },
    discount: 2,
    /** At least one option costs this or less. */
    cheap: 2,
    /** Whether the bots get the usual two (recommended in the plan, not confirmed by the user). */
    bots: true,
  },
  /** Endless mode: what the stats of a rival's field are multiplied by at the end of every turn (rounded down). */
  endlessScale: 1.5,
  /** Grass Pokémon Erika buys for each Sunkern. */
  /** Erika: Grass Pokémon played per badge discount, and the discount (BG Avalanche: 3 Elementals, 3 Gold). */
  overgrowthGrass: 3,
  overgrowthDiscount: 3,
  /** Gardenia: cards bought (Pokémon and items) for each Ogerpon from Solar Power. */
  solarPowerBuys: 10,
  /** Flannery: damage her Pokémon must deal (whole game) before Flame Charge opens (BG Bloodfury: 150). */
  flameChargeDamage: 150,
  /** Nessa: total Atk on the field that opens Nessa's Ambitions (BG Azshara's Ambition: 30). */
  ambitionAtk: 30,
  /** Bea: the badge that opens Crossroads (user, 2026-12-18). */
  crossroadsBadge: 4,
  /** Agatha: the badge that opens Unnatural Selection (BG Rune of Damnation: Tier 2). */
  unnaturalBadge: 2,
  /** Professor Sada: the turn Paradox Rift opens (BG Reclaimed Souls: turn 3). */
  paradoxTurn: 3,
  /** Kahili: the turn On Target opens (user). */
  onTargetTurn: 3,
  /** Elesa: Pokémon sold for each random Electric Pokémon (BG Gone Fishing: 5). */
  highwaySells: 5,
  /** Iono: the turn Electric Streamer opens (user). */
  streamerTurn: 4,
  /** Roxie: ₽ gained for each badge earned (BG Everbloom: 2). */
  rampingGold: 2,
  /** Canari: badges' worth bought for each Present (BG Natural Balance: 20 Tiers). */
  followerBadges: 20,
  /** Geeta: ₽ to spend before the Badge 7 Pokémon she chose arrives (BG Choose Your Champion: 60). */
  assessmentSpend: 60,
  /** Rosa: Encouragement works at the end of every this many turns (BG Upbeat Harmony: 3). */
  encourageTurns: 3,
  /** Gloria: attacks her Pokémon must make before Champion Time opens (BG Demon Hunter Training: 14). */
  championAttacks: 14,
  /** Iris: the badge that opens Fighting Spirit (worded like Bea's Crossroads, user, 2026-12-21). */
  fightingSpiritBadge: 4,
  /** Poppy: the badge that opens Tinker Time (BG Tinker: Tier 4). */
  tinkerBadge: 4,
  /** Penny: random keywords System Hack gives after each refresh (BG Enhancification: twice). */
  hackTimes: 2,
  /** Mallow: Mart Pokémon in the pot for each Discover (BG Stir the Pot: 3). */
  potSize: 3,
  /** Candice: what a Pokémon costs, and how many fewer the Mart offers (BG Stay Frosty: 2 and 1). */
  snowDayCost: 2,
  snowDayFewer: 1,
  /** Lillie: ₽ from Lillie's Determination on turn 1; ₽1 more each turn (BG Piggy Bank: 2). */
  determinationGold: 2,
  /** Whitney: Pokémon bought for each copy (BG Glaive Ricochet: 3). */
  bargainBuys: 3,
  /** Acerola: the turn Premonition opens. Nobody has fought on turn 1. */
  premonitionTurn: 2,
  /** Drasna: the turn At That Age opens (user, 2026-12-21). */
  atThatAgeTurn: 3,
  /** Zinnia: the turn Dragon Ascent opens (BG Stormpike Strength: turn 7). */
  ascentTurn: 7,
  startGold: 3,
  buyCost: 3,
  sellValue: 1,
  rerollCost: 1,
  badgeCosts: [0, 5, 7, 8, 9, 10], // cost to reach badge i+1
  shopSlots: [3, 4, 4, 5, 5, 6],
  itemSlots: [1, 1, 1, 1, 2, 2],
  copies: [15, 15, 13, 11, 9, 7], // The Hearthstone wiki's numbers (user, 2026-12-22).
  /** Copies of each Mart item, by its badge: Battlegrounds' Tavern spell counts. */
  itemCopies: [5, 7, 9, 11, 9, 7],
  budget: [6, 8, 10, 12, 15, 18],
  /** The most damage one combat can deal to a player. No limit once only the top 4 are left. */
  damageCap: (turn: number, playersLeft: number) => (playersLeft <= 4 ? Infinity : turn < 4 ? 5 : turn < 8 ? 10 : 15),
  players: 8,
  timer: (turn: number) => Math.min(90, 45 + 5 * (turn - 1)),
};

export const NEUTRAL_TYPES: PType[] = ['Normal'];
/** The types a lobby draws from (docs/types-bg.md). Dragon is one since 0.7, Steel since 0.9, Psychic since 0.10, Ground since 0.11. */
export const LOBBY_POOL: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Flying', 'Electric', 'Bug', 'Dragon', 'Steel', 'Psychic', 'Ground'];
/** How many of them each lobby has, next to Normal. */
export const LOBBY_TYPES = 5;
