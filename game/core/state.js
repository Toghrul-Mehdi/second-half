// Shared helpers. post() is the only function allowed to change the balance.
import { CFG, STATUS, CHAIR } from '../config.js';

export const MIN = 60000, HOUR = 3600000, DAY = 86400000, WEEK = 7 * DAY;
// Each story has its own clock: at real time pace.r it was pace.g in the game, and it runs SPEED times faster from there.
export const SPEED = DAY / CFG.clock.dayMs, AWAY = CFG.clock.awayDays * DAY;
export const gameTime = (s, real) => (s?.pace ? s.pace.g + (real - s.pace.r) * SPEED : real);
export const realTime = (s, t) => (s?.pace ? s.pace.r + (t - s.pace.g) / SPEED : t);
export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
export const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + f(x), 0);
export const dayKey = (s, t) => Math.floor((t + s.tz) / DAY);
export const yearOf = (t) => new Date(t).getUTCFullYear();
export function addMonths(t, n = 1) {
  const d = new Date(t), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
}
export const nid = (s) => 'x' + (s.nid++).toString(36);

export function post(s, t, amt, cat, text, merge = false) {
  amt = r2(amt);
  if (!amt) return;
  s.balance = r2(s.balance + amt);
  if (s.balance < 0) throw new Error('balance below zero: ' + cat);
  const side = amt > 0 ? s.totals.in : s.totals.out;
  side[cat] = r2((side[cat] || 0) + Math.abs(amt));
  if (merge) {
    const d = dayKey(s, t - 1);
    const hit = s.ledger.slice(0, 12).find((l) => l.m && l.cat === cat && dayKey(s, l.t - 1) === d);
    if (hit) { hit.amt = r2(hit.amt + amt); hit.t = t; return; }
  }
  s.ledger.unshift({ t, amt, cat, text, ...(merge ? { m: 1 } : {}) });
  if (s.ledger.length > 300) s.ledger.length = 300;
}
// Optional spending: refuses when the money is not there.
export function pay(s, t, amt, cat, text) {
  if (r2(amt) > s.balance) return false;
  post(s, t, -amt, cat, text); return true;
}
// Compulsory bills: whatever cannot be paid becomes unpaid bills (debt).
export function charge(s, t, amt, cat, text, merge) {
  amt = r2(amt);
  const now = Math.min(amt, s.balance);
  post(s, t, -now, cat, text, merge);
  if (amt > now) {
    s.arrears = r2(s.arrears + amt - now);
    if (!merge) note(s, t, 'alert', `You could not pay ${text.toLowerCase()}. The rest was added to your unpaid bills.`);
  }
  return amt <= now;
}
export function note(s, t, icon, text) {
  s.notes.unshift({ t, icon, text });
  s.unseen = Math.min(60, (s.unseen || 0) + 1);
  if (s.notes.length > 60) s.notes.length = 60;
}
export const mood = (s, d) => { s.mental = r2(clamp(s.mental + d)); };
export const npc = (s, id) => s.npcs.find((n) => n.id === id);
export const friends = (s) => s.npcs.filter((n) => !n.ended);
export function level(s, n, d) { n.level = r2(clamp(n.level + d)); }
export function say(s, t, id, text, me = false) {
  const c = (s.chats[id] ||= []);
  c.push({ t, text, ...(me ? { me: 1 } : {}) });
  if (c.length > 40) c.splice(0, c.length - 40);
  if (!me) { const n = npc(s, id) || (s.love.partner?.id === id ? s.love.partner : null); if (n) n.unread = (n.unread || 0) + 1; }
}
export function status(s, worth) {
  if (s.company.owned) return { ...CHAIR, i: STATUS.length };
  let i = 0; STATUS.forEach((x, k) => { if (worth >= x.min) i = k; });
  return { ...STATUS[i], i };
}
export const ok = (msg, data) => ({ ok: true, msg, ...data });
export const no = (msg) => ({ ok: false, msg });
// Marks an amount inside a sentence so the interface can show it in the player's currency.
export const M = (n) => `§${n}§`;
