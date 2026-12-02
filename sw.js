/* Service Worker v3:
   - документы и скрипты: СЕТЬ-ПЕРВАЯ (телефон всегда видит актуальную версию после обновления),
   - иконки и прочее: кэш-первая (быстро),
   - офлайн-фолбэк на кэш в обоих случаях. */
const CACHE = 'fo-v3';
const ASSETS = ['./', './index.html', './manifest.json', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const fresh = (req, cache) =>
  fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone();
      cache.put(req, copy);
    }
    return res;
  });

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // чужие запросы не перехватываем

  const isDoc = e.request.mode === 'navigate' || e.request.destination === 'document';
  const isCode = url.pathname.endsWith('.html') || url.pathname.endsWith('.js') ||
                 url.pathname.endsWith('.json') || url.pathname === '/' || url.pathname === '';

  if (isDoc || isCode) {
    // сеть-первая: актуальная версия важнее скорости
    e.respondWith(
      caches.open(CACHE)
        .then(cache => fresh(e.request, cache))
        .catch(() => caches.match(e.request, { ignoreSearch: true })
          .then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  // статику (иконки) отдаём из кэша мгновенно
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true })
      .then(hit => hit || fresh(e.request, caches.open(CACHE)))
  );
});
