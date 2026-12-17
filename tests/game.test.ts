import { describe, expect, it } from 'vitest';
import { Game } from '../src/core/game';
import { aiPickTrainer, aiTurn, playAiGame } from '../src/core/ai';
import { RULES, SHOP_CARDS } from '../src/core/data';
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
      g.endTurn(aiTurn);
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
    g.endTurn(aiTurn);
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
    expect(evo.atk).toBe(5 + 2);
    expect(evo.copies).toEqual({ Charmander: 3 });
    expect(p.pending.length).toBe(0);
    expect(p.hand.map(h => h.kind)).toEqual(['unit', 'present']);
  });
  it('keeps a Present until it is played, at the badge it was earned for', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    p.badge = 4;
    g.endTurn(aiTurn);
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
});

describe('card mechanics in the recruit phase', () => {
  it('Absorb takes a shop Pokémon\'s current stats and returns it to the pool', () => {
    const { g, p } = newGame();
    const total = poolTotal(g);
    const f = give(g, p, 'Froakie');
    const s = p.shop[1]!;
    const want = [f.atk + SHOP_CARDS.find(c => c.name === s.card)!.atk + s.atk, f.hp + SHOP_CARDS.find(c => c.name === s.card)!.hp + s.hp];
    g.play(0, 0, { shopSlot: 1 });
    expect([p.board[0].atk, p.board[0].hp]).toEqual(want);
    expect(p.shop[1]).toBeNull();
    expect(poolTotal(g)).toBe(total);
  });
  it('shop buffs apply to the current shop and future shops', () => {
    const { g, p } = newGame();
    give(g, p, 'Snivy');
    g.play(0, 0);
    expect(p.shop.every(s => !s || (s.atk === 1 && s.hp === 1))).toBe(true);
    p.gold = 5;
    g.reroll(0);
    expect(p.shop.every(s => !s || (s.atk === 1 && s.hp === 1))).toBe(true);
  });
  it('Recoil hits armor first and a lethal Recoil eliminates instantly', () => {
    const { g, p } = newGame();
    p.armor = 0; p.hp = 2;
    give(g, p, 'Cinderace');
    g.play(0, 0);
    expect(p.hp).toBe(0);
    expect(p.alive).toBe(false);
    expect(p.placement).toBe(8);
    expect(p.shop.length).toBe(0);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('a lethal Vulpix reroll does not refill the shop', () => {
    const { g, p } = newGame();
    give(g, p, 'Vulpix'); g.play(0, 0);
    p.armor = 0; p.hp = 1;
    g.reroll(0);
    expect(p.alive).toBe(false);
    expect(p.shop.length).toBe(0);
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('Torkoal makes the first Recoil each turn free but it still counts', () => {
    const { g, p } = newGame();
    give(g, p, 'Torkoal'); g.play(0, 0);
    give(g, p, 'Scorbunny'); g.play(0, 0);
    const hp = p.hp + p.armor;
    give(g, p, 'Chimchar'); g.play(0, 0);
    expect(p.hp + p.armor).toBe(hp);
    expect(p.board.find(u => u.card === 'Scorbunny')!.atk).toBe(4);
  });
  it('Vulpix pays the first reroll with Recoil', () => {
    const { g, p } = newGame();
    give(g, p, 'Vulpix'); g.play(0, 0);
    const gold = p.gold, armor = p.armor;
    g.reroll(0);
    expect(p.gold).toBe(gold);
    expect(p.armor).toBe(armor - 1);
  });
  it('Training completes once and pays its reward', () => {
    const { g, p } = newGame();
    give(g, p, 'Lillipup'); g.play(0, 0);
    p.gold = 99;
    for (let i = 0; i < 6; i++) { if (!p.shop.some(Boolean)) g.reroll(0); const idx = p.shop.findIndex(Boolean); g.buy(0, idx); }
    const l = p.board.find(u => u.card === 'Lillipup')!;
    expect(l.done.lillipup).toBe(true);
    expect([l.atk, l.hp]).toEqual([5, 6]);
  });
  it('Teleport triggers on discard, and the Abra counter grows', () => {
    const { g, p } = newGame();
    give(g, p, 'Ralts'); g.play(0, 0);
    give(g, p, 'Abra');
    give(g, p, 'Spoink');
    g.play(0, 1, { discard: 0 });
    const ralts = p.board.find(u => u.card === 'Ralts')!;
    const spoink = p.board.find(u => u.card === 'Spoink')!;
    expect(ralts.atk + spoink.atk).toBe(2 + 2 + 2 + 2); // Spoink +2/+2, Abra +2/+2 on a Psychic
    expect(p.counters.abraDiscarded).toBe(1);
  });
  it('Gems give +1/+1 plus the Gem bonus, doubled for Fighting with Conkeldurr', () => {
    const { g, p } = newGame();
    give(g, p, 'Conkeldurr'); g.play(0, 0);
    give(g, p, 'Machop'); g.play(0, 0);
    p.gemBonus = [1, 1];
    p.hand.push({ kind: 'gem', id: 1 });
    g.play(0, 0, { target: p.board[1].uid });
    expect([p.board[1].atk, p.board[1].hp]).toEqual([2 + 4, 3 + 4]);
  });
  it('Umbreon\'s buff reaches Dark Pokémon in the hand and in future shops', () => {
    const { g, p } = newGame();
    const zub = give(g, p, 'Zubat');
    g.applyDarkBuff(p, 1, 2);
    expect([zub.atk, zub.hp]).toEqual([3, 4]);
    expect(p.darkBuff).toEqual([1, 2]);
  });
  it('trainer powers cost gold and have a per-turn limit', () => {
    const { g, p } = newGame(1, 'Cynthia');
    p.gold = 10;
    expect(g.usePower(0).ok).toBe(true);
    expect(p.gold).toBe(7);
    expect(g.usePower(0).ok).toBe(false);
  });
});

describe('Maylene', () => {
  it('costs nothing, once a turn, and the bonus grows each turn, doubled for Fighting', () => {
    const { g, p } = newGame(1, 'Maylene');
    const flame = give(g, p, 'Charmander'), mach = give(g, p, 'Machop'); g.play(0, 0); g.play(0, 0);
    p.gold = 5;
    const [fa, fh, ma, mh] = [flame.atk, flame.hp, mach.atk, mach.hp];
    expect(g.usePower(0, flame.uid).ok).toBe(true);
    expect([flame.atk, flame.hp]).toEqual([fa + 1, fh + 1]);
    expect(p.gold).toBe(5);
    expect(g.usePower(0, mach.uid).ok).toBe(false);
    for (let t = 0; t < 3; t++) g.startTurn(); // turn 4
    expect(g.usePower(0, mach.uid).ok).toBe(true);
    expect([mach.atk, mach.hp]).toEqual([ma + 8, mh + 8]);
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
    expect(g.usePower(0).ok).toBe(false); // nothing to copy yet
    p.lastOpponentBoard = ['Machop', 'Charmander', 'Mega Gengar', 'Machop'];
    g.refreshShop(p);
    expect(p.itemShop.length).toBeGreaterThan(0);
    const total = poolTotal(g);
    expect(g.usePower(0).ok).toBe(true);
    expect(p.gold).toBe(4);
    const names = p.shop.map(s => s!.card);
    expect(names.sort()).toEqual(['Charmander', 'Machop', 'Machop']);
    expect(p.shop.every(s => s && !s.frozen)).toBe(true);
    expect(p.itemShop.filter(Boolean)).toEqual([]);
    expect(poolTotal(g)).toBe(total);
    expect(g.usePower(0).ok).toBe(false); // once a turn
  });
  it('Copycat ignores your badge and fills only as many slots as fit', () => {
    const { g, p } = newGame(1, 'Nemona');
    p.gold = 5;
    p.lastOpponentBoard = ['Machop', 'Charmander', 'Riolu', 'Mankey', 'Machoke', 'Zubat', 'Machamp'];
    expect(p.badge).toBe(1);
    expect(g.usePower(0).ok).toBe(true);
    expect(p.shop.length).toBe(g.shopSize(p));
    p.lastOpponentBoard = ['Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp', 'Machamp'];
    p.powerUses = 0;
    expect(g.usePower(0).ok).toBe(true);
    expect(p.shop.every(s => s?.card === 'Machamp')).toBe(true);
  });
});

describe('Nessa', () => {
  it("triggers a friendly Rest for free, once per turn", () => {
    const { g, p } = newGame(1, 'Nessa');
    give(g, p, 'Magikarp'); g.play(0, 0);
    expect(g.powerInfo(p).usable).toBe(false);
    give(g, p, 'Totodile'); g.play(0, 0);
    const toto = p.board.find(u => u.card === 'Totodile')!;
    const atk = toto.atk, gold = p.gold;
    expect(g.usePower(0, toto.uid).ok).toBe(true);
    expect([toto.atk, p.gold]).toEqual([atk + 1, gold]);
    expect(g.usePower(0, toto.uid).ok).toBe(false);
  });
});

describe('Erika', () => {
  it('Overgrowth turns on after 5 Grass Pokémon are bought and makes Send Out trigger an extra time', () => {
    const { g, p } = newGame(1, 'Erika');
    expect(g.powerInfo(p).usable).toBe(false);
    p.gold = 99;
    const buy = (name: string) => { p.shop[0] = { card: name, atk: 0, hp: 0, frozen: false, id: 9000 + p.hand.length }; expect(g.buy(0, 0).ok).toBe(true); };
    const playSnivy = () => expect(g.play(0, p.hand.findIndex(h => h.kind === 'unit' && h.unit.card === 'Snivy')).ok).toBe(true);
    for (const n of ['Snivy', 'Treecko', 'Tropius', 'Grovyle']) buy(n);
    buy('Machop'); // not Grass: it doesn't count
    expect(g.overgrowth(p)).toEqual({ bought: 4, active: false });
    playSnivy();
    expect(p.shopBuff).toEqual([1, 1]);
    buy('Leafeon');
    expect(g.overgrowth(p)).toEqual({ bought: 5, active: true });
    buy('Snivy');
    const shown: [string, number][] = [];
    g.onTrigger = (_, u, kind, times) => { shown.push([`${u.card} ${kind}`, times]); };
    playSnivy();
    expect(p.shopBuff).toEqual([3, 3]);
    expect(shown).toEqual([['Snivy sendOut', 2]]);
  });
  it("doesn't count Grass for other trainers", () => {
    const { g, p } = newGame(1, 'Cynthia');
    p.gold = 9;
    p.shop[0] = { card: 'Snivy', atk: 0, hp: 0, frozen: false, id: 9001 };
    g.buy(0, 0);
    expect(g.overgrowth(p)).toEqual({ bought: 0, active: false });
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
    expect(g.usePower(0).ok).toBe(false);
    give(g, p, 'Charmander');
    expect(g.usePower(0).ok).toBe(false);
    expect(g.usePower(0, undefined, 0).ok).toBe(true);
    const got = g.handUnits(p).map(u => SHOP_CARDS.find(c => c.name === u.card)!);
    expect(got.length).toBe(1);
    expect(got[0].types.includes('Psychic') && got[0].badge <= p.badge).toBe(true);
    expect([p.gold, poolTotal(g)]).toEqual([2, INITIAL]);
  });
});

describe('full games', () => {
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

describe('fight history', () => {
  it('keeps each player\'s last 5 combats, seen from their own side', () => {
    const { g } = newGame(3);
    let last = g.endTurn(aiTurn);
    for (let i = 0; i < 6; i++) last = g.endTurn(aiTurn);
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
