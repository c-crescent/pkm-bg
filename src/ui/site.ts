/** The Excavation Site's art: a pit in the ground with a pick beside it, and something shining at the bottom. */
const SITE = `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#10131c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M4 58Q12 44 28 46 40 38 52 42 70 36 80 46 94 46 97 60 98 82 78 88 50 96 22 88 2 82 4 58z" fill="#b98a4a"/>
  <path d="M15 62Q28 51 50 52 74 51 85 62 84 78 68 82 50 87 32 82 16 78 15 62z" fill="#5d3f22"/>
  <path d="M25 68Q36 61 50 61 65 61 75 68 72 78 62 80 50 83 38 80 28 78 25 68z" fill="#2c1c10" stroke="none"/>
  <path d="M50 58L53.5 67 63 70.5 53.5 74 50 83 46.5 74 37 70.5 46.5 67z" fill="#fff3a8" stroke="#ffd21f" stroke-width="1.5"/>
  <circle cx="64" cy="63" r="2" fill="#fff" stroke="none"/><circle cx="35" cy="74" r="1.6" fill="#fff" stroke="none"/>
  <path d="M74 56L38 14" stroke-width="10"/><path d="M74 56L38 14" stroke="#c98d4e" stroke-width="5"/>
  <path d="M20 30Q26 8 56 6 40 13 36 20 30 24 20 30z" fill="#cfd8e6"/>
</svg>`;

export function siteArt(): HTMLElement {
  const el = document.createElement('div');
  el.className = 'sprite item-sprite present-art';
  el.innerHTML = SITE;
  return el;
}
