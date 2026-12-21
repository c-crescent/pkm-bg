# Badge 7 Pokémon: plan

> **DRAFT (2026-12-21), for the user to verify.** Part of 0.8 ([roadmap.md](roadmap.md)). It reopens the locked "6 badges" (HANDOFF, Locked decisions) for cards only: players still earn up to Badge 6. Once everything here is in its home (types-bg.md, GDD §3.1 and §4.1, ai-plan.md), delete this plan.

## What the user set (2026-12-21)

- Badge 7 is the highest tier of power.
- **One card per type, Normal included.** With every type in, that makes 13: one for each of the 12 types and one for Normal.
- **They are never in the Mart.** A player gets one only through certain trainer skills, or by copying one that is already in a game (Escape Rope, the Battlegrounds Cry Foul).

## Modeled on Battlegrounds' Tier 7

Battlegrounds has 28 Tier 7 minions (13 current, 15 legacy), with at least one for every tribe. In Battlegrounds, too, they never appear in the Tavern unless an anomaly unlocks Tier 7. Players get them through Discovers ("Hallowed Ritual"), trinkets and hero powers ("Choose Your Champion"). This matches what the user set.

**Stats:** the game's Badge 6 averages 6.4/6.4, close to Battlegrounds' Tier 6 (6.0/6.6), so Tier 7 stats carry over as they are (about 10/10 to 15/30).

## Proposed cards

Each type copies its tribe's Tier 7 card, current pool first. Pokémon names are proposals: Badge 6 already uses most Legendaries, so these are ones still free.

| Type | Tribe | Battlegrounds original | Its effect, in the game's terms | Stats | Proposed Pokémon |
|---|---|---|---|---|---|
| Fire | Demons | Champion of Sargeras | Debut and Aftermath: Mart Pokémon have +12/+12 for the rest of the game. Feeds Incinerate. | 12/12 | Entei |
| Water | Naga | Sea Witch Zar'jira (legacy) | TM: choose a Pokémon in the Mart and get a copy of it. | 4/5 | Manaphy (Heart Swap) |
| Grass | Elementals | Stone Age Slab | Activate (₽0): the next Pokémon you buy this turn gets +30/+30, then doubles its stats. | 10/10 | Tapu Bulu |
| Fighting | Quilboar | Jailbird Juggernaut | Charge: summon a Golem with this Pokémon's stats, which attacks the target first. | 13/17 | Urshifu |
| Dark | Undead | Stitched Salvager | Prankster: knock out the Pokémon to its left. Aftermath: summon an exact copy of it. | 16/4 | Giratina |
| Flying | Pirates | Captain Sanders | Debut: make a friendly Pokémon of Badge 6 or lower Shiny. | 9/9 | Lugia |
| Electric | Murlocs | Futurefin | Rest: give this Pokémon's stats to the left-most Pokémon on your bench. | 17/23 | Regieleki |
| Bug | Beasts | Stalwart Kodo | After you summon another Pokémon in combat, give it double this one's maximum stats (3 times per combat). | 15/30 | Slither Wing |
| Dragon | Dragons | Obsidian Ravager | Charge: deal damage equal to its Atk to the target and a Pokémon next to it. | 11/11 | Rayquaza |
| Normal | Neutral | Highkeeper Ra | Debut, Aftermath and Charge: get a random Badge 6 Pokémon. | 6/6 | Meloetta |
| Steel (0.8) | Mechs | Polarizing Beatboxer | Whenever you Magnet Pull onto another Pokémon, it Magnet Pulls onto this one too. | 5/10 | Magearna |
| Psychic (0.9) | Aberrations | Sha of Fear | Whenever you use a Mart item, give your Pokémon +3/+3. Waits on the Deity question. | 10/13 | Mewtwo |
| Ground (0.10) | None | Designed with Ground | Ground's own mechanics aren't designed yet. | – | Groudon |

Alternatives, if a pick doesn't suit its type:
- **Grass:** Arcane Behemoth (Taunt; after you sell a Grass Pokémon, gain its stats) or Granite Guardian.
- **Dark:** Devourer of Souls (after a friendly Pokémon faints, gain its Aftermath).
- **Electric:** Tide Oracle Morgl.
- **Bug:** Papa Bear (whenever you summon a Bug, give it +8/+8).
- **Normal:** King Varian (when you sell it, Discover two Badge 6 Pokémon). Moira Bronzebeard (Debuts and Aftermaths trigger twice) would repeat Terapagos.

## How a player gets one

**Never:** the Mart, Discovers, rerolls, Presents, or "get a random X Pokémon" effects. All of these draw from the shared pool, which won't hold Badge 7 cards, so nothing has to change for them. A Present stays at Badge 6 or lower.

**Copies of one already in the game** work as they do today:
- Escape Rope, Nemona's Copycat, Lyra, Rosa, Sada, and Zinnia's summon copy.
- Copycat fills Mart slots from the pool, so a Badge 7 card isn't offered there unless the user wants an exception (question 3).

**New ways in** (the user picks which):
- **A new neutral trainer in 0.8** copying Choose Your Champion: "At the start of the game, Discover a Badge 7 Pokémon. You get it after you spend ₽60."
- **Dawn's Grand Festival** could have a Badge 7 among her three, arriving at Badge 6.
- **A Mart item** copying Hallowed Ritual ("Discover a Badge 7 Pokémon"), which is itself never in the Mart and comes only from a skill.

## Out of scope for now (user, 2026-12-21)

- **Lobby modifiers** could later put Badge 7 cards in the game like a normal badge, as Battlegrounds' anomalies unlock Tier 7. One could also let Serena Discover a Badge 7. Until then, Serena's Badge 6 Pokémon still Discovers another Badge 6.

## Rules to settle

1. **Pool:** Badge 7 cards have no copies in the shared pool. They are marked `special`. The card data already has that flag, but no card uses it yet, and `SHOP_CARDS` already leaves those cards out. Selling one returns nothing to the pool.
2. **Shiny:** 3 copies triple into a Shiny like any other card. Its Present is Badge 6, because the cap stays. Emma can make one Shiny. The Flying card can't, as in Battlegrounds.
3. **Badge gem:** the tier gem gets a 7-pointed shape and its own colour. The Pokédex gets a "Badge 7" filter and section.
4. **Bots:** value a Badge 7 card highly, and use the skills that get one. Builds don't count on one.
5. **Runaway:** none of the proposed cards has Runaway. If one gets it, ask about its animation (CLAUDE.md).
6. **Animations:** each card's own trigger gets the usual check in docs/animations-todo.md.

## Questions for the user

1. Are the proposed Battlegrounds originals right for each type, or should any use an alternative?
2. Are the Pokémon names right? Any Legendary already planned for Steel, Psychic or Ground's Mart cards should be kept free.
3. Which ways in: the new neutral trainer, Dawn, a Hallowed Ritual item, or others? Should Nemona's Copycat be able to offer a Badge 7?
4. Should Badge 7 be shown in the Pokédex from 0.8, or hidden until a player has seen one?
5. Do the three cards whose types aren't built yet (Steel, Psychic, Ground) arrive with their types, or are they drafted now?
