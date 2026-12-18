/* أرشيف ريلز — Service Worker: أصول التطبيق offline-first + كاش للصور */
const CACHE = 'fra-shell-v6';
const SHELL = ['./', './index.html', './styles.css', './app.js', './core.js', './i18n.js', './vendor/flatpickr.min.js', './vendor/flatpickr.min.css', './vendor/flatpickr.ar.js', './vendor/tom-select.min.js', './vendor/tom-select.min.css'];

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

  // صفحات وأصول التطبيق: من الشبكة الأول عشان التحديثات توصل فورًا، والكاش لو أوفلاين
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match(req)))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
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
