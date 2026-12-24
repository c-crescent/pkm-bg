/** The report on one version: where a build is lost on its way, and what is wasted. */
import type { BotRecord, TurnRecord } from './track';
import { mean } from './stats';

const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '–');
const place = (a: BotRecord[]) => f(mean(a.map(r => r.place)));
const pct = (n: number, all: number) => `${all ? Math.round((100 * n) / all) : 0}%`;
export const table = (head: string[], rows: string[][]): string[] => {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => r[i].length)));
  return [head, ...rows].map(r => `  ${r.map((c, i) => (i ? c.padStart(w[i]) : c.padEnd(w[i]))).join('  ')}`);
};
const count = (names: string[]): [string, number][] => { const m = new Map<string, number>(); for (const n of names) m.set(n, (m.get(n) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };

export function report(all: BotRecord[], build: string, replay: (r: BotRecord) => string): string {
  const out: string[] = [];
  const leads = (t: TurnRecord) => t.plan === build && (t.done || t.progress >= 0.5);
  const first = (r: BotRecord, is: (t: TurnRecord) => boolean) => r.turns.find(is)?.turn;
  const stage = (name: string, is: (t: TurnRecord) => boolean) => {
    const a = all.filter(r => first(r, is) !== undefined);
    return { a, row: [name, String(a.length), pct(a.length, all.length), f(mean(a.map(r => first(r, is)!)), 1), place(a)] };
  };
  const leaned = stage('Leaned toward it', leads), ran = stage('Ran it (enough on the field)', t => t.onField), full = stage('Every core slot (field and hand)', t => !t.missing.length);
  const never = leaned.a.filter(r => first(r, t => t.onField) === undefined);
  out.push(`${all.length} bots in ${new Set(all.map(r => r.seed)).size} games. Place 4.5 is average, lower is better.`, '', `Build: ${build}`);
  out.push(...table(['', 'Bots', 'Share', 'From turn', 'Place'], [leaned.row, ran.row, full.row, ['Leaned, never ran it', String(never.length), pct(never.length, all.length), '', place(never)]]));
  out.push('', 'Core slots still open at the end, for those who leaned toward it:');
  out.push(...table(['Slot', 'Bots'], count(leaned.a.flatMap(r => r.turns.at(-1)?.missing ?? [])).slice(0, 8).map(([n, k]) => [n, String(k)])));

  const size = new Map<number, number[]>();
  for (const r of ran.a) for (const t of r.turns) if (t.turn >= first(r, x => x.onField)!) (size.get(t.turn) ?? size.set(t.turn, []).get(t.turn)!).push(t.size);
  out.push('', 'Its field next to the others still in, once it runs (1 is the same size):');
  out.push(`  ${[...size].filter(([, a]) => a.length >= 3).sort((a, b) => a[0] - b[0]).map(([t, a]) => `turn ${t}: ${f(mean(a))}`).join(', ') || 'too few bots'}`);

  const late = (a: BotRecord[]) => a.flatMap(r => r.turns.filter(t => t.turn >= 7));
  const waste = (name: string, a: BotRecord[]) => { const t = late(a); return [name, f(mean(t.map(x => x.gold))), f(mean(t.map(x => x.rerolls)), 1), f(mean(t.map(x => x.hand)), 1)]; };
  out.push('', 'A turn, from turn 7 on:', ...table(['', '₽ lost', 'Rerolls', 'Hand left'], [waste('All bots', all), waste('Leaned toward it', leaned.a), waste('Ran it', ran.a)]));

  const cards = count(ran.a.flatMap(r => Object.keys(r.had))).filter(([, k]) => k >= 5 && k <= ran.a.length - 3).slice(0, 12);
  out.push('', 'Cards on the field at some point, for bots that ran it. A hint only: bots that last longer find more. `worth` measures it.');
  out.push(...table(['Card', 'Had it', 'Place', 'Without'], cards.map(([n, k]) => [n, String(k), place(ran.a.filter(r => r.had[n])), place(ran.a.filter(r => !r.had[n]))])));

  out.push('', 'What bots ended on:', ...table(['Build', 'Bots', 'Place'], count(all.map(r => { const t = r.turns.at(-1); return !t?.plan ? 'none' : t.done ? t.plan : `${t.plan} (on the way)`; })).slice(0, 10).map(([n, k]) => [n, String(k), place(all.filter(r => { const t = r.turns.at(-1); return (!t?.plan ? 'none' : t.done ? t.plan : `${t.plan} (on the way)`) === n; }))])));
  const worst = [...leaned.a].sort((a, b) => b.place - a.place || b.turns.length - a.turns.length).slice(0, 5);
  out.push('', 'The worst games of bots that leaned toward it, to read turn by turn:', ...worst.map(r => `  place ${r.place}, out on turn ${r.turns.at(-1)?.turn}: ${replay(r)}`));
  return out.join('\n');
}
