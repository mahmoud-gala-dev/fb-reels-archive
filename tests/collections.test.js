/* اختبارات v216: تشغيل فولدر/قسم، فلترة «بدون قسم/فولدر»، والإسناد الجماعي بتراجع */
const test = require('node:test');
const assert = require('node:assert/strict');
const { bootApp, entry } = require('./helpers/dom.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function board() {
  return {
    entries: [
      entry({ id: 'a1', title: 'ريل أ', sectionId: 's1', folderId: 'f1', createdAt: '2026-12-05T10:00:00.000Z' }),
      entry({ id: 'a2', title: 'ريل ب', sectionId: 's1', createdAt: '2026-12-04T10:00:00.000Z' }),
      entry({ id: 'a3', title: 'ريل ج', sectionId: 's2', createdAt: '2026-12-03T10:00:00.000Z' }),
      entry({ id: 'a4', title: 'ريل د', createdAt: '2026-12-02T10:00:00.000Z' })
    ],
    folders: [{ id: 'f1', name: 'وصفات' }],
    sections: [{ id: 's1', name: 'طبخ' }, { id: 's2', name: 'رياضة' }],
    prefs: { sort: 'new' },
    tagMeta: {}
  };
}

test('بدون قسم: القسم السريع بيعرض اللي لسه من غير قسم بس', async () => {
  const { app } = await bootApp({ storage: board() });
  assert.equal(app.unassignedCount('section'), 1);
  assert.equal(app.unassignedCount('folder'), 3);

  app.toggleUnassigned('section');
  assert.equal(app.filter().noSection, true);
  assert.equal(app.currentView().map((e) => e.id).join(','), 'a4');

  app.toggleUnassigned('section');
  assert.equal(app.filter().noSection, false);
  assert.equal(app.currentView().length, 4);
});

test('إخفاء اللي من غير قسم بيفضل محفوظ في التفضيلات', async () => {
  const { app } = await bootApp({ storage: board() });
  app.toggleHide('section');
  assert.equal(app.state().prefs.hideNoSection, true);
  assert.equal(app.currentView().some((e) => !e.sectionId), false);
  assert.equal(app.currentView().length, 3);

  app.toggleHide('section');
  assert.equal(app.state().prefs.hideNoSection, false);
  assert.equal(app.currentView().length, 4);
});

test('فلتر التنظيم بيتشال كله من مسح فلتر التنظيم', async () => {
  const { app } = await bootApp({ storage: board() });
  app.toggleHide('section');
  app.toggleUnassigned('folder');
  app.clearOrgFilter();
  assert.equal(app.state().prefs.hideNoSection, false);
  assert.equal(app.filter().noSection, false);
  assert.equal(app.filter().noFolder, false);
  assert.equal(app.currentView().length, 4);
});

test('اختيار فولدر بيمسح فلتر «بدون فولدر» عشان ميتعارضوش', async () => {
  const { app } = await bootApp({ storage: board() });
  app.toggleUnassigned('folder');
  assert.equal(app.filter().noFolder, true);
  app.playCollection('folder', 'f1');
  assert.equal(app.filter().noFolder, false);
  assert.equal(app.filter().folder, 'f1');
});

test('تشغيل قسم: الترتيب هو ترتيب الشبكة وبس ريلز القسم', async () => {
  const { app } = await bootApp({ storage: board() });
  const ok = app.playCollection('section', 's1');
  assert.equal(ok, true);
  const pl = app.playlist();
  assert.equal(Array.from(pl.ids).join(','), 'a1,a2');
  assert.equal(pl.kind, 'section');
  assert.equal(pl.name, 'طبخ');
  assert.equal(pl.auto, true);
});

test('تشغيل فولدر وهمي أو فاضي مبيعملش قائمة', async () => {
  const storage = board();
  storage.folders.push({ id: 'f2', name: 'فاضي' });
  const { app } = await bootApp({ storage });
  assert.equal(app.playCollection('folder', 'f2'), false);
  assert.equal(app.playlist(), null);
  assert.equal(app.playCollection('folder', 'nope'), false);
});

test('التنقّل جوه صفحة الريل بيفضل في الفولدر/القسم الشغّال', async () => {
  const { app } = await bootApp({ storage: board() });
  app.playCollection('section', 's1');
  await wait(60);
  assert.equal(app.route().view, 'watch');
  assert.equal(app.route().id, 'a1');
  // قائمة الشبكة العامة فيها كل الأربعة — التنقّل لازم يفضل على الاتنين بتوع القسم
  app.filter().section = '';
  app.renderGrid();
  app.stepWatch(1);
  await wait(60);
  assert.equal(app.route().id, 'a2');
  // آخر ريل في القائمة: مفيش تالي
  assert.equal(app.stepWatch(1), false);
  assert.equal(app.route().id, 'a2');
});

test('قائمة بريل واحد مش بتتوسّع لكل الأرشيف', async () => {
  const storage = board();
  storage.entries = [entry({ id: 'only', title: 'وحيد', sectionId: 's1' })];
  const { app } = await bootApp({ storage });
  app.playCollection('section', 's1');
  await wait(60);
  assert.equal(Array.from(app.playlist().ids).join(','), 'only');
  assert.equal(app.stepWatch(1), false);
  assert.equal(app.route().id, 'only');
});

test('إيقاف التشغيل بيرجّع التنقّل لقائمة الشبكة', async () => {
  const { app } = await bootApp({ storage: board() });
  app.playCollection('section', 's1');
  await wait(60);
  app.stopPlaylist();
  assert.equal(app.playlist(), null);
  app.filter().section = '';
  app.renderGrid();
  app.stepWatch(1);
  await wait(60);
  assert.equal(app.route().id, 'a2');
});

test('زرار «شغّل القسم» في الشريط بيظهر مع اسم القسم وعدده', async () => {
  const { app, doc } = await bootApp({ storage: board() });
  const btn = doc.getElementById('playCollection');
  assert.equal(btn.hidden, true);
  app.filter().section = 's1';
  app.renderGrid();
  assert.equal(btn.hidden, false);
  assert.match(btn.textContent, /طبخ/);
  assert.match(btn.textContent, /2/);
  assert.equal(btn.dataset.kind, 'section');
  assert.equal(btn.dataset.id, 's1');
});

test('الشريط الجانبي: صف «بدون قسم» وزر تشغيل لكل فولدر/قسم', async () => {
  const { app, doc } = await bootApp({ storage: board() });
  const plays = Array.from(doc.querySelectorAll('#railSections .rail-play'));
  assert.equal(plays.length, 2);
  const un = doc.querySelector('#railSections [data-unassigned="section"]');
  assert.ok(un, 'صف بدون قسم موجود');
  assert.equal(un.querySelector('.rail-count').textContent, '1');
  assert.match(un.textContent, /بدون قسم/);
  assert.ok(doc.querySelector('#railFolders [data-unassigned="folder"]'));
  // زر التشغيل بيشغّل القسم فعلًا
  plays[0].dispatchEvent(new (doc.defaultView.MouseEvent)('click', { bubbles: true }));
  await wait(60);
  assert.equal(app.playlist().kind, 'section');
  assert.equal(Array.from(app.playlist().ids).join(','), 'a1,a2');
});

test('الإسناد الجماعي: كل المحدد بيتحفظ، والتراجع بيرجّع القديم بالظبط', async () => {
  const { app } = await bootApp({ storage: board() });
  const before = app.bulkAssign('section', 's2', ['a1', 'a4']);
  assert.equal(app.state().entries.find((e) => e.id === 'a1').sectionId, 's2');
  assert.equal(app.state().entries.find((e) => e.id === 'a4').sectionId, 's2');
  assert.equal(JSON.stringify(before), JSON.stringify([{ id: 'a1', was: 's1' }, { id: 'a4', was: '' }]));

  app.undoBulkAssign('section', before);
  assert.equal(app.state().entries.find((e) => e.id === 'a1').sectionId, 's1');
  assert.equal(app.state().entries.find((e) => e.id === 'a4').sectionId, '');
});

test('الإسناد الجماعي لفولدر بيشتغل على أكتر من ريل مرة واحدة', async () => {
  const { app } = await bootApp({ storage: board() });
  app.bulkAssign('folder', 'f1', ['a2', 'a3', 'a4']);
  assert.equal(app.state().entries.filter((e) => e.folderId === 'f1').map((e) => e.id).sort().join(','), 'a1,a2,a3,a4');
});

test('الشيل من القسم (بدون قسم) بيمسح الإسناد', async () => {
  const { app } = await bootApp({ storage: board() });
  app.bulkAssign('section', '', ['a1', 'a2']);
  assert.equal(app.state().entries.find((e) => e.id === 'a1').sectionId, '');
  assert.equal(app.unassignedCount('section'), 3);
});

test('«تحديد الكل» بيحدد كل نتايج العرض الحالي', async () => {
  const { app, doc } = await bootApp({ storage: board() });
  app.toggleSelectMode(true);
  app.renderGrid();
  app.filter().section = 's1';
  app.renderGrid();
  const all = doc.getElementById('selAll');
  assert.equal(all.disabled, false);
  all.dispatchEvent(new (doc.defaultView.MouseEvent)('click', { bubbles: true }));
  assert.equal(Array.from(app.selection()).sort().join(','), 'a1,a2');
  assert.match(all.textContent, /إلغاء تحديد الكل/);
  all.dispatchEvent(new (doc.defaultView.MouseEvent)('click', { bubbles: true }));
  assert.equal(app.selection().size, 0);
});
