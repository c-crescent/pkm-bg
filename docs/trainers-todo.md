# TODO: remake the trainer abilities, one at a time

## 0.4 pass (from 2026-12-18)

Target: 2 trainers for each MVP type and about 10 neutral ones (which also cover Normal), about 20 in all. The user is giving the neutral list. Skills are remade from Battlegrounds hero powers, one type at a time.

**Every release adds 3 new neutral trainers** (user, 2026-12-20), on top of the type's own two.

- [x] Fire: Flannery's *Flame Charge* copies Lord Jaraxxus (after her Pokémon deal 150 damage, 2 random Fire Pokémon each turn); new trainer Mela, *Starfire* (Lich Baz'hial's Graveyard Shift: ₽2, take a Mart card, Recoil 2).
- [x] Water: Nessa's *Nessa's Ambitions* copies Queen Azshara (opens at 30 Atk on the field, then ₽1: Discover a Water Pokémon); new trainer Lana, *Lana's Aid* (Lady Vashj's Relics of the Deep: a random TM each turn).
- [x] Grass: Erika's *Overgrowth* copies Chenvaala's Avalanche (every 3 Grass Pokémon played, the next badge costs ₽3 less); new trainer Gardenia, *Solar Power* (an Ogerpon for every 10 cards bought).
- [x] Fighting: Maylene's *Bulk Up* copies Bloodbound (₽1: 2 Gems, twice a turn); new trainer Bea, *Crossroads* (₽1 since 2026-12-19, was ₽3; opens at Badge 4: Discover a Fighting Pokémon; user, 2026-12-18, replacing the Choose One version).
- [x] Dark: Karen's skill copies The Lich King's Reborn Rites (₽0: a friendly Pokémon has Sturdy until your next turn); named *Revival Blessing*. Sturdy now works in the Mart phase too. New trainer Agatha, *Unnatural Selection* (The Jailer's Rune of Damnation: ₽1, opens at Badge 2, knock out a friendly Dark Pokémon for a random one).
- [x] Flying (2026-12-19): Skyla's *Skyliner* copies Cap'n Hoggarr's I'm the Cap'n Now (gain ₽1 after you buy a Flying Pokémon); new trainer Kahili, *On Target* (₽2, opens on turn 3: a random Feather; the user's).
- [x] Neutral (10): Sonia's *Lucky Egg* and Cynthia's *Amulet Coin* are kept (user, 2026-12-18); Nemona keeps *Copycat* (the item of that name is now Escape Rope). New: Dawn *Grand Festival*, Taunie *Fashionably Late*, Briar *Educated Guess*, Sada *Paradox Rift*, Gloria *Champion Time*, Zinnia *Dragon Ascent*, Lusamine *Paradise Reserve*. Armor copies the BG heroes, to balance later. Ability Capsule never offers start-of-game skills.
- Sabrina (Psychic) stays benched with Rika until her type joins the lobby.
- [x] Electric (2026-12-20): Elesa's *Highway Star* (Fungalmancer Flurgl's Gone Fishing: every 5th Pokémon you sell, a random Electric Pokémon) and Iono's *Electric Streamer* (₽0, opens on turn 4: replace a Mart Pokémon with a Discovered Electric one; replaces *Volt Switch*).
- [x] Neutral, 0.5 (2026-12-20; the user's list): Ariana's *Rocket Rouse* (Heistbaron Togwaggle's The Perfect Crime: ₽11, ₽1 less each turn, take the whole Mart), Rosa's *Encouragement* (Rock Master Voone's Upbeat Harmony: a plain copy of the leftmost bench card at the end of every 3 turns) and Gwynn's *Unveil Secrets* (Time Twister Chromie's Mana Per Minute: ₽0, refresh the Mart with Mart items).

## How to remake one

For each trainer: pick a direction, draft the text, lock it, then update `docs/GDD.md` §4.1, run `npm run data`, update the code (`src/core/game.ts`, `src/core/ai.ts`, `src/core/effects.ts` as needed) and run `npm test`.

## Benched
- [ ] 10. Rika (Ground): *Sandstorm*

## After all of them
- [x] ~~Update the AI's trainer preference list~~: the AI always picks at random (user, 2026-12-18)
- [ ] `npm run balance` and set armor from the results
