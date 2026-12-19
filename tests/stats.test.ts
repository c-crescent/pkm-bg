import { describe, expect, it } from 'vitest';
import { crunch, fullness, statTone } from '../src/ui/stats';

describe('stat badges', () => {
  it('crunches numbers of 4 digits or more', () => {
    const cases: [number, string][] = [[0, '0'], [999, '999'], [1000, '1k'], [1099, '1k'], [1231, '1k2'], [9999, '9k9'], [10000, '10k'], [33747, '33k'], [999999, '999k'], [1250000, '1m2'], [45000000, '45m'], [2300000000, '2b3']];
    for (const [n, text] of cases) expect(crunch(n)).toBe(text);
  });
  it('drains the heart on any damage and empties it only at 0', () => {
    expect([fullness(5, 5), fullness(99, 100), fullness(50, 100), fullness(1, 500), fullness(0, 5)]).toEqual([1, .9, .5, .12, 0]);
  });
});

describe('Stat colors', () => {
  it('green above the printed stat, red below it or when damaged', () => {
    expect([statTone(5, 4), statTone(4, 4), statTone(3, 4)]).toEqual(['above', '', 'below']);
    expect(statTone(9, 4, 12)).toBe('below'); // Buffed, but damaged.
    expect(statTone(12, 4, 12)).toBe('above');
    expect(statTone(1, 2, 1, 2)).toBe(''); // Turning Shiny: on its way up to the doubled stat.
  });
});
