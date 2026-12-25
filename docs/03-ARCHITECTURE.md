# Technical plan and architecture

## Stack
| Part | Choice | Why |
|---|---|---|
| Game rules | Plain JavaScript modules in `game/`, no dependencies | The *same* code runs on phone and server |
| Interface | HTML, CSS, SVG, one canvas for races | The game is menus and cards. Small download, runs on weak phones |
| Mobile | Installable web app now, Capacitor shell for the stores | One codebase for Android and iOS |
| Local storage | IndexedDB, 3 rotating slots with checksums, localStorage emergency copy | Survives crashes and corruption |
| Backend | Node 22.13+ with built-in HTTP and SQLite | Nothing to install |

A game engine such as Unity or Godot was considered and rejected: there is no world, physics or movement, and it would add tens of megabytes and split rules between client and server.

## Modules
```
game/   core/     rng, state and money posting, advance (time), store (action dispatcher)
        engines/  betting, virtual, business, stocks, life, finance, social, events
        data/     catalogues, sports test feed
        config.js every balance number that matters
web/    save.js, net.js, clock.js, ui/*
server/ index.js (HTTP), db.js, verify.js (replay), sports/ (provider adapter)
```
Engines never touch the screen, network or storage. The interface never changes state directly.

## One way in
Every change is `dispatch(state, action, time)`:
1. `advance(state, time)` runs all hours since the last action.
2. The action is validated and applied, or refused with a reason.

Random numbers come from a generator stored in the save. So the same starting save plus the same actions always gives the same result, no matter how often time was advanced in between.

## Anti-cheat
The phone records its actions. When online it uploads them. The server **replays** them on its own copy, using its own fixtures, odds and results. Rankings, friend loans and balances come only from the server's copy. An edited save simply does not match and is replaced.

Known limit: the random seed is in the save so that offline play works. A determined cheater can read it and predict virtual games. A fully cheat-proof mode would need virtual games to be online only.

## Sports data
Provider: The Odds API v4 (terms read December 2026: commercial app use allowed, reselling the raw feed not allowed, attribution not required).
- The key stays on the server (`ODDS_API_KEY`). Phones never see it.
- 1 credit per odds call per competition, 2 per results call. Free plan: 500 credits a month, enough for about 3 competitions a day. 20,000 credits cost $30 a month.
- **Gaps:** only 8 basketball competitions with scores are listed, not 20. Many tennis events have odds but no scores feed. Championship odds have no results feed, so `server/data/manual-results.json` is used to settle them.
- With no key the game uses a generated feed of fictional teams, marked **TEST DATA** everywhere.

## Needs the owner's accounts
Sports API key, AdMob account, hosting with a domain, Google Play and Apple developer accounts, a Mac for iOS builds, legal review of simulated gambling.
