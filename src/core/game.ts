/**
 * The game: lobby, shared pool, shop, recruit actions, evolution, trainers, turns and matchmaking.
 * Pure TypeScript with no DOM; the UI, the AI and the balance scripts all drive it through these methods.
 */
import { CARDS, ITEMS, MVP_ROTATION, NEUTRAL_TYPES, RULES, SHOP_CARDS, TRAINERS, card, item, trainer } from './data';
import { CARD_FX, ITEM_FX, TAUGHT_FX, type Ctx, type FxUnit, type GameEvent, type TriggerKind } from './effects';
import { Combat, type CombatSide, type Owner } from './combat';
import { Rng } from './rng';
import type { CombatResult, HandCard, ItemSlot, Keyword, PType, Pending, Player, ShopSlot, Unit } from './types';
import { baseStats, gemStats, hasTrigger, isType, unitKeywords } from './units';

export interface PlayArgs {
  /** Board position to place a Pokémon (default: right end). */
  pos?: number;
  /** uid of the friendly Pokémon chosen as the effect's target. */
  target?: number;
  /** Shop slot chosen for Absorb. */
  shopSlot?: number;
  /** Hand index (after the played card leaves the hand) to discard for "Discard 1". null/undefined = don't discard. */
  discard?: number | null;
}

export interface Result { ok: boolean; error?: string }
const ok: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });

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
}


export class Game {
  rng: Rng;
  turn = 0;
  players: Player[] = [];
  pool: Record<string, number> = {};
  rotation: PType[] = MVP_ROTATION;
  phase: 'trainer' | 'recruit' | 'over' = 'trainer';
  ghost: { board: Unit[]; badge: number; name: string; gemBonus: [number, number] } | null = null;
  offers: string[][] = [];
  lastPairings: Pairing[] = [];
  eliminatedOrder: number[] = [];
  private uidSeq = 1;
  private idSeq = 1;
  private args: PlayArgs = {};
  readonly opts: GameOptions;

  constructor(opts: GameOptions) {
    this.opts = opts;
    this.rng = new Rng(opts.seed);
    for (const c of SHOP_CARDS) if (this.inRotation(c.name)) this.pool[c.name] = RULES.copies[c.badge - 1];
    const humans = opts.humans ?? 1;
    for (let i = 0; i < RULES.players; i++) {
      const human = i < humans;
      this.players.push({
        id: i, name: human ? opts.humanName ?? 'You' : 'Bot', human, trainer: '',
        hp: RULES.startHp, armor: 0, gold: 0, goldNext: 0, maxGoldBonus: 0, badge: 1, badgeCost: RULES.badgeCosts[1],
        board: [], hand: [], shop: [], itemShop: [], alive: true, placement: 0,
        shopBuff: [0, 0], darkBuff: [0, 0], gemBonus: [0, 0], counters: {}, turn: {}, powerUses: 0,
        lastOpponents: [], lastOpponentBoard: [], starter: null, fights: [], pending: [],
        stats: { gemsUsed: 0, pokemonBought: 0, itemsBought: 0, rerolls: 0, sells: 0, recoilTaken: 0, triples: 0, plays: 0 },
        difficulty: 'normal', log: [],
      });
    }
    // Bots get their offers when they pick, from the trainers still free.
    for (const p of this.players) {
      const forced = opts.trainers?.[p.id];
      this.offers.push(forced ? [forced] : p.human ? this.rng.sample(this.freeTrainers(), 4) : []);
    }
  }

  // ───────────────────────── helpers ─────────────────────────
  inRotation(name: string): boolean {
    return card(name).types.some(t => this.rotation.includes(t) || NEUTRAL_TYPES.includes(t));
  }
  player(pid: number): Player { return this.players[pid]; }
  get human(): Player | undefined { return this.players.find(p => p.human); }
  alive(): Player[] { return this.players.filter(p => p.alive); }
  newUid() { return this.uidSeq++; }
  newId() { return this.idSeq++; }

  newUnit(name: string, opts: { shiny?: boolean; bonus?: [number, number]; copies?: Record<string, number> } = {}): Unit {
    const [a, h] = baseStats(name, !!opts.shiny);
    return {
      uid: this.newUid(), card: name, atk: a + (opts.bonus?.[0] ?? 0), hp: h + (opts.bonus?.[1] ?? 0), shiny: !!opts.shiny,
      kw: [], taught: [], copies: opts.copies ?? {}, prog: {}, done: {}, nextCombatAtk: 0,
    };
  }

  findUnit(p: Player, uid: number | undefined): Unit | undefined {
    if (uid === undefined) return undefined;
    return p.board.find(u => u.uid === uid);
  }

  /** Every Pokémon in the hand, Boxed ones included. */
  handUnits(p: Player): Unit[] { return p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : [])); }
  /** Pokémon in the hand that can be used: a Boxed one can't be played or discarded and doesn't count for evolving. */
  readyUnits(p: Player): Unit[] { return p.hand.flatMap(h => (h.kind === 'unit' && !h.boxed ? [h.unit] : [])); }
  isBoxed(h: HandCard | undefined): boolean { return h?.kind === 'unit' && !!h.boxed; }
  canDiscard(p: Player, handIdx: number | null | undefined): handIdx is number {
    return handIdx !== null && handIdx !== undefined && !!p.hand[handIdx] && !this.isBoxed(p.hand[handIdx]);
  }

  /** Told of each effect about to trigger in the recruit phase, and how many times, so the UI can show it. */
  onTrigger?: (p: Player, u: Unit, kind: TriggerKind, times: number) => void;

  /**
   * Told of each evolution by triple or item, once the new Pokémon and its Present (null if the hand was
   * full) are in place, so the UI can show it.
   */
  onEvolve?: (p: Player, e: { from: Unit[]; item?: string; to: Unit; present: HandCard | null }) => void;

  /** Adds a card to the hand if there is room. Returns false if it fizzles. */
  addToHand(p: Player, h: HandCard): boolean {
    if (p.hand.length >= RULES.handSize) {
      if (h.kind === 'unit') this.returnCopies(h.unit);
      return false;
    }
    p.hand.push(h);
    return true;
  }

  returnCopies(u: Unit) {
    for (const [n, k] of Object.entries(u.copies)) if (n in this.pool) this.pool[n] += k;
    u.copies = {};
  }

  takeCopy(name: string): Record<string, number> {
    if ((this.pool[name] ?? 0) > 0) { this.pool[name]--; return { [name]: 1 }; }
    return {};
  }

  log(p: Player, text: string) { p.log.push(`T${this.turn}: ${text}`); if (p.log.length > 200) p.log.shift(); }

  /** Erika's Overgrowth: bought Grass Pokémon so far, and whether the 5 have been reached. */
  overgrowth(p: Player): { bought: number; active: boolean } {
    const bought = p.counters.grassBought ?? 0;
    return { bought, active: p.trainer === 'Erika' && bought >= RULES.overgrowthGrass };
  }

  extraTimes(p: Player, kind: TriggerKind): number {
    let n = kind === 'sendOut' && this.overgrowth(p).active ? 1 : 0;
    for (const u of p.board) if (CARD_FX[u.card]?.extra === kind) n += u.shiny ? 2 : 1;
    return n;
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
    p.armor = trainer(name).armor;
    if (this.players.every(x => x.trainer)) this.begin();
    return ok;
  }

  private begin() {
    this.phase = 'recruit';
    for (const p of this.players) {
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
    return Math.min(RULES.goldCap, RULES.startGold + Math.max(1, this.turn) - 1) + p.maxGoldBonus;
  }

  startTurn() {
    this.turn++;
    for (const p of this.alive()) {
      p.turn = {};
      p.powerUses = 0;
      p.gold = this.moneyMax(p) + p.goldNext;
      p.goldNext = 0;
      if (this.turn > 1 && p.badge < 6) p.badgeCost = Math.max(0, p.badgeCost - 1);
      for (const h of p.hand) {
        if (h.kind !== 'unit' || !h.boxed || h.boxed > this.turn) continue;
        delete h.boxed;
        this.log(p, `${h.unit.card} is unboxed`);
      }
      if (p.trainer === 'Flannery' && this.turn >= 4) this.flameCharge(p);
      if (p.trainer === 'Sonia' && this.turn % 2 === 1) this.starterCopy(p); // Turn 1's waits for her choice.
      const frozen = p.shop.some(s => s?.frozen) || p.itemShop.some(s => s?.frozen);
      if (frozen) {
        for (const s of p.shop) if (s) s.frozen = false;
        for (const s of p.itemShop) if (s) s.frozen = false;
        this.fillShop(p);
      } else this.refreshShop(p);
      for (const u of [...p.board]) if (p.board.includes(u)) this.runTrigger(p, u, 'anticipation');
      this.checkEvolutions(p);
    }
    this.phase = 'recruit';
  }

  /** Sonia's choices: Badge 1 Pokémon in the rotation that evolve twice (a stage 1 with a stage 3). */
  private starterLines(): string[] {
    const stages = (n: string): number => 1 + Math.max(0, ...card(n).evolutions.filter(e => CARDS.some(c => c.name === e.to && !c.special)).map(e => stages(e.to)));
    return CARDS.filter(c => c.badge === 1 && !c.from && !c.special && this.inRotation(c.name) && stages(c.name) >= 3).map(c => c.name);
  }

  /** Lucky Egg: a copy of her Pokémon on every odd turn, Boxed until the next one. */
  private starterCopy(p: Player) {
    if (!p.starter || p.hand.length >= RULES.handSize) return;
    this.addToHand(p, { kind: 'unit', unit: this.newUnit(p.starter, { copies: this.takeCopy(p.starter) }), boxed: this.turn + 1 });
    this.log(p, `Lucky Egg: got ${p.starter}`);
  }

  private flameCharge(p: Player) {
    if (p.hand.length >= RULES.handSize) return;
    const [name] = this.discoverOptions({ type: 'Fire', maxBadge: p.badge }, 1);
    if (!name) return;
    this.addToHand(p, { kind: 'unit', unit: this.newUnit(name, { copies: this.takeCopy(name) }) });
    this.log(p, `Flame Charge: got ${name}`);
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
      while (p.pending.length) this.choose(p.id, 0);
      p.turn.moved = 1;
    }
    this.checkOver(); // Recoil can be lethal.
  }

  /** Ends the recruit phase for everyone: AI turns, End of Turn effects, combat. */
  endTurn(ai?: (g: Game, p: Player) => void): Pairing[] {
    if (this.phase !== 'recruit') return [];
    for (const p of this.alive()) {
      if (!p.human && ai && !p.turn.moved) ai(this, p);
      while (p.pending.length) this.choose(p.id, 0);
    }
    // End of Turn (Rest)
    for (const p of this.alive()) {
      for (const u of [...p.board]) {
        if (!p.board.includes(u)) continue;
        const damp = p.turn.dampRock && isType(u.card, 'Water') ? p.turn.dampRock : 0;
        this.runTrigger(p, u, 'rest', damp);
      }
      this.checkEvolutions(p);
      while (p.pending.length) this.choose(p.id, 0);
    }
    // Recoil can be lethal.
    this.eliminateDead();
    if (this.checkOver()) return [];
    const pairings = this.combatPhase();
    this.lastPairings = pairings;
    if (!this.checkOver()) {
      if (this.opts.maxTurns && this.turn >= this.opts.maxTurns) this.finish();
      else this.startTurn();
    }
    return pairings;
  }

  checkOver(): boolean {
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
    this.ghost = { board: p.board.map(u => ({ ...u, kw: [...u.kw], taught: [...u.taught], prog: { ...u.prog }, done: { ...u.done }, copies: {} })), badge: p.badge, name: `${p.name} (ghost)`, gemBonus: [...p.gemBonus] };
    for (const u of p.board) this.returnCopies(u);
    for (const u of this.handUnits(p)) this.returnCopies(u);
    for (const s of p.shop) if (s) this.pool[s.card]++;
    p.shop = [];
    this.log(p, `Eliminated in place ${p.placement}`);
  }

  // ───────────────────────── combat phase ─────────────────────────
  private pair(): [Player, Player | 'ghost'][] {
    const live = this.rng.shuffle(this.alive());
    const pairs: [Player, Player | 'ghost'][] = [];
    if (live.length % 2 === 1) {
      const g = live.pop()!;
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

  side(p: Player): CombatSide {
    return {
      units: p.board, badge: p.badge, owner: this.owner(p), gemBonus: [...p.gemBonus],
      name: p.name,
    };
  }

  owner(p: Player): Owner {
    return {
      gems: n => { for (let i = 0; i < n; i++) this.addToHand(p, { kind: 'gem', id: this.newId() }); },
      goldNext: n => { p.goldNext += n; },
      darkBuff: (a, h) => this.applyDarkBuff(p, a, h),
      gemBonus: (a, h) => { p.gemBonus = [p.gemBonus[0] + a, p.gemBonus[1] + h]; },
      addItem: n => { this.addToHand(p, { kind: 'item', item: n, id: this.newId() }); },
      addCard: n => this.addCard(p, n),
      armor: n => { p.armor += n; },
      counter: (k, d) => { p.counters[k] = (p.counters[k] ?? 0) + d; return p.counters[k]; },
    };
  }

  private combatPhase(): Pairing[] {
    const out: Pairing[] = [];
    const cap = this.turn <= RULES.earlyDamageTurns ? RULES.earlyDamageCap : Infinity;
    const pairs = this.pair();
    for (const [a, b] of pairs) {
      const record = this.opts.record === true || (this.opts.record === 'human' && (a.human || (b !== 'ghost' && b.human)));
      let sideB: CombatSide;
      if (b === 'ghost') {
        const g = this.ghost!;
        sideB = { units: g.board, badge: g.badge, owner: null, gemBonus: g.gemBonus, name: g.name };
      } else sideB = this.side(b);
      const res = new Combat([this.side(a), sideB], this.rng.fork(), { record }).run();
      const dmg = Math.min(cap, res.damage);
      let damageTo: number | null = null;
      const vitals: Pairing['vitals'] = [{ hp: a.hp, armor: a.armor }, b === 'ghost' ? null : { hp: b.hp, armor: b.armor }];
      if (res.winner === 0 && b !== 'ghost') { this.damage(b, dmg); damageTo = b.id; }
      if (res.winner === 1) { this.damage(a, dmg); damageTo = a.id; }
      a.lastOpponents = [...a.lastOpponents, b === 'ghost' ? -1 : b.id].slice(-2);
      a.lastOpponentBoard = sideB.units.map(u => u.card);
      this.noteFight(a, sideB.name, res.winner === null ? null : res.winner === 0, damageTo === null ? 0 : dmg);
      if (b !== 'ghost') this.noteFight(b, a.name, res.winner === null ? null : res.winner === 1, damageTo === null ? 0 : dmg);
      if (b !== 'ghost') { b.lastOpponents = [...b.lastOpponents, a.id].slice(-2); b.lastOpponentBoard = a.board.map(u => u.card); }
      out.push({ a: a.id, b: b === 'ghost' ? 'ghost' : b.id, result: res, damageTo, damage: res.winner === null ? 0 : dmg, vitals });
    }
    for (const p of this.alive()) {
      for (const u of p.board) u.nextCombatAtk = 0;
      this.emit(p, { type: 'combatFought' });
    }
    this.eliminateDead();
    return out;
  }

  private noteFight(p: Player, opponent: string, won: boolean | null, damage: number) {
    p.fights = [...p.fights, { turn: this.turn, opponent, result: won === null ? 'drew' as const : won ? 'won' as const : 'lost' as const, damage }].slice(-5);
  }

  private damage(p: Player, n: number) {
    const fromArmor = Math.min(p.armor, n);
    p.armor -= fromArmor;
    p.hp -= n - fromArmor;
  }

  // ───────────────────────── shop ─────────────────────────
  shopSize(p: Player): number { return RULES.shopSlots[p.badge - 1] + (p.trainer === 'Karen' ? 1 : 0); }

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
  private shopSlot(p: Player, name: string): ShopSlot {
    const dark = isType(name, 'Dark') ? p.darkBuff : [0, 0];
    return { card: name, atk: p.shopBuff[0] + dark[0], hp: p.shopBuff[1] + dark[1], frozen: false, id: this.newId() };
  }

  private slotFilter(p: Player, i: number, exactBadge: boolean) {
    const karenSlot = p.trainer === 'Karen' && i === this.shopSize(p) - 1;
    return (n: string) => {
      const b = card(n).badge;
      if (exactBadge ? b !== p.badge : b > p.badge) return false;
      if (karenSlot && !isType(n, 'Dark')) return false;
      return true;
    };
  }

  /** Fills empty slots (after a freeze or a new badge). */
  fillShop(p: Player, exactBadge = false) {
    const size = this.shopSize(p);
    while (p.shop.length < size) p.shop.push(null);
    for (let i = 0; i < size; i++) if (!p.shop[i]) p.shop[i] = this.rollCard(p, this.slotFilter(p, i, exactBadge));
    const isz = RULES.itemSlots[p.badge - 1];
    while (p.itemShop.length < isz) p.itemShop.push(null);
    const have = new Set(p.itemShop.filter(Boolean).map(s => s!.item));
    const elig = this.rng.shuffle(this.eligibleItems(p).filter(n => !have.has(n)));
    for (let i = 0; i < isz; i++) if (!p.itemShop[i]) { const n = elig.shift(); p.itemShop[i] = n ? { item: n, frozen: false, id: this.newId() } : null; }
  }

  refreshShop(p: Player, exactBadge = false) {
    for (const s of p.shop) if (s) this.pool[s.card]++;
    p.shop = [];
    p.itemShop = [];
    this.fillShop(p, exactBadge);
  }

  /** Items that can appear for this player (items.md §5). */
  eligibleItems(p: Player): string[] {
    const boardTypes = new Set(p.board.flatMap(u => card(u.card).types));
    const owned = new Set([...p.board, ...this.readyUnits(p)].filter(u => !u.shiny).map(u => u.card));
    return ITEMS.filter(i => {
      if (i.badge > p.badge) return false;
      if (i.kind === 'Neutral') return true;
      if (i.kind === 'Type') return !!i.type && boardTypes.has(i.type);
      return (i.evolutions ?? []).some(e => owned.has(e.from) && this.inRotation(e.to));
    }).map(i => i.name);
  }

  // ───────────────────────── actions ─────────────────────────
  private guard(pid: number): Player | null {
    const p = this.player(pid);
    if (this.phase !== 'recruit' || !p.alive) return null;
    return p;
  }

  buyCost(p: Player, slot: ShopSlot): number {
    let cost = RULES.buyCost;
    if (isType(slot.card, 'Fighting')) cost -= p.turn.fightingDiscount ?? 0;
    return Math.max(0, cost);
  }

  buy(pid: number, i: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const s = p.shop[i]; if (!s) return fail('Empty slot');
    if (p.hand.length >= RULES.handSize) return fail('Hand is full');
    const cost = this.buyCost(p, s);
    if (p.gold < cost) return fail('Not enough money');
    p.gold -= cost;
    if (isType(s.card, 'Fighting') && p.turn.fightingDiscount) p.turn.fightingDiscount = 0;
    p.shop[i] = null;
    const u = this.newUnit(s.card, { bonus: [s.atk, s.hp], copies: { [s.card]: 1 } });
    p.hand.push({ kind: 'unit', unit: u });
    p.stats.pokemonBought++;
    if (p.trainer === 'Erika' && isType(s.card, 'Grass') && (p.counters.grassBought = (p.counters.grassBought ?? 0) + 1) === RULES.overgrowthGrass) this.log(p, 'Overgrowth is active');
    this.log(p, `Bought ${s.card}`);
    this.emit(p, { type: 'buy', unit: u });
    this.checkEvolutions(p);
    return ok;
  }

  buyItem(pid: number, i: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const s = p.itemShop[i]; if (!s) return fail('Empty slot');
    if (p.hand.length >= RULES.handSize) return fail('Hand is full');
    const cost = item(s.item).cost;
    if (p.gold < cost) return fail('Not enough money');
    p.gold -= cost;
    p.itemShop[i] = null;
    p.hand.push({ kind: 'item', item: s.item, id: this.newId() });
    p.stats.itemsBought++;
    this.log(p, `Bought ${s.item}`);
    this.emit(p, { type: 'buyItem' });
    this.checkEvolutions(p);
    return ok;
  }

  sell(pid: number, uid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const idx = p.board.findIndex(u => u.uid === uid);
    if (idx < 0) return fail('Not on your board');
    const u = p.board[idx];
    p.board.splice(idx, 1);
    p.gold += RULES.sellValue;
    if (!p.turn.sold) {
      const persian = p.board.filter(x => x.card === 'Persian');
      p.gold += persian.reduce((n, x) => n + (x.shiny ? 2 : 1), 0);
    }
    p.turn.sold = (p.turn.sold ?? 0) + 1;
    this.log(p, `Sold ${u.card}`);
    this.runTrigger(p, u, 'runaway');
    if (u.card === 'Pidgeotto') p.counters.pidgeottoSold = (p.counters.pidgeottoSold ?? 0) + 1;
    this.returnCopies(u);
    p.stats.sells++;
    this.emit(p, { type: 'sell', unit: u });
    return ok;
  }

  reroll(pid: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const vulpix = p.board.some(u => u.card === 'Vulpix') && !p.turn.vulpix;
    if (vulpix) { p.turn.vulpix = 1; this.recoil(p, 1); if (!p.alive) return ok; }
    else { if (p.gold < RULES.rerollCost) return fail('Not enough money'); p.gold -= RULES.rerollCost; }
    this.refreshShop(p);
    p.turn.rerolled = 1;
    p.stats.rerolls++;
    this.emit(p, { type: 'reroll' });
    return ok;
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
    if (p.gold < p.badgeCost) return fail('Not enough money');
    p.gold -= p.badgeCost;
    p.badge++;
    p.badgeCost = p.badge < 6 ? RULES.badgeCosts[p.badge] : 0;
    this.log(p, `Earned Badge ${p.badge}`);
    return ok;
  }

  move(pid: number, from: number, to: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    if (from < 0 || from >= p.board.length) return fail('Bad position');
    const [u] = p.board.splice(from, 1);
    p.board.splice(Math.max(0, Math.min(to, p.board.length)), 0, u);
    return ok;
  }

  /** Plays a card from the hand: a Pokémon to the board, an item, a Gem, or a Present. */
  play(pid: number, handIdx: number, args: PlayArgs = {}): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const h = p.hand[handIdx]; if (!h) return fail('No such card');
    if (h.kind === 'unit' && h.boxed) return fail(`${h.unit.card} is Boxed until turn ${h.boxed}`);
    if (h.kind === 'unit') return this.playUnit(p, handIdx, args);
    if (h.kind === 'gem') {
      const t = this.findUnit(p, args.target) ?? this.rng.pick(p.board);
      if (!t) return fail('No Pokémon to use the Gem on');
      p.hand.splice(handIdx, 1);
      this.useGem(p, t);
      return ok;
    }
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
    return ok;
  }

  private playUnit(p: Player, handIdx: number, args: PlayArgs): Result {
    if (p.board.length >= RULES.boardSize) return fail('Board is full');
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'unit' }>;
    const u = h.unit;
    p.hand.splice(handIdx, 1);
    const pos = Math.max(0, Math.min(args.pos ?? p.board.length, p.board.length));
    p.board.splice(pos, 0, u);
    p.stats.plays++;
    this.log(p, `Played ${u.card}`);
    this.args = args;
    const fx = CARD_FX[u.card];
    const m = u.shiny ? 2 : 1;
    try {
      if (fx?.recoil) {
        this.recoil(p, fx.recoil[0]);
        if (!p.alive) return ok;
        fx.recoil[1](this.ctx(p, u, m));
      }
      if (fx?.discard1 && this.canDiscard(p, args.discard)) {
        this.discard(p, args.discard);
        fx.discard1(this.ctx(p, u, m));
      }
      if (fx?.absorb) {
        for (let i = 0; i < fx.absorb; i++) {
          const got = this.absorb(p, u, 'choose', i === 0 ? args.shopSlot : undefined);
          if (got && fx.afterAbsorb) fx.afterAbsorb(this.ctx(p, u, m), got[0], got[1]);
        }
      }
      if (fx?.sendOut) {
        let bonus = 0;
        if (isType(u.card, 'Grass') && p.turn.grassySeed) { bonus = 1; p.turn.grassySeed--; }
        this.runTrigger(p, u, 'sendOut', bonus);
      }
    } finally {
      this.args = {};
    }
    this.emit(p, { type: 'play', unit: u });
    if (isType(u.card, 'Psychic')) {
      for (const g of p.board) {
        if (g === u) continue;
        if (g.card === 'Grumpig' && !p.turn[`grumpig${g.uid}`]) {
          p.turn[`grumpig${g.uid}`] = 1;
          const gm = g.shiny ? 2 : 1;
          p.pending.push({
            kind: 'discard', uid: g.uid, title: 'Grumpig: discard a card to give 2 friendly Psychic Pokémon +2/+2?',
            resolve: i => {
              if (!this.canDiscard(p, i)) return;
              this.discard(p, i);
              for (const t of this.rng.sample(p.board.filter(x => isType(x.card, 'Psychic')), 2)) this.buffUnit(p, t, 2 * gm, 2 * gm);
            },
          });
        }
        if (g.card === 'Mewtwo') {
          p.pending.push({ kind: 'discard', uid: g.uid, title: 'Mewtwo: discard a card?', resolve: i => { if (this.canDiscard(p, i)) this.discard(p, i); } });
        }
      }
    }
    this.checkEvolutions(p);
    return ok;
  }

  private useItem(p: Player, handIdx: number, args: PlayArgs): Result {
    const h = p.hand[handIdx] as Extract<HandCard, { kind: 'item' }>;
    const def = item(h.item);
    if (def.kind === 'Evolution') return fail('Evolution items are used automatically when you have 2 copies of a Pokémon that uses them');
    const fx = ITEM_FX[h.item];
    if (!fx) return fail('No effect');
    const pseudo = this.newUnit('Magikarp');
    pseudo.uid = -1; pseudo.card = '';
    const probe = this.ctx(p, pseudo, 1);
    let target: Unit | undefined;
    if (fx.target) {
      const valid = p.board.filter(u => fx.target!(probe, u));
      if (!valid.length) return fail('No valid target');
      target = valid.find(u => u.uid === args.target) ?? this.rng.pick(valid);
    }
    p.hand.splice(handIdx, 1);
    this.log(p, `Used ${h.item}${target ? ` on ${target.card}` : ''}`);
    this.args = { ...args, target: target?.uid };
    try {
      const c = this.ctx(p, pseudo, 1);
      switch (h.item) {
        case 'Odd Incense':
          for (const u of this.readyUnits(p)) this.runTrigger(p, u, 'teleport');
          break;
        case 'Black Sludge': {
          const t = target!;
          this.runTrigger(p, t, 'aftermath');
          const i = p.board.indexOf(t);
          if (i >= 0) p.board.splice(i, 1);
          this.returnCopies(t);
          for (const u of p.board) if (isType(u.card, 'Dark')) this.buffUnit(p, u, 3, 3);
          break;
        }
        case 'X Attack': target!.nextCombatAtk += 4; break;
        case 'Escape Rope': this.refreshShop(p, true); break;
        case 'Great Ball': this.discover(p, 'pokemon', { badge: p.badge }, 'Great Ball: Discover a Pokémon'); break;
        case 'Rare Candy': this.evolveSingle(p, target!); break;
        default:
          if (fx.discard1) {
            if (!this.canDiscard(p, args.discard)) break;
            this.discard(p, args.discard);
          }
          fx.use(c, target);
      }
    } finally {
      this.args = {};
    }
    if (!p.alive) return ok;
    this.checkEvolutions(p);
    return ok;
  }

  /** Discards from the hand (Teleport, GDD A8). */
  discard(p: Player, handIdx: number) {
    const [h] = p.hand.splice(handIdx, 1);
    if (!h) return;
    if (h.kind === 'unit') {
      this.log(p, `Discarded ${h.unit.card}`);
      this.runTrigger(p, h.unit, 'teleport');
      if (h.unit.card === 'Abra') p.counters.abraDiscarded = (p.counters.abraDiscarded ?? 0) + 1;
      this.returnCopies(h.unit);
      this.emit(p, { type: 'discard', unit: h.unit });
    } else {
      this.log(p, `Discarded ${h.kind === 'gem' ? 'a Gem' : h.kind === 'present' ? 'a Present' : h.item}`);
      this.emit(p, { type: 'discard', unit: null });
    }
  }

  useGem(p: Player, t: Unit) {
    const [a, h] = gemStats(p.gemBonus, t.card, t.shiny, p.board);
    this.buffUnit(p, t, a, h);
    p.stats.gemsUsed++;
    this.emit(p, { type: 'gemUsed', target: t });
  }

  recoil(p: Player, n: number) {
    if (p.board.some(u => u.card === 'Torkoal') && !p.turn.torkoal) {
      p.turn.torkoal = 1;
    } else {
      const fromArmor = Math.min(p.armor, n);
      p.armor -= fromArmor;
      p.hp -= n - fromArmor;
    }
    p.stats.recoilTaken += n;
    this.emit(p, { type: 'recoil', amount: n });
    // Recoil can be lethal, and it eliminates you on the spot (decided).
    if (p.hp <= 0 && p.alive) {
      this.log(p, 'Knocked out by Recoil');
      this.eliminate(p);
      this.checkOver();
    }
  }

  absorb(p: Player, into: FxUnit, how: 'choose' | 'highestHp', slot?: number): [number, number] | null {
    const live = p.shop.map((s, i) => ({ s, i })).filter((x): x is { s: ShopSlot; i: number } => !!x.s);
    if (!live.length) return null;
    const stat = (s: ShopSlot) => { const c = card(s.card); return [c.atk + s.atk, c.hp + s.hp] as [number, number]; };
    let pick = slot !== undefined ? live.find(x => x.i === slot) : undefined;
    if (!pick) {
      const key = how === 'highestHp' ? (x: { s: ShopSlot }) => stat(x.s)[1] * 100 + stat(x.s)[0] : (x: { s: ShopSlot }) => stat(x.s)[0] + stat(x.s)[1];
      pick = live.reduce((a, b) => (key(b) > key(a) ? b : a));
    }
    const [a, h] = stat(pick.s);
    p.shop[pick.i] = null;
    this.pool[pick.s.card]++;
    this.buffUnit(p, into as Unit, a, h);
    this.log(p, `${into.card} absorbed ${pick.s.card} (+${a}/+${h})`);
    this.emit(p, { type: 'absorb', by: into, atk: a, hp: h });
    return [a, h];
  }

  buffUnit(p: Player, u: Unit, atk: number, hp: number, fromFlareon = false) {
    const before = u.atk;
    u.atk = Math.max(0, u.atk + atk);
    u.hp = Math.max(1, u.hp + hp);
    if (u.atk > before && p.board.includes(u)) this.emit(p, { type: 'atkGain', unit: u, amount: u.atk - before, fromFlareon });
  }

  applyDarkBuff(p: Player, a: number, h: number) {
    p.darkBuff = [p.darkBuff[0] + a, p.darkBuff[1] + h];
    for (const u of [...p.board, ...this.handUnits(p)]) if (isType(u.card, 'Dark')) { u.atk += a; u.hp += h; }
    for (const s of p.shop) if (s && isType(s.card, 'Dark')) { s.atk += a; s.hp += h; }
  }

  addCard(p: Player, name: string, bonus?: [number, number]) {
    const u = this.newUnit(name, { copies: this.takeCopy(name), bonus });
    if (this.addToHand(p, { kind: 'unit', unit: u })) this.checkEvolutions(p);
  }

  // ───────────────────────── Discover ─────────────────────────
  discoverOptions(f: { maxBadge?: number; badge?: number; type?: PType; names?: string[] }, n = 3): string[] {
    const cands = SHOP_CARDS.filter(c => (this.pool[c.name] ?? 0) > 0
      && (f.badge === undefined || c.badge === f.badge)
      && (f.maxBadge === undefined || c.badge <= f.maxBadge)
      && (f.type === undefined || c.types.includes(f.type))).map(c => c.name);
    return this.rng.sample(cands, n);
  }

  /** With `then`, the choice goes to it instead of the hand. */
  pushDiscover(p: Player, options: string[], title: string, bonus?: [number, number], then?: (name: string) => void) {
    if (!options.length) return;
    p.pending.push({
      kind: 'discover', what: 'pokemon', title, options, bonus,
      resolve: i => {
        const name = options[i] ?? options[0];
        this.log(p, `Discovered ${name}`);
        if (then) return then(name);
        this.addToHand(p, { kind: 'unit', unit: this.newUnit(name, { copies: this.takeCopy(name), bonus }) });
      },
    });
  }

  discover(p: Player, kind: 'pokemon' | 'item', f: { maxBadge?: number; badge?: number; type?: PType; names?: string[] }, title: string) {
    if (kind === 'item') {
      const options = this.rng.sample(f.names ?? ITEMS.filter(i => i.kind === 'Evolution').map(i => i.name), 3);
      p.pending.push({
        kind: 'discover', what: 'item', title, options,
        resolve: i => { this.addToHand(p, { kind: 'item', item: options[i] ?? options[0], id: this.newId() }); this.checkEvolutions(p); },
      });
      return;
    }
    const filter = { ...f, maxBadge: f.maxBadge ?? (f.badge === undefined ? p.badge : undefined) };
    this.pushDiscover(p, this.discoverOptions(filter), title);
  }

  choose(pid: number, choice: number | null): Result {
    const p = this.player(pid);
    const pd = p.pending.shift();
    if (!pd) return fail('Nothing to choose');
    if (pd.kind === 'discard') pd.resolve(choice);
    else pd.resolve?.(choice ?? 0);
    this.checkEvolutions(p);
    return ok;
  }

  // ───────────────────────── evolution (GDD §8) ─────────────────────────
  /** What a triple (or Rare Candy) of this card becomes. */
  tripleResult(name: string): { to: string; shiny: boolean }[] {
    const c = card(name);
    const t = c.evolutions.find(e => e.method === 'triple');
    if (t) return [{ to: t.to, shiny: false }];
    const forms = CARDS.filter(x => x.specialFrom === name);
    if (forms.length) return forms.map(f => ({ to: f.name, shiny: false }));
    return [{ to: name, shiny: true }];
  }

  private merge(units: Unit[], to: string, shiny: boolean): Unit {
    let ba = 0, bh = 0;
    const copies: Record<string, number> = {};
    const kw = new Set<Keyword>(), taught = new Set<Unit['taught'][number]>();
    for (const u of units) {
      const [a, h] = baseStats(u.card, u.shiny);
      ba += u.atk - a; bh += u.hp - h;
      for (const [n, k] of Object.entries(u.copies)) copies[n] = (copies[n] ?? 0) + k;
      for (const k of u.kw) kw.add(k);
      for (const t of u.taught) taught.add(t);
    }
    const nu = this.newUnit(to, { shiny, bonus: [Math.max(0, ba), Math.max(0, bh)], copies });
    nu.kw = [...kw];
    nu.taught = [...taught];
    return nu;
  }

  /** Owned copies of a card that can still evolve, board first then hand, left to right. */
  private evolvable(p: Player, name: string): Unit[] {
    return [...p.board, ...this.readyUnits(p)].filter(u => u.card === name && !u.shiny && !card(u.card).special);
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
    if (p.hand.length < RULES.handSize) p.hand.push({ kind: 'unit', unit: u });
    else if (p.board.length < RULES.boardSize) p.board.push(u);
    else this.returnCopies(u);
  }

  /** The reward for evolving: a Present for one badge above yours now, however late it is opened. */
  private givePresent(p: Player, from: string): HandCard | null {
    const present: HandCard = { kind: 'present', badge: Math.min(6, p.badge + 1), from, id: this.newId() };
    if (this.addToHand(p, present)) return present;
    this.log(p, 'No room in hand for the Present');
    return null;
  }

  checkEvolutions(p: Player) {
    for (let guard = 0; guard < 20; guard++) {
      if (!this.stoneStep(p) && !this.tripleStep(p)) return;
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
      const nu = this.merge(pair, e.to, false);
      this.placeEvolved(p, nu);
      p.stats.triples++;
      this.log(p, `${e.from} evolved into ${e.to} with a ${h.item}!`);
      const present = this.givePresent(p, e.from);
      this.onEvolve?.(p, { from: pair, item: h.item, to: nu, present });
      return true;
    }
    return false;
  }

  private tripleStep(p: Player): boolean {
    const counts = new Map<string, Unit[]>();
    for (const u of [...p.board, ...this.readyUnits(p)]) {
      if (u.shiny || card(u.card).special) continue;
      counts.set(u.card, [...(counts.get(u.card) ?? []), u]);
    }
    for (const [name, units] of counts) {
      if (units.length < 3) continue;
      const three = units.slice(0, 3);
      this.removeOwned(p, three);
      const results = this.tripleResult(name);
      p.stats.triples++;
      const make = (r: { to: string; shiny: boolean }) => {
        const nu = this.merge(three, r.to, r.shiny);
        this.placeEvolved(p, nu);
        this.log(p, `Triple! 3 ${name} became ${r.shiny ? 'Shiny ' : ''}${r.to}`);
        const present = this.givePresent(p, name);
        this.onEvolve?.(p, { from: three, to: nu, present });
      };
      if (results.length > 1) {
        p.pending.unshift({ kind: 'form', title: `Triple! Choose ${name}'s form`, options: results.map(r => r.to), resolve: i => make(results[i] ?? results[0]) });
      } else make(results[0]);
      return true;
    }
    return false;
  }

  /** Rare Candy (GDD §8.4): default branch, no Present. */
  private evolveSingle(p: Player, u: Unit) {
    if (u.shiny || card(u.card).special) return;
    const results = this.tripleResult(u.card);
    const make = (r: { to: string; shiny: boolean }) => {
      const nu = this.merge([u], r.to, r.shiny);
      const i = p.board.indexOf(u);
      if (i >= 0) p.board[i] = nu; else this.placeEvolved(p, nu);
      this.log(p, `Rare Candy: ${u.card} became ${r.shiny ? 'Shiny ' : ''}${r.to}`);
    };
    if (results.length > 1) p.pending.unshift({ kind: 'form', title: `Rare Candy: choose ${u.card}'s form`, options: results.map(r => r.to), resolve: i => make(results[i] ?? results[0]) });
    else make(results[0]);
  }

  // ───────────────────────── trainer powers ─────────────────────────
  powerInfo(p: Player): { usable: boolean; cost: number; needsTarget: boolean; needsDiscard?: boolean; reason?: string } {
    const t = trainer(p.trainer);
    if (t.kind !== 'active') return { usable: false, cost: 0, needsTarget: false, reason: 'Passive' };
    const needsDiscard = p.trainer === 'Sabrina';
    const needsTarget = !['Nemona', 'Cynthia', 'Sabrina'].includes(p.trainer);
    let reason: string | undefined;
    if (p.powerUses >= 1) reason = 'Already used this turn';
    else if (p.gold < t.cost) reason = 'Not enough money';
    else if (needsDiscard && !p.hand.some((_, i) => this.canDiscard(p, i))) reason = 'No card to discard';
    else if (needsTarget && !p.board.some(u => this.canTarget(p, u))) reason = p.trainer === 'Nessa' ? 'No Rest Pokémon' : 'No Pokémon on board';
    else if (p.trainer === 'Nemona' && !this.copycatOptions(p).some(n => this.pool[n] > 0 || p.shop.some(s => s?.card === n))) reason = 'No opponent board to copy yet';
    return { usable: !reason, cost: t.cost, needsTarget, needsDiscard, reason };
  }

  /** Maylene's Bulk Up: +1/+1 on turn 1 and 1 more each turn, doubled for a Fighting Pokémon. */
  bulkUpBonus(u: Unit): number {
    return Math.max(1, this.turn) * (isType(u.card, 'Fighting') ? 2 : 1);
  }

  /** Whether the player's trainer power may be aimed at this Pokémon. */
  canTarget(p: Player, u: Unit): boolean {
    if (p.trainer === 'Nessa') return hasTrigger(u.card, u.taught, 'rest');
    return true;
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
    for (const s of p.shop) if (s) this.pool[s.card]++;
    const names = this.copycatOptions(p);
    const chosen: number[] = [];
    for (const i of this.rng.shuffle(names.map((_, i) => i))) {
      if (chosen.length >= this.shopSize(p)) break;
      if (this.pool[names[i]] > 0) { this.pool[names[i]]--; chosen.push(i); }
    }
    p.shop = chosen.sort((a, b) => a - b).map(i => this.shopSlot(p, names[i]));
  }

  usePower(pid: number, targetUid?: number, discardIdx?: number): Result {
    const p = this.guard(pid); if (!p) return fail('Not your recruit phase');
    const info = this.powerInfo(p);
    if (!info.usable) return fail(info.reason ?? 'Cannot use');
    if (info.needsDiscard && !this.canDiscard(p, discardIdx)) return fail('Choose a card to discard');
    const t = trainer(p.trainer);
    const pick = () => p.board.find(u => u.uid === targetUid && this.canTarget(p, u)) ?? this.rng.pick(p.board.filter(u => this.canTarget(p, u)))!;
    switch (p.trainer) {
      case 'Nessa': this.runTrigger(p, pick(), 'rest'); break;
      case 'Cynthia': p.maxGoldBonus++; break;
      case 'Maylene': {
        const u = pick();
        const n = this.bulkUpBonus(u);
        this.buffUnit(p, u, n, n);
        break;
      }
      case 'Nemona': this.copycat(p); break;
      case 'Sabrina': {
        this.discard(p, discardIdx!);
        const [name] = this.discoverOptions({ type: 'Psychic', maxBadge: p.badge }, 1);
        if (name) this.addToHand(p, { kind: 'unit', unit: this.newUnit(name, { copies: this.takeCopy(name) }) });
        break;
      }
      default: return fail('Not an active power');
    }
    p.gold -= t.cost;
    p.powerUses++;
    this.log(p, `Used ${t.power}`);
    this.checkEvolutions(p);
    return ok;
  }

  // ───────────────────────── triggers and events (recruit) ─────────────────────────
  runTrigger(p: Player, u: Unit, kind: TriggerKind, bonusTimes = 0) {
    const fx = CARD_FX[u.card];
    const own = fx?.[kind] as ((c: Ctx) => void) | undefined;
    const taught = u.taught.map(t => TAUGHT_FX[t][kind as 'rage' | 'strike' | 'moxie']).filter((f): f is (c: Ctx) => void => !!f);
    if (!own && !taught.length) return;
    const reps = 1 + this.extraTimes(p, kind) + bonusTimes;
    this.onTrigger?.(p, u, kind, reps);
    const m = u.shiny ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      if (own) own(this.ctx(p, u, m));
      for (const f of taught) f(this.ctx(p, u, 1));
      if (kind === 'sendOut' || kind === 'aftermath') this.emit(p, { type: kind, unit: u });
    }
  }

  emit(p: Player, ev: GameEvent) {
    for (const u of [...p.board]) {
      if (!p.board.includes(u)) continue;
      const fx = CARD_FX[u.card];
      const h = fx?.on?.[ev.type] as ((c: Ctx, e: GameEvent) => void) | undefined;
      if (h) h(this.ctx(p, u, u.shiny ? 2 : 1), ev);
      const tr = fx?.training;
      if (tr && !u.done[tr.key]) {
        const c = this.ctx(p, u, u.shiny ? 2 : 1);
        const k = tr.count(c, ev);
        if (k > 0) {
          u.prog[tr.key] = (u.prog[tr.key] ?? 0) + k;
          if (u.prog[tr.key] >= tr.goal) {
            u.done[tr.key] = true;
            this.log(p, `${u.card} completed its Training`);
            tr.reward(c);
            this.emit(p, { type: 'trainingComplete', unit: u });
          }
        }
      }
    }
  }

  ctx(p: Player, self: Unit, m: number): Ctx {
    const g = this;
    const list = (u: FxUnit | FxUnit[] | undefined) => (u === undefined ? [] : Array.isArray(u) ? u : [u]) as Unit[];
    const c: Ctx = {
      mode: 'recruit', self, m, rng: g.rng,
      friends: f => p.board.filter(u => !f || f(u)),
      others: f => p.board.filter(u => u.uid !== self.uid && (!f || f(u))),
      enemies: () => [],
      is: (u, ...types) => isType(u.card, ...types),
      has: (u, kw) => !!(u as Unit).kw && unitKeywords(u as Unit).includes(kw),
      buff: (u, a, h) => { for (const x of list(u)) g.buffUnit(p, x, a, h, self.card === 'Flareon'); },
      give: (u, kw) => { const x = u as Unit | undefined; if (x && !unitKeywords(x).includes(kw)) x.kw.push(kw); },
      damage: () => {},
      target: f => {
        const chosen = p.board.find(u => u.uid === g.args.target);
        if (chosen && f(chosen)) return chosen;
        return g.rng.pick(p.board.filter(f));
      },
      random: l => g.rng.pick(l),
      adjacent: u => { const i = p.board.indexOf(u as Unit); return i < 0 ? [] : [p.board[i - 1], p.board[i + 1]].filter((x): x is Unit => !!x); },
      gems: n => { for (let i = 0; i < n; i++) g.addToHand(p, { kind: 'gem', id: g.newId() }); },
      useGem: u => g.useGem(p, u as Unit),
      goldNow: n => { p.gold += n; },
      goldNext: n => { p.goldNext += n; },
      unspentGold: () => p.gold,
      rerolledThisTurn: () => !!p.turn.rerolled,
      shopBuff: (a, h, scope) => {
        if (scope === 'forever') p.shopBuff = [p.shopBuff[0] + a, p.shopBuff[1] + h];
        for (const s of p.shop) if (s) { s.atk += a; s.hp += h; }
      },
      darkBuff: (a, h) => g.applyDarkBuff(p, a, h),
      gemBonus: (a, h) => { p.gemBonus = [p.gemBonus[0] + a, p.gemBonus[1] + h]; },
      armor: n => { p.armor += n; },
      counter: (key, d = 0) => {
        if (key.startsWith('turn:')) { const k = key.slice(5); p.turn[k] = (p.turn[k] ?? 0) + d; return p.turn[k]; }
        p.counters[key] = (p.counters[key] ?? 0) + d; return p.counters[key];
      },
      recoil: n => g.recoil(p, n),
      absorb: (into, how) => g.absorb(p, into, how, how === 'choose' ? g.args.shopSlot : undefined),
      discover: (kind, f, title) => g.discover(p, kind, f, title),
      addItem: n => { g.addToHand(p, { kind: 'item', item: n, id: g.newId() }); },
      addCard: (n, bonus) => g.addCard(p, n, bonus),
      attackNow: () => {},
      trigger: (u, kind) => { if (u) g.runTrigger(p, u as Unit, kind); },
      hasTrigger: (u, kind) => hasTrigger(u.card, (u as Unit).taught ?? [], kind),
      progress: (u, key, d) => { const x = u as Unit; x.prog[key] = (x.prog[key] ?? 0) + d; return x.prog[key]; },
      isDone: (u, key) => !!(u as Unit).done?.[key],
      markDone: (u, key) => { (u as Unit).done[key] = true; },
      emit: ev => g.emit(p, ev),
      flag: () => false,
      teach: (u, t) => { const x = u as Unit; if (!x.taught.includes(t)) x.taught.push(t); },
      log: text => g.log(p, text),
    };
    return c;
  }

  /** Effective text a pending discard or form choice needs from the UI. */
  get pendingFor(): Pending | undefined { return this.human?.pending[0]; }
}
