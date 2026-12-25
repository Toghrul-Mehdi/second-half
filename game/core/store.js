// The only entry points for the interface and the server: newGame(), advance() and dispatch().
import { CFG } from '../config.js';
import { M, HOUR, AWAY, gameTime, realTime, addMonths, dayKey, post, charge, note, mood, friends, r2, clamp, nid, ok, no } from './state.js';
import { int, range } from './rng.js';
import * as bet from '../engines/betting.js';
import * as virt from '../engines/virtual.js';
import * as fin from '../engines/finance.js';
import * as biz from '../engines/business.js';
import * as stk from '../engines/stocks.js';
import * as life from '../engines/life.js';
import * as soc from '../engines/social.js';
import * as ev from '../engines/events.js';
import { ensure, retitle, zero } from '../engines/career.js';
import { CARS } from '../data/catalog.js';

export const VERSION = 1;

export function newGame({ name, currency = 'USD', g = 'm', skin = 2, hairColor = 0, seek = 'any', seed, t, tz = 0 }) {
  const s = {
    init: { name, currency, g, skin, hairColor, seek, seed, t, tz },
    v: VERSION, seed: seed | 0, rng: seed | 0, nid: 1, createdAt: t, simTo: t, pace: { r: t, g: t }, tz: clamp(+tz || 0, -14 * HOUR, 14 * HOUR),
    currency: CFG.currencies[currency] ? currency : 'USD', name: String(name || 'Alex Reyne').trim().slice(0, 24) || 'Alex Reyne',
    balance: 0, mental: 58, credit: 520, arrears: 0, ledger: [], totals: { in: {}, out: {} }, notes: [], unseen: 0, flags: {}, did: {},
    look: { g: g === 'f' ? 'f' : 'm', skin: clamp(skin | 0, 0, 4), hc: clamp(hairColor | 0, 0, 5), hair: g === 'f' ? 58 : 26, style: g === 'f' ? 'long' : 'side', density: 92, max: 100, beard: 0, bstyle: 'clean' },
    limits: { matchPct: 10, virtualPct: 5, daily: 0 }, dayWager: { day: 0, amt: 0 },
    bets: { active: [], history: [], stats: { n: 0, won: 0, staked: 0, returned: 0, oddsSum: 0, best: 0, streak: 0 } },
    virtual: { cards: {}, history: [], wagered: 0, returned: 0, n: 0 },
    home: { rental: 'studio', rent: 450, next: addMonths(t) }, bills: addMonths(t), houseIndex: 1, properties: [], vehicles: [], items: [], gym: null,
    businesses: [], company: { owned: false }, npcs: [], chats: {}, tips: [], lent: [], loans: [], love: { seek, partner: null, pool: [], ex: null },
    events: { pending: [], log: [], cool: {}, queue: [], next: 0 }, ads: { day: 0, n: 0 }, grants: [], ended: null, net: zero(), title: null,
  };
  s.id = 'g' + nid(s) + Math.abs(s.seed).toString(36);
  post(s, t, CFG.startBalance, 'Savings', 'Everything you have left');
  stk.initStocks(s); life.stockLot(s, t);
  s.vehicles.push(life.makeCar(s, t, 10, 17, CARS.slice(0, 9))); s.vehicles[0].paid = life.carValue(s.vehicles[0]);
  for (const k of ['laptop', 'watch', 'tv']) s.items.push({ id: nid(s), kind: k });
  for (const l of [68, 55, 47, 36]) { const n = soc.addFriend(s, t, l + int(s, -5, 5)); if (l === 68) { n.gen = r2(range(s, 0.6, 0.95)); s.chats[n.id].push({ t, text: 'I heard what they did to you. Nobody who knows you believes a word of it. Call me.' }); n.unread = 1; } }
  virt.newCard(s, 'horse'); virt.newCard(s, 'dogs');
  s.events.next = t + 2 * HOUR;
  return s;
}

export function crisis(s, t) {
  const d = fin.totalDebt(s); if (s.ended || d <= CFG.debtCrisis) return;
  s.ended = { t, debt: d, friends: friends(s).sort((a, b) => b.level - a.level).slice(0, 3).map((n) => ({ name: n.name, g: n.g, face: n.face, level: n.level, gen: n.gen, tmp: n.tmp })), partner: s.love.partner?.name || null };
}
// Everything with a kick-off time settles in order of when it finished.
function settle(s, t) {
  const due = [];
  for (const b of s.bets.active) { bet.resolveTestLegs(b.legs, t); const at = bet.decidedAt(b); if (at != null) due.push([at, () => bet.settleBet(s, b, at)]); }
  for (const p of s.tips) if (!p.res) { bet.resolveTestLegs([p.leg], t); if (p.leg.res) { const at = p.leg.settled || p.leg.end; due.push([at, () => soc.settleTip(s, p, at)]); } }
  due.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
}
export function advance(s, t) {
  if (s.ended || t <= s.simTo) return s; ensure(s, life.carValue);
  for (let h = Math.floor(s.simTo / HOUR) * HOUR + HOUR; h <= t; h += HOUR) {
    settle(s, h);
    biz.businessHour(s, h); stk.stocksHour(s);
    if (dayKey(s, h) !== dayKey(s, h - HOUR)) {
      life.lifeDaily(s, h); biz.businessDaily(s, h); stk.stocksDaily(s, h); fin.loansDaily(s, h); soc.socialDaily(s, h);
      mood(s, clamp((life.mindTarget(s, s.love.partner?.love ?? null) - s.mental) * 0.07, -2.5, 2.5));
    }
    ev.eventsHour(s, h); retitle(s, h); crisis(s, h);
    if (s.ended) { s.simTo = h; return s; }
  }
  settle(s, t); retitle(s, t); s.simTo = t; return s;
}

const ACTIONS = {
  bet: bet.placeBet, limits: bet.setLimits, race: virt.race, nova: virt.nova,
  bank: fin.takeBank, shark: fin.takeShark, pawn: fin.pawn, repay: fin.repay, arrears: fin.payArrears,
  bizBuy: biz.buyBusiness, bizExpand: biz.expandBusiness, bizPromo: biz.promoteBusiness, bizSell: biz.sellBusiness, company: biz.buyCompany,
  stockBuy: stk.buyStock, stockSell: stk.sellStock,
  carBuy: life.buyCar, carSell: life.sellCar, carFix: life.fixCar, itemBuy: life.buyItem, itemSell: life.sellItem,
  rent: life.moveRental, homeBuy: life.buyHome, homeLive: life.liveIn, homeLet: life.letOut, homeSell: life.sellHome,
  act: life.activity, gym: life.gym, barber: life.barber,
  chat: soc.chat, hang: soc.hang, giftFriend: soc.giftFriend, askLoan: soc.askLoan, remind: soc.remind, forgive: soc.forgive, tip: soc.shareTip,
  meet: soc.meet, askOut: soc.askOut, date: soc.date, giftLove: soc.giftLove, talk: soc.talk, apologise: soc.apologise, commit: soc.commit, split: (s, t) => soc.split(s, t, false), reconcile: soc.reconcile,
  answer: ev.answer,
  read(s, t, { id, notes, story }) {
    if (notes) s.unseen = 0;
    if (story) s.flags.epilogue = 0;
    const n = s.npcs.find((x) => x.id === id) || (s.love.partner?.id === id ? s.love.partner : null); if (n) n.unread = 0;
    return ok('');
  },
  // After a very long break the story clock is set back, so nobody returns to years of unpaid bills. It can only slow the story down.
  rest(s, t, { shift }) { if (!(Number.isSafeInteger(shift) && shift > 0)) return no('Nothing to skip.'); s.pace.g -= shift; return ok(''); },
  ad(s, t, { proof }) {
    if (!proof) return no('The ad was not confirmed.');
    const d = dayKey(s, realTime(s, t)); if (s.ads.day !== d) s.ads = { day: d, n: 0 };
    if (s.ads.n >= CFG.ad.perDay) return no('You have used today\'s ads.');
    s.ads.n++; post(s, t, CFG.ad.reward, 'Rewarded ads', 'Thank you for watching'); return ok(`${M(CFG.ad.reward)} added.`);
  },
  // Real match results. The server checks each against its own records before accepting the replay.
  results(s, t, { list }) {
    const hit = (l) => { const r = !l.res && l.src === 'api' && (list || []).find((x) => x.f === l.f); if (r) { bet.applyResult(l, r); l.settled = t; } };
    s.bets.active.forEach((b) => b.legs.forEach(hit)); s.tips.forEach((p) => p.res || hit(p.leg)); settle(s, t); return ok('');
  },
  // Money moved by the server between real players. The grant id must exist on the server.
  grant(s, t, { id, amount, text, loan }) {
    if (s.grants.includes(id)) return no('Already applied.');
    s.grants.push(id); if (s.grants.length > 200) s.grants.shift();
    if (amount < 0) charge(s, t, -amount, 'Player loans', text); else post(s, t, amount, 'Player loans', text);
    if (loan) { s.loans = s.loans.filter((l) => l.id !== loan.id); if (loan.out > 0) s.loans.push({ ...loan, kind: 'online', t, missed: 0 }); }
    note(s, t, 'bank', text); return ok(text);
  },
};
export const actionTypes = Object.keys(ACTIONS);

export function dispatch(s, a, t) {
  t = Math.max(t, s.simTo); advance(s, t);
  if (s.ended) return no('This story has ended.'); ensure(s, life.carValue);
  if (!Object.hasOwn(ACTIONS, a?.type)) return no('Unknown action.');
  const res = ACTIONS[a.type](s, t, a); if (res.ok) retitle(s, t); crisis(s, t);
  return res;
}
// How much of a long break to leave out. Stories from before the faster clock continue from where they stood.
export function restNeeded(s, real) {
  if (!s.pace) { s.pace = { r: real, g: s.simTo }; s.flags.imported = 1; }
  return Math.max(0, Math.floor(gameTime(s, real) - s.simTo - AWAY));
}
export const indicators = (s) => ({ finances: fin.finances(s), mind: Math.round(s.mental), friendship: soc.friendship(s), love: Math.round(s.love.partner?.love ?? 0) });
