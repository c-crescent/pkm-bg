/**
 * The game: lobby, shared pool, shop, recruit actions, evolution, trainers, turns and matchmaking.
 * Pure TypeScript with no DOM; the UI, the AI and the balance scripts all drive it through these methods.
 */
import { CARDS, FOSSILS, FOSSIL_POKEMON, ITEMS, LOBBY_POOL, LOBBY_TYPES, NEUTRAL_TYPES, RULES, SHOP_CARDS, TRAINERS, card, isCard, item, trainer, trinket } from './data';
import { DEITIES, DEITY_NAMES, type DeityName } from './deity';
import { CARD_FX, FEATHERS, ITEM_FX, RANDOM_KEYWORDS, TAUGHT_FX, plainCopy, extraTimes, type Ctx, type ExtraKind, type Filter, type FxUnit, type GameEvent, type SummonOpts, type TriggerKind } from './effects';
import { Combat, type CombatSide, type Owner } from './combat';
import { Rng } from './rng';
import { TRINKET_FX, canOffer, trinketHas, trinketTimes, type TrinketCtx, type TrinketEvent } from './trinket-fx';
import { drawTrinkets } from './trinkets';
import { SECRETS, SECRET_NAMES, type Secret } from './secrets';
import { KEYWORD_NAMES, type CombatResult, type HandCard, type ItemSlot, type Keyword, type Magnet, type PType, type Pending, type Player, type Reviving, type ShopSlot, type TrinketSize, type Unit } from './types';
import { addGems, alwaysShiny, baseStats, cardKeywords, gemStats, hasTrigger, isType, itemExtra, magnetsWith, textsOf, unitKeywords } from './units';

export interface PlayArgs {
  /** Board position to place a Pokémon (default: right end). */
  pos?: number;
  /** uid of the friendly Pokémon chosen as the effect's target. */
  target?: number;
  /** id of the Mart slot chosen as the target instead ("a Pokémon" items, TMs and Gems). */
  mart?: number;
  /** Hand index (after the played card leaves the hand) to discard for a "Discard 1" item. */
  discard?: number | null;
}

export interface Result { ok: boolean; error?: string }
const ok: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });
/** Badge 7 (docs/types-bg.md) and the Fossil Pokémon: never in the Mart or the pool, so a copy of one is made fresh. */
const fresh = (name: string) => card(name).badge === 7 || FOSSIL_POKEMON.has(name);

export interface Vitals { hp: number; armor: number }
export interface Pairing {
  a: number; b: number | 'ghost'; result: CombatResult; damageTo: number | null; damage: number;
  /** HP and armor of `a` and `b` as the fight began, for the viewer. The ghost has none. */
  vitals: [Vitals, Vitals | null];
}

export interface GameOptions {
  seed: number;
  /** Number of human players (0 for all-AI simulations, 1 for the browser game). */
  humans?: 0 | 1;
  humanName?: string;
  /** Record combat frames (needed for the combat viewer). */
  record?: boolean | 'human';
  /** Turn limit for simulations (the game ends as a draw for everyone left). */
  maxTurns?: number;
  /** Force trainers (for balance runs), by player index. */
  trainers?: (string | undefined)[];
  /** The lobby's types, next to Normal. Without it, 5 are drawn from the pool. */
  rotation?: PType[];
  /** The lobby's Deity, when Psychic is in it. Without it, one is drawn. */
  deity?: DeityName;
  /** Hard mode: the bots' money grows faster, to a higher cap (`RULES.hardGold`). */
  hard?: boolean;
  /** Everyone buys a Lesser and a Greater trinket (docs/trinkets.md). */
  trinkets?: boolean;
}

/** The types a seed's lobby has, next to Normal. Drawn apart from the game's own dice, and listed in the pool's order. */
export function lobbyTypes(seed: number): PType[] {
  const drawn = new Rng(seed ^ 0x5f3759df).sample(LOBBY_POOL, LOBBY_TYPES);
  return LOBBY_POOL.filter(t => drawn.includes(t));
}

export class Game {
  rng: Rng;
  turn = 0;
  players: Player[] = [];
  pool: Record<string, number> = {};
  /** The types in this lobby, next to Normal. */
  rotation: PType[];
  /** The Deity everyone in this lobby has, each their own. Null without Psychic. */
  readonly deity: DeityName | null;
  phase: 'trainer' | 'recruit' | 'over' = 'trainer';
  ghost: { board: Unit[]; badge: number; side: Omit<CombatSide, 'units' | 'owner' | 'badge' | 'name'>; name: string } | null = null;
  offers: string[][] = [];
  lastPairings: Pairing[] = [];
  eliminatedOrder: number[] = [];
  /** Endless mode, once the champion keeps going: who it is, and the rounds they have survived. */
  endless: { id: number; rounds: number } | null = null;
  private uidSeq = 1;
  private idSeq = 1;
  private args: PlayArgs = {};
  readonly opts: GameOptions;

  constructor(opts: GameOptions) {
    this.opts = opts;
    this.rng = new Rng(opts.seed);
    this.rotation = opts.rotation ? [...opts.rotation] : lobbyTypes(opts.seed); // Its own list: the AI keeps its plans by it.
    // Its own dice too, so a lobby without Psychic plays as it always did.
    this.deity = this.rotation.includes('Psychic') ? opts.deity ?? new Rng(opts.seed ^ 0x2e1d71e5).pick(DEITY_NAMES)! : null;
    for (const c of SHOP_CARDS) if (this.inRotation(c.name)) this.pool[c.name] = RULES.copies[c.badge - 1];
    const humans = opts.humans ?? 1;
    for (let i = 0; i < RULES.players; i++) {
      const human = i < humans;
      this.players.push({
        id: i, name: human ? opts.humanName ?? 'You' : 'Bot', human, trainer: '',
        hp: RULES.startHp, armor: 0, gold: 0, goldNext: 0, banked: [], maxGoldBonus: 0, badge: 1, badgeCost: RULES.badgeCosts[1],
        board: [], hand: [], reviving: [], shop: [], itemShop: [], alive: true, placement: 0,
        shopBuff: [0, 0], martBuff: [0, 0], cardBuff: {}, darkBuff: [0, 0], deity: this.deity && [DEITIES[this.deity].atk, DEITIES[this.deity].hp], typeBuff: {}, typeMart: [], healing: [], later: [], prank: [], skill: '', gemBonus: [0, 0], itemBonus: [0, 0], counters: {}, turn: {}, skillUses: 0,
        lastOpponents: [], lastOpponentBoard: [], lastBoard: [], lastFainted: [], trinkets: [], festival: [], secrets: [], bargain: [], pot: [], starter: null, fights: [], pending: [],
        stats: { gemsUsed: 0, pokemonBought: 0, itemsBought: 0, rerolls: 0, sells: 0, recoilTaken: 0, triples: 0, plays: 0 },
        difficulty: 'normal', log: [],
      });
    }
    // Bots get their offers when they pick, from the trainers still free.
    for (const p of this.players) {
      const forced = opts.trainers?.[p.id];
      this.offers.push(forced ? [forced] : p.human ? this.rng.sample(this.freeTrainers(), RULES.trainerChoices) : []);
    }
  }

  // ───────────────────────── helpers ─────────────────────────
  /** In this lobby's pool: any of the card's types is in the lobby, or it is Normal (always in), and a type-support card's type is in the lobby. */
  inRotation(name: string): boolean {
    const c = card(name);
    if (c.lobby && !this.rotation.includes(c.lobby)) return false;
    return c.types.some(t => t === 'Normal' || this.rotation.includes(t));
  }
  player(pid: number): Player { return this.players[pid]; }
  get human(): Player | undefined { return this.players.find(p => p.human); }
  alive(): Player[] { return this.players.filter(p => p.alive); }
  newUid() { return this.uidSeq++; }
  newId() { return this.idSeq++; }

  newUnit(name: string, opts: { shiny?: boolean; bonus?: [number, number]; copies?: Record<string, number> } = {}): Unit {
    const shiny = !!opts.shiny || alwaysShiny(name), [a, h] = baseStats(name, shiny);
    return {
      uid: this.newUid(), card: name, atk: a + (opts.bonus?.[0] ?? 0), hp: h + (opts.bonus?.[1] ?? 0), shiny,
      kw: [], taught: [], copies: opts.copies ?? {}, prog: {}, done: {}, temp: { atk: 0, hp: 0, kw: [] },
    };
  }

  /** A new Pokémon for this player, taking its copy from the pool. It has the player's lasting buffs (Dark, Alolan Rattata). */
  private freshUnit(p: Player, name: string, bonus: [number, number] = [0, 0]): Unit {
    const [a, h] = this.darkFor(p, name);
    return this.newUnit(name, { copies: this.takeCopy(name), bonus: [bonus[0] + a, bonus[1] + h] });
  }
  /** What this player's Pokémon of this card have wherever they are: lasting Dark buffs and card buffs (doubled on a Shiny). */
  private darkFor(p: Player, name: string, shiny = false): [number, number] {
    const d = isType(name, 'Dark') ? p.darkBuff : [0, 0], c = p.cardBuff[name] ?? [0, 0], k = shiny ? 2 : 1;
    let a = d[0] + c[0] * k, h = d[1] + c[1] * k;
    for (const t of card(name).types) { const b = p.typeBuff[t]; if (b) { a += b[0]; h += b[1]; } }
    return [a, h];
  }

  /** What this Pokémon has of its player's lasting buffs: a Durant that was summoned doesn't count itself. */
  private lastingOf(p: Player, u: Unit): [number, number] {
    const [a, h] = this.darkFor(p, u.card, u.shiny), b = u.prog.summoned ? CARD_FX[u.card]?.summonBuff : undefined, k = u.shiny ? 2 : 1;
    return b ? [a - b[0] * k, h - b[1] * k] : [a, h];
  }

  findUnit(p: Player, uid: number | undefined): Unit | undefined {
    if (uid === undefined) return undefined;
    return p.board.find(u => u.uid === uid);
  }

  /** Every Pokémon in the hand, Boxed ones included. */
  handUnits(p: Player): Unit[] { return p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : [])); }
  /** Pokémon in the hand that can be used: a Boxed one can't be played or discarded and doesn't count for evolving. */
  readyUnits(p: Player): Unit[] { return p.hand.flatMap(h => (h.kind === 'unit' && !h.boxed ? [h.unit] : [])); }
  /** Neither can be played or discarded: a Boxed Pokémon, and an Excavation Site. */
  isBoxed(h: HandCard | undefined): boolean { return h?.kind === 'site' || (h?.kind === 'unit' && !!h.boxed); }
  canDiscard(p: Player, handIdx: number | null | undefined): handIdx is number {
    return handIdx !== null && handIdx !== undefined && !!p.hand[handIdx] && !this.isBoxed(p.hand[handIdx]);
  }

  /** Told of each effect about to trigger in the recruit phase, and how many times, so the UI can show it. */
  onTrigger?: (p: Player, u: Unit, kind: TriggerKind, times: number) => void;
  /** A Pokémon's reaction to something ("Whenever you reroll...") is about to run. */
  onReact?: (p: Player, u: Unit) => void;

  /**
   * Told of each evolution by triple or item, once the new Pokémon and its Present (null if the hand was
   * full) are in place, so the UI can show it.
   */
  onEvolve?: (p: Player, e: { from: Unit[]; item?: string; to: Unit; present: HandCard | null }) => void;

  /** Jungle Healing is about to buff this Mart Pokémon. The reroll just dealt it, so the UI hasn't seen it without the buff. */
  onHealing?: (p: Player, s: ShopSlot) => void;

  /** An effect (Lure Ball, Mela's Starfire) just took this Mart card to the hand, where it is now `to`. */
  onTake?: (p: Player, s: ShopSlot | ItemSlot, to: HandCard, by: 'Lure Ball' | 'Starfire' | 'Rocket Rouse') => void;

  /** A card is being discarded from the hand, and has not done anything yet. */
  onDiscard?: (p: Player, h: HandCard) => void;

  /** Expert Belt is about to move `n` Gems from one Pokémon to another, both on the field or both in the Mart. */
  onGemsMoved?: (p: Player, from: Unit | ShopSlot, to: Unit | ShopSlot, n: number) => void;

  /** The player is about to take Recoil. `undone`: Vulpix or Ninetales keeps it from costing anything. */
  onRecoil?: (p: Player, n: number, undone: boolean) => void;

  /** A Pokémon is about to leave the field, knocked out outside combat. */
  onKnockOut?: (p: Player, u: Unit) => void;
  /** A Pokémon was summoned outside combat by `by`, or came back through Sturdy (`by` is itself). */
  onEnter?: (p: Player, u: Unit, by: Unit) => void;

  /** A Pokémon on the field completed its Training, which stood at `was` before, and is about to get the reward. */
  onTrained?: (p: Player, u: Unit, was: number, goal: number) => void;

  /** `into` is about to Incinerate this Mart Pokémon, which is still in its place. */
  onIncinerate?: (p: Player, s: ShopSlot, into: Unit) => void;

  /** A Pokémon on the field just turned Shiny where it stands (Shiny Charm), and is about to get the stats. */
  onShiny?: (p: Player, u: Unit) => void;

  /** The player's passive trainer skill is about to do something. Dragon Ascent is in the fight's own record instead. */
  onPassive?: (p: Player) => void;
  /** Reports it, unless Ability Capsule gave the player another skill. */
  private passive(p: Player, name: string) { if (p.skill === name) this.onPassive?.(p); }

  /** A fight is running: what an effect in it adds to the hand is told to the Pokémon still fighting (Combat.gaining), not here. */
  private fighting = false;

  /** Adds a card to the hand if there is room. Returns false if it fizzles. A fossil starts to revive instead, however it was got, and needs no room. */
  addToHand(p: Player, h: HandCard): boolean {
    if (h.kind === 'unit' && card(h.unit.card).fossil && p.alive) { this.startRevive(p, h.unit); return true; }
    if (p.hand.length >= RULES.handSize || !p.alive) {
      if (h.kind === 'unit') this.returnCopies(h.unit);
      return false;
    }
    p.hand.push(h);
    this.landed(p, h);
    return true;
  }

  /** A card reached the hand: whatever listens hears of it. */
  private landed(p: Player, h: HandCard) {
    if (h.kind === 'unit') {
      this.emit(p, { type: 'get', unit: h.unit });
      if (h.unit.shiny) this.emit(p, { type: 'shiny', unit: h.unit });
    }
    if (!this.fighting) this.emit(p, { type: 'bench' });
  }

  // ───── Excavate (Battlegrounds' Lockbox) and Revive (fossils): docs/types-bg.md ─────
  /** Told of a fossil that just started to revive, or came a turn closer. */
  onFossil?: (p: Player, r: Reviving) => void;

  /** The Excavation Site that counts. One that a fight brought to 0 waits for your next turn, and isn't one anymore. */
  siteOf(p: Player): Extract<HandCard, { kind: 'site' }> | undefined {
    return p.hand.find((h): h is Extract<HandCard, { kind: 'site' }> => h.kind === 'site' && h.left > 0);
  }

  /** Turns until a new Excavation Site opens. */
  siteTurns(p: Player): number { return RULES.siteTurns - (trinketHas(p.trinkets, 'siteSooner') ?? 0); }

  /** Mold Breaker: the Site you already have opens sooner too. It isn't an Excavate. */
  soonerSites(p: Player, n: number) {
    const s = this.siteOf(p);
    if (s) s.left = Math.max(0, s.left - n);
    this.openSites(p);
  }

  /** A Shiny Pokémon to the bench, with its Present, as an Excavation Site gives (Mold Breaker). On a full bench it waits for room. */
  shinyFor(p: Player, name: string) {
    if (p.hand.length >= RULES.handSize) { p.owedShiny = name; return; }
    delete p.owedShiny;
    this.addToHand(p, { kind: 'unit', unit: this.newUnit(name, { shiny: true, bonus: this.darkFor(p, name, true) }) });
    this.log(p, `Got a Shiny ${name}`);
    p.counters.owedPresents = (p.counters.owedPresents ?? 0) + 1;
    this.owed(p);
  }

  /** Excavate: get an Excavation Site, or bring the one you have `n` turns closer. False if it did nothing (no Site, and a full bench). */
  excavate(p: Player, n = 1): boolean {
    const s = this.siteOf(p);
    if (s) {
      s.left = Math.max(0, s.left - n);
      this.log(p, `Excavate: the Excavation Site opens in ${s.left}`);
    } else if (!this.addToHand(p, { kind: 'site', left: this.siteTurns(p), id: this.newId() })) return false;
    else this.log(p, 'Excavate: got an Excavation Site');
    if (!this.fighting) { this.emit(p, { type: 'excavate' }); this.openSites(p); }
    return true;
  }

  /** The Pokémon a Site can hold: any in the lobby at your badge or lower, but fossils and Minior, which is always Shiny. */
  siteCands(p: Player): string[] {
    return SHOP_CARDS.filter(c => c.badge <= p.badge && !c.fossil && !alwaysShiny(c.name) && this.inRotation(c.name)).map(c => c.name);
  }

  /** Every Site at 0 opens: a random Shiny takes its slot, made fresh. Groudon adds more, while the bench has room. Each Shiny brings a Present, as a triple does. */
  private openSites(p: Player) {
    for (const s of p.hand.filter(h => h.kind === 'site' && h.left <= 0)) {
      const names = this.siteCands(p), n = 1 + p.board.reduce((k, u) => k + (CARD_FX[u.card]?.extraSite ?? 0) * (u.shiny ? 2 : 1), 0);
      const make = (): HandCard => {
        const name = this.rng.pick(names)!;
        this.log(p, `The Excavation Site opened: Shiny ${name}`);
        return { kind: 'unit', unit: this.newUnit(name, { shiny: true, bonus: this.darkFor(p, name, true) }) };
      };
      const first = make(), at = p.hand.indexOf(s);
      if (at < 0) continue;
      p.hand[at] = first;
      this.landed(p, first);
      let got = 1;
      for (let i = 1; i < n; i++) if (p.hand.length < RULES.handSize) { this.addToHand(p, make()); got++; }
      p.counters.owedPresents = (p.counters.owedPresents ?? 0) + got;
      this.owed(p);
      this.checkEvolutions(p);
    }
  }

  /** The Presents of the Shinies that Sites gave. A triple frees two slots for its Present and a Site doesn't, so these wait for room. */
  private owed(p: Player) {
    while (p.alive && p.counters.owedPresents && p.hand.length < RULES.handSize) {
      p.counters.owedPresents--;
      this.givePresent(p, 'Excavation Site');
    }
  }

  /** A fossil was got: it starts to revive, or brings the same one that already is a turn closer. */
  private startRevive(p: Player, u: Unit) {
    const { turns } = card(u.card).fossil!, [a, h] = this.lastingOf(p, u);
    // Its lasting buffs are left out: its Pokémon has its own. So is what would end next turn.
    const had = { atk: Math.max(0, u.atk - u.temp.atk - a), hp: Math.max(0, u.hp - u.temp.hp - h) };
    let r = p.reviving.find(x => x.fossil === u.card && x.left > 0);
    if (r) {
      r.left--;
      r.atk += had.atk;
      r.hp += had.hp;
      r.kw = [...new Set([...r.kw, ...u.kw])];
      r.taught = [...new Set([...r.taught, ...u.taught])];
      for (const [n, k] of Object.entries(u.copies)) r.copies[n] = (r.copies[n] ?? 0) + k;
      r.gems = addGems(r.gems, u.gems);
      r.uids.push(u.uid);
    } else {
      r = { fossil: u.card, left: turns, ...had, kw: [...u.kw], taught: [...u.taught], copies: { ...u.copies }, gems: u.gems, uids: [u.uid] };
      p.reviving.push(r);
    }
    p.counters.fossils = (p.counters.fossils ?? 0) + 1;
    this.log(p, `${u.card}: ${r.left ? `revives in ${r.left}` : 'revived'}`);
    this.onFossil?.(p, r);
    if (this.fighting) return; // The Pokémon still fighting hear of it (Combat.gaining), and nothing comes before your next turn.
    this.emit(p, { type: 'fossil' });
    this.arrivals(p);
  }

  /** Your fossils revive `n` turns sooner. */
  hastenFossils(p: Player, n: number) {
    for (const r of p.reviving) r.left = Math.max(0, r.left - n);
    this.arrivals(p);
  }

  /** The Pokémon of every fossil that is due comes to the bench, while there is room. */
  private arrivals(p: Player) {
    if (this.fighting) return;
    for (let r; p.alive && p.hand.length < RULES.handSize && (r = p.reviving.find(x => x.left <= 0));) {
      p.reviving.splice(p.reviving.indexOf(r), 1);
      const { into } = card(r.fossil).fossil!;
      p.counters.revived = (p.counters.revived ?? 0) + 1;
      const each = CARD_FX.Aerodactyl.perFossil!;
      this.applyCardBuff(p, 'Aerodactyl', each[0], each[1]); // First, so an Aerodactyl counts its own fossil.
      const [a, h] = this.darkFor(p, into);
      const u = this.newUnit(into, { bonus: [r.atk + a, r.hp + h], copies: r.copies });
      Object.assign(u, { uid: r.uids[0], kw: r.kw, taught: r.taught, gems: r.gems });
      this.log(p, `${r.fossil} revived: ${into}`);
      this.addToHand(p, { kind: 'unit', unit: u });
      this.emit(p, { type: 'fossilRevived', unit: u });
      this.checkEvolutions(p);
    }
  }

  /** The start of a turn: fossils and the Excavation Site are a turn closer. */
  private countDown(p: Player) {
    for (const r of p.reviving) r.left = Math.max(0, r.left - 1);
    for (const h of p.hand) if (h.kind === 'site') h.left = Math.max(0, h.left - 1);
    this.arrivals(p);
    this.openSites(p);
  }

  returnCopies(u: Unit) {
    for (const [n, k] of Object.entries(u.copies)) if (n in this.pool) this.pool[n] += k;
    u.copies = {};
  }

  /** A Mart card goes back to the pool. Badge 7 and tokens have no copies there (a Copycat slot can hold one). */
  private unpool(name: string) { if (name in this.pool) this.pool[name]++; }

  takeCopy(name: string): Record<string, number> {
    if ((this.pool[name] ?? 0) > 0) { this.pool[name]--; return { [name]: 1 }; }
    return {};
  }

  log(p: Player, text: string) { p.log.push(`T${this.turn}: ${text}`); if (p.log.length > 200) p.log.shift(); }

  /** Erika's Overgrowth: Grass Pokémon played toward the next badge discount. */
  overgrowth(p: Player): number { return (p.counters.grassPlayed ?? 0) % RULES.overgrowthGrass; }
  /** Gardenia's Solar Power: cards bought toward the next Ogerpon. */
  solarPower(p: Player): number { return (p.counters.solarBought ?? 0) % RULES.solarPowerBuys; }

  /** Gardenia: Pokémon and items bought count; every RULES.solarPowerBuys she gets an Ogerpon. */
  private solarBuy(p: Player) {
    if (p.skill !== 'Gardenia') return;
    p.counters.solarBought = (p.counters.solarBought ?? 0) + 1;
    if (this.solarPower(p)) return;
    if (p.hand.length < RULES.handSize) this.passive(p, 'Gardenia');
    this.addCard(p, 'Ogerpon');
    this.log(p, 'Solar Power: got an Ogerpon');
  }

  /** Canari's Follower Reward: badges' worth bought toward the next Present. */
  followerLeft(p: Player): number { return RULES.followerBadges - (p.counters.follower ?? 0) % RULES.followerBadges; }

  /** Canari: the badges of what she buys add up; every RULES.followerBadges get her a Present. What goes past counts on. */
  private followerBuy(p: Player, badge: number) {
    if (p.skill !== 'Canari') return;
    const had = p.counters.follower ?? 0;
    p.counters.follower = had + badge;
    const n = Math.floor(p.counters.follower / RULES.followerBadges) - Math.floor(had / RULES.followerBadges);
    for (let i = 0; i < n; i++) {
      this.passive(p, 'Canari');
      if (this.givePresent(p, 'Canari')) this.log(p, 'Follower Reward: got a Present');
    }
  }

  /** Whitney's Goldenrod Bargain: Pokémon still to buy for the next copy. */
  bargainLeft(p: Player): number { return RULES.bargainBuys - p.bargain.length; }
  /** Whether she already got her copy this turn. What she buys after it doesn't count. */
  bargainDone(p: Player): boolean { return !!p.turn.bargain; }
  /** Whitney: after every RULES.bargainBuys Pokémon bought, over any number of turns, a plain copy of a random one of them. Once per turn. */
  private bargainBuy(p: Player, name: string) {
    if (p.skill !== 'Whitney' || this.bargainDone(p)) return;
    p.bargain = [...p.bargain, name];
    if (this.bargainLeft(p) > 0) return;
    const copy = plainCopy(this.rng.pick(p.bargain)!);
    p.bargain = [];
    p.turn.bargain = 1;
    this.passive(p, 'Whitney');
    if (p.hand.length >= RULES.handSize) { this.log(p, 'Goldenrod Bargain: no room on your bench'); return; }
    this.log(p, `Goldenrod Bargain: got a copy of ${copy}`);
    this.addCard(p, copy);
  }

  /** Geeta's offer: the Badge 7 Pokémon of the lobby's types, and Normal's two. */
  mythicals(): string[] { return CARDS.filter(c => c.badge === 7 && this.inRotation(c.name)).map(c => c.name); }

  /** Geeta's Champion Assessment: the ₽ still to spend, 0 once it is done. */
  assessmentLeft(p: Player): number { return Math.max(0, RULES.assessmentSpend - (p.counters.assessed ?? 0)); }

  /** Geeta: the Pokémon she chose, once she has spent enough. It waits for room on the bench, and for any open choice, whose card comes first. */
  private assess(p: Player) {
    if (p.owedShiny && p.alive && !this.fighting) this.shinyFor(p, p.owedShiny);
    if (p.counters.owedPresents && !this.fighting) this.owed(p);
    if (p.reviving.length) this.arrivals(p); // One that found no room waits for it the same way.
    const f = p.festival.find(x => x.badge === 7);
    if (!f || !p.alive || this.assessmentLeft(p) || p.pending.length || p.hand.length >= RULES.handSize) return;
    p.festival.splice(p.festival.indexOf(f), 1);
    this.passive(p, 'Geeta');
    this.addCard(p, f.card);
    this.log(p, `Champion Assessment: got ${f.card}`);
  }

  extraTimes(p: Player, ...kinds: ExtraKind[]): number {
    return extraTimes(p.board, ...kinds) + trinketTimes(p.trinkets, kinds);
  }

  // ───────────────────────── setup ─────────────────────────
  /** Trainers nobody has picked, or been set to play by the options. */
  freeTrainers(): string[] {
    return TRAINERS.filter(t => !t.type || this.rotation.includes(t.type) || NEUTRAL_TYPES.includes(t.type)).map(t => t.name)
      .filter(n => !this.players.some(p => p.trainer === n) && !this.opts.trainers?.includes(n));
  }

  /** Every trainer is played by one player at most. The game begins once everyone has one. */
  pickTrainer(pid: number, name: string): Result {
    const p = this.player(pid);
    if (this.phase !== 'trainer' || p.trainer) return fail('Trainer already chosen');
    if (!this.offers[pid].includes(name)) return fail('Not offered');
    if (this.players.some(x => x.trainer === name)) return fail(`${name} is already taken`);
    if (!p.human) p.name = name; // Bots go by their trainer.
    p.trainer = name;
    p.skill = name;
    p.armor = trainer(name).armor;
    if (this.players.every(x => x.trainer)) this.begin();
    return ok;
  }

  private begin() {
    this.phase = 'recruit';
    for (const p of this.players) {
      // Skipping a turn: no buying or anything else, straight to combat.
      if (p.trainer === 'Dawn') {
        p.counters.skipThrough = 1;
        for (const badge of [6, 4, 2]) {
          this.pushDiscover(p, this.discoverOptions({ badge }), `Grand Festival: Discover a Badge ${badge} Pokémon to get at Badge ${badge}`, undefined,
            name => { p.festival.push({ badge, card: name }); });
        }
      }
      if (p.trainer === 'Taunie') p.counters.skipThrough = 2;
      if (p.trainer === 'Geeta') {
        this.pushDiscover(p, this.rng.sample(this.mythicals(), 3), `Champion Assessment: Discover a Badge 7 Pokémon to get after you spend ₽${RULES.assessmentSpend}`, undefined,
          name => { p.festival.push({ badge: 7, card: name }); });
      }
      if (p.trainer === 'Rika') {
        p.board.push(this.freshUnit(p, 'Paldean Wooper'));
        this.log(p, 'Muddy Partner: started with a Paldean Wooper');
      }
      if (p.trainer === 'Sonia') {
        const opts = this.rng.sample(this.starterLines().filter(n => this.pool[n] > 0), 3);
        this.pushDiscover(p, opts, 'Lucky Egg: Discover the first stage of a three-stage line', undefined, name => { p.starter = name; this.starterCopy(p); });
      }
    }
    this.startTurn();
  }

  // ───────────────────────── turn flow ─────────────────────────
  /** The money a player starts this turn with, not counting what was banked from last turn (`goldNext`). */
  moneyMax(p: Player): number {
    const turn = Math.max(1, this.turn), { from, step, cap } = RULES.hardGold, hard = !!this.opts.hard && !p.human;
    const faster = hard ? (step - 1) * Math.max(0, turn - from + 1) : 0;
    return Math.min(hard ? cap : RULES.goldCap, RULES.startGold + turn - 1 + faster) + p.maxGoldBonus + this.endlessGold(p);
  }

  startTurn() {
    this.turn++;
    this.nextPairs = this.pair(); // Drawn as the turn opens: Briar bets on them, and the AI counters its next opponent.
    for (const p of this.alive()) {
      p.turn = {};
      for (const u of [...p.board, ...this.handUnits(p)]) this.endTemp(u);
      for (const s of p.shop) if (s?.temp) { s.atk -= s.temp.atk; s.hp -= s.temp.hp; delete s.temp; }
      this.resolveLater(p);
      p.skillUses = 0;
      p.gold = this.moneyMax(p) + p.goldNext;
      const banked = p.banked;
      p.goldNext = 0;
      p.banked = [];
      if (this.turn > 1 && p.badge < 6) p.badgeCost = Math.max(0, p.badgeCost - 1);
      for (const h of p.hand) {
        if (h.kind !== 'unit' || !h.boxed || h.boxed > this.turn) continue;
        delete h.boxed;
        this.log(p, `${h.unit.card} is unboxed`);
      }
      this.assess(p); // It found no room last turn.
      if (p.skill === 'Hapu') this.nextTrial(p);
      if (p.skill === 'Flannery' && this.flameOpen(p)) this.flameCharge(p);
      if (p.skill === 'Lana') this.lanasAid(p);
      if (p.trainer === 'Taunie' && this.turn === (p.counters.skipThrough ?? 0) + 1) {
        this.passive(p, 'Taunie');
        for (const badge of [3, 4]) this.discover(p, 'pokemon', { badge }, `Fashionably Late: Discover a Badge ${badge} Pokémon`);
      }
      if (p.skill === 'Sonia' && this.turn % 2 === 1) this.starterCopy(p); // Turn 1's waits for her choice.
      const frozen = p.shop.some(s => s?.frozen) || p.itemShop.some(s => s?.frozen);
      if (frozen) {
        for (const s of p.shop) if (s) s.frozen = false;
        for (const s of p.itemShop) if (s) s.frozen = false;
        this.fillShop(p);
      } else this.refreshShop(p);
      for (const amount of banked) this.emit(p, { type: 'gain', amount });
      for (const u of [...p.board]) if (p.board.includes(u)) this.runTrigger(p, u, 'anticipation');
      this.countDown(p);
      for (const u of [...p.board]) this.giveMove(p, u);
      for (const u of [...p.board]) this.checkReach(p, u); // What it kept from combat (Tyrunt, Dragonair) counts now.
      this.trinketHook(p, 'turnStart');
      this.checkEvolutions(p);
      this.offerTrinkets(p);
    }
  }

  /** On a trinket turn, everyone's or the trainer's own (Raifort, Lisia), the choice of one comes before any other, and nothing can be done until it is made (`guard`). */
  private offerTrinkets(p: Player) {
    const { turns, trainers, bots } = RULES.trinkets, own = trainers[p.trainer], mine = own?.turn === this.turn;
    const usual = this.opts.trinkets && (p.human || bots) ? (Object.keys(turns) as TrinketSize[]).find(s => turns[s] === this.turn) : undefined;
    const size = mine ? own!.size : usual;
    if (!size) return;
    // Dice of their own, by turn and player, so an offer never changes what the game's own dice give.
    const rng = new Rng(Math.imul(this.opts.seed ^ 0x3c6ef372, 31) + this.turn * RULES.players + p.id), types = this.typeCounts(p);
    const offer = drawTrinkets(rng, size, this.rotation, t => types.get(t) ?? 0, canOffer(this, p));
    p.pending.unshift({ kind: 'trinket', title: `${mine ? `${trainer(p.trainer).skill}: choose` : 'Choose'} a ${size} trinket`, options: offer.map(o => o.id), costs: offer.map(o => o.cost) });
  }

  /** Raifort and Lisia: the turns left until the trinket of their own, 0 once it has come. */
  trinketWait(name: string): number { return Math.max(0, (RULES.trinkets.trainers[name]?.turn ?? 0) - this.turn); }

  /** Runs what this player's trinkets do at this point, in the order they were bought. */
  private trinketHook(p: Player, when: 'turnStart' | 'turnEnd') {
    for (const id of [...p.trinkets]) if (p.alive && TRINKET_FX[id][when]) this.runTrinket(p, c => TRINKET_FX[id][when]!(c));
  }
  /** Something happened that a trinket may answer. */
  private tellTrinkets(p: Player, ev: TrinketEvent) {
    if (!p.trinkets.length || this.fighting) return;
    for (const id of [...p.trinkets]) {
      const f = TRINKET_FX[id].on?.[ev.type] as ((c: TrinketCtx, e: TrinketEvent) => void) | undefined;
      if (f && p.alive) this.runTrinket(p, c => f(c, ev));
    }
  }
  private runTrinket(p: Player, f: (c: TrinketCtx) => void) { f(Object.assign(this.ctx(p, this.pseudoUnit(), 1), { p, g: this as Game })); }

  /** Sonia's choices: Badge 1 Pokémon in the rotation that evolve twice (a stage 1 with a stage 3). */
  private starterLines(): string[] {
    const stages = (n: string): number => 1 + Math.max(0, ...card(n).evolutions.filter(e => CARDS.some(c => c.name === e.to && !c.special)).map(e => stages(e.to)));
    return CARDS.filter(c => c.badge === 1 && !c.from && !c.special && this.inRotation(c.name) && stages(c.name) >= 3).map(c => c.name);
  }

  /** Grand Trial: another random type of the lobby, never the same one twice in a row (BG A Tale of Kings). */
  private nextTrial(p: Player) { p.trial = this.rng.pick(this.rotation.filter(t => t !== p.trial))!; }
  /** What Grand Trial could offer this turn. */
  private trialFilter(p: Player): Filter { return { types: p.trial ? [p.trial] : [], maxBadge: p.badge }; }

  /** Lucky Egg: a copy of her Pokémon on every odd turn, Boxed until the next one. */
  private starterCopy(p: Player) {
    if (!p.starter || p.hand.length >= RULES.handSize) return;
    this.passive(p, 'Sonia');
    this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, p.starter), boxed: this.turn + 1 });
    this.log(p, `Lucky Egg: got ${p.starter}`);
  }

  /** Turns since the skill's count began: turn 1, the turn Ability Capsule gave it, or Ariana's last Rocket Rouse. */
  private skillAge(p: Player): number { return Math.max(0, this.turn - (p.counters.skillSince ?? 1)); }

  /** What the trainer skill costs now. Ariana's Rocket Rouse is ₽1 less each turn since she last used it. */
  skillCost(p: Player): number {
    const { cost } = trainer(p.skill);
    return p.skill === 'Ariana' ? Math.max(0, cost - this.skillAge(p)) : cost;
  }

  /** Lillie's Determination: the ₽ it gives now. */
  determination(p: Player): number { return RULES.determinationGold + this.skillAge(p); }

  /** Candice's Snow Day: the whole Mart freezes at the end of her turn. */
  private snowDay(p: Player) {
    const slots = [...p.shop, ...p.itemShop].filter((s): s is ShopSlot | ItemSlot => !!s);
    if (!slots.length) return;
    for (const s of slots) s.frozen = true;
    this.passive(p, 'Candice');
  }

  /** Marnie's Hangry Mode: sells a Pokémon, and a random other one gains the Atk and HP it had. */
  private devour(p: Player, u: Unit) {
    const { atk, hp } = u;
    this.sellUnit(p, u);
    const to = this.rng.pick(p.board);
    if (!to) return;
    to.atk += atk;
    to.hp += hp;
    this.log(p, `Hangry Mode: ${to.card} gained +${atk}/+${hp} from ${u.card}`);
  }

  /** Rosa's Encouragement: turns left until it works, this one included, so 1 means at the end of this turn. */
  encourageLeft(p: Player): number { return RULES.encourageTurns - this.skillAge(p) % RULES.encourageTurns; }

  /** Encouragement: a plain copy of the leftmost card on the bench. A Boxed Pokémon doesn't count as being there. */
  private encourage(p: Player) {
    const h = p.hand.find(x => !this.isBoxed(x));
    if (!h || p.hand.length >= RULES.handSize) return;
    this.passive(p, 'Rosa');
    if (h.kind === 'unit') this.addCard(p, plainCopy(h.unit.card));
    else this.addToHand(p, { ...h, id: this.newId(), ...('pair' in h ? { pair: undefined } : {}) });
    this.log(p, `Encouragement: got a copy of ${h.kind === 'unit' ? plainCopy(h.unit.card) : h.kind === 'item' ? h.item : h.kind === 'gem' ? 'a Gem' : 'a Present'}`);
  }

  /** Flannery's Flame Charge: damage her Pokémon have dealt this game, toward RULES.flameChargeDamage. */
  flameDealt(p: Player): number { return p.counters.flameDealt ?? 0; }
  flameOpen(p: Player): boolean { return this.flameDealt(p) >= RULES.flameChargeDamage; }

  private flameDamage(p: Player, n: number) {
    const was = this.flameOpen(p);
    p.counters.flameDealt = this.flameDealt(p) + n;
    if (!was && this.flameOpen(p)) this.log(p, `Flame Charge is open: your Pokémon have dealt ${RULES.flameChargeDamage} damage`);
  }

  /** Professor Sada's Paradox Rift: plain forms of your Pokémon that fainted last combat. */
  private paradoxOptions(p: Player): string[] {
    return [...new Set(p.lastFainted.map(plainCopy))].filter(n => !card(n).special);
  }

  /** Briar's Educated Guess: the coming fights between two other players. */
  wagerFights(p: Player): [Player, Player][] {
    return (this.pairsReady() ?? []).filter((f): f is [Player, Player] => f[1] !== 'ghost' && f[0] !== p && f[1] !== p);
  }

  /** Acerola's Premonition: the next opponent, and what they had last combat, as plain forms. A ghost has the field it lost with. */
  premonitionFoe(p: Player): { name: string; id: number | null; badge: number; had: string[] } | null {
    const f = this.pairsReady()?.find(([a, b]) => a === p || b === p);
    if (!f) return null;
    const foe = f[0] === p ? f[1] : f[0];
    const had = (names: string[]) => [...new Set(names.map(plainCopy))].filter(n => !card(n).special);
    if (foe === 'ghost') return this.ghost && { name: this.ghost.name, id: null, badge: this.ghost.badge, had: had(this.ghost.board.map(u => u.card)) };
    return { name: foe.name, id: foe.id, badge: foe.badge, had: had(foe.lastBoard) };
  }
  /** Two Pokémon: a random one that the next opponent had last combat, and one they didn't, of their badge or lower. */
  private premonition(p: Player) {
    const foe = this.premonitionFoe(p)!;
    const right = this.rng.pick(foe.had)!;
    const wrong = this.rng.pick(this.discoverCands({ maxBadge: foe.badge, not: foe.had }))!;
    const options = this.rng.shuffle([right, wrong]);
    p.pending.push({
      kind: 'option', title: `Premonition: which one did ${foe.name} have last combat?`, card: 'Acerola', options, cards: true,
      resolve: i => {
        if (options[i] !== right) { this.log(p, `Premonition: wrong, ${foe.name} had ${right}`); return; }
        this.addToHand(p, { kind: 'item', item: 'Pearl', id: this.newId() });
        this.log(p, `Premonition: right, ${foe.name} had ${right}. Got a Pearl`);
      },
    });
  }

  /** Bea's Crossroads: Fighting Pokémon at your badge or lower, with copies left. */
  private crossroadsOptions(p: Player): string[] {
    return SHOP_CARDS.filter(c => c.types.includes('Fighting') && c.badge <= p.badge && (this.pool[c.name] ?? 0) > 0).map(c => c.name);
  }

  /** Lana's Aid: a random TM from a lobby Pokémon at your badge or lower. */
  private lanasAid(p: Player) {
    const from = this.rng.pick(this.lobbyCards().filter(n => CARD_FX[n]?.move && card(n).badge <= p.badge));
    if (!from) return;
    if (p.hand.length < RULES.handSize) this.passive(p, 'Lana');
    this.addToHand(p, { kind: 'move', from, m: 1, id: this.newId() });
    this.log(p, `Lana's Aid: got ${CARD_FX[from].move!.name} (${from}'s TM)`);
  }

  /** Nessa's Ambitions: total Atk on the field, toward RULES.ambitionAtk. Once reached, it stays open. */
  fieldAtk(p: Player): number { return p.board.reduce((s, u) => s + u.atk, 0); }
  ambitionOpen(p: Player): boolean {
    if (!p.counters.ambition && this.phase === 'recruit' && this.fieldAtk(p) >= RULES.ambitionAtk) {
      p.counters.ambition = 1;
      this.log(p, `Nessa's Ambitions is open: your field has ${RULES.ambitionAtk} Atk`);
    }
    return !!p.counters.ambition;
  }

  /** Once open: 2 random Fire Pokémon at the start of each turn. */
  private flameCharge(p: Player) {
    if (p.hand.length < RULES.handSize) this.passive(p, 'Flannery');
    for (let i = 0; i < 2; i++) {
      const name = this.randomPokemon(p, 'Fire');
      if (name) this.log(p, `Flame Charge: got ${name}`);
    }
  }

  /**
   * The AI players' recruit turns. The browser game calls this as a turn opens, so their boards are
   * current while you play. endTurn runs any that haven't moved.
   */
  playAI(ai: (g: Game, p: Player) => void) {
    if (this.phase !== 'recruit') return;
    for (const p of this.alive()) {
      if (p.human || p.turn.moved) continue;
      ai(this, p);
      while (p.pending.length) this.choose(p.id, null);
      p.turn.moved = 1;
    }
    this.checkOver(); // Recoil can be lethal.
  }

  /** Ends the recruit phase for everyone: the end of the Mart phase (`endShop`), then combat (`fight`). */
  endTurn(ai?: (g: Game, p: Player) => void): Pairing[] {
    this.endShop(ai);
    return this.fight();
  }

  /** The Mart phase is over (End of Turn has run): nothing more can be bought or played until the fights. */
  rested = false;

  /** The end of the Mart phase, for everyone: AI turns, TMs wash away, End of Turn (Rest). The fights come next. */
  endShop(ai?: (g: Game, p: Player) => void) {
    if (this.phase !== 'recruit' || this.rested) return;
    for (const p of this.alive()) {
      if (!p.human && ai && !p.turn.moved) ai(this, p);
      while (p.pending.length) this.choose(p.id, null);
    }
    // TMs left in the hand wash away first, so Rest effects have room for what they give.
    for (const p of this.alive()) { p.hand = p.hand.filter(h => h.kind !== 'move'); this.assess(p); }
    // End of Turn (Rest)
    for (const p of this.alive()) {
      if (p.skill === 'Rosa' && this.encourageLeft(p) === 1) this.encourage(p);
      for (const u of [...p.board]) {
        if (!p.board.includes(u)) continue;
        const damp = p.turn.dampRock && isType(u.card, 'Water') ? p.turn.dampRock : 0;
        this.runTrigger(p, u, 'rest', damp);
      }
      this.trinketHook(p, 'turnEnd');
      this.checkEvolutions(p);
      while (p.pending.length) this.choose(p.id, null);
      if (p.skill === 'Candice') this.snowDay(p); // Last, so what a Rest did to the Mart is kept too.
    }
    this.rested = true;
  }

  /** Combat, once the Mart phase has ended (`endShop`). */
  fight(): Pairing[] {
    if (this.phase !== 'recruit') return [];
    if (!this.rested) this.endShop();
    this.rested = false;
    // Recoil can be lethal.
    this.eliminateDead();
    if (this.checkOver()) return [];
    const pairings = this.combatPhase();
    this.lastPairings = pairings;
    if (!this.checkOver()) {
      if (this.opts.maxTurns && this.turn >= this.opts.maxTurns) this.finish();
      else {
        if (this.endless) { this.endless.rounds++; this.endlessGrow(); }
        this.startTurn();
      }
    }
    return pairings;
  }

  /** The champion can play on against the rest of the top 3. */
  canKeepGoing(p: Player): boolean { return this.phase === 'over' && !this.endless && p.alive && p.placement === 1; }

  /** Endless mode: the rest of the top 3 comes back for good, at 1 HP that nothing can take. The champion never heals. */
  keepGoing(pid: number): Result {
    const p = this.players[pid];
    if (!this.canKeepGoing(p)) return fail('Only the champion can keep going');
    this.phase = 'recruit';
    this.rested = false; // The game can end on Recoil, before the fights.
    while (p.pending.length) this.choose(pid, null);
    p.hand = p.hand.filter(h => h.kind !== 'move');
    this.endless = { id: pid, rounds: 0 };
    for (const q of this.players.filter(x => x.placement === 2 || x.placement === 3)) this.revive(q);
    this.startTurn();
    return ok;
  }

  /** The extra money the champion's rivals get this turn: ₽1 on the first turn of endless mode, and 1 more every turn. */
  endlessGold(p: Player): number { return this.endless && p.rival ? this.endless.rounds + 1 : 0; }

  /** End of every endless turn: the Pokémon on the field of each rival grow by `RULES.endlessScale`, rounded down. */
  private endlessGrow() {
    for (const p of this.players.filter(x => x.rival && x.alive)) {
      for (const u of p.board) {
        this.endTemp(u); // The turn is over, so this turn's stats don't get multiplied.
        u.atk = Math.floor(u.atk * RULES.endlessScale);
        u.hp = Math.floor(u.hp * RULES.endlessScale);
      }
    }
  }

  /** Back with the field and bench they went out with. */
  private revive(p: Player) {
    Object.assign(p, { alive: true, rival: true, placement: 0, hp: 1, armor: 0, pending: [], prank: [] });
    p.hand = p.hand.filter(h => h.kind !== 'move');
    for (const u of [...p.board, ...this.handUnits(p)]) u.copies = this.takeCopy(u.card); // Theirs went back to the pool.
    this.log(p, 'Back for endless mode');
  }

  checkOver(): boolean {
    if (this.endless) { // Only the champion can go out.
      if (this.players[this.endless.id].alive) return false;
      this.phase = 'over';
      return true;
    }
    if (this.alive().length <= 1) { this.finish(); return true; }
    return false;
  }

  private finish() {
    const left = this.alive().sort((a, b) => b.hp + b.armor - (a.hp + a.armor));
    left.forEach((p, i) => { p.placement = i + 1; });
    this.phase = 'over';
  }

  private eliminateDead() {
    const dead = this.alive().filter(p => p.hp <= 0).sort((a, b) => a.hp - b.hp);
    for (const p of dead) this.eliminate(p);
  }

  private eliminate(p: Player) {
    p.alive = false;
    p.placement = this.alive().length + 1;
    this.eliminatedOrder.push(p.id);
    const { units: _u, owner: _o, badge: _b, name: _n, ...rest } = this.side(p);
    this.ghost = { board: p.board.map(u => ({ ...u, kw: [...u.kw], taught: [...u.taught], prog: { ...u.prog }, done: { ...u.done }, temp: { ...u.temp }, copies: {} })), badge: p.badge, name: `${p.name} (ghost)`, side: { ...rest, counters: { ...p.counters }, turn: { ...p.turn } } };
    for (const u of p.board) this.returnCopies(u);
    for (const u of this.handUnits(p)) this.returnCopies(u);
    for (const r of p.reviving) { for (const [n, k] of Object.entries(r.copies)) if (n in this.pool) this.pool[n] += k; r.copies = {}; }
    for (const s of p.shop) if (s) this.unpool(s.card);
    p.shop = [];
    p.itemShop = [];
    this.log(p, `Eliminated in place ${p.placement}`);
  }

  // ───────────────────────── combat phase ─────────────────────────
  private pair(): [Player, Player | 'ghost'][] {
    const live = this.rng.shuffle(this.alive());
    const pairs: [Player, Player | 'ghost'][] = [];
    if (live.length % 2 === 1) {
      // In endless mode the champion always fights a rival, never the ghost, and not the same one twice in a row.
      const champ = this.endless ? this.players[this.endless.id] : null;
      const last = champ?.lastOpponents[champ.lastOpponents.length - 1];
      const i = !champ ? -1 : live.some(p => p.id === last) ? live.findIndex(p => p.id === last) : live.findIndex(p => p !== champ);
      const g = live.splice(i, 1)[0];
      pairs.push([g, 'ghost']);
    }
    while (live.length) {
      const a = live.shift()!;
      let idx = live.findIndex(b => !a.lastOpponents.includes(b.id) && !b.lastOpponents.includes(a.id));
      if (idx < 0) idx = live.findIndex(b => a.lastOpponents[a.lastOpponents.length - 1] !== b.id);
      if (idx < 0) idx = 0;
      const b = live.splice(idx, 1)[0];
      pairs.push([a, b]);
    }
    return pairs;
  }

  /** The coming fights, set as each turn starts so Briar can bet on one. Null once a player in them is gone. */
  nextPairs: [Player, Player | 'ghost'][] | null = null;
  private pairsReady(): [Player, Player | 'ghost'][] | null {
    const ps = this.nextPairs;
    if (!ps) return null;
    const ok = ps.every(([a, b]) => a.alive && (b === 'ghost' || b.alive));
    const odd = this.alive().length % 2 === 1, ghost = ps.some(([, b]) => b === 'ghost');
    return ok && odd === ghost ? ps : null;
  }

  /** Gloria counts every attack; the log says when Champion Time opens. */
  private addAttacks(p: Player, n: number) {
    if (p.skill !== 'Gloria') return;
    const was = this.championOpen(p);
    p.counters.championAttacks = this.championAttacks(p) + n;
    if (!was && this.championOpen(p)) this.log(p, `Champion Time is open: your Pokémon have attacked ${RULES.championAttacks} times`);
  }

  /** Briar's Educated Guess: 3 Pearls if the player she picked won. */
  private settleWager(p: Player, out: Pairing[]) {
    const w = p.wager;
    if (!w) return;
    delete p.wager;
    const fight = out.find(f => (f.a === w.a && f.b === w.b) || (f.a === w.b && f.b === w.a));
    if (!fight || fight.result.winner === null) return;
    const winner = fight.result.winner === 0 ? fight.a : fight.b;
    if (winner !== w.pick) { this.log(p, 'Educated Guess: wrong this time'); return; }
    for (let i = 0; i < 3; i++) this.addToHand(p, { kind: 'item', item: 'Pearl', id: this.newId() });
    this.log(p, 'Educated Guess: right! Got 3 Pearls');
  }

  /** A copy of a player's side for a trial fight (the AI's guesses): nothing it does reaches the game. */
  /**
   * A copy for the AI to try a buy or a play in: the engine applies every Debut, buff and summon there, so the
   * AI can compare the field it would get with the one it has. Only what a play changes is copied (this player,
   * the pool, the random draws); the other players are shared, and card effects don't touch them.
   * Null while a choice is pending: its callbacks belong to this game.
   */
  fork(pid: number): { g: Game; p: Player } | null {
    const p = this.players[pid];
    if (p.pending.length) return null;
    const seen = new Map<object, unknown>();
    const copy = <T>(v: T): T => {
      if (v === null || typeof v !== 'object') return v;
      if (seen.has(v)) return seen.get(v) as T;
      if (Array.isArray(v)) { const a: unknown[] = []; seen.set(v, a); for (const x of v) a.push(copy(x)); return a as T; }
      const o = Object.create(Object.getPrototypeOf(v));
      seen.set(v, o);
      for (const k of Object.keys(v)) o[k] = copy((v as Record<string, unknown>)[k]);
      return o;
    };
    const f: Game = Object.assign(Object.create(Game.prototype), this);
    const fp = copy(p);
    f.players = this.players.map(q => (q === p ? fp : q));
    f.pool = { ...this.pool };
    f.rng = copy(this.rng);
    f.onTrigger = f.onReact = f.onEvolve = f.onHealing = f.onTake = f.onKnockOut = f.onEnter = f.onRecoil = f.onGemsMoved = f.onTrained = f.onFossil = f.onShiny = f.onIncinerate = f.onPassive = undefined;
    return { g: f, p: fp };
  }

  trialSide(p: Player): CombatSide {
    const s = this.side(p);
    const copy = (u: Unit): Unit => ({ ...u, kw: [...u.kw], taught: [...u.taught], prog: { ...u.prog }, done: { ...u.done }, temp: { ...u.temp, kw: [...u.temp.kw] }, copies: {} });
    // The hand's Pokémon are read in combat (Shinx, Luxio, Xurkitree…), so the trial has its own copies.
    return { ...s, units: p.board.map(copy), owner: null, hand: p.hand.map(h => (h.kind === 'unit' ? { ...h, unit: copy(h.unit) } : h)), counters: { ...p.counters }, turn: { ...p.turn } };
  }

  side(p: Player): CombatSide {
    return {
      units: p.board, badge: p.badge, owner: this.owner(p), gemBonus: [...p.gemBonus], itemBonus: [...p.itemBonus],
      darkBuff: [...p.darkBuff], ...(this.deity && p.deity ? { deity: { name: this.deity, atk: p.deity[0], hp: p.deity[1] } } : {}), cardBuff: { ...p.cardBuff }, typeBuff: { ...p.typeBuff }, counters: p.counters, turn: p.turn, name: p.name,
      prank: p.prank.map(x => ({ ...x })),
      ascent: p.skill === 'Zinnia' && this.turn >= RULES.ascentTurn,
      viola: p.skill === 'Viola', katy: p.skill === 'Katy', hilda: p.skill === 'Hilda',
      ...(p.trinkets.length ? { trinkets: [...p.trinkets] } : {}),
      secrets: [...p.secrets], // Set ones stay, even if Ability Capsule changes the skill.
    };
  }

  owner(p: Player): Owner {
    return {
      hand: () => p.hand,
      gems: n => { for (let i = 0; i < n; i++) this.addToHand(p, { kind: 'gem', id: this.newId() }); },
      excavate: n => this.excavate(p, n),
      fossils: () => p.counters.fossils ?? 0,
      darkBuff: (a, h) => this.applyDarkBuff(p, a, h),
      deity: (a, h) => this.growDeity(p, a, h),
      typeBuff: (t, a, h) => this.applyTypeBuff(p, t, a, h),
      gemBonus: (a, h) => { p.gemBonus = [p.gemBonus[0] + a, p.gemBonus[1] + h]; },
      itemBonus: (a, h) => { p.itemBonus = [p.itemBonus[0] + a, p.itemBonus[1] + h]; },
      martBuff: (a, h) => this.martBuff(p, a, h),
      cardBuff: (n, a, h) => this.applyCardBuff(p, n, a, h),
      addItem: n => { this.addToHand(p, { kind: 'item', item: n, id: this.newId() }); },
      // Nothing evolves until the fight is over: the copies could be in it.
      addCard: n => { this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, n) }); },
      addMove: n => { this.addToHand(p, { kind: 'move', from: n, m: 1, id: this.newId() }); },
      randomItem: (n, stats, badge, cost) => this.randomItem(p, n, stats, badge, cost),
      randomPokemon: f => this.randomPokemon(p, f),
      lobby: () => this.lobbyCards(),
    };
  }

  private combatPhase(): Pairing[] {
    const out: Pairing[] = [];
    const cap = RULES.damageCap(this.turn, this.alive().length);
    const pairs = this.pairsReady() ?? this.pair();
    this.nextPairs = null;
    for (const [a, b] of pairs) {
      const record = this.opts.record === true || (this.opts.record === 'human' && (a.human || (b !== 'ghost' && b.human)));
      let sideB: CombatSide;
      if (b === 'ghost') {
        const g = this.ghost!;
        sideB = { ...g.side, units: g.board, badge: g.badge, owner: null, name: g.name };
      } else sideB = this.side(b);
      this.fighting = true;
      let res: CombatResult;
      try { res = new Combat([this.side(a), sideB], this.rng.fork(), { record }).run(); } finally { this.fighting = false; }
      const loser = res.winner === 0 ? b : res.winner === 1 ? a : null;
      const dmg = loser && loser !== 'ghost' && loser.rival ? 0 : Math.min(cap, res.damage);
      let damageTo: number | null = null;
      const vitals: Pairing['vitals'] = [{ hp: a.hp, armor: a.armor }, b === 'ghost' ? null : { hp: b.hp, armor: b.armor }];
      if (res.winner === 0 && b !== 'ghost') { this.damage(b, dmg); damageTo = b.id; }
      if (res.winner === 1) { this.damage(a, dmg); damageTo = a.id; }
      a.lastOpponents = [...a.lastOpponents, b === 'ghost' ? -1 : b.id].slice(-2);
      a.lastOpponentBoard = sideB.units.map(u => u.card);
      for (const x of [a, b]) if (x !== 'ghost') x.lastBoard = x.board.map(u => u.card);
      this.noteFight(a, sideB.name, res.winner === null ? null : res.winner === 0, damageTo === null ? 0 : dmg);
      if (b !== 'ghost') this.noteFight(b, a.name, res.winner === null ? null : res.winner === 1, damageTo === null ? 0 : dmg);
      if (b !== 'ghost') { b.lastOpponents = [...b.lastOpponents, a.id].slice(-2); b.lastOpponentBoard = a.board.map(u => u.card); }
      a.lastFainted = res.fainted[0];
      if (b !== 'ghost') b.lastFainted = res.fainted[1];
      a.secrets = res.secrets[0];
      if (b !== 'ghost') b.secrets = res.secrets[1];
      else this.ghost!.side.secrets = res.secrets[1];
      this.addAttacks(a, res.attacksBy[0]);
      if (b !== 'ghost') this.addAttacks(b, res.attacksBy[1]);
      this.afterCombat(a, res.winner === null ? null : res.winner === 0, res.dealt[0]);
      if (b !== 'ghost') this.afterCombat(b, res.winner === null ? null : res.winner === 1, res.dealt[1]);
      out.push({ a: a.id, b: b === 'ghost' ? 'ghost' : b.id, result: res, damageTo, damage: res.winner === null ? 0 : dmg, vitals });
    }
    for (const p of this.alive()) {
      this.emit(p, { type: 'combatFought' });
    }
    for (const p of this.alive()) this.settleWager(p, out);
    this.eliminateDead();
    return out;
  }

  /** Pay Day and Careful Mint hear how the fight went; Prankster items are spent. */
  private afterCombat(p: Player, won: boolean | null, dealt = 0) {
    p.prank = [];
    if (p.skill === 'Flannery') this.flameDamage(p, dealt);
    const keep: Player['later'] = [];
    for (const l of p.later) {
      if (l.kind === 'payDay') { if (won) this.bankGold(p, 3); else if (won === null) this.bankGold(p, 1); }
      else if (l.kind === 'mint') { if (won) keep.push({ ...l, kind: 'mintWon' }); }
      else keep.push(l);
    }
    p.later = keep;
  }

  /** At the start of a turn: Careful Mint's bonus after a win, and Quick Claw's +2/+2 twice. */
  private resolveLater(p: Player) {
    const keep: Player['later'] = [];
    for (const l of p.later) {
      if (l.kind === 'mintWon') {
        const u = [...p.board, ...this.handUnits(p)].find(x => x.uid === l.uid);
        if (u) this.buffUnit(p, u, l.atk, l.hp);
        else { const r = p.reviving.find(x => x.uids.includes(l.uid)); if (r) { r.atk += l.atk; r.hp += l.hp; } }
      } else if (l.kind === 'quickClaw') {
        for (let i = 0; i < 2; i++) for (const u of p.board) this.buffUnit(p, u, l.atk, l.hp);
      } else keep.push(l);
    }
    p.later = keep;
  }

  private noteFight(p: Player, opponent: string, won: boolean | null, damage: number) {
    p.fights = [...p.fights, { turn: this.turn, opponent, result: won === null ? 'drew' as const : won ? 'won' as const : 'lost' as const, damage }].slice(-5);
  }

  private damage(p: Player, n: number) {
    if (p.rival) return;
    const fromArmor = Math.min(p.armor, n);
    p.armor -= fromArmor;
    p.hp -= n - fromArmor;
  }

  // ───────────────────────── shop ─────────────────────────
  shopSize(p: Player): number { return RULES.shopSlots[p.badge - 1] - (p.skill === 'Candice' ? RULES.snowDayFewer : 0); }

  private rollCard(p: Player, f: (name: string) => boolean): ShopSlot | null {
    const cands = SHOP_CARDS.filter(c => (this.pool[c.name] ?? 0) > 0 && f(c.name));
    const total = cands.reduce((s, c) => s + this.pool[c.name], 0);
    if (!total) return null;
    let r = this.rng.int(total);
    for (const c of cands) {
      r -= this.pool[c.name];
      if (r < 0) {
        this.pool[c.name]--;
        return this.shopSlot(p, c.name);
      }
    }
    return null;
  }

  /** A shop slot for `name`, with the player's shop buffs. The caller takes the copy from the pool. */
  shopSlot(p: Player, name: string): ShopSlot {
    const dark = this.darkFor(p, name), grass = isType(name, 'Grass') ? p.shopBuff : [0, 0], all = p.martBuff;
    let a = grass[0] + dark[0] + all[0], h = grass[1] + dark[1] + all[1];
    for (const b of p.typeMart) if (isType(name, ...b.types)) { a += b.atk; h += b.hp; }
    return { card: name, atk: a, hp: h, frozen: false, id: this.newId() };
  }

  /** The Mart cards in this lobby. */
  lobbyCards(): string[] { return SHOP_CARDS.filter(c => this.inRotation(c.name)).map(c => c.name); }

  private slotFilter(p: Player, exactBadge: boolean) {
    return (n: string) => (exactBadge ? card(n).badge === p.badge : card(n).badge <= p.badge);
  }

  /** Fills empty slots (after a freeze or a new badge). */
  fillShop(p: Player, exactBadge = false) {
    const size = this.shopSize(p);
    while (p.shop.length < size) p.shop.push(null);
    for (let i = 0; i < size; i++) if (!p.shop[i]) p.shop[i] = this.rollCard(p, this.slotFilter(p, exactBadge));
    this.fillItems(p);
  }
  private fillItems(p: Player) {
    const isz = RULES.itemSlots[p.badge - 1];
    while (p.itemShop.length < isz) p.itemShop.push(null);
    for (let i = 0; i < isz; i++) if (!p.itemShop[i]) p.itemShop[i] = this.rollItem(this.eligibleItems(p).filter(n => !p.itemShop.some(s => s?.item === n)));
  }

  /**
   * Copies of a Mart item left in the shared item pool. A copy is out only while a Mart shows it: it is back as soon as
   * it is bought, taken or refreshed away (as Battlegrounds' Tavern spells), so the Marts themselves say how many are out.
   */
  itemsLeft(name: string): number {
    const out = this.players.reduce((n, q) => n + (q.alive ? q.itemShop.filter(s => s?.item === name).length : 0), 0);
    return Math.max(0, RULES.itemCopies[item(name).badge - 1] - out);
  }

  /** A Mart slot with one of these items, each as likely as it has copies left. It is out of the pool once it is in a Mart. */
  private rollItem(names: string[]): ItemSlot | null {
    const left = names.map(n => this.itemsLeft(n)), total = left.reduce((a, b) => a + b, 0);
    if (!total) return null;
    let r = this.rng.int(total);
    const i = left.findIndex(k => (r -= k) < 0);
    return { item: names[i], frozen: false, id: this.newId() };
  }

  /** New Pokémon of these types in every Mart slot; the items stay (Poké Flute, Squawkabilly, Ursaluna). */
  private refreshWith(p: Player, types: PType[]) {
    for (const s of p.shop) if (s) this.unpool(s.card);
    const size = this.shopSize(p);
    p.shop = [];
    for (let i = 0; i < size; i++) {
      const f = this.slotFilter(p, false);
      p.shop.push(this.rollCard(p, n => f(n) && isType(n, ...types)));
    }
    this.systemHack(p);
  }

  /** Takes a random Mart Pokémon to the hand for free, if there is one and room for it. */
  private takeRandom(p: Player, by: string): { s: ShopSlot; to: HandCard } | undefined {
    const i = this.rng.pick(p.shop.flatMap((s, i) => (s ? [i] : [])));
    if (i === undefined || p.hand.length >= RULES.handSize) return;
    const s = p.shop[i]!;
    p.shop[i] = null;
    const to: HandCard = { kind: 'unit', unit: this.slotUnit(s) };
    this.addToHand(p, to);
    this.log(p, `${by} took ${s.card}`);
    return { s, to };
  }

  /** `show`: what a trinket makes this reroll show: only Badge 6 Pokémon (Victory Road), or plain copies of the field (Mass Outbreak). */
  refreshShop(p: Player, exactBadge = false, show?: 'top' | 'field') {
    for (const s of p.shop) if (s) this.unpool(s.card);
    p.shop = [];
    p.itemShop = [];
    const top = (n: string) => card(n).badge === 6;
    if (show === 'top') for (let i = 0; i < this.shopSize(p); i++) p.shop.push(this.rollCard(p, top));
    if (show === 'field') p.shop = this.fieldCopies(p);
    if (show) this.fillItems(p); else this.fillShop(p, exactBadge);
    if (p.skill === 'Clair') this.risingCurrent(p, show === 'top' ? top : undefined);
    if (trinketHas(p.trinkets, 'extraMagnet')) { const s = this.rollCard(p, n => !!CARD_FX[n]?.magnet && card(n).badge <= p.badge); if (s) p.shop.push(s); }
    this.systemHack(p);
  }

  /** Penny's System Hack: after the Mart's Pokémon are refreshed, a random one gets a random combat keyword it lacks, twice (it can be the same one). */
  private systemHack(p: Player) {
    if (p.skill !== 'Penny') return;
    const lacks = (s: ShopSlot) => { const has = [...cardKeywords(s.card), ...s.kw ?? []]; return RANDOM_KEYWORDS.filter(k => !has.includes(k)); };
    for (let i = 0; i < RULES.hackTimes; i++) {
      const s = this.rng.pick(p.shop.filter((x): x is ShopSlot => !!x && lacks(x).length > 0));
      if (!s) return;
      const kw = this.rng.pick(lacks(s))!;
      s.kw = [...s.kw ?? [], kw];
      this.passive(p, 'Penny');
      this.log(p, `System Hack: ${s.card} in the Mart got ${KEYWORD_NAMES[kw]}`);
    }
  }

  /** Clair's Rising Current: every refresh adds one more slot, a random Dragon at your badge or lower (while the pool has one). */
  private risingCurrent(p: Player, only = (n: string) => card(n).badge <= p.badge) {
    const s = this.rollCard(p, n => isType(n, 'Dragon') && only(n));
    if (!s) return;
    p.shop.push(s);
    this.passive(p, 'Clair');
  }

  /** Items that can appear for this player: neutral, or gated to a type in the lobby, at their badge or lower (items.md §1). */
  eligibleItems(p: Player): string[] {
    return this.martItems(p);
  }

  // ───────────────────────── actions ─────────────────────────
  private guard(pid: number): Player | null {
    const p = this.player(pid);
    if (this.phase !== 'recruit' || this.rested || !p.alive || this.skipping(p) || p.pending[0]?.kind === 'trinket') return null;
    return p;
  }

  /** Dawn and Taunie skip their first turns: they can't buy or do anything, and go straight to combat. */
  skipping(p: Player): boolean { return this.turn <= (p.counters.skipThrough ?? 0); }

  buyCost(p: Player, slot: ShopSlot): number {
    if (this.championFree(p)) return 0;
    const cost = p.skill === 'Candice' ? RULES.snowDayCost : RULES.buyCost;
    return CARD_FX[slot.card]?.magnet ? Math.min(cost, trinketHas(p.trinkets, 'magnetCost') ?? cost) : cost;
  }

  /** Gloria's Champion Time: attacks her Pokémon have made this game, toward RULES.championAttacks. */
  championAttacks(p: Player): number { return p.counters.championAttacks ?? 0; }
  championOpen(p: Player): boolean { return p.skill === 'Gloria' && this.championAttacks(p) >= RULES.championAttacks; }
  /** Once open, the first Pokémon she buys each turn is free. */
  private championFree(p: Player): boolean { return this.championOpen(p) && !p.turn.boughtPokemon; }
  /** Volcanion: buying it costs Recoil instead of ₽. */
  buysWithRecoil(s: ShopSlot): boolean { return s.card === 'Volcanion'; }
  /** Explorer Kit: buying it costs Recoil instead of ₽. */
  itemBuysWithRecoil(name: string): boolean { return name === 'Explorer Kit'; }
  /** What the next Mart item costs (Litleo makes it cheaper). */
  itemCost(p: Player, name: string): number { return Math.max(0, item(name).cost - (p.counters.itemDiscount ?? 0)); }

  /** ₽ spent, for what counts it (Zarude, Pelipper, Braviary, Altaria). */
  private spend(p: Player, n: number) {
    if (n <= 0) return;
    p.gold -= n;
    p.turn.spent = (p.turn.spent ?? 0) + n;
    if (p.festival.some(f => f.badge === 7)) p.counters.assessed = (p.counters.assessed ?? 0) + n;
    this.emit(p, { type: 'spend', amount: n });
  }

  /** ₽ gained now. */
  private gainGold(p: Player, n: number) {
    if (n <= 0) return;
    p.gold += n;
    this.emit(p, { type: 'gain', amount: n });
  }

  /** ₽ for next turn: it counts as gained when it arrives. */
  private bankGold(p: Player, n: number) {
    if (n <= 0) return;
    p.goldNext += n;
    p.banked.push(n);
  }

  buy(pid: number, i: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const s = p.shop[i]; if (!s) return fail('Empty slot');
    if (p.hand.length >= RULES.handSize && !card(s.card).fossil) return fail('Bench is full');
    const cost = this.buyCost(p, s);
    const recoil = this.buysWithRecoil(s);
    if (!recoil && p.gold < cost) return fail('Not enough ₽');
    if (this.championFree(p)) this.passive(p, 'Gloria');
    p.shop[i] = null;
    if (recoil) { this.recoil(p, cost); if (!p.alive) { this.unpool(s.card); return ok; } } else this.spend(p, cost);
    // What was used on it in the Mart comes with it.
    const bought = this.slotUnit(s);
    this.addToHand(p, { kind: 'unit', unit: bought });
    p.stats.pokemonBought++;
    p.turn.boughtPokemon = (p.turn.boughtPokemon ?? 0) + 1;
    this.log(p, `Bought ${s.card}`);
    if (p.skill === 'Skyla' && isType(s.card, 'Flying')) { this.passive(p, 'Skyla'); this.gainGold(p, 1); this.log(p, 'Skyliner: gained ₽1'); }
    this.emit(p, { type: 'buy', what: 'pokemon', atk: bought.atk, hp: bought.hp });
    this.tellTrinkets(p, { type: 'boughtPokemon', card: s.card });
    this.solarBuy(p);
    this.followerBuy(p, card(s.card).badge);
    this.bargainBuy(p, s.card);
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  buyItem(pid: number, i: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const s = p.itemShop[i]; if (!s) return fail('Empty slot');
    if (p.hand.length >= RULES.handSize) return fail('Bench is full');
    const recoil = this.itemBuysWithRecoil(s.item);
    const cost = recoil ? item(s.item).cost : this.itemCost(p, s.item);
    if (!recoil && p.gold < cost) return fail('Not enough ₽');
    p.itemShop[i] = null;
    if (recoil) { this.recoil(p, cost); if (!p.alive) return ok; } else { delete p.counters.itemDiscount; this.spend(p, cost); }
    this.addToHand(p, { kind: 'item', item: s.item, id: this.newId() });
    p.stats.itemsBought++;
    this.log(p, `Bought ${s.item}`);
    this.emit(p, { type: 'buy', what: 'item' });
    this.solarBuy(p);
    this.followerBuy(p, item(s.item).badge);
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  sell(pid: number, uid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const idx = p.board.findIndex(u => u.uid === uid);
    if (idx < 0) return fail('Not on your field');
    this.sellUnit(p, p.board[idx]);
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  /** What selling a Pokémon gives. Swablu (Freedealing Gambler) gives ₽3; Komala (Tortollan Blue Shell) ₽5 if you lost your last combat. Twice that for a Shiny. */
  sellGold(p: Player, u: { card: string; shiny?: boolean }): number {
    if (u.card === 'Swablu') return u.shiny ? 6 : 3;
    return u.card === 'Komala' && p.fights[p.fights.length - 1]?.result === 'lost' ? (u.shiny ? 10 : 5) : RULES.sellValue;
  }

  /** Sells a Pokémon from the field (also Baton Pass). */
  sellUnit(p: Player, u: Unit) {
    const idx = p.board.indexOf(u);
    if (idx < 0) return;
    p.board.splice(idx, 1);
    this.gainGold(p, this.sellGold(p, u));
    this.log(p, `Sold ${u.card}`);
    this.runTrigger(p, u, 'runaway');
    this.emit(p, { type: 'sell', unit: u });
    this.returnCopies(u);
    p.stats.sells++;
    if (p.skill === 'Lusamine') { this.passive(p, 'Lusamine'); this.bankGold(p, 1); this.log(p, 'Paradise Reserve: ₽1 more next turn'); }
    if (p.skill === 'Elesa') {
      p.counters.highway = (p.counters.highway ?? 0) + 1;
      if (!this.highway(p)) {
        this.passive(p, 'Elesa');
        const name = this.randomPokemon(p, 'Electric');
        if (name) this.log(p, `Highway Star: got ${name}`);
      }
    }
  }

  /** Elesa's Highway Star: Pokémon sold toward the next random Electric Pokémon. Every sale counts, an item's too. */
  highway(p: Player): number { return (p.counters.highway ?? 0) % RULES.highwaySells; }

  /** A Pokémon's Activate: what it costs, and why it can't be used now, if it can't. Null if it has none. */
  activateInfo(p: Player, u: Unit): { cost: number; usable: boolean; reason?: string } | null {
    const fx = CARD_FX[u.card];
    if (!fx?.activate) return null;
    const cost = fx.activateCost ?? 0;
    const probe = this.ctx(p, u, 1);
    const noCard = !!fx.activateDiscard && !p.hand.some((_, i) => this.canDiscard(p, i));
    const reason = !p.board.includes(u) ? 'Not on your field' : p.turn[`activated${u.uid}`] ? 'Already used this turn' : p.gold < cost ? 'Not enough ₽'
      : noCard ? 'No card to discard'
      
      : fx.activateIf && !fx.activateIf(probe) ? fx.activateNone
      : fx.activateTarget && !p.board.some(x => fx.activateTarget!(probe, x)) ? fx.activateNone ?? 'No Electric Pokémon with a Debut' : undefined;
    return { cost, usable: !reason, reason };
  }

  /**
   * Activate (₽n): the player uses a Pokémon's ability, once a turn. `target`: the friendly Pokémon picked, if it asks for one (Audino); else a random valid one.
   * `discard`: the hand index of the card to discard, for one that asks (`activateDiscard`). It goes first, so its slot is free for what the effect gives.
   */
  activate(pid: number, uid: number, target?: number, discard?: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const u = this.findUnit(p, uid), info = u && this.activateInfo(p, u);
    if (!u || !info) return fail('Nothing to Activate');
    if (!info.usable) return fail(info.reason!);
    const pays = CARD_FX[u.card].activateDiscard;
    if (pays && !this.canDiscard(p, discard)) return fail('Choose a card to discard');
    p.turn[`activated${uid}`] = 1;
    this.spend(p, info.cost);
    this.log(p, `Activated ${u.card}`);
    this.args = { target };
    try {
      this.discarded = pays ? this.discardFor(p, discard!, pays === 'near') : 0;
      this.runTrigger(p, u, 'activate');
    } finally { this.args = {}; this.discarded = 0; }
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  reroll(pid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const outbreak = this.outbreakReady(p);
    if (outbreak) p.counters.outbreak--;
    else if (p.counters.freeRerolls) p.counters.freeRerolls--;
    else if (this.recoilReroll(p)) {
      for (const u of p.board) if (CARD_FX[u.card]?.recoilRerolls) p.turn[`recoilRerolls${u.uid}`] = (p.turn[`recoilRerolls${u.uid}`] ?? 0) + 1;
      this.recoil(p, 1);
      if (!p.alive) return ok;
    } else { if (p.gold < RULES.rerollCost) return fail('Not enough ₽'); this.spend(p, RULES.rerollCost); }
    const top = !outbreak && (p.turn.victoryRoad ?? 0) < (trinketHas(p.trinkets, 'topRerolls') ?? 0);
    if (top) p.turn.victoryRoad = (p.turn.victoryRoad ?? 0) + 1;
    this.refreshShop(p, false, outbreak ? 'field' : top ? 'top' : undefined);
    p.stats.rerolls++;
    for (const [a, h] of p.healing) {
      const s = this.rng.pick(p.shop.filter((x): x is ShopSlot => !!x));
      if (s) { this.onHealing?.(p, s); s.atk += a; s.hp += h; }
    }
    this.emit(p, { type: 'reroll' });
    this.assess(p);
    return ok;
  }

  /** Mass Outbreak's reroll is next. It waits for a Pokémon on the field. */
  outbreakReady(p: Player): boolean { return !!p.counters.outbreak && p.board.length > 0; }

  /** What the next reroll costs: free, Recoil 1 or ₽. */
  rerollPrice(p: Player): 'free' | 'recoil' | 'gold' {
    return p.counters.freeRerolls || this.outbreakReady(p) ? 'free' : this.recoilReroll(p) ? 'recoil' : 'gold';
  }

  /** Whether the next reroll costs Recoil 1 instead of money. Each Charmeleon counts the ones paid while it was on the field, so several don't add up but a new one starts afresh. */
  recoilReroll(p: Player): boolean {
    return p.board.some(u => (p.turn[`recoilRerolls${u.uid}`] ?? 0) < (CARD_FX[u.card]?.recoilRerolls ?? 0) * (u.shiny ? 2 : 1));
  }

  freeze(pid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const slots = [...p.shop, ...p.itemShop].filter((s): s is ShopSlot | ItemSlot => !!s);
    const to = slots.some(s => !s.frozen);
    for (const s of slots) s.frozen = to;
    return ok;
  }

  isFrozen(p: Player): boolean {
    const slots = [...p.shop, ...p.itemShop].filter(Boolean);
    return slots.length > 0 && slots.every(s => s!.frozen);
  }

  buyBadge(pid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    if (p.badge >= 6) return fail('Already at the top badge');
    if (p.gold < p.badgeCost) return fail('Not enough ₽');
    this.spend(p, p.badgeCost);
    p.badge++;
    p.badgeCost = p.badge < 6 ? RULES.badgeCosts[p.badge] : 0;
    this.log(p, `Earned Badge ${p.badge}`);
    if (p.skill === 'Roxie') { this.passive(p, 'Roxie'); this.gainGold(p, RULES.rampingGold); this.log(p, `Ramping Up: gained ₽${RULES.rampingGold}`); }
    this.tellTrinkets(p, { type: 'badge', badge: p.badge });
    for (const f of p.festival.filter(x => x.badge === p.badge)) {
      p.festival.splice(p.festival.indexOf(f), 1);
      this.passive(p, 'Dawn');
      this.addCard(p, f.card);
      this.log(p, `Grand Festival: got ${f.card}`);
    }
    this.assess(p);
    return ok;
  }

  move(pid: number, from: number, to: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    if (from < 0 || from >= p.board.length) return fail('Bad position');
    const [u] = p.board.splice(from, 1);
    p.board.splice(Math.max(0, Math.min(to, p.board.length)), 0, u);
    return ok;
  }

  /** Plays a card from the hand: a Pokémon to the board, an item, a Gem, a TM or a Present. */
  play(pid: number, handIdx: number, args: PlayArgs = {}): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const h = p.hand[handIdx], pair = h && 'pair' in h ? h.pair : undefined;
    const r = this.playCard(p, handIdx, args);
    if (r.ok && pair !== undefined) this.dropPair(p, pair);
    this.assess(p); // The card played may have made room.
    return r;
  }

  private playCard(p: Player, handIdx: number, args: PlayArgs): Result {
    const h = p.hand[handIdx]; if (!h) return fail('No such card');
    if (h.kind === 'site') return fail(`The Excavation Site opens in ${h.left} turn${h.left === 1 ? '' : 's'}`);
    if (h.kind === 'unit' && h.boxed) return fail(`${h.unit.card} is Boxed until turn ${h.boxed}`);
    if (h.kind === 'unit') return this.playUnit(p, handIdx, args);
    if (h.kind === 'gem') {
      if (args.mart !== undefined) {
        const s = this.martSlot(p, args.mart);
        if (!s) return fail('No such Mart Pokémon');
        p.hand.splice(handIdx, 1);
        this.withMart(s, u => { this.cast(p, 1, () => this.useGem(p, u)); this.castOn(p, u, 1); });
        this.emit(p, { type: 'played', badge: 0 });
        return ok;
      }
      const t = this.findUnit(p, args.target) ?? this.rng.pick(p.board);
      if (!t) return fail('No Pokémon to use the Gem on');
      p.hand.splice(handIdx, 1);
      const times = this.castTimes(p, t);
      this.cast(p, times, () => this.useGem(p, t));
      this.castOn(p, t, times);
      this.emit(p, { type: 'played', badge: 0 });
      return ok;
    }
    if (h.kind === 'move') return this.useMove(p, handIdx, args);
    if (h.kind === 'present') return this.openPresent(p, handIdx);
    return this.useItem(p, handIdx, args);
  }

  private openPresent(p: Player, handIdx: number): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'present' }>;
    const options = this.discoverOptions({ badge: h.badge });
    if (!options.length) return fail(`No Badge ${h.badge} Pokémon left to Discover`);
    p.hand.splice(handIdx, 1);
    this.log(p, `Opened a Badge ${h.badge} Present`);
    this.pushDiscover(p, options, `Present: Discover a Badge ${h.badge} Pokémon`);
    this.emit(p, { type: 'played', badge: h.badge });
    return ok;
  }

  /** Magnet Pull: where this card can merge. */
  magnetTargets(p: Player, u: Unit): Unit[] {
    const types = CARD_FX[u.card]?.magnet;
    return types ? p.board.filter(x => x !== u && isType(x.card, ...types)) : [];
  }

  /** Magnet Pull: the card joins a friendly Pokémon, which gains its stats, keywords and text. */
  private magnetMerge(p: Player, handIdx: number, u: Unit, onto: Unit): Result {
    p.hand.splice(handIdx, 1);
    this.countPlay(p, u);
    this.magnetOnto(p, u, onto);
    this.checkEvolutions(p);
    return ok;
  }

  /** The player merges a card that isn't on the field or in the hand onto a friendly Pokémon. */
  private magnetOnto(p: Player, u: Unit, onto: Unit) {
    this.absorb(p, onto, u);
    onto.gems = addGems(onto.gems, u.gems);
    this.returnCopies(u); // At once, as in Battlegrounds since patch 27.0 (user, 2026-12-26).
    this.log(p, `${u.card} merged onto ${onto.card} with Magnet Pull`);
    this.emit(p, { type: 'magnet', unit: u, onto });
  }

  /** What a merged card brings: its stats, keywords and text, and the text of the cards merged onto it. What ends next turn still does. */
  private absorb(p: Player, onto: Unit, u: Unit) {
    this.buffUnit(p, onto, u.atk, u.hp);
    onto.temp.atk += u.temp.atk;
    onto.temp.hp += u.temp.hp;
    for (const k of unitKeywords({ ...u, temp: { atk: 0, hp: 0, kw: [] } })) {
      if (onto.lost) onto.lost = onto.lost.filter(x => x !== k); // It has the keyword again.
      if (!onto.kw.includes(k) && !cardKeywords(onto.card).includes(k)) onto.kw.push(k);
    }
    for (const k of u.temp.kw) if (!unitKeywords(onto).includes(k)) onto.temp.kw.push(k);
    for (const t of u.taught) if (!onto.taught.includes(t)) onto.taught.push(t);
    onto.magnets = [...(onto.magnets ?? []), ...textsOf(u).map(({ card, shiny }) => ({ card, shiny }))];
  }

  /** Discover a card that can merge onto this Pokémon; the one picked does. It goes to the hand if the Pokémon has left the field. */
  private discoverMagnet(p: Player, onto: Unit, title: string) {
    const names = this.discoverCands({ magnet: true, maxBadge: p.badge }).filter(n => isType(onto.card, ...CARD_FX[n].magnet!));
    this.pushDiscover(p, this.rng.sample(names, 3), title, undefined, name => {
      const u = this.freshUnit(p, name);
      if (p.board.includes(onto)) this.magnetOnto(p, u, onto);
      else this.addToHand(p, { kind: 'unit', unit: u });
    });
  }

  /** A Pokémon left the hand to be played or merged. Steelix counts the Shiny ones. */
  private countPlay(p: Player, u: Unit) {
    p.stats.plays++;
    if (u.shiny) p.counters.shinyPlayed = (p.counters.shinyPlayed ?? 0) + 1;
  }

  private playUnit(p: Player, handIdx: number, args: PlayArgs): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'unit' }>;
    const u = h.unit;
    const onto = args.target !== undefined ? this.magnetTargets(p, u).find(x => x.uid === args.target) : undefined;
    if (onto) return this.magnetMerge(p, handIdx, u, onto);
    if (p.board.length >= RULES.boardSize) return fail('Field is full');
    p.hand.splice(handIdx, 1);
    const pos = Math.max(0, Math.min(args.pos ?? p.board.length, p.board.length));
    p.board.splice(pos, 0, u);
    this.countSummon(p, u);
    this.countPlay(p, u);
    this.log(p, `Played ${u.card}`);
    this.args = args;
    this.giveMove(p, u);
    this.emit(p, { type: 'summon', unit: u }); // Playing a Pokémon summons it, as in Battlegrounds, before its Debut.
    try {
      this.runTrigger(p, u, 'debut');
      if (!p.alive) return ok;
      this.runTrigger(p, u, 'chooseOne');
    } finally {
      this.args = {};
    }
    // Spell Tag: a Pokémon it found is knocked out if you play it the turn you got it.
    if (u.prog.doomed === this.turn && p.board.includes(u)) { delete u.prog.doomed; this.knockOut(p, u); }
    this.emit(p, { type: 'play', unit: u });
    this.emit(p, { type: 'played', badge: card(u.card).badge, uid: u.uid });
    if (p.skill === 'Erika' && isType(u.card, 'Grass')) {
      p.counters.grassPlayed = (p.counters.grassPlayed ?? 0) + 1;
      if (!this.overgrowth(p) && p.badge < 6) {
        this.passive(p, 'Erika');
        p.badgeCost = Math.max(0, p.badgeCost - RULES.overgrowthDiscount);
        this.log(p, `Overgrowth: your next badge costs ₽${RULES.overgrowthDiscount} less`);
      }
    }
    this.checkEvolutions(p);
    return ok;
  }

  // ───────────────────────── TMs ─────────────────────────
  /** Puts a Pokémon's TM in the hand, if it has one and there is room. */
  giveMove(p: Player, u: Unit) {
    if (CARD_FX[u.card]?.move) this.addToHand(p, { kind: 'move', from: u.card, m: u.shiny ? 2 : 1, lvl: u.prog.lvl ?? 0, id: this.newId() });
  }

  /** Wailmer: the first TM used on it each turn is permanent (the first 2 on a Shiny). */
  keepsMoves(p: Player, u: Unit): boolean {
    return u.card === 'Wailmer' && (p.turn[`wailmer${u.uid}`] ?? 0) < (u.shiny ? 2 : 1);
  }

  /** How often a card from the hand is cast: Oranguru repeats it on a friendly Pokémon, not on one in the Mart, and Corviknight a Feather. */
  private castTimes(p: Player, target?: Unit, feather = false) {
    return 1 + this.extraTimes(p, ...(target && p.board.includes(target) ? ['use' as const] : []), ...(feather ? ['feather' as const] : []));
  }

  /** Runs a card from the hand `times` times (Oranguru). Each is a use of its own for Water's count, which the next one already sees. */
  private cast(p: Player, times: number, run: () => void) {
    for (let i = 0; i < times; i++) { run(); this.countUse(p); }
  }
  private countUse(p: Player) { p.counters.used = (p.counters.used ?? 0) + 1; this.tellTrinkets(p, { type: 'used' }); }

  /** A card from the hand was used on a Pokémon, `times` times: a friendly one sets off Feraligatr each time. */
  private castOn(p: Player, target: Unit | undefined, times: number, item = false) {
    for (let i = 0; i < times && p.alive; i++) {
      if (target && p.board.includes(target)) this.emit(p, { type: 'cast', target, item });
      if (target && (p.board.includes(target) || target === this.martProxy)) this.tellTrinkets(p, { type: 'usedOn', unit: target });
    }
  }

  private useMove(p: Player, handIdx: number, args: PlayArgs): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'move' }>;
    const mv = CARD_FX[h.from].move!;
    // Manaphy's TM goes only on a Mart Pokémon: the chosen one, else a random one.
    const mart = mv.mart && args.mart === undefined ? this.rng.pick(p.shop.filter((s): s is ShopSlot => !!s))?.id : args.mart;
    if (mv.mart && mart === undefined) return fail('No Mart Pokémon to use the TM on');
    if (mart !== undefined) {
      const s = mv.aimed ? this.martSlot(p, mart) : undefined;
      if (!s) return fail('That TM can\'t be used on the Mart');
      return this.withMart(s, u => this.useMoveOn(p, handIdx, h, mv, u));
    }
    const t = mv.aimed ? this.findUnit(p, args.target) ?? this.rng.pick(p.board) : undefined;
    if (mv.aimed && !t) return fail('No Pokémon to use the TM on');
    return this.useMoveOn(p, handIdx, h, mv, t);
  }

  private useMoveOn(p: Player, handIdx: number, h: Extract<HandCard, { kind: 'move' }>, mv: NonNullable<(typeof CARD_FX)[string]['move']>, t: Unit | undefined): Result {
    p.hand.splice(handIdx, 1);
    this.log(p, `Used ${mv.name}${t ? ` on ${t.card}` : ''}`);
    const keep = !!t && this.keepsMoves(p, t);
    if (keep) p.turn[`wailmer${t!.uid}`] = (p.turn[`wailmer${t!.uid}`] ?? 0) + 1;
    this.keepMove = keep;
    const times = this.castTimes(p, t);
    try {
      const c = this.ctx(p, t ?? p.board[0] ?? this.newUnit(h.from), 1);
      // A TM's choice comes from the card that taught it, not the Pokémon it runs on.
      c.choose = this.asker(p, h.from);
      this.cast(p, times, () => mv.apply(c, t, h.m, h.lvl ?? 0));
    } finally {
      this.keepMove = false;
    }
    // Wailord: once per turn, a TM used on it comes back (2 copies on a Shiny, as golden).
    if (t?.card === 'Wailord' && !p.turn[`wailord${t.uid}`]) {
      p.turn[`wailord${t.uid}`] = 1;
      for (let i = 0; i < (t.shiny ? 2 : 1); i++) this.addToHand(p, { kind: 'move', from: h.from, m: h.m, lvl: h.lvl, id: this.newId() });
    }
    p.turn.moves = (p.turn.moves ?? 0) + 1;
    this.castOn(p, t, times);
    for (let i = 0; i < times && p.alive; i++) this.emit(p, { type: 'moveUsed' });
    this.emit(p, { type: 'played', badge: 0 });
    this.checkEvolutions(p);
    return ok;
  }
  /** While a TM's stats last (Wailmer). */
  keepMove = false;

  /** Takes off what lasted only until this turn. */
  private endTemp(u: Unit) {
    u.atk = Math.max(0, u.atk - u.temp.atk);
    u.hp = Math.max(1, u.hp - u.temp.hp);
    u.temp = { atk: 0, hp: 0, kw: [] };
  }

  // ───────────────────────── items ─────────────────────────
  /** An item left the hand for its effect. Evolution items count too. */
  private noteItem(p: Player, target?: Unit, times = 1) {
    p.turn.items = (p.turn.items ?? 0) + 1;
    p.turn.martUsed = (p.turn.martUsed ?? 0) + times; // Raikou counts every use, Corviknight's repeats too.
    p.counters.martUsed = (p.counters.martUsed ?? 0) + times; // Rabsca: this game.
    this.castOn(p, target, times, true);
    for (let i = 0; i < times && p.alive; i++) this.emit(p, { type: 'itemUsed' });
  }

  /** The effect context for an item: its stats get the player's extra, and double on a targeted Druddigon. */
  /** Puts a Choose One to the player. `uid` is the Pokémon that asks, if one does. */
  private asker(p: Player, from: string, uid?: number): Ctx['choose'] {
    return (title, options, then) => { p.pending.push({ kind: 'option', title, card: from, uid, options: options.map(o => o.text), art: options.map(o => o.art), resolve: then }); };
  }

  private itemCtx(p: Player, pseudo: Unit): Ctx {
    const c = this.ctx(p, pseudo, 1), plain = { buff: c.buff, buffShop: c.buffShop, martBuff: c.martBuff, shopBuff: c.shopBuff, deity: c.deity };
    const [a, h] = itemExtra(p);
    c.buff = (us, atk, hp) => plain.buff(us, atk + a, hp + h);
    c.buffShop = (types, atk, hp) => plain.buffShop(types, atk + a, hp + h);
    c.martBuff = (atk, hp) => plain.martBuff(atk + a, hp + h);
    c.shopBuff = (atk, hp) => plain.shopBuff(atk + a, hp + h);
    c.deity = (atk, hp) => plain.deity(atk + a, hp + h);
    return c;
  }

  /** Mart items the player could find: not the ones only Pokémon give, at their badge or lower (exactly it with `exact`), neutral or gated to a type in the lobby. */
  martItems(p: Player, stats = false, exact: boolean | number = false): string[] {
    const at = exact === true ? p.badge : exact;
    return ITEMS.filter(i => (i.kind === 'Neutral' || i.kind === 'Type') && (at !== false ? i.badge === at : i.badge <= p.badge)
      && (!i.type || this.rotation.includes(i.type)) && (!stats || ITEM_FX[i.name]?.stats)).map(i => i.name);
  }

  /** `badge`: only items of exactly this badge. `cost`: only items of this price (Dipplin). */
  randomItem(p: Player, n: number, stats = false, badge?: number, cost?: number) {
    const pool = this.martItems(p, stats, badge ?? false).filter(x => cost === undefined || item(x).cost === cost);
    for (let i = 0; i < n && pool.length; i++) this.addToHand(p, { kind: 'item', item: this.rng.pick(pool)!, id: this.newId() });
  }

  /** A random Pokémon from the pool: of a type, or by filter; at the player's badge or lower unless a badge is given. */
  randomPokemon(p: Player, f: PType | Filter): string | undefined {
    const filter: Filter = typeof f === 'string' ? { types: [f] } : f;
    if (p.hand.length >= RULES.handSize && !filter.names?.every(n => FOSSILS.includes(n))) return undefined;
    const [name] = this.discoverOptions({ ...filter, maxBadge: filter.maxBadge ?? (filter.badge === undefined ? p.badge : undefined) }, 1);
    if (name) this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, name) });
    return name;
  }

  // ───────────────────────── items ─────────────────────────
  /** The Mart Pokémon an item, TM or Gem is being used on, as a Unit (see withMart). */
  martProxy?: Unit;

  martSlot(p: Player, id: number): ShopSlot | undefined {
    return p.shop.find((s): s is ShopSlot => !!s && s.id === id);
  }

  /** Runs `fn` on a Mart Pokémon as if it were a Unit, then writes what changed back to its slot. */
  withMart<T>(s: ShopSlot, fn: (u: Unit) => T): T {
    s.uid ??= this.newUid();
    const u = this.newUnit(s.card, { bonus: [s.atk, s.hp] });
    u.uid = s.uid;
    u.kw = [...(s.kw ?? [])];
    if (s.lost) u.lost = [...s.lost];
    u.taught = [...(s.taught ?? [])];
    if (s.temp) u.temp = { ...s.temp, kw: [...s.temp.kw] };
    u.gems = s.gems;
    const outer = this.martProxy, was = [s.atk, s.hp];
    this.martProxy = u;
    try {
      return fn(u);
    } finally {
      this.martProxy = outer;
      const [a, h] = baseStats(u.card, false);
      s.card = u.card;
      // A buff to the whole Mart (Nature Power, Pokéblock) went to the slot itself meanwhile: keep it.
      s.atk += u.atk - a - was[0];
      s.hp += u.hp - h - was[1];
      s.kw = u.kw.length ? u.kw : undefined;
      s.lost = u.lost?.length ? u.lost : undefined;
      s.taught = u.taught.length ? u.taught : undefined;
      s.temp = u.temp.atk || u.temp.hp || u.temp.kw.length ? u.temp : undefined;
      s.gems = u.gems;
    }
  }

  /** Buffs a Pokémon by uid wherever it is now: field, hand or Mart (for effects that land later). */
  private buffAnywhere(p: Player, uid: number, atk: number, hp: number) {
    const u = [...p.board, ...this.handUnits(p)].find(x => x.uid === uid);
    if (u) return this.buffUnit(p, u, atk, hp);
    const s = p.shop.find(x => x?.uid === uid);
    if (s) { s.atk += atk; s.hp += hp; }
  }

  private useItem(p: Player, handIdx: number, args: PlayArgs): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'item' }>;
    const def = item(h.item);
    if (def.kind === 'Evolution') return fail('Evolution items are used automatically when you have 2 copies of a Pokémon that uses them');
    const fx = ITEM_FX[h.item];
    if (!fx) return fail('No effect');
    const probe = this.ctx(p, this.pseudoUnit(), 1);
    // `discard` counts the hand without this item.
    if (fx.discard1 && (args.discard == null || !this.canDiscard(p, args.discard + (args.discard >= handIdx ? 1 : 0)))) return fail('Choose a card to discard');
    if (args.mart !== undefined && fx.target) {
      if (!fx.mart) return fail(`${h.item} needs a friendly Pokémon`);
      const s = this.martSlot(p, args.mart);
      if (!s) return fail('No such Mart Pokémon');
      return this.withMart(s, u => (fx.target!(probe, u) ? this.applyItem(p, handIdx, args, u) : fail('Not a valid target')));
    }
    let target: Unit | undefined;
    if (fx.target) {
      const valid = p.board.filter(u => fx.target!(probe, u));
      if (!valid.length) return fail('No valid target');
      target = valid.find(u => u.uid === args.target) ?? this.rng.pick(valid);
    }
    return this.applyItem(p, handIdx, args, target);
  }

  private pseudoUnit(): Unit {
    const u = this.newUnit('Ditto');
    u.uid = -1; u.card = '';
    return u;
  }

  private applyItem(p: Player, handIdx: number, args: PlayArgs, target: Unit | undefined): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'item' }>;
    const fx = ITEM_FX[h.item];
    p.hand.splice(handIdx, 1);
    this.log(p, `Used ${h.item}${target ? ` on ${target.card}${target === this.martProxy ? ' in the Mart' : ''}` : ''}`);
    this.args = { ...args, target: target?.uid };
    // Corviknight repeats Feathers, and each time counts as an item used.
    const times = this.castTimes(p, target, FEATHERS.includes(h.item));
    try {
      if (fx.discard1) this.discard(p, args.discard!);
      this.cast(p, times, () => { target = this.runItem(p, h.item, target); });
    } finally {
      this.args = {};
    }
    if (p.alive) this.noteItem(p, target, times);
    if (!p.alive) return ok;
    this.emit(p, { type: 'played', badge: item(h.item).badge });
    this.checkEvolutions(p);
    return ok;
  }

  /** The player's most common type on their field (ties at random). Ursaluna leaves itself out. */
  mostCommonType(p: Player, except?: Unit | Magnet): PType | undefined {
    const n = this.typeCounts(p, except);
    const top = Math.max(0, ...n.values());
    return this.rng.pick([...n].filter(([, k]) => k === top).map(([t]) => t));
  }

  /** How many Pokémon on their field have each type. */
  private typeCounts(p: Player, except?: Unit | Magnet): Map<PType, number> {
    const n = new Map<PType, number>();
    // A Clay is every type, of which only the lobby's can come out on top.
    for (const u of p.board) if (u !== except) for (const t of card(u.card).clay ? [...this.rotation, ...NEUTRAL_TYPES] : card(u.card).types) n.set(t, (n.get(t) ?? 0) + 1);
    return n;
  }

  /** What one item does. Metronome calls it for the items it rolls. Returns its target, which Rare Candy turns into another Pokémon. */
  private runItem(p: Player, name: string, target: Unit | undefined): Unit | undefined {
    if (target && target !== this.martProxy && !p.board.includes(target)) return target; // An earlier cast took it off the field (Baton Pass).
    const fx = ITEM_FX[name];
    const c = this.itemCtx(p, this.pseudoUnit());
    c.choose = this.asker(p, name);
    const [ba, bh] = itemExtra(p);
    const types = target ? card(target.card).types : [];
    switch (name) {
      case 'Lure Ball': {
        const got = this.takeRandom(p, 'Lure Ball');
        if (got) this.onTake?.(p, got.s, got.to, 'Lure Ball');
        break;
      }
      case 'Friend Ball': {
        const names = this.lobbyCards().filter(n => n !== target!.card && isType(n, ...types));
        if (names.length) c.randomPokemon({ names });
        break;
      }
      case 'X Speed': p.prank.push({ item: 'X Speed', atk: 2 + ba, hp: 1 + bh }); break;
      case 'Thick Club': p.prank.push({ item: 'Thick Club', atk: 0, hp: 0 }); break;
      case 'False Swipe': p.prank.push({ item: 'False Swipe', atk: 0, hp: 0 }); break;
      case 'Great Ball': {
        const options = this.discoverOptions({ badge: p.badge });
        this.pushDiscover(p, options, 'Great Ball: Discover a Pokémon of your badge. It\'s Boxed until your next turn.', undefined, n => {
          this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, n), boxed: this.turn + 1 });
        });
        break;
      }
      case 'Careful Mint':
        c.buff(target, 2, 3);
        p.later.push({ kind: 'mint', uid: target!.uid, atk: 4 + ba, hp: 6 + bh });
        break;
      case 'Escape Rope': {
        const n = this.rng.pick(p.lastOpponentBoard);
        if (n) this.addToHand(p, { kind: 'unit', unit: this.newUnit(plainCopy(n)) });
        break;
      }
      case 'Clever Feather': {
        const t = this.mostCommonType(p);
        if (t) c.randomPokemon({ types: [t] });
        break;
      }
      case 'Scope Lens': {
        const t = this.mostCommonType(p);
        if (t) this.discover(p, 'pokemon', { types: [t] }, `Scope Lens: Discover a ${t} Pokémon`);
        break;
      }
      case 'Pay Day': p.later.push({ kind: 'payDay' }); break;
      case 'Big Malasada': {
        const kws = new Set(p.board.flatMap(u => unitKeywords(u)));
        for (let i = 0; i <= kws.size; i++) c.buff(target, 1, 1);
        break;
      }
      case 'Quick Claw':
        c.choose('Quick Claw', [
          { text: 'Give your Pokémon +2/+2', art: { of: 'field', stats: [2, 2] } },
          { text: 'At the start of your next turn, give your Pokémon +2/+2 twice', art: { of: 'field', stats: [2, 2], times: 2, later: true } },
        ], i => {
          if (i) p.later.push({ kind: 'quickClaw', atk: 2 + ba, hp: 2 + bh });
          else c.buff(c.friends(), 2, 2);
        });
        break;
      case 'Poké Toy': {
        const u = target!;
        c.buff(u, 1, 2);
        if (unitKeywords(u).includes('taunt')) {
          u.kw = u.kw.filter(k => k !== 'taunt');
          u.temp.kw = u.temp.kw.filter(k => k !== 'taunt');
          if (unitKeywords(u).includes('taunt')) u.lost = [...(u.lost ?? []), 'taunt'];
        } else {
          if (u.lost) u.lost = u.lost.filter(k => k !== 'taunt');
          if (!unitKeywords(u).includes('taunt')) u.kw.push('taunt');
        }
        break;
      }
      case 'Electric Memory': {
        const n = c.randomPokemon({ types: ['Electric'] });
        if (n) this.addToHand(p, { kind: 'unit', unit: (this.pool[n] ?? 0) > 0 ? this.freshUnit(p, n) : this.newUnit(n) });
        break;
      }
      case 'Pokéblock':
        p.typeMart.push({ types, atk: 3 + ba, hp: 3 + bh });
        this.buffShop(p, types, 3 + ba, 3 + bh);
        break;
      case 'Expert Belt': {
        const u = target!;
        for (let i = 0; i < 3; i++) this.useGem(p, u);
        // In the Mart, its neighbours are the Pokémon beside it as the row stands now.
        const row = p.shop.filter((s): s is ShopSlot => !!s), at = row.findIndex(s => s.uid === u.uid);
        const inMart = u === this.martProxy && at >= 0;
        const near: (Unit | ShopSlot)[] = inMart ? [row[at - 1], row[at + 1]].filter(Boolean) : c.adjacent(u) as Unit[];
        for (const n of near) {
          if (!n.gems) continue;
          // What those Gems gave, not what a Gem gives now, and never more than it still has. A slot's stats are on top of its card's.
          const [a, h] = inMart ? [card(n.card).atk + n.atk, card(n.card).hp + n.hp] : [n.atk, n.hp];
          const took = { n: n.gems.n, atk: Math.min(n.gems.atk, a), hp: Math.min(n.gems.hp, h - 1) };
          this.onGemsMoved?.(p, n, inMart ? row[at] : u, took.n);
          n.atk -= took.atk; n.hp -= took.hp;
          this.buffUnit(p, u, took.atk, took.hp);
          n.gems = undefined;
          u.gems = addGems(u.gems, took);
        }
        break;
      }
      case 'Jungle Healing': p.healing.push([10 + ba, 10 + bh]); break;
      case 'Silver Powder': this.applyTypeBuff(p, 'Bug', 2 + ba, 2 + bh); break;
      case 'Spell Tag': {
        const options = this.discoverOptions({ types: ['Dark'], maxBadge: p.badge });
        this.pushDiscover(p, options, 'Spell Tag: Discover a Dark Pokémon. It\'s knocked out if you play it this turn.', undefined, n => {
          const u = this.freshUnit(p, n);
          u.prog.doomed = this.turn;
          this.addToHand(p, { kind: 'unit', unit: u });
        });
        break;
      }
      case 'Metronome': {
        const probe = this.ctx(p, this.pseudoUnit(), 1);
        const pool = this.martItems(p).filter(n => n !== 'Metronome');
        for (let k = 0; k < 2; k++) {
          const n = this.rng.pick(pool);
          if (!n) break;
          const f = ITEM_FX[n];
          let t: Unit | undefined;
          if (f.target) {
            const onIt = !!target && f.target(probe, target) && (target === this.martProxy ? f.mart : p.board.includes(target));
            t = onIt ? target : this.rng.pick(p.board.filter(u => f.target!(probe, u)));
            if (!t) continue;
          }
          this.log(p, `Metronome used ${n}${t ? ` on ${t.card}` : ''}`);
          const now = this.runItem(p, n, t);
          if (t && t === target) target = now;
        }
        break;
      }
      case 'Max Repel': p.armor = 5; break;
      case 'Mystery Gift':
        c.choose('Mystery Gift', [{ text: 'Discover a Pokémon of your badge', art: { of: 'pokemon' } }, { text: 'Discover a Mart item of your badge', art: { of: 'items' } }], i => {
          if (!i) return this.discover(p, 'pokemon', { badge: p.badge }, 'Mystery Gift: Discover a Pokémon');
          // Never itself (Mystery Gift is Badge 5, so at Badge 5 it would be one of its own options).
          const names = this.martItems(p, false, true).filter(n => n !== 'Mystery Gift');
          this.discover(p, 'item', { names: names.length ? names : this.martItems(p), not: ['Mystery Gift'] }, 'Mystery Gift: Discover a Mart item');
        });
        break;
      case 'Baton Pass': {
        const u = target!;
        const [a, hp] = [u.atk, u.hp];
        this.sellUnit(p, u);
        const to = this.rng.pick(p.board);
        if (to) this.buffUnit(p, to, a, hp);
        break;
      }
      case 'Dusk Ball': this.discoverByTrigger(p, 'aftermath', 'Dusk Ball: Discover an Aftermath Pokémon'); break;
      case 'Premier Ball': this.discoverByTrigger(p, 'debut', 'Premier Ball: Discover a Debut Pokémon'); break;
      case 'Enigma Berry': {
        const uid = target!.uid;
        c.choose('Enigma Berry', [{ text: 'Give it +6/+6 twice', art: { of: 'target', uid, stats: [6, 6], times: 2 } }, { text: 'Give your Pokémon +2/+2', art: { of: 'field', stats: [2, 2] } }], i => {
          if (i) c.buff(c.friends(), 2, 2);
          else this.buffAnywhere(p, uid, 2 * (6 + ba), 2 * (6 + bh));
        });
        break;
      }
      case 'Rare Candy': target = this.rareCandy(p, target!); break;
      case 'Itemfinder': {
        this.itemMart(p, 'Itemfinder'); // Never itself.
        break;
      }
      case 'Ability Capsule': {
        const options = this.skillOptions(p);
        if (!options.length) break;
        p.pending.push({
          kind: 'option', title: 'Ability Capsule: pick a new trainer skill', card: '',
          options: options.map(t => `${t.skill} (${t.name}): ${t.text}`),
          resolve: i => { const t = options[i] ?? options[0]; p.skill = t.name; p.counters.skillSince = this.turn; if (p.skill === 'Hapu') this.nextTrial(p); this.log(p, `Ability Capsule: now uses ${t.skill}`); },
        });
        break;
      }
      case 'Shiny Charm': this.makeShiny(p, target!); break;
      case 'Poké Flute': this.refreshWith(p, types); break;
      default:
        fx.use(c, target);
    }
    return target;
  }

  /** Shiny Charm and Emma's Solve the Case: the Pokémon turns Shiny where it stands, with no Present. */
  makeShiny(p: Player, u: Unit) {
    if (u.shiny) return; // Cast twice: it already is.
    // Its card buff doubles too (Alolan Rattata, Durant).
    const [a, hp] = baseStats(u.card, false), had = this.lastingOf(p, u);
    u.shiny = true;
    delete p.turn[`activated${u.uid}`]; // A Shiny can Activate again (user).
    this.onShiny?.(p, u);
    const now = this.lastingOf(p, u);
    u.atk += a + now[0] - had[0];
    u.hp += hp + now[1] - had[1];
    this.emit(p, { type: 'shiny', unit: u });
  }

  /** A Unit for a Mart slot, with what was used on it. */
  private slotUnit(s: ShopSlot): Unit {
    const u = this.newUnit(s.card, { bonus: [s.atk, s.hp], copies: { [s.card]: 1 } });
    if (s.kw) u.kw = [...s.kw];
    if (s.lost) u.lost = [...s.lost];
    if (s.taught) u.taught = [...s.taught];
    if (s.temp) u.temp = { ...s.temp, kw: [...s.temp.kw] };
    u.gems = s.gems;
    if (s.uid !== undefined) u.uid = s.uid;
    return u;
  }

  private discoverByTrigger(p: Player, kind: TriggerKind, title: string) {
    const names = this.lobbyCards().filter(n => CARD_FX[n]?.[kind]);
    this.discover(p, 'pokemon', { names }, title);
  }

  /** Pokémon of a type have +X/+Y wherever they are, now and for the rest of the game (Silver Powder). */
  applyTypeBuff(p: Player, type: PType, a: number, h: number) {
    if (type === 'Dark') return this.applyDarkBuff(p, a, h);
    const had = p.typeBuff[type] ?? [0, 0];
    p.typeBuff = { ...p.typeBuff, [type]: [had[0] + a, had[1] + h] };
    for (const u of [...p.board, ...this.handUnits(p)]) if (isType(u.card, type)) { u.atk += a; u.hp += h; }
    for (const s of p.shop) if (s && isType(s.card, type)) { s.atk += a; s.hp += h; }
  }

  /** Rare Candy: a random Pokémon of the next badge up, with the same stats. Returns what it is now. */
  private rareCandy(p: Player, u: Unit): Unit {
    // One badge up; a Badge 6 Pokémon becomes a different Badge 6 one.
    const b = Math.min(card(u.card).badge + 1, 6);
    const options = this.lobbyCards().filter(n => card(n).badge === b && n !== u.card && !card(n).fossil && (this.pool[n] ?? 0) > 0);
    const n = this.rng.pick(options);
    if (!n) return u;
    this.log(p, `Rare Candy turned ${u.card} into ${n}`);
    this.pool[n]--;
    if (u === this.martProxy) {
      // withMart writes the new card back to the slot.
      this.unpool(u.card);
      u.card = n;
      u.prog = {};
      return u;
    }
    this.returnCopies(u);
    const nu: Unit = { ...u, uid: this.newUid(), card: n, copies: { [n]: 1 }, prog: {}, done: {} };
    const i = p.board.indexOf(u);
    if (i >= 0) p.board[i] = nu;
    else { const h = p.hand.find(x => x.kind === 'unit' && x.unit === u); if (h?.kind === 'unit') h.unit = nu; }
    this.onEvolve?.(p, { from: [u], item: 'Rare Candy', to: nu, present: null });
    return nu;
  }

  /** Ability Capsule's offer: 3 active or passive skills of other trainers whose type is in the lobby, or neutral. */
  private skillOptions(p: Player) {
    const cands = TRAINERS.filter(t => t.mvp && t.name !== p.skill && t.kind !== 'start' && (!t.type || this.rotation.includes(t.type)));
    return this.rng.sample(cands, 3);
  }

  /** Buffs the player's own Deity, for the rest of the game. */
  growDeity(p: Player, atk: number, hp: number) {
    if (p.deity) p.deity = [p.deity[0] + atk, p.deity[1] + hp];
  }

  /** 2 random cards linked to each other: playing one discards the other. A lone one, with no room for both, is an ordinary card. A Shiny's `n` is 2: of 4 cards, 2 can be played. */
  getPair(p: Player, kind: 'pokemon' | 'item', f: Filter = {}, n = 1) {
    const got: HandCard[] = [];
    for (let i = 0; i < 2 * n; i++) {
      const at = p.hand.length;
      if (kind === 'pokemon') this.randomPokemon(p, f); else this.randomItem(p, 1, false, f.badge);
      if (p.hand.length > at) got.push(p.hand[at]); // What answers it lands after it.
    }
    if (got.length < 2) return;
    const pair = this.newId();
    for (const h of got) if (h.kind === 'unit' || h.kind === 'item') { h.pair = pair; h.picks = n; }
  }
  /** The cards linked to one in the hand: playing `picks` of them, itself included, discards the rest. Nothing once every one that is left can be played. */
  linkedTo(p: Player, h: HandCard): { cards: HandCard[]; picks: number } | undefined {
    const picks = ('picks' in h && h.picks) || 1;
    const cards = 'pair' in h && h.pair !== undefined ? p.hand.filter(x => x !== h && 'pair' in x && x.pair === h.pair) : [];
    return cards.length < picks ? undefined : { cards, picks };
  }
  /** One of some linked cards was played: once enough of them were, the others still in the hand are discarded. */
  private dropPair(p: Player, pair: number) {
    const rest = p.hand.filter((x): x is Extract<HandCard, { pair?: number }> => 'pair' in x && x.pair === pair);
    if (!rest.length || !p.alive) return;
    if (rest[0].picks! > 1) { for (const h of rest) h.picks!--; return; }
    for (const h of rest) { const i = p.hand.indexOf(h); if (i >= 0 && p.alive) this.discard(p, i); }
    this.checkEvolutions(p);
  }

  /** How many cards the Activate now running discarded. */
  private discarded = 0;
  /** The hand indexes a discard takes: the card, and with `near` the ones on both sides that can go. */
  discardSet(p: Player, i: number, near: boolean): number[] {
    return (near ? [i - 1, i, i + 1] : [i]).filter(j => this.canDiscard(p, j));
  }
  /** Discards a card to pay for an effect, left to right with its neighbours. Returns how many went. */
  private discardFor(p: Player, handIdx: number, near: boolean): number {
    // By the card, not its place: what a discard sets off can move the rest.
    const cards = this.discardSet(p, handIdx, near).map(i => p.hand[i]);
    let n = 0;
    for (const h of cards) {
      const i = p.hand.indexOf(h);
      if (i >= 0 && p.alive) { this.discard(p, i); n++; }
    }
    return n;
  }

  /** Discards from the hand. */
  discard(p: Player, handIdx: number) {
    const [h] = p.hand.splice(handIdx, 1);
    if (!h) return;
    this.onDiscard?.(p, h);
    p.counters.discards = (p.counters.discards ?? 0) + 1;
    if (h.kind === 'unit') {
      this.log(p, `Discarded ${h.unit.card}`);
      this.runTrigger(p, h.unit, 'teleport');
      this.returnCopies(h.unit);
      this.emit(p, { type: 'discard', unit: h.unit });
    } else {
      if (h.kind === 'item') ITEM_FX[h.item]?.discarded?.(this.itemCtx(p, this.pseudoUnit()));
      this.log(p, `Discarded ${h.kind === 'gem' ? 'a Gem' : h.kind === 'present' ? 'a Present' : h.kind === 'move' ? CARD_FX[h.from].move!.name : h.kind === 'item' ? h.item : 'an Excavation Site'}`);
      this.emit(p, { type: 'discard', unit: null });
    }
  }

  useGem(p: Player, t: Unit, fromLucario = false) {
    if (!p.board.includes(t) && t !== this.martProxy) return;
    const [a, h] = gemStats(p.gemBonus);
    this.buffUnit(p, t, a, h);
    t.gems = addGems(t.gems, { n: 1, atk: a, hp: h });
    p.stats.gemsUsed++;
    this.emit(p, { type: 'gemUsed', target: t, fromLucario });
  }

  /** Recoil damage, armor first. With a negator on the board it is undone, but it still counts as taken. */
  recoil(p: Player, n: number) {
    if (!p.alive) return;
    const undone = p.board.some(u => CARD_FX[u.card]?.negates);
    this.onRecoil?.(p, n, undone);
    if (!undone) this.damage(p, n);
    p.stats.recoilTaken += n;
    this.emit(p, { type: 'recoil', amount: n });
    // Recoil can be lethal, and it eliminates you on the spot (decided).
    if (p.hp <= 0) {
      this.log(p, 'Knocked out by Recoil');
      this.eliminate(p);
      this.checkOver();
    }
  }

  /** The Mart slot with the most HP, or -1. */
  mostHpSlot(p: Player): number {
    const hp = (s: ShopSlot | null) => (s ? card(s.card).hp + s.hp : -1);
    const i = p.shop.reduce((best, s, j) => (hp(s) > hp(p.shop[best]) ? j : best), 0);
    return p.shop[i] ? i : -1;
  }

  /** Incinerates the Mart Pokémon with the most HP, without asking. */
  incinerateMostHp(p: Player, into: Unit, mult = 1) {
    const i = this.mostHpSlot(p);
    if (i >= 0) this.incinerate(p, into, i, mult);
  }

  /** Incinerates a random Mart Pokémon. */
  incinerateRandom(p: Player, into: Unit, mult = 1) {
    const full = p.shop.map((s, i) => (s ? i : -1)).filter(i => i >= 0);
    const i = this.rng.pick(full);
    if (i !== undefined) this.incinerate(p, into, i, mult);
  }

  /**
   * Knocks out a friendly Pokémon outside combat, in the same order as in combat: it leaves the field, its
   * Aftermath goes off (what it summons takes its place), the others react, and then Sturdy brings it back,
   * if there is still room. Without Sturdy it leaves the game.
   */
  knockOut(p: Player, u: Unit) {
    const i = p.board.indexOf(u);
    if (i < 0) return;
    this.log(p, `${u.card} was knocked out`);
    this.onKnockOut?.(p, u);
    const sturdy = unitKeywords(u).includes('revive'), had = this.darkFor(p, u.card, u.shiny);
    this.rightOf.set(u, p.board.slice(i + 1));
    p.board.splice(i, 1);
    this.runTrigger(p, u, 'aftermath');
    this.emit(p, { type: 'faint', unit: u });
    const b = CARD_FX[u.card]?.koBuff;
    if (b) this.applyCardBuff(p, u.card, b[0], b[1]);
    if (!sturdy || p.board.length >= RULES.boardSize) {
      if (sturdy) this.log(p, `No room for ${u.card} to come back`);
      return this.returnCopies(u);
    }
    // Lasting buffs reach every Pokémon of yours wherever it is, so also one that was away for them. Its HP is set to 1.
    u.atk += this.darkFor(p, u.card, u.shiny)[0] - had[0];
    p.board.splice(this.spotBy(p, u), 0, u);
    this.onEnter?.(p, u, u);
    this.sturdyBack(p, u);
  }

  /** What stood to the right of a Pokémon when it was knocked out. */
  private rightOf = new WeakMap<Unit, Unit[]>();
  /** Where a knocked-out Pokémon stood, or the place after one still on the field. */
  private spotBy(p: Player, u: Unit): number {
    const i = p.board.indexOf(u);
    if (i >= 0) return i + 1;
    const right = this.rightOf.get(u) ?? [], j = p.board.findIndex(x => right.includes(x));
    return j < 0 ? p.board.length : j;
  }

  /** A summon outside combat: it stays on the field. A Shiny's are Shiny, with its bonus doubled, unless `plain`; `set` fixes its stats. `source`: whether the card whose text summons is Shiny. */
  private summon(p: Player, by: Unit, name: string, o: SummonOpts = {}, source = by.shiny): Unit | undefined {
    if (p.board.length >= RULES.boardSize) { this.emit(p, { type: 'summonFull' }); return undefined; }
    const shiny = source && !o.plain, k = shiny ? 2 : 1, [a, h] = this.darkFor(p, name, shiny);
    const u = this.newUnit(name, { shiny, copies: this.takeCopy(name), bonus: [a + (o.atk ?? 0) * k, h + (o.hp ?? 0) * k] });
    if (o.set) [u.atk, u.hp] = o.set;
    u.kw.push(...(o.kw ?? []));
    p.board.splice(this.spotBy(p, by), 0, u);
    this.countSummon(p, u);
    this.log(p, `${by.card} summoned ${name}`);
    this.onEnter?.(p, u, by);
    this.emit(p, { type: 'summon', unit: u });
    return u;
  }

  private sturdyBack(p: Player, u: Unit) {
    u.hp = 1;
    if (u.gems) u.gems = { ...u.gems, hp: 0 }; // The HP its Gems gave is gone.
    u.temp.hp = 0;
    u.temp.kw = u.temp.kw.filter(k => k !== 'revive');
    u.kw = u.kw.filter(k => k !== 'revive');
    if (unitKeywords(u).includes('revive')) (u.lost ??= []).push('revive'); // The card's own Sturdy.
    this.log(p, `${u.card} hangs on with Sturdy`);
    this.emit(p, { type: 'revived', unit: u });
  }

  /** Asks for a shop Pokémon to incinerate. `null` takes the one with the most stats. */
  askIncinerate(p: Player, into: Unit, mult = 1) {
    if (!p.shop.some(Boolean)) return;
    p.pending.push({ kind: 'incinerate', title: `${into.card}: choose a Pokémon in the Mart to Incinerate.`, uid: into.uid, resolve: i => this.incinerate(p, into, i, mult) });
  }

  /** `mult`: a Shiny Incinerates for double the stats (golden Consume). */
  private incinerate(p: Player, into: Unit, slot: number | null, mult = 1) {
    const stat = (s: ShopSlot) => { const c = card(s.card); return [c.atk + s.atk, c.hp + s.hp] as [number, number]; };
    const total = (s: ShopSlot | null) => (s ? stat(s)[0] + stat(s)[1] : -1);
    const i = slot !== null && p.shop[slot] ? slot : p.shop.reduce((best, s, j) => (total(s) > total(p.shop[best]) ? j : best), 0);
    const s = p.shop[i];
    if (!s || !p.board.includes(into)) return;
    const [a, h] = stat(s).map(x => x * mult);
    this.onIncinerate?.(p, s, into);
    p.shop[i] = null;
    this.unpool(s.card);
    this.buffUnit(p, into, a, h);
    this.log(p, `${into.card} incinerated ${s.card} (+${a}/+${h})`);
    this.tellTrinkets(p, { type: 'incinerated', into, kw: [...new Set([...cardKeywords(s.card), ...s.kw ?? [], ...s.temp?.kw ?? []])].filter(k => !s.lost?.includes(k)) });
  }

  buffUnit(p: Player, u: Unit, atk: number, hp: number) {
    u.atk = Math.max(0, u.atk + atk);
    u.hp = Math.max(card(u.card).fossil ? 0 : 1, u.hp + hp); // A fossil in the Mart has no HP of its own.
    const more = atk > 0 && p.board.includes(u) ? CARD_FX[u.card]?.gainAtk : undefined;
    if (more) { this.onReact?.(p, u); this.buffUnit(p, u, 0, more * (u.shiny ? 2 : 1)); }
    if (atk > 0) this.checkReach(p, u);
  }

  /** Bagon: its Training is done once it has 6 Atk on your field out of combat, however it got it (dragon rule 3). */
  checkReach(p: Player, u: Unit) {
    const tr = CARD_FX[u.card]?.training;
    if (!tr?.reach || u.done[tr.key] || !p.board.includes(u)) return;
    u.prog[tr.key] = Math.min(u.atk, tr.goal);
    if (u.atk < tr.goal) return;
    u.done[tr.key] = true;
    this.log(p, `${u.card} completed its Training`);
    this.onTrained?.(p, u, tr.goal - 1, tr.goal);
    tr.reward(this.ctx(p, u, u.shiny ? 2 : 1));
  }

  /** Grass Pokémon in the Mart, now and for the rest of the game. */
  shopBuff(p: Player, atk: number, hp: number) {
    p.shopBuff = [p.shopBuff[0] + atk, p.shopBuff[1] + hp];
    this.buffShop(p, ['Grass'], atk, hp);
  }
  /** Every Pokémon in the Mart, now and for the rest of the game. */
  martBuff(p: Player, atk: number, hp: number) {
    p.martBuff = [p.martBuff[0] + atk, p.martBuff[1] + hp];
    this.buffShop(p, null, atk, hp);
  }
  buffShop(p: Player, types: PType[] | null, atk: number, hp: number) {
    p.counters.martBuffed = 1; // What Mt. Chimney needs to be offered.
    for (const s of p.shop) if (s && (!types || isType(s.card, ...types))) { s.atk += atk; s.hp += hp; }
  }

  /** Every one of this card the player owns, and future ones, have +X/+Y (Alolan Rattata). */
  applyCardBuff(p: Player, name: string, a: number, h: number) {
    const had = p.cardBuff[name] ?? [0, 0];
    p.cardBuff = { ...p.cardBuff, [name]: [had[0] + a, had[1] + h] };
    for (const u of [...p.board, ...this.handUnits(p)]) if (u.card === name) { u.atk += a * (u.shiny ? 2 : 1); u.hp += h * (u.shiny ? 2 : 1); }
    for (const s of p.shop) if (s?.card === name) { s.atk += a; s.hp += h; }
  }

  /**
   * Durant: one was summoned (played, summoned or copied), so every other one has +4/+2 more. It came with the bonus for all
   * the ones before it; a copy of one on the field (`prog.summoned`) has only that one's, so it gets this too.
   */
  private countSummon(p: Player, u: Unit) {
    const b = CARD_FX[u.card]?.summonBuff;
    if (!b) return;
    this.applyCardBuff(p, u.card, b[0], b[1]);
    if (u.prog.summoned) return;
    u.prog.summoned = 1;
    u.atk -= b[0] * (u.shiny ? 2 : 1);
    u.hp -= b[1] * (u.shiny ? 2 : 1);
  }

  applyDarkBuff(p: Player, a: number, h: number) {
    p.darkBuff = [p.darkBuff[0] + a, p.darkBuff[1] + h];
    for (const u of [...p.board, ...this.handUnits(p)]) if (isType(u.card, 'Dark')) { u.atk += a; u.hp += h; }
    for (const s of p.shop) if (s && isType(s.card, 'Dark')) { s.atk += a; s.hp += h; }
  }

  addCard(p: Player, name: string) {
    if (this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, name) })) this.checkEvolutions(p);
  }

  // ───────────────────────── Discover ─────────────────────────
  discoverOptions(f: Filter, n = 3): string[] { return this.rng.sample(this.discoverCands(f), n); }

  /** Every card a Discover with this filter could offer. Draws nothing from the rng, so the UI may ask it at any time. */
  discoverCands(f: Filter): string[] {
    return SHOP_CARDS.filter(c => (this.pool[c.name] ?? 0) > 0
      && (f.badge === undefined || c.badge === f.badge)
      && (f.maxBadge === undefined || c.badge <= f.maxBadge)
      && (f.types === undefined || f.types.some(t => c.types.includes(t)))
      && (f.names === undefined || f.names.includes(c.name))
      && (!f.magnet || !!CARD_FX[c.name]?.magnet)
      && !f.not?.includes(c.name)).map(c => c.name);
  }

  /** With `then`, the choice goes to it instead of the hand. `after` hears of it once it is in the hand. */
  pushDiscover(p: Player, options: string[], title: string, bonus?: [number, number], then?: (name: string) => void, after?: (name: string) => void) {
    if (!options.length) return;
    p.pending.push({
      kind: 'discover', what: 'pokemon', title, options, bonus,
      resolve: i => {
        const name = options[i] ?? options[0];
        this.log(p, `Discovered ${name}`);
        if (then) then(name);
        else {
          this.addToHand(p, { kind: 'unit', unit: this.freshUnit(p, name, bonus) });
          after?.(name);
        }
        this.emit(p, { type: 'discover' });
      },
    });
  }

  discover(p: Player, kind: 'pokemon' | 'item', f: Filter, title: string, after?: (name: string) => void) {
    if (kind === 'item') {
      const options = this.rng.sample((f.names ?? this.martItems(p)).filter(n => !f.not?.includes(n)), 3);
      p.pending.push({
        kind: 'discover', what: 'item', title, options,
        resolve: i => { this.addToHand(p, { kind: 'item', item: options[i] ?? options[0], id: this.newId() }); this.emit(p, { type: 'discover' }); this.checkEvolutions(p); },
      });
      return;
    }
    const filter = { ...f, maxBadge: f.maxBadge ?? (f.badge === undefined ? p.badge : undefined) };
    this.pushDiscover(p, this.discoverOptions(filter), title, f.bonus, undefined, after);
  }

  /** A Discover whose Pokémon comes with its stats set. What lasts wherever your Pokémon are goes on top. No fossils: theirs are another Pokémon's. */
  discoverSet(p: Player, f: Filter, title: string, atk: number, hp: number) {
    this.pushDiscover(p, this.discoverOptions({ ...f, not: [...f.not ?? [], ...FOSSILS] }), title, undefined, name => {
      const u = this.freshUnit(p, name), [a, h] = this.darkFor(p, name);
      u.atk = atk + a;
      u.hp = hp + h;
      this.addToHand(p, { kind: 'unit', unit: u });
    });
  }

  private buyTrinket(p: Player, { options, costs }: Extract<Pending, { kind: 'trinket' }>, choice: number | null) {
    const i = choice !== null && choice in options ? choice : costs.indexOf(Math.min(...costs));
    this.log(p, `Bought the trinket ${trinket(options[i]).name} for ₽${costs[i]}`);
    this.spend(p, costs[i]); // Paid for first: it can't react to its own price.
    p.trinkets.push(options[i]);
    const { bought } = TRINKET_FX[options[i]];
    if (bought) this.runTrinket(p, bought);
  }

  choose(pid: number, choice: number | null): Result {
    const p = this.player(pid);
    const pd = p.pending.shift();
    if (!pd) return fail('Nothing to choose');
    if (pd.kind === 'incinerate') pd.resolve(choice);
    else if (pd.kind === 'trinket') this.buyTrinket(p, pd, choice);
    else pd.resolve?.(choice ?? 0);
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  // ───────────────────────── evolution (GDD §8) ─────────────────────────
  /** What a triple of this card can become: each next form first, then its Shiny self (the end of the line). */
  tripleResult(name: string): { to: string; shiny: boolean }[] {
    const c = card(name);
    const t = c.evolutions.find(e => e.method === 'triple');
    const forms = t ? [t.to] : CARDS.filter(x => x.specialFrom === name).map(f => f.name);
    return [...forms.map(to => ({ to, shiny: false })), { to: name, shiny: true }];
  }

  private merge(p: Player, units: Unit[], to: string, shiny: boolean): Unit {
    let ba = 0, bh = 0;
    const copies: Record<string, number> = {};
    const temp: Unit['temp'] = { atk: 0, hp: 0, kw: [] };
    const kw = new Set<Keyword>(), taught = new Set<Unit['taught'][number]>();
    for (const u of units) {
      const [a, h] = baseStats(u.card, u.shiny);
      // What ends next turn moves over as it is, and lasting Dark buffs are added once, not once per copy.
      const [da, dh] = this.lastingOf(p, u);
      ba += u.atk - a - u.temp.atk - da; bh += u.hp - h - u.temp.hp - dh;
      temp.atk += u.temp.atk; temp.hp += u.temp.hp; temp.kw.push(...u.temp.kw);
      for (const [n, k] of Object.entries(u.copies)) copies[n] = (copies[n] ?? 0) + k;
      for (const k of u.kw) kw.add(k);
      for (const t of u.taught) taught.add(t);
    }
    const [da, dh] = this.darkFor(p, to, shiny);
    const nu = this.newUnit(to, { shiny, bonus: [Math.max(0, ba) + da + temp.atk, Math.max(0, bh) + dh + temp.hp], copies });
    nu.temp = temp;
    nu.kw = [...kw];
    nu.taught = [...taught];
    const magnets = units.flatMap(u => u.magnets ?? []);
    if (magnets.length) nu.magnets = magnets;
    // Its Shiny self keeps what the card has improved: the highest count of the copies. A next stage has a text of its own.
    const key = CARD_FX[to]?.improves;
    const best = key ? Math.max(0, ...units.filter(u => u.card === to).map(u => u.prog[key] ?? 0)) : 0;
    if (key && best) nu.prog[key] = best;
    nu.gems = units.reduce<Unit['gems']>((sum, u) => addGems(sum, u.gems), undefined);
    return nu;
  }

  /** Owned copies of a card that can still evolve, board first then hand, left to right. */
  private evolvable(p: Player, name: string): Unit[] {
    return [...p.board, ...this.readyUnits(p)].filter(u => u.card === name && !u.shiny && !card(u.card).special && !CARD_FX[u.card]?.single);
  }

  /** True when buying this Mart Pokémon (kind 'shop') or item (kind 'itemShop') would trigger an evolution right away. */
  completesEvolution(p: Player, kind: 'shop' | 'itemShop', i: number): boolean {
    if (kind === 'itemShop') {
      const s = p.itemShop[i];
      const def = s && item(s.item);
      return !!def && def.kind === 'Evolution' && (def.evolutions ?? []).some(e => this.evolvable(p, e.from).length >= 2);
    }
    const s = p.shop[i];
    return !!s && this.wouldEvolve(p, s.card);
  }

  /** True when one more copy of this card (bought from the Mart, or Discovered) would evolve it right away. */
  wouldEvolve(p: Player, name: string): boolean {
    const f = isCard(name) ? card(name).fossil : undefined; // It would revive at once, as the third of its Pokémon.
    if (f) return p.reviving.some(r => r.fossil === name && r.left === 1) && this.evolvable(p, f.into).length >= 2;
    const owned = this.evolvable(p, name).length;
    if (owned >= 2) return true;
    return owned >= 1 && p.hand.some(h => h.kind === 'item' && (item(h.item).evolutions ?? []).some(e => e.from === name));
  }

  private removeOwned(p: Player, units: Unit[]) {
    for (const u of units) {
      const bi = p.board.indexOf(u);
      if (bi >= 0) { p.board.splice(bi, 1); continue; }
      const hi = p.hand.findIndex(h => h.kind === 'unit' && h.unit === u);
      if (hi >= 0) p.hand.splice(hi, 1);
    }
  }

  private placeEvolved(p: Player, u: Unit) {
    if (p.hand.length < RULES.handSize) this.addToHand(p, { kind: 'unit', unit: u });
    else if (p.board.length < RULES.boardSize) { p.board.push(u); if (u.shiny) this.emit(p, { type: 'shiny', unit: u }); }
    else this.returnCopies(u);
  }

  /** The reward for evolving: a Present for one badge above yours now, however late it is opened. */
  private givePresent(p: Player, from: string): HandCard | null {
    const present: HandCard = { kind: 'present', badge: Math.min(6, p.badge + 1), from, id: this.newId() };
    if (this.addToHand(p, present)) return present;
    this.log(p, 'No room on the bench for the Present');
    return null;
  }

  checkEvolutions(p: Player) {
    if (p.skill === 'Nessa') this.ambitionOpen(p);
    for (let guard = 0; guard < 20; guard++) {
      if (!p.alive || (!this.stoneStep(p) && !this.tripleStep(p))) return;
    }
  }

  private stoneStep(p: Player): boolean {
    for (let hi = 0; hi < p.hand.length; hi++) {
      const h = p.hand[hi];
      if (h.kind !== 'item') continue;
      const def = item(h.item);
      if (def.kind !== 'Evolution') continue;
      const owned = [...p.board, ...this.readyUnits(p)];
      const order = owned.map(u => u.card);
      const evos = (def.evolutions ?? []).filter(e => this.evolvable(p, e.from).length >= 2)
        .sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from));
      const e = evos[0];
      if (!e) continue;
      const pair = this.evolvable(p, e.from).slice(0, 2);
      this.removeOwned(p, pair);
      p.hand.splice(p.hand.indexOf(h), 1);
      const nu = this.merge(p, pair, e.to, false);
      this.placeEvolved(p, nu);
      p.stats.triples++;
      this.log(p, `${e.from} evolved into ${e.to} with a ${h.item}!`);
      const present = this.givePresent(p, e.from);
      this.onEvolve?.(p, { from: pair, item: h.item, to: nu, present });
      this.countUse(p);
      this.noteItem(p);
      return true;
    }
    return false;
  }

  private tripleStep(p: Player): boolean {
    const counts = new Map<string, Unit[]>();
    for (const u of [...p.board, ...this.readyUnits(p)]) {
      if (u.shiny || card(u.card).special || CARD_FX[u.card]?.single) continue;
      counts.set(u.card, [...(counts.get(u.card) ?? []), u]);
    }
    // Ogerpon can triple with any Grass Pokémon.
    const wild = counts.get('Ogerpon') ?? [];
    for (const [name, units] of counts) {
      const three = units.length >= 3 ? units.slice(0, 3)
        : name !== 'Ogerpon' && isType(name, 'Grass') && units.length + wild.length >= 3 ? [...units, ...wild.slice(0, 3 - units.length)] : null;
      if (!three) continue;
      this.removeOwned(p, three);
      const results = this.tripleResult(name);
      p.stats.triples++;
      const make = (r: { to: string; shiny: boolean }) => {
        const nu = this.merge(p, three, r.to, r.shiny);
        this.placeEvolved(p, nu);
        this.log(p, `Triple! 3 ${name} became ${r.shiny ? 'Shiny ' : ''}${r.to}`);
        const present = this.givePresent(p, name);
        this.onEvolve?.(p, { from: three, to: nu, present });
      };
      if (results.length > 1) {
        p.pending.unshift({ kind: 'form', title: `Triple! ${name}: evolve or go Shiny`, options: results.map(r => r.to), shinies: results.map(r => r.shiny), resolve: i => make(results[i] ?? results[0]) });
      } else make(results[0]);
      return true;
    }
    return false;
  }

  /** Rare Candy (GDD §8.4): default branch, no Present. */
  // ───────────────────────── trainer skills ─────────────────────────
  skillInfo(p: Player): { usable: boolean; cost: number; needsTarget: boolean; needsDiscard?: boolean; needsSlot?: boolean; /** The slot must be a Mart Pokémon (Iono). */ pokemonOnly?: boolean; reason?: string } {
    const t = trainer(p.skill);
    if (t.kind !== 'active') return { usable: false, cost: 0, needsTarget: false, reason: 'Passive' };
    const needsDiscard = p.skill === 'Sabrina';
    const needsSlot = ['Mela', 'Iono', 'Serena', 'Mallow'].includes(p.skill);
    const needsTarget = !['Nemona', 'Cynthia', 'Sabrina', 'Maylene', 'Mela', 'Nessa', 'Bea', 'Sada', 'Briar', 'Kahili', 'Iono', 'Ariana', 'Gwynn', 'Iris', 'Serena', 'Poppy', 'Jasmine', 'Mallow', 'Olympia', 'Acerola', 'Hapu', 'Lillie'].includes(p.skill);
    const cost = this.skillCost(p);
    let reason: string | undefined;
    if (p.skill === 'Bea' && !this.crossroadsOptions(p).length && p.badge >= RULES.crossroadsBadge) reason = 'No Fighting Pokémon left';
    else if (p.skill === 'Iris' && p.badge < RULES.fightingSpiritBadge) reason = `Opens at Badge ${RULES.fightingSpiritBadge}`;
    else if (p.skill === 'Iris' && !this.discoverCands({ types: ['Dragon'], maxBadge: p.badge }).length) reason = 'No Dragon left';
    else if (p.skill === 'Poppy' && p.badge < RULES.tinkerBadge) reason = `Opens at Badge ${RULES.tinkerBadge}`;
    else if (p.skill === 'Poppy' && !this.discoverCands({ magnet: true, maxBadge: p.badge }).length) reason = 'No Pokémon with Magnet Pull left';
    else if (p.skill === 'Hapu' && !this.discoverCands(this.trialFilter(p)).length) reason = `No ${p.trial} Pokémon left`;
    else if (p.skill === 'Jasmine' && !this.unsetSecrets(p).length) reason = 'Every Secret is set';
    else if (p.skill === 'Drasna' && this.turn < RULES.atThatAgeTurn) reason = `Opens on turn ${RULES.atThatAgeTurn}`;
    else if (p.skill === 'Acerola' && this.turn < RULES.premonitionTurn) reason = `Opens on turn ${RULES.premonitionTurn}`;
    else if (p.skill === 'Acerola' && !this.premonitionFoe(p)?.had.length) reason = 'Your next opponent had no Pokémon last combat';
    else if (p.skill === 'Lillie' && p.counters.determined) reason = 'Already used this game';
    else if (p.skill === 'Marnie' && p.board.length < 2) reason = 'You need 2 Pokémon on your field';
    else if (p.skill === 'Lyra' && p.counters.cloned) reason = 'Already used this game';
    else if (p.skill === 'Lyra' && p.board.length >= RULES.boardSize) reason = 'Your field is full';
    else if (p.skill === 'Serena' && !this.upgradeSlots(p).length) reason = 'No Pokémon to upgrade in the Mart';
    else if (p.skill === 'Sada' && this.turn < RULES.paradoxTurn) reason = `Opens on turn ${RULES.paradoxTurn}`;
    else if (p.skill === 'Kahili' && this.turn < RULES.onTargetTurn) reason = `Opens on turn ${RULES.onTargetTurn}`;
    else if (p.skill === 'Iono' && this.turn < RULES.streamerTurn) reason = `Opens on turn ${RULES.streamerTurn}`;
    else if ((p.skill === 'Iono' || p.skill === 'Mallow') && !p.shop.some(Boolean)) reason = 'No Pokémon in the Mart';
    else if (p.skill === 'Iono' && !this.discoverCands({ types: ['Electric'], maxBadge: p.badge }).length) reason = 'No Electric Pokémon left to Discover';
    else if (p.skill === 'Sada' && !this.paradoxOptions(p).length) reason = 'No Pokémon fainted last combat';
    else if (p.skill === 'Briar' && !this.wagerFights(p).length) reason = 'No other fight to bet on';
    else if (p.skill === 'Briar' && p.wager) reason = 'Already bet this turn';
    else if (p.skill === 'Agatha' && p.badge < RULES.unnaturalBadge) reason = `Opens at Badge ${RULES.unnaturalBadge}`;
    else if (p.skill === 'Nessa' && !this.ambitionOpen(p)) reason = `Opens at ${RULES.ambitionAtk} Atk on your field`;
    else if (p.skill === 'Bea' && p.badge < RULES.crossroadsBadge) reason = `Opens at Badge ${RULES.crossroadsBadge}`;
    else if (p.skill === 'Emma' && p.counters.solved) reason = 'Already used this game';
    else if (p.skillUses >= (p.skill === 'Maylene' ? 2 : 1)) reason = p.skill === 'Maylene' ? 'Already used twice this turn' : 'Already used this turn';
    else if (p.gold < cost) reason = 'Not enough ₽';
    else if (['Maylene', 'Mela', 'Nessa', 'Bea', 'Agatha', 'Sada', 'Kahili', 'Ariana', 'Iris', 'Poppy', 'Perrin', 'Olympia', 'Acerola', 'Hapu'].includes(p.skill) && p.hand.length >= RULES.handSize) reason = 'Bench is full';
    else if (p.skill === 'Mallow' && p.pot.length === RULES.potSize - 1 && p.hand.length >= RULES.handSize) reason = 'Bench is full';
    else if ((p.skill === 'Mela' || p.skill === 'Ariana') && ![...p.shop, ...p.itemShop].some(Boolean)) reason = 'The Mart is empty';
    else if (needsDiscard && !p.hand.some((_, i) => this.canDiscard(p, i))) reason = 'No card to discard';
    else if (needsTarget && !p.board.some(u => this.canTarget(p, u))) reason = p.skill === 'Agatha' ? 'No Dark Pokémon on your field' : p.skill === 'Karen' ? 'No Pokémon without Sturdy' : p.skill === 'Emma' ? 'No Pokémon on your field that isn\'t Shiny' : p.skill === 'Drasna' ? 'No Pokémon with a Debut on your field' : p.skill === 'Perrin' && p.board.length ? 'No Pokémon a badge lower left' : 'No Pokémon on your field';
    else if (p.skill === 'Nemona' && !this.copycatOptions(p).some(n => fresh(n) || this.pool[n] > 0 || p.shop.some(s => s?.card === n))) reason = 'No opponent field to copy yet';
    return { usable: !reason, cost, needsTarget, needsDiscard, needsSlot, pokemonOnly: needsSlot && p.skill !== 'Mela', reason };
  }

  /** Whether the player's trainer skill may be aimed at this Pokémon. */
  canTarget(p: Player, u: Unit): boolean {
    if (p.skill === 'Karen') return !unitKeywords(u).includes('revive');
    if (p.skill === 'Agatha') return isType(u.card, 'Dark');
    if (p.skill === 'Emma') return !u.shiny;
    if (p.skill === 'Drasna') return hasTrigger(u.card, u.taught, 'debut');
    if (p.skill === 'Perrin') return this.discoverCands(this.retakeFilter(u)).length > 0;
    return true;
  }

  /** Jasmine's Secrets she can still set: one of each at a time. */
  unsetSecrets(p: Player): Secret[] { return SECRET_NAMES.filter(s => !p.secrets.includes(s)); }

  /** Perrin's Retake: what replaces a Pokémon, exactly one badge lower. A Badge 1 Pokémon gives a different Badge 1. */
  private retakeFilter(u: Unit): Filter { return { badge: Math.max(1, card(u.card).badge - 1), not: [u.card] }; }
  /** The Pokémon goes back to the pool. It isn't sold or knocked out, so nothing triggers. */
  private retake(p: Player, u: Unit) {
    p.board.splice(p.board.indexOf(u), 1);
    this.returnCopies(u);
    this.log(p, `Retake: removed ${u.card}`);
    const f = this.retakeFilter(u);
    this.pushDiscover(p, this.discoverOptions(f), `Retake: Discover a Badge ${f.badge} Pokémon`);
  }

  /** Mallow's Kitchen: Pokémon still to throw in before the next Discover. */
  potLeft(p: Player): number { return RULES.potSize - p.pot.length; }
  /** A Mart Pokémon (by slot id, else a random one) goes back to the pool, and its types into the pot. The last one Discovers. */
  private stirPot(p: Player, slotId?: number) {
    const slots = p.shop.filter((s): s is ShopSlot => !!s);
    const s = slots.find(x => x.id === slotId) ?? this.rng.pick(slots)!;
    p.shop[p.shop.indexOf(s)] = null;
    this.unpool(s.card);
    p.pot = [...p.pot, s.card];
    this.log(p, `Mallow's Kitchen: ${s.card} went into the pot`);
    if (this.potLeft(p) > 0) return;
    const types = [...new Set(p.pot.flatMap(n => card(n).types))];
    p.pot = [];
    this.discover(p, 'pokemon', { types }, `Mallow's Kitchen: Discover a ${types.length > 10 ? '' : `${types.join(', ').replace(/, ([^,]+)$/, ' or $1')} `}Pokémon`);
  }

  /** Serena's Upgrades, People!: the badge a Mart Pokémon upgrades to, one higher (Badge 6 stays 6, as with Rare Candy). */
  upgradeBadge(name: string): number { return Math.min(6, card(name).badge + 1); }
  /** The Mart Pokémon she can replace: those with a Pokémon of that badge left in the pool. */
  upgradeSlots(p: Player): ShopSlot[] {
    return p.shop.filter((s): s is ShopSlot => !!s && card(s.card).badge <= 6 && this.discoverCands({ badge: this.upgradeBadge(s.card) }).length > 0);
  }

  /** Upgrades, People!: a Mart Pokémon (by slot id, else a random one) is replaced by a Discovered Pokémon of one badge higher, even above yours. */
  private upgrade(p: Player, slotId?: number) {
    const slots = this.upgradeSlots(p);
    const s = slots.find(x => x.id === slotId) ?? this.rng.pick(slots);
    if (!s) return;
    const nb = this.upgradeBadge(s.card);
    const options = this.discoverOptions({ badge: nb });
    this.pushDiscover(p, options, `Upgrades, People!: Discover a Badge ${nb} Pokémon to replace ${s.card}`, undefined, name => {
      const i = p.shop.indexOf(s);
      if (i < 0 || (this.pool[name] ?? 0) <= 0) return;
      this.unpool(s.card);
      this.pool[name]--;
      p.shop[i] = { ...this.shopSlot(p, name), frozen: s.frozen };
      this.log(p, `Upgrades, People!: ${s.card} became ${name}`);
    });
  }

  /** Lyra's How It's Done: an exact copy of a friendly Pokémon, beside it. It is a summon, and free: it takes no pool copy, so selling it returns none. */
  private clone(p: Player, u: Unit) {
    if (p.board.length >= RULES.boardSize) return;
    const c: Unit = {
      ...u, uid: this.newUid(), kw: [...u.kw], taught: [...u.taught], prog: { ...u.prog }, done: { ...u.done },
      temp: { ...u.temp, kw: [...u.temp.kw] }, lost: u.lost ? [...u.lost] : undefined, copies: {}, // Free: no card from the pool (user).
    };
    p.board.splice(p.board.indexOf(u) + 1, 0, c);
    this.countSummon(p, c);
    p.counters.cloned = 1;
    this.log(p, `How It's Done: a copy of ${u.card}`);
    this.onEnter?.(p, c, u);
    this.emit(p, { type: 'summon', unit: c });
  }

  /** Copycat: the plain forms on your last opponent's board, whatever their badge, in board order. */
  private copycatOptions(p: Player): string[] {
    return p.lastOpponentBoard.filter(n => !card(n).special);
  }

  /**
   * Copycat: the shop becomes copies from the last opponent's board (as many as fit and the pool has).
   * The item shop is emptied: it fills again next turn or with a new badge.
   */
  private copycat(p: Player) {
    p.itemShop = [];
    for (const s of p.shop) if (s) this.unpool(s.card);
    const names = this.copycatOptions(p);
    const chosen: number[] = [];
    for (const i of this.rng.shuffle(names.map((_, i) => i))) {
      if (chosen.length >= this.shopSize(p)) break;
      // A Badge 7 copy is made fresh: it takes nothing from the pool (types-bg.md, Badge 7).
      if (fresh(names[i])) chosen.push(i);
      else if (this.pool[names[i]] > 0) { this.pool[names[i]]--; chosen.push(i); }
    }
    p.shop = chosen.sort((a, b) => a - b).map(i => this.shopSlot(p, names[i]));
  }

  /** Mass Outbreak: a Mart slot with a plain copy of each Pokémon on the field, in its order, while the pool has one. */
  private fieldCopies(p: Player): ShopSlot[] {
    const out: ShopSlot[] = [];
    for (const u of p.board) {
      const n = plainCopy(u.card);
      if (n in this.pool) { if (this.pool[n] <= 0) continue; this.pool[n]--; }
      out.push(this.shopSlot(p, n));
    }
    return out;
  }

  /** Itemfinder and Gwynn's Unveil Secrets: every Mart slot becomes a random Mart item (never `not`). */
  private itemMart(p: Player, not?: string) {
    for (const s of p.shop) if (s) this.unpool(s.card);
    const n = this.shopSize(p) + RULES.itemSlots[p.badge - 1];
    const names = this.martItems(p).filter(x => x !== not);
    p.shop = [];
    p.itemShop = [];
    for (let i = 0; i < n; i++) p.itemShop.push(this.rollItem(names)); // One at a time: each is out of the pool for the next.
  }

  /** Mela's Starfire: takes a Mart card (by slot id, else a random one) to the hand, not as a buy. */
  private starfire(p: Player, slotId?: number) {
    const slots = [...p.shop, ...p.itemShop].filter((s): s is ShopSlot | ItemSlot => !!s);
    this.takeSlot(p, slots.find(x => x.id === slotId) ?? this.rng.pick(slots)!, 'Starfire');
  }

  /** Ariana's Rocket Rouse: takes the Mart's cards, left to right, while the bench has room. Not a buy. */
  private rocketRouse(p: Player) {
    for (const s of [...p.shop, ...p.itemShop]) if (s && p.hand.length < RULES.handSize) this.takeSlot(p, s, 'Rocket Rouse');
  }

  /** A Mart card goes to the hand, a Pokémon with what was used on it. */
  private takeSlot(p: Player, s: ShopSlot | ItemSlot, by: 'Starfire' | 'Rocket Rouse') {
    const pi = p.shop.indexOf(s as ShopSlot), ii = p.itemShop.indexOf(s as ItemSlot);
    let to: HandCard;
    if (pi >= 0) {
      p.shop[pi] = null;
      to = { kind: 'unit', unit: this.slotUnit(s as ShopSlot) };
    } else {
      p.itemShop[ii] = null;
      to = { kind: 'item', item: (s as ItemSlot).item, id: this.newId() };
    }
    this.addToHand(p, to);
    this.onTake?.(p, s, to, by);
    this.log(p, `${by} took ${'card' in s ? s.card : s.item}`);
  }

  /**
   * Iono's Electric Streamer: a Mart Pokémon (by slot id, else a random one) is replaced by the Electric Pokémon
   * the player Discovers; the one it replaces goes back to the pool.
   */
  private streamer(p: Player, slotId?: number) {
    const slots = p.shop.filter((s): s is ShopSlot => !!s);
    const s = slots.find(x => x.id === slotId) ?? this.rng.pick(slots);
    if (!s) return;
    const options = this.discoverOptions({ types: ['Electric'], maxBadge: p.badge });
    this.pushDiscover(p, options, `Electric Streamer: Discover an Electric Pokémon to replace ${s.card}`, undefined, name => {
      const i = p.shop.indexOf(s);
      if (i < 0 || (this.pool[name] ?? 0) <= 0) return;
      this.unpool(s.card);
      this.pool[name]--;
      p.shop[i] = { ...this.shopSlot(p, name), frozen: s.frozen };
      this.log(p, `Electric Streamer: ${s.card} became ${name}`);
    });
  }

  useSkill(pid: number, targetUid?: number, discardIdx?: number, slotId?: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const info = this.skillInfo(p);
    if (!info.usable) return fail(info.reason ?? 'Cannot use');
    if (info.needsDiscard && !this.canDiscard(p, discardIdx)) return fail('Choose a card to discard');
    if (p.skill === 'Serena' && slotId !== undefined && !this.upgradeSlots(p).some(x => x.id === slotId)) return fail('No Pokémon of the next badge for that one');
    const t = trainer(p.skill);
    const pick = () => p.board.find(u => u.uid === targetUid && this.canTarget(p, u)) ?? this.rng.pick(p.board.filter(u => this.canTarget(p, u)))!;
    switch (p.skill) {
      case 'Nessa': this.discover(p, 'pokemon', { types: ['Water'] }, "Nessa's Ambitions: Discover a Water Pokémon"); break;
      case 'Cynthia': p.maxGoldBonus++; p.counters.skillMoney = (p.counters.skillMoney ?? 0) + 1; break;
      case 'Maylene': for (let i = 0; i < 2; i++) this.addToHand(p, { kind: 'gem', id: this.newId() }); break;
      case 'Bea': {
        this.discover(p, 'pokemon', { types: ['Fighting'] }, 'Crossroads: Discover a Fighting Pokémon');
        break;
      }
      case 'Iris': this.discover(p, 'pokemon', { types: ['Dragon'] }, 'Fighting Spirit: Discover a Dragon'); break;
      case 'Serena': this.upgrade(p, slotId); break;
      case 'Poppy': this.discover(p, 'pokemon', { magnet: true }, 'Tinker Time: Discover a Pokémon with Magnet Pull'); break;
      case 'Marnie': this.devour(p, pick()); break;
      case 'Lillie': {
        const n = this.determination(p);
        p.counters.determined = 1;
        this.gainGold(p, n);
        this.log(p, `Lillie's Determination: gained ₽${n}`);
        break;
      }
      case 'Hapu': this.discover(p, 'pokemon', this.trialFilter(p), `Grand Trial: Discover ${p.trial === 'Electric' ? 'an' : 'a'} ${p.trial} Pokémon`); break;
      case 'Perrin': this.retake(p, pick()); break;
      case 'Mallow': this.stirPot(p, slotId); break;
      case 'Acerola': this.premonition(p); break;
      case 'Jasmine': {
        const options = this.unsetSecrets(p);
        p.pending.push({
          kind: 'option', title: 'Steel-Clad Defense: choose a Secret to set', card: 'Jasmine', options: options.map(s => SECRETS[s].text), art: options.map(s => ({ ...SECRETS[s].art, name: s })),
          resolve: i => { const s = options[i] ?? options[0]; p.secrets = [...p.secrets, s]; this.log(p, `Steel-Clad Defense: set ${s}`); },
        });
        break;
      }
      case 'Lyra': this.clone(p, pick()); break;
      case 'Drasna': {
        const u = pick();
        this.log(p, `At That Age: ${u.card}'s Debut`);
        this.runTrigger(p, u, 'debut');
        break;
      }
      case 'Nemona': this.copycat(p); break;
      case 'Mela': this.starfire(p, slotId); break;
      case 'Ariana': this.rocketRouse(p); p.counters.skillSince = this.turn; break;
      case 'Gwynn': this.itemMart(p); break;
      case 'Kahili': this.addToHand(p, { kind: 'item', item: this.rng.pick(FEATHERS)!, id: this.newId() }); break;
      case 'Iono': this.streamer(p, slotId); break;
      case 'Sada': {
        const options = this.rng.sample(this.paradoxOptions(p), 3);
        this.pushDiscover(p, options, 'Paradox Rift: Discover a plain copy of a Pokémon that fainted last combat', undefined,
          name => { this.addToHand(p, { kind: 'unit', unit: this.newUnit(name) }); this.checkEvolutions(p); });
        break;
      }
      case 'Briar': {
        // The fight is always a random one (user, 2026-12-18): the bet is only on who wins.
        const [a, b] = this.rng.pick(this.wagerFights(p))!;
        p.pending.push({
          kind: 'option', title: `Educated Guess: who wins, ${a.name} or ${b.name}?`, card: 'Briar', options: [`${a.name} wins`, `${b.name} wins`], players: [a.id, b.id],
          resolve: i => { p.wager = { a: a.id, b: b.id, pick: i ? b.id : a.id }; this.log(p, `Educated Guess: bet on ${(i ? b : a).name}`); },
        });
        break;
      }
      case 'Emma': {
        const u = pick();
        this.makeShiny(p, u);
        p.counters.solved = 1;
        this.log(p, `Solve the Case: ${u.card} is Shiny`);
        break;
      }
      case 'Karen': {
        const u = pick();
        u.temp.kw.push('revive');
        this.log(p, `${u.card} has Sturdy until your next turn`);
        break;
      }
      case 'Agatha': {
        const u = pick();
        this.knockOut(p, u);
        if (!p.alive) return ok;
        const name = this.randomPokemon(p, 'Dark');
        if (name) this.log(p, `Unnatural Selection: got ${name}`);
        break;
      }
      case 'Olympia': this.getPair(p, 'pokemon'); break;
      case 'Sabrina': {
        this.discard(p, discardIdx!);
        this.randomPokemon(p, 'Psychic');
        break;
      }
      default: return fail('Not an active skill');
    }
    this.spend(p, info.cost);
    p.skillUses++;
    this.log(p, `Used ${t.skill}`);
    if (p.skill === 'Mela') this.recoil(p, 2);
    if (!p.alive) return ok;
    this.checkEvolutions(p);
    this.assess(p);
    return ok;
  }

  // ───────────────────────── triggers and events (recruit) ─────────────────────────
  runTrigger(p: Player, u: Unit, kind: TriggerKind, bonusTimes = 0) {
    const fx = CARD_FX[u.card];
    const own = fx?.[kind] as ((c: Ctx) => void) | undefined;
    const taught = u.taught.map(t => TAUGHT_FX[t][kind as 'strike' | 'moxie' | 'rest']).filter((f): f is (c: Ctx) => void => !!f);
    const merged = magnetsWith(u.magnets, kind);
    if (!own && !merged.length && !taught.length) return;
    const reps = 1 + this.extraTimes(p, kind) + bonusTimes;
    this.onTrigger?.(p, u, kind, reps);
    const m = u.shiny ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      if (own) own(this.ctx(p, u, m));
      for (const x of merged) (CARD_FX[x.card][kind] as (c: Ctx) => void)(this.ctx(p, u, x.shiny ? 2 : 1, x));
      for (const f of taught) f(this.ctx(p, u, 1));
      if (kind === 'debut' && own && p.alive) this.emit(p, { type: 'debut', unit: u }); // Salamence.
    }
  }

  /**
   * Runs a trigger the player isn't there to answer (Electivire's Rest: the turn is over): any target is picked at random,
   * and every choice it opens (a Discover, a Pokémon in the hand) is made at random too, from the same seeded dice.
   */
  triggerAtRandom(p: Player, u: Unit, kind: TriggerKind) {
    if (!p.board.includes(u)) return;
    const from = p.pending.length, args = this.args;
    this.args = {};
    try { this.runTrigger(p, u, kind); } finally { this.args = args; }
    while (p.pending.length > from) {
      const [pd] = p.pending.splice(from, 1);
      if (pd.kind === 'incinerate') pd.resolve(null);
      else if (pd.kind !== 'trinket' && pd.options.length) pd.resolve?.(this.rng.int(pd.options.length));
    }
  }

  emit(p: Player, ev: GameEvent) {
    for (const u of [...p.board]) {
      if (!p.board.includes(u) || !p.alive) continue;
      const fx = CARD_FX[u.card];
      type On = ((c: Ctx, e: GameEvent) => void) | undefined;
      for (const t of textsOf(u)) {
        const f = CARD_FX[t.card], h = f?.on?.[ev.type] as On;
        if (h && !(f.onSelf && ev.type === 'cast' && ev.target.uid !== u.uid)) { this.onReact?.(p, u); h(this.ctx(p, u, t.shiny ? 2 : 1, t), ev); }
      }
      const tally = fx?.tally;
      if (tally) {
        const c = this.ctx(p, u, u.shiny ? 2 : 1), k = tally.count(c, ev), had = u.prog[tally.key] ?? 0;
        if (k > 0) {
          u.prog[tally.key] = had + k;
          const fires = Math.floor((had + k) / tally.goal) - Math.floor(had / tally.goal);
          if (fires) this.onReact?.(p, u); // The bolt lights when it pays off, not at every step.
          for (let i = 0; i < fires; i++) tally.fire(c);
        }
      }
      for (const t of u.taught) (TAUGHT_FX[t].on?.[ev.type] as On)?.(this.ctx(p, u, 1), ev);
      const tr = fx?.training;
      if (tr?.reach) this.checkReach(p, u);
      else if (tr && !u.done[tr.key]) {
        const c = this.ctx(p, u, u.shiny ? 2 : 1);
        const k = tr.count(c, ev);
        if (k > 0) {
          u.prog[tr.key] = (u.prog[tr.key] ?? 0) + k;
          if (u.prog[tr.key] >= tr.goal) {
            u.done[tr.key] = true;
            this.log(p, `${u.card} completed its Training`);
            this.onTrained?.(p, u, u.prog[tr.key] - k, tr.goal);
            tr.reward(c);
          }
        }
      }
    }
    this.emitToHand(p, ev);
    if (p.trinkets.length && (ev.type === 'spend' || ev.type === 'play' || ev.type === 'played' || ev.type === 'summon' || ev.type === 'itemUsed')) this.tellTrinkets(p, ev);
  }

  /** Pokémon in the hand react too (Tapu Koko), but not Boxed ones. */
  private emitToHand(p: Player, ev: GameEvent) {
    for (const u of this.readyUnits(p)) {
      if (!p.alive) return;
      const h = CARD_FX[u.card]?.hand?.[ev.type] as ((c: Ctx, e: GameEvent) => void) | undefined;
      if (h && this.readyUnits(p).includes(u)) h(this.ctx(p, u, u.shiny ? 2 : 1), ev);
    }
  }

  /** `from`: the card whose text this is, for one merged onto `self`. */
  ctx(p: Player, self: Unit, m: number, from: Magnet = self): Ctx {
    const g = this;
    const list = (u: FxUnit | FxUnit[] | undefined) => (u === undefined ? [] : Array.isArray(u) ? u : [u]) as Unit[];
    const c: Ctx = {
      mode: 'recruit', self, m, rng: g.rng,
      friends: f => p.board.filter(u => !f || f(u)),
      others: f => p.board.filter(u => u.uid !== self.uid && (!f || f(u))),
      enemies: () => [],
      is: (u, ...types) => isType(u.card, ...types),
      has: (u, kw) => !!(u as Unit).kw && unitKeywords(u as Unit).includes(kw),
      buff: (u, a, h) => { for (const t of list(u)) g.buffUnit(p, t, a, h); },
      buffPerm: (u, a, h) => { for (const t of list(u)) g.buffUnit(p, t, a, h); },
      tempBuff: (u, a, h, kw = []) => {
        for (const t of list(u)) {
          if (!p.board.includes(t) && t !== g.martProxy) continue;
          g.buffUnit(p, t, a, h);
          if (!g.keepMove) { t.temp.atk += a; t.temp.hp += h; }
          for (const k of kw) {
            if (!unitKeywords(t).includes(k)) (g.keepMove ? t.kw : t.temp.kw).push(k);
            else if (g.keepMove && !t.kw.includes(k) && t.temp.kw.includes(k)) t.kw.push(k);
          }
        }
      },
      give: (u, kw) => { const x = u as Unit | undefined; if (x && !unitKeywords(x).includes(kw)) x.kw.push(kw); },
      lose: () => {},
      hurt: () => {},
      target: f => {
        if (g.martProxy && f(g.martProxy)) return g.martProxy;
        const chosen = p.board.find(u => u.uid === g.args.target);
        if (chosen && f(chosen)) return chosen;
        return g.rng.pick(p.board.filter(f));
      },
      random: l => g.rng.pick(l),
      adjacent: u => { const i = p.board.indexOf(u as Unit); return i < 0 ? [] : [p.board[i - 1], p.board[i + 1]].filter((x): x is Unit => !!x); },
      gems: n => { for (let i = 0; i < n; i++) g.addToHand(p, { kind: 'gem', id: g.newId() }); },
      useGem: (u, o) => { if (u) g.useGem(p, u as Unit, !!o?.fromLucario); },
      goldNow: n => g.gainGold(p, n),
      goldNext: n => g.bankGold(p, n),
      maxGold: n => { p.maxGoldBonus += n; },
      shopBuff: (a, h) => g.shopBuff(p, a, h),
      martBuff: (a, h) => g.martBuff(p, a, h),
      buffShop: (types, a, h) => g.buffShop(p, types, a, h),
      raidMart: (type, n) => { g.refreshWith(p, [type]); for (let i = 0; i < n; i++) g.takeRandom(p, from.card); },
      refreshCommon: () => { const t = g.mostCommonType(p, from); g.refreshWith(p, t ? [t] : [...g.rotation, ...NEUTRAL_TYPES]); },
      martMostHp: () => { const i = g.mostHpSlot(p), s = p.shop[i]; return s ? [card(s.card).atk + s.atk, card(s.card).hp + s.hp] : undefined; },
      deity: (a, h) => g.growDeity(p, a, h),
      darkBuff: (a, h) => g.applyDarkBuff(p, a, h),
      typeBuff: (t, a, h) => g.applyTypeBuff(p, t, a, h),
      aura: () => {},
      gemBonus: (a, h) => { p.gemBonus = [p.gemBonus[0] + a, p.gemBonus[1] + h]; },
      itemBonus: (a, h) => { p.itemBonus = [p.itemBonus[0] + a, p.itemBonus[1] + h]; },
      armor: n => { p.armor += n; },
      counter: (key, d = 0) => {
        if (key.startsWith('turn:')) { const k = key.slice(5); p.turn[k] = (p.turn[k] ?? 0) + d; return p.turn[k]; }
        p.counters[key] = (p.counters[key] ?? 0) + d; return p.counters[key];
      },
      limit: (key, max) => { const k = `${key}${self.uid}`, n = p.turn[k] ?? 0; if (n >= max) return false; p.turn[k] = n + 1; return true; },
      recoil: n => g.recoil(p, n),
      incinerate: (into, how = 'ask', mult = 1) => (how === 'mostHp' ? g.incinerateMostHp(p, into as Unit, mult) : how === 'random' ? g.incinerateRandom(p, into as Unit, mult) : g.askIncinerate(p, into as Unit, mult)),
      knockOut: u => { if (u) g.knockOut(p, u as Unit); },
      destroy: () => undefined,
      summonCopy: () => undefined,
      excavate: n => { g.excavate(p, n); },
      hastenFossils: n => g.hastenFossils(p, n),
      reviving: () => p.reviving.length,
      shine: u => { const x = u as Unit | undefined; if (x && p.board.includes(x)) g.makeShiny(p, x); },
      discover: (kind, f, title, then) => g.discover(p, kind, f, title, then),
      choose: g.asker(p, from.card, self.uid),
      addItem: n => { g.addToHand(p, { kind: 'item', item: n, id: g.newId() }); },
      addCard: n => g.addCard(p, n),
      addMove: n => { g.addToHand(p, { kind: 'move', from: n, m: 1, id: g.newId() }); },
      randomItem: (n, stats, badge, cost) => g.randomItem(p, n, stats, badge, cost),
      useItem: name => ITEM_FX[name]?.use(g.itemCtx(p, g.pseudoUnit()), undefined),
      randomPokemon: f => { const n = g.randomPokemon(p, f); g.checkEvolutions(p); return n; },
      getPair: (kind, f, n) => { g.getPair(p, kind, f, n); g.checkEvolutions(p); },
      discarded: () => g.discarded,
      lobbyCards: () => g.lobbyCards(),
      attackNow: () => {},
      attackTarget: () => undefined,
      excess: () => ({ n: 0, near: [] }),
      destroyKiller: () => {},
      summon: (name, o) => g.summon(p, self, name, o, from.shiny),
      trigger: (u, kind) => { if (u) g.runTrigger(p, u as Unit, kind); },
      triggerAtRandom: (u, kind) => { if (u) g.triggerAtRandom(p, u as Unit, kind); },
      hand: () => g.readyUnits(p),
      buffHand: (u, a, h) => { const x = g.readyUnits(p).find(y => y.uid === u?.uid); if (x) g.buffUnit(p, x, a, h); },
      summonFromHand: () => undefined,
      hasTrigger: (u, kind) => hasTrigger(u.card, (u as Unit).taught ?? [], kind, (u as Unit).magnets),
      extra: kind => g.extraTimes(p, kind),
      fallen: () => [],
      returnFallen: () => {},
      sleepAgain: () => {},
      progress: (u, key, d) => { const x = u as Unit; x.prog[key] = (x.prog[key] ?? 0) + d; return x.prog[key]; },
      teach: (u, t) => { const x = u as Unit; if (!x.taught.includes(t)) x.taught.push(t); },
      magnets: u => (u as Unit).magnets?.length ?? 0,
      absorb: (onto, u) => g.absorb(p, onto as Unit, u as Unit),
      discoverMagnet: (onto, title) => { if (onto) g.discoverMagnet(p, onto as Unit, title); },
    };
    return c;
  }

  /** Effective text a pending discard or form choice needs from the UI. */
  get pendingFor(): Pending | undefined { return this.human?.pending[0]; }
}
