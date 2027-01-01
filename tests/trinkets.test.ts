/** Trinkets: the switch, the table and the offers (docs/trinkets.md). What they do is in trinket-fx.test.ts. */
import { describe, expect, it } from 'vitest';
import { parseTrinkets } from '../scripts/build-data';
import { LOBBY_POOL, RULES, TRINKETS, trinket } from '../src/core/data';
import { aiTurn } from '../src/core/ai';
import { Game } from '../src/core/game';
import { Journal, checksum, type Step } from '../src/core/journal';
import { fromFile, logOf, readLog, toFile } from '../src/core/log';
import { Rng } from '../src/core/rng';
import { drawTrinkets } from '../src/core/trinkets';
import type { PType, Pending, Player } from '../src/core/types';
import { OLD_FIVE, put, use } from './helpers';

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

/** How many trinkets this player has bought by this turn. */
const due = (p: Player, turn: number, on: boolean) => {
  const { turns, trainers } = RULES.trinkets, own = trainers[p.trainer];
  return (on ? Object.values(turns).filter(t => turn >= t).length : 0) + (own && turn >= own.turn ? 1 : 0);
};

/** A game as it opens a trinket turn, with this field and nobody having played. */
function at(turn: number, field: string[], o: { seed?: number; rotation?: PType[]; trainer?: string; off?: boolean; had?: string[] } = {}) {
  const mine = o.trainer ?? 'Cynthia', g = new Game({ seed: o.seed ?? 1, humans: 1, trainers: [mine], rotation: o.rotation ?? OLD_FIVE, trinkets: !o.off });
  for (const q of g.players.slice(1)) { g.offers[q.id] = [g.freeTrainers()[0]]; g.pickTrainer(q.id, g.offers[q.id][0]); }
  g.pickTrainer(0, mine);
  const p = g.players[0];
  p.trinkets.push(...o.had ?? []);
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
      expect(offer.options).toContain('Flash Fire (Lesser)');
      expect(offer.costs[offer.options.indexOf('Flash Fire (Lesser)')]).toBe(2); // 3 Fire Pokémon are enough, so it costs what it says.
      const water = offer.options.indexOf('Mystic Water (Lesser)');
      if (water >= 0) expect(offer.costs[water]).toBe(0); // One Water Pokémon isn't enough: ₽2 less.
    }
  });

  it('asks for 2 Pokémon of a type on turn 6, and 3 on turn 9', () => {
    const price = (size: 'Lesser' | 'Greater', n: number) => {
      for (let seed = 1; ; seed++) { const o = drawTrinkets(new Rng(seed), size, ['Water', 'Fire'], t => (t === 'Water' ? n : 0)).find(x => trinket(x.id).type === 'Water'); if (o) return o.cost; }
    };
    expect([price('Lesser', 1), price('Lesser', 2)]).toEqual([0, 2]); // Mystic Water
    expect([price('Greater', 2), price('Greater', 3)]).toEqual([2, 4]); // Sparkling Aria
  });
});

describe('the choice', () => {
  it('comes on turns 6 and 9 and no other, to everyone', () => {
    const turns: number[] = [];
    const j = play(13, 11, { trinkets: true, each: ({ game: g }) => {
      if (asked(g.players[0])) turns.push(g.turn);
      for (const q of g.alive().slice(1)) expect(q.trinkets).toHaveLength(due(q, g.turn, true));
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
  it('off, only Raifort and Lisia have any, and on, nothing differs until the first offer', () => {
    const off = play(7, 11), g = off.game;
    expect(g.turn).toBeGreaterThan(6);
    for (const p of g.alive()) expect(p.trinkets, p.trainer).toHaveLength(due(p, g.turn, false));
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
    const j = play(13, 11, { trinkets: true, hard: true, choice: 2, each: x => {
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

describe('Raifort and Lisia', () => {
  const WHO = [['Raifort', 5, 'Lesser', 'Treasure Hunt'], ['Lisia', 8, 'Greater', 'Ribbon Collection']] as const;

  it.each(WHO)('%s buys one on turn %i, with the switch on or off', (trainer, turn, size, skill) => {
    for (const off of [true, false]) for (let seed = 1; seed <= 10; seed++) {
      const { g, p, offer } = at(turn, ['Charmander'], { seed, trainer, off }), gold = p.gold;
      expect(offer.title).toBe(`${skill}: choose a ${size} trinket`);
      expect(new Set(offer.options).size).toBe(4);
      expect(offer.options.every(id => trinket(id).size === size)).toBe(true);
      expect(Math.max(...offer.costs)).toBeLessThanOrEqual(gold); // There is no skip.
      expect(g.reroll(0).ok).toBe(false);
      const dear = offer.costs.indexOf(Math.max(...offer.costs));
      g.choose(0, dear);
      expect([p.trinkets, p.gold]).toEqual([[offer.options[dear]], gold - offer.costs[dear]]);
    }
  });

  it.each(WHO)('%s has no other turn of their own, and the usual two only with the switch on', (trainer, own) => {
    const asks = (off: boolean) => Array.from({ length: 12 }, (_, i) => i + 1).filter(t => at(t, [], { trainer, off }).offer);
    expect(asks(true)).toEqual([own]);
    expect(asks(false)).toEqual([own, 6, 9].sort((a, b) => a - b));
  });

  it('are never offered a trinket they have', () => {
    for (const [trainer, turn, size] of [['Raifort', 6, 'Lesser'], ['Lisia', 9, 'Greater']] as const) for (const had of TRINKETS.filter(t => t.size === size)) for (let seed = 1; seed <= 5; seed++) {
      const { offer } = at(turn, ['Charmander', 'Litleo', 'Vulpix'], { seed, trainer, had: [had.id] });
      expect(offer.options).toHaveLength(4);
      expect(offer.options).not.toContain(had.id);
    }
  });

  it('give the place of a type whose trinket they have to the next most common type', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { offer } = at(6, ['Charmander', 'Litleo', 'Vulpix', 'Froakie', 'Froakie'], { seed, trainer: 'Raifort', had: ['Flash Fire (Lesser)'] });
      expect(offer.options).toContain('Mystic Water (Lesser)');
    }
  });

  it('can be offered Mt. Chimney without the switch, once the Mart was buffed', () => {
    const offered = (buffed: boolean) => {
      const g = new Game({ seed: 3, humans: 1, trainers: ['Lisia'], rotation: OLD_FIVE }), p = g.players[0];
      for (const q of g.players.slice(1)) { g.offers[q.id] = [g.freeTrainers()[0]]; g.pickTrainer(q.id, g.offers[q.id][0]); }
      g.pickTrainer(0, 'Lisia');
      for (const n of ['Charmander', 'Litleo', 'Vulpix']) put(g, p, n);
      if (buffed) g.martBuff(p, 1, 1);
      g.turn = 7; g.startTurn();
      return asked(p)!.options.includes('Mt. Chimney (Greater)');
    };
    expect([offered(false), offered(true)]).toEqual([false, true]);
  });

  it.each(WHO)('%s still buys it after Ability Capsule, which never offers the skill', (trainer, turn) => {
    const { g, p } = at(2, [], { trainer, off: true });
    for (let i = 0; i < 40; i++) {
      p.hand = []; use(g, p, 'Ability Capsule');
      expect((p.pending[0] as { options: string[] }).options.some(o => o.includes('Treasure Hunt') || o.includes('Ribbon Collection'))).toBe(false);
      p.pending.length = 0;
    }
    p.skill = 'Cynthia';
    g.turn = turn - 1; g.startTurn();
    expect(asked(p)).toBeDefined();
  });

  it.each(WHO)('a bot playing %s buys theirs, even where the bots get no others', (trainer, turn) => {
    RULES.trinkets.bots = false;
    try {
      const { g, p } = at(turn, ['Charmander'], { trainer });
      p.human = false;
      aiTurn(g, p);
      expect(p.trinkets).toHaveLength(1);
    } finally { RULES.trinkets.bots = true; }
  });

  it('replay from the save, with the switch off', () => {
    for (const [trainer, turns] of [['Raifort', 6], ['Lisia', 9]] as const) {
      const seed = Array.from({ length: 400 }, (_, i) => i + 1).find(s => Journal.start(s, 'You').game.offers[0].includes(trainer))!;
      const j = Journal.start(seed, 'You'), p = j.game.players[0];
      j.act(['trainer', trainer]);
      for (let t = 0; t < turns && j.game.phase === 'recruit' && p.alive; t++) {
        j.act(['open']);
        while (p.pending.length) j.act(['choose', 0]);
        for (let i = 0; i < 2; i++) { j.act(['buy', i]); if (p.hand.length) j.act(['play', 0, {}]); while (p.pending.length) j.act(['choose', 0]); }
        j.act(['endShop']);
        j.fight();
      }
      expect(p.trinkets).toHaveLength(1);
      const r = Journal.replay(seed, 'You', JSON.parse(JSON.stringify(j.steps)) as Step[]);
      expect(checksum(r.game)).toBe(checksum(j.game));
      expect(r.game.players[0].trinkets).toEqual(p.trinkets);
    }
  }, 30_000);
});
