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

/** Shop cards: every roster card (special forms and tokens are never in the shop). */
export const SHOP_CARDS = CARDS.filter(c => !c.special && !c.token);

export const RULES = {
  startHp: 30,
  boardSize: 7,
  handSize: 10,
  goldCap: 12,
  /** Grass Pokémon Erika buys for each Sunkern. */
  overgrowthGrass: 3,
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

export const TRIANGLES: PType[][] = [
  ['Fire', 'Grass', 'Water'],
  ['Psychic', 'Fighting', 'Dark'],
  ['Electric', 'Flying', 'Ground'],
];
export const NEUTRAL_TYPES: PType[] = ['Normal', 'Dragon'];
/** MVP: both MVP triangles are always active (GDD §11.3). */
export const MVP_ROTATION: PType[] = ['Fire', 'Water', 'Grass', 'Psychic', 'Fighting', 'Dark'];

/** Defender type → the type it is weak to (GDD §6.2). */
export const WEAK_TO: Partial<Record<PType, PType>> = {
  Fire: 'Water', Water: 'Grass', Grass: 'Fire',
  Psychic: 'Dark', Fighting: 'Psychic', Dark: 'Fighting',
  Electric: 'Ground', Flying: 'Electric', Ground: 'Flying',
};

/** ×2 if any attacker type hits any defender type's weakness, else ×1. Neutral types never matter. */
export function typeMultiplier(attacker: readonly PType[], defender: readonly PType[]): number {
  for (const d of defender) {
    const w = WEAK_TO[d];
    if (w && attacker.includes(w)) return 2;
  }
  return 1;
}

/** Evolution items and which lines use them. */
export const EVO_ITEMS = ITEMS.filter(i => i.kind === 'Evolution');
