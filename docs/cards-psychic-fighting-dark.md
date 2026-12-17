# Cards: Psychic / Fighting / Dark triangle — Draft v0.2

> Second triangle. The stat budget, Shiny and Mega rules are in [cards-fire-water-grass.md](cards-fire-water-grass.md) §1. Names marked WIP in GDD §6.3a may still change.
> Stats are **Atk/HP**. All numbers are first-pass. Check this file with `python3 tools/cards_check.py`.

---

## 1. Mechanics used here

| Type | Strong (payoffs live here) | Weak (shows up occasionally) |
|---|---|---|
| **Psychic** | **Teleport**, **Sturdy** | Aftermath, Stalwart |
| **Fighting** | **Strike**, **Gems** | Double Hit, Training |
| **Dark** | **Aftermath**, **Toxic** | Teleport, Absorb |

Dual-type cards may also use mechanics from their other type.

### Rules

| Name | Rule |
|---|---|
| **Teleport: (effect)** | When this is discarded from your hand. Evolving, selling or playing a card never counts as discarding it. |
| **Discard 1: (effect)** | When you play this, you may discard a card from your hand. If you do, the effect happens. Any card can be discarded, including items and Gems. A discarded Pokémon goes back to the shared pool. |
| **Sturdy** | The first time this faints each combat, it returns with 1 HP. **Each Pokémon can return only once per combat**, even if it's given Sturdy again. It keeps its Atk, and one-use keywords such as Toxic and Stalwart are restored. |
| **Aftermath: (effect)** | When this faints. A Sturdy Pokémon can trigger it twice. Targets are random unless stated. |
| **Strike: (effect)** | Whenever this attacks, before damage. A Double Hit Pokémon triggers it on both hits. |
| **Training (goal): (reward)** | Progress counts while this is on your board and carries over between turns. The reward is paid once. |
| **Stalwart** | Negates the first damage this takes each combat. |
| **Toxic** | The first Pokémon this damages each combat faints, then Toxic is used up. |

Stats and keywords gained in combat last only for that combat, unless the card says "permanently" (GDD §6.3).

---

## 2. Psychic — Teleport & Sturdy

*Mind and spirit.* Cards are worth something even when thrown away, and the team keeps coming back.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Abra | 1 | Psychic | 1/3 | Teleport: give a friendly Psychic Pokémon +2/+2. Your future Abras give +1/+1 more. |
| Spoink | 1 | Psychic | 2/2 | Discard 1: gain +2/+2. |
| Ralts | 2 | Psychic | 2/3 | Follow Me. Sturdy. |
| Gastly | 2 | Psychic/Dark | 3/2 | Aftermath: give another friendly Pokémon Sturdy. |
| Kadabra | 3 | Psychic | 3/4 | Teleport: give your Psychic Pokémon +1/+2. |
| Grumpig | 3 | Psychic | 3/4 | After you play your first other Psychic Pokémon each turn, you may discard a card to give 2 friendly Psychic Pokémon +2/+2. |
| Haunter | 3 | Psychic/Dark | 4/2 | Sturdy. Aftermath: deal 2 damage to a random enemy. |
| Misdreavus | 3 | Psychic | 4/3 | Teleport: give a friendly Pokémon Sturdy permanently. |
| Alakazam | 4 | Psychic | 4/5 | Whenever you discard a card, give your Psychic Pokémon +1/+1. |
| Kirlia | 4 | Psychic | 3/5 | Follow Me. Whenever a friendly Pokémon returns with Sturdy, give it +2/+4. |
| Mismagius | 4 | Psychic | 4/4 | Sturdy. Aftermath: give your other Psychic Pokémon +2/+1. |
| Armarouge | 4 | Fire/Psychic | 5/4 | Stalwart. Recoil 2: give your other Fire and Psychic Pokémon +1/+1. |
| Espeon | 5 | Psychic | 5/6 | Whenever you discard a Pokémon, this gains its Atk and HP. |
| Gengar | 5 | Psychic/Dark | 5/4 | Toxic. Sturdy. |
| Gallade | 5 | Psychic/Fighting | 6/5 | Sturdy. Strike: give your other Psychic and Fighting Pokémon +1 Atk. |
| Gardevoir | 6 | Psychic | 6/8 | Whenever a friendly Pokémon returns with Sturdy, give your Psychic Pokémon +2/+2. |
| **Celebi** | 6 | Psychic/Grass | 7/7 | Send Out and Teleport: give your Pokémon +3/+3. |
| **Mewtwo** | 6 | Psychic | 6/7 | After you play another Psychic Pokémon, you may discard a card. Your Teleport effects trigger an extra time. |

---

## 3. Fighting — Strike & Gems

*Training.* Swing often and bulk up on Gems.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Machop | 1 | Fighting | 2/3 | Strike: gain +1 Atk. |
| Riolu | 1 | Fighting | 2/2 | Send Out: the next Fighting Pokémon you buy this turn costs 1 less. |
| Mankey | 2 | Fighting | 3/3 | Strike: get a Gem (once per combat). |
| Timburr | 2 | Fighting | 2/3 | Follow Me. Gems used on this give an extra +1/+1. |
| Meditite | 2 | Fighting/Psychic | 3/3 | Discard 1: get 2 Gems. |
| Machoke | 3 | Fighting | 4/4 | Strike: give your other Fighting Pokémon +1/+1. |
| Gurdurr | 3 | Fighting | 4/4 | Training (use 4 Gems): your Gems give an extra +1/+1 for the rest of the game. |
| Lucario | 3 | Fighting/Ground | 3/4 | Whenever you use a Gem on this, give another friendly Fighting Pokémon +1/+1. |
| Machamp | 4 | Fighting | 4/5 | Double Hit. Strike: gain +1/+1. |
| Primeape | 4 | Fighting | 5/4 | Strike: permanently gain +1/+1. |
| Medicham | 4 | Fighting/Psychic | 5/4 | Whenever you discard a card, get a Gem. |
| Hawlucha | 4 | Fighting/Flying | 5/4 | Prankster: attack immediately. Strike: gain +2 Atk. |
| Kubfu | 4 | Fighting | 5/5 | Training (trigger 8 friendly Strikes): get a Scroll of Darkness. |
| Conkeldurr | 5 | Fighting | 6/5 | Gems give your Fighting Pokémon double stats. |
| **Terrakion** | 6 | Ground/Fighting | 6/8 | Stalwart. Strike: use a Gem on each of your other Fighting Pokémon. |
| **Urshifu** | 6 | Fighting/Dark | 8/6 | Strike: trigger a random friendly Pokémon's Aftermath. |
| **Zamazenta** | 6 | Fighting | 6/7 | Follow Me. Your Strike effects trigger an extra time. |

---

## 4. Dark — Aftermath & Toxic

*Value from loss and toxins.* Fainting is the plan.

| Card | B | Type | Atk/HP | Text |
|---|---|---|---|---|
| Zubat | 1 | Dark/Flying | 2/2 | Aftermath: give a friendly Pokémon +2/+1. |
| Purrloin | 1 | Dark | 1/1 | Follow Me. Aftermath: gain 1 extra money next turn. |
| Oddish | 2 | Grass/Dark | 2/3 | Send Out and Aftermath: give another friendly Grass or Dark Pokémon +1/+2. |
| Houndour | 2 | Dark/Fire | 3/2 | Aftermath: give your Dark and Fire Pokémon +1 Atk. |
| Gloom | 3 | Grass/Dark | 2/4 | Toxic. |
| Golbat | 3 | Dark/Flying | 4/3 | Aftermath: deal 3 damage to a random enemy. |
| Deino | 3 | Dark/Dragon | 3/3 | Absorb. |
| Vileplume | 4 | Grass/Dark | 3/5 | Toxic. Whenever a friendly Pokémon uses up its Toxic, give your Pokémon +1/+1. |
| Crobat | 4 | Dark/Flying | 5/3 | Toxic. Double Hit. |
| Liepard | 4 | Dark | 5/4 | Discard 1: Discover a Dark Pokémon of your badge or lower. |
| Houndoom | 4 | Dark/Fire | 5/3 | Rage: gain +2 Atk. Aftermath: deal damage equal to this Pokémon's Atk to a random enemy. |
| Absol | 4 | Dark | 5/4 | Whenever a friendly Aftermath triggers, permanently gain +1/+1. |
| Zweilous | 5 | Dark/Dragon | 4/4 | Absorb 2 Pokémon. |
| Umbreon | 5 | Dark | 3/7 | Follow Me. Aftermath: your Dark Pokémon have +1/+2 for the rest of the game, wherever they are. |
| Hydreigon | 6 | Dark/Dragon | 8/6 | Sweep. Whenever another friendly Pokémon faints, gain +3/+3. |
| **Darkrai** | 6 | Dark | 7/7 | Your Aftermath effects trigger an extra time. |

---

## 5. Special forms

| Card | From | Type | Atk/HP | Text |
|---|---|---|---|---|
| Mega Gardevoir | Gardevoir ×3 | Psychic | 8/10 | Stalwart. Whenever a friendly Pokémon returns with Sturdy, give it Stalwart and give your Psychic Pokémon +3/+3. |
| Mega Gengar | Gengar ×3 | Psychic/Dark | 9/6 | Toxic. Sturdy. Aftermath: give 2 other friendly Pokémon Toxic. |

Every other final in this file goes **Shiny** when tripled. On a Shiny, "an extra time" becomes "2 extra times".

---

## 6. How the builds work

| Build | Start | Payoffs |
|---|---|---|
| **Teleport** (Psychic) | Throw Abra, Kadabra and Misdreavus away with Spoink, Meditite, Grumpig or Liepard | Alakazam, Espeon, Mewtwo |
| **Sturdy** (Psychic) | Ralts, Haunter, Mismagius, Gengar; Gastly and Misdreavus spread it | Kirlia, Gardevoir |
| **Gems** (Fighting) | Mankey, Meditite, Monferno, Medicham | Timburr, Lucario, Gurdurr, Conkeldurr |
| **Strike** (Fighting) | Machop, Machoke, Primeape, Machamp | Terrakion, Zamazenta |
| **Aftermath** (Dark) | Zubat, Houndour, Golbat, Houndoom | Absol, Umbreon, Hydreigon, Darkrai |
| **Toxic** (Dark) | Gloom, Crobat, Gengar, Greninja | Vileplume |

**Bridges:** Meditite and Medicham turn discards into Gems. Sturdy Pokémon trigger Aftermath twice. Urshifu triggers Aftermath by attacking. Gallade links Sturdy and Strike.

## 7. Watch in playtesting

- **Espeon** can grow fast by discarding Pokémon with shop buffs.
- **Darkrai + Umbreon + Urshifu** stacks permanent Dark buffs several times per combat. It's the likeliest card set to need a cap.
- **Conkeldurr + Gurdurr** multiplies Gem value. Several Gurdurrs each add their own +1/+1.
- **Toxic** has only one real payoff, so it may play as a support keyword instead of a build.

## 7a. Changes in v0.2 (Battlegrounds synergy pass)

- **Abra** scales all game. The bonus counts Abras you've already discarded.
- **Grumpig** (3/4) is a repeatable discard.
- **Terrakion** uses Gems on Strike, which joins the Strike and Gem builds. These Gems last for that combat only, and Gem bonuses apply.
- **Umbreon** buffs Dark Pokémon on your board, in your hand and in your shop, now and later.

## 8. Decided

- **Sturdy** returns with 1 HP, keeps its Atk and restores Toxic/Stalwart, once per combat.
- **"Discard 1: (effect)"** is approved as a card wording.
