// Real fixtures, odds and results from The Odds API v4. The key never leaves the server.
// Costs: odds 1 credit per competition, scores with daysFrom 2 credits, competition list free.
import { readFileSync } from 'node:fs';
import { hash } from '../../game/core/rng.js';
import { CFG } from '../../game/config.js';
import { r2, HOUR, DAY } from '../../game/core/state.js';
import { LENGTH } from '../../game/data/testfeed.js';

// Competitions that have BOTH odds and results at the provider, best first. Basketball has only 8 of these, not 20.
export const LEAGUES = {
  football: ['soccer_epl', 'soccer_uefa_champs_league', 'soccer_spain_la_liga', 'soccer_italy_serie_a', 'soccer_germany_bundesliga', 'soccer_france_ligue_one', 'soccer_uefa_europa_league', 'soccer_netherlands_eredivisie', 'soccer_portugal_primeira_liga', 'soccer_turkey_super_league', 'soccer_belgium_first_div', 'soccer_efl_champ', 'soccer_brazil_campeonato', 'soccer_argentina_primera_division', 'soccer_usa_mls', 'soccer_mexico_ligamx', 'soccer_saudi_arabia_pro_league', 'soccer_spl', 'soccer_austria_bundesliga', 'soccer_uefa_europa_conference_league'],
  basketball: ['basketball_nba', 'basketball_euroleague', 'basketball_ncaab', 'basketball_wnba', 'basketball_nbl', 'basketball_wncaab', 'basketball_nba_preseason', 'basketball_nba_summer_league'],
  tennis: ['tennis_atp_us_open', 'tennis_wta_us_open', 'tennis_atp_cincinnati_open', 'tennis_wta_cincinnati_open', 'tennis_atp_shanghai_masters', 'tennis_atp_canadian_open', 'tennis_wta_canadian_open', 'tennis_atp_china_open', 'tennis_wta_china_open', 'tennis_wta_wuhan_open', 'tennis_atp_vienna_open', 'tennis_atp_swiss_indoors', 'tennis_atp_japan_open', 'tennis_atp_washington_open', 'tennis_wta_washington_open', 'tennis_wta_pan_pacific_open', 'tennis_wta_guadalajara_open', 'tennis_wta_monterrey_open', 'tennis_wta_ningbo_open', 'tennis_wta_singapore_open'],
};
// Championship odds exist, but the provider has no result for them: they need data/manual-results.json.
export const OUTRIGHTS = { soccer_fifa_world_cup_winner: 'football', basketball_nba_championship_winner: 'basketball', basketball_ncaab_championship_winner: 'basketball' };
const tier = (i) => (i < 6 ? 1 : i < 13 ? 2 : 3);
const ALL = Object.entries(LEAGUES).flatMap(([sport, l]) => l.map((key, i) => ({ key, sport, tier: tier(i) })));

export const boosted = (id, o) => r2(o * (CFG.bet.boostMin + (Math.abs(hash(id)) % 1000) / 1000 * (CFG.bet.boostMax - CFG.bet.boostMin)));
const average = (prices) => prices.reduce((a, b) => a + b, 0) / prices.length;
export function parseEvent(e, lg, title) {
  const by = {}; for (const b of e.bookmakers || []) for (const m of b.markets || []) if (m.key === 'h2h') for (const o of m.outcomes) (by[o.name] ||= []).push(o.price);
  const p = (n) => (by[n]?.length ? boosted(e.id, average(by[n])) : null), odds = { home: p(e.home_team), away: p(e.away_team) };
  if (lg.sport === 'football') odds.draw = p('Draw');
  if (Object.values(odds).some((x) => !x)) return null;
  const start = Date.parse(e.commence_time);
  return { id: e.id, src: 'api', sport: lg.sport, league: title, tier: lg.tier, home: e.home_team, away: e.away_team, start, end: start + LENGTH[lg.sport], odds };
}
export function parseOutright(e, key, sport) {
  const by = {}; for (const b of e.bookmakers || []) for (const m of b.markets || []) if (m.key === 'outrights') for (const o of m.outcomes) (by[o.name] ||= []).push(o.price);
  const end = Date.parse(e.commence_time), runners = Object.entries(by).map(([name, l]) => ({ name, odds: boosted(e.id, average(l)) })).sort((a, b) => a.odds - b.odds).slice(0, 24);
  return runners.length > 1 ? { id: e.id, src: 'api', outright: 1, sport, league: e.sport_title || key, title: e.sport_title || key, closes: end - 2 * DAY, end, runners } : null;
}

export function createProvider({ db, key, fetcher = fetch, daily = 15, manualPath, now = Date.now, log = console.log }) {
  const manual = () => { try { return JSON.parse(readFileSync(manualPath, 'utf8')); } catch { return {}; } };
  async function call(path, params = {}) {
    const r = await fetcher(`https://api.the-odds-api.com/v4/${path}/?${new URLSearchParams(params)}`, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`Sports provider answered ${r.status}`);
    const left = r.headers.get('x-requests-remaining'); if (left != null) db.kv('credits', +left); return r.json();
  }
  function spend(n) { const d = Math.floor(now() / DAY), u = db.kv('spend') || {}; const used = u.day === d ? u.n : 0; if (used + n > daily) return false; db.kv('spend', { day: d, n: used + n }); return true; }
  function store(f, lk, start) {
    const t = now(); db.run('INSERT INTO fixtures(id,sport,league_key,start_at,data,synced_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET start_at=excluded.start_at,data=excluded.data,synced_at=excluded.synced_at', f.id, f.sport, lk, start, JSON.stringify(f), t);
    db.run('INSERT OR IGNORE INTO odds_history VALUES(?,?,?)', f.id, t, JSON.stringify(f.outright ? Object.fromEntries(f.runners.map((r) => [r.name, r.odds])) : f.odds));
  }
  async function syncOdds() {
    const list = await call('sports'), on = new Map(list.filter((x) => x.active).map((x) => [x.key, x.title])), seen = db.kv('leagueSync') || {}, t = now();
    const due = [...ALL, ...(manualPath ? Object.entries(OUTRIGHTS).map(([key, sport]) => ({ key, sport, tier: 1, out: 1 })) : [])].filter((l) => on.has(l.key) && t - (seen[l.key] || 0) > (l.out ? 2 * DAY : (5 + l.tier * 3) * HOUR)).sort((a, b) => a.tier - b.tier || (seen[a.key] || 0) - (seen[b.key] || 0));
    for (const l of due) {
      if (!spend(1)) break;
      const ev = await call(`sports/${l.key}/odds`, { regions: 'eu', markets: l.out ? 'outrights' : 'h2h', oddsFormat: 'decimal' });
      db.tx(() => { for (const e of ev) { const f = l.out ? parseOutright({ ...e, sport_title: on.get(l.key) }, l.key, l.sport) : parseEvent(e, l, on.get(l.key)); if (f && (f.closes || f.start) > t) store(f, l.key, f.closes || f.start); } });
      seen[l.key] = t; db.kv('leagueSync', seen); db.kv('syncedAt', t);
    }
  }
  // Only asks for scores of competitions in which someone holds a bet that has started.
  async function syncScores() {
    const t = now(), at = db.kv('scoreSync') || {};
    const keys = db.all("SELECT DISTINCT league_key k FROM fixtures WHERE wanted=1 AND status='open' AND start_at<?", t - 100 * 60000).map((x) => x.k).filter((k) => ALL.some((l) => l.key === k) && t - (at[k] || 0) > HOUR);
    for (const k of keys) { if (!spend(2)) break; saveScores(await call(`sports/${k}/scores`, { daysFrom: 3 })); at[k] = t; db.kv('scoreSync', at); }
  }
  function saveScores(list) {
    for (const e of list) {
      if (!e.scores) continue; const s = (n) => { const x = e.scores.find((y) => y.name === n); return x && /^\d+$/.test(x.score) ? +x.score : null; }, h = s(e.home_team), a = s(e.away_team); if (h == null || a == null) continue;
      db.run("UPDATE fixtures SET h=?,a=?,status=? WHERE id=? AND status='open'", h, a, e.completed ? 'done' : 'open', e.id);
    }
  }
  function applyManual() {
    for (const [id, r] of Object.entries(manual())) { if (r.void) db.run("UPDATE fixtures SET status='void' WHERE id=? AND status='open'", id); else if (r.winner) db.run("UPDATE fixtures SET status='done',winner=? WHERE id=? AND status='open'", r.winner, id); else if (Number.isInteger(r.h) && Number.isInteger(r.a)) db.run("UPDATE fixtures SET status='done',h=?,a=? WHERE id=? AND status='open'", r.h, r.a, id); }
    // A match without any result four days after its start was cancelled or lost: stakes go back.
    db.run("UPDATE fixtures SET status='void' WHERE status='open' AND start_at<? AND data NOT LIKE '%\"outright\":1%'", now() - 4 * DAY);
  }
  let running = false;
  return {
    saveScores,
    async tick() { if (running) return; running = true; try { await syncOdds(); await syncScores(); applyManual(); } catch (e) { log('Sports sync failed, keeping stored data:', e.message); applyManual(); } finally { running = false; } },
    feed() {
      const t = now(), rows = db.all('SELECT * FROM fixtures WHERE start_at>? ORDER BY start_at LIMIT 700', t).map((r) => JSON.parse(r.data));
      const sc = db.all('SELECT id,h,a,status FROM fixtures WHERE wanted=1 AND h IS NOT NULL AND start_at>?', t - 3 * DAY);
      return { source: 'api', syncedAt: db.kv('syncedAt') || 0, fixtures: rows.filter((f) => !f.outright), outrights: rows.filter((f) => f.outright), scores: Object.fromEntries(sc.map((x) => [x.id, { h: x.h, a: x.a, done: x.status === 'done' }])) };
    },
    want: (ids) => ids.forEach((id) => db.run('UPDATE fixtures SET wanted=1 WHERE id=?', String(id))),
  };
}
