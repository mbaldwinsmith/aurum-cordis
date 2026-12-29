const prefix = 'aurum-cordis:' + self.registration.scope + ':';
const cacheName = prefix + version;
const base = self.registration.scope;
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(path => new Request(new URL(path, base), {cache:'reload'})))
  ));
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(base)) return;
  const name = url.pathname.slice(new URL(base).pathname.length) || 'index.html';
  if (!files.includes(name)) return;
  event.respondWith(caches.open(cacheName).then(async cache =>
    (await cache.match(new URL(name, base))) || fetch(event.request)
  ));
});
