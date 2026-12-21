/**
 * Tier gems: the graphic for a card's badge tier. The shape has as many points as the tier
 * (1 is round, 2 a lens, 3 a triangle, up to a 6-pointed star, and Badge 7's 7-pointed one) and each tier has its own color,
 * so it reads by shape, color or number. Special forms get a pink burst with a star.
 */
type Pt = [number, number];
const C = 24;

const ring = (n: number, r: number, inner = 0, turn = -90): Pt[] => Array.from({ length: inner ? n * 2 : n }, (_, i) => {
  const a = (turn + (360 / (inner ? n * 2 : n)) * i) * Math.PI / 180, q = inner && i % 2 ? inner : r;
  return [C + q * Math.cos(a), C + q * Math.sin(a)];
});
/** Two arcs meeting in a point on the left and the right. */
const lens = (w: number, ht: number): Pt[] => Array.from({ length: 20 }, (_, i) => {
  const t = i / 10, top = t < 1, x = top ? -1 + 2 * t : 3 - 2 * t;
  return [C + w * x, C + (top ? -1 : 1) * ht * (1 - x * x)];
});

const GEMS: Record<string, { pts: Pt[]; color: string; y?: number }> = {
  1: { pts: ring(24, 17), color: '#8d99ae' },
  2: { pts: lens(23, 17), color: '#c9773a' },
  3: { pts: ring(3, 25).map(([x, y]): Pt => [x, y + 4]), color: '#25a25a', y: 29 },
  4: { pts: ring(4, 22), color: '#2b86e8' },
  5: { pts: ring(5, 21).map(([x, y]): Pt => [x, y + 1]), color: '#9346e0', y: 25 },
  6: { pts: ring(6, 23, 16), color: '#eaa400' },
  7: { pts: ring(7, 24, 17), color: '#e0362f' },
  special: { pts: ring(10, 23, 18), color: '#f0439c' },
};

function gemSvg(tier: string): string {
  const { pts, color, y = C } = GEMS[tier];
  const str = (p: Pt[]) => p.map(q => q.map(v => v.toFixed(1)).join()).join(' ');
  const small = pts.map(([px, py]): Pt => [C + (px - C) * .62, y + (py - y) * .62]);
  // One facet per edge, lit from the top left.
  const facets = pts.map((a, i) => {
    const j = (i + 1) % pts.length, b = pts[j];
    const nx = b[1] - a[1], ny = a[0] - b[0];
    const lit = (nx * -.45 + ny * -.9) / Math.hypot(nx, ny);
    return `<polygon points="${str([a, b, small[j], small[i]])}" fill="${lit > 0 ? '#fff' : '#000'}" opacity="${(Math.abs(lit) * (lit > 0 ? .5 : .38)).toFixed(2)}"/>`;
  }).join('');
  const mark = tier === 'special'
    ? `<polygon points="${str(ring(5, 11, 4.8))}" fill="#fff" stroke="#10131c" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/>`
    : `<text x="24" y="${y}" dy=".36em" text-anchor="middle" font-size="25" font-weight="900" fill="#fff" stroke="#10131c" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${tier}</text>`;
  return `<svg viewBox="-3 -3 54 54" aria-hidden="true"><polygon points="${str(pts)}" fill="${color}" stroke="#10131c" stroke-width="8" stroke-linejoin="round"/>`
    + `<polygon points="${str(pts)}" fill="${color}" stroke="#f4f0dc" stroke-width="3.5" stroke-linejoin="round"/>${facets}${mark}</svg>`;
}

const cache = new Map<string, string>();
export function tierGem(badge: number, special = false): HTMLElement {
  const key = special ? 'special' : String(badge);
  if (!cache.has(key)) cache.set(key, gemSvg(key));
  const el = document.createElement('div');
  el.className = 'tier';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', special ? 'Special form' : `Badge ${badge}`);
  el.innerHTML = cache.get(key)!;
  return el;
}
