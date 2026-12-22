# To do: review the bots' builds, one by one

> **Before the next type (0.8, Steel)** (user, 2026-12-22). Go through the builds one at a time; tick each once it's reviewed. The lists themselves are in [ai-plan.md](ai-plan.md) ("Builds", and the tags in Pass 5) and `src/core/ai-builds.ts`. Delete this file when every box is ticked.

**For each build:**
1. **Core:** the right cards, and the right number needed to commit?
2. **Helpers:** any missing, or too low value (as Kricketune was)? Core and helpers together fit in 6 slots; slot 7 is for cycling.
3. **Tag:** cycle, items or reroll? What does it cycle, and which cards make that pay?
4. **Timing:** which piece has to come early, and by which turn is it too late (as with Golisopod, turn 8)?
5. **Field order:** does anything need to stand left-most, or beside another card?

**Look at specific games,** turn by turn, not only at statistics; a build being rare is fine (user, 2026-12-22).

**When presenting a build,** give every card's Battlegrounds original beside its name (user, 2026-12-22), from [types-bg.md](types-bg.md); for items, [spells-bg.md](spells-bg.md).

"Look at" is what the bots' games or the last changes raised, not a decision.

### Fire
- [ ] `blast`: replayed 2026-12-22 (seeds 10201–10230, Fire always in), fixes proposed to the user, none built. Almost no bot plays it (4 of 240 leaned): all three core cards are required, Volcarona (Badge 6) included, though Darmanitan and Blacephalon alone give Darmanitan about +22/+22 a fight (+89/+89 with Ninjask and Ditto). Bots sell Blacephalon and spare Darmanitans, and don't cycle Litleo and Numel (about 6 to 7 Atk and HP each; Numel's stay).
- [ ] `selfburn`: Charizard was the piece most often missing.
- [ ] `martbuff`

### Water
- [ ] `tide`: it only rerolls. Is there anything to cycle, with all its TMs?
- [ ] `suicune`
- [ ] `wishiwashi`

### Grass
- [ ] `bucks`: almost never played.
- [ ] `surge`: Venusaur was often the missing piece.
- [ ] `shopbuff`: rarely finished.

### Fighting
- [ ] `gems-okidogi`: rarely finished.
- [ ] `gems-annihilape`: rarely finished.
- [ ] `lucario`: rarely finished; it needs Oranguru (Badge 6).

### Dark
- [ ] `overflow`: rarely finished. Vespiquen and Beedrill are helpers; should one be core?
- [ ] `attack`: Murkrow is all it cycles, and it seldom turns up.
- [ ] `eternal`

### Flying
- [x] `feathers`: done (2026-12-22, results in `ai-plan.md`). Ninjask left out for Bombirdier: a slot for one random Feather an attack.

### Electric
- [x] `handbuff` (2026-12-22): the buff is required, Luxio is collected for Luxray, one summoner alone doesn't start it, a summoner is bought only with a target in the hand, and Mareep is cycled (not Elekid: its keyword is its own).
- [ ] `debuts`: rarely finished.
- [ ] `apm`: rarely finished.

### Bug
- [ ] `aftermath`
- [ ] `slitherwing`
- [ ] `swarm`: Golisopod is Badge 5, which the bots reach only around turn 8.

### Dragon
- [x] `salamence` (2026-12-22): the core is Salamence and Terapagos, it needs 3 other Dragons, it rerolls for Debuts, and Ninjask helps with Zygarde (`ai-plan.md`).
- [x] `dragonite` (2026-12-22): the core is Dragonite with Dragonair or Tyrunt, it starts on Dragonite and needs 3 other Dragons, buys every Dragonite, and values items by its Dragons (`ai-plan.md`).
- [x] `garchomp` (2026-12-22): it starts on Garchomp or 2 Gabite, needs 3 other Dragons, keeps every Garchomp and has it attack first, and uses Tyrantrum on it (`ai-plan.md`).
