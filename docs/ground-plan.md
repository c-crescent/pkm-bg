# Ground plan (0.11)

> **Built on the branch `claude/ground-0.11`** (user, 2026-12-24), for the user to test. 0.10 is tuned and released, so the hold is over. The cards and rules as built are in [types-bg.md](types-bg.md) (Ground); where the two differ, that one counts. After the bots were tuned, the user changed three numbers (2026-12-24): Golurk gives +2/+2, Relicanth also gets a random fossil each Rest, and Sites open after 4 turns. Tea is now **Light Clay**, Ground's own item (user, 2026-12-24): only Runerigus uses it by name. **Each Shiny from a Site also brings a Present** (user, 2026-12-24): in Battlegrounds the golden minion's triple reward is the point of the Lockbox. It comes when the Site opens, as our triples give theirs, not when the Shiny is played.
>
> **Decided (user, 2026-12-23):**
> - **Excavate** works like Battlegrounds' Lockbox and gives a Shiny of any type.
> - **Revive (X)** (called Dig before) is the Fossil mechanic. It starts by itself whenever you get a fossil, from the Mart or a Discover. More copies of that fossil shorten the time. Fossil Pokémon can't be Discovered. They can become Shiny, and they evolve like any Pokémon.
> - **The card you get is the fossil itself** (Dome Fossil), not the Pokémon.
> - **Excavate doesn't speed up Revive.** Specific cards will link the two.
> - **Clay** is the third mechanic, in Quake's place. It works like Battlegrounds' "All" minion type: a Clay Pokémon counts as every type, and appears only when Ground is in the lobby.
>
> The exact rules below fill in the rest and are proposals. The example effects only show the wording; they are not a card list. Names and numbers are placeholders.

**In short:** Excavate counts down to a random Shiny. Revive turns a fossil into a strong Pokémon you can't get any other way, some turns later, or at once if you find enough copies. Clay Pokémon fit into any field, because they count as every type.

## Excavate

**The original.** Lockbox is a Battlegrounds spell from [Season 14](https://hearthstone.wiki.gg/wiki/Patch_36.2.0.248348) (August 2026) that Pirates get. The card texts, from our own file (patch 37.2.2):

| Card | Text |
|---|---|
| Lockbox | Unplayable. In 5 turns, break this open and get a random Golden minion with a type! |
| Bilgewater Breakout (Tier 2, 3/2) | Battlecry: Get a Lockbox. If you already have one, it opens 1 turn sooner instead. |
| Locked-up Mutineer (Tier 3, 6/3) | Deathrattle: the same. |
| Enterprising Escapee (Tier 5, 7/5, legacy) | After you spend 5 Gold: the same. |

A Golden version of these cards makes it open 2 turns sooner. No source I found says which Tiers the Golden minion can come from.

> **Excavate:** get an Excavation Site. If you already have one, it opens 1 turn sooner instead.
>
> **Excavation Site:** can't be played. In 5 turns, this opens and you get a random Shiny Pokémon.

**Exact rules:**
1. **You have one Excavation Site at most.** It takes up a bench slot. With a full bench and no Excavation Site, an Excavate does nothing.
2. **It counts down at the start of each of your turns.** When it reaches 0 it opens at once, on your turn too, and the Pokémon takes its slot. The next Excavate starts a new one.
3. **The Pokémon** is a Shiny of any type in the lobby, Normal included, of your badge or lower. It is made fresh: it takes no copies from the pool, selling it returns none, and it brings a Present (user, 2026-12-24). Never a fossil or a Fossil Pokémon, and not Minior, which is always Shiny anyway.
4. **Excavating in a fight** counts. If that brings it to 0, it opens at the start of your next turn.
5. **A Shiny** makes it open 2 turns sooner, as in Battlegrounds. If you have none, it only gets you an Excavation Site.
6. **It can't be discarded,** as a Boxed card can't, and Rosa's skill passes over it.

**How fast it is** (worked out, not played):

| Excavates each turn | A Shiny every |
|---|---|
| 1 | 3 turns |
| 2 | 2 turns |
| 3 | 1.5 turns |
| 5 | 1 turn |

An Excavate from a Debut costs about ₽2 (buy for ₽3, sell for ₽1), so a Shiny costs ₽6 to ₽10. Buying 3 copies costs ₽9, so 5 turns looks right. Battlegrounds has only a few Lockbox cards; if Ground gets more than about five, the countdown should be longer.

**Wording on cards:** *Debut: Excavate.* · *Aftermath: Excavate.* · *After you spend ₽5, Excavate.*

## Revive

> **Revive (X):** when you get this fossil, it starts to revive. After X turns, it comes to your bench as its Fossil Pokémon. If you are already reviving one, a copy makes it 1 turn sooner instead.

**The whole line:** Dome Fossil revives into Kabuto. 3 Kabuto make a Kabutops or a Shiny Kabuto, your choice as always, with a Present.

**Example** with Revive (2):
- **One copy:** you buy a Dome Fossil on turn 5, and Kabuto is on your bench at the start of turn 7.
- **Two copies:** you get another on turn 5 or 6, and Kabuto comes at the start of turn 6, or at once if turn 6 has already started.
- **Three copies on turn 5:** Kabuto comes at once.

**What evolving costs.** Only one Dome Fossil revives at a time, so the 3 Kabuto come one after the other. Each copy and each turn you wait counts as one step: a Kabuto takes X + 1 steps, and at least one of them is a copy.

| | Steps to a Kabuto | Steps to a Kabutops | Cheapest Kabutops | With twice the copies |
|---|---|---|---|---|
| **Revive (1)** | 2 | 6 | 3 copies (₽9), 3 turns | 6 copies (₽18), at once |
| **Revive (2)** | 3 | 9 | 3 copies (₽9), 6 turns | 6 copies (₽18), 3 turns |
| **Revive (3)** | 4 | 12 | 3 copies (₽9), 9 turns | 6 copies (₽18), 6 turns |

Games last 14 to 18 turns, so I'd use **Revive (1) for fossils whose Pokémon evolves**, and 2 or 3 only for one that doesn't, such as Aerodactyl. A Shiny Kabutops takes 9 Kabuto, so it will hardly ever happen.

**Exact rules:**
1. **Any way of getting a fossil starts it:** buying, a Discover, "get a random Pokémon", Lure Ball, Mela, or the plain copy from Whitney. In a fight too.
2. **It never reaches your bench or field as a fossil,** so it takes no slot, and you can get one with a full bench. It needs a place on the screen that shows each fossil and its turns left.
3. **One of each fossil at a time,** but different fossils revive side by side. A copy you get after the Fossil Pokémon has arrived starts a new one.
4. **It counts down at the start of each of your turns.** At 0 the Fossil Pokémon comes at once. If a copy you got in a fight brings it to 0, it comes at the start of your next turn. With a full bench it waits for room.
5. **What the copies had is added up:** stats and keywords a fossil was given in the Mart go to the Fossil Pokémon, as in any evolution. In the Mart, a fossil is a Ground Pokémon with 0 Atk and 0 HP: it takes a Pokémon slot, costs ₽3, and Mart buffs reach it.
6. **Buying one is a normal buy** for everything that counts buys or ₽ spent. The Fossil Pokémon counts as a card added to your bench when it arrives, and playing it triggers its Debut.
7. **It gives no Present** when it arrives.
8. **Fossil Pokémon come only from Revive:** never from the Mart, the pool, a Discover, "get a random Pokémon" or an Excavation Site. The evolved ones only come from 3 of the stage before. Effects that copy a Pokémon already in the game (Lyra, Escape Rope, Nemona) can copy them, as with Badge 7.
9. **The pool:** fossils are in it like any Mart Pokémon. The Fossil Pokémon stands for every copy that went into it, and they go back when you sell it or are knocked out of the game.

**The lines, all unused:**

| Fossil | Revives into | Evolves into |
|---|---|---|
| Dome Fossil | Kabuto | Kabutops |
| Helix Fossil | Omanyte | Omastar |
| Root Fossil | Lileep | Cradily |
| Claw Fossil | Anorith | Armaldo |
| Skull Fossil | Cranidos | Rampardos |
| Armor Fossil | Shieldon | Bastiodon |
| Cover Fossil | Tirtouga | Carracosta |
| Plume Fossil | Archen | Archeops |
| Sail Fossil | Amaura | Aurorus |
| Old Amber | Aerodactyl | – |

**Cards that link the two** (user, 2026-12-23: on specific cards only), as wording examples: *Debut: Excavate. Your fossils revive 1 turn sooner.* · *After you revive a fossil, Excavate.*

**For the code:** `revive` is already the internal name of Sturdy, so this needs another one.

## Clay

> **Clay:** this is every type.

**The original.** Battlegrounds has minions whose type is "All", such as Mishmash, Gatekeeper Amalgam and Motley Phalanx. They count for every tribe. Many of them say "a friendly minion of each type", which is where Clay fits best.

**Exact rules:**
1. **It counts as all 12 types and Normal,** everywhere a card, item or trainer looks at a type: on the field, on the bench, in the Mart and in a fight. The type doesn't have to be in the lobby.
2. **It is in the lobby only with Ground,** although it counts as other types that may be in. The game can already do this: Audino needs Electric, and Porygon needs Steel.
3. **"A friendly Pokémon of each type"** picks each Pokémon once, for one type. A Clay fills one type that nobody else covers, so it is always picked. Tea already works this way.
4. **"Shares a type with it"** is true for every Pokémon if you choose a Clay.
5. **Effects that find a type can find a Clay:** a Discover, "get a random Fire Pokémon", a refresh with Flying Pokémon. I read this as part of "acts the same as All". It means other types' finds are mixed with Clay when Ground is in the lobby.
6. **Lasting buffs for a type add up on it.** With +3 Atk for Dark and +2/+2 for Bug, a Clay has +5/+2.
7. **Your most common type:** a Clay adds one to every type in the lobby and to Normal, so it never decides which is ahead.
8. **Tripling is not changed:** 3 of the same card, as always. Ogerpon triples with any Grass Pokémon, so it can stand in for a Clay.
9. **It shows one Clay badge,** not 13 type badges.

**What the game has today:** a few cards with two types (Scovillain, Dracovish, Yveltal and others), which count as both everywhere. A Clay is the same thing with every type, so most of it needs no new rule. Rule 7 and the badge do.

**Existing cards to watch:**

| Card | With Clay |
|---|---|
| Pokéblock, Nature Power on a Clay | Buffs every Pokémon in the Mart (Nature Power: your field too) |
| Poké Flute, Friend Ball on a Clay | No filter: any type can come |
| Skyla, Erika, Flamigo | Every Clay you buy, play or get counts |
| Vikavolt, Slither Wing, Honchkrow, Absol | Their lasting Bug or Dark buffs reach every Clay |
| Magnet Pull | Every card with it can merge onto a Clay |
| The Emissary | A Clay that faints counts toward waking it |
| Lava Cookie, Big Root, Audino's and Agatha's targets | A Clay is allowed |

## The 21 cards (second draft)

> A draft for the user to change. Pokémon are suggestions, all of them unused so far. Texts marked with a Battlegrounds card borrow from it; the rest are new. Nothing has been tested.

| Badge | Pokémon | Atk/HP | Text | For | Borrowed from |
|---|---|---|---|---|---|
| 1 | Diglett | 2/3 | After you Excavate or get a fossil, gain +1/+1. | Both | – |
| 1 | Baltoy | 2/2 | Clay. Debut: give a friendly Pokémon of each type +1/+1. | Clay | Menagerie Mug (T2) |
| 2 | Drilbur | 3/2 | Debut: Excavate. | Excavate | Bilgewater Breakout (T2) |
| 2 | Dome Fossil | – | Revive (1): Kabuto. | Fossils | – |
| 2 | Cubone | 3/3 | Debut: if you're reviving a fossil, Excavate. | Link | – |
| 3 | Dugtrio | 6/3 | Aftermath: Excavate. | Excavate | Locked-up Mutineer (T3) |
| 3 | Onix | 2/4 | Debut: get a random fossil. | Fossils | – |
| 3 | Golett | 3/3 | Clay. Taunt. Aftermath: give a friendly Pokémon of each type +2/+2 permanently. | Clay | Motley Phalanx (T4, legacy) |
| 3 | Skull Fossil | – | Revive (1): Cranidos. | Fossils | – |
| 4 | Claydol | 5/7 | Clay. Rest: give a friendly Pokémon of each type +2/+2. Improves by +1/+1 each time, permanently. | Clay | Eclectic Musician (T5) |
| 4 | Marowak | 6/7 | After you revive a fossil, Excavate. | Link | – |
| 4 | Lunatone | 5/6 | Activate (₽0): your fossils revive 1 turn sooner. | Fossils | – |
| 4 | Solrock | 5/6 | Rest: give your Pokémon +2/+2. Shiny ones get +6/+6 instead. | Excavate | Yorik Smite (T5, legacy) |
| 4 | Armor Fossil | – | Revive (1): Shieldon. | Fossils | – |
| 5 | Excadrill | 7/5 | After you spend ₽5, Excavate. | Excavate | Enterprising Escapee (T5, legacy) |
| 5 | Golurk | 5/6 | Clay. Whenever you use a Mart item, give a friendly Pokémon of each type +4/+3. | Clay | Nalaa the Redeemer (T5, legacy) |
| 5 | Relicanth | 6/9 | After you revive a fossil, give your Pokémon +7/+7. | Fossils | – |
| 5 | Old Amber | – | Revive (2): Aerodactyl. | Fossils | – |
| 6 | Groudon | 10/10 | Your Excavation Sites give you an extra Shiny Pokémon. After you get a Shiny Pokémon, give your Pokémon +6/+6. | Excavate | – |
| 6 | Steelix | 8/8 | After you Discover a card, give your other Ground Pokémon +2/+2. Improves by +2/+2 for each Shiny Pokémon you've played this game. (Hooktusk, Master Marauder; user, 2026-12-24. It was 8/16, Taunt and "Prankster: gain the Atk and HP of all your other Shiny Pokémon".) | Excavate | – |
| 6 | Runerigus | 10/10 | Clay. Whenever you use an item on this, use Tea. | Clay | Gatekeeper Amalgam (T6) |

"After you revive a fossil" means when its Pokémon arrives.

**Badge 7, on top of the 21** (user, 2026-12-23: The Last One Standing is the Badge 7 card):

| Badge | Pokémon | Atk/HP | Text | Borrowed from |
|---|---|---|---|---|
| 7 | Diancie | 8/8 | Clay. Charge: give a friendly Pokémon of each type +8/+8 permanently. Improves by +8/+8 each time, permanently. | The Last One Standing (T7) |

It is Clay because its original has the type "All". Battlegrounds only says "improve this"; the +8/+8 step is a proposal. A Shiny does the whole effect twice, as the Golden one does. Like every Badge 7 card, it is never in the Mart.

**Lines:** Diglett → Dugtrio; Baltoy → Claydol; Drilbur → Excadrill; Cubone → Marowak; Onix → Steelix; Golett → Golurk. The rest don't evolve. All of them follow the cycle rule and never lose stats.

**The Fossil Pokémon,** on top of the 21. They are stronger than other cards of their badge, because you waited for them, and they are Ground's fighters:

| Badge | Pokémon | Atk/HP | Text | From |
|---|---|---|---|---|
| 2 | Kabuto | 4/5 | Charge: gain +2/+1 permanently. | Dome Fossil |
| 4 | Kabutops | 10/10 | Double Hit. Charge: give your Pokémon +3/+3 permanently. | 3 Kabuto |
| 3 | Cranidos | 7/4 | Debut: give a friendly Pokémon +4 Atk. | Skull Fossil |
| 5 | Rampardos | 24/12 | Moxie: give your Pokémon +6 Atk permanently. | 3 Cranidos |
| 4 | Shieldon | 5/14 | Taunt. Resilient. | Armor Fossil |
| 6 | Bastiodon | 12/30 | Taunt. Resilient. Whenever this is attacked, give your other Pokémon +3/+3 permanently. | 3 Shieldon |
| 5 | Aerodactyl | 10/8 | Stalwart. Prankster: attack immediately. Has +5/+5 for each fossil you've revived this game. | Old Amber |

**Why the Badge 4–6 numbers went up** (user, 2026-12-23: the first draft was way too weak). Most of the game's strong cards at these badges trigger several times a turn. Ground's mostly trigger once, but had the same small numbers. Total stats given (Atk plus HP) to a full field of 7 that all qualify:

| Card | Each time | In a normal turn |
|---|---|---|
| *Tinkaton (Steel, 5)* | *70* | *140, with 2 merges* |
| *Gardevoir (Psychic, 5)* | *48* | *144, with 3 discards* |
| *Ampharos (Electric, 6)* | *56* | *224, with 4 cards* |
| Claydol | 28, then 42, 56, 70 | Once. It was 28 every turn |
| Solrock, with 2 Shinies | 44 | Once. It was 12 |
| Golurk | 49 | 147, with 3 Mart items |
| Diancie (Badge 7) | 112, then 224, 336 | Once per attack |
| Relicanth | 98 | 98 to 196, with 1 or 2 fossils. It was 42 each |
| Groudon | 84 for each Shiny | 168 when a Site opens. It gave no stats |
| Kabutops | 42 for each hit | 84. It was 28 at most |
| Bastiodon | 36 for each attack on it | 108, with 3 attacks. It was 24 each, for one fight only |

How often each happens in a normal turn is my estimate, not a measurement.

**Not raised:** Excadrill keeps the stats and text of its original, since its reward is the Shiny. Runerigus keeps its effect: Tea gives 42 for each item, with the extra stats of your Mart items on top. The Badge 1–3 cards are as they were.

**The three builds:**
- **Excavate:** Drilbur, Dugtrio and Excadrill open Sites; Solrock, Steelix and Groudon reward the Shinies. The Shinies can be any type.
- **Fossils:** Onix and Lunatone speed them up, Relicanth pays for each one, and the Fossil Pokémon do the fighting.
- **Clay:** Claydol, Golurk and Runerigus buff one Pokémon of each type, the last two whenever you use items. Every Clay is always one of them, and they also fit into other types' builds.

Cubone and Marowak link the first two, as specific cards (user, 2026-12-23).

**To watch first in testing:**
- Marowak and Lunatone together: a fossil a turn is also an Excavate a turn.
- Diancie with Double Hit: its Charge is permanent and grows each time.
- Golurk and Runerigus together: a Mart item used on Runerigus sets off both, for 91 stats. The Tea Runerigus uses must not count as an item you used, or Golurk would react to it too.
- Groudon with other ways to get a Shiny, such as tripling, Shiny Charm and Lugia. Each one is 84 stats.
- Five cards Excavate, which is the most that 5 turns can carry.

## How fossils fit into the 21 cards

Each type has 21 Mart cards, on 2-3-4-5-4-3. A fossil is a Mart card, so it takes one slot. Its Pokémon are never in the Mart, so they don't have to. That is how Dragon does it: 21 cards, and the five Apple Dragons on top.

| | Slots used | Slots left for the rest of Ground | Extra cards on top |
|---|---|---|---|
| **3 lines and Old Amber (recommended)** | 4 | 17 | 7 |
| 5 lines | 5 | 16 | 10 |
| 3 lines, with their Pokémon counted in the 21 | 9 | 12 | 0 |

The last row keeps the total at 21, but only 15 Ground cards would then be in the Mart, so Ground would be harder to collect than any other type.

**Still open:** the user hasn't confirmed this yet. The draft above uses the recommendation: 4 fossils inside the 21, with their 7 Pokémon on top.

**Not measured yet:** Excavate and Revive change your turns, so testing them needs the real cards and bots. The same goes for the card numbers.

## Proposed but not chosen (user, 2026-12-23)

**Quake** (replaced by Clay; the versions tried and their test results are in this file's git history).

Terrain (places on the field that keep their power), Sandstorm, Spikes, Rage, Body Press and Settle. Their full text is in this file's git history.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika and Hapu are its trainers, copying The Curator and The Rat King ([GDD.md](GDD.md) §4.1).

## Next steps

1. The user reviews the 21 cards and the Fossil Pokémon, and confirms the fossil slots.
2. More items, Rika and a second trainer, and bot builds.
3. Shiny texts.
4. Code, once 0.10 is tuned.
