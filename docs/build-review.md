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
- [x] `suicune` (2026-12-22): Suicune, then Quaquaval, then a second Suicune. Rerolls for Water before items, and uses its hand before playing Water (`ai-plan.md`).
- [x] `wishiwashi` (2026-12-22): Wishiwashi with 3 other Water Pokémon, then Ditto, then a second one. Taunt and Sturdy go on it (`ai-plan.md`).

### Grass
- [x] `bucks` (2026-12-22): starts by turn 6 on cheap Stalwart Pokémon in a Grass lobby, and sells every Deerling and Sawsbuck. Their sales now count in every build (`ai-plan.md`).
- [x] `surge` (2026-12-22): Venusaur with 4 other Grass Pokémon, then a second one. Collects Ivysaur for the triple and rerolls for Grass before items (`ai-plan.md`).
- [x] `shopbuff` (2026-12-22): Indeedee or Lilligant, then Tapu Bulu or Tropius, then the other grower. Collects Petilil and uses Tropius every turn (`ai-plan.md`).

### Fighting
- [x] `gems-okidogi` (2026-12-22): Okidogi, then Toxicroak, Kyogre or Ditto, with 3 other Fighting Pokémon. Okidogi stands first, Choose One is no longer random, and the Gem bonus counts (`ai-plan.md`).
- [x] `gems-annihilape` (2026-12-22): Annihilape with 3 Pokémon with Charge of any type, then Toxicroak, Kyogre or a second Annihilape. Still very rare; Annihilape also joins any build with 3 Charge, such as `garchomp` (`ai-plan.md`).
- [x] `lucario` (2026-12-22): Lucario on a Fighting field, then Oranguru, Miltank or Feraligatr. Cycles Gem cards by the Gems they give (`ai-plan.md`).

### Dark
- [x] `overflow` (2026-12-22): Spectrier, Ninjask with a summoner to its right (best Houndoom), then Ditto. Needs Dark and Bug. Left out for now: Spinda and Kricketune in the shop (`ai-plan.md`).
- [x] `attack` (2026-12-22): Dark Pokémon are valued by the bodies they bring; Spiritomb and Spinda are cycled for Atk. The core stays Absol and Honchkrow (`ai-plan.md`).
- [x] `eternal` (2026-12-22): Alolan Rattata and Hoopa, from 2 Rattata on; Aegislash is a helper (`ai-plan.md`).

### Flying
- [x] `feathers`: done (2026-12-22, results in `ai-plan.md`). Ninjask left out for Bombirdier: a slot for one random Feather an attack.

### Electric
- [x] `handbuff` (2026-12-22): the buff is required, Luxio is collected for Luxray, one summoner alone doesn't start it, a summoner is bought only with a target in the hand, and Mareep is cycled (not Elekid: its keyword is its own).
- [x] `debuts` (2026-12-23): Raichu, and Electivire or Audino to repeat it; any Pokémon with a new keyword helps (`ai-plan.md`).
- [x] `apm` (2026-12-23): Bellibolt and Ampharos on a field with 4 other Electric Pokémon. With Ampharos out, every card of Badge 3 or lower counts, items first (`ai-plan.md`).

### Bug
- [x] `aftermath` (2026-12-23): Vikavolt with 3 other Bugs, then two of Ninjask, Accelgor and Ditto. Vikavolt attacks first or right behind Ninjask, Shelmet is played for its Sturdy, and grown Bugs aren't sold to cycle (`ai-plan.md`).
- [x] `slitherwing` (2026-12-23): Slither Wing with 3 other Bugs, then a Bug that summons. Items, TMs and Gems go on it, and it rerolls past what gives none (`ai-plan.md`).
- [x] `swarm` (2026-12-23): Golisopod, a summoner, then a second one, Ditto or Ninjask; it starts on Golisopod or 2 Wimpod. Golisopod stands right of its summoners (`ai-plan.md`).

### Dragon
- [x] `salamence` (2026-12-22): the core is Salamence and Terapagos, it needs 3 other Dragons, it rerolls for Debuts, and Ninjask helps with Zygarde (`ai-plan.md`).
- [x] `dragonite` (2026-12-22): the core is Dragonite with Dragonair or Tyrunt, it starts on Dragonite and needs 3 other Dragons, buys every Dragonite, and values items by its Dragons (`ai-plan.md`).
- [x] `garchomp` (2026-12-22): it starts on Garchomp or 2 Gabite, needs 3 other Dragons, keeps every Garchomp and has it attack first, and uses Tyrantrum on it (`ai-plan.md`).
