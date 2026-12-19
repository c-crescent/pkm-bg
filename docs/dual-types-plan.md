# Plan: Dragon decoupled, and dual types cut back (before 0.4)

> **Draft, revised 2026-12-19 with the user's answers.** 0.4 stays **Electric**, but first **Dragon is decoupled from the other types**. That takes a second rework: **dual types are severely limited. Most cards are one type, unless their mechanics actually help both types** (user).
> Later, Dragon becomes its own type modeled on Battlegrounds' Dragons, Electric becomes Murlocs, and Ground becomes a type that is only in this game. Those changes are not in this plan.

## The rules

1. **Most cards have one type.** A second type stays only when the card's mechanics help both types. The Pokémon's real types don't decide it.
2. **A Battlegrounds original with two tribes gives two types (user, from Yveltal).** If the Battlegrounds card is in two tribes, the card has both matching types. **Steel works the same way (user, 2026-12-19):** only the two Magnet Pull cards whose originals are Mechs keep it (Ferroseed, and Dhelmise). The other Steel cards lose it. Steel had been kept for all of them (an earlier answer, superseded).
3. **Dragon only where the Battlegrounds original is a Dragon (user).** Any other Dragon on a type's legendary Badge 6 card (its "boss") is removed, and the card is **replaced** by a Pokémon that isn't a Dragon.
4. **Normal is never a second type.** No card names "Normal Pokémon", so it does nothing there.
5. **Nothing is hidden in the Pokédex (user).** The Dragon tab shows Reshiram, Noibat, Noivern, Altaria, Cyclizar and Drampa; the Steel tab shows Ferroseed and Dhelmise.

## Battlegrounds originals with two tribes

Every card's original was checked (`docs/reference/`, current card first):

| Card | Now | Original | Tribes | Gives |
|---|---|---|---|---|
| Scovillain | Grass/Fire | Flaming Enforcer | Elemental/Demon | Grass/Fire, no change |
| Reshiram | Fire/Dragon | Felfire Conjurer | Demon/Dragon | Fire/Dragon, **the only boss that keeps Dragon** |
| Ferroseed | Grass/Steel | Technical Element | Elemental/Mech | Grass/Steel, no change |
| Dhelmise | Dark/Grass | Prosthetic Hand | Undead/Mech | **Dark/Steel** (it merges onto Steel and Dark) |
| Yveltal | Dark/Flying | Dead Sea Ravager | Undead/Pirate | Dark/Flying, no change; it **replaces Rayquaza in Flying's list** |
| Noibat | Flying/Dragon | Timecap'n Hooktail | Dragon/Pirate | Flying/Dragon, no change |
| Litleo | Fire/Normal | Ominous Seer | Demon/Naga | Fire for now; to be replaced later |

## The result, card by card (68 dual types now)

### Dual types that stay (6)

Each has an original with two tribes: Ferroseed (Grass/Steel), Dhelmise (now Dark/Steel), Scovillain, Reshiram, Yveltal and Noibat.

Farfetch'd and Squawkabilly become **Normal only** (user, 2026-12-19): their originals are neutral. Squawkabilly still appears only with Flying in the lobby.

### Replaced: Dragon bosses whose original isn't a Dragon (4)

| Card | Section, badge | Original | What happens |
|---|---|---|---|
| Palkia | Water, 6 | Groundbreaker (Naga) | A new Water Pokémon, with the same card. Suggestions below. |
| Koraidon | Fighting, 6 | Sanguine Champion (Quilboar) | A new Fighting Pokémon, with the same card. Suggestions below. |
| Giratina | Dark, 6 | Catacomb Crasher (Undead) | A new Dark Pokémon, with the same card. Suggestions below. |
| Rayquaza | Flying, 6 | Hooktusk, Master Marauder (Pirate) | **Leaves the game, card and all.** Yveltal takes its place in Flying's list. |

By rules 1 and 2, a replacement has one type.

#### Suggested replacements (user asked; for the user to pick)

Legendaries or Mythicals for Badge 6, none of them Dragons, and none already in the game (Kyogre and Darkrai are). The first in each list is the one recommended.

| Card | Suggestion | Real types | Why |
|---|---|---|---|
| Palkia's (Water, 6/4) | **Manaphy** | Water | The Prince of the Sea, which gathers sea Pokémon around it. Fits "after you play a Water Pokémon, gain +1/+1". |
|  | Suicune | Water | It purifies water. A Legendary with only Water as its type. |
|  | Keldeo | Water/Fighting | It takes its Resolute Form when it resolves to fight, which fits "improves". It would be Water only. |
| Koraidon's (Fighting, 9/4) | **Buzzwole** | Bug/Fighting | An Ultra Beast that drinks blood, for a card copied from Sanguine Champion, which strengthens Blood Gems (the game's Gems). It would be Fighting only. |
|  | Zamazenta | Fighting (Hero of Many Battles) | The legendary Fighting hero. |
|  | Urshifu (Single Strike Style) | Fighting/Dark | It hits hard and takes hits badly, as 9/4 does. It would be Fighting only. |
| Giratina's (Dark, 4/10) | **Pecharunt** | Poison/Ghost (Dark in this game) | It controls the Loyal Three, Okidogi among them (already in Fighting), with its poisoned mochi. That fits a card that pays off summoning more than your board holds. |
|  | Spectrier | Ghost (Dark in this game) | Calyrex's ghostly steed. |
|  | Ting-Lu | Dark/Ground | Very bulky, which fits 4/10. It would be Dark only. |

### Dragon only, until Dragon is its own type (4)

**Noivern, Altaria, Cyclizar and Drampa keep their second type, Dragon, as their only type** (user, 2026-12-19; subject to change later). They stay in their current lists (Flying, Normal) until Dragon has its own.

- **They don't appear in the Mart:** Dragon is never one of the lobby's types, and a card needs one of its types in the lobby.
- **Altaria and Noivern still come from triples:** an evolution ignores the lobby (`tripleResult`), so three Swablu still make Altaria, and three Noibat make Noivern. A Dragon card's copies are never in the pool, so selling one doesn't put a copy back.
- **Cyclizar and Drampa have no way into a game.** Normal loses its doubler for Debut (Drampa) and Cyclizar, so 22 of Normal's 24 cards are left in the Mart.
- **Flying's Mart** loses Altaria (Badge 4), Noivern (Badge 6) and Rayquaza, and gains Yveltal: 19 cards in the Mart, 2 of them at Badge 6 (Braviary, Yveltal).
- Noivern's and Altaria's text still names Flying Pokémon, and stays as written.
- **The AI:** Drampa is a helper in 6 builds, Altaria in one, and Noivern and Rayquaza are Flying payoffs (`ai-builds.ts`). Remove them where the AI looks for them, or leave them: a card that never appears does no harm. Check with ai-duel.

### To be replaced later (1)

**Litleo** (Fire, Badge 1; its original, Ominous Seer, is Demon/Naga) is marked to be replaced later (user, 2026-12-19). Until then it is **Fire only**, since Normal is never a second type.

### One type only (58)

- **Normal:** Chatot, Farfetch'd, Indeedee, Squawkabilly, Oranguru.
- **Fire:** Litleo, Numel, Camerupt, Pyroar, Charizard, Larvesta, Oricorio (Baile Style), Volcanion, Volcarona, Ho-Oh.
- **Water:** Delibird, Quaquaval, Greninja.
- **Grass:** Deerling (Summer Form), Deerling (Winter Form), Sawsbuck, Kartana, Ferrothorn, Tropius, Zarude, Celebi.
- **Fighting:** Hawlucha, Lucario, Iron Hands, Virizion.
- **Dark:** Houndour, Houndoom, Honedge, Doublade, Aegislash, Murkrow, Honchkrow, Alolan Rattata, Rotom, Marshadow, Hoopa, and the Zubat token.
- **Dragon:** Noivern, Altaria, Cyclizar, Drampa (see above).
- **Flying:** Skarmory, Corviknight, Doduo, Dodrio, Swablu, Wingull, Cramorant, Pelipper, Rufflet, Flamigo, Bombirdier, Braviary.

Charizard, Ho-Oh, Bombirdier, Larvesta, Lucario and Ferrothorn were borderline in the first draft. Their originals are each in one tribe, so rule 2 doesn't apply. The same goes for the Steel cards that lose Steel: Kartana, Ferrothorn, Lucario, Honedge, Doublade, Aegislash, Skarmory and Corviknight.

In all: 6 stay dual-type, 4 bosses are replaced or removed, and 58 become one type. 6 + 4 + 58 = 68.

## Lobbies: any of a card's types (user)

**A card is in the lobby when any of its types is (user, 2026-12-19).** Dual types are now rare, so a card no longer needs its main type in the lobby. Before, the main type (its section) decided it, and a second type didn't count. Normal is always in. A card that only appears with a given type in the lobby (Squawkabilly with Flying) still needs that type.

- **Yveltal** appears when Dark **or** Flying is in the lobby. Listed in both types' lists, it fits both.
- **Scovillain** appears with Fire or Grass. Today it needs Grass.
- **Reshiram and Noibat** don't appear because of Dragon until Dragon is a type of its own, since Dragon is never one of the lobby's types. **Ferroseed and Dhelmise** appear in Steel lobbies too once Steel is a type of its own; until then, only their other type counts. Ferroseed keeps Steel while Ferrothorn, its evolution, loses it, so the two stages differ in type.
- **The code:** `inRotation` (`src/core/game.ts`) checks `c.types` against the lobby's types and Normal. It no longer checks `c.section`, nor `NEUTRAL_TYPES`: that list holds Dragon as always in play, so Reshiram and Noibat would appear in every lobby. A card's section stays as it is: the Pokédex and the AI still use it to group cards. A card in two lists still belongs to the later one there, so Yveltal is grouped with Flying.
- **Tests:**
  - "a card is in the lobby by its main type only" is turned around, to check that any of a card's types counts.
  - `LOBBY_CARDS` in `tests/game.test.ts` filters by every type of a card, not its section.
- **Docs that say "by a card's main type":**
  - electric-plan.md: "The lobby goes by a card's main type".
  - roadmap.md: under 0.3, "by a card's main type".
  - The comment on `inRotation`.

## What else changes

- **Rayquaza's card goes.** Hooktusk's effect leaves the game: Discover gives your Flying Pokémon +2/+2, improved by each Shiny you've played. These go with it:
  - its code in `effects.ts`, `game.ts`, `lasting.ts` and `shiny.ts` (the count of Shinies played, if nothing else uses it);
  - Skarmory's note "playing it counts for Rayquaza";
  - Rayquaza in the Flying AI build (`ai-builds.ts`, ai-plan.md).
- **The replaced Pokémon:** a card's name is its key in several places, all changed by the same rename:
  - `effects.ts`, `shiny.ts`, `ai-builds.ts`, `ai.ts` and `scripts/balance.ts`;
  - the Pokédex numbers in `scripts/build-data.ts`;
  - the tests;
  - ai-plan.md and animations-todo.md.
- **Magnet Pull has fewer places to merge.** Ferroseed merges onto Steel and Grass Pokémon, Dhelmise onto Steel and Dark. Ferroseed and Dhelmise are now the only Steel Pokémon, so in practice each can merge onto the other, and onto its own type. Before, they could also merge onto Kartana, Ferrothorn, Lucario, the Honedge line, Skarmory and Corviknight (`effects.ts`, `magnet`). Their text stays as written.
- **Each type's payoffs count fewer cards from other types.** Flying loses the most: Charizard, Ho-Oh, Oricorio, Murkrow, Honchkrow, Zubat, Tropius, Hawlucha, Delibird and Chatot stop counting as Flying. No card changes for this before the 0.9 balance pass (roadmap).
- **Docs:**
  - types-bg.md: the `**Types:**` lines, the boss sentences ("Reshiram is Fire's Dragon boss" stays, the other three go), and the old note that dual types "fit Normal" goes.
  - GDD: lines 69, 78 and 392.
  - HANDOFF: the Dragon layout "0-1-4-6-6-4".
  - roadmap.md: the "Second types: Dragon…" item.
  - spells-bg.md: "does not work on our Dragon bosses", since Reshiram and Noibat are the only Dragon cards left in other types.
  - electric-plan.md: Iron Hands and Rotom lose Electric; question 4 ("Electric's Dragons") goes.
  - CHANGELOG.

## Work, in order

1. **User:** the Pokémon for Palkia's, Koraidon's and Giratina's cards.
2. **types-bg.md:** the Types lines, a decision for the lobby rule, the replaced rows, Yveltal in Flying's list in place of Rayquaza, and these rules as a new decision.
3. **Code:**
   - Rebuild the data.
   - Change the lobby rule in `inRotation`.
   - Rename the replaced cards throughout.
   - Remove Rayquaza's effect.
   - Run the tests. Fix the ones that relied on a second type or on Rayquaza; the cards stay as written.
4. **AI:** the Flying build without Rayquaza; one `npm run ai-duel` run to check that no build falls apart.
5. **The other docs and the CHANGELOG.** Then 0.4 Electric goes on as planned.

## Questions for the user

1. **The Pokémon** for the Palkia, Koraidon and Giratina cards (suggestions above).

Settled (user, 2026-12-19):
- A card is in the lobby when any of its types is.
- Steel stays only on the two Magnet Pull cards whose originals are Mechs.
- Noivern, Altaria, Cyclizar and Drampa become Dragon only, subject to change later.
- Litleo is to be replaced later.
- Farfetch'd and Squawkabilly become Normal only.
