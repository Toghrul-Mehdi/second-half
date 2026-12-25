# Second Half

A life, betting and business simulator where a day passes every 10 minutes. You were dismissed for something you did not do, you have 10,000 left, and one day you will buy that company.

**Play in the browser: https://toghrul-mehdi.github.io/second-half/** (invented matches, no online features)

All money is imaginary. Nothing can be bought in or paid out.

## Play
Needs [Node.js](https://nodejs.org) 22.13 or newer. There is nothing to install.

```
npm start
```
Open http://localhost:8123.

**On a phone in the same Wi-Fi:** start with the environment variable `HOST=0.0.0.0` and open `http://<computer's IP address>:8123`. Over plain http the phone cannot install the game or play it offline; browsers allow that only over https.

## Languages
Azerbaijani, English, Turkish and Russian. The first start follows the browser's language, or English if it is another one; the player can change it on the first screen or under Settings. Saves and the engine stay in English and texts are translated when shown (`web/i18n.js`, `web/lang/`), so switching also changes old messages. To add a language, add a file like `web/lang/tr.js` and list it in `LANGS`, `web/sw.js` and the tests. Names of people, teams, places and companies, and the four status titles, are not translated. The translations have not been checked by native readers yet.

## Test data and real data
Without a key, matches, teams and results are invented and marked **Test data** on the betting screens. For real fixtures and odds, get a key from [The Odds API](https://the-odds-api.com) and set `ODDS_API_KEY`. The key stays on the server.

| Variable | Meaning | Default |
|---|---|---|
| `PORT`, `HOST` | Address of the server | 8123, 127.0.0.1 |
| `DB_PATH` | Database file | server/data/game.db |
| `ODDS_API_KEY` | Turns on real sports data | off |
| `ODDS_DAILY_CREDITS` | Most provider credits used per day | 15, fits the free 500 a month |
| `MANUAL_RESULTS=1` | Offers real championship bets, settled from `server/data/manual-results.json` | off |
| `AD_MODE` | `test` accepts the placeholder ad; anything else refuses ads until a network is connected | test |
| `APP_ORIGINS` | Comma-separated origins of the phone app, for example `https://localhost,capacitor://localhost` | none |
| `TRUST_PROXY=1` | Set only behind your own reverse proxy, so request limits count real visitors | off |

`manual-results.json` maps the provider's event id to a result: `{"<id>": {"winner": "Team name"}}`, `{"<id>": {"h": 2, "a": 1}}` or `{"<id>": {"void": true}}`. It exists because the provider has no results for championships and for some tennis matches.

## Check
```
npm test
npm run balance
```
`npm test` covers the rules, saves, the server and cheating attempts. `npm run balance` plays hundreds of simulated stories and prints how rich or indebted they end up. All balance numbers are in `game/config.js`.

## Package for phones
```
npm run build
```
This fills `dist/` for a [Capacitor](https://capacitorjs.com) shell. Set `API_URL=https://your.server` first so the app knows where the server is. The shell itself has not been built or tested.

## Publish without a server
Every push to `main` runs the tests and publishes the game to GitHub Pages (`.github/workflows/pages.yml`). Pages can only serve files, so that copy has no friends, rankings or real sports data.

## Known limits
- Basketball has 8 real competitions with both odds and results, not 20. Tennis depends on which tournaments are running.
- The city's weather is simulated, because the city is fictional.
- Notifications appear while the game is open or in the background, not when it is fully closed.
- Virtual games: the random numbers are part of the save, so a technical player could look ahead. The server blocks invented results, not this.
- A story restored from a backup file cannot join the online rankings, because its history cannot be verified.
- See [docs/05-ROADMAP.md](docs/05-ROADMAP.md) for what is still needed before a store release.

## Map
`game/` rules, shared by phone and server · `web/` interface · `server/` online features and sports data · `tests/`, `tools/` · `docs/` design documents, starting with [the master prompt](docs/00-MASTER-PROMPT.md)
