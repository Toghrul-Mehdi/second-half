import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advance, dispatch, indicators, restNeeded } from '../game/core/store.js';
import { HOUR, DAY, addMonths, r2, sum, gameTime, realTime } from '../game/core/state.js';
import { CFG } from '../game/config.js';
import { testUpcoming, testFixture, testLive, testOutrights } from '../game/data/testfeed.js';
import { legLimit, makeLeg, makeOutrightLeg, legOutcome, combine } from '../game/engines/betting.js';
import { totalDebt, netWorth, bankLimit } from '../game/engines/finance.js';
import { carValue } from '../game/engines/life.js';
import { figures } from '../game/engines/business.js';
import { spawn, EVENTS } from '../game/engines/events.js';

const T0 = Date.UTC(2026, 11, 1, 10, 7);
const game = (o = {}) => newGame({ name: 'Test', seed: 42, t: T0, ...o });
const clone = (x) => JSON.parse(JSON.stringify(x));
const must = (r) => { assert.ok(r.ok, r.msg); return r; };

test('starts with 10,000 in every currency and identical economy', () => {
  const [a, b, c] = ['AZN', 'USD', 'EUR'].map((currency) => advance(game({ currency }), T0 + 40 * DAY));
  assert.equal(game().balance, 10000);
  assert.deepEqual({ ...a, init: 0, currency: 0 }, { ...b, init: 0, currency: 0 }); assert.deepEqual({ ...b, init: 0, currency: 0 }, { ...c, init: 0, currency: 0 });
});

test('time: many small steps equal one big step', () => {
  const a = game(), b = game();
  const legs = testUpcoming('football', T0).slice(0, 2).map((f) => ({ f: f.id, src: 'test', pick: 'home' }));
  for (const s of [a, b]) { must(dispatch(s, { type: 'bet', legs, stake: 50 }, T0 + 1000)); must(dispatch(s, { type: 'bizBuy', biz: 'kiosk' }, T0 + 2000)); }
  for (let t = T0; t <= T0 + 20 * DAY; t += 17 * 60000) advance(a, t);
  advance(a, T0 + 20 * DAY); advance(b, T0 + 20 * DAY);
  assert.deepEqual(a, b);
});

test('winding the clock back does nothing', () => {
  const s = advance(game(), T0 + 5 * DAY), c = clone(s); advance(s, T0 + DAY); assert.deepEqual(s, c);
});

test('five hours away pays business income for five hours', () => {
  const s = game(); s.balance = 20000; s.events.next = Infinity;
  must(dispatch(s, { type: 'bizBuy', biz: 'kiosk' }, T0));
  const f = figures(s.businesses[0]); assert.equal(r2(f.revenue / 365), 100);
  const before = s.balance; advance(s, T0 + 5 * HOUR);
  assert.ok(Math.abs(s.balance - before - f.net / 365 / 24 * 5) < 0.06);
});

test('a finished save survives JSON and continues identically', () => {
  const a = advance(game(), T0 + 9 * DAY), b = clone(a); advance(a, T0 + 60 * DAY); advance(b, T0 + 60 * DAY); assert.deepEqual(clone(a), b);
});

test('rent is charged monthly and unpaid bills become debt', () => {
  const s = game(); s.balance = 0; s.vehicles = []; s.events.next = Infinity; advance(s, addMonths(T0) + DAY);
  assert.ok(s.arrears > 450 + 90 + 200); assert.equal(s.balance, 0); assert.ok(totalDebt(s) >= s.arrears);
});

test('betting: limits, accumulator odds, settlement', () => {
  const s = game(), fx = testUpcoming('football', T0).slice(0, 3);
  assert.equal(dispatch(s, { type: 'bet', legs: [{ f: fx[0].id, src: 'test', pick: 'home' }], stake: 10000 }, T0).ok, false);
  const max = legLimit(s, fx[0]); assert.ok(max <= 1000);
  must(dispatch(s, { type: 'bet', legs: [{ f: fx[0].id, src: 'test', pick: 'home', odds: 999 }], stake: max }, T0));
  assert.equal(s.bets.active[0].legs[0].odds, fx[0].odds.home, 'made-up odds are ignored');
  assert.equal(dispatch(s, { type: 'bet', legs: [{ f: fx[0].id, src: 'test', pick: 'away' }], stake: 5 }, T0).ok, false, 'second slip cannot exceed the match limit');
  must(dispatch(s, { type: 'bet', legs: fx.slice(1).map((f) => ({ f: f.id, src: 'test', pick: 'draw' })), stake: 10 }, T0));
  assert.equal(s.bets.active[1].odds, combine(fx.slice(1).map((f) => makeLeg(f, 'draw'))));
  const [h, a] = fx[0].final; advance(s, fx[2].end + 1);
  assert.equal(s.bets.active.length, 0); assert.equal(s.bets.history.length, 2);
  assert.equal(s.bets.history.find((b) => b.stake === max).res, h > a ? 'won' : 'lost');
  assert.equal(dispatch(s, { type: 'bet', legs: [{ f: fx[0].id, src: 'test', pick: 'home' }], stake: 5 }, s.simTo).ok, false, 'no betting after kick-off');
});

test('leg outcomes', () => {
  const l = { sport: 'football', pick: 'over', point: 2.5 };
  assert.equal(legOutcome(l, { h: 2, a: 1 }), 'won'); assert.equal(legOutcome({ ...l, pick: 'draw' }, { h: 1, a: 1 }), 'won');
  assert.equal(legOutcome({ ...l, pick: 'home' }, { void: true }), 'void');
});

test('championship bets settle at the end of the month', () => {
  const s = game(), o = testOutrights(T0)[0]; must(dispatch(s, { type: 'bet', legs: [makeOutrightLeg(o, o.winner)], stake: 20 }, T0));
  advance(s, o.end - 1); assert.equal(s.bets.active.length, 1); advance(s, o.end + 1); assert.equal(s.bets.history[0].res, 'won');
});

test('live scores never run ahead of or behind the final result', () => {
  for (const sp of ['football', 'basketball', 'tennis']) for (const f of testUpcoming(sp, T0, 30)) {
    let ph = 0, pa = 0;
    for (let t = f.start; t < f.end; t += 5 * 60000) { const l = testLive(f.id, t); assert.ok(l.h >= ph && l.a >= pa && l.h <= f.final[0] && l.a <= f.final[1]); ph = l.h; pa = l.a; }
    assert.ok(f.home !== f.away && Object.values(f.odds).every((x) => x > 1));
  }
});

test('virtual games: stake cap and single shared balance', () => {
  const s = game();
  for (const a of [{ type: 'race', kind: 'horse', runner: 0 }, { type: 'race', kind: 'dogs', runner: 0 }, { type: 'nova' }]) {
    assert.equal(dispatch(s, { ...a, stake: 5000 }, T0).ok, false);
    const b = s.balance, r = must(dispatch(s, { ...a, stake: 10 }, T0)), x = r.race || r.nova; assert.equal(s.balance, r2(b - 10 + x.ret));
    if (r.race) { assert.equal(x.order.length, x.runners.length); assert.equal(x.ret > 0, x.order[0] === 0); }
  }
});

test('bank loan: instalments, late fee, credit score', () => {
  const s = game(); must(dispatch(s, { type: 'bank', amt: 1000, months: 3 }, T0)); s.events.next = Infinity;
  const c0 = s.credit; advance(s, addMonths(T0) + DAY); assert.ok(s.credit > c0); s.balance = 0; const c1 = s.credit;
  advance(s, addMonths(T0, 2) + DAY); assert.ok(s.credit < c1); assert.equal(s.loans[0].missed, 1);
  assert.equal(dispatch(game(), { type: 'bank', amt: bankLimit(game()) + 100, months: 12 }, T0).ok, false);
});

test('loan shark escalates and takes belongings; pawnshop keeps the pledge', () => {
  const s = game(); s.events.next = Infinity; must(dispatch(s, { type: 'shark', amt: 1000, weeks: 1 }, T0)); assert.equal(s.loans[0].out, 1100); s.balance = 0;
  const had = s.items.length + s.vehicles.length; advance(s, T0 + 9 * DAY); assert.ok(s.loans[0].out > 1250); advance(s, T0 + 17 * DAY); assert.ok(s.items.length + s.vehicles.length < had);
  const p = game(); p.events.next = Infinity; const id = p.items[0].id; must(dispatch(p, { type: 'pawn', id }, T0)); assert.equal(dispatch(p, { type: 'itemSell', id }, T0).ok, false);
  p.balance = 0; advance(p, T0 + 32 * DAY); assert.ok(!p.items.some((i) => i.id === id)); assert.ok(!p.loans.some((l) => l.kind === 'pawn'));
});

test('friends lend according to friendship', () => {
  let close = 0, far = 0;
  for (let i = 0; i < 60; i++) for (const lvl of [90, 15]) { const s = game({ seed: i + 1 }), n = s.npcs[0]; n.level = lvl; n.cash = 3000; const r = dispatch(s, { type: 'askLoan', id: n.id, amt: 100, weeks: 2 }, T0); if (r.ok && !r.refused) lvl === 90 ? close++ : far++; }
  assert.ok(close > 50 && far < 15, `${close} ${far}`);
});

test('tips pay a share or hurt the friendship', () => {
  for (const win of [true, false]) {
    const s = game(), n = s.npcs[0], f = testUpcoming('basketball', T0)[0]; n.want = 1; s.events.next = Infinity; const pick = (f.final[0] > f.final[1]) === win ? 'home' : 'away', lv = n.level;
    must(dispatch(s, { type: 'tip', id: n.id, leg: { f: f.id, src: 'test', pick }, pct: 20 }, T0)); advance(s, f.end + 1);
    if (win) { assert.ok(s.totals.in.Tips > 0); assert.ok(n.level > lv); } else assert.ok(n.level < lv);
  }
});

test('lending your car can end in a crash that costs value', () => {
  const s = game(), v = s.vehicles[0], n = s.npcs[0], before = carValue(v);
  spawn(s, T0, 'carBack', { npc: n.id, name: 'X', car: v.id, cname: 'car', dmg: 30 }); assert.ok(carValue(v) < before * 0.8); assert.ok(s.events.pending[0].ctx.fix > 0);
});

test('every event can be created and every choice answered', () => {
  for (const [key, e] of Object.entries(EVENTS)) for (let i = 0; i < e.ch.length; i++) {
    const s = game({ seed: 7 }); s.balance = 50000; s.npcs.forEach((n) => { n.cash = 1000; n.risk = 0.9; });
    s.businesses.push({ id: 'b', type: 'cafe', name: 'Cafe', level: 1, health: 1, t: T0 }); s.love.partner = { id: 'p', name: 'Pat Doe', love: 60, tmp: 0.5, gen: 0.5, fit: 0.5, care: T0, since: T0 };
    const n = s.npcs[0], v = s.vehicles[0];
    const ctx = e.queued ? { npc: n.id, name: 'X', car: v.id, cname: 'car', dmg: 20, amt: 100, win: i % 2 === 0 } : e.mk(s);
    spawn(s, T0, key, ctx); const p = s.events.pending[0]; assert.ok(p, key); assert.ok(!/undefined|NaN/.test(e.title(p.ctx) + e.text(p.ctx)), key);
    const r = must(dispatch(s, { type: 'answer', id: p.id, i }, T0)); assert.ok(r.msg && !/undefined|NaN/.test(r.msg), key);
  }
});

test('romance: full cycle', () => {
  const s = game(); s.mental = 90; s.events.next = Infinity; let t = T0;
  for (let i = 0; i < 40 && !s.love.partner; i++) { t += DAY; dispatch(s, { type: 'meet' }, t); if (s.love.pool[0]) dispatch(s, { type: 'askOut', id: s.love.pool[0].id }, t); }
  const p = s.love.partner; assert.ok(p); const l = p.love; must(dispatch(s, { type: 'date', kind: 'dinner' }, t)); assert.ok(p.love > l);
  p.upset = 1; for (let i = 0; i < 20 && p.upset; i++) { t += DAY; dispatch(s, { type: 'apologise' }, t); if (!s.love.partner) break; }
  advance(s, t + 90 * DAY); assert.equal(s.love.partner, null, 'neglect ends it'); assert.ok(s.love.ex);
});

test('appearance changes with time, stress and the barber', () => {
  const s = game(); const h = s.look.hair; advance(s, T0 + 20 * DAY); assert.ok(s.look.hair > h && s.look.beard > 15); must(dispatch(s, { type: 'barber', cut: 'crop' }, s.simTo)); assert.equal(s.look.hair, 14);
  const d = s.look.density; for (let i = 0; i < 60; i++) { s.mental = 5; advance(s, s.simTo + DAY); } assert.ok(s.look.density < d - 20);
});

test('daily limit unlocks with the company and blocks further bets', () => {
  const s = game(); assert.equal(dispatch(s, { type: 'limits', daily: 100 }, T0).ok, false); s.balance = 9000000;
  must(dispatch(s, { type: 'company' }, T0)); assert.equal(s.ended, null); must(dispatch(s, { type: 'limits', daily: 100 }, T0));
  must(dispatch(s, { type: 'nova', stake: 90 }, T0)); assert.equal(dispatch(s, { type: 'nova', stake: 20 }, T0).ok, false);
  const f = testUpcoming('football', T0 + DAY)[0]; assert.equal(dispatch(s, { type: 'bet', legs: [{ f: f.id, src: 'test', pick: 'home' }], stake: 20 }, T0).ok, false);
  must(dispatch(s, { type: 'nova', stake: 20 }, T0 + DAY)); advance(s, T0 + 100 * DAY); assert.equal(s.ended, null);
});

test('debt above 100,000 ends the story, 100,000 does not', () => {
  const s = game(); s.arrears = 100000; dispatch(s, { type: 'read' }, T0); assert.equal(s.ended, null);
  s.arrears = 100001; dispatch(s, { type: 'read' }, T0); assert.ok(s.ended); assert.equal(dispatch(s, { type: 'nova', stake: 5 }, T0).ok, false);
});

test('ads: only with proof, 500 each, daily cap', () => {
  const s = game(); assert.equal(dispatch(s, { type: 'ad' }, T0).ok, false); for (let i = 0; i < CFG.ad.perDay; i++) must(dispatch(s, { type: 'ad', proof: 'x' }, T0));
  assert.equal(s.balance, 10000 + 500 * CFG.ad.perDay); assert.equal(dispatch(s, { type: 'ad', proof: 'x' }, T0).ok, false);
});

test('ledger adds up to the balance; invalid input never breaks the state', () => {
  const s = game(); let t = T0; const bad = [undefined, null, -5, NaN, 'abc', 1e12, '', {}];
  for (const type of ['bet', 'race', 'nova', 'bank', 'shark', 'repay', 'stockBuy', 'stockSell', 'bizBuy', 'carBuy', 'homeBuy', 'askLoan', 'tip', 'answer', 'barber', 'act', 'date', '__proto__', 'constructor'])
    for (const v of bad) { dispatch(s, { type, amt: v, stake: v, n: v, id: v, sym: 'NVLT', months: 3, weeks: 2, kind: v, runner: v, legs: v }, t += 1000); assert.ok(Number.isFinite(s.balance) && s.balance >= 0, type); }
  assert.equal(s.balance, r2(sum(Object.values(s.totals.in)) - sum(Object.values(s.totals.out))));
  Object.values(indicators(s)).forEach((v) => assert.ok(v >= 0 && v <= 100)); assert.ok(Number.isFinite(netWorth(s)));
});

test('a refused action never changes the game, so the journal stays complete', async () => {
  const { actionTypes } = await import('../game/core/store.js'); let checked = 0;
  for (let i = 0; i < 400; i++) {
    const s = game({ seed: i + 1 }), t = T0 + 3 * HOUR; advance(s, t); s.balance = [0, 30, 20000][i % 3]; const n = s.npcs[i % 4]; n.level = (i * 7) % 100; n.lastAsk = 0;
    const id = [n.id, s.items[0].id, s.vehicles[0].id, s.market.cars[0].id, 'company'][i % 5];
    for (const type of actionTypes) { const c = clone(s), r = dispatch(c, { type, id, amt: [50, 500, 5000][i % 3], stake: [5, 5000][i % 2], months: 12, weeks: 2, n: 3, sym: 'NVLT', biz: 'kiosk', kind: ['horse', 'walk', 'flowers', 'bike', 'h1'][i % 5], runner: 1, topic: 'hi', cut: 'crop', pct: 10, legs: [] }, t); if (!r.ok) { checked++; assert.deepEqual(c, clone(s), type); } }
  }
  assert.ok(checked > 1000);
});

test('one game day lasts ten real minutes', () => {
  const s = game(), M10 = 10 * 60000; assert.equal(gameTime(s, T0 + M10) - T0, DAY); assert.equal(realTime(s, T0 + DAY), T0 + M10); assert.equal(restNeeded(s, T0 + 8 * HOUR), 0); assert.ok(restNeeded(s, T0 + 9 * HOUR) > 0);
});
test('ads are counted per real day', () => {
  const s = game(), ad = (t) => dispatch(s, { type: 'ad', proof: 'x' }, t).ok; for (let i = 0; i < CFG.ad.perDay; i++) assert.ok(ad(T0)); assert.equal(ad(T0 + 3 * DAY), false, 'three game days are half an hour'); assert.ok(ad(gameTime(s, T0 + DAY)));
});
test('a story from before the faster clock continues where it stood', () => {
  const s = game(); advance(s, T0 + 2 * DAY); delete s.pace; const real = T0 + 5 * DAY; assert.equal(restNeeded(s, real), 0); assert.equal(gameTime(s, real), T0 + 2 * DAY); assert.equal(gameTime(s, real + 60000), T0 + 2 * DAY + 2.4 * HOUR);
});

// ---- Status title ----
test('the title follows cumulative net earnings, not revenue', () => {
  const s = game(); assert.equal(s.title, null, 'nobody has a title before earning anything'); s.balance = 1e6; let t = T0;
  // Selling the first car at once loses the dealer's cut, so it is a loss although money came in.
  assert.ok(dispatch(s, { type: 'carSell', id: s.vehicles[0].id }, t).ok); assert.ok(s.net.cars < 0); assert.equal(s.title, null);
  assert.ok(dispatch(s, { type: 'stockBuy', sym: 'NVLT', n: 100 }, t).ok); assert.equal(s.net.stocks, 0, 'holding shares earns nothing yet');
  const q = s.stocks.list.find((x) => x.sym === 'NVLT'), cost = s.stocks.holdings.NVLT.cost; q.p = r2(q.p * 2); const before = s.balance;
  assert.ok(dispatch(s, { type: 'stockSell', sym: 'NVLT', n: 100 }, t).ok); assert.equal(s.net.stocks, r2(s.balance - before - cost)); assert.equal(s.title, 'stocks');
  assert.ok(dispatch(s, { type: 'bizBuy', biz: 'hotel' }, t).ok); assert.equal(s.net.biz, 0, 'the purchase is set against the sale');
  while (s.net.biz <= s.net.stocks && t < T0 + 200 * DAY) advance(s, t += DAY); assert.equal(s.title, 'biz', 'changes by itself');
  const b = s.businesses[0], op = s.net.biz, paid = b.paid, bal = s.balance; dispatch(s, { type: 'bizSell', id: b.id }, t); assert.equal(s.net.biz, r2(op + s.balance - bal - paid)); 
});
test('bets count when settled: return minus stake, virtual rounds included', () => {
  const s = game(); let won = 0; for (let i = 0; i < 40; i++) { const bal = s.balance, r = dispatch(s, { type: 'race', kind: 'dogs', runner: i % 6, stake: 5 }, T0); if (r.ok) won = r2(won + s.balance - bal); } assert.equal(s.net.bets, won);
  const f = testUpcoming('football', T0, 6)[0]; assert.ok(dispatch(s, { type: 'bet', legs: [{ f: f.id, src: 'test', pick: 'home' }], stake: 10 }, T0).ok); assert.equal(s.net.bets, won, 'an open bet does not count'); advance(s, f.end + HOUR); const h = s.bets.history[0]; assert.equal(s.net.bets, r2(won + h.ret - h.stake));
});
test('older stories get their earnings rebuilt from the lifetime totals', () => {
  const s = game(); s.balance = 1e5; s.events.next = T0 + 900 * DAY; dispatch(s, { type: 'bizBuy', biz: 'cafe' }, T0); dispatch(s, { type: 'stockBuy', sym: 'ORCA', n: 5 }, T0); advance(s, T0 + 20 * DAY); const now = { ...s.net }; delete s.net; delete s.title; s.businesses.forEach((b) => delete b.paid); s.vehicles.forEach((v) => delete v.paid);
  advance(s, T0 + 20 * DAY + 1); assert.equal(s.net.stocks, now.stocks); assert.ok(Math.abs(s.net.biz - now.biz) < 0.05); assert.equal(s.net.bets, now.bets);
});
test('story chapters come once and buying the company does not end the story', () => {
  const s = game(); s.balance = 6e6; let t = T0; assert.ok(dispatch(s, { type: 'company' }, t).ok); assert.equal(s.ended, null); const seen = {};
  for (let d = 0; d < 400; d++) { advance(s, t += DAY); s.balance = Math.max(s.balance, 1e5); for (const p of s.events.pending.slice()) { if (p.key.startsWith('st')) seen[p.key] = (seen[p.key] || 0) + 1; dispatch(s, { type: 'answer', id: p.id, i: 0 }, t); } }
  assert.equal(s.ended, null); assert.equal(seen.stSorn, 1); assert.equal(seen.stGuard, 1); assert.equal(seen.stOffer, undefined);
});
