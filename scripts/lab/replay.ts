/**
 * The replay test. One version (the first) plays a whole game in every seat. Before each bot's turn, every other version plays the same turn in a
 * copy of the game; while both end in the same state there is nothing to measure. At the first difference that bot plays on
 * from there with each version, a few times over, while the other seven repeat what they did in the first game.
 *
 * So a bot the change never touches costs nothing and adds no noise. The price: the seven don't react (cards taken, damage dealt),
 * so a big gain may read a little small. `npm run lab -- check` plays normal games instead.
 */
import type * as Ai from '../../src/core/ai';
import type * as Builds from '../../src/core/ai-builds';
import type { DeityName } from '../../src/core/deity';
import { LOBBY_POOL, LOBBY_TYPES } from '../../src/core/data';
import { Game } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import type { PType, Player, Unit } from '../../src/core/types';

export interface Bot { name: string; ai: typeof Ai; builds: typeof Builds }
/** The lobby: `types` are always in, the rest are drawn by the seed. */
export interface Lobby { types?: PType[]; deity?: DeityName }
/** Bots that start from a given field instead of from their first difference: `focus` of them, on `turn`. */
export interface Start { field?: string[]; turn: number; badge: number; focus: number }
/** What plays on: a version, and a card it is handed first. */
export interface Arm { bot: number; give?: string }
export interface TestJob extends Lobby { seed: number; arms: Arm[]; reruns: number; build?: string; start?: Start; maxTurns?: number }
/** One bot that played on: its average place with each arm, and how often it finished `build`. Null for an arm that never differed. */
export interface Split { id: number; turn: number; place: (number | null)[]; done: (number | null)[] }
export interface TestResult { seed: number; bots: number; splits: Split[] }

export function newGame(seed: number, o: Lobby, maxTurns?: number): Game {
  const fixed = o.types ?? [];
  const drawn = new Set([...fixed, ...new Rng(seed ^ 0x51ab).sample(LOBBY_POOL.filter(t => !fixed.includes(t)), LOBBY_TYPES - fixed.length)]);
  return new Game({ seed, humans: 0, ...(fixed.length ? { rotation: LOBBY_POOL.filter(t => drawn.has(t)) } : {}), ...(o.deity ? { deity: o.deity } : {}), ...(maxTurns ? { maxTurns } : {}) });
}
export const power = (p: Player): number => p.board.reduce((n, u) => n + u.atk + u.hp, 0);

/** A deep copy that keeps what points to the same thing pointing to the same thing. Functions are shared, so never copy a game with a choice pending. */
export function clone<T>(x: T, seen = new Map<object, unknown>()): T {
  if (typeof x !== 'object' || x === null) return x;
  const hit = seen.get(x);
  if (hit) return hit as T;
  if (x instanceof Map) { const y = new Map(); seen.set(x, y); x.forEach((v, k) => y.set(clone(k, seen), clone(v, seen))); return y as T; }
  if (x instanceof Set) { const y = new Set(); seen.set(x, y); x.forEach(v => y.add(clone(v, seen))); return y as T; }
  if (x instanceof WeakMap || x instanceof WeakSet) return x; // Kept by Pokémon, and only read within the play that wrote it (Game.rightOf).
  const y = (Array.isArray(x) ? [] : Object.create(Object.getPrototypeOf(x))) as Record<string, unknown>;
  seen.set(x, y);
  for (const k of Object.keys(x)) y[k] = clone((x as Record<string, unknown>)[k], seen);
  return y as T;
}
export function copyGame(g: Game, bots: Bot[]): Game {
  const c = clone(g);
  for (const b of bots) b.ai.copyLeans(g, c);
  return c;
}
/** All that a turn can change, as text. The log is left out: it is only read by people. */
const stateOf = (g: Game, p: Player): string => JSON.stringify([p, g.rng, g.pool], (k, v: unknown) => (k === 'log' ? undefined : v));
/** A whole turn of one bot, as `Game.playAI` does it. */
export function playTurn(g: Game, p: Player, bot: Bot) {
  if (!p.alive || p.turn.moved) return;
  bot.ai.aiTurn(g, p);
  while (p.pending.length) g.choose(p.id, null);
  p.turn.moved = 1;
}
export const readAll = (g: Game, bots: Bot[]) => { for (const b of bots) b.ai.readLeans(g); };
/** Every core slot the build takes to commit is filled on the field, with enough of the Pokémon it pays off on. */
export function onField(bot: Bot, id: string | undefined, p: Player): boolean {
  const b = bot.builds.BUILDS.find(x => x.id === id);
  if (!b) return false;
  return !bot.builds.openSlots(bot.builds.toCommit(b), p.board).length && (!b.needs || bot.builds.followers(b, p.board).length >= b.needs.n);
}

/** Puts a field on a bot, grown evenly to the lobby's average, with at least 20 HP. */
function giveField(g: Game, p: Player, s: Start) {
  if (!s.field?.length) return;
  const alive = g.alive(), average = alive.reduce((n, q) => n + power(q), 0) / alive.length;
  p.board = s.field.map(n => { const u = g.newUnit(n, { copies: { [n]: 1 } }); g.pool[n] = Math.max(0, (g.pool[n] ?? 0) - 1); return u; });
  p.hand = [];
  const extra = Math.round(Math.max(0, average - power(p)) / s.field.length / 2);
  for (const u of p.board) { u.atk += extra; u.hp += extra; }
  if (p.badge < s.badge) { p.badge = s.badge; p.badgeCost = [0, 5, 7, 8, 9, 10][s.badge] ?? 0; }
  p.hp = Math.max(p.hp, 20);
  p.counters.aiPlan = 0;
}
const copiesOf = (p: Player): Record<string, number> => {
  const m: Record<string, number> = {}, units: Unit[] = [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))];
  for (const u of units) for (const [n, k] of Object.entries(u.copies)) m[n] = (m[n] ?? 0) + k;
  for (const r of p.reviving) for (const [n, k] of Object.entries(r.copies)) m[n] = (m[n] ?? 0) + k;
  return m;
};

/** The first game, kept turn by turn for the bots that play on. */
interface Film { seed: number; g: Game; open: Player[][]; shut: Player[][]; pools: Record<string, number>[]; ghosts: Game['ghost'][]; last: number }
/** Choices hold functions of the first game, so they are left out. */
const still = (p: Player): Player => clone({ ...p, pending: [], log: [] });
function become(p: Player, was: Player) {
  const to = p as unknown as Record<string, unknown>, from = clone(was) as unknown as Record<string, unknown>;
  for (const k of Object.keys(to)) if (!(k in from)) delete to[k];
  Object.assign(to, from);
}

/** One bot plays on from `from` with `bot` to its end: its place, and whether it finished the build. */
function playOn(film: Film, from: Game, id: number, bot: Bot, bots: Bot[], rerun: number, build?: string): { place: number; done: boolean } {
  const c = copyGame(from, bots), p = c.players[id], first = c.turn;
  c.rng = new Rng((film.seed * 7919 + id * 131 + rerun * 1009 + 17) >>> 0); // The same dice for every version.
  let done = false;
  const end = (place: number) => ({ place, done });
  while (c.phase === 'recruit' && c.turn < 60) {
    const t = c.turn, filmed = t <= film.last;
    if (filmed) {
      const others = c.players.filter(q => q !== p);
      if (film.ghosts[t]) c.ghost = clone(film.ghosts[t]);
      for (const q of others) become(q, film.open[t][q.id]);
      if (t > first) { // The pool as it was, with this bot's own cards in place of those it had in the first game.
        const had = copiesOf(film.open[t][id]), has = copiesOf(p);
        c.pool = { ...film.pools[t] };
        for (const n of new Set([...Object.keys(had), ...Object.keys(has)])) if (n in c.pool) c.pool[n] = Math.max(0, c.pool[n] + (had[n] ?? 0) - (has[n] ?? 0));
        readAll(c, bots);
      }
      for (const q of others) if (q.id < id) become(q, film.shut[t][q.id]);
      playTurn(c, p, bot);
      for (const q of others) if (q.id > id) become(q, film.shut[t][q.id]);
    } else { // It outlived the first game: the last one standing there plays on for real.
      readAll(c, bots);
      for (const q of c.players) playTurn(c, q, q === p ? bot : bots[0]);
    }
    done ||= onField(bot, build, p);
    const rivals = c.players.filter(q => q !== p && q.alive).length;
    if (!rivals) return end(1);
    if (!c.ghost && rivals % 2 === 0) c.ghost = clone(film.ghosts.find(x => x) ?? null);
    if (!c.ghost && rivals % 2 === 0) return end(p.hp > 0 ? 1 : 2); // Nobody fell in the first game: only with a turn limit.
    c.endTurn();
    if (!p.alive) return end(1 + (t < film.last ? film.open[t + 1].filter(q => q.id !== id && q.alive).length : filmed ? 1 : c.alive().length));
    if (t < film.last && c.phase !== 'recruit') return end(1);
    if (t === film.last && c.phase === 'recruit') {
      const winner = film.g.players.find(q => q.placement === 1);
      if (!winner || winner.id === id) return end(1);
      for (const q of c.players) if (q !== p && q.id !== winner.id) q.alive = false;
    }
  }
  return end(p.placement || c.alive().length);
}

/** One seed: the first game with `arms[0].bot` in every seat, and every bot that plays on from it. */
export function test(bots: Bot[], job: TestJob): TestResult {
  const { seed, arms, start } = job, old = bots[arms[0].bot];
  const g = newGame(seed, job, job.maxTurns);
  for (const p of g.players) old.ai.aiPickTrainer(g, p.id);
  const film: Film = { seed, g, open: [], shut: [], pools: [], ghosts: [], last: 0 };
  /** Where a bot leaves the first game, and the arms that left it there. */
  const leaves: { id: number; from: Game; arms: number[] }[] = [];
  const left = new Set<string>();
  while (g.phase === 'recruit' && g.turn < 60) {
    const t = film.last = g.turn;
    readAll(g, bots);
    film.open[t] = g.players.map(still); film.pools[t] = { ...g.pool }; film.ghosts[t] = clone(g.ghost);
    const alive = g.alive(), turn0 = seed % alive.length;
    const focus = start?.turn === t ? new Set([...alive.slice(turn0), ...alive.slice(0, turn0)].slice(0, start.focus).map(p => p.id)) : null;
    for (const p of g.players) {
      if (!p.alive) continue;
      if (p.pending.length && (focus?.has(p.id) || !start)) { // A choice from last turn: no version is tested on it.
        old.ai.resolvePending(g, p);
        g.rotation = [...g.rotation]; // The bots keep their plans by this list: a new one has them read afresh, as they are in a copy.
      }
      if (focus?.has(p.id)) {
        const from = copyGame(g, bots);
        giveField(from, from.players[p.id], start!);
        leaves.push({ id: p.id, from, arms: arms.map((_, i) => i) });
      }
      const from = start || p.pending.length ? null : copyGame(g, bots);
      /** By version, what it made of this turn. */
      const made = new Map<number, string>();
      if (from) arms.forEach((a, i) => {
        if (!i || left.has(`${i}|${p.id}`) || made.has(a.bot)) return;
        const c = copyGame(from, bots);
        playTurn(c, c.players[p.id], bots[a.bot]);
        made.set(a.bot, stateOf(c, c.players[p.id]));
      });
      playTurn(g, p, old);
      if (!from) continue;
      const was = stateOf(g, p), off = arms.flatMap((a, i) => (i && !left.has(`${i}|${p.id}`) && made.get(a.bot) !== was ? [i] : []));
      if (!off.length) continue;
      for (const i of off) left.add(`${i}|${p.id}`);
      leaves.push({ id: p.id, from, arms: off });
    }
    film.shut[t] = g.players.map(still);
    g.endTurn();
  }
  const splits = leaves.map(({ id, from, arms: off }): Split => {
    const place: (number | null)[] = arms.map(() => null), done: (number | null)[] = arms.map(() => null);
    for (const i of new Set([0, ...off])) {
      const { bot, give } = arms[i];
      let at = from;
      if (give) {
        at = copyGame(from, bots);
        const u = at.newUnit(give, { copies: { [give]: 1 } });
        at.pool[give] = Math.max(0, (at.pool[give] ?? 0) - 1);
        at.players[id].hand.push({ kind: 'unit', unit: u });
      }
      const runs = Array.from({ length: job.reruns }, (_, k) => playOn(film, at, id, bots[bot], bots, k, job.build));
      place[i] = runs.reduce((n, r) => n + r.place, 0) / runs.length;
      done[i] = runs.filter(r => r.done).length / runs.length;
    }
    return { id, turn: from.turn, place, done };
  });
  return { seed, bots: start ? new Set(leaves.map(l => l.id)).size : g.players.length, splits };
}

/** New less old place for one arm, averaged over every bot of the seed (those that never differed count as 0). */
export const diffOf = (r: TestResult, arm: number): number =>
  (r.bots ? r.splits.reduce((n, s) => n + (s.place[arm] === null ? 0 : s.place[arm]! - s.place[0]!), 0) / r.bots : 0);
