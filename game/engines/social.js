import { M, r2, post, pay, note, mood, clamp, sum, say, npc, friends, level, nid, HOUR, DAY, WEEK, ok, no } from '../core/state.js';
import { R, int, range, pick, chance } from '../core/rng.js';
import { FIRST, LAST, JOBS } from '../data/catalog.js';
import { totalDebt } from './finance.js';
import { resolveLeg } from './betting.js';

// Traits run from 0 to 1. gen: generosity, rel: reliability, tmp: temper, risk: appetite for risk.
export function person(s, g = pick(s, ['f', 'm'])) {
  const used = new Set([...s.npcs, ...(s.love?.pool || []), s.love?.partner, s.love?.ex].filter(Boolean).map((n) => n.name));
  let name; for (let i = 0; i < 30; i++) { name = `${pick(s, FIRST[g])} ${pick(s, LAST)}`; if (!used.has(name)) break; }
  const [job, pay1] = pick(s, JOBS);
  return {
    id: nid(s), name, g, age: int(s, 24, 41), face: int(s, 1, 1e6), job, income: Math.round(pay1 * range(s, 0.85, 1.25)), cash: Math.round(pay1 * range(s, 0.4, 3.2)),
    gen: r2(R(s)), rel: r2(R(s)), tmp: r2(R(s)), risk: r2(R(s)), unread: 0,
  };
}
const RELS = ['Single', 'In a relationship', 'Married', 'Divorced'];
export function addFriend(s, t, lvl) {
  const n = { ...person(s), level: lvl, status: pick(s, RELS), mem: { helped: 0, refused: 0, kept: 0, broke: 0, tw: 0, tl: 0 }, seen: t, met: t };
  s.npcs.push(n); s.chats[n.id] = []; return n;
}
export function trait(n) {
  const o = [];
  if (n.gen > 0.62) o.push('Generous'); else if (n.gen < 0.3) o.push('Careful with money');
  if (n.rel > 0.62) o.push('Keeps promises'); else if (n.rel < 0.3) o.push('Unreliable');
  if (n.tmp > 0.62) o.push('Hot-tempered'); else if (n.tmp < 0.3) o.push('Easygoing');
  if (n.risk > 0.65) o.push('Loves a gamble');
  return o.length ? o.slice(0, 3) : ['Hard to read'];
}
const wait = (last, hours, t) => Math.max(0, Math.ceil(((last || 0) + hours * HOUR - t) / HOUR));
const soft = (s) => (s.mental < 35 ? 0.6 : 1);
export function endFriend(s, t, n, text) {
  if (n.ended) return;
  say(s, t, n.id, text || 'I think it is better if we stop talking.');
  n.ended = t; n.want = 0; mood(s, -7); note(s, t, 'users', `Your friendship with ${n.name} is over.`);
}

const TALK = {
  hi: ['How are you holding up?', 'Good to hear from you.', 'I was about to write to you.', 'Finally, a message that is not from work.'],
  gen: ['If you need anything, say so.', 'Dinner is on me next time.'], cold: ['Everything got so expensive again.', 'I am counting every coin this month.'],
  hot: ['My boss is driving me up the wall.', 'Do not get me started on the traffic.'], calm: ['I spent the whole evening on the balcony. Perfect.', 'No plans, no problems.'],
  risk: ['Seen any good odds today?', 'I have a feeling about this weekend.'],
};
export function banter(s, n) {
  const k = ['hi']; k.push(n.gen > 0.5 ? 'gen' : 'cold', n.tmp > 0.5 ? 'hot' : 'calm'); if (n.risk > 0.6) k.push('risk');
  return pick(s, TALK[pick(s, k)]);
}
const MINE = { hi: 'Hey, how are you?', work: 'How is work going?', joke: 'You will not believe what happened to me today.' };
export function chat(s, t, { id, topic }) {
  const n = npc(s, id); if (!n || n.ended) return no('They are not answering.');
  const w = wait(n.lastChat, 4, t); if (w) return no(`Give ${n.name.split(' ')[0]} some time. Try again in ${w} h.`);
  n.lastChat = n.seen = t; say(s, t, id, MINE[topic] || MINE.hi, true);
  level(s, n, range(s, 0.8, 2) * soft(s)); mood(s, 0.4);
  say(s, t, id, topic === 'work' ? (n.tmp > 0.5 ? `Being a ${n.job.toLowerCase()} is not for the calm. Long week.` : `Work is fine. ${n.job}s always have something to do.`) : topic === 'joke' ? (n.tmp > 0.7 ? 'I am not in the mood, but go on.' : 'Ha! That could only happen to you.') : banter(s, n));
  n.unread = 0; return ok('');
}
export function hang(s, t, { id }) {
  const n = npc(s, id); if (!n || n.ended) return no('They are not answering.');
  const w = wait(n.lastHang, 44, t); if (w) return no(`You met recently. Try again in ${w} h.`);
  if (!pay(s, t, 25, 'Entertainment', `Out with ${n.name}`)) return no('Not enough money.');
  n.lastHang = n.seen = t; level(s, n, range(s, 3, 6) * soft(s)); mood(s, 2.5); return ok(`A good evening with ${n.name.split(' ')[0]}.`);
}
export function giftFriend(s, t, { id }) {
  const n = npc(s, id); if (!n || n.ended) return no('They are not answering.');
  const w = wait(n.lastGift, 168, t); if (w) return no('One present a week is enough.');
  if (!pay(s, t, 50, 'Gifts', `Present for ${n.name}`)) return no('Not enough money.');
  n.lastGift = n.seen = t; level(s, n, 5); say(s, t, id, 'You did not have to do that. Thank you!'); return ok('Present sent.');
}
// ---- Borrowing from friends ----
export const friendMax = (n) => Math.floor(n.cash * (0.2 + 0.4 * n.gen) / 10) * 10;
export function askLoan(s, t, { id, amt, weeks }) {
  const n = npc(s, id); amt = r2(+amt); weeks = +weeks;
  if (!n || n.ended) return no('They are not answering.');
  if (!(amt >= 20) || ![2, 4, 8].includes(weeks)) return no('Enter an amount and a deadline.');
  const w = wait(n.lastAsk, 72, t); if (w) return no(`You asked recently. Try again in ${w} h.`);
  if (s.loans.some((l) => l.npc === id)) return no(`You still owe ${n.name.split(' ')[0]}.`);
  n.lastAsk = t; say(s, t, id, `Could you lend me ${M(amt)}? I will pay it back in ${weeks} weeks.`, true);
  const will = n.level / 100 + n.gen * 0.35 + n.mem.kept * 0.08 + n.mem.helped * 0.06 - n.mem.broke * 0.25 - n.mem.refused * 0.07 - s.loans.filter((l) => l.kind === 'friend').length * 0.08;
  if (amt > friendMax(n)) { say(s, t, id, 'I do not have that much to spare. Sorry.'); level(s, n, -1); return ok(`${n.name.split(' ')[0]} cannot lend that much.`, { refused: true }); }
  if (will < 0.62 + range(s, -0.12, 0.12)) { say(s, t, id, n.level < 40 ? 'We are not that close. I would rather not.' : 'I am not comfortable lending money right now.'); level(s, n, -2); mood(s, -1); return ok(`${n.name.split(' ')[0]} said no.`, { refused: true }); }
  n.cash -= amt; s.loans.push({ id: nid(s), kind: 'friend', npc: id, who: n.name, amt, out: amt, next: t + weeks * WEEK, t, missed: 0 });
  post(s, t, amt, 'Loans', `Borrowed from ${n.name}`); say(s, t, id, `Sent. ${weeks} weeks, all right? Do not let me down.`);
  return ok(`${n.name.split(' ')[0]} lent you the money.`);
}
export function lendTo(s, t, n, amt, weeks) { n.mem.helped++; n.cash += amt; s.lent.push({ id: nid(s), npc: n.id, amt, due: t + weeks * WEEK, late: 0, st: 'open' }); }
export function remind(s, t, { id }) {
  const l = s.lent.find((x) => x.id === id && x.st === 'open'), n = l && npc(s, l.npc); if (!n) return no('That is settled.');
  const w = wait(l.asked, 48, t); if (w) return no(`You asked recently. Try again in ${w} h.`);
  l.asked = t; say(s, t, n.id, 'About the money I lent you...', true); level(s, n, -1 - n.tmp * 3);
  if (n.cash >= l.amt && chance(s, 0.25 + n.rel * 0.6)) { returned(s, t, l, n); return ok(`${n.name.split(' ')[0]} paid you back.`); }
  say(s, t, n.id, n.rel > 0.5 ? 'I have not forgotten. I need a little longer.' : 'Seriously? I said I would pay.'); return ok('They need more time.');
}
export function forgive(s, t, { id }) {
  const l = s.lent.find((x) => x.id === id && x.st === 'open'), n = l && npc(s, l.npc); if (!n) return no('That is settled.');
  l.st = 'gift'; if (!n.ended) { level(s, n, 9); say(s, t, n.id, 'I do not know what to say. Thank you.'); } return ok('Debt forgiven.');
}
function returned(s, t, l, n) { l.st = 'paid'; n.cash -= l.amt; post(s, t, l.amt, 'Loans', `${n.name} paid you back`); if (!n.ended) { say(s, t, n.id, 'Here is what I owed you. Thanks again.'); level(s, n, 2); } }

// ---- Betting tips ----
export function shareTip(s, t, { id, leg, pct }) {
  const n = npc(s, id); pct = +pct;
  if (!n || n.ended) return no('They are not answering.');
  if (!n.want) return no(`${n.name.split(' ')[0]} is not asking for tips right now.`);
  if (![0, 10, 20, 30].includes(pct)) return no('Choose a share.');
  const l = leg && resolveLeg(leg); if (!l || l.start <= t) return no('Pick a match that has not started.');
  const stake = Math.max(10, Math.round(n.cash * (0.04 + 0.12 * n.risk) / 10) * 10);
  n.want = 0; n.seen = t; if (pct > 20) level(s, n, -1);
  s.tips.unshift({ id: nid(s), npc: id, leg: { ...l }, stake, pct, t }); if (s.tips.length > 40) s.tips.length = 40;
  say(s, t, id, `${l.outright ? l.title : `${l.home} against ${l.away}`}: go with ${l.label}. ${pct ? `${pct}% of the winnings for me.` : 'This one is free.'}`, true);
  say(s, t, id, `I am putting ${M(stake)} on it.`); return ok('Tip shared.');
}
export function settleTip(s, tip, at) {
  tip.res = tip.leg.res; const n = npc(s, tip.npc); if (!n || tip.res === 'void') return;
  if (tip.res === 'won') {
    const win = r2(tip.stake * (tip.leg.odds - 1)), cut = r2(win * tip.pct / 100);
    n.mem.tw++; n.cash += win - cut; if (cut) post(s, at, cut, 'Tips', `Share from ${n.name}`); tip.cut = cut;
    if (!n.ended) { level(s, n, 5); say(s, at, n.id, cut ? `It came in! ${M(cut)} is yours, as agreed.` : 'It came in! You are a legend.'); }
    return;
  }
  n.mem.tl++; n.cash = Math.max(0, n.cash - tip.stake); if (n.ended) return;
  level(s, n, -(3 + n.tmp * 9 + n.mem.tl * 1.5)); mood(s, -1);
  if (n.level < 18 && chance(s, 0.3 + n.tmp * 0.6)) endFriend(s, at, n, `I lost ${M(tip.stake)} because of you. We are done.`);
  else say(s, at, n.id, n.tmp > 0.55 ? `So much for your tip. That was ${M(tip.stake)} gone.` : 'It did not come in. That is how it goes.');
}

// ---- Love ----
export const DATES = [['walk', 'Walk and coffee', 12, 4], ['dinner', 'Dinner out', 70, 7], ['away', 'Night away', 320, 14]];
export const GIFTS = [['flowers', 'Flowers', 20, 3], ['book', 'Something thoughtful', 60, 5], ['jewel', 'Jewellery', 600, 11]];
const first = (n) => n.name.split(' ')[0];
export function meet(s, t) {
  const w = wait(s.did.meet, 20, t); if (w) return no(`Try again in ${w} h.`);
  if (s.love.pool.length >= 4) return no('Talk to the people you already met first.');
  if (!pay(s, t, 20, 'Entertainment', 'An evening out')) return no('Not enough money.');
  s.did.meet = t; const g = s.love.seek === 'any' ? undefined : s.love.seek;
  const p = { ...person(s, g), fit: r2(range(s, 0.15, 1)), at: t }; s.love.pool.push(p); return ok(`You met ${p.name}.`);
}
export function askOut(s, t, { id }) {
  const p = s.love.pool.find((x) => x.id === id); if (!p) return no('They have moved on.');
  if (s.love.partner) return no(`You are with ${first(s.love.partner)}.`);
  s.love.pool = s.love.pool.filter((x) => x !== p);
  if (!chance(s, clamp(0.28 + p.fit * 0.4 + (s.mental - 50) / 250 + s.look.density / 1000, 0.1, 0.95))) { mood(s, -2); return ok(`${first(p)} is flattered, but not interested.`); }
  s.love.partner = { ...p, love: r2(32 + p.fit * 18), stage: 'dating', since: t, care: t, upset: 0 }; s.love.pool = []; s.chats[p.id] = [];
  mood(s, 7); say(s, t, p.id, 'I had a lovely time. When do I see you again?'); return ok(`${first(p)} said yes.`);
}
const warm = (s, p, d) => { p.love = r2(clamp(p.love + d * (0.65 + p.fit * 0.6) * soft(s))); };
export function date(s, t, { kind }) {
  const p = s.love.partner, d = DATES.find((x) => x[0] === kind); if (!p || !d) return no('You are not seeing anyone.');
  const w = wait(p.lastDate, 20, t); if (w) return no(`You just saw each other. Try again in ${w} h.`);
  if (!pay(s, t, d[2], 'Dating', `${d[1]} with ${first(p)}`)) return no('Not enough money.');
  p.lastDate = p.care = t; warm(s, p, p.upset ? d[3] * 0.4 : d[3]); mood(s, 2 + d[3] / 4); return ok(p.upset ? `It helps, but ${first(p)} is still upset.` : 'You both had a good time.');
}
export function giftLove(s, t, { kind }) {
  const p = s.love.partner, d = GIFTS.find((x) => x[0] === kind); if (!p || !d) return no('You are not seeing anyone.');
  const w = wait(p.lastGift, 72, t); if (w) return no(`Too many presents lose their charm. Try again in ${w} h.`);
  if (!pay(s, t, d[2], 'Gifts', `${d[1]} for ${first(p)}`)) return no('Not enough money.');
  p.lastGift = p.care = t; warm(s, p, kind === 'jewel' && p.gen < 0.3 ? 5 : d[3]); return ok(kind === 'jewel' && p.gen < 0.3 ? `${first(p)} likes it, but worries what it cost.` : `${first(p)} loves it.`);
}
export function talk(s, t) {
  const p = s.love.partner; if (!p) return no('You are not seeing anyone.');
  const w = wait(p.lastTalk, 6, t); if (w) return no(`Try again in ${w} h.`);
  p.lastTalk = p.care = t; say(s, t, p.id, 'How was your day?', true); warm(s, p, p.upset ? 0.4 : 1.6); mood(s, 0.8);
  say(s, t, p.id, p.upset ? 'I am still thinking about our argument.' : pick(s, ['Better now that you asked.', 'Long. Tell me something nice.', 'I saw something that reminded me of you.'])); p.unread = 0; return ok('');
}
export function apologise(s, t) {
  const p = s.love.partner; if (!p?.upset) return no('There is nothing to apologise for.');
  const w = wait(p.lastSorry, 20, t); if (w) return no(`Give it time. Try again in ${w} h.`);
  p.lastSorry = p.care = t;
  if (chance(s, 0.75 - p.tmp * 0.35 + p.love / 400)) { p.upset = 0; warm(s, p, 5); mood(s, 4); say(s, t, p.id, 'All right. Come here.'); return ok('You made up.'); }
  say(s, t, p.id, 'Words are easy. I need more time.'); return ok(`${first(p)} is not ready yet.`);
}
export function commit(s, t) {
  const p = s.love.partner; if (!p || p.stage === 'committed') return no('Nothing to ask.');
  if (p.love < 75 || t - p.since < 21 * DAY) return no('It is too soon. You need love of 75 and three weeks together.');
  p.stage = 'committed'; p.love = clamp(p.love + 10); mood(s, 12); note(s, t, 'heart', `You and ${first(p)} are building a life together.`); return ok(`${first(p)} said yes!`);
}
export function split(s, t, theirs) {
  const p = s.love.partner; if (!p) return no('You are not seeing anyone.');
  s.love.partner = null; s.love.ex = { ...p, left: t, theirs: theirs ? 1 : 0 }; mood(s, theirs ? -(10 + p.love / 8 + (p.stage === 'committed' ? 8 : 0)) : -6);
  note(s, t, 'heart', theirs ? `${first(p)} ended the relationship.` : `You ended things with ${first(p)}.`); return ok('It is over.');
}
export function reconcile(s, t) {
  const x = s.love.ex; if (!x || s.love.partner) return no('That door is closed.');
  if (t - x.left > 45 * DAY) return no(`${first(x)} has moved on.`);
  const w = wait(x.tried, 72, t); if (w) return no(`Try again in ${w} h.`);
  x.tried = t;
  if (!chance(s, 0.2 + x.fit * 0.35 - x.tmp * 0.15 + s.mental / 500)) { mood(s, -3); return ok(`${first(x)} does not want to try again. Not now.`); }
  const { left, theirs, tried, ...p } = x; s.love.partner = { ...p, love: 38, stage: 'dating', since: t, care: t, upset: 0 }; s.love.ex = null; mood(s, 9); return ok(`You and ${first(p)} are giving it another chance.`);
}

export function socialDaily(s, t) {
  for (const n of friends(s)) {
    n.cash = Math.max(0, Math.round(n.cash + n.income / 30 * range(s, -0.35, 0.65)));
    const gap = (t - n.seen) / DAY; if (gap > 5) level(s, n, -(s.mental < 35 ? 0.8 : 0.45));
    if (n.level <= 4) { endFriend(s, t, n, 'We have drifted apart. Take care of yourself.'); continue; }
    if (chance(s, 0.07)) say(s, t, n.id, banter(s, n));
    if (chance(s, 0.004)) { const st = pick(s, RELS.filter((x) => x !== n.status)); n.status = st; say(s, t, n.id, st === 'Married' ? 'We did it. We got married!' : st === 'Single' || st === 'Divorced' ? 'It did not work out. I am on my own again.' : 'I met someone. It feels serious.'); }
    const b = s.bets.stats;
    if (!n.want && n.risk > 0.35 && b.n >= 5 && b.returned > b.staked && n.mem.tl <= n.mem.tw + 1 && chance(s, 0.14)) { n.want = 1; say(s, t, n.id, 'You have been winning lately. Got a tip for me?'); }
  }
  for (const l of s.lent) {
    if (l.st !== 'open' || t < l.due) continue;
    const n = npc(s, l.npc);
    if (n.cash >= l.amt && chance(s, 0.3 + n.rel * 0.7)) { returned(s, t, l, n); continue; }
    l.late++; l.due = t + WEEK;
    if (l.late >= 4 && n.rel < 0.4) { l.st = 'lost'; mood(s, -4); note(s, t, 'alert', `${n.name} is not going to pay back the ${M(l.amt)} you lent.`); level(s, n, -10); } else if (!n.ended) say(s, t, n.id, 'I cannot pay you back yet. Give me one more week.');
  }
  s.lent = s.lent.filter((l) => l.st === 'open' || t - l.due < 60 * DAY);
  s.love.pool = s.love.pool.filter((p) => t - p.at < WEEK);
  const p = s.love.partner; if (!p) return;
  p.love = clamp(p.love - 0.8 - ((t - p.care) / DAY > 3 ? 1.5 : 0) - (p.upset ? 1.4 : 0) - (totalDebt(s) > 20000 ? 0.4 : 0) - (s.mental < 30 ? 0.4 : 0));
  if (p.stage === 'committed') post(s, t, Math.round(p.income / 30 * 0.08), 'Household', `${first(p)}'s share of costs`, true);
  if (!p.upset && chance(s, 0.02 + p.tmp * 0.04)) { p.upset = 1; mood(s, -3); p.love = clamp(p.love - 4); say(s, t, p.id, pick(s, ['You were not listening to me at all yesterday.', 'You cancelled on me again. That hurt.', 'We need to talk about how you spoke to me.'])); }
  p.love = r2(p.love); if (p.love <= 8) split(s, t, true);
}
export const friendship = (s) => { const f = friends(s); return f.length ? Math.round(sum(f, (n) => n.level) / f.length) : 0; };
