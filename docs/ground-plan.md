# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Decided (user, 2026-12-23):** Ground is built on Dig, Bury and Quake. **Dig** works like Battlegrounds' Lockbox. **Bury (X)** is the Fossil mechanic: you activate it on the field, the Pokémon leaves for X turns, then returns to your hand as the unearthed Fossil Pokémon. The first Quake was rejected as unbalanced.
>
> Everything else here is a proposal. The example effects only show the wording; they are not a card list. Names and numbers are placeholders.

**In short:** Dig counts down to a random Shiny. Bury turns a small fossil into a strong Pokémon you can't get any other way. Quake lets the damage a big attacker would waste roll on to the next enemy.

## How they work together

1. Dig and Bury are both a wait, and digging shortens both.
2. Both end in a few Pokémon with high Atk, Shinies and Fossils.
3. High Atk wastes a lot of damage on small enemies. Quake puts it to use.

The price is time: while you wait, your field is weaker than everyone else's.

## Dig

**The original.** Lockbox is a Battlegrounds spell from [Season 14](https://hearthstone.wiki.gg/wiki/Patch_36.2.0.248348) (August 2026) that Pirates get. The card texts, from our own file (patch 37.2.2):

| Card | Text |
|---|---|
| Lockbox | Unplayable. In 5 turns, break this open and get a random Golden minion with a type! |
| Bilgewater Breakout (Tier 2, 3/2) | Battlecry: Get a Lockbox. If you already have one, it opens 1 turn sooner instead. |
| Locked-up Mutineer (Tier 3, 6/3) | Deathrattle: the same. |
| Enterprising Escapee (Tier 5, 7/5, legacy) | After you spend 5 Gold: the same. |

A Golden version of these cards makes it open 2 turns sooner. No source I found says which Tiers the Golden minion can come from.

> **Dig:** get a Dig Site. If you already have one, it opens 1 turn sooner instead.
>
> **Dig Site:** can't be played. In 5 turns, this opens and you get a random Shiny Ground Pokémon.

**Exact rules:**
1. **You have one Dig Site at most.** It takes up a bench slot. With a full bench and no Dig Site, a Dig does nothing.
2. **It counts down at the start of each of your turns.** When it reaches 0 it opens at once, on your turn too, and the Pokémon takes its slot. The next Dig starts a new one.
3. **The Pokémon** is a Shiny Ground Pokémon of your badge or lower. It is made fresh: it takes no copies from the pool, selling it returns none, and it gives no Present. Never an unearthed Fossil Pokémon.
4. **A Dig in a fight** counts. If that brings it to 0, it opens at the start of your next turn.
5. **A Shiny** makes it open 2 turns sooner, as in Battlegrounds. If you have none, it only gets you a Dig Site.
6. **It can't be discarded,** as a Boxed card can't, and Rosa's skill passes over it.

**How fast it is** (worked out, not played):

| Digs each turn | A Shiny every |
|---|---|
| 1 | 3 turns |
| 2 | 2 turns |
| 3 | 1.5 turns |
| 5 | 1 turn |

A Dig from a Debut costs about ₽2 (buy for ₽3, sell for ₽1), so a Shiny costs ₽6 to ₽10. Buying 3 copies costs ₽9, so 5 turns looks right. Battlegrounds has only a few Lockbox cards; if Ground gets more than about five, the countdown should be longer.

**Wording on cards:** *Debut: Dig.* · *Aftermath: Dig.* · *After you spend ₽5, Dig.*

## Bury

> **Bury (X):** use this on your turn to send this Pokémon underground. After X turns, it returns to your bench as its Fossil Pokémon.

**Example:** Kabuto has Bury (2). You bury it on turn 5 and it misses the fights of turns 5 and 6. At the start of turn 7, Kabutops is on your bench.

**Exact rules:**
1. **Each fossil has its own result,** printed on the card: Kabuto becomes Kabutops, never a random one.
2. **It's free, and you choose when.** It can't be used on the turn you play the Pokémon, so it has to stand in at least one fight. Otherwise the Fossil would cost ₽3 and nothing else.
3. **It leaves the field at once,** so its place is free. It takes no bench slot while underground, and several can be underground together.
4. **It keeps what it gained:** stats, keywords, Gems and merged cards, as in any evolution. A Shiny returns as a Shiny.
5. **It isn't sold, knocked out or discarded,** so no Runaway, Aftermath or Teleport.
6. **It returns at the start of your turn.** With a full bench it waits until there is room. Playing it triggers its Debut.
7. **It gives no Present.** 3 copies of the small fossil still work as for any Pokémon: its Fossil Pokémon or its Shiny, at once and with a Present. Bury is the cheaper, slower way, with one copy.
8. **Fossil Pokémon are never in the Mart, the pool or a Discover.** The small fossils are ordinary Mart cards.
9. **Each Dig also brings up the Pokémon that has been underground longest 1 turn sooner.** If that brings it to 0, it returns at once (after a fight, at the start of your next turn).
10. **If you are knocked out of the game,** its copies go back to the pool.

**X is 2 or 3:** more for a stronger Fossil Pokémon.

**The pairs, all unused:** Omanyte → Omastar, Kabuto → Kabutops, Lileep → Cradily, Anorith → Armaldo, Cranidos → Rampardos, Shieldon → Bastiodon, Tirtouga → Carracosta, Archen → Archeops, Amaura → Aurorus. Four or five are enough.

## Quake

**What was wrong with the first one** (half the Pokémon's Atk to an enemy, halved again at each step outward): it was free damage on top of an attack. I measured it this time. Bot fields fought each other about 2,000 times for each turn listed, with and without the effect on some of one side's Pokémon. The numbers are how many points the win rate goes up, from about 50%.

| On turn 8 / 11 / 14 | On 1 Pokémon | On 3 | On all 7 |
|---|---|---|---|
| First Quake, on each attack | +6 / +6 / +7 | +17 / +16 / +17 | +31 / +31 / +29 |
| *Spread, to compare* | +6 / +5 / +5 | +16 / +13 / +12 | +28 / +26 / +22 |
| **A. Rolling Quake** | +2 / +2 / +3 | +5 / +5 / +7 | +11 / +11 / +12 |
| **B. Shockwave** | +3 / +2 / +3 | +7 / +5 / +7 | +15 / +12 / +13 |
| **C. Shake** | +2 / +2 / +2 | +4 / +5 / +6 | +11 / +13 / +13 |

You were right. The first Quake was as strong as Spread or stronger, and Spread is rare: one Mart Pokémon has it. On the Pokémon with the most Atk it was worth +8 to +13, against +4 to +10 for Spread. On an Aftermath there it was worth +12 to +13. A keyword that several Ground Pokémon share has to be much weaker.

> **A. Rolling Quake (recommended).** *Quake: when this attacks and knocks out an enemy, the leftover damage rolls on to a Pokémon next to it, and on from there until it runs out.*
>
> **B. Shockwave.** *Quake: whenever this attacks, the Pokémon next to its target take a quarter of its Atk.*
>
> **C. Shake.** *Quake: whenever this attacks, its target and the Pokémon next to it lose a quarter of their Atk for this combat.*

**Why A:**
- It adds no free damage. It only uses what an attack would waste, so a field of big Pokémon hardly feels it and a field of small ones does.
- It grows with the Pokémon by itself, and it stays about as strong all game.
- It gives the high Atk from Shinies and Fossils a purpose. On the Pokémon with the most Atk it was worth +3 to +6.

B is simple but is a small Spread. C is the most different, but nothing in Dig or Bury helps it, and a lower number on an enemy is easy to miss.

**Exact rules for A:**
1. **Example:** 20 Atk against an enemy with 6 HP leaves 14. The next one has 9 HP, so it faints and 5 rolls on. The one after has 12 HP and is left with 7.
2. **Direction:** left or right at random, or the only side there is. It keeps going that way and stops at the end of the row.
3. **Taunt doesn't stop it. Stalwart does:** it blocks the hit, is used up, and the roll ends there.
4. **It is damage, not an attack:** nobody hits back, Resilient doesn't halve it, and Moxie, Zamazenta and Jasmine's Secrets don't react.
5. **It happens even if the attacker faints** in the same attack.
6. **Those it knocks out faint after the first one,** all together.
7. **A Shiny** doubles the leftover damage. On one Pokémon that was worth +2 to +4 instead of +2 to +3.

Kartana (Grass) already does a small version: its Moxie deals the excess damage to one neighbour, if it survives. Quake goes on past the first one.

## Choices to confirm

| # | Question | Recommended | The other way |
|---|---|---|---|
| 1 | Which Quake? | A, Rolling Quake | B or C |
| 2 | What does a Dig Site give? | A random Shiny **Ground** Pokémon | A Shiny of any type in the lobby, as Lockbox does |
| 3 | Does a Dig also speed up buried Pokémon? | Yes, so the two mechanics are one plan | No: simpler, and Bury is easier to balance |
| 4 | Can you Bury on the turn you play the Pokémon? | No, it has to stand in one fight first | Yes, with a higher X |

**Not measured yet:** Dig and Bury. They change your turns, so testing them needs the real cards and bots.

## Proposed but not chosen (user, 2026-12-23)

Terrain (places on the field that keep their power), Sandstorm, Spikes, Rage, Body Press and Settle. Their full text is in this file's git history. Rika's benched skill is still called *Sandstorm*, so it needs a new name or a new idea that fits Dig, Bury or Quake.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika needs a new skill and armor, plus a second Ground trainer ([roadmap.md](roadmap.md), 0.11).

## Next steps

1. The user confirms or corrects the rules above.
2. Draft the 21 card texts and the Fossil Pokémon.
3. Items, trainers and bot builds.
4. Code, once 0.10 is tuned.
