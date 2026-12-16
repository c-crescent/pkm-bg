/**
 * Sprites from the PokeAPI sprite repository. `npm run sprites` caches them in public/sprites
 * (gitignored); the UI uses the local copy when the manifest is there, else loads from GitHub.
 */
const REMOTE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
let local = new Set<string>();

export async function loadSpriteManifest() {
  try {
    const r = await fetch('./sprites/manifest.json');
    if (r.ok) local = new Set(await r.json());
  } catch { /* no local cache */ }
}

export function itemSlug(name: string): string {
  return name.toLowerCase().replace(/é/g, 'e').replace(/\./g, '').replace(/['’]/g, '').replace(/\s+/g, '-');
}

export function pokemonSprite(dex: number, shiny: boolean): string {
  const rel = `pokemon/${shiny ? 'shiny/' : ''}${dex}.png`;
  return local.has(rel) ? `./sprites/${rel}` : `${REMOTE}/${rel}`;
}

export function itemSprite(name: string): string {
  const rel = `items/${itemSlug(name)}.png`;
  return local.has(rel) ? `./sprites/${rel}` : `${REMOTE}/${rel}`;
}

export const GEM_SPRITE = () => itemSprite('Normal Gem');
