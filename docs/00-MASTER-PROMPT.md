# Master Game Development Prompt: Life, Betting & Business Simulator

Integrated version, 25 December 2026. Part 1 is the original text, unchanged. Part 2 adds the twelve later specifications as sections 23 to 34. Part 3 lists contradictions, dependencies, risks and open decisions. Where they differ, the later text wins:

| Original section | Changed by |
|---|---|
| 2. Real-time system | One game day is 10 real minutes (owner's decision). Exact order in section 29 |
| 3. Currency | Made precise in section 23 |
| 5. Betting | Settlement rules in section 27 |
| 11. Online | Launch scope in section 25 |
| 16. Status | Titles in section 28; standing by net worth stays |
| 17. Ending | Reset and protection in section 30 |
| 21. Architecture | Languages in section 32, accounts in section 30 |

All other original mechanics and exclusions stay in force: 2D only, no free-roaming character, no live betting at first, no separate virtual currency, real money never involved, and buying the company never ends the game.

---

# Part 1. Original prompt

## PROJECT OVERVIEW

You are an expert Game Designer, Game Developer, UI/UX Designer, Backend Developer, and Software Architect.

Your task is to design and develop a high-quality, fully functional 2D mobile game that combines life simulation, sports betting, business management, investments, social relationships, and personal financial management.

This is not simply a betting game. It is an extensive life simulation in which the player starts with limited resources, builds a financial empire, manages personal relationships, experiences financial difficulties, makes important life decisions, and ultimately aims to acquire the company that unfairly dismissed the main character.

CRITICAL REQUIREMENT: Do not create merely a concept, visual mockup, or non-functional prototype. The ultimate objective is to develop a genuinely playable game. All buttons, menus, economic systems, betting mechanics, events, save systems, and gameplay features must work as intended.

## 1. STORYLINE AND MAIN OBJECTIVE

The protagonist was once a successful employee earning $10,000 per month.

One day, the protagonist is unfairly dismissed from a major company and falsely accused of theft. Following this incident, finding employment in the formal job market becomes extremely difficult.

The protagonist is left with an initial capital of 10,000 units of the selected currency.

With limited opportunities available, the protagonist decides to try making money through sports betting.

The initial objective is to maintain a basic standard of living and improve their financial situation.

As the game progresses, the player can:

* Open small businesses.
* Expand into medium-sized and large businesses.
* Invest in stocks and other assets.
* Purchase properties and vehicles.
* Build a diversified business portfolio.
* Establish a large corporate empire.

The ultimate long-term objective is to acquire the company that originally dismissed the protagonist and take ownership of it.

Important: Acquiring this company must NOT end the game. The player must be able to continue playing, expanding their empire, and managing their personal life indefinitely.

All characters, companies, addresses, vehicle registrations, and names used in the game must be fictional. Never use the real user’s personal information.

## 2. REAL-TIME SYSTEM

The game must operate according to actual real-world time.

Requirements:

* No artificial time acceleration.
* No time-skipping functionality.
* The game world must continue progressing while the player is offline.
* When the player returns, all relevant financial and gameplay changes must be calculated.
* Daily, weekly, monthly, and yearly calculations must be supported.
* Business income must accumulate as real time passes.
* Scheduled events must occur according to real-world time.

For example, if the player leaves the game for five hours, business revenue, rent, salaries, and other scheduled financial transactions must be processed for that period.

The time system must be reliable and resistant to clock manipulation. Online time synchronization should be used where available.

## 3. CURRENCY SYSTEM

At the beginning of the game, the player must be able to select one of three currencies:

* AZN
* USD
* EUR

Currency selection must affect only the currency symbol and denomination displayed throughout the game.

All economic values, prices, expenses, revenues, and gameplay conditions must remain identical regardless of the selected currency.

There must be:

* No currency exchange system.
* No exchange rates.
* No country-specific economic differences.
* No regional pricing adjustments.

The starting balance must always be 10,000 units of the selected currency.

## 4. MAIN HOME SCREEN

The home screen is the most important interface in the game.

It must display:

* Current account balance.
* Current date and time.
* Weather information.
* The protagonist’s ID-card-style profile.
* Financial condition.
* Mental health.
* Friendship level.
* Relationship status.
* Active bets.
* Navigation to the main game sections.

Character Profile

The protagonist must be represented by an ID-card-style portrait showing only the head and shoulders.

The character’s appearance must evolve over time.

Possible appearance changes include:

* Hair growth.
* Hair loss.
* Partial or complete baldness.
* Beard growth.
* Changes in beard length and style.
* Haircuts and beard grooming at a barber.

Barber services must have associated costs.

Do not create a full-body 3D avatar or an open-world character movement system.

Active Bets on the Home Screen

Only the player’s own active, unresolved bets must appear on the home screen.

Matches that the player has not bet on must not appear here.

Active bets must feature a live-scoreboard-style interface displaying relevant match information and scores.

If several active bets exist, the player must be able to scroll horizontally or vertically between them.

Once a bet is settled, it must disappear from the active bets section and be transferred to betting history.

## 5. SPORTS BETTING SYSTEM

Only the following sports must be included:

1. Football.
2. Basketball.
3. Tennis.

Only the top 20 leagues or competitions in each sport should be supported.

Real-world sporting events must be used.

Fixtures, teams, players, results, and odds must be obtained through appropriate sports data APIs.

Live betting must NOT be included in the initial version.

The available betting categories must include:

* Upcoming matches (pre-match betting).
* Long-term championship and tournament winner markets.

Odds System

Game odds may be slightly higher than the corresponding real bookmaker odds for gameplay balancing purposes.

For example:

* Real-world odds: 2.00
* In-game odds: 2.10–2.15

Betting Features

The betting system must support:

* Single bets.
* Accumulator bets.
* Creating custom betting slips.
* Adding multiple matches to one betting slip.
* Selecting stake amounts.
* Calculating combined odds.
* Displaying potential winnings.
* Betting history.
* Win/loss statistics.

Every match must have a maximum stake limit.

Players must not be allowed to risk their entire balance on a single match.

Stake limits must be configurable by the player and enforced by the game.

## 6. VIRTUAL GAMES

While waiting for real-world sporting events, players must have access to a separate category of internally simulated virtual games.

All virtual games must use the same primary betting balance.

Do NOT create a separate virtual currency balance.

Horse Racing

* Multiple horses must participate.
* Each horse must have different odds.
* The player must select a horse before the race.
* Race animations must be smooth and visually appealing.
* Race outcomes must be generated by the simulation engine.

Greyhound Racing

* Multiple greyhound dogs must compete.
* Each dog must have different odds and winning probabilities.
* The player must select a dog and place a stake.
* Racing animations must be smooth and realistic.
* Greyhounds must be accurately represented as real racing dogs. Do not use dinosaurs or unrelated animals.

Candy Boom-Style Game

Create an original match-and-combination-based casual game featuring:

* Colorful symbols.
* Matching combinations.
* Symbol elimination and chain reactions.
* Explosive visual effects.
* Score animations.
* Winning and losing mechanics.
* Original artwork and visual identity.

Do not directly copy the assets or proprietary design of existing commercial games.

Virtual Game Restrictions

Players must never be able to risk their entire balance in a single virtual game.

Every virtual game must have a maximum stake limit.

Rewarded Advertisements

Implement an optional rewarded-ad system.

Players who voluntarily watch a complete advertisement must receive a reward of 500 units of the selected in-game currency.

The reward must only be granted after the advertising provider confirms successful completion.

## 7. LIFE SECTION

The Life section must contain the following categories:

* Overview.
* Real Estate.
* Vehicles.
* Personal Belongings.
* Businesses.
* Stocks.

Housing System

The protagonist starts by living in a rented property.

Rent must be calculated monthly and deducted from the player’s balance when payment is due.

As the player progresses, they must be able to purchase their own property.

The system must display:

* Property value.
* Monthly rent.
* Ownership status.
* Related expenses.

Vehicle System

The player may start with a randomly assigned vehicle from a real automotive manufacturer.

Vehicle information must include:

* Manufacturer.
* Model.
* Production year.
* Current market value.
* Repair costs.
* Selling option.

Vehicle valuation should remain relatively simple and primarily depend on the make, model, and production year.

Accidents and other incidents must reduce vehicle value and may generate repair expenses.

For example, the player lends their car to a friend, who subsequently gets involved in an accident. This event must generate repair costs and reduce the vehicle’s market value.

Players must be able to purchase additional vehicles and sell existing ones.

## 8. BUSINESS AND INVESTMENT SYSTEM

This is one of the most important progression mechanics in the game.

As the player’s wealth increases, they must be able to acquire businesses of different sizes:

* Small businesses.
* Medium-sized businesses.
* Large businesses.
* Major corporations.
* Corporate holding companies.

Example Business Categories

* Small retail stores.
* Car washes.
* Cafés.
* Restaurants.
* Supermarkets.
* Hotels.
* Construction companies.
* Real estate companies.
* Manufacturing businesses.
* Factories.
* Technology companies.
* Large corporations.

Every business must have the following information:

* Purchase price.
* Annual revenue.
* Daily revenue.
* Operating expenses.
* Employee salaries.
* Net profit.
* Market valuation.

Annual revenue must be distributed across individual days to generate daily income.

For example, a business generating 36,500 currency units annually should produce an average daily revenue of approximately 100 units.

Businesses must generate passive income over time, but they must also have operating expenses.

The business management system must remain financially realistic and internally consistent.

## 9. STOCK MARKET

The game must feature a fictional stock market containing entirely fictional companies.

Each company must have:

* Company name.
* Current share price.
* Market capitalization.
* Historical price chart.
* Performance indicators.

Stock prices must fluctuate as time passes.

Players must be able to buy and sell shares.

Some companies may experience long-term growth, while others may lose value.

The stock market must not guarantee artificial or consistent profits.

Price movements should be generated through a balanced simulation model.

## 10. PHONE AND SOCIAL SYSTEM

The game must include a dedicated smartphone interface.

The phone must contain:

* Contacts.
* Messages.
* Friends.
* Borrow-money requests.
* Financial and credit applications.
* Invitations to friends.
* Game notifications.

Messages must come from fictional characters with fictional names and profile pictures.

Friend Simulation

Every friend must have:

* Their own personality.
* Financial circumstances.
* Income.
* Relationships.
* Individual behavior patterns.

Friendship levels must influence whether a friend is willing to lend money to the player.

Friends with low relationship scores may refuse financial requests.

Friends must also be able to ask the player for money.

The player must be able to lend money or refuse.

Friends and Betting Recommendations

As the player’s betting performance improves, friends may start requesting match predictions.

The player must be able to share betting recommendations with friends.

If a friend wins using the player’s recommendation, the player may receive an agreed percentage of the winnings.

If the friend loses, their relationship with the player may deteriorate and the friendship may even end.

These outcomes must depend on relationship levels, individual personalities, and previous interactions.

## 11. ONLINE AND OFFLINE MODES

The game must primarily be designed as a single-player experience.

Offline Mode

The following systems must work offline:

* Life simulation.
* Business income calculations.
* Virtual games.
* NPC and friend simulations.
* Local notifications where supported.
* Local save functionality.

When the player is offline, new sports fixtures and results may not be available.

Previously synchronized sports data may be displayed, but outdated information must never be presented as newly updated information.

Online Mode

When connected to the internet, players must be able to:

* Invite friends.
* Exchange messages.
* Borrow money from one another.
* Share betting slips.
* View friends’ betting results.
* Compare financial and gameplay statistics.

Ranking System

Players must be ranked and compared according to:

* Total winnings.
* Total assets.
* Betting performance.
* Average betting odds.
* Business valuation.

A dedicated leaderboard based on average betting odds must also be available.

Online functionality must use a secure backend.

Player balances, betting transactions, and results must be validated server-side to prevent manipulation and cheating.

## 12. BANKING, LOANS, LOAN SHARKS, AND PAWNSHOPS

This section must provide several distinct financial services.

Bank Loans

* Interest rates.
* Loan duration.
* Monthly repayments.
* Late payment penalties.
* Credit history.

Borrowing from Friends

* Request money from friends.
* Agree on repayment deadlines.
* Allow friendship levels to influence lending decisions.

Loan Sharks

* High interest rates.
* Short repayment deadlines.
* Consequences for missed payments.
* Accumulating debt.

Pawnshop

Players must be able to use personal belongings as collateral in exchange for money.

If the player fails to repay the loan within the agreed period, the pawnshop must be able to confiscate the pledged item.

## 13. RANDOM EVENTS AND DECISION-MAKING

Events must occur automatically or appear as interactive decisions presented to the player.

Examples include:

* Car accidents.
* Unexpected vehicle repairs.
* Friends asking for money.
* Friends failing to repay loans.
* Changes in rent.
* Unexpected income.
* Business losses.
* Unexpected business profits.
* Relationship conflicts.
* Breakups.
* Broken friendships.
* Physical and mental health issues.

Example Event

“Your friend has been involved in a car accident and asks you for 2,000 units of your currency.”

The player must be presented with three choices:

1. Give the money as a gift.
2. Lend the money.
3. Refuse the request.

Every decision must have consequences affecting future events, relationships, and financial circumstances.

Events should not feel meaningless or excessively repetitive.

They should be capable of responding to the player’s previous decisions and overall gameplay history.

## 14. MENTAL HEALTH, FRIENDSHIP, AND LOVE

Four major indicators must be displayed on the home screen:

* Financial condition.
* Mental health.
* Friendship.
* Love.

Each indicator must operate on a scale from 0 to 100.

Mental Health System

Frequent betting losses, accumulating debt, stress, breakups, and personal difficulties may negatively affect mental health.

Low mental health may lead to:

* Anxiety.
* Stress.
* Hair loss.
* Deteriorating social relationships.
* The need for psychological support.

Psychologist sessions must be paid services.

The cost must be deducted immediately when the player purchases a session.

Prices must be balanced and affordable within the game’s economy. Psychological support must not financially ruin the player.

Other activities may also improve mental health:

* Exercise.
* Rest.
* Travel.
* Spending time with friends.
* Recreational activities.

These activities may also involve expenses.

Relationship Simulation

The relationship system must be fully simulated.

It must include:

* Meeting new people.
* Starting relationships.
* Dating.
* Gifts.
* Arguments.
* Reconciliation.
* Breakups.
* New relationships.
* Financial and mental health consequences of relationships.

NPCs must have individual personalities and different behavioral patterns.

Friendship System

Friendship levels must evolve according to the player’s behavior.

Helping friends may strengthen relationships, while breaking promises or behaving unreliably may damage them.

## 15. DAILY LIFE AND EXPENSES

The player must have recurring and occasional expenses, including:

* Rent.
* Food.
* Fuel.
* Vehicle repairs.
* Utilities.
* Entertainment.
* Barber services.
* Psychological support.
* Gym memberships.
* Travel.
* Gifts.
* Loan repayments.

Expenses must be realistic but moderately forgiving.

The player must not be forced to rely exclusively on gambling to survive.

Business ownership and investments must provide alternative ways to improve financial stability.

## 16. DAILY BETTING LIMIT AND STATUS PROGRESSION

Once the player acquires the company that originally dismissed the protagonist, their overall status must increase significantly.

At this stage, the player must be able to establish a personal daily betting limit.

For example, the player may set a daily maximum betting limit of 1,000 currency units.

The game must prevent additional bets once the selected daily limit has been reached.

This feature must act as a voluntary financial discipline system, reducing the possibility of losing the entire accumulated fortune in a single day.

The limit must remain configurable by the player.

## 17. DEBT CRISIS AND TRAGIC ENDING

If the player’s total outstanding debt exceeds the equivalent of 100,000 USD, a tragic narrative ending must be triggered.

The ending must:

* Avoid graphic violence.
* Avoid explicit depictions of self-harm.
* Avoid romanticizing tragedy.
* Be communicated through narrative text and dialogue.
* Conclude with conversations between the protagonist’s friends at the funeral.

After the ending, the player must have the option to start a new game.

Acquiring the original company, however, must remain a positive progression milestone and must never trigger the end of the game.

## 18. GRAPHICS AND USER INTERFACE

The game must use exclusively 2D graphics.

Do NOT create:

* A 3D open world.
* Free-roaming character movement.
* Real-time physical exploration.
* Full 3D avatar movement mechanics.

The gameplay must be built around menus, buttons, panels, animations, interactive cards, and player choices.

Visual Direction

The visual style should feature:

* Dark navy and purple color palettes.
* Neon highlights.
* Modern financial-dashboard aesthetics.
* High-quality 2D character portraits.
* Smooth animations.
* Professional icons.
* Readable typography.
* A polished mobile-game interface.

The home screen must visually represent the player’s overall lifestyle and financial condition.

All sections must follow a consistent design language.

The interface must remain clean, intuitive, and easy to navigate.

## 19. PERFORMANCE AND LOW-END DEVICE COMPATIBILITY

This is a critical technical requirement.

The game must run smoothly on low-end Android and iOS devices.

Performance requirements include:

* Optimized 2D graphics.
* Lightweight animations.
* Efficient memory usage.
* Optimized database operations.
* Minimal unnecessary background processes.
* Compressed and optimized game assets.
* Adaptive layouts for different screen sizes and aspect ratios.

Prioritize performance without sacrificing visual quality unnecessarily.

## 20. SAVE SYSTEM AND DATA PERSISTENCE

This system is mandatory.

The following information must never be lost when the game is closed:

* Account balance.
* All bets.
* Betting history.
* Friends.
* Messages.
* Debts.
* Loans.
* Properties.
* Vehicles.
* Businesses.
* Stocks.
* Mental health.
* Relationships.
* Events.
* Company progression.
* Overall gameplay progress.

When the player returns, the game must resume from the exact previously saved state.

Implement:

* Automatic saving.
* Reliable local persistence.
* Backup mechanisms.
* Data integrity checks.
* Recovery mechanisms where possible.

The system must prevent accidental data loss and corrupted save files.

## 21. TECHNICAL IMPLEMENTATION AND PROJECT ARCHITECTURE

Select an appropriate technical architecture for the project.

Recommended approach:

* A mobile-compatible 2D game engine.
* A local database for offline functionality.
* A secure backend for online features.
* Sports data API integration.
* Rewarded-ad integration.
* A real-time economy engine.
* A modular game architecture.

Do not combine all systems into one unmanageable codebase.

The following systems should be independently structured modules:

* Betting engine.
* Business engine.
* Social simulation.
* Event engine.
* Financial system.
* Save and persistence system.
* Real-time progression system.
* Virtual game engine.

If external API data is unavailable, the game must not crash.

Instead, display appropriate fallback information and clearly indicate when data was last synchronized.

Consider API licensing, commercial usage restrictions, data provider terms, and operational costs before implementing sports data integrations.

## 22. DEVELOPMENT WORKFLOW

Do not attempt to build the entire project at once using incomplete or untested code.

Develop the project through clearly defined stages.

Phase 1 — Game Design Document

Prepare a complete Game Design Document (GDD), covering all mechanics, progression systems, economic rules, user flows, and gameplay interactions.

Phase 2 — UI/UX Design

Create detailed designs for every screen, menu, panel, and interactive component.

Phase 3 — Core Interface

Implement the home screen, navigation, menus, and core UI architecture.

Phase 4 — Real-Time and Economy Systems

Build the real-time progression engine, save system, and financial simulation.

Phase 5 — Betting and Virtual Games

Implement sports betting, betting slips, odds calculations, horse racing, greyhound racing, and the Candy Boom-style game.

Phase 6 — Life, Business, Investments, and Assets

Implement housing, vehicles, personal belongings, business ownership, and stock market mechanics.

Phase 7 — Social Systems and Events

Implement the phone, friends, messaging, relationships, mental health, and random events.

Phase 8 — Online and Offline Functionality

Build and test online multiplayer-related social features and complete offline functionality.

Phase 9 — Testing and Optimization

Perform comprehensive testing, fix bugs, optimize performance, and verify compatibility with low-end devices.

At the end of each phase, provide a functional and testable result.

No button or interface element should remain purely decorative or non-functional.

If temporary or simulated data is used, clearly identify it as test data.

## FINAL INSTRUCTIONS

Do not merely describe the game. Turn this project into a real, playable product.

Start by preparing:

1. A complete technical development plan.
2. A comprehensive screen and navigation map.
3. The database schema.
4. The game architecture.
5. A detailed phased implementation roadmap.

Then begin development.

Core Priorities

1. Fully functional gameplay mechanics.
2. Reliable data persistence.
3. A consistent real-time economic simulation.
4. A high-quality and intuitive 2D interface.
5. Stable performance on low-end devices.
6. An engaging long-term gameplay experience.
7. Proper integration between all game systems.

Do not arbitrarily remove or simplify any core feature.

If a feature is technically infeasible or requires an external service, explain the limitation before implementation and propose a practical alternative.

IMPORTANT: Build incrementally, test every system, preserve existing functionality when adding new features, and never claim that a feature is complete until it has been implemented and verified.

---

# Part 2. Additional specifications

Each section says what is **built** (in the code and tested), what is **required** (specified, not built) and what is **open** (waits for a decision in Part 3). Proposed numbers are proposals, not decisions.

## 23. Starting capital and currency
**Built.** A new story starts with exactly 10,000 units. Every amount is stored as a plain number with no currency attached; the chosen sign (₼, $, €) is added only when it is drawn. Prices, odds, limits, debts and events never read the currency. A test compares two stories with different currencies.

The debt limit "equivalent of 100,000 USD" is therefore 100,000 units in every currency. Store prices for real purchases (section 31) are a different thing: they may differ by country and never touch game balances.

## 24. Opening story
**Built**, in all four languages.

| Character | Role |
|---|---|
| The player | Eight years at Meridian Vale Group, 10,000 a month, accused of theft |
| Victor Sorn | Finance director. The transfers carry his signature |
| Helena Marsh | Board member. Did not ask the question she should have asked |
| Teodor | Front desk. Kept the door log that proves the player had left |
| Mara Quill | Reporter at the Elara Courier. Three others were dismissed the same way |
| Colleague inside | Offers copies of the transfer records |

| Chapter | Starts when | What the player decides |
|---|---|---|
| Friday 16:40, the meeting | New story | Sees the accusation and denies it |
| Friday 16:52, the lift | Next scene | Teodor is the only one who believes them |
| Sunday 21:15 | Next scene | 10,000 left, and the plan to buy the company |
| The man who carried your box | Day 2 | Ask Teodor to keep the log, or tell him to stay safe |
| Lunch with Victor Sorn | Net worth above 40,000 | Refuse to sign a false confession, three ways |
| Message from inside | Later, random | Buy the records, ask for them, or delete the message |
| A reporter has questions | Teodor's log or the records, and net worth above 200,000 | Publish now or wait |
| Settlement offer | Evidence held | Take money for silence, or refuse |
| A call from the board | Net worth above 1.5 million | Announce the offer, or ask what she knew |
| Monday 09:00 | The company is bought | Name cleared, daily betting limit unlocked |
| Victor Sorn is waiting | After the purchase | Prosecutor, public confession, or keep him close |

Each chapter appears once. Buying the company never ends the story; a test plays 400 days beyond it.

## 25. Multiplayer scope
A friend list alone does not count as multiplayer. "Built" means it runs on a local server and has tests. **None of it is public yet**, because GitHub Pages can only serve files.

| Feature | At launch | State |
|---|---|---|
| Friend invitations | Yes | Built: invitation code, accept, decline |
| Player accounts | Yes | **Not built.** An online profile is tied to one story by a secret token. There is no sign-in and no recovery on a new phone |
| Online profiles | Yes | Built: display name, verified figures |
| Messaging | Yes | Built: text between accepted friends. **Missing:** block, report, delete account. Stores ask for these |
| Lending and borrowing | Yes | Built: request, approve, deadline, repayment |
| Shared activities | Yes | Built: sharing betting slips and copying them. Nothing else is shared |
| Prediction comparisons | Yes | **Partly built:** friends' slips and overall statistics are visible. A screen comparing two players on the same matches is not built |
| Leaderboards | Yes | Built: winnings, assets, return, average odds, business value |
| Notifications | Yes | Built while the game is open or in the background. **Push when fully closed is not built** |
| Online financial synchronisation | Yes | Built: the server replays every action on its own copy |

**Money rule.** The phone never sends a balance the server trusts. It sends actions. The server replays them with its own fixtures, odds, results and time, and only the server's balance counts for loans and rankings. A loan checks the lender's *verified* balance, moves both sides in one database transaction, and pays the borrower by a numbered grant that can be applied only once.

## 26. AI assistants and cost control
**Not built.** The original prompt and the code contain no AI assistants, Premium tier or skills, so there is nothing yet to "preserve" (decision D1). The rules below apply whichever unlocking is chosen.

| Rule | Proposal |
|---|---|
| Where it runs | Only through our server. The key is never in the app |
| Request limits | 1 at a time, 1 every 5 seconds, 400 input characters |
| Allowance | Free players 5 a day; Premium 1,000 a month. The remaining number is always shown |
| Model | Claude Haiku 5.5 for everyday answers: $0.10 per million input tokens and $0.50 per million output. A stronger model only where testing shows a need; Sonnet 5.6 costs $2 and $10, about 20 times more |
| Answer size | At most 250 output tokens; about 2,000 input tokens including game facts |
| Cost per answer | About $0.0003, assuming no cache savings. 1,000 answers cost about $0.33 |
| Caching | Fixed instructions use the provider's prompt cache. General questions ("what is an accumulator?") are answered from a stored list. Personal answers are never shared between players |
| Monitoring | Tokens and cost saved per request. Alert at 50% and 80% of the monthly budget; at 100% AI switches to fallback |
| Errors | 10-second limit, one retry, then fallback. A failed request does not use the allowance |
| Fallback | Prepared answers built by the game from real figures, in all four languages. Works offline |
| What AI may do | Explain and comment. It never changes balances, odds, results or events, and never tells anyone to bet more |

Cost grows with the number of *questions*, which the allowance caps. 25,000 daily players with 30% asking five questions a day cost about $370 a month, plus at most about $400 if 1,250 Premium players use their whole allowance.

## 27. Bets and settlement
| Topic | Rule | State |
|---|---|---|
| Source | The Odds API, read by the server only. Without a key: invented teams, marked **Test data** | Built; never run with a live key |
| Real odds | Average of the bookmakers offered for that selection | Built |
| Margin | The bookmakers' margin stays inside that average. The game adds no margin of its own | Built |
| Game odds | Average × 1.05 to 1.075, fixed per match. 2.00 becomes 2.10 to 2.15 | Built |
| Slip | 1 to 12 selections, one per match, before kick-off only | Built |
| Limits | Player's own share per match (at most 25%), cap by competition level, daily limit after buying the company | Built |
| Several selections | Odds are multiplied and rounded to two decimals | Built |
| Payout | Stake × combined odds, at most 500,000. Net result = payout − stake | Built |
| Verification | Results come only from the server's provider feed. A price counts only if the server really offered it in the last 24 hours | Built |
| Lost selection | The slip is lost at once | Built |
| Void selection | It leaves the slip and the odds are recalculated. If all are void, the stake returns | Built |
| Void cases | Total exactly on the line; a draw in basketball or tennis; no result | Built |
| Postponed | The start time follows the provider. No result 4 days after the start: void | Built |
| Cancelled | Treated as "no result": void after the same 4 days | Built |
| Waiting | The slip stays under Active bets with "Waiting for the result". It is never settled by guess | Built |
| Championships | No results feed exists. The owner enters results by hand | Built, off by default |

**Promises.** Results are never invented for real matches, never changed to influence a player, and never made up while offline. All money is imaginary: no deposit, no withdrawal, no prizes with value.

**To check before switching on the live key:** whether the provider's football scores include extra time in knockout matches. Match odds normally cover 90 minutes, so such matches could settle wrongly.

## 28. Status title
**Built.** Four running totals are kept, all net:

| Title | Activity | Added | Subtracted |
|---|---|---|---|
| Alverçi | Car trading | Sale price; friends' payments for damage | Purchase price, repairs, a car seized for debt |
| Qumarbaz | Virtual betting, including races and Sugar Nova | Payouts | Every stake, once settled |
| Uzaqgörən | Stock market | Sale proceeds after commission | What those shares cost, with commission |
| CEO | Business ownership | Hourly revenue, sale price | Operating costs, salaries, promotion, repairs, purchase price and expansions at sale |

`title = the activity with the highest total, if that total is above zero`

- Checked every game hour and after every action, so it changes by itself.
- On an exact tie the current title stays. With no profit anywhere there is no title.
- Purchases count when the thing is sold. Until then the money is not lost, it is a car or a company.
- Everyday bills, loans, interest, gifts, rental income and tips count for nothing.
- The title gives no advantage. It is separate from *Standing* (Dismissed to Tycoon), which follows net worth and sets betting caps, and from any future skills.
- Titles are Azerbaijani words in every language, as specified.

## 29. Time and offline progress
**Built.** One game day is 10 real minutes, by the owner's later decision, which replaces "no acceleration" in section 2. On return the world is played forward one game hour at a time, in this order:

1. Bets and tips with a known result are settled.
2. Businesses: revenue, then operating costs and salaries.
3. Share prices.
4. At midnight: food, fuel, rent, utilities, property costs, tenants; business health; daily share close; loan instalments, penalties and confiscations; friends and partner.
5. Mind and mood.
6. Events: new ones, and those whose time ran out.
7. Title, then the debt check.

- After 48 game days (8 real hours) away the world waits.
- Closed or open gives the same result: the random numbers are stored in the save. A test compares both.
- If a bill cannot be paid the balance stops at zero and the rest becomes debt.
- Unanswered events resolve themselves with a stated default.
- **Clock:** online, the server's time counts. A device clock set forward gains nothing: the world freezes until real time catches up, and the server refuses actions from the future.
- **Offline:** real matches stay "waiting". Nothing about them is guessed.

## 30. Game Over and account protection
Built today: one ending, the debt crisis. A betting-fraud storyline **does not exist** in the original prompt or in the code (decision D2). The reset rule is the same for every ending.

| Reset with the life | Never deleted by Game Over |
|---|---|
| Current save and character | User account |
| Vehicles, properties, belongings | Sign-in data |
| Contacts, relationships, chats with characters | Premium entitlements |
| Balance, debts, bets, stocks, businesses | Verified purchases |
| Skills and title | Purchase history |
| Events and story progress | Subscription records |

**Required design.** The two sides live in different tables, and the reset code has no access to the right-hand side:

```sql
accounts(id PK, email_hash UNIQUE, auth_provider, created_at, deleted_at)
entitlements(account_id, product, source, valid_until, PRIMARY KEY(account_id, product))
purchases(id PK, account_id, store, store_tx UNIQUE, product, amount, currency, state, at)
subscriptions(account_id, store, store_sub UNIQUE, state, renews_at)
lives(id PK, account_id, started_at, ended_at, ending, state JSON)   -- only this one is reset
```

Today the online profile *is* the life, so this split must be made **before** the first real purchase is sold. Purchases are confirmed with Apple and Google by the server, never by the app. A player's own request to delete the account is a separate function required by the stores. Subscriptions are cancelled in the store; purchase records may have to be kept by law.

## 31. Revenue model
Prices, projections and costs are in the owner's business plan, kept outside this public repository. Rules that affect the game:

| Source | Proposal | State |
|---|---|---|
| Rewarded ads | Optional, 500 units, at most 3 a real day | Test placeholder only |
| Interstitial ads | At most 1 every 10 minutes and 3 a day. Never in the first session, in a race, on a slip, during a sad scene or after a loss | Not built, open (D5) |
| Premium subscription | No interstitials, larger AI allowance, extra statistics | Not built |
| One-time ad-free | Removes interstitials; rewarded ads stay optional | Not built |
| Cosmetics | Portrait clothing, card frames, themes | Not built |
| Extra content | Story chapters that give no money advantage | Not built |

**No game money is ever sold.** Selling betting balance would move the game towards real gambling in store rules and in law.

## 32. Languages and markets
**Built:** Azerbaijani, English, Turkish, Russian. The first start follows the device; the player can change it at any time. Saves stay language-neutral, so old messages change language too. Tests require every language to have the same entries and to cover everything the engine can say. The translations were written by an AI model and **need a native reader** before release.

- The currency is only a sign and gives no advantage in any market.
- Purchases through Google Play are paused in Russia, so Russian there can earn from ads at most.
- Store text, screenshots and age ratings must be prepared per country.

## 33. Launch scope
### Launch requirements
| Feature | State | Realistic for the first release? |
|---|---|---|
| Full single-player game, offline, saves | Built | Yes |
| Four languages | Built | Yes, after proofreading |
| Betting with real matches | Built, needs key and trial | Yes, about $30 a month to start |
| Virtual games, life, business, stocks, phone, events | Built | Yes |
| Status titles, opening story | Built | Yes |
| Debt-crisis Game Over | Built | Yes |
| Public server for friends, messages, loans, rankings | Built, not hosted | Yes, low monthly cost |
| Accounts, recovery, block, report, delete | Not built | Yes, needed before strangers can talk |
| Prediction comparison screen | Not built | Yes, small |
| Push notifications | Not built | Yes, moderate; needs the phone app |
| Rewarded ads with a real network | Not built | Depends on the network accepting the game |
| Phone packages, real-device tests, age rating, privacy policy | Not built | Yes; iOS needs a Mac |
| AI assistants, Premium, skills | Not built, undefined | Technically yes; first needs D1 |
| Betting-fraud storyline and its Game Over | Not built, undefined | Technically yes; first needs D2 |

### Future updates
Live betting, more sports, more shared activities (joint businesses, private leagues), seasonal story chapters, more cosmetics, more languages, a friends' tournament.

Nothing essential has been moved to this list. Items that cannot be ready are named above as "not built".

## 34. Budget
The full plan with three scenarios is in the owner's business plan, outside this repository.

---

# Part 3. Review before further development

## Contradictions
| # | Contradiction | How it is handled now |
|---|---|---|
| 1 | "No time acceleration" against "one day is 10 minutes" | The later decision wins. Real matches keep real time, so a game week passes during a single match |
| 2 | "Preserve existing Premium and skills" though none exist | Not invented. Decision D1 |
| 3 | Game Over "after the betting-related fraud storyline" though the approved ending is the debt crisis | Debt crisis kept. Decision D2 |
| 4 | "No regional pricing" against regional monetisation | The first is about the game economy, the second about store prices |
| 5 | Game odds above average bookmaker odds, on a "realistic" market | Intended by section 5. A skilled player can win in the long run |
| 6 | 20 competitions per sport | The provider has 8 basketball competitions with results. The game shows what exists |
| 7 | "Skills" in the reset list | Reserved in the design; nothing to reset yet |

## Dependencies
1. A hosted server comes before every online feature, live matches, AI and purchases.
2. Accounts come before purchases, Premium and AI allowances.
3. Phone packages come before push, ads and store purchases.
4. Written confirmation from an ad network comes before any plan that relies on ads.

## Risks
- **Store policy.** Simulated gambling usually means 18+, and some countries restrict or forbid it. Apps with simulated gambling may not show gambling ads on Google Play, and acceptance by the main ad networks is not confirmed. A refusal would remove the largest income source.
- **Data licence.** Prices and terms of the sports provider can change. Real club names need a rights check.
- **Virtual games offline.** The random numbers are in the save, so a technical player could look ahead. Only online-only virtual games would close this.
- **Messages between players** need moderation work every week.
- **Player wellbeing.** The game shows gambling. Limits, honest long-run returns and the help note must stay.

## Decisions for the owner
| # | Question | Alternatives and consequences |
|---|---|---|
| D1 | What are the AI assistants, Premium and skills? | **a)** Send the earlier text that defines them; it is built as written. **b)** One assistant that explains finances, open to all with a daily limit: about a month of work, low running cost. **c)** Leave out of the first release: nothing to pay, but Premium has less to offer |
| D2 | What is the betting-fraud storyline? | **a)** Send its text. **b)** A chain of events in which the player may join match-fixing and gets caught: a second ending, some weeks of writing in four languages, and a harder store review. **c)** Keep only the debt crisis |
| D3 | How do players sign in? | **a)** Email code: cheap, needs a mail service. **b)** Google and Apple: easiest for players, needs both developer accounts. **c)** Recovery code only: almost free, but a lost code means lost purchases |
| D4 | Where does the server run? | **a)** One small rented server: cheapest, the owner takes care of updates. **b)** Managed hosting and database: costs more, less care, easier growth |
| D5 | Interstitial ads? | **a)** None at launch: better ratings, less income. **b)** With the limits in section 31. **c)** Only after the first weeks of data |
| D6 | Real or invented matches at launch? | **a)** Real: monthly licence, name rights check. **b)** Invented, clearly marked: free and safer, but against section 5 |
| D7 | Do races and Sugar Nova count for Qumarbaz? | **a)** Yes, as built. **b)** Only sports bets: a small change |
