import { CFG } from '../config.js';
import { r2, post, pay, note, ok, no } from '../core/state.js';
import { normal, chance, range, pick } from '../core/rng.js';
import { STOCKS } from '../data/catalog.js';
import { earn } from './career.js';

const Y = 365 * 24;
export const info = (sym) => STOCKS.find((x) => x.sym === sym);
export const quote = (s, sym) => s.stocks.list.find((x) => x.sym === sym);
// p is the exact price; rounding every hour would freeze cheap shares.
function move(s, q, c, market) {
  const z = 0.45 * market + 0.893 * normal(s);
  q.x = Math.max(0.05, q.x * Math.exp((c.drift - c.vol ** 2 / 2) / Y + c.vol / Math.sqrt(Y) * z + (q.shock || 0)));
  q.p = r2(q.x); q.shock = 0;
}
export function initStocks(s) {
  s.stocks = { holdings: {}, list: STOCKS.map((c) => ({ sym: c.sym, x: c.open, p: c.open, h: [], d: [] })) };
  // Give the charts a past: 60 days of simulated history before the story begins.
  for (let i = 0; i < 1440; i++) {
    const m = normal(s);
    s.stocks.list.forEach((q, k) => { move(s, q, STOCKS[k], m); if (i % 24 === 23) q.d.push(q.p); if (i >= 1440 - 72) q.h.push(q.p); });
  }
}
export function stocksHour(s) {
  const m = normal(s);
  s.stocks.list.forEach((q, k) => { move(s, q, STOCKS[k], m); q.h.push(q.p); if (q.h.length > 96) q.h.shift(); });
}
export function stocksDaily(s, t) {
  for (const q of s.stocks.list) { q.d.push(q.p); if (q.d.length > 180) q.d.shift(); }
  if (chance(s, 0.12)) {
    const q = pick(s, s.stocks.list), good = chance(s, 0.5), c = info(q.sym);
    q.shock = (good ? 1 : -1) * range(s, 0.04, 0.14);
    if (s.stocks.holdings[q.sym]) note(s, t, 'stocks', good ? `${c.name} reports better results than expected.` : `${c.name} issues a profit warning.`);
  }
}
export function change(q, kind) {
  const a = kind === 'day' ? q.h : q.d, n = kind === 'day' ? 24 : kind === 'week' ? 7 : 30;
  const old = a[Math.max(0, a.length - n)] ?? q.p; return (q.p - old) / old;
}
export function buyStock(s, t, { sym, n }) {
  n = Math.floor(+n); const q = quote(s, sym); if (!q || !(n > 0)) return no('Enter a number of shares.');
  const cost = r2(n * q.p * (1 + CFG.stockFee));
  if (!pay(s, t, cost, 'Stocks', `Bought ${n} ${sym}`)) return no('Not enough money.');
  const h = (s.stocks.holdings[sym] ||= { n: 0, cost: 0 }); h.n += n; h.cost = r2(h.cost + cost);
  return ok(`Bought ${n} ${sym}.`);
}
export function sellStock(s, t, { sym, n }) {
  n = Math.floor(+n); const q = quote(s, sym), h = s.stocks.holdings[sym];
  if (!q || !h || !(n > 0) || n > h.n) return no('You do not own that many.');
  const part = r2(h.cost * n / h.n); h.n -= n; h.cost = r2(h.cost - part); if (!h.n) delete s.stocks.holdings[sym];
  const got = r2(n * q.p * (1 - CFG.stockFee)); post(s, t, got, 'Stocks', `Sold ${n} ${sym}`); earn(s, 'stocks', got - part);
  return ok(`Sold ${n} ${sym}.`, { profit: r2(got - part) });
}
