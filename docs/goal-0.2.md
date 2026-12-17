# Goal for 0.2: no type chart, 11 types, unique evolutions

> Written 2026-12-18, **rebased the same day** on four directions from the user (below). **This is the goal, not the design.** Nothing past "Decided" is settled until the user picks it.
> It reopens three locked decisions: the 9+2 types with ×2 weakness (GDD §6.2, §3.3), the evolution rule in [type-rework.md](type-rework.md), and the evolution rules in GDD §8.

## Decided (by the user, 2026-12-18)

1. **No type advantage.** Attack damage no longer depends on type: no ×2 weakness, no triangles. A type is worth playing only for what its cards do.
2. **11 types + neutral.** Normal stays the one neutral type. Everything else is a full type with its own mechanical identity.
3. **Types are more mechanically unique, and evolutions stop being bigger numbers.** An evolution is an upgrade with its own effect, not a longer copy of its previous stage.
4. **Trainer skills change later.** They're out of 0.2's scope, even where a type change makes one stale.

### Round 2 (2026-12-18)

5. **Steel splits out of Ground** and becomes its own type.
6. **Dragon is no longer a type.** Every Dragon Pokémon is a dual type with another type, and acts as a **late-game boss for that type**. Dragon's item core goes with it.
7. **Rotation: 5 types per lobby,** plus Normal in every lobby.
8. **MVP: 5 types + Normal, plus the Dragons** that belong to those 5.
9. **Evolution rule: an evolution keeps its previous stage's effects, then adds another, different effect.** It's always better than its previous stage. The added effect is a new effect, not bigger numbers or a stronger copy of a clause, so basics stay short and simple.
10. **Shiny is the only upgrade past a final.** Tripling a final always gives a Shiny. Megas, G-Max forms and regional forms are removed.
11. **Work starts with Normal,** because it's in every lobby and has to support every type's mechanic in some way.

## What this changes

### 1. The type chart goes

- Combat: `typeMultiplier` and "It's super effective!" are removed. Sweep's "uses the target's multiplier" (rule 11) has nothing left to use.
- **Type rotation (GDD §3.3) loses its basis.** It rolled whole triangles so every type had a counter. It needs a new rule (question 3).
- With no counters, a type's only defense against another is its own plan. Pidgeot and Smeargle (Normal) become the main answers to walls and to one huge Pokémon, so they matter more.

### 2. Steel in, Dragon out

- **Steel** leaves Ground and becomes a type. Duraludon (Dragon/Ground today) becomes Steel/Dragon.
- **Dragon** stops being a type. Its cards stay in the roster as late-game bosses of other types, so its 21-card slot and its item core go. Dragon's items (Dragon Fang, Haban Berry, Draco Plate) and Sweep need new homes or get cut.
- **Rotation:** 5 types per lobby plus Normal. The MVP has exactly 5, so rotation stays inactive there.

### 3. Every type gets a sharper identity

The type rework already gave 7 types a core and a secondary mechanic. 0.2 checks them against a stricter bar: **no two types share a payoff pattern**, and a type's cards should read as that type with the name hidden. Today some don't, because several types end in "give your X Pokémon +N/+N" (Charizard, Cinderace, Golduck, Dragonair, Kirlia, Gallade…). Generic team buffs become a Normal or rare effect, and typed payoffs do something only that type does.

### 4. Evolutions as unique upgrades

The rule "**an evolution does at least everything its previous stage did, at least as well, plus something more**" spends a three-stage line on one effect: Charmander, Charmeleon and Charizard all say "After you play another Fire Pokémon, Recoil 1 and gain +2/+1", each adding a clause. The interesting choice is what to evolve, not what you get, and finals are the longest cards.

In 0.2 **an evolution keeps its previous stage's effects and adds one different effect** (decision 9). The old rule let the addition be bigger numbers; the new one doesn't. Basics stay simple, and a final has three effects that each do something different.

## Scope

**In:**
- Removing the type chart, Megas, G-Max and regional forms from the rules, code, UI and tests.
- The new rotation rule (5 types per lobby + Normal).
- Steel: its mapping and identity, and its cards if it joins the MVP. Dragon: which type each Dragon joins, and its role as a boss.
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

Answered in round 2: the 11th type (Steel), Dragon, rotation, MVP size, the evolution rule, the strength floor, Shiny and where to start.

1. **Type count:** with Dragon gone and Steel added, there are 10 types besides Normal (Fire, Water, Grass, Electric, Psychic, Fighting, Dark, Ground, Steel, Flying). Is 10 + Normal right, or does another group split to make 11?
2. **The 5 MVP types:** the MVP has 6 today (Fire, Water, Grass, Psychic, Fighting, Dark). Which one goes, or does Steel come in?
3. **Pure Dragons:** Dratini, Dragonair, Axew, Fraxure, Haxorus and Druddigon have no second type in the game. Which type does each boss join? (Dragonite is Dragon/Flying, and Flying is post-MVP.)
4. **"Dragon" on cards:** does it stay as a tag that cards can name ("your Dragons"), or is it only flavor?
5. **Shiny:** still "double everything", as today?
6. **Rare Candy on a final:** makes it Shiny, with no Present?
