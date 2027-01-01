# Pokémon Auto Battler (fan-made prototype)

A single-player, browser-based auto battler modeled on Hearthstone Battlegrounds, with Pokémon types, evolution, Shinies and trainers. The last release is 0.11.2, a patch to 0.11, which added Ground, the last type: 12 types plus Normal, 275 cards in the Mart (4 of them fossils), 14 Badge 7 Pokémon, 68 items and 53 trainers. **Strictly fan-made and non-commercial.** Pokémon and all related names and sprites belong to Nintendo, Game Freak and The Pokémon Company.

## Run it

Needs Node 22.

```bash
npm install
```

```bash
npm run sprites   # optional: caches the 697 images as webp in public/sprites (otherwise larger PNGs load from GitHub)
```

```bash
npm run dev       # then open the printed localhost URL
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game in the browser |
| `npm test` | Runs the test suite: data checks, combat rules, game rules, the AI, saved games and one full AI game (`AI_GAMES=1 npm test` plays 22 more) |
| `npm run data` | Rebuilds `src/data/*.json` from the design docs. Run it after editing a card, item, trinket or trainer in `docs/` |
| `npm run sim -- 10 1` | Plays 10 all-AI games from seed 1 and prints the results |
| `npm run ai-duel -- 100 1` | The AI against its frozen baseline: 100 seeds, each played twice with the seats swapped; average placement overall and per trainer (`--builds` adds the builds reached) |
| `npm run lab` | The bot lab: tests changes to the bots by replaying games, and reports how they play a build ([docs/lab.md](docs/lab.md)) |
| `npm run balance` | Runs 300 AI games, tests every card's text in combat, plays each of the AI's builds for six scripted turns, and writes `docs/balance-report.md` (several minutes; `-- --games 0` skips the AI games and only prints the rest, in seconds) |
| `npm run build` | Typechecks and builds a static site into `dist/` |

## Deploy

Every push to `main` runs `.github/workflows/pages.yml`, which tests, builds and publishes to https://c-crescent.github.io/pkm-bg/. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.

The published site loads images from the PokeAPI repository on GitHub; it doesn't host any.

## Where things are

| Path | What it is |
|---|---|
| `docs/types-bg.md`, `docs/items.md`, `docs/trinkets.md`, `docs/GDD.md` | The design: cards, items, trinkets (a draft), and rules with trainers. **The game data is built from these files.** |
| `docs/prototype.md` | How the prototype implements the rules, and every rule interpretation it had to make |
| `docs/roadmap.md`, `HANDOFF.md` | What is left to do; what to know before working on it |
| `docs/ai-plan.md`, `docs/lab.md`, `docs/lab/` | The bots: how they play and what was tried; the bot lab; its log |
| `docs/build-planner.md`, `docs/animations-todo.md`, `docs/trainer-art.md` | The Build Planner; missing and Runaway animations; how to add trainer pictures |
| `docs/reference/` | The Battlegrounds card reference, searched with `tools/bg_search.py` |
| `src/core/` | The game itself, with no DOM: data, effects, combat, game engine, AI |
| `src/ui/` | The browser interface |
| `scripts/` | Data build, simulations, balance runs, sprite cache |
| `tests/` | Vitest tests |
| `tools/` | `bg_search.py` searches the Battlegrounds card reference; `sharpen_portraits.py` enlarges trainer portraits |
