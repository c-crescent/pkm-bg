# Psychic plan (0.10): what we know

> **Research only, 2026-12-23.** No card, Pokémon or rule here is decided, and nothing is built. Battlegrounds names throughout. Card text is from `docs/reference/` (patch 37.2.2) unless a line says otherwise.

**In short:** Psychic's tribe is the Aberrations, and their two halves feed each other: discarding a card often makes the Deity bigger, and dying Aberrations wake it up in combat. The game already has most of the discard half. The Deity is new engine work.

## The Deity

A Deity is a token that waits off the field. "Deity (X)": after X of your Aberrations die in a combat, it awakens and joins the fight. Buffs like "give your Deity +4/+4" grow it while it sleeps. All three start at 1/1.

| Deity | Deaths needed | Effect | Golden |
|---|---|---|---|
| C'Thun | 4 | After this awakens, give its stats split amongst your other minions. | Gives double its stats |
| Y'Shaarj | 4 | Deathrattle: summon your first 2 Aberrations that died this combat, with their max stats (not Deities). | First 4 |
| N'Zoth | 3 | Taunt. Deathrattle: return to sleep. Reawakens after 3 friendly Aberrations die (not Deities). | Same text |

| Rule | How sure |
|---|---|
| The count is per combat, and the Deity appears where the latest Aberration died. | Confirmed: [Blizzard, 37.2][b372] |
| It is random at the start of the game; you don't choose. | Confirmed: [Blizzard, 36.6.1][b366] |
| Each player gets their own, so opponents can have different ones. | The [wiki][deity] and [Blizzard Watch][bw] say so. Blizzard only writes "your Deity". |
| Its stats last for the whole game. | Very likely, since most buffs happen between fights. No source says it outright. |
| Buffs it gets during combat last too. | **Not confirmed.** |
| What happens when the field is full. | **Not found.** |

**History:** added in September 2026 (patch 36.6) with C'Thun and Y'Shaarj, at 3 deaths each. It went up to 4 on 1 October, and N'Zoth arrived on 1 December (37.2) at 3.

## Discard

- **Outlets** pay with a card: "Activate (0): Discard a card to…". Five shop Aberrations have it, once per turn each.
- **Choose and discard:** two cards give you a pair when sold; using one discards the other.
- **Payoffs** trigger on every discard: Cutthroat K'Thir, Harbinger Aph'lass and Mindbender Ghur'sha. Tainted Tormentor counts every discard this game.
- **Fodder** wants to be discarded. **Growing Ooze** (2/1): "If you discard this, give your minions and Deity +2/+1. Improve future Growing Oozes. (Can't be tripled.)" It only comes from other cards; the wiki leaves it off the list of buyable minions. How much each one improves the next isn't stated.
- **Corrupted Coin** (spell, 2 Gold): "Gain 2 Gold. If you discard this, increase your maximum Gold by 2."

## The current pool

Left out: the Deities, tokens, Duos-only and Timewarped cards.

| Tier | Card | Stats | Text | Role |
|---|---|---|---|---|
| 1 | Joyous | 2/3 | Battlecry: Give your Deity +2/+1. | Deity |
| 1 | Zoatroid | 3/2 | When you sell this, get a 1/1 Tentacle. | Bodies |
| 2 | Brain Rotter | 3/4 | Activate (0): Discard a card to give your Deity +2/+2. | Outlet, Deity |
| 2 | Underrot Spawn | 2/1 | Deathrattle: Summon a 1/1 Tentacle. Give your minions +1 Attack. | Bodies |
| 2 | Wandering Willbreaker | 1/3 | When you sell this, get 2 random Tavern spells. When you cast one, discard the other. | Choose and discard |
| 3 | Abyssal Envoy | 2/2 | Activate (0): Discard a card to get a random Tavern spell. | Outlet |
| 3 | Drifting Sacrifice | 2/1 | Taunt, Reborn Deathrattle: Give your Deity +2/+1. | Deity, bodies |
| 3 | Erupting Eyestalk | 1/6 | Whenever you summon an Aberration, give this and your Deity +2/+1. | Deity |
| 3 | Faceless Necromancer | 5/1 | Reborn Activate (0): Discard a card to give your left-most Aberration Reborn until next turn. | Outlet, bodies |
| 4 | Cutthroat K'Thir | 4/4 | Whenever you discard a card, give this and your Deity +4/+4. | Discard payoff, Deity |
| 4 | Faceless Operative | 4/2 | When you sell this, get 2 random Aberrations. When you play one, discard the other. | Choose and discard |
| 4 | Mindbending Recruiter | 6/2 | Activate (0): Discard a card to get a random Aberration. | Outlet |
| 4 | Sickly Ooze | 4/6 | Rally: Get a Growing Ooze. | Fodder |
| 4 | Underrot Infestor | 6/4 | Deathrattle: Summon two 1/1 Tentacles. Give them this minion's Attack. | Bodies |
| 4 | Vindictive Preacher | 2/7 | Avenge (3): Give your Deity +7/+7. | Deity |
| 5 | Harbinger Aph'lass | 3/6 | Whenever you discard a card, give your Deity +1/+1 and improve this. | Discard payoff, Deity |
| 5 | Mindbender Ghur'sha | 3/9 | Whenever you discard a card, give your other minions +4/+4. | Discard payoff |
| 5 | Ominous Ooze | 5/3 | Battlecry and Deathrattle: Get a Growing Ooze. | Fodder |
| 5 | Shambling Shadowfiend | 4/8 | Activate (0): Discard a card and its neighbors. Gain 1 Gold for each discarded. | Outlet |
| 5 | Tainted Tormentor | 4/9 | Whenever you summon an Aberration, give it +3 Attack. (Improved by each card you've discarded this game!) | Discard count |
| 6 | Merciless Warden | 5/11 | Avenge (4): Deal damage equal to this minion's Attack to the highest-Health enemy minion. | Damage |
| 6 | The Shadow of Doubt | 10/10 | Whenever a card is added to your hand, give your Deity +5/+5. | Deity |
| 7 | Sha of Fear | 10/13 | Whenever you cast a Tavern spell, give your minions and Deity +3/+3. | Deity, spells |

**Against our layout**

| Tier | 1 | 2 | 3 | 4 | 5 | 6 | Total |
|---|---|---|---|---|---|---|---|
| Battlegrounds now | 2 | 3 | 4 | 6 | 5 | 2 | 22 |
| Our 21 | 2 | 3 | 4 | 5 | 4 | 3 | 21 |

It fits almost as it is: drop one Tier 4 and one Tier 5, and find one more Tier 6. Sha of Fear is the only Tier 7 Aberration, so it is the natural Badge 7 original.

**Removed in 37.2 but still in our legacy file:**

- **Spells:** Sludge Corrosion (1 Gold: minions +1/+1) and Energizing Chamber (1 Gold: Deity +7/+7). Both are cast twice if discarded.
- **Tier 6:** Dark Puppeteer, 8/4: "Deathrattle: Your Tavern spells give an extra +4 Health this game."
- **Discard:** Parasitic Fleshling (Tier 4), and Mysterious K'Thir and N'raqi Frostcaller (Tier 5).
- **Deity:** Vicious Mindslasher (Tier 3) and Faceless Converter (Tier 5).

## What wins in Battlegrounds

- The Growing Ooze build is the one the guides feature: make Oozes with Ominous Ooze and Sickly Ooze, discard them, and use Faceless Necromancer and Titus Rivendare to repeat Ominous Ooze ([BG Lab][lab]).
- [BattleBytes][bb] has Aberrations at 3.84 average place over 181 games, and the Ominous Ooze version at 3.12 over 51. Its players average 4.07, and it calls this early data.
- I found no numbers comparing the three Deities.

**Directions the pool supports** (my reading, not tested):

1. **Oozes:** discards that grow the whole field and the Deity.
2. **Deity:** put everything into one huge Deity (Cutthroat K'Thir, Harbinger Aph'lass, Vindictive Preacher, The Shadow of Doubt).
3. **Tentacles:** many small bodies, made big by Tainted Tormentor and Underrot Infestor. They also wake the Deity fast.

## What the game already has

| Piece | State |
|---|---|
| Discarding a card, and "whenever you discard" | Works (`Game.discard`), but no card uses the trigger now |
| "If you discard this" on a Pokémon | Works: the **Teleport** keyword |
| Sabrina | Benched. *Future Sight* is already Drest'agath's Incubate: 1 Gold, discard a card, get a random Aberration |
| Corrupted Coin | Built as **Odd Keystone**, Badge 5 |
| Activate, Avenge, Reborn until next turn | Work (Activate, Retaliate, Karen's skill) |
| Badge 7 | Mew is reserved |

The other Aberration hero in Battlegrounds is Kith'ix: "Dark Ritual (2 Gold): Get 2 random minions. When you play one, discard the other."

**The design from before 0.2** (in git history, commit 02c9eb9) copied the Aberrations' discards "without their Deity". Abra was the Growing Ooze ("Teleport: give your Psychic Pokémon +1/+1. Your future Abras give +1/+1 more"), the Ralts line the payoffs, and Spoink, Grumpig and Mewtwo the outlets.

## New engine work

**Deity (the big part)**

1. A Deity per player: which one, its Atk and HP, and whether it's Shiny. It has to be saved and carried into combat.
2. In combat: count Aberration deaths, awaken it in the right place, and settle what a full field does.
3. One effect each: C'Thun's split, Y'Shaarj's return of the fallen, N'Zoth going back to sleep.
4. A place on screen for your sleeping Deity and its count, and a way to see an opponent's.

**Discard (smaller)**

5. Activate has to ask which card to discard. Today it can only ask for a Pokémon on the field.
6. A count of cards discarded this game (Tainted Tormentor).
7. Linked pairs, where using one card discards the other (two cards, and Kith'ix).
8. "Whenever a card is added to your hand" for every kind of card, in combat too. Today only Pokémon trigger it (The Shadow of Doubt).

**Bots**

9. They don't plan discards at all. They need to know what to throw away, and to value a Deity they can't see on the field.

## To settle

1. **How a player gets a Deity:** random for each player (as in Battlegrounds), the same for the whole lobby, or chosen.
2. **Which Deities:** all three, or fewer to begin with.
3. **Who has one:** Psychic can be in the lobby without a player ever buying a Psychic card. Show the Deity to everyone, or only once they own one?
4. **A name** for the Deity keyword, and its Pokémon.
5. **Combat buffs and a full field,** since no source settles them.
6. **The card mapping,** which you give first for each type (types-bg.md, rule 5).

[b372]: https://hearthstone.blizzard.com/en-us/news/24316976/an-early-look-at-patch-372-battlegrounds-season-15-2v2-tavern-brawl-and-more
[b366]: https://hearthstone.blizzard.com/en-us/news/24302091
[deity]: https://hearthstone.wiki.gg/wiki/Battlegrounds/Deity
[bw]: https://blizzardwatch.com/2026/09/12/hearthstone-battlegrounds-aberrations/
[lab]: https://bg-lab.jp/en/decks/deck-89
[bb]: https://battlebytes.net/comps/aberration/
