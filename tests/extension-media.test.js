/* مسار ميديا الريل في الإضافة: قراءة رابط التشغيل من صفحة فيسبوك، تنزيل البايتات،
   وتوصيلها للصفحة على دفعات base64 (رسائل الإضافة JSON فمش بتمرّر Uint8Array). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function loadBackground(fetchImpl) {
  const sent = [];
  const listeners = [];
  const chrome = {
    runtime: {
      onMessage: { addListener: (f) => listeners.push(f) },
      onInstalled: { addListener: () => {} },
      sendMessage: async () => ({}),
    },
    contextMenus: { removeAll: () => {}, create: () => {}, onClicked: { addListener: () => {} } },
    scripting: { executeScript: async () => [{ result: null }] },
    action: { onClicked: { addListener: () => {} } },
    tabs: { sendMessage: async (tabId, msg) => { sent.push({ tabId, msg }); return { ok: true }; }, remove: async () => {} },
    storage: { session: { get: async () => ({}) } },
  };
  const ctx = { chrome, fetch: fetchImpl, btoa, atob, Uint8Array, Blob, URL, Date, console, setTimeout, Promise, JSON, Number, String, Object, Math };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.importScripts = (f) => vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', f), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'background.js'), 'utf8'), ctx);
  return { ctx, sent, listeners, chrome };
}

const ARCHIVE = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/index.html#/';

function ask(listeners, msg, sender) {
  return new Promise((resolve) => {
    const l = listeners[0];
    const ret = l(msg, sender, resolve);
    assert.equal(ret, true, 'المستمع لازم يرد لاحقًا');
  });
}

function htmlFetch(html, bytes) {
  let call = 0;
  return async (url) => {
    call += 1;
    if (call === 1) {
      assert.match(url, /facebook\.com\/reel\//);
      return { status: 200, ok: true, text: async () => html };
    }
    let sent = false;
    return {
      status: 200,
      ok: true,
      headers: { get: (k) => (k.toLowerCase() === 'content-length' ? String(bytes.length) : k.toLowerCase() === 'content-type' ? 'video/mp4' : null) },
      body: {
        getReader: () => ({
          read: async () => {
            if (sent) return { done: true };
            sent = true;
            return { done: false, value: bytes };
          },
        }),
      },
      arrayBuffer: async () => bytes.buffer,
    };
  };
}

test('الخلفية: بتقرا رابط التشغيل HD من صفحة الريل وتبعته للصفحة على دفعات سليمة', async () => {
  const html = '<script>{"playable_url_quality_hd":"https:\\/\\/video.xx.fbcdn.net\\/v\\/t42.1790-2\\/abc_hd.mp4?_nc_cat=1\\u0026oe=66&x=1","playable_url":"https:\\/\\/video.xx.fbcdn.net\\/sd.mp4"}</script>';
  const bytes = new Uint8Array(2 * 1024 * 1024 + 7);
  for (let i = 0; i < bytes.length; i++) bytes[i] = i % 251;
  const { sent, listeners } = loadBackground(htmlFetch(html, bytes));
  const res = await ask(listeners, { type: 'fra-fetch-media', url: 'https://www.facebook.com/reel/1891917628490989', reqId: 'r1' }, { tab: { id: 7, url: ARCHIVE } });
  assert.equal(res.ok, true);
  assert.equal(res.chunked, true);
  assert.equal(res.hasAudio, true, 'mp4 مباشر يبقى معاه صوت');
  assert.equal(res.size, bytes.length);
  const chunks = sent.filter((s) => s.msg.type === 'fra-media-chunk');
  assert.equal(chunks.length, 3, 'ميجا في الرسالة');
  assert.ok(chunks.every((c) => c.tabId === 7 && c.msg.reqId === 'r1'));
  const joined = Buffer.concat(chunks.map((c) => Buffer.from(c.msg.data, 'base64')));
  assert.equal(joined.length, bytes.length, 'مجموع الدفعات = حجم الملف');
  assert.ok(Buffer.from(bytes).equals(joined), 'البايتات رجعت زي ما هي');
});

test('الخلفية: لو مفيش رابط تشغيل بترجع no-source برسالة مفهومة', async () => {
  const { listeners } = loadBackground(async () => ({ status: 200, ok: true, text: async () => '<html>login wall</html>' }));
  const res = await ask(listeners, { type: 'fra-fetch-media', url: 'https://www.facebook.com/reel/1', reqId: 'r2' }, { tab: { id: 3, url: ARCHIVE } });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no-source');
  assert.match(res.message, /مقدرتش/);
});

function loadContent(sendMessageImpl) {
  const handlers = [];
  const posted = [];
  const blobs = [];
  const win = {
    addEventListener: (t, f) => { if (t === 'message') handlers.push(f); },
    removeEventListener: () => {},
    postMessage: (data) => { posted.push(data); handlers.slice().forEach((f) => f({ data, source: win })); },
  };
  const listeners = [];
  const chrome = {
    runtime: {
      onMessage: { addListener: (f) => listeners.push(f) },
      sendMessage: (msg) => sendMessageImpl(msg, listeners),
    },
  };
  const ctx = {
    chrome, window: win, document: { documentElement: { setAttribute: () => {} } },
    location: { origin: 'https://mahmoud-gala-dev.github.io', pathname: '/fb-reels-archive/index.html' },
    URL: { createObjectURL: (b) => { blobs.push(b); return 'blob:fake-' + blobs.length; } },
    Blob, Uint8Array, atob, btoa, JSON, localStorage: { getItem: () => null, length: 0, key: () => null }, String, Number, Date, console, Promise, setTimeout, setInterval: () => 0, clearTimeout: () => {},
  };
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'session-guard.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'extension', 'content.js'), 'utf8'), ctx);
  return { win, posted, blobs, listeners };
}

test('الصفحة: بتركّب الدفعات في blob سليم وتعلن إن الفيديو جاهز', async () => {
  const bytes = new Uint8Array(1024 * 1024 + 11);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 7) % 253;
  const b64 = Buffer.from(bytes).toString('base64');
  const half = Math.floor(b64.length / 8) * 4;
  const { win, posted, blobs, listeners } = loadContent(async (msg, ls) => {
    // زي ما الخلفية بتعمل: دفعات الأول وبعدها الرد بالحجم
    await new Promise((r) => ls[0]({ type: 'fra-media-chunk', reqId: msg.reqId, data: b64.slice(0, half) }, {}, r));
    await new Promise((r) => ls[0]({ type: 'fra-media-chunk', reqId: msg.reqId, data: b64.slice(half) }, {}, r));
    return { ok: true, chunked: true, mime: 'video/mp4', size: bytes.length, hasAudio: true };
  });
  win.postMessage({ type: 'fra-media-request', url: 'https://www.facebook.com/reel/2', reqId: 'q1' });
  await new Promise((r) => setTimeout(r, 40));
  const ready = posted.find((p) => p.type === 'fra-media-ready');
  assert.ok(ready, 'رسالة الجاهزية اتبعتت');
  assert.equal(ready.size, bytes.length);
  assert.equal(ready.hasAudio, true);
  assert.equal(ready.blobUrl, 'blob:fake-1');
  assert.equal(blobs[0].size, bytes.length, 'الـblob فيه كل البايتات');
});

test('الصفحة: لو الدفعات ناقصة بتقول كده بدل ما تفتح مشغل أسود', async () => {
  const { win, posted } = loadContent(async () => ({ ok: true, chunked: true, mime: 'video/mp4', size: 999 }));
  win.postMessage({ type: 'fra-media-request', url: 'https://www.facebook.com/reel/3', reqId: 'q2' });
  await new Promise((r) => setTimeout(r, 40));
  const err = posted.find((p) => p.type === 'fra-media-error');
  assert.ok(err, 'رسالة خطأ ظاهرة');
  assert.equal(err.reason, 'transfer');
  assert.equal(posted.some((p) => p.type === 'fra-media-ready'), false);
});

test('الخلفية: رسالة ميديا من تاب مش تابع للأرشيف بترفض', async () => {
  const { listeners } = loadBackground(htmlFetch('<html></html>', new Uint8Array(4)));
  const res = await ask(listeners, { type: 'fra-fetch-media', url: 'https://www.facebook.com/reel/1', reqId: 'r3' }, { tab: { id: 9, url: 'https://example.com/' } });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'forbidden');
});

test('الخلفية: رابط مش من نطاق مدعوم بيترفض قبل أي تنزيل', async () => {
  let called = 0;
  const { listeners } = loadBackground(async () => { called += 1; return { status: 200, ok: true, text: async () => '' }; });
  const res = await ask(listeners, { type: 'fra-fetch-media', url: 'https://evil.example/x.mp4', reqId: 'r4' }, { tab: { id: 9, url: ARCHIVE } });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'bad-url');
  assert.equal(called, 0, 'مفيش طلب اتعمل');
});

test('v154: الإضافة بترد على «إنت موجودة؟» بـpong فورًا', async () => {
  const h = loadContent({ sendMessageImpl: () => new Promise(() => {}) });
  h.win.postMessage({ type: 'fra-ping', reqId: 'p1' });
  const pong = h.posted.find((m) => m && m.type === 'fra-pong');
  assert.ok(pong, 'الرد رجع');
  assert.equal(pong.reqId, 'p1');
});
