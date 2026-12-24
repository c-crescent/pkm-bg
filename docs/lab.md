# The bot lab

`npm run lab` measures changes to how the bots play. Use it for every build tuning, in place of scripts of your own.

**Limit (user, 2026-12-24):** a test may take up to 10 minutes without asking. Longer ones, `npm run sim`, `npm run balance` and `AI_GAMES=1` still need the user's OK. On the user's own computer, run one at a time.

## Tuning a build, in order

1. **Read what was tried.** `npm run lab -- log --build emissary`, then the build's review in [ai-plan.md](ai-plan.md) (tests before 2026-12-24 are only there).
2. **See where bots lose it.** `npm run lab -- report --build emissary`: how many lean toward it, run it and finish it, from which turn, the slots the rest never filled, ₽ and rerolls wasted. It ends with the worst games, each with the command that tells it turn by turn. Read two or three.
3. **See what the cards are worth.** `npm run lab -- worth --build emissary --turn 8`, best from a field the build has by then (`--field`). Tune for the cards that matter most. `--cards` alone, with no build, measures cards in any lobby.
4. **Race ideas, several at once:**
   `npm run lab -- test --build emissary --idea "Reroll for its pieces earlier" --new SEEK_BADGE=3 --new SEEK_BADGE=5`
   Start with whole games. A gain that only shows from a given field hasn't helped the bots yet: rerolling from any badge won 3 of 3 field tests and nothing in 288 whole games.
5. **Check the result once in normal games,** on new seeds: `npm run lab -- check --build emissary --idea "Emissary tuning"`.
6. **Commit the log** (`docs/lab/`) with the change, and write what was learned into the build's review.

## Versions

A version is `src/core/ai.ts` and `src/core/ai-builds.ts`. The rest of the engine is always the working tree's, so a changed card can't be tested as a version.

| Written as | Is |
|---|---|
| `work` | The working tree |
| `main`, `1a2b3c4` | Any git ref |
| `idea.patch` | A patch on top of the working tree (`git diff > idea.patch`) |
| `SEEK_BADGE=3` | The working tree with one number changed (`const SEEK_BADGE = 4`) |
| `main:SEEK_BADGE=3,HUNT_CHANCE=0.05` | Any of the first three, with numbers changed |

`--old` is `HEAD` unless you say otherwise (`origin/main` for `check`), so uncommitted work is tested with `--new work`.

## How `test` works

1. The old bots play a whole game.
2. Before each bot's turn, each new version plays the same turn in a copy of the game. If both end in the same state, there is nothing to measure.
3. At the first difference, that bot plays on with each version, twice (`--reruns`), on the same dice. The other seven repeat what they did in the first game.

A result is in places, averaged over all 8 bots of every game: those that never played differently count as 0. With `--field`, only the bots given the field count. `±` is one standard error.

**It stops by itself.** It looks after 12 games and every 6 from there. It stops at a gain or loss of 3 errors, or once a difference of 0.1 places (0.3 with `--field`) is unlikely: `--margin` changes that. A version that clearly trails the best one drops out.

**What it can't show**
- The other seven don't react: cards the bot takes from them, and the damage it deals, change nothing for them. A big gain may read a little small. `check` has no such limit, but needs several times the games.
- What a version picks from a choice left over from the last turn (a Discover from Rest) isn't tested: the old bot always picks.
- "Had it" and "Without" in a report mostly say which bots lasted longer. `worth` measures a card.

## Learning from exported games

A player exports games from **Match history** or the game over screen ([prototype.md](prototype.md) §1). Keep the files in `docs/lab/games/`: they hold no name, but the repository is public.

1. **`npm run lab -- games docs/lab/games`** (seconds) lists the games, and compares you with the seven bots in the same games turn by turn: HP, badge, field, ₽ left, rerolls.
2. **`npm run lab -- learn docs/lab/games`** (up to 10 minutes, `--minutes`) finds turns played better than the bot would have:
   - The bot plays each of your turns from the same Mart, field and ₽. Where it ends the same, there is nothing to learn.
   - Otherwise bots play the game on from both versions, on the same dice. After each look the less promising half drops out.
   - The best 6 (`--top`) are played on up to 24 more times on new dice. Only those runs count, and only a gain of 2 errors is shown, with both turns told step by step.
3. **Turn what you see into an idea** and race it with `test`. A find is a hint, never a reason to change the bots by itself.

Each game is replayed with the engine and bots of the commit that played it, and every turn's checksum must match. A game whose commit isn't on `main` (or in this checkout) is left out, and so is one that comes out differently.

**What it can't show**
- One turn is mostly luck: places after the same turn differ by about 2. Ten or more games give the table by stage some meaning, and patterns across finds matter more than any one.
- Your rerolls may simply have been luckier than the bot's. Look for the choice behind a find.
- Bots play the rest, so a plan they can't carry on looks worse than it was. `games` helps there.
- 10 minutes are enough for a first look at every turn of roughly 8 games on 3 cores. With more, it says how many turns it got to.
- Lessons are about the bots of that version. Check that the current ones still do it.

## Files

`scripts/lab/`: `main.ts` (commands, stopping, log), `replay.ts` (the replay test), `track.ts` (records, normal games, one game told), `report.ts`, `stats.ts`, `versions.ts` (bundles versions side by side), `worker.ts`. For exported games: `logs.ts` (commands, engines by commit), `log-run.ts` (replays and plays on, on that commit's engine), `log-worker.mjs`. Raw records go to `.sims/lab/`. The log is `docs/lab/<build>.jsonl`, one line a test; `all.jsonl` is for tests with no build.
