# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Decided (user, 2026-12-23):**
> - The first mechanic is **Excavate**. It works like Battlegrounds' Lockbox.
> - The second is **Dig (X)**, the Fossil mechanic. It happens when you buy the card.
> - **Quake is out.** The user will rethink it.
>
> Everything else here is a proposal. The example effects only show the wording; they are not a card list. Names and numbers are placeholders.

**In short:** Excavate counts down to a random Shiny. Dig turns a small fossil you buy into a strong Pokémon you can't get any other way, some turns later.

**Still missing:** both mechanics are about waiting on your turn. Nothing here happens in a fight yet. That was Quake's part.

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
> **Excavation Site:** can't be played. In 5 turns, this opens and you get a random Shiny Ground Pokémon.

**Exact rules:**
1. **You have one Excavation Site at most.** It takes up a bench slot. With a full bench and no Excavation Site, an Excavate does nothing.
2. **It counts down at the start of each of your turns.** When it reaches 0 it opens at once, on your turn too, and the Pokémon takes its slot. The next Excavate starts a new one.
3. **The Pokémon** is a Shiny Ground Pokémon of your badge or lower. It is made fresh: it takes no copies from the pool, selling it returns none, and it gives no Present. Never a Fossil Pokémon from Dig.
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

## Dig

> **Dig (X):** when you buy this, it goes underground. After X turns, it comes to your bench as its Fossil Pokémon.

**Example:** Kabuto has Dig (2). You buy it on turn 5 and it is gone at once. At the start of turn 7, Kabutops is on your bench.

**What the buy trigger changes:**
- **A bought fossil never reaches your bench or field.** Its own Atk, HP and text only matter for copies you get without buying.
- **You no longer miss a fight with it,** and it takes no place while you wait. The price is ₽3 now for a Pokémon later. That makes X, and how strong the Fossil Pokémon is, the only things that balance it.
- **3 bought copies never meet as Kabuto.** They come back as 3 Kabutops, which make a Shiny Kabutops.
- **There is no choice left after buying,** so it's simple for players and bots. The decision is whether you can spare ₽3 this turn.
- **It gets worse late,** when there may not be X turns left.

**Exact rules:**
1. **Only buying starts it.** Getting the card any other way (a Discover, "get a random Pokémon", Lure Ball, Mela) puts the small fossil on your bench as an ordinary Pokémon. You can play it, and 3 of them still make its Fossil Pokémon or its Shiny, with a Present.
2. **It is a normal buy** for everything that counts buys or ₽ spent: Munchlax, Tropius, Gardenia, Canari, Whitney, and Gloria's free one. The plain copy Whitney gets isn't bought, so it doesn't Dig.
3. **You can buy it with a full bench,** since it doesn't need a slot. Other Pokémon can't be bought then.
4. **Each fossil has its own result,** printed on the card, never a random one.
5. **It keeps what it had in the Mart:** the stats and keywords it was given there go to the Fossil Pokémon.
6. **Any number can be underground together.** Nothing can choose them there. They need a place on the screen where you can see each one and its turns left.
7. **It comes back at the start of your turn,** before anything else. With a full bench it waits until there is room. That is when it counts as a card added to your bench. Playing it triggers its Debut.
8. **It gives no Present** when it comes back.
9. **Fossil Pokémon are never in the Mart, the pool or a Discover.** The small fossils are ordinary Mart cards, and one is one copy from the pool. Selling the Fossil Pokémon, or being knocked out of the game, returns that copy.

**X is 2 or 3** as a first pass. It should be higher the stronger the Fossil Pokémon is.

**The pairs, all unused:** Omanyte → Omastar, Kabuto → Kabutops, Lileep → Cradily, Anorith → Armaldo, Cranidos → Rampardos, Shieldon → Bastiodon, Tirtouga → Carracosta, Archen → Archeops, Amaura → Aurorus. Four or five are enough.

## Choices to confirm

| # | Question | Recommended | The other way |
|---|---|---|---|
| 1 | What does an Excavation Site give? | A random Shiny **Ground** Pokémon | A Shiny of any type in the lobby, as Lockbox does |
| 2 | Does an Excavate also bring your longest-buried fossil up 1 turn sooner? | Yes, so the two mechanics are one plan. X then has to be on the high side | No: simpler, and Dig is easier to balance |
| 3 | What does a small fossil do if you didn't buy it? | It is an ordinary weak Pokémon (Dig rule 1) | It Digs as well, however you got it |

**Not measured yet:** both mechanics change your turns, so testing them needs the real cards and bots.

## Proposed but not chosen (user, 2026-12-23)

**Quake** (removed by the user, who will rethink it; the versions tried and their test results are in this file's git history).

Terrain (places on the field that keep their power), Sandstorm, Spikes, Rage, Body Press and Settle. Their full text is in this file's git history. Rika's benched skill is still called *Sandstorm*, so it needs a new name or a new idea that fits Excavate or Dig.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika needs a new skill and armor, plus a second Ground trainer ([roadmap.md](roadmap.md), 0.11).

## Next steps

1. The user confirms or corrects the rules above, and rethinks Quake.
2. Draft the 21 card texts and the Fossil Pokémon.
3. Items, trainers and bot builds.
4. Code, once 0.10 is tuned.
