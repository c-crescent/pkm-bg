# Ground plan (0.11)

> **ON HOLD: do not code this before 0.10 (Psychic) is tuned** (user, 2026-12-23). Planning can go on.
>
> **Everything below is a proposal** (2026-12-23). The user picks the mechanics first; cards, Pokémon, items and trainers come after. The effects quoted here only show what a mechanic can do. They are not a card list, and their numbers are placeholders.

**In short:** no Battlegrounds tribe is left to copy, so Ground needs mechanics of its own. There are nine here: five that can carry a type and four smaller ones to go with them. The recommendation is **Terrain** (you build up the places on your field, not the Pokémon) with **Sandstorm** (a storm wears down everything that isn't Ground), and a little **Body Press**.

## What is still free

From reading every card's text and the combat code:

- **Places.** Cards care about neighbours and the left-most Pokémon, but no effect belongs to a place on the field.
- **Taking hits.** Only Zamazenta reacts to being attacked, and nothing reacts to surviving damage.
- **The other side of the field.** Almost every effect helps your own side. No Pokémon lowers an enemy's stats.
- **Patience.** Most builds want you to play and sell all the time. Only a few cards reward staying, such as Kecleon and Quaquaval.
- **HP.** It keeps a Pokémon alive, but it is never a weapon.

**How fights go today** (60 bot games, 0.10 with its Psychic bots untuned):

| Turn | Attacks in a fight, both sides together (median) | HP of a Pokémon (median) | HP, top tenth |
|---|---|---|---|
| 6 | 10 | 4 | 8 |
| 9 | 12 | 9 | 26 |
| 12 | 11 | 24 | 86 |
| 15 | 13 | 49 | 215 |

Three things follow:

1. **Fights are short.** With 7 against 7, most end before everyone has attacked once. Anything that waits for "each round" would hardly ever happen, so a clock has to count attacks.
2. **Small fixed damage stops mattering around turn 9.** Damage effects have to grow during the game, as Gems do.
3. **A Pokémon doesn't stay long:** around turn 10, over half of those on the field have been there 3 turns or less.

## Mechanics that can carry a type

### 1. Terrain: the place keeps the power

**Rule:** your field has 7 places, counted from the left. An effect can build up a place for the rest of the game, and whoever stands there when a fight starts has what the place gives. Sell the Pokémon and the ground stays.

- *Debut: this place gets +2/+2.*
- *Aftermath: this place gets +1/+1 for good.*
- *Rest: the places beside this get +1/+2.*
- *Runaway: move this place's Terrain one to the left.*
- *Your left-most place gives Stalwart.*
- *Whenever you build up a place, build up the opposite end too.*

**How it plays:** you choose between one huge place and seven good ones, and between attacking first (left) and being safe. You can swap Pokémon freely, because the investment isn't in them. It also helps Pokémon of other types, so Ground can be a small part of a mixed field.

**Builds:** one place stacked high; all seven built up evenly; a few Ground Pokémon preparing the field for another type.

**Watch out for:**
- Tyrunt and Dragonair keep what they gain in combat. Terrain must not count as a combat gain, or it would be added for good after every fight.
- Copies (Lyra, Escape Rope) and Baton Pass shouldn't carry it, since it belongs to the place.
- Pokémon summoned during a fight get nothing by default. A high-badge card could change that.

**Cost to build: high.** The field is centred and its cards shift as you play and sell, so the places have to become visible and fixed. The bots have to learn who stands where.

### 2. Sandstorm: a clock for the fight

**Rule:** *Sandstorm (n)*: after every 3 attacks in this fight, by either side, every Pokémon that isn't Ground takes n damage. Yours too. Several Sandstorms add up into one storm.

- *Prankster: Sandstorm (1).*
- *Debut: your Sandstorms deal 1 more damage for the rest of the game.*
- *Whenever the Sandstorm hits, give your Ground Pokémon +2/+2.*
- *Taunt. Has Resilient during a Sandstorm.*
- *Aftermath: the Sandstorm hits right away.*

**How it plays:** a typical fight gets about 4 gusts. You want walls that make it last, and a field that is mostly Ground. It breaks Stalwart and finishes Pokémon that came back with Sturdy.

**Builds:** long fights with a growing storm; Ground Pokémon that grow with every gust.

**Watch out for:** it is strong against Steel (Stalwart) and against small tokens (Bug, Dark), and does nothing to another Ground player. Whether that swings too far has to be tested.

**Cost to build: medium.** Combat already counts attacks and has effect damage. It needs a storm in the fight view. Rika's benched skill is already called *Sandstorm*, so the name fits her.

### 3. Dig: find something better each time

**Rule:** *Dig*: get a treasure. Each Dig goes one layer deeper (Pearl, then a Rare Bone, then a Star Piece), and the fourth finds a Fossil. Then you start again at the top. The idea is Hearthstone's [Excavate](https://hearthstone.wiki.gg/wiki/Excavate), which isn't in the Battlegrounds cards we have on file.

- *Debut: Dig.*
- *Aftermath: Dig.*
- *Whenever you Dig, give your Ground Pokémon +1/+1.*
- *Fossil: Discover a Rock Pokémon. It arrives with +4/+4.*
- *Your next Dig skips a layer.*

**How it plays:** the easiest to understand and the most Pokémon-like. You always know what the next Dig gives, so you can time the Fossil.

**Builds:** digging as often as possible; saving up Fossils for one big turn.

**Watch out for:** it's the least new. Water, Flying, Electric and Dragon already fill your hand with free cards, and this rewards playing and selling fast, as many builds do.

**Cost to build: low to medium.** It works like TMs and Gems.

### 4. Spikes: traps on the enemy's side

**Rule:** *Spikes (n)*: for this fight, each enemy takes n damage when it attacks, and when it is summoned.

- *Prankster: Spikes (1).*
- *Aftermath: Spikes (2).*
- *Your Spikes deal 1 more damage for the rest of the game.*
- *Whenever an enemy faints to your Spikes, this gains +2/+2 permanently.*

**How it plays:** like Sandstorm, but only the enemy is hurt and a mixed field costs you nothing.

**Builds:** stacked Spikes behind Taunt; growing from what the Spikes knock out.

**Watch out for:** in the games, Spikes hurt Pokémon that switch in. Hardly anything switches in here, so the attack part is my addition. It overlaps with Sandstorm, so I'd take one of the two. Jasmine already has a Secret called Toxic Spikes. It punishes Bug and Dark tokens the hardest.

**Cost to build: medium.**

### 5. Rage: stronger when hit

**Rule:** *Rage*: happens whenever this takes damage and survives. The name is already approved and unused; it used to mean only the first hit in a fight.

- *Rage: gain +3 Atk.*
- *Rage: give your other Ground Pokémon +1/+1 permanently (3 times per combat).*
- *Taunt. Rage: get a Gem.*
- *Prankster: deal 1 damage to your Pokémon.*

**How it plays:** you want big HP, Taunt and Resilient. Poké Doll and other HP items finally become a plan. In the bot games, Pokémon survive a hit about 9 times per fight from turn 11 on, counting both sides, so it would trigger often enough.

**Builds:** one giant wall that feeds the team; hurting your own Pokémon a little to start everything.

**Watch out for:** old Battlegrounds cards did this (Imp Gang Boss, Security Rover, Bristling Buffoon), so it is less our own. Stalwart works against it, since a blocked hit isn't damage. Permanent rewards need a limit per fight.

**Cost to build: low.**

## Smaller mechanics, to go with one of those

| Mechanic | Rule | Example | Goes with | Cost |
|---|---|---|---|---|
| **6. Quake (n)** | Hits a random enemy for n, its neighbours for half, theirs for half again, until nothing is left. | *Charge: Quake (4).* | Rage, Spikes | Low |
| **7. Body Press** | This attacks with its HP instead of its Atk. | *Taunt. Body Press.* | Terrain, Rage | Low. Every +1 HP counts twice, so few cards should have it |
| **8. Settle (n)** | Happens each time this has been on your field for n turns in a row. | *Settle (2): this place gets +4/+4.* | Terrain | Low. Only a fifth of the Pokémon on the field at turn 10 have been there 6 turns or more, so n should be 2 or 3 |
| **9. Bury (n)** | A Pokémon leaves your field for n turns and comes back stronger. | *Activate (₽1): Bury a friendly Pokémon for 2 turns. It returns with +8/+8.* | Dig | Low. Boxed cards already wait in the hand like this |

## Three ways to combine them

| | Mechanics | Feels like | New to the game | Cost | Main risk |
|---|---|---|---|---|---|
| **A (recommended)** | Terrain + Sandstorm, with Body Press on one or two cards | Owning the battlefield | Most | High | The field has to show its places clearly, on phones too |
| **B** | Dig + Bury | Digging up fossils | Some | Low to medium | Plays like the other types that fill your hand |
| **C** | Rage + Quake, with Body Press | A mountain that hits back | Some | Low | Close to old Battlegrounds cards |

**Why A:**
- Terrain is the only idea here that no other type comes near, and it fits the name Ground.
- The two halves cover both phases: Terrain is what you do on your turn, Sandstorm is what happens in the fight.
- They pull in different directions. Terrain likes a mixed field and Sandstorm wants a pure one, which gives at least three builds: one stacked place, all seven places, and the storm.

If the field work for A is too much, C is the cheapest that still feels different from the other types.

## Left out, and why

- **Lowering enemy stats** (Sand Attack, Mud-Slap): a fixed −2 Atk means nothing late, and the Intimidate keyword was already cut.
- **Hiding underground in combat** (can't be attacked until it attacks): this is Battlegrounds' Stealth, which the GDD leaves out.
- **Random strength** (Magnitude): it adds luck and no decision.
- **Immunity to Electric:** the game has no type chart.

## Already fixed for Ground

- Rock counts as Ground, and Diancie is its Badge 7 Pokémon ([badge7-plan.md](badge7-plan.md)).
- 21 cards on 2-3-4-5-4-3, full lines, under the cycle rule ([types-bg.md](types-bg.md)).
- Kept free by earlier types: Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads, Lunatone, Solrock, Claydol and Iron Boulder.
- Rika needs a new skill and armor, plus a second Ground trainer ([roadmap.md](roadmap.md), 0.11).

## Next steps

1. The user picks the mechanics (A, B, C or a mix).
2. Settle their exact rules and names.
3. Draft the 21 card texts, then the Pokémon.
4. Items, trainers and bot builds.
5. Code, once 0.10 is tuned.
