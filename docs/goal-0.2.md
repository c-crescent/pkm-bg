# Goal for 0.2: evolutions as unique upgrades

> Written 2026-12-18. **This is the goal, not the design.** Nothing here is decided until the user picks it. It reopens two locked decisions: the evolution rule in [type-rework.md](type-rework.md) and the evolution rules in GDD §8.

## Goal

**Restructure the game design so that cards can have more varied effects, by giving evolutions more unique upgrades.**

## The problem today

The evolution rule says that **an evolution does at least everything its previous stage did, at least as well, plus something more.** That keeps evolving from ever feeling like a loss, but it costs a lot of design space:

- **A three-stage line spends three cards on one effect.** Charmander, Charmeleon and Charizard all say "After you play another Fire Pokémon, Recoil 1 and gain +2/+1", and each stage adds one clause. Totodile → Croconaw → Feraligatr, Froakie → Frogadier → Greninja and most other lines work the same way.
- **What the upgrade adds is mostly bigger numbers or one more clause,** for example "+1 Atk" becoming "+1/+1", or "every 6 Moves" becoming "every 4". The interesting decision is what to evolve, not what you get.
- **Card text grows with each stage,** so finals are the longest cards in the game and the hardest to read.
- **Shiny repeats the pattern:** it doubles the numbers (like a BG golden), so the last upgrade is more of the same too.

So the roster has far fewer distinct effects than cards (not yet counted by script), and much of the text budget goes to repeating earlier stages.

## What 0.2 changes

Evolving becomes an **upgrade with its own identity**, not a longer copy of the previous card. That frees each stage to do something different, so the same 137 cards can carry more varied effects.

Directions to choose from (one or a mix):

1. **Each stage gets a new effect.** An evolution keeps its line's theme (and the type's core), but its text doesn't have to contain the previous stage's text. A basic can be a cheap enabler, its middle stage a payoff, its final something else again.
2. **Evolving grants a chosen upgrade.** On evolving, pick one of a few upgrades for the evolved Pokémon (a keyword, a stat package, a stronger version of one clause, a new trigger). Each line has its own list.
3. **Evolution rewards become specific to the line.** The Present stays the default reward, but some lines replace it with a reward of their own (a Gem, an item, a Move, a buff to the board).
4. **Shiny becomes a unique upgrade too.** Instead of doubling, a Shiny gets an upgrade written for that card, the way Megas and G-Max forms already do.

## Scope

**In:**
- A new evolution rule to replace "does everything its previous stage did".
- Rewriting the text of evolution lines to fit it, type by type, as in the type rework.
- Any new keywords, upgrade lists or reward types the chosen direction needs, with art for the new ones.
- Updating GDD §8, `type-rework.md`, the card files, `effects.ts` and the tests.

**Out (stays locked unless the user reopens it):**
- The roster of 137 cards, the badges, the types and their cores.
- The evolution methods: triple, stone and Rare Candy.
- The economy, the lobby and the trainers.

## Done when

- The new evolution rule is written down and approved by the user.
- Every evolution line in the MVP follows it, and the card files, data and code agree (`npm run data`, `npm test`).
- A script counts the distinct effects in the roster, and the count is clearly higher than in 0.1.4.
- Evolving is still never a loss: an evolved Pokémon is worth at least as much as the copies it used.
- The user has playtested it.

## Open questions

1. Which direction (1–4 above), or which mix?
2. Should an evolution still have to be at least as strong as its previous stage, or only worth at least as much as the copies it used?
3. Does Shiny stay "double everything", or does it get unique upgrades too?
4. Rewrite every line in 0.2, or start with one or two types (Fire first, as in the type rework)?
