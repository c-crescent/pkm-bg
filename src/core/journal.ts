/**
 * The saved game: a seed and every step the human took, in order. The engine draws every die from the
 * seed, the AI included, so playing the steps again gives back the same game (docs/prototype.md §1, Saving).
 * That also brings back what a snapshot couldn't store, such as the callbacks of a choice still open.
 */
import { aiPickTrainer, aiTurn } from './ai';
import { Game, type GameOptions, type Pairing, type PlayArgs, type Result } from './game';
import type { Fight } from './types';

/** One thing the human did, as the UI asked the engine for it. Seat 0 is always the human. */
export type Step =
  | ['trainer', string] // You pick, then the bots share out the rest.
  | ['open'] // A recruit phase opens: the bots take their turns.
  | ['buy', number]
  | ['buyItem', number]
  | ['buyBadge']
  | ['sell', number]
  | ['play', number, PlayArgs]
  | ['move', number, number]
  | ['activate', number, (number | null)?, (number | null)?] // Audino also names the Pokémon whose Debut it triggers; the last is the bench card to discard.
  | ['choose', number | null]
  | ['reroll']
  | ['freeze']
  | ['skill', number | null, number | null, number | null]
  | ['endShop']
  | ['fight']
  | ['keepGoing'];

const OK: Result = { ok: true };
const u = (x: number | null | undefined) => x ?? undefined;

/** The options every browser game is made with, so a replay starts from the same place. */
export const gameOptions = (seed: number, name: string, hard = false, trinkets = false): GameOptions => ({ seed, humans: 1, humanName: name, record: 'human', hard, trinkets });

/** Runs one step. `fight` gives the pairings; the rest give the engine's result. */
export function apply(g: Game, s: Step): Result | Pairing[] {
  switch (s[0]) {
    case 'trainer': {
      const r = g.pickTrainer(0, s[1]);
      for (const p of g.players) if (!p.human) aiPickTrainer(g, p.id);
      return r;
    }
    case 'open': g.playAI(aiTurn); return OK;
    case 'buy': return g.buy(0, s[1]);
    case 'buyItem': return g.buyItem(0, s[1]);
    case 'buyBadge': return g.buyBadge(0);
    case 'sell': return g.sell(0, s[1]);
    case 'play': return g.play(0, s[1], s[2]);
    case 'move': return g.move(0, s[1], s[2]);
    case 'activate': return g.activate(0, s[1], u(s[2]), u(s[3]));
    case 'choose': return g.choose(0, s[1]);
    case 'reroll': return g.reroll(0);
    case 'freeze': return g.freeze(0);
    case 'skill': return g.useSkill(0, u(s[1]), u(s[2]), u(s[3]));
    case 'endShop': g.endShop(aiTurn); return OK;
    case 'fight': return g.fight();
    case 'keepGoing': return g.keepGoing(0);
  }
}

/** One of your fights, for the ending summary: how it went (`Fight`), and where it left you. */
export interface Round extends Fight { hp: number; armor: number; badge: number; /** One of the rounds after Keep going. */ endless: boolean }

/** A game and the steps taken in it. Every change the UI makes goes through here, or the save drifts. */
export class Journal {
  readonly steps: Step[] = [];
  /** The checksum after each turn's fights, for a log (log.ts). */
  readonly checks: string[] = [];
  /** Your fights, in order. The game itself only keeps the latest few (`Player.fights`). Replaying makes them again, so nothing of it is saved. */
  readonly rounds: Round[] = [];
  constructor(readonly game: Game, readonly seed: number, readonly name: string, readonly hard = false, readonly trinkets = false) {}

  static start(seed: number, name: string, hard = false, trinkets = false) { return new Journal(new Game(gameOptions(seed, name, hard, trinkets)), seed, name, hard, trinkets); }

  /** Plays the steps on a fresh game. The engine's hooks are off, so none of it animates. */
  static replay(seed: number, name: string, steps: Step[], hard = false, trinkets = false): Journal {
    const j = Journal.start(seed, name, hard, trinkets);
    for (const s of steps) j.run(s);
    return j;
  }

  run(s: Step): Result | Pairing[] {
    // Stored as JSON would give it back, so what replays is exactly what was saved.
    const step = JSON.parse(JSON.stringify(s)) as Step;
    const { turn, endless } = this.game;
    const r = apply(this.game, step);
    this.steps.push(step);
    if (step[0] === 'fight') {
      this.checks.push(checksum(this.game));
      const p = this.game.players[0], f = p.fights.at(-1);
      if (f?.turn === turn) this.rounds.push({ ...f, hp: Math.max(0, p.hp), armor: p.armor, badge: p.badge, endless: !!endless }); // None when Recoil ended the game first.
    }
    return r;
  }
  act(s: Exclude<Step, ['fight']>): Result { return this.run(s) as Result; }
  fight(): Pairing[] { return this.run(['fight']) as Pairing[]; }
}

/**
 * A short fingerprint of where the game stands: the dice, the turn, and everyone's health, money, field,
 * bench and Mart. A replay that doesn't reproduce it is a different game, and is dropped.
 */
export function checksum(g: Game): string {
  const s = JSON.stringify([g.rng.state, g.turn, g.phase, g.rested, g.endless, g.players.map(p => [
    p.trainer, p.hp, p.armor, p.gold, p.badge, p.alive, p.placement,
    p.board.map(x => [x.card, x.atk, x.hp]), p.hand.map(h => (h.kind === 'site' ? h.left : h.kind)), p.shop.map(x => x?.card ?? null), p.pending.length, p.deity, ...(p.reviving.length ? [p.reviving.map(r => [r.fossil, r.left, r.atk, r.hp])] : []), ...(p.trinkets.length ? [p.trinkets] : []),
  ])]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
