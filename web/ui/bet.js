import { app, FN, esc, money, signed, tone, btn, card, head, fn, go, tabs, stat, empty, sheet, closeSheet, toast, when, dayName, time, left, field, date, txt } from './kit.js';
import { icon } from './art.js';
import { fixtures, outrights, badge, net } from '../net.js';
import { board } from './home.js';
import { gamesScreen } from './games.js';
import { makeLeg, makeOutrightLeg, slipLimit, combine, payout, dailyLeft, wageredToday, legLimit } from '../game/engines/betting.js';
import { CFG } from '../game/config.js';

const TABS = [['bet/football', 'Football'], ['bet/basketball', 'Basketball'], ['bet/tennis', 'Tennis'], ['bet/champions', 'Champions'], ['bet/virtual', 'Virtual'], ['bet/mine', 'My bets']];
const picked = (f, k) => app.slip.some((l) => l.f === f && l.pick === k);
const odd = (f, k, l) => (f.odds[k] ? `<button class="odd" aria-pressed="${picked(f.id, k)}" ${fn('pick', { f: f.id, k })}><small>${esc(l)}</small><b class="num">${f.odds[k].toFixed(2)}</b></button>` : '');
function banner(t) { const [c, l, d] = badge(t); return `<div class="feed ${c}"><b>${l}</b><span>${d}</span></div>`; }

export function betScreen(s, t) {
  const [, sub = 'football', a] = app.route.split('/'), cur = 'bet/' + sub, nav = tabs(TABS, cur);
  if (sub === 'virtual') return nav + gamesScreen(s, t, a);
  if (sub === 'mine') return nav + mine(s, t);
  if (sub === 'champions') return nav + banner(t) + champions(t);
  const all = fixtures(sub, t), n = app.ui.more?.[sub] || 14, lg = app.ui.league?.[sub] || '', leagues = [...new Set(all.map((f) => f.league))].sort(), list = all.filter((f) => !lg || f.league === lg);
  let day = '';
  return `${nav}${banner(t)}<label class="field inline"><span>Competition</span><select data-input="league"><option value="">All (${leagues.length})</option>${leagues.map((l) => `<option ${l === lg ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${list.length ? list.slice(0, n).map((f) => {
    const d = dayName(f.start, t), h = d !== day ? `<h3 class="day">${d}</h3>` : ''; day = d;
    return `${h}<article class="match"><div class="row"><small>${esc(f.league)}</small><small class="num">${time(f.start)} · in ${left(f.start - t)}</small></div><h4>${esc(f.home)} <i>v</i> ${esc(f.away)}</h4><div class="odds">${odd(f, 'home', sub === 'football' ? '1' : f.home)}${odd(f, 'draw', 'X')}${odd(f, 'away', sub === 'football' ? '2' : f.away)}</div>${f.odds.over ? `<div class="odds">${odd(f, 'over', `Over ${f.odds.point}`)}${odd(f, 'under', `Under ${f.odds.point}`)}</div>` : ''}</article>`;
  }).join('') + (list.length > n ? btn(`Show more (${list.length - n})`, fn('more', sub), 'wide') : '') : empty(net.feed?.source === 'api' ? 'No upcoming matches in this sport right now.' : 'No matches in this competition in the next day and a half.')}`;
}
FN.league = (v) => { (app.ui.league ||= {})[app.route.split('/')[1] || 'football'] = v; document.activeElement?.blur(); app.render(); };
FN.more = (k) => { (app.ui.more ||= {})[k] = ((app.ui.more || {})[k] || 14) + 20; app.render(); };
function champions(t) {
  const l = outrights(t); if (!l.length) return empty('No championship markets are open right now.');
  return l.map((o, i) => { const open = (app.ui.open ?? 0) === i; return card(`<button class="row plain" ${fn('openOut', String(i))} aria-expanded="${open}"><span class="chip">${icon(o.sport)}</span><span class="grow"><b>${esc(o.title)}</b><small>Betting closes ${date(o.closes)} · decided ${date(o.end)}</small></span>${icon(open ? 'close' : 'next', 18)}</button>${open ? `<div class="runners">${o.runners.map((r) => `<button class="odd wide" aria-pressed="${picked(o.id, r.name)}" ${fn('pickOut', { o: o.id, n: r.name })}><small>${esc(r.name)}</small><b class="num">${r.odds.toFixed(2)}</b></button>`).join('')}</div>` : ''}`); }).join('');
}
FN.openOut = (i) => { app.ui.open = (app.ui.open ?? 0) === +i ? -1 : +i; app.render(); };
function toggle(leg) {
  const i = app.slip.findIndex((l) => l.f === leg.f);
  if (i >= 0 && app.slip[i].pick === leg.pick) app.slip.splice(i, 1); else if (i >= 0) app.slip[i] = leg; else if (app.slip.length >= CFG.bet.maxLegs) return toast(`A slip can hold ${CFG.bet.maxLegs} selections.`, true); else app.slip.push(leg);
  app.render();
}
FN.pick = (a) => { const { f, k } = JSON.parse(a), t = app.now(), x = ['football', 'basketball', 'tennis'].flatMap((sp) => fixtures(sp, t)).find((y) => y.id === f); if (!x) { toast('That match has started.', true); return app.render(); } toggle(makeLeg(x, k)); };
FN.pickOut = (a) => { const { o, n } = JSON.parse(a), x = outrights(app.now()).find((y) => y.id === o); if (x) toggle(makeOutrightLeg(x, n)); };

export function slipBar(s, t) { app.slip = app.slip.filter((l) => l.start > t); return app.slip.length && app.route.startsWith('bet') && !app.route.startsWith('bet/virtual') ? `<button class="slipbar" ${fn('slip')}><span class="num count">${app.slip.length}</span><span class="grow">Bet slip</span><b class="num">${combine(app.slip).toFixed(2)}</b></button>` : ''; }
FN.slip = () => {
  const s = app.s, t = app.now(), max = slipLimit(s, t, app.slip), o = combine(app.slip); if (!app.slip.length) return closeSheet();
  const st = app.stake === '' ? Math.min(max, 20) : app.stake;
  sheet(`<h2>${app.slip.length > 1 ? `Accumulator, ${app.slip.length} selections` : 'Single bet'}</h2>${app.slip.map((l, i) => `<div class="sel"><button class="icon-btn" ${fn('drop', String(i))} aria-label="Remove ${esc(l.label)}">${icon('close', 18)}</button><span class="grow"><b>${esc(l.label)}</b><small>${l.outright ? esc(l.title) : `${esc(l.home)} v ${esc(l.away)}`} · ${when(l.start, t)}</small></span><b class="num">${l.odds.toFixed(2)}</b></div>`).join('')}
<div class="row line-row"><span>Combined odds</span><b class="num">${o.toFixed(2)}</b></div>${field('stake', 'Stake', `type="number" inputmode="decimal" min="1" step="any" max="${max}" value="${st}" data-input="stake"`)}<div class="chips">${[0.1, 0.25, 0.5, 1].map((x) => btn(x === 1 ? 'Max' : `${x * 100}%`, fn('stakePct', String(x)))).join('')}</div>
<p class="muted">Most you can stake here: ${money(max)}. That follows your limit of ${s.limits.matchPct}% per match and the competition's cap.${dailyLeft(s, t) < Infinity ? ` Left today: ${money(dailyLeft(s, t))}.` : ''}</p><div class="row line-row total"><span>Possible return</span><b class="num" id="ret">${money(payout(+st || 0, o))}</b></div>${btn('Place bet', fn('place'), 'wide primary')}${btn('Empty slip', fn('clearSlip'), 'wide ghost')}`);
};
FN.stake = (v) => { app.stake = v; document.getElementById('ret').textContent = money(payout(+v || 0, combine(app.slip))); };
FN.stakePct = (p) => { const v = Math.floor(slipLimit(app.s, app.now(), app.slip) * +p); document.getElementById('stake').value = v; FN.stake(v); };
FN.drop = (i) => { app.slip.splice(+i, 1); app.render(); FN.slip(); };
FN.clearSlip = () => { app.slip = []; closeSheet(); app.render(); };
FN.place = () => { const r = app.act({ type: 'bet', legs: app.slip.map((l) => (l.src === 'api' ? l : { f: l.f, src: l.src, pick: l.pick, ...(l.outright ? { outright: 1 } : {}) })), stake: +document.getElementById('stake').value }); if (r.ok) { app.slip = []; app.stake = ''; closeSheet(); app.go('home'); } };

export const pastBet = (b) => `<div class="past ${b.res}"><div class="row"><b>${b.legs.length > 1 ? `${b.legs.length}-fold accumulator` : esc(b.legs[0].label)}</b><b class="num ${tone(b.ret - b.stake)}">${b.res === 'void' ? 'Returned' : signed(b.ret - b.stake)}</b></div>${b.legs.map((l) => `<div class="row"><small>${l.outright ? esc(l.title) : `${esc(l.home)} v ${esc(l.away)}`}${b.legs.length > 1 ? `: ${esc(l.label)}` : ''}</small><small class="num">${l.score ? l.score.join('–') : l.winner ? esc(l.winner) : ''} ${{ won: '✓', lost: '✕', void: '–' }[l.res] || ''}</small></div>`).join('')}<small class="muted num">${money(b.stake)} at ${b.odds.toFixed(2)} · ${date(b.settled)}</small></div>`;
function mine(s, t) {
  const x = s.bets.stats, L = s.limits, f = app.ui.hist || 'all', h = s.bets.history.filter((b) => f === 'all' || b.res === f);
  return `${head('Open')}${s.bets.active.length ? s.bets.active.map((b) => board(b, t)).join('') : '<p class="muted pad">Nothing open.</p>'}${head('Record')}${card(`<div class="stats">${stat('Bets settled', x.n)}${stat('Won', x.n ? `${Math.round(x.won / x.n * 100)}%` : '–')}${stat('Profit', signed(x.returned - x.staked, true), tone(x.returned - x.staked))}${stat('Return on stakes', x.staked ? `${((x.returned / x.staked - 1) * 100).toFixed(1)}%` : '–', tone(x.returned - x.staked))}${stat('Average odds', x.n ? (x.oddsSum / x.n).toFixed(2) : '–')}${stat('Best win', money(x.best, true))}</div>`)}
${head('Your limits')}${card(`<label class="range"><span class="row">Per match <b class="num" id="lm">${L.matchPct}% of bankroll</b></span><input type="range" min="1" max="${CFG.bet.pctMax}" value="${L.matchPct}" id="matchPct" data-input="lim"></label><label class="range"><span class="row">Per virtual round <b class="num" id="lv">${L.virtualPct}% of bankroll</b></span><input type="range" min="1" max="${CFG.virtual.pctMax}" value="${L.virtualPct}" id="virtualPct" data-input="lim"></label>${s.company.owned ? `${field('daily', 'Daily limit (0 turns it off)', `type="number" inputmode="decimal" min="0" value="${L.daily}"`)}<small class="muted">Staked today: ${money(wageredToday(s, t))}</small>` : `<small class="muted">A daily limit unlocks when you own ${CFG.company.name}.</small>`}${btn('Save limits', fn('saveLimits'), 'wide')}`)}
${head('History')}<div class="chips">${[['all', 'All'], ['won', 'Won'], ['lost', 'Lost']].map(([k, l]) => btn(l, fn('hist', k) + ` aria-pressed="${k === f}"`)).join('')}</div>${h.length ? h.slice(0, 40).map(pastBet).join('') : '<p class="muted pad">No settled bets here yet.</p>'}`;
}
FN.lim = () => { for (const [i, o] of [['matchPct', 'lm'], ['virtualPct', 'lv']]) document.getElementById(o).textContent = `${document.getElementById(i).value}% of bankroll`; };
FN.saveLimits = () => { const v = (i) => document.getElementById(i)?.value; app.act({ type: 'limits', matchPct: +v('matchPct'), virtualPct: +v('virtualPct'), ...(v('daily') != null ? { daily: +v('daily') } : {}) }); };
FN.hist = (k) => { app.ui.hist = k; app.render(); };
export { go, txt, legLimit };
