/** Player-facing keyword explanations. Keep them in step with the glossary in docs/GDD.md §6.3 and the engine. */
const TEXT: Record<string, string> = {
  'Send Out': 'Happens when you play this from your bench.',
  Anticipation: 'Happens at the start of your turn.',
  Rest: 'Happens at the end of your turn.',
  Prankster: 'Happens at the start of combat, before the first attack.',
  Aftermath: 'Happens when this faints.',
  Strike: 'Happens whenever this attacks.',
  Runaway: 'Happens when you sell this.',
  Teleport: 'Happens when this is discarded from your bench.',
  Moxie: 'Happens after this makes an enemy faint by attacking, if it survives. Once per attack.',
  Stalwart: 'Blocks all damage from one hit, then wears off for that combat.',
  'Double Hit': 'Attacks twice on its turn.',
  'Follow Me': 'Enemies must attack this first.',
  Sturdy: 'The first time this faints each combat, it comes back with 1 HP after Aftermath effects, if there is room.',
  Toxic: 'The first Pokémon this damages in an attack faints. Works once per combat.',
  'Magic Guard': 'Only takes damage from attacks, never from effects.',
  Sweep: 'Also hits the Pokémon on both sides of its target for the same damage.',
  Move: 'A card you get when you play this and at the start of each turn. Use it on a Pokémon for stats that last until your next turn. Unused Moves are lost at the end of the turn.',
  Outlet: 'Once per turn, you can discard a card from your bench to do this.',
  Training: 'A goal to work toward. Reach it once to get the reward.',
  Gem: 'Goes to your bench. Use it on a Pokémon to give it {gem}.',
  Absorb: 'Removes a Pokémon from the Mart and adds its stats to this one.',
  Recoil: 'You take this much damage. It comes off your armor first, and it can knock you out.',
  'Discard 1': 'Choose another card on your bench to discard. Then the effect happens.',
  Discover: 'Choose 1 of 3 options.',
  Boxed: 'Takes up a bench slot, but can\'t be played, discarded or evolved until it opens.',
  Shiny: 'Its effects are twice as strong. Recoil and Training goals are not doubled.',
};

/** Magic Guard is the only keyword shown as a small icon. The others are drawn on the card's edges (edges.ts). */
export const MAGIC_GUARD = '✦';

/** Matches a keyword in card text, with a plural s or a Recoil amount. Group 1 is the keyword itself. */
export const KEYWORD_RE = new RegExp(`\\b(${Object.keys(TEXT).join('|')})(?:s| \\d)?\\b`, 'g');

export interface KeywordNote { name: string; text: string }
/** Each keyword in the text once, in reading order. */
export function keywordNotes(text: string, gem: string): KeywordNote[] {
  const names = new Set([...text.matchAll(KEYWORD_RE)].map(m => m[1]));
  return [...names].map(name => ({ name, text: TEXT[name].replace('{gem}', gem) }));
}
