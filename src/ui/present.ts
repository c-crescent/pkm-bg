/** The Present's art: a wrapped box in its tier's color, its ribbon held by a Poké Ball. */
const WRAP = ['', '#8d99ae', '#c9773a', '#25a25a', '#2b86e8', '#9346e0', '#eaa400'];

const svg = (color: string) => `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#10131c" stroke-width="3" stroke-linejoin="round">
  <path d="M14 46h72v44q0 4-4 4H18q-4 0-4-4z" fill="${color}"/>
  <path d="M14 46h72v9H14z" fill="#000" opacity=".28" stroke="none"/>
  <g fill="#fff" opacity=".3" stroke="none"><circle cx="27" cy="66" r="4"/><circle cx="31" cy="84" r="3"/><circle cx="73" cy="68" r="3"/><circle cx="71" cy="84" r="4"/></g>
  <path d="M42 46h16v48H42z" fill="#f7f3e3"/>
  <path d="M50 28C40 4 14 6 18 20c2 9 18 11 32 10zM50 28C60 4 86 6 82 20c-2 9-18 11-32 10z" fill="#f7f3e3"/>
  <path d="M46 27C38 14 25 12 26 19c1 4 10 7 20 8zM54 27c8-13 21-15 20-8-1 4-10 7-20 8z" fill="${color}" stroke-width="2"/>
  <rect x="8" y="30" width="84" height="18" rx="4" fill="${color}"/>
  <path d="M11 33h78v5H11z" fill="#fff" opacity=".35" stroke="none"/>
  <path d="M41 30h18v18H41z" fill="#f7f3e3"/>
  <circle cx="50" cy="39" r="14" fill="#f2f5fa"/>
  <path d="M36 39a14 14 0 0 1 28 0z" fill="#e3350d"/>
  <circle cx="50" cy="39" r="4.5" fill="#fff"/>
</svg>`;

export function presentArt(badge: number): HTMLElement {
  const el = document.createElement('div');
  el.className = 'sprite item-sprite present-art';
  el.innerHTML = svg(WRAP[badge]);
  return el;
}
