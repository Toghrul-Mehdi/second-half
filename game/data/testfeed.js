// TEST DATA. Fictional leagues, teams and players, generated from the clock so phone and server always agree.
// Used whenever no real sports provider is configured, and never shown without a TEST DATA badge.
import { seeded, hash, normalOf } from '../core/rng.js';
import { MIN, HOUR, DAY, r2 } from '../core/state.js';

const PLACES = ['Norvland', 'Estmark', 'Calveria', 'Ostrana', 'Pellmark', 'Suvaria', 'Keldor', 'Arvenia', 'Thornwall', 'Lysmere', 'Dunmarch', 'Vostria', 'Halden Isles', 'Corvane', 'Merrow Coast', 'Zelmira', 'Brannoch', 'Iskaria', 'Tolvane', 'Wexmoor'];
const KIND = { football: 'League', basketball: 'Hoops League', tennis: 'Open' };
const A = ['River', 'Stone', 'Iron', 'North', 'Black', 'Silver', 'West', 'Old', 'High', 'Red', 'Green', 'Storm', 'Gold', 'East', 'Oak', 'Frost'];
const B = ['ford', 'haven', 'gate', 'bridge', 'field', 'port', 'wick', 'moor', 'ton', 'vale', 'crest', 'mouth'];
const SUF = { football: ['FC', 'United', 'City', 'Rovers', 'Athletic', 'SC'], basketball: ['Hawks', 'Comets', 'Wolves', 'Titans', 'Rockets BC', 'Kings', 'Vipers', 'Bison'] };
const PF = ['A.', 'B.', 'C.', 'D.', 'E.', 'J.', 'K.', 'L.', 'M.', 'N.', 'P.', 'R.', 'S.', 'T.', 'V.', 'Y.'];
const PL = ['Aldren', 'Belmonte', 'Corvin', 'Dalgaard', 'Eskola', 'Farrow', 'Galvani', 'Hartwell', 'Ivanek', 'Jorvik', 'Kostner', 'Lindholm', 'Marchetti', 'Novak-Ross', 'Oduya', 'Prinz', 'Querrey-Lund', 'Rask', 'Solano', 'Tiersen'];
const EVERY = { football: 20 * MIN, basketball: 45 * MIN, tennis: 30 * MIN };
export const LENGTH = { football: 110 * MIN, basketball: 125 * MIN, tennis: 100 * MIN };
export const SPORTS = ['football', 'basketball', 'tennis'];
const IDX = { f: 'football', b: 'basketball', t: 'tennis' };

export const leagueTier = (i) => (i < 5 ? 1 : i < 12 ? 2 : 3);
export const testLeagues = (sport) => PLACES.map((p, i) => ({ name: `${p} ${KIND[sport]}`, tier: leagueTier(i) }));
function team(sport, li, k) {
  const r = seeded(hash(`${sport}|${li}|${k}`)), pk = (a) => a[Math.floor(r() * a.length)];
  const name = sport === 'tennis' ? `${pk(PF)} ${pk(PL)}` : `${pk(A)}${pk(B)} ${pk(SUF[sport])}`;
  return { name, str: normalOf(r) };
}
const cache = new Map();
const pois = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; };
const phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - d : d; };
// 7% bookmaker margin, then the in-game boost of 5 to 7.5%.
const price = (p, r) => r2(Math.min(51, Math.max(1.02, (1 / (p * 1.07)) * (1.05 + r * 0.025))));

function build(id) {
  const [, k, n] = id.split('-'), sport = IDX[k], slot = +n;
  if (!sport || !Number.isInteger(slot)) return null;
  const r = seeded(hash('v1' + id));
  const li = Math.floor(r() * 20), h = Math.floor(r() * 10); let a = Math.floor(r() * 9); if (a >= h) a++;
  const H = team(sport, li, h), W = team(sport, li, a);
  if (H.name === W.name) W.name = W.name + ' II';
  const start = slot * EVERY[sport], diff = H.str - W.str, f = { odds: {} };
  if (sport === 'football') {
    const lh = 1.45 * Math.exp(diff * 0.22), la = 1.12 * Math.exp(-diff * 0.22);
    let ph = 0, pd = 0, pu = 0;
    for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const p = pois(lh, i) * pois(la, j); if (i > j) ph += p; else if (i === j) pd += p; if (i + j < 3) pu += p; }
    const q = r();
    f.odds = { home: price(ph, q), draw: price(pd, q), away: price(1 - ph - pd, q), over: price(1 - pu, q), under: price(pu, q), point: 2.5 };
    const draw = (l) => { const L = Math.exp(-l); let c = 0, p = 1; do { c++; p *= r(); } while (p > L); return c - 1; };
    const gh = Math.min(10, draw(lh)), ga = Math.min(10, draw(la));
    const mins = (c) => Array.from({ length: c }, () => 1 + Math.floor(r() * 90)).sort((x, y) => x - y);
    f.goals = [mins(gh), mins(ga)]; f.final = [gh, ga];
  } else if (sport === 'basketball') {
    const m = diff * 4 + 2.5, sd = 12, ph = phi(m / sd), q = r();
    f.odds = { home: price(ph, q), away: price(1 - ph, q) };
    let margin = Math.round(m + sd * normalOf(r)); if (!margin) margin = r() < ph ? 1 : -1;
    const tot = Math.round(212 + 14 * normalOf(r)), hs = Math.round((tot + margin) / 2);
    f.final = [hs, hs - margin];
  } else {
    const ps = 1 / (1 + Math.exp(-diff * 0.55)), ph = ps * ps * (3 - 2 * ps), q = r();
    f.odds = { home: price(ph, q), away: price(1 - ph, q) };
    f.sets = []; let x = 0, y = 0;
    while (x < 2 && y < 2) { const w = r() < ps, l = Math.floor(r() * 5), g = l === 4 ? [7, 6] : [6, l]; w ? x++ : y++; f.sets.push(w ? g : [g[1], g[0]]); }
    f.final = [x, y];
  }
  return { id, src: 'test', sport, league: `${PLACES[li]} ${KIND[sport]}`, tier: leagueTier(li), home: H.name, away: W.name, start, end: start + LENGTH[sport], ...f };
}
export function testFixture(id) {
  if (!cache.has(id)) { if (cache.size > 1500) cache.clear(); cache.set(id, build(id)); }
  return cache.get(id);
}
export function testUpcoming(sport, now, hours = 36) {
  const e = EVERY[sport], out = [];
  for (let n = Math.floor(now / e) + 1; n * e < now + hours * HOUR; n++) out.push(testFixture(`t-${sport[0]}-${n}`));
  return out;
}
export function testResult(id, now) {
  const f = testFixture(id);
  return f && now >= f.end ? { h: f.final[0], a: f.final[1] } : null;
}
export function testLive(id, now) {
  const f = testFixture(id);
  if (!f || now < f.start) return { phase: 'pre' };
  if (now >= f.end) return { phase: 'ft', h: f.final[0], a: f.final[1], sets: f.sets };
  const m = (now - f.start) / MIN;
  if (f.sport === 'football') {
    const g = m < 45 ? m : m < 62 ? 45 : Math.min(90, m - 17);
    return { phase: 'live', clock: m >= 45 && m < 62 ? 'HT' : `${Math.floor(g) + (g < 90 ? 1 : 0)}'`, h: f.goals[0].filter((x) => x <= g).length, a: f.goals[1].filter((x) => x <= g).length };
  }
  const p = (now - f.start) / (f.end - f.start);
  if (f.sport === 'basketball') return { phase: 'live', clock: `Q${Math.min(4, 1 + Math.floor(p * 4))}`, h: Math.floor(f.final[0] * p), a: Math.floor(f.final[1] * p) };
  const n = f.sets.length, k = Math.min(n - 1, Math.floor(p * n)), done = f.sets.slice(0, k), fr = p * n - k;
  return { phase: 'live', clock: `Set ${k + 1}`, h: done.filter((x) => x[0] > x[1]).length, a: done.filter((x) => x[1] > x[0]).length, sets: [...done, f.sets[k].map((g) => Math.floor(g * fr))] };
}

// One fictional championship per sport and month. Betting closes two days before the final.
export function testOutright(id) {
  const m = /^to-([fbt])-(\d{4})-(\d\d)$/.exec(id); if (!m) return null;
  const sport = IDX[m[1]], r = seeded(hash('o' + id)), li = Math.floor(r() * 5), end = Date.UTC(+m[2], +m[3], 1);
  const names = new Map(); for (let k = 0; k < 10; k++) { const t = team(sport, li, k); if (!names.has(t.name)) names.set(t.name, Math.exp(t.str * 0.9)); }
  const tot = [...names.values()].reduce((a, b) => a + b, 0), q = r();
  const runners = [...names].map(([name, w]) => ({ name, p: w / tot, odds: price(w / tot, q) })).sort((a, b) => a.odds - b.odds);
  let x = r(), win = runners.at(-1).name; for (const u of runners) if ((x -= u.p) < 0) { win = u.name; break; }
  return { id, src: 'test', sport, league: `${PLACES[li]} ${KIND[sport]}`, title: `${PLACES[li]} ${KIND[sport]} winner`, closes: end - 2 * DAY, end, runners, winner: win };
}
export function testOutrights(now) {
  const d = new Date(now), out = [];
  for (const k of 'fbt') for (let i = 0; i < 2; i++) {
    const e = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1));
    const o = testOutright(`to-${k}-${e.getUTCFullYear()}-${String(e.getUTCMonth() + 1).padStart(2, '0')}`);
    if (o.closes > now) out.push(o);
  }
  return out;
}
