// Offline support: serve the game from cache, refresh it in the background. API calls are never cached here.
// The game may live in a subfolder and share its origin with other sites, so paths and cache names stay its own.
const C = 'second-half-4', BASE = new URL('.', self.location).pathname;
const FILES = ['', 'index.html', 'styles.css', 'app.js', 'save.js', 'net.js', 'i18n.js', 'lang/tr.js', 'lang/az.js', 'lang/ru.js', 'icon.svg', 'manifest.webmanifest', 'ui/art.js', 'ui/kit.js', 'ui/home.js', 'ui/bet.js', 'ui/games.js', 'ui/life.js', 'ui/phone.js', 'ui/bank.js', 'ui/start.js',
  'game/config.js', 'game/core/rng.js', 'game/core/state.js', 'game/core/store.js', 'game/data/catalog.js', 'game/data/testfeed.js', ...['betting', 'virtual', 'finance', 'business', 'stocks', 'life', 'social', 'events', 'career'].map((x) => `game/engines/${x}.js`)].map((x) => BASE + x);
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C && x.startsWith('second-half-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE) || u.pathname.startsWith('/api/')) return;
  // Network first, so an update never mixes old and new modules. Falls back to cache when offline or slow.
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(u.pathname);
    try { const r = await fetch(e.request, { signal: AbortSignal.timeout(hit ? 2500 : 15000) }); if (r.ok) c.put(u.pathname, r.clone()); return r; } catch (x) { if (hit) return hit; throw x; }
  })());
});
