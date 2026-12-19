# Plan: 0.4.0, Electric (Dragons)

> **Started 2026-12-19.** The user answered the questions (end of this file). This time the user picks from a list of the Battlegrounds Dragons grouped by mechanic, [electric-cards-bg.md](electric-cards-bg.md), instead of giving the mapping straight away. It still suggests no Pokémon.

## What 0.4 is

Electric joins the game as a whole type, as Flying did in 0.3 ([roadmap.md](roadmap.md), "What a type release contains"):

- 21 Mart cards at 2-3-4-5-4-3, with full evolution lines, their keywords and any tokens;
- Electric's Mart items;
- two trainers: Iono, who has been benched since the GDD, and a second one;
- the AI's Electric build;
- Electric joins the lobby pool, so each lobby draws 5 of 7 types;
- balance runs and the docs.

Electric is modeled on Battlegrounds' **Dragons**. Their cards are mostly about end of turn (8), Battlecry (7), Tavern spells (5) and Start of Combat (4). In the game's terms, Electric's core is **Debut and Rest growth, and Mart items** (types-bg.md, "Types"; the rebase gave the item synergy to Electric).

## Already decided or built

- **Terms** (types-bg.md, "Terms"): Battlecry is Debut, end of turn is Rest, Start of Combat is Prankster, Rally is Charge, Divine Shield is Stalwart, Tavern spell is Mart item, Activate stays Activate (₽n).
- **Cell Battery** (Dragonstorm, Badge 6, ₽3): "Give your Electric Pokémon 'Rest: gain +2/+2.'" It is written and built, but only offered when Electric is in the lobby, so it has never appeared. It works on Reshiram and Noibat only if they are Electric, which they are not.
- **Iono's draft skill** (GDD §4.1): *Volt Switch*, active, ₽1: "Reroll the Mart. The new Mart always has an Electric Pokémon, and it costs 1 less." Draft armor 9. It was written before trainers were remade from Battlegrounds hero powers, so it may need remaking (trainers-todo.md, "Benched").
- **Electric as a second type** is no longer on Iron Hands or Rotom: the dual-types rework (2026-12-19) made them Fighting and Dark only. A card is in the lobby when any of its types is.
- **Normal's support**: Drampa (Brann Bronzebeard: your Debut effects trigger twice) already serves a Debut type.

## Source material

Battlegrounds Dragon minions, Timewarped cards left out (`python3 tools/bg_search.py --type Dragon --kind minion --pool current '.'`, and `--pool legacy`):

| Pool | T1 | T2 | T3 | T4 | T5 | T6 |
|---|---|---|---|---|---|---|
| Current | 4 | 5 | 6 | 6 | 7 | 3 |
| Legacy | 10 | 11 | 12 | 15 | 18 | 9 |

That is more than enough for 2-3-4-5-4-3. The user picks the cards; this list is only where to look.

## Things to settle before the mapping

These come from Electric overlapping with what is already in the game:

1. **Mart items: Electric works with Flying** (user, 2026-12-19). Flying's Noibat (Timecap'n Hooktail, itself a Dragon) and Noivern pay off using Mart items, and Flying makes them (Feathers). Electric's item cards should feed that, and be fed by it. Water doesn't work with Mart items (user): its count and TMs are its own.
2. **"Your Dragons" becomes "your Electric Pokémon",** not "your Dragon Pokémon". Dragon stays only on Reshiram and Noibat. Cell Battery already follows this rule.
3. **Battlegrounds' Dragon tokens** (Whelps, Chromadrakes): whether Electric gets a token family depends on the cards the user picks (user).
4. ~~**Electric's Dragons:**~~ Gone with the dual-types rework (2026-12-19): Dragon is only on Reshiram and Noibat.

## Order of work

The same order as Flying, which shipped in a day:

1. **Card mapping (user).** The 21 Battlegrounds cards, the Pokémon for each, and the lines. Written into `docs/types-bg.md`, Electric, in the Flying table's format, with "How they work" notes for every rule question.
2. **Cards in the engine.** `npm run data`, an entry in `src/core/effects.ts` for each card, plus any new keyword or hook. Tests for each card's text, as for Flying.
3. **Items.** Cell Battery goes live. Any other Electric Mart items, TMs or Gems from the mapping go into `docs/items.md` (mapped from `docs/spells-bg.md`). The count table in spells-bg.md is updated.
4. **Trainers.** Iono's skill is **remade** from a hero power (user; planned later, after the cards), and a second Electric trainer is picked. Both get armor, following the Battlegrounds heroes rule (GDD §4.1). Updates go to `docs/trainers-todo.md`.
5. **Lobby.** Electric joins `LOBBY_POOL`, so lobbies draw 5 of 7. Check the tests that assume 6 types.
6. **AI build.** Electric's build goes into `docs/ai-plan.md` and `src/core/ai-builds.ts`, with a six-turn script in `PLANS` in `scripts/balance.ts` (the balance run stops without one). Checked with `npm run ai-duel`.
7. **Animations.** For each new trigger, check `docs/animations-todo.md`. A Runaway effect means asking the user whether it gets its own animation (CLAUDE.md).
8. **Balance:** no report until 0.9 (user, 2026-12-19). The build is checked with `ai-duel` only. Armor stays as it is until every type is in.
9. **Release.** Playtest, CHANGELOG, HANDOFF, roadmap, then commit `0.4.0`.

## Carried over from 0.3

- **Rules 31–45 in `docs/prototype.md` §3** are still unreviewed.
- **Auto-save:** each new player action Electric adds (a new Activate, a new kind of choice) must be a `Step` in `src/core/journal.ts`, or saves stop replaying.

## Decisions (user, 2026-12-19)

1. **Mapping:** this time, a list of the Battlegrounds Dragons grouped by mechanic to pick from: [electric-cards-bg.md](electric-cards-bg.md).
2. **Iono:** remade from a hero power, planned after the cards.
3. **Mart items:** Electric works with Flying. Water doesn't work with Mart items.
4. **Tokens:** depends on the cards picked.
5. **Balance:** no report until 0.9.
6. **Nothing else** goes in 0.4.
