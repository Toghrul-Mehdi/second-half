// HTTP server: serves the game and the /api endpoints. No dependencies.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomBytes, createHash } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openDb } from './db.js';
import { replay, resultOf, grantOut, Cheat } from './verify.js';
import { createProvider } from './sports/provider.js';
import { CFG } from '../game/config.js';
import { newGame, advance } from '../game/core/store.js';
import { DAY, r2, sum, gameTime } from '../game/core/state.js';
import { netWorth, totalDebt } from '../game/engines/finance.js';
import { valuation, allBiz } from '../game/engines/business.js';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const fail = (status, msg) => { throw Object.assign(new Error(msg), { status }); };
const sha = (x) => createHash('sha256').update(x).digest('hex');

export function createApp({ dbPath = ':memory:', oddsKey = '', dailyCredits = 15, manualPath, adMode = 'test', now = Date.now, registerPerHour = 10, fetcher, origins = [], trustProxy = false } = {}) {
  const db = openDb(dbPath), provider = oddsKey ? createProvider({ db, key: oddsKey, daily: dailyCredits, manualPath, now, fetcher }) : null, hits = new Map();
  function limit(key, max, ms) { const t = now(); if (hits.size > 5000) for (const [k, v] of hits) if (v.until < t) hits.delete(k); let h = hits.get(key); if (!h || h.until < t) hits.set(key, h = { n: 0, until: t + ms }); if (++h.n > max) fail(429, 'Too many requests. Wait a moment.'); }
  const P = (id) => db.get('SELECT * FROM players WHERE id=?', id);
  const areFriends = (a, b) => !!db.get("SELECT 1 x FROM friends WHERE status='accepted' AND ((a=? AND b=?) OR (a=? AND b=?))", a, b, b, a);
  const grant = (pid, amount, text, loan) => db.run('INSERT INTO grants(player_id,amount,text,loan) VALUES(?,?,?,?)', pid, r2(amount), text, loan ? JSON.stringify(loan) : null);
  const pending = (pid) => db.all('SELECT * FROM grants WHERE player_id=? AND applied=0 ORDER BY id', pid);
  const spendable = (p) => JSON.parse(p.state).balance + sum(pending(p.id).filter((g) => g.amount < 0), (g) => g.amount);
  function saveState(id, s, seq) {
    const b = s.bets.stats;
    db.run('UPDATE players SET state=?,seq=?,winnings=?,assets=?,roi=?,avg_odds=?,bets=?,business=?,updated_at=? WHERE id=?', JSON.stringify(s), seq, s.totals.in.Betting || 0, netWorth(s), b.staked ? b.returned / b.staked - 1 : 0, b.n ? r2(b.oddsSum / b.n) : 0, b.n, sum(allBiz(s), valuation), now(), id);
  }
  function settleLoan(l) {
    const b = P(l.borrower), a = P(l.lender); if (spendable(b) < l.outstanding) return false;
    db.run("UPDATE loans SET outstanding=0,status='paid' WHERE id=?", l.id);
    grant(b.id, -l.outstanding, `Repaid: ${a.name}`, { id: 'o' + l.id, out: 0 }); grant(a.id, l.outstanding, `${b.name} repaid your loan`); return true;
  }
  const board = (col, me) => db.all(`SELECT id,name,${col} v FROM players ${col === 'roi' || col === 'avg_odds' ? 'WHERE bets>=10' : ''} ORDER BY ${col} DESC, id LIMIT 50`).map((x) => ({ name: x.name, v: x.v, me: x.id === me }));

  const open = {
    'GET time': () => ({ now: now(), ads: adMode }),
    'GET feed': () => (provider ? provider.feed() : { source: 'test', syncedAt: now(), fixtures: [], outrights: [], scores: {} }),
    'POST results': ({ ids }) => { if (!Array.isArray(ids) || ids.length > 200) fail(400, 'Bad request.'); provider?.want(ids); return { list: ids.map((i) => db.get('SELECT * FROM fixtures WHERE id=?', String(i))).filter(Boolean).map(resultOf).filter(Boolean) }; },
    'POST register': ({ name, init }, _, ip) => {
      limit('reg' + ip, registerPerHour, 3600000); name = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20); if (name.length < 2) fail(400, 'Choose a name with at least two characters.');
      if (!init || !Number.isFinite(init.t) || !Number.isInteger(init.seed) || init.t > now() + 120000 || init.t < now() - 400 * DAY) fail(400, 'This story cannot be verified.');
      const token = randomBytes(32).toString('base64url'), code = [...randomBytes(6)].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''), s = newGame(init);
      const id = Number(db.run('INSERT INTO players(name,code,token_hash,created_at,state) VALUES(?,?,?,?,?)', name, code, sha(token), now(), JSON.stringify(s)).lastInsertRowid); saveState(id, s, 0); return { id, name, code, token };
    },
  };
  const authed = {
    'GET state': (_, me) => ({ state: JSON.parse(me.state), seq: me.seq }),
    'POST sync': (b, me) => {
      if (!Array.isArray(b.actions) || b.actions.length > 2000) fail(400, 'Bad request.');
      if (b.from !== me.seq) { b.actions = b.actions.filter((x) => x.seq > me.seq); }
      try {
        return db.tx(() => {
          const r = replay(db, me.id, JSON.parse(me.state), me.seq, b, now(), adMode); r.applied.forEach((g) => db.run('UPDATE grants SET applied=1 WHERE id=?', g)); saveState(me.id, r.state, r.seq);
          for (const l of db.all("SELECT * FROM loans WHERE borrower=? AND status='open' AND due_at<?", me.id, now())) settleLoan(l);
          return { ok: true, seq: r.seq, balance: r.state.balance, grants: pending(me.id).map(grantOut) };
        });
      } catch (e) { if (!(e instanceof Cheat)) throw e; return { ok: false, msg: e.message, restore: true }; }
    },
    'POST friends': ({ code }, me) => {
      const f = db.get('SELECT * FROM players WHERE code=?', String(code || '').trim().toUpperCase()); if (!f) fail(404, 'No player has that code.'); if (f.id === me.id) fail(400, 'That is your own code.');
      if (areFriends(me.id, f.id)) fail(400, 'You are already friends.'); if (db.get('SELECT 1 x FROM friends WHERE a=? AND b=?', f.id, me.id)) return db.run("UPDATE friends SET status='accepted' WHERE a=? AND b=?", f.id, me.id) && { ok: true };
      db.run("INSERT OR IGNORE INTO friends VALUES(?,?,'pending')", me.id, f.id); return { ok: true };
    },
    'POST friends/accept': ({ id }, me) => { if (!db.run("UPDATE friends SET status='accepted' WHERE a=? AND b=? AND status='pending'", +id || 0, me.id).changes) fail(404, 'That request is gone.'); return { ok: true }; },
    'POST messages': ({ to, body }, me) => { body = String(body || '').trim().slice(0, 300); if (!body) fail(400, 'Write something first.'); if (!areFriends(me.id, +to || 0)) fail(403, 'You are not friends.'); limit('m' + me.id, 30, 60000); db.run('INSERT INTO messages(from_id,to_id,body,created_at) VALUES(?,?,?,?)', me.id, +to, body, now()); return { ok: true }; },
    'POST slips': ({ bet }, me) => { const s = JSON.parse(me.state), b = s.bets.active.find((x) => x.id === bet); if (!b) fail(400, 'That bet is not open or not verified yet.'); db.run('INSERT OR IGNORE INTO slips(player_id,bet_id,bet,created_at) VALUES(?,?,?,?)', me.id, b.id, JSON.stringify({ odds: b.odds, legs: b.legs }), now()); return { ok: true }; },
    'POST loans': ({ to, amount, days }, me) => {
      amount = r2(+amount); if (!(amount >= 10 && amount <= 20000)) fail(400, 'Ask for between 10 and 20,000.'); if (![7, 14, 30].includes(+days)) fail(400, 'Choose a deadline.'); if (!areFriends(me.id, +to || 0)) fail(403, 'You are not friends.');
      if (db.get("SELECT 1 x FROM loans WHERE borrower=? AND lender=? AND status IN ('asked','open')", me.id, +to)) fail(400, 'You already have a loan or request with this friend.'); if (totalDebt(JSON.parse(me.state)) + amount > 75000) fail(400, 'You already owe too much.');
      db.run("INSERT INTO loans(lender,borrower,amount,outstanding,days,status) VALUES(?,?,?,?,?,'asked')", +to, me.id, amount, amount, +days); return { ok: true };
    },
    'POST loans/answer': ({ id, yes }, me) => db.tx(() => {
      const l = db.get("SELECT * FROM loans WHERE id=? AND lender=? AND status='asked'", +id || 0, me.id); if (!l) fail(404, 'That request is gone.'); if (!yes) { db.run("UPDATE loans SET status='refused' WHERE id=?", l.id); return { ok: true }; }
      if (spendable(P(me.id)) < l.amount) fail(400, 'Your verified balance is too low.'); const b = P(l.borrower), due = now() + l.days * CFG.clock.dayMs; db.run("UPDATE loans SET status='open',due_at=? WHERE id=?", due, l.id);
      grant(me.id, -l.amount, `Lent to ${b.name}`); grant(b.id, l.amount, `Loan from ${me.name}`, { id: 'o' + l.id, who: me.name, amt: l.amount, out: l.amount, next: gameTime(JSON.parse(b.state), due) }); return { ok: true };
    }),
    'POST loans/repay': ({ id }, me) => db.tx(() => { const l = db.get("SELECT * FROM loans WHERE id=? AND borrower=? AND status='open'", +id || 0, me.id); if (!l) fail(404, 'That loan is closed.'); if (pending(me.id).some((g) => g.loan && JSON.parse(g.loan).id === 'o' + l.id)) fail(400, 'The loan has not arrived yet. Try again in a moment.'); if (!settleLoan(l)) fail(400, 'Your verified balance is too low.'); return { ok: true }; }),
    'GET social': (_, me) => {
      const pub = (p) => ({ id: p.id, name: p.name, assets: p.assets, winnings: p.winnings, roi: p.roi, avg_odds: p.avg_odds, business: p.business }), ids = db.all("SELECT CASE WHEN a=? THEN b ELSE a END i FROM friends WHERE status='accepted' AND (a=? OR b=?)", me.id, me.id, me.id).map((x) => x.i);
      const loan = (w, o, st) => db.all(`SELECT l.*,p.name FROM loans l JOIN players p ON p.id=l.${o} WHERE l.${w}=? AND l.status=?`, me.id, st).map((l) => ({ id: l.id, name: l.name, amount: l.amount, outstanding: l.outstanding, days: l.days, due: l.due_at }));
      const slips = [me.id, ...ids].flatMap((i) => db.all('SELECT s.*,p.name FROM slips s JOIN players p ON p.id=s.player_id WHERE player_id=? ORDER BY s.id DESC LIMIT 10', i)).sort((a, b) => b.id - a.id).map((x) => { const h = JSON.parse(P(x.player_id).state).bets.history.find((y) => y.id === x.bet_id); return { id: x.id, name: x.name, mine: x.player_id === me.id, bet: JSON.parse(x.bet), res: h?.res || null }; });
      return {
        mine: pub(me), requests: db.all("SELECT p.id,p.name FROM friends f JOIN players p ON p.id=f.a WHERE f.b=? AND f.status='pending'", me.id), loanRequests: loan('lender', 'borrower', 'asked'), owe: loan('borrower', 'lender', 'open'), owed: loan('lender', 'borrower', 'open'), slips,
        friends: ids.map((i) => { const ms = db.all('SELECT * FROM messages WHERE (from_id=? AND to_id=?) OR (from_id=? AND to_id=?) ORDER BY id DESC LIMIT 60', me.id, i, i, me.id).reverse().map((m) => ({ me: m.from_id === me.id, body: m.body, t: m.created_at })); return { ...pub(P(i)), messages: ms, last: ms.at(-1)?.body }; }),
        boards: Object.fromEntries(['winnings', 'assets', 'roi', 'avg_odds', 'business'].map((c) => [c, board(c, me.id)])),
      };
    },
  };
  async function body(req) { let n = 0; const c = []; for await (const x of req) { if ((n += x.length) > 2e6) fail(413, 'Too much data.'); c.push(x); } try { const j = JSON.parse(Buffer.concat(c).toString() || '{}'); return j && typeof j === 'object' ? j : {}; } catch { fail(400, 'Malformed request.'); } }
  const server = http.createServer(async (req, res) => {
    // The phone app is served from its own address (for example https://localhost), so its origin must be allowed by name.
    const from = req.headers.origin, cors = origins.includes(from) ? { 'access-control-allow-origin': from, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', vary: 'origin' } : {};
    const send = (code, data, type = 'application/json') => { res.writeHead(code, { ...cors, 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'" }); res.end(data); };
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://x').pathname), ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
      if (req.method === 'OPTIONS' && cors.vary) return send(204);
      if (path.startsWith('/api/')) {
        const k = `${req.method} ${path.slice(5)}`; limit('ip' + ip, 300, 60000); let r;
        if (Object.hasOwn(open, k)) r = await open[k](req.method === 'POST' ? await body(req) : null, null, ip);
        else if (Object.hasOwn(authed, k)) { const b = req.method === 'POST' ? await body(req) : null, tk = (req.headers.authorization || '').replace(/^Bearer /, ''), me = tk && db.get('SELECT * FROM players WHERE token_hash=?', sha(tk)); if (!me) fail(401, 'Your online profile was not found on this server.'); r = await authed[k](b, me); } else fail(404, 'Unknown address.');
        return send(200, JSON.stringify(r));
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') fail(405, 'Not allowed.');
      const base = path.startsWith('/game/') ? join(ROOT, 'game') : join(ROOT, 'web'), rel = path.startsWith('/game/') ? path.slice(6) : path === '/' ? 'index.html' : path.slice(1), file = normalize(join(base, rel));
      if (!file.startsWith(base + sep) || !TYPES[extname(file)]) fail(404, 'Not found.');
      send(200, await readFile(file).catch(() => fail(404, 'Not found.')), TYPES[extname(file)]);
    } catch (e) { if (!e.status) console.error(e); send(e.status || 500, JSON.stringify({ error: e.status ? e.message : 'Something went wrong on the server.' })); }
  });
  return { server, db, provider };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const E = process.env, port = +E.PORT || 8123, host = E.HOST || '127.0.0.1';
  const { server, provider } = createApp({ dbPath: E.DB_PATH || join(ROOT, 'server', 'data', 'game.db'), oddsKey: E.ODDS_API_KEY || '', dailyCredits: +E.ODDS_DAILY_CREDITS || 15, manualPath: E.MANUAL_RESULTS ? join(ROOT, 'server', 'data', 'manual-results.json') : undefined, adMode: E.AD_MODE || 'test', origins: (E.APP_ORIGINS || '').split(',').filter(Boolean), trustProxy: E.TRUST_PROXY === '1' });
  if (provider) { provider.tick(); setInterval(() => provider.tick(), 15 * 60000); }
  server.listen(port, host, () => console.log(`Second Half: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}  Sports data: ${provider ? 'The Odds API' : 'TEST DATA (set ODDS_API_KEY for real fixtures)'}`));
}
export { advance };
