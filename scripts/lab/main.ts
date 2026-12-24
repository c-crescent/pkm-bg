/** The bot lab. `npm run lab` prints the commands; docs/lab.md is the guide. */
import { fork, type ChildProcess } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { BUILDS } from '../../src/core/ai-builds';
import { CARDS, LOBBY_POOL } from '../../src/core/data';
import type { DeityName } from '../../src/core/deity';
import type { PType } from '../../src/core/types';
import { games as sumUp, learn } from './logs';
import { diffOf, type Arm, type Lobby, type Start, type TestResult } from './replay';
import { report } from './report';
import { isLook, mean, summary, trails, verdict, type Verdict } from './stats';
import type { BotRecord } from './track';
import { ROOT, bundle, git } from './versions';
import type { Job } from './worker';

const HELP = `npm run lab -- <command> [options]     (docs/lab.md)

  report --build emissary              how bots get to a build, where they lose it, and what they waste
  worth  --build emissary --turn 8     what each core card and helper is worth, handed to bots on that turn (--cards to pick them, with or without a build)
  test   --new X --idea "…"            new versions against --old, by replaying games. Stops once the answer is clear
  check  --new X --idea "…"            the same in normal games, four bots of each: the last check of a tuning
  show   --seed 5 --bot 3              one game told step by step
  log    [--build emissary]            every test so far
  games  file.json folder …            exported games: how you play next to the bots in them
  learn  file.json folder …            the turns in them you played better than the bot would have

Versions (--new, --old): work, a git ref, idea.patch, or numbers changed: SEEK_BADGE=3, main:SEEK_BADGE=3,HUNT_CHANCE=0.05
  --new        repeat it to race several                  --old      default HEAD (check: origin/main)
Lobby and start
  --types      always in, such as Psychic,Dark            --deity    Solgaleo, Lunala or Necrozma
  --field      "Kadabra,Gothita,…" given on --turn (7) at --badge (4) to --focus (2) bots a game
Size
  --minutes    the limit for one test (10)                --reruns   times each bot plays on (2)
  --games      for report (40)                            --seed     the first seed (default: not used before)
  --margin     a difference that doesn't matter, in places (0.1, or 0.3 with --field)
  --top        for learn: how many turns to check on new dice (6)
  --cores      default: all but one`;

const { positionals: [command, ...files], values: opt } = parseArgs({
  allowPositionals: true,
  options: {
    new: { type: 'string', multiple: true }, old: { type: 'string' }, idea: { type: 'string' }, build: { type: 'string' }, types: { type: 'string' }, deity: { type: 'string' },
    field: { type: 'string' }, turn: { type: 'string' }, badge: { type: 'string' }, focus: { type: 'string' }, cards: { type: 'string' }, minutes: { type: 'string' }, reruns: { type: 'string' },
    games: { type: 'string' }, seed: { type: 'string' }, bot: { type: 'string' }, margin: { type: 'string' }, cores: { type: 'string' }, top: { type: 'string' },
  },
});
const fail = (why: string): never => { console.error(why); process.exit(1); };
const num = (k: 'turn' | 'badge' | 'focus' | 'minutes' | 'reruns' | 'games' | 'seed' | 'bot' | 'margin' | 'cores' | 'top', d: number): number => {
  const v = opt[k] === undefined ? d : Number(opt[k]);
  return Number.isFinite(v) ? v : fail(`--${k} isn't a number: ${opt[k]}`);
};
const list = (s?: string) => (s ? s.split(',').map(x => x.trim()).filter(Boolean) : []);
const cardsOf = (s?: string) => list(s).map(n => (CARDS.some(c => c.name === n) ? n : fail(`No card is called "${n}"`)));

// ───────────── The log: one file a build in docs/lab, one line a test ─────────────

interface Entry {
  date: string; kind: 'test' | 'check' | 'worth'; build: string; idea: string; old: string; new: string; commit: string; lobby: string; start: string;
  seed: number; games: number; affected: number; places: number; error: number; verdict: Verdict; minutes: number;
}
const LOG = join(ROOT, 'docs/lab');
const entries = (): Entry[] => (existsSync(LOG) ? readdirSync(LOG).filter(f => f.endsWith('.jsonl')).sort().flatMap(f => readFileSync(join(LOG, f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as Entry)) : []);
function note(e: Entry[]) {
  mkdirSync(LOG, { recursive: true });
  for (const x of e) appendFileSync(join(LOG, `${x.build || 'all'}.jsonl`), `${JSON.stringify(x)}\n`);
}
/** Places better, as people read it. */
const better = (diff: number, se: number) => `${Math.abs(diff).toFixed(2)} ± ${se.toFixed(2)} ${diff <= 0 ? 'better' : 'worse'}`;

/** The verdict beside those numbers, which already say which way. */
const sure = (v?: string) => (v === 'better' || v === 'worse' ? 'clear' : v ?? 'unclear');

// ───────────── Playing the seeds on every core ─────────────

const cores = Math.max(1, Math.min(num('cores', cpus().length - 1), cpus().length));
/** Plays `job(i)` for i = 0, 1, … until it gives null. `got` sees the answers in order, whichever game ends first. */
async function play<T>(file: string, job: (i: number) => Job | null, got: (r: T, i: number) => void): Promise<void> {
  let next = 0, seen = 0;
  const early = new Map<number, T>();
  await Promise.all(Array.from({ length: cores }, () => new Promise<void>((done, bad) => {
    const w: ChildProcess = fork(file, { stdio: 'inherit', execArgv: [] });
    let at = -1, over = false;
    const more = () => {
      const j = job(next);
      if (!j) { over = true; w.disconnect(); return; }
      at = next++;
      w.send(j);
    };
    w.on('message', r => { early.set(at, r as T); while (early.has(seen)) { const x = early.get(seen)!; early.delete(seen); got(x, seen++); } more(); });
    w.on('exit', code => (over ? done() : bad(new Error(`A game stopped the run (seed ${seed0 + at}, exit code ${code})`))));
    more();
  })));
}

// ───────────── Commands ─────────────

const build = opt.build ?? '';
if (build && !BUILDS.some(b => b.id === build)) fail(`No build is called "${build}". There are: ${BUILDS.map(b => b.id).join(', ')}`);
const types = (list(opt.types).length ? list(opt.types) : list(BUILDS.find(b => b.id === build)?.type)) as PType[];
for (const t of types) if (!LOBBY_POOL.includes(t)) fail(`No lobby has the type "${t}"`);
if (opt.deity && !['Solgaleo', 'Lunala', 'Necrozma'].includes(opt.deity)) fail(`No Emissary is called "${opt.deity}"`);
const lobby: Lobby = { types, ...(opt.deity ? { deity: opt.deity as DeityName } : {}) };
const lobbyText = [...types, opt.deity].filter(Boolean).join(', ') || 'any';
/** Fresh seeds: the ones after every logged test, so a result is never checked on the games it was found in. */
const freshSeed = () => Math.max(1_000_000, ...entries().map(e => e.seed + e.games));
const seed0 = opt.seed === undefined ? freshSeed() : num('seed', 0);
const out = join(ROOT, '.sims/lab');
const minutes = num('minutes', 10), t0 = Date.now(), spent = () => (Date.now() - t0) / 60_000;
const commit = () => git('rev-parse', '--short', 'HEAD').trim() + (git('status', '--porcelain', 'src').trim() ? '+edits' : '');
const bundled = (specs: string[]) => { mkdirSync(out, { recursive: true }); return bundle(specs, join(out, `${process.pid}.mjs`)).catch((e: Error) => fail(e.message)); };
const idea = () => opt.idea ?? fail('Say what is being tried with --idea "…": it goes in the log, so nobody tests it twice');

/** Runs arms against the first one until each has its answer. */
async function race(kind: 'test' | 'worth', specs: string[], arms: Arm[], names: string[], start?: Start) {
  const what = kind === 'test' ? idea() : '', margin = num('margin', start ? 0.3 : 0.1), reruns = num('reruns', 2);
  const file = await bundled(specs);
  const diffs: number[][] = arms.map(() => []), hit = arms.map(() => 0), done: number[][][] = arms.map(() => [[], []]);
  const answer = new Map<number, string>();
  const live = () => arms.map((_, i) => i).filter(i => i && !answer.has(i));
  /** The arms each seed was played with: an arm that has its answer is left out of the next ones. */
  const played = new Map<number, number[]>();
  await play<TestResult>(file, i => {
    if (!live().length || spent() >= minutes) return null;
    const on = [0, ...live()];
    played.set(i, on);
    return { kind: 'test', job: { ...lobby, seed: seed0 + i, arms: on.map(a => arms[a]), reruns, build: build || undefined, start } };
  }, (r, i) => {
    const on = played.get(i)!;
    on.forEach((a, k) => {
      if (!a || answer.has(a)) return;
      diffs[a].push(diffOf(r, k));
      for (const s of r.splits) if (s.place[k] !== null) { hit[a]++; done[a][0].push(s.done[0]!); done[a][1].push(s.done[k]!); }
    });
    if (!isLook(i + 1)) return;
    for (const a of live()) { const v = verdict(diffs[a], margin); if (v !== 'unclear') answer.set(a, v); }
    const best = arms.map((_, a) => a).filter(a => a && diffs[a].length).sort((a, b) => mean(diffs[a]) - mean(diffs[b]))[0];
    if (kind === 'test') for (const a of live()) if (a !== best && trails(diffs[a], diffs[best])) answer.set(a, `behind ${names[best]}`);
    process.stderr.write(`  ${i + 1} games, ${spent().toFixed(1)} min: ${arms.map((_, a) => a).filter(a => a).map(a => { const s = summary(diffs[a]); return `${names[a]} ${better(s.mean, s.se)}${answer.has(a) ? ` (${sure(answer.get(a))})` : ''}`; }).join('; ')}\n`);
  });
  const rows = arms.map((_, a) => a).filter(a => a && diffs[a].length).map(a => ({ a, ...summary(diffs[a]) })).sort((x, y) => x.mean - y.mean);
  if (!rows.length) fail('No game finished in time');
  console.log(`\n${kind === 'test' ? `Against ${names[0]}` : `Handed on turn ${start!.turn}, against no card`}. Lobby: ${lobbyText}. Seeds from ${seed0}, ${spent().toFixed(1)} minutes.\n`);
  for (const { a, mean: m, se, n } of rows) {
    const share = (x: number[]) => `${Math.round(100 * mean(x))}%`;
    console.log(`${names[a]}: ${better(m, se)}, ${sure(answer.get(a))} (${n} games, ${hit[a]} bots played on${build && hit[a] ? `; ran ${build}: ${share(done[a][0])} → ${share(done[a][1])}` : ''})`);
  }
  if (kind === 'test' && !start && rows.some(r => !hit[r.a])) console.log('\nNo bot ever played differently with a version that has 0 bots: the change does nothing in these games.');
  note(rows.map(({ a, mean: m, se, n }) => ({
    date: new Date().toISOString().slice(0, 10), kind, build, idea: what || `Worth of ${arms[a].give}`, old: names[0], new: names[a], commit: commit(), lobby: lobbyText,
    start: start ? `turn ${start.turn}${start.field ? `, Badge ${start.badge}: ${start.field.join(', ')}` : ''}` : 'whole games', seed: seed0, games: n, affected: hit[a],
    places: -Number(m.toFixed(3)) || 0, error: Number(se.toFixed(3)), verdict: verdict(diffs[a], margin), minutes: Number(spent().toFixed(1)),
  })));
}
const startOf = (): Start => ({ field: opt.field ? cardsOf(opt.field) : undefined, turn: num('turn', 7), badge: num('badge', 4), focus: num('focus', 2) });

switch (command) {
  case 'test': {
    const now = opt.new ?? fail('Which version? --new work, --new idea.patch, --new SEEK_BADGE=3');
    const specs = [opt.old ?? 'HEAD', ...now];
    await race('test', specs, specs.map((_, bot) => ({ bot })), specs, opt.field ? startOf() : undefined);
    break;
  }
  case 'worth': {
    const b = BUILDS.find(x => x.id === build);
    const names = opt.cards ? cardsOf(opt.cards) : [...new Set(b ? [...b.core.flat(), ...b.helpers] : fail('Which build? --build emissary, or --cards for cards of no build'))].filter(n => CARDS.some(c => c.name === n)).slice(0, 12);
    await race('worth', [opt.new?.[0] ?? 'work'], [{ bot: 0 }, ...names.map(give => ({ bot: 0, give }))], ['no card', ...names], startOf());
    break;
  }
  case 'check': {
    const now = opt.new?.[0] ?? 'work', old = opt.old ?? 'origin/main', what = idea(), margin = num('margin', 0.1), diffs: number[] = [];
    const file = await bundled([old, now]);
    let answer: Verdict = 'unclear';
    await play<number>(file, i => (answer !== 'unclear' || spent() >= minutes ? null : { kind: 'versus', job: { ...lobby, seed: seed0 + i } }), (d, i) => {
      if (answer !== 'unclear') return;
      diffs.push(d);
      if (!isLook(i + 1)) return;
      answer = verdict(diffs, margin);
      const s = summary(diffs);
      process.stderr.write(`  ${2 * (i + 1)} games, ${spent().toFixed(1)} min: ${better(s.mean, s.se)}\n`);
    });
    const s = summary(diffs);
    console.log(`\n${now} against ${old}: ${better(s.mean, s.se)}, ${sure(answer)} (${2 * s.n} normal games, lobby: ${lobbyText}, seeds from ${seed0}, ${spent().toFixed(1)} minutes)`);
    note([{ date: new Date().toISOString().slice(0, 10), kind: 'check', build, idea: what, old, new: now, commit: commit(), lobby: lobbyText, start: 'whole games', seed: seed0, games: s.n, affected: 8 * s.n,
      places: -Number(s.mean.toFixed(3)) || 0, error: Number(s.se.toFixed(3)), verdict: answer, minutes: Number(spent().toFixed(1)) }]);
    break;
  }
  case 'report': {
    if (!build) fail('Which build? --build emissary');
    const games = num('games', 40), now = opt.new?.[0] ?? 'work', all: BotRecord[] = [];
    await play<BotRecord[]>(await bundled([now]), i => (i < games && spent() < minutes ? { kind: 'track', job: { ...lobby, seed: seed0 + i, build } } : null), r => { all.push(...r); });
    writeFileSync(join(out, `report-${build}.json`), JSON.stringify(all));
    const tail = `${types.length ? ` --types ${types.join(',')}` : ''}${opt.deity ? ` --deity ${opt.deity}` : ''}${now === 'work' ? '' : ` --new ${now}`}`;
    console.log(`${report(all, build, r => `npm run lab -- show --seed ${r.seed} --bot ${r.id}${tail}`)}\n\nEvery bot, turn by turn: .sims/lab/report-${build}.json (${spent().toFixed(1)} minutes)`);
    break;
  }
  case 'show': {
    if (opt.seed === undefined) fail('Which game? --seed 5');
    await play<string>(await bundled([opt.new?.[0] ?? 'work']), i => (i ? null : { kind: 'show', job: { ...lobby, seed: seed0, id: opt.bot === undefined ? undefined : num('bot', 0) } }), s => console.log(s));
    break;
  }
  case 'log': {
    const mine = entries().filter(e => !build || e.build === build);
    for (const e of mine) console.log(`${e.date}  ${e.build || 'all'}  ${e.kind}  ${e.idea} [${e.new} against ${e.old}, ${e.start}]: ${better(-e.places, e.error)}, ${sure(e.verdict)} (${e.games} seeds from ${e.seed})`);
    if (!mine.length) console.log('No tests yet. Earlier ones are in docs/ai-plan.md, under the build reviews.');
    break;
  }
  case 'games':
  case 'learn': {
    if (!files.length) fail(`Which games? npm run lab -- ${command} docs/lab/games`);
    const done = command === 'games' ? sumUp(files, cores) : learn(files, { cores, minutes, top: num('top', 6) }, s => process.stderr.write(`  ${s}\n`));
    console.log(await done.catch((e: Error) => fail(e.message)));
    break;
  }
  default: console.log(HELP);
}
