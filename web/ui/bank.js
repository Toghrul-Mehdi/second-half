import { app, FN, esc, money, signed, tone, btn, card, head, fn, go, doing, tabs, stat, item, sheet, closeSheet, date, when, field, choice, val, meter, empty } from './kit.js';
import { icon } from './art.js';
import { net } from '../net.js';
import { totalDebt, bankLimit, bankRate, instalment, sharkLimit, sharkOwed, TERMS, itemName, pawnOffer } from '../game/engines/finance.js';
import { itemValue } from '../game/engines/life.js';
import { ITEMS } from '../game/data/catalog.js';
import { dayKey, realTime } from '../game/core/state.js';
import { CFG } from '../game/config.js';

const TABS = [['bank', 'Overview'], ['bank/loan', 'Bank loan'], ['bank/shark', 'Loan shark'], ['bank/pawn', 'Pawnshop'], ['bank/ledger', 'Activity']];
export function bankScreen(s, t) { const [, sub] = app.route.split('/'); return tabs(TABS, sub ? 'bank/' + sub : 'bank') + ({ loan, shark, pawn, ledger }[sub] || overview)(s, t); }

function overview(s, t) {
  const d = totalDebt(s), used = s.ads.day === dayKey(s, realTime(s, t)) ? s.ads.n : 0, open = s.lent.filter((l) => l.st === 'open');
  const why = { bank: (l) => `${(l.rate * 100).toFixed(1)}% a year · ${money(Math.min(l.inst, l.out))} due ${date(l.next)}`, friend: (l) => `No interest · due ${date(l.next)}`, shark: (l) => `${l.missed ? 'Overdue, growing 2% a day' : 'Fixed sum'} · due ${date(l.next)}`, pawn: (l) => `Pledged item is lost after ${date(l.next)}`, online: (l) => `Player loan · due ${date(l.next)}` };
  return `<div class="big"><span>Balance</span><b class="num">${money(s.balance)}</b></div>${card(`<div class="row"><span>Total debt</span><b class="num ${d ? 'neg' : ''}">${money(d)}</b></div>${meter(d / CFG.debtCrisis * 100, d > CFG.debtWarning ? 'low' : 'debt')}<small class="${d > CFG.debtWarning ? 'neg' : 'muted'}">${d > CFG.debtWarning ? `You are close to breaking point. Above ${money(CFG.debtCrisis)} this story ends.` : `Above ${money(CFG.debtCrisis)} of debt, this story ends.`}</small><div class="stats">${stat('Credit score', Math.round(s.credit), s.credit < 450 ? 'neg' : s.credit > 650 ? 'pos' : '')}${stat('Bank would lend', money(bankLimit(s), true))}</div>`)}
${s.arrears > 0 ? card(`<div class="row"><div class="grow"><b>Unpaid bills</b><small>Grow by 2% a week</small></div><b class="num neg">${money(s.arrears)}</b></div>${btn('Pay now', doing({ type: 'arrears' }) + (s.balance > 0 ? '' : ' disabled'), 'wide primary')}`) : ''}
${head('What you owe')}${s.loans.map((l) => card(`<div class="row"><div class="grow"><b>${esc(l.who)}</b><small>${why[l.kind](l)}</small></div><b class="num">${money(l.out)}</b></div>${l.missed ? `<small class="neg">${l.missed} missed payment${l.missed > 1 ? 's' : ''}</small>` : ''}${btn(l.kind === 'online' ? 'Repay online' : 'Repay', l.kind === 'online' ? go('phone/online') : fn('repay', l.id), 'wide')}`)).join('') || '<p class="muted pad">You owe nobody anything.</p>'}<p class="muted pad">To borrow from a friend, open a chat with them under Phone.</p>
${open.length ? head('What others owe you') + open.map((l) => { const n = s.npcs.find((x) => x.id === l.npc); return item('users', esc(n.name), `Due ${date(l.due)}${l.late ? `, late ${l.late} week${l.late > 1 ? 's' : ''}` : ''}`, `<b class="num">${money(l.amt)}</b>`, go(`phone/chat/${n.id}`)); }).join('') : ''}
${head(`Free ${money(CFG.ad.reward)}`)}${card(`<p>Watch a short ad to the end and receive ${money(CFG.ad.reward)}. Always optional. ${CFG.ad.perDay - used} of ${CFG.ad.perDay} left today.</p>${btn(`${icon('play', 18)} Watch an ad`, fn('ad') + (used >= CFG.ad.perDay ? ' disabled' : ''), 'wide')}`)}`;
}
FN.repay = (id) => { const s = app.s, l = s.loans.find((x) => x.id === id), m = Math.min(l.out, s.balance); sheet(`<h2>Repay ${esc(l.who)}</h2><p>Outstanding: <b class="num">${money(l.out)}</b></p>${field('ramt', 'Amount', `type="number" inputmode="decimal" min="1" step="any" max="${m}" value="${m}"`)}${btn('Pay', fn('repayGo', id), 'wide primary')}`); };
FN.repayGo = (id) => { const amt = +val('ramt'); closeSheet(); app.act({ type: 'repay', id, amt }); };

function loan(s) {
  const max = bankLimit(s), r = bankRate(s), o = app.ui.loan || {}, amt = Math.min(max, o.amt || 1000), m = o.m || 12, i = amt ? instalment(amt, r, m) : 0;
  return `${card(`<div class="stats">${stat('Credit score', Math.round(s.credit))}${stat('Your rate', `${(r * 100).toFixed(1)}%`)}${stat('Limit', money(max, true))}</div><small class="muted">Paying on time raises your score. Better scores mean lower rates and higher limits.</small>`)}${max < 200 ? empty('Crescent Bank will not lend to you right now. Pay down debt or repair your credit score by paying on time.') : card(`<label class="range"><span class="row">Amount <b class="num" id="lamt">${money(amt)}</b></span><input type="range" min="200" max="${max}" step="100" value="${amt}" id="la" data-input="loan"></label><h3>Length</h3><div data-input="loan">${choice('lm2', TERMS.map((x) => [x, `${x} mo`]), m).replaceAll('<input', '<input data-input="loan"')}</div><div class="stats" id="lout">${loanOut(amt, r, m, i)}</div>${btn('Take the loan', fn('takeLoan'), 'wide primary')}<small class="muted">Instalments leave your balance automatically. A missed one costs 5% of the instalment and 35 points of credit score.</small>`)}`;
}
const loanOut = (a, r, m, i) => stat('Per month', money(i)) + stat('You pay back', money(i * m)) + stat('Interest', money(i * m - a));
FN.loan = () => { const a = +val('la'), m = +val('lm2'), r = bankRate(app.s); app.ui.loan = { amt: a, m }; document.getElementById('lamt').textContent = money(a); document.getElementById('lout').innerHTML = loanOut(a, r, m, instalment(a, r, m)); };
FN.takeLoan = () => app.act({ type: 'bank', amt: +val('la'), months: +val('lm2') });

function shark(s) {
  const max = sharkLimit(s), w = app.ui.sw || 1, a = Math.min(max, app.ui.sa || 500);
  return `${card(`<div class="row"><span class="chip hot">${icon('alert')}</span><div class="grow"><b>Mr. Grell</b><small>Back room of the Harbor Billiards</small></div></div><p>"No forms. No questions. Ten percent a week. Miss the day, and I send someone to look at what you own."</p>`)}${max < 100 ? empty('Mr. Grell shakes his head. You already owe too much.') : card(`<label class="range"><span class="row">Amount <b class="num" id="samt">${money(a)}</b></span><input type="range" min="100" max="${max}" step="100" value="${a}" id="sa" data-input="shark"></label><h3>Deadline</h3>${choice('sw', [[1, '1 week'], [2, '2 weeks'], [4, '4 weeks']], w).replaceAll('<input', '<input data-input="shark"')}<div class="row line-row total"><span>You pay back</span><b class="num neg" id="sout">${money(sharkOwed(a, w))}</b></div>${btn('Take the cash', fn('takeShark'), 'wide danger')}<small class="muted">Missing the deadline adds 15%, then 2% every day. After a second miss, belongings or a car are taken.</small>`)}`;
}
FN.shark = () => { app.ui.sa = +val('sa'); app.ui.sw = +val('sw'); document.getElementById('samt').textContent = money(app.ui.sa); document.getElementById('sout').textContent = money(sharkOwed(app.ui.sa, app.ui.sw)); };
FN.takeShark = () => app.act({ type: 'shark', amt: +val('sa'), weeks: +val('sw') });

function pawn(s) {
  const held = s.items.filter((i) => i.pawned), free = s.items.filter((i) => !i.pawned), ic = (i) => ITEMS.find((x) => x.id === i.kind).icon;
  return `${card(`<b>Brass Lion Pawnshop</b><p>Leave something here and take half its value in cash. Pay it back plus ${CFG.pawn.fee * 100}% within ${CFG.pawn.days} days, or it stays with us.</p>`)}${held.length ? head('Pledged') + held.map((i) => { const l = s.loans.find((x) => x.id === i.pawned); return item(ic(i), itemName(i), `${money(l.out)} by ${date(l.next)}`, btn('Redeem', doing({ type: 'repay', id: l.id, amt: l.out }) + (l.out > s.balance ? ' disabled' : ''))); }).join('') : ''}${head('What you could pledge')}${free.map((i) => item(ic(i), itemName(i), `Worth ${money(itemValue(i))}`, btn(`Get ${money(pawnOffer(i))}`, doing({ type: 'pawn', id: i.id })))).join('') || '<p class="muted pad">Nothing left to pledge.</p>'}`;
}
function ledger(s, t) { return `${card(`<div class="stats">${stat('In, all time', money(Object.values(s.totals.in).reduce((a, b) => a + b, 0), true), 'pos')}${stat('Out, all time', money(Object.values(s.totals.out).reduce((a, b) => a + b, 0), true), 'neg')}</div>`)}${s.ledger.slice(0, 120).map((l) => `<div class="row line-row"><span>${esc(l.text)}<br><small class="muted">${l.cat} · ${when(l.t, t)}</small></span><b class="num ${tone(l.amt)}">${signed(l.amt)}</b></div>`).join('')}`; }

// ---- Rewarded ads. The reward is only given when the provider confirms the ad was watched to the end. ----
// TEST provider: a 15 second placeholder. In a store build, replace show() with the AdMob plugin and let the server verify its callback.
const provider = {
  show: () => new Promise((ok) => { let n = 15; sheet(`<h2>Test advertisement</h2><div class="adbox"><b class="num" id="adn">15</b><p>A real advertisement would play here. No ad network is connected yet.</p></div>${btn('Close without reward', fn('adStop'), 'wide ghost')}`, { lock: true }); const k = setInterval(() => { n--; const e = document.getElementById('adn'); if (!e) { clearInterval(k); return ok(null); } e.textContent = n; if (n <= 0) { clearInterval(k); ok('test-' + Date.now()); } }, 1000); FN.adStop = () => { clearInterval(k); ok(null); }; }),
};
FN.ad = async () => { if (net.adMode !== 'test') return; const proof = await provider.show(); closeSheet(); if (proof) app.act({ type: 'ad', proof }); };
