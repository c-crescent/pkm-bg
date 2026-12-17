# Cards: Normal / Dragon (neutral types) — Draft v0.2

> The two neutral types, always in the pool. The stat budget, Shiny and Mega rules are in [cards-fire-water-grass.md](cards-fire-water-grass.md) §1. Eevee's card is in that file too.
> Stats are **Atk/HP**. All numbers are first-pass. Check this file with `python3 tools/cards_check.py`.

---

## 1. Mechanics used here

| Type | Strong (payoffs live here) | Weak (shows up occasionally) |
|---|---|---|
| **Normal** | **Training**, **Runaway** | Rest, Magic Guard |
| **Dragon** | **Moxie**, **Sweep** | Prankster, Recoil |

Dual-type cards may also use mechanics from their other type. Teleport, Sturdy, Strike and the other shared rules are in [cards-psychic-fighting-dark.md](cards-psychic-fighting-dark.md) §1.

### Rules (draft)

| Name | Rule |
|---|---|
| **Runaway: (effect)** | When you sell this. You still get the normal 1 money. |
| **Training (goal): (reward)** | Progress counts while this is on your board and carries over between turns. The reward is paid once. |
| **Moxie: (effect)** | After this makes an enemy faint by attacking. It triggers **at most once per attack**, even if Sweep makes several enemies faint (decided). |
| **Sweep** | Also damages the Pokémon next to the target. |
| **Magic Guard** | Takes no effect damage, only attack damage. |
| **Items** | "Buy an item" means an item from the shop's item slot. Gems and items you get for free don't count. |

---

## 2. Normal — Training & Runaway

*Generalists.* Finish small goals and sell for value.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Pidgey | 1 | Normal/Flying | 2/2 | Runaway: give the Pokémon in your current shop +1/+1. |
| Meowth | 1 | Normal | 2/2 | Runaway: gain 1 extra money. |
| Lillipup | 2 | Normal | 2/3 | Follow Me. Training (buy 4 Pokémon): gain +3/+3. |
| Slakoth | 2 | Normal | 3/3 | Rest: if you didn't reroll this turn, gain +1/+1. |
| Pidgeotto | 3 | Normal/Flying | 3/3 | Runaway: give your Normal and Flying Pokémon +1/+1. Your future Pidgeottos give +1/+1 more. |
| Persian | 3 | Normal | 4/3 | The first time you sell a Pokémon each turn, gain 1 extra money. |
| Porygon | 3 | Normal | 4/4 | Training (buy 2 items): get an Up-Grade. |
| Lickitung | 3 | Normal | 2/4 | Follow Me. Rest: give adjacent Pokémon +1/+1. |
| Pidgeot | 4 | Normal/Flying | 4/4 | Double Hit. Prankster: give your Normal and Flying Pokémon +2 Atk. |
| Herdier | 4 | Normal | 4/5 | Follow Me. Training (play 5 Pokémon): give your Normal Pokémon +2/+2. |
| Vigoroth | 4 | Normal | 4/5 | Whenever you reroll, gain +1 Atk. |
| Porygon2 | 4 | Normal | 5/5 | Training (buy 3 items): get a Dubious Disc. |
| Smeargle | 4 | Normal | 4/4 | Training (sell 3 Pokémon): get a base copy of your left-most Pokémon. |
| Stoutland | 5 | Normal | 6/5 | Whenever you complete a Training, give your Pokémon +2/+2. |
| Porygon-Z | 5 | Normal | 6/5 | Whenever you buy an item, gain +2/+2. |
| Lickilicky | 5 | Normal | 5/6 | Rest: give adjacent Pokémon +2/+2. |
| Drampa | 5 | Normal/Dragon | 5/6 | Whenever you sell a Pokémon, give your Normal and Dragon Pokémon +1/+1. |
| Slaking | 6 | Normal | 8/7 | Magic Guard. Rest: gain +2/+2 for each 1 unspent money (max 3). |
| **Terapagos** | 6 | Normal | 7/7 | Training (play Pokémon of 5 different types): give your Pokémon +6/+6. |
| **Regigigas** | 6 | Normal | 7/7 | Training (fight 3 combats): gain +12/+12 and Magic Guard. |

**Terapagos:** a dual-type Pokémon counts for both of its types.

---

## 3. Dragon — Moxie & Sweep

*Apex predators.* Late power that snowballs off finishing blows.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Applin | 2 | Grass/Dragon | 2/4 | Send Out: give another friendly Grass or Dragon Pokémon +2/+1. |
| Dratini | 3 | Dragon | 3/4 | Follow Me. Moxie: permanently gain +1/+1. |
| Gible | 3 | Dragon/Ground | 4/3 | Stalwart. |
| Axew | 3 | Dragon | 4/4 | Moxie: gain +3 Atk. |
| Flapple | 4 | Grass/Dragon | 5/4 | Prankster: deal 3 damage to 2 random enemies. |
| Appletun | 4 | Grass/Dragon | 3/6 | Send Out: Pokémon in the shop have +1/+2 for the rest of the game. |
| Gabite | 4 | Dragon/Ground | 4/4 | Moxie: gain Stalwart. |
| Fraxure | 4 | Dragon | 5/4 | Recoil 2: give your other Dragon Pokémon +2/+1. |
| Tatsugiri | 4 | Dragon/Water | 4/5 | Prankster: give your left-most other Dragon or Water Pokémon this Pokémon's Atk and HP. |
| Duraludon | 4 | Dragon/Ground | 3/5 | Stalwart. Adjacent Dragon Pokémon permanently keep stats they gain in combat. |
| Dragonair | 5 | Dragon | 5/6 | Whenever a friendly Moxie triggers, give your Dragon Pokémon +1/+1. |
| Garchomp | 5 | Dragon/Ground | 6/4 | Sweep. Moxie: gain Stalwart. |
| Haxorus | 5 | Dragon | 7/4 | Sweep. Moxie: attack again (once per attack turn). |
| Druddigon | 5 | Dragon | 4/6 | Follow Me. Your Send Out effects trigger an extra time. |
| Dragonite | 6 | Dragon/Flying | 8/6 | Sweep. Prankster: attack immediately. |
| **Reshiram** | 6 | Dragon/Fire | 7/6 | Sweep. Whenever you take Recoil damage, give your Fire and Dragon Pokémon +2/+1. |
| **Palkia** | 6 | Water/Dragon | 7/7 | Sweep. Rest: give your Water and Dragon Pokémon +1/+2. |

Deino, Zweilous and Hydreigon are in the Psychic/Fighting/Dark file. Every final in this file goes **Shiny** when tripled.

---

## 4. How the builds work

| Build | Start | Payoffs |
|---|---|---|
| **Runaway** (Normal) | Pidgey, Meowth, Pidgeotto, Eevee | Persian, Smeargle, Drampa |
| **Training** (Normal) | Lillipup, Herdier, Porygon, Smeargle, Regigigas, Terapagos | Stoutland |
| **Items** (Normal) | Porygon, Porygon2 | Porygon-Z |
| **Moxie and Sweep** (Dragon) | Dratini, Axew, Gabite | Dragonair, Duraludon, Garchomp, Haxorus |

**Bridges to the triangles**
- **Fire:** Fraxure's Recoil feeds Scorbunny, Raboot and Reshiram.
- **Water:** Palkia's Rest works with Kyogre, and Tatsugiri passes on everything it has gained.
- **Grass:** Druddigon doubles Send Out cards.
- **Fighting:** Kubfu's Training also triggers Stoutland.

## 4a. Changes in v0.2 (Battlegrounds synergy pass)

- **Pidgeotto** (3/3) scales all game. The bonus counts Pidgeottos you've already sold.
- **Duraludon** keeps combat stats on adjacent Dragons. Keywords aren't kept.

## 5. Watch in playtesting

- **Duraludon + Dragonair:** every Moxie can become a permanent buff for two Dragons.

- **Meowth + Persian + Drampa:** with Persian out, the first Meowth you buy and sell each turn costs nothing.
- **Tatsugiri** roughly doubles as it grows, because it copies its whole stat line each combat.
- **Haxorus** with high Atk can clear several enemies before they act.
- **Smeargle** can copy a Badge 6 legendary, which speeds up triples.
