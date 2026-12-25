/**
 * The one saved game, in localStorage (docs/prototype.md §1, Saving). There is only ever one, under one key: each
 * step overwrites it, and it is removed when the game ends, on New game, and when it goes stale. The match history
 * (history.ts) keeps the game from there.
 */
import { readLog, type GameLog } from '../core/log';
import { dropOldest, keepGame } from './history';

declare const __BUILD__: string;

/** The game's log so far, and what it takes to go on with it. Another build could replay to a different game, so its saves go to the match history. */
export interface Save extends GameLog {
  name: string;
  /** What the title screen says about it, such as "Flannery · turn 6 · 21 HP". */
  label: string;
  /** When it was last written, in ms. */
  at: number;
  /** Turn timer: the ms left when the page was last left, so a refresh doesn't reset it. Null with no turn open or no time limit. */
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
    const s = JSON.parse(raw) as Save, log = readLog(s);
    if (log && s.build === BUILD && Date.now() - s.at < MAX_AGE) return s;
    if (log) keepGame(log.place ? log : { ...log, ended: 'dropped' });
  } catch { /* Not a save: dropped below. */ }
  clearSave();
  return null;
}

export function writeSave(s: Omit<Save, 'at'>) {
  const text = JSON.stringify({ ...s, at: Date.now() });
  do {
    try { localStorage.setItem(KEY, text); return; } catch { /* Storage is full or off: old games make room. */ }
  } while (dropOldest());
  clearSave(); // A stale save is worse than none.
}

export function clearSave() { localStorage.removeItem(KEY); }

/** Any other save key (from an older layout) is left over: remove it. */
function sweep() {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (k && k !== KEY && k.startsWith(KEY)) localStorage.removeItem(k);
  }
}
