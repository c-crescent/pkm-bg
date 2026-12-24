/**
 * Match history (docs/prototype.md §1): the last games as logs, in localStorage, and the files they are exported to.
 * No DOM here. Every change reads the storage again first, so two tabs don't undo each other.
 */
import { readLog, type GameLog } from '../core/log';

export const MAX_GAMES = 50;
/** Never starts with `pkm-save`: save.ts sweeps those away. */
export const HISTORY_KEY = 'pkm-history';

/** The games kept, newest first. */
export function loadHistory(): GameLog[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(list) ? list.map(readLog).filter(x => x !== null) : [];
  } catch { return []; }
}

/** Writes the list, letting the oldest games go until it fits. False when not even the newest does. */
function write(games: GameLog[]): boolean {
  for (let n = Math.min(games.length, MAX_GAMES); n > 0; n--) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(games.slice(0, n))); return true; } catch { /* Storage is full or off. */ }
  }
  try { localStorage.removeItem(HISTORY_KEY); } catch { /* Off. */ }
  return !games.length;
}

/** Keeps a game, in place of an earlier entry of the same one. A game without a single fight isn't worth keeping. */
export function keepGame(l: GameLog): boolean {
  const log = readLog(l);
  if (!log?.checks.length) return false;
  return write([log, ...loadHistory().filter(x => x.id !== log.id)].sort((a, b) => b.id - a.id));
}
export function removeGame(id: number) { write(loadHistory().filter(x => x.id !== id)); }
/** Makes room for the save, which matters more. False when there is nothing left to drop. */
export function dropOldest(): boolean {
  const games = loadHistory();
  if (!games.length) return false;
  write(games.slice(0, -1));
  return true;
}

export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`; // Places only go to 8.
/** How it went, in a few words. */
export const resultText = (l: GameLog): string => (l.place ? ordinal(l.place) + (l.rounds !== null ? ` +${l.rounds}` : '') : l.ended === 'dropped' ? 'Cut off' : 'Left');

/** The local day, as 2026-12-24. */
export function dayOf(ms: number): string {
  const d = new Date(ms), two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export const logFileName = (l: GameLog) => `pkm-game-${dayOf(l.id)}-${l.trainer.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${l.place ? ordinal(l.place) : 'unfinished'}-${l.seed}.json`;
