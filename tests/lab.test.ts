/** The bot lab (scripts/lab, docs/lab.md). */
import { describe, expect, it } from 'vitest';
import * as ai from '../src/core/ai';
import * as builds from '../src/core/ai-builds';
import { diffOf, test as replay, type Bot } from '../scripts/lab/replay';
import { summary, trails, verdict } from '../scripts/lab/stats';
import { parseSpec, setNumber } from '../scripts/lab/versions';

const bot: Bot = { name: 'work', ai, builds };
const arms = [{ bot: 0 }, { bot: 1 }];

describe('the replay test', () => {
  it('finds nothing between a bot and itself', () => {
    const r = replay([bot, { ...bot }], { seed: 11, arms, reruns: 1, maxTurns: 5, types: ['Psychic'] });
    expect(r.splits).toEqual([]);
    expect(diffOf(r, 1)).toBe(0);
  }, 20_000);

  it('plays on with a bot from the first turn it does something else', () => {
    const idle: Bot = { ...bot, name: 'idle', ai: { ...ai, aiTurn: (g, p) => { if (g.turn < 3) ai.aiTurn(g, p); } } };
    const r = replay([bot, idle], { seed: 11, arms, reruns: 1, maxTurns: 5 });
    expect(r.splits.map(s => s.turn)).toEqual(Array(8).fill(3));
    expect(new Set(r.splits.map(s => s.id)).size).toBe(8);
    for (const s of r.splits) for (const x of s.place) { expect(x).toBeGreaterThanOrEqual(1); expect(x).toBeLessThanOrEqual(8); }
  }, 20_000);

  it('starts chosen bots from a given field, and hands them a card', () => {
    const start = { field: ['Kadabra', 'Kirlia', 'Snorlax'], turn: 3, badge: 3, focus: 2 };
    const r = replay([bot], { seed: 11, arms: [{ bot: 0 }, { bot: 0, give: 'Gardevoir' }], reruns: 1, maxTurns: 4, types: ['Psychic'], start });
    expect(r.bots).toBe(2);
    expect(r.splits.map(s => s.turn)).toEqual([3, 3]);
  }, 20_000);
});

describe('versions', () => {
  it('reads a version and the numbers it changes', () => {
    expect(parseSpec('main')).toEqual({ base: 'main', set: [] });
    expect(parseSpec('SEEK_BADGE=3')).toEqual({ base: 'work', set: [['SEEK_BADGE', '3']] });
    expect(parseSpec('main:SEEK_BADGE=3,HUNT_CHANCE=0.05')).toEqual({ base: 'main', set: [['SEEK_BADGE', '3'], ['HUNT_CHANCE', '0.05']] });
    expect(() => parseSpec('main:SEEK_BADGE=low')).toThrow();
  });

  it('changes exactly one number', () => {
    const src = { ai: 'const A = 4, B = 6;\nexport const C = 0.25;\nif (A = 4) x;\n', 'ai-builds': 'const D = 1;\n' };
    expect(setNumber(src, 'B', '7').ai).toContain('const A = 4, B = 7;');
    expect(setNumber(src, 'C', '0.5').ai).toContain('export const C = 0.5;');
    expect(setNumber(src, 'D', '2')['ai-builds']).toBe('const D = 2;\n');
    expect(() => setNumber(src, 'E', '1')).toThrow('0 places');
  });
});

describe('when a test stops', () => {
  const steady = (x: number, n: number) => Array.from({ length: n }, (_, i) => x + (i % 2 ? 0.1 : -0.1));
  it('answers once it is clear, never before 12 seeds', () => {
    expect(verdict(steady(-1, 6), 0.1)).toBe('unclear');
    expect(verdict(steady(-1, 12), 0.1)).toBe('better');
    expect(verdict(steady(1, 12), 0.1)).toBe('worse');
    expect(verdict(steady(0, 24), 0.1)).toBe('no difference');
    expect(verdict(steady(-0.08, 12), 0.1)).toBe('unclear');
  });
  it('never calls a change that touched nobody exact', () => expect(summary(Array(12).fill(0)).se).toBeCloseTo(0.5 / 12));
  it('drops a version that trails the best one', () => {
    expect(trails(steady(0, 12), steady(-1, 12))).toBe(true);
    expect(trails(steady(-1, 12), steady(-1, 12))).toBe(false);
  });
});
