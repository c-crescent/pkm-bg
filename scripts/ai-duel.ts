/**
 * New AI against the frozen baseline (docs/ai-plan.md, step 1). Usage: npm run ai-duel -- [pairs=100] [seed=1] [--builds]
 *
 * Each seed is played twice: once with the new AI in seats 0–3 and the baseline in seats 4–7, then swapped.
 * Trainers are picked before any turn, so both games of a pair give every trainer the same seat, once with each AI.
 * Also prints how often each side finishes a build (every core slot filled, field and hand), whatever the AI itself plans.
 * Prints the average placement (1 is best, 4.5 is even) for each side overall and for each trainer.
 */
import { Game } from '../src/core/game';
import { aiPickTrainer, aiTurn, planOf } from '../src/core/ai';
import { aiTurn as baseTurn } from '../src/core/ai-baseline';
import { BUILDS, openSlots, toCommit } from '../src/core/ai-builds';
import type { Player } from '../src/core/types';

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const pairs = +(args[0] ?? 100);
const seed0 = +(args[1] ?? 1);
const t0 = Date.now();

type Tally = { n: number; sum: number; wins: number; top4: number };
const blank = (): Tally => ({ n: 0, sum: 0, wins: 0, top4: 0 });
const side = { new: blank(), base: blank() };
const byTrainer = new Map<string, { new: Tally; base: Tally }>();
const add = (t: Tally, place: number) => { t.n++; t.sum += place; if (place === 1) t.wins++; if (place <= 4) t.top4++; };
let turns = 0, games = 0;
/** The new AI's ₽ left at the end of its turns 11–14 (lost), and its hand size at the end of every turn. */
const late = { n: 0, gold: 0 }, hand = { n: 0, size: 0 };
/** The new AI's build at the end of each game: committed or leaning, and its average placement. */
const builds = new Map<string, { n: number; sum: number }>();

/**
 * Finished builds, judged from the cards alone so that any two AIs compare: `end` at the end of the game, `ever` at the
 * end of any turn, `turn` the first such turn. `full`: every core slot; `multi`: the same, builds of 2+ slots only;
 * `field`: those with every slot on the field; `commit`: enough to commit.
 */
const KINDS = ['commit', 'full', 'multi', 'field'] as const;
type Kind = (typeof KINDS)[number];
const blankDone = () => Object.fromEntries(KINDS.map(k => [k, { end: 0, ever: 0, turn: 0 }])) as Record<Kind, { end: number; ever: number; turn: number }>;
const finished = { new: blankDone(), base: blankDone() };
function kindsOf(g: Game, p: Player): Set<Kind> {
  const out = new Set<Kind>(), owned = [...p.board, ...g.handUnits(p)];
  for (const b of BUILDS) {
    if (b.gate && !b.gate(owned)) continue;
    if (!openSlots(toCommit(b), owned).length) out.add('commit');
    if (openSlots(b, owned).length) continue;
    out.add('full');
    if (b.core.length < 2) continue;
    out.add('multi');
    if (!openSlots(b, p.board).length) out.add('field');
  }
  return out;
}
/** The new AI's leaning builds (half way or more) at the end of the game: the slots still open. */
const missing = new Map<string, number>();

for (let i = 0; i < pairs; i++) {
  for (const newFirst of [true, false]) {
    const g = new Game({ seed: seed0 + i, humans: 0 });
    for (const p of g.players) aiPickTrainer(g, p.id);
    const isNew = (p: Player) => (p.id < 4) === newFirst;
    const first = new Map<Player, Map<Kind, number>>(g.players.map(p => [p, new Map()]));
    const note = (p: Player) => { for (const k of kindsOf(g, p)) if (!first.get(p)!.has(k)) first.get(p)!.set(k, g.turn); };
    for (let t = 0; t < 60 && g.phase === 'recruit'; t++) {
      g.endTurn((g2, p) => {
        if (!isNew(p)) { baseTurn(g2, p); if (g2 === g) note(p); return; }
        aiTurn(g2, p);
        if (g2 !== g || !p.alive) return; // Trial turns run in forks.
        note(p);
        hand.n++; hand.size += p.hand.length;
        if (g2.turn >= 11 && g2.turn <= 14) { late.n++; late.gold += p.gold; }
      });
    }
    turns += g.turn; games++;
    for (const p of g.players) {
      const k = isNew(p) ? 'new' : 'base';
      add(side[k], p.placement);
      if (!byTrainer.has(p.trainer)) byTrainer.set(p.trainer, { new: blank(), base: blank() });
      add(byTrainer.get(p.trainer)![k], p.placement);
      const end = kindsOf(g, p);
      for (const kind of KINDS) {
        const x = finished[k][kind], at = first.get(p)!.get(kind);
        if (end.has(kind)) x.end++;
        if (at !== undefined) { x.ever++; x.turn += at; }
      }
      if (k === 'new') {
        const pl = planOf(g, p);
        if (pl && !pl.done && pl.progress >= 0.5) {
          for (const s of openSlots(toCommit(pl.build), [...p.board, ...g.handUnits(p)])) {
            const m = `${pl.build.id}: ${s.join(' / ')}`;
            missing.set(m, (missing.get(m) ?? 0) + 1);
          }
        }
        const key = pl ? `${pl.build.id}${pl.done ? '' : ' (leaning)'}` : 'none';
        const b = builds.get(key) ?? { n: 0, sum: 0 };
        b.n++; b.sum += p.placement; builds.set(key, b);
      }
    }
  }
}

const avg = (t: Tally) => (t.n ? t.sum / t.n : NaN);
const f = (x: number) => (Number.isNaN(x) ? '  –  ' : x.toFixed(2));
console.log(`${games} games (${pairs} seeds × 2), avg ${(turns / games).toFixed(1)} turns, ${((Date.now() - t0) / games).toFixed(0)} ms/game\n`);
console.log(`New AI: ₽ left a turn on turns 11–14 ${(late.gold / Math.max(1, late.n)).toFixed(2)}, hand at the end of a turn ${(hand.size / Math.max(1, hand.n)).toFixed(1)} cards\n`);
console.log(`Overall      new ${f(avg(side.new))} (wins ${side.new.wins}, top 4 ${(100 * side.new.top4 / side.new.n).toFixed(0)}%)   baseline ${f(avg(side.base))} (wins ${side.base.wins}, top 4 ${(100 * side.base.top4 / side.base.n).toFixed(0)}%)\n`);
const LABEL: Record<Kind, string> = { commit: 'enough to commit', full: 'every core slot', multi: '… of builds with 2+ slots', field: '… all on the field' };
const share = (n: number, t: Tally) => `${(100 * n / t.n).toFixed(1)}%`.padStart(6);
console.log('Builds finished             new: at the end   ever   first turn      baseline: at the end   ever   first turn');
for (const kind of KINDS) {
  const cell = (k: 'new' | 'base') => { const x = finished[k][kind]; return `${share(x.end, side[k])}  ${share(x.ever, side[k])}   ${f(x.turn / x.ever).padStart(6)}`; };
  console.log(`${LABEL[kind].padEnd(33)} ${cell('new')}                  ${cell('base')}`);
}
console.log();
console.log('Trainer        games   new   base   diff (negative = new AI places better)');
const rows = [...byTrainer.entries()].map(([name, t]) => ({ name, t, d: avg(t.new) - avg(t.base) })).sort((a, b) => a.d - b.d);
for (const { name, t, d } of rows) {
  console.log(`${name.padEnd(13)} ${String(t.new.n).padStart(5)}  ${f(avg(t.new))}  ${f(avg(t.base))}  ${d > 0 ? '+' : ''}${f(d)}${d > 0.15 ? '  ← worse' : ''}`);
}

if (process.argv.includes('--builds')) {
  console.log('\nNew AI, build at the end of the game   games   avg place');
  for (const [k, b] of [...builds.entries()].sort((a, c) => c[1].n - a[1].n)) console.log(`${k.padEnd(38)} ${String(b.n).padStart(5)}   ${(b.sum / b.n).toFixed(2)}`);
  console.log('\nNew AI, slots still open when it ended half way or more');
  for (const [k, n] of [...missing.entries()].sort((a, c) => c[1] - a[1]).slice(0, 15)) console.log(`${String(n).padStart(4)}  ${k}`);
}
