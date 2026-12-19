/**
 * The Atk, HP and armor badges: a burst, a heart and a shield, cut like the tier gems. The heart drains as HP is lost.
 * They are drawn once as CSS images (see .stats in style.css), so a badge holds nothing but its number.
 * Cards show Atk and HP, and players show HP and armor.
 */
type Pt = [number, number];
const C = 24;

/** Keeps a number to 3 characters (4 from 100 thousand): 1231 is 1k2 and 33747 is 33k. Rounds down, so it never overstates. */
export function crunch(n: number): string {
  if (n < 1000) return String(n);
  let unit = 1000, i = 0;
  while (n >= unit * 1000 && i < 2) { unit *= 1000; i++; }
  const tenth = n < unit * 10 ? Math.floor(n % unit / (unit / 10)) : 0;
  return `${Math.floor(n / unit)}${'kmb'[i]}${tenth || ''}`;
}

/** How much of the heart is full. Any damage shows, and only 0 HP leaves it empty. */
export function fullness(hp: number, max: number): number {
  return hp >= max ? 1 : hp <= 0 ? 0 : Math.min(.9, Math.max(.12, hp / max));
}

const BURST: Pt[] = Array.from({ length: 16 }, (_, i) => {
  const a = (i * 22.5 - 90) * Math.PI / 180, r = i % 2 ? 20 : 26;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
});
const HEART: Pt[] = [[24, 9], [30, 3], [38, 1.5], [45, 6], [48, 14], [46, 23], [39, 33], [24, 47], [9, 33], [2, 23], [0, 14], [3, 6], [10, 1.5], [18, 3]];
const SHIELD: Pt[] = [[24, 0], [34, 4], [46, 5], [46, 24], [42, 34], [34, 42], [24, 48], [14, 42], [6, 34], [2, 24], [2, 5], [14, 4]];

const points = (pts: Pt[]) => pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ');
const image = (body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 54 54" preserveAspectRatio="none" stroke-linejoin="round">${body}</svg>`)}")`;

function cut(pts: Pt[], color: string): string {
  const inner = pts.map(([x, y]): Pt => [C + (x - C) * .78, C + (y - C) * .78]);
  // One facet per edge, lit from the top left.
  const facets = pts.map((a, i) => {
    const j = (i + 1) % pts.length, b = pts[j], nx = b[1] - a[1], ny = a[0] - b[0];
    const lit = (nx * -.45 + ny * -.9) / Math.hypot(nx, ny);
    return `<polygon points="${points([a, b, inner[j], inner[i]])}" fill="${lit > 0 ? '#fff' : '#000'}" opacity="${(Math.abs(lit) * (lit > 0 ? .3 : .4)).toFixed(2)}"/>`;
  }).join('');
  return image(`<polygon points="${points(pts)}" stroke="#10131c" stroke-width="6"/><polygon points="${points(pts)}" fill="${color}" stroke="#f4f0dc" stroke-width="1.8"/>${facets}`);
}

export const statCss = () => `:root{--burst:${cut(BURST, '#e07a08')};--heart:${cut(HEART, '#d81f3a')};--heart-empty:${cut(HEART, '#4a1f2b')};--shield:${cut(SHIELD, '#3f78d0')};`
  + `--heart-ring:${image(`<polygon points="${points(HEART)}" fill="none" stroke="#6df0a0" stroke-width="5"/>`)}}`;

/**
 * How a stat compares with the printed one, for the color of its number: 'above' is green, 'below' red. HP under
 * its maximum (damage in a fight) is red too. While a number counts up to `to`, it is only red if it ends up red.
 */
export function statTone(value: number, printed: number, max = value, to = value): 'above' | 'below' | '' {
  const low = (v: number) => v < printed || v < max;
  if (low(value)) return low(to) ? 'below' : '';
  return value > printed ? 'above' : '';
}
