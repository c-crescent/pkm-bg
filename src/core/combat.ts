/**
 * Deterministic combat simulator (GDD §6.1). Combat runs on copies of the boards; "permanently" effects
 * also write to the source units, and owner effects (Gems, lasting Dark buffs, items) go through the Owner interface.
 */
import { RULES, SHOP_CARDS } from './data';
import { DEITIES, isDeity, type DeityName } from './deity';
import { CARD_FX, ITEM_FX, TAUGHT_FX, extraTimes, type Ctx, type Fx, type FxUnit, type ExtraKind, type GameEvent, type SummonOpts, type TriggerKind } from './effects';
import { Rng } from './rng';
import type { Secret } from './secrets';
import type { CombatEvent, CombatFrame, CombatResult, CombatUnitView, DeityView, HandCard, Keyword, Magnet, PrankItem, PType, Taught, Unit } from './types';
import { addGems, baseStats, damageBadge, gemStats, hasTrigger, isType, itemAura, magnetsWith, textsOf, typesOf, unitKeywords } from './units';
import { TRINKET_FX, trinketItemExtra, trinketTimes } from './trinket-fx';
import { KEYWORD_NAMES } from './types';

/** What combat can change outside the fight, for a live player. Ghosts have no owner. */
export interface Owner {
  /** The hand, so the fight can show what an effect added. */
  hand(): readonly HandCard[];
  gems(n: number): void;
  /** Excavates. False if it did nothing. */
  excavate?(n: number): boolean;
  /** The fossils the player has got this game, for noticing one got in the fight. */
  fossils?(): number;
  darkBuff(atk: number, hp: number): void;
  /** The player's Deity has +X/+Y for the rest of the game. */
  deity?(atk: number, hp: number): void;
  /** Pokémon of a type have +X/+Y for the rest of the game, wherever they are (Vikavolt). */
  typeBuff?(type: PType, atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  itemBonus(atk: number, hp: number): void;
  martBuff(atk: number, hp: number): void;
  cardBuff(name: string, atk: number, hp: number): void;
  addItem(name: string): void;
  addCard(name: string): void;
  addMove(from: string): void;
  randomItem(n: number, stats?: boolean, badge?: number, cost?: number): void;
  randomPokemon(f: Parameters<Ctx['randomPokemon']>[0]): string | undefined;
  /** The Mart cards in the lobby. */
  lobby(): string[];
}

export interface CombatSide {
  units: Unit[];
  badge: number;
  owner: Owner | null;
  gemBonus: [number, number];
  /** What the player's Mart items give on top (Reshiram, Gabite): for the items Pokémon use in combat (Garchomp, Dracozolt). */
  itemBonus?: [number, number];
  name: string;
  /** What Dark tokens summoned in this fight start with. */
  darkBuff?: [number, number];
  /** The player's Deity, with the stats it has as the fight begins. */
  deity?: { name: DeityName; atk: number; hp: number };
  /** What summoned Pokémon of one card start with (Alolan Rattata). */
  cardBuff?: Record<string, [number, number]>;
  /** What summoned Pokémon of a type start with (Silver Powder, Vikavolt, Slither Wing). Dark's is `darkBuff`. */
  typeBuff?: Partial<Record<PType, [number, number]>>;
  /** Viola's Capture the Moment: Pokémon summoned in this fight get +1/+2 and Taunt. */
  viola?: boolean;
  /** Katy's Secret Ingredient: before every other Prankster, the Pokémon with the lowest Atk gets an Aftermath. */
  katy?: boolean;
  /** Hilda's Triple Battle: before every other Prankster, the left-most and right-most Pokémon get +2/+1 and attack. */
  hilda?: boolean;
  /** The player's game-long and this turn's counters, only read here. */
  counters?: Record<string, number>;
  turn?: Record<string, number>;
  /** Prankster items the player used for this fight (X Speed, Thick Club, False Swipe). */
  prank?: PrankItem[];
  /** Zinnia's Dragon Ascent: once there's room, summon a copy of the Pokémon with the most HP. */
  ascent?: boolean;
  /** Jasmine's Secrets, in the order she set them. The fight works on a copy: what is left is in its result. */
  secrets?: readonly Secret[];
  /** The player's trinkets, by id. */
  trinkets?: readonly string[];
  /** The hand, for a side with no owner (trial fights, tests). With an owner, the owner's hand is read. */
  hand?: readonly HandCard[];
}

export interface CUnit extends FxUnit {
  side: 0 | 1;
  maxHp: number;
  kw: Set<Keyword>;
  startKw: Set<Keyword>;
  taught: Taught[];
  /** The cards merged onto it. */
  magnets?: Magnet[];
  src: Unit | null;
  revived: boolean;
  dead: boolean;
  /** Who stood to its right when it fainted: it comes back, and leaves tokens, before the first still there. */
  right: CUnit[];
  /** It had already attacked this round when it fainted, so it doesn't again if it comes back. */
  went?: boolean;
  /** It came back behind its tokens after attacking: its next turn this round is passed over. */
  skip?: boolean;
  /** The Pokémon it is attacking, and the one that knocked it out. */
  target?: CUnit;
  killer?: CUnit;
  /** Friendly Pokémon knocked out toward its next Retaliate. */
  avenge: number;
  /** Times each limited effect was used this combat (Greninja). */
  uses: Record<string, number>;
  /** What its last attack dealt past the target's HP, and the target's neighbours (Kartana). */
  excess?: { n: number; near: CUnit[] };
  /** Aftermaths it was given for this fight (Katy's Secret Ingredient). Lost if it comes back with Sturdy. */
  granted?: Fx[];
  /** Dragon Ascent's copy: what it keeps from combat (Tyrunt, Dragonair) goes to the Pokémon it copies. */
  keepTo?: Unit | null;
  /** A Deity that went back to sleep as it fainted (Necrozma): nothing brings this body back. */
  asleep?: boolean;
}

/** A side's Deity in a fight. */
interface CDeity {
  name: DeityName;
  /** What it has for the rest of the game, wherever it is. */
  atk: number;
  hp: number;
  state: 'asleep' | 'waiting' | 'awake';
  /** Psychic Pokémon that fainted since the fight began, or since it went back to sleep. */
  count: number;
  /** The last of them: the Deity appears where it stood. */
  at?: CUnit;
  /** The Deity on the field. A copy of it is only a copy. */
  unit?: CUnit;
  /** Every Psychic Pokémon that fainted this fight, in order, with the stats it had (Lunala). */
  fallen: { card: string; shiny: boolean; atk: number; hp: number }[];
}

export interface CombatOptions {
  record?: boolean;
  maxAttacks?: number;
  /** uids whose text and keywords are switched off (balance tests: "vanilla" stand-ins). */
  mute?: Set<number>;
}

export class Combat {
  readonly boards: [CUnit[], CUnit[]] = [[], []];
  private next: [number, number] = [0, 0];
  readonly frames: CombatFrame[] = [];
  /** Whether the fight is kept for the viewer. Trial fights aren't, so callers skip making the text for `frame`. */
  readonly record: boolean;
  private attacks = 0;
  /** Damage each side's Pokémon dealt (Flannery). */
  private dealt: [number, number] = [0, 0];
  private attacksBy: [number, number] = [0, 0];
  private fainted: [string[], string[]] = [[], []];
  /** Dragon Ascent has summoned its copy this fight. */
  private ascended: [boolean, boolean] = [false, false];
  /** The Pokémon in each hand that were already summoned from it this fight (Pincurchin, Luxio): once each. */
  private fromHand: [Set<number>, Set<number>] = [new Set(), new Set()];
  /** Jasmine's Secrets still to happen, for each side. */
  private secrets: [Secret[], Secret[]] = [[], []];
  /** Each side's Deity, if it has one. */
  private deities: [CDeity | null, CDeity | null] = [null, null];
  /** How often each side's trinkets with a limit have worked this combat. */
  private trinketUses: [Record<string, number>, Record<string, number>] = [{}, {}];
  private maxAttacks: number;
  private tokens = 0;
  /** The Pokémon taking its turn to attack, until it faints. */
  private attacker?: CUnit;
  private mute: Set<number>;
  turnSide: 0 | 1 = 0;
  /** What every Pokémon of each side has for the rest of this fight, the ones summoned later too (Nincada). */
  private aura: [[number, number], [number, number]] = [[0, 0], [0, 0]];

  constructor(readonly sides: [CombatSide, CombatSide], readonly rng: Rng, opts: CombatOptions = {}) {
    this.record = opts.record ?? false;
    this.maxAttacks = opts.maxAttacks ?? 300;
    this.mute = opts.mute ?? new Set();
    for (const s of [0, 1] as const) {
      this.boards[s] = sides[s].units.map(u => this.makeUnit(u, s));
      this.secrets[s] = [...sides[s].secrets ?? []];
      const d = sides[s].deity;
      if (d) this.deities[s] = { ...d, state: 'asleep', count: 0, fallen: [] };
    }
  }

  private makeUnit(u: Unit, side: 0 | 1): CUnit {
    const kw = new Set(this.mute.has(u.uid) ? [] : unitKeywords(u));
    return {
      uid: u.uid, card: u.card, atk: u.atk, hp: u.hp, maxHp: u.hp, shiny: u.shiny, side,
      kw, startKw: new Set(kw), taught: [...u.taught], magnets: this.mute.has(u.uid) ? undefined : u.magnets, src: u, revived: false, dead: false, right: [], avenge: 0, uses: {},
    };
  }

  // ───── the board ─────
  // `next` counts Pokémon that already attacked this round, so it moves with the ones before it.
  private take(u: CUnit) {
    const b = this.boards[u.side], i = b.indexOf(u);
    u.right = b.slice(i + 1);
    b.splice(i, 1);
    const before = i < this.next[u.side];
    u.went = before || u === this.attacker || !!u.skip;
    u.skip = false;
    if (u === this.attacker) this.attacker = undefined;
    if (before) this.next[u.side]--;
  }
  private put(u: CUnit, i: number) {
    this.boards[u.side].splice(i, 0, u);
    if (i < this.next[u.side]) this.next[u.side]++;
  }
  /** Where a fainted Pokémon stood, or the place after a living one. */
  private spot(u: CUnit): number {
    const b = this.boards[u.side], i = b.indexOf(u);
    if (i >= 0) return i + 1;
    const j = b.findIndex(x => u.right.includes(x));
    return j < 0 ? b.length : j;
  }

  /** The Pokémon in a side's hand that count (Boxed ones don't), as the fight stands. They are the real cards: only read, never changed. */
  handUnits(side: 0 | 1): Unit[] {
    const s = this.sides[side], cards = s.owner ? s.owner.hand() : s.hand ?? [];
    return cards.flatMap(h => (h.kind === 'unit' && !h.boxed ? [h.unit] : []));
  }

  /**
   * Summons a copy of a Pokémon in the hand, for this fight only, at the right end of its field: the card keeps what it has
   * and stays in the hand. `once`: no other summon from the hand may use this card again. With no room, nothing happens
   * (and it still counts as a summon on a full field).
   */
  summonFromHand(side: 0 | 1, u: Unit | undefined, once = true, times = 1): CUnit | undefined {
    if (!u || (once && this.fromHand[side].has(u.uid))) return undefined;
    if (this.boards[side].length >= RULES.boardSize) { this.emit(side, { type: 'summonFull' }); return undefined; }
    if (once) this.fromHand[side].add(u.uid);
    const c = this.makeUnit(u, side);
    c.uid = -(side * 1000 + ++this.tokens);
    c.src = null;
    c.atk *= times;
    c.hp *= times;
    c.maxHp = c.hp;
    this.put(c, this.boards[side].length);
    if (this.record) this.frame({ t: 'summon', uid: c.uid, by: u.uid, hand: true }, `${this.sides[side].name} summons ${this.name(c)} from the hand`);
    this.summonBuff(c, true);
    this.arrive(c);
    return c;
  }

  /** Luxio, Klinklang: the first time its side has room, once each combat. Like Dragon Ascent, it is checked at the start and whenever the fainted have gone. */
  private room() {
    for (const s of [0, 1] as const) {
      if (!this.boards[s].some(u => CARD_FX[u.card]?.room)) continue;
      for (const u of [...this.living(s)]) {
        const f = CARD_FX[u.card]?.room;
        if (!f || u.dead || u.uses.room || this.mute.has(u.uid) || this.boards[s].length >= RULES.boardSize) continue;
        // With nothing to summon yet it waits: a card may still reach the hand. Marked first: what it summons can set off this check again.
        u.uses.room = 1;
        if (!f(this.ctx(u, u.shiny ? 2 : 1))) u.uses.room = 0;
      }
    }
  }

  /** Zinnia's Dragon Ascent: the first time a side has room, a copy of its Pokémon with the most HP, beside it. */
  private ascend() {
    for (const s of [0, 1] as const) {
      if (!this.sides[s].ascent || this.ascended[s] || this.boards[s].length >= RULES.boardSize) continue;
      const live = this.living(s);
      if (!live.length) continue;
      const top = live.reduce((a, b) => (b.hp > a.hp ? b : a));
      this.ascended[s] = true;
      const u: CUnit = {
        uid: -(s * 1000 + ++this.tokens), card: top.card, atk: top.atk, hp: top.hp, maxHp: top.hp, shiny: top.shiny, side: s,
        kw: new Set(top.kw), startKw: new Set(top.kw), taught: [...top.taught], magnets: top.magnets, src: null, revived: false, dead: false, right: [], avenge: 0, uses: {},
      };
      this.put(u, this.spot(top));
      if (this.record) this.frame({ t: 'summon', uid: u.uid, by: top.uid, ascent: true }, `Dragon Ascent: ${this.sides[s].name} summons a copy of ${this.name(top)}`);
      this.summonBuff(u, false);
      this.arrive(u);
    }
  }

  /** What a new Pokémon of this card starts with: its own stats and the side's lasting buffs for its card and types. */
  private freshStats(side: 0 | 1, name: string, shiny: boolean): [number, number] {
    const s = this.sides[side], k = shiny ? 2 : 1, own = s.cardBuff?.[name] ?? [0, 0];
    let [a, h] = baseStats(name, shiny);
    if (isType(name, 'Dark') && s.darkBuff) { a += s.darkBuff[0]; h += s.darkBuff[1]; }
    for (const t of new Set(typesOf(name))) { const b = s.typeBuff?.[t]; if (b) { a += b[0]; h += b[1]; } }
    return [a + own[0] * k, h + own[1] * k];
  }

  /**
   * Puts a token next to `by`, if there is room. A Shiny's tokens are Shiny, with its bonus doubled, unless `plain`.
   * It has the side's lasting buffs for its card and types, unless `set` fixes its stats.
   * `source`: whether the card whose text summons is Shiny, for one merged onto `by`.
   */
  summon(by: CUnit, name: string, o: SummonOpts = {}, source = by.shiny): CUnit | undefined {
    const side = by.side, shiny = source && !o.plain;
    if (this.boards[side].length >= RULES.boardSize) { this.emit(side, { type: 'summonFull' }); return undefined; }
    const k = shiny ? 2 : 1, [a, h] = this.freshStats(side, name, shiny);
    const kw = new Set([...(CARD_FX[name]?.kw ?? []), ...(o.kw ?? [])]);
    const hp = o.set ? o.set[1] : h + (o.hp ?? 0) * k;
    const u: CUnit = {
      uid: -(side * 1000 + ++this.tokens), card: name, atk: o.set ? o.set[0] : a + (o.atk ?? 0) * k, hp, maxHp: hp, shiny, side,
      kw, startKw: new Set(kw), taught: [], src: null, revived: false, dead: false, right: [], avenge: 0, uses: {},
    };
    this.put(u, this.spot(by));
    if (this.record) this.frame({ t: 'summon', uid: u.uid, by: by.uid }, `${this.name(by)} summons ${name}`);
    this.summonBuff(u, true);
    this.arrive(u);
    return u;
  }

  /** An exact copy of a Pokémon as it is now, not on any field (Pecharunt). */
  copyOf(u: CUnit): CUnit {
    return {
      ...u, kw: new Set(u.kw), startKw: new Set(u.startKw), taught: [...u.taught], src: null, revived: false, dead: false,
      right: [], avenge: 0, uses: {}, granted: undefined, target: undefined, killer: undefined, excess: undefined, keepTo: undefined, went: false, skip: false,
    };
  }

  /** Puts an exact copy next to `by`, if there is room: its stats (unless `set` fixes them) and keywords as they were. */
  summonCopy(by: CUnit, of: CUnit, set?: [number, number]): CUnit | undefined {
    const side = by.side;
    if (this.boards[side].length >= RULES.boardSize) { this.emit(side, { type: 'summonFull' }); return undefined; }
    const u = this.copyOf(of);
    u.uid = -(side * 1000 + ++this.tokens);
    u.side = side;
    if (set) [u.atk, u.hp] = set;
    u.maxHp = set ? u.hp : Math.max(u.maxHp, u.hp);
    this.put(u, this.spot(by));
    if (this.record) this.frame({ t: 'summon', uid: u.uid, by: by.uid }, `${this.name(by)} summons a copy of ${of.card}`);
    this.summonBuff(u, !!set);
    this.arrive(u);
    return u;
  }

  /** A summoned Pokémon arrives: what it gets first, then the field's summon triggers, then what comes after them. */
  private arrive(u: CUnit) {
    this.welcome(u);
    this.trinketHook('summon', u);
    this.emit(u.side, { type: 'summon', unit: u });
    this.trinketHook('summoned', u);
  }
  /** What this Pokémon's side has trinkets for, in the order they were bought. */
  private trinketHook(when: 'summon' | 'summoned' | 'attack' | 'awaken', u: CUnit) {
    const ids = this.sides[u.side].trinkets;
    if (!ids) return;
    for (const id of ids) {
      const f = TRINKET_FX[id][when], uses = this.trinketUses[u.side];
      if (f && !u.dead && u.hp > 0) f(this.ctx(u, 1), u, max => (uses[id] ?? 0) < max && !!(uses[id] = (uses[id] ?? 0) + 1));
    }
  }
  /** Nincada's Atk, then Viola's +1/+2 and Taunt. */
  private welcome(u: CUnit) {
    const [a, h] = this.aura[u.side];
    if (a || h) this.buff(u, a, h);
    if (!this.sides[u.side].viola) return;
    this.buff(u, 1, 2);
    u.kw.add('taunt');
    if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'taunt' }, `Capture the Moment: ${this.name(u)} gets +1/+2 and Taunt`);
  }

  /** Katy's Secret Ingredient: the Pokémon with the lowest Atk (the left-most on a tie) gets her Aftermath for this fight. */
  private secretIngredient(side: 0 | 1) {
    const live = this.living(side);
    if (!live.length) return;
    const u = live.reduce((a, b) => (b.atk < a.atk ? b : a));
    (u.granted ??= []).push(c => {
      // Read as it triggers: knocked out, its HP is 0; alive (Ninjask, Accelgor), its HP counts.
      const me = c.self as CUnit, hp = me.dead ? 0 : Math.max(0, me.hp);
      c.buff(c.others(), me.atk, hp);
    });
    if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'prankster' }, `Secret Ingredient: ${this.name(u)} gets an Aftermath`);
  }

  /** Hilda's Triple Battle: both are picked and buffed first, then attack, the left one first. A lone Pokémon is both, and attacks once. */
  private tripleBattle(side: 0 | 1) {
    const live = this.living(side);
    if (!live.length) return;
    this.turnSide = side;
    const ends = [...new Set([live[0], live[live.length - 1]])];
    for (const u of ends) {
      this.buff(u, 2, 1);
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'prankster' }, `Triple Battle: ${this.name(u)} gets +2/+1`);
    }
    for (const u of ends) this.attackOnce(u);
  }

  // ───── the Deity (deity.ts) ─────
  /** One of a side's Psychic Pokémon fainted. Its Deity awakens after enough of them, a Deity itself never counted. */
  private countFallen(u: CUnit) {
    const d = this.deities[u.side];
    if (!d || isDeity(u.card) || !isType(u.card, 'Psychic')) return;
    d.fallen.push({ card: u.card, shiny: u.shiny, atk: u.atk, hp: u.maxHp });
    if (d.state === 'awake') return; // One that faints together with Necrozma isn't counted: it wasn't asleep yet.
    d.at = u;
    if (++d.count >= DEITIES[d.name].need) d.state = 'waiting';
  }
  /** The Deities that are due join the fight, where the last Psychic Pokémon fainted. On a full field one waits for the next empty slot. */
  private awaken(): boolean {
    let any = false;
    for (const s of [this.turnSide, (1 - this.turnSide) as 0 | 1]) {
      const d = this.deities[s];
      if (d?.state !== 'waiting' || this.boards[s].length >= RULES.boardSize) continue;
      const kw = new Set(CARD_FX[d.name].kw ?? []), at = d.at!;
      const u: CUnit = {
        uid: -(s * 1000 + ++this.tokens), card: d.name, atk: d.atk, hp: d.hp, maxHp: d.hp, shiny: false, side: s,
        kw, startKw: new Set(kw), taught: [], src: null, revived: false, dead: false, right: [], avenge: 0, uses: {},
      };
      d.state = 'awake';
      d.unit = u;
      this.put(u, this.spot(at));
      if (this.record) this.frame({ t: 'summon', uid: u.uid, by: at.uid, awaken: true }, `${this.name(u)} awakens`);
      this.arrive(u);
      if (!u.dead && u.hp > 0) CARD_FX[d.name].awaken?.(this.ctx(u, 1));
      if (this.sides[s].trinkets) { this.trinketHook('awaken', u); if (u.kw.has('revive')) u.uses.hangsOn = 1; }
      any = true;
    }
    return any;
  }
  /** What a Deity gains, in a fight or out of it, it has for the rest of the game (user, 2026-12-23). What it loses comes back. */
  private keepDeity(side: 0 | 1, atk: number, hp: number) {
    const d = this.deities[side]!, a = Math.max(0, atk), h = Math.max(0, hp);
    if (!a && !h) return;
    d.atk += a;
    d.hp += h;
    this.sides[side].owner?.deity?.(a, h);
  }
  /** "Give your Deity +X/+Y", wherever it is. */
  private buffDeity(side: 0 | 1, atk: number, hp: number) {
    const d = this.deities[side];
    if (!d) return;
    if (d.unit && !d.unit.dead && d.unit.hp > 0) return this.buff(d.unit, atk, hp);
    this.keepDeity(side, atk, hp);
    if (this.record) this.frame({ t: 'deity', side, atk, hp }, `${this.sides[side].name}'s ${d.name} gets +${atk}/+${hp}`);
  }
  private sleepAgain(u: CUnit) {
    const d = this.deities[u.side];
    if (d?.unit !== u || !u.dead) return; // A copy, or its Aftermath triggered while it stands.
    // Evil Experiment: Necrozma hangs on with its Sturdy first, and goes back to sleep the next time.
    if (u.uses.hangsOn && u.kw.has('revive') && !u.revived) return;
    u.asleep = true;
    Object.assign(d, { state: 'asleep', count: 0, unit: undefined });
    if (this.record) this.frame({ t: 'deity', side: u.side, atk: 0, hp: 0, sleep: true }, `${this.name(u)} goes back to sleep`);
  }
  private deityView(side: 0 | 1): DeityView | null {
    const d = this.deities[side];
    return d && { name: d.name, atk: d.atk, hp: d.hp, state: d.state === 'awake' && d.unit!.dead ? 'fainted' : d.state, left: Math.max(0, DEITIES[d.name].need - d.count) };
  }

  // ───── Jasmine's Secrets (secrets.ts) ─────
  /** The Secret happens, and is gone. */
  private spring(u: CUnit, name: Secret) {
    this.secrets[u.side] = this.secrets[u.side].filter(x => x !== name);
    if (this.record) this.frame({ t: 'secret', side: u.side, uid: u.uid, name }, `${this.sides[u.side].name}'s Secret: ${name}`);
  }
  /** One of her Pokémon is attacked, before the damage: every Secret that can happen does, in the order she set them. One that summons waits for room. */
  private secretsAttacked(def: CUnit) {
    for (const name of [...this.secrets[def.side]]) {
      if (name === 'Endure') continue;
      if (name === 'Iron Defense' ? def.kw.has('shield') : this.boards[def.side].length >= RULES.boardSize) continue;
      this.spring(def, name);
      if (name === 'Iron Defense') this.ctx(def, 1).give(def, 'shield');
      else if (name === 'Double Team') this.summonCopy(def, def, [3, 3]);
      else this.summon(def, 'Ekans', { plain: true });
    }
  }
  /** Endure: the first of these fainted Pokémon that stayed down comes back as it was printed, with the side's lasting buffs and 1 HP. */
  private endure(side: 0 | 1, fell: CUnit[]) {
    const u = fell.find(x => x.dead && !x.asleep);
    if (!u || !this.secrets[side].includes('Endure') || this.boards[side].length >= RULES.boardSize) return;
    this.spring(u, 'Endure');
    // What it has for Pokémon summoned this game (Durant) doesn't count itself.
    const own = CARD_FX[u.card]?.summonBuff?.[0] ?? 0;
    u.atk = this.deities[side]?.unit === u ? this.deities[side]!.atk : this.freshStats(side, u.card, u.shiny)[0] - own * (u.shiny ? 2 : 1) + this.aura[side][0];
    u.maxHp = 1;
    u.kw = new Set(this.mute.has(u.uid) ? [] : CARD_FX[u.card]?.kw ?? []);
    if (u.revived) u.kw.delete('revive'); // Sturdy works once a combat.
    u.startKw = new Set(u.kw);
    u.taught = [];
    u.magnets = undefined;
    u.granted = undefined;
    this.comeBack(u, 1, 'comes back with 1 HP');
  }

  // ───── views and log ─────
  private view(u: CUnit): CombatUnitView { return { uid: u.uid, card: u.card, atk: u.atk, hp: u.hp, maxHp: u.maxHp, shiny: u.shiny, kw: [...u.kw], taught: u.taught, magnets: u.magnets }; }
  frame(ev: CombatEvent, text: string) {
    if (!this.record) return;
    const frame: CombatFrame = { ev, text, boards: [this.boards[0].map(u => this.view(u)), this.boards[1].map(u => this.view(u))] };
    if (this.deities[0] || this.deities[1]) frame.deities = [this.deityView(0), this.deityView(1)];
    this.frames.push(frame);
  }
  name(u: CUnit) { return `${this.sides[u.side].name}'s ${u.shiny ? '✨' : ''}${u.card}`; }

  // ───── queries ─────
  living(side: 0 | 1): CUnit[] { return this.boards[side].filter(u => !u.dead && u.hp > 0); }
  extraTimes(side: 0 | 1, kind: ExtraKind): number {
    return extraTimes(this.living(side).filter(u => !this.mute.has(u.uid)), kind) + trinketTimes(this.sides[side].trinkets, [kind]);
  }

  // ───── stats ─────
  /** `keep`: false for what already lasts on the player's side (lasting type and card buffs, "permanently"), so Tyrunt doesn't keep it twice. */
  buff(u: CUnit, atk: number, hp: number, keep = true) {
    if (u.dead) return;
    u.atk = Math.max(0, u.atk + atk);
    u.hp += hp;
    if (hp > 0) u.maxHp += hp;
    if (keep) this.keep(u, atk, hp);
    if (this.deities[u.side]?.unit === u) this.keepDeity(u.side, atk, hp);
    const more = this.hpForAtk(u, atk);
    if (more) {
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'react' }, `${this.name(u)} reacts`);
      this.buff(u, 0, more, keep);
    }
    if (atk > 0) this.reach(u);
  }

  /**
   * Tyrunt and Dragonair (types-bg.md, Dragon rule 2): how many times over a Pokémon keeps what it gains in combat. 0 if it doesn't,
   * or if no player keeps it. Tyrunt keeps its own, Dragonair the gains of the Dragons beside it; a Shiny keeps twice, and the largest counts.
   */
  keepTimes(u: CUnit): number {
    const to = u.src;
    if (!to || !this.sides[u.side].owner || u.dead) return 0;
    let k = CARD_FX[u.card]?.keeps === 'self' && !this.mute.has(u.uid) ? (u.shiny ? 2 : 1) : 0;
    if (isType(u.card, 'Dragon')) {
      const b = this.boards[u.side], i = b.indexOf(u);
      for (const n of [b[i - 1], b[i + 1]]) {
        if (i >= 0 && n && !n.dead && n.hp > 0 && CARD_FX[n.card]?.keeps === 'near' && !this.mute.has(n.uid)) k = Math.max(k, n.shiny ? 2 : 1);
      }
    }
    return k;
  }
  /** What a Pokémon that keeps its combat gains gains, its player's Pokémon gets for good. */
  private keep(u: CUnit, atk: number, hp: number) {
    const k = (atk > 0 || hp > 0) ? this.keepTimes(u) : 0;
    if (!k) return;
    const to = u.src!;
    to.atk += Math.max(0, atk) * k;
    to.hp += Math.max(0, hp) * k;
  }
  /** A keyword it gains in combat, kept the same way. */
  private keepKeyword(u: CUnit, kw: Keyword) {
    if (!this.keepTimes(u)) return;
    const to = u.src!;
    if (!unitKeywords(to).includes(kw)) to.kw.push(kw);
  }
  /** Bagon: reaching 6 Atk in combat gives its reward for this combat only, once (dragon rule 3). */
  private reach(u: CUnit) {
    const tr = CARD_FX[u.card]?.training;
    if (!tr?.reach || u.atk < tr.goal || u.uses.reach || u.src?.done[tr.key] || this.mute.has(u.uid)) return;
    u.uses.reach = 1;
    if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'training' }, `${this.name(u)} reaches ${tr.goal} Atk`);
    tr.reward(this.ctx(u, u.shiny ? 2 : 1));
  }
  /** Wingull: the HP it gains along with `atk`. */
  private hpForAtk(u: CUnit, atk: number) { return atk > 0 && !this.mute.has(u.uid) ? (CARD_FX[u.card]?.gainAtk ?? 0) * (u.shiny ? 2 : 1) : 0; }

  /** "Permanently": the Pokémon on the owner's field keeps it too. */
  buffPerm(u: CUnit, atk: number, hp: number) {
    if (u.dead) return;
    this.buff(u, atk, hp, false);
    if (u.src && this.sides[u.side].owner) { u.src.atk = Math.max(0, u.src.atk + atk); u.src.hp = Math.max(1, u.src.hp + hp + this.hpForAtk(u, atk)); }
  }

  // ───── events ─────
  emit(side: 0 | 1, ev: GameEvent) {
    for (const u of this.living(side)) {
      const fx = CARD_FX[u.card];
      if (!fx?.on && !fx?.training && !u.magnets && !u.taught.length) continue; // Most have nothing to react with.
      if (this.mute.has(u.uid)) continue;
      type On = ((c: Ctx, e: GameEvent) => void) | undefined;
      for (const t of textsOf(u)) {
        const f = CARD_FX[t.card], h = f?.on?.[ev.type] as On;
        if (!h || (f.onSelf && ev.type === 'attacked' && ev.unit !== u)) continue;
        if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'react' }, `${this.name(u)} reacts`);
        h(this.ctx(u, t.shiny ? 2 : 1, t), ev);
      }
      for (const t of u.taught) (TAUGHT_FX[t].on?.[ev.type] as On)?.(this.ctx(u, 1), ev);
      const tr = fx?.training;
      if (tr && u.src && !u.src.done[tr.key]) {
        const c = this.ctx(u, u.shiny ? 2 : 1);
        const k = tr.count(c, ev);
        if (k > 0) {
          u.src.prog[tr.key] = (u.src.prog[tr.key] ?? 0) + k;
          if (u.src.prog[tr.key] >= tr.goal) {
            u.src.done[tr.key] = true;
            if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'training' }, `${this.name(u)} completes its Training!`);
            tr.reward(c);
          }
        }
      }
    }
  }

  runTrigger(u: CUnit, kind: TriggerKind) {
    if (this.mute.has(u.uid)) return;
    const fx = CARD_FX[u.card];
    const fns: ((c: Ctx) => void)[] = [];
    const own = fx?.[kind] as ((c: Ctx) => void) | undefined;
    for (const t of u.taught) {
      const f = TAUGHT_FX[t][kind as 'strike' | 'moxie' | 'rest'];
      if (f) fns.push(f);
    }
    if (kind === 'aftermath' && u.granted) fns.push(...u.granted);
    const merged = magnetsWith(u.magnets, kind);
    if (!own && !merged.length && !fns.length) return;
    const reps = 1 + this.extraTimes(u.side, kind);
    const m = u.shiny ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: kind }, `${this.name(u)}: ${TRIGGER_NAMES[kind]}`);
      if (own) own(this.ctx(u, m));
      for (const x of merged) (CARD_FX[x.card][kind] as Fx)(this.ctx(u, x.shiny ? 2 : 1, x));
      for (const f of fns) f(this.ctx(u, 1));
    }
  }

  // ───── damage ─────
  /** The Pokémon that lost Stalwart in the attack whose damage is being dealt: their side reacts when it is all done. */
  private shieldless?: CUnit[];
  dealDamage(u: CUnit, n: number, src: CUnit | null, effect: boolean): number {
    if (n <= 0 || u.dead || u.hp <= 0) return 0;
    if (u.kw.has('shield')) {
      u.kw.delete('shield');
      if (this.record) this.frame({ t: 'shield', uid: u.uid }, `${this.name(u)}'s Stalwart blocks the damage`);
      if (this.shieldless) this.shieldless.push(u);
      else this.emit(u.side, { type: 'shieldLost', unit: u });
      return 0;
    }
    u.hp -= n;
    if (src) this.dealt[src.side] += n;
    if (this.record) this.frame({ t: 'damage', uid: u.uid, amount: n, effect }, `${this.name(u)} takes ${n} damage`);
    if (src && !effect && src.kw.has('poisonous')) {
      src.kw.delete('poisonous');
      u.hp = Math.min(u.hp, 0);
      if (this.record) this.frame({ t: 'trigger', uid: src.uid, what: 'toxic' }, `${this.name(src)}'s Toxic makes ${this.name(u)} faint`);
    }
    if (u.hp <= 0 && src) u.killer = src;
    if (src) this.emit(src.side, { type: 'dealt', unit: src });
    return n;
  }

  /** Bouffalant: the Pokémon that knocked this out faints, whatever protects it. Sturdy still brings it back. */
  destroyKiller(u: CUnit) {
    const k = u.killer;
    if (!k || k.dead || k.hp <= 0) return;
    k.hp = 0;
    k.killer = u;
    if (this.record) this.frame({ t: 'destroy', uid: k.uid, by: u.uid }, `${this.name(u)} takes ${this.name(k)} down with it`);
  }

  /** Returns a fainted Pokémon to its place, behind its tokens. With no room it stays down. */
  private comeBack(u: CUnit, hp: number, text: string) {
    if (this.boards[u.side].length >= RULES.boardSize) return;
    u.dead = false;
    u.hp = hp;
    u.killer = undefined;
    this.put(u, this.spot(u));
    const i = this.boards[u.side].indexOf(u);
    if (u.went && i === this.next[u.side]) this.next[u.side]++;
    else if (u.went && i > this.next[u.side]) u.skip = true;
    if (this.record) this.frame({ t: 'revive', uid: u.uid }, `${this.name(u)} ${text}`);
  }

  /** Everyone at 0 HP faints together. All their Aftermaths go off, then those that return do, if there is still room. */
  processDeaths() {
    for (let guard = 0; guard < 200; guard++) {
      const dying: CUnit[] = [];
      for (const s of [this.turnSide, 1 - this.turnSide]) for (const u of this.boards[s]) if (!u.dead && u.hp <= 0) dying.push(u);
      if (!dying.length) {
        this.ascend();
        this.room();
        if (this.awaken()) continue; // What answers its arrival could have knocked something out.
        return;
      }
      const order: (0 | 1)[] = [this.turnSide, (1 - this.turnSide) as 0 | 1];
      for (const u of dying) {
        this.take(u);
        u.dead = true;
        if (!isDeity(u.card)) this.fainted[u.side].push(u.card); // It goes back off the field: Paradox Rift can't offer it.
        this.countFallen(u);
        if (this.record) this.frame({ t: 'faint', uid: u.uid }, `${this.name(u)} faints`);
      }
      for (const u of dying) {
        this.runTrigger(u, 'aftermath');
        this.emit(u.side, { type: 'faint', unit: u });
        this.koBuff(u);
      }
      for (const s of order) this.retaliate(s, dying.filter(u => u.side === s).length);
      for (const u of dying) {
        if (u.kw.has('revive') && !u.revived && !u.asleep) {
          u.revived = true;
          u.kw.delete('revive');
          u.granted = undefined; // Katy's Aftermath doesn't come back with it.
          for (const k of ['poisonous', 'shield'] as const) if (u.startKw.has(k)) u.kw.add(k);
          this.comeBack(u, 1, 'hangs on with Sturdy!');
          if (!u.dead) this.emit(u.side, { type: 'revived', unit: u });
        }
      }
      for (const s of order) this.endure(s, dying.filter(u => u.side === s));
    }
  }

  /** Alolan Rattata: each one knocked out gives every one of them, wherever they are, +4/+2 for the rest of the game. */
  private koBuff(u: CUnit) {
    const b = CARD_FX[u.card]?.koBuff;
    if (!b || this.mute.has(u.uid)) return;
    this.cardBuff(u.side, u.card, b);
  }
  /**
   * Durant: a new one gives every other one +4/+2 for the rest of the game. `fresh`: it comes with the bonus for all the ones
   * before it. A copy of one on the field has only that one's, so it gets this too.
   */
  private summonBuff(u: CUnit, fresh: boolean) {
    const b = CARD_FX[u.card]?.summonBuff;
    if (b) this.cardBuff(u.side, u.card, b, fresh ? u : undefined);
  }
  /** Every one of this card the side has, but `not`, and the ones to come, have +X/+Y for the rest of the game. */
  private cardBuff(s: 0 | 1, name: string, b: [number, number], not?: CUnit) {
    const side = this.sides[s];
    side.owner?.cardBuff(name, b[0], b[1]);
    const had = side.cardBuff?.[name] ?? [0, 0];
    side.cardBuff = { ...side.cardBuff, [name]: [had[0] + b[0], had[1] + b[1]] };
    for (const x of this.living(s)) if (x.card === name && x !== not) this.buff(x, b[0] * (x.shiny ? 2 : 1), b[1] * (x.shiny ? 2 : 1), !side.owner);
  }

  /** Retaliate (n): every n friendly Pokémon knocked out. */
  private retaliate(side: 0 | 1, died: number) {
    if (!died) return;
    for (const u of this.living(side)) {
      const n = CARD_FX[u.card]?.retaliateN;
      if (!n || this.mute.has(u.uid)) continue;
      u.avenge += died;
      while (u.avenge >= n && !u.dead) { u.avenge -= n; this.runTrigger(u, 'retaliate'); }
    }
  }

  // ───── attacking ─────
  pickTarget(side: 0 | 1): CUnit | undefined {
    const foes = this.living((1 - side) as 0 | 1);
    const taunts = foes.filter(u => u.kw.has('taunt'));
    return this.rng.pick(taunts.length ? taunts : foes);
  }

  /** One attack: the target is picked, then Charge, damage both ways, Spread, deaths, Moxie. */
  hit(att: CUnit, forced?: CUnit) {
    if (att.dead || att.hp <= 0) return;
    // A forced target (Keldeo's Falinks) that has fainted means no attack.
    const def = forced ? (forced.dead || forced.hp <= 0 ? undefined : forced) : this.pickTarget(att.side);
    if (!def) return;
    att.target = def;
    this.runTrigger(att, 'strike');
    if (att.dead || att.hp <= 0 || def.dead || def.hp <= 0) { this.processDeaths(); return; }
    this.emit(att.side, { type: 'attack', unit: att });
    this.trinketHook('attack', att);
    this.attacksBy[att.side]++;
    this.secretsAttacked(def);
    this.emit(def.side, { type: 'attacked', unit: def });
    if (att.dead || att.hp <= 0 || def.dead || def.hp <= 0) { this.processDeaths(); return; }
    const foeBoard = this.boards[def.side];
    const i = foeBoard.indexOf(def);
    const near = [foeBoard[i - 1], foeBoard[i + 1]].filter((x): x is CUnit => !!x && !x.dead);
    const adj = att.kw.has('cleave') ? near : [];
    if (this.record) this.frame({ t: 'attack', side: att.side, from: att.uid, to: def.uid, spread: adj.map(u => u.uid) }, `${this.name(att)} attacks ${this.name(def)}`);
    // Resilient: a Pokémon that is attacked takes half the damage, rounded up.
    const attacked = (u: CUnit) => (u.kw.has('resilient') ? Math.ceil(att.atk / 2) : att.atk);
    const lost: CUnit[] = this.shieldless = [];
    this.dealDamage(def, attacked(def), att, false);
    this.dealDamage(att, def.atk, def, false);
    // Spread: neighbours take the same damage as the target, and don't hit back.
    for (const a of adj) this.dealDamage(a, attacked(a), att, false);
    this.shieldless = undefined;
    att.excess = def.hp < 0 ? { n: -def.hp, near } : { n: 0, near };
    const killed = [def, ...adj].some(u => u.hp <= 0 && !u.dead);
    for (const u of lost) this.emit(u.side, { type: 'shieldLost', unit: u });
    this.processDeaths();
    if (killed && !att.dead && att.hp > 0) this.runTrigger(att, 'moxie');
    this.processDeaths();
  }

  /** `forced`: the first hit goes to this Pokémon. */
  attackOnce(att: CUnit, forced?: CUnit) {
    const hits = att.kw.has('doubleAttack') ? 2 : 1;
    for (let h = 0; h < hits; h++) {
      if (att.dead || att.hp <= 0 || !this.living((1 - att.side) as 0 | 1).length) break;
      this.hit(att, h ? undefined : forced);
    }
  }

  private attackTurn(side: 0 | 1) {
    const b = this.boards[side];
    if (!b.length) return;
    for (;;) {
      if (this.next[side] >= b.length) this.next[side] = 0;
      const u = b[this.next[side]];
      if (!u.skip) break;
      u.skip = false;
      this.next[side]++;
    }
    const att = b[this.next[side]];
    this.turnSide = side;
    this.attacker = att;
    this.attackOnce(att);
    // If it fainted, whatever took its place attacks next.
    if (this.attacker === att) this.next[side] = this.boards[side].indexOf(att) + 1;
    this.attacker = undefined;
  }

  run(): CombatResult {
    if (this.record) this.frame({ t: 'start' }, 'Combat begins!');
    this.ascend();
    this.room();
    const [a, b] = [this.boards[0].length, this.boards[1].length];
    let first: 0 | 1 = a > b ? 0 : b > a ? 1 : (this.rng.int(2) as 0 | 1);
    // Trainer skills with a Prankster go before every other Prankster, the first attacker's first (prototype.md, rule 7).
    for (const s of [first, (1 - first) as 0 | 1]) {
      if (this.sides[s].katy) this.secretIngredient(s);
      if (this.sides[s].hilda) this.tripleBattle(s);
    }
    // Prankster (Start of Combat): the first attacker's side resolves first: its items, then its Pokémon left to right.
    for (const s of [first, (1 - first) as 0 | 1]) {
      this.turnSide = s;
      for (const x of this.sides[s].prank ?? []) this.prankItem(s, x);
      this.processDeaths();
      for (const u of [...this.boards[s]]) {
        if (u.dead || u.hp <= 0) continue;
        this.runTrigger(u, 'prankster');
        this.processDeaths();
      }
      this.handPranksters(s);
    }
    let side = first;
    while (this.boards[0].length && this.boards[1].length && this.attacks < this.maxAttacks) {
      this.attackTurn(side);
      this.attacks++;
      side = (1 - side) as 0 | 1;
    }
    const alive: [number, number] = [this.boards[0].length, this.boards[1].length];
    let winner: 0 | 1 | null = null;
    if (alive[0] && !alive[1]) winner = 0;
    else if (alive[1] && !alive[0]) winner = 1;
    let damage = 0;
    if (winner !== null) damage = this.sides[winner].badge + this.boards[winner].reduce((s, u) => s + damageBadge(u.card), 0);
    if (this.record) this.frame({ t: 'end', winner, damage }, winner === null ? 'Draw!' : `${this.sides[winner].name} wins and deals ${damage} damage`);
    return { winner, damage, survivors: alive, frames: this.frames, attacks: this.attacks, dealt: this.dealt, attacksBy: this.attacksBy, fainted: this.fainted, secrets: this.secrets };
  }

  /** Shinx: Prankster from the hand. Each Pokémon there acts for itself, left to right, after the ones on the field. */
  private handPranksters(side: 0 | 1) {
    for (const u of [...this.handUnits(side)]) {
      const f = CARD_FX[u.card]?.handPrankster;
      if (!f) continue;
      const self = this.makeUnit(u, side);
      self.src = null;
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'prankster' }, `${this.sides[side].name}'s ${u.shiny ? '✨' : ''}${u.card} in the hand: Prankster`);
      f(this.ctx(self, u.shiny ? 2 : 1));
      this.processDeaths();
    }
  }

  /** An item's Prankster: it happens once, at the start of this combat. */
  private prankItem(s: 0 | 1, x: PrankItem) {
    const mine = this.living(s), foes = this.living((1 - s) as 0 | 1);
    if (x.item === 'X Speed') {
      for (const u of mine) this.buff(u, x.atk, x.hp);
      if (mine[0] && this.record) this.frame({ t: 'trigger', uid: mine[0].uid, what: 'prankster' }, `X Speed: ${this.sides[s].name}'s Pokémon get +${x.atk}/+${x.hp}`);
    } else if (x.item === 'Thick Club') {
      const u = mine[0];
      if (!u) return;
      this.buff(u, u.atk, 0);
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'prankster' }, `Thick Club doubles ${this.name(u)}'s Atk`);
    } else {
      const u = this.rng.pick(foes);
      if (!u) return;
      u.hp = 1;
      if (this.record) this.frame({ t: 'trigger', uid: u.uid, what: 'prankster' }, `False Swipe leaves ${this.name(u)} at 1 HP`);
    }
  }

  /** Runs something that may add to the owner's hand, and records what it added, so the fight can show it at once. */
  gaining<T>(side: 0 | 1, add: () => T): T {
    const owner = this.sides[side].owner;
    const before = owner ? [...owner.hand()] : [], fossils = owner?.fossils?.() ?? 0;
    const out = add();
    for (let i = fossils; i < (owner?.fossils?.() ?? 0); i++) this.emit(side, { type: 'fossil' });
    const cards = owner ? owner.hand().filter(c => !before.includes(c)) : [];
    if (cards.length && this.record) this.frame({ t: 'gain', cards }, `${cards.length} card${cards.length > 1 ? 's' : ''} added to the bench`);
    for (const _ of cards) this.emit(side, { type: 'bench' });
    return out;
  }

  // ───── effect context ─────
  /** `from`: the card whose text this is, for one merged onto `self`. */
  ctx(self: CUnit, m: number, from: Magnet = self): Ctx {
    const cb = this;
    const side = self.side;
    const owner = this.sides[side].owner;
    const list = (u: FxUnit | FxUnit[] | undefined) => (u === undefined ? [] : Array.isArray(u) ? u : [u]) as CUnit[];
    const c: Ctx = {
      mode: 'combat', self, m, rng: cb.rng,
      friends: f => cb.living(side).filter(u => !f || f(u)),
      others: f => cb.living(side).filter(u => u !== self && (!f || f(u))),
      enemies: f => cb.living((1 - side) as 0 | 1).filter(u => !f || f(u)),
      is: (u, ...types: PType[]) => isType(u.card, ...types),
      has: (u, kw) => (u as CUnit).kw.has(kw) || (kw === 'revive' && (u as CUnit).revived),
      buff: (u, atk, hp) => { for (const x of list(u)) cb.buff(x, atk, hp); },
      buffPerm: (u, atk, hp) => { for (const x of list(u)) cb.buffPerm(x, atk, hp); },
      tempBuff: (u, atk, hp, kw = []) => { for (const x of list(u)) { cb.buff(x, atk, hp); for (const k of kw) c.give(x, k); } },
      give: (u, kw) => {
        const x = u as CUnit | undefined;
        if (!x) return;
        x.kw.add(kw);
        if (kw === 'poisonous' || kw === 'shield') x.startKw.add(kw);
        cb.keepKeyword(x, kw);
        if (cb.record) cb.frame({ t: 'trigger', uid: x.uid, what: kw }, `${cb.name(x)} gains ${KEYWORD_NAMES[kw]}`);
      },
      lose: (u, ...kw) => {
        const x = u as CUnit | undefined, had = kw.filter(k => x?.kw.delete(k));
        if (x && had.length && cb.record) cb.frame({ t: 'trigger', uid: x.uid, what: 'lose' }, `${cb.name(x)} loses ${had.map(k => KEYWORD_NAMES[k]).join(' and ')}`);
      },
      hurt: (u, n) => { for (const x of list(u)) cb.dealDamage(x, n, self, true); },
      target: f => cb.rng.pick(cb.living(side).filter(f)),
      random: l => cb.rng.pick(l),
      adjacent: u => { const b = cb.boards[side]; const i = b.indexOf(u as CUnit); return [b[i - 1], b[i + 1]].filter((x): x is CUnit => !!x && !x.dead); },
      gems: n => cb.gaining(side, () => owner?.gems(n)),
      useGem: (u, o = {}) => {
        if (!u) return;
        const [a, h] = gemStats(cb.sides[side].gemBonus);
        // Toxicroak: Gems give twice their stats in combat. Kyogre: they trigger an extra time.
        const k = 1 + cb.living(side).reduce((n, x) => n + (x.card === 'Toxicroak' && !cb.mute.has(x.uid) ? (x.shiny ? 2 : 1) : 0), 0);
        for (let r = 0; r <= cb.extraTimes(side, 'combatUse'); r++) {
          const x = u as CUnit;
          if (o.perm) { cb.buffPerm(x, a, h); if (x.src && cb.sides[side].owner && !x.dead) x.src.gems = addGems(x.src.gems, { n: 1, atk: a, hp: h }); cb.buff(x, a * (k - 1), h * (k - 1)); } else cb.buff(x, a * k, h * k);
          cb.emit(side, { type: 'gemUsed', target: u, fromLucario: !!o.fromLucario });
        }
      },
      goldNow: () => {},
      goldNext: () => {},
      maxGold: () => {},
      shopBuff: () => {},
      martBuff: (a, h) => owner?.martBuff(a, h),
      buffShop: () => {},
      raidMart: () => {},
      refreshCommon: () => {},
      martMostHp: () => undefined,
      deity: (a, h) => cb.buffDeity(side, a, h),
      darkBuff: (a, h) => {
        owner?.darkBuff(a, h);
        const d = cb.sides[side].darkBuff ?? [0, 0];
        cb.sides[side].darkBuff = [d[0] + a, d[1] + h];
        for (const u of cb.living(side)) if (isType(u.card, 'Dark')) cb.buff(u, a, h, !owner);
      },
      typeBuff: (type, a, h) => {
        if (type === 'Dark') return c.darkBuff(a, h);
        owner?.typeBuff?.(type, a, h);
        const s = cb.sides[side], had = s.typeBuff?.[type] ?? [0, 0];
        s.typeBuff = { ...s.typeBuff, [type]: [had[0] + a, had[1] + h] };
        for (const u of cb.living(side)) if (isType(u.card, type)) cb.buff(u, a, h, !owner);
      },
      aura: (a, h) => {
        const x = cb.aura[side];
        cb.aura[side] = [x[0] + a, x[1] + h];
        for (const u of cb.living(side)) cb.buff(u, a, h);
      },
      gemBonus: (a, h) => { owner?.gemBonus(a, h); cb.sides[side].gemBonus = [cb.sides[side].gemBonus[0] + a, cb.sides[side].gemBonus[1] + h]; },
      itemBonus: (a, h) => {
        owner?.itemBonus(a, h);
        const b = cb.sides[side].itemBonus ?? [0, 0];
        cb.sides[side].itemBonus = [b[0] + a, b[1] + h];
      },
      armor: () => {},
      counter: (key, d = 0) => {
        const turn = key.startsWith('turn:'), store = turn ? cb.sides[side].turn : cb.sides[side].counters, k = turn ? key.slice(5) : key;
        if (!store) return 0;
        if (d) store[k] = (store[k] ?? 0) + d;
        return store[k] ?? 0;
      },
      limit: (key, max) => { const n = self.uses[key] ?? 0; if (n >= max) return false; self.uses[key] = n + 1; return true; },
      recoil: () => {},
      incinerate: () => {},
      knockOut: () => {},
      destroy: u => {
        const x = u as CUnit | undefined;
        if (!x || x.dead || x.hp <= 0) return undefined;
        const copy = cb.copyOf(x);
        x.hp = 0;
        x.killer = self;
        if (cb.record) cb.frame({ t: 'destroy', uid: x.uid, by: self.uid }, `${cb.name(self)} knocks out ${cb.name(x)}`);
        return copy;
      },
      summonCopy: u => cb.summonCopy(self, u as CUnit),
      excavate: n => { if (cb.gaining(side, () => owner?.excavate?.(n))) cb.emit(side, { type: 'excavate' }); },
      hastenFossils: () => {},
      reviving: () => 0,
      shine: () => {},
      discover: () => {},
      choose: (_t, options, then) => then(cb.rng.int(options.length)),
      addItem: n => cb.gaining(side, () => owner?.addItem(n)),
      addCard: n => cb.gaining(side, () => owner?.addCard(n)),
      addMove: n => cb.gaining(side, () => owner?.addMove(n)),
      randomItem: (n, stats, badge, cost) => cb.gaining(side, () => owner?.randomItem(n, stats, badge, cost)),
      useItem: name => {
        const fx = ITEM_FX[name];
        if (!fx) return;
        const b = cb.sides[side].itemBonus ?? [0, 0], field = itemAura(cb.living(side).filter(u => !cb.mute.has(u.uid)));
        const trinkets = trinketItemExtra(cb.sides[side].trinkets, () => cb.living(side).map(u => u.card));
        const a = b[0] + field[0] + trinkets[0], h = b[1] + field[1] + trinkets[1];
        const ic: Ctx = { ...c, buff: (u, atk, hp) => c.buff(u, atk + a, hp + h) };
        for (let r = 0; r <= cb.extraTimes(side, 'combatUse'); r++) fx.use(ic, undefined);
      },
      randomPokemon: f => cb.gaining(side, () => owner?.randomPokemon(f)),
      getPair: () => {},
      discarded: () => 0,
      lobbyCards: () => owner?.lobby() ?? SHOP_CARDS.map(c => c.name),
      attackTarget: () => self.target,
      excess: () => self.excess ?? { n: 0, near: [] },
      destroyKiller: () => cb.destroyKiller(self),
      summon: (name, o) => cb.summon(self, name, o, from.shiny),
      attackNow: (u, t) => cb.attackOnce(u as CUnit, t as CUnit | undefined),
      trigger: (u, kind) => { if (u) cb.runTrigger(u as CUnit, kind); },
      triggerAtRandom: (u, kind) => { if (u) cb.runTrigger(u as CUnit, kind); },
      hand: unused => cb.handUnits(side).filter(u => !unused || !cb.fromHand[side].has(u.uid)),
      buffHand: () => {},
      summonFromHand: (u, o) => cb.summonFromHand(side, cb.handUnits(side).find(x => x.uid === u?.uid), o?.once ?? true, o?.times),
      hasTrigger: (u, kind) => hasTrigger(u.card, (u as CUnit).taught ?? [], kind, (u as CUnit).magnets) || (kind === 'aftermath' && !!(u as CUnit).granted?.length),
      extra: kind => cb.extraTimes(side, kind),
      fallen: type => cb.fainted[side].filter(n => isType(n, type)),
      returnFallen: n => { for (const f of cb.deities[side]?.fallen.slice(0, n) ?? []) cb.summon(self, f.card, { set: [f.atk, f.hp] }, f.shiny); },
      sleepAgain: () => cb.sleepAgain(self),
      progress: (u, key, d) => {
        const cu = u as CUnit, s = cu.src;
        if (s && owner) { s.prog[key] = (s.prog[key] ?? 0) + d; return s.prog[key]; }
        // No player to keep it (a ghost, a summoned copy): it counts on for this fight only, from what it had (Golisopod).
        const k = `prog:${key}`;
        cu.uses[k] = (cu.uses[k] ?? s?.prog[key] ?? 0) + d;
        return cu.uses[k];
      },
      teach: () => {},
      magnets: u => (u as CUnit).magnets?.length ?? 0,
      absorb: () => {},
      discoverMagnet: () => {},
    };
    return c;
  }
}

export const TRIGGER_NAMES: Record<TriggerKind, string> = {
  debut: 'Debut', chooseOne: 'Choose One', rest: 'Rest', anticipation: 'Start of turn', runaway: 'Runaway', teleport: 'Teleport',
  prankster: 'Prankster', aftermath: 'Aftermath', strike: 'Charge', moxie: 'Moxie', retaliate: 'Retaliate', activate: 'Activate',
};

export function simulate(a: CombatSide, b: CombatSide, seed: number, opts: CombatOptions = {}): CombatResult {
  return new Combat([a, b], new Rng(seed), opts).run();
}
