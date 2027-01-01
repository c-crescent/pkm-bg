# Prototype — implementation notes

> Companion to [GDD.md](GDD.md). Describes the TypeScript prototype: how it's built, how the card text became code, and **every rule the code had to interpret**. The interpretations in §3 are the ones to review; each is a one-line change if you decide otherwise.

---

## 1. Architecture

| Part | File | Notes |
|---|---|---|
| Data build | `scripts/build-data.ts` | Reads the cards (badge, stats, text, lines, types) from `docs/types-bg.md`, items from `docs/items.md`, trinkets from `docs/trinkets.md` and trainers from GDD §4.1. Writes `src/data/*.json`. A test fails if the JSON is out of date. |
| Rules data | `src/core/data.ts` | Economy numbers (GDD §3), lookups. |
| Card effects | `src/core/effects.ts` | One entry per card (tokens included) and per Mart item. Each effect is written once against a context with a recruit and a combat version. |
| Combat | `src/core/combat.ts` | Deterministic, seeded. Records frames for the combat viewer. |
| Game engine | `src/core/game.ts` | Lobby, shared pool, shop, actions, evolution, trainer skills, turn loop, matchmaking, ghosts. |
| AI | `src/core/ai.ts` | Normal difficulty (GDD §9). |
| UI | `src/ui/` | Plain TypeScript and DOM, built with Vite. No framework. |

**Card names are code names.** Card text in the UI uses the §6.3a names (Debut, Rest, Charge…). Keywords use the §6.3 working terms in code (`shield` is Stalwart, `revive` is Sturdy, `poisonous` is Toxic, `cleave` is Spread, `doubleAttack` is Double Hit). To rename one, change the docs and `KEYWORD_NAMES` in `src/core/types.ts`, then run `npm run data`.

**Determinism.** Every random choice goes through a seeded RNG. A game seed replays the whole game, AI included. Each combat gets its own forked seed.

**Saving (0.3.1; user, 2026-12-19).** A refresh doesn't lose the game. The save is the **seed and every step you took**, not the state: Continue makes a new game from the seed and plays the steps again (`src/core/journal.ts`, `src/ui/save.ts`).

- **Why not a snapshot:** an open question holds a callback (`Pending.resolve`), which JSON can't store, and the state shares objects (`nextPairs`, `ghost.board`). Replaying makes both again.
- **Every change the UI makes goes through `take(...)`** in `src/ui/main.ts` (or `fightStep`), or the replay drifts. A new action needs a `Step`. Failed steps are kept too, so the dice stay in step.
- **A checksum** of the game after the last step is saved. A replay that doesn't reach it is dropped, with a message.
- **One save only**, under `pkm-save`. When another build wrote it or it went 7 days unplayed, it can't be continued any more and moves to the match history. It is dropped when storage refuses it, and removed when the game ends, on New game and on Leave game. The champion's save stays while Keep going is possible.
- **A refresh during a fight** skips to its result. The turn timer goes on from the time that was left.
- **Cost:** a 16-turn game is 91 steps, about 1 KB, and replays in about 1 s (Node, on a Mac). If that is slow on phones, add a checkpoint at the start of each turn.
- "Simulate the rest", after you are out, isn't recorded: there is no save by then.

**Match history (user, 2026-12-24).** The last 50 games stay in the browser as logs, and can be exported to a file for the bot lab ([lab.md](lab.md)). `src/core/log.ts` holds the log, its file and its checks; `src/ui/history.ts` the storage, under `pkm-history`.

- **A log is the save's seed and steps**, the build that played it, a checksum after every turn's fights, and what the list shows (trainer, place, turn, field). It is 2 to 4 KB. The player's name is never in a file.
- **Kept when** you are out, win, leave, start another game over a save, or a save can't be continued any more. Not without a single fight. Keep going stays one entry: the win, plus the rounds.
- **Full storage** drops the oldest games first, and the save goes before the history.
- **The build matters:** another commit could replay the same steps to a different game. One made with uncommitted changes in `src` ends in `+edits`, and no commit can replay it for sure.
- **Options of a game** (hard mode, trinkets) are in the log beside the seed. Logs from before trinkets have none and load as games without them.
- **The ending summary** reads `Journal.rounds`, your fights with the HP each left you, as the game only keeps the last 5. Nothing of it is saved: a replay makes it again. `src/ui/recap.ts` picks the highlights.
- **A new `Step`** also needs its shape in `log.ts`, or games with it are refused.

## 2. Built and tested

- **Core loop (GDD §2–3):** 8 players, 30 HP plus armor, money 3→12, shop slots 3/4/4/5/5/6, item slots 1→2 at Badge 5, buy 3, sell 1, reroll 1, freeze, badge costs 5/7/8/9/10 dropping by 1 a turn, damage cap of 5, then 10 from turn 4 and 15 from turn 8 (none once 4 or fewer players are left), hand of 10, board of 7, recruit timer (45s +5s a turn, max 90s; the No time limit switch on the title screen turns it off). Hard mode, a switch on the title screen, makes the bots' money grow by 2 a turn from turn 5, up to 24 (`RULES.hardGold`).
- **Lobby types:** 5 of the built types, drawn from the game's seed, plus Normal.
- **Shared pool:** copies per card at 15/15/13/11/9/7 by badge, for the cards of the lobby's types. Tests check that no copy is ever created or lost. `npm test` plays one full AI game; `AI_GAMES=1 npm test` plays 22 more.
- **Combat (§6.1):** more Pokémon attack first, left to right, random targets, simultaneous damage, all keywords and triggers, tokens, ghosts, player damage = badge + surviving badges.
- **Evolution (§8):** triples with a Present as the reward (play it to Discover), Shiny for finals, buff carry-over, taught effects and keywords carried over.
- **Activate (₽n):** a button on the Pokémon (in its details on a touch screen), once per turn.
- **Electric (0.5):** combat reads the hand (a Pokémon in it can summon a copy of itself or another, for that fight only, and Boxed cards are left out); Debuts can be triggered without playing the card (Audino, Electivire); the rules are in [types-bg.md](types-bg.md), Electric. In the browser a summon from the hand flies from your card, which stays and lights, or drops in from the rival's edge.
- **Bug (0.6):** lasting buffs for one type, wherever its Pokémon are (`typeBuff`, also for the ones summoned in a fight); buffs for what arrives in a fight (Viola, Nincada); an Aftermath given to a Pokémon for one fight (Katy). The rules are in [types-bg.md](types-bg.md), Bug.
- **Dragon (0.7):** combat gains kept for good (`CardFx.keeps`: `self` for Tyrunt, `near` for Dragonair; `Combat.keepTimes`; Dragon Ascent's copy keeps nothing), Training to a stat (`Training.reach`, `Game.checkReach`, `Combat.reach`; Bagon), an item used by a card with the player's item stats (`Ctx.useItem`, `CombatSide.itemBonus`), a `debut` event (Salamence), `randomItem` by cost (Dipplin), `CardFx.activateNone` and `Game.upgradeSlots`. The rules are in [types-bg.md](types-bg.md), Dragon.
- **Steel (0.9):** a card merged with Magnet Pull keeps its text on the Pokémon it joined (`magnets`), events for losing Stalwart and being attacked (Tinkatuff, Zacian, Zamazenta), a game-long count of Durant (`CardFx.summonBuff`), and Jasmine's Secrets (`src/core/secrets.ts`), which happen in combat. The rules are in [types-bg.md](types-bg.md), Steel, and the trainers' in GDD §4.1.
- **Psychic (0.10):** the Emissary, which the code calls the Deity (`src/core/deity.ts`, `Player.deity`, `Combat.awaken`), and the discards. For a card: `c.deity(a, h)` buffs your Emissary, `activateDiscard` makes an Activate ask for a card to discard (`near`: its neighbours go too, and `c.discarded()` counts them), `c.getPair` gives linked cards, `ItemFx.discarded` is what an item does when it is discarded, `CardFx.single` keeps a card from tripling (Solosis), the counter `discards` is the game's count, and the event `bench` is any card reaching the hand. The rules are 51–60 below and in [types-bg.md](types-bg.md), Psychic; `tests/deity.test.ts` and `tests/types/psychic.test.ts` run them.
- **Trinkets (0.12)** ([trinkets.md](trinkets.md)): `src/core/trinkets.ts` draws them, with dice of their own (`Game.offerTrinkets`), so they never change the game's. The choice is a `Pending` without a callback, answered by the `choose` step; until then `guard` refuses everything else. `RULES.trinkets` holds the turns, Raifort's and Lisia's too, and the offer's rules. What each one does is in `src/core/trinket-fx.ts`, written against the same `Ctx` as the cards: the game calls it at the turn's start and end and when something happens (`trinketHook`, `tellTrinkets`), and the fight for a Pokémon that is summoned, attacks or awakens. Without trinkets none of it runs.
- **Every Mart card, token, item and trainer** has a working effect. A test runs every card (normal and Shiny) and item through the shop and a fight.
- **AI:** Normal difficulty, built from [ai-plan.md](ai-plan.md) (2026-12-18): it tracks every build's core cards, leans toward the furthest and commits once it has them all; each active skill has its own plan (Briar trial-fights the random fight she bets on); passive trainers change how it buys and levels; it counters its next opponent (Zangoose, Bouffalant, Silvally); and its level curve reacts to HP, ₽ and field strength. On a full field it tries close swaps in a fork of its state and trial-fights the field it would get. Avoids lethal Recoil. Picks its trainer at random. `src/core/ai-baseline.ts` is the frozen old AI that `npm run ai-duel` measures against.
- **UI:** title, trainer choice (1 of 4), recruit phase (drag to buy, play, reorder and sell, with a mouse or a finger), an arrow for every effect that picks a target (items, Gems and TMs are cast by dragging it), discard prompts, Absorb choice, Discover and form choice (each can be put aside with "View board" to read the table first), combat playback (×1/×2/×4, skip), lobby with HP bars, each player's most common type and recent fights, a Pokédex with type and tier filters and a Build Planner ([build-planner.md](build-planner.md): `src/ui/builds.ts` holds its rules and storage, under `pkm-builds`), an ending summary (field, highlights, HP after every fight, standings).

## 3. Rule interpretations

Where the docs didn't settle a detail, the code does this. The user approved 1–29 before the type rework. **31–45 come from the rework and haven't been reviewed.** 46–50 came with Flying, 51–60 with Psychic. Electric's rules are in [types-bg.md](types-bg.md), Electric. Older entries use the names of their time (Send Out is now Debut, Absorb is Incinerate, the shop is the Mart). Items marked **(decided)** are the user's changes to my first reading, and the rest were accepted as written. Any of them may change after playtesting.

**Shop and pool**
1. A shop Pokémon leaves the pool **when it appears in the shop**, not when it's bought (BG's behavior). Rerolls and the next turn's refresh return unbought copies. The pool total is the same either way.
2. **Freeze** freezes the whole shop, Pokémon and item slots together. A reroll unfreezes it.
3. *(Removed: Escape Rope is another item since 0.3.)*
4. Earning a badge adds its new shop slot at the next refresh.

**Shiny**

5. **(decided, changed 2026-12-21)** A Shiny does **what its Battlegrounds original's golden card does** (user), in the game's terms; `src/core/shiny.ts` has every Shiny's text. Most golden cards double their numbers, but where golden says otherwise, so does the Shiny: "…, twice" repeats the whole effect, Recoil included (Charizard, Charmander, Grubbin, Blacephalon's two waves); Consume is one Incinerate for double the stats (Litleo, Ho-Oh); token summoners get twice as many plain tokens (Houndour, Vespiquen) or one Shiny token (Aegislash, Kakuna); "another" becomes two targets (Shelgon, Kartana); improvements, Training goals and per-turn or per-combat limits stay as they are (Deerling, Echoed Voice, Wailord's once per turn, Greninja's 3 per combat). "Attack immediately" stays one attack. Before 2026-12-21 the rule was "twice as strong", which 31 cards didn't follow.
6. **(decided, changed 2026-12-24)** **Twice stays twice** (user): cards that say "twice" don't add up, with a copy or with another card that repeats the same effect; only the highest counts, so a Shiny's "three times" wins. They are Terapagos, Castform, Oranguru, Corviknight and Arceus. Cards that say **"an extra time"** (Ditto, Kyogre) do stack, with each other and on top of a "twice": two Dittos make Aftermaths trigger 3 times, and so does Ditto beside Arceus. Until 2026-12-24 all of them stacked.

**Combat**

7. **Prankster order:** trainer skills with a Prankster resolve before every Prankster item and Pokémon, as hero powers do in Battlegrounds (user, 2026-12-20): the side that attacks first, then the other. After that, the side that attacks first resolves its other Prankster effects, left to right, then the other side. **Katy's *Secret Ingredient*** (0.6) follows this order too, as Tamsin Roame's Fragrant Phylactery does: it picks the lowest-Atk Pokémon before any other Prankster, but the stats that Pokémon's Aftermath gives are read only when the Aftermath triggers, so every Prankster and combat buff it got in between counts (user, 2026-12-20). It gives the Pokémon's current Atk and current HP, never less than 0: knocked out, its HP is 0, so it gives only its Atk. Monstrous Macaw and Hawkstrider Herald can trigger the Aftermath while the Pokémon is alive, and then it gives its current HP too (user, 2026-12-20). Each repeat (Ditto, Macaw, Herald) reads them again. **Hilda's *Triple Battle*** (0.10) follows it too: her two Pokémon get +2/+1 and attack before any other Prankster, so an enemy's Prankster Pokémon can faint before it acts. The fight then starts as usual, and the side that attacks first doesn't change.
8. *(Rage was removed in the type rework.)*
9. **Moxie** needs the attacker to survive the hit. It still triggers at most once per attack (Double Hit can trigger it on each hit).
10. **Toxic against Stalwart:** Stalwart blocks the hit and Toxic is not used up.
11. **(decided)** **Spread:** the neighbours take the same damage as the target and don't hit back.
12. **(decided)** **Sturdy:** all Aftermaths resolve first, then the Pokémon returns to its place, behind its tokens. If the board is full by then, it doesn't come back. Ho-Oh's return follows the same order. It only restores Toxic or Stalwart it had at the start of combat or gained during it. One that was already spent comes back too (user, 2026-12-24).
13. A combat that reaches **300 attacks** (for example two 0-Atk boards) ends in a draw.
14. *(Removed with Duraludon.)*
15. **Lasting Dark buffs** gained in combat also reach the Dark Pokémon in that fight, and tokens summoned later in it.
16. **Mankey's** and other combat Gems go to your hand straight away.
17. **Gems used by effects** count as Gems used, so they trigger Lucario. A Gem that came from a Lucario doesn't trigger another one.
18. *(Removed with Urshifu.)*
19. *(Special forms were removed in 0.2.)*

**Recruit phase**

20. Effects that say "**a friendly X**" on a Debut, and items with a target, let the player choose. Other "a friendly" effects (Rest, start of turn, Aftermath) pick at random.
21. "Choose a Pokémon in the shop" for **Absorb** lets the player choose; the AI (and "Best one for me") takes the highest Atk+HP.
22. *(Replaced by Outlets, rule 36.)*
23. **(decided)** **Recoil damage** that takes you to 0 HP eliminates you **instantly**, mid-recruit.
24. **Charmeleon:** while one is on your board, your first 2 rerolls each turn always cost Recoil 1 (the button says so). Each counts the rerolls paid with Recoil while it is on your board: two side by side don't add up, but a new copy played later in the turn has its own 2. A Shiny one pays for 4.
25. *(Removed with Persian.)*
26. *(Removed with Eevee and the evolution items.)*
27. A card generated into a **full hand** is lost (its pool copy stays in the pool). An evolution with a full hand goes to the board, or is lost if both are full. The evolved Pokémon takes its place before its Present.
28. **Trainer draws** (Flannery, Sabrina) are random from the pool, at your current badge or lower, weighted by the copies left; dual types count. Flannery gets nothing with a full hand. Sabrina may discard any card that isn't Boxed, and its Teleport and discard effects fire before the draw.
29. "**Fight 3 combats**" (Regigigas) counts every combat, including against a ghost.
30. **Boxed** cards (Sonia's Lucky Egg makes them) take up a hand slot but can't be played or discarded, and don't count toward triples until they open. Lasting Dark buffs still reach them, since it applies wherever the Pokémon is.

**Type rework (not reviewed yet)**

31. **Recoil undone** by Vulpix or Ninetales still counts as Recoil taken, so every payoff triggers. Each of them gains, if you have several. A Shiny payer takes the same Recoil for double stats, unless its golden card repeats the whole effect: a Shiny Charizard or Charmander takes Recoil 1 twice.
32. **Torkoal** Discovers from the pool at your badge or lower.
33. **TMs** are lost at the end of your turn, before Rest effects. Stats and keywords from one last until the start of your next turn, so they count in the fight between. Playing a Pokémon gives its TM straight away.
34. **Items used:** every item from the hand counts once, whatever its type (Mart, TM or Gem), and once more for each time Oranguru or Corviknight repeats it. Presents don't count.
35. **Borrowed stats** (TMs, X Attack) move to the evolution and still end on time. Regigigas doesn't double them.
36. *(Removed with the Psychic cards: no card has an Outlet.)*
37. *(Removed with Abra.)*
38. **Grass shop buffs** reach only Pokémon that were in the shop. Sunkern and Discovered Pokémon don't get them.
39. **Absorb** returns the absorbed copy to the pool. Nothing happens with an empty shop.
40. *(Removed with the Oddish line.)*
41. **Extra stats for Mart items** count once per Pokémon the item gives stats to. Lasting Mart buffs (Honey, Miracle Seed) get them too, as they are when the item is used (user, 2026-12-19; [items.md](items.md) §4).
42. **Oranguru** casts any card used on one of your Pokémon twice, with no exceptions. Each cast counts and sets off reactions (2026-12-19, user).
43. **Random Mart items** are your badge or lower (or exactly the badge named), and are neutral or of a type in the lobby.
44. **Tokens** appear where the Pokémon fainted. With 7 on the board they are lost. They attack in that place, so tokens of a Pokémon that fainted while attacking go next. If it comes back, it waits for the next round. Shiny makes a token Shiny. The same goes for a knock-out in the Mart phase (user, 2026-12-19), where the tokens stay on your field: they can evolve, and sell for ₽1.
45. **Cards gained in a fight** go to your hand at once, but nothing evolves until it ends.

**Flying (2026-12-19)**

46. **(decided)** **Gaining ₽** is any ₽ from an effect or a sale, and "₽ next turn" when it arrives, once for each card that gave it. A turn's own ₽ isn't a gain.
47. **(decided)** **Activate** works once per turn for each Pokémon, and turning it Shiny resets that. It can't be used in combat.
48. **(decided)** A **Feather repeated by Corviknight** counts as that many Mart items used, everywhere.
49. **(decided, changed 2026-12-19)** A card is in the lobby when **any of its types** is, or it is Normal.
50. **(decided)** **"Whenever you spend ₽5"** and the like count on past the goal: ₽7 spent leaves ₽2 toward the next. Each Pokémon counts for itself, from when it reaches the field.

**The Emissary (Battlegrounds' Deity) and discards (Psychic, 2026-12-23; those not marked decided are to review)**

51. **(decided)** The **lobby shares one random Emissary**; each player grows their own, for the whole game. A lobby without Psychic has none.
52. **(decided)** **Every stat an Emissary gains in a fight is kept**, also from effects that only last for the fight on other Pokémon, and from ones that greet a summon (Viola). Damage, lost stats and keywords aren't.
53. **(decided)** With a **full field** it waits for the next empty slot. Tokens and Pokémon that come back with Sturdy take their places first.
54. The **count** is of your Psychic Pokémon that faint in this fight, tokens too and never an Emissary. One that comes back with Sturdy counts each time. The Emissary appears where the last one stood, and awakening is a summon.
55. **Solgaleo** keeps its stats and gives as much again to the others, split evenly. What doesn't divide goes to the left-most ones, a point each.
56. **Lunala** brings Pokémon back as printed, Shiny if they were, with the Atk they fainted with and their full HP.
57. **Necrozma** asleep again counts from 0, and Pokémon that faint together with it don't count. Sturdy and Endure can't bring it back as well.
58. A **discard that pays for an Activate** comes first, so its slot is free for what the effect gives. Neighbours go left to right, and a Boxed one stays.
59. **Linked cards:** the other one is discarded once the played card has done its work. With bench room for only one, it comes alone and isn't linked. If one is discarded or evolves, the other is an ordinary card. A Shiny Girafarig or Farigiraf gives 4, and the others go once two of them are played.
60. **(decided)** **Playing a Pokémon summons it** (user, 2026-12-23), as in Battlegrounds: "whenever you summon" reacts before its Debut (Golisopod; Durant counts it too). A card that says "in combat" doesn't, and merging with Magnet Pull isn't a summon.

## 4. Not in this prototype

- Easy and Hard AI, the stats screen and run history ([roadmap.md](roadmap.md), 0.12).
- Sound.
