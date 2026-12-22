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
- [x] `blast` (2026-12-22): Blacephalon with Darmanitan or Volcarona, then the other, then Ditto and Ninjask. It cycles Numel and levels for Volcarona. Slots 3 to 5 are still rarely all found (`ai-plan.md`).
- [x] `selfburn` (2026-12-22): starts on Charizard alone; then Vulpix or Ninetales, Ninetales, Larvesta. Any Fire is cycled with Larvesta or Charmander out (`ai-plan.md`).
- [x] `martbuff` (2026-12-22): Oricorio, then Larvesta or Ho-Oh, then the other. Oranguru stays a helper, ahead of a second Ho-Oh (`ai-plan.md`).

### Water
- [x] `tide` (2026-12-22): Kyogre, then Tapu Fini or Greninja, then the other. Now cycles Frogadier (`ai-plan.md`).
- [ ] `suicune`: replayed 2026-12-22 (seeds 11501–11530, Water always in), fixes proposed to the user, none built. 19 bots of 240 got Suicune (place 2.74). A turn with it on the field: 1.9 Water played, 8.4 items, 1.4 rerolls; 5.2 of the items came after the first Water, too late to count for it. Suicune gained 10 on turns with no Water, 127 with 3, 240 with 4. Quaquaval was sold 3 times.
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
