/**
 * What the lab does with one exported game (src/core/log.ts). It is bundled with the engine and bots of the commit that played it
 * (logs.ts), so everything from `src/core` here is that commit's.
 */
import * as ai from '../../src/core/ai';
import * as builds from '../../src/core/ai-builds';
import type { Game } from '../../src/core/game';
import { Journal, checksum } from '../../src/core/journal';
import type { GameLog } from '../../src/core/log';
import { Rng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import { copyGame, playTurn, type Bot } from './replay';
import { listen, openText, turnOf, unitText, type TurnRecord } from './track';

/** `turn`: play turn `turn` on, `runs` times from dice `dice`. */
export type LogJob = { kind: 'read'; log: GameLog } | { kind: 'turn'; log: GameLog; turn: number; runs: number; dice: number };
export interface Seat { id: number; trainer: string; place: number | null; turns: TurnRecord[] }
/** One of your turns that the bot would play another way, told both ways. */
export interface Choice { turn: number; open: string[]; yours: string[]; bots: string[] }
export interface LogRead {
  /** The turn whose fights no longer came out the same, or null when the whole game did. */
  broke: number | null;
  seats: Seat[]; choices: Choice[];
}

export const work: Bot = { name: 'log', ai, builds };
/** What a turn made of a player. The bench order, the dice and what a bot notes down for itself (`aiPlan`) don't count as another way to play it. */
const made = (p: Player): string => JSON.stringify({ ...p, hand: p.hand.map(h => JSON.stringify(h)).sort() }, (k, v: unknown) => (k === 'log' || k === 'moved' || /^ai[A-Z]/.test(k) ? undefined : v));
const answer = (g: Game, p: Player) => { while (p.pending.length) g.choose(p.id, null); };
/** Copies are only played on, so their fights needn't be written down. */
const copy = (g: Game, bot: Bot): Game => { const c = copyGame(g, [bot]); c.opts.record = false; return c; };

/** Plays the log up to the start of your turn `turn`. */
function openTurn(log: GameLog, turn: number): Journal {
  const j = Journal.start(log.seed, 'You', log.hard, log.trinkets);
  for (const s of log.steps) { j.run(s); if (s[0] === 'open' && j.game.turn === turn) break; }
  return j;
}

interface Point { yours: Game; bots: Game }
interface Walk { read: LogRead; points: Map<number, Point> }
/** Replays the game once, and at each of your turns lets the bot play the same turn. */
export function walk(log: GameLog, bot: Bot = work): Walk {
  const j = Journal.start(log.seed, 'You', log.hard, log.trinkets), g = j.game, you = g.players[0];
  const read: LogRead = { broke: null, seats: g.players.map(p => ({ id: p.id, trainer: '', place: null, turns: [] })), choices: [] }, points = new Map<number, Point>();
  const rerolls = g.players.map(() => 0);
  let theirs: { game: Game; lines: string[] } | null = null, open: string[] = [], yours: string[] = [], stop = () => {};
  for (const s of log.steps) {
    if (s[0] === 'keepGoing') break; // Endless mode is another game: the places are settled.
    if (s[0] === 'endShop' && you.alive) {
      stop(); stop = () => {};
      const c = copy(g, bot); // Reading a plan leaves notes in the game, which the replay must not have.
      c.players.forEach((p, i) => { if (p.alive) { read.seats[i].turns.push(turnOf(bot, c, p, p.stats.rerolls - rerolls[i])); rerolls[i] = p.stats.rerolls; } });
      if (theirs && !you.pending.length) {
        const mine = copy(g, bot);
        if (made(mine.players[0]) !== made(theirs.game.players[0])) {
          points.set(g.turn, { yours: mine, bots: theirs.game });
          read.choices.push({ turn: g.turn, open, yours, bots: theirs.lines });
        }
      }
      theirs = null;
    }
    j.run(s);
    if (s[0] === 'fight' && j.checks.at(-1) !== log.checks[j.checks.length - 1]) { read.broke = j.checks.length; break; }
    if (s[0] === 'open' && you.alive && g.phase === 'recruit') {
      open = [`${you.hp}+${you.armor} HP, Badge ${you.badge}, ₽${you.gold}`, ...openText(you)];
      // A choice still open holds functions of its own game, so the bot gets a replayed game instead of a copy.
      const from = you.pending.length ? openTurn(log, g.turn).game : copy(g, bot), p = from.players[0], lines: string[] = [];
      const done = listen(from, p, l => lines.push(l));
      playTurn(from, p, bot);
      done();
      lines.push(endText(p));
      theirs = { game: copy(from, bot), lines };
      yours = [];
      const hush = listen(g, you, l => yours.push(l)), told = yours;
      stop = () => { hush(); told.push(endText(you)); };
    }
  }
  stop();
  if (read.broke === null && log.check !== checksum(g) && !log.steps.some(s => s[0] === 'keepGoing')) read.broke = g.turn;
  g.players.forEach((p, i) => { read.seats[i].trainer = p.trainer; read.seats[i].place = p.placement || null; });
  if (log.place) read.seats[0].place = log.place;
  return { read, points };
}
const endText = (p: Player) => `→ ₽${p.gold} left, Badge ${p.badge}, field: ${p.board.map(unitText).join(', ') || 'empty'}`;

/** Bots play the game on from the end of your turn. Your place. */
export function playOn(from: Game, dice: number, bot: Bot = work): number {
  const g = copy(from, bot), you = g.players[0];
  g.rng = new Rng(dice);
  answer(g, you);
  for (let first = true; g.phase === 'recruit' && you.alive && g.turn < 60; first = false) {
    if (!first) { bot.ai.readLeans(g); for (const p of g.players) playTurn(g, p, bot); }
    g.endShop(bot.ai.aiTurn);
    g.fight();
  }
  return you.placement || g.alive().length;
}

/** Places from both versions of a turn, on the same dice: [yours, the bot's] for each run. */
export function runTurn(w: Walk, log: GameLog, turn: number, runs: number, dice: number, bot: Bot = work): [number, number][] {
  const at = w.points.get(turn)!;
  return Array.from({ length: runs }, (_, k) => {
    const d = (log.seed * 7919 + turn * 131 + (dice + k) * 1009 + 17) >>> 0;
    return [playOn(at.yours, d, bot), playOn(at.bots, d, bot)];
  });
}

/** A few logs stay walked: a turn is asked for many times, and a walk takes seconds. */
const walked = new Map<string, Walk>();
export function run(job: LogJob): LogRead | [number, number][] {
  const key = `${job.log.id}|${job.log.seed}`, w = walked.get(key) ?? walk(job.log);
  walked.delete(key); walked.set(key, w);
  if (walked.size > 6) walked.delete(walked.keys().next().value!);
  return job.kind === 'read' ? w.read : runTurn(w, job.log, job.turn, job.runs, job.dice);
}
