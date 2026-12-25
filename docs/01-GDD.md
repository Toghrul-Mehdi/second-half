# Game Design Document: Second Half

Working title. Life, betting and business simulator. 2D, menu-driven, one game day every 10 minutes. All people, companies and addresses are fictional. Vehicle makes and models are real because the brief asks for them.

## 1. Premise and goal
You earned 10,000 a month at **Meridian Vale Group** until you were dismissed over a theft you did not commit. You have 10,000 left. Survive, build wealth, and buy Meridian Vale. Buying it raises your status and unlocks the daily betting limit. Play continues forever afterwards.

The only ending is the **debt crisis**: total debt above 100,000. It is told through text and a conversation between your friends at the funeral. The cause is a long-ignored heart condition. There is no violence and no self-harm.

## 2. Core loop
| Horizon | What the player does |
|---|---|
| Minutes | Virtual races, Sugar Nova, answering messages and events |
| Hours | Matches settle, businesses pay out, share prices move |
| Days | Living costs, moods, friendships, relationship, gym, dates |
| Weeks | Fuel, loan shark and friend-loan deadlines, new car listings |
| Months | Rent, utilities, bank instalments, championship bets settle |
| Long term | Business tiers, property, stocks, Meridian Vale |

## 3. Time
- One game day lasts 10 real minutes, so the world runs 144 times faster than real time (`CFG.clock` in `game/config.js`). The player cannot skip or change the speed.
- While the game is closed the world moves on by up to 48 game days (8 real hours), then waits, so a holiday does not end in years of unpaid bills.
- Rewarded ads are counted per real day. Real matches, if switched on, still take place in real time and are placed on the story's calendar.
- The world advances in one-hour steps. Closing the app for 5 real minutes runs 12 steps on return, then shows a "While you were away" summary.
- The clock is corrected against the server when online. If a player winds the device clock forward, game time does not move again until real time catches up, so nothing is gained.

## 4. Money rules
- The currency (AZN, USD, EUR) changes the symbol only.
- The balance never goes below zero. A bill you cannot pay becomes **unpaid bills**, which count as debt and grow 2% a week.
- Baseline cost of living is about 32 a day (rent 450/month, food 10/day, utilities 90/month, fuel 28/week). A cheap first business covers most of it, so gambling is never required.

## 5. Betting
- Football, basketball, tennis. Pre-match and championship winner only. No live betting.
- Singles and accumulators of up to 12 selections, one selection per match.
- In-game odds = real average odds x 1.05 to 1.075 (2.00 becomes 2.10 to 2.15).
- Limits: a player-set share of bankroll per match (1 to 25%, never higher), plus a cap per competition tier that rises with status. The limit applies to the *total* staked on a match across all slips.
- Statistics: win rate, profit, ROI, average odds, biggest win.

## 6. Virtual games
Same balance as everything else. At most 10% of bankroll per round (player can lower it) plus an absolute cap.
- **Horse racing**: 8 runners. **Greyhounds**: 6 dogs, traps 1 to 6 in standard jacket colours.
- **Sugar Nova**: 6x6 board. Groups of 5+ touching sweets burst, pay and cascade. Later cascades pay more.
- Long-run return is about 92 to 95% for all three. Verified by simulation in the tests.

## 7. Life
Housing (rent or buy, live in or let out), vehicles (make, model, year, value, damage, repairs, sell), belongings (sell or pawn), barber, wellbeing activities.

## 8. Business
17 business types in five tiers, from kiosk to holding company, plus Meridian Vale. Each shows price, annual and daily revenue, operating costs, salaries, net profit, valuation. Business health drifts between 60 and 130% and moves revenue. Expansion raises revenue and costs. A holding company needs 5 other businesses and lifts all revenue by 5%.

## 9. Stocks
16 fictional companies. Hourly prices from a random walk with company drift, market mood and news shocks. Some companies have negative drift. 0.5% commission each way.

## 10. People
Each friend has generosity, reliability, temper, risk appetite, income, cash, relationship status, a level from 0 to 100 and a memory of what you did. These decide loans, repayments, tip reactions and endings.

**Tips**: friends start asking once you have at least 5 settled bets and a positive record. Agree 10, 20 or 30% of their winnings. If the tip loses, the reaction depends on temper and level, and the friendship can end.

**Romance**: meet, ask out, date, gifts, arguments, apology, breakup, reconciliation, commitment. Neglect lowers love daily. All characters are 23 or older.

## 11. Indicators (0 to 100)
| Indicator | Source |
|---|---|
| Finances | Net worth on a log scale, reduced by debt ratio |
| Mind | Stored. Pulled daily toward a target set by debt, friends, love and home. Hit by losses, helped by activities |
| Friendship | Average level of active friends |
| Love | Partner's love, or 0 when single |

Mind below 35: hair thins, friendships fade, anxiety events appear. Therapy costs 45 and is always affordable against daily costs.

## 12. Borrowing
| Lender | Cost | If you miss |
|---|---|---|
| Bank | 7 to 24% a year by credit score | 5% late fee, score drop, collections after 3 |
| Friend | None | Friendship drops, may end |
| Loan shark | 10% a week | 15% penalty, compounding, then takes belongings |
| Pawnshop | 12% for 30 days, 50% of value | Item is confiscated |

## 13. Events
Over 25 decision events. Each has a weight driven by current state, a cooldown, and choices that change money, relationships or future events. Unanswered events resolve themselves after 3 days.

**Story chapters** appear once each: Teodor's door log, lunch with Victor Sorn, the reporter, the board, and Sorn after the purchase. See section 24 of [the master prompt](00-MASTER-PROMPT.md).

**Status title** (Alverçi, Qumarbaz, Uzaqgörən, CEO) follows the activity with the highest cumulative net earnings. Exact rule in section 28 there.

## 14. Rewarded ads
500 per completed ad, credited only after the provider confirms. Capped at 3 per real day so ads do not replace the economy. Adjustable in `game/config.js`.

## 15. Decisions to confirm with the owner
1. **Pacing.** At 10 minutes a day, a game year takes about 61 real hours. Meridian Vale at 5,000,000 takes several game years. `game/config.js` holds the price.
2. **Boosted odds.** Boosting *average* odds by 5 to 7.5% roughly cancels the bookmaker margin, so skilled players can profit. Intended by the brief.
3. **Age rating.** Simulated gambling usually means 17+/18+ in app stores and is restricted in some countries.
