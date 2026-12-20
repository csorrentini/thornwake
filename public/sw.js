// Offline support: serve from cache, refresh the cache from the network in the background.
// Revision 2: the page itself is always asked for fresh, past the browser's own ten-minute copy.
const CACHE = 'thornwake-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './manifest.webmanifest']))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req);
    const fresh = fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-store' }) : req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
    // Pages always try the network first so updates arrive; assets are served from cache at once.
    return req.mode === 'navigate' ? fresh : hit || fresh;
  }));
});
