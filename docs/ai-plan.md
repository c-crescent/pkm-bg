# Plan: a smarter Normal AI

Started 2026-12-18. The balance run waits on this: today the AI plays every trainer the same way, so trainer placements mostly measure how well the AI happens to fit each one.

## Decisions (user, 2026-12-18)

1. **Briar** may simulate the fight she bets on, using both players' fields.
2. **Builds, not a fixed type:** each build has a set of core cards. The AI doesn't commit to its trainer's type up front. Once it has found a build's core cards, it commits to that build. Most types have 2 builds; the user lists them, one type at a time, starting with Fire.
   **Before it has a build, the AI plays for tempo:** it buys the cards that give the most stats for the ₽, and it is willing to roll past, or sell, cards that don't help.
3. **Measuring:** running AI games for `ai-duel` is allowed (about 200 games per comparison). Other AI games (`npm run sim`, `npm run balance`, `AI_GAMES=1`) still need the user's OK.
4. This file tracks the work.

## What the AI gets wrong today

- **No build plan.** A Pokémon gets at most a small bonus for sharing a type with the board.
- **Active skills:** most are used only with spare ₽ after buying, and a fixed list always uses the rest. Nemona's Copycat fires when the AI can't afford anything, so it replaces the Mart and then buys nothing from it. Briar bets at random.
- **Passive trainers** change nothing about how the AI plays.
- **The level curve is fixed** (1, 2, 2, 3, 3, 4, 4, 5, 5, 6), whatever the HP, ₽ or trainer.

## Steps

- [ ] **1. A way to measure.** Keep a frozen copy of today's AI as the baseline. Add `npm run ai-duel`: on the same seeds, new-AI players against baseline players, with average placement for each trainer, new against old.
- [ ] **2. Builds.** A table of builds, each with its core cards and the cards that support it. The AI scores Pokémon toward the builds it could reach. Once it holds a build's core cards, it commits: that build's cards score much higher, and off-build cards become sell fodder. It plays to the build's identity: Fire watches its Recoil budget, Water spends its Moves on its keepers, Grass values Mart buffs, Fighting saves Gems for Fighting Pokémon, and Dark values Aftermath fodder. **Needs the build list and core cards first (see "Open").**
- [ ] **3. A plan for each active skill.** The fixed list becomes one entry per trainer: when to use the skill, on what, and how much ₽ to keep back for it.
  - [x] Cynthia: Amulet Coin first, before any buy, on turns 1, 2 and 3. After that, only with ₽ left over that can't buy anything (user, 2026-12-18; built).
  - [ ] Nemona: Copycat at the start of the turn, before buying, when the last opponent's field has a copy that completes a pair or triple, or beats the Mart. Otherwise skip it.
  - [ ] Briar: simulate the fights she could bet on with both fields, and bet on the likelier winner, in the fight she's surest about.
  - [ ] Nessa: lean toward Atk until the field reaches 30 Atk, then use the skill every turn.
  - [ ] Karen: Sturdy on the Pokémon most likely to die early: the one with Taunt, or the first attacker.
  - [ ] Mela: Starfire whatever is worth the most over its normal price.
  - [ ] Maylene, Bea, Sada, Agatha: hold ₽ for the skill before buying.
- [ ] **4. Passive trainers.**
  - Erika prefers Grass Pokémon, and buys her badge when the ₽3 discount lands.
  - Gardenia counts cheap items toward the next Ogerpon.
  - Lusamine is happier to sell and replace Pokémon, since each sale refunds ₽1.
  - Dawn and Taunie level toward the badges their Discovered Pokémon wait on.
  - Sonia holds the copies of her line for the triple.
  - Flannery and Lana follow from the builds in step 2. Gloria and Zinnia need nothing.
- [ ] **5. A level curve that reacts.** Level faster when the AI is healthy and rich. Hold back to buy stats when HP is low or the field is weak. Never level if it leaves no ₽ to fill an empty field.

**Done when:** in `ai-duel`, every trainer places at least as well with the new AI as with the baseline, and none does worse. Then rewrite the combo sections of `scripts/balance.ts` and do the balance run.

**Not in this pass:** Easy and Hard AI, searching ahead over moves, and the trainer-preference list for picking a trainer. During sims, picks stay random so every trainer gets an even sample.

## Open

- **Builds and their core cards**, from the user, type by type: Fire (next), then Water, Grass, Fighting, Dark and Normal. Already named in `docs/types-bg.md`: the Deep Blue cards (Greninja line), Critter Wrangler (Feraligatr line) and the Eternal build (Alolan Rattata, Hoopa, Aegislash).
