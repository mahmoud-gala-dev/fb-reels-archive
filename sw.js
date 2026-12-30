/* أرشيف ريلز — Service Worker
   الملف ده بيتولّد من scripts/build.mjs — متعدّلوش بإيدك.
   استراتيجية: الشبكة الأول للأصول والصفحات (عشان أي ديبلوي جديد يوصل فورًا ومفيش JS قديم)،
   والكاش fallback وقت الأوفلاين. الصور الخارجية cache-first بسقف حجم. */
const VERSION = 'v201';
const SHELL = 'fra-shell-' + VERSION;
const IMGS = 'fra-img-v2';
const OFFLINE = './offline.html';
const IMG_MAX_ENTRIES = 160;
const ASSETS = [
  "./",
  "./index.html?v=201",
  "./offline.html?v=201",
  "./manifest-ar.webmanifest?v=201",
  "./manifest-en.webmanifest?v=201",
  "./styles.css?v=201",
  "./app.js?v=201",
  "./core.js?v=201",
  "./cloud-core.js?v=201",
  "./cloud.js?v=201",
  "./supabase.config.js?v=201",
  "./i18n.js?v=201",
  "./vendor/flatpickr.min.js?v=201",
  "./vendor/flatpickr.min.css?v=201",
  "./vendor/flatpickr.ar.js?v=201",
  "./vendor/tom-select.min.js?v=201",
  "./vendor/tom-select.min.css?v=201",
  "./vendor/sweetalert2.all.min.js?v=201",
  "./icon.svg?v=201",
  "./icon-96.png?v=201",
  "./icon-192.png?v=201",
  "./icon-512.png?v=201",
  "./icon-maskable-512.png?v=201",
  "./apple-touch-icon.png?v=201"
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

/** سقف لكاش الصور: الأقدم بيتشال الأول */
async function trimImageCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length <= IMG_MAX_ENTRIES) return 0;
    const extra = keys.length - IMG_MAX_ENTRIES;
    for (let i = 0; i < extra; i += 1) await cache.delete(keys[i]);
    return extra;
  } catch (e) { return 0; }
}

let imgWrites = 0;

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
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone()).catch(() => {});
          imgWrites += 1;
          if (imgWrites % 8 === 0) trimImageCache(cache);
        }
        return res;
      } catch (e) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
  if (event.data === 'trim-images') {
    event.waitUntil((async () => {
      const cache = await caches.open(IMGS);
      const n = await trimImageCache(cache);
      if (event.source) event.source.postMessage({ type: 'trimmed', removed: n });
    })());
  }
});
