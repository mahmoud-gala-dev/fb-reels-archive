#!/usr/bin/env node
/* يبني sw.js من رقم الإصدار في version.json ويوحّد ?v= في index.html.
   الاستخدام:
     node scripts/build.mjs          يكتب الملفات
     node scripts/build.mjs --check  يتأكد إنهم متزامنين (بيرجع 1 لو مش متزامن) */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');

const versionFile = JSON.parse(readFileSync(join(ROOT, 'version.json'), 'utf8'));
const VERSION = Number(versionFile.version);
if (!Number.isInteger(VERSION) || VERSION < 1) {
  console.error('version.json: لازم رقم إصدار صحيح');
  process.exit(1);
}

const ASSETS = [
  './',
  './index.html',
  './offline.html',
  './manifest-ar.webmanifest',
  './manifest-en.webmanifest',
  './styles.css',
  './app.js',
  './core.js',
  './cloud-core.js',
  './cloud.js',
  './supabase.config.js',
  './i18n.js',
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

const sw = `/* أرشيف ريلز — Service Worker
   الملف ده بيتولّد من scripts/build.mjs — متعدّلوش بإيدك.
   استراتيجية: الشبكة الأول للأصول والصفحات (عشان أي ديبلوي جديد يوصل فورًا ومفيش JS قديم)،
   والكاش fallback وقت الأوفلاين. الصور الخارجية cache-first بسقف حجم. */
const VERSION = 'v${VERSION}';
const SHELL = 'fra-shell-' + VERSION;
const IMGS = 'fra-img-v2';
const OFFLINE = './offline.html';
const IMG_MAX_ENTRIES = 160;
const ASSETS = ${JSON.stringify(ASSETS.map((a) => (a === './' ? a : a + '?v=' + VERSION)), null, 2)};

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
  return req.destination === 'image' || /\\.(jpe?g|png|webp|gif|avif|svg)(\\?|$)/i.test(url.pathname + url.search);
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
`;

const indexPath = join(ROOT, 'index.html');
const indexSrc = readFileSync(indexPath, 'utf8');
const nextIndex = indexSrc
  .replace(/\?v=\d+/g, '?v=' + VERSION)
  .replace(/(<meta name="app-version" content=")\d+(")/, '$1' + VERSION + '$2');

const swPath = join(ROOT, 'sw.js');
let currentSw = '';
try { currentSw = readFileSync(swPath, 'utf8'); } catch (e) { currentSw = ''; }

const indexStale = nextIndex !== indexSrc;
const swStale = currentSw !== sw;

if (CHECK) {
  if (indexStale || swStale) {
    console.error('مش متزامن مع version.json (' + VERSION + '):' +
      (indexStale ? ' index.html' : '') + (swStale ? ' sw.js' : ''));
    process.exit(1);
  }
  console.log('متزامن ✓ — الإصدار ' + VERSION);
  process.exit(0);
}

if (indexStale) writeFileSync(indexPath, nextIndex);
if (swStale) writeFileSync(swPath, sw);
console.log((indexStale ? 'اتحدّث index.html' : 'index.html زي ما هو') + ' · ' + (swStale ? 'اتولّد sw.js' : 'sw.js زي ما هو') + ' — الإصدار ' + VERSION);
