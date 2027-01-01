/**
 * A game log: one game as the seed and every step you took, with enough beside it to list it without playing it again
 * (docs/prototype.md §1, Match history). Exported files hold these, and the bot lab replays them. No DOM here.
 */
import { checksum, type Journal, type Step } from './journal';

export interface LogUnit { card: string; atk: number; hp: number; shiny: boolean }
export interface GameLog {
  /** When the game started, in ms. No two games of one player share it. */
  id: number;
  /** The version and commit that played it. Another one could replay to a different game. */
  build: string;
  seed: number;
  /** Started in hard mode. */
  hard: boolean;
  /** Started with trinkets. Logs from before there were any have none. */
  trinkets: boolean;
  steps: Step[];
  /** The checksum after each turn's fights. A replay must reach every one. */
  checks: string[];
  /** The checksum after the last step. */
  check: string;
  trainer: string;
  turn: number;
  /** Null for a game that wasn't finished. */
  place: number | null;
  /** How an unfinished game ended: you left it, or it could no longer be continued (an update, or a week unplayed). */
  ended: 'over' | 'left' | 'dropped';
  /** Rounds survived after Keep going. Null without it. */
  rounds: number | null;
  /** Your field at the end. */
  field: LogUnit[];
}

/** The game so far, as a log. An unfinished one counts as left. */
export function logOf(j: Journal, id: number, build: string): GameLog {
  const g = j.game, p = g.players[0], place = g.endless ? 1 : p.placement || null; // Going out in endless mode still counts as the win it began with.
  return {
    id, build, seed: j.seed, hard: j.hard, trinkets: j.trinkets, steps: [...j.steps], checks: [...j.checks], check: checksum(g),
    trainer: p.trainer, turn: g.turn, place, ended: place ? 'over' : 'left', rounds: g.endless ? g.endless.rounds : null,
    field: p.board.map(u => ({ card: u.card, atk: u.atk, hp: u.hp, shiny: u.shiny })),
  };
}

// ───────────── Files ─────────────

const FORMAT = 'pkm-log', VERSION = 1;
/** Only the log's own fields go in: a save has more, such as the player's name. */
const bare = ({ id, build, seed, hard, trinkets, steps, checks, check, trainer, turn, place, ended, rounds, field }: GameLog): GameLog =>
  ({ id, build, seed, hard, trinkets: trinkets ?? false, steps, checks, check, trainer, turn, place, ended, rounds, field });
export const toFile = (games: GameLog[]): string => JSON.stringify({ format: FORMAT, v: VERSION, games: games.map(bare) });

export function fromFile(text: string): GameLog[] {
  let f: { format?: unknown; v?: unknown; games?: unknown } | null = null;
  try { f = JSON.parse(text); } catch { /* Not JSON: refused below. */ }
  if (f?.format !== FORMAT || !Array.isArray(f.games)) throw new Error('This isn\'t a game log file');
  if (f.v !== VERSION) throw new Error(`This log file is from another version of the format (${String(f.v)})`);
  return f.games.map((x, i) => readLog(x) ?? bad(i));
}
const bad = (i: number): never => { throw new Error(`Game ${i + 1} in this file is damaged`); };

const int = (x: unknown): x is number => Number.isSafeInteger(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.length <= 80;
const intOrNull = (x: unknown) => x === null || int(x);
const oneTo = (n: number, m: number, ok: (x: unknown) => boolean) => (a: unknown[]) => a.length >= n && a.length <= m && a.every(ok);
const none = (a: unknown[]) => !a.length;
/** What may follow each step's name. */
const SHAPES: Record<Step[0], (a: unknown[]) => boolean> = {
  trainer: oneTo(1, 1, text), open: none, buy: oneTo(1, 1, int), buyItem: oneTo(1, 1, int), buyBadge: none, sell: oneTo(1, 1, int),
  play: a => a.length === 2 && int(a[0]) && !!a[1] && typeof a[1] === 'object' && Object.values(a[1]).every(v => typeof v === 'boolean' || intOrNull(v)),
  move: oneTo(2, 2, int), activate: oneTo(1, 3, intOrNull), choose: oneTo(1, 1, intOrNull), reroll: none, freeze: none, skill: oneTo(0, 3, intOrNull),
  endShop: none, fight: none, keepGoing: none,
};
const isStep = (s: unknown): s is Step => Array.isArray(s) && typeof s[0] === 'string' && Object.hasOwn(SHAPES, s[0]) && SHAPES[s[0] as Step[0]](s.slice(1));

/** The log in `x`, or null when any part of it isn't what it should be. */
export function readLog(x: unknown): GameLog | null {
  const l = x as GameLog | null;
  if (!l || typeof l !== 'object') return null;
  const ok = int(l.id) && text(l.build) && Number.isFinite(l.seed) && typeof l.hard === 'boolean' && (l.trinkets === undefined || typeof l.trinkets === 'boolean') && Array.isArray(l.steps) && l.steps.every(isStep)
    && Array.isArray(l.checks) && l.checks.every(text) && text(l.check) && text(l.trainer) && int(l.turn) && intOrNull(l.place) && ['over', 'left', 'dropped'].includes(l.ended) && intOrNull(l.rounds)
    && Array.isArray(l.field) && l.field.every(u => !!u && text(u.card) && Number.isFinite(u.atk) && Number.isFinite(u.hp) && typeof u.shiny === 'boolean');
  return ok ? bare(l) : null;
}
