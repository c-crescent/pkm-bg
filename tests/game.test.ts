import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { aiPickTrainer, aiTurn, playAiGame } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { CARDS, ITEMS, RULES, SHOP_CARDS } from '../src/core/data';
import { ITEM_FX } from '../src/core/effects';
import type { Player, Unit } from '../src/core/types';

function newGame(seed = 1, trainer = 'Cynthia'): { g: Game; p: Player } {
  const g = new Game({ seed, humans: 1, trainers: [trainer] });
  for (const pl of g.players) if (!pl.human) aiPickTrainer(g, pl.id);
  g.pickTrainer(0, trainer);
  return { g, p: g.players[0] };
}

/** Puts a specific card into the human's hand (taking a pool copy, like a buy). */
function give(g: Game, p: Player, name: string): Unit {
  g.pool[name]--;
  const u = g.newUnit(name, { copies: { [name]: 1 } });
  p.hand.push({ kind: 'unit', unit: u });
  return u;
}

function poolTotal(g: Game): number {
  let n = Object.values(g.pool).reduce((a, b) => a + b, 0);
  for (const p of g.players) {
    for (const s of p.shop) if (s) n++;
    if (!p.alive) continue;
    for (const u of [...p.board, ...g.handUnits(p)]) n += Object.values(u.copies).reduce((a, b) => a + b, 0);
  }
  return n;
}

const INITIAL = SHOP_CARDS.reduce((s, c) => s + RULES.copies[c.badge - 1], 0);

describe('setup and economy (GDD §3)', () => {
  it('fills the pool with 1,582 copies', () => {
    const { g } = newGame();
    expect(INITIAL).toBe(1582);
    expect(poolTotal(g)).toBe(1582);
  });
  it('starts with 3 gold, 3 shop slots, 1 item slot and 30 HP plus armor', () => {
    const { g, p } = newGame();
    expect(g.turn).toBe(1);
    expect(p.gold).toBe(3);
    expect(p.shop.length).toBe(3);
    expect(p.itemShop.length).toBe(1);
    expect(p.hp).toBe(30);
    expect(p.armor).toBe(6); // Cynthia
  });
  it('raises gold by 1 per turn to a cap of 12, and drops the badge cost by 1', () => {
    const { g, p } = newGame();
    expect(p.badgeCost).toBe(5);
    for (let t = 2; t <= 12; t++) {
      g.endTurn();
      if (!p.alive || g.phase !== 'recruit') return;
      expect(p.gold).toBe(Math.min(12, t + 2) + 0);
    }
  });
  it('lets you buy a badge, which resets the cost', () => {
    const { g, p } = newGame();
    p.gold = 10;
    expect(g.buyBadge(0).ok).toBe(true);
    expect(p.badge).toBe(2);
    expect(p.badgeCost).toBe(7);
  });
  it('buys for 3, sells for 1 and returns copies to the pool', () => {
    const { g, p } = newGame();
    const slot = p.shop.findIndex(s => s!.card !== 'Meowth'); // Meowth adds money to a sale.
    const name = p.shop[slot]!.card;
    const before = g.pool[name];
    expect(g.buy(0, slot).ok).toBe(true);
    expect(p.gold).toBe(0);
    expect(g.play(0, 0).ok).toBe(true);
    const u = p.board[0];
    expect(g.sell(0, u.uid).ok).toBe(true);
    expect(g.pool[name]).toBe(before + 1);
    expect(p.gold).toBe(1);
  });
  it('rerolls for 1 gold and returns the old shop', () => {
    const { g, p } = newGame();
    const total = poolTotal(g);
    expect(g.reroll(0).ok).toBe(true);
    expect(p.gold).toBe(2);
    expect(poolTotal(g)).toBe(total);
  });
  it('keeps a frozen shop for the next turn', () => {
    const { g, p } = newGame();
    const names = p.shop.map(s => s!.card);
    g.freeze(0);
    g.endTurn();
    expect(p.shop.slice(0, 3).map(s => s?.card)).toEqual(names);
  });
});

describe('evolution (GDD §8)', () => {
  it('gives every player a different trainer, with bots picking after you and named after theirs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Game({ seed, humans: 1, humanName: 'Ana' });
      const mine = g.offers[0][3];
      expect(g.pickTrainer(0, mine).ok).toBe(true);
      expect(g.phase).toBe('trainer');
      g.offers[1] = [mine];
      expect(g.pickTrainer(1, mine).ok).toBe(false);
      g.offers[1] = [];
      for (const p of g.players) if (!p.human) aiPickTrainer(g, p.id);
      expect(g.phase).toBe('recruit');
      expect(new Set(g.players.map(p => p.trainer)).size).toBe(8);
      expect(g.players.map(p => p.name)).toEqual(['Ana', ...g.players.slice(1).map(p => p.trainer)]);
    }
  });

  it('merges a triple into the next stage, keeps bonus stats and gives a Present', () => {
    const { g, p } = newGame();
    const a = give(g, p, 'Charmander'); a.atk += 2;
    give(g, p, 'Charmander');
    give(g, p, 'Charmander');
    g.checkEvolutions(p);
    const evo = g.handUnits(p).find(u => u.card === 'Charmeleon')!;
    expect(evo).toBeDefined();
    expect(evo.atk).toBe(3 + 2);
    expect(evo.copies).toEqual({ Charmander: 3 });
    expect(p.pending.length).toBe(0);
    expect(p.hand.map(h => h.kind)).toEqual(['unit', 'present']);
  });
  it('keeps a Present until it is played, at the badge it was earned for', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    p.badge = 4;
    g.endTurn();
    expect(p.pending.length).toBe(0);
    const i = p.hand.findIndex(h => h.kind === 'present');
    expect(g.play(0, i).ok).toBe(true);
    expect(p.hand.some(h => h.kind === 'present')).toBe(false);
    const pd = p.pending[0];
    if (pd?.kind !== 'discover') throw new Error('no Discover');
    expect(pd.options.length).toBe(3);
    expect(pd.options.every(n => SHOP_CARDS.find(c => c.name === n)!.badge === 2)).toBe(true);
    g.choose(0, 1);
    expect(g.handUnits(p).some(u => u.card === pd.options[1])).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('puts the evolved Pokémon before the Present when the hand has one slot left', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 2; i++) { give(g, p, 'Charizard'); g.play(0, 0); }
    give(g, p, 'Charizard');
    for (let i = 0; i < 9; i++) p.hand.push({ kind: 'gem', id: 900 + i });
    g.checkEvolutions(p);
    expect(p.pending[0]?.kind).toBe('form');
    g.choose(0, 0);
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Mega Charizard X']);
    expect(p.hand.some(h => h.kind === 'present')).toBe(false);
  });
  it('turns a tripled final with no form into a Shiny with doubled base stats', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Torkoal');
    g.checkEvolutions(p);
    const s = g.handUnits(p).find(u => u.card === 'Torkoal')!;
    expect(s.shiny).toBe(true);
    expect([s.atk, s.hp]).toEqual([2, 10]);
  });
  it('offers a choice of Mega Charizard X or Y', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charizard');
    g.checkEvolutions(p);
    expect(p.pending[0]?.kind).toBe('form');
    g.choose(0, 1);
    expect(g.handUnits(p).some(u => u.card === 'Mega Charizard Y')).toBe(true);
  });
  it('turns triple Eevee into G-Max Eevee', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Eevee');
    g.checkEvolutions(p);
    expect(g.handUnits(p).some(u => u.card === 'G-Max Eevee')).toBe(true);
  });
  it('evolves a pair with a stone automatically', () => {
    const { g, p } = newGame();
    give(g, p, 'Eevee'); give(g, p, 'Eevee');
    p.hand.push({ kind: 'item', item: 'Water Stone', id: 999 });
    g.checkEvolutions(p);
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Vaporeon']);
    expect(p.hand.some(h => h.kind === 'item')).toBe(false);
    expect(p.hand.filter(h => h.kind === 'present').length).toBe(1);
  });
  it('Rare Candy evolves one Pokémon without a Present', () => {
    const { g, p } = newGame();
    give(g, p, 'Machop');
    g.play(0, 0);
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(p.board[0].card).toBe('Machoke');
    expect(p.hand.length).toBe(0);
    expect(p.pending.length).toBe(0);
  });
  it('Rare Candy reports its evolution, so the screen can play it', () => {
    const { g, p } = newGame();
    give(g, p, 'Machop');
    g.play(0, 0);
    const before = p.board[0];
    const seen: { from: Unit[]; item?: string; to: Unit }[] = [];
    g.onEvolve = (_p, e) => seen.push(e);
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    g.play(0, 0, { target: before.uid });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ from: [before], item: 'Rare Candy', to: p.board[0] });
  });
});

/** Puts a Pokémon straight on the board, with no Send Out. */
function put(g: Game, p: Player, name: string, opts: { shiny?: boolean } = {}): Unit {
  const u = g.newUnit(name, opts);
  p.board.push(u);
  return u;
}
const stats = (u: Unit) => [u.atk, u.hp];
const playNamed = (g: Game, p: Player, name: string, args = {}) => g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit.card === name), args);
/** Gives and uses a shop item. */
function use(g: Game, p: Player, item: string, target?: Unit, args = {}) {
  p.hand.push({ kind: 'item', item, id: 5000 });
  return g.play(0, p.hand.length - 1, { target: target?.uid, ...args });
}
function setShop(p: Player, ...names: string[]) { p.shop = names.map((n, i) => ({ card: n, atk: 0, hp: 0, frozen: false, id: 7000 + i })); }
const held = (g: Game, p: Player, name: string) => g.handUnits(p).filter(u => u.card === name).length;

describe('Fire', () => {
  it('Charmander pays Recoil 1 for +2/+1 after another Fire Pokémon, armor first', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander');
    give(g, p, 'Scorbunny'); give(g, p, 'Machop');
    g.play(0, 0); g.play(0, 0);
    expect(stats(c)).toEqual([3, 4]);
    expect([p.hp, p.armor]).toEqual([30, 5]);
    expect(stats(p.board[1])).toEqual([3, 4]); // Scorbunny was already out
  });
  it('a lethal Recoil knocks you out at once', () => {
    const { g, p } = newGame();
    p.armor = 0; p.hp = 1;
    give(g, p, 'Chimchar'); g.play(0, 0);
    expect([p.hp, p.alive, p.placement, p.shop.length, p.hand.length]).toEqual([0, false, 8, 0, 0]);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('negators undo Recoil even at 1 HP, each gains, and it still counts as taken', () => {
    const { g, p } = newGame();
    p.armor = 0; p.hp = 1;
    const v = put(g, p, 'Vulpix'), n = put(g, p, 'Ninetales'), f = put(g, p, 'Flareon'), s = put(g, p, 'Scorbunny');
    g.recoil(p, 5);
    expect([p.hp, p.alive]).toEqual([1, true]);
    expect([v, n, f, s].map(stats)).toEqual([[4, 2 + 2 + 1], [5, 6], [8, 7 + 1], [3, 4 + 1]]);
  });
  it('Monferno pays for 2 rerolls a turn with Recoil, and two of them do not add up', () => {
    const { g, p } = newGame();
    put(g, p, 'Monferno'); put(g, p, 'Monferno');
    for (let i = 0; i < 3; i++) g.reroll(0);
    expect([p.gold, p.armor]).toEqual([2, 4]);
  });
  it('Larvesta buffs only Fire and Grass in the new shop', () => {
    const { g, p } = newGame();
    put(g, p, 'Larvesta');
    g.reroll(0);
    for (const s of p.shop) {
      const on = SHOP_CARDS.find(c => c.name === s!.card)!.types.some(t => t === 'Fire' || t === 'Grass');
      expect(s!.atk).toBe(on ? 1 : 0);
    }
  });
  it('Armarouge recoils by the badge of what you pick', () => {
    const { g, p } = newGame();
    p.badge = 4;
    give(g, p, 'Armarouge'); g.play(0, 0);
    const pd = p.pending[0] as { options: string[] };
    const badge = SHOP_CARDS.find(c => c.name === pd.options[0])!.badge;
    g.choose(0, 0);
    expect(p.hp + p.armor).toBe(36 - badge);
  });
  it('Flame Orb teaches a Recoil payoff that evolution keeps', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Charmander');
    use(g, p, 'Flame Orb', c);
    g.recoil(p, 1);
    expect(stats(c)).toEqual([2, 4]);
    put(g, p, 'Charmander'); put(g, p, 'Charmander');
    g.checkEvolutions(p);
    expect(g.handUnits(p)[0].taught).toEqual(['recoil+1/+1']);
  });
});

describe('Water', () => {
  it('gives a Move when played and each turn; it washes away, but the count stays', () => {
    const { g, p } = newGame();
    give(g, p, 'Froakie'); g.play(0, 0);
    expect(p.hand).toMatchObject([{ kind: 'move', from: 'Froakie' }]);
    const f = p.board[0];
    expect(g.play(0, 0, { target: f.uid }).ok).toBe(true);
    expect(stats(f)).toEqual([3, 4]);
    g.endTurn();
    expect(stats(f)).toEqual([2, 3]);
    expect([p.counters.used, p.hand.length, p.turn.moves]).toEqual([1, 1, undefined]);
    g.endTurn(); // unused: gone, and a new one comes
    expect([p.counters.used, p.hand.length]).toEqual([1, 1]);
  });
  it('Cloyster lends Follow Me and Stalwart until next turn; Wailord makes them last', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Machop'), w = put(g, p, 'Wailord'), far = [put(g, p, 'Riolu'), put(g, p, 'Cloyster')][1];
    for (const t of [a, far]) { p.hand = [{ kind: 'move', from: 'Cloyster', m: 1, id: 1 }]; g.play(0, 0, { target: t.uid }); }
    g.startTurn();
    expect([a.hp, a.kw]).toEqual([6, ['taunt', 'shield']]);
    expect([far.hp, far.kw, far.temp.kw]).toEqual([7, [], []]);
    expect(w.hp).toBe(7);
  });
  it('Kyogre repeats a Move, which still counts once', () => {
    const { g, p } = newGame();
    const k = put(g, p, 'Kyogre'), q = put(g, p, 'Quaxwell');
    p.hand = [{ kind: 'move', from: 'Froakie', m: 1, id: 1 }];
    g.play(0, 0, { target: k.uid });
    expect([stats(k), stats(q), p.counters.used]).toEqual([[7, 9], [4, 4], 1]);
  });
  it('Croconaw grows with every 6 Moves and items', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Croconaw');
    p.counters.used = 12;
    give(g, p, 'Totodile'); g.play(0, 0);
    expect(stats(c)).toEqual([6, 6]);
  });
  it('a borrowed stat does not become permanent through an evolution', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Totodile'); put(g, p, 'Totodile');
    p.hand = [{ kind: 'move', from: 'Froakie', m: 1, id: 1 }];
    g.play(0, 0, { target: c.uid });
    give(g, p, 'Totodile'); g.checkEvolutions(p);
    const evo = g.handUnits(p)[0];
    expect(stats(evo)).toEqual([4, 4]);
    g.startTurn();
    expect(stats(evo)).toEqual([3, 3]);
  });
  it('Splash needs no target and still counts; Sea Incense gives the Moves again', () => {
    const { g, p } = newGame();
    const gy = put(g, p, 'Gyarados');
    use(g, p, 'Sea Incense');
    expect(g.play(0, 0).ok).toBe(true);
    expect([stats(gy), p.counters.used]).toEqual([[12, 10], 2]);
  });
});

describe('Grass', () => {
  it('shop buffs reach only Grass, now and later', () => {
    const { g, p } = newGame();
    setShop(p, 'Rowlet', 'Machop');
    give(g, p, 'Snivy'); g.play(0, 0);
    expect(p.shop.map(s => s!.atk)).toEqual([1, 0]);
    put(g, p, 'Shaymin');
    g.shopBuff(p, 1, 0);
    expect(p.shopBuff).toEqual([3, 1]);
  });
  it('Servine counts itself, and Treecko counts the shop', () => {
    const { g, p } = newGame();
    setShop(p, 'Rowlet', 'Treecko', 'Machop');
    give(g, p, 'Servine'); give(g, p, 'Treecko');
    g.play(0, 0);
    expect(p.shopBuff).toEqual([1, 1]);
    const t = g.handUnits(p)[0];
    g.play(0, 0);
    expect(stats(t)).toEqual([4, 4]);
  });
  it('Sceptile absorbs on Send Out and after every 2 other Grass, returning the copy', () => {
    const { g, p } = newGame();
    const total = poolTotal(g);
    give(g, p, 'Sceptile');
    const hp = (x: typeof p.shop[number]) => SHOP_CARDS.find(c => c.name === x!.card)!.hp + x!.hp;
    const bi = p.shop.reduce((b, x, j) => (hp(x) > hp(p.shop[b]) ? j : b), 0);
    const base = SHOP_CARDS.find(c => c.name === p.shop[bi]!.card)!, bonus = p.shop[bi]!;
    g.play(0, 0);
    const s = p.board[0];
    expect(p.pending.length).toBe(0);
    expect(stats(s)).toEqual([5 + base.atk + bonus.atk, 5 + base.hp + bonus.hp]);
    expect([p.shop[bi], poolTotal(g)]).toEqual([null, total]);
    const left = p.shop.filter(Boolean).length;
    g.addCard(p, 'Sunkern'); g.play(0, 0);
    expect(p.shop.filter(Boolean).length).toBe(left);
    g.addCard(p, 'Sunkern'); g.play(0, 0);
    expect(p.pending.length).toBe(0);
    expect(p.shop.filter(Boolean).length).toBe(left - 1);
  });
  it('3 Sunkern become a Sunflora with a Present', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) g.addCard(p, 'Sunkern');
    expect(p.hand.map(h => (h.kind === 'unit' ? h.unit.card : h.kind))).toEqual(['Sunflora', 'present']);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('selling Oddish\'s line improves it by the printed amount', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Machop'), a = put(g, p, 'Gloom'), b = put(g, p, 'Gloom');
    g.sell(0, a.uid); // +1/+1
    g.sell(0, b.uid); // +2/+2
    expect(stats(t)).toEqual([5, 5]);
    expect([p.counters.oddishAtk, p.counters.oddishHp]).toEqual([2, 2]);
  });
});

describe('Psychic', () => {
  it('an outlet discards once a turn, and each Abra makes the next stronger', () => {
    const { g, p } = newGame();
    const s = put(g, p, 'Spoink'), r = put(g, p, 'Ralts');
    give(g, p, 'Abra'); give(g, p, 'Abra');
    expect(g.outlet(0, s.uid, 0).ok).toBe(true);
    expect([stats(s), stats(r)]).toEqual([[1 + 1 + 2, 3 + 1 + 2], [2 + 1 + 1, 3 + 1 + 1]]);
    expect(g.outletReady(p, s)).toBe(false);
    expect(g.outlet(0, s.uid, 0).ok).toBe(false);
    g.startTurn();
    g.outlet(0, s.uid, 0);
    expect(stats(r)).toEqual([4 + 2 + 1, 5 + 2 + 1]);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Mewtwo repeats the Teleport, and Espeon takes the stats', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Mewtwo'), e = put(g, p, 'Espeon');
    give(g, p, 'Abra');
    g.outlet(0, m.uid, 0);
    expect([stats(m), stats(e)]).toEqual([[10, 8], [4 + 2 + 1, 6 + 2 + 3]]);
    expect(p.counters.abraDiscarded).toBe(1);
  });
  it('any card can be discarded, and it counts for the turn', () => {
    const { g, p } = newGame();
    const md = put(g, p, 'Medicham');
    p.hand = [{ kind: 'move', from: 'Froakie', m: 1, id: 1 }];
    g.outlet(0, md.uid, 0);
    expect([p.hand.map(h => h.kind), p.turn.discards]).toEqual([['gem', 'gem', 'gem'], 1]);
  });
  it('Alakazam gets an Abra on Send Out and each turn', () => {
    const { g, p } = newGame();
    give(g, p, 'Alakazam'); g.play(0, 0);
    g.startTurn();
    expect(held(g, p, 'Abra')).toBe(2);
  });
});

describe('Fighting', () => {
  it('Gem value adds up by stat', () => {
    const { g, p } = newGame();
    for (const n of ['Timburr', 'Conkeldurr']) { give(g, p, n); g.play(0, 0); }
    const m = put(g, p, 'Machop');
    p.hand = [{ kind: 'gem', id: 1 }];
    g.play(0, 0, { target: m.uid });
    expect(stats(m)).toEqual([2 + 2, 2 + 3]);
  });
  it('Terrakion uses a permanent Gem on everyone, and Lucario passes his on', () => {
    const { g, p } = newGame();
    const t = put(g, p, 'Terrakion'), l = put(g, p, 'Lucario');
    g.runTrigger(p, t, 'rest');
    expect([stats(t), stats(l)]).toEqual([[7, 9], [4, 5]]);
  });
  it('Black Belt teaches a Gem Strike', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Riolu');
    use(g, p, 'Black Belt', m);
    expect(m.taught).toEqual(['strike-gem']);
  });
});

describe('Dark', () => {
  it('lasting buffs reach board, hand, shop and new cards, once through an evolution', () => {
    const { g, p } = newGame();
    const z = give(g, p, 'Zubat');
    setShop(p, 'Purrloin', 'Machop');
    g.applyDarkBuff(p, 1, 2);
    expect([stats(z), p.shop.map(s => s!.atk)]).toEqual([[3, 4], [1, 0]]);
    g.addCard(p, 'Zubat'); g.addCard(p, 'Zubat');
    expect(stats(g.handUnits(p)[0])).toEqual([4 + 1, 2 + 2]);
  });
  it('Black Sludge faints a Pokémon for good, Aftermath and Darkrai included', () => {
    const { g, p } = newGame();
    const c = put(g, p, 'Crobat'), d = put(g, p, 'Darkrai');
    use(g, p, 'Black Sludge', c);
    expect(p.board).toEqual([d]);
    expect(stats(d)).toEqual([6 + 2 + 1 + 3, 6 + 3]);
  });
  it('tokens only appear in combat', () => {
    const { g, p } = newGame();
    const x = put(g, p, 'Gastly');
    use(g, p, 'Black Glasses', x);
    expect(p.board.length).toBe(1);
  });
});

describe('Dragon', () => {
  it('extra item stats apply once per Pokémon affected; Gems and Moves get none', () => {
    const { g, p } = newGame();
    for (const n of ['Axew', 'Haxorus']) { give(g, p, n); g.play(0, 0); }
    expect(p.itemBonus).toEqual([2, 1]);
    const [a, h] = p.board;
    use(g, p, 'Exp. Share');
    expect([stats(a), stats(h)]).toEqual([[4 + 3, 3 + 2], [6 + 3, 4 + 2]]);
    p.hand = [{ kind: 'gem', id: 1 }];
    g.play(0, 0, { target: a.uid });
    expect(stats(a)).toEqual([8, 6]);
  });
  it('Druddigon doubles items used on it, and Dratini counts each item once', () => {
    const { g, p } = newGame();
    const d = put(g, p, 'Druddigon'), t = put(g, p, 'Dratini');
    put(g, p, 'Porygon-Z');
    p.itemBonus = [1, 0];
    use(g, p, 'Potion', d); // (1+1 / 2) doubled, twice
    expect(stats(d)).toEqual([4 + 8, 7 + 8]);
    expect(stats(t)).toEqual([3, 5]);
  });
  it('random shop items are usable ones: your badge, neutral or a type on your board', () => {
    const { g, p } = newGame();
    put(g, p, 'Gible');
    p.badge = 4;
    for (let i = 0; i < 20; i++) { p.hand = []; g.randomItem(p, 10); for (const h of p.hand) {
      const it = ITEMS.find(x => x.name === (h as { item: string }).item)!;
      expect(it.kind !== 'Evolution' && it.badge <= 4 && (!it.type || it.type === 'Dragon')).toBe(true);
    } }
  });
  it('X Attack ends next turn, extra stats included', () => {
    const { g, p } = newGame();
    const m = put(g, p, 'Machop');
    p.itemBonus = [1, 1];
    use(g, p, 'X Attack', m);
    expect(stats(m)).toEqual([7, 3]);
    g.startTurn();
    expect(stats(m)).toEqual([2, 2]);
  });
  it('Reshiram burns on every item', () => {
    const { g, p } = newGame();
    const r = put(g, p, 'Reshiram');
    use(g, p, 'Amulet Coin');
    expect([p.armor, stats(r)]).toEqual([5, [9, 6]]);
  });
});

describe('Normal', () => {
  it('Drampa repeats Send Out, so Porygon asks twice', () => {
    const { g, p } = newGame();
    put(g, p, 'Drampa');
    give(g, p, 'Porygon'); g.play(0, 0);
    expect(p.pending.length).toBe(2);
    g.choose(0, 0); g.choose(0, 1);
    expect(p.itemBonus).toEqual([1, 1]);
  });
  it('Porygon\'s Training counts used items and fetches an Up-Grade', () => {
    const { g, p } = newGame();
    put(g, p, 'Porygon');
    use(g, p, 'Amulet Coin'); use(g, p, 'Protein');
    expect(p.hand.some(h => h.kind === 'item' && h.item === 'Up-Grade')).toBe(true);
  });
  it('Lickilicky repeats Rest, and Persian brings 2 Poké Dolls', () => {
    const { g, p } = newGame();
    const s = put(g, p, 'Slakoth');
    put(g, p, 'Lickilicky');
    g.runTrigger(p, s, 'rest');
    expect(stats(s)).toEqual([4, 5]);
    give(g, p, 'Persian'); g.play(0, 0);
    expect(p.hand.length).toBe(2);
    g.play(0, 0, { target: s.uid });
    expect([s.hp, s.kw]).toEqual([8, ['taunt']]);
  });
  it('Regigigas doubles after 3 fights, without borrowed stats', () => {
    const { g, p } = newGame();
    const r = put(g, p, 'Regigigas');
    r.atk += 5; r.temp.atk = 5;
    for (let i = 0; i < 3; i++) g.emit(p, { type: 'combatFought' });
    expect(stats(r)).toEqual([8 + 5 + 8, 16]);
  });
  it('trainer skills cost money and have a per-turn limit', () => {
    const { g, p } = newGame(1, 'Cynthia');
    p.gold = 10;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(7);
    expect(g.useSkill(0).ok).toBe(false);
  });
});

describe('every card and item', () => {
  const settle = (g: Game) => { for (let i = 0; i < 50 && g.players[0].pending.length; i++) g.choose(0, null); expect(g.players[0].pending.length).toBe(0); };
  const sane = (p: Player, what: string) => {
    for (const u of [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))]) {
      expect(Number.isFinite(u.atk) && Number.isFinite(u.hp) && u.atk >= 0 && u.hp >= 1, `${what}: ${u.card} ${u.atk}/${u.hp}`).toBe(true);
    }
    expect(p.hand.length, what).toBeLessThanOrEqual(RULES.handSize);
    expect(p.board.length, what).toBeLessThanOrEqual(RULES.boardSize);
  };
  const COMPANY = ['Porygon-Z', 'Drampa', 'Lickilicky', 'Stoutland'];
  const ready = (card: string, shiny = false) => {
    const { g, p } = newGame();
    p.badge = 6; p.armor = 500; p.gold = 50;
    g.reroll(0);
    for (const n of COMPANY) put(g, p, n);
    p.hand = [{ kind: 'gem', id: 1 }, { kind: 'unit', unit: g.newUnit('Abra') }];
    if (card) p.hand.push({ kind: 'unit', unit: g.newUnit(card, { shiny }) });
    return { g, p };
  };
  for (const shiny of [false, true]) {
    it(`works in the shop and in a fight${shiny ? ' when Shiny' : ''}`, () => {
      for (const c of CARDS) {
        const { g, p } = ready(c.name, shiny);
        const total = poolTotal(g);
        expect(g.play(0, 2).ok, c.name).toBe(true); settle(g);
        const u = p.board.find(x => x.card === c.name)!;
        for (const h of [...p.hand]) if (h.kind === 'move') { g.play(0, p.hand.indexOf(h), { target: u.uid }); settle(g); }
        if (g.outletReady(p, u)) { expect(g.outlet(0, u.uid, 0).ok, c.name).toBe(true); settle(g); }
        g.discard(p, 0); settle(g);
        g.reroll(0); settle(g);
        use(g, p, 'Exp. Share'); settle(g);
        g.recoil(p, 1); settle(g);
        for (const k of ['rest', 'anticipation', 'teleport', 'aftermath'] as const) { g.runTrigger(p, u, k); settle(g); }
        sane(p, c.name);
        const units = [u, ...COMPANY.slice(0, 3).map(n => g.newUnit(n)), g.newUnit('Gastly')];
        const foes = ['Machamp', 'Crobat', 'Pidgeot', 'Urshifu', 'Lillipup'].map(n => g.newUnit(n));
        const r = new Combat([{ ...g.side(p), units }, { units: foes, badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
        for (const f of r.frames) for (const b of f.boards) expect(b.length, c.name).toBeLessThanOrEqual(RULES.boardSize);
        expect(new Set(r.frames.at(-1)!.boards.flat().map(x => x.uid)).size).toBe(r.frames.at(-1)!.boards.flat().length);
        sane(p, c.name);
        if (p.board.includes(u)) { g.sell(0, u.uid); settle(g); }
        g.startTurn(); settle(g);
        sane(p, c.name);
        expect(poolTotal(g), c.name).toBe(total);
      }
    });
  }
  it('works for items', () => {
    for (const i of ITEMS) {
      if (i.kind === 'Evolution') continue;
      const { g, p } = ready('');
      for (const n of ['Vaporeon', 'Reshiram', 'Crobat']) put(g, p, n);
      const total = poolTotal(g), fx = ITEM_FX[i.name];
      const t = fx.target && p.board.find(u => fx.target!(g.ctx(p, u, 1), u));
      p.hand.push({ kind: 'item', item: i.name, id: 2 });
      const r = g.play(0, p.hand.length - 1, { target: t?.uid, discard: fx.discard1 ? 1 : undefined });
      // No Grass or Fighting Pokémon here for these two to go on.
      expect(r.ok, `${i.name}: ${r.error}`).toBe(!['Big Root', 'Black Belt'].includes(i.name));
      settle(g); sane(p, i.name);
      expect(p.counters.used ?? 0, i.name).toBe(r.ok ? 1 : 0);
      expect(poolTotal(g), i.name).toBe(total);
    }
  });
});

describe('the computer player', () => {
  it('uses its Moves, throws Abra to an outlet and answers Absorb', () => {
    const { g } = newGame(5);
    const p = g.players[1];
    p.shop = []; p.itemShop = []; p.gold = 0; p.board = []; p.hand = []; p.pending = [];
    const s = put(g, p, 'Spoink');
    put(g, p, 'Wailmer');
    give(g, p, 'Abra'); give(g, p, 'Froakie');
    aiTurn(g, p);
    expect([p.turn.discards, p.counters.used, p.hand.length, p.pending.length]).toEqual([1, 1, 0, 0]);
    expect(stats(s)).toEqual([4, 6]);
    setShop(p, 'Machop');
    give(g, p, 'Sceptile');
    aiTurn(g, p);
    expect(stats(p.board.find(u => u.card === 'Sceptile')!)).toEqual([7, 7]);
  });
});

describe('Maylene', () => {
  it('gets a Gem for free, once a turn', () => {
    const { g, p } = newGame(1, 'Maylene');
    expect(g.useSkill(0).ok).toBe(true);
    expect([p.hand.map(h => h.kind), p.gold]).toEqual([['gem'], 3]);
    expect(g.useSkill(0).ok).toBe(false);
  });
});

describe('Flannery', () => {
  it('gets a random Fire Pokémon at the start of each turn from turn 4', () => {
    const { g, p } = newGame(1, 'Flannery');
    for (let t = 2; t <= 3; t++) g.startTurn();
    expect(p.hand.length).toBe(0);
    g.startTurn();
    g.startTurn();
    const got = g.handUnits(p).map(u => SHOP_CARDS.find(c => c.name === u.card)!);
    expect(got.length).toBe(2);
    expect(got.every(c => c.types.includes('Fire') && c.badge <= p.badge)).toBe(true);
    expect(poolTotal(g)).toBe(INITIAL);
  });
});

describe('Nemona', () => {
  it('Copycat costs 1 and replaces the shop with plain copies from the last opponent, using the pool', () => {
    const { g, p } = newGame(1, 'Nemona');
    p.gold = 5;
    expect(g.useSkill(0).ok).toBe(false); // nothing to copy yet
    p.lastOpponentBoard = ['Machop', 'Charmander', 'Mega Gengar', 'Machop'];
    g.refreshShop(p);
    expect(p.itemShop.length).toBeGreaterThan(0);
    const total = poolTotal(g);
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.gold).toBe(4);
    const names = p.shop.map(s => s!.card);
    expect(names.sort()).toEqual(['Charmander', 'Machop', 'Machop']);
    expect(p.shop.every(s => s && !s.frozen)).toBe(true);
    expect(p.itemShop.filter(Boolean)).toEqual([]);
    expect(poolTotal(g)).toBe(total);
    expect(g.useSkill(0).ok).toBe(false); // once a turn
  });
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

describe('Nessa', () => {
  it("triggers a friendly Rest for free, once per turn", () => {
    const { g, p } = newGame(1, 'Nessa');
    give(g, p, 'Magikarp'); g.play(0, 0);
    expect(g.skillInfo(p).usable).toBe(false);
    give(g, p, 'Slakoth'); g.play(0, p.hand.findIndex(h => h.kind === 'unit'));
    const toto = p.board.find(u => u.card === 'Slakoth')!;
    const atk = toto.atk, gold = p.gold;
    expect(g.useSkill(0, toto.uid).ok).toBe(true);
    expect([toto.atk, p.gold]).toEqual([atk + 1, gold]);
    expect(g.useSkill(0, toto.uid).ok).toBe(false);
  });
});

describe('Erika', () => {
  it('Overgrowth gives a Sunkern for every 3 Grass Pokémon bought', () => {
    const { g, p } = newGame(1, 'Erika');
    p.gold = 99;
    const buy = (name: string) => { p.shop[0] = { card: name, atk: 0, hp: 0, frozen: false, id: 9000 + p.hand.length }; expect(g.buy(0, 0).ok).toBe(true); };
    const sunkern = () => g.handUnits(p).filter(u => u.card === 'Sunkern').length;
    for (const n of ['Snivy', 'Treecko', 'Machop']) buy(n); // Machop doesn't count
    expect([g.overgrowth(p), sunkern()]).toEqual([2, 0]);
    buy('Tropius');
    expect([g.overgrowth(p), sunkern()]).toEqual([0, 1]);
    for (const n of ['Rowlet', 'Dartrix', 'Servine']) buy(n);
    expect(sunkern()).toBe(2);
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
    expect([...g.handUnits(p), ...p.board].some(u => u.card === SHOP_CARDS.find(x => x.name === name)!.evolutions[0].to)).toBe(true);
  });
});

describe('Sabrina', () => {
  it('discards a card for a random Psychic Pokémon', () => {
    const { g, p } = newGame(1, 'Sabrina');
    expect(p.pending.length).toBe(0);
    expect(g.useSkill(0).ok).toBe(false);
    give(g, p, 'Charmander');
    expect(g.useSkill(0).ok).toBe(false);
    expect(g.useSkill(0, undefined, 0).ok).toBe(true);
    const got = g.handUnits(p).map(u => SHOP_CARDS.find(c => c.name === u.card)!);
    expect(got.length).toBe(1);
    expect(got[0].types.includes('Psychic') && got[0].badge <= p.badge).toBe(true);
    expect([p.gold, poolTotal(g)]).toEqual([2, INITIAL]);
  });
});

// These play whole games between computer players, so they only run when asked to: AI_GAMES=1 npm test
describe.runIf(process.env.AI_GAMES)('full games', () => {
  it('replays exactly from a seed', () => {
    const a = playAiGame(new Game({ seed: 77, humans: 0 }));
    const b = playAiGame(new Game({ seed: 77, humans: 0 }));
    expect(a.players.map(p => [p.placement, p.hp, p.board.map(u => u.card + u.atk)])).toEqual(b.players.map(p => [p.placement, p.hp, p.board.map(u => u.card + u.atk)]));
  });
  it('runs 20 AI games to a winner, conserving pool copies', () => {
    for (let s = 1; s <= 20; s++) {
      const g = playAiGame(new Game({ seed: s, humans: 0 }));
      expect(g.phase).toBe('over');
      expect(g.players.filter(p => p.placement === 1).length).toBe(1);
      expect(new Set(g.players.map(p => p.placement)).size).toBe(8);
      expect(poolTotal(g)).toBe(INITIAL);
      expect(g.turn).toBeGreaterThan(8);
    }
  });
});

describe('Boxed cards', () => {
  const boxed = () => {
    const { g, p } = newGame();
    const name = 'Charmander';
    give(g, p, name);
    (p.hand[0] as { boxed?: number }).boxed = 4;
    return { g, p, name };
  };
  it('takes a hand slot at once, but cannot be played or discarded', () => {
    const { g, p, name } = boxed();
    expect(p.hand).toMatchObject([{ kind: 'unit', unit: { card: name }, boxed: 4 }]);
    expect(g.play(0, 0).ok).toBe(false);
    expect(g.canDiscard(p, 0)).toBe(false);
    expect(p.board.length).toBe(0);
  });
  it('does not count toward a triple until it opens', () => {
    const { g, p, name } = boxed();
    give(g, p, name); give(g, p, name);
    g.checkEvolutions(p);
    expect(p.hand.length).toBe(3);
    delete (p.hand[0] as { boxed?: number }).boxed;
    g.checkEvolutions(p);
    expect(p.stats.triples).toBe(1);
  });
  it('opens at the start of turn 4', () => {
    const { g, p, name } = boxed();
    p.hp = 1000;
    for (let t = 2; t <= 4; t++) {
      expect(g.isBoxed(p.hand[0])).toBe(true);
      g.endTurn();
      expect(g.turn).toBe(t);
    }
    expect(g.isBoxed(p.hand[0])).toBe(false);
    expect(g.play(0, 0).ok).toBe(true);
    expect(p.board.map(u => u.card)).toContain(name);
  });
});

describe('damage cap (GDD §6.1)', () => {
  it('is 5, then 10 from turn 4 and 15 from turn 8, until the top 4', () => {
    const caps = (left: number) => [1, 3, 4, 7, 8, 20].map(t => RULES.damageCap(t, left));
    expect(caps(8)).toEqual([5, 5, 10, 10, 15, 15]);
    expect(caps(5)).toEqual(caps(8));
    expect(caps(4)).toEqual(Array(6).fill(Infinity));
  });
  it.each([[1, 8, 5], [3, 8, 5], [4, 8, 10], [7, 8, 10], [8, 8, 15], [12, 6, 15], [12, 4, 48], [2, 4, 48]])(
    'on turn %i with %i players left, a 48-damage win deals %i', (turn, left, dealt) => {
      const { g, p } = newGame();
      g.turn = turn;
      g.players.forEach((q, i) => { q.board = []; q.hp = 1000; q.armor = 0; q.alive = i < left; });
      p.badge = 6;
      p.board = SHOP_CARDS.filter(c => c.badge === 6).slice(0, 7).map(c => g.newUnit(c.name)); // All different, so none evolve.
      const fight = g.endTurn().find(x => x.a === 0 || x.b === 0)!;
      expect(fight.result.damage).toBe(48);
      expect(fight.damage).toBe(dealt);
      expect(g.players[fight.damageTo!].hp).toBe(1000 - dealt);
    });
});

describe('fight history', () => {
  it('keeps each player\'s last 5 combats, seen from their own side', () => {
    const { g } = newGame(3);
    g.players.forEach((p, i) => { p.hp = 1000; p.board = [g.newUnit(i % 2 ? 'Slakoth' : 'Machop', { bonus: [i, i] })]; });
    let last = g.endTurn();
    for (let i = 0; i < 6; i++) last = g.endTurn();
    for (const p of g.alive()) {
      expect(p.fights.map(f => f.turn)).toEqual([3, 4, 5, 6, 7]);
    }
    for (const pr of last) {
      const a = g.players[pr.a].fights.at(-1)!;
      expect(a.result).toBe(pr.result.winner === null ? 'drew' : pr.result.winner === 0 ? 'won' : 'lost');
      if (pr.b === 'ghost') continue;
      const b = g.players[pr.b].fights.at(-1)!;
      expect(b.opponent).toBe(g.players[pr.a].name);
      expect(b.result).toBe(a.result === 'drew' ? 'drew' : a.result === 'won' ? 'lost' : 'won');
      expect(b.damage).toBe(a.damage);
    }
  });
});

describe('AI turns as a turn opens', () => {
  it('fills the AI boards before End turn, and does not let them move twice', () => {
    const { g } = newGame(3);
    g.playAI(aiTurn);
    const others = g.players.slice(1);
    expect(others.every(p => p.board.length > 0)).toBe(true);
    const before = others.map(p => [p.gold, p.board.map(u => u.uid)]);
    let calls = 0;
    g.playAI(() => { calls++; });
    g.endTurn(() => { calls++; });
    expect(calls).toBe(0);
    expect(others.map(p => p.board.map(u => u.uid))).toEqual(before.map(b => b[1]));
    g.playAI(() => { calls++; });
    expect(calls).toBe(g.alive().length - 1);
  });
});
