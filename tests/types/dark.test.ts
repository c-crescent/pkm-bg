/** Dark (docs/types-bg.md, Dark): its cards and items. */
import { describe, expect, it } from 'vitest';
import { SHOP_CARDS } from '../../src/core/data';
import { unitKeywords } from '../../src/core/units';
import { INITIAL, give, newGame, playNamed, poolTotal, put, settle, stats, use } from '../helpers';

describe('Dark', () => {
  it('Spiritomb knocks out a Dark Pokémon for good, with its Aftermath, and Discovers a Dark one', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Murkrow');
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: m.uid });
    expect(p.board.map(u => u.card)).toEqual(['Spiritomb']);
    expect(p.pending[0]).toMatchObject({ kind: 'discover' });
    g.choose(0, 0);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Alolan Rattata knocked out outside combat raises every Rattata for good', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Alolan Rattata'), b = put(g, p, 'Alolan Rattata');
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: a.uid });
    settle(g);
    expect(b.atk).toBe(SHOP_CARDS.find(c => c.name === 'Alolan Rattata')!.atk + 4);
    expect(p.cardBuff['Alolan Rattata']).toEqual([4, 2]);
  });
  it('a Shiny Alolan Rattata gets +8/+4 for each Rattata knocked out this game, also ones before it went Shiny', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Alolan Rattata'), b = put(g, p, 'Alolan Rattata'), s = put(g, p, 'Alolan Rattata', { shiny: true });
    const base = stats(s);
    give(g, p, 'Spiritomb');
    playNamed(g, p, 'Spiritomb', { target: a.uid });
    settle(g);
    expect(stats(s)).toEqual([base[0] + 8, base[1] + 4]);
    use(g, p, 'Shiny Charm', b);
    const plain = SHOP_CARDS.find(c => c.name === 'Alolan Rattata')!;
    expect(stats(b)).toEqual([plain.atk * 2 + 8, plain.hp * 2 + 4]);
  });
  it('Spell Tag finds a Dark Pokémon that is knocked out if played this turn', () => {
    const { g, p } = newGame();
    use(g, p, 'Spell Tag');
    g.choose(0, 0);
    const u = g.handUnits(p)[0];
    expect(u.prog.doomed).toBe(g.turn);
    const sturdy = unitKeywords(u).includes('revive');
    g.play(0, p.hand.findIndex(h => h.kind === 'unit'));
    settle(g);
    // With Sturdy it hangs on at 1 HP (Sturdy works in the Mart phase too).
    expect(p.board.some(x => x.uid === u.uid)).toBe(sturdy);
    if (sturdy) expect(u.hp).toBe(1);
  });

  it('a Spell Tag knock-out triggers the Pokémon\'s Aftermath', () => {
    const { g, p } = newGame();
    const absol = give(g, p, 'Absol');
    absol.prog.doomed = g.turn;
    const before = p.darkBuff[0];
    playNamed(g, p, 'Absol');
    settle(g);
    expect(p.board.includes(absol)).toBe(false); // Knocked out…
    expect(p.darkBuff[0]).toBe(before + 6); // …and its Aftermath gave Dark Pokémon +6 Atk.
    const darkrai = give(g, p, 'Darkrai');
    darkrai.prog.doomed = g.turn;
    const items = p.hand.filter(h => h.kind === 'item').length;
    playNamed(g, p, 'Darkrai');
    settle(g);
    expect(p.hand.filter(h => h.kind === 'item' && h.item === 'Spell Tag').length).toBeGreaterThan(0);
    expect(p.hand.filter(h => h.kind === 'item').length).toBe(items + 1);
  });
  it('tokens only appear in combat', () => {
    const { g, p } = newGame();
    const x = put(g, p, 'Gastly');
    g.runTrigger(p, x, 'aftermath');
    expect(p.board.length).toBe(1);
  });
});
