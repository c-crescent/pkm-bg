import { CARD_FX } from './effects';
import { SECRETS } from './secrets';
import type { PType, Player } from './types';
import { gemStats, typeList } from './units';

/** Something a player has for the rest of the game: a short name, how much, and what it does in full. */
export interface Lasting { key: string; name: string; value: string; text: string; types?: PType[] }

/**
 * Everything that lasts for the rest of the game, from cards and items. What the trainer skill counts is on the skill itself.
 * `uses`: also count the items used, for a player with a Pokémon that grows with them.
 */
export function lastingEffects(p: Player, uses = false): Lasting[] {
  const out: Lasting[] = [];
  const plus = ([a, h]: readonly [number, number]) => `+${a}/+${h}`;
  const stat = (key: string, name: string, b: readonly [number, number] | undefined, text: (v: string) => string, types?: PType[]) => {
    if (b && (b[0] || b[1])) out.push({ key, name, value: plus(b), text: text(plus(b)), types });
  };
  // Jasmine's Secrets last until they happen.
  if (p.secrets.length) out.push({ key: 'secrets', name: 'Secrets', value: `${p.secrets.length}`, text: `Set until each happens once in combat. ${p.secrets.map(s => `${s}: ${SECRETS[s].text}`).join(' ')}` });
  if (p.gemBonus.some(Boolean)) out.push({ key: 'gem', name: 'Gems', value: plus(gemStats(p.gemBonus)), text: `Your Gems give ${plus(gemStats(p.gemBonus))}: an extra ${plus(p.gemBonus)}.` });
  stat('items', 'Mart items', p.itemBonus, v => `Your Mart items that give stats give an extra ${v}.`);
  stat('mart', 'Mart', p.martBuff, v => `Every Pokémon in the Mart has ${v}.`);
  stat('mart-Grass', 'Grass in Mart', p.shopBuff, v => `Grass Pokémon in the Mart have ${v}.`, ['Grass']);
  // Pokéblock used twice on the same types adds up.
  const blocks = new Map<string, { types: PType[]; b: [number, number] }>();
  for (const { types, atk, hp } of p.typeMart) {
    const k = [...types].sort().join('/'), had = blocks.get(k)?.b ?? [0, 0];
    blocks.set(k, { types, b: [had[0] + atk, had[1] + hp] });
  }
  for (const [k, { types, b }] of blocks) stat(`block-${k}`, `${typeList(types, '/')} in Mart`, b, v => `${types.length > 10 ? 'All' : typeList(types)} Pokémon in the Mart have ${v} (Pokéblock).`, types);
  stat('type-Dark', 'Dark', p.darkBuff, v => `Your Dark Pokémon have ${v}, wherever they are.`, ['Dark']);
  for (const [t, b] of Object.entries(p.typeBuff) as [PType, [number, number]][]) stat(`type-${t}`, t, b, v => `Your ${t} Pokémon have ${v}, wherever they are.`, [t]);
  // Aerodactyl's own text says what it has: everyone who revives a fossil would see it here.
  for (const [name, b] of Object.entries(p.cardBuff)) if (!CARD_FX[name]?.perFossil) stat(`card-${name}`, name, b, v => `Your ${name} have ${v}, wherever they are.`);
  const { ballers = 0, deepBlues = 0, solosis = 0, skillMoney = 0, used = 0 } = p.counters;
  if (ballers) out.push({ key: 'ballers', name: 'Deerling, Sawsbuck', value: `+${ballers}`, text: `The Runaway of your Deerling and Sawsbuck gives ${ballers} more of each stat it gives.` });
  if (deepBlues) out.push({ key: 'echoed', name: 'Echoed Voice', value: plus([2 + 2 * deepBlues, 2 + 2 * deepBlues]), text: `Echoed Voice gives ${plus([2 + 2 * deepBlues, 2 + 2 * deepBlues])}.` });
  if (solosis) out.push({ key: 'solosis', name: 'Solosis', value: plus([2 + 2 * solosis, 1 + solosis]), text: `The Teleport of your Solosis gives ${plus([2 + 2 * solosis, 1 + solosis])}.`, types: ['Psychic'] });
  const heals = p.healing.map(plus);
  if (heals.length) out.push({ key: 'jungle', name: 'Jungle Healing', value: heals.length > 1 ? `×${heals.length}` : heals[0], text: `After each reroll, a random Mart Pokémon gets ${heals.join(', then one gets ')}.` });
  const money = p.maxGoldBonus - skillMoney;
  if (money > 0) out.push({ key: 'money', name: 'Max ₽', value: `+${money}`, text: `Your maximum ₽ is ${money} higher.` });
  if (uses) out.push({ key: 'used', name: 'Items used', value: `${used}`, text: `You've used ${used} item${used === 1 ? '' : 's'} from your hand.` });
  return out;
}
