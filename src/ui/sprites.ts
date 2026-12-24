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

/** The fossils' own art. Their cards have a PokeAPI item id below 0 for a dex number (scripts/build-data.ts). */
const FOSSIL_ART: Record<number, string> = { [-102]: 'dome-fossil', [-103]: 'old-amber', [-104]: 'armor-fossil', [-105]: 'skull-fossil' };
/** Large renders (512px) first, then the 96px game sprite. */
export function pokemonRemote(dex: number, shiny: boolean): string[] {
  const fossil = FOSSIL_ART[dex];
  if (fossil) return [`items/dream-world/${fossil}.png`, `items/${fossil}.png`].map(p => `${REMOTE}/${p}`);
  const s = shiny ? 'shiny/' : '';
  return [`pokemon/other/home/${s}${dex}.png`, `pokemon/other/official-artwork/${s}${dex}.png`, `pokemon/${s}${dex}.png`].map(p => `${REMOTE}/${p}`);
}
/** Items with no sprite of their own borrow a close one: TMs use a TM of their type. */
const ITEM_ART: Record<string, string> = {
  Poffin: 'poffin-case', 'Odd Egg': 'mystery-egg', 'Spicy Curry': 'tamato-berry', 'Relic Coin': 'relic-gold',
  'Clever Feather': 'clever-wing', 'Health Feather': 'health-wing', 'Muscle Feather': 'muscle-wing', 'Swift Feather': 'swift-wing', 'Pretty Feather': 'pretty-wing',
  Pokéblock: 'pokeblock-case', Itemfinder: 'dowsing-machine', 'Mystery Gift': 'gracidea', 'Gem Day': 'star-piece',
  'Pay Day': 'tm-normal', 'Baton Pass': 'tm-normal', 'False Swipe': 'tm-normal', 'Weather Ball': 'tm-normal', 'Nature Power': 'tm-normal',
  'Jungle Healing': 'tm-grass', 'Muddy Water': 'tm-water',
};
export function itemRemote(name: string): string[] {
  const slug = ITEM_ART[name] ?? itemSlug(name);
  return [`items/dream-world/${slug}.png`, `items/${slug}.png`].map(p => `${REMOTE}/${p}`);
}
export const pokemonFile = (dex: number, shiny: boolean) => `pokemon/${shiny ? 'shiny/' : ''}${dex}.webp`;
export const itemFile = (name: string) => `items/${itemSlug(name)}.webp`;

export const pokemonSprite = (dex: number, shiny: boolean) => withLocal(pokemonFile(dex, shiny), pokemonRemote(dex, shiny));
export const itemSprite = (name: string) => withLocal(itemFile(name), itemRemote(name));
export const GEM = 'Normal Gem';
/** Items that are only pictures: the two options of Gem Day. */
export const ART_ONLY = ['Power Bracer', 'Power Weight'];
