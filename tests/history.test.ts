import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Journal, checksum, type Step } from '../src/core/journal';
import { fromFile, logOf, toFile, type GameLog } from '../src/core/log';
import { HISTORY_KEY, MAX_GAMES, dropOldest, keepGame, loadHistory, logFileName, removeGame, resultText } from '../src/ui/history';
import { BUILD, loadSave, writeSave } from '../src/ui/save';

/** Storage that refuses anything past `room` characters. */
class Store {
  data = new Map<string, string>();
  room = Infinity;
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) {
    const others = [...this.data].reduce((n, [x, y]) => n + (x === k ? 0 : y.length), 0);
    if (others + v.length > this.room) throw new Error('QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) { this.data.delete(k); }
}
let store: Store;
beforeEach(() => { store = new Store(); vi.stubGlobal('localStorage', store); });

/** The human only buys and plays what comes first. Ends when it is out or `turns` have passed. */
function play(seed: number, turns: number, hard = false) {
  const j = Journal.start(seed, 'Secret Name', hard), g = j.game, p = g.players[0];
  j.act(['trainer', g.offers[0][0]]);
  for (let t = 0; t < turns && g.phase === 'recruit' && p.alive; t++) {
    j.act(['open']);
    j.act(['buy', 0]);
    if (p.hand.length) j.act(['play', 0, {}]);
    while (p.pending.length) j.act(['choose', 0]);
    j.act(['endShop']);
    j.fight();
  }
  return j;
}
const replays = (l: GameLog) => {
  const r = Journal.replay(l.seed, 'Someone else', l.steps, l.hard);
  expect(r.checks).toEqual(l.checks);
  expect(checksum(r.game)).toBe(l.check);
};
const short = logOf(play(7, 2), 1000, 'x');

describe('game logs', () => {
  it('a finished game goes to a file and back, and replays turn by turn', () => {
    const j = play(7, 60), l = logOf(j, 5, 'b');
    expect(l.place).toBeGreaterThan(1);
    expect(l).toMatchObject({ ended: 'over', rounds: null, trainer: j.game.players[0].trainer });
    expect(l.checks).toHaveLength(l.steps.filter(s => s[0] === 'fight').length);
    const file = toFile([l]);
    expect(file).not.toContain('Secret');
    const [back] = fromFile(file);
    expect(back).toEqual(l);
    replays(back);
  }, 20_000);

  it('a game left early and a hard one replay too', () => {
    const l = logOf(play(8, 6, true), 5, 'b');
    expect(l).toMatchObject({ ended: 'left', place: null, hard: true });
    replays(fromFile(toFile([l]))[0]);
    expect(Journal.replay(l.seed, 'You', l.steps, false).checks).not.toEqual(l.checks);
  }, 20_000);

  it('Keep going stays a win, with its rounds', () => {
    const j = Journal.start(3, 'You'), g = j.game, p = g.players[0];
    j.act(['trainer', g.offers[0][0]]);
    j.act(['open']); j.act(['endShop']); j.fight();
    Object.assign(p, { placement: 1 }); g.phase = 'over';
    g.players.slice(1).forEach((q, i) => { q.alive = false; q.placement = i + 2; });
    expect(logOf(j, 1, 'b')).toMatchObject({ place: 1, rounds: null });
    expect(j.act(['keepGoing']).ok).toBe(true);
    p.placement = 3; // Out in endless mode.
    expect(logOf(j, 1, 'b')).toMatchObject({ place: 1, rounds: g.endless!.rounds, ended: 'over' });
  });

  it('refuses files that are not whole logs', () => {
    expect(() => fromFile('hello')).toThrow('isn\'t a game log');
    expect(() => fromFile('{"games":[]}')).toThrow('isn\'t a game log');
    expect(() => fromFile(toFile([short]).replace('"v":1', '"v":2'))).toThrow('another version');
    for (const bad of [['constructor'], ['buy', 'x'], ['buy'], ['play', 0, { target: { a: 1 } }], ['fight', 1]] as unknown as Step[]) {
      expect(() => fromFile(toFile([short, { ...short, steps: [bad] }])), JSON.stringify(bad)).toThrow('Game 2');
    }
  });
});

describe('match history', () => {
  it('keeps the last games, newest first, each once', () => {
    for (let i = 1; i <= MAX_GAMES + 5; i++) keepGame({ ...short, id: i });
    expect(loadHistory()).toHaveLength(MAX_GAMES);
    expect(loadHistory()[0].id).toBe(MAX_GAMES + 5);
    keepGame({ ...short, id: MAX_GAMES, place: 1, ended: 'over' });
    expect(loadHistory()).toHaveLength(MAX_GAMES);
    expect(loadHistory().find(l => l.id === MAX_GAMES)!.place).toBe(1);
    removeGame(MAX_GAMES);
    expect(loadHistory().some(l => l.id === MAX_GAMES)).toBe(false);
  });

  it('skips a game without a fight, and a damaged entry', () => {
    expect(keepGame({ ...short, checks: [] })).toBe(false);
    expect(loadHistory()).toEqual([]);
    store.setItem(HISTORY_KEY, JSON.stringify([{ id: 1 }, short]));
    expect(loadHistory()).toEqual([short]);
    store.setItem(HISTORY_KEY, 'oops');
    expect(loadHistory()).toEqual([]);
  });

  it('lets the oldest games go when the storage is full, for a new game and for the save', () => {
    const one = JSON.stringify([short]).length;
    store.room = one * 3 + 10;
    for (let i = 1; i <= 5; i++) expect(keepGame({ ...short, id: i })).toBe(true);
    expect(loadHistory().map(l => l.id)).toEqual([5, 4, 3]);
    writeSave({ ...short, build: BUILD, name: 'You', label: '', timerLeft: null });
    expect(loadSave()).not.toBeNull();
    expect(loadHistory().map(l => l.id)).toEqual([5]); // The save is a little longer than a log.
    dropOldest();
    expect(dropOldest()).toBe(false);
  });

  it('takes in a save that can no longer be continued', () => {
    writeSave({ ...short, build: 'older', name: 'You', label: '', timerLeft: null });
    expect(loadSave()).toBeNull();
    expect(loadHistory()).toEqual([{ ...short, build: 'older', ended: 'dropped' }]);
    expect(store.getItem('pkm-save')).toBeNull();
  });

  it('says how a game went', () => {
    expect([1, 2, 3, 4, 8].map(place => resultText({ ...short, place }))).toEqual(['1st', '2nd', '3rd', '4th', '8th']);
    expect(resultText({ ...short, place: 1, rounds: 4 })).toBe('1st +4');
    expect([resultText(short), resultText({ ...short, ended: 'dropped' })]).toEqual(['Left', 'Cut off']);
    expect(logFileName({ ...short, trainer: 'Lt. Surge', seed: 9, place: 2 })).toMatch(/^pkm-game-\d{4}-\d\d-\d\d-lt-surge-2nd-9\.json$/);
  });
});
