# Types, modeled on Battlegrounds

> **Current as of 0.11.2.** Built: Normal, Fire, Water, Grass, Fighting, Dark, Flying, Electric, Bug, Dragon, Steel, Psychic and Ground (counts in the README). `npm run data` builds the game's cards from this file: the card tables and the **Lines:** and **Types:** lines.
> Every type copies a Battlegrounds tribe's mechanics, in the game's own terms. Ground is the exception (rule 12).
> The tribe counts come from `docs/reference/hsbg-cards.json` (patch 37.2.2): shop minions of Tier 1 or higher with text, Timewarped and Duos-only cards left out. A card counts once per mechanic it mentions.

## Terms

The game's names for Battlegrounds mechanics:

| Battlegrounds | In the game |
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
| Deity | Emissary (user, 2026-12-23) |
| "If you discard this" | Teleport |
| Cleave ("also damages the enemies next to whomever this attacks") | Spread |

## Types

| Type | Tribe | Minions | What the tribe's cards do most (count) | Core | Status |
|---|---|---|---|---|---|
| Fire | Demons | 25 | Tavern minions 7, hero damage 6, Deathrattle 5, Battlecry 5 | Damage your own hero for power, and eat Tavern minions | Built |
| Water | Naga | 2 in this patch | Spellcraft (classic Naga) | Spellcraft, and a game-long count of spells cast | Built |
| Grass | Elementals | 33 | Battlecry 7, sell 6, Tavern minions 4 | Buff Elementals in the Tavern, payoffs for playing and selling them | Built |
| Psychic | Aberrations | 28 | Deity 13, discard 12 | Discard for power, and wake a Deity (the Emissary) in combat | Built |
| Fighting | Quilboar | 23 | Blood Gem 21, Rally 7 | Make Blood Gems and raise what they give | Built |
| Dark | Undead | 37 | Deathrattle 13, summon 10, Reborn 7, "this game" 5 | Reborn, Deathrattles, and Attack for the rest of the game | Built |
| Bug | Beasts | 49 | Deathrattle 13, Taunt 12, summon 10 | Summon tokens on Deathrattle, and buff what you summon | Built |
| Steel | Mechs | 35 | Divine Shield 11, Magnetic 9, Deathrattle 8 | Divine Shield and Magnetic | Built |
| Flying | Pirates | 28 | Gold 10, Battlecry 5 | Extra Gold, and payoffs for buying and spending | Built |
| Ground | None: only in this game | – | – | Dig up Shinies, revive fossils, and Clay Pokémon that count as every type | Built |
| Electric | Murlocs | 27 | cards in hand 10, Battlecry 8 | Buff and summon cards in your hand, end-of-turn Battlecries, and cycling | Built |
| Dragon | Dragons | 29 | end of turn 8, Battlecry 7, Tavern spells 5, Start of Combat 4 | Battlecry and end-of-turn growth, and Tavern spells | Built |
| Normal | Neutral | 88 | Every mechanic, in small doses | Trigger doublers, generic payoffs, and cards that feed each tribe | Built |

**Dragon** is a lobby type since 0.7. Reshiram (Fire/Dragon), Noibat (Flying/Dragon) and Dracovish (Water/Dragon) count as Dragons and are in the lobby with either of their types.

## Decided

1. **Consume is Fire's** (Demons eat Tavern minions), as Incinerate.
2. **Psychic keeps the Aberrations' Deity**, as the Emissary, one shared kind for the lobby (user, 2026-12-23).
3. **Toxic has no type of its own.** It went to Ground when Ground was Murlocs. Murlocs are now Electric (rule 12), and none of Electric's cards has Toxic. Today only Zangoose (Normal) has it.
4. **Normal is modeled on Battlegrounds' neutral minions:** the trigger doublers, generic payoffs, and cards that support each type.
5. **One type at a time.** For each type the user gives the draft card mapping first; no card suggestions before that, unless the user asks for them.
6. **The currency is Flying's** (Pirates). **Skeleton tokens stay with Dark** (Undead), not Bug (user).
7. **The currency is Pokédollars, written ₽** ("gain ₽2", "costs ₽3"; user, 2026-12-18). The strip shows one coin for each ₽. In the code it is still `gold`.
8. **Tokens** (Sunkern, Greavard, Mienfoo, Zubat, Bug's Kricketot, Combee, Weedle and Rellor, Steel's Klink, Psychic's Unown and Solosis, Jasmine's Ekans and Rika's Paldean Wooper) never appear in the Mart; they come only from effects. They sell for ₽1 like any card, and "Mart Pokémon" buffs never reach them. 3 of a token can evolve into its line's next stage (rule 13; Sunkern → Sunflora, Greavard → Houndstone, Mienfoo → Mienshao, and Klink and each Bug token into the card that makes it); 3 Zubat make a Shiny Zubat, 3 Unown a Shiny Unown, and 3 Paldean Wooper a Shiny one. Solosis can't be tripled (as in Battlegrounds). Sunflora, Houndstone and Mienshao are normal Mart cards at their badge (user, 2026-12-18).
9. **Keywords kept from before the rebase** (user, 2026-12-18): **Training** (Munchlax, Chatot, Smeargle, Zarude), **Spread** (Battlegrounds' Cleave; Dodrio) and **Moxie** ("after this attacks and knocks out an enemy, if it survives"; Kartana). **Magic Guard is removed.**
10. **Dual types are rare** (user, 2026-12-19). A card has one type unless its Battlegrounds original is in two tribes: Scovillain (Grass/Fire), Reshiram (Fire/Dragon), Ferroseed (Grass/Steel), Dhelmise (Dark/Steel), Yveltal (Dark/Flying) and Noibat (Flying/Dragon). Normal is never a second type. The Pokémon's real types don't decide it. Steel follows the same rule: its own cards are Steel only, and Ferroseed and Dhelmise are Steel too. Dragon's own cards are Dragon only, except Dracovish (Water/Dragon, Firescale Hoarder is a Naga/Dragon); Reshiram and Noibat stay Fire/Dragon and Flying/Dragon. A line's stages can differ in type (Noibat and Noivern, Ferroseed and Ferrothorn).
11. **A card is in the lobby when any of its types is** (user, 2026-12-19), plus Normal, which is always in. A card whose row says "Only when X is in the lobby" still needs X. The Pokédex hides nothing. Dragon is a lobby type since 0.7, Steel since 0.9, Psychic since 0.10, Ground since 0.11.
12. **Where the tribes go** (user, 2026-12-19 and 2026-12-20): Electric is Murlocs, Dragon becomes its own type modeled on Battlegrounds' Dragons, and Ground becomes a type that is only in this game. **Rock counts as Ground** (user, 2026-12-21), as Ghost and Poison count as Dark.
13. **Tripling is a choice** (user, 2026-12-20): 3 copies of a Pokémon that can evolve become its next stage (or one of its forms) or its Shiny self. A Pokémon that doesn't evolve becomes Shiny. Rules: [GDD.md](GDD.md) §8.5.

## Normal (neutral minions)

30 cards at 2-3-4-13-5-3 (Silvally added at Badge 5 and Komala at Badge 4, user, 2026-12-18; Squawkabilly at Badge 4, user, 2026-12-19; Audino and Dunsparce at Badge 4, user, 2026-12-20; Drampa moved to Badge 4 as Dragon's support card, and Terapagos took its old card at Badge 5, user, 2026-12-21; Porygon at Badge 4, user, 2026-12-23; Ursaluna at Badge 4, user, 2026-12-24; Maushold at Badge 4, a proposal, 2027-01-01). The user gives the mechanics and picks the Pokémon. **Stats and text copy the Battlegrounds card** (stats from `hsbg-cards.json`), written in the game's terms; the user wrote the four cards with no Battlegrounds name. An evolution has its own effect and never less Atk or HP than its previous stage.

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
| 4 | Audino | 5/5 | Activate (₽0): trigger a friendly Electric Pokémon's Debut. | Kelp Keeper (T4, 5/5, legacy), at ₽0 and for Electric Debuts only (user). Only when Electric is in the lobby |
| 4 | Dunsparce | 2/6 | Retaliate (3): your Mart items give an extra +2/+1 for the rest of the game. | Ribbiting Magician (T5, 3/9), at 2/6 (user). Only when Bug is in the lobby |
| 4 | Drampa | 8/4 | Aftermath: give 2 friendly Dragons Stalwart. | Nadina the Red (T6, legacy), at Badge 4 and 2 Dragons instead of 3 (user, 2026-12-21). Only when Dragon is in the lobby |
| 4 | Porygon | 3/6 | Aftermath: summon plain copies of your first 2 Steel Pokémon that fainted this combat. | Kangor's Apprentice (T5), at Badge 4 (user, 2026-12-23). Only when Steel is in the lobby |
| 4 | Ursaluna | 4/4 | Debut: refresh the Mart with Pokémon of your most common type. | Archdruid Hamuul (T6, legacy), at Badge 4 (user, 2026-12-24). Only when Ground is in the lobby |
| 4 | Maushold | 2/2 | Your cards that summon Pokémon summon twice as many. | Khadgar (T3, legacy), at Badge 4 (proposed, 2027-01-01). Only when Psychic is in the lobby |
| 4 | Komala | 3/6 | If you lost your last combat, this sells for ₽5. | Tortollan Blue Shell (T4) |
| 5 | Terapagos | 2/4 | Your Debut effects trigger twice. | Brann Bronzebeard (T5). Drampa's card until 0.7 (user, 2026-12-21) |
| 5 | Castform | 1/5 | Your Rest effects trigger twice. | Drakkari Enchanter (T5) |
| 5 | Ditto | 1/7 | Your Aftermath effects trigger an extra time. | Titus Rivendare (T5) |
| 5 | Bouffalant | 6/2 | Aftermath: destroy the Pokémon that knocked this out. | Leeroy the Reckless (T5) |
| 5 | Silvally | 3/4 | Stalwart. Double Hit. Charge: remove Taunt, Sturdy and Resilient from the target. | Sin'dorei Straight Shot (T4), as Badge 5 (user) |
| 6 | Oranguru | 6/6 | Cards other than Pokémon that you use on a friendly Pokémon trigger twice. | Balinda Stonehearth (T6) |
| 6 | Tauros | 6/7 | Debut: Discover a Mart item. | Rodeo Performer (T5, 3/4), buffed for Badge 6 |
| 6 | Regigigas | 10/10 | Debut: get a random Badge 5 Pokémon. | Archaedas (T6) |

**Lines:** Munchlax → Snorlax; Type: Null → Silvally. The rest don't evolve (Audino and Dunsparce included: Dudunsparce stays out; Porygon too: Porygon2 and Porygon-Z stay out; Ursaluna too: Teddiursa and Ursaring stay out; Maushold too: Tandemaus stays out).

**Dual types:** none (user, 2026-12-19). Every Normal card is Normal only: Normal is never a second type. Squawkabilly still appears only with Flying in the lobby.

**Notes:**
- **Poké Doll** is Battlegrounds' Fortify word for word ("+3 HP and Taunt"), so Snorlax gets Poké Dolls.
- **Snorlax is 2/3,** not Iron Groundskeeper's 2/2, because an evolution never has less Atk or HP than its previous stage.
- **Silvally is a counter** (user, 2026-12-18): it strips the Sturdy and Taunt that small summons and walls rely on, as Zangoose and Bouffalant counter big Pokémon.
- **Tauros** is 6/7 (user's buff), because Rodeo Performer's 3/4 is a Tier 5 body.
- **Munchlax's +4/+4 happens once** (user), so it's written as Training.
- **Munchlax → Snorlax is a line** (user, 2026-12-18): both are cycle cards, so the cycle rule allows it.
- **Snorlax doesn't keep Munchlax's Training** (user, after the evolution rule was revised).
- **Oranguru covers every card that isn't a Pokémon** (user): Mart items, TMs, Gems, Poké Dolls and the rest.
- **Oranguru repeats the reactions too** (user, 2026-12-19): whatever happens after you use the card, such as Charizard, Ho-Oh, Lilligant and Feraligatr, triggers as many times as the card does. Oranguru means "cast twice", so each time also counts for Water's count (Quaxly's TM, Wishiwashi and Suicune). Only on a friendly Pokémon: a card used on one in the Mart is cast once (user). No item is left out (user): Rare Candy's second cast is on the Pokémon it became, while Shiny Charm and Baton Pass have nothing left to do the second time but still count and set off reactions.
- **Squawkabilly** refreshes the Mart's Pokémon and leaves its items, as Poké Flute does. The one it takes is random, and its slot stays empty. With a full hand it takes nothing. A Shiny takes 2.
- **Audino** is Electric's support card. Its Activate is ₽0 and works once per turn, and again when Audino becomes Shiny (as in Flying). The player picks the Electric Pokémon on their field and answers its Debut as if it had just been played; only an Electric Pokémon with a Debut can be picked, and with none there is nothing to Activate. A Shiny Audino triggers that Debut twice. Terapagos doubles it like any Debut.
- **Dunsparce** is Bug's support card (user, 2026-12-20): Bug's targeted-items build wants stronger Mart items. Like Kangaskhan, it counts friendly Pokémon knocked out in combat, and each 3 raise what your Mart items give for the rest of the game. A Shiny gives +4/+2.
- **Kecleon only improves on the board** and stops at Badge 6 (user).
- **Avenge** is new to the game; it's called **Retaliate** (user, 2026-12-18).
- **Training** is the game's name for Mission.
- **Badge 4 is type support** (user): each card is tied to one type and is in the pool only when that type is in the lobby. Each type gets one, added with its type; all 12 have theirs. Stats copy the originals from their own tiers.
- **Drampa** is Dragon's support card (user, 2026-12-21). Its Aftermath gives Stalwart to 2 random friendly Dragons that don't have it (4 from a Shiny), as Type: Null does.
- **Terapagos** doubles Debuts, as Drampa did before 0.7.
- **Ursaluna** is Ground's support card (user, 2026-12-24). It refreshes the Mart's Pokémon and leaves its items, as Poké Flute does, and fossils and Clay count as Ground. Your most common type is counted as for Clever Feather (ties at random), without Ursaluna itself, as Hamuul has no type. With nothing else on the field, the Mart refreshes with any Pokémon. A Shiny does the same, as in Battlegrounds.
- **Maushold** is Psychic's support card, for the Unown build (proposed 2027-01-01; the user hasn't confirmed the Pokémon or the readings below):
  - It doubles each Pokémon that an effect of your Pokémon or Emissary summons, of any type: tokens, copies and Pokémon from the hand. Every one gets what the card gives the one it summons (Malamar's Atk, Mienshao's Gems, Aegislash's attack), and each is a summon of its own for Reuniclus, Sigilyph and the like.
  - Playing a Pokémon, coming back with Sturdy, an Emissary awakening and trainer skills (Zinnia, Lyra, Jasmine's Secrets) aren't doubled. Nor are cards that go to the hand, such as Abra's Unown.
  - Twice stays twice: two Maushold still summon twice as many, and a Shiny three times as many. Repeating an Aftermath is another effect, so Ditto and Arceus multiply with it: Inkay leaves 4 Unown with Maushold and either of them.
  - With no room the extra ones are lost, and each counts as a summon on a full field (Spectrier, Doublade). They also take the place a Pokémon with Sturdy would come back to.
  - It has to be standing: knocked out together with Malamar, it doubles nothing, as Ditto doesn't.

## Fire (Demons)

21 cards at 2-3-4-5-4-3, approved 2026-12-18. The user gave the mechanics and approved the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms. Revised 2026-12-18 for the new evolution rule: each evolution has only its own effect. Revised again for the cycle rule (see Fighting): Pyroar and Torkoal swapped mechanics, and so did Camerupt (now Badge 3) and Oricorio (now Badge 5).

**Evolution rule (revised 2026-12-18, user):** an evolution never has less Atk or HP than its previous stage, and its effect may be entirely different. The three line rules found under the old rule (all cycle or all board, never trigger its own payoff, not too much text) came from evolutions keeping their earlier text, so they no longer apply. The pairings below were made under them and still meet the stats rule.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Charmander | 1/3 | After you play another Fire Pokémon, Recoil 1 and gain +2/+2. | Wrath Weaver (T1) |
| 1 | Litleo | 2/1 | Debut: Incinerate a random Mart Pokémon. | Picky Eater (T1) |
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

**Types:** Scovillain Grass/Fire, Reshiram Fire/Dragon. The rest are Fire. Blacephalon's Ghost type is left out: Ghost counts as Dark only for Dark's cards (see Dark).

**Rules:**
1. **Resilient:** when this is attacked, it takes half the damage, rounded up. It doesn't apply to other damage.
2. **Honey** (Staff of Enrichment) is a Mart item: "Mart Pokémon have +2/+2 for the rest of the game."
3. **Undo:** Vulpix and Ninetales undo Recoil only, never combat damage. Charmeleon's rerolls and Volcanion's price are written as Recoil so negators work on them.
4. **Volcanion's price** is Recoil 3, the same as its ₽3 price, as in Battlegrounds. Price changes change the Recoil too.

## Water (Naga)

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
| 3 | Quaxwell | 2/3 | Charge: get a random TM. This uses a copy of it, on itself if it can. | Profound Thinker (T3). In combat a TM works only when it's aimed, so the copy does nothing for an unaimed TM (Meowth, Psyduck, Delibird, Golduck, Quaquaval); no Choose One ever happens in combat |
| 3 | Psyduck | 2/2 | TM: Make It Rain. | Warden of Old (T3) (was Relicanth; replaced by the user, 2026-12-20) |
| 4 | Feraligatr | 4/6 | Whenever you use a card from your hand on a friendly Pokémon, give it +2/+2. | Critter Wrangler (T4) |
| 4 | Wailord | 6/7 | Once per turn, when a TM is used on this, get a new copy of it. | Zesty Shaker (T4) |
| 4 | Delibird | 3/3 | TM: Bestow. | Rimescale Priestess (T4) |
| 4 | Cloyster | 4/6 | Taunt. TM: Protect. | Glowscale (T5), moved to Badge 4 to make room for Tranquil Meditative (user, 2026-12-19) |
| 4 | Alomomola | 5/1 | TM: Aqua Ring. | Weary Mage (T4) |
| 5 | Quaquaval | 4/5 | TM: Aqua Step. Aqua Step improves by 1 badge at the start of each turn this is on your board (up to Badge 6). | Darkcrest Strategist (T5) |
| 5 | Golduck | 3/8 | TM: Rain Dance. | Tranquil Meditative (T5) (replaced Volcanic Visitor at Badge 4, user, 2026-12-19; the Pokémon was Lapras until 2026-12-20, user) |
| 5 | Wishiwashi | 4/2 | Aftermath: give your Water Pokémon +2/+1. Improves by +2/+1 for every 3 items you've used from your hand this game. | Showy Cyclist (T5) |
| 5 | Kyogre | 2/7 | Your items used in combat trigger an extra time. | Maelstrom Emergent (T5) |
| 6 | Greninja | 8/8 | Whenever a friendly Water Pokémon attacks, this uses Echoed Voice on it (3 times per combat). | Bluesy Siren (T6) |
| 6 | Tapu Fini | 3/3 | Debut, Aftermath and Charge: use Muddy Water. | Ruthless Queensguard (T6), replaced Fauna Whisperer (user, 2026-12-18) |
| 6 | Suicune | 6/4 | After you play a Water Pokémon, gain +1/+1. Improves by +1/+1 for every 3 items you've used from your hand this game. | Groundbreaker (T6) |

**Lines:** Froakie → Frogadier → Greninja; Totodile → Croconaw → Feraligatr; Quaxly → Quaxwell → Quaquaval; Shellder → Cloyster; Wailmer → Wailord; Psyduck → Golduck. The rest don't evolve. Suicune is Water's boss. Groundbreaker, its original, is a Naga.

**Dracovish** (Water/Dragon, Badge 5) is listed with Dragon below. It is an exception (user, 2026-12-21): it replaces no Water card, so Water has 22 Pokémon, 5 of them at Badge 5.

**TMs** (user, 2026-12-18). A Pokémon with "TM: <name>" gives you that TM when you play it and at the start of each turn; it's gone at the end of the turn. TMs are named after real moves, never after their Pokémon. **Everything a TM gives a Pokémon lasts until your next turn**, stats and keywords alike, even where the Battlegrounds text leaves it open (Waverider, Weary Mage; user, 2026-12-19). It ends at the start of your next turn. Wailmer is the exception. Rain Dance gives a Pokémon nothing itself, and its bonus lasts for the rest of the game.

| TM | From | What it does |
|---|---|---|
| Thief | Meowth | Discover a Mart item. |
| Withdraw | Froakie | Give a Pokémon +1/+2 and Taunt until your next turn. |
| Howl | Totodile | Give a Pokémon +2 Atk until your next turn. |
| Work Up | Quaxly | Give a Pokémon +1/+1 until your next turn. Improves by +1/+1 for every 3 items you've used from your hand this game. |
| Echoed Voice | Frogadier | Give a Pokémon +2/+2 until your next turn. Improve your future Echoed Voices. |
| Brine | Croconaw | Give a Pokémon +2/+2 until your next turn. If it's a Water Pokémon, also give it Double Hit. |
| Make It Rain | Psyduck | Gain ₽1. |
| Bestow | Delibird | Get a random Mart item that gives stats. |
| Rain Dance | Golduck | Your Mart items give an extra +1/+1 for the rest of the game. |
| Aqua Ring | Alomomola | Give a Pokémon +2/+2 until your next turn. If it's a Water Pokémon, also give it Sturdy. |
| Aqua Step | Quaquaval | Get a random Badge 1 Water Pokémon (higher as Quaquaval improves). |
| Protect | Cloyster | Give a Pokémon Stalwart until your next turn. |

**Dual types:** none (user, 2026-12-19). Every card here is Water only.

**Rules:**
1. **Pearl** (Tavern Coin) is a Mart item: "Gain ₽1."
2. **Echoed Voice** (Deep Blues): each one improves future ones by **+2/+2** (+2/+2, then +4/+4, +6/+6…).
3. **Nature Power** (Natural Blessing) is a Mart item: "Choose a Pokémon. Give all your Pokémon and Mart Pokémon that share a type with it +2/+2." Any shared type counts, so a dual type buffs both types, and Normal counts as a type.
4. **"Improves for every 3 items":** each 3 items you use from your hand (Gems included) adds the card's own base amount again (Quaxly +1/+1, Wishiwashi +2/+1, Suicune +1/+1).
5. **Feraligatr's "a card":** like Critter Wrangler ("whenever **you cast** a spell on a minion"), it counts only Mart items, TMs and Gems that **you use from your hand** on a chosen Pokémon. Gems used by a Pokémon's effect, including all combat Gems, don't count, nor do untargeted items (Pearl, Honey) or Magnetic merges.

## Grass (Elementals)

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
| 3 | Maractus | 3/4 | Rest: every 2 turns, get a random Grass Pokémon. | Bountiful Bedrock (T3, legacy), user 2026-12-20 |
| 3 | Kartana | 6/3 | Moxie: deal the excess damage to an adjacent enemy. | Wildfire Elemental (T3) |
| 4 | Sawsbuck | 6/6 | Runaway: give your Pokémon +2/+2. Improve your future Deerling and Sawsbuck. | Air Baller (T4) |
| 4 | Tropius | 4/5 | Activate (₽1): gain the stats of the next Pokémon you buy this turn. | Living Prison (T4, legacy), user 2026-12-20 |
| 4 | Petilil | 4/5 | Debut: your next 2 rerolls are free. | Refreshing Anomaly (T4) |
| 4 | Comfey | 2/2 | Debut: get a random Grass Pokémon. | Tavern Tempest (T4) |
| 4 | Scovillain | 4/5 | Rest: Incinerate the Mart Pokémon with the most HP. | Flaming Enforcer (T4). Grass/Fire, in Fire's list too |
| 5 | Lilligant | 6/6 | Whenever you use a Mart item, Grass Pokémon in the Mart have +3/+3 for the rest of the game. | Living Azerite (T5) |
| 5 | Zarude | 3/6 | Training (spend ₽7): get Jungle Healing. | Air Revenant (T5) with Easterly Winds |
| 5 | Ferrothorn | 5/6 | Taunt. Aftermath: get a random Grass Pokémon. | Gentle Djinni (T5) |
| 5 | Celebi | 4/4 | Runaway: Discover a Grass Pokémon and give it this Pokémon's Atk and HP. | Windfall Tornado (T5) |
| 6 | Venusaur | 6/9 | After you play a Grass Pokémon, give your Grass Pokémon +2/+3. | Unleashed Mana Surge (T6) |
| 6 | Tapu Bulu | 3/9 | After every 3 Grass Pokémon you play, gain the Atk and HP of the Mart Pokémon with the most HP. | Unbound Tempest (T6) |
| 6 | Ogerpon | 8/8 | Stalwart. Can triple with any Grass Pokémon. | Elemental of Surprise (T6) |

**Token:** Sunkern is a 3/3 Grass token (Battlegrounds' Water Droplet; it was 1/1). 3 Sunkern still evolve into a Sunflora.

**Lines:** Bulbasaur → Ivysaur → Venusaur; Capsakid → Scovillain; Deerling (Summer or Winter Form) → Sawsbuck; Ferroseed → Ferrothorn; Petilil → Lilligant; Sunkern → Sunflora. The rest don't evolve. Grass has no Dragon boss. Tapu Bulu took Shaymin's slot when Shaymin moved up to Badge 7 (user, 2026-12-21).

**Types:** Ferroseed Grass/Steel, Scovillain Grass/Fire. The rest are Grass, Ferrothorn included. Ferroseed keeps Steel because Technical Element is a Mech. Comfey is really pure Fairy; the Bulbasaur line's Poison type is left out.

**Rules:**
1. **Ballers** are one family of their own (user): Deerling's Summer and Winter Forms and Sawsbuck. Each sale improves future Ballers by +1 (user). Each form is its own card for tripling, and 3 of either form evolve into Sawsbuck. They are Grass only.
2. **Tapu Bulu repeats** every 3 Grass Pokémon (user).
3. **Magnet Pull** (Magnetic): Ferroseed merges onto Steel and Grass Pokémon. Steel's own Magnet Pull cards merge onto Steel only.
   - The Pokémon it joins gains its stats, keywords and **text**: Rest, start of turn, Runaway, Prankster, Aftermath, Charge, Moxie, "whenever" and "after" effects, and "your Mart items give an extra". Debut, Choose One, Activate, Retaliate, Training and TMs don't work once merged, so a card with Magnet Pull can't have them (`tests/magnet.test.ts`).
   - Each merged card's text works separately, after the Pokémon's own, and doubles only if the **merged card** was Shiny. "Extra time" cards repeat it.
   - It stays through a triple, with every copy's merged cards, and exact copies have it. A plain copy doesn't.
   - What a TM gave the merged card still ends next turn.
   - The merged card's copy goes back to the pool at once, as in Battlegrounds since patch 27.0 (user, 2026-12-26). A Shiny one returns all of its copies.

## Fighting (Quilboar)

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

**Lines:** Machop → Machoke → Machamp; Timburr → Gurdurr → Conkeldurr; Mankey → Primeape → Annihilape; Riolu → Lucario; Croagunk → Toxicroak; Mienfoo (token) → Mienshao. The rest don't evolve. Buzzwole is Fighting's boss. Sanguine Champion, its original, is a Quilboar.

**Dual types:** none (user, 2026-12-19). Every card here is Fighting only.

**Item:** Gem Day, a Badge 3 Mart item when Fighting is in the lobby (user, 2026-12-19), which Passimian also gives. Choose One: **Arm Day**, your Gems give an extra +1 Atk for the rest of the game; or **Leg Day**, +1 HP.

**Token:** Mienfoo is a 1/1 Fighting token with Taunt. 3 Mienfoo evolve into a Mienshao, like Sunkern → Sunflora.

**Rules:**
1. **Choose One is its own keyword**, separate from Debut, so Terapagos (Debut effects trigger twice) doesn't double it. A Choose One card is any card with the Choose One keyword, Pokémon or Mart item, as Bramble Tunneler says "card" (today Farfetch'd, Mankey, Hawlucha, Throh, Quick Claw, Gem Day, Mystery Gift and Enigma Berry); Gurdurr gets a random one from the lobby's types and the Mart.
2. **Gems:** a Gem gives +1/+1 and is a free **item** in your hand, but **not a Mart item**: effects that need a Mart item (such as Lilligant and Farfetch'd's bonus) ignore Gems. Effects with no such requirement still work, such as Oranguru (Balinda: non-Pokémon cards used on a friendly Pokémon trigger twice). **"You use" means from your hand** (Battlegrounds' "you cast"): Gems used by a Pokémon's effect don't count for Feraligatr, Quaxly, Wishiwashi or Suicune. Gems used on your turn are permanent; Gems used in combat last that combat. "Your Gems give an extra…" effects add to every future Gem. Toxicroak doubles only Gems used during combat.

## Dark (Undead)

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
| 6 | Spectrier | 4/10 | Whenever you would summon a Pokémon with your board full, give your Pokémon +3/+2 permanently. | Catacomb Crasher (T6) |
| 6 | Yveltal | 4/5 | Charge: give 4 other friendly Pokémon this Pokémon's Atk. | Dead Sea Ravager (T6, legacy). Dark/Flying, in Flying's list too |

**Tokens:**
- **Ekans** is a 2/3 with Toxic, from Jasmine's Toxic Spikes ([GDD.md](GDD.md) §4.1). A lasting Dark buff reaches it. It doesn't evolve.
- **Zubat** is a 1/1 (Battlegrounds' Skeleton). It doesn't evolve, and any card may summon it.
- **Greavard** is a 2/1 with Sturdy (Battlegrounds' Hand). 3 Greavard evolve into a Houndstone, like Sunkern → Sunflora.

**Mart item:** Spell Tag (Battlegrounds' Tomb Turning): Discover a Dark Pokémon. It's knocked out if you play it this turn.

**Lines:** Houndour → Houndoom; Gastly → Haunter → Gengar; Honedge → Doublade → Aegislash; Murkrow → Honchkrow; Greavard → Houndstone. The rest don't evolve. Spectrier is Dark's boss (it took Pecharunt's slot when Pecharunt moved up to Badge 7, user, 2026-12-21). Catacomb Crasher, its original, is Undead. Yveltal is Dark/Flying (Undead/Pirate).

**Types:** Dhelmise Dark/Steel, Yveltal Dark/Flying. The rest are Dark. Dhelmise keeps Steel because Prosthetic Hand is a Mech. Ghost and Poison are written as Dark.

**The Eternal build** stays together: Alolan Rattata (Eternal Knight), Hoopa (Eternal Summoner) and Aegislash (Eternal Tycoon). Rattata and Zubat stay single cards; Raticate and Golbat aren't in the game.

**Rules:**
1. **Dhelmise** has Magnet Pull (see Grass): it merges onto Steel and Dark Pokémon.
2. **Marshadow's "plain copy":** the card as printed (base Atk/HP and text), with no buffs, Gems, Shiny or gained keywords. A Shiny becomes the normal version, a token stays the token, and a Magnetic merge gives only the base Pokémon. It goes to your hand; with a full hand you don't get it.

## Flying (Pirates)

21 cards at 2-3-4-5-4-3 (user, 2026-12-19): the user picked the Battlegrounds cards and approved the Pokémon. Feathers are Battlegrounds' Bounties: the 5 Mart items gated to Flying ([items.md](items.md)). Stats and text copy the Battlegrounds card, except Rookidee, which is Badge 2 with 4/2 (user).

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Minior | 2/2 | Stalwart. Always Shiny, but gives no Present. | Aureate Laureate (T1) (was Skarmory; replaced by the user, 2026-12-20) |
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
| 6 | Yveltal | 4/5 | Charge: give 4 other friendly Pokémon this Pokémon's Atk. | Dead Sea Ravager (T6, legacy). Dark/Flying, in Dark's list too |
| 6 | Braviary | 6/10 | After you spend ₽10, get a random Feather. | Sky Admiral Rogers (T6) |
| 6 | Noivern | 6/6 | Whenever you use a Mart item, give your Flying Pokémon +3/+2. | Wizened Captain (T6) |

**Lines:** Doduo → Dodrio; Swablu → Altaria; Rookidee → Corvisquire → Corviknight; Wingull → Pelipper; Noibat → Noivern; Drifloon → Drifblim; Rufflet → Braviary. The rest don't evolve.

**Types:** Yveltal Dark/Flying, Noibat Flying/Dragon. The rest are Flying (Noivern and Altaria too).

How they work:

- **Activate (₽n)** is an ability you use yourself, once per turn, by paying ₽n. Making the Pokémon Shiny lets you use it again (user).
- **Gaining ₽** (Tornadus, Drifblim) is any ₽ from an effect or a sale, and "₽ next turn" when it arrives, once for each card that gave it. A turn's own ₽ isn't a gain (user).
- **Braviary** copies the current Sky Admiral Rogers (6/10, every ₽10 spent), not an older version (user).
- **Corviknight:** a Feather it repeats counts as that many items used, everywhere (user).
- **Minior** is drawn as its core, whose Shiny form is black (in its shell, Shiny looks the same). It is Shiny everywhere, the Mart included, with the stats printed here: they aren't doubled, as in Battlegrounds. It never evolves.
- **Flamigo** counts every Flying Pokémon that reaches your bench while it is on your field: bought, found, given, or evolved.
- **"Improves"**: Altaria's +2 HP grows by 1 for each ₽1 spent this turn. The Battlegrounds cards don't print the step. Shiny doubles the whole amount.
- **Wingull's** HP is permanent even when the Atk is only for a turn. In a fight, the HP lasts as long as the Atk does.

## Electric (Murlocs)

21 cards at 2-3-4-5-4-3 (user, 2026-12-20): the user picked the Battlegrounds cards and the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms; where the Battlegrounds card is legacy, the original is the legacy one. Ambitious Recruit takes Captain Cookie's slot, so Flying's list doesn't change. The builds are in [ai-plan.md](ai-plan.md), Electric.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Elekid | 2/2 | Debut: gain a random combat keyword. | Bubble Gunner (T1) |
| 1 | Shinx | 3/3 | Prankster: if this is in your hand, summon a copy of it. | Flighty Scout (T1) |
| 2 | Pichu | 2/2 | Runaway: get a random Electric Pokémon. | Tad (T2) |
| 2 | Tadbulb | 3/3 | Runaway: your Mart items give an extra +1/+1 for the rest of the game. | Shoalfin Mystic (T2) |
| 2 | Mareep | 2/3 | Debut: give your other Electric Pokémon +2 HP. | Coldlight Seer (T2, legacy) |
| 3 | Pincurchin | 5/2 | Aftermath: summon the Electric Pokémon with the most HP from your hand, for this combat only. | Bassgill (T3, legacy) |
| 3 | Luxio | 4/5 | Once you have room each combat, summon the Electric Pokémon with the most Atk from your hand, for this combat only. | Diremuck Forager (T3) |
| 3 | Morpeko | 3/3 | Taunt. Debut and Aftermath: get a Big Malasada. | Gormling Gourmet (T3) |
| 3 | Yamper | 1/1 | Debut and Aftermath: get a random Badge 1 Mart item. | Coldlight Diver (T3, legacy) |
| 4 | Tapu Koko | 6/6 | While this is in your hand, after you play an Electric Pokémon, gain +6/+6. | Bream Counter (T4) |
| 4 | Electabuzz | 4/4 | Rest: gain +2/+2 and a random combat keyword. | Apprentice of Sefin (T4) |
| 4 | Pikachu | 3/2 | Debut and Aftermath: get a Cell Battery. | Deepwater Chieftain (T4) |
| 4 | Raikou | 6/6 | Debut: give a Pokémon in your hand +6/+6. Improves by +4/+4 for each Mart item you've used this turn. | Ambitious Recruit (T4) |
| 4 | Flaaffy | 3/7 | Whenever you use an item on this, give the left-most Pokémon in your hand +9/+9. | Twilight Tidehunter (T4, legacy) |
| 5 | Bellibolt | 4/6 | After you play 3 Pokémon, get a random Badge 3 Mart item. | Gorloc Gardener (T5) |
| 5 | Luxray | 4/5 | Stalwart. Prankster: gain the Atk of the Pokémon in your hand with the most Atk. | Costume Enthusiast (T5) |
| 5 | Boltund | 3/2 | Debut: if you have another Electric Pokémon, Discover an Electric Pokémon. | Primalfin Lookout (T5) |
| 5 | Raichu | 5/3 | Debut: give your other Pokémon +3/+2. Repeat for each different combat keyword on your field. | Hackerfin (T5) |
| 6 | Xurkitree | 6/6 | Prankster: gain the Atk and HP of all the Pokémon in your hand. | Choral Mrrrglr (T6) |
| 6 | Electivire | 8/5 | Rest: trigger the Debuts of adjacent Pokémon. | Young Murk-Eye (T6) |
| 6 | Ampharos | 3/7 | After you play a card of Badge 3 or lower, give your Electric Pokémon +4/+4. | Primitive Painter (T6) |

**Lines:** Elekid → Electabuzz → Electivire; Shinx → Luxio → Luxray; Pichu → Pikachu → Raichu; Mareep → Flaaffy → Ampharos; Tadbulb → Bellibolt; Yamper → Boltund. The rest don't evolve. Xurkitree is Electric's boss, and Raikou and Tapu Koko are legendary too. Tapu Koko took Zeraora's slot when Zeraora moved up to Badge 7 (user, 2026-12-21).

**Why these Pokémon** (approved, user, 2026-12-20): Electivire has two tails, one for each neighbour whose Debut it triggers; Luxray sees through things, so it reads your hand; Ampharos is a beacon; Bellibolt is Iono's partner; Zeraora, whose slot Tapu Koko now holds, stored electricity from outside; Xurkitree drains power from everything around it. The Magnemite line is left free for Steel.

**Types:** All are Electric only. Morpeko's Dark half is left out because its original is only a Murloc (rule 10 above).

**Rules** (user, 2026-12-20, and the engine's readings):
1. **Random combat keyword** (Elekid, Electabuzz): one of Stalwart, Sturdy, Toxic, Double Hit, Taunt or Resilient, never Spread, and one the Pokémon doesn't already have. A Pokémon with all six gets nothing. Gained on your turn, it is permanent. A Shiny gains 2.
2. **What the hand counts for.** A card "in your hand" is a Pokémon you can play: **Boxed Pokémon don't count, and are never summoned or buffed**. Ghosts have no hand, so their hand effects do nothing.
3. **Reading the hand in combat** (Xurkitree, Luxray): all the Pokémon in your hand, Xurkitree the summed Atk and HP, Luxray the highest Atk, for that combat only like other Prankster gains. A Shiny gains twice that.
4. **Summoning from the hand** (Shinx, Pincurchin, Luxio): the summoned Pokémon is a copy with the hand card's current Atk, HP and keywords; **the real card never leaves the hand and is never changed by the fight**. It is placed at the right end of the field, and needs room (with none, the card stays and it counts as a summon with a full field, for Doublade and Spectrier). With nothing to summon, nothing happens.
   - **Shinx** summons a copy of itself from the hand at the start of combat, after the Pranksters on the field (a Shiny summons one copy with double its stats, as golden Flighty Scout does). The original stays in hand, and Shinx's copies don't use the hand card up for Pincurchin and Luxio.
   - **Pincurchin and Luxio** each summon the Electric Pokémon with the most HP (Pincurchin) or Atk (Luxio) from the hand, the left-most on a tie. **One hand card can't be summoned twice in a combat by these two.** **Luxio acts once per combat**, the first time its field has room, as Zinnia's Dragon Ascent does (a Shiny Luxio summons 2).
5. **Tapu Koko** grows only while it is in the hand, permanently, for each Electric Pokémon you play. Playing Tapu Koko itself doesn't count (another Tapu Koko in hand does). A Boxed Tapu Koko doesn't grow.
6. **Flaaffy** counts the items you use on it from your hand, as Feraligatr does: Mart items, TMs and Gems you use on it, and nothing a Pokémon's effect uses. "The left-most Pokémon in your hand" skips items and Boxed Pokémon.
7. **Raikou:** you choose the Pokémon in your hand (Boxed ones can't be). The base is +6/+6 and each Mart item you've used this turn adds another +4/+4: none gives +6/+6, 1 gives +10/+10, 2 gives +14/+14. Battlegrounds doesn't print the step; the user set +4/+4. A Shiny doubles the whole amount. With no Pokémon in hand, nothing happens. What it gives is permanent, and the Pokémon keeps it when it is played.
8. **Bellibolt:** any Pokémon you play counts, but not Bellibolt itself. It repeats every 3. The item is a random Badge 3 Mart item among the lobby's items.
9. **Ampharos:** it reacts after you play a Pokémon, or use an item from your hand, whose Badge is 3 or lower. **Gems and TMs always count**, a Present counts by its own Badge (one above yours when you earned it), and a Mart item by its Badge. Ampharos's own play doesn't count. A Magnet Pull merge isn't a play, as today.
10. **Raichu** counts the combat keywords on your whole field, all seven, Raichu itself included (as Big Malasada does). It gives +3/+2 once, and once more for each different keyword.
11. **Boltund** needs another Electric Pokémon on your field when it is played.
12. **Pikachu** gives Cell Battery. **Morpeko** gives Big Malasada. **Yamper** gives any random Badge 1 Mart item. An Aftermath in combat gives its items to the owner, as Drifloon does.
13. **Electivire** triggers, one after the other, the Debut of the Pokémon on its **left** and then the one on its **right**, by their position on the field when its Rest triggers (**"adjacent" is exactly the next place on each side, with nothing random about it**; at the end of a row there is one neighbour). Each works as if the card had just been played, and it is a Rest, so the turn is over and nothing waits on you:
    - A Debut that needs a target picks a random valid one (Raikou: a random Pokémon in your hand, Boxed ones left out). A Debut that Discovers takes a random one of the options it would have offered (Boltund). Both use the game's seeded dice, so a replay matches. Rest never pauses for a choice.
    - Choose One isn't a Debut. A neighbour with no Debut does nothing. Terapagos doubles these Debuts, and Castform repeats Electivire's Rest. A Shiny Electivire triggers each Debut twice.
14. **Audino** (Normal, Badge 4) works during your turn, so you choose, as you do when you play the card: the Electric Pokémon on your field whose Debut it triggers, and any target or Discover that Debut asks for (Raikou's Pokémon in hand, Boltund's Discover). The engine picks a random valid target when none is given.

## Bug (Beasts)

21 cards at 2-3-4-5-4-3 (user, 2026-12-20): the user picked the Battlegrounds cards and the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms; where the Battlegrounds card is legacy, the original is the legacy one. Treasure Parrot is out, so Flying keeps its 21 cards. The builds are in [ai-plan.md](ai-plan.md), Bug.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Kricketune | 1/1 | Debut: summon a 1/1 Kricketot. | Alleycat (T1) |
| 1 | Vespiquen | 4/1 | Aftermath: summon two 0/1 Combee with Taunt. | Manasaber (T1) |
| 2 | Nincada | 1/3 | Prankster: for the rest of this combat, your Pokémon have +1 Atk. | Humming Bird (T2) |
| 2 | Grubbin | 3/4 | Prankster: deal 1 damage to adjacent Pokémon and give them +4 Atk. | Irate Rooster (T2, legacy) |
| 2 | Kakuna | 3/3 | Aftermath: summon a 2/2 Weedle with Taunt. | Sewer Rat (T2, 3/2 with a 2/3 Turtle), at 3/3 with a 2/2 Weedle (user) |
| 3 | Shelmet | 3/1 | Choose One: give a Bug +1/+1 and Sturdy, or +4 Atk and Double Hit. | Sprightly Scarab (T3) |
| 3 | Sizzlipede | 4/4 | Aftermath: get 2 Potions. | Flying Monkey (T3) |
| 3 | Wimpod | 1/3 | Aftermath: summon a random Bug and set its stats to 6/6. | Sly Raptor (T3, legacy) |
| 3 | Charjabug | 3/6 | Charge: give your other Pokémon +4/+1. | Wolf Pup (T3, legacy) |
| 4 | Heracross | 3/6 | After you summon a Bug in combat, double its Atk. | Banana Slamma (T4) |
| 4 | Volbeat | 3/5 | Debut: Discover a Bug. | Hunting Tiger Shark (T4, legacy) |
| 4 | Pinsir | 3/5 | Charge: get a random Bug. | Headhunter Gryphon (T4) |
| 4 | Ninjask | 4/3 | Charge: trigger your left-most Aftermath (except this one's). | Monstrous Macaw (T4) |
| 4 | Rabsca | 4/4 | Aftermath: summon a 2/2 Rellor. It has +2/+2 for each Mart item you've used this game. | U'cha the Mighty (T4), at +2/+2 (user) |
| 5 | Centiskorch | 7/7 | Aftermath: summon 2 random Pokémon with an Aftermath. | Ghastcoiler (T5) |
| 5 | Golisopod | 3/9 | Whenever you summon a Bug, give it +3 Atk. Improves by +3 Atk each time, permanently. | Lurking Leviathan (T5) |
| 5 | Beedrill | 4/6 | Aftermath: summon two Kakuna. | Sewer Lord (T5) |
| 5 | Pheromosa | 8/1 | Aftermath: get a random Mart item. | Mystic Sporebat (T5, legacy) |
| 6 | Slither Wing | 12/8 | Whenever you use an item on this, your Bug Pokémon have +3/+3 for the rest of the game, wherever they are. | Elder Moonbeast (T6) |
| 6 | Vikavolt | 6/6 | Aftermath: your Bug Pokémon have +6/+6 for the rest of the game, wherever they are. | Goldrinn, the Great Wolf (T6) |
| 6 | Accelgor | 6/2 | Prankster: trigger your two left-most Aftermaths. | Hawkstrider Herald (T6, legacy) |

**Lines:** Kricketot (token) → Kricketune; Combee (token) → Vespiquen; Weedle (token) → Kakuna → Beedrill; Rellor (token) → Rabsca; Nincada → Ninjask; Grubbin → Charjabug → Vikavolt; Shelmet → Accelgor; Wimpod → Golisopod; Sizzlipede → Centiskorch. Heracross, Volbeat, Pinsir, Pheromosa and Slither Wing don't evolve, and Shedinja is out. Slither Wing is Bug's boss (a Paradox; it took Genesect's slot when Genesect moved up to Badge 7, user, 2026-12-21), and Pheromosa is an Ultra Beast.

**Types:** All are Bug only, tokens included (rule 10 above): every original is only a Beast. The Pokémon's second types (Poison, Flying, Electric, Steel, Fire, Water, Fighting, Psychic and Grass) are left out.

**Tokens** (rule 8 above; all Bug, never in the Mart): **Kricketot** 1/1 (Alleycat's Cat), **Combee** 0/1 with Taunt (Manasaber's Cubling), **Weedle** 2/2 with Taunt (Sewer Rat's Turtle, 2/3 in Battlegrounds) and **Rellor** 2/2 (U'cha's Monkey). Each triples into the card that makes it (user, 2026-12-20). Kricketot is the one you can triple in a real game, since Kricketune's Debut summons it during your turn; it is a cycle card, meant to be sold, so Kricketot → Kricketune is cycle into cycle, as Munchlax → Snorlax.

**Rules** (user, 2026-12-20, and the engine's readings):
1. **Summon triggers** (Heracross, Golisopod) apply left to right, by their place on the field. **Viola's skill applies first**, so Heracross doubles her +1 Atk too, and so does Nincada's Atk. Golisopod reacts to Bugs you summon during your turn as well: the ones you play (user, 2026-12-23, as in Battlegrounds), before their Debut, and Kricketune's Kricketot. A Pokémon that merges with Magnet Pull isn't summoned. Heracross reacts only in combat. Neither reacts to itself being summoned. A summon from the hand (Shinx, Pincurchin) and Dragon Ascent's copy are summons too.
2. **A Pokémon never summons or Discovers itself, and only cards in the lobby are summoned or Discovered** (Wimpod, Centiskorch, Volbeat, Pinsir). Tokens are never picked. A Pokémon summoned at random (Wimpod, Centiskorch) is never Shiny, even from a Shiny.
3. **Wimpod** sets the summoned Bug's stats to 6/6 (12/12 from a Shiny) before anything else adds to them: Viola, Nincada, Golisopod and Heracross all apply after.
4. **Centiskorch** summons 2 (4 from a Shiny) random lobby Pokémon whose card has an Aftermath, Bug or not.
5. **Kakuna** and its Weedle: a Shiny Kakuna summons a Shiny Weedle, as every Shiny's tokens are Shiny. **Beedrill** summons two Kakuna, Shiny from a Shiny Beedrill.
6. **Rabsca** counts every Mart item you've used from your hand this game, Potions included; Gems and TMs aren't Mart items. A Shiny summons a Shiny Rellor, its bonus doubled too.
7. **Golisopod** gives +3 Atk, plus 3 for each time it has reacted before (+6, plus 6, on a Shiny), permanently: the count stays with the card. Battlegrounds doesn't print the step; it is +3 (user, 2026-12-20).
8. **Nincada:** the +1 Atk (+2 on a Shiny) reaches your Pokémon summoned later in that combat too.
9. **Grubbin's** damage is 1 even on a Shiny, which gives +8 Atk (user, 2026-12-20: fine as it is). A neighbour it knocks out faints at once, and its Aftermath triggers.
10. **Ninjask and Accelgor** trigger Aftermaths of living Pokémon: the left-most one with an Aftermath, never Ninjask's or Accelgor's own (Katy's skill can give them one). Accelgor triggers two Pokémon's, one after the other. A Shiny triggers each twice. Ditto adds a time to each, as for any Aftermath. With none, nothing happens.
11. **Shelmet** gives a friendly Bug other than itself +1/+1 and Sturdy, or +4 Atk and Double Hit, permanently (+2/+2 or +8 Atk on a Shiny). With no other Bug, nothing happens.
12. **Slither Wing** counts the items you use on it from your hand, as Flaaffy does: Mart items, TMs and Gems. **Slither Wing and Vikavolt** give the lasting Bug buff of Silver Powder: Bugs on the field, in the hand, in the Mart and those you get later have it, and so do the Bugs summoned in the rest of that combat.
13. **Pinsir** gets a random Bug at your badge or lower, as Pichu does; **Volbeat** Discovers one at your badge or lower. **Pheromosa** gets a random Mart item among the lobby's, at your badge or lower. A Shiny gets or Discovers 2.
14. **Kricketune** summons its Kricketot during your turn, where it stays (with a full field, nothing).

## Dragon (Dragons)

21 cards at 2-3-4-5-4-3 (user, 2026-12-21). Stats and text copy the Battlegrounds card, in the game's terms; where the Battlegrounds card is legacy, the original is the legacy one. Noibat (Badge 3, Flying/Dragon, Timecap'n Hooktail) and Reshiram (Badge 6, Fire/Dragon, Felfire Conjurer) are two of the 21 and stay listed with Flying and Fire. Drampa (Normal) is Dragon's support card.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Bagon | 3/3 | Training (reach 6 Atk): gain Stalwart for good. | Scarlet Survivor (T1) |
| 1 | Gible | 1/4 | Charge: gain +2 Atk. | Glim Guardian (T1, legacy) |
| 2 | Tyrunt | 4/4 | This keeps the combat keywords and stats it gains in combat, for good. | Tarecgosa (T2) |
| 2 | Deino | 3/4 | Debut and Prankster: give your other Dragons +1/+1. | Electric Synthesizer (T2) |
| 2 | Dratini | 2/1 | Stalwart. Sturdy. | Bronze Warden (T2, legacy) |
| 3 | Gabite | 1/5 | Charge: your Mart items give an extra +1 HP for the rest of the game. | Blue Whelp (T3) |
| 3 | Shelgon | 3/3 | Taunt. Prankster: give another friendly Dragon +2/+2 and Stalwart. | Amber Guardian (T3, 3/2), at 3/3: an evolution never has less HP than its previous stage (Bagon is 3/3) |
| 3 | Druddigon | 3/5 | Activate (₽2): get a random Apple Dragon. | Hired Mount (T3, legacy) |
| 4 | Dragonair | 2/3 | Stalwart. Neighbouring Dragons keep the combat keywords and stats they gain in combat, for good. | Persistent Poet (T4) |
| 4 | Dracozolt | 2/4 | Prankster: use Exp. Share twice. | Runic Arcanist (T4) |
| 4 | Zweilous | 6/6 | Charge: get a random Dragon. | Vaelastrasz (T4) |
| 4 | Tatsugiri | 4/4 | Debut: get a random Dragon. | Spirited Whimsydrake (T4, legacy) |
| 4 | Tyrantrum | 4/7 | Activate (₽1): trigger a friendly Pokémon's Charge. | Sky-hatch Runaway (T4, legacy) |
| 5 | Salamence | 4/12 | After you trigger a Debut, give your Dragons +3/+3. | Kalecgos, Arcane Aspect (T5) |
| 5 | Hydreigon | 8/8 | Rest: get 2 random Mart items. | Ignition Specialist (T5) |
| 5 | Zygarde | 7/4 | Debut and Aftermath: get a random Apple Dragon. | Draconic Warden (T5) |
| 5 | Dracovish | 5/5 | Debut and Aftermath: get an Exp. Share. | Firescale Hoarder (T5, Naga/Dragon) |
| 6 | Garchomp | 9/7 | Stalwart. Double Hit. Charge: use Dragon Fang. | Crimson Vindicator (T6, legacy) |
| 6 | Dragonite | 8/6 | Prankster: give your Dragons +2/+2. Improves by +2/+2 for good after you use a Mart item. | Fire-forged Evoker (T6) |

**Lines:** Gible → Gabite → Garchomp; Bagon → Shelgon → Salamence; Dratini → Dragonair → Dragonite; Deino → Zweilous → Hydreigon; Tyrunt → Tyrantrum. Noibat → Noivern is Flying's. The rest don't evolve. Zygarde is Dragon's legendary; there are no legendaries below Badge 5 (user).

**Types:** Dracovish Water/Dragon. The rest are Dragon only (rule 10 above), Apple Dragons included.

**Tokens** (rule 8 above; all Dragon, never in the Mart): the five **Apple Dragons**, legacy Tier 3, which Zygarde and Druddigon get. 3 of one make its Shiny (user, 2026-12-21), as 3 Zubat do.

| Token | Atk/HP | Text | Copied from |
|---|---|---|---|
| Hydrapple | 4/6 | Debut: your Mart items give an extra +1 HP for the rest of the game. | Black Chromadrake |
| Dipplin | 4/4 | Debut: get a random ₽2 Mart item. | Blue Chromadrake |
| Flapple | 5/3 | Debut: give your other Dragons +3/+1. | Bronze Chromadrake |
| Appletun | 3/5 | Debut: give your other Dragons +1/+3. | Green Chromadrake |
| Applin | 6/4 | Debut: your Mart items give an extra +1 Atk for the rest of the game. | Red Chromadrake |

**Rules** (user, 2026-12-21, and the engine's readings):
1. **Dragon Fang** is Dragon's only Mart item (Badge 4, ₽2): "Give your Pokémon +3/+2. Repeat for your Dragons. Repeat for your Pokémon with Stalwart." Leftovers left the game for it.
2. **Keeping combat gains** (Tyrunt, and Dragonair's neighbours): every stat and keyword it gains in combat stays for good, Prankster buffs included. Damage taken is not a loss of stats. A Shiny Tyrunt, or a Shiny Dragonair beside it, keeps twice what was gained; several sources don't add up, the largest counts. A Dragon gains from Dragonair while it is beside a living Dragonair. Dragon Ascent's copy keeps nothing: it is gone after combat and gives the original nothing (user). What it keeps carries through evolving. Lasting buffs that already reach the field for good (Silver Powder, Dark's, Alolan Rattata's, "permanently" effects) aren't kept twice.
3. **Bagon's Training** counts its Atk, however it got it. Reaching 6 Atk in combat gives Stalwart for the rest of that combat only, and the Training isn't done. Reaching 6 Atk out of combat completes it: Stalwart for good.
4. **Garchomp's Dragon Fang** is a Mart item used by the card: "your Mart items give an extra" (Reshiram, Gabite, Farfetch'd, Dunsparce, the Apple Dragons) applies to it, but it doesn't count as an item you used (Water's count, Noibat, Rabsca, Dragonite). **Dracozolt's Exp. Share** is the same: the extra applies, and it doesn't count.
5. **"Get a random Dragon"** (Zweilous, Tatsugiri) draws from the lobby's Dragons at your badge or lower, Reshiram, Noibat and Dracovish included. Never a token, never itself (Bug's rule 2). A Shiny gets 2.
6. **Apple Dragons** are random among the five. A Shiny Zygarde or Druddigon gets 2.
7. **Salamence** reacts to every Debut that triggers on your field, each repeat of Terapagos too: +3/+3 to your Dragons (+6/+6 on a Shiny). In the recruit phase, so for good.
8. **Dragonite** gives +2/+2, plus +2/+2 for each Mart item you've used from your hand while it was on your field (doubled on a Shiny). The count stays with the card.
9. **Tyrantrum** asks for a friendly Pokémon with a Charge and triggers it in the recruit phase, where what needs an enemy does nothing. **Druddigon's** Activate is ₽2, Tyrantrum's ₽1, each once a turn, again once it becomes Shiny.
10. **Deino** gives +1/+1 to your other Dragons when played (for good) and at the start of combat (that combat). **Shelgon** picks another friendly Dragon at random.
11. **Hydreigon** gets 2 random Mart items of the lobby at your badge or lower (4 on a Shiny).

## Steel (Mechs)

21 cards at 2-3-4-5-4-3 (user, 2026-12-23): the user chose the cards and the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms; where the Battlegrounds card is legacy, the original is the legacy one. Ferroseed (Badge 3, Grass/Steel, Technical Element) and Dhelmise (Badge 3, Dark/Steel, Prosthetic Hand) are two of the 21 and stay listed with Grass and Dark. Porygon (Normal) is Steel's support card, and Magearna its Badge 7 card. The builds are in [ai-plan.md](ai-plan.md), Steel.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Klang | 1/1 | Stalwart. Aftermath: summon a 1/1 Klink. | Cord Puller (T1) |
| 1 | Magnemite | 2/2 | Magnet Pull. Rest: gain +1 HP. | Lullabot (T1) |
| 2 | Durant | 3/4 | Has +4/+2 for each other Durant you've summoned this game, wherever this is. | Ancestral Automaton (T2) |
| 2 | Beldum | 2/4 | Magnet Pull. Stalwart. Taunt. | Annoy-o-Module (T2) |
| 2 | Tinkatink | 3/1 | Whenever you play or Magnet Pull a Steel Pokémon, give it +3/+1. | Mechagnome Interpreter (T2) |
| 3 | Magneton | 2/2 | Magnet Pull. Aftermath: summon a Durant. | Auto Assembler (T3) |
| 3 | Klefki | 3/3 | Magnet Pull. At the start of your turn, gain ₽1. | Accord-o-Tron (T3) |
| 4 | Varoom | 4/1 | Taunt. Stalwart. Aftermath: get a Metal Coat. | Divine Sparkbot (T4) |
| 4 | Tinkatuff | 4/4 | After a friendly Pokémon loses Stalwart, give your Pokémon +1/+1. Improves by +1/+1 for good after you Magnet Pull. | Hammer Hero (T4) |
| 4 | Orthworm | 3/4 | Debut: choose another friendly Steel Pokémon. Discover a Pokémon to Magnet Pull onto it. | Clunker Junker (T4) |
| 4 | Klinklang | 2/6 | Once you have room each combat, summon a Durant with this Pokémon's combat keywords. | Prototype Builder (T4) |
| 4 | Magnezone | 3/5 | Magnet Pull. Your Mart items give an extra +1/+1. | Enchanted Sentinel (T4) |
| 5 | Tinkaton | 5/5 | After you Magnet Pull, give your Pokémon +5/+5. | Junk Jouster (T5) |
| 5 | Revavroom | 6/5 | Aftermath: get a random Pokémon with Magnet Pull. | Scrap Scraper (T5) |
| 5 | Metang | 4/6 | Stalwart. Charge: get a random Pokémon with Magnet Pull. | Holo Rover (T5, legacy) |
| 5 | Zamazenta | 3/10 | Taunt. Whenever this is attacked, give another friendly Pokémon Stalwart. | Defense Mechanism (T5) |
| 6 | Metagross | 4/8 | Stalwart. Whenever you use an item on this, use Metal Coat. | Surging Sanctifier (T6) |
| 6 | Zacian | 6/6 | After a friendly Pokémon loses Stalwart, your Mart items give an extra +2 Atk for the rest of the game. | Light Generator (T6) |
| 6 | Registeel | 4/5 | Rest: give your Pokémon +4/+5 for each card merged onto them. | Utility Drone (T6, legacy) |

**Lines:** Klink (token) → Klang → Klinklang; Magnemite → Magneton → Magnezone; Beldum → Metang → Metagross; Tinkatink → Tinkatuff → Tinkaton; Varoom → Revavroom. The rest don't evolve. Zamazenta, Zacian and Registeel are Steel's legendaries; there are no legendaries below Badge 5.

**Types:** All are Steel only, the token included (rule 10 above): every original is only a Mech.

**Kept free:** the Pokémon that are part Ground or part Rock (Steelix, Excadrill, Aggron, Bastiodon, Probopass, Stakataka, Iron Treads) for the Ground type, and Melmetal for Badge 7 (user, 2026-12-23).

**Art:** Zacian and Zamazenta use the art of their Crowned forms, the only ones that are Steel.

**Token** (rule 8 above; Steel, never in the Mart): **Klink** 1/1 (Cord Puller's Microbot). 3 of them evolve into a Klang.

**Rules** (the engine's readings):
1. **Magnet Pull** works as in Grass rule 3. A card that names no types merges onto Steel Pokémon only.
2. **Durant** counts every Durant you summon this game: played from the hand, or summoned by an effect, in combat or on your turn. Each one has the bonus for all the others, on the field, in the hand and in the Mart, for good. Coming back with Sturdy isn't a summon, and one that evolved counts again when it is played. A Shiny has +8/+4 for each.
3. **Losing Stalwart** triggers Tinkatuff and Zacian once the attack's damage is done, once for each Pokémon that lost it, themselves included. A Pokémon that fainted in the same attack doesn't react and isn't buffed.
4. **Tinkatuff** gives +1/+1, plus +1/+1 for each Magnet Pull while it was on your field (doubled on a Shiny). The count stays with the card, as Golisopod's does. Battlegrounds doesn't print the step.
5. **Tinkatink** buffs what you play, but not itself. With Magnet Pull, the Pokémon it joins gets the +3/+1.
6. **Orthworm's** Discover offers the lobby's cards with Magnet Pull that can merge onto the chosen Pokémon, at your badge or lower, and it counts as your Magnet Pull. A Shiny Discovers 2. With no other Steel Pokémon, nothing happens.
7. **Klinklang** acts once each combat, the first time its field has room, as Luxio does. The Durant gets every combat keyword Klinklang has at that moment. A Shiny summons a Shiny Durant.
8. **"A random Pokémon with Magnet Pull"** (Revavroom, Metang) is one in the lobby at your badge or lower: Ferroseed and Dhelmise count.
9. **Zamazenta** reacts before the damage, to each attack on it, and picks a Pokémon without Stalwart. A Shiny picks 2.
10. **Metagross** counts the items you use on it from your hand, as Slither Wing does. **Its Metal Coat** gets your Mart items' extra stats, but doesn't count as an item you used, as Garchomp's Dragon Fang.
11. **Registeel** counts every card merged onto the Pokémon, by you or by Magearna, and the ones it kept through evolving.
12. **Porygon** summons plain copies, in the order they fainted, tokens included. A Shiny summons 4. Outside combat it does nothing.

## Psychic (Aberrations)

21 cards at 2-3-4-5-4-3 (user, 2026-12-23): the user chose the cards and the Pokémon. Stats and text copy the Battlegrounds card, in the game's terms, except for two of the user's changes: Farigiraf is a 4/3 (from 4/2), so that Girafarig can evolve into it, and Reuniclus is Badge 6 and a 6/11 at +5 Atk (from Tier 5, 4/9, +3). Discard cards for power, and wake your Emissary in combat. Normal's support card is Maushold; Mew is its Badge 7 card.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 1 | Ralts | 2/3 | Debut: give your Emissary +2/+1. | Joyous (T1) |
| 1 | Abra | 3/2 | Runaway: get a 1/1 Unown. | Zoatroid (T1) |
| 2 | Kirlia | 3/4 | Activate (₽0): discard a card to give your Emissary +2/+2. | Brain Rotter (T2) |
| 2 | Inkay | 2/1 | Aftermath: summon a 1/1 Unown, then give your Pokémon +1 Atk. | Underrot Spawn (T2) |
| 2 | Girafarig | 1/3 | Runaway: get 2 random Mart items. When you use one, discard the other. | Wandering Willbreaker (T2) |
| 3 | Elgyem | 2/2 | Activate (₽0): discard a card to get a random Mart item. | Abyssal Envoy (T3) |
| 3 | Veluza | 2/1 | Taunt. Sturdy. Aftermath: give your Emissary +2/+1. | Drifting Sacrifice (T3) |
| 3 | Sigilyph | 1/6 | Whenever you summon a Psychic Pokémon, give this and your Emissary +2/+1. | Erupting Eyestalk (T3) |
| 3 | Gothita | 5/1 | Sturdy. Activate (₽0): discard a card to give your left-most Psychic Pokémon Sturdy until your next turn. | Faceless Necromancer (T3) |
| 4 | Kadabra | 4/4 | Whenever you discard a card, give this and your Emissary +4/+4. | Cutthroat K'Thir (T4) |
| 4 | Farigiraf | 4/3 | Runaway: get 2 random Psychic Pokémon. When you play one, discard the other. | Faceless Operative (T4, 4/2) |
| 4 | Gothorita | 6/2 | Activate (₽0): discard a card to get a random Psychic Pokémon. | Mindbending Recruiter (T4) |
| 4 | Beheeyem | 4/6 | Charge: get a Solosis. | Sickly Ooze (T4) |
| 4 | Malamar | 6/4 | Aftermath: summon two 1/1 Unown and give them this Pokémon's Atk. | Underrot Infestor (T4) |
| 5 | Cosmog | 3/6 | Whenever you discard a card, give your Emissary +1/+1. Improves by +1/+1 each time, permanently. | Harbinger Aph'lass (T5) |
| 5 | Gardevoir | 3/9 | Whenever you discard a card, give your other Pokémon +4/+4. | Mindbender Ghur'sha (T5) |
| 5 | Duosion | 5/3 | Debut and Aftermath: get a Solosis. | Ominous Ooze (T5) |
| 5 | Alakazam | 4/8 | Activate (₽0): discard a card and its neighbours. Gain ₽1 for each. | Shambling Shadowfiend (T5) |
| 6 | Cosmoem | 5/11 | Retaliate (4): deal damage equal to this Pokémon's Atk to the enemy with the most HP. | Merciless Warden (T6) |
| 6 | Reuniclus | 6/11 | Whenever you summon a Psychic Pokémon, give it +5 Atk, and +5 more for each card you've discarded this game. | Tainted Tormentor (T5, 4/9), at Badge 6 (user) |
| 6 | Mewtwo | 10/10 | Whenever a card is added to your hand, give your Emissary +5/+5. | The Shadow of Doubt (T6) |

**Lines:** Ralts → Kirlia → Gardevoir; Abra → Kadabra → Alakazam; Gothita → Gothorita; Cosmog → Cosmoem; Duosion → Reuniclus; Inkay → Malamar; Elgyem → Beheeyem; Girafarig → Farigiraf. The rest don't evolve. Solosis is a token that can't be tripled, so it never becomes a Duosion. 3 Cosmoem make a Shiny, never a Solgaleo or Lunala. Cosmog, Cosmoem and Mewtwo are Psychic's legendaries; there are no legendaries below Badge 5.

**Types:** All are Psychic only, the tokens and the Emissaries included (rule 10 above), whatever their real types are.

**Kept free:** Deoxys and Jirachi for Badge 7, and the Pokémon that are part Ground or part Rock (Lunatone, Solrock, Claydol, Iron Boulder) for the Ground type.

**Tokens** (rule 8 above; Psychic, never in the Mart): **Unown** 1/1 (Tentacle). It doesn't evolve, so 3 of them make a Shiny Unown. **Solosis** 2/1 (Growing Ooze): "Teleport: give your Pokémon and Emissary +2/+1. Improve your future Solosis."

**The Emissary** (Battlegrounds' Deity; the name is the user's): a Pokémon that waits off the field. The lobby shares one random kind, and each player grows their own for the whole game. All three start at 1/1 (`src/core/deity.ts`). Each one's text opens with "Emissary (4): awakens after 4 of your Psychic Pokémon faint in a combat" (Necrozma: 3).

| Emissary | Awakens after | Text | Copied from |
|---|---|---|---|
| Solgaleo | 4 | After this awakens, give its stats split among your other Pokémon. | C'Thun |
| Lunala | 4 | Aftermath: summon your first 2 Psychic Pokémon that fainted this combat, with their full stats. | Y'Shaarj |
| Necrozma | 3 | Taunt. Aftermath: go back to sleep. This awakens again after 3 more of your Psychic Pokémon faint. | N'Zoth |

**Rules** (the engine's readings; the Emissary, discards and linked cards are rules 51–60 in [prototype.md](prototype.md)):
1. **Solosis** gives +2/+1, and +2/+1 more for each Solosis discarded before it this game. A Shiny (from Shiny Charm) doubles what it gives, but improves the later ones once.
2. **Gothita** gives Sturdy to the left-most Psychic Pokémon without it. A Shiny gives it to 2.
3. **Gothorita** and **Farigiraf** never give another of themselves, as Zweilous and Tatsugiri don't.
4. **Girafarig** and **Farigiraf**, Shiny: get 4, and once you use or play two of them, the others are discarded.
5. **Malamar** gives its Atk on top of the token's own 1. A Shiny summons four plain Unown, as a Shiny Inkay summons two.
6. **Reuniclus** counts every discard this game, before it arrived too. It doesn't buff itself. Neither does Sigilyph react to itself.
7. **Cosmoem** deals its damage without attacking. With several enemies at the most HP, it hits the left-most.

## Ground (its own design)

21 cards at 2-3-4-5-4-3, designed for the game instead of copied from a tribe (rule 12). It has three mechanics: **Excavate** counts down to a random Shiny, **Revive** turns a fossil into a Pokémon you can't get any other way, and **Clay** Pokémon count as every type. The plan, with the reasons and what was tried, is in git history at 140ed1e; what is still open is in [roadmap.md](roadmap.md), 0.11. There is one Ground item, Light Clay ([items.md](items.md)), and Normal's support card is Ursaluna. Its trainers are Rika and Hapu ([GDD.md](GDD.md) §4.1).

| Badge | Pokémon | Atk/HP | Text | Borrowed from |
|---|---|---|---|---|
| 1 | Diglett | 2/3 | After you Excavate or get a fossil, gain +1/+1. | – |
| 1 | Baltoy | 2/2 | Debut: give a friendly Pokémon of each type +1/+1. | Menagerie Mug (T2) |
| 2 | Drilbur | 3/2 | Debut: Excavate. | Bilgewater Breakout (T2) |
| 2 | Dome Fossil | 0/0 | Revive (1): Kabuto. | – |
| 2 | Cubone | 3/3 | Debut: if you're reviving a fossil, Excavate. | – |
| 3 | Dugtrio | 6/3 | Aftermath: Excavate. | Locked-up Mutineer (T3) |
| 3 | Onix | 2/4 | Debut: get a random fossil. | – |
| 3 | Golett | 3/3 | Taunt. Aftermath: give a friendly Pokémon of each type +2/+2 permanently. | Motley Phalanx (T4, legacy) |
| 3 | Skull Fossil | 0/0 | Revive (1): Cranidos. | – |
| 4 | Claydol | 5/7 | Rest: give a friendly Pokémon of each type +2/+2. Improves by +1/+1 each time, permanently. | Eclectic Musician (T5) |
| 4 | Marowak | 6/7 | After you revive a fossil, Excavate. | – |
| 4 | Lunatone | 5/6 | Activate (₽0): your fossils revive 1 turn sooner. | – |
| 4 | Solrock | 5/6 | Rest: give your Pokémon +2/+2. Shiny ones get +6/+6 instead. | Yorik Smite (T5, legacy) |
| 4 | Armor Fossil | 0/0 | Revive (1): Shieldon. | – |
| 5 | Excadrill | 7/5 | After you spend ₽5, Excavate. | Enterprising Escapee (T5, legacy) |
| 5 | Golurk | 5/6 | Whenever you use a Mart item, give a friendly Pokémon of each type +2/+2. | Nalaa the Redeemer (T5, legacy) |
| 5 | Relicanth | 6/9 | Rest: get a random fossil. After you revive a fossil, give your Pokémon +7/+7. | – |
| 5 | Old Amber | 0/0 | Revive (2): Aerodactyl. | – |
| 6 | Groudon | 10/10 | Your Excavation Sites give you an extra Shiny Pokémon. After you get a Shiny Pokémon, give your Pokémon +6/+6. | – |
| 6 | Steelix | 8/8 | After you Discover a card, give your other Ground Pokémon +2/+2. Improves by +2/+2 for each Shiny Pokémon you've played this game. | Hooktusk, Master Marauder (T6), at +2/+2 a Shiny (user, 2026-12-24) |
| 6 | Runerigus | 10/10 | Whenever you use an item on this, use Light Clay. | Gatekeeper Amalgam (T6) |

**Lines:** Diglett → Dugtrio; Baltoy → Claydol; Drilbur → Excadrill; Cubone → Marowak; Onix → Steelix; Golett → Golurk; Kabuto → Kabutops; Cranidos → Rampardos; Shieldon → Bastiodon. The rest don't evolve.

**Types:** Baltoy Clay, Golett Clay, Claydol Clay, Golurk Clay, Runerigus Clay, Paldean Wooper Clay. The rest are Ground only, whatever their real types are. Rock counts as Ground.

**Token:** the **Paldean Wooper** Rika starts with (2/2, Toxic, Clay; Battlegrounds' Amalgam). It is never in the Mart and doesn't evolve ([GDD.md](GDD.md) §4.1).

**The Fossil Pokémon** (in `scripts/build-data.ts` with the tokens; Ground, never in the Mart, the pool, a Discover or an Excavation Site). Each fossil revives into the first of its line:

| Pokémon | Badge | Atk/HP | Text | From |
|---|---|---|---|---|
| Kabuto | 2 | 4/5 | Charge: gain +2/+1 permanently. | Dome Fossil |
| Kabutops | 4 | 10/10 | Double Hit. Charge: give your Pokémon +3/+3 permanently. | 3 Kabuto |
| Cranidos | 3 | 7/4 | Debut: give a friendly Pokémon +4 Atk. | Skull Fossil |
| Rampardos | 5 | 24/12 | Moxie: give your Pokémon +6 Atk permanently. | 3 Cranidos |
| Shieldon | 4 | 5/14 | Taunt. Resilient. | Armor Fossil |
| Bastiodon | 6 | 12/30 | Taunt. Resilient. Whenever this is attacked, give your other Pokémon +3/+3 permanently. | 3 Shieldon |
| Aerodactyl | 5 | 10/8 | Stalwart. Prankster: attack immediately. Has +5/+5 for each fossil you've revived this game. | Old Amber |

**Rules** (the engine's readings):
1. **Excavate** gets you an Excavation Site, or brings yours a turn closer. With no Site and a full bench it does nothing, and nothing that reacts to it triggers. A Shiny brings it 2 turns closer, but its first Site is an ordinary one.
2. **An Excavation Site** takes a bench slot for 5 turns, and can't be played or discarded. At 0 it opens at once in its own slot. **Each Shiny it gives brings a Present** (user, 2026-12-24), for one badge above yours, as a triple does: Groudon's extra one too. On a full bench the Present waits for room. One that a fight brings to 0 opens at the start of your next turn, and an Excavate after that in the same fight starts a new one. You have one Site at most. **The Shiny** is of any type in the lobby, Normal included, at your badge or lower, but never a fossil, a Fossil Pokémon or Minior. It is made fresh: it takes no copy from the pool, and selling it returns none.
3. **A fossil** starts to revive however you got it, with a full bench too. Another copy brings it a turn closer. At 0 its Pokémon comes at once; with a full bench it waits, and a copy you get meanwhile starts a new one. Different fossils revive side by side. A fossil never takes a bench slot. Buying one is a normal buy, and its Pokémon stands for every copy that went into it, which go back to the pool when it is sold.
4. **What a fossil was given in the Mart** goes to its Pokémon, except stats that end next turn (a TM's).
5. **"After you revive a fossil"** happens when its Pokémon reaches the bench. An Aerodactyl counts its own fossil.
6. **Clay** works as if the card had all 12 types and Normal, so whatever finds or buffs a type reaches it too. For your most common type, it adds one to each type in the lobby and to Normal.
7. **"A friendly Pokémon of each type"** picks as Light Clay does.
8. **Groudon** hears of a Shiny that reaches your bench, however it came (a Minior you buy too), and of one of yours that turns Shiny. Each Groudon on the field adds a Shiny to a Site that opens, while the bench has room.
9. **Runerigus** hears only of Mart items used on it, not of TMs and Gems. Its Light Clay isn't an item you used.
10. **Cranidos** gives its Atk to another Pokémon, never to itself.
11. **Steelix** counts every Shiny you played from your bench this game, before you had it too, and a Shiny Steelix itself. A Shiny merged with Magnet Pull counts, as it is played. One that turns Shiny on the field doesn't, nor one that is summoned. A Site's Shiny counts once you play it. Every Discover triggers it, whatever offers it: a Present, an item, a Pokémon or a trainer. A Shiny Steelix gives double, the improvement included.

## Badge 7 (Mythicals)

**The top tier, never in the Mart** (user, 2026-12-21). One card per type, and two for Normal (Arceus, user, 2026-12-24). Each copies one of its tribe's Battlegrounds Tier 7 cards, at the same stats. They have no copies in the shared pool, so the Mart, rerolls, Discovers, Presents and "get a random Pokémon" never give one. **How one gets into a game:** Geeta's Champion Assessment ([GDD.md](GDD.md) §4.1), then copies of it (Escape Rope, Nemona's Copycat, Lyra, Rosa, Sada, Zinnia). The Pokédex shows them, but they can't be marked in a build.

| Badge | Pokémon | Atk/HP | Text | Copied from |
|---|---|---|---|---|
| 7 | Victini | 12/12 | Debut and Aftermath: Mart Pokémon have +12/+12 for the rest of the game. | Champion of Sargeras (T7) |
| 7 | Manaphy | 4/5 | TM: Heart Swap. | Sea Witch Zar'jira (T7, legacy) |
| 7 | Shaymin | 4/8 | Taunt. After you sell a Grass Pokémon, gain its Atk and HP. | Arcane Behemoth (T7, legacy) |
| 7 | Keldeo | 13/17 | Charge: summon a Falinks with this Pokémon's Atk and HP. It attacks the target first. | Jailbird Juggernaut (T7) |
| 7 | Pecharunt | 16/4 | Prankster: knock out the Pokémon to its left. Aftermath: summon an exact copy of it (not of a Pecharunt). | Stitched Salvager (T7) |
| 7 | Lugia | 9/9 | Debut: make a friendly Pokémon of Badge 6 or lower Shiny. | Captain Sanders (T7) |
| 7 | Zeraora | 17/23 | Rest: give this Pokémon's Atk and HP to the left-most Pokémon in your hand. | Futurefin (T7) |
| 7 | Genesect | 15/30 | After you summon another Pokémon in combat, give it double this Pokémon's maximum Atk and HP (3 times per combat). | Stalwart Kodo (T7) |
| 7 | Rayquaza | 11/11 | Charge: deal damage equal to this Pokémon's Atk to the target and a Pokémon next to it. | Obsidian Ravager (T7) |
| 7 | Meloetta | 6/6 | Debut, Aftermath and Charge: get a random Badge 6 Pokémon. | Highkeeper Ra (T7) |
| 7 | Magearna | 5/10 | Whenever you Magnet Pull onto another Pokémon, it Magnet Pulls onto this one too. | Polarizing Beatboxer (T7) |
| 7 | Mew | 10/13 | Whenever you use a Mart item, give your Pokémon and Emissary +3/+3. | Sha of Fear (T7) |
| 7 | Diancie | 8/8 | Charge: give a friendly Pokémon of each type +8/+8 permanently. Improves by +8/+8 each time, permanently. | The Last One Standing (T7) |
| 7 | Arceus | 3/9 | Your Debut and Aftermath effects trigger twice. | Moira Bronzebeard (T7, legacy) |

| TM | From | Text |
|---|---|---|
| Heart Swap | Manaphy | Choose a Pokémon in the Mart and get a copy of it. |

**Types:** Victini Fire, Manaphy Water, Shaymin Grass, Keldeo Fighting, Pecharunt Dark, Lugia Flying, Zeraora Electric, Genesect Bug, Rayquaza Dragon, Meloetta Normal, Magearna Steel, Mew Psychic, Diancie Clay, Arceus Normal. The rest of their real types are left out, as rule 10 does. Lugia and Rayquaza are Legendaries: no Mythical is Flying or a Dragon. Shaymin, Pecharunt, Zeraora and Genesect moved up from the Mart, where Tapu Bulu, Spectrier, Tapu Koko and Slither Wing took their slots.

**Token:** the **Falinks** Keldeo summons is a plain Fighting token, as Mienfoo is, and a Fighting Pokémon that never evolves (user, 2026-12-21; Battlegrounds calls it a Golem), never in the Mart. Its stats are set by Keldeo's.

**Rules** (user, 2026-12-21, and the engine's readings):
1. **No pool copies.** A copy of a Badge 7 card is made fresh: it takes no card from the pool, and selling it returns none. Nemona's Copycat offers them too.
2. **Shiny:** 3 copies triple into a Shiny like any card. Its Present is still Badge 6. A Shiny does what its original's golden card does: Victini +24/+24; Heart Swap 2 copies; Shaymin double; Keldeo's Falinks double; Pecharunt both neighbours; Lugia two Pokémon; Zeraora double; Genesect triple; Rayquaza both neighbours; Meloetta 2 Pokémon; Magearna twice; Mew +6/+6; Arceus three times.
3. **Rare Candy** and Serena's Upgrades, People! don't work on a Badge 7 Pokémon (they would make it Badge 6). Shiny Charm stays at Badge 4 or lower.
4. **Lugia** picks a friendly Pokémon of Badge 6 or lower that isn't Shiny yet, so never a Badge 7. With none, nothing happens.
5. **Heart Swap** is used on a Mart Pokémon only. The copy is the card as printed, from the pool if it has one. It does nothing on a Manaphy.
6. **Keldeo's Falinks** attacks the target Keldeo picked, before Keldeo does. If that target has already fainted, the Falinks doesn't attack.
7. **Pecharunt** knocks out the Pokémon to its left whatever protects it (Stalwart, Sturdy still brings it back), and its Aftermath triggers. The copy is exact: the stats and keywords it had then.
8. **Genesect** counts summons in combat only, the Pokémon summoned from the hand too, and not itself. "Maximum" is its Atk and its full HP.
9. **Magearna** gains the merged card's Atk, HP, keywords and text, not its Gems. It counts as a card merged onto Magearna, but not as another Magnet Pull of yours. A card merged onto Magearna itself doesn't count.
10. **Arceus** sets how often Debuts and Aftermaths trigger, so it doesn't stack with Terapagos or another Arceus: both say "twice", and it is still twice (user, 2026-12-24). A Shiny of either makes it 3 times. Ditto says "an extra time", so beside it Aftermaths trigger 3 times. As with Ditto, its own faint ends it, so an Aftermath that triggers after that isn't repeated.
