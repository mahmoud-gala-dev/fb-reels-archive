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

test('نسخة الإضافة في نفس خطوة نسخة التطبيق', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'extension', 'manifest.json'), 'utf8'));
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(man.version, pkg.version, 'manifest.version لازم يساوي package.version');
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

test('الإضافة: بتاخد جلسة التطبيق بدل تسجيل دخول تاني', async () => {
  const { bootApp, read } = require('./helpers/dom.js');
  const { window } = await bootApp({ storage: { entries: [], prefs: {} } });
  window.FRA_EXT_CONFIG = { url: 'https://abcdefghijklmnop.supabase.co', anonKey: 'k'.repeat(40) };
  window.eval(read('extension/lib/net.js'));
  const cur = await window.FRA_NET.current();
  assert.ok(cur, 'فيه جلسة');
  assert.equal(cur.fromApp, true, 'الجلسة جاية من الأرشيف');
  assert.equal(await window.FRA_NET.signedIn(), true);
});

test('الإضافة: من غير أي جلسة بتقول مش داخل', async () => {
  const { bootApp, read } = require('./helpers/dom.js');
  const { window } = await bootApp({ storage: { entries: [], prefs: {} }, signedOut: true });
  window.FRA_EXT_CONFIG = { url: 'https://abcdefghijklmnop.supabase.co', anonKey: 'k'.repeat(40) };
  window.eval(read('extension/lib/net.js'));
  assert.equal(await window.FRA_NET.signedIn(), false);
  const res = await window.FRA_NET.saveItem({ url: 'https://www.facebook.com/reel/1', title: 'x', tags: [] });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no-session');
});
