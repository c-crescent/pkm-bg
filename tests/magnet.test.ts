import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Combat, type Owner } from '../src/core/combat';
import { CARDS, card } from '../src/core/data';
import { CARD_FX, type CardFx } from '../src/core/effects';
import { Rng } from '../src/core/rng';
import { magnetText } from '../src/core/shiny';
import type { Magnet } from '../src/core/types';
import { hasTrigger, itemExtra, unitKeywords } from '../src/core/units';
import { INITIAL, give, newGame, playNamed, poolTotal, put, side, stats, unit, use } from './helpers';

/**
 * Magnet Pull carries a card's text. Steel's own cards are in types/steel.test.ts; here
 * Ferroseed (5/6, onto Steel and Grass) and Dhelmise (3/1, Sturdy, onto Steel and Dark) stand in with a text of their own.
 */
const real = { Ferroseed: CARD_FX.Ferroseed, Dhelmise: CARD_FX.Dhelmise, Bulbasaur: CARD_FX.Bulbasaur };
const fake = (name: keyof typeof real, fx: CardFx) => { CARD_FX[name] = { ...real[name], ...fx }; };
beforeEach(() => { fake('Bulbasaur', {}); });
afterEach(() => { Object.assign(CARD_FX, real); });

const seed = (shiny = false): Magnet => ({ card: 'Ferroseed', shiny });
/** A game with a Bulbasaur (3/3) that a Ferroseed was merged onto. */
function merged(fx: CardFx, o: { shiny?: boolean; host?: boolean } = {}) {
  fake('Ferroseed', fx);
  const { g, p } = newGame();
  const host = put(g, p, 'Bulbasaur', { shiny: o.host });
  give(g, p, 'Ferroseed', { shiny: o.shiny });
  expect(playNamed(g, p, 'Ferroseed', { target: host.uid }).ok).toBe(true);
  return { g, p, host };
}
const fight = (mine: ReturnType<typeof unit>[], foes: ReturnType<typeof unit>[], owner: Owner | null = null) =>
  new Combat([side(mine, { owner }), side(foes)], new Rng(1), { record: true });

describe('Magnet Pull carries text: the Mart phase', () => {
  it('end of turn and start of turn', () => {
    const { g, p, host } = merged({ rest: c => c.buff(c.self, 0, c.m), anticipation: c => c.goldNow(c.m) });
    const [a, h] = stats(host), gold = p.gold;
    g.runTrigger(p, host, 'rest');
    expect(stats(host)).toEqual([a, h + 1]);
    g.runTrigger(p, host, 'anticipation');
    expect(p.gold).toBe(gold + 1);
  });
  it('is the merged card\'s own Shiny that doubles it, not the Pokémon\'s', () => {
    const rest: CardFx = { rest: c => c.buff(c.self, 0, c.m) };
    for (const [o, gain] of [[{ shiny: true }, 2], [{ host: true }, 1]] as const) {
      const { g, p, host } = merged(rest, o), h = host.hp;
      g.runTrigger(p, host, 'rest');
      expect(host.hp - h).toBe(gain);
    }
  });
  it('works once for each one merged, on top of the Pokémon\'s own, and Castform repeats them all', () => {
    const { g, p, host } = merged({ rest: c => c.buff(c.self, 0, 1) });
    CARD_FX.Bulbasaur = { rest: c => c.buff(c.self, 10, 0) };
    give(g, p, 'Ferroseed');
    playNamed(g, p, 'Ferroseed', { target: host.uid });
    const [a, h] = stats(host);
    g.runTrigger(p, host, 'rest');
    expect(stats(host)).toEqual([a + 10, h + 2]);
    put(g, p, 'Castform');
    g.runTrigger(p, host, 'rest');
    expect(stats(host)).toEqual([a + 30, h + 6]);
  });
  it('reacts to events', () => {
    const { g, p, host } = merged({ on: { reroll: c => c.buff(c.self, c.m, 0) } });
    const a = host.atk;
    g.emit(p, { type: 'reroll' });
    expect(host.atk).toBe(a + 1);
  });
  it('a Debut is not carried: the card wasn\'t played', () => {
    const { host } = merged({ debut: c => c.buff(c.self, 100, 100) });
    expect(stats(host)).toEqual([3 + 5, 3 + 6]);
    expect(hasTrigger(host.card, host.taught, 'debut', host.magnets)).toBe(false);
  });
  it('an Aftermath counts as the Pokémon\'s, and summons Shiny ones only from a Shiny card', () => {
    const aftermath: CardFx['aftermath'] = c => { c.summon('Sunkern'); };
    for (const [o, shiny] of [[{}, false], [{ host: true }, false], [{ shiny: true }, true]] as const) {
      const { g, p, host } = merged({ aftermath }, o);
      expect(hasTrigger(host.card, host.taught, 'aftermath', host.magnets)).toBe(true);
      g.knockOut(p, host);
      expect(p.board.map(u => [u.card, u.shiny])).toEqual([['Sunkern', shiny]]);
    }
  });
  it('Mart items give extra while it is on the field, merged or not', () => {
    const { g, p, host } = merged({ itemAura: [1, 1] });
    expect(itemExtra(p)).toEqual([1, 1]);
    put(g, p, 'Ferroseed', { shiny: true });
    expect(itemExtra(p)).toEqual([3, 3]);
    p.board.pop();
    const plain = newGame(), b = put(plain.g, plain.p, 'Bulbasaur'), before = stats(b);
    use(plain.g, plain.p, 'Super Potion', b);
    const given = [b.atk - before[0], b.hp - before[1]], was = stats(host);
    use(g, p, 'Super Potion', host);
    expect([host.atk - was[0], host.hp - was[1]]).toEqual([given[0] + 1, given[1] + 1]);
    p.board = [];
    expect(itemExtra(p)).toEqual([0, 0]); // Not for the rest of the game.
    expect(p.itemBonus).toEqual([0, 0]);
  });
  it('stays through a triple, with the cards merged onto each copy', () => {
    const { g, p, host } = merged({});
    const b = put(g, p, 'Bulbasaur');
    give(g, p, 'Ferroseed', { shiny: true });
    playNamed(g, p, 'Ferroseed', { target: b.uid });
    g.addCard(p, 'Bulbasaur');
    if (p.pending.length) g.choose(0, 0);
    const u = g.handUnits(p).find(x => x.magnets)!;
    expect(u.magnets).toEqual([seed(), seed(true)]);
    expect(host.magnets).toEqual([seed()]);
  });
  it('a card with others merged onto it brings theirs too', () => {
    const { g, p } = newGame();
    const host = put(g, p, 'Bulbasaur'), f = give(g, p, 'Ferroseed');
    f.magnets = [{ card: 'Dhelmise', shiny: false }];
    playNamed(g, p, 'Ferroseed', { target: host.uid });
    expect(host.magnets).toEqual([seed(), { card: 'Dhelmise', shiny: false }]);
  });
  it('what lasts until next turn still ends then', () => {
    const { g, p } = newGame();
    const host = put(g, p, 'Bulbasaur'), f = give(g, p, 'Ferroseed');
    f.atk += 2; f.hp += 4; f.temp = { atk: 2, hp: 4, kw: ['taunt'] };
    playNamed(g, p, 'Ferroseed', { target: host.uid });
    expect(stats(host)).toEqual([3 + 7, 3 + 10]);
    expect(host.temp).toEqual({ atk: 2, hp: 4, kw: ['taunt'] });
    expect(host.kw).toEqual([]);
  });
  it('gives back a keyword the Pokémon had lost', () => {
    const { g, p } = newGame();
    const host = put(g, p, 'Dhelmise');
    host.lost = ['revive'];
    give(g, p, 'Dhelmise');
    playNamed(g, p, 'Dhelmise', { target: host.uid });
    expect(unitKeywords(host)).toEqual(['revive']);
  });
});

describe('Magnet Pull carries text: combat', () => {
  const host = (o: { shiny?: boolean; magnets?: Magnet[]; atk?: number; hp?: number } = {}) => ({ ...unit('Bulbasaur', { atk: o.atk ?? 0, hp: o.hp ?? 1, shiny: o.shiny }), magnets: o.magnets ?? [seed()] });

  it('an Aftermath summons, each for itself', () => {
    fake('Ferroseed', { aftermath: c => { c.summon('Sunkern'); } });
    const c = fight([host({ magnets: [seed(), seed(true)] })], [unit('Komala', { atk: 5, hp: 50 })]);
    c.run();
    const seen = new Map(c.frames.flatMap(f => f.boards[0]).filter(u => u.card === 'Sunkern').map(u => [u.uid, u.shiny]));
    expect([...seen.values()].sort()).toEqual([false, true]);
  });
  it('Prankster, Charge and reactions', () => {
    fake('Ferroseed', { prankster: c => c.buff(c.self, 1, 0), strike: c => c.buff(c.self, 10, 0), on: { attack: c => c.buff(c.self, 100, 0) } });
    const c = fight([host({ hp: 9 }), unit('Komala', { atk: 0, hp: 9 })], [unit('Komala', { atk: 0, hp: 1 })]);
    c.run();
    expect(c.boards[0][0].atk).toBe(111);
  });
  it('a copy made in combat has it too, and a muted Pokémon doesn\'t', () => {
    fake('Ferroseed', { prankster: c => c.buff(c.self, 1, 0) });
    const u = host(), c = fight([u], [unit('Komala')]);
    expect(c.copyOf(c.boards[0][0]).magnets).toEqual([seed()]);
    const quiet = new Combat([side([u]), side([unit('Komala')])], new Rng(1), { mute: new Set([u.uid]) });
    quiet.runTrigger(quiet.boards[0][0], 'prankster');
    expect(quiet.boards[0][0].atk).toBe(0);
  });
  it('items used in combat get its extra', () => {
    fake('Ferroseed', { itemAura: [2, 3] });
    const gain = (magnets: Magnet[]) => {
      const c = fight([host({ magnets })], [unit('Komala')]), u = c.boards[0][0];
      c.ctx(u, 1).useItem('Dragon Fang');
      return [u.atk, u.hp];
    };
    const [a, h] = gain([]);
    expect(gain([seed()])).toEqual([a + 2, h + 3]);
  });
  it('the frames show it', () => {
    const c = fight([host()], [unit('Komala')]);
    c.run();
    expect(c.frames[0].boards[0][0].magnets).toEqual([seed()]);
  });
});

describe('Magnet Pull for Steel\'s cards', () => {
  it('counts the cards merged onto a Pokémon', () => {
    const { g, p, host } = merged({});
    expect(g.ctx(p, host, 1).magnets(host)).toBe(1);
    expect(g.ctx(p, host, 1).magnets(put(g, p, 'Bulbasaur'))).toBe(0);
  });
  it('Discovers a card to merge onto a Pokémon: only ones that can, and it counts as your Magnet Pull', () => {
    const { g, p } = newGame();
    p.badge = 6;
    const mg = put(g, p, 'Magearna'), host = put(g, p, 'Bulbasaur');
    g.ctx(p, mg, 1).discoverMagnet(host, 'Discover');
    const pd = p.pending[0];
    expect(pd.kind === 'discover' && pd.options).toEqual(['Ferroseed']); // Dhelmise goes on Steel and Dark.
    g.choose(0, 0);
    expect(stats(host)).toEqual([3 + 5, 3 + 6]);
    expect(host.magnets).toEqual([seed()]);
    expect(p.hand).toEqual([]);
    expect(mg.magnets).toEqual([seed()]); // Magearna heard of it.
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('that Discover goes to the hand if the Pokémon has left', () => {
    const { g, p } = newGame();
    p.badge = 6;
    const host = put(g, p, 'Bulbasaur');
    g.ctx(p, host, 1).discoverMagnet(host, 'Discover');
    p.board = [];
    g.choose(0, 0);
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Ferroseed']);
  });
  it('a random card with Magnet Pull', () => {
    const { g } = newGame();
    expect(g.discoverCands({ magnet: true, types: ['Steel'] }).sort()).toEqual(['Dhelmise', 'Ferroseed']);
  });
  it('Magearna gets the text too, twice on a Shiny', () => {
    fake('Ferroseed', { rest: c => c.buff(c.self, 0, 1) });
    const { g, p } = newGame();
    const mg = put(g, p, 'Magearna', { shiny: true }), host = put(g, p, 'Bulbasaur');
    give(g, p, 'Ferroseed');
    playNamed(g, p, 'Ferroseed', { target: host.uid });
    const h = mg.hp;
    g.runTrigger(p, mg, 'rest');
    expect(mg.hp).toBe(h + 2);
  });
  it('shows what the merged card\'s text still does', () => {
    const c = card('Ferroseed'), text = c.text;
    try {
      c.text = 'Magnet Pull. Stalwart. Rest: gain +1 HP. Can merge onto Steel and Grass Pokémon.';
      expect(magnetText('Ferroseed')).toBe('Rest: gain +1 HP.');
    } finally { c.text = text; }
    expect(magnetText('Dhelmise')).toBe('');
  });
  it('every card with Magnet Pull has only text that works once merged', () => {
    const carried: (keyof CardFx)[] = ['kw', 'magnet', 'on', 'itemAura', 'rest', 'anticipation', 'runaway', 'prankster', 'aftermath', 'strike', 'moxie'];
    for (const c of CARDS) if (CARD_FX[c.name].magnet) expect(Object.keys(CARD_FX[c.name]).filter(k => !carried.includes(k as keyof CardFx)), c.name).toEqual([]);
  });
});

describe('Magnet Pull and the pool', () => {
  it('returns the merged card\'s copies at once, and selling the Pokémon it joined returns only its own', () => {
    const { g, p } = newGame(), start = { ...g.pool };
    const host = give(g, p, 'Bulbasaur');
    playNamed(g, p, 'Bulbasaur');
    give(g, p, 'Ferroseed').copies = { Ferroseed: 3 }; // As a Shiny one has.
    g.pool.Ferroseed -= 2;
    expect(playNamed(g, p, 'Ferroseed', { target: host.uid }).ok).toBe(true);
    expect(g.pool.Ferroseed).toBe(start.Ferroseed);
    expect(host.copies).toEqual({ Bulbasaur: 1 });
    g.sellUnit(p, host);
    expect([g.pool.Ferroseed, g.pool.Bulbasaur]).toEqual([start.Ferroseed, start.Bulbasaur]);
  });
});
