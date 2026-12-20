/** How the AI plays Genesect's items, Roxie's ₽2 and Canari's counter (docs/ai-plan.md, Bug). */
import { describe, expect, it } from 'vitest';
import { aiTurn, cardScore } from '../src/core/ai';
import { RULES, card } from '../src/core/data';
import type { HandCard } from '../src/core/types';
import { BUG, newGame, put } from './helpers';

function setup(trainer: string, field: string[], o: { gold?: number; badge?: number } = {}) {
  const { g, p } = newGame(1, trainer, BUG);
  p.human = false;
  p.badge = o.badge ?? 3;
  p.badgeCost = RULES.badgeCosts[p.badge] ?? 0;
  p.gold = o.gold ?? 0;
  p.shop = []; p.itemShop = [];
  for (const n of field) put(g, p, n);
  return { g, p };
}
const item = (name: string): HandCard => ({ kind: 'item', item: name } as HandCard);

describe('AI: items on Genesect', () => {
  it('uses an item on Genesect, not on the strongest Pokémon', () => {
    const { g, p } = setup('Cynthia', ['Pinsir', 'Volbeat', 'Genesect']);
    p.hand.push(item('X Attack'));
    const bugs = () => g.players[0].board.map(u => u.atk + u.hp);
    const before = bugs();
    aiTurn(g, p);
    // Genesect's cast gave every Bug +3/+3 (the item's own buff goes to Genesect).
    expect(p.hand.some(h => h.kind === 'item')).toBe(false);
    const after = p.board.map(u => u.atk + u.hp);
    expect(after[0] - before[0]).toBeGreaterThanOrEqual(6);
    expect(after[2] - before[2]).toBeGreaterThan(after[0] - before[0]);
  });
});

describe('AI: Canari and Roxie', () => {
  it('Canari values the buy that lands the Present most, and a higher badge more', () => {
    const { g, p } = setup('Canari', []);
    const base = cardScore(g, p, 'Kricketune');
    p.counters.follower = RULES.followerBadges - 1;
    expect(cardScore(g, p, 'Kricketune')).toBeGreaterThan(base + 4);
    const plain = setup('Cynthia', []);
    expect(cardScore(plain.g, plain.p, 'Kricketune')).toBeCloseTo(base - 0.4 * card('Kricketune').badge, 5);
  });
  it('Roxie levels up a turn before others on the same ₽', () => {
    const roxie = setup('Roxie', ['Pinsir', 'Volbeat', 'Heracross'], { gold: 9, badge: 2 });
    const other = setup('Cynthia', ['Pinsir', 'Volbeat', 'Heracross'], { gold: 9, badge: 2 });
    for (const x of [roxie, other]) x.g.turn = 3;
    aiTurn(roxie.g, roxie.p); aiTurn(other.g, other.p);
    expect(roxie.p.badge).toBeGreaterThanOrEqual(other.p.badge);
  });
});
