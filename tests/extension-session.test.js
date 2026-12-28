/* أمان جسر الجلسة: مفتاح واحد، مشروع واحد، أصل واحد — ومفيش بحث عام */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const REF = 'fvvzrmsszhndcmvdknwd';
const UUID = '3eb9dc4f-e926-42be-b1fb-3b31c118a853';

function b64(o) {
  return Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function jwt(payload) {
  return b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(payload) + '.sig';
}
const goodToken = (extra) => jwt(Object.assign({ iss: 'https://' + REF + '.supabase.co/auth/v1', aud: 'authenticated', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }, extra || {}));
const foreignToken = () => jwt({ iss: 'https://otherapprefxxxxx.supabase.co/auth/v1', aud: 'authenticated', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
const expiredToken = () => jwt({ iss: 'https://' + REF + '.supabase.co/auth/v1', aud: 'authenticated', role: 'authenticated', exp: Math.floor(Date.now() / 1000) - 3600 });

function loadContent(opts) {
  const o = opts || {};
  const store = Object.assign({}, o.storage || {});
  const handlers = [];
  const posted = [];
  const sent = [];
  const win = {
    addEventListener: (t, f) => { if (t === 'message') handlers.push(f); },
    removeEventListener: () => {},
    postMessage: (data) => { posted.push(data); handlers.slice().forEach((f) => f({ data, source: win })); },
  };
  const listeners = [];
  const chrome = {
    runtime: {
      onMessage: { addListener: (f) => listeners.push(f) },
      sendMessage: (m) => { sent.push(m); return Promise.resolve({ ok: true }); },
    },
  };
  const ctx = {
    chrome, window: win, posted, sent,
    document: { documentElement: { setAttribute: () => {} } },
    location: o.location || { origin: 'https://mahmoud-gala-dev.github.io', pathname: '/fb-reels-archive/index.html' },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
      get length() { return Object.keys(store).length; },
      key: (i) => Object.keys(store)[i],
    },
    URL: { createObjectURL: () => 'blob:x' },
    Blob, Uint8Array, atob, btoa, JSON, Date, Number, String, Object, Math, console, Promise, setTimeout, setInterval: () => 0, clearTimeout: () => {},
  };
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('extension/session-guard.js'), ctx);
  vm.runInContext(read('extension/content.js'), ctx);
  const ask = (msg) => new Promise((res) => listeners[0](msg, {}, res));
  return { ctx, store, ask, posted, sent };
}

test('جسر الجلسة: مفيش بحث عام — جلسة تطبيق تاني على نفس الهوست مش بتتلمّ', async () => {
  const { ask } = loadContent({
    storage: {
      'someother.app.session': JSON.stringify({ access_token: goodToken(), user_id: UUID }),
      'fra.sb.session.v1.backup': JSON.stringify({ access_token: goodToken(), user_id: UUID }),
    },
  });
  const res = await ask({ type: 'fra-read-session' });
  assert.equal(res.session, null, 'مفيش مفتاح الأرشيف = مفيش جلسة، حتى لو فيه توكن صالح في مفتاح تاني');
});

test('جسر الجلسة: توكن مشروع تاني أو منتهي أو مش JWT = مرفوض', async () => {
  for (const tok of [foreignToken(), expiredToken(), 'test-token', '']) {
    const { ask } = loadContent({ storage: { 'fra.sb.session.v1': JSON.stringify({ access_token: tok, user_id: UUID, email: 'x@y.z' }) } });
    const res = await ask({ type: 'fra-read-session' });
    assert.equal(res.session, null, 'توكن مرفوض: ' + String(tok).slice(0, 12));
  }
});

test('جسر الجلسة: الجلسة الصح بترجع منظّفة (مشروع الأرشيف + uuid + مش منتهية)', async () => {
  const { ask } = loadContent({
    storage: { 'fra.sb.session.v1': JSON.stringify({ access_token: goodToken(), refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: UUID, email: 'mr.bean.mg22@gmail.com', extra: 'x' }) },
  });
  const res = await ask({ type: 'fra-read-session' });
  assert.ok(res.session, 'الجلسة الصح لازم تعدي');
  assert.equal(res.session.user_id, UUID);
  assert.equal(res.session.email, 'mr.bean.mg22@gmail.com');
  assert.equal(res.session.extra, undefined, 'الحقول الزيادة مبتخرجش');
});

test('جسر الجلسة: أصل أو مسار مختلف = مفيش جلسة حتى لو المفتاح موجود', async () => {
  for (const loc of [{ origin: 'https://mahmoud-gala-dev.github.io', pathname: '/other-app/index.html' }, { origin: 'https://evil.example', pathname: '/fb-reels-archive/index.html' }]) {
    const { ask } = loadContent({ location: loc, storage: { 'fra.sb.session.v1': JSON.stringify({ access_token: goodToken(), user_id: UUID }) } });
    const res = await ask({ type: 'fra-read-session' });
    assert.equal(res.session, null, 'أصل/مسار غلط: ' + loc.origin + loc.pathname);
  }
});

function loadBackground(tabSession) {
  const removed = [];
  const broadcast = [];
  const listeners = [];
  const chrome = {
    runtime: {
      onMessage: { addListener: (f) => listeners.push(f) },
      onInstalled: { addListener: () => {} },
      sendMessage: (m) => { broadcast.push(m); return Promise.resolve({}); },
    },
    contextMenus: { removeAll: () => {}, create: () => {}, onClicked: { addListener: () => {} } },
    scripting: { executeScript: async () => [{ result: null }] },
    tabs: {
      query: async () => [{ id: 11, url: 'https://mahmoud-gala-dev.github.io/fb-reels-archive/index.html' }],
      sendMessage: async (tabId, msg) => (msg && msg.type === 'fra-read-session' ? { session: tabSession } : { ok: true }),
      remove: async () => {}, create: async () => ({ id: 12 }),
    },
    storage: { local: { remove: (k) => { removed.push(k); return Promise.resolve(); } }, session: { get: async () => ({}), set: async () => {} } },
    action: { onClicked: { addListener: () => {} } },
  };
  const ctx = { chrome, fetch: async () => { throw new Error('off'); }, btoa, atob, Uint8Array, Blob, URL, Date, console, setTimeout, Promise, JSON, Number, String, Object, Math, removed, broadcast };
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  ctx.importScripts = (f) => vm.runInContext(read('extension/' + f), ctx);
  vm.runInContext(read('extension/background.js'), ctx);
  const ask = (msg) => new Promise((res) => listeners[0](msg, {}, res));
  return { ask, removed, broadcast };
}

test('الخلفية: الخروج من الأرشيف بيمسح نسخة الجلسة اللي في الإضافة', async () => {
  const { ask, removed, broadcast } = loadBackground(null);
  const res = await ask({ type: 'fra-session-cleared' });
  assert.equal(res.ok, true);
  assert.deepEqual(removed, ['fra.ext.session'], 'لازم يتمسح مفتاح جلسة الإضافة بالظبط');
  assert.ok(broadcast.some((m) => m && m.type === 'fra-session-cleared'), 'البانل بيتبلّغ عشان ينسى الجلسة');
});

test('الخلفية: جلسة جاية من التاب بتتحقق تاني — مشروع تاني = مفيش جلسة', async () => {
  const bad = loadBackground({ access_token: foreignToken(), user_id: UUID });
  const res1 = await bad.ask({ type: 'fra-app-session' });
  assert.equal(res1.session, null);
  const good = loadBackground({ access_token: goodToken(), user_id: UUID, email: 'a@b.c' });
  const res2 = await good.ask({ type: 'fra-app-session' });
  assert.ok(res2.session && res2.session.user_id === UUID);
});

test('التطبيق: الخروج بيبلّغ الإضافة (رسالة fra-app-signed-out) وبيمسح الجلسة', async () => {
  const { bootApp } = require('./helpers/dom.js');
  const { window } = await bootApp({ storage: { entries: [], prefs: {} } });
  const seen = [];
  window.addEventListener('message', (ev) => { if (ev.data && ev.data.type) seen.push(ev.data.type); });
  window.FRA_CLOUD.signOut();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(window.localStorage.getItem('fra.sb.session.v1'), null, 'الجلسة اتشالت من الأرشيف');
  assert.ok(seen.includes('fra-app-signed-out'), 'الإضافة اتبلّغت بالخروج');
});
