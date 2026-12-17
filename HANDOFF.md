# Handoff: Pokémon Auto Battler (fan-made)

> 2026-12-17 · **The MVP prototype is playable, and the trainer powers are being remade one at a time** (all 9 MVP trainers done; see `docs/trainers-todo.md`). 86 tests pass. Nothing has been playtested by a person yet.
> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG). Work is on `main`.

## Where we are

- **Designed:** all 137 cards, the items, the trainers and the economy (unchanged in this round, all first-pass numbers).
- **Built:** the full prototype plan. That covers card data from the docs, a seeded combat simulator, balance runs, shop and turns with a Normal AI, and the browser UI. See `docs/prototype.md`.
- **Trainer remake (in progress):** Flannery, Nessa, Erika, Sabrina and Maylene are done, and Karen's Favorites was kept as it is. Nemona's Copycat now replaces the shop. Cynthia now has Amulet Coin (Erika's old Growth), and Erika now has Overgrowth. Sonia's Lucky Egg gives a free copy on every odd turn, Boxed until the next turn. **The MVP remake is finished.** For each one, show the type's identity, the current power and a few options; after the pick, update GDD §4.1, run `npm run data`, then the code and tests.
- **Deploy:** `.github/workflows/pages.yml` publishes to GitHub Pages on every push to `main` (README, "Deploy").
- **Stale:** `docs/balance-report.md` predates the new powers. Armor values are unchanged until a new run.
- **Watch in that run:** Flannery's free cards, Nessa with Wailord, Cynthia's money above the cap of 12, Erika's Overgrowth (how soon 5 Grass Pokémon are bought, and Send Out chains), Sabrina's weak early turns (she needs a card to discard), and Maylene's free Bulk Up (+1/+1 per turn, doubled for Fighting, so about +10/+10 on turn 5 for a Fighting Pokémon; her armor of 4 is a placeholder), and Sonia's free copies (armor 10 is probably too high now), Nemona's Copycat (it can put Pokémon above your badge in the shop, and the AI uses it like a reroll).
- **Boxed cards:** only Sonia's Lucky Egg makes them.
- **After that:** the user playtests, reviews the 29 rule interpretations in `docs/prototype.md` §3, and decides on the balance findings below. **No card numbers were changed from the balance runs**; that's the user's call.

- **Type rework (in progress):** every MVP type is being redesigned from the ground up, one at a time, starting with Fire. Decisions and open questions are in `docs/type-rework.md`. This reopens the locked mechanic matrix. **The design is complete and locked** (text and stats for all 137 cards, items, special forms, tokens, trainers), but untested. Next: build it in the game (see the last section there). No card data or code has changed for it yet. **Don't run AI games without the user's consent.**

## Run it

```bash
npm install
```

```bash
npm run dev
```

**Trainer art:** add `<trainer>.webp` (or png, jpg; lowercase, such as `flannery.webp`) to `src/ui/trainers/portraits/` and `src/ui/trainers/powers/`. It replaces the text placeholder; no code changes needed.

`npm run sprites` caches the art locally as webp (optional). The UI targets desktop and landscape phones, never portrait. Node 22 is installed.

## Files

| File | What it is |
|---|---|
| `docs/GDD.md` (v0.16), `docs/roster-mvp.md`, `docs/cards-*.md`, `docs/items.md` | The design, as before. **The game data is built from these files.** |
| `docs/prototype.md` | Architecture, what's built, and **the rule interpretations to review** (§3) |
| `docs/balance-report.md` | Latest balance run (regenerate with `npm run balance`) |
| `src/core/` | Engine: `data.ts`, `effects.ts` (every card and item), `combat.ts`, `game.ts`, `ai.ts` |
| `src/ui/` | Browser UI (plain TypeScript + DOM, Vite) |
| `scripts/` | `build-data.ts`, `sim.ts`, `balance.ts`, `fetch-sprites.ts` |
| `tests/` | Data checks (the Python checks ported), combat rules, game rules, full games |
| `tools/` | Python checks. `roster_check.py` is still the source of truth for badges and types |

## Changing cards

1. Edit the card file (or `tools/roster_check.py` for badge, type or evolution changes).
2. Run `npm run data`, then `npm test`. The data test fails if you forget step 2.
3. If the **text** changed, update the card's entry in `src/core/effects.ts` too. Numbers in effects are written in code, not parsed from text.
4. Run the Python checks too if you like; they still pass.

## Locked decisions (unchanged; don't reopen without the user)

Lobby and economy (8 players, 30 HP + armor, 7 slots, money 3→12, 6 badges); 9+2 types with ×2 weakness only; the locked mechanic matrix; final keyword names; evolution rules; 21 cards per type at 2-3-4-5-4-3 (Dragon 0-1-4-6-6-4); one Eeveelution per type; the 137-card MVP; the full-lines rule; Sturdy and Discard wording; copies 18/15/13/11/9/6; the item layout and which items can appear; Moxie once per attack; Arceus is out (don't mention it); 9 MVP trainers. Full detail is in the GDD.

## Rule interpretations

Those in `docs/prototype.md` §3 are approved (28 and 30 were since reworded for the new trainer powers). The user changed 5 (Shiny is twice as strong, Recoil/goals excluded), 6 (extra time stacks), 11 (Sweep uses the target's multiplier) and 23 (Recoil elimination is instant) and accepted the rest. The user may revise any of them after playtesting, so keep each one easy to change.

## Open decisions (ask the user)

1. **Keyword renames** for the WIP names. In code, only `KEYWORD_NAMES` and the docs need to change.
2. **Balance findings** (below): which to act on.

## Balance findings (from `docs/balance-report.md`, run before the trainer remake)

| Finding | Numbers |
|---|---|
| Game length is on target | 16.5 turns on average; 84% of games end in 14–18 |
| **Ho-Oh + Ninetales + Flareon** is the biggest combat outlier | A full Fire board gains about +228 Atk+HP in Prankster alone. Ninetales and Flareon multiply each other's triggers |
| **Darkrai + Umbreon + Urshifu** snowballs as feared | About 2.3 Umbreon triggers per combat, each a permanent +1/+2 to every Dark Pokémon |
| **Haxorus** clears boards | A big Haxorus makes about 5 of 7 small enemies faint in one attack turn |
| **Wailord + Kyogre** with shop buffs | Wailord gains 37 → 136 stats a turn over 6 turns (265/280 after 6 turns) |
| **Shaymin + Druddigon** | Shop buff grows +6/+6 a turn with two Grass Send Outs |
| **Meowth + Persian + Drampa** | Up to 9 buy-and-sell loops a turn with 10 money, if Meowth keeps appearing |
| **Duraludon + Dragonair** is *weak*, not strong | About +1.5 permanent stats a combat; the board loses to vanilla stand-ins |
| Combat text far over its stat cost | Gyarados, Mega Charizard Y, Haunter, Terrakion, Dragonite, Houndoom, Armarouge, Pidgeot and others (see report §2) |
| Combat text far under its stat cost | Gible, Axew, Dratini, Gabite (their Badge 3–4 bodies give up too many stats for small Moxie/Stalwart text) |
| Trainers | Sonia (3.73 average placement) and Cynthia (4.08) lead; Maylene (5.06) and Flannery (5.05) trail. The AI uses active powers simply, which undersells active trainers |

**Toxic** still has only Vileplume as a payoff. **Follow Me** is implemented but no MVP card uses it.

## Trainer strength after the remake (1500 all-AI games, random picks, 4.5 = fair)

Armor: Flannery 8, Nessa 8, Erika 8, Sabrina 9, Maylene 2, Karen 9, Nemona 8, Cynthia 6, Sonia 7 (30 base HP).

Maylene 2.05 (47% wins), Sonia 3.28, Flannery 3.96, Karen 4.74, Sabrina 4.95, Nessa 5.10, Nemona 5.33, Erika 5.39, Cynthia 5.56. **Maylene is still far too strong even with armor 2**: her free, growing Bulk Up is the cause, so armor won't fix it. Sonia's free copies are strong too (measured before they came Boxed, a turn later). Cynthia and Erika trail. The user decides what to change. The AI picks its trainer from the list in `aiPickTrainer` half the time, so the list is ordered by this table.

## Next work (suggested)

1. Run `npm run balance` and set armor. `aiPickTrainer`'s preference list is already updated for the remade trainers.
2. User playtest, then a round of rule and balance decisions.
3. Smarter AI uses of active trainer powers, so the trainer numbers mean more.
4. Easy and Hard AI, the stats screen and run history (GDD §11 "Later").

## How the user works

- Gives short answers, often numbered to match my questions. Keep questions numbered and easy to answer in a word.
- Decides through multiple-choice rounds, then says "draft", "start" or "lock in".
- Changes direction mid-task. Apply the change, re-run the checks and report honestly.
- Wants script-checked counts, not claims.
- Wants work done on `main`.
