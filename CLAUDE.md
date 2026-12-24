# CLAUDE.md

## Testing in the browser

- Always start your own dev server on a different port, and never use the user's (normally port 5173).
- Vite refuses a second dev server for the same project unless you bypass its lock: `npx vite --port 5199 --strictPort --bypass-lock`. If that port is taken, pick another.
- Stop only the server you started when you're done.

## Git

- Work and commit directly on `main` unless the user says otherwise. Don't create a branch first.

## Runaway effects

- Whenever a Runaway effect is added (a new card, or Runaway given to an existing one), ask the user whether it gets its own trigger animation. Never decide it for them: some have one, some don't need one.
- The sold card does not stay on the field to show it. An animation is subtle and made for that card.
- Record each decision in the Runaway table in `docs/animations-todo.md`.

## Tuning bots

- Follow `docs/lab.md` and use `npm run lab`; don't write new duel scripts. A test may take up to 10 minutes without asking.
- Commit its log (`docs/lab/`) with the change, ideas that failed included.
