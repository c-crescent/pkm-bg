# Battlegrounds card database (design reference)

- **File:** `hsbg-cards.json`, every card in the current pool: minions, spells, trinkets, heroes, hero powers, quests, rewards and anomalies. 1,487 cards, downloaded 2026-12-17 (patch 37.2.2).
- **Source:** https://hsbg.cards/api-docs (community API, no key needed, 120 requests per minute). Card text belongs to Blizzard. Use it for ideas only, and don't ship it with the game.
- **Search offline:** `python3 tools/bg_search.py "consume|in the Tavern" --kind minion --type Demon --tier 4`
- **Refresh:** `https://hsbg.cards/api/v1/cards?pool=current&limit=100&offset=0`, then follow `pagination.nextOffset`. Save as one flat array, with `cardType` renamed to `kind`, `minionTypes` to `types`, and HTML tags stripped from `text` and `textGold` (the search tool expects this). Filter by kind with `type=`; `cardType=` is shown in their docs but is ignored.
- **Reading it:** hero-specific buddies and special-mode cards are mixed in with normal shop minions, so check a card before treating it as a standard one. Spells whose text says "Tier 0" scale in the real game.
