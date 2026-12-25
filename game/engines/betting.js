import { CFG } from '../config.js';
import { M, r2, post, pay, mood, sum, dayKey, status, note, nid, ok, no, clamp } from '../core/state.js';
import { testFixture, testResult, testOutright } from '../data/testfeed.js';
import { netWorth } from './finance.js';
import { earn } from './career.js';

export const activeStake = (s) => sum(s.bets.active, (b) => b.stake);
export const bankroll = (s) => r2(s.balance + activeStake(s));
export const exposure = (s, f) => sum(s.bets.active.filter((b) => b.legs.some((l) => l.f === f)), (b) => b.stake);
export const wageredToday = (s, t) => (s.dayWager.day === dayKey(s, t) ? s.dayWager.amt : 0);
export function dailyLeft(s, t) {
  return s.company.owned && s.limits.daily > 0 ? Math.max(0, r2(s.limits.daily - wageredToday(s, t))) : Infinity;
}
export function countWager(s, t, amt) {
  const d = dayKey(s, t);
  if (s.dayWager.day !== d) s.dayWager = { day: d, amt: 0 };
  s.dayWager.amt = r2(s.dayWager.amt + amt);
}
// Highest extra stake allowed on one leg.
export function legLimit(s, leg) {
  const cap = (leg.outright ? CFG.bet.outrightCap : CFG.bet.tierCap[leg.tier] || CFG.bet.tierCap[3]) * status(s, netWorth(s)).mult;
  return Math.max(0, r2(Math.min(bankroll(s) * s.limits.matchPct / 100, cap) - exposure(s, leg.f)));
}
export const slipLimit = (s, t, legs) => (legs.length ? Math.floor(Math.min(dailyLeft(s, t), s.balance, ...legs.map((l) => legLimit(s, l))) * 100) / 100 : 0);
export const combine = (legs) => r2(legs.reduce((a, l) => a * l.odds, 1));
export const payout = (stake, odds) => r2(Math.min(CFG.bet.maxPayout, stake * odds));

const PICKS = { home: (f) => f.home, away: (f) => f.away, draw: () => 'Draw', over: (f) => `Over ${f.odds.point}`, under: (f) => `Under ${f.odds.point}` };
export function makeLeg(f, pick) {
  return { f: f.id, src: f.src, sport: f.sport, league: f.league, tier: f.tier, home: f.home, away: f.away, start: f.start, end: f.end, pick, label: PICKS[pick](f), odds: f.odds[pick], ...(pick === 'over' || pick === 'under' ? { point: f.odds.point } : {}) };
}
export function makeOutrightLeg(o, name) {
  const u = o.runners.find((x) => x.name === name);
  return u && { f: o.id, src: o.src, sport: o.sport, league: o.league, tier: 1, outright: 1, title: o.title, start: o.closes, end: o.end, pick: name, label: name, odds: u.odds };
}
// Test legs are rebuilt from their id so a client cannot invent odds. API legs are checked by the server before replay.
export function resolveLeg(l) {
  if (l.src === 'api') return l;
  if (l.outright) { const o = testOutright(l.f); return o && makeOutrightLeg(o, l.pick); }
  const f = testFixture(l.f);
  return f && PICKS[l.pick] && f.odds[l.pick] ? makeLeg(f, l.pick) : null;
}

export function placeBet(s, t, { legs: raw, stake }) {
  stake = r2(+stake);
  if (!Array.isArray(raw) || !raw.length) return no('Add a selection first.');
  if (raw.length > CFG.bet.maxLegs) return no(`A slip can hold ${CFG.bet.maxLegs} selections.`);
  if (new Set(raw.map((l) => l.f)).size !== raw.length) return no('Only one selection per match.');
  const legs = raw.map(resolveLeg);
  if (legs.some((l) => !l)) return no('One of these selections no longer exists.');
  if (legs.some((l) => l.start <= t)) return no('One of these matches has already started.');
  if (!(stake >= CFG.bet.minStake)) return no(`The minimum stake is ${M(CFG.bet.minStake)}.`);
  if (stake > s.balance) return no('Not enough money.');
  const max = slipLimit(s, t, legs);
  if (stake > max) return no(dailyLeft(s, t) <= max ? 'That would pass your daily betting limit.' : `The most you can stake on this slip is ${M(max)}.`);
  const share = stake / Math.max(1, bankroll(s));
  pay(s, t, stake, 'Betting', legs.length > 1 ? `Accumulator, ${legs.length} selections` : `Bet: ${legs[0].label}`);
  countWager(s, t, stake);
  s.bets.active.push({ id: nid(s), t, stake, odds: combine(legs), share: r2(share), legs: legs.map((l) => ({ ...l })) });
  return ok('Bet placed.');
}

export function legOutcome(l, res) {
  if (res.void) return 'void';
  if (l.outright) return res.winner === l.pick ? 'won' : 'lost';
  const tot = res.h + res.a;
  if (l.pick === 'over') return tot > l.point ? 'won' : tot === l.point ? 'void' : 'lost';
  if (l.pick === 'under') return tot < l.point ? 'won' : tot === l.point ? 'void' : 'lost';
  const w = res.h > res.a ? 'home' : res.a > res.h ? 'away' : 'draw';
  if (w === 'draw' && l.sport !== 'football') return 'void';
  return w === l.pick ? 'won' : 'lost';
}
export function applyResult(l, res) {
  l.res = legOutcome(l, res);
  if (res.h != null) l.score = [res.h, res.a];
  if (l.outright && res.winner) l.winner = res.winner;
}
export function resolveTestLegs(legs, t) {
  for (const l of legs) {
    if (l.res || l.src !== 'test' || l.end > t) continue;
    applyResult(l, l.outright ? { winner: testOutright(l.f).winner } : testResult(l.f, t));
  }
}
// When a slip is decided: at the first lost leg, or once every leg is in.
export function decidedAt(b) {
  const at = (l) => l.settled || l.end, lost = b.legs.filter((l) => l.res === 'lost');
  if (lost.length) return Math.min(...lost.map(at));
  return b.legs.every((l) => l.res) ? Math.max(...b.legs.map(at)) : null;
}
export function settleBet(s, b, at) {
  s.bets.active = s.bets.active.filter((x) => x !== b);
  // Legs that finish after the slip is decided stay open, whatever the tick size was.
  for (const l of b.legs) if (l.res && (l.settled || l.end) > at) { delete l.res; delete l.score; delete l.winner; }
  const lost = b.legs.some((l) => l.res === 'lost'), live = b.legs.filter((l) => l.res === 'won'), st = s.bets.stats;
  b.settled = at;
  b.res = lost ? 'lost' : live.length ? 'won' : 'void';
  b.ret = lost ? 0 : live.length ? payout(b.stake, combine(live)) : b.stake;
  earn(s, 'bets', b.ret - b.stake);
  const name = b.legs.length > 1 ? `${b.legs.length}-fold accumulator` : b.legs[0].label;
  if (b.ret) post(s, at, b.ret, 'Betting', b.res === 'void' ? `Stake returned: ${name}` : `Won: ${name}`);
  if (b.res !== 'void') {
    st.n++; st.staked = r2(st.staked + b.stake); st.returned = r2(st.returned + b.ret); st.oddsSum = r2(st.oddsSum + b.odds);
    if (b.res === 'won') { st.won++; st.best = Math.max(st.best, r2(b.ret - b.stake)); st.streak = Math.max(1, st.streak + 1); } else st.streak = Math.min(-1, st.streak - 1);
    mood(s, b.res === 'won' ? clamp(0.5 + b.share * 12, 0, 4) : -clamp(0.4 + b.share * 18 + (st.streak < -3 ? 0.6 : 0), 0, 5));
  }
  note(s, at, b.res === 'won' ? 'win' : b.res === 'lost' ? 'loss' : 'bet', `${name}: ${b.res === 'won' ? 'won' : b.res === 'lost' ? 'lost' : 'void, stake returned'}.`);
  s.bets.history.unshift(b);
  if (s.bets.history.length > 120) s.bets.history.length = 120;
}
export function setLimits(s, t, { matchPct, virtualPct, daily }) {
  if (daily != null && !s.company.owned) return no('The daily limit unlocks when you own ' + CFG.company.name + '.');
  if (matchPct != null) s.limits.matchPct = Math.round(clamp(+matchPct || 1, 1, CFG.bet.pctMax));
  if (virtualPct != null) s.limits.virtualPct = Math.round(clamp(+virtualPct || 1, 1, CFG.virtual.pctMax));
  if (daily != null) s.limits.daily = Math.max(0, r2(+daily || 0));
  return ok('Limits saved.');
}
