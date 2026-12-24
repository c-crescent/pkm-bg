/** What the lab writes down about bots: one record a bot a turn, normal games between two versions, and a game told step by step. */
import type { Game } from '../../src/core/game';
import type { HandCard, Player, Unit } from '../../src/core/types';
import { newGame, onField, power, type Bot, type Lobby } from './replay';

export interface TrackJob extends Lobby { seed: number; build?: string }
export interface TurnRecord {
  turn: number; hp: number; badge: number;
  /** Its field next to the average of the others still in. */
  size: number;
  /** ₽ it lost at the end of the turn, rerolls it paid for or got, and cards left in the hand. */
  gold: number; rerolls: number; hand: number;
  /** The build it leads with, and how far along. */
  plan: string; progress: number; done: boolean;
  /** For the build asked about: enough of it on the field, and the slots nothing fills yet (field and hand). */
  onField: boolean; missing: string[];
}
export interface BotRecord { seed: number; id: number; trainer: string; place: number; turns: TurnRecord[]; had: Record<string, number>; field: string[] }

export const unitText = (u: Unit): string => `${u.shiny ? '★' : ''}${u.card} ${u.atk}/${u.hp}${u.kw.length ? ` [${u.kw.join(' ')}]` : ''}`;

/** A player's turn once it is played, before the fights. */
export function turnOf(bot: Bot, g: Game, p: Player, rerolls: number, build?: string): TurnRecord {
  const plan = bot.ai.planOf(g, p), others = g.alive().filter(q => q !== p), b = bot.builds.BUILDS.find(x => x.id === build);
  return {
    turn: g.turn, hp: p.hp + p.armor, badge: p.badge, size: power(p) / Math.max(1, others.reduce((n, q) => n + power(q), 0) / Math.max(1, others.length)),
    gold: p.gold, rerolls, hand: p.hand.length,
    plan: plan?.build.id ?? '', progress: plan?.progress ?? 0, done: !!plan?.done,
    onField: onField(bot, build, p), missing: b ? bot.builds.openSlots(b, [...p.board, ...g.handUnits(p)]).map(s => s.join(' / ')) : [],
  };
}

/** One normal game with one version in every seat. */
export function track(bot: Bot, job: TrackJob): BotRecord[] {
  const g = newGame(job.seed, job);
  for (const p of g.players) bot.ai.aiPickTrainer(g, p.id);
  const recs: BotRecord[] = g.players.map(p => ({ seed: job.seed, id: p.id, trainer: p.trainer, place: 0, turns: [], had: {}, field: [] }));
  while (g.phase === 'recruit' && g.turn < 60) {
    g.endTurn((g2, p) => {
      const rerolls = p.stats.rerolls;
      bot.ai.aiTurn(g2, p);
      if (g2 !== g || !p.alive) return;
      const r = recs[p.id];
      r.turns.push(turnOf(bot, g, p, p.stats.rerolls - rerolls, job.build));
      for (const u of p.board) r.had[u.card] ??= g.turn;
      r.field = p.board.map(unitText);
    });
  }
  for (const p of g.players) recs[p.id].place = p.placement;
  return recs;
}

/** One seed of normal games: four bots of each version, then the seats swapped. New less old place. */
export function versus(old: Bot, now: Bot, job: TrackJob): number {
  let sum = 0;
  for (const first of [true, false]) {
    const g = newGame(job.seed, job), isNew = (p: Player) => (p.id < 4) === first;
    for (const p of g.players) old.ai.aiPickTrainer(g, p.id);
    while (g.phase === 'recruit' && g.turn < 60) g.endTurn((g2, p) => (isNew(p) ? now : old).ai.aiTurn(g2, p));
    for (const p of g.players) sum += isNew(p) ? p.placement : -p.placement;
  }
  return sum / 8;
}

const cardText = (h: HandCard | undefined): string => (!h ? '?' : h.kind === 'unit' ? `${h.unit.shiny ? '★' : ''}${h.unit.card}` : h.kind === 'item' ? h.item : h.kind === 'move' ? `TM of ${h.from}` : h.kind === 'site' ? `Excavation Site (${h.left})` : h.kind);
export const mart = (p: Player): string => `${p.shop.map(s => s?.card ?? '–').join(', ')} | ${p.itemShop.map(s => s?.item ?? '–').join(', ')}`;
/** Where a player stands as a turn opens. */
export const openText = (p: Player): string[] => [`field: ${p.board.map(unitText).join(', ') || 'empty'}`, `bench: ${p.hand.map(cardText).join(', ') || 'empty'}${p.reviving.length ? `, reviving: ${p.reviving.map(r => `${r.fossil} (${r.left})`).join(', ')}` : ''}`, `Mart: ${mart(p)}`];
/** One game told step by step, for one bot (or every bot). */
export function show(bot: Bot, job: TrackJob & { id?: number }): string {
  const g = newGame(job.seed, job), out: string[] = [];
  for (const p of g.players) bot.ai.aiPickTrainer(g, p.id);
  while (g.phase === 'recruit' && g.turn < 60) {
    g.endTurn((g2, p) => {
      if (g2 !== g || (job.id !== undefined && job.id !== p.id)) return bot.ai.aiTurn(g2, p);
      out.push(`\n== Turn ${g.turn}, bot ${p.id} (${p.trainer}): ${p.hp}+${p.armor} HP, Badge ${p.badge}, ₽${p.gold}`, ...openText(p).map(l => `   ${l}`));
      const stop = listen(g, p, line => out.push(`   ${line}`));
      try { bot.ai.aiTurn(g, p); } finally { stop(); }
      const plan = bot.ai.planOf(g, p);
      out.push(`   → ₽${p.gold} left, build: ${plan ? `${plan.build.id} ${plan.done ? 'done' : `${Math.round(100 * plan.progress)}%`}` : 'none'}, field: ${p.board.map(unitText).join(', ')}`);
    });
  }
  out.push('', ...g.players.map(p => `bot ${p.id} (${p.trainer}): place ${p.placement}`));
  return out.join('\n');
}

const STEPS = ['buy', 'buyItem', 'play', 'sell', 'reroll', 'buyBadge', 'activate', 'useSkill', 'choose'] as const;
/** Writes down every step a player takes in this game (not in the copies its bot tries things in). Returns how to stop. */
export function listen(g: Game, p: Player, say: (line: string) => void): () => void {
  const own = g as unknown as Record<string, unknown>, named = (uid: unknown) => p.board.find(u => u.uid === uid)?.card ?? '';
  for (const step of STEPS) {
    const real = g[step] as (...a: unknown[]) => { ok: boolean };
    own[step] = function (this: Game, ...a: unknown[]) {
      const pd = p.pending[0], at = a[1] as number, to = (a[2] as { target?: number } | undefined)?.target;
      const what = this !== g ? '' : step === 'buy' ? p.shop[at]?.card : step === 'buyItem' ? p.itemShop[at]?.item : step === 'play' ? cardText(p.hand[at]) + (to ? ` on ${named(to)}` : '')
        : step === 'choose' ? (pd && 'options' in pd ? pd.options[at] ?? '' : pd?.kind ?? '')
        : step === 'sell' || step === 'activate' ? named(at) : step === 'useSkill' ? `${p.skill}${at === undefined ? '' : ` on ${named(at)}`}` : '';
      const r = real.apply(this, a);
      if (r.ok && this === g) say(`${step} ${what}${step === 'reroll' ? `→ ${mart(p)}` : ''} (₽${p.gold})`);
      return r;
    };
  }
  return () => { for (const step of STEPS) delete own[step]; };
}
