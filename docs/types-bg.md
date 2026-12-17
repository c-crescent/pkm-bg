# Types rebased on Battlegrounds (0.2, draft)

> Started 2026-12-18. **Approach (decided):** build all 11 types from their Battlegrounds tribe's mechanics first, then sprinkle the Pokémon themes and specifics back in. Until then this file uses Battlegrounds terms. Where it disagrees with [type-rework.md](type-rework.md), this file is newer.
> Counts come from `docs/reference/hsbg-cards.json` (patch 37.2.2): shop minions of Tier 1 or higher with text, Timewarped and Duos-only cards left out. A card counts once per mechanic it mentions.

## Terms

The game's existing names for the same Battlegrounds mechanics, to use when the themes come back:

| Battlegrounds | In the game today |
|---|---|
| Battlecry | Send Out |
| Deathrattle | Aftermath |
| End of turn | Rest |
| Start of Combat | Prankster |
| Rally (whenever this attacks) | Strike |
| Divine Shield | Stalwart |
| Reborn | Sturdy |
| Taunt | Follow Me |
| Venomous | Toxic |
| Windfury | Double Hit |
| Tavern spell | Mart item |
| Spellcraft | Move |
| Blood Gem | Gem |
| Consume (eat a Tavern minion) | Absorb |
| Avenge (after X friendly minions die) | none yet |
| Magnetic (merge onto a friendly minion) | none yet |

## Types

| Type | Tribe | Minions | What the tribe's cards do most (count) | Core in 0.2 (draft) |
|---|---|---|---|---|
| Fire | Demons | 25 | Tavern minions 7, hero damage 6, Deathrattle 5, Battlecry 5 | Damage your own hero for power, and eat Tavern minions |
| Water | Naga | 2 in this patch | Spellcraft (classic Naga) | Spellcraft, and a game-long count of spells cast |
| Grass | Elementals | 33 | Battlecry 7, sell 6, Tavern minions 4 | Buff Elementals in the Tavern, payoffs for playing and selling them |
| Psychic | Aberrations | 28 | Deity 13, discard 12 | Discard for power; the Deity is decided when we reach Psychic |
| Fighting | Quilboar | 23 | Blood Gem 21, Rally 7 | Make Blood Gems and raise what they give |
| Dark | Undead | 37 | Deathrattle 13, summon 10, Reborn 7, "this game" 5 | Reborn, Deathrattles, and Attack for the rest of the game |
| Bug | Beasts | 49 | Deathrattle 13, Taunt 12, summon 10 | Summon tokens on Deathrattle, and buff what you summon |
| Steel | Mechs | 35 | Divine Shield 11, Magnetic 9, Deathrattle 8 | Divine Shield and Magnetic |
| Flying | Pirates | 28 | Gold 10, Battlecry 5 | Extra Gold, and payoffs for buying and spending |
| Ground | Murlocs | 27 | cards in hand 10, Battlecry 8 | Venomous, buff cards in your hand, Battlecry payoffs |
| Electric | Dragons | 29 | end of turn 8, Battlecry 7, Tavern spells 5, Start of Combat 4 | Battlecry and end-of-turn growth, and Tavern spells |
| Normal | Neutral | 88 | Every mechanic, in small doses | Trigger doublers, generic payoffs, and cards that feed each tribe |

**Dragon** is a second type on late-game bosses of the other types, and cards can name it.

## Decided (2026-12-18)

1. **Consume moves to Fire** (Demons eat Tavern minions). The theming changes later.
2. **Psychic is out of the MVP.** The Deity question waits until we reach Psychic.
3. **Murlocs are the Venomous tribe,** so Toxic belongs to Ground.
4. **Normal is modeled on Battlegrounds' neutral minions:** the trigger doublers, generic payoffs, and cards that feed each tribe, all 11 of them.
5. **One type at a time, starting with Normal.** For each type the user gives the draft card mapping first; no card suggestions before that.
6. **Moved by the rebase:** the item synergy goes to Electric (Dragons), the Poochyena tokens to Bug (Beasts) and money to Flying (Pirates).

## Normal (draft mapping)

21 cards at 2-3-4-5-4-3; all but the 5 Badge 4 slots are mapped. The user gives the mechanics and picks the Pokémon. An evolution keeps its previous stage's effect and adds the one listed.

| Badge | Mechanic | Pokémon |
|---|---|---|
| 1 | 2/3. Gain +4/+4 after you buy 4 cards. | Munchlax (evolves into Snorlax) |
| 1 | Patron Gatherer | Chatot |
| 2 | Obsessive Artisan | Smeargle |
| 2 | Patient Scout | Kecleon |
| 2 | 2/1. Aftermath: give a friendly minion Divine Shield. | Audino |
| 3 | Deadly Spore | Zangoose |
| 3 | Iron Groundskeeper, plus Munchlax's effect | Snorlax |
| 3 | Intrepid Botanist | Farfetch'd |
| 3 | 1/5. Avenge (3): give adjacent minions +2/+2 permanently. | Kangaskhan |
| 4 | Support for the 5 tribes in the lobby; rotates with the lobby (later) | *later* (5 slots) |
| 5 | Brann Bronzebeard | Drampa |
| 5 | Drakkari Enchanter | Castform |
| 5 | Titus Rivendare | Ditto |
| 5 | Leeroy the Reckless | Bouffalant |
| 6 | Balinda Stonehearth | Oranguru |
| 6 | Rodeo Performer | Tauros |
| 6 | 10/10. Battlecry: get a random Tier 5 minion. | Regigigas |
