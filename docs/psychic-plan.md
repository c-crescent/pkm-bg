# Psychic plan (0.10)

> **The 21 cards, their Pokémon and the rules under "Settled" are locked by the user, 2026-12-23.** Everything else is a proposal. The engine for the Deity and the discards is built (PR 15; rules 51–59 in [prototype.md](prototype.md)); no card, item or trainer is. Everything outside the Pokémon section uses Battlegrounds names; card text is from `docs/reference/` (patch 37.2.2) unless a line says otherwise.

**In short:** Psychic copies the Aberrations: discard cards for power, and wake a Deity in combat. 21 cards on 2-3-4-5-4-3, all from the current Battlegrounds pool, with three builds: **Oozes**, **Big Deity** and **Tentacles**. Oozes and Tentacles hold up under all three Deities. Big Deity is only at its best with C'Thun.

## Settled (user, 2026-12-23)

1. **The lobby shares one random Deity.** I read this as the same kind for everyone, while each player grows their own copy.
2. **Buffs a Deity gets in combat are permanent.**
3. **With a full field, the Deity waits** and awakens in the next empty slot.
4. **Vindictive Preacher is out.**
5. **Tainted Tormentor moves to Tier 6 as a 6/11** (from Tier 5, 4/9), and its bonus goes from +3 to +5 Attack. "+5 attack" has to be the effect, since 6/11 already gives its own stats.
6. **Improving adds the same bonus again** for each discard: Growing Ooze +2/+1 (each one makes the next stronger), Harbinger Aph'lass +1/+1, Tainted Tormentor +5 Attack.
7. **The 21 cards below are locked.**
8. **Girafarig evolves into Farigiraf, with no exception to the cycle card rule.** To fit that, Faceless Operative is 4/3 (from 4/2), because Girafarig is a 1/3.
9. **The Pokémon for all 21 cards, Sha of Fear, the tokens and the Deities are locked** (see "Pokémon").

## The 21 cards

O = Oozes, D = Big Deity, T = Tentacles, G = generic.

| Tier | Card | Stats | Text | For |
|---|---|---|---|---|
| 1 | Joyous | 2/3 | Battlecry: Give your Deity +2/+1. | D |
| 1 | Zoatroid | 3/2 | When you sell this, get a 1/1 Tentacle. | G |
| 2 | Brain Rotter | 3/4 | Activate (0): Discard a card to give your Deity +2/+2. | D |
| 2 | Underrot Spawn | 2/1 | Deathrattle: Summon a 1/1 Tentacle. Give your minions +1 Attack. | T |
| 2 | Wandering Willbreaker | 1/3 | When you sell this, get 2 random Tavern spells. When you cast one, discard the other. | G |
| 3 | Abyssal Envoy | 2/2 | Activate (0): Discard a card to get a random Tavern spell. | D, G |
| 3 | Drifting Sacrifice | 2/1 | Taunt. Reborn. Deathrattle: Give your Deity +2/+1. | D, T |
| 3 | Erupting Eyestalk | 1/6 | Whenever you summon an Aberration, give this and your Deity +2/+1. | T |
| 3 | Faceless Necromancer | 5/1 | Reborn. Activate (0): Discard a card to give your left-most Aberration Reborn until next turn. | O, D, T |
| 4 | Cutthroat K'Thir | 4/4 | Whenever you discard a card, give this and your Deity +4/+4. | D, T |
| 4 | **Faceless Operative** | **4/3** | When you sell this, get 2 random Aberrations. When you play one, discard the other. | G |
| 4 | Mindbending Recruiter | 6/2 | Activate (0): Discard a card to get a random Aberration. | G |
| 4 | Sickly Ooze | 4/6 | Rally: Get a Growing Ooze. | O |
| 4 | Underrot Infestor | 6/4 | Deathrattle: Summon two 1/1 Tentacles. Give them this minion's Attack. | T |
| 5 | Harbinger Aph'lass | 3/6 | Whenever you discard a card, give your Deity +1/+1 and improve this. | D |
| 5 | Mindbender Ghur'sha | 3/9 | Whenever you discard a card, give your other minions +4/+4. | O, T |
| 5 | Ominous Ooze | 5/3 | Battlecry and Deathrattle: Get a Growing Ooze. | O |
| 5 | Shambling Shadowfiend | 4/8 | Activate (0): Discard a card and its neighbors. Gain 1 Gold for each discarded. | O, D, T |
| 6 | Merciless Warden | 5/11 | Avenge (4): Deal damage equal to this minion's Attack to the highest-Health enemy minion. | T |
| 6 | **Tainted Tormentor** | **6/11** | Whenever you summon an Aberration, give it **+5** Attack. (Improved by each card you've discarded this game!) | T |
| 6 | The Shadow of Doubt | 10/10 | Whenever a card is added to your hand, give your Deity +5/+5. | D |

**Tokens:** Tentacle (1/1), Growing Ooze (2/1) and the three Deities. **Tier 7:** Sha of Fear (10/13), the only Tier 7 Aberration: "Whenever you cast a Tavern spell, give your minions and Deity +3/+3."

## Pokémon

> **Settled (user, 2026-12-23).** Stats are the ones in the table above. None of these is in the game yet.

| Badge | Battlegrounds card | Stats | Pokémon | Why |
|---|---|---|---|---|
| 1 | Joyous | 2/3 | Ralts | It picks up the feelings of others, and good moods bring it out. |
| 1 | Zoatroid | 3/2 | Abra | It teleports away when sold and leaves an Unown behind. |
| 2 | Brain Rotter | 3/4 | Kirlia | Turns what you give up into power for the Deity. |
| 2 | Underrot Spawn | 2/1 | Inkay | Small and tentacled, like the original. |
| 2 | Wandering Willbreaker | 1/3 | Girafarig | Two heads, two items, and only one gets its way. |
| 3 | Abyssal Envoy | 2/2 | Elgyem | An alien visitor. |
| 3 | Drifting Sacrifice | 2/1 | Veluza | It sheds its own flesh and keeps going, which fits Sturdy and a gift to the Deity. |
| 3 | Erupting Eyestalk | 1/6 | Sigilyph | Covered in glyphs like Unown: it grows with each one that arrives. |
| 3 | Faceless Necromancer | 5/1 | Gothita | It stares at what others can't see, and calls a friend back. |
| 4 | Cutthroat K'Thir | 4/4 | Kadabra | Its power rises with every card thrown away. |
| 4 | Faceless Operative | **4/3** | Farigiraf | The same trick with two Pokémon. |
| 4 | Mindbending Recruiter | 6/2 | Gothorita | The hypnotist: it leads others to its side. |
| 4 | Sickly Ooze | 4/6 | Beheeyem | An alien that brings back specimens: a Solosis each time it attacks. |
| 4 | Underrot Infestor | 6/4 | Malamar | Inkay leaves one Unown behind, and Malamar leaves two. |
| 5 | Harbinger Aph'lass | 3/6 | Cosmog | A small nebula that gathers stardust, and the Deity grows with it. |
| 5 | Mindbender Ghur'sha | 3/9 | Gardevoir | Protects everyone else. It had this same effect before the rebase. |
| 5 | Ominous Ooze | 5/3 | Duosion | A cell that divides into Solosis. |
| 5 | Shambling Shadowfiend | 4/8 | Alakazam | The mind that makes the most of three cards at once. |
| 6 | Merciless Warden | 5/11 | Cosmoem | It stores energy without moving, then lets it out on the biggest enemy. |
| 6 | Tainted Tormentor | 6/11 | Reuniclus | Huge psychic arms that lend their strength to every arrival. |
| 6 | The Shadow of Doubt | 10/10 | Mewtwo | The biggest body in the type goes to its most famous Legendary. |
| 7 | Sha of Fear | 10/13 | Mew | Already reserved. |
| Token | Tentacle | 1/1 | Unown | A swarm of living letters. |
| Token | Growing Ooze | 2/1 | Solosis | A single cell. |
| Deity | C'Thun | 1/1 | Solgaleo | The sun: it shines on the whole field. |
| Deity | Y'Shaarj | 1/1 | Lunala | The moon, part Ghost in the games: it calls back the first to fall. |
| Deity | N'Zoth | 1/1 | Necrozma | It slept for ages after losing its light, and it wakes again. |

**The Deities are Solgaleo, Lunala and Necrozma, with Cosmog and Cosmoem added (user, 2026-12-23).** Cosmog and Cosmoem are two of the 21 cards, so that Solgaleo and Lunala have their earlier stages. They sit at Badges 5 and 6 because there are no Mart Legendaries below Badge 5.

**Lines:** Ralts → Kirlia → Gardevoir (Badges 1, 2, 5); Abra → Kadabra → Alakazam (1, 4, 5); Gothita → Gothorita (3, 4); Cosmog → Cosmoem (5, 6); Solosis (token) → Duosion → Reuniclus (5, 6); Inkay → Malamar (2, 4); Elgyem → Beheeyem (3, 4); Girafarig → Farigiraf (2, 4). Unown, Veluza, Sigilyph and Mewtwo don't evolve here.

**Checked against the rules:**
- No stage has less Atk or HP than the one before, and no earlier stage is missing.
- No Pokémon that stays on the field evolves into a cycle card. Girafarig and Farigiraf are both cards you sell.
- No Mart Legendary is below Badge 5.
- Deoxys and Jirachi, the spare Mythicals, stay free. Nothing here is part Ground or part Rock, so Lunatone, Solrock, Claydol and Iron Boulder stay with Ground.
- All are Psychic only (types-bg.md, rule 10), whatever their real types are.
- **Art:** the game's large renders exist for all 27, Shiny included, and I looked at each: `psychic/psychic-pokemon.png` in the project files.

**Good to know:**
- **Three Kadabra make an Alakazam,** a second way to the card every build leans on.
- **Three Cosmoem make a Shiny Cosmoem,** never a Solgaleo or Lunala: those are only Deities. Three Cosmog make a Cosmoem.
- **Gothitelle is out,** because Cosmog took its card. Three Gothorita make a Shiny.
- **Solosis can't be tripled,** as in Battlegrounds, so it never becomes a Duosion.
- **Three Unown make a Shiny Unown,** since Unown doesn't evolve (types-bg.md, rule 13). No cheap route from tokens to a Badge 4 card.
- **The Deities are Legendaries,** but tokens at 1/1. The Badge 5 rule for Legendaries is about Mart cards, as I read it.

## The Deity's name

> **Proposal, for the user to review.**

**Emissary.** In the games' lore, Solgaleo is an emissary of the sun and Lunala an emissary of the moon ([Bulbapedia][trio]). Necrozma isn't called one: it is "the Blinding One".

- **On the Deity:** "Emissary (4): awakens after 4 of your Psychic Pokémon faint in a combat." Necrozma's is Emissary (3).
- **On other cards:** "Give your Emissary +2/+1."
- **Also considered:** Guardian (plainer, but Alola's guardians are the Tapu) and Legend (too close to Legendary).

## Items

> **Proposal, for the user to review.** Only with Psychic in the lobby.

| Item | Badge | Cost | Text | Copied from |
|---|---|---|---|---|
| Odd Keystone | 5 | 2 | Gain ₽2. If you discard this, your maximum ₽ goes up by 2. | Corrupted Coin (already in the game's data) |
| Twisted Spoon | 4 | 1 | Give your Pokémon +1/+1. If you discard this, use it twice. | Sludge Corrosion (T4, legacy) |
| Sparkling Stone | 5 | 1 | Give your Emissary +7/+7. If you discard this, use it twice. | Energizing Chamber (T5, legacy) |

- Corrupted Coin is the only discard spell in the current Battlegrounds pool. The other two are cheap cards to discard, which the type is short of.
- **Tested** with one of them discarded every turn, in place of a Potion. This is a ceiling, since the Mart won't offer one each turn. "Mid" is the Badge 4 discard field.

| Holds (C'Thun / Y'Shaarj / N'Zoth) | With Potions | Twisted Spoon | Sparkling Stone |
|---|---|---|---|
| Mid | 37 / 23 / 59 | 43 / 32 / 62 | 52 / 27 / 59 |
| Tentacles | 146 / 205 / 196 | 158 / 229 / 208 | 180 / 205 / 196 |
| Oozes | 262 / 373 / 244 | 272 / 380 / 252 | 267 / 342 / 254 |
| Big Deity, with Mindbender Ghur'sha | 292 / 196 / 196 | 292 / 196 / 198 | 292 / 196 / 196 |

They help early and in Tentacles, and don't push the strongest fields higher. Oozes' drop to 342 is probably luck in the draws, since the item only adds stats.

## Trainers

> **Proposal, for the user to review.** Each copies a Battlegrounds hero power and has that hero's armor. None is in the game yet, except Sabrina, who is benched.

| Trainer | Kind | Skill | Text | Armor | Copied from |
|---|---|---|---|---|---|
| **Sabrina** (Psychic) | Active · ₽1 | *Future Sight* | Discard a card, then get a random Psychic Pokémon (at your badge or lower). | 10 | Drest'agath (Incubate) |
| **Olympia** (Psychic) | Active · ₽2 | *Twist of Fate* | Get 2 random Pokémon (at your badge or lower). When you play one, discard the other. | 8 | Kith'ix (Dark Ritual) |
| **Lillie** (Neutral) | Active · ₽2 | *Get in the Bag!* | Choose a Pokémon in the Mart. Set its Atk and HP to 2 and get it. | 14 | Xyrella (See the Light) |
| **Burnet** (Neutral) | Active · ₽1 | *Ultra Wormhole* | Refresh the Mart. It includes 2 Pokémon from a badge above yours. | 15 | Infinite Toki (Temporal Tavern) |
| **Acerola** (Neutral) | Active · ₽2 | *Acerola's Premonition* | Discover a plain copy of a Pokémon from your next opponent's field. | 18 | Scabbs Cutterbutter (I Spy) |

- **Olympia** is Kalos's Psychic Gym Leader, who sees the future and speaks of fate ([Bulbapedia][olympia]). She sees two futures, and only one happens. Her 2 Pokémon can be of any type, as in Battlegrounds. She needs Psychic in the lobby, and the engine already links cards this way (prototype.md, rule 59).
- **The three neutral ones** go with the Deities, all from Alola: Lillie looks after Cosmog, Burnet studies Ultra Wormholes, and Acerola is a trial captain.
- **All three neutral ones are active.** For a passive one, Lillie could copy Loh instead: *Lillie's Full Force*, "After 15 friendly Pokémon attack, get a Present" (armor 19).
- **Art:** TCGdex has cards of all four. Olympia and Burnet have one printing each there, so their skill art needs another card (Ultra Space for Burnet).

## Builds

Tested in a throwaway copy of the engine. "Holds N" means the grown field draws with seven textless N/N minions.

- **Late test:** six turns from turn 11 at Tier 6. **Mid test:** three turns from turn 7 at Tier 4.
- Every piece is there from the start, so these are ceilings. No whole games were played.
- The Deity starts at 1/1 and no card has been discarded yet, so a real game would be further along.

| Late test | C'Thun | Y'Shaarj | N'Zoth |
|---|---|---|---|
| **Oozes** | 262 | 373 | 244 |
| **Big Deity**, all in | 444 | 149 | 149 |
| **Big Deity**, with Mindbender Ghur'sha | 292 | 196 | 196 |
| **Tentacles** | 146 | 205 | 195 |

For scale, in the same test: Crimson Vindicator 540, Fire-Forged Evoker 394, Goldrinn 361, Utility Drone 118. By your bar, each build has a higher ceiling than some current builds under every Deity, but not than the top three.

### 1. Oozes

Make Growing Oozes, discard them, and every one makes the next one bigger, for the whole field and the Deity.

- **Core:** Ominous Ooze, Shambling Shadowfiend, Mindbender Ghur'sha.
- **Field tested:** Ominous Ooze, Sickly Ooze, Faceless Necromancer, Shambling Shadowfiend, Mindbender Ghur'sha, Titus Rivendare. It buys and sells another Ominous Ooze each turn.
- **Under C'Thun (262), without:** Shambling Shadowfiend 59, Faceless Necromancer 132, Titus Rivendare 158, Ominous Ooze 175, Sickly Ooze 175, Mindbender Ghur'sha 211.
- **Monstrous Macaw instead of Mindbender Ghur'sha** is better under C'Thun and N'Zoth (312 and 311), and a little worse under Y'Shaarj (346).
- **By Deity:** best with Y'Shaarj, probably because it brings back early bodies such as Ominous Ooze.

### 2. Big Deity

Every discard goes into one huge Deity.

- **Core:** Harbinger Aph'lass, The Shadow of Doubt, Shambling Shadowfiend.
- **Field tested, all in:** those three with Abyssal Envoy, Faceless Necromancer and Brain Rotter. It buys and sells two Faceless Operatives each turn. The Deity reaches about 890/890.
- **Under C'Thun (444), without:** Harbinger Aph'lass 111, Shambling Shadowfiend 221, Faceless Necromancer 232, The Shadow of Doubt 339.
- **By Deity:** C'Thun shares those stats with the whole field. Y'Shaarj and N'Zoth are one big body among weak ones, so the build falls to a third.
- **The answer under those two:** Cutthroat K'Thir and Mindbender Ghur'sha for Abyssal Envoy and Brain Rotter (196). There, Mindbender Ghur'sha carries it: leaving out Harbinger Aph'lass or The Shadow of Doubt changes nothing. So this is really a C'Thun build.

### 3. Tentacles

Discards make the field big, and every body that falls leaves more behind and brings the Deity closer.

- **Core:** Underrot Infestor, Tainted Tormentor, Shambling Shadowfiend, with Mindbender Ghur'sha.
- **Field tested:** those four with Cutthroat K'Thir and Faceless Necromancer. It buys and sells a Faceless Operative each turn.
- **Under N'Zoth (195), without:** Shambling Shadowfiend 74, Mindbender Ghur'sha 97, Tainted Tormentor 103, Underrot Infestor 103.
- **By Deity:** N'Zoth gains most from Tainted Tormentor, because more bodies wake it again. Under Y'Shaarj, Tainted Tormentor adds little (205 with it, 196 without).
- **Merciless Warden** isn't in the best field. With two Underrot Infestors it helped only under Y'Shaarj.

### The early game

| Mid test | C'Thun | Y'Shaarj | N'Zoth |
|---|---|---|---|
| Discards: Cutthroat K'Thir, Sickly Ooze, Faceless Necromancer, Mindbending Recruiter, Drifting Sacrifice, Underrot Infestor | 38 | 29 | 48 |
| Deaths: 2 Underrot Infestor, Erupting Eyestalk, Underrot Spawn, Drifting Sacrifice, Faceless Necromancer | 18 | 16 | 26 |

A current Dragon field held 36 here, and Ancestral Automatons 32. Cutthroat K'Thir is the key: without it a similar field falls from 37 to 14. All three builds can start from the first field.

### What the shared Deity changes

- Everyone knows the Deity from turn 1, so it steers the lobby: C'Thun towards Big Deity, Y'Shaarj towards Oozes. N'Zoth favors neither strongly.
- Its worst case is several players in the same build under C'Thun, all wanting Harbinger Aph'lass.

## Generic gaps

**Covered:** money (Shambling Shadowfiend, Zoatroid's Tentacle to sell or discard) and finding pieces (Mindbending Recruiter, Faceless Operative, and Sabrina's skill).

**Open**

- **One card carries every build.** Without Shambling Shadowfiend, Oozes drops from 262 to 59 under C'Thun. It is the only card that discards more than one a turn, and it is Tier 5.
- **Nothing makes fodder before Tier 4** except Zoatroid's Tentacle. The two extra items proposed above start at Badges 4 and 5, so they help the middle of the game, not the start.
- **No Divine Shield, Windfury, Venomous or cleave.**
- **No Normal support card yet.** The other types each have one at Tier 4. Khadgar (legacy, Tier 3, 2/2: "Your cards that summon minions summon twice as many") would suit Tentacles. Not tested.

## Watch

- **Pairs of Harbinger Aph'lass.** Two of them with two Shambling Shadowfiends and two Faceless Necromancers hold 790 / 393 / 785 (C'Thun / Y'Shaarj / N'Zoth), above every current build under C'Thun and N'Zoth. Its bonus grows with every discard and has no limit.
- **Tainted Tormentor** needs its +5 step: at +1 it adds almost nothing except under N'Zoth.

## The Deity in Battlegrounds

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
| Each player gets their own, so opponents can have different ones. | The [wiki][deity] and [Blizzard Watch][bw] say so. **Ours differs:** the lobby shares one (user). |
| Its stats last for the whole game, combat buffs included. | No source says it outright. Ours do (user). |
| What happens when the field is full. | Not found. Ours waits (user). |

**History:** added in September 2026 (patch 36.6) with C'Thun and Y'Shaarj, at 3 deaths each. It went up to 4 on 1 October, and N'Zoth arrived on 1 December (37.2) at 3.

## Discard in Battlegrounds

- **Outlets** pay with a card: "Activate (0): Discard a card to…". Five shop Aberrations have it, once per turn each.
- **Choose and discard:** two cards give you a pair when sold; using one discards the other.
- **Payoffs** trigger on every discard: Cutthroat K'Thir, Harbinger Aph'lass and Mindbender Ghur'sha. Tainted Tormentor counts every discard this game.
- **Fodder** wants to be discarded. **Growing Ooze** (2/1): "If you discard this, give your minions and Deity +2/+1. Improve future Growing Oozes. (Can't be tripled.)" It only comes from other cards; the wiki leaves it off the list of buyable minions. How much each one improves the next isn't stated; ours adds +2/+1 (user).
- **Corrupted Coin** (spell, 2 Gold): "Gain 2 Gold. If you discard this, increase your maximum Gold by 2."

## What we left out

Battlegrounds has 22 shop Aberrations up to Tier 6, at 2-3-4-6-5-2. Dropping Vindictive Preacher (Tier 4, 2/7: "Avenge (3): Give your Deity +7/+7") and moving Tainted Tormentor gives our 21. Duos-only and Timewarped cards don't count.

**Removed in 37.2 but still in our legacy file:**

- **Spells:** Sludge Corrosion (1 Gold: minions +1/+1) and Energizing Chamber (1 Gold: Deity +7/+7). Both are cast twice if discarded.
- **Tier 6:** Dark Puppeteer, 8/4: "Deathrattle: Your Tavern spells give an extra +4 Health this game."
- **Discard:** Parasitic Fleshling (Tier 4), and Mysterious K'Thir and N'raqi Frostcaller (Tier 5).
- **Deity:** Vicious Mindslasher (Tier 3) and Faceless Converter (Tier 5).

## What wins in Battlegrounds

- The Growing Ooze build is the one the guides feature: make Oozes with Ominous Ooze and Sickly Ooze, discard them, and use Faceless Necromancer and Titus Rivendare to repeat Ominous Ooze ([BG Lab][lab]).
- [BattleBytes][bb] has Aberrations at 3.84 average place over 181 games, and the Ominous Ooze version at 3.12 over 51. Its players average 4.07, and it calls this early data.
- I found no numbers comparing the three Deities.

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

The Deity and the discards are built (PR 15). Its rules 54–59 are readings for the user to review. The Deities still use their Battlegrounds names and Unown's picture there.

**Bots**

They only pick a card they can spare, and don't plan discards. They need to know what to throw away, and to value a Deity they can't see on the field.

## To settle

1. **Does playing an Aberration count as summoning it?** Working assumption: no, as in our game today (Golisopod's rule), and the tests follow that. It is the user's to change. It matters for Erupting Eyestalk and Tainted Tormentor.
2. **The open gaps** above, and Harbinger Aph'lass if pairs prove too strong.
3. **The Deity's name, the items and the trainers** proposed above.

## How it was tested

The scripts are in the project files, `psychic/lab/`. The prototype splits C'Thun's stats evenly, counts a Reborn minion's two deaths as two, and doesn't cover Golden Deities or Sha of Fear.

[b372]: https://hearthstone.blizzard.com/en-us/news/24316976/an-early-look-at-patch-372-battlegrounds-season-15-2v2-tavern-brawl-and-more
[b366]: https://hearthstone.blizzard.com/en-us/news/24302091
[deity]: https://hearthstone.wiki.gg/wiki/Battlegrounds/Deity
[trio]: https://bulbapedia.bulbagarden.net/wiki/Light%20trio
[olympia]: https://bulbapedia.bulbagarden.net/wiki/Olympia
[bw]: https://blizzardwatch.com/2026/09/12/hearthstone-battlegrounds-aberrations/
[lab]: https://bg-lab.jp/en/decks/deck-89
[bb]: https://battlebytes.net/comps/aberration/
