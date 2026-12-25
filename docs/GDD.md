# Game Design Document — Pokémon Auto Battler (working title)

> **Status:** current as of 0.11.0, released 2026-12-24.
> **0.2 rebase (2026-12-18):** [types-bg.md](types-bg.md) is newer than this file wherever they disagree. The cards, items ([items.md](items.md)) and keywords come from types-bg.md; and money is Pokédollars (₽).
> **Nature:** Strictly fan-made, non-commercial. Pokémon and all related names, sprites and marks belong to Nintendo / Game Freak / The Pokémon Company. No monetization of any kind.

---

## 1. Overview

A single-player, browser-based auto battler modeled on *Hearthstone Battlegrounds*. The player recruits Pokémon from a shop, arranges them on a board and watches automated combat against seven AI trainers. The last trainer standing wins.

| Pillar | Meaning |
|---|---|
| **Familiar loop, Pokémon soul** | The Battlegrounds structure with Pokémon systems (types, evolution, Shinies, Abilities) layered on top. |
| **Evolution is the payoff** | Collecting copies to evolve is the core long-term goal of every run. |
| **Readable chaos** | Combat is automatic but always explainable: triggers and keyword Abilities are shown clearly. |

### 1.1 Platform & scope
- **Platform:** Web (desktop, and phones in landscape). No backend.
- **Mode:** 1 human + 7 AI opponents.
- **Art:** Official sprites loaded from PokeAPI's sprite repository, shown in a custom card frame. Shiny sprites are used for Shiny forms.
- **Roster:** Mart Pokémon in full evolution lines, plus tokens and Badge 7 (the counts are in the README), hand-picked from all generations so every type and badge tier has enough depth. Types are in §6.2.

---

## 2. Core Loop

```
Choose Trainer (1 of 4)
  └─► Recruit Phase (timed) ─► Combat Phase (auto) ─► Damage ─► repeat
                                                     until 1 trainer remains
```

1. **Recruit phase:** spend Pokédollars (₽) to buy Pokémon and items, sell, reroll, freeze, earn badges (upgrade the shop tier) and arrange the board.
2. **Combat phase:** your board fights one opponent's board automatically.
3. **Damage:** the loser takes damage to their HP. A trainer at 0 HP is eliminated.

---

## 3. Lobby, Health & Economy

| Parameter | Value |
|---|---|
| Players | 8 (1 human, 7 AI) |
| Starting HP | 30 (+ trainer-specific armor) |
| Board slots | 7 |
| Hand size | 10 |
| Money per turn | 3 on turn 1, +1 per turn, **cap 12** (reached on turn 10) |
| Hard mode (optional, off by default) | From turn 5 the AI trainers' money grows by 2 per turn: 8 on turn 5, **cap 24** (reached on turn 13). Yours doesn't change |
| Pokémon buy / sell | ₽3 / ₽1 |
| Reroll | ₽1 |
| Freeze | Free; keeps the current shop for the next turn |
| Recruit timer | Grows with turn number (draft: 45s on turn 1, +5s per turn, max 90s). Optional: a title-screen switch turns it off |
| Target game length | 14–18 turns |

### 3.1 Gym Badges (shop tiers)
Earning a badge raises the shop tier. Each badge's cost **drops by 1 every turn** you don't buy it (minimum 0), and resets after a purchase, as in BG.

| Badge | Base cost | Shop Pokémon slots | Copies of each Pokémon in pool |
|---|---|---|---|
| 1 | — (start) | 3 | 15 |
| 2 | 5 | 4 | 15 |
| 3 | 7 | 4 | 13 |
| 4 | 8 | 5 | 11 |
| 5 | 9 | 5 | 9 |
| 6 | 10 | 6 | 7 |

- The shop also shows **1 item slot**, which becomes **2 item slots from Badge 5** (see §7).
- **Badge 6 (the top badge):** mostly Legendaries and Mythicals, plus a few finals such as Electivire and Ampharos. Legendary Shinies can happen but should be rare (7 copies each).
- **Badges 4–5:** where most final stages sit.
- **Badge 7 (cards only):** one Mythical per type (Normal has two), never in the Mart or the pool, so players still earn up to Badge 6. Geeta's skill brings one in (§4.1), and effects that copy a Pokémon can copy it ([types-bg.md](types-bg.md), Badge 7; [badge7-plan.md](badge7-plan.md)).

### 3.2 The shared pool
- The whole lobby draws from one shared pool. Buying removes a copy; selling, or being eliminated, returns copies.
- An evolved Pokémon returns **all the copies consumed to make it** when it is sold or its owner is eliminated.

### 3.3 Type rotation
- Each lobby has **5 types, plus Normal**, which is always in. They are drawn at random from the types built so far: Fire, Water, Grass, Fighting, Dark, Flying, Electric, Bug, Dragon, Steel, Psychic and Ground, so a lobby has 5 of those 12 (Electric since 0.5, Bug since 0.6, Dragon since 0.7, Steel since 0.9, Psychic since 0.10, Ground since 0.11).
- Cards with two types appear with either of them: Reshiram (Fire/Dragon), Noibat (Flying/Dragon) and Dracovish (Water/Dragon) with Dragon, and Ferroseed (Grass/Steel) and Dhelmise (Dark/Steel) with Steel.
- A Pokémon is in the pool if **any of its types** is active, or it is Normal (user, 2026-12-19). Most cards have one type, so this rarely matters: Yveltal (Dark/Flying) and Scovillain (Grass/Fire) appear with either of theirs. A card that is gated on a type being in the lobby (Squawkabilly with Flying, Audino with Electric, Porygon with Steel) still needs it.
- Pokémon outside the pool can still appear through specific card or trainer effects (not Discovers, see §7).

---

## 4. Trainers (Heroes)

- At game start, choose **1 of 4** random trainers. Each trainer is played by one player only: you choose first, then the bots pick from the rest.
- **Trainers in play:** 2 for each type built so far, plus the neutral ones (the count is in the README). Each new type brings 2 trainers, and each release 3 new neutral ones (user, 2026-12-20). With 8 players choosing from 4 each, offers overlap between players.
- **Skill mix:** mostly active, then passive, and a few start-of-game (listed in §4.1, Mix). Type trainers buff or find their type.
- Each trainer has one **skill**:
  - **Active:** costs money and can be used once per turn (e.g. *Cynthia — Amulet Coin*).
  - **Passive:** always on (e.g. *Skyla — Skyliner*).
  - **Start-of-game:** an effect that starts with the game and may carry on after it (e.g. *Sonia — Lucky Egg*).
- Gym Leaders, Elite Four members and Champions tend to lean into their signature type. Rivals and others are type-neutral.
- Trainers have different starting **armor** as a balance lever (stronger skill, less armor).
- A trainer whose skill favors a type that isn't in the rotation is **rerolled out** of the selection.

### 4.1 Trainer skills (draft)

**Theme:** female trainers from across the regions. Skills are listed by trainer. Armor is a balance lever on top of 30 HP. Numbers are first-pass values for playtesting.

| Slot | Kind | Skill | Effect | Armor |
|---|---|---|---|---|
| **Flannery** (Fire) | Passive | *Flame Charge* | After your Pokémon deal 150 damage, at the start of each turn, get 2 random Fire Pokémon (at your current badge or lower). | 15 |
| **Mela** (Fire) | Active · 2g | *Starfire* | Take a card from the Mart. Recoil 2. | 20 |
| **Nessa** (Water) | Active · 1g | *Nessa's Ambitions* | Opens once your field has 30 total Atk, and stays open: Discover a Water Pokémon. | 12 |
| **Lana** (Water) | Passive | *Lana's Aid* | At the start of each turn, get a random TM (from a Pokémon at your badge or lower). | 16 |
| **Erika** (Grass) | Passive | *Overgrowth* | After every 3 Grass Pokémon you play, your next badge costs ₽3 less. | 15 |
| **Gardenia** (Grass) | Passive | *Solar Power* | Every time you buy 10 cards (Pokémon and items), get an Ogerpon. | 13 |
| **Sabrina** (Psychic) | Active · 1g | *Future Sight* | Discard a card, then get a random Psychic Pokémon from the pool (at your current badge or lower). | 10 |
| **Olympia** (Psychic) | Active · 2g | *Twist of Fate* | Get 2 random Pokémon (at your badge or lower). When you play one, discard the other. | 8 |
| **Maylene** (Fighting) | Active · 1g | *Bulk Up* | Get 2 Gems. Twice per turn. | 18 |
| **Bea** (Fighting) | Active · 1g | *Crossroads* | Opens at Badge 4: Discover a Fighting Pokémon (at your badge or lower). | 10 |
| **Karen** (Dark) | Active · 0g | *Revival Blessing* | Give a friendly Pokémon Sturdy until your next turn. | 14 |
| **Agatha** (Dark) | Active · 1g | *Unnatural Selection* | Opens at Badge 2: knock out a friendly Dark Pokémon to get a random Dark Pokémon (at your badge or lower). | 10 |
| **Rika** (Ground) | Start-of-game | *Muddy Partner* | Start the game with a 2/2 Paldean Wooper with Toxic that counts as every type. | 16 |
| **Hapu** (Ground) | Active · 2g | *Grand Trial* | Discover a Pokémon of one type (at your badge or lower). The type changes each turn. | 14 |
| **Skyla** (Flying) | Passive | *Skyliner* | After you buy a Flying Pokémon, gain ₽1. | 14 |
| **Kahili** (Flying) | Active · 2g | *On Target* | Opens on turn 3: get a random Feather. | 11 |
| **Elesa** (Electric) | Passive | *Highway Star* | After you sell 5 Pokémon (sales made by items count too), get a random Electric Pokémon (at your current badge or lower). (5 left!) | 12 |
| **Iono** (Electric) | Active · 0g | *Electric Streamer* | Opens on turn 4: choose a Pokémon in the Mart, then Discover an Electric Pokémon to replace it. | 15 |
| **Viola** (Bug) | Passive | *Capture the Moment* | Pokémon you summon in combat get +1/+2 and Taunt. | 18 |
| **Katy** (Bug) | Passive | *Secret Ingredient* | Prankster: your Pokémon with the lowest Atk gets "Aftermath: give your other Pokémon this Pokémon's Atk and HP." | 15 |
| **Nemona** (Neutral, rival) | Active · 1g | *Copycat* | Replace your Mart with plain copies of Pokémon from your last opponent's field, whatever their badge (no Shiny or Mega forms). It fills as many slots as it can, and the items in the Mart are gone. | 17 |
| **Cynthia** (Neutral, champion) | Active · 3g | *Amulet Coin* | Gain 1 maximum ₽. It arrives empty, so it can't be spent until next turn. | 17 |
| **Dawn** (Neutral) | Start-of-game | *Grand Festival* | Skip your first turn. At the start of the game, Discover a Badge 6, a Badge 4 and a Badge 2 Pokémon; each one arrives when you earn its badge. | 14 |
| **Taunie** (Neutral) | Start-of-game | *Fashionably Late* | Skip your first two turns, then Discover a Badge 3 and a Badge 4 Pokémon. | 13 |
| **Briar** (Neutral) | Active · 1g | *Educated Guess* | Guess who wins one of the coming fights between two other players. If you're right, get 3 Pearls. | 14 |
| **Sada** (Neutral, professor) | Active · 2g | *Paradox Rift* | Opens on turn 3: Discover a plain copy of one of your Pokémon that fainted last combat. | 8 |
| **Gloria** (Neutral, champion) | Passive | *Champion Time* | After your Pokémon attack 14 times, the first Pokémon you buy each turn is free. | 16 |
| **Zinnia** (Neutral) | Passive | *Dragon Ascent* | From turn 7: once your field has room in each combat, summon a copy of your Pokémon with the most HP. | 10 |
| **Lusamine** (Neutral) | Passive | *Paradise Reserve* | After you sell a Pokémon (sales made by items count too), gain ₽1 next turn. | 5 |
| **Sonia** (Neutral, professor) | Start-of-game | *Lucky Egg* | At game start, Discover a Badge 1 Pokémon from your rotation that starts a three-stage line (a stage 1 with a stage 3). On turn 1 and every odd turn, get a copy of it, Boxed until the next turn. | 15 |
| **Ariana** (Neutral) | Active · 11g | *Rocket Rouse* | Take every card from the Mart. Each turn, your next Rocket Rouse costs ₽1 less. | 16 |
| **Rosa** (Neutral) | Passive | *Encouragement* | At the end of every 3 turns, get a plain copy of the leftmost card on your bench. (3 turns left!) | 15 |
| **Gwynn** (Neutral) | Active · 0g | *Unveil Secrets* | Refresh the Mart with Mart items. | 14 |
| **Emma** (Neutral) | Active · 0g | *Solve the Case* | Once per game, make a friendly Pokémon Shiny. | 10 |
| **Roxie** (Neutral) | Passive | *Ramping Up* | After you earn a badge, gain ₽2. | 6 |
| **Canari** (Neutral) | Passive | *Follower Reward* | After you buy 20 badges' worth of cards (Pokémon and items), get a Present. (20 left!) | 12 |
| **Iris** (Dragon) | Active · 1g | *Fighting Spirit* | Opens at Badge 4: Discover a Dragon (at your badge or lower). | 10 |
| **Clair** (Dragon) | Passive | *Rising Current* | Whenever the Mart is refreshed, it offers an extra Dragon. | 17 |
| **Lyra** (Neutral) | Active · 0g | *How It's Done* | Once per game, summon an exact copy of a friendly Pokémon. | 12 |
| **Serena** (Neutral) | Active · 1g | *Upgrades, People!* | Choose a Pokémon in the Mart, then Discover a Pokémon one badge higher to replace it. | 16 |
| **Drasna** (Neutral) | Active · 0g | *At That Age* | Opens on turn 3: trigger a friendly Pokémon's Debut. | 10 |
| **Geeta** (Neutral, champion) | Start-of-game | *Champion Assessment* | At the start of the game, Discover a Badge 7 Pokémon to get after you spend ₽60. (60 left!) | 15 |
| **Poppy** (Steel) | Active · 1g | *Tinker Time* | Opens at Badge 4: Discover a Pokémon with Magnet Pull (at your badge or lower). | 15 |
| **Jasmine** (Steel) | Active · 0g | *Steel-Clad Defense* | Choose a Secret to set. | 12 |
| **Penny** (Neutral) | Passive | *System Hack* | After the Mart is refreshed, give a random Pokémon in it a random combat keyword, twice. | 14 |
| **Perrin** (Neutral) | Active · 0g | *Retake* | Remove a friendly Pokémon, then Discover one a badge lower. | 14 |
| **Mallow** (Neutral) | Active · 0g | *Mallow's Kitchen* | Throw a Pokémon from the Mart into your pot. After 3, Discover a Pokémon of their types (at your badge or lower). (3 left!) | 8 |
| **Hilda** (Neutral) | Passive | *Triple Battle* | Prankster: your left-most and right-most Pokémon get +2/+1 and attack immediately. | 18 |
| **Whitney** (Neutral) | Passive | *Goldenrod Bargain* | Once per turn, after you buy 3 Pokémon, get a plain copy of one of them. (3 left!) | 16 |
| **Acerola** (Neutral) | Active · 0g | *Premonition* | Opens on turn 2: look at 2 Pokémon. Guess which one your next opponent had last combat to get a Pearl. | 12 |
| **Marnie** (Neutral) | Active · 0g | *Hangry Mode* | Sell a friendly Pokémon. Give its Atk and HP to a random other one. | 20 |
| **Candice** (Neutral) | Passive | *Snow Day* | Pokémon cost ₽2. The Mart offers one fewer Pokémon, and freezes at the end of each turn. | 10 |
| **Lillie** (Neutral) | Active · 0g | *Lillie's Determination* | Once per game, gain ₽2. This grows by ₽1 each turn. | 14 |

**Design notes:**
- **Mix:** 29 active (Mela, Nessa, Sabrina, Olympia, Iono, Maylene, Bea, Karen, Agatha, Kahili, Iris, Nemona, Cynthia, Briar, Sada, Ariana, Gwynn, Emma, Lyra, Serena, Drasna, Poppy, Jasmine, Perrin, Mallow, Acerola, Hapu, Marnie, Lillie), 19 passive (Flannery, Lana, Erika, Gardenia, Elesa, Viola, Katy, Skyla, Clair, Gloria, Zinnia, Lusamine, Rosa, Roxie, Canari, Penny, Hilda, Whitney, Candice), 5 start-of-game (Dawn, Taunie, Sonia, Geeta, Rika).
- **0.4 target (user, 2026-12-18):** 2 trainers for each MVP type (Fire, Water, Grass, Fighting, Dark) and about 10 neutral ones, which also cover Normal: about 20 in all (neutral count raised from 4 by the user). Skills are remade from Battlegrounds hero powers, one type at a time.
- **Fire (done):** Flannery copies Lord Jaraxxus (Bloodfury, which opens Nether Portal). Damage counts every hit her Pokémon deal in combat, effect damage included, across the whole game. Mela's Starfire copies Lich Baz'hial's Graveyard Shift: she takes any Mart card, a Pokémon with what was used on it or an item, and it isn't a buy.
- **Water (done):** Nessa's Ambitions copies Queen Azshara (Azshara's Ambition opening Naga Conquest): the goal counts the Atk on your field during your turn. Lana's Aid copies Lady Vashj (Relics of the Deep). Water trainers are about TMs, not Mart items.
- **Grass (done):** Erika's Overgrowth copies Chenvaala's Avalanche (the discount comes off the next badge, and does nothing at Badge 6). Gardenia's Solar Power gets the Grass copy of Elemental of Surprise, Ogerpon, for every 10 cards bought, with no limit per game (user, 2026-12-18); Mart buys count, cards gained any other way don't.
- **Fighting (done):** Maylene's Bulk Up copies Death Speaker Blackthorn's Bloodbound (Gems for Blood Gems). Bea's Crossroads is the user's: first a Choose One Discover (only 4 such Pokémon exist), then **(user, 2026-12-18) Discover a Fighting Pokémon, opening at Badge 4**. Since it costs ₽1 (user, 2026-12-19; it was ₽3), it matches Alexstrasza's Queen of Dragons.
- **Dark (done):** Karen's Revival Blessing copies The Lich King's Reborn Rites. Agatha's Unnatural Selection copies The Jailer's Rune of Damnation; the knock-out is outside combat, so Aftermath triggers and Absol gives its +6. **Sturdy works in the Mart phase too** (user, 2026-12-18; Battlegrounds' Reborn does, since minions can be destroyed in the shop phase): a Pokémon with Sturdy knocked out on your turn comes back after its Aftermath, as in combat, with its Atk and 1 HP and without Sturdy. If what it summoned filled the field, it doesn't come back (user, 2026-12-19).
- **Electric (done; user, 2026-12-20):** Elesa's Highway Star copies Fungalmancer Flurgl's Gone Fishing: every 5th Pokémon you sell (sold from the field, by Baton Pass and other item sales too, as for Lusamine) gets you a random Electric Pokémon at your badge or lower. Iono's Electric Streamer is the user's: opens on turn 4, ₽0, once per turn; you choose a Pokémon in the Mart, then Discover an Electric Pokémon, which takes its slot (the Pokémon it replaces goes back to the pool). It replaces *Volt Switch*. Both need Electric in the lobby. Elesa's "(5 left!)" is the Battlegrounds wording: in a game it counts down the sales left (for you, and for a player you look at), and with no game (the trainer choice, the Pokédex) it is left off.
- **Bug (done; user, 2026-12-20):** both need Bug in the lobby. Viola's Capture the Moment copies Greybough (Sprout It Out!): every Pokémon summoned in combat, of any type, tokens and summons from the hand alike, gets +1/+2 and Taunt as it arrives, before the field's summon triggers (Heracross, Golisopod), so Heracross doubles her +1 Atk too. A Pokémon coming back with Sturdy isn't summoned. Katy's Secret Ingredient copies Tamsin Roame (Fragrant Phylactery): it triggers before every other Prankster (docs/prototype.md, rule 7) and picks the Pokémon with the lowest Atk, of any type, the left-most on a tie. The Aftermath lasts that combat. What it gives is read when it triggers: the Pokémon's current Atk and HP, its HP never below 0, so a knocked-out one gives only its Atk, and one Ninjask or Accelgor triggers while it lives gives its HP too. It gives the stats for that combat, to the living Pokémon other than itself. Ditto repeats it. A Pokémon that comes back with Sturdy loses it.
- **Flying (done; user, 2026-12-19):** Skyla's Skyliner copies Cap'n Hoggarr (I'm the Cap'n Now). Any Pokémon with Flying as one of its types counts, and only buying it: one you are given, or that an effect takes from the Mart, doesn't. The ₽1 is a gain, so it sets off Tornadus and Drifblim. Kahili's On Target is the user's: a Feather is Battlegrounds' Bounty.
- **Neutral (user, 2026-12-18):** Dawn copies Ambassador Faelin (Expedition Plans), Taunie A. F. Kay (Procrastinate), Briar Lord Barov (Friendly Wager; the Pearl is the Tavern Coin), Sada Sylvanas Windrunner (Reclaimed Souls), Gloria Aranna Starseeker (Demon Hunter Training), Zinnia Vanndar Stormpike (Stormpike Strength) and Lusamine Trade Prince Gallywix (Smart Savings). **Skipping a turn** means no buying or anything else: straight to combat. Sonia's Lucky Egg and Cynthia's Amulet Coin are kept.
- **Neutral, 0.5 (user, 2026-12-20; every release adds 3):** each copies a Battlegrounds hero power and has that hero's armor.
  - **Ariana** copies Heistbaron Togwaggle (The Perfect Crime). It costs ₽11 on turn 1 and ₽1 less each turn (never below ₽0); using it starts the price over, so it is ₽10 the turn after. She takes Pokémon with what was used on them, then items, left to right, until the bench is full; the rest stay in the Mart. Like Starfire, it isn't a buy.
  - **Rosa** copies Rock Master Voone (Upbeat Harmony): at the end of turns 3, 6, 9 and so on, before Rest. Any card counts: a Pokémon (its copy is plain, never Shiny), an item, a Gem or a Present. A Boxed Pokémon is passed over, and TMs are already gone by then. With an empty or full bench nothing comes, and the count starts again.
  - **Gwynn** copies Time Twister Chromie (Mana Per Minute): once a turn, every Mart slot becomes a random Mart item of your badge or lower, as with Itemfinder. Like Itemfinder, it isn't a reroll.
  - With Ability Capsule, Ariana's price and Rosa's count start on the turn you get the skill.
- **Neutral, 0.6 (user, 2026-12-20):** each copies a Battlegrounds hero power and has that hero's armor.
  - **Emma** copies Reno Jackson (Gonna Be Rich!): ₽0, once per game. The Pokémon turns Shiny where it stands, as with Shiny Charm, but at any badge; it gives no Present. A Pokémon that is already Shiny can't be picked.
  - **Roxie** copies Forest Warden Omu (Everbloom): the ₽2 comes each time you earn a badge, and it is a gain, so it sets off Tornadus and Drifblim.
  - **Canari** copies Guff Runetotem (Natural Balance): the badges of the Pokémon and Mart items you buy add up, and every 20 get you a Present of one badge above yours, as a triple's does. Cards you are given, or that an effect takes from the Mart, don't count. What goes past 20 counts toward the next.
- **Dragon and neutral, 0.7 (user, 2026-12-21):** each copies a Battlegrounds hero power and has that hero's armor. Iris and Clair need Dragon in the lobby.
  - **Iris** copies Alexstrasza (Queen of Dragons), worded like Bea's Crossroads: ₽1, once a turn, from Badge 4, a Discover of a lobby Dragon at your badge or lower.
  - **Clair** copies Ysera (Dream Portal): every time the Mart's Pokémon are refreshed (a reroll, the free refresh at the start of your turn, a new badge's refresh), one more slot is added with a random Dragon at your badge or lower, while the pool has one. It goes when the Mart is next refreshed, like the others.
  - **Lyra** copies Zerek, Master Cloner (Cloning Gallery): ₽0, once per game. The copy takes the Pokémon's place beside it, with its stats, keywords, taught effects and Shiny; it is a summon, so it needs room on the field. The copy is free: it takes no card from the pool, and selling it returns none (user, 2026-12-21). It has no Debut.
  - **Serena** copies Galakrond (Galakrond's Greed): ₽1, once a turn. As with Iono, you choose a Mart Pokémon, then Discover one of exactly one badge higher (even above your badge); it takes the slot and the one it replaces goes back to the pool. A Badge 6 Pokémon Discovers another Badge 6, as Rare Candy does (user, 2026-12-21).
  - **Drasna** copies Shudderwock (Snicker-snack): ₽0, once a turn, from turn 3. As Audino does, it triggers the Debut of a friendly Pokémon you pick that has one; Terapagos doubles it, and Salamence reacts.
- **Neutral, 0.8 (user, 2026-12-23):** **Geeta** copies Thorim, Stormlord (Choose Your Champion), armor included. She picks from 3 of the Badge 7 Pokémon that fit the lobby, one for each of its types plus Normal's two.
  - Every ₽ paid counts: Pokémon, items, rerolls, badges, Activates and skills. Free buys and Recoil don't.
  - The Pokémon arrives as soon as the action that reaches ₽60 is over, after the card it bought. With a full bench it waits for room (Dawn's are lost), and an open choice comes first.
  - It is made fresh, as every Badge 7 copy is. It comes once per game, even if Ability Capsule changed her skill; Ability Capsule never offers this one.
- **Steel and neutral, 0.9 (user, 2026-12-23):** each copies a Battlegrounds hero power and has that hero's armor. Poppy and Jasmine need Steel in the lobby.
  - **Poppy** copies Millificent Manastorm (Tinker): ₽1, once a turn, from Badge 4. Ferroseed and Dhelmise count, as they have Magnet Pull.
  - **Jasmine** copies The Great Akazamzarak (Prestidigitation): ₽0, once a turn. She chooses from the same four **Secrets** each time (`src/core/secrets.ts`), minus the ones already set:

    | Secret | Text | Battlegrounds |
    |---|---|---|
    | Iron Defense | When one of your Pokémon is attacked, give it Stalwart. | Autodefense Matrix |
    | Double Team | When one of your Pokémon is attacked, summon a 3/3 copy of it. | Pack Tactics |
    | Toxic Spikes | When one of your Pokémon is attacked, summon a 2/3 Ekans with Toxic. | Venomstrike Trap |
    | Endure | When one of your Pokémon faints, bring it back with 1 HP. | Redemption |

    - Each works once, then is gone; one that didn't happen stays for the next fight, even if Ability Capsule changes the skill. Opponents see how many she has, not which.
    - One attack can set off several, in the order she set them, before its damage. The two that summon wait while the field is full, and Iron Defense waits for a Pokémon without Stalwart.
    - Endure comes after every Aftermath and Sturdy, and only for a Pokémon that stayed down, if there is room. It loses the stats and effects it gained, and has its printed ones plus what lasts on your side (Dark's Atk, Durant's bonus). A Sturdy already used this combat doesn't work again. It isn't a summon.
    - **Ekans** is a Dark token (Poison counts as Dark), so lasting Dark buffs reach it. It is never Shiny.
  - **Penny** copies Enhance-o Mechano (Enhancification): every time the Mart's Pokémon are refreshed (a reroll, the refresh at the start of your turn, Poké Flute, Squawkabilly), a random Mart Pokémon gets one of Electric's six random keywords that it doesn't have, and then again. Both can land on the same Pokémon. The keywords stay when it is bought. A frozen Mart isn't refreshed.
  - **Perrin** copies Captain Hooktusk (Trash for Treasure): ₽0, once a turn. Removing isn't selling or a knock-out, so nothing triggers. The Discover is of exactly one badge lower; a Badge 1 Pokémon gives a different Badge 1, and a Badge 7 one a Badge 6.
  - **Mallow** copies Cookie the Cook (Stir the Pot): ₽0, once a turn. The Pokémon thrown in goes back to the pool, with what was used on it. The third opens the Discover, of any type in the pot. Normal counts as a type here, unlike Battlegrounds' typeless minions, so the pot is never wasted.
- **Psychic (user, 2026-12-23):** both need Psychic in the lobby.
  - **Sabrina** copies Drest'agath (Incubate): ₽1, once a turn. The card is discarded first, so its slot is free for the Pokémon.
  - **Olympia** copies Kith'ix (Dark Ritual): ₽2, once a turn. The 2 Pokémon can be of any type in the lobby. They are linked (prototype.md, rule 59): with bench room for only one, it comes alone and nothing is discarded.
- **Ground (user, 2026-12-24):** each copies a Battlegrounds hero power and has that hero's armor. Both need Ground in the lobby.
  - **Rika** copies The Curator (Menagerist). The Paldean Wooper is Clay and a token: 2/2 with Toxic, on her field from turn 1. It sells for ₽1, and doesn't evolve. As a start-of-game skill, Ability Capsule never offers it.
  - **Hapu** copies The Rat King (A Tale of Kings): ₽2, once a turn. The type is a random one of the lobby's, never the same twice in a row and never Normal. Everyone who looks at her skill sees this turn's type. A Clay Pokémon counts as every type, so any turn's Discover can offer one.
- **Neutral, 0.10 (user, 2026-12-23):** each copies a Battlegrounds hero power and has that hero's armor. From here on, a neutral trainer can be a specialist of a type that is already in the game (user, 2026-12-23), but not of Rock or Ground.
  - **Hilda** copies Illidan Stormrage (Wingmen). It goes with the other trainer Pranksters, before every item's and Pokémon's (prototype.md, rule 7). Both Pokémon are picked and get the +2/+1 first, for that combat only, then attack, the left one first. A lone Pokémon gets it once and attacks once. These attacks don't take a turn: the fight then starts as usual.
  - **Whitney** copies Kurtrus Ashfallen (Glaive Ricochet). The copy is of a random one of the 3, and it is free: it takes no card from the pool. The count carries over from turn to turn, but what she buys after getting her copy doesn't count until the next turn. Only buying counts. With a full bench the copy is lost.
  - **Acerola** copies Murloc Holmes (Detective for Hire). It opens on turn 2, since nobody has fought on turn 1. The wrong one is a random Pokémon from the pool that the opponent didn't have, at their badge or lower. Shiny and Mega Pokémon are shown as their plain form. If the opponent had no Pokémon, she can't use it. A ghost counts with the field it lost with.
- **Neutral, 0.11 (user, 2026-12-24):** each copies a Battlegrounds hero power and has that hero's armor.
  - **Marnie** copies Mutanus the Devourer (Devour): ₽0, once a turn. It is a sale like any other: it pays, sets off Runaway and counts for whatever counts sales. You choose what is sold, not who gets its Atk and HP. She needs 2 Pokémon on her field.
  - **Candice** copies Sindragosa (Stay Frosty). A Pokémon that costs Recoil costs Recoil 2. The freeze comes last in her turn and holds the items too; next turn the empty slots fill up, and rerolling works as always. In Battlegrounds the hero is banned with Pirates; here she has no such rule.
  - **Lillie** copies Skycap'n Kragg (Piggy Bank): ₽2 on turn 1, ₽3 on turn 2 and so on. It is a gain, so it sets off Tornadus and Drifblim. With Ability Capsule it starts at ₽2 on the turn you get it.
- **Armor (user, 2026-12-19):** every trainer whose skill copies a Battlegrounds hero power has that hero's armor. Nemona's Copycat is Tess Greymane's (Bob's Burgles), Cynthia's Amulet Coin is Forest Lord Cenarius's (Wisdom of Ancients), Sabrina's Future Sight is Drest'agath's (Incubate) and Bea's Crossroads is Alexstrasza's (Queen of Dragons). Gardenia (13), Kahili (11) and Sonia (15) have no Battlegrounds original, so the user set theirs; Elesa's 12 is Fungalmancer Flurgl's armor, and Iono (15) has no Battlegrounds original, so the plan sets it.
- **Type slots** are only offered when their type is in the lobby's rotation (§4). Neutral slots are always eligible.
- **Interactions to watch:**
  - Copycat after a ghost fight: copies from the ghost's board. Its copies come from the shared pool like any shop slot, so a card the pool has run out of is skipped. The copies can be above your badge.
  - Overgrowth counts Grass Pokémon bought from the shop (dual types count), not ones you are given. It stacks with Grassy Seed.
  - Favorites' extra slot takes copies from the shared pool like any other slot.

---

## 5. Pokémon Cards

### 5.1 Card anatomy
- **Name, sprite, badge tier**
- **Type(s):** one, or two for a few cards (user, 2026-12-19; [types-bg.md](types-bg.md), rule 10). A dual-type counts as **both** types for every effect ("friendly Dark Pokémon" includes Yveltal).
- **Attack / HP**
- **Keyword Abilities** (§6.3) and/or **unique card text**
- **Evolution info:** the next stage

### 5.2 Evolution stages in the shop
**Every stage of an evolution line is its own shop card** at the right badge tier.
- **Guideline: +1 to +3 badges per stage** (e.g. 1/3/5, 2/4/5, 2/4/6, 1/4/6). Each line is **tuned by hand**.
- Example: Charmander (B1), Charmeleon (B3), Charizard (B5).

### 5.3 Baby Pokémon
- Babies (Pichu, Riolu, Munchlax, Elekid) are **cheap Badge 1–2 cards with a small utility effect**.
- They triple into the next stage like any other Pokémon (3 Pichu → Pikachu).

### 5.5 Stat budget & type identities
- **Stat scale:** small BG-style numbers. Each badge has a budget (Atk + HP) for a card with no text: 6 / 8 / 10 / 12 / 15 / 18 for Badges 1–6. A card with an effect gives up stats to match ("text costs stats").
- **Type identities and every card:** [types-bg.md](types-bg.md).

### 5.4 Synergy scope
- "Friendly X Pokémon" effects count **only Pokémon on the board**, never the hand (as in BG). Cards that care about the hand say "in your hand" explicitly.

---

## 6. Combat

### 6.1 Resolution (BG-faithful core)
1. **Prankster** (Start of Combat) effects trigger: trainer skills first, then items and Pokémon (docs/prototype.md, rule 7).
2. The side with **more Pokémon attacks first** (a coin flip if tied).
3. Attackers take turns from **left to right**. Each attacking Pokémon hits a **random** enemy target, unless something forces the target (e.g. Taunt).
4. Attacker and defender **deal damage to each other at the same time**.
5. A Pokémon at 0 HP or below **faints**, and its Aftermath effects resolve.
6. Sides alternate until one board is empty, or both are (a draw).
7. **Player damage** = winner's badge tier + the badge tiers of the winner's surviving Pokémon. A draw deals no damage.
8. **Damage cap:** one combat deals at most **5 damage on turns 1–3, 10 on turns 4–7, and 15 from turn 8**. The cap is gone once **4 or fewer players** are left when combat starts, whatever the turn. Recoil isn't capped.

### 6.1a Combat edge rules
- **Full board:** a summon (an Aftermath spawn, a token) with no free slot **fizzles**. Summons appear to the right of where the source unit was. Sturdy (Reborn) returns the unit to its own slot after its Aftermath, or not at all if the board is full. **The Mart phase works the same way** (user, 2026-12-19): when an effect knocks out a Pokémon there, it leaves the field, its Aftermath's summons take its place and stay, and then Sturdy brings it back if there is still room.
- **Zero attack:** Atk floors at 0. A 0-Atk Pokémon still takes its attack turn and still receives counter-damage, but deals no damage.

### 6.2 Types

There is no type chart: attacks deal their plain Atk. Types are families of cards, 12 planned plus Normal, each modeled on a Battlegrounds tribe (except Ground). The list is in [types-bg.md](types-bg.md), "Types".

### 6.3 Keyword & effect glossary (working terms, before theming)

This is the complete vocabulary that card text can use. **Working terms are functional placeholders.** Pokémon-flavored names and type ownership come after the list is locked (§6.4).

#### A. Triggers (when an effect happens)
| # | Working term | BG source | Definition |
|---|---|---|---|
| A1 | **On Play** | Battlecry | When you play this from your hand. |
| A2 | **Start of Turn** | Start of Turn | At the start of your recruit phase. |
| A3 | **End of Turn** | End of Turn | At the end of your recruit phase. |
| A4 | **Start of Combat** | Start of Combat | Before the first attack of combat. |
| A5 | **On Death** | Deathrattle | When this faints. |
| A6 | **On Attack** | Rally | Whenever this attacks. |
| A7 | **On Sell** | On Sell | When you sell this. |
| A8 | **On Discard** | Discard | When this is discarded from your hand. Evolving, selling or playing it doesn't count. Cards discard with "Discard 1: (effect)": when you play this, you may discard a card; if you do, the effect happens. |
| A9 | **On First Damage** | (our Blaze) | The first time this takes damage each combat. |
| A10 | **On Kill** | (our Moxie) | After this makes an enemy faint by attacking. At most once per attack, even with Cleave. |

#### B. Combat keywords (static abilities)
| # | Working term | BG source | Definition |
|---|---|---|---|
| B1 | **Shield** | Divine Shield | The first instance of damage is negated, then the Shield is lost. |
| B2 | **Double Attack** | Windfury | Attacks twice per attack turn. |
| B3 | **Taunt** | Taunt | Enemies must target a Taunt Pokémon if able. |
| B4 | **Revive** | Reborn | The first time this faints each combat, it returns with 1 HP. It keeps its Atk, and one-use keywords (Poisonous, Shield) are restored. Each Pokémon can return only once per combat. |
| B5 | **Poisonous** | Venomous | The first Pokémon this damages faints, then Poisonous is lost (one use). |
| B6 | **Effect Immunity** | (our Magic Guard) | Takes no effect damage, only attack damage. |
| B7 | **Cleave** | Cleave | Also damages the Pokémon next to the target. |

#### C. Systems & resources
| # | Working term | BG source | Definition |
|---|---|---|---|
| C1 | **Mission** | Mission / Quest | A visible progress goal ("after you play 4 On Play Pokémon…"). When complete, it pays out a reward. |
| C2 | **Activate** | Activate | A recruit-phase ability on a Pokémon that the player triggers by clicking (with a cost and/or once per turn). |
| C3 | **Gems** | Blood Gems | Token items generated into the hand that give +X/+X. Their value scales over the game through card effects. |
| C4 | **Shop Buff** | Elemental shop buffs | Gives stats to Pokémon currently in the shop (and/or future shop Pokémon). |
| C5 | **Consume** | Demon "eat" | Removes a Pokémon from the shop (frozen included) and gives its current stats, shop buffs included, to this Pokémon. |
| C6 | **Self-Damage** | Demon / Warlock | Pays the trainer's own HP (armor first) for a stronger effect. **It can be lethal.** |

#### D. General effect verbs (no keyword, just rules terms)
| # | Term | Definition |
|---|---|---|
| D1 | **Buff** | Gain stats. Permanent in the recruit phase, this-combat-only during combat (see buff duration below). |
| D2 | **Debuff** | Lose stats (Atk floors at 0). |
| D3 | **Deal damage** | Effect damage. |
| D4 | **Summon** | Create a Pokémon or token on the board. Fizzles if the board is full. |
| D5 | **Discover** | Choose 1 of 3 offered cards (rotation pool, §7). |
| D6 | **Generate** | Add a specific card to the hand (fizzles if the hand is full). |
| D7 | **Gain Money** | Gain money this turn (or next turn, as stated). |
| D8 | **Refresh** | Reroll the shop (free unless stated). |
| D9 | **Freeze** | Keep the shop for next turn (or freeze a single slot). |
| D10 | **Give keyword** | Grant a keyword from section B. |
| D11 | **Destroy** | Remove a Pokémon outright. It counts as fainting, so On Death triggers. |
| D12 | **Transform** | Turn a Pokémon into another card, keeping its bonus stats. |
| D13 | **Copy** | Create a copy of a Pokémon or card. |
| D14 | **Positional words** | Adjacent, left-most, right-most, random, highest/lowest Atk/HP. |
| D15 | **Evolve** | Triple evolution (§8). Cards may refer to it ("after you evolve a Pokémon…"). |
| D16 | **Boxed** | The card is in your hand and takes up a slot, but can't be played, discarded or evolved until it opens at the start of the stated turn. |

#### E. BG mechanics presumed left out (not on your list)
Stealth. **On Kill** (≈ Overkill) is kept in our own form. Avenge, Magnetic, Spellcraft and Tavern spells came in with 0.2 and 0.3, as Retaliate, Magnet Pull, TMs and Mart items (§6.3a).

**Cut:** Intimidate as a keyword. "Enemies get −X Atk" is written as plain Start of Combat text instead.

**Buff duration:** buffs gained in the recruit phase are **permanent**. Buffs gained during combat last **only that combat** unless the card says "permanently". (BG convention.)

**Timing words for card text:** see the themed names in §6.3a (Send Out, Anticipation, Rest, Prankster, Aftermath, and so on).

A **Shiny** Pokémon's effect is what its Battlegrounds original's golden card does. Usually the numbers on its text double, and so do implicit counts ("a Gem" becomes 2 Gems). Where the golden card does something else, so does the Shiny: it can repeat the whole effect, Recoil included (Charizard), get twice as many plain tokens (Houndour), or hit two targets (Shelgon). Training goals, improvements and per-turn limits stay the same. Each Shiny's text is in the game (`src/core/shiny.ts`); `docs/prototype.md` §3 rule 5 has the details.

### 6.3a Themed names (partly final)

> **0.2 (built 2026-12-18):** Send Out is now **Debut**; **Choose One**, **Retaliate (n)**, **Magnet Pull** and **Resilient** are new (types-bg.md); Magic Guard is gone. Anticipation is no longer a printed keyword (cards say "at the start of each turn").

Card text uses these names, and the working terms (§6.3) stay as internal and code names. **✅ Final** names are decided. **WIP** names are placeholders the designer will replace later.

| Working term | Owners (strong / weak) | Name on cards | Source | Status |
|---|---|---|---|---|
| On Play | Grass / Electric | **Debut** | (was Send Out) | ✅ Final |
| Start of Turn | Electric / Water | **Anticipation** | The Ability Anticipation | ✅ Final |
| End of Turn | Water / Normal | **Rest** | The move Rest | ✅ Final |
| Start of Combat | Flying / Dragon | **Prankster** | The Ability Prankster (moves go first) | ✅ Final |
| On Death | Dark / Psychic | **Aftermath** | The Ability Aftermath (triggers on fainting) | ✅ Final |
| On Attack | Fighting / Fire | **Charge** | (was Strike) | ✅ Final |
| On Sell | Normal / Flying | **Runaway** | The Ability Run Away | ✅ Final |
| On Discard | Psychic / Dark | **Teleport** | The move Teleport | ✅ Final |
| On First Damage | Fire / Ground | **Rage** | The move Rage | Unused since the type rework |
| On Kill | Dragon / Fire | **Moxie** | The Ability Moxie | ✅ Final |
| Shield (Divine Shield) | Ground / Psychic | **Stalwart** | The Ability Stalwart | ✅ Final |
| Double Attack | Flying / Fighting | **Double Hit** | The move Double Hit | ✅ Final |
| Taunt | Ground / Electric | **Taunt** | The move Taunt (was Follow Me; user, 2026-12-18) | ✅ Final |
| Revive (Reborn) | Psychic / Grass | **Sturdy** | The Ability Sturdy (survives a KO with 1 HP) | ✅ Final |
| Poisonous (one use) | Dark / Water | **Toxic** | The move Toxic | ✅ Final |
| Effect Immunity | — / Normal | **Magic Guard** | The Ability Magic Guard | Removed in 0.2 |
| Cleave | Dragon / — | **Spread** | Spread moves (was Sweep) | ✅ Final |
| Mission | Normal / Fighting | **Training** | Pokémon training | ✅ Final |
| Activate | Flying | **Activate (₽n)** | Battlegrounds' own name, kept (user, 2026-12-19; was Move) | ✅ Final |
| Gems | Fighting / Grass | **Gems** | Type Gems (Fire Gem, Normal Gem…) | ✅ Final |
| Shop Buff | Grass / Flying | *(no keyword)* | Written as plain text, e.g. "Give Pokémon in the shop +1/+1" | ✅ Final |
| Consume | Fire | **Incinerate** | The move Incinerate (was Absorb) | ✅ Final |
| Self-Damage | Fire / Dragon | **Recoil** | Recoil damage (Flare Blitz, Outrage) | ✅ Final |
| Spellcraft | Water | **TM** | An item of type TM; card text "TM: <move name>" | ✅ Final |
| Spell | — | **Item** | Every item has a type: Mart, TM or Gem | ✅ Final |
| Choose One, Avenge, Magnetic, Resilient | — | **Choose One**, **Retaliate**, **Magnet Pull**, **Resilient** | 0.2 terms | ✅ Final |

**All names final (user, 2026-12-18).**

**Naming notes:**
- **Sturdy now means Reborn** (comes back with 1 HP), which matches the real Ability. The Divine Shield keyword is **Stalwart**.
- Earlier drafts and the card slice used Sturdy for Divine Shield and Regenerator for Reborn. Those cards need updating.
- **Rage** (not Blaze) and **Taunt** (not Lightning Rod) were chosen so they don't sound tied to one type.
- **Gems** keeps the BG name, since Gems exist in Pokémon too (type Gems).
- **Shop Buff has no keyword.** Shop-buffing effects are written as plain card text.

### 6.4 Mechanic identities

Which type owns which mechanic is in [types-bg.md](types-bg.md), "Types".

---

## 7. Items (Shop Spells)

- **Consumables only.** There is no held-item slot. Every item is spent when used.
- Items have their **own badge tiers** and cost **₽1 to ₽5**.
- **The item pool (user, 2026-12-22):** the whole lobby shares it, with Battlegrounds' Tavern spell counts: 5/7/9/11/9/7 copies of each Badge 1–6 item. A copy is out only while it is in a Mart, frozen or not. It is back as soon as the item is bought, taken or refreshed away, or its Mart's owner is eliminated, not when it is used, so buying never uses an item up. Mart rolls, Itemfinder and Gwynn's skill are weighted by the copies left. Discovers and "a random Mart item" effects don't use the pool: every item they can give is equally likely. The item slot rolls from items at your badge or lower: neutral items always, and type items when that type is in the lobby (0.3, [items.md](items.md) §1). There are no evolution items. They show up in the shop's dedicated item slot and go to the hand when bought.
- **Discovers** (from evolutions, Poké Balls, etc.) draw only from **in-rotation** Pokémon at the target badge, and take copies from the shared pool. Out-of-rotation Pokémon come only from specific card or trainer effects that say so.
- **Type items:** some Mart items are gated to a type; the rest are neutral. Normal has none. The full list is in [items.md](items.md), mapped from Battlegrounds' Tavern spells in [spells-bg.md](spells-bg.md).
- Example item families:
  - **Potions / Berries:** stat buffs.
  - **TMs:** given by Pokémon (mostly Water), never sold in the Mart. Unused ones are lost at the end of your turn, and what they give lasts until your next turn.
  - **Taught effects:** an item can teach a Pokémon an effect for good (none in the Mart does since Leftovers left in 0.7).
  - **Rare Candy:** turns one Pokémon into a random one of the next badge (§8.4).
  - **Utility:** e.g. a Poké Ball (Discover a Pokémon), or an Escape Rope (a plain copy of a random Pokémon from your last opponent's field).

---

## 8. Evolution

### 8.1 Method
**Every evolution is by triple:** own 3 copies of the same stage (field + hand) and they merge into the next stage. There are no evolution items, Megas, G-Max or regional forms.

An evolution never has less Atk or HP than its previous stage. Its effect may be entirely different.

### 8.2 Triple evolution
- Only **identical cards at the same stage** count (2 Charmander + 1 Charmeleon is not a triple). Ogerpon stands in for any Grass Pokémon.
- The result goes to the **hand**.
- **Reward:** a **Present** card in your hand. Play it at any time, this turn or later, to Discover a Pokémon from **one badge higher** than your badge when you evolved (capped at Badge 6). Its badge is fixed then; the three options are drawn when it is opened. It takes up a hand slot.

### 8.4 Rare Candy
Not an evolution: it turns a Pokémon into a random one of the next badge with the same stats, and gives no Present ([items.md](items.md)).

### 8.5 Fully evolved and non-evolving Pokémon
Tripling a Pokémon that can evolve asks you to choose: its next stage (or a form, for a branching one), or its **Shiny** self. Tripling one with no further evolution makes it Shiny with no question. Shiny means double base stats, doubled card text, shiny sprite. Either choice gives a Present. A Shiny is the end of the line; extra copies just stack on the field. Skipping the choice (ending the turn) evolves.

### 8.6 Buff carry-over
The evolved form gets its **own base stats + the summed bonus stats** (gains beyond base) of every copy consumed. Taught effects and cards merged with Magnet Pull carry over too, and so do the stats and keywords Tyrunt and Dragonair keep from combat.

---

## 9. AI Opponents

- Heuristic, rule-based bots. **Normal is built**: it plays builds for every type, tries close choices in trial fights, and uses each trainer's skill its own way ([ai-plan.md](ai-plan.md)). **Easy and Hard** come in 0.12.
- Each shop option is scored by:
  - Type synergy with the current board
  - Tempo (raw stats for the current badge)
  - Evolution progress (owned copies)
  - Economy (when to earn a badge or reroll)
- Difficulty will control scoring accuracy, how much rerolling they do, positioning skill and how sensibly they use their trainer skill.
- **Matchmaking:** a random opponent, avoiding the last 2 opponents faced where possible. With an odd number of trainers alive, one fights the **ghost** (final board) of the most recently eliminated trainer.
- **Ghosts are BG-style:** a ghost **can deal damage** to the live player but can't be eliminated again. A newer elimination replaces the current ghost.

### Endless mode (user, 2026-12-19)

- The champion can **keep going** from the ending popup. #2 and #3 come back **at 1 HP and take no more damage**, from fights or Recoil, so they never go out again. They return with the field and bench they went out with, and get **extra ₽ that grows every turn**: +₽1 on the first turn, then +₽2, +₽3, and so on, with no limit.
- **The rivals' fields grow:** at the end of every endless turn, the stats of every Pokémon on a rival's field are multiplied by **1.5**, rounded down (user, 2026-12-20). Stats that only last the turn don't count. The bench and the champion's own field don't grow.
- The champion keeps their HP and never heals. The run ends when it reaches 0.
- The champion always fights a rival, taking turns between the two. The other rival fights the ghost.
- The **score** is the number of rounds survived. It shows in a second ending popup and isn't saved.

---

## 10. Technical Notes

- **Stack:** TypeScript, plain DOM and Vite, with no framework. All game logic lives in a pure, framework-independent core.
- **Deterministic combat sim:** seeded RNG, so combats can be replayed and tested.
- **Data-driven cards:** Pokémon, items and trainers are defined in JSON/TS data files.
- **Sprites:** fetched from the PokeAPI sprites repo and cached locally. Includes shiny sprites.
- **Saved games:** a seed and the steps taken, replayed ([prototype.md](prototype.md) §1, Saving).
- **Built:** the prototype implements this document. See [prototype.md](prototype.md) for the architecture and the rule interpretations the code made.

---

## 11. MVP Scope

1. Core loop with 6 badges, shop, freeze, reroll, sell
2. Combat sim with keyword Abilities
3. **Types:** Fire, Water, Grass, Fighting and Dark, plus Normal (Dragon came later, as a type of its own). Full evolution lines only ([types-bg.md](types-bg.md))
4. Triple evolution, Rare Candy, Shinies
5. 20 trainers
6. Normal-difficulty AI

**Since the MVP:** a type per release, lobby rotation, auto-save, the choice when you triple, Endless mode, Badge 7 and an optional hard mode ([CHANGELOG](../CHANGELOG.md)).

Later ([roadmap.md](roadmap.md)): the other types, Easy and Hard AI, stats screen and run history.

---

## 12. Open Questions (next round)

1. **Card design:** every Mart card and [item](items.md) is drafted and playable in the prototype. Next: playtesting, using the rule interpretations in [prototype.md](prototype.md) §3.
2. **Damage cap and timer values:** to tune in playtesting.
