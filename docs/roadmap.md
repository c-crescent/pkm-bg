# Roadmap to 1.0

What is left. What each release added is in the [CHANGELOG](../CHANGELOG.md). The contents of 0.12 and 1.0 are proposals for the user to confirm.

## How releases work

- **Every release is playtested, after it is out** (user, 2026-12-23). A playtest doesn't hold a release back or get a milestone of its own; what it finds goes into patches (user, 2026-12-24).
- **Every release adds 3 new neutral trainers** (user, 2026-12-20).
- **No balance report until 0.12** (user, 2026-12-19). Armor stays as it is until then too.
- Every release ends the same way: tests pass, and the CHANGELOG, docs and HANDOFF are current. **Counts** (types, Pokémon, tokens, items, trainers) are written only in the README and the CHANGELOG (user, 2026-12-21).
- **A plan** (`docs/<name>-plan.md`) is deleted once it is released and everything in it is in its home: types-bg.md, items.md, GDD §4.1 or ai-plan.md (user, 2026-12-21). It stays in git history.

## Where we are

0.11.2 is released (2026-12-29). All 12 types plus Normal are in. Next: 0.12.

## Open from past releases

- [ ] **Playtests** by the user of 0.8, 0.9, 0.10 and 0.11.
- [ ] **Rules to review:** [prototype.md](prototype.md) §3, 31–45 (the type rework), 54 and 56–59 (Psychic), and the Psychic rules in [types-bg.md](types-bg.md).
- [x] **A Normal support card for Psychic:** Stantler is Vicious Mindslasher ("Whenever you use a Mart item, give this and your Emissary +1/+2.") at Badge 4, only with Psychic (user, 2027-01-01). Its strength is not measured.
- [ ] **More items for Ground**, for the user to decide.
- [ ] **Gaps in Psychic:** Alakazam carries every build, as the only card that discards more than one a turn; little makes cards to discard before Badge 4; and no Psychic card gives Stalwart, Double Hit or Toxic, or hits neighbors.
- **Gaps in Steel, accepted for 0.9** (user, 2026-12-23): no card finds the Steel Pokémon without Magnet Pull, none gives an extra attack or hits neighbors, and Steel has one item. Frantic Alarm-o-Bot and Scavenge for Parts could fill the last two.
- [ ] **Not measured:** the bots' play of 0.11's five trainers, and the Excavation Sites build since the Sites went back to 5 turns.

**To watch in playtests:**
- Pairs of Cosmog, whose bonus grows with every discard and has no limit.
- Excavation Sites, the weakest of Ground's three builds in bot games.
- Marowak with Lunatone (a fossil a turn is also an Excavate a turn), Diancie with Double Hit, Golurk with Runerigus, and Groudon with other ways to get a Shiny.

## 0.12: Release candidate

No new types. The cross-cutting work that doesn't belong to any one type:

- [ ] Easy, Normal and Hard AI chosen on the menu (GDD §9). The hard mode from 0.9 gives the same bots more money; it isn't a better AI.
- [ ] **Trinkets** ([trinkets.md](trinkets.md)), behind a switch on the title screen that is off by default. 0.12 is the plan's recommendation; they can go in a later release.
  - [x] The switch, the table, and the offers on turns 6 and 9.
  - [x] All 40 effects.
  - [x] Your trinkets and your rivals' on the screen, and a How to play entry.
  - [x] Bots that pick by cost and fit. Not measured: no games have been played to tune it or to balance the trinkets.
  - [x] Names from Pokémon (user, 2027-01-01: "go with this for now").
  - [ ] For the user to decide: whether the bots get them, and the release. Ground's two trinkets are decided (user, 2027-01-01).
- [ ] The release's 3 new neutral trainers. Raifort and Lisia, who buy a trinket of their own, are in (user, 2027-01-01); the third is open.
- [x] A new ending summary (user), shown when a game is over. The user picked the "report card" of three designs (2027-01-01).
- [ ] A stats screen and run history in local storage.
- [ ] Performance on phones, settings, sound if wanted.
- [ ] Accessibility: a colour-blind cue on types (a shape or letter beside the colour) and a text-size option. Keyboard play is out of scope (user, 2026-12-18); so are screen readers.
- [ ] Tune the damage cap and the turn timer.
- [ ] A full balance pass over every lobby mix, **where armor is finally set** from the results of `npm run balance`, docs and legal text.

## 1.0

All 12 types plus Normal playable, with the balance report current and the docs describing the game as it is.

## Questions for the user

1. Are sound and multiplayer wanted at all? Neither is in the GDD; the roadmap leaves out multiplayer.
