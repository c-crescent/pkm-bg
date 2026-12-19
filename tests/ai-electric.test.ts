/** How the AI plays Electric (docs/ai-plan.md, Electric): its three builds, the hand, the field order, and its trainers. */
import { describe, expect, it } from 'vitest';
import { BUILDS, buildStates } from '../src/core/ai-builds';
import { aiTurn, cardScore, planOf, unitScore } from '../src/core/ai';
import { Game } from '../src/core/game';
import { checksum } from '../src/core/journal';
import { RULES, card } from '../src/core/data';
import { isType } from '../src/core/units';
import type { Player, PType } from '../src/core/types';
import { newGame, put } from './helpers';

const ELEC: PType[] = ['Fire', 'Water', 'Grass', 'Fighting', 'Electric'];
/** The AI player with this field and hand (taken from the pool), at Badge 4 with no ₽ and an empty Mart. */
function setup(field: string[], hand: string[] = [], o: { trainer?: string; gold?: number; badge?: number } = {}) {
  const { g, p } = newGame(1, o.trainer ?? 'Cynthia', ELEC);
  p.human = false;
  p.badge = o.badge ?? 4;
  p.gold = o.gold ?? 0;
  p.shop = []; p.itemShop = [];
  for (const n of field) put(g, p, n);
  for (const n of hand) { g.pool[n]--; p.hand.push({ kind: 'unit', unit: g.newUnit(n, { copies: { [n]: 1 } }) }); }
  return { g, p };
}
const names = (p: Player) => p.board.map(u => u.card);
const inHand = (g: Game, p: Player) => g.handUnits(p).map(u => u.card);
const SIX = ['Regigigas', 'Kyogre', 'Suicune', 'Pecharunt', 'Yveltal', 'Ho-Oh'];

describe('Electric builds', () => {
  it('has the three builds, with real core cards', () => {
    expect(BUILDS.filter(b => b.type === 'Electric').map(b => b.id)).toEqual(['handbuff', 'debuts', 'apm']);
  });
  it('commits to hand buffing with a summoner and a reader, and still wants the buff', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree']);
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['handbuff', true]); // Commits at 2 slots.
    const ref = setup([]);
    expect(cardScore(g, p, 'Raikou')).toBeGreaterThan(cardScore(ref.g, ref.p, 'Raikou') + 5);
    put(g, p, 'Flaaffy');
    expect(cardScore(g, p, 'Raikou')).toBeLessThan(cardScore(setup(['Luxio', 'Xurkitree']).g, p, 'Raikou') + 1);
  });
  it('commits to end-of-turn Debuts with Electivire and Raichu', () => {
    const { g, p } = setup(['Electivire', 'Raichu']);
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['debuts', true]);
  });
  it('commits to cycling with Bellibolt and Ampharos, and counts the earlier stages', () => {
    const { g, p } = setup(['Flaaffy', 'Tadbulb']);
    const part = buildStates(p.board).find(s => s.build.id === 'apm')!;
    expect([part.done, part.progress > 0]).toEqual([false, true]);
    put(g, p, 'Ampharos'); put(g, p, 'Bellibolt');
    expect([planOf(g, p)?.build.id, planOf(g, p)?.done]).toEqual(['apm', true]);
  });
});

describe('Electric hand build', () => {
  it('keeps Shinx and Zeraora in the hand, plays the rest, and leaves the slot for the Shinx copy', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree', 'Machop', 'Gastly'], ['Shinx', 'Zeraora', 'Pichu', 'Elekid']);
    aiTurn(g, p);
    expect(inHand(g, p).sort()).toEqual(['Shinx', 'Zeraora']);
    expect(names(p)).toContain('Pichu');
    expect(names(p)).toContain('Elekid');
    expect(p.board.length).toBe(6); // Slot 7 is free for the summon.
    const z = g.handUnits(p).find(u => u.card === 'Zeraora')!;
    expect(z.atk).toBe(card('Zeraora').atk + 12); // It saw both Electric Pokémon played.
  });
  it("keeps big Pokémon for the readers: they aren't put into the slot or cycled", () => {
    const { g, p } = setup(['Xurkitree', 'Luxray', 'Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh'], ['Bulbasaur']);
    const u = p.hand[0] as { unit: { atk: number; hp: number } };
    u.unit.atk = 8; u.unit.hp = 7; // Big enough to keep, too weak to replace anyone.
    aiTurn(g, p);
    expect(p.board.length).toBe(6);
    expect(inHand(g, p)).toEqual(['Bulbasaur']);
  });
  it('fills the slot with a spare worth more than the summon, and keeps Shinx in the hand', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree', 'Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh'], ['Shinx', 'Bulbasaur']);
    const d = p.hand[1] as { unit: { atk: number; hp: number } };
    d.unit.atk = 7; d.unit.hp = 6; // 13 against Shinx's 6: the Pokémon is the better body.
    aiTurn(g, p);
    expect(inHand(g, p)).toEqual(['Shinx']);
    expect(p.board.length).toBe(7);
  });
  it("doesn't hold Zeraora in a hand nothing reads, even leaning toward the build", () => {
    const { g, p } = setup(['Kyogre', 'Suicune', 'Yveltal', 'Ho-Oh', 'Pecharunt'], ['Zeraora']);
    aiTurn(g, p);
    expect(names(p)).toContain('Zeraora');
    const lean = setup(['Flaaffy', 'Pincurchin', 'Kyogre', 'Suicune', 'Yveltal'], ['Zeraora']); // Pincurchin summons from the hand: a reader.
    aiTurn(lean.g, lean.p);
    expect(inHand(lean.g, lean.p)).toEqual(['Zeraora']);
  });
  it('plays a kept Pokémon when the field is thin', () => {
    const { g, p } = setup(['Xurkitree'], ['Shinx', 'Zeraora']);
    aiTurn(g, p);
    expect(names(p).sort()).toEqual(['Shinx', 'Xurkitree', 'Zeraora']);
  });
  it('never fills the hand: with it nearly full, nothing is kept, and the ₽ still buys', () => {
    const { g, p } = setup(['Luxio', 'Xurkitree'], ['Shinx', 'Zeraora', 'Regigigas', 'Kyogre', 'Suicune', 'Pecharunt', 'Yveltal', 'Ho-Oh', 'Machop']);
    p.gold = 3;
    g.pool.Sunkern--;
    p.shop = [{ card: 'Sunkern', atk: 1, hp: 1, frozen: false, id: 7001 }];
    expect(p.hand.length).toBe(9);
    aiTurn(g, p);
    expect(p.board.length).toBeGreaterThan(5);
    expect(p.hand.length).toBeLessThan(RULES.handSize);
    expect(p.gold).toBeLessThan(3); // The Mart was open to it.
  });
  it('plays Mart items before a Raikou, which then gives the hand +4/+4 more for each', () => {
    const run = (items: number) => {
      const { g, p } = setup(['Luxio', 'Machop', 'Gastly', 'Sunkern'], ['Raikou', 'Shinx']);
      for (let i = 0; i < items; i++) p.hand.push({ kind: 'item', item: 'Potion', id: 9000 + i });
      aiTurn(g, p);
      expect(names(p)).toContain('Raikou');
      return g.handUnits(p).find(u => u.card === 'Shinx')!.atk - card('Shinx').atk;
    };
    expect(run(0)).toBe(6);
    expect(run(2)).toBe(14);
  });
  it('uses an item on Flaaffy, so the hand gets +9/+9', () => {
    const { g, p } = setup(['Flaaffy', 'Luxio', 'Regigigas', 'Kyogre', 'Suicune'], ['Shinx']);
    p.hand.push({ kind: 'item', item: 'Potion', id: 9000 });
    aiTurn(g, p);
    expect(g.handUnits(p).find(u => u.card === 'Shinx')!.atk).toBe(card('Shinx').atk + 9);
  });
});

describe('Electric timing', () => {
  it('plays its Electric Pokémon before Zeraora, which grows in the hand', () => {
    const { g, p } = setup(['Machop', 'Gastly', 'Sunkern'], ['Zeraora', 'Pichu', 'Elekid']);
    aiTurn(g, p);
    const z = p.board.find(u => u.card === 'Zeraora')!;
    expect(z.atk).toBe(card('Zeraora').atk + 12);
  });
  it('cycles cheap cards with Ampharos on the field, so every Electric Pokémon grows', () => {
    const play = (first: string) => {
      const { g, p } = setup([first, 'Pikachu', 'Electabuzz', 'Flaaffy', 'Luxio', 'Mareep'], ['Machop', 'Sunkern']);
      aiTurn(g, p);
      return p.board.find(u => u.card === 'Pikachu')!.atk;
    };
    expect(play('Ampharos')).toBe(card('Pikachu').atk + 8); // Two cheap cards played, +4 each.
    expect(play('Regigigas')).toBe(card('Pikachu').atk);
  });
  it('cycles Pichu and Tadbulb: sells one for the next, and the Runaway fires', () => {
    const { g, p } = setup(SIX, ['Pichu', 'Tadbulb']);
    const before = new Set([...p.board, ...g.handUnits(p)].map(u => u.uid));
    aiTurn(g, p);
    expect(p.log.some(l => l.includes('Sold Pichu'))).toBe(true);
    expect([...p.board, ...g.handUnits(p)].some(u => !before.has(u.uid) && isType(u.card, 'Electric'))).toBe(true); // Pichu's gift.
  });
  it('sells a Pichu for the cheap card that follows it and counts the sale for Elesa when it completes her counter', () => {
    const run = (sales: number) => {
      const { g, p } = setup(SIX, ['Machop', 'Sunkern'], { trainer: 'Elesa' });
      p.counters.highway = sales;
      aiTurn(g, p);
      return p;
    };
    const due = run(RULES.highwaySells - 1), idle = run(0);
    expect(due.log.some(l => l.includes('Sold '))).toBe(true);
    expect(due.log.some(l => l.includes('Highway Star: got'))).toBe(true);
    expect(idle.log.some(l => l.includes('Sold '))).toBe(false); // Nothing to gain: a plain card isn't cycled.
  });
});

describe('Electric field order', () => {
  it("puts the two best Debuts beside Electivire, and Taunt still last", () => {
    const { g, p } = setup(['Machop', 'Electivire', 'Gastly', 'Raichu', 'Boltund', 'Elekid']);
    aiTurn(g, p);
    const order = names(p), at = order.indexOf('Electivire');
    expect(new Set([order[at - 1], order[at + 1]])).toEqual(new Set(['Raichu', 'Boltund']));
    expect(order.at(-1)).toBe('Gastly');
    expect(order[0]).toBe('Machop'); // Charge first.
  });
  it('puts a single Debut beside it, and leaves the field alone with none', () => {
    const one = setup(['Electivire', 'Machop', 'Sunkern', 'Raichu']);
    aiTurn(one.g, one.p);
    const o = names(one.p), at = o.indexOf('Electivire');
    expect([o[at - 1], o[at + 1]]).toContain('Raichu');
    const none = setup(['Machop', 'Electivire', 'Sunkern']);
    aiTurn(none.g, none.p);
    expect(names(none.p).sort()).toEqual(['Electivire', 'Machop', 'Sunkern']);
  });
});

describe('Audino', () => {
  it("activates for the Debut worth most to repeat, and uses what it gives", () => {
    const { g, p } = setup(['Audino', 'Machop', 'Mareep', 'Raichu']);
    aiTurn(g, p);
    const a = p.board.find(u => u.card === 'Audino')!;
    expect(p.turn[`activated${a.uid}`]).toBe(1);
    expect(p.board.find(u => u.card === 'Machop')!.atk).toBe(card('Machop').atk + 3); // Raichu's +3/+2, not Mareep's HP.
    expect(p.pending).toHaveLength(0);
  });
  it("answers the Discover of a Boltund it triggers, and plays the Pokémon it finds", () => {
    const { g, p } = setup(['Audino', 'Boltund', 'Pichu']);
    aiTurn(g, p);
    expect(p.pending).toHaveLength(0);
    expect(p.board.length + g.handUnits(p).length).toBe(4);
    expect(p.board.filter(u => !['Audino', 'Boltund', 'Pichu'].includes(u.card)).every(u => isType(u.card, 'Electric'))).toBe(true);
  });
  it("answers Raikou's question with a Pokémon in the hand it keeps", () => {
    const { g, p } = setup(['Audino', 'Raikou', 'Luxio', 'Kyogre', 'Suicune'], ['Shinx']);
    aiTurn(g, p);
    expect(p.pending).toHaveLength(0);
    expect(g.handUnits(p).find(u => u.card === 'Shinx')!.atk).toBeGreaterThanOrEqual(card('Shinx').atk + 6);
  });
});

describe('Iono', () => {
  const mart = (g: Game, p: Player, ...cards: string[]) => {
    p.shop = cards.map((n, i) => { g.pool[n]--; return { card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i }; });
  };
  it('turns the worst Pokémon in the Mart into an Electric one on turn 4', () => {
    const { g, p } = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    g.turn = 4;
    mart(g, p, 'Sunkern', 'Regigigas', 'Kyogre');
    aiTurn(g, p);
    expect(p.skillUses).toBe(1);
    expect(p.shop.map(s => s?.card).slice(1)).toEqual(['Regigigas', 'Kyogre']); // The two it wanted stay.
    expect(isType(p.shop[0]!.card, 'Electric')).toBe(true);
  });
  it("leaves a Mart that is already good, and waits for turn 4", () => {
    const good = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    good.g.turn = 4;
    mart(good.g, good.p, 'Regigigas', 'Kyogre', 'Suicune');
    aiTurn(good.g, good.p);
    expect(good.p.skillUses).toBe(0);
    const early = setup(['Machop'], [], { trainer: 'Iono', badge: 3 });
    mart(early.g, early.p, 'Sunkern');
    aiTurn(early.g, early.p);
    expect(early.p.skillUses).toBe(0);
  });
});

describe('Electric AI is deterministic', () => {
  it('plays the same turns from the same seed, with Electric in the lobby', () => {
    const run = () => {
      const g = new Game({ seed: 11, humans: 0, rotation: ELEC });
      for (const p of g.players) if (!p.trainer) g.pickTrainer(p.id, g.offers[p.id][0] ?? g.freeTrainers()[0]);
      for (let i = 0; i < 8 && g.phase === 'recruit'; i++) g.endTurn(aiTurn);
      return g;
    };
    const a = run(), b = run();
    expect(checksum(a)).toBe(checksum(b));
    expect(a.players.every(p => p.pending.length === 0)).toBe(true);
    expect(unitScore(a.players[0], a.players[0].board[0] ?? a.newUnit('Machop'), a)).toBe(unitScore(b.players[0], b.players[0].board[0] ?? b.newUnit('Machop'), b));
  });
});
