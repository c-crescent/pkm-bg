# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Decided (user, 2026-12-23):**
> - **Excavate** works like Battlegrounds' Lockbox and gives a Shiny of any type.
> - **Revive (X)** (called Dig before) is the Fossil mechanic. It starts by itself whenever you get a fossil, from the Mart or a Discover. More copies of that fossil shorten the time. Fossil Pokémon can't be Discovered. They can become Shiny, and they evolve like any Pokémon.
> - **The card you get is the fossil itself** (Dome Fossil), not the Pokémon.
> - **Excavate doesn't speed up Revive.** Specific cards will link the two.
> - **Quake is out.** The user will rethink it.
>
> The exact rules below fill in the rest and are proposals. The example effects only show the wording; they are not a card list. Names and numbers are placeholders.

**In short:** Excavate counts down to a random Shiny. Revive turns a fossil into a strong Pokémon you can't get any other way, some turns later, or at once if you find enough copies.

**Still missing:** nothing here happens in a fight yet. That was Quake's part.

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
3. **The Pokémon** is a Shiny of any type in the lobby, Normal included, of your badge or lower. It is made fresh: it takes no copies from the pool, selling it returns none, and it gives no Present. Never a fossil or a Fossil Pokémon, and not Minior, which is always Shiny anyway.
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

## How fossils fit into the 21 cards

Each type has 21 Mart cards, on 2-3-4-5-4-3. A fossil is a Mart card, so it takes one slot. Its Pokémon are never in the Mart, so they don't have to. That is how Dragon does it: 21 cards, and the five Apple Dragons on top.

| | Slots used | Slots left for the rest of Ground | Extra cards on top |
|---|---|---|---|
| **3 lines and Old Amber (recommended)** | 4 | 17 | 7 |
| 5 lines | 5 | 16 | 10 |
| 3 lines, with their Pokémon counted in the 21 | 9 | 12 | 0 |

The last row keeps the total at 21, but only 15 Ground cards would then be in the Mart, so Ground would be harder to collect than any other type.

**To confirm:** 4 fossils inside the 21, with their 7 Pokémon on top.

**Not measured yet:** both mechanics change your turns, so testing them needs the real cards and bots.

## Proposed but not chosen (user, 2026-12-23)

**Quake** (removed by the user, who will rethink it; the versions tried and their test results are in this file's git history).

Terrain (places on the field that keep their power), Sandstorm, Spikes, Rage, Body Press and Settle. Their full text is in this file's git history. Rika's benched skill is still called *Sandstorm*, so it needs a new name or a new idea that fits Excavate or Revive.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika needs a new skill and armor, plus a second Ground trainer ([roadmap.md](roadmap.md), 0.11).

## Next steps

1. The user confirms how fossils fit into the 21, and rethinks Quake.
2. Draft the 21 card texts and the Fossil Pokémon.
3. Items, trainers and bot builds.
4. Code, once 0.10 is tuned.
