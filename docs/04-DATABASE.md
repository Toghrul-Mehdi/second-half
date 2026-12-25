# Database schema

## On the phone (IndexedDB `second-half`)
| Store | Key | Content |
|---|---|---|
| `saves` | slot 0..2 | `{n, savedAt, checksum, json}`. Writes rotate, so two older good copies always exist |
| `journal` | seq | `{seq, t, a}` actions not yet verified by the server |
| `meta` | name | online token, clock offset, cached fixtures |

Loading picks the newest slot whose checksum matches, compares it with the localStorage copy, and takes the newer valid one.

### Save document
```
v, id, seed, rng, createdAt, tz, simTo, currency, player, balance, mental, credit
ledger[], totals, limits, bets{active,history,stats}, outrights
virtual{cards,history,wagered,returned}
home, rent, properties[], vehicles[], items[], market
businesses[], company, stocks{list,holdings}
npcs[], love{partner,pool,ex}, chats{npcId:[]}, tips[], lent[]
net{cars,bets,stocks,biz}, title, titled{}   -- status title
loans[], arrears, events{pending,log,cool,queue,next}, notes[], ended
```
Money is stored in currency units rounded to cents, and only `post()` may change `balance`.

Businesses and vehicles also keep `paid`, the purchase price, for the net earnings of a sale.

## On the server (SQLite)
```sql
players(id PK, name, code UNIQUE, token_hash UNIQUE, created_at, state JSON, seq,
        winnings, assets, roi, avg_odds, bets, business, updated_at)
friends(a, b, status, PRIMARY KEY(a,b))          -- pending | accepted
messages(id PK, from_id, to_id, body, created_at)
slips(id PK, player_id, bet JSON, created_at)
loans(id PK, lender, borrower, amount, outstanding, due_at, status)
grants(id PK, player_id, amount, reason, loan_id, applied)  -- server-issued money moves
fixtures(id PK, sport, league, start_at, data JSON, status, home_score, away_score, synced_at)
odds_history(fixture_id, seen_at, odds JSON)     -- proves the price a bet was struck at
kv(key PK, value)                                -- sync times, credits left
```
