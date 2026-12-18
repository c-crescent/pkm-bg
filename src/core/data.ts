import cardsJson from '../data/cards.json';
import itemsJson from '../data/items.json';
import trainersJson from '../data/trainers.json';
import type { CardDef, ItemDef, PType, TrainerDef } from './types';

export const CARDS = cardsJson as CardDef[];
export const ITEMS = itemsJson as ItemDef[];
export const ALL_TRAINERS = trainersJson as TrainerDef[];
export const TRAINERS = ALL_TRAINERS.filter(t => t.mvp);

const cardMap = new Map(CARDS.map(c => [c.name, c]));
const itemMap = new Map(ITEMS.map(i => [i.name, i]));
const trainerMap = new Map(ALL_TRAINERS.map(t => [t.name, t]));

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
export const hasCard = (name: string) => cardMap.has(name);

/** Mart cards: every card but the tokens. */
export const SHOP_CARDS = CARDS.filter(c => !c.special && !c.token);

export const RULES = {
  startHp: 30,
  boardSize: 7,
  handSize: 10,
  goldCap: 12,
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
  /** Bea: the badge that opens Crossroads. */
  crossroadsBadge: 3,
  /** Agatha: the badge that opens Unnatural Selection (BG Rune of Damnation: Tier 2). */
  unnaturalBadge: 2,
  startGold: 3,
  buyCost: 3,
  sellValue: 1,
  rerollCost: 1,
  badgeCosts: [0, 5, 7, 8, 9, 10], // cost to reach badge i+1
  shopSlots: [3, 4, 4, 5, 5, 6],
  itemSlots: [1, 1, 1, 1, 2, 2],
  copies: [18, 15, 13, 11, 9, 6],
  budget: [6, 8, 10, 12, 15, 18],
  /** The most damage one combat can deal to a player. No limit once only the top 4 are left. */
  damageCap: (turn: number, playersLeft: number) => (playersLeft <= 4 ? Infinity : turn < 4 ? 5 : turn < 8 ? 10 : 15),
  players: 8,
  timer: (turn: number) => Math.min(90, 45 + 5 * (turn - 1)),
};

export const NEUTRAL_TYPES: PType[] = ['Normal', 'Dragon'];
/** The MVP lobby: 5 types plus Normal (docs/types-bg.md). Dragon is never rolled; it appears only as a second type. */
export const MVP_ROTATION: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark'];

/** Evolution items and which lines use them. */
export const EVO_ITEMS = ITEMS.filter(i => i.kind === 'Evolution');
