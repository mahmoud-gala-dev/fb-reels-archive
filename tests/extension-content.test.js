/* v182: content script بيقرا store التطبيق الحقيقي (localStorage fra.v3) ويرجّع التاجات/الفولدرات/الأقسام */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', 'extension');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const STATE = {
  entries: [
    { id: 'e1', url: 'https://www.facebook.com/reel/1', tags: ['فضاء', 'أدوات'] },
    { id: 'e2', url: 'https://www.facebook.com/reel/2', tags: ['فضاء'] },
    { id: 'e3', url: 'https://www.facebook.com/reel/3', tags: [] }
  ],
  tagMeta: { 'فضاء': { name: 'فضاء', color: '#3b82f6' }, 'قديم': { name: 'قديم', color: '' } },
  folders: [{ id: 'f1', name: 'علوم' }, { id: 'f2', name: 'شغل' }],
  sections: [{ id: 's1', name: 'مراجعة' }],
  meta: { lastChangeAt: '2026-12-30T07:00:00.000Z' },
  prefs: {}, trash: [], tombstones: []
};

function boot(state) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://mahmoud-gala-dev.github.io/fb-reels-archive/',
    runScripts: 'outside-only'
  });
  const w = dom.window;
  if (state) w.localStorage.setItem('fra.v3', JSON.stringify(state));
  let listener = null;
  w.chrome = {
    runtime: { onMessage: { addListener: (fn) => { listener = fn; } }, sendMessage: async () => null, lastError: null },
    storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } }
  };
  w.eval(read('session-guard.js'));
  w.eval(read('content.js'));
  return { w, dom, ask: (msg) => new Promise((resolve) => { listener(msg, {}, resolve); }) };
}

test('v182: بيقرا fra.v3 ويرجّع الفولدرات والأقسام والتاجات بعدّاداتها', async () => {
  const { ask, w } = boot(STATE);
  const res = await ask({ type: 'fra-read-state' });
  assert.equal(res.ok, true);
  assert.equal(res.entries, 3);
  assert.equal(res.folders.map((f) => f.name).join(','), 'علوم,شغل', 'فولدرات التطبيق');
  assert.equal(res.sections.map((s) => s.name).join(','), 'مراجعة');
  const space = res.tags.find((t) => t.key === 'فضاء');
  assert.equal(space.count, 2, 'عدّاد فضاء = 2');
  assert.equal(space.color, '#3b82f6', 'لون التاج من tagMeta');
  const old = res.tags.find((t) => t.key === 'قديم');
  assert.ok(old && old.count === 0, 'تاج في tagMeta من غير ريلز بيظهر بعدّاد صفر');
  w.close();
});

test('v182: من غير حالة محفوظة بيرجّع سبب واضح بدل ما يخترع حاجة', async () => {
  const { ask, w } = boot(null);
  const res = await ask({ type: 'fra-read-state' });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no-state');
  w.close();
});
