/**
 * Versions of the bots, bundled side by side on this engine. A version is `src/core/ai.ts` and `src/core/ai-builds.ts` from:
 *   work             the working tree
 *   main, 1a2b3c4    any git ref
 *   idea.patch       a patch file on top of the working tree
 * and `:NAME=3,OTHER=0.5` after it changes numbers written as `const NAME = 2` in those files. `NAME=3` alone means `work:NAME=3`.
 * Everything else (cards, combat) comes from the working tree, so a change there can't be tested as a version.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

export const ROOT = resolve(import.meta.dirname, '../..');
const FILES = ['ai', 'ai-builds'] as const;
type Sources = Record<(typeof FILES)[number], string>;
const pathOf = (f: string) => `src/core/${f}.ts`;
export const git = (...a: string[]): string => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
const read = (from: (path: string) => string): Sources => ({ ai: from(pathOf('ai')), 'ai-builds': from(pathOf('ai-builds')) });

export function parseSpec(spec: string): { base: string; set: [string, string][] } {
  const bare = /^[A-Z][A-Z0-9_]*=/.test(spec), at = bare ? -1 : spec.indexOf(':');
  const base = bare ? 'work' : at < 0 ? spec : spec.slice(0, at), rest = bare ? spec : at < 0 ? '' : spec.slice(at + 1);
  const set = rest ? rest.split(',').map((x): [string, string] => {
    const m = /^([A-Z][A-Z0-9_]*)=(-?\d+(?:\.\d+)?)$/.exec(x.trim());
    if (!m) throw new Error(`"${x}" in "${spec}" isn't NAME=number`);
    return [m[1], m[2]];
  }) : [];
  return { base, set };
}

/** Changes one `const NAME = number`, which must be there exactly once in the two files. */
export function setNumber(src: Sources, name: string, value: string): Sources {
  const find = new RegExp(`^((?:export )?const (?:.*[ ,])?${name}(?:: number)? = )-?\\d[\\d_]*(?:\\.\\d+)?(?=[,;])`, 'gm');
  const hits = FILES.reduce((n, f) => n + (src[f].match(find)?.length ?? 0), 0);
  if (hits !== 1) throw new Error(`${name} is set to a number in ${hits} places in the bots' code, not 1`);
  return { ai: src.ai.replace(find, (_, a: string) => a + value), 'ai-builds': src['ai-builds'].replace(find, (_, a: string) => a + value) };
}

function patched(file: string): Sources {
  const dir = mkdtempSync(join(tmpdir(), 'lab-'));
  try {
    mkdirSync(join(dir, 'src/core'), { recursive: true });
    for (const f of FILES) writeFileSync(join(dir, pathOf(f)), readFileSync(join(ROOT, pathOf(f))));
    execFileSync('git', ['apply', resolve(file)], { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] });
    return read(p => readFileSync(join(dir, p), 'utf8'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export function sources(spec: string): Sources {
  const { base, set } = parseSpec(spec);
  const src = base === 'work' ? read(p => readFileSync(join(ROOT, p), 'utf8')) : base.endsWith('.patch') ? patched(base) : read(p => git('show', `${base}:${p}`));
  return set.reduce((s, [n, v]) => setNumber(s, n, v), src);
}

/** What the lab calls in `ai.ts` that bots from before 2026-12-24 don't export yet. */
function withHooks(ai: string): string {
  let out = ai;
  if (!/export function readLeans\(/.test(ai)) {
    out += /function fieldLeans\(/.test(ai) && /const leanCache\b/.test(ai)
      ? '\nexport function readLeans(g: Game) { for (const q of g.alive()) fieldLeans(g, q); }\nexport function copyLeans(from: Game, to: Game) { from.players.forEach((q, i) => { const hit = leanCache.get(q); if (hit) leanCache.set(to.players[i], hit); }); }\n'
      : '\nexport function readLeans() {}\nexport function copyLeans() {}\n';
  }
  if (!/export function resolvePending\(/.test(ai)) out += '\nexport { resolvePending };\n';
  return out;
}

/** One file with the worker and every version in it. Returns its path. */
export async function bundle(specs: string[], outfile: string, entry = 'worker'): Promise<string> {
  const src = specs.map(sources), core = join(ROOT, 'src/core');
  const main = [
    `import { serve } from './${entry}';`,
    ...specs.flatMap((_, i) => [`import * as ai${i} from 'bot:${i}/ai';`, `import * as builds${i} from 'bot:${i}/ai-builds';`]),
    `serve([${specs.map((s, i) => `{ name: ${JSON.stringify(s)}, ai: ai${i}, builds: builds${i} }`).join(', ')}]);`,
  ].join('\n');
  await build({
    stdin: { contents: main, resolveDir: import.meta.dirname, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile, logLevel: 'error',
    plugins: [{ name: 'bots', setup(b) {
      b.onResolve({ filter: /^bot:/ }, a => ({ path: a.path, namespace: 'bot' }));
      // Each version reads its own builds, and the engine that all of them share.
      b.onResolve({ filter: /^\.\/ai-builds$/, namespace: 'bot' }, a => ({ path: `${a.importer.split('/')[0]}/ai-builds`, namespace: 'bot' }));
      b.onLoad({ filter: /.*/, namespace: 'bot' }, a => {
        const [who, f] = a.path.split('/') as [string, keyof Sources], s = src[+who.slice(4)][f];
        return { contents: f === 'ai' ? withHooks(s) : s, loader: 'ts', resolveDir: core };
      });
    } }],
  });
  return outfile;
}
