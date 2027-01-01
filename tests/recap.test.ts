/** What the ending summary says about a game (src/ui/recap.ts), and the fights it reads (Journal.rounds). */
import { describe, expect, it } from 'vitest';
import { Journal, type Round } from '../src/core/journal';
import { faceOf, recapOf } from '../src/ui/recap';

const fights = (...list: [Round['result'], number][]): Round[] =>
  list.map(([result, damage], i) => ({ turn: i + 1, opponent: 'Misty', result, damage, hp: 30, armor: 0, badge: 1, endless: false }));

describe('ending summary', () => {
  it('counts the fights, the longest streak and the hardest hits', () => {
    const r = recapOf(fights(['won', 3], ['won', 5], ['drew', 0], ['won', 5], ['lost', 7], ['lost', 9], ['won', 0]));
    expect([r.won, r.lost, r.drew, r.streak]).toEqual([4, 2, 1, 2]);
    expect(r.best?.turn).toBe(2); // The first of equals.
    expect(r.worst?.turn).toBe(6);
  });

  it('has no hits to tell without any', () => {
    expect(recapOf([])).toEqual({ won: 0, lost: 0, drew: 0, streak: 0, best: null, worst: null });
    expect(recapOf(fights(['won', 0], ['drew', 0]))).toMatchObject({ best: null, worst: null });
  });

  it('finds a ghost\'s trainer', () => {
    expect(faceOf('Misty (ghost)')).toBe('Misty');
    expect(faceOf('Misty')).toBe('Misty');
  });

  it('keeps every fight of a game, past the few the game itself keeps, and replays to the same', () => {
    const j = Journal.start(7, 'You', true), p = j.game.players[0];
    j.act(['trainer', j.game.offers[0][0]]);
    for (let t = 0; t < 7 && j.game.phase === 'recruit' && p.alive; t++) { j.act(['open']); j.act(['endShop']); j.fight(); }
    expect(j.rounds.length).toBeGreaterThan(p.fights.length);
    expect(j.rounds.map(r => r.turn)).toEqual(j.rounds.map((_, i) => i + 1));
    expect(j.rounds.slice(-p.fights.length)).toMatchObject(p.fights);
    expect(j.rounds.at(-1)!.hp).toBe(Math.max(0, p.hp));
    expect(Journal.replay(j.seed, j.name, j.steps, true).rounds).toEqual(j.rounds);
  });
});
