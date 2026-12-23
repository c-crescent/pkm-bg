# Steel plan (0.9)

> **Draft for review, 2026-12-23. Battlegrounds names only; no Pokémon picked yet.** The 21 cards' open Tier 3 slot (Accord-o-Tron) and the support card (Kangor's Apprentice) are decided (user, 2026-12-23). Nothing is built. Card text and stats are from `docs/reference/` (patch 37.2.2, legacy marked).

**In short:** 21 cards on the 2-3-4-5-4-3 layout, with three builds: **Sanctify** (late game), **Magnetize** (mid to late) and **Automatons** (early to mid). Technical Element and Prosthetic Hand are already in the game and take two of the four Tier 3 slots, so 19 cards are new.

## Cards

S = Sanctify, M = Magnetize, A = Automatons, G = generic. The first letter is why the card is here.

| Tier | Battlegrounds card | Stats | Text | For |
|---|---|---|---|---|
| 1 | Cord Puller | 1/1 | Divine Shield. Deathrattle: Summon a 1/1 Microbot. | G, S |
| 1 | Lullabot | 2/2 | Magnetic. At the end of your turn, gain +1 Health. | M |
| 2 | Ancestral Automaton | 3/4 | Has +4/+2 for each other Ancestral Automaton you've summoned this game (wherever this is). | A |
| 2 | Annoy-o-Module | 2/4 | Magnetic. Divine Shield. Taunt. | S, M |
| 2 | Mechagnome Interpreter | 3/1 | Whenever you play or Magnetize a Mech, give it +3/+1. | M, G |
| 3 | Auto Assembler | 2/2 | Magnetic. Deathrattle: Summon an Ancestral Automaton. | A, M |
| 3 | Accord-o-Tron | 3/3 | Magnetic. At the start of your turn, gain 1 Gold. | G, M |
| 3 | Technical Element (built, Elemental/Mech) | 5/6 | Magnetic. Can Magnetize to both Mechs and Elementals. | M |
| 3 | Prosthetic Hand (built, Undead/Mech) | 3/1 | Magnetic. Reborn. Can Magnetize to Mechs or Undead. | M |
| 4 | Divine Sparkbot | 4/1 | Taunt. Divine Shield. Deathrattle: Get a Sanctify. | S |
| 4 | Hammer Hero | 4/4 | After a friendly minion loses Divine Shield, give your minions +1/+1. After you Magnetize, improve this. | S, M |
| 4 | Clunker Junker | 3/4 | Battlecry: Choose a friendly Mech. Discover a Mech to Magnetize to it. | M |
| 4 | Prototype Builder | 2/6 | Once you have space each combat, summon an Ancestral Automaton. Give it this minion's Bonus Keywords. | A |
| 4 | Enchanted Sentinel | 3/5 | Magnetic. Your Tavern spells give an extra +1/+1. | G, M |
| 5 | Junk Jouster | 5/5 | After you Magnetize a minion, give your minions +5/+5. | M |
| 5 | Scrap Scraper | 6/5 | Deathrattle: Get a random Magnetic Mech. | M |
| 5 | Holo Rover (legacy) | 4/6 | Divine Shield. Rally: Get a random Magnetic Mech. | M, S |
| 5 | Defense Mechanism | 3/10 | Taunt. Whenever this is attacked, give a different friendly minion Divine Shield. | S |
| 6 | Surging Sanctifier | 4/8 | Divine Shield. After you cast a spell on this, cast Sanctify. | S |
| 6 | Light Generator | 6/6 | After a friendly minion loses Divine Shield, your Tavern spells give an extra +2 Attack this game. | S |
| 6 | Utility Drone (legacy) | 4/5 | At the end of your turn, give your minions +4/+5 for each Magnetization they have. | M |

**Outside the 21:** Kangor's Apprentice as Normal's Steel support card (below), Polarizing Beatboxer (Tier 7, already built), and one token, Microbot.

## Builds

The numbers come from a throwaway copy of the engine. "Holds N/N" means the finished field draws with seven textless N/N minions.

- **Late test:** six turns from turn 11 at Tier 6.
- **Mid test:** three turns from turn 7 at Tier 4.
- Every piece is there from the start, so these are ceilings. They say nothing about how often a player finds the pieces.

### 1. Sanctify

Aim every spell at Surging Sanctifier. Each one casts Sanctify (+4/+2 to your minions with Divine Shield), and every shield lost in combat makes later Sanctifies bigger for the rest of the game.

- **Core:** Surging Sanctifier and Light Generator.
- **Helpers:** Annoy-o-Module (puts a shield on a Mech without one, Light Generator first), Divine Sparkbot, Holo Rover, Defense Mechanism, Cord Puller, cheap spells. Off-type: Balinda Stonehearth.
- **Late: holds 661/661,** the highest of any build. Without Surging Sanctifier 170, without Light Generator 138.
- **Weak spots:** both core cards are Tier 6, and it gains far more Attack than Health.

### 2. Magnetize

Every merge gives the whole field +5/+5, and Utility Drone pays again each turn for every merge so far.

- **Core:** Junk Jouster and Utility Drone, plus a feeder (Holo Rover or Scrap Scraper).
- **Helpers:** Mechagnome Interpreter, Clunker Junker, Hammer Hero, all seven Magnetic cards. Off-type: Drakkari Enchanter (Utility Drone twice).
- **Late: holds 299/299.** Without Junk Jouster 157, without Utility Drone 141, without both feeders 114.
- **It starts on either core card,** and Polarizing Beatboxer gives it a Tier 7 card to aim for.

### 3. Automatons

Every Ancestral Automaton summoned makes all of them bigger, wherever they are. All its pieces are Tier 4 or lower.

- **Core:** Ancestral Automaton, Auto Assembler and Prototype Builder.
- **Helpers:** Kangor's Apprentice, a second Auto Assembler, Titus Rivendare, Monstrous Macaw.
- **Mid: holds 45/45 from nothing,** or 61/61 with six Automatons summoned before turn 7.
- **Late: holds 59/59 from nothing,** or about 170/170 with 15 summoned before turn 11 and an Auto Assembler merged each turn. It should lead into one of the other two builds.
- **Closest to an existing build:** Eternal Knight has the same +4/+2, but counts deaths. This one counts summons, so it grows from turn 4 or so.

### Against the current builds

| Build | Late test |
|---|---|
| **Sanctify** | **661** |
| Crimson Vindicator | 594 |
| Fire-Forged Evoker | 392 |
| Goldrinn, the Great Wolf | 389 |
| **Magnetize** | **299** |
| Elder Moonbeast | 148 |
| **Automatons** (from nothing) | **59** |
| Eternal Knight | 26 |

In the mid test the best current field I tried held 43 (cheap Divine Shield minions with the Ballers), and Dragons at Tier 4 held 35. Those mid fields are my own guesses, except the Baller one.

By your bar for a new build: Sanctify passes on ceiling. Magnetize passes against most builds, but not the top three. Automatons passes on mid-game and ease, narrowly unless it starts early.

## Generic gaps

**Filled in the list above**

- **Economy:** no build card gives Gold, so Accord-o-Tron takes the last open Tier 3 slot (user, 2026-12-23). It is also a merge for Magnetize.
- **Mid-game glue:** Hammer Hero suits both Sanctify and Magnetize before Tier 5. Swapping it out took their shared Tier 4 field from 39 to 26.
- **Spell stats for other types:** Enchanted Sentinel. Sanctify itself doesn't need it.

**Filled outside the 21**

- **Normal's support card:** Kangor's Apprentice (Tier 5, 3/6): "Deathrattle: Summon plain copies of your first 2 Mechs that died this combat." It moves to Tier 4 (user, 2026-12-23), only when Steel is in the lobby, like the other support cards. Automatons drops from 45 to 26 in the mid test without it.

**Still open**

- **No general Mech finder.** Clunker Junker, Scrap Scraper and Holo Rover only find Magnetic Mechs, so nothing in Steel looks for Surging Sanctifier or Light Generator.
- **No Windfury or cleave.** Frantic Alarm-o-Bot (legacy, Tier 2, 4/4, Magnetic, Windfury) would fit, in place of Mechagnome Interpreter.
- **One Steel spell.** Sanctify is already in the game. Scavenge for Parts (legacy, Tier 4, 4 Gold: "At the end of your turn, get a random Magnetic minion. Lasts 3 turns.") would help Magnetize.

## Left out

| Card | Why |
|---|---|
| Deflect-o-Bot, Bot Launcher (Tier 3) | Only one slot was open. Accord-o-Tron took it. |
| Rescue Bot (Tier 4) | No build needs it. |
| Annoy-o-Troupe (legacy, Tier 5) | Holo Rover serves two builds and needs no extra token. |
| Moonsteel Juggernaut (legacy, Tier 6) | Close to Utility Drone in strength, but needs a token, and the data doesn't say how much it improves. |
| The Volumizers (legacy) | A second Magnetic build with three more tokens. |

## Engine work these cards need

1. **Magnetic has to carry text.** Today a merge passes on stats and keywords only. Lullabot, Accord-o-Tron, Auto Assembler and Enchanted Sentinel do nothing once merged without this.
2. Two new combat triggers: a friendly minion **loses Divine Shield**, and this minion **is attacked**.
3. A game-long count of Ancestral Automatons summoned.

## Still to settle

- **Sanctify's strength:** it tops every current build on paper. Suggested: keep the printed numbers and check with real games once the bots can play it.
- The gaps under "Still open" above.
