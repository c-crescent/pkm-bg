# TODO: remake the trainer abilities, one at a time

## 0.4 pass (from 2026-12-18)

Target: 2 trainers for each MVP type and about 10 neutral ones (which also cover Normal), about 20 in all. The user is giving the neutral list. Skills are remade from Battlegrounds hero powers, one type at a time.

- [x] Fire: Flannery's *Flame Charge* copies Lord Jaraxxus (after her Pokémon deal 150 damage, 2 random Fire Pokémon each turn); new trainer Mela, *Starfire* (Lich Baz'hial's Graveyard Shift: ₽2, take a Mart card, Recoil 2). Mela needs portrait and skill art.
- [x] Water: Nessa's *Nessa's Ambitions* copies Queen Azshara (opens at 30 Atk on the field, then ₽1: Discover a Water Pokémon); new trainer Lana, *Lana's Aid* (Lady Vashj's Relics of the Deep: a random Move each turn). Lana needs portrait and skill art; Nessa's skill art still shows Rain Dance.
- [x] Grass: Erika's *Overgrowth* copies Chenvaala's Avalanche (every 3 Grass Pokémon played, the next badge costs ₽3 less); new trainer Gardenia, *Solar Power* (an Ogerpon for every 10 cards bought). Gardenia needs portrait and skill art.
- [x] Fighting: Maylene's *Bulk Up* copies Bloodbound (₽1: 2 Gems, twice a turn); new trainer Bea, *Crossroads* (₽3, opens at Badge 3: Discover a Choose One Pokémon). **Crossroads is TBD (user):** only 4 Choose One Pokémon exist (Farfetch'd, Hawlucha, Mankey, Throh); adding the Choose One items (Quick Claw, Enigma Berry, Mystery Gift) was one idea. Bea needs portrait and skill art; Maylene's skill art is unchanged.
- [x] Dark: Karen's skill copies The Lich King's Reborn Rites (₽0: a friendly Pokémon has Sturdy until your next turn); named *Revival Blessing*. Sturdy now works in the Mart phase too. New trainer Agatha, *Unnatural Selection* (The Jailer's Rune of Damnation: ₽1, opens at Badge 2, knock out a friendly Dark Pokémon for a random one). Agatha needs portrait and skill art; Karen's skill art still shows the old Favorites.
- [x] Neutral (10): Sonia's *Lucky Egg* and Cynthia's *Amulet Coin* are kept (user, 2026-12-18); Nemona keeps *Copycat* (the item of that name is now Escape Rope). New: Dawn *Grand Festival*, Taunie *Fashionably Late*, Briar *Educated Guess*, Sada *Paradox Rift*, Gloria *Champion Time*, Zinnia *Dragon Ascent*, Lusamine *Paradise Reserve*. Armor copies the BG heroes, to balance later. Ability Capsule never offers start-of-game skills.
- Sabrina (Psychic) stays benched with Iono, Rika and Skyla until her type joins the lobby.

## 0.2 pass

For each trainer: pick a direction, draft the text, lock it, then update `docs/GDD.md` §4.1, run `npm run data`, update the code (`src/core/game.ts`, `src/core/ai.ts`, `src/core/effects.ts` as needed) and run `npm test`.

## MVP
- [x] 1. Flannery (Fire): *Flame Charge*, now a passive Fire Pokémon each turn from turn 4
- [x] 2. Nessa (Water): *Rain Dance*, now active (0): trigger a friendly Rest
- [x] 3. Erika (Grass): *Overgrowth*, now passive: after you buy 5 Grass Pokémon, Send Out effects trigger an extra time (Cynthia took *Growth* as Amulet Coin)
- [x] 4. Sabrina (Psychic): *Future Sight*, now active (1): discard a card, get a random Psychic
- [x] 5. Maylene (Fighting): *Bulk Up*, now active (0): +1/+1 (double for Fighting), growing by 1/1 every turn
- [x] 6. Karen (Dark): *Favorites*, kept as it is
- [x] 7. Nemona: *Copycat*, now active (1): replace the shop (items too) with plain copies of your last opponent's board, any badge
- [x] 8. Cynthia: *Amulet Coin*, now active (3): +1 maximum money (Erika's old Growth)
- [x] 9. Sonia: *Lucky Egg*, now a Discover of a Badge 1 stage 1 with a stage 3, with a copy of it on every odd turn, Boxed until the next turn

## Benched
- [ ] 10. Iono (Electric): *Volt Switch*
- [ ] 11. Rika (Ground): *Sandstorm*
- [ ] 12. Skyla (Flying): *Tailwind*

## After all of them
- [ ] Update the AI's trainer preference list (`aiPickTrainer`)
- [ ] `npm run balance` and set armor from the results
