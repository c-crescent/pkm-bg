/**
 * The Build Planner's rules and storage (docs/build-planner.md): up to 7 Pokémon marked as a build, up to 20 builds
 * in localStorage, and codes to copy one between browsers. No DOM here, and nothing in it ever touches the game.
 */
import { SHOP_CARDS } from '../core/data';

export interface Build { id: number; name: string; cards: string[] }

export const MAX_CARDS = 7, MAX_BUILDS = 20, MAX_NAME = 24;
/** Never starts with `pkm-save`: save.ts sweeps those away. */
export const BUILDS_KEY = 'pkm-builds';
const CODE = 'PKB1.';

const markable = new Set(SHOP_CARDS.map(c => c.name));
/** Tokens never come to the Mart, so they can't be in a build. */
export const canMark = (name: string) => markable.has(name);

const cleanCards = (list: unknown): string[] =>
  Array.isArray(list) ? [...new Set(list.filter((n): n is string => typeof n === 'string' && canMark(n)))].slice(0, MAX_CARDS) : [];
const cleanName = (name: unknown) => (typeof name === 'string' ? name.trim().slice(0, MAX_NAME).trim() : '');

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export class Builds {
  builds: Build[] = [];
  /** What is marked now: the selected build with any unsaved edits, or a new one. */
  draft: { name: string; cards: string[] } = { name: '', cards: [] };
  active: number | null = null;
  /** The last write reached the storage. When it doesn't, everything still works until the page is closed. */
  stored = true;

  constructor(private store: Store) {
    let raw: unknown = null;
    try { raw = JSON.parse(store.getItem(BUILDS_KEY) ?? 'null'); } catch { /* Corrupt or unreadable: start empty. */ }
    if (!raw || typeof raw !== 'object') return;
    const s = raw as { builds?: unknown; draft?: { name?: unknown; cards?: unknown } | null; active?: unknown };
    if (Array.isArray(s.builds)) {
      for (const b of s.builds.slice(0, MAX_BUILDS) as (Partial<Build> | null)[]) {
        if (!b || typeof b !== 'object') continue;
        const id = typeof b.id === 'number' && !this.builds.some(x => x.id === b.id) ? b.id : this.nextId();
        this.builds.push({ id, name: cleanName(b.name) || this.freeName(), cards: cleanCards(b.cards) });
      }
    }
    this.draft = { name: typeof s.draft?.name === 'string' ? s.draft.name.slice(0, MAX_NAME) : '', cards: cleanCards(s.draft?.cards) };
    this.active = this.builds.find(b => b.id === s.active)?.id ?? null;
  }

  get selected(): Build | null { return this.builds.find(b => b.id === this.active) ?? null; }
  get full() { return this.draft.cards.length >= MAX_CARDS; }
  get roomForBuild() { return this.builds.length < MAX_BUILDS; }
  /** The selected build has unsaved edits. The order of the marks and a blank name are not edits. */
  get dirty() {
    const b = this.selected;
    return !!b && (b.name !== (cleanName(this.draft.name) || b.name) || [...b.cards].sort().join() !== [...this.draft.cards].sort().join());
  }
  /** Save lights up when, and only when, there is a change to save. */
  get canSave() { return this.selected ? this.dirty : this.draft.cards.length > 0 && this.roomForBuild; }

  /** Marks or unmarks a card. False when the build is full. */
  toggle(name: string): boolean {
    const i = this.draft.cards.indexOf(name);
    if (i >= 0) this.draft.cards.splice(i, 1);
    else if (!canMark(name) || this.full) return false;
    else this.draft.cards.push(name);
    this.write();
    return true;
  }
  rename(name: string) { this.draft.name = name.slice(0, MAX_NAME); this.write(); }
  /** Only the marks: the name and the selection stay. */
  clear() { this.draft.cards = []; this.write(); }

  /** Drops any unsaved edits. */
  select(id: number) {
    const b = this.builds.find(x => x.id === id);
    if (!b) return;
    this.active = id;
    this.draft = { name: b.name, cards: [...b.cards] };
    this.write();
  }
  /** The marks stay, as a build of their own. */
  unselect() { this.active = null; this.write(); }

  /** Overwrites the selected build, or adds a new one and selects it. */
  save() {
    if (!this.canSave) return;
    const b = this.selected, name = cleanName(this.draft.name), cards = [...this.draft.cards];
    if (b) { b.name = name || b.name; b.cards = cards; this.select(b.id); } else this.add(name || this.freeName(), cards, true);
  }
  /** Copies a saved build, or with no id what is marked now, right after the original, and selects it. */
  duplicate(id?: number) {
    const from = id === undefined ? this.selected : this.builds.find(b => b.id === id);
    if (!from || !this.roomForBuild) return;
    const name = id === undefined ? cleanName(this.draft.name) || from.name : from.name, tail = ' (copy)';
    this.add(name.slice(0, MAX_NAME - tail.length) + tail, [...(id === undefined ? this.draft.cards : from.cards)], true, this.builds.indexOf(from) + 1);
  }
  remove(id: number) {
    this.builds = this.builds.filter(b => b.id !== id);
    if (this.active === id) this.active = null;
    this.write();
  }

  /** Adds the one build in a code to the list, without selecting it. `skipped`: cards this version doesn't have. */
  import(code: string): { ok: true; name: string; skipped: number } | { ok: false; error: string } {
    if (!this.roomForBuild) return { ok: false, error: `All ${MAX_BUILDS} builds are used. Delete one first.` };
    const list = decode(code);
    if (!list) return { ok: false, error: `That isn’t a build code. Copy the whole code, starting with ${CODE}` };
    const [given, ...names] = list, name = cleanName(given) || this.freeName();
    this.add(name, cleanCards(names));
    return { ok: true, name, skipped: new Set(names.filter(n => !canMark(n))).size };
  }

  private add(name: string, cards: string[], select = false, at = this.builds.length) {
    const b = { id: this.nextId(), name, cards };
    this.builds.splice(at, 0, b);
    if (select) this.select(b.id); else this.write();
  }
  private nextId() { return Math.max(0, ...this.builds.map(b => b.id)) + 1; }
  private freeName() {
    let n = this.builds.length + 1;
    while (this.builds.some(b => b.name === `Build ${n}`)) n++;
    return `Build ${n}`;
  }
  private write() {
    try {
      this.store.setItem(BUILDS_KEY, JSON.stringify({ builds: this.builds, draft: this.draft, active: this.active }));
      this.stored = true;
    } catch { this.stored = false; }
  }
}

/** One build as a code: the name, then the card names, as base64 of UTF-8 JSON. */
export function encode(b: { name: string; cards: string[] }): string {
  return CODE + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([b.name, ...b.cards]))));
}
function decode(code: string): string[] | null {
  const text = code.replace(/\s+/g, '');
  if (!text.startsWith(CODE)) return null;
  try {
    const list: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(text.slice(CODE.length)), c => c.charCodeAt(0))));
    return Array.isArray(list) && list.length > 0 && list.every(x => typeof x === 'string') ? list : null;
  } catch { return null; }
}
/** The file a build is saved as. It holds the code. */
export const fileName = (name: string) => `pkm-build-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled'}.txt`;
