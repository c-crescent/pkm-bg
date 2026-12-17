export type PType =
  | 'Fire' | 'Water' | 'Grass' | 'Psychic' | 'Fighting' | 'Dark'
  | 'Normal' | 'Dragon' | 'Flying' | 'Ground' | 'Electric';

/** Working terms from GDD §6.3 (code names). Card text uses the §6.3a names. */
export type Keyword =
  | 'shield'        // Stalwart
  | 'revive'        // Sturdy
  | 'poisonous'     // Toxic
  | 'doubleAttack'  // Double Hit
  | 'taunt'         // Follow Me
  | 'cleave'        // Sweep
  | 'effectImmune'; // Magic Guard

export const KEYWORD_NAMES: Record<Keyword, string> = {
  shield: 'Stalwart', revive: 'Sturdy', poisonous: 'Toxic', doubleAttack: 'Double Hit',
  taunt: 'Follow Me', cleave: 'Sweep', effectImmune: 'Magic Guard',
};

export interface Evolution { to: string; method: string } // 'triple' or an item name

export interface CardDef {
  name: string;
  badge: number;
  types: PType[];
  atk: number;
  hp: number;
  text: string;
  dex: number;
  legendary: boolean;
  section: string;
  line: number;
  from: string | null;
  method: string | null;
  evolutions: Evolution[];
  /** Sunkern, Sunflora and Poochyena: never in the shop. */
  token: boolean;
  special: boolean;
  specialFrom: string | null;
}

export interface ItemDef {
  name: string;
  badge: number;
  kind: 'Type' | 'Neutral' | 'Evolution';
  type: PType | null;
  cost: number;
  text: string;
  evolutions?: { from: string; to: string }[];
}

export interface TrainerDef {
  name: string;
  type: PType | null;
  kind: 'active' | 'passive' | 'start';
  cost: number;
  skill: string;
  text: string;
  armor: number;
  mvp: boolean;
}

/** Effects taught by items; they carry over through evolution (GDD §8.6). */
export type Taught = 'recoil+1/+1' | 'strike-gem';

/** What a Move or X Attack gives: it lasts through combat and ends at the start of your next turn. */
export interface Temp { atk: number; hp: number; kw: Keyword[] }

/** A Pokémon the player owns, on the board or in the hand. */
export interface Unit {
  uid: number;
  card: string;
  atk: number;
  hp: number;
  shiny: boolean;
  /** Keywords gained permanently (on top of the card's own). */
  kw: Keyword[];
  taught: Taught[];
  /** Pool copies this unit stands for; returned to the pool when it leaves the game. */
  copies: Record<string, number>;
  /** Training progress and other per-unit counters. */
  prog: Record<string, number>;
  /** One-shot flags (e.g. training done). */
  done: Record<string, boolean>;
  /** Already counted in `atk` and `hp`; taken off again next turn. */
  temp: Temp;
}

export type HandCard =
  /** `boxed`: the turn it opens. Until then it only takes up a hand slot (see Game.isBoxed). */
  | { kind: 'unit'; unit: Unit; boxed?: number }
  | { kind: 'item'; item: string; id: number }
  | { kind: 'gem'; id: number }
  /** A Water Move, gone at the end of the turn. `from` is the card that gives it; `m` is 2 from a Shiny. */
  | { kind: 'move'; from: string; m: number; id: number }
  /** The reward for an evolution: play it to Discover a Pokémon of `badge`, set when it was earned. `from` is what evolved. */
  | { kind: 'present'; badge: number; from: string; id: number };

export interface ShopSlot {
  card: string;
  /** Extra stats from shop buffs. */
  atk: number;
  hp: number;
  frozen: boolean;
  id: number;
}

export interface ItemSlot { item: string; frozen: boolean; id: number }

export type Pending =
  | { kind: 'discover'; title: string; options: string[]; what: 'pokemon' | 'item'; bonus?: [number, number]; resolve?: (choice: number) => void }
  | { kind: 'form'; title: string; options: string[]; resolve: (choice: number) => void }
  /** A plain choice between labels (Porygon). */
  | { kind: 'option'; title: string; card: string; options: string[]; resolve: (choice: number) => void }
  /** A shop Pokémon to Absorb. null takes the one with the most stats. */
  | { kind: 'absorb'; title: string; /** The Pokémon that absorbs. */ uid: number; resolve: (slot: number | null) => void };

export interface PlayerStats {
  gemsUsed: number;
  pokemonBought: number;
  itemsBought: number;
  rerolls: number;
  sells: number;
  recoilTaken: number;
  triples: number;
  plays: number;
}

/** One combat from a player's side. `damage` is what the loser took: 0 for a draw or a win over the ghost. */
export interface Fight { turn: number; opponent: string; result: 'won' | 'lost' | 'drew'; damage: number }

export interface Player {
  id: number;
  name: string;
  human: boolean;
  trainer: string;
  hp: number;
  armor: number;
  gold: number;
  /** Gold to add at the start of next turn (Amulet Coin, Purrloin…). */
  goldNext: number;
  /** Permanent extra money each turn, above the usual cap (Erika). */
  maxGoldBonus: number;
  badge: number;
  badgeCost: number;
  board: Unit[];
  hand: HandCard[];
  shop: (ShopSlot | null)[];
  itemShop: (ItemSlot | null)[];
  alive: boolean;
  placement: number;
  /** What Grass Pokémon in the shop have for the rest of the game. */
  shopBuff: [number, number];
  /** Dark Pokémon have +X/+Y wherever they are: board, hand, shop and combat tokens. */
  darkBuff: [number, number];
  /** Extra +X/+Y per Gem. */
  gemBonus: [number, number];
  /** Extra +X/+Y from each shop item that gives stats. */
  itemBonus: [number, number];
  /** Game-long counters: `used` (Moves and items), `abraDiscarded`, `grassBought`, `oddishAtk`, `oddishHp`. */
  counters: Record<string, number>;
  /** Counters that reset every turn: `moves`, `items`, `discards`, `recoilRerolls`, `dampRock`, `outlet<uid>`… */
  turn: Record<string, number>;
  skillUses: number;
  lastOpponents: number[];
  lastOpponentBoard: string[];
  /** Sonia's Lucky Egg: the Pokémon she chose, which she gets a Boxed copy of on every odd turn. */
  starter: string | null;
  /** The latest combats, oldest first. */
  fights: Fight[];
  pending: Pending[];
  stats: PlayerStats;
  difficulty: 'normal';
  log: string[];
}

export type CombatEvent =
  | { t: 'start' }
  | { t: 'attack'; side: 0 | 1; from: number; to: number }
  | { t: 'damage'; uid: number; amount: number; effect: boolean }
  | { t: 'shield'; uid: number }
  | { t: 'faint'; uid: number }
  | { t: 'revive'; uid: number }
  | { t: 'summon'; uid: number }
  | { t: 'trigger'; uid: number; what: string }
  /** Cards an effect put in the owner's hand, as they happen. */
  | { t: 'gain'; cards: HandCard[] }
  | { t: 'end'; winner: 0 | 1 | null; damage: number };

export interface CombatUnitView {
  uid: number; card: string; atk: number; hp: number; maxHp: number; shiny: boolean; kw: Keyword[]; taught: Taught[];
}

export interface CombatFrame {
  ev: CombatEvent;
  text: string;
  boards: [CombatUnitView[], CombatUnitView[]];
}

export interface CombatResult {
  winner: 0 | 1 | null;
  damage: number;
  survivors: [number, number];
  frames: CombatFrame[];
  attacks: number;
}
