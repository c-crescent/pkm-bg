# Type rework: mechanical identities from the ground up

> Started 2026-12-17. One type at a time, beginning with Fire. **Built in the game on 2026-12-17.** The card files (`cards-*.md`, `items.md`) hold the current text and stats; this file explains the design behind them.
> Where this file and the mechanic matrix (GDD §6.4) disagree, this file is newer.

## Approach (decided)

1. Settle the **core** of every type first.
2. Then decide secondary mechanics, crossovers and dual types.
3. Then rename mechanics to something more thematic. Names below are working names.

## Evolution rule (decided)

**An evolution does at least everything its previous stage did, at least as well, plus something more.**

- **Allowed exceptions:** Abra → Kadabra, because Abra is meant to be discarded and Kadabra makes more of them. Eevee → its five evolutions, because Eevee is about choosing a branch. Trainings that fetch a card's own evolution item (Porygon, Porygon2, Kubfu) aren't passed on.

## Type cores

Each core is modeled on a Battlegrounds tribe. Normal has none.

| Type | BG model | Core | In the MVP | Details |
|---|---|---|---|---|
| **Fire** | Demons | Recoil | Yes | Settled, see below |
| **Water** | Naga | Temporary Move cards, and a game-long count of Moves and items used | Yes | Settled, see below |
| **Grass** | Elementals | Shop buffs, Absorb, Sunkern tokens | Yes | Settled, see below |
| **Psychic** | Aberrations | Discard every turn | Yes | Settled, see below |
| **Fighting** | Quilboar | Making and scaling Gems | Yes | Settled, see below |
| **Dark** | Undead + Beasts | Tokens on fainting, lasting buffs, Sturdy | Yes | Settled, see below |
| **Dragon** | Dragons | Stronger shop items, item synergy | Yes | Settled, see below |
| **Flying** | Murlocs | Toxic, shop-phase Discovers | Later | Not started |
| **Ground** | Mechs | Stalwart, stacking buffs | Later | Not started |
| **Electric** | Pirates | Money | Later | Not started |
| **Normal** | Neutral minions | None: trigger doublers, utility and solid bodies | Yes | Settled, see below |

**Decided by the user:** Fire, Water, Grass, Psychic, Fighting, Dark, Dragon, Flying and Normal, and using one Battlegrounds pattern per type. The other matches were proposed and not objected to; each gets confirmed when we reach it.

## Secondary mechanics (decided)

| Type | Secondary | What it does |
|---|---|---|
| **Fire** | Rerolling | Pays off whenever you reroll |
| **Water** | Rest | Effects at the end of your turn, and cards that trigger them again |
| **Grass** | Runaway | Effects when you sell it, which get better each time |
| **Psychic** | Prankster | Start-of-combat effects that grow with what you discarded this turn |
| **Fighting** | Double Hit | Attacks twice |
| **Dark** | Sturdy | Returns once with 1 HP (already part of its core) |
| **Dragon** | Sweep | Also damages the Pokémon next to the target |
| **Normal** | None | Can borrow any of these on single cards |

First cards (draft text):

| Type | Card | Badge | Text |
|---|---|---|---|
| Fire | Charmeleon | 3 | After you play another Fire Pokémon, Recoil 1 and gain +2/+1. Whenever you reroll, gain +1/+1. |
| Fire | Charizard | 5 | After you play another Fire Pokémon, Recoil 1 and gain +2/+1. Whenever you reroll, give your Fire Pokémon +1/+1. |
| Water | Psyduck | 3 | Rest: give another friendly Water Pokémon +1/+1. |
| Water | Golduck | 4 | Rest: give your other Water Pokémon +1/+1. |
| Psychic | Misdreavus | 3 | Prankster: give your Psychic Pokémon +1/+1 for each card you discarded this turn. |

### Design rules (decided)

1. **No mechanic may heal in combat, make an enemy skip its attack, or ignore Follow Me.** Wins should come from building up your own side. Removing Follow Me from a Pokémon you attacked is fine (Pidgeot), because you still had to attack it first.
2. **Toxic sits out the MVP** until Flying arrives. Gloom, Vileplume, Crobat, Gengar and Greninja lose it.
3. **Rage is retired.** Flame Orb has new text (see Items).

## Universal mechanics (decided)

**Send Out, Aftermath and Follow Me** belong to every type. No type owns them.

**All other triggers are open to every type too:** Strike, Rest, Prankster, Moxie, Anticipation and Runaway. Only the type that has one as its secondary gets cards that build on it. **Teleport** is the exception: it belongs to Psychic.

**Dark's core is still about fainting:** it owns *summoning tokens* on fainting, and Sturdy. Aftermath itself can be on any type.

---

## Fire

> Dual-type cards are in [Dual types](#dual-types): Monferno, Infernape, Houndour, Houndoom, Larvesta, Volcarona, Armarouge and Reshiram.

### Decided

- **Identity: Recoil.** Fire pays its trainer's HP for power. The model is Battlegrounds' Demons.
- **Three Recoil roles:** cards that pay it, cards that negate it, and cards that pay off from it.
- **Negators:** at least one at Badge 2 and one at Badge 5. **They have no limit per turn**, because a limit would punish good economy. The cost of safety is the board slot.
- **The rest of the type:** its secondary mechanic (rerolling), plus generic good cards.

### Recoil rules (decided)

| Term | Rule |
|---|---|
| **Recoil X** | Your trainer takes X damage, armor first. It's an action, so other triggers can use it ("After you play another Fire Pokémon, Recoil 1 …"). |
| **Undo** | You get back the HP and armor that Recoil took. It never undoes combat damage. |
| **Undo and elimination** | Undo happens before the elimination check. With a negator on your board, Recoil can't knock you out, even at 1 HP. Without one, Recoil can still be lethal. |
| **Several negators** | Each one gives its bonus. The damage is undone once. |
| **Undone Recoil still counts** | "Whenever you take Recoil damage" effects still trigger. |

### Recoil cards (draft text)

| Role | Card | Badge | Text |
|---|---|---|---|
| Pay | Charmander | 1 | After you play another Fire Pokémon, Recoil 1 and gain +2/+1. |
| Negate | Vulpix | 2 | Whenever you take Recoil damage, undo it and gain +2 HP. |
| Negate | Ninetales | 4 | Whenever you take Recoil damage, undo it, gain +2 HP and give your other Fire Pokémon +1 HP. |
| Negate | Flareon | 5 | Whenever you take Recoil damage, undo it and gain +2/+2. |
| Payoff | Scorbunny | 2 | Whenever you take Recoil damage, gain +1/+1. |
| Payoff | Raboot | 4 | Whenever you take Recoil damage, gain +1/+1 and give your other Fire Pokémon +1 Atk. |
| Payoff | Cinderace | 5 | Whenever you take Recoil damage, give your Fire Pokémon +1/+1. |

**Monferno keeps its cap of 2.** It limits a source, not a negator: unlimited Recoil rerolls with any negator would be endless free rerolls.

### Generic good cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Chimchar | 1 | Send Out: Recoil 1 and get a Gem. |
| Torkoal | 3 | Follow Me. Aftermath: get a random Fire Pokémon. |
| Ho-Oh | 6 | The first time this faints each combat, it returns with full HP. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Charcadet | 3 | Send Out: get a random Fire Pokémon of your badge or lower. Recoil equal to its badge. |


---

## Water

> Dual-type cards are in [Dual types](#dual-types): Quaquaval, Greninja, Tatsugiri and Palkia.

### Decided

- **Identity: every Move and item you use this game makes your big payoffs stronger.** The Moves wash away each turn, but the count stays. The model is Battlegrounds' Naga.
- **Two pillars:** one Pokémon that gains stats whenever you play another Water Pokémon, and one that buffs your team when it faints. Both scale with the count.

### Move rules

| Term | Rule |
|---|---|
| **Getting a Move** | A Pokémon with "Move: (effect)" gives you that Move card at the start of each turn, and also when you play it. |
| **Cost** | Free. It takes up a hand slot. Unused Moves disappear at the end of the turn. |
| **Duration** | What a Move gives lasts through combat and ends at the start of your next turn. |
| **Not a shop item** | A Move is its own kind of card. Water's count includes Moves, but cards that care about shop items (Dragon) ignore them. |

### Count rules (decided)

1. The count is the number of Moves and items you've used this game. It starts when the game starts, even before you own a Water Pokémon, and never goes down.
2. One use counts once, even if an effect triggers the Move again.
3. Gems don't count.
4. Evolution items count.

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Growth | Totodile | 1 | After you play another Water Pokémon, gain +1 Atk. |
| Growth | Croconaw | 3 | After you play another Water Pokémon, gain +1/+1. Improves by +1/+1 for every 6 Moves and items you've used this game. |
| Growth | Feraligatr | 5 | After you play another Water Pokémon, gain +1/+1. Improves by +1/+1 for every 4 Moves and items you've used this game. |
| Aftermath | Froakie | 2 | Move: give a Pokémon +1/+1. |
| Aftermath | Frogadier | 4 | Move: give a Pokémon +1/+1. Aftermath: give your Water Pokémon +1/+1. Improves by +1/+1 for every 6 Moves and items you've used this game. |

### Supporting cards (draft ideas)

| Role | Card | Badge | Text |
|---|---|---|---|
| Maker | Shellder | 3 | Move: give a Pokémon +4 HP and Follow Me. |
| Maker | Cloyster | 4 | Move: give a Pokémon +4 HP, Follow Me and Stalwart. |
| Keeper | Wailmer | 2 | Moves used on this are permanent. |
| Payoff | Kyogre | 6 | Your Moves trigger an extra time. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Magikarp | 1 | Move: Splash. It does nothing. |
| Gyarados | 6 | Move: Splash. Whenever you use a Move, gain +4/+4. |
| Wailord | 4 | Moves used on this or adjacent Pokémon are permanent. |
| Vaporeon | 5 | Rest: give adjacent Pokémon +3/+3. |
| Quaxly | 2 | Whenever you use a Move, gain +1 Atk. |
| Quaxwell | 3 | Whenever you use a Move, gain +1/+1. |

### Open

1. **Discard:** Psychic can discard Moves at no real cost (allowed, see Psychic). Keep this in mind when pricing Discard.

---

## Grass

> Dual-type cards are in [Dual types](#dual-types): Oddish, Applin, Larvesta and their lines, Decidueye and Celebi.

### Decided

- **Identity: ripen the shop, then Absorb it.** Every Grass Pokémon you play makes future Grass Pokémon bigger, and the big payoff eats those stats. The model is Battlegrounds' Elementals.
- **Two pillars:** one line that gives shop buffs (Ripen), and one that Absorbs.
- **Fuel:** Sunkern tokens, so there's always another Grass Pokémon to play.

### Rules (decided)

| Term | Rule |
|---|---|
| **Shop buffs** | Only affect Grass Pokémon, dual types included. They apply to the current shop and future ones, and last for the rest of the game even if the card that gave them is gone. |
| **Absorb** | Removes a Pokémon from the shop and permanently gives its current Atk and HP, shop buffs included, to this Pokémon. |
| **Sunkern** | A 1/1 Grass token that goes to your hand. It sells for 1 money and **doesn't get shop buffs**. It **can evolve**: 3 Sunkern become a Sunflora, and you get a Present as with any evolution. |

**Kept from the current Absorb rules:** you choose the target, frozen Pokémon count, the absorbed card goes back to the shared pool, and nothing happens if the shop is empty.

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Ripen | Snivy | 2 | Send Out: Grass Pokémon in the Mart have +1/+1 for the rest of the game. |
| Ripen | Servine | 4 | After you play a Grass Pokémon (this one included), Grass Pokémon in the Mart have +1/+1 for the rest of the game. |
| Ripen | Serperior | 5 | After you play a Grass Pokémon (this one included), Grass Pokémon in the Mart have +2/+2 for the rest of the game. |
| Absorb | Treecko | 1 | Send Out: gain +1/+1 for each Grass Pokémon in the Mart. |
| Absorb | Grovyle | 3 | Send Out, and after you play 3 Grass Pokémon: Absorb. |
| Absorb | Sceptile | 5 | Send Out, and after you play 2 Grass Pokémon: Absorb the Mart Pokémon with the most HP. |

### Fuel cards (draft ideas)

| Card | Badge | Text |
|---|---|---|
| Tropius | 3 | Follow Me. Send Out and Aftermath: get a Sunkern. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Rowlet | 1 | Send Out: give another friendly Grass Pokémon +1/+1. |
| Dartrix | 3 | Send Out: give your other Grass Pokémon +1/+1. |
| Leafeon | 5 | Rest: get a Sunkern. |
| Shaymin | 6 | Mart buffs you give are doubled. |

### Open

2. **Sunkern supply:** Sunkern are free and 3 of them give a Present, so the cards that make them must be slow enough.

---

## Psychic

> Dual-type cards are in [Dual types](#dual-types): Gastly, Meditite and their lines, Gallade, Armarouge, Decidueye and Celebi.

### Decided

- **Identity: throw cards away for power.** Every turn, cards from your hand become permanent strength for your Psychic team. The model is Battlegrounds' Aberrations, without their Deity.
- **Two pillars:** fodder that wants to be discarded (the Abra line), and payoffs that trigger on every discard (the Ralts line).
- **Outlets:** Pokémon that let you discard every turn.

### Rules (decided)

1. **Outlets work every turn.** Drag a card onto the Pokémon to discard it.
2. **Each outlet works once per turn.** More outlets means more discards, so board space is the limit.
3. **Any card can be discarded,** including items, Gems, Moves and Sunkern. Boxed cards can't.
4. **Only a real discard counts.** Playing, selling or evolving a card doesn't, and neither does a Water Move that expires at the end of the turn.

**Teleport: (effect)** still means "when this is discarded from your hand".

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Fodder | Abra | 1 | Teleport: give your Psychic Pokémon +1/+1. Your future Abras give +1/+1 more. |
| Fodder | Kadabra | 3 | Send Out and Aftermath: get an Abra. |
| Fodder | Alakazam | 4 | Send Out, and at the start of your turn: get an Abra. |
| Payoff | Ralts | 2 | Whenever you discard a card, gain +1/+1. |
| Payoff | Kirlia | 4 | Whenever you discard a card, give your Psychic Pokémon +1/+1. |
| Payoff | Gardevoir | 6 | Whenever you discard a card, give your Psychic Pokémon +3/+3. |
| Payoff | Espeon | 5 | Whenever you discard a Pokémon, this gains its Atk and HP. |

### Outlets (draft ideas)

Spoink and Grumpig also have **Follow Me**.

| Card | Badge | Once per turn, discard a card to… |
|---|---|---|
| Spoink | 1 | gain +2/+2. |
| Grumpig | 3 | gain +2/+2 and get a random shop item. |
| Mewtwo | 6 | …and trigger its Teleport effect an extra time, if it has one. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Mismagius | 4 | Prankster: give your Psychic Pokémon +2/+1 for each card you discarded this turn. |

### Open

1. **Free fodder:** Water Moves and Sunkern cost nothing to discard. This is allowed as a reward for good play, so outlet rewards should stay modest.
2. **Abra supply:** 3 Abras evolve automatically and give a Present, and Alakazam makes one every turn.

---

## Fighting

> Dual-type cards are in [Dual types](#dual-types): Monferno, Infernape, Quaquaval, Meditite, Medicham, Gallade and Urshifu.

### Decided

- **Identity: train with Gems.** Collect Gems, make every future Gem worth more, and let your attackers use Gems on the whole team. The model is Battlegrounds' Quilboar.
- **Two pillars:** lines that raise what Gems give (Value), and a line that uses Gems on the team in combat (Spread).
- **Value is split by stat:** Timburr's line raises HP, Primeape raises Atk, and Conkeldurr raises both.

### Rules (decided)

1. **Raising Gem value only affects Gems used afterwards.** Gems don't expire, so saving them is a real choice.
2. **Gems used in combat last for that combat only,** unless the card says "permanently". Gems used in the shop are permanent.
3. **A Gem works on any type.** Value increases apply to all your Gems, whoever uses them.
4. **A Gem used by Lucario can't trigger a Lucario.** Otherwise two of them would loop forever.

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Value (HP) | Timburr | 2 | Send Out: your Gems give an extra +1 HP for the rest of the game. |
| Value (HP) | Gurdurr | 3 | Send Out and Aftermath: your Gems give an extra +1 HP for the rest of the game. |
| Value (both) | Conkeldurr | 5 | Send Out and Aftermath: your Gems give an extra +1/+1 for the rest of the game. |
| Maker | Mankey | 2 | Strike: get a Gem. |
| Value (Atk) | Primeape | 4 | Strike: get a Gem, and your Gems give an extra +1 Atk for the rest of the game. |
| Spread | Machop | 1 | Strike: use a Gem on this. |
| Spread | Machoke | 3 | Strike: use a Gem on this and adjacent Pokémon. |
| Spread | Machamp | 4 | Double Hit. Strike: use a Gem on each of your Pokémon. |

### Makers and support (draft ideas)

| Card | Badge | Text |
|---|---|---|
| Riolu | 1 | Send Out: get 2 Gems. |
| Lucario | 3 | Send Out: get 2 Gems. Whenever a Gem is used on this, use a Gem on another friendly Pokémon. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Hawlucha | 4 | Double Hit. Prankster: attack immediately. |
| Kubfu | 4 | Training (trigger 8 friendly Strikes): get a Scroll of Darkness. |
| Terrakion | 6 | Stalwart. Rest: use a Gem on each of your Pokémon. |
| Zamazenta | 6 | Follow Me. Your Strike effects trigger an extra time. |

### Open

1. **Primeape** grows with every attack, so Double Hit or extra Strike triggers (Zamazenta) speed it up with no cap.
2. **Macho Brace** also raises Gem value. It stays as it is for now.

---

## Dark

> Dual-type cards are in [Dual types](#dual-types): the Swarm pillar (Gastly, Haunter, Gengar), Houndour, Houndoom, Oddish and Deino's lines, Greninja and Urshifu.

### Decided

- **Identity: fainting is the plan.** Pokémon faint, leave tokens behind, and make every Dark Pokémon stronger for the rest of the game. The model is Battlegrounds' Undead and Beasts together.
- **Two pillars:** a line that summons tokens (Swarm), and cards that buff all Dark Pokémon for the game (Lasting buffs). They feed each other, because lasting buffs reach tokens.
- **The token is Poochyena,** a 1/1 Dark Pokémon that only exists in combat. It's meant to be a real fighting force: it attacks in the normal order and gets every Dark buff.

### Rules (decided)

1. **"Wherever they are"** covers your board, hand and shop, plus tokens summoned later.
2. **Sturdy resolves after Aftermath.** Tokens take the space first, then the Pokémon returns behind them. With no space left, it doesn't come back.
3. **Tokens are real Pokémon in combat.** They're Dark, they count as fainting, and a surviving one adds 1 to the damage you deal.
4. **Sturdy works once per combat for each Pokémon,** so it can trigger an Aftermath twice.

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Lasting buffs | Zubat | 1 | Aftermath: give your Dark Pokémon +1 Atk. |
| Lasting buffs | Golbat | 3 | Aftermath: your Dark Pokémon have +1 Atk for the rest of the game, wherever they are. |
| Lasting buffs | Crobat | 4 | Aftermath: your Dark Pokémon have +2 Atk for the rest of the game, wherever they are. |
| Lasting buffs | Umbreon | 5 | Follow Me. Aftermath: your Dark Pokémon have +1/+2 for the rest of the game, wherever they are. |

### Support (draft ideas)

| Card | Badge | Text |
|---|---|---|
| Purrloin | 1 | Follow Me. Sturdy. |
| Liepard | 4 | Follow Me. Sturdy. Aftermath: give another friendly Dark Pokémon Sturdy. |
| Absol | 4 | Whenever you summon a Pokémon in combat, give it +3/+3. |
| Darkrai | 6 | Whenever a friendly Pokémon with Aftermath faints, your Dark Pokémon have +1 Atk for the rest of the game, wherever they are. |

### Open

1. **Runaway risk:** Stoutland (Normal) and Sturdy each double the lasting buffs from Crobat and Umbreon, so together they give 4 times as much. Darkrai also grows with every Aftermath Pokémon you field.
2. **Urshifu** can trigger lasting buffs (Crobat, Umbreon, Conkeldurr) on every attack.

---

## Dragon

> Dual-type cards are in [Dual types](#dual-types): Deino and Applin's lines, Tatsugiri, Palkia, Reshiram and Drampa.

### Decided

- **Identity: hoard shop items, and make them stronger.** Dragons find items, make every item give more, and grow each time you use one. The model is Battlegrounds' Dragons.
- **Three lines:** Payoff (Dratini), Power (Axew) and Supply (Gible).
- **Dragon only cares about shop items** (Battlegrounds' Tavern spells). Gems and Moves get no extra stats and don't trigger Dragon's effects.

### Rules

1. **Shop item** means any card from the item list, whether you bought it or got it for free. Gems, Moves, Presents and tokens aren't shop items.
2. **Extra stats** apply to shop items that give stats directly, once for each Pokémon they affect (Potion, Exp. Share…).
3. **A random shop item** is at your badge or lower, and is either neutral or for a type on your board. It's never an evolution item. This applies to every card that gives one, such as Psychic's Grumpig.

### Pillar cards (draft text)

| Pillar | Card | Badge | Text |
|---|---|---|---|
| Payoff | Dratini | 3 | Whenever you use a Mart item, gain +1/+1. |
| Payoff | Dragonair | 5 | Whenever you use a Mart item, give your Dragon Pokémon +1/+1. |
| Payoff | Dragonite | 6 | Whenever you use a Mart item, give your Dragon Pokémon +2/+2. |
| Power | Axew | 3 | Send Out: your Mart items give an extra +1 Atk for the rest of the game. |
| Power | Fraxure | 4 | Send Out and Rest: your Mart items give an extra +1 Atk for the rest of the game. |
| Power | Haxorus | 5 | Send Out and Rest: your Mart items give an extra +1/+1 for the rest of the game. |
| Supply | Gible | 3 | Send Out: get a random Mart item. |
| Supply | Gabite | 4 | Send Out and Rest: get a random Mart item. |
| Supply | Garchomp | 5 | Send Out and Rest: get 2 random Mart items. |

### More cards (draft text)

| Card | Badge | Text |
|---|---|---|
| Duraludon | 4 | Stalwart. Sweep. |
| Druddigon | 5 | Follow Me. Mart items used on this give double stats. |

### Open

1. **Item supply:** the shop shows 1 item until Badge 5. Check that Gible's line gives enough.
2. **Early game:** almost nothing before Badge 3, so Dragon players start with another type.

---

## Normal

### Decided

- **Identity: useful anywhere, a build nowhere.** The model is Battlegrounds' neutral minions. No card says "your Normal Pokémon".
- **Normal owns the trigger doublers** for Send Out, Aftermath and Rest, and for cards used on a Pokémon. Typed cards don't double these, so that doublers don't stack across types. Zamazenta (Strike) and Kyogre (Moves) are the exceptions.
- **Training** only appears on single cards. It isn't a build.

### Trigger doublers and their lines (draft text)

| BG model | Card | Badge | Text |
|---|---|---|---|
| Brann | *Drampa (5), see Dual types* | | |
| Titus | Lillipup | 2 | Follow Me. Aftermath: give another friendly Pokémon +2/+2. |
| | Herdier | 4 | Follow Me. Aftermath: give your Pokémon +2/+2. |
| | Stoutland | 5 | Follow Me. Aftermath: give your Pokémon +2/+2. Your Aftermath effects trigger an extra time. |
| Drakkari | Lickitung | 3 | Follow Me. Rest: give adjacent Pokémon +1/+1. |
| | Lickilicky | 5 | Follow Me. Rest: give adjacent Pokémon +1/+1. Your Rest effects trigger an extra time. |
| Balinda | Porygon-Z | 5 | Send Out: your Mart items give an extra +1/+1 for the rest of the game. Mart items, Moves and Gems you use on a friendly Pokémon trigger an extra time. |

### Utility (draft text)

| BG model | Card | Badge | Text |
|---|---|---|---|
| Botanist | Porygon | 3 | Send Out: choose +1 Atk or +1 HP. Your Mart items give that much extra for the rest of the game. Training (use 2 Mart items): get an Up-Grade. |
| | Porygon2 | 4 | Send Out: your Mart items give an extra +1/+1 for the rest of the game. Training (use 3 Mart items): get a Dubious Disc. |
| Leeroy | Smeargle | 4 | Aftermath: destroy the Pokémon that knocked this out. |
| Sin'dorei Straight Shot | Pidgey | 1 | Stalwart. |
| | Pidgeotto | 3 | Stalwart. Double Hit. |
| | Pidgeot | 4 | Stalwart. Double Hit. Strike: remove Follow Me and Sturdy from the target. |
| | Meowth | 1 | Runaway: gain 1 extra money. |
| Groundskeeper | Persian | 3 | Send Out: get 2 Poké Dolls. Runaway: gain 1 extra money. |
| | Eevee | 2 | Runaway: Discover an evolution item. |

**Two counters:** Pidgeot beats small Pokémon, Follow Me walls and Sturdy. Smeargle beats one huge Pokémon. Pidgeot's effect happens before damage, so a Sturdy Pokémon it knocks out doesn't return. Aftermath still triggers, and Stalwart isn't removed.

### Bodies (draft text)

| Card | Badge | Text |
|---|---|---|
| Slakoth | 2 | Rest: gain +1/+1. |
| Vigoroth | 4 | Rest: gain +2/+2. |
| Slaking | 6 | Rest: gain +5/+5. |
| Terapagos | 6 | Rest: give a friendly Pokémon of each type +4/+4. |
| Regigigas | 6 | Training (fight 3 combats): double this Pokémon's stats. |

### Open

1. **Porygon-Z** helps Water, Fighting and Dragon at once. Battlegrounds has this effect at Tier 6, so Badge 5 may be too early.

---

## Dual types

### Decided

- **A dual-type card turns one type's action into the other type's reward.** It's a reason to mix the two, not just a card that counts twice.
- **Flying and Ground duals** (Charizard, Crobat, Garchomp…) act as their MVP type until those types arrive.

### Cards (draft text)

| Pair | Card | Badge | Text |
|---|---|---|---|
| Fire/Fighting | Monferno | 3 | Send Out: Recoil 1 and get a Gem. Your first 2 rerolls each turn cost Recoil 1 instead of money. |
| Fire/Fighting | Infernape | 5 | Send Out: Recoil 1. Your first 2 rerolls each turn cost Recoil 1 instead of money. Whenever you take Recoil damage, get a Gem. |
| Fire/Dark | Houndour | 2 | Aftermath: give this Pokémon's Atk to another friendly Pokémon. |
| Fire/Dark | Houndoom | 4 | Aftermath: summon a Poochyena. Give this Pokémon's Atk to it and another friendly Pokémon. |
| Fire/Grass | Larvesta | 4 | Whenever you reroll, give Fire and Grass Pokémon in the new Mart +1/+1. |
| Fire/Grass | Volcarona | 6 | Whenever you reroll, give Fire and Grass Pokémon in the new Mart +3/+3. |
| Fire/Psychic | Armarouge | 4 | Send Out: Discover a Fire or Psychic Pokémon. Recoil equal to its badge. |
| Fire/Dragon | Reshiram | 6 | Sweep. Whenever you use a Mart item, Recoil 1. Whenever you take Recoil damage, give your Fire and Dragon Pokémon +2/+1. |
| Water/Fighting | Quaquaval | 5 | Whenever you use a Move, gain +1/+1 and get a Gem. |
| Water/Dark | Greninja | 5 | Move: give a Pokémon +1/+1. Aftermath: give your Water and Dark Pokémon +1/+1. Improves by +1/+1 for every 4 Moves and items you've used this game. |
| Water/Dragon | Tatsugiri | 4 | Rest: give your Water and Dragon Pokémon +1/+1 for each Mart item you used this turn. |
| Water/Dragon | Palkia | 6 | Sweep. Rest: give your Water and Dragon Pokémon +1/+1 for each Move and Mart item you used this turn. |
| Grass/Dark | Oddish | 2 | Runaway and Aftermath: give your Pokémon +1 HP. Selling this adds +1 HP to that effect on every Oddish, Gloom and Vileplume for the rest of the game. |
| Grass/Dark | Gloom | 3 | Runaway and Aftermath: give your Pokémon +1/+1. Selling this adds +1/+1 to that effect on every Oddish, Gloom and Vileplume for the rest of the game. |
| Grass/Dark | Vileplume | 4 | Runaway and Aftermath: give your Pokémon +2/+2. Selling this adds +2/+2 to that effect on every Oddish, Gloom and Vileplume for the rest of the game. |
| Grass/Dragon | Applin | 2 | Runaway: get a Sunkern. |
| Grass/Dragon | Flapple | 4 | Runaway: get a Sunkern. Whenever you use a Mart item, Grass Pokémon in the Mart have +1 Atk for the rest of the game. |
| Grass/Dragon | Appletun | 4 | Runaway: get a Sunkern. Whenever you use a Mart item, Grass Pokémon in the Mart have +1 HP for the rest of the game. |
| Grass/Psychic | Decidueye | 5 | Send Out and Teleport: give your Grass and Psychic Pokémon +3/+3. |
| Grass/Psychic | Celebi | 6 | Whenever you discard a card, Grass Pokémon in the Mart have +1/+1 for the rest of the game. |
| Psychic/Dark | Gastly | 2 | Aftermath: summon a Poochyena. |
| Psychic/Dark | Haunter | 3 | Sturdy. Aftermath: summon a Poochyena. |
| Psychic/Dark | Gengar | 5 | Sturdy. Aftermath: summon 2 Poochyena, with +1/+1 for each card you discarded this turn. |
| Psychic/Fighting | Meditite | 2 | Outlet: once per turn, discard a card to get 2 Gems. |
| Psychic/Fighting | Medicham | 4 | Outlet: once per turn, discard a card to get 2 Gems. Whenever you discard a card, get a Gem. |
| Psychic/Fighting | Gallade | 5 | Double Hit. Whenever you discard a card, give your Psychic and Fighting Pokémon +1/+1. |
| Fighting/Dark | Urshifu | 6 | Strike: trigger a random friendly Aftermath. |
| Dark/Dragon | Deino | 3 | Aftermath: get a random Mart item. |
| Dark/Dragon | Zweilous | 5 | Aftermath: get 2 random Mart items. |
| Dark/Dragon | Hydreigon | 6 | Sweep. Aftermath: get 2 random Mart items. Whenever another friendly Pokémon faints, gain +3/+3. |
| Normal/Dragon | Drampa | 5 | Your Send Out effects trigger an extra time. |

**Oddish's line:** selling one permanently adds that card's printed amount to all three. Earlier improvements aren't added again, so it grows steadily instead of doubling. Fainting doesn't improve them.

### Open

2. **Reshiram** forces Recoil on every shop item, so it needs a negator or plenty of HP.
3. **Gem supply:** Infernape and Quaquaval can each make several Gems a turn.

---

## Stats

### Stat guide (decided)

Atk + HP by level, set from Battlegrounds' solo shop minions. It replaces the old budget of 6 / 8 / 10 / 12 / 15 / 18.

| Badge | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| **Engine**: grows all game | 4 | 5 | 6 | 8 | 10 | 12 |
| **Standard**: useful, limited effect | 4 | 6 | 7 | 9 | 11 | 14 |
| **Body**: good by its stats | 5 | 7 | 8 | 11 | 13 | 16 |

- **An evolution never has less Atk or less HP than its previous stage.**
- These come from comparison, not playtesting.

### Fire (decided)

*High Atk, low HP.* Only Torkoal has Follow Me.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Charmander | 1 | 1/3 | Engine |
| Chimchar | 1 | 3/1 | Standard |
| Vulpix | 2 | 4/2 | Standard |
| Scorbunny | 2 | 2/3 | Engine |
| Houndour | 2 | 4/2 | Standard |
| Charmeleon | 3 | 3/3 | Engine |
| Monferno | 3 | 4/3 | Standard |
| Charcadet | 3 | 4/2 | Engine |
| Torkoal | 3 | 1/5 | Engine |
| Ninetales | 4 | 5/4 | Standard |
| Raboot | 4 | 4/4 | Engine |
| Houndoom | 4 | 6/3 | Standard |
| Larvesta | 4 | 4/5 | Standard |
| Armarouge | 4 | 5/3 | Engine |
| Charizard | 5 | 5/5 | Engine |
| Cinderace | 5 | 6/4 | Engine |
| Infernape | 5 | 7/4 | Standard |
| Flareon | 5 | 6/5 | Standard |
| Reshiram | 6 | 7/5 | Engine |
| Volcarona | 6 | 6/8 | Standard |
| Ho-Oh | 6 | 8/8 | Body |

### Water (decided)

*Balanced, with sturdy helpers.*

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Magikarp | 1 | 1/1 | Below the guide on purpose |
| Totodile | 1 | 2/2 | Engine |
| Froakie | 2 | 2/3 | Engine |
| Quaxly | 2 | 3/2 | Engine |
| Wailmer | 2 | 1/5 | Standard |
| Croconaw | 3 | 3/3 | Engine |
| Quaxwell | 3 | 3/3 | Engine |
| Psyduck | 3 | 3/4 | Standard |
| Shellder | 3 | 1/6 | Standard |
| Frogadier | 4 | 4/4 | Engine |
| Wailord | 4 | 2/7 | Standard |
| Golduck | 4 | 4/4 | Engine |
| Cloyster | 4 | 2/7 | Standard |
| Tatsugiri | 4 | 3/5 | Engine |
| Feraligatr | 5 | 5/5 | Engine |
| Quaquaval | 5 | 5/5 | Engine |
| Vaporeon | 5 | 4/7 | Standard |
| Greninja | 5 | 6/4 | Engine |
| Gyarados | 6 | 8/6 | Standard |
| Kyogre | 6 | 5/7 | Engine |
| Palkia | 6 | 6/6 | Engine |

### Grass (decided)

*More HP than Atk.* Larvesta and Volcarona are listed under Fire.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Treecko | 1 | 2/2 | Standard |
| Rowlet | 1 | 2/2 | Standard |
| Snivy | 2 | 2/3 | Engine |
| Oddish | 2 | 2/4 | Standard |
| Applin | 2 | 3/3 | Standard |
| Grovyle | 3 | 3/3 | Engine |
| Dartrix | 3 | 3/4 | Standard |
| Gloom | 3 | 3/4 | Standard |
| Tropius | 3 | 2/4 | Engine |
| Servine | 4 | 3/5 | Engine |
| Vileplume | 4 | 4/5 | Standard |
| Flapple | 4 | 5/3 | Engine |
| Appletun | 4 | 3/5 | Engine |
| Sceptile | 5 | 5/5 | Engine |
| Decidueye | 5 | 5/6 | Standard |
| Leafeon | 5 | 4/7 | Standard |
| Serperior | 5 | 4/6 | Engine |
| Celebi | 6 | 6/6 | Engine |
| Shaymin | 6 | 5/7 | Engine |

### Psychic (decided)

*Fragile early, sturdy engines.* Dual types already listed above are left out.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Abra | 1 | 1/3 | Standard |
| Spoink | 1 | 1/3 | Engine |
| Gastly | 2 | 4/2 | Standard |
| Ralts | 2 | 2/3 | Engine |
| Meditite | 2 | 3/3 | Standard |
| Kadabra | 3 | 3/4 | Standard |
| Grumpig | 3 | 2/4 | Engine |
| Haunter | 3 | 5/2 | Standard |
| Misdreavus | 3 | 3/3 | Engine |
| Alakazam | 4 | 3/5 | Engine |
| Kirlia | 4 | 3/5 | Engine |
| Medicham | 4 | 4/4 | Engine |
| Mismagius | 4 | 4/5 | Standard |
| Espeon | 5 | 4/6 | Engine |
| Gengar | 5 | 7/4 | Standard |
| Gallade | 5 | 5/5 | Engine |
| Gardevoir | 6 | 5/7 | Engine |
| Mewtwo | 6 | 8/6 | Standard |

### Fighting (decided)

*Solid attackers.* Dual types already listed above are left out.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Machop | 1 | 2/2 | Engine |
| Riolu | 1 | 1/3 | Standard |
| Mankey | 2 | 3/2 | Engine |
| Timburr | 2 | 2/4 | Standard |
| Machoke | 3 | 3/3 | Engine |
| Gurdurr | 3 | 2/4 | Engine |
| Lucario | 3 | 3/4 | Standard |
| Machamp | 4 | 3/5 | Engine |
| Primeape | 4 | 5/3 | Engine |
| Hawlucha | 4 | 5/4 | Standard |
| Kubfu | 4 | 6/5 | Body |
| Conkeldurr | 5 | 4/6 | Engine |
| Urshifu | 6 | 7/5 | Engine |
| Zamazenta | 6 | 4/8 | Engine |
| Terrakion | 6 | 5/7 | Engine |

### Dark (decided)

*High Atk, meant to faint.* Dual types already listed above are left out.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Zubat | 1 | 2/2 | Standard |
| Purrloin | 1 | 2/2 | Standard |
| Golbat | 3 | 4/2 | Engine |
| Deino | 3 | 4/3 | Standard |
| Crobat | 4 | 5/3 | Engine |
| Liepard | 4 | 5/4 | Standard |
| Absol | 4 | 5/3 | Engine |
| Zweilous | 5 | 6/5 | Standard |
| Umbreon | 5 | 3/7 | Engine |
| Hydreigon | 6 | 7/5 | Engine |
| Darkrai | 6 | 6/6 | Engine |

### Dragon (decided)

*Late power.* Dual types already listed above are left out.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Dratini | 3 | 2/4 | Engine |
| Gible | 3 | 4/2 | Engine |
| Axew | 3 | 4/3 | Standard |
| Gabite | 4 | 4/4 | Engine |
| Fraxure | 4 | 5/3 | Engine |
| Duraludon | 4 | 3/6 | Standard |
| Dragonair | 5 | 4/6 | Engine |
| Garchomp | 5 | 5/5 | Engine |
| Haxorus | 5 | 6/4 | Engine |
| Druddigon | 5 | 4/7 | Standard |
| Drampa | 5 | 3/7 | Engine |
| Dragonite | 6 | 6/6 | Engine |

### Normal (decided)

*The best plain bodies.* Dual types already listed above are left out.

| Card | Badge | Atk/HP | Level |
|---|---|---|---|
| Pidgey | 1 | 2/2 | Standard |
| Meowth | 1 | 2/2 | Standard |
| Eevee | 2 | 3/3 | Standard |
| Lillipup | 2 | 2/4 | Standard |
| Slakoth | 2 | 2/3 | Engine |
| Pidgeotto | 3 | 3/3 | Engine |
| Persian | 3 | 4/3 | Standard |
| Porygon | 3 | 3/4 | Standard |
| Lickitung | 3 | 2/4 | Engine |
| Pidgeot | 4 | 4/4 | Engine |
| Herdier | 4 | 3/6 | Standard |
| Vigoroth | 4 | 4/4 | Engine |
| Porygon2 | 4 | 4/5 | Standard |
| Smeargle | 4 | 6/3 | Standard |
| Stoutland | 5 | 3/7 | Engine |
| Lickilicky | 5 | 3/7 | Engine |
| Porygon-Z | 5 | 5/5 | Engine |
| Slaking | 6 | 8/8 | Body |
| Terapagos | 6 | 5/7 | Engine |
| Regigigas | 6 | 8/8 | Body |

---

## Items (decided)

### Type items

| Item | Badge | Type | Cost | Text | Changed? |
|---|---|---|---|---|---|
| Charcoal | 3 | Fire | 1 | Recoil 1: give a friendly Fire Pokémon +4/+1. | No |
| Flame Orb | 4 | Fire | 2 | A friendly Fire Pokémon permanently gains "Whenever you take Recoil damage, gain +1/+1." | Yes |
| Life Orb | 5 | Fire | 2 | Recoil 3: give your Fire Pokémon +3/+3. | No |
| Mystic Water | 3 | Water | 1 | Trigger a friendly Water Pokémon's Rest effect. | No |
| Sea Incense | 4 | Water | 2 | Your Water Pokémon give you their Moves again. | Yes |
| Damp Rock | 5 | Water | 2 | Your Water Pokémon's Rest effects trigger an extra time this turn. | No |
| Miracle Seed | 3 | Grass | 2 | Grass Pokémon in the Mart have +1/+1 for the rest of the game. | Yes |
| Big Root | 4 | Grass | 2 | A friendly Grass Pokémon Absorbs a Pokémon in the Mart. | Yes |
| Growth Mulch | 5 | Grass | 3 | Give your Grass Pokémon and Grass Pokémon in your current Mart +3/+3. | Yes |
| Twisted Spoon | 3 | Psychic | 1 | Discard 1: give your Psychic Pokémon +1/+1. | No |
| Mental Herb | 4 | Psychic | 2 | Get 2 Abras. | Yes |
| Odd Incense | 5 | Psychic | 3 | Trigger the Teleport effects of all Pokémon on your bench without discarding them. | No |
| Protein | 3 | Fighting | 1 | Get 2 Gems. | No |
| Black Belt | 4 | Fighting | 2 | A friendly Fighting Pokémon permanently gains "Strike: use a Gem on this." | Yes |
| Macho Brace | 5 | Fighting | 3 | Your Gems give an extra +1/+1 for the rest of the game. Get a Gem. | No |
| Black Glasses | 3 | Dark | 1 | Trigger a friendly Dark Pokémon's Aftermath effect. | No |
| Focus Sash | 4 | Dark | 2 | A friendly Dark Pokémon permanently gains Sturdy. | Yes |
| Black Sludge | 5 | Dark | 2 | Make a friendly Pokémon faint for good. Give your Dark Pokémon +3/+3. | No |
| Dragon Fang | 3 | Dragon | 1 | Give a friendly Dragon Pokémon +3/+2. | No |
| Haban Berry | 4 | Dragon | 2 | Give a friendly Dragon Pokémon +3/+3. Get a random Mart item. | Yes |
| Draco Plate | 5 | Dragon | 3 | A friendly Dragon Pokémon permanently gains Sweep. | No |

**Dropped:** Grassy Seed, and Toxic Orb until Flying arrives.

### Neutral and evolution items

All 14 neutral items in [items.md](items.md) and all evolution items stay as they are. One neutral item is new:

| Item | Badge | Cost | Text |
|---|---|---|---|
| Poké Doll | 1 | 1 | Give a Pokémon +3 HP and Follow Me. |

### Watch

1. **Exp. Share and Sitrus Berry** scale hard with Dragon, because extra stats apply to every Pokémon they affect.
2. **Black Glasses** can trigger a lasting buff for 1 money. Likeliest to need a higher price.
3. **Mental Herb** helps any player triple Abra for a Present.

---

## Special forms (decided)

Each form has its final stage's total plus 6 and keeps everything that stage did. G-Max Eevee is the exception: it doesn't keep Eevee's Runaway.

| Form | From | Type | Atk/HP | Text |
|---|---|---|---|---|
| Mega Charizard X | Charizard | Fire/Dragon | 9/7 | Sweep. After you play another Fire or Dragon Pokémon, Recoil 1 and gain +4/+2. Whenever you reroll, give your Fire and Dragon Pokémon +2/+2. |
| Mega Charizard Y | Charizard | Fire/Flying | 9/7 | After you play another Fire Pokémon, Recoil 1 and gain +4/+2. Whenever you reroll, give your Fire Pokémon +3/+3. |
| Mega Gardevoir | Gardevoir | Psychic | 8/10 | Outlet: once per turn, discard a card to get a random Psychic Pokémon. Whenever you discard a card, give your Psychic Pokémon +4/+4. |
| Mega Gengar | Gengar | Psychic/Dark | 10/7 | Sturdy. Aftermath: summon 2 Poochyena with Sturdy, with +2/+2 for each card you discarded this turn. |
| G-Max Eevee | Eevee | Normal | 6/6 | Rest: give your other Pokémon +1/+1. |

## Tokens (decided)

| Token | Type | Atk/HP | Where | Text |
|---|---|---|---|---|
| Sunkern | Grass | 1/1 | Hand and board | 3 Sunkern become a Sunflora, with a Present. Counts as Badge 1. |
| Sunflora | Grass | 3/3 | Hand and board | Send Out: Grass Pokémon in the Mart have +1/+1 for the rest of the game. Counts as Badge 2. 3 of them go Shiny. |
| Poochyena | Dark | 1/1 | Combat only | Counts as Badge 1. |

Tokens never appear in the shop.

## Trainers (decided)

| Trainer | Kind | Skill | Effect | Armor |
|---|---|---|---|---|
| Erika | Passive | *Overgrowth* | Every time you buy 3 Grass Pokémon, get a Sunkern. | 8 |
| Maylene | Active, free | *Bulk Up* | Get a Gem. | 8 (placeholder, untested) |

The other seven MVP trainers keep their skills.

---

## Built

All of it is in the game, and none of it is balanced or playtested. The details the code had to settle are in [prototype.md](prototype.md) §3, rules 31–45. One difference from the rules above: you discard to an Outlet with a **Discard button** on the Pokémon, not by dragging a card onto it, because dropping a card there already plays it or uses it.

Don't run AI games to balance it without the user's consent.
