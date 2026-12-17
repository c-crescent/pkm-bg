# Goal for 0.2: no type chart, 11 types, unique evolutions

> Written 2026-12-18, **rebased the same day** on four directions from the user (below). **This is the goal, not the design.** Nothing past "Decided" is settled until the user picks it.
> It reopens three locked decisions: the 9+2 types with ×2 weakness (GDD §6.2, §3.3), the evolution rule in [type-rework.md](type-rework.md), and the evolution rules in GDD §8.

## Decided (by the user, 2026-12-18)

1. **No type advantage.** Attack damage no longer depends on type: no ×2 weakness, no triangles. A type is worth playing only for what its cards do.
2. **11 types + neutral.** Normal stays the one neutral type. Everything else is a full type with its own mechanical identity.
3. **Types are more mechanically unique, and evolutions stop being bigger numbers.** An evolution is an upgrade with its own effect, not a longer copy of its previous stage.
4. **Trainer skills change later.** They're out of 0.2's scope, even where a type change makes one stale.

## What this changes

### 1. The type chart goes

- Combat: `typeMultiplier` and "It's super effective!" are removed. Sweep's "uses the target's multiplier" (rule 11) has nothing left to use.
- **Type rotation (GDD §3.3) loses its basis.** It rolled whole triangles so every type had a counter. It needs a new rule (question 3).
- With no counters, a type's only defense against another is its own plan. Pidgeot and Smeargle (Normal) become the main answers to walls and to one huge Pokémon, so they matter more.

### 2. From 9+2 to 11+1

Today there are 10 non-Normal types: Fire, Water, Grass, Electric, Psychic, Fighting, Dark, Ground, Flying and Dragon (neutral today). Reaching 11 means:

- **Dragon becomes a full type** (no longer neutral, so it rotates like the others), unless you say otherwise.
- **One more type**, split out of a group that's folded today (question 1).
- The MVP now has 6 full types plus Normal; Electric, Ground and Flying are post-MVP. The 11th type and the MVP's size are question 4.

### 3. Every type gets a sharper identity

The type rework already gave 7 types a core and a secondary mechanic. 0.2 checks them against a stricter bar: **no two types share a payoff pattern**, and a type's cards should read as that type with the name hidden. Today some don't, because several types end in "give your X Pokémon +N/+N" (Charizard, Cinderace, Golduck, Dragonair, Kirlia, Gallade…). Generic team buffs become a Normal or rare effect, and typed payoffs do something only that type does.

### 4. Evolutions as unique upgrades

The rule "**an evolution does at least everything its previous stage did, at least as well, plus something more**" spends a three-stage line on one effect: Charmander, Charmeleon and Charizard all say "After you play another Fire Pokémon, Recoil 1 and gain +2/+1", each adding a clause. The interesting choice is what to evolve, not what you get, and finals are the longest cards.

In 0.2 each stage keeps its line's theme and the type's core, but **its text doesn't have to contain the previous stage's text**. A basic can be an enabler, its middle stage a payoff, its final something else. Options for how far to go are in question 5.

## Scope

**In:**
- Removing the type chart from the rules, code, UI help text and tests.
- A new rotation rule for 11 types.
- The 11th type: its mapping, identity and (if it's in the MVP) its cards.
- A sharper identity per type, and a new evolution rule, with every MVP line rewritten to fit, type by type.
- New keywords, items or reward types this needs, with art.
- Updating the GDD (§3.3, §6.2, §8, §11), `type-rework.md`, `roster-mvp.md`, the card files, `effects.ts`, `tools/roster_check.py` and the tests.

**Out (locked unless the user reopens it):**
- Trainer skills (decided: later).
- The evolution methods: triple, stone and Rare Candy.
- The economy, the lobby size and the badges.

## Done when

- The type chart is gone from the game and the docs.
- The 11 types and the rotation rule are written down and approved.
- Every type's identity passes the "name hidden" bar, checked with the user type by type.
- Every MVP evolution line follows the new rule, and the card files, data and code agree (`npm run data`, `npm test`).
- A script counts the distinct effects in the roster, and the count is clearly higher than in 0.1.4.
- Evolving is never a loss: an evolved Pokémon is worth at least as much as the copies it used.
- The user has playtested it.

## Open questions

1. **The 11th type:** which group splits? Steel out of Ground, Ghost out of Psychic, Poison out of Dark, Bug out of Grass, Ice out of Water, or Fairy out of Psychic.
2. **Dragon:** becomes a full rotating type (default), or stays neutral beside Normal (then 10 + 2, so a 12th split is needed)?
3. **Rotation:** how many of the 11 types per lobby? For example 5 (like BG's 5 tribes), or all 11 at once.
4. **MVP size:** keep 6 types + Normal and add the new types later, or bring in the 11th type (or Electric, Ground and Flying) now?
5. **Evolution rule:** (a) each stage gets a new effect on its line's theme; (b) evolving also lets you pick one of a few upgrades; (c) some lines get their own evolution reward instead of a Present; (d) a mix.
6. **Strength floor:** must an evolution be at least as strong as its previous stage, or only worth at least as much as the copies it used?
7. **Shiny:** keep "double everything", or give it a unique upgrade per card like Megas?
8. **Order of work:** rewrite every type in 0.2, or start with one (Fire first, as in the type rework)?
