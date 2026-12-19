# Plan: auto-save, so a refresh doesn't lose the game

> **Built 2026-12-19.** The user's answers to the questions are at the end. Code: `src/core/journal.ts` (steps, replay, checksum), `src/ui/save.ts` (storage), `take` and `continueGame` in `src/ui/main.ts`.

## The problem

Only your name and the timer setting live in `localStorage` (`src/ui/main.ts`). The game itself is `ui.game`, in memory, so a refresh, a closed tab or a phone dropping the page ends the run.

## The approach: record what you do and play it again

Save the **seed and a list of every action** that changes the game, not the game itself. On load, make a new `Game` from the seed and run the actions again. That gets the game back exactly as it was.

This works because the engine is fully deterministic. `src/core/` never calls `Math.random` or `Date.now`, every die roll goes through the seeded `Rng`, and the AI draws from the same `Rng`. So the same seed and the same actions always give the same game, AI turns included.

**Why not save the game state directly (a snapshot)?** Two things make that hard:

- **Choices still waiting hold functions.** A pending Discover, Choose One or Incinerate keeps a `resolve` callback (`Pending` in `types.ts`), and JSON can't store a function. Discovers come from many cards and items, so a refresh in the middle of one is common.
- **The state shares objects.** `nextPairs` points at `Player` objects, `ghost.board` holds units, and `rightOf` is a `WeakMap`. Every one would need converting to ids and back.

Replaying sidesteps both problems: the callbacks are simply created again. It also gives the **combat viewer back for free**. With `record: 'human'`, fights store their frames, so a refresh during a fight can play that fight again.

## What gets recorded

A journal entry is the method name and its arguments, exactly as the UI called it:

| Action | Engine call |
|---|---|
| Pick a trainer | `pickTrainer` |
| Buy a Pokémon, an item or a badge | `buy`, `buyItem`, `buyBadge` |
| Sell, play, move, activate | `sell`, `play` (with `PlayArgs`), `move`, `activate` |
| Answer a question | `choose` (Discover, Choose One, Incinerate, and the timer's automatic `choose(0, null)`) |
| Refresh the Mart, freeze, trainer skill | `reroll`, `freeze`, `useSkill` |
| Turn flow | `playAI` (a turn opens), `endShop` (the Mart phase ends), `fight` |
| Endless mode | `keepGoing` |

`endShop` and `fight` stay separate entries, because the UI runs them apart (the Rest pause between them). `playAI` and `endShop` are given the UI's `aiTurn` again on replay.

A failed action (`ok: false`) is still recorded. The replay fails it the same way, and the dice stay in step.

## How it is built

1. **`src/core/journal.ts`** (no DOM): `recordGame(game)` wraps the methods listed above. Each call is logged, then passed through. `replay(save)` makes the game and runs the log. It keeps to core, so a Vitest test can check it without a browser.
2. **The UI calls go through the wrapper.** Every `g().buy(...)` and so on goes through the recording version. Nothing in the engine changes.
3. **Saving:** after each recorded action, `localStorage.setItem('pkm-save', …)` stores `{ version, seed, name, log, view, timerLeft, speed }`. A whole game's log is a few hundred short entries, at most some tens of kB.
4. **Loading:** if a save exists at startup, the title screen shows **Continue** next to New game. Continue replays the log with every `on…` animation hook switched off, then draws the screen once:
   - in the Mart phase, the turn timer goes on from the time that was left (a refresh doesn't reset it);
   - in a fight, the fight plays again from its start (or skip it: question 2);
   - with a question open, the question shows again.
5. **Clearing:** the save is removed when the ending popup shows (and when Endless ends), on New game and on Leave game.
6. **Version stamp:** the site redeploys on every push to `main`. A save from an older build would replay against different cards or AI, and the game would turn out differently. Each save stores the build version (the package version plus the git commit, passed in by `vite.config.ts` through `define`). If it doesn't match, Continue isn't offered (question 3).
7. **A check after replay:** the save also stores a short checksum of the human player's state (HP, ₽, the field and hand cards, the turn). If the replay doesn't match it, the save is dropped and a message says so, instead of resuming a different game.

## Risks to check while building

- **Replay time.** Replaying runs every AI turn of the game so far, including the AI's trial fights. That is the cost of an all-AI game, cut off at the current turn. If a late-game Continue takes longer than about a second on a phone, add **checkpoints**: a snapshot at the start of each turn, when nothing is pending, with the log replayed only from there. Measure first; build checkpoints only if needed.
- **Anything the replay doesn't see.** If the UI ever changes the game directly (sets a field instead of calling a method), the replay will drift. The checksum in step 7 catches this, and a test should cover each recorded method.
- **Two tabs** share one save, and the newer one wins. Good enough for a single-player game.

## Tests

- Unit tests for the journal: record a few actions, replay, compare the state (including a Discover pending at save time, and a refresh between `endShop` and `fight`).
- A resume test that plays several turns and compares the replayed game with the original. **This runs AI turns for the bots, so it needs the user's consent** (see the AI-games rule in HANDOFF).

## Decisions (user, 2026-12-19)

1. **When:** now, before Electric.
2. **A refresh during a fight** skips to its result: a short note says whether you won, and the next turn opens.
3. **A save from an older build** is dropped quietly.
4. **The resume tests** may play a few turns with bots, in `npm test` (`tests/journal.test.ts`).
5. **No pile-up** (user): there is only ever one save, under `pkm-save`, overwritten by each step. It is also dropped after 7 days unplayed, when storage refuses it, and when it fails its checksum. Any other `pkm-save…` key is removed at startup.

## As built

- Measured: a 16-turn game is 91 steps, about 1 KB, and replays in about 1 s on a Mac (Node). Continue shows "Restoring…" while it runs. No checkpoints yet; add them if it is slow on phones.
- The timer's time left is written on each step and again as the page is hidden or closed (`pagehide`, `visibilitychange`), so time spent away doesn't count and a refresh doesn't reset it.
- The champion's save is kept at the ending popup while Keep going is still possible; Continue brings the popup back.
- "Simulate the rest" (after you are out) doesn't go through the journal: there is no save by then.
