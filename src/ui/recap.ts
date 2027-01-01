/** What the ending summary says about a game, from its fights (`Journal.rounds`). No DOM here. */
import type { Round } from '../core/journal';

export interface Recap {
  won: number;
  lost: number;
  drew: number;
  /** The most fights won in a row. */
  streak: number;
  /** The fight you hit a player hardest in, and the one you were hit hardest in. The first of equals; null without one. */
  best: Round | null;
  worst: Round | null;
}

export function recapOf(rounds: readonly Round[]): Recap {
  const r: Recap = { won: 0, lost: 0, drew: 0, streak: 0, best: null, worst: null };
  let run = 0;
  for (const x of rounds) {
    r[x.result]++;
    run = x.result === 'won' ? run + 1 : 0;
    r.streak = Math.max(r.streak, run);
    if (x.result === 'won' && x.damage > (r.best?.damage ?? 0)) r.best = x;
    if (x.result === 'lost' && x.damage > (r.worst?.damage ?? 0)) r.worst = x;
  }
  return r;
}

const GHOST = ' (ghost)';
/** The trainer of a fight's opponent: a bot goes by its trainer's name, and a ghost is the one who went out. */
export const faceOf = (opponent: string) => (opponent.endsWith(GHOST) ? opponent.slice(0, -GHOST.length) : opponent);
