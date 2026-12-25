import { CFG } from '../config.js';
import { M, r2, sum, post, pay, note, mood, clamp, DAY, addMonths, nid, npc, level, say, ok, no } from '../core/state.js';
import { chance, R } from '../core/rng.js';
import { valuation, netYear } from './business.js';
import { carValue, itemValue } from './life.js';
import { ITEMS } from '../data/catalog.js';
import { endFriend } from './social.js';
import { earn } from './career.js';

export const totalDebt = (s) => r2(sum(s.loans, (l) => l.out) + s.arrears);
export function assets(s) {
  const a = {
    cash: s.balance,
    bets: sum(s.bets.active, (b) => b.stake),
    property: sum(s.properties, (p) => p.value),
    vehicles: sum(s.vehicles, carValue),
    items: sum(s.items, itemValue),
    business: sum(s.businesses, valuation) + (s.company.owned ? valuation(s.company) : 0),
    stocks: sum(Object.entries(s.stocks.holdings), ([k, h]) => h.n * s.stocks.list.find((x) => x.sym === k).p),
    lent: sum(s.lent.filter((l) => l.st === 'open'), (l) => l.amt),
  };
  a.total = r2(sum(Object.values(a)));
  return a;
}
export const netWorth = (s) => r2(assets(s).total - totalDebt(s));

// ---- Bank ----
export const TERMS = [3, 6, 12, 24];
export const bankRate = (s) => Math.round(clamp(0.24 - (s.credit - 300) / 550 * 0.17, 0.07, 0.24) * 1000) / 1000;
export function bankLimit(s) {
  if (s.credit < 420) return 0;
  const income = Math.max(0, sum(s.businesses, netYear) + (s.company.owned ? netYear(s.company) : 0));
  const base = 1500 + (s.credit - 420) * 12 + Math.max(0, netWorth(s)) * 0.25 + income * 0.4;
  const have = sum(s.loans.filter((l) => l.kind === 'bank'), (l) => l.out);
  return Math.max(0, Math.floor(Math.min(base - have, CFG.debtWarning - totalDebt(s)) / 100) * 100);
}
export const instalment = (amt, rate, n) => { const i = rate / 12; return r2(amt * i / (1 - (1 + i) ** -n)); };
export function takeBank(s, t, { amt, months }) {
  amt = r2(+amt); months = +months;
  if (!TERMS.includes(months)) return no('Choose a loan length.');
  if (!(amt >= 200)) return no('The smallest bank loan is ' + M(200) + '.');
  if (amt > bankLimit(s)) return no('The bank will not lend that much to you right now.');
  const rate = bankRate(s), inst = instalment(amt, rate, months);
  s.loans.push({ id: nid(s), kind: 'bank', who: 'Crescent Bank', amt, out: r2(inst * months), inst, rate, next: addMonths(t), t, missed: 0 });
  post(s, t, amt, 'Loans', 'Bank loan paid out');
  return ok('Loan approved.');
}

// ---- Loan shark ----
export const sharkLimit = (s) => Math.max(0, Math.floor((Math.min(3000 + Math.max(0, netWorth(s)) * 0.2, 20000, CFG.debtWarning - totalDebt(s)) - sum(s.loans.filter((l) => l.kind === 'shark'), (l) => l.amt)) / 100) * 100);
export const sharkOwed = (amt, weeks) => r2(amt * (1 + CFG.shark.weekly) ** weeks);
export function takeShark(s, t, { amt, weeks }) {
  amt = r2(+amt); weeks = +weeks;
  if (![1, 2, 4].includes(weeks)) return no('Choose a deadline.');
  if (!(amt >= 100)) return no('He does not get out of bed for less than ' + M(100) + '.');
  if (amt > sharkLimit(s)) return no('He will not go that high with you.');
  s.loans.push({ id: nid(s), kind: 'shark', who: 'Mr. Grell', amt, out: sharkOwed(amt, weeks), next: t + weeks * 7 * DAY, t, missed: 0 });
  post(s, t, amt, 'Loans', 'Cash from Mr. Grell'); mood(s, -4);
  return ok('Mr. Grell counts out the notes.');
}

// ---- Pawnshop ----
export const itemName = (it) => ITEMS.find((x) => x.id === it.kind).name;
export const pawnOffer = (it) => r2(itemValue(it) * CFG.pawn.ltv);
export function pawn(s, t, { id }) {
  const it = s.items.find((x) => x.id === id); if (!it) return no('You do not own that.');
  if (it.pawned) return no('That is already pledged.');
  const amt = pawnOffer(it);
  const l = { id: nid(s), kind: 'pawn', who: 'Brass Lion Pawnshop', amt, out: r2(amt * (1 + CFG.pawn.fee)), next: t + CFG.pawn.days * DAY, t, missed: 0, item: id };
  it.pawned = l.id; s.loans.push(l);
  post(s, t, amt, 'Loans', `Pledged: ${itemName(it)}`);
  return ok(`You pledged the ${itemName(it).toLowerCase()}.`);
}

export function repay(s, t, { id, amt }) {
  const l = s.loans.find((x) => x.id === id); if (!l) return no('That debt is already closed.');
  if (l.kind === 'online') return no('Repay this one from the Online screen.');
  amt = r2(Math.min(+amt || 0, l.out)); if (!(amt > 0)) return no('Enter an amount.');
  if (!pay(s, t, amt, 'Loans', `Repaid: ${l.who}`)) return no('Not enough money.');
  l.out = r2(l.out - amt); if (l.out <= 0) close(s, t, l);
  return ok('Payment made.');
}
export function payArrears(s, t) {
  const a = Math.min(s.arrears, s.balance); if (a <= 0) return no('Nothing to pay with.');
  pay(s, t, a, 'Bills', 'Unpaid bills settled'); s.arrears = r2(s.arrears - a); return ok('Bills paid.');
}
function close(s, t, l) {
  s.loans = s.loans.filter((x) => x !== l);
  if (l.kind === 'bank') s.credit = clamp(s.credit + (l.missed ? 8 : 25), 300, 850);
  if (l.kind === 'pawn') { const it = s.items.find((x) => x.id === l.item); if (it) delete it.pawned; }
  if (l.kind === 'friend') {
    const n = npc(s, l.npc);
    if (n && !n.ended) { level(s, n, l.missed ? 2 : 7); n.mem.kept++; say(s, t, n.id, l.missed ? 'Got it. Took a while, but thanks.' : 'You kept your word. That means a lot.'); }
  }
  note(s, t, 'bank', `Debt to ${l.who} cleared.`); mood(s, 2);
}

// Runs once a day.
export function loansDaily(s, t) {
  if (s.arrears > 0) {
    s.arrears = r2(s.arrears * (1 + CFG.arrearsWeekly / 7));
    if (s.balance > s.arrears * 1.5) payArrears(s, t);
  }
  for (const l of s.loans.slice()) {
    if (l.kind === 'shark' && l.missed) l.out = r2(l.out * (1 + CFG.shark.daily));
    if (t < l.next || l.kind === 'online') continue;
    if (l.kind === 'bank') bankDue(s, t, l);
    else if (pay(s, t, l.out, 'Loans', `Repaid: ${l.who}`)) { l.out = 0; close(s, t, l); }
    else if (l.kind === 'pawn') pawnLost(s, t, l);
    else if (l.kind === 'friend') friendMissed(s, t, l);
    else sharkMissed(s, t, l);
  }
}
function bankDue(s, t, l) {
  const due = Math.min(l.inst, l.out);
  l.next = addMonths(l.next);
  if (pay(s, t, due, 'Loans', 'Bank instalment')) {
    l.out = r2(l.out - due); s.credit = clamp(s.credit + 6, 300, 850); if (l.out <= 0) close(s, t, l); return;
  }
  l.missed++; l.out = r2(l.out + l.inst * 0.05); s.credit = clamp(s.credit - 35, 300, 850); mood(s, -5);
  if (l.missed === 3) { l.out = r2(l.out * 1.1); note(s, t, 'alert', 'The bank passed your loan to a collections agency. 10% was added.'); } else note(s, t, 'alert', 'You missed a bank instalment. A 5% late fee was added.');
}
function pawnLost(s, t, l) {
  const it = s.items.find((x) => x.id === l.item);
  s.items = s.items.filter((x) => x.id !== l.item); s.loans = s.loans.filter((x) => x !== l); mood(s, -4);
  note(s, t, 'alert', `The Brass Lion kept your ${it ? itemName(it).toLowerCase() : 'item'}. The debt is closed.`);
}
function friendMissed(s, t, l) {
  const n = npc(s, l.npc); l.missed++; l.next = t + 7 * DAY; mood(s, -3);
  if (!n || n.ended) return;
  n.mem.broke++; level(s, n, -12 - n.tmp * 10);
  if (n.level < 12 && l.missed > 1) endFriend(s, t, n, 'You still owe me. Do not call again.');
  else say(s, t, n.id, 'You promised to pay me back by now. Can we sort this out this week?');
}
function sharkMissed(s, t, l) {
  l.missed++; l.out = r2(l.out * (1 + CFG.shark.penalty)); l.next = t + 7 * DAY; mood(s, -9);
  const free = s.items.filter((x) => !x.pawned);
  if (l.missed < 2 || !(free.length || s.vehicles.length)) { note(s, t, 'alert', 'You missed Mr. Grell\'s deadline. 15% was added, and it now grows every day.'); return; }
  const car = s.vehicles.length && (!free.length || chance(s, 0.35));
  const x = car ? s.vehicles[0] : free[Math.floor(R(s) * free.length)], v = car ? carValue(x) : itemValue(x);
  if (car) { s.vehicles.shift(); earn(s, 'cars', v * 0.6 - (x.paid ?? v)); } else s.items = s.items.filter((i) => i !== x);
  l.out = r2(Math.max(0, l.out - v * 0.6));
  note(s, t, 'alert', `Mr. Grell's men took your ${car ? `${x.make} ${x.model}` : itemName(x).toLowerCase()} as part payment.`);
  if (!l.out) close(s, t, l);
}
export function finances(s) {
  const nw = netWorth(s), d = totalDebt(s);
  const base = nw > 100 ? 20 * Math.log10(nw / 100) : 0;
  return Math.round(clamp(base - Math.min(45, d / Math.max(500, assets(s).total) * 45)));
}
