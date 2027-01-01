# Handoff: Pokémon Auto Battler (fan-made)

> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG). Work is on `main`.
>
> **0.11.2 is released (2026-12-29). Next: 0.12, the release candidate** ([docs/roadmap.md](docs/roadmap.md), which also lists what is still open from past releases). What each release added is in [CHANGELOG.md](CHANGELOG.md). How to run it, the commands and where every doc is: [README.md](README.md).

## Where we are

- **Built:** every type, the items, the trainers and the economy (all first-pass numbers), and Normal-difficulty bots.
- **Trainers:** the AI always picks its trainer at random (user, 2026-12-18). Armor copies the Battlegrounds heroes (user, 2026-12-19); it is set in 0.12.
- **Balance:** `scripts/balance.ts` tests each of the AI's builds (`BUILDS`) in combat and over six scripted turns. A new build needs a script in `PLANS`, or the run stops. `npm run balance -- --games 0` plays no AI games. **No balance report until 0.12** (user, 2026-12-19), so there is none in the repository.
- **Bots:** finishing builds more often is paused; the ideas left are in [docs/ai-plan.md](docs/ai-plan.md), "Open". Measure with the bot lab ([docs/lab.md](docs/lab.md)) against a commit that already cycles (Pass 5 or later): the frozen baseline of `npm run ai-duel` is too weak to show small gains.
- **Trinkets work, behind their switch** (Raifort and Lisia buy one of their own with it off too), with Battlegrounds' numbers and names from Pokémon. The effects are in `src/core/trinket-fx.ts`, and no games have been played to balance them. What the user hasn't decided is under 0.12 in the roadmap.
- **To review:** rules 31–45, 54 and 56–59 in [docs/prototype.md](docs/prototype.md) §3, after playtesting. The user may revise any rule there, so keep each one easy to change.
- **Don't run AI games without the user's consent.** That includes `npm run sim`, `npm run balance` and `AI_GAMES=1`. Exception: the bot lab, at up to 10 minutes a test (user, 2026-12-24).

## Rules for the code

- **Every change the UI makes to the game must go through `take(...)` in `src/ui/main.ts`** (or `fightStep`), or saves stop replaying. A new engine action the player can take needs a `Step` in `src/core/journal.ts`.
- Teleport and Discard 1 stay as engine hooks: Sabrina still discards and the GDD keeps both keywords.
- Some code names are older than the names on cards, and stay: `strike` is Charge, `cleave` is Spread, `move` is a TM, and `deepBlues` is a counter.

## Changing cards

1. Edit `docs/types-bg.md` (the table row, the `**Lines:**` line or the `**Types:**` line), `docs/items.md` for items, or `docs/trinkets.md` for trinkets.
2. Run `npm run data`, then `npm test`. The data test fails if you forget step 2.
3. If the **text** changed, update the card's entry in `src/core/effects.ts` too. Numbers in effects are written in code, not parsed from text.

## Locked decisions (don't reopen without the user)

- **Lobby and economy:** 8 players, 30 HP + armor, 7 slots, money 3→12, 6 badges (Badge 7 is cards only). Numbers: [docs/GDD.md](docs/GDD.md) §3.
- **Types:** 12 plus Normal, 5 to a lobby, no type chart. Their identities are in [docs/types-bg.md](docs/types-bg.md). 21 cards per type at 2-3-4-5-4-3; Normal is larger, with a support card for each type.
- **Evolution:** full lines only, by triple only; no evolution without its pre-evolution (user, 2027-01-01; Ursaluna and Runerigus came before this); a final's triple is its Shiny, never a Mega, G-Max or regional form. A card's text should read as its type with the name hidden.
- **Names:** every keyword name is final (GDD §6.3a). TMs are named after real moves, never after their Pokémon.
- **Items:** the layout, and which items can appear ([docs/items.md](docs/items.md)).
- **Trainers:** 2 per type, and 3 new neutral ones per release.

Designs from before the 0.2 rebase are in git history: commit 02c9eb9 is the last with them.

## How the user works

- Gives short answers, often numbered to match my questions. Keep questions numbered and easy to answer in a word.
- Decides through multiple-choice rounds, then says "draft", "start" or "lock in".
- Changes direction mid-task. Apply the change, re-run the checks and report honestly.
- Wants script-checked counts, not claims.
- Wants work done on `main`.
