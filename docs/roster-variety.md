# Roster variety: Fire and Dark (draft)

> Started 2026-12-17. **Draft, not built, not locked.** Nothing in the card files or the code has changed.
> Goal: fit more of Battlegrounds' interactions into the 137 cards, despite evolution lines spending several cards on one idea.

## Method (decided)

1. **Each stage adds a new interaction, not a bigger number.** The evolution rule still holds: a stage does everything the previous one did, at least as well. Its "something more" is a different hook, not the same effect scaled up.
2. **Single-stage Pokémon carry the unusual effects.** A three-stage line can be swapped for a two-stage line plus a single, if the swap keeps the full-lines rule and every type's 2-3-4-5-4-3 layout.

**Proposed text limit:** at most 3 effect clauses per card, keywords not counted.

## Fire

### Swap: Scorbunny's line → Darumaka's line + Heatmor

Same badges (2, 4, 5), so the layout holds. Checked with a copy of `tools/roster_check.py`: every type still matches, 137 cards, no rule problems.

| Out | B | | In | B | Type | Atk/HP | Draft text |
|---|---|---|---|---|---|---|---|
| Scorbunny | 2 | → | **Darumaka** | 2 | Fire | 3/2 | Whenever you take Recoil damage, gain +1/+1. |
| Raboot | 4 | → | **Heatmor** (single) | 4 | Fire | 5/3 | Once per turn, make another friendly Pokémon faint for good. Gain its Atk and HP, and Recoil 2. |
| Cinderace | 5 | → | **Darmanitan** | 5 | Fire | 6/4 | Whenever you take Recoil damage, give your Fire Pokémon +1/+1. Has +1/+1 for every 3 Recoil damage you've taken this game. |

- **Darmanitan** is the payoff pillar's final stage. The new hook is a game-long count of Recoil taken. BG model: Pain Promoter.
- **Heatmor** eats your own Pokémon, which nothing in the game does yet. It's a sacrifice outlet that also pays Recoil, so it feeds the payoffs. It works like Psychic's outlets: a button on the card. BG model: Timewarped Devourer. Grass keeps eating from the Mart (Absorb).

### Restacked lines

| Card | B | Current | Draft | New hook (BG model) |
|---|---|---|---|---|
| Charizard | 5 | After you play another Fire Pokémon, Recoil 1 and gain +2/+1. Whenever you reroll, give your Fire Pokémon +1/+1. | After you play another Fire Pokémon, Recoil 1 and gain +2/+1. Whenever you reroll, gain +1/+1 and the new Mart has 1 extra Fire Pokémon. | Rerolls find more Fire Pokémon to play (Timewarped Kil'jaeden) |
| Ninetales | 4 | Whenever you take Recoil damage, undo it, gain +2 HP and give your other Fire Pokémon +1 HP. | Whenever you take Recoil damage, undo it, gain +2 HP, and your next Mart item this turn costs 1 less. | A negator that pays in money, not stats (Timewarped Archimonde) |
| Armarouge | 4 | Send Out: Discover a Fire or Psychic Pokémon. Recoil equal to its badge. | Send Out and Teleport: Discover a Fire or Psychic Pokémon. Recoil equal to its badge. | Discarding it turns Psychic's action into Fire's reward (dual-type rule) |

**Unchanged, because each stage already adds something:** Charmander and Charmeleon, Chimchar's line, Vulpix, Charcadet, Torkoal, Reshiram, Ho-Oh.

**Knock-on:** Mega Charizard X and Y keep everything Charizard does, so their text has to follow Charizard's.

## Dark

### Swap

**None fits yet.** Dark has no pure-Dark three-stage line except Zubat's, which is the lasting-buff pillar. The singles that suit Dark are Psychic/Dark (Spiritomb, Sableye), so a swap would break Psychic's layout. If you want one, it has to be paired with a Psychic change.

### New keyword: Retaliate (Avenge)

Retaliate is a working name, after the move whose power doubles when an ally has fainted.

| Term | Rule |
|---|---|
| **Retaliate (X): (effect)** | After X other friendly Pokémon faint in combat, the effect happens and the count starts again. The Pokémon must be alive to trigger it. |
| **What counts** | Tokens and Pokémon that return with Sturdy both count, since they are fainting. |

Dark owns the cards that build on Retaliate. Like other triggers, it can still appear on any type.

### Restacked lines and keywords

| Card | B | Current | Draft | New hook (BG model) |
|---|---|---|---|---|
| Crobat | 4 | Aftermath: your Dark Pokémon have +2 Atk for the rest of the game, wherever they are. | Aftermath and Retaliate (3): your Dark Pokémon have +1 Atk for the rest of the game, wherever they are. | Lasting buffs while it's alive, not only when it faints (Nerubian Deathswarmer, Avenge) |
| Zweilous | 5 | Aftermath: get 2 random Mart items. | Aftermath and Retaliate (3): get a random Mart item. | Items while it's alive (Deathly Striker) |
| Hydreigon | 6 | Sweep. Aftermath: get 2 random Mart items. Whenever another friendly Pokémon faints, gain +3/+3. | Sweep. Aftermath: get 2 random Mart items. Retaliate (2): get a random Mart item. Whenever another friendly Pokémon faints, gain +3/+3. | Keeps Zweilous' Retaliate, at a lower count |
| Absol | 4 | Whenever you summon a Pokémon in combat, give it +3/+3. | Stealth. Whenever you summon a Pokémon in combat, give it +3/+3. | The engine survives to buff the tokens (Timewarped Jungle King) |

**Unchanged, because each stage already adds something:** Zubat and Golbat, Purrloin's line, Houndour's line, Deino, Darkrai.

**Still unassigned** from the list of missing Undead and Beast interactions: payoffs for summons that don't fit, copying Aftermath effects, payoffs when Sturdy returns a Pokémon, doubling the stats of summons, and permanent growth from combat deaths.

## Other new keywords

| Keyword | BG source | Draft rule | Where |
|---|---|---|---|
| **Stealth** (name open) | Stealth | Can't be attacked until it attacks. If every enemy Pokémon has Stealth, they all lose it. | Single cards, Absol first |
| **Resilient** | Resilient | **Needs your rule.** Our card database has no definition for it. | All four Resilient minions in the pool are Demons, so Fire is the natural home. Pidgeot would remove it too, as its BG model Sin'dorei Straight Shot does. |

Neither breaks design rule 1: Stealth doesn't ignore Follow Me, it only limits targets.

## Needs updating if locked

1. GDD §6.3 E lists Avenge and Stealth as left out. Move them into the glossary.
2. `docs/cards-fire-water-grass.md`, `docs/cards-psychic-fighting-dark.md`, `tools/roster_check.py` (the swap), `src/core/effects.ts`, then the tests.
3. **New engine hooks:** a game-long Recoil count, an extra Mart slot on reroll, item discounts, Heatmor's button, a Retaliate count in combat, and Stealth targeting.
