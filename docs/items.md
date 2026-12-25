# Items

> Companion to [GDD.md](GDD.md) §7 and [types-bg.md](types-bg.md). All items are consumables in your hand. `npm run data` builds the game's items from the table in section 2.

---

## 1. Rules

- **Mart items** are every item below. Gem Day is one too, at Badge 3 when Fighting is in the lobby (user, 2026-12-19). **Gems are not Mart items** (types-bg.md, Fighting).
- **"a Pokémon"** (Battlegrounds' "a minion") can be one on your field or in the Mart; **"a friendly Pokémon"** only one on your field. A Mart Pokémon keeps what it was given when you buy it; what lasts "until your next turn" ends at the start of your next turn there too. TMs and Gems can target the Mart the same way.
- **The item pool:** 5/7/9/11/9/7 copies of each item, by badge, shared by the lobby. A copy is out only while a Mart shows it (GDD §7).
- **Gated items** name a type and appear only when that type is in the lobby. Normal has none.
- **Prankster on an item** happens once, at the start of your next combat.
- **Taught effects** ("gains …") stay through evolution (GDD §8.6). Teaching the same effect twice doesn't stack.
- **Triggers used in the recruit phase:** effects that need an enemy do nothing, and stat gains are permanent.

---

## 2. Items in the Mart (68)

| Item | B | Type | Cost | Text |
|---|---|---|---|---|
| Poké Ball | 1 | Neutral | 3 | Discover a Badge 1 Pokémon. |
| Lure Ball | 1 | Neutral | 2 | Take a random Pokémon from the Mart. |
| Poké Doll | 1 | Neutral | 1 | Give a Pokémon +3 HP and Taunt. |
| X Attack | 1 | Neutral | 1 | Give a Pokémon +4 Atk. |
| Odd Egg | 1 | Neutral | 2 | Get a random Badge 1 Pokémon. |
| Pearl | 1 | Neutral | 1 | Gain ₽1. |
| Potion | 1 | Neutral | 1 | Give a Pokémon +2/+2. |
| Poffin | 1 | Neutral | 1 | Give Mart Pokémon +1/+2. |
| Friend Ball | 2 | Neutral | 2 | Choose a Pokémon. Get a different Pokémon that shares a type with it. |
| X Speed | 2 | Neutral | 1 | Prankster: give your Pokémon +2/+1. |
| Explorer Kit | 2 | Neutral | 3 | Gain ₽1. You buy this with Recoil 3, not ₽. |
| Poké Radar | 2 | Neutral | 1 | Your next 2 rerolls are free. |
| Spicy Curry | 2 | Neutral | 2 | Give 4 random friendly Pokémon +1/+2. |
| Great Ball | 2 | Neutral | 2 | Discover a Pokémon of your badge. It's Boxed until your next turn. |
| Coin Case | 2 | Neutral | 3 | Your maximum ₽ goes up by 1. |
| Careful Mint | 2 | Neutral | 2 | Give a Pokémon +2/+3. If you win your next combat, give it another +4/+6 at the start of your next turn. |
| Relic Coin | 3 | Neutral | 1 | Gain ₽2 next turn. |
| Escape Rope | 3 | Neutral | 2 | Get a plain copy of a random Pokémon from your last opponent's field. |
| Clever Feather | 3 | Flying | 2 | Get a random Pokémon of your most common type. |
| Health Feather | 3 | Flying | 2 | Give 4 random friendly Pokémon +4 HP. |
| Muscle Feather | 3 | Flying | 2 | Give 4 random friendly Pokémon +4 Atk. |
| Pay Day | 3 | Neutral | 1 | If you win your next combat, gain ₽3. If you tie, gain ₽1. |
| Scope Lens | 3 | Neutral | 4 | Discover a Pokémon of your most common type. |
| Super Potion | 3 | Neutral | 2 | Give a Pokémon +4/+8. |
| Big Malasada | 3 | Neutral | 2 | Give a Pokémon +1/+1. Repeat for each different combat keyword on your field. |
| Swift Feather | 3 | Flying | 2 | Give your left-most Pokémon +6/+6. |
| Exp. Share | 3 | Neutral | 2 | Give your Pokémon +1/+1. |
| Honey | 3 | Neutral | 2 | Mart Pokémon have +2/+2 for the rest of the game. |
| Quick Claw | 3 | Neutral | 4 | Choose One: give your Pokémon +2/+2; or at the start of your next turn, give your Pokémon +2/+2 twice. |
| Poké Toy | 3 | Neutral | 1 | Give a Pokémon +1/+2 and Taunt. If it already has Taunt, remove it. |
| Pretty Feather | 3 | Flying | 2 | Gain ₽2. |
| Gem Day | 3 | Fighting | 1 | Choose One: your Gems give an extra +1 Atk for the rest of the game, or +1 HP. |
| Miracle Seed | 4 | Grass | 2 | Grass Pokémon in the Mart have +3/+3 for the rest of the game. |
| Big Root | 4 | Grass | 1 | Give a friendly Grass Pokémon half the stats of the Mart Pokémon with the most HP. |
| Electric Memory | 4 | Electric | 4 | Get a random Electric Pokémon and a copy of it. |
| Cell Battery | 4 | Electric | 2 | Give a Pokémon +2/+2. Give your Electric Pokémon +2/+2. |
| Assault Vest | 4 | Neutral | 2 | Give a Pokémon +7/+7 and Taunt. |
| Jungle Healing | 4 | Neutral | 1 | For the rest of the game, after each reroll, give a random Mart Pokémon +10/+10. |
| Pokéblock | 4 | Neutral | 2 | Choose a Pokémon. Mart Pokémon that share a type with it have +3/+3 for the rest of the game. |
| Expert Belt | 4 | Fighting | 1 | Use 3 Gems on a Pokémon. It takes all the Gems used on its neighbours. |
| Silver Powder | 4 | Bug | 1 | Your Bug Pokémon have +2/+2 for the rest of the game, wherever they are. |
| Light Clay | 4 | Ground | 2 | Give a friendly Pokémon of each type +3/+3. |
| Nature Power | 4 | Neutral | 2 | Choose a Pokémon. Give all your Pokémon and Mart Pokémon that share a type with it +2/+2. |
| Metal Coat | 4 | Steel | 1 | Give your Pokémon with Stalwart +4/+2. |
| Dragon Fang | 4 | Dragon | 2 | Give your Pokémon +3/+2. Repeat for your Dragons. Repeat for your Pokémon with Stalwart. |
| Weather Ball | 4 | Grass | 4 | Get a Deerling (Summer Form) and a Deerling (Winter Form). |
| Spell Tag | 4 | Dark | 2 | Discover a Dark Pokémon. It's knocked out if you play it this turn. |
| Metronome | 4 | Neutral | 2 | Choose a Pokémon. Use 2 random Mart items, on it if they can. |
| Twisted Spoon | 4 | Psychic | 1 | Give your Pokémon +1/+1. If you discard this, use it twice. |
| Dire Hit | 4 | Neutral | 2 | Get 3 X Attacks. |
| Max Repel | 5 | Neutral | 3 | Set your armor to 5. |
| Mystery Gift | 5 | Neutral | 3 | Choose One: Discover a Pokémon of your badge; or Discover a Mart item of your badge. |
| Thick Club | 5 | Neutral | 2 | Prankster: double your left-most Pokémon's Atk. |
| Baton Pass | 5 | Neutral | 4 | Sell a friendly Pokémon. Give its stats to a random friendly Pokémon. |
| Dusk Ball | 5 | Neutral | 3 | Discover an Aftermath Pokémon. |
| Odd Keystone | 5 | Psychic | 2 | Gain ₽2. If you discard this, your maximum ₽ goes up by 2. |
| Sparkling Stone | 5 | Psychic | 1 | Give your Emissary +7/+7. If you discard this, use it twice. |
| Lava Cookie | 5 | Fire | 4 | Choose a friendly Fire Pokémon. It Incinerates 3 random Mart Pokémon. |
| Enigma Berry | 5 | Neutral | 2 | Choose One: give a Pokémon +6/+6 twice; or give your Pokémon +2/+2. |
| Rare Candy | 5 | Neutral | 1 | Choose a Pokémon. Turn it into a random Pokémon of the next badge (a Badge 6 one into another Badge 6). It keeps its stats. |
| Premier Ball | 5 | Neutral | 3 | Discover a Debut Pokémon. |
| Itemfinder | 5 | Neutral | 2 | Refresh the Mart with Mart items. |
| Ability Capsule | 5 | Neutral | 3 | Discover a new trainer skill. It replaces your current one. |
| False Swipe | 5 | Neutral | 3 | Prankster: set a random enemy Pokémon's HP to 1. |
| Muddy Water | 5 | Water | 2 | Give your Pokémon +3/+3. Give your Water Pokémon another +3/+3. |
| Exp. Candy XL | 6 | Neutral | 4 | Give your Pokémon +2/+2 twice. |
| Shiny Charm | 6 | Neutral | 5 | Choose a friendly Pokémon of Badge 4 or lower. Make it Shiny. |
| Poké Flute | 6 | Neutral | 2 | Choose a Pokémon. Refresh the Mart with Pokémon that share a type with it. |

---

## 3. How the engine reads them

- **Rare Candy** turns the Pokémon into a random Pokémon of the next badge up, never further. A Badge 6 Pokémon turns into a different random Badge 6 one. It has the same Atk and HP as before; gained keywords stay.
- **Shiny Charm** doubles the printed stats and keeps what it gained, with no Present.
- **Itemfinder** returns the Mart Pokémon to the pool and fills every Mart slot with items until the next refresh.
- **Ability Capsule** offers 3 active or passive skills from other trainers whose type is in the lobby (or neutral). Your portrait stays.
- **Metronome**'s items are not "used" by you, so they don't count for "you use" effects. Items that need a target use it if they can, else a random valid one.
- **Expert Belt** counts the Gems used on each Pokémon (from any source, and kept through evolving) and moves the stats those Gems gave, not what a Gem gives now. It never takes more than the Pokémon still has. Used on a Mart Pokémon, it takes from the Mart Pokémon beside it (user, 2026-12-19).
- **Twisted Spoon and Sparkling Stone** (user, 2026-12-23) copy Sludge Corrosion and Energizing Chamber. Discarding one uses it twice, with your Mart items' extra stats, but it doesn't count as an item you used.
- **Light Clay** (Tea, a neutral item, until the user made it Ground's own, 2026-12-24) picks so the most types are covered (a bipartite matching).

## 4. Watch in playtesting

- **Jungle Healing**, **Honey**, **Pokéblock** and **Miracle Seed** scale for the rest of the game. They all get the extra stats your Mart items give, as they are when the item is used (user, 2026-12-19).
- **Poké Radar** and **Explorer Kit** are cheap economy.

## 5. Where they come from

Each Mart item copies one of Battlegrounds' solo Tavern spells (patch 37.2.2, plus some legacy ones), mapped with the user badge by badge. The originals' text is in `docs/reference/` (search it with `tools/bg_search.py`).

- **Badge 1:** Poké Ball (A New Sprout), Lure Ball (Enchanted Lasso), Poké Doll (Fortify), X Attack (Pointy Arrow), Odd Egg (Recruit a Trainee), Pearl (Tavern Coin), Potion (Tavern Dish Banana), Poffin (Them Apples).
- **Badge 2:** Friend Ball (Chef's Choice), X Speed (Fleeting Vigor), Explorer Kit (Hasty Excavation), Poké Radar (Leaf Through the Pages), Spicy Curry (Might of Stormwind), Great Ball (Search Through Time), Coin Case (Strike Oil), Careful Mint (Winner's Bread).
- **Badge 3:** Relic Coin (Careful Investment), Escape Rope (Cry Foul), Clever Feather (Friendly Bounty), Health Feather (Healthy Bounty), Muscle Feather (Hostile Bounty), Pay Day (Overconfidence), Scope Lens (Planar Telescope), Super Potion (Repair Job), Big Malasada (Seafood Stew), Swift Feather (Selfish Bounty), Exp. Share (Shiny Ring), Honey (Staff of Enrichment), Quick Claw (Time Management), Poké Toy (Tricky Trousers), Pretty Feather (Wealthy Bounty), Gem Day.
- **Badge 4:** Miracle Seed (Align the Elements), Big Root (Arcane Absorption), Electric Memory (Cloning Conch), Cell Battery (Deepwater Clan), Assault Vest (Defender's Rites), Jungle Healing (Easterly Winds), Pokéblock (Eonar's Favor), Expert Belt (Gem Confiscation), Silver Powder (Goldrinn's Blessing), Light Clay (Misplaced Tea Set), Nature Power (Natural Blessing), Metal Coat (Sanctify), Dragon Fang (Mighty Dragonbreath (legacy)), Weather Ball (Temperature Shift), Spell Tag (Tomb Turning), Metronome (Tumultuous Growth), Twisted Spoon (Sludge Corrosion (legacy)), Dire Hit (Weapons Forge).
- **Badge 5:** Max Repel (Armor Stash), Mystery Gift (Boundless Potential), Thick Club (Brood of Nozdormu), Baton Pass (Channel the Devourer), Dusk Ball (Contracted Corpse), Sparkling Stone (Energizing Chamber (legacy)), Odd Keystone (Corrupted Coin), Lava Cookie (Corrupted Cupcakes), Enigma Berry (Forest's Bounty), Rare Candy (Robust Evolution), Premier Ball (Hired Headhunter), Itemfinder (Saloon's Finest), Ability Capsule (Unmasked Identity), False Swipe (Upper Hand), Muddy Water (Queen's Command).
- **Badge 6:** Exp. Candy XL (Azerite Empowerment), Shiny Charm (Eyes of the Earth Mother), Poké Flute (Lost Staff of Hamuul).

**Parked** (user, 2026-12-21): Mental Herb, Odd Incense, Haban Berry, Draco Plate and Dragonstorm (Badge 6, ₽3: give your Dragons "Rest: gain +2/+2"). Dragon Fang is Dragon's only item.
