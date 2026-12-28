// Keeps a copy of the website on the phone so it opens without a connection. It never touches requests to the server.
// scripts/finish-web.mjs fills in FILES and VERSION.
const FILES = [], VERSION = '';
const CACHE = `site-${VERSION}`;
const home = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(new URL(f, home), { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('site-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(home)) return;
  // Every page is the same document. A new version is fetched when there is a connection, within a moment, and the copy is used otherwise.
  if (request.mode === 'navigate') {
    e.respondWith(fetch(home, { signal: AbortSignal.timeout(4000) }).then(r => (r.ok ? r : Promise.reject(new Error(String(r.status))))).catch(() => caches.match(home)));
    return;
  }
  e.respondWith(caches.match(request, { ignoreSearch: true }).then(hit => hit ?? fetch(request)));
});
