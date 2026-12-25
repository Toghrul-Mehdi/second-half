import { app, FN, esc, txt, money, signed, btn, card, head, fn, go, doing, meter, item, sheet, left, choice, val, toast, tone, date, field, closeSheet, languages } from './kit.js';
import { icon, portrait, scene } from './art.js';
import { live, net } from '../net.js';
import * as store from '../save.js';
import { indicators } from '../game/core/store.js';
import { status, yearOf, SPEED } from '../game/core/state.js';
import { EVENTS } from '../game/engines/events.js';
import { netWorth } from '../game/engines/finance.js';
import { goalProgress } from '../game/engines/business.js';
import { ACTIVITIES, waitFor, homeInfo, CUTS, BEARDS } from '../game/engines/life.js';
import { payout } from '../game/engines/betting.js';
import { CFG } from '../game/config.js';
import { TITLES } from '../game/engines/career.js';

const word = (v, w) => w[Math.min(w.length - 1, Math.floor(v / 100 * w.length))];
function idCard(s, t) {
  const nw = netWorth(s), st = status(s, nw), h = homeInfo(s), i = indicators(s), p = s.love.partner;
  const rows = [['Finances', i.finances, word(i.finances, ['Critical', 'Tight', 'Stable', 'Strong', 'Wealthy']), 'coins', 'bank'], ['Mind', i.mind, word(i.mind, ['In crisis', 'Strained', 'Steady', 'Good', 'At peace']), 'mind', 'wellbeing'],
    ['Friendship', i.friendship, word(i.friendship, ['Alone', 'Distant', 'Fair', 'Close', 'Inseparable']), 'users', 'phone'], ['Love', i.love, p ? p.name.split(' ')[0] + (p.upset ? ', upset' : '') : 'Single', 'heart', 'phone/love']];
  return `<div class="hero">${scene(t, s.tz, h.tier, s.vehicles.length ? s.vehicles[0].model_id + 1 : 0)}</div>
<section class="idcard"><div class="id-strip"><span>Port Elara · Citizen card</span><span>${s.id.toUpperCase().slice(0, 9)}</span></div><div class="id-body"><button class="face" ${fn('barber')} aria-label="Visit the barber">${portrait(s.look, { mood: s.mental, suit: st.i })}<small>${icon('scissors', 14)} Barber</small></button>
<div class="grow"><h1>${esc(s.name)}</h1><button class="status" ${fn('titles')}>${s.title ? `<span translate="no">${TITLES[s.title][0]}</span>` : '<span>No title yet</span>'}${icon('stocks', 14)}</button><dl><dt>Home</dt><dd>${h.name}, ${h.area}</dd><dt>Net worth</dt><dd class="num">${money(nw, true)}</dd><dt>Standing</dt><dd>${st.name}</dd><dt>Issued</dt><dd>${date(s.createdAt)} ${yearOf(s.createdAt)}</dd></dl></div></div>
<div class="gauges">${rows.map(([l, v, w, ic, r]) => `<button ${r === 'wellbeing' ? fn('wellbeing') : go(r)} class="gauge g-${ic}"><span class="row"><em>${icon(ic, 16)}${l}</em><b class="num">${v}</b></span>${meter(v, v < 30 ? 'low' : '')}<small>${esc(w)}</small></button>`).join('')}</div></section>`;
}
const pair = (l, v, ls) => (l.outright ? '' : `<b class="led">${v ?? '–'}</b>`);
export function board(b, t) {
  return `<article class="board" data-bet="${b.id}"><div class="row board-top"><span>${b.legs.length > 1 ? `${b.legs.length}-fold accumulator` : esc(b.legs[0].league)}</span><span class="num">${money(b.stake)} × ${b.odds.toFixed(2)}</span></div>
<div class="legs">${b.legs.map((l) => { const v = live(l, t), cls = l.res ? l.res : v.phase; return `<div class="leg ${cls}">${l.outright ? `<div class="teams one"><span>${esc(l.title)}</span></div>` : `<div class="teams"><span>${esc(l.home)}</span>${pair(l, v.h)}<span>${esc(l.away)}</span>${pair(l, v.a)}</div>`}<div class="row leg-foot"><span>Pick: <b>${esc(l.label)}</b></span><span class="phase">${l.res ? { won: 'Won', lost: 'Lost', void: 'Void' }[l.res] : v.phase === 'live' ? `<i class="pulse"></i>${v.clock}` : l.outright ? `Final in ${left(l.end - t)}` : v.phase === 'pre' ? `Starts in ${left(l.start - t)}` : 'Awaiting result'}</span></div>${v.sets?.length ? `<small class="num sets">${v.sets.map((x) => x.join('–')).join('  ')}</small>` : ''}</div>`; }).join('')}</div>
<div class="row board-foot"><span>Possible return</span><b class="num">${money(payout(b.stake, b.odds))}</b></div></article>`;
}
export function homeTick(s, t) { for (const e of document.querySelectorAll('#main [data-bet]')) { const b = s.bets.active.find((x) => x.id === e.dataset.bet); if (!b) continue; const h = board(b, t); if (e._h !== h) { e._h = h; const y = e.querySelector('.legs').scrollTop, d = document.createElement('div'); d.innerHTML = h; e.innerHTML = d.firstElementChild.innerHTML; e.querySelector('.legs').scrollTop = y; } } }
export const label = (c, ctx) => txt(typeof c.l === 'function' ? c.l(ctx) : c.l) + (c.cost ? ` · ${money(c.cost(ctx))}` : '');
function decisions(s, t) {
  return s.events.pending.map((p) => { const e = EVENTS[p.key]; return card(`<div class="row"><span class="chip hot">${icon(e.icon)}</span><h2 class="grow">${txt(e.title(p.ctx))}</h2></div><p>${txt(e.text(p.ctx))}</p><div class="stack">${e.ch.map((c, i) => btn(label(c, p.ctx), doing({ type: 'answer', id: p.id, i }) + (c.cost && c.cost(p.ctx) > s.balance ? ' disabled' : ''), 'wide')).join('')}</div><small class="muted">Decide within ${left(p.exp - t)}, or it is decided for you.</small>`, 'event'); }).join('');
}
export function home(s, t) {
  const act = s.bets.active.slice().sort((a, b) => a.legs[0].start - b.legs[0].start), g = goalProgress(s), low = t < s.simTo - 90000 * SPEED;
  return `${idCard(s, t)}${low ? card(`<p>${icon('clock', 18)} Your device clock ran ahead earlier. The world continues when real time catches up, in ${left((s.simTo - t) / SPEED)}.</p>`) : ''}${decisions(s, t)}
${head(`Active bets${act.length ? ` (${act.length})` : ''}`, btn(act.length ? 'All bets' : 'Place a bet', go(act.length ? 'bet/mine' : 'bet'), 'ghost'))}${act.length ? `<div class="boards" data-x="boards">${act.map((b) => board(b, t)).join('')}</div>` : '<p class="muted pad">No open bets. Scores of your matches appear here while they are played.</p>'}
${card(s.company.owned ? `<div class="row"><span class="chip gold">${icon('crown')}</span><div class="grow"><b>${CFG.company.name} is yours</b><small>Set your daily betting limit and keep building.</small></div>${btn('Manage', go('life/business/company'), 'ghost')}</div>` : `<div class="row"><span class="chip gold">${icon('crown')}</span><div class="grow"><b>Buy ${CFG.company.name}</b><small>The company that threw you out. Price ${money(CFG.company.price, true)}</small></div>${btn('Look', go('life/business/company'), 'ghost')}</div>${meter(g * 100, 'goldm')}<small class="muted num">${(g * 100).toFixed(2)}% of the price in net worth</small>`)}
${head('Look after yourself', btn('All', fn('wellbeing'), 'ghost'))}<div class="quick" data-x="quick">${ACTIVITIES.map((a) => tile(s, t, a)).join('')}</div>
<div class="row foot">${btn(icon('gear', 18) + ' Settings', fn('settings'), 'ghost')}${btn(icon('clock', 18) + ' Past decisions', fn('decisions'), 'ghost')}</div>`;
}
function tile(s, t, a) {
  const w = waitFor(s, t, a), lock = a.member && !s.gym;
  return `<button class="tile" ${lock ? fn('wellbeing') : doing({ type: 'act', id: a.id })} ${w ? 'disabled' : ''}>${icon(a.icon)}<b>${a.name}</b><small>${lock ? 'Join the gym' : w ? `In ${left(w)}` : a.cost ? money(a.cost) : 'Free'}</small></button>`;
}
FN.wellbeing = () => { const s = app.s, t = app.now(); sheet(`<h2>Wellbeing</h2><p class="muted">Mind is at ${Math.round(s.mental)} of 100. Below 35, stress starts to cost you hair and friends.</p>${ACTIVITIES.map((a) => { const w = waitFor(s, t, a), lock = a.member && !s.gym; return item(a.icon, a.name, `Mind +${a.gain}${a.social ? ', friends grow closer' : ''}`, lock ? '<small>Members only</small>' : w ? `<small>In ${left(w)}</small>` : btn(a.cost ? money(a.cost) : 'Free', doing({ type: 'act', id: a.id }))); }).join('')}<hr><div class="row"><span>Gym membership<br><small class="muted">${s.gym ? `Next payment ${date(s.gym.next)}` : `${money(CFG.gymMonthly)} a month`}</small></span>${btn(s.gym ? 'Cancel' : 'Join', doing({ type: 'gym' }))}</div>`); };
FN.titles = () => { const s = app.s, n = s.net; sheet(`<h2>Your title</h2><p class="muted">It follows the activity that has earned you the most in total, after all its costs. It changes by itself when another one takes the lead.</p>${Object.entries(TITLES).sort((a, b) => n[b[0]] - n[a[0]]).map(([k, [name, what]]) => `<div class="row line-row${k === s.title ? ' lead-row' : ''}"><span><b translate="no">${name}</b><br><small class="muted">${what}</small></span><b class="num ${tone(n[k])}">${signed(n[k])}</b></div>`).join('')}<p class="muted">Counted when it is final: a car or business when you sell it, shares when you sell them, a bet when it is settled. Business income, salaries, repairs and fees count as they happen. Everyday bills, loans and gifts do not count.</p>`); };
FN.barber = () => { const s = app.s, L = s.look; sheet(`<h2>Barber</h2><div class="row"><div class="face big">${portrait(L, { mood: s.mental })}</div><p class="grow muted">${L.density < 30 ? 'Not much left up there. Stress and age do that.' : L.density < 65 ? 'Your hair is getting thinner.' : 'A healthy head of hair.'}</p></div><h3>Hair</h3><div class="grid2">${CUTS.map(([id, l, c, need]) => btn(`${l}<small>${L.hair < need - 2 ? 'Too short for this' : money(c)}</small>`, doing({ type: 'barber', cut: id }) + (L.hair < need - 2 ? ' disabled' : ''))).join('')}</div>${L.g === 'm' ? `<h3>Beard</h3><div class="grid2">${BEARDS.map(([id, l, c, need]) => btn(`${l}<small>${L.beard < Math.max(1, need - 2) ? 'Too short for this' : money(c)}</small>`, doing({ type: 'barber', beard: id }) + (L.beard < Math.max(1, need - 2) ? ' disabled' : ''))).join('')}</div>` : ''}`); };
FN.decisions = () => { const l = app.s.events.log; sheet(`<h2>Past decisions</h2>${l.length ? l.map((x) => `<div class="log"><small class="muted">${date(x.t)}${x.auto ? ' · not answered' : ''}</small><b>${txt(x.title)}</b><p>${txt(x.did)}. ${txt(x.out)}</p></div>`).join('') : '<p class="muted">Nothing yet.</p>'}`); };
FN.settings = () => {
  const s = app.s, t = app.now(), n = window.Notification?.permission;
  sheet(`<h2>Settings</h2><h3>Language</h3>${languages()}<h3>Your progress</h3><p class="muted">Saved automatically on this device after every action, with two older copies in reserve.</p><div class="pair">${btn('Download backup', fn('exportSave'))}${btn('Restore backup', fn('importSave'))}</div><input type="file" id="file" accept="application/json,.json" hidden>
<h3>Notifications</h3>${n === undefined ? '<p class="muted">Not supported by this browser.</p>' : n === 'granted' ? '<p>Allowed. You will be told about results and events while the game is open in the background.</p>' : n === 'denied' ? '<p class="muted">Blocked in your browser settings.</p>' : btn('Allow notifications', fn('allowNotes'), 'wide')}
<h3>Clock</h3><p class="muted">${net.up ? 'Checked against the server.' : 'Offline, using the device clock.'} One game day lasts ${Math.round(CFG.clock.dayMs / 60000)} minutes. While the game is closed the world moves on by up to ${CFG.clock.awayDays} days, then waits for you. ${t < s.simTo - 90000 * SPEED ? `The world waits ${left((s.simTo - t) / SPEED)} for real time to catch up.` : ''}</p><h3>Start over</h3>${btn('Delete this story and begin again', fn('restart'), 'wide danger')}<p class="muted">All money in this game is imaginary. If real betting is causing you trouble, please talk to someone you trust or a local support service.</p>`);
};
FN.allowNotes = async () => { await Notification.requestPermission(); FN.settings(); };
FN.exportSave = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(store.pack(app.s, 1, Date.now()))], { type: 'application/json' })); a.download = 'second-half-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Backup downloaded.'); };
FN.importSave = () => {
  if (net.me) return toast('This story is linked to an online profile, which already keeps a copy.', true);
  const f = document.getElementById('file'); f.onchange = async () => { let s = null; try { s = store.unpack(JSON.parse(await f.files[0].text())); } catch { /* not a save */ } if (!s) return toast('That file is not an intact backup.', true); app.imported = s; sheet(`<h2>Replace your current story?</h2><p>The backup belongs to ${esc(s.name)}, with a balance of ${money(s.balance)}. It cannot be linked to the online rankings.</p><div class="pair">${btn('Cancel', fn('closeSheet'))}${btn('Replace', fn('doImport'), 'primary')}</div>`); }; f.click();
};
FN.doImport = async () => { const s = app.imported; s.flags.imported = 1; await store.wipe(); closeSheet(); await app.replace(s, 0); toast('Backup restored.'); };
FN.restart = () => sheet(`<h2>Delete this story?</h2><p>${esc(app.s.name)}'s money, businesses, friends and history will be gone for good. Download a backup first if you may want them back.</p><div class="pair">${btn('Keep playing', fn('closeSheet'))}${btn('Delete', fn('reallyRestart'), 'danger')}</div>`);
FN.reallyRestart = () => app.reset();
export { choice, val, field, tone };
