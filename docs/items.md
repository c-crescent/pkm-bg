# Items — Draft v0.2

> Companion to [GDD.md](GDD.md) §7. All items are consumables bought from the shop's item slot. Costs, badges and numbers are first-pass. Check this file with `python3 tools/items_check.py`.

**Decided by the user:** each type gets 3 items of its own, one each at Badges 3, 4 and 5. **Normal is the exception and has none.** Every other item is neutral.

---

## 1. Rules (draft)

- **Type items** only affect Pokémon of their type, unless the text says otherwise. Dual types qualify for both.
- **Taught effects** ("permanently gains …") stay through evolution (GDD §8.6). Teaching the same effect twice doesn't stack.
- **Recoil and Discard on items** work like they do on Pokémon, and count for cards that care about them.
- **Triggers used in the recruit phase:** effects that need an enemy do nothing, and stat gains are permanent.
- Gems are tokens, not shop items.

---

## 2. Type items (21)

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Charcoal | 3 | Fire | 1 | Recoil 1: give a friendly Fire Pokémon +4/+1. |
| Flame Orb | 4 | Fire | 2 | A friendly Fire Pokémon permanently gains "Whenever you take Recoil damage, gain +1/+1." |
| Life Orb | 5 | Fire | 2 | Recoil 3: give your Fire Pokémon +3/+3. |
| Mystic Water | 3 | Water | 1 | Trigger a friendly Water Pokémon's Rest effect. |
| Sea Incense | 4 | Water | 2 | Your Water Pokémon give you their Moves again. |
| Damp Rock | 5 | Water | 2 | Your Water Pokémon's Rest effects trigger an extra time this turn. |
| Miracle Seed | 3 | Grass | 2 | Grass Pokémon in the Mart have +1/+1 for the rest of the game. |
| Big Root | 4 | Grass | 2 | A friendly Grass Pokémon Absorbs a Pokémon in the Mart. |
| Growth Mulch | 5 | Grass | 3 | Give your Grass Pokémon and Grass Pokémon in your current Mart +3/+3. |
| Twisted Spoon | 3 | Psychic | 1 | Discard 1: give your Psychic Pokémon +1/+1. |
| Mental Herb | 4 | Psychic | 2 | Get 2 Abras. |
| Odd Incense | 5 | Psychic | 3 | Trigger the Teleport effects of all Pokémon on your bench without discarding them. |
| Protein | 3 | Fighting | 1 | Get 2 Gems. |
| Black Belt | 4 | Fighting | 2 | A friendly Fighting Pokémon permanently gains "Strike: use a Gem on this." |
| Macho Brace | 5 | Fighting | 3 | Your Gems give an extra +1/+1 for the rest of the game. Get a Gem. |
| Black Glasses | 3 | Dark | 1 | Trigger a friendly Dark Pokémon's Aftermath effect. |
| Focus Sash | 4 | Dark | 2 | A friendly Dark Pokémon permanently gains Sturdy. |
| Black Sludge | 5 | Dark | 2 | Make a friendly Pokémon faint for good. Give your Dark Pokémon +3/+3. |
| Dragon Fang | 3 | Dragon | 1 | Give a friendly Dragon Pokémon +3/+2. |
| Haban Berry | 4 | Dragon | 2 | Give a friendly Dragon Pokémon +3/+3. Get a random Mart item. |
| Draco Plate | 5 | Dragon | 3 | A friendly Dragon Pokémon permanently gains Sweep. |

**Black Sludge:** the Pokémon leaves your board, its copies return to the pool, and its Aftermath triggers first. Sturdy doesn't save it.

Electric, Flying and Ground get their 3 items each when that triangle is added.

---

## 3. Neutral items (15)

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Poké Doll | 1 | Neutral | 1 | Give a friendly Pokémon +3 HP and Follow Me. |
| Potion | 1 | Neutral | 1 | Give a friendly Pokémon +1/+2. |
| X Attack | 1 | Neutral | 1 | Give a friendly Pokémon +4 Atk for the next combat. |
| Poké Ball | 2 | Neutral | 2 | Discover a Pokémon of Badge 2 or lower. |
| Amulet Coin | 2 | Neutral | 1 | Gain 2 extra money next turn. |
| Sitrus Berry | 2 | Neutral | 1 | Give 3 random friendly Pokémon +1/+1. |
| Super Potion | 3 | Neutral | 2 | Give a friendly Pokémon +4/+4. |
| Escape Rope | 3 | Neutral | 2 | Refresh the Mart. Every Pokémon in it is from your current badge. |
| Great Ball | 4 | Neutral | 3 | Discover a Pokémon of your current badge. |
| Exp. Share | 4 | Neutral | 2 | Give your Pokémon +1/+1. |
| Full Restore | 4 | Neutral | 2 | Your trainer gains 4 armor. |
| Ability Capsule | 5 | Neutral | 2 | Trigger a friendly Pokémon's Send Out, Anticipation or Rest effect. |
| Rare Candy | 5 | Neutral | 3 | Evolve a Pokémon into its default branch, with no Discover (GDD §8.4). |
| Master Ball | 6 | Neutral | 3 | Discover a Badge 6 Pokémon. |
| Exp. Candy XL | 6 | Neutral | 3 | Give a friendly Pokémon +10/+10. |

---

## 4. Evolution items (11)

These aren't type items, even when only one type uses them. The evolution uses up the item and 2 copies of the Pokémon.

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Fire Stone | 2 | Evolution | 2 | Eevee → Flareon, Vulpix → Ninetales |
| Water Stone | 2 | Evolution | 2 | Eevee → Vaporeon, Shellder → Cloyster |
| Leaf Stone | 2 | Evolution | 2 | Eevee → Leafeon, Gloom → Vileplume |
| Tart Apple | 2 | Evolution | 2 | Applin → Flapple |
| Sweet Apple | 2 | Evolution | 2 | Applin → Appletun |
| Dawn Stone | 3 | Evolution | 2 | Eevee → Espeon, Kirlia → Gallade |
| Dusk Stone | 3 | Evolution | 2 | Eevee → Umbreon, Misdreavus → Mismagius |
| Auspicious Armor | 3 | Evolution | 2 | Charcadet → Armarouge |
| Up-Grade | 3 | Evolution | 2 | Porygon → Porygon2 |
| Dubious Disc | 4 | Evolution | 2 | Porygon2 → Porygon-Z |
| Scroll of Darkness | 5 | Evolution | 3 | Kubfu → Urshifu |

---

## 5. Which items can appear (locked)

- **Neutral items** can always appear.
- **Type items** appear only if you have a Pokémon of that type on your board.
- **Evolution items** appear only if you own a Pokémon that uses them (board or hand).
- An item must also be at your badge or lower. The rule is checked each time the shop refreshes.

Example: at Badge 4 with two non-Normal types on the board and one evolution to chase, that's 11 + 4 + 1 = 16 possible items instead of 35.

## 6. Watch in playtesting

- **Black Glasses** can trigger a lasting Dark buff for 1 money.
- **Macho Brace** and **Miracle Seed** scale for the rest of the game, and nothing limits how many you buy.
- **Exp. Share** and **Sitrus Berry** scale hard with Dragon's extra item stats.
