# TODO: remake the trainer abilities, one at a time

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
