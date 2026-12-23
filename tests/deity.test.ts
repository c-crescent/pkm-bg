/** The Deity and the discards (Psychic, 0.10), on stand-in cards until the real ones are in. */
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/data/cards.json', async original => (await import('./psychic-stub')).stubJson(await original()));

import { aiPickTrainer, aiTurn } from '../src/core/ai';
import { Combat, simulate, type CombatSide } from '../src/core/combat';
import { DEITY_NAMES, type DeityName } from '../src/core/deity';
import { CARD_FX } from '../src/core/effects';
import { Game } from '../src/core/game';
import { checksum, Journal } from '../src/core/journal';
import { Rng } from '../src/core/rng';
import type { CombatFrame, HandCard, Player, Unit } from '../src/core/types';
import { OLD_FIVE, give, newGame, poolTotal, put, side, stats, unit } from './helpers';
import { PSYCHIC, stubEffects } from './psychic-stub';

beforeAll(() => stubEffects(CARD_FX));

const deity = (name: DeityName, atk = 1, hp = 1) => ({ name, atk, hp });
const psy = (n: number, o: Parameters<typeof unit>[1] = {}) => Array.from({ length: n }, () => unit('Joyous', { atk: 0, hp: 1, ...o }));
const wall = (atk = 1, hp = 500) => unit('Snorlax', { atk, hp });
/** The fight, and the board of side 0 as each Deity awakens. */
function fight(mine: Unit[], d: DeityName | CombatSide['deity'], foes: Unit[] = [wall()], extra: Partial<CombatSide> = {}, seed = 1) {
  const c = new Combat([side(mine, { deity: typeof d === 'string' ? deity(d) : d, ...extra }), side(foes)], new Rng(seed), { record: true });
  const r = c.run();
  const woke = r.frames.map((f, i) => ({ f, i })).filter(({ f }) => f.ev.t === 'summon' && f.ev.awaken);
  return { r, woke, at: (f: CombatFrame) => f.boards[0].map(u => u.card) };
}
const psychicGame = (d: DeityName = "C'Thun", seed = 1) => {
  const g = new Game({ seed, humans: 1, trainers: ['Cynthia'], rotation: PSYCHIC, deity: d });
  for (const p of g.players) if (!p.human) { g.offers[p.id] = [g.freeTrainers()[0]]; g.pickTrainer(p.id, g.offers[p.id][0]); }
  g.pickTrainer(0, 'Cynthia');
  const p = g.players[0];
  p.gold = 10; p.shop = []; p.itemShop = [];
  return { g, p };
};
const names = (p: Player) => p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind === 'item' ? h.item : h.kind));
const item = (p: Player, name = 'Potion') => p.hand.push({ kind: 'item', item: name, id: 8000 + p.hand.length });

describe('the lobby\'s Deity', () => {
  it('is one random kind for everyone, and only with Psychic in the lobby', () => {
    const drawn = new Map<string, number>();
    for (let seed = 1; seed <= 300; seed++) { const d = new Game({ seed, rotation: PSYCHIC }).deity!; drawn.set(d, (drawn.get(d) ?? 0) + 1); }
    expect([...drawn.keys()].sort()).toEqual([...DEITY_NAMES].sort());
    for (const n of drawn.values()) expect(n).toBeGreaterThan(70);
    const { g, p } = newGame(1, 'Cynthia', OLD_FIVE);
    expect(g.deity).toBeNull();
    expect(p.deity).toBeNull();
    g.growDeity(p, 5, 5);
    expect(p.deity).toBeNull();
    expect(g.side(p)).not.toHaveProperty('deity');
  });
  it('grows for each player on their own', () => {
    const { g, p } = psychicGame();
    give(g, p, 'Joyous');
    g.play(0, 0);
    expect(p.deity).toEqual([3, 2]);
    expect(g.players[1].deity).toEqual([1, 1]);
  });
});

describe('awakening', () => {
  it('comes after 4 Psychic Pokémon faint, where the last one stood, and never twice', () => {
    const { woke, at, r } = fight([...psy(4), unit('Snorlax', { atk: 0, hp: 9 })], deity("Y'Shaarj", 3, 7), [wall(1)]);
    expect(woke.length).toBe(1);
    expect(at(woke[0].f)).toContain("Y'Shaarj");
    const u = woke[0].f.boards[0].find(x => x.card === "Y'Shaarj")!;
    expect([u.atk, u.hp]).toEqual([3, 7]);
    expect(r.frames.slice(0, woke[0].i).filter(f => f.ev.t === 'faint').length).toBeGreaterThanOrEqual(4);
  });
  it('doesn\'t count other types, and starts over in the next fight', () => {
    expect(fight([...psy(3), unit('Snorlax', { atk: 0, hp: 1 })], "C'Thun").woke.length).toBe(0);
    const mine = psy(3);
    fight(mine, "C'Thun");
    expect(fight(mine, "C'Thun").woke.length).toBe(0);
  });
  it('joins a fight whose field has just emptied', () => {
    const { r, woke } = fight(psy(4), deity("C'Thun", 50, 50), [wall(1, 20)]);
    expect(woke.length).toBe(1);
    expect(r.winner).toBe(0);
  });
  it('waits while the field is full, for the next empty slot', () => {
    const c = new Combat([side([...psy(1), ...Array.from({ length: 6 }, () => unit('Snorlax', { atk: 0, hp: 5 }))], { deity: deity("Y'Shaarj", 9, 9) }), side([wall()])], new Rng(1), { record: true });
    const d = (c as unknown as { deities: { count: number }[] }).deities[0];
    d.count = 3;
    CARD_FX.Joyous.aftermath = x => { x.summon('Ekans'); };
    try {
      c.boards[0][0].hp = 0;
      c.processDeaths();
      expect(c.boards[0].map(u => u.card)).toEqual(['Ekans', ...Array(6).fill('Snorlax')]);
      expect(c.frames.at(-1)!.deities![0]).toMatchObject({ state: 'waiting', left: 0 });
      c.boards[0][3].hp = 0;
      c.processDeaths();
      expect(c.boards[0].map(u => u.card)).toContain("Y'Shaarj");
      expect(c.boards[0].length).toBe(7);
      expect(c.frames.at(-1)!.deities![0]!.state).toBe('awake');
    } finally { delete CARD_FX.Joyous.aftermath; }
  });
  it('counts a Pokémon that came back with Sturdy each time it faints', () => {
    expect(fight(psy(2, { kw: ['revive'] }), "C'Thun").woke.length).toBe(1);
  });
  it('is a summon of a Psychic Pokémon', () => {
    const { woke, r } = fight([...psy(4), unit('Tainted Tormentor', { atk: 0, hp: 60 })], deity("Y'Shaarj", 1, 40), [wall(1)], { counters: { discards: 2 } });
    const after = r.frames.slice(woke[0].i).flatMap(f => f.boards[0]).filter(u => u.card === "Y'Shaarj");
    expect(Math.max(...after.map(u => u.atk))).toBe(16); // +5, and +5 for each of the 2 discards.
  });
});

describe('what each Deity does', () => {
  it('C\'Thun shares out its stats among the others, the odd points to the left-most', () => {
    const others = [unit('Snorlax', { atk: 0, hp: 300 }), unit('Snorlax', { atk: 0, hp: 300 }), unit('Snorlax', { atk: 0, hp: 300 })];
    const c = new Combat([side([...psy(4), ...others], { deity: deity("C'Thun", 11, 7) }), side([wall()])], new Rng(1));
    for (const u of c.boards[0].slice(0, 4)) u.hp = 0;
    c.processDeaths();
    const rest = c.boards[0].filter(u => u.card === 'Snorlax');
    expect(rest.map(u => u.atk)).toEqual([4, 4, 3]);
    expect(rest.map(u => u.hp)).toEqual([303, 302, 302]);
    expect(c.boards[0].find(u => u.card === "C'Thun")).toMatchObject({ atk: 11, hp: 7 });
  });
  it('Y\'Shaarj brings back the first 2 that fainted, with their full stats, never a Deity', () => {
    const c = new Combat([side([unit('Zoatroid', { atk: 8, hp: 9 }), unit('Erupting Eyestalk', { atk: 7, hp: 6, shiny: true }), ...psy(2)], { deity: deity("Y'Shaarj") }), side([wall()])], new Rng(1));
    for (const u of [...c.boards[0]]) { u.hp = 0; c.processDeaths(); }
    expect(c.boards[0].map(u => u.card)).toEqual(["Y'Shaarj"]);
    c.boards[0][0].hp = 0;
    c.processDeaths();
    expect(c.boards[0].map(u => [u.card, u.atk, u.hp, u.shiny])).toEqual([['Zoatroid', 8, 9, false], ['Erupting Eyestalk', expect.any(Number), expect.any(Number), true]]);
    expect(c.boards[0][1].hp).toBeGreaterThanOrEqual(6);
  });
  it('N\'Zoth goes back to sleep and awakens again after 3 more', () => {
    const c = new Combat([side(psy(7), { deity: deity("N'Zoth", 5, 5) }), side([wall()])], new Rng(1), { record: true });
    const drop = (n: number) => { for (let i = 0; i < n; i++) { c.boards[0].find(u => u.card === 'Joyous')!.hp = 0; c.processDeaths(); } };
    const nzoth = () => c.boards[0].filter(u => u.card === "N'Zoth");
    drop(2); expect(nzoth().length).toBe(0);
    drop(1); expect(nzoth().length).toBe(1);
    expect(nzoth()[0].kw.has('taunt')).toBe(true);
    c.buff(nzoth()[0], 2, 3);
    c.dealDamage(nzoth()[0], 99, null, true);
    c.processDeaths();
    expect(nzoth().length).toBe(0);
    expect(c.frames.at(-1)!.deities![0]).toMatchObject({ state: 'asleep', left: 3 });
    drop(3);
    expect(nzoth().map(u => [u.atk, u.hp])).toEqual([[7, 8]]); // What it gained, and none of the damage.
  });
  it('N\'Zoth asleep can\'t come back with Sturdy or Endure as well', () => {
    const c = new Combat([side(psy(4), { deity: deity("N'Zoth", 5, 5), secrets: ['Endure'] }), side([wall()])], new Rng(1));
    for (let i = 0; i < 3; i++) { c.boards[0].find(u => u.card === 'Joyous')!.hp = 0; (c as unknown as { secrets: string[][] }).secrets[0] = []; c.processDeaths(); }
    (c as unknown as { secrets: string[][] }).secrets[0] = ['Endure'];
    const n = c.boards[0].find(u => u.card === "N'Zoth")!;
    n.kw.add('revive');
    n.hp = 0;
    c.processDeaths();
    expect(c.boards[0].map(u => u.card)).toEqual(['Joyous']);
  });
  it('a copy of a Deity is only a copy: it doesn\'t put yours to sleep, and what it gains isn\'t kept', () => {
    const c = new Combat([side(psy(3), { deity: deity("N'Zoth", 5, 5) }), side([wall()])], new Rng(1), { record: true });
    for (const u of c.boards[0]) u.hp = 0;
    c.processDeaths();
    const n = c.boards[0][0], copy = c.summonCopy(n, n)!;
    c.buff(copy, 10, 10);
    copy.hp = 0;
    c.processDeaths();
    c.frame({ t: 'start' }, '');
    expect(c.frames.at(-1)!.deities![0]).toMatchObject({ state: 'awake', atk: 5, hp: 5 });
  });
});

describe('what a Deity gains in a fight', () => {
  it('stays with its player, asleep or awake, and damage doesn\'t', () => {
    const { g, p } = psychicGame("Y'Shaarj");
    const sac = put(g, p, 'Drifting Sacrifice');
    put(g, p, 'Joyous'); put(g, p, 'Joyous'); put(g, p, 'Joyous');
    const live = new Combat([g.side(p), side([wall()])], new Rng(1));
    live.boards[0].find(u => u.uid === sac.uid)!.hp = 0; // Its Aftermath: the Deity +2/+1, twice with Sturdy.
    live.processDeaths();
    expect(p.deity).toEqual([3, 2]);
    for (let i = 0; i < 3; i++) { live.boards[0].find(u => u.card === 'Joyous')!.hp = 0; live.processDeaths(); }
    const d = live.boards[0].find(u => u.card === "Y'Shaarj")!;
    live.buff(d, 10, 20);
    live.dealDamage(d, 5, null, true);
    expect(p.deity).toEqual([13, 22]);
    live.buff(d, -4, 0);
    expect(p.deity).toEqual([13, 22]);
  });
  it('is only for that fight without a player: trials and ghosts keep nothing', () => {
    const { g, p } = psychicGame();
    put(g, p, 'Drifting Sacrifice');
    simulate(g.trialSide(p), side([wall(9)]), 1);
    expect(p.deity).toEqual([1, 1]);
  });
  it('comes from every card that reaches the bench in a fight, while the Pokémon that counts them stands', () => {
    const { g, p } = psychicGame();
    const shadow = put(g, p, 'The Shadow of Doubt'), ooze = put(g, p, 'Sickly Ooze');
    const c = new Combat([g.side(p), side([wall(0)])], new Rng(1));
    (g as unknown as { fighting: boolean }).fighting = true;
    c.hit(c.boards[0].find(u => u.uid === ooze.uid)!);
    expect(names(p)).toEqual(['Growing Ooze']);
    expect(p.deity).toEqual([6, 6]); // Once: not again for the Pokémon on the field between fights.
    c.boards[0].find(u => u.uid === shadow.uid)!.hp = 0;
    c.processDeaths();
    c.hit(c.boards[0].find(u => u.uid === ooze.uid)!);
    expect(p.deity).toEqual([6, 6]);
  });
  it('and in the Mart phase: bought Pokémon and items, and whatever an effect gives', () => {
    const { g, p } = psychicGame();
    put(g, p, 'The Shadow of Doubt');
    p.shop = [{ card: 'Joyous', atk: 0, hp: 0, frozen: false, id: 1 }];
    p.itemShop = [{ item: 'Potion', frozen: false, id: 2 }];
    g.buy(0, 0);
    expect(p.deity).toEqual([6, 6]);
    g.buyItem(0, 0);
    expect(p.deity).toEqual([11, 11]);
  });
});

describe('discarding', () => {
  it('pays for an Activate with the card the player picks', () => {
    const { g, p } = psychicGame();
    const r = put(g, p, 'Brain Rotter');
    expect(g.activateInfo(p, r)).toMatchObject({ usable: false, reason: 'No card to discard' });
    item(p); give(g, p, 'Growing Ooze'); item(p, 'X Attack');
    expect(g.activate(0, r.uid).ok).toBe(false);
    expect(g.activateInfo(p, r)!.usable).toBe(true); // Not asking for a card costs nothing.
    expect(g.activate(0, r.uid, undefined, 1).ok).toBe(true);
    expect(names(p)).toEqual(['Potion', 'X Attack']);
    expect(p.counters.discards).toBe(1);
    expect(p.deity).toEqual([1 + 2 + 2, 1 + 1 + 2]); // The Ooze's own +2/+1, and the Activate's +2/+2.
    expect(g.activate(0, r.uid, undefined, 0).ok).toBe(false);
  });
  it('can take the cards on both sides, but not a Boxed one', () => {
    const { g, p } = psychicGame();
    const s = put(g, p, 'Shambling Shadowfiend');
    item(p); item(p, 'X Attack'); give(g, p, 'Joyous'); item(p, 'Poké Doll'); item(p, 'Honey');
    g.activate(0, s.uid, undefined, 2);
    expect(names(p)).toEqual(['Potion', 'Honey']);
    expect([p.gold, p.counters.discards]).toEqual([13, 3]);

    p.turn = {}; p.hand = [];
    give(g, p, 'Joyous', { boxed: 9 }); item(p); item(p, 'Honey');
    expect(g.activate(0, s.uid, undefined, 0).ok).toBe(false);
    g.activate(0, s.uid, undefined, 1);
    expect(names(p)).toEqual(['Joyous']);
    expect([p.gold, p.counters.discards]).toEqual([15, 5]);
  });
  it('sets off every "whenever you discard", and "add the same bonus again" grows with each', () => {
    const { g, p } = psychicGame();
    const s = put(g, p, 'Shambling Shadowfiend'), k = put(g, p, "Cutthroat K'Thir"), h = put(g, p, "Harbinger Aph'lass");
    item(p); item(p); item(p);
    g.activate(0, s.uid, undefined, 1);
    expect(stats(k)).toEqual([4 + 12, 4 + 12]);
    expect(p.deity).toEqual([1 + 12 + 1 + 2 + 3, 1 + 12 + 1 + 2 + 3]);
    expect(stats(h)).toEqual([3, 6]);
    expect(p.pending).toEqual([]);
  });
  it('conserves the pool', () => {
    const { g, p } = psychicGame();
    const before = poolTotal(g), r = put(g, p, 'Brain Rotter');
    give(g, p, 'Joyous');
    g.activate(0, r.uid, undefined, 0);
    expect(poolTotal(g)).toBe(before);
  });
  it('discards the other of two linked cards when one is played', () => {
    const { g, p } = psychicGame();
    const w = put(g, p, 'Faceless Operative'), k = put(g, p, "Cutthroat K'Thir");
    item(p);
    g.sell(0, w.uid);
    expect(p.hand.length).toBe(3);
    const [, a, b] = p.hand;
    expect(g.linkedTo(p, a)).toBe(b);
    expect(g.linkedTo(p, p.hand[0])).toBeUndefined();
    g.play(0, 0, { target: k.uid });
    expect(p.hand).toEqual([a, b]); // Another card leaves them be.
    g.play(0, 0);
    expect(p.hand).not.toContain(b);
    expect(p.counters.discards).toBe(1);
  });
  it('leaves a linked card alone once its partner is gone, and links nothing without room for both', () => {
    const { g, p } = psychicGame();
    const r = put(g, p, 'Brain Rotter');
    g.getPair(p, 'item');
    g.activate(0, r.uid, undefined, 0);
    expect(p.hand.length).toBe(1);
    expect(g.linkedTo(p, p.hand[0])).toBeUndefined();
    p.hand = [];
    for (let i = 0; i < 9; i++) item(p);
    g.getPair(p, 'item');
    expect(p.hand.length).toBe(10);
    expect(p.hand.some((h: HandCard) => 'pair' in h && h.pair !== undefined)).toBe(false);
  });
});

describe('the bots', () => {
  it.each(['Brain Rotter', 'Abyssal Envoy', 'Mindbending Recruiter', 'Faceless Necromancer', 'Shambling Shadowfiend', 'Wandering Willbreaker', 'Faceless Operative'])('finish a turn with %s, with and without a card to spare', name => {
    for (const spare of [0, 1, 3]) {
      const { g } = psychicGame("N'Zoth", 5);
      const p = g.players[1];
      p.badge = 4; p.gold = 7;
      put(g, p, name); put(g, p, name); put(g, p, "Cutthroat K'Thir");
      for (let i = 0; i < spare; i++) give(g, p, 'Growing Ooze');
      aiTurn(g, p);
      expect(p.pending).toEqual([]);
    }
  });
  it('discard a card made for it', () => {
    const { g } = psychicGame();
    const p = g.players[1];
    p.gold = 0; p.shop = []; p.itemShop = [];
    for (let i = 0; i < 7; i++) put(g, p, 'The Shadow of Doubt', { shiny: true });
    p.board[6] = g.newUnit('Brain Rotter', { shiny: true });
    give(g, p, 'Growing Ooze');
    aiTurn(g, p);
    expect(p.counters.discards).toBe(1);
  });
});

describe('a lobby with Psychic', () => {
  it.each(DEITY_NAMES)('plays on with bots and %s, conserving pool copies', d => {
    const g = new Game({ seed: 11, humans: 0, rotation: PSYCHIC, deity: d, record: true });
    for (const p of g.players) aiPickTrainer(g, p.id);
    const total = poolTotal(g);
    let woke = 0;
    for (let i = 0; i < 9 && g.phase === 'recruit'; i++) for (const r of g.endTurn(aiTurn)) woke += r.result.frames.filter(f => f.ev.t === 'summon' && f.ev.awaken).length;
    expect(poolTotal(g)).toBe(total);
    expect(woke).toBeGreaterThan(0);
    expect(g.players.some(p => p.deity![0] > 1)).toBe(true);
    expect(g.players.some(p => (p.counters.discards ?? 0) > 0)).toBe(true);
  }, 20_000);
});

describe('a saved game', () => {
  it('replays a discard and the Deity', () => {
    const j = Journal.start(4, 'You');
    // The browser draws its own lobby, so this only checks that the step carries the card.
    j.act(['trainer', j.game.offers[0][0]]);
    j.act(['activate', 1, null, 0]);
    expect(checksum(Journal.replay(4, 'You', j.steps).game)).toBe(checksum(j.game));
    expect(j.steps[1]).toEqual(['activate', 1, null, 0]);
  });
});
