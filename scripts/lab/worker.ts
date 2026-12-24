/** Runs in its own process, with every version bundled in (versions.ts). One job in, one answer out. */
import { test, type Bot, type TestJob } from './replay';
import { show, track, versus, type TrackJob } from './track';

export type Job =
  | { kind: 'test'; job: TestJob }
  | { kind: 'track'; job: TrackJob }
  | { kind: 'versus'; job: TrackJob }
  | { kind: 'show'; job: TrackJob & { id?: number } };

export function run(bots: Bot[], { kind, job }: Job): unknown {
  switch (kind) {
    case 'test': return test(bots, job);
    case 'track': return track(bots[0], job);
    case 'versus': return versus(bots[0], bots[1], job);
    case 'show': return show(bots[0], job);
  }
}
export function serve(bots: Bot[]) {
  process.on('message', (j: Job) => process.send!(run(bots, j)));
  process.on('disconnect', () => process.exit());
}
