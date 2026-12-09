const prefix = 'cookmate-shell-';
const current = prefix + build;
const scope = new URL(self.registration.scope);
const index = new URL('index.html', scope);
const assets = new Set(files.filter((file) => file !== 'index.html').map((file) => new URL(file, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(current).then((cache) => cache.addAll([index.href, ...assets])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((names) => Promise.all(
      names.filter((name) => name.startsWith(prefix) && name !== current).map((name) => caches.delete(name)),
    )),
    self.clients.claim(),
  ]));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (event.request.mode === 'navigate' && [scope.pathname, index.pathname].includes(url.pathname)) {
    event.respondWith(fetch(event.request).catch(async () => (await caches.open(current)).match(index.href)));
  } else if (assets.has(url.href)) {
    event.respondWith(caches.open(current).then(async (cache) => (await cache.match(url.href)) ?? fetch(event.request)));
  }
});
