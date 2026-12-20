/* Looks-only prototype of the Build Planner inside the Pokédex. Nothing here is the game's code:
 * state lives in memory, and the cards are drawn with the game's own tier gems, backdrops and stat badges. */
import cards from '../../src/data/cards.json';
import { tierGem } from '../../src/ui/tier';
import { statCss } from '../../src/ui/stats';
import { backdropCss, sceneClass } from '../../src/ui/backdrops';
import names from './names.json';

interface Card { name: string; badge: number; types: string[]; atk: number; hp: number; dex: number }
const POOL: Card[] = (names as string[]).map(n => (cards as Card[]).find(c => c.name === n)!).filter(Boolean);
const by = (n: string) => POOL.find(c => c.name === n)!;
const MAX_CARDS = 7, MAX_BUILDS = 20;

interface Build { id: number; name: string; cards: string[] }
const st = {
  view: 'dex' as 'dex' | 'mart',
  type: 'All', tier: 0,
  open: true, drawer: innerWidth > 640 && innerHeight > 500,
  marks: ['Charmander', 'Vulpix', 'Charmeleon', 'Ninetales'] as string[],
  name: 'Fire burn',
  active: 1 as number | null,
  builds: [
    { id: 1, name: 'Fire burn', cards: ['Charmander', 'Vulpix', 'Charmeleon', 'Ninetales'] },
    { id: 2, name: 'Tide tempo', cards: ['Froakie', 'Totodile', 'Shellder', 'Croconaw', 'Frogadier', 'Feraligatr', 'Wailord'] },
    { id: 3, name: 'Leafy value', cards: ['Bulbasaur', 'Sunflora', 'Ivysaur', 'Maractus', 'Tropius'] },
    { id: 4, name: 'Zap rush', cards: ['Elekid', 'Pichu'] },
    { id: 5, name: 'Fire and sun', cards: ['Charmander', 'Vulpix', 'Sunflora', 'Darmanitan', 'Pyroar'] },
    { id: 6, name: 'Shell wall', cards: ['Shellder', 'Quaxly', 'Wailord'] },
    { id: 7, name: 'Starter party', cards: ['Charmander', 'Froakie', 'Totodile', 'Bulbasaur', 'Charmeleon', 'Croconaw', 'Ivysaur'] },
    { id: 8, name: 'Roar', cards: ['Litleo', 'Pyroar', 'Numel', 'Blacephalon'] },
    { id: 9, name: 'Monkey business', cards: ['Mankey', 'Darmanitan'] },
    { id: 10, name: 'Big and slow', cards: ['Wailord', 'Tropius', 'Feraligatr', 'Blacephalon'] },
    { id: 11, name: 'A bit of everything', cards: ['Elekid', 'Shellder', 'Vulpix', 'Sunflora', 'Mankey', 'Pichu', 'Litleo'] },
    { id: 12, name: 'Frog line', cards: ['Froakie', 'Frogadier'] },
  ] as Build[],
  nextId: 13,
  menu: false,
  armed: null as number | null,
  exporting: null as { title: string; code: string; file: string } | null,
  importing: false, importText: '', importMsg: null as null | { ok: boolean; text: string },
  toast: '',
};

document.head.append(Object.assign(document.createElement('style'), { textContent: backdropCss(POOL.map(c => c.types as never)) + '\n' + statCss() }));
const $ = document.getElementById('root')!;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const sprite = (c: Card) => `<img class="sprite" alt="${esc(c.name)}" draggable="false" src="sprites/${c.dex}.webp">`;
const gem = (c: Card) => tierGem(c.badge).outerHTML;

/** The same markup as the game's Pokémon card. */
function cardHtml(c: Card, o: { cls?: string; extra?: string; attrs?: string } = {}) {
  return `<div class="card poke tb-${c.types[0]} ${sceneClass(c.types as never)} ${o.cls ?? ''}" ${o.attrs ?? ''}>${sprite(c)}${gem(c)}`
    + `<div class="stats" style="--full:1"><span class="atk">${c.atk}</span><span class="hp">${c.hp}</span></div>${o.extra ?? ''}</div>`;
}

/** A ribbon hanging off the top right corner of a card that is in the build. */
const RIBBON = '<i class="flag" aria-label="In the build"><b></b></i>';
const marked = (n: string) => st.marks.indexOf(n);
const dirty = () => {
  const b = st.builds.find(x => x.id === st.active);
  // The order of the marks and a blank name are not changes.
  return !b || b.name !== (st.name.trim() || b.name) || [...b.cards].sort().join() !== [...st.marks].sort().join();
};
/** Save lights up when, and only when, there is a change to save. With no build selected, that is at least one mark. */
const canSave = () => (st.builds.some(b => b.id === st.active) ? dirty() : st.marks.length > 0 && st.builds.length < MAX_BUILDS);

// ───────────── the planner panel ─────────────
function slots() {
  return Array.from({ length: MAX_CARDS }, (_, i) => {
    const n = st.marks[i], c = n ? by(n) : null;
    if (!c) return `<div class="bp-slot empty"></div>`;
    return `<button class="bp-slot tb-${c.types[0]}" data-unmark="${esc(n)}" title="${esc(n)}: press to unmark">`
      + `${sprite(c)}<b class="bp-x">✕</b></button>`;
  }).join('');
}

const minis = (list: string[]) => `<span class="bp-minis">${Array.from({ length: MAX_CARDS }, (_, i) => {
  const c = list[i] ? by(list[i]) : null;
  return c ? `<span class="bp-mini tb-${c.types[0]}" title="${esc(c.name)}">${sprite(c)}</span>` : '<span class="bp-mini empty"></span>';
}).join('')}</span>`;

const MART = ['Charmander', 'Shellder', 'Vulpix', 'Sunflora', 'Elekid'];
/** The gold chip: names the selected build, and opens a menu to switch to another. In the Mart it also counts the cards that are there now. */
function switcher(mart: boolean) {
  if (!st.builds.length) return '<span class="muted bp-hint">No builds saved yet</span>';
  const on = st.builds.find(b => b.id === st.active), here = (b: Build) => MART.filter(n => b.cards.includes(n)).length;
  const menu = () => `<ul class="bp-menu" role="menu" aria-label="Switch build">${st.builds.map(b =>
    `<li role="none"><button role="menuitemradio" aria-checked="${b === on}" class="bp-pick ${b === on ? 'active' : ''}" data-pick="${b.id}"><span class="bp-pick-name">${esc(b.name)}</span>`
    + (mart ? `<span class="bp-here ${here(b) ? '' : 'none'}">${here(b)} here</span>` : '') + `${minis(b.cards)}</button></li>`).join('')}</ul>`;
  return `<span class="bp-switch"><span class="bp-loaded ${on ? '' : 'none'}"><button class="bp-open" data-act="menu" aria-haspopup="menu" aria-expanded="${st.menu}">`
    + (on ? `<i></i><span class="bp-chip-name">${esc(on.name)}</span>${mart ? ` · ${here(on)} here` : dirty() ? ' · edited' : ''}` : 'Choose a build') + ` <span class="bp-caret">▾</span></button>`
    + (on ? '<button class="bp-unload" data-act="unload" aria-label="Unselect">✕</button>' : '') + `</span>${st.menu ? menu() : ''}</span>`;
}

function drawer() {
  const rows = st.builds.map(b => {
    const on = b.id === st.active;
    return `<li class="bp-row ${on ? 'active' : ''}" data-select="${b.id}" role="option" aria-selected="${on}" tabindex="0">`
      + `<div class="bp-meta"><b>${esc(b.name)}</b><span class="muted">${b.cards.length} / ${MAX_CARDS} cards${on ? ' · <em>Selected, glowing in the Mart</em>' : ''}</span></div>`
      + minis(b.cards)
      + `<div class="bp-acts">`
      + `<button class="small ghost" data-dup="${b.id}" ${st.builds.length >= MAX_BUILDS ? 'disabled' : ''}>Duplicate</button>`
      + `<button class="small ghost" data-export="${b.id}">Export</button>`
      + `<button class="small ghost del ${st.armed === b.id ? 'armed' : ''}" data-del="${b.id}">${st.armed === b.id ? 'Delete it?' : 'Delete'}</button>`
      + `</div></li>`;
  }).join('');
  return `<div class="bp-drawer"><ul role="listbox" aria-label="Saved builds">${rows || '<li class="muted bp-none">No builds saved yet. Mark up to 7 Pokémon and press Save.</li>'}</ul>`
    + `<div class="bp-foot"><button class="small ghost" data-act="import" ${st.builds.length >= MAX_BUILDS ? 'disabled' : ''}>Import…</button></div></div>`;
}

function planner() {
  const full = st.marks.length >= MAX_CARDS, loaded = st.builds.find(b => b.id === st.active);
  const count = `<span class="bp-count ${full ? 'full' : ''}">${st.marks.length} / ${MAX_CARDS}</span>`;
  return `<section class="planner ${st.open ? 'open' : ''}">`
    + `<header class="bp-head"><button class="bp-toggle" data-act="toggle" aria-expanded="${st.open}"><i>${st.open ? '▾' : '▸'}</i> Build planner</button>${count}`
    + switcher(false) + (loaded ? '' : '<span class="muted bp-hint">or click a Pokémon below to mark it</span>')
    + `<span class="grow"></span><button class="small ${st.drawer ? 'on' : ''}" data-act="drawer" aria-pressed="${st.drawer}">Saved builds <b>${st.builds.length} / ${MAX_BUILDS}</b></button></header>`
    + (st.open ? `<div class="bp-body"><div class="bp-slots">${slots()}</div>`
      + `<div class="bp-form"><label class="bp-name"><span>Name</span><input data-name placeholder="Name this build" maxlength="24" value="${esc(st.name)}"></label>`
      + `<button class="small primary" data-act="save" ${canSave() ? '' : 'disabled'}>Save</button>`
      + `<button class="small" data-act="duplicate" ${loaded && st.marks.length && st.builds.length < MAX_BUILDS ? '' : 'disabled'}>Duplicate</button>`
      + `<button class="small ghost" data-act="export-draft" ${st.marks.length ? '' : 'disabled'}>Export</button>`
      + `<button class="small ghost" data-act="clear" ${st.marks.length ? '' : 'disabled'}>Clear</button></div></div>`
      + (st.drawer ? drawer() : '') : '')
    + `</section>`;
}

// ───────────── the dex ─────────────
const TYPES = ['Fire', 'Water', 'Grass', 'Fighting', 'Dark', 'Normal', 'Dragon', 'Flying', 'Electric', 'Steel'];
function dexList() {
  const full = st.marks.length >= MAX_CARDS;
  const sections = [1, 2, 3, 4, 5, 6].filter(n => !st.tier || n === st.tier).map(n => {
    const list = POOL.filter(c => c.badge === n && (st.type === 'All' || c.types.includes(st.type)));
    if (!list.length) return '';
    return `<section><h4>Tier ${n}</h4><div class="row">${list.map(c => {
      const i = marked(c.name);
      return cardHtml(c, { cls: `${i >= 0 ? 'marked' : ''} ${i < 0 && full ? 'locked' : ''}`, attrs: `data-mark="${esc(c.name)}" title="${i >= 0 ? 'In the build: click to unmark' : full ? 'The build is full (7)' : 'Click to mark for the build'}"`, extra: i >= 0 ? RIBBON : '' });
    }).join('')}</div></section>`;
  }).join('');
  return sections || '<p class="muted">No cards match these filters.</p>';
}

function dexScreen() {
  const chip = (label: string, on: boolean, a: string) => `<button class="small ${on ? 'on' : ''}" aria-pressed="${on}" ${a}>${label}</button>`;
  return `<div class="modal-back"><div class="modal dex-modal"><h3 class="ribbon">Pokédex</h3>`
    + `<div class="dex">${planner()}`
    + `<div class="dex-filters"><div>${['All', ...TYPES, 'Items'].map(t => chip(t, st.type === t, `data-type="${t}"`)).join('')}</div>`
    + `<div>${[0, 1, 2, 3, 4, 5, 6].map(n => chip(n ? `Tier ${n}` : 'All tiers', st.tier === n, `data-tier="${n}"`)).join('')}</div></div>`
    + `<div class="dex-list">${dexList()}</div></div>`
    + `<button class="small ghost dex-close" aria-label="Close">✕</button>`
    + (st.exporting ? exportDialog() : '') + (st.importing ? importDialog() : '')
    + `</div></div>`;
}

// ───────────── export and import ─────────────
/** One build per code. */
const encode = (b: { name: string; cards: string[] }) => 'PKB1.' + btoa(unescape(encodeURIComponent(JSON.stringify([b.name, ...b.cards]))));
function exportDialog() {
  const e = st.exporting!;
  return `<div class="bp-dialog-back"><div class="bp-dialog" role="dialog" aria-label="Export"><h4>${esc(e.title)}</h4>`
    + `<p class="muted">Paste this code into Import on another device or in another browser, or keep it as a file.</p>`
    + `<textarea readonly rows="4" data-code>${esc(e.code)}</textarea>`
    + `<div class="bp-dialog-acts"><button class="small primary" data-act="copy">Copy code</button><button class="small" data-act="download">Save as file (${esc(e.file)})</button><span class="grow"></span><button class="small ghost" data-act="close-dialog">Close</button></div></div></div>`;
}
function importDialog() {
  const m = st.importMsg;
  return `<div class="bp-dialog-back"><div class="bp-dialog" role="dialog" aria-label="Import"><h4>Import a build</h4>`
    + `<p class="muted">Paste a code from Export. The build is added to the list (${st.builds.length} / ${MAX_BUILDS} used). Cards this version doesn't have are skipped.</p>`
    + `<textarea rows="4" data-import placeholder="PKB1.…">${esc(st.importText)}</textarea>`
    + (m ? `<p class="bp-msg ${m.ok ? 'ok' : 'bad'}">${esc(m.text)}</p>` : '')
    + `<div class="bp-dialog-acts"><button class="small primary" data-act="do-import">Import</button><button class="small ghost" data-act="demo-code">Fill with an example</button><span class="grow"></span><button class="small ghost" data-act="close-dialog">Close</button></div></div></div>`;
}

// ───────────── the Mart, with the build's cards glowing ─────────────
function martScreen() {
  const loaded = st.builds.find(b => b.id === st.active);
  const shop = MART.map(by);
  return `<div class="mart"><div class="mart-top"><span class="zone-label">Mart · Turn 6 · Badge 3</span>`
    + switcher(true)
    + `</div><div class="row mart-row">${shop.map(c => {
      const i = loaded ? loaded.cards.indexOf(c.name) : -1;
      return cardHtml(c, { cls: i >= 0 ? 'want' : '', extra: i >= 0 ? RIBBON : '' });
    }).join('')}</div>`
    + `<p class="muted mart-note">A card in the selected build glows gold and wears a ribbon on its top right corner. It still buys, drags and sells as usual.</p></div>`;
}

const SCROLLERS = ['.dex-list', '.bp-drawer ul', '.bp-menu'];
let shown: { active: number | null; drawer: boolean; menu: boolean } = { active: null, drawer: false, menu: false };
function paint() {
  const keep = SCROLLERS.map(s => $.querySelector(s)?.scrollTop ?? 0);
  const focus = document.activeElement as HTMLInputElement | null, was = focus?.matches?.('[data-name]') ? [focus.selectionStart, focus.selectionEnd] : null;
  $.innerHTML = `<div class="proto-bar"><span>Prototype · looks only</span>${(['dex', 'mart'] as const).map(v => `<button class="small ${st.view === v ? 'on' : ''}" data-view="${v}">${v === 'dex' ? 'Pokédex' : 'In the Mart'}</button>`).join('')}</div>`
    + (st.view === 'dex' ? dexScreen() : martScreen()) + (st.toast ? `<div class="toast">${esc(st.toast)}</div>` : '');
  // Every list keeps its place. The selected build is brought into view when it changes or its list opens.
  SCROLLERS.forEach((s, i) => { const l = $.querySelector(s); if (l) l.scrollTop = keep[i]; });
  const now = { active: st.active, drawer: !!$.querySelector('.bp-drawer'), menu: st.menu };
  if (now.drawer && (!shown.drawer || now.active !== shown.active)) reveal('.bp-drawer ul', '.bp-row.active');
  if (now.menu && !shown.menu) { reveal('.bp-menu', '.bp-pick.active'); ($.querySelector<HTMLElement>('.bp-pick.active') ?? $.querySelector<HTMLElement>('.bp-pick'))?.focus({ preventScroll: true }); }
  if (!now.menu && shown.menu) $.querySelector<HTMLElement>('.bp-open')?.focus({ preventScroll: true });
  shown = now;
  if (was) { const i = $.querySelector<HTMLInputElement>('[data-name]'); i?.focus(); i?.setSelectionRange(was[0], was[1]); }
}
/** Scrolls only the list itself, and only as far as needed. */
function reveal(list: string, row: string) {
  const l = $.querySelector(list), r = l?.querySelector(row); if (!l || !r) return;
  const a = l.getBoundingClientRect(), b = r.getBoundingClientRect();
  if (b.top < a.top) l.scrollTop -= a.top - b.top + 4; else if (b.bottom > a.bottom) l.scrollTop += b.bottom - a.bottom + 4;
}
let toastTimer = 0;
const say = (t: string) => { st.toast = t; paint(); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { st.toast = ''; paint(); }, 2200); };

// ───────────── behavior ─────────────
const load = (b: Build) => { st.marks = [...b.cards]; st.name = b.name; st.active = b.id; st.armed = null; };
function toggleMark(n: string) {
  const i = marked(n);
  if (i >= 0) st.marks.splice(i, 1);
  else if (st.marks.length >= MAX_CARDS) return say('The build is full: 7 Pokémon at most.');
  else st.marks.push(n);
  paint();
}
function importCode(text: string) {
  try {
    const raw = JSON.parse(decodeURIComponent(escape(atob(text.trim().replace(/^PKB1\./, ''))))) as unknown;
    if (!Array.isArray(raw) || !raw.every(x => typeof x === 'string')) throw new Error('not one build');
    if (st.builds.length >= MAX_BUILDS) { st.importMsg = { ok: false, text: `All ${MAX_BUILDS} builds are used. Delete one first.` }; return; }
    const [name, ...list] = raw as string[];
    const ok = [...new Set(list)].filter(n => POOL.some(c => c.name === n)).slice(0, MAX_CARDS), skipped = list.length - ok.length;
    const b = { id: st.nextId++, name: (name ?? '').trim().slice(0, 24) || `Build ${st.builds.length + 1}`, cards: ok };
    st.builds.push(b);
    st.importMsg = { ok: true, text: `Added “${b.name}”${skipped ? `, skipped ${skipped} unknown card${skipped === 1 ? '' : 's'}` : ''}.` };
  } catch { st.importMsg = { ok: false, text: 'That isn’t a build code. Copy the whole code, starting with PKB1.' }; }
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'build';

$.addEventListener('click', e => {
  const t = (e.target as HTMLElement), q = <T extends string>(sel: T) => t.closest<HTMLElement>(sel);
  if (q('.bp-dialog-back') && !q('.bp-dialog')) { st.exporting = null; st.importing = false; return paint(); }
  const pick = q('[data-pick]'); if (pick) { load(st.builds.find(b => b.id === +pick.dataset.pick!)!); st.menu = false; return paint(); }
  // A press anywhere else closes the menu, and does nothing more.
  if (st.menu && !q('.bp-menu') && !q('[data-act=menu]')) { st.menu = false; return paint(); }
  const view = q('[data-view]'); if (view) { st.view = view.dataset.view as 'dex' | 'mart'; return paint(); }
  const ty = q('[data-type]'); if (ty) { st.type = ty.dataset.type!; return paint(); }
  const ti = q('[data-tier]'); if (ti) { st.tier = +ti.dataset.tier!; return paint(); }
  const mk = q('[data-mark]'); if (mk) return toggleMark(mk.dataset.mark!);
  const um = q('[data-unmark]'); if (um) return toggleMark(um.dataset.unmark!);
  const dp = q('[data-dup]'); if (dp) { const b = st.builds.find(x => x.id === +dp.dataset.dup!)!; const c = { id: st.nextId++, name: `${b.name} (copy)`, cards: [...b.cards] }; st.builds.splice(st.builds.indexOf(b) + 1, 0, c); load(c); return say('Duplicated, and selected.'); }
  const ex = q('[data-export]'); if (ex) { const b = st.builds.find(x => x.id === +ex.dataset.export!)!; st.exporting = { title: `Export “${b.name}”`, code: encode(b), file: `pkm-build-${slug(b.name)}.json` }; return paint(); }
  const dl = q('[data-del]'); if (dl) {
    const id = +dl.dataset.del!;
    if (st.armed === id) { st.builds = st.builds.filter(b => b.id !== id); if (st.active === id) st.active = null; st.armed = null; return say('Deleted.'); }
    st.armed = id; paint(); setTimeout(() => { if (st.armed === id) { st.armed = null; paint(); } }, 3000); return;
  }
  const sel = q('[data-select]'); if (sel && !q('button')) { load(st.builds.find(b => b.id === +sel.dataset.select!)!); return paint(); }
  const a = q('[data-act]')?.dataset.act; if (!a) return;
  switch (a) {
    case 'menu': st.menu = !st.menu; break;
    case 'toggle': st.open = !st.open; break;
    case 'drawer': st.drawer = !st.drawer; if (!st.open) st.open = true; break;
    case 'clear': st.marks = []; break;
    case 'unload': st.active = null; break;
    case 'save': {
      const b = st.builds.find(x => x.id === st.active);
      if (b) { b.cards = [...st.marks]; b.name = st.name.trim() || b.name; st.name = b.name; return say('Saved.'); }
      const n = { id: st.nextId++, name: st.name.trim() || `Build ${st.builds.length + 1}`, cards: [...st.marks] }; st.builds.push(n); load(n); return say('Saved, and selected.');
    }
    case 'duplicate': { const b = st.builds.find(x => x.id === st.active)!; const c = { id: st.nextId++, name: `${st.name.trim() || b.name} (copy)`, cards: [...st.marks] }; st.builds.splice(st.builds.indexOf(b) + 1, 0, c); load(c); return say('Duplicated, and selected.'); }
    case 'export-draft': st.exporting = { title: 'Export this build', code: encode({ name: st.name || 'Untitled', cards: st.marks }), file: `pkm-build-${slug(st.name)}.json` }; break;
    case 'import': st.importing = true; st.importMsg = null; st.importText = ''; break;
    case 'demo-code': st.importText = encode({ name: 'Friend’s duo', cards: ['Totodile', 'Croconaw', 'Feraligatr', 'Mewtwo'] }); st.importMsg = null; break;
    case 'do-import': st.importText = $.querySelector<HTMLTextAreaElement>('[data-import]')!.value; importCode(st.importText); break;
    case 'close-dialog': st.exporting = null; st.importing = false; break;
    case 'copy': navigator.clipboard?.writeText(st.exporting!.code).then(() => say('Code copied.'), () => say('Select the code and copy it.')); return;
    case 'download': return say('In the game this saves ' + st.exporting!.file);
  }
  paint();
});
$.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.matches('[data-name]')) { st.name = t.value; const s = $.querySelector<HTMLButtonElement>('[data-act=save]'); if (s) s.toggleAttribute('disabled', !canSave()); } });
$.addEventListener('keydown', e => {
  const t = e.target as HTMLInputElement;
  if ((e.key === 'Enter' || e.key === ' ') && t.matches('.bp-row')) { e.preventDefault(); t.click(); }
  if (st.menu && e.key === 'Escape') { st.menu = false; return paint(); }
  if (st.menu && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault();
    const all = [...$.querySelectorAll<HTMLElement>('.bp-pick')], i = all.indexOf(t as HTMLElement);
    all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
  }
  if (e.key === 'Escape' && (st.exporting || st.importing)) { st.exporting = null; st.importing = false; paint(); }
});
// A plain #hash opens a view directly: #mart, #export, #import.
function fromHash() {
  const h = location.hash.slice(1);
  st.view = h === 'mart' ? 'mart' : 'dex';
  st.exporting = h === 'export' ? { title: 'Export “Fire burn”', code: encode(st.builds[0]), file: 'pkm-build-fire-burn.json' } : null;
  st.importing = h === 'import'; if (h === 'import') st.importMsg = { ok: false, text: 'That isn’t a build code. Copy the whole code, starting with PKB1.' };
  paint();
}
addEventListener('hashchange', fromHash);
fromHash();
