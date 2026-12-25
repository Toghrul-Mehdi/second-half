// Deterministic randomness. R(s) uses the generator stored in the save; seeded() is for pure data such as the test feed.
function step(a) {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [a, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}
export function R(s) { const [a, v] = step(s.rng); s.rng = a; return v; }
export function seeded(seed) { let a = seed | 0; return () => { const [n, v] = step(a); a = n; return v; }; }
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h | 0;
}
const gauss = (f) => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(2 * Math.PI * f());
export const normal = (s) => gauss(() => R(s));
export const normalOf = gauss;
export const int = (s, a, b) => a + Math.floor(R(s) * (b - a + 1));
export const range = (s, a, b) => a + R(s) * (b - a);
export const pick = (s, arr) => arr[Math.floor(R(s) * arr.length)];
export const chance = (s, p) => R(s) < p;
export function weighted(s, arr, w) {
  const ws = arr.map(w); let x = R(s) * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < arr.length; i++) if ((x -= ws[i]) < 0) return arr[i];
  return arr[arr.length - 1];
}
export function shuffle(s, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
