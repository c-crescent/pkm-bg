/**
 * Normal-difficulty heuristic AI (GDD §9). It scores shop options on tempo (stats for the badge),
 * type synergy with the board, evolution progress and economy, then buys, plays and levels on a curve.
 */
import { RULES, card, item } from './data';
import { CARD_FX, ITEM_FX, type CardFx } from './effects';
import type { Game, PlayArgs } from './game';
import type { HandCard, PType, Player, Unit } from './types';
import { hasTrigger, isType, unitKeywords } from './units';

/** The badge an AI aims for on each turn (a standard BG-like curve). */
const BADGE_CURVE = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6];

function boardTypes(p: Player): Map<string, number> {
  const m = new Map<string, number>();
  for (const u of p.board) for (const t of card(u.card).types) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

function textValue(name: string): number {
  const c = card(name);
  const budget = RULES.budget[c.badge - 1];
  return Math.max(0, budget - (c.atk + c.hp)); // the designers' own price for the text
}

/** How much a Pokémon card is worth to this player right now. */
export function cardScore(g: Game, p: Player, name: string, bonus: [number, number] = [0, 0]): number {
  const c = card(name);
  const stats = c.atk + c.hp + bonus[0] + bonus[1];
  let s = stats + textValue(name) * 0.8 + c.badge * 1.5;
  const types = boardTypes(p);
  for (const t of c.types) if (t !== 'Normal') s += Math.min(3, types.get(t) ?? 0) * 1.2;
  const owned = [...p.board, ...g.handUnits(p)].filter(u => u.card === name && !u.shiny).length;
  if (owned === 1) s += 4;
  if (owned === 2) s += 12;
  if (c.legendary) s += 2;
  return s;
}

export function unitScore(p: Player, u: Unit): number {
  const c = card(u.card);
  let s = u.atk + u.hp + textValue(u.card) * 0.8 + c.badge * 1.5;
  if (u.shiny || c.special) s += 6;
  for (const t of c.types) if (t !== 'Normal') s += Math.min(3, (boardTypes(p).get(t) ?? 1) - 1) * 1.2;
  return s;
}

function itemScore(g: Game, p: Player, name: string): number {
  const d = item(name);
  const fx = ITEM_FX[name];
  if (!fx) return -100;
  if (fx.target && !p.board.length) return -100;
  if (fx.discard1) return -100; // keep it simple: the AI doesn't plan discards with items
  if (fx.target && !p.board.some(u => fx.target!(g.ctx(p, u, 1), u))) return -100;
  const burn = charizards(p) + (g.itemBuysWithRecoil(name) ? d.cost : 0);
  if (burn && !safeRecoil(p, burn)) return -100;
  const of = (t: PType) => p.board.filter(u => isType(u.card, t)).length;
  const n = p.board.length;
  /** Pokémon that pay off whenever an item is used like any item. */
  const liked = p.board.filter(u => CARD_FX[u.card]?.on?.itemUsed).length * 3 + p.board.filter(u => CARD_FX[u.card]?.on?.cast).length * 2;
  const map: Record<string, number> = {
    'Poké Ball': 5, 'Lure Ball': 5, 'Poké Doll': 3, 'X Attack': 4, 'Odd Egg': 4, Pearl: 4, Potion: 4, Poffin: 2,
    'Friend Ball': 5, 'X Speed': n * 1.5, 'Explorer Kit': 9, 'Poké Radar': 4, 'Spicy Curry': Math.min(4, n) * 1.5 + 1, 'Great Ball': 7,
    'Coin Case': g.turn <= 7 ? 9 : 3, 'Careful Mint': 7,
    'Relic Coin': 4, 'Escape Rope': 6, Leftovers: 6, 'Clever Feather': 6, 'Health Feather': Math.min(4, n) * 2, 'Muscle Feather': Math.min(4, n) * 2,
    'Pay Day': 3, 'Scope Lens': 10, 'Super Potion': 9, 'Big Malasada': 6, 'Swift Feather': 9, 'Exp. Share': n * 2, Honey: 3 + g.turn / 2,
    'Quick Claw': n * 4, 'Poké Toy': 3, 'Pretty Feather': 6,
    'Miracle Seed': 4, 'Big Root': 7, 'Soft Sand': 10, 'Earth Plate': 4 + of('Ground') * 2, 'Assault Vest': 12, 'Jungle Healing': 4,
    Pokéblock: 4, 'Expert Belt': 6, 'Silver Powder': 4 * of('Bug') + 2, Tea: Math.min(n, 5) * 3, 'Nature Power': 2 * n,
    'Metal Coat': p.board.filter(u => unitKeywords(u).includes('shield')).length * 5, 'Weather Ball': 10, 'Spell Tag': of('Dark') ? 8 : 4,
    Metronome: 7, 'Dire Hit': 12,
    'Max Repel': Math.max(0, 5 - p.armor) * 2, 'Mystery Gift': 10, 'Thick Club': 6, 'Baton Pass': n >= 3 ? 3 : -100, 'Dusk Ball': 9, 'Odd Keystone': 6,
    'Lava Cookie': 14, 'Enigma Berry': Math.max(24, n * 4), 'Rare Candy': 10, 'Premier Ball': 9, Itemfinder: 1, 'Ability Capsule': 3,
    'False Swipe': 8, 'Muddy Water': n * 6 + of('Water') * 6,
    'Exp. Candy XL': n * 8, 'Cell Battery': of('Electric') * 6, 'Shiny Charm': 22, 'Poké Flute': 3,
    'Gem Day': 5,
  };
  return (map[name] ?? 2) + liked - d.cost * 2.5;
}

function bestTarget(p: Player, f: (u: Unit) => boolean): Unit | undefined {
  return [...p.board].filter(f).sort((a, b) => unitScore(p, b) - unitScore(p, a))[0];
}

function resolvePending(g: Game, p: Player) {
  for (let i = 0; i < 10 && p.pending.length; i++) {
    const pd = p.pending[0];
    if (pd.kind === 'incinerate') {
      g.choose(p.id, null); // The one with the most stats.
    } else if (pd.kind === 'discover' && pd.what === 'pokemon') {
      let best = 0, bs = -Infinity;
      pd.options.forEach((n, i) => { const s = cardScore(g, p, n); if (s > bs) { bs = s; best = i; } });
      g.choose(p.id, best);
    } else if (pd.kind === 'discover') {
      let best = 0, bs = -Infinity;
      pd.options.forEach((n, i) => { const s = itemScore(g, p, n); if (s > bs) { bs = s; best = i; } });
      g.choose(p.id, best);
    } else g.choose(p.id, g.rng.int(pd.options.length));
  }
}

/** Recoil can be lethal: don't pay it near 0 HP, unless something undoes it. */
export function safeRecoil(p: Player, n: number): boolean { return !n || p.board.some(u => CARD_FX[u.card]?.negates) || p.hp + p.armor > n + 4; }
/** Charizard takes Recoil 1 whenever you use an item. */
const charizards = (p: Player) => p.board.filter(u => u.card === 'Charizard').length;

/** The most Recoil that playing this Pokémon can cost: Torkoal's find, plus each Charmander's. */
function recoilToPlay(p: Player, name: string): number {
  const own = name === 'Torkoal' ? p.badge : 0;
  return own + (isType(name, 'Fire') ? p.board.filter(u => u.card === 'Charmander').length : 0);
}

function playArgsFor(g: Game, p: Player, u: Unit): PlayArgs {
  const fx = CARD_FX[u.card];
  const args: PlayArgs = {};
  // Magnet Pull: merge onto the best Pokémon it can when the field is full.
  const magnet = g.magnetTargets(p, u);
  if (magnet.length && p.board.length >= RULES.boardSize - 1) { args.target = bestTarget(p, x => magnet.includes(x))!.uid; return args; }
  if (fx?.target) {
    const c = g.ctx(p, u, 1);
    const t = bestTarget(p, x => x !== u && fx.target!(c, x));
    if (t) args.target = t.uid;
  }
  return args;
}

/** Hand cards that cost little to discard, best first: Teleport, leftover Moves, spare Sunkern, then Gems when discards pay. */
function fodder(g: Game, p: Player, early: boolean): number {
  const pays = p.board.some(u => CARD_FX[u.card]?.on?.discard || CARD_FX[u.card]?.prankster && u.card !== 'Hawlucha');
  const sunkern = g.handUnits(p).filter(u => u.card === 'Sunkern').length + p.board.filter(u => u.card === 'Sunkern').length;
  const tests: ((h: HandCard) => boolean)[] = [
    h => h.kind === 'unit' && hasTrigger(h.unit.card, h.unit.taught, 'teleport'),
    h => h.kind === 'move',
    h => h.kind === 'unit' && h.unit.card === 'Sunkern' && sunkern !== 2,
    h => pays && h.kind === 'gem',
  ];
  for (const f of early ? tests.slice(0, 1) : tests) {
    const i = p.hand.findIndex((h, j) => g.canDiscard(p, j) && f(h));
    if (i >= 0) return i;
  }
  return -1;
}

/** Discards with every outlet that has something cheap to throw away. Early in the turn that is only Teleport cards. */
function useOutlets(g: Game, p: Player, early = false) {
  // Mewtwo first, so the Teleport it repeats is the best one.
  for (const u of [...p.board].sort((a, b) => Number(b.card === 'Mewtwo') - Number(a.card === 'Mewtwo'))) {
    if (!p.board.includes(u) || !g.outletReady(p, u)) continue;
    const i = fodder(g, p, early);
    if (i >= 0 && g.outlet(p.id, u.uid, i).ok) resolvePending(g, p);
  }
}

/** Where a Move does the most: on a Pokémon that keeps it, else the sturdiest for Taunt, or the best one. */
function moveTarget(g: Game, p: Player, fx: NonNullable<CardFx['move']>): Unit | undefined {
  const keeps = bestTarget(p, u => g.keepsMoves(p, u));
  if (keeps) return keeps;
  const water = bestTarget(p, u => isType(u.card, 'Water'));
  if (fx.name === "Froakie's Move" || fx.name === "Cloyster's Move") return [...p.board].sort((a, b) => b.hp - a.hp)[0];
  return water ?? bestTarget(p, () => true);
}

/** Plays everything useful from the hand. Returns true if anything happened. */
function playHand(g: Game, p: Player): boolean {
  let acted = false;
  for (let guard = 0; guard < 40; guard++) {
    resolvePending(g, p);
    // Presents: opened at once
    const pi = p.hand.findIndex(h => h.kind === 'present');
    if (pi >= 0 && g.play(p.id, pi).ok) { acted = true; continue; }
    // Pokémon
    const units = p.hand.map((h, i) => ({ h, i })).filter(x => x.h.kind === 'unit' && !x.h.boxed) as { h: Extract<HandCard, { kind: 'unit' }>; i: number }[];
    units.sort((a, b) => unitScore(p, b.h.unit) - unitScore(p, a.h.unit));
    const outlet = p.board.some(u => CARD_FX[u.card]?.outlet);
    const top = units.find(x => safeRecoil(p, recoilToPlay(p, x.h.unit.card))
      && !(outlet && x.h.unit.card === 'Abra')); // Abra waits in the hand to be discarded.
    if (top) {
      if (p.board.length < RULES.boardSize || g.magnetTargets(p, top.h.unit).length) {
        if (g.play(p.id, top.i, playArgsFor(g, p, top.h.unit)).ok) { acted = true; continue; }
      } else {
        const worst = [...p.board].sort((a, b) => unitScore(p, a) - unitScore(p, b))[0];
        if (worst && unitScore(p, top.h.unit) > unitScore(p, worst) + 3) {
          g.sell(p.id, worst.uid);
          const i = p.hand.findIndex(h => h.kind === 'unit' && h.unit === top.h.unit);
          if (i >= 0 && g.play(p.id, i, playArgsFor(g, p, top.h.unit)).ok) { acted = true; continue; }
        }
      }
    }
    // Moves: free, and gone at the end of the turn.
    const mi = p.hand.findIndex(h => h.kind === 'move');
    if (mi >= 0) {
      const fx = CARD_FX[(p.hand[mi] as Extract<HandCard, { kind: 'move' }>).from].move!;
      if (g.play(p.id, mi, { target: moveTarget(g, p, fx)?.uid }).ok) { acted = true; continue; }
    }
    // Gems
    const gi = p.hand.findIndex(h => h.kind === 'gem');
    if (gi >= 0 && p.board.length) {
      const t = bestTarget(p, u => isType(u.card, 'Fighting')) ?? bestTarget(p, () => true)!;
      if (g.play(p.id, gi, { target: t.uid }).ok) { acted = true; continue; }
    }
    // Items
    const ii = p.hand.findIndex(h => h.kind === 'item' && itemScore(g, p, h.item) > -50);
    if (ii >= 0) {
      const h = p.hand[ii] as Extract<HandCard, { kind: 'item' }>;
      const fx = ITEM_FX[h.item];
      const c = g.ctx(p, p.board[0] ?? ({ uid: -1, card: 'Ditto', atk: 0, hp: 0, shiny: false } as Unit), 1);
      // Baton Pass sells its target: the weakest one.
      const t = !fx.target ? undefined : h.item === 'Baton Pass' ? [...p.board].filter(u => fx.target!(c, u)).sort((a, b) => unitScore(p, a) - unitScore(p, b))[0] : bestTarget(p, u => fx.target!(c, u));
      if (g.play(p.id, ii, { target: t?.uid }).ok) { acted = true; continue; }
      // Unusable now: drop it from consideration by leaving it in hand.
    }
    break;
  }
  return acted;
}

function arrange(g: Game, p: Player) {
  // Those that help their neighbours go in the middle.
  const d = p.board.findIndex(u => u.card === 'Kangaskhan');
  if (d >= 0 && p.board.length >= 3) g.move(p.id, d, Math.floor(p.board.length / 2));
}

export function aiTurn(g: Game, p: Player) {
  resolvePending(g, p);
  if (g.skipping(p)) return; // Dawn and Taunie: straight to combat.
  useOutlets(g, p, true); // Before the turn's cards are played.
  const target = BADGE_CURVE[Math.min(g.turn, BADGE_CURVE.length) - 1] ?? 6;
  let rerolls = 0;
  const maxRerolls = g.turn >= 6 ? 4 : 2;
  for (let guard = 0; guard < 60; guard++) {
    playHand(g, p);
    if (!p.alive) return;
    // Level up on the curve, or when it is free.
    if (p.badge < 6 && (p.badgeCost === 0 || (p.badge < target && p.gold >= p.badgeCost))) {
      if (g.buyBadge(p.id).ok) continue;
    }
    // Best shop option.
    const opts: { kind: 'unit' | 'item'; i: number; score: number; cost: number }[] = [];
    p.shop.forEach((s, i) => {
      if (!s) return;
      // Volcanion costs Recoil, not ₽.
      if (g.buysWithRecoil(s)) { if (safeRecoil(p, g.buyCost(p, s))) opts.push({ kind: 'unit', i, score: cardScore(g, p, s.card, [s.atk, s.hp]), cost: 0 }); return; }
      opts.push({ kind: 'unit', i, score: cardScore(g, p, s.card, [s.atk, s.hp]), cost: g.buyCost(p, s) });
    });
    p.itemShop.forEach((s, i) => { if (s) opts.push({ kind: 'item', i, score: itemScore(g, p, s.item) + 6, cost: g.itemBuysWithRecoil(s.item) ? 0 : g.itemCost(p, s.item) }); });
    const affordable = opts.filter(o => o.cost <= p.gold && p.hand.length < RULES.handSize).sort((a, b) => b.score - a.score);
    // Mela's Starfire takes a Mart card for ₽2 and Recoil 2: worth it on a card that costs more than ₽2.
    if (p.skill === 'Mela' && g.skillInfo(p).usable && safeRecoil(p, 2)) {
      const best = opts.filter(o => o.cost > 2).sort((a, b) => b.score - a.score)[0];
      const slot = best && (best.kind === 'unit' ? p.shop[best.i] : p.itemShop[best.i]);
      if (slot && g.useSkill(p.id, undefined, undefined, slot.id).ok) { if (!p.alive) return; continue; }
    }
    const boardFull = p.board.length >= RULES.boardSize;
    const worst = boardFull ? Math.min(...p.board.map(u => unitScore(p, u))) : -Infinity;
    const pick = affordable.find(o => (o.kind === 'item' ? o.score > 4 : !boardFull || o.score > worst + 3 || o.score > 25));
    if (pick) {
      const r = pick.kind === 'unit' ? g.buy(p.id, pick.i) : g.buyItem(p.id, pick.i);
      if (r.ok) continue;
    }
    // Trainer skill with leftover gold.
    const pw = g.skillInfo(p);
    // Cynthia's Amulet Coin is an investment: early on, the AI takes it whenever it can still buy afterwards.
    const invest = (p.skill === 'Cynthia' && g.turn <= 8 && p.gold >= pw.cost + RULES.buyCost)
      || p.skill === 'Nessa' // A ₽1 Discover of a Water Pokémon is worth taking whenever it's open.
      || p.skill === 'Maylene' // So are 2 Gems for ₽1.
      || p.skill === 'Bea' // Crossroads costs a buy, and picks the Fighting Pokémon.
      || p.skill === 'Karen' // Sturdy for free, on the best Pokémon without it.
      || p.skill === 'Briar' // ₽1 for a fair chance at 3 Pearls.
      || p.skill === 'Sada'; // A copy of a Pokémon it already chose once.
    // Agatha trades her weakest Dark Pokémon, and only one from below her badge, for a random one at it or lower.
    // One with Sturdy comes back, so it's the best fodder of all.
    const sturdy = (u: Unit) => unitKeywords(u).includes('revive');
    const fodder = p.skill === 'Agatha' ? [...p.board].filter(u => g.canTarget(p, u) && (sturdy(u) || (card(u.card).badge < p.badge && !u.shiny)))
      .sort((x, y) => Number(sturdy(y)) - Number(sturdy(x)) || unitScore(p, x) - unitScore(p, y))[0] : undefined;
    if (p.skill === 'Agatha' && pw.usable && fodder && g.useSkill(p.id, fodder.uid).ok) { if (!p.alive) return; continue; }
    if (pw.usable && p.skill !== 'Mela' && p.skill !== 'Agatha' && p.gold >= pw.cost && (invest || p.gold < RULES.buyCost || !affordable.length)) {
      const tgt = bestTarget(p, u => g.canTarget(p, u));
      const junk = pw.needsDiscard ? aiDiscard(g, p) : undefined;
      if (junk !== null && g.useSkill(p.id, tgt?.uid, junk).ok) continue;
    }
    const price = g.rerollPrice(p);
    const burns = price === 'free' || (price === 'recoil' && safeRecoil(p, 1));
    if (price === 'recoil' && !burns) break;
    if (p.gold >= (burns ? 0 : RULES.rerollCost) && rerolls < maxRerolls && (p.gold >= RULES.buyCost + 1 || (burns && p.gold >= RULES.buyCost))) {
      rerolls++;
      if (g.reroll(p.id).ok) { if (!p.alive) return; continue; }
    }
    break;
  }
  useOutlets(g, p); // Again, for outlets and fodder that came this turn.
  playHand(g, p);
  resolvePending(g, p);
  arrange(g, p);
}

/** The hand card the AI gives up for a skill: a Teleport Pokémon, an item or Gem, or a lone Pokémon. */
function aiDiscard(g: Game, p: Player): number | null {
  const owned = [...p.board, ...g.handUnits(p)];
  const tests: ((h: HandCard) => boolean)[] = [
    h => h.kind === 'unit' && hasTrigger(h.unit.card, h.unit.taught, 'teleport'),
    h => h.kind === 'move' || h.kind === 'item' || h.kind === 'gem',
    h => h.kind === 'unit' && !h.unit.shiny && owned.filter(u => u.card === h.unit.card).length < 2,
  ];
  for (const f of tests) {
    const i = p.hand.findIndex((h, j) => g.canDiscard(p, j) && f(h));
    if (i >= 0) return i;
  }
  return null;
}

/** Picks a trainer for an AI, from 4 of those still free. Anyone who should choose first must have picked by now. */
export function aiPickTrainer(g: Game, pid: number) {
  // Picks at random: the last strength ranking was measured before the type rework, so it no longer holds.
  if (!g.offers[pid].length) g.offers[pid] = g.rng.sample(g.freeTrainers(), 4);
  const choice = g.rng.pick(g.offers[pid])!;
  g.pickTrainer(pid, choice);
}

/** Plays a full all-AI game (for simulations). */
export function playAiGame(g: Game): Game {
  for (const p of g.players) if (!p.trainer) aiPickTrainer(g, p.id);
  for (let t = 0; t < 60 && g.phase === 'recruit'; t++) g.endTurn(aiTurn);
  return g;
}
