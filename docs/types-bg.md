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

## Normal (draft)

21 cards at 2-3-4-5-4-3. The user gives the mechanics and picks the Pokémon. **Stats and text copy the Battlegrounds card** (stats from `hsbg-cards.json`), written in the game's terms; the user wrote the four cards with no Battlegrounds name. An evolution keeps its previous stage's effect and adds its own.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Munchlax | 2/3 | Training (buy 4 cards): gain +4/+4. | The user's card |
| 1 | Chatot | 2/3 | Training (fill your board): give your Pokémon +2/+1. | Patron Gatherer (T1) |
| 2 | Smeargle | 3/3 | Training (buy 5 cards): Discover a Badge 4 Pokémon. | Obsessive Artisan (T2) |
| 2 | Kecleon | 1/1 | Runaway: Discover a Badge 1 Pokémon. Improves by 1 badge at the start of each turn it's on your board (up to Badge 6). | Patient Scout (T2) |
| 2 | Audino | 2/1 | Aftermath: give a friendly Pokémon Stalwart. | The user's card |
| 3 | Zangoose | 1/1 | Toxic. | Deadly Spore (T3) |
| 3 | Snorlax | 2/3 | Training (buy 4 cards): gain +4/+4. Send Out: get 2 Poké Dolls. | Munchlax + Iron Groundskeeper (T3, 2/2) |
| 3 | Farfetch'd | 4/5 | Send Out: choose one: your Mart items give an extra +2 Atk for the rest of the game, or +2 HP. | Intrepid Botanist (T3) |
| 3 | Kangaskhan | 1/5 | Avenge (3): give adjacent Pokémon +2/+2 permanently. | The user's card |
| 4 | *5 slots* | | Support for the 5 tribes in the lobby; rotates with the lobby. | *Later* |
| 5 | Drampa | 2/4 | Your Send Out effects trigger twice. | Brann Bronzebeard (T5) |
| 5 | Castform | 1/5 | Your Rest effects trigger twice. | Drakkari Enchanter (T5) |
| 5 | Ditto | 1/7 | Your Aftermath effects trigger an extra time. | Titus Rivendare (T5) |
| 5 | Bouffalant | 6/2 | Aftermath: destroy the Pokémon that knocked this out. | Leeroy the Reckless (T5) |
| 6 | Oranguru | 6/6 | Cards other than Pokémon that you use on a friendly Pokémon trigger twice. | Balinda Stonehearth (T6) |
| 6 | Tauros | 6/7 | Send Out: Discover a Mart item. | Rodeo Performer (T5, 3/4), buffed for Badge 6 |
| 6 | Regigigas | 10/10 | Send Out: get a random Badge 5 Pokémon. | The user's card |

**Notes:**
- **Poké Doll** is Battlegrounds' Fortify word for word ("+3 HP and Follow Me"), so Snorlax gets Poké Dolls.
- **Snorlax is 2/3,** not Iron Groundskeeper's 2/2, because an evolution never has less Atk or HP than its previous stage.
- **Tauros** is 6/7 (user's buff), because Rodeo Performer's 3/4 is a Tier 5 body.
- **Munchlax's +4/+4 happens once** (user), so it's written as Training.
- **Snorlax keeps the Training count** from the Munchlax copies it evolved from (user).
- **Oranguru covers every card that isn't a Pokémon** (user): Mart items, Moves, Gems, Poké Dolls and the rest.
- **Kecleon only improves on the board** and stops at Badge 6 (user).
- **Avenge** is new to the game and still needs a themed name.
- **Training** is the game's name for Mission.

## Fire (Demons, next)

Core: damage your own hero for power (Recoil), and eat Tavern minions (Consume). 21 cards at 2-3-4-5-4-3. Waiting for the user's mechanic list.
