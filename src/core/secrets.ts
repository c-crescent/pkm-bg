/**
 * Jasmine's Secrets (docs/GDD.md §4.1), the four Battlegrounds' Prestidigitation offers. Each works once, in combat, then is gone;
 * one that hasn't happened stays for the next fight. Opponents see how many a player has, not which.
 */
import type { OptionArt } from './types';

export type Secret = 'Iron Defense' | 'Double Team' | 'Toxic Spikes' | 'Endure';

export const SECRETS: Record<Secret, { text: string; art: OptionArt }> = {
  'Iron Defense': { text: 'When one of your Pokémon is attacked, give it Stalwart.', art: { of: 'keyword', keyword: 'shield' } },
  'Double Team': { text: 'When one of your Pokémon is attacked, summon a 3/3 copy of it.', art: { of: 'pokemon', times: 2 } },
  'Toxic Spikes': { text: 'When one of your Pokémon is attacked, summon a 2/3 Ekans with Toxic.', art: { of: 'token', token: 'Ekans' } },
  Endure: { text: 'When one of your Pokémon faints, bring it back with 1 HP.', art: { of: 'keyword', keyword: 'revive' } },
};
export const SECRET_NAMES = Object.keys(SECRETS) as Secret[];
