# Roadmap

Status is updated only after a feature has been run. See the README for how to repeat each check.

| Phase | Content | Status |
|---|---|---|
| 1 | Design document | Done |
| 2 | Screen map and interface design | Done |
| 3 | Core interface | Done. Every screen opened at 320 px without overflow or unconnected buttons; also seen at 390 px and desktop width |
| 4 | Time, economy, saves | Done. Tests, plus offline play and recovery from two damaged save copies in the browser |
| 5 | Betting and virtual games | Works with test data. **Not done:** a run with a live sports key (parsing is tested with imitation responses only) |
| 6 | Life, business, stocks | Done |
| 7 | Phone, people, events | Done. Tips are covered by automated tests, not by hand |
| 8 | Online and offline | Works on one machine. **Not done:** public hosting, load testing |
| 9 | Testing and optimisation | Partly done. Tests and balance simulation run. **Not done:** real phones, long play by real players |

After phase 9, added on 25 December 2026: four languages, the longer opening and story chapters, status titles. The full launch list and the open decisions are in [the master prompt](00-MASTER-PROMPT.md), sections 25, 33 and Part 3.

## Before a store release
1. Host the server with HTTPS and choose the sports data plan. Check its terms again at that time.
2. Connect a real ad network with server-side confirmation, then set `AD_MODE` to something other than `test`. The test ad can be faked by a modified client.
3. Package with Capacitor. Android needs the Android SDK, iOS needs a Mac with Xcode.
4. Legal review: simulated gambling raises the age rating and is restricted in some countries; real club names and vehicle makes need a rights check; online profiles and messages need a privacy policy.
5. Add accounts with recovery, kept apart from the current life, before anything is sold. Not built yet.
6. Add player reporting, blocking and account deletion, which stores ask for when strangers can message each other. Not built yet.
7. Push notifications while the game is fully closed. Not built yet; they need a push service.
