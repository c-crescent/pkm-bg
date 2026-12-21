# Handoff: Pokémon Auto Battler (fan-made)

> 2026-12-21 · **0.7.0 is released: Dragon is in** (Dragons; [docs/types-bg.md](docs/types-bg.md), Dragon; plan in [docs/dragon-plan.md](docs/dragon-plan.md)): 19 cards and 5 Chromadrake tokens, Drampa (Normal support, Badge 4, only with Dragon) and Terapagos (Badge 5, Drampa's old Debut doubling), Dragon Fang (in place of Leftovers), the trainers Iris and Clair, the neutral trainers Lyra, Serena and Drasna, 5-of-9 lobbies and three first-pass AI builds ([docs/ai-plan.md](docs/ai-plan.md), Dragon). New engine pieces: `CardFx.keeps` (`self` Tyrunt, `near` Dragonair) with `Combat.keepTimes` (Dragon Ascent's copy keeps nothing), `Training.reach` with `Game.checkReach` and `Combat.reach` (Bagon), `Ctx.useItem` (an item used by a card, with the player's item stats; `CombatSide.itemBonus`), a `debut` event (Salamence), `randomItem` by cost (Dipplin), `CardFx.activateNone`, and `Game.upgradeSlots`. 488 tests pass, 2 skipped. `ai-duel`: 3.54 against 5.46. The user has playtested Dragon. 212 Mart cards and 13 tokens, 66 Mart items, 37 trainers in play. The five new trainers have their art; Clair's comes from Kingdra cards (her portrait from one the user supplied). **Next: 0.8, Steel**, which also brings Badge 7 Pokémon cards ([docs/roadmap.md](docs/roadmap.md)).

> 2026-12-20 · **0.6.0 is released: Bug is in** (Beasts; [docs/types-bg.md](docs/types-bg.md), Bug): 21 cards and 4 tokens (Kricketot, Combee, Weedle, Rellor), Dunsparce (Normal support, Retaliate 3), the trainers Viola and Katy, the neutral trainers Emma, Roxie and Canari, 5-of-8 lobbies and three first-pass AI builds ([docs/ai-plan.md](docs/ai-plan.md), Bug). New engine pieces: `Ctx.typeBuff` (a lasting buff for one type, also in combat), `Ctx.aura` (Nincada), summon options `plain` and `set` (`SummonOpts`), `Combat.arrive` (Viola, Nincada), `CUnit.granted` (Katy's Aftermath, lost on Sturdy) and `p.counters.martUsed` (Rabsca). A Pokémon with no player behind it (a ghost) now keeps its `progress` for that fight (Golisopod). 459 tests pass, 2 skipped. `ai-duel`: 3.64 against 5.36 (docs/ai-plan.md, Bug). The trainers have their art, the user has playtested Bug, the AI now aims items at Genesect and values Roxie's ₽2 and Canari's counter (`tests/ai-bug-trainers.test.ts`), and Grubbin's damage on a Shiny stays as it is (user). **Next: 0.7, Dragon** ([docs/roadmap.md](docs/roadmap.md)). 192 Mart cards and 8 tokens, 66 Mart items, 32 trainers in play.
>
> 2026-12-20 · **0.5.1 is released.** Endless mode multiplies the rivals' fields by 1.5 at the end of every turn (`Game.endlessGrow`, `RULES.endlessScale`, rounded down). Maractus is Bountiful Bedrock (Rest every 2 turns, a random Grass Pokémon) and Tropius is Living Prison (Activate ₽1, the next Pokémon bought lends its stats; the `buy` event now carries `atk` and `hp`). The `grassFx` mechanic is gone. 429 tests pass, 2 skipped. **Next: 0.6, Bug.**
>
> 2026-12-20 · **The Build Planner is built** (0.5.1; [docs/build-planner.md](docs/build-planner.md)): mark up to 7 Pokémon in the Pokédex, 20 saved builds, export and import one at a time, and the selected build's cards glow in the Mart, with a chip there to switch builds. `src/ui/builds.ts` has the rules and storage; the UI is a section of `src/ui/main.ts`. Checked in headless Chromium with a mouse and as a landscape phone; not yet playtested by the user. **Next: the Bug type** ([docs/roadmap.md](docs/roadmap.md)).
>
> 2026-12-20 · **Since 0.5.0 (unreleased):** a "View board" switch over every Discover, Choose One and triple choice, and R and F do nothing while a choice is open (`eb4dd0f`, CHANGELOG). With the planner's, 427 tests pass, 2 skipped.
>
> 2026-12-20 · **0.5.0 is released: Electric is in** (Murlocs; [docs/types-bg.md](docs/types-bg.md), Electric): 21 cards, Audino (Normal support, Activate ₽0), the trainers Elesa and Iono, the neutral trainers Ariana, Rosa and Gwynn, Electric's Cell Battery and Electric Memory (the old Badge 6 Cell Battery is out), 5-of-7 lobbies, three AI builds ([docs/ai-plan.md](docs/ai-plan.md)), and the UI: a summon from the hand in combat (`fromHand`, `litHand`), Tadbulb's bubble and spark (`noteBubble`), Elesa's live "(N left!)" (`skillText`). 410 tests pass, 2 skipped. **Next: 0.6, Bug** ([docs/roadmap.md](docs/roadmap.md)). 170 Mart cards and 4 tokens, 66 Mart items, 27 trainers in play.
>
> 2026-12-20 · **0.4.0 is released: the dual-types cut back and a choice when you triple.** A triple of a Pokémon that can evolve asks for the next stage (or a form) or the Shiny self; ending the turn evolves; bots always evolve (GDD §8.5; `tripleResult` and `tripleStep` in `src/core/game.ts`). The evolution animation is 1.2 s, and a Discover glows for a Pokémon that would triple (`Game.wouldEvolve`). 326 tests pass, 2 skipped. Every milestone moved back one: **0.5 Electric** is next, then Bug, Dragon, Steel and Psychic, with Ground the last type (0.10). The balance report and armor wait for **0.11** ([docs/roadmap.md](docs/roadmap.md)).
>
> 2026-12-19 · **The dual-types rework is built** ([docs/types-bg.md](docs/types-bg.md), rule 10): most cards are one type, Suicune, Buzzwole and Pecharunt replace Palkia, Koraidon and Giratina, Rayquaza is out (Yveltal is in Flying's list), a card is in the lobby when any of its types is, and there are 148 Mart cards. The `npm run ai-duel` run is done (new AI 3.44 against baseline 5.56, better for every trainer). Released in 0.4.0.
>
> 2026-12-19 · **0.3.1 is released: auto-save** ([docs/prototype.md](docs/prototype.md) §1, Saving): the game is saved as a seed plus every step you take, and Continue replays it. **Every change the UI makes to the game must go through `take(...)` in `src/ui/main.ts`** (or `fightStep`), or saves stop replaying. A new engine action the player can take needs a `Step` in `src/core/journal.ts`.
>
> 2026-12-19 · **0.3.0 is released: Flying is in** (Pirates): 21 cards and a Normal support card (Squawkabilly), 2 trainers (Skyla, Kahili), Activate (₽n), Feathers, an AI build, and lobbies that draw 5 of the 6 types. That makes 149 Mart cards and 4 tokens. Cards, rules and their Battlegrounds originals: `docs/types-bg.md`, Flying; how the AI plays it: [docs/ai-plan.md](docs/ai-plan.md). Also new: Endless mode after a win, and the ending as a popup (GDD §9). 316 tests pass, 2 skipped. Electric was the next type then: see [docs/roadmap.md](docs/roadmap.md).
>
> 2026-12-18 · **The 0.2 rebase is built and playable**: no type chart, the 6 MVP types from `docs/types-bg.md` (127 Mart cards + 4 tokens), the new keywords and the ₽ strip. **0.3 items are built:** 66 Mart items mapped from Battlegrounds' Tavern spells (`docs/spells-bg.md`, `docs/items.md`), with Mart targeting for "a Pokémon". 190 tests pass, 2 skipped (one plays a whole AI game); 2 more play 20 AI games and only run with `AI_GAMES=1 npm test`. The smarter AI (docs/ai-plan.md) is built. Nothing has been playtested by a person yet.
> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG). Work is on `main`.

## Where we are

- **Designed:** all cards of the 8 types built so far, Normal included (170 Mart cards + 4 tokens), the items, the trainers and the economy (all first-pass numbers).
- **Smarter AI built (2026-12-18):** all 5 steps of [docs/ai-plan.md](docs/ai-plan.md). `npm run ai-duel` measures it against the frozen baseline (`src/core/ai-baseline.ts`): 3.49 against 5.51 average placement in 0.5 (2026-12-20). Per-trainer results need more games than one duel runs (see the plan).
- **Built:** the full prototype plan. That covers card data from the docs, a seeded combat simulator, balance runs, shop and turns with a Normal AI, and the browser UI. See `docs/prototype.md`.
- **Trainers:** 27 in play. Flying added Skyla and Kahili, and 0.5 added Elesa, Iono, Ariana, Rosa and Gwynn. The 0.4 design pass (done 2026-12-18): 2 trainers for each MVP type (Flannery, Mela, Nessa, Lana, Erika, Gardenia, Maylene, Bea, Karen, Agatha) plus 10 neutral (Nemona, Cynthia, Sonia, Dawn, Taunie, Briar, Sada, Gloria, Zinnia, Lusamine), all built and tested. See [docs/GDD.md](docs/GDD.md) §4.1; what is left is in [docs/roadmap.md](docs/roadmap.md) (Rika in 0.10, armor in 0.11). The AI always picks its trainer at random (user, 2026-12-18). Left: armor, set after the balance run.
- **Deploy:** `.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main` (README, "Deploy").
- **Balance script (rewritten 2026-12-19):** `scripts/balance.ts` tests each of the AI's builds (`BUILDS`) in combat and over six scripted turns. A new build needs a script in `PLANS`, or the run stops. `npm run balance -- --games 0` plays no AI games. There is no current balance report, and there won't be one until 0.11 (user, 2026-12-19). Armor copies the Battlegrounds heroes (user, 2026-12-19; GDD §4.1); the user set the custom ones (Gardenia, Kahili, Sonia).
- **Boxed cards:** only Sonia's Lucky Egg makes them.
- **After that:** the user playtests and reviews rules 31–45 in `docs/prototype.md` §3, which the rework added.
- **Don't run AI games without the user's consent.** That includes `npm run sim`, `npm run balance` and `AI_GAMES=1`. Exception: `npm run ai-duel` (about 200 games per comparison) is allowed for the AI work in [docs/ai-plan.md](docs/ai-plan.md).

## Run it

```bash
npm install
```

```bash
npm run dev
```

**Trainer art:** add `<trainer>.webp` (or png, jpg; lowercase, such as `flannery.webp`) to `src/ui/trainers/portraits/` and `src/ui/trainers/skills/`. It replaces the text placeholder; no code changes needed. To cut it from Pokémon TCG cards, follow `docs/trainer-art.md` (`npm run trainer-art`).

`npm run sprites` caches the art locally as webp (optional). The UI targets desktop and landscape phones, never portrait. Node 22 is installed.

## Files

| File | What it is |
|---|---|
| `docs/types-bg.md` (cards), `docs/items.md`, `docs/GDD.md` (rules, trainers) | The design. **The game data is built from these files.** |
| `docs/prototype.md` | Architecture, what's built, and **the rule interpretations to review** (§3) |
| `src/core/` | Engine: `data.ts`, `effects.ts` (every card and item), `combat.ts`, `game.ts`, `ai.ts` |
| `src/ui/` | Browser UI (plain TypeScript + DOM, Vite) |
| `scripts/` | `build-data.ts`, `sim.ts`, `balance.ts`, `fetch-sprites.ts` |
| `tests/` | Data checks (the Python checks ported), combat rules, game rules, every card and item, full games (one by default, more with `AI_GAMES=1`) |
| `docs/build-planner.md`, `docs/build-planner/` | The Build Planner: what was decided and how it is built, and its looks-only prototype (not game code) |
| `tools/` | `bg_search.py`, which searches the Battlegrounds card reference. `docs/types-bg.md` is the source of truth for cards, badges and types |

## Changing cards

1. Edit `docs/types-bg.md` (the table row, the `**Lines:**` line or the `**Types:**` line), or `docs/items.md` for items.
2. Run `npm run data`, then `npm test`. The data test fails if you forget step 2.
3. If the **text** changed, update the card's entry in `src/core/effects.ts` too. Numbers in effects are written in code, not parsed from text.

## Locked decisions (unchanged; don't reopen without the user)

Lobby and economy (8 players, 30 HP + armor, 7 slots, money 3→12, 6 badges); ~~9+2 types with ×2 weakness only~~ (reopened by 0.2: no type chart, 11 + Normal); the type identities in `docs/types-bg.md`; final keyword names; evolution rules; 21 cards per type at 2-3-4-5-4-3 (Normal is 25 at 2-3-4-8-5-3, with a support card for each type; Dragon is no longer a type's boss: only Reshiram and Noibat have it, 2026-12-19); one Eeveelution per type; the 137-card MVP; the full-lines rule; Sturdy and Discard wording; copies 18/15/13/11/9/6; the item layout and which items can appear; Moxie once per attack; Arceus is out (don't mention it); 2 trainers per type and 3 new neutral ones per release. Full detail is in the GDD.

## Names (user, 2026-12-18)

All keyword names are final (GDD §6.3a). Strike is now **Charge**, Sweep is now **Spread**. Spells are **items**, each with a type: **Mart**, **TM** (was Move) or **Gem**. TMs are named after real moves, never after their Pokémon (Withdraw, Echoed Voice, Aqua Step…; the table is in `docs/types-bg.md`, Water), and card text reads "TM: <name>". Code names (`strike`, `cleave`, `move`, the `deepBlues` counter) are unchanged.

## Rule interpretations

Those in `docs/prototype.md` §3 are approved (28 and 30 were since reworded for the new trainer skills). The user changed 5 (Shiny is twice as strong, Recoil/goals excluded), 6 (extra time stacks), 11 (Spread uses the target's multiplier) and 23 (Recoil elimination is instant) and accepted the rest. The user may revise any of them after playtesting, so keep each one easy to change.

## Open decisions (ask the user)

None right now.

## Balance

Everything measured so far was before the 0.2 rebase, so none of it applies to the current cards. `npm run balance` writes a new `docs/balance-report.md`.

## Goal for 0.2 (history)

Rebased 2026-12-18 in three rounds. Decided: no type advantage; 11 types + Normal (Steel splits from Ground, Bug from Grass); Dragon is never a rolled type (since the 2026-12-19 dual-types rework it is only on Reshiram and Noibat); 5 types per lobby + Normal; MVP is 5 types + Normal; an evolution never has less Atk or HP than its previous stage, and its effect may differ; tripling a final always gives Shiny (no Megas, G-Max or regional forms, no Rare Candy on finals); trainer skills later. Each type is modeled on a Battlegrounds tribe, with stats and text copied from the Battlegrounds cards. A type's cards should read as that type with the name hidden, and Normal has cards that feed all 11 types' mechanics. (Older designs, from before the rebase, are in git history: commit 02c9eb9 is the last with them.)

**Normal changes (user, 2026-12-18):** Type: Null replaced Audino (same card) and evolves into Silvally, a new Badge 5 counter to small summons and walls (Sin'dorei Straight Shot). Munchlax now evolves into Snorlax. The cycle rule reads: a Pokémon that stays on the field must not evolve into a cycle card; cycle into cycle is fine.

**Card design for the MVP is done and built (2026-12-18):** Normal, Fire, Water, Grass, Fighting and Dark, 21 cards each (Normal 23, with Silvally and Komala), are mapped in `docs/types-bg.md` with full stats and text, plus terms (Debut, Choose One, Retaliate, Magnet Pull, Resilient, ₽), items (Honey, Pearl, Nature Power, Gem Day, Tomb Turning) and rules (tokens, Gems, "you use" = from your hand, plain copy). Dual types other than Dragon fit Normal (user, 2026-12-18).

**Built (2026-12-18):** `scripts/build-data.ts` now reads `docs/types-bg.md` (cards, lines, `**Types:**` lines, lobby gates) and `docs/items.md`. Every evolution is by triple; evolution items and the Psychic/Dragon items are out of 0.2. The engine is in `src/core/effects.ts` (one entry per card), with Debut, Choose One (a pending `option` question), Retaliate, Resilient, Magnet Pull (play the card onto a friendly Pokémon of the right type), knock out, plain copy, Tomb Turning, Alolan Rattata's card buff, Mart buffs (Honey, Oricorio), Grass stat-effect bonuses (Maractus, Tropius), free rerolls, Litleo's discount, Volcanion's Recoil price, Zarude, Ogerpon's wildcard triple, and TMs that improve (Work Up, Echoed Voice, Aqua Step). The UI shows ₽ on the coins, the count and the price chips; the Pokédex drops Psychic. The Outlet engine (Abra, Mewtwo and the board's Discard button) was removed on 2026-12-18; Teleport and Discard 1 stay as engine hooks, since Sabrina still discards and the GDD keeps both keywords.

## Next work (suggested)

0. **0.8: Steel**, with Badge 7 Pokémon cards ([docs/roadmap.md](docs/roadmap.md)).
1. ~~Open item questions~~ answered 2026-12-18: Itemfinder fills all current Mart slots, Rare Candy goes up exactly one badge (Badge 6 becomes another Badge 6), Ability Capsule offers any lobby skill that isn't start-of-game.
2. Later: Magnet Pull by dragging a card onto a friendly Pokémon (today you play the card, then pick the Pokémon).
3. User playtest, then a round of rule and number decisions.
4. ~~Run the balance report, and set armor~~: **no balance report until 0.11** (user, 2026-12-19), where armor is set too.
5. **Smarter AI: built** ([docs/ai-plan.md](docs/ai-plan.md)). The next fights are now drawn at the start of every turn, and the player list marks your next opponent with a pulsing red border and a NEXT tag. Briar's fight is always random (user, 2026-12-18): only the winner is chosen. Spinda never knocks out an Alolan Rattata without Sturdy (user, 2026-12-18: too low value). The balance run waits for 0.11 (item 4).
6. Easy and Hard AI, the stats screen and run history (GDD §11 "Later").

## How the user works

- Gives short answers, often numbered to match my questions. Keep questions numbered and easy to answer in a word.
- Decides through multiple-choice rounds, then says "draft", "start" or "lock in".
- Changes direction mid-task. Apply the change, re-run the checks and report honestly.
- Wants script-checked counts, not claims.
- Wants work done on `main`.
