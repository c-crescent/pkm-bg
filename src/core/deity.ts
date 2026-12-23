/**
 * The Deity (Psychic, 0.10): a Pokémon that waits off the field and joins the fight once enough of your Psychic Pokémon have
 * fainted in it. The lobby shares one random kind, and every player grows their own. What each one does is in effects.ts, and
 * Combat runs its count.
 *
 * The names, the art and the word "Deity" are placeholders from Battlegrounds until the user picks the Pokémon. The names are also
 * the keys of effects.ts, and nothing else spells them out.
 */
import type { CardDef } from './types';

export type DeityName = "C'Thun" | "Y'Shaarj" | "N'Zoth";

/** `need`: how many of your Psychic Pokémon have to faint in a fight before it awakens. */
export const DEITIES: Record<DeityName, { need: number; atk: number; hp: number; text: string }> = {
  "C'Thun": { need: 4, atk: 1, hp: 1, text: 'After this awakens, give its stats split among your other Pokémon.' },
  "Y'Shaarj": { need: 4, atk: 1, hp: 1, text: 'Aftermath: Summon your first 2 Psychic Pokémon that fainted this combat, with their full stats.' },
  "N'Zoth": { need: 3, atk: 1, hp: 1, text: 'Taunt. Aftermath: Go back to sleep. This awakens again after 3 more of your Psychic Pokémon faint.' },
};
export const DEITY_NAMES = Object.keys(DEITIES) as DeityName[];
export const isDeity = (name: string): boolean => name in DEITIES;

const PLACEHOLDER_DEX = 201; // Unown.
/** The Deities as cards, so a fight can show one like any Pokémon. They aren't in CARDS: no Mart, pool, Pokédex or Discover has them. */
export const DEITY_CARDS: CardDef[] = DEITY_NAMES.map((name, line) => ({
  name, badge: 1, types: ['Psychic'], atk: DEITIES[name].atk, hp: DEITIES[name].hp, text: DEITIES[name].text, dex: PLACEHOLDER_DEX, legendary: false,
  section: 'Deity', line, from: null, method: null, evolutions: [], token: true, special: false, specialFrom: null, lobby: null,
}));
