/** The five trainers of the Steel release (docs/GDD.md §4.1): Poppy, Jasmine and her Secrets, Penny, Perrin and Mallow. */
import { describe, expect, it } from 'vitest';
import { aiTurn } from '../src/core/ai';
import { Combat, type CombatSide } from '../src/core/combat';
import { RULES, SHOP_CARDS, card } from '../src/core/data';
import { CARD_FX, RANDOM_KEYWORDS } from '../src/core/effects';
import { lastingEffects } from '../src/core/lasting';
import { Rng } from '../src/core/rng';
import { SECRET_NAMES, type Secret } from '../src/core/secrets';
import type { CombatEvent, Unit } from '../src/core/types';
import { hasTrigger, unitKeywords } from '../src/core/units';
import { STEEL, newGame, poolTotal, put, setShop, settle, side, stats, unit } from './helpers';

const at = (trainer: string, badge = 4) => { const x = newGame(1, trainer, STEEL); x.p.badge = badge; x.p.gold = 30; return x; };
/** A body with no text. */
const body = (atk: number, hp: number, o: Parameters<typeof unit>[1] = {}) => unit('Sunkern', { atk, hp, ...o });

describe('Poppy: Tinker Time', () => {
  it('Discovers a Pokémon with Magnet Pull from Badge 4, at her badge or lower', () => {
    const { g, p } = at('Poppy', 3);
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Opens at Badge 4' });
    p.badge = 4;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(29);
    const pd = p.pending[0];
    if (pd.kind !== 'discover') throw new Error(pd.kind);
    expect(pd.options).toHaveLength(3);
    for (const n of pd.options) { expect(CARD_FX[n].magnet, n).toBeTruthy(); expect(card(n).badge).toBeLessThanOrEqual(4); }
    const total = poolTotal(g);
    g.choose(0, 0);
    expect(p.hand).toHaveLength(1);
    expect(poolTotal(g)).toBe(total);
    expect(g.skillInfo(p).usable).toBe(false); // Once a turn.
  });
});

describe('Penny: System Hack', () => {
  const gained = (p: ReturnType<typeof at>['p']) => p.shop.flatMap(s => s?.kw ?? []);
  it('gives two random keywords after a reroll and at the start of a turn, none that the Pokémon has', () => {
    const { g, p } = at('Penny');
    for (let i = 0; i < 12; i++) {
      expect(g.reroll(0).ok).toBe(true);
      p.gold = 30;
      expect(gained(p)).toHaveLength(RULES.hackTimes);
      for (const s of p.shop) if (s?.kw) {
        const all = [...unitKeywords(g.newUnit(s.card)), ...s.kw];
        expect(new Set(all).size).toBe(all.length);
        for (const k of s.kw) expect(RANDOM_KEYWORDS).toContain(k);
      }
    }
    settle(g);
    g.endTurn();
    expect(gained(p)).toHaveLength(RULES.hackTimes);
  });
  it('leaves a frozen Mart as it was, and other trainers\' Marts', () => {
    const { g, p } = at('Penny');
    g.reroll(0);
    const was = p.shop.map(s => s && [s.card, s.kw]);
    g.freeze(0);
    g.endTurn();
    expect(p.shop.slice(0, was.length).map(s => s && [s.card, s.kw])).toEqual(was);
    const o = at('Cynthia');
    o.g.reroll(0);
    expect(gained(o.p)).toEqual([]);
  });
  it('a bought Pokémon keeps the keyword', () => {
    const { g, p } = at('Penny');
    g.reroll(0);
    const i = p.shop.findIndex(s => s?.kw), kw = p.shop[i]!.kw!;
    expect(g.buy(0, i).ok).toBe(true);
    const h = p.hand[0];
    expect(h.kind === 'unit' && unitKeywords(h.unit)).toEqual(expect.arrayContaining(kw));
  });
});

describe('Perrin: Retake', () => {
  it('removes a Pokémon without selling it and Discovers one exactly a badge lower', () => {
    const { g, p } = at('Perrin');
    const u = put(g, p, 'Klinklang'), b = card('Klinklang').badge;
    const gold = p.gold, sold = p.turn.sold;
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    expect(p.board).toEqual([]);
    expect([p.gold, p.turn.sold]).toEqual([gold, sold]);
    const pd = p.pending[0];
    if (pd.kind !== 'discover') throw new Error(pd.kind);
    for (const n of pd.options) expect(card(n).badge, n).toBe(b - 1);
  });
  it('returns the Pokémon\'s copies to the pool', () => {
    const { g, p } = at('Perrin');
    g.pool.Klang--;
    const u = g.newUnit('Klang', { copies: { Klang: 1 } });
    p.board.push(u);
    const total = poolTotal(g);
    g.useSkill(0, u.uid);
    settle(g);
    expect(poolTotal(g)).toBe(total);
  });
  it('triggers no Runaway and no Aftermath', () => {
    const name = SHOP_CARDS.find(c => hasTrigger(c.name, [], 'runaway') && c.lobby === null && c.badge > 1)!.name;
    const { g, p } = at('Perrin');
    const u = put(g, p, name), fired: string[] = [];
    g.onTrigger = (_p, x) => { fired.push(x.card); };
    g.useSkill(0, u.uid);
    expect(fired).toEqual([]);
  });
  it('a Badge 1 Pokémon gives a different Badge 1', () => {
    const { g, p } = at('Perrin');
    const u = put(g, p, 'Magnemite');
    g.useSkill(0, u.uid);
    const pd = p.pending[0];
    if (pd.kind !== 'discover') throw new Error(pd.kind);
    for (const n of pd.options) { expect(card(n).badge).toBe(1); expect(n).not.toBe('Magnemite'); }
  });
});

describe('Mallow: Mallow\'s Kitchen', () => {
  it('after 3 Mart Pokémon, Discovers one of their types, and starts over', () => {
    const { g, p } = at('Mallow');
    const total = poolTotal(g);
    for (const [i, n] of ['Klang', 'Charmander', 'Klang'].entries()) {
      p.shop.forEach(s => { if (s) g.pool[s.card]++; });
      setShop(p, n);
      g.pool[n]--;
      p.skillUses = 0;
      expect(g.potLeft(p)).toBe(3 - i);
      expect(g.useSkill(0, undefined, undefined, p.shop[0]!.id).ok).toBe(true);
      expect(p.shop[0]).toBeNull();
    }
    expect(p.pot).toEqual([]);
    const pd = p.pending[0];
    if (pd.kind !== 'discover') throw new Error(pd.kind);
    for (const n of pd.options) { expect(card(n).types.some(t => t === 'Steel' || t === 'Fire'), n).toBe(true); expect(card(n).badge).toBeLessThanOrEqual(4); }
    g.choose(0, 0);
    expect(p.hand).toHaveLength(1);
    expect(poolTotal(g)).toBe(total);
  });
  it('waits for room on the bench only when the pot would fill', () => {
    const { g, p } = at('Mallow');
    for (let i = 0; i < RULES.handSize; i++) p.hand.push({ kind: 'gem', id: 9000 + i });
    expect(g.skillInfo(p).usable).toBe(true);
    p.pot = ['Klang', 'Klang'];
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Bench is full' });
  });
});

describe('Jasmine: Steel-Clad Defense', () => {
  it('sets one Secret a turn for free, never two of the same', () => {
    const { g, p } = at('Jasmine');
    for (let i = 0; i < 4; i++) {
      p.skillUses = 0;
      expect(g.useSkill(0).ok).toBe(true);
      const pd = p.pending[0];
      expect(pd.kind === 'option' && pd.art!.map(a => a.name)).toEqual(SECRET_NAMES.slice(i));
      g.choose(0, 0);
      expect(p.secrets).toEqual(SECRET_NAMES.slice(0, i + 1));
    }
    expect(p.gold).toBe(30);
    p.skillUses = 0;
    expect(g.skillInfo(p)).toMatchObject({ usable: false, reason: 'Every Secret is set' });
    expect(lastingEffects(p).find(l => l.key === 'secrets')?.value).toBe('4');
  });
  it('keeps what did not happen for the next fight, and trial fights use nothing up', () => {
    const { g, p } = at('Jasmine');
    p.secrets = ['Endure'];
    put(g, p, 'Klang');
    new Combat([g.trialSide(p), side([body(50, 50)])], new Rng(1)).run();
    expect(p.secrets).toEqual(['Endure']);
    p.board = [];
    g.endTurn(); // No Pokémon to faint.
    expect(p.secrets).toEqual(['Endure']);
    put(g, p, 'Klang');
    for (const q of g.players) if (q !== p) { q.board = []; for (let i = 0; i < 5; i++) put(g, q, 'Sunkern').atk = 50; }
    g.endTurn();
    expect(p.secrets).toEqual([]);
  });
  it('bots set one every turn', () => {
    const { g, p } = at('Jasmine');
    p.human = false;
    aiTurn(g, p);
    expect(p.secrets).toHaveLength(1);
  });
});

describe('Secrets in combat', () => {
  const fight = (mine: Unit[], foes: Unit[], secrets: Secret[], extra: Partial<CombatSide> = {}) => new Combat([side(mine, { secrets, ...extra }), side(foes)], new Rng(1), { record: true }).run();
  const happened = (r: ReturnType<typeof fight>) => r.frames.flatMap(f => (f.ev.t === 'secret' ? [f.ev.name] : []));
  const first = (r: ReturnType<typeof fight>, t: CombatEvent['t']) => r.frames.findIndex(f => f.ev.t === t);

  it('Iron Defense: Stalwart blocks the attack that set it off, once', () => {
    const u = body(0, 10), r = fight([u], [body(3, 50)], ['Iron Defense']);
    expect(happened(r)).toEqual(['Iron Defense']);
    expect(r.secrets).toEqual([[], []]);
    expect(first(r, 'shield')).toBeLessThan(first(r, 'damage'));
  });
  it('Iron Defense waits for a Pokémon without Stalwart', () => {
    const r = fight([body(0, 4, { kw: ['shield'] })], [body(3, 50)], ['Iron Defense']);
    const at = r.frames.findIndex(f => f.ev.t === 'secret');
    expect(at).toBeGreaterThan(first(r, 'shield')); // The second attack, once its own is gone.
  });
  it('Double Team: a 3/3 copy with its keywords', () => {
    const u = body(9, 40, { kw: ['taunt'] }), r = fight([u], [body(1, 50)], ['Double Team']);
    const f = r.frames.find(x => x.ev.t === 'summon')!, copy = f.boards[0].find(x => x.uid !== u.uid)!;
    expect([copy.card, copy.atk, copy.hp]).toEqual(['Sunkern', 3, 3]);
    expect(copy.kw).toContain('taunt');
  });
  it('Toxic Spikes: a 2/3 Ekans with Toxic', () => {
    const r = fight([body(0, 40)], [body(1, 50)], ['Toxic Spikes']);
    const ekans = r.frames.find(x => x.ev.t === 'summon')!.boards[0].find(x => x.card === 'Ekans')!;
    expect([ekans.atk, ekans.hp]).toEqual([2, 3]);
    expect(ekans.kw).toContain('poisonous');
  });
  it('one attack sets off several, in the order they were set; the summons wait for room', () => {
    const r = fight([body(0, 40)], [body(1, 50)], ['Toxic Spikes', 'Iron Defense', 'Double Team']);
    expect(happened(r)).toEqual(['Toxic Spikes', 'Iron Defense', 'Double Team']);
    const full = Array.from({ length: 7 }, () => body(0, 400)), f = fight(full, [body(1, 1)], ['Toxic Spikes', 'Double Team', 'Iron Defense']);
    expect(happened(f)).toEqual(['Iron Defense']);
    expect(f.secrets[0]).toEqual(['Toxic Spikes', 'Double Team']);
  });
  it('Endure: back with 1 HP and its printed stats and keywords', () => {
    const u = unit('Klang', { atk: 40, hp: 5, kw: ['taunt'] }), r = fight([u], [body(9, 500)], ['Endure']);
    const back = r.frames.find(f => f.ev.t === 'revive')!.boards[0].find(x => x.card === 'Klang')!; // Its Klink stands beside it.
    expect([back.card, back.atk, back.hp]).toEqual(['Klang', card('Klang').atk, 1]);
    expect(back.kw).not.toContain('taunt');
    expect(happened(r)).toEqual(['Endure']);
    expect(stats(u)).toEqual([40, 5]); // The Pokémon itself keeps them after the fight.
  });
  it('Endure keeps what lasts on your side: Dark\'s Atk', () => {
    const r = fight([unit('Zubat', { atk: 20, hp: 2 })], [body(9, 500)], ['Endure'], { darkBuff: [6, 0] });
    expect(r.frames.find(f => f.ev.t === 'revive')!.boards[0][0].atk).toBe(card('Zubat').atk + 6);
  });
  it('Endure waits while a Pokémon comes back by its own Sturdy, then a used Sturdy stays used', () => {
    const r = fight([body(0, 2, { kw: ['revive'] })], [body(9, 500)], ['Endure']);
    expect(r.frames.filter(f => f.ev.t === 'revive')).toHaveLength(2);
    expect(r.frames.findIndex(f => f.ev.t === 'secret')).toBeGreaterThan(first(r, 'revive'));
    expect(r.winner).toBe(1);
  });
});
