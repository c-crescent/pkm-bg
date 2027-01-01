/**
 * Normal-difficulty heuristic AI (GDD §9). It scores shop options on tempo (stats for the badge),
 * type synergy with the board, evolution progress and economy, then buys and plays; it levels on a curve, or by trial turns played out in forks.
 */
import { FOSSILS, RULES, SHOP_CARDS, card, item } from './data';
import { CARD_FX, FEATHERS, ITEM_FX, eachTypePicks, extraKinds, triggersAgain, type CardFx, type ExtraKind } from './effects';
import type { Game, PlayArgs } from './game';
import type { Secret } from './secrets';
import type { HandCard, Keyword, PType, Player, Reviving, ShopSlot, Unit } from './types';
import { alwaysShiny, hasTrigger, isType, itemExtra, leadTypes, cardKeywords, unitKeywords } from './units';
import { pickTrinket } from './ai-trinkets';
import { simulate } from './combat';
import { BREEDERS, holds, followers, follows, inPlace, stalwart, BALLERS, BUILDS, GROWERS, SHIELDS, ECON_ENGINE, FLYING_CORE, FLYING_ENGINE, FORCE_CHANCE, HAND_SUMMONERS, SUMMONERS, TYPE_HELPERS, WING_CARDS, ITEM_CARDS, buildState, buildStates, canFinish, coreCards, earlier, engineOn, isFuel, openSlots, toCommit, tripling, type Build, type BuildState, type Odds } from './ai-builds';

/** The badge an AI aims for on each turn (a standard BG-like curve). */
const BADGE_CURVE = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6];

function boardTypes(p: Player): Map<string, number> {
  const m = new Map<string, number>();
  for (const u of p.board) for (const t of leadTypes(u.card)) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

function textValue(name: string): number {
  const c = card(name);
  // Badge 7 has no budget: its text is worth a lot (docs/types-bg.md, Badge 7).
  if (c.badge === 7) return 25;
  const budget = RULES.budget[c.badge - 1];
  return Math.max(0, budget - (c.atk + c.hp)); // the designers' own price for the text
}

/** Whether a card that says "twice" adds nothing: others on the field already make all it repeats trigger as often (twice stays twice). Of two equals, the left one counts. */
function idle(p: Player, name: string, u?: Unit): boolean {
  const kinds = extraKinds(name);
  if (!kinds.length || CARD_FX[name].adds) return false;
  const at = u ? p.board.indexOf(u) : -1, me = u?.shiny ? 2 : 1;
  return kinds.every(k => p.board.some((x, i) => {
    if (x === u || CARD_FX[x.card]?.adds || !triggersAgain(x.card, k)) return false;
    const n = x.shiny ? 2 : 1, more = extraKinds(x.card).length - kinds.length;
    return n > me || (n === me && (more > 0 || (more === 0 && (at < 0 || i < at))));
  }));
}

/** The Pokémon a card becomes on its own: a fossil's, or itself. */
const becomes = (name: string): string => card(name).fossil?.into ?? name;
/** The fossil a Pokémon comes from, or itself. */
const fossilOf = (name: string): string => FOSSILS.find(f => card(f).fossil!.into === name) ?? name;
/** The Pokémon on their way from a fossil, one stand-in for each. */
const standIns = new WeakMap<Reviving, Unit>();
const onTheWay = (p: Player): Unit[] => p.reviving.map(r => {
  let u = standIns.get(r);
  if (!u) { const into = card(r.fossil).fossil!.into; standIns.set(r, u = { uid: -1, card: into, atk: card(into).atk, hp: card(into).hp, shiny: false, kw: [], taught: [], copies: {}, prog: {} } as unknown as Unit); }
  return u;
});
/** Everything the player owns: field and hand, Boxed ones included, and what is reviving. */
const ownedUnits = (g: Game, p: Player) => (p.reviving.length ? [...p.board, ...g.handUnits(p), ...onTheWay(p)] : [...p.board, ...g.handUnits(p)]);

/** Copies of a card still to be had: in the pool or in a Mart. None for a card outside this lobby. */
const copiesLeft = (g: Game, name: string): number => {
  const as = fossilOf(name);
  return (g.pool[as] ?? 0) + g.players.reduce((n, q) => n + (q.alive ? q.shop.filter(s => s?.card === as).length : 0), 0);
};

/** How far each build is on a player's field, as anyone can see it (Normal cards alone say nothing). Read once a turn. */
const leanCache = new WeakMap<Player, { turn: number; ids: Map<string, number> }>();
function fieldLeans(g: Game, q: Player): Map<string, number> {
  const hit = leanCache.get(q);
  if (hit?.turn === g.turn) return hit.ids;
  const typed = q.board.filter(u => card(u.card).types.some(t => t !== 'Normal'));
  const ids = new Map(BUILDS.filter(b => !b.gate || b.gate(q.board)).map(b => [b.id, buildState(b, typed).progress]));
  leanCache.set(q, { turn: g.turn, ids });
  return ids;
}
/** Reads every field's leanings as the turn opens, so what a bot expects of its rivals doesn't hang on who moved before it. */
export function readLeans(g: Game) { for (const q of g.alive()) fieldLeans(g, q); }
/** Gives a copy of a game the leanings read in the first one, so the same turn plays out the same in both (scripts/lab). */
export function copyLeans(from: Game, to: Game) {
  from.players.forEach((q, i) => { const hit = leanCache.get(q); if (hit) leanCache.set(to.players[i], hit); });
}
/** How much of a build's copies a rival with all of it is expected to take, next to the AI's one share; less by how far along it is. */
const RIVAL_SHARE = 1;
/** The turn a build should be up by to matter, and the least it always looks ahead. */
const LAST_TURN = 14, LOOK_AHEAD = 3;
/** The last turn worth finding a card that has to come early (Golisopod; user, 2026-12-22). The curve reaches Badge 5 on this turn. */
const LEAD_TURN = 8;
/** How many Marts a bot sees each turn, the free one included: counted over 30 bot games. The last holds from there on. */
const MARTS = [1, 1, 1.2, 1, 1.1, 1.3, 1.8, 2.2, 2.2, 2.5];
/** The odds of finding each build's pieces: the Marts still to come, at the badge the AI should have, against the copies left and the rivals after them. */
function oddsFor(g: Game, p: Player): (b: Build) => Odds {
  const turns = Math.max(LOOK_AHEAD, LAST_TURN - g.turn + 1);
  const upTo = [0, 0, 0, 0, 0, 0, 0];
  for (const [n, k] of Object.entries(g.pool)) for (let b = card(n).badge; b <= 6; b++) upTo[b] += k;
  /** By badge of the card, the Mart slots seen by each turn, each over the pool it draws from. */
  const draws = upTo.map((_, b) => {
    let sum = 0;
    return Array.from({ length: turns }, (_, i) => {
      const t = g.turn + i, at = Math.max(p.badge, BADGE_CURVE[Math.min(t, BADGE_CURVE.length) - 1] ?? 6);
      return sum += b <= at ? RULES.shopSlots[at - 1] * MARTS[Math.min(t, MARTS.length) - 1] / Math.max(1, upTo[at]) : 0;
    });
  });
  const left = new Map<string, number>();
  return b => {
    const rivals = g.players.reduce((n, q) => n + (q !== p && q.alive ? fieldLeans(g, q).get(b.id) ?? 0 : 0), 0);
    return { turns, leadTurns: LEAD_TURN - g.turn + 1, seen: (n, t) => {
      if (!left.has(n)) left.set(n, copiesLeft(g, n));
      return left.get(n)! / (1 + RIVAL_SHARE * rivals) * (draws[card(n).badge]?.[t] ?? 0);
    } };
  };
}

/** How much better another build's outlook, or its progress, must be before the AI leaves the one it leaned toward last turn (user, 2026-12-22). */
const SWITCH_OUTLOOK = 1.25, SWITCH_PROGRESS = 0.2;
/** Puts last turn's build first again, unless another is done or clearly better. Of finished ones, unless another has more of its core in place. */
function stay(p: Player, all: BuildState[], owned: Unit[]) {
  const i = all.findIndex(s => s.build === BUILDS[(p.counters.aiPlan ?? 0) - 1]), was = all[i], top = all[0];
  if (i > 0 && was.done && !was.build.tempo && !was.build.yields?.includes(top.build.id) && inPlace(was.build, owned) === inPlace(top.build, owned)) { all.unshift(...all.splice(i, 1)); return; }
  if (i <= 0 || top.done || was.progress < 0.5 || was.chance < FORCE_CHANCE) return;
  if (top.outlook > SWITCH_OUTLOOK * was.outlook || top.progress >= was.progress + SWITCH_PROGRESS) return;
  all.unshift(...all.splice(i, 1));
}

/** The last turn the AI starts Bucks: its sales add up, so it is early or not at all (user, 2026-12-22). */
const BUCKS_BY = 6;
/** Whether Bucks can be played: Grass is in, and it was started early, on 3 cheap Stalwart Pokémon, or 2 with a Deerling found (or sold already). */
function bucksOpen(g: Game, p: Player, owned: Unit[]): boolean {
  if (!g.inRotation(BALLERS[0])) return false;
  if (BUILDS[(p.counters.aiPlan ?? 0) - 1]?.id === 'bucks') return true;
  return g.turn <= BUCKS_BY && (!!p.counters.ballers || owned.some(u => BALLERS.includes(u.card)) || owned.filter(u => SHIELDS.includes(u.card)).length >= 3);
}
/** Whether Bucks is the build being played. */
const onBucks = (g: Game, p: Player): boolean => { const top = planOf(g, p); return !!top?.done && top.build.id === 'bucks'; };
/** The Atk and HP the field gains when this Deerling or Sawsbuck is sold now. */
function saleGain(p: Player, name: string, m = 1): number {
  const n = Math.min(KEEP, p.board.filter(u => !BALLERS.includes(u.card)).length), sold = p.counters.ballers ?? 0;
  return n * m * (name === 'Sawsbuck' ? 2 * (2 + sold) : 1 + sold) + 8 * p.board.filter(u => u.card === 'Ivysaur').reduce((k, u) => k + (u.shiny ? 2 : 1), 0);
}
/** The sales a Deerling's lasting improvement is expected to count for: more while Bucks is played. */
const LATER_SALES = 1, LATER_BUCKS = 4;
/** What one more Deerling or Sawsbuck sold is worth, its improvement of the later ones included. */
const saleWorth = (g: Game, p: Player, name: string): number => saleGain(p, name) + Math.min(KEEP, p.board.length) * (onBucks(g, p) ? LATER_BUCKS : LATER_SALES);
/** From this gain on, a running build buys a Deerling like its own fuel. */
const GOOD_SALE = 18;
/** The other Pokémon a Deerling is sold for while the field still has room. */
const SALE_FIELD = 3;
/**
 * Sells a Deerling or Sawsbuck once that gives the field more than its body does. In Bucks also when the ₽ it leaves buys
 * another Pokémon, with 3 others there to gain from it (user, 2026-12-22).
 */
function sellBaller(g: Game, p: Player): boolean {
  const others = p.board.filter(u => !BALLERS.includes(u.card)).length, bucks = onBucks(g, p);
  if (others < (bucks ? SALE_FIELD : KEEP - 1)) return false;
  const u = p.board.find(x => BALLERS.includes(x.card) && (saleGain(p, x.card, x.shiny ? 2 : 1) >= x.atk + x.hp || (bucks && !x.shiny && p.gold >= RULES.buyCost - RULES.sellValue)));
  return !!u && sellOff(g, p, u.uid).ok;
}

interface Plans { all: BuildState[]; started: BuildState[]; first: Map<string, number> }
/** A player's plans this turn, by badge and holdings. The game's `rotation` is shared with its forks, so trial turns reuse them. */
const planCache = new WeakMap<object, Map<number, { turn: number; odds: Map<number, (b: Build) => Odds>; plans: Map<string, Plans> }>>();
/** The last answer of `plans` for each player, with all it was read from: it is asked thousands of times a turn, mostly about the same cards. */
interface LastPlans { rotation: object; turn: number; badge: number; plan: number; ballers: number; units: { u: Unit; card: string; marks: number; magnets: Unit['magnets'] }[]; out: Plans }
const lastPlans = new WeakMap<Player, LastPlans>();
const marksOf = (u: Unit): number => (u.shiny ? 1 : 0) + (u.kw?.includes('shield') ? 2 : 0);
/** Whether the player still has what the last answer was read from. No lists are made: this runs far more often than anything else. */
function samePlans(l: LastPlans, g: Game, p: Player): boolean {
  if (l.rotation !== g.rotation || l.turn !== g.turn || l.badge !== p.badge || l.plan !== (p.counters.aiPlan ?? 0) || l.ballers !== (p.counters.ballers ?? 0)) return false;
  let i = 0;
  const same = (u: Unit) => { const x = l.units[i++]; return x?.u === u && x.card === u.card && x.marks === marksOf(u) && x.magnets === u.magnets; };
  for (const u of p.board) if (!same(u)) return false;
  for (const h of p.hand) if (h.kind === 'unit' && !same(h.unit)) return false;
  if (p.reviving.length) for (const u of onTheWay(p)) if (!same(u)) return false;
  return i === l.units.length;
}
function plans(g: Game, p: Player): Plans {
  const last = lastPlans.get(p);
  if (last && samePlans(last, g, p)) return last.out;
  const out = findPlans(g, p);
  lastPlans.set(p, { rotation: g.rotation, turn: g.turn, badge: p.badge, plan: p.counters.aiPlan ?? 0, ballers: p.counters.ballers ?? 0,
    units: ownedUnits(g, p).map(u => ({ u, card: u.card, marks: marksOf(u), magnets: u.magnets })), out });
  return out;
}
/** The builds this lobby and the copies left still allow, best outlook first, those not started included. The odds are read once a turn and badge. */
function findPlans(g: Game, p: Player): Plans {
  let game = planCache.get(g.rotation);
  if (!game) planCache.set(g.rotation, game = new Map());
  let mine = game.get(p.id);
  if (mine?.turn !== g.turn) game.set(p.id, mine = { turn: g.turn, odds: new Map(), plans: new Map() });
  const owned = ownedUnits(g, p);
  const key = `${p.badge}|${p.counters.aiPlan ?? 0}|${p.counters.ballers ?? 0}|${owned.map(u => (u.shiny ? '*' : '') + u.card + (u.magnets?.map(m => `+${m.card}`).join('') ?? '') + (u.kw?.includes('shield') ? '!' : '')).sort().join(',')}`;
  let now = mine.plans.get(key);
  if (now) return now;
  let odds = mine.odds.get(p.badge);
  if (!odds) mine.odds.set(p.badge, odds = oddsFor(g, p));
  const all = buildStates(owned, b => canFinish(b, owned, n => copiesLeft(g, n)) && (b.id !== 'bucks' || bucksOpen(g, p, owned)), odds);
  stay(p, all, owned);
  now = { all, started: all.filter(s => s.progress > 0), first: new Map() };
  mine.plans.set(key, now);
  return now;
}
/** The builds the AI has started on and could reach, best outlook first (docs/ai-plan.md, Pass 4). */
export const states = (g: Game, p: Player): BuildState[] => plans(g, p).started;
/** What the first core piece of a build not started yet is worth: how far it alone gets the best of those builds, less the more the AI leans elsewhere. */
function firstPiece(g: Game, p: Player, name: string): number {
  const { all, started, first } = plans(g, p);
  const hit = first.get(name);
  if (hit !== undefined) return hit;
  const probe = [{ card: name } as Unit]; // Only the name is read.
  const far = Math.max(0, ...all.filter(s => s.progress === 0 && coreCards(s.build).has(name)).map(s => buildState(s.build, probe).progress));
  // Durant's build is outgrown, so a bot keeps looking for the next one while it runs.
  const v = far * (started[0]?.done && started[0].build.id !== 'durant' ? 0 : 8 - 4 * (started[0]?.progress ?? 0));
  first.set(name, v);
  return v;
}
/** The build the AI has committed to (all core cards), or leans toward (the best outlook). Null before any core piece. */
export const planOf = (g: Game, p: Player): BuildState | null => states(g, p)[0] ?? null;

/** Whether a card is a helper of this build now: some need another card on the field. Annihilape joins any build with 3 Pokémon with Charge on the field (Garchomp's), and stays while there are 2. Arceus helps wherever Ditto or Terapagos would, and neither it nor Terapagos adds to the other's Debuts. */
const helps = (p: Player, b: Build, name: string): boolean => name === 'Annihilape' && b.id !== 'aftermath' ? chargers(p.board) >= (b.helpers.includes(name) || p.board.some(u => u.card === name) ? 2 : 3) : name === 'Arceus' ? ['Ditto', 'Terapagos'].some(n => (b.helpers.includes(n) || inCore(b, n)) && (n === 'Ditto' || !p.board.some(u => u.card === n))) : b.helpers.includes(name) && !(name === 'Terapagos' && p.board.some(u => u.card === 'Arceus')) && (!b.only?.[name] || p.board.some(u => u.card === b.only![name]));
const inCore = (b: Build, name: string): boolean => b.core.some(s => s.includes(name));
/** What the builds add to a card's worth: core cards it still lacks, more copies of `many` cards, helpers; off-build cards lose. */
function buildValue(g: Game, p: Player, name: string, onField: boolean): number {
  const st = states(g, p);
  const top = st[0];
  let v = onField ? 0 : firstPiece(g, p, name);
  if (!top) return v;
  const owned = ownedUnits(g, p);
  for (const s of st) {
    const core = coreCards(s.build);
    if (!core.has(name)) continue;
    // The slot this card fills, or leads to (an earlier stage): is it filled already?
    const leads = (sl: string[]) => sl.includes(name) || sl.some(n => earlier(n).includes(name));
    const filled = s.build.distinct ? !openSlots(s.build, owned).some(leads) : s.build.core.find(leads)!.some(n => owned.some(u => u.card === n));
    const many = s.build.many?.some(n => n === name || earlier(n).includes(name));
    // A weak lean (one early piece of a big build) counts for little; it grows with progress.
    if (s === top) v += onField ? (s.done ? 10 : 8 * s.progress) : !filled ? (s.done ? 8 : 14 * s.progress) : many ? 8 : 0;
    else v += onField ? 2 * s.progress : !filled ? 6 * s.progress : 0;
  }
  const b = top.build;
  const lean = top.done || top.progress >= 0.5;
  if (helps(p, b, name)) v += top.done ? 6 : lean ? 3 : 1;
  // Above another copy of a core card, once the build runs.
  if (top.done && owned.filter(u => u.card === name && (!onField || !p.board.includes(u))).length < bestCount(p, b, name)) v += 20;
  // What the core pays off on (Salamence's Dragons), most while there are too few.
  if (lean && b.needs && follows(b, name) && !inCore(b, name)) v += followers(b, p.board).length < b.needs.n + (onField ? 1 : 0) ? 8 : 2;
  if (TYPE_HELPERS[b.type]?.includes(name) && lean) v += 3;
  // The econ engine pays for any build; a second piece makes it one (user).
  if (b.type !== 'Flying' && ECON_ENGINE.includes(name)) v += owned.some(u => u.card !== name && ECON_ENGINE.includes(u.card)) ? 5 : 3;
  // With a Flying payoff on the field in another build, the Flying core cards it lacks help it too.
  if (!onField && FLYING_CORE.includes(name) && sideFlying(g, p) && !owned.some(u => u.card === name)) v += 8;
  if (top.done && !v && !isType(name, b.type)) v -= onField ? 5 : 3;
  // How the build plays (docs/ai-plan.md): Surge and Suicune want bodies of their type; Dark wants Aftermath fodder.
  if (lean && ((b.id === 'surge' && isType(name, 'Grass')) || (b.id === 'suicune' && isType(name, 'Water')))) v += 3;
  if (lean && (b.id === 'attack' || b.id === 'overflow') && hasTrigger(name, [], 'aftermath')) v += 2;
  // Dark Pokémon have the Atk to beat anything and no HP: each body it brings to a fight is one more hit, worth more as their Atk grows.
  if (lean && b.id === 'attack') v += (DARK_BODIES[name] ?? 0) * Math.min(5, 1 + p.darkBuff[0] / 6);
  // Vikavolt's lasting buff goes to every Bug summoned in a fight as well.
  if (lean && b.id === 'aftermath') v += (BUG_BODIES[name] ?? 0) * Math.min(5, 1 + (p.typeBuff.Bug?.[0] ?? 0) / 6);
  if (lean && b.id === 'eternal' && name === 'Haunter') v += 6; // Sturdy for another Dark Pokémon.
  // Overflow keeps all 7 slots full, so Spectrier's summons overflow: any card that fills a slot is worth more.
  if (lean && b.id === 'overflow' && !onField && p.board.length + g.readyUnits(p).length < RULES.boardSize) v += 4;
  return v;
}

/**
 * Pokémon the AI plays and sells again (docs/ai-plan.md), so another can be bought and played:
 * Deerling and Sawsbuck, once the sale gives more than the body (each Runaway buffs the field and improves later ones); Suicune sells its cheap
 * Water bodies once played (each play grows every Suicune, and a sale gives ₽1 back). TM lines stay: their TMs count too.
 */
function cycleFodder(g: Game, p: Player, u: Unit): boolean {
  if (BALLERS.includes(u.card)) return onBucks(g, p) || (keepersFull(p) && saleGain(p, u.card, u.shiny ? 2 : 1) >= u.atk + u.hp);
  if (u.shiny) return false;
  const pl = planOf(g, p);
  if (!pl || !(pl.done || pl.progress >= 0.5)) return false;
  if (pl.build.type === 'Electric') return ELECTRIC_RUNAWAYS.includes(u.card); // Pichu and Tadbulb: worth their Runaway, not their body.
  if (pl.build.id === 'aftermath') return pl.done && u.card === 'Shelmet'; // Worth its Sturdy, not its body.
  if (pl.build.id === 'suicune') return p.board.some(x => x.card === 'Suicune') && isType(u.card, 'Water') && card(u.card).badge <= 2 && !CARD_FX[u.card]?.move && !card(u.card).evolutions.length;
  return false;
}

// ───────────── Protecting the build's pieces (docs/ai-plan.md, Pass 4) ─────────────

/** The build whose pieces are protected: the top one, once the AI leans at least half way. */
function pieceBuild(g: Game, p: Player): BuildState | null {
  const top = planOf(g, p);
  return top && (top.done || (top.progress >= 0.5 && top.chance >= FORCE_CHANCE)) ? top : null;
}
/** The Pokémon on the field that fill the build's core slots: the best one for each slot. Never sold for a filler. */
function pieces(g: Game, p: Player): Set<Unit> {
  const out = new Set<Unit>(), top = pieceBuild(g, p);
  if (!top) return out;
  const cards = new Set<string>();
  for (const slot of top.build.core) {
    const u = p.board.filter(x => slot.some(n => holds(x, n)) && !out.has(x) && !(top.build.distinct && cards.has(x.card) && !top.build.copies?.includes(x.card)) && !cycleFodder(g, p, x))
      .sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g))[0];
    if (u) { out.add(u); cards.add(u.card); }
  }
  // Raikou and what triggers its Debut again every turn (Audino, Electivire) grow the hand together: the best of each stays.
  const has = (n: string) => p.board.filter(x => x.card === n).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g))[0];
  const raikou = top.build.id === 'handbuff' ? has('Raikou') : undefined, again = ['Audino', 'Electivire'].map(has).filter((x): x is Unit => !!x);
  if (raikou && again.length) for (const x of [raikou, ...again]) out.add(x);
  return out;
}
/** What a card does after it is played: with none of these, only its body is left on the field. */
const STAYS_USEFUL = ['kw', 'rest', 'prankster', 'aftermath', 'strike', 'moxie', 'retaliate', 'activate', 'room', 'gainAtk', 'tally', 'training', 'keeps', 'on', 'extra', 'move', 'anticipation'] as const;
/** A cycle card whose effect is over (Shellder, Comfey): a plain body, unless something on the field triggers its Debut again. */
function spent(p: Player, name: string): boolean {
  const fx = CARD_FX[name];
  if (!playEffect(name) || STAYS_USEFUL.some(k => fx[k])) return false;
  return !(fx.debut && isType(name, 'Electric') && p.board.some(u => u.card === 'Electivire' || u.card === 'Audino'));
}
/**
 * What a Pokémon is to the build: 3 the best one in a core slot, 2 any other core card (a second copy, a stage on the way),
 * 2.5 the build's best helper, 1 any other helper, 0 anything else. Only those at 0 are judged by their stats (user, 2026-12-22): a build is at most 6 core cards
 * and helpers, so slot 7 always holds one of the others, or the weakest helper. Once every core slot is filled, a second copy
 * or a stage on the way is one of the others too, unless the build wants several (user, 2026-12-22).
 */
function buildRank(g: Game, p: Player, u: Unit, keep = pieces(g, p)): number {
  if (keep.has(u)) return 3;
  const top = pieceBuild(g, p);
  if (!top || cycleFodder(g, p, u)) return 0;
  if (coreCards(top.build).has(u.card) && !(top.build.exact && top.done && !inCore(top.build, u.card))) {
    // Once Bucks has grown its field, a fresh Minior is judged by its stats like any other.
    const wanted = (openSlots(top.build, p.board).length > 0 && !(top.build.single?.includes(u.card) && [...keep].some(x => x.card === u.card))) || !(top.build.tempo && g.turn >= BUCKS_LEVELS) && top.build.many?.some(n => n === u.card || earlier(n).includes(u.card));
    if (wanted || collecting(g, p).has(u.card)) return 2;
  }
  if (isBest(p, top.build, u.card) && p.board.every(x => x === u || x.card !== u.card || unitScore(p, x, g) <= unitScore(p, u, g))) return 2.5;
  // The Pokémon the core pays off on count as helpers, as many as the build needs: the strongest on the field.
  const { needs } = top.build;
  if (top.build.id === 'excavate' && top.done && u.shiny) return 1; // Its payoffs count Shinies, whatever they are.
  if (needs && follows(top.build, u.card, u.taught, stalwart(u))) {
    const field = followers(top.build, p.board).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g)).slice(0, needs.n);
    if (field.includes(u) || (field.length < needs.n && !p.board.includes(u))) return 1;
    if (field.length >= needs.n) return (needs.shield && metagross(p)) || otherCore(g, p, top, u) ? 1 : 0; // Each Metal Coat is for all of them.
  }
  if (top.build.id === 'aftermath' && isType(u.card, 'Bug') && grownBugs(g, p)) return 1; // Its growth is on every one of them.
  if (helps(p, top.build, u.card) && !spent(p, u.card)) return 1;
  if (keywordValue(g, p, u.card, u) > 0) return 1; // Raichu counts it.
  return otherCore(g, p, top, u) ? 1 : 0;
}
/** Whether this is the best copy of a core card of another build that runs: it stays like a helper, so a lone Suicune doesn't cost the field its Wishiwashi. */
function otherCore(g: Game, p: Player, top: BuildState, u: Unit): boolean {
  if (top.build.id === 'magnets' && top.done) return false; // Every Pokémon on its field has grown: a fresh one is judged by its stats.
  return states(g, p).some(s => s !== top && s.done && s.build.core.some(slot => slot.includes(u.card)))
    && p.board.every(x => x === u || x.card !== u.card || unitScore(p, x, g) <= unitScore(p, u, g));
}
/** The order Pokémon are given up in: those outside the build first, then its helpers, then its core; the weakest first within each. */
function byLeastKept(g: Game, p: Player, units: Unit[]): Unit[] {
  const keep = pieces(g, p);
  return units.map(u => ({ u, rank: buildRank(g, p, u, keep), v: unitScore(p, u, g) })).sort((a, b) => a.rank - b.rank || a.v - b.v).map(x => x.u);
}
/** Whether `u` may take the place of `out`: never a card that means less to the build, whatever its stats. */
const mayReplace = (g: Game, p: Player, u: Unit, out: Unit) => buildRank(g, p, out) < 3 && buildRank(g, p, u) >= buildRank(g, p, out);
/** Whether `u` should have the slot `out` holds: what means more to the build goes first, then the stronger. */
function beats(g: Game, p: Player, u: Unit, out: Unit): boolean {
  if (!mayReplace(g, p, u, out)) return false;
  // A summoner that has a target comes before anything outside the build.
  return (HAND_SUMMONERS.includes(u.card) && buildRank(g, p, out) < buildRank(g, p, u) && summonTargets(g, p).length >= summonDemand(g, p)) || unitScore(p, u, g) > unitScore(p, out, g);
}
/** Below this much life, the fight at hand comes before the build. */
const DESPERATE = 8;
/** Whether this card fills a core slot nothing in `owned` fills yet, so it goes in over any Pokémon that isn't a piece itself. */
function fillsCore(g: Game, p: Player, name: string, owned: Unit[]): boolean {
  const top = pieceBuild(g, p);
  if (!top || (!p.rival && p.hp + p.armor <= DESPERATE)) return false;
  return openSlots(top.build, owned).some(s => s.includes(name));
}
/** Whether this card finishes a build while none runs but Durant's, which is outgrown: its odds of turning up no longer matter once it is there (an Audino, beside Raichu). */
function finishes(g: Game, p: Player, name: string, owned: Unit[]): boolean {
  if (!p.rival && p.hp + p.armor <= DESPERATE) return false;
  const st = states(g, p);
  if (st.some(s => s.done && s.build.id !== 'durant')) return false;
  const near = new Set(st.filter(s => !s.build.tempo && s.progress >= 0.5 && s.build.core.some(slot => slot.includes(name))).map(s => s.build));
  return near.size > 0 && buildStates([...owned, { uid: -1, card: name, atk: 0, hp: 0, shiny: false, kw: [], taught: [] } as unknown as Unit]).some(s => s.done && near.has(s.build));
}
/** How many of a build's `best` card it wants whatever their stats: one helper, two of a core card. */
const bestCount = (p: Player, b: Build, name: string): number => (!isBest(p, b, name) ? 0 : coreCards(b).has(name) && !b.single?.includes(name) ? 2 : 1);
const isBest = (p: Player, b: Build, name: string): boolean => !!b.best?.includes(name) && (!b.only?.[name] || p.board.some(u => u.card === b.only![name]));
/** Whether a build that runs wants this `best` card, and `owned` has too few: it goes in over any Pokémon that isn't a core piece, whatever its stats (Oranguru, for Oricorio; a second Greninja). */
function bestHelper(g: Game, p: Player, name: string, owned: Unit[]): boolean {
  const top = planOf(g, p);
  return !!top?.done && (!!p.rival || p.hp + p.armor > DESPERATE) && owned.filter(u => u.card === name).length < bestCount(p, top.build, name);
}
/** Pokémon with Charge the player has, Annihilape's own payoff: on the field, or in the hand too. */
const chargers = (units: Unit[]): number => units.filter(u => u.card !== 'Annihilape' && hasTrigger(u.card, u.taught, 'strike', u.magnets)).length;
/** Primeape, for Annihilape: collected with 2 Pokémon with Charge on the field, before any build runs. */
function primeapes(g: Game, p: Player): string[] {
  const owned = ownedUnits(g, p);
  return !planOf(g, p)?.done && chargers(p.board) >= 2 && owned.some(u => u.card === 'Primeape' && !u.shiny) && !owned.some(u => u.card === 'Annihilape') ? ['Primeape'] : [];
}
/** The earlier stages the AI is collecting for a triple that fills an open core slot (Luxio, for Luxray). They are bought like a missing core piece. */
function collecting(g: Game, p: Player): Set<string> {
  const top = pieceBuild(g, p), owned = ownedUnits(g, p);
  if (!p.rival && p.hp + p.armor <= DESPERATE) return new Set();
  if (!top?.build.triple) return new Set(primeapes(g, p));
  const pre = openSlots(top.build, owned).flatMap(slot => tripling(top.build, slot, owned));
  // Ogerpon is the third copy of any Grass Pokémon.
  if (pre.some(n => isType(n, 'Grass') && owned.filter(u => u.card === n && !u.shiny).length === 2)) pre.push('Ogerpon');
  return new Set(pre.filter(n => supported(g, p, n)));
}

// ───────────── The Grass Mart: Indeedee and Lilligant grow it, Tapu Bulu and Tropius take it ─────────────

const onShopbuff = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'shopbuff' && (top.done || top.progress >= 0.5); };
/** Whether the Grass Pokémon in the Mart are worth growing: their build is on, or a grower is on a field with 3 Grass Pokémon. */
const growsMart = (g: Game, p: Player): boolean =>
  onShopbuff(g, p) || (p.board.some(u => GROWERS.includes(u.card)) && p.board.filter(u => isType(u.card, 'Grass')).length >= 3);
/** The last turn on which growing the Mart still pays back. */
const GROW_UNTIL = 15;
/** What Indeedee or Lilligant adds beyond its body (0 for any other card): +3/+3 on each Grass Pokémon bought later, for each Grass Pokémon played or item used in a turn. */
function growerValue(g: Game, p: Player, name: string): number {
  if (!GROWERS.includes(name) || g.turn > GROW_UNTIL) return 0;
  const grass = p.board.filter(u => isType(u.card, 'Grass') && !GROWERS.includes(u.card)).length;
  if (grass < 2 && !onShopbuff(g, p)) return 0;
  return 3 * Math.min(4, name === 'Indeedee' ? grass : Math.max(2, p.counters.aiItems ?? 0));
}
// ───────────── Gems: what the rest-of-game bonus is worth ─────────────

const GEM_BUILDS = ['gems-okidogi', 'gems-annihilape', 'lucario'];
/** Whether Gems matter to this player: a Gem build is on, or 3 Fighting Pokémon are on the field. */
function usesGems(g: Game, p: Player): boolean {
  const top = planOf(g, p);
  return (!!top && GEM_BUILDS.includes(top.build.id) && (top.done || top.progress >= 0.5)) || (!top?.done && p.board.filter(u => isType(u.card, 'Fighting')).length >= 3);
}
const GEM_MOST = 20;
/** What one Gem from the hand gives the field, in Atk and HP: twice with Lucario to pass it on (three times with a Shiny one), all of it again with Oranguru, +2/+2 more with Feraligatr. */
function gemFromHand(g: Game, p: Player): number {
  const lucario = p.board.filter(u => u.card === 'Lucario').reduce((n, u) => Math.max(n, u.shiny ? 2 : 1), 0);
  const cast = p.board.filter(u => u.card === 'Feraligatr').reduce((n, u) => n + (u.shiny ? 2 : 1), 0);
  return ((2 + p.gemBonus[0] + p.gemBonus[1]) * (1 + lucario) + 4 * cast) * (1 + g.extraTimes(p, 'use'));
}
/** The Gems playing a card puts in the hand. */
function gemsGiven(g: Game, p: Player, name: string): number {
  const own = name === 'Riolu' ? 2 * (1 + g.extraTimes(p, 'debut')) : name === 'Hawlucha' ? 3 : name === 'Mankey' ? 4 : 0;
  return own + (isType(name, 'Fighting') ? p.board.filter(u => u.card === 'Miltank').reduce((n, u) => n + (u.shiny ? 2 : 1), 0) : 0);
}
/** The Gems a turn a Lucario field is expected to use, for what the lasting bonus is worth; and the last turn it still pays back. */
const GEMS_A_TURN = 6, GEM_UNTIL = 14;
/** What an extra +1 on every Gem gives over the turns left. */
const gemPoint = (g: Game, p: Player): number =>
  GEMS_A_TURN * Math.max(0, Math.min(4, GEM_UNTIL - g.turn)) * (1 + p.board.reduce((n, u) => Math.max(n, u.card === 'Lucario' ? (u.shiny ? 2 : 1) : 0), 0)) * (1 + g.extraTimes(p, 'use'));
const hasLucario = (p: Player): boolean => p.board.some(u => u.card === 'Lucario');
/** What Annihilape loses with fewer than 2 Pokémon with Charge to set it off: no field wants its 5/5 body. */
const NO_CHARGE = 40;
const LUCARIO_FRIENDS = ['Oranguru', 'Miltank', 'Feraligatr', 'Terapagos'];
/** What the bonus the player's Gems have already adds to a card that uses Gems in combat (0 for any other card). */
function gemValue(p: Player, name: string): number {
  const bonus = p.gemBonus[0] + p.gemBonus[1];
  // Annihilape's plain Gems count too: they, not its body, are why it stays.
  if (name === 'Annihilape') { const n = chargers(p.board); return n < 2 ? 0 : Math.min(GEM_MOST, 0.375 * Math.min(4, n) * Math.min(6, p.board.length) * (bonus + 2)); }
  const charge = name !== 'Annihilape' && p.board.some(u => u.card === 'Annihilape') && hasTrigger(name, [], 'strike') ? 4 : 0;
  // Lucario: worth the Gems it doubles, most beside what gives or repeats them.
  if (name === 'Lucario') {
    const field = p.board.filter(u => u.card !== name), givers = field.filter(u => LUCARIO_FRIENDS.includes(u.card)).length;
    const fed = givers || field.filter(u => isType(u.card, 'Fighting')).length >= 2;
    return p.board.filter(u => u.card === name).length > 1 || !fed ? 0 : charge + Math.min(GEM_MOST, (2 + bonus) * (2 + 2 * givers));
  }
  if (!bonus) return charge;
  const others = Math.min(6, p.board.filter(u => u.card !== name).length), fighting = Math.min(6, p.board.filter(u => u.card !== name && isType(u.card, 'Fighting')).length);
  const gems = name === 'Okidogi' ? 3 * fighting : name === 'Machamp' ? 2 * others 
    : name === 'Toxicroak' ? (p.board.some(u => u.card === 'Annihilape') ? 3 * others : p.board.some(u => u.card === 'Okidogi') ? 3 * fighting : 0) : name === 'Primeape' ? 4 : 0;
  return charge + Math.min(GEM_MOST, 0.25 * gems * bonus);
}
/** Cards that raise the bonus for the rest of the game when played, by how much they are worth to a field that uses Gems. */
const GEM_RAISERS: Record<string, number> = { Buzzwole: 12, Mankey: 8, Timburr: 4 };

/** The most Atk and HP a Mart Pokémon has. */
const martMost = (p: Player): number => Math.max(0, ...p.shop.map(s => (s ? card(s.card).atk + card(s.card).hp + s.atk + s.hp : 0)));

/** A Mart Pokémon this big (Atk + HP) is worth Tropius's ₽1 at once; a smaller one, only with the last ₽ that pays for both. */
const PRISON_BIG = 24;
/** Tropius: arms its Activate and buys the biggest Mart Pokémon the AI can pay for, every turn. */
function prisonBuy(g: Game, p: Player): boolean {
  const t = p.board.find(u => u.card === 'Tropius' && g.activateInfo(p, u)?.usable);
  if (!t || p.hand.length >= RULES.handSize) return false;
  const size = (s: ShopSlot) => card(s.card).atk + card(s.card).hp + s.atk + s.hp;
  const big = p.shop.filter((s): s is ShopSlot => !!s && !g.buysWithRecoil(s) && supported(g, p, s.card) && g.buyCost(p, s) + 1 <= p.gold).sort((a, b) => size(b) - size(a))[0];
  if (!big || (size(big) < PRISON_BIG && p.gold > 2 * RULES.buyCost)) return false;
  if (!g.activate(p.id, t.uid).ok) return false;
  resolvePending(g, p);
  return g.buy(p.id, p.shop.indexOf(big)).ok;
}

/** Points a fossil loses for each turn until its Pokémon is there. */
const FOSSIL_WAIT = 3;
/** And those it loses when the same fossil is reviving already, so it brings no Pokémon of its own. */
const FOSSIL_HURRY = 12;
/** How much a Pokémon card is worth to this player right now. */
export function cardScore(g: Game, p: Player, name: string, bonus: [number, number] = [0, 0]): number {
  const c = card(name);
  // A fossil is worth the Pokémon it becomes, less for each turn that takes, and what reviving it pays. Another one of a fossil already reviving only saves it a turn.
  if (c.fossil) {
    const hurries = p.reviving.some(r => r.fossil === name && r.left > 0);
    return cardScore(g, p, c.fossil.into, bonus) - FOSSIL_WAIT * c.fossil.turns - (hurries ? FOSSIL_HURRY : 0) + (hurries ? 0 : reviveGain(p));
  }
  const stats = c.atk + c.hp + bonus[0] + bonus[1];
  let s = stats + (idle(p, name) ? 0 : textValue(name) * 0.8) + c.badge * 1.5;
  const types = boardTypes(p);
  for (const t of leadTypes(c.name)) if (t !== 'Normal') s += Math.min(3, types.get(t) ?? 0) * 1.2;
  const owned = ownedUnits(g, p).filter(u => u.card === name && !u.shiny).length;
  if (owned === 1) s += 4;
  if (owned === 2) s += 12;
  if (c.legendary) s += 2;
  // Nessa leans toward Atk until her field reaches the Atk that opens her skill.
  if (p.skill === 'Nessa' && !p.counters.ambition) s += 0.6 * (c.atk + bonus[0]);
  s += passiveValue(g, p, name) + counterValue(g, p, name) + followerValue(g, p, c.badge) + bargainValue(g, p) + (owned ? 0 : dancerValue(g, p, name) + growerValue(g, p, name)) + gemValue(p, name) + ampValue(p, name) + overflowValue(p, name) + rattataValue(p, name) + antValue(p, name) + antPlay(p, name) + swarmValue(g, p, name) + raichuValue(g, p, name, false) + keywordValue(g, p, name) + wingValue(g, p, name) + rellorValue(g, p, name) + castValue(g, p, name) + coatValue(g, p, name) + psychicValue(g, p, name) + groundValue(g, p, name);
  if (name === 'Klefki') s += magnetText(g, p, name);
  if (name === 'Annihilape' && chargers(ownedUnits(g, p)) < 2) s -= NO_CHARGE;
  if (name === 'Primeape' && !planOf(g, p)?.done && chargers(p.board) >= 2) s += 6;
  if (BALLERS.includes(name) && onBucks(g, p)) s += Math.min(20, saleWorth(g, p, name) / 2);
  return s + buildValue(g, p, name, false);
}

// ───────────── Passive and start-of-game trainers (docs/ai-plan.md, step 4) ─────────────

/** Sonia's line: her starter and what it evolves into. */
function soniaLine(p: Player): string[] {
  if (!p.starter) return [];
  const out = [p.starter];
  for (let i = 0; i < out.length; i++) for (const e of card(out[i]).evolutions) if (!out.includes(e.to)) out.push(e.to);
  return out;
}

// ───────────── Oricorio: every card used on it buffs the Mart for the rest of the game ─────────────

const DANCER = 'Oricorio (Baile Style)';
/** Cards that sell their target or turn it into another Pokémon, so never for Oricorio. */
export const LOSES_TARGET = ['Baton Pass', 'Rare Candy'];
/** The Oricorio on the field to use a card on, a Shiny one first. */
const dancer = (p: Player, f: (u: Unit) => boolean = () => true): Unit | undefined =>
  p.board.filter(u => u.card === DANCER && f(u)).sort((a, b) => Number(b.shiny) - Number(a.shiny))[0];
/** Whether this hand card, used on a Pokémon, can go to Oricorio. */
const feedsDancer = (h: HandCard): boolean =>
  h.kind === 'gem' || (h.kind === 'move' && !!CARD_FX[h.from].move?.aimed) || (h.kind === 'item' && !!ITEM_FX[h.item]?.target && !LOSES_TARGET.includes(h.item));
/** What Oricorio adds to a field (0 for any other card): more with cards to use on it, TMs that come every turn, and Oranguru to repeat them. */
function dancerValue(g: Game, p: Player, name: string): number {
  if (name !== DANCER) return 0;
  const cards = p.hand.filter(feedsDancer).length + p.board.filter(u => CARD_FX[u.card]?.move?.aimed).length;
  return (3 + Math.min(6, 1.5 * cards)) * (1 + 0.5 * g.extraTimes(p, 'use'));
}
/** What a trainer's passive adds to a Pokémon card. */
function passiveValue(g: Game, p: Player, name: string): number {
  switch (p.skill) {
    // Erika: every 3rd Grass Pokémon played makes the next badge ₽3 cheaper; the one that lands it counts most.
    case 'Erika': return isType(name, 'Grass') ? (g.overgrowth(p) === RULES.overgrowthGrass - 1 ? 6 : 3) : 0;
    // Skyla gets ₽1 back for each Flying Pokémon she buys.
    case 'Skyla': return isType(name, 'Flying') ? 3 : 0;
    // Sonia holds the copies of her line for the triple.
    case 'Sonia': return soniaLine(p).includes(name) ? 6 : 0;
    default: return 0;
  }
}

/** Canari: what is bought counts toward the next Present by its badge; the buy that lands it counts most (about a Discover's worth). */
function followerValue(g: Game, p: Player, badge: number): number {
  if (p.skill !== 'Canari') return 0;
  return badge >= g.followerLeft(p) ? 7 + 0.4 * badge : 0.4 * badge;
}

/** Whitney: the buy that lands her copy is worth about half another card, since the copy is a random one of the 3. */
function bargainValue(g: Game, p: Player): number {
  if (p.skill !== 'Whitney' || g.bargainDone(p)) return 0;
  return g.bargainLeft(p) === 1 && p.hand.length < RULES.handSize - 1 ? 5 : 1;
}

/** Acerola guesses every turn: it is free. A bot knows the answer only if it fought that opponent last combat, as you would; otherwise it's a coin flip. */
function premonition(g: Game, p: Player): boolean {
  if (!g.skillInfo(p).usable) return false;
  const foe = g.premonitionFoe(p)!, met = foe.id !== null && p.lastOpponents[p.lastOpponents.length - 1] === foe.id;
  if (!g.useSkill(p.id).ok) return false;
  const pd = p.pending[0];
  const known = met && pd?.kind === 'option' ? pd.options.findIndex(n => foe.had.includes(n)) : -1;
  g.choose(p.id, known >= 0 ? known : g.rng.int(2));
  return true;
}

/** Slither Wing on the field: each item used on it gives +3/+3 to every Bug (doubled when it's Shiny), for the rest of the game. */
const slitherWing = (p: Player) => p.board.filter(u => u.card === 'Slither Wing').sort((a, b) => Number(b.shiny) - Number(a.shiny))[0];
/** Metagross on the field: each item used on it is a Metal Coat for every Pokémon with Stalwart. */
const metagross = (p: Player) => p.board.filter(u => u.card === 'Metagross').sort((a, b) => Number(b.shiny) - Number(a.shiny))[0];
/** What one card used on Metagross is worth to the field, and the most it counts for. */
function coatGain(g: Game, p: Player): number {
  const m = metagross(p);
  if (!m) return 0;
  const [a, h] = itemExtra(p), shields = p.board.filter(u => unitKeywords(u).includes('shield')).length;
  return Math.min(COAT_MOST, STAT_WORTH * (6 + a + h) * shields * (m.shiny ? 2 : 1) * (1 + g.extraTimes(p, 'use')));
}
const COAT_MOST = 40;
/** Whether Metagross's build leads, with it on the field. */
const onCoat = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'metalcoat' && (top.done || top.progress >= 0.5) && !!metagross(p); };
/** Items worth buying for its field though they aren't used on it: they grow the Pokémon with Stalwart themselves. */
const COAT_ITEMS = ['Metal Coat', 'Dragon Fang'];
/** The cards a turn Metagross is expected to get at least, the turns a Pokémon with Stalwart gains from them, and the most that counts for. */
const COAT_USES = 3, COAT_TURNS = 2, COAT_BODY = 30;
/** What +1 on every Mart item gives the field through the Metal Coats to come. */
const coatPoint = (g: Game, p: Player): number => (onCoat(g, p)
  ? STAT_WORTH * p.board.filter(stalwart).length * (metagross(p)!.shiny ? 2 : 1) * Math.max(COAT_USES, p.counters.aiCasts ?? 0) * Math.max(1, Math.min(POWER_TURNS, LAST_TURN + 1 - g.turn)) : 0);
/** What the Metal Coats to come give a Pokémon with Stalwart, while Metagross's build leads. */
function coatValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!(u ? stalwart(u) : cardKeywords(name).includes('shield')) || !onCoat(g, p)) return 0;
  const [a, h] = itemExtra(p), uses = Math.max(COAT_USES, p.counters.aiCasts ?? 0);
  return Math.min(COAT_BODY, STAT_WORTH * (6 + a + h) * (metagross(p)!.shiny ? 2 : 1) * uses * COAT_TURNS);
}
const bugs = (p: Player): number => p.board.filter(u => isType(u.card, 'Bug')).length;
/** Whether Slither Wing's build leads, with it on the field. */
const onWing = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'slitherwing' && (top.done || top.progress >= 0.5) && !!slitherWing(p); };
/** What one card used on Slither Wing is worth to the field: half the Atk and HP its Bugs gain for good. */
const wingGain = (g: Game, p: Player): number => { const w = slitherWing(p); return w ? 3 * bugs(p) * (w.shiny ? 2 : 1) * (1 + g.extraTimes(p, 'use')) : 0; };
/** The other Bugs that make a Slither Wing worth having in any build. */
const WING_BUGS = 3;
/** The cards a turn it is expected to get before it is there, and the most it, or the bodies a Bug brings, count for. */
const WING_USES = 3, WING_MOST = 40, BODIES_MOST = 60;
/** Slither Wing: worth what it gives the Bugs beside it each turn. While its build leads, a Bug that summons is worth the lasting buff its bodies have. */
function wingValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (name === 'Slither Wing') {
    const others = p.board.filter(x => x !== u && isType(x.card, 'Bug') && x.card !== name).length;
    return others < WING_BUGS || p.board.some(x => x !== u && x.card === name) ? 0 : Math.min(WING_MOST, 3 * others * WING_USES);
  }
  const buff = BUG_BODIES[name] && onWing(g, p) ? p.typeBuff.Bug : undefined;
  return buff ? Math.min(BODIES_MOST, 0.25 * (buff[0] + buff[1]) * BUG_BODIES[name]) : 0;
}
/** The cards for Slither Wing that playing this Pokémon gives. */
const wingCards = (g: Game, p: Player, name: string): number => (WING_CARDS[name] ?? 0) * (CARD_FX[name]?.debut ? 1 + g.extraTimes(p, 'debut') : 1);
// Rabsca: its Rellor has +2/+2 for each Mart item used this game.
/** Whether Rabsca's build leads, with it on the field. */
const onRabsca = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'rabsca' && (top.done || top.progress >= 0.5) && p.board.some(u => u.card === 'Rabsca'); };
/** Every Rabsca on the field, a Shiny one twice. */
const rabscas = (p: Player, not?: Unit): number => p.board.filter(u => u.card === 'Rabsca' && u !== not).reduce((n, u) => n + (u.shiny ? 2 : 1), 0);
/** The Rellor a fight brings: one from each Rabsca, one more from Ninjask and Accelgor, all again with Ditto. */
const rellors = (g: Game, p: Player): number =>
  !rabscas(p) ? 0 : (rabscas(p) + p.board.filter(u => u.card === 'Ninjask' || u.card === 'Accelgor').length) * (1 + g.extraTimes(p, 'aftermath'));
/** Half the Atk and HP one more item gives them, and the most it counts for: as much as for Slither Wing. */
const rellorGain = (g: Game, p: Player): number => (onRabsca(g, p) ? Math.min(RELLOR_ITEM, 2 * rellors(g, p)) : 0);
const RELLOR_ITEM = 15, RELLOR_MOST = 30;
/** What Rabsca, and the cards that bring more Rellor, are worth by the items used so far, unless another build runs. */
function rellorValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!['Rabsca', 'Ditto', 'Arceus', 'Ninjask', 'Accelgor'].includes(name)) return 0;
  const top = planOf(g, p);
  if (top?.done && top.build.id !== 'rabsca') return 0;
  const one = 2 + 2 * (p.counters.martUsed ?? 0);
  if (name === 'Rabsca') return Math.min(RELLOR_MOST, one * (1 + g.extraTimes(p, 'aftermath')));
  return Math.min(RELLOR_MOST, one * (triggersAgain(name, 'aftermath') ? rabscas(p) : Math.min(1, rabscas(p)))) * (p.board.some(x => x !== u && x.card === name) ? 0 : 1);
}
/** Items worth buying for it though they aren't used on it: they give such items, rerolls to find them, or the same buff. */
const WING_ITEMS = ['Dire Hit', 'Poké Radar', 'Silver Powder'];
/** Whether an item is one Slither Wing's build spends its ₽ on. */
const feedsWing = (name: string): boolean => name in PAYS_BACK || WING_ITEMS.includes(name) || (!!ITEM_FX[name]?.target && !LOSES_TARGET.includes(name));

// ───────────── Feraligatr: every card used from the hand on a Pokémon gives it +2/+2 for good ─────────────

/** What one card used on a friendly Pokémon gives through Feraligatr, in half Atk and HP: all of it again with Oranguru. */
const castGain = (g: Game, p: Player): number => 2 * p.board.reduce((n, u) => n + (u.card === 'Feraligatr' ? (u.shiny ? 2 : 1) : 0), 0) * (1 + g.extraTimes(p, 'use'));
/** Whether Feraligatr's build leads, with one on the field. */
const onCards = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'cardplay' && (top.done || top.progress >= 0.5) && castGain(g, p) > 0; };
/** The turns a card that comes every turn, or a Feraligatr, is expected to pay for; the cards a turn it counts on at least, and the most it is worth. */
const CAST_TURNS = 3, CASTS = 3, CAST_MOST = 40;
/** What a Pokémon adds to the build beyond its body: Feraligatr by the cards used in a turn, a Pokémon with an aimed TM by its card each turn, Wailord by the TM it gives back. */
function castValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!onCards(g, p)) return 0;
  const repeat = 1 + g.extraTimes(p, 'use');
  if (name === 'Feraligatr') return Math.min(CAST_MOST, 2 * repeat * CAST_TURNS * Math.max(CASTS, p.counters.aiCasts ?? 0));
  const tms = p.board.filter(x => x !== u && CARD_FX[x.card]?.move?.aimed).length;
  const cards = CARD_FX[name]?.move?.aimed || name === 'Delibird' ? 1 : name === 'Wailord' && tms && !p.board.some(x => x !== u && x.card === name) ? 1 : 0;
  return Math.min(CAST_MOST, cards * castGain(g, p) * CAST_TURNS);
}
/** The Pokémon a card goes on: the smallest one that stays, so the whole field grows. */
function castTarget(g: Game, p: Player, f: (u: Unit) => boolean = () => true): Unit | undefined {
  const size = (u: Unit) => u.atk + u.hp - u.temp.atk - u.temp.hp;
  const stay = keepers(g, p).filter(f);
  return (stay.length ? stay : p.board.filter(f)).sort((a, b) => size(a) - size(b))[0];
}

// ───────────── Counters against the next opponent (docs/ai-plan.md, step 4b) ─────────────

/** The field the AI fights next: the fights are drawn as the turn opens. */
export function nextFoe(g: Game, p: Player): Unit[] | null {
  const pair = g.nextPairs?.find(([a, b]) => a === p || b === p);
  if (!pair) return null;
  const foe = pair[0] === p ? pair[1] : pair[0];
  return foe === 'ghost' ? g.ghost?.board ?? null : foe.board;
}

/** Zangoose and Bouffalant against big Pokémon; Silvally (and Type: Null, its line) against small summons and walls. */
function counterValue(g: Game, p: Player, name: string): number {
  if (!['Zangoose', 'Bouffalant', 'Silvally', 'Type: Null'].includes(name)) return 0;
  const foe = nextFoe(g, p);
  if (!foe?.length) return 0;
  if (name === 'Zangoose' || name === 'Bouffalant') {
    // Big: well above what the AI's own Pokémon have on average.
    const mine = p.board.length ? p.board.reduce((s, u) => s + u.atk + u.hp, 0) / p.board.length : 10;
    return Math.min(12, foe.filter(u => u.atk + u.hp >= Math.max(16, mine * 1.6)).length * 4);
  }
  const walls = foe.filter(u => { const k = unitKeywords(u); return k.includes('taunt') || k.includes('revive') || k.includes('resilient'); }).length;
  const summons = foe.filter(u => SUMMONS_MORE.includes(u.card)).length;
  const v = Math.min(12, (walls + summons) * 2);
  return name === 'Type: Null' ? v / 2 : v;
}
/** The Dark bodies a card brings to a fight besides itself: what it summons, and its own or their Sturdy. */
const DARK_BODIES: Record<string, number> = { Houndoom: 3, Houndour: 2, Houndstone: 2, Hoopa: 2, Honedge: 1, Haunter: 1, Gastly: 1 };
/** The Bugs a card brings to a fight besides itself. */
const BUG_BODIES: Record<string, number> = { Beedrill: 4, Vespiquen: 2, Centiskorch: 1, Kakuna: 1, Rabsca: 1, Wimpod: 1 };
/** Pokémon whose Aftermath or Retaliate summons more. */
const SUMMONS_MORE = ['Houndour', 'Houndoom', 'Houndstone', 'Hoopa', 'Aegislash', 'Mienshao', 'Greavard'];

/** Lusamine gets ₽1 back for each sale, so she replaces a Pokémon for less; so does Elesa, on the sale that completes her counter. */
const replaceMargin = (g: Game, p: Player, out?: Unit) => (p.skill === 'Lusamine' || highwayDue(g, p) ? 0 : 3) - (out && hangry(g, p) ? HANGRY_WORTH * (out.atk + out.hp) : 0);
/** Marnie: whether her skill can still take this turn's sale, and what each Atk and HP it passes on counts for against a point of `unitScore`. */
const HANGRY_WORTH = 0.6;
const hangry = (g: Game, p: Player) => p.skill === 'Marnie' && g.skillInfo(p).usable;
/** Sells a Pokémon from the field. Marnie's first sale of a turn goes through Hangry Mode, which gives the same ₽. */
const sellOff = (g: Game, p: Player, uid: number) => (hangry(g, p) ? g.useSkill(p.id, uid) : g.sell(p.id, uid));

export function unitScore(p: Player, u: Unit, g?: Game): number {
  const c = card(u.card);
  let s = u.atk + u.hp + (idle(p, u.card, u) ? 0 : textValue(u.card) * 0.8) + c.badge * 1.5;
  if ((u.shiny && !alwaysShiny(u.card)) || c.special) s += 6;
  for (const t of leadTypes(c.name)) if (t !== 'Normal') s += Math.min(3, (boardTypes(p).get(t) ?? 1) - 1) * 1.2;
  if (!g) return s;
  s += mergedValue(g, p, u);
  if (p.board.includes(u) && cycleFodder(g, p, u)) return s - 12;
  if (p.skill === 'Sonia' && soniaLine(p).includes(u.card)) s += 8;
  if (p.skill === 'Penny') s += hackValue(u.kw, u.atk, c.badge);
  s += counterValue(g, p, u.card) + dancerValue(g, p, u.card) + growerValue(g, p, u.card) + gemValue(p, u.card) + ampValue(p, u.card) + overflowValue(p, u.card) + rattataValue(p, u.card) + antValue(p, u.card, u) + swarmValue(g, p, u.card, u) + raichuValue(g, p, u.card, true) + keywordValue(g, p, u.card, u) + wingValue(g, p, u.card, u) + rellorValue(g, p, u.card, u) + castValue(g, p, u.card, u) + coatValue(g, p, u.card, u) + psychicValue(g, p, u.card, u) + groundValue(g, p, u.card, u) + shinyValue(g, p, u);
  return s + buildValue(g, p, u.card, true);
}

// ───────────── Magnet Pull: the text of the cards merged onto a Pokémon ─────────────

/** The turns a text that pays every turn is expected to go on for: at most this many, up to LAST_TURN. */
const MERGED_TURNS = 3;
const turnsToPay = (g: Game): number => Math.max(1, Math.min(MERGED_TURNS, LAST_TURN + 1 - g.turn));
/** What one text counts for at most, and ₽1 in Atk and HP (as in `itemScore`). */
const MERGED_MOST = 25, GOLD_WORTH = 2.5;
/** What the text of a card with Magnet Pull is worth from the Pokémon it is on, beyond the stats it brought. Its keywords: `mergedKeyword`. */
function magnetText(g: Game, p: Player, name: string, m = 1): number {
  switch (name) {
    case 'Klefki': return GOLD_WORTH * m * turnsToPay(g); // ₽1 a turn.
    case 'Magnemite': return m * turnsToPay(g);
    // The Durant it summons has all that Durants have grown this game.
    case 'Magneton': { const [a, h] = p.cardBuff.Durant ?? [0, 0]; return Math.min(MERGED_MOST, 0.4 * m * (card('Durant').atk + card('Durant').hp + a + h)); }
    // +1/+1 on each Mart item used, by how many the last turn had.
    case 'Magnezone': return Math.min(MERGED_MOST, 2 * m * coatPoint(g, p) + 2 * m * turnsToPay(g) * Math.max(1, p.counters.aiItems ?? 0));
    default: return 0;
  }
}
/** Stalwart and Sturdy a Pokémon has only from a merge: worth part of the body they protect. */
function mergedKeywords(u: Unit): number {
  const has = (k: Unit['kw'][number]) => u.kw.includes(k) && !cardKeywords(u.card).includes(k) && u.magnets!.some(x => cardKeywords(x.card).includes(k));
  return Math.min(MERGED_MOST, (has('shield') ? 0.25 * (u.atk + u.hp) : 0) + (has('revive') ? 0.25 * u.atk : 0));
}
/** What Registeel gives each turn for one merged card: +4/+5, for each of them on the field. */
const registeelPay = (p: Player): number => 9 * p.board.reduce((n, u) => n + (u.card === 'Registeel' ? (u.shiny ? 2 : 1) : 0), 0);
/** What the cards merged onto a Pokémon are worth beyond the Atk and HP they gave it: lost with it when it is sold. */
function mergedValue(g: Game, p: Player, u: Unit): number {
  if (!u.magnets?.length) return 0;
  return u.magnets.reduce((n, x) => n + magnetText(g, p, x.card, x.shiny ? 2 : 1), 0) + (p.skill === 'Penny' ? 0 : mergedKeywords(u)) + registeelPay(p) * u.magnets.length * turnsToPay(g);
}

// ───────────── Electric (docs/ai-plan.md, Electric) ─────────────

/** Pokémon that read the hand in combat: Luxio and Pincurchin summon from it, Xurkitree and Luxray take its stats. */
const HAND_READERS = ['Luxio', 'Pincurchin', 'Xurkitree', 'Luxray'];
/** Runaways that fire when the Pokémon is sold, so the AI cycles them (a free Electric Pokémon; better Mart items). */
const ELECTRIC_RUNAWAYS = ['Pichu', 'Tadbulb'];
/** The most Pokémon the AI holds back in its hand for the readers. */
const MAX_KEPT = 4;
/** A Pokémon this big (Atk + HP) stays in the hand as a spare for the readers, rather than being cycled for ₽1. */
const BIG = 14;
/** A field this thin is filled from the hand first: kept Pokémon are played to reach it. */
const THIN = 5;

/** Whether a Pokémon that reads the hand is on the field. */
const hasReader = (p: Player) => p.board.some(u => HAND_READERS.includes(u.card));
/** Whether the AI plays the hand build: it leans toward it, or one of the Pokémon that read the hand is on the field. */
function handBuild(g: Game, p: Player): boolean {
  const top = planOf(g, p);
  return (top?.build.id === 'handbuff' && (top.done || top.progress >= 0.5)) || hasReader(p);
}

/** How many Pokémon the summoners on the field and in the hand would summon from the hand. */
const summonDemand = (g: Game, p: Player) => ownedUnits(g, p).filter(u => HAND_SUMMONERS.includes(u.card)).reduce((n, u) => n + (u.shiny ? 2 : 1), 0);
/**
 * The hand Pokémon a summoner can count on: Electric, and not one that belongs on the field itself. Raikou counts only when it is
 * alone (otherwise it is played on another), and Pichu and Tadbulb only at the end of the turn, as they are cycled.
 */
function summonTargets(g: Game, p: Player): Unit[] {
  const all = g.readyUnits(p).filter(u => isType(u.card, 'Electric') && !HAND_READERS.includes(u.card)
    && (ending.has(p) || !ELECTRIC_RUNAWAYS.includes(u.card)) && !(u.card === 'Flaaffy' && !p.board.some(x => x.card === 'Flaaffy')));
  const rest = all.filter(u => u.card !== 'Raikou');
  return rest.length ? rest : all.slice(0, 1);
}
/** Whether a card may be bought: a summoner only with enough targets in the hand for it as well (user, 2026-12-22). The third copy of a triple adds no summoner. */
const supported = (g: Game, p: Player, name: string): boolean => !HAND_SUMMONERS.includes(name) || onApm(p)
  || ownedUnits(g, p).filter(u => u.card === name && !u.shiny).length >= 2 || summonTargets(g, p).length > summonDemand(g, p);
/** Whether the Mart holds a summoner the hand build could still buy this turn: it wants a target waiting too. */
const summonerInMart = (g: Game, p: Player): boolean => !ending.has(p) && p.gold >= RULES.buyCost
  && planOf(g, p)?.build.id === 'handbuff' && p.shop.some(s => !!s && HAND_SUMMONERS.includes(s.card));
/** How many more targets the hand build needs in the hand. */
const targetsShort = (g: Game, p: Player): number => (handBuild(g, p) || summonerInMart(g, p)
  ? Math.max(0, summonDemand(g, p) + Number(summonerInMart(g, p)) - summonTargets(g, p).length) : 0);
/** What a target the summoners lack is worth on top, in the Mart. */
const TARGET_WORTH = 10;

const NOTHING_KEPT = { hard: new Set<Unit>(), soft: new Set<Unit>() };
/**
 * The hand Pokémon the hand build keeps: `hard` ones (Shinx, which summons itself, and Tapu Koko, which grows there) are not
 * played at all, nor is one target for each summoner; `soft` ones (big Pokémon the readers see) only aren't cycled or put in the slot.
 * It never fills the hand: at most MAX_KEPT, none once the hand is within 2 cards of full, and a thin field is filled from the hand
 * first, but for the summoners' targets: those reach the field in combat anyway.
 */
function keptInHand(g: Game, p: Player): { hard: Set<Unit>; soft: Set<Unit> } {
  const coming = Number(summonerInMart(g, p));
  if (p.hand.length >= RULES.handSize - 2 || onApm(p)) return NOTHING_KEPT; // With Ampharos out, a card played is worth more than one kept.
  const hand = g.readyUnits(p), readers = hasReader(p);
  if (!coming && !handBuild(g, p)) {
    // Before the build starts, Shinx is the target the first summoner needs. Its copy fights either way, once something else is on the field.
    return p.board.length && planOf(g, p)?.build.id === 'handbuff' ? { hard: new Set(hand.filter(u => u.card === 'Shinx')), soft: NOTHING_KEPT.soft } : NOTHING_KEPT;
  }
  // Shinx summons itself, so it earns its place in the hand alone; the rest are kept for a reader, and a 6/6 Tapu Koko is a better body on the field than in a hand nothing reads.
  const size = (u: Unit) => u.atk + u.hp;
  const held = summonTargets(g, p).sort((a, b) => size(b) - size(a)).slice(0, summonDemand(g, p) + coming);
  const hard = [...held, ...hand.filter(u => !held.includes(u) && (u.card === 'Shinx' || (readers && u.card === 'Tapu Koko'))).sort((a, b) => Number(b.card === 'Tapu Koko') - Number(a.card === 'Tapu Koko'))];
  // What works from the field is never a spare, however big.
  const soft = !readers ? [] : hand.filter(u => !hard.includes(u) && size(u) >= BIG && !HAND_READERS.includes(u.card) && u.card !== 'Electivire' && u.card !== 'Audino').sort((a, b) => b.atk + b.hp - (a.atk + a.hp));
  const kept = [...hard, ...soft].slice(0, MAX_KEPT);
  // The field comes first: with too few Pokémon on it and in the rest of the hand, the best kept ones are played.
  const need = Math.max(0, THIN - p.board.length - (hand.length - kept.length));
  const played = new Set(need ? kept.filter(u => !held.includes(u)).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g)).slice(0, need) : []);
  const stay = kept.filter(u => !played.has(u));
  return { hard: new Set(stay.filter(u => hard.includes(u))), soft: new Set(stay.filter(u => !hard.includes(u))) };
}
const spareKept = (g: Game, p: Player, u: Unit) => { const k = keptInHand(g, p); return k.hard.has(u) || k.soft.has(u); };

/**
 * Whether a field slot stays free in combat: a Shinx in the hand summons a copy of itself there, a Luxio the Electric Pokémon
 * with the most Atk. One is kept (a second summon waits for a faint anyway), and only when that body is at least what the
 * best other spare in the hand would add in the slot.
 */
function reserved(g: Game, p: Player): number {
  if (!handBuild(g, p)) return 0;
  const hand = g.readyUnits(p), shinx = hand.filter(u => u.card === 'Shinx');
  const bodies = shinx.map(u => (u.atk + u.hp) * (u.shiny ? 2 : 1));
  const luxio = p.board.filter(u => u.card === 'Luxio').length;
  const top = hand.filter(u => isType(u.card, 'Electric')).sort((a, b) => b.atk - a.atk)[0];
  if (luxio && top) bodies.push(top.atk + top.hp);
  if (!bodies.length) return 0;
  const kept = keptInHand(g, p);
  const filler = hand.filter(u => u.card !== 'Shinx' && !kept.hard.has(u) && !kept.soft.has(u)).map(u => u.atk + u.hp);
  return !filler.length || Math.max(...bodies) >= Math.max(...filler) ? 1 : 0;
}

/** Before combat: a slot a cycled card still holds is emptied (sold, ₽1) when a summon from the hand needs it. */
function makeRoom(g: Game, p: Player) {
  if (p.board.length < RULES.boardSize || !reserved(g, p)) return;
  const s = slotUnit(g, p);
  if (s && p.turn[`aiCycled${s.uid}`] && sellOff(g, p, s.uid).ok) resolvePending(g, p);
}

/** Komala (Tortollan Blue Shell) sells for ₽5 (₽10 Shiny) after a lost combat. */
const lostLast = (p: Player) => p.fights[p.fights.length - 1]?.result === 'lost';
/**
 * After a lost combat, Komala is recycled for ₽: every Komala on the field is sold, one in the hand is played and sold
 * (through the cycle slot on a full field), and one in the Mart is bought when it costs less than it sells for.
 * One step a call; true when it did something.
 */
function recycleKomala(g: Game, p: Player): boolean {
  if (!lostLast(p)) return false;
  const k = p.board.find(u => u.card === 'Komala');
  if (k) {
    if (!sellOff(g, p, k.uid).ok) return false;
    resolvePending(g, p);
    return true;
  }
  const hi = p.hand.findIndex(h => h.kind === 'unit' && !h.boxed && h.unit.card === 'Komala');
  if (hi >= 0) {
    const u = (p.hand[hi] as Extract<HandCard, { kind: 'unit' }>).unit;
    if (p.board.length < RULES.boardSize) return g.play(p.id, hi, playArgsFor(g, p, u)).ok;
    return playInSlot(g, p, u);
  }
  if (p.hand.length >= RULES.handSize) return false;
  const mi = p.shop.findIndex(s => s?.card === 'Komala' && !g.buysWithRecoil(s) && g.buyCost(p, s) <= p.gold && g.buyCost(p, s) < g.sellGold(p, s));
  return mi >= 0 && g.buy(p.id, mi).ok;
}

/** Elesa's counter is one sale short: the next sale gives a random Electric Pokémon (and needs room in the hand for it). */
const highwayDue = (g: Game, p: Player) => p.skill === 'Elesa' && g.highway(p) === RULES.highwaySells - 1 && p.hand.length < RULES.handSize;

/** What Electric adds to a cycle card's worth: Elesa's sale, the Runaways' gifts. `v` is its worth so far. */
function electricCycleValue(g: Game, p: Player, name: string, v: number): number {
  let x = 0;
  if (name === 'Pichu' && p.hand.length < RULES.handSize - 1) x += 4;
  if (name === 'Tadbulb') x += 4;
  // Elesa: the sale that completes the counter pays well, so even a plain cheap card is worth a sale; any other sale counts a little.
  if (p.skill === 'Elesa' && p.hand.length < RULES.handSize) {
    if (highwayDue(g, p)) x += v + x > 0 || card(name).badge <= 2 ? 5 : 0;
    else if (v + x > 0) x += 1.5;
  }
  return x;
}

/** Items are worth more to a Raikou waiting in the hand (each Mart item used adds +4/+4), or on a field with Audino or Electivire to trigger it again. */
function raikouWorth(g: Game, p: Player): number {
  if (g.readyUnits(p).some(u => u.card === 'Raikou')) return 5;
  return p.board.some(u => u.card === 'Raikou') && p.board.some(u => u.card === 'Electivire' || u.card === 'Audino') ? 4 : 0;
}
/** An item used on Flaaffy gives the left-most Pokémon in the hand +9/+9. */
const flaaffyWorth = (g: Game, p: Player) => (p.board.some(u => u.card === 'Flaaffy') && g.readyUnits(p).length ? 8 : 0);

/**
 * What a Debut is worth if it is triggered again (Electivire at Rest, Audino), in stats or their price. Only what the
 * player can see: the field, the hand, this turn's items.
 */
function debutValue(g: Game, p: Player, u: Unit): number {
  const m = u.shiny ? 2 : 1, room = p.hand.length < RULES.handSize;
  const electric = p.board.filter(x => x !== u && isType(x.card, 'Electric')).length;
  switch (u.card) {
    case 'Raichu': return (p.board.length - 1) * 5 * (1 + new Set(p.board.flatMap(x => unitKeywords(x))).size) * m;
    case 'Raikou': return g.readyUnits(p).length ? 2 * (6 + 4 * (p.turn.martUsed ?? 0)) * m : 0;
    case 'Mareep': return 2 * electric * m;
    case 'Boltund': return electric && room ? 12 * m : 0;
    case 'Elekid': return 5 * m;
    case 'Pikachu': return room ? 6 * m : 0;
    case 'Morpeko': return room ? 5 * m : 0;
    case 'Yamper': return room ? 4 * m : 0;
    default: return CARD_FX[u.card]?.debut ? (1 + textValue(u.card)) * m : 0;
  }
}

/** Electivire's two neighbours repeat their Debut at Rest: the two best go beside it, ahead of the plain Pokémon (never a Taunt one, which stays last). */
function beside(g: Game, p: Player, want: Unit[]): Unit[] {
  const e = want.find(u => u.card === 'Electivire');
  if (!e) return want;
  const best = want.filter(u => u !== e && arrangeRank(u) !== 5).map(u => ({ u, v: debutValue(g, p, u) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 2).map(x => x.u);
  if (!best.length) return want;
  const rest = want.filter(u => u !== e && !best.includes(u));
  const at = rest.filter(u => arrangeRank(u) < arrangeRank(e)).length;
  return [...rest.slice(0, at), ...(best.length > 1 ? [best[0], e, best[1]] : [best[0], e]), ...rest.slice(at)];
}

/** What Tyrantrum gets from a Charge: Garchomp's Dragon Fang above all, else the card's text, as any played effect. */
const chargeWorth = (x: Unit): number => (x.card === 'Garchomp' ? 100 : 1 + textValue(x.card)) * (x.shiny ? 2 : 1);
/** With Garchomp on the field, Tyrantrum's ₽1 for a Dragon Fang comes before any item. */
function fangFirst(g: Game, p: Player): boolean {
  const t = p.board.find(u => u.card === 'Tyrantrum' && g.activateInfo(p, u)?.usable);
  const chomp = p.board.filter(u => u.card === 'Garchomp').sort((a, b) => Number(b.shiny) - Number(a.shiny))[0];
  return !!t && !!chomp && g.activate(p.id, t.uid, chomp.uid).ok;
}

/** Dragonite improves only with items used while it is on the field, so one in the Mart is bought before a held item is used: every one for its build, the first for 3 Dragons. */
function evokerFirst(g: Game, p: Player): boolean {
  if (p.hand.length >= RULES.handSize || (!p.rival && p.hp + p.armor <= DESPERATE)) return false;
  const top = planOf(g, p), wanted = (top?.build.id === 'dragonite' && top.progress >= 0.5) || (!top?.done && p.board.filter(u => isType(u.card, 'Dragon')).length >= 3);
  if (!wanted) return false;
  const at = p.shop.findIndex(s => s?.card === 'Dragonite' && !g.buysWithRecoil(s) && g.buyCost(p, s) <= p.gold);
  return at >= 0 && g.buy(p.id, at).ok;
}
/** Whether another Dragonite has a place: its build is on, and slot 7 or the Pokémon given up first is outside it. */
function moreEvokers(g: Game, p: Player): boolean {
  const top = planOf(g, p), out = p.board.length >= RULES.boardSize ? slotUnit(g, p) : undefined;
  return top?.build.id === 'dragonite' && top.progress >= 0.5 && (!out || buildRank(g, p, out) < 2);
}
/** Dragonair keeps what the Dragons beside it gain in combat: the best ones go there, but not Tyrunt, which keeps its own. Taunt ones stay last. */
function besideDragonair(g: Game, p: Player, want: Unit[]): Unit[] {
  const airs = want.filter(u => u.card === 'Dragonair' && arrangeRank(u) !== 5);
  if (!airs.length || want.some(u => u.card === 'Electivire')) return want;
  const best = want.filter(u => isType(u.card, 'Dragon') && !['Dragonair', 'Tyrunt'].includes(u.card) && arrangeRank(u) !== 5)
    .sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g)).slice(0, airs.length + 1);
  if (!best.length) return want;
  const near = want.filter(u => best.includes(u)); // In attack order, a Dragonair after each.
  const row = near.flatMap((u, i) => (airs[i] ? [u, airs[i]] : [u]));
  const rest = want.filter(u => !row.includes(u)), at = rest.filter(u => arrangeRank(u) < arrangeRank(near[0])).length;
  return [...rest.slice(0, at), ...row, ...rest.slice(at)];
}

/** Ampharos reacts to cards of this badge or lower. */
const AMP_BADGE = 3;
/** The most a play is worth for what Ampharos makes of it. */
const AMP_MOST = 20;
/** Every Ampharos on the field, a Shiny one twice. */
const beacons = (p: Player): number => p.board.filter(u => u.card === 'Ampharos').reduce((n, u) => n + (u.shiny ? 2 : 1), 0);
/** The Atk and HP one card of Badge 3 or lower gives the field through Ampharos: +4/+4 on each Electric Pokémon. */
const ampGain = (p: Player): number => 8 * beacons(p) * p.board.filter(u => isType(u.card, 'Electric')).length;
/** What Ampharos adds to a field beyond its body (0 for any other card): the cheap cards of a turn, on each Electric Pokémon. */
function ampValue(p: Player, name: string): number {
  if (name !== 'Ampharos') return 0;
  const others = Math.min(6, p.board.filter(u => u.card !== name && isType(u.card, 'Electric')).length);
  return others < 2 ? 0 : 4 * others;
}
/** The Electric Pokémon beside Ampharos from which on the cheap cards of a turn are what grows the field, whatever build leads. */
const AMP_FIELD = 3;
const onApm = (p: Player): boolean => beacons(p) > 0 && p.board.filter(u => u.card !== 'Ampharos' && isType(u.card, 'Electric')).length >= AMP_FIELD;
/** An Ampharos in the Mart is bought before the cards in the hand are used, with 2 Electric Pokémon to grow: each of them counts. */
function beaconFirst(g: Game, p: Player): boolean {
  if (p.hand.length >= RULES.handSize || (!p.rival && p.hp + p.armor <= DESPERATE) || ampValue(p, 'Ampharos') === 0) return false;
  const at = p.shop.findIndex(s => s?.card === 'Ampharos' && !g.buysWithRecoil(s) && g.buyCost(p, s) <= p.gold);
  return at >= 0 && g.buy(p.id, at).ok;
}
/** With Ampharos on the field, the cheapest Mart item of Badge 3 or lower: one play for ₽1 or ₽2, where a Pokémon takes ₽3 and gives ₽1 back. */
function ampItem(g: Game, p: Player): boolean {
  if (p.hand.length >= RULES.handSize || ampGain(p) < 8 * 3) return false;
  const at = p.itemShop.map((s, i) => ({ s, i })).filter(({ s }) => s && item(s.item).badge <= AMP_BADGE && !g.itemBuysWithRecoil(s.item)
    && g.itemCost(p, s.item) <= Math.min(2, p.gold) && itemScore(g, p, s.item) > -50).sort((a, b) => g.itemCost(p, a.s!.item) - g.itemCost(p, b.s!.item))[0];
  return !!at && g.buyItem(p.id, at.i).ok;
}

/** Audino: Activate (₽0) triggers the Debut that is worth the most to repeat. Raikou's and Boltund's questions are answered like any other. */
function audinos(g: Game, p: Player) {
  for (let i = 0; i < 4; i++) {
    const a = p.board.find(u => CARD_FX[u.card]?.activateTarget && g.activateInfo(p, u)?.usable);
    if (!a) return;
    const probe = g.ctx(p, a, 1);
    // Tyrantrum triggers a Charge: worth the card's text, as any played effect; Audino a Debut.
    const worth = (x: Unit) => (a.card === 'Tyrantrum' ? chargeWorth(x) : debutValue(g, p, x));
    const t = p.board.filter(x => CARD_FX[a.card].activateTarget!(probe, x)).map(x => ({ x, v: worth(x) })).sort((m, n) => n.v - m.v)[0];
    if (!t || t.v <= 0 || !g.activate(p.id, a.uid, t.x.uid).ok) return;
    resolvePending(g, p);
  }
}

/**
 * Iono's Electric Streamer (₽0, once a turn): the worst Pokémon in the Mart becomes an Electric one the AI picks from 3. Only when
 * that worst card scores below what a typical Electric Pokémon of its badge does, so a card it wants isn't replaced.
 */
function streamer(g: Game, p: Player) {
  if (!g.skillInfo(p).usable) return;
  const slots = p.shop.filter((s): s is ShopSlot => !!s).map(s => ({ s, v: cardScore(g, p, s.card, [s.atk, s.hp]) })).sort((a, b) => a.v - b.v);
  const typical = SHOP_CARDS.filter(c => c.types.includes('Electric') && c.badge <= p.badge).map(c => cardScore(g, p, c.name)).sort((a, b) => a - b);
  if (!slots.length || !typical.length || slots[0].v >= typical[Math.floor(typical.length * 0.6)]) return;
  if (g.useSkill(p.id, undefined, undefined, slots[0].s.id).ok) resolvePending(g, p);
}

// ───────────── The cycle slot (docs/ai-plan.md, Pass 3) ─────────────

/** The field keeps 6 Pokémon for combat; slot 7 cycles cards out of the hand, and is filled right before combat. */
const KEEP = RULES.boardSize - 1;
/** A cycled Pokémon this much stronger than the weakest one kept takes its place, and that one is sold instead (a Grass Pokémon the Mart has grown). */
const KEEP_CYCLED = 10;
/** The Pokémon in the cycle slot, while the field holds 7: the one cycled there this turn, else the weakest. */
function slotUnit(g: Game, p: Player): Unit | undefined {
  if (p.board.length < RULES.boardSize) return undefined;
  const last = p.board.find(u => u.uid === p.counters.aiCycle && p.turn[`aiCycled${u.uid}`]);
  // Terapagos and Arceus stay until the Debuts waiting in the hand are played.
  const waits = (u: Unit) => triggersAgain(u.card, 'debut') && g.readyUnits(p).some(x => CARD_FX[x.card]?.debut);
  const least = byLeastKept(g, p, p.board), out = least.find(u => !waits(u)) ?? least[0];
  if (last && !pieces(g, p).has(last) && !waits(last) && (out === last || !mayReplace(g, p, last, out) || unitScore(p, last, g) <= unitScore(p, out, g) + KEEP_CYCLED)) return last;
  return out;
}
/** The Pokémon kept for combat: the field without the cycle slot. */
function keepers(g: Game, p: Player): Unit[] {
  const s = slotUnit(g, p);
  return p.board.filter(u => u !== s);
}
const worstKeeper = (g: Game, p: Player): Unit | undefined => byLeastKept(g, p, keepers(g, p))[0];
const keepersFull = (p: Player) => p.board.length >= KEEP; // With 7 on the field, the slot's Pokémon is the one left out.

/** The builds that run on cycling now: finished, or the one the AI leans toward, with an engine card on the field. */
function running(g: Game, p: Player): Build[] {
  return states(g, p).filter((s, i) => (s.done || (i === 0 && s.progress >= 0.5)) && engineOn(s.build, p.board)).map(s => s.build);
}
/** Whether what makes cycling pay in Flying (₽ spent or gained) is on the field. */
const flyingPays = (p: Player): boolean => p.board.some(u => FLYING_ENGINE.includes(u.card));
/** The same, in a game where the Flying build isn't the one being played: Flying Pokémon are still cycled, before any reroll (user, 2026-12-22). */
const sideFlying = (g: Game, p: Player): boolean => flyingPays(p) && !running(g, p).some(b => b.id === 'feathers');
/** Whether sideFlying cycles this card: every Flying Pokémon but a core one it lacks, which is bought to stay. */
const sideFuel = (g: Game, p: Player, name: string): boolean =>
  isType(name, 'Flying') && sideFlying(g, p) && !(FLYING_CORE.includes(name) && !p.board.some(u => u.card === name));
/** Whether a running build cycles this card. Core cards only when the build names them, or once it is finished and wants no more copies. */
function fuels(g: Game, p: Player, name: string, runs = running(g, p)): boolean {
  if (BALLERS.includes(name) && runs.length && saleGain(p, name) >= GOOD_SALE) return true;
  if (!isType(name, 'Bug') && grownBugs(g, p)) return false;
  if (collecting(g, p).has(name)) return false; // Petilil, on its way to a Lilligant.
  return sideFuel(g, p, name) || runs.some(b => {
    if (!isFuel(b, name, g.handUnits(p), p.board)) return false;
    if (b.id === 'apm' && beacons(p) && card(name).badge > AMP_BADGE && !ANY_CYCLE.has(name)) return false; // Ampharos doesn't count it: a reroll finds a cheap one.
    if (b.id === 'wishiwashi' && FAINT_TMS.includes(name) && !p.board.some(u => u.card === name)) return false; // The first one stays, for its TM every turn.
    if (b.id === 'aftermath' && name === 'Shelmet' && !sturdyBug(g, p)) return false; // Every Bug worth it has Sturdy.
    if (KNOCKS_OUT.includes(name) && !darkGain(g, p, name)) return false; // Nothing on the field to knock out for gain.
    if (name === 'Terapagos' && b.helpers.includes(name) && !p.board.some(u => u.card === name)) return false; // It works from the field.
    if (b.fuel!.seeks && openSlots(b, ownedUnits(g, p)).length && !givesBack(p, name)) return false; // The ₽ goes to rerolls, to find the missing piece.
    if (b.fuel!.cards?.includes(name) || !coreCards(b).has(name)) return true;
    return buildState(b, p.board).done && !b.many?.some(n => n === name || earlier(n).includes(name));
  });
}
/** Whether cycling this card gives something back: a Pokémon, an item, ₽, rerolls or item power. */
const givesBack = (p: Player, name: string): boolean => ANY_CYCLE.has(name) || (name === 'Doduo' && flyingPays(p)) || itemPowerValue(p, name) > 0;
/** The Atk and HP an Incinerate of a random Mart Pokémon gives, with what Ninetales has added to the Mart this turn. */
function martBody(p: Player): number {
  const all = p.shop.filter((s): s is ShopSlot => !!s).map(s => card(s.card).atk + card(s.card).hp + s.atk + s.hp);
  return all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
}
/** What one more play of this card gives the field, in Atk and HP: which fuel comes first. A card the build cycles is never worth nothing. */
function fuelWorth(g: Game, p: Player, name: string): number {
  const of = (t: PType) => p.board.filter(u => isType(u.card, t)).length;
  let v = (fuels(g, p, name) ? 3 : 0) + (ANY_CYCLE.has(name) ? 3 : 0) + itemPowerValue(p, name);
  // Each Electric Pokémon played gives a Tapu Koko in the hand +6/+6.
  if (isType(name, 'Electric') && name !== 'Tapu Koko') v += 12 * g.readyUnits(p).filter(u => u.card === 'Tapu Koko').reduce((n, u) => n + (u.shiny ? 2 : 1), 0);
  if (running(g, p).some(b => b.id === 'attack')) v += darkGain(g, p, name);
  if (name === 'Shelmet') v += sturdyWorth(p, sturdyBug(g, p));
  if (name === 'Raichu') v += raichuGain(g, p, RULES.boardSize - 1) / 5;
  if ((isMagnet(name) || (name === 'Orthworm' && p.board.some(u => isType(u.card, 'Steel')))) && p.board.length >= MERGE_FROM) {
    const m = name === 'Orthworm' ? 1 + g.extraTimes(p, 'debut') : 1;
    v += m * mergeGain(g, p) + (name === 'Orthworm' ? 10 : card(name).atk + card(name).hp + magnetText(g, p, name));
  }
  if (WING_CARDS[name] && onWing(g, p)) v += wingCards(g, p, name) * wingGain(g, p);
  if (onCoat(g, p)) v += (WING_CARDS[name] ? wingCards(g, p, name) * coatGain(g, p) : 0) + (name === 'Magnezone' ? 2 : ITEM_POWER[name] ?? 0) * coatPoint(g, p);
  if (WING_CARDS[name] && onCards(g, p)) v += wingCards(g, p, name) * castGain(g, p);
  if (ITEM_CARDS[name]) v += ITEM_CARDS[name] * (CARD_FX[name]?.debut ? 1 + g.extraTimes(p, 'debut') : 1) * rellorGain(g, p);
  if (hasLucario(p)) {
    v += Math.max(gemsGiven(g, p, name) * gemFromHand(g, p), name === 'Mankey' ? 2 * gemPoint(g, p) : 0);
    if (name === 'Virizion') v += 2 * (2 + p.gemBonus[0] + p.gemBonus[1]) * p.board.length * (1 + g.extraTimes(p, 'debut'));
    if (name === 'Timburr') v += gemPoint(g, p) * (1 + g.extraTimes(p, 'debut'));
    if (name === 'Buzzwole') v += 2 * gemPoint(g, p) * (1 + g.extraTimes(p, 'debut'));
  } else if (GEM_RAISERS[name] && usesGems(g, p)) v += GEM_RAISERS[name];
  if (BALLERS.includes(name)) v += saleWorth(g, p, name);
  if (card(name).fossil) v += p.reviving.some(r => r.fossil === name && r.left > 0) ? 0 : reviveGain(p);
  if (name === 'Onix') v += reviveGain(p);
  if (playEffect(name) && discovers(card(name).text)) v += discoverGain(p);
  if (name === 'Drilbur' || (name === 'Cubone' && p.reviving.length)) v += siteGain(p) * (1 + g.extraTimes(p, 'debut'));
  if (ITEM_CARDS[name]) v += ITEM_CARDS[name] * clayGain(g, p, false);
  // Each of these is a card to discard: Duosion's Solosis, Abra's Unown, and the one of a pair that isn't played.
  if (DISCARDS.includes(name) && (!!CARD_FX[name]?.runaway && name !== 'Abra' || p.board.some(u => CARD_FX[u.card]?.activateDiscard))) v += Math.min(DISCARD_MOST, discardWorth(p)) + (name === 'Duosion' ? solosisWorth(p) * (1 + g.extraTimes(p, 'debut')) : 0);
  if (name === 'Numel' && of('Fire')) v += martBody(p); // Kept by another Fire Pokémon.
  // Each Echoed Voice improves the later ones by +2/+2: Greninja uses 3 a fight, twice as many with Kyogre.
  if (name === 'Frogadier') v += p.board.filter(u => u.card === 'Greninja').length * (p.board.some(u => u.card === 'Kyogre') ? 24 : 12);
  for (const u of p.board) {
    const m = u.shiny ? 2 : 1;
    if (u.card === 'Venusaur' && isType(name, 'Grass')) v += 5 * of('Grass') * m;
    if (u.card === 'Suicune' && isType(name, 'Water')) v += 2 * (1 + Math.floor((p.counters.used ?? 0) / 3)) * m;
    if (u.card === 'Tapu Bulu' && isType(name, 'Grass')) v += Math.max(0, ...p.shop.map(s => (s ? card(s.card).atk + card(s.card).hp + s.atk + s.hp : 0))) / 3 * m;
    if (u.card === 'Bellibolt') v += 3 * m;
    if (u.card === 'Indeedee' && isType(name, 'Grass')) v += 6 * m;
    // Each card of Badge 3 or lower played gives every Electric Pokémon +4/+4.
    if (u.card === 'Ampharos' && card(name).badge <= 3) v += 8 * of('Electric') * m;
    // Larvesta Incinerates after each Fire Pokémon played, and Charmander gains +2/+2.
    if (u.card === 'Larvesta' && isType(name, 'Fire')) v += martBody(p) * m;
    if (u.card === 'Charmander' && isType(name, 'Fire')) v += 4 * m;
    if (u.card === 'Salamence' && CARD_FX[name]?.debut) v += 6 * of('Dragon') * m * (1 + g.extraTimes(p, 'debut'));
  }
  return v;
}

/** Pokémon worth cycling in any build, off-type or not: they give a Pokémon, an item, ₽ or rerolls whatever is on the field (user, 2026-12-22). */
const ANY_CYCLE = new Set(['Regigigas', 'Meloetta', 'Comfey', 'Tatsugiri', 'Volbeat', 'Zygarde', 'Celebi', 'Pichu', 'Torkoal', 'Throh', 'Squawkabilly', 'Kecleon',
  'Tauros', 'Snorlax', 'Shellder', 'Yamper', 'Morpeko', 'Dracovish', 'Bombirdier', 'Petilil', 'Dipplin', 'Hawlucha', 'Swablu', 'Abra', 'Girafarig', 'Farigiraf', 'Duosion', ...BALLERS]); // Swablu sells for what it cost.
/** Cards whose worth is what they do when played or sold, not their body. */
const playEffect = (name: string) => { const fx = CARD_FX[name]; return !!(fx?.debut || fx?.chooseOne || fx?.runaway); };
/**
 * What playing a Pokémon in the cycle slot and selling it is worth (0: not a cycle card): its Debut, Choose One or
 * Runaway, the plays a build or trainer counts, and the sale.
 */
function cycleValue(g: Game, p: Player, name: string): number {
  let v = 0;
  if (playEffect(name)) v += textValue(name) * (CARD_FX[name]?.debut && p.board.some(u => triggersAgain(u.card, 'debut')) ? 1.6 : 1);
  v += fuelWorth(g, p, name);
  if (p.skill === 'Erika' && isType(name, 'Grass')) v += 3;
  if (name === 'Komala' && lostLast(p)) v += 5;
  v += electricCycleValue(g, p, name, v);
  if (!v) return 0;
  return v + (p.skill === 'Lusamine' ? 2 : 1);
}
/** Pokémon that bring a card to discard when they are played or sold, and the most that counts for. */
const DISCARDS = ['Duosion', 'Abra', 'Girafarig', 'Farigiraf'], DISCARD_MOST = 60;
/** The most cards in the hand while a build's fuel is still held for a triple. */
const HOLD_COPIES = 4;
/** Whether a hand Pokémon goes through the cycle slot: never a Shiny, a copy toward a triple, a core card, or one held back. */
function cycles(g: Game, p: Player, u: Unit): boolean {
  if ((u.shiny && !p.board.some(x => x.card === 'Steelix')) || card(u.card).special || holdBack(g, p, u) || spareKept(g, p, u) || !safeRecoil(p, recoilToPlay(p, u.card))) return false;
  if (!isType(u.card, 'Bug') && grownBugs(g, p)) return false;
  const fodder = cycleFodder(g, p, u), build = fodder || fuels(g, p, u.card);
  // Each Frogadier played is an Echoed Voice, worth more now than a triple later.
  const echoes = u.card === 'Frogadier' && running(g, p).some(b => b.id === 'tide');
  // A copy toward a triple waits in the hand; one that a build cycles, only while the hand isn't filling up.
  if (!fodder && !echoes && (!build || p.hand.length <= HOLD_COPIES) && ownedUnits(g, p).some(x => x !== u && x.card === u.card && !x.shiny)) return false;
  const top = planOf(g, p);
  // A core card, or a stage of one, stays; one that raises item power only for a build the AI leans toward (Rookidee, for Corviknight).
  if (!build && top && coreCards(top.build).has(u.card) && (top.done || top.progress >= 0.5 || !itemPowerValue(p, u.card))) return false;
  return true;
}
/** Spare Pokémon the hand keeps for swaps and for the slot before combat; past these, dead cards are cycled for ₽1. */
const SPARE_HAND = 2;

/** What the Pokémon in a full field's slot is worth in cycling terms, while Golurk or Runerigus grows the field: it is sold only for more than that. 0 if it was cycled there this turn. */
function grownSlot(g: Game, p: Player): number {
  if (!claysOn(p) || p.board.length < RULES.boardSize) return 0;
  const s = slotUnit(g, p);
  return s && !p.turn[`aiCycled${s.uid}`] ? STAT_WORTH * (s.atk + s.hp) : 0;
}
/** The next hand Pokémon to cycle: the best cycle card, else a dead card past the spares. */
function nextCycle(g: Game, p: Player): Unit | undefined {
  // In Magnetize and the Solosis build, the Pokémon in the slot has grown with the rest: it is sold only for more than it has.
  const buds = onBuds(g, p), slot = buds || onMagnets(g, p) ? slotUnit(g, p) : undefined, lost = slot && !p.turn[`aiCycled${slot.uid}`] ? (slot.atk + slot.hp) * (buds ? STAT_WORTH : 1) : grownSlot(g, p);
  const units = p.hand.flatMap(h => (h.kind === 'unit' && !h.boxed ? [h.unit] : [])).filter(u => cycles(g, p, u) && (!lost || cycleValue(g, p, u.card) > lost));
  const worth = units.map(u => ({ u, v: cycleValue(g, p, u.card) + (u.shiny ? shinyPlay(p) : 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  if (worth.length) return worth[0].u;
  const spares = g.readyUnits(p).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g));
  return spares.slice(SPARE_HAND).reverse().find(u => units.includes(u));
}

/** Plays a hand Pokémon into the cycle slot, selling what is there first. The slot is always open for it (user, 2026-12-22). */
function playInSlot(g: Game, p: Player, u: Unit, cycled = true): boolean {
  if (mergeTarget(g, p, u)) { // It takes no slot, so nothing is sold for it.
    const at = p.hand.findIndex(h => h.kind === 'unit' && h.unit === u);
    return at >= 0 && g.play(p.id, at, playArgsFor(g, p, u)).ok;
  }
  if (p.board.length >= RULES.boardSize) {
    const s = slotUnit(g, p);
    if (!s || !sellOff(g, p, s.uid).ok) return false;
    resolvePending(g, p);
  }
  const i = p.hand.findIndex(h => h.kind === 'unit' && h.unit === u);
  if (i < 0 || !g.play(p.id, i, playArgsFor(g, p, u)).ok) return false;
  p.counters.aiCycle = u.uid;
  if (cycled) p.turn[`aiCycled${u.uid}`] = 1;
  return true;
}

/** Right before combat: the slot gets the best spare Pokémon for the fight (counters for the next opponent count). */
function fillSlot(g: Game, p: Player) {
  if (p.board.length < KEEP || reserved(g, p)) return; // A summon from the hand takes the slot, if that is worth more.
  resolvePending(g, p);
  const best = g.readyUnits(p).filter(u => safeRecoil(p, recoilToPlay(p, u.card)) && !holdBack(g, p, u) && !spareKept(g, p, u))
    .sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g))[0];
  if (!best) return;
  const s = slotUnit(g, p);
  if (s && !mergeTarget(g, p, best) && !beats(g, p, best, s)) return;
  playInSlot(g, p, best, false);
  resolvePending(g, p);
}

// ───────────── Mart item power: the extra stats the player's items give for the rest of the game ─────────────

/** What a point of Atk or HP is worth in an item's score. */
const STAT_WORTH = 0.5;
/** How many times an item gives its stats, so how often the player's extra ones count. */
function itemHits(p: Player, name: string): number {
  if (!ITEM_FX[name]?.stats) return 0;
  const n = p.board.length, of = (t: PType) => p.board.filter(u => isType(u.card, t)).length, shields = p.board.filter(u => unitKeywords(u).includes('shield')).length;
  const hits: Record<string, number> = {
    'X Speed': n, 'Exp. Share': n, 'Quick Claw': n, 'Enigma Berry': Math.max(2, n), 'Nature Power': Math.max(1, ...boardTypes(p).values()), 'Exp. Candy XL': 2 * n, 'Muddy Water': n + of('Water'), 'Dragon Fang': n + of('Dragon') + shields, 'Metal Coat': shields,
    'Health Feather': Math.min(4, n), 'Muscle Feather': Math.min(4, n), 'Spicy Curry': Math.min(4, n), 'Light Clay': Math.min(6, n), 'Cell Battery': 1 + of('Electric'), 'Silver Powder': of('Bug'),
  };
  return hits[name] ?? 1;
}
/** The extra stats each card gives the player's items when it is cycled. */
const ITEM_POWER: Record<string, number> = { Rookidee: 1, Applin: 1, Hydrapple: 1, "Farfetch'd": 2, Tadbulb: 2 };
/** Items used in a turn before more item power is worth cycling for, the turns it is expected to last, and the most it counts for. */
const POWER_ITEMS = 3, POWER_TURNS = 3, POWER_MOST = 15;
/** The items a Garchomp counts as a turn: a Dragon Fang an attack, with Double Hit, each on the whole field. */
const FANGS_A_FIGHT = 4;
/** What cycling a card is worth for its item power: more, the more items the player uses in a turn (this one, or the last). */
function itemPowerValue(p: Player, name: string): number {
  // Garchomp uses Dragon Fangs in combat, which get the extra stats too.
  const fangs = p.board.filter(u => u.card === 'Garchomp').reduce((n, u) => n + (u.shiny ? 2 : 1), 0) * FANGS_A_FIGHT;
  const items = Math.max(p.turn.items ?? 0, p.counters.aiItems ?? 0) + fangs;
  if (!ITEM_POWER[name] || items < POWER_ITEMS) return 0;
  const twice = CARD_FX[name]?.debut && p.board.some(u => triggersAgain(u.card, 'debut')) ? 2 : 1;
  return Math.min(POWER_MOST, STAT_WORTH * ITEM_POWER[name] * twice * items * POWER_TURNS);
}

/** `held`: it is in the hand already, so its price is paid. */
function itemScore(g: Game, p: Player, name: string, held = false): number {
  const d = item(name);
  const fx = ITEM_FX[name];
  if (!fx) return -100;
  if (fx.target && !p.board.length) return -100;
  if (fx.discard1) return -100; // keep it simple: the AI doesn't plan discards with items
  if (fx.target && !p.board.some(u => fx.target!(g.ctx(p, u, 1), u))) return -100;
  // A Pokémon for the hand: useless with no room there, and a random weak one won't make a full field.
  const gives = GIVES_WEAK.includes(name) ? 'weak' : GIVES_RANDOM.includes(name) ? 'random' : null;
  if (gives && p.hand.length >= RULES.handSize - 1) return -100;
  const full = p.board.length >= RULES.boardSize;
  if (gives === 'weak' && full) return -100;
  const burn = charizards(p) + (!held && g.itemBuysWithRecoil(name) ? d.cost : 0);
  if (burn && !safeRecoil(p, burn)) return -100;
  const of = (t: PType) => p.board.filter(u => isType(u.card, t)).length;
  const n = p.board.length;
  /** Pokémon that pay off whenever an item is used like any item. */
  const feather = FEATHERS.includes(name) ? g.extraTimes(p, 'feather') : 0; // Corviknight
  const times = 1 + g.extraTimes(p, ...(fx.target ? ['use' as const] : []), ...(feather ? ['feather' as const] : [])); // Oranguru repeats them too.
  const liked = (p.board.filter(u => CARD_FX[u.card]?.on?.itemUsed && u.card !== 'Dragonite').length * 3 + (fx.target ? p.board.filter(u => CARD_FX[u.card]?.on?.cast && !CARD_FX[u.card].onSelf).length * 2 : 0)) * times;
  // Used on Oricorio, it buffs the Mart too: +1/+2, three quarters of a Honey, each time.
  const dance = fx.target && !LOSES_TARGET.includes(name) ? dancer(p, u => fx.target!(g.ctx(p, u, 1), u)) : undefined;
  const danced = dance ? 0.75 * (3 + g.turn / 2) * (dance.shiny ? 2 : 1) * times : 0;
  const grows = growsMart(g, p) && g.turn <= GROW_UNTIL;
  // Lilligant: every Mart item grows the Grass Pokémon in the Mart by +3/+3 for good.
  const lily = grows ? 4 * p.board.filter(u => u.card === 'Lilligant').reduce((k, u) => k + (u.shiny ? 2 : 1), 0) : 0;
  const twice = outletReady(g, p) || p.board.some(u => CARD_FX[u.card]?.activateDiscard) ? 2 : 1; // Used twice when discarded.
  const map: Record<string, number> = {
    'Poké Ball': 5, 'Lure Ball': 5, 'Poké Doll': 3, 'X Attack': 4, 'Odd Egg': 4, Pearl: 4, Potion: 4, Poffin: 2,
    'Friend Ball': 5, 'X Speed': n * 1.5, 'Explorer Kit': 9, 'Poké Radar': 4, 'Spicy Curry': Math.min(4, n) * 1.5 + 1, 'Great Ball': 7,
    'Coin Case': g.turn <= 7 ? 9 : 3, 'Careful Mint': 7,
    'Relic Coin': 4, 'Escape Rope': 6, 'Clever Feather': 6, 'Health Feather': Math.min(4, n) * 2, 'Muscle Feather': Math.min(4, n) * 2,
    'Pay Day': 3, 'Scope Lens': 10, 'Super Potion': 9, 'Big Malasada': 6, 'Swift Feather': 9, 'Exp. Share': n * 2, Honey: 3 + g.turn / 2,
    'Quick Claw': n * 4, 'Poké Toy': 3, 'Pretty Feather': 6,
    'Miracle Seed': grows ? 11 : 4, 'Big Root': Math.max(7, Math.min(30, STAT_WORTH * martMost(p) / 2)), 'Electric Memory': 10, 'Cell Battery': 4 + of('Electric') * 2, 'Assault Vest': 12, 'Jungle Healing': grows ? 12 : 4,
    Pokéblock: grows ? 11 : 4, 'Expert Belt': hasLucario(p) ? Math.min(26, 3 * STAT_WORTH * (2 + p.gemBonus[0] + p.gemBonus[1]) * 2) : 6, 'Silver Powder': 4 * of('Bug') + 2, 'Light Clay': Math.min(n, 5) * 3, 'Nature Power': 2 * n,
    'Metal Coat': p.board.filter(u => unitKeywords(u).includes('shield')).length * 5, 'Weather Ball': 10 + (keepersFull(p) || onBucks(g, p) ? Math.min(20, saleGain(p, BALLERS[0])) : 0), 'Spell Tag': of('Dark') ? 8 : 4,
    Metronome: 7, 'Dire Hit': 12,
    'Max Repel': Math.max(0, 5 - p.armor) * 2, 'Mystery Gift': 10, 'Thick Club': 6, 'Baton Pass': n >= 3 ? 3 : -100, 'Dusk Ball': 9, 'Odd Keystone': 6,
    'Lava Cookie': 14, 'Enigma Berry': Math.max(24, n * 4), 'Rare Candy': 10, 'Premier Ball': 9, Itemfinder: 1, 'Ability Capsule': 3,
    'False Swipe': 8, 'Muddy Water': n * 6 + of('Water') * 6,
    'Twisted Spoon': n * 2 * twice, 'Sparkling Stone': p.deity ? 6 * twice : -100,
    'Exp. Candy XL': n * 8, 'Shiny Charm': 22, 'Poké Flute': 3,
    'Gem Day': hasLucario(p) && usesGems(g, p) ? Math.max(4, Math.min(26, STAT_WORTH * gemPoint(g, p))) : usesGems(g, p) ? 15 : of('Fighting') ? 5 : 1,
    'Dragon Fang': n * 2 + of('Dragon') * 2 + p.board.filter(u => unitKeywords(u).includes('shield')).length * 2,
  };
  // The build's items (docs/ai-plan.md): Mart buffs for Grass and Fire, cheap items for Charizard and Ho-Oh, finders.
  const top = planOf(g, p);
  const helped = top?.build.helpers.includes(name) ? (top.done ? 6 : top.progress >= 0.5 ? 3 : 1) : 0;
  // Gardenia: every card bought counts toward the next Ogerpon, so cheap items are worth more, most when it's close.
  const solar = p.skill === 'Gardenia' && d.cost <= 2 ? (g.solarPower(p) >= RULES.solarPowerBuys - 3 ? 6 : 3) : 0;
  const electric = fx.target ? flaaffyWorth(g, p) : 0;
  // Slither Wing: every item used on it buffs each Bug on the field, so the more Bugs, the more an item is worth. Dire Hit gives three.
  const gen = slitherWing(p);
  const buffs = !gen ? 0 : name === 'Dire Hit' ? 3 * wingGain(g, p) : fx.target && !LOSES_TARGET.includes(name) && fx.target(g.ctx(p, gen, 1), gen) ? wingGain(g, p) * (1 + feather) : 0;
  // Metagross: every item used on it is a Metal Coat as well.
  const boss = metagross(p);
  const coats = !boss ? 0 : name === 'Dire Hit' ? 3 * coatGain(g, p) : fx.target && !LOSES_TARGET.includes(name) && fx.target(g.ctx(p, boss, 1), boss) ? coatGain(g, p) : 0;
  // Rabsca: every item used is +2/+2 for each Rellor in every fight to come. Above ₽2, the same as for Dragonite.
  const rolled = (name === 'Dire Hit' ? 3 : times) * rellorGain(g, p) * (held ? 1 : Math.min(1, 2 / Math.max(1, d.cost)));
  // Golurk hears every item, Runerigus those used on it.
  const clay = clayGain(g, p, name !== 'Dire Hit' && !!fx.target && !LOSES_TARGET.includes(name)) * (name === 'Dire Hit' ? 3 : 1) * (held ? 1 : Math.min(1, 2 / Math.max(1, d.cost)));
  // Feraligatr: three cards to use in one.
  const casts = name === 'Dire Hit' && onCards(g, p) ? 3 * castGain(g, p) : 0;
  // Dragonite: every item used is +2/+2 for each Dragon in every fight to come. Above ₽2, the same ₽ would have paid for more items.
  const evokers = p.board.filter(u => u.card === 'Dragonite').reduce((k, u) => k + (u.shiny ? 2 : 1), 0);
  const evoked = evokers ? Math.min(EVOKE_MOST, 3 * of('Dragon') * evokers) * times * (held ? 1 : Math.min(1, 2 / Math.max(1, d.cost))) : 0;
  const base = (map[name] ?? 2) * (1 + feather) * (gives === 'random' && full ? 0.5 : 1);
  // The player's extra item stats, each time the item gives any. Corviknight's repeat is in `times`.
  const extra = itemExtra(p);
  const power = STAT_WORTH * (extra[0] + extra[1]) * itemHits(p, name) * times;
  // Ampharos: any item of Badge 3 or lower grows each Electric Pokémon.
  const amped = d.badge <= AMP_BADGE ? Math.min(AMP_MOST, STAT_WORTH * ampGain(p)) : 0;
  // Steelix: every Discover grows the other Ground Pokémon.
  const found = discovers(d.text) ? discoverGain(p) * (held ? 1 : Math.min(1, 2 / Math.max(1, d.cost))) : 0;
  return base + found + power + amped + liked + danced + helped + solar + electric + buffs + coats + evoked + rolled + clay + casts + lily + followerValue(g, p, d.badge) + raikouWorth(g, p) + tauntWorth(g, p, name) - d.cost * 2.5;
}
/** The most an item is worth for the Dragonite it improves: as much as for Slither Wing. */
const EVOKE_MOST = 15;
/** Items that give back at least their price at once: always bought and used, as they count as ₽ spent, ₽ gained and an item (user, 2026-12-22). */
const PAYS_BACK: Record<string, number> = { Pearl: 1, 'Pretty Feather': 2, 'Odd Keystone': 2 };
/** Items that work on the Mart Pokémon of their target's type. */
const MART_BY_TYPE = ['Pokéblock', 'Nature Power', 'Poké Flute'];
/** Taunt from an item, when Raichu's field has none. */
const tauntWorth = (g: Game, p: Player, name: string): number =>
  (GIVES_TAUNT.includes(name) || name === 'Poké Toy') && onDebuts(g, p) && !p.board.some(u => unitKeywords(u).includes('taunt')) ? keywordWorth(g, p) : 0;
/** Items that give their target Taunt. */
const GIVES_TAUNT = ['Poké Doll', 'Assault Vest'];
/** Items that hand you a random Badge 1 Pokémon, or one from the Mart. */
const GIVES_WEAK = ['Poké Ball', 'Lure Ball', 'Odd Egg'];
/** Items that hand you a random Pokémon, not one you pick. Discovers of your badge are left out: they can find a swap or a triple. */
const GIVES_RANDOM = ['Friend Ball', 'Clever Feather', 'Escape Rope', 'Electric Memory'];

function bestTarget(g: Game, p: Player, f: (u: Unit) => boolean): Unit | undefined {
  return [...p.board].filter(f).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g))[0];
}

/** Choose One: the option this player's field needs (0 or 1); undefined for any other question. */
function chooseOne(g: Game, p: Player, title: string, target?: Unit): number | undefined {
  const [bonusAtk, bonusHp] = p.itemBonus, n = p.board.length;
  const lowest = (b: readonly [number, number]) => (b[0] < b[1] ? 0 : 1); // Atk and HP are kept level.
  const has = (name: string) => p.board.some(u => u.card === name);
  switch (title.split(':')[0]) {
    case "Farfetch'd": return lowest(p.itemBonus);
    case 'Gem Day': return lowest(p.gemBonus);
    // For good while Gems matter; with Lucario, once more than the 4 Gems would give now.
    case 'Mankey': return has('Lucario') ? (2 * gemPoint(g, p) > 4 * gemFromHand(g, p) && (p.rival || p.hp + p.armor > DESPERATE) ? 0 : 1) : usesGems(g, p) ? 0 : 1;
    // Sturdy, unless it has it.
    case 'Shelmet': return target && sturdy(target) ? 1 : 0;
    // 2 rerolls are ₽2; Gems are better on Lucario, or once each is worth +5 in all.
    case 'Hawlucha': return has('Lucario') || onWing(g, p) || p.gemBonus[0] + p.gemBonus[1] >= 3 ? 1 : 0;
    // ₽1 more every turn, while enough turns are left.
    case 'Throh': return g.turn <= 12 ? 1 : 0;
    case 'Quick Claw': return !p.rival && p.hp + p.armor <= DESPERATE ? 0 : 1;
    // +6/+6 twice on one, or +2/+2 on each.
    case 'Enigma Berry': return n * (4 + bonusAtk + bonusHp) > 2 * (12 + bonusAtk + bonusHp) ? 1 : 0;
    // A Pokémon, unless a finished build runs on items.
    case 'Mystery Gift': { const top = planOf(g, p); return top?.done && top.build.style === 'items' ? 1 : 0; }
    default: return undefined;
  }
}

/**
 * How good each Badge 7 Pokémon is in a bot's hands, for Geeta's Discover: she picks before there is a field to fit it to, and size alone
 * misleads. From 300 bot games with a random pick (docs/ai-plan.md, Geeta), in coarse steps, as the averages are only good to about 0.4 places.
 * Arceus came later: handed to bots on turn 8, it was worth less than Rayquaza and more than Lugia.
 */
const MYTHICAL_TIER: Record<string, number> = { Victini: 3, Meloetta: 3, Genesect: 3, Rayquaza: 3, Pecharunt: 2, Zeraora: 2, Lugia: 2, Arceus: 2, Manaphy: 1, Keldeo: 1, Shaymin: 0 };

export function resolvePending(g: Game, p: Player) {
  for (let i = 0; i < 10 && p.pending.length; i++) {
    const pd = p.pending[0];
    if (pd.kind === 'incinerate') {
      g.choose(p.id, null); // The one with the most stats.
    } else if (pd.kind === 'trinket') {
      g.choose(p.id, pickTrinket(g, p, pd.options, pd.costs));
    } else if (pd.kind === 'discover' && pd.what === 'pokemon') {
      let best = 0, bs = -Infinity;
      const onto = pd.title.startsWith('Orthworm'); // The card is merged at once: its stats and text, not what it is to the build.
      pd.options.forEach((n, i) => { const s = (onto ? card(n).atk + card(n).hp + magnetText(g, p, n) : cardScore(g, p, n)) + 100 * (MYTHICAL_TIER[n] ?? 0); if (s > bs) { bs = s; best = i; } });
      g.choose(p.id, best);
    } else if (pd.kind === 'discover') {
      let best = 0, bs = -Infinity;
      pd.options.forEach((n, i) => { const s = itemScore(g, p, n); if (s > bs) { bs = s; best = i; } });
      g.choose(p.id, best);
    } else if (pd.kind === 'form') {
      // Evolve: the Shiny option is second. A Magnezone would summon no Durant.
      g.choose(p.id, pd.title.startsWith('Triple! Magneton') && onAnts(g, p) ? 1 : 0);
    } else if (pd.kind === 'option' && pd.art?.length && pd.art.every(a => a.of === 'target') && !pd.title.startsWith('Shelmet')) {
      // Raikou: the Pokémon in the hand that gains the most is the one worth the most.
      const hand = g.handUnits(p);
      let best = 0, bs = -Infinity;
      const kept = keptInHand(g, p);
      pd.art.forEach((a, i) => { const u = hand.find(x => x.uid === a.uid); const sc = u ? unitScore(p, u, g) + (kept.hard.has(u) ? 10 : kept.soft.has(u) ? 5 : 0) : -Infinity; if (sc > bs) { bs = sc; best = i; } });
      g.choose(p.id, best);
    } else {
      const pick = pd.kind === 'option' ? chooseOne(g, p, pd.title, p.board.find(u => pd.art?.some(a => a.of === 'target' && a.uid === u.uid))) : undefined;
      g.choose(p.id, pick ?? g.rng.int(pd.options.length));
    }
  }
}

/**
 * Recoil can be lethal: unless something undoes it (Vulpix, Ninetales), the AI keeps to a budget each turn,
 * a third of its life above 8, and never pays it near 0 HP.
 */
export function safeRecoil(p: Player, n: number): boolean {
  if (!n || p.rival || p.board.some(u => CARD_FX[u.card]?.negates)) return true;
  const life = p.hp + p.armor;
  const spent = p.stats.recoilTaken - (recoilAtStart.get(p) ?? p.stats.recoilTaken);
  return life > n + 4 && spent + n <= Math.max(1, Math.floor((life - 8) / 3));
}
/** Recoil taken before this turn's AI moves, for the budget. */
const recoilAtStart = new WeakMap<Player, number>();
/** Charizard takes Recoil 1 whenever you use an item, twice on a Shiny. */
const charizards = (p: Player) => p.board.filter(u => u.card === 'Charizard').reduce((n, u) => n + (u.shiny ? 2 : 1), 0);

/** The most Recoil that playing this Pokémon can cost: Torkoal's find, plus each Charmander's. */
function recoilToPlay(p: Player, name: string): number {
  const own = name === 'Torkoal' ? p.badge : 0;
  return own + (isType(name, 'Fire') ? p.board.filter(u => u.card === 'Charmander').reduce((n, u) => n + (u.shiny ? 2 : 1), 0) : 0);
}

/** Sturdy brings a Pokémon back from a knock-out outside combat; without it, it's gone for good. */
const sturdy = (u: Unit) => unitKeywords(u).includes('revive');
/** How many Pokémon an Aftermath summons (twice as many for a Shiny Houndour line: golden). They enter before Sturdy brings the Pokémon back. */
const AFTERMATH_SUMMONS: Record<string, number> = { Houndour: 2, Houndoom: 3, Houndstone: 1, Hoopa: 1, Mienshao: 2, Beedrill: 2, Vespiquen: 2, Kakuna: 1 };
/** How many this Pokémon's Aftermath summons, without Ditto. */
const summonsOf = (u: Unit) => (AFTERMATH_SUMMONS[u.card] ?? 0) * (u.shiny && (u.card.startsWith('Hound') || u.card === 'Vespiquen') ? 2 : 1);
/** The Pokémon Spectrier's field is built on: the one that summons most, right of the left-most Ninjask. */
function summoner(p: Player): Unit | undefined {
  if (!p.board.some(u => u.card === 'Spectrier')) return undefined;
  return p.board.filter(u => SUMMONERS.includes(u.card)).sort((a, b) => summonsOf(b) - summonsOf(a) || (isType(b.card, 'Dark') ? 1 : 0) - (isType(a.card, 'Dark') ? 1 : 0))[0];
}
/** The stats one Raichu Debut gives the field: +3/+2 on each other Pokémon, and again for each different keyword there. */
const raichuGain = (g: Game, p: Player, others: number): number =>
  others * 5 * (1 + new Set(p.board.flatMap(x => unitKeywords(x))).size) * (1 + g.extraTimes(p, 'debut'));
/** Raichu's Debut, spread over the field: once when it is played, and every turn beside Electivire or Audino. */
function raichuValue(g: Game, p: Player, name: string, onField: boolean): number {
  if (name !== 'Raichu') return 0;
  const again = p.board.some(u => u.card === 'Electivire' || u.card === 'Audino');
  return onField && !again ? 0 : Math.min(20, 0.15 * raichuGain(g, p, Math.max(0, Math.min(p.board.length, RULES.boardSize) - 1)));
}
/** How often Raichu's Debut is triggered each turn on this field (1 at least, while its build still looks for the pieces). */
function raichuTurns(g: Game, p: Player): number {
  const n = (card: string) => p.board.filter(u => u.card === card).length;
  const sides = n('Electivire') ? Math.min(2, n('Raichu')) * (1 + g.extraTimes(p, 'rest')) : 0;
  return Math.max(1, (sides + n('Audino')) * (1 + g.extraTimes(p, 'debut')));
}
/** Whether Raichu's build leads. */
const onDebuts = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'debuts' && (top.done || top.progress >= 0.5); };
/** What one more keyword on the field is worth to Raichu's build: a round of +3/+2 for every Raichu Debut. */
const keywordWorth = (g: Game, p: Player): number => 5 * Math.min(3, raichuTurns(g, p));
/** While Raichu's build is on: what the keywords no other Pokémon on the field has are worth. */
function keywordValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!onDebuts(g, p)) return 0;
  const there = new Set(p.board.filter(x => x !== u).flatMap(x => unitKeywords(x)));
  const own = (u?.kw ? unitKeywords(u) : cardKeywords(name)).filter(k => !there.has(k)).length;
  // Elekid and Electabuzz get a random one. (A Mart card is compared by its name alone.)
  const gets = (name === 'Elekid' || name === 'Electabuzz') && !(u && p.board.includes(u)) && there.size < 5 ? 1 : 0;
  return keywordWorth(g, p) * Math.max(own, gets);
}
const hasGolisopod = (p: Player): boolean => p.board.some(u => u.card === 'Golisopod');
/** The most the swarm adds to a card's worth. */
const SWARM_MOST = 20;
/** What a swarm adds to a card: Golisopod counts the Bugs the field summons; beside it, a summoner counts its own, more as the gift grows, and Ditto and Ninjask the ones they repeat. */
function swarmValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!BUG_BODIES[name] && !['Golisopod', 'Ditto', 'Arceus', 'Ninjask'].includes(name)) return 0;
  const top = planOf(g, p);
  if (top?.done && top.build.id !== 'swarm') return 0; // Another build runs: it has better uses for the slots.
  const bugs = p.board.reduce((n, x) => n + (x === u ? 0 : BUG_BODIES[x.card] ?? 0), 0);
  if (name === 'Golisopod') return Math.min(SWARM_MOST, 3 * bugs);
  if (!hasGolisopod(p)) return 0;
  const grown = Math.max(...p.board.filter(x => x.card === 'Golisopod').map(x => x.prog.lurk ?? 0));
  if (BUG_BODIES[name]) return Math.min(SWARM_MOST, BUG_BODIES[name] * (3 + grown / 10));
  return triggersAgain(name, 'aftermath') || name === 'Ninjask' ? Math.min(SWARM_MOST, 2 * bugs) : 0;
}
/** Hoopa and Aegislash summon an Alolan Rattata, which has all that its line has grown this game. */
function rattataValue(p: Player, name: string): number {
  const grown = p.cardBuff['Alolan Rattata'];
  return !grown || (name !== 'Hoopa' && name !== 'Aegislash') ? 0 : Math.min(40, (name === 'Hoopa' ? 0.3 : 0.15) * (grown[0] + grown[1]));
}
/** What the bodies a card brings are worth, as a share of their Atk and HP, and the most they count for. */
const ANT_WORTH = 0.6, ANT_MOST = 50;
/** Magneton and Klinklang summon a Durant, which has all that its line has grown this game; Porygon brings back the first two Steel Pokémon that fainted. */
function antValue(p: Player, name: string, u?: Unit): number {
  const grown = p.cardBuff.Durant, porygon = name === 'Porygon';
  if (!grown || (!porygon && !BREEDERS.includes(name))) return 0;
  const bodies = porygon ? 0.65 * Math.min(2, p.board.filter(x => x !== u && isType(x.card, 'Steel')).length) : 1;
  return Math.min(ANT_MOST, ANT_WORTH * (7 + grown[0] + grown[1]) * bodies);
}
/** Whether the Durant build leads. */
const onAnts = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'durant' && (top.done || top.progress >= 0.5); };
/** The cards Durant's build rerolls for. */
const feedsAnts = (name: string): boolean => ['Durant', 'Porygon', ...BREEDERS].includes(name);
/** What playing one more Durant gives the others: +4/+2 each, twice on a Shiny one. */
const antPlay = (p: Player, name: string): number => (name !== 'Durant' ? 0 : 3 * p.board.filter(u => u.card === name).reduce((n, u) => n + (u.shiny ? 2 : 1), 0));
/** While the Durant build is on: who gains the most from Sturdy, Porygon first, then what summons a Durant as it faints. */
function sturdyAnt(g: Game, p: Player, ok: (u: Unit) => boolean = () => true): Unit | undefined {
  if (!onAnts(g, p)) return undefined;
  const can = p.board.filter(u => !sturdy(u) && ok(u));
  return can.find(u => u.card === 'Porygon') ?? can.filter(u => holds(u, 'Magneton')).sort((a, b) => b.atk + b.hp - a.atk - a.hp)[0];
}
/** The biggest Alolan Rattata without Sturdy, while its build is on: coming back, it is knocked out twice. */
function sturdyRattata(g: Game, p: Player, ok: (u: Unit) => boolean = () => true): Unit | undefined {
  const top = planOf(g, p);
  return top?.build.id === 'eternal' && (top.done || top.progress >= 0.5) ? p.board.filter(u => u.card === 'Alolan Rattata' && !sturdy(u) && ok(u)).sort((a, b) => b.atk + b.hp - a.atk - a.hp)[0] : undefined;
}
/** Whether Vikavolt's build leads. */
const onAftermath = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'aftermath' && (top.done || top.progress >= 0.5); };
/** Whether Golisopod is on the field with no other build running. */
const onSwarm = (g: Game, p: Player): boolean => { const top = planOf(g, p); return hasGolisopod(p) && (!top?.done || top.build.id === 'swarm'); };
/** From this lasting Bug Atk on, a Bug's body is worth more than cycling another type through its slot. */
const GROWN = 12;
/** Whether every slot is worth a Bug in Vikavolt's build: only Bugs are cycled then, as they bring the buff along. */
const grownBugs = (g: Game, p: Player): boolean => (p.typeBuff.Bug?.[0] ?? 0) >= GROWN && onAftermath(g, p);
/** What Sturdy gives this Bug in Vikavolt's build or beside Golisopod: a second Aftermath, for the whole field from Vikavolt itself, else the bodies it summons again. */
const sturdyWorth = (p: Player, u?: Unit): number =>
  !u ? 0 : u.card === 'Vikavolt' ? 40 : (1 + (BUG_BODIES[u.card] ?? 0)) * (4 + (p.typeBuff.Bug?.[0] ?? 0) / 3);
/** While Vikavolt's build is on, or Golisopod is out: the Bug without Sturdy that gains the most from it. */
function sturdyBug(g: Game, p: Player, ok: (u: Unit) => boolean = () => true): Unit | undefined {
  if (!onAftermath(g, p) && !onSwarm(g, p) && !onRabsca(g, p)) return undefined;
  return p.board.filter(u => isType(u.card, 'Bug') && u.card !== 'Shelmet' && !sturdy(u) && ok(u) && (u.card === 'Vikavolt' || BUG_BODIES[u.card]))
    .sort((a, b) => sturdyWorth(p, b) - sturdyWorth(p, a) || b.atk + b.hp - a.atk - a.hp)[0];
}
/** Whether Taunt would hurt this Pokémon: Golisopod has to outlast the summoners. In Vikavolt's build, knocked out first, Ninjask and Accelgor trigger nothing, nor do they find a Vikavolt that won't come back. */
const noTaunt = (g: Game, p: Player, u: Unit): boolean => u.card === 'Golisopod' || (u.card === 'Porygon' && onAnts(g, p)) || onAftermath(g, p)
  && (u.card === 'Ninjask' || u.card === 'Accelgor' || (u.card === 'Vikavolt' && !sturdy(u) && p.board.some(x => x.card === 'Ninjask')));
/** What the summons of this field that find no room are worth to it each fight, for a Spectrier. */
function overflowValue(p: Player, name: string): number {
  if (name !== 'Spectrier') return 0;
  const most = Math.max(0, ...p.board.map(summonsOf));
  const times = p.board.some(u => triggersAgain(u.card, 'aftermath')) ? 2 : 1, repeats = p.board.some(u => u.card === 'Ninjask') || p.board.some(u => u.card === 'Accelgor');
  return most ? Math.min(20, 2 * (most * times * (repeats ? 2 : 1) - 1)) : 0;
}
/** Whether it would come back from a knock-out: it has Sturdy, and its own summons leave it room. `joining`: Pokémon about to be played first. */
const comesBack = (g: Game, p: Player, u: Unit, joining = 0) =>
  sturdy(u) && p.board.length + joining - 1 + summonsOf(u) * (1 + g.extraTimes(p, 'aftermath')) < RULES.boardSize;
/** Cards whose Debut knocks out a friendly Dark Pokémon. */
const KNOCKS_OUT = ['Spiritomb', 'Spinda'];
/** What a knock-out card would hit: only a Sturdy Pokémon, the cheapest one. */
function koTarget(g: Game, p: Player, u: Unit): Unit | undefined {
  const fx = CARD_FX[u.card];
  const c = g.ctx(p, u, 1);
  // On a full field, the slot's Pokémon is sold before this one is played.
  const sold = p.board.length >= RULES.boardSize ? slotUnit(g, p) : undefined;
  return p.board.filter(x => x !== u && x !== sold && fx.target!(c, x) && (comesBack(g, p, x, sold ? 0 : 1) || copiesAbsol(g, p, u.card, x)))
    .map(x => ({ x, atk: koAtk(g, p, x), v: unitScore(p, x, g) })).sort((a, b) => b.atk - a.atk || a.v - b.v)[0]?.x;
}
/** The Atk that knocking out this Pokémon in the shop gives every Dark Pokémon for good: Absol's own, and +3 from each Honchkrow for any Aftermath. */
function koAtk(g: Game, p: Player, u: Unit): number {
  const shiny = (x: Unit) => (x.shiny ? 2 : 1);
  return (u.card === 'Absol' ? 6 * shiny(u) * (1 + g.extraTimes(p, 'aftermath')) : 0)
    + (hasTrigger(u.card, u.taught, 'aftermath', u.magnets) ? p.board.filter(x => x !== u && x.card === 'Honchkrow').reduce((n, x) => n + 3 * shiny(x), 0) : 0);
}
/** Spinda hands back a plain Absol, so an Absol needs no Sturdy for it (user, 2026-12-22), unless what it has grown is worth more than the Atk. */
function copiesAbsol(g: Game, p: Player, by: string, u: Unit): boolean {
  if (by !== 'Spinda' || u.card !== 'Absol' || u.shiny) return false;
  const grown = u.atk + u.hp - card('Absol').atk - card('Absol').hp - p.darkBuff[0] - p.darkBuff[1];
  return grown < koAtk(g, p, u) * p.board.filter(x => x !== u && isType(x.card, 'Dark')).length;
}
/** The Atk for good that playing a card of the Dark Atk build gives, over the Dark Pokémon on the field. */
function darkGain(g: Game, p: Player, name: string): number {
  const dark = p.board.filter(u => isType(u.card, 'Dark')).length;
  if (name === 'Murkrow') return dark * (1 + g.extraTimes(p, 'debut'));
  if (!KNOCKS_OUT.includes(name)) return 0;
  const t = koTarget(g, p, { uid: -1, card: name, atk: 0, hp: 0, shiny: false } as Unit);
  return t ? dark * koAtk(g, p, t) : 0;
}
/** Whether something can still discard a card this turn: "Activate: discard a card to…", or Sabrina. */
const outletReady = (g: Game, p: Player): boolean => p.board.some(u => !!CARD_FX[u.card]?.activateDiscard && !!g.activateInfo(p, u)?.usable) || (p.skill === 'Sabrina' && g.skillInfo(p).usable);

// ───────────── Unown (docs/ai-plan.md, `unown`) ─────────────

/** The Atk every Psychic Pokémon gets as it is summoned, played ones included: Reuniclus's, improved by each discard this game. */
const reuniclusGift = (p: Player): number => 5 * (1 + (p.counters.discards ?? 0)) * p.board.reduce((n, u) => n + (u.card === 'Reuniclus' ? (u.shiny ? 2 : 1) : 0), 0);
/** The average Atk and HP of a Pokémon on the other fields, together. */
const foeBody = (g: Game, p: Player): number => {
  const all = g.alive().filter(q => q !== p).flatMap(q => q.board);
  return all.length ? all.reduce((n, u) => n + u.atk + u.hp, 0) / all.length : 0;
};
/**
 * What an Unown is worth in a fight, from trial fights (docs/ai-plan.md, `unown`): a share of an average Pokémon on the other fields just for being
 * there, and more for each Atk it has, up to about what knocks such a Pokémon out. And a point of Atk on a Pokémon still to be played.
 */
const UNOWN_BODY = 0.6, UNOWN_ATK = 0.7, ATK_ENOUGH = 0.7, PLAYED_ATK = 0.5;
/** Beyond a Pokémon's own stats: the Unown a Malamar leaves with its Atk, and what Reuniclus adds to them and to a Pokémon still to be played. */
function psychicValue(g: Game, p: Player, name: string, u?: Unit): number {
  if (!isType(name, 'Psychic')) return 0;
  const on = !!u && p.board.includes(u), gift = reuniclusGift(p), foe = foeBody(g, p), enough = ATK_ENOUGH * foe, m = u?.shiny ? 2 : 1;
  let v = on ? 0 : PLAYED_ATK * Math.min(enough, gift);
  // Played with Reuniclus there, it gets the Atk itself, and its Unown get it once more.
  if (name === 'Malamar') v += 2 * m * (UNOWN_BODY * foe + UNOWN_ATK * Math.min(enough, (u?.atk ?? card(name).atk) + (on ? gift : 2 * gift)));
  if (name === 'Reuniclus') {
    const own = 5 * (1 + (p.counters.discards ?? 0)) * m, rest = on ? gift - own : gift;
    for (const x of p.board) if (x.card === 'Malamar') v += 2 * (x.shiny ? 2 : 1) * UNOWN_ATK * (Math.min(enough, x.atk + rest + own) - Math.min(enough, x.atk + rest));
  }
  return v;
}

// ───────────── Ground (docs/ai-plan.md, Ground) ─────────────

/** Every copy of a card on the field but this one, a Shiny one twice. */
const onField = (p: Player, name: string, not?: Unit): number => p.board.reduce((n, u) => n + (u.card === name && u !== not ? (u.shiny ? 2 : 1) : 0), 0);
/** The Pokémon an effect on "a friendly Pokémon of each type" reaches now, picked as Light Clay picks them. */
const eachType = (p: Player): number => eachTypePicks(p.board.map(u => card(u.card).types)).length;
/** The most it is expected to reach, for a card that isn't there yet. */
const EACH_MOST = 6;
/** What one turn less on the Excavation Site is worth: a share of a Shiny of about this badge, with what Groudon and Solrock add to it. */
function siteGain(p: Player): number {
  const n = p.board.length;
  return ((SHINY_BODY * (1 + p.badge) + PRESENT_WORTH + discoverGain(p)) * (1 + onField(p, 'Groudon')) + STAT_WORTH * (12 * n * onField(p, 'Groudon') + 8 * onField(p, 'Solrock'))) / RULES.siteTurns;
}
/** The size of a Shiny from a Site, for each badge up to the player's. */
const SHINY_BODY = 3;
/** The Present that comes with it: a Pokémon of the next badge, picked from three. */
const PRESENT_WORTH = 12;
/** What one Discover gives the field with one Steelix: more for each Shiny played this game, and for each other Ground Pokémon. */
const steelixGives = (p: Player, not?: Unit): number => STAT_WORTH * 4 * (1 + (p.counters.shinyPlayed ?? 0)) * p.board.filter(u => u !== not && isType(u.card, 'Ground')).length;
/** And with every Steelix on the field, which give each other theirs. */
const discoverGain = (p: Player): number => Math.min(GROUND_MOST, p.board.reduce((n, u) => n + (u.card === 'Steelix' ? (u.shiny ? 2 : 1) * steelixGives(p, u) : 0), 0));
/** What playing a Shiny adds to every Discover still to come, for each Steelix. */
const shinyPlay = (p: Player): number => discoverGain(p) / (1 + (p.counters.shinyPlayed ?? 0)) * GROUND_TURNS;
/** Whether a Steelix is on the field, or about to be. */
const ownsSteelix = (g: Game, p: Player): boolean => p.board.some(u => u.card === 'Steelix') || g.readyUnits(p).some(u => u.card === 'Steelix');
/** The Discovers in a turn that Steelix counts on. */
const DISCOVERS_TURN = 1;
/** Pokémon that Discover when they are played or sold, and items that do. */
const discovers = (text: string): boolean => /\bDiscover\b/.test(text);
/** What a fossil that revives gives the field: Relicanth's stats, Aerodactyl's and Marowak's Site. */
const reviveGain = (p: Player): number => Math.min(GROUND_MOST, STAT_WORTH * (14 * p.board.length * onField(p, 'Relicanth') + 10 * p.board.filter(u => u.card === 'Aerodactyl').length) + siteGain(p) * onField(p, 'Marowak'));
/** Golurk's Atk and HP for each Pokémon. */
const GOLURK_GIVES = 4;
/** What a Mart item gives the field: Golurk's stats, and the Light Clay of the Runerigus it is used on. */
function clayGain(g: Game, p: Player, onTarget: boolean): number {
  const [a, h] = itemExtra(p);
  const extra = onTarget && onField(p, 'Runerigus') ? runerigus(p)!.shiny ? 2 : 1 : 0;
  return Math.min(CLAY_ITEM, STAT_WORTH * eachType(p) * (GOLURK_GIVES * onField(p, 'Golurk') + (6 + a + h) * extra) * (onTarget ? 1 + g.extraTimes(p, 'use') : 1));
}
const runerigus = (p: Player): Unit | undefined => p.board.filter(u => u.card === 'Runerigus').sort((a, b) => Number(b.shiny) - Number(a.shiny))[0];
/** Whether Golurk or Runerigus is on the field, so Mart items grow it. */
const claysOn = (p: Player): boolean => p.board.some(u => u.card === 'Golurk' || u.card === 'Runerigus');
/** The dearest item bought for that alone, while there is ₽ to reroll. */
const CLAY_PRICE = 2;
/** The turns a Ground card is expected to pay for, what it counts for at most, and one item. */
const GROUND_TURNS = 2, GROUND_MOST = 40, CLAY_ITEM = 60;
/** The fossils revived and Mart items used in a turn that a card counts on before there are any. */
const FOSSILS_TURN = 1, ITEMS_TURN = 2;
/** What a Shiny is worth on top while the player has Solrock: its extra stats each turn. */
const shinyValue = (g: Game, p: Player, u: Unit): number => (!u.shiny ? 0 : Math.min(GROUND_MOST, STAT_WORTH * (8 * onField(p, 'Solrock') * Math.max(1, Math.min(SHINY_TURNS, LAST_TURN + 1 - g.turn)))));
const SHINY_TURNS = 3;
/** What a Ground card gives the field each turn, beyond its body. */
function groundValue(g: Game, p: Player, name: string, u?: Unit): number {
  const c = card(name);
  if (!c.types.includes('Ground') && !c.clay) return 0;
  const m = u?.shiny ? 2 : 1, n = Math.min(KEEP, p.board.length + (u && p.board.includes(u) ? 0 : 1)), turns = Math.max(1, Math.min(GROUND_TURNS, LAST_TURN + 1 - g.turn));
  const items = Math.max(ITEMS_TURN, p.counters.aiItems ?? 0), shinies = p.board.filter(x => x.shiny && x !== u);
  let v = 0;
  switch (name) {
    case 'Relicanth': v = STAT_WORTH * 14 * n * FOSSILS_TURN; break;
    case 'Marowak': v = siteGain(p) * FOSSILS_TURN; break;
    case 'Claydol': v = STAT_WORTH * 2 * (2 + (u?.prog?.lvl ?? 0)) * n; break;
    case 'Golurk': v = STAT_WORTH * GOLURK_GIVES * Math.min(EACH_MOST, n) * items; break;
    case 'Runerigus': v = STAT_WORTH * 6 * Math.min(EACH_MOST, n) * items; break;
    case 'Solrock': v = STAT_WORTH * (4 * n + 8 * shinies.length); break;
    case 'Excadrill': v = 1.5 * siteGain(p); break;
    case 'Dugtrio': v = siteGain(p); break;
    case 'Groudon': v = STAT_WORTH * 12 * n / 2; break;
    case 'Steelix': v = steelixGives(p, u) * DISCOVERS_TURN; break;
  }
  return Math.min(GROUND_MOST, v * m * turns);
}

/** Whether Relicanth is on the field and its build leads. */
const onFossils = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'fossils' && (top.done || top.progress >= 0.5) && onField(p, 'Relicanth') > 0; };
/** Whether this card brings a fossil that starts a Pokémon of its own. */
const startsFossil = (p: Player, name: string): boolean => name === 'Onix' || (!!card(name).fossil && !p.reviving.some(r => r.fossil === name && r.left > 0));
/** Players done buying for this turn. */
const ending = new WeakSet<Player>();

// ───────────── The Emissary (deity.ts; docs/ai-plan.md, Build review: `emissary`) ─────────────
/** Whether the Emissary's build is being played, with a card that feeds it on the field. */
const onEmissary = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'emissary' && (top.done || top.progress >= 0.5) && emissaryGift(p) > 0; };

/** What each card discarded gives the Emissary, in Atk and in HP: Cosmog more each time, and Kadabra. */
const emissaryGift = (p: Player): number => p.board.reduce((n, u) => n + (u.shiny ? 2 : 1) * (u.card === 'Cosmog' ? 1 + (u.prog.lvl ?? 0) : u.card === 'Kadabra' ? 4 : 0), 0);
/** The Psychic Pokémon it takes for the Emissary to awaken in most fights. */
const AWAKENS = 4;
/** What +1/+1 on the Emissary is worth, against 1 for the same on the field: as much, whichever Emissary the lobby has (trial fights in docs/ai-plan.md), and less with too few Psychic Pokémon to awaken it. */
function emissaryPoint(p: Player): number {
  if (!p.deity) return 0;
  const n = p.board.filter(u => isType(u.card, 'Psychic')).length;
  return Math.min(1, n / AWAKENS);
}

// ───────────── Discarding (Psychic; docs/ai-plan.md) ─────────────

/** The most cards in the hand while a Solosis is kept for next turn's discards. */
const NEXT_TURN = 7;
/** What each card discarded gives the field, in half Atk and HP: Kadabra grows, Gardevoir grows the others, and Reuniclus's gift to every Psychic Pokémon summoned grows for good. */
function discardWorth(p: Player): number {
  let v = 0;
  for (const u of p.board) {
    const m = u.shiny ? 2 : 1;
    if (u.card === 'Kadabra') v += 8 * m;
    if (u.card === 'Gardevoir') v += 8 * m * (p.board.length - 1);
    if (u.card === 'Reuniclus') v += 5 * m * REUNICLUS_SUMMONS;
  }
  return STAT_WORTH * v + emissaryPoint(p) * emissaryGift(p);
}
/** The Psychic Pokémon a Reuniclus is expected to see summoned from here on. */
const REUNICLUS_SUMMONS = 3;
/** What a Solosis gives the field when it is discarded, beside what any discard does: +2/+1 to each Pokémon, and that much more for each one before it. */
const solosisWorth = (p: Player): number => STAT_WORTH * 3 * (1 + (p.counters.solosis ?? 0)) * p.board.length;
/** The Pokémon that can still discard a card this turn. */
const outlets = (g: Game, p: Player): Unit[] => p.board.filter(u => !!CARD_FX[u.card]?.activateDiscard && !p.turn[`activated${u.uid}`] && (g.activateInfo(p, u)?.cost ?? 0) <= p.gold);
/** How many cards they can discard. */
const discardRoom = (g: Game, p: Player): number => outlets(g, p).reduce((n, u) => n + (CARD_FX[u.card].activateDiscard === 'near' ? 3 : 1), p.skill === 'Sabrina' && g.skillInfo(p).cost <= p.gold && !p.skillUses ? 1 : 0);
/** Whether the build being played has this card in its core and the field doesn't, however little life is left. */
const lacksCore = (g: Game, p: Player, name: string): boolean => { const top = pieceBuild(g, p); return !!top && openSlots(top.build, p.board).some(s => s.includes(name)); };
/** What giving up this hand card gains (below 0: what it would still have done), without what every discard does. Null: never given up. */
function discardGain(g: Game, p: Player, h: HandCard): number | null {
  if (h.kind === 'unit') {
    const u = h.unit;
    if (hasTrigger(u.card, u.taught, 'teleport')) return u.card === 'Solosis' ? solosisWorth(p) * (u.shiny ? 2 : 1) : 5;
    if (u.shiny || card(u.card).special || ownedUnits(g, p).filter(x => x.card === u.card && !x.shiny).length > 1) return null;
    if (lacksCore(g, p, u.card) || bestHelper(g, p, u.card, p.board)) return null;
    // One that would take a free place, or a weaker one's, is worth what it adds there.
    const out = p.board.length < KEEP ? undefined : byLeastKept(g, p, p.board)[0];
    if (!ending.has(p) && (!out || mayReplace(g, p, u, out))) return -Math.max(GOLD_WORTH, unitScore(p, u, g) - (out ? unitScore(p, out, g) : 0));
    // Played and sold, it leaves ₽1 and what its Debut or Runaway does.
    return -GOLD_WORTH - (playEffect(u.card) ? textValue(u.card) : 0);
  }
  if (h.kind === 'item') return ITEM_FX[h.item]?.discarded ? Math.max(5, itemScore(g, p, h.item, true)) : -Math.max(0, itemScore(g, p, h.item, true) + 2.5 * item(h.item).cost);
  return h.kind === 'present' ? null : -4;
}
/** The hand cards that wait for a discard, as it gives more than they do: at most as many as can still be discarded, the best to discard first. */
function heldFodder(g: Game, p: Player): HandCard[] {
  const room = discardRoom(g, p), each = discardWorth(p);
  if (!room) return [];
  return p.hand.map((h, i) => ({ h, v: g.canDiscard(p, i) ? discardGain(g, p, h) : null })).filter((x): x is { h: HandCard; v: number } => x.v !== null && x.v + each > 0)
    .sort((a, b) => b.v - a.v).slice(0, room).map(x => x.h);
}
/** Whether the Solosis build leads: every Pokémon on its field has grown. */
const onBuds = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'solosis' && top.done; };
/** What discarding the card at `i` gives in all, with its neighbours for `near`. Null when one of them can't be spared. */
function discardValue(g: Game, p: Player, i: number, near: boolean): number | null {
  const each = discardWorth(p) + (near ? GOLD_WORTH : 0);
  let sum = 0;
  for (const j of g.discardSet(p, i, near)) { const v = discardGain(g, p, p.hand[j]); if (v === null) return null; sum += v + each; }
  return sum;
}
/** ₽1, against the worth of a discard, when a card is bought only to be discarded. */
const FODDER_PRICE = 4;
/** Buys the cheapest card for an Activate that has none to discard. Alakazam pays ₽1 of it back. */
function buyFodder(g: Game, p: Player): boolean {
  const room = discardRoom(g, p), each = discardWorth(p);
  if (!each || p.hand.length >= RULES.handSize || heldFodder(g, p).length >= room) return false;
  const back = outlets(g, p).some(u => u.card === 'Alakazam') ? 1 : 0;
  const can = [
    ...p.itemShop.flatMap((s, i) => (s && !g.itemBuysWithRecoil(s.item) && !(s.item in PAYS_BACK) ? [{ cost: g.itemCost(p, s.item), buy: () => g.buyItem(p.id, i) }] : [])),
    ...p.shop.flatMap((s, i) => (s && !g.buysWithRecoil(s) && !ownedUnits(g, p).some(u => u.card === s.card) ? [{ cost: g.buyCost(p, s), buy: () => g.buy(p.id, i) }] : [])),
  ].filter(x => x.cost <= p.gold && each > FODDER_PRICE * (x.cost - back)).sort((a, b) => a.cost - b.cost);
  return !!can.length && can[0].buy().ok;
}
/** A Pokémon the AI holds back: Altaria until the ₽ is spent, a knock-out card with no Sturdy target (it would hit another Dark Pokémon), or a Spell Tag find. */
function holdBack(g: Game, p: Player, u: Unit): boolean {
  // Rosa copies the leftmost card at the end of this turn: with a field already set up, that Pokémon waits a turn.
  if (p.skill === 'Rosa' && g.encourageLeft(p) === 1 && p.board.length >= THIN && p.hand.length < RULES.handSize) {
    const left = p.hand.find(h => !g.isBoxed(h) && h.kind !== 'move');
    if (left?.kind === 'unit' && left.unit === u) return true;
  }
  // Bombirdier and Altaria wait for a Terapagos or Arceus in the hand, which doubles their Debuts.
  if ((u.card === 'Bombirdier' || u.card === 'Altaria') && !ending.has(p) && !p.board.some(x => triggersAgain(x.card, 'debut')) && g.readyUnits(p).some(x => triggersAgain(x.card, 'debut'))) return true;
  // Tinkaton's +5/+5 goes to the Pokémon on the field, so merges wait until this turn's are there. Not with a filling hand.
  if (!ending.has(p) && isMagnet(u.card) && p.gold > 0 && p.board.length >= MERGE_FROM && p.board.some(x => x.card === 'Tinkaton') && g.magnetTargets(p, u).length && p.hand.length < RULES.handSize - 3) return true;
  // Solosis is there to be discarded: this turn, or next turn while the hand has room.
  if (hasTrigger(u.card, u.taught, 'teleport') && (outletReady(g, p) || (p.board.some(x => CARD_FX[x.card]?.activateDiscard) && p.hand.length <= NEXT_TURN))) return true;
  if (!ending.has(p) && heldFodder(g, p).some(h => h.kind === 'unit' && h.unit === u)) return true;
  if (u.card === 'Altaria' && !ending.has(p)) return p.gold > 0; // It grows with the ₽ spent this turn.
  if (keptInHand(g, p).hard.has(u)) return true;
  // Raikou's Debut needs a Pokémon in the hand: without one it waits, unless the field is thin.
  if (u.card === 'Raikou' && p.board.length >= THIN && !g.readyUnits(p).some(x => x !== u)) return true;
  // Raikou gives +4/+4 more for each Mart item used this turn, so it waits for the last of them.
  if (u.card === 'Raikou' && !ending.has(p)) return p.gold > 0 || p.hand.some(h => h.kind === 'item' && itemScore(g, p, h.item, true) > -50);
  // Raichu's Debut counts the Pokémon and keywords on the field, so it is played last.
  if (u.card === 'Raichu' && !ending.has(p) && p.board.length >= THIN) return true;
  // Tapu Koko grows in the hand with each Electric Pokémon played, so it is played after them.
  if (u.card === 'Tapu Koko' && !ending.has(p)) return g.readyUnits(p).some(x => x !== u && x.card !== 'Tapu Koko' && isType(x.card, 'Electric'));
  if (u.prog.doomed === g.turn) return !comesBack(g, p, u, 1);
  if (!KNOCKS_OUT.includes(u.card)) return false;
  const c = g.ctx(p, u, 1);
  return p.board.some(x => CARD_FX[u.card].target!(c, x)) && !koTarget(g, p, u);
}

/** They pay for every Magnet Pull. With one of them, the AI merges from this many Pokémon on. */
const MERGE_PAYS = ['Tinkaton', 'Registeel', 'Magearna'], MERGE_FROM = 4;
const isMagnet = (name: string): boolean => !!CARD_FX[name]?.magnet;
/** Whether Magnet Pull's build leads, with a card that pays for merges on the field. */
const onMagnets = (g: Game, p: Player): boolean => { const top = planOf(g, p); return top?.build.id === 'magnets' && (top.done || top.progress >= 0.5) && p.board.some(u => MERGE_PAYS.includes(u.card)); };
/** What one Magnet Pull gives the field: Tinkaton's +5/+5 on each Pokémon now, Registeel's +4/+5 over the turns to come, Tinkatink's +3/+1. */
function mergeGain(g: Game, p: Player): number {
  const of = (name: string) => p.board.reduce((n, u) => n + (u.card === name ? (u.shiny ? 2 : 1) : 0), 0);
  return 10 * of('Tinkaton') * p.board.length + registeelPay(p) * turnsToPay(g) + 4 * of('Tinkatink') + (of('Magearna') ? registeelPay(p) * of('Magearna') * turnsToPay(g) : 0);
}
/** The Pokémon a card with Magnet Pull should join now, if any. */
function mergeTarget(g: Game, p: Player, u: Unit): Unit | undefined {
  // Beldum gives a Pokémon beside Metagross the Stalwart its Metal Coats need.
  const coats = cardKeywords(u.card).includes('shield') && onCoat(g, p) && g.magnetTargets(p, u).some(x => !stalwart(x));
  if (!coats && p.board.length < (p.board.some(x => MERGE_PAYS.includes(x.card)) ? MERGE_FROM : RULES.boardSize - 1)) return undefined;
  const can = g.magnetTargets(p, u);
  return (cardKeywords(u.card).includes('revive') ? sturdyAnt(g, p, x => can.includes(x)) : undefined) ?? bestHost(g, p, can, cardKeywords(u.card));
}
/**
 * The best Pokémon for a merged card: one the build keeps, as the card is lost when it is sold, then the strongest. A card that brings Stalwart
 * or Sturdy goes to one without it, and Taunt not to a Pokémon that has to attack first.
 */
function bestHost(g: Game, p: Player, can: Unit[], brings: Unit['kw']): Unit | undefined {
  const keep = pieces(g, p);
  const fit = (x: Unit): number => brings.reduce((n, k) => n + (k === 'taunt' ? (hasTrigger(x.card, x.taught, 'strike') || noTaunt(g, p, x) ? -2 : 0) : unitKeywords(x).includes(k) ? -1 : 0), 0);
  return can.map(x => ({ x, fit: fit(x), rank: buildRank(g, p, x, keep), v: unitScore(p, x, g) }))
    .sort((a, b) => b.fit - a.fit || Number(b.rank >= 2) - Number(a.rank >= 2) || b.v - a.v)[0]?.x;
}

function playArgsFor(g: Game, p: Player, u: Unit): PlayArgs {
  const fx = CARD_FX[u.card];
  const args: PlayArgs = {};
  if (KNOCKS_OUT.includes(u.card)) { const t = koTarget(g, p, u); if (t) args.target = t.uid; return args; }
  // Magnet Pull: merge onto the best Pokémon it can when the field is full, or sooner when a merge pays.
  const onto = mergeTarget(g, p, u);
  if (onto) { args.target = onto.uid; return args; }
  if (u.card === 'Shelmet') { const t = sturdyBug(g, p, x => x !== u); if (t) { args.target = t.uid; return args; } }
  if (fx?.target) {
    const c = g.ctx(p, u, 1);
    if (u.card === 'Orthworm') { args.target = bestHost(g, p, p.board.filter(x => x !== u && fx.target!(c, x)), [])?.uid; return args; }
    const t = bestTarget(g, p, x => x !== u && fx.target!(c, x));
    if (t) args.target = t.uid;
  }
  return args;
}

/** The Pokémon whose TMs make Wishiwashi faint first (Taunt) and twice (Sturdy). */
const FAINT_TMS = ['Froakie', 'Alomomola'];
/** Where a TM does the most: Taunt and Sturdy on a Wishiwashi that lacks them, while its build runs; else on Oricorio, on a Pokémon that keeps it, else the sturdiest for Taunt, or the best one. */
function moveTarget(g: Game, p: Player, fx: NonNullable<CardFx['move']>): Unit | undefined {
  const gives = fx.name === 'Withdraw' ? 'taunt' : fx.name === 'Aqua Ring' ? 'revive' : undefined;
  const wishi = gives && running(g, p).some(b => b.id === 'wishiwashi') ? bestTarget(g, p, u => u.card === 'Wishiwashi' && !unitKeywords(u).includes(gives)) : undefined;
  if (wishi) return wishi;
  const wing = slitherWing(p);
  if (wing && bugs(p) >= 2 && !(gives === 'revive' && sturdyBug(g, p))) return wing; // A TM used on it counts like an item.
  const coat = metagross(p);
  if (coat) return coat; // Its Metal Coat reaches the whole field.
  const dance = dancer(p);
  if (dance) return dance;
  if (onCards(g, p)) {
    const back = p.board.find(u => u.card === 'Wailord' && !p.turn[`wailord${u.uid}`]);
    if (back) return back; // It comes back, to be used once more.
    if (gives !== 'revive' && fx.name !== 'Brine') return bestTarget(g, p, u => g.keepsMoves(p, u)) ?? castTarget(g, p);
  }
  const keeps = bestTarget(g, p, u => g.keepsMoves(p, u));
  // The TM it keeps (Wailmer's first each turn) is the best one in the hand; `nextMove` uses that one first.
  if (keeps) return keeps;
  const water = bestTarget(g, p, u => isType(u.card, 'Water'));
  // Sturdy for the Pokémon Spectrier's field is built on; no Taunt for it before that.
  const first = summoner(p);
  if (first && gives === 'revive' && !sturdy(first)) return first;
  const rattata = gives === 'revive' ? sturdyRattata(g, p) ?? sturdyAnt(g, p) ?? sturdyBug(g, p) : undefined;
  if (rattata) return rattata;
  if (fx.name === 'Withdraw' || fx.name === 'Protect') return p.board.filter(u => (u !== first || sturdy(u)) && u.card !== 'Golisopod' || p.board.length < 2).sort((a, b) => b.hp - a.hp)[0];
  return water ?? bestTarget(g, p, () => true);
}

/** The Mart Pokémon to copy with Manaphy's Heart Swap: the one the AI wants most. */
const bestMart = (g: Game, p: Player): ShopSlot | undefined =>
  p.shop.filter((s): s is ShopSlot => !!s && s.card !== 'Manaphy').sort((a, b) => cardScore(g, p, b.card) - cardScore(g, p, a.card))[0];

/** The TM to use next. One that will be kept for good (Wailmer) comes first: a keyword it lacks, else Echoed Voice, which grows all game. */
function nextMove(g: Game, p: Player): number {
  const at = p.hand.flatMap((h, i) => (h.kind === 'move' && (!CARD_FX[h.from].move!.mart || bestMart(g, p)) ? [{ i, name: CARD_FX[h.from].move!.name }] : []));
  const keeper = dancer(p) ? undefined : bestTarget(g, p, u => g.keepsMoves(p, u));
  if (!at.length || !keeper) return at[0]?.i ?? -1;
  const gives: Record<string, Unit['kw'][number]> = { Brine: 'doubleAttack', 'Aqua Ring': 'revive' };
  const worth = (name: string) => (gives[name] && isType(keeper.card, 'Water') && !keeper.kw.includes(gives[name]) ? 2 : name === 'Echoed Voice' ? 1 : 0);
  return at.sort((a, b) => worth(b.name) - worth(a.name) || a.i - b.i)[0].i;
}

/** Plays everything useful from the hand. Returns true if anything happened. */
function playHand(g: Game, p: Player): boolean {
  let acted = false;
  /** Uses the first item in the hand that has a use. */
  const useItem = (): boolean => {
    const keep = ending.has(p) ? [] : heldFodder(g, p); // An item that does more when discarded waits for it.
    const ii = p.hand.findIndex(h => h.kind === 'item' && !keep.includes(h) && itemScore(g, p, h.item, true) > -50);
    if (ii < 0) return false;
    const h = p.hand[ii] as Extract<HandCard, { kind: 'item' }>;
    const fx = ITEM_FX[h.item];
    const c = g.ctx(p, p.board[0] ?? ({ uid: -1, card: 'Ditto', atk: 0, hp: 0, shiny: false } as Unit), 1);
    // Baton Pass sells its target: the weakest one. Flaaffy hands its +9/+9 to the hand when an item is used on it.
    const gen = slitherWing(p) ?? metagross(p) ?? runerigus(p);
    // Garchomp has to attack first, and Golisopod to outlast the summoners: no Taunt for them while anything else can take the item.
    // Rare Candy turns its target into a random Pokémon: never the build's own core card, while anything else can take it.
    const core = h.item === 'Rare Candy' ? new Set(onBuds(g, p) ? p.board.filter(u => buildRank(g, p, u) > 0) : pieces(g, p)) : undefined, spare = !!core && p.board.some(u => !core.has(u) && fx.target!(c, u));
    // The type of its target decides what these grow in the Mart.
    const grass = MART_BY_TYPE.includes(h.item) && growsMart(g, p) && p.board.some(u => isType(u.card, 'Grass') && fx.target?.(c, u));
    // Taunt on the summoner beside Ninjask has it knocked out before Ninjask attacks: not before it has Sturdy (user, 2026-12-22). Poké Toy takes a Taunt off again.
    const open = summoner(p), early = open && !sturdy(open) && p.board.length > 1 && (GIVES_TAUNT.includes(h.item) || (h.item === 'Poké Toy' && !unitKeywords(open).includes('taunt'))) ? open : undefined;
    const fits = (u: Unit) => u !== early && !!fx.target?.(c, u) && !(GIVES_TAUNT.includes(h.item) && noTaunt(g, p, u) && p.board.some(x => !noTaunt(g, p, x))) && !(grass && !isType(u.card, 'Grass')) && !(spare && core!.has(u)) && !(GIVES_TAUNT.includes(h.item) && u.card === 'Garchomp' && p.board.some(x => x.card !== 'Garchomp' && fx.target!(c, x)));
    const lucario = h.item === 'Expert Belt' ? p.board.find(u => u.card === 'Lucario') : undefined; // It passes each of the 3 Gems on.
    const t = !fx.target ? undefined : lucario ?? (gen && !LOSES_TARGET.includes(h.item) && fits(gen) ? gen : h.item === 'Baton Pass' ? byLeastKept(g, p, p.board.filter(u => fits(u)))[0] : (LOSES_TARGET.includes(h.item) ? bestTarget(g, p, u => u.card !== DANCER && fits(u)) : dancer(p, u => fits(u))) ?? (g.readyUnits(p).length ? p.board.find(u => u.card === 'Flaaffy' && fits(u)) : undefined) ?? (onCards(g, p) ? castTarget(g, p, fits) : undefined) ?? bestTarget(g, p, u => fits(u)));
    return g.play(p.id, ii, { target: t?.uid }).ok; // Unusable now: it stays in the hand.
  };
  /** Uses a TM: free, and gone at the end of the turn. */
  const useMove = (): boolean => {
    const mi = nextMove(g, p);
    if (mi < 0) return false;
    const fx = CARD_FX[(p.hand[mi] as Extract<HandCard, { kind: 'move' }>).from].move!;
    if (fx.mart) return g.play(p.id, mi, { mart: bestMart(g, p)!.id }).ok;
    return g.play(p.id, mi, { target: moveTarget(g, p, fx)?.uid }).ok;
  };
  const useGem = (): boolean => {
    const gi = p.hand.findIndex(h => h.kind === 'gem');
    if (gi < 0 || !p.board.length) return false;
    // Gem Day first: it improves every Gem after it.
    const day = p.hand.findIndex(h => h.kind === 'item' && h.item === 'Gem Day');
    if (day >= 0 && g.play(p.id, day, {}).ok) return true;
    // Lucario passes each Gem on to another Pokémon, so it gets them first.
    const t = (bugs(p) >= 3 ? slitherWing(p) : undefined) ?? metagross(p) ?? bestTarget(g, p, u => u.card === 'Lucario') ?? dancer(p) ?? (onCards(g, p) ? castTarget(g, p) : undefined) ?? bestTarget(g, p, u => isType(u.card, 'Fighting')) ?? bestTarget(g, p, () => true)!;
    return g.play(p.id, gi, { target: t.uid }).ok;
  };
  for (let guard = 0; guard < 40; guard++) {
    resolvePending(g, p);
    // Suicune's gain counts what was used before each Water Pokémon is played, so that goes first.
    if (p.board.some(u => u.card === 'Suicune') && g.readyUnits(p).some(u => isType(u.card, 'Water')) && (useMove() || useGem() || useItem())) { acted = true; continue; }
    // Mart items first when a Raikou is waiting: each one raises it by +4/+4.
    if (g.readyUnits(p).some(u => u.card === 'Raikou') && useItem()) { acted = true; continue; }
    if (sellBaller(g, p)) { resolvePending(g, p); acted = true; continue; }
    // Presents: opened at once, but after what is in the hand while Steelix counts the Shinies played and the Ground Pokémon on the field.
    const pi = p.hand.findIndex(h => h.kind === 'present'), openLast = p.hand.length < RULES.handSize && ownsSteelix(g, p);
    if (pi >= 0 && !openLast && g.play(p.id, pi).ok) { acted = true; continue; }
    // Pokémon
    const units = p.hand.map((h, i) => ({ h, i })).filter(x => x.h.kind === 'unit' && !x.h.boxed) as { h: Extract<HandCard, { kind: 'unit' }>; i: number }[];
    units.sort((a, b) => unitScore(p, b.h.unit, g) - unitScore(p, a.h.unit, g));
    const ready = units.filter(x => safeRecoil(p, recoilToPlay(p, x.h.unit.card)) && !holdBack(g, p, x.h.unit));
    // A core piece the field lacks goes in first, over the weakest Pokémon that isn't one (slot 7 when it's free).
    // So does another Dragonite, however small beside the field: each gives its own buff, but never over a card of its build.
    const piece = ready.find(x => fillsCore(g, p, x.h.unit.card, p.board)) ?? ready.find(x => bestHelper(g, p, x.h.unit.card, p.board)) ?? ready.find(x => x.h.unit.card === 'Dragonite' && moreEvokers(g, p));
    if (piece) {
      const out = p.board.length >= RULES.boardSize ? slotUnit(g, p) : undefined;
      if (!out || (!pieces(g, p).has(out) && sellOff(g, p, out.uid).ok)) {
        if (out) resolvePending(g, p);
        const i = p.hand.findIndex(h => h.kind === 'unit' && h.unit === piece.h.unit);
        if (i >= 0 && g.play(p.id, i, playArgsFor(g, p, piece.h.unit)).ok) { acted = true; continue; }
      }
    }
    // Cards to merge take no slot, so they go in after what is played, and before anything is cycled.
    const merge = ready.find(x => mergeTarget(g, p, x.h.unit)), body = ready.find(x => !merge || !isMagnet(x.h.unit.card));
    const top = merge && (keepersFull(p) || !body) ? merge : body;
    if (top) {
      if (!keepersFull(p) || top === merge) {
        if (g.play(p.id, top.i, playArgsFor(g, p, top.h.unit)).ok) { acted = true; continue; }
      } else {
        const worst = worstKeeper(g, p);
        if (worst && mayReplace(g, p, top.h.unit, worst) && swapWorth(g, p, unitScore(p, top.h.unit, g) - unitScore(p, worst, g) - replaceMargin(g, p, worst), (f, fp) => trySwap(f, fp, top.i))) {
          sellOff(g, p, worst.uid);
          const i = p.hand.findIndex(h => h.kind === 'unit' && h.unit === top.h.unit);
          if (i >= 0 && g.play(p.id, i, playArgsFor(g, p, top.h.unit)).ok) { acted = true; continue; }
        }
      }
    }
    // The cycle slot: a cycle card (or a dead one) is played there; it is sold when the slot is next needed.
    if (keepersFull(p)) {
      const c = nextCycle(g, p);
      if (c && playInSlot(g, p, c)) { acted = true; continue; }
      // Nothing to cycle: the best spare takes the slot now, so it gets this turn's buffs too.
      const s = slotUnit(g, p);
      if (!c && top && !reserved(g, p) && !spareKept(g, p, top.h.unit) && (!s || beats(g, p, top.h.unit, s)) && playInSlot(g, p, top.h.unit, false)) { acted = true; continue; }
    }
    if (pi >= 0 && openLast && g.play(p.id, pi).ok) { acted = true; continue; }
    if (useMove() || useGem() || useItem()) { acted = true; continue; }
    break;
  }
  return acted;
}

/** Combat events: a Pokémon that reacts to them strengthens the field while it's on it. */
const COMBAT_EVENTS = ['shieldLost', 'attack', 'dealt', 'faint', 'revived', 'summon', 'summonFull'];
/** "Trigger an extra time" kinds that repeat in combat (Ditto, Kyogre, Arceus). */
const COMBAT_EXTRA: ExtraKind[] = ['aftermath', 'strike', 'retaliate', 'prankster', 'moxie', 'combatUse'];
/** Strengthens the field while it's on it: repeats combat triggers, or reacts to what its friends do in combat. */
export function fieldStrengthener(u: Unit): boolean {
  const fx = CARD_FX[u.card];
  if (!fx) return false;
  return COMBAT_EXTRA.some(k => triggersAgain(u.card, k)) || !!fx.retaliate || Object.keys(fx.on ?? {}).some(k => COMBAT_EVENTS.includes(k));
}

/**
 * Where a Pokémon goes, left (attacks first) to right (user, 2026-12-18): Charge first, then Spread, then the rest,
 * then Aftermath, then those that strengthen the field while on it, and Taunt last. Okidogi goes before them all: the sooner it is
 * knocked out, the longer its Gems count (82% of trial fights won, against 22% on the right).
 */
export function arrangeRank(u: Unit): number {
  const k = unitKeywords(u);
  if (u.card === 'Okidogi') return -0.5;
  if (u.card === 'Garchomp') return -1; // Each attack uses a Dragon Fang, so it attacks first, even with Taunt (user, 2026-12-22).
  if (k.includes('taunt')) return 5;
  if (hasTrigger(u.card, u.taught, 'strike', u.magnets)) return 0;
  if (k.includes('cleave')) return 1;
  if (fieldStrengthener(u)) return 4;
  if (hasTrigger(u.card, u.taught, 'aftermath', u.magnets)) return 3;
  return 2;
}

function arrange(g: Game, p: Player) {
  // Ninjask and Accelgor trigger the left-most Aftermath: the build's own goes first among those, its core before its helpers.
  const repeats = p.board.some(u => u.card === 'Ninjask' || u.card === 'Accelgor'), keep = pieces(g, p);
  const lead = (u: Unit) => (repeats && arrangeRank(u) === 3 ? buildRank(g, p, u, keep) : 0);
  // A core Aftermath with Taunt (Blacephalon) stays last but for the other Aftermaths, which go behind it, so it is still the left-most.
  const ends = (u: Unit) => u.card !== 'Ninjask' && u.card !== 'Accelgor' && hasTrigger(u.card, u.taught, 'aftermath', u.magnets);
  const walls = repeats && [...keep].some(u => ends(u) && arrangeRank(u) === 5);
  // Ninjask attacks before Okidogi, to trigger its Aftermath once more.
  const early = p.board.some(u => u.card === 'Okidogi');
  // Spectrier: the left-most Ninjask attacks first, then its summoner stands right of it, so the summons meet a full field (user, 2026-12-22).
  const first = summoner(p), ninjask = first && p.board.find(u => u.card === 'Ninjask');
  // Vikavolt attacks first, or right behind Ninjask, which triggers it first: the sooner its buff comes, the more of the fight has it (trial fights in docs/ai-plan.md).
  const volts = onAftermath(g, p) && p.board.some(u => u.card === 'Vikavolt');
  // Rabsca stands behind the other Aftermaths, so its Rellor find room, and before what strengthens the field (trial fights in docs/ai-plan.md).
  const rolls = onRabsca(g, p) && !volts;
  const ants = onAnts(g, p); // Porygon brings back the first two Steel Pokémon that fainted, so it stands behind them.
  const rank = (u: Unit) => (ants && u.card === 'Porygon' && arrangeRank(u) !== 5 ? 4.5 : rolls && u.card === 'Rabsca' ? 3.5 : volts && u.card === 'Ninjask' ? -5 : volts && u.card === 'Vikavolt' ? -4 : u === ninjask ? -3 : u === first ? -2 : early && u.card === 'Ninjask' ? -0.7 : walls && ends(u) && !keep.has(u) ? 6 : arrangeRank(u) !== 4 ? arrangeRank(u) : u.card === 'Heracross' ? 4.2 : u.card === 'Golisopod' ? 4.1 : 4);
  // A stable sort: otherwise, within a rank, the field keeps its order.
  const want = besideDragonair(g, p, beside(g, p, p.board.map((u, i) => ({ u, i })).sort((a, b) => rank(a.u) - rank(b.u) || lead(b.u) - lead(a.u) || a.i - b.i).map(x => x.u)));
  // A swarm needs room for its Bugs, so Ninjask attacks third there, once the field has thinned.
  // Rabsca's build too: its Rellor needs the room.
  const waits = !first && !early && !volts && (hasGolisopod(p) || rolls) ? want.findIndex(u => u.card === 'Ninjask' && arrangeRank(u) === 0) : -1;
  if (waits >= 0 && waits < 2) want.splice(Math.min(2, want.length - 1), 0, ...want.splice(waits, 1));
  want.forEach((u, to) => { const from = p.board.indexOf(u); if (from !== to) g.move(p.id, from, to); });
}

/** The trial fights each line-up of Hilda's gets, the line-ups that get more, and how many more. */
const ENDS_TRIES = 4, ENDS_BEST = 6, ENDS_MORE = 12;
/**
 * Hilda's left-most and right-most Pokémon attack before the fight starts. No rule for who should go there came close to trying them
 * (docs/ai-plan.md, Hilda): every pair is put on the ends in trial fights against the next opponent, the others keeping their order.
 */
function hildaEnds(g: Game, p: Player) {
  const foe = trialFoes(g, p)[0], field = [...p.board];
  if (p.skill !== 'Hilda' || forks > 0 || field.length < 2 || !foe) return;
  /** The damage dealt, less the damage taken, over some fights. */
  const fights = (order: Unit[], from: number, n: number) => {
    let sum = 0;
    for (let i = from; i < from + n; i++) {
      const side = g.trialSide(p), units = order.map(u => side.units[field.indexOf(u)]);
      const r = simulate({ ...side, units }, g.trialSide(foe), (g.turn * 7919 + p.id * 131 + i * 1009) >>> 0);
      sum += r.winner === 0 ? r.damage : r.winner === 1 ? -r.damage : 0;
    }
    return sum;
  };
  const orders = field.flatMap(l => field.filter(r => r !== l).map(r => [l, ...field.filter(u => u !== l && u !== r), r]));
  const best = orders.map(order => ({ order, v: fights(order, 0, ENDS_TRIES) })).sort((a, b) => b.v - a.v).slice(0, ENDS_BEST)
    .map(x => ({ ...x, v: x.v + fights(x.order, ENDS_TRIES, ENDS_MORE) })).sort((a, b) => b.v - a.v)[0];
  best.order.forEach((u, to) => { const from = p.board.indexOf(u); if (from !== to) g.move(p.id, from, to); });
}

// ───────────── Trainer skills (docs/ai-plan.md, step 3) ─────────────

/** Nemona: Copycat only when the last opponent's field has a card that completes a pair or triple, or beats the Mart. */
function copycatWorth(g: Game, p: Player): boolean {
  const owned = ownedUnits(g, p);
  const mart = Math.max(0, ...p.shop.map(s => (s ? cardScore(g, p, s.card, [s.atk, s.hp]) : 0)));
  // Only with ₽ left to buy the copy after paying for the skill.
  if (p.gold < 1 + RULES.buyCost) return false;
  return p.lastOpponentBoard.some(n => !card(n).special && ((g.pool[n] ?? 0) > 0)
    && (owned.some(u => u.card === n && !u.shiny) || cardScore(g, p, n) > mart + 8));
}

/** Briar: trial fights of the fight she was given; she bets on the likelier winner (0 = the first player). */
function likelierWinner(g: Game, a: Player, b: Player): 0 | 1 {
  let wa = 0, wb = 0;
  for (let i = 0; i < TRIALS; i++) {
    const r = simulate(g.trialSide(a), g.trialSide(b), (g.turn * 7919 + a.id * 131 + b.id * 17 + i * 1009) >>> 0);
    if (r.winner === 0) wa++; else if (r.winner === 1) wb++;
  }
  return wa >= wb ? 0 : 1;
}
const TRIALS = 12;

/** What a keyword Penny's System Hack gave is worth on a body this size, beside the stats. */
function hackValue(kw: readonly Keyword[] | undefined, atk: number, badge: number): number {
  let v = 0;
  for (const k of kw ?? []) v += k === 'doubleAttack' ? 0.8 * atk : k === 'poisonous' ? 3 + 1.5 * badge : k === 'shield' ? 2 + badge : k === 'revive' ? 2 + 0.5 * badge : k === 'resilient' ? 2 : 1;
  return v;
}

/** Jasmine sets a Secret every turn: it is free, and one that doesn't happen stays. The one worth the most in a fight first. */
const SECRET_ORDER: Secret[] = ['Toxic Spikes', 'Double Team', 'Iron Defense', 'Endure'];
function setSecret(g: Game, p: Player): boolean {
  if (!g.skillInfo(p).usable) return false;
  const options = g.unsetSecrets(p);
  if (!g.useSkill(p.id).ok) return false;
  g.choose(p.id, options.indexOf(SECRET_ORDER.find(s => options.includes(s))!));
  return true;
}

/** What a Discover from these cards is likely worth: the best of 3 is about the top quarter, by copies in the pool. */
function discoverWorth(g: Game, p: Player, f: (name: string) => boolean): number {
  const all = SHOP_CARDS.filter(c => (g.pool[c.name] ?? 0) > 0 && f(c.name)).map(c => ({ n: g.pool[c.name], v: cardScore(g, p, c.name) })).sort((a, b) => b.v - a.v);
  let left = all.reduce((s, x) => s + x.n, 0) / 4;
  for (const x of all) if ((left -= x.n) <= 0) return x.v;
  return -Infinity;
}
/** Perrin removes a Pokémon outside the build when what replaces it is likely about as good: choosing from 3 also finds pieces and copies, which the estimate misses (measured in docs/ai-plan.md). */
function retakeTarget(g: Game, p: Player): Unit | undefined {
  if (!g.skillInfo(p).usable) return undefined;
  const keep = pieces(g, p), worth = new Map<number, number>();
  const gain = (u: Unit) => {
    const b = Math.max(1, card(u.card).badge - 1);
    if (!worth.has(b)) worth.set(b, discoverWorth(g, p, n => card(n).badge === b));
    return worth.get(b)! - unitScore(p, u, g);
  };
  const best = p.board.filter(u => g.canTarget(p, u) && buildRank(g, p, u, keep) === 0).map(u => ({ u, v: gain(u) })).sort((a, b) => b.v - a.v)[0];
  return best && best.v > -4 ? best.u : undefined;
}
/** Mallow throws in what is left once nothing in the Mart is worth buying: the type the field has most of, then the Pokémon worth the least. */
function potSlot(g: Game, p: Player): ShopSlot | undefined {
  if (!g.skillInfo(p).usable) return undefined;
  const types = boardTypes(p), fit = (s: ShopSlot) => Math.max(...leadTypes(s.card).map(t => (t === 'Normal' ? 0.5 : types.get(t) ?? 0)));
  return p.shop.filter((s): s is ShopSlot => !!s && !fillsCore(g, p, s.card, ownedUnits(g, p)) && !g.wouldEvolve(p, s.card))
    .map(s => ({ s, f: fit(s), v: cardScore(g, p, s.card, [s.atk, s.hp]) })).sort((a, b) => b.f - a.f || a.v - b.v)[0]?.s;
}

/** Briar's bet: ₽1 for 3 Pearls if right, worth it on any fight. The fight is random; she picks the likelier winner. */
function briarBet(g: Game, p: Player): boolean {
  if (!g.skillInfo(p).usable || !g.useSkill(p.id).ok) return false;
  const pd = p.pending[0];
  if (pd?.kind === 'option' && pd.players) g.choose(p.id, likelierWinner(g, g.player(pd.players[0]), g.player(pd.players[1])));
  return true;
}

/** Karen: Sturdy on the Pokémon most likely to die early: one with Taunt, else the first attacker. */
function karenTarget(g: Game, p: Player): Unit | undefined {
  const ok = p.board.filter(u => g.canTarget(p, u)), first = summoner(p);
  if (first && ok.includes(first)) return first;
  const rattata = sturdyRattata(g, p, u => ok.includes(u)) ?? sturdyAnt(g, p, u => ok.includes(u)) ?? sturdyBug(g, p, u => ok.includes(u));
  if (rattata) return rattata;
  return ok.filter(u => unitKeywords(u).includes('taunt')).sort((a, b) => unitScore(p, b, g) - unitScore(p, a, g))[0] ?? ok[0];
}

/** Agatha knocks out only a Pokémon with Sturdy, which comes back; any other would be gone for good. */
const agathaFodder = (g: Game, p: Player) =>
  [...p.board].filter(u => g.canTarget(p, u) && comesBack(g, p, u)).sort((x, y) => unitScore(p, x, g) - unitScore(p, y, g))[0];

/** A Mart Pokémon scoring this much is a build piece or a triple's third copy (the same bar as `aiTurn`'s hunt). */
const KEY_SCORE = 24;
/** The badge the Emissary's build starts to reroll for its pieces at (docs/ai-plan.md). */
const SEEK_BADGE = 4;
/** What a build piece in the Mart counts for in a Rocket Rouse, times its price (2 and 3 measured the same, 1 worse). */
const ROUSE_KEY = 2;
/**
 * Ariana's Rocket Rouse is worth it when what she would keep is worth at least the skill. A Pokémon counts at its
 * price when it fills a free slot or beats the field's weakest, twice that when it's a build piece or a triple's third
 * copy, and at ₽1 otherwise (played and sold). Items count when worth buying. Otherwise she waits: it costs ₽1 less
 * each turn, and the Mart grows with her badge. Also asking for ₽3 or ₽6 more below Badge 4 measured worse.
 */
function rouseWorth(g: Game, p: Player): boolean {
  const cost = g.skillCost(p);
  if (cost === 0) return true;
  let room = RULES.handSize - p.hand.length;
  let free = RULES.boardSize - p.board.length - g.readyUnits(p).length;
  const worst = p.board.length >= RULES.boardSize ? Math.min(...p.board.map(u => unitScore(p, u, g))) : -Infinity;
  let value = 0;
  for (const s of p.shop) {
    if (!s || room-- <= 0) continue;
    const score = cardScore(g, p, s.card, [s.atk, s.hp]);
    if (score >= KEY_SCORE) value += ROUSE_KEY * g.buyCost(p, s);
    else if (free-- > 0 || score > worst) value += g.buyCost(p, s);
    else value += 1;
  }
  for (const s of p.itemShop) if (s && room-- > 0 && itemScore(g, p, s.item) + 6 > 4) value += g.itemCost(p, s.item);
  return value >= cost;
}

/** Lillie: the turn the bots take her ₽, unless they are about to be knocked out: waiting adds ₽1 a turn, but the ₽ is worth more early. A guess, not measured. */
const DETERMINED_TURN = 6;
/**
 * Skills used before buying (Sada, Nessa, Nemona; Cynthia early). Measured in ai-duel: Maylene's Gems, Bea's
 * Discover and Agatha's knock-out do better with the ₽ left after buying, and Briar bets with leftover ₽ (she holds ₽1 for it later on).
 */
function skillsFirst(g: Game, p: Player) {
  for (let i = 0; i < 3 && p.alive; i++) {
    const info = g.skillInfo(p);
    if (!info.usable) return;
    let r;
    if (p.skill === 'Iono') { streamer(g, p); return; }
    if (p.skill === 'Acerola') { premonition(g, p); return; }
    switch (p.skill) {
      case 'Cynthia': if (g.turn > 3) return; r = g.useSkill(p.id); break; // The earlier, the longer it pays.
      case 'Lillie': if (g.turn < DETERMINED_TURN && p.hp + p.armor > DESPERATE) return; r = g.useSkill(p.id); break;
      case 'Ariana': if (!rouseWorth(g, p)) return; r = g.useSkill(p.id); break;
      case 'Sada': case 'Nessa': r = g.useSkill(p.id); break;
      case 'Serena': { if (p.gold < 1 + RULES.buyCost) return; const s = upgradeSlot(g, p); if (!s) return; r = g.useSkill(p.id, undefined, undefined, s.id); break; }
      case 'Nemona': if (!copycatWorth(g, p)) return; r = g.useSkill(p.id); break;
      default: return;
    }
    if (!r.ok) return;
    resolvePending(g, p);
  }
}

/** Serena: the Mart Pokémon worth the least, if it scores below a typical card of the next badge. */
function upgradeSlot(g: Game, p: Player): ShopSlot | undefined {
  const slots = g.upgradeSlots(p).map(s => ({ s, v: cardScore(g, p, s.card, [s.atk, s.hp]) })).sort((a, b) => a.v - b.v);
  const s = slots[0];
  if (!s) return undefined;
  const typical = SHOP_CARDS.filter(c => c.badge === g.upgradeBadge(s.s.card) && (g.pool[c.name] ?? 0) > 0).map(c => cardScore(g, p, c.name)).sort((a, b) => a - b);
  return typical.length && s.v < typical[Math.floor(typical.length / 2)] ? s.s : undefined;
}

/** Mela's Starfire takes a Mart card for ₽2 and Recoil 2: the card worth the most over its normal price. */
function starfire(g: Game, p: Player, opts: { kind: 'unit' | 'item'; i: number; score: number; cost: number }[]): boolean {
  if (p.skill !== 'Mela' || !g.skillInfo(p).usable || !safeRecoil(p, 2)) return false;
  const best = opts.filter(o => o.cost > 2).sort((a, b) => b.score + b.cost - (a.score + a.cost))[0];
  const slot = best && (best.kind === 'unit' ? p.shop[best.i] : p.itemShop[best.i]);
  return !!slot && g.useSkill(p.id, undefined, undefined, slot.id).ok;
}

/** The turn from which Bucks levels again. */
const BUCKS_LEVELS = 8;
/** The badge the AI aims for this turn. */
function badgeTarget(g: Game, p: Player, landed = false): number {
  let t = BADGE_CURVE[Math.min(g.turn, BADGE_CURVE.length) - 1] ?? 6;
  // Dawn levels toward the badge her next Discovered Pokémon waits on, once it's the next one.
  if (p.skill === 'Dawn' && p.festival.some(f => f.badge === p.badge + 1)) t = Math.max(t, p.badge + 1);
  // Erika buys her badge when the ₽3 discount lands.
  if (p.skill === 'Erika' && landed) t = Math.max(t, p.badge + 1);
  // Roxie gets ₽2 back for every badge, so each one costs her ₽2 less: she levels a badge sooner.
  if (p.skill === 'Roxie') t += 1;
  // A curve that reacts (docs/ai-plan.md, step 5): faster when healthy and rich, slower when hurt or behind.
  const life = p.rival ? RULES.startHp : p.hp + p.armor;
  const power = (q: Player) => q.board.reduce((s, u) => s + u.atk + u.hp, 0);
  const others = g.alive().filter(q => q !== p);
  const avg = others.length ? others.reduce((s, q) => s + power(q), 0) / others.length : 0;
  const weak = g.turn >= 3 && power(p) < 0.7 * avg;
  if (life >= 25 && !weak && p.gold >= p.badgeCost + RULES.buyCost) t += 1;
  else if (life <= 12 || weak) t -= 1;
  // Bucks stays on Badge 2, where Deerling turn up most, until late; then it levels for Sawsbuck and better Pokémon.
  const pl = planOf(g, p);
  if (pl?.build.id === 'bucks' && g.turn < BUCKS_LEVELS) t = Math.min(t, 2);
  if (p.badge === 5 && onFossils(g, p)) return 5; // Every fossil is there from Badge 5 on, and a Badge 6 Mart shows hardly more: the ₽ goes to rerolls.
  return Math.min(6, t);
}

/** Hunting: the least chance that one refresh shows a missing piece. One Badge 5 card is at about 3%, one Badge 6 card at 2.4%: both are worth hunting. */
const HUNT_CHANCE = 0.02;
/**
 * Hunting the last pieces: the top build lacks one or two core slots, and a refresh has a fair chance to show one at the
 * AI's badge (the card, or the third copy of the stage before it; any copy, for a build that gets the card by a triple). The AI then rerolls more to find it.
 */
function hunting(g: Game, p: Player): boolean {
  const top = planOf(g, p);
  if (!top || top.done || top.progress < 0.5) return false;
  const owned = ownedUnits(g, p);
  const missing = openSlots(toCommit(top.build), owned);
  if (!missing.length || missing.length > 2) return false;
  const finds = new Set(missing.flat().flatMap(n => { const pre = card(n).from; return pre && owned.filter(u => u.card === pre && !u.shiny).length === 2 ? [n, pre] : [n]; }).map(fossilOf));
  for (const slot of missing) for (const pre of tripling(top.build, slot, owned)) {
    // One Ivysaur is two finds away from Venusaur: it is bought when it turns up, but the ₽ goes to the field until there are two.
    if (supported(g, p, pre) && (top.build.id !== 'surge' || owned.filter(u => u.card === pre && !u.shiny).length >= 2)) finds.add(fossilOf(pre));
  }
  let pool = 0, hits = 0;
  for (const [n, k] of Object.entries(g.pool)) if (card(n).badge <= p.badge) { pool += k; if (finds.has(n)) hits += k; }
  return pool > 0 && 1 - (1 - hits / pool) ** g.shopSize(p) >= HUNT_CHANCE;
}

// ───────────── Trying a swap: the field it gives, fought ─────────────

/** The fields a swap is tried against: the next opponent's, and the two strongest others. */
function trialFoes(g: Game, p: Player): Player[] {
  const power = (q: Player) => q.board.reduce((s, u) => s + u.atk + u.hp, 0);
  const pair = g.nextPairs?.find(([a, b]) => a === p || b === p);
  const next = pair ? (pair[0] === p ? pair[1] : pair[0]) : null;
  const others = g.alive().filter(q => q !== p && q !== next && q.board.length).sort((a, b) => power(b) - power(a)).slice(0, next && next !== 'ghost' ? 2 : 3);
  return next && next !== 'ghost' && next.board.length ? [next, ...others] : others;
}

/** How a field fights: the average damage it deals (positive) or takes (negative) over a few trial fights. */
function fieldPower(g: Game, p: Player, foes: Player[]): number {
  if (!foes.length) return 0;
  const TRIES = 4;
  let sum = 0;
  for (const q of foes) for (let i = 0; i < TRIES; i++) {
    const r = simulate(g.trialSide(p), g.trialSide(q), (g.turn * 7919 + q.id * 131 + i * 1009) >>> 0);
    sum += r.winner === 0 ? r.damage : r.winner === 1 ? -r.damage : 0;
  }
  return sum / (foes.length * TRIES);
}

/**
 * Whether to swap a Pokémon on a full field for a new one. The scores weigh what lasts (builds, copies, the
 * trainer); the trial fights weigh what the field becomes: the swap is made in a fork of the game, with every
 * Debut and buff, and both fields fight the same opponents. Clear calls skip the fights.
 */
function swapWorth(g: Game, p: Player, base: number, act: (f: Game, fp: Player) => boolean): boolean {
  if (Math.abs(base) > 12 || forks > 0) return base > 0; // In a trial turn, the scores alone.
  const foes = trialFoes(g, p);
  const fork = g.fork(p.id);
  if (!foes.length || !fork) return base > 0;
  if (!act(fork.g, fork.p)) return false;
  resolvePending(fork.g, fork.p);
  return base + 1.5 * (fieldPower(fork.g, fork.p, foes) - currentPower(g, p, foes)) > 0;
}

// ───────────── Levelling by trial turns ─────────────

/** Trial turns running (forked turns don't fork again, and use scores alone for swaps). */
let forks = 0;
/** Fork players told not to level in their trial turn. */
const noLevel = new WeakSet<Player>();
/**
 * How much trial-fight damage each badge is worth giving up at full life (index: the badge it reaches, 2–6);
 * it shrinks as life drops. Each level is tuned on its own in ai-duel (2026-12-18): only Badge 4 measured
 * differently, at 0 (level to it only when that costs nothing in the trial fights). A negative worth leaves that level to the curve.
 */
const LEVEL_WORTH = [0, 0, 2, 2, 0, 2, 2];

/** What a level is worth on top when a missing piece of the build waits on a higher badge: this much, and more the likelier the build is to be finished. */
const PIECE_LEVEL = 2, PIECE_CHANCE = 12;
function pieceLevel(g: Game, p: Player): number {
  const top = pieceBuild(g, p);
  if (!top || top.done) return 0;
  const owned = ownedUnits(g, p);
  // A piece on its way by a triple doesn't wait on the badge.
  if (!openSlots(toCommit(top.build), owned).some(slot => slot.every(n => card(n).badge > p.badge) && !tripling(top.build, slot, owned).length)) return 0;
  return PIECE_LEVEL + PIECE_CHANCE * top.chance;
}

/** Below this much life, a build's rush to a badge waits. */
const RUSH_LIFE = 15;
/** Whether the AI's build has its missing pieces at a higher badge and goes straight for it (Flying's generators, from Badge 5; Volcarona, once Blacephalon's build runs). */
function rushes(g: Game, p: Player): boolean {
  const top = pieceBuild(g, p);
  if (!top || (!p.rival && p.hp + p.armor < RUSH_LIFE)) return false;
  const { rush, late } = top.build;
  return top.done ? !!late && p.badge < late.badge && !ownedUnits(g, p).some(u => u.card === late.card) : !!rush && p.badge < rush;
}

/** Whether trial turns decide the level, unless a trainer or build sets its own (Dawn, Erika, Bucks). */
function levelTrials(g: Game, p: Player): boolean {
  if (forks > 0 || LEVEL_WORTH[p.badge + 1] < 0) return false;
  if (p.skill === 'Dawn' || p.skill === 'Erika') return false;
  const pl = planOf(g, p);
  if (p.badge === 5 && onFossils(g, p)) return false;
  return !(pl?.build.id === 'bucks' && g.turn < BUCKS_LEVELS);
}

/**
 * Level now, or buy with the ₽ instead? Both turns are played out in forks of the game, and both fields fight the
 * same opponents. A badge pays later, so the AI levels unless that costs more damage than it's worth now.
 */
function levelByTrial(g: Game, p: Player): boolean | null {
  const foes = trialFoes(g, p);
  const a = g.fork(p.id), b = g.fork(p.id);
  if (!foes.length || !a || !b) return null;
  forks++;
  try {
    if (!a.g.buyBadge(a.p.id).ok) return null;
    noLevel.add(a.p); noLevel.add(b.p);
    aiTurn(a.g, a.p); aiTurn(b.g, b.p);
    if (!a.p.alive || !b.p.alive) return null;
    const loss = fieldPower(b.g, b.p, foes) - fieldPower(a.g, a.p, foes);
    const life = p.rival ? RULES.startHp : p.hp + p.armor;
    return loss <= (LEVEL_WORTH[p.badge + 1] + pieceLevel(g, p)) * Math.max(0, life - 8) / (RULES.startHp - 8);
  } finally { forks--; }
}

/** The current field's power, kept while the field and the foes stay the same. */
const powerCache = new WeakMap<Player, { key: string; v: number }>();
function currentPower(g: Game, p: Player, foes: Player[]): number {
  const key = `${g.turn}|${[p, ...foes].map(q => q.board.map(u => `${u.uid}:${u.atk}/${u.hp}:${u.kw.join()}`).join(',')).join('|')}`;
  const hit = powerCache.get(p);
  if (hit?.key === key) return hit.v;
  const v = fieldPower(g, p, foes);
  powerCache.set(p, { key, v });
  return v;
}

/** In a fork: sells the weakest Pokémon kept for combat (of the whole field with `any`) and plays the hand Pokémon at `hand`. */
function trySwap(f: Game, fp: Player, hand: number, any = false): boolean {
  const h = fp.hand[hand];
  if (h?.kind !== 'unit') return false;
  const worst = any ? byLeastKept(f, fp, fp.board)[0] : worstKeeper(f, fp);
  if (!worst || !sellOff(f, fp, worst.uid).ok) return false;
  const i = fp.hand.indexOf(h);
  return f.play(fp.id, i, playArgsFor(f, fp, h.unit)).ok;
}

/** Spare ₽ (lost at the end of the turn): the least an item must be worth, price aside, and the rerolls spent looking for one. */
const SPARE_ITEM = 0;
const SPARE_REROLLS = 3;

/**
 * Freezing the Mart at the end of the turn (free): when it holds a card worth coming back for. That's a third
 * copy for a triple, a core piece the top build lacks, or a Pokémon that would clearly beat the weakest on a full field.
 */
export function freezeWorth(g: Game, p: Player): boolean {
  const owned = ownedUnits(g, p);
  const top = planOf(g, p);
  const missing = top && (top.done || top.progress >= FREEZE_LEAN)
    ? openSlots(top.build, owned).flat().flatMap(n => [n, ...earlier(n)]).filter(n => supported(g, p, n))
    : [];
  const full = p.board.length >= RULES.boardSize;
  const worst = full ? Math.min(...p.board.map(u => unitScore(p, u, g))) : 0;
  return p.shop.some(s => {
    if (!s) return false;
    if (owned.filter(u => u.card === becomes(s.card) && !u.shiny).length >= 2) return true;
    if (missing.includes(becomes(s.card))) return true;
    if (BALLERS.includes(s.card) && onBucks(g, p)) return true;
    if (onMagnets(g, p) && isMagnet(s.card)) return true; // Next turn's first merge.
    return full && FREEZE_BEATS > 0 && cardScore(g, p, s.card, [s.atk, s.hp]) - worst > FREEZE_BEATS;
  });
}
const FREEZE_LEAN = 0.5;
const FREEZE_BEATS = 12;

/** Never level if it leaves no ₽ to fill an empty field. */
const canLevel = (g: Game, p: Player) => p.board.length > 0 || g.readyUnits(p).length > 0 || p.gold - p.badgeCost + (p.skill === 'Roxie' ? RULES.rampingGold : 0) >= RULES.buyCost;

/**
 * The opening (user, 2026-12-22): Badge 2 on turn 2, before any skill or buy. The trial turns see only this turn's fight, so
 * they put it off. Not for Cynthia, whose Amulet Coin comes first on turns 1–3 (user), nor with nothing to field, unless the badge brings Dawn's Pokémon.
 */
function openingLevel(g: Game, p: Player) {
  if (g.turn !== 2 || p.badge !== 1 || p.skill === 'Cynthia' || p.gold < p.badgeCost) return;
  if (canLevel(g, p) || (p.skill === 'Dawn' && p.festival.some(f => f.badge === 2))) g.buyBadge(p.id);
}

export function aiTurn(g: Game, p: Player) {
  if (!forks) readLeans(g); // A trial turn has them already.
  recoilAtStart.set(p, p.stats.recoilTaken);
  ending.delete(p);
  resolvePending(g, p);
  if (g.skipping(p)) return; // Dawn and Taunie: straight to combat.
  openingLevel(g, p);
  skillsFirst(g, p);
  if (!p.alive) return;
  const grass0 = Math.floor((p.counters.grassPlayed ?? 0) / RULES.overgrowthGrass);
  const badge0 = p.badge, used0 = p.counters.used ?? 0;
  let rerolls = 0, spareRerolls = 0;
  /** Trial turns' answer: level now, or not this turn. Null until asked; a fork's turn is told not to level. */
  let trialLevel: boolean | null = noLevel.has(p) ? false : null;
  const maxRerolls = g.turn >= 6 ? 4 : 2;
  const hunt = hunting(g, p);
  for (let guard = 0; guard < 60; guard++) {
    evokerFirst(g, p);
    beaconFirst(g, p);
    playHand(g, p);
    if (!p.alive) return;
    if (recycleKomala(g, p)) continue;
    // An item that pays itself back comes first of all: later, the ₽ to buy it with may be gone.
    if (p.hand.length < RULES.handSize) {
      const free = p.itemShop.findIndex(s => {
        if (!s || !(s.item in PAYS_BACK) || g.itemBuysWithRecoil(s.item)) return false;
        const cost = g.itemCost(p, s.item);
        return cost <= PAYS_BACK[s.item] && cost <= p.gold && itemScore(g, p, s.item) > -50;
      });
      if (free >= 0 && g.buyItem(p.id, free).ok) continue;
    }
    // A core piece in the Mart is bought before anything else, a badge included.
    const wants = (s: ShopSlot | null): s is ShopSlot => !!s && !g.buysWithRecoil(s) && supported(g, p, s.card) && (fillsCore(g, p, becomes(s.card), ownedUnits(g, p)) || finishes(g, p, becomes(s.card), ownedUnits(g, p)) || bestHelper(g, p, s.card, ownedUnits(g, p)) || collecting(g, p).has(becomes(s.card)));
    if (p.hand.length < RULES.handSize) {
      const at = p.shop.findIndex(s => wants(s) && g.buyCost(p, s) <= p.gold);
      if (at >= 0 && g.buy(p.id, at).ok) continue;
    }
    // Level up on the curve, or when it is free; trial turns decide instead, on every turn (once a turn; turns 3–7 only measured worse).
    const target = badgeTarget(g, p, Math.floor((p.counters.grassPlayed ?? 0) / RULES.overgrowthGrass) > grass0);
    // A cycling build with its engine on the field cycles on the turn after a level, rather than level twice in a row (user, 2026-12-22).
    const cyclesNow = p.badgeCost > 0 && p.counters.aiLevelled === g.turn - 1 && running(g, p).some(b => b.style === 'cycle');
    const affords = p.badge < 6 && canLevel(g, p) && p.gold >= p.badgeCost && !cyclesNow;
    if (affords && !noLevel.has(p) && rushes(g, p) && g.buyBadge(p.id).ok) continue;
    if (affords && p.badgeCost > 0 && trialLevel === null && levelTrials(g, p)) trialLevel = levelByTrial(g, p);
    if (affords && (p.badgeCost === 0 || (trialLevel ?? p.badge < target))) {
      if (g.buyBadge(p.id).ok) { if (trialLevel) trialLevel = false; continue; }
    }
    if (fangFirst(g, p)) { resolvePending(g, p); continue; }
    // Best shop option.
    const opts: { kind: 'unit' | 'item'; i: number; score: number; cost: number }[] = [];
    const short = targetsShort(g, p) > 0;
    /** Whether this card gives a summoner the target it lacks. */
    const aims = (name: string) => short && isType(name, 'Electric') && !HAND_READERS.includes(name) && !ELECTRIC_RUNAWAYS.includes(name);
    p.shop.forEach((s, i) => {
      if (!s || !supported(g, p, s.card)) return;
      // Volcanion costs Recoil, not ₽.
      if (g.buysWithRecoil(s)) { if (safeRecoil(p, g.buyCost(p, s))) opts.push({ kind: 'unit', i, score: cardScore(g, p, s.card, [s.atk, s.hp]), cost: 0 }); return; }
      opts.push({ kind: 'unit', i, score: cardScore(g, p, s.card, [s.atk, s.hp]) + (p.skill === 'Penny' ? hackValue(s.kw, card(s.card).atk + s.atk, card(s.card).badge) : 0) + (aims(s.card) ? TARGET_WORTH : 0), cost: g.buyCost(p, s) });
    });
    p.itemShop.forEach((s, i) => { if (s) opts.push({ kind: 'item', i, score: itemScore(g, p, s.item) + 6, cost: g.itemBuysWithRecoil(s.item) ? 0 : g.itemCost(p, s.item) }); });
    // Briar holds ₽1 for her bet once her field is set up: ₽1 for a fair chance at 3 Pearls.
    const hold = p.skill === 'Briar' && p.board.length >= 4 && g.skillInfo(p).usable ? 1 : 0;
    const affordable = opts.filter(o => o.cost <= p.gold - hold && p.hand.length < RULES.handSize).sort((a, b) => b.score - a.score);
    // An empty field takes a Pokémon first.
    if (!p.board.length && !g.readyUnits(p).length && affordable.some(o => o.kind === 'unit')) affordable.splice(0, affordable.length, ...affordable.filter(o => o.kind === 'unit'));
    if (starfire(g, p, opts)) { if (!p.alive) return; continue; }
    // Buying counts slot 7 as an ordinary slot: a Pokémon that beats the weakest of all 7 goes into it before combat.
    const boardFull = p.board.length >= RULES.boardSize;
    const least = boardFull ? byLeastKept(g, p, p.board)[0] : undefined;
    const worst = least ? unitScore(p, least, g) : -Infinity;
    // Hunting the last piece: ₽ goes to rerolls, not to items or replacing Pokémon (the piece itself scores far above 24).
    const huntNow = hunt && hunting(g, p) && p.board.length >= 3;
    // A build that runs on its fuel (Salamence's Debuts) rerolls for it before it buys ordinary items.
    const digNow = keepersFull(p) && rerolls < 10 && p.gold > RULES.buyCost && !!running(g, p)[0]?.digs && !(onBuds(g, p) && !openSlots(planOf(g, p)!.build, ownedUnits(g, p)).length); // Only for the build that leads. Solosis's, only until it has every piece.
    const lily = p.board.some(u => u.card === 'Lilligant'); // Each item grows the Mart, so items are fuel too.
    const sells = onBucks(g, p); // Its ₽ goes to finding Deerling, not to a filler for slot 7.
    // Lucario grows on Gems, which come from Fighting Pokémon: it rerolls past the other types while it can pay for a reroll and a buy. Its last ₽3 still cycles one.
    const digsGems = digNow && running(g, p)[0]?.id === 'lucario';
    // Ampharos the same: past what it doesn't count, unless that is an Electric Pokémon for the field.
    const amps = onApm(p) && keepersFull(p) && rerolls < 10 && p.gold > RULES.buyCost;
    // Magnetize: every merge grows the field, so its ₽ goes to those cards, and rerolls look for them.
    const pulls = digNow && onMagnets(g, p);
    const past = (o: (typeof opts)[number]) => pulls && o.score < KEY_SCORE && (o.kind === 'item' || (!fuels(g, p, p.shop[o.i]!.card) && !wants(p.shop[o.i]))) || amps && o.kind === 'unit' && o.score < 24 && card(p.shop[o.i]!.card).badge > AMP_BADGE && !isType(p.shop[o.i]!.card, 'Electric') && !wants(p.shop[o.i]) || digsGems && o.kind === 'unit' && o.score < 24 && !fuels(g, p, p.shop[o.i]!.card) && !wants(p.shop[o.i]);
    // Slither Wing grows on what is used on it: other items, and Pokémon that neither give any nor bring the Bugs it lacks, are left (cycle cards too) while there is ₽ to reroll.
    // Feraligatr's build the same: only what gives cards to use on a Pokémon.
    // Metagross's build too, and Pokémon with Stalwart while any other is on the field.
    const cardsOn = onCards(g, p) && keepersFull(p), coats = onCoat(g, p) && keepersFull(p), wing = (onWing(g, p) && keepersFull(p)) || cardsOn || coats;
    // Rabsca's build the same, but any cheap Mart item counts, and Pokémon that give one.
    const rolls = onRabsca(g, p) && keepersFull(p);
    // Durant's build looks for its own cards while it can pay for a reroll and a buy: nothing else grows it.
    const ants = onAnts(g, p) && keepersFull(p);
    // From Badge 4 the Emissary's build rerolls past everything but its own cards and items for ₽1, which it can discard: for the core cards it lacks, then for more copies of them.
    const seeks = onEmissary(g, p) && keepersFull(p) && p.badge >= SEEK_BADGE;
    // With Relicanth on the field each fossil that revives is +7/+7 for all of it: its bots reroll past everything else.
    const revives = onFossils(g, p) && !claysOn(p) && keepersFull(p); // Golurk's items give more.
    // Golurk and Runerigus grow the field with every Mart item, a ₽1 one as much as a ₽3 one: it rerolls past dear items and Pokémon that give none.
    const clays = claysOn(p) && keepersFull(p);
    const idle = (o: (typeof opts)[number]) => {
      if (revives && rerolls < 10 && p.gold > RULES.buyCost) return o.score < KEY_SCORE + (o.kind === 'unit' ? Math.max(0, worst) : 0) && !(o.kind === 'unit' && (startsFossil(p, p.shop[o.i]!.card) || wants(p.shop[o.i])));
      if (seeks && rerolls < 10 && p.gold > RULES.buyCost) return o.score < KEY_SCORE + (o.kind === 'unit' ? Math.max(0, worst) : 0) && (o.kind === 'item' ? o.cost > 1 : !wants(p.shop[o.i]));
      if (ants) return rerolls < 10 && p.gold > RULES.buyCost && o.score < KEY_SCORE + (o.kind === 'unit' ? Math.max(0, worst) : 0) && !(o.kind === 'unit' && (feedsAnts(p.shop[o.i]!.card) || wants(p.shop[o.i])));
      if (rolls && rerolls < 10 && p.gold >= RULES.rerollCost + 1) {
        if (o.kind === 'item') return o.cost > 2 && o.score < KEY_SCORE;
        const name = p.shop[o.i]!.card;
        return o.score < KEY_SCORE + worst && !ITEM_CARDS[name] && !wants(p.shop[o.i]);
      }
      if (clays && !wing && rerolls < 10 && p.gold >= RULES.rerollCost + 1) {
        if (o.kind === 'item') return o.cost > CLAY_PRICE && o.score < KEY_SCORE;
        return o.score < KEY_SCORE + worst && !ITEM_CARDS[p.shop[o.i]!.card] && !wants(p.shop[o.i]);
      }
      if (!wing || rerolls >= 10 || p.gold < RULES.rerollCost + 1) return false;
      if (o.kind === 'item') { const n = p.itemShop[o.i]!.item; return !feedsWing(n) && !(coats && COAT_ITEMS.includes(n)); }
      const name = p.shop[o.i]!.card;
      if (coats) return o.score < KEY_SCORE + worst && !WING_CARDS[name] && !ITEM_POWER[name] && name !== 'Magnezone' && !wants(p.shop[o.i]) && !(cardKeywords(name).includes('shield') && p.board.some(u => !stalwart(u)));
      if (cardsOn) return o.score < KEY_SCORE + worst && !WING_CARDS[name] && !wants(p.shop[o.i]);
      return o.score < KEY_SCORE + worst && !(isType(name, 'Bug') && (bugs(p) < KEEP || BUG_BODIES[name])) && !WING_CARDS[name] && !wants(p.shop[o.i]);
    };
    let tried = 0;
    // A buy on a full field must beat the weakest Pokémon there: one that only sits in the hand wastes its ₽.
    // Clear calls skip the trial fights; the third copy of a triple scores far above anything it replaces.
    const replaces = (o: (typeof opts)[number]) => {
      if (least && !mayReplace(g, p, { card: becomes(p.shop[o.i]!.card) } as Unit, least)) return false; // Only the name is read.
      if (bestHelper(g, p, p.shop[o.i]!.card, ownedUnits(g, p))) return true;
      const base = o.score - worst - replaceMargin(g, p, least);
      if (Math.abs(base) > 12 || card(p.shop[o.i]!.card).fossil) return base > 0; // A fossil's Pokémon isn't there to try yet.
      return tried++ < 3 && swapWorth(g, p, base, (f, fp) => f.buy(fp.id, o.i).ok && trySwap(f, fp, fp.hand.length - 1, true));
    };
    const aim = affordable.find(o => o.kind === 'unit' && aims(p.shop[o.i]!.card));
    const pick = affordable.find(o => o === aim || (past(o) || idle(o) ? false : ((huntNow && (o.kind === 'item' || boardFull)) || (digNow && ((o.kind === 'item' && !lily) || sells))) && o.score < 24 ? false : o.kind === 'item' ? o.score > 4 : !boardFull || replaces(o)));
    // Tropius: Living Prison is armed before the buy, so the Pokémon's stats come to it too.
    if (prisonBuy(g, p)) continue;
    if (pick?.kind === 'unit' && p.gold >= pick.cost + 1) {
      const prison = p.board.find(u => u.card === 'Tropius' && g.activateInfo(p, u)?.usable);
      if (prison && g.activate(p.id, prison.uid).ok) continue;
    }
    // Fuel for a running build is bought for slot 7, whatever its body. A `cycle` build buys it before items and small upgrades, an `items` build after them.
    const runs = running(g, p);
    const grown = grownSlot(g, p), sinks = (name: string) => grown > 0 && cycleValue(g, p, name) <= grown;
    if (!huntNow && !(pick?.kind === 'unit' && pick.score >= KEY_SCORE) && ampItem(g, p)) continue;
    if (runs.length && keepersFull(p) && !(aim && pick === aim) && !(pick?.kind === 'unit' && pick.score >= KEY_SCORE) && !(pick && runs.every(b => b.style === 'items'))) {
      const fuel = affordable.filter(o => o.kind === 'unit' && o.cost > 0 && !sinks(p.shop[o.i]!.card) && fuels(g, p, p.shop[o.i]!.card, runs) && safeRecoil(p, recoilToPlay(p, p.shop[o.i]!.card)))
        .map(o => ({ o, v: fuelWorth(g, p, p.shop[o.i]!.card) - 2 * o.cost })).sort((a, b) => b.v - a.v)[0];
      if (fuel && g.buy(p.id, fuel.o.i).ok) continue;
    }
    if (pick) {
      const r = pick.kind === 'unit' ? g.buy(p.id, pick.i) : g.buyItem(p.id, pick.i);
      if (r.ok) continue;
    }
    // Every game cycles: with nothing better to buy, the open slot takes a Pokémon that pays off whatever its type, before any reroll.
    // With a Flying payoff on the field, every Flying Pokémon counts, even while it hunts another build's last piece.
    const side = sideFlying(g, p);
    if (keepersFull(p) && (!huntNow || side)) {
      const pays = (n: string) => (isType(n, 'Bug') || !grownBugs(g, p)) && ((!huntNow && (ANY_CYCLE.has(n) || itemPowerValue(p, n) > 0)) || (side && isType(n, 'Flying')));
      const off = affordable.filter(o => o.kind === 'unit' && o.cost > 0 && !past(o) && !idle(o) && !(boardFull && (onMagnets(g, p) || onBuds(g, p))) && !sinks(p.shop[o.i]!.card) && pays(p.shop[o.i]!.card) && safeRecoil(p, recoilToPlay(p, p.shop[o.i]!.card)))
        .sort((a, b) => fuelWorth(g, p, p.shop[b.i]!.card) - fuelWorth(g, p, p.shop[a.i]!.card) || card(p.shop[b.i]!.card).badge - card(p.shop[a.i]!.card).badge)[0];
      if (off && g.buy(p.id, off.i).ok) continue;
    }
    // Leftover ₽: Briar's bet, Maylene's Gems and Bea's Discover whenever no good buy is left; others (Cynthia
    // after turn 3, Sabrina) only with ₽ that can't buy anything.
    if (p.skill === 'Briar' && briarBet(g, p)) continue;
    if (p.skill === 'Agatha' && g.skillInfo(p).usable) { const f = agathaFodder(g, p); if (f && g.useSkill(p.id, f.uid).ok) { if (!p.alive) return; continue; } }
    // Activate: Corvisquire's ₽1 now is ₽2 next turn.
    const ready = p.board.find(u => u.card !== 'Tropius' && !CARD_FX[u.card]?.activateTarget && !CARD_FX[u.card]?.activateDiscard && g.activateInfo(p, u)?.usable);
    if (ready && g.activate(p.id, ready.uid).ok) continue;
    // "Discard a card to…" waits until it has all the cards it can take, or there is no ₽ left to find more with.
    if (buyFodder(g, p)) continue;
    if ((heldFodder(g, p).length >= discardRoom(g, p) || p.gold <= RULES.rerollCost || p.hand.length >= RULES.handSize - 2) && useOutlet(g, p)) continue;
    // Gwynn trades a Mart with nothing left to buy for items, while there is ₽ to spend on them.
    if (p.skill === 'Gwynn' && p.gold > 0 && g.skillInfo(p).usable && g.useSkill(p.id).ok) continue;
    // Emma's one Shiny waits for a Pokémon worth doubling: from Badge 4, the best one on the field.
    if (p.skill === 'Emma' && p.badge >= 4 && g.skillInfo(p).usable) { const t = bestTarget(g, p, u => g.canTarget(p, u)); if (t && g.useSkill(p.id, t.uid).ok) continue; }
    // Lyra's one copy waits the same way, for a Pokémon worth having twice, while the field has room for it.
    if (p.skill === 'Lyra' && p.badge >= 4 && p.board.length < KEEP && g.skillInfo(p).usable) { const t = bestTarget(g, p, u => g.canTarget(p, u)); if (t && g.useSkill(p.id, t.uid).ok) continue; }
    // Drasna answers the best Debut on the field again.
    if (p.skill === 'Drasna' && g.skillInfo(p).usable) {
      const t = p.board.filter(u => g.canTarget(p, u)).map(u => ({ u, v: debutValue(g, p, u) })).sort((a, b) => b.v - a.v)[0];
      if (t && t.v > 0 && g.useSkill(p.id, t.u.uid).ok) { resolvePending(g, p); if (!p.alive) return; continue; }
    }
    const pw = g.skillInfo(p);
    if (p.skill === 'Jasmine' && setSecret(g, p)) continue;
    if (p.skill === 'Perrin') { const u = retakeTarget(g, p); if (u && g.useSkill(p.id, u.uid).ok) { resolvePending(g, p); continue; } }
    if (p.skill === 'Mallow') { const s = potSlot(g, p); if (s && g.useSkill(p.id, undefined, undefined, s.id).ok) { resolvePending(g, p); continue; } }
    const invest = ['Maylene', 'Bea', 'Iris', 'Poppy', 'Olympia', 'Hapu'].includes(p.skill);
    if (pw.usable && !['Mela', 'Agatha', 'Karen', 'Nemona', 'Briar', 'Iono', 'Ariana', 'Gwynn', 'Emma', 'Lyra', 'Drasna', 'Serena', 'Jasmine', 'Perrin', 'Mallow', 'Acerola', 'Marnie', 'Lillie'].includes(p.skill) && p.gold >= pw.cost && (invest || p.gold < RULES.buyCost || !affordable.length)) {
      const tgt = bestTarget(g, p, u => g.canTarget(p, u));
      const junk = pw.needsDiscard ? aiDiscard(g, p) : undefined;
      if (junk !== null && g.useSkill(p.id, tgt?.uid, junk).ok) continue;
    }
    // A core piece it can't pay for yet stays in the Mart, frozen for next turn.
    const waiting = p.shop.some(wants);
    const price = g.rerollPrice(p);
    const burns = price === 'free' || (price === 'recoil' && safeRecoil(p, 1));
    if (price === 'recoil' && !burns) break;
    if (!waiting && p.gold >= (burns ? 0 : RULES.rerollCost) && rerolls < (huntNow || (keepersFull(p) && (runs.length > 0 || planOf(g, p)?.done)) ? 10 : maxRerolls) && (p.gold >= (wing || rolls || clays ? RULES.rerollCost + 1 : RULES.buyCost + 1) || (burns && p.gold >= RULES.buyCost))) {
      rerolls++;
      if (g.reroll(p.id).ok) { if (!p.alive) return; continue; }
    }
    // ₽ left now is lost at the end of the turn: any item worth having is worth its price, else reroll for one.
    const spare = affordable.find(o => o.kind === 'item' && o.score - 6 + 2.5 * o.cost > SPARE_ITEM);
    if (spare && g.buyItem(p.id, spare.i).ok) continue;
    if (!waiting && p.gold - hold >= RULES.rerollCost + 1 && p.hand.length < RULES.handSize && spareRerolls++ < SPARE_REROLLS && g.reroll(p.id).ok) { if (!p.alive) return; continue; }
    if (useOutlet(g, p)) continue;
    break;
  }
  while (useOutlet(g, p)); // Whatever ended the shopping.
  ending.add(p);
  playHand(g, p);
  resolvePending(g, p);
  audinos(g, p);
  fillSlot(g, p);
  // What its Debut gave (items, Gems) is used too.
  if (playHand(g, p)) fillSlot(g, p);
  makeRoom(g, p);
  arrange(g, p);
  hildaEnds(g, p);
  const top = planOf(g, p);
  if (p.badge > badge0) p.counters.aiLevelled = g.turn;
  p.counters.aiItems = p.turn.items ?? 0;
  p.counters.aiCasts = (p.counters.used ?? 0) - used0;
  p.counters.aiPlan = top && (top.done || top.progress >= 0.5) ? BUILDS.indexOf(top.build) + 1 : 0;
  if (!g.isFrozen(p) && freezeWorth(g, p)) g.freeze(p.id);
  // Karen's Sturdy is free: last, once the field is in order.
  if (p.skill === 'Karen' && g.skillInfo(p).usable) { const t = karenTarget(g, p); if (t) g.useSkill(p.id, t.uid); }
}

/** The hand card the AI gives up for a skill or an Activate: the one it gains the most by, neighbours included with `near`. Null when it can spare none. */
function aiDiscard(g: Game, p: Player, near = false): number | null {
  const best = (wide: boolean) => p.hand.map((_, i) => ({ i, v: g.canDiscard(p, i) ? discardValue(g, p, i, wide) : null }))
    .filter((x): x is { i: number; v: number } => x.v !== null).sort((a, b) => b.v - a.v);
  const all = best(near);
  if (!all.length) return null;
  if (near) return all[0].i;
  // Alakazam's three stay together, while another card can go.
  const three = outlets(g, p).some(u => CARD_FX[u.card].activateDiscard === 'near') ? best(true)[0] : undefined, kept = three ? g.discardSet(p, three.i, true) : [];
  return (all.find(x => !kept.includes(x.i) && x.v > 0) ?? all[0]).i;
}
/**
 * Gothita gives Sturdy to the left-most Psychic Pokémon without it, so the one that gains the most goes there first: a Malamar or a Duosion, whose
 * Aftermath comes twice then (the Duosion first in the Solosis build), or else the one with the most Atk. The field is put in order at the end of the turn.
 */
function gothitaFirst(g: Game, p: Player) {
  const buds = planOf(g, p)?.build.id === 'solosis';
  const worth = (u: Unit) => (u.card === (buds ? 'Duosion' : 'Malamar') ? 2 : u.card === (buds ? 'Malamar' : 'Duosion') ? 1 : 0);
  const best = p.board.filter(u => isType(u.card, 'Psychic') && !sturdy(u)).sort((a, b) => worth(b) - worth(a) || Number(b.shiny) - Number(a.shiny) || b.atk - a.atk)[0];
  if (best && p.board[0] !== best) g.move(p.id, p.board.indexOf(best), 0);
}
/** Uses the next "Activate: discard a card to…" that has a card to spare: those that take one card first, and Alakazam last, for the three that are left. */
function useOutlet(g: Game, p: Player): boolean {
  const next = outlets(g, p).map(u => ({ u, near: CARD_FX[u.card].activateDiscard === 'near' })).sort((a, b) => Number(a.near) - Number(b.near));
  for (const { u, near } of next) {
    const i = aiDiscard(g, p, near);
    if (u.card === 'Gothita' && i !== null) gothitaFirst(g, p);
    if (i !== null && g.activate(p.id, u.uid, undefined, i).ok) { resolvePending(g, p); return true; }
  }
  return false;
}

/** Picks a trainer for an AI, from 4 of those still free. Anyone who should choose first must have picked by now. */
export function aiPickTrainer(g: Game, pid: number) {
  // Always at random (user, 2026-12-18): no trainer-preference list, in sims or real games.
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
