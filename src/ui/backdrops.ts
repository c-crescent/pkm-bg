/**
 * Backdrops: the pattern that fills a card behind its art. Pokémon stand in a scene of their type; two types
 * split the card along a slanted seam, each with its own scene and color; spells float in a pattern. Each is drawn once, in white and
 * black only, so the card's --tc shows through, and every card picks its own from its type or kind.
 * A type without a scene here gets the plain glow. style.css (.bd) lays out the layers.
 */
import type { ItemDef, PType } from '../core/types';

const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
/** `n` copies of a path, turned around a point. */
const spin = (n: number, d: string, x: number, y: number, from = 0) => times(n, i => `<path d="${d}" transform="rotate(${i * 360 / n + from} ${x} ${y})"/>`);

// Card units: 100 wide and 135 tall.
export const SCENES: Partial<Record<PType, string>> = {
  /** Flames and embers. */
  Fire: '<g fill="#fff"><path opacity=".13" d="M0 135V92q9-6 7-22 12 9 13 24 9-12 5-32 17 14 16 36 8-7 8-19 12 12 10 26 10-12 6-34 17 14 16 38 8-7 7-18 12 10 12 24v20z"/><path opacity=".16" d="M0 135v-21q10-4 10-16 10 8 10 18 9-6 8-20 14 10 13 24 8-5 9-15 10 8 9 18 9-7 8-21 14 11 13 25 7-4 8-12 10 6 12 14v6z"/><g opacity=".6"><circle cx="16" cy="48" r="1.6"/><circle cx="84" cy="36" r="2"/><circle cx="74" cy="17" r="1.2"/><circle cx="28" cy="23" r="1.3"/><circle cx="91" cy="60" r="1.3"/></g></g>',
  /** Waves and bubbles. */
  Water: '<g fill="#fff"><path opacity=".13" d="M0 84q12-9 25 0t25 0 25 0 25 0v51H0z"/><path opacity=".15" d="M0 102q12 9 25 0t25 0 25 0 25 0v33H0z"/><path opacity=".17" d="M0 119q12-7 25 0t25 0 25 0 25 0v16H0z"/></g><g fill="none" stroke="#fff" opacity=".45" stroke-width="1.5"><circle cx="15" cy="56" r="5"/><circle cx="24" cy="38" r="2.6"/><circle cx="85" cy="44" r="6"/><circle cx="77" cy="24" r="3"/></g>',
  /** A meadow and drifting leaves. */
  Grass: '<g fill="#fff"><path opacity=".15" d="M0 135v-30q50-22 100 0v30z"/><path opacity=".17" d="M0 135v-14l5-16 5 15 6-21 5 20 7-13 5 15 8-18 5 17 8-14 5 15 8-19 6 18 6-14 6 15 7-19 8 19v14z"/><g opacity=".32"><path d="M10 50q2-16 18-18-1 17-18 18z"/><path d="M90 40q-15-2-16-17 15 2 16 17z"/><path d="M84 78q2-11 13-13-1 12-13 13z"/></g></g>',
  /** Ripples and twinkles. */
  Psychic: '<g fill="none" stroke="#fff"><circle cx="50" cy="58" r="22" opacity=".4" stroke-width="3"/><circle cx="50" cy="58" r="36" opacity=".28" stroke-width="3"/><circle cx="50" cy="58" r="51" opacity=".2" stroke-width="3"/><circle cx="50" cy="58" r="67" opacity=".13" stroke-width="3"/></g><g fill="#fff" opacity=".6"><path d="M16 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM85 88l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>',
  /** Impact rays over a dirt ring. */
  Fighting: `<g fill="#fff" opacity=".17">${spin(12, 'M50 60L46 -60H54z', 50, 60, 8)}</g><path fill="#000" opacity=".2" d="M0 135v-22l20 5 14-6 16 7 19-8 13 6 18-5v23z"/>`,
  /** A crescent moon over hills. */
  Dark: '<circle cx="74" cy="32" r="17" fill="#fff" opacity=".5"/><circle cx="67" cy="28" r="15" fill="#000" opacity=".4"/><path fill="#000" opacity=".32" d="M0 135V100l10-12 8 10 12-20 13 22 10-9 12 12 12-22 11 16 12-9v47z"/>',
  /** A round clearing with dots. */
  Normal: '<g fill="#fff"><circle cx="50" cy="58" r="42" opacity=".13"/><g opacity=".2"><circle cx="14" cy="22" r="5"/><circle cx="86" cy="22" r="5"/><circle cx="14" cy="96" r="5"/><circle cx="86" cy="96" r="5"/><circle cx="50" cy="8" r="5"/></g><path opacity=".15" d="M0 135v-22q50-14 100 0v22z"/></g>',
  /** Scales. */
  Dragon: `<g fill="none" stroke="#fff" stroke-width="2" opacity=".24">${times(7, r => times(6, i => `<path d="M${i * 20 - (r % 2 ? 10 : 0)} ${r * 20}q0 16 10 18 10-2 10-18"/>`))}</g>`,
  /** Mesas under a low sun. */
  Ground: '<circle cx="76" cy="34" r="13" fill="#fff" opacity=".35"/><path fill="#000" opacity=".2" d="M0 135V84h8l4-14h20l5 14h12l4 12h16l4-20h18l4 20h5v39z"/><g fill="#fff"><path opacity=".13" d="M0 135v-26q28-12 54 0t46-4v30z"/><path opacity=".15" d="M0 135v-12q22-8 48 0t52-2v14z"/></g>',
  /** Clouds and gusts. */
  Flying: '<g fill="#fff"><path opacity=".2" d="M58 44q0-9 9-9 3-8 12-7 7-6 14 1 9 0 9 9v6H58z"/><path opacity=".16" d="M-2 76q0-8 8-8 3-7 11-6 6-5 13 1 8 0 8 8v5H-2z"/><path opacity=".15" d="M0 135v-26q8-9 19-4 6-11 19-6 10-9 22-1 12-7 19 3 12-2 21 8v26z"/></g><g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".4"><path d="M6 30h36q8 0 8-7t-7-7-6 6"/><path d="M52 70h36q7 0 7 6t-6 6-6-5"/><path d="M60 96h26M10 94h20"/></g>',
  /** Riveted plates. */
  Steel: '<g fill="none" stroke="#fff" stroke-width="2" opacity=".22"><path d="M0 34H100M0 78H100M0 118H100M34 0V34M70 34V78M26 78V118M64 118V135"/></g><g fill="#fff" opacity=".3">' + times(8, i => `<circle cx="${[6, 28, 40, 64, 6, 94, 32, 58][i]}" cy="${[28, 28, 40, 40, 72, 84, 112, 124][i]}" r="2"/>`) + '</g><path fill="#fff" opacity=".1" d="M0 0L100 0 100 20 0 60z"/>',
  /** Honeycomb. */
  Bug: `<g fill="none" stroke="#fff" stroke-width="2" opacity=".22">${times(8, r => times(5, i => `<path d="M${i * 24 + (r % 2 ? 12 : 0)} ${r * 20 - 6}l10 6v12l-10 6-10-6v-12z"/>`))}</g>`,
  /** Bolts and sparks. */
  Electric: '<g fill="#fff"><path opacity=".2" d="M62-4L30 64h20l-16 75 44-88H56l20-55z"/><path opacity=".3" d="M14 20l-6 14h5l-4 13 11-17h-5l5-10zM88 78l-6 14h5l-4 13 11-17h-5l5-10z"/></g>',
};

/** One small symbol per type, 20 across and centered on 0,0, for the ring behind its items. */
export const SYMBOLS: Partial<Record<PType, string>> = {
  Fire: 'M0-10C2-4 8-2 7 4 6 9 3 10 0 10-4 10-7 8-7 3-7-1-3-2-3-6-1-5 0-7 0-10z',
  Water: 'M0-10C5-3 7 0 7 4A7 7 0 0 1-7 4C-7 0-5-3 0-10z',
  Grass: 'M-8 8C-9-4-2-9 9-9 9 3 3 9-5 7L-8 10z',
  Psychic: 'M-10 0Q0-10 10 0 0 10-10 0zM0-4A4 4 0 1 0 0 4 4 4 0 1 0 0-4z',
  Fighting: 'M0-10L3-4 9-6 6 0 10 5 3 5 0 10-3 5-10 5-6 0-9-6-3-4z',
  Dark: 'M3-9A9 9 0 1 0 9 4 8 8 0 0 1 3-9z',
  Dragon: 'M-7 10C-11 0-5-8 9-10 4-5 5 4-7 10z',
  // A wing, a mound, a beetle, a hex nut and a bolt, for the type items outside the MVP lobby.
  Flying: 'M-10 6C-6-6 2-10 10-10 6-6 4-2-1 0 3 2 2 5-3 6 0 8-4 10-10 6z',
  Ground: 'M-10 8L-4-4-1 1 3-8 10 8z',
  Bug: 'M0-9A7 9 0 0 1 7 2 7 7 0 0 1 0 10 7 7 0 0 1-7 2 7 9 0 0 1 0-9zM-1-6V9H1V-6z',
  Steel: 'M5-9L10 0 5 9H-5L-10 0-5-9zM0-4A4 4 0 1 0 0 4 4 4 0 1 0 0-4z',
  Electric: 'M2-10L-7 2H-1L-3 10 7-3H1z',
};

const rays = (n: number, y: number) => `<g fill="#fff" opacity=".12">${spin(n, `M50 ${y}L45 ${y - 120}H55z`, 50, y)}</g>`;
const charm = (symbol: string) => '<g fill="none" stroke="#fff" stroke-width="1.5"><circle cx="50" cy="67" r="44" opacity=".4"/><circle cx="50" cy="67" r="27" opacity=".3"/></g><circle cx="50" cy="67" r="27" fill="#fff" opacity=".1"/>'
  + `<g fill="#fff" fill-rule="evenodd"><g opacity=".55">${times(6, i => `<path d="${symbol}" transform="rotate(${i * 60} 50 67) translate(50 31.5) scale(.62)"/>`)}</g>`
  + `<g opacity=".22">${times(4, i => `<path d="${symbol}" transform="translate(${i % 2 ? 87 : 13} ${i < 2 ? 14 : 121}) scale(.85)"/>`)}</g></g>`;

const CONFETTI = [[12, 20, 20], [30, 10, 60], [70, 14, 10], [88, 28, 45], [10, 60, 70], [90, 66, 15], [16, 104, 40], [84, 108, 75], [24, 38, 10], [78, 44, 60]];
export type Spell = Exclude<ItemDef['kind'], 'Type'> | 'Gem' | 'TM' | 'Present';
const SPELLS: Record<Spell, string> = {
  /** A Poké Ball. */
  Neutral: '<g fill="none" stroke="#fff" opacity=".24" stroke-width="5"><circle cx="50" cy="67" r="42"/><path d="M8 67H35M65 67H92"/><circle cx="50" cy="67" r="15"/></g><path fill="#fff" opacity=".1" d="M8 67a42 42 0 0 1 84 0H65a15 15 0 0 0-30 0z"/>',
  /** A double helix. */
  Evolution: rays(14, 67) + '<g fill="none" stroke="#fff" stroke-width="3"><path opacity=".45" d="M18 140C18 105 82 100 82 67S18 30 18-5"/><path opacity=".25" d="M82 140C82 105 18 100 18 67S82 30 82-5"/></g>',
  /** A coin with a ₽ on it, for items only Pokémon give. */
  Effect: '<g fill="none" stroke="#fff" stroke-width="4" opacity=".3"><circle cx="50" cy="67" r="34"/><circle cx="50" cy="67" r="26" opacity=".6"/></g><path fill="#fff" opacity=".28" d="M42 50h12a9 9 0 0 1 0 18H47v17h-5zM47 55v8h7a4 4 0 0 0 0-8zM38 72h20v4H38z"/>',
  /** Cut facets. */
  Gem: '<g fill="#fff"><path opacity=".2" d="M0 0H50V67z"/><path opacity=".07" d="M50 0H100L50 67z"/><path opacity=".16" d="M100 0V67H50z"/><path opacity=".05" d="M100 67V135L50 67z"/><path opacity=".18" d="M100 135H50V67z"/><path opacity=".08" d="M50 135H0L50 67z"/><path opacity=".15" d="M0 135V67H50z"/><path opacity=".04" d="M0 67V0L50 67z"/></g>',
  /** A swoosh. */
  TM: '<g fill="none" stroke="#fff"><g opacity=".4" stroke-width="3"><path d="M-5 100Q40 108 105 40M-5 118Q55 122 105 70"/></g><g opacity=".22" stroke-width="5"><path d="M-5 80Q30 86 105 12M-5 134Q70 134 105 98M-5 56Q20 58 80-5"/></g></g>',
  /** Confetti. */
  Present: rays(12, 75) + `<g opacity=".7">${CONFETTI.map(([x, y, turn], i) => `<rect x="${x}" y="${y}" width="6" height="3.5" rx="1" fill="${['#ffd76a', '#fff', '#ff8d92'][i % 3]}" transform="rotate(${turn} ${x} ${y})"/>`).join('')}</g>`,
};

/** The classes that give a Pokémon's card its scene: one type's fills the card, two types split it. */
export const sceneClass = ([first, second]: readonly PType[]) => (second ? `bd dual bd-${first}-${second} tc2-${second}` : `bd bd-${first}`);

/** The slanted seam two types share: the first type keeps the left, the second the right. style.css
 *  (.bd.dual) splits the color along the same line. */
const SEAM = { top: 62, bottom: 38 };
const dual = (a: string, b: string) => `<defs><clipPath id="l"><path d="M0 0H${SEAM.top}L${SEAM.bottom} 135H0z"/></clipPath><clipPath id="r"><path d="M${SEAM.top} 0H100V135H${SEAM.bottom}z"/></clipPath></defs>`
  + `<g clip-path="url(#l)">${a}</g><g clip-path="url(#r)">${b}</g><path d="M${SEAM.top} 0L${SEAM.bottom} 135" stroke="#fff" stroke-width="1.2" opacity=".35"/>`;
/** The classes that give a spell's card its pattern: an item's by its type, any other's by its kind. */
export const spellClass = (of: Spell | PType) => `bd spell spell-${of}`;

const rule = (cls: string, body: string) => `.${cls}{--bd:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 135">${body}</svg>`)}")}`;
/** One rule per backdrop, so each drawing is in the page once however many cards use it. */
export function backdropCss(pairs: readonly (readonly PType[])[] = []): string {
  const seen = new Set<string>();
  return [
    ...Object.entries(SCENES).map(([t, body]) => rule(`bd-${t}`, body)),
    ...pairs.filter(([a, b]) => b && !seen.has(`${a}-${b}`) && seen.add(`${a}-${b}`))
      .map(([a, b]) => rule(`bd-${a}-${b}`, dual(SCENES[a] ?? '', SCENES[b] ?? ''))),
    ...Object.entries(SYMBOLS).map(([t, d]) => rule(`spell-${t}`, charm(d))),
    ...Object.entries(SPELLS).map(([k, body]) => rule(`spell-${k}`, body)),
  ].join('\n');
}
