/**
 * The one saved game, in localStorage (docs/prototype.md §1, Saving). There is only ever one, under one key: each
 * step overwrites it, and it is removed when the game ends, on New game, and when it goes stale.
 */
import type { Step } from '../core/journal';

declare const __BUILD__: string;

export interface Save {
  /** The build that wrote it. Another build could replay to a different game, so its saves are dropped. */
  build: string;
  seed: number;
  name: string;
  /** Started in hard mode. */
  hard: boolean;
  steps: Step[];
  /** The game's checksum after the last step: the replay must reach it. */
  check: string;
  /** What the title screen says about it, such as "Flannery · turn 6 · 21 HP". */
  label: string;
  /** When it was last written, in ms. */
  at: number;
  /** Turn timer: the ms left when the page was last left, so a refresh doesn't reset it. Null with no turn open. */
  timerLeft: number | null;
}

const KEY = 'pkm-save';
/** A save nobody has come back to for this long is dropped. */
const MAX_AGE = 7 * 24 * 3600 * 1000;
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

/** The save, if there is one worth offering. Anything else under the key is removed. */
export function loadSave(): Save | null {
  sweep();
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Save;
    if (s.build === BUILD && Array.isArray(s.steps) && Date.now() - s.at < MAX_AGE) return s;
  } catch { /* Not a save: dropped below. */ }
  clearSave();
  return null;
}

export function writeSave(s: Omit<Save, 'build' | 'at'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, build: BUILD, at: Date.now() }));
  } catch {
    clearSave(); // Storage is full or off: a stale save is worse than none.
  }
}

export function clearSave() { localStorage.removeItem(KEY); }

/** Any other save key (from an older layout) is left over: remove it. */
function sweep() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k !== KEY && k.startsWith(KEY)) localStorage.removeItem(k);
  }
}
