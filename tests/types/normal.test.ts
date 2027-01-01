/** Normal (docs/types-bg.md, Normal): its cards, Komala's sale and Chatot's Training. */
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../../src/core/ai';
import { Combat } from '../../src/core/combat';
import { CARDS, ITEMS, RULES, SHOP_CARDS } from '../../src/core/data';
import { CARD_FX, FEATHERS, eachTypePicks, extraTimes, type ExtraKind } from '../../src/core/effects';
import { Game } from '../../src/core/game';
import type { Player } from '../../src/core/types';
import { give, newGame, playNamed, put, setShop, settle, stats, use } from '../helpers';

describe('Normal', () => {
  it('Nature Power also buffs Mart Pokémon that share a type', () => {
    const { g, p } = newGame();
    const w = put(g, p, 'Totodile');
    setShop(p, 'Froakie', 'Charmander');
    use(g, p, 'Nature Power', w);
    expect(stats(w)).toEqual([1 + 2, 4 + 2]);
    expect([p.shop[0]!.atk, p.shop[0]!.hp]).toEqual([2, 2]);
    expect([p.shop[1]!.atk, p.shop[1]!.hp]).toEqual([0, 0]);
  });
  it('Light Clay covers the most types: a dual type gives way to a single type', () => {
    // Greedy would give Fire to the Fire/Water Pokémon and leave Water uncovered.
    expect(eachTypePicks([['Fire', 'Water'], ['Fire']]).sort()).toEqual([0, 1]);
    expect(eachTypePicks([['Fire'], ['Fire'], ['Grass', 'Normal']])).toHaveLength(2);
    expect(eachTypePicks([])).toEqual([]);
  });
  it('Pearl and Gem Day count as Mart items', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charizard');
    use(g, p, 'Pearl');
    expect(stats(c)).toEqual([5 + 1, 5 + 1]);
    use(g, p, 'Gem Day');
    settle(g);
    expect(stats(c)).toEqual([5 + 2, 5 + 2]);
    expect(p.gemBonus).toEqual([1, 0]); // Arm Day
  });
  it('type-support cards only appear when their type is in the lobby', () => {
    const g = new Game({ seed: 1, humans: 1 });
    g.rotation = ['Fire', 'Water', 'Grass', 'Dark'] as never;
    expect(g.inRotation('Miltank')).toBe(false);
    expect(g.inRotation('Cyclizar')).toBe(true);
  });
  it('Terapagos repeats Debut', () => {
    const { g, p } = newGame();
    put(g, p, 'Terapagos');
    give(g, p, 'Snorlax'); playNamed(g, p, 'Snorlax');
    expect(p.hand.filter(h => h.kind === 'item').length).toBe(4);
  });
  it('twice stays twice: of the cards that say so only the highest counts, and "an extra time" adds to it', () => {
    const times = (kind: ExtraKind, ...names: string[]) => 1 + extraTimes(names.map(n => ({ card: n.replace('*', ''), shiny: n.startsWith('*') })), kind);
    for (const [n, kind] of [['Terapagos', 'debut'], ['Castform', 'rest'], ['Oranguru', 'use'], ['Corviknight', 'feather'], ['Arceus', 'aftermath'], ['Maushold', 'summon']] as const) {
      expect([times(kind, n), times(kind, n, n), times(kind, n, `*${n}`), times(kind, `*${n}`, `*${n}`)], n).toEqual([2, 2, 3, 3]);
    }
    expect([times('aftermath', 'Ditto', 'Ditto'), times('aftermath', 'Ditto', 'Arceus'), times('combatUse', 'Kyogre', 'Kyogre')]).toEqual([3, 3, 3]);
    // The text decides which way a card goes.
    for (const c of CARDS) if (CARD_FX[c.name].extra) expect(!!CARD_FX[c.name].adds, c.name).toBe(/an extra time/.test(c.text));
    // In a game: two Terapagos, and a Feather with both Oranguru and Corviknight.
    const { g, p } = newGame();
    put(g, p, 'Terapagos'); put(g, p, 'Terapagos');
    give(g, p, 'Snorlax'); playNamed(g, p, 'Snorlax');
    expect(p.hand.filter(h => h.kind === 'item').length).toBe(4);
    const f = newGame();
    const t = put(f.g, f.p, 'Oranguru'); put(f.g, f.p, 'Corviknight');
    use(f.g, f.p, FEATHERS[0], t);
    expect(f.p.turn.martUsed).toBe(2);
  });
  it('Munchlax finishes Training after 4 buys', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Munchlax');
    p.gold = 20;
    for (let i = 0; i < 4; i++) { setShop(p, 'Sunkern'); g.buy(0, 0); }
    expect(stats(m)).toEqual([SHOP_CARDS.find(c => c.name === 'Munchlax')!.atk + 4, SHOP_CARDS.find(c => c.name === 'Munchlax')!.hp + 4]);
  });
  it('Honey gives every Mart Pokémon +2/+2 for the rest of the game', () => {
    const { g, p } = newGame();
    use(g, p, 'Honey');
    expect(p.martBuff).toEqual([2, 2]);
    g.reroll(0);
    expect(p.shop.every(s => !s || s.atk === 2)).toBe(true);
  });
  it('Nature Power buffs every Pokémon sharing a type with the target', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Charmander'), b = put(g, p, 'Scovillain'), c = put(g, p, 'Sunkern');
    use(g, p, 'Nature Power', a);
    expect([a.atk, b.atk, c.atk]).toEqual([1 + 2, 4 + 2, 3]); // Scovillain is Grass/Fire
  });
  it('random and discovered items are Mart items the player can use', () => {
    const { g, p } = newGame();
    p.badge = 6;
    put(g, p, 'Charmander');
    g.randomItem(p, 30);
    for (const h of p.hand) {
      if (h.kind !== 'item') continue;
      const d = ITEMS.find(i => i.name === h.item)!;
      // Type items are gated by the lobby's types, not by the field (0.3).
      expect(d.kind === 'Neutral' || (d.kind === 'Type' && g.rotation.includes(d.type!)), h.item).toBe(true);
    }
  });

  it('trainer skills cost money and have a per-turn limit', () => {
    const { g, p } = newGame(1, 'Cynthia');
    p.gold = 10;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(7);
    expect(g.useSkill(0).ok).toBe(false);
  });
});

describe('Komala', () => {
  it('sells for ₽5 only after a lost combat', () => {
    const { g, p } = newGame(1);
    const k = put(g, p, 'Komala');
    expect(g.sellGold(p, k)).toBe(1);
    p.fights.push({ turn: 1, opponent: 'X', result: 'won', damage: 0 });
    expect(g.sellGold(p, k)).toBe(1);
    p.fights.push({ turn: 2, opponent: 'X', result: 'lost', damage: 3 });
    const gold = p.gold;
    g.sell(0, k.uid);
    expect(p.gold - gold).toBe(5);
  });
  describe('the AI recycles it for ₽ after a lost combat', () => {
    const FIELD = ['Charmander', 'Froakie', 'Bulbasaur', 'Machop', 'Houndour', 'Totodile', 'Litleo'];
    const bot = (field: number, result: 'won' | 'lost') => {
      const { g, p } = newGame(1);
      p.human = false;
      g.turn = 6;
      for (const c of FIELD.slice(0, field)) put(g, p, c);
      p.fights.push({ turn: 5, opponent: 'X', result, damage: 3 });
      p.gold = 0;
      p.shop = [];
      p.itemShop = [];
      return { g, p };
    };
    const held = (p: Player) => [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))].filter(u => u.card === 'Komala').length;

    it('sells every Komala on the field, Shiny included', () => {
      const { g, p } = bot(3, 'lost');
      put(g, p, 'Komala'); put(g, p, 'Komala', { shiny: true });
      aiTurn(g, p);
      expect(held(p)).toBe(0);
    });
    it('keeps it after a win', () => {
      const { g, p } = bot(3, 'won');
      put(g, p, 'Komala');
      aiTurn(g, p);
      expect(held(p)).toBe(1);
    });
    it('plays one from the hand and sells it, through the cycle slot on a full field', () => {
      const { g, p } = bot(7, 'lost');
      give(g, p, 'Komala');
      aiTurn(g, p);
      expect(held(p)).toBe(0);
    });
    it('buys one from the Mart for ₽3 and sells it for ₽5', () => {
      const { g, p } = bot(3, 'lost');
      setShop(p, 'Komala');
      p.gold = 3;
      const pool = g.pool.Komala;
      aiTurn(g, p);
      expect(p.shop[0]?.card).not.toBe('Komala');
      expect(held(p)).toBe(0);
      expect(g.pool.Komala).toBe(pool + 1); // The Mart's copy was bought, and the sale put it back in the pool.
    });
  });
  it('a Shiny one sells for ₽10', () => {
    const { g, p } = newGame(1);
    const k = put(g, p, 'Komala', { shiny: true });
    p.fights.push({ turn: 1, opponent: 'X', result: 'lost', damage: 3 });
    expect(g.sellGold(p, k)).toBe(10);
  });
});

describe("Chatot's Training", () => {
  const six = (g: Game, p: Player, ...first: string[]) => first.concat(['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Snorlax', 'Machop']).slice(0, 5).map(n => put(g, p, n));
  it('completes when a summon fills the field in the Mart phase', () => {
    const { g, p } = newGame(), seen: number[][] = [];
    const chatot = put(g, p, 'Chatot'), [houndour] = six(g, p, 'Houndour');
    g.onTrained = (_p, u, was, goal) => { seen.push([u.uid, was, goal]); };
    const before = stats(chatot);
    g.knockOut(p, houndour); // 5 left, and two Zubat.
    expect(p.board.length).toBe(RULES.boardSize);
    expect(stats(chatot)).toEqual([before[0] + 2, before[1] + 1]);
    expect(seen).toEqual([[chatot.uid, 0, 1]]);
  });
  it('completes when a Pokémon back through Sturdy fills the field', () => {
    const { g, p } = newGame();
    const chatot = put(g, p, 'Chatot'), [hoopa] = six(g, p, 'Hoopa');
    g.knockOut(p, hoopa); // 5 left, a Rattata, then Hoopa.
    expect(p.board.length).toBe(RULES.boardSize);
    expect(chatot.done.chatot).toBe(true);
  });
  it('completes when a summon fills the field in a fight, once', () => {
    const { g, p } = newGame();
    const chatot = put(g, p, 'Chatot'), [houndour] = six(g, p, 'Houndour');
    for (const u of p.board) u.hp = 60;
    houndour.hp = 1; houndour.kw.push('taunt');
    const kept = stats(chatot), riolu = p.board.find(u => u.card === 'Riolu')!, other = stats(riolu);
    const foe = g.newUnit('Machop'); foe.hp = 40;
    const r = new Combat([g.side(p), { units: [foe], badge: 1, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
    const i = r.frames.findIndex(f => f.ev.t === 'trigger' && f.ev.what === 'training');
    expect(i).toBeGreaterThan(0);
    expect(r.frames.filter(f => f.ev.t === 'trigger' && f.ev.what === 'training')).toHaveLength(1);
    const atk = (k: number) => r.frames[k].boards[0].find(u => u.uid === chatot.uid)!.atk;
    expect(atk(r.frames.length - 1)).toBe(atk(i) + 2);
    expect(chatot.done.chatot).toBe(true);
    // "Permanently": the Pokémon on the field keep it after the fight.
    expect(stats(chatot)).toEqual([kept[0] + 2, kept[1] + 1]);
    expect(stats(riolu)).toEqual([other[0] + 2, other[1] + 1]);
  });
});
