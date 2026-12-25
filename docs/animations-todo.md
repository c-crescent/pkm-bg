# Animations

What still has no animation, and which Runaway cards get one of their own.

The pieces to reuse, all in `src/ui/main.ts`: emblem glow (`light`), stat bumps (`noticeStats`), card flights (`fly`), arrivals (`noticeArrivals`), the Poké Ball (`sendOuts`), the combat faint and damage numbers (`fainting`, `splats`), keyword edges (`turns`), a shot at a single target (`shoot`, `struck`), and a trainer skill's beat (`onPassive`).

**No effect of its own** (user, 2026-12-19): a card that makes other effects trigger again (Terapagos, Castform, Ditto, Oranguru, Kyogre, Toxicroak, Arceus) gets no effect and no bolt; what it repeats is what shows.

## To do

- [ ] **Discard**: the card vanishes from the hand. *Sabrina, every "discard a card to…" Activate, and linked cards*

## Runaway: which cards get their own effect

The user decides this for each card (2026-12-19). Whenever a Runaway effect is added, add a row and ask. An effect is subtle and made for that card; the sold card does not stay on the field.

| Card | Runaway | Already shows | Own effect? |
|---|---|---|---|
| Kecleon | Discover a Pokémon, better each turn | The Discover opens | No |
| Deerling (Summer Form) | Your Pokémon get Atk, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of leaves |
| Deerling (Winter Form) | Your Pokémon get HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of snow |
| Sawsbuck | Your Pokémon get Atk and HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of both |
| Sunflora | Get a Sunkern | The Sunkern arrives in the hand | No |
| Celebi | Discover a Grass Pokémon with Celebi's stats | The Discover opens | No: the changed stats show in color on the options |
| Squawkabilly | Refresh the Mart with Flying Pokémon, then take a random one | The Mart refreshes and the Pokémon arrives in the hand | No |
| Tadbulb (0.5; Shoalfin Mystic) | Your Mart items give an extra +1/+1 for the rest of the game | Nothing else | Yes, short (user, 2026-12-20): it pops like a bubble where it was sold, and a small spark runs to each item in the Mart (`noteBubble`). With no item in the Mart it only pops; with reduced motion nothing plays |
| Pichu (0.5; Tad) | Get a random Electric Pokémon | The Pokémon arrives in the hand | No (user, 2026-12-20) |
| Abra (0.10; Zoatroid) | Get an Unown | The Unown arrives in the hand | No (user, 2026-12-23) |
| Girafarig (0.10; Wandering Willbreaker) | Get 2 linked Mart items | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
| Farigiraf (0.10; Faceless Operative) | Get 2 linked Psychic Pokémon | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
