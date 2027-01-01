/**
 * What each trinket does (docs/trinkets.md), by its id. The game calls these for the trinkets a player has, in the order they were bought:
 * in the Mart with the recruit Ctx (Game.trinketHook), and in a fight with the Pokémon it is about (Combat.trinketHook).
 * A game without trinkets never gets here.
 */
import { card, TRINKETS } from './data';
import { eachTypePicks, plainCopy, type Ctx, type ExtraKind, type FxUnit, type TriggerKind } from './effects';
import type { Game } from './game';
import type { Keyword, Player } from './types';

/** What happens in the Mart that a trinket can answer. */
export type TrinketEvent =
  /** ₽ were spent on anything. */
  | { type: 'spend' }
  /** A Pokémon was played, after its Debut. */
  | { type: 'play'; unit: FxUnit }
  /** Any card was played or used from the bench. */
  | { type: 'played' }
  | { type: 'summon'; unit: FxUnit }
  /** A Mart item was used. */
  | { type: 'itemUsed' }
  /** An item, a TM or a Gem from the bench was used. */
  | { type: 'used' }
  /** One of those was used on this Pokémon, on the field or in the Mart. */
  | { type: 'usedOn'; unit: FxUnit }
  | { type: 'boughtPokemon'; card: string }
  | { type: 'badge'; badge: number }
  | { type: 'incinerated'; into: FxUnit; kw: Keyword[] };

/** The recruit Ctx, with the player and the game. Its `self` is nobody. */
export type TrinketCtx = Ctx & { p: Player; g: Game };
type When = (c: TrinketCtx) => void;
type On = { [K in TrinketEvent['type']]?: (c: TrinketCtx, e: Extract<TrinketEvent, { type: K }>) => void };
/** In a fight, about one friendly Pokémon. `limit`: whether this may still happen this combat, up to `max` times. */
type InFight = (c: Ctx, u: FxUnit, limit: (max: number) => boolean) => void;

export interface TrinketFx {
  /** As it is bought. */
  bought?: When;
  /** At the start of each later turn, once the Mart is filled and the Excavation Site has counted down. */
  turnStart?: When;
  /** At the end of each turn, the one it was bought on included, after the Pokémon's Rest. */
  turnEnd?: When;
  on?: On;
  /** Combat: a friendly Pokémon was summoned, before and after the others react. */
  summon?: InFight;
  summoned?: InFight;
  /** Combat: a friendly Pokémon attacks. */
  attack?: InFight;
  /** Combat: your Emissary awakened. */
  awaken?: InFight;
  /** Effects of this kind trigger an extra time. */
  extra?: ExtraKind;
  /** What Mart items give on top, for the number of different types on the field. */
  itemExtra?: (types: number) => [number, number];
  /** The most a Mart Pokémon with Magnet Pull costs. */
  magnetCost?: number;
  /** An extra Mart Pokémon with Magnet Pull at every refresh. */
  extraMagnet?: boolean;
  /** The first rerolls of each turn that show only Badge 6 Pokémon. */
  topRerolls?: number;
  /** Turns sooner that an Excavation Site opens. */
  siteSooner?: number;
  /** The trinket is only offered while this holds (Battlegrounds' conditions, docs/trinkets.md). */
  offered?: (g: Game, p: Player) => boolean;
  /** What it stands at now, for the card: counters, and what it is working with. */
  now?: (g: Game, p: Player) => string | undefined;
}

/** As it is bought, and again at the start of each turn. */
const eachTurn = (f: When): TrinketFx => ({ bought: f, turnStart: f });
const differentTypes = (cards: readonly string[]): number => eachTypePicks(cards.map(n => card(n).types)).length;
const get = (c: TrinketCtx, by: string, name: string | undefined) => {
  if (!name) return;
  c.g.log(c.p, `${by}: got ${name}`);
  c.addCard(name);
};
const grassMart = (atk: number, hp: number): TrinketFx => ({ on: { play: (c, e) => { if (c.is(e.unit, 'Grass')) c.shopBuff(atk, hp); } } });
const gemTrinket = (gems: number, atk: number, hp: number): TrinketFx => ({ bought: c => { c.gems(gems); c.gemBonus(atk, hp); } });
const spendFlying = (n: number): TrinketFx => ({ on: { spend: c => c.buff(c.rng.sample(c.friends(u => c.is(u, 'Flying')), 2), n, n) } });
/** Dynamax Band and Sparkling Aria: what they give now, and what it starts at. */
const DYNAMAX = 7, ARIA = 3;
const dynamax = (p: Player) => p.counters.dynamax ?? DYNAMAX;
const aria = (p: Player) => ARIA * (1 + (p.counters.aria ?? 0));

export const TRINKET_FX: Record<string, TrinketFx> = {
  // ───────────── Lesser ─────────────
  'Pickup (Lesser)': eachTurn(c => c.discover('item', {}, 'Pickup: Discover a Mart item')),
  'Meowth\'s Charm (Lesser)': { turnEnd: c => c.maxGold(1) },
  'Safari Zone (Lesser)': { bought: c => { for (let i = 0; i < 3; i++) c.randomPokemon({ badge: 4 }); } },
  'Day Care (Lesser)': { bought: c => c.g.discoverSet(c.p, { badge: c.p.badge }, 'Day Care: Discover a Pokémon of your Badge. Its stats are set to 12/12.', 12, 12) },
  'Nugget Bridge (Lesser)': {
    on: { badge: (c, e) => { if (e.badge === 6) c.goldNow(14); } },
    offered: (_g, p) => p.badge < 6,
    now: (_g, p) => (p.badge < 6 ? undefined : 'Done.'),
  },
  'Tera Orb (Lesser)': {
    turnStart: c => c.goldNow(differentTypes(c.p.board.map(u => u.card))),
    now: (_g, p) => `Now ₽${differentTypes(p.board.map(u => u.card))}.`,
  },
  'Cinnabar Lab (Lesser)': eachTurn(c => { const u = c.random(c.friends()); if (u) get(c, 'Cinnabar Lab', plainCopy(u.card)); }),
  'MissingNo. (Lesser)': {
    bought: c => { c.counter('missingNo', 2); },
    on: { boughtPokemon: (c, e) => { if (c.counter('missingNo') > 0) { c.counter('missingNo', -1); get(c, 'MissingNo.', e.card); } } },
    now: (_g, p) => (p.counters.missingNo ? `${p.counters.missingNo} left.` : 'Done.'),
  },
  'Flash Fire (Lesser)': { on: { incinerated: (c, e) => { if (c.is(e.into, 'Fire')) { for (const k of e.kw) c.give(e.into, k); c.buff(e.into, 5, 5); } } } },
  'Mystic Water (Lesser)': { on: { usedOn: (c, e) => c.buff(e.unit, 4, 4) } },
  'Floaroma Meadow (Lesser)': grassMart(3, 2),
  'Fighting Gem (Lesser)': gemTrinket(3, 2, 1),
  'Pokémon Tower (Lesser)': { turnEnd: c => c.darkBuff(2, 0) },
  'Flying Taxi (Lesser)': spendFlying(3),
  'Power Plant (Lesser)': { on: { play: c => c.buffHand(c.hand()[0], 5, 5) } },
  'Bug-Catching Contest (Lesser)': { on: { summon: (c, e) => { if (c.is(e.unit, 'Bug')) c.buff(e.unit, 7, 7); } }, summon: (c, u) => { if (c.is(u, 'Bug')) c.buff(u, 7, 7); } },
  'Dragon Dance (Lesser)': { on: { played: c => c.buff(c.random(c.friends(u => c.is(u, 'Dragon'))), 4, 4) } },
  'Magnet Train (Lesser)': { ...eachTurn(c => { c.randomPokemon({ magnet: true }); }), offered: (_g, p) => p.badge >= 3 },
  'Sun and Moon Flutes (Lesser)': { on: { itemUsed: c => c.deity(4, 4) } },
  'Grand Underground (Lesser)': eachTurn(c => c.excavate(2)),

  // ───────────── Greater ─────────────
  'Prize Money (Greater)': { bought: c => { c.goldNow(4); c.maxGold(4); } },
  'Victory Road (Greater)': { topRerolls: 2, now: (_g, p) => `${Math.max(0, 2 - (p.turn.victoryRoad ?? 0))} left this turn.` },
  'Battle Factory (Greater)': {
    bought: c => c.discover('pokemon', { badge: 6, types: c.g.rotation }, 'Battle Factory: Discover a Badge 6 Pokémon. You get another copy at the start of each turn.', name => { c.p.factory = name; }),
    turnStart: c => get(c, 'Battle Factory', c.p.factory),
    now: (_g, p) => (p.factory ? `Makes ${p.factory}.` : undefined),
  },
  'Sleep Talk (Greater)': { extra: 'rest', offered: (g, p) => p.board.some(u => g.ctx(p, u, 1).hasTrigger(u, 'rest' satisfies TriggerKind)) },
  'Dynamax Band (Greater)': {
    bought: c => { c.p.counters.dynamax = DYNAMAX; },
    turnStart: c => { c.p.counters.dynamax = 2 * dynamax(c.p); },
    turnEnd: c => c.buff(c.friends(), dynamax(c.p), dynamax(c.p)),
    now: (_g, p) => `Now +${dynamax(p)}/+${dynamax(p)}.`,
  },
  'Super Rod (Greater)': eachTurn(c => get(c, 'Super Rod', c.random(c.g.mythicals()))),
  'Silph Co. (Greater)': {
    itemExtra: n => [1 + n, 2 * (1 + n)],
    now: (_g, p) => { const n = 1 + differentTypes(p.board.map(u => u.card)); return `Now +${n}/+${2 * n}.`; },
  },
  'Mass Outbreak (Greater)': { bought: c => { c.counter('outbreak', 1); }, now: (_g, p) => (p.counters.outbreak ? 'Ready: your next reroll.' : 'Done.') },
  'Mt. Chimney (Greater)': {
    on: { play: (c, e) => { if (!c.is(e.unit, 'Fire')) return; const u = c.random(c.friends(x => x.uid !== e.unit.uid && c.is(x, 'Fire'))); if (u) c.incinerate(u, 'random'); } },
    offered: (_g, p) => !!p.counters.martBuffed,
  },
  'Sparkling Aria (Greater)': {
    bought: c => { c.p.counters.aria = 0; },
    turnEnd: c => c.buff(c.friends()[0], aria(c.p), aria(c.p)),
    on: { used: c => { c.counter('aria', 1); } },
    now: (_g, p) => `Now +${aria(p)}/+${aria(p)}.`,
  },
  'Grassy Terrain (Greater)': grassMart(5, 5),
  'Power Gem (Greater)': gemTrinket(5, 3, 3),
  'Distortion World (Greater)': { bought: c => c.darkBuff(20, 0) },
  'Tailwind (Greater)': spendFlying(8),
  'Volt Switch (Greater)': { turnEnd: c => { const f = c.friends(); for (const u of new Set([f[0], f[f.length - 1]])) c.triggerAtRandom(u, 'debut'); } },
  'Swarm (Greater)': { summoned: (c, u) => { if (c.is(u, 'Bug')) c.buff(u, u.atk, 0); } },
  'Multiscale (Greater)': { attack: (c, u, limit) => { if (c.is(u, 'Dragon') && !c.has(u, 'shield') && limit(3)) c.give(u, 'shield'); } },
  'Mt. Coronet (Greater)': { magnetCost: 2, extraMagnet: true },
  'Ultra Burst (Greater)': { awaken: (c, u) => c.give(u, 'revive') },
  'Mold Breaker (Greater)': { siteSooner: 1, bought: c => { c.g.shinyFor(c.p, 'Excadrill'); c.g.soonerSites(c.p, 1); } },
};

const fxOf = (ids: readonly string[] | undefined): TrinketFx[] => (ids ?? []).map(id => TRINKET_FX[id]);
/** How many extra times effects of these kinds trigger. */
export const trinketTimes = (ids: readonly string[] | undefined, kinds: readonly ExtraKind[]): number => (ids?.length ? fxOf(ids).filter(f => f.extra && kinds.includes(f.extra)).length : 0);
/** What they add to Mart items, with these Pokémon on the field. */
export function trinketItemExtra(ids: readonly string[] | undefined, cards: () => readonly string[]): [number, number] {
  const sum: [number, number] = [0, 0];
  if (ids?.length) for (const f of fxOf(ids)) if (f.itemExtra) { const [a, h] = f.itemExtra(differentTypes(cards())); sum[0] += a; sum[1] += h; }
  return sum;
}
/** The value of one of the plain numbers above, for the trinket that has it. */
export const trinketHas = <K extends 'magnetCost' | 'extraMagnet' | 'topRerolls' | 'siteSooner'>(ids: readonly string[], key: K): TrinketFx[K] => (ids.length ? fxOf(ids).find(f => f[key] !== undefined)?.[key] : undefined);
/** The trinkets this player can be offered now: none they have already. */
export const canOffer = (g: Game, p: Player): ReadonlySet<string> => new Set(TRINKETS.filter(t => !p.trinkets.includes(t.id) && (TRINKET_FX[t.id]?.offered?.(g, p) ?? true)).map(t => t.id));
