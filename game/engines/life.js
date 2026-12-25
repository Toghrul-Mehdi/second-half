import { CFG } from '../config.js';
import { r2, post, pay, charge, note, mood, clamp, sum, HOUR, WEEK, yearOf, addMonths, nid, friends, level, dayKey, ok, no } from '../core/state.js';
import { int, range, normal, pick } from '../core/rng.js';
import { RENTALS, HOMES, CARS, ITEMS } from '../data/catalog.js';
import { totalDebt } from './finance.js';
import { earn } from './career.js';

// ---- Vehicles: value depends on make, model, year and damage ----
const soundValue = (v) => CARS[v.model_id].base * Math.max(0.06, 0.88 ** Math.max(0, v.now - v.year)) * (1 - Math.min(0.3, v.accidents * 0.08));
export const carValue = (v) => r2(soundValue(v) * (1 - v.damage / 100 * 0.6));
export const repairCost = (v) => (v.damage >= 1 ? r2(Math.max(40, CARS[v.model_id].base * 0.0016 * v.damage)) : 0);
const LET = 'ABCDEFGHKLMNPRST';
export function makeCar(s, t, minAge, maxAge, pool = CARS) {
  const c = pick(s, pool), now = yearOf(t);
  return { id: nid(s), model_id: c.id, make: c.make, model: c.model, year: now - int(s, minAge, maxAge), now, damage: 0, accidents: 0, plate: `${int(s, 10, 99)}-${LET[int(s, 0, 15)]}${LET[int(s, 0, 15)]}-${int(s, 100, 999)}` };
}
export const askPrice = (v) => r2(carValue(v) * 1.08);
export function stockLot(s, t) { s.market = { cars: Array.from({ length: 7 }, () => makeCar(s, t, 0, 14)), t }; }
export function buyCar(s, t, { id }) {
  const v = s.market.cars.find((x) => x.id === id); if (!v) return no('That car has been sold.');
  if (s.vehicles.length >= 12) return no('Your garage is full.');
  if (!pay(s, t, askPrice(v), 'Vehicles', `Bought: ${v.make} ${v.model}`)) return no('Not enough money.');
  v.paid = askPrice(v);
  s.market.cars = s.market.cars.filter((x) => x !== v); s.vehicles.push(v); mood(s, 3); return ok(`The ${v.model} is yours.`);
}
export function sellCar(s, t, { id }) {
  const v = s.vehicles.find((x) => x.id === id); if (!v) return no('You do not own that car.');
  s.vehicles = s.vehicles.filter((x) => x !== v); const got = r2(carValue(v) * 0.95); post(s, t, got, 'Vehicles', `Sold: ${v.make} ${v.model}`); earn(s, 'cars', got - (v.paid ?? got)); return ok('Car sold.');
}
export function fixCar(s, t, { id }) {
  const v = s.vehicles.find((x) => x.id === id); if (!v || !repairCost(v)) return no('Nothing to repair.');
  if (!pay(s, t, repairCost(v), 'Vehicles', `Repair: ${v.make} ${v.model}`)) return no('Not enough money.');
  earn(s, 'cars', -repairCost(v)); v.damage = 0; return ok('Repaired.');
}
export function crash(v, dmg) { v.damage = clamp(v.damage + dmg); v.accidents++; }

// ---- Belongings ----
export const itemValue = (it) => r2(ITEMS.find((x) => x.id === it.kind).price * 0.7);
export function buyItem(s, t, { kind }) {
  const c = ITEMS.find((x) => x.id === kind); if (!c) return no('Not for sale.');
  if (s.items.some((x) => x.kind === kind)) return no('You already have one.');
  if (!pay(s, t, c.price, 'Belongings', `Bought: ${c.name}`)) return no('Not enough money.');
  s.items.push({ id: nid(s), kind }); mood(s, c.joy); return ok(`${c.name} bought.`);
}
export function sellItem(s, t, { id }) {
  const it = s.items.find((x) => x.id === id); if (!it) return no('You do not own that.');
  if (it.pawned) return no('It is at the pawnshop.');
  s.items = s.items.filter((x) => x !== it); post(s, t, itemValue(it) * 0.8, 'Belongings', `Sold: ${ITEMS.find((x) => x.id === it.kind).name}`); return ok('Sold.');
}

// ---- Housing ----
export function homeInfo(s) {
  if (s.home.own) { const p = s.properties.find((x) => x.id === s.home.own); return { ...HOMES.find((x) => x.id === p.kind), own: true, value: p.value }; }
  return { ...RENTALS.find((x) => x.id === s.home.rental), own: false, rent: s.home.rent };
}
export function moveRental(s, t, { id }) {
  const c = RENTALS.find((x) => x.id === id); if (!c) return no('That place is gone.');
  if (!s.home.own && s.home.rental === id) return no('You already live there.');
  if (!pay(s, t, c.rent, 'Rent', `First month: ${c.name}`)) return no('Not enough money for the first month.');
  s.home = { rental: id, rent: c.rent, next: addMonths(t) }; return ok(`You moved to the ${c.name.toLowerCase()}.`);
}
export const homePrice = (s, c) => r2(c.price * s.houseIndex);
export function buyHome(s, t, { kind }) {
  const c = HOMES.find((x) => x.id === kind); if (!c) return no('Not for sale.');
  if (s.properties.some((p) => p.kind === kind)) return no('You already own it.');
  const cost = homePrice(s, c);
  if (!pay(s, t, cost, 'Property', `Bought: ${c.name}, ${c.area}`)) return no('Not enough money.');
  s.properties.push({ id: nid(s), kind, value: cost, next: addMonths(t), let: false }); mood(s, 8); return ok(`${c.name} is yours.`);
}
const prop = (s, id) => s.properties.find((x) => x.id === id);
export function liveIn(s, t, { id }) {
  const p = prop(s, id); if (!p) return no('You do not own that.');
  p.let = false; s.home = { own: id }; mood(s, 3); return ok('You moved in.');
}
export const letIncome = (p) => r2(p.value * 0.0055);
export function letOut(s, t, { id }) {
  const p = prop(s, id); if (!p) return no('You do not own that.');
  if (s.home.own === id) return no('You live there. Move out first.');
  p.let = !p.let; p.next = addMonths(t); return ok(p.let ? 'Tenants are moving in. Rent arrives monthly.' : 'The property is empty again.');
}
export function sellHome(s, t, { id }) {
  const p = prop(s, id); if (!p) return no('You do not own that.');
  if (s.home.own === id) return no('You live there. Move somewhere else first.');
  s.properties = s.properties.filter((x) => x !== p); post(s, t, p.value * 0.96, 'Property', 'Property sold'); return ok('Property sold.');
}

// ---- Wellbeing and barber. `every` is the waiting time in hours. ----
export const ACTIVITIES = [
  { id: 'rest', name: 'Take it slow', icon: 'bed', cost: 0, gain: 2, every: 20 },
  { id: 'gym', name: 'Workout', icon: 'gym', cost: 0, gain: 3, every: 20, member: 1 },
  { id: 'cinema', name: 'Cinema', icon: 'tv', cost: 15, gain: 3, every: 40 },
  { id: 'therapy', name: 'Psychologist', icon: 'mind', cost: CFG.therapy, gain: 9, every: 44 },
  { id: 'evening', name: 'Evening with friends', icon: 'users', cost: 40, gain: 5, every: 60, social: 1 },
  { id: 'trip', name: 'Weekend trip', icon: 'plane', cost: 260, gain: 14, every: 240 },
];
export const waitFor = (s, t, a) => Math.max(0, (s.did[a.id] || 0) + a.every * HOUR - t);
export function activity(s, t, { id }) {
  const a = ACTIVITIES.find((x) => x.id === id); if (!a) return no('Unknown activity.');
  const wait = waitFor(s, t, a);
  if (wait > 0) return no(`Available again in ${Math.ceil(wait / HOUR)} h.`);
  if (a.member && !s.gym) return no('Join the gym first.');
  if (a.social && !friends(s).length) return no('You have no friends to go out with right now.');
  if (a.cost && !pay(s, t, a.cost, id === 'therapy' ? 'Health' : 'Entertainment', a.name)) return no('Not enough money.');
  s.did[id] = t; mood(s, a.gain);
  if (a.social) for (const n of friends(s).sort((x, y) => y.level - x.level).slice(0, 3)) level(s, n, 2);
  return ok(id === 'therapy' ? 'You talk for an hour. Things feel a little lighter.' : `${a.name}: you feel better.`);
}
export function gym(s, t) {
  if (s.gym) { s.gym = null; return ok('Membership cancelled.'); }
  if (!pay(s, t, CFG.gymMonthly, 'Health', 'Gym membership')) return no('Not enough money.');
  s.gym = { next: addMonths(t) }; return ok('Welcome to the gym.');
}
export const CUTS = [['crop', 'Short crop', 15, 14], ['side', 'Side part', 18, 26], ['swept', 'Swept back', 22, 36], ['long', 'Tidy the length', 14, 60], ['shaved', 'Shaved head', 12, 0]];
export const BEARDS = [['clean', 'Clean shave', 8, 0], ['stubble', 'Even stubble', 8, 8], ['short', 'Short beard', 12, 24], ['full', 'Shape full beard', 15, 50]];
export function barber(s, t, { cut, beard }) {
  const L = s.look, c = CUTS.find((x) => x[0] === cut), b = BEARDS.find((x) => x[0] === beard);
  if (!c && !b) return no('Choose a service.');
  if (c && L.hair < c[3] - 2) return no('Your hair is too short for that.');
  if (b && L.g === 'f') return no('Not needed.');
  if (b && L.beard < Math.max(1, b[3] - 2)) return no('Your beard is not long enough yet.');
  if (!pay(s, t, (c?.[2] || 0) + (b?.[2] || 0), 'Barber', (c || b)[1])) return no('Not enough money.');
  if (c) { L.style = c[0]; L.hair = c[3]; }
  if (b) { L.beard = b[3]; L.bstyle = b[0]; }
  mood(s, 1.5); return ok('Looking sharp.');
}
function grow(s) {
  const L = s.look;
  L.hair = r2(clamp(L.hair + 0.42));
  if (L.style === 'shaved' && L.hair > 6) L.style = 'crop';
  if (L.hair > 52) L.style = 'long';
  if (L.g === 'm') { L.beard = r2(clamp(L.beard + 1.1)); if (L.beard > 60) L.bstyle = 'full'; }
  L.max = clamp(L.max - (L.g === 'm' ? 0.012 : 0.003), 30, 100);
  L.density = clamp(L.density + (s.mental < 35 ? -(35 - s.mental) * 0.03 : s.mental > 60 ? 0.08 : 0), 0, L.max);
}

export function mindTarget(s, love) {
  const f = friends(s), avg = f.length ? sum(f, (n) => n.level) / f.length : 0;
  let x = 48 + homeInfo(s).comfort + (avg - 40) * 0.2 + (love == null ? -2 : (love - 40) * 0.25);
  x += Math.min(6, sum(s.items, (i) => ITEMS.find((c) => c.id === i.kind).joy) * 0.5);
  x -= Math.min(35, totalDebt(s) / 2500 + (s.arrears > 0 ? 4 : 0));
  return clamp(x, 5, 92);
}
export function lifeDaily(s, t) {
  const sunday = dayKey(s, t) % 7 === 0;
  charge(s, t, CFG.living.food, 'Food', 'Food', true);
  if (s.vehicles.length && sunday) charge(s, t, CFG.living.fuelWeekly, 'Fuel', 'Fuel');
  if (t >= s.bills) { charge(s, t, CFG.living.utilities, 'Utilities', 'Utilities'); charge(s, t, CFG.living.media, 'Entertainment', 'Phone and streaming'); s.bills = addMonths(s.bills); }
  if (!s.home.own && t >= s.home.next) {
    if (charge(s, t, s.home.rent, 'Rent', 'Rent')) note(s, t, 'home', 'Rent paid.'); else mood(s, -5);
    s.home.next = addMonths(s.home.next);
  }
  for (const p of s.properties) if (t >= p.next) {
    const c = HOMES.find((x) => x.id === p.kind);
    if (p.let) post(s, t, letIncome(p), 'Rental income', `Tenants: ${c.name}`);
    charge(s, t, c.upkeep, 'Property costs', `Upkeep: ${c.name}`);
    p.next = addMonths(p.next);
  }
  if (sunday) { const g = 1.0006 + normal(s) * 0.004; s.houseIndex *= g; for (const p of s.properties) p.value = r2(p.value * g); }
  if (s.gym && t >= s.gym.next) { if (pay(s, t, CFG.gymMonthly, 'Health', 'Gym membership')) s.gym.next = addMonths(s.gym.next); else { s.gym = null; note(s, t, 'gym', 'Your gym membership lapsed.'); } }
  if (t - s.market.t > WEEK) stockLot(s, t);
  for (const v of s.vehicles) { v.now = yearOf(t); v.damage = clamp(v.damage + range(s, 0, 0.08)); }
  grow(s);
}
