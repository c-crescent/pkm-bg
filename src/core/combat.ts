/**
 * Deterministic combat simulator (GDD §6.1). Combat runs on copies of the boards; "permanently" effects
 * also write to the source units, and owner effects (Gems, gold, Umbreon) go through the Owner interface.
 */
import { card, typeMultiplier } from './data';
import { CARD_FX, TAUGHT_FX, type Ctx, type FxUnit, type GameEvent, type TriggerKind } from './effects';
import { Rng } from './rng';
import type { CombatEvent, CombatFrame, CombatResult, CombatUnitView, Keyword, PType, Taught, Unit } from './types';
import { damageBadge, gemStats, hasTrigger, isType, unitKeywords } from './units';
import { KEYWORD_NAMES } from './types';

/** What combat can change outside the fight, for a live player. Ghosts have no owner. */
export interface Owner {
  gems(n: number): void;
  goldNext(n: number): void;
  darkBuff(atk: number, hp: number): void;
  gemBonus(atk: number, hp: number): void;
  addItem(name: string): void;
  addCard(name: string): void;
  armor(n: number): void;
  counter(key: string, delta: number): number;
}

export interface CombatSide {
  units: Unit[];
  badge: number;
  owner: Owner | null;
  gemBonus: [number, number];
  /** Cynthia's Ace. */
  aceBonus: number;
  name: string;
}

export interface CUnit extends FxUnit {
  side: 0 | 1;
  maxHp: number;
  kw: Set<Keyword>;
  startKw: Set<Keyword>;
  taught: Taught[];
  src: Unit | null;
  revived: boolean;
  raged: boolean;
  dead: boolean;
  flags: Record<string, boolean>;
  gainedAtk: number;
  gainedHp: number;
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
  private rageQueue: CUnit[] = [];
  readonly frames: CombatFrame[] = [];
  private record: boolean;
  private attacks = 0;
  private maxAttacks: number;
  private duraludonAdj = new Set<CUnit>();
  private mute: Set<number>;
  turnSide: 0 | 1 = 0;

  constructor(readonly sides: [CombatSide, CombatSide], readonly rng: Rng, opts: CombatOptions = {}) {
    this.record = opts.record ?? false;
    this.maxAttacks = opts.maxAttacks ?? 300;
    this.mute = opts.mute ?? new Set();
    for (const s of [0, 1] as const) {
      this.boards[s] = sides[s].units.map(u => this.makeUnit(u, s));
      const first = this.boards[s][0];
      if (first && sides[s].aceBonus) { first.atk += sides[s].aceBonus; first.hp += sides[s].aceBonus; first.maxHp += sides[s].aceBonus; }
      // Duraludon: Dragons adjacent at the start of combat keep their combat gains.
      this.boards[s].forEach((u, i) => {
        if (u.card !== 'Duraludon' || this.mute.has(u.uid)) return;
        for (const v of [this.boards[s][i - 1], this.boards[s][i + 1]]) if (v && isType(v.card, 'Dragon')) this.duraludonAdj.add(v);
      });
    }
  }

  private makeUnit(u: Unit, side: 0 | 1): CUnit {
    const kw = new Set(this.mute.has(u.uid) ? [] : unitKeywords(u));
    return {
      uid: u.uid, card: u.card, atk: u.atk + u.nextCombatAtk, hp: u.hp, maxHp: u.hp, shiny: u.shiny, side,
      kw, startKw: new Set(kw), taught: [...u.taught], src: u, revived: false, raged: false, dead: false,
      flags: {}, gainedAtk: 0, gainedHp: 0,
    };
  }

  // ───── views and log ─────
  private view(u: CUnit): CombatUnitView { return { uid: u.uid, card: u.card, atk: u.atk, hp: u.hp, shiny: u.shiny, kw: [...u.kw] }; }
  frame(ev: CombatEvent, text: string) {
    if (!this.record) return;
    this.frames.push({ ev, text, boards: [this.boards[0].map(u => this.view(u)), this.boards[1].map(u => this.view(u))] });
  }
  name(u: CUnit) { return `${this.sides[u.side].name}'s ${u.shiny ? '✨' : ''}${u.card}`; }

  // ───── queries ─────
  living(side: 0 | 1): CUnit[] { return this.boards[side].filter(u => !u.dead && u.hp > 0); }
  extraTimes(side: 0 | 1, kind: TriggerKind): number {
    let n = 0;
    for (const u of this.living(side)) if (CARD_FX[u.card]?.extra === kind && !this.mute.has(u.uid)) n = Math.max(n, u.shiny ? 2 : 1);
    return n;
  }

  // ───── stats ─────
  buff(u: CUnit, atk: number, hp: number, opts: { permanent?: boolean; track?: boolean; fromFlareon?: boolean } = {}) {
    if (u.dead && !opts.permanent) return;
    const before = u.atk;
    u.atk = Math.max(0, u.atk + atk);
    u.hp += hp;
    if (hp > 0) u.maxHp += hp;
    const track = opts.track ?? true;
    if (opts.permanent && u.src) {
      u.src.atk = Math.max(0, u.src.atk + atk);
      u.src.hp += hp;
    } else if (track) {
      u.gainedAtk += u.atk - before;
      u.gainedHp += Math.max(0, hp);
    }
    if (u.atk > before) this.emit(u.side, { type: 'atkGain', unit: u, amount: u.atk - before, fromFlareon: !!opts.fromFlareon });
  }

  // ───── events ─────
  emit(side: 0 | 1, ev: GameEvent) {
    for (const u of this.living(side)) {
      if (this.mute.has(u.uid)) continue;
      const fx = CARD_FX[u.card];
      const h = fx?.on?.[ev.type] as ((c: Ctx, e: GameEvent) => void) | undefined;
      if (h) h(this.ctx(u, u.shiny ? 2 : 1), ev);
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
            this.emit(side, { type: 'trainingComplete', unit: u });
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
      const f = TAUGHT_FX[t][kind as 'rage' | 'strike' | 'moxie'];
      if (f) fns.push(f);
    }
    if (!own && !fns.length) return;
    const twice = u.shiny && (kind === 'sendOut' || kind === 'aftermath');
    const reps = (1 + this.extraTimes(u.side, kind)) * (twice ? 2 : 1);
    const m = u.shiny && !twice ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      this.frame({ t: 'trigger', uid: u.uid, what: kind }, `${this.name(u)}: ${TRIGGER_NAMES[kind]}`);
      if (own) own(this.ctx(u, m));
      for (const f of fns) f(this.ctx(u, 1));
      if (kind === 'rage' || kind === 'aftermath' || kind === 'moxie' || kind === 'strike') this.emit(u.side, { type: kind, unit: u });
      this.flushRage();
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
      this.emit(src.side, { type: 'toxicUsed', unit: src });
    }
    if (!u.raged) { u.raged = true; this.rageQueue.push(u); }
    return n;
  }

  flushRage() {
    while (this.rageQueue.length) {
      const u = this.rageQueue.shift()!;
      if (u.dead || u.hp <= 0) continue;
      this.runTrigger(u, 'rage');
    }
  }

  processDeaths() {
    for (let guard = 0; guard < 50; guard++) {
      this.flushRage();
      const order: (0 | 1)[] = [this.turnSide, (1 - this.turnSide) as 0 | 1];
      const dying: { u: CUnit; idx: number }[] = [];
      for (const s of order) {
        for (const u of [...this.boards[s]]) {
          if (u.dead || u.hp > 0) continue;
          const idx = this.boards[s].indexOf(u);
          this.boards[s].splice(idx, 1);
          u.dead = true;
          dying.push({ u, idx });
          this.frame({ t: 'faint', uid: u.uid }, `${this.name(u)} faints`);
        }
      }
      if (!dying.length) return;
      for (const { u, idx } of dying) {
        this.runTrigger(u, 'aftermath');
        this.emit(u.side, { type: 'faint', unit: u });
        if (u.kw.has('revive') && !u.revived) {
          u.revived = true;
          u.dead = false;
          u.hp = 1;
          u.kw.delete('revive');
          for (const k of ['poisonous', 'shield'] as const) if (u.startKw.has(k)) u.kw.add(k);
          const b = this.boards[u.side];
          b.splice(Math.min(idx, b.length), 0, u);
          this.frame({ t: 'revive', uid: u.uid }, `${this.name(u)} hangs on with Sturdy!`);
          this.emit(u.side, { type: 'revived', unit: u });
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

  /** One attack: Strike, damage both ways, Sweep, deaths, Moxie. */
  hit(att: CUnit) {
    if (att.dead || att.hp <= 0) return;
    this.runTrigger(att, 'strike');
    if (att.dead || att.hp <= 0) return;
    const def = this.pickTarget(att.side);
    if (!def) return;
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
    for (const a of adj) this.dealDamage(a, att.atk * typeMultiplier(aTypes, card(a.card).types), att, false);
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
    if (this.next[side] >= b.length) this.next[side] = 0;
    const att = b[this.next[side]];
    const after = b.slice(this.next[side] + 1);
    this.turnSide = side;
    att.flags.haxorusAgain = false;
    this.attackOnce(att);
    const nb = this.boards[side];
    if (!att.dead && nb.includes(att)) this.next[side] = nb.indexOf(att) + 1;
    else {
      const n = after.find(u => nb.includes(u));
      this.next[side] = n ? nb.indexOf(n) : nb.length;
    }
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
    // Duraludon: keep combat gains permanently.
    for (const u of this.duraludonAdj) {
      if (u.src && this.sides[u.side].owner) { u.src.atk += u.gainedAtk; u.src.hp += u.gainedHp; }
    }
    this.frame({ t: 'end', winner, damage }, winner === null ? 'Draw!' : `${this.sides[winner].name} wins and deals ${damage} damage`);
    return { winner, damage, survivors: alive, frames: this.frames, attacks: this.attacks };
  }

  // ───── effect context ─────
  ctx(self: CUnit, m: number): Ctx {
    const cb = this;
    const side = self.side;
    const foe = (1 - side) as 0 | 1;
    const owner = this.sides[side].owner;
    const list = (u: FxUnit | FxUnit[] | undefined) => (u === undefined ? [] : Array.isArray(u) ? u : [u]) as CUnit[];
    const c: Ctx = {
      mode: 'combat', self, m, rng: cb.rng,
      friends: f => cb.living(side).filter(u => !f || f(u)),
      others: f => cb.living(side).filter(u => u !== self && (!f || f(u))),
      enemies: () => cb.living(foe),
      is: (u, ...types: PType[]) => isType(u.card, ...types),
      has: (u, kw) => (u as CUnit).kw?.has(kw) ?? false,
      buff: (u, atk, hp, permanent) => { for (const x of list(u)) cb.buff(x, atk, hp, { permanent, fromFlareon: self.card === 'Flareon' }); },
      give: (u, kw, permanent) => {
        const x = u as CUnit | undefined;
        if (!x) return;
        x.kw.add(kw);
        if (kw === 'poisonous' || kw === 'shield') x.startKw.add(kw);
        if (permanent && x.src && !x.src.kw.includes(kw)) x.src.kw.push(kw);
        cb.frame({ t: 'trigger', uid: x.uid, what: kw }, `${cb.name(x)} gains ${KEYWORD_NAMES[kw]}`);
      },
      damage: (u, n) => { if (u) { cb.dealDamage(u as CUnit, n, self, true); cb.flushRage(); } },
      target: f => cb.rng.pick(cb.living(side).filter(f)),
      random: l => cb.rng.pick(l),
      adjacent: u => { const b = cb.boards[side]; const i = b.indexOf(u as CUnit); return [b[i - 1], b[i + 1]].filter((x): x is CUnit => !!x && !x.dead); },
      gems: n => owner?.gems(n),
      useGem: u => {
        const [a, h] = gemStats(cb.sides[side].gemBonus, u.card, u.shiny, cb.living(side));
        cb.buff(u as CUnit, a, h);
        cb.emit(side, { type: 'gemUsed', target: u });
      },
      goldNow: () => {},
      goldNext: n => owner?.goldNext(n),
      unspentGold: () => 0,
      rerolledThisTurn: () => false,
      shopBuff: () => {},
      darkBuff: (a, h) => {
        owner?.darkBuff(a, h);
        for (const u of cb.living(side)) if (isType(u.card, 'Dark')) cb.buff(u, a, h, { track: false });
      },
      gemBonus: (a, h) => { owner?.gemBonus(a, h); cb.sides[side].gemBonus = [cb.sides[side].gemBonus[0] + a, cb.sides[side].gemBonus[1] + h]; },
      armor: n => owner?.armor(n),
      counter: (k, d = 0) => owner?.counter(k, d) ?? 0,
      recoil: () => {},
      absorb: () => null,
      discover: () => {},
      addItem: n => owner?.addItem(n),
      addCard: n => owner?.addCard(n),
      attackNow: u => cb.attackOnce(u as CUnit),
      trigger: (u, kind) => { if (u) cb.runTrigger(u as CUnit, kind); },
      hasTrigger: (u, kind) => hasTrigger(u.card, (u as CUnit).taught ?? [], kind),
      progress: (u, key, d) => { const s = (u as CUnit).src; if (!s || !owner) return 0; s.prog[key] = (s.prog[key] ?? 0) + d; return s.prog[key]; },
      isDone: (u, key) => { const s = (u as CUnit).src; return !s || !owner || !!s.done[key]; },
      markDone: (u, key) => { const s = (u as CUnit).src; if (s) s.done[key] = true; },
      emit: ev => cb.emit(side, ev),
      flag: (u, key, v) => { const x = u as CUnit; if (v !== undefined) x.flags[key] = v; return !!x.flags[key]; },
      teach: () => {},
      log: text => cb.frame({ t: 'trigger', uid: self.uid, what: 'log' }, text),
    };
    return c;
  }
}

export const TRIGGER_NAMES: Record<TriggerKind, string> = {
  sendOut: 'Send Out', rest: 'Rest', anticipation: 'Anticipation', runaway: 'Runaway', teleport: 'Teleport',
  prankster: 'Prankster', aftermath: 'Aftermath', strike: 'Strike', rage: 'Rage', moxie: 'Moxie',
};

export function simulate(a: CombatSide, b: CombatSide, seed: number, opts: CombatOptions = {}): CombatResult {
  return new Combat([a, b], new Rng(seed), opts).run();
}
