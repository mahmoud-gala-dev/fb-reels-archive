/* بيئة DOM للاختبارات: بتحمّل index.html + السكربتات الحقيقية في jsdom */
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { indexedDB, IDBKeyRange } = require('fake-indexeddb');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const LS_KEY = 'fra.v3';
const DB_NAME = 'fra-posters';
const DB_STORES = ['thumbs', 'posters', 'articles', 'snaps', 'autobak', 'artvers'];

/** بيفتح القاعدة ويفضّي المخازن قبل إقلاع التطبيق */
function clearStores() {
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME);
    req.onsuccess = () => {
      const db = req.result;
      const names = Array.from(db.objectStoreNames);
      if (!names.length) { db.close(); resolve(); return; }
      const tx = db.transaction(names, 'readwrite');
      names.forEach((n) => tx.objectStore(n).clear());
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); resolve(); };
    };
    req.onerror = () => resolve();
  });
}

async function bootApp(opts) {
  const o = opts || {};
  const html = read('index.html').replace(/<script[\s\S]*?<\/script>/gi, '');
  const dom = new JSDOM(html, { url: o.url || 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const w = dom.window;

  // كل اختبار بيبدأ بمخازن نضيفة (fake-indexeddb مشترك على مستوى العملية)
  if (!o.noClear) await clearStores();
  w.indexedDB = indexedDB;
  w.IDBKeyRange = IDBKeyRange;
  // WebCrypto حقيقي في الاختبارات (jsdom مفيهوش subtle) — عشان مسارات التشفير تتختبر فعلاً
  try {
    const { webcrypto } = require('node:crypto');
    Object.defineProperty(w, 'crypto', { configurable: true, value: webcrypto });
  } catch (e) { /* نسيب crypto الافتراضي */ }
  w.matchMedia = () => ({ matches: false, media: '', addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLAnchorElement.prototype.click = function () { w.__downloads = (w.__downloads || []).concat([this.download || '']); };
  w.URL.createObjectURL = () => 'blob:test-' + Math.random().toString(36).slice(2);
  w.URL.revokeObjectURL = () => {};
  w.Swal = {
    fire: async (arg) => {
      const input = arg && arg.input;
      const val = o.promptValue === undefined ? '' : o.promptValue;
      return { isConfirmed: true, value: input ? val : undefined };
    },
    close() {},
    getPopup() { return null; }
  };
  w.fetch = async () => { throw new Error('fetch off in tests'); };
  if (o.storage) w.localStorage.setItem(LS_KEY, JSON.stringify(o.storage));
  // v115: التطبيق ورا بوابة دخول — الاختبارات بتقلع مسجّلة دخول إلا لو الاختبار عايز يشوف البوابة
  if (!o.signedOut) {
    w.localStorage.setItem('fra.sb.session.v1', JSON.stringify(o.session || {
      access_token: 'test-token', refresh_token: 'test-refresh',
      expires_at: Date.now() + 3600e3, user_id: '00000000-0000-0000-0000-000000000001',
      email: 'mr.bean.mg22@gmail.com'
    }));
  }

  w.eval(read('core.js'));
  w.eval(read('cloud-core.js'));
  w.eval(read('i18n.js'));
  w.eval(read('cloud.js'));
  w.eval(read('app.js'));

  const started = Date.now();
  while (!w.FRA_APP || !w.FRA_APP.ready) {
    if (Date.now() - started > 5000) throw new Error('boot took too long');
    await new Promise((r) => setTimeout(r, 10));
  }
  return { dom, window: w, app: w.FRA_APP, doc: w.document };
}

function entry(over) {
  return Object.assign({
    id: 'e' + Math.random().toString(36).slice(2, 8),
    url: 'https://www.facebook.com/reel/' + Math.floor(Math.random() * 1e9),
    title: 'ريل تجريبي',
    desc: '',
    kind: 'reel',
    tags: [],
    comments: [],
    resources: [],
    createdAt: '2026-12-01T10:00:00.000Z'
  }, over || {});
}

module.exports = { bootApp, entry, ROOT, read, LS_KEY };
