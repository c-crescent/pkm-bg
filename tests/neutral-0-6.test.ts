// The neutral trainers added in 0.6: Emma, Roxie and Canari (docs/GDD.md §4.1).
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/core/data';
import { newGame, put } from './helpers';

describe('Emma', () => {
  it('makes a friendly Pokémon Shiny for ₽0, once per game, with no Present', () => {
    const { g, p } = newGame(1, 'Emma');
    const u = put(g, p, 'Machop'), atk = u.atk, hp = u.hp;
    expect(g.skillInfo(p)).toMatchObject({ usable: true, cost: 0 });
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    expect([u.shiny, u.atk, u.hp]).toEqual([true, atk * 2, hp * 2]);
    expect(p.hand.some(h => h.kind === 'present')).toBe(false);
    g.turn++;
    put(g, p, 'Riolu');
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Already used this game' });
  });
  it('cannot pick a Shiny', () => {
    const { g, p } = newGame(1, 'Emma');
    const u = put(g, p, 'Machop', { shiny: true });
    expect(g.canTarget(p, u)).toBe(false);
    expect(g.skillInfo(p).usable).toBe(false);
  });
});

describe('Roxie', () => {
  it('gains ₽2 after each badge she earns', () => {
    const { g, p } = newGame(1, 'Roxie');
    p.gold = 10;
    const cost = p.badgeCost;
    expect(g.buyBadge(0).ok).toBe(true);
    expect(p.gold).toBe(10 - cost + RULES.rampingGold);
  });
});

describe('Canari', () => {
  it('gets a Present for every 20 badges of cards bought, and what goes past 20 counts on', () => {
    const { g, p } = newGame(1, 'Canari');
    p.counters.follower = 19;
    expect(g.followerLeft(p)).toBe(1);
    p.gold = 50;
    const i = p.shop.findIndex(Boolean); // A Badge 1 Mart: a Badge 1 card.
    expect(g.buy(0, i).ok).toBe(true);
    expect(p.hand.filter(h => h.kind === 'present')).toHaveLength(1);
    expect([p.counters.follower, g.followerLeft(p)]).toEqual([20, 20]);
    p.counters.follower = 38; // 2 left; a Badge 1 card leaves 1, the next makes 40.
    expect(g.buy(0, p.shop.findIndex(Boolean)).ok).toBe(true);
    expect(g.followerLeft(p)).toBe(1);
    expect(p.hand.filter(h => h.kind === 'present')).toHaveLength(1);
  });
  it('counts items too, and nothing for other trainers', () => {
    const { g, p } = newGame(1, 'Canari');
    p.gold = 50;
    const i = p.itemShop.findIndex(Boolean);
    expect(g.buyItem(0, i).ok).toBe(true);
    expect(p.counters.follower).toBeGreaterThan(0);
    const o = newGame(1, 'Cynthia');
    o.p.gold = 50;
    o.g.buy(0, o.p.shop.findIndex(Boolean));
    expect(o.p.counters.follower).toBeUndefined();
  });
});
