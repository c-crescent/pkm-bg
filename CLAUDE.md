# CLAUDE.md

## Testing in the browser

- Always start your own dev server on a different port, and never use the user's (normally port 5173).
- Vite refuses a second dev server for the same project unless you bypass its lock: `npx vite --port 5199 --strictPort --bypass-lock`. If that port is taken, pick another.
- Stop only the server you started when you're done.

## Git

- Work and commit directly on `main` unless the user says otherwise. Don't create a branch first.
