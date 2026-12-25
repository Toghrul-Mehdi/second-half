import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/index.js';
import { newGame, dispatch, advance, restNeeded } from '../game/core/store.js';
import { DAY, HOUR, SPEED, gameTime } from '../game/core/state.js';
import { testUpcoming } from '../game/data/testfeed.js';
import { makeLeg } from '../game/engines/betting.js';
import { choose, pack } from '../web/save.js';

const T0 = Date.UTC(2026, 11, 1, 10, 7);
async function up(o = {}) {
  let t = T0; const app = createApp({ now: () => t, registerPerHour: 100, ...o }); await new Promise((r) => app.server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (path, body, token) => { const r = await fetch(`${base}/api/${path}`, { method: body ? 'POST' : 'GET', headers: token ? { authorization: 'Bearer ' + token } : {}, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  // A client that keeps its own copy of the game and a journal, like the phone does.
  async function client(name, seed) {
    const s = newGame({ name, seed, t: T0 }); s.events.next; const c = { s, seq: 0, sent: 0, log: [], name };
    c.act = (a) => { const at = Math.max(gameTime(s, t), s.simTo), r = dispatch(s, a, at); if (r.ok) c.log.push({ seq: ++c.seq, t: at, a }); return r; };
    Object.assign(c, await call('register', { name, init: s.init }));
    c.call = (p, b) => call(p, b, c.token);
    c.sync = async (x = {}) => { advance(s, gameTime(s, t)); const r = await c.call('sync', { from: c.sent, actions: c.log.filter((e) => e.seq > c.sent), at: s.simTo, balance: s.balance, ...x }); if (r.ok) { c.sent = r.seq; for (const g of r.grants) if (!s.grants.includes(g.id)) c.act({ type: 'grant', ...g }); } return r; };
    return c;
  }
  return { ...app, base, call, client, tick: (ms) => { t += ms / SPEED; }, now: () => T0 + (t - T0) * SPEED, // both in game time, for stories begun at T0
     close: () => { app.server.close(); app.server.closeAllConnections(); app.db.close(); } };
}

test('serves the game, blocks everything outside it', async () => {
  const a = await up(); assert.equal((await fetch(a.base + '/')).status, 200); assert.equal((await fetch(a.base + '/game/core/store.js')).status, 200);
  for (const p of ['/package.json', '/server/index.js', '/..%2fpackage.json', '/game/..%2f..%2fserver%2findex.js', '/game/..%5cpackage.json', '/nope.js']) assert.equal((await fetch(a.base + p)).status, 404, p);
  assert.equal((await a.call('social')).status, 401); a.close();
});

test('honest play verifies and reaches the rankings', async () => {
  const a = await up(), c = await a.client('Ann', 5); const f = testUpcoming('football', a.now())[2];
  assert.ok(c.act({ type: 'bet', legs: [{ f: f.id, src: 'test', pick: 'home' }], stake: 100 }).ok); assert.ok(c.act({ type: 'race', kind: 'dogs', runner: 1, stake: 20 }).ok); assert.ok(c.act({ type: 'bizBuy', biz: 'kiosk' }).ok);
  a.tick(9 * DAY + 3 * HOUR); const r = await c.sync(); assert.equal(r.ok, true, r.msg); assert.ok(Math.abs(r.balance - c.s.balance) < 0.01); assert.equal((await c.sync()).ok, true);
  const s = await c.call('social'); assert.equal(s.boards.assets[0].name, 'Ann'); assert.ok(s.boards.business[0].v > 0); a.close();
});

test('cheating is refused', async () => {
  const a = await up(), c = await a.client('Eve', 6);
  assert.equal((await c.sync({ balance: 999999 })).ok, false, 'edited balance');
  assert.equal((await c.sync({ actions: [{ seq: 1, t: a.now(), a: { type: 'grant', id: 77, amount: 1e6, text: 'x' } }] })).ok, false, 'invented payment');
  assert.equal((await c.sync({ actions: [{ seq: 1, t: a.now() + DAY, a: { type: 'gym' } }] })).ok, false, 'action from the future');
  assert.equal((await c.sync({ actions: [{ seq: 5, t: a.now(), a: { type: 'gym' } }] })).ok, false, 'gap in the history');
  assert.equal((await c.sync({ actions: [{ seq: 1, t: a.now(), a: { type: 'nova', stake: 9000 } }] })).ok, false, 'stake above the limit');
  assert.equal((await c.sync({ actions: [{ seq: 1, t: a.now(), a: { type: 'ad', proof: 'nope' } }] })).ok, false, 'unconfirmed ad');
  assert.equal((await c.sync({ at: a.now() + 5 * DAY })).ok, false, 'fast-forwarded clock'); assert.equal((await c.sync()).ok, true, 'the honest copy still works'); a.close();
});

test('friends: request, chat, loan, repayment, shared bet', async () => {
  const a = await up(), x = await a.client('Ann', 1), y = await a.client('Ben', 2), z = await a.client('Cat', 3);
  assert.equal((await x.call('messages', { to: y.id, body: 'hi' })).status, 403); assert.ok((await x.call('friends', { code: y.code })).ok); assert.ok((await y.call('friends/accept', { id: x.id })).ok);
  assert.ok((await x.call('messages', { to: y.id, body: 'hi' })).ok); assert.equal((await y.call('social')).friends[0].messages[0].body, 'hi'); assert.equal((await z.call('social')).friends.length, 0);
  assert.ok((await x.call('loans', { to: y.id, amount: 700, days: 7 })).ok); const lr = (await y.call('social')).loanRequests[0]; assert.equal((await z.call('loans/answer', { id: lr.id, yes: true })).status, 404);
  assert.ok((await y.call('loans/answer', { id: lr.id, yes: true })).ok); assert.equal((await y.call('loans/answer', { id: lr.id, yes: true })).status, 404, 'cannot be paid out twice');
  const bx = x.s.balance, by = y.s.balance; for (const c of [x, y]) { assert.ok((await c.sync()).ok); const r = await c.sync(); assert.equal(r.ok, true, r.msg); assert.equal(r.grants.length, 0); }
  assert.ok(Math.abs(x.s.balance - bx - 700) < 0.01); assert.ok(Math.abs(y.s.balance - by + 700) < 0.01); assert.equal(x.s.loans[0].kind, 'online');
  assert.equal(x.s.loans[0].next, T0 + 7 * DAY, 'the deadline counts game days'); a.tick(8 * DAY); for (const c of [x, y, x, y]) { const r = await c.sync(); assert.equal(r.ok, true, r.msg); } assert.equal(x.s.loans.length, 0, 'collected when due'); assert.equal((await y.call('social')).owed.length, 0);
  const f = testUpcoming('tennis', a.now())[1]; x.act({ type: 'bet', legs: [{ f: f.id, src: 'test', pick: 'home' }], stake: 10 }); await x.sync(); assert.ok((await x.call('slips', { bet: x.s.bets.active[0].id })).ok); assert.equal((await y.call('social')).slips[0].bet.legs[0].label, f.home); a.close();
});

test('real feed: parsing, boosted odds, credit budget, verified bets and results', async () => {
  let clock = T0; const start = new Date(T0 + 5 * HOUR).toISOString(), calls = [];
  const ev = { id: 'e1', sport_key: 'soccer_epl', commence_time: start, home_team: 'Home FC', away_team: 'Away FC', bookmakers: [2, 2.1].map((p, i) => ({ key: 'b' + i, markets: [{ key: 'h2h', outcomes: [{ name: 'Home FC', price: p }, { name: 'Away FC', price: 3.5 }, { name: 'Draw', price: 3.4 }] }] })) };
  let done = false; const fetcher = async (u, o) => { calls.push(u); assert.ok(!u.includes('SECRET')); assert.equal(o.headers['x-api-key'], 'SECRET'); const d = u.includes('/scores') ? [{ id: 'e1', home_team: 'Home FC', away_team: 'Away FC', completed: done, scores: [{ name: 'Home FC', score: '2' }, { name: 'Away FC', score: '1' }] }] : u.includes('/odds') ? [ev] : [{ key: 'soccer_epl', title: 'EPL', active: true }, { key: 'soccer_spl', title: 'SPL', active: false }]; return { ok: true, headers: new Headers({ 'x-requests-remaining': '400' }), json: async () => d }; };
  const a = createApp({ now: () => clock, oddsKey: 'SECRET', dailyCredits: 3, fetcher }); await a.provider.tick(); await a.provider.tick(); assert.equal(calls.filter((u) => u.includes('/odds')).length, 1, 'no repeat within the refresh time');
  const fd = a.provider.feed(), f = fd.fixtures[0]; assert.equal(fd.source, 'api'); assert.ok(f.odds.home >= 2.05 * 1.05 - 0.01 && f.odds.home <= 2.05 * 1.075 + 0.01); assert.equal(f.league, 'EPL');
  const { replay } = await import('../server/verify.js'), s = newGame({ seed: 3, t: T0 }), leg = makeLeg(f, 'home'), run = (st, l) => replay(a.db, 1, st, 0, { actions: [{ seq: 1, t: T0 + 1000 * SPEED, a: { type: 'bet', legs: [l], stake: 50 } }] }, T0 + 2000, 'test');
  assert.throws(() => run(structuredClone(s), { ...leg, odds: 50 }), /never offered/); const r = run(s, leg); assert.equal(r.state.bets.active.length, 1); assert.equal(r.state.bets.active[0].legs[0].start, T0 + 5 * HOUR * SPEED, 'a real match sits on the game calendar');
  a.provider.want(['e1']); clock = T0 + 5.5 * HOUR; const rs = { type: 'results', list: [{ f: 'e1', h: 9, a: 0 }] }; assert.throws(() => replay(a.db, 1, structuredClone(r.state), 1, { actions: [{ seq: 2, t: gameTime(s, clock), a: rs }] }, clock, 'test'), /Unknown result/);
  clock = T0 + 8 * HOUR; done = true; await a.provider.tick(); const b = replay(a.db, 1, r.state, 1, { actions: [{ seq: 2, t: gameTime(s, clock), a: rs }] }, clock, 'test').state; assert.deepEqual(b.bets.history[0].legs[0].score, [2, 1]); assert.equal(b.bets.history[0].res, 'won');
  const n = calls.length; clock += 9 * HOUR; await a.provider.tick(); assert.ok(calls.length - n <= 2, 'daily credit budget respected'); a.db.close();
});

test('provider outage keeps stored fixtures', async () => {
  const a = createApp({ now: () => T0, oddsKey: 'K', fetcher: async () => { throw new Error('down'); } }); await a.provider.tick(); assert.deepEqual(a.provider.feed().fixtures, []); a.db.close();
});

test('saves: damaged slots are skipped, newest intact copy wins', () => {
  const s = newGame({ seed: 1, t: T0 }), a = pack({ ...s, name: 'old' }, 1, 0), b = pack({ ...s, name: 'new' }, 2, 0), c = pack({ ...s, name: 'broken' }, 3, 0); c.json = c.json.replace('10000', '99999');
  const r = choose([a, b, c, null, undefined]); assert.equal(r.best.s.name, 'new'); assert.equal(r.damaged, 1); assert.equal(choose([{ n: 1, json: '{', checksum: 1 }]).best, null);
});

test('only the named app origin may call from another address', async () => {
  const a = await up({ origins: ['https://localhost'] }), ask = (origin, method) => fetch(a.base + '/api/time', { method, headers: { origin } });
  const ok = await ask('https://localhost', 'OPTIONS'); assert.equal(ok.status, 204); assert.equal(ok.headers.get('access-control-allow-origin'), 'https://localhost'); assert.match(ok.headers.get('access-control-allow-headers'), /authorization/);
  assert.equal((await ask('https://localhost', 'GET')).headers.get('access-control-allow-origin'), 'https://localhost');
  assert.equal((await ask('https://evil.example', 'GET')).headers.get('access-control-allow-origin'), null); a.close();
});

test('a long break is capped at 48 days and still verifies; a faster clock does not', async () => {
  const a = await up(), c = await a.client('Zed', 9); a.tick(1000 * DAY); // about a week of real time
  const real = T0 + 1000 * DAY / SPEED, shift = restNeeded(c.s, real); assert.equal(shift, 952 * DAY);
  assert.ok(dispatch(c.s, { type: 'rest', shift }, c.s.simTo).ok); c.log.push({ seq: ++c.seq, t: c.s.simTo, a: { type: 'rest', shift } });
  const r = await c.sync(); assert.equal(r.ok, true, r.msg); assert.equal(c.s.simTo, T0 + 48 * DAY); assert.equal(restNeeded(c.s, real), 0);
  assert.equal((await c.sync({ at: c.s.simTo + DAY })).ok, false, 'ahead of the slowed clock');
  assert.equal((await c.sync({ actions: [{ seq: c.seq + 1, t: c.s.simTo, a: { type: 'rest', shift: -DAY } }] })).ok, false, 'rest cannot speed time up'); a.close();
});
