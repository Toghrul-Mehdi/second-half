// Anti-cheat: the server replays the player's actions on its own copy of the game and only trusts that copy.
import { advance, dispatch } from '../game/core/store.js';
import { DAY, r2, gameTime, realTime } from '../game/core/state.js';

const SLACK = 2 * 60000;
export class Cheat extends Error {}
const bad = (m) => { throw new Cheat(m); };

// Replaces what the client claims about a real match with what the server knows.
function trustedLeg(db, l, state, t) {
  if (l?.src !== 'api') return l;
  const row = db.get('SELECT * FROM fixtures WHERE id=?', String(l.f)); if (!row) bad('Unknown match.');
  const real = realTime(state, t), at = (x) => gameTime(state, x), seen = db.all('SELECT odds FROM odds_history WHERE fixture_id=? AND seen_at BETWEEN ? AND ?', row.id, real - DAY, real + SLACK);
  if (!seen.some((x) => JSON.parse(x.odds)[l.pick] === l.odds)) bad('Those odds were never offered.');
  const f = JSON.parse(row.data);
  if (f.outright) return { f: f.id, src: 'api', sport: f.sport, league: f.league, tier: 1, outright: 1, title: f.title, start: at(f.closes), end: at(f.end), pick: l.pick, label: l.pick, odds: l.odds };
  if (l.pick === 'over' || l.pick === 'under') { if (f.odds.point !== l.point) bad('Those odds were never offered.'); }
  return { f: f.id, src: 'api', sport: f.sport, league: f.league, tier: f.tier, home: f.home, away: f.away, start: at(f.start), end: at(f.end), pick: l.pick, label: { home: f.home, away: f.away, draw: 'Draw' }[l.pick] || `${l.pick === 'over' ? 'Over' : 'Under'} ${l.point}`, odds: l.odds, ...(l.point ? { point: l.point } : {}) };
}
export function resultOf(row) { return row.status === 'void' ? { f: row.id, void: true } : row.status !== 'done' ? null : row.winner ? { f: row.id, winner: row.winner } : { f: row.id, h: row.h, a: row.a }; }

export function replay(db, playerId, state, seq, body, now, adMode) {
  const applied = [];
  for (const e of body.actions) {
    if (e.seq !== seq + 1) bad('Some actions are missing.');
    if (!Number.isFinite(e.t) || e.t < state.simTo || e.t > gameTime(state, now + SLACK)) bad('An action has an impossible time.');
    let a = e.a; if (!a || typeof a !== 'object') bad('Malformed action.');
    if (a.type === 'bet') a = { ...a, legs: Array.isArray(a.legs) ? a.legs.map((l) => trustedLeg(db, l, state, e.t)) : [] };
    if (a.type === 'tip') a = { ...a, leg: trustedLeg(db, a.leg, state, e.t) };
    if (a.type === 'ad' && !(adMode === 'test' && /^test-\d+$/.test(a.proof))) bad('That ad was not confirmed.');
    if (a.type === 'results') a = { type: 'results', list: (Array.isArray(a.list) ? a.list : []).map((x) => { const row = db.get('SELECT * FROM fixtures WHERE id=?', String(x?.f)), r = row && resultOf(row); if (!r) bad('Unknown result.'); return r; }) };
    if (a.type === 'grant') {
      const g = db.get('SELECT * FROM grants WHERE id=? AND player_id=? AND applied=0', Number(a.id) || 0, playerId); if (!g) bad('Unknown payment.');
      a = { type: 'grant', ...grantOut(g) }; applied.push(g.id);
    }
    const r = dispatch(state, a, e.t); if (!r.ok) bad(`An action was not possible: ${r.msg}`); seq = e.seq;
  }
  if (Number.isFinite(body.at)) {
    if (body.at > gameTime(state, now + SLACK)) bad('The device clock is ahead. Verification resumes when real time catches up.');
    advance(state, body.at);
    if (Math.abs(state.balance - body.balance) > Math.max(1, Math.abs(state.balance) * 0.005)) bad('The balance on this device does not match its history.');
  }
  return { state, seq, applied };
}
export const grantOut = (g) => ({ id: g.id, amount: r2(g.amount), text: g.text, ...(g.loan ? { loan: JSON.parse(g.loan) } : {}) });
