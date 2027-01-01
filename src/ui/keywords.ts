/** Player-facing keyword explanations. Keep them in step with the glossary in docs/GDD.md §6.3 and the engine. */
const TEXT: Record<string, string> = {
  Debut: 'Happens when you play this from your bench.',
  'Choose One': 'Pick one of two effects. Its own keyword: things that repeat Debut effects don\'t repeat it.',
  Retaliate: 'Happens after every few friendly Pokémon faint in a combat (the number in brackets).',
  Rest: 'Happens at the end of your turn.',
  Prankster: 'Happens at the start of combat, before the first attack.',
  Aftermath: 'Happens when this faints.',
  Charge: 'Happens whenever this attacks.',
  Activate: 'Use this yourself by paying the cost in brackets, once per turn. Making the Pokémon Shiny lets you use it again.',
  Runaway: 'Happens when you sell this.',
  Teleport: 'Happens when this is discarded from your bench.',
  Emissary: 'A Pokémon that waits off the field. It joins the fight once enough of your Psychic Pokémon faint in a combat. Whatever it gains, it keeps for the rest of the game.',
  Moxie: 'Happens after this makes an enemy faint by attacking, if it survives. Once per attack.',
  Stalwart: 'Blocks all damage from one hit, then wears off for that combat.',
  'Double Hit': 'Attacks twice on its turn.',
  'Taunt': 'Enemies must attack this first.',
  Sturdy: 'The first time this faints each combat, it comes back with 1 HP after Aftermath effects, if there is room.',
  Toxic: 'The first Pokémon this damages in an attack faints. Works once per combat.',
  Resilient: 'When this is attacked, it takes half the damage, rounded up. Other damage is not halved.',
  'Magnet Pull': 'Drag this just left of a friendly Steel Pokémon, or one of the types it names, and it merges: that Pokémon gains its stats, keywords and text, and this takes no slot. Anywhere else it is a normal card.',
  Spread: 'Also hits the Pokémon on both sides of its target for the same damage.',
  TM: 'A card you get when you play this and at the start of each turn. Use it on a Pokémon for stats that last until your next turn. Unused TMs are lost at the end of the turn.',
  Training: 'A goal to work toward. Reach it once to get the reward.',
  'plain copy': 'A fresh copy of the card as printed, with none of the stats or effects it gained.',
  'knock out': 'Outside combat, it faints for good: its Aftermath happens, and it leaves the game.',
  Feather: 'One of five Mart items: Clever, Health, Muscle, Swift or Pretty Feather.',
  Gem: 'Goes to your bench. Use it on a Pokémon to give it {gem}.',
  Incinerate: 'Removes a Pokémon from the Mart and adds its stats to this one.',
  Recoil: 'You take this much damage. It comes off your armor first, and it can knock you out.',
  'Discard 1': 'Choose another card on your bench to discard. Then the effect happens.',
  Discover: 'Choose 1 of 3 options.',
  Boxed: 'Takes up a bench slot, but can\'t be played, discarded or evolved until it opens.',
  Excavate: 'Get an Excavation Site. If you already have one, it opens 1 turn sooner instead.',
  'Excavation Site': 'Takes a bench slot and can\'t be played or discarded. After 5 turns it opens into a random Shiny Pokémon of your Badge or lower, and a Present.',
  Revive: 'This starts to Revive as soon as you get it, and takes no room on your bench. After the turns in brackets, its Pokémon comes to your bench. Another copy makes it 1 turn sooner.',
  Fossil: 'A card you never hold: it starts to Revive as soon as you get it, and becomes a Pokémon some turns later.',
  Clay: 'Counts as every type.',
  Shiny: 'Its effects are twice as strong. Recoil and Training goals are not doubled.',
};

/** Matches a keyword in card text, with a plural s or a Recoil amount, but not in the Secret Toxic Spikes or the item Light Clay. Revive is one only on a Fossil ("Revive (1)"): its note is about that card. Group 1 is the keyword itself. */
export const KEYWORD_RE = new RegExp(`(?<!Light )\\b(${Object.keys(TEXT).map(k => (k === 'Revive' ? 'Revive(?= \\()' : k)).join('|')})(?:s| \\d)?\\b(?! Spikes)`, 'g');

export interface KeywordNote { name: string; text: string }
/** Each keyword in the text once, in reading order. */
export function keywordNotes(text: string, gem: string): KeywordNote[] {
  const names = new Set([...text.matchAll(KEYWORD_RE)].map(m => m[1]));
  return [...names].map(name => ({ name: name[0].toUpperCase() + name.slice(1), text: TEXT[name].replace('{gem}', gem) }));
}
