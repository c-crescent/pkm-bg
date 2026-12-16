# Cards: Fire / Water / Grass triangle — Draft v0.3

> First playable slice, reworked for the locked mechanic matrix (GDD §6.4) and the names in GDD §6.3a. Names marked WIP there may still change.
> Stats are **Atk/HP**. All numbers are first-pass, to be tuned in playtesting.

---

## 1. Stat budget

**Text costs stats.** Each badge has a **budget** (Atk + HP) for a card with no text. A card with an effect gives up stats to match how strong the effect is.

| Badge | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Budget (vanilla) | 6 | 8 | 10 | 12 | 15 | 18 | 21 | 24 |

- **Rough effect costs:**
  - A small one-off effect: **−1 to −2**.
  - A repeating or scaling effect: **−2 to −4**.
  - A build-around or board-wide effect: **−4 to −6**.
- **Shiny:** doubled base stats and doubled text numbers.
- **Megas / G-Max:** hand-designed, at roughly the budget of 2 badges higher than the final they come from.

---

## 2. Mechanics used in this slice

| Type | Strong (payoffs live here) | Weak (shows up occasionally) |
|---|---|---|
| **Fire** | **Recoil**, **Rage** | Strike, Moxie |
| **Water** | **Rest**, **Absorb** | Anticipation, Toxic |
| **Grass** | **Send Out**, shop buffs (plain text) | Sturdy, Gems |

Dual-type cards may also use mechanics from their second type.

### Rules for the mechanics introduced here

| Name | Rule |
|---|---|
| **Recoil X: (effect)** | When you play this, your trainer takes X damage (armor first) and the effect happens. **Recoil can be lethal:** it can take you to 0 HP and eliminate you. A Fire **payoff** reads "Whenever you take Recoil damage, …". |
| **Rage: (effect)** | Triggers the first time this Pokémon takes damage each combat. |
| **Absorb** | When you play this, choose a Pokémon in the shop (frozen ones included). Remove it, and this Pokémon permanently gains its **current** Atk and HP, shop buffs included. The absorbed card goes back to the shared pool. |
| **Rest: (effect)** | End of Turn. |
| **Anticipation: (effect)** | Start of Turn. |
| **Send Out: (effect)** | When you play this from your hand. |
| **Shop buffs** | Plain text, e.g. "Pokémon in the shop have +1/+1 for the rest of the game." It applies to Pokémon already in the shop and to future ones. They keep the buff when bought. |
| **Gem** | A token card in hand: "Give a Pokémon +1/+1." Card effects can raise Gem value for the rest of the game (Fighting's specialty). |
| **Sturdy** | Reborn: the first time this faints, it returns with 1 HP. |
| **Toxic** | The first Pokémon this damages faints, then Toxic is lost. |

---

## 3. Fire — Recoil & Rage

*Burns itself to power up.* Fire pays the trainer's HP for tempo and gets stronger when hit.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Charmander | 1 | Fire | 3/2 | Rage: gain +2 Atk. |
| Chimchar | 1 | Fire | 2/2 | Recoil 1: give a friendly Fire Pokémon +3 Atk. |
| Scorbunny | 2 | Fire | 3/3 | Whenever you take Recoil damage, gain +1/+1. |
| Charmeleon | 3 | Fire | 5/3 | Rage: give your Fire Pokémon +2 Atk. |
| Monferno | 3 | Fire/Fighting | 4/4 | Recoil 2: gain +2/+2 and get a Gem. |
| Raboot | 4 | Fire | 5/5 | Whenever you take Recoil damage, give your other Fire Pokémon +1 Atk. |
| Charizard | 5 | Fire/Flying | 8/5 | Prankster: deal 4 damage to the enemy with the highest Atk. Rage: gain +4 Atk. |
| Infernape | 5 | Fire/Fighting | 7/6 | Strike: gain +2 Atk. Moxie: give your other Fire Pokémon +2 Atk. |
| Flareon | 5 | Fire | 9/4 | Whenever another friendly Fire Pokémon gains Atk, this gains the same amount. |
| Cinderace | 6 | Fire | 9/6 | Recoil 2: give your other Fire Pokémon +2/+2. |

**Special forms**

| Card | From | Type | Atk/HP | Text |
|---|---|---|---|---|
| Mega Charizard X | Charizard ×3 | Fire/Dragon | 12/10 | Sweep. Moxie: give your other Fire Pokémon +2 Atk. |
| Mega Charizard Y | Charizard ×3 | Fire/Flying | 14/8 | Prankster: deal 6 damage to each of the 2 highest-Atk enemies. |

Mega Charizard X becomes **Fire/Dragon**, since Dragon is now a neutral type and no longer dropped.

---

## 4. Water — Rest & Absorb

*The rising tide.* Water grows every turn and swallows Pokémon from the shop.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Magikarp | 1 | Water | 1/1 | *Splash.* No effect. (Three of them become a Badge 6 Gyarados.) |
| Totodile | 1 | Water | 2/3 | Rest: gain +1 Atk. |
| Quaxly | 2 | Water | 3/3 | Anticipation: give another friendly Water Pokémon +1/+1. |
| Froakie | 2 | Water | 2/2 | Absorb. |
| Croconaw | 3 | Water | 4/5 | Rest: gain +1/+1. If you have 3+ Water Pokémon, gain +2/+2 instead. |
| Quaxwell | 3 | Water | 4/4 | Rest: give a friendly Water or Fighting Pokémon +2 Atk. |
| Frogadier | 4 | Water | 4/4 | Absorb. Also give the absorbed stats to another friendly Water Pokémon. |
| Feraligatr | 5 | Water | 7/7 | Rest: give your Water Pokémon +1/+1. |
| Quaquaval | 5 | Water/Fighting | 7/6 | Strike: gain +1/+1. Rest: give your other Water Pokémon +1 Atk. |
| Vaporeon | 5 | Water | 4/9 | Whenever another friendly Pokémon Absorbs, this gains the same stats. |
| Greninja | 6 | Water/Dark | 8/6 | Toxic. Aftermath: give your Water Pokémon +2/+2. |
| Gyarados | 6 | Water/Flying | 10/7 | Prankster: enemies get −2 Atk. |
| **Kyogre** | 8 | Water | 10/10 | Your **Rest** effects trigger an extra time. |

---

## 5. Grass — Send Out & shop buffs

*Growth.* Every Pokémon played feeds the board, and the shop ripens.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Treecko | 1 | Grass | 2/3 | Send Out: get a Gem. |
| Rowlet | 1 | Grass/Flying | 2/2 | Sturdy. |
| Snivy | 2 | Grass | 2/4 | Send Out: Pokémon in the shop have +1/+1 for the rest of the game. |
| Grovyle | 3 | Grass | 4/5 | Send Out: give your other Grass Pokémon +1/+1. |
| Dartrix | 3 | Grass/Flying | 3/4 | Double Hit. |
| Servine | 4 | Grass | 4/6 | Whenever you buy a Pokémon, give it +1/+1. |
| Larvesta | 4 | Grass/Fire | 3/6 | Rage: give a friendly Fire Pokémon +2 Atk. |
| Sceptile | 5 | Grass | 7/7 | Send Out: give your other Grass Pokémon +2/+2. |
| Decidueye | 5 | Grass/Psychic | 6/6 | Sturdy. Send Out: give a friendly Pokémon Sturdy. |
| Leafeon | 5 | Grass | 6/7 | Send Out: Pokémon in the shop have +2/+2 for the rest of the game. |
| Serperior | 6 | Grass | 6/8 | Send Out: give your other Grass Pokémon +1/+1 for each Grass Pokémon you have. |
| **Volcarona** | 7 | Grass/Fire | 10/10 | Send Out: give your Grass and Fire Pokémon +3/+3. |

---

## 6. Normal — Eevee (neutral, always in pool)

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Eevee | 2 | Normal | 3/4 | Runaway: Discover an evolution item. |
| G-Max Eevee | Eevee ×3 | Normal | 8/8 | Rest: give your other Pokémon +2/+2. |

The other Eeveelutions (Jolteon, Espeon, Umbreon, Sylveon) will be designed with their triangles.

---

## 7. Budget check

| Badge | Budget | Cards (Atk+HP) |
|---|---|---|
| 1 | 6 | Magikarp 2*, Chimchar 4, Rowlet 4, Charmander 5, Totodile 5, Treecko 5 |
| 2 | 8 | Froakie 4†, Scorbunny 6, Quaxly 6, Snivy 6, Eevee 7 |
| 3 | 10 | Dartrix 7, Charmeleon 8, Monferno 8, Quaxwell 8, Croconaw 9, Grovyle 9 |
| 4 | 12 | Frogadier 8†, Larvesta 9, Raboot 10, Servine 10 |
| 5 | 15 | Charizard 13, Infernape 13, Quaquaval 13, Flareon 13, Vaporeon 13, Leafeon 13, Feraligatr 14, Sceptile 14, Decidueye 12 |
| 6 | 18 | Serperior 14, Greninja 14, Cinderace 15, Gyarados 17 |
| 7 | 21 | Volcarona 20 |
| 8 | 24 | Kyogre 20 |

\* Magikarp's value is the triple into Gyarados.
† Absorb cards have small bodies on purpose: they're expected to absorb roughly 6–10 stats when played.

---

## 8. Changes from v0.1

- **Fire** moved from Start of Combat to **Recoil and Rage**. Its payoff chain is Scorbunny → Raboot → Cinderace, and Flareon still copies Atk gains.
- **Water** gained **Absorb** (Froakie line, with Vaporeon as the payoff). Kyogre now doubles only **Rest** effects, which answers the old "cap it?" question.
- **Grass** lost its old Divine Shield cards. It now uses **Send Out** chains and **shop buffs** (Snivy, Servine, Leafeon).
- **Keywords renamed:** Sturdy now means Reborn (Rowlet, Decidueye), and Intimidate became plain Prankster text (Gyarados).
- **Eevee** is now Normal: Runaway Discovers an evolution item, which fits its stone-based evolutions.

## 9. Changes in v0.3

- **Recoil can be lethal** (decided).
- **Absorb** can target frozen shop Pokémon and takes their current stats, shop buffs included (decided).
- **Serperior** no longer doubles Send Out effects. That generic "double your Send Out effects" belongs on a **neutral Dragon card** instead (see roster-mvp.md, Druddigon). Serperior now scales with how many Grass Pokémon you have.

> **Note (roster v0.8):** Quaxly moved to Badge 2 (now 3/3). The roster v0.9 additions (MVP complete, full lines only) still need card text.

## 10. Open questions

1. **Teleport (discard)** is still unused. It's designed with the Psychic triangle (decided).
