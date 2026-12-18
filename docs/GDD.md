# Game Design Document — Pokémon Auto Battler (working title)

> **Status:** Draft v0.16 (6 badges) · 2026-12-16
> **0.2 rebase (2026-12-18):** [types-bg.md](types-bg.md) is newer than this file wherever they disagree. There is no type chart any more (no weakness, no triangles); the MVP lobby is Fire, Water, Grass, Fighting and Dark plus Normal; the cards, items ([items.md](items.md)) and keywords come from types-bg.md; and money is Pokédollars (₽).
> **Nature:** Strictly fan-made, non-commercial. Pokémon and all related names, sprites and marks belong to Nintendo / Game Freak / The Pokémon Company. No monetization of any kind.

---

## 1. Overview

A single-player, browser-based auto battler modeled on *Hearthstone Battlegrounds*. The player recruits Pokémon from a shop, arranges them on a board and watches automated combat against seven AI trainers. The last trainer standing wins.

| Pillar | Meaning |
|---|---|
| **Familiar loop, Pokémon soul** | The Battlegrounds structure with Pokémon systems (types, evolution, Megas, stones, Abilities) layered on top. |
| **Evolution is the payoff** | Collecting copies and items to evolve is the core long-term goal of every run. |
| **Readable chaos** | Combat is automatic but always explainable: type multipliers and keyword Abilities are shown clearly. |

### 1.1 Platform & scope
- **Platform:** Web (desktop browser first). No backend.
- **Mode:** 1 human + 7 AI opponents.
- **Art:** Official sprites loaded from PokeAPI's sprite repository, shown in a custom card frame. Shiny sprites are used for Shiny forms.
- **Roster:** 137 Pokémon in the MVP (full evolution lines), hand-picked from all generations so every type and badge tier has enough depth. Uses the 9 consolidated types (§6.2).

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
| Pokémon buy / sell | ₽3 / ₽1 |
| Reroll | ₽1 |
| Freeze | Free; keeps the current shop for the next turn |
| Recruit timer | Grows with turn number (draft: 45s on turn 1, +5s per turn, max 90s) |
| Target game length | 14–18 turns |

### 3.1 Gym Badges (shop tiers)
Earning a badge raises the shop tier. Each badge's cost **drops by 1 every turn** you don't buy it (minimum 0), and resets after a purchase, as in BG.

| Badge | Base cost | Shop Pokémon slots | Copies of each Pokémon in pool |
|---|---|---|---|
| 1 | — (start) | 3 | 18 |
| 2 | 5 | 4 | 15 |
| 3 | 7 | 4 | 13 |
| 4 | 8 | 5 | 11 |
| 5 | 9 | 5 | 9 |
| 6 | 10 | 6 | 6 |

- The shop also shows **1 item slot**, which becomes **2 item slots from Badge 5** (see §7).
- **Badge 6 (the top badge):** mostly Legendaries and Mythicals, plus a few finals such as Dragonite and Hydreigon. Legendary Megas/Shinies can happen but should be rare (6 copies each).
- **Badges 4–5:** where most final stages sit.

### 3.2 The shared pool
- The whole lobby draws from one shared pool. Buying removes a copy; selling, or being eliminated, returns copies.
- An evolved Pokémon returns **all the copies consumed to make it** when it is sold or its owner is eliminated.

### 3.3 Type rotation
- Each lobby rolls **2 of the 3 type triangles** (6 types, see §6.2).
- The **neutral types (Normal, Dragon) are always in the pool** on top of that.
- Whole triangles guarantee that **every active type has a counter in the lobby**.
- This gives 3 lobby variants in the MVP. More will come as type triangles are added.
- A Pokémon is in the pool if **either** of its types is active.
- Evolution items only show up in the item shop if you own a Pokémon that uses them (§7).
- Pokémon outside the pool can still appear through specific card or trainer effects (not Discovers, see §7).

---

## 4. Trainers (Heroes)

- At game start, choose **1 of 4** random trainers. Each trainer is played by one player only: you choose first, then the bots pick from the rest.
- **MVP pool: 9 trainers.** Iono, Rika and Skyla are benched until Electric/Flying/Ground arrives. With 8 players choosing from 4 each, offers overlap between players. Full 12-trainer slot plan:
  - **9 type slots**, one per consolidated type (a Gym Leader or Elite Four member who fits)
  - **3 neutral slots** (e.g. rival, professor, champion) for economy, reroll or Discover skills
- **Skill mix:** about **6 active, 4 passive and 2 start-of-game**. Type trainers buff or find their type.
- Each trainer has one **skill**:
  - **Active:** costs money and can be used once per turn (e.g. *Cynthia — Amulet Coin*).
  - **Passive:** always on (e.g. *Nessa — Rain Dance*).
  - **Start-of-game:** an effect that starts with the game and may carry on after it (e.g. *Sonia — Lucky Egg*).
- Gym Leaders, Elite Four members and Champions tend to lean into their signature type. Rivals and others are type-neutral.
- Trainers have different starting **armor** as a balance lever (stronger skill, less armor).
- A trainer whose skill favors a type that isn't in the rotation is **rerolled out** of the selection.

### 4.1 Trainer skills (draft)

**Theme:** female trainers from across the regions. Skills are listed by trainer. Armor is a balance lever on top of 30 HP. Numbers are first-pass values for playtesting.

| Slot | Kind | Skill | Effect | Armor |
|---|---|---|---|---|
| **Flannery** (Fire) | Passive | *Flame Charge* | After your Pokémon deal 150 damage, at the start of each turn, get 2 random Fire Pokémon (at your current badge or lower). | 8 |
| **Mela** (Fire) | Active · 2g | *Starfire* | Take a card from the Mart. Recoil 2. | 8 |
| **Nessa** (Water) | Active · 1g | *Nessa's Ambitions* | Opens once your field has 30 total Atk, and stays open: Discover a Water Pokémon. | 8 |
| **Lana** (Water) | Passive | *Lana's Aid* | At the start of each turn, get a random TM (from a Pokémon at your badge or lower). | 8 |
| **Erika** (Grass) | Passive | *Overgrowth* | After every 3 Grass Pokémon you play, your next badge costs ₽3 less. | 8 |
| **Gardenia** (Grass) | Passive | *Solar Power* | Every time you buy 10 cards (Pokémon and items), get an Ogerpon. | 8 |
| **Iono** (Electric, post-MVP) | Active · 1g | *Volt Switch* | Reroll the Mart. The new Mart always has an Electric Pokémon, and it costs 1 less. | 9 |
| **Sabrina** (Psychic) | Active · 1g | *Future Sight* | Discard a card, then get a random Psychic Pokémon from the pool (at your current badge or lower). | 9 |
| **Maylene** (Fighting) | Active · 1g | *Bulk Up* | Get 2 Gems. Twice per turn. | 8 |
| **Bea** (Fighting) | Active · 3g | *Crossroads* | Opens at Badge 4: Discover a Fighting Pokémon (at your badge or lower). | 8 |
| **Karen** (Dark) | Active · 0g | *Revival Blessing* | Give a friendly Pokémon Sturdy until your next turn. | 9 |
| **Agatha** (Dark) | Active · 1g | *Unnatural Selection* | Opens at Badge 2: knock out a friendly Dark Pokémon to get a random Dark Pokémon (at your badge or lower). | 8 |
| **Rika** (Ground, post-MVP) | Passive | *Sandstorm* | Prankster: deal 1 damage to every enemy Pokémon for each friendly Ground Pokémon (max 3). | 8 |
| **Skyla** (Flying, post-MVP) | Active · 1g | *Tailwind* | Choose a friendly Pokémon: next combat it attacks first, before the normal order. If it's Flying, it also gets +1/+1. | 9 |
| **Nemona** (Neutral, rival) | Active · 1g | *Copycat* | Replace your Mart with plain copies of Pokémon from your last opponent's field, whatever their badge (no Shiny or Mega forms). It fills as many slots as it can, and the items in the Mart are gone. | 8 |
| **Cynthia** (Neutral, champion) | Active · 3g | *Amulet Coin* | Gain 1 maximum ₽. It arrives empty, so it can't be spent until next turn. | 6 |
| **Dawn** (Neutral) | Start-of-game | *Grand Festival* | Skip your first turn. At the start of the game, Discover a Badge 6, a Badge 4 and a Badge 2 Pokémon; each one arrives when you earn its badge. | 14 |
| **Taunie** (Neutral) | Start-of-game | *Fashionably Late* | Skip your first two turns, then Discover a Badge 3 and a Badge 4 Pokémon. | 13 |
| **Briar** (Neutral) | Active · 1g | *Educated Guess* | Guess who wins one of the coming fights between two other players. If you're right, get 3 Pearls. | 14 |
| **Sada** (Neutral, professor) | Active · 2g | *Paradox Rift* | Opens on turn 3: Discover a plain copy of one of your Pokémon that fainted last combat. | 8 |
| **Gloria** (Neutral, champion) | Passive | *Champion Time* | After your Pokémon attack 14 times, the first Pokémon you buy each turn is free. | 16 |
| **Zinnia** (Neutral) | Passive | *Dragon Ascent* | From turn 7: once your field has room in each combat, summon a copy of your Pokémon with the most HP. | 10 |
| **Lusamine** (Neutral) | Passive | *Paradise Reserve* | After you sell a Pokémon, gain ₽1 next turn. | 5 |
| **Sonia** (Neutral, professor) | Start-of-game | *Lucky Egg* | At game start, Discover a Badge 1 Pokémon from your rotation that starts a three-stage line (a stage 1 with a stage 3). On turn 1 and every odd turn, get a copy of it, Boxed until the next turn. | 7 |

**Design notes:**
- **Mix:** 11 active (Mela, Nessa, Sabrina, Iono, Maylene, Bea, Karen, Agatha, Skyla, Nemona, Cynthia), 5 passive (Flannery, Lana, Erika, Gardenia, Rika), 1 start-of-game (Sonia).
- **0.4 target (user, 2026-12-18):** 2 trainers for each MVP type (Fire, Water, Grass, Fighting, Dark) and about 10 neutral ones, which also cover Normal: about 20 in all (neutral count raised from 4 by the user). Skills are remade from Battlegrounds hero powers, one type at a time.
- **Fire (done):** Flannery copies Lord Jaraxxus (Bloodfury, which opens Nether Portal). Damage counts every hit her Pokémon deal in combat, effect damage included, across the whole game. Mela's Starfire copies Lich Baz'hial's Graveyard Shift: she takes any Mart card, a Pokémon with what was used on it or an item, and it isn't a buy.
- **Water (done):** Nessa's Ambitions copies Queen Azshara (Azshara's Ambition opening Naga Conquest): the goal counts the Atk on your field during your turn. Lana's Aid copies Lady Vashj (Relics of the Deep). Water trainers are about TMs, not Mart items.
- **Grass (done):** Erika's Overgrowth copies Chenvaala's Avalanche (the discount comes off the next badge, and does nothing at Badge 6). Gardenia's Solar Power gets the Grass copy of Elemental of Surprise, Ogerpon, for every 10 cards bought, with no limit per game (user, 2026-12-18); Mart buys count, cards gained any other way don't.
- **Fighting (done):** Maylene's Bulk Up copies Death Speaker Blackthorn's Bloodbound (Gems for Blood Gems). Bea's Crossroads is the user's: first a Choose One Discover (only 4 such Pokémon exist), then **(user, 2026-12-18) Discover a Fighting Pokémon, opening at Badge 4**.
- **Dark (done):** Karen's Revival Blessing copies The Lich King's Reborn Rites. Agatha's Unnatural Selection copies The Jailer's Rune of Damnation; the knock-out is outside combat, so Aftermath triggers and Absol gives its +6. **Sturdy works in the Mart phase too** (user, 2026-12-18; Battlegrounds' Reborn does, since minions can be destroyed in the shop phase): a Pokémon with Sturdy knocked out on your turn comes back after its Aftermath, as in combat, with its Atk and 1 HP and without Sturdy. If what it summoned filled the field, it doesn't come back (user, 2026-12-19).
- **Neutral (user, 2026-12-18):** Dawn copies Ambassador Faelin (Expedition Plans), Taunie A. F. Kay (Procrastinate), Briar Lord Barov (Friendly Wager; the Pearl is the Tavern Coin), Sada Sylvanas Windrunner (Reclaimed Souls), Gloria Aranna Starseeker (Demon Hunter Training), Zinnia Vanndar Stormpike (Stormpike Strength) and Lusamine Trade Prince Gallywix (Smart Savings). Their armor is the Battlegrounds hero's. **Skipping a turn** means no buying or anything else: straight to combat. Sonia's Lucky Egg and Cynthia's Amulet Coin are kept.
- **Type slots** are only offered when their type is in the lobby's rotation (§4). Neutral slots are always eligible.
- **Interactions to watch:**
  - Sandstorm against Stalwart: each instance pops Stalwart, so it's a deliberate Stalwart counter.
  - Tailwind against the "more Pokémon attacks first" rule: the Tailwind unit attacks before either side's normal first attacker. If both players have a Tailwind unit, the larger board's goes first.
  - Copycat after a ghost fight: copies from the ghost's board. Its copies come from the shared pool like any shop slot, so a card the pool has run out of is skipped. The copies can be above your badge.
  - Overgrowth counts Grass Pokémon bought from the shop (dual types count), not ones you are given. It stacks with Grassy Seed.
  - Cynthia has the lowest armor, a leftover from her old Ace.
  - Favorites' extra slot takes copies from the shared pool like any other slot.

---

## 5. Pokémon Cards

### 5.1 Card anatomy
- **Name, sprite, badge tier**
- **Type(s):** one or two. A dual-type counts as **both** types for every effect ("friendly Water Pokémon" includes Gyarados).
- **Attack / HP**
- **Keyword Abilities** (§6.2) and/or **unique card text**
- **Evolution info:** next stage(s) and the method for each

### 5.2 Evolution stages in the shop
**Every stage of an evolution line is its own shop card** at the right badge tier.
- **Guideline: +1 or +2 badges per stage.** A basic sits at B1–3 and most finals at B4–5 (e.g. 1/3/5, 2/4/5, 1/3/4). Each line is **tuned by hand**.
- Pseudo-legendaries run **3/5/6** (Dratini B3 → Dragonite B6) or **3/4/5** (Garchomp).
- Example: Charmander (B1), Charmeleon (B3), Charizard (B5).

### 5.3 Baby Pokémon
- Babies (Pichu, Cleffa, Igglybuff, Riolu, Munchlax…) are **weak Badge 1 cards with a Send Out utility effect**.
- They triple into the next stage like any other Pokémon (3 Pichu → Pikachu).

### 5.5 Stat budget & type identities
- **Stat scale:** small BG-style numbers. Each badge has a budget (Atk + HP) for a card with no text: 6 / 8 / 10 / 12 / 15 / 18 for Badges 1–6. A card with an effect gives up stats to match ("text costs stats").
- **Type identities:** see the locked mechanic matrix (§6.4).
- The details and the first card designs are in [cards-fire-water-grass.md](cards-fire-water-grass.md).

### 5.4 Synergy scope
- "Friendly X Pokémon" effects count **only Pokémon on the board**, never the hand (as in BG). Cards that care about the hand say "in your hand" explicitly.

---

## 6. Combat

### 6.1 Resolution (BG-faithful core)
1. **Prankster** (Start of Combat) effects trigger.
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
- **Multi-hit and splash:** type multipliers are worked out **per hit and per target**. Each Double Attack hit and each Cleave target uses its own matchup.

### 6.2 Types & type chart

> **Superseded by 0.2 (built 2026-12-18):** there is no type chart in the game any more. Attacks deal their plain Atk. Types are families of cards (types-bg.md); the section below is kept for history.

**9 triangle types + 2 neutral types**, in the spirit of the TCG. Mainline types map onto them:

| Game type | Includes mainline types | Role |
|---|---|---|
| Fire | Fire | Triangle |
| Water | Water, **Ice** | Triangle |
| Grass | Grass, **Bug** | Triangle |
| Electric | Electric | Triangle |
| Psychic | Psychic, **Ghost**, **Fairy** | Triangle |
| Fighting | Fighting | Triangle |
| Dark | Dark, **Poison** | Triangle |
| Ground | Ground, **Rock**, **Steel** | Triangle |
| Flying | Flying | Triangle |
| **Normal** | Normal | **Neutral** |
| **Dragon** | Dragon | **Neutral** |

**Neutral types (Normal, Dragon):**
- They are full types, so they **count for type effects and synergies**.
- They **have no weakness** and are **super effective against nothing** (always ×1).
- **Dragon skews to late badges.** Dragon cards sit mostly at **Badge 4–6**, and only the first stages of pseudo-legendary lines (Dratini, Gible, Deino…) go as low as Badge 3 (Applin, at Badge 2, is the exception). Normal covers the early and mid badges.
- A dual-type with one neutral type uses its other type for the chart. Gyarados (Water/Flying) is unaffected; Dragonite (Dragon/Flying) is weak to Electric through Flying.

- **Neutral types are always in the pool**, in every lobby, alongside the 2 rolled triangles (like BG's neutral minions).

**Steel folds into Ground** (Ground, Rock, Steel: the hard, earthy type).

**Mapping rules:**
- **No type is excluded anymore.** Every mainline type maps to a game type: Lucario (Fighting/Steel) becomes Fighting/Ground, Garchomp becomes Dragon/Ground, Pidgey becomes Normal/Flying.
- Two mainline types that map to the same game type **collapse into one**: Onix (Rock/Ground), Steelix (Steel/Ground) and Excadrill (Ground/Steel) all become Ground; Gastly (Ghost/Poison) becomes Psychic/Dark; Lapras (Water/Ice) becomes Water.
- **Eevee** is now simply **Normal** (neutral), which replaces the earlier "typeless" exception.

**Three triangles** (A → B means A is super effective against B):

```
Fire → Grass → Water → Fire
Psychic → Fighting → Dark → Psychic
Electric → Flying → Ground → Electric
```

| Defender | Weak to (×2) |
|---|---|
| Fire | Water |
| Water | Grass |
| Grass | Fire |
| Psychic | Dark |
| Fighting | Psychic |
| Dark | Fighting |
| Electric | Ground |
| Flying | Electric |
| Ground | Flying |

**Rules:**
- **Weakness only.** There are no resistances or immunities. A type is ×1 against everything outside its own triangle pairing, and against the neutral types.
- Weakness is **×2**. A dual-type defender takes ×2 if either of its types is weak to the attacker's type. Each type has a unique weakness, so **×4 can't happen**.
- **Dual-type attackers** use whichever of their types gives the higher multiplier.
- It applies in **both directions**: the attacker's and defender's simultaneous damage are each modified by their own type against the other.
- Apply all flat modifiers first, then the multiplier. Only **attack damage** uses the chart; effect damage (card text such as "deal 3 damage") does not.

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
| D3 | **Deal damage** | Effect damage, which ignores the type chart. |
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
| D15 | **Evolve** | Triple or item evolution (§8). Cards may refer to it ("after you evolve a Pokémon…"). |
| D16 | **Boxed** | The card is in your hand and takes up a slot, but can't be played, discarded or evolved until it opens at the start of the stated turn. |

#### E. BG mechanics presumed left out (not on your list)
Avenge, Magnetic, Spellcraft, Stealth, Tavern spells as minion-generated cards. Two are kept in our own form: **On Kill** (≈ Overkill) and **On First Damage** (≈ Frenzy).

**Cut:** Intimidate as a keyword. "Enemies get −X Atk" is written as plain Start of Combat text instead.

**Buff duration:** buffs gained in the recruit phase are **permanent**. Buffs gained during combat last **only that combat** unless the card says "permanently". (BG convention.)

**Timing words for card text:** see the themed names in §6.3a (Send Out, Anticipation, Rest, Prankster, Aftermath, and so on).

A **Shiny** Pokémon's effects are twice as strong: the numbers on its card text are doubled, and so are implicit counts ("a Gem" becomes 2 Gems). Its effects don't trigger twice. Recoil amounts and Training goals are not doubled. Megas and G-Max forms have their own text (§8.5).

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
| Activate | Electric / Ground | **Move** | Using a move | Unused since 0.2 |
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

### 6.4 Mechanic identity matrix (LOCKED)

> **Being reworked, one type at a time (from 2026-12-17).** See [type-rework.md](type-rework.md), which replaces this section and is what the game uses. The matrix below is history.

Uses the working terms from §6.3. Themed names come last.

**Structure:**
- **23 mechanics:** 10 triggers, 7 keywords, 6 systems.
- **Strong owner:** the type built around the mechanic, with payoff cards ("whenever you trigger an On Death…").
- **Weak owner:** a type that uses it now and then, with no payoffs.
- **Taunt** is also on 2 cards of every type and 3 Normal cards, whatever its owners below. It costs about 1 stat point.
- Every mechanic has one strong owner and one weak owner, with two exceptions:
  - **Effect Immunity** is a **utility** keyword, with no strong owner (weak: Normal).
  - **Cleave** has **no weak owner** (strong: Dragon).
- **Slots per type:**
  - 9 triangle types: **2 strong + 2 weak**
  - Normal and Dragon (neutral): **2 strong + 2 weak**
- **Every type has 2 strong + 2 weak.** That makes 22 strong slots and 22 weak slots.

#### By type

| Type | Strong | Weak | Identity |
|---|---|---|---|
| **Fire** | Self-Damage, On First Damage | On Attack, On Kill | *Burns itself to power up.* Pays HP and turns damage taken into Attack. |
| **Water** | End of Turn, Consume | Start of Turn, Poisonous | *The rising tide.* Grows every turn and swallows shop Pokémon. |
| **Grass** | On Play, Shop Buff | Revive, Gems | *Growth.* Each Pokémon played feeds the board, and the shop itself ripens. |
| **Electric** | Start of Turn, Activate | Taunt, On Play | *Charge and discharge.* Powers up at turn start, with clickable abilities. |
| **Psychic** | On Discard, Revive | On Death, Shield | *Mind and spirit* (Ghost/Fairy). Value from the hand; things come back. |
| **Fighting** | On Attack, Gems | Double Attack, Mission | *Training.* Swing often and bulk up on protein (Gems). |
| **Dark** | On Death, Poisonous | On Discard, Consume | *Value from loss and toxins.* |
| **Flying** | Double Attack, Start of Combat | On Sell, Shop Buff | *Speed.* Strike twice, strike first. |
| **Ground** | Taunt, Shield | Activate, On First Damage | *Walls* (Rock/Steel). Draws fire and soaks it; Steel machines. |
| **Normal** ⚪ | Mission, On Sell | End of Turn, Effect Immunity | *Generalists.* Missions and selling for value, available in every lobby from the early badges. |
| **Dragon** ⚪ | On Kill, Cleave | Start of Combat, Self-Damage | *Apex predators.* Late-badge power: sweeping attacks that snowball off finishing blows. |

⚪ = neutral type, always in the pool.

#### By mechanic

| Group | Mechanic | Strong | Weak |
|---|---|---|---|
| Trigger | On Play | Grass | Electric |
| Trigger | Start of Turn | Electric | Water |
| Trigger | End of Turn | Water | Normal |
| Trigger | Start of Combat | Flying | Dragon |
| Trigger | On Death | Dark | Psychic |
| Trigger | On Attack | Fighting | Fire |
| Trigger | On Sell | Normal | Flying |
| Trigger | On Discard | Psychic | Dark |
| Trigger | On First Damage | Fire | Ground |
| Trigger | On Kill | Dragon | Fire |
| Keyword | Shield | Ground | Psychic |
| Keyword | Double Attack | Flying | Fighting |
| Keyword | Taunt | Ground | Electric |
| Keyword | Revive | Psychic | Grass |
| Keyword | Poisonous | Dark | Water |
| Keyword | Effect Immunity | — (utility) | Normal |
| Keyword | Cleave | Dragon | — |
| System | Mission | Normal | Fighting |
| System | Activate | Electric | Ground |
| System | Gems | Fighting | Grass |
| System | Shop Buff | Grass | Flying |
| System | Consume | Water | Dark |
| System | Self-Damage | Fire | Dragon |

#### Design notes
- **Mission belongs to Normal,** an early/mid-badge neutral type, so missions show up early enough to finish. Dragon, the late-badge type, owns **On Kill** and **Cleave**, which pay off immediately in combat.
- **Neutral types own lobby-wide archetypes.** Normal (Mission, On Sell) and Dragon (On Kill, Cleave) are in every lobby, so those are always available, while the triangle mechanics rotate. Gems now rotate with Fighting.
- **Pairs that cross types** (a mechanic whose strong and weak owners mix):
  - Fire's Self-Damage is shared with Dragon (Outrage-style).
  - Water's Consume is shared with Dark (devouring).
  - Ground's Shield is shared with Psychic (barriers like Reflect).
  - Dark's On Death is shared with Psychic (Ghosts).
- **Biggest change from earlier drafts:** **Start of Combat moved from Fire to Flying.** Fire's burst now comes from Self-Damage and On First Damage instead. The Fire/Water/Grass card slice will be reworked to match.
- **Changes from v5:** Double Attack's weak owner moved back to **Fighting**. On Kill's weak owner moved to **Fire**. **Cleave** became Dragon's second strong mechanic, so Fire no longer has it.
- **Changes from v4:** Double Attack's weak owner moved from Fighting to **Dragon** (Dragon Darts), which evens out the counts.
- **Changes from v3:** Mission moved from Dragon to **Normal**, Gems from Normal to **Fighting**, and On Kill from Fighting to **Dragon**. Fighting keeps On Kill as a weak mechanic.
- **Changes from v2:** Steel folded into Ground; Ground gains Shield. On Sell goes to Normal. Shop Buff goes to Grass and Consume to Water (the old Gulp split in two).

---

## 7. Items (Shop Spells)

- **Consumables only.** There is no held-item slot. Every item is spent when used.
- Items have their **own badge tiers** and cost **1–3 money**.
- **Unlimited supply:** items are not a shared limited pool. The item slot rolls from items at your badge or lower: neutral items always, and type items when that type is in the lobby (0.3, [items.md](items.md) §1). The MVP has no evolution items. They show up in the shop's dedicated item slot and go to the hand when bought.
- **Discovers** (from evolutions, Poké Balls, etc.) draw only from **in-rotation** Pokémon at the target badge, and take copies from the shared pool. Out-of-rotation Pokémon come only from specific card or trainer effects that say so.
- **Type items (0.3):** 18 of the 66 Mart items are gated to a type; the rest are neutral. Normal has none. The full list is in [items.md](items.md), mapped from Battlegrounds' Tavern spells in [spells-bg.md](spells-bg.md).
- Example item families:
  - **Potions / Berries:** stat buffs.
  - **TMs:** permanently teach a keyword Ability to a Pokémon.
  - **Evolution Stones:** trigger stone evolutions (§8.3).
  - **Rare Candy:** instantly evolves one Pokémon (§8.4).
  - **Utility:** e.g. a Poké Ball (Discover a Pokémon), or an Escape Rope (refresh the shop for free).

---

## 8. Evolution

### 8.1 Methods
Every evolution branch has one **bespoke method**. A Pokémon that can evolve has exactly **one default branch, evolved by triple**. Other branches use other methods.

| Method | Trigger |
|---|---|
| **Triple (default)** | Own 3 copies of the same stage (board + hand): they merge into the default next stage. |
| **Stone** | Own 2 copies + the matching evolution item: they evolve into that item's branch **automatically**. |

**Evolution items count as "stones".** This covers the actual Evolution Stones (Fire, Water, Thunder, Leaf, Moon, Sun, Shiny, Dusk, Dawn, Ice) and the mainline held-item evolutions (Metal Coat, King's Rock, Dragon Scale, Razor Claw, Razor Fang, Protector, Electirizer, Magmarizer, Reaper Cloth, Upgrade, Dubious Disc, etc.). Every one of them is a consumable shop item that works the same way.

Mainline evolutions with no item (friendship, trade, level, location) **use the default triple**. There are no other methods.

**Reassigned stones:** branches with no mainline item reuse an existing stone, so that each branch has a distinct trigger:
- **Dawn Stone → Espeon**
- **Dusk Stone → Umbreon**
- **Moon Stone → Sylveon**

These stones keep their mainline uses too (Dawn: Gallade/Froslass, Dusk: Honchkrow/Mismagius, Moon: Clefable and others), so one stone can serve several lines.

**All-item lines:** if every real evolution of a Pokémon needs an item, its triple gives its **special form** (G-Max, Mega or regional), or **Shiny** if it has none.
- Eevee → triple → **G-Max Eevee**. All 8 Eeveelutions use their own stones.
- The same applies to Clefairy, Jigglypuff, Onix, Scyther and other all-item lines.
- **Exception, Pikachu:** triple → **Raichu**. The Thunder Stone → **Alolan Raichu**. The rule can be overridden line by line when the triple is more intuitive.

Example: **Kirlia** (mixed methods)
- Triple → **Gardevoir** (default)
- 2 Kirlia + **Dawn Stone** → **Gallade**

### 8.2 Triple evolution
- Only **identical cards at the same stage** count (2 Charmander + 1 Charmeleon is not a triple).
- The result goes to the **hand**.
- **Reward:** a **Present** card in your hand. Play it at any time, this turn or later, to Discover a Pokémon from **one badge higher** than your badge when you evolved (capped at Badge 6). Its badge is fixed then; the three options are drawn when it is opened. It takes up a hand slot.

### 8.3 Stone evolution
- When you have 2 copies of a stone-eligible Pokémon plus the matching stone, the evolution **triggers automatically**.
- It's **fully automatic, with no confirmation prompt**. It triggers the moment the condition is met (buying the second copy or the item).
- The stone determines the branch (Eevee + Water Stone → Vaporeon).
- **Reward:** a Present, the same as a triple.
- If the condition is met for more than one line at once, they resolve left to right (board first, then hand).

### 8.4 Rare Candy
- Instantly evolves **one** Pokémon into its **default** branch, with no Present.
- **It works on fully evolved Pokémon too:** they become their Mega/special form (the player picks if there are several), or go Shiny if they have none. The same rules as §8.5 apply, but with no Present.
- High item tier and rare.

### 8.5 Fully evolved and non-evolving Pokémon
Tripling a Pokémon that has no further evolution:
1. If it has **one** special form (Mega, G-Max or regional), it becomes that form.
2. If it has **several** (Charizard → Mega X / Mega Y, Mewtwo → Mega X / Mega Y), the **player picks**.
3. If it has **none**, it becomes **Shiny**: double base stats, doubled card text, shiny sprite.

These upgrades also give a Present.

**How a final was reached doesn't matter.** Finals reached by item (Gengar via Linking Cord, Vaporeon via Water Stone) triple into Mega/Shiny exactly like finals reached by triple.

**Terminal forms:** Megas, G-Max forms and Shinies are the end of the line, and extra copies just stack on the board. Regional forms reached by stone (e.g. Alolan Raichu) count as **normal finals**, so they can triple into Shiny.

**Mega/G-Max vs Shiny:**
- **Mega / G-Max** is its **own hand-designed card**, with tuned stats and a new effect. It's a flavorful sidegrade.
- **Shiny** is a **mechanical upgrade**: doubled base stats and doubled card text (like a BG golden).

### 8.6 Buff carry-over
The evolved form gets its **own base stats + the summed bonus stats** (gains beyond base) of every copy consumed. Taught Abilities (from TMs) carry over too.

---

## 9. AI Opponents

- Heuristic, rule-based bots with **Easy, Normal and Hard** difficulties.
- Each shop option is scored by:
  - Type synergy with the current board
  - Tempo (raw stats for the current badge)
  - Evolution progress (owned copies, held stones)
  - Economy (when to earn a badge or reroll)
- Difficulty controls scoring accuracy, how much rerolling they do, positioning skill and how sensibly they use their trainer skill.
- **Matchmaking:** a random opponent, avoiding the last 2 opponents faced where possible. With an odd number of trainers alive, one fights the **ghost** (final board) of the most recently eliminated trainer.
- **Ghosts are BG-style:** a ghost **can deal damage** to the live player but can't be eliminated again. A newer elimination replaces the current ghost.

---

## 10. Technical Notes

- **Stack (proposed):** TypeScript and a web framework of choice. All game logic lives in a pure, framework-independent core.
- **Deterministic combat sim:** seeded RNG, so combats can be replayed and tested.
- **Data-driven cards:** Pokémon, items, trainers and the type chart are defined in JSON/TS data files.
- **Sprites:** fetched from the PokeAPI sprites repo and cached locally. Includes shiny and Mega sprites.
- **Built:** the MVP prototype implements this document. See [prototype.md](prototype.md) for the architecture and the rule interpretations the code made.

---

## 11. MVP Scope

1. Core loop with 6 badges, shop, freeze, reroll, sell
2. Combat sim with the type chart and keyword Abilities
3. **Types:** 2 triangles (Fire/Water/Grass and Psychic/Fighting/Dark) plus the neutral Normal and Dragon. Electric/Flying/Ground is post-MVP, so lobby rotation is inactive in the MVP
   **Roster:** 137 cards, 21 per type at 2-3-4-5-4-3, full evolution lines only ([roster-mvp.md](roster-mvp.md))
4. Triple and stone evolution, Rare Candy, Megas/Shinies
5. 9 trainers
6. Normal-difficulty AI

Later: the full roster, Easy and Hard AI, stats screen and run history.

---

## 12. Open Questions (next round)

1. **Card design:** all 137 cards and the [items](items.md) are drafted and playable in the prototype. Next: playtesting, using the [balance report](balance-report.md) and the rule interpretations in [prototype.md](prototype.md) §3.
2. **Damage cap and timer values:** to tune in playtesting.
