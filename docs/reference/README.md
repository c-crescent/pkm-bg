# Battlegrounds card database (design reference)

- **File:** `hsbg-cards.json`, every card in the current pool: minions, spells, trinkets, heroes, hero powers, quests and rewards. 1,487 cards, downloaded 2026-12-16.
- **Source:** https://hsbg.cards/api-docs (community API, no key needed, 120 requests per minute). Card text belongs to Blizzard. Use it for ideas only, and don't ship it with the game.
- **Search offline:** `python3 tools/bg_search.py "consume|in the Tavern" --kind minion --type Demon --tier 4`
- **Refresh:** `https://hsbg.cards/api/v1/cards?pool=current&limit=100&offset=0`, then follow `pagination.nextOffset`. Filter by kind with `type=`; `cardType=` is shown in their docs but is ignored.
- **Reading it:** hero-specific buddies and special-mode cards are mixed in with normal shop minions, so check a card before treating it as a standard one. Spells whose text says "Tier 0" scale in the real game.
