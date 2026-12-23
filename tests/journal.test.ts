import { describe, expect, it } from 'vitest';
import { Journal, checksum, type Step } from '../src/core/journal';

/** Plays the human seat through the journal for a few turns: buy what it can, play it, answer every question. `at` sees each step, and ends the game by returning true. */
function play(seed: number, turns: number, at?: (j: Journal) => boolean) {
  const j = Journal.start(seed, 'You');
  const g = j.game, p = g.players[0];
  j.act(['trainer', g.offers[0][0]]);
  j.act(['open']);
  for (let t = 0; t < turns && g.phase === 'recruit' && p.alive; t++) {
    for (let k = 0; k < 6; k++) {
      const i = p.shop.findIndex(s => s !== null);
      if (i < 0 || p.hand.length >= 10 || !j.act(['buy', i]).ok) break;
      if (at?.(j)) return j;
      if (p.board.length < 7) j.act(['play', 0, {}]);
      while (p.pending.length) { if (at?.(j)) return j; j.act(['choose', 0]); }
    }
    j.act(['reroll']);
    if (p.board.length > 1) j.act(['move', 0, 1]);
    j.act(['endShop']);
    j.fight();
    if (g.phase !== 'recruit') break;
    j.act(['open']);
  }
  return j;
}

/** Through storage and back, as the browser keeps it. */
const stored = (j: Journal) => JSON.parse(JSON.stringify(j.steps)) as Step[];

describe('journal', () => {
  it('replays to the same game', () => {
    const j = play(7, 4);
    expect(j.steps.length).toBeGreaterThan(10);
    const r = Journal.replay(j.seed, j.name, stored(j));
    expect(checksum(r.game)).toBe(checksum(j.game));
    expect(r.game.players[0].board.map(u => u.uid)).toEqual(j.game.players[0].board.map(u => u.uid));
  });

  it('replays a hard game as a hard game', () => {
    const j = Journal.start(7, 'You', true), g = j.game;
    j.act(['trainer', g.offers[0][0]]);
    for (let t = 0; t < 6 && g.phase === 'recruit'; t++) { j.act(['open']); j.act(['endShop']); j.fight(); }
    expect(g.turn).toBeGreaterThan(5);
    expect(checksum(Journal.replay(j.seed, j.name, stored(j), j.hard).game)).toBe(checksum(g));
    expect(checksum(Journal.replay(j.seed, j.name, stored(j)).game)).not.toBe(checksum(g));
  });

  it('replays to a question still open, with the same options', () => {
    let checked = 0;
    // Seed 29 asks early: a Discover on turn 1 and a form choice on turn 5. If the cards change, a later seed steps in (and this gets slow: pick a new one).
    for (let seed = 29; seed <= 55 && !checked; seed++) play(seed, 8, j => {
      const pd = j.game.players[0].pending[0];
      if (!pd) return false;
      const r = Journal.replay(j.seed, j.name, stored(j));
      expect(checksum(r.game)).toBe(checksum(j.game));
      expect(r.game.players[0].pending[0]).toMatchObject({ kind: pd.kind, title: pd.title, ...('options' in pd ? { options: pd.options } : {}) });
      r.act(['choose', 0]); // Its callback was made again, so it can be answered.
      return ++checked === 3; // Enough: no need to play the rest of the game.
    });
    expect(checked).toBeGreaterThan(0);
  }, 20_000); // It plays several games' turns.

  it('replays to between the end of the Mart phase and the fight', () => {
    const j = Journal.start(11, 'You');
    j.act(['trainer', j.game.offers[0][0]]);
    j.act(['open']);
    j.act(['buy', 0]);
    j.act(['endShop']);
    const r = Journal.replay(j.seed, j.name, stored(j));
    expect(r.game.rested).toBe(true);
    expect(checksum(r.fight() && r.game)).toBe(checksum(j.fight() && j.game));
  });

  it('notices a different game', () => {
    const j = play(7, 2); // A trainer who buys on turn 1: not Dawn or Taunie.
    const steps = stored(j);
    steps.splice(steps.findIndex(s => s[0] === 'buy'), 1);
    expect(checksum(Journal.replay(j.seed, j.name, steps).game)).not.toBe(checksum(j.game));
  });

  it('keeps a failed step, and fails it again', () => {
    const j = Journal.start(2, 'You');
    j.act(['trainer', j.game.offers[0][0]]);
    j.act(['open']);
    expect(j.act(['sell', 999]).ok).toBe(false);
    expect(j.steps.at(-1)).toEqual(['sell', 999]);
    expect(checksum(Journal.replay(j.seed, j.name, stored(j)).game)).toBe(checksum(j.game));
  });
});
