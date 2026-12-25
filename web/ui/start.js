// New game, the opening, the epilogue after buying the company, and the debt crisis ending.
import { app, FN, esc, money, btn, fn, field, choice, val, sheet } from './kit.js';
import { portrait, facePortrait, HAIR, scene } from './art.js';
import { CFG } from '../game/config.js';

let d = { name: 'Alex Reyne', currency: 'USD', g: 'm', skin: 2, hairColor: 0, seek: 'any', step: 0 };
const look = () => ({ g: d.g, skin: d.skin, hc: d.hairColor, hair: d.g === 'f' ? 58 : 26, style: d.g === 'f' ? 'long' : 'side', density: 95, beard: 0 });
export function startScreen(el) {
  el.hidden = false; const sy = CFG.currencies[d.currency];
  if (d.step === 0) { el.innerHTML = `<div class="start"><div class="title-art">${scene(Date.UTC(2026, 5, 1, 21), 0, 0, 0)}<h1>Second Half</h1></div><p class="lead">Yesterday you had a career. Today you have ${sy}10,000 and a reputation in ruins.</p>${btn('New story', fn('step', '1'), 'wide primary')}<p class="muted">For adults. Contains simulated gambling with imaginary money only. Nothing you win here can be paid out.</p></div>`; return; }
  if (d.step === 1) {
    el.innerHTML = `<div class="start form"><h2>Who are you?</h2><div class="row"><div class="face big" id="pv">${portrait(look(), { mood: 60, suit: 1 })}</div><div class="grow">${field('nm', 'Name', `maxlength="24" value="${esc(d.name)}"`)}<small class="muted">Use a made-up name.</small></div></div>${choice('g', [['m', 'Man'], ['f', 'Woman']], d.g)}
<h3>Skin</h3><div class="swatches">${['#f6d3b8', '#e9b893', '#d49b72', '#a86f4a', '#6f4530'].map((c, i) => `<button style="background:${c}" ${fn('skin', String(i))} aria-label="Skin tone ${i + 1}" aria-pressed="${d.skin === i}"></button>`).join('')}</div><h3>Hair</h3><div class="swatches">${HAIR.map((c, i) => `<button style="background:${c}" ${fn('hairc', String(i))} aria-label="Hair colour ${i + 1}" aria-pressed="${d.hairColor === i}"></button>`).join('')}</div>
<h3>Interested in meeting</h3>${choice('seek', [['f', 'Women'], ['m', 'Men'], ['any', 'Everyone']], d.seek)}<h3>Currency</h3>${choice('cur', Object.entries(CFG.currencies).map(([k, v]) => [k, `${v} ${k}`]), d.currency)}<small class="muted">Only the symbol changes. Prices are the same in every currency.</small>${btn('Continue', fn('step', '2'), 'wide primary')}</div>`;
    el.querySelectorAll('#g input').forEach((i) => { i.onchange = () => { grab(); startScreen(el); }; }); return;
  }
  el.innerHTML = `<div class="start story"><h2>Friday, 16:40</h2><p>The meeting lasted four minutes.</p><p>Money was missing at ${CFG.company.name}, and someone had decided it was you. Eight years, ${sy}10,000 a month, a corner desk. Gone. Security carried your box to the lift.</p><p>You did not take a thing. It made no difference. By Monday every recruiter in Port Elara had heard the story, and none of them called back.</p><p>So here you are: a studio flat on Tannery Row, an old car, a few friends who still pick up the phone, and ${sy}10,000.</p><p>You always did have an eye for a match.</p><p class="lead">One day you will buy that company.</p><p class="muted">A day passes every ${Math.round(CFG.clock.dayMs / 60000)} minutes, also while the game is closed.</p>${btn('Begin', fn('begin'), 'wide primary')}</div>`;
}
const grab = () => { d.name = val('nm').trim() || 'Alex Reyne'; d.g = val('g'); d.seek = val('seek'); d.currency = val('cur'); };
const again = () => startScreen(document.getElementById('stage'));
FN.step = (n) => { if (d.step === 1) grab(); d.step = +n; again(); document.getElementById('stage').scrollTop = 0; };
FN.skin = (i) => { grab(); d.skin = +i; again(); }; FN.hairc = (i) => { grab(); d.hairColor = +i; again(); };
FN.begin = async (_, b) => { b.disabled = true; const o = { ...d }; delete o.step; await app.begin(o); d.step = 0; };

export function epilogue() {
  sheet(`<h2>Monday, 09:00</h2><p>The same lift. The same corridor. The guard who once carried your box holds the door.</p><p>"Good morning," he says. "Welcome back."</p><p>On the table lies the file with your name on it, and next to it the transfers that were never yours. The board has already voted to publish both.</p><p>You sit down at the head of the table.</p><p class="lead">You own ${CFG.company.name}. What you do next is up to you.</p><p class="muted">New: a daily betting limit, set to ${money(app.s.limits.daily)}. Change it under Bet, My bets.</p>${btn('Get to work', fn('closeSheet'), 'wide primary')}`);
}
// The cause is an untreated heart condition. No violence, no self-harm, nothing glorified.
export function endScreen(el) {
  const s = app.s, e = s.ended, F = e.friends, me = s.name.split(' ')[0], who = (i) => F[i] || null, say = (f, t) => `<div class="say"><span class="avatar">${facePortrait(f)}</span><p><b>${esc(f.name)}</b>${t}</p></div>`;
  const lines = [];
  if (who(0)) lines.push(say(who(0), `I called on Tuesday. ${me} said everything was under control. I should have driven over.`));
  if (who(1)) lines.push(say(who(1), who(1).tmp > 0.55 ? 'I am angry, if I am honest. We would have helped. Any of us would have.' : 'The doctor had said it a year ago. Rest, less worry, come back for a check-up. Nobody told us.'));
  if (who(0)) lines.push(say(who(0), who(0).gen > 0.5 ? 'You know what I keep thinking about? Not the money. The evening we laughed so hard we missed the last bus.' : 'It was only ever money. I wish I had said that out loud.'));
  if (who(2)) lines.push(say(who(2), 'They never took a thing from that company. Somebody should finish proving it.'));
  if (who(1)) lines.push(say(who(1), 'Then let us do that. Together, this time.'));
  el.hidden = false; el.innerHTML = `<div class="start story ending"><h2>${new Date(e.t).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}</h2><p>The debts passed ${money(CFG.debtCrisis)}. The letters had stopped being opened weeks before, and so had the ones from the clinic.</p><p>${esc(s.name)}'s heart gave out on an ordinary morning. The illness had been there a long time, ignored behind bigger worries.</p><p>It rains at the cemetery. ${F.length ? 'Afterwards, a few people stay behind under one umbrella.' : 'Nobody from the old life comes. A neighbour does, with flowers from her own garden.'}</p>${e.partner ? `<p>${esc(e.partner)} stands a little apart, holding a watch that no longer runs.</p>` : ''}${lines.join('')}<p>They walk to the gate slowly. No one wants to be the first to leave.</p><p class="muted">Debt can feel like something you have to carry alone. You do not. If money or worry is weighing on you in real life, talk to someone you trust, a doctor, or a free debt advice service near you.</p>${btn('Begin a new story', fn('reallyRestart'), 'wide primary')}</div>`;
}
