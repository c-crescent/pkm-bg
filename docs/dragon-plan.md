# Dragon plan (0.7)

> **Locked by the user, 2026-12-21.** The user's picks, with each Battlegrounds original's text written out in the game's terms ([types-bg.md](types-bg.md), Terms). Names and text are from `docs/reference/` (patch 37.2.2, legacy marked). Pokémon suggested by Claude and accepted by the user (2026-12-21); no legendaries below Badge 5 (user); Draconic Warden is a legendary (user).

**Identity** ([types-bg.md](types-bg.md)): Debut and Rest growth, plus Mart items. Battlegrounds' 29 Dragons count end of turn 8, Battlecry 7, Tavern spells 5 and Start of Combat 4.

## Cards

The layout is 2-3-4-5-4-3 (21 cards).

| Badge | Battlegrounds card | Stats | Text, in the game's terms | Pokémon |
|---|---|---|---|---|
| 1 | Scarlet Survivor | 3/3 | Training (reach 6 Atk): gain Stalwart for good. | Bagon |
| 1 | Glim Guardian (legacy) | 1/4 | Charge: gain +2 Atk. | Gible |
| 2 | Tarecgosa | 4/4 | This keeps the combat keywords and stats it gains in combat, for good. | Tyrunt |
| 2 | Electric Synthesizer | 3/4 | Debut and Prankster: give your other Dragons +1/+1. | Deino |
| 2 | Bronze Warden (legacy) | 2/1 | Stalwart. Sturdy. | Dratini |
| 3 | Timecap'n Hooktail | 1/4 | Whenever you use a Mart item, give your Pokémon +1 Atk. | Noibat (built, Flying/Dragon) |
| 3 | Blue Whelp | 1/5 | Charge: your Mart items give an extra +1 HP for the rest of the game. | Gabite |
| 3 | Amber Guardian | 3/2 | Taunt. Prankster: give another friendly Dragon +2/+2 and Stalwart. | Shelgon |
| 3 | Hired Mount (legacy) | 3/5 | Activate (₽2): get a random Chromadrake. | Druddigon |
| 4 | Persistent Poet | 2/3 | Stalwart. Neighbouring Dragons keep the combat keywords and stats they gain in combat, for good. | Dragonair |
| 4 | Runic Arcanist | 2/4 | Prankster: use Exp. Share twice. The card uses it, not the player, so it doesn't count for Water. | Dracozolt |
| 4 | Vaelastrasz | 6/6 | Charge: get a random Dragon. | Zweilous |
| 4 | Spirited Whimsydrake (legacy) | 4/4 | Debut: get a random Dragon. | Tatsugiri |
| 4 | Sky-hatch Runaway (legacy) | 4/7 | Activate (₽1): trigger a friendly Pokémon's Charge. | Tyrantrum |
| 5 | Kalecgos, Arcane Aspect | 4/12 | After you trigger a Debut, give your Dragons +3/+3. | Salamence |
| 5 | Ignition Specialist | 8/8 | Rest: get 2 random Mart items. | Hydreigon |
| 5 | Draconic Warden | 7/4 | Debut and Aftermath: get a random Chromadrake (tokens, below). | Zygarde (legendary, user, 2026-12-21) |
| 5 | Firescale Hoarder (Naga/Dragon) | 5/5 | Debut and Aftermath: get an Exp. Share. Water/Dragon (rule 10). An exception (user, 2026-12-21): it replaces no Water card, so Water's Pokémon number 22, with 5 at Badge 5. | Dracovish |
| 6 | Felfire Conjurer | 8/7 | Rest: your Mart items give an extra +1/+1 for the rest of the game. | Reshiram (built, Fire/Dragon) |
| 6 | Crimson Vindicator (legacy) | 9/7 | Stalwart. Double Hit. Charge: use Dragon Fang. The card uses it, not the player, so it doesn't count for Water. | Garchomp |
| 6 | Fire-Forged Evoker | 8/6 | Prankster: give your Dragons +2/+2. Improves by +2/+2 for good after you use a Mart item. | Dragonite |

Battlegrounds names: Mission is Training (user, 2026-12-21); Exp. Share is Shiny Ring ("Give your Pokémon +1/+1"); "for good" is "permanently".

**Lines:** Gible → Gabite → Garchomp (Badges 1, 3, 6: all Charge); Bagon → Shelgon → Salamence (1, 3, 5); Dratini → Dragonair → Dragonite (2, 4, 6: the Prankster build); Deino → Zweilous → Hydreigon (2, 4, 5); Tyrunt → Tyrantrum (2, 4). Noibat → Noivern is built (Noivern is Flying). The rest don't evolve.

### Normal's support card

Like Audino (Electric) and Dunsparce (Bug), it's a Normal card that's only in the lobby when Dragon is.

| Badge | Battlegrounds card | Stats | Text, in the game's terms | Pokémon |
|---|---|---|---|---|
| 4 | Nadina the Red (T6, legacy, neutral) | 8/4 | Aftermath: give 2 friendly Dragons Stalwart. At Badge 4, and 2 Dragons instead of 3 (user, 2026-12-21). Only when Dragon is in the lobby. | Drampa (user, 2026-12-21) |

**Drampa's old card goes to Terapagos** (user, 2026-12-21): Terapagos (Normal, legendary) becomes Brann Bronzebeard at Badge 5, 2/4, "Your Debut effects trigger twice." Drampa moves from Badge 5 to Badge 4, so Normal's layout becomes 2-3-4-10-5-3, with 27 cards. Everything that names Drampa as the Debut doubler moves to Terapagos: `effects.ts`, `shiny.ts` (the Shiny's text), `ai.ts` (the ×1.6), `ai-builds.ts` and `scripts/balance.ts`, `build-data.ts` (the dex number: Terapagos is 1024), the tests, and the notes in [types-bg.md](types-bg.md), [ai-plan.md](ai-plan.md) and [prototype.md](prototype.md) §3, rule 6.

### Tokens: Chromadrakes (for Draconic Warden and Hired Mount)

All five are legacy Tier 3 Dragons, and all five are the apple family. Never in the Mart. **3 of a token make its Shiny** (user, 2026-12-21), as 3 Zubat do.

| Battlegrounds card | Stats | Text, in the game's terms | Pokémon |
|---|---|---|---|
| Black Chromadrake | 4/6 | Debut: your Mart items give an extra +1 HP for the rest of the game. | Hydrapple |
| Blue Chromadrake | 4/4 | Debut: get a random ₽2 Mart item. | Dipplin |
| Bronze Chromadrake | 5/3 | Debut: give your other Dragons +3/+1. | Flapple |
| Green Chromadrake | 3/5 | Debut: give your other Dragons +1/+3. | Appletun |
| Red Chromadrake | 6/4 | Debut: your Mart items give an extra +1 Atk for the rest of the game. | Applin |

## Items

- **Leftovers (Echoing Roar) is replaced by Dragon Fang** (Mighty Dragonbreath, legacy Tier 4; Badge 4, ₽2, user, 2026-12-21): "Give your Pokémon +3/+2. Repeat for your Dragons. Repeat for your Pokémon with Stalwart." Only Dragon lobbies get it (user, 2026-12-21). Crimson Vindicator uses it too.
- Still parked for Dragon ([items.md](items.md) §5): Haban Berry, Draco Plate and Dragonstorm.

## Builds

- **Debut:** Kalecgos + Terapagos (Brann) + Debut cycling.
- **Prankster:** Fire-Forged Evoker + Flying (Pirates) + Mart-item scaling. Persistent Poet makes the stats permanent. Tarecgosa early.
- **Charge in combat:** Crimson Vindicator + Mart-item scaling. Persistent Poet makes the stats permanent. Tarecgosa early.

## Trainers

Each skill is its hero power, adapted to the game (user, 2026-12-21). Armor is the hero's.

| Trainer | Skill | Kind | Cost | Armor | Text | Battlegrounds |
|---|---|---|---|---|---|---|
| Iris (Dragon) | Fighting Spirit | active | ₽1 | 10 | Opens at Badge 4: Discover a Dragon (at your badge or lower). | Alexstrasza, Queen of Dragons. Worded like Bea's *Crossroads* |
| Clair (Dragon) | Rising Current | passive | 0 | 17 | Whenever the Mart is refreshed, the free refresh at the start of your turn included, it offers an extra Dragon. | Ysera, Dream Portal |
| Lyra (neutral) | How It's Done | active | ₽0 | 12 | Once per game, summon an exact copy of a friendly Pokémon (a Shiny's copy is Shiny). The copy is free: it takes no card from the pool. | Zerek, Master Cloner, Cloning Gallery |
| Serena (neutral) | Upgrades, People! | active | ₽1 | 16 | Choose a Pokémon in the Mart, then Discover a Pokémon one badge higher to replace it, even above your badge (a Badge 6 one Discovers a Badge 6, as Rare Candy does). | Galakrond, Galakrond's Greed |
| Drasna (neutral) | At That Age | active | ₽0 | 10 | Opens on turn 3: trigger a friendly Pokémon's Debut. | Shudderwock, Snicker-snack |

## Rules (user, 2026-12-21)

1. **Dragon Fang is Dragon's only item.** Leftovers leaves the game, so the lobbies without Dragon have one Badge 3 item fewer.
2. **Keeping combat gains** (Tyrunt, and Dragonair's neighbours) keeps everything gained in combat, Prankster buffs included. Dragon Ascent's copy keeps nothing: it is gone after combat (user, 2026-12-21). A Shiny keeps twice as much. What it keeps carries through evolving, as taught effects do.
3. **Bagon's Training** counts every Atk. If it reaches 6 Atk in combat, it has Stalwart for the rest of that combat and loses it after. If it reaches 6 Atk out of combat, it keeps Stalwart.
4. **Garchomp's Dragon Fang** is a Mart item, so Reshiram's extra +1/+1 (and any other "your Mart items give an extra" effect) applies to it. It doesn't count for Water, because the card uses it, not the player.
5. **"Get a random Dragon"** (Zweilous, Tatsugiri) draws from the Dragons in the lobby, Reshiram, Noibat and Dracovish included. Never a token, never itself (Bug's rule 2).
