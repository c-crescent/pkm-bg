/** Runs jobs on the engines of any number of commits: `file` is the one to use (logs.ts, bundleAt). */
import { pathToFileURL } from 'node:url';

process.on('message', async ({ file, job }) => {
  let answer;
  try { answer = { ok: (await import(pathToFileURL(file).href)).run(job) }; } catch (e) { answer = { ok: null, error: String(e?.message ?? e) }; }
  process.send(answer);
});
process.on('disconnect', () => process.exit());
