# Handoff: Pokémon Auto Battler (fan-made)

> 2026-12-16 · **The MVP design has a complete first draft.** There's no game code yet, only Python check scripts. The project is a git repo; the BG card database is gitignored.
> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG).

## Where we are

- **Designed:** 137 Pokémon cards, 5 special forms, 46 items, 9 trainers and the economy. All numbers are first-pass and nothing has been playtested.
- **Next:** the prototype. I proposed the plan under "Next work", and **the user hasn't approved it yet**. Git is set up, but ask before writing game code.

## Files

| File | What it is | Version |
|---|---|---|
| `docs/GDD.md` | Rules: economy, combat, keywords, mechanic matrix, evolution, trainers, tech | v0.16 |
| `docs/roster-mvp.md` | The 137 cards: badge, types, evolution method, copies, and the 42 cards cut to post-MVP | v1.0 |
| `docs/cards-fire-water-grass.md` | 49 cards (with Eevee), Mega Charizard X/Y, G-Max Eevee. **Also has the stat budget (§1)** | v0.6 |
| `docs/cards-psychic-fighting-dark.md` | 51 cards, Mega Gardevoir, Mega Gengar. Has the rules for Teleport, Discard, Sturdy and Strike | v0.2 |
| `docs/cards-normal-dragon.md` | 37 cards. Has the rules for Runaway, Training, Moxie and Sweep | v0.2 |
| `docs/items.md` | 46 items: 21 type, 14 neutral, 11 evolution | v0.2 |
| `docs/reference/` | Saved BG card database (1,487 cards) for ideas. It's Blizzard's text, so don't ship it | — |
| `docs/archive/`, `tools/archive/` | The old 8-badge, 179-card design. Historical only; ignore its numbers | — |

**Dual types** are listed once, so a Fire card can be in another file (Armarouge is in Psychic/Fighting/Dark, Reshiram in Normal/Dragon).

## Scripts (run after any change)

| Command | Checks |
|---|---|
| `python3 tools/roster_check.py` | Per-badge targets and the full-lines rule. **This script is the source of truth for cards, badges and types**; `--lines` prints the roster tables |
| `python3 tools/cards_check.py` | Card files against the roster, plus stat budgets |
| `python3 tools/items_check.py` | Item layout, costs, and evolution items against the roster. Its "1 of N shops" figures ignore the rule for which items can appear |
| `python3 tools/bg_search.py "consume" --kind minion` | Searches the BG database |

All three checks pass as of this handoff.

## Locked decisions (don't reopen without the user)

- **Lobby and economy:** 8 players, 40 HP plus trainer armor, 7 board slots. Gold goes 3→12. **6 Gym Badge tiers**, the top one mostly legendaries. The rest is in GDD §3.
- **Types:** 9 triangle types plus 2 neutral types (Normal and Dragon). Ice folds into Water, Steel into Ground, Bug into Grass, Ghost and Fairy into Psychic, Poison into Dark. Weakness is ×2 only, with no resistances. Neutral types have no weakness and hit nothing super effectively.
- **Mechanic matrix** (GDD §6.4) is LOCKED: each type has 2 strong and 2 weak mechanics.
- **Keyword names:** GDD §6.3a. The *Final* names are fixed. The *WIP* names (Send Out, Rest, Strike, Teleport, Rage, Moxie, Double Hit, Follow Me, Toxic, Magic Guard, Sweep, Training, Move, Recoil) wait on the user's rename. Don't rename them yourself.
- **Evolution:** every stage is its own shop card. Triple (3 identical cards) gives the default branch plus a Discover. Stone: a pair plus an item. Lines whose evolutions all need items give a Shiny when tripled (Eevee gives G-Max Eevee). Tripling a final gives its Mega, G-Max or regional form, or a Shiny. Full rules: GDD §8.
- **Distribution target:** 21 cards per type, 2-3-4-5-4-3 across Badges 1–6. Dual types count toward both types. Dragon is late-skewed at 0-1-4-6-6-4 (my draft; shown to the user, who didn't object).
- **Eeveelutions:** one per type (Vaporeon, Flareon, Leafeon, Espeon, Umbreon).
- **MVP scope:** Fire/Water/Grass plus Psychic/Fighting/Dark plus Normal and Dragon = **137 cards**, every type exactly on target. Electric/Flying/Ground is post-MVP.
- **Full-lines rule:** a Pokémon with earlier stages is included only along with those stages.
- **Sturdy and Discard** (approved): Sturdy returns with 1 HP, keeps its Atk and restores Toxic/Stalwart, once per combat. "Discard 1: (effect)" is an approved wording: when you play this, you may discard a card; if you do, the effect happens.
- **Copies per Pokémon** (set by the user): 18/15/13/11/9/6 for Badges 1–6.
- **Items** (decided layout): each type except Normal gets 3 of its own, one each at Badges 3, 4 and 5. The rest are neutral. **Which can appear** (locked): neutral always, type items only if that type is on your board, evolution items only if you own a Pokémon that uses them.
- **Moxie** (decided) triggers at most once per attack, even with Sweep.
- **Arceus is out** (replaced by Terapagos). Don't suggest or mention it to the user until they bring it up.
- **Trainers:** 12 female trainers named by the user (GDD §4). Iono, Rika and Skyla are benched until post-MVP, so the MVP has 9. The powers are my draft and the user accepted them.

## Open decisions (ask the user)

1. **Prototype go-ahead:** TypeScript project (git repo is done), and the build order below.
2. **Keyword renames** for the WIP names, which the user will supply. This doesn't block the prototype: use the GDD §6.3 working terms in code and the §6.3a names on cards.

## Next work: prototype (proposed)

1. **Card data:** turn cards, items and trainers into data files, with the current checks as automated tests.
2. **Combat simulator:** full combat rules, no graphics, seeded so any fight can be replayed.
3. **Balance runs:** thousands of simulated fights to test the combat combos below.
4. **Shop and turns:** gold, badges, evolution, items and simple AI opponents. Test the shop combos here.
5. **Browser interface**, with sprites from PokeAPI.

Node 22 and npm are installed.

## Balance watch list

| Where | Combo | Risk |
|---|---|---|
| Combat | Darkrai + Umbreon + Urshifu | Game-long Dark buffs several times per combat. Likeliest to need a cap |
| Combat | Ho-Oh + Ninetales + Flareon | Huge start to every combat |
| Combat | Duraludon + Dragonair | Every Moxie becomes a permanent buff |
| Combat | Haxorus | Clears several enemies before they act |
| Shop | Wailord + Kyogre + shop buffs | Eats two buffed Pokémon a turn. No cap for now |
| Shop | Shaymin + Druddigon | Shop buffs grow fast |
| Shop | Conkeldurr + Gurdurr + Macho Brace | Multiplies Gem value |
| Shop | Meowth + Persian + Drampa | The first Meowth bought and sold each turn is free |
| Shop | Espeon with shop buffs; Smeargle copying Badge 6 cards | Fast growth; faster triples |
| Items | Miracle Seed, Macho Brace | Last all game, with no purchase limit |
| Items | Black Glasses on Gastly | Permanent Sturdy for 1 gold |

**Toxic** may be too thin as a build, since Vileplume is its only real payoff. **Follow Me** is on no MVP card; it mainly belongs to Ground, which is post-MVP.

## Design guidelines for new cards

- **Stat budget** (Atk+HP with no text): 6/8/10/12/15/18 for Badges 1–6. Text costs stats. Megas get roughly the final's budget +6.
- **Mechanics:** build on a type's *strong* mechanics from the matrix, and use its *weak* ones lightly.
- **Synergy** (from the BG review): pair something that repeats every turn with something that grows all game, e.g. Grass shop buffs + Wailord's Absorb.

## How the user works

- Gives short answers, often numbered to match my questions. Keep questions numbered and easy to answer in a word.
- Decides through multiple-choice rounds, then says "draft", "start" or "lock in".
- Changes direction mid-task. Apply the change, re-run the checks and report honestly.
- Wants script-checked counts, not claims.
