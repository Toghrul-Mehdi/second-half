// The status title. It names the activity with the highest cumulative NET earnings, on a realised basis:
// an asset's cost is set against its price when it leaves, running profit and costs count as they happen.
import { r2, sum, note } from '../core/state.js';
import { BUSINESSES } from '../data/catalog.js';
import { CFG } from '../config.js';

// The four titles are fixed names and are not translated.
export const TITLES = { cars: ['Alverçi', 'Car trading'], bets: ['Qumarbaz', 'Betting'], stocks: ['Uzaqgörən', 'Stock market'], biz: ['CEO', 'Business ownership'] };
export const zero = () => ({ cars: 0, bets: 0, stocks: 0, biz: 0 });
export const priceOf = (b) => (b.type === 'company' ? CFG.company : BUSINESSES.find((x) => x.id === b.type)).price;
const book = (b) => r2(priceOf(b) * (1 + 0.45 * (b.level - 1)));
// Stories from before titles existed: rebuilt from the lifetime totals per category. Cars bought back then count from today's value.
export function ensure(s, carValue) {
  if (s.net) return;
  const I = (c) => s.totals.in[c] || 0, O = (c) => s.totals.out[c] || 0, all = s.company.owned ? [s.company, ...s.businesses] : s.businesses;
  all.forEach((b) => { b.paid ??= book(b); }); s.vehicles.forEach((v) => { v.paid ??= carValue(v); });
  s.net = {
    cars: 0,
    bets: r2(I('Betting') - O('Betting') + sum(s.bets.active, (b) => b.stake) + I('Virtual games') - O('Virtual games')),
    stocks: r2(I('Stocks') - O('Stocks') + sum(Object.values(s.stocks.holdings), (h) => h.cost)),
    biz: r2(I('Business income') - O('Business costs') + I('Business sales') - O('Business purchases') + sum(all, (b) => b.paid)),
  };
  s.title = null;
}
export function earn(s, k, amt) { if (s.net) s.net[k] = r2(s.net[k] + amt); }
// The leader must be in profit. On an exact tie the current title stays. Without any profit there is no title yet.
export function retitle(s, t) {
  const best = Math.max(...Object.values(s.net)), was = s.title; if (best <= 0) { s.title = null; return; }
  if (was && s.net[was] === best) return;
  s.title = Object.keys(s.net).find((k) => s.net[k] === best);
  if (s.title !== was && !(s.titled ||= {})[s.title]) { s.titled[s.title] = 1; note(s, t, 'crown', `People now call you ${TITLES[s.title][0]}.`); }
}
