# Prototype — implementation notes

> Companion to [GDD.md](GDD.md). Describes the TypeScript prototype: how it's built, how the card text became code, and **every rule the code had to interpret**. The interpretations in §3 are the ones to review; each is a one-line change if you decide otherwise.

---

## 1. Architecture

| Part | File | Notes |
|---|---|---|
| Data build | `scripts/build-data.ts` | Reads the roster from `tools/roster_check.py`, stats and text from `docs/cards-*.md`, items from `docs/items.md` and trainers from GDD §4.1. Writes `src/data/*.json`. A test fails if the JSON is out of date. |
| Rules data | `src/core/data.ts` | Economy numbers (GDD §3), type chart (§6.2), lookups. |
| Card effects | `src/core/effects.ts` | One entry per card (142) and per item (35 with effects). Each effect is written once against a context with a recruit and a combat version. |
| Combat | `src/core/combat.ts` | Deterministic, seeded. Records frames for the combat viewer. |
| Game engine | `src/core/game.ts` | Lobby, shared pool, shop, actions, evolution, trainer powers, turn loop, matchmaking, ghosts. |
| AI | `src/core/ai.ts` | Normal difficulty (GDD §9). |
| UI | `src/ui/` | Plain TypeScript and DOM, built with Vite. No framework. |

**Card names are code names.** Card text in the UI uses the §6.3a names (Send Out, Rest, Strike…). Keywords use the §6.3 working terms in code (`shield` is Stalwart, `revive` is Sturdy, `poisonous` is Toxic, `cleave` is Sweep, `doubleAttack` is Double Hit, `effectImmune` is Magic Guard). When the WIP names change, only the docs and `KEYWORD_NAMES` in `src/core/types.ts` need updating; run `npm run data` afterwards.

**Determinism.** Every random choice goes through a seeded RNG. A game seed replays the whole game, AI included. Each combat gets its own forked seed.

## 2. Built and tested

- **Core loop (GDD §2–3):** 8 players, 30 HP plus armor, money 3→12, shop slots 3/4/4/5/5/6, item slots 1→2 at Badge 5, buy 3, sell 1, reroll 1, freeze, badge costs 5/7/8/9/10 dropping by 1 a turn, early damage cap of 5 on turns 1–4, hand of 10, board of 7, recruit timer (45s +5s a turn, max 90s; can be switched off on the title screen).
- **Shared pool:** 1,582 copies (18/15/13/11/9/6). A test plays 20 full games and checks that no copy is ever created or lost.
- **Combat (§6.1):** more Pokémon attack first, left to right, random targets, simultaneous damage, the type chart both ways, all 7 keywords, all 10 triggers, ghosts, player damage = badge + surviving badges.
- **Evolution (§8):** triples with a Present as the reward (play it to Discover), stone pairs (automatic), Rare Candy, Megas and G-Max (with the Charizard X/Y choice), Shiny fallback, buff carry-over, taught effects and keywords carried over.
- **All 137 cards, 5 special forms, 46 items and 9 trainers** have working effects. A test checks every card and item has one.
- **AI:** Normal difficulty. Scores shop options on stats for the badge, type synergy, evolution progress and held stones; levels on a fixed curve; uses its trainer power with spare money; avoids lethal Recoil.
- **UI:** title, trainer choice (1 of 4), recruit phase (drag to buy, play, reorder and sell, with a mouse or a finger), an arrow for every effect that picks a target (items and Gems are cast by dragging it), discard prompts, Absorb choice, Discover and form choice, combat playback (×1/×2/×4, skip), lobby with HP bars, each player's most common type and recent fights, a Pokédex with type and tier filters, game over with standings.

## 3. Rule interpretations

Where the docs didn't settle a detail, the code does this. The user approved all 29: items marked **(decided)** are the user's changes to my first reading, and the rest were accepted as written. Any of them may change after playtesting.

**Shop and pool**
1. A shop Pokémon leaves the pool **when it appears in the shop**, not when it's bought (BG's behavior). Rerolls and the next turn's refresh return unbought copies. The pool total is the same either way.
2. **Freeze** freezes the whole shop, Pokémon and item slots together. A reroll unfreezes it.
3. **Escape Rope** refreshes the shop with Pokémon of exactly your current badge.
4. Earning a badge adds its new shop slot at the next refresh.

**Shiny**

5. **(decided)** A Shiny's effects are **twice as strong**; nothing triggers twice. Numbers in its text double, and so do implicit counts ("a Gem" → 2 Gems, "give another friendly Pokémon Sturdy" → 2 of them, "Discover" → Discover twice). Recoil amounts and Training goals are **not** doubled. A Shiny "extra time" card counts as 2 extra times. "Attack immediately" and Haxorus's "attack again" stay one attack.
6. **(decided)** "Extra time" cards **stack**: two Kyogres make Rest effects trigger 3 times. (Brann doesn't stack in BG because it says "trigger twice"; these cards say "an extra time".)

**Combat**

7. **Prankster order:** the side that attacks first resolves all its Prankster effects first, left to right, then the other side.
8. **Rage** only triggers if the Pokémon survives the damage.
9. **Moxie** needs the attacker to survive the hit. It still triggers at most once per attack (Double Hit can trigger it on each hit).
10. **Toxic against Stalwart:** Stalwart blocks the hit and Toxic is not used up.
11. **(decided)** **Sweep:** the neighbours take the same damage as the target, using the **target's** type multiplier, and don't hit back.
12. **Sturdy:** Aftermath resolves first, then the Pokémon returns to its own slot. It only restores Toxic or Stalwart it had at the start of combat or gained during it.
13. A combat that reaches **300 attacks** (for example two 0-Atk boards) ends in a draw.
14. **Duraludon** checks adjacency at the start of combat. Adjacent Dragons keep the stats they gained in that combat, even if they fainted.
15. **Umbreon** raises the permanent Dark buff and also gives its Dark allies in that combat +1/+2.
16. **Mankey's** and other combat Gems go to your hand straight away.
17. **Terrakion's** combat Gems count as Gems used: they trigger Lucario and count for Gurdurr's Training.
18. **Golduck** and **Urshifu** trigger another Pokémon's Rest or Aftermath with "extra time" cards applied (Kyogre, Darkrai). This is what makes Darkrai + Umbreon + Urshifu the watch-list combo.
19. Special forms count as their base card's badge for player damage (Mega Charizard counts 5).

**Recruit phase**

20. Effects that say "**a friendly X**" on Send Out or Recoil (Chimchar, Decidueye, Oddish, Applin, and items with a target) let the player choose. Other "a friendly" effects (Rest, Anticipation, Aftermath) pick at random.
21. "Choose a Pokémon in the shop" for **Absorb** lets the player choose; the AI (and "Best one for me") takes the highest Atk+HP. Wailord takes the highest HP, with ties broken by Atk.
22. **Grumpig and Mewtwo** ask for their optional discard right after you play the Psychic Pokémon.
23. **(decided)** **Recoil damage** that takes you to 0 HP eliminates you **instantly**, mid-recruit.
24. **Vulpix:** while it's on your board, your first reroll each turn always costs Recoil 1 (the button says so).
25. Two **Persians** each give the extra money.
26. **Eevee's Runaway** offers 3 of the 11 evolution items.
27. A card generated into a **full hand** is lost (its pool copy stays in the pool). An evolution with a full hand goes to the board, or is lost if both are full. The evolved Pokémon takes its place before its Present.
28. **Trainer draws** (Flannery, Sabrina) are random from the pool, at your current badge or lower, weighted by the copies left; dual types count. Flannery gets nothing with a full hand. Sabrina may discard any card that isn't Boxed, and its Teleport and discard effects fire before the draw.
29. "**Fight 3 combats**" (Regigigas) counts every combat, including against a ghost.
30. **Boxed** cards (Sonia's Lucky Egg makes them) take up a hand slot but can't be played or discarded, and don't count toward triples or evolution items until they open. Odd Incense skips them. Umbreon's Dark buff still reaches them, since it applies wherever the Pokémon is.

## 4. Not in this prototype

- Easy and Hard AI, the stats screen and run history (GDD §11 "Later").
- Electric/Flying/Ground, Iono, Rika and Skyla (post-MVP). Lobby rotation is built but has nothing to rotate in the MVP.
- Save and load, sound, phone layouts.
- Keyword renames: the WIP names are still used on cards.
