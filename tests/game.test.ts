/** Core rules: setup and economy, evolution, every card and item, the computer player, the Mart phase, Boxed cards and the damage cap. */
import { describe, expect, it } from 'vitest';
import { aiPickTrainer, aiTurn } from '../src/core/ai';
import { Combat } from '../src/core/combat';
import { CARDS, ITEMS, RULES, SHOP_CARDS, card, isCard } from '../src/core/data';
import { CARD_FX, CHOOSE_ONE_ITEMS, ITEM_FX } from '../src/core/effects';
import { Game } from '../src/core/game';
import { lastingEffects } from '../src/core/lasting';
import type { Player, Unit } from '../src/core/types';
import { unitKeywords } from '../src/core/units';
import { GEM, itemRemote } from '../src/ui/sprites';
import { OLD_FIVE, INITIAL, LOBBY_CARDS, give, newGame, poolTotal, put, settle, stats, use } from './helpers';

describe('setup and economy (GDD §3)', () => {
  it('fills the pool from every Mart card, and keeps every copy', () => {
    const { g } = newGame();
    expect(INITIAL).toBe(LOBBY_CARDS.reduce((s, c) => s + RULES.copies[c.badge - 1], 0));
    expect(poolTotal(g)).toBe(INITIAL);
  });
  it('starts with 3 gold, 3 shop slots, 1 item slot and 30 HP plus armor', () => {
    const { g, p } = newGame();
    expect(g.turn).toBe(1);
    expect(p.gold).toBe(3);
    expect(p.shop.length).toBe(3);
    expect(p.itemShop.length).toBe(1);
    expect(p.hp).toBe(30);
    expect(p.armor).toBe(17); // Cynthia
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
  it('grows the bots\' money by 2 a turn from turn 5 in hard mode, to a cap of 24, and leaves yours alone', () => {
    const money = (hard?: boolean) => {
      const g = new Game({ seed: 1, humans: 1, hard }), [you, bot] = g.players;
      return [4, 5, 6, 12, 13, 14, 20].map(turn => { g.turn = turn; return [g.moneyMax(you), g.moneyMax(bot)]; });
    };
    expect(money(true)).toEqual([[6, 6], [7, 8], [8, 10], [12, 22], [12, 24], [12, 24], [12, 24]]);
    expect(money()).toEqual([[6, 6], [7, 7], [8, 8], [12, 12], [12, 12], [12, 12], [12, 12]]);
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
    p.shop = [{ card: 'Charmander', atk: 0, hp: 0, frozen: false, id: 900 }]; // A card whose Debut or sale changes nothing here.
    const slot = 0;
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
  it('refills the slots bought from a frozen shop, and keeps the rest', () => {
    const { g, p } = newGame();
    const names = p.shop.map(s => s!.card);
    g.freeze(0);
    expect(g.buy(0, 1).ok).toBe(true);
    expect(p.shop[1]).toBeNull();
    g.endTurn();
    expect(p.shop[0]?.card).toBe(names[0]);
    expect(p.shop[2]?.card).toBe(names[2]);
    expect(p.shop[1]).not.toBeNull();
    expect(p.shop.every(s => s && !s.frozen)).toBe(true);
  });
});

describe('evolution (GDD §8)', () => {
  it('gives every player a different trainer, with bots picking after you and named after theirs', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = new Game({ seed, humans: 1, humanName: 'Ana' });
      expect(new Set(g.offers[0]).size).toBe(6);
      const mine = g.offers[0][5];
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

  it('keeps a Present until it is played, at the badge it was earned for', () => {
    const { g, p } = newGame();
    for (let i = 0; i < 3; i++) give(g, p, 'Charmander');
    g.checkEvolutions(p);
    settle(g);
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
  it('Rare Candy turns a Pokémon into one of the next badge, keeping its stats', () => {
    const { g, p } = newGame();
    give(g, p, 'Machop');
    g.play(0, 0);
    p.board[0].atk = 9; p.board[0].hp = 9;
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(card(p.board[0].card).badge).toBe(card('Machop').badge + 1);
    expect(stats(p.board[0])).toEqual([9, 9]);
    expect(p.hand.length).toBe(0);
    expect(p.pending.length).toBe(0);
  });
  it('Rare Candy turns a Badge 6 Pokémon into a different Badge 6 one', () => {
    const { g, p } = newGame();
    const top = g.lobbyCards().find(n => card(n).badge === 6 && n !== 'Oranguru')!; // Oranguru repeats the item, so it could turn back into itself.
    give(g, p, top);
    g.play(0, 0);
    p.hand.push({ kind: 'item', item: 'Rare Candy', id: 998 });
    expect(g.play(0, 0, { target: p.board[0].uid }).ok).toBe(true);
    expect(card(p.board[0].card).badge).toBe(6);
    expect(p.board[0].card).not.toBe(top);
    expect(poolTotal(g)).toBe(INITIAL);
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
    expect(seen[0].to.card).not.toBe('Machop');
    expect(seen[0]).toMatchObject({ from: [before], item: 'Rare Candy', to: p.board[0] });
  });
});

describe('every card and item', () => {
  const settleAll = (g: Game) => { for (let i = 0; i < 50 && g.players[0].pending.length; i++) g.choose(0, null); expect(g.players[0].pending.length).toBe(0); };
  const sane = (p: Player, what: string) => {
    for (const u of [...p.board, ...p.hand.flatMap(h => (h.kind === 'unit' ? [h.unit] : []))]) {
      expect(Number.isFinite(u.atk) && Number.isFinite(u.hp) && u.atk >= 0 && u.hp >= 1, `${what}: ${u.card} ${u.atk}/${u.hp}`).toBe(true);
    }
    expect(p.hand.length, what).toBeLessThanOrEqual(RULES.handSize);
    expect(p.board.length, what).toBeLessThanOrEqual(RULES.boardSize);
  };
  const COMPANY = ['Oranguru', 'Terapagos', 'Castform', 'Ditto'];
  const ready = (card: string, shiny = false) => {
    const { g, p } = newGame();
    p.badge = 6; p.armor = 500; p.gold = 50;
    g.reroll(0);
    for (const n of COMPANY) put(g, p, n);
    p.hand = [{ kind: 'gem', id: 1 }, { kind: 'unit', unit: g.newUnit('Sunkern') }];
    if (card) p.hand.push({ kind: 'unit', unit: g.newUnit(card, { shiny }) });
    return { g, p };
  };
  for (const shiny of [false, true]) {
    it(`works in the shop and in a fight${shiny ? ' when Shiny' : ''}`, () => {
      for (const c of CARDS) {
        const { g, p } = ready(c.name, shiny);
        const total = poolTotal(g);
        expect(g.play(0, 2).ok, c.name).toBe(true); settleAll(g);
        const u = p.board.find(x => x.card === c.name)!;
        for (const h of [...p.hand]) if (h.kind === 'move') { g.play(0, p.hand.indexOf(h), { target: u.uid }); settleAll(g); }
        g.discard(p, 0); settleAll(g);
        g.reroll(0); settleAll(g);
        use(g, p, 'Exp. Share'); settleAll(g);
        g.recoil(p, 1); settleAll(g);
        for (const k of ['rest', 'anticipation', 'aftermath'] as const) { g.runTrigger(p, u, k); settleAll(g); }
        sane(p, c.name);
        const units = [u, ...COMPANY.slice(0, 3).map(n => g.newUnit(n)), g.newUnit('Houndour')];
        const foes = ['Machamp', 'Honchkrow', 'Kangaskhan', 'Annihilape', 'Gengar'].map(n => g.newUnit(n));
        const r = new Combat([{ ...g.side(p), units }, { units: foes, badge: 6, owner: null, gemBonus: [0, 0], name: 'foe' }], g.rng, { record: true }).run();
        for (const f of r.frames) for (const b of f.boards) expect(b.length, c.name).toBeLessThanOrEqual(RULES.boardSize);
        expect(new Set(r.frames.at(-1)!.boards.flat().map(x => x.uid)).size).toBe(r.frames.at(-1)!.boards.flat().length);
        sane(p, c.name);
        if (p.board.includes(u)) { g.sell(0, u.uid); settleAll(g); }
        g.startTurn(); settleAll(g);
        sane(p, c.name);
        expect(poolTotal(g), c.name).toBe(total);
      }
    });
  }
});

describe('the computer player', () => {
  it('uses its TMs and Gems and answers questions', () => {
    const { g } = newGame(5, 'Cynthia', OLD_FIVE, 'Lyra');
    const p = g.players[1];
    p.shop = []; p.itemShop = []; p.gold = 0; p.board = []; p.hand = []; p.pending = [];
    put(g, p, 'Wailmer');
    give(g, p, 'Froakie'); give(g, p, 'Mankey');
    aiTurn(g, p);
    expect(p.pending.length).toBe(0);
    expect(p.hand.filter(h => h.kind === 'move' || h.kind === 'gem').length).toBe(0);
    expect(p.counters.used).toBeGreaterThan(0);
  });
  it("Cynthia's AI takes Amulet Coin first on turns 1, 2 and 3", () => {
    const { g } = newGame(5, 'Cynthia', OLD_FIVE, 'Lyra');
    const p = g.players[1];
    p.skill = 'Cynthia';
    for (let t = 1; t <= 3; t++) {
      expect(g.turn).toBe(t);
      aiTurn(g, p);
      expect(p.maxGoldBonus, `turn ${t}`).toBe(t);
      g.endTurn(aiTurn);
      if (!p.alive) break;
    }
  });
  it('knocks out only Sturdy Pokémon outside combat (Spiritomb, Spell Tag, Agatha)', () => {
    const { g } = newGame(5, 'Cynthia', OLD_FIVE, 'Lyra');
    const p = g.players[1];
    p.skill = 'Cynthia'; // A skill that leaves the field alone (Lyra would copy the Rattata).
    const bare = () => { p.shop = []; p.itemShop = []; p.gold = 0; p.pending = []; };
    // Spiritomb waits while its only target would be gone for good…
    bare(); p.board = []; p.hand = [];
    const rattata = put(g, p, 'Alolan Rattata');
    give(g, p, 'Spiritomb');
    aiTurn(g, p);
    expect(p.board.map(u => u.card)).toEqual(['Alolan Rattata']);
    expect(p.board[0]).toBe(rattata);
    // …and knocks out a Sturdy one, which comes back.
    bare(); const gastly = put(g, p, 'Gastly');
    aiTurn(g, p);
    expect(p.board.some(u => u.card === 'Spiritomb')).toBe(true);
    expect(p.board).toContain(gastly);
    expect(p.board).toContain(rattata);
    // A Spell Tag find waits a turn, unless it has Sturdy.
    bare(); p.board = []; p.hand = [];
    give(g, p, 'Absol').prog.doomed = g.turn;
    aiTurn(g, p);
    expect(p.board.length).toBe(0);
    expect(g.handUnits(p).map(u => u.card)).toEqual(['Absol']);
    // Agatha's skill skips a Pokémon without Sturdy.
    bare(); p.hand = []; p.board = [];
    put(g, p, 'Alolan Rattata');
    p.skill = 'Agatha'; p.badge = 6; p.gold = 1;
    aiTurn(g, p);
    expect(p.board.map(u => u.card)).toEqual(['Alolan Rattata']);
  });
  it('endless mode: at the end of every turn the rivals\' fields grow by 1.5x, rounded down', () => {
    const { g, p } = newGame();
    const [, a, b, ...rest] = g.players;
    p.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    p.hp = 17; p.armor = 0;
    for (const q of rest) g.recoil(q, 99);
    for (const q of [a, b]) { q.board = []; q.hp = 1; q.armor = 0; }
    for (let i = 0; i < 6 && g.phase !== 'over'; i++) g.endTurn();
    expect(g.keepGoing(0).ok).toBe(true);
    const mine = p.board[0], theirs = a.board[0] ?? g.newUnit('Sunkern');
    a.board = [theirs]; b.board = [];
    theirs.atk = 200; theirs.hp = 200;
    const [pa, ph] = [mine.atk, mine.hp];
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) { g.endTurn(); seen.push(theirs.atk); expect(theirs.hp).toBe(theirs.atk); }
    expect(seen.slice(0, 3)).toEqual([300, 450, 675]);
    expect(seen[3]).toBe(1012);
    expect([mine.atk, mine.hp]).toEqual([pa, ph]); // The champion's own field stays as it is.
  });
  it('endless mode: the champion keeps going, and #2 and #3 come back, with more ₽ every turn', () => {
    const { g, p } = newGame();
    const [, a, b, ...rest] = g.players;
    const win = () => { for (const q of [a, b]) { q.board = []; q.hp = 1; q.armor = 0; } };
    expect(g.keepGoing(0).ok).toBe(false); // Nobody has won yet.
    p.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    p.hp = 17; p.armor = 0;
    for (const q of rest) g.recoil(q, 99);
    put(g, b, 'Sunkern');
    for (let i = 0; i < 6 && g.phase !== 'over'; i++) { win(); g.endTurn(); }
    expect([p.placement, g.phase]).toEqual([1, 'over']);
    expect(g.endlessGold(a)).toBe(0);

    const turn = g.turn;
    expect(g.keepGoing(0).ok).toBe(true);
    expect([g.phase, g.turn, p.hp, g.endless!.rounds]).toEqual(['recruit', turn + 1, 17, 0]);
    expect(g.alive().map(q => q.id)).toEqual([0, 1, 2]);
    expect([a.hp, b.hp]).toEqual([1, 1]);
    expect([a.gold, b.gold]).toEqual([p.gold + 1, p.gold + 1]);
    expect(a.shop.length).toBeGreaterThan(0);
    // The champion meets a living rival, and both in turn.
    const foe = () => { const f = g.nextPairs!.find(x => x.includes(p))!; return f[0] === p ? f[1] : f[0]; };
    const first = foe();
    expect(first).not.toBe('ghost');
    g.ghost!.board = [];
    for (const q of [a, b]) q.board = [];
    g.endTurn();
    expect(g.endless!.rounds).toBe(1);
    expect([a, b]).toContain(foe());
    expect([a.gold, b.gold]).toEqual([p.gold + 2, p.gold + 2]);
    expect(foe()).not.toBe(first);

    // Nothing hurts them: they stay in, and the extra money keeps growing.
    expect(g.lastPairings.find(x => x.a === 0 || x.b === 0)).toMatchObject({ damageTo: expect.any(Number), damage: 0 });
    g.recoil(a, 50);
    for (let i = 0; i < 3; i++) { for (const q of [a, b]) q.board = []; g.endTurn(); }
    expect([a.alive, b.alive, a.hp, b.hp, g.endless!.rounds, g.phase]).toEqual([true, true, 1, 1, 4, 'recruit']);
    expect([a.gold, b.gold]).toEqual([p.gold + 5, p.gold + 5]);

    // It ends with the champion, whoever else is left.
    const rounds = g.endless!.rounds;
    p.board = []; p.hp = 1;
    for (const q of [a, b]) q.board = [g.newUnit('Sunkern', { bonus: [500, 500] })];
    g.endTurn();
    expect([g.phase, p.alive, g.endless!.rounds]).toEqual(['over', false, rounds]);
    expect(g.keepGoing(0).ok).toBe(false);
  });
});

describe('Sturdy in the Mart phase', () => {
  it('a Pokémon with Sturdy knocked out on your turn stays with its Atk and 1 HP, after its Aftermath, and loses Sturdy', () => {
    const { g, p } = newGame(1, 'Agatha');
    p.badge = 2; p.gold = 5;
    const h = put(g, p, 'Honedge'); // Sturdy. Aftermath: a friendly Dark Pokémon +1/+2.
    const gastly = put(g, p, 'Gastly');
    h.atk = 7;
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.indexOf(h)).toBe(0);
    expect(stats(h)).toEqual([7, 1]);
    expect(unitKeywords(h)).not.toContain('revive');
    expect(stats(gastly)).toEqual([card('Gastly').atk + 1, card('Gastly').hp + 2]);
    expect(g.handUnits(p).length).toBe(1); // Agatha's Dark Pokémon still comes.
    // Knocked out again, it's gone.
    p.skillUses = 0;
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    expect(p.board.includes(h)).toBe(false);
  });
  it("Karen's Revival Blessing works the same way", () => {
    const { g, p } = newGame(1, 'Karen');
    const u = put(g, p, 'Houndour');
    expect(g.useSkill(0, u.uid).ok).toBe(true);
    g.knockOut(p, u);
    expect(p.board.includes(u)).toBe(true);
    expect(u.hp).toBe(1);
    g.startTurn();
    expect(u.hp).toBe(1);
  });
});

describe('Recoil reports', () => {
  it('reports each Recoil before the damage, and whether it is undone', () => {
    const { g, p } = newGame();
    const seen: [number, boolean, number][] = [];
    g.onRecoil = (q, n, undone) => { if (q === p) seen.push([n, undone, q.hp + q.armor]); };
    const all = p.hp + p.armor;
    g.recoil(p, 3);
    put(g, p, 'Vulpix');
    g.recoil(p, 2);
    expect(seen).toEqual([[3, false, all], [2, true, all - 3]]);
    expect(p.hp + p.armor).toBe(all - 3);
  });
});

describe('Summons in the Mart phase', () => {
  const names = (p: Player) => p.board.map(u => u.card);
  it('what an Aftermath summons takes the place of the one knocked out, and stays', () => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax'); const h = put(g, p, 'Houndour'); put(g, p, 'Riolu');
    p.darkBuff = [2, 1];
    g.knockOut(p, h);
    expect(names(p)).toEqual(['Munchlax', 'Zubat', 'Zubat', 'Riolu']);
    expect(stats(p.board[1])).toEqual([card('Zubat').atk + 2, card('Zubat').hp + 1]);
  });
  it('Sturdy comes after the Aftermath: Hoopa returns to the right of its Rattata', () => {
    const { g, p } = newGame();
    put(g, p, 'Munchlax'); const h = put(g, p, 'Hoopa'); put(g, p, 'Riolu');
    g.knockOut(p, h);
    expect(names(p)).toEqual(['Munchlax', 'Alolan Rattata', 'Hoopa', 'Riolu']);
    expect(h.hp).toBe(1);
    expect(unitKeywords(h)).not.toContain('revive');
  });
  it('with a full field the Rattata takes the last place, so Hoopa does not return', () => {
    const { g, p } = newGame();
    const h = put(g, p, 'Hoopa');
    for (const n of ['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Chatot', 'Snorlax']) put(g, p, n);
    const pool = g.pool['Hoopa'];
    g.knockOut(p, h);
    expect(names(p)[0]).toBe('Alolan Rattata');
    expect(p.board.length).toBe(RULES.boardSize);
    expect(p.board.includes(h)).toBe(false);
    expect(g.pool['Hoopa']).toBeGreaterThanOrEqual(pool);
  });
  it('a summon with no room sets off Spectrier', () => {
    const { g, p } = newGame();
    const h = put(g, p, 'Houndour'), gi = put(g, p, 'Spectrier');
    for (const n of ['Munchlax', 'Riolu', 'Absol', 'Rotom', 'Machop']) put(g, p, n);
    const [a, b] = stats(gi);
    g.knockOut(p, h); // One Zubat fits, the other doesn't.
    expect(names(p).filter(n => n === 'Zubat').length).toBe(1);
    expect(stats(gi)).toEqual([a + 3, b + 2]);
  });
  it("a Shiny's summons are Shiny, and three of a token evolve", () => {
    const { g, p } = newGame(1, 'Agatha');
    p.badge = 2; p.gold = 5;
    const s = put(g, p, 'Kakuna'); s.shiny = true;
    g.knockOut(p, s);
    expect(p.board.map(u => [u.card, u.shiny])).toEqual([['Weedle', true]]);
    p.board = [];
    const d = put(g, p, 'Houndour'); d.shiny = true;
    g.knockOut(p, d); // Golden: twice as many plain tokens, not Shiny ones.
    expect(p.board.map(u => [u.card, u.shiny])).toEqual([['Zubat', false], ['Zubat', false], ['Zubat', false], ['Zubat', false]]);
    p.board = [];
    const h = put(g, p, 'Houndoom');
    expect(g.useSkill(0, h.uid).ok).toBe(true);
    const all = [...p.board, ...g.handUnits(p)].filter(u => u.card === 'Zubat');
    expect(all.length).toBe(1);
    expect(all[0].shiny).toBe(true);
  });
  it('one that Sturdy brings back has the lasting buffs it was away for', () => {
    const { g, p } = newGame();
    const a = put(g, p, 'Absol'), atk = a.atk;
    a.kw.push('revive');
    g.knockOut(p, a); // Its own Aftermath: Dark Pokémon have +6 Atk for good.
    expect(stats(a)).toEqual([atk + 6, 1]);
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

describe('AI turns as a turn opens', () => {
  it('fills the AI boards before End turn, and does not let them move twice', () => {
    const { g } = newGame(3);
    g.playAI(aiTurn);
    const others = g.players.slice(1);
    expect(others.every(p => p.board.length > 0 || g.skipping(p))).toBe(true); // Dawn and Taunie skip turn 1.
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

describe('what lasts for the rest of the game', () => {
  const shown = (p: Player, uses = false) => Object.fromEntries(lastingEffects(p, uses).map(l => [l.name, l.value]));
  it('lists nothing at the start, and nothing from the trainer skill', () => {
    const { g, p } = newGame();
    expect(lastingEffects(p)).toEqual([]);
    p.gold = 10;
    expect(g.useSkill(0).ok).toBe(true);
    expect(p.maxGoldBonus).toBe(1);
    expect(lastingEffects(p)).toEqual([]);
    use(g, p, 'Coin Case');
    expect(shown(p)).toEqual({ 'Max ₽': '+1' });
  });
  it('lists what items gave, with the extra from Mart items', () => {
    const { g, p } = newGame();
    const riolu = put(g, p, 'Riolu');
    use(g, p, 'Honey');
    p.itemBonus = [1, 0];
    use(g, p, 'Honey'); use(g, p, 'Miracle Seed'); use(g, p, 'Silver Powder'); use(g, p, 'Jungle Healing');
    use(g, p, 'Pokéblock', riolu); use(g, p, 'Pokéblock', riolu);
    p.gemBonus = [2, 1];
    expect(shown(p)).toEqual({
      Gems: '+3/+2', 'Mart items': '+1/+0', Mart: '+5/+4', 'Grass in Mart': '+4/+3', 'Fighting in Mart': '+8/+6', Bug: '+3/+2', 'Jungle Healing': '+11/+10',
    });
    expect(shown(p, true)['Items used']).toBe('7');
  });
});

describe('Choose One pictures', () => {
  const cards = [...CARDS.filter(c => CARD_FX[c.name]?.chooseOne).map(c => c.name), ...CHOOSE_ONE_ITEMS];
  it.each(cards)('%s has a different picture on each option', name => {
    const { g, p } = newGame();
    p.badge = 6; p.gold = 9;
    const t = put(g, p, name === 'Shelmet' ? 'Nincada' : 'Riolu'); // Shelmet's choice is for a Bug.
    p.hand = [isCard(name) ? { kind: 'unit', unit: g.newUnit(name) } : { kind: 'item', item: name, id: g.newId() }];
    expect(g.play(0, 0, ITEM_FX[name]?.target ? { target: t.uid } : {}).ok).toBe(true);
    const pd = p.pending[0];
    if (pd?.kind !== 'option' || !pd.art) throw new Error('no pictures');
    expect(pd.art).toHaveLength(pd.options.length);
    expect(new Set(pd.art.map(a => JSON.stringify(a))).size).toBe(pd.options.length);
    expect(pd.card).toBe(name);
    expect(pd.uid).toBe(CARD_FX[name]?.chooseOne ? p.board[1].uid : undefined);
  });
});

it('no item looks like a Gem', () => {
  expect(ITEMS.filter(i => itemRemote(i.name)[0] === itemRemote(GEM)[0]).map(i => i.name)).toEqual([]);
});
