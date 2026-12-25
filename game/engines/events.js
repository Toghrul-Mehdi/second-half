// Decision events. `w` returns how likely the event is in the current situation (0 = impossible), `mk` builds its details,
// and each choice returns the sentence shown afterwards. The last choice is what happens if the player never answers.
import { M, r2, post, pay, note, mood, clamp, npc, friends, level, say, nid, HOUR, DAY, ok, no } from '../core/state.js';
import { pick, chance, int, range, weighted } from '../core/rng.js';
import { addFriend, lendTo, endFriend } from './social.js';
import { crash, repairCost } from './life.js';
import { valuation, allBiz, typeOf } from './business.js';
import { totalDebt, netWorth } from './finance.js';
import { CFG } from '../config.js';
import { earn } from './career.js';

const fr = (s, f = () => true) => friends(s).filter(f);
const who = (n) => ({ npc: n.id, name: n.name.split(' ')[0], full: n.name });
const later = (s, t, hours, key, ctx) => s.events.queue.push({ at: t + hours * HOUR, key, ctx });
const N = (s, c) => npc(s, c.npc);
const biz = (s) => pick(s, allBiz(s));
const bizC = (b) => ({ biz: b.id, bname: b.name });
const B = (s, c) => allBiz(s).find((b) => b.id === c.biz);
const lift = (b, d) => { if (b) b.health = clamp(b.health + d, 0.6, 1.3); };
const once = (s, key, ready) => (ready && !s.events.cool[key] ? 9 : 0);
const car = (s, c) => s.vehicles.find((v) => v.id === c.car);

export const EVENTS = {
  friendCrash: {
    icon: 'car', w: (s) => fr(s, (n) => n.level > 25).length && 1.2, cd: 40,
    mk: (s) => ({ ...who(pick(s, fr(s, (n) => n.level > 25))), amt: s.balance > 4000 ? 2000 : 500 }),
    title: (c) => `${c.name} had a car accident`, text: (c) => `${c.name} is unhurt, but the repair bill is ${M(c.amt)}. "I hate to ask. Could you help me out?"`,
    ch: [
      { l: 'Give the money', cost: (c) => c.amt, f: (s, t, c) => { const n = N(s, c); n.mem.helped += 2; level(s, n, 16); mood(s, 2); if (n.gen > 0.35) later(s, t, int(s, 300, 900), 'favour', { ...who(n), amt: r2(c.amt * range(s, 0.3, 0.7)) }); return `${c.name} will not forget this.`; } },
      { l: 'Lend the money', cost: (c) => c.amt, f: (s, t, c) => { const n = N(s, c); lendTo(s, t, n, c.amt, 4); level(s, n, 7); return `${c.name} promises to pay you back within four weeks.`; } },
      { l: 'Refuse', f: (s, t, c) => { const n = N(s, c); n.mem.refused++; level(s, n, -5 - n.tmp * 8); say(s, t, n.id, 'I understand. I will find another way.'); return `${c.name} is disappointed.`; } },
    ],
  },
  friendShort: {
    icon: 'users', w: (s) => fr(s, (n) => n.cash < 1500).length && 1.4, cd: 12,
    mk: (s) => ({ ...who(pick(s, fr(s, (n) => n.cash < 1500))), amt: pick(s, [80, 120, 200, 350]) }),
    title: (c) => `${c.name} is short this month`, text: (c) => `"Payday is a week away and my account is empty. Could you spare ${M(c.amt)}?"`,
    ch: [
      { l: 'Lend it', cost: (c) => c.amt, f: (s, t, c) => { const n = N(s, c); lendTo(s, t, n, c.amt, 2); level(s, n, 5); return 'Due back in two weeks.'; } },
      { l: 'Give it', cost: (c) => c.amt, f: (s, t, c) => { const n = N(s, c); n.mem.helped++; level(s, n, 9); return `${c.name} is relieved.`; } },
      { l: 'Say no', f: (s, t, c) => { const n = N(s, c); n.mem.refused++; level(s, n, -3 - n.tmp * 4); return `${c.name} says it is fine. It does not sound fine.`; } },
    ],
  },
  borrowCar: {
    icon: 'car', w: (s) => (s.vehicles.length && fr(s).length ? 1 : 0), cd: 30,
    mk: (s) => { const v = pick(s, s.vehicles); return { ...who(pick(s, fr(s))), car: v.id, cname: `${v.make} ${v.model}` }; },
    title: (c) => `${c.name} wants to borrow your car`, text: (c) => `"Just for the day. I will bring the ${c.cname} back with a full tank."`,
    ch: [
      { l: 'Hand over the keys', f: (s, t, c) => { const n = N(s, c); level(s, n, 5); if (chance(s, 0.45 - n.rel * 0.35)) later(s, t, int(s, 5, 20), 'carBack', { ...c, dmg: int(s, 12, 45) }); return `${c.name} waves and drives off.`; } },
      { l: 'Not this time', f: (s, t, c) => { level(s, N(s, c), -3); return `${c.name} takes the bus.`; } },
    ],
  },
  carBack: {
    icon: 'alert', queued: 1, ok: (s, c) => car(s, c) && !N(s, c)?.ended, on: (s, t, c) => { const v = car(s, c); crash(v, c.dmg); c.fix = repairCost(v); },
    title: (c) => `${c.name} crashed your car`, text: (c) => `Nobody was hurt, but the ${c.cname} is badly dented. Repairs would cost ${M(c.fix)}, and the car is worth less now.`,
    ch: [
      { l: 'Ask for half', f: (s, t, c) => { const n = N(s, c), h = r2(c.fix / 2); if (n.cash >= h && chance(s, 0.35 + n.rel * 0.6)) { n.cash -= h; post(s, t, h, 'Vehicles', `${c.name} paid towards repairs`); earn(s, 'cars', h); level(s, n, -1); return `${c.name} pays ${M(h)} and apologises.`; } level(s, n, -6 - n.tmp * 6); return `${c.name} says there is no money. You argue.`; } },
      { l: 'Demand all of it', f: (s, t, c) => { const n = N(s, c); level(s, n, -10 - n.tmp * 8); if (n.cash >= c.fix && chance(s, 0.2 + n.rel * 0.6)) { n.cash -= c.fix; post(s, t, c.fix, 'Vehicles', `${c.name} paid for repairs`); earn(s, 'cars', c.fix); return `${c.name} pays in full. The mood is cold.`; } if (n.level < 15) endFriend(s, t, n, 'If money matters more to you than people, fine.'); return `${c.name} refuses.`; } },
      { l: 'Let it go', f: (s, t, c) => { level(s, N(s, c), 6); return `"You are a better friend than I deserve," says ${c.name}.`; } },
    ],
  },
  dent: {
    icon: 'car', w: (s) => (s.vehicles.length ? 0.8 : 0), cd: 35, mk: (s) => { const v = pick(s, s.vehicles); return { car: v.id, cname: `${v.make} ${v.model}`, dmg: int(s, 6, 28) }; },
    on: (s, t, c) => { crash(car(s, c), c.dmg); c.fix = repairCost(car(s, c)); },
    title: () => 'Accident at a junction', text: (c) => `A van clipped your ${c.cname} and drove away. You are fine. The repair would cost ${M(c.fix)}.`,
    ch: [{ l: 'Repair it now', net: 'cars', cost: (c) => c.fix, f: (s, t, c) => { const v = car(s, c); if (v) v.damage = 0; return 'The garage does a tidy job.'; } }, { l: 'Leave the damage', f: (s) => { mood(s, -1); return 'It still drives. You can repair it later under Vehicles.'; } }],
  },
  breakdown: {
    icon: 'wrench', w: (s) => (s.vehicles.some((v) => v.now - v.year > 8) ? 1 : 0), cd: 40, mk: (s) => { const v = s.vehicles.find((x) => x.now - x.year > 8); return { car: v.id, cname: v.model, amt: int(s, 90, 340) }; },
    title: (c) => `The ${c.cname} will not start`, text: (c) => `The mechanic wipes her hands. "Starter motor. ${M(c.amt)} and it runs again."`,
    ch: [{ l: 'Pay for the repair', net: 'cars', cost: (c) => c.amt, f: () => 'It starts at the first turn of the key.' }, { l: 'Patch it yourself', f: (s, t, c) => { const v = car(s, c); if (v) v.damage = clamp(v.damage + 14); return 'It runs, but it sounds wrong. The value has dropped.'; } }],
  },
  rentUp: {
    icon: 'home', w: (s) => (s.home.own ? 0 : 0.5), cd: 120, mk: (s) => ({ old: s.home.rent, rent: Math.round(s.home.rent * range(s, 1.05, 1.1)) }),
    title: () => 'Your landlord raises the rent', text: (c) => `From next month the rent goes from ${M(c.old)} to ${M(c.rent)}.`,
    ch: [{ l: 'Negotiate', f: (s, t, c) => { if (s.home.own) return 'You have already moved out.'; if (chance(s, 0.45)) { s.home.rent = Math.round((c.old + c.rent) / 2); return `You agree on ${M(s.home.rent)}.`; } s.home.rent = c.rent; return 'The landlord does not move an inch.'; } }, { l: 'Accept', f: (s, t, c) => { if (!s.home.own) s.home.rent = c.rent; return 'You sign the letter.'; } }],
  },
  refund: {
    icon: 'coins', w: () => 0.7, cd: 45, mk: (s) => ({ amt: int(s, 60, 420) }), title: () => 'A letter from the tax office', text: (c) => `For once it is good news: you paid too much last year and ${M(c.amt)} is coming back.`,
    ch: [{ l: 'Bank it', f: (s, t, c) => { post(s, t, c.amt, 'Unexpected income', 'Tax refund'); return 'The money is in your account.'; } }],
  },
  wallet: {
    icon: 'coins', w: () => 0.5, cd: 80, mk: (s) => ({ amt: int(s, 80, 260) }), title: () => 'A wallet on the pavement', text: (c) => `Inside: ${M(c.amt)} in cash and an ID card with an address three streets away.`,
    ch: [{ l: 'Return it', f: (s, t, c) => { mood(s, 5); if (chance(s, 0.5)) { const r = r2(c.amt * 0.2); post(s, t, r, 'Unexpected income', 'Finder\'s reward'); return `The owner insists on giving you ${M(r)}.`; } return 'The owner is speechless. You walk home lighter.'; } }, { l: 'Keep the cash', f: (s, t, c) => { post(s, t, c.amt, 'Unexpected income', 'Found cash'); mood(s, -4); return 'You were once accused of being a thief. The thought does not leave you.'; } }, { l: 'Walk past', f: () => 'Someone else will find it.' }],
  },
  flood: {
    icon: 'biz', w: (s) => (allBiz(s).length ? 1.1 : 0), cd: 25, mk: (s) => { const b = biz(s); return { ...bizC(b), amt: r2(typeOf(b).price * range(s, 0.015, 0.05)) }; },
    title: (c) => `Burst pipe at ${c.bname}`, text: (c) => `The floor is under water. Fixing it properly costs ${M(c.amt)}. Otherwise business will suffer.`,
    ch: [{ l: 'Fix it properly', net: 'biz', cost: (c) => c.amt, f: () => 'You reopen the next morning.' }, { l: 'Mop up and hope', f: (s, t, c) => { lift(B(s, c), -0.15); return 'Customers notice the smell. Revenue drops.'; } }],
  },
  buzz: {
    icon: 'biz', w: (s) => (allBiz(s).length ? 1.1 : 0), cd: 25, mk: (s) => { const b = biz(s); return { ...bizC(b), amt: r2(typeOf(b).revenue / 365 * range(s, 1, 3)) }; },
    title: (c) => `${c.bname} is the talk of the town`, text: (c) => `A popular reviewer loved it. You took ${M(c.amt)} more than usual.`,
    ch: [{ l: 'Share it with the staff', f: (s, t, c) => { post(s, t, c.amt / 2, 'Unexpected income', `Strong week: ${c.bname}`); earn(s, 'biz', c.amt / 2); lift(B(s, c), 0.13); return 'The team works harder than ever.'; } }, { l: 'Keep it all', f: (s, t, c) => { post(s, t, c.amt, 'Unexpected income', `Strong week: ${c.bname}`); earn(s, 'biz', c.amt); lift(B(s, c), 0.05); return 'A very good week.'; } }],
  },
  wages: {
    icon: 'users', w: (s) => (allBiz(s).length ? 0.8 : 0), cd: 40, mk: (s) => { const b = biz(s); return { ...bizC(b), amt: r2(typeOf(b).salaries * range(s, 0.01, 0.03)) }; },
    title: (c) => `Staff at ${c.bname} want a bonus`, text: (c) => `They have a point: it was a hard season. A fair bonus would be ${M(c.amt)} in total.`,
    ch: [{ l: 'Pay the bonus', net: 'biz', cost: (c) => c.amt, f: (s, t, c) => { lift(B(s, c), 0.07); return 'Morale is up.'; } }, { l: 'Promise it for later', f: (s, t, c) => { lift(B(s, c), -0.03); s.flags.promise = (s.flags.promise || 0) + 1; return 'They have heard that before.'; } }, { l: 'Refuse', f: (s, t, c) => { lift(B(s, c), -0.09); return 'Two people hand in their notice.'; } }],
  },
  offer: {
    icon: 'biz', w: (s) => (s.businesses.some((b) => b.type !== 'holding') ? 0.5 : 0), cd: 60, mk: (s) => { const b = pick(s, s.businesses.filter((x) => x.type !== 'holding')); return { ...bizC(b), amt: r2(valuation(b) * range(s, 1.08, 1.22)) }; },
    title: (c) => `An offer for ${c.bname}`, text: (c) => `An investor will pay ${M(c.amt)} today, more than it is worth on paper.`,
    ch: [{ l: 'Sell', f: (s, t, c) => { const b = B(s, c); if (!b) return 'It is no longer yours to sell.'; if (s.businesses.some((x) => x.type === 'holding') && s.businesses.length <= 6) return 'Your holding company cannot spare it. You decline.'; s.businesses = s.businesses.filter((x) => x !== b); post(s, t, c.amt, 'Business sales', `Sold: ${b.name}`); earn(s, 'biz', c.amt - (b.paid ?? c.amt)); return 'You shake hands.'; } }, { l: 'Keep it', f: () => 'The investor leaves a card.' }],
  },
  birthday: {
    icon: 'heart', w: (s) => (s.love.partner ? 0.9 : 0), cd: 200, mk: (s) => ({ name: s.love.partner.name.split(' ')[0], amt: s.balance > 5000 ? 180 : 60 }),
    title: (c) => `It is ${c.name}'s birthday`, text: () => 'You remembered this morning. What is the plan?',
    ch: [{ l: 'Dinner and a present', cost: (c) => c.amt, f: (s) => { const p = s.love.partner; if (p) p.love = clamp(p.love + 12); mood(s, 3); return 'A perfect evening.'; } }, { l: 'Cook at home', cost: () => 20, f: (s) => { const p = s.love.partner; if (p) p.love = clamp(p.love + (p.gen < 0.5 ? 9 : 6)); return 'You burn the starter and laugh about it.'; } }, { l: 'Say nothing', f: (s) => { const p = s.love.partner; if (p) { p.love = clamp(p.love - 14); p.upset = 1; } return 'The silence that evening is loud.'; } }],
  },
  betTalk: {
    icon: 'heart', w: (s) => (s.love.partner && (s.bets.stats.streak < -2 || totalDebt(s) > 8000) ? 1.6 : 0), cd: 30, mk: (s) => ({ name: s.love.partner.name.split(' ')[0] }),
    title: (c) => `${c.name} is worried about you`, text: () => '"I see you checking scores at night. Is it getting out of hand?"',
    ch: [{ l: 'Promise to bet smaller', f: (s) => { const p = s.love.partner; if (p) p.love = clamp(p.love + 7); s.limits.matchPct = Math.min(s.limits.matchPct, 5); mood(s, 3); return 'You lower your own limit to 5% per match. You can see it under Bet, My bets.'; } }, { l: 'Say you have it under control', f: (s) => { const p = s.love.partner; if (p) p.love = clamp(p.love - 3 - p.tmp * 4); return 'You both know that is only half true.'; } }, { l: 'Get angry', f: (s) => { const p = s.love.partner; if (p) { p.love = clamp(p.love - 11); p.upset = 1; } mood(s, -4); return 'The door closes harder than it needed to.'; } }],
  },
  feud: {
    icon: 'users', w: (s) => (fr(s).length > 2 ? 0.8 : 0), cd: 45, mk: (s) => { const a = pick(s, fr(s)), b = pick(s, fr(s, (n) => n !== a)); return { a: a.id, an: a.name.split(' ')[0], b: b.id, bn: b.name.split(' ')[0] }; },
    title: (c) => `${c.an} and ${c.bn} have fallen out`, text: () => 'Both call you within the hour. Both expect you to agree with them.',
    ch: [{ l: (c) => `Side with ${c.an}`, f: (s, t, c) => { level(s, npc(s, c.a), 7); level(s, npc(s, c.b), -9); return `${c.bn} hangs up.`; } }, { l: (c) => `Side with ${c.bn}`, f: (s, t, c) => { level(s, npc(s, c.b), 7); level(s, npc(s, c.a), -9); return `${c.an} hangs up.`; } }, { l: 'Stay out of it', f: (s, t, c) => { level(s, npc(s, c.a), -2); level(s, npc(s, c.b), -2); return 'Nobody is happy, but nobody is lost.'; } }],
  },
  flu: {
    icon: 'mind', w: (s) => 0.6 + (s.mental < 40 ? 0.6 : 0), cd: 50, mk: (s) => ({ amt: int(s, 30, 70) }), title: () => 'You wake up with a fever', text: (c) => `Everything hurts. A doctor and medicine would cost ${M(c.amt)}.`,
    ch: [{ l: 'See a doctor', cost: (c) => c.amt, f: (s) => { mood(s, -1); return 'Three days later you are back on your feet.'; } }, { l: 'Sleep it off', f: (s) => { mood(s, -6); return 'It takes two miserable weeks.'; } }],
  },
  anxiety: {
    icon: 'mind', w: (s) => (s.mental < 38 ? 4 : 0), cd: 9, mk: (s) => { const n = fr(s).sort((a, b) => b.level - a.level)[0]; return n ? who(n) : {}; },
    title: () => 'Your heart is racing', text: () => 'It is three in the morning. Your thoughts go round and round: money, the accusation, what comes next.',
    ch: [{ l: 'Book a psychologist', cost: () => CFG.therapy, f: (s) => { mood(s, 11); return 'She listens. You sleep that night.'; } }, { l: (c) => (c.name ? `Call ${c.name}` : 'Go for a long walk'), f: (s, t, c) => { const n = c.npc && N(s, c); if (n && n.level > 45) { mood(s, 7); level(s, n, 3); return `${c.name} stays on the line until it gets light.`; } mood(s, 3); return 'It helps a little.'; } }, { l: 'Ignore it', f: (s) => { mood(s, -5); return 'You stare at the ceiling until morning.'; } }],
  },
  pressure: {
    icon: 'alert', w: (s) => (totalDebt(s) > 12000 ? 1.8 : 0), cd: 14, mk: (s) => ({ debt: Math.round(totalDebt(s)) }), title: () => 'Another unknown number', text: (c) => `You owe ${M(c.debt)}. The phone has been ringing all day.`,
    ch: [{ l: 'Pick up and talk', f: (s) => { if (s.credit > 480) { s.credit = clamp(s.credit + 8, 300, 850); mood(s, 2); return 'You agree on a plan. It feels better than hiding.'; } mood(s, -1); return 'The voice is polite and unmoved.'; } }, { l: 'Turn off the phone', f: (s) => { mood(s, -5); s.credit = clamp(s.credit - 6, 300, 850); return 'The quiet does not help.'; } }],
  },
  colleague: {
    icon: 'crown', w: (s) => (!s.flags.evidence && !s.company.owned ? 0.9 : 0), cd: 40, mk: () => ({ amt: 400 }), title: () => 'A message from inside Meridian Vale', text: (c) => `"I know you did not take that money. I can copy the records, but I would lose my job. I need ${M(c.amt)} to get by."`,
    ch: [{ l: 'Pay for the records', cost: (c) => c.amt, f: (s, t) => { s.flags.evidence = 1; later(s, t, int(s, 120, 400), 'settle', { amt: int(s, 1500, 5500) }); mood(s, 6); return 'A folder arrives by courier. Your name is nowhere on the transfers.'; } }, { l: 'Ask them to do the right thing', f: (s, t) => { if (chance(s, 0.35)) { s.flags.evidence = 1; later(s, t, int(s, 120, 400), 'settle', { amt: int(s, 1500, 5500) }); mood(s, 8); return 'An hour later a file lands in your inbox. No message.'; } return 'No reply.'; } }, { l: 'Delete the message', f: (s) => { mood(s, -2); return 'It could have been a trap.'; } }],
  },
  settle: {
    icon: 'crown', queued: 1, ok: (s) => !s.company.owned, title: () => 'Meridian Vale wants to settle', text: (c) => `Their lawyers offer ${M(c.amt)} if you keep the records to yourself.`,
    ch: [{ l: 'Take the money', f: (s, t, c) => { post(s, t, c.amt, 'Unexpected income', 'Settlement'); mood(s, -2); return 'The money is real. So is the silence.'; } }, { l: 'Refuse. You want the company', f: (s) => { mood(s, 12); s.flags.refused = 1; return 'You hang up first. That felt good.'; } }],
  },
  // ---- The road back to Meridian Vale. Each chapter happens once, when the story is ready for it. ----
  stGuard: {
    icon: 'crown', w: (s, t) => once(s, 'stGuard', t - s.createdAt > 2 * DAY), cd: 1e6, mk: () => ({}), title: () => 'The man who carried your box',
    text: () => '"Teodor, from the front desk. I wrote every visitor in my log that week. On the night the money moved, you had signed out at six."',
    ch: [{ l: 'Ask him to keep the log safe', f: (s) => { s.flags.log = 1; mood(s, 6); return '"It is in my locker. Nobody ever looks in there." For the first time in weeks, someone is on your side.'; } }, { l: 'Tell him to stay out of trouble', f: (s) => { mood(s, 2); return '"As you wish. But I know what I saw."'; } }],
  },
  stOffer: {
    icon: 'crown', w: (s) => once(s, 'stOffer', !s.company.owned && netWorth(s) > 40000), cd: 1e6, mk: () => ({}), title: () => 'Lunch with Victor Sorn',
    text: () => 'The finance director of Meridian Vale orders for you both. "Come back. Half the salary. You sign a page that says it was a mistake of yours, and we all move on."',
    ch: [{ l: 'Ask why he is so nervous', f: (s) => { s.flags.sorn = 1; mood(s, 5); return 'He folds his napkin twice. "Who says I am nervous?" You have your answer.'; } }, { l: 'Leave him with the bill', f: (s) => { mood(s, 8); return 'You walk out into the sun. He is still holding the pen.'; } }, { l: 'Say you will think about it', f: (s) => { mood(s, -3); return 'You think about it all night. In the morning you tear the page in half.'; } }],
  },
  stPress: {
    icon: 'crown', w: (s) => once(s, 'stPress', !s.company.owned && !!(s.flags.evidence || s.flags.log) && netWorth(s) > 200000), cd: 1e6, mk: () => ({}), title: () => 'A reporter has questions',
    text: () => '"Mara Quill, Elara Courier. Three people lost their jobs the year you did. Same story, same signature. Will you talk to me?"',
    ch: [{ l: 'Tell her everything', f: (s) => { s.flags.press = 1; mood(s, 10); s.credit = clamp(s.credit + 20, 300, 850); return 'The article runs on Sunday. On Monday two old colleagues write to say they are sorry.'; } }, { l: 'Not until you own the company', f: (s) => { mood(s, 3); return '"Then I will wait," she says. "I am good at waiting."'; } }],
  },
  stBoard: {
    icon: 'crown', w: (s) => once(s, 'stBoard', !s.company.owned && netWorth(s) > 1500000), cd: 1e6, mk: () => ({}), title: () => 'A call from the board',
    text: () => '"Helena Marsh, board of Meridian Vale. We are losing people faster than money. If someone serious made an offer, I would not stand in the way."',
    ch: [{ l: 'Tell her the offer is coming', f: (s) => { s.flags.board = 1; mood(s, 7); return '"Good," she says. "Bring your own chair. The old one squeaks."'; } }, { l: 'Ask what she knew back then', f: (s) => { mood(s, 2); return 'A long silence. "Not enough. And I did not ask. I have to live with that."'; } }],
  },
  stSorn: {
    icon: 'crown', w: (s) => once(s, 'stSorn', s.company.owned), cd: 1e6, mk: () => ({}), title: () => 'Victor Sorn is waiting outside your office',
    text: () => 'The transfers carry his signature. He looks smaller than you remember. "What happens now?"',
    ch: [{ l: 'Hand the records to the prosecutor', f: (s) => { mood(s, 8); if (s.company.owned) lift(s.company, 0.05); return 'He is led past the front desk. Teodor holds the door, as he does for everyone.'; } }, { l: 'Let him resign and tell the truth', f: (s) => { mood(s, 5); if (s.company.owned) lift(s.company, 0.08); return 'He reads it aloud to the whole staff. It takes four minutes.'; } }, { l: 'Keep him where you can see him', f: (s) => { mood(s, -4); if (s.company.owned) lift(s.company, -0.06); return 'The staff notice. Nobody says anything, which says enough.'; } }],
  },
  newFriend: {
    icon: 'users', w: (s) => (friends(s).length < 4 ? 3 : friends(s).length < 8 ? 0.7 : 0), cd: 15, mk: (s) => ({ place: pick(s, ['the bus stop', 'a café', 'the launderette', 'the park']) }), title: () => 'A conversation with a stranger', text: (c) => `You get talking at ${c.place}, and an hour is gone.`,
    ch: [{ l: 'Swap numbers', f: (s, t) => { const n = addFriend(s, t, int(s, 28, 45)); say(s, t, n.id, 'Nice talking to you earlier. This is my number.'); mood(s, 3); return `${n.name} is now in your contacts.`; } }, { l: 'Say goodbye', f: () => 'You never learn their name.' }],
  },
  wedding: {
    icon: 'heart', w: (s) => (fr(s, (n) => n.level > 45).length ? 0.6 : 0), cd: 70, mk: (s) => ({ ...who(pick(s, fr(s, (n) => n.level > 45))), amt: 120 }), title: (c) => `${c.name} is getting married`, text: () => 'You are invited. Everyone will be there.',
    ch: [{ l: 'Go, with a proper gift', cost: (c) => c.amt, f: (s, t, c) => { const n = N(s, c); n.status = 'Married'; level(s, n, 10); mood(s, 5); return 'You dance until your feet hurt.'; } }, { l: 'Send a card', cost: () => 5, f: (s, t, c) => { const n = N(s, c); n.status = 'Married'; level(s, n, -1); return `${c.name} writes back: "Shame you could not come."`; } }, { l: 'Do not answer', f: (s, t, c) => { const n = N(s, c); n.status = 'Married'; level(s, n, -10); return 'Your chair stays empty.'; } }],
  },
  scheme: {
    icon: 'coins', w: (s) => (fr(s, (n) => n.risk > 0.55).length && s.balance > 1500 ? 0.8 : 0), cd: 60, mk: (s) => ({ ...who(pick(s, fr(s, (n) => n.risk > 0.55))), amt: Math.max(300, Math.round(s.balance * 0.06 / 50) * 50) }), title: (c) => `${c.name} has a sure thing`, text: (c) => `"Imported coffee machines. Put in ${M(c.amt)} and we double it in two weeks."`,
    ch: [{ l: 'Invest', cost: (c) => c.amt, f: (s, t, c) => { later(s, t, int(s, 200, 340), 'schemeEnd', { ...c, win: chance(s, 0.38) }); level(s, N(s, c), 4); return 'You hand over the money and hope.'; } }, { l: 'Warn them', f: (s, t, c) => { const n = N(s, c); level(s, n, n.tmp > 0.6 ? -4 : 3); return n.tmp > 0.6 ? '"You sound like my mother."' : '"Maybe you are right."'; } }, { l: 'Decline', f: () => '"Your loss!"' }],
  },
  schemeEnd: {
    icon: 'coins', queued: 1, title: (c) => (c.win ? 'The coffee machines sold' : 'The coffee machines never arrived'), text: (c) => (c.win ? `${c.name} can hardly believe it. Your share is ${M(r2(c.amt * 2))}.` : `The supplier has vanished, and so has your ${M(c.amt)}. ${c.name} is devastated.`),
    ch: [{ l: 'Take it in', f: (s, t, c) => { const n = N(s, c); if (c.win) { post(s, t, c.amt * 2, 'Unexpected income', 'Coffee machine deal'); if (n && !n.ended) level(s, n, 5); mood(s, 3); return 'It actually worked.'; } mood(s, -3); if (n && !n.ended) level(s, n, 2); return 'You tell each other it could have been worse.'; } }],
  },
  favour: {
    icon: 'users', queued: 1, ok: (s, c) => N(s, c) && !N(s, c).ended, title: (c) => `${c.name} returns the favour`, text: (c) => `"You were there when I needed it. Things are better now." There is ${M(c.amt)} in the envelope.`,
    ch: [{ l: 'Accept', f: (s, t, c) => { post(s, t, c.amt, 'Unexpected income', `From ${c.name}`); level(s, N(s, c), 4); mood(s, 4); return 'You hug.'; } }, { l: 'Give it back', f: (s, t, c) => { level(s, N(s, c), 9); mood(s, 5); return 'That is what friends are for.'; } }],
  },
};

export function spawn(s, t, key, ctx) {
  const e = EVENTS[key]; if (e.ok && !e.ok(s, ctx)) return;
  if (e.on) e.on(s, t, ctx);
  s.events.pending.push({ id: nid(s), key, ctx, t, exp: t + 72 * HOUR });
  s.events.cool[key] = t; note(s, t, e.icon, e.title(ctx));
}
export function eventsHour(s, t) {
  for (const p of s.events.pending.slice()) if (t >= p.exp) resolve(s, t, p, EVENTS[p.key].ch.length - 1, true);
  for (const q of s.events.queue.slice()) if (t >= q.at) { s.events.queue = s.events.queue.filter((x) => x !== q); spawn(s, t, q.key, q.ctx); }
  if (t < s.events.next || s.events.pending.length >= 3) return;
  s.events.next = t + int(s, 9, 30) * HOUR;
  const pool = Object.entries(EVENTS).filter(([k, e]) => !e.queued && t - (s.events.cool[k] || -1e15) > e.cd * DAY && !s.events.pending.some((p) => p.key === k)).map(([k, e]) => [k, +e.w(s, t) || 0]).filter((x) => x[1] > 0);
  const total = pool.reduce((a, x) => a + x[1], 0);
  if (!pool.length || !chance(s, Math.min(1, total / 5))) return;
  const [key] = weighted(s, pool, (x) => x[1]); spawn(s, t, key, EVENTS[key].mk(s));
}
function resolve(s, t, p, i, auto) {
  const e = EVENTS[p.key], c = e.ch[i]; if (!c) return no('Choose an answer.');
  const missing = p.ctx.npc && !p.key.startsWith('scheme') && (!npc(s, p.ctx.npc) || npc(s, p.ctx.npc).ended);
  if (missing) { s.events.pending = s.events.pending.filter((x) => x !== p); return ok('That no longer matters.'); }
  const cost = c.cost ? c.cost(p.ctx) : 0;
  if (cost && !pay(s, t, cost, 'Life events', e.title(p.ctx))) return no('Not enough money for that.');
  if (cost && c.net) earn(s, c.net, -cost);
  s.events.pending = s.events.pending.filter((x) => x !== p);
  const out = c.f(s, t, p.ctx);
  s.events.log.unshift({ t, key: p.key, title: e.title(p.ctx), did: typeof c.l === 'function' ? c.l(p.ctx) : c.l, out, ...(auto ? { auto: 1 } : {}) });
  if (s.events.log.length > 40) s.events.log.length = 40;
  if (auto) note(s, t, e.icon, `${e.title(p.ctx)}: you did not answer in time.`);
  return ok(out);
}
export function answer(s, t, { id, i }) {
  const p = s.events.pending.find((x) => x.id === id); return p ? resolve(s, t, p, +i) : no('That moment has passed.');
}
