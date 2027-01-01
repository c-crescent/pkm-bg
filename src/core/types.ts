import type { DeityName } from './deity';
import type { Secret } from './secrets';

export type PType =
  | 'Fire' | 'Water' | 'Grass' | 'Psychic' | 'Fighting' | 'Dark'
  | 'Normal' | 'Dragon' | 'Flying' | 'Ground' | 'Electric' | 'Bug' | 'Steel';

/** Code names for the keywords. Card text uses the names in KEYWORD_NAMES (docs/types-bg.md, Terms). */
export type Keyword =
  | 'shield'        // Stalwart
  | 'revive'        // Sturdy
  | 'poisonous'     // Toxic
  | 'doubleAttack'  // Double Hit
  | 'taunt'         // Taunt
  | 'cleave'        // Spread
  | 'resilient';    // Resilient

export const KEYWORD_NAMES: Record<Keyword, string> = {
  shield: 'Stalwart', revive: 'Sturdy', poisonous: 'Toxic', doubleAttack: 'Double Hit',
  taunt: 'Taunt', cleave: 'Spread', resilient: 'Resilient',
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
  /** Sunkern, Mienfoo, Zubat and Greavard: never in the Mart. */
  token: boolean;
  special: boolean;
  specialFrom: string | null;
  /** Normal's type-support cards: in the pool only when this type is in the lobby. */
  lobby: PType | null;
  /** Clay: it counts as every type (`types` lists them all, Ground first). */
  clay?: true;
  /** A fossil: it never reaches the hand, and revives into this Pokémon after `turns` turns (Game.startRevive). */
  fossil?: { into: string; turns: number };
}

export interface ItemDef {
  name: string;
  badge: number;
  /** `Effect`: only Pokémon give it; never in the Mart. `Evolution` items are out of 0.2. */
  kind: 'Type' | 'Neutral' | 'Effect' | 'Evolution';
  type: PType | null;
  cost: number;
  text: string;
  evolutions?: { from: string; to: string }[];
}

export type TrinketSize = 'Lesser' | 'Greater';
export interface TrinketDef {
  /** Its name and size: the same name can come in both. */
  id: string;
  name: string;
  size: TrinketSize;
  /** The type it is offered for, or null for a neutral one. */
  type: PType | null;
  cost: number;
  text: string;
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
export type Taught = 'recoil+1/+1' | 'strike-gem' | 'rest+3/+3';

/** What a TM or X Attack gives: it lasts through combat and ends at the start of your next turn. */
export interface Temp { atk: number; hp: number; kw: Keyword[] }

/** A card merged onto a Pokémon with Magnet Pull. Its text works from there, as a Shiny's if it was one. */
export interface Magnet { card: string; shiny: boolean }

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
  /** Keywords it lost, printed ones included (Poké Toy). */
  lost?: Keyword[];
  /** The Gems used on it, and what they gave. Never changed in place: copies of a Pokémon share it. */
  gems?: Gems;
  /** The cards merged onto it, in order. Never changed in place: copies of a Pokémon share it. */
  magnets?: Magnet[];
}

/** `pair`: linked cards share a number. Playing `picks` of them discards the others (Game.getPair). */
export type HandCard =
  /** `boxed`: the turn it opens. Until then it only takes up a hand slot (see Game.isBoxed). */
  | { kind: 'unit'; unit: Unit; boxed?: number; pair?: number; picks?: number }
  | { kind: 'item'; item: string; id: number; pair?: number; picks?: number }
  | { kind: 'gem'; id: number }
  /** A TM, gone at the end of the turn it was given. `from` is the card that gives it; `m` is 2 from a Shiny. */
  | { kind: 'move'; from: string; m: number; lvl?: number; id: number }
  /** The reward for an evolution: play it to Discover a Pokémon of `badge`, set when it was earned. `from` is what evolved. */
  | { kind: 'present'; badge: number; from: string; id: number }
  /** An Excavation Site: it can't be played or discarded, and opens into a Shiny Pokémon in `left` turns. */
  | { kind: 'site'; left: number; id: number };

/** A fossil that is reviving, off the bench and the field. What each copy was given in the Mart adds up in it. */
export interface Reviving {
  fossil: string;
  /** Turns until its Pokémon comes. At 0 it waits for room on the bench, or for the fight to end. */
  left: number;
  atk: number;
  hp: number;
  kw: Keyword[];
  taught: Taught[];
  copies: Record<string, number>;
  gems?: Gems;
  /** The uids of the copies: what was aimed at one in the Mart (Careful Mint) finds the fossil by it, and its Pokémon keeps the first. */
  uids: number[];
}

/** Gems used on a Pokémon: how many, and the stats they gave it (a Gem's worth grows over the game). */
export interface Gems { n: number; atk: number; hp: number }

export interface ShopSlot {
  card: string;
  /** Extra stats from shop buffs. */
  atk: number;
  hp: number;
  frozen: boolean;
  id: number;
  /** What an item, TM or Gem used on it gave, kept when it is bought. `temp` is part of atk/hp and ends next turn. */
  kw?: Keyword[];
  lost?: Keyword[];
  taught?: Taught[];
  temp?: Temp;
  gems?: Gems;
  /** Set once something targets it, so later effects (Careful Mint) find it after it is bought. */
  uid?: number;
}

/** Something an item set up for later (Pay Day, Careful Mint, Quick Claw). */
export type Later =
  | { kind: 'payDay' }
  | { kind: 'mint'; uid: number; atk: number; hp: number }
  | { kind: 'mintWon'; uid: number; atk: number; hp: number }
  | { kind: 'quickClaw'; atk: number; hp: number };

/** A Prankster item waiting for the next combat. */
export interface PrankItem { item: 'X Speed' | 'Thick Club' | 'False Swipe'; atk: number; hp: number }

export interface ItemSlot { item: string; frozen: boolean; id: number }

/** What an option's picture shows. `stats` are drawn as badges, `times` as ×n, and `later` as a clock: it waits for your next turn. */
export interface OptionArt {
  /** keyword: a card with that keyword's edge. token: that Pokémon. field: your Pokémon. target: the Pokémon `uid`. pokemon: one you get (of `type`). items: Mart items. */
  of: 'gem' | 'item' | 'field' | 'target' | 'pokemon' | 'items' | 'reroll' | 'money' | 'keyword' | 'token';
  stats?: [number, number];
  times?: number;
  /** Money: how much more. */
  plus?: number;
  later?: boolean;
  type?: PType;
  uid?: number;
  keyword?: Keyword;
  token?: string;
  /** The item shown, and what the option is called if it has a name of its own. */
  item?: string;
  name?: string;
}
/** One side of a Choose One. The picture is required, so no option can go without its own. */
export interface Choice { text: string; art: OptionArt }

export type Pending =
  | { kind: 'discover'; title: string; options: string[]; what: 'pokemon' | 'item'; bonus?: [number, number]; resolve?: (choice: number) => void }
  | { kind: 'form'; title: string; options: string[]; /** Which options are the Shiny form. */ shinies: boolean[]; resolve: (choice: number) => void }
  /** A plain choice between labels (Porygon). */
  /** `players`: the two players of the fight Briar bets on (option 0 is the first). */
  | { kind: 'option'; title: string; card: string; options: string[]; resolve: (choice: number) => void; players?: [number, number]; /** Choose One: a picture for each option. */ art?: OptionArt[]; /** The options are Pokémon, shown as their cards (Acerola). */ cards?: boolean; /** The Pokémon on the field that asks. */ uid?: number }
  /** Trinkets, by id, and what each costs this player. It has no callback: Game.choose buys it. null takes the cheapest. */
  | { kind: 'trinket'; title: string; options: string[]; costs: number[] }
  /** A shop Pokémon to Incinerate. null takes the one with the most stats. */
  | { kind: 'incinerate'; title: string; /** The Pokémon that incinerates. */ uid: number; resolve: (slot: number | null) => void };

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
  /** Gold to add at the start of next turn (Relic Coin, Purrloin…). */
  goldNext: number;
  /** Each amount in `goldNext`, in order: every one counts as its own gain when it arrives. */
  banked: number[];
  /** Permanent extra money each turn, above the usual cap (Erika). */
  maxGoldBonus: number;
  badge: number;
  badgeCost: number;
  board: Unit[];
  hand: HandCard[];
  /** Fossils that are reviving, in the order they were got. */
  reviving: Reviving[];
  shop: (ShopSlot | null)[];
  itemShop: (ItemSlot | null)[];
  alive: boolean;
  placement: number;
  /** One of the champion's rivals in endless mode: nothing can hurt them. */
  rival?: boolean;
  /** What Grass Pokémon in the Mart have for the rest of the game. */
  shopBuff: [number, number];
  /** What every Pokémon in the Mart has for the rest of the game (Honey, Oricorio). */
  martBuff: [number, number];
  /** Pokémon of one card that have +X/+Y wherever they are (Alolan Rattata). */
  cardBuff: Record<string, [number, number]>;
  /** Dark Pokémon have +X/+Y wherever they are: board, hand, shop and combat tokens. */
  darkBuff: [number, number];
  /** The Atk and HP of the player's own Deity, for the whole game. Null when the lobby has none. */
  deity: [number, number] | null;
  /** Pokémon of a type have +X/+Y wherever they are (Silver Powder). Dark uses `darkBuff`. */
  typeBuff: Partial<Record<PType, [number, number]>>;
  /** Mart Pokémon sharing a type with these have +X/+Y for the rest of the game (Pokéblock). */
  typeMart: { types: PType[]; atk: number; hp: number }[];
  /** Each Jungle Healing used: what a random Mart Pokémon gets after every reroll. */
  healing: [number, number][];
  /** Items waiting on the next combat or turn. */
  later: Later[];
  prank: PrankItem[];
  /** The trainer whose skill this player uses: their own, until Ability Capsule. */
  skill: string;
  /** Extra +X/+Y per Gem. */
  gemBonus: [number, number];
  /** Extra +X/+Y from each shop item that gives stats. */
  itemBonus: [number, number];
  /** Game-long counters: `used` (items from the hand), `deepBlues`, `ballers`, `freeRerolls`, `itemDiscount`, `grassBought`, `skillMoney` (the maximum ₽ from Cynthia's skill), `discards` (cards discarded, whatever did it), `fossils` (got), `revived` (fossils)… */
  counters: Record<string, number>;
  /** Counters that reset every turn: `moves`, `items`, `recoilRerolls<uid>`, `dampRock`… */
  turn: Record<string, number>;
  skillUses: number;
  lastOpponents: number[];
  lastOpponentBoard: string[];
  /** What you had on your own field in your last combat, by card (Acerola guesses at it). */
  lastBoard: string[];
  /** Your Pokémon that fainted last combat, by card (Professor Sada). */
  lastFainted: string[];
  /** The trinkets bought, by id, in order. */
  trinkets: string[];
  /** Portable Factory: the Pokémon it makes. */
  factory?: string;
  /** Escapee Portrait: the Shiny Pokémon waiting for room on the bench. */
  owedShiny?: string;
  /** Dawn's Grand Festival: Pokémon waiting for a badge. */
  festival: { badge: number; card: string }[];
  /** Briar's Educated Guess: the fight she bet on, and the winner she picked. */
  wager?: { a: number; b: number; pick: number };
  /** Jasmine's Secrets that haven't happened yet, in the order she set them. */
  secrets: Secret[];
  /** Whitney's Goldenrod Bargain: the Pokémon bought toward the next copy, by card. */
  bargain: string[];
  /** Mallow's Kitchen: the Mart Pokémon in the pot, by card. */
  pot: string[];
  /** Hapu's Grand Trial: the type her Discover is of this turn. */
  trial?: PType;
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
  | { t: 'attack'; side: 0 | 1; from: number; to: number; /** The neighbours a Spread attack also hits. */ spread: number[] }
  | { t: 'damage'; uid: number; amount: number; effect: boolean }
  | { t: 'shield'; uid: number }
  | { t: 'faint'; uid: number }
  | { t: 'revive'; uid: number }
  /** `by`: the Pokémon it comes from, which may have fainted. `ascent`: Zinnia's copy. `hand`: summoned from the owner's hand, so `by` is a card in the hand, not on the field. `awaken`: a Deity, where `by` fainted. */
  | { t: 'summon'; uid: number; by: number; ascent?: boolean; hand?: boolean; awaken?: boolean }
  /** A side's Deity changed while it is off the field: it grew by this much, or it went back to sleep (`sleep`). */
  | { t: 'deity'; side: 0 | 1; atk: number; hp: number; sleep?: boolean }
  | { t: 'trigger'; uid: number; what: string }
  /** `by`, which has fainted, takes this one down with it (Bouffalant). */
  | { t: 'destroy'; uid: number; by: number }
  /** One of a side's Secrets (Jasmine) happens, set off by this Pokémon of its. */
  | { t: 'secret'; side: 0 | 1; uid: number; name: Secret }
  /** Cards an effect put in the owner's hand, as they happen. */
  | { t: 'gain'; cards: HandCard[] }
  | { t: 'end'; winner: 0 | 1 | null; damage: number };

export interface CombatUnitView {
  uid: number; card: string; atk: number; hp: number; maxHp: number; shiny: boolean; kw: Keyword[]; taught: Taught[]; magnets?: Magnet[];
}

/** A side's Deity at one moment of a fight. `waiting`: it is due, but the field is full. `left`: how many more have to faint before it awakens. */
export interface DeityView { name: DeityName; atk: number; hp: number; state: 'asleep' | 'waiting' | 'awake' | 'fainted'; left: number }

export interface CombatFrame {
  ev: CombatEvent;
  text: string;
  boards: [CombatUnitView[], CombatUnitView[]];
  /** Each side's Deity. Left out when neither has one. */
  deities?: [DeityView | null, DeityView | null];
}

export interface CombatResult {
  winner: 0 | 1 | null;
  damage: number;
  survivors: [number, number];
  frames: CombatFrame[];
  attacks: number;
  /** Damage each side's Pokémon dealt, attacks and effects (Flannery's Flame Charge). */
  dealt: [number, number];
  /** Attacks each side's Pokémon made (Gloria's Champion Time). */
  attacksBy: [number, number];
  /** Cards of each side's Pokémon that fainted, in order (Professor Sada's Paradox Rift). */
  fainted: [string[], string[]];
  /** Each side's Secrets that haven't happened (Jasmine). */
  secrets: [Secret[], Secret[]];
}
