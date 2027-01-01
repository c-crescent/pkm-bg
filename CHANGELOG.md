# Changelog

## Unreleased

### Added
- A **Trinkets** switch on the title screen, off by default. With it on, everyone buys a Lesser trinket at the start of turn 6 and a Greater one at the start of turn 9, 1 of 4 each time. There are 40: 16 for anyone and one of each size for every type. Yours show beside your field, the others' in the player list and in combat. Saves and game logs keep the switch, and older logs still load.
- Two neutral trainers who buy a trinket of their own, with the Trinkets switch on or off: Raifort a Lesser one on turn 5, and Lisia a Greater one on turn 8. With the switch on, it comes on top of the usual two.
- Stantler, Normal's support card for Psychic at Badge 4: whenever you use a Mart item, it and your Emissary get +1/+2. It only appears with Psychic in the lobby.
- A new summary when a game is over: your trainer and final field, your longest winning streak, the biggest hit you dealt and took, your triples, your HP after every fight, and everyone's place. An endless run shows its rounds in place of the standings.

### Changed
- You choose your trainer from 6 instead of 4, in every game. Their cards no longer say the type and "Active" or "Passive" above the skill.
- The game's terms are capitalised everywhere: Trinket, Fossil, Badge and Revive now match Gem, Mart and the rest.
- Animations that looked alike, most of them a burst of rays and a white ring, each have a look of their own:
  - Summoned Pokémon hop out and land in a puff of dust. One that Sturdy brings back rises in violet spirit flames.
  - Completed Training closes a dial around its counter. Choose One opens a seam of light down the card. Turning Shiny is all stars, and a Debut is its Poké Ball in a soft flash.
  - A Present or item that Discovers bursts into blank cards. A trainer skill that opens springs a padlock.
  - Toxic soaks the Pokémon it makes faint in venom, Stalwart's bubble bursts into drops, and a shot at a single target lands as an X.
  - Emblems act out what they picture when their effect triggers: the bolt flickers, the glove punches, the skull floats off and the flask shakes. Each glows in its own color.
  - A Pokémon whose effect triggers in combat hops. The ribbons for a Deity, Dragon Ascent and Jasmine's Secrets have their own colors.

### Fixed
- Dragging a card no longer freezes the game for a moment when you pick it up, move it over the field or let it go. Slow phones gain the most.

## 0.11.2 (2026-12-29)

### Added
- Discarded cards have an animation: the card comes apart on your bench, the others close up behind it, and what the discard gives follows. A linked card goes once the one you played lands.

### Changed
- A Pokémon merged with Magnet Pull goes back to the pool at once, as in Battlegrounds, so Magnet Pull cards no longer run out as a game goes on. It used to stay out until the Pokémon it joined left the game.

### Fixed
- Tripling a Pokémon that improves permanently into its Shiny no longer resets its improvements (Kecleon, Quaquaval, Golisopod, Dragonite, Tinkatuff, Claydol, Diancie and Cosmog). The Shiny keeps the highest count of the three copies.
- A new Charmeleon played after another one's rerolls were used up now has its own 2 rerolls for Recoil that turn. Two on the field together still don't add up.

## 0.11.1 (2026-12-25)

### Added
- Arceus, a second Normal Pokémon at Badge 7: your Debut and Aftermath effects trigger twice. Geeta can offer it in every lobby.
- No time limit, a switch on the title screen, off by default: turns last until you end them. It also works on a game you continue.

### Changed
- Excavation Sites open after 5 turns instead of 4.
- Twice stays twice: Pokémon that say "twice" (Terapagos, Castform, Oranguru, Corviknight and Arceus) no longer add up. Two Terapagos still make Debuts trigger twice, and a Shiny still makes it three times. Ditto and Kyogre say "an extra time", so they keep adding up.
- The trainer portraits are sharper, most of all on the title screen. Clair has a new cut of the same picture, without the dark band, and Taunie has a new picture.
- The bots know that a second one of these adds nothing.

### Fixed
- Tapu Fini's Muddy Water now gives the extra stats of your Mart items, in the Mart and in combat, as the item from your hand already did. Water Pokémon get the extra twice.

## 0.11.0 (2026-12-24)

### Added
- Ground, the last lobby type. A lobby now draws 5 of 12 types. It has 21 new Mart cards, and three mechanics:
  - Excavate: get an Excavation Site, which opens after 4 turns into a random Shiny Pokémon of any type in the lobby, with a Present. Excavating again opens it 1 turn sooner.
  - Revive: buy a fossil and it becomes a Pokémon you can't get any other way, 1 or 2 turns later. Another copy makes it 1 turn sooner. Fossils on their way show beside your bench and take no room on it.
  - Clay: six Pokémon that count as every type. They only appear with Ground in the lobby.
- Diancie, Ground's Badge 7 Pokémon.
- Two Ground trainers. Rika: start the game with a 2/2 Paldean Wooper with Toxic that counts as every type. Hapu: Discover a Pokémon of one type, which changes each turn.
- Three neutral trainers. Marnie: sell a Pokémon and give its Atk and HP to a random other one. Candice: Pokémon cost ₽2, but the Mart offers one fewer and freezes at the end of each turn. Lillie: once per game, gain ₽2, which grows by ₽1 each turn.
- Light Clay, Ground's item: the old Tea, with a new name. It only appears with Ground in the lobby now.
- Ursaluna, Normal's support card for Ground at Badge 4. Debut: refresh the Mart with Pokémon of your most common type.
- The bots play three Ground builds: Excavation Sites, fossils with Relicanth, and Clay with Golurk and Runerigus.
- For testing: `?types=Ground` at the end of the address only draws games with Ground.
- Match history, on the title screen: your last 50 games, with the trainer, place, turns and final field. Games you leave after the first fight are kept too.
- Export log, on each game in the history and on the game over screen: a small file that replays the whole game, so the bots can be tuned on it. It doesn't hold your name.

### Changed
- A saved game that an update makes impossible to continue moves to the match history, where it can still be exported.

## 0.10.0 (2026-12-24)

### Added
- Psychic, a new lobby type modeled on Battlegrounds' Aberrations: discard cards for power, and wake an Emissary in combat. A lobby now draws 5 of 11 types. It has 21 new Mart Pokémon: Ralts, Kirlia, Gardevoir, Abra, Kadabra, Alakazam, Inkay, Malamar, Girafarig, Farigiraf, Elgyem, Beheeyem, Veluza, Sigilyph, Gothita, Gothorita, Cosmog, Cosmoem, Duosion, Reuniclus and Mewtwo. Unown and Solosis are its tokens.
- The Emissary. With Psychic in the lobby, everyone shares one of three at random: Solgaleo, Lunala or Necrozma. Yours waits off the field and grows for the whole game, and joins a fight once enough of your Psychic Pokémon have fainted in it.
- Some Activates ask for a card from your hand to discard. Linked cards come in pairs: play one, and the other is discarded. They look temporary on your bench, and pointing at one fades the other.
- Two items for Psychic: Twisted Spoon (your Pokémon get +1/+1) and Sparkling Stone (your Emissary gets +7/+7). Both are used twice if you discard them. Odd Keystone can appear now too.
- Two Psychic trainers. Sabrina: discard a card for a random Psychic Pokémon. Olympia: get 2 random Pokémon, of which you play one.
- Three neutral trainers. Hilda: your left-most and right-most Pokémon get +2/+1 and attack as each combat starts. Whitney: once per turn, after you buy 3 Pokémon, get a plain copy of one of them. Acerola: guess which of 2 Pokémon your next opponent had last combat to get a Pearl.
- Mew, Psychic's Badge 7 Pokémon.
- The bots play three Psychic builds, and plan what to discard: Alakazam gets three cards at once, and cheap cards are bought to discard.
- The bots know what Malamar's Unown are worth in a fight, and build around two Malamar, or Malamar with Reuniclus.
- On Hilda, the bots pick which two Pokémon stand on the ends by trying every pair.

### Changed
- Golisopod also reacts to the Bugs you play, as its Battlegrounds original does: each gets the Atk for good, and Golisopod improves.

## 0.9.0 (2026-12-23)

### Added
- Hard mode, a switch on the title screen, off by default. From turn 5, the other trainers' money grows by ₽2 a turn instead of ₽1, up to ₽24 instead of ₽12. Yours stays the same. A saved game keeps the mode it was started in.
- Steel, a new lobby type modeled on Battlegrounds' Mechs. A lobby now draws 5 of 10 types. It has 19 new Mart Pokémon next to Ferroseed and Dhelmise: Klang, Klinklang, Magnemite, Magneton, Magnezone, Beldum, Metang, Metagross, Tinkatink, Tinkatuff, Tinkaton, Varoom, Revavroom, Durant, Klefki, Orthworm, Zamazenta, Zacian and Registeel. Klink is its token.
- Two Steel trainers. Poppy: from Badge 4, Discover a Pokémon with Magnet Pull for ₽1. Jasmine: set a Secret each turn for free. There are four (Iron Defense, Double Team, Toxic Spikes and Endure); each happens once in combat, and waits until it does.
- Three neutral trainers. Penny: after every refresh, two random combat keywords go to random Mart Pokémon. Perrin: remove a Pokémon and Discover one a badge lower. Mallow: throw Mart Pokémon into a pot, and after 3, Discover one of their types.
- Ekans, a Dark token with Toxic, from Toxic Spikes.
- Keywords a Mart Pokémon has gained show on its card.
- Porygon, Normal's support card for Steel at Badge 4. Aftermath: summon plain copies of your first 2 Steel Pokémon that fainted this combat.
- Geeta can offer Magearna, now that Steel can be in the lobby.
- The bots play three Steel builds: Metagross's Metal Coats, Magnet Pull with Tinkaton and Registeel, and Durant. They also choose whether to merge a card or play it.
- With Tinkaton or Registeel out, the bots look for cards with Magnet Pull before anything else, and merge them once the turn's Pokémon are on the field.
- With Metagross out, the bots look for Pokémon with Stalwart of any type, and for more to use on it.
- The bots count the text of the cards merged onto a Pokémon when they decide what to keep, and reroll for the Durant build's missing pieces before they buy ordinary cards.
- The bots play the five new trainers' skills.
- Magnet Pull carries a card's text as well as its stats and keywords.
- A Pokémon's popup lists the cards merged onto it, and what their text does.

### Removed
- The switch that turned the turn timer off. Every game now has the timer.

### Fixed
- Stats a TM gave a Ferroseed or Dhelmise in the Mart no longer become permanent when it merges: they end on your next turn, as the TM says.

## 0.8.0 (2026-12-23)

### Added
- A card that names other cards shows them in its popup, small, after its keywords: the Pokémon it summons or gets (Houndoom's Zubat, Gardenia's Ogerpon) and the items it uses or gets (Garchomp's Dragon Fang). Their keywords are explained too, and the names are bold in the card's text.
- Badge 7: eleven Mythicals, one per type, with Battlegrounds Tier 7 effects: Victini, Manaphy, Shaymin, Keldeo, Pecharunt, Lugia, Zeraora, Genesect, Rayquaza, Meloetta and Magearna. They are never in the Mart. Geeta brings one into a game, and effects that copy a Pokémon can copy it.
- Geeta, a neutral trainer. Champion Assessment: at the start of the game, Discover a Badge 7 Pokémon to get after you spend ₽60. It waits if your bench is full.
- Nemona's Copycat can offer a Badge 7 Pokémon. Rare Candy and Serena's upgrade can't target one.

### Changed
- Mart items come from a pool the whole lobby shares, as Battlegrounds' Tavern spells do: 5/7/9/11/9/7 copies of each Badge 1–6 item. A copy is back as soon as the item leaves the Mart, so buying never uses it up. Badge 4 and 5 items show up more often, Badge 1 items less.
- The pool has 15 copies of each Badge 1 Pokémon, down from 18, and 7 of each Badge 6 Pokémon, up from 6, as in Battlegrounds.
- Tapu Bulu, Spectrier, Tapu Koko and Slither Wing replace Shaymin, Pecharunt, Zeraora and Genesect in the Mart. They are the same cards, at the same badge; the four moved up to Badge 7.
- Muddy Water and Jungle Healing are no longer explained as keywords: their item cards show instead.
- Briar's Educated Guess choices show her skill portrait instead of her name.
- Zygarde and Druddigon get a random Apple Dragon: their texts no longer say Chromadrake.
- The Pokédex filters and sorts cards by Badge, not Tier.
- A Shiny now does what its Battlegrounds original's golden card does. For 31 cards that changes what it does:
  - The whole effect happens twice, Recoil included: Charizard, Charmander, Blacephalon, Grubbin, Yveltal and Wingull's triggers from Noibat, Pelipper, Tornadus and Noivern.
  - Incinerate is one Mart Pokémon for double its stats: Litleo, Numel, Heatmor, Scovillain, Larvesta and Ho-Oh.
  - Tokens: twice as many plain ones from Houndour, Houndoom, Houndstone and Vespiquen; one Shiny Rattata from Aegislash.
  - Two targets for Kartana and Shelgon. Marshadow's two copies are of one enemy, and Lucario's two Gems go on one Pokémon. Mienshao's Shiny Mienfoo get 2 Gems each.
  - Limits and improvements stay the same: Wailord once per turn (for 2 copies), Greninja 3 times per combat (2 Echoed Voices each), and Deerling, Sawsbuck and Echoed Voice improve once.
- After a lost combat, the bots sell their Komala for ₽5 (₽10 Shiny), and buy one from the Mart to sell it at a profit.
- The bots finish their builds more often: they only go for builds the lobby and the copies left allow, put a missing core card in over a bigger Pokémon, and don't sell the ones they have for filler.
- The bots pick the build they are most likely to finish early, and move to another when other players are already on it.
- The bots cycle: they keep their build's core cards and helpers, and always have a slot open for the rest, and once a build that grows from plays is running they buy cheap Pokémon to play and sell for it.
- The bots level toward the badge their build's missing piece needs, and reroll for it once they are there, so their builds come together sooner.
- The bots play the Electric hand build better: they collect Luxio to make Luxray, keep looking until they have a Pokémon that grows the hand, don't start the build on a single Luxio or Pincurchin, and only buy one with an Electric Pokémon in the hand for it to summon.
- The bots play all their other builds better too. Each was reviewed on its own: which cards start it, which it needs, what is worth cycling, and where its Pokémon stand. Vikavolt attacks early, Golisopod waits behind two Pokémon that summon, Slither Wing gets the items, and Ampharos is played for with every cheap card.
- The bots have a new Dragon build: Dracozolt, whose Exp. Shares grow with every bonus to Mart items, beside a Dragonair or Tyrunt that keeps the gains.
- The bots have a new Bug build: Rabsca, whose Rellor grow with every Mart item used this game, with Ditto, Ninjask or Accelgor to bring more of them.
- The bots have a new Water build: two Feraligatr, which grow the field with every card used on a Pokémon, with Oranguru to use each card twice and Golduck to make Mart items stronger.
- The bots want Ninjask in every build that runs on Aftermaths, and put the build's own Aftermath left-most for it.
- The bots go to Badge 2 on turn 2, before anything else. Cynthia still buys her Amulet Coin first.

## 0.7.0 (2026-12-21)

### Added
- Dragon, a new type with 19 Pokémon from Bagon to Garchomp. Reshiram, Noibat and Dracovish count as Dragons too. Dragons grow on Debuts (Salamence), Charges (Gible, Garchomp) and items (Dragonite), and Tyrunt and Dragonair keep what they gain in a fight for good.
- Five Chromadrake tokens (Applin, Flapple, Appletun, Dipplin and Hydrapple), which Zygarde and Druddigon get at random. Three of a Chromadrake triple into its Shiny.
- Bagon's Training: reach 6 Atk on your field and it gains Stalwart for good. Reaching it in a fight gives Stalwart for that fight only.
- Dragon Fang, a Dragon item at Badge 4 for ₽2: +3/+2 to your Pokémon, again to your Dragons, and again to your Pokémon with Stalwart.
- Drampa, a Normal Pokémon at Badge 4 that only appears with Dragon. Aftermath: give 2 friendly Dragons Stalwart.
- Terapagos, a Normal Pokémon at Badge 5: your Debut effects trigger twice.
- Two Dragon trainers.
  - Iris's Fighting Spirit Discovers a Dragon for ₽1, from Badge 4.
  - Clair's Rising Current adds a Dragon to the Mart every time it is refreshed.
- Three neutral trainers.
  - Lyra's How It's Done summons an exact copy of a friendly Pokémon, once per game. The copy is free: it takes no card from the pool.
  - Serena's Upgrades, People! replaces a Mart Pokémon with a Discovered one of the next badge (Badge 6 stays Badge 6), for ₽1.
  - Drasna's At That Age triggers a friendly Pokémon's Debut, for ₽0, from turn 3.
- A lobby now draws 5 of 9 types.
- Art for the five new trainers. Clair has no card of her own, so her pictures come from Kingdra cards.

### Changed
- Drampa's Debut doubling moved to Terapagos.
- Leftovers is gone: Dragon Fang took its place among the 66 items.
- Shelgon is 3/3, so it never has less HP than Bagon.
- The bots play three Dragon builds and use the new trainers' skills, Tyrantrum and Druddigon.

## 0.6.0 (2026-12-20)

### Added
- Bug, a new type with 21 Pokémon from Kricketune to Accelgor. It summons small Pokémon when its own faint, grows the Bugs it summons in a fight, triggers its Aftermaths again, and gives every Bug lasting stats wherever it is: on the field, on your bench and in the Mart.
- Four Bug tokens that only appear in a fight or from a Debut: Kricketot, Combee, Weedle and Rellor. Three of a token evolve like any card: Kricketot into Kricketune, Combee into Vespiquen, Weedle into Kakuna and Rellor into Rabsca.
- Dunsparce, a Normal Pokémon at Badge 4 that only appears with Bug. Retaliate (3): your Mart items give an extra +2/+1 for the rest of the game.
- Two Bug trainers.
  - Viola's Capture the Moment gives every Pokémon she summons in a fight +1/+2 and Taunt.
  - Katy's Secret Ingredient goes before every other Prankster: her Pokémon with the lowest Atk gets "Aftermath: give your other Pokémon this Pokémon's Atk and HP". It gives what the Pokémon has when the Aftermath triggers, so a Pokémon knocked out gives only its Atk.
- Three neutral trainers.
  - Emma's Solve the Case makes a Pokémon on your field Shiny, for ₽0, once per game.
  - Roxie's Ramping Up gains ₽2 each time she earns a badge.
  - Canari's Follower Reward adds up the badges of the cards and items she buys and gets a Present for every 20. Her text counts down.
- A lobby now draws 5 of 8 types.

### Changed
- The bots use items on Genesect, level a badge sooner with Roxie, and count Canari's purchases toward her Present.

## 0.5.1 (2026-12-20)

### Added
- A Build Planner in the Pokédex, on the title screen and in a game. Click a Pokémon to mark it (on a touch screen, tap it and press "Mark for build"), up to 7, and save up to 20 builds in your browser. You can duplicate and delete builds, and export or import one at a time as a code or a file.
- The cards of the build you select glow in the Mart and wear a gold ribbon. A chip next to the Mart's name says how many are there, and switches to another build.
- A "View board" switch over every Discover, Choose One and triple choice. Turned on, it puts the choice aside so you can read your field, your bench, the Mart and the Pokédex before you decide. Nothing can be bought, played or sold meanwhile, and the turn timer keeps running. Turning it off, or Esc, brings the choice back.

### Changed
- Endless mode: at the end of every turn, the stats of every Pokémon on the field of the two rivals are multiplied by 1.5 (rounded down). Stats that last only for the turn are left out, and so are their bench and your own field.
- Maractus is now Bountiful Bedrock (3/4): at the end of every 2nd turn, get a random Grass Pokémon (2 when Shiny). Its card says how many turns are left.
- Tropius is now Living Prison (4/5): Activate (₽1) to gain the stats of the next Pokémon you buy this turn (double when Shiny). The other players Activate it before a buy they can still afford.
- Grass has no more effects that make other Grass effects give extra stats; Maractus and Tropius were the only two.

### Fixed
- The R and F keys no longer reroll or freeze the Mart while a choice is open.

## 0.5.0 (2026-12-20)

### Added
- Electric, a new type with 21 Pokémon from Elekid to Ampharos. It plays with the cards in your hand: some summon a copy of a Pokémon from your bench when a fight starts, some grow while they wait there, some buff the Pokémon waiting there, and some trigger the Debut of the Pokémon next to them. It also finds random combat keywords, makes your Mart items better and gets you Mart items as you play Pokémon.
- Shinx, Pincurchin and Luxio summon from your bench in a fight. The copy leaves its card, which stays on the bench; the other player's copy drops in from their edge of the field. A Boxed Pokémon is never summoned and never counts.
- Audino, a Normal Pokémon at Badge 4 that only appears with Electric. Its Activate (₽0) triggers the Debut of a friendly Electric Pokémon. You pick the Pokémon, and then anything its Debut asks for.
- Two Electric trainers. Elesa's Highway Star gets you a random Electric Pokémon after every 5 Pokémon you sell (items that sell a Pokémon count), and her text counts down ("3 left!") for you and for the players you look at. Iono's Electric Streamer opens on turn 4 for ₽0: you pick a Pokémon in the Mart, then Discover an Electric Pokémon to replace it.
- Three neutral trainers.
  - Ariana's Rocket Rouse takes every card from the Mart. It costs ₽11 on turn 1 and ₽1 less each turn, and the price starts over when she uses it.
  - Rosa's Encouragement gets her a plain copy of the leftmost card on her bench at the end of every 3 turns. Her text counts down the turns.
  - Gwynn's Unveil Secrets fills the Mart with Mart items, for ₽0, once a turn.
- When Tadbulb is sold, it pops like a bubble and a small spark runs to each item in the Mart.
- The other players can now build around Electric: a hand build, a Debut build and a cycling build, and Elesa and Iono play their skills.

### Changed
- Each game now has 5 of the 7 types, drawn at random, plus Normal.
- Cell Battery is now an Electric item at Badge 4 (₽2): give a Pokémon +2/+2, and your Electric Pokémon +2/+2. It takes the place of Earth Plate, which isn't in the game any more.
- Electric Memory is new at Badge 4 (₽4): get a random Electric Pokémon and a copy of it. It takes the place of Soft Sand, which isn't in the game any more.
- Minior replaces Skarmory. It is the same card: a Badge 1 2/2 with Stalwart that is always Shiny.
- Psyduck replaces Relicanth, and Golduck replaces Lapras. They are the same cards, at the same badges with the same TMs (Make It Rain and Rain Dance), but three Psyduck can now evolve into Golduck.
- The Pokédex can be filtered to Electric.

### Removed
- The old Cell Battery (Badge 6, ₽3: your Electric Pokémon gain "Rest: gain +2/+2"). The game has 66 Mart items, down from 67, and 170 Mart cards, up from 148.

## 0.4.0 (2026-12-20)

### Changed
- A Pokémon in a Discover glows when picking it would complete a triple, as in the Mart.
- A triple of a Pokémon that can evolve now asks you to choose: its next stage, or its Shiny self (double stats and text, and the end of the line). The Present comes either way, and ending the turn with the choice open evolves it. Bots always evolve.
- The evolution animation is about half as long (1.2 s, down from 2.4 s).
- Most Pokémon now have one type. A second type stays only where the Pokémon's Battlegrounds original is in two tribes: Scovillain (Grass/Fire), Reshiram (Fire/Dragon), Ferroseed (Grass/Steel), Dhelmise (Dark/Steel), Yveltal (Dark/Flying) and Noibat (Flying/Dragon). Charizard, Houndour and the rest are now one type, and "your Flying Pokémon" no longer counts them.
- A Pokémon is now in the game when any of its types is in the lobby, not just its main type. Yveltal appears with Dark or Flying, and Scovillain with Fire or Grass.
- Suicune replaces Palkia, Buzzwole replaces Koraidon and Pecharunt replaces Giratina. They are the same cards, at the same badge. Their Battlegrounds originals aren't Dragons.
- Noivern and Altaria are now Flying only, and Cyclizar and Drampa are Normal only. Farfetch'd and Squawkabilly are Normal only too.
- Yveltal now takes Rayquaza's place in Flying's list. It is the same card as in Dark.

- Litleo's Debut is now Picky Eater's: Incinerate a random Mart Pokémon (twice when Shiny), where it used to make the next Mart item cheaper. Its original is no longer Ominous Seer. The AI now counts it as an Incinerate card for its Fire builds, and no longer as a Debut that pays.

### Fixed
- Numel's Debut needs another friendly Fire Pokémon. It no longer picks itself as the one that Incinerates.

### Removed
- Rayquaza, and with it the count of Shiny Pokémon you've played. The game has 148 Mart cards, down from 149.
- The AI no longer looks for Rayquaza in its Flying build.

## 0.3.1 (2026-12-19)

### Added
- Your game is saved as you play. If the page is refreshed or closed, Continue on the title screen picks it up where you left it, with the turn timer where it was. A fight cut off by the refresh skips to its result. The save is removed when the game ends, when you start a new one, after 7 days, or when the game has been updated since.

## 0.3.0 (2026-12-19)

### Added
- Endless mode: when you win, you can keep going. #2 and #3 come back at 1 HP, but can't take damage any more. They get extra ₽ that grows every turn: +₽1, then +₽2, +₽3, and so on. It lasts until your HP runs out, and your score is the rounds you survived.
- Flying, a new type with 21 Pokémon from Skarmory to Rayquaza. It makes extra ₽ and collects Feathers (5 Mart items that only appear when Flying is in the lobby), and its strongest Pokémon grow as you gain ₽, spend it, use Mart items or Discover cards.
- Two Flying trainers. Skyla's Skyliner gives you ₽1 after you buy a Flying Pokémon. Kahili's On Target opens on turn 3 and gets you a random Feather for ₽2.
- Each game now has 5 of the 6 types, drawn at random, plus Normal. You see which ones when you choose your trainer, and under the player list for the rest of the game (on a phone, tap Log).
- Squawkabilly, a Normal Pokémon at Badge 4 that only appears with Flying: when you sell it, it refreshes the Mart with Flying Pokémon and takes a random one for you.
- Activate, a new kind of ability: press the button on the Pokémon and pay its cost to use it, once per turn. Making the Pokémon Shiny lets you use it again. Corvisquire is the first to have one.
- The other players can now build around Flying, and use its ₽ makers in other builds.
- Pokémon in the Mart now show their stat changes, as the ones on your field do: from Honey, Ninetales, Jungle Healing and everything else that buffs the Mart.
- An item, TM or Gem used on a Pokémon in the Mart now flies to it.
- A card taken by Lure Ball or Mela's Starfire now flies from the Mart to your hand: in blue for Lure Ball, in burning red for Starfire.
- In combat, a summoned Pokémon now bursts out of the place of the one that summoned it, and the row slides apart to make room. One that returns through Sturdy rises where it fell, and Zinnia's copy is announced with "Dragon Ascent".
- A Pokémon knocked out on your turn (by Agatha, Spinda, Spiritomb or Spell Tag) now faints on the field, and what it summoned bursts out of its place.
- Recoil now hits your HP and armor with a crimson burst that shows the damage, once the card that caused it lands. When Vulpix or Ninetales undoes it, the number shows in gray with a blue "no" sign instead.
- A Pokémon's details now show what it has from Gems, and how many were used on it. While you aim Expert Belt, every Pokémon with Gems shows it on the card, on your field and in the Mart.
- A "This game" strip on your bench's label shows everything that lasts for the rest of the game: what your Gems give, extra stats on your Mart items, buffs to the Mart or to a type, extra maximum ₽ and so on. A number lights up when it changes, and hovering or tapping the strip explains each one. "Items used" moved there from the field.
- Bouffalant's Aftermath now shows in combat: a shot in its type's color flies from where it fell to the Pokémon that knocked it out.
- A stat that differs from the printed one now has its own color: green when higher, red when lower. In combat, the HP of a damaged Pokémon is red.
- Selling a Deerling or Sawsbuck now sends a gust across your field before the stats go up: leaves for the Summer Form, snow for the Winter Form, both for Sawsbuck.
- After End Turn, the fight now waits until everything your Rest effects caused has finished showing.
- Incinerate now shows: the Mart Pokémon burns up, and its embers fly to the one that Incinerated it before its stats go up. Several burn one after another.
- Shiny Charm now shows the Pokémon turning Shiny: it flashes white, comes out in its Shiny colors in a ring of stars, and its stats follow.
- Choose One now shows: the card parts in two lights and its options split out of it, and the one you pick goes back into the card it is for. Each option has its own picture of what it does, on Pokémon, TMs and Mart items alike.
- A completed Training now shows: the counter fills, swells over the Pokémon in a burst of gold, and its reward follows.
- Money and armor you gain now show: coins drop into their slots with the amount beside them, a higher maximum ₽ opens a new slot, and your shield swells with the armor it got.
- ₽ waiting for your next turn (Relic Coin, Pay Day, Lusamine) now shows on the "Next turn" strip, and drops in when that turn starts.
- Expert Belt now shows the Gems crossing from the neighbours to the target. The neighbours lose the stats as the Gems leave, and the target gains them as they arrive.

### Changed
- The end of the game is now a popup, with the table still showing behind it.
- Lapras is now a 3/8 at Badge 5, up from a 4/4 at Badge 4. Its TM is Rain Dance: your Mart items give an extra +1/+1 for the rest of the game. It used to be Helping Hand, which gave your Pokémon +4 Atk or +4 HP until your next turn.
- Cloyster is now a Badge 4 Pokémon, down from Badge 5.
- Oricorio (Baile Style) is now 4/8, and gives Mart Pokémon +1/+2 for the rest of the game whenever you use a card from your hand on it. Oranguru repeats this. It used to be 5/5, and gave +5/+5 when played and when knocked out.
- Bea's Crossroads now costs ₽1, down from ₽3.
- Trainers now start with the armor of the Battlegrounds hero their skill comes from. Most have more than before: Mela has 20, up from 8, and Cynthia 17, up from 6. Gardenia (13) and Sonia (15) also have more.
- A Pokémon is now in the game when its main type is in the lobby. Its second type no longer counts: Charizard, for example, needs Fire, not Flying.
- Your trainer's skill now shows when it works: the tile beats when a passive triggers, such as Lana's TM or Lusamine's ₽1. A passive that isn't open yet is dimmed, and any locked skill bursts into color when it opens, such as Flannery's at 150 damage.
- When a Resilient Pokémon is attacked, stone plates close around it to take the blow.
- Keywords now visibly come and go, in the Mart phase and in fights: Taunt's shield slams on and breaks in two, Stalwart's bubble swells and bursts, Sturdy's flames flare up and go out, Double Hit's gusts blow in and away, and Toxic pops in and drops off. This also shows when one wears off at the start of your turn.
- Oranguru now also repeats what reacts to the card you use: with it, a Mart item used on a friendly Pokémon triggers Charizard, Ho-Oh, Lilligant and Feraligatr twice (three times with a Shiny Oranguru). Each time also counts toward Water's "every 3 items used". It now works with every item used on a Pokémon: Lava Cookie, Metronome, Friend Ball, Pokéblock, Rare Candy, Poké Flute, Leftovers, Shiny Charm and Baton Pass used to be left out. Cards used on a Mart Pokémon are no longer repeated, since Oranguru says "a friendly Pokémon".
- Gem Day is now a Badge 3 Mart item, sold for ₽1 when Fighting is in the lobby, and using one counts as using a Mart item. Its two options are Arm Day (your Gems give an extra +1 Atk) and Leg Day (+1 HP), and it has its own icon.
- What an Aftermath summons outside combat now joins your field and stays: knock out Houndour with Agatha, for example, and you get two Zubat. They can evolve, and a full field sets off Doublade and Giratina.
- Sturdy outside combat now works as it does in combat: the Pokémon comes back after its Aftermath, to the right of what it summoned, or not at all if your field is full by then.

### Fixed
- Darmanitan now grows only when another friendly Fire Pokémon deals damage, not any Pokémon.
- Volcarona skips the Fire Pokémon that dealt the damage, not itself, so it grows when another Fire Pokémon hits.
- Blacephalon's Aftermath also hurts enemy Fire Pokémon. Only your own are spared.
- Chatot's Training now also completes when a summoned Pokémon, or one that returned through Sturdy, fills your field, in a fight too. Only playing one counted before. Its +2/+1 is permanent, also when it comes during a fight.
- Miracle Seed and Jungle Healing now get the extra stats your Mart items give, like Honey, Pokéblock and Silver Powder. Delibird can now find Jungle Healing.
- Expert Belt moved the neighbours' Gems at what a Gem gives now, so Gems used earlier took away more than they had given and the target gained too much. It now moves exactly what they gave.
- Expert Belt now also takes Gems from a Pokémon that evolved or merged after they were used, and Primeape's permanent Gems from combat. Used on a Pokémon in the Mart, it takes the Gems of the ones beside it there.
- Nature Power and Pokéblock used on a Pokémon in the Mart now buff that Pokémon too, not only the others that share a type with it.
- Retaliate now lights its bolt when it triggers in combat.
- Kecleon and Quaquaval now glow when they improve at the start of a turn, once the Mart is back. Quaquaval has a bolt like the other cards that trigger.
- A Stalwart block and Toxic now always show in combat, even when other damage lands at the same moment.
- HP lost in combat without damage, such as to False Swipe, now shows as a number on the card.

## 0.2.1 (2026-12-18)

### Added
- Komala, a new Normal Pokémon at Badge 4 (from Tortollan Blue Shell, 3/6): if you lost your last combat, it sells for ₽5. Dragging it onto the Mart pays the right amount.

### Changed
- Numel's debut still lets you pick the Fire Pokémon, but the Mart Pokémon it Incinerates is now random.
- Selling and reordering are drag only: the Sell button and the ◀ ▶ arrows (in the Field header and under a tapped Pokémon) are gone. Drag a Pokémon onto the Mart to sell it, and along the field to move it.

### Fixed
- The Magnet Pull preview no longer stays on the target after you move off it or let go.

## 0.2.0 (2026-12-18)

### Added
- Seven new neutral trainers. **Dawn** (*Grand Festival*) skips turn 1 and Discovers a Badge 6, 4 and 2 Pokémon, each arriving when she earns that badge. **Taunie** (*Fashionably Late*) skips turns 1 and 2, then Discovers a Badge 3 and a Badge 4 Pokémon. **Briar** (*Educated Guess*, ₽1) bets on a coming fight between two other players; if she's right she gets 3 Pearls. **Professor Sada** (*Paradox Rift*, ₽2, opens turn 3) Discovers a plain copy of one of her Pokémon that fainted last combat. **Gloria** (*Champion Time*): after her Pokémon attack 14 times, her first Pokémon bought each turn is free. **Zinnia** (*Dragon Ascent*, from turn 7): once per combat, as soon as her field has room, she summons a copy of her Pokémon with the most HP. **Lusamine** (*Paradise Reserve*): each Pokémon she sells gives ₽1 next turn.
- A skipped turn means no buying or anything else: the Mart is locked and a banner says to end the turn.
- A new Dark trainer, Agatha. Her skill, Unnatural Selection (₽1), opens at Badge 2: knock out a friendly Dark Pokémon to get a random Dark Pokémon at your badge or lower.
- A new Fighting trainer, Bea. Her skill, Crossroads (₽3), opens at Badge 4 and Discovers a Fighting Pokémon at your badge or lower. Until then her skill shows the badge it opens at.
- A new Grass trainer, Gardenia. Her skill, Solar Power, gives an Ogerpon for every 10 cards she buys (Pokémon and items). Her skill shows the count.
- A new Water trainer, Lana. Her skill, Lana's Aid, gives a random Move at the start of each turn, from a Pokémon at your badge or lower.
- A new Fire trainer, Mela. Her skill, Starfire (₽2), takes any card from the Mart, Pokémon or item, and costs Recoil 2.
- Cards now have a background. Each Pokémon stands in a scene of its type, such as flames, waves or a moonlit hill, over a floor in the color of its second type. Type items sit in a ring of their type's symbol, and neutral items, evolution items, Gems, Moves and Presents each have a pattern of their own. Shiny and special cards keep theirs under a gold or purple tint.
- Evolving now has an animation: the copies (and the stone, if one was used) fly to the middle of the field, spin together and merge in a flash, and the evolved Pokémon bursts out with its reward. You can keep playing while it runs.
- A card an effect adds to your hand, such as a Gem, now drops in with a flash instead of just appearing. If a Send Out gave it, it follows the Poké Ball opening; if it came during combat, it arrives once the shop is back.
- Discovers now have a lead-in. A Present or item flies to the middle, shakes and bursts, then the table dims and the choices fan out. Other Discovers, form choices and the trainer pick fan out the same way without the burst.
- Rare Candy now plays the evolution animation too: the Pokémon and the candy fly to the middle and merge.
- A card an effect adds to your hand during combat, such as Torkoal's Aftermath, now drops into the hand the moment it happens, instead of after the fight.
- Silvally, a new Normal Pokémon at Badge 5: Stalwart and Double Hit, and when it attacks it first removes Taunt, Sturdy and Resilient from its target. A counter to small summons and walls.

### Changed
- Text can no longer be selected, and images can't be dragged natively, during play, so dragging across the table never turns into a selection that fights a card drag.
- Magnet Pull is now played by dragging: hold the card just left of a Pokémon it can join and that Pokémon crackles with static; let go and the card slides under it and merges. Dropped anywhere else, or clicked, it is a normal card that takes a slot. Dragging works with a full field too, since a merge needs no slot.
- Zarude's Training now puts Jungle Healing in your hand instead of using it at once. Play it when you want the lasting Mart buff to start.
- Type: Null replaces Audino: same Badge 2 card, and three of them evolve into Silvally.
- Munchlax now evolves into Snorlax: three Munchlax make a Snorlax.
- Rare Candy on a Badge 6 Pokémon now turns it into a different random Badge 6 Pokémon instead of doing nothing. On lower badges it still goes up exactly one badge.
- The Copycat item is now called Escape Rope, so it no longer shares a name with Nemona's skill. It works the same.
- Sturdy now works on your turn too, not just in combat. A Pokémon with Sturdy knocked out in the Mart phase (by Agatha, Spiritomb or a Spell Tag) runs its Aftermath, then stays in its place with its Atk and 1 HP, and loses Sturdy.
- Karen's skill is now Revival Blessing (₽0): give a friendly Pokémon Sturdy until your next turn. Her extra Dark slot in the Mart is gone.
- Maylene's Bulk Up now costs ₽1 and gets 2 Gems, and can be used twice a turn.
- Erika's Overgrowth now counts Grass Pokémon you play, not buy: every 3 take ₽3 off your next badge. It no longer gives Sunkern.
- Nessa's skill is now Nessa's Ambitions (₽1): Discover a Water Pokémon. It opens once your field has 30 total Atk, and stays open after. Until then her skill shows the Atk so far. Rain Dance is gone.
- Flannery's Flame Charge now has a goal: once her Pokémon have dealt 150 damage in combat over the game, she gets 2 random Fire Pokémon at the start of each turn. Her skill shows the damage so far.
- A player's HP is now a red heart that drains and their armor a blue shield to its right, in the player list (in place of the health bar) and on the trainer cards.
- A Boxed card's Atk, HP and effects now sit in front of the glass at full brightness, so you can read them while it is shut.
- A Pokémon's Atk is now an orange burst and its HP a red heart, so they differ by shape as well as color. In combat the heart drains as the Pokémon loses HP.
- Atk, HP and damage of 1,000 or more are shortened on cards: 1231 shows as 1k2 and 33747 as 33k. The large card also gives the exact numbers.
- The damage cap now lasts until the top 4. One combat deals at most 5 damage on turns 1–3, 10 on turns 4–7 and 15 from turn 8, and the cap is gone once 4 or fewer players are left. Before, it was 5 on turns 1–4 and then nothing.
- The reward for evolving is now a Present card in your hand instead of a Discover on the spot. Play it whenever you like to Discover a Pokémon. Its badge is set when you evolve (one above yours at that moment) and doesn't go up while you keep it. It takes up a hand slot, and is lost if your hand is full when you evolve.
- Dragging a card out of the shop buys it once a third of the card is below the line. Before, only the cursor counted, so a card held by its top could be well onto the board and still go back.

### Fixed
- Kyogre now repeats the Muddy Water that Tapu Fini uses in combat (its Strike and Aftermath), as its text says: "Your Moves and items used in combat trigger an extra time."

## 0.1.4 (2026-12-17)

### Added
- Send Out effects have an animation: a Poké Ball opens over the Pokémon, which bursts out in a flash of its type's color. A ring goes out for each time the effect triggers, so extra triggers show. Any buffs it gives follow the burst.

### Changed
- Your trainer and your opponent's are now cards: the portrait fills the panel, with their name, health and armor on top and the skill as a tile. The tile glows when you can use the skill, dims when you can't, and has a bolt (or Erika's progress) if it works by itself. The same card tops each choice when you pick your trainer, and the details shown for a player in the list, with their current health and badge. Portraits and power art are text for now.
- Clicking a player in the list no longer opens a window. Hovering them shows everything, now including their badge; on a touch screen, tap them for the same popup.
- Choosing a target now shows an arrow from the card to your cursor. Items and Gems that need a target no longer follow the cursor: drag one and let go over the target to use it in one move, or anywhere else to cancel. The same arrow shows for Pokémon effects, discards, Absorb and trainer skills.
- A Pokémon whose effect needs a choice now stands on the board while you choose. Grumpig and Mewtwo ask for their discard straight from your hand instead of in a window.
- A Pokémon's Atk and HP now animate when they change, in the shop phase and in combat: the number counts to its new value and a +2 or −2 shows over the badge. Atk gains flash, HP gains send out rings and losses sink. A buff from an item or Gem shows as it lands.
- Sonia's Lucky Egg now gives one Pokémon every other turn. The Pokémon you Discover on turn 1 goes to your hand Boxed and opens on turn 2. Each odd turn after that brings another Boxed copy, which opens on the next turn.
- Every player now has a different trainer. You choose first, then the bots pick from the rest.
- Bots are named after the trainer they play instead of having names of their own.
- Everyone starts with 30 HP instead of 40. Trainer armor is Flannery 8, Nessa 8, Erika 8, Sabrina 9, Maylene 2, Karen 9, Nemona 8, Cynthia 6 and Sonia 7.

## 0.1.3 (2026-12-17)

### Changed
- Sonia's Starter Pick is now called Lucky Egg. It Discovers a Badge 1 Pokémon that starts a three-stage line (no longer +1/+1, and no longer limited to starter basics), then gives you another copy of it every other turn, starting on turn 2.
- Cynthia's Ace is gone. She now has Amulet Coin, which was Erika's Growth: for 3 money, gain 1 maximum money. Erika's new skill is Overgrowth: after you buy 5 Grass Pokémon, your Send Out effects trigger an extra time. Her button shows how many you have bought.
- Nemona's Copycat now costs 1 and replaces your shop with plain copies (no Shiny or Mega, any badge) of your last opponent's board, and the items in the shop are gone, instead of adding one copy to your hand.
- Maylene's Bulk Up is now free: once a turn, give a friendly Pokémon +1/+1, doubled for a Fighting Pokémon. The bonus grows by 1/1 every turn. It no longer gives Moxie.
- Money has its own strip at the bottom right, under your health and trainer skill. It shows up to 10 coins and a count of money left over the most you have this turn (for example 9 / 12). A coin fades only when you spend one of your first 10.

## 0.1.2 (2026-12-17)

### Changed
- The running text during combat is gone. Ribbons announce the start of the shop phase, the start of combat and its result.
- Lasting effects are drawn on a card's edges instead of as small icons: a steel shield for Follow Me, a golden bubble for Stalwart, flames for Sturdy, gusts for Double Hit and blades for Sweep. Toxic, Aftermath and Strike have emblems on the bottom edge, and Prankster, Anticipation, Rest, Rage, Moxie and "Whenever…" effects share a lightning bolt. Keyword explanations show the same art.
- Cards sit a little further apart to make room for them.
- 17 cards gained Follow Me and lost 1 Atk: 2 per type (Charmander, Torkoal, Wailmer, Shellder, Snivy, Leafeon, Ralts, Kirlia, Timburr, Zamazenta, Purrloin, Umbreon, Dratini, Druddigon) and 3 for Normal (Lillipup, Herdier, Lickitung).
- Cards on either board no longer show their tier, in or out of combat.
- Discovers, form choices and the trainer pick no longer open a window: the choices sit under a ribbon.

### Added
- Hovering over a player also shows their most common Pokémon type.
- A Pokédex listing every card in the game's rotation, with filters by type, items and tier.

## 0.1.1 (2026-12-17)

### Added
- Dragged cards follow the mouse or finger. The row closes up behind them, the board parts to show where a Pokémon will land, and a card that is put back glides to its old place.
- A menu under the player list, with New game and a placeholder Pokédex.
- Each player's last 5 combats, on hover or in the window a click opens.

### Changed
- The log is now behind a button on the player list, takes the list's place and shows every entry.
- Buying a card closes up its place in the shop.
- Clicking a player shows their most common Pokémon type instead of their board.
- AI players take their turns as yours opens, so what you see of them is current. They also get first pick from the shared pool.

## 0.1.0-alpha (2026-12-17)

The first alpha: a playable browser prototype of the fan-made, non-commercial Pokémon auto battler.

### The game
- A lobby of 8: you against 7 AI trainers on Normal difficulty.
- 137 Pokémon, 5 special forms, 46 items and 9 trainers.
- Recruit turns with a shared Pokémon pool, shop, freeze, badges, hand and a 7-slot board, plus an optional turn timer.
- Triples, stone evolutions, Megas, G-Max and Shinies.
- Automatic, seeded combat with type weakness, keywords and ghost opponents.
- Sabrina's Future Sight card waits in your hand, Boxed, until turn 4.

### Interface
- Built for desktop and landscape phones. Cards can be dragged with a mouse or a finger.
- Trainer pick and Discover choices, targeting for effects, and a lobby with each player's board.
- Card details on hover or tap, with keyword explanations and a gem for each badge tier.
- Animations for bought and played cards, Discovers, unboxing, shop refreshes, and the switch between shop and opponent.
- Combat playback at ×1, ×2 or ×4, with Skip. The opponent's details sit beside the field, the loser takes the damage over their health, and the shop returns by itself.

### Tools
- `npm run sprites` caches the art locally as webp.
- `npm run balance` writes the balance report from AI games.
- Game data is built from the design docs.

### Not included yet
- Easy and Hard AI, stats and run history, save and load, and sound.
- Electric, Flying and Ground as shop types, and the trainers Iono, Rika and Skyla.
- Final keyword names on cards.
- Balance changes: card numbers are first-pass. See `docs/balance-report.md`.
