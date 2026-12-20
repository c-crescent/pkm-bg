# Electric (Murlocs, 0.5, built, not released)

> Electric copies Battlegrounds' Murlocs (user). The cards, builds and trainers are the user's picks; stats and text copy the Battlegrounds card (`docs/reference/`), in the game's terms. The Pokémon mapping is approved (user, 2026-12-20). Electric is built (2026-12-20) but not released: the card table now lives in [types-bg.md](types-bg.md), and this file keeps the plan and the reasons.

## Builds

1. **Hand buffing and summoning.** Keep the important buff targets in hand, so they can be summoned each combat.
   - Buff the hand: Young Murk-Eye + Ambitious Recruit; Twilight Tidehunter; Bream Counter grows by itself.
   - Summon: Diremuck Forager, Flighty Scout, Bassgill.
   - Scale: Choral Mrrrglr, Costume Enthusiast.
2. **End-of-turn Debuts.** Young Murk-Eye + Hackerfin, or other Debut buffs.
   - Keywords for Hackerfin: Bubble Gunner, Apprentice of Sefin.
   - Extra: Drampa (Debuts trigger twice) and Castform (Rests trigger twice).
3. **APM cycling.** Play and sell many cheap cards.
   - Engine: Gorloc Gardener, for a Mart item every 3 Pokémon played.
   - Scale: Primitive Painter, with cycle buffs and Mart items on the board. Shoalfin Mystic improves the items.
   - Find more: Tad, Primalfin Lookout.

## Cards

21 cards at 2-3-4-5-4-3. **Role** is for the cycle rule: a board card must not evolve into a cycle card. "Both" has a Debut and an Aftermath; treat it as cycle when choosing lines, unless the user says otherwise.

| Badge | Pokémon | Battlegrounds card | Atk/HP | Text | Role |
|---|---|---|---|---|---|
| 1 | Elekid | Bubble Gunner | 2/2 | Debut: gain a random combat keyword. | Cycle |
| 1 | Shinx | Flighty Scout | 3/3 | Prankster: if this is in your hand, summon a copy of it. | Hand |
| 2 | Pichu | Tad | 2/2 | Runaway: get a random Electric Pokémon. | Cycle |
| 2 | Tadbulb | Shoalfin Mystic | 3/3 | Runaway: your Mart items give an extra +1/+1 for the rest of the game. | Cycle |
| 2 | Mareep | Coldlight Seer (legacy) | 2/3 | Debut: give your other Electric Pokémon +2 HP. | Cycle |
| 3 | Pincurchin | Bassgill (legacy) | 5/2 | Aftermath: summon the Electric Pokémon with the most HP from your hand, for this combat only. | Board |
| 3 | Luxio | Diremuck Forager | 4/5 | Once you have room each combat, summon the Electric Pokémon with the most Atk from your hand, for this combat only. | Board |
| 3 | Morpeko | Gormling Gourmet | 3/3 | Taunt. Debut and Aftermath: get a Big Malasada. | Both |
| 3 | Yamper | Coldlight Diver (legacy) | 1/1 | Debut and Aftermath: get a random Badge 1 Mart item. | Both |
| 4 | Zeraora | Bream Counter | 6/6 | While this is in your hand, after you play an Electric Pokémon, gain +6/+6. | Hand |
| 4 | Electabuzz | Apprentice of Sefin | 4/4 | Rest: gain +2/+2 and a random combat keyword. | Board |
| 4 | Pikachu | Deepwater Chieftain | 3/2 | Debut and Aftermath: get a Cell Battery (see Items). | Both |
| 4 | Raikou | Ambitious Recruit | 6/6 | Debut: give a Pokémon in your hand +6/+6. Improves by +4/+4 for each Mart item you've used this turn. | Cycle |
| 4 | Flaaffy | Twilight Tidehunter (legacy) | 3/7 | Whenever you use an item on this, give the left-most Pokémon in your hand +9/+9. | Board |
| 5 | Bellibolt | Gorloc Gardener | 4/6 | After you play 3 Pokémon, get a random Badge 3 Mart item. | Board |
| 5 | Luxray | Costume Enthusiast | 4/5 | Stalwart. Prankster: gain the Atk of the Pokémon in your hand with the most Atk. | Board |
| 5 | Boltund | Primalfin Lookout | 3/2 | Debut: if you have another Electric Pokémon, Discover an Electric Pokémon. | Cycle |
| 5 | Raichu | Hackerfin | 5/3 | Debut: give your other Pokémon +3/+2. Repeat for each different combat keyword on your field. | Cycle |
| 6 | Xurkitree | Choral Mrrrglr | 6/6 | Prankster: gain the Atk and HP of all the Pokémon in your hand. | Board |
| 6 | Electivire | Young Murk-Eye | 8/5 | Rest: trigger the Debuts of adjacent Pokémon. | Board |
| 6 | Ampharos | Primitive Painter | 3/7 | After you play a card of Badge 3 or lower, give your Electric Pokémon +4/+4. | Board |

**Decided (user, 2026-12-20):** Ambitious Recruit takes Captain Cookie's slot. Captain Cookie is out, so Flying's list doesn't change and no Electric card has a second type.

### Pokémon mapping (approved)

**Lines:** every stage is used, no stage loses Atk or HP, and no board card evolves into a cycle card.

| Line | Badges | Atk/HP | Roles | Why |
|---|---|---|---|---|
| Elekid → Electabuzz → Electivire | 1, 4, 6 | 2/2, 4/4, 8/5 | Cycle, board, board | The first two gain random keywords. Electivire has two tails, one for each neighbour whose Debut it triggers |
| Shinx → Luxio → Luxray | 1, 3, 5 | 3/3, 4/5, 4/5 | Hand, board, board | The hand line. Luxray sees through things, so it can read your hand |
| Pichu → Pikachu → Raichu | 2, 4, 5 | 2/2, 3/2, 5/3 | Cycle, both, cycle | The cycle line: find Electric Pokémon, then buff the field |
| Mareep → Flaaffy → Ampharos | 2, 4, 6 | 2/3, 3/7, 3/7 | Cycle, board, board | The support line: each stage buffs others. Ampharos is a beacon |
| Tadbulb → Bellibolt | 2, 5 | 3/3, 4/6 | Cycle, board | The item line: better Mart items, then more of them. Bellibolt is Iono's partner |
| Yamper → Boltund | 3, 5 | 1/1, 3/2 | Both, cycle | Yamper fetches items, Boltund fetches Pokémon |

**Single cards:**

- **Pincurchin** (Badge 3, 5/2): high Attack and low HP in the real games too. It replaced Regieleki (user, 2026-12-20).
- **Morpeko** (Badge 3): always hungry, and it gives a Big Malasada.
- **Zeraora** (Badge 4): it can't make electricity and stores it from outside, as this grows in your hand.
- **Raikou** (Badge 4): passes its charge to a Pokémon in your hand.
- **Xurkitree** (Badge 6, Electric's boss): drains power from everything around it, as this takes the stats of your whole hand.

Morpeko is really Electric/Dark, but it is Electric only here, because its original is only a Murloc (types-bg.md, rule 10). The Magnemite line is left free for Steel.

## Items

- **Deepwater Clan** is already built as **Earth Plate** (Badge 4, ₽2: give a Pokémon +2/+2, and your Ground Pokémon +2/+2). It becomes Electric's **Cell Battery** (user, 2026-12-20): give a Pokémon +2/+2, and your Electric Pokémon +2/+2.
- **Cloning Conch** is already built as **Soft Sand** (Badge 4, ₽4: a random Ground Pokémon and a copy of it). It becomes Electric's **Electric Memory** (user, 2026-12-20): get a random Electric Pokémon and a copy of it.
- **Dragonstorm** is built as today's Cell Battery (Badge 6, ₽3: give your Electric Pokémon "Rest: gain +2/+2"). Battlegrounds' Dragons are now our Dragons (user, 2026-12-20), so it stops being an Electric item, and the name goes to the Badge 4 item. It is out of the game now (0.5), parked for Dragon (0.7).
- Seafood Stew (**Big Malasada**) is in the Mart already.

## Trainers

| Trainer | Kind | Skill | Effect | Armor | Copied from |
|---|---|---|---|---|---|
| Elesa | Passive | *Highway Star* | After you sell 5 Pokémon (sales made by items count too), get a random Electric Pokémon (at your current badge or lower). (5 left!) | 12 | Fungalmancer Flurgl, Gone Fishing |
| Iono | Active · ₽0 | *Electric Streamer* | Opens on turn 4: choose a Pokémon in the Mart, then Discover an Electric Pokémon to replace it. | 15 | Not recorded |

Iono's skill replaces *Volt Switch*, which the GDD and trainers-todo still list.

## New for the engine (built)

- **Summoning from the hand in combat** (Flighty Scout, Bassgill, Diremuck Forager), and reading the hand at the start of combat (Choral Mrrrglr, Costume Enthusiast). Combat used to look at the hand only to show cards gained. Ghosts have no owner, so they have no hand either.
- **Buffing and growing Pokémon in the hand** (Bream Counter, Twilight Tidehunter, Ambitious Recruit).
- **Triggering a neighbour's Debut** without playing it (Young Murk-Eye), including Debuts that Discover or need a target.
- **Gaining a random combat keyword** (Bubble Gunner, Apprentice of Sefin).

## Runaway animations

Tadbulb (Shoalfin Mystic) gets its own; Pichu (Tad) doesn't (user, 2026-12-20). It is short: Tadbulb pops like a bubble, and a small spark runs to the items in the Mart. Built and recorded in [animations-todo.md](animations-todo.md), along with the summon from the hand.

## Rules (user, 2026-12-20)

1. **Random combat keywords** (Elekid, Electabuzz): Stalwart, Sturdy, Toxic, Double Hit, Taunt or Resilient. Never Spread.
2. **"A card of Badge 3 or lower"** (Ampharos): Gems and TMs count. A Present counts by its own badge, which it already has (one above yours when you earned it), so only a Badge 2 or 3 Present counts.

## Normal's support card (Badge 4)

Copied from Kelp Keeper (Tier 4, 5/5, legacy), changed by the user: it costs ₽0 instead of ₽1, and it triggers only Electric Debuts.

| Badge | Pokémon | Atk/HP | Text |
|---|---|---|---|
| 4 | Audino | 5/5 | Activate (₽0): trigger a friendly Electric Pokémon's Debut. |

- It is Normal only and appears only when Electric is in the lobby, like the other support cards. The original is a Murloc.
- Activate works once per turn, and again when the Pokémon becomes Shiny (types-bg.md, Flying).
- It supports build 2 beside Electivire, and needs the same engine work: triggering a Debut without playing the card.

No questions are open (2026-12-20).

Ground will be a type that is only in this game, with no Battlegrounds tribe ([types-bg.md](types-bg.md), rule 12).
