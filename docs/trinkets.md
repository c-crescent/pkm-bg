# Trinkets

> Every trinket below works (the user said to build the draft as it stands, 2027-01-01). The names are the user's pick for now (2027-01-01): things from Pokémon, not only items.
>
> `npm run data` builds the game's trinkets from the tables in section 2; what each does is in `src/core/trinket-fx.ts`. Companion to [GDD.md](GDD.md) §3 and [items.md](items.md).

---

## 1. Rules

Trinkets are passive effects you buy twice a game and keep to the end, as in Battlegrounds. Everyone gets them in games started with the **Trinkets** switch on the title screen, which is off by default. Without it, only Raifort and Lisia have one.

- **When:** a Lesser trinket at the start of turn 6, and a Greater one at the start of turn 9.
- **Choice:** pick 1 of 4 before doing anything else that turn. There is no skip. If the time runs out, you get the cheapest one.
- **Raifort and Lisia** buy one of their own in every game, switch on or off (user, 2027-01-01): a Lesser trinket on turn 5, and a Greater one on turn 8. It follows every rule here, and with the switch on it comes on top of the usual two.
- **No repeats:** you are never offered a trinket you already have.
- **Cost:** ₽0 to ₽5, and ₽7 for Mold Breaker, paid at once from that turn's money. It counts as ₽ spent.
- **Being in a type:** 2 of your Pokémon on the field have it for a Lesser trinket, or 3 for a Greater one. You can be in several.
- **What is offered:** one for the most common type you are in, one neutral, and the others from the rest. No other type comes twice. At least one costs ₽2 or less.
- **Discount:** each trinket for a type you aren't in costs ₽2 less, never below ₽0.
- **Lobby:** a type's trinkets only appear when that type is in the lobby. They aren't a shared pool: two trainers can have the same one.
- **Bots** get them too. This is a recommendation the user hasn't confirmed: `RULES.trinkets.bots` turns it off, except for a bot playing Raifort or Lisia.

Being in a type, what is offered and the discount are Battlegrounds' own rules (user, 2027-01-01), from Blizzard's [Updated Trinket Rules](https://us.forums.blizzard.com/en/hearthstone/t/battlegrounds-developer-insights-updated-trinket-rules/158955) (6 April 2026). Trinkets left Battlegrounds with patch 37.2 (1 December 2026), so those rules and the prices below are the last ones.

Some trinkets are only offered when they can work:

| Trinket | Offered only if | From |
|---|---|---|
| Sleep Talk | you have a Pokémon with Rest on your field | Battlegrounds |
| Mt. Chimney | you have buffed the Mart this game | Battlegrounds |
| Magnet Train | you have Badge 3 or higher | Battlegrounds |
| Nugget Bridge | you don't have Badge 6 yet | ours: it would do nothing |

How the code reads what those rules don't say:

- **Most common type** is among the types that have a trinket of that size in the lobby, so never Normal. Ties are broken at random. Clay counts as every type in the lobby.
- **When you are in no type**, three come from the rest instead of two.
- **If you already have your most common type's trinket of that size** (Raifort on turn 6, Lisia on turn 9), the next most common type with one takes its place.
- **No repeats** is ours: no Battlegrounds rule on it was found.
- **"₽2 or less"** is the price you would pay, so after the discount.

---

## 2. The trinkets (40)

Each is a Battlegrounds trinket with its own cost and numbers (patch 37.2.2; Water's two and Mold Breaker are legacy cards). "For" is the type it is offered for, or Neutral, and "Based on" is the Battlegrounds trinket it copies.

### Lesser

| Trinket | For | Cost | Effect | Based on |
|---|---|---|---|---|
| Pickup | Neutral | 1 | Discover a Mart item. At the start of each turn, Discover another. | Book of Medivh |
| Meowth's Charm | Neutral | 1 | At the end of each turn, your maximum ₽ goes up by 1. | Goblin Wallet |
| Safari Zone | Neutral | 0 | Get 3 random Badge 4 Pokémon. | Explorer's Binoculars |
| Day Care | Neutral | 1 | Discover a Pokémon of your badge. Set its stats to 12/12. | Innkeeper's Hearth |
| Nugget Bridge | Neutral | 0 | When you earn Badge 6, gain ₽14. | Stuffed Coin Purse |
| Tera Orb | Neutral | 0 | At the start of your turn, gain ₽1 for each different type on your field. | Glowing Crystal |
| Cinnabar Lab | Neutral | 5 | Get a plain copy of a random friendly Pokémon. At the start of each turn, repeat this. | Reflective Pendant |
| MissingNo. | Neutral | 1 | Get an extra copy of the next 2 Pokémon you buy. | Transcribing Typewriter |
| Flash Fire | Fire | 2 | Whenever a friendly Fire Pokémon Incinerates, it also gains that Pokémon's keywords and +5/+5. | Consuming Claw |
| Mystic Water | Water | 2 | Whenever you use an item on a Pokémon, give it +4/+4. | Lorewalker Scroll |
| Floaroma Meadow | Grass | 0 | After you play a Grass Pokémon, Grass Pokémon in the Mart have +3/+2 for the rest of the game. | Nomi Sticker |
| Fighting Gem | Fighting | 0 | Get 3 Gems. Your Gems give an extra +2/+1. | Great Boar Sticker |
| Pokémon Tower | Dark | 0 | At the end of each turn, your Dark Pokémon have +2 Atk for the rest of the game, wherever they are. | Enigmatic Headstone |
| Flying Taxi | Flying | 0 | Whenever you spend ₽, give two friendly Flying Pokémon +3/+3. | Booty Bay Brew |
| Power Plant | Electric | 1 | After you play a Pokémon, give the left-most Pokémon on your bench +5/+5. | Nerglish Phrasebook |
| Bug-Catching Contest | Bug | 0 | Whenever you summon a Bug Pokémon, give it +7/+7. | Mama Bear Sticker |
| Dragon Dance | Dragon | 1 | Whenever you play a card, give a friendly Dragon +4/+4. | Dragonwing Glider |
| Magnet Train | Steel | 1 | Get a random Pokémon with Magnet Pull. At the start of each turn, get another. | Scraper Sticker |
| Sun and Moon Flutes | Psychic | 2 | After you use a Mart item, give your Emissary +4/+4. | Corrupted Baton |
| Grand Underground | Ground | 1 | Get an Excavation Site. If you have one, it opens 2 turns sooner instead. At the start of each turn, repeat this. | Lockbox Portrait |

### Greater

| Trinket | For | Cost | Effect | Based on |
|---|---|---|---|---|
| Prize Money | Neutral | 0 | Gain ₽4. Your maximum ₽ goes up by 4. | Bob's Tip Jar |
| Victory Road | Neutral | 1 | Your first 2 rerolls each turn show only Badge 6 Pokémon. | Guiding Candle |
| Battle Factory | Neutral | 1 | Discover a Badge 6 Pokémon with a type. At the start of each turn, get another copy of it. | Portable Factory |
| Sleep Talk | Neutral | 4 | Your Rest effects trigger an extra time. | Ghastly Sticker |
| Dynamax Band | Neutral | 5 | At the end of your turn, give your Pokémon +7/+7. Doubles at the start of each turn. | Weighted Gauntlet |
| Super Rod | Neutral | 3 | Get a random Badge 7 Pokémon. At the start of each turn, get another. | Pagle's Fishing Rod |
| Silph Co. | Neutral | 5 | Your Mart items give an extra +1/+2. Improved by each different type on your field. | Multilayered Shield |
| Mass Outbreak | Neutral | 2 | Gain a free reroll that shows plain copies of the Pokémon on your field. | Warband Whistle |
| Mt. Chimney | Fire | 0 | After you play a Fire Pokémon, another friendly Fire Pokémon Incinerates a Mart Pokémon. | Ur'zul Sticker |
| Sparkling Aria | Water | 4 | At the end of each turn, give your left-most Pokémon +3/+3. Improves after you use an item. | Charming Panpipes |
| Grassy Terrain | Grass | 1 | After you play a Grass Pokémon, Grass Pokémon in the Mart have +5/+5 for the rest of the game. | Nomi Sticker |
| Power Gem | Fighting | 0 | Get 5 Gems. Your Gems give an extra +3/+3. | Great Boar Sticker |
| Distortion World | Dark | 0 | Your Dark Pokémon have +20 Atk. | Artisanal Urn |
| Tailwind | Flying | 1 | Whenever you spend ₽, give two friendly Flying Pokémon +8/+8. | Booty Bay Brew |
| Volt Switch | Electric | 4 | At the end of your turn, trigger your left-most and right-most Pokémon's Debuts. | Young Murk-Eye Sticker |
| Swarm | Bug | 5 | After you summon a Bug Pokémon in combat, double its Atk. | Slamma Sticker |
| Multiscale | Dragon | 4 | Whenever a friendly Dragon attacks, give it Stalwart (3 times per combat). | Faerie Dragon Scale |
| Mt. Coronet | Steel | 1 | Pokémon with Magnet Pull cost ₽2. The Mart offers an extra one whenever it is refreshed. | Electrode Attractor |
| Ultra Burst | Psychic | 4 | After your Emissary awakens, give it Sturdy. | Evil Experiment |
| Mold Breaker | Ground | 7 | Get a Shiny Excadrill. Your Excavation Sites open 1 turn sooner. | Escapee Portrait |

**Ground's two** are the user's choice (2027-01-01): Lockbox Portrait and Escapee Portrait, here Grand Underground and Mold Breaker. Excadrill is Battlegrounds' Enterprising Escapee, and an Excavation Site its Lockbox.

### How the effects work

Where the text leaves a choice, this is what the game does:

- **"At the start of each turn"** means from the turn after you buy it. Those that say "repeat", "another" or "another copy" also work once as you buy them. They come after the Mart is filled and the Excavation Site has counted down.
- **"At the end of each turn"** comes after your Pokémon's Rest, and works on the turn you buy it.
- **Your bench is full:** what a trinket would give is lost, as with any card. Mold Breaker's Excadrill waits for room instead, as its Present does.
- **Different types on your field** count as Baltoy counts them: a Pokémon stands for one of its types, and Normal is one.
- **Silph Co.** gives +1/+2, and +1/+2 more for each of those types.
- **Sparkling Aria** grows by +3/+3 for each item, TM or Gem used from your bench. **Mystic Water** counts the same cards, on a Mart Pokémon too. **Sun and Moon Flutes** counts Mart items only.
- **Day Care** never offers fossils. Lasting Dark and type buffs go on top of its 12/12.
- **Tera Orb** pays from the turn after you buy it.
- **MissingNo.** gives plain copies.
- **Mass Outbreak** is your next reroll, and waits until you have a Pokémon on your field. Each copy needs one left in the pool.
- **Victory Road** counts free rerolls too.
- **Mt. Chimney** picks the other Fire Pokémon and the Mart Pokémon at random, and a Shiny gets the stats once.
- **Volt Switch** makes its choices at random. A lone Pokémon's Debut triggers once.
- **Bug-Catching Contest** works in the Mart and in combat; a Pokémon you play counts as summoned. **Swarm** doubles the Atk last, after everything else the Pokémon gets as it arrives.
- **Multiscale** saves its three for Dragons without Stalwart.
- **Ultra Burst:** Necrozma hangs on with Sturdy first, and goes back to sleep the next time it faints. Otherwise its Aftermath would waste the Sturdy.
- **Mold Breaker's** Excadrill brings a Present, as a Site's Shiny does. The Site you already have opens a turn sooner too.
- **Bots** take the trinket worth the most on their field for its price (`src/core/ai-trinkets.ts`). The worths are a first guess that no games have tested.

---

## 3. To watch

- **Dynamax Band** gives +7/+7, +14/+14, +28/+28 and so on to the whole field, as in Battlegrounds. Games here may run to other lengths.

- **Super Rod** gives a Badge 7 Pokémon every turn, and today only Geeta's skill brings one in.
- With one trinket per type and size, a trainer set on a type always sees the same one. A second set would fix that.
