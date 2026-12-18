/* أرشيف ريلز — Service Worker: أصول التطبيق offline-first + كاش للصور */
const CACHE = 'fra-shell-v3';
const SHELL = ['./', './index.html', './styles.css', './app.js', './core.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // صفحات: من الكاش فورًا، والتحديث في الخلفية (stale-while-revalidate)
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((hit) => {
        const network = fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
            return res;
          })
          .catch(() => hit);
        return hit || network;
      })
    );
    return;
  }

  // أصول نفس الموقع: cache-first
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }

  // صور خارجية (fbcdn / wsrv): cache-first عشان متتحمّلش كل مرة
  const isImage = req.destination === 'image' || /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(url.pathname + url.search);
  if (isImage) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => hit))
    );
  }
});
