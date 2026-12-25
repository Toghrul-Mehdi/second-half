// Simulates the economy. Run with: npm run balance
import { newGame, advance, dispatch } from '../game/core/store.js';
import { CFG } from '../game/config.js';
import { seeded } from '../game/core/rng.js';
import { novaRound } from '../game/engines/virtual.js';
import { testUpcoming } from '../game/data/testfeed.js';
import { makeLeg, legOutcome } from '../game/engines/betting.js';
import { netWorth, totalDebt } from '../game/engines/finance.js';
import { DAY, sum } from '../game/core/state.js';
const T0 = Date.UTC(2026, 0, 5, 9), pct = (x) => (x * 100).toFixed(1) + '%';

const r = seeded(9); let tot = 0, hit = 0, big = 0; const N = 300000;
for (let i = 0; i < N; i++) { const x = novaRound(r).total; tot += x; if (x) hit++; big = Math.max(big, x); }
console.log(`Sugar Nova: return ${pct(tot / N)}, wins ${pct(hit / N)} of rounds, best x${big.toFixed(0)}`);

for (const sp of ['football', 'basketball', 'tennis']) {
  const by = {}; for (const f of testUpcoming(sp, T0, 24 * 900)) for (const k of ['home', 'draw', 'away', 'over', 'under']) if (f.odds[k]) { const o = (by[k] ||= [0, 0]); o[0]++; if (legOutcome({ ...makeLeg(f, k) }, { h: f.final[0], a: f.final[1] }) === 'won') o[1] += f.odds[k]; }
  console.log(`${sp}: return per pick`, Object.fromEntries(Object.entries(by).map(([k, v]) => [k, pct(v[1] / v[0])])));
}
const run = (label, days, play) => {
  const out = []; for (let i = 1; i <= 30; i++) { const s = newGame({ seed: i * 77, t: T0 }); for (let d = 1; d <= days && !s.ended; d++) { advance(s, T0 + d * DAY); s.events.pending.slice().forEach((p) => { if (!dispatch(s, { type: 'answer', id: p.id, i: 0 }, T0 + d * DAY).ok) dispatch(s, { type: 'answer', id: p.id, i: 2 }, T0 + d * DAY); }); play?.(s, T0 + d * DAY, d); } out.push(s); }
  out.sort((a, b) => netWorth(a) - netWorth(b)); const q = (p) => Math.round(netWorth(out[Math.floor(p * 29)]));
  console.log(`${label}: net worth 10/50/90%: ${q(0.1)} / ${q(0.5)} / ${q(0.9)}, mind ${Math.round(sum(out, (s) => s.mental) / 30)}, in debt ${out.filter((s) => totalDebt(s) > 0).length}/30, ended ${out.filter((s) => s.ended).length}`);
};
const grow = (s, t) => { for (const b of ['cafe', 'laundry', 'truck', 'carwash', 'kiosk']) if (s.balance > { cafe: 34000, laundry: 24000, truck: 17500, carwash: 9400, kiosk: 5600 }[b]) { dispatch(s, { type: 'bizBuy', biz: b }, t); break; } };
run('Idle, 180 days', 180);
run('Business only, 180 days', 180, grow);
run('Business only, 365 days', 365, grow);
run('Bets 5% a day, 180 days', 180, (s, t) => { const f = testUpcoming('football', t, 6)[3]; dispatch(s, { type: 'bet', legs: [{ f: f.id, src: 'test', pick: 'home' }], stake: Math.floor(s.balance * 0.05) }, t); });
