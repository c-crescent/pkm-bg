# Handoff: Pokémon Auto Battler (fan-made)

> 2026-12-16 · Design phase only: there's no code yet and the project isn't a git repo.
> Strictly fan-made and non-commercial. Modeled on Hearthstone Battlegrounds (BG).

## Files

| File | What it is | Status |
|---|---|---|
| `docs/GDD.md` | Game design document: rules, economy, combat, keywords, mechanic matrix, evolution, trainers | v0.14 |
| `docs/roster-mvp.md` | Every Pokémon card: badge, types, evolution method. **§14 is the current MVP roster** | v0.9 |
| `docs/cards-fire-water-grass.md` | Stats and card text for the first slice (Fire/Water/Grass plus Eevee) | v0.3 |
| `tools/roster_check.py` | Prints counts per type per badge against the bell-curve target. Run `python3 tools/roster_check.py` | — |
| `tools/roster_base.py` | The base card list `roster_check.py` loads. Its extra code below the list is ignored | — |

**Watch out:** the roster's later sections (§13 onward) supersede earlier ones. The §7 totals and the change logs for v0.2–v0.6 are historical. Always use §14 for the current roster.

## Locked decisions (don't reopen without the user)

- **Lobby and economy:** 8 players, 40 HP plus trainer armor, 7 board slots. Gold goes 3→12. **8 Gym Badge tiers.** The rest is in GDD §3.
- **Types:** 9 triangle types plus 2 neutral types (Normal and Dragon). Ice folds into Water, Steel into Ground, Bug into Grass, Ghost and Fairy into Psychic, Poison into Dark. Weakness is ×2 only, with no resistances. Neutral types have no weakness and hit nothing super effectively.
- **Mechanic matrix** (GDD §6.4) is LOCKED: each type has 2 strong and 2 weak mechanics.
- **Keyword names:** GDD §6.3a. The *Final* names are fixed. The *WIP* names (Send Out, Rest, Strike, Teleport, Rage, Moxie, Double Hit, Follow Me, Toxic, Magic Guard, Sweep, Training, Move, Recoil) wait on the user's rename. Don't rename them yourself.
- **Evolution:** every stage is its own shop card. Triple (3 identical cards) gives the default branch plus a Discover. Stone: a pair plus an item. Lines whose evolutions all need items give a Shiny when tripled. Tripling a final gives its Mega, G-Max or regional form, or a Shiny. Full rules: GDD §8.
- **Distribution target:** 28 cards per type, 2-3-4-5-5-4-3-2 across Badges 1–8. Dragon is late-skewed: 0-1-3-5-6-6-5-2. Dual types count toward both types.
- **MVP scope:** Fire/Water/Grass plus Psychic/Fighting/Dark plus Normal and Dragon = **179 cards**, every type exactly on target. Electric/Flying/Ground is post-MVP.
- **Full-lines rule:** a Pokémon with earlier stages is included only along with those stages.
- **Trainers:** 12 female trainers named by the user (GDD §4). The powers are my draft and the user accepted them.

## Open decisions (ask the user)

From roster-mvp.md §15:
1. **Orphaned finals.** Tyranitar counts as Dark and Alolan Raichu counts as Psychic, but their earlier stages are post-MVP. Either let the earlier stages in, or hold both back and refill Dark's Badge 7 slot and Psychic's Badge 4 slot.
2. **Pool size.** With 179 cards per lobby, the current copies per Pokémon (16/15/13/11/9/7/5/3 per badge) make triples rare. These need re-tuning.
3. **Trainers with no MVP type** (Iono, Rika, Skyla): cut them from the MVP, or keep them as general powers?
4. **Keyword renames** for the WIP names, which the user will supply.

## Next work

1. Write card stats and text for the rest of the MVP roster. Everything outside `cards-fire-water-grass.md` has none: all the v0.8/v0.9 additions plus the original Psychic/Fighting/Dark lines. Follow the format of the existing slice file:
   - Stat budget (Atk+HP for a card with no text): 6/8/10/12/15/18/21/24 for Badges 1–8. Text costs stats. Megas get roughly the budget of 2 badges higher.
   - Give each type its *strong* mechanics from the matrix, and use its *weak* mechanics only lightly.
   - Assign each new final's triple result: Mega, G-Max, regional form or Shiny.
2. Then: prototype tech (GDD §10). The proposal is TypeScript with a deterministic seeded combat sim and sprites from PokeAPI.

## How the user works

- Decides through rounds of multiple-choice questions, then says "draft" or "start now". Locks things explicitly ("Locked, move on…").
- Changes direction mid-task. Apply the change, re-check the counts and report honestly.
- Wants script-checked counts, not claims.
