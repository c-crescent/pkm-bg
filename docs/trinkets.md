# Trinkets

> Every trinket below works (the user said to build the draft as it stands, 2027-01-01). The names are still the Battlegrounds ones: each gets a name from a real held item (Leftovers, Choice Band).
>
> `npm run data` builds the game's trinkets from the tables in section 2; what each does is in `src/core/trinket-fx.ts`. Companion to [GDD.md](GDD.md) §3 and [items.md](items.md).

---

## 1. Rules

Trinkets are passive effects you buy twice a game and keep to the end, as in Battlegrounds. They are only in games started with the **Trinkets** switch on the title screen, which is off by default. A game without them plays as if they didn't exist.

- **When:** a Lesser trinket at the start of turn 6, and a Greater one at the start of turn 9.
- **Choice:** pick 1 of 4 before doing anything else that turn. There is no skip. If the time runs out, you get the cheapest one.
- **Cost:** ₽0 to ₽5, and ₽7 for Escapee Portrait, paid at once from that turn's money. It counts as ₽ spent.
- **Being in a type:** 2 of your Pokémon on the field have it on turn 6, or 3 on turn 9. You can be in several.
- **What is offered:** one for the most common type you are in, one neutral, and the others from the rest. No other type comes twice. At least one costs ₽2 or less.
- **Discount:** each trinket for a type you aren't in costs ₽2 less, never below ₽0.
- **Lobby:** a type's trinkets only appear when that type is in the lobby. They aren't a shared pool: two trainers can have the same one.
- **Bots** get them too. This is a recommendation the user hasn't confirmed: `RULES.trinkets.bots` turns it off.

Being in a type, what is offered and the discount are Battlegrounds' own rules (user, 2027-01-01), from Blizzard's [Updated Trinket Rules](https://us.forums.blizzard.com/en/hearthstone/t/battlegrounds-developer-insights-updated-trinket-rules/158955) (6 April 2026). Trinkets left Battlegrounds with patch 37.2 (1 December 2026), so those rules and the prices below are the last ones.

Some trinkets are only offered when they can work:

| Trinket | Offered only if | From |
|---|---|---|
| Ghastly Sticker | you have a Pokémon with Rest on your field | Battlegrounds |
| Ur'zul Sticker | you have buffed the Mart this game | Battlegrounds |
| Scraper Sticker | you have Badge 3 or higher | Battlegrounds |
| Stuffed Coin Purse | you don't have Badge 6 yet | ours: it would do nothing |

How the code reads what those rules don't say:

- **Most common type** is among the types that have a trinket of that size in the lobby, so never Normal. Ties are broken at random. Clay counts as every type in the lobby.
- **When you are in no type**, three come from the rest instead of two.
- **"₽2 or less"** is the price you would pay, so after the discount.

---

## 2. The trinkets (40)

Each is a Battlegrounds trinket with its own cost and numbers (patch 37.2.2; Water's two and Escapee Portrait are legacy cards). "For" is the type it is offered for, or Neutral.

### Lesser

| Trinket | For | Cost | Effect |
|---|---|---|---|
| Book of Medivh | Neutral | 1 | Discover a Mart item. At the start of each turn, Discover another. |
| Goblin Wallet | Neutral | 1 | At the end of each turn, your maximum ₽ goes up by 1. |
| Explorer's Binoculars | Neutral | 0 | Get 3 random Badge 4 Pokémon. |
| Innkeeper's Hearth | Neutral | 1 | Discover a Pokémon of your badge. Set its stats to 12/12. |
| Stuffed Coin Purse | Neutral | 0 | When you earn Badge 6, gain ₽14. |
| Glowing Crystal | Neutral | 0 | At the start of your turn, gain ₽1 for each different type on your field. |
| Reflective Pendant | Neutral | 5 | Get a plain copy of a random friendly Pokémon. At the start of each turn, repeat this. |
| Transcribing Typewriter | Neutral | 1 | Get an extra copy of the next 2 Pokémon you buy. |
| Consuming Claw | Fire | 2 | Whenever a friendly Fire Pokémon Incinerates, it also gains that Pokémon's keywords and +5/+5. |
| Lorewalker Scroll | Water | 2 | Whenever you use an item on a Pokémon, give it +4/+4. |
| Nomi Sticker | Grass | 0 | After you play a Grass Pokémon, Grass Pokémon in the Mart have +3/+2 for the rest of the game. |
| Great Boar Sticker | Fighting | 0 | Get 3 Gems. Your Gems give an extra +2/+1. |
| Enigmatic Headstone | Dark | 0 | At the end of each turn, your Dark Pokémon have +2 Atk for the rest of the game, wherever they are. |
| Booty Bay Brew | Flying | 0 | Whenever you spend ₽, give two friendly Flying Pokémon +3/+3. |
| Nerglish Phrasebook | Electric | 1 | After you play a Pokémon, give the left-most Pokémon on your bench +5/+5. |
| Mama Bear Sticker | Bug | 0 | Whenever you summon a Bug Pokémon, give it +7/+7. |
| Dragonwing Glider | Dragon | 1 | Whenever you play a card, give a friendly Dragon +4/+4. |
| Scraper Sticker | Steel | 1 | Get a random Pokémon with Magnet Pull. At the start of each turn, get another. |
| Corrupted Baton | Psychic | 2 | After you use a Mart item, give your Emissary +4/+4. |
| Lockbox Portrait | Ground | 1 | Get an Excavation Site. If you have one, it opens 2 turns sooner instead. At the start of each turn, repeat this. |

### Greater

| Trinket | For | Cost | Effect |
|---|---|---|---|
| Bob's Tip Jar | Neutral | 0 | Gain ₽4. Your maximum ₽ goes up by 4. |
| Guiding Candle | Neutral | 1 | Your first 2 rerolls each turn show only Badge 6 Pokémon. |
| Portable Factory | Neutral | 1 | Discover a Badge 6 Pokémon with a type. At the start of each turn, get another copy of it. |
| Ghastly Sticker | Neutral | 4 | Your Rest effects trigger an extra time. |
| Weighted Gauntlet | Neutral | 5 | At the end of your turn, give your Pokémon +7/+7. Doubles at the start of each turn. |
| Pagle's Fishing Rod | Neutral | 3 | Get a random Badge 7 Pokémon. At the start of each turn, get another. |
| Multilayered Shield | Neutral | 5 | Your Mart items give an extra +1/+2. Improved by each different type on your field. |
| Warband Whistle | Neutral | 2 | Gain a free reroll that shows plain copies of the Pokémon on your field. |
| Ur'zul Sticker | Fire | 0 | After you play a Fire Pokémon, another friendly Fire Pokémon Incinerates a Mart Pokémon. |
| Charming Panpipes | Water | 4 | At the end of each turn, give your left-most Pokémon +3/+3. Improves after you use an item. |
| Nomi Sticker | Grass | 1 | After you play a Grass Pokémon, Grass Pokémon in the Mart have +5/+5 for the rest of the game. |
| Great Boar Sticker | Fighting | 0 | Get 5 Gems. Your Gems give an extra +3/+3. |
| Artisanal Urn | Dark | 0 | Your Dark Pokémon have +20 Atk. |
| Booty Bay Brew | Flying | 1 | Whenever you spend ₽, give two friendly Flying Pokémon +8/+8. |
| Young Murk-Eye Sticker | Electric | 4 | At the end of your turn, trigger your left-most and right-most Pokémon's Debuts. |
| Slamma Sticker | Bug | 5 | After you summon a Bug Pokémon in combat, double its Atk. |
| Faerie Dragon Scale | Dragon | 4 | Whenever a friendly Dragon attacks, give it Stalwart (3 times per combat). |
| Electrode Attractor | Steel | 1 | Pokémon with Magnet Pull cost ₽2. The Mart offers an extra one whenever it is refreshed. |
| Evil Experiment | Psychic | 4 | After your Emissary awakens, give it Sturdy. |
| Escapee Portrait | Ground | 7 | Get a Shiny Excadrill. Your Excavation Sites open 1 turn sooner. |

**Ground's two** are the user's choice (2027-01-01): Lockbox Portrait and Escapee Portrait. Excadrill is Battlegrounds' Enterprising Escapee, and an Excavation Site its Lockbox.

### How the effects work

Where the text leaves a choice, this is what the game does:

- **"At the start of each turn"** means from the turn after you buy it. Those that say "repeat", "another" or "another copy" also work once as you buy them. They come after the Mart is filled and the Excavation Site has counted down.
- **"At the end of each turn"** comes after your Pokémon's Rest, and works on the turn you buy it.
- **Your bench is full:** what a trinket would give is lost, as with any card. Escapee Portrait's Excadrill waits for room instead, as its Present does.
- **Different types on your field** count as Baltoy counts them: a Pokémon stands for one of its types, and Normal is one.
- **Multilayered Shield** gives +1/+2, and +1/+2 more for each of those types.
- **Charming Panpipes** grows by +3/+3 for each item, TM or Gem used from your bench. **Lorewalker Scroll** counts the same cards, on a Mart Pokémon too. **Corrupted Baton** counts Mart items only.
- **Innkeeper's Hearth** never offers fossils. Lasting Dark and type buffs go on top of its 12/12.
- **Glowing Crystal** pays from the turn after you buy it.
- **Transcribing Typewriter** gives plain copies.
- **Warband Whistle** is your next reroll, and waits until you have a Pokémon on your field. Each copy needs one left in the pool.
- **Guiding Candle** counts free rerolls too.
- **Ur'zul Sticker** picks the other Fire Pokémon and the Mart Pokémon at random, and a Shiny gets the stats once.
- **Young Murk-Eye Sticker** makes its choices at random. A lone Pokémon's Debut triggers once.
- **Mama Bear Sticker** works in the Mart and in combat; a Pokémon you play counts as summoned. **Slamma Sticker** doubles the Atk last, after everything else the Pokémon gets as it arrives.
- **Faerie Dragon Scale** saves its three for Dragons without Stalwart.
- **Evil Experiment:** Necrozma hangs on with Sturdy first, and goes back to sleep the next time it faints. Otherwise its Aftermath would waste the Sturdy.
- **Escapee Portrait's** Excadrill brings a Present, as a Site's Shiny does. The Site you already have opens a turn sooner too.
- **Bots** take the trinket worth the most on their field for its price (`src/core/ai-trinkets.ts`). The worths are a first guess that no games have tested.

---

## 3. To watch

- **Weighted Gauntlet** gives +7/+7, +14/+14, +28/+28 and so on to the whole field, as in Battlegrounds. Games here may run to other lengths.

- **Pagle's Fishing Rod** gives a Badge 7 Pokémon every turn, and today only Geeta's skill brings one in.
- With one trinket per type and size, a trainer set on a type always sees the same one. A second set would fix that.
