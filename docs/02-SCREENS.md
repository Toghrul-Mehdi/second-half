# Screen and navigation map

```
Start ─ New game (name, currency, portrait) ─ Story intro ─┐
                                                           ▼
┌──────── bottom navigation, always visible ────────────────────┐
│ HOME          BET            LIFE           PHONE      BANK   │
└──┬────────────┬──────────────┬──────────────┬──────────┬──────┘
   │            │              │              │          │
   ├ ID card    ├ Football     ├ Overview     ├ Chats    ├ Overview, debt meter
   ├ 4 meters   ├ Basketball   ├ Real estate  │  └ Chat  ├ Bank loan
   ├ Live bets  ├ Tennis       ├ Vehicles     ├ Love     ├ Loan shark
   ├ Decisions  ├ Champions    ├ Belongings   ├ Tips     ├ Pawnshop
   ├ Rival goal ├ Virtual      ├ Businesses   ├ Online   ├ Activity ledger
   ├ Wellbeing  │  ├ Horses    └ Stocks       └ Alerts   └ Free 500
   ├ Barber     │  ├ Dogs         └ Company
   └ Settings   │  └ Sugar Nova
                ├ My bets (active, history, stats)
                └ Bet slip (sheet)
```

## Rules shared by every screen
- The top bar always shows balance and game time. Portrait layout, 320 px and up; on wide screens the game sits in a 480 px column.
- One card style, one sheet (slides from the bottom) for details and confirmation, one toast for results.
- Every button either performs its action or states why it cannot.
- Minimum touch target 44 px. Reduced-motion setting respected.

| Screen | Key states |
|---|---|
| Home | Active bets shown as scoreboards, swipe sideways. Empty state links to Bet |
| Bet | Data badge: LIVE FEED with last sync, STALE, or TEST DATA |
| Virtual | Card, stake, animation, result. Leaving mid-race is safe because the result is already saved |
| Life | Owned first, then market |
| Phone | Unread counts. Broken friendships stay visible, marked ended |
| Bank | Debt meter against the 100,000 crisis line, warning from 75,000 |
| Ending | Narrative, then New game |
