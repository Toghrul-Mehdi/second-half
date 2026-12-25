// Virtual games. The engine has already decided and saved the result; this file only shows it.
import { app, FN, esc, money, signed, tone, btn, card, fn, go, back, field, item, date, time } from './kit.js';
import { icon, sweet } from './art.js';
import { virtualLimit, NOVA_PAY, NOVA_GROW, NOVA } from '../game/engines/virtual.js';
import { seeded } from '../game/core/rng.js';

const SILK = ['#ff5d7d', '#4d9bff', '#3df0b4', '#ffc44d', '#c18bff', '#ff8f3d', '#e8ecff', '#38d5e8'];
const TRAP = ['#e0322f', '#2a62d8', '#f3f4ff', '#14141c', '#f28a1c', '#8d9097']; // greyhound jackets, traps 1 to 6
const NAME = { horse: 'Horse racing', dogs: 'Greyhound racing', nova: 'Sugar Nova' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const stakeBox = (s, t, g) => { const m = virtualLimit(s, t, g), v = Math.min(m, app.ui.vs || 10); return `${field('vstake', `Stake (up to ${money(m)})`, `type="number" inputmode="decimal" min="1" step="any" value="${Math.floor(v)}" data-input="vs"`)}<div class="chips">${[10, 25, 50].map((x) => btn(money(x), fn('vset', String(x)))).join('')}${btn('Max', fn('vset', String(Math.floor(m))))}</div>`; };
FN.vs = (v) => { app.ui.vs = +v || 0; };
FN.vset = (v) => { app.ui.vs = +v; document.getElementById('vstake').value = v; };

export function gamesScreen(s, t, g) {
  if (g === 'nova') return novaScreen(s, t);
  if (g === 'horse' || g === 'dogs') {
    const c = s.virtual.cards[g], sel = app.ui.runner?.id === c.id ? app.ui.runner.i : -1;
    return `${back('bet/virtual', NAME[g])}${card(`<p class="muted">Pick the winner of the next race. The race starts when you place your bet.</p>${c.runners.map((r, i) => `<button class="runner" aria-pressed="${sel === i}" ${fn('runner', { id: c.id, i })}><i class="silk" style="background:${(g === 'horse' ? SILK : TRAP)[i]};color:${i === 2 || (g === 'horse' && [3, 6, 7].includes(i)) ? '#0f1130' : '#fff'}">${i + 1}</i><span class="grow">${r.name}</span><b class="num">${r.odds.toFixed(2)}</b></button>`).join('')}`)}${card(`${stakeBox(s, t, g)}${btn(sel < 0 ? 'Pick a runner' : `Start race: ${c.runners[sel].name}`, fn('race', g) + (sel < 0 ? ' disabled' : ''), 'wide primary')}`)}`;
  }
  const v = s.virtual;
  return `<p class="muted pad">Simulated games to pass the time between matches. They use your normal balance. Over many rounds, each returns about 93 to 94 of every 100 staked, so the house wins in the long run.</p>${item('horse', NAME.horse, '8 runners, new odds every race', icon('next'), go('bet/virtual/horse'))}${item('dog', NAME.dogs, '6 dogs, traps 1 to 6', icon('next'), go('bet/virtual/dogs'))}${item('candy', NAME.nova, 'Groups of five burst and cascade', icon('next'), go('bet/virtual/nova'))}
${card(`<div class="stats"><div class="stat"><span>Rounds</span><b>${v.n}</b></div><div class="stat"><span>Staked</span><b>${money(v.wagered, true)}</b></div><div class="stat"><span>Result</span><b class="${tone(v.returned - v.wagered)}">${signed(v.returned - v.wagered, true)}</b></div></div>`)}${v.history.slice(0, 12).map((h) => `<div class="row line-row"><span>${NAME[h.game]}<br><small class="muted">${esc(h.info)} · ${date(h.t)} ${time(h.t)}</small></span><b class="num ${tone(h.ret - h.stake)}">${signed(h.ret - h.stake)}</b></div>`).join('')}`;
}
FN.runner = (a) => { app.ui.runner = JSON.parse(a); app.refresh(); };
FN.race = (kind) => app.act({ type: 'race', kind, runner: app.ui.runner.i, stake: +document.getElementById('vstake').value });

// ---- Race drawing ----
function horse(c, x, y, k, ph, col, coat, n) {
  c.save(); c.translate(x, y); c.scale(k, k); const s = Math.sin(ph), q = Math.cos(ph); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = coat[1]; c.lineWidth = 4.5;
  for (const [hx, p, f] of [[-17, 0, 1], [-13, 0.9, 1], [15, 2.6, -1], [19, 3.4, -1]]) { const a = Math.sin(ph + p) * 0.9, kx = hx + Math.sin(a) * 11, ky = 15 + Math.cos(a) * 3, b = a - f * (0.5 + 0.5 * Math.cos(ph + p)) * 0.9; c.beginPath(); c.moveTo(hx, 4); c.lineTo(kx, ky); c.lineWidth = 4.5; c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(b) * 13, ky + Math.cos(b) * 11); c.stroke(); }
  c.rotate(s * 0.035); c.fillStyle = coat[0]; c.beginPath(); c.moveTo(-25, -4); c.bezierCurveTo(-25, -15, -8, -11, 2, -11); c.bezierCurveTo(12, -12, 22, -13, 25, -3); c.bezierCurveTo(26, 6, 14, 9, 2, 8); c.bezierCurveTo(-8, 7, -14, 10, -21, 7); c.closePath(); c.fill();
  const hd = q * 2; c.beginPath(); c.moveTo(14, -9); c.lineTo(32 + hd, -27); c.lineTo(37 + hd, -31); c.lineTo(38 + hd, -27); c.lineTo(50 + hd, -19); c.lineTo(48 + hd, -14); c.lineTo(38 + hd, -17); c.lineTo(25, 1); c.closePath(); c.fill();
  c.strokeStyle = coat[1]; c.lineWidth = 3.5; c.beginPath(); c.moveTo(33 + hd, -28); c.quadraticCurveTo(22, -24, 14, -11); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(-24, -6); c.quadraticCurveTo(-36, -10 + s * 3, -43, 1 + s * 5); c.stroke();
  c.fillStyle = '#0b0e2a'; c.beginPath(); c.arc(40 + hd, -24, 1.4, 0, 7); c.fill();
  c.fillStyle = '#e8ecff'; c.fillRect(-7, -12, 14, 9); c.fillStyle = '#0f1130'; c.font = '700 8px sans-serif'; c.textAlign = 'center'; c.fillText(n, 0, -4.5);
  c.strokeStyle = '#f4f5ff'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -14); c.lineTo(8, -9); c.stroke(); c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.moveTo(-1, -17); c.lineTo(10, -25 + q); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(9, -23); c.lineTo(20, -17); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(15, -29 + q, 4.8, 0, 7); c.fill(); c.restore();
}
function hound(c, x, y, k, ph, col, coat, n) {
  c.save(); c.translate(x, y); c.scale(k, k); const g = Math.sin(ph), st = 0.5 + 0.5 * g; c.lineCap = 'round'; c.lineJoin = 'round'; const L = 20 + st * 5, up = (1 - st) * 5; // double-suspension gallop: the back folds and stretches
  const leg = (hx, a, w, cl) => { c.strokeStyle = cl; c.lineWidth = w; const kx = hx + Math.sin(a) * 10, ky = 4 + Math.cos(a) * 8; c.beginPath(); c.moveTo(hx, 1); c.lineTo(kx, ky); c.lineTo(kx + Math.sin(a * 1.35) * 9, ky + Math.cos(a) * 7); c.stroke(); };
  leg(-L + 5, -1.25 * g - 0.1, 2.6, coat[1]); leg(L - 6, 1.25 * g + 0.1, 2.4, coat[1]); leg(-L + 3, -1.35 * g + 0.12, 3, coat[0]); leg(L - 8, 1.35 * g - 0.12, 2.6, coat[0]);
  c.fillStyle = coat[0]; c.beginPath(); c.moveTo(-L, -3); c.bezierCurveTo(-L + 4, -9, -6, -11 - up, 4, -9 - up * 0.6); c.bezierCurveTo(L - 8, -9, L, -8, L + 1, -3); c.bezierCurveTo(L, 5, L - 8, 7, L - 13, 5); c.bezierCurveTo(2, 2, -4, -2, -10, 1); c.bezierCurveTo(-14, 5, -L, 5, -L, -3); c.fill();
  c.beginPath(); c.moveTo(L - 6, -8); c.quadraticCurveTo(L + 5, -14, L + 11, -16); c.quadraticCurveTo(L + 16, -17, L + 27, -10); c.lineTo(L + 26, -8.5); c.lineTo(L + 14, -9.5); c.quadraticCurveTo(L + 7, -6, L + 1, 0); c.closePath(); c.fill(); c.fillStyle = coat[1]; c.beginPath(); c.moveTo(L + 12, -15.5); c.lineTo(L + 5, -17); c.lineTo(L + 9, -12.5); c.fill(); c.fillStyle = '#0b0e2a'; c.beginPath(); c.arc(L + 16, -13.2, 1, 0, 7); c.arc(L + 26.5, -9.4, 1.2, 0, 7); c.fill();
  c.strokeStyle = coat[1]; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-L, -2); c.quadraticCurveTo(-L - 9, 4, -L - 17, 1 + g * 3); c.stroke();
  c.fillStyle = col; c.beginPath(); c.moveTo(-7, -10.5 - up); c.quadraticCurveTo(4, -11 - up, L - 6, -9); c.lineTo(L - 7, 3); c.quadraticCurveTo(4, 2, -5, -1); c.closePath(); c.fill(); if (n === 6) { c.strokeStyle = '#111'; c.lineWidth = 2; for (const z of [-3, 2, 7]) { c.beginPath(); c.moveTo(z, -10.5 - up * 0.8); c.lineTo(z, 1); c.stroke(); } c.fillStyle = '#c4212b'; c.fillRect(1, -9 - up * 0.4, 8, 9); }
  c.fillStyle = n === 3 || n === 5 ? '#111' : '#fff'; c.font = '700 8px sans-serif'; c.textAlign = 'center'; c.fillText(n, 5, -2 - up * 0.4); c.restore();
}
const COATS = { horse: [['#7a4527', '#4a2815'], ['#54301f', '#2f1a10'], ['#a5673a', '#6d3f20'], ['#38333f', '#201d26'], ['#b9b4bf', '#87828e'], ['#8a5230', '#54301b'], ['#63402c', '#3a2417'], ['#c09365', '#8a6339']], dogs: [['#77788a', '#565767'], ['#c79a6a', '#96704a'], ['#3b3a47', '#24232d'], ['#d8c3a5', '#a99478'], ['#8c6a50', '#614733'], ['#a4a5b5', '#777889']] };
export function playRace(r) {
  const el = document.getElementById('stage'), D = r.kind === 'dogs', N = r.runners.length, rnd = seeded(r.seed), base = D ? 8.5 : 11; el.hidden = false;
  el.innerHTML = `<div class="race"><h2>${NAME[r.kind]}</h2><p class="muted">Your pick: <b>${r.runner + 1}. ${r.runners[r.runner].name}</b> at ${r.runners[r.runner].odds.toFixed(2)}</p><canvas id="track" aria-label="Race animation"></canvas><ol id="order"></ol><div id="raceEnd">${btn('Skip to the result', fn('skipRace'), 'wide ghost')}</div></div>`;
  const cv = el.querySelector('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, laneH = D ? 38 : 40, H = N * laneH + 74; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
  // Finishing times follow the order the engine drew; pace varies along the way.
  let at = base; const fin = Array(N); r.order.forEach((i, k) => { if (k) at += 0.07 + rnd() * 0.22; fin[i] = at; });
  const wob = fin.map(() => [rnd() * 6.3, rnd() * 6.3, 0.012 + rnd() * 0.022, rnd() * 6.3]);
  const pos = (i, t) => { const u = t / fin[i]; if (u >= 1) return 1 + 0.014 * (1 - Math.exp((1 - u) * 30)); const e = u < 0.06 ? u * u / 0.12 : u - 0.03 * (1 - (u - 0.06) / 0.94); return e + Math.sin(u * Math.PI) * wob[i][2] * (Math.sin(u * 5 + wob[i][0]) + 0.6 * Math.sin(u * 11 + wob[i][1])); };
  const len = D ? 3000 : 4200, k = Math.min(0.92, W / 440); let start = null, over = false, lastList = 0, raf;
  const scenery = Array.from({ length: 40 }, () => [rnd(), rnd(), rnd()]);
  function draw(t) {
    const p = fin.map((_, i) => pos(i, t) * len), lead = Math.min(len + 60, Math.max(...p)), cam = Math.max(-60, lead - W * 0.68), g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, '#12154a'); g.addColorStop(1, '#4a2f86'); c.fillStyle = g; c.fillRect(0, 0, W, 62);
    for (const [a, b, h] of scenery) { const x = ((a * 2400 - cam * 0.25) % 1200 + 1200) % 1200 - 60; c.fillStyle = '#1a1b52'; c.fillRect(x, 48 - h * 26, 14 + b * 26, 40); if (b > 0.7) { c.fillStyle = '#ffd98a'; c.fillRect(x + 5, 40 - h * 16, 3, 4); } }
    c.fillStyle = D ? '#a98352' : '#1f6b46'; c.fillRect(0, 58, W, H - 58);
    for (let x = -((cam % 120) + 120) % 120 - 60; x < W + 60; x += 120) { c.fillStyle = D ? 'rgba(80,50,20,.16)' : 'rgba(255,255,255,.055)'; c.fillRect(x, 62, 60, H - 62); }
    c.strokeStyle = '#eef0ff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 58); c.lineTo(W, 58); c.stroke(); for (let x = -((cam % 60) + 60) % 60; x < W; x += 60) { c.beginPath(); c.moveTo(x, 58); c.lineTo(x, 68); c.stroke(); }
    const fx = len - cam + 40 * k; if (fx < W + 20) for (let y = 62, z = 0; y < H; y += 8, z++) { c.fillStyle = z % 2 ? '#fff' : '#111'; c.fillRect(fx, y, 5, 8); c.fillStyle = z % 2 ? '#111' : '#fff'; c.fillRect(fx + 5, y, 5, 8); }
    if (D) { const lx = Math.min(len + 260, lead + 130) - cam; c.fillStyle = '#ffc44d'; c.beginPath(); c.ellipse(lx, 72, 9, 5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(lx - 7, 66, 2, 5, -0.4, 0, 7); c.fill(); }
    for (let i = 0; i < N; i++) { const y = 62 + laneH * (i + 0.62), x = p[i] - cam; if (i === r.runner) { c.fillStyle = 'rgba(255,196,77,.16)'; c.fillRect(0, y - laneH * 0.62, W, laneH); } if (x < -60) { c.fillStyle = '#fff'; c.font = '700 11px sans-serif'; c.textAlign = 'left'; c.fillText(`‹ ${i + 1}`, 6, y); continue; }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + 25 * k * (D ? 0.8 : 1), 28 * k, 3, 0, 0, 7); c.fill(); (D ? hound : horse)(c, x, y, k * (D ? 1.12 : 1), t * (D ? 17 : 14) * Math.min(1, t * 2 + 0.05) + wob[i][3], (D ? TRAP : SILK)[i], COATS[r.kind][i], i + 1); }
  }
  function list(t) { const o = fin.map((_, i) => i).sort((a, b) => pos(b, t) - pos(a, t)).slice(0, 3); el.querySelector('#order').innerHTML = o.map((i) => `<li class="${i === r.runner ? 'me' : ''}">${i + 1}. ${r.runners[i].name}</li>`).join(''); }
  function end() {
    if (over) return; over = true; cancelAnimationFrame(raf); const T = at + 0.35; draw(T); const won = r.ret > 0;
    el.querySelector('#order').innerHTML = r.order.slice(0, 3).map((i) => `<li class="${i === r.runner ? 'me' : ''}">${i + 1}. ${r.runners[i].name}</li>`).join('');
    el.querySelector('#raceEnd').innerHTML = `<div class="outcome ${won ? 'win' : ''}"><b>${won ? `${r.runners[r.runner].name} wins it` : `${r.runners[r.order[0]].name} wins`}</b><span class="num">${signed(r.ret - r.stake)}</span></div>${btn('Next race', fn('leaveRace'), 'wide primary')}`;
  }
  function frame(ts) { if (over || !cv.isConnected) return; start ??= ts; const t = (ts - start) / 1000; draw(t); if (t - lastList > 0.3) { lastList = t; list(t); } if (t > at + 0.35) end(); else raf = requestAnimationFrame(frame); }
  FN.skipRace = end; draw(0.001); if (calm()) end(); else { raf = requestAnimationFrame(frame); setTimeout(end, (at + 3) * 1000); }
}
FN.leaveRace = () => { document.getElementById('stage').hidden = true; document.getElementById('stage').innerHTML = ''; app.render(); };

// ---- Sugar Nova ----
const grid = (g, burst = []) => g.map((k, i) => `<i class="cell${burst.includes(i) ? ' burst' : ''}" style="--y:${Math.floor(i / NOVA.size)}">${sweet(k)}</i>`).join('');
const REST = [0, 1, 2, 3, 4, 5, 3, 5, 0, 4, 1, 2, 4, 2, 5, 1, 0, 3, 1, 0, 3, 2, 5, 4, 2, 4, 1, 5, 3, 0, 5, 3, 4, 0, 2, 1];
function novaScreen(s, t) {
  return `${back('bet/virtual', NAME.nova)}<div class="nova"><div class="nova-top row"><span id="ntext">Groups of five or more burst</span><b class="num" id="nwin">${money(0)}</b></div><div class="nova-grid" id="ngrid">${grid(app.ui.nova || REST)}</div></div>${card(`${stakeBox(s, t, 'nova')}${btn('Drop the sweets', fn('nova') + ' id="ngo"', 'wide primary')}`)}
${card(`<h3>What a group pays</h3><p class="muted">Times your stake. Each further cascade in a round adds half again.</p><table><thead><tr><th></th>${[5, 6, 8, 10, 12].map((n) => `<th class="num">${n}${n === 12 ? '+' : ''}</th>`).join('')}</tr></thead><tbody>${NOVA_PAY.map((v, i) => `<tr><td>${sweet(i)}</td>${[5, 6, 8, 10, 12].map((n) => `<td class="num">${(v * NOVA_GROW[n] * NOVA.scale).toFixed(1)}</td>`).join('')}</tr>`).join('')}</tbody></table>`)}`;
}
FN.nova = () => { if (!app.ui.novaBusy) app.act({ type: 'nova', stake: +document.getElementById('vstake').value }, false); };
export async function playNova(r) {
  const $ = (i) => document.getElementById(i), g = $('ngrid'); app.ui.nova = r.end; if (!g) return;
  app.ui.novaBusy = 1; $('ngo').disabled = true; const nap = (ms) => new Promise((k) => setTimeout(k, calm() ? ms / 3 : ms)), bal = document.querySelector('.balance b'), final = bal.textContent; bal.textContent = '···';
  let sum = 0; const show = (x, b) => { g.innerHTML = grid(x, b); };
  g.className = 'nova-grid drop'; show(r.steps[0]?.grid || r.end); await nap(620);
  for (let i = 0; i < r.steps.length && $('ngrid') === g; i++) {
    const st = r.steps[i]; g.className = 'nova-grid'; show(st.grid, st.burst); sum += st.win * r.stake; $('nwin').textContent = money(Math.round(sum * 100) / 100); $('ntext').innerHTML = i ? `Cascade ×${st.mult}` : 'Burst!';
    const m = st.burst.reduce((a, c) => [a[0] + c % 6, a[1] + Math.floor(c / 6)], [0, 0]).map((v) => (v / st.burst.length + 0.5) / 6 * 100); g.insertAdjacentHTML('beforeend', `<b class="pop num" style="left:${m[0]}%;top:${m[1]}%">+${money(Math.round(st.win * r.stake * 100) / 100)}</b>${Array.from({ length: 10 }, (_, k) => `<u class="spark" style="left:${m[0]}%;top:${m[1]}%;--a:${k * 36}deg"></u>`).join('')}`); await nap(720);
    g.className = 'nova-grid drop'; show(r.steps[i + 1]?.grid || r.end); await nap(480);
  }
  app.ui.novaBusy = 0; if ($('ngrid') === g) { $('ntext').textContent = r.ret > r.stake ? `Won ${money(r.ret)}` : r.ret ? `${money(r.ret)} back` : 'No match this time'; $('nwin').textContent = money(r.ret); $('ngo').disabled = false; } const b2 = document.querySelector('.balance b'); if (b2.textContent === '···') b2.textContent = final;
}
