/** The trainers (docs/GDD.md §4.1): the type trainers of Fire, Water, Grass, Fighting, Dark and Flying, the neutral trainers, and how the AI plays them. Electric, Bug and Dragon trainers are in their type file. */
import { describe, expect, it } from 'vitest';
import { aiTurn, cardScore } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { ITEMS, RULES, SHOP_CARDS, card } from '../src/core/data';
import { FEATHERS } from '../src/core/effects';
import { Game } from '../src/core/game';
import type { Player } from '../src/core/types';
import { unitKeywords } from '../src/core/units';
import { INITIAL, bugAiGame, give, newGame, playNamed, poolTotal, put, setShop, settle, stats, use } from './helpers';

const item = (n: string, id = 5000) => ({ kind: 'item' as const, item: n, id });
const at = (trainer: string) => { const x = newGame(1, trainer); x.p.badge = 4; x.p.gold = 30; return x; };

describe('Flannery', () => {
  it('counts the damage her Pokémon deal in combat, attacks and effects', () => {
    const { g, p } = newGame(1, 'Flannery');
    const mine = [g.newUnit('Darumaka'), g.newUnit('Charmander')];
    const foes = [g.newUnit('Machop')];
    const r = new Combat([{ ...g.side(p), units: mine }, { units: foes, badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng).run();
    expect(r.dealt[0]).toBeGreaterThan(0);
    expect(r.dealt[1]).toBeGreaterThan(0);
  });
  it('after 150 damage, gets 2 random Fire Pokémon at the start of each turn', () => {
    const { g, p } = newGame(1, 'Flannery');
    p.counters.flameDealt = RULES.flameChargeDamage - 1;
    g.startTurn();
    expect(p.hand.length).toBe(0);
    p.counters.flameDealt = RULES.flameChargeDamage;
    g.startTurn();
    const got = g.handUnits(p).map(u => SHOP_CARDS.find(c => c.name === u.card)!);
    expect(got.length).toBe(2);
    expect(got.every(c => c.types.includes('Fire') && c.badge <= p.badge)).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Mela', () => {
  it('Starfire takes a Mart Pokémon, with what was used on it, for ₽2 and Recoil 2', () => {
    const { g, p } = newGame(1, 'Mela');
    p.gold = 5;
    const s = p.shop[0]!;
    s.atk = 2; s.hp = 1;
    const hp = p.hp + p.armor;
    expect(g.skillInfo(p).needsSlot).toBe(true);
    expect(g.useSkill(0, undefined, undefined, s.id).ok).toBe(true);
    expect(p.shop[0]).toBeNull();
    const u = g.handUnits(p)[0];
    expect([u.card, u.atk, u.hp]).toEqual([s.card, card(s.card).atk + 2, card(s.card).hp + 1]);
    expect([p.gold, p.hp + p.armor]).toEqual([3, hp - 2]);
    expect(poolTotal(g)).toBe(INITIAL);
    expect(g.useSkill(0, undefined, undefined, p.shop[1]!.id).ok).toBe(false);
  });
  it('Starfire takes a Mart item', () => {
    const { g, p } = newGame(1, 'Mela');
    const s = p.itemShop[0]!;
    expect(g.useSkill(0, undefined, undefined, s.id).ok).toBe(true);
    expect(p.hand.map(h => h.kind === 'item' && h.item)).toEqual([s.item]);
  });
  it('Starfire needs a card in the Mart and room on the bench', () => {
    const { g, p } = newGame(1, 'Mela');
    p.shop = []; p.itemShop = [];
    expect(g.skillInfo(p).reason).toBe('The Mart is empty');
  });
});

describe('Nessa', () => {
  it("Nessa's Ambitions opens at 30 Atk on the field, stays open, and Discovers a Water Pokémon for ₽1", () => {
    const { g, p } = newGame(1, 'Nessa');
    p.gold = 5;
    const u = g.newUnit('Totodile');
    p.board.push(u);
    expect(g.skillInfo(p).reason).toBe('Opens at 30 Atk on your field');
    u.atk = 30;
    g.checkEvolutions(p);
    u.atk = 1; // Selling or shrinking afterwards doesn't close it again.
    expect(g.skillInfo(p).usable).toBe(true);
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('discover');
    for (const n of pd.options) expect(card(n).types).toContain('Water');
    expect(g.choose(0, 0).ok).toBe(true);
    expect(g.handUnits(p).map(x => x.card)).toEqual([pd.options[0]]);
    expect(p.gold).toBe(4);
  });
});

describe('Lana', () => {
  it("Lana's Aid gives a random TM at the start of each turn, from a Pokémon at your badge or lower", () => {
    const { g, p } = newGame(1, 'Lana');
    expect(p.hand.filter(h => h.kind === 'move').length).toBe(1); // Turn 1 has one too.
    for (let t = 0; t < 3; t++) g.startTurn();
    const moves = p.hand.filter(h => h.kind === 'move');
    expect(moves.length).toBe(4);
    for (const m of moves) if (m.kind === 'move') expect(card(m.from).badge).toBeLessThanOrEqual(p.badge);
  });
});

describe('Erika', () => {
  it('Overgrowth: every 3 Grass Pokémon played take ₽3 off the next badge', () => {
    const { g, p } = newGame(1, 'Erika');
    p.badgeCost = 5;
    for (const n of ['Bulbasaur', 'Charmander', 'Capsakid']) { give(g, p, n); playNamed(g, p, n); }
    expect(p.badgeCost).toBe(5);
    give(g, p, 'Sunkern'); playNamed(g, p, 'Sunkern');
    expect(p.badgeCost).toBe(2);
    expect(g.overgrowth(p)).toBe(0);
  });
});

describe('Gardenia', () => {
  it('Solar Power: an Ogerpon for every 10 cards bought', () => {
    const { g, p } = newGame(1, 'Gardenia');
    const buyOne = (k: number) => {
      p.gold = 10; p.hand = [];
      if (k % 2) { setShop(p, 'Charmander'); expect(g.buy(0, 0).ok).toBe(true); }
      else { p.itemShop = [{ id: 900 + k, item: 'Potion', frozen: false }]; expect(g.buyItem(0, 0).ok).toBe(true); }
    };
    for (let k = 0; k < 9; k++) buyOne(k);
    expect(g.solarPower(p)).toBe(9);
    buyOne(9);
    expect(g.handUnits(p).map(u => u.card)).toContain('Ogerpon');
    expect(g.solarPower(p)).toBe(0);
    for (let k = 10; k < 19; k++) buyOne(k);
    expect(g.handUnits(p).map(u => u.card)).not.toContain('Ogerpon'); // buyOne clears the hand
    buyOne(19);
    expect(g.handUnits(p).map(u => u.card)).toContain('Ogerpon');
  });
});

describe('Maylene', () => {
  it('Bulk Up gets 2 Gems for ₽1, twice a turn', () => {
    const { g, p } = newGame(1, 'Maylene');
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.hand.map(h => h.kind), p.gold]).toEqual([['gem', 'gem'], 2]);
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.hand.length, p.gold]).toEqual([4, 1]);
    expect(g.skillInfo(p).reason).toBe('Already used twice this turn');
  });
});

describe('Bea', () => {
  it('Crossroads opens at Badge 4 and Discovers a Fighting Pokémon at your badge or lower for ₽1', () => {
    const { g, p } = newGame(1, 'Bea');
    p.gold = 10;
    p.badge = 3;
    expect(g.skillInfo(p).reason).toBe('Opens at Badge 4');
    p.badge = 4;
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('discover');
    expect(pd.options.length).toBe(3);
    for (const n of pd.options) { expect(card(n).types, n).toContain('Fighting'); expect(card(n).badge).toBeLessThanOrEqual(4); }
    expect(p.gold).toBe(9);
    expect(g.choose(0, 0).ok).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Karen', () => {
  it('gives a friendly Pokémon Sturdy until her next turn, for ₽0', () => {
    const { g, p } = newGame(1, 'Karen');
    const u = put(g, p, 'Charmander');
    put(g, p, 'Gastly'); // Already has Sturdy, so it can't be picked.
    expect(g.canTarget(p, p.board[1])).toBe(false);
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    expect(unitKeywords(u)).toContain('revive');
    expect(p.gold).toBe(3);
    g.startTurn();
    expect(unitKeywords(u)).not.toContain('revive');
  });
});

describe('Agatha', () => {
  it('opens at Badge 2: knocks out a friendly Dark Pokémon for a random one, for ₽1', () => {
    const { g, p } = newGame(1, 'Agatha');
    p.gold = 5;
    const h = put(g, p, 'Murkrow');
    const c = put(g, p, 'Charmander');
    expect(g.skillInfo(p).reason).toBe('Opens at Badge 2');
    p.badge = 2;
    expect(g.canTarget(p, c)).toBe(false);
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.includes(h)).toBe(false);
    const got = g.handUnits(p).map(u => card(u.card));
    expect(got.length).toBe(1);
    expect(got[0].types).toContain('Dark');
    expect(got[0].badge).toBeLessThanOrEqual(2);
    expect(p.gold).toBe(4);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Flying trainers', () => {
  const start = (t: string) => newGame(1, t, ['Fire', 'Water', 'Grass', 'Dark', 'Flying']);
  it('are only offered when Flying is in the lobby', () => {
    for (const t of ['Skyla', 'Kahili']) {
      expect(new Game({ seed: 1, humans: 1, rotation: ['Fire', 'Water', 'Grass', 'Dark', 'Flying'] }).freeTrainers()).toContain(t);
      expect(newGame().g.freeTrainers()).not.toContain(t);
    }
  });
  it('Skyla gains ₽1 for each Flying Pokémon she buys, second types included, and it counts as a gain', () => {
    const { g, p } = start('Skyla');
    let beats = 0;
    g.onPassive = x => { if (x === p) beats++; };
    const t = put(g, p, 'Tornadus');
    p.gold = 10;
    setShop(p, 'Doduo', 'Yveltal', 'Charmander');
    g.buy(0, 0); expect(p.gold).toBe(8);
    g.buy(0, 1); expect(p.gold).toBe(6);
    g.buy(0, 2); expect(p.gold).toBe(3);
    expect([beats, t.atk, t.hp]).toEqual([2, 3 + 2, 7 + 2]);
    g.addCard(p, 'Doduo');
    expect(p.gold).toBe(3); // Given, not bought.
  });
  it('Kahili gets a random Feather for ₽2, once a turn, from turn 3', () => {
    const { g, p } = start('Kahili');
    p.gold = 10;
    expect(g.skillInfo(p).reason).toBe('Opens on turn 3');
    while (g.turn < 3) g.startTurn();
    p.hand = []; p.gold = 10;
    expect(g.skillInfo(p).needsTarget).toBe(false);
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(8);
    expect(p.hand.map(h => h.kind === 'item' && FEATHERS.includes(h.item))).toEqual([true]);
    expect(g.useSkill(0).ok).toBe(false);
    g.startTurn();
    p.gold = 10;
    p.hand = Array.from({ length: RULES.handSize }, (_, i) => ({ kind: 'gem' as const, id: 8000 + i }));
    expect(g.useSkill(0).ok).toBe(false);
    expect(p.gold).toBe(10);
  });
});

describe('Dawn', () => {
  it('skips turn 1, Discovers a Badge 6, 4 and 2 Pokémon, and gets each at its badge', () => {
    const { g, p } = newGame(1, 'Dawn');
    expect(g.skipping(p)).toBe(true);
    expect(g.reroll(0).ok).toBe(false);
    const picked: string[] = [];
    for (const badge of [6, 4, 2]) {
      const pd = p.pending[0] as { kind: string; options: string[] };
      expect(pd.kind).toBe('discover');
      for (const n of pd.options) expect(card(n).badge).toBe(badge);
      picked.push(pd.options[0]);
      expect(g.choose(0, 0).ok).toBe(true);
    }
    expect(p.hand.length).toBe(0);
    g.startTurn();
    expect(g.skipping(p)).toBe(false);
    p.gold = 10; p.badgeCost = 0;
    expect(g.buyBadge(0).ok).toBe(true);
    expect(g.handUnits(p).map(u => u.card)).toEqual([picked[2]]);
    expect(p.festival.map(f => f.badge)).toEqual([6, 4]);
  });
});

describe('Taunie', () => {
  it('skips turns 1 and 2, then Discovers a Badge 3 and a Badge 4 Pokémon', () => {
    const { g, p } = newGame(1, 'Taunie');
    expect(g.skipping(p)).toBe(true);
    g.startTurn();
    expect(g.skipping(p)).toBe(true);
    expect(p.pending.length).toBe(0);
    g.startTurn();
    expect(g.skipping(p)).toBe(false);
    const badges = p.pending.map(pd => (pd as { options: string[] }).options.map(n => card(n).badge));
    expect(badges.map(b => [...new Set(b)])).toEqual([[3], [4]]);
  });
});

describe('Briar', () => {
  it('bets ₽1 on a fight between two other players, and gets 3 Pearls if right', () => {
    const { g, p } = newGame(1, 'Briar');
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { kind: string; options: string[] };
    expect(pd.kind).toBe('option');
    expect(g.choose(0, 0).ok).toBe(true);
    const w = p.wager!;
    expect([w.a, w.b]).not.toContain(p.id);
    expect(w.pick).toBe(w.a);
    expect(g.skillInfo(p).usable).toBe(false);
    const settle = (winner: 0 | 1) => (g as unknown as { settleWager: (p: Player, out: unknown[]) => void })
      .settleWager(p, [{ a: w.a, b: w.b, result: { winner } }]);
    settle(0);
    expect(p.hand.map(h => h.kind === 'item' && h.item)).toEqual(['Pearl', 'Pearl', 'Pearl']);
    p.hand = [];
    p.wager = { ...w };
    settle(1);
    expect(p.hand.length).toBe(0);
    expect(p.wager).toBeUndefined();
  });
  it('the fights she can bet on are the ones that happen', () => {
    const { g, p } = newGame(1, 'Briar');
    const planned = g.nextPairs!.map(([a, b]) => [a.id, b === 'ghost' ? 'ghost' : b.id].join('-')).sort();
    const fought = g.endTurn(aiTurn).map(x => [x.a, x.b].join('-')).sort();
    expect(fought).toEqual(planned);
    void p;
  });
});

describe('Professor Sada', () => {
  it('opens on turn 3: Discovers a plain copy of a Pokémon that fainted last combat, for ₽2', () => {
    const { g, p } = newGame(1, 'Sada');
    p.gold = 5;
    p.lastFainted = ['Charmander', 'Charmander', 'Zubat'];
    expect(g.skillInfo(p).reason).toBe('Opens on turn 3');
    g.startTurn(); g.startTurn();
    p.gold = 5;
    expect(g.useSkill(0).ok).toBe(true);
    const pd = p.pending[0] as { options: string[] };
    expect([...pd.options].sort()).toEqual(['Charmander', 'Zubat']);
    expect(g.choose(0, 0).ok).toBe(true);
    expect(g.handUnits(p).map(u => [u.card, u.atk, u.hp])).toEqual([[pd.options[0], card(pd.options[0]).atk, card(pd.options[0]).hp]]);
    expect(p.gold).toBe(3);
  });
  it('combat reports the Pokémon that fainted on each side', () => {
    const { g, p } = newGame(1, 'Sada');
    const r = new Combat([{ ...g.side(p), units: [g.newUnit('Charmander')] }, { units: [g.newUnit('Regigigas')], badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng).run();
    expect(r.fainted[0]).toEqual(['Charmander']);
    expect(r.attacksBy[0] + r.attacksBy[1]).toBe(r.attacks);
  });
});

describe('Gloria', () => {
  it('after 14 attacks, the first Pokémon she buys each turn is free', () => {
    const { g, p } = newGame(1, 'Gloria');
    p.gold = 10; setShop(p, 'Charmander', 'Charmander');
    expect(g.buyCost(p, p.shop[0]!)).toBe(3);
    p.counters.championAttacks = RULES.championAttacks;
    expect(g.buyCost(p, p.shop[0]!)).toBe(0);
    expect(g.buy(0, 0).ok).toBe(true);
    expect(p.gold).toBe(10);
    expect(g.buyCost(p, p.shop[1]!)).toBe(3);
    g.startTurn();
    expect(g.buyCost(p, p.shop.find(Boolean)!)).toBe(0);
  });
});

describe('Zinnia', () => {
  it('from turn 7, summons a copy of her Pokémon with the most HP once there is room', () => {
    const { g, p } = newGame(1, 'Zinnia');
    expect(g.side(p).ascent).toBe(false);
    for (let t = 1; t < RULES.ascentTurn; t++) g.startTurn();
    expect(g.side(p).ascent).toBe(true);
    const big = g.newUnit('Charmander'); big.atk = 2; big.hp = 9;
    const r = new Combat([{ ...g.side(p), units: [g.newUnit('Charmander'), big] }, { units: [g.newUnit('Machop')], badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const first = r.frames.find(f => f.text.startsWith('Dragon Ascent'))!;
    expect(first.boards[0].map(u => [u.atk, u.hp])).toEqual([[1, 3], [2, 9], [2, 9]].map(([a, h], i) => i === 0 ? [card('Charmander').atk, card('Charmander').hp] : [a, h]));
    expect(r.frames.filter(f => f.text.startsWith('Dragon Ascent')).length).toBe(1);
  });
  it('with a full field, waits until there is room', () => {
    const { g, p } = newGame(1, 'Zinnia');
    for (let t = 1; t < RULES.ascentTurn; t++) g.startTurn();
    const units = Array.from({ length: RULES.boardSize }, () => g.newUnit('Charmander'));
    const r = new Combat([{ ...g.side(p), units }, { units: [g.newUnit('Regigigas')], badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const i = r.frames.findIndex(f => f.text.startsWith('Dragon Ascent'));
    expect(i).toBeGreaterThan(r.frames.findIndex(f => f.ev.t === 'faint'));
  });
});

describe('Lusamine', () => {
  it('each Pokémon she sells also gives ₽1 next turn', () => {
    const { g, p } = newGame(1, 'Lusamine');
    const u = put(g, p, 'Charmander');
    expect(g.sell(0, u.uid).ok).toBe(true);
    expect(p.goldNext).toBe(1);
  });
  it('a sale made by an item counts too (Baton Pass)', () => {
    const { g, p } = newGame(1, 'Lusamine');
    const u = put(g, p, 'Charmander');
    put(g, p, 'Machop');
    use(g, p, 'Baton Pass', u);
    expect(p.goldNext).toBe(1);
  });
});

describe('Nemona', () => {
  it('Copycat ignores your badge and fills only as many slots as fit', () => {
    const { g, p } = newGame(1, 'Nemona');
    p.gold = 5;
    p.lastOpponentBoard = ['Machop', 'Charmander', 'Riolu', 'Mankey', 'Machoke', 'Zubat', 'Machamp'];
    expect(p.badge).toBe(1);
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.shop.length).toBe(g.shopSize(p));
    p.lastOpponentBoard = ['Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp'];
    p.skillUses = 0;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.shop.every(s => s?.card === 'Machamp')).toBe(true);
  });
});

describe('Sonia', () => {
  it('Discovers a Badge 1 stage 1 with a stage 3, then gets a copy on every odd turn, Boxed until the next turn', () => {
    const { g, p } = newGame(1, 'Sonia');
    const pd = p.pending[0];
    expect(pd.kind).toBe('discover');
    const options = (pd as { options: string[] }).options;
    expect(options.length).toBe(3);
    for (const n of options) {
      const c = SHOP_CARDS.find(x => x.name === n)!;
      expect(c.badge).toBe(1);
      expect(c.from).toBeNull();
      const mid = SHOP_CARDS.find(x => x.name === c.evolutions[0].to)!;
      expect(mid.evolutions.length).toBeGreaterThan(0);
    }
    expect(g.choose(0, 1).ok).toBe(true);
    const name = options[1];
    expect(p.starter).toBe(name);
    /** Copies that can be used, and Boxed ones. */
    const copies = () => [g.readyUnits(p), g.handUnits(p)].map(us => us.filter(u => u.card === name).length);
    expect(copies()).toEqual([0, 1]);
    expect(g.play(0, 0).ok).toBe(false);
    g.startTurn(); // turn 2: it opens, and no other comes
    expect(copies()).toEqual([1, 1]);
    g.startTurn(); // turn 3
    expect(copies()).toEqual([1, 2]);
    g.startTurn(); // turn 4
    expect(copies()).toEqual([2, 2]);
    g.startTurn(); // turn 5: the third is Boxed, so nothing evolves yet
    expect(copies()).toEqual([2, 3]);
    g.startTurn(); // turn 6: it opens, and the three triple into the next stage
    settle(g);
    expect([...g.handUnits(p), ...p.board].some(u => u.card === SHOP_CARDS.find(x => x.name === name)!.evolutions[0].to)).toBe(true);
  });
});

describe('Ability Capsule', () => {
  it('never offers a start-of-game skill (Sonia, Dawn, Taunie)', () => {
    const { g, p } = newGame(1, 'Nemona');
    for (let i = 0; i < 200; i++) {
      const opts = (g as unknown as { skillOptions: (p: Player) => { kind: string }[] }).skillOptions(p);
      expect(opts.every(t => t.kind !== 'start')).toBe(true);
    }
  });
});

describe('a passive reports each time it triggers', () => {
  const watch = (trainer: string) => { const { g, p } = newGame(1, trainer); const seen = { n: 0 }; g.onPassive = x => { if (x === p) seen.n++; }; return { g, p, seen }; };
  it('Flannery only once it is open, and Lana each turn', () => {
    const f = watch('Flannery');
    f.g.startTurn(); expect(f.seen.n).toBe(0);
    f.p.counters.flameDealt = RULES.flameChargeDamage;
    f.g.startTurn(); expect(f.seen.n).toBe(1);
    const l = watch('Lana');
    l.p.hand = []; l.g.startTurn(); expect(l.seen.n).toBe(1);
  });
  it('Gloria for the free Pokémon only, and Lusamine for each sale', () => {
    const { g, p, seen } = watch('Gloria');
    p.gold = 10; p.counters.championAttacks = RULES.championAttacks;
    setShop(p, 'Charmander', 'Charmander');
    g.buy(0, 0); g.buy(0, 1);
    expect(seen.n).toBe(1);
    const l = watch('Lusamine');
    l.g.sell(0, put(l.g, l.p, 'Charmander').uid);
    expect(l.seen.n).toBe(1);
  });
  it('Erika on the third Grass Pokémon, and Gardenia on the tenth card', () => {
    const { g, p, seen } = watch('Erika');
    for (const n of ['Bulbasaur', 'Capsakid']) { give(g, p, n); playNamed(g, p, n); }
    expect(seen.n).toBe(0);
    give(g, p, 'Sunkern'); playNamed(g, p, 'Sunkern');
    expect(seen.n).toBe(1);
    const s = watch('Gardenia');
    s.p.gold = 10; s.p.counters.solarBought = RULES.solarPowerBuys - 2;
    setShop(s.p, 'Charmander', 'Charmander');
    s.g.buy(0, 0); expect(s.seen.n).toBe(0);
    s.g.buy(0, 1); expect(s.seen.n).toBe(1);
  });
});

describe('Ariana', () => {
  const at = (turn: number) => { const x = newGame(1, 'Ariana'); x.g.turn = turn; x.p.gold = 20; return x; };
  it('costs ₽11 on turn 1, ₽1 less each turn, and never less than ₽0', () => {
    for (const [turn, cost] of [[1, 11], [5, 7], [12, 0], [15, 0]]) { const { g, p } = at(turn); expect(g.skillInfo(p).cost).toBe(cost); }
    const { g, p } = at(5);
    p.gold = 6;
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Not enough ₽' });
  });
  it('takes the whole Mart without buying it, and the price starts over', () => {
    const { g, p } = at(5);
    p.shop[0]!.atk += 3;
    const cards = p.shop.filter(Boolean).map(s => s!.card), items = p.itemShop.filter(Boolean).map(s => s!.item), atk = p.shop[0]!.atk;
    const before = { ...p.counters };
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(13);
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind === 'item' ? h.item : ''))).toEqual([...cards, ...items]);
    const first = p.hand[0];
    expect(first.kind === 'unit' && first.unit.atk).toBe(g.newUnit(cards[0]).atk + atk);
    expect([...p.shop, ...p.itemShop].some(Boolean)).toBe(false);
    expect(p.counters).toEqual({ ...before, skillSince: 5 });
    expect(g.skillCost(p)).toBe(11);
    g.turn = 6;
    expect(g.skillCost(p)).toBe(10);
  });
  it('leaves what the bench has no room for', () => {
    const { g, p } = at(5);
    const n = [...p.shop, ...p.itemShop].filter(Boolean).length;
    while (p.hand.length < RULES.handSize - 1) p.hand.push({ kind: 'gem', id: 6000 + p.hand.length });
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.hand.length).toBe(RULES.handSize);
    expect([...p.shop, ...p.itemShop].filter(Boolean).length).toBe(n - 1);
  });
});

describe('Rosa', () => {
  const end = (turn: number, fill: (x: ReturnType<typeof newGame>) => void) => { const x = newGame(1, 'Rosa'); x.g.turn = turn; fill(x); x.g.endShop(); return x.p; };
  it('works at the end of every 3rd turn, and counts down to it', () => {
    const { g, p } = newGame(1, 'Rosa');
    expect([1, 2, 3, 4, 5, 6].map(t => { g.turn = t; return g.encourageLeft(p); })).toEqual([3, 2, 1, 3, 2, 1]);
    for (const [turn, n] of [[1, 1], [2, 1], [3, 2], [4, 1], [6, 2]]) expect(end(turn, x => x.p.hand.push(item('Potion'))).hand.length).toBe(n);
  });
  it('gives a plain copy of a Pokémon', () => {
    const p = end(3, ({ g, p }) => { const u = g.newUnit('Machop', { shiny: true }); u.atk += 9; p.hand.push({ kind: 'unit', unit: u }, item('Potion')); });
    const h = p.hand[2];
    expect(h.kind === 'unit' && [h.unit.card, h.unit.shiny]).toEqual(['Machop', false]);
    expect(h.kind === 'unit' && p.hand[0].kind === 'unit' && h.unit.atk < p.hand[0].unit.atk).toBe(true);
  });
  it('passes over a Boxed Pokémon and TMs, and copies Gems and Presents', () => {
    const p = end(3, ({ g, p }) => p.hand.push({ kind: 'unit', unit: g.newUnit('Machop'), boxed: 9 }, { kind: 'move', from: 'Psyduck', m: 1, id: 1 }, { kind: 'present', badge: 4, from: 'Machoke', id: 2 }));
    expect(p.hand.map(h => h.kind)).toEqual(['unit', 'present', 'present']);
    expect(p.hand[2]).toMatchObject({ badge: 4 });
    expect((p.hand[2] as { id: number }).id).not.toBe(2);
    expect(end(3, x => x.p.hand.push({ kind: 'gem', id: 1 })).hand.length).toBe(2);
  });
  it('gives nothing with an empty or a full bench', () => {
    expect(end(3, () => {}).hand).toEqual([]);
    expect(end(3, ({ p }) => { while (p.hand.length < RULES.handSize) p.hand.push({ kind: 'gem', id: p.hand.length }); }).hand.length).toBe(RULES.handSize);
  });
  it('starts counting on the turn Ability Capsule gives it', () => {
    const { g, p } = newGame(1, 'Rosa');
    p.counters.skillSince = 5;
    expect([5, 6, 7, 8].map(t => { g.turn = t; return g.encourageLeft(p); })).toEqual([3, 2, 1, 3]);
  });
});

describe('Gwynn', () => {
  it('fills the Mart with Mart items for ₽0, once a turn', () => {
    const { g, p } = newGame(1, 'Gwynn');
    const n = p.shop.length + p.itemShop.length, gold = p.gold, pool = { ...g.pool }, was = p.shop.map(s => s!.card);
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.gold, p.shop.length, p.itemShop.length]).toEqual([gold, 0, n]);
    expect(p.itemShop.every(s => ITEMS.find(i => i.name === s!.item)!.badge <= p.badge)).toBe(true);
    for (const c of was) pool[c]++;
    expect(g.pool).toEqual(pool); // The Pokémon went back.
    expect(g.useSkill(0)).toMatchObject({ ok: false });
  });
});

describe('the AI with them', () => {
  it('plays whole turns, and Ariana and Gwynn use their skills', () => {
    const run = (name: string, turn: number) => {
      const { g, p } = newGame(3, name);
      g.turn = turn; p.gold = 10; p.badge = 2;
      for (const n of ['Machop', 'Sunkern']) put(g, p, n);
      aiTurn(g, p);
      return p.log.some(l => l.includes('Used'));
    };
    expect(run('Ariana', 8)).toBe(true);
    expect(run('Gwynn', 3)).toBe(true);
  });

  it('Ariana waits while the Mart holds nothing her field would keep', () => {
    const { g, p } = newGame(3, 'Ariana');
    g.turn = 4; p.gold = 10; p.badge = 2; // Rouse costs ₽8; the four Pokémon would sell for ₽4.
    for (const n of ['Machop', 'Riolu', 'Timburr', 'Totodile', 'Wingull', 'Rookidee', 'Gastly']) { const u = put(g, p, n); u.atk = u.hp = 60; }
    setShop(p, 'Sunkern', 'Chatot', 'Minior', 'Doduo');
    p.itemShop = [];
    aiTurn(g, p);
    expect(p.log.some(l => l.includes('Used Rocket Rouse'))).toBe(false);
  });
});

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

describe('AI: Canari and Roxie', () => {
  it('Canari values the buy that lands the Present most, and a higher badge more', () => {
    const { g, p } = bugAiGame('Canari', []);
    const base = cardScore(g, p, 'Kricketune');
    p.counters.follower = RULES.followerBadges - 1;
    expect(cardScore(g, p, 'Kricketune')).toBeGreaterThan(base + 4);
    const plain = bugAiGame('Cynthia', []);
    expect(cardScore(plain.g, plain.p, 'Kricketune')).toBeCloseTo(base - 0.4 * card('Kricketune').badge, 5);
  });
  it('Roxie levels up a turn before others on the same ₽', () => {
    const roxie = bugAiGame('Roxie', ['Pinsir', 'Volbeat', 'Heracross'], { gold: 9, badge: 2 });
    const other = bugAiGame('Cynthia', ['Pinsir', 'Volbeat', 'Heracross'], { gold: 9, badge: 2 });
    for (const x of [roxie, other]) x.g.turn = 3;
    aiTurn(roxie.g, roxie.p); aiTurn(other.g, other.p);
    expect(roxie.p.badge).toBeGreaterThanOrEqual(other.p.badge);
  });
});

describe('Geeta: Champion Assessment', () => {
  /** She has chosen `pick` (or the first offer) and has `left` ₽ to spend. */
  const geeta = (left: number, pick?: string, seed = 1) => {
    const { g, p } = newGame(seed, 'Geeta');
    g.choose(0, 0);
    if (pick) p.festival[0].card = pick;
    p.counters.assessed = RULES.assessmentSpend - left;
    p.gold = 50;
    return { g, p, mine: p.festival[0].card };
  };
  const has = (p: Player, name: string) => p.hand.some(h => h.kind === 'unit' && h.unit.card === name);
  const fill = (p: Player, n: number) => { while (p.hand.length < n) p.hand.push({ kind: 'gem', id: 8000 + p.hand.length }); };

  it('Discovers a Badge 7 Pokémon of the lobby\'s types or Normal, and takes no copy from the pool', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const { g, p } = newGame(seed, 'Geeta');
      const pd = p.pending[0] as { kind: string; options: string[] };
      expect(pd.kind).toBe('discover');
      expect(new Set(pd.options).size).toBe(3);
      for (const n of pd.options) { expect(card(n).badge).toBe(7); seen.add(n); }
      const pool = poolTotal(g);
      g.choose(0, 0);
      expect(p.hand).toHaveLength(0);
      expect(p.festival).toEqual([{ badge: 7, card: pd.options[0] }]);
      expect(poolTotal(g)).toBe(pool);
      expect(g.skipping(p)).toBe(false);
    }
    expect([...seen].sort()).toEqual(['Arceus', 'Keldeo', 'Manaphy', 'Meloetta', 'Pecharunt', 'Shaymin', 'Victini']);
  });
  it('counts what buys, items, rerolls and badges cost, and gives it once ₽60 is spent, after the card bought', () => {
    const { g, p, mine } = geeta(60);
    const paid = (run: () => { ok: boolean }) => { const gold = p.gold, left = g.assessmentLeft(p); expect(run().ok).toBe(true); expect(left - g.assessmentLeft(p)).toBe(gold - p.gold); };
    paid(() => g.buy(0, p.shop.findIndex(Boolean)));
    paid(() => g.buyItem(0, p.itemShop.findIndex(Boolean)));
    paid(() => g.reroll(0));
    paid(() => g.buyBadge(0));
    expect(has(p, mine)).toBe(false);
    p.counters.assessed = RULES.assessmentSpend - RULES.buyCost;
    p.hand = [];
    const bought = p.shop.find(Boolean)!.card;
    expect(g.buy(0, p.shop.findIndex(Boolean)).ok).toBe(true);
    expect(g.handUnits(p).map(u => u.card)).toEqual([bought, mine]);
    p.hand = [];
    g.reroll(0);
    expect(has(p, mine)).toBe(false); // Once per game.
  });
  it('doesn\'t count free rerolls', () => {
    const { g, p } = geeta(10);
    p.counters.freeRerolls = 1;
    g.reroll(0);
    expect(g.assessmentLeft(p)).toBe(10);
  });
  it('waits for room on a full bench, and comes when a card is played', () => {
    const { g, p, mine } = geeta(1);
    fill(p, RULES.handSize);
    put(g, p, 'Sunkern');
    g.reroll(0);
    expect([g.assessmentLeft(p), has(p, mine)]).toEqual([0, false]);
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(has(p, mine)).toBe(true);
  });
  it('waits for an open Discover, whose card comes first', () => {
    const { g, p, mine } = geeta(RULES.rerollCost);
    fill(p, RULES.handSize - 1);
    g.pushDiscover(p, ['Sunkern'], 'test');
    g.reroll(0);
    expect(has(p, mine)).toBe(false);
    g.choose(0, 0);
    expect([has(p, 'Sunkern'), has(p, mine)]).toEqual([true, false]);
    p.hand.shift();
    g.reroll(0);
    expect(has(p, mine)).toBe(true);
  });
  it('comes even after Ability Capsule changed her skill, which never offers this one', () => {
    const { g, p, mine } = geeta(1);
    p.skill = 'Cynthia';
    g.reroll(0);
    expect(has(p, mine)).toBe(true);
    for (let i = 0; i < 40; i++) {
      p.hand = []; use(g, p, 'Ability Capsule');
      expect((p.pending[0] as { options: string[] }).options.some(o => o.includes('Geeta'))).toBe(false);
      p.pending.length = 0;
    }
  });
  it('bots pick by how well each does for them, not by size', () => {
    const { g, p } = bugAiGame('Geeta', []);
    (p.pending[0] as { options: string[] }).options.splice(0, 3, 'Keldeo', 'Shaymin', 'Meloetta');
    aiTurn(g, p);
    expect(p.festival[0].card).toBe('Meloetta');
  });
  it('bots copy a Mart Pokémon with Manaphy\'s Heart Swap, not one at random', () => {
    const { g, p } = bugAiGame('Geeta', ['Manaphy']);
    p.pending.length = 0;
    setShop(p, 'Sunkern', 'Slither Wing');
    g.giveMove(p, p.board[0]);
    aiTurn(g, p);
    expect([...p.board, ...g.handUnits(p)].some(u => u.card === 'Slither Wing')).toBe(true);
  });
});
