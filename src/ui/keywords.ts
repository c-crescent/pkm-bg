/** Player-facing keyword explanations. Keep them in step with the glossary in docs/GDD.md §6.3 and the engine. */
import { KEYWORD_NAMES, type Keyword } from '../core/types';

const TEXT: Record<string, string> = {
  'Send Out': 'Happens when you play this from your hand.',
  Anticipation: 'Happens at the start of your turn.',
  Rest: 'Happens at the end of your turn.',
  Prankster: 'Happens at the start of combat, before the first attack.',
  Aftermath: 'Happens when this faints.',
  Strike: 'Happens whenever this attacks.',
  Runaway: 'Happens when you sell this.',
  Teleport: 'Happens when this is discarded from your hand.',
  Rage: 'Happens the first time this takes damage each combat, if it survives.',
  Moxie: 'Happens after this makes an enemy faint by attacking, if it survives. Once per attack.',
  Stalwart: 'Blocks all damage from one hit, then wears off for that combat.',
  'Double Hit': 'Attacks twice on its turn.',
  'Follow Me': 'Enemies must attack this first.',
  Sturdy: 'The first time this faints each combat, it comes back with 1 HP.',
  Toxic: 'The first Pokémon this damages in an attack faints. Works once per combat.',
  'Magic Guard': 'Only takes damage from attacks, never from effects.',
  Sweep: 'Also hits the Pokémon on both sides of its target for the same damage.',
  Training: 'A goal to work toward. Reach it once to get the reward.',
  Gem: 'Goes to your hand. Use it on a Pokémon to give it {gem}.',
  Absorb: 'Removes a Pokémon from the shop and adds its stats to this one.',
  Recoil: 'You take this much damage. It comes off your armor first, and it can knock you out.',
  'Discard 1': 'When you play this, you may discard a card. The effect only happens if you do.',
  Discover: 'Choose 1 of 3 options.',
  Boxed: 'Takes up a hand slot, but can\'t be played, discarded or evolved until it opens.',
  Shiny: 'Its effects are twice as strong. Recoil and Training goals are not doubled.',
};

export const KEYWORD_ICONS: Record<Keyword, string> = { shield: '🛡', revive: '♻', poisonous: '☠', doubleAttack: '⚔', taunt: '🎯', cleave: '🌀', effectImmune: '✦' };
const iconByName = new Map(Object.entries(KEYWORD_NAMES).map(([k, name]) => [name, KEYWORD_ICONS[k as Keyword]]));

/** Matches a keyword in card text, with a plural s or a Recoil amount. Group 1 is the keyword itself. */
export const KEYWORD_RE = new RegExp(`\\b(${Object.keys(TEXT).join('|')})(?:s| \\d)?\\b`, 'g');

export interface KeywordNote { name: string; icon?: string; text: string }
/** Each keyword in the text once, in reading order. */
export function keywordNotes(text: string, gem: string): KeywordNote[] {
  const names = new Set([...text.matchAll(KEYWORD_RE)].map(m => m[1]));
  return [...names].map(name => ({ name, icon: iconByName.get(name), text: TEXT[name].replace('{gem}', gem) }));
}
