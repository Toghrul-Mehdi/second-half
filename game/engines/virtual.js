import { CFG } from '../config.js';
import { R, seeded, int, shuffle } from '../core/rng.js';
import { M, r2, post, pay, mood, status, ok, no, nid } from '../core/state.js';
import { bankroll, dailyLeft, countWager } from './betting.js';
import { netWorth } from './finance.js';
import { earn } from './career.js';

const HORSES = ['Midnight Ledger', 'Saffron Sky', 'Quiet Thunder', 'Baroque', 'Copper Lane', 'Winterfold', 'Paper Crown', 'Old Lantern', 'Velvet Storm', 'Rook and Rye', 'Halfway Home', 'Tin Soldier', 'Juniper Jack', 'Lucky Tenant', 'Marble Lane', 'Second Wind'];
const DOGS = ['Ballyroe Flash', 'Quickstep Tess', 'Grey Comet', 'Dashing Fern', 'Slaney Bolt', 'Sable Runner', 'Moonlit Mick', 'Swift Orla', 'Tullow Rocket', 'Pepperjack', 'Clover Dart', 'Inky Pace'];
export const FIELD = { horse: 8, dogs: 6 };

export function newCard(s, kind) {
  const names = shuffle(s, kind === 'horse' ? HORSES : DOGS).slice(0, FIELD[kind]);
  const w = names.map(() => 0.25 + R(s) ** 2 * 2), tot = w.reduce((a, b) => a + b, 0);
  s.virtual.cards[kind] = { id: nid(s), runners: names.map((name, i) => ({ name, p: w[i] / tot, odds: r2(Math.max(1.05, CFG.virtual.raceReturn / (w[i] / tot))) })) };
}
export function virtualLimit(s, t, game) {
  const cap = CFG.virtual.cap[game] * status(s, netWorth(s)).mult;
  return Math.max(0, Math.floor(Math.min(s.balance, dailyLeft(s, t), bankroll(s) * s.limits.virtualPct / 100, cap) * 100) / 100);
}
function stakeUp(s, t, game, stake, label) {
  if (!(stake >= 1)) return no('The minimum stake is 1.');
  if (stake > s.balance) return no('Not enough money.');
  const max = virtualLimit(s, t, game);
  if (stake > max) return no(`The most you can stake on one round is ${M(max)}.`);
  const share = stake / Math.max(1, bankroll(s));
  pay(s, t, stake, 'Virtual games', label); countWager(s, t, stake);
  s.virtual.wagered = r2(s.virtual.wagered + stake);
  return { ok: true, share };
}
function finish(s, t, game, stake, ret, label, share, info) {
  if (ret) post(s, t, ret, 'Virtual games', label);
  earn(s, 'bets', ret - stake); s.virtual.returned = r2(s.virtual.returned + ret); s.virtual.n++;
  mood(s, ret > stake ? Math.min(1.5, 0.2 + share * 8) : ret < stake ? -Math.min(2, 0.15 + share * 8) : 0);
  s.virtual.history.unshift({ t, game, stake, ret, info });
  if (s.virtual.history.length > 50) s.virtual.history.length = 50;
}
export function race(s, t, { kind, runner, stake }) {
  const card = s.virtual.cards[kind]; stake = r2(+stake);
  if (!card || !card.runners[runner]) return no('Pick a runner first.');
  const st = stakeUp(s, t, kind, stake, `${kind === 'horse' ? 'Horse race' : 'Greyhound race'}: ${card.runners[runner].name}`);
  if (!st.ok) return st;
  // Finishing order: draw without replacement by winning probability.
  const left = card.runners.map((r, i) => ({ i, p: r.p })), order = [];
  while (left.length) {
    let x = R(s) * left.reduce((a, b) => a + b.p, 0);
    const k = left.findIndex((r) => (x -= r.p) < 0);
    order.push(left.splice(k < 0 ? left.length - 1 : k, 1)[0].i);
  }
  const won = order[0] === runner, ret = won ? r2(stake * card.runners[runner].odds) : 0;
  finish(s, t, kind, stake, ret, `Winner: ${card.runners[runner].name}`, st.share, `${card.runners[order[0]].name} won`);
  const seed = int(s, 1, 1e9);
  newCard(s, kind);
  return ok(won ? 'You won!' : 'Not this time.', { race: { kind, runners: card.runners, order, runner, stake, ret, seed } });
}

// ---- Sugar Nova: connected groups of 5+ burst, sweets fall, new ones drop in. ----
export const NOVA = { size: 6, min: 5, scale: 2.42 }; // scale is calibrated with tools/balance.js
export const NOVA_PAY = [0.28, 0.35, 0.45, 0.62, 0.95, 1.6]; // group of five, as a multiple of the stake
const WEIGHT = [22, 20, 18, 16, 13, 11];
export const NOVA_GROW = { 5: 1, 6: 1.6, 7: 2.4, 8: 3.6, 9: 5.2, 10: 7.5, 11: 11, 12: 16 };
export function groups(g) {
  const n = NOVA.size, seen = new Set(), out = [];
  for (let i = 0; i < n * n; i++) {
    if (seen.has(i)) continue;
    const q = [i], grp = []; seen.add(i);
    while (q.length) {
      const c = q.pop(); grp.push(c); const x = c % n, y = (c - x) / n;
      for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const k = b * n + a;
        if (a >= 0 && b >= 0 && a < n && b < n && !seen.has(k) && g[k] === g[c]) { seen.add(k); q.push(k); }
      }
    }
    if (grp.length >= NOVA.min) out.push(grp);
  }
  return out;
}
export function novaRound(rand) {
  const n = NOVA.size, tw = WEIGHT.reduce((a, b) => a + b, 0);
  const sweet = () => { let x = rand() * tw; for (let i = 0; i < WEIGHT.length; i++) if ((x -= WEIGHT[i]) < 0) return i; return 0; };
  let g = Array.from({ length: n * n }, sweet), total = 0;
  const steps = [];
  for (let c = 0; c < 20; c++) {
    const gs = groups(g); if (!gs.length) break;
    const mult = 1 + c * 0.5;
    const win = gs.reduce((a, grp) => a + NOVA_PAY[g[grp[0]]] * NOVA_GROW[Math.min(12, grp.length)] * mult, 0) * NOVA.scale;
    const burst = gs.flat(), dead = new Set(burst), next = Array(n * n);
    for (let x = 0; x < n; x++) {
      const keep = []; for (let y = n - 1; y >= 0; y--) if (!dead.has(y * n + x)) keep.push(g[y * n + x]);
      for (let y = n - 1, k = 0; y >= 0; y--, k++) next[y * n + x] = k < keep.length ? keep[k] : sweet();
    }
    steps.push({ grid: g, burst, mult, win }); total += win; g = next;
  }
  return { steps, end: g, total: Math.min(total, 500) };
}
export function nova(s, t, { stake }) {
  stake = r2(+stake);
  const st = stakeUp(s, t, 'nova', stake, 'Sugar Nova'); if (!st.ok) return st;
  const seed = int(s, 1, 2147483646), rd = novaRound(seeded(seed)), ret = r2(stake * rd.total);
  finish(s, t, 'nova', stake, ret, 'Sugar Nova win', st.share, rd.steps.length ? `${rd.steps.length} burst${rd.steps.length > 1 ? 's' : ''}` : 'No match');
  return ok('', { nova: { ...rd, stake, ret } });
}
