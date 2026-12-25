import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, translate } from '../web/i18n.js';
import tr from '../web/lang/tr.js';
import az from '../web/lang/az.js';
import ru from '../web/lang/ru.js';
import { newGame, advance, dispatch } from '../game/core/store.js';
import { DAY } from '../game/core/state.js';
import { EVENTS, spawn } from '../game/engines/events.js';
import { BUSINESSES, ITEMS, RENTALS, HOMES, STOCKS } from '../game/data/catalog.js';

const ALL = { tr, az, ru };
const mixed = /(?<!\p{L})(the|you|your|is|are|of|to|for|was|with)(?!\p{L})/u; // English left inside a Turkish sentence
const linesOf = (x) => x.split('\n').filter((l) => l.includes('|'));
const T0 = Date.UTC(2026, 11, 1, 10, 7), plain = (x) => x.replace(/§(-?[\d.]+)§/g, '$$$1');

for (const [code, source] of Object.entries(ALL)) test(`${code}: no doubles, no invented placeholders, nothing missing`, () => {
  const seen = new Set(), lines = linesOf(source); assert.deepEqual(new Set(lines.map((l) => l.slice(0, l.indexOf('|')))), new Set(linesOf(tr).map((l) => l.slice(0, l.indexOf('|')))));
  for (const l of lines) { const i = l.indexOf('|'), a = l.slice(0, i), b = l.slice(i + 1); assert.ok(b, l); assert.ok(!seen.has(a), 'twice: ' + a); seen.add(a); const have = new Set([...a.matchAll(/\{(\d)\}/g)].map((m) => m[1])); for (const m of b.matchAll(/\{(\d)/g)) assert.ok(have.has(m[1]), l); }
});
test('names get the right case ending', () => {
  compile(az, 'az'); assert.equal(translate('It is Kenan\'s birthday'), 'Bu gün Kenanın ad günüdür'); assert.equal(translate('Debt to Lena cleared.'), 'Lenaya olan borc bağlandı.'); compile(tr);
   assert.equal(translate('It is Kenan\'s birthday'), 'Bugün Kenan’ın doğum günü'); assert.equal(translate('Side with Petra'), 'Petra’nın tarafını tut'); assert.equal(translate('Debt to Lena cleared.'), 'Lena’ya olan borcun kapandı.'); assert.equal(translate('Borrowed from Idris'), 'Idris’ten alınan borç');
});
for (const [code, source] of Object.entries(ALL)) test(`${code}: everything the engine says over a long, busy story has a translation`, () => {
  compile(source, code);
  const missing = new Set(), names = new Set(['Barista', 'Crescent Bank', 'Sugar Nova', 'Bank', 'Tennis', 'Virtual', 'Portret', 'Limit', 'Qumarbaz', 'Uzaqgörən', 'Alverçi', 'CEO']), look = (x) => { x = plain(x || '').trim(); if (/[a-z]{2}/i.test(x) && !names.has(x) && (translate(x) === x || mixed.test(translate(x)))) missing.add(x); };
  for (let seed = 1; seed <= 12; seed++) {
    const s = newGame({ name: 'Test', seed, t: T0 }); s.balance = 3e6; let t = T0;
    const act = (a) => { const r = dispatch(s, a, t); look(r.msg); return r; };
    for (const n of s.npcs) names.add(n.name);
    for (let d = 0; d < 160; d++) {
      t += DAY; advance(s, t); if (s.ended) break; const n = s.npcs[d % s.npcs.length], love = s.love.pool[0];
      act({ type: 'chat', id: n.id, topic: ['hi', 'work', 'joke'][d % 3] }); if (d % 4 === 0) { act({ type: 'hang', id: n.id }); act({ type: 'giftFriend', id: n.id }); act({ type: 'askLoan', id: n.id, amt: 50, weeks: 2 }); }
      act({ type: 'meet' }); if (love) act({ type: 'askOut', id: love.id }); act({ type: 'date', id: ['walk', 'dinner', 'away'][d % 3] }); act({ type: 'talk' }); act({ type: 'giftLove', id: 'flowers' }); act({ type: 'apologise' }); act({ type: 'commit' }); if (d === 120) act({ type: 'split' }); if (d === 125) act({ type: 'reconcile' });
      act({ type: 'act', id: ['rest', 'workout', 'cinema', 'therapy', 'evening', 'trip'][d % 6] }); act({ type: 'barber', cut: 'crop' }); act({ type: 'gym' });
      if (d < BUSINESSES.length) act({ type: 'bizBuy', biz: BUSINESSES[d].id }); const b = s.businesses[d % (s.businesses.length || 1)]; if (b) { act({ type: 'bizPromo', id: b.id }); act({ type: 'bizExpand', id: b.id }); if (d > 100) act({ type: 'bizSell', id: b.id }); }
      const st = STOCKS[d % STOCKS.length].sym; act({ type: 'stockBuy', sym: st, n: 2 }); act({ type: 'stockSell', sym: st, n: 1 }); act({ type: 'itemBuy', kind: ITEMS[d % ITEMS.length].id }); const it = s.items[d % (s.items.length || 1)]; if (it) act(d % 3 ? { type: 'pawn', id: it.id } : { type: 'itemSell', id: it.id });
      act({ type: 'rent', id: RENTALS[d % 4].id }); if (d % 20 === 0) act({ type: 'homeBuy', kind: HOMES[(d / 20) % 3].id }); const p = s.properties[0]; if (p) { act({ type: 'homeLet', id: p.id }); act({ type: 'homeLive', id: p.id }); if (d === 150) act({ type: 'homeSell', id: p.id }); }
      if (d % 30 === 0) { act({ type: 'bank', amt: 1000, months: 12 }); act({ type: 'shark', amt: 200, weeks: 1 }); } act({ type: 'race', kind: d % 2 ? 'dogs' : 'horse', runner: 1, stake: 5 }); act({ type: 'nova', stake: 5 }); if (d > 90) s.balance = Math.min(s.balance, 40);
      for (const [key, e] of Object.entries(EVENTS)) if (e.mk && (d + key.length) % 9 === 0 && s.events.pending.length < 3) { try { spawn(s, t, key, e.mk(s)); } catch { /* not possible right now */ } }
      for (const p of s.events.pending.slice()) { const e = EVENTS[p.key]; look(e.title(p.ctx)); look(e.text(p.ctx)); e.ch.forEach((c) => look(typeof c.l === 'function' ? c.l(p.ctx) : c.l)); if (d % 5) { const c = e.ch[d % e.ch.length], r = act({ type: 'answer', id: p.id, i: d % e.ch.length }); if (r.ok) look(`${typeof c.l === 'function' ? c.l(p.ctx) : c.l}. ${r.msg}`); } }
      s.notes.forEach((x) => look(x.text)); s.ledger.slice(0, 40).forEach((x) => { look(x.text); look(x.cat); }); Object.values(s.chats).forEach((c) => c.forEach((m) => look(m.text)));
    }
  }
  assert.deepEqual([...missing], []);
});

test('two-word league names and all choices of the opening are translated in every language', () => {
  for (const [code, src] of Object.entries(ALL)) { compile(src, code); for (const x of ['Halden Isles League', 'Merrow Coast League winner', 'Kestrel Corner kiosk', 'Betting closes 30 дек · decided 1 янв', 'Leave the room', 'Friday, 16:52']) assert.notEqual(translate(x), x, code + ': ' + x); }
});
