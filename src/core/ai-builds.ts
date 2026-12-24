/**
 * The AI's builds (docs/ai-plan.md, "Builds"). Each build has core slots: a slot is filled by any one of its
 * cards, and a card's earlier stages count toward it (Darumaka toward Darmanitan). Helpers aren't needed for the
 * build, but the AI values them once it leans toward it. `many` are core cards worth several copies.
 */
import { FOSSILS, card, isCard } from './data';
import { CARD_FX } from './effects';
import type { PType, Unit } from './types';
import { cardKeywords, hasTrigger, isType } from './units';

/**
 * How a build spends its turns once it runs (docs/ai-plan.md, "Cycling"; user, 2026-12-22). Cycling through slot 7 is the default:
 * `cycle` buys, plays and sells Pokémon before anything else; `items` buys Mart items first, then cycles with what is left.
 * `reroll` is the exception: nothing grows from plays, so it only looks for better pieces and copies.
 */
export type Style = 'cycle' | 'items' | 'reroll';
/** The Pokémon a build cycles: any that match one of these. */
export interface Fuel { cards?: string[]; types?: PType[]; debuts?: boolean; any?: boolean; /** Until every core slot is filled, only what gives something back is cycled; the rest of the ₽ goes to rerolls. */ seeks?: boolean; /** More types, while this card waits in the hand (Tapu Koko grows there with every Electric Pokémon played). */ held?: { card: string; types: PType[] }; /** More types, while one of these is on the field (Larvesta and Charmander react to every Fire Pokémon played). */ beside?: { cards: string[]; types: PType[] } }

export interface Build {
  id: string;
  type: PType;
  style: Style;
  /** Every build but a `reroll` one: what it cycles, and the cards that pay for it (one of them on the field is enough). */
  fuel?: Fuel;
  engine?: string[];
  core: string[][];
  helpers: string[];
  many?: string[];
  /** Cards that go in whatever their stats once the build runs, though it runs without them: a helper worth more than a second copy of a core card (Oranguru, beside Oricorio), or a second copy that is itself the biggest boost (Greninja). */
  best?: string[];
  /** Slots that share a list (Flying: any 2 generators) each need a different card. */
  distinct?: boolean;
  /** The AI commits once the first this many slots are filled; the rest stay worth finding. Without it, all of them. */
  commit?: number;
  /** The first slot leads: the others count for nothing until its card, or a stage of it, is there. */
  lead?: boolean;
  /** That first card has to come early (`leadTurns`), in a `distinct` build too. */
  early?: boolean;
  /** Leaned toward only once this holds, however far along the slots are (hand buffing: one summoner alone starts nothing). */
  start?: (owned: Unit[]) => boolean;
  /** Pokémon of a type its core pays off on: it is finished only with this many of them besides the first core card. */
  needs?: { type?: PType; /** Or Pokémon with Charge, of any type (Annihilape). */ charge?: boolean; /** Those with Stalwart count as well as the type, their own or merged (Metagross). */ shield?: boolean; n: number };
  /** Core cards that can fill two slots of a `distinct` build: a second copy counts as another card (Annihilape). */
  copies?: string[];
  /** A Shiny one of its `copies` fills two slots: it does what two do (Feraligatr). */
  shinyTwice?: boolean;
  /** Core cards of which a second copy on the field adds nothing: it is judged by its stats (Lucario). */
  single?: string[];
  /** With its engine on the field, the AI rerolls for fuel before it buys ordinary items. */
  digs?: boolean;
  /** Helpers that help only while another card is on the field (Ninjask triggers Zygarde's Aftermath). */
  only?: Record<string, string>;
  /** Once it is started, the AI levels to this badge before it buys upgrades, while a core slot is open: that is where the missing pieces are. */
  rush?: number;
  /** Once it runs, the AI levels to this badge for a core card it still lacks (Blacephalon's build caps with Volcarona). */
  late?: { card: string; badge: number };
  /** Core cards to get by a triple of the stage before: that stage is collected from its first copy on, instead of levelling for the card. */
  triple?: string[];
  /** Once it runs, a stage before one of its core cards is no core card: it is judged like any other Pokémon (Nincada, for Ninjask). */
  exact?: boolean;
  /** Taken only when this holds (Bucks: at least 2 cheap Stalwart Pokémon; `bucksOpen` in ai.ts has the rest). */
  gate?: (owned: Unit[]) => boolean;
  /** Strong early, not late: any other finished build takes over from it. */
  tempo?: boolean;
  /** Builds that lead over it once they are finished, however much of its core is in place: their growth lasts, and its cards help them. */
  yields?: string[];
}

/** Cheap items that set off Charizard, Ho-Oh and Lilligant, and items that pay for themselves. */
const CHEAP_ITEMS = ['Potion', 'X Attack', 'Poffin', 'Poké Doll', 'Poké Toy', 'Pearl', 'Relic Coin', 'Pay Day', 'Explorer Kit', 'Coin Case'];
const HAND_ITEMS = ['Shellder', 'Snorlax', 'Dire Hit', 'Pyroar', 'Darkrai', 'Tauros', 'Mystery Gift', 'Meowth', 'Delibird'];
const WATER_ECONOMY = ['Terapagos', 'Shellder', 'Snorlax', 'Tauros', 'Riolu', 'Petilil', 'Premier Ball', 'Psyduck', 'Delibird', 'Meowth',
  'Pearl', 'Relic Coin', 'Pay Day', 'Explorer Kit', 'Coin Case'];
/** "Activate: discard a card to…" */
const DISCARDERS = ['Alakazam', 'Gothorita', 'Elgyem', 'Gothita', 'Kirlia'];
export const DEERLING = ['Deerling (Summer Form)', 'Deerling (Winter Form)'];
/** Every Pokémon whose sale buffs the field, more each time. */
export const BALLERS = [...DEERLING, 'Sawsbuck'];
/** Cheap Pokémon with Stalwart, or that get or give it: what the Deerling sales grow (user, 2026-12-22). */
export const SHIELDS = ['Minior', 'Bagon', 'Dratini', 'Type: Null', 'Shelgon', 'Dragonair'];

/** Pokémon whose Aftermath summons two or more, the best first: what Spectrier overflows with. */
export const SUMMONERS = ['Houndoom', 'Houndour', 'Beedrill', 'Vespiquen', 'Mienshao'];
/** Bugs whose Aftermath summons Bugs, the best first: what Golisopod grows on. */
export const SWARMERS = ['Beedrill', 'Vespiquen', 'Kakuna', 'Centiskorch'];
/** The cards with Magnet Pull. */
export const MAGNETS = ['Magnemite', 'Beldum', 'Magneton', 'Klefki', 'Ferroseed', 'Dhelmise', 'Magnezone'];
/** They summon a Durant every fight. */
export const BREEDERS = ['Magneton', 'Klinklang'];
/** They trigger Vikavolt's Aftermath again. */
const REPEATERS = ['Ninjask', 'Accelgor', 'Ditto'];
/** Pokémon that hand you Mart items when played or sold. */
/** They grow the Grass Pokémon in the Mart for the rest of the game: with every Grass Pokémon played, or every item used. */
export const GROWERS = ['Indeedee', 'Lilligant'];
/** They take a Mart Pokémon's stats, turn after turn. */
export const TAKERS = ['Tapu Bulu', 'Tropius'];
const ITEM_GIVERS = ['Shellder', 'Snorlax', 'Tauros', 'Yamper', 'Morpeko', 'Pikachu', 'Dracovish', 'Bombirdier'];
/** Water Pokémon whose TM comes when they are played, and counts as an item used. */
const WATER_TMS = ['Froakie', 'Totodile', 'Quaxly', 'Frogadier', 'Croconaw', 'Psyduck', 'Alomomola', 'Delibird', 'Golduck'];
/** Pokémon that raise what every Mart item gives, for the rest of the game. */
const ITEM_BOOSTS = ["Farfetch'd", 'Rookidee', 'Tadbulb'];
const ITEM_FUEL = [...ITEM_GIVERS, ...ITEM_BOOSTS];
/** Pokémon that give cards to use on Slither Wing when played: Mart items, TMs and Gems all count, and how many each gives. */
export const WING_CARDS: Record<string, number> = { Mankey: 4, Hawlucha: 3, Snorlax: 2, Riolu: 2, Froakie: 1, Totodile: 1, Quaxly: 1, Frogadier: 1, Croconaw: 1, Alomomola: 1, Morpeko: 1, Pikachu: 1, Tauros: 1, Delibird: 1, Yamper: 0.5 };
/** The Mart items a Pokémon gives when played, for Rabsca. */
export const ITEM_CARDS: Record<string, number> = { Snorlax: 2, Shellder: 1, Tauros: 1, Yamper: 1, Morpeko: 1, Pikachu: 1, Dracovish: 1, Bombirdier: 1 };
const WING_FUEL = Object.keys(WING_CARDS);
/** Pokémon that hand you Gems, or raise what each gives, when played. */
/** They make Okidogi's Gems count for more: twice the stats, every combat Gem again, or its Aftermath again. */
const GEM_BOOSTS = ['Toxicroak', 'Kyogre', 'Ditto'];
/** They make Annihilape's Gems count for more; a second Annihilape uses as many again. */
const CHARGE_BOOSTS = ['Toxicroak', 'Kyogre', 'Annihilape'];
/** With Lucario: every Gem twice, a Gem for each Fighting Pokémon played, or +2/+2 for each Gem. */
const GEM_GIVERS = ['Oranguru', 'Miltank', 'Feraligatr'];
const GEM_FUEL = ['Riolu', 'Timburr', 'Mankey', 'Hawlucha', 'Virizion', 'Buzzwole'];
/** Flying's generators: each keeps giving items or ₽'s worth of them. Any two carry a Flying build, or pay for another type's. */
const GENERATORS = ['Corviknight', 'Braviary', 'Drifblim', 'Bombirdier'];
const PAYOFFS = ['Noibat', 'Noivern', 'Pelipper', 'Tornadus'];
/** What makes cycling pay in Flying: ₽ spent (Pelipper, Braviary) and gained (Tornadus, Drifblim). Without one the build isn't playable (user, 2026-12-22). */
export const FLYING_ENGINE = ['Tornadus', 'Pelipper', 'Braviary', 'Drifblim'];
/** Every card that fills a Flying core slot. */
export const FLYING_CORE = [...GENERATORS, ...PAYOFFS];
/** The "econ engine" (user): Flying cards worth having in any build, two together most. */
export const ECON_ENGINE = ['Corviknight', 'Braviary', 'Drifblim'];
/** Hand buffing's core (reviewed by the user, 2026-12-22): what summons from the hand, what takes its stats, and what grows it. */
export const HAND_SUMMONERS = ['Luxio', 'Pincurchin'], HAND_STATS = ['Xurkitree', 'Luxray'], HAND_BUFFS = ['Raikou', 'Flaaffy', 'Tapu Koko'];

/** They make the Shinies a Site gives count for more. */
const SITE_PAYOFFS = ['Solrock', 'Steelix', 'Groudon'];

export const BUILDS: Build[] = [
  // ── Fire ──
  // Each Pokémon Blacephalon's blast hits grows Darmanitan for good and, with Volcarona, the whole field; Ditto and Ninjask repeat it (user, 2026-12-22).
  { id: 'blast', type: 'Fire', style: 'items', engine: ['Blacephalon'], fuel: { cards: ['Numel'] },
    core: [['Blacephalon'], ['Darmanitan', 'Volcarona'], ['Darmanitan', 'Volcarona'], ['Ditto', 'Ninjask'], ['Ditto', 'Ninjask']], distinct: true, commit: 2, many: ['Blacephalon'], late: { card: 'Volcarona', badge: 6 },
    start: owned => owned.some(u => u.card === 'Blacephalon') && owned.some(u => u.card === 'Darmanitan' || u.card === 'Volcarona'),
    helpers: ['Houndour', 'Houndoom', 'Charmander', 'Vulpix', 'Pyroar', 'Type: Null', 'Dusk Ball', 'Torkoal',
      'Scope Lens', 'Cyclizar', 'Cloyster'] },
  // Charizard turns every item into a buff for each Fire Pokémon and a hit of Recoil; Vulpix undoes it, Ninetales grows the Mart with it for Larvesta to Incinerate (user, 2026-12-22).
  { id: 'selfburn', type: 'Fire', style: 'items', engine: ['Charizard'], fuel: { cards: [...ITEM_FUEL, 'Litleo', 'Numel'], beside: { cards: ['Larvesta', 'Charmander'], types: ['Fire'] } },
    core: [['Charizard'], ['Vulpix', 'Ninetales'], ['Ninetales'], ['Larvesta']], commit: 2, many: ['Charizard'], late: { card: 'Larvesta', badge: 5 },
    start: owned => owned.some(u => u.card === 'Charizard'),
    helpers: ['Vulpix', 'Heatmor', 'Scovillain', 'Ho-Oh', 'Charmeleon', 'Camerupt', 'Charmander', 'Torkoal', 'Volcanion', 'Reshiram', 'Golduck', "Farfetch'd", 'Rotom', 'Castform', 'Terapagos', 'Lava Cookie', ...CHEAP_ITEMS, ...HAND_ITEMS] },
  // Every card used on Oricorio grows the Mart for the rest of the game; Ho-Oh and Larvesta feed it to the field. Oranguru doubles both, but the build works without it (user, 2026-12-22).
  { id: 'martbuff', type: 'Fire', style: 'items', engine: ['Oricorio (Baile Style)'], fuel: { cards: [...ITEM_FUEL, 'Litleo', 'Numel'], beside: { cards: ['Larvesta', 'Charmander'], types: ['Fire'] } },
    core: [['Oricorio (Baile Style)'], ['Larvesta', 'Ho-Oh'], ['Larvesta', 'Ho-Oh']], distinct: true, commit: 2, many: ['Ho-Oh'], best: ['Oranguru'],
    needs: { type: 'Fire', n: 2 }, late: { card: 'Ho-Oh', badge: 6 }, start: owned => owned.some(u => u.card === 'Oricorio (Baile Style)'),
    helpers: ['Pyroar', 'Oranguru', 'Honey', 'Reshiram', 'Golduck', 'Jungle Healing', 'Pokéblock', 'Nature Power', 'Zarude', 'Litleo', 'Numel', 'Heatmor', 'Scovillain',
      'Lava Cookie', 'Castform', 'Ditto', 'Terapagos', 'Poké Radar', ...CHEAP_ITEMS, ...HAND_ITEMS] },
  // ── Water ──
  // Kyogre repeats Muddy Water and Echoed Voice in combat. Every Echoed Voice used improves the later ones for the game, so each Frogadier played feeds Greninja (user, 2026-12-22).
  { id: 'tide', type: 'Water', style: 'cycle', engine: ['Kyogre', 'Greninja'], fuel: { cards: ['Frogadier'] },
    core: [['Kyogre'], ['Tapu Fini', 'Greninja'], ['Tapu Fini', 'Greninja']], distinct: true, commit: 2, many: ['Greninja'], best: ['Greninja'],
    rush: 6, late: { card: 'Greninja', badge: 6 }, start: owned => owned.some(u => u.card === 'Kyogre'),
    helpers: ['Ditto', 'Ninjask', 'Wailmer', 'Frogadier', 'Croconaw', 'Alomomola', 'Cloyster', 'Froakie', 'Terapagos', 'Quaxwell'] },
  { id: 'suicune', type: 'Water', style: 'cycle', engine: ['Suicune'], fuel: { types: ['Water'], cards: [...ITEM_GIVERS, 'Riolu', 'Petilil'] },
    // Quaquaval's TM gives a Water Pokémon to play every turn, a better one the longer it stays; a second Suicune doubles the gain (user, 2026-12-22).
    core: [['Suicune'], ['Quaquaval']], commit: 1, many: ['Suicune'], best: ['Suicune'], digs: true,
    helpers: ['Froakie', 'Totodile', 'Quaxly', 'Scope Lens', 'Friend Ball', 'Poké Flute', ...WATER_ECONOMY] },
  { id: 'wishiwashi', type: 'Water', style: 'items', engine: ['Wishiwashi'], fuel: { cards: [...ITEM_GIVERS, 'Riolu', 'Hawlucha', 'Mankey', ...WATER_TMS] },
    // It buffs the other Water Pokémon when it faints: Ditto or a second one doubles that, and it needs Water Pokémon to buff (user, 2026-12-22).
    core: [['Wishiwashi'], ['Ditto']], commit: 1, many: ['Wishiwashi'], best: ['Wishiwashi', 'Froakie', 'Alomomola'], needs: { type: 'Water', n: 3 },
    helpers: ['Ninjask', 'Alomomola', 'Froakie', 'Dusk Ball', 'Suicune', ...WATER_ECONOMY] },
  // Every card used from the hand on a Pokémon is +2/+2 for good, for each Feraligatr. Oranguru uses each card twice; Golduck's bonus is on every Mart item used.
  { id: 'cardplay', type: 'Water', style: 'items', engine: ['Feraligatr'], fuel: { cards: [...WING_FUEL, "Farfetch'd"] },
    core: [['Feraligatr'], ['Feraligatr', 'Oranguru', 'Golduck'], ['Oranguru'], ['Golduck']], distinct: true, copies: ['Feraligatr'], shinyTwice: true, lead: true, commit: 2, many: ['Feraligatr'], best: ['Feraligatr', 'Oranguru'], single: ['Oranguru'],
    // With one, it isn't considered at all: bots that waited for the second passed up better builds.
    gate: owned => owned.reduce((n, u) => n + (u.card !== 'Feraligatr' ? 0 : u.shiny ? 2 : 1), 0) >= 2,
    helpers: ['Terapagos', 'Wailord', 'Delibird', 'Croconaw', 'Alomomola', 'Snorlax', 'Dire Hit', 'Assault Vest', 'Enigma Berry', 'Potion', 'X Attack', 'Poké Doll', 'Super Potion'] },
  // ── Grass ──
  { id: 'bucks', type: 'Grass', style: 'cycle', engine: SHIELDS, fuel: { cards: [...BALLERS, 'Petilil'] },
    core: [SHIELDS], many: SHIELDS, digs: true, tempo: true,
    gate: owned => owned.filter(u => SHIELDS.includes(u.card)).length >= 2,
    helpers: ['Ivysaur', 'Weather Ball', 'Dragon Fang', 'Metal Coat', 'Poké Flute', 'Friend Ball', 'Poké Radar', 'Hawlucha', 'Charmeleon', 'Sunflora'] },
  { id: 'surge', type: 'Grass', style: 'cycle', engine: ['Venusaur'], fuel: { types: ['Grass'] },
    core: [['Venusaur']], many: ['Venusaur'], best: ['Venusaur'], triple: ['Venusaur'], needs: { type: 'Grass', n: 4 }, digs: true,
    helpers: ['Tapu Bulu', 'Celebi', 'Comfey', 'Ferrothorn', 'Sunflora', 'Weather Ball', 'Terapagos', 'Ivysaur', 'Bulbasaur', 'Ogerpon', 'Capsakid', 'Maractus'] },
  { id: 'shopbuff', type: 'Grass', style: 'cycle', engine: ['Tapu Bulu', ...GROWERS], fuel: { types: ['Grass'], cards: ITEM_GIVERS },
    core: [GROWERS, TAKERS, GROWERS], distinct: true, commit: 2, triple: ['Lilligant'], digs: true,
    helpers: ['Ferroseed', 'Dhelmise', 'Capsakid', 'Miracle Seed', 'Honey', 'Oricorio (Baile Style)', 'Oranguru', 'Jungle Healing', 'Zarude', 'Pokéblock',
      'Nature Power', 'Big Root', 'Scovillain', 'Poké Flute', 'Petilil', 'Poké Radar', ...CHEAP_ITEMS] },
  // ── Fighting ── (each Toxicroak combo counts on its own)
  { id: 'gems-okidogi', type: 'Fighting', style: 'cycle', engine: ['Okidogi'], fuel: { cards: GEM_FUEL },
    core: [['Okidogi'], GEM_BOOSTS, GEM_BOOSTS], distinct: true, lead: true, commit: 2, needs: { type: 'Fighting', n: 3 }, triple: ['Toxicroak'],
    helpers: ['Ninjask', 'Machamp', 'Machop', 'Machoke', 'Gurdurr', 'Conkeldurr', 'Primeape', 'Marshadow', 'Mienshao', 'Lucario', 'Miltank', 'Annihilape'] },
  { id: 'gems-annihilape', type: 'Fighting', style: 'cycle', engine: ['Annihilape'], fuel: { cards: GEM_FUEL },
    // It uses 3 Gems on every friend, of any type, each time a Pokémon with Charge attacks: without those it does nothing.
    core: [['Annihilape'], CHARGE_BOOSTS, CHARGE_BOOSTS], distinct: true, copies: ['Annihilape'], commit: 1, needs: { charge: true, n: 3 },
    // Only once Annihilape is there, with 2 of them: holding small Charge bodies while looking for it lost games (docs/ai-plan.md).
    gate: owned => owned.some(u => u.card === 'Annihilape') && owned.filter(u => u.card !== 'Annihilape' && hasTrigger(u.card, u.taught ?? [], 'strike')).length >= 2,
    triple: ['Toxicroak', 'Annihilape'],
    helpers: ['Machamp', 'Machop', 'Machoke', 'Gurdurr', 'Conkeldurr', 'Primeape', 'Marshadow', 'Tapu Fini', 'Yveltal', 'Quaxwell', 'Mienshao',
      'Lucario', 'Miltank', 'Okidogi'] },
  { id: 'lucario', type: 'Fighting', style: 'cycle', engine: ['Lucario'], fuel: { cards: [...GEM_FUEL, 'Throh'], beside: { types: ['Fighting'], cards: ['Miltank'] } },
    // Each Gem used on Lucario is used on a friend too. A second Lucario adds nothing: the Gem it gets that way goes no further.
    core: [['Lucario'], GEM_GIVERS, [...GEM_GIVERS, 'Terapagos']], distinct: true, commit: 2, single: ['Lucario', 'Oranguru', 'Terapagos'], digs: true, needs: { type: 'Fighting', n: 2 },
    // The Gems come from Fighting Pokémon: one Lucario among others is no reason to play it.
    gate: owned => owned.some(u => u.card === 'Lucario') && owned.filter(u => u.card !== 'Lucario' && isType(u.card, 'Fighting')).length >= (owned.some(u => GEM_GIVERS.includes(u.card)) ? 1 : 3),
    helpers: ['Iron Hands', 'Riolu', 'Hawlucha', 'Mankey', 'Machoke', 'Gurdurr', 'Virizion', 'Expert Belt', 'Gem Day', 'Timburr', 'Throh'] },
  // ── Dark ──
  { id: 'overflow', type: 'Dark', style: 'reroll',
    // Ninjask attacks first and triggers the summoner beside it while the field is full, so all of it overflows, and Ditto doubles that (user, 2026-12-22).
    core: [['Spectrier'], ['Ninjask'], SUMMONERS, ['Ditto']], lead: true, commit: 3, many: ['Spectrier'], best: ['Ditto'],
    helpers: ['Accelgor', 'Doublade', 'Houndstone', 'Hoopa', 'Aegislash'] },
  { id: 'attack', type: 'Dark', style: 'cycle', engine: ['Absol', 'Honchkrow'], fuel: { cards: ['Murkrow', 'Spiritomb', 'Spinda'] },
    core: [['Absol'], ['Honchkrow']],
    helpers: ['Ninjask', 'Houndour', 'Houndoom', 'Houndstone', 'Hoopa', 'Yveltal', 'Honedge', 'Haunter', 'Gengar', 'Rotom', 'X Attack', 'Dire Hit', 'Thick Club', 'Ditto'] },
  { id: 'eternal', type: 'Dark', style: 'reroll',
    // Every Rattata has all the growth, so the one Hoopa summons is as big as the rest; Aegislash seldom gets to summon its own (docs/ai-plan.md).
    core: [['Alolan Rattata'], ['Hoopa']], many: ['Alolan Rattata', 'Hoopa'], best: ['Hoopa'],
    // One Rattata is in many a field: two (or a Shiny one) make it the build.
    gate: owned => owned.filter(u => u.card === 'Alolan Rattata').reduce((n, u) => n + (u.shiny ? 2 : 1), 0) + owned.filter(u => u.card === 'Hoopa').length >= 2,
    helpers: ['Ninjask', 'Ditto', 'Haunter', 'Aegislash', 'Doublade', 'Spectrier'] },
  // ── Flying ── (user, docs/ai-plan.md: any 2 generators and any 2 payoffs; commit at 2 generators and 1 payoff)
  { id: 'feathers', type: 'Flying', style: 'cycle', engine: FLYING_ENGINE, fuel: { any: true, seeks: true },
    core: [GENERATORS, GENERATORS, PAYOFFS, PAYOFFS], distinct: true, commit: 3, rush: 5,
    start: owned => owned.some(u => FLYING_ENGINE.includes(u.card)),
    helpers: ['Terapagos', 'Altaria', 'Flamigo', 'Squawkabilly', 'Rufflet', 'Cramorant', 'Corvisquire', 'Rookidee', 'Swablu', 'Clever Feather', 'Health Feather', 'Muscle Feather',
      'Swift Feather', 'Pretty Feather', 'Scope Lens', 'Mystery Gift', 'Dusk Ball', 'Premier Ball', ...CHEAP_ITEMS] },
  // ── Electric ── (docs/ai-plan.md, Electric; the user's three)
  // Hand buffing and summoning: Luxio or Pincurchin summon from the hand, Xurkitree or Luxray read it, Raikou, Flaaffy or Tapu Koko grow it. Shinx is both.
  { id: 'handbuff', type: 'Electric', style: 'cycle', engine: ['Luxio', 'Pincurchin', 'Xurkitree', 'Luxray'], fuel: { cards: ['Raikou', 'Boltund', 'Pichu', 'Tadbulb', 'Pikachu', 'Yamper', 'Morpeko', 'Mareep'], held: { card: 'Tapu Koko', types: ['Electric'] } },
    core: [HAND_SUMMONERS, HAND_STATS, HAND_BUFFS], many: HAND_SUMMONERS, triple: ['Luxray'],
    start: owned => {
      const n = (cards: string[]) => owned.filter(u => cards.includes(u.card)).length;
      return n(HAND_STATS) > 0 || n(['Luxio']) >= 2 || (n(HAND_SUMMONERS) > 0 && n(HAND_BUFFS) > 0);
    },
    helpers: ['Ninjask', 'Shinx', 'Tapu Koko', 'Raikou', 'Flaaffy', 'Electivire', 'Pichu', 'Boltund', 'Cell Battery', 'Electric Memory', 'Audino', 'Terapagos', ...CHEAP_ITEMS] },
  // Raichu's Debut again every turn: Electivire repeats it at Rest, Audino from Badge 4 on; a second Raichu, Terapagos and Castform double it, and keywords make it bigger.
  { id: 'debuts', type: 'Electric', style: 'cycle', engine: ['Electivire', 'Raichu'], fuel: { cards: ['Raichu', 'Boltund', 'Raikou', 'Mareep', 'Elekid', 'Pikachu', 'Yamper', 'Morpeko', 'Pichu', 'Tadbulb'] },
    core: [['Raichu'], ['Electivire', 'Audino']], lead: true, many: ['Raichu'], best: ['Raichu', 'Electivire', 'Terapagos', 'Castform'], single: ['Electivire'], only: { Castform: 'Electivire' },
    // Mareep, Yamper, Pikachu and the rest are cycled: once played they add nothing. Any Pokémon with a keyword the field lacks helps (`keywordValue` in ai.ts).
    helpers: ['Electivire', 'Audino', 'Terapagos', 'Castform', 'Electabuzz', 'Cell Battery', ...CHEAP_ITEMS] },
  // APM cycling: Ampharos grows every Electric Pokémon on each card of Badge 3 or lower, items included, so the field is Electric; Bellibolt pays one more such item for every 3 Pokémon played.
  { id: 'apm', type: 'Electric', style: 'cycle', engine: ['Bellibolt', 'Ampharos'], fuel: { any: true },
    core: [['Bellibolt'], ['Ampharos']], many: ['Ampharos'], best: ['Ampharos'], triple: ['Ampharos'], needs: { type: 'Electric', n: 4 },
    helpers: ['Tadbulb', 'Pichu', 'Boltund', 'Mareep', 'Flaaffy', 'Elekid', 'Yamper', 'Morpeko', 'Pikachu', 'Tapu Koko', 'Pincurchin', 'Electabuzz', 'Terapagos', 'Electric Memory', 'Cell Battery', ...CHEAP_ITEMS] },
  // ── Dragon ── (docs/ai-plan.md, Dragon)
  // Debuts: Salamence grows every Dragon on each friendly Debut, Terapagos doubles them; Tatsugiri, Zygarde and Deino are the Debuts.
  { id: 'salamence', type: 'Dragon', style: 'cycle', engine: ['Salamence'], fuel: { debuts: true },
    core: [['Salamence'], ['Terapagos']], commit: 1, single: ['Terapagos'], needs: { type: 'Dragon', n: 3 }, digs: true,
    start: owned => owned.some(u => u.card === 'Salamence') || (owned.some(u => u.card === 'Shelgon') && owned.filter(u => isType(u.card, 'Dragon')).length >= 3),
    helpers: ['Tatsugiri', 'Zygarde', 'Deino', 'Zweilous', 'Hydreigon', 'Dracovish', 'Drampa', 'Dragon Fang', 'Ninjask'], only: { Ninjask: 'Zygarde' } },
  // Prankster: Dragonite grows with every item used; Tyrunt keeps what it gains in combat, Dragonair what the Dragons beside it do.
  { id: 'dragonite', type: 'Dragon', style: 'items', engine: ['Dragonite'], fuel: { cards: ITEM_FUEL },
    core: [['Dragonite'], ['Dragonair', 'Tyrunt']], commit: 1, many: ['Dragonite'], needs: { type: 'Dragon', n: 3 },
    start: owned => owned.some(u => u.card === 'Dragonite'),
    helpers: ['Dragonair', 'Tyrunt', 'Tyrantrum', 'Shelgon', 'Deino', 'Dracozolt', 'Hydreigon', 'Dragon Fang', 'Drampa', ...CHEAP_ITEMS], only: { Tyrantrum: 'Garchomp' } },
  // Item power: Dracozolt uses two Exp. Shares every fight, each with all the extra stats the player's Mart items give. Dragonair or Tyrunt keep the gains.
  { id: 'dracozolt', type: 'Dragon', style: 'cycle', engine: ['Dracozolt'], fuel: { cards: ITEM_BOOSTS },
    core: [['Dracozolt'], ['Dragonair', 'Tyrunt'], ['Reshiram', 'Gabite']], commit: 2, lead: true, many: ['Dracozolt'], best: ['Dracozolt', 'Kyogre'], needs: { type: 'Dragon', n: 3 },
    // It is up early; Dragonite and Garchomp outgrow it, and its cards help them.
    yields: ['dragonite', 'garchomp'],
    start: owned => owned.some(u => u.card === 'Dracozolt'),
    helpers: ['Dragonair', 'Tyrunt', 'Reshiram', 'Gabite', 'Kyogre', 'Castform', 'Hydreigon', 'Golduck', 'Dunsparce', 'Druddigon', 'Zygarde', 'Tatsugiri', 'Deino', 'Shelgon', 'Exp. Share', 'Dragon Fang'], only: { Castform: 'Reshiram' } },
  // Charge: Garchomp uses Dragon Fang on each Charge, Tyrantrum triggers it again, Dragonair or Tyrunt keep the gains.
  { id: 'garchomp', type: 'Dragon', style: 'reroll',
    core: [['Garchomp'], ['Tyrantrum', 'Dragonair']], commit: 1, many: ['Garchomp'], needs: { type: 'Dragon', n: 3 },
    start: owned => owned.some(u => u.card === 'Garchomp') || owned.filter(u => u.card === 'Gabite').length >= 2,
    helpers: ["Farfetch'd", 'Gabite', 'Gible', 'Zweilous', 'Tyrunt', 'Tyrantrum', 'Dragonair', 'Druddigon', 'Bagon', 'Dragon Fang', 'Drampa'] },
  // ── Steel ── (docs/ai-plan.md, Steel)
  // Every item used on Metagross is a Metal Coat for each Pokémon with Stalwart, of any type, and each Stalwart lost in a fight makes the later ones bigger with Zacian.
  // Steel Pokémon count too: Beldum gives them Stalwart. An earlier start, and a rush to Badge 6 for Zacian, measured no better (docs/ai-plan.md).
  { id: 'metalcoat', type: 'Steel', style: 'items', engine: ['Metagross'], fuel: { cards: [...WING_FUEL, ...ITEM_BOOSTS, 'Magnezone'] },
    core: [['Metagross'], ['Zacian']], commit: 1, many: ['Zacian'], best: ['Oranguru', 'Zacian'], single: ['Metagross'], triple: ['Metagross'], needs: { type: 'Steel', shield: true, n: 2 },
    start: owned => owned.some(u => u.card === 'Metagross') || owned.filter(u => u.card === 'Metang').length >= 2,
    helpers: ['Oranguru', 'Beldum', 'Varoom', 'Metang', 'Zamazenta', 'Klang', 'Magnezone', 'Type: Null', 'Shelgon', 'Metal Coat', 'Dragon Fang', 'Dire Hit', ...CHEAP_ITEMS] },
  // Every Magnet Pull is +5/+5 for the field with Tinkaton, and pays again each turn with Registeel. Metang and Revavroom bring more of them.
  // Two Tinkatuff, or one with two cards to merge, are on the way to a Tinkaton.
  { id: 'magnets', type: 'Steel', style: 'cycle', engine: ['Tinkaton', 'Registeel'], fuel: { cards: [...MAGNETS, 'Orthworm'] },
    core: [['Tinkaton', 'Registeel'], ['Tinkaton', 'Registeel'], ['Metang', 'Revavroom']], distinct: true, commit: 1, many: ['Metang'], best: ['Tinkaton', 'Registeel', 'Metang'], triple: ['Tinkaton'], needs: { type: 'Steel', n: 2 }, digs: true,
    start: owned => owned.some(u => u.card === 'Tinkaton' || u.card === 'Registeel') || owned.filter(u => u.card === 'Tinkatuff').length >= 2 || (owned.some(u => u.card === 'Tinkatuff') && owned.filter(u => u.magnets?.length || MAGNETS.includes(u.card)).length >= 2),
    helpers: ['Tinkatink', 'Tinkatuff', 'Orthworm', 'Metang', 'Revavroom', 'Castform', ...MAGNETS], only: { Castform: 'Registeel' } },
  // Every Durant summoned makes all of them bigger. Magneton (merged or not) and Klinklang summon one each fight, and Porygon brings two back. Strong in the middle of the game; the other two outgrow it.
  { id: 'durant', type: 'Steel', style: 'reroll',
    core: [['Durant'], BREEDERS, BREEDERS, ['Porygon']], distinct: true, copies: BREEDERS, lead: true, commit: 2, tempo: true, yields: ['metalcoat', 'magnets'], many: ['Durant', 'Magneton'], best: ['Porygon'],
    gate: owned => owned.filter(u => u.card === 'Durant').reduce((n, u) => n + (u.shiny ? 2 : 1), 0) + owned.filter(u => u.card === 'Magneton' || u.card === 'Klinklang').length >= 2,
    helpers: ['Ditto', 'Dhelmise', 'Ninjask'] },
  // ── Bug ── (docs/ai-plan.md, Bug)
  // Aftermaths: Vikavolt's lasting buff, once each fight on its own, again with each of REPEATERS, and again after Sturdy (Shelmet). Every summoned Bug has it too.
  { id: 'aftermath', type: 'Bug', style: 'cycle', engine: ['Vikavolt'], fuel: { cards: ['Shelmet', 'Volbeat'] },
    core: [['Vikavolt'], REPEATERS, REPEATERS], distinct: true, lead: true, commit: 1, exact: true, best: ['Vikavolt', ...REPEATERS], single: ['Ditto'], triple: ['Vikavolt'], needs: { type: 'Bug', n: 3 },
    start: owned => owned.some(u => u.card === 'Vikavolt') || owned.filter(u => u.card === 'Charjabug').length >= 2,
    helpers: ['Beedrill', 'Vespiquen', 'Centiskorch', 'Rabsca', 'Kakuna', 'Golisopod', 'Heracross', 'Slither Wing', 'Wimpod'] },
  // Items on one Pokémon: Slither Wing turns each into a lasting Bug buff. The Bugs summoned in combat have it too, so those that bring several bodies gain the most from it.
  { id: 'slitherwing', type: 'Bug', style: 'items', engine: ['Slither Wing'], fuel: { cards: WING_FUEL },
    core: [['Slither Wing'], ['Beedrill', 'Vespiquen', 'Rabsca', 'Centiskorch']], lead: true, commit: 1, needs: { type: 'Bug', n: 3 }, single: ['Slither Wing'], best: ['Oranguru', 'Beedrill'],
    // One Slither Wing on another type's field is no reason to play it.
    gate: owned => owned.some(u => u.card === 'Slither Wing') && owned.filter(u => u.card !== 'Slither Wing' && isType(u.card, 'Bug')).length >= 2,
    helpers: ['Beedrill', 'Vespiquen', 'Rabsca', 'Centiskorch', 'Kakuna', 'Vikavolt', 'Oranguru', 'Ninjask', 'Wimpod', 'Pheromosa', 'Sizzlipede', 'Volbeat', 'Pinsir', 'Silver Powder', 'Poké Radar', 'Dire Hit', ...CHEAP_ITEMS] },
  // Tokens: Golisopod's gift to every summoned Bug improves for good with each one, so it comes first, and early; then any summoner (user, 2026-12-22).
  // One summoner alone is no better than seven plain bodies: a second one, Ditto or Ninjask stays worth finding, and Beedrill's four Bugs most (docs/ai-plan.md).
  { id: 'swarm', type: 'Bug', style: 'reroll',
    core: [['Golisopod'], SWARMERS, [...SWARMERS, 'Ditto', 'Ninjask']], distinct: true, copies: SWARMERS, lead: true, early: true, yields: ['aftermath', 'slitherwing'],
    many: ['Beedrill'], best: ['Beedrill'], triple: ['Golisopod', 'Beedrill'],
    start: owned => owned.some(u => u.card === 'Golisopod') || owned.filter(u => u.card === 'Wimpod').length >= 2,
    helpers: ['Beedrill', 'Vespiquen', 'Kakuna', 'Centiskorch', 'Ninjask', 'Ditto'] },
  // Mart items: Rabsca's Rellor has +2/+2 for each one used this game, and Ditto, Ninjask and Accelgor bring more of them. Sizzlipede's Potions come back as items next turn, Oranguru counts each item twice.
  { id: 'rabsca', type: 'Bug', style: 'items', engine: ['Rabsca'], fuel: { cards: ITEM_GIVERS },
    core: [['Rabsca'], REPEATERS, ['Sizzlipede']], commit: 2, lead: true, yields: ['aftermath', 'slitherwing'],
    many: ['Rabsca'], best: ['Rabsca', 'Ditto', 'Oranguru'], single: ['Ditto'],
    helpers: ['Ditto', 'Ninjask', 'Accelgor', 'Sizzlipede', 'Oranguru', 'Heracross', 'Golisopod', 'Beedrill', 'Vespiquen', 'Pheromosa', 'Pinsir', 'Dire Hit', 'Poké Radar', ...CHEAP_ITEMS] },
  // ── Psychic ── (docs/ai-plan.md, Psychic)
  // Every Solosis discarded grows the field and the Emissary, and makes the next one bigger. Alakazam discards three cards at once, and pays for the next Duosion.
  { id: 'solosis', type: 'Psychic', style: 'cycle', engine: ['Alakazam', 'Gothita'], fuel: { cards: ['Duosion'] },
    core: [['Beheeyem', 'Duosion'], ['Gothita', 'Alakazam'], ['Alakazam'], ['Duosion'], ['Gardevoir']], commit: 2, triple: ['Alakazam'], digs: true,
    start: owned => owned.some(u => ['Alakazam', 'Beheeyem', 'Duosion'].includes(u.card)),
    helpers: ['Beheeyem', 'Gothita', 'Ditto', 'Terapagos', 'Kadabra', 'Kirlia', 'Gothorita', 'Reuniclus', 'Twisted Spoon', 'Odd Keystone', 'Premier Ball'] },
  // Every discard goes into one Emissary, through Kadabra and Cosmog, and Gardevoir makes it grow the field too. It starts on Kadabra and any Pokémon that discards, and is as good with each Emissary.
  { id: 'emissary', type: 'Psychic', style: 'cycle', engine: ['Kadabra', 'Cosmog', 'Mewtwo', 'Gardevoir'], fuel: { cards: ['Farigiraf', 'Girafarig', 'Abra', 'Duosion'] },
    core: [['Cosmog', 'Kadabra', 'Mewtwo'], DISCARDERS, ['Gardevoir'], ['Cosmog'], ['Alakazam']], distinct: true, commit: 2,
    many: ['Gardevoir'], best: ['Gardevoir'], triple: ['Alakazam', 'Gardevoir'],
    start: owned => owned.some(u => u.card === 'Kadabra' || u.card === 'Cosmog') && owned.some(u => DISCARDERS.includes(u.card)),
    helpers: ['Kadabra', 'Gothita', 'Kirlia', 'Elgyem', 'Gardevoir', 'Sigilyph', 'Veluza', 'Gothorita', 'Sparkling Stone', 'Twisted Spoon', 'Odd Keystone'] },
  // Every Malamar that falls leaves two Unown with its Atk, so a second one is worth more than anything else, and Reuniclus gives them all the Atk they need.
  // Each body that faints brings the Emissary closer. The discards behind Reuniclus come from Alakazam, and Gardevoir pays the field for them.
  { id: 'unown', type: 'Psychic', style: 'cycle', engine: ['Reuniclus', 'Alakazam'], fuel: { cards: ['Farigiraf', 'Abra', 'Duosion'] },
    core: [['Malamar'], ['Malamar', 'Reuniclus'], ['Reuniclus', 'Alakazam', 'Gardevoir']], commit: 2, distinct: true, copies: ['Malamar'], shinyTwice: true, many: ['Malamar'], triple: ['Malamar'],
    start: owned => owned.some(u => u.card === 'Malamar' && u.shiny) || owned.filter(u => u.card === 'Malamar').length + Number(owned.some(u => u.card === 'Reuniclus')) >= 2 && owned.some(u => u.card === 'Malamar'),
    helpers: ['Gardevoir', 'Kadabra', 'Gothita', 'Inkay', 'Sigilyph', 'Veluza', 'Cosmoem', 'Ditto', 'Gothorita', 'Beheeyem', 'Twisted Spoon', 'Odd Keystone'] },
  // ── Ground ── (docs/ai-plan.md, Ground)
  // Sites give Shinies of any type; Solrock, Steelix and Groudon make them count, so those stay over small Ground Pokémon. Marowak alone starts nothing: it needs fossils (docs/ai-plan.md).
  { id: 'excavate', type: 'Ground', style: 'cycle', engine: SITE_PAYOFFS, fuel: { cards: ['Drilbur', 'Cubone'] },
    core: [['Excadrill', 'Groudon', 'Dugtrio'], SITE_PAYOFFS], distinct: true, start: owned => owned.some(u => u.card === 'Excadrill' || u.card === 'Groudon') || (owned.some(u => u.card === 'Dugtrio') && owned.some(u => SITE_PAYOFFS.includes(u.card))), triple: ['Excadrill', 'Steelix'], best: ['Groudon', 'Solrock'], exact: true,
    yields: ['clay'], // Golurk and Runerigus outgrow what the Shinies give.
    helpers: ['Excadrill', 'Groudon', 'Solrock', 'Steelix', 'Dugtrio', 'Golurk', 'Claydol'] },
  // Every fossil revived pays: +7/+7 for the field with Relicanth, a turn on the Site with Marowak. The Pokémon it brings fights, triples or is sold.
  // It runs from Relicanth on: its bots stay on Badge 5 and reroll past all but fossils (onFossils in ai.ts). Three of one fossil hardly ever come together, so nothing waits for them. Golurk's build outgrows it.
  { id: 'fossils', type: 'Ground', style: 'cycle', engine: ['Relicanth'], fuel: { cards: [...FOSSILS, 'Onix'] },
    core: [['Relicanth'], ['Kabutops', 'Rampardos', 'Bastiodon', 'Aerodactyl'], ['Lunatone', 'Marowak']], commit: 1, lead: true, digs: true,
    many: ['Relicanth'], best: ['Relicanth'], triple: ['Kabutops', 'Rampardos', 'Bastiodon'], yields: ['clay'],
    helpers: ['Lunatone', 'Onix', 'Marowak', 'Aerodactyl', 'Kabutops', 'Rampardos', 'Bastiodon', 'Diglett'] },
  // Mart items: Golurk buffs five Pokémon with each, and Runerigus answers every item used on it with a Light Clay.
  { id: 'clay', type: 'Ground', style: 'items', engine: ['Golurk', 'Runerigus'], fuel: { cards: ITEM_GIVERS },
    core: [['Golurk', 'Runerigus'], ['Claydol', 'Golurk', 'Runerigus'], ['Runerigus']], distinct: true, commit: 2, triple: ['Golurk'], many: ['Golurk'], best: ['Golurk', 'Runerigus'],
    helpers: ['Golurk', 'Runerigus', 'Claydol', 'Oranguru', 'Dire Hit', ...CHEAP_ITEMS] },
];

/** What every board of a type values, whatever its build (docs/ai-plan.md). */
export const TYPE_HELPERS: Partial<Record<PType, string[]>> = {
  Water: ['Froakie', 'Frogadier', 'Totodile', 'Croconaw', 'Feraligatr', 'Quaxly', 'Quaxwell', 'Quaquaval', 'Wailmer', 'Wailord', 'Shellder', 'Cloyster',
    'Psyduck', 'Alomomola', 'Golduck', 'Delibird', 'Meowth', 'Oranguru'],
  Grass: ['Maractus', 'Tropius'],
  Flying: ['Minior', 'Doduo', 'Dodrio', 'Wingull', 'Drifloon'],
  Electric: ['Pichu', 'Tadbulb', 'Elekid', 'Mareep'],
  Bug: ['Nincada', 'Grubbin', 'Charjabug', 'Volbeat', 'Pinsir'],
  Fighting: ['Timburr', 'Mankey', 'Croagunk', 'Conkeldurr', 'Buzzwole', 'Passimian'],
  Steel: ['Klang', 'Magnemite', 'Durant', 'Beldum', 'Tinkatink', 'Klefki'],
  Dragon: ['Bagon', 'Dratini', 'Druddigon', 'Dragon Fang'],
  Ground: ['Diglett', 'Baltoy', 'Dugtrio', 'Golett', 'Claydol', 'Solrock'],
  Psychic: ['Kadabra', 'Kirlia', 'Gothita', 'Elgyem', 'Beheeyem', 'Gothorita', 'Veluza'],
};

/** The stages before a card, nearest first (Darmanitan: Darumaka). */
export function earlier(name: string): string[] {
  const out: string[] = [];
  for (let c = isCard(name) ? card(name).from : null; c; c = card(c).from) out.push(c);
  return out;
}

/** Whether this Pokémon is that card, or has one merged onto it with Magnet Pull: its text works either way. */
export const holds = (u: Unit, name: string): boolean => u.card === name || !!u.magnets?.some(m => m.card === name);

/** How far a slot is filled: 1 with the card; an earlier stage counts less the further back it is, more with copies. */
function slotFill(slot: string[], owned: Unit[]): number {
  let best = 0;
  for (const name of slot) {
    if (owned.some(u => holds(u, name))) return 1;
    earlier(name).forEach((pre, d) => {
      const n = owned.filter(u => u.card === pre).length;
      if (n) best = Math.max(best, Math.min(0.9, 1 / (d + 2) + 0.15 * (n - 1)));
    });
  }
  return best;
}

/** The core slots nothing fills yet, each with the cards that would fill it. */
export function openSlots(b: Build, owned: Unit[]): string[][] {
  const has = (n: string) => owned.some(u => holds(u, n));
  if (!b.distinct) return b.core.filter(s => !s.some(has));
  const used = new Map<string, number>();
  const count = (n: string) => owned.reduce((k, u) => k + (u.card !== n ? 0 : b.shinyTwice && u.shiny ? 2 : 1) + (u.magnets?.filter(m => m.card === n).length ?? 0), 0);
  const free = (n: string) => has(n) && (!used.get(n) || (!!b.copies?.includes(n) && count(n) > used.get(n)!));
  return b.core.filter(s => { const n = s.find(free); if (n) used.set(n, (used.get(n) ?? 0) + 1); return !n; }).map(s => s.filter(n => !has(n) || b.copies?.includes(n)));
}
/** How many of its core slots are filled. */
export const inPlace = (b: Build, owned: Unit[]): number => b.core.length - openSlots(b, owned).length;
/** The build with only the slots it takes to commit. */
export const toCommit = (b: Build): Build => (b.commit ? { ...b, core: b.core.slice(0, b.commit) } : b);
/** How far each core slot is filled. */
function slotFills(b: Build, owned: Unit[]): number[] {
  const fills = fillEach(b, owned);
  return b.lead && !slotFill(b.core[0], owned) ? fills.map(() => 0) : fills;
}
function fillEach(b: Build, owned: Unit[]): number[] {
  if (!b.distinct) return b.core.map(s => slotFill(s, owned));
  const open = openSlots(b, owned), used = new Set<string>();
  // Each open slot takes the line that is furthest along and not taken by another.
  const part = open.map(s => {
    const best = s.filter(n => !used.has(n) && !owned.some(u => holds(u, n))).map(n => ({ n, v: slotFill([n], owned) })).sort((x, y) => y.v - x.v)[0];
    if (best?.v) used.add(best.n);
    return best?.v ?? 0;
  });
  return [...Array<number>(b.core.length - open.length).fill(1), ...part];
}

/** `chance`: finishing it in time at all; `outlook`: the share of the game left it would be finished for, so an early finish counts for more. */
export interface BuildState { build: Build; progress: number; done: boolean; chance: number; outlook: number }

/** What finding a build's pieces takes: how many copies of a card a player should see by each coming turn. */
export interface Odds { turns: number; /** Turns left to find a `lead` card that has to come early. */ leadTurns: number; seen: (name: string, turn: number) => number }
/** The chance of at least `need` finds when `mean` are expected. */
function atLeast(need: number, mean: number): number {
  if (need <= 0) return 1;
  let term = Math.exp(-mean), less = term;
  for (let i = 1; i < need; i++) less += term *= mean / i;
  return Math.max(0, 1 - less);
}
/** The chance and outlook of a build: each open slot needs one of its cards from the Mart, or a triple of the stage before. */
function forecast(b: Build, owned: Unit[], odds: Odds): { chance: number; outlook: number } {
  const open = openSlots(toCommit(b), owned);
  let sum = 0, last = 0;
  for (let t = 0; t < odds.turns; t++) {
    last = open.reduce((all, slot) => {
      const by = b.lead && (slot === b.core[0] || (b.early && slot.includes(b.core[0][0]))) ? Math.min(t, odds.leadTurns - 1) : t;
      if (by < 0) return 0; // Too late for it.
      return all * (1 - slot.reduce((none, n) => {
        const pre = card(n).from;
        const triple = pre ? atLeast(3 - owned.filter(u => u.card === pre && !u.shiny).length, odds.seen(pre, by)) : 0;
        return none * (1 - atLeast(1, odds.seen(n, by))) * (1 - triple);
      }, 1));
    }, 1);
    sum += last;
  }
  return { chance: last, outlook: sum / odds.turns };
}

/** From this progress on, the AI leans toward a build. A build whose `start` doesn't hold yet stays below it. */
const LEAN = 0.5, NO_LEAN = 0.45;
/** From this progress on, a build is well under way. */
const UNDER_WAY = 0.65;
/** Below this chance of finishing, a build isn't forced. */
export const FORCE_CHANCE = 0.25;
/** Whether an open slot can be filled by a triple the AI has started on: the build wants the card that way, and a copy of the stage before is owned. */
export const tripling = (b: Build, slot: string[], owned: Unit[]): string[] =>
  slot.filter(n => b.triple?.includes(n)).map(n => card(n).from).filter((pre): pre is string => !!pre && owned.some(u => u.card === pre && !u.shiny));

/** The most progress a build has with too few Pokémon for its core to pay off on: half with none of them, up to this with nearly enough. */
const ALMOST = 0.9;
/** The Pokémon a build's core pays off on (`needs`), its first core card left out. */
export const followers = (b: Build, units: Unit[]): Unit[] => units.filter(u => follows(b, u.card, u.taught, stalwart(u)) && !b.core[0].includes(u.card));
/** Whether a Pokémon has Stalwart for good. (Some are looked at by name alone.) */
export const stalwart = (u: Unit): boolean => !u.lost?.includes('shield') && (cardKeywords(u.card).includes('shield') || !!u.kw?.includes('shield'));
/** Whether a card is one the build `needs`: of its type, with Charge, or with Stalwart. */
export const follows = (b: Build, name: string, taught: Unit['taught'] = [], shield = cardKeywords(name).includes('shield')): boolean =>
  !!b.needs && (b.needs.charge ? hasTrigger(name, taught ?? [], 'strike') : isType(name, b.needs.type!) || (!!b.needs.shield && shield));

/** One build's progress with these Pokémon. Without `odds`, its progress stands in for its chance. */
export function buildState(build: Build, owned: Unit[], odds?: Odds): BuildState {
  const fills = slotFills(toCommit(build), owned);
  const share = build.needs ? Math.min(1, followers(build, owned).length / build.needs.n) : 1, enough = share === 1;
  const done = enough && fills.every(f => f === 1);
  let progress = fills.reduce((a, b) => a + b, 0) / fills.length;
  if (!enough) progress = Math.min(LEAN + (ALMOST - LEAN) * share, progress);
  if (build.start && !done) progress = build.start(owned) ? Math.max(LEAN, progress) : Math.min(NO_LEAN, progress);
  return { build, progress, done, ...(odds && !done ? forecast(build, owned, odds) : { chance: progress, outlook: progress }) };
}
/** Every build's progress for this player: finished ones, then the best outlook. `reachable` leaves out the builds that can't be finished. */
export function buildStates(owned: Unit[], reachable: (b: Build) => boolean = () => true, odds?: (b: Build) => Odds): BuildState[] {
  // Of two finished builds, the one with more of its core in place leads: a lone Suicune doesn't take over a field built for another.
  const all = BUILDS.filter(b => (!b.gate || b.gate(owned)) && reachable(b)).map(b => buildState(b, owned, odds?.(b)))
    .sort((a, b) => Number(b.done) - Number(a.done) || (a.done ? Number(!!a.build.tempo) - Number(!!b.build.tempo) || inPlace(b.build, owned) - inPlace(a.build, owned) : 0) || b.outlook - a.outlook || b.progress - a.progress);
  if (all[0]?.done && all[0].build.yields) {
    const i = all.findIndex(s => s.done && all[0].build.yields!.includes(s.build.id));
    if (i > 0) all.unshift(...all.splice(i, 1));
  }
  // One barely started never goes before one well under way that can still be finished (user, 2026-12-22).
  if (all.length && !all[0].done && all[0].progress < LEAN) {
    const i = all.findIndex(s => s.progress >= UNDER_WAY && s.chance >= FORCE_CHANCE);
    if (i > 0) all.unshift(...all.splice(i, 1));
  }
  return all;
}

/**
 * Whether a build can still be finished: every slot it needs to commit is filled, or has a card left to find.
 * `left`: the copies of a card still to be had (0 outside this lobby). A card with none left can still come from a triple.
 */
export function canFinish(b: Build, owned: Unit[], left: (name: string) => number): boolean {
  const get = (n: string): boolean => {
    if (left(n) > 0) return true;
    const pre = card(n).from;
    return !!pre && left(pre) + owned.filter(u => u.card === pre).length >= 3;
  };
  return openSlots(toCommit(b), owned).every(s => s.some(get));
}

/** Whether this build cycles this Pokémon, with these Pokémon in the hand and on the field. */
export function isFuel(b: Build, name: string, hand: Unit[] = [], field: Unit[] = []): boolean {
  const f = b.fuel;
  if (!f || !isCard(name)) return false;
  return !!f.any || !!f.cards?.includes(name) || !!f.types?.some(t => card(name).types.includes(t)) || (!!f.debuts && !!CARD_FX[name]?.debut)
    || (!!f.held && f.held.types.some(t => card(name).types.includes(t)) && name !== f.held.card && hand.some(u => u.card === f.held!.card))
    || (!!f.beside && f.beside.types.some(t => card(name).types.includes(t)) && field.some(u => f.beside!.cards.includes(u.card)));
}
/** Whether cycling pays for this build now: one of its engine cards is on the field. */
export const engineOn = (b: Build, field: Unit[]): boolean => !!b.engine?.some(n => field.some(u => u.card === n));

const coreOf = new Map<string, Set<string>>();
/** Every card that fills a core slot of this build, earlier stages included. */
export function coreCards(b: Build): Set<string> {
  let s = coreOf.get(b.id);
  if (!s) coreOf.set(b.id, s = new Set(b.core.flat().flatMap(n => [n, ...earlier(n)])));
  return s;
}
