import { CFG } from '../config.js';
import { r2, post, charge, pay, note, clamp, nid, ok, no, mood, WEEK } from '../core/state.js';
import { normal, pick } from '../core/rng.js';
import { BUSINESSES, BIZ_NAMES } from '../data/catalog.js';
import { netWorth } from './finance.js';
import { earn } from './career.js';

export const typeOf = (b) => (b.type === 'company' ? CFG.company : BUSINESSES.find((x) => x.id === b.type));
const scale = (b) => 1 + 0.35 * (b.level - 1);
// Yearly figures at the current health. Operating costs follow revenue by 80%; salaries are fixed.
export function figures(b, boost = 1) {
  const c = typeOf(b), k = scale(b), revenue = c.revenue * k * b.health * boost;
  const opex = c.opex * k * (1 + (b.health - 1) * 0.8), salaries = c.salaries * k;
  return { revenue, opex, salaries, net: revenue - opex - salaries };
}
export const netYear = (b) => figures(b).net;
export const valuation = (b) => r2(typeOf(b).price * (1 + 0.4 * (b.level - 1)) * (0.5 + 0.5 * b.health));
export const boostOf = (s) => (s.businesses.some((b) => b.type === 'holding') ? 1.05 : 1);
export const allBiz = (s) => (s.company.owned ? [s.company, ...s.businesses] : s.businesses);
export function dailyTotals(s) {
  const o = { revenue: 0, costs: 0 };
  for (const b of allBiz(s)) { const f = figures(b, boostOf(s)); o.revenue += f.revenue / 365; o.costs += (f.opex + f.salaries) / 365; }
  return { ...o, net: o.revenue - o.costs };
}
export function businessHour(s, t) {
  if (!allBiz(s).length) return;
  const d = dailyTotals(s);
  post(s, t, d.revenue / 24, 'Business income', 'Business revenue', true);
  charge(s, t, d.costs / 24, 'Business costs', 'Business costs and salaries', true); earn(s, 'biz', r2(d.revenue / 24) - r2(d.costs / 24));
}
export function businessDaily(s, t) {
  for (const b of allBiz(s)) {
    const was = b.health;
    b.health = clamp(b.health + (1 - b.health) * 0.03 + normal(s) * 0.025, 0.6, 1.3);
    if (b.health < 0.8 && was >= 0.8) note(s, t, 'biz', `${b.name} is struggling. Revenue is well below normal.`);
  }
}
export function buyBusiness(s, t, { biz: type }) {
  const c = BUSINESSES.find((x) => x.id === type); if (!c) return no('That business is not for sale.');
  if (s.businesses.length >= 40) return no('You cannot manage more than 40 businesses.');
  if (type === 'holding' && s.businesses.length < 5) return no('A holding company needs five other businesses first.');
  if (!pay(s, t, c.price, 'Business purchases', `Bought: ${c.name}`)) return no('Not enough money.');
  s.businesses.push({ id: nid(s), type, name: `${pick(s, BIZ_NAMES)} ${c.name}`, level: 1, health: 1, t, paid: c.price });
  mood(s, 4);
  return ok(`${c.name} is yours.`);
}
export const findBiz = (s, id) => (id === 'company' && s.company.owned ? s.company : s.businesses.find((b) => b.id === id));
export const expandCost = (b) => r2(typeOf(b).price * 0.45);
export function expandBusiness(s, t, { id }) {
  const b = findBiz(s, id); if (!b) return no('You do not own that business.');
  if (b.level >= 5) return no('It cannot grow any further.');
  if (!pay(s, t, expandCost(b), 'Business purchases', `Expanded: ${b.name}`)) return no('Not enough money.');
  b.paid = r2(b.paid + expandCost(b)); b.level++; return ok(`${b.name} grew to level ${b.level}.`);
}
export const promoCost = (b) => r2(typeOf(b).revenue * scale(b) * 0.004);
export function promoteBusiness(s, t, { id }) {
  const b = findBiz(s, id); if (!b) return no('You do not own that business.');
  if (t - (b.promo || 0) < WEEK) return no('You already ran a campaign this week.');
  if (!pay(s, t, promoCost(b), 'Business costs', `Campaign: ${b.name}`)) return no('Not enough money.');
  earn(s, 'biz', -promoCost(b)); b.promo = t; b.health = clamp(b.health + 0.08, 0.6, 1.3); return ok('The campaign is running.');
}
export function sellBusiness(s, t, { id }) {
  const b = s.businesses.find((x) => x.id === id); if (!b) return no('You cannot sell that.');
  if (b.type !== 'holding' && s.businesses.some((x) => x.type === 'holding') && s.businesses.length <= 6) return no('Your holding company needs at least five businesses under it.');
  s.businesses = s.businesses.filter((x) => x !== b);
  const got = r2(valuation(b) * 0.92); post(s, t, got, 'Business sales', `Sold: ${b.name}`); earn(s, 'biz', got - (b.paid ?? got));
  return ok(`${b.name} was sold.`);
}
export function buyCompany(s, t) {
  const c = CFG.company; if (s.company.owned) return no('You already own it.');
  if (!pay(s, t, c.price, 'Business purchases', `Bought: ${c.name}`)) return no('Not enough money.');
  s.company = { owned: true, id: 'company', type: 'company', name: c.name, level: 1, health: 1, t, paid: c.price };
  if (!s.limits.daily) s.limits.daily = 1000;
  mood(s, 40); note(s, t, 'crown', `${c.name} belongs to you. Your name has been cleared.`);
  s.flags.epilogue = 1;
  return ok(`${c.name} is yours.`);
}
export const goalProgress = (s) => (s.company.owned ? 1 : clamp(netWorth(s) / CFG.company.price, 0, 1));
