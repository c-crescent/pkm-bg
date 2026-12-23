# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Decided (user, 2026-12-23):**
> - **Excavate** works like Battlegrounds' Lockbox and gives a Shiny of any type.
> - **Revive (X)** (called Dig before) is the Fossil mechanic. It starts by itself whenever you get a fossil, from the Mart or a Discover. More copies of that fossil shorten the time. Fossil Pokémon can't be Discovered.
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

**Example** with Revive (2), and Kabutops as the Fossil Pokémon:
- **One copy:** you buy it on turn 5, and Kabutops is on your bench at the start of turn 7.
- **Two copies:** you get another on turn 5 or 6, and it comes at the start of turn 6, or at once if turn 6 has already started.
- **Three copies on turn 5:** Kabutops comes at once.

So X + 1 copies in one turn give the Fossil Pokémon right away. With X = 2 that is 3 copies for ₽9, the price of any triple. Waiting replaces the copies you don't find.

| X | One copy (₽3) | Two copies (₽6) | Three copies (₽9) | Four copies (₽12) |
|---|---|---|---|---|
| 2 | 2 turns | 1 turn | At once | – |
| 3 | 3 turns | 2 turns | 1 turn | At once |

**Exact rules:**
1. **Any way of getting a fossil starts it:** buying, a Discover, "get a random Pokémon", Lure Ball, Mela, or the plain copy from Whitney. In a fight too.
2. **It never reaches your bench or field as a fossil,** so it takes no slot, and you can get one with a full bench. It needs a place on the screen that shows each fossil and its turns left.
3. **One of each fossil at a time,** but different fossils revive side by side. A copy you get after the Fossil Pokémon has arrived starts a new one.
4. **It counts down at the start of each of your turns.** At 0 the Fossil Pokémon comes at once. If a copy you got in a fight brings it to 0, it comes at the start of your next turn. With a full bench it waits for room.
5. **What the copies had is added up:** stats and keywords a fossil was given in the Mart go to the Fossil Pokémon, as in any evolution.
6. **Buying one is a normal buy** for everything that counts buys or ₽ spent. The Fossil Pokémon counts as a card added to your bench when it arrives, and playing it triggers its Debut.
7. **It gives no Present** when it arrives.
8. **Fossil Pokémon come only from Revive:** never from the Mart, the pool, a Discover, "get a random Pokémon" or an Excavation Site.
9. **The pool:** fossils are in it like any Mart Pokémon. The Fossil Pokémon stands for every copy that went into it, and they go back when you sell it or are knocked out of the game.

**X is 2 or 3** as a first pass, higher for a stronger Fossil Pokémon.

**The pairs, all unused:** Omanyte → Omastar, Kabuto → Kabutops, Lileep → Cradily, Anorith → Armaldo, Cranidos → Rampardos, Shieldon → Bastiodon, Tirtouga → Carracosta, Archen → Archeops, Amaura → Aurorus. Four or five are enough.

**Cards that link the two** (user, 2026-12-23: on specific cards only), as wording examples: *Debut: Excavate. Your fossils revive 1 turn sooner.* · *After you revive a fossil, Excavate.*

**For the code:** `revive` is already the internal name of Sturdy, so this needs another one.

## Still open

| # | Question | Recommended | The other way |
|---|---|---|---|
| 1 | Can a Fossil Pokémon become Shiny? | Yes, from 3 of the same Fossil Pokémon, with a Present, like any triple. It will be rare, since only one of each revives at a time | No: like Solosis, it can't be tripled |
| 2 | What is the fossil card? | The fossil itself, such as Dome Fossil, sold in a Pokémon slot for ₽3 with no Atk or HP, since it is never played | The small Pokémon, such as Kabuto, with stats that never matter |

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

1. The user answers what is still open, and rethinks Quake.
2. Draft the 21 card texts and the Fossil Pokémon.
3. Items, trainers and bot builds.
4. Code, once 0.10 is tuned.
