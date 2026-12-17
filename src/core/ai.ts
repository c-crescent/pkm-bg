/**
 * Normal-difficulty heuristic AI (GDD §9). It scores shop options on tempo (stats for the badge),
 * type synergy with the board, evolution progress and economy, then buys, plays and levels on a curve.
 */
import { RULES, card, item } from './data';
import { CARD_FX, ITEM_FX } from './effects';
import type { Game, PlayArgs } from './game';
import type { HandCard, Player, Unit } from './types';
import { hasTrigger, isType } from './units';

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
  // Holding a matching evolution item.
  const items = p.hand.filter((h): h is Extract<HandCard, { kind: 'item' }> => h.kind === 'item').map(h => h.item);
  if (owned >= 1 && c.evolutions.some(e => items.includes(e.method))) s += 8;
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
  if (d.kind === 'Evolution') {
    const owned = [...p.board, ...g.handUnits(p)].map(u => u.card);
    return (d.evolutions ?? []).some(e => owned.filter(n => n === e.from).length >= 1) ? 10 + 4 * p.badge : -100;
  }
  const fx = ITEM_FX[name];
  if (fx.target && !p.board.length) return -100;
  if (fx.discard1) return -100; // keep it simple: the AI doesn't plan discards with items
  if ((name === 'Charcoal' && !safeRecoil(p, 1)) || (name === 'Life Orb' && !safeRecoil(p, 3))) return -100;
  const map: Record<string, number> = {
    Potion: 4, 'X Attack': 3, 'Super Potion': 8, 'Exp. Share': p.board.length * 2, 'Exp. Candy XL': 20,
    'Sitrus Berry': 6, 'Amulet Coin': 3, 'Full Restore': 5, 'Rare Candy': 14, 'Poké Ball': 6, 'Great Ball': 10, 'Master Ball': 16,
    Protein: 6, 'Macho Brace': 8, 'Dragon Fang': 5, 'Draco Plate': 9, 'Haban Berry': 7, 'Black Belt': 7, 'Toxic Orb': 7, 'Focus Sash': 8,
    'Flame Orb': 6, 'Life Orb': 3 * p.board.filter(u => isType(u.card, 'Fire')).length + 2, 'Charcoal': 5,
    'Growth Mulch': 3 * p.board.filter(u => isType(u.card, 'Grass')).length + 2,
    'Miracle Seed': 4, 'Grassy Seed': 2, 'Big Root': 7, 'Mystic Water': 4, 'Damp Rock': 2, 'Black Glasses': 4,
    'Black Sludge': -100, 'Odd Incense': 2, 'Escape Rope': 1, 'Ability Capsule': 4,
  };
  return (map[name] ?? 2) - d.cost * 2.5;
}

function bestTarget(p: Player, f: (u: Unit) => boolean): Unit | undefined {
  return [...p.board].filter(f).sort((a, b) => unitScore(p, b) - unitScore(p, a))[0];
}

function resolvePending(g: Game, p: Player) {
  for (let i = 0; i < 10 && p.pending.length; i++) {
    const pd = p.pending[0];
    if (pd.kind === 'discard') {
      const idx = p.hand.findIndex(h => h.kind === 'unit' && !h.boxed && hasTrigger(h.unit.card, h.unit.taught, 'teleport'));
      g.choose(p.id, idx >= 0 ? idx : null);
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

/** Recoil can be lethal: don't pay it near 0 HP. */
export function safeRecoil(p: Player, n: number): boolean { return p.hp + p.armor > n + 4; }

function playArgsFor(g: Game, p: Player, u: Unit): PlayArgs {
  const fx = CARD_FX[u.card];
  const args: PlayArgs = {};
  if (fx?.discard1) {
    const idx = p.hand.findIndex(h => h.kind === 'unit' && !h.boxed && h.unit !== u && hasTrigger(h.unit.card, h.unit.taught, 'teleport'));
    const after = idx >= 0 ? idx - (p.hand.findIndex(h => h.kind === 'unit' && h.unit === u) < idx ? 1 : 0) : -1;
    if (after >= 0) args.discard = after;
  }
  if (fx?.target) {
    const c = g.ctx(p, u, 1);
    const t = bestTarget(p, x => x !== u && fx.target!(c, x));
    if (t) args.target = t.uid;
  }
  return args;
}

/** Plays everything useful from the hand. Returns true if anything happened. */
function playHand(g: Game, p: Player): boolean {
  let acted = false;
  for (let guard = 0; guard < 25; guard++) {
    resolvePending(g, p);
    // Presents: opened at once
    const pi = p.hand.findIndex(h => h.kind === 'present');
    if (pi >= 0 && g.play(p.id, pi).ok) { acted = true; continue; }
    // Pokémon
    const units = p.hand.map((h, i) => ({ h, i })).filter(x => x.h.kind === 'unit' && !x.h.boxed) as { h: Extract<HandCard, { kind: 'unit' }>; i: number }[];
    units.sort((a, b) => unitScore(p, b.h.unit) - unitScore(p, a.h.unit));
    const top = units.find(x => { const r = CARD_FX[x.h.unit.card]?.recoil; return !r || safeRecoil(p, r[0]); });
    if (top) {
      if (p.board.length < RULES.boardSize) {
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
    // Gems
    const gi = p.hand.findIndex(h => h.kind === 'gem');
    if (gi >= 0 && p.board.length) {
      const t = bestTarget(p, u => isType(u.card, 'Fighting')) ?? bestTarget(p, () => true)!;
      if (g.play(p.id, gi, { target: t.uid }).ok) { acted = true; continue; }
    }
    // Items
    const ii = p.hand.findIndex(h => h.kind === 'item' && item(h.item).kind !== 'Evolution' && itemScore(g, p, h.item) > -50);
    if (ii >= 0) {
      const h = p.hand[ii] as Extract<HandCard, { kind: 'item' }>;
      const fx = ITEM_FX[h.item];
      const c = g.ctx(p, p.board[0] ?? ({ uid: -1, card: 'Magikarp', atk: 0, hp: 0, shiny: false } as Unit), 1);
      const t = fx.target ? bestTarget(p, u => fx.target!(c, u)) : undefined;
      if (g.play(p.id, ii, { target: t?.uid }).ok) { acted = true; continue; }
      // Unusable now: drop it from consideration by leaving it in hand.
    }
    break;
  }
  return acted;
}

function arrange(g: Game, p: Player) {
  // Duraludon in the middle of the Dragons; units with Prankster attacks or Sweep on the left so they swing first.
  const d = p.board.findIndex(u => u.card === 'Duraludon');
  if (d >= 0 && p.board.length >= 3) g.move(p.id, d, Math.floor(p.board.length / 2));
}

export function aiTurn(g: Game, p: Player) {
  resolvePending(g, p);
  const target = BADGE_CURVE[Math.min(g.turn, BADGE_CURVE.length) - 1] ?? 6;
  let rerolls = 0;
  const maxRerolls = g.turn >= 6 ? 4 : 2;
  for (let guard = 0; guard < 60; guard++) {
    playHand(g, p);
    // Level up on the curve, or when it is free.
    if (p.badge < 6 && (p.badgeCost === 0 || (p.badge < target && p.gold >= p.badgeCost))) {
      if (g.buyBadge(p.id).ok) continue;
    }
    // Best shop option.
    const opts: { kind: 'unit' | 'item'; i: number; score: number; cost: number }[] = [];
    p.shop.forEach((s, i) => { if (s) opts.push({ kind: 'unit', i, score: cardScore(g, p, s.card, [s.atk, s.hp]), cost: g.buyCost(p, s) }); });
    p.itemShop.forEach((s, i) => { if (s) opts.push({ kind: 'item', i, score: itemScore(g, p, s.item) + 6, cost: item(s.item).cost }); });
    const affordable = opts.filter(o => o.cost <= p.gold && p.hand.length < RULES.handSize).sort((a, b) => b.score - a.score);
    const boardFull = p.board.length >= RULES.boardSize;
    const worst = boardFull ? Math.min(...p.board.map(u => unitScore(p, u))) : -Infinity;
    const pick = affordable.find(o => (o.kind === 'item' ? o.score > 4 : !boardFull || o.score > worst + 3 || o.score > 25));
    if (pick) {
      const r = pick.kind === 'unit' ? g.buy(p.id, pick.i) : g.buyItem(p.id, pick.i);
      if (r.ok) continue;
    }
    // Trainer power with leftover gold.
    const pw = g.powerInfo(p);
    // Amulet Coin is an investment: early on, the AI takes it whenever it can still buy afterwards.
    const invest = p.trainer === 'Cynthia' && g.turn <= 8 && p.gold >= pw.cost + RULES.buyCost;
    if (pw.usable && p.gold >= pw.cost && (invest || p.gold < RULES.buyCost || !affordable.length)) {
      const tgt = bestTarget(p, u => g.canTarget(p, u));
      const junk = pw.needsDiscard ? aiDiscard(g, p) : undefined;
      if (junk !== null && g.usePower(p.id, tgt?.uid, junk).ok) continue;
    }
    const vulpix = p.board.some(u => u.card === 'Vulpix') && !p.turn.vulpix;
    if (vulpix && !safeRecoil(p, 1)) break;
    if (p.gold >= RULES.rerollCost && rerolls < maxRerolls && (p.gold >= RULES.buyCost + 1 || vulpix)) {
      rerolls++;
      if (g.reroll(p.id).ok) continue;
    }
    break;
  }
  playHand(g, p);
  resolvePending(g, p);
  arrange(g, p);
}

/** The hand card the AI gives up for a power: a Teleport Pokémon, an item or Gem, or a lone Pokémon. */
function aiDiscard(g: Game, p: Player): number | null {
  const owned = [...p.board, ...g.handUnits(p)];
  const tests: ((h: HandCard) => boolean)[] = [
    h => h.kind === 'unit' && hasTrigger(h.unit.card, h.unit.taught, 'teleport'),
    h => h.kind === 'item' || h.kind === 'gem',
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
  // Best first, by average placement in 1500 all-AI games with uniformly random picks (2026-12-17, after the
  // trainer remake and the armor change): Maylene 2.05, Sonia 3.28, Flannery 3.96, Karen 4.74, Sabrina 4.95,
  // Nessa 5.10, Nemona 5.33, Erika 5.39, Cynthia 5.56. Re-run after any trainer change.
  const prefer = ['Maylene', 'Sonia', 'Flannery', 'Karen', 'Sabrina', 'Nessa', 'Nemona', 'Erika', 'Cynthia'];
  if (!g.offers[pid].length) g.offers[pid] = g.rng.sample(g.freeTrainers(), 4);
  const offers = g.offers[pid];
  const choice = g.rng.chance(0.5) ? g.rng.pick(offers)! : prefer.find(t => offers.includes(t)) ?? offers[0];
  g.pickTrainer(pid, choice);
}

/** Plays a full all-AI game (for simulations). */
export function playAiGame(g: Game): Game {
  for (const p of g.players) if (!p.trainer) aiPickTrainer(g, p.id);
  for (let t = 0; t < 60 && g.phase === 'recruit'; t++) g.endTurn(aiTurn);
  return g;
}
