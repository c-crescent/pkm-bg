# Plan: Dragon decoupled, and dual types cut back (before 0.4)

> **Draft (2026-12-19), for the user to verify.** The user decided (2026-12-19): 0.4 stays **Electric**, but first **Dragon is decoupled from the other types**. That takes a second rework: **dual types are severely limited. Most cards are one type, unless their mechanics actually help both types.**
> Later, Dragon becomes its own type modeled on Battlegrounds' Dragons, Electric becomes Murlocs, and Ground becomes a type that is only in this game. Those changes are not in this plan.

## The rule (proposed wording)

> A Pokémon has a second type only when its own effect is a payoff or an enabler for that type's core (types-bg.md, "Types"), so that both types want it. The Pokémon's real types don't decide it.

From the rule:

- **Normal is never a second type.** No card or item names "Normal Pokémon", so the Normal on Litleo, Pyroar and the others does nothing.
- **Dragon is never a second type** until Dragon is its own type. Each type's legendary Badge 6 card (Reshiram, Palkia, Koraidon, Giratina, Rayquaza) loses Dragon, so "Fire's Dragon boss" and the like go away.
- **A type that isn't built yet** (Steel, Bug, Psychic, Electric, Ground) has no core in the game, so a second type of one of those helps nothing yet. It is dropped now, and added back if that type's design wants a card that links the two types. The exception is Magnet Pull, which names Steel in its text (see below).

## What a second type does today

A second type is not just a label. Today it counts for:

- payoffs: "your X Pokémon", "after you play an X Pokémon", "X Pokémon in the Mart";
- Mart filters (Squawkabilly), Discover (Celebi, Bea), "get a random X Pokémon" (Cyclizar, Ferrothorn, Soft Sand);
- the lasting buffs per type (Murkrow, Honchkrow);
- the AI's type count.

The lobby goes by a card's **main** type (its section), so no card leaves or joins a lobby. What changes is how much each card counts for other types.

## The audit: 68 of 153 cards are dual-type

### Keep (5)

| Card | Types | Why both types want it |
|---|---|---|
| Farfetch'd | Normal/Flying | Its bonus to Mart items feeds Flying's Feathers. |
| Squawkabilly | Normal/Flying | A Flying-only card that fills the Mart with Flying Pokémon; Flying payoffs should count it. |
| Scovillain | Grass/Fire | It is already in both types' lists. Fire's Incinerate eats the Mart Pokémon that Grass buffs. |
| Ferroseed | Grass/Steel | Magnet Pull (Steel's core), and it merges onto Steel and Grass. |
| Dhelmise | **Dark/Steel** (was Dark/Grass) | It merges onto Steel and Dark Pokémon. Grass plays no part in its effect, and Steel does. |

### Borderline: one type is proposed, the user decides (6)

| Card | Types | For keeping both | Proposed |
|---|---|---|---|
| Charizard | Fire/Flying | It pays off Mart items (Feathers), but only Fire gets the reward. | Fire |
| Ho-Oh | Fire/Flying | The same: Mart items trigger it, and Fire gets the reward. | Fire |
| Bombirdier | Flying/Dark | Its Aftermath helps Honchkrow, but Honchkrow counts any Aftermath, whatever its type. | Flying |
| Lucario | Fighting/Steel | Stalwart is Steel's core; review it at Steel. | Fighting |
| Larvesta | Fire/Bug | Taunt is Bug's (Beasts); review it at Bug. | Fire |
| Ferrothorn | Grass/Steel | Its line, Ferroseed, keeps Steel. Its own effect (Taunt, Aftermath: get a Grass Pokémon) helps only Grass. | Grass |

### One type only (57)

- **Normal:** Chatot, Indeedee, Cyclizar, Drampa, Oranguru.
- **Fire:** Litleo, Numel, Camerupt, Pyroar, Oricorio (Baile Style), Volcanion, Volcarona, Reshiram.
- **Water:** Delibird, Quaquaval, Greninja, Palkia.
- **Grass:** Deerling (Summer Form), Deerling (Winter Form), Sawsbuck, Kartana, Tropius, Zarude, Celebi.
- **Fighting:** Hawlucha, Iron Hands, Virizion, Koraidon.
- **Dark:** Houndour, Houndoom, Honedge, Doublade, Aegislash, Murkrow, Honchkrow, Alolan Rattata, Rotom, Marshadow, Hoopa, Giratina, Yveltal, and the Zubat token.
- **Flying:** Skarmory, Doduo, Dodrio, Swablu, Wingull, Cramorant, Pelipper, Noibat, Altaria, Noivern, Rayquaza, Flamigo, Rufflet, Corviknight, Braviary.

If the borderline cards go to one type, 5 of 153 cards stay dual-type (it was 68).

## What the game loses (expected, no tuning before 0.9)

Each type's payoffs count fewer cards from other types. The biggest losses:

- **Flying payoffs** (Pelipper, Noivern, Rayquaza, Flamigo, Squawkabilly) no longer count these 11 cards from other types: Charizard, Ho-Oh, Oricorio, Murkrow, Honchkrow, Yveltal, Zubat, Tropius, Hawlucha, Delibird, Chatot.
- **Fire payoffs** keep only Scovillain from other types, and lose Houndour and Houndoom.
- **Grass payoffs** lose Virizion and Dhelmise. **Water payoffs** lose Volcanion, Wingull, Pelipper and Cramorant.

Because of this, every type reads more clearly as itself: you can tell a card's type with its name hidden.

## Work, in order

1. **User:** the borderline cards, and the questions below.
2. **types-bg.md:**
   - Rewrite each section's `**Types:**` line. `scripts/build-data.ts` builds `cards.json` from them.
   - Remove the "Dragon boss" sentences and the note under Normal that dual types "fit Normal" (decided earlier, superseded by this rule).
   - Add the rule as a decision.
3. **Code:**
   - Rebuild the data.
   - Take Dragon out of `NEUTRAL_TYPES` (`src/core/data.ts`).
   - Hide the empty Dragon tab in the Pokédex (`DEX_TYPES`, `src/ui/main.ts`). Steel's tab would show only Ferroseed and Dhelmise; decide whether it stays.
   - Run the tests. Some tests may rely on a card's second type, such as Zubat being Flying or Charizard counting as Flying. Fix the tests; the cards stay as written.
4. **Other docs:**
   - GDD: lines 69, 78 and 392.
   - HANDOFF: the Dragon layout "0-1-4-6-6-4", and the "Dragon is never a rolled type" summary.
   - roadmap.md: the "Second types: Dragon…" item in "What a type release contains".
   - spells-bg.md: "does not work on our Dragon bosses".
   - electric-plan.md: Iron Hands and Rotom lose Electric; question 4 ("Electric's Dragons") goes.
   - CHANGELOG.
5. **AI:** run `npm run ai-duel` once to check that no build falls apart now that it counts fewer types.

## Questions for the user

1. **The borderline 6:** keep any of them dual-type?
2. **Dhelmise:** Dark/Steel, or Dark only?
3. **Pokémon whose real type is Dragon** (Reshiram, Palkia, Koraidon, Giratina, Rayquaza, Noibat, Noivern, Altaria, Cyclizar, Drampa): do they stay in their current types as single-type cards, or are they swapped for other Pokémon now, so the Dragon type can have them later?
4. **Pokédex:** hide the Dragon and Steel tabs until those types are built?
