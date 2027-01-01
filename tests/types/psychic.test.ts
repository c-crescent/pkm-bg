/** The Psychic cards, items and trainers (docs/types-bg.md, Psychic). The Emissary and the discards themselves: deity.test.ts. */
import { describe, expect, it } from 'vitest';
import { arrangeRank } from '../../src/core/ai';
import { Combat } from '../../src/core/combat';
import { CARDS, card } from '../../src/core/data';
import { DEITY_CARDS } from '../../src/core/deity';
import { ITEM_FX } from '../../src/core/effects';
import type { Game } from '../../src/core/game';
import { Rng } from '../../src/core/rng';
import type { HandCard, Player, Unit } from '../../src/core/types';
import { OLD_FIVE, PSYCHIC, give, newGame, playNamed, put, side, stats, unit, use } from '../helpers';

/** A turn in a lobby with Psychic, with ₽ and an empty Mart. */
const start = (trainer = 'Cynthia') => {
  const { g, p } = newGame(1, trainer, PSYCHIC);
  p.gold = 10; p.shop = []; p.itemShop = [];
  return { g, p };
};
const names = (p: Player) => p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind === 'item' ? h.item : h.kind));
const junk = (p: Player, n = 1, name = 'Potion') => { for (let i = 0; i < n; i++) p.hand.push({ kind: 'item', item: name, id: 8000 + p.hand.length }); };
/** Uses this Pokémon's Activate, discarding the first card in the hand. */
const activate = (g: Game, u: Unit, at = 0) => expect(g.activate(0, u.uid, undefined, at).ok).toBe(true);
/** A fight for this player, against one Pokémon that does nothing, or these. */
const battle = (g: Game, p: Player, foes = [unit('Snorlax', { atk: 0, hp: 9999 })]) => new Combat([g.side(p), side(foes)], new Rng(1));
const drop = (c: Combat, u: Unit) => { c.boards[0].find(x => x.uid === u.uid)!.hp = 0; c.processDeaths(); };
const field = (c: Combat) => c.boards[0].map(u => `${u.card} ${u.atk}/${u.hp}${u.shiny ? ' Shiny' : ''}`);
const both = <T>(f: (shiny: boolean) => T) => [f(false), f(true)];

describe('what each Psychic card does, plain and Shiny', () => {
  it('Ralts, Kirlia and Veluza give the Emissary stats', () => {
    expect(both(shiny => { const { g, p } = start(); give(g, p, 'Ralts', { shiny }); g.play(0, 0); return p.deity; })).toEqual([[3, 2], [5, 3]]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Kirlia', { shiny }); junk(p); activate(g, u); return p.deity; })).toEqual([[3, 3], [5, 5]]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Veluza', { shiny }); drop(battle(g, p), u); return p.deity; })).toEqual([[3, 2], [5, 3]]);
  });
  it('Abra leaves an Unown when sold', () => {
    expect(both(shiny => { const { g, p } = start(); g.sell(0, put(g, p, 'Abra', { shiny }).uid); return names(p); })).toEqual([['Unown'], ['Unown', 'Unown']]);
  });
  it('Inkay summons a plain Unown and gives everyone Atk, the Unown too', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Inkay', { shiny }); put(g, p, 'Snorlax'); const c = battle(g, p); drop(c, u); return field(c); }))
      .toEqual([['Unown 2/1', 'Snorlax 3/3'], ['Unown 3/1', 'Unown 3/1', 'Snorlax 4/3']]);
  });
  it('Malamar gives its Unown its Atk', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Malamar', { shiny }); const c = battle(g, p); drop(c, u); return field(c); }))
      .toEqual([Array(2).fill('Unown 7/1'), Array(4).fill('Unown 13/1')]);
  });
  it('Elgyem and Gothorita turn a card into another', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Elgyem', { shiny }); junk(p); activate(g, u); return p.hand.map(h => h.kind); })).toEqual([['item'], ['item', 'item']]);
    const got = both(shiny => { const { g, p } = start(); p.badge = 4; const u = put(g, p, 'Gothorita', { shiny }); junk(p); activate(g, u); return names(p); });
    expect(got.map(l => l.length)).toEqual([1, 2]);
    for (const n of got.flat()) { expect(card(n).types).toContain('Psychic'); expect(n).not.toBe('Gothorita'); }
  });
  it('Sigilyph grows with every other Psychic Pokémon summoned, played or in a fight', () => {
    expect(both(shiny => {
      const { g, p } = start(); const s = put(g, p, 'Sigilyph', { shiny });
      give(g, p, 'Kirlia'); give(g, p, 'Snorlax'); give(g, p, 'Sigilyph');
      playNamed(g, p, 'Kirlia'); playNamed(g, p, 'Snorlax');
      const before = [...stats(s), ...p.deity!];
      playNamed(g, p, 'Sigilyph'); // Each reacts to the other only.
      return [before, stats(p.board.at(-1)!)];
    })).toEqual([[[3, 7, 3, 2], [1, 6]], [[6, 14, 5, 3], [1, 6]]]);
  });
  it('Gothita gives the left-most Psychic Pokémon without Sturdy Sturdy, until the next turn', () => {
    expect(both(shiny => {
      const { g, p } = start();
      put(g, p, 'Snorlax'); const v = put(g, p, 'Veluza'), k = put(g, p, 'Kirlia'), r = put(g, p, 'Ralts'), u = put(g, p, 'Gothita', { shiny });
      junk(p); activate(g, u);
      return [v, k, r].map(x => x.temp.kw);
    })).toEqual([[[], ['revive'], []], [[], ['revive'], ['revive']]]);
  });
  it('Kadabra, Cosmog and Gardevoir react to every discard', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Kadabra', { shiny }); junk(p); g.discard(p, 0); return [stats(u), p.deity]; })).toEqual([[[8, 8], [5, 5]], [[16, 16], [9, 9]]]);
    expect(both(shiny => { const { g, p } = start(); put(g, p, 'Cosmog', { shiny }); junk(p, 3); for (let i = 0; i < 3; i++) g.discard(p, 0); return p.deity; })).toEqual([[7, 7], [13, 13]]); // 1 + 2 + 3
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Gardevoir', { shiny }), s = put(g, p, 'Snorlax'); junk(p); g.discard(p, 0); return [stats(u), stats(s)]; }))
      .toEqual([[[3, 9], [6, 7]], [[6, 18], [10, 11]]]);
  });
  it('Alakazam pays for each card it discards', () => {
    expect(both(shiny => { const { g, p } = start(); p.gold = 0; const u = put(g, p, 'Alakazam', { shiny }); junk(p, 4); activate(g, u, 1); return [p.gold, p.hand.length]; })).toEqual([[3, 1], [6, 1]]);
  });
  it('Beheeyem and Duosion get Solosis', () => {
    expect(both(shiny => { const { g, p } = start(); give(g, p, 'Duosion', { shiny }); g.play(0, 0); return names(p); })).toEqual([['Solosis'], ['Solosis', 'Solosis']]);
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Duosion', { shiny }); drop(battle(g, p), u); return names(p).length; })).toEqual([1, 2]);
    expect(both(shiny => { const { g, p } = start(); put(g, p, 'Beheeyem', { shiny }); const c = battle(g, p); c.hit(c.boards[0][0]); return names(p); })).toEqual([['Solosis'], ['Solosis', 'Solosis']]);
  });
  it('Cosmoem hits the enemy with the most HP after 4 friends faint, a Shiny twice', () => {
    expect(both(shiny => {
      const { g, p } = start();
      const low = Array.from({ length: 4 }, () => put(g, p, 'Snorlax')); put(g, p, 'Cosmoem', { shiny });
      const c = battle(g, p, [unit('Snorlax', { atk: 0, hp: 50 }), unit('Snorlax', { atk: 0, hp: 56 })]);
      for (const u of low.slice(0, 3)) drop(c, u);
      expect(c.boards[1].map(u => u.hp)).toEqual([50, 56]);
      drop(c, low[3]);
      return c.boards[1].map(u => u.hp);
    })).toEqual([[50, 51], [40, 46]]); // The second hit goes to whoever has the most HP by then.
  });
  it('Reuniclus gives what you summon Atk, more for each discard this game', () => {
    expect(both(shiny => {
      const { g, p } = start(); junk(p, 2); g.discard(p, 0); g.discard(p, 0);
      const r = put(g, p, 'Reuniclus', { shiny }); give(g, p, 'Ralts'); g.play(0, 0);
      return [stats(p.board[1]), stats(r)];
    })).toEqual([[[2 + 15, 3], [6, 11]], [[2 + 30, 3], [12, 22]]]);
  });
  it('Mewtwo grows the Emissary with every card added to the hand', () => {
    expect(both(shiny => { const { g, p } = start(); put(g, p, 'Mewtwo', { shiny }); g.sell(0, put(g, p, 'Abra').uid); return p.deity; })).toEqual([[6, 6], [11, 11]]);
  });
  it('Mew pays off on every Mart item used', () => {
    expect(both(shiny => { const { g, p } = start(); const u = put(g, p, 'Mew', { shiny }); use(g, p, 'Pearl'); return [stats(u), p.deity]; })).toEqual([[[13, 16], [4, 4]], [[26, 32], [7, 7]]]);
  });
  it('Solosis gives more with each one discarded; a Shiny doubles it, but improves the later ones once', () => {
    const { g, p } = start(); const s = put(g, p, 'Snorlax');
    give(g, p, 'Solosis'); give(g, p, 'Solosis', { shiny: true }); give(g, p, 'Solosis');
    const seen = [0, 0, 0].map(() => { g.discard(p, 0); return [...stats(s), ...p.deity!]; });
    expect(seen).toEqual([[4, 4, 3, 2], [12, 8, 11, 6], [18, 11, 17, 9]]);
  });
});

describe('Maushold, Normal\'s support card for Psychic', () => {
  const unown = (c: Combat) => c.boards[0].filter(u => u.card === 'Unown').map(u => `${u.atk}/${u.hp}`);
  const on = (...cards: string[]) => {
    const { g, p } = start();
    return { g, p, units: cards.map(n => put(g, p, n.replace('*', ''), { shiny: n.startsWith('*') })) };
  };
  /** The Pokémon in a fight after the first of these falls. */
  const after = (...cards: string[]) => { const { g, p, units } = on(...cards); const c = battle(g, p); drop(c, units[0]); return c; };

  it('is in the pool only with Psychic in the lobby', () => {
    expect(['Maushold' in start().g.pool, 'Maushold' in newGame(1, 'Cynthia', OLD_FIVE).g.pool]).toEqual([true, false]);
  });

  // In the shop
  it('doubles what a Debut summons in the shop, and not the Pokémon played; the three from a Shiny combine at once', () => {
    const play = (shiny: boolean) => { const { g, p } = start(); put(g, p, 'Maushold', { shiny }); give(g, p, 'Kricketune'); playNamed(g, p, 'Kricketune'); return p; };
    expect(play(false).board.map(u => u.card).sort()).toEqual(['Kricketot', 'Kricketot', 'Kricketune', 'Maushold']);
    const p = play(true);
    expect(p.board.map(u => u.card).sort()).toEqual(['Kricketune', 'Maushold']);
    expect(p.pending).toHaveLength(1); // Evolve, or Shiny.
  });
  it('doubles the Aftermath of a Pokémon knocked out in the shop, as far as the field has room', () => {
    const { g, p, units } = on('Malamar', 'Maushold');
    g.knockOut(p, units[0]);
    expect(p.board.filter(u => u.card === 'Unown').map(stats)).toEqual(Array(4).fill([7, 1]));
    const full = on('Malamar', 'Maushold', ...Array(5).fill('Snorlax') as string[]);
    full.g.knockOut(full.p, full.units[0]);
    expect(full.p.board.map(u => u.card)).toEqual(['Unown', 'Maushold', ...Array(5).fill('Snorlax') as string[]]);
  });
  it('leaves cards that go to the hand alone: Abra gets one Unown', () => {
    const { g, p, units } = on('Abra', 'Maushold');
    g.sell(0, units[0].uid);
    expect(names(p)).toEqual(['Unown']);
  });

  // In combat
  it('doubles the Unown of Inkay and Malamar, each with Malamar\'s Atk; three times as many from a Shiny', () => {
    expect(unown(after('Inkay', 'Maushold'))).toEqual(['2/1', '2/1']);
    expect(unown(after('Inkay', '*Maushold'))).toEqual(['2/1', '2/1', '2/1']);
    expect(unown(after('Malamar', 'Maushold'))).toEqual(Array(4).fill('7/1'));
    expect(unown(after('Malamar', '*Maushold'))).toEqual(Array(6).fill('7/1'));
    expect(unown(after('*Inkay', 'Maushold'))).toEqual(Array(4).fill('3/1'));
  });
  it('twice stays twice with a second one, and it multiplies with Ditto and Arceus, which repeat the Aftermath', () => {
    expect(unown(after('Inkay', 'Maushold', 'Maushold'))).toHaveLength(2);
    expect(unown(after('Inkay', 'Maushold', '*Maushold'))).toHaveLength(3);
    for (const n of ['Ditto', 'Arceus']) expect(unown(after('Inkay', 'Maushold', n)), n).toHaveLength(4);
  });
  it('makes each one a summon of its own: Reuniclus and Sigilyph react to all of them', () => {
    const c = after('Malamar', 'Maushold', 'Reuniclus', 'Sigilyph');
    expect(unown(c)).toEqual(Array(4).fill('12/1'));
    expect(c.boards[0].find(u => u.card === 'Sigilyph')!.atk).toBe(1 + 4 * 2);
  });
  it('loses the extra ones on a full field, and each counts as a summon there', () => {
    const c = after('Malamar', 'Maushold', 'Spectrier', ...Array(4).fill('Snorlax') as string[]);
    expect(c.boards[0].map(u => u.card)).toEqual(['Unown', 'Maushold', 'Spectrier', ...Array(4).fill('Snorlax') as string[]]);
    expect(c.boards[0][3].atk).toBe(card('Snorlax').atk + 3 * 3); // Three of the four found no room.
  });
  it('does nothing once it has fainted, even together with the one that summons', () => {
    const { g, p, units } = on('Malamar', 'Maushold');
    const c = battle(g, p);
    for (const u of units) c.boards[0].find(x => x.uid === u.uid)!.hp = 0;
    c.processDeaths();
    expect(unown(c)).toHaveLength(2);
  });
  it('doesn\'t double a Pokémon that comes back with Sturdy', () => {
    expect(after('Veluza', 'Maushold').boards[0].map(u => u.card)).toEqual(['Veluza', 'Maushold']);
  });
  it('gives every one what the card does to the one it summons: Mienshao\'s Gems, Aegislash\'s attack', () => {
    const m = after('Mienshao', 'Maushold').boards[0].filter(u => u.card === 'Mienfoo');
    expect(m.map(u => [u.atk, u.hp])).toEqual(Array(4).fill([2, 2]));
    const { g, p, units } = on('Snorlax', 'Snorlax', 'Snorlax', 'Snorlax', 'Snorlax', 'Aegislash', 'Maushold');
    const c = new Combat([g.side(p), side([unit('Snorlax', { atk: 0, hp: 9999 })])], new Rng(1), { record: true });
    for (const u of units.slice(0, 5)) c.boards[0].find(x => x.uid === u.uid)!.hp = 0;
    c.processDeaths();
    const rats = c.boards[0].filter(u => u.card === 'Alolan Rattata').map(u => u.uid);
    expect(rats).toHaveLength(2);
    expect(c.frames.flatMap(f => (f.ev.t === 'attack' ? [f.ev.from] : [])).sort()).toEqual([...rats].sort());
  });
  it('summons a Pokémon from the hand twice, the same one', () => {
    const { g, p, units } = on('Pincurchin', 'Maushold');
    give(g, p, 'Raikou'); give(g, p, 'Elekid');
    const c = battle(g, p);
    drop(c, units[0]);
    expect(c.boards[0].map(u => u.card)).toEqual(['Maushold', 'Raikou', 'Raikou']);
  });
  it('doubles what Lunala brings back, but not the Emissary awakening', () => {
    const { g, p, units } = on('Ralts', 'Kirlia', 'Ralts', 'Kirlia', 'Maushold'), low = units.slice(0, 4);
    const c = new Combat([{ ...g.side(p), deity: { name: 'Lunala', atk: 1, hp: 1 } }, side([unit('Snorlax', { atk: 0, hp: 9999 })])], new Rng(1));
    for (const u of low) drop(c, u);
    expect(c.boards[0].map(u => u.card).sort()).toEqual(['Lunala', 'Maushold']);
    c.boards[0].find(u => u.card === 'Lunala')!.hp = 0; c.processDeaths();
    expect(c.boards[0].map(u => u.card).sort()).toEqual(['Kirlia', 'Kirlia', 'Maushold', 'Ralts', 'Ralts']);
  });
  it('the bots stand it with the cards that strengthen the field', () => {
    expect(arrangeRank(unit('Maushold'))).toBe(4);
  });
});

describe('linked cards from Girafarig and Farigiraf', () => {
  it('a plain one gives 2, of which one can be played', () => {
    const { g, p } = start(); p.badge = 4;
    g.sell(0, put(g, p, 'Farigiraf').uid);
    expect(names(p).length).toBe(2);
    for (const n of names(p)) { expect(card(n).types).toContain('Psychic'); expect(n).not.toBe('Farigiraf'); }
    g.sell(0, put(g, p, 'Girafarig').uid);
    expect(p.hand.slice(2).map(h => h.kind)).toEqual(['item', 'item']);
    expect(g.linkedTo(p, p.hand[2])).toEqual({ cards: [p.hand[3]], picks: 1 });
  });
  it('a Shiny gives 4, of which two can be played', () => {
    const { g, p } = start();
    g.getPair(p, 'item', {}, 2);
    // Items with nothing to choose, so playing them only plays them.
    for (const h of p.hand) if (h.kind === 'item') h.item = 'Coin Case';
    expect(g.linkedTo(p, p.hand[0])).toMatchObject({ picks: 2 });
    g.play(0, 0);
    expect(p.hand.length).toBe(3);
    expect(g.linkedTo(p, p.hand[0])).toMatchObject({ picks: 1 });
    g.play(0, 0);
    expect([p.hand.length, p.counters.discards]).toEqual([0, 2]);
  });
  it('are ordinary cards once every one left can be played', () => {
    const { g, p } = start();
    g.getPair(p, 'item', {}, 2);
    g.discard(p, 0); g.discard(p, 0);
    expect(p.hand.map(h => g.linkedTo(p, h))).toEqual([undefined, undefined]);
  });
});

describe('evolving', () => {
  it('3 Unown make a Shiny Unown, and Solosis can\'t be tripled', () => {
    const { g, p } = start();
    for (let i = 0; i < 4; i++) give(g, p, 'Solosis');
    expect(g.wouldEvolve(p, 'Solosis')).toBe(false);
    for (let i = 0; i < 3; i++) give(g, p, 'Unown');
    g.checkEvolutions(p);
    expect(names(p).filter(n => n === 'Solosis').length).toBe(4);
    const unown = p.hand.filter((h): h is Extract<HandCard, { kind: 'unit' }> => h.kind === 'unit' && h.unit.card === 'Unown');
    expect(unown.map(h => h.unit.shiny)).toEqual([true]);
  });
  it('no card evolves into an Emissary, and Duosion has no earlier stage', () => {
    expect(card('Cosmoem').evolutions).toEqual([]);
    expect(card('Duosion').from).toBeNull();
    for (const d of DEITY_CARDS) expect(CARDS.some(c => c.name === d.name), d.name).toBe(false);
  });
});

describe('the Psychic items', () => {
  const gift = (item: string, how: 'use' | 'discard', extra: [number, number] = [0, 0]) => {
    const { g, p } = start(); const s = put(g, p, 'Snorlax'); p.itemBonus = extra;
    if (how === 'use') use(g, p, item); else { junk(p, 1, item); g.discard(p, 0); }
    return item === 'Twisted Spoon' ? stats(s) : p.deity;
  };
  it('are used twice when discarded, with the extra stats Mart items have', () => {
    expect([gift('Twisted Spoon', 'use'), gift('Twisted Spoon', 'discard'), gift('Twisted Spoon', 'discard', [2, 0])]).toEqual([[3, 4], [4, 5], [8, 5]]);
    expect([gift('Sparkling Stone', 'use'), gift('Sparkling Stone', 'discard'), gift('Sparkling Stone', 'discard', [2, 0])]).toEqual([[8, 8], [15, 15], [19, 15]]);
  });
  it('Odd Keystone gives ₽2, or 2 maximum ₽ when discarded', () => {
    const { g, p } = start(); const max = p.maxGoldBonus;
    use(g, p, 'Odd Keystone');
    expect([p.gold, p.maxGoldBonus]).toEqual([12, max]);
    junk(p, 1, 'Odd Keystone'); g.discard(p, 0);
    expect(p.maxGoldBonus).toBe(max + 2);
  });
  it('are only in a lobby with Psychic', () => {
    const items = (types = PSYCHIC) => { const { g, p } = newGame(1, 'Cynthia', types); p.badge = 6; return g.martItems(p).filter(n => ITEM_FX[n].discarded).sort(); };
    expect(items()).toEqual(['Odd Keystone', 'Sparkling Stone', 'Twisted Spoon']);
    expect(items(OLD_FIVE)).toEqual([]);
  });
});

describe('the Psychic trainers', () => {
  it('Sabrina discards a card for a random Psychic Pokémon', () => {
    const { g, p } = start('Sabrina');
    expect(g.useSkill(0).ok).toBe(false);
    junk(p);
    expect(g.useSkill(0, undefined, 0).ok).toBe(true);
    expect([p.gold, p.counters.discards, p.hand.length]).toEqual([9, 1, 1]);
    expect(card(names(p)[0]).types).toContain('Psychic');
  });
  it('Olympia gets 2 linked Pokémon of her badge or lower, once a turn', () => {
    const { g, p } = start('Olympia');
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.gold, p.hand.length]).toEqual([8, 2]);
    for (const n of names(p)) expect(card(n).badge).toBe(1);
    expect(g.linkedTo(p, p.hand[0])).toEqual({ cards: [p.hand[1]], picks: 1 });
    expect(g.useSkill(0).ok).toBe(false);
    g.play(0, 0);
    expect(p.counters.discards).toBe(1);
  });
  it('Olympia needs bench room', () => {
    const { g, p } = start('Olympia');
    junk(p, 10);
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Bench is full' });
  });
});
