// Persistence: three rotating IndexedDB slots with checksums, an append-only journal, and a localStorage emergency copy.
const DB = 'second-half', LS = 'second-half-save';
let db = null, n = 0, chain = Promise.resolve(), waiting = [];

export function checksum(str) {
  let a = 1, b = 0;
  for (let i = 0; i < str.length; i++) { a = (a + str.charCodeAt(i)) % 65521; b = (b + a) % 65521; }
  return ((b << 16) | a) >>> 0;
}
export const pack = (state, k, savedAt, seq = 0) => { const json = JSON.stringify(state); return { n: k, seq, savedAt, checksum: checksum(json), json }; };
export function unpack(rec) {
  try { if (!rec || checksum(rec.json) !== rec.checksum) return null; const s = JSON.parse(rec.json); return s && s.v === 1 && Number.isFinite(s.balance) && Array.isArray(s.ledger) ? s : null; } catch { return null; }
}
// Newest record that passes its checksum wins; damaged ones are skipped.
export function choose(records) {
  const good = records.filter(Boolean).map((r) => ({ r, s: unpack(r) })).filter((x) => x.s).sort((a, b) => b.r.n - a.r.n);
  return { best: good[0] || null, damaged: records.filter(Boolean).length - good.length };
}
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (tx) => new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = tx.onerror = () => no(tx.error); });

export async function open() {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('saves', { keyPath: 'slot' }); r.result.createObjectStore('journal', { keyPath: 'seq' }); r.result.createObjectStore('meta'); };
    db = await req(r); navigator.storage?.persist?.();
  } catch (e) { console.warn('IndexedDB unavailable, using localStorage only', e); }
}
const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS)); } catch { return null; } };
export async function load() {
  const recs = db ? await req(db.transaction('saves').objectStore('saves').getAll()) : [];
  const mirror = lsRead(), { best, damaged } = choose([...recs, mirror]);
  n = Math.max(0, ...recs.map((r) => r.n), mirror?.n || 0);
  if (best && mirror && best.r === mirror && mirror.tail?.length && db) { const tx = db.transaction('journal', 'readwrite'); mirror.tail.forEach((e) => tx.objectStore('journal').put(e)); await done(tx); }
  const from = best?.r.seq || 0, later = best && db ? (await journal(from)) : [];
  return { state: best?.s || null, damaged, seq: from, later: later.length && later[0].seq === from + 1 ? later : [] };
}
export const record = (entry) => waiting.push(entry);
// seq is the last action contained in this state. If a newer copy is damaged, later actions are replayed from the journal.
export function save(state, seq) {
  const rec = pack(state, ++n, Date.now(), seq), tail = waiting; waiting = [];
  try { localStorage.setItem(LS, JSON.stringify({ ...rec, tail })); } catch { /* full or blocked: IndexedDB still has it */ }
  if (!db) return Promise.resolve();
  chain = chain.then(async () => {
    const tx = db.transaction(['saves', 'journal'], 'readwrite');
    tx.objectStore('saves').put({ slot: rec.n % 3, ...rec }); tail.forEach((e) => tx.objectStore('journal').put(e)); await done(tx);
  }).catch((e) => { waiting = [...tail, ...waiting]; console.error('Save failed', e); });
  return chain;
}
export async function journal(from) { if (!db) return []; await chain; return req(db.transaction('journal').objectStore('journal').getAll(IDBKeyRange.lowerBound(from, true))); }
export async function lastSeq() { if (!db) return 0; const c = await req(db.transaction('journal').objectStore('journal').openCursor(null, 'prev')); return c ? c.key : 0; }
export async function trimJournal(to) { if (!db) return; const tx = db.transaction('journal', 'readwrite'); tx.objectStore('journal').delete(IDBKeyRange.upperBound(to)); await done(tx); }
export async function meta(key, val) {
  if (!db) { if (val === undefined) { try { return JSON.parse(localStorage.getItem('sh-' + key)); } catch { return null; } } localStorage.setItem('sh-' + key, JSON.stringify(val)); return val; }
  if (val === undefined) return req(db.transaction('meta').objectStore('meta').get(key));
  const tx = db.transaction('meta', 'readwrite'); tx.objectStore('meta').put(val, key); await done(tx); return val;
}
// Starting over removes the old story completely.
export async function wipe() {
  await chain; waiting = []; n = 0; localStorage.removeItem(LS); if (!db) return;
  const tx = db.transaction(['saves', 'journal', 'meta'], 'readwrite'); for (const s of ['saves', 'journal']) tx.objectStore(s).clear();
  tx.objectStore('meta').delete('online'); tx.objectStore('meta').delete('seq'); await done(tx);
}
