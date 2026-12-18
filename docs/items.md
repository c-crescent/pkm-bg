# Items — Draft v0.2

> Companion to [GDD.md](GDD.md) §7 and [types-bg.md](types-bg.md). All items are consumables in your hand. Costs, badges and numbers are first-pass.
>
> **0.2 rebase (2026-12-18):** the items in the Mart are **Mart items** (Battlegrounds' Tavern spells). The Psychic and Dragon items and every evolution item are out of 0.2 (listed at the end, for later): Psychic left the MVP, Dragon is never a lobby type, and every 0.2 line evolves by triple. Honey, Nature Power and Tomb Turning join the neutral Mart items at the tiers Battlegrounds sells them (Staff of Enrichment T3, Natural Blessing T4, Tomb Turning T4). Pearl and Gem Day come only from Pokémon (Battlegrounds' Tavern Coin and Gem Day are never in the Tavern either).

**Decided by the user:** each type gets 3 items of its own, one each at Badges 3, 4 and 5. **Normal is the exception and has none.** Every other item is neutral.

---

## 1. Rules (draft)

- **Mart items** are every item below except Gem Day, reasoned from the originals (user, 2026-12-18): Pearl counts, since Battlegrounds' Tavern Coin is a Tavern spell; Gem Day doesn't, since Battlegrounds' Gem Day is not. **Gems are not Mart items** either (types-bg.md, Fighting).
- **Type items** only affect Pokémon of their type, unless the text says otherwise. Dual types qualify for both.
- **Taught effects** ("permanently gains …") stay through evolution (GDD §8.6). Teaching the same effect twice doesn't stack.
- **Recoil on items** works like it does on Pokémon, and counts for cards that care about it.
- **Triggers used in the recruit phase:** effects that need an enemy do nothing, and stat gains are permanent.

---

## 2. Type items (15)

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Charcoal | 3 | Fire | 1 | Recoil 1: give a friendly Fire Pokémon +4/+1. |
| Flame Orb | 4 | Fire | 2 | A friendly Fire Pokémon permanently gains "Whenever you take Recoil damage, gain +1/+1." |
| Life Orb | 5 | Fire | 2 | Recoil 3: give your Fire Pokémon +3/+3. |
| Mystic Water | 3 | Water | 1 | Trigger a friendly Water Pokémon's Rest effect. |
| Sea Incense | 4 | Water | 2 | Your Water Pokémon give you their Moves again. |
| Damp Rock | 5 | Water | 2 | Your Water Pokémon's Rest effects trigger an extra time this turn. |
| Miracle Seed | 3 | Grass | 2 | Grass Pokémon in the Mart have +1/+1 for the rest of the game. |
| Big Root | 4 | Grass | 2 | A friendly Grass Pokémon Incinerates a Pokémon in the Mart. |
| Growth Mulch | 5 | Grass | 3 | Give your Grass Pokémon and Grass Pokémon in your current Mart +3/+3. |
| Protein | 3 | Fighting | 1 | Get 2 Gems. |
| Black Belt | 4 | Fighting | 2 | A friendly Fighting Pokémon permanently gains "Strike: use a Gem on this." |
| Macho Brace | 5 | Fighting | 3 | Your Gems give an extra +1/+1 for the rest of the game. Get a Gem. |
| Black Glasses | 3 | Dark | 1 | Trigger a friendly Dark Pokémon's Aftermath effect. |
| Focus Sash | 4 | Dark | 2 | A friendly Dark Pokémon permanently gains Sturdy. |
| Black Sludge | 5 | Dark | 2 | Knock out a friendly Pokémon for good. Give your Dark Pokémon +3/+3. |

**Black Sludge:** the Pokémon leaves your board, its copies return to the pool, and its Aftermath triggers first. Sturdy doesn't save it. It counts as knocked out outside combat (Absol).

Bug, Steel, Electric, Flying and Ground get their 3 items each when they are added.

---

## 3. Neutral items (18)

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Poké Doll | 1 | Neutral | 1 | Give a friendly Pokémon +3 HP and Taunt. |
| Potion | 1 | Neutral | 1 | Give a friendly Pokémon +1/+2. |
| X Attack | 1 | Neutral | 1 | Give a friendly Pokémon +4 Atk for the next combat. |
| Poké Ball | 2 | Neutral | 2 | Discover a Pokémon of Badge 2 or lower. |
| Amulet Coin | 2 | Neutral | 1 | Gain ₽2 extra next turn. |
| Sitrus Berry | 2 | Neutral | 1 | Give 3 random friendly Pokémon +1/+1. |
| Super Potion | 3 | Neutral | 2 | Give a friendly Pokémon +4/+4. |
| Escape Rope | 3 | Neutral | 2 | Refresh the Mart. Every Pokémon in it is from your current badge. |
| Honey | 3 | Neutral | 1 | Mart Pokémon have +2/+2 for the rest of the game. |
| Great Ball | 4 | Neutral | 3 | Discover a Pokémon of your current badge. |
| Exp. Share | 4 | Neutral | 2 | Give your Pokémon +1/+1. |
| Full Restore | 4 | Neutral | 2 | Your trainer gains 4 armor. |
| Nature Power | 4 | Neutral | 2 | Choose a friendly Pokémon. Give all your Pokémon and Mart Pokémon that share a type with it +2/+2. |
| Tomb Turning | 4 | Neutral | 2 | Discover a Dark Pokémon. It's knocked out if you play it this turn. |
| Ability Capsule | 5 | Neutral | 2 | Trigger a friendly Pokémon's Debut or Rest effect. |
| Rare Candy | 5 | Neutral | 3 | Evolve a Pokémon, with no Present (GDD §8.4). |
| Master Ball | 6 | Neutral | 3 | Discover a Badge 6 Pokémon. |
| Exp. Candy XL | 6 | Neutral | 3 | Give a friendly Pokémon +10/+10. |

---

## 4. Items only Pokémon give (2)

Never in the Mart. They are still Mart items for every effect that counts them.

| Item | B | Effect | Cost | Text |
|---|---|---|---|---|
| Pearl | 1 | Effect | 1 | Gain ₽1. |
| Gem Day | 1 | Effect | 1 | Choose One: your Gems give an extra +1 Atk for the rest of the game, or +1 HP. |

---

## 5. Which items can appear (locked)

- **Neutral items** can always appear.
- **Type items** appear only if you have a Pokémon of that type on your board, and the type is in the lobby.
- An item must also be at your badge or lower. The rule is checked each time the Mart refreshes.

## 6. Out of 0.2 (kept for later)

- **Psychic:** Twisted Spoon (B3, 1: Discard 1: give your Psychic Pokémon +1/+1), Mental Herb (B4, 2: Get 2 Abras), Odd Incense (B5, 3: Trigger the Teleport effects of all Pokémon on your bench without discarding them).
- **Dragon:** Dragon Fang (B3, 1: +3/+2 to a Dragon), Haban Berry (B4, 2: +3/+3 to a Dragon and a random Mart item), Draco Plate (B5, 3: a Dragon permanently gains Sweep).
- **Evolution items:** Fire, Water, Leaf, Dawn and Dusk Stones, Tart and Sweet Apples, Auspicious Armor, Up-Grade, Dubious Disc, Scroll of Darkness. No 0.2 line uses them.

## 7. Watch in playtesting

- **Black Glasses** can trigger a lasting Dark buff for ₽1.
- **Macho Brace**, **Miracle Seed** and **Honey** scale for the rest of the game, and nothing limits how many you buy.
- **Exp. Share** and **Sitrus Berry** scale hard with extra Mart item stats (Farfetch'd, Reshiram, Rotom).
