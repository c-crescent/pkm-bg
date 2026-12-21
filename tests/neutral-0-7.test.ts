/** The 0.7 neutral trainers (docs/GDD.md §4.1): Lyra, Serena and Drasna. */
import { describe, expect, it } from 'vitest';
import { RULES, card } from '../src/core/data';
import { newGame, poolTotal, put, stats } from './helpers';

const at = (trainer: string) => { const x = newGame(1, trainer); x.p.badge = 4; x.p.gold = 30; return x; };

describe('Lyra: How It\'s Done', () => {
  it('summons an exact copy beside the Pokémon, once per game', () => {
    const { g, p } = at('Lyra');
    const a = put(g, p, 'Charmander'); put(g, p, 'Sunkern');
    a.atk += 5; a.kw.push('taunt'); a.shiny = true;
    const total = poolTotal(g);
    expect(g.useSkill(0, a.uid).ok).toBe(true);
    const c = p.board[1];
    expect(c.card).toBe('Charmander');
    expect(c.uid).not.toBe(a.uid);
    expect(stats(c)).toEqual(stats(a));
    expect(c.shiny).toBe(true);
    expect(c.kw).toContain('taunt');
    expect(c.copies).toEqual({}); // Free: no pool copy.
    expect(poolTotal(g)).toBe(total);
    expect(g.skillInfo(p).usable).toBe(false);
  });
  it('needs room on the field', () => {
    const { g, p } = at('Lyra');
    for (let i = 0; i < RULES.boardSize; i++) put(g, p, 'Sunkern');
    expect(g.skillInfo(p).usable).toBe(false);
  });
});

describe('Serena: Upgrades, People!', () => {
  it('replaces a Mart Pokémon with a Discovered one of the next badge, even above yours', () => {
    const { g, p } = at('Serena');
    p.badge = 1;
    p.shop = [{ card: 'Charmander', atk: 0, hp: 0, frozen: false, id: 77 }];
    g.pool.Charmander--;
    const gold = p.gold;
    expect(g.useSkill(0, undefined, undefined, 77).ok).toBe(true);
    expect(p.gold).toBe(gold - 1);
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    if (pd.kind !== 'discover') return;
    for (const n of pd.options) expect(card(n).badge, n).toBe(2);
    const pick = pd.options[0], before = g.pool[pick], charm = g.pool.Charmander;
    g.choose(0, 0);
    expect(p.shop[0]!.card).toBe(pick);
    expect(g.pool[pick]).toBe(before - 1);
    expect(g.pool.Charmander).toBe(charm + 1);
  });
  it('a Badge 6 Pokémon Discovers another Badge 6, as Rare Candy does', () => {
    const { g, p } = at('Serena');
    p.shop = [{ card: 'Ho-Oh', atk: 0, hp: 0, frozen: false, id: 78 }];
    g.pool['Ho-Oh']--;
    expect(g.useSkill(0, undefined, undefined, 78).ok).toBe(true);
    const pd = p.pending[0];
    expect(pd.kind === 'discover' && pd.options.every(n => card(n).badge === 6)).toBe(true);
  });
});

describe('Drasna: At That Age', () => {
  it('opens on turn 3 and triggers a friendly Debut', () => {
    const { g, p } = at('Drasna');
    p.board = [];
    const s = put(g, p, 'Snorlax');
    g.turn = 2;
    expect(g.skillInfo(p).usable).toBe(false);
    g.turn = 3;
    expect(g.canTarget(p, put(g, p, 'Sunkern'))).toBe(false);
    expect(g.canTarget(p, s)).toBe(true);
    const n = p.hand.length;
    expect(g.useSkill(0, s.uid).ok).toBe(true);
    expect(p.hand.length).toBeGreaterThan(n);
  });
});
