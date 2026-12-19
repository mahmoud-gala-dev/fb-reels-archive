/* أرشيف ريلز — Service Worker
   استراتيجية: الشبكة الأول للأصول والصفحات (عشان أي ديبلوي جديد يوصل فورًا ومفيش JS قديم)،
   والكاش fallback وقت الأوفلاين. الصور الخارجية cache-first. */
const VERSION = 'v9';
const SHELL = 'fra-shell-' + VERSION;
const IMGS = 'fra-img-v1';
const OFFLINE = './offline.html';
const ASSETS = [
  './',
  './index.html',
  './offline.html',
  './manifest-ar.webmanifest',
  './manifest-en.webmanifest',
  './styles.css?v=78',
  './app.js?v=78',
  './core.js?v=78',
  './i18n.js?v=78',
  './vendor/flatpickr.min.js',
  './vendor/flatpickr.min.css',
  './vendor/flatpickr.ar.js',
  './vendor/tom-select.min.js',
  './vendor/tom-select.min.css',
  './vendor/sweetalert2.all.min.js',
  './icon.svg',
  './icon-96.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(ASSETS.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); } catch (e) { /* أصل ناقص مايوقفش التثبيت */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [SHELL, IMGS];
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => keep.indexOf(k) === -1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isImage(req, url) {
  return req.destination === 'image' || /\.(jpe?g|png|webp|gif|avif|svg)(\?|$)/i.test(url.pathname + url.search);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        const cache = await caches.open(SHELL);
        cache.put('./index.html', res.clone()).catch(() => {});
        return res;
      } catch (e) {
        const shell = await caches.open(SHELL);
        return (await shell.match('./index.html')) || (await shell.match(OFFLINE)) ||
          new Response('<h1>Offline</h1>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  if (sameOrigin) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      } catch (e) {
        const hit = await caches.match(req, { ignoreSearch: false });
        if (hit) return hit;
        const loose = await caches.match(req, { ignoreSearch: true });
        if (loose) return loose;
        throw e;
      }
    })());
    return;
  }

  if (isImage(req, url)) {
    event.respondWith((async () => {
      const cache = await caches.open(IMGS);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});
