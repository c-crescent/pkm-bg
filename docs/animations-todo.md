# Animations

What still has no animation, and which Runaway cards get one of their own.

The pieces to reuse, all in `src/ui/main.ts`: emblem glow (`light`), stat bumps (`noticeStats`), card flights (`fly`), arrivals (`noticeArrivals`), the Poké Ball (`sendOuts`), the combat faint and damage numbers (`fainting`, `splats`), keyword edges (`turns`), a shot at a single target (`shoot`, `struck`), a discarded card coming apart (`noteDiscard`), and a trainer skill's beat (`onPassive`).

**No effect of its own** (user, 2026-12-19): a card that makes other effects trigger again (Terapagos, Castform, Ditto, Oranguru, Kyogre, Toxicroak, Arceus) gets no effect and no bolt; what it repeats is what shows.

## One look for each moment

A player should know what happened from the shape and the motion, before reading anything and without the color. A new animation takes a shape that isn't in this table. Rays with rings belong to evolutions alone.

| Moment | Its shape | Its motion |
|---|---|---|
| Evolution | Rays, two rings and sparks, with the name | The copies spin together and burst |
| Debut | A Poké Ball, and a ring for each time it triggers | The ball opens |
| Summon | Puffs of dust | Hops out of its summoner and lands |
| Sturdy | Violet spirit flames | Rises where it fell |
| Training complete | A dial around the counter | The dial closes |
| Shiny | Four-pointed stars | The old colors go white, stars ring out |
| Choose One | A seam of light, an orange and a blue light | The card parts to both sides |
| Discover from a Present or item | Blank cards | Thrown up and out |
| Skill opens | A padlock | Springs open and drops |
| Passive at work | A ring in the shape of the tile | Beats once |
| Toxic | Violet bubbles on the one that faints | Bubble up |
| Stalwart | A golden bubble | Bursts into drops |
| Resilient | Stone plates | Close around the card |
| Spread | Three claw marks | Rake across |
| Shot at a single target | An X in the source's type color | Flies in, knocks back |
| Damage | An orange burst with the number | Pops |
| Atk, HP and armor up | Spikes, heart rings, a blue disc | Spin or spread behind the badge |
| Incinerate | A jagged edge of fire and embers | Climbs the card |
| Discard | Shards | The card comes apart |
| Bolt, glove, skull and flask emblems | The emblem itself, in its own color | Flickers, punches, floats off, shakes |

## To do

Nothing right now.

## Runaway: which cards get their own effect

The user decides this for each card (2026-12-19). Whenever a Runaway effect is added, add a row and ask. An effect is subtle and made for that card; the sold card does not stay on the field.

| Card | Runaway | Already shows | Own effect? |
|---|---|---|---|
| Kecleon | Discover a Pokémon, better each turn | The Discover opens | No |
| Deerling (Summer Form) | Your Pokémon get Atk, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of leaves |
| Deerling (Winter Form) | Your Pokémon get HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of snow |
| Sawsbuck | Your Pokémon get Atk and HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of both |
| Sunflora | Get a Sunkern | The Sunkern arrives in the hand | No |
| Celebi | Discover a Grass Pokémon with Celebi's stats | The Discover opens | No: the changed stats show in color on the options |
| Squawkabilly | Refresh the Mart with Flying Pokémon, then take a random one | The Mart refreshes and the Pokémon arrives in the hand | No |
| Tadbulb (0.5; Shoalfin Mystic) | Your Mart items give an extra +1/+1 for the rest of the game | Nothing else | Yes, short (user, 2026-12-20): it pops like a bubble where it was sold, and a small spark runs to each item in the Mart (`noteBubble`). With no item in the Mart it only pops; with reduced motion nothing plays |
| Pichu (0.5; Tad) | Get a random Electric Pokémon | The Pokémon arrives in the hand | No (user, 2026-12-20) |
| Abra (0.10; Zoatroid) | Get an Unown | The Unown arrives in the hand | No (user, 2026-12-23) |
| Girafarig (0.10; Wandering Willbreaker) | Get 2 linked Mart items | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
| Farigiraf (0.10; Faceless Operative) | Get 2 linked Psychic Pokémon | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
