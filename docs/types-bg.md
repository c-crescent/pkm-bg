# Types rebased on Battlegrounds (0.2, draft)

> Started 2026-12-18. **Approach (decided):** build all 11 types from their Battlegrounds tribe's mechanics first, then sprinkle the Pokémon themes and specifics back in. Until then this file uses Battlegrounds terms.
> Counts come from `docs/reference/hsbg-cards.json` (patch 37.2.2): shop minions of Tier 1 or higher with text, Timewarped and Duos-only cards left out. A card counts once per mechanic it mentions.

## Terms

The game's existing names for the same Battlegrounds mechanics, to use when the themes come back:

| Battlegrounds | In the game today |
|---|---|
| Battlecry | Debut |
| Choose One (its own keyword, not a Battlecry) | Choose One |
| Deathrattle | Aftermath |
| End of turn | Rest |
| Start of Combat | Prankster |
| Rally (whenever this attacks) | Charge (renamed from Strike, user, 2026-12-18) |
| Divine Shield | Stalwart |
| Reborn | Sturdy |
| Taunt | Taunt (renamed from Follow Me, user, 2026-12-18: Taunt is already a Pokémon move) |
| Venomous | Toxic |
| Windfury | Double Hit |
| Spell | Item, with a type: **Mart**, **TM** or **Gem** (user, 2026-12-18) |
| Tavern spell | Mart item |
| Spellcraft | TM (an item; was Move, user, 2026-12-18). Card text: "TM: <the move's name>" |
| Blood Gem | Gem |
| Consume (eat a Tavern minion) | Incinerate (renamed from Absorb, user, 2026-12-18: Absorb is a Grass move and Consume is Fire's) |
| Avenge (after X friendly minions die) | Retaliate |
| Magnetic (merge onto a friendly minion) | Magnet Pull |
| Resilient (takes half damage when attacked, rounded up; Season 15) | Resilient |
| Activate (n) | Activate (₽n) (name kept, user, 2026-12-19) |
| Bounty | Feather |
| Cleave ("also damages the enemies next to whomever this attacks") | Spread |

## Types

| Type | Tribe | Minions | What the tribe's cards do most (count) | Core in 0.2 (draft) |
|---|---|---|---|---|
| Fire | Demons | 25 | Tavern minions 7, hero damage 6, Deathrattle 5, Battlecry 5 | Damage your own hero for power, and eat Tavern minions |
| Water | Naga | 2 in this patch | Spellcraft (classic Naga) | Spellcraft, and a game-long count of spells cast |
| Grass | Elementals | 33 | Battlecry 7, sell 6, Tavern minions 4 | Buff Elementals in the Tavern, payoffs for playing and selling them |
| Psychic | Aberrations | 28 | Deity 13, discard 12 | Discard for power; the Deity is decided when we reach Psychic |
| Fighting | Quilboar | 23 | Blood Gem 21, Rally 7 | Make Blood Gems and raise what they give |
| Dark | Undead | 37 | Deathrattle 13, summon 10, Reborn 7, "this game" 5 | Reborn, Deathrattles, and Attack for the rest of the game |
| Bug | Beasts | 49 | Deathrattle 13, Taunt 12, summon 10 | Summon tokens on Deathrattle, and buff what you summon |
| Steel | Mechs | 35 | Divine Shield 11, Magnetic 9, Deathrattle 8 | Divine Shield and Magnetic |
| Flying | Pirates | 28 | Gold 10, Battlecry 5 | Extra Gold, and payoffs for buying and spending |
| Ground | Murlocs | 27 | cards in hand 10, Battlecry 8 | Venomous, buff cards in your hand, Battlecry payoffs |
| Electric | Dragons | 29 | end of turn 8, Battlecry 7, Tavern spells 5, Start of Combat 4 | Battlecry and end-of-turn growth, and Tavern spells |
| Normal | Neutral | 88 | Every mechanic, in small doses | Trigger doublers, generic payoffs, and cards that feed each tribe |

**Dragon** is a second type only where the Battlegrounds original is a Dragon: Reshiram (Fire) and Noibat (Flying). It is never a lobby type, and cards can name it.

## Decided (2026-12-18)

1. **Consume moves to Fire** (Demons eat Tavern minions). The theming changes later.
2. **Psychic is out of the MVP.** The Deity question waits until we reach Psychic.
3. **Murlocs are the Venomous tribe,** so Toxic belongs to Ground.
4. **Normal is modeled on Battlegrounds' neutral minions:** the trigger doublers, generic payoffs, and cards that feed each tribe, all 11 of them.
5. **One type at a time, starting with Normal.** For each type the user gives the draft card mapping first; no card suggestions before that.
6. **Moved by the rebase:** the item synergy goes to Electric (Dragons) and the currency to Flying (Pirates). **Skeleton tokens stay with Dark** (Undead), not Bug (user).
7. **The currency is Pokédollars, written ₽** ("gain ₽2", "costs ₽3"), replacing "money" (user, 2026-12-18). The currency strip needs a UI update (planned, not built): keep the 10 gold coins with a ₽ stamped on each, count "₽5 / 7", price chips "₽3", the card price badge stays a bare number, and "money" in UI text becomes ₽. Code names (`gold`, `moneyBar`) stay.
8. **Tokens** (Sunkern, Greavard, Mienfoo, Zubat) never appear in the Mart; they come only from effects. They sell for ₽1 like any card, and "Mart Pokémon" buffs never reach them. 3 of a token evolve into its line's next stage (Sunkern → Sunflora, Greavard → Houndstone, Mienfoo → Mienshao); 3 Zubat make a Shiny Zubat. Sunflora, Houndstone and Mienshao are normal Mart cards at their badge (user, 2026-12-18).
9. **Leftover keywords** (user, 2026-12-18): **Training** is in use (Normal, Zarude). **Spread** (Battlegrounds' Cleave) stays for later types, though nothing in the MVP uses it. **Moxie** ("after this attacks and knocks out an enemy, if it survives") stays, and Kartana uses it. **Magic Guard is removed.**
10. **Dual types are rare** (user, 2026-12-19; [dual-types-plan.md](dual-types-plan.md)). A card has one type unless its Battlegrounds original is in two tribes: Scovillain (Grass/Fire), Reshiram (Fire/Dragon), Ferroseed (Grass/Steel), Dhelmise (Dark/Steel), Yveltal (Dark/Flying) and Noibat (Flying/Dragon). Normal is never a second type. Dragon is only where the original is a Dragon, so the bosses whose originals aren't were replaced: Palkia by Suicune, Koraidon by Buzzwole, Giratina by Pecharunt; Rayquaza left the game and Yveltal takes its place in Flying's list. Noivern and Altaria are Flying only, Cyclizar and Drampa Normal only, and Litleo (Fire only) is to be replaced later.
11. **A card is in the lobby when any of its types is** (user, 2026-12-19), plus Normal, which is always in. A card whose row says "Only when X is in the lobby" still needs X. The Pokédex hides nothing.

## Normal (draft)

24 cards at 2-3-4-7-5-3 (Silvally added at Badge 5 and Komala at Badge 4, user, 2026-12-18; Squawkabilly at Badge 4, user, 2026-12-19). The user gives the mechanics and picks the Pokémon. **Stats and text copy the Battlegrounds card** (stats from `hsbg-cards.json`), written in the game's terms; the user wrote the four cards with no Battlegrounds name. An evolution has its own effect and never less Atk or HP than its previous stage.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Munchlax | 2/3 | Training (buy 4 cards): gain +4/+4. | Gluttonous Trogg (T1) |
| 1 | Chatot | 2/3 | Training (fill your board): give your Pokémon +2/+1 permanently. | Patron Gatherer (T1) |
| 2 | Smeargle | 3/3 | Training (buy 5 cards): Discover a Badge 4 Pokémon. | Obsessive Artisan (T2) |
| 2 | Kecleon | 1/1 | Runaway: Discover a Badge 1 Pokémon. Improves by 1 badge at the start of each turn it's on your board (up to Badge 6). | Patient Scout (T2) |
| 2 | Type: Null | 2/1 | Aftermath: give a friendly Pokémon Stalwart. | Selfless Hero (T2) (was Audino's; replaced by Type: Null, user, 2026-12-18) |
| 3 | Zangoose | 1/1 | Toxic. | Deadly Spore (T3) |
| 3 | Snorlax | 2/3 | Debut: get 2 Poké Dolls. | Iron Groundskeeper (T3, 2/2) |
| 3 | Farfetch'd | 4/5 | Choose One: your Mart items give an extra +2 Atk for the rest of the game, or +2 HP. | Intrepid Botanist (T3) |
| 3 | Kangaskhan | 1/5 | Retaliate (3): give adjacent Pokémon +2/+2 permanently. | Budding Greenthumb (T3) |
| 4 | Spinda | 4/4 | Debut: knock out a friendly Dark Pokémon to get a plain copy of it. | Disguised Graverobber (T3). Only when Dark is in the lobby |
| 4 | Meowth | 5/8 | TM: Thief. | Silivaz the Vindictive (T6). Only when Water is in the lobby |
| 4 | Indeedee | 6/6 | After you play a Grass Pokémon, Grass Pokémon in the Mart have +3/+3 for the rest of the game. | Nomi, Kitchen Nightmare (T5), at +3/+3 (user). Only when Grass is in the lobby |
| 4 | Miltank | 3/4 | Taunt. After you play a Fighting Pokémon, get a Gem. | Prophet of the Boar (T2). Only when Fighting is in the lobby |
| 4 | Cyclizar | 2/6 | Retaliate (4): get a random Fire Pokémon. | Impatient Doomsayer (T4). Only when Fire is in the lobby |
| 4 | Squawkabilly | 1/1 | Runaway: refresh the Mart with Flying Pokémon, then take a random one. | Coast Guard (T5 4/4, legacy), at 1/1 (user). Only when Flying is in the lobby |
| 4 | Komala | 3/6 | If you lost your last combat, this sells for ₽5. | Tortollan Blue Shell (T4) |
| 5 | Drampa | 2/4 | Your Debut effects trigger twice. | Brann Bronzebeard (T5) |
| 5 | Castform | 1/5 | Your Rest effects trigger twice. | Drakkari Enchanter (T5) |
| 5 | Ditto | 1/7 | Your Aftermath effects trigger an extra time. | Titus Rivendare (T5) |
| 5 | Bouffalant | 6/2 | Aftermath: destroy the Pokémon that knocked this out. | Leeroy the Reckless (T5) |
| 5 | Silvally | 3/4 | Stalwart. Double Hit. Charge: remove Taunt, Sturdy and Resilient from the target. | Sin'dorei Straight Shot (T4), as Badge 5 (user) |
| 6 | Oranguru | 6/6 | Cards other than Pokémon that you use on a friendly Pokémon trigger twice. | Balinda Stonehearth (T6) |
| 6 | Tauros | 6/7 | Debut: Discover a Mart item. | Rodeo Performer (T5, 3/4), buffed for Badge 6 |
| 6 | Regigigas | 10/10 | Debut: get a random Badge 5 Pokémon. | Archaedas (T6) |

**Lines:** Munchlax → Snorlax; Type: Null → Silvally. The rest don't evolve.

**Dual types:** none (user, 2026-12-19). Every Normal card is Normal only: Normal is never a second type, and Chatot, Farfetch'd, Indeedee, Cyclizar, Drampa, Oranguru and Squawkabilly lose the types they had. Squawkabilly still appears only with Flying in the lobby.

**Notes:**
- **Poké Doll** is Battlegrounds' Fortify word for word ("+3 HP and Taunt"), so Snorlax gets Poké Dolls.
- **Snorlax is 2/3,** not Iron Groundskeeper's 2/2, because an evolution never has less Atk or HP than its previous stage.
- **Silvally is a counter** (user, 2026-12-18): it strips the Sturdy and Taunt that small summons and walls rely on, as Zangoose and Bouffalant counter big Pokémon.
- **Tauros** is 6/7 (user's buff), because Rodeo Performer's 3/4 is a Tier 5 body.
- **Munchlax's +4/+4 happens once** (user), so it's written as Training.
- **Munchlax → Snorlax is a line** (user, 2026-12-18): both are cycle cards, so the cycle rule allows it.
- **Snorlax doesn't keep Munchlax's Training** (user, after the evolution rule was revised).
- **Oranguru covers every card that isn't a Pokémon** (user): Mart items, TMs, Gems, Poké Dolls and the rest.
- **Oranguru repeats the reactions too** (user, 2026-12-19): whatever happens after you use the card, such as Charizard, Ho-Oh, Lilligant and Feraligatr, triggers as many times as the card does. Oranguru means "cast twice", so each time also counts for Water's count (Quaxly's TM, Wishiwashi and Suicune). Only on a friendly Pokémon: a card used on one in the Mart is cast once (user). No item is left out (user): Rare Candy's second cast is on the Pokémon it became, while Leftovers, Shiny Charm and Baton Pass have nothing left to do the second time but still count and set off reactions.
- **Squawkabilly** refreshes the Mart's Pokémon and leaves its items, as Poké Flute does. The one it takes is random, and its slot stays empty. With a full hand it takes nothing. A Shiny takes 2.
- **Kecleon only improves on the board** and stops at Badge 6 (user).
- **Avenge** is new to the game; it's called **Retaliate** (user, 2026-12-18).
- **Training** is the game's name for Mission.
- **Badge 4 is type support** (user): each card is tied to one type and is in the pool only when that type is in the lobby. Each type gets one; the post-MVP types' cards come later. Stats copy the originals from their own tiers.
- **Normal cards have one type** (user, 2026-12-19). Drampa and Cyclizar (Dragon), Indeedee and Oranguru (Psychic), Farfetch'd, Chatot and Squawkabilly (Flying) are Normal only. Meloetta (Normal/Psychic) was rejected on its own merits.

## Fire (Demons, draft)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms. Revised 2026-12-18 for the new evolution rule: each evolution has only its own effect. Revised again for the cycle rule (see Fighting): Pyroar and Torkoal swapped mechanics, and so did Camerupt (now Badge 3) and Oricorio (now Badge 5).

**Evolution rule (revised 2026-12-18, user):** an evolution never has less Atk or HP than its previous stage, and its effect may be entirely different. The three line rules found under the old rule (all cycle or all board, never trigger its own payoff, not too much text) came from evolutions keeping their earlier text, so they no longer apply. The pairings below were made under them and still meet the stats rule.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Charmander | 1/3 | After you play another Fire Pokémon, Recoil 1 and gain +2/+2. | Wrath Weaver (T1) |
| 1 | Litleo | 2/1 | Debut: the next Mart item you buy costs 1 less. | Ominous Seer (T1) |
| 2 | Vulpix | 4/2 | Whenever you take Recoil damage, undo it and gain +2 HP. | Soul Rewinder (T2) |
| 2 | Numel | 3/2 | Debut: another friendly Fire Pokémon Incinerates a random Mart Pokémon. | Mind Muck (T2) |
| 2 | Darumaka | 2/4 | Resilient. | Hardy Felhound (T2) |
| 3 | Charmeleon | 4/3 | Your first 2 rerolls each turn cost Recoil 1 instead of ₽. | Malchezaar (T3) |
| 3 | Darmanitan | 4/4 | After another friendly Fire Pokémon deals damage, gain +2/+2 permanently. | Devout Hellcaller (T3) |
| 3 | Camerupt | 4/4 | Whenever you take damage on your turn, gain +2/+2. | Floating Watcher (T3) |
| 3 | Heatmor | 1/1 | Rest: Incinerate a random Mart Pokémon. | False Implicator (T3) |
| 4 | Ninetales | 8/8 | Whenever you take Recoil damage, undo it and give Mart Pokémon +1/+1 this turn. | Ashen Corruptor (T4) |
| 4 | Pyroar | 4/3 | Taunt. Aftermath: get a Honey. | Shadowdancer (T4) |
| 4 | Torkoal | 4/4 | Debut: Discover a Fire Pokémon. Recoil equal to its badge. | Imposing Percussionist (T4) |
| 4 | Scovillain | 4/5 | Rest: Incinerate the Mart Pokémon with the most HP. | Flaming Enforcer (T4). Grass/Fire, in Grass's list too; replaced Turtonator (Pain Promoter) |
| 4 | Blacephalon | 6/2 | Taunt. Aftermath: deal 2 damage to all other Pokémon except friendly Fire Pokémon. | Silent Enforcer (T4) |
| 5 | Charizard | 5/5 | Whenever you use a Mart item, Recoil 1 and give your Fire Pokémon +1/+1. | Dream Inquisitor (T5) |
| 5 | Larvesta | 4/6 | Taunt. After you play a Fire Pokémon, Incinerate a random Mart Pokémon. | Insatiable Ur'zul (T5) |
| 5 | Oricorio (Baile Style) | 4/8 | Whenever you use a card from your hand on this, Mart Pokémon have +1/+2 for the rest of the game. | Devilish Distractor (T5) (was Champion of Sargeras; replaced by the user, 2026-12-19) |
| 5 | Volcanion | 4/5 | Buying this costs Recoil 3 instead of ₽. | Leeching Felhound (T3, 3/3), changed by the user |
| 6 | Volcarona | 5/6 | After a friendly Fire Pokémon deals damage, give friendly Pokémon other than it +2/+1. | Lord of the Ruins (T6) |
| 6 | Ho-Oh | 6/2 | After you use a Mart item, another friendly Fire Pokémon Incinerates a random Mart Pokémon. | Batty Terrorguard (T6) |
| 6 | Reshiram | 8/7 | Rest: your Mart items give an extra +1/+1 for the rest of the game. | Felfire Conjurer (T6) |

**Lines:** Charmander → Charmeleon → Charizard; Litleo → Pyroar; Numel → Camerupt; Vulpix → Ninetales; Darumaka → Darmanitan; Larvesta → Volcarona. Capsakid → Scovillain is a Grass line. The rest don't evolve. Reshiram is Fire's boss, and the only boss that keeps Dragon: its original, Felfire Conjurer, is a Demon/Dragon.

**Types:** Scovillain Grass/Fire, Reshiram Fire/Dragon. The rest are Fire (Litleo too, until it is replaced). Blacephalon's Ghost type is left out: Ghost counts as Dark only for Dark's cards (see Dark).

**Open:**
1. ~~**Battlecry** needs a better name than Send Out.~~ Settled 2026-12-18: **Debut**.
2. ~~**Resilient** needs a rule.~~ Settled 2026-12-18: **Resilient** keeps its name. When this is attacked, it takes half the damage, rounded up. It doesn't apply to other damage.
3. ~~**Staff of Enrichment** needs a name.~~ Settled 2026-12-18: **Honey**, a Mart item: "Mart Pokémon have +2/+2 for the rest of the game."
4. **Undo:** Vulpix and Ninetales undo Recoil only, as the current rule says, never combat damage. Charmeleon's rerolls and Volcanion's price are written as Recoil so negators work on them.
5. ~~**Volcanion's price**.~~ Settled 2026-12-18: **Recoil 3**, the same as its ₽3 price, as in Battlegrounds. Price changes change the Recoil too.

## Water (Naga, draft)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card (all from the legacy file). Spellcraft is the game's **TM**: you get the TM card each turn, and what it gives lasts until your next turn. "Spells you've cast this game" is Water's count of items used.

**Builds (user):** the Deep Blue cards share the Greninja line, the Critter Wrangler build is the Feraligatr line, and Thaumaturgist, Warden of Old and Showy Cyclist stay on separate cards.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Froakie | 1/2 | TM: Withdraw. | Deep-Sea Angler (T3, 2/3, +2/+6), changed by the user |
| 1 | Totodile | 1/4 | TM: Howl. | Mini-Myrmidon (T1) |
| 2 | Quaxly | 1/2 | TM: Work Up. | Thaumaturgist (T2) |
| 2 | Shellder | 4/3 | Debut: get a Pearl. | Shell Collector (T2) |
| 2 | Wailmer | 2/5 | The first TM used on this each turn is permanent. | Lava Lurker (T2) |
| 3 | Frogadier | 2/2 | TM: Echoed Voice. | Deep Blue Crooner (T3) |
| 3 | Croconaw | 2/6 | TM: Brine. | Waverider (T3) |
| 3 | Quaxwell | 2/3 | Charge: get a random TM. This uses a copy of it, on itself if it can. | Profound Thinker (T3). In combat a TM works only when it's aimed, so the copy does nothing for an unaimed TM (Meowth, Relicanth, Delibird, Lapras, Quaquaval); no Choose One ever happens in combat |
| 3 | Relicanth | 2/2 | TM: Make It Rain. | Warden of Old (T3) |
| 4 | Feraligatr | 4/6 | Whenever you use a card from your hand on a friendly Pokémon, give it +2/+2. | Critter Wrangler (T4) |
| 4 | Wailord | 6/7 | Once per turn, when a TM is used on this, get a new copy of it. | Zesty Shaker (T4) |
| 4 | Delibird | 3/3 | TM: Bestow. | Rimescale Priestess (T4) |
| 4 | Cloyster | 4/6 | Taunt. TM: Protect. | Glowscale (T5), moved to Badge 4 to make room for Lapras (user, 2026-12-19) |
| 4 | Alomomola | 5/1 | TM: Aqua Ring. | Weary Mage (T4) |
| 5 | Quaquaval | 4/5 | TM: Aqua Step. Aqua Step improves by 1 badge at the start of each turn this is on your board (up to Badge 6). | Darkcrest Strategist (T5) |
| 5 | Lapras | 3/8 | TM: Rain Dance. | Tranquil Meditative (T5) (was Volcanic Visitor at Badge 4; replaced by the user, 2026-12-19) |
| 5 | Wishiwashi | 4/2 | Aftermath: give your Water Pokémon +2/+1. Improves by +2/+1 for every 3 items you've used from your hand this game. | Showy Cyclist (T5) |
| 5 | Kyogre | 2/7 | Your items used in combat trigger an extra time. | Maelstrom Emergent (T5) |
| 6 | Greninja | 8/8 | Whenever a friendly Water Pokémon attacks, this uses Echoed Voice on it (3 times per combat). | Bluesy Siren (T6) |
| 6 | Tapu Fini | 3/3 | Debut, Aftermath and Charge: use Muddy Water. | Ruthless Queensguard (T6), replaced Fauna Whisperer (user, 2026-12-18) |
| 6 | Suicune | 6/4 | After you play a Water Pokémon, gain +1/+1. Improves by +1/+1 for every 3 items you've used from your hand this game. | Groundbreaker (T6) |

**Lines:** Froakie → Frogadier → Greninja; Totodile → Croconaw → Feraligatr; Quaxly → Quaxwell → Quaquaval; Shellder → Cloyster; Wailmer → Wailord. The rest don't evolve. Suicune is Water's boss. It replaced Palkia (user, 2026-12-19): Groundbreaker, its original, is a Naga, not a Dragon.

**TMs** (user, 2026-12-18). A Pokémon with "TM: <name>" gives you that TM when you play it and at the start of each turn; it's gone at the end of the turn. TMs are named after real moves, never after their Pokémon. **Everything a TM gives a Pokémon lasts until your next turn**, stats and keywords alike, even where the Battlegrounds text leaves it open (Waverider, Weary Mage; user, 2026-12-19). It ends at the start of your next turn. Wailmer is the exception. Rain Dance gives a Pokémon nothing itself, and its bonus lasts for the rest of the game.

| TM | From | What it does |
|---|---|---|
| Thief | Meowth | Discover a Mart item. |
| Withdraw | Froakie | Give a Pokémon +1/+2 and Taunt until your next turn. |
| Howl | Totodile | Give a Pokémon +2 Atk until your next turn. |
| Work Up | Quaxly | Give a Pokémon +1/+1 until your next turn. Improves by +1/+1 for every 3 items you've used from your hand this game. |
| Echoed Voice | Frogadier | Give a Pokémon +2/+2 until your next turn. Improve your future Echoed Voices. |
| Brine | Croconaw | Give a Pokémon +2/+2 until your next turn. If it's a Water Pokémon, also give it Double Hit. |
| Make It Rain | Relicanth | Gain ₽1. |
| Bestow | Delibird | Get a random Mart item that gives stats. |
| Rain Dance | Lapras | Your Mart items give an extra +1/+1 for the rest of the game. |
| Aqua Ring | Alomomola | Give a Pokémon +2/+2 until your next turn. If it's a Water Pokémon, also give it Sturdy. |
| Aqua Step | Quaquaval | Get a random Badge 1 Water Pokémon (higher as Quaquaval improves). |
| Protect | Cloyster | Give a Pokémon Stalwart until your next turn. |

**Dual types:** none (user, 2026-12-19). Delibird's Flying, Quaquaval's Fighting and Greninja's Dark are dropped. Types the game doesn't have (Ice, Rock, Fairy) are left out.

**Open:**
1. ~~**Coin** needs a name.~~ Settled 2026-12-18: **Pearl**, a Mart item: "Gain ₽1."
2. ~~**Deep Blues** (now Echoed Voice) improvement amount.~~ Settled 2026-12-18: each Echoed Voice improves future ones by **+2/+2** (+2/+2, then +4/+4, +6/+6…).
3. ~~**Natural Blessing** needs a name and a rule.~~ Settled 2026-12-18: **Nature Power**, a Mart item: "Choose a Pokémon. Give all Pokémon that share a type with it +2/+2." Any shared type counts, so a dual type buffs both types, and Normal counts as a type.
4. ~~**"Improved by every 3 spells"** amount.~~ Settled 2026-12-18: each 3 items you use from your hand (Gems included) adds the card's own base amount again (Quaxly +1/+1, Wishiwashi +2/+1, Suicune +1/+1).
5. ~~**Feraligatr's "a card"**.~~ Settled 2026-12-18, revised the same day: like Critter Wrangler ("whenever **you cast** a spell on a minion"), it counts only Mart items, TMs and Gems that **you use from your hand** on a chosen Pokémon. Gems used by a Pokémon's effect, including all combat Gems, don't count, nor do untargeted items (Pearl, Honey) or Magnetic merges.

## Grass (Elementals, draft)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card. Where a card has two versions in the data, the one at the user's tier is used (Sand Swirler T3, Glowing Cinder T4).

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Bulbasaur | 3/3 | After you play another Grass Pokémon, gain +1 HP. | Molten Rock (T1) |
| 1 | Capsakid | 3/3 | Debut: Grass Pokémon in the Mart have +1/+1 for the rest of the game. | Dune Dweller (T1) |
| 2 | Deerling (Summer Form) | 4/3 | Runaway: give your Pokémon +1 Atk. Improve your future Deerling and Sawsbuck. | Fire Baller (T2) |
| 2 | Deerling (Winter Form) | 3/4 | Runaway: give your Pokémon +1 HP. Improve your future Deerling and Sawsbuck. | Snow Baller (T2) |
| 2 | Sunflora | 3/3 | Runaway: get a Sunkern. | Sellemental (T2) |
| 3 | Ivysaur | 4/4 | After you sell a Grass Pokémon, gain +4/+4. | Meteorite Crasher (T3) |
| 3 | Ferroseed | 5/6 | Magnet Pull. Can merge onto Steel and Grass Pokémon. | Technical Element (T3) |
| 3 | Maractus | 3/2 | Debut: your Grass Pokémon's effects that give stats give an extra +2 Atk for the rest of the game. | Sand Swirler (T3) |
| 3 | Kartana | 6/3 | Moxie: deal the excess damage to an adjacent enemy. | Wildfire Elemental (T3) |
| 4 | Sawsbuck | 6/6 | Runaway: give your Pokémon +2/+2. Improve your future Deerling and Sawsbuck. | Air Baller (T4) |
| 4 | Tropius | 4/1 | Aftermath: your Grass Pokémon's effects that give stats give an extra +2 HP for the rest of the game. | Glowing Cinder (T4) |
| 4 | Petilil | 4/5 | Debut: your next 2 rerolls are free. | Refreshing Anomaly (T4) |
| 4 | Comfey | 2/2 | Debut: get a random Grass Pokémon. | Tavern Tempest (T4) |
| 4 | Scovillain | 4/5 | Rest: Incinerate the Mart Pokémon with the most HP. | Flaming Enforcer (T4). Grass/Fire, in Fire's list too |
| 5 | Lilligant | 6/6 | Whenever you use a Mart item, Grass Pokémon in the Mart have +3/+3 for the rest of the game. | Living Azerite (T5) |
| 5 | Zarude | 3/6 | Training (spend ₽7): get Jungle Healing. | Air Revenant (T5) with Easterly Winds |
| 5 | Ferrothorn | 5/6 | Taunt. Aftermath: get a random Grass Pokémon. | Gentle Djinni (T5) |
| 5 | Celebi | 4/4 | Runaway: Discover a Grass Pokémon and give it this Pokémon's Atk and HP. | Windfall Tornado (T5) |
| 6 | Venusaur | 6/9 | After you play a Grass Pokémon, give your Grass Pokémon +2/+3. | Unleashed Mana Surge (T6) |
| 6 | Shaymin | 3/9 | After every 3 Grass Pokémon you play, gain the Atk and HP of the Mart Pokémon with the most HP. | Unbound Tempest (T6) |
| 6 | Ogerpon | 8/8 | Stalwart. Can triple with any Grass Pokémon. | Elemental of Surprise (T6) |

**Token:** Sunkern is a 3/3 Grass token (Battlegrounds' Water Droplet; it was 1/1). 3 Sunkern still evolve into a Sunflora.

**Lines:** Bulbasaur → Ivysaur → Venusaur; Capsakid → Scovillain; Deerling (Summer or Winter Form) → Sawsbuck; Ferroseed → Ferrothorn; Petilil → Lilligant; Sunkern → Sunflora. The rest don't evolve. Grass has no Dragon boss.

**Types:** Ferroseed Grass/Steel, Scovillain Grass/Fire. The rest are Grass, Ferrothorn included. Ferroseed keeps Steel because Technical Element is a Mech. Comfey is really pure Fairy; the Bulbasaur line's Poison type is left out.

**Open:**
1. **Ballers** are one family of their own (user): Deerling's Summer and Winter Forms and Sawsbuck. Each sale improves future Ballers by +1 (user). Each form is its own card for tripling, and 3 of either form evolve into Sawsbuck. Deerling and Sawsbuck are Normal/Grass.
2. **Shaymin repeats** every 3 Grass Pokémon (user).
3. **Magnet Pull (Magnetic) is in the MVP** through Ferroseed (user), though Steel isn't designed yet.
4. ~~**Sunkern's other rules** wait for review.~~ Settled 2026-12-18 (see Decided 8).

## Fighting (Quilboar, draft)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card (current version where there are two: Bloodsnout Warlord gives 3 Gems). Blood Gem is the game's **Gem**.

**Cycle rule (user):** a Pokémon that stays on the field must not evolve into a cycle card (one played for a Debut or Choose One, or sold for its effect). A cycle card may evolve from a basic that is itself a cycle card, as Snorlax does from Munchlax (user, 2026-12-18). Sawsbuck (Grass) is the one other exception.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Machop | 2/3 | Charge: use a Gem on this. | Tusked Camper (T1) |
| 1 | Riolu | 2/1 | Debut: get 2 Gems. | Razorfen Geomancer (T1) |
| 2 | Machoke | 2/5 | Charge: get a Gem. | Roadboar (T2) |
| 2 | Timburr | 2/3 | Debut: your Gems give an extra +1 HP for the rest of the game. | Moon-Bacon Jazzer (T2) |
| 2 | Mienshao | 2/2 | Aftermath: summon two Mienfoo, and use a Gem on each. | Glowgullet Warlord (T2) |
| 3 | Mankey | 2/4 | Choose One: your Gems give an extra +1/+1 for the rest of the game, or get 4 Gems. | Fearless Foodie (T3) |
| 3 | Croagunk | 5/1 | Aftermath: your Gems give an extra +1 Atk for the rest of the game. | Prickly Piper (T3) |
| 3 | Passimian | 4/4 | Rest: get a Gem Day. | Gem Rat (T3, legacy); replaced Bannerboar |
| 3 | Hawlucha | 4/5 | Choose One: your next 2 rerolls are free, or get 3 Gems. | Sly Infiltrator (T3) |
| 4 | Machamp | 2/7 | Double Hit. Charge: use a Gem on each of your other Pokémon. | Bonker (T4) |
| 4 | Gurdurr | 3/6 | Charge: get a random Choose One card. | Bramble Tunneler (T4) |
| 4 | Lucario | 4/6 | Stalwart. Whenever a Gem is used on this, use a Gem on another friendly Pokémon. | Geomagus Roogug (T4) |
| 4 | Throh | 4/4 | Choose One: get a random Fighting Pokémon, or your maximum ₽ goes up by 1. | Snare Trapper (T4) |
| 4 | Iron Hands | 5/7 | Once per turn, after a Gem is used on this, gain ₽2. | Hired Ritualist (T4) |
| 5 | Conkeldurr | 4/9 | Charge: your Gems give an extra +1/+1 for the rest of the game. | Sanguine Refiner (T5) |
| 5 | Primeape | 4/4 | Charge: use 4 Gems on this permanently. | Razorfen Vineweaver (T5) |
| 5 | Okidogi | 3/3 | Aftermath: use 3 Gems on each of your Fighting Pokémon. | Three Lil' Quilboar (T5) |
| 5 | Virizion | 4/5 | Debut: use 2 Gems on each of your other Pokémon. | Gem Smuggler (T5) |
| 6 | Annihilape | 5/5 | Whenever a friendly Pokémon with Charge attacks, use 3 Gems on each of your Pokémon. | Bloodsnout Warlord (T6) |
| 6 | Toxicroak | 5/4 | Your Gems give twice their stats in combat. | Needling Crone (T6) |
| 6 | Buzzwole | 9/4 | Debut and Aftermath: your Gems give an extra +1/+1 for the rest of the game. | Sanguine Champion (T6) |

**Lines:** Machop → Machoke → Machamp; Timburr → Gurdurr → Conkeldurr; Mankey → Primeape → Annihilape; Riolu → Lucario; Croagunk → Toxicroak; Mienfoo (token) → Mienshao. The rest don't evolve. Buzzwole is Fighting's boss. It replaced Koraidon (user, 2026-12-19): Sanguine Champion, its original, is a Quilboar, not a Dragon.

**Dual types:** none (user, 2026-12-19); Buzzwole's Bug is dropped. Croagunk's, Toxicroak's and Okidogi's Poison and Annihilape's Ghost are left out.

**Item:** Gem Day, a Badge 3 Mart item when Fighting is in the lobby (user, 2026-12-19), which Passimian also gives. Choose One: **Arm Day**, your Gems give an extra +1 Atk for the rest of the game; or **Leg Day**, +1 HP.

**Token:** Mienfoo is a 1/1 Fighting token with Taunt. 3 Mienfoo evolve into a Mienshao, like Sunkern → Sunflora.

**Open:**
1. ~~**Falinks' tokens** need a Pokémon.~~ Settled 2026-12-18: a two-stage line replaces Falinks. **Mienfoo** is a 1/1 token with Taunt (Battlegrounds' 1/1 Quilboar with Taunt); 3 Mienfoo evolve into Mienshao.
2. ~~**"Choose One card"** needs a rule.~~ Settled 2026-12-18: **Choose One is its own keyword**, separate from Debut, so Drampa (Debut effects trigger twice) doesn't double it. A Choose One card is any card with the Choose One keyword, Pokémon or Mart item, as Bramble Tunneler says "card" (today Farfetch'd, Mankey, Hawlucha, Throh and Gem Day); Gurdurr gets a random one from the lobby's types and the Mart.
3. ~~**Gem rules** need review.~~ Settled 2026-12-18: a Gem gives +1/+1 and is a free **item** in your hand, but **not a Mart item**: effects that need a Mart item (such as Lilligant and Farfetch'd's bonus) ignore Gems. Effects with no such requirement still work, such as Oranguru (Balinda: non-Pokémon cards used on a friendly Pokémon trigger twice). **"You use" means from your hand** (Battlegrounds' "you cast"): Gems used by a Pokémon's effect don't count for Feraligatr, Quaxly, Wishiwashi or Suicune. Gems used on your turn are permanent; Gems used in combat last that combat. "Your Gems give an extra…" effects add to every future Gem. Toxicroak doubles only Gems used during combat.

## Dark (Undead, draft)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card. Cards marked (legacy) exist only in the old pool. **Ghost counts as Dark** (user, for theme), and Poison counts as Dark too.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Houndour | 1/1 | Aftermath: summon two Zubat. | Harmless Bonehead (T1) |
| 1 | Gastly | 2/1 | Taunt. Sturdy. | Risen Rider (T1) |
| 2 | Honedge | 2/1 | Sturdy. Aftermath: give a friendly Dark Pokémon +1/+2. | Scarlet Skull (T2) |
| 2 | Murkrow | 1/4 | Debut: your Dark Pokémon have +1 Atk for the rest of the game, wherever they are. | Nerubian Deathswarmer (T2) |
| 2 | Alolan Rattata | 4/2 | Has +4/+2 for each friendly Alolan Rattata knocked out this game, wherever this is. | Eternal Knight (T2, legacy) |
| 3 | Houndoom | 3/3 | Aftermath: summon three Zubat. | Cadaver Caretaker (T3, legacy) |
| 3 | Haunter | 5/2 | Aftermath: give a different friendly Dark Pokémon Sturdy. | Mummifier (T3) |
| 3 | Houndstone | 2/1 | Aftermath: summon a Greavard. | Handless Forsaken (T3) |
| 3 | Dhelmise | 3/1 | Magnet Pull. Sturdy. Can merge onto Steel and Dark Pokémon. | Prosthetic Hand (T3) |
| 4 | Doublade | 4/6 | Whenever you would summon a Pokémon with your board full, give your Pokémon with the most HP +12/+12. | Saronite Colossus (T4) |
| 4 | Spiritomb | 4/5 | Debut: knock out a friendly Dark Pokémon to Discover a Dark Pokémon. | Maw Caster (T4) |
| 4 | Rotom | 6/3 | Aftermath: your Mart items give an extra +1 Atk for the rest of the game. | Friendly Geist (T4, legacy) |
| 4 | Absol | 6/3 | Aftermath: your Dark Pokémon have +3 Atk for the rest of the game, wherever they are (+6 if this is knocked out outside combat). | Plaguerunner (T4) |
| 4 | Marshadow | 4/2 | Charge: get a plain copy of a random enemy Pokémon. | Campfire Shadow (T4, legacy) |
| 5 | Aegislash | 4/8 | Retaliate (5): summon an Alolan Rattata. It attacks immediately. | Eternal Tycoon (T5, legacy) |
| 5 | Honchkrow | 4/8 | Whenever a friendly Pokémon with Aftermath is knocked out, your Dark Pokémon have +3 Atk for the rest of the game, wherever they are. | Shackled Shade (T5) |
| 5 | Darkrai | 5/3 | Aftermath: get a Spell Tag. | Wintergrasp Ghoul (T5) |
| 5 | Hoopa | 8/1 | Sturdy. Aftermath: summon an Alolan Rattata. | Eternal Summoner (T5, legacy) |
| 6 | Gengar | 6/8 | After a friendly Pokémon comes back through Sturdy, give your right-most Dark Pokémon Atk and HP equal to its Atk. | Snazzy Phantom (T6, legacy) |
| 6 | Pecharunt | 4/10 | Whenever you would summon a Pokémon with your board full, give your Pokémon +3/+2 permanently. | Catacomb Crasher (T6) |
| 6 | Yveltal | 4/5 | Charge: give 4 other friendly Pokémon this Pokémon's Atk. | Dead Sea Ravager (T6, legacy). Dark/Flying, in Flying's list too |

**Tokens:**
- **Zubat** is a 1/1 (Battlegrounds' Skeleton). It doesn't evolve, and any card may summon it.
- **Greavard** is a 2/1 with Sturdy (Battlegrounds' Hand). 3 Greavard evolve into a Houndstone, like Sunkern → Sunflora.

**Mart item:** Spell Tag (Battlegrounds' Tomb Turning): Discover a Dark Pokémon. It's knocked out if you play it this turn.

**Lines:** Houndour → Houndoom; Gastly → Haunter → Gengar; Honedge → Doublade → Aegislash; Murkrow → Honchkrow; Greavard → Houndstone. The rest don't evolve. Pecharunt is Dark's boss. It replaced Giratina (user, 2026-12-19): Catacomb Crasher, its original, is Undead, not a Dragon. Yveltal is Dark/Flying (Undead/Pirate).

**Types:** Dhelmise Dark/Steel, Yveltal Dark/Flying. The rest are Dark. Dhelmise keeps Steel because Prosthetic Hand is a Mech. Ghost and Poison are written as Dark.

**The Eternal build** stays together: Alolan Rattata (Eternal Knight), Hoopa (Eternal Summoner) and Aegislash (Eternal Tycoon). Rattata and Zubat stay single cards; Raticate and Golbat aren't in the game.

**Open:**
1. **Dhelmise** uses Magnet Pull (Magnetic), which is in the MVP (see Grass).
2. ~~**Marshadow's "plain copy"** needs a definition.~~ Settled 2026-12-18: the card as printed (base Atk/HP and text), with no buffs, Gems, Shiny or gained keywords. A Shiny becomes the normal version, a token stays the token, and a Magnetic merge gives only the base Pokémon. It goes to your hand; with a full hand you don't get it.

## Flying (Pirates)

21 cards at 2-3-4-5-4-3 (user, 2026-12-19): the user picked the Battlegrounds cards and approved the Pokémon. Feathers are Battlegrounds' Bounties: the 5 Mart items gated to Flying ([items.md](items.md)). Stats and text copy the Battlegrounds card, except Rookidee, which is Badge 2 with 4/2 (user).

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Skarmory | 2/2 | Stalwart. Always Shiny, but gives no Present. | Aureate Laureate (T1) |
| 1 | Doduo | 3/1 | Debut: gain ₽1 next turn. | Southsea Busker (T1, legacy) |
| 2 | Swablu | 3/3 | This sells for ₽3. | Freedealing Gambler (T2, legacy) |
| 2 | Rookidee | 4/2 | Debut: your Mart items give an extra +1 Atk for the rest of the game. | Azsharan Cutlassier (T3 6/4, legacy) |
| 2 | Wingull | 2/5 | Whenever this gains Atk from another source, gain +1 HP. | Defiant Shipwright (T2, legacy) |
| 3 | Corvisquire | 5/6 | Activate (₽1): gain ₽2 next turn. | Private Investigator (T3, legacy) |
| 3 | Cramorant | 1/1 | Taunt. Rest: get a random Feather. | Lost City Looter (T3, legacy) |
| 3 | Noibat | 1/4 | Whenever you use a Mart item, give your Pokémon +1 Atk. | Timecap'n Hooktail (T3) |
| 3 | Drifloon | 4/2 | Aftermath: get a Pearl. | Briny Bootlegger (T3, legacy) |
| 4 | Dodrio | 3/2 | Spread. | Blade Collector (T4) |
| 4 | Rufflet | 4/6 | Charge: get a random Feather. | Bigwig Bandit (T4) |
| 4 | Altaria | 3/4 | Debut: give a friendly Flying Pokémon +2 HP. Improves by +1 HP for each ₽1 you've spent this turn. | Lovesick Balladist (T4) |
| 4 | Flamigo | 6/6 | Whenever you get 4 Flying Pokémon, your maximum ₽ goes up by 1. | Doubloon Grifter (T4, legacy) |
| 4 | Pelipper | 2/5 | Whenever you spend ₽5, give your Flying Pokémon +3/+1. | Gunpowder Courier (T4) |
| 5 | Bombirdier | 5/4 | Debut and Aftermath: get a random Feather. | Shipwrecked Rascal (T5) |
| 5 | Corviknight | 8/8 | Your Feathers trigger twice. | Proud Privateer (T5) |
| 5 | Drifblim | 5/5 | After you gain ₽ 5 times, get a random Mart item. | Visionary Shipman (T5, legacy) |
| 5 | Tornadus | 3/7 | After you gain ₽, give your Flying Pokémon +1/+1. | Cannon Corsair (T5, legacy) |
| 6 | Yveltal | 4/5 | Charge: give 4 other friendly Pokémon this Pokémon's Atk. | Dead Sea Ravager (T6, legacy). Dark/Flying, in Dark's list too; takes Rayquaza's place |
| 6 | Braviary | 6/10 | After you spend ₽10, get a random Feather. | Sky Admiral Rogers (T6) |
| 6 | Noivern | 6/6 | Whenever you use a Mart item, give your Flying Pokémon +3/+2. | Wizened Captain (T6) |

**Lines:** Doduo → Dodrio; Swablu → Altaria; Rookidee → Corvisquire → Corviknight; Wingull → Pelipper; Noibat → Noivern; Drifloon → Drifblim; Rufflet → Braviary. The rest don't evolve.

**Types:** Yveltal Dark/Flying, Noibat Flying/Dragon. The rest are Flying (Noivern and Altaria too, which lose Dragon). Rayquaza is out of the game (user, 2026-12-19): Hooktusk, Master Marauder, its original, is a Pirate, not a Dragon.

How they work:

- **Activate (₽n)** is an ability you use yourself, once per turn, by paying ₽n. Making the Pokémon Shiny lets you use it again (user).
- **Gaining ₽** (Tornadus, Drifblim) is any ₽ from an effect or a sale, and "₽ next turn" when it arrives, once for each card that gave it. A turn's own ₽ isn't a gain (user).
- **Braviary** copies the current Sky Admiral Rogers (6/10, every ₽10 spent), not an older version (user).
- **Corviknight:** a Feather it repeats counts as that many items used, everywhere (user).
- **Skarmory** is Shiny everywhere, the Mart included, with the stats printed here: they aren't doubled, as in Battlegrounds. It never evolves.
- **Flamigo** counts every Flying Pokémon that reaches your bench while it is on your field: bought, found, given, or evolved.
- **"Improves"**: Altaria's +2 HP grows by 1 for each ₽1 spent this turn. The Battlegrounds cards don't print the step. Shiny doubles the whole amount.
- **Wingull's** HP is permanent even when the Atk is only for a turn. In a fight, the HP lasts as long as the Atk does.
