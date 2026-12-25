# Plan: a smarter Normal AI

Started 2026-12-18. **Built, and current as of 0.11.1** (2026-12-25), against a baseline frozen on 2026-12-18. The passes and build reviews below have the latest results. It started because the AI played every trainer the same way, so trainer placements mostly measured how well the AI happened to fit each one.

## Decisions (user, 2026-12-18)

1. **Briar** may simulate the fight she bets on, using both players' fields.
2. **Builds, not a fixed type:** each build has a set of core cards. The AI doesn't commit to its trainer's type up front. Once it has found a build's core cards, it commits to that build. Most types have 2 builds; the user lists them, one type at a time, starting with Fire.
   **Before it has a build, the AI plays for tempo:** it buys the cards that give the most stats for the ₽, and it is willing to roll past, or sell, cards that don't help.
   **Leaning and pivoting:** most builds have core cards from Badge 5, so the AI doesn't wait for a full build to act on it. It plays toward the build it is furthest along, so those cards score higher, but it pivots if it finds all the core cards of another build. An earlier stage counts toward its line (Darumaka toward Darmanitan).
   **Copies of core cards:** many builds want several copies of a core card on the field (several Suicune or Wishiwashi). The AI values a second copy of a core card instead of treating it as a duplicate, and it is happy to triple: a third copy of a final becomes a Shiny, which doubles its numbers.
3. **Measuring:** with the bot lab ([lab.md](lab.md)), up to 10 minutes a test without asking (user, 2026-12-24; before that, `ai-duel` at about 200 games per comparison). Other AI games (`npm run sim`, `npm run balance`, `AI_GAMES=1`) still need the user's OK.
4. This file tracks the work.

## Builds

"Line" means earlier stages count toward the core card. Helpers aren't needed for the build, but the AI values them once it leans toward it.

### Fire (locked 2026-12-18)

**Blast Fire**
- **Core:** Volcarona (Larvesta line), Blacephalon, Darmanitan (Darumaka line).
- **Helpers:** Ditto (the strongest: Aftermath again). More Fire bodies dealing damage: Houndour/Houndoom, Charmander, Vulpix. More Aftermath: Pyroar, Type: Null (Stalwart on Volcarona or Darmanitan). Finding pieces: Dusk Ball, Torkoal, Scope Lens, Cyclizar. Keeping Volcarona alive: Taunt in front (Blacephalon, Larvesta, Pyroar), or Stalwart (Type: Null, Protect from Cloyster).
- Volcarona's +2/+1 keeps your non-Fire Pokémon alive through Blacephalon's 2 damage, so they don't need selling.

**Self-burn**
- **Core:** a negator (Vulpix or Ninetales, either one), Charizard (Charmander line), and at least one Incinerate card: Litleo, Numel, Heatmor, Scovillain, Larvesta, Ho-Oh or Lava Cookie.
- **Helpers:** Charmeleon (core until 2026-12-22, user: it is Charizard's own line). Recoil made free: Camerupt (grows on Recoil even when it's undone), Charmander, Torkoal, Volcanion, Explorer Kit. Cheap items to set off Charizard (see below). Items give more: Reshiram, Golduck, Farfetch'd, Rotom. Repeats: Castform (Heatmor, Scovillain), Terapagos (Litleo, Numel).

**Mart buff**
- **Core:** Oricorio, then Larvesta or Ho-Oh, then the other (user, 2026-12-22; before that Ho-Oh and Oricorio).
- **Helpers:** Oranguru first: the build works without it, but it is worth more than a second Ho-Oh (user, 2026-12-22). Pyroar (its Honeys). Cards to use on Oricorio. Lasting Mart buffs: Honey, Reshiram and Golduck (their item bonus grows every Honey), Jungle Healing, Pokéblock or Nature Power aimed at a Fire Pokémon, Zarude. More Incinerate: Litleo, Numel, Heatmor, Scovillain, Lava Cookie. Cheap items to set off Ho-Oh (see below), plus Poké Radar (its free rerolls also feed Jungle Healing). Repeats: Ditto (Pyroar), Castform (Rest Incinerates). Weaker: Grass Mart buffs (Capsakid, Indeedee, Miracle Seed, Lilligant), which only grow Grass Pokémon.

**Cheap items** (for Charizard and Ho-Oh):
- Low price: Potion, X Attack, Poffin, Poké Doll, Poké Toy.
- Pay for themselves, so they count as cheap: Pearl, Relic Coin, Pay Day, Explorer Kit, Coin Case.
- Pokémon and cards that hand you items: Shellder (Pearl), Snorlax (2 Poké Dolls), Dire Hit (3 X Attacks), Pyroar (Honey), Darkrai (Spell Tag), Tauros, Mystery Gift, and the TMs of Meowth and Delibird.

**Oricorio** (2026-12-19): while one is on the field, the AI uses its Mart items, TMs and Gems on it, a Shiny one first. Exceptions: Baton Pass and Rare Candy, which would take it off the field, and Gems when Lucario is there to pass them on. Items with a target are worth more to buy, and it values Oricorio more with cards to use on it, TMs that come every turn, and an Oranguru it already has.

Larvesta, Ho-Oh and the Incinerate cards fit both self-burn and Mart buff, so the AI can lean toward both until one completes.

### Water (2026-12-18)

All Water play spams TMs, whatever the build: the AI uses every TM each turn and values the lines that give them (below).

**In-combat buffs**
- **Core:** Kyogre, then Tapu Fini or Greninja, then the other (user, 2026-12-22; before that all three were needed). A second Greninja is the biggest late boost.
- **Cycles:** Frogadier. Its TM comes when it is played, and every Echoed Voice used improves the later ones for the game. Wailmer (a helper) keeps the first TM of each turn.
- **Helpers:** Brine from Croconaw (Double Hit on a Water Pokémon: on Tapu Fini, two Muddy Waters an attack; on any Water attacker, more Echoed Voice from Greninja). Aqua Ring from Alomomola (Sturdy on a Water Pokémon: Tapu Fini's Aftermath fires twice). Protect (Cloyster, Stalwart). Withdraw (Froakie) or Cloyster's Taunt to protect Tapu Fini. Ditto (Tapu Fini's Aftermath), Terapagos (its Debut). Frogadier (Echoed Voice improve).
- Kyogre repeats Tapu Fini's Muddy Water in combat (fixed 2026-12-18), as well as Echoed Voice and Quaxwell's random TM.

**Suicune**
- **Core:** Suicune, then Quaquaval, then a second Suicune; it runs on the first alone (user, 2026-12-22). It needs many Water Pokémon played, far more bodies than Wishiwashi.
- **Bodies:** Aqua Step from Quaquaval (a random Water Pokémon, climbing a badge each turn); cheap Water Pokémon to play and sell (Froakie, Totodile, Quaxly, Shellder); finding Water (Scope Lens, Friend Ball, Poké Flute on a Water Pokémon, Nessa's skill).
- **Economy, mostly off-type,** to pay for the bodies:
  - Cycling: buy cheap Pokémon, play them, sell them for ₽1. Lusamine's skill adds ₽1 a sale.
  - Terapagos doubles Debuts that pay: Shellder (2 Pearls), Snorlax (4 Poké Dolls), Tauros, Riolu (Gems count as used), Petilil (free rerolls). Premier Ball Discovers a Debut Pokémon.
  - TMs that pay: Psyduck (₽1), Delibird (a Mart item), Meowth (Discover a Mart item).
  - Economy items: Pearl, Relic Coin, Pay Day, Explorer Kit, Coin Case.
- Every item (Mart, TM or Gem) used from the hand raises the "used" count that grows Suicune's gain.

**Wishiwashi**
- **Core:** Wishiwashi, then Ditto, then a second Wishiwashi; it runs on the first with 3 other Water Pokémon (user, 2026-12-22).
- **Helpers:** the same "used" count engine as Suicune. Aqua Ring from Alomomola (Sturdy: the Aftermath fires twice, four times with Ditto). Withdraw from Froakie (Taunt, so it dies early and the survivors get the buff). Dusk Ball (Discover an Aftermath Pokémon).
- Suicune and Wishiwashi are separate builds, but they can share a field when it has room.

**TM lines (any Water board):**
- Froakie → Frogadier → Greninja: a TM at every stage; Echoed Voice improve.
- Totodile → Croconaw → Feraligatr: TMs; Feraligatr gives +2/+2 for each card used on a friendly Pokémon.
- Quaxly → Quaxwell → Quaquaval: Work Up (Quaxly) grows with the "used" count, Quaxwell gets a random TM in combat, Quaquaval gets Water Pokémon.
- Wailmer → Wailord: keep, or copy, a TM used on it. Only TMs with a target: Make It Rain, Bestow, Rain Dance and Thief can't be copied.
- Shellder → Cloyster: Pearl, then Stalwart.
- Single cards: Psyduck, Alomomola, Golduck, Delibird. Off-type: Meowth, Oranguru (cards used on a friendly Pokémon trigger twice).

### Grass (2026-12-18)

Maractus is kept on the field for its Rest (a random Grass Pokémon every 2 turns), like any body. Tropius's Activate (₽1) is used before a buy that leaves ₽1 spare, so it gains the stats of that Pokémon; it is never used after the buying is done.

**Bucks** (user, 2026-12-22)
- **Start very early or not at all:** by turn 6, with Grass in, on several cheap Stalwart Pokémon: 3 of them, or 2 with a Deerling or Sawsbuck found (or sold already).
- **Core:** the cheap Stalwart Pokémon: Minior, Dratini, Bagon (at 6 Atk), Shelgon, Dragonair, and Type: Null, which gives it. Deerling and Sawsbuck are cycled, never kept.
- **How it plays:** stay on Badge 2, rerolling for Deerling and selling each one with 3 others on the field; from turn 8, level again for Sawsbuck and better Pokémon. It is strong early, not late, so any other finished build takes over.
- **Helpers:** Ivysaur (+4/+4 per Grass sold), but never level for it. Weather Ball (both Deerling for ₽4), Dragon Fang and Metal Coat (Stalwart), Poké Flute or Friend Ball. Free rerolls: Petilil, Poké Radar, Hawlucha, Charmeleon. Lusamine's skill.

**Surge**
- **Core:** Venusaur (Bulbasaur line), alone, and then a second one. It is finished with 4 other Grass Pokémon, since Venusaur buffs nothing else (user, 2026-12-22).
- **How it plays:** every Grass Pokémon played gives your Grass Pokémon +2/+3, so the AI plays as many Grass Pokémon as it can afford.
- **Helpers:** Tapu Bulu (grows with every 3 Grass played); cheap or free Grass plays: Celebi (sell it to Discover a Grass Pokémon with its stats), Comfey and Ferrothorn (a random Grass Pokémon), Sunflora (a Sunkern), Weather Ball (two Deerling). Terapagos (Comfey twice). Ivysaur, Bulbasaur, Ogerpon (triples with any Grass Pokémon). Off-type: Erika's and Gardenia's skills.

**Shop buff**
- **Core:** Indeedee or Lilligant (Petilil line), then Tapu Bulu or Tropius, then the other of the first two (user, 2026-12-22; before that Tapu Bulu and Lilligant).
- **How it plays:** grow the Mart's Grass Pokémon, then take the growth: Tapu Bulu takes the top Mart Pokémon's stats after every 3 Grass plays, and buying a buffed Pokémon takes it too.
- **Magnet Pull is very good here:** a buffed Ferroseed (onto Grass or Steel) or Dhelmise (onto Steel or Dark) merges its stats onto a Pokémon on the field without taking a slot.
- **Helpers:** Grass Mart buffs (Capsakid, Lilligant). Other Mart buffs: Miracle Seed, Honey, Oricorio, Jungle Healing, Zarude, Pokéblock or Nature Power on a Grass Pokémon. Taking the Mart's stats: Big Root, Scovillain. Keeping Grass in the Mart: Poké Flute on a Grass Pokémon. Cheap items for Lilligant (as Fire). Free rerolls, which also feed Jungle Healing: Petilil, Poké Radar.

### Fighting (2026-12-18)

Fighting relies on Gem scaling. Every Fighting board values what raises the Gem bonus: Timburr (+1 HP), Mankey (+1/+1, or 4 Gems), Croagunk (+1 Atk on Aftermath), Conkeldurr (+1/+1 on each Charge), Buzzwole (Debut and Aftermath), Passimian (a Gem Day each Rest).

**Combat Gem scaling**
- **Core:** Toxicroak (Croagunk line), Okidogi, Annihilape (Mankey line). **Each combo counts on its own:** Okidogi, then Toxicroak, Kyogre or Ditto (user, 2026-12-22; before that Toxicroak and Okidogi), or Annihilape and 3 Pokémon with Charge, then Toxicroak, Kyogre or a second Annihilape (user, 2026-12-22).
- **How it plays:** use Gems in combat, where Toxicroak doubles them (Primeape's permanent Gems are doubled only for the combat).
- **Helpers:** Charge Pokémon for Annihilape: Machamp (Double Hit, so twice an attack) and the Machop line, Gurdurr, Conkeldurr, Primeape, Marshadow; off-type Tapu Fini, Yveltal, Quaxwell. More combat Gems: Machamp's Charge, Mienshao. Repeats: Ditto (Okidogi), Kyogre (every combat Gem). Protection: Lucario's Stalwart, Taunt in front (Miltank, Mienfoo tokens).

**Out-of-combat**
- **Core:** Lucario (Riolu line), then Oranguru (Badge 6, the Balinda card: each Gem from the hand triggers twice), Miltank or Feraligatr (user, 2026-12-22; before that several Lucario and Oranguru).
- **How it plays:** generate Gems and use them on Lucario, which passes each one on to another Pokémon.
- **Helpers:** Iron Hands (₽2 once a turn when a Gem lands on it). Gem generation: Riolu, Hawlucha, Mankey, Machoke, Miltank, Gurdurr, Maylene's skill. Several Gems at once: Virizion, Expert Belt. Repeats: Terapagos (Riolu, Virizion, Timburr). Off-type: Feraligatr (+2/+2 per Gem from the hand). Economy: Throh.

### Dark (2026-12-18)

**Knock-outs outside combat hit only Sturdy Pokémon** (user, 2026-12-18): anything else is gone for good. Built: Spiritomb and Spinda wait in the hand until a Sturdy Dark Pokémon is on the field (or no other Dark Pokémon is), Agatha's skill picks only a Sturdy one, and a Spell Tag find waits until next turn unless it has Sturdy.

**Overflow**
- **Core:** Spectrier, Ditto and Ninjask, with one dedicated summoner, best Houndoom (user, 2026-12-22; before that Spectrier, Ditto and summon cards).
- **How it plays:** keep the field full. Every summon that finds no room gives your Pokémon +3/+2 for good (Spectrier), so the AI fills all 7 slots and values Aftermath that summons several Pokémon.
- **Summon cards:** Houndour (2 Zubat) and Houndoom (3 Zubat), Houndstone (a Greavard), Hoopa and Aegislash (Alolan Rattata); off-type Mienshao (2 Mienfoo); Zinnia's skill.
- **Helpers:** Doublade (+12/+12 to the Pokémon with the most HP per overflow). Accelgor triggers the summoner once more. Sturdy goes on the summoner (Karen's skill, Aqua Ring).

**Attack scaling**
- **Core:** Absol, plus any card that scales Dark Atk: Murkrow and Honchkrow (Murkrow line).
- **How it plays:** raise every Dark Pokémon's Atk for the rest of the game, wherever it is. Dark Pokémon have little HP, so the Atk needs **many bodies**: the build also wants summons (Houndour and Houndoom's Zubat, Houndstone's Greavard, Hoopa's Alolan Rattata), which are Dark and carry the Atk.
- **Ditto is still its scaling:** Absol's Aftermath twice.
- **Spinda needs no Sturdy on an Absol** (user, 2026-12-22): it hands a plain Absol back. Only while the Atk gained beats what that Absol has grown.
- **Absol's +6** (knocked out outside combat) otherwise only with Sturdy: Spiritomb, Spinda or Agatha's skill on a Sturdy Absol, or a Spell Tag Absol with Sturdy.
- **Helpers:** Yveltal (strong: its Charge gives 4 friends its Atk). Honchkrow wants Aftermath Pokémon knocked out: Houndour, Honedge, Haunter. Gengar (Sturdy comebacks give the right-most Dark Pokémon Atk). Rotom (Mart items +1 Atk). Atk items: X Attack, Dire Hit, Thick Club (double the left-most Atk; Yveltal on the left).

**Eternal**
- **Core:** Alolan Rattata (many) and Hoopa (user, 2026-12-22; before that Aegislash too, now a helper).
- **How it plays:** each Alolan Rattata knocked out gives every Rattata +4/+2 for the rest of the game, wherever it is, so the AI plays many Rattata and summons more.
- **Helpers:** Ditto (Hoopa's Aftermath twice). Rattata are knocked out in combat, not outside it: none has Sturdy, so a knock-out outside combat would lose it. Sturdy on Hoopa: Haunter, Karen's skill. Doublade and Spectrier when the field is full.

### Flying (2026-12-19)

**Feathers** (user: flexible, any 2 generators with any 2 payoffs, though higher-badge ones are often better)
- **Core:** 2 different generators (Corviknight, Braviary, Drifblim, Bombirdier) and 2 different payoffs (Noibat, Noivern, Pelipper, Tornadus). A second copy of the same card fills no slot.
- **Commits at 2 generators and 1 payoff** (user, 2026-12-19). The second payoff stays worth finding after that.
- **How it plays** (user): spend ₽ to make ₽. Cycling cards is extremely important. Altaria played at the end of the turn buffs the field a lot. Tornadus isn't held back (user, 2026-12-19): it pays off on every gain, so it is played at once. Bombirdier is a generator mostly with Terapagos, which repeats its Debut (Drampa's effect until 0.7).
- **In the AI:** Swablu sells for what it cost, so it goes through the cycle slot. Corvisquire's Activate is used every turn. Altaria waits in the hand until the ₽ is spent, since its HP grows with it.
- **Helpers:** Terapagos (Bombirdier, Altaria), Altaria, Flamigo, Squawkabilly, Rufflet, Cramorant, Corvisquire, Rookidee, Swablu, the 5 Feathers and the cheap items. Corviknight makes each Feather worth double.
- **Econ engine** (user): other builds very often run just 2 generators, usually from Corviknight, Braviary and Drifblim, to pay for better cards. The AI finds these three worth having in any other build too, and more once the AI has one of the others.

**Measured** (`ai-duel`, 200 games a run, 2026-12-19, before Squawkabilly and Flamigo changed places):

| | Average place, seeds 1–100 / 101–200 | Wins (of 200) | Ended committed to Flying (of 800) | Their average place | Ended on Flying, committed or leaning | Their average place |
|---|---|---|---|---|---|---|
| Commit at 2 generators + 2 payoffs | 3.57 / 3.51 | 181 / 183 | 5 / 4 | 1.80 / 2.25 | 104 / 108 | 3.31 / 3.19 |
| Commit at 2 generators + 1 payoff (as built) | 3.58 / 3.53 | 176 / 177 | 24 / 18 | 1.96 / 2.44 | 130 / 142 | 3.21 / 3.20 |

**Result:** the AI commits to Flying about 5 times as often and ends on it more, with no measurable change in its average placement. Committed fields place well partly because strong games are the ones that find the pieces.

### Electric (2026-12-20)

The user's three builds. The AI commits to each at the slots listed; more cards are helpers.

**Hand buffing and summoning** (`handbuff`)
- **Core:** a summoner (Luxio or Pincurchin), a reader (Xurkitree or Luxray) and a buff (Raikou, Flaaffy or Tapu Koko). It commits at all three (user, 2026-12-22; it was the first two), so it keeps looking for the buff. Luxio and Pincurchin are `many` cards: each summons its own Pokémon from the hand.
- **When it starts** (user, 2026-12-22): on a reader, two Luxio, or a summoner and a buff (`start`). One summoner alone doesn't start it.
- **Targets before summoners** (user, 2026-12-22): a Luxio or Pincurchin is bought only when the hand has an Electric Pokémon for each summoner already there and one more for it. The third copy of a triple is exempt: it adds no summoner. This holds in every build. The AI keeps one target in the hand for each summoner, buys one it lacks first, and holds Shinx for the first summoner while it leans toward this build.
- **Raikou, again every turn** (user, 2026-12-22): Audino or Electivire stays while Raikou is on the field, and Raikou waits in the hand until there is another Pokémon there to buff (unless the field is thin).
- **Luxray by a triple** (user, 2026-12-22): Luxio is collected from its first copy on (`triple`): bought like a missing core piece, and hunted with rerolls. A Luxio on hand also means the bot doesn't level just for the reader.
- **How it plays:** the hand is part of the field. The AI keeps Shinx (it summons a copy of itself each combat) and Tapu Koko (it grows in the hand) there, and keeps big Pokémon (Atk + HP of 14 or more) as spares for the readers instead of cycling them or putting them in the slot, but never one that works from the field (Luxio, Pincurchin, Xurkitree, Luxray, Electivire, Audino). This starts when the build leans, or when a Luxio, Pincurchin, Xurkitree or Luxray is on the field.
- **It never deadlocks:** at most 4 Pokémon are kept, nothing is kept once the hand is within 2 cards of full, and a field of fewer than 5 Pokémon is filled from the hand first (the best kept ones are played).
- **A free slot:** a Shinx in the hand (or a Luxio with an Electric Pokémon to summon) leaves slot 7 empty in combat when its body is worth at least the best other spare in the hand. A cycled card still in the slot is sold before combat for it.
- **Helpers:** Raikou, Flaaffy (the AI uses items on it while the hand holds a Pokémon), Electivire, Boltund, Pichu, Cell Battery, Electric Memory, Audino, cheap items.

**End-of-turn Debuts** (`debuts`)
- **Core:** Raichu, and Electivire or Audino to repeat it (user, 2026-12-23; it was Electivire, Raichu and a third Debut). It starts on Raichu. Once it runs, it wants a second Raichu, Electivire, Terapagos, and Castform beside Electivire.
- **Field order:** Electivire's two neighbours are the two Debuts worth most to repeat (Raichu counts every other Pokémon and keyword on the field, Raikou the hand and the Mart items used, Boltund a Discover, then Elekid, Pikachu, Morpeko, Yamper, Mareep). They sit ahead of the plain Pokémon; Taunt stays last.
- **Audino** is activated at the end of the turn, on the same ranking, and its Discover or hand choice is answered like any other.
- **Helpers:** Electabuzz, and any Pokémon with a keyword the field lacks: worth 5 for each time Raichu's Debut is triggered a turn, up to 15 (`keywordValue`). Poké Doll, Poké Toy and Assault Vest count the same while nothing has Taunt. Mareep, Yamper, Pikachu and the other Debuts are cycled, not kept. Raichu is played last.

**APM cycling** (`apm`)
- **Core:** Bellibolt (an item for every 3 Pokémon played) and Ampharos (+4/+4 to every Electric Pokémon for each card of Badge 3 or lower played), with 4 other Electric Pokémon. Reviewed 2026-12-23 (Build review: `apm`).
- **How it plays:** the existing cycle slot. With an Ampharos on the field a cheap card (Badge 3 or lower) is worth cycling for the growth it gives each Electric Pokémon. Pichu (a free Electric Pokémon) and Tadbulb (better Mart items) are cycle cards, and sell fodder once played on any Electric board.
- **Helpers:** Tadbulb, Pichu, Boltund, Mareep, Flaaffy, Elekid, Yamper, Morpeko, Pikachu, Tapu Koko, Pincurchin, Electabuzz, Terapagos, the cheap items.

**Timing** (all three)
- **Raikou** waits for the end of the turn, and the Mart items in the hand are used before it: each one adds +4/+4. Items are worth a little more with a Raikou waiting.
- **Tapu Koko** is played after the other Electric Pokémon (each one played gives it +6/+6), and played Electric cards that would be cycled are worth more while it is in the hand.

**Trainers**
- **Iono** uses *Electric Streamer* at the start of the turn (₽0) on the worst Pokémon in the Mart, when it scores below the 60th percentile of the Electric Pokémon of its badge; it picks the Discover by the usual score. A Mart it likes is left alone.
- **Elesa:** the sale that completes her counter (the 5th) is worth a free Electric Pokémon. Cheap cards (Badge 2 or lower) are cycled to complete it, a Pokémon is replaced with no margin when it does, and each other sale counts a little more.

**Measured** (`npm run ai-duel -- 100 1 --builds`, 200 games, seeds 1–100, 2026-12-20): the new AI places 3.51 against the baseline's 5.49 (188 wins of 200), and every trainer places better, Elesa (−2.11) and Iono (−1.74) included. ₽ left on turns 11–14: 0.73; hand at the end of a turn: 1.0. At the end of the game the AI sat on `handbuff` committed in 74 games (3.27 average place) and leaning in 121 (4.92), `apm` 3 and 16, `debuts` 1 and 8. "Leaning" is any progress at all (one Shinx is enough), so those are mostly weak starts, not a measure of the build. A second run after Tapu Koko and big Pokémon stopped being held in a hand nothing reads: 3.51 against 5.49, the same.

**With the 0.5 neutral trainers** (`npm run ai-duel -- 100 1`, 200 games, 2026-12-20, after the Minior, Psyduck and Golduck swap): 3.49 against 5.51 (172 wins of 200). Ariana takes the Mart once the cards that fit on her bench would cost more than the skill (3.63), Gwynn refreshes when nothing is left to buy and she still has ₽ (3.08), and Rosa holds her leftmost Pokémon on the turn it will be copied, once she has 5 on the field (3.86).

**Ariana keeps what she takes** (2026-12-21). Rocket Rouse used to fire whenever the Mart's prices passed its cost, which on a Badge 2–3 Mart is nearly every turn: in 23 games she used it on turn 5 every time and almost every turn from turn 7, mostly for ₽10, and most Pokémon she took were played and sold for ₽1 the same turn. Now a Rouse must be worth its cost in what she keeps: a Pokémon counts at its price when it fills a free slot or beats the field's weakest, at twice its price when it scores 24+ (a build piece or a triple's third copy), and at ₽1 otherwise; items count when worth buying. Otherwise she waits, so it gets cheaper and the Mart bigger. `ai-duel`, Ariana's games with the new AI: seeds 1–300, 74 games, 2.88 (before 3.53); seeds 301–600, 77 games, 3.34 (before 4.17). Overall within noise (3.51, 3.56). She waits about 3 times as often as before (220 turns against 73 in seeds 1–300). Build pieces at 3× measured the same as 2× (2.89), at 1× worse (3.22). Also asking for ₽3 or ₽6 more while below Badge 4 measured worse (3.04, 3.16).

### Bug (2026-12-20, first pass)

Three builds written with the cards (0.6). No balance run yet.

**Aftermaths** (`aftermath`)
- **Core:** Vikavolt (+6/+6 to every Bug for the rest of the game), then two of Ninjask, Accelgor and Ditto, which trigger it again. It runs on Vikavolt with 3 other Bugs (reviewed 2026-12-23, below).
- **Helpers:** Beedrill, Vespiquen, Centiskorch, Rabsca, Kakuna, Golisopod, Heracross, Slither Wing, Wimpod.

**Items on Slither Wing** (`slitherwing`)
- **Core** (2026-12-23): Slither Wing (each item used on it: +3/+3 to every Bug for the rest of the game), then a Bug that brings bodies (Beedrill, Vespiquen, Rabsca or Centiskorch). It starts on Slither Wing with 2 other Bugs, and runs with 3.
- **How it plays:** every Mart item, TM and Gem that can go on Slither Wing does, except Baton Pass and Rare Candy, which sell or evolve their target. Such an item is worth 3 more for each Bug on the field (doubled for a Shiny Slither Wing and with Oranguru); Dire Hit counts three times. With 6 Pokémon out, it rerolls past other items, and past Pokémon that neither give cards to use nor bring bodies (small Bugs and cycle cards such as Kecleon too).
- **Bodies:** while it leads, a Bug that summons is worth the lasting buff its bodies have (`BUG_BODIES`, shared with `aftermath`), and two Beedrill go in whatever their stats, as does Oranguru.
- **Cycles** what gives cards for it (`WING_CARDS`): Mankey, Hawlucha, Snorlax, Riolu, the Water Pokémon with a TM for a Pokémon, Morpeko, Pikachu, Tauros, Delibird, Yamper.
- **Any build:** Slither Wing itself is worth more with 3 or more other Bugs on the field (`wingValue`).

**Swarm** (`swarm`; reworked 2026-12-23, "Build review: `swarm`")
- **Core:** Golisopod and two more: one Bug that summons Bugs in combat (Beedrill, Vespiquen, Kakuna or Centiskorch; not Wimpod or Rabsca), then a second one, Ditto or Ninjask. **Golisopod comes first, and early** (user, 2026-12-22): its gift improves for good with every summon. It starts on Golisopod or 2 Wimpod; a summoner counts for nothing before.
- **Helpers:** the summoners, Ninjask, Ditto.

**Mart items** (`rabsca`, 2026-12-23; numbers under "New build: `rabsca`")
- **Core:** Rabsca (U'cha the Mighty; its Rellor has +2/+2 for each Mart item used this game), then Ditto (Titus Rivendare), Ninjask (Monstrous Macaw) or Accelgor for more Rellor, then Sizzlipede, whose Potions are items for next turn. It runs with the first two.
- **Helpers:** a second Rabsca and Oranguru (each aimed item counts twice) go in whatever their stats; then Heracross, Golisopod, the Bugs that summon, Pheromosa and Pinsir.
- **How it plays:** cheap items first, rerolling past dear ones and past Pokémon that give no item. It cycles Snorlax, Shellder, Tauros and the like.
- **Order:** Rabsca behind the other Aftermaths and before Ditto and Heracross, Ninjask third, so its Rellor find room.
- It yields to a finished `aftermath` or `slitherwing`.

**Every Bug board** values Nincada, Grubbin, Charjabug, Volbeat and Pinsir.

**Trainers**
- **Viola** and **Katy** are passive: nothing to decide.
- **Emma** (0.6, neutral) keeps her one Shiny for Badge 4, then uses it on the best Pokémon on the field.
- **Roxie** and **Canari** are passive, and the AI values their gains (2026-12-20). Roxie gets ₽2 back for every badge, so she levels a badge sooner on the curve and counts the ₽2 when deciding whether she can level with nothing else to play. Canari's counter adds 0.4 per badge of a card or item to what it is worth, and 7 more for the buy that gets her the Present.

**Measured** (`npm run ai-duel -- 100 1 --builds`, 200 games, seeds 1–100, 2026-12-20, any lobby): the new AI places 3.64 against the baseline's 5.36 (167 wins of 200), down from 3.49 in 0.5. ₽ left on turns 11–14: 0.75; hand at the end of a turn: 0.9. At the end of the game the AI sat on `swarm` committed in 64 games (3.72 average place) and leaning in 43 (4.93), `aftermath` 23 (1.91) and 24 (4.54), `slitherwing` 14 (2.57) and 9 (4.22). Every trainer places better with the new AI. The smallest gains are Maylene (−0.39), Emma (−0.69), Roxie (−0.84) and Katy (−1.27); Viola gains −2.50 and Canari −2.28.

**Measured again with Slither Wing's items, Roxie's ₽2 and Canari's counter valued** (same run, 2026-12-20): 3.64 against 5.36 again (172 wins of 200). Roxie −1.24, Canari −2.45, Katy −1.40, Viola −1.88; `slitherwing` committed in 12 games (2.33 average place) and leaning in 9 (4.44).

### Dragon (2026-12-21, first pass)

Three builds written with the cards (0.7). No duel numbers per build yet.

**Debuts** (`salamence`)
- **Core:** Salamence (each friendly Debut: +3/+3 to your Dragons) and Terapagos (user, 2026-12-22). It is up and running with Salamence and 3 other Dragons; Terapagos stays the first thing it buys.
- **Starts** on Salamence, or on Shelgon with 2 more Dragons.
- **Helpers:** Tatsugiri, Zygarde, Deino, Zweilous, Hydreigon, Dracovish, Drampa, Dragon Fang, and Ninjask only while Zygarde is on the field (each attack gives an Apple Dragon, and all five have Debuts).

**Prankster and items** (`dragonite`)
- **Core:** Dragonite (Prankster: +2/+2 to your Dragons, +2/+2 more for every Mart item used while it is on the field) and Dragonair or Tyrunt, which keep what it gives. It starts on Dragonite, and is up and running with 3 other Dragons (user, 2026-12-22).
- **Helpers:** Dragonair, Tyrunt, Shelgon, Deino, Dracozolt, Hydreigon, Dragon Fang, Drampa, the cheap items, and Tyrantrum only while Garchomp is on the field.

**Item power** (`dracozolt`; user, 2026-12-23)
- **Core:** Dracozolt (Prankster: use Exp. Share twice, each with all the extra stats your Mart items give), Dragonair or Tyrunt to keep the gains, then Reshiram or Gabite to raise them. It starts on Dracozolt, and is up and running with a keeper and 3 other Dragons. It wants every Dracozolt.
- **Cycles** Farfetch'd, Rookidee and Tadbulb.
- **Helpers:** Kyogre, Castform (only beside Reshiram), Hydreigon, Golduck, Dunsparce, Druddigon, Zygarde, Tatsugiri, Deino, Shelgon, Exp. Share, Dragon Fang.
- **Yields** to `dragonite` and `garchomp` once they are finished: they outgrow it, and it leads into them.
- **Measured** (340 games, Dragon always in, 2026-12-23): bots with it place 4.42 against 4.58 without. 12% of them got it running, at 2.89 average place.

**Charge** (`garchomp`)
- **Core:** Garchomp (Charge: use a Dragon Fang) and Tyrantrum or Dragonair. It is up and running with Garchomp and 3 other Dragons, and starts on Garchomp or 2 Gabite (user, 2026-12-22).
- **Helpers:** Farfetch'd (a bigger Dragon Fang), Gabite, Gible, Zweilous, Tyrunt, Tyrantrum, Dragonair, Druddigon, Bagon, Dragon Fang, Drampa.

**Every Dragon board** values Bagon, Dratini, Druddigon and Dragon Fang. Dragon Fang is worth 2 for each Pokémon on the field, 2 more for each Dragon and 2 more for each Pokémon with Stalwart.

**Activate:** Druddigon (₽2, an Apple Dragon) is used with spare ₽ like Corvisquire. Tyrantrum aims at the Pokémon whose Charge is worth the most (its text's value, doubled for a Shiny).

**Trainers**
- **Iris** Discovers a Dragon with ₽ she can't spend on a good buy, like Bea. **Clair** is passive.
- **Lyra** (0.7, neutral) keeps her one copy for Badge 4 and a field with room, then copies the best Pokémon on it.
- **Serena** (0.7, neutral) upgrades the worst Mart Pokémon before buying, when it scores below the median card of the next badge and she has ₽ for the buy after.
- **Drasna** (0.7, neutral) triggers the Debut worth the most on the field, from turn 3, whenever there is one.

**Measured** (`npm run ai-duel`, 200 games, 2026-12-21, any lobby): the new AI places 3.54 against the baseline's 5.46 (189 wins of 200). ₽ left on turns 11–14: 0.68; hand at the end of a turn: 1.0. Every trainer but Gwynn (0.00) places better with the new AI. Of the new ones: Clair −2.50, Drasna −2.41, Serena −1.38, Lyra −0.85, Iris −0.75. Per-build numbers need the `--builds` run.

### Steel (2026-12-23, first pass)

Three builds written with the cards (0.9), each tuned with games.

**Metal Coat** (`metalcoat`; tuned 2026-12-23)
- **Core:** Metagross (every item used on it is a Metal Coat too), then Zacian (each Stalwart lost makes your Mart items bigger). It is up and running with Metagross and 2 others that are Steel or have Stalwart, of any type, and starts on Metagross or 2 Metang.
- **Stalwart** is what it pays off on: beside Metagross, a Pokémon with it is worth the Metal Coats to come (`coatValue`), and Beldum is merged onto a Pokémon without it at any field size.
- **Items, TMs and Gems** go to Metagross, whatever they would be worth elsewhere. With 6 on the field it rerolls past Mart items and Pokémon that give it nothing to use.
- **Cycles** what Slither Wing's build does (Pokémon that give cards to use), and what makes Mart items bigger (Farfetch'd, Rookidee, Tadbulb). Magnezone is merged for the same reason.
- **Helpers:** Oranguru, Beldum, Varoom (a Metal Coat), Metang, Zamazenta, Klang, Magnezone, Type: Null, Shelgon, Metal Coat, Dragon Fang, Dire Hit and the cheap items.
- **Measured**, two bots a game given cards on turn 10 (turn 9 for the Durant field), the same games with the new and the old bot (average place, less is better):

| Given | Bots a side | Old | New | Difference |
|---|---|---|---|---|
| Metagross (games it was tuned on) | 96 | 2.95 | 2.62 | -0.32 ± 0.16 |
| Metagross (fresh games) | 72 | 3.33 | 2.94 | -0.39 ± 0.22 |
| A Durant field and Metagross (fresh games) | 40 | 2.58 | 2.52 | -0.05 ± 0.22 |
| A Durant field alone (fresh games) | 40 | 3.05 | 3.10 | +0.05 ± 0.07 |

- **Against Garchomp's build** (594 on paper, against 661), each given two core cards on turn 10, in 76 games: Metagross and Zacian place 2.34, Garchomp and Tyrantrum 2.36, over 152 bots each. Its field is about twice as big on turns 13 to 15, mostly in Atk, and that doesn't win more. (72 of the 152 were played before the last change, which counts Steel Pokémon without Stalwart too.)
- **How often:** before that last change, 11 of 256 bots finished it in games with Steel, placing 2.00 on average. Few see a Metagross at all: 25 of the 256.
- **No better:** starting on one Metang with 3 Stalwart Pokémon (+0.19 ± 0.21, and hardly more Metagross found), a rush to Badge 6 for Zacian (0.12 worse than without), a higher worth for Stalwart, and buying items for the whole field.

**Magnet Pull** (`magnets`; tuned 2026-12-23, "Build review: `magnets`" below)
- **Core:** two of Tinkaton (+5/+5 to the field on each Magnet Pull) and Registeel (pays for every merged card, each turn), then Metang or Revavroom to bring more cards. A second Metang goes in too. It starts on Tinkaton or Registeel, on two Tinkatuff, or on one with two cards that have Magnet Pull (or two Pokémon with one merged onto them).
- **Cycles** every card with Magnet Pull, and Orthworm. Once Tinkaton or Registeel is out, the ₽ goes to those cards and to rerolls for them, and the merges wait until the turn's Pokémon are on the field.
- **Helpers:** Tinkatink, Tinkatuff, Orthworm, Metang, Revavroom, and Castform only beside Registeel.

**Durant** (`durant`; reviewed 2026-12-23, "Build review: `durant`" below)
- **Core:** Durant, then two of Magneton and Klinklang (two of the same count), then Porygon. A Magneton merged onto a Pokémon counts too. It starts on two Durants, or one with Magneton or Klinklang, and runs on Durant with one of the two.
- **Rerolls** for Durant, Magneton, Klinklang and Porygon before it buys anything ordinary.
- **Helpers:** Ditto, Dhelmise (its Sturdy goes on the Pokémon with Magneton) and Ninjask.
- **Moves on:** any other finished build takes over, and while it runs the bot still values the first pieces of other builds. `metalcoat` and `magnets` always lead over it.

**Tested together** (2026-12-23): `metalcoat` and `magnets` were tuned apart, so the bots with both were played against bots with one or neither. Two bots a game of each kind were given the same field; average place, less is better.

| Given | Against | Games | Both | Other | Difference |
|---|---|---|---|---|---|
| Metagross, turn 10 | `magnets` tuned only | 80 | 3.26 | 3.90 | -0.64 ± 0.15 |
| Tinkaton, turn 8 | `metalcoat` tuned only | 60 | 2.19 | 3.73 | -1.53 ± 0.28 |
| Metagross and Tinkaton, turn 10 | `magnets` tuned only | 120 | 3.57 | 3.52 | +0.05 ± 0.07 |
| Metagross and Tinkaton, turn 10 | `metalcoat` tuned only | 48 | 3.33 | 3.48 | -0.15 ± 0.18 |
| Metagross and Registeel, turn 10 | neither | 48 | 3.14 | 3.57 | -0.44 ± 0.19 |
| Durant field, Metagross and Tinkaton, turn 10 | neither | 48 | 3.23 | 3.90 | -0.67 ± 0.17 |
| Two Durants, turn 5 | neither | 48 | 3.26 | 3.06 | +0.20 ± 0.26 |
| Nothing: whole games with Steel in, 4 bots a side | neither | 80 | 4.52 | 4.48 | +0.03 ± 0.11 |

With both Metagross and Tinkaton out, `magnets` nearly always leads. Letting `metalcoat` lead there instead placed the same (0.05 ± 0.16 worse, 60 games), so the order stays.

**Merge or play:** a card with Magnet Pull is played as its own Pokémon while the field is small. The bot merges from 4 Pokémon on with Tinkaton, Registeel or Magearna, and otherwise from 6. Beldum goes onto a Pokémon without Stalwart.

**What merged text is worth** (2026-12-23): `unitScore` counts the text of the cards merged onto a Pokémon as well as their stats, so one with good text isn't sold or replaced like a plain body. Klefki's ₽1 a turn, Magnemite's HP, Magneton's Durant at its current size, Magnezone by the items used last turn, Stalwart and Sturdy that came from a merge, and Registeel's +4/+5 for each merged card, over up to 3 turns. A merge goes to a Pokémon the build keeps, then to the strongest, and never sells slot 7. Planted at turn 8 on the same Steel field, bots with it beat bots without it: 0.29 ± 0.13 places with Tinkaton, 0.14 ± 0.10 with Registeel (256 bots a side each).

**Measured** (`npm run ai-duel`, 40 seeds, 80 games, 2026-12-23, any lobby): the new AI places 3.13 to 3.45 in the four runs of 10 seeds, against the baseline's 5.55 to 5.88, and reaches all three Steel builds. Too few games to compare the builds.

### Psychic (2026-12-23)

Three builds, written with the cards (0.10), each tuned with games (see their build reviews).

**Solosis** (`solosis`)
- **Core:** Beheeyem or Duosion to get Solosis, and Gothita or Alakazam to discard them. It is up and running with one of each, so it can start at Badge 4. Then Alakazam (three discards at once, paid back in ₽), Duosion and Gardevoir, which it rerolls for until it has them all.
- **Cycles** Duosion, for its Solosis.

**Emissary** (`emissary`)
- **Core:** Kadabra, Cosmog or Mewtwo to grow the Emissary, and any Pokémon that discards (Kirlia, Gothita, Elgyem, Gothorita, Alakazam). It is up and running with one of each, so it can start at Badge 4. Then Gardevoir, Cosmog and Alakazam. Three Kirlia make a Gardevoir, and a second Gardevoir goes in whatever its stats.
- **Rerolls** from Badge 4 on, past everything but its own cards and items for ₽1, which it can discard: for those three, and then for more copies.
- **Cycles** what brings the most cards to the hand: Farigiraf, Girafarig, Abra, Duosion.
- It plays the same with each Emissary.

**Unown** (`unown`)
- **Core:** Malamar, then a second Malamar or Reuniclus, then Reuniclus, Alakazam or Gardevoir. It is up and running with the first two, and a Shiny Malamar counts as both. Inkay is collected for it.
- **Cycles** Farigiraf, Abra, Duosion.
- **What Malamar is worth** (`psychicValue`), in every build: each Unown counts for 0.6 of an average Pokémon on the other fields, and 0.7 for each Atk it has, up to about what knocks such a Pokémon out. So items that go to the best Pokémon mostly go to Malamar.
- **What Reuniclus is worth:** the Atk it adds to those Unown. While it is out, a Psychic Pokémon still to be played counts half the Atk it will get, and a fresh Malamar can replace one played before it.

**Discards** (every build)
- **Worth** (`discardWorth`): what one discard gives through Kadabra, Gardevoir and Reuniclus, in half Atk and HP. What Kadabra and Cosmog give the Emissary counts as much as the same on the field, less with fewer than 4 Psychic Pokémon there to awaken it.
- **What goes:** the cards that gain the most, or lose the least, by being discarded. A Solosis first, then an item that does more when discarded (Twisted Spoon, Sparkling Stone, Odd Keystone). Never one of a pair, nor a core card the field lacks. A Pokémon that would replace a weaker one counts for what it would add on the field.
- **Order:** Pokémon that discard one card go first. Alakazam goes last, on the best three cards beside each other. They wait until the hand has all the cards they can take, or ₽1 or less is left.
- **Cards bought to discard:** while there is room for more, the cheapest card in the Mart, if a discard is worth its price. Alakazam gives ₽1 of it back.
- **Kept in the hand:** cards worth more discarded than used, for this turn's discards. A Solosis also waits for next turn's, with up to 7 cards in the hand.
- **Gothita's** Sturdy goes to the left-most Psychic Pokémon, so the one that gains the most is moved there first (`gothitaFirst`): a Malamar or a Duosion, whose Aftermath then comes twice. The Duosion goes first in the Solosis build, the Malamar in any other. Without either, it is the one with the most Atk.
- Olympia uses her skill every turn she can pay for it.

**The trainers of 0.11** (2026-12-24), first pass, none of it measured:
- **Rika:** nothing of her own. The Paldean Wooper is weighed as any Pokémon.
- **Hapu:** her Discover is bought as Bea's is, once nothing in the Mart is worth buying.
- **Marnie:** the first Pokémon a bot sells each turn goes through Hangry Mode. She also replaces a Pokémon sooner, by 0.6 for each Atk and HP it passes on (`HANGRY_WORTH`).
- **Candice:** nothing of her own. The bots read prices from the game.
- **Lillie:** used on turn 6 (`DETERMINED_TURN`), or sooner at 8 HP and armor or less.

**The neutral trainers of 0.10** (2026-12-23), first pass. Only Hilda is measured:
- **Hilda** (`hildaEnds`): at the end of the turn, the bot tries every pair on the ends in trial fights against its next opponent, the others keeping their order: 4 fights each, then 12 more for the best 6. It takes about 0.04 seconds. As with swaps, it reads the opponent's field as it stands at that moment.
- **Whitney:** the buy that lands her copy counts for 5 more, any other buy toward it for 1.
- **Acerola** guesses every turn, as it is free. A bot knows the answer only if it fought that opponent last combat. Otherwise it guesses at random: it doesn't look.

### Normal (2026-12-18)

Normal has no build of its own: its cards are helpers for the other builds (Ditto, Terapagos, Oranguru, Type: Null, Castform, and each lobby-gated Badge 4 card for its type) and tempo.

**Counters:** the AI values these by its **next** opponent's field, not its last one (user, 2026-12-18). Each counts against what that field is built on: Dark (Undead) is weak to Silvally, which strips the Sturdy its summons rely on; Fire (Demons) is weak to Bouffalant, which takes down its big Pokémon. Needs an engine change: the next fights are drawn at the start of every turn (today only when Briar is in the lobby).
- **Against big Pokémon:** Zangoose (Toxic), Bouffalant (Aftermath: destroy the Pokémon that knocked it out).
- **Against small summons and walls:** Silvally (Badge 5, from Sin'dorei Straight Shot: Stalwart, Double Hit, Charge: remove Taunt, Sturdy and Resilient from the target). Its line starts at Type: Null (Badge 2), which took Audino's place and effect.

## Steps

- [x] **1. A way to measure.** Keep a frozen copy of today's AI as the baseline. Add `npm run ai-duel`: on the same seeds, new-AI players against baseline players, with average placement for each trainer, new against old.
- [x] **2. Builds.** A table of builds, each with its core cards and the cards that support it. The AI scores Pokémon toward the builds it could reach. Once it holds a build's core cards, it commits: that build's cards score much higher, and off-build cards become sell fodder. It plays to the build's identity: Fire watches its Recoil budget, Water spends its TMs on its keepers, Grass values Mart buffs, Fighting saves Gems for Fighting Pokémon, and Dark values Aftermath fodder.
- [x] **3. A plan for each active skill.** The fixed list becomes one entry per trainer: when to use the skill, on what, and how much ₽ to keep back for it.
  - [x] Cynthia: Amulet Coin first, before any buy, on turns 1, 2 and 3. After that, only with ₽ left over that can't buy anything (user, 2026-12-18; built).
  - [x] Nemona: Copycat at the start of the turn, before buying, when the last opponent's field has a copy that completes a pair or triple, or beats the Mart. Otherwise skip it.
  - [x] Briar: simulate the fight she bets on with both fields, and bet on the likelier winner. **The fight is always random** (user, 2026-12-18): the bet is only on who wins, for the AI and the player alike.
  - [x] Nessa: lean toward Atk until the field reaches 30 Atk, then use the skill every turn.
  - [x] Karen: Sturdy on the Pokémon most likely to die early: the one with Taunt, or the first attacker.
  - [x] Mela: Starfire whatever is worth the most over its normal price.
  - [x] Sada: before buying. **Maylene, Bea and Agatha** use theirs with the ₽ left after buying, as before: holding ₽ for Maylene and Bea measured clearly worse in ai-duel (Maylene +2.9 places), and Agatha showed no difference either way.
  - [x] Briar holds ₽1 for her bet once her field has 4 Pokémon; earlier she bets with leftover ₽ (betting first left her field empty on turn 1).
- [x] **4. Passive trainers.** Taunie's Pokémon don't wait on a badge (she gets them at once on turn 3), so she has nothing to level toward.
  - Erika prefers Grass Pokémon, and buys her badge when the ₽3 discount lands.
  - Gardenia counts cheap items toward the next Ogerpon.
  - Lusamine is happier to sell and replace Pokémon, since each sale refunds ₽1.
  - Dawn and Taunie level toward the badges their Discovered Pokémon wait on.
  - Sonia holds the copies of her line for the triple.
  - **Geeta** (2026-12-23) picks her Badge 7 Pokémon before there is a field to fit it to, so the bots go by how each does for them (`MYTHICAL_TIER`), size breaking ties. From 300 games with a random pick, average place: Victini 3.61, Meloetta 4.16, Genesect 4.16, Rayquaza 4.24, Pecharunt 4.57, Zeraora 4.70, Lugia 4.77, Manaphy 4.93, Keldeo 4.95, Shaymin 5.29. Each has 22–38 games, so these are good to about 0.4 and only used in coarse steps. With them she places 4.27 over 240 games (even is 4.5), and her Pokémon comes on turn 8 or 9. Manaphy's Heart Swap copies the Mart Pokémon the bot wants most.
  - **Arceus** (2026-12-24) is in the same step as Lugia. Handed to bots on turn 8 (`npm run lab -- worth --cards …`, any lobby), places better than without the card: Victini 1.42 ± 0.29, Rayquaza 0.64 ± 0.19, Arceus 0.38 ± 0.12, Keldeo 0.26 ± 0.08, Lugia 0.25 ± 0.08, Shaymin none. The bots treat it as a helper in every build that wants Ditto or Terapagos.
  - **The Steel release** (2026-12-23), first pass. 16 games each in a Steel lobby (seeds 100–115), average place with the skill, then without it. That is few games: about 0.6 places either way.

    | Trainer | How the bots play it | With | Without |
    |---|---|---|---|
    | Poppy | With ₽ left after buying, as Iris | 5.69 | 6.56 |
    | Jasmine | A Secret every turn: Toxic Spikes, Double Team, Iron Defense, Endure, by the damage each added in trial fights (2.7, 1.9, 1.8 and 1.3) | 5.25 | 6.44 |
    | Penny | Counts the keywords given in a Mart Pokémon's worth, and in its worth on the field | 3.44 | 5.19 |
    | Perrin | Swaps a Pokémon outside the build when the likely Discover scores up to 4 less than it. Asking for 1 more gave 6.25, and 4 more 6.19 | 5.19 | 6.44 |
    | Mallow | Throws in what is left once nothing is worth buying, the field's main type first | 4.13 | 6.38 |
  - Skyla prefers Flying Pokémon, since each one bought refunds ₽1 (2026-12-19). Kahili buys her Feather with ₽ left after buying.
  - Flannery and Lana follow from the builds in step 2. Gloria and Zinnia need nothing.
- [x] **4b. Counters against the next opponent.** Draw the next fights at the start of every turn; score Zangoose, Bouffalant and Silvally by the next opponent's build.
- [x] **5. A level curve that reacts.** Level faster when the AI is healthy and rich. Hold back to buy stats when HP is low or the field is weak. Never level if it leaves no ₽ to fill an empty field.

**Built (2026-12-18).** `src/core/ai-builds.ts` holds the builds; `src/core/ai.ts` the rest. Measured with `npm run ai-duel` (200 games each), the new AI places **4.27–4.31 on average against the baseline's 4.69–4.73** (4.5 is even), on two seed sets (1 and 101); it wins 55% of games and reaches the top 4 in 54–55%.

| Step added | Avg place, new vs baseline |
|---|---|
| 2. Builds | 4.42 vs 4.58 |
| 3. Active skills (first try: holding ₽ for Maylene and Bea, Briar betting first) | 4.52 vs 4.48 |
| 3. Active skills (as built) | 4.36 vs 4.64 |
| 4. Passive trainers | 4.34 vs 4.66 |
| 4b. Counters (also changes the random draws) | 4.41 vs 4.59 |
| 5. Level curve | 4.31 vs 4.69; seeds 101–200: 4.27 vs 4.73 |
| Build play (below) | 4.23 vs 4.77; seeds 101–200: 4.19 vs 4.81 |

**Build play, scored (user, 2026-12-18):**
- Deerling and Sawsbuck are sell fodder in Bucks, and in any build once the sale gives the field more than their bodies. Bucks stays on Badge 2 until turn 8.
- Suicune: with a Suicune on the field, cheap Water Pokémon (Badge 1–2, no TM, no evolution) are sell fodder once played.
- Overflow: while the field has room, any Pokémon card is worth +4, so the field fills to 7.
- Recoil budget: unless Vulpix or Ninetales undoes it, the AI takes at most a third of its life above 8 in Recoil each turn (at least 1), and never goes within 4 of 0.
- Lucario: Gems go on Lucario first (it passes each on).
- Hunting the last piece: when the top build lacks one core slot that the Mart can offer at its badge, the AI rerolls up to 10 times a turn, and skips items and replacing Pokémon (it still fills an open field) unless a card scores 24+. ai-duel: placement level (4.26 vs 4.74, seeds 101: 4.25 vs 4.75), builds finished 223 and 227 of 800 games against 201–205. Skipping every ordinary buy measured worse (4.33).
- **Swaps are tried, not guessed (2026-12-18):** on a full field, a close call (scores within 12) is made in a fork of the player (`Game.fork`: the player, the pool and the random draws are copied; the engine applies every Debut, buff and summon). The new field and the old one each fight the next opponent and the two strongest others (4 trial fights each), and the AI swaps when the scores' difference plus 1.5 × the damage gained is positive. ai-duel: 4.18 vs 4.82 (seeds 1–100), 4.20 vs 4.80 (101–200). Cost: about 12 ms per AI turn (a game of 8 AIs about 1.4 s, so a 2,000-game balance run near 50 minutes).
- Taunie and Bea's Discovers already pick by the same score, builds included, so a Discovered core card leads the plan like a bought one.

**A build is complete** when every core slot holds the card itself, on the field or in the hand; an earlier stage (Darumaka for Darmanitan) counts as part progress only.

**Per trainer, 200 games can't tell:** each trainer gets about 40 games a side, and the same trainer moved by up to 2 places between runs that changed little (Lusamine −1.24, then +0.83). Every run flagged 1–5 trainers as worse, a different set each time.

**Done when:** in `ai-duel`, every trainer places at least as well with the new AI as with the baseline, and none does worse. Then rewrite the combo sections of `scripts/balance.ts` and do the balance run.

**Not in this pass:** Easy and Hard AI, and searching ahead over moves.

**The AI always picks its trainer at random** (user, 2026-12-18), in sims and in real games alike. There is no trainer-preference list.

## Pass 2: a harder AI (started 2026-12-18)

The AI is still too easy for a human. Weak spots found: it doesn't arrange its field, leaves ₽ unspent (at most 2–4 rerolls, none below ₽4), never freezes, and fights trial combats only for close swaps on a full field.

- [x] **Field arrangement** (user, 2026-12-18), left (attacks first) to right: Charge, then Spread, then the rest, then Aftermath, then Pokémon that strengthen the field while on it (Ditto, Kyogre, and any that react to combat events: Volcarona, Annihilape, Spectrier, Kangaskhan…), and Taunt last. Within a group the field keeps its order. ai-duel: 4.13 vs 4.87 (before: 4.18 vs 4.82), seeds 101–200: 4.16 vs 4.84 (before: 4.20 vs 4.80).
- [x] **Spend every ₽** (2026-12-18). ₽ doesn't carry over, so what's left at the end of a turn is lost: about ₽1.07 a turn, ₽3–4 on turns 13–14.
  - With ₽ that can't buy a Pokémon, the AI buys any item worth having whatever its price, else rerolls (up to 3 more times) to find one.
  - **The big leak:** on a full field the AI bought any Pokémon scoring above 25, which late in the game is nearly all of them, then found the swap not worth it. The card sat in the hand, and the hand filled with 10 Pokémon. Now a buy on a full field must beat the weakest Pokémon there (clear calls by score, close ones by trial fights).
  - Items that hand you a Pokémon are worth nothing with a full hand; Poké Ball, Lure Ball and Odd Egg nothing on a full field, and the random ones (Friend Ball, Clever Feather, Escape Rope, Electric Memory) half.
  - Raising the reroll caps (2 early, 4 late) changed nothing measurable.
  - ai-duel: 3.86 vs 5.14 on both seed sets (before: 4.13 and 4.16). Every trainer places better than the baseline. ₽ lost a turn: 0.60.
  - **Still lost:** a hand full of Pokémon the AI was given and can't use (Flannery's Flame Charge, Discovers). The only way out is playing and selling them, which costs a field Pokémon; not done.
- [x] **Freeze** (2026-12-18, committed as is by the user): at the end of the turn, when the Mart holds a triple's third copy, a core piece the top build lacks (once it leans at least half), or, on a full field, a Pokémon scoring 12+ over the weakest. Bought slots refill next turn (tested). ai-duel, mixed and within noise: seeds 1–100 3.79 (no freeze 3.86); seeds 101–200 3.90 without the full-field rule (no freeze 3.86). Not settled.
- **Experiment, +₽2 a turn** (2026-12-18): the same AI on both sides, one side with ₽2 more each turn (200 games, seeds 1–100). The richer side placed 3.20 against 5.80 (166 wins of 200), so ₽2 a turn is worth about 2.6 places; everything this pass gained so far is worth about ₽0.6 a turn. The AI spends about 85% of the extra: all of it on turns 3–10, only ₽1.35–1.45 on turns 1–2 (one Pokémon for ₽3, then nothing worth ₽2), and ₽1.3–1.8 on turns 11–14 (hands full of Pokémon it can't play).
- **Simulations run bundled** (2026-12-18): `tsx` wraps every function in a naming helper, and combat builds a fresh `ctx` of ~30 functions on every trigger, so about half of all time went to that. `npm run sim`, `ai-duel` and `balance` now bundle with esbuild first (into `.sims/`): about 2.7× faster. The swap trials are still 80% of the AI's time.
- [x] **Levelling by trial turns** (2026-12-18). Whenever the AI can afford its next badge (except Dawn, Erika and Bucks, which keep their own rules), it plays the turn out twice in forks of the game, levelling first and not, and both fields fight the same opponents. A badge pays later, so it levels unless that costs more trial-fight damage than the badge is worth; the worth shrinks as life drops (none at 8 HP). Trial turns don't fork again, and use scores alone for swaps.
  - **Each level tuned on its own** (user, 2026-12-18): worth 2 for every badge, except Badge 4 at 0 (level to it only when it costs nothing in the fights). Only Badge 4 measured differently: 3.52 at 0, 3.62 at 2, 3.67 at 5. The others moved 0.02 at most.
  - ai-duel, seeds 1–100: 3.52 vs 5.48 (before: 3.79; turns 3–7 only with one worth: 3.70–3.72, worth 8: 3.95). Seeds 101–200: 3.49. About 500 ms a game, from 370.
  - **Not built: catching up** (2026-12-21). A test game (seed 7, Ariana) stayed on Badge 3 from turn 7 until it was knocked out on turn 12, with the lobby median on Badge 6: every trial found that levelling lost this turn's fight power, and Badge 4 is worth 0. Tried: when 2 or more badges below the median of the other players still in, level whenever it can pay, skipping the trial (not for Bucks before turn 8). It fired about 5 times a game and measured slightly worse: seeds 1–100 3.53 against 3.50, seeds 101–200 3.68 against 3.61.
- [ ] Trial fights for more decisions: close buys, item and Gem targets.
- [ ] Maybe a Hard difficulty (GDD §9) with more trial fights and rerolls.

## Pass 3: the cycle slot (built 2026-12-18)

**Asked (user, 2026-12-18):** while buying, the AI always keeps one field slot free, a **cycle slot**, used to cycle cards out of the hand: play a Pokémon there, take its effect, sell it. Right before combat it fills the slot, so it still fights with 7.

**Why:** today the AI fills all 7 slots, then the hand clogs. Every play after that needs a swap (sell the weakest, play the new one), and a swap has to beat a field Pokémon, so cards that are only worth their Debut or their sale (Shellder, Snorlax, Maractus, Deerling, Celebi) rarely get played. Pass 2 found ₽1.3–1.8 a turn lost on turns 11–14 to hands full of Pokémon the AI can't play, and listed it as **still lost**. A free slot makes a play cost nothing on the field.

### How it plays

1. **The field holds 6** (user, 2026-12-18). As soon as 6 Pokémon are on the field, slot 7 is the cycle slot. Before that, every slot is an ordinary one, as now. No build needs 7 keepers, so there are no exceptions.
2. **A cycle play:** play the Pokémon in the cycle slot, resolve its Debut or Choose One, then sell it at once (₽1 back, and its Runaway fires). The slot is free again for the next one.
3. **The slot is filled right before combat** (user, 2026-12-18), so the AI always fights with 7. As the last play of the turn, the best spare Pokémon in the hand goes into it: a counter for the next opponent (Zangoose, Bouffalant, Silvally), else the one that adds the most to the fight. Next turn it is sold when the slot is needed (₽1 back), or kept there if nothing needs cycling.
4. **Overflow fills to 7 the same way:** its summons find the field full in combat, which is where Spectrier and Doublade trigger, so it needs no rule of its own.
5. **The 6 are kept for combat.** Playing from the hand compares against the 6 field Pokémon only. A Pokémon that beats the weakest of the 6 replaces it (the swap rules from Pass 2, trial fights included); the Pokémon in the cycle slot is never counted as one of the 6.
6. **Buying counts slot 7 as an ordinary slot:** a Pokémon that beats the weakest of all 7 is worth buying, and goes into the slot. Comparing buys against the 6 only meant the slot often had nothing to fill it (seeds 101–200: 3.65 against 3.54).
7. **When nothing needs cycling, the best spare takes the slot at once,** not at the end of the turn, so it gets the turn's buffs too (3.59 → 3.54 on seeds 101–200).
8. **The weakest slot is always open for cycling** (user, 2026-12-22), for any card, whatever is in it. The weakest slot is one that holds neither a core card nor a helper; only among those do stats decide. No build needs more than 6 slots, core and helpers together, so there is always one. Until then a Pokémon placed for the last fight had to be worth less than the cycle card, so big fields stopped cycling.

### What goes through it

In order, each time the AI has the ₽ and the slot is free:

- **Cycle cards:** Pokémon whose worth is their Debut, Choose One or Runaway, not their body. Today's `cycleFodder` list (Deerling for Bucks, Suicune's cheap Water bodies, Maractus on Grass) grows into this, plus Shellder, Snorlax, Riolu, Tauros, Petilil, Hawlucha, Mankey, Farfetch'd, Throh, Kecleon, Sunflora, Celebi and Komala after a lost combat. Terapagos and Castform make them worth more.
- **Build plays that count a Pokémon played:** Suicune and Surge (Venusaur) grow on every Water or Grass Pokémon played; Erika's discount counts Grass plays; Lusamine gets ₽1 back for each sale.
- **Dead hand cards:** Pokémon that won't make the 6 (a Discover or Flame Charge Pokémon that scores below the weakest field Pokémon) are played and sold, for ₽1, rather than left in the hand. This fixes Pass 2's **still lost** item.

Not cycled: Shiny Pokémon, the third copy of a triple (it triples in the hand), core cards of the top build, and Spiritomb or Spinda with no Sturdy target (held back, as now).

### In the code (`src/core/ai.ts`)

- `keepers` and `keepersFull`: the field without the cycle slot, full at 6. `playHand` compares swaps against them.
- `slotUnit`: the Pokémon cycled there this turn (`counters.aiCycle`), else the weakest of the 7.
- `cycleValue`: a Debut, Choose One or Runaway's text value (×1.6 for a Debut with Terapagos), Maractus on Grass, Deerling for Bucks, what the build's fuel gives (`fuelWorth`, see Pass 5), Grass for Erika, Komala after a loss, plus the sale (₽2 for Lusamine).
- `playHand` cycles after the ordinary plays: the best cycle card, else a dead card past the 2 best spares (`SPARE_HAND`).
- `recycleKomala` (user, 2026-12-21): after a lost combat, every Komala is sold for ₽5 (₽10 Shiny), one in the hand is played and sold (through the slot on a full field), and one in the Mart is bought when it costs less than it sells for. It runs before each buy in `aiTurn`. Not measured with `ai-duel` yet.
- `fillSlot` at the end of the turn, then the hand is played once more for what a Debut gave.
- Buying cycle cards for the slot was left out here: buying every effect card, on any field, measured worse (seeds 1–100: 3.59 against 3.47). Since Pass 5 the bots buy the fuel of a build that is running, and only that.
- Counters (step 4b) are part of `unitScore`, so a Zangoose against big Pokémon is the spare that fills the slot.

### Measured (`ai-duel`, 200 games a run)

`ai-duel` now also prints the new AI's ₽ left a turn on turns 11–14 and its hand size at the end of a turn.

| | Seeds 1–100 | Seeds 101–200 | Wins (of 200) | ₽ left, turns 11–14 | Hand at the end of a turn |
|---|---|---|---|---|---|
| Before (today's AI, after the Shiny changes) | 3.46 | 3.54 | 166 / 171 | 0.71 / 0.72 | 1.2 |
| Cycle slot, as built | 3.50 | 3.54 | 180 / 172 | 0.66 / 0.71 | 0.8 |
| First try, buying cycle cards from the Mart | 3.59 | – | 173 | – | – |
| No Mart buys, swaps and buys against the 6 | 3.47 | 3.65 | 183 / 176 | 0.88 / 0.87 | 0.4–0.5 |
| The same, cycling only dead cards (no effect cards) | 3.44 | – | 184 | 0.98 | 0.5 |
| The same, slot empty in combat (6 fight) | 3.58 | – | 174 | 0.62 | 0.8 |

**Result:** average placement is unchanged (within noise on both seed sets), first places are up (180 and 172 against 166 and 171), and the hand holds less. Fighting with 6 is clearly worse, so the slot is filled before combat. Cycling effect cards or not made no measurable difference.

**Settled (user, 2026-12-18):** 7 in combat, the slot filled right before the fight; Overflow needs no exception; the slot starts as soon as the field reaches 6.

## Pass 4: finishing builds (started 2026-12-22)

**Asked (user, 2026-12-22):** the bot should assemble full builds more often.

**Before** (`npm run ai-duel -- 100 1 --builds`, 800 new-AI players): 353 (44%) ended committed to a build (2.58 average place) and 447 leaning (4.19). Judged by every core slot, 31.9% held a finished build of 2 or more slots at the end (26.5% with all of it on the field). Strong games also find more pieces, so the gap in place is partly luck.

**Causes found:**
1. The builds never check the lobby: with no Water, Dark or Bug in it, a lone Ditto leans `wishiwashi`, `aftermath` and `overflow`.
2. They ignore the pool: a build whose missing piece has no copies left still counts.
3. The first core piece of a build gets no bonus (Venusaur with no Bulbasaur or Ivysaur).
4. The last piece is found, then refused: a fresh core card scores about 28–33, while field Pokémon keep growing, so on a full field it loses to the weakest one without a trial fight.
5. Levelling ignores the build: 16 of 25 builds need a Badge 6 card, but the trial turns compare only this turn's fights.
6. Hunting needs exactly one missing slot, must be on when the turn starts, and stops below ₽4.

**Steps.** One is kept only if more builds are finished and the average place is no worse, on seeds 1–100 and 101–200.
- [x] **1. Measure completion** in `ai-duel`: builds finished, the turn, and the slot still missing.
- [x] **2. Only builds it can reach:** lobby and copies left; credit for the first core piece.
- [x] **3. Protect the pieces:** a missing core piece replaces the weakest other Pokémon whatever its stats, unless the bot is about to die; pieces on the field aren't sold for filler.
- [x] **4. Choose by odds:** rank builds by the chance of finishing them (copies left, badge, ₽, turns left), and let that drive levelling, rerolls and freezing.
- [ ] **5. Judge by future strength:** trial fights a few turns ahead. The slowest, so only if 2–4 fall short.

**Built (2026-12-22).** `canFinish` and `firstPiece` (step 2); `pieces`, `byLeastKept` and `fillsCore` (step 3).
- A build counts only while each slot it needs has a card with copies in the pool or a Mart, or 3 copies of the stage before it.
- A build's first piece is worth up to +8 by how far it gets the build, less the more the AI leans elsewhere.
- From half way, the best Pokémon for each core slot is a piece: it's the last to be sold, swapped or passed on. A missing piece is bought before a badge or anything else, goes in over the weakest other Pokémon, and is frozen when the AI can't pay for it. At 8 life or less (armor included) a missing piece is no longer forced in; the pieces on the field are still kept.

**Measured** (`ai-duel`, 200 games a run; seeds 1–100 / 101–200):

| | Average place | Enough to commit, at the end | Every slot, builds of 2+ slots | … all on the field |
|---|---|---|---|---|
| Before | 3.48 / 3.60 | 44.1% / 42.8% | 31.9% / 27.1% | 26.5% / 22.6% |
| Step 2 | 3.59 / 3.56 | 49.5% / 51.4% | 35.8% / 35.4% | 29.8% / 30.3% |
| Steps 2 and 3 | 3.52 / 3.60 | 60.4% / 57.6% | 47.9% / 42.9% | 45.5% / 40.6% |

**Result:** the AI fields a finished build of 2 or more slots nearly twice as often, with no measurable change in its average place. Finishing more builds has not made it stronger yet. `swarm` is finished more often than before (164 players against 103, both seed sets) but places only 3.88 when finished: its key piece comes too late to scale (user: there are no weak builds, only late ones). Slots most often still open: Charizard (`selfburn`), Xurkitree or Luxray (`handbuff`), Venusaur (`surge`).

**Step 4, built (2026-12-22).** User: no build is weak. One that places badly got its key pieces too late to scale; forcing a build that is hard to finish is how you lose; and when someone else is already buying a build's pieces, go for another one.
- `forecast`: for each turn up to 14, the chance that every slot needed to commit is found by then, in the Mart or by a triple. It uses the copies left, the badge the AI should have and the Marts bots really see: about 1 a turn up to turn 5, 1.3 on turn 6, 2.2 on turns 8 and 9, 2.5 from turn 10 (`MARTS`; it was 2, then 3 from turn 6, until 2026-12-22). `outlook` is the average over those turns, so a build that comes together early beats a late one. The plan is the build with the best outlook, not the one with the most slots filled.
- **Contested builds:** each rival shrinks the AI's share of the copies by how far along that build their field is.
- Below a 25% chance (`FORCE_CHANCE`) a build's pieces are neither forced in nor protected.
- **Hunting:** one or two missing slots, when a refresh has at least a 6% chance to show a piece.
- **Levelling:** a badge is worth 2 more in the trial turns while a missing piece waits on a higher badge.
- **Swarm** is given up when Golisopod hasn't come by turn 8 (`LEAD_TURN`, user, 2026-12-22; it was 10 in the runs below).

**Measured** against the bot before step 4, not the frozen baseline: that one is now so far behind that small gains hardly show. 200 games a run:

| | Average place, new / before | Wins, new / before | Builds of 2+ slots all on the field, new / before |
|---|---|---|---|
| Seeds 1–100 | 4.33 / 4.67 | 109 / 91 | 32.1% / 31.3% |
| Seeds 101–200 | 4.36 / 4.64 | 97 / 103 | 28.3% / 31.9% |

**Result:** a better average place on both seed sets, about as many first places, and no more finished builds (slightly fewer on seeds 101–200, and about half a turn later). Kept for the placement, though it misses this pass's own rule that more builds must be finished. These shares can't be compared with the table above: 8 strong bots share the pool here, and `swarm` and `selfburn` changed. A game takes longer to simulate. Slots most often still open: Xurkitree or Luxray (`handbuff`), a generator (`feathers`), Salamence.

**Swarm by turn 8, without Wimpod and Rabsca as summoners** (user, 2026-12-22): against the bot before it, 4.52 against 4.48 (seeds 1–100, within noise). 23 players finished `swarm` (3.87 average place) and 8 were leaning; in the step 4 run it was 15 (4.33) and 9. The curve reaches Badge 5, Golisopod's badge, only on turn 8.

**Badge 2 on turn 2** (user, 2026-12-22): a fixed opening (`openingLevel`), before any skill or buy. The trial turns compare only that turn's fight, so they put it off: 61.9% of players had Badge 2 by the end of turn 2 (300 games), 93.2% now. The rest are Taunie, who skips the turn, and Cynthia, who keeps Amulet Coin first on turns 1–3 (user, confirmed 2026-12-22). Dawn levels with an empty field, since Badge 2 brings her first Pokémon. Its effect on placement is within noise (Pass 5).

**`selfburn` without Charmeleon in its core** (user, 2026-12-22): it was one line with Charizard, and is a helper now. Seeds 1–100: finished by 48 players (2.40 average place) against 34 (2.29), 63 still leaning (62 before), the average place level (3.54 against 3.52). Charizard is still the slot most often open (57).

## Pass 5: cycling is the default (built 2026-12-22)

**The rule** (user, 2026-12-22): the weakest slot is always open for cycling. It is a slot that holds neither a core card nor a helper, and only among those do stats decide. No build needs more than 6 slots, core and helpers together. Few builds are fine with only rerolling. **This is how the bots play, not something `ai-duel` decides:** measurements are taken on bots that cycle, and a build that rarely plays its fuel is a fault to fix.

**What was wrong** (200 games, seeds 1–100, both bots of that day, turns that opened with the card on the field, about ₽13 each):

| On the field | Fuel | Played a turn | Turns with none | Seen in the Mart a turn |
|---|---|---|---|---|
| Suicune | Water | 0.5 | 74% | 3.3 |
| Venusaur | Grass | 1.3 | 41% | 2.5 |
| Salamence | Debuts | 0.3 | 78% | 2.4 |
| Ampharos | Badge 3 or lower Pokémon | 0.6 | 63% | 9.7 |

On a full field a Pokémon was bought only when it beat the weakest one there, so fuel was passed over and the ₽ went to items.

**Every build is tagged** in `src/core/ai-builds.ts` (`style`, `engine`, `fuel`). Reviewed by the user (2026-12-22):

| Tag | Build | Runs while one of these is on the field | Cycles |
|---|---|---|---|
| cycle | `suicune` | Suicune | Water; item givers, Riolu, Petilil |
| cycle | `bucks` | the cheap Stalwart Pokémon | Deerling, Sawsbuck, Petilil |
| cycle | `surge` | Venusaur | Grass |
| cycle | `shopbuff` | Tapu Bulu, Indeedee, Lilligant | Grass; item givers |
| cycle | `gems-okidogi` | Okidogi | Gem cards |
| cycle | `gems-annihilape` | Annihilape | Gem cards |
| cycle | `lucario` | Lucario | Gem cards, Throh |
| cycle | `attack` | Absol, Honchkrow | Murkrow; Spiritomb and Spinda with something to knock out |
| cycle | `handbuff` | Luxio, Pincurchin, Xurkitree, Luxray | Raikou, Boltund, Pichu, Tadbulb, Pikachu, Yamper, Morpeko, Mareep; any Electric while a Tapu Koko waits in the hand |
| cycle | `debuts` | Electivire, Raichu | Electric Debuts, Pichu, Tadbulb |
| cycle | `apm` | Bellibolt, Ampharos | anything (Badge 3 or lower first, with Ampharos) |
| cycle | `salamence` | Salamence | any Debut |
| cycle | `dracozolt` | Dracozolt | Pokémon that raise what every Mart item gives |
| items | `selfburn` | Charizard | item givers and boosts, Litleo, Numel; any Fire with Larvesta or Charmander on the field |
| items | `martbuff` | Oricorio | item givers and boosts, Litleo, Numel; any Fire with Larvesta or Charmander on the field |
| items | `rabsca` | Rabsca | item givers |
| items | `cardplay` | Feraligatr | what gives items, TMs or Gems to use on a Pokémon, Farfetch'd |
| items | `wishiwashi` | Wishiwashi | item givers, Riolu, Hawlucha, Mankey, Water Pokémon with a TM |
| cycle | `feathers` | Tornadus, Pelipper, Braviary, Drifblim | anything (they pay for ₽ spent and gained) |
| items | `blast` | Blacephalon | Numel (Litleo's gain is sold with it) |
| items | `dragonite` | Dragonite | item givers and boosts |
| items | `slitherwing` | Slither Wing | what gives items, TMs or Gems to use on it |
| cycle | `tide` | Kyogre, Greninja | Frogadier |
| cycle | `aftermath` | Vikavolt | Shelmet while a Bug worth it lacks Sturdy, Volbeat |
| reroll | `overflow`, `eternal`, `garchomp`, `swarm` | – | They grow in combat, not from plays |

- **Item givers:** Shellder, Snorlax, Tauros, Yamper, Morpeko, Pikachu, Dracovish, Bombirdier. **Item boosts:** Farfetch'd, Rookidee, Tadbulb. **Gem cards:** Riolu, Timburr, Mankey, Hawlucha, Virizion, Buzzwole.
- **`cycle`** builds buy fuel before items and small upgrades; **`items`** builds buy Mart items first, then cycle with the ₽ left. A missing core piece or a triple still comes before both.
- A build runs when it is finished (or the bot leans on it, half way or more) with an engine card on the field. Before that, fuel isn't bought: it would feed nothing.
- **Rerolls:** up to 10 a turn, instead of 4, for a running or finished build.
- **Not cycled:** core cards the build still wants, and a copy toward a triple while the hand holds 4 cards or fewer.

**Ninjask is Monstrous Macaw** (user, 2026-12-22): it triggers the left-most Aftermath on each attack, so it is a helper, where it isn't core, in every build whose core has Aftermaths: `blast`, `tide`, `wishiwashi`, `gems-okidogi`, `overflow`, `attack`, `eternal`, `handbuff` (Pincurchin), `slitherwing` (Rabsca) and `swarm`. It is left out of `feathers` and `salamence`, where a card with Aftermath is only one option of several. With a Ninjask or Accelgor on the field, the build's own Aftermaths go left-most among the Aftermaths, core before helpers; Taunt still goes last.

**Kricketune is too low value** (user, 2026-12-22): it is no longer a helper, nor something every Bug board values. `overflow` could cycle it (Spectrier triggers on its Kricketot with a full field), but needs summons like Vespiquen's instead: Vespiquen and Beedrill are helpers there, not core, so a Badge 1 card doesn't make the build look half done.

**The order Pokémon are given up in** (`buildRank`): those outside the build, then its helpers, then other core cards (second copies, stages on the way), then the best card of each core slot; the weakest first within each. A card never takes the place of one that means more to the build, whatever its stats. A cycle card whose effect is over (Shellder, Comfey) counts as outside the build, though it is on the helper list, unless an Electivire or Audino can trigger its Debut again. This holds once the bot leans on a build half way or more with a fair chance to finish it; before that, stats decide as before.

**Measuring it.** `ai-duel` prints, by build and tag, the fuel played and seen a turn, the turns with none, items, rerolls and how much the field grows, for both bots. `balance.ts` stops when a build's script cycles none of its fuel. Compare new changes against a bot from this pass on, so both sides cycle.

**Checked** (24 games, seeds 5001–5012, too few to say anything about placement): `salamence` plays 2.1 Debuts a turn (0.5 before), `surge` 3.4 Grass (0.6). Still thin, because little of their fuel turns up: `attack` (none on 77% of turns), `handbuff` (41%).

**The Badge 2 opening, measured** (the bot of `6c7762e` against `7f4d5d6`, 200 games, seeds 1–100, before this pass): 4.55 against 4.45, 94 wins against 106. Within noise.

## Pass 6: levelling and hunting for the missing piece (built 2026-12-22)

**What the bots are for** (user, 2026-12-22): a stronger late-game opponent for a real player. A change that brings builds together sooner may place slightly worse against the older bots. Tuning the builds themselves (below) is what makes the bots play them better.

**What was wrong** (200 games, seeds 1–100, before Pass 5): on turns 6–9, a bot whose build needed a card above its badge levelled on only 29–49% of its turns, most often at Badge 3 with a Badge 5 piece missing. Once it had the badge, it didn't look: hunting asked for a 6% chance a refresh, and a single Badge 5 card has 3.3%, a Badge 6 card 2.4%.

**Built:**
- `pieceLevel`: while a missing piece waits on a higher badge, a level is worth 2 more in the trial turns, plus 12 times the build's chance of being finished. A build that is hard to finish isn't forced.
- `HUNT_CHANCE` is 2%, down from 6%: up to 10 rerolls a turn for one or two missing pieces, before items and small upgrades.

**Tried** (80 games each, seeds 1001–1040, against the bot of Pass 5; first turn with every slot on the field, builds of 2+ slots):

| Level bonus | Hunt from | Average place, new / before | First turn, new / before | Ever finished, new / before |
|---|---|---|---|---|
| 2 + 12 × chance | 6% | 4.56 / 4.44 | 11.5 / 11.7 | 30.6% / 28.4% |
| 2 + 25 × chance | 6% | 4.60 / 4.40 | 11.7 / 11.7 | 31.3% / 29.1% |
| 2 + 60 × chance | 6% | 4.67 / 4.33 | 11.8 / 11.7 | 30.0% / 29.1% |
| **2 + 12 × chance (built)** | **2%** | 4.58 / 4.42 | **11.2 / 11.8** | 30.3% / 27.2% |
| 2 + 25 × chance | 2% | 4.73 / 4.27 | 11.2 / 11.9 | 30.0% / 30.6% |

**Confirmed on seeds it wasn't chosen on** (200 games, seeds 2001–2100): average place 4.47 against 4.53, 105 wins against 95. Builds of 2+ slots all on the field: ever 34.4% against 31.5%, first on turn 11.0 against 11.2. Badge 5 reached by 79% (turn 9.2) against 73% (9.6).

**Result:** a small gain that costs nothing in place: a few more builds finished, about 0.15 turns sooner, not the 0.6 of the 80-game run it was chosen on. Levelling alone does little, and levelling harder places worse. Slots still open most often at the end: Xurkitree or Luxray (`handbuff`, 72 of 800 players), Charizard (`selfburn`, 37), a generator (`feathers`, 32), Salamence (28).

## Builds reviewed one by one (all 25 done, 2026-12-23)

**How to judge them** (user, 2026-12-22): replay a few games turn by turn and look for gaps, rather than only counting. **A build being played less often is fine:** every lobby has about 15 builds to choose from. What counts is how well it is played.

**A build barely started never goes before one well under way** (2026-12-22, from a replayed game): if the best outlook is a build under half way, a build at least 65% of the way there with a fair chance to finish goes first. This applies to every build.

**`handbuff`** (user, 2026-12-22). The rules are under "Hand buffing and summoning" above. Four new bots against four from before the review, 160 games with Electric always in the lobby (seeds 3001–3080, each played twice):

| | New | Before |
|---|---|---|
| Average place, all players | 4.37 | 4.63 |
| Players who went for it (of 640), and their place | 76, 3.80 | 331, 4.84 |
| Of those, had a reader at some point | 69% | 42% |
| Of those, had all three slots | 39% | 21% |

In 200 ordinary games (seeds 4001–4100): average place 4.44 against 4.56, 106 wins against 94, and builds of 2+ slots all on the field for 34.3% of players against 35.9%. Both gaps are within noise, so choosing a build by what is under way did the others no measurable harm.

**Result:** bots go for it less often and play it better. Part of the better place comes from only starting it with good pieces in hand.

**Every game cycles, off-types too** (user, 2026-12-22): with nothing better to buy and before any reroll, the open slot takes a Pokémon that gives a Pokémon, an item, ₽ or rerolls whatever is on the field (`ANY_CYCLE` in `ai.ts`: Regigigas, Tatsugiri, Snorlax, Comfey…).

**`feathers`** (user, 2026-12-22): only playable while it cycles cards properly.
- **Start:** it counts as started with a card that makes cycling pay: Pelipper, Tornadus, Braviary or Drifblim. (A first version asked for a generator, or Corvisquire or Rufflet with a payoff; that kept bots with a Pelipper from cycling.)
- **Tag:** `cycle`, not `items`: Pokémon to cycle are bought before items. It cycles any type.
- **Levelling:** once started, it levels to Badge 5 before buying upgrades, unless life is under 15.
- **Terapagos** stays on the field until the Debuts in the hand are played; Bombirdier and Altaria wait for one in the hand.
- **Every build:** the AI stays with the build it leaned toward last turn unless another is finished or clearly better, and uses an Explorer Kit from the hand without counting its Recoil again.

| New bots against old, wins | First version | Cycling tag and start | And off-types |
|---|---|---|---|
| Flying always in the lobby, 162 games, seeds 6001–6081 | 64 to 98 | – | – |
| Flying always in the lobby, 162 games, seeds 8001–8081 | 76 to 86 | 69 to 93 | 77 to 85 |
| Ordinary lobbies, 198 games, seeds 7001–7099 | 84 to 114 | – | 83 to 115 |

**Result:** still behind the old bots. Turning off any one part of the first version didn't clearly fix it, but those runs shared seeds, so part of the gap may be those seeds.

**Spare core cards** (user, 2026-12-22): once every core slot is filled, a second copy or an earlier stage is judged by its stats like any other Pokémon, unless the build wants several. Before, a bot sold a 74/66 Bellibolt to cycle, and kept a spare Bombirdier and a Drifloon.

**Mart item power** (user, 2026-12-22; much of Flying's growth): an item's score counts the player's extra item stats for every Pokémon it reaches, and each Corviknight repeat. Rookidee, Farfetch'd, Tadbulb, Applin and Hydrapple are cycled in any build once the bot uses 3 items or more a turn, worth more the more it uses.

With both: 71 to 91 wins with Flying always in the lobby (seeds 8001–8081) and 96 to 102 in ordinary lobbies (seeds 7001–7099). Bots that lean to `feathers` finish it more often (31% against 24%) and place 2.71 with it against 3.03.

**Free items** (user, 2026-12-22): Pearl, Pretty Feather and Odd Keystone pay themselves back, so they are bought and used before anything else (`PAYS_BACK`): they count as ₽ spent, ₽ gained and an item. Shellder, which gives a Pearl, is cycled in every game. With this: 99 to 99 wins in ordinary lobbies (seeds 7001–7099), 64 to 98 with Flying always in the lobby (seeds 8001–8081).

**Unfinished Feathers games, replayed** (seeds 8001–8030, the 8 read placed 6th or 7th):
- Most level on turns 7 and 8 in a row, buy 0 to 3 Pokémon in the two turns together and lose 10 to 17 life a turn. Cycling starts on turn 9. The normal level curve does this, not the Feathers rush: without the rush 7 of the 8 games play the same turns.
- From turn 9 they cycle 2 to 6 Pokémon a turn and reroll 0 or 1 times, so they rarely see the piece they lack.

**Both fixed** (user, 2026-12-22):
- **Every `cycle` build:** with its engine on the field, a bot that levelled last turn cycles this turn instead of levelling again.
- **`feathers`** (`fuel.seeks`): until every core slot is filled, it cycles only what gives something back (a Pokémon, an item, ₽, rerolls or item power) and rerolls with the rest. After that it cycles anything.

With both: 109 to 89 wins in ordinary lobbies (seeds 7001–7099, average place 4.44 against 4.56) and 78 to 84 with Flying always in the lobby (seeds 8001–8081). Bots that lean to `feathers` finish it 35% of the time against 26%. These seeds were used throughout the review, so fresh ones may come out lower. Unfinished ones still place 5.67.

**`salamence`** (user, 2026-12-22; replayed games showed bots running it with 1 or 2 Dragons):
- **Dragons:** the 3 strongest besides the core are kept like helpers, and missing ones are bought ahead of other types (`needs`).
- **Debuts:** with Salamence on the field, it rerolls for them before it buys ordinary items (`digs`).
- Asking for Terapagos before the build counted as running made it nearly vanish (19 of 648 bots ended on it, 164 of the old ones): `garchomp` and `dragonite` count as finished on one card and took over.

Against the bots of `main` before it: 82 to 80 wins with Dragon always in the lobby (162 games, seeds 9101–9181) and 100 to 98 in ordinary lobbies (198 games, seeds 9201–9299). Bots that lean to it place 3.77 against 3.93; with both core cards 1.90 (20 bots) against 2.71 (24).

**`garchomp`** (user, 2026-12-22):
- It keeps every Garchomp: each uses its own Dragon Fang.
- With Garchomp out, Tyrantrum's Activate goes to it, before any item is bought.
- Garchomp stands left-most, even with Taunt, and gets no item that gives Taunt while another Pokémon can take it.
- A Garchomp counts as 4 items a turn for item power, so Farfetch'd, Rookidee and Applin are cycled.

Against the bots of `main` before it: 75 to 87 wins with Dragon always in the lobby (162 games, seeds 9501–9581) and 102 to 96 in ordinary lobbies (198 games, seeds 9601–9699), so level overall. Fewer bots lean to it (54 against 111) and they place 2.54 against 3.46; with both core cards 1.50 (30 bots) against 2.07 (43).

**`dragonite`** (user, 2026-12-22):
- Every Dragonite is bought and kept, and one in the Mart is bought and played before a held item is used.
- With it on the field, an item is worth 3 more for each Dragon (at most 15), and less above ₽2: the same ₽ would pay for more items.
- **Any build:** Dragonair stands between the two best Dragons that aren't Tyrunt. Rare Candy isn't used on a core card. Rookidee and Applin raised for item power are cycled, not held for a build the AI doesn't lean toward.

Against the bots of `main` before it: 81 to 81 wins with Dragon always in the lobby (162 games, seeds 9801–9881) and 94 to 104 in ordinary lobbies (198 games, seeds 9901–9999, average place 4.53 against 4.47). 27 bots got both core cards (place 1.70), against 16 (1.75).

**Cycling with Flying types in any build** (user, 2026-12-22):
- With Pelipper, Tornadus, Drifblim or Braviary on the field, Flying Pokémon are bought to cycle before any reroll, whatever the build and even while it hunts its last piece. The Flying core cards it lacks are worth 8 more, and stay.
- Swablu is cycled in every build: it sells for what it cost. Doduo only with one of those four on the field.
- In 30 games with Flying always in the lobby (seeds 9951–9980, from Badge 4), bots with one of the four in another build bought 1.3 Flying Pokémon a turn, up from 0.6, and passed over 0.5 they could afford, down from 2.1. They rerolled 1.2 times a turn, down from 2.6.

Against the bots just before it: 76 to 86 wins with Flying always in the lobby (162 games, seeds 10001–10081, average place 4.51 against 4.49) and 100 to 98 in ordinary lobbies (198 games, seeds 10101–10199).

**`blast`** (user, 2026-12-22):
- **Core, 5 slots:** Blacephalon; Darmanitan or Volcarona; the other; Ditto or Ninjask; the other. It starts and runs on the first two. Volcarona caps higher than Darmanitan: its buff goes to the whole field, where one big Pokémon falls to Toxic or Bouffalant.
- Darmanitan grows by about +22/+22 a fight with Blacephalon, +45/+45 with Ninjask, +89/+89 with Ninjask and Ditto (test fights).
- It keeps a second Blacephalon, cycles Numel, and once it runs, levels to Badge 6 while it lacks Volcarona (`late`).
- **Any build:** a core Aftermath with Taunt stands left of every other Aftermath when Ninjask or Accelgor is on the field, so they trigger it.
- **Tried and left out:** rerolling for the missing core before ordinary items. It found no more of them.

Against the bots of `main` before it: 86 to 76 wins with Fire always in the lobby (162 games, seeds 10301–10381) and 100 to 98 in ordinary lobbies (198 games, seeds 10401–10499). 49 bots leaned to it (place 3.33), against 17 (3.12). With every bot new (30 games, seeds 10201–10230), Volcarona was on the field in 37% of its turns, Ditto and Ninjask in 17% each.

**`selfburn`** (user, 2026-12-22; it was the most common Fire start, 63 of 240 bots, at an average place of 5.21):
- **Core, 4 slots:** Charizard; Vulpix or Ninetales; Ninetales; Larvesta. It starts on Charizard alone and runs on the first two. Vulpix is a helper beside Ninetales.
- It keeps every Charizard, cycles any Fire Pokémon with Larvesta or Charmander on the field, and levels to Badge 5 while it lacks Larvesta (no measurable difference; a bot had sat at Badge 3 until turn 13).
- Test turns (six Fire Pokémon, 4 items, then a Numel): nothing from the items without Charizard, +48 Atk and HP with one; the Numel then gives +6, or +37 with Ninetales and Larvesta.

Against the bots of `main` before it: 85 to 77 wins with Fire always in the lobby (162 games, seeds 10601–10681, average place 4.54 against 4.46) and 102 to 96 in ordinary lobbies (198 games, seeds 10701–10799). 52 bots leaned to it (place 4.02), against 199 (4.38). Larvesta and a second Charizard are still rare.

**`martbuff`** (user, 2026-12-22; only 3 of 240 bots had both old core cards):
- **Core, 3 slots:** Oricorio; Larvesta or Ho-Oh; the other. It starts on Oricorio alone, and runs with one of the two and 2 Fire Pokémon besides Oricorio (Ho-Oh makes another Fire Pokémon Incinerate).
- **Oranguru is not core**, since the build works without it, but it is the build's `best` helper: once the build runs it scores above a second Ho-Oh, and goes in over any Pokémon that isn't a core piece, whatever its stats. Before, a full field of 30/30s made the bot reroll past it.
- It keeps every Ho-Oh, cycles any Fire Pokémon with Larvesta or Charmander out, and levels to Badge 6 while it lacks Ho-Oh.
- Test turns (5 items, 3 rerolls, 2 Fire plays; Atk and HP gained on turns 1 to 4): Oricorio and Ho-Oh 89, 167, 253, 316; with a second Ho-Oh 167 to 633; with Oranguru 277 to 1193; Oricorio and Larvesta 60 to 150. A second Oricorio adds nothing.

Against the bots of `main` before it: 88 to 74 wins with Fire always in the lobby (162 games, seeds 10901–10981, average place 4.44 against 4.56) and 103 to 95 in ordinary lobbies (198 games, seeds 11001–11099). All-new games (seeds 10801–10830): Oricorio with a payoff on the field for 18 turns, up from 8, Oranguru on 22% of them. Still rare: 6 of 240 bots.

**`tide`** (user, 2026-12-22; no bot of 240 leaned to it, as it needed two Badge 6 cards and Kyogre):
- **Core, 3 slots:** Kyogre; Tapu Fini or Greninja; the other. It starts on Kyogre alone and runs with one of the two.
- It goes to Badge 6 as soon as it has Kyogre, and is now a `cycle` build: each Frogadier is played for its Echoed Voice, not held for a triple.
- Wailmer gets the best TM first: Brine or Aqua Ring while it lacks the keyword, else Echoed Voice.
- A second Greninja goes in whatever its stats (`best`), like Oranguru in `martbuff`.
- Quaxwell, the other Water card that uses a TM in combat, stays a helper: with Kyogre it wins 32% of even fights at 30/30 and none against Pokémon 10% bigger (Tapu Fini and Kyogre: 100% of both). What it brings is about one random TM a fight, for the next turn.
- Test fights (seven equal Pokémon; how much bigger the enemies can be): Tapu Fini and Kyogre 70% at 30/30 and 20% at 100/100; with 2 Greninja after 30 Echoed Voices 280% and 80%.

Against the bots of `main` before it: 83 to 79 wins with Water always in the lobby (162 games, seeds 11301–11381, average place 4.53 against 4.47) and 97 to 101 in ordinary lobbies (198 games, seeds 11401–11499). 24 bots leaned to it (place 2.92) against 1; the 8 that got Kyogre with a payoff placed 1.38. Two in three never find the payoff.

**`suicune`** (user, 2026-12-22):
- **Core:** Suicune; Quaquaval, whose TM gives a Water Pokémon every turn; a second Suicune, which goes in whatever its stats (`best`). It runs on Suicune alone.
- It rerolls for Water before it buys ordinary items (`digs`), while it is the build that leads.
- What is in the hand (TMs, Gems, items) is used before a Water Pokémon is played, since Suicune counts it. Most items still come after the first Water (4.7 of 7.4 a turn): they are bought or handed out later in the turn. Holding Water back for them was not built; it is worth about 1/1 for every 3 items, a play.
- **Of two finished builds, the one with more core cards in place now leads**, for every build. Before, list order decided, so a lone Suicune could take over a field with a finished 3-card build.

Same 30 all-new games before and after (seeds 11501–11530), a turn with Suicune on the field: Water played 1.9 to 3.6, turns without any 19% to 3%, Suicune's gain 109 to 161 Atk and HP, two Suicunes on 9% to 25% of turns, Quaquaval on 0% to 48%.

Against the bots of `main` before it: level. 159 to 165 wins with Water always in the lobby (324 games, seeds 11601–11681 and 11801–11881) and 102 to 96 in ordinary lobbies (198 games, seeds 11901–11999). Bots that leaned to it placed 3.24 against 2.83 and 3.17 against 3.11.

**`wishiwashi`** (user, 2026-12-22; 41 bots of 240 saw it, 10 fielded it, none with Ditto):
- **Core:** Wishiwashi; Ditto; a second Wishiwashi, which goes in whatever its stats (`best`). It runs on Wishiwashi with 3 other Water Pokémon. A lone Ditto no longer leans to it.
- Withdraw (Taunt) and Aqua Ring (Sturdy) go on a Wishiwashi that lacks them, so it faints first, and twice. The first Froakie and Alomomola stay on the field for that; later copies are cycled.
- Water Pokémon with a TM are cycled: the TM counts as an item used.
- Test fights (seven 60/60, 45 items used, 100 fights) against enemies twice as big: Wishiwashi and Ditto 0%, two and Ditto 64%, one with Taunt and Sturdy and Ditto 100%. With 2 other Water Pokémon, 0% even at 20% bigger.

- The first Froakie and Alomomola also go in whatever their stats (`best`).
- **A second finished build no longer costs the first its core**, for every build: of two finished builds with as many core cards in place, the bot keeps the one it was playing, and the best copy of the other's core cards stays like a helper. Before, a lone Suicune tied with Wishiwashi, won on list order, and Wishiwashi was sold.
- Tried and left out: rerolling for Ditto before ordinary items (`digs`). The bots rerolled no more than before, and Ditto was still seen on 2 or 3 of about 40 turns.

Same 60 all-new games (seeds 12001–12060), first version and this one: the build ran on 39 and 54 turns, Wishiwashi had Taunt on 54% and 65% of them, and Sturdy on 13% and 43%. It fainted in 33 of 39 fights with the first version.

Against the bots of `main` before it: level. 82 to 80 wins with Water always in the lobby (162 games, seeds 12101–12181) and 97 to 101 in ordinary lobbies (198 games, seeds 12301–12399). 16 bots leaned to it (place 4.12) against 26 (3.62). Ditto beside it is still rare.

### Build review: `bucks` (2026-12-22)

30 all-new games (seeds 15001–15030, Grass always in): no bot finished it and one leaned to it for a turn. It wanted 3 Deerling or Sawsbuck held at once, which 3 of 240 bots ever had, since the build sells them. A sale counted as almost nothing, however many had been sold.

- **Core and start:** as above, from the user. The core was Deerling, Sawsbuck and Petilil.
- **A sale is worth what it gives** (`saleGain`), in every build: the improved buff times the Pokémon it reaches, and Ivysaur's gain. From 18 Atk and HP on, a running build buys Deerling and Sawsbuck like its own fuel, and any full field sells them once that beats their bodies.
- **Bucks sells before the field is full,** with 3 others there. It rerolls for Deerling before ordinary items and fillers, and freezes one it can't pay for.
- **From turn 8** a fresh Stalwart Pokémon is judged by its stats: a bot had sold a 61/81 Wingull for a 3/3 Bagon.
- **`tempo`:** any other finished build leads over it.

Same 30 games after: 16 bots played it from turn 3 to 6, with an average place of 2.81. Their field was ahead of the average bot's up to turn 10 and behind on turns 11 to 15, which fits a build that is strong early. Of the 16, 11 ended on another build.

Against the bots of `main` before it: 80 to 82 wins with Grass always in (162 games, seeds 15101–15181; place 4.42 to 4.58), and 99 to 99 in ordinary lobbies (198 games, seeds 15301–15399; place 4.48 to 4.52). 51 bots played it, with an average place of 3.57; 3 of the old ones did.

### Build review: `surge` (2026-12-22)

30 all-new games (seeds 16001–16030, Grass always in): 26 of 240 bots finished it, with an average place of 2.77. Another 32 leaned to it and never found Venusaur; none of them saw one in a Mart, and 8 held 2 or more Ivysaur. 21 of the 26 got it by a triple or an effect, not from the Mart.

- **`triple`:** Ivysaur is bought like a core piece from its first copy on, and Ogerpon as the third copy. The AI hunts for it only with 2 in hand: hunting from the first one left weak fields.
- **`digs`:** with Venusaur on the field, it rerolls for Grass before ordinary items.
- **A second Venusaur** goes in whatever its stats (`best`, `many`). One bot had sold two in a turn.
- **`needs`:** 4 other Grass Pokémon. **Tapu Bulu** is a helper.

Same 30 games before and after: Venusaur came on turn 11.4 and 10.4. In the turns the build led with it on the field, the bot bought 1.5 and 2.2 Grass Pokémon and 2.7 and 1.1 items, and two Venusaur stood on 2 of 48 turns and 11 of 84. A field with Venusaur was 1.00–1.17 times the average bot's on turns 12 to 16 before, and 1.15–1.26 times after. On turns 9 to 11 it was less far ahead than before (1.16–1.19 times, from 1.31–1.48), and on turns 10 and 11 bots still without Venusaur fell behind (about 0.9 times).

Against the bots of `main` before it: 75 to 87 wins with Grass always in (162 games, seeds 16101–16181; place 4.57 to 4.43), and 96 to 102 in ordinary lobbies (198 games, seeds 16301–16399). In the Grass games, half of that gap (63 to 69 wins) is between bots that never leaned to it. Those that did placed 4.47 (133 bots) and 4.25 (144).

### Build review: `shopbuff` (2026-12-22)

30 all-new games (seeds 17001–17030, Grass always in): 1 of 240 bots finished it, on turn 16. 23 had Lilligant standing and 8 Tapu Bulu, almost never both, and they often sold the first one the turn it came.

- **Core** (user, 2026-12-22): one that grows the Mart (`GROWERS`: Indeedee, Lilligant), then one that takes the growth (`TAKERS`: Tapu Bulu, Tropius), then the other grower. It commits with the first two.
- **A grower is worth its growth** (`growerValue`), in any field with 2 other Grass Pokémon, up to turn 15.
- **`triple`:** Petilil is collected for Lilligant once the build has started.
- **Items:** Miracle Seed, Pokéblock and Jungle Healing count for more while the Mart is grown, Big Root counts what it would give, and with Lilligant every item does. Pokéblock, Nature Power and Poké Flute go on a Grass Pokémon.
- **Tropius** is used every turn it can be paid for, on the biggest Mart Pokémon (`prisonBuy`), in any build.
- **`digs`:** it rerolls for Grass before ordinary items, but not with Lilligant, whose items are fuel.
- **Slot 7, for every build:** a cycled Pokémon clearly stronger than the weakest one kept takes its place, and that one is sold. Bots sold a 106/107 Maractus a step after buying it.

Same 30 games after: 23 bots finished it, on turn 11.5 on average, with an average place of 3.39.

Against the bots of `main` before it: 85 to 77 wins with Grass always in (162 games, seeds 17101–17181; place 4.60 to 4.40), and 93 to 105 in ordinary lobbies (198 games, seeds 17301–17399). 68 of the new bots finished it (place 3.63) and 5 of the old ones. Of the 159 that leaned to it, 91 never finished it.

### Build review: `gems-okidogi` (2026-12-22)

30 all-new games (seeds 18001–18030, Fighting always in): 3 of 240 bots finished it. Trial fights on made-up fields (1,000 each, the same foes): Toxicroak and Okidogi won 22% with Okidogi on the right, where bots put it, and 82% with it on the left; 94% with Ditto too, 96% with Kyogre.

- **Core** (user, 2026-12-22): Okidogi first (`lead`), then one of `GEM_BOOSTS` (Toxicroak, Kyogre, Ditto), and a second one stays worth finding. It is finished with 3 other Fighting Pokémon.
- **Order:** Okidogi goes first on the field, behind only Ninjask, in any build.
- **Choose One** is no longer random (`chooseOne`): the lasting Gem bonus for a field that uses Gems, 4 Gems with Lucario; Atk and HP kept level for Gem Day and Farfetch'd; Throh's ₽ up to turn 12; Quick Claw's later option unless near death; Enigma Berry by total stats; a Pokémon from Mystery Gift.
- **`triple`:** Croagunk is collected for Toxicroak once Okidogi is there.
- **The Gem bonus counts** (`gemValue`) for Okidogi, Toxicroak, Annihilape, Machamp and Primeape. Mankey, Timburr, Buzzwole and Gem Day are worth more to a field that uses Gems (`usesGems`).

Same 30 games after: 5 finished it, on turn 11.2 on average, with an average place of 2.8. It stays rare: it needs an Okidogi, and only about 1 bot in 11 ever has one.

Against the bots of `main` before it: 76 to 86 wins with Fighting always in (162 games, seeds 18101–18181; place 4.56 to 4.44), and 105 to 93 in ordinary lobbies (198 games, seeds 18301–18399). 10 of the new bots finished it (place 2.50), and 5 of the old ones (3.40).

### Build review: `gems-annihilape` (2026-12-22)

30 all-new games (seeds 19001–19030, Fighting always in): 1 of 240 bots finished it. Annihilape's Gems go to every friend, of any type, but only when a Pokémon with Charge attacks. Trial fights on made-up fields (500 each, Gem bonus +3/+3) of Annihilape with Toxicroak: 0% won with 0 or 1 Charge, 73% with 2, 81–82% with 3 or 4. With 4 Charge: Kyogre as the partner 85%, a second Annihilape 86%, no partner 36%.

- **Core** (user, 2026-12-22): Annihilape first, then one or two of `CHARGE_BOOSTS` (Toxicroak, Kyogre, a second Annihilape: `copies`). It runs on Annihilape alone while it looks for them (`commit`).
- **`needs.charge`:** it is finished with 3 other Pokémon with Charge, of any type, and starts with 2, only once Annihilape is there (`gate`).
- **Annihilape is worth its Gems** (`gemValue`), by the Pokémon with Charge on the field; with fewer than 2 it is not bought over anything (`NO_CHARGE`).
- **Primeape** is collected for its triple once 2 Pokémon with Charge are on the field and no build runs (`primeapes`). Pokémon with Charge are worth more beside an Annihilape.
- **Any build with 3 Charge** takes Annihilape as a helper, and keeps it while there are 2. On real `garchomp` fields, a plain 5/5 one in place of the weakest Pokémon without Charge raised wins from 14% to 44%, 25% to 52% and 13% to 51%; one field did worse with it (86% to 73%).

Same 30 games after: still 1 finished it. 4 Annihilape were bought, not 12, and the 8 bots that held one placed 2.75 on average, not 3.70.

Against the bots of `main` before it: 87 to 75 wins with Fighting always in (162 games, seeds 19101–19181; place 4.45 to 4.55), and 96 to 102 in ordinary lobbies (198 games, seeds 19301–19399). Only 2 of the 648 new bots leaned to the build. It stays very rare: few fields hold 3 Pokémon with Charge by the time a Badge 6 card shows up.

**Second pass** (user: "Keep tuning annihilape"). The build is too rare for ordinary matches to judge, so every bot in a game was given the same field: 30 games each, 4 new bots against 4 of `main` in both seatings.

- **Leaning before Annihilape, on 3 Pokémon with Charge, loses:** from a turn-7 field with 3 Charge, place 4.77 to 4.23. It holds small bodies for turns. Not kept, with or without levelling to Badge 6 first.
- **Running on Annihilape alone** (`commit: 1`; before that it also waited for a partner) is kept: place 4.40 to 4.60 from turn 7 (36 to 24 wins), and 4.43 to 4.57 from a turn-10 field that has Annihilape (32 to 28 wins).
- From that turn-10 field, 44 of the 47 bots alive on turn 13 still had it, with 2.6 Pokémon with Charge.

### Build review: `lucario` (2026-12-22)

30 all-new games (seeds 20001–20030, Fighting always in): 3 of 240 bots finished it, and with Lucario out from turn 8 on they used 0.8 Gems a turn. What five Gem cards (2 Riolu, 2 Hawlucha, Mankey) give in Atk + HP with Gems at an extra +1/+1: 56 without Lucario, 104 with one or two, 152 with a Shiny one; beside Lucario, 134 with Terapagos, 141 with Miltank, 160 with Feraligatr, 207 with Oranguru, 280 with Oranguru and Miltank. A real turn finds about 1 Gem card, not 5.

- **Core** (user, 2026-12-22): Lucario, then one of `GEM_GIVERS` (Oranguru, Miltank, Feraligatr); a second one or Terapagos stays worth finding. The user approved Terapagos as a partner too, but it "finished" the build on Dragon fields without a Gem card, so it fills only the third slot.
- **`gate`:** it starts with Lucario and 3 other Fighting Pokémon, or a partner and 1; it is finished with 2. With one Lucario enough to start, 60 of 240 bots leaned to it, at place 4.6.
- **Fuel:** each Gem card counts for the Gems it gives (`gemsGiven`, `gemFromHand`), any Fighting Pokémon is fuel beside Miltank, and it rerolls for them before ordinary items (`digs`).
- **`single`:** a second Lucario on the field is judged by its stats; copies are still held for the triple.
- **The lasting bonus** (`gemPoint`): Mankey takes it with Lucario too while it gives more than 4 Gems now, up to about turn 13. Gem Day is used before any Gem, and Expert Belt goes on Lucario.

Same 30 games after: 7 finished it, on turn 10.9 on average, with an average place of 3.43.

From the same turn-8 field for every bot (Lucario, Miltank, 4 other Fighting Pokémon, Snorlax; 30 games, seeds 20201–20230): place 4.21 to 4.79 against the bots of `main` before it, and 39 to 21 wins.

In whole games: 87 to 75 wins with Fighting always in (162 games, seeds 20101–20181; place 4.45 to 4.55), and 102 to 96 in ordinary lobbies (198 games, seeds 20301–20399). The build is rare there: 7 of 648 new bots finished it, at place 5.00.

Second pass (2026-12-22), each change against the version before it, from the same turn-8 field (30 games each):

- **Rerolls past other types** (`digsGems`) while it can pay for a reroll and a buy, unless the card is worth 24 or fills a slot: 4.07 to 4.93, 44 to 16 wins with Miltank out; 4.19 to 4.81, 35 to 25 with Feraligatr in its place. A Gem field buys 2.3 to 3.9 Fighting Pokémon a turn instead of 1.5 to 2.8, and 0.4 to 1.1 of other types instead of 1.7 to 3.2.
- **Tried and dropped:** a slot of its own for Oranguru, with levelling to Badge 6 for it (4.78 to 4.22) and without (4.48 to 4.52).

Everything together against the bots of `main`: 3.82 to 5.18, 47 to 13 wins from the same field (seeds 20901–20930); 82 to 80 with Fighting always in (162 games, seeds 20701–20781); 104 to 94 in ordinary lobbies (198 games, seeds 20801–20899). In the 30 review games: 7 of 240 finished it, average place 3.29.

### Build review: `overflow` (2026-12-22)

30 all-new games (seeds 21001–21030, Dark always in): none of 240 bots finished it, 2 leaned to it, and Spectrier was sold 16 times out of 18.

- **Order** (user, 2026-12-22): the summoner stands right of the left-most Ninjask, which attacks first and triggers it while the field is full. In 500 trial fights a row, with Spectrier, Ditto, Hoopa and two bodies: 6.6 overflows and 85% wins, against 4.7 and 68% with Houndoom left of Ninjask, 4.2 and 64% without Ninjask, 3.0 and 47% without Ditto.
- **Taunt** (user, 2026-12-22): the summoner gets none before it has Sturdy. The trials did not show the harm: Houndoom with Taunt and no Sturdy won 98%, since it overflows when knocked out too and guards the rest. Sturdy alone changed nothing (85%): the field is full of Zubat, so there is no room to come back.
- **Summoner:** Houndoom (3 Zubat), then Houndour, Beedrill, Vespiquen, Mienshao (2 each, 66% to 74%). Hoopa summons one: 10%. Haunter and Honedge are no longer helpers. Accelgor is the best helper (13.3 overflows, 100%).
- **Start:** Spectrier leads; it runs with Ninjask and a summoner, and rerolls for Ditto. When it needed all four, bots gave the build up after a turn: 4.81 to 4.19, 13 to 47 wins (30 games from the same field without Ditto).
- **Only with Dark and Bug in the lobby:** Ninjask is Bug.
- **Not built, to decide:** Spectrier triggers in the shop too. Spinda on a Houndoom gives the rest of a full field +50 Atk + HP, +125 with Ditto, +250 with a second Spectrier; Kricketune +30. A Houndoom can't come back to a full field, so this breaks the rule that knock-outs outside combat hit only Pokémon that come back.

Against the bots of `main` from the same turn-11 field with Dark and Bug in (30 games each, seeds 21601–21630): 4.04 to 4.96 and 56 to 4 wins without Ditto, 3.98 to 5.02 and 54 to 6 with it. In whole games: 89 to 73 wins with Dark always in (162 games, seeds 21401–21481), 101 to 97 in ordinary lobbies (198 games, seeds 21501–21599). It stays very rare: 3 of 648 new bots finished it, at place 2.33.

### Build review: `attack` (2026-12-22)

30 all-new games (seeds 22001–22030, Dark always in): 10 of 240 bots finished it, at place 1.6, and 34 leaned to it (3.76).

**It is short of bodies, not Atk.** Trial fights with Absol, Honchkrow, Houndoom, Honedge and Hoopa plus two more, all Dark Pokémon at +45 Atk against bodies at +55: 94% wins with a second Houndoom and Houndstone, 84% with a second Hoopa, 73% with a second Honchkrow, 52% with Doublade and Murkrow, 28% with Ninjask in the front.

- **Built:**
  - `DARK_BODIES`: a Dark Pokémon counts for the bodies it brings (Houndoom 3; Houndour, Houndstone and Hoopa 2; Honedge, Haunter and Gastly 1), more as the lasting Atk grows.
  - Spiritomb and Spinda are cycled when a knock-out gives Atk (Honchkrow: +3 for any Aftermath; Absol: +6), the best target first.
  - On a full field they count the slot that is about to be sold. They used to wait in the hand: on 29 of 137 turns before, 11 of 167 after.
- **Tried and dropped** (wins of 60, from the same turn-9 field with Honchkrow, against the bots of `main`):
  - Honchkrow as the lead of the core, with 3 Dark Aftermath Pokémon: 18 to 42. In whole games it was finished twice as often without a stricter start, but won 72 to 90; with stricter ones 80 to 82 and 85 to 77.
  - Rerolling for fuel before ordinary items (`digs`): 22 to 38. These Pokémon want the HP that items give.
  - Looking for a second Honchkrow: 26 to 34, and 31 to 29 on top of what was built.

Against the bots of `main` from that field: 68 to 52 wins, place 4.31 to 4.69 (60 games, seeds 22601–22630 and 22901–22930). In whole games it is even: 78 to 84 with Dark always in (162 games, seeds 22701–22781), 101 to 97 in ordinary lobbies (198 games, seeds 22801–22899). In the review games 11 bots finished it, at place 1.82.

### Build review: `eternal` (2026-12-22)

30 all-new games (seeds 23001–23030, Dark always in): 4 of 240 bots finished it, at place 2.75, though 75 had an Alolan Rattata out.

Trial fights, 3 Rattata after 6 knock-outs and other bodies at +8, against bodies at +20: with Aegislash 3.4 Rattata knocked out and 0% wins, with Hoopa 4.9 and 7%, with both 5.4 and 24%, with Haunter as well 5.6 and 46%, with 2 Hoopa 6.0 and 70%, with both and Sturdy on all 3 Rattata 7.0 and 84%.

Each change on its own, from the same turn-8 field with 2 Rattata (30 games each, seeds 23101–23130):

| Change | Against | Place | Wins |
|---|---|---|---|
| Core Rattata and Hoopa, from 2 Rattata on (`gate`) | `main` | 4.19 to 4.81 | 35 to 25 |
| Hoopa and Aegislash valued by the Rattata they summon (`rattataValue`) | `main` | 4.41 to 4.59 | 33 to 27 |
| A second Hoopa (`best`) | the new core | 4.44 to 4.56 | 33 to 27 |
| Karen's Sturdy and Aqua Ring on the biggest Rattata, Haunter +6 | the new core | 4.49 to 4.51 | 36 to 24 |
| Levelling to Badge 5 for Hoopa (`rush`), dropped | the new core | 4.56 to 4.44 | 28 to 32 |

The first four together against `main`: 4.42 to 4.58 and 32 to 28 wins from that field (seeds 23201–23230); 103 of 240 found a Hoopa, against 73. (Finished counts don't compare: 79 to 23, but the old core also needed Aegislash.) In whole games 91 to 71 wins with Dark always in (162 games, seeds 23301–23381; place 4.50 each) and 98 to 100 in ordinary lobbies (198 games, seeds 23401–23499).

### Build review: `debuts` (2026-12-23)

30 all-new games (seeds 24001–24030, Electric always in): 3 of 240 bots finished it, at place 2.0. 31 had a Raichu, 13 kept it on the field, 4 of those with something to repeat it.

Atk + HP the field gains in a turn, with 3 different keywords on it: Raichu beside Electivire or with Audino 150, with Terapagos too 300, 2 Raichu beside Electivire 300, with Audino as well 450, with Terapagos or Castform instead 600. Each more keyword is +30 a Raichu Debut.

Each change on its own, from the same turn-9 field with a Raichu (30 games each, seeds 24101–24130):

| Change | Against | Place | Wins |
|---|---|---|---|
| Core Raichu, and Electivire or Audino; it starts on Raichu (`lead`) | `main` | 4.35 to 4.65 | 29 to 31 |
| A second Raichu, Electivire, Terapagos, and Castform beside Electivire (`best`, `only`) | the new core | 4.38 to 4.62 | 32 to 28 |
| Raichu valued by the Pokémon and keywords on the field (`raichuValue`) | the new core | 4.41 to 4.59 | 29 to 31 |
| New keywords valued (`keywordValue`), Raichu played last | the new core | 4.34 to 4.66 | 37 to 23 |

Together against `main`: 3.98 to 5.02 and 39 to 21 wins from that field (seeds 24201–24230); 51 of 240 found an Audino, against 22. (Finished counts don't compare: 82 to 28, but the old core also needed Electivire.) In whole games with Electric always in, 125 to 145 wins and place 4.53 to 4.47 (270 games in two runs, 52 to 68 and 73 to 77, seeds 24301–24360 and 24361–24435); 95 to 103 and 4.50 each in ordinary lobbies (198 games, seeds 24501–24599). Valuing Raichu only while its build is on made no difference (74 to 76).

**Second pass (2026-12-23).** Replays: once the build ran, its field grew no faster than the others' from turn 13 on. It kept Mareep, Yamper and Pikachu as helpers, sold Machamp, and had fewer different keywords than the other bots (1.6 to 2.0). With only useful helpers, and any new keyword one of them, it has 3.2. Against the version above, 4.33 to 4.67 and 39 to 21 wins from the same field (30 games, seeds 24701–24730). Against the `main` before both passes: 4.18 to 4.82 and 36 to 24 from that field (seeds 24801–24830), 4.44 to 4.56 and 111 to 87 with Electric always in (198 games, seeds 24901–24999), 107 to 91 in ordinary lobbies (198 games, seeds 25001–25099).

**Third pass (2026-12-23).** From a field with a Raichu, 34 of 144 bots found a repeater in time. The rest often saw one and left it: a missing core piece was bought first only when the build had a 25% chance of being finished, even with that piece in the Mart. Now a card that finishes a build is bought whatever the chance was, in every build, while no build runs (`finishes`): 48 of 144 (seeds 25501–25518). Against the second pass, 4.31 to 4.69 and 36 to 24 wins from that field (seeds 25601–25630); no difference in ordinary lobbies, where it seldom comes up (202 to 200 wins, 402 games, seeds 25701–25901). Against the `main` before the three passes: 3.95 to 5.05 and 41 to 19 from that field (seeds 25901–25930), and even with Electric always in (4.49 to 4.51, 49 to 53 wins, 102 games, seeds 26001–26051).

Tried and dropped: rerolling for its Debuts before items (`digs`, 32 to 28), collecting Pikachu for a triple (30 to 30), and a third core slot for a second repeater or Terapagos (32 to 28, then 55 to 65 on new seeds).

### Build review: `aftermath` (2026-12-23)

30 all-new games (seeds 26101–26130, Bug always in): 8 of 240 bots finished it, at place 2.75; 20 ever had a Vikavolt.

Trial fights (300 to 400 each) against plain bodies, by what the lasting buff gains in a fight:

- **Vikavolt has to be knocked out early.** Without a repeater it gains +6 wherever it stands, but at the far left the field won 91% of fights, against 59% on the right, where bots put it. With Accelgor it wins 100% on the left. Behind Ninjask is best (+11); in front of Ninjask it is gone before Ninjask attacks (+6).
- **Repeaters:** +11 with Ninjask, +12 with Accelgor or Ditto, +14 to +17 with Ninjask and Accelgor, +15 to +20 with Ninjask and Ditto, about +30 with all three.
- **Sturdy on Vikavolt** (Shelmet): +11 without a repeater, +17 with Ninjask.
- **Taunt** on Ninjask, or on Vikavolt beside Ninjask, costs the second trigger.
- **Bugs that summon** gain the most, since every body has the buff: in the last slot of a grown field, Beedrill won 100%, Vespiquen 89%, Rabsca 86%, Centiskorch 73%, against 26% to 30% for Pinsir, Charjabug, Sizzlipede and Pheromosa.

**Built:**

- **Core:** Vikavolt leads and is enough to run, with 3 other Bugs (`needs`). It starts on Vikavolt or 2 Charjabug, and Charjabug is collected for the triple.
- **Best:** a second Vikavolt, Ninjask or Accelgor goes in whatever its stats. Nincada and Shelmet are judged by their stats (`exact`).
- **Order:** Ninjask, then Vikavolt, then the rest.
- **Shelmet** is played for its Sturdy and sold: Vikavolt first, then the Bug that summons the most. Karen's skill and Aqua Ring go the same way.
- **Grown Bugs stay:** from +12 Atk on, only Bugs are cycled. Bots sold a 200/200 Bug to play a small Pokémon in its slot.

Against the bots of `main` (5dcecb6):

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Same turn-10 field with a Vikavolt (seeds 28001–28032) | 64 | 3.91 / 5.09 | 49 / 15 |
| Same turn-8 field with 2 Charjabug (seeds 28101–28132) | 64 | 4.35 / 4.65 | 39 / 25 |
| Whole games, Bug always in (seeds 28201–28280) | 160 | 4.57 / 4.43 | 82 / 78 |
| Ordinary lobbies (seeds 28401–28500) | 200 | 4.53 / 4.47 | 107 / 93 |

Even in whole games, as the build stays rare: 30 of 640 new bots finished it with Bug always in (place 2.37), 20 of the old ones (2.25). In the 30 review games, 15 of 240 finished it, at place 2.07. (Finished counts don't compare fully: the old core also needed a repeater.)

Tried and dropped (wins of 64 from the same field, against the version without it): rerolling for its Bugs before items (`digs`, 33 and 35), collecting Nincada for Ninjask (32), levelling to Badge 6 for Accelgor (`late`, 29), starting only on Vikavolt (29), no cycling of Shelmet and Volbeat (31), and a higher value for Bugs that summon (34).

### Build review: `apm` (2026-12-23)

30 all-new games (seeds 30101–30130, Electric always in): 1 of 240 bots finished it, at place 2; 4 ever had an Ampharos.

Replays, with Ampharos out: the bot gave no value to what a cheap **item** does for it, cycled Pokémon above Badge 3, which Ampharos doesn't count, kept Pokémon that aren't Electric on the field, and held cheap Pokémon in the hand for Pincurchin.

**Built** (all of it but the build's own list works in any build, with Ampharos and 3 other Electric Pokémon on the field: `onApm`):

- **Core:** Bellibolt and Ampharos as before, now with 4 other Electric Pokémon (`needs`). A second Ampharos goes in whatever its stats, and Flaaffy is collected for the triple.
- **Cheap items first** (`ampItem`): an item of Badge 3 or lower for ₽1 or ₽2 is one play, as a Pokémon is for ₽2 after its sale. Every such item counts what it gives the field, up to +20.
- **Rerolls past** Pokémon above Badge 3 that aren't Electric, unless they score 24.
- **Nothing is kept in the hand,** and Luxio and Pincurchin are bought without a target.
- **Ampharos is bought first,** before the hand is used (`beaconFirst`), and valued by the Electric Pokémon on the field (`ampValue`).

Against the bots of `main` (1624902):

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Same turn-10 field with an Ampharos (seeds 36001–36020) | 40 | 4.13 / 4.88 | 24 / 16 |
| Whole games, Electric always in (seeds 36101–36180) | 160 | 4.47 / 4.53 | 81 / 79 |
| Ordinary lobbies (seeds 36301–36380) | 160 | 4.50 / 4.50 | 78 / 82 |

Before `aftermath` was merged, against 5dcecb6: 3.92 to 5.08 and 29 to 11 wins from that field (40 games, seeds 32401–32420), and 197 to 203 wins with Electric always in (400 games, seeds 34001–34100 and 35001–35100). It stays rare: in the 160 Electric games, 14 of 640 new bots had an Ampharos (place 2.07) and 2 finished the build.

Tried and dropped:

- **Ampharos as the lead of the core,** with no way in through Bellibolt: about as good from the same field (3.83 to 5.17), but fewer first places in whole games (233 to 287 over 520 games). Bots stopped picking up Tadbulb and Bellibolt early.
- **Lure Ball and the like on a full field,** as two plays (16 to 24 wins, 40 games).
- **No levelling while Ampharos runs,** on top of that (17 to 23, 40 games).

### Build review: `slitherwing` (2026-12-23)

60 all-new games (seeds 31001–31060, Bug always in): 34 of 480 bots fielded Slither Wing, at place 2.12. They used 1.9 cards a turn on it, with 4.1 Bugs out. They bought Jungle Healing, Tea and Exp. Candy XL, which don't count for it, and used Gems and TMs on other Pokémon. The build counted as finished with a Shelmet or Dunsparce and no other Bugs.

**It wants bodies.** 700 trial fights with Slither Wing, Shelmet, Pinsir, Rabsca, Beedrill, Vespiquen and one more, every Bug at +60/+60, against turn-14 fields at 1.4 times their size: a second Beedrill 72% wins, Vespiquen 61%, Rabsca 59%, Centiskorch 58%, Ninjask 57%, Kakuna 55%, Vikavolt 54%, Pinsir 49%, Accelgor 49%, Ditto 47%. So Ditto and Accelgor are no longer helpers. At +30/+30, six Pinsir won 1%, and Beedrill, Vespiquen, Rabsca and Ditto together 41%.

From the same turn-11 field at Badge 6 (Slither Wing, Rabsca, Pinsir, Shelmet, Kakuna, Machamp; 60 games each):

| Change | Against | Place | Wins |
|---|---|---|---|
| Core, fuel, items, TMs and Gems on Slither Wing, bodies valued (seeds 32001–32030) | `main` | 4.17 to 4.83 | 43 to 17 |
| Two Beedrill whatever their stats, no Ditto or Accelgor, rerolls past other Pokémon (33001–33030) | the line above | 4.40 to 4.60 | 34 to 26 |
| Rerolling past small Bugs too once 6 are out, dropped (36001–36030) | both | 4.54 to 4.46 | 29 to 31 |
| Both that were kept (38001–38030) | `main` | 3.92 to 5.08 | 54 to 6 |

In whole games it is even, as the build is rare: 79 to 83 wins with Bug always in (162 games, seeds 34001–34081; place 4.51 to 4.49) and 98 to 100 in ordinary lobbies (198 games, seeds 35001–35099; 4.48 to 4.52). In the Bug games fewer bots fielded Slither Wing (34 against 59), at a better place (2.26 against 2.78); in ordinary lobbies as many did (28 against 32). A Rabsca or Shelmet alone no longer leans to it: those bots placed 4.33 when they never found Slither Wing.

Tried and dropped: starting the build on 4 Bugs before Slither Wing is there. 13 of 480 bots finished it against 14 without (the same 60 games).

**Second pass (2026-12-23).** Replays: with its field full, the bot still bought 6 Pokémon a turn, most of them cycle cards and small Bugs that give nothing to use on Slither Wing. Now it rerolls past those too (the small Bugs had been tried alone above, without effect, as the cycle cards took the ₽). From the same turn-11 field, 4.2 cards a turn go on Slither Wing instead of 3.6, and the lasting buff ends at +86 instead of +63.

| From the same turn-11 field | Games | Place | Wins |
|---|---|---|---|
| Against the first pass (seeds 46001–46030) | 60 | 4.24 to 4.76 | 40 to 20 |
| Both passes against 5dcecb6 (47001–47030) | 60 | 3.89 to 5.11 | 59 to 1 |
| With the new `aftermath`, against `main` with it (1624902, 50001–50024) | 48 | 3.87 to 5.13 | 42 to 6 |

Together with `aftermath`, against 1624902: even in whole games, 81 to 81 wins with Bug always in (162 games, seeds 52001–52081; place 4.55 to 4.45) and 95 to 103 in ordinary lobbies (198 games, seeds 53001–53099; 4.50 each). From a turn-10 field with a Vikavolt, 25 to 23 (48 games, seeds 51001–51024; 4.38 to 4.62).

**Reaching Slither Wing** is still the limit: bots with 4 Bugs get to Badge 6 on turns 11 to 13. Tried and dropped: going straight to Badge 6 with 4 Bugs and no build running. From a turn-9 Bug field without Slither Wing it won 38 to 10, then only 36 to 24 with a worse place on fresh seeds (4.64 to 4.36), and in whole games it lost 79 to 89. Also dropped: passing over Pokémon that give a single card (22 to 26).

### Build review: `swarm` (2026-12-23)

30 all-new games (seeds 30001–30030, Bug always in): 13 of 240 bots finished it, at place 2.38, and 19 ever had a Golisopod.

**One summoner is too few.** Trial fights against bot fields of turn 10 (400 a row, 101 fields; the other places are plain bodies, at the foes' average stats unless noted, and Golisopod has seen 5 summons):

| Field | Wins |
|---|---|
| Seven plain bodies | 25% |
| A fresh 3/9 Golisopod and Vespiquen | 19% |
| Golisopod, Beedrill, Vespiquen | 59% |
| … with a fresh 4/6 Beedrill | 77% |
| … with a fresh Vespiquen | 69% |
| … with a fresh Ditto | 68% |
| … with a fresh Ninjask, third | 67% |
| … with a second, fresh Golisopod | 65% |
| … with a fresh Heracross | 61% |

By turn 14 the same fresh cards add little until Golisopod has seen about 20 summons. Order, on turn 12: Golisopod left-most wins 40% against 58–60% near the right end; Ninjask third 70%, first 63%. Sturdy on Beedrill or Golisopod adds about 10 points; Taunt on Golisopod costs 20 (35% against 56%).

- **Core, 3 slots:** Golisopod; a summoner; a second one (a copy counts), Ditto or Ninjask. A second Beedrill goes in whatever its stats, and Wimpod and Kakuna are collected for their triples.
- **Start:** Golisopod, or 2 Wimpod. One Wimpod with a summoner made bots hold small bodies for turns.
- **Helpers:** Heracross, Nincada, Accelgor and Wimpod are out: in the trial fights Heracross, Nincada and Accelgor added 0 to 5 points, and as helpers they kept 1/3 bodies on the field.
- **Worth** (`swarmValue`), unless another build runs: Golisopod by the Bugs the field summons, a summoner beside it by its own, Ditto and Ninjask by those they repeat.
- **Order:** Golisopod right of its summoners, Heracross behind it, Ninjask third. Sturdy goes on the summoner with the most Bugs (`sturdyBug`, shared with `aftermath`), and Taunt on anything but Golisopod.
- The turn 8 limit for Golisopod (user) stays. `early` marks it, as a `distinct` build lost it (`gems-okidogi`, the other one with a `lead`, has never had it).

Against the bots of `main` (1624902, with the `aftermath` review), on seeds it wasn't chosen on:

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Same turn-9 field: Golisopod, Kakuna, Vespiquen, Snorlax, Pinsir, Volbeat (seeds 36001–36030) | 60 | 4.26 / 4.74 | 35 / 25 |
| Whole games, Bug always in (seeds 37001–37099) | 198 | 4.46 / 4.54 | 102 / 96 |
| Ordinary lobbies (seeds 38001–38099) | 198 | 4.49 / 4.51 | 103 / 95 |

Whole games are within noise, as the build stays rare: about 1 bot in 13 gets a Golisopod with Bug in, on turn 11 on average. Bots that leaned to it placed 3.04 against 3.79 with Bug in, and 3.13 against 4.29 in ordinary lobbies. Judged by the new core, they finished it about as often: 30 bots against 29, and 16 against 10.

Before `aftermath` was merged, the same changes were stronger from that field (41 to 19 wins, seeds 33001–33030) but slightly behind in whole games (95 to 103 with Bug in, seeds 34001–34099; 92 to 106 in ordinary lobbies, seeds 35001–35099).

**With all four reviews of 2026-12-23 together** (`aftermath`, `slitherwing`, `apm`), swarm took over from a Vikavolt field: 17 to 31 wins (48 games). Now it `yields` to a finished `aftermath` or `slitherwing`, however much of its core is in place. Against `main` with the other three (5851d84), on new seeds:

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Golisopod field, turn 9 (seeds 50001–50024) | 48 | 4.11 / 4.89 | 39 / 9 |
| Slither Wing field, turn 10 (seeds 50101–50124) | 48 | 4.50 / 4.50 | 25 / 23 |
| Vikavolt field, turn 10 (seeds 50101–50124) | 48 | 4.53 / 4.47 | 21 / 27 |
| Whole games, Bug always in (seeds 50201–50260) | 120 | 4.46 / 4.54 | 69 / 51 |

The Vikavolt field is level: 25 to 23 on the seeds before (40101–40124).

Three other versions (committing with one summoner, or starting on one Wimpod) measured the same within noise over 120 games each. The strictest one was kept because one summoner loses to plain bodies.

**Golisopod counts the Bugs you play** (user, 2026-12-23; prototype.md, rule 60), measured with four seats under the new rule and four under the old one:

- **Whole games** (320, seeds 1–40, 101–140, 201–240 and 301–340, each played twice with the seats swapped, Bug always in): even, 160 wins each, place 4.50 each. The bots who had a Golisopod placed 3.13 with the new rule (126) and 3.16 with the old one (114), and it had reacted 8.6 times against 7.6.
- **Scripted** (Beedrill, Vespiquen, Beedrill, Golisopod, Ditto, playing and selling two Bugs a turn): the field draws with seven textless 193/193 instead of 158/158 after six turns from turn 11, and 102 instead of 84 after three from turn 8.
- The bots don't play Bugs for it yet: `swarm` is still a `reroll` build.

### New build: `rabsca` (2026-12-23)

**Ceiling.** Six scripted turns from turn 11 at Badge 6, no items used before: the size N at which the grown field draws with seven textless N/N Pokémon.

| Field | N |
|---|---|
| First guess: Ninjask, 2 Rabsca, Heracross, Ditto, Beedrill | 61 |
| 2 Sizzlipede, 2 Rabsca, Ditto, Ninjask | 136 |
| Sizzlipede, Ninjask, 2 Rabsca, Oranguru, Ditto (the script in `balance.ts`) | 201 |
| 2 Sizzlipede, 2 Rabsca, Ditto, Oranguru | 281 |
| 2 Oranguru, 2 Sizzlipede, Rabsca with Sturdy, Ditto | 409 |

(Measured while two Oranguru still added up; since 2026-12-24 twice stays twice, so the last row no longer holds.)

For scale, with the scripts in `balance.ts`: `aftermath` 408, `slitherwing` 142, `swarm` 20. Those fields weren't searched for a better version.

**Order** (trial fights with 7 Pokémon against turn-12 fields, 600 each): the two Rabsca after Ninjask in third place win 57% to 65%; Rabsca first 20%, as its Rellor find no room.

**Against the bots of `main`** (6d47d92):

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Same turn-9 field: Rabsca, Ninjask, Sizzlipede, Vespiquen, Pinsir, Volbeat (seeds 61001–61015, 67001–67020, 70001–70015) | 100 | 3.92 / 5.08 | 67 / 33 |
| Vikavolt field, turn 10 (seeds 63001–63015) | 30 | 4.47 / 4.53 | 18 / 12 |
| Slither Wing field, turn 10 (seeds 63101–63115) | 30 | 4.54 / 4.46 | 13 / 17 |
| Whole games, Bug always in (seeds 68001–68036) | 72 | 4.53 / 4.47 | 36 / 36 |
| Ordinary lobbies (seeds 69001–69030) | 60 | 4.48 / 4.52 | 30 / 30 |
| Bug and Dragon in, against `main` with `dracozolt` (284466a, seeds 71001–71024) | 48 | 4.52 / 4.48 | 26 / 22 |

**How often it comes together:** in 60 all-new games with Bug in, 72 of 480 bots finished it (15%), on turn 10.7, place 3.62. `aftermath` 18 (place 2.17), `slitherwing` 18 (2.33), `swarm` 12 (4.83).

Tried and dropped: keeping Taunt off Rabsca (3.90 to 5.10 without the rule, 4.23 to 4.77 with it, on 61001–61015 and 67001–67020), and starting only on Rabsca with a second piece (same place, fewer finished).

### New build: `cardplay` (2026-12-23; added by the user's choice, though rare)

Every card used from the hand on a Pokémon is +2/+2 for good, for each Feraligatr (Critter Wrangler). Oranguru (Balinda Stonehearth) uses each card twice, Golduck (Tranquil Meditative) raises every Mart item, and Wailord (Zesty Shaker) gives a TM back each turn.

- **Core:** two Feraligatr (or a Shiny one, `shinyTwice`), then Oranguru and Golduck. With one Feraligatr it isn't considered at all.
- **How it plays:** the first TM goes on Wailord, the copy and everything else on the smallest Pokémon that stays. With 6 Pokémon out it rerolls past what gives no card to use.

**Ceiling.** Six scripted turns from turn 11 at Badge 6: the size N at which the grown field draws with seven textless N/N Pokémon.

| Field | N |
|---|---|
| First guess: 2 Feraligatr, Wailord, Oranguru, Alomomola, Cloyster | 39 |
| 2 Feraligatr, Oranguru, Terapagos, Wailord, Froakie | 109 |
| … the same without Feraligatr | 24 |
| 2 Feraligatr, Oranguru, Golduck, Terapagos, Froakie | 176 |
| … the same without Feraligatr | 85 |
| 2 Feraligatr, 2 Golduck, Oranguru, Terapagos, with Muddy Water and Exp. Share every turn | 335 |

**When to start.** From the same turn-8 field, new bots against those of 6d47d92: with one Feraligatr, playing for the build lost places (+0.36, 60 games, seeds 65001–65030); with two it gained 1.27 (place 3.86 to 5.14, 48 games, seeds 78001–78024).

**Against other builds.** The same bots on both sides, both fields raised to the same total stats, Water and the other type in. Places are this build's minus the other's, so below 0 it is stronger (standard error 0.1 to 0.4).

| Start | Stronger than | About even | Weaker than |
|---|---|---|---|
| Turn 8, two Feraligatr, no Oranguru or Golduck (28 games each, seeds 67001–67014) | `bucks` −1.14 | `martbuff` −0.07, `lucario` +0.18, `selfburn` +0.32 | `okidogi` +0.68, `wishiwashi` +1.13, `shopbuff` +1.21, `feathers` +1.64, `blast` +1.68, `swarm` +1.89, `eternal` +2.89, `debuts` +2.95, `salamence` +3.38, `attack` +3.64 |
| Turn 11, every piece (18 games each, seeds 68001–68009) | `handbuff` −1.11, `shopbuff` −1.06, `bucks` −0.67, `selfburn` −0.50 | `wishiwashi` −0.28, `swarm` +0.14, `suicune` +0.19, `lucario` +0.22, `okidogi` +0.47 | `surge` +0.64, `martbuff` +0.86, `blast` +0.94, `tide` +1.08, `feathers` +1.58 |

On new seeds (72001–72012, 24 games each): `handbuff` −1.42, `shopbuff` −0.98, `bucks` −0.83, `wishiwashi` −0.65, `selfburn` −0.35. Not played from turn 11: `attack`, `eternal`, `debuts`, `salamence`, `overflow`, `apm`, `dragonite`, `garchomp`, `aftermath`, `slitherwing`, `gems-annihilape`, `dracozolt`, `rabsca`.

**Whole games,** Water always in, against `main` with `dracozolt` and `rabsca` (seeds 73001–73050, 77001–77050, 77501–77550): place 4.50 each over 300 games. Only 8 of 1200 bots finished it. A version that already leaned to it on one Feraligatr was finished by 14 of 400, and lost places (4.66 to 4.34, 100 games).

### Build review: `durant` (2026-12-23)

Battlegrounds plan name: Automatons (Ancestral Automaton, Auto Assembler, Prototype Builder, Kangor's Apprentice).

**What was wrong.** A Magneton merged onto a Pokémon no longer counted as a core card, so the build hardly ever counted as finished and bots drifted off it. They bought ordinary items and Pokémon where a ₽1 reroll could show another piece, and gave Porygon no special worth.

**Trial fights** (800 a row, against bot fields of that turn; the other places are plain bodies of the foes' average size; 5, 9 and 18 Durants summoned before):

| Field | Turn 8 | Turn 10 | Turn 12 |
|---|---|---|---|
| 2 Durant | 42% | 31% | 23% |
| … with Porygon | 52% | 34% | 27% |
| … with Magneton and Porygon | 74% | 49% | 39% |
| … with Magneton, Klinklang and Porygon | 88% | 62% | 47% |
| … with that Magneton merged onto a Durant | 90% | 66% | 53% |
| … not merged, with a second Porygon | 96% | 79% | 65% |
| … not merged, with Sturdy on Porygon | 97% | 85% | 70% |
| … not merged, with Ditto | 94% | 69% | 53% |
| … not merged, with Ninjask | 88% | 60% | 42% |
| … not merged, with Klang | 86% | 55% | 38% |
| … not merged, Porygon left-most | 72% | 44% | 30% |
| … not merged, Porygon with Taunt | 70% | 39% | 27% |

- **Porygon** goes in whatever its stats, a second one too, stands behind the Steel Pokémon it brings back, and gets no Taunt while something else can take it. Sturdy goes to it first, then to a Pokémon with Magneton.
- **Worth** (`antValue`): Magneton, Klinklang and Porygon by the Durants they bring, at the size Durants have now. One more Durant by what it gives the others (`antPlay`).
- **Three Magneton** become a Shiny Magneton while the build leads: a Magnezone summons no Durant.
- **Klang and Magnemite are out** as helpers: Porygon would bring back the small bodies. Ninjask adds nothing here, but stays by the user's rule (Pass 5).
- **Tried and dropped:** up to 20 rerolls a turn instead of 10 (0.15 ± 0.14 places better), valuing the summons higher (0.04 ± 0.13 better), keeping spare Durants past turn 8 (0.06 ± 0.12 worse), rerolling before six Pokémon are out (0.46 ± 0.28 worse).
- Still valuing other builds' first pieces while it runs changed no places (0.02 ± 0.17), but fewer bots ended on Durant (56 against 76 of 160).

**Against the bots of `main`** (249346f, without the merged-text change, so part of the gain is that), on new seeds:

| Start | Games | Place, new / before | Wins, new / before |
|---|---|---|---|
| Two bots of each kind on the same turn-5 field: 2 Durant, Machoke, Passimian, Tinkatink (seeds 64001–64060) | 120 | 3.00 / 3.89 (0.90 ± 0.17) | 77 / 16 |
| Whole games, Steel always in (seeds 65001–65099) | 198 | 4.42 / 4.58 (0.16 ± 0.09) | 109 / 89 |
| Ordinary lobbies (seeds 66001–66099) | 198 | 4.46 / 4.54 (0.09 ± 0.06) | 107 / 91 |

With Steel in, bots that finished it placed 3.03 against 3.56, and 127 of 792 did, against 100. Rerolling for the pieces alone was worth 0.63 ± 0.23 places from the turn-5 field.

**When it is strong.** 75 all-new games, Steel always in (seeds 67001–67075): fights won on the turns each finished build led. Only bots still in the game count, so later columns are harder.

| Build | Bots, first finished | Place | Turns 5–6 | 7–8 | 9–10 | 11–12 | 13 on |
|---|---|---|---|---|---|---|---|
| `durant` | 82, turn 8.5 | 2.82 | 76% | 71% | 72% | 67% | 64% |
| `magnets` | 35, turn 11.7 | 2.83 | – | – | 40% | 55% | 72% |
| `rabsca` | 37, turn 10.5 | 3.76 | – | 62% | 58% | 48% | 43% |
| `blast` | 28, turn 9.1 | 3.96 | – | 81% | 60% | 52% | 48% |
| `garchomp` | 18, turn 9.9 | 1.44 | 100% | 100% | 95% | 92% | 72% |
| `salamence` | 18, turn 9.9 | 2.94 | – | 83% | 78% | 58% | 52% |
| `aftermath` | 16, turn 10.2 | 1.75 | – | 83% | 87% | 70% | 67% |

It comes together earlier and more often than the others, wins about 7 fights in 10 until turn 10, and fades slowly from turn 11. `magnets` passes it from turn 13. Moving on is not forced by a turn: a bot leaves when another build is finished. Those that left on turns 9 to 13 placed about as well as those that stayed (1.57 to 2.32 against 1.85 to 2.53).

### Build review: `magnets` (2026-12-23)

Battlegrounds plan name: Magnetize (Junk Jouster, Utility Drone, Holo Rover, Scrap Scraper).

**What was wrong.** With Tinkaton out, one Magnet Pull is 70 stats for a full field, yet bots spent most of their ₽ on ordinary items and on Pokémon to play and sell. They merged before the turn's Pokémon were out, and late in the game sold grown bodies for fresh ones.

**What changed**
- **Digging:** with six Pokémon and Tinkaton or Registeel out, bots buy cards with Magnet Pull first and reroll past everything else that isn't a missing piece. They freeze a Mart that still shows one.
- **Order:** merges come after the turn's plays, so Tinkaton grows those too. They don't wait once the hand holds 7 cards.
- **Slot 7** is only cycled for more than the Pokémon there has grown to, and no other build's core card keeps a place by its name alone.
- **Orthworm** is fuel: it Discovers a card to merge, picked by its stats and text.
- **Metang** is wanted twice: each attack brings a card.
- **Klefki** counts its ₽1 a turn when any bot looks at it in the Mart.
- **Earlier start:** on Tinkatuff, as above.

**Tried and dropped** (places, from the planted fields below unless noted; each against the version it was tried on):

| Idea | Tinkaton field | Registeel field |
|---|---|---|
| Revavroom wanted twice, as Metang is | 0.31 ± 0.13 worse | 0.29 ± 0.15 worse |
| Merges spread over the field instead of on the best Pokémon | 0.33 ± 0.11 worse | 0.23 ± 0.12 worse |
| Straight to Badge 6 for Registeel | 1.57 ± 0.13 worse | – |
| No levels past Badge 5 | 0.10 ± 0.13 better, then 0.04 ± 0.12 worse | 0.05 ± 0.15 better |
| Straight to Badge 5 once started (whole games) | 0.07 ± 0.06 worse | – |

**Against the bots of `main`** (9ed1130, with the merged-text change and the tuned `durant`), 4 new and 4 old bots a game:

| Start | Games | Place, new / before |
|---|---|---|
| The same turn-8 field at Badge 5: Tinkaton, Tinkatuff, Metang, Klang, Beldum, Magneton (seeds 81001–81032) | 64 | 3.91 / 5.09 (1.19 ± 0.15) |
| The same with Registeel for Tinkaton (seeds 82001–82032) | 64 | 3.71 / 5.29 (1.57 ± 0.17) |
| Whole games, Steel always in (seeds 80001–80080) | 160 | 4.53 / 4.47 (0.07 ± 0.10 worse) |
| Whole games, Steel always in (seeds 90001–90140) | 280 | 4.43 / 4.57 (0.14 ± 0.07 better) |

Over all bots the gain in whole games is small, as about 1 in 14 finishes this build. Those that did placed 2.31, against 3.13 before (126 and 100 bots).

**When it is strong.** 160 all-new games, Steel always in (seeds 75001–75160): place of the bots that ended on each finished build, and the fights they won while it led.

| Build | Bots, first finished | Place | Turns 8–10 | Turn 13 on |
|---|---|---|---|---|
| `garchomp` | 35, turn 11.2 | 1.97 | 93% | 62% |
| `slitherwing` | 19, turn 12.5 | 2.11 | 89% | 73% |
| `magnets` | 87, turn 11.7 | 2.38 | 77% | 70% |
| `metalcoat` (not tuned) | 22, turn 12.7 | 2.45 | 75% | 60% |
| `aftermath` | 24, turn 11.2 | 2.58 | 83% | 60% |
| `durant` | 83, turn 9.1 | 3.92 | 64% | 66% |

**Beside `durant`.** A finished Magnetize leads over a finished Durant field, and that is right: bots that stayed on Durant instead placed 1.63 ± 0.16 worse from two Durants, Magneton, Klinklang, Porygon and Tinkaton on turn 8, and 0.63 ± 0.13 worse with Registeel on turn 10 (80 games each). In the 160 games, 38 bots moved from Durant to Magnetize and none went back.

### Build review: `unown` (2026-12-23)

**Before:** none of 192 bots in 24 Psychic games got it going. It asked for Reuniclus or Alakazam beside Malamar before it counted as started.

**Trial fights** (500 each, against bot fields of turns 11 and 13, seven Pokémon a side, all three Emissaries). Win share, lowest and highest of the three:

| Field | Turn 11 | Turn 13 |
|---|---|---|
| 7 plain Pokémon a little below average | 14% | 13% |
| 5 of them, 2 Malamar at their printed 6 Atk | 25–39% | 25–30% |
| 5 of them, 2 Malamar at 40 Atk | 61–86% | 46–69% |
| 4 of them, 2 Malamar at 6 Atk, Reuniclus | 48–70% | 38–52% |
| 3 Psychic Pokémon, 4 Malamar at 40 Atk | 89–96% | 74–84% |

- So a second Malamar, and Atk on Malamar, are worth more than anything else, and Reuniclus is worth the Atk it adds.
- **Sturdy** gains the most on Malamar: 12 points of win share less loss share on average, against 5 to 11 on the others (1,500 fights each).
- **Order:** where Malamar stands hardly matters. Reuniclus in front is clearly worse (-10). The usual order stays.

**Measured in games.** "Given" bots get the cards on turn 9, the others play as in 0.10, and each version plays the same games. Less is better.

| Given | Bots each | 0.10 bots | Tuned | Difference |
|---|---|---|---|---|
| Malamar and Reuniclus | 96 | 2.80 | 2.39 | -0.42 ± 0.14 |
| The same, with the tuned `solosis` in too | 96 | 2.80 | 2.52 | -0.28 ± 0.14 |
| Two Malamar | 96 | 3.38 | 3.14 | -0.24 ± 0.17 |
| Nothing: 4 bots a game, from turn 2 | 192 | 4.53 | 4.60 | +0.07 ± 0.11 |
| Nothing: 4 bots a game, from turn 3 | 240 | 4.34 | 4.34 | 0.00 ± 0.13 |

- **How often:** in the last two rows, 49 of 432 bots finished it (11%), placing 2.65 and 2.85. That doesn't lift the average of all bots: those that lean toward it and never finish do a little worse.
- **With `solosis` in:** about a quarter of the given bots move on to it, and place 1.7.

**Tried, and left out:**
- Letting any other build lead until this one has started: 0.17 ± 0.11 worse than the 0.10 bots over 240 bots, where the version without it was even.
- Needing 3 more Psychic Pokémon, rerolling instead of cycling, always fielding Malamar and Gardevoir, a fourth core slot: none better (84 bots each).
- Valuing the cards that discard, and Kadabra and Gardevoir, by the discards to come; buying a card to discard for what the Activate itself gives; Gems on Malamar: no difference.

**Hilda.** Net win share (wins less losses) in 1,233 fights of bots on her, on the field as it was and with her line-up:

| Turns | Opponent already done | Opponent still to play |
|---|---|---|
| 3–6 | 28 → 38 | 13 → 16 |
| 7–9 | 0 → 13 | -13 → -8 |
| 10–13 | -11 → 1 | -5 → -1 |

- Nine fixed rules (the most Atk on the ends, the biggest, Charge first and so on) gained at most a third of what trying every pair did.
- In 60 whole games her average place didn't move (4.05 against 4.04, ± 0.23), which is too few to see a gain of this size.

## Build review: `solosis` (2026-12-23)

Battlegrounds plan name: Growing Oozes (Ominous Ooze, Sickly Ooze, Shambling Shadowfiend, Mindbender Ghur'sha).

**What was wrong.** The build started only with Alakazam, at Badge 5, so 1 bot in 240 finished it. Bots discarded what was left over: Alakazam often took one or two cards, and a Solosis got after the discards was played as a 2/1. Late in the game they sold grown Pokémon for small fresh ones.

**What changed,** each against the version before it, 4 new and 4 old bots a game, all from the same field:

| Change | Field | Games | Places better |
|---|---|---|---|
| Discards are planned (see Psychic, "Discards") | Turn 9 | 48 | 2.53 ± 0.17 |
| Gothita's Sturdy to a Duosion | Turn 9 | 32 | 1.61 ± 0.26 |
| The build starts on Beheeyem or Duosion with Gothita or Alakazam | Turn 7 | 32 | 2.02 ± 0.23 |
| Slot 7 is only cycled for more than the Pokémon there has grown to | Turn 7 | 40 | 0.25 ± 0.19 |
| The same | Turn 9 | 26 | 0.58 ± 0.15 |
| Rerolls for its own cards, while a piece is missing | Turn 7 | 84 | about 0.36 ± 0.15 |
| A Pokémon that belongs on the field isn't discarded (written for `emissary`) | Turn 7 | 24 | 0.19 ± 0.34 |
| The same | Turn 9 | 22 | 0.20 ± 0.15 |

The turn-7 field is Beheeyem, Gothita, Kadabra, Conkeldurr and Tauros at Badge 4. The turn-9 field is Alakazam, Duosion, Gothita, Beheeyem, Kadabra and Gardevoir at Badge 5. Rare Candy also no longer goes on a core card or helper while the build runs.

**Tried and dropped**
- **Ditto and a second Alakazam whatever their stats:** 1.11 ± 0.14 worse when they could push out Beheeyem and Gothita, and no gain when they couldn't (0.11 ± 0.27 worse with Ditto, 0.13 ± 0.20 worse with both). Yet planted on turn 10 at full size in place of two Kadabra, the pair was 1.39 ± 0.20 better: found later, they are small beside a grown field.
- **Starting on Gothorita or Kirlia too:** 0.29 ± 0.20 worse in whole games.
- **Rerolling with every piece there:** 0.30 ± 0.26 worse.
- **No clear change:** a worth for each card by the Solosis it brings (0.19 ± 0.24 better, then 0.05 ± 0.19), Farigiraf, Girafarig and Abra as cycle cards (0.14 ± 0.18 better), and three Kirlia for a Gardevoir (0.00 ± 0.07).

**Against the bots of `main`** (ffce293), on new seeds:

| Start | Games | Place, new / before |
|---|---|---|
| The turn-7 field (seeds 71001–71024) | 48 | 2.94 ± 0.17 better |
| The turn-9 field (seeds 71101–71120) | 40 | 2.94 / 6.06 (3.11 ± 0.16) |
| Whole games, Psychic always in (seeds 70001–70100) | 200 | 4.39 / 4.61 (0.21 ± 0.10) |

In the whole games the new bots won 122 of 200. 96 of 800 had the build's first two pieces on the field at some point, and placed 2.80; of the old bots, 23 did. The bots that ended on it (95) placed 2.78, beside 2.14 for `magnets` and `aftermath` (21 each) and 3.03 for `rabsca` (35).

**Not looked at:** which Emissary the lobby has, and how the build does beside tuned `emissary` and `unown` bots.

### Build review: `emissary` (2026-12-23)

Battlegrounds plan name: Big Deity (Harbinger Aph'lass, The Shadow of Doubt, Shambling Shadowfiend).

**What was wrong.** The build waited for Cosmog, at Badge 5, so 8 of 240 bots leaned toward it and 6 finished it. The bots gave the Emissary no worth, and spent what they had left on ordinary cards.

**What an Emissary is worth.** Trial fights (400 a row) against bot fields of that turn, from 24 games: Cosmog, Alakazam, Mewtwo, Kadabra, Gothita, Kirlia and Elgyem, raised to the average field.

| Emissary | Turn 10, Solgaleo / Lunala / Necrozma | Turn 12 |
|---|---|---|
| None | 25% | 27% |
| None, with a field half as big again | 61% | 56% |
| 50/50 | 66 / 67 / 68% | 50 / 59 / 53% |
| 100/100 | 85 / 76 / 80% | 66 / 65 / 65% |
| 200/200 | 96 / 85 / 89% | 83 / 71 / 78% |
| 400/400 | 100 / 96 / 95% | 94 / 85 / 86% |

- On turn 10 the average field has 255 Atk and HP, so half as much again is 128 more, and a 50/50 Emissary does as well with 100. So **+1/+1 on it counts like +1/+1 on the field, whichever Emissary it is.** The scripted fields in the Psychic plan (in git history at b23e238) had this build far ahead with Solgaleo; there the Emissary grew to about 890/890, which few games reach.
- With three Pokémon of other types in place of Gothita, Kirlia and Elgyem, a 150/150 Necrozma wins 71% on turn 10, against 80% with two.

**What changed,** 4 new and 4 old bots a game, or 2 of each on the same given field, split evenly between the three Emissaries. Each row is against the version before it, except where it says otherwise:

| Change | Field | Games | Places better |
|---|---|---|---|
| Starts on Kadabra and any Pokémon that discards | Badge 4, turn 7, a | 36 | 0.82 ± 0.24 |
| A Pokémon that belongs on the field isn't discarded | Turn 7, b | 48 | 0.47 ± 0.27 |
| Rerolls for the core cards it lacks (without the row above) | Turn 7, b | 48 | 0.40 ± 0.15 |
| Three Kirlia for a Gardevoir | Turn 7, b | 48 | 0.15 ± 0.13 |
| Rerolls from Badge 4, not 5 | Turn 8, c | 72, then 72 on new seeds | 0.66 ± 0.24, 0.73 ± 0.23 |
| The same | Turn 7, b | 72 | 0.31 ± 0.19 |
| Rerolls on once it has every piece, against stopping at one of each and a second Gardevoir | Turn 9, d | 96 | 0.29 ± 0.10 |

All at Badge 4, d at Badge 5. Field a is Kadabra, Gothita, Kirlia, Elgyem and Inkay; b has Snorlax in place of Elgyem; c is Kadabra, Kirlia, Snorlax, Timburr and Sigilyph; d is Cosmog, Alakazam, Gardevoir, Kadabra, Gothita and Kirlia.

Rerolling on was an accident at first: the build counts Cosmog and Alakazam in two core slots each, so it never saw its core as full. It is now the rule.

**Gardevoir decides it.** In 60 whole games, the bots that finished the build and had Gardevoir at some point placed 2.09 (33 bots), and the others 4.46. With Alakazam it was 2.06 (32) against 4.42. Part of that is that bots who last longer find more.

**Tried and dropped**
- **Waiting for Cosmog, with any Pokémon that discards:** 0.18 ± 0.15 worse in whole games than starting on Kadabra. **Three pieces to commit** instead of two: no change (0.02 ± 0.15 worse). **Starting on Kadabra alone:** 0.05 ± 0.07 worse.
- **Levelling straight to Badge 5 for Gardevoir:** 0.41 ± 0.27 worse. Again on the tuned build: 0.10 ± 0.22 worse from field b, 0.92 ± 0.29 worse from field c (54 games each). **Being slower to level:** no change (0.10 ± 0.14 and 0.00 ± 0.17 worse, field c, 72 games each). **Never levelling to Badge 6:** 0.11 ± 0.15 worse, then 0.11 ± 0.17 better.
- **No change:** a worth for each card by the discards and Emissary growth it brings (0.06 ± 0.22 better, and in two earlier tests 0.09 ± 0.12 and 0.08 ± 0.17 worse), a second Cosmog or Alakazam whatever its stats (0.02 and 0.05 ± 0.11 worse), giving way to any other finished build (0.01 ± 0.01), the weakest Pokémon attacking first (0.05 ± 0.13 worse), and holding on to a grown Pokémon in slot 7 as Solosis does (0.04 ± 0.15 better, 0.02 ± 0.09 worse).
- **What the Emissary counts for in a discard, at 0.4 instead of 1:** 0.32 ± 0.22 worse from field b, and no change from the Solosis field on turn 7 (0.06 ± 0.15 better).
- **Beside the tuned Solosis and Unown bots:** making way for those two builds once they are finished changed little (0.06 ± 0.05 worse in 108 whole games). Three pieces to commit, Gardevoir the third, was 0.77 ± 0.26 worse from field b (42 games), and even in whole games (0.21 ± 0.15 better, then 0.04 ± 0.15 worse, 108 each).
- **Rerolling from any badge:** better from field b at Badge 3 (0.35 ± 0.17 on turn 7, 96 games; 0.20 ± 0.16 on turn 6, 72 games), but 0.06 ± 0.05 worse in 288 whole games, where 250 bots got the build running instead of 275. **Never rerolling for the pieces:** 0.46 ± 0.27 worse from field c (54 games).
- **From field c, 54 games each:** paying more for a card to discard (0.47 ± 0.20 worse) or less (0.06 ± 0.14 worse), wanting more Pokémon that discard (0.39 ± 0.25 worse) or fewer (0.05 ± 0.18 worse), discarding a pair the build has no use for (0.03 ± 0.23 worse).
- **Still looking at other builds until it has Gardevoir:** 0.30 ± 0.31 better, then 0.34 ± 0.22 worse from field c, and 0.06 ± 0.05 worse in 108 whole games.

**Against the bots of `main`** (0eeef5f, with the tuned Solosis and Unown builds), on new seeds:

| Start | Games | Place, new / before |
|---|---|---|
| Field b on turn 7 (seeds 81001–81012) | 72 | 2.44 / 4.11 (1.67 ± 0.17) |
| Field c on turn 8 (seeds 81101–81112) | 72 | 3.38 / 4.96 (1.58 ± 0.21) |
| Cosmog, Alakazam, Mewtwo, Kadabra, Gothita and Kirlia on turn 9, Badge 5 (seeds 81501–81512) | 72 | 2.94 / 3.97 (1.03 ± 0.16) |
| Whole games, Psychic always in (seeds 81201, 81301 and 81401 on, 34 each) | 612 | 4.43 / 4.57 (0.15 ± 0.06) |

- **Whole games show a small gain:** 0.22 ± 0.11, 0.29 ± 0.11 and -0.06 ± 0.10 in the three batches. 273 of 2448 new bots ended on the finished build, against 6 before.
- **They placed 4.13:** 2.64 with Gardevoir at some point (111), 5.15 without (162). Finished `solosis` placed 2.43 (371) and `unown` 3.29 (181) in the same games.

**Open:** a bot that starts on Kadabra and never finds Gardevoir does no better than an average one.

### Build review: `fossils` (2026-12-24)

The lab's log has every test (`npm run lab -- log --build fossils`). Ground was always in the lobby.

**What was wrong.** The draft waited for Relicanth and an evolved Fossil Pokémon, or Aerodactyl. 9 of 192 bots leaned toward it and 3 ran it. With Relicanth on the field they went on buying ordinary cards, and rerolled only about twice a turn.

**What the cards are worth,** handed to bots on turn 8 with Kabuto and Onix (Badge 4), before any change: Bastiodon 1.27 ± 0.19 places, Kabutops 0.94 ± 0.22, Relicanth 0.39 ± 0.12, Rampardos 0.38 ± 0.12, Aerodactyl 0.36 ± 0.12, Shieldon 0.29 ± 0.09, Lunatone 0.22 ± 0.07. Cranidos and Marowak: nothing. Golurk, for comparison: 1.56 ± 0.26.

**What changed**
- The build runs from Relicanth alone (68 of 480 bots, from turn 11.0 on average).
- With Relicanth on the field, its bots reroll past everything but fossils, Onix, missing pieces and clear upgrades.
- They stay on Badge 5, and the ₽ goes to rerolls: a Mart holds a fossil or Onix 21% of the time there, and 23% at Badge 6. On its own this wasn't measured clearly (0.32 ± 0.12 better with it, 0.21 ± 0.13 without).
- The finished `clay` build leads over it.

From Relicanth, Kabuto, Shieldon and Onix on turn 9 at Badge 5: **0.30 ± 0.10 places better** on new games (72 bots). Being less strict about what it rerolls past is 0.28 ± 0.08 worse.

**In whole games nothing changes:** 0.01 ± 0.04 worse than the first drafts (168 normal games). Against the bots without any Ground build (a786eca), all three together are 0.09 ± 0.07 worse (408 games, unclear); the other two builds were still first drafts.

**Merged with the tuned `excavate` and `clay` builds:** 0.25 ± 0.10 better from that field (138 bots), and 0.01 ± 0.01 better in 72 whole games, where 81 bots played differently. With Golurk or Runerigus on the field too, its bots follow the Clay rerolls instead.

**Tried and dropped**
- **Built around three of one fossil** (Bastiodon, Kabutops, Rampardos), started on one or two of them: 0.01 ± 0.03 worse, and few bots play differently. In 480 bots, 4 evolved a Fossil Pokémon at all.
- **Paying more for every fossil:** 0.08 ± 0.09 to 0.26 ± 0.10 worse, the more the worse.
- **Starting on 2 or 3 Fossil Pokémon or Onix,** with or without a rush to Badge 5, or on Kabutops or Bastiodon as well as Relicanth: no change.
- **Lunatone as soon as a fossil is on its way,** no copy that only hurries one, buying such copies with Relicanth, evolved fossils and Lunatone whatever their stats, leading over `excavate`: no change.

**What holds it back is the cards, not the play.** Relicanth pays 98 stats for each fossil on a full field, but only about one Mart in five holds a fossil or Onix, so the bots watched got one or two a turn at best. And one fossil of a kind revives at a time, so three of one take too long.
### New build: `clay` (2026-12-24, on the Ground branch)

Golurk gives a friendly Pokémon of each type +4/+3 for every Mart item, and Runerigus answers each item used on it with a Tea. The log is in [lab/clay.jsonl](lab/clay.jsonl); all lobbies had Ground.

**What was wrong.** Bots sold Pokémon the build had grown to play a fresh one: a 110/90 Meowth for a Pichu. They also stayed with the Excavate plan beside a running Golurk, and once left a second Golurk in the Mart for it.

**What changed**
- **A grown Pokémon stays** (`grownSlot`): the one in slot 7 is sold only when cycling gives more than half its Atk and HP. 0.33 ± 0.11 places better from a Golurk field on turn 9.
- **It rerolls for items of ₽2 or less** (`CLAY_PRICE`), and past Pokémon that give none: 0.13 ± 0.10 alone.
- An item counts for the Pokémon Golurk really reaches, up to 60 points instead of 25 (0.06 ± 0.06), and Excavate yields to Clay (2 bots affected in 12 whole games).
- All four together: 0.38 ± 0.10 better from that field.

**Whole games show no clear gain:** 0.02 ± 0.02 over the first draft (29 games), and 0.05 ± 0.07 in 520 normal games against the bots from before the Ground builds (a786eca, so the first drafts of all three count). Only about one bot in seven runs the build.

**Tried and dropped**
- **Going straight to a badge once it runs:** Badge 5 was 0.14 ± 0.05 worse, Badge 6 0.24 ± 0.08 worse. Rushing Badge 5 before it runs, or staying at Badge 4 or 5: no clear change.
- **Starting only from Golurk, Runerigus or a Golett:** 0.10 ± 0.03 better, then 0.00 ± 0.03 on new seeds. From two Golett: 0.00 ± 0.02.
- **No change:** more value on Golurk and Runerigus, fewer second copies of them, items for ₽1 only or up to ₽3, and using Poké Balls with a full field for the item alone.

**How strong it is.** In 100 games with Ground (800 bots), 115 ran it and placed 1.93.

| Running a finished build on | Clay: bots, place, field | Every other build: bots, place, field |
|---|---|---|
| Turn 10 | 41, 1.80, 2.98 | 284, 3.61, 1.15 |
| Turn 12 | 68, 1.49, 2.52 | 244, 2.75, 1.08 |

Field is Atk and HP next to the average of the others still in. With Golurk at +2/+2, tried on the same seeds and not kept, 121 ran it and placed 2.04 (2.17 on turn 10, 2.3 times the field).

With the tuned Excavation Sites build merged in, on the same seeds: 126 ran Clay and placed 2.33 (35 bots at 1.91 on turn 10 with 2.62 times the field, others 3.44 with 1.15; 76 at 2.00 on turn 12, others 2.74).

Handed to a bot on turn 9, one card is worth, in places: Golurk 1.21, 1.58 and 0.94 (three lobbies, each ± about 0.3), next to Tinkaton 1.48, Dragonite 1.25 and Slither Wing 1.06; Runerigus 0.89, 0.98 and 0.68; Claydol 0.39.

**Open:** the numbers of Golurk and the build are the user's call. Bots that lean toward it and never run it placed 4.07.

### Build review: `excavate` (2026-12-24)

Ground's Excavation Sites: Excadrill, Groudon and Dugtrio open them, Solrock, Steelix and Groudon make the Shinies count.

**What was wrong with the first draft**
- **Started too easily:** one Marowak or Dugtrio was enough, and bots then rerolled for pieces they seldom found: 46% leaned toward it, and those that never ran it placed 5.35.
- **The Shinies were wasted:** bots kept Drilbur, Cubone and Dugtrio as pieces of the build, and left the Shinies in the hand or sold them after a turn. The open third slot (Groudon) made every small Ground Pokémon a missing piece for good.

**What changed**
- **Core:** two slots, one that opens Sites (Excadrill, Groudon, Dugtrio) and one payoff (Solrock, Steelix, Groudon). Groudon and Solrock are wanted twice.
- **Start:** Excadrill or Groudon, or Dugtrio beside a payoff. Marowak needs fossils, so it is no longer a piece.
- **What stays:** a Shiny counts as a helper once the build runs, and is worth more beside Solrock (`shinyValue` in `ai.ts`). Stages on the way to a core card are judged by their stats.

**Measured** (Ground always in)

| Test | Games | Places |
|---|---|---|
| Against the first draft (42d13e7), normal games | 144 | 0.35 ± 0.11 better |
| Against bots with no Ground builds (a786eca), normal games; the other two builds are first drafts | 216 | 0.33 ± 0.10 better |

In 60 games, 13% of bots leaned toward it and 12% ran it, from turn 10.8, placing 3.14 (4.19 in the draft's 24 games). Bots that ended on a finished `excavate` placed 3.51, on `clay` 2.11.

**Tried, no gain** (from a turn-8 field at Badge 5: Excadrill, Solrock, Dugtrio, Marowak, Diglett; places against the version it was tried on)

| Idea | Places |
|---|---|
| Straight to Badge 6 for Groudon | 0.15 ± 0.15 worse |
| Reroll for its fuel first | 0.04 ± 0.13 worse |
| Cycle any Pokémon, for the ₽5 Excadrill counts | 0.76 ± 0.25 worse |
| Cycle every Debut | 0.46 ± 0.19 worse |
| Cycle slot 7 only for more than it has grown to | 0.63 ± 0.18 worse |
| Items before Drilbur; Golurk whatever its stats; no Drilbur; one Solrock; Shinies for 1 or 6 turns of Solrock; only stats count | no difference |

In whole games, starting only on Excadrill or Groudon was as good as the start above (0.01 ± 0.04), but only 6% ran it, against 19%. Counting Ground's texts for half or nothing (`GROUND_MOST`), or a Site's Shiny for half (`SHINY_BODY`), made no difference either.

**What the cards are worth**, handed out on turn 8 at Badge 5 beside Dugtrio, Solrock, Marowak, Golett and Diglett:

| Card | Places better |
|---|---|
| Golurk | 1.60 ± 0.37 |
| Claydol | 0.94 ± 0.24 |
| Solrock (a second one) | 0.85 ± 0.21 |
| Groudon | 0.38 ± 0.11 |
| Excadrill | 0.35 ± 0.11 |
| Marowak, Lunatone, Steelix | 0.04 to 0.08 ± 0.11 |

Two Clay cards do more for this field than its own Badge 5 and 6 cards. Steelix added almost nothing, as a field seldom has more than 2 or 3 Shinies (its old text; see below).

### The three Ground builds together (2026-12-24)

**Against the bots from before any Ground build** (a786eca): 0.26 ± 0.08 places better in 348 normal games with Ground.

**How they do,** 60 games (480 bots, seeds from 2000001). Field is Atk and HP next to the average of the others still in, on turn 10. Bots that last longer find more, so every build that runs places better than 4.5.

| Build | As the cards are: ran it, place, field | With the card changes below |
|---|---|---|
| `clay` | 15%, 2.31, 2.20 | 15%, 2.51, 1.94 |
| `fossils` | 14%, 3.22, 1.47 | 13%, 2.87, 1.69 |
| `excavate` | 14%, 4.01, 1.17 | 13%, 3.58, 1.27 |

**Card changes, made by the user's choice (2026-12-24):** Golurk +2/+2 instead of +4/+3; Relicanth also "Rest: get a random fossil"; Excavation Sites open after 4 turns, not 5 (back to 5 on 2026-12-25, the user's choice, not measured). They were run together, so the table doesn't say what each does.

Handed over on turn 8 beside Kabuto and Onix at Badge 4, in places: Golurk 1.56 ± 0.26 as it is, 1.90 ± 0.41 at +3/+2, 1.42 ± 0.32 at +2/+2, 1.21 ± 0.36 at +2/+1, 1.17 ± 0.37 at +1/+1. So its numbers matter little there. Relicanth goes from 0.39 ± 0.12 to 1.58 ± 0.31.

**Measured again once they were in,** old and new cards on the same 100 games (800 bots, seeds from 3000001), each cell place and field on turn 10:

| Build | Old cards | New cards |
|---|---|---|
| `clay` | 1.90, 2.54 | 2.32, 2.01 |
| `fossils` | 3.83, 1.22 | 2.79, 1.50 |
| `excavate` | 3.58, 1.13 | 3.82, 1.22 |

The gap from best to worst goes from 1.9 to 1.5 places. Clay came down and fossils came up a full place. The faster Sites didn't lift `excavate`: the gain in the first 60 games was luck, or was eaten by the stronger fossils.

**A Present with every Shiny from a Site** (user, 2026-12-24). The same 100 games (seeds from 3000001):

| `excavate` | Ran it | Place | Field on turn 10 |
|---|---|---|---|
| No Present, 4 turns | 14% | 3.82 | 1.22 |
| Present, 4 turns (kept) | 18% | 3.77 | 1.43 |
| Present, 5 turns | 17% | 3.72 | 1.20 |

Places hardly move, partly because every bot with a Dugtrio or Drilbur gets Presents, whatever it builds. Handed over on turn 8 beside Dugtrio, Solrock, Marowak, Golett and Diglett at Badge 5, at 4 and at 5 turns: Excadrill 0.59 ± 0.17 and 0.42 ± 0.14 places, Groudon 0.46 ± 0.15 and 0.39 ± 0.12, Drilbur 0.27 ± 0.08 and -0.02 ± 0.12. Before the Present, at 5 turns: Excadrill 0.35 ± 0.11, Groudon 0.38 ± 0.11.

The bots count a Present as 12 points in a Site's worth (`PRESENT_WORTH`): 0, 12, 30 and 60 play as well as each other.

**Steelix is now Hooktusk, Master Marauder** (user, 2026-12-24): 8/8, each Discover gives the other Ground Pokémon +2/+2, and +2/+2 more for each Shiny played this game.

- **The bots** count what a Discover gives (`steelixGives`, `discoverGain`) in Steelix's worth, in a Site's Present, and in the Pokémon and items that Discover. With Steelix they open Presents after playing what is in the hand, and play spare Shinies through the slot.
- **Ideas,** Steelix, Excadrill, Solrock, Golett and Dugtrio handed over on turn 9 at Badge 5: counting its worth alone 0.06 ± 0.11 worse; Presents last too 0.25 ± 0.08 better; Shinies through the slot too 0.32 ± 0.09 better (kept). Keeping a small Steelix with Presents last (`best`) 0.31 ± 0.10 better; on top of the rest it added nothing in whole games. In whole games none of it shows (0.01 ± 0.02), as few bots get a Steelix.
- **Worth of the card,** handed over on turn 8 as in the table above: 0.39 ± 0.12 places, from 0.04 ± 0.11 for the old one.

Old and new Steelix, each with its bots, on the same 100 games (seeds from 3000001):

| `excavate` | Ran it | Place | Field on turns 10, 12, 14, 16, 18 |
|---|---|---|---|
| Old Steelix | 17% | 3.71 | 1.13, 1.01, 0.99, 1.03, 1.27 |
| New Steelix | 18% | 3.86 | 1.16, 1.16, 1.34, 1.40, 1.59 |

The place is the same within luck (about ± 0.2). The build now keeps growing late, where it used to stall.

**Ursaluna** (user, 2026-12-24: Archdruid Hamuul at Badge 4) has no code of its own in the bots: it is bought and played for its Debut like any cycle card. Three ideas were raced in lobbies with Ground, 12 to 18 games each, and none made a difference: cycling it in any build (`ANY_CYCLE`, 0.02 ± 0.03 better), holding it until the Mart has nothing good left and there is ₽ to buy (0.00 ± 0.04), and both (0.02 ± 0.04). Only 2 to 7 bots played differently in each race, so this mostly says it seldom comes up.

## Open

- **Finishing builds** (paused 2026-12-22; Passes 4 to 6). Ideas left, for the user to choose from:
  - `debuts`: replay the whole games it loses, with bots that lean toward it and never finish; hunt harder for Audino or Electivire on the first turns after a Raichu; get a second Raichu, a second repeater and Terapagos more often once it runs; tune `raichuValue` and `keywordWorth`.
  - The pieces most often missing: Xurkitree or Luxray (`handbuff`), a generator (`feathers`), Salamence. Check whether the bot is too late to their badge or doesn't reroll enough.
  - `swarm`: a bot with an early Wimpod could level faster, or save up for a triple of it.
  - Tune the guesses in `src/core/ai.ts` and `ai-builds.ts`, each on its own: `RIVAL_SHARE`, `FORCE_CHANCE`, `PIECE_LEVEL`, `LAST_TURN`, `LEAD_TURN`.
  - Pass 4's step 5, trial fights a few turns ahead. The slowest, so last.

- **Still to do:** trial fights for more decisions, and a Hard difficulty (Pass 2).
- **Spinda on an Alolan Rattata without Sturdy** (Eternal): no, too low value (user, 2026-12-18). The AI holds Spinda back, as with any Pokémon without Sturdy. Already named in `docs/types-bg.md`: the Deep Blue cards (Greninja line), Critter Wrangler (Feraligatr line) and the Eternal build (Alolan Rattata, Hoopa, Aegislash).
