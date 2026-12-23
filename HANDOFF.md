# Handoff: Pokémon Auto Battler (fan-made)

> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG). Work is on `main`.
>
> **0.8.0 (Badge 7, Geeta and stronger bots) is released, 2026-12-23. 0.9, Steel, is in progress: its cards, trainers and hard mode are in, and the user is to review its three bot builds** ([docs/roadmap.md](docs/roadmap.md)). Playtests come after a release and don't hold one back (user, 2026-12-23); 0.8's is still to do. What each release added is in [CHANGELOG.md](CHANGELOG.md); the current counts (types, Pokémon, items, trainers) are in [README.md](README.md). No other doc quotes counts, so they can't drift.

## Where we are

- **Built:** every type up to Steel, plus Normal (the list is in [docs/GDD.md](docs/GDD.md) §3.3), the items, the trainers and the economy (all first-pass numbers), a seeded combat simulator, the browser UI, auto-save, Endless mode, an optional hard mode (the bots get more money from turn 5; GDD §3), the Build Planner ([docs/build-planner.md](docs/build-planner.md)) and a smarter Normal AI ([docs/ai-plan.md](docs/ai-plan.md)). How it is built: [docs/prototype.md](docs/prototype.md).
- **AI:** `npm run ai-duel` measures it against the frozen baseline (`src/core/ai-baseline.ts`); the latest result is in [docs/ai-plan.md](docs/ai-plan.md). Per-trainer results need more games than one duel runs. The AI always picks its trainer at random (user, 2026-12-18).
- **Trainers:** 2 per type and 3 new neutral ones per release (0.8 brought one, Geeta; 0.9's five are in: Poppy and Jasmine for Steel, and Penny, Perrin and Mallow; [docs/GDD.md](docs/GDD.md) §4.1). Sabrina (Psychic, 0.10) and Rika (Ground, 0.11) are benched until their types arrive. Armor copies the Battlegrounds heroes (user, 2026-12-19); it is set in 0.12.
- **Deploy:** `.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main` (README, "Deploy").
- **Balance script:** `scripts/balance.ts` tests each of the AI's builds (`BUILDS`) in combat and over six scripted turns. A new build needs a script in `PLANS`, or the run stops. `npm run balance -- --games 0` plays no AI games. **No balance report until 0.12** (user, 2026-12-19).
- **Boxed cards:** only Sonia's Lucky Egg makes them.
- **To review:** rules 31–45 in `docs/prototype.md` §3, which the rework added, after playtesting.
- **Don't run AI games without the user's consent.** That includes `npm run sim`, `npm run balance` and `AI_GAMES=1`. Exception: `npm run ai-duel` (about 200 games per comparison) is allowed for the AI work in [docs/ai-plan.md](docs/ai-plan.md).

## In progress: bots finishing builds (paused 2026-12-22)

**Goal (user):** the bot assembles full builds more often. Everything is committed on `main`; nothing is running or half done. Details, numbers and rejected ideas: [docs/ai-plan.md](docs/ai-plan.md), Pass 4.

- **Done:** steps 1–4. Bots only plan builds they can still finish, protect and force in core pieces, and pick the build most likely to come together early, away from contested ones.
- **Where it stands:** steps 2–3 raised full builds of 2+ slots on the field from 26.5% / 22.6% to 45.5% / 40.6% (seeds 1–100 / 101–200), with placement level. Step 4 then placed better against the step 3 bot (4.33 and 4.36, where 4.5 is even), but finished no more builds: 32.1% against 31.3%, then 28.3% against 31.9%. These last shares come from lobbies of 8 strong bots, so they don't compare with the first ones.
- **The user's rules for build choice:** no build is weak; a poor place means its key pieces came late. Don't force a build that is hard to finish. If someone else is buying its pieces, go for another. `swarm` is Golisopod first, and early, then one summoner. `selfburn` doesn't need Charmeleon.
- **Next, to choose from:**
  0. **Cycling is the bots' default since Pass 5** (user, 2026-12-22): built, every build tagged `cycle`, `items` or `reroll`. The user reviewed the tags (table in docs/ai-plan.md, Pass 5).
  0b. **Levelling and hunting for the missing piece** are built (docs/ai-plan.md, Pass 6): a few more builds finished, slightly sooner, with placement level. **The bots are meant to be a stronger late-game opponent for a real player** (user, 2026-12-22), so a slightly worse place against older bots is fine.
  0c. **Keep tuning `debuts`** (user, 2026-12-23). Three passes are on `main` (docs/ai-plan.md, "Build review: `debuts`"). It is far stronger from a field with a Raichu (3.95 to 5.05 against the bot before them), but about even in whole games with Electric always in (49 to 53 wins of 102; the second pass had 111 to 87 of 198), and only 29 of 240 bots ever got a Raichu. Not tried yet:
     - Where whole games are lost: replay bots that lean toward it and never finish.
     - Hunting harder for Audino or Electivire on the first turns after a Raichu: two thirds of bots starting from one still find neither in time.
     - After it runs: a second Raichu, a second repeater and Terapagos seldom turn up, at about one reroll a turn.
     - The guesses in `src/core/ai.ts`: `raichuValue` (0.15 a stat, at most 20) and `keywordWorth` (5 a trigger, at most 15).
     - Dropped, so don't repeat: `digs`, collecting Pikachu for a triple, a third core slot for a second repeater or Terapagos.
  0d. **The build review is done** (2026-12-23): all 25 builds, then three new ones, `dracozolt`, `rabsca` and `cardplay` (docs/ai-plan.md, "Builds reviewed one by one"). A Yveltal build was tried and left out. `apm` stays rare, as few bots ever find an Ampharos.
  1. Pieces most often missing: Xurkitree or Luxray (`handbuff`), a generator (`feathers`), Salamence. Check whether the bot is too late to their badge or doesn't reroll enough.
  2. `swarm` is rare now: 31 of 800 players in the last run (seeds 1–100). It is given up when Golisopod hasn't come by turn 8 (user), but the badge curve reaches its Badge 5 only on turn 8. A bot with an early Wimpod could level faster, or save up for a triple of it.
  3. Tune the guesses in `src/core/ai.ts`: `RIVAL_SHARE`, `FORCE_CHANCE`, `HUNT_CHANCE`, `PIECE_LEVEL`, `LAST_TURN`, `LEAD_TURN`. Only the whole of step 4 was measured in the direct match, not each part.
  4. Step 5: trial fights a few turns ahead. The slowest, so last.
- **Balance scripts:** `npm run balance -- --games 0` runs through at full size again (2026-12-23). The Badge 2 opening was measured: within noise (Pass 5).

**Measuring.** `npm run ai-duel -- 100 1 --builds`, then seeds `100 101`. Runs of about 200 games may go in parallel, and so may anything in a cloud session (user, 2026-12-22): split the seeds over the cores, one process each, leaving one core free (4 cores: 3 × `33`, from seeds 1, 34 and 67), and pool the results weighted by games. Longer runs on the user's own computer go one at a time, never in parallel (user). The frozen baseline is now too weak to show small gains, so play the new bot against an earlier commit (about 10 minutes for 200 games), one that already cycles (Pass 5 or later): cycling is how the bots play, not something to measure away. From the repo, with `REF` the commit to beat:

```bash
REF=HEAD; H=$(mktemp -d); cp -r src scripts package.json tsconfig.json $H/
git show $REF:src/core/ai.ts | sed "s#'./ai-builds'#'./ai-builds-prev'#" > $H/src/core/ai-baseline.ts
git show $REF:src/core/ai-builds.ts > $H/src/core/ai-builds-prev.ts
npx esbuild $H/scripts/ai-duel.ts --bundle --platform=node --format=esm --outfile=$H/h2h.mjs --log-level=warning && node $H/h2h.mjs 100 1 --builds
```

"Baseline" in its output is then the bot at `REF`.

## Rules for the code

- **Every change the UI makes to the game must go through `take(...)` in `src/ui/main.ts`** (or `fightStep`), or saves stop replaying. A new engine action the player can take needs a `Step` in `src/core/journal.ts`.
- Teleport and Discard 1 stay as engine hooks: Sabrina still discards and the GDD keeps both keywords.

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
| `docs/build-planner.md` | The Build Planner: what was decided and how it is built |
| `tools/` | `bg_search.py`, which searches the Battlegrounds card reference. `docs/types-bg.md` is the source of truth for cards, badges and types |

## Changing cards

1. Edit `docs/types-bg.md` (the table row, the `**Lines:**` line or the `**Types:**` line), or `docs/items.md` for items.
2. Run `npm run data`, then `npm test`. The data test fails if you forget step 2.
3. If the **text** changed, update the card's entry in `src/core/effects.ts` too. Numbers in effects are written in code, not parsed from text.

## Locked decisions (unchanged; don't reopen without the user)

Lobby and economy (8 players, 30 HP + armor, 7 slots, money 3→12, 6 badges); ~~9+2 types with ×2 weakness only~~ (reopened by 0.2: no type chart, 11 + Normal); the type identities in `docs/types-bg.md`; final keyword names; evolution rules; 21 cards per type at 2-3-4-5-4-3 (Normal is larger, with a support card for each type; Dragon is no longer a type's boss: only Reshiram and Noibat have it, 2026-12-19); one Eeveelution per type; the 137-card MVP; the full-lines rule; Sturdy and Discard wording; copies 18/15/13/11/9/6; the item layout and which items can appear; Moxie once per attack; Arceus is out (don't mention it); 2 trainers per type and 3 new neutral ones per release. Full detail is in the GDD.

## Names (user, 2026-12-18)

All keyword names are final (GDD §6.3a). Strike is now **Charge**, Sweep is now **Spread**. Spells are **items**, each with a type: **Mart**, **TM** (was Move) or **Gem**. TMs are named after real moves, never after their Pokémon (Withdraw, Echoed Voice, Aqua Step…; the table is in `docs/types-bg.md`, Water), and card text reads "TM: <name>". Code names (`strike`, `cleave`, `move`, the `deepBlues` counter) are unchanged.

## Rule interpretations

Those in `docs/prototype.md` §3 are approved (28 and 30 were since reworded for the new trainer skills). The user changed 5 (a Shiny does what its golden BG card does; reworded 2026-12-21), 6 (extra time stacks), 11 (Spread uses the target's multiplier) and 23 (Recoil elimination is instant) and accepted the rest. The user may revise any of them after playtesting, so keep each one easy to change.

## Open decisions (ask the user)

None right now.

## Balance

There is no balance report in the repository. Everything measured before the 0.2 rebase no longer applies. `npm run balance` writes `docs/balance-report.md`; it is next run in 0.12.

## Decisions from the 0.2 rebase

Rebased 2026-12-18 in three rounds. Decided: no type advantage; 11 types + Normal (Steel splits from Ground, Bug from Grass; Dragon became the 12th type in 0.7); 5 types per lobby + Normal; MVP is 5 types + Normal; an evolution never has less Atk or HP than its previous stage, and its effect may differ; tripling a final always gives Shiny (no Megas, G-Max or regional forms, no Rare Candy on finals); trainer skills later. Each type is modeled on a Battlegrounds tribe, with stats and text copied from the Battlegrounds cards. A type's cards should read as that type with the name hidden, and Normal has cards that feed all 11 types' mechanics. (Older designs, from before the rebase, are in git history: commit 02c9eb9 is the last with them.)

**Normal changes (user, 2026-12-18):** Type: Null replaced Audino (same card) and evolves into Silvally, a new Badge 5 counter to small summons and walls (Sin'dorei Straight Shot). Munchlax now evolves into Snorlax. The cycle rule reads: a Pokémon that stays on the field must not evolve into a cycle card; cycle into cycle is fine.

## Next work (suggested)

0. Bots finishing builds, if the user wants to go on with it (above).
1. **0.9: Steel** ([docs/roadmap.md](docs/roadmap.md)). The cards, the trainers and three bot builds are in. The user accepted the open gaps as they are (2026-12-23). Left: tuning `metalcoat` and `magnets` (under way; `durant` is done), the user's review of the three builds, and the release itself, which the user calls: the version number, the CHANGELOG heading and the status lines in the docs. Delete `docs/steel-plan.md` once Steel is released (roadmap, "What a type release contains").
2. User playtest of 0.8 and 0.9, after the 0.9 release, then a round of rule and number decisions.
3. 0.12: Easy and Hard AI, the stats screen and run history (GDD §11 "Later"), the balance run and armor.

## How the user works

- Gives short answers, often numbered to match my questions. Keep questions numbered and easy to answer in a word.
- Decides through multiple-choice rounds, then says "draft", "start" or "lock in".
- Changes direction mid-task. Apply the change, re-run the checks and report honestly.
- Wants script-checked counts, not claims.
- Wants work done on `main`.
