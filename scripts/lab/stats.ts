/** The lab's numbers: a difference with its error, and when a test may stop. */

export const mean = (a: number[]): number => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);

/**
 * The mean of one number a seed, with its standard error. While hardly any bot is affected the spread is close to 0 by luck,
 * so the error is never below what one more bot moving by 4 places would add (0.5 on one seed's mean of 8 bots).
 */
export function summary(a: number[]): { mean: number; se: number; n: number } {
  const n = a.length, m = mean(a);
  if (n < 2) return { mean: m, se: Infinity, n };
  const sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  return { mean: m, se: Math.max(sd / Math.sqrt(n), 0.5 / n), n };
}

export type Verdict = 'better' | 'worse' | 'no difference' | 'unclear';

/** Seeds before the first look, and between looks. */
export const FIRST_LOOK = 12, LOOK_EVERY = 6;
/** Errors away from 0 for a clear answer. High, because a test is looked at many times. */
const CLEAR = 3;

/** `a`: new less old place for each seed, so below 0 is better. `margin`: a difference surely smaller than this doesn't matter. */
export function verdict(a: number[], margin: number): Verdict {
  if (a.length < FIRST_LOOK) return 'unclear';
  const { mean: m, se } = summary(a);
  if (m <= -CLEAR * se) return 'better';
  if (m >= CLEAR * se) return 'worse';
  return Math.abs(m) + 2 * se < margin ? 'no difference' : 'unclear';
}

export const isLook = (n: number): boolean => n >= FIRST_LOOK && (n - FIRST_LOOK) % LOOK_EVERY === 0;

/** Whether `a` trails `best` clearly, seed by seed: then it needn't be played on. */
export function trails(a: number[], best: number[]): boolean {
  const n = Math.min(a.length, best.length);
  if (n < FIRST_LOOK) return false;
  const { mean: m, se } = summary(a.slice(0, n).map((x, i) => x - best[i]));
  return m >= CLEAR * se;
}
