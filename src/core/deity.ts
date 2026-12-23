/**
 * The Deity (Psychic, 0.10), which the game's text calls the Emissary (user, 2026-12-23): a Pokémon that waits off the field and
 * joins the fight once enough of your Psychic Pokémon have fainted in it. The lobby shares one random kind, and every player grows
 * their own. What each one does is in effects.ts, and Combat runs its count.
 */
import type { CardDef } from './types';

export type DeityName = 'Solgaleo' | 'Lunala' | 'Necrozma';

/** `need`: how many of your Psychic Pokémon have to faint in a fight before it awakens. */
export const DEITIES: Record<DeityName, { need: number; dex: number; atk: number; hp: number; text: string }> = {
  Solgaleo: { need: 4, dex: 791, atk: 1, hp: 1, text: 'Emissary (4): awakens after 4 of your Psychic Pokémon faint in a combat. After this awakens, give its stats split among your other Pokémon.' },
  Lunala: { need: 4, dex: 792, atk: 1, hp: 1, text: 'Emissary (4): awakens after 4 of your Psychic Pokémon faint in a combat. Aftermath: summon your first 2 Psychic Pokémon that fainted this combat, with their full stats.' },
  Necrozma: { need: 3, dex: 800, atk: 1, hp: 1, text: 'Emissary (3): awakens after 3 of your Psychic Pokémon faint in a combat. Taunt. Aftermath: go back to sleep. This awakens again after 3 more of your Psychic Pokémon faint.' },
};
export const DEITY_NAMES = Object.keys(DEITIES) as DeityName[];
export const isDeity = (name: string): boolean => name in DEITIES;

/** The Deities as cards, so a fight can show one like any Pokémon. They aren't in CARDS: no Mart, pool, Pokédex or Discover has them. */
export const DEITY_CARDS: CardDef[] = DEITY_NAMES.map((name, line) => ({
  name, badge: 1, types: ['Psychic'], atk: DEITIES[name].atk, hp: DEITIES[name].hp, text: DEITIES[name].text, dex: DEITIES[name].dex, legendary: true,
  section: 'Deity', line, from: null, method: null, evolutions: [], token: true, special: false, specialFrom: null, lobby: null,
}));
