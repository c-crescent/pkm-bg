/** Whole games between computer players. The slowest tests, in a file of their own so they run beside the others. */
import { describe, expect, it } from 'vitest';
import { aiTurn, playAiGame } from '../src/core/ai';
import { Game } from '../src/core/game';
import { STEEL, poolTotal } from './helpers';

describe('a whole game', () => {
  it('is played to a winner and on into endless mode, conserving pool copies', () => {
    const g = new Game({ seed: 3, humans: 0, rotation: STEEL }); // With Steel: a merged card's copies go back to the pool at once.
    const initial = poolTotal(g);
    playAiGame(g);
    expect(g.phase).toBe('over');
    expect(g.players.filter(p => p.placement === 1).length).toBe(1);
    expect(poolTotal(g)).toBe(initial);

    const champ = g.players.find(p => p.placement === 1)!;
    expect(g.keepGoing(champ.id).ok).toBe(true);
    const held = () => g.players.flatMap(p => [...p.board, ...g.handUnits(p)]).reduce((n, u) => n + Object.values(u.copies).reduce((x, y) => x + y, 0), 0)
      + g.players.flatMap(p => p.shop).filter(Boolean).length + Object.values(g.pool).reduce((x, y) => x + y, 0);
    expect(held()).toBe(initial);
    for (let i = 0; i < 5 && g.phase === 'recruit'; i++) g.endTurn(aiTurn);
    expect(held()).toBe(initial);
    expect(Math.min(...Object.values(g.pool))).toBeGreaterThanOrEqual(0);
  }, 20_000); // A whole game with every bot's trial turns: about 3 s here, 5 s on GitHub's machine.
});

// These play whole games between computer players, so they only run when asked to: AI_GAMES=1 npm test
describe.runIf(process.env.AI_GAMES)('full games', () => {
  it('replays exactly from a seed', () => {
    const a = playAiGame(new Game({ seed: 77, humans: 0 }));
    const b = playAiGame(new Game({ seed: 77, humans: 0 }));
    expect(a.players.map(p => [p.placement, p.hp, p.board.map(u => u.card + u.atk)])).toEqual(b.players.map(p => [p.placement, p.hp, p.board.map(u => u.card + u.atk)]));
  });
  it('runs 20 AI games to a winner, conserving pool copies', () => {
    for (let s = 1; s <= 20; s++) {
      const g = new Game({ seed: s, humans: 0 });
      const initial = poolTotal(g);
      playAiGame(g);
      expect(g.phase).toBe('over');
      expect(g.players.filter(p => p.placement === 1).length).toBe(1);
      expect(new Set(g.players.map(p => p.placement)).size).toBe(8);
      expect(poolTotal(g)).toBe(initial);
      expect(g.turn).toBeGreaterThan(8);
    }
  });
});
