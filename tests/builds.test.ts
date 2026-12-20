import { describe, expect, it } from 'vitest';
import { CARDS, SHOP_CARDS } from '../src/core/data';
import { BUILDS_KEY, Builds, MAX_BUILDS, MAX_NAME, encode, fileName } from '../src/ui/builds';

const N = SHOP_CARDS.map(c => c.name);
function memory(raw?: string) {
  const m = new Map<string, string>(raw === undefined ? [] : [[BUILDS_KEY, raw]]);
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
}
const marked = (n: number, store = memory()) => { const b = new Builds(store); N.slice(0, n).forEach(x => b.toggle(x)); return b; };

describe('marking', () => {
  it('takes 7 cards and no more, and unmarks', () => {
    const b = marked(7);
    expect(b.full).toBe(true);
    expect(b.toggle(N[7])).toBe(false);
    expect(b.draft.cards).toEqual(N.slice(0, 7));
    expect(b.toggle(N[0])).toBe(true);
    expect(b.draft.cards).toEqual(N.slice(1, 7));
  });
  it('refuses tokens and unknown names', () => {
    const b = new Builds(memory());
    for (const n of ['Mewthree', ...CARDS.filter(c => c.special || c.token).map(c => c.name)]) expect(b.toggle(n)).toBe(false);
    expect(b.draft.cards).toEqual([]);
  });
});

describe('saving', () => {
  it('creates and selects with none selected, then overwrites', () => {
    const b = marked(2);
    b.rename('Fire'); b.save();
    expect(b.builds).toEqual([{ id: 1, name: 'Fire', cards: N.slice(0, 2) }]);
    expect(b.active).toBe(1);
    b.toggle(N[2]);
    expect(b.selected!.cards).toHaveLength(2); // Unsaved edits aren't in the build, so they don't glow.
    b.save();
    expect(b.builds).toHaveLength(1);
    expect(b.selected!.cards).toHaveLength(3);
  });
  it('lights up only on a real change', () => {
    const b = new Builds(memory());
    expect(b.canSave).toBe(false);
    b.rename('Only a name'); expect(b.canSave).toBe(false);
    b.toggle(N[0]); b.toggle(N[1]); expect(b.canSave).toBe(true);
    b.save(); expect(b.canSave).toBe(false);
    b.toggle(N[0]); expect(b.canSave).toBe(true);
    b.toggle(N[0]); expect(b.canSave).toBe(false); // Same cards, another order.
    b.rename('  '); expect(b.canSave).toBe(false);
    b.rename('New'); expect(b.canSave).toBe(true);
  });
  it('clear keeps the name and the selection, and can be saved', () => {
    const b = marked(2); b.rename('Fire'); b.save(); b.clear();
    expect([b.draft.name, b.active, b.canSave]).toEqual(['Fire', 1, true]);
    b.save();
    expect(b.selected!.cards).toEqual([]);
  });
  it('switching drops unsaved edits', () => {
    const b = marked(1); b.save(); b.duplicate(); b.toggle(N[5]);
    b.select(1);
    expect([b.draft.cards, b.dirty]).toEqual([[N[0]], false]);
    expect(b.builds[1].cards).toEqual([N[0]]);
  });
  it('duplicates the marks, or a saved build, next to the original', () => {
    const b = marked(1); b.rename('A'.repeat(MAX_NAME)); b.save(); b.unselect(); b.rename('Last'); b.save();
    b.select(1); b.toggle(N[1]); b.duplicate();
    expect(b.builds.map(x => x.id)).toEqual([1, 3, 2]);
    expect(b.selected!.cards).toEqual(N.slice(0, 2));
    expect(b.selected!.name).toMatch(/ \(copy\)$/);
    expect(b.selected!.name).toHaveLength(MAX_NAME);
    expect(b.builds[0].cards).toEqual([N[0]]);
    b.duplicate(2);
    expect(b.selected!.name).toBe('Last (copy)');
  });
  it('stops at 20 builds', () => {
    const b = marked(1); b.save();
    while (b.roomForBuild) b.duplicate();
    b.duplicate(); b.unselect();
    expect(b.canSave).toBe(false); b.save();
    expect(b.import(encode({ name: 'X', cards: [] })).ok).toBe(false);
    expect(b.builds).toHaveLength(MAX_BUILDS);
    expect(new Set(b.builds.map(x => x.id)).size).toBe(MAX_BUILDS);
  });
  it('deleting the selected build unselects it and keeps the marks', () => {
    const b = marked(2); b.save(); b.remove(1);
    expect([b.builds, b.active, b.draft.cards.length]).toEqual([[], null, 2]);
  });
});

describe('storage', () => {
  it('comes back after a reload, unsaved edits included', () => {
    const s = memory(), b = marked(2, s); b.rename('Fire'); b.save(); b.toggle(N[3]); b.rename('Fire 2');
    const again = new Builds(s);
    expect([again.builds, again.draft, again.active, again.dirty]).toEqual([b.builds, b.draft, 1, true]);
  });
  it('survives anything under the key', () => {
    for (const raw of ['', '{', 'null', '3', '[]', '{"builds":3,"draft":null}', '{"builds":[null,3,{}],"active":"x"}']) {
      const b = new Builds(memory(raw));
      expect(b.active).toBeNull();
      expect(b.draft).toEqual({ name: '', cards: [] });
    }
  });
  it('drops unknown and duplicate names, and trims to the limits', () => {
    const builds = Array.from({ length: 25 }, () => ({ id: 1, name: 5, cards: ['Nope', N[0], N[0], 7, ...N] }));
    const b = new Builds(memory(JSON.stringify({ builds, draft: { name: 'D', cards: [N[1], N[1]] }, active: 1 })));
    expect(b.builds).toHaveLength(MAX_BUILDS);
    expect(new Set(b.builds.map(x => x.id)).size).toBe(MAX_BUILDS);
    expect(b.builds[0].cards).toEqual(N.slice(0, 7));
    expect(b.draft.cards).toEqual([N[1]]);
  });
  it('keeps working when storage fails, and says so', () => {
    const b = new Builds({ getItem: () => { throw new Error('off'); }, setItem: () => { throw new Error('full'); } });
    b.toggle(N[0]); b.save();
    expect([b.stored, b.builds.length]).toEqual([false, 1]);
  });
});

describe('export and import', () => {
  it('round trips one build, in any alphabet', () => {
    const a = marked(7); a.rename('Frío 炎 🔥'); a.save();
    const b = new Builds(memory());
    expect(b.import(` ${encode(a.selected!)}\n`)).toEqual({ ok: true, name: 'Frío 炎 🔥', skipped: 0 });
    expect(b.builds[0].cards).toEqual(a.selected!.cards);
    expect(b.active).toBeNull();
  });
  it('skips cards this version does not have, and counts them', () => {
    const b = new Builds(memory());
    expect(b.import(encode({ name: '', cards: [N[0], 'Mewthree', N[1]] }))).toEqual({ ok: true, name: 'Build 1', skipped: 1 });
    expect(b.builds[0].cards).toEqual(N.slice(0, 2));
  });
  it('refuses what is not a code', () => {
    const b = new Builds(memory()), wrap = (x: unknown) => `PKB1.${btoa(JSON.stringify(x))}`;
    for (const t of ['', 'hello', 'PKB1.', 'PKB1.%%%', wrap([]), wrap({}), wrap([['A', N[0]]]), encode({ name: 'A', cards: [] }).slice(5)]) expect(b.import(t).ok).toBe(false);
    expect(b.builds).toEqual([]);
  });
  it('names the file after the build', () => {
    expect(fileName('Fire & burn!')).toBe('pkm-build-fire-burn.txt');
    expect(fileName('炎')).toBe('pkm-build-untitled.txt');
  });
});
