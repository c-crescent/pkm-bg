# Prototype — implementation notes

> Companion to [GDD.md](GDD.md). Describes the TypeScript prototype: how it's built, how the card text became code, and **every rule the code had to interpret**. The interpretations in §3 are the ones to review; each is a one-line change if you decide otherwise.

---

## 1. Architecture

| Part | File | Notes |
|---|---|---|
| Data build | `scripts/build-data.ts` | Reads the cards (badge, stats, text, lines, types) from `docs/types-bg.md`, items from `docs/items.md` and trainers from GDD §4.1. Writes `src/data/*.json`. A test fails if the JSON is out of date. |
| Rules data | `src/core/data.ts` | Economy numbers (GDD §3), lookups. |
| Card effects | `src/core/effects.ts` | One entry per card (153, with tokens) and per item (36 with effects). Each effect is written once against a context with a recruit and a combat version. |
| Combat | `src/core/combat.ts` | Deterministic, seeded. Records frames for the combat viewer. |
| Game engine | `src/core/game.ts` | Lobby, shared pool, shop, actions, evolution, trainer skills, turn loop, matchmaking, ghosts. |
| AI | `src/core/ai.ts` | Normal difficulty (GDD §9). |
| UI | `src/ui/` | Plain TypeScript and DOM, built with Vite. No framework. |

**Card names are code names.** Card text in the UI uses the §6.3a names (Send Out, Rest, Strike…). Keywords use the §6.3 working terms in code (`shield` is Stalwart, `revive` is Sturdy, `poisonous` is Toxic, `cleave` is Spread, `doubleAttack` is Double Hit, `effectImmune` is Magic Guard). When the WIP names change, only the docs and `KEYWORD_NAMES` in `src/core/types.ts` need updating; run `npm run data` afterwards.

**Determinism.** Every random choice goes through a seeded RNG. A game seed replays the whole game, AI included. Each combat gets its own forked seed.

**Saving (0.3.1; user, 2026-12-19).** A refresh doesn't lose the game. The save is the **seed and every step you took**, not the state: Continue makes a new game from the seed and plays the steps again (`src/core/journal.ts`, `src/ui/save.ts`).

- **Why not a snapshot:** an open question holds a callback (`Pending.resolve`), which JSON can't store, and the state shares objects (`nextPairs`, `ghost.board`). Replaying makes both again.
- **Every change the UI makes goes through `take(...)`** in `src/ui/main.ts` (or `fightStep`), or the replay drifts. A new action needs a `Step`. Failed steps are kept too, so the dice stay in step.
- **A checksum** of the game after the last step is saved. A replay that doesn't reach it is dropped, with a message.
- **One save only**, under `pkm-save`. It is dropped quietly when another build wrote it, after 7 days unplayed, or when storage refuses it, and removed when the game ends, on New game and on Leave game. The champion's save stays while Keep going is possible.
- **A refresh during a fight** skips to its result. The turn timer goes on from the time that was left.
- **Cost:** a 16-turn game is 91 steps, about 1 KB, and replays in about 1 s (Node, on a Mac). If that is slow on phones, add a checkpoint at the start of each turn.
- "Simulate the rest", after you are out, isn't recorded: there is no save by then.

## 2. Built and tested

- **Core loop (GDD §2–3):** 8 players, 30 HP plus armor, money 3→12, shop slots 3/4/4/5/5/6, item slots 1→2 at Badge 5, buy 3, sell 1, reroll 1, freeze, badge costs 5/7/8/9/10 dropping by 1 a turn, damage cap of 5, then 10 from turn 4 and 15 from turn 8 (none once 4 or fewer players are left), hand of 10, board of 7, recruit timer (45s +5s a turn, max 90s; can be switched off on the title screen).
- **Lobby types:** 5 of the 7 built types (Fire, Water, Grass, Fighting, Dark, Flying, Electric), drawn from the game's seed, plus Normal.
- **Shared pool:** 1,455 to 1,472 copies, depending on the lobby's types (126 to 128 cards at 18/15/13/11/9/6). Tests check that no copy is ever created or lost. The one that plays full AI games only runs with `AI_GAMES=1 npm test`.
- **Combat (§6.1):** more Pokémon attack first, left to right, random targets, simultaneous damage, all keywords and triggers, tokens, ghosts, player damage = badge + surviving badges.
- **Evolution (§8):** triples with a Present as the reward (play it to Discover), Shiny for finals, buff carry-over, taught effects and keywords carried over.
- **Activate (₽n):** a button on the Pokémon (in its details on a touch screen), once per turn.
- **Electric (0.5, built, not released):** combat reads the hand (a Pokémon in it can summon a copy of itself or another, for that fight only, and Boxed cards are left out); Debuts can be triggered without playing the card (Audino, Electivire); the rules are in [types-bg.md](types-bg.md), Electric. In the browser a summon from the hand flies from your card, which stays and lights, or drops in from the rival's edge.
- **All 170 Mart cards, 4 tokens, 66 items and 27 trainers** have working effects. A test runs every card (normal and Shiny) and item through the shop and a fight.
- **AI:** Normal difficulty, built from [ai-plan.md](ai-plan.md) (2026-12-18): it tracks every build's core cards, leans toward the furthest and commits once it has them all; each active skill has its own plan (Briar trial-fights the random fight she bets on); passive trainers change how it buys and levels; it counters its next opponent (Zangoose, Bouffalant, Silvally); and its level curve reacts to HP, ₽ and field strength. On a full field it tries close swaps in a fork of its state and trial-fights the field it would get. Avoids lethal Recoil. Picks its trainer at random. `src/core/ai-baseline.ts` is the frozen old AI that `npm run ai-duel` measures against.
- **UI:** title, trainer choice (1 of 4), recruit phase (drag to buy, play, reorder and sell, with a mouse or a finger), an arrow for every effect that picks a target (items, Gems and TMs are cast by dragging it), discard prompts, Absorb choice, Discover and form choice, combat playback (×1/×2/×4, skip), lobby with HP bars, each player's most common type and recent fights, a Pokédex with type and tier filters, game over with standings.

## 3. Rule interpretations

Where the docs didn't settle a detail, the code does this. The user approved 1–29 before the type rework. **31–45 come from the rework and haven't been reviewed.** 46–50 came with Flying. Items marked **(decided)** are the user's changes to my first reading, and the rest were accepted as written. Any of them may change after playtesting.

**Shop and pool**
1. A shop Pokémon leaves the pool **when it appears in the shop**, not when it's bought (BG's behavior). Rerolls and the next turn's refresh return unbought copies. The pool total is the same either way.
2. **Freeze** freezes the whole shop, Pokémon and item slots together. A reroll unfreezes it.
3. **Escape Rope** refreshes the shop with Pokémon of exactly your current badge.
4. Earning a badge adds its new shop slot at the next refresh.

**Shiny**

5. **(decided)** A Shiny's effects are **twice as strong**; nothing triggers twice. Numbers in its text double, and so do implicit counts ("a Gem" → 2 Gems, "give another friendly Pokémon Sturdy" → 2 of them, "Discover" → Discover twice). Recoil amounts and Training goals are **not** doubled. A Shiny "extra time" card counts as 2 extra times. "Attack immediately" stays one attack.
6. **(decided)** "Extra time" cards **stack**: two Lickilickys make Rest effects trigger 3 times. (Brann doesn't stack in BG because it says "trigger twice"; these cards say "an extra time".)

**Combat**

7. **Prankster order:** the side that attacks first resolves all its Prankster effects first, left to right, then the other side.
8. *(Rage was removed in the type rework.)*
9. **Moxie** needs the attacker to survive the hit. It still triggers at most once per attack (Double Hit can trigger it on each hit).
10. **Toxic against Stalwart:** Stalwart blocks the hit and Toxic is not used up.
11. **(decided)** **Spread:** the neighbours take the same damage as the target and don't hit back.
12. **(decided)** **Sturdy:** all Aftermaths resolve first, then the Pokémon returns to its place, behind its tokens. If the board is full by then, it doesn't come back. Ho-Oh's return follows the same order. It only restores Toxic or Stalwart it had at the start of combat or gained during it.
13. A combat that reaches **300 attacks** (for example two 0-Atk boards) ends in a draw.
14. *(Duraludon no longer depends on its neighbours.)*
15. **Lasting Dark buffs** gained in combat also reach the Dark Pokémon in that fight, and tokens summoned later in it.
16. **Mankey's** and other combat Gems go to your hand straight away.
17. **Gems used by effects** count as Gems used, so they trigger Lucario. A Gem that came from a Lucario doesn't trigger another one.
18. **Urshifu** and items that trigger an effect do so with "extra time" cards applied (Stoutland, Lickilicky).
19. *(Special forms were removed in 0.2.)*

**Recruit phase**

20. Effects that say "**a friendly X**" on Send Out (Rowlet, and items with a target) let the player choose. Other "a friendly" effects (Rest, Anticipation, Aftermath) pick at random.
21. "Choose a Pokémon in the shop" for **Absorb** lets the player choose; the AI (and "Best one for me") takes the highest Atk+HP.
22. *(Replaced by Outlets, rule 36.)*
23. **(decided)** **Recoil damage** that takes you to 0 HP eliminates you **instantly**, mid-recruit.
24. **Monferno and Infernape:** while one is on your board, your first 2 rerolls each turn always cost Recoil 1 (the button says so). Two of them don't add up; a Shiny one pays for 4.
25. *(Persian now pays only when sold.)*
26. **Eevee's Runaway** offers 3 of the 11 evolution items.
27. A card generated into a **full hand** is lost (its pool copy stays in the pool). An evolution with a full hand goes to the board, or is lost if both are full. The evolved Pokémon takes its place before its Present.
28. **Trainer draws** (Flannery, Sabrina) are random from the pool, at your current badge or lower, weighted by the copies left; dual types count. Flannery gets nothing with a full hand. Sabrina may discard any card that isn't Boxed, and its Teleport and discard effects fire before the draw.
29. "**Fight 3 combats**" (Regigigas) counts every combat, including against a ghost.
30. **Boxed** cards (Sonia's Lucky Egg makes them) take up a hand slot but can't be played or discarded, and don't count toward triples or evolution items until they open. Odd Incense skips them. Lasting Dark buffs still reach them, since it applies wherever the Pokémon is.

**Type rework (not reviewed yet)**

31. **Recoil undone** by Vulpix, Ninetales or Flareon still counts as Recoil taken, so every payoff triggers. Each of them gains, if you have several. A Shiny payer takes the same Recoil for double stats.
32. **Charcadet and Torkoal** draw from the pool at your badge or lower. Charcadet costs no Recoil if your hand is full.
33. **TMs** are lost at the end of your turn, before Rest effects. Stats and keywords from one last until the start of your next turn, so they count in the fight between. Playing a Pokémon gives its TM straight away.
34. **Items used:** every item from the hand counts once, whatever its type (Mart, TM or Gem), however often it triggers. Presents don't count. Splash counts.
35. **Borrowed stats** (TMs, X Attack) move to the evolution and still end on time. Regigigas doesn't double them.
36. *(Removed with the Psychic cards: no card has an Outlet.)*
37. *(Removed with Abra.)*
38. **Grass shop buffs** reach only Pokémon that were in the shop. Sunkern and Discovered Pokémon don't get them. Two Shaymins triple them.
39. **Absorb** returns the absorbed copy to the pool. Nothing happens with an empty shop.
40. **The Oddish line** adds its printed amount on each sale (double for a Shiny), after its own Runaway.
41. **Extra stats for shop items** count once per Pokémon the item gives stats to, or per shop Pokémon for Growth Mulch. Lasting shop buffs (Miracle Seed) get none. Druddigon doubles the total.
42. **Oranguru** (once Porygon-Z) casts any card used on one of your Pokémon twice, with no exceptions. Each cast counts and sets off reactions (2026-12-19, user).
43. **Random shop items** are never evolution items, are your badge or lower, and are neutral or of a type on your board.
44. **Tokens** appear where the Pokémon fainted. With 7 on the board they are lost. They attack in that place, so tokens of a Pokémon that fainted while attacking go next. If it comes back, it waits for the next round. Shiny makes a token Shiny. The same goes for a knock-out in the Mart phase (user, 2026-12-19), where the tokens stay on your field: they can evolve, and sell for ₽1.
45. **Cards gained in a fight** go to your hand at once, but nothing evolves until it ends.

**Flying (2026-12-19)**

46. **(decided)** **Gaining ₽** is any ₽ from an effect or a sale, and "₽ next turn" when it arrives, once for each card that gave it. A turn's own ₽ isn't a gain.
47. **(decided)** **Activate** works once per turn for each Pokémon, and turning it Shiny resets that. It can't be used in combat.
48. **(decided)** A **Feather repeated by Corviknight** counts as that many Mart items used, everywhere.
49. **(decided, changed 2026-12-19)** A card is in the lobby when **any of its types** is, or it is Normal.
50. **(decided)** **"Whenever you spend ₽5"** and the like count on past the goal: ₽7 spent leaves ₽2 toward the next. Each Pokémon counts for itself, from when it reaches the field.

## 4. Not in this prototype

- Easy and Hard AI, the stats screen and run history (GDD §11 "Later").
- Ground, Steel, Bug and Psychic (Electric is built for 0.5, not yet released), and the trainers Rika and Sabrina.
- Sound.
- Keyword renames: the WIP names are still used on cards.
