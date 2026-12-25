// Languages. The game and its saves stay in English; every text is translated at the moment it appears on screen.
// So a player can switch at any time, old messages included, and the server's checks are not affected.
export const LANGS = { az: 'Azərbaycan', en: 'English', tr: 'Türkçe', ru: 'Русский' };
const KEY = 'sh-lang';
export let lang = 'en';
let target = 'tr', exact = new Map(), rules = [], memo = new Map();
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const locale = () => (lang === 'en' ? [] : lang);

// Browsers often have no Azerbaijani month names and would print "M12 25".
const AZ = { m: 'yanvar fevral mart aprel may iyun iyul avqust sentyabr oktyabr noyabr dekabr'.split(' '), s: 'yan fev mar apr may iyn iyl avq sen okt noy dek'.split(' '), w: 'B. B.e. Ç.a. Ç. C.a. C. Ş.'.split(' ') };
export function day(t, o) {
  const d = new Date(t); if (lang !== 'az') return d.toLocaleString(locale(), o).replace(/\./g, '');
  const p = [o.day && d.getDate(), o.month && (o.month === 'long' ? AZ.m : AZ.s)[d.getMonth()], o.year && d.getFullYear(), o.weekday && AZ.w[d.getDay()]].filter(Boolean).join(' ');
  return o.hour ? `${p} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : p;
}

export function compile(source, l = 'tr') {
  target = l;   exact = new Map(); rules = []; memo = new Map();
  for (const line of source.split('\n')) {
    const i = line.indexOf('|'); if (i < 1) continue; const from = line.slice(0, i), to = line.slice(i + 1);
    if (!/\{\d\}/.test(from)) { exact.set(from, to); continue; }
    const m = from.match(/^(BUTTON|H2|DT|@):/), body = m ? from.slice(m[0].length) : from, ids = [];
    const one = /^\{0\} [A-Z][^.!?{]*$/.test(body); // "{0} Café", "{0} League": the name before it is one or two words
    const re = new RegExp('^' + body.split(/\{(\d)\}/).map((p, k) => (k % 2 ? (ids.push(p), one ? '([^\\s:]+(?: [^\\s:]+)?)' : '([\\s\\S]*?)') : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$');
    rules.push({ re, ids, to, tag: m?.[1], loose: /[^.!?:"]\s?\{\d\}$/.test(body), weight: body.replace(/\{\d\}/g, '').length });
  }
  rules.sort((a, b) => b.weight - a.weight);
}
// Turkish case endings for names: Lena'ya, Kenan'ı, Petra'nın.
function ending(name, c) {
  const w = name.toLocaleLowerCase(target).replace(/y$/, 'i').replace(/[^\p{L}]+$/u, ''), v = [...w].filter((x) => 'aeəıioöuüé'.includes(x)).at(-1) || 'e', open = /[aeəıioöuüé]$/.test(w), back = 'aıou'.includes(v), u = { a: 'ı', ı: 'ı', o: 'u', u: 'u', ö: 'ü', ü: 'ü' }[v] || 'i', d = /[fstkçşhp]$/.test(w) ? 't' : 'd';
  // Azerbaijani: Lenaya, Kenanı, Petranın, without an apostrophe.
  if (target === 'az') return name + { e: (open ? 'y' : '') + (back ? 'a' : 'ə'), i: (open ? 'n' : '') + u, in: (open ? 'n' : '') + u + 'n', de: back ? 'da' : 'də', den: back ? 'dan' : 'dən' }[c];
  return name + '’' + { e: (open ? 'y' : '') + (back ? 'a' : 'e'), i: (open ? 'y' : '') + u, in: (open ? 'n' : '') + u + 'n', de: d + (back ? 'a' : 'e'), den: d + (back ? 'an' : 'en') }[c];
}
export function translate(text, tag = '') {
  if (!exact.size) return text;
  const k = tag + '\n' + text; if (memo.has(k)) return memo.get(k);
  const core = text.trim(); let out = core && find(core, tag); if (out != null && out !== '') { if (/^\p{Lu}/u.test(core)) out = out.charAt(0).toLocaleUpperCase(target) + out.slice(1); out = text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0]; } else out = text;
  if (memo.size > 4000) memo.clear(); memo.set(k, out); return out;
}
// For checks: everything shown so far that stayed as it was.
export const untranslated = () => [...memo].map(([k, v]) => [k.slice(k.indexOf('\n') + 1), v]).filter(([a, b]) => a === b && /[a-z]{2}/i.test(a)).map((x) => x[0]);
// Where a sentence ends; not after "Mr.", initials or numbers.
const CUT = /(?<=(?<!\bMr|\b\p{Lu}|\d)[.!?]["”]?)\s+/u, END = /(?<!\bMr|\b\p{Lu}|\d)[.!?]["”]?\s/u;
function find(s, tag, split = true) {
  const hit = (tag ? exact.get(`${tag}:${s}`) : null) ?? exact.get(s); if (hit != null) return hit;
  if (s.endsWith('.') && exact.has(s.slice(0, -1))) return exact.get(s.slice(0, -1)) + '.';
  if (!/\p{L}/u.test(s)) return s;
  for (const r of rules) {
    if (r.tag && r.tag !== tag) continue; const m = r.re.exec(s); if (!m || m.slice(1).some((x) => END.test(x)) || (r.loose && s.endsWith('.'))) continue; const got = {}; r.ids.forEach((id, i) => { got[id] = part(m[i + 1]); });
    return r.to.replace(/\{(\d)(?::(\w+))?\}/g, (_, id, c) => (c ? ending(got[id], c) : got[id] ?? '')).trim();
  }
  // Several sentences in one text: translate the longest run that is known, then go on.
  const p = split ? s.split(CUT) : []; if (p.length > 1) { const out = []; for (let i = 0; i < p.length;) { let j = p.length - (i ? 0 : 1), t = null; for (; j > i; j--) { t = find(p.slice(i, j).join(' '), '', false); if (t != null) break; } if (t == null) { t = p[i]; j = i + 1; } out.push(t); i = j; } return out.join(' '); }
  if (s.endsWith('.')) { const t = find(s.slice(0, -1), tag, false); if (t != null) return t + '.'; }
  // Lists such as "Football · Today 18:00": translate each part.
  if (s.includes(' · ')) return s.split(' · ').map((x) => part(x)).join(' · ');
  if (s.includes(', ')) { const p = s.split(', '), q = p.map((x) => part(x)); if (q.some((x, i) => x !== p[i])) return q.join(', '); }
  return null;
}
// A piece of a longer text. The engine sometimes writes names of things in lower case.
function part(x) {
  const s = x.trim(), hit = s && find(s, ''); if (hit) return hit;
  const up = s.charAt(0).toUpperCase() + s.slice(1); if (up !== s) { const h = find(up, ''); if (h && h !== up) return h.toLocaleLowerCase(target); }
  return s;
}

const done = new WeakMap();
function node(n) {
  const e = n.parentElement; if (!e || done.get(n) === n.data || !n.data.trim() || e.closest('[translate=no],script,style')) return;
  const t = translate(n.data, e.closest('button') ? 'BUTTON' : e.tagName); done.set(n, t); if (t !== n.data) n.data = t;
}
function labels(e) { for (const a of ['aria-label', 'placeholder']) if (e.hasAttribute(a)) { const v = e.getAttribute(a), t = translate(v, '@'); if (t !== v) e.setAttribute(a, t); } }
function walk(root) {
  if (root.nodeType === 3) return node(root); if (root.nodeType !== 1) return;
  labels(root); root.querySelectorAll('[aria-label],[placeholder]').forEach(labels);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) node(w.currentNode);
}
export async function start() {
  const want = saved() || (navigator.language || '').slice(0, 2).toLowerCase(); lang = LANGS[want] ? want : 'en'; document.documentElement.lang = lang; if (lang === 'en') return;
  try { compile((await import(`./lang/${lang}.js`)).default, lang); } catch (e) { console.warn('Language file missing', e); lang = 'en'; document.documentElement.lang = lang; return; }
  // Runs before the browser paints, so English never flashes up.
  new MutationObserver((list) => { for (const m of list) { if (m.type === 'characterData') node(m.target); else m.addedNodes.forEach(walk); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); walk(document.body);
}
export function choose(l) { try { localStorage.setItem(KEY, l); } catch { /* private mode: stays for this visit only */ } location.reload(); }
