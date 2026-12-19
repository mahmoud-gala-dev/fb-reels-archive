/* بيئة DOM للاختبارات: بتحمّل index.html + السكربتات الحقيقية في jsdom */
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { indexedDB, IDBKeyRange } = require('fake-indexeddb');

const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const LS_KEY = 'fra.v3';

async function bootApp(opts) {
  const o = opts || {};
  const html = read('index.html').replace(/<script[\s\S]*?<\/script>/gi, '');
  const dom = new JSDOM(html, { url: o.url || 'https://example.test/', pretendToBeVisual: true, runScripts: 'outside-only' });
  const w = dom.window;

  w.indexedDB = indexedDB;
  w.IDBKeyRange = IDBKeyRange;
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

  w.eval(read('core.js'));
  w.eval(read('i18n.js'));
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
