/**
 * Exported games in the lab: `games` sums them up, `learn` looks for turns you played better than the bots would have.
 * Each log is replayed with the code of the commit that played it, because any other could make a different game of it.
 */
import { execFileSync, fork, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { fromFile, type GameLog } from '../../src/core/log';
import type { Choice, LogJob, LogRead, Seat } from './log-run';
import { table } from './report';
import { mean } from './stats';
import { ROOT, git } from './versions';

const OUT = join(ROOT, '.sims/lab');

/** The games in these files and folders, each once: the last file wins, as a game kept going is exported again. */
export function readGames(paths: string[]): GameLog[] {
  const files = paths.flatMap(p => (statSync(p).isDirectory() ? readdirSync(p).filter(f => f.endsWith('.json')).sort().map(f => join(p, f)) : [p]));
  const games = new Map<string, GameLog>();
  for (const f of files) {
    try { for (const l of fromFile(readFileSync(f, 'utf8'))) games.set(`${l.id}|${l.seed}`, l); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
  }
  return [...games.values()].sort((a, b) => a.id - b.id);
}

/** The commit in a build such as `0.10.0+d55439dad82d+edits`, when it is one of ours. A log can come from anyone, so nothing else is run. */
export function commitOf(b: string): string | null {
  const c = /^[\w.-]+\+([0-9a-f]{7,40})(?:\+edits)?$/.exec(b)?.[1];
  if (!c) return null;
  for (const ref of ['HEAD', 'origin/main']) try { git('merge-base', '--is-ancestor', c, ref); return git('rev-parse', '--short=12', c).trim(); } catch { /* Not there. */ }
  return null;
}

/** The replayer with the engine and bots of a commit, or of the working tree. Returns its file. */
async function bundleAt(at: string): Promise<string> {
  let root = ROOT;
  if (at !== 'work') {
    root = join(OUT, 'engine', at);
    if (!existsSync(root)) {
      const tmp = `${root}.${process.pid}`;
      mkdirSync(tmp, { recursive: true });
      execFileSync('tar', ['-x', '-C', tmp], { input: execFileSync('git', ['archive', at, 'src/core', 'src/data'], { cwd: ROOT, maxBuffer: 1 << 28 }) });
      try { renameSync(tmp, root); } catch { rmSync(tmp, { recursive: true, force: true }); } // Another run was first.
    }
  }
  const outfile = join(OUT, `log-${process.pid}-${at}.mjs`);
  process.once('exit', () => rmSync(outfile, { force: true }));
  await build({
    entryPoints: [join(import.meta.dirname, 'log-run.ts')], bundle: true, platform: 'node', format: 'esm', outfile, logLevel: 'error',
    plugins: [{ name: 'engine', setup(b) { b.onResolve({ filter: /^\.\.\/\.\.\/src\/core\// }, a => ({ path: join(root, `${a.path.slice(6)}.ts`) })); } }],
  });
  return outfile;
}

/** Workers that hold any number of engines. A job goes to one that already has its game, when there is one. */
class Pool {
  private readonly idle: ChildProcess[] = [];
  private readonly all: ChildProcess[] = [];
  private readonly has = new Map<ChildProcess, Set<string>>();
  private readonly queue: { file: string; job: LogJob; key: string; done: (r: never) => void; fail: (e: Error) => void }[] = [];
  constructor(n: number) {
    for (let i = 0; i < n; i++) {
      const w = fork(join(import.meta.dirname, 'log-worker.mjs'), { stdio: 'inherit', execArgv: [] });
      this.all.push(w); this.idle.push(w); this.has.set(w, new Set());
    }
  }
  run<T>(file: string, job: LogJob): Promise<T> {
    return new Promise((done, fail) => { this.queue.push({ file, job, key: `${job.log.id}|${job.log.seed}`, done: done as (r: never) => void, fail }); this.next(); });
  }
  private next() {
    while (this.idle.length && this.queue.length) {
      const w = this.idle.pop()!, mine = this.has.get(w)!;
      const at = Math.max(0, this.queue.findIndex(q => mine.has(q.key))), [q] = this.queue.splice(at, 1);
      mine.add(q.key);
      const off = () => { w.off('message', got); w.off('exit', died); };
      const got = (m: { ok: unknown; error?: string }) => { off(); this.idle.push(w); if (m.error) q.fail(new Error(m.error)); else q.done(m.ok as never); this.next(); };
      const died = (code: number | null) => { off(); q.fail(new Error(`The game with seed ${q.job.log.seed} stopped its process (exit code ${code})`)); };
      w.on('message', got); w.on('exit', died);
      w.send({ file: q.file, job: q.job });
    }
  }
  /** Drops what hasn't started, and lets the workers go. */
  close() { this.queue.length = 0; for (const w of this.all) w.kill(); }
}

interface Read { log: GameLog; file: string; read: LogRead }
/** Replays every game on its own version. A game made with uncommitted changes is tried on the working tree first. */
async function readAll(pool: Pool, games: GameLog[], say: (s: string) => void): Promise<Read[]> {
  mkdirSync(OUT, { recursive: true });
  const files = new Map<string, Promise<string>>();
  const fileAt = (at: string) => files.get(at) ?? files.set(at, bundleAt(at)).get(at)!;
  const all = await Promise.all(games.map(async (log): Promise<Read | null> => {
    const commit = commitOf(log.build), tries = [...(log.build.endsWith('+edits') ? ['work'] : []), ...(commit ? [commit] : [])];
    let why = `its version isn't on main here: ${log.build}. Run git fetch, or git fetch --unshallow`;
    for (const at of tries) {
      try {
        const file = await fileAt(at), read = await pool.run<LogRead>(file, { kind: 'read', log });
        if (read.broke === null) return { log, file, read };
        why = `it came out differently from turn ${read.broke}${log.build.endsWith('+edits') ? ' (it was played on uncommitted changes)' : ''}`;
      } catch (e) { why = (e as Error).message; }
    }
    say(`Left out ${nameOf(log)}: ${why}`);
    return null;
  }));
  return all.filter(x => x !== null);
}

const day = (l: GameLog) => new Date(l.id).toISOString().slice(0, 10);
const nameOf = (l: GameLog) => `${day(l)} ${l.trainer} (seed ${l.seed})`;
const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '–');
const endedOn = (s: Seat) => { const t = s.turns.at(-1); return !t?.plan ? 'none' : t.done ? t.plan : `${t.plan} (on the way)`; };

/** How you play next to the seven bots of the same games. */
export function summarize(all: { log: GameLog; read: LogRead }[]): string {
  const out: string[] = [], placed = all.filter(x => x.log.place);
  out.push(`${all.length} game${all.length === 1 ? '' : 's'}${placed.length ? `, average place ${f(mean(placed.map(x => x.log.place!)), 2)} over the ${placed.length} you finished (4.5 is average, lower is better)` : ''}`, '');
  out.push(...table(['Game', 'Place', 'Turns', 'Trainer', 'Ended on (as the bots see it)'], all.map(({ log, read }) => [`${day(log)}${log.hard ? ' Hard' : ''}${log.trinkets ? ' Trinkets' : ''}`, log.place ? String(log.place) : log.ended, String(read.seats[0].turns.length), log.trainer, endedOn(read.seats[0])])));
  const last = Math.max(0, ...all.map(x => x.read.seats[0].turns.length));
  const rows: string[][] = [];
  for (let t = 1; t <= last; t++) {
    const you = all.flatMap(x => x.read.seats[0].turns.filter(r => r.turn === t)), bots = all.flatMap(x => x.read.seats.slice(1).flatMap(s => s.turns.filter(r => r.turn === t)));
    if (!you.length) continue;
    const pair = (of: (r: (typeof you)[number]) => number, d = 1) => `${f(mean(you.map(of)), d)} / ${f(mean(bots.map(of)), d)}`;
    rows.push([String(t), String(you.length), pair(r => r.hp, 0), pair(r => r.badge), pair(r => r.size, 2), pair(r => r.gold), pair(r => r.rerolls), pair(r => r.hand)]);
  }
  out.push('', 'By turn, you / the bots in the same games. Field: its size next to the average of the others still in.', ...table(['Turn', 'Games', 'HP', 'Badge', 'Field', '₽ left', 'Rerolls', 'Bench'], rows));
  return out.join('\n');
}

export async function games(paths: string[], cores: number): Promise<string> {
  const pool = new Pool(cores), said: string[] = [];
  try { const all = await readAll(pool, readGames(paths), s => said.push(s)); return [...(all.length ? [summarize(all)] : ['No game could be replayed.']), ...(said.length ? ['', ...said] : [])].join('\n'); } finally { pool.close(); }
}

// ───────────── learn ─────────────

/** `diffs`: the bot's place less yours for each run, so above 0 your turn was better. */
export const gain = (diffs: number[]): { mean: number; se: number; n: number } => {
  const n = diffs.length, m = mean(diffs), sd = Math.sqrt(diffs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, n - 1));
  return { mean: m, se: n > 1 ? sd / Math.sqrt(n) : Infinity, n };
};
interface Found { from: { log: GameLog }; choice: Choice; checked: number[] }
interface Spot extends Found { from: Read; seen: number[] }
/** Places apart, as people read it. */
const apart = (d: number[]) => { const g = gain(d); return `${f(Math.abs(g.mean))} ± ${f(g.se)} places ${g.mean >= 0 ? 'better' : 'worse'} than the bot's`; };
const RUNS = 2, CHECK_RUNS = 24;

/**
 * Every turn the bot plays another way is played on a few times from both versions. The less promising half drops out after each look.
 * The best are then checked on new dice, and only those count: a turn picked for its good dice doesn't keep them.
 */
export async function learn(paths: string[], o: { cores: number; minutes: number; top: number }, progress: (s: string) => void): Promise<string> {
  const t0 = Date.now(), spent = () => (Date.now() - t0) / 60_000, pool = new Pool(o.cores), out: string[] = [];
  /** Plays every spot on once more, unless time is up. */
  const round = async (spots: Spot[], dice: number, runs: number, until: number, into: 'seen' | 'checked') => {
    let next = 0;
    await Promise.all(Array.from({ length: o.cores }, async () => {
      while (next < spots.length && spent() < until) {
        const s = spots[next++], r = await pool.run<[number, number][]>(s.from.file, { kind: 'turn', log: s.from.log, turn: s.choice.turn, runs, dice });
        s[into].push(...r.map(([yours, bots]) => bots - yours));
      }
    }));
  };
  try {
    const all = await readAll(pool, readGames(paths), s => out.push(s));
    const spots: Spot[] = all.flatMap(from => from.read.choices.map(choice => ({ from, choice, seen: [], checked: [] })));
    const turns = all.reduce((n, x) => n + x.read.seats[0].turns.length, 0);
    progress(`${all.length} games, ${turns} turns, ${spots.length} the bot plays another way`);
    if (!spots.length) return [...out, all.length ? 'The bot plays every one of these turns as you did.' : 'No game could be replayed.'].join('\n');
    // Games take turns, so a run that is cut short has seen some of each.
    const looking = o.minutes * 0.55, order = new Map<Read, number>(), rank = new Map(spots.map(s => { const k = order.get(s.from) ?? 0; order.set(s.from, k + 1); return [s, (k * 7) % 11]; }));
    let live = [...spots].sort((a, b) => rank.get(a)! - rank.get(b)!), dice = 0;
    const first = spots.length > 120 ? 1 : RUNS; // Many games: a shorter look at each turn, so that more get one.
    await round(live, dice, first, looking, 'seen');
    dice += first;
    /** The first look only: after it, the turns are picked for how they did. */
    const fair = spots.filter(s => s.seen.length).map(s => ({ turn: s.choice.turn, d: mean(s.seen) }));
    const promising = () => spots.filter(s => s.seen.length).sort((a, b) => mean(b.seen) - mean(a.seen));
    while (spent() < looking && live.length > o.top && dice < 40) {
      live = promising().filter(s => live.includes(s)).slice(0, Math.max(o.top, Math.ceil(live.length / 2)));
      await round(live, dice, RUNS * 2, looking, 'seen');
      dice += RUNS * 2;
      progress(`${spent().toFixed(1)} min: ${live.length} turns still in`);
    }
    const best = promising().filter(s => mean(s.seen) > 0 && live.includes(s)).slice(0, o.top);
    for (let k = 0; k < CHECK_RUNS / RUNS && spent() < o.minutes; k++) await round(best, 10_000 + k * RUNS, RUNS, o.minutes, 'checked');
    out.push(...lessons(fair, best, { turns, spots: spots.length, games: all.length, minutes: spent() }));
    return out.join('\n');
  } finally { pool.close(); }
}

/** What `learn` prints. */
export function lessons(fair: { turn: number; d: number }[], best: Found[], n: { turns: number; spots: number; games: number; minutes: number }): string[] {
  const out = [`${n.games} game${n.games === 1 ? '' : 's'}, ${n.minutes.toFixed(1)} minutes. Of your ${n.turns} turns, the bot plays ${n.spots} another way${fair.length < n.spots ? `, and there was time to look at ${fair.length} of them. Give it more --minutes, or fewer games` : ''}.`, ''];
  const stage = (name: string, a: number, b: number) => { const d = fair.filter(x => x.turn >= a && x.turn <= b).map(x => x.d); return d.length ? [[name, String(d.length), d.length > 1 ? apart(d) : 'only one']] : []; };
  out.push('All of those turns together, bots playing on from yours and from theirs:', ...table(['Turns', 'Played on', 'Yours were'], [...stage('1–4', 1, 4), ...stage('5–8', 5, 8), ...stage('9 on', 9, 99), ...stage('All', 1, 99)]));
  const sure = best.filter(s => s.checked.length >= 8).map(s => ({ s, g: gain(s.checked) })).sort((a, b) => b.g.mean - a.g.mean);
  const clear = sure.filter(x => x.g.mean >= 2 * x.g.se && x.g.mean > 0);
  out.push('', !sure.length ? 'No turn of yours looked better at first, so there was nothing to check on new dice.' : clear.length ? `${clear.length} of the ${sure.length} most promising turns held up on new dice:` : `None of the ${sure.length} most promising turns clearly held up on new dice. More games would tell more.`);
  for (const { s: { from: { log }, choice, checked } } of clear) {
    out.push('', `== ${nameOf(log)}, turn ${choice.turn}: ${apart(checked)} (${checked.length} runs)`, ...choice.open.map(l => `   ${l}`), '   You:', ...choice.yours.map(l => `     ${l}`), '   The bot:', ...choice.bots.map(l => `     ${l}`));
  }
  return out;
}
