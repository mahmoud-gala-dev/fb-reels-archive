/* فحص حزمة إضافة كروم: المانيفست لازم يطابق الـzip نفسه — ده اللي كان بيكسر التحميل */
const test = require('node:test');
const assert = require('node:assert/strict');

test('حزمة الإضافة: المانيفست متوافق مع الملفات اللي في الـzip', async () => {
  const mod = await import('../scripts/check-ext.mjs');
  const res = mod.checkExtension();
  assert.equal(res.ok, true, 'مشاكل الحزمة: ' + (res.errors || []).join(' | '));
  assert.ok(res.entries.includes('manifest.json'), 'manifest.json في جذر الـzip');
  assert.ok(res.entries.includes('panel.html'));
});

test('حزمة الإضافة: default_locale و _locales متطابقين (أو الاتنين مش موجودين)', async () => {
  const mod = await import('../scripts/check-ext.mjs');
  const res = mod.checkExtension();
  const hasLocales = res.entries.some((n) => n.startsWith('_locales/'));
  if (res.manifest.default_locale) {
    assert.ok(hasLocales, 'default_locale موجود فلازم _locales');
    assert.ok(res.entries.includes('_locales/' + res.manifest.default_locale + '/messages.json'));
  } else {
    assert.equal(hasLocales, false, 'مفيش default_locale فمفيش _locales');
  }
});

test('حزمة الإضافة: مفيش فولدر أب متداخل ولا مخلفات ماك', async () => {
  const mod = await import('../scripts/check-ext.mjs');
  const res = mod.checkExtension();
  res.entries.forEach((n) => {
    assert.equal(/^__MACOSX|\.DS_Store$|^\._/.test(n), false, 'ملف زيادة: ' + n);
  });
});

test('صف جاي من الإضافة (poster_url + rev 0) بينزل في التطبيق زي أي صف', async () => {
  const { bootApp, entry } = require('./helpers/dom.js');
  const { app, window } = await bootApp({ storage: { entries: [entry({ id: 'mine' })], prefs: {} } });
  const core = window.FRA_CLOUD_CORE;
  const remote = [{
    id: 'ext1', url: 'https://www.facebook.com/reel/1891917628490989', title: 'ريل من الإضافة',
    description: '', kind: 'reel', tags: ['سفر'], fav: false, watched: false, applied: false,
    watched_at: '', applied_at: '', keep_active: false, folder_id: '', section_id: '',
    comments: [], resources: [], highlights: [], history: [], transcript: null, article_meta: null,
    poster_url: 'https://scontent.example/fb.jpg', created_at: '2026-12-20T11:24:43.341Z',
    updated_at: '2026-12-20T11:24:43.341Z', rev: 0
  }];
  const plan = core.planSync([], remote, {});
  assert.equal(plan.pull.length, 1, 'الصف بيتسحب');
  const pulled = core.applyPull(app.state(), plan.pull, []);
  assert.equal(pulled.added, 1);
  const got = pulled.entries.find((e) => e.id === 'ext1');
  assert.equal(got.posterUrl, 'https://scontent.example/fb.jpg');
  assert.equal(app.posterFor(got), 'https://scontent.example/fb.jpg', 'المصغرة بتتقرا من الصف');
});
