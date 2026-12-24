# TODO: effects without an animation

From a sweep of every trigger and effect on 2026-12-19, by reading the code (not watched in the browser). Sorted from easiest to hardest, and roughly easiest first within each level. Tick an item once it has been seen working in the browser.

The pieces to reuse, all in `src/ui/main.ts`: emblem glow (`light`), stat bumps (`noticeStats`), card flights (`fly`), arrivals (`noticeArrivals`), the Poké Ball (`sendOuts`), the combat faint and damage numbers (`fainting`, `splats`).

## 1. Easy: the animation exists, it just isn't shown

- [x] **Retaliate** (combat): the bolt is drawn but never lit. Add `retaliate` to `emblemOf`. *Kangaskhan, Cyclizar, Aegislash*
- [x] **Start of turn**: the glow starts before the fight is played, so it is over when the Mart returns. Hold it until then. Quaquaval also has no bolt to light. *Kecleon, Quaquaval*
- [x] **Stalwart block and Toxic** (combat): the cue is skipped unless it is the last event of the hit. Collect them in `land`, as the damage numbers are.
- [x] **False Swipe** (combat): HP counts down to 1 with no number on the card.

## 2. Medium: reuse an animation somewhere new

- [x] **Mart buffs**: stat bumps skip Mart cards (`statCards`). They need an id that survives the row closing up (the slot id). *Ninetales, Capsakid, Indeedee, Lilligant, Oricorio, Honey, Poffin, Pokéblock, Jungle Healing and others*
- [x] **Item, TM or Gem used on a Mart Pokémon**: no flight to the target. `finishFlow` only flies to a field target.
- [x] **Lure Ball, Starfire**: the card should fly from the Mart to the hand, as a bought one does. *Lure Ball, Mela*
- [x] **Summons** (combat): tokens just appear. *Houndour, Houndoom, Houndstone, Mienshao, Hoopa, Aegislash, Zinnia*
- [x] **Summon from the hand** (combat, 2026-12-20): the copy leaves your card in the hand, which stays and lights; a rival's hand isn't shown, so theirs drops in from the top edge of the field. Shinx's Prankster from the hand lights its card too (`fromHand`, `litHand` in `main.ts`). Seen in the browser for Shinx on both sides; Pincurchin and Luxio send the same event, so they share the code but were not watched one by one. *Shinx, Pincurchin, Luxio*
- [x] **Recoil**: HP or armor just changes. Reuse the hit from a lost fight, plus a cue when it is negated. *Charmander, Charizard, Torkoal, Charmeleon rerolls, Volcanion, Explorer Kit, Mela; negated by Vulpix, Ninetales*
- [x] **₽ and armor gained**: coins only animate when spent. *Pearl, Relic Coin, Iron Hands, Cynthia, Max Repel*
- [x] **Training completed**: the counter disappears. Needs a hook in `Game.emit`; in combat only the purple ring shows. *Munchlax, Chatot, Smeargle, Zarude*
- [x] **Choose One**: the choice opens but the card doesn't react. It has no emblem, so it needs a cue of its own. *Farfetch'd, Mankey, Hawlucha, Throh*
- [x] **Shiny Charm**: stats bump, but there is no Shiny flash.
- [x] **Badge 7** (seen in the browser 2026-12-23, with Geeta): Keldeo's Falinks arrives and attacks first; Pecharunt's knock-out (Bouffalant's shot, from the `destroy` frame); Lugia's Shiny flash (Shiny Charm's); Zeraora's Rest on the hand. Geeta's Pokémon arrives in the hand as any gained card does.
- [x] **Magearna's second merge** (a stat bump; seen in the browser 2026-12-23): Magearna takes the merged card's keyword edges and shows its gain together with the Pokémon you merged onto.

## 3. Hard: a new animation, or the card has already left the screen

- [x] **Runaway**: a subtle effect made for the card shows that it triggered. The sold card does not stay on the field, and not every card needs one: the user decides for each (table in section 4).
- [x] **Linked cards** (user, 2026-12-23): they look temporary. The art fades in and out inside a frame of moving dashes; while one is pointed at, held or aimed, the ones it would discard fade (`fleeting` in `main.ts`). With reduced motion nothing moves, and the art is only paler.
- [ ] **Discard**: the card vanishes from the hand. *Sabrina, every "discard a card to…" Activate, and linked cards* (On hold from 2026-12-19, when Discard wasn't coming for a while; Psychic brought it in 0.10.)
- [x] **Knock-out in the Mart phase**: the Pokémon vanishes. Play the combat faint on a copy, with its Aftermath glow. *Spinda, Spiritomb, Agatha, Spell Tag*
- [x] **Incinerate**: the Mart card vanishes. It should burn up, with embers flying to the eater before its stats bump; several in a row play one after another. *Numel, Heatmor, Scovillain, Larvesta, Ho-Oh, Lava Cookie*
- [x] **Keyword gained or lost**: each keyword's edge art comes and goes in its own way: Taunt's shield slams on and breaks in two, Stalwart's bubble swells and bursts, Sturdy's flames flare and are snuffed, Double Hit's gusts blow in and away, and emblems (Toxic, and effects an item teaches) pop in and drop off. Every render compares the cards with the last one (`turns` in `main.ts`), so new cards are covered. Spread needs none (user). Resilient shows only when attacked (user): stone plates take the blow (`guards`), also on the neighbours a Spread attack hits; other damage and losing it show nothing. *Karen, Cloyster, Alomomola, Croconaw, Poké Toy, Assault Vest, Type: Null, Haunter, Silvally*
- [x] **Bouffalant's destroy** (combat): only a purple ring on the victim; nothing links the two. Now a shot any effect with a single target can use: `shoot` and `struck` in `main.ts`, in the color of the source's type.
- [x] **Trainer passives**: the skill's tile beats when the passive triggers (`onPassive`), and what it gives follows. A locked skill stays dim, and bursts into color when it opens (`skillLock` in `main.ts`): *Flannery, Gloria, Zinnia*, and the active skills *Nessa, Bea, Agatha, Sada*. *Erika, Gardenia, Lana, Lusamine, Sonia, Dawn, Taunie* are never locked. Dragon Ascent beats in the fight, for either side, and so do Jasmine's Secrets, each named on the ribbon. *Penny* is never locked; *Poppy* is until Badge 4.
- [x] **"Extra time" cards and Toxicroak**: nothing to add. The user decided on 2026-12-19 that a card that makes other effects trigger again gets no effect of its own and no bolt; what it repeats is what shows. *Terapagos, Castform, Ditto, Oranguru, Kyogre, Toxicroak, Arceus*

## 4. Runaway: which cards get their own effect

The user decides this for each card (2026-12-19). Whenever a Runaway effect is added, add a row and ask.

| Card | Runaway | Already shows | Own effect? |
|---|---|---|---|
| Kecleon | Discover a Pokémon, better each turn | The Discover opens | No |
| Deerling (Summer Form) | Your Pokémon get Atk, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of leaves |
| Deerling (Winter Form) | Your Pokémon get HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of snow |
| Sawsbuck | Your Pokémon get Atk and HP, future Deerling and Sawsbuck improve | Stat gains | Yes: a gust of both |
| Sunflora | Get a Sunkern | The Sunkern arrives in the hand | No |
| Celebi | Discover a Grass Pokémon with Celebi's stats | The Discover opens | No: the changed stats show in color on the options |
| Squawkabilly | Refresh the Mart with Flying Pokémon, then take a random one | The Mart refreshes and the Pokémon arrives in the hand | No |
| Tadbulb (0.5; Shoalfin Mystic) | Your Mart items give an extra +1/+1 for the rest of the game | Nothing else | Yes, short (user, 2026-12-20): it pops like a bubble where it was sold, and a small spark runs to each item in the Mart (`noteBubble`). With no item in the Mart it only pops; with reduced motion nothing plays |
| Pichu (0.5; Tad) | Get a random Electric Pokémon | The Pokémon arrives in the hand | No (user, 2026-12-20) |
| Abra (0.10; Zoatroid) | Get an Unown | The Unown arrives in the hand | No (user, 2026-12-23) |
| Girafarig (0.10; Wandering Willbreaker) | Get 2 linked Mart items | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
| Farigiraf (0.10; Faceless Operative) | Get 2 linked Psychic Pokémon | Both arrive in the hand, with the link on them | No (user, 2026-12-23) |
