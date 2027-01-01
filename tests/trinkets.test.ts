/** Trinkets: the switch, the table and the offers (docs/trinkets.md). What they do is in trinket-fx.test.ts. */
import { describe, expect, it } from 'vitest';
import { parseTrinkets } from '../scripts/build-data';
import { LOBBY_POOL, RULES, TRINKETS, trinket } from '../src/core/data';
import { Game } from '../src/core/game';
import { Journal, checksum, type Step } from '../src/core/journal';
import { fromFile, logOf, readLog, toFile } from '../src/core/log';
import { Rng } from '../src/core/rng';
import { drawTrinkets } from '../src/core/trinkets';
import type { PType, Pending, Player } from '../src/core/types';
import { OLD_FIVE, put } from './helpers';

type Offer = Extract<Pending, { kind: 'trinket' }>;
const asked = (p: Player) => p.pending.find((x): x is Offer => x.kind === 'trinket');

/** Plays the human seat simply. `choice` answers a trinket; null is what the timer does. */
function play(seed: number, turns: number, o: { trinkets?: boolean; hard?: boolean; choice?: number | null; each?: (j: Journal) => void } = {}) {
  const j = Journal.start(seed, 'You', o.hard, o.trinkets), g = j.game, p = g.players[0];
  j.act(['trainer', g.offers[0][0]]);
  for (let t = 0; t < turns && g.phase === 'recruit' && p.alive; t++) {
    j.act(['open']);
    o.each?.(j);
    while (p.pending.length) j.act(['choose', asked(p) ? o.choice ?? null : 0]);
    j.act(['buy', 0]);
    if (p.hand.length) j.act(['play', 0, {}]);
    while (p.pending.length) j.act(['choose', 0]);
    j.act(['endShop']);
    j.fight();
  }
  return j;
}

/** A game as it opens a trinket turn, with this field and nobody having played. */
function at(turn: number, field: string[], o: { seed?: number; rotation?: PType[] } = {}) {
  const g = new Game({ seed: o.seed ?? 1, humans: 1, trainers: ['Cynthia'], rotation: o.rotation ?? OLD_FIVE, trinkets: true });
  for (const q of g.players.slice(1)) { g.offers[q.id] = [g.freeTrainers()[0]]; g.pickTrainer(q.id, g.offers[q.id][0]); }
  g.pickTrainer(0, 'Cynthia');
  const p = g.players[0];
  for (const n of field) put(g, p, n);
  g.turn = turn - 1;
  g.startTurn();
  return { g, p, offer: asked(p)! };
}

describe('the trinket table', () => {
  it('has 8 neutral trinkets and one of each type, in both sizes', () => {
    expect(TRINKETS).toEqual(parseTrinkets());
    for (const size of ['Lesser', 'Greater'] as const) {
      const all = TRINKETS.filter(t => t.size === size);
      expect(all.filter(t => !t.type)).toHaveLength(8);
      expect(all.flatMap(t => t.type ?? []).sort()).toEqual([...LOBBY_POOL].sort());
    }
    // Every one can be paid for with its turn's money, as there is no skip.
    for (const t of TRINKETS) { expect(t.cost, t.id).toBeLessThanOrEqual(RULES.startGold + RULES.trinkets.turns[t.size] - 1); expect(t.text, t.id).toMatch(/\.$/); }
  });
});

describe('what is offered', () => {
  it('keeps every rule, for any lobby and field', () => {
    const rng = new Rng(5);
    let several = 0;
    for (let n = 0; n < 4000; n++) {
      const size = n % 2 ? 'Lesser' : 'Greater', need = n % 2 ? 2 : 3, lobby = rng.sample(LOBBY_POOL, 5), has = new Map(lobby.map(t => [t, rng.int(5)]));
      const offer = drawTrinkets(rng, size, lobby, t => has.get(t) ?? 0), defs = offer.map(o => trinket(o.id));
      expect(new Set(offer.map(o => o.id)).size).toBe(4);
      expect(defs.every(t => t.size === size && (!t.type || lobby.includes(t.type)))).toBe(true);
      expect(defs.some(t => !t.type)).toBe(true);
      expect(Math.min(...offer.map(o => o.cost))).toBeLessThanOrEqual(2);
      const fresh = defs.filter(t => t.type && has.get(t.type)! < need);
      if (fresh.length > 1) several++; // Each has its discount.
      defs.forEach((t, i) => expect(offer[i].cost).toBe(fresh.includes(t) ? Math.max(0, t.cost - 2) : t.cost));
      const mine = TRINKETS.filter(t => t.size === size && t.type && lobby.includes(t.type)).map(t => has.get(t.type!)!), top = Math.max(...mine);
      if (top >= need) expect(defs.some(t => t.type && has.get(t.type) === top)).toBe(true);
    }
    expect(several).toBeGreaterThan(0);
  });

  it('counts the types on your field', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const { offer } = at(6, ['Charmander', 'Litleo', 'Vulpix', 'Froakie'], { seed });
      expect(offer.options).toContain('Consuming Claw (Lesser)');
      expect(offer.costs[offer.options.indexOf('Consuming Claw (Lesser)')]).toBe(2); // 3 Fire Pokémon are enough, so it costs what it says.
      const water = offer.options.indexOf('Lorewalker Scroll (Lesser)');
      if (water >= 0) expect(offer.costs[water]).toBe(0); // One Water Pokémon isn't enough: ₽2 less.
    }
  });

  it('asks for 2 Pokémon of a type on turn 6, and 3 on turn 9', () => {
    const price = (size: 'Lesser' | 'Greater', n: number) => {
      for (let seed = 1; ; seed++) { const o = drawTrinkets(new Rng(seed), size, ['Water', 'Fire'], t => (t === 'Water' ? n : 0)).find(x => trinket(x.id).type === 'Water'); if (o) return o.cost; }
    };
    expect([price('Lesser', 1), price('Lesser', 2)]).toEqual([0, 2]); // Lorewalker Scroll
    expect([price('Greater', 2), price('Greater', 3)]).toEqual([2, 4]); // Charming Panpipes
  });
});

describe('the choice', () => {
  it('comes on turns 6 and 9 and no other, to everyone', () => {
    const turns: number[] = [];
    const j = play(11, 11, { trinkets: true, each: ({ game: g }) => {
      if (asked(g.players[0])) turns.push(g.turn);
      for (const q of g.alive().slice(1)) expect(q.trinkets).toHaveLength(g.turn >= 9 ? 2 : g.turn >= 6 ? 1 : 0);
    } });
    expect(j.game.turn).toBeGreaterThan(9);
    expect(turns).toEqual([6, 9]);
    expect(j.game.players[0].trinkets.map(id => trinket(id).size)).toEqual(['Lesser', 'Greater']);
  }, 20_000);

  it('can be kept from the bots', () => {
    RULES.trinkets.bots = false;
    try {
      const { g, offer } = at(6, []);
      expect(offer.options).toHaveLength(4);
      expect(g.players.slice(1).every(q => !asked(q))).toBe(true);
    } finally { RULES.trinkets.bots = true; }
  });

  it('waits for an answer before anything else, and is paid from this turn\'s money', () => {
    for (let seed = 1; seed < 30; seed++) {
      const { g, p, offer } = at(9, ['Charmander'], { seed }), gold = p.gold, dear = offer.costs.indexOf(Math.max(...offer.costs));
      expect(gold).toBeGreaterThanOrEqual(Math.max(...offer.costs));
      expect([g.buy(0, 0), g.reroll(0), g.freeze(0), g.sell(0, p.board[0].uid), g.buyBadge(0)].some(r => r.ok)).toBe(false);
      expect(p.gold).toBe(gold);
      expect(g.choose(0, dear).ok).toBe(true);
      expect(p.trinkets).toEqual([offer.options[dear]]);
      expect(p.gold).toBe(gold - offer.costs[dear]);
      expect(p.turn.spent ?? 0).toBe(offer.costs[dear]);
      expect(g.reroll(0).ok).toBe(true);
    }
  });

  it('comes before a choice the turn already opened', () => {
    const { g, p } = at(6, ['Bulbasaur', 'Bulbasaur', 'Bulbasaur']); // A triple: evolve, or go Shiny.
    expect(p.pending.map(x => x.kind)).toEqual(['trinket', 'form']);
    g.choose(0, 0);
    expect(p.pending[0].kind).toBe('form'); // What the trinket itself asks comes after.
  });

  it('takes the cheapest when the time runs out', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { g, p, offer } = at(9, [], { seed });
      g.endShop();
      expect(p.trinkets).toHaveLength(1);
      expect(offer.costs[offer.options.indexOf(p.trinkets[0])]).toBe(Math.min(...offer.costs));
    }
  });
});

describe('the switch', () => {
  it('off, there are none, and on, nothing differs until the first offer', () => {
    const off = play(7, 11), g = off.game;
    expect(g.turn).toBeGreaterThan(6);
    expect(g.players.every(p => !p.trinkets.length)).toBe(true);
    const on = play(7, 11, { trinkets: true });
    expect(on.checks.slice(0, 4)).toEqual(off.checks.slice(0, 4)); // The fifth is taken as turn 6 opens, with the offer.
    expect(on.checks[4]).not.toBe(off.checks[4]);
  }, 20_000);

  it('drawing an offer leaves the game\'s own dice alone', () => {
    const state = (trinkets: boolean) => { const j = play(7, 5, { trinkets }); return [j.game.turn, j.game.rng.state, j.game.players.map(p => p.shop.map(s => s?.card))]; };
    expect(state(true)).toEqual(state(false));
    expect(state(true)[0]).toBe(6);
  }, 20_000);

  it('replays from the save, also with the choice still open', () => {
    let open = 0;
    const steps = (j: Journal) => JSON.parse(JSON.stringify(j.steps)) as Step[];
    const j = play(11, 11, { trinkets: true, hard: true, choice: 2, each: x => {
      const ask = asked(x.game.players[0]);
      if (!ask) return;
      open++;
      const r = Journal.replay(x.seed, x.name, steps(x), true, true);
      expect(checksum(r.game)).toBe(checksum(x.game));
      expect(r.game.players[0].pending[0]).toEqual(ask);
    } });
    expect(open).toBe(2);
    const [log] = fromFile(toFile([logOf(j, 1, 'b')])), r = Journal.replay(log.seed, 'You', log.steps, log.hard, log.trinkets);
    expect(log.trinkets).toBe(true);
    expect(r.checks).toEqual(log.checks);
    expect(checksum(r.game)).toBe(log.check);
    expect(r.game.players.map(p => p.trinkets)).toEqual(j.game.players.map(p => p.trinkets));
    expect(Journal.replay(log.seed, 'You', log.steps, log.hard).checks).not.toEqual(log.checks);
  }, 30_000);

  it('loads a log from before trinkets, as a game without them', () => {
    const { trinkets, ...old } = logOf(play(7, 2), 1, 'b');
    expect(trinkets).toBe(false);
    expect(readLog(old)).toEqual({ ...old, trinkets: false });
    expect(readLog({ ...old, trinkets: 'yes' })).toBeNull();
  });
});
