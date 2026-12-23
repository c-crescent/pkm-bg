# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Decided (user, 2026-12-23): Ground is built on Dig, Bury and Quake.** The exact rules below are proposals for the user to correct. The example effects only show the wording; they are not a card list. Numbers are placeholders.

**In short:** **Dig** finds treasures, a better one each time, and every fourth is a Fossil. **Bury** sends a Pokémon underground: it misses a fight, digs while it's away, and comes back to your bench so you can play it again. **Quake** hits one enemy and spreads outward, half as hard each step.

## How they work together

1. Burying a Pokémon digs up treasure.
2. Treasure gives Atk and HP, and Fossils give Pokémon you can't get any other way.
3. Quakes use the Atk you built up.
4. A Pokémon that comes back is played again, so its Debut happens again. That can be another Dig or another Bury.

That gives three builds to aim for: **digging** as often as you can for Fossils, **burying** Pokémon with strong Debuts (of any type), and a few high-Atk Pokémon that **quake**.

## Dig

> **Dig:** get the next treasure. Every fourth one is a Fossil, then it starts over.

| Dig | Treasure | What it does |
|---|---|---|
| 1st | Hard Stone | Give a Pokémon +2/+2. Improves by +2/+2 for each Fossil you've found this game. |
| 2nd | Star Piece | Gain ₽2. |
| 3rd | Rare Bone | Give your Ground Pokémon +1/+1. Improves by +1/+1 for each Fossil you've found this game. |
| 4th | Fossil | Discover a Fossil Pokémon. |

**Exact rules:**
1. **The order is fixed,** and you always see which treasure is next. Your place in it carries over from turn to turn, for the whole game.
2. **Treasures are free items, like Gems.** They go to your bench, take up a slot and stay until used. They count as items you use, but not as Mart items: the extra stats your Mart items give don't apply.
3. **With a full bench, a Dig does nothing** and you keep your place, so a Fossil is never lost.
4. **Digging in a fight** works. The treasure reaches your bench at once, and you use it next turn.
5. **"Found" counts when you Dig up the Fossil,** not when you open it. Hard Stone and Rare Bone look at the count when they are used.
6. **A Shiny Digs twice:** two treasures, two steps.
7. **Copying a treasure** (Rosa) doesn't move you forward.

**Fossil Pokémon** are a small group of their own, about six, that only come from Fossils:
- They are Rock Pokémon, so they count as Ground. Unused so far: Kabutops, Omastar, Aerodactyl, Cradily, Armaldo, Rampardos, Carracosta, Archeops and Aurorus.
- Like the Apple Dragons, they are never in the Mart or the pool, they sell for ₽1, and 3 of the same make a Shiny.
- Each arrives with +3/+3 for every Fossil you found before it, so late ones still matter.
- You open a Fossil like a Present: the 3 options are drawn when you play it.

**Wording on cards:** *Debut: Dig.* · *Aftermath: Dig.* · *After you Dig, give your Ground Pokémon +1 Atk.*

## Bury

> **Bury (n):** this Pokémon goes underground for n turns. You Dig at the start of each of them, and then it comes back to your bench.

**Example:** on turn 5 you Bury (1) a Pokémon. It misses turn 5's fight. At the start of turn 6 it is back on your bench and you Dig once. You play it again for free, and its Debut happens again.

**Exact rules:**
1. **Only from your field, and only on your turn.** You choose which Pokémon, unless the card buries itself. Any type can be buried, tokens too.
2. **It leaves the field at once,** so its place is free this turn. It doesn't use a bench slot, and any number can be underground.
3. **It keeps everything:** stats, keywords, Shiny, Gems, merged cards and Training progress. What only lasts until your next turn ends as usual.
4. **It isn't sold, discarded or knocked out,** so no Runaway, Teleport or Aftermath.
5. **While underground,** nothing can choose it, and it doesn't count toward a triple until it's back. Buffs that reach Pokémon "wherever they are" reach it too.
6. **Coming back is the first thing in your turn:** the Pokémon first, then the Dig. With a full bench it waits underground until there is room, without digging any more.
7. **It counts as a card added to your bench** (Mewtwo), and playing it counts as playing and summoning a Pokémon.
8. **A Shiny that buries** gives two Digs a turn instead of one. The turns stay the same.
9. **If you are knocked out of the game,** its copies go back to the pool.
10. **n is 1 or 2.** Missing a fight is the price, and a Pokémon only stays on the field about 3 turns anyway.

**Wording on cards:** *Activate (₽1): Bury (1) a friendly Pokémon.* · *Debut: Bury (2) another friendly Pokémon.* · *Rest: Bury (1) this.*

## Quake

> **Quake:** deal damage equal to half this Pokémon's Atk to an enemy, half of that to its neighbours, and so on outward.

**Example:** a Pokémon with 16 Atk quakes under the fourth of seven enemies.

| Enemy | 1st | 2nd | 3rd | **4th** | 5th | 6th | 7th |
|---|---|---|---|---|---|---|---|
| Damage | 1 | 2 | 4 | **8** | 4 | 2 | 1 |

**Exact rules:**
1. **Where it starts:** under a random enemy, ignoring Taunt. On a Charge, it starts under the enemy being attacked.
2. **Rounding:** the first hit is rounded up, the ones after it down. It stops at 0 or at the end of the row.
3. **The Atk is what it has at that moment,** with everything it gained in the fight.
4. **All hits land together,** then everyone at 0 HP faints together. The places don't shift in between.
5. **It is damage, not an attack:** nobody hits back, Resilient doesn't halve it, Toxic isn't used, and Moxie, Zamazenta and Jasmine's Secrets don't react to it.
6. **Stalwart blocks it** and is used up, even by 1 damage.
7. **On a Charge, the Quake comes before the attack.** If it knocks out the target, the attack is over and the attacker takes nothing back. Rayquaza works like this today.
8. **It never hurts your own side,** and does nothing outside a fight.
9. **A Shiny quakes twice.** The second starts somewhere new, or on a Charge under the same enemy if it is still there.

**Wording on cards:** *Charge: Quake.* · *Aftermath: Quake.*

**Why half the Atk and not a fixed number:** I tried both on the fields bots had in 24 games (0.10, Psychic bots untuned). Each figure is one Quake from a Pokémon with that turn's median Atk, against a field of 4 or more.

| Turn | A fixed Quake (8) removes | Half the Atk removes (about) |
|---|---|---|
| 8 | 30% of the field's HP | 11% (3 damage) |
| 10 | 17% | 15% (7 damage) |
| 12 | 10% | 15% (14 damage) |
| 14 | 5% | 15% (28 damage) |

A fixed Quake is far too strong early and useless late. Half the Atk stays about the same all game. The danger is a Pokémon with several times the usual Atk, so I'd **never put Quake on a Prankster**: it could empty a field before the first attack.

## Choices to confirm

| # | Question | Recommended | The other way |
|---|---|---|---|
| 1 | Are treasures fixed or random? | Fixed, so you can plan for the Fossil | A random one from a few per step: more variety, less planning |
| 2 | What does a Fossil give? | Its own group of Fossil Pokémon | Any Ground Pokémon from the pool: less work, less special |
| 3 | Where does a buried Pokémon return? | Your bench, so its Debut happens again | Its old place on the field: simpler, but no replay |
| 4 | Which Pokémon can be buried? | Any type, so Ground mixes with other types | Ground only: easier to balance |
| 5 | What sets a Quake's strength? | Half the Pokémon's Atk | A number on the card that grows during the game, as Gems do |

**To watch in testing:** burying the same strong Debut every turn (Regigigas gets a random Badge 5 Pokémon each time). Drasna already repeats a Debut every turn without losing the Pokémon, so it should be fine. If not, Ground only (choice 4) is the fix.

## Proposed but not chosen (user, 2026-12-23)

Terrain (places on the field that keep their power), Sandstorm, Spikes, Rage, Body Press and Settle. Their full text is in this file's git history. Rika's benched skill is still called *Sandstorm*, so it needs a new name or a new idea that fits Dig, Bury or Quake.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika needs a new skill and armor, plus a second Ground trainer ([roadmap.md](roadmap.md), 0.11).

## Next steps

1. The user confirms or corrects the rules above.
2. Draft the 21 card texts and the Fossil Pokémon, then choose the Pokémon.
3. Items, trainers and bot builds.
4. Code, once 0.10 is tuned.
