# Roadmap: 0.2.0 to 1.0

> **DRAFT (2026-12-18), for the user to verify.** The milestones and their order are proposals. Release numbers are package versions; the "0.2 / 0.3 / 0.4" in the GDD and HANDOFF are older design-pass labels and don't map one to one.

## How releases work

- **Every release is playtested, after it is out** (user, 2026-12-23). A playtest doesn't hold a release back. Playtesting doesn't get a milestone of its own.
- **Each type is its own minor version.** 0.8 is the exception: it has no new type. A type release ships the whole type: its cards, its items, its trainers and skills, and the bot builds that play it. Nothing about a type waits for a later release.
- **Every release adds 3 new neutral trainers** (user, 2026-12-20), on top of the type's own two.
- **Animations:** a card that makes other effects trigger again gets no effect of its own and no bolt (user; docs/animations-todo.md).
- **No balance report until 0.12** (user, 2026-12-19). Types are added without one; `npm run balance` is next run in the 0.12 balance pass.
- Every release ends the same way: tests pass, and the CHANGELOG, docs and HANDOFF are current. **Counts** (types, Pokémon, tokens, items, trainers) are written only in the README and the CHANGELOG (user, 2026-12-21); no other doc quotes them.

### What a type release contains

- [ ] 21 Mart cards on the 2-3-4-5-4-3 layout, full evolution lines, modeled on a Battlegrounds tribe (docs/types-bg.md), with the type's Debut, keywords and tokens.
- [ ] The type's Mart items (gated to the type, mapped from the Tavern spells in docs/spells-bg.md), TMs and Gems where it uses them.
- [ ] Trainers: the benched one for the type, plus a second (the target is 2 per type), each with a remade skill from a Battlegrounds hero power. For each skill: pick a direction, draft the text, lock it, then update [GDD.md](GDD.md) §4.1, run `npm run data`, update the code (`game.ts`, `ai.ts` and `effects.ts` in `src/core/`, as needed) and run `npm test`.
- [ ] 3 new neutral trainers (user, 2026-12-20).
- [ ] Bot builds: the type's builds in docs/ai-plan.md, built into the AI (cores, helpers, counters, freeze and levelling behavior), and tested.
- [ ] Second types: only where the Battlegrounds original has two tribes (user, 2026-12-19; [types-bg.md](types-bg.md), rule 10). Dragon only where the original is a Dragon.
- [ ] Lobby: the type joins the pool the 5 lobby types are drawn from.
- [ ] Plan: the type is drafted in `docs/<type>-plan.md` (cards with their Battlegrounds originals, items, trainers, builds, rules). Once everything in it is in its home (types-bg.md, items.md, GDD §4.1, ai-plan.md), and the type is released, **delete the plan** and point its links at those homes (user, 2026-12-21). It stays in git history.
- [ ] Balance: the AI's new build is checked with `ai-duel`, and the build gets its script in `scripts/balance.ts` so the 0.12 run can use it. No balance report until 0.12 (user, 2026-12-19). Armor stays as it is until every type is in (user, 2026-12-18): synergy changes the overall picture.

## Where we are (0.11.1 released)

- Released (0.11.1): a patch, with Arceus and the No time limit switch.
- Before it (0.11.0): Ground, the last type, with five trainers and the match history. All 12 types plus Normal are in the lobby pool. Counts are in the README.
- Before that (0.10.0): Psychic, the Emissary and five trainers.
- The bots' 25 builds from before Steel were reviewed one by one, as the user asked (done 2026-12-23; [ai-plan.md](ai-plan.md)).
- Next: 0.12, the release candidate.
- Armor copies the Battlegrounds heroes since 2026-12-19 (user; GDD §4.1) and is balanced once every type is in. The rules in docs/prototype.md §3 that the rework added (31–45) are still unreviewed.

## 0.3: Flying (Pirates), released 2026-12-19
Skyla and a second Flying trainer, Kahili. First release with a pool bigger than the lobby, so **lobby rotation goes live** (5 types per lobby from the pool). Includes the balance script rewrite.

- [x] **Cards** (2026-12-19): 21 Mart cards with Activate and the Feathers ([types-bg.md](types-bg.md), Flying).
- [x] **Lobby rotation** (2026-12-19): 5 of the 6 types per lobby (7 since 0.5). A card is in when any of its types is (changed 2026-12-19).
- [x] **Bot build** (2026-12-19): any 2 generators and 2 payoffs ([ai-plan.md](ai-plan.md), Flying).
- [x] **Trainers** (2026-12-19): Skyla's *Skyliner* and Kahili's *On Target*.
- [x] **Balance script** (2026-12-19): sections 3 and 4 of `scripts/balance.ts` now follow the AI's builds. No card tuning in 0.3 (user, 2026-12-19). A report hasn't been run.

- [x] **Show the lobby's types** (2026-12-19): over the trainers to choose from, then under the player list (on a phone, with the log).
- [x] **Endless mode** (2026-12-19, user): the champion can keep going against #2 and #3 until their HP runs out ([GDD.md](GDD.md), section 9). The ending is now a popup over the table.
- [x] **Two more cards for types already in** (2026-12-19, user), each in place of an old effect:
  - [x] *Devilish Distractor* (Demon, so Fire; Tier 5, 4/8): now Oricorio (Baile Style), in place of its old effect (user, 2026-12-19).
  - [x] *Tranquil Meditative* (Naga, so Water; Tier 5, 3/8, legacy pool): now Golduck (Lapras until 0.5) at Badge 5, with the TM Rain Dance. Cloyster moved to Badge 4.

## 0.3.1: Auto-save, released 2026-12-19

- [x] **Auto-save** (user: "now"): a refresh no longer loses the game ([prototype.md](prototype.md) §1, Saving).

## 0.4.0: Dual types cut back and the tripling choice, released 2026-12-20

- [x] **Dual types cut back** (2026-12-19): the rules are in [types-bg.md](types-bg.md), rule 10; the `npm run ai-duel` check passed (new AI 3.44, baseline 5.56). Dragon comes off the other types (only Reshiram and Noibat keep it), most cards get one type, three bosses are replaced (Suicune, Buzzwole, Pecharunt) and Rayquaza leaves. A card is in the lobby when any of its types is.
- [x] **Tripling is a choice** (2026-12-20, user): a triple of a Pokémon that can evolve offers its next stage (or each form) or its Shiny self, at every stage. The Present comes either way, ending the turn with the choice open evolves, and bots always evolve ([GDD.md](GDD.md) §8.5). `ai-duel` (40 pairs): the new AI still beats the baseline.
- [x] **Shorter evolution animation** (2026-12-20, user): 1.2 s, down from 2.4 s.
- [x] **Triple glow on a Discover** (2026-12-20, user): a Pokémon that would complete a triple glows, as in the Mart.

## 0.5: Electric (Murlocs), released 2026-12-20

Iono (benched since the GDD) and a second Electric trainer, Elesa. The cards and rules: [types-bg.md](types-bg.md), Electric.

- [x] **3 neutral trainers** (2026-12-20, user): Ariana, Rosa and Gwynn ([GDD.md](GDD.md) §4.1).
- [x] **Cards** (2026-12-20): 21 Mart cards and Audino, Normal's support card ([types-bg.md](types-bg.md), Electric). The engine reads the hand in combat, triggers a neighbour's Debut, and gives random combat keywords.
- [x] **Items** (2026-12-20): Cell Battery and Electric Memory are Electric's (they were Earth Plate and Soft Sand, Ground items); the old Badge 6 Cell Battery is out and Dragonstorm is parked for Dragon.
- [x] **Trainers** (2026-12-20): Elesa's *Highway Star* and Iono's *Electric Streamer*.
- [x] **Lobby** (2026-12-20): Electric joins the pool; a lobby draws 5 of the 7 types.
- [x] **Bot builds** (2026-12-20): hand buffing, Debuts and cycling ([ai-plan.md](ai-plan.md), Electric).
- [x] **UI and animations** (2026-12-20): a summon from the hand in combat, Tadbulb's Runaway (Pichu has none, user), Elesa's live counter, the Pokédex filter ([animations-todo.md](animations-todo.md)).
- [x] **Released 0.5.0** (2026-12-20, user).

## 0.6: Bug

Modeled on Battlegrounds' Beasts; two new trainers. **Released 2026-12-20.**

- [x] **Cards** (2026-12-20): 21 Mart cards and 4 tokens, plus Dunsparce for Normal ([types-bg.md](types-bg.md), Bug).
- [x] **Lobby** (2026-12-20): 5 of the 8 types.
- [x] **Trainers** (2026-12-20): Viola's *Capture the Moment* and Katy's *Secret Ingredient*, and the neutral Emma, Roxie and Canari.
- [x] **Bot builds** (2026-12-20): `aftermath`, `genesect` and `swarm`, first pass ([ai-plan.md](ai-plan.md), Bug), with scripts in `scripts/balance.ts`.
- [x] **Measured** (2026-12-20): `ai-duel` 3.64 against 5.36 ([ai-plan.md](ai-plan.md), Bug).
- [x] **Trainer art** (2026-12-20): portraits and skill art for Viola, Katy, Emma, Roxie and Canari.
- [x] **AI** (2026-12-20): items aimed at Genesect; Roxie's ₽2 and Canari's counter valued ([ai-plan.md](ai-plan.md), Bug).
- [x] **Playtest** by the user (2026-12-20).
- [x] **Released 0.6.0** (2026-12-20).
- [x] **Build Planner** (user, built 2026-12-20): mark up to 7 Pokémon in the Pokédex, save up to 20 builds in localStorage, export and import them, and make a selected build's cards glow in the Mart. Spec in [build-planner.md](build-planner.md).

## 0.7: Dragon

Modeled on Battlegrounds' Dragons; two new trainers (user, 2026-12-20: Dragon goes before Psychic). **Released 2026-12-21.**

The plan (locked 2026-12-21) was deleted on release; it is in git history at 8ad91e7.

- [x] **Cards** (built 2026-12-21): 19 Mart Dragons and 5 Apple Dragon tokens ([types-bg.md](types-bg.md), Dragon). Reshiram, Noibat and Dracovish count as Dragons too. Kept combat gains (Tyrunt, Dragonair), Bagon's Training to 6 Atk, Tyrantrum's and Druddigon's Activates.
- [x] **Normal** (built 2026-12-21): Drampa is Nadina the Red at Badge 4, only with Dragon; its old Debut doubling went to Terapagos (Badge 5).
- [x] **Item** (built 2026-12-21): Dragon Fang (Badge 4, ₽2) took Leftovers' place. Dragonstorm stays parked.
- [x] **Trainers** (built 2026-12-21): Iris (*Fighting Spirit*) and Clair (*Rising Current*); neutral Lyra, Serena and Drasna.
- [x] **Lobby** (built 2026-12-21): Dragon joins the pool; a lobby draws 5 of 9 types.
- [x] **Art** (2026-12-21): all five new trainers ([trainer-art.md](trainer-art.md)).
- [x] **Bot builds** (first pass, 2026-12-21): `salamence`, `dragonite` and `garchomp` ([ai-plan.md](ai-plan.md), Dragon), with their `PLANS` in `scripts/balance.ts`.
- [x] **Playtest** (user, 2026-12-21).

## 0.8: Badge 7 and stronger bots

No new type: Steel moved to 0.9 (user, 2026-12-23), and every later version moved up by one. One neutral trainer instead of three. **Released 2026-12-23.**

- [x] **Badge 7 Pokémon cards** (user, 2026-12-21). The 11 cards are in ([types-bg.md](types-bg.md), Badge 7).
- [x] **Geeta** (user, 2026-12-23): her *Champion Assessment* brings a Badge 7 Pokémon into the game ([GDD.md](GDD.md) §4.1).
- [x] **Shinies** do what their Battlegrounds originals' golden cards do (CHANGELOG).
- [x] **Pools:** Mart items come from a shared pool, and Badge 1 and 6 Pokémon have Battlegrounds' number of copies ([GDD.md](GDD.md) §3.1).
- [x] **Bots:** they cycle, level and reroll for their build's missing pieces; all 25 builds were reviewed one by one, and three are new: `dracozolt`, `rabsca` and `cardplay` ([ai-plan.md](ai-plan.md)).
- [ ] **Playtest** by the user, after the release.

## 0.9: Steel

Modeled on Battlegrounds' Mechs; two new trainers, and 3 new neutral ones. Moved from 0.8 (user, 2026-12-23). **Released 2026-12-23.**

The plan (locked 2026-12-23) was deleted on release; it is in git history at 60a61fd.

- [x] Magnet Pull carries text, and the engine has what Steel's Magnetic cards need (types-bg.md, Grass rule 3): a count of merged cards, a Discover that merges, random cards with Magnet Pull, and extra Mart item stats while a card is on the field.
- [x] **Steel cards** (user, 2026-12-23): 19 new Pokémon, with Ferroseed and Dhelmise as the other two of its 21 ([types-bg.md](types-bg.md), Steel).
- [x] **Normal:** Porygon is Kangor's Apprentice at Badge 4, only with Steel.
- [x] **Lobby:** Steel joins the pool; a lobby draws 5 of 10 types.
- [x] **Magearna**, Steel's Badge 7 Pokémon: Geeta offers it now that Steel is a lobby type.
- [x] **Bot builds** (first pass, 2026-12-23): `metalcoat`, `magnets` and `durant` ([ai-plan.md](ai-plan.md), Steel), with their `PLANS` in `scripts/balance.ts`.
- [x] **Trainers** (user, 2026-12-23): Poppy and Jasmine for Steel; Penny, Perrin and Mallow, neutral ([GDD.md](GDD.md) §4.1). The bots play them (first pass, [ai-plan.md](ai-plan.md)).
- [x] **Hard mode** (2026-12-23): an optional switch on the title screen that gives the bots more money from turn 5 ([GDD.md](GDD.md) §3). The switch that turned the turn timer off went with it, and came back as No time limit on 2026-12-25.
- [x] **Open gaps accepted as they are for 0.9** (user, 2026-12-23): no card finds the Steel Pokémon without Magnet Pull, none gives an extra attack or hits neighbors, and Steel has one item. The plan names Battlegrounds cards that could fill the last two (Frantic Alarm-o-Bot, Scavenge for Parts).
- [x] **Tuned the bot builds** with games (2026-12-23): `durant`, `magnets` and `metalcoat` ([ai-plan.md](ai-plan.md), Steel, and "Build review").
- [x] **Reviewed the bot builds** (user, 2026-12-23).
- [x] **Released 0.9.0** (2026-12-23).
- [ ] **Playtest** by the user, after the release.

## 0.10: Psychic

Discard cards for power, and wake an Emissary in combat. **Released 2026-12-24.** Psychic was cut in 0.2. The design from before the rebase (docs/cards-psychic-fighting-dark.md, docs/type-rework.md) is in git history, at commit 02c9eb9.

The plan (cards locked 2026-12-23) was deleted on release; it is in git history at b23e238.

- [x] **Engine** (2026-12-23): the Emissary (Battlegrounds' Deity) and the discards ([prototype.md](prototype.md) §2 and rules 51–60).
- [x] **Cards** (2026-12-23): 21 Mart cards, Mew at Badge 7, and the Unown and Solosis tokens ([types-bg.md](types-bg.md), Psychic).
- [x] **Items** (2026-12-23): Twisted Spoon and Sparkling Stone, next to Odd Keystone ([items.md](items.md)).
- [x] **Type trainers** (2026-12-23): Sabrina and Olympia ([GDD.md](GDD.md) §4.1).
- [x] **3 neutral trainers** (user, 2026-12-23): Hilda, Whitney and Acerola ([GDD.md](GDD.md) §4.1).
- [x] **Bot builds** (2026-12-23): `solosis`, `emissary` and `unown`, each tuned with games ([ai-plan.md](ai-plan.md), Psychic).
- [x] **Runaway animations** for Abra, Girafarig and Farigiraf: none (user, 2026-12-23). Linked cards look temporary instead ([animations-todo.md](animations-todo.md) §4).
- [ ] **Review** by the user of the engine's readings: prototype.md rules 54 and 56–59, and types-bg.md, Psychic rules.
- [ ] **A Normal support card** for Psychic, as the other types have: open. The plan suggests Khadgar ("Your cards that summon minions summon twice as many"), for the Unown build; not tested.
- [ ] **Other gaps the plan left open:** Alakazam carries every build, as the only card that discards more than one a turn; little makes cards to discard before Badge 4; and no Psychic card gives Stalwart, Double Attack or Poisonous, or hits neighbors.
- [ ] **To watch in playtests:** pairs of Cosmog, whose bonus grows with every discard and has no limit.
- [x] **Released 0.10.0** (2026-12-24).
- [ ] **Playtest** by the user, after the release.

## 0.11: Ground (the last type)

**Released 2026-12-24.** The plan was deleted on release; it is in git history at 140ed1e.

Ground moves to the end (user, 2026-12-20). It has no Battlegrounds tribe: it is a type that is only in this game ([types-bg.md](types-bg.md), rule 12), so its mechanics are designed here.

- [x] **Mechanics and cards** (2026-12-24): Excavate, Revive and Clay, 21 cards, 7 Fossil Pokémon and Diancie ([types-bg.md](types-bg.md), Ground).
- [x] **Bot builds** (2026-12-24): `excavate`, `fossils` and `clay`, each tuned with games, and in `scripts/balance.ts` ([ai-plan.md](ai-plan.md)).
- [x] **Normal:** Ursaluna is Archdruid Hamuul at Badge 4, only with Ground (user, 2026-12-24).
- [x] **Item** (user, 2026-12-24): Light Clay, the old Tea.
- [ ] **More items** for Ground: open, for the user to decide.
- [x] **Type trainers** (2026-12-24): Rika copies The Curator and Hapu The Rat King (user), armor included ([GDD.md](GDD.md) §4.1).
- [x] **3 neutral trainers** (user, 2026-12-24): Marnie copies Mutanus the Devourer, Candice Sindragosa and Lillie Skycap'n Kragg ([GDD.md](GDD.md) §4.1).
- [x] **Released 0.11.0** (2026-12-24).
- [ ] **Playtest** by the user, after the release. What it finds goes into patches (user, 2026-12-24).
- [ ] **To watch in playtests:** Excavation Sites, the weakest of the three builds in bot games; Marowak with Lunatone (a fossil a turn is also an Excavate a turn); Diancie with Double Hit; Golurk with Runerigus; Groudon with other ways to get a Shiny.
- [ ] **The five trainers' bot play** isn't measured.

## 0.11.1: Patch, released 2026-12-25

- [x] **Arceus** (user, 2026-12-24), a second Normal Pokémon at Badge 7 ([types-bg.md](types-bg.md), Badge 7).
- [x] **Twice stays twice** (user, 2026-12-24): cards that say "twice" no longer add up ([prototype.md](prototype.md) §3, rule 6).
- [x] **Tapu Fini's Muddy Water** gives the extra stats of your Mart items (2026-12-24).
- [x] **Sharper trainer portraits**, with a new cut for Clair and a new picture for Taunie ([trainer-art.md](trainer-art.md)).
- [x] **No time limit** is back, as a switch on the title screen (user, 2026-12-25).
- [x] **Excavation Sites open after 5 turns** again (user, 2026-12-25).
- [ ] **To watch in playtests:** the Excavation Sites build, already the weakest of Ground's three in bot games, hasn't been measured with 5 turns.

## 0.12: Release candidate

No new types. The cross-cutting work that doesn't belong to any one type:

- [ ] Easy, Normal and Hard AI chosen on the menu (GDD §11 "Later"). The hard mode from 0.9 gives the same bots more money; it isn't a better AI.
- [ ] A new ending summary (user), shown when a game is over.
- [ ] A stats screen and run history in local storage.
- [ ] Performance on phones, settings, sound if wanted.
- [ ] Accessibility: a colour-blind cue on types (a shape or letter beside the colour) and a text-size option. Keyboard play is out of scope (user, 2026-12-18); so are screen readers.
- [ ] Content freeze, a full balance pass over every lobby mix, **where armor is finally set** from the results of `npm run balance`, docs and legal text.

## 1.0

All 12 types plus Normal playable, with the balance report current and the docs describing the game as it is.

## Questions for the user

The order of the types is settled (user, 2026-12-20): Electric, Bug, Dragon, Steel, Psychic, Ground.

1. Is every type in scope for 1.0, or should some wait until after it?
2. Do Easy/Hard AI, the stats screen and the ending summary belong in 0.12, or earlier in the run (for example between types)?
3. Are sound and multiplayer wanted at all? Neither is in the GDD; the roadmap leaves out multiplayer.
