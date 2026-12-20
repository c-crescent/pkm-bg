# Build Planner (0.5.1)

> Designed with the user and **built on 2026-12-20**, for 0.5.1. Rules and storage: `src/ui/builds.ts` (tests: `tests/builds.test.ts`). UI: the "build planner" section of `src/ui/main.ts` and of `src/ui/style.css`. No save compatibility between versions is needed (user), so the storage format can change freely.

## What it is

In the Pokédex (title screen and in a game) you can mark up to **7 Pokémon cards** as a build, save builds to localStorage (up to **20**), select, edit, duplicate, delete, export and import them. A selected build makes its cards **glow in the Mart** during a game.

## Decisions (user)

- 7 cards per build (a board has 7 slots), 20 builds. Pokémon only: items can't be marked.
- Marking is **in the Pokédex only**, in both the title modal and the in-game view (`dexPanel()` in `src/ui/main.ts` serves both).
- **Selecting a build highlights its cards in the Mart.** The highlight is a gold glow plus a **ribbon hanging off the card's top right corner**. **No numbers anywhere**: a gold number read as a money cost (user).
- **No Load button**: clicking a build's row selects it (fills the marks and the name). **No Rename**: edit the Name field while it is selected. **Save** is the default button: with a build selected it overwrites it, with none selected it creates a new one (at least one mark) and selects it. **It lights up when, and only when, there is a change to save** (user); the order of the marks isn't a change. Selecting another build drops unsaved edits without a warning (user). **Duplicate** makes "X (copy)" from the current marks and selects it. Each row also has Duplicate, Export, and Delete (a second press confirms).
- **Unsaved edits don't glow in the Mart** (user): only the saved version of the selected build does.
- **Clear** empties the marks only: the name stays (user), and so does the selection.
- **Switching builds** (user, 2026-12-20): the gold chip that names the selected build is a **switcher**, in the Pokédex and in the Mart. Pressing it opens a menu of all builds (name and mini sprites); one press switches and closes it. With none selected it reads "Choose a build". In the Mart, the chip and each row of the menu also say how many of that build's cards are there now ("2 here"). ✕ on the chip still unselects.
- **Export and import do one build at a time** (user; there is no Export all). Export gives a copyable code (`PKB1.` + base64 of a JSON list: the name, then the card names) or a file; **Import** takes one code, skips cards this version doesn't have and says how many. Import is disabled at 20 builds. Clearing, loading or deleting never touches the game.
- Out of scope: sharing by link, anything the AI does with builds.

## Prototype (the looks)

`docs/build-planner/`: `index.html`, `planner.css` (what is new; the rest is the game's `style.css`), `mock.ts` (in-memory state, all the markup) and `names.json` (the 25 sample cards). It was bundled with `esbuild mock.ts --bundle --format=iife --outfile=mock.js`, next to a copy of `src/ui/style.css` and the sprites in `public/sprites/pokemon/`. It is kept only as the record of the agreed looks: the game's version is the one to change.

What the prototype settled:

- A collapsible **Build planner** panel above the Pokédex filters: a header (count `n / 7`, the selected build as a gold chip, which is also the switcher, with ✕ to unselect, "Saved builds n / 20" toggle), the 7 slots (a sprite each, hover shows ✕ to unmark), the Name field and Save / Duplicate / Export / Clear.
- The saved-builds list under it: one row each (name, `n / 7 cards`, 7 mini sprites, actions), scrolling in a box of about 3 rows so the card grid keeps most of the height. Import sits under the list. Export and Import are small sheets over the Pokédex.
- A marked card in the Pokédex: gold ring and the ribbon (`.bp-flag` in the game). At 7 marks the rest dim, with a toast saying why. In the Mart the ribbon and glow are the same, and a gold chip counts how many of the build are in the Mart.
- The menu: arrow keys and Enter work, Esc or a press elsewhere closes it, and focus returns to the chip. The saved-builds list and the menu keep their scroll place on a re-render, and bring the selected build into view when they open or the selection changes.
- A landscape phone (the game's phone layout): the list starts closed, and takes the place of the slots while it is open.
- The prototype also has a portrait layout. The game doesn't: it is landscape only.

## How it is built

- **Storage:** `pkm-builds` holds `{ builds: { id, name, cards }[], draft: { name, cards }, active }`. The key must not start with `pkm-save`, because `sweep()` in `save.ts` deletes those. The draft keeps unsaved marks and the name through a refresh. Loading drops unknown and duplicate cards and trims to the limits. When the browser refuses a write, the planner says so and goes on in memory.
- **It only reads the game**, so it needs no `take(...)` and changes no save.
- **In the Pokédex** a change is swapped in place (`showPlan`), not rendered, so the card list keeps its place and pictures. In the Mart it is a normal `render()`. `keepPlan` gives the lists their scroll place and the controls their focus back (`data-focus`).
- **Touch:** a tap opens a card's details as before, and "Mark for build" / "Unmark" is a button there.
- **Tokens can't be marked**, since they never come to the Mart. Their cards have no click.
- **The Mart glow** is a layer of its own (`.bp-glow`), so the frozen, pickable and evolution effects keep working. The chip takes no room from the cards, and shows once there is a saved build.
- **On a phone** the Mart's label stands on its side, and so does the chip. ✕ is left out there (too small to press): unselect in the Pokédex.
- **Files** hold the code as text (`.txt`). Import takes a pasted code or such a file.

## Chosen while building (the user can change them)

- The planner opens expanded, in a game too. The saved-builds list starts closed on a phone.
- A card whose type isn't in this game stays in the build and shows greyed, with "(not in this game)" in its tooltip. The list doesn't say it in words.
