# Trainer art: how to add portraits and skill art

Every trainer has two pictures, found by file name (`src/ui/trainerArt.ts`):

| Kind | File | Size | What it shows |
|---|---|---|---|
| Portrait | `src/ui/trainers/portraits/<trainer>.webp` | 1280×800 (16:10), or 800×800 | The trainer's face, centered a little above the middle (the UI crops at `object-position: 50% 15%`) |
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
7. **Sharpen a portrait.** The title screen draws portraits about 620px high, and a card gives only 250 to 400, so a plain cut looks soft there. `tools/sharpen_portraits.py` enlarges them with Real-ESRGAN's anime model; its first lines say how to install and run it. `crop` writes the soft cut again, so sharpen after every `crop` of a portrait. Skip it when the cut is already over 400px high (Erika, Flannery and the square ones the user supplied are left as they were).
8. **Check it.** Run `sheet <trainer> ...` and read `.art/sheet.png`. Fix boxes that cut the face, show a border or are too small, then cut again. Then check it in the game and show the user that preview, not only the sheet, before committing. The preview is the in-game view (the trainer panel at the bottom right of the Mart screen), not the trainer-choice screen: start your own dev server (see CLAUDE.md), click Play, put the trainer into the first choice with `pkm.ui.game.offers[0][0] = '<Name>'; pkm.render()` in the browser console, pick them, and screenshot the panel, zoomed in. It shows the portrait crop and the skill tile together, which a flat sheet doesn't. Which picture stands for a skill is the user's call, so propose it and let them swap any.
9. **Record a picture that isn't in `CROPS`** (one the user supplied, or one cut by hand) in the list below.

## Pictures that aren't in `CROPS`

Every trainer has both pictures. These didn't come from `CROPS`, so this is the record of their source:

- **Clair:** she has no card of her own. Her portrait is cut from the card Kingdra (Astral Radiance TG03, and its Japanese printing S8b 190), which TCGdex has at `en/swsh/swsh10/TG03` and `ja/S/S8b/190` but doesn't list. Box: x 191, y 280, 198 px square, enlarged like the others (saved 800×800, 2026-12-24). The Ability's name runs across the bottom of that box. The two printings have different words there, so each fills in what the other hides, and the little that both hide (her cape and bodice, at the bottom edge) was painted in. Her skill art is Kingdra ex (svp-131), in `CROPS`. The portrait is not in `CROPS`.
- **Taunie:** there is no TCG card of her. Her skill art is a picture the user supplied (2026-12-20): her brushing her hair, cut square from x 0, y 50, 380 px wide of the 380×496 original. It is not in `CROPS`. Her portrait is another picture the user supplied (2026-12-24): her holding a Poké Ball, 1024×1618, from x 152, y 95, 770 px square (saved 800×800, not enlarged with the upscaler), so the skill tile stays clear of her eyes. The cut leaves out the "ZA" logo on the left. It is not in `CROPS` either.
- **Elesa:** her portrait is cut from a picture of the card Elesa's Sparkle (Crown Zenith 147/159) that the user supplied (2026-12-20), from x 88, y 213, 560×350 px of the 736×1024 original. Her skill art is cut from another printing the user supplied, Fusion Strike 260/264, from x 122, y 145, 350 px square. Neither is in `CROPS`.
- **Ariana:** both pictures are cut from cards the user supplied (2026-12-20), Team Rocket's Ariana (Destined Rivals), 736×1024. Portrait: 237/182, from x 250, y 225, 435 px square (saved 800×800), because in a 16:10 cut the skill tile covered her face. Skill art: 224/182, from x 44, y 146, 512 px square. Neither is in `CROPS`.
- **Gwynn:** both pictures are cut from cards the user supplied (2026-12-20), Gwynn (set code PBL), 736×1024. Portrait: 109/084, from x 215, y 220, 440 px square (saved 800×800), so the skill tile doesn't cover her face. Skill art: 119/084, from x 130, y 146, 516 px square. Neither is in `CROPS`.
- **Rosa:** both pictures are cut from cards the user supplied (2026-12-20), Rosa's Encouragement (set code POR), 736×1024. Portrait: 123/088, from x 240, y 172, 450 px square (saved 800×800), so the skill tile doesn't cover her face. Skill art: 114/088, from x 140, y 146, 476 px square. Neither is in `CROPS`.
- **Katy:** both pictures are cut from cards the user supplied (2026-12-20), Katy (Scarlet & Violet), 736×1024. Portrait: 237/198 (full art), from x 160, y 140, 480 px square (saved 800×800). Skill art: 177/198, from x 197, y 150, 376 px square. Neither is in `CROPS`.
- **Emma:** both pictures are cut from cards the user supplied (2026-12-20), Emma (set code CRI), 736×1024. Portrait: 107/086 (full art), from x 130, y 140, 520 px square (saved 800×800). Skill art: 077/086, from x 190, y 148, 380 px square. Neither is in `CROPS`.
- **Roxie:** both pictures are cut from cards the user supplied (2026-12-20), Roxie's Performance (set code CRI), 736×1024. Portrait: 112/086 (full art), from x 190, y 140, 510 px square (saved 800×800). It stops at x 700 and y 650 to keep out the card's border and rules text. Skill art: 121/086, from x 150, y 160, 540 px square. Neither is in `CROPS`.
- **Canari:** both pictures are cut from cards the user supplied (2026-12-20), Canari (set code ASC), 736×1024. Portrait: 257/217, from x 160, y 140, 480 px square (saved 800×800). Skill art: 291/217, from x 150, y 190, 360 px square (a wider cut made her too small in the tile). Neither is in `CROPS`.
- **Viola:** both pictures are pictures the user supplied (2026-12-20), not TCG cards, so neither is in `CROPS`. Portrait: her with Surskit and Vivillon on a spider web, 750×1000, from x 200, y 90, 500 px square (saved 800×800); the artist's watermark at the bottom left is outside the cut. Skill art: her photographing Vivillon on a white background, 600×640, from x 10, y 50, 450 px square (cut off at the right, so her legs run past the edge).
- Art made before 2026-12-19 was cut by hand and is not in `CROPS`.
