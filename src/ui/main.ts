/** Browser UI: plain TypeScript and DOM, re-rendered from the game state after every action. */
import './style.css';
import { Game, type Pairing, type PlayArgs } from '../core/game';
import { aiPickTrainer, aiTurn } from '../core/ai';
import { RULES, card, item, trainer } from '../core/data';
import { CARD_FX, ITEM_FX, TAUGHT_TEXT } from '../core/effects';
import { KEYWORD_NAMES, type CombatFrame, type HandCard, type Keyword, type Player, type Unit } from '../core/types';
import { unitKeywords } from '../core/units';
import { GEM_SPRITE, itemSprite, loadSpriteManifest, pokemonSprite } from './sprites';

type View = 'title' | 'trainer' | 'recruit' | 'combat' | 'over';
type Step = 'discard' | 'target' | 'shop';
interface Flow {
  kind: 'unit' | 'item' | 'gem' | 'power';
  handIdx: number;
  args: PlayArgs;
  steps: Step[];
  label: string;
  valid: (u: Unit) => boolean;
}
type Detail =
  | { kind: 'unit'; unit: Unit; where: 'board' | 'hand' }
  | { kind: 'card'; name: string; bonus?: [number, number] }
  | { kind: 'item'; name: string }
  | { kind: 'gem' }
  | { kind: 'trainer'; name: string };

const app = document.getElementById('app')!;
const ui = {
  view: 'title' as View,
  game: null as Game | null,
  seed: Math.floor(Math.random() * 1e9),
  selected: null as number | null,
  flow: null as Flow | null,
  detail: null as Detail | null,
  toast: '',
  timerOn: localStorage.getItem('pkm-timer') !== 'off',
  timerEnd: 0,
  pairings: [] as Pairing[],
  mine: null as Pairing | null,
  frame: 0,
  speed: 1,
  playing: null as number | null,
  peek: null as number | null,
  name: localStorage.getItem('pkm-name') ?? 'You',
};

const g = () => ui.game!;
const me = () => g().players[0];

// ───────────────────────── DOM helper ─────────────────────────
type Kid = Node | string | number | null | undefined | false | Kid[];
function h(tag: string, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (k: Kid) => {
    if (k === null || k === undefined || k === false) return;
    if (Array.isArray(k)) k.forEach(add);
    else el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  };
  kids.forEach(add);
  return el;
}

function esc(s: string) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
const TERMS = ['Send Out', 'Anticipation', 'Rest', 'Prankster', 'Aftermath', 'Strike', 'Runaway', 'Teleport', 'Rage', 'Moxie', 'Stalwart', 'Double Hit', 'Follow Me', 'Sturdy', 'Toxic', 'Magic Guard', 'Sweep', 'Training', 'Gems?', 'Absorbs?', 'Recoil( \\d)?', 'Discard 1', 'Discover', 'Shiny'];
const termRe = new RegExp(`\\b(${TERMS.join('|')})\\b`, 'g');
function richText(s: string) { return esc(s).replace(termRe, '<b>$1</b>'); }

function toast(msg: string) { ui.toast = msg; render(); setTimeout(() => { if (ui.toast === msg) { ui.toast = ''; render(); } }, 2200); }
function act(r: { ok: boolean; error?: string }) {
  if (!r.ok && r.error) toast(r.error);
  // Recoil knocks you out instantly, mid-recruit.
  if (ui.game && (!me().alive || g().phase === 'over')) ui.view = 'over';
  render();
}

// ───────────────────────── cards ─────────────────────────
function typeChips(types: string[]) { return h('div', { class: 'types' }, types.map(t => h('span', { class: `type t-${t}` }, t))); }

function sprite(dex: number, shiny: boolean, alt: string) {
  const img = h('img', { class: 'sprite', src: pokemonSprite(dex, shiny), alt, draggable: 'false', loading: 'lazy' }) as HTMLImageElement;
  img.onerror = () => { img.replaceWith(h('div', { class: 'sprite missing' }, alt.slice(0, 2))); };
  return img;
}

function kwIcons(kws: Keyword[]) {
  const icon: Record<Keyword, string> = { shield: '🛡', revive: '♻', poisonous: '☠', doubleAttack: '⚔', taunt: '🎯', cleave: '🌀', effectImmune: '✦' };
  return h('div', { class: 'kws' }, kws.map(k => h('span', { class: 'kw', title: KEYWORD_NAMES[k] }, icon[k])));
}

function pokemonCard(o: { name: string; atk: number; hp: number; shiny?: boolean; kw?: Keyword[]; cls?: string; extra?: Kid; detail?: Detail; props?: Record<string, unknown> }) {
  const c = card(o.name);
  const main = c.types[0];
  const kws = o.kw ?? (CARD_FX[o.name]?.kw ?? []);
  const el = h('div', {
    class: `card poke tb-${main} ${o.shiny ? 'shiny' : ''} ${c.special ? 'special' : ''} ${o.cls ?? ''}`,
    ...o.props,
  },
  h('div', { class: 'badge-pip', title: `Badge ${c.badge}` }, c.special ? '★' : String(c.badge)),
  sprite(c.dex, !!o.shiny, c.name),
  h('div', { class: `name ${c.name.length > 11 ? 'long' : ''}` }, (o.shiny ? '✨' : '') + c.name),
  typeChips(c.types),
  kwIcons(kws),
  h('div', { class: 'stats' }, h('span', { class: 'atk' }, o.atk), h('span', { class: 'hp' }, o.hp)),
  o.extra);
  if (o.detail) {
    const d = o.detail;
    el.addEventListener('mouseenter', () => { ui.detail = d; renderDetail(); });
  }
  return el;
}

function unitCard(u: Unit, where: 'board' | 'hand', props: Record<string, unknown> = {}, cls = '') {
  const tr = CARD_FX[u.card]?.training;
  const prog = tr && !u.done[tr.key] ? h('div', { class: 'prog', title: `Training: ${tr.label}` }, `${Math.min(u.prog[tr.key] ?? 0, tr.goal)}/${tr.goal}`) : null;
  return pokemonCard({ name: u.card, atk: u.atk + u.nextCombatAtk, hp: u.hp, shiny: u.shiny, kw: unitKeywords(u), cls, props, detail: { kind: 'unit', unit: u, where }, extra: prog });
}

function itemCard(name: string, cls = '', props: Record<string, unknown> = {}) {
  const d = item(name);
  const img = h('img', { class: 'sprite item-sprite', src: itemSprite(name), alt: name, draggable: 'false' }) as HTMLImageElement;
  img.onerror = () => img.replaceWith(h('div', { class: 'sprite missing' }, '🎒'));
  const el = h('div', { class: `card item k-${d.kind} ${d.type ? `tb-${d.type}` : ''} ${cls}`, ...props },
    h('div', { class: 'badge-pip' }, String(d.badge)),
    img,
    h('div', { class: 'name' }, name),
    h('div', { class: 'item-kind' }, d.kind === 'Type' ? d.type : d.kind),
    h('div', { class: 'cost' }, `${d.cost}g`));
  el.addEventListener('mouseenter', () => { ui.detail = { kind: 'item', name }; renderDetail(); });
  return el;
}

function gemCard(cls = '', props: Record<string, unknown> = {}) {
  const p = me();
  const img = h('img', { class: 'sprite item-sprite', src: GEM_SPRITE(), alt: 'Gem', draggable: 'false' }) as HTMLImageElement;
  img.onerror = () => img.replaceWith(h('div', { class: 'sprite missing' }, '💎'));
  const el = h('div', { class: `card item gem ${cls}`, ...props }, img, h('div', { class: 'name' }, 'Gem'), h('div', { class: 'item-kind' }, `+${1 + p.gemBonus[0]}/+${1 + p.gemBonus[1]}`));
  el.addEventListener('mouseenter', () => { ui.detail = { kind: 'gem' }; renderDetail(); });
  return el;
}

// ───────────────────────── detail panel ─────────────────────────
function evoLines(name: string): string[] {
  const c = card(name);
  const out: string[] = [];
  for (const e of c.evolutions) out.push(e.method === 'triple' ? `Triple → ${e.to}` : `Pair + ${e.method} → ${e.to}`);
  if (!c.evolutions.some(e => e.method === 'triple') && !c.special) {
    const r = g().tripleResult(name);
    out.push(`Triple → ${r.map(x => (x.shiny ? `Shiny ${x.to}` : x.to)).join(' or ')}`);
  }
  if (c.from && !c.special) out.unshift(`Evolves from ${c.from}`);
  if (c.special) out.push(`Special form of ${c.specialFrom}. End of the line.`);
  return out;
}

function detailBody(d: Detail): HTMLElement {
  if (d.kind === 'trainer') {
    const t = trainer(d.name);
    return h('div', {}, h('h3', {}, t.name), h('div', { class: 'muted' }, `${t.type ?? 'Neutral'} · ${t.kind === 'active' ? `Active · ${t.cost} gold` : t.kind === 'passive' ? 'Passive' : 'Start of game'} · ${t.armor} armor`),
      h('p', {}, h('b', {}, t.power + ': '), t.text));
  }
  if (d.kind === 'gem') {
    const p = me();
    return h('div', {}, h('h3', {}, 'Gem'), h('p', {}, `Give a Pokémon +${1 + p.gemBonus[0]}/+${1 + p.gemBonus[1]}. Timburr gets an extra +1/+1; Conkeldurr doubles Gems on Fighting Pokémon.`));
  }
  if (d.kind === 'item') {
    const i = item(d.name);
    return h('div', {}, h('h3', {}, i.name), h('div', { class: 'muted' }, `${i.kind === 'Type' ? `${i.type} item` : `${i.kind} item`} · Badge ${i.badge} · ${i.cost} gold`),
      h('p', { html: richText(i.text) }),
      i.kind === 'Evolution' ? h('p', { class: 'muted' }, 'Used automatically when you own 2 copies of a Pokémon that uses it.') : null);
  }
  const name = d.kind === 'unit' ? d.unit.card : d.name;
  const c = card(name);
  const u = d.kind === 'unit' ? d.unit : null;
  const shiny = u?.shiny;
  const tr = CARD_FX[name]?.training;
  const extraKw = u ? u.kw.filter(k => !(CARD_FX[name]?.kw ?? []).includes(k)) : [];
  return h('div', {},
    h('h3', {}, (shiny ? '✨ Shiny ' : '') + c.name),
    h('div', { class: 'detail-row' }, typeChips(c.types), h('span', { class: 'muted' }, c.special ? 'Special form' : `Badge ${c.badge}`)),
    h('div', { class: 'detail-stats' }, u ? `${u.atk}/${u.hp}` : `${c.atk + (d.kind === 'card' ? d.bonus?.[0] ?? 0 : 0)}/${c.hp + (d.kind === 'card' ? d.bonus?.[1] ?? 0 : 0)}`, h('span', { class: 'muted' }, ` (base ${shiny ? `${c.atk * 2}/${c.hp * 2}` : `${c.atk}/${c.hp}`})`)),
    h('p', { html: richText(c.text) }),
    shiny ? h('p', { class: 'muted' }, 'Shiny: its effects are twice as strong (Recoil and Training goals are not doubled).') : null,
    u && u.nextCombatAtk ? h('p', {}, `+${u.nextCombatAtk} Atk next combat (X Attack).`) : null,
    extraKw.length ? h('p', {}, h('b', {}, 'Gained: '), extraKw.map(k => KEYWORD_NAMES[k]).join(', ')) : null,
    u?.taught.length ? h('p', {}, h('b', {}, 'Taught: '), u.taught.map(t => TAUGHT_TEXT[t]).join(' ')) : null,
    tr ? h('p', {}, h('b', {}, 'Training: '), u?.done[tr.key] ? 'complete' : `${Math.min(u?.prog[tr.key] ?? 0, tr.goal)}/${tr.goal} (${tr.label})`) : null,
    h('ul', { class: 'evo' }, evoLines(name).map(l => h('li', {}, l))),
  );
}

function renderDetail() {
  const el = document.getElementById('detail');
  if (!el) return;
  el.replaceChildren(ui.detail ? detailBody(ui.detail) : h('div', { class: 'muted' }, 'Hover a card to read it.'));
}

// ───────────────────────── play flows ─────────────────────────
function probeUnit(): Unit {
  return { uid: -1, card: 'Magikarp', atk: 0, hp: 0, shiny: false, kw: [], taught: [], copies: {}, prog: {}, done: {}, nextCombatAtk: 0 };
}

function startPlay(handIdx: number, pos?: number) {
  const p = me();
  const hc = p.hand[handIdx];
  if (!hc) return;
  ui.selected = null;
  const others = p.hand.length > 1;
  if (hc.kind === 'unit') {
    if (p.board.length >= RULES.boardSize) return toast('Board is full (7). Sell a Pokémon first.');
    const fx = CARD_FX[hc.unit.card];
    const ctx = g().ctx(p, hc.unit, 1);
    const valid = (u: Unit) => !!fx?.target && fx.target(ctx, u);
    const steps: Step[] = [];
    if (fx?.discard1 && others) steps.push('discard');
    if (fx?.target && p.board.some(valid)) steps.push('target');
    if (fx?.absorb && p.shop.some(Boolean)) steps.push('shop');
    return runFlow({ kind: 'unit', handIdx, args: { pos }, steps, label: hc.unit.card, valid });
  }
  if (hc.kind === 'gem') {
    if (!p.board.length) return toast('Play a Pokémon first.');
    return runFlow({ kind: 'gem', handIdx, args: {}, steps: ['target'], label: 'Gem', valid: () => true });
  }
  const d = item(hc.item);
  if (d.kind === 'Evolution') return toast('Evolution items work automatically: own 2 copies of a Pokémon that uses it.');
  const fx = ITEM_FX[hc.item];
  const ctx = g().ctx(p, probeUnit(), 1);
  const valid = (u: Unit) => !!fx.target && fx.target(ctx, u);
  const steps: Step[] = [];
  if (fx.discard1) { if (!others) return toast(`${hc.item} needs another card in your hand to discard.`); steps.push('discard'); }
  if (fx.target) { if (!p.board.some(valid)) return toast(`No valid target for ${hc.item}.`); steps.push('target'); }
  runFlow({ kind: 'item', handIdx, args: {}, steps, label: hc.item, valid });
}

function runFlow(f: Flow) {
  if (!f.steps.length) return finishFlow(f);
  ui.flow = f;
  render();
}

function finishFlow(f: Flow) {
  ui.flow = null;
  if (f.kind === 'power') return act(g().usePower(0, f.args.target));
  act(g().play(0, f.handIdx, f.args));
}

function flowPick(kind: Step, value: number | null) {
  const f = ui.flow;
  if (!f || f.steps[0] !== kind) return;
  if (kind === 'discard') f.args.discard = value === null ? null : value > f.handIdx ? value - 1 : value;
  if (kind === 'target' && value !== null) f.args.target = value;
  if (kind === 'shop' && value !== null) f.args.shopSlot = value;
  f.steps.shift();
  if (!f.steps.length) finishFlow(f); else render();
}

function flowBanner(): HTMLElement | null {
  const f = ui.flow;
  if (!f) return null;
  const step = f.steps[0];
  const text = step === 'discard' ? `${f.label}: click a card in your hand to discard it, or skip (no effect).`
    : step === 'target' ? `${f.label}: choose a Pokémon on your board.`
      : `${f.label}: choose a Pokémon in the shop to Absorb.`;
  return h('div', { class: 'flow-banner' }, text,
    step === 'discard' ? h('button', { onclick: () => flowPick('discard', null) }, 'Don\'t discard') : null,
    step === 'shop' ? h('button', { onclick: () => { f.steps.shift(); if (!f.steps.length) finishFlow(f); else render(); } }, 'Best one for me') : null,
    h('button', { class: 'ghost', onclick: () => { ui.flow = null; render(); } }, 'Cancel'));
}

// ───────────────────────── drag and drop ─────────────────────────
type DragData = { from: 'hand'; idx: number } | { from: 'board'; idx: number } | { from: 'shop'; idx: number };
let drag: DragData | null = null;
function draggable(d: DragData) {
  return {
    draggable: 'true',
    ondragstart: (e: DragEvent) => { drag = d; e.dataTransfer?.setData('text/plain', 'x'); (e.target as HTMLElement).classList.add('dragging'); },
    ondragend: () => { drag = null; document.querySelectorAll('.drop-hot').forEach(x => x.classList.remove('drop-hot')); },
  };
}
function dropZone(onDrop: (d: DragData) => void, accept: (d: DragData) => boolean) {
  return {
    ondragover: (e: DragEvent) => { if (drag && accept(drag)) { e.preventDefault(); (e.currentTarget as HTMLElement).classList.add('drop-hot'); } },
    ondragleave: (e: DragEvent) => (e.currentTarget as HTMLElement).classList.remove('drop-hot'),
    ondrop: (e: DragEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).classList.remove('drop-hot'); const d = drag; drag = null; if (d && accept(d)) onDrop(d); },
  };
}

function dropOnBoard(pos: number) {
  return (d: DragData) => {
    const p = me();
    if (d.from === 'board') return act(g().move(0, d.idx, pos > d.idx ? pos - 1 : pos));
    if (d.from === 'hand') return startPlay(d.idx, pos);
    if (d.from === 'shop') {
      const r = g().buy(0, d.idx);
      if (!r.ok) return act(r);
      const hi = p.hand.length - 1;
      if (p.hand[hi]?.kind === 'unit' && p.board.length < RULES.boardSize) return startPlay(hi, pos);
      render();
    }
  };
}

// ───────────────────────── screens ─────────────────────────
function titleScreen() {
  return h('div', { class: 'screen title' },
    h('div', { class: 'logo' }, h('span', {}, 'Pokémon'), ' Auto Battler'),
    h('p', { class: 'tag' }, 'A fan-made, non-commercial prototype in the style of Hearthstone Battlegrounds.'),
    h('div', { class: 'panel narrow' },
      h('label', {}, 'Your name ', h('input', { value: ui.name, oninput: (e: Event) => { ui.name = (e.target as HTMLInputElement).value; localStorage.setItem('pkm-name', ui.name); } })),
      h('label', {}, 'Seed ', h('input', { value: ui.seed, type: 'number', oninput: (e: Event) => { ui.seed = +(e.target as HTMLInputElement).value; } })),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.timerOn, onchange: (e: Event) => { ui.timerOn = (e.target as HTMLInputElement).checked; localStorage.setItem('pkm-timer', ui.timerOn ? 'on' : 'off'); } }), ' Turn timer (45s, +5s a turn, max 90s)'),
      h('button', { class: 'big', onclick: newGame }, 'Start a game'),
    ),
    h('div', { class: 'panel narrow rules' },
      h('h3', {}, 'How to play'),
      h('ul', {},
        h('li', {}, 'Buy Pokémon (3 gold) from the shop. They go to your hand; drag or click them onto your board (7 slots).'),
        h('li', {}, 'Three copies of the same Pokémon evolve, with a Discover from one badge higher. Two copies plus the right stone evolve too.'),
        h('li', {}, 'Earn Gym Badges to unlock stronger Pokémon. A badge gets 1 gold cheaper each turn.'),
        h('li', {}, 'Combat is automatic. Type weakness doubles attack damage: Fire → Grass → Water → Fire, Psychic → Fighting → Dark → Psychic.'),
        h('li', {}, 'Drag a board Pokémon to reorder it, or onto the shop to sell it (1 gold). Hover any card to read it.'),
      )),
    h('p', { class: 'legal' }, 'Pokémon and all related names and sprites belong to Nintendo, Game Freak and The Pokémon Company. Sprites load from the PokeAPI sprite repository. This project has no monetization of any kind.'),
  );
}

function newGame() {
  ui.game = new Game({ seed: ui.seed, humans: 1, humanName: ui.name || 'You', record: 'human' });
  for (const p of g().players) if (!p.human) aiPickTrainer(g(), p.id);
  ui.view = 'trainer';
  render();
}

function trainerScreen() {
  const offers = g().offers[0];
  return h('div', { class: 'screen' },
    h('h2', {}, 'Choose your trainer'),
    h('div', { class: 'trainers' }, offers.map(n => {
      const t = trainer(n);
      return h('div', { class: `trainer-card ${t.type ? `tb-${t.type}` : 'tb-Normal'}`, onclick: () => { g().pickTrainer(0, n); ui.view = 'recruit'; startTimer(); render(); } },
        h('div', { class: 'avatar' }, n[0]),
        h('h3', {}, n),
        h('div', { class: 'muted' }, `${t.type ?? 'Neutral'} · ${t.armor} armor`),
        h('div', { class: 'power-name' }, t.power, h('span', { class: 'muted' }, t.kind === 'active' ? ` · ${t.cost} gold` : t.kind === 'passive' ? ' · passive' : ' · start of game')),
        h('p', {}, t.text));
    })),
  );
}

function startTimer() { ui.timerEnd = Date.now() + RULES.timer(g().turn) * 1000; }

function lobby() {
  const ps = [...g().players].sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0) || b.hp + b.armor - (a.hp + a.armor));
  const last = new Map<number, string>();
  for (const pr of g().lastPairings) {
    const name = (id: number | 'ghost') => (id === 'ghost' ? 'ghost' : g().players[id].name);
    const res = pr.result.winner === null ? 'draw' : pr.result.winner === 0 ? `beat ${name(pr.b)}` : `lost to ${name(pr.b)}`;
    last.set(pr.a, res);
    if (pr.b !== 'ghost') last.set(pr.b, pr.result.winner === null ? 'draw' : pr.result.winner === 1 ? `beat ${name(pr.a)}` : `lost to ${name(pr.a)}`);
  }
  return h('div', { class: 'lobby' }, h('h4', {}, 'Lobby'),
    ps.map(p => h('div', {
      class: `lobby-row ${p.alive ? '' : 'dead'} ${p.human ? 'me' : ''}`,
      onclick: () => { ui.peek = p.id; render(); },
      onmouseenter: () => { ui.detail = { kind: 'trainer', name: p.trainer }; renderDetail(); },
    },
    h('div', { class: 'lobby-name' }, p.alive ? '' : '☠ ', p.name),
    h('div', { class: 'lobby-meta' }, `${p.trainer} · B${p.badge}`),
    h('div', { class: 'hpbar' }, h('div', { class: 'hpfill', style: { width: `${Math.max(0, p.hp) / RULES.startHp * 100}%` } }), h('span', {}, `${Math.max(0, p.hp)}${p.armor ? ` +${p.armor}` : ''}`)),
    last.has(p.id) ? h('div', { class: 'lobby-last' }, last.get(p.id)!) : null)),
  );
}

function peekModal() {
  if (ui.peek === null) return null;
  const p = g().players[ui.peek];
  return h('div', { class: 'modal-back', onclick: () => { ui.peek = null; render(); } },
    h('div', { class: 'modal', onclick: (e: Event) => e.stopPropagation() },
      h('h3', {}, `${p.name} — ${p.trainer}, Badge ${p.badge}`),
      h('div', { class: 'row' }, p.board.length ? p.board.map(u => unitCard(u, 'board')) : h('div', { class: 'muted' }, 'Empty board')),
      h('button', { onclick: () => { ui.peek = null; render(); } }, 'Close')));
}

function pendingModal(p: Player) {
  const pd = p.pending[0];
  if (!pd) return null;
  if (pd.kind === 'discard') {
    return h('div', { class: 'modal-back' }, h('div', { class: 'modal' },
      h('h3', {}, pd.title),
      h('div', { class: 'row' }, p.hand.map((hc, i) => handCardEl(hc, i, { onclick: () => act(g().choose(0, i)) }, 'pickable'))),
      h('button', { onclick: () => act(g().choose(0, null)) }, 'Don\'t discard')));
  }
  const opts = pd.options.map((n, i) => {
    const click = { onclick: () => act(g().choose(0, i)) };
    if (pd.kind === 'discover' && pd.what === 'item') return itemCard(n, 'pickable', click);
    const c = card(n);
    const bonus = pd.kind === 'discover' && pd.bonus ? pd.bonus : [0, 0];
    return pokemonCard({ name: n, atk: c.atk + bonus[0], hp: c.hp + bonus[1], cls: 'pickable', props: click, detail: { kind: 'card', name: n } });
  });
  return h('div', { class: 'modal-back' }, h('div', { class: 'modal' }, h('h3', {}, pd.title), h('div', { class: 'row' }, opts)));
}

function handCardEl(hc: HandCard, i: number, props: Record<string, unknown>, cls = '') {
  if (hc.kind === 'unit') return unitCard(hc.unit, 'hand', props, cls);
  if (hc.kind === 'gem') return gemCard(cls, props);
  return itemCard(hc.item, cls, props);
}

function recruitScreen() {
  const game = g(), p = me();
  const f = ui.flow;
  const step = f?.steps[0];
  const power = trainer(p.trainer);
  const pinfo = game.powerInfo(p);
  const frozen = game.isFrozen(p);

  // Top bar
  const top = h('div', { class: 'topbar' },
    h('div', { class: 'stat' }, h('span', { class: 'lbl' }, 'Turn'), game.turn),
    h('div', { class: 'stat gold' }, h('span', { class: 'lbl' }, 'Gold'), `${p.gold}`, h('span', { class: 'muted' }, ` / ${Math.min(RULES.goldCap, RULES.startGold + game.turn - 1)}`)),
    h('div', { class: 'stat' }, h('span', { class: 'lbl' }, 'HP'), `${p.hp}`, p.armor ? h('span', { class: 'armor' }, ` +${p.armor}🛡` ) : null),
    h('div', { class: 'stat' }, h('span', { class: 'lbl' }, 'Badge'), `${p.badge}`),
    h('button', { class: 'act', disabled: p.badge >= 6 || p.gold < p.badgeCost, onclick: () => act(game.buyBadge(0)) }, p.badge >= 6 ? 'Top badge' : `Earn Badge ${p.badge + 1} · ${p.badgeCost}g`),
    h('button', { class: 'act', onclick: () => act(game.reroll(0)), title: p.board.some(u => u.card === 'Vulpix') && !p.turn.vulpix ? 'Vulpix: this reroll costs Recoil 1 instead of gold' : '' },
      p.board.some(u => u.card === 'Vulpix') && !p.turn.vulpix ? 'Reroll · Recoil 1' : 'Reroll · 1g'),
    h('button', { class: `act ${frozen ? 'on' : ''}`, onclick: () => act(game.freeze(0)) }, frozen ? '❄ Frozen' : 'Freeze'),
    h('button', {
      class: 'act power', disabled: !pinfo.usable, title: `${power.power}: ${power.text}${pinfo.reason ? ` (${pinfo.reason})` : ''}`,
      onmouseenter: () => { ui.detail = { kind: 'trainer', name: p.trainer }; renderDetail(); },
      onclick: () => {
        if (!pinfo.needsTarget) return act(game.usePower(0));
        const valid = (u: Unit) => p.trainer !== 'Erika' || card(u.card).types.includes('Grass');
        runFlow({ kind: 'power', handIdx: -1, args: {}, steps: ['target'], label: power.power, valid });
      },
    }, power.kind === 'active' ? `${power.power} · ${power.cost}g` : power.power),
    h('div', { class: 'spacer' }),
    ui.timerOn ? h('div', { class: 'timer', id: 'timer' }, '') : null,
    h('button', { class: 'end', onclick: endTurn }, 'End turn ▶'),
  );

  const shopZone = dropZone(d => { if (d.from === 'board') act(game.sell(0, p.board[d.idx].uid)); }, d => d.from === 'board');
  const shop = h('div', { class: `shop ${frozen ? 'frozen' : ''}`, ...shopZone },
    h('div', { class: 'zone-label' }, 'Shop', h('span', { class: 'muted' }, ' · drag a Pokémon here to sell it')),
    h('div', { class: 'row' },
      p.shop.map((s, i) => s
        ? pokemonCard({
          name: s.card, atk: card(s.card).atk + s.atk, hp: card(s.card).hp + s.hp,
          cls: `${step === 'shop' ? 'pickable' : ''} ${s.frozen ? 'iced' : ''}`,
          detail: { kind: 'card', name: s.card, bonus: [s.atk, s.hp] },
          extra: h('div', { class: 'cost' }, `${game.buyCost(p, s)}g`),
          props: { ...(step ? {} : draggable({ from: 'shop', idx: i })), onclick: () => (step === 'shop' ? flowPick('shop', i) : act(game.buy(0, i))) },
        })
        : h('div', { class: 'card empty' })),
      h('div', { class: 'divider' }),
      p.itemShop.map((s, i) => s ? itemCard(s.item, s.frozen ? 'iced' : '', { onclick: () => !step && act(game.buyItem(0, i)) }) : h('div', { class: 'card empty item' })),
    ));

  const boardSlots: HTMLElement[] = [];
  const slot = (pos: number) => h('div', { class: 'slot', ...dropZone(dropOnBoard(pos), d => d.from !== 'board' || true) });
  boardSlots.push(slot(0));
  p.board.forEach((u, i) => {
    const valid = step === 'target' && f!.valid(u);
    const props = {
      ...(step ? {} : draggable({ from: 'board', idx: i })),
      ...dropZone(dropOnBoard(i), () => true),
      onclick: () => {
        if (step === 'target') { if (valid) flowPick('target', u.uid); return; }
        ui.selected = ui.selected === u.uid ? null : u.uid; render();
      },
    };
    boardSlots.push(unitCard(u, 'board', props, `${valid ? 'pickable' : step === 'target' ? 'dim' : ''} ${ui.selected === u.uid ? 'selected' : ''}`));
    boardSlots.push(slot(i + 1));
  });
  const sel = p.board.find(u => u.uid === ui.selected);
  const board = h('div', { class: 'board', ...dropZone(dropOnBoard(p.board.length), () => true) },
    h('div', { class: 'zone-label' }, `Board ${p.board.length}/${RULES.boardSize}`,
      sel ? h('span', {}, ' · ', h('button', { class: 'small', onclick: () => { ui.selected = null; act(game.sell(0, sel.uid)); } }, `Sell ${sel.card} (+1g)`),
        h('button', { class: 'small ghost', onclick: () => { const i = p.board.indexOf(sel); act(game.move(0, i, i - 1)); } }, '◀'),
        h('button', { class: 'small ghost', onclick: () => { const i = p.board.indexOf(sel); act(game.move(0, i, i + 1)); } }, '▶')) : null),
    h('div', { class: 'row board-row' }, boardSlots));

  const hand = h('div', { class: 'hand' },
    h('div', { class: 'zone-label' }, `Hand ${p.hand.length}/${RULES.handSize}`, h('span', { class: 'muted' }, ' · click or drag to play')),
    h('div', { class: 'row' }, p.hand.map((hc, i) => {
      const isActive = f && f.handIdx === i && f.kind !== 'power';
      const discardable = step === 'discard' && !isActive;
      return handCardEl(hc, i, {
        ...(step ? {} : draggable({ from: 'hand', idx: i })),
        onclick: () => { if (step === 'discard') { if (discardable) flowPick('discard', i); return; } if (!step) startPlay(i); },
      }, `${isActive ? 'active' : ''} ${discardable ? 'pickable' : step ? 'dim' : ''}`);
    })));

  const side = h('div', { class: 'side' },
    h('div', { class: 'detail', id: 'detail' }),
    h('div', { class: 'log' }, h('h4', {}, 'Log'), [...p.log].slice(-12).reverse().map(l => h('div', {}, l))));

  return h('div', { class: 'recruit' }, top,
    h('div', { class: 'main' }, lobby(), h('div', { class: 'center' }, flowBanner(), shop, board, hand), side),
    pendingModal(p), peekModal());
}

// ───────────────────────── combat viewer ─────────────────────────
function endTurn() {
  if (me().pending.length) return toast('Make your choice first.');
  ui.flow = null; ui.selected = null;
  const pairings = g().endTurn(aiTurn);
  ui.pairings = pairings;
  ui.mine = pairings.find(pr => pr.a === 0 || pr.b === 0) ?? null;
  if (ui.mine && ui.mine.result.frames.length) {
    ui.view = 'combat'; ui.frame = 0; playCombat();
  } else afterCombat();
  render();
}

function playCombat() {
  stopCombat();
  const tick = () => {
    const frames = ui.mine!.result.frames;
    if (ui.frame < frames.length - 1) { ui.frame++; render(); ui.playing = window.setTimeout(tick, frameDelay(frames[ui.frame])); }
    else { ui.playing = null; render(); }
  };
  ui.playing = window.setTimeout(tick, 600 / ui.speed);
}
function frameDelay(f: CombatFrame) {
  const base = f.ev.t === 'attack' ? 520 : f.ev.t === 'faint' ? 420 : f.ev.t === 'damage' ? 260 : 300;
  return base / ui.speed;
}
function stopCombat() { if (ui.playing !== null) { clearTimeout(ui.playing); ui.playing = null; } }

function afterCombat() {
  stopCombat();
  const game = g();
  if (!me().alive || game.phase === 'over') { ui.view = 'over'; render(); return; }
  ui.view = 'recruit';
  startTimer();
  render();
}

function combatScreen() {
  const pr = ui.mine!;
  const frames = pr.result.frames;
  const fr = frames[Math.min(ui.frame, frames.length - 1)];
  const mySide = pr.a === 0 ? 0 : 1;
  const foeSide = 1 - mySide;
  const foeId = mySide === 0 ? pr.b : pr.a;
  const foe = foeId === 'ghost' ? null : g().players[foeId];
  const foeName = foe ? foe.name : g().ghost?.name ?? 'Ghost';
  const ev = fr.ev;
  const cls = (uid: number) => {
    const c: string[] = [];
    if (ev.t === 'attack' && ev.from === uid) c.push('attacking');
    if (ev.t === 'attack' && ev.to === uid) c.push('targeted');
    if (ev.t === 'damage' && ev.uid === uid) c.push('hit');
    if (ev.t === 'shield' && ev.uid === uid) c.push('blocked');
    if (ev.t === 'revive' && ev.uid === uid) c.push('revived');
    if (ev.t === 'trigger' && ev.uid === uid) c.push('triggering');
    return c.join(' ');
  };
  const row = (s: number) => h('div', { class: 'row combat-row' }, fr.boards[s].map(u => {
    const el = pokemonCard({ name: u.card, atk: u.atk, hp: Math.max(0, u.hp), shiny: u.shiny, kw: u.kw, cls: cls(u.uid), detail: { kind: 'card', name: u.card } });
    if (ev.t === 'damage' && ev.uid === u.uid) el.append(h('div', { class: 'dmg' }, `-${ev.amount}`));
    return el;
  }));
  const done = ui.frame >= frames.length - 1;
  const won = pr.result.winner === mySide, lost = pr.result.winner === foeSide;
  const others = ui.pairings.filter(x => x !== pr).map(x => {
    const n = (id: number | 'ghost') => (id === 'ghost' ? 'Ghost' : g().players[id].name);
    return h('div', {}, x.result.winner === null ? `${n(x.a)} and ${n(x.b)} drew` : x.result.winner === 0 ? `${n(x.a)} beat ${n(x.b)} (${x.damage})` : `${n(x.b)} beat ${n(x.a)} (${x.damage})`);
  });
  return h('div', { class: 'screen combat' },
    h('div', { class: 'combat-head' }, h('b', {}, foeName), h('span', { class: 'muted' }, ` · ${foe ? `${foe.trainer} · Badge ${foe.badge}` : `Badge ${g().ghost?.badge ?? ''}`}`)),
    row(foeSide),
    h('div', { class: 'combat-text' }, fr.text),
    row(mySide),
    h('div', { class: 'combat-head' }, h('b', {}, me().name)),
    h('div', { class: 'combat-controls' },
      [1, 2, 4].map(s => h('button', { class: `small ${ui.speed === s ? 'on' : ''}`, onclick: () => { ui.speed = s; if (ui.playing !== null) playCombat(); render(); } }, `×${s}`)),
      done ? null : h('button', { class: 'small', onclick: () => { stopCombat(); ui.frame = frames.length - 1; render(); } }, 'Skip'),
    ),
    done ? h('div', { class: `result ${won ? 'win' : lost ? 'lose' : 'draw'}` },
      won ? `Victory! You deal ${pr.damage} damage.` : lost ? `Defeat. You take ${pr.damage} damage.` : 'Draw. No damage.',
      h('div', { class: 'others' }, others),
      h('button', { class: 'big', onclick: afterCombat }, 'Continue')) : null,
    h('div', { class: 'detail floating', id: 'detail' }),
  );
}

// ───────────────────────── game over ─────────────────────────
function overScreen() {
  const game = g();
  const p = me();
  const finished = game.phase === 'over';
  const standings = [...game.players].sort((a, b) => (a.placement || 99) - (b.placement || 99));
  return h('div', { class: 'screen over' },
    h('h1', {}, p.placement === 1 ? '🏆 You are the champion!' : `You finished #${p.placement}`),
    h('p', { class: 'muted' }, `Trainer ${p.trainer} · Badge ${p.badge} · ${game.turn} turns · seed ${ui.seed}`),
    h('div', { class: 'row' }, p.board.map(u => unitCard(u, 'board'))),
    h('h3', {}, finished ? 'Final standings' : 'Standings so far'),
    h('ol', { class: 'standings' }, standings.map(x => h('li', { class: x.human ? 'me' : '' }, `${x.name} (${x.trainer})${x.alive && !finished ? ' — still playing' : ''}`))),
    !finished ? h('button', { onclick: () => { for (let i = 0; i < 60 && game.phase === 'recruit'; i++) game.endTurn(aiTurn); render(); } }, 'Simulate the rest') : null,
    h('button', { class: 'big', onclick: () => { ui.seed = Math.floor(Math.random() * 1e9); ui.view = 'title'; render(); } }, 'New game'),
  );
}

// ───────────────────────── render loop ─────────────────────────
function render() {
  let view: HTMLElement;
  switch (ui.view) {
    case 'title': view = titleScreen(); break;
    case 'trainer': view = trainerScreen(); break;
    case 'recruit': view = recruitScreen(); break;
    case 'combat': view = combatScreen(); break;
    default: view = overScreen();
  }
  app.replaceChildren(view, ui.toast ? h('div', { class: 'toast' }, ui.toast) : '');
  renderDetail();
  updateTimer();
}

function updateTimer() {
  const el = document.getElementById('timer');
  if (!el || ui.view !== 'recruit') return;
  const left = Math.max(0, Math.ceil((ui.timerEnd - Date.now()) / 1000));
  el.textContent = `⏱ ${left}s`;
  el.classList.toggle('low', left <= 10);
}

setInterval(() => {
  if (ui.view !== 'recruit' || !ui.timerOn || !ui.game) return;
  updateTimer();
  if (Date.now() >= ui.timerEnd) {
    while (me().pending.length) g().choose(0, me().pending[0].kind === 'discard' ? null : 0);
    endTurn();
  }
}, 250);

document.addEventListener('keydown', e => {
  if (ui.view === 'recruit' && !(e.target instanceof HTMLInputElement)) {
    if (e.key === 'r') act(g().reroll(0));
    if (e.key === 'f') act(g().freeze(0));
    if (e.key === 'Escape') { ui.flow = null; ui.selected = null; ui.peek = null; render(); }
  }
});

loadSpriteManifest().finally(render);

// Dev builds only: expose state for debugging and browser tests.
if (import.meta.env.DEV) Object.assign(window, { pkm: { ui, render } });
