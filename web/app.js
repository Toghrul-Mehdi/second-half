// Boots the game, runs the clock, and turns every click into an action. Screens live in ui/.
import * as store from './save.js';
import { net, now as realNow, init, syncTime, syncFeed, api } from './net.js';
import { newGame, advance, dispatch, restNeeded } from './game/core/store.js';
import { HOUR, DAY, gameTime } from './game/core/state.js';
import { app, FN, esc, txt, money, signed, tone, toast, sheet, closeSheet, btn, fn, go, time, stat } from './ui/kit.js';
import * as i18n from './i18n.js';
import { icon, weather, sweetDefs } from './ui/art.js';
import { home, homeTick } from './ui/home.js';
import { betScreen, slipBar } from './ui/bet.js';
import { playRace, playNova } from './ui/games.js';
import { lifeScreen } from './ui/life.js';
import { phoneScreen } from './ui/phone.js';
import { bankScreen } from './ui/bank.js';
import { startScreen, endScreen, epilogue } from './ui/start.js';

const $ = (id) => document.getElementById(id);
const NAV = [['home', 'Home', 'home'], ['bet', 'Bet', 'bet'], ['life', 'Life', 'life'], ['phone', 'Phone', 'phone'], ['bank', 'Bank', 'bank']];
const SCREENS = { home, bet: betScreen, life: lifeScreen, phone: phoneScreen, bank: bankScreen };
let seq = 0, lastRoute = '', lastTickHour = 0, seenNotes = 0;
// Game time of the open story. Real time stays in net.js.
const now = () => gameTime(app.s, realNow()); net.toGame = (real) => gameTime(app.s, real);
function rest() { const s = app.s, shift = restNeeded(s, realNow()), a = { type: 'rest', shift }; if (shift && dispatch(s, a, s.simTo).ok) store.record({ seq: ++seq, t: s.simTo, a }); }

function unread() { const s = app.s; return s.npcs.reduce((a, n) => a + (n.unread ? 1 : 0), 0) + (s.love.partner?.unread ? 1 : 0) + s.npcs.filter((n) => n.want && !n.ended).length; }
app.render = () => {
  const s = app.s; if (!s) return startScreen($('stage'));
  if (s.ended) return endScreen($('stage'));
  $('stage').hidden = true;
  const [root] = app.route.split('/'), m = $('main'), y = m.scrollTop, keepX = [...m.querySelectorAll('[data-x]')].map((e) => [e.dataset.x, e.scrollLeft]);
  m.innerHTML = (SCREENS[root] || home)(s, now());
  const same = lastRoute === app.route; m.scrollTop = same ? y : 0; lastRoute = app.route;
  if (same) keepX.forEach(([k, x]) => { const e = m.querySelector(`[data-x="${k}"]`); if (e) e.scrollLeft = x; });
  m.querySelector('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (!same) m.querySelectorAll('.tobottom').forEach(() => { m.scrollTop = 1e6; });
  const dots = { phone: unread(), home: s.events.pending.length, bank: s.arrears > 0 ? 1 : 0 };
  $('nav').innerHTML = NAV.map(([r, l, i]) => `<button ${go(r)} ${r === root ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span>${dots[r] ? `<b class="dot">${dots[r]}</b>` : ''}</button>`).join('');
  $('slipbar').innerHTML = slipBar(s, now()); top();
};
function top() {
  const s = app.s, t = now(), w = weather(t, s.tz);
  $('top').innerHTML = `<div class="when"><b data-clock>${time(t)}</b><span>${i18n.day(t, { weekday: 'short', day: 'numeric', month: 'short' })} · ${w.kind} ${w.temp}°</span></div><button class="balance" ${go('bank/ledger')} aria-label="Balance ${money(s.balance)}"><span>Balance</span><b>${money(s.balance)}</b></button><button class="icon-btn bell" ${go('phone/alerts')} aria-label="Notifications">${icon('bell')}${s.unseen ? `<b class="dot">${Math.min(99, s.unseen)}</b>` : ''}</button>`;
}
app.go = (r) => { app.route = r; app.render(); if (r === 'phone/alerts' && app.s.unseen) app.act({ type: 'read', notes: 1 }, true); };

// Applies a player action, writes it to the journal and saves.
app.act = (a, quiet) => {
  rest(); const s = app.s, t = Math.max(now(), s.simTo), res = dispatch(s, a, t);
  if (res.ok) store.record({ seq: ++seq, t, a });
  store.save(s, seq); app.render();
  if (!quiet && !res.race && !res.nova && !(res.ok && a.type === 'answer')) toast(res.msg, !res.ok);
  if (res.race) playRace(res.race); if (res.nova) playNova(res.nova);
  if (res.ok && a.type === 'answer') sheet(`<h2>${txt(s.events.log[0]?.title || '')}</h2><p class="lead">${txt(res.msg)}</p>${btn('Continue', fn('closeSheet'), 'wide primary')}`);
  if (res.ok && a.type === 'company') epilogue();
  return res;
};
app.reset = async () => { await store.wipe(); seq = 0; app.s = null; app.slip = []; app.route = 'home'; net.me = null; closeSheet(); app.render(); };
app.begin = async (o) => {
  await store.wipe(); net.me = null; await syncTime().catch(() => {});
  app.s = newGame({ ...o, seed: crypto.getRandomValues(new Int32Array(1))[0], t: realNow(), tz: -new Date().getTimezoneOffset() * 60000 });
  seq = 0; seenNotes = app.s.notes.length; await store.save(app.s, seq); app.route = 'home'; app.render();
};
app.replace = async (state, at) => { app.s = state; seq = at; await store.trimJournal(1e15); rest(); await store.save(state, seq); app.render(); };
FN.lang = async (l) => { if (app.s) await store.save(app.s, seq); i18n.choose(l); };
app.now = now; app.refresh = refresh;
Object.defineProperty(app, 'seq', { get: () => seq });

// ---- The world moves on ----
function tick() {
  const s = app.s; if (!s || s.ended) return;
  rest(); const t = now(), before = s.bets.active.length, noteKey = s.notes[0];
  if (t > s.simTo) advance(s, t);
  const hour = Math.floor(t / HOUR), changed = hour !== lastTickHour || before !== s.bets.active.length || noteKey !== s.notes[0]; lastTickHour = hour;
  if (s.ended) { store.save(s, seq); closeSheet(); return app.render(); }
  if (changed) { store.save(s, seq); notify(s, noteKey); const typing = $('main').contains(document.activeElement) && document.activeElement.matches('input,textarea,select'), playing = app.ui.novaBusy || $('stage').querySelector('.race'); if (!typing && !playing) refresh(); }
  document.querySelectorAll('[data-clock]').forEach((e) => { e.textContent = time(t); }); if (app.route === 'home' || app.route === 'bet/mine') homeTick(s, t);
}
// Redraws because time passed, not because the player did something: whatever was filled in stays filled in.
function refresh() {
  const kept = [...$('main').querySelectorAll('input')].map((e) => (e.type === 'radio' ? e.checked && `input[name="${e.name}"][value="${CSS.escape(e.value)}"]` : e.id && ['#' + e.id, e.value])).filter(Boolean); app.render();
  for (const k of kept) { const e = $('main').querySelector(typeof k === 'string' ? k : k[0]); if (e) { if (typeof k === 'string') e.checked = true; else e.value = k[1]; } }
}
function notify(s, prev) {
  const fresh = []; for (const n of s.notes) { if (n === prev) break; fresh.push(n); } if (!fresh.length) return;
  if (document.hidden && window.Notification?.permission === 'granted') navigator.serviceWorker?.ready.then((r) => r.showNotification('Second Half', { body: i18n.translate(txt(fresh[0].text).replace(/&#39;/g, "'").replace(/&quot;/g, '"')), icon: 'icon.svg', tag: 'sh' }));
}
function snapshot(s) { return { t: s.simTo, bal: s.balance, in: { ...s.totals.in }, out: { ...s.totals.out }, ev: s.events.pending.length, hist: s.bets.stats.n }; }
function awaySummary(a, s) {
  const gone = s.simTo - a.t; if (gone < DAY || s.ended) return;
  const diff = (x, y) => Object.keys(x).map((k) => [k, x[k] - (y[k] || 0)]).filter((r) => r[1] > 0.005), inn = diff(s.totals.in, a.in), out = diff(s.totals.out, a.out);
  const h = Math.floor(gone / HOUR), row = ([k, v], g) => `<div class="row line-row"><span>${esc(k)}</span><b class="${g > 0 ? 'pos' : 'neg'}">${signed(v * g)}</b></div>`;
  sheet(`<h2>While you were away</h2><p class="muted">${h < 48 ? `${h} hours` : `${Math.round(h / 24)} days`} passed.</p>${inn.length || out.length ? inn.map((r) => row(r, 1)).join('') + out.map((r) => row(r, -1)).join('') : '<p>No money came in or went out.</p>'}<div class="row line-row total"><span>Change</span><b class="${tone(s.balance - a.bal)}">${signed(s.balance - a.bal)}</b></div>${s.events.pending.length ? `<p>${s.events.pending.length} decision${s.events.pending.length > 1 ? 's' : ''} waiting on the home screen.</p>` : ''}${btn('Continue', fn('closeSheet'), 'wide primary')}`);
}
// Asks the server for real results of matches we have bets on.
async function results() {
  const s = app.s, t = now(); if (!s || s.ended) return;
  const ids = [...new Set([...s.bets.active.flatMap((b) => b.legs), ...s.tips.filter((p) => !p.res).map((p) => p.leg)].filter((l) => l.src === 'api' && !l.res && l.start < t).map((l) => l.f))];
  if (!ids.length) return; const r = await api('results', { ids }); if (r.list.length) app.act({ type: 'results', list: r.list }, true);
}
let busy = false;
async function online() { if (busy) return; busy = true; try { await syncTime(); await syncFeed(); await results(); if (net.me && app.s) await FN.sync(true); } catch { /* offline is fine */ } finally { busy = false; } }

// ---- Input ----
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go],[data-do],[data-fn]'); if (!b || b.disabled) return;
  if (b.dataset.go) { closeSheet(); app.go(b.dataset.go); } else if (b.dataset.do) {
    const a = JSON.parse(b.dataset.do);
    if (b.dataset.ask) { sheet(`<h2>${txt(b.dataset.ask)}</h2><div class="pair">${btn('Cancel', fn('closeSheet'))}${btn('Confirm', `data-do="${esc(b.dataset.do)}"`, 'primary')}</div>`); return; }
    if (b.closest('#sheet')) closeSheet(); app.act(a);
  } else FN[b.dataset.fn]?.(b.dataset.arg, b, e);
});
document.addEventListener('input', (e) => { const f = e.target.dataset.input; if (f) FN[f]?.(e.target.value, e.target); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').hidden && !$('sheet').dataset.lock) closeSheet(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (app.s) store.save(app.s, seq); } else { const a = app.s && snapshot(app.s); tick(); if (a) awaySummary(a, app.s); online(); } });
addEventListener('pagehide', () => app.s && store.save(app.s, seq));

async function boot() {
  await i18n.start();
  document.body.insertAdjacentHTML('beforeend', sweetDefs());
  // Two tabs would overwrite each other's progress, so only one may play.
  if (navigator.locks) { const got = await new Promise((ok) => { navigator.locks.request('second-half', { ifAvailable: true }, (l) => { ok(!!l); return l ? new Promise(() => {}) : null; }); }); if (!got) { $('stage').hidden = false; $('stage').innerHTML = '<div class="center"><h1>Already open</h1><p>Second Half is running in another tab. Close it, then reload this page.</p></div>'; return; } }
  await store.open(); await init();
  const { state, damaged, seq: saved, later } = await store.load();
  for (const e of later) dispatch(state, e.a, e.t);
  seq = Math.max(saved, await store.lastSeq(), (await store.meta('seq')) || 0);
  await Promise.race([syncTime().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  app.s = state;
  if (state) { const a = snapshot(state); tick(); store.save(app.s, seq); app.render(); awaySummary(a, app.s); if (damaged) toast('A damaged save was found and an intact copy was restored.'); } else app.render();
  setInterval(tick, 1000); setInterval(online, 120000); online().then(() => app.s && !app.s.ended && $('sheet').hidden && app.render());
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
FN.stat = stat; boot();
