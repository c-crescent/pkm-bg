/**
 * Edge effects: lasting combat effects drawn onto the edges of a card, so they read at a glance.
 * Each has its own place, so they can all show at once:
 *   Taunt: a steel shield behind the card · Stalwart: a golden bubble around it
 *   Sturdy: spirit flames on the top corners · Double Hit: gusts on the sides · Spread: blades on the sides
 *   Toxic, Aftermath, Charge and the other triggers: an emblem each on the bottom edge
 */
import { card } from '../core/data';
import type { TriggerKind } from '../core/effects';
import { hasTrigger, textsOf } from '../core/units';
import { KEYWORD_NAMES, type Keyword, type Magnet, type Taught } from '../core/types';

export type Edge = 'taunt' | 'revive' | 'doubleAttack' | 'shield';
export type Emblem = 'poisonous' | 'aftermath' | 'strike' | 'trigger';

/** These share one emblem. The card's text says which it is. */
const MISC: TriggerKind[] = ['prankster', 'rest', 'moxie', 'retaliate', 'runaway', 'anticipation'];
/**
 * So do cards that react to something without a keyword for it, like Absol and Persian. Cards that make other
 * effects trigger again (Oranguru, Ditto) get no emblem and no animation: what they repeat is what shows.
 */
const REACTS = /(^|\. )(Whenever|After (you|every|a|another)|The first time (you|this)|Once per turn)\b/;

// Card units: the card is 100 wide and 135 tall, and the drawing reaches 16 past every side.
const frame = (body: string) => `<svg viewBox="-16 -16 132 167.1" aria-hidden="true">${body}</svg>`;
/** The same drawing on the left and, mirrored, on the right. */
const bothSides = (body: string) => frame(`${body}<g transform="translate(100 0) scale(-1 1)">${body}</g>`);
const INK = 'stroke="#10131c" stroke-linejoin="round" stroke-linecap="round"';

// The hole is the card itself, so the shield looks like it sits behind.
const HOLE = 'M10,0 H90 Q100,0 100,10 V125 Q100,135 90,135 H10 Q0,135 0,125 V10 Q0,0 10,0 Z';
const SHIELD = 'M-9,-11 Q20,-4 50,-9 Q80,-4 109,-11 Q104,30 105,66 Q106,106 105,128 Q103,141 86,143 Q62,145 50,151 Q38,145 14,143 Q-3,141 -5,128 Q-6,106 -5,66 Q-4,30 -9,-11 Z';
const FLAME = 'M0,46 C-9,38 -5,28 -11,18 C-6,19 -5,13 -9,1 C-4,3 -3,-4 -4,-14 C3,-9 5,-5 10,-6 C13,-8 12,-12 15,-16 C18,-9 23,-5 33,0 H10 Q0,0 0,10 Z';

const EDGES: Record<Edge, string> = {
  taunt: frame(`<path class="ring" d="${SHIELD}" fill="none" stroke-width="5" stroke-linejoin="round"/>`
    + `<path class="plate" fill-rule="evenodd" d="${SHIELD} ${HOLE}"/>`
    + `<path d="M-6,-7 Q20,-1 50,-6 Q80,-1 106,-7" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>`
    + `<path d="M104,-5 Q101,30 103,66 Q104,106 103,127 Q101,138 85,140 Q62,142 50,148 Q38,142 15,140" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2.5"/>`
    + `<path d="${HOLE}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="2"/>`),
  revive: bothSides(`<path d="${FLAME}" fill="#8f6bff" ${INK} stroke-width="2.5" paint-order="stroke"/>`
    + `<path d="M0,36 C-5,30 -2,24 -6,15 C-3,14 -3,8 -5,3 C0,3 0,-2 0,-7 C5,-3 9,-2 14,-7 C16,-3 20,-1 26,0 H10 Q0,0 0,10 Z" fill="#dccfff"/>`),
  doubleAttack: bothSides(['M16,50 H-2 C-13,50 -14,62 -5,62 C1,62 1,55 -4,56', 'M20,68 H2 C-15,68 -15,83 -5,83 C2,83 2,75 -4,76'].map(d =>
    `<path d="${d}" fill="none" ${INK} stroke-width="7.5"/><path d="${d}" fill="none" stroke="#c9f6ff" stroke-width="3.8" stroke-linecap="round"/>`).join('')),
  shield: '',
};

/** What the bubble leaves as it bursts: drops around its edge, each flying straight out. */
const DROPS = Array.from({ length: 14 }, (_, i) => {
  const a = i * Math.PI / 7 + .2, dx = Math.cos(a), dy = Math.sin(a), out = 50 / Math.max(Math.abs(dx), Math.abs(dy));
  return `<i class="drop" style="--x:${(50 + dx * out).toFixed(1)}%;--y:${(50 + dy * out).toFixed(1)}%;--dx:${dx.toFixed(2)};--dy:${dy.toFixed(2)};--big:${i % 3 / 2}"></i>`;
}).join('');

const emblem = (body: string) => `<svg viewBox="-2 -2 52 52" aria-hidden="true">${body}</svg>`;
const solid = (d: string, fill: string) => `<path d="${d}" fill="${fill}" ${INK} stroke-width="7" paint-order="stroke"/>`;
const FLASK = 'M18,4 H30 V9 H28 V17 C37,20 41,26 41,32 C41,41 34,45 24,45 C14,45 7,41 7,32 C7,26 11,20 20,17 V9 H18 Z';

const EMBLEMS: Record<Emblem, string> = {
  poisonous: emblem(solid(FLASK, '#e9d8f7') + `<path d="M9,27 Q16,23 24,27 T39,27 Q41,30 41,32 C41,41 34,45 24,45 C14,45 7,41 7,32 Q7,30 9,27 Z" fill="#a92be0"/>`
    + '<circle cx="18" cy="35" r="3.2" fill="#e7a8ff"/><circle cx="28" cy="38" r="2.2" fill="#e7a8ff"/><circle cx="31" cy="32" r="2" fill="#e7a8ff"/><path d="M18,4 H30 V9 H18 Z" fill="#b5793c"/>'),
  aftermath: emblem(solid('M24,4 C12,4 5,12 5,22 C5,28 8,32 12,34 V41 Q12,44 15,44 H33 Q36,44 36,41 V34 C40,32 43,28 43,22 C43,12 36,4 24,4 Z', '#f1ead6')
    + '<g fill="#1b1622"><circle cx="16" cy="23" r="5.6"/><circle cx="32" cy="23" r="5.6"/><path d="M24,28 L27,34 H21 Z"/></g><path d="M20,38 V44 M24,38 V44 M28,38 V44" stroke="#1b1622" stroke-width="2"/>'),
  strike: emblem(solid('M13,34 C4,27 5,8 21,5 C35,3 44,10 43,21 C42,29 38,32 35,34 V45 H13 Z', '#e8352c')
    + '<path d="M13,36 H35 V45 H13 Z" fill="#f6eedb"/><path d="M42,20 C36,27 27,27 21,21" fill="none" stroke="#7d0f12" stroke-width="3.2" stroke-linecap="round"/><path d="M12,17 C13,12 17,9 22,9" fill="none" stroke="#ffb3a6" stroke-width="3.2" stroke-linecap="round"/>'),
  trigger: emblem(solid('M30,1 L8,27 H21 L15,47 L40,19 H27 Z', '#ffd21f') + '<path d="M28,6 L13,24.5 H19 Z" fill="#fff6b8"/>'),
};

const NAMES: Record<Edge | Emblem, string> = { ...KEYWORD_NAMES, aftermath: 'Aftermath', strike: 'Charge', trigger: 'Trigger' };

function layer(kind: Edge | Emblem, cls: string, svg: string): HTMLElement {
  const el = document.createElement('div');
  el.className = `${cls} e-${kind}`;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', NAMES[kind]);
  el.innerHTML = svg;
  return el;
}

/** What a drawn card shows on its edges. */
export const shownEdges = (el: HTMLElement) => [...el.querySelectorAll(':scope > .edge, :scope > .emblems > .emblem')].map(x => x.className.match(/\be-(\w+)/)![1] as Edge | Emblem);
/** Resilient: plates of stone that show only while an attack lands on it. */
export const stoneGuard = () => frame('<path d="M14,-12 H86 L112,16 V119 L86,147 H14 L-12,119 V16 Z M24,10 L10,24 V111 L24,125 H76 L90,111 V24 L76,10 Z" fill="#b98a58" fill-rule="evenodd" stroke="#2a1a10" stroke-width="3" stroke-linejoin="round"/>'
  + '<path d="M14,-12 H86 L76,10 H24 Z M-12,16 L14,-12 L24,10 L10,24 Z" fill="#f0cf9a"/><path d="M86,147 H14 L24,125 H76 Z M112,119 L86,147 L76,125 L90,111 Z" fill="#7c5433"/>'
  + '<path d="M14,-12 L24,10 M86,-12 L76,10 M112,16 L90,24 M112,119 L90,111 M86,147 L76,125 M14,147 L24,125 M-12,119 L10,111 M-12,16 L10,24" stroke="#2a1a10" stroke-width="2.5"/>');
/** The keywords with a drawing of their own that stays on the card. Spread has none, and Resilient shows only when attacked. */
export const isDrawn = (kw: string) => kw in EDGES || kw === 'poisonous';

/** Puts back a keyword the card no longer has, to play its way out (`going`). It takes itself away. */
export function drawGoing(el: HTMLElement, kind: Edge | Emblem, time: string) {
  const row = el.querySelector<HTMLElement>(':scope > .emblems');
  const isEdge = kind in EDGES, art = isEdge ? EDGES[kind as Edge] : EMBLEMS[kind as Emblem];
  const old = layer(kind, `${isEdge ? 'edge' : 'emblem'} going`, kind === 'taunt' ? art + art : kind === 'shield' ? DROPS : art); // The steel shield breaks in two, and the bubble into drops.
  old.setAttribute('aria-hidden', 'true');
  old.style.cssText = time;
  old.addEventListener('animationend', () => clearGoing(old));
  if (isEdge) { if (row) row.before(old); else el.append(old); return; }
  const into = row ?? document.createElement('div');
  if (!row) { into.className = 'emblems'; el.append(into); }
  into.prepend(old);
  into.style.setProperty('--e', String(into.children.length));
}
export function clearGoing(old: Element) {
  const row = old.parentElement;
  old.remove();
  if (!row?.classList.contains('emblems')) return;
  if (row.children.length) row.style.setProperty('--e', String(row.children.length)); else row.remove();
}

/** Everything lasting about this Pokémon, drawn back to front. */
export function edgeEffects(name: string, kws: Keyword[], taught: readonly Taught[] = [], magnets?: Magnet[]): HTMLElement[] {
  const has = (k: TriggerKind) => hasTrigger(name, taught, k, magnets);
  const out = (['taunt', 'revive', 'doubleAttack', 'shield'] as const).filter(k => kws.includes(k)).map(k => layer(k, 'edge', EDGES[k]));
  const emblems: Emblem[] = [];
  if (kws.includes('poisonous')) emblems.push('poisonous');
  if (has('aftermath')) emblems.push('aftermath');
  if (has('strike')) emblems.push('strike');
  if (MISC.some(has) || textsOf({ card: name, shiny: false, magnets }).some(t => REACTS.test(card(t.card).text))) emblems.push('trigger');
  if (emblems.length) {
    const row = document.createElement('div');
    row.className = 'emblems';
    row.style.setProperty('--e', String(emblems.length));
    row.append(...emblems.map(k => layer(k, 'emblem', EMBLEMS[k])));
    out.push(row);
  }
  return out;
}

const BY_NAME: Record<string, Edge | Emblem> = {
  ...Object.fromEntries((['taunt', 'revive', 'doubleAttack', 'shield', 'poisonous'] as const).map(k => [KEYWORD_NAMES[k], k])),
  Aftermath: 'aftermath', Charge: 'strike', Prankster: 'trigger', Rest: 'trigger', Moxie: 'trigger', Retaliate: 'trigger', Runaway: 'trigger',
};
/** The effect as it looks on a card, for the keyword's explanation: an emblem, or a tiny card wearing it. */
export function edgeIcon(keyword: string): HTMLElement | null {
  const kind = BY_NAME[keyword];
  if (!kind) return null;
  const el = document.createElement('span');
  if (kind in EMBLEMS) { el.className = 'edge-icon'; el.innerHTML = EMBLEMS[kind as Emblem]; } else {
    el.className = 'edge-icon mini';
    el.append(layer(kind, 'edge', EDGES[kind as Edge]));
  }
  el.setAttribute('aria-hidden', 'true');
  return el;
}
