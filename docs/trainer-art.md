# Trainer art: how to add portraits and skill art

Every trainer has two pictures, found by file name (`src/ui/trainerArt.ts`):

| Kind | File | Size | What it shows |
|---|---|---|---|
| Portrait | `src/ui/trainers/portraits/<trainer>.webp` | 800×500 (16:10) | The trainer's face, centered a little above the middle (the UI crops at `object-position: 50% 15%`) |
| Skill art | `src/ui/trainers/skills/<trainer>.webp` | 192×192 | The skill: an item, a Pokémon or a scene that matches it |

The file name is the trainer's name in lowercase. Without a file, the UI shows text instead. No code change is needed.

The art is cut from Pokémon TCG cards on [TCGdex](https://tcgdex.dev). Its card images are 600×825. pokemontcg.io was returning 502 errors on 2026-12-19.

## Steps

All commands are `npm run trainer-art -- <command>` (`scripts/trainer-art.ts`). Cards are cached in `.art/cards/` and the pictures for you to look at go in `.art/`, which is gitignored.

1. **Find the gaps.** Run `missing`. It lists every trainer in `src/data/trainers.json` that has no portrait or no skill art.
2. **Find cards.** Run `search "<card name>" ...` with the trainer's name and anything tied to the skill: the card of the same name, the Pokémon it summons, its signature move's Pokémon. It prints the card ids and writes `.art/search.png`. Read that image to choose.
   - Only exact names are kept, because TCGdex matches substrings ("Rika" also finds "Erika's Oddish").
3. **Choose a printing.**
   - **Portraits:** use a full-art or special illustration printing. The face is bigger, so the crop stays sharp.
   - **Skill art:** use a printing different from the portrait's, so the same picture never shows twice. Prefer a card named after the skill (Lana's Aid), or a Pokémon or place the skill is about (Ogerpon for Solar Power, Rayquaza for Dragon Ascent, Aether Paradise for Paradise Reserve).
   - **Avoid** printings with a player's signature over the art (swsh12.5 Champion's Path reprints) and rainbow rares, where the colors are lost.
4. **Read the crop box.** Run `grid <cardId> ...`. It writes `.art/grid.png` with a line every 50px and labels every 100px. Read off `x0, y0, x1, y1` on the 600×825 card.
   - **Portraits:** keep the box at 16:10 (width = 1.6 × height), with the face in the middle and the top third.
   - **Skill art:** make the box square.
   - **Keep out:** the card's name bar, the rules text, the attack text, the "Ancient" or "Single Strike" badges and the card border. On standard cards, the art window is about x 45–555, y 115–430.
5. **Add it to `CROPS`** in `scripts/trainer-art.ts`, with a comment saying what the picture stands for. That table is the record of where each picture came from.
6. **Cut it.** Run `crop <trainer>` (or `crop` alone for every entry). It writes the webp into `src/ui/trainers/`.
7. **Check it.** Run `sheet <trainer> ...` and read `.art/sheet.png`. Fix boxes that cut the face, show a border or are too small, then cut again. Then show the user the sheet before committing. Which picture stands for a skill is the user's call, so propose it and let them swap any.
8. **Update the todo.** Remove any "needs portrait and skill art" note from `docs/trainers-todo.md`.

## What's left (2026-12-19)

- **Rika** (benched): no portrait or skill art. Her cards are sv04-172, sv04-241 and sv04-258.
- **Taunie:** there is no TCG card of her. Her skill art is a picture the user supplied (2026-12-20): her brushing her hair, cut square from x 0, y 50, 380 px wide of the 380×496 original. It is not in `CROPS`. Her portrait looks like fan art (it has an "NG" watermark). Ask the user before replacing it.
- **Elesa:** her portrait is cut from a picture of the card Elesa's Sparkle (Crown Zenith 147/159) that the user supplied (2026-12-20), from x 88, y 213, 560×350 px of the 736×1024 original. Her skill art is cut from another printing the user supplied, Fusion Strike 260/264, from x 122, y 145, 350 px square. Neither is in `CROPS`.
- **Ariana:** both pictures are cut from cards the user supplied (2026-12-20), Team Rocket's Ariana (Destined Rivals), 736×1024. Portrait: 237/182, from x 250, y 225, 435 px square (saved 800×800), because in a 16:10 cut the skill tile covered her face. Skill art: 224/182, from x 44, y 146, 512 px square. Neither is in `CROPS`.
- **Gwynn:** both pictures are cut from cards the user supplied (2026-12-20), Gwynn (set code PBL), 736×1024. Portrait: 109/084, from x 215, y 220, 440 px square (saved 800×800), so the skill tile doesn't cover her face. Skill art: 119/084, from x 130, y 146, 516 px square. Neither is in `CROPS`.
- **Rosa:** both pictures are cut from cards the user supplied (2026-12-20), Rosa's Encouragement (set code POR), 736×1024. Portrait: 123/088, from x 240, y 172, 450 px square (saved 800×800), so the skill tile doesn't cover her face. Skill art: 114/088, from x 140, y 146, 476 px square. Neither is in `CROPS`.
- Art made before 2026-12-19 was cut by hand and is not in `CROPS`.
