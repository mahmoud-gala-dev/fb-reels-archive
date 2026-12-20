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
