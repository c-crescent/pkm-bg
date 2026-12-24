/** Exported games in the lab (scripts/lab/logs.ts, docs/lab.md). */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as ai from '../src/core/ai';
import { Journal, type Step } from '../src/core/journal';
import { logOf, toFile } from '../src/core/log';
import { runTurn, walk, work } from '../scripts/lab/log-run';
import { commitOf, gain, lessons, readGames, summarize } from '../scripts/lab/logs';
import { copyGame, playTurn, type Bot } from '../scripts/lab/replay';
import { git } from '../scripts/lab/versions';

const ACTS = { buy: 'buy', buyItem: 'buyItem', buyBadge: 'buyBadge', sell: 'sell', play: 'play', move: 'move', activate: 'activate', choose: 'choose', reroll: 'reroll', freeze: 'freeze', useSkill: 'skill' } as const;
/** A game where a bot plays your seat, as the browser would have written it down. It sits out turn `idle`. */
function botGame(seed: number, turns: number, idle = 0) {
  const j = Journal.start(seed, 'You'), g = j.game, you = g.players[0];
  j.act(['trainer', g.offers[0][0]]);
  for (let t = 0; t < turns && g.phase === 'recruit' && you.alive; t++) {
    j.act(['open']);
    if (g.turn !== idle) {
      const c = copyGame(g, [work]), own = c as unknown as Record<string, (...a: unknown[]) => unknown>, steps: Step[] = [];
      let depth = 0; // What a step sets off isn't a step of its own.
      for (const [act, name] of Object.entries(ACTS)) {
        const real = own[act];
        own[act] = function (this: unknown, ...a: unknown[]) {
          if (this === c && !depth && a[0] === 0) steps.push([name, ...a.slice(1).map(x => x ?? null)] as unknown as Step);
          depth++;
          try { return real.apply(this, a); } finally { depth--; }
        };
      }
      playTurn(c, c.players[0], work);
      for (const s of steps) j.act((s[0] === 'play' && !s[2] ? ['play', s[1], {}] : s) as Exclude<Step, ['fight']>);
    }
    while (you.pending.length) j.act(['choose', null]);
    j.act(['endShop']);
    j.fight();
  }
  return logOf(j, seed, `0+${git('rev-parse', 'HEAD').trim()}`);
}

describe('exported games', () => {
  const log = botGame(101, 6, 4);
  const w = walk(log);

  it('finds only the turns the bot plays another way, and tells both', () => {
    expect(w.read.broke).toBeNull();
    expect(w.read.choices.map(c => c.turn)).toEqual([4]);
    expect(w.read.choices[0].yours).toHaveLength(1); // Nothing but how it ended.
    expect(w.read.choices[0].bots.length).toBeGreaterThan(1);
    expect(w.read.seats).toHaveLength(8);
    expect(w.read.seats[0].turns.map(t => t.turn)).toEqual([1, 2, 3, 4, 5, 6]);
  }, 20_000);

  it('plays both versions on, the same way on the same dice', () => {
    const runs = runTurn(w, log, 4, 1, 0);
    expect(runs).toEqual(runTurn(w, log, 4, 1, 0));
    for (const p of runs[0]) { expect(p).toBeGreaterThanOrEqual(1); expect(p).toBeLessThanOrEqual(8); }
  }, 30_000);

  it('counts a turn better than the bot\'s as a gain for you', () => {
    const sleeper: Bot = { ...work, ai: { ...ai, aiTurn: (g, p) => { if (g.turn !== 3) ai.aiTurn(g, p); } } };
    const s = walk(log, sleeper);
    expect(s.read.choices.map(c => c.turn)).toEqual([3, 4]); // It sleeps through 3, and the log sat out 4.
    expect(s.points.get(3)!.yours.players[0].board.length).toBeGreaterThan(s.points.get(3)!.bots.players[0].board.length);
    expect(gain([2, 1, 3]).mean).toBe(2);
  }, 20_000);

  it('tells the turns that held up, both ways, and leaves out the rest', () => {
    const choice = { turn: 6, open: ['30+0 HP'], yours: ['buy Abra'], bots: ['reroll'] }, n = { turns: 13, spots: 3, games: 1, minutes: 2 };
    const fair = [{ turn: 3, d: 1 }, { turn: 6, d: 2 }], runs = (d: number) => Array.from({ length: 10 }, (_, i) => d + (i % 2 ? 1 : -1));
    const text = lessons(fair, [{ from: { log }, choice: { ...choice, turn: 9 }, checked: runs(0.1) }, { from: { log }, choice, checked: runs(2) }], n).join('\n');
    expect(text).toContain('time to look at 2 of them');
    expect(text).toContain('1 of the 2 most promising');
    expect(text).toContain(', turn 6: 2.0 ± 0.3 places better than the bot\'s (10 runs)');
    expect(text).not.toContain('turn 9:');
    expect(text.indexOf('buy Abra')).toBeLessThan(text.indexOf('reroll'));
  });

  it('says where a game came out differently', () => {
    expect(walk({ ...log, checks: log.checks.map((c, i) => (i === 2 ? 'x' : c)) }).read.broke).toBe(3);
    expect(walk({ ...log, check: 'x' }).read.broke).toBe(7);
  }, 20_000);

  it('sums games up, each once, and only trusts our own commits', () => {
    const dir = mkdtempSync(join(tmpdir(), 'logs-'));
    try {
      writeFileSync(join(dir, 'a.json'), toFile([log]));
      writeFileSync(join(dir, 'b.json'), toFile([log, { ...log, id: 1 }]));
      expect(readGames([dir])).toHaveLength(2);
      writeFileSync(join(dir, 'c.json'), '{}');
      expect(() => readGames([dir])).toThrow('c.json');
    } finally { rmSync(dir, { recursive: true, force: true }); }
    expect(summarize([{ log, read: w.read }])).toContain('1 game');
    expect(commitOf(log.build)).toMatch(/^[0-9a-f]{12}/);
    for (const b of ['0.10.0', '0+HEAD', `0+${'0'.repeat(40)}`, '0+abcdef1 --upload-pack=x']) expect(commitOf(b), b).toBeNull();
  });
});
