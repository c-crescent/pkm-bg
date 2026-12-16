/**
 * Art from the PokeAPI sprite repository. `npm run sprites` caches it as webp in public/sprites
 * (gitignored); the UI uses the local copy when the manifest has it, else loads from GitHub.
 * Each function returns sources from best to worst; the UI moves to the next one on error.
 */
export const REMOTE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites';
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

const withLocal = (rel: string, remote: string[]) => (local.has(rel) ? [`./sprites/${rel}`, ...remote] : remote);

/** Large renders (512px) first, then the 96px game sprite. */
export function pokemonRemote(dex: number, shiny: boolean): string[] {
  const s = shiny ? 'shiny/' : '';
  return [`pokemon/other/home/${s}${dex}.png`, `pokemon/other/official-artwork/${s}${dex}.png`, `pokemon/${s}${dex}.png`].map(p => `${REMOTE}/${p}`);
}
export function itemRemote(name: string): string[] {
  return [`items/dream-world/${itemSlug(name)}.png`, `items/${itemSlug(name)}.png`].map(p => `${REMOTE}/${p}`);
}
export const pokemonFile = (dex: number, shiny: boolean) => `pokemon/${shiny ? 'shiny/' : ''}${dex}.webp`;
export const itemFile = (name: string) => `items/${itemSlug(name)}.webp`;

export const pokemonSprite = (dex: number, shiny: boolean) => withLocal(pokemonFile(dex, shiny), pokemonRemote(dex, shiny));
export const itemSprite = (name: string) => withLocal(itemFile(name), itemRemote(name));
export const GEM = 'Normal Gem';
