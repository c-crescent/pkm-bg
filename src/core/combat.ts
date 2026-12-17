/**
 * Deterministic combat simulator (GDD §6.1). Combat runs on copies of the boards; "permanently" effects
 * also write to the source units, and owner effects (Gems, lasting Dark buffs, items) go through the Owner interface.
 */
import { RULES, card, typeMultiplier } from './data';
import { CARD_FX, TAUGHT_FX, type Ctx, type FxUnit, type ExtraKind, type GameEvent, type TriggerKind } from './effects';
import { Rng } from './rng';
import type { CombatEvent, CombatFrame, CombatResult, CombatUnitView, HandCard, Keyword, PType, Taught, Unit } from './types';
import { baseStats, damageBadge, gemStats, hasTrigger, isType, unitKeywords } from './units';
import { KEYWORD_NAMES } from './types';

/** What combat can change outside the fight, for a live player. Ghosts have no owner. */
export interface Owner {
  /** The hand, so the fight can show what an effect added. */
  hand(): readonly HandCard[];
  gems(n: number): void;
  darkBuff(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  addItem(name: string): void;
  addCard(name: string): void;
  randomItem(n: number): void;
  randomPokemon(type: PType): string | undefined;
}

export interface CombatSide {
  units: Unit[];
  badge: number;
  owner: Owner | null;
  gemBonus: [number, number];
  name: string;
  /** What Dark tokens summoned in this fight start with. */
  darkBuff?: [number, number];
  /** The player's game-long and this turn's counters, only read here. */
  counters?: Record<string, number>;
  turn?: Record<string, number>;
}

export interface CUnit extends FxUnit {
  side: 0 | 1;
  maxHp: number;
  kw: Set<Keyword>;
  startKw: Set<Keyword>;
  taught: Taught[];
  src: Unit | null;
  revived: boolean;
  /** Times it came back with full HP (Ho-Oh). */
  returns: number;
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
  private record: boolean;
  private attacks = 0;
  private maxAttacks: number;
  private tokens = 0;
  /** The Pokémon taking its turn to attack, until it faints. */
  private attacker?: CUnit;
  private mute: Set<number>;
  turnSide: 0 | 1 = 0;

  constructor(readonly sides: [CombatSide, CombatSide], readonly rng: Rng, opts: CombatOptions = {}) {
    this.record = opts.record ?? false;
    this.maxAttacks = opts.maxAttacks ?? 300;
    this.mute = opts.mute ?? new Set();
    for (const s of [0, 1] as const) {
      this.boards[s] = sides[s].units.map(u => this.makeUnit(u, s));
    }
  }

  private makeUnit(u: Unit, side: 0 | 1): CUnit {
    const kw = new Set(this.mute.has(u.uid) ? [] : unitKeywords(u));
    return {
      uid: u.uid, card: u.card, atk: u.atk, hp: u.hp, maxHp: u.hp, shiny: u.shiny, side,
      kw, startKw: new Set(kw), taught: [...u.taught], src: u, revived: false, returns: 0, dead: false, right: [],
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

  /** Puts a token next to `by`, if there is room. A Shiny's tokens are Shiny, with its bonus doubled. */
  summon(by: CUnit, name: string, o: { atk?: number; hp?: number; kw?: Keyword[] } = {}): CUnit | undefined {
    const side = by.side;
    if (this.boards[side].length >= RULES.boardSize) return undefined;
    const k = by.shiny ? 2 : 1, [a, h] = baseStats(name, by.shiny), dark = isType(name, 'Dark') ? this.sides[side].darkBuff ?? [0, 0] : [0, 0];
    const kw = new Set([...(CARD_FX[name]?.kw ?? []), ...(o.kw ?? [])]);
    const hp = h + dark[1] + (o.hp ?? 0) * k;
    const u: CUnit = {
      uid: -(side * 1000 + ++this.tokens), card: name, atk: a + dark[0] + (o.atk ?? 0) * k, hp, maxHp: hp, shiny: by.shiny, side,
      kw, startKw: new Set(kw), taught: [], src: null, revived: false, returns: 0, dead: false, right: [],
    };
    this.put(u, this.spot(by));
    this.frame({ t: 'summon', uid: u.uid }, `${this.name(by)} summons ${name}`);
    this.emit(side, { type: 'summon', unit: u });
    return u;
  }

  // ───── views and log ─────
  private view(u: CUnit): CombatUnitView { return { uid: u.uid, card: u.card, atk: u.atk, hp: u.hp, maxHp: u.maxHp, shiny: u.shiny, kw: [...u.kw], taught: u.taught }; }
  frame(ev: CombatEvent, text: string) {
    if (!this.record) return;
    this.frames.push({ ev, text, boards: [this.boards[0].map(u => this.view(u)), this.boards[1].map(u => this.view(u))] });
  }
  name(u: CUnit) { return `${this.sides[u.side].name}'s ${u.shiny ? '✨' : ''}${u.card}`; }

  // ───── queries ─────
  living(side: 0 | 1): CUnit[] { return this.boards[side].filter(u => !u.dead && u.hp > 0); }
  extraTimes(side: 0 | 1, kind: ExtraKind): number {
    let n = 0;
    for (const u of this.living(side)) if (CARD_FX[u.card]?.extra === kind && !this.mute.has(u.uid)) n += u.shiny ? 2 : 1;
    return n;
  }

  // ───── stats ─────
  buff(u: CUnit, atk: number, hp: number) {
    if (u.dead) return;
    u.atk = Math.max(0, u.atk + atk);
    u.hp += hp;
    if (hp > 0) u.maxHp += hp;
  }

  // ───── events ─────
  emit(side: 0 | 1, ev: GameEvent) {
    for (const u of this.living(side)) {
      if (this.mute.has(u.uid)) continue;
      const fx = CARD_FX[u.card];
      const h = fx?.on?.[ev.type] as ((c: Ctx, e: GameEvent) => void) | undefined;
      if (h) {
        this.frame({ t: 'trigger', uid: u.uid, what: 'react' }, `${this.name(u)} reacts`);
        h(this.ctx(u, u.shiny ? 2 : 1), ev);
      }
      for (const t of u.taught) (TAUGHT_FX[t].on?.[ev.type] as typeof h)?.(this.ctx(u, 1), ev);
      const tr = fx?.training;
      if (tr && u.src && !u.src.done[tr.key]) {
        const c = this.ctx(u, u.shiny ? 2 : 1);
        const k = tr.count(c, ev);
        if (k > 0) {
          u.src.prog[tr.key] = (u.src.prog[tr.key] ?? 0) + k;
          if (u.src.prog[tr.key] >= tr.goal) {
            u.src.done[tr.key] = true;
            this.frame({ t: 'trigger', uid: u.uid, what: 'training' }, `${this.name(u)} completes its Training!`);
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
      const f = TAUGHT_FX[t][kind as 'strike' | 'moxie'];
      if (f) fns.push(f);
    }
    if (!own && !fns.length) return;
    const reps = 1 + this.extraTimes(u.side, kind);
    const m = u.shiny ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      this.frame({ t: 'trigger', uid: u.uid, what: kind }, `${this.name(u)}: ${TRIGGER_NAMES[kind]}`);
      if (own) own(this.ctx(u, m));
      for (const f of fns) f(this.ctx(u, 1));
      if (kind === 'strike') this.emit(u.side, { type: kind, unit: u });
    }
  }

  // ───── damage ─────
  dealDamage(u: CUnit, n: number, src: CUnit | null, effect: boolean): number {
    if (n <= 0 || u.dead || u.hp <= 0) return 0;
    if (effect && u.kw.has('effectImmune')) return 0;
    if (u.kw.has('shield')) {
      u.kw.delete('shield');
      this.frame({ t: 'shield', uid: u.uid }, `${this.name(u)}'s Stalwart blocks the damage`);
      return 0;
    }
    u.hp -= n;
    this.frame({ t: 'damage', uid: u.uid, amount: n, effect }, `${this.name(u)} takes ${n} damage`);
    if (src && !effect && src.kw.has('poisonous')) {
      src.kw.delete('poisonous');
      u.hp = Math.min(u.hp, 0);
      this.frame({ t: 'trigger', uid: src.uid, what: 'toxic' }, `${this.name(src)}'s Toxic makes ${this.name(u)} faint`);
    }
    if (u.hp <= 0 && src) u.killer = src;
    return n;
  }

  /** Smeargle: the Pokémon that knocked this out faints, whatever protects it. Sturdy still brings it back. */
  destroyKiller(u: CUnit) {
    const k = u.killer;
    if (!k || k.dead || k.hp <= 0) return;
    k.hp = 0;
    k.killer = u;
    this.frame({ t: 'trigger', uid: k.uid, what: 'destroy' }, `${this.name(u)} takes ${this.name(k)} down with it`);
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
    this.frame({ t: 'revive', uid: u.uid }, `${this.name(u)} ${text}`);
  }

  /** Everyone at 0 HP faints together. All their Aftermaths go off, then those that return do, if there is still room. */
  processDeaths() {
    for (let guard = 0; guard < 200; guard++) {
      const order: (0 | 1)[] = [this.turnSide, (1 - this.turnSide) as 0 | 1];
      const dying: CUnit[] = order.flatMap(s => this.boards[s].filter(u => !u.dead && u.hp <= 0));
      if (!dying.length) return;
      for (const u of dying) {
        this.take(u);
        u.dead = true;
        this.frame({ t: 'faint', uid: u.uid }, `${this.name(u)} faints`);
      }
      for (const u of dying) {
        this.runTrigger(u, 'aftermath');
        this.emit(u.side, { type: 'faint', unit: u });
      }
      for (const u of dying) {
        if (CARD_FX[u.card]?.returns && !this.mute.has(u.uid) && u.returns < (u.shiny ? 2 : 1)) {
          u.returns++;
          this.comeBack(u, u.maxHp, 'returns with full HP!');
        } else if (u.kw.has('revive') && !u.revived) {
          u.revived = true;
          u.kw.delete('revive');
          for (const k of ['poisonous', 'shield'] as const) if (u.startKw.has(k)) u.kw.add(k);
          this.comeBack(u, 1, 'hangs on with Sturdy!');
        }
      }
    }
  }

  // ───── attacking ─────
  pickTarget(side: 0 | 1): CUnit | undefined {
    const foes = this.living((1 - side) as 0 | 1);
    const taunts = foes.filter(u => u.kw.has('taunt'));
    return this.rng.pick(taunts.length ? taunts : foes);
  }

  /** One attack: the target is picked, then Strike, damage both ways, Sweep, deaths, Moxie. */
  hit(att: CUnit) {
    if (att.dead || att.hp <= 0) return;
    const def = this.pickTarget(att.side);
    if (!def) return;
    att.target = def;
    this.runTrigger(att, 'strike');
    const foeBoard = this.boards[def.side];
    const i = foeBoard.indexOf(def);
    const adj = att.kw.has('cleave') ? [foeBoard[i - 1], foeBoard[i + 1]].filter((x): x is CUnit => !!x && !x.dead) : [];
    this.frame({ t: 'attack', side: att.side, from: att.uid, to: def.uid }, `${this.name(att)} attacks ${this.name(def)}`);
    const aTypes = card(att.card).types, dTypes = card(def.card).types;
    const toDef = att.atk * typeMultiplier(aTypes, dTypes);
    const toAtt = def.atk * typeMultiplier(dTypes, aTypes);
    if (typeMultiplier(aTypes, dTypes) > 1 && toDef > 0) this.frame({ t: 'trigger', uid: att.uid, what: 'super' }, `It's super effective!`);
    this.dealDamage(def, toDef, att, false);
    this.dealDamage(att, toAtt, def, false);
    // Sweep: neighbours take the same damage as the target, using the target's type multiplier.
    for (const a of adj) this.dealDamage(a, toDef, att, false);
    const killed = [def, ...adj].some(u => u.hp <= 0 && !u.dead);
    this.processDeaths();
    if (killed && !att.dead && att.hp > 0) this.runTrigger(att, 'moxie');
    this.processDeaths();
  }

  attackOnce(att: CUnit) {
    const hits = att.kw.has('doubleAttack') ? 2 : 1;
    for (let h = 0; h < hits; h++) {
      if (att.dead || att.hp <= 0 || !this.living((1 - att.side) as 0 | 1).length) break;
      this.hit(att);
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
    this.frame({ t: 'start' }, 'Combat begins!');
    const [a, b] = [this.boards[0].length, this.boards[1].length];
    let first: 0 | 1 = a > b ? 0 : b > a ? 1 : (this.rng.int(2) as 0 | 1);
    // Prankster (Start of Combat): the first attacker's side resolves first, left to right.
    for (const s of [first, (1 - first) as 0 | 1]) {
      this.turnSide = s;
      for (const u of [...this.boards[s]]) {
        if (u.dead || u.hp <= 0) continue;
        this.runTrigger(u, 'prankster');
        this.processDeaths();
      }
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
    this.frame({ t: 'end', winner, damage }, winner === null ? 'Draw!' : `${this.sides[winner].name} wins and deals ${damage} damage`);
    return { winner, damage, survivors: alive, frames: this.frames, attacks: this.attacks };
  }

  /** Runs something that may add to the owner's hand, and records what it added, so the fight can show it at once. */
  gaining<T>(owner: Owner | null, add: () => T): T {
    const before = owner ? [...owner.hand()] : [];
    const out = add();
    const cards = owner ? owner.hand().filter(c => !before.includes(c)) : [];
    if (cards.length) this.frame({ t: 'gain', cards }, `${cards.length} card${cards.length > 1 ? 's' : ''} added to the bench`);
    return out;
  }

  // ───── effect context ─────
  ctx(self: CUnit, m: number): Ctx {
    const cb = this;
    const side = self.side;
    const owner = this.sides[side].owner;
    const list = (u: FxUnit | FxUnit[] | undefined) => (u === undefined ? [] : Array.isArray(u) ? u : [u]) as CUnit[];
    const c: Ctx = {
      mode: 'combat', self, m, rng: cb.rng,
      friends: f => cb.living(side).filter(u => !f || f(u)),
      others: f => cb.living(side).filter(u => u !== self && (!f || f(u))),
      is: (u, ...types: PType[]) => isType(u.card, ...types),
      has: (u, kw) => (u as CUnit).kw.has(kw) || (kw === 'revive' && (u as CUnit).revived),
      buff: (u, atk, hp) => { for (const x of list(u)) cb.buff(x, atk, hp); },
      give: (u, kw) => {
        const x = u as CUnit | undefined;
        if (!x) return;
        x.kw.add(kw);
        if (kw === 'poisonous' || kw === 'shield') x.startKw.add(kw);
        cb.frame({ t: 'trigger', uid: x.uid, what: kw }, `${cb.name(x)} gains ${KEYWORD_NAMES[kw]}`);
      },
      lose: (u, ...kw) => {
        const x = u as CUnit | undefined, had = kw.filter(k => x?.kw.delete(k));
        if (x && had.length) cb.frame({ t: 'trigger', uid: x.uid, what: 'lose' }, `${cb.name(x)} loses ${had.map(k => KEYWORD_NAMES[k]).join(' and ')}`);
      },
      lasting: u => [u.atk, u.hp],
      target: f => cb.rng.pick(cb.living(side).filter(f)),
      random: l => cb.rng.pick(l),
      adjacent: u => { const b = cb.boards[side]; const i = b.indexOf(u as CUnit); return [b[i - 1], b[i + 1]].filter((x): x is CUnit => !!x && !x.dead); },
      gems: n => cb.gaining(owner, () => owner?.gems(n)),
      useGem: (u, fromLucario = false) => {
        if (!u) return;
        const [a, h] = gemStats(cb.sides[side].gemBonus);
        cb.buff(u as CUnit, a, h);
        cb.emit(side, { type: 'gemUsed', target: u, fromLucario });
      },
      goldNow: () => {},
      goldNext: () => {},
      shopBuff: () => {},
      buffShop: () => {},
      shopCount: () => 0,
      darkBuff: (a, h) => {
        owner?.darkBuff(a, h);
        const d = cb.sides[side].darkBuff ?? [0, 0];
        cb.sides[side].darkBuff = [d[0] + a, d[1] + h];
        for (const u of cb.living(side)) if (isType(u.card, 'Dark')) cb.buff(u, a, h);
      },
      gemBonus: (a, h) => { owner?.gemBonus(a, h); cb.sides[side].gemBonus = [cb.sides[side].gemBonus[0] + a, cb.sides[side].gemBonus[1] + h]; },
      itemBonus: () => {},
      armor: () => {},
      counter: key => (key.startsWith('turn:') ? cb.sides[side].turn?.[key.slice(5)] : cb.sides[side].counters?.[key]) ?? 0,
      recoil: () => {},
      absorb: () => {},
      discover: () => {},
      choose: () => {},
      addItem: n => cb.gaining(owner, () => owner?.addItem(n)),
      addCard: n => cb.gaining(owner, () => owner?.addCard(n)),
      randomItem: n => cb.gaining(owner, () => owner?.randomItem(n)),
      randomPokemon: t => cb.gaining(owner, () => owner?.randomPokemon(t)),
      attackTarget: () => self.target,
      destroyKiller: () => cb.destroyKiller(self),
      summon: (name, o) => cb.summon(self, name, o),
      attackNow: u => cb.attackOnce(u as CUnit),
      trigger: (u, kind) => { if (u) cb.runTrigger(u as CUnit, kind); },
      hasTrigger: (u, kind) => hasTrigger(u.card, (u as CUnit).taught ?? [], kind),
      progress: (u, key, d) => { const s = (u as CUnit).src; if (!s || !owner) return 0; s.prog[key] = (s.prog[key] ?? 0) + d; return s.prog[key]; },
      teach: () => {},
    };
    return c;
  }
}

export const TRIGGER_NAMES: Record<TriggerKind, string> = {
  sendOut: 'Send Out', rest: 'Rest', anticipation: 'Anticipation', runaway: 'Runaway', teleport: 'Teleport',
  prankster: 'Prankster', aftermath: 'Aftermath', strike: 'Strike', moxie: 'Moxie',
};

export function simulate(a: CombatSide, b: CombatSide, seed: number, opts: CombatOptions = {}): CombatResult {
  return new Combat([a, b], new Rng(seed), opts).run();
}
