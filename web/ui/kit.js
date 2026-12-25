// Shared interface helpers. Screens return HTML strings; app.js handles every click through data attributes.
import { CFG } from '../game/config.js';
import { icon } from './art.js';
import { lang, locale, day, LANGS } from '../i18n.js';
export const app = { s: null, route: 'home', slip: [], stake: '', ui: {}, act: null, render: null };
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const sym = () => CFG.currencies[app.s?.currency || 'USD'];
export function money(n, short) {
  const a = Math.abs(n), neg = n < 0 ? '−' : '';
  if (short && a >= 1e6) return `${neg}${sym()}${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`;
  if (short && a >= 1e5) return `${neg}${sym()}${(a / 1e3).toFixed(0)}K`;
  const whole = short || Number.isInteger(a); return `${neg}${sym()}${a.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}`;
}
export const signed = (n, short) => (n > 0 ? '+' : '') + money(n, short);
export const tone = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : '');
export const txt = (x) => esc(x).replace(/§(-?[\d.]+)§/g, (_, n) => money(+n));
export const doing = (a, ask) => `data-do="${esc(JSON.stringify(a))}"${ask ? ` data-ask="${esc(ask)}"` : ''}`;
export const fn = (name, arg) => `data-fn="${name}"${arg !== undefined ? ` data-arg="${esc(typeof arg === 'string' ? arg : JSON.stringify(arg))}"` : ''}`;
export const go = (r) => `data-go="${esc(r)}"`;
export const btn = (label, attrs, cls = '') => `<button class="btn ${cls}" ${attrs}>${label}</button>`;
export const card = (html, cls = '') => `<section class="card ${cls}">${html}</section>`;
export const head = (title, right = '') => `<div class="row head"><h2>${title}</h2>${right}</div>`;
export const tabs = (items, cur) => `<div class="tabs" role="tablist">${items.map(([r, l, n]) => `<button role="tab" aria-selected="${r === cur}" ${go(r)}>${l}${n ? `<b class="dot">${n}</b>` : ''}</button>`).join('')}</div>`;
export const stat = (l, v, cls = '') => `<div class="stat"><span>${l}</span><b class="${cls}">${v}</b></div>`;
export const empty = (t, action = '') => `<div class="empty"><p>${t}</p>${action}</div>`;
export const item = (ic, title, sub, right = '', attrs = '') => `<${attrs ? 'button' : 'div'} class="item" ${attrs}><span class="chip">${ic.startsWith('<') ? ic : icon(ic)}</span><span class="grow"><b>${title}</b><small>${sub}</small></span>${right ? `<span class="end">${right}</span>` : ''}</${attrs ? 'button' : 'div'}>`;
export const languages = () => `<div class="seg langs">${Object.entries(LANGS).map(([k, l]) => `<button ${fn('lang', k)} aria-pressed="${k === lang}" lang="${k}" translate="no">${l}</button>`).join('')}</div>`;
export const back = (r, title) => `<div class="row back"><button class="icon-btn" ${go(r)} aria-label="Back">${icon('back')}</button><h2>${title}</h2></div>`;
export const time = (t) => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
export const date = (t, y) => day(t, { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) });
export const dayName = (t, now) => when(t, now, true);
export function when(t, now, bare) { const d = Math.floor((new Date(t).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5 + 0.5); return `${d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : date(t)}${bare ? '' : ` ${time(t)}`}`; }
export function left(ms) { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.round(m / 1440)} days`; }
export const pctx = (x) => `${x > 0 ? '+' : ''}${(x * 100).toFixed(1)}%`;
export const meter = (v, cls = '') => `<div class="meter ${cls}" role="meter" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><i style="transform:scaleX(${Math.max(0, Math.min(1, v / 100))})"></i></div>`;
export const field = (id, label, attrs = '') => `<label class="field"><span>${label}</span><input id="${id}" ${attrs}></label>`;
export const choice = (id, opts, cur) => `<div class="seg" id="${id}" role="radiogroup">${opts.map(([v, l]) => `<label><input type="radio" name="${id}" value="${esc(v)}" ${String(v) === String(cur) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
export const val = (id) => { const e = document.getElementById(id); return e?.matches('.seg') ? e.querySelector('input:checked')?.value : e?.value; };
export function toast(t, bad) { if (!t) return; const e = document.getElementById('toast'); e.innerHTML = txt(t); e.className = 'show' + (bad ? ' bad' : ''); clearTimeout(toast.k); toast.k = setTimeout(() => { e.className = ''; }, 3200); }
let opener = null;
export function sheet(html, { lock } = {}) {
  const e = document.getElementById('sheet'); if (e.hidden) opener = document.activeElement;
  e.innerHTML = `<div class="veil" ${lock ? '' : fn('closeSheet')}></div><div class="panel" role="dialog" aria-modal="true" tabindex="-1">${lock ? '' : `<button class="icon-btn x" ${fn('closeSheet')} aria-label="Close">${icon('close')}</button>`}${html}</div>`;
  e.hidden = false; e.dataset.lock = lock ? 1 : ''; e.querySelector('.panel').focus({ preventScroll: true });
}
export function closeSheet() { const e = document.getElementById('sheet'); e.hidden = true; e.innerHTML = ''; if (opener?.isConnected) opener.focus({ preventScroll: true }); }
export const FN = { closeSheet }; // named click handlers, filled in by each screen module
