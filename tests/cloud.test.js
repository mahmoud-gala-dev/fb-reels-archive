/* اختبارات منطق السحابة النقي: تحويل الحالة، الدمج بالحقول، وخطة المزامنة */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../cloud-core.js');

function state(over) {
  return Object.assign({
    entries: [
      { id: 'e1', url: 'https://www.facebook.com/reel/1', title: 'ريل أول', tags: ['فضاء'], comments: [{ text: 'ليه', createdAt: '2026-12-01T00:00:00.000Z' }], createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z', article: { markdown: '# عنوان', updatedAt: '2026-12-02T00:00:00.000Z' } }
    ],
    tagMeta: { 'فضاء': { color: '#123456', parent: '' } },
    folders: [{ id: 'f1', name: 'علوم', createdAt: '2026-12-01T00:00:00.000Z' }],
    sections: [],
    tombstones: [{ id: 'dead1', deletedAt: '2026-12-03T00:00:00.000Z' }],
    prefs: { theme: 'dark' },
    meta: { lastBackupAt: '2026-12-04T00:00:00.000Z' }
  }, over || {});
}

test('mapState: بيحوّل الحالة لصفوف بنفس الشكل', () => {
  const m = C.mapState(state(), 'user-1');
  assert.equal(m.reels.length, 1);
  assert.equal(m.reels[0].id, 'e1');
  assert.equal(m.reels[0].title, 'ريل أول');
  assert.equal(JSON.stringify(m.reels[0].tags), JSON.stringify(['فضاء']));
  assert.equal(m.reels[0].description, '');
  assert.equal(m.articles.length, 1);
  assert.equal(m.articles[0].reel_id, 'e1');
  assert.equal(m.articles[0].markdown, '# عنوان');
  assert.equal(m.tags.length, 1);
  assert.equal(m.tags[0].key, 'فضاء');
  assert.equal(m.folders.length, 1);
  assert.equal(m.tombstones[0].reel_id, 'dead1');
  assert.equal(m.settings.prefs.theme, 'dark');
});

test('rowsToState: رجوع من الصفوف بيرجّع نفس المعنى', () => {
  const m = C.mapState(state(), 'user-1');
  const back = C.rowsToState({ reels: m.reels, articles: m.articles, tags: m.tags, folders: m.folders, sections: [], tombstones: m.tombstones, settings: [{ prefs: { theme: 'dark' }, meta: {} }] });
  assert.equal(back.entries[0].title, 'ريل أول');
  assert.equal(back.entries[0].url, 'https://www.facebook.com/reel/1');
  assert.equal(back.entries[0].desc, '');
  assert.equal(back.articles.e1.markdown, '# عنوان');
  assert.equal(back.tagMeta['فضاء'].color, '#123456');
  assert.equal(back.tombstones[0].id, 'dead1');
  assert.equal(back.prefs.theme, 'dark');
});

test('diffFields: بيعرف الحقول اللي اتغيّرت بس', () => {
  const a = C.entryToRow({ id: 'x', url: 'u', title: 'قديم', fav: false });
  const b = C.entryToRow({ id: 'x', url: 'u', title: 'جديد', fav: false });
  assert.equal(JSON.stringify(C.diffFields(a, b)), JSON.stringify(['title']));
  assert.equal(C.diffFields(a, a).length, 0);
});

test('planSync: صف جديد = insert، وصف بعيد لوحده = pull', () => {
  const plan = C.planSync([{ id: 'a', rev: 0, title: 'جديد' }], [{ id: 'b', rev: 1 }], { touched: {} });
  assert.equal(plan.push.length, 1);
  assert.equal(plan.push[0].reason, 'insert');
  assert.equal(plan.pull.length, 1);
  assert.equal(plan.pull[0].id, 'b');
});

test('planSync: تعديل محلي من غير تغيير بعيد = update بـrev متوقع', () => {
  const plan = C.planSync([{ id: 'a', rev: 3, title: 'محلي' }], [{ id: 'a', rev: 3, title: 'بعيد' }], { touched: { a: ['title'] } });
  assert.equal(plan.push.length, 1);
  assert.equal(plan.push[0].reason, 'update');
  assert.equal(plan.push[0].expectedRev, 3);
  assert.equal(plan.conflicts.length, 0);
});

test('planSync: تغيير في الاتنين = دمج بالحقول وتعارض مسجّل مش ضياع', () => {
  const base = { a: { rev: 2, title: 'أساس', fav: false, comments: [] } };
  const local = { id: 'a', rev: 2, title: 'نسختي', fav: true, comments: [] };
  const remote = { id: 'a', rev: 5, title: 'نسخة السحابة', fav: false, comments: [{ text: 'من الجهاز التاني' }] };
  const plan = C.planSync([local], [remote], { touched: { a: ['title', 'fav'] }, base: base });
  assert.equal(plan.push.length, 1);
  assert.equal(plan.push[0].reason, 'merge');
  assert.equal(plan.push[0].row.title, 'نسختي', 'الحقل المتعارض بيفضل معايا');
  assert.equal(plan.push[0].row.fav, true);
  assert.equal(JSON.stringify(plan.push[0].row.comments), JSON.stringify([{ text: 'من الجهاز التاني' }]), 'حقل مش لمسته ياخد نسخة السحابة');
  assert.equal(plan.conflicts.length, 1);
  assert.equal(JSON.stringify(plan.conflicts[0].fields), JSON.stringify(['title']));
});

test('planSync: من غير تعديل محلي = مفيش رفع', () => {
  const plan = C.planSync([{ id: 'a', rev: 2 }], [{ id: 'a', rev: 2 }], { touched: {} });
  assert.equal(plan.push.length, 0);
  assert.equal(plan.unchanged, 1);
});

test('applyPull: بيضيف الجديد، بيحدّث الأحدث، وبيتجاهل المحذوف', () => {
  const st = { entries: [{ id: 'a', title: 'قديم', updatedAt: '2026-12-01T00:00:00.000Z' }], tombstones: [{ id: 'dead' }] };
  const res = C.applyPull(st, [
    { id: 'a', title: 'أحدث', updated_at: '2026-12-05T00:00:00.000Z', created_at: '2026-12-01T00:00:00.000Z' },
    { id: 'b', title: 'جديد', updated_at: '2026-12-05T00:00:00.000Z', created_at: '2026-12-05T00:00:00.000Z' },
    { id: 'dead', title: 'مش المفروض يرجع', updated_at: '2026-12-06T00:00:00.000Z' }
  ], st.tombstones);
  assert.equal(res.added, 1);
  assert.equal(res.updated, 1);
  assert.equal(res.entries.length, 2);
  assert.equal(res.entries.find((e) => e.id === 'a').title, 'أحدث');
  assert.equal(res.entries.some((e) => e.id === 'dead'), false);
});

test('applyPull: نسخة أقدم من المحلية مابتكتبش فوقها', () => {
  const st = { entries: [{ id: 'a', title: 'محلي جديد', updatedAt: '2026-12-09T00:00:00.000Z' }], tombstones: [] };
  const res = C.applyPull(st, [{ id: 'a', title: 'بعيد قديم', updated_at: '2026-12-01T00:00:00.000Z' }], []);
  assert.equal(res.entries[0].title, 'محلي جديد');
  assert.equal(res.updated, 0);
});

test('outbox: بيتجمع لكل صف وبيتنضف بعد الرفع', () => {
  let list = C.outboxAdd([], { id: 'a', fields: ['title'] });
  list = C.outboxAdd(list, { id: 'a', fields: ['fav'] });
  assert.equal(list.length, 1);
  assert.equal(JSON.stringify(list[0].fields), JSON.stringify(['title', 'fav']));
  list = C.outboxAdd(list, { id: 'b', fields: ['tags'] });
  assert.equal(list.length, 2);
  assert.equal(C.outboxClear(list, ['a']).length, 1);
});

test('applyPull: الريل اللي اتحذف على جهاز تاني بيتشال من هنا كمان', () => {
  const st = { entries: [{ id: 'a', title: 'حي' }, { id: 'b', title: 'محذوف' }], tombstones: [] };
  const res = C.applyPull(st, [], [{ reel_id: 'b', deleted_at: '2026-12-20T00:00:00.000Z' }]);
  assert.deepEqual(res.entries.map((e) => e.id), ['a']);
  assert.equal(res.removed, 1);
  assert.deepEqual(res.removedIds, ['b']);
});

test('applyPull: من غير تومبستون مفيش حذف محلي', () => {
  const st = { entries: [{ id: 'a' }, { id: 'b' }], tombstones: [] };
  const res = C.applyPull(st, [], []);
  assert.equal(res.entries.length, 2);
  assert.equal(res.removed, 0);
});

test('applyPull: التومبستون المحلي بيشيل الصف كمان', () => {
  const st = { entries: [{ id: 'a' }, { id: 'b' }], tombstones: [{ id: 'b', deletedAt: '2026-12-20T00:00:00.000Z' }] };
  const res = C.applyPull(st, [], null);
  assert.deepEqual(res.entries.map((e) => e.id), ['a']);
});

test('applyPull: الحذف المحلي ما بيرجعش لو الصف لسه في السحابة', () => {
  const st = { entries: [{ id: 'a' }], tombstones: [{ id: 'b', deletedAt: '2026-12-21T00:00:00.000Z' }] };
  const res = C.applyPull(st, [{ id: 'b', title: 'لسه في السحابة', updated_at: '2026-12-21T00:00:00.000Z' }], []);
  assert.deepEqual(res.entries.map((e) => e.id), ['a']);
  assert.equal(res.added, 0);
});

test('mapState: تاريخ الحذف بيتاخد من at كمان مش deletedAt بس', () => {
  const m = C.mapState({ entries: [], tombstones: [{ id: 'x', at: '2026-12-21T09:00:00.000Z' }] }, 'u');
  assert.equal(m.tombstones[0].deleted_at, '2026-12-21T09:00:00.000Z');
});

/* ===== v178: سلة المحذوفات بتتزامن بين الأجهزة ===== */
test('v178 mergeTrash: الأحدث بيكسب، واللي رجع للأرشيف أو اتحذف نهائي أو عدّى ٣٠ يوم بيتشال', () => {
  const C = require('../cloud-core.js');
  const now = Date.now();
  const out = C.mergeTrash(
    [{ entry: { id: 'live' }, deletedAt: new Date(now - 1000).toISOString() },
      { entry: { id: 'both' }, deletedAt: new Date(now - 9000).toISOString() }],
    [{ entry: { id: 'both' }, deletedAt: new Date(now - 500).toISOString() },
      { entry: { id: 'remoteOnly' }, deletedAt: new Date(now - 2000).toISOString() },
      { entry: { id: 'purged' }, deletedAt: new Date(now - 100).toISOString() },
      { entry: { id: 'expired' }, deletedAt: new Date(now - 40 * 864e5).toISOString() }],
    new Set(['live']), new Set(['purged']), now
  );
  const ids = out.map((r) => r.entry.id);
  assert.deepEqual(ids, ['both', 'remoteOnly'], 'الترتيب بالأحدث والفلترة صح: ' + ids.join(','));
  assert.equal(out[0].deletedAt, new Date(now - 500).toISOString(), 'التاريخ الأحدث هو اللي اتحفظ');
});

test('v178 toRemote: السلة بتتبعت جوه settings.meta، وصور data: مش بتترفع معاها', () => {
  const C = require('../cloud-core.js');
  const state = {
    entries: [], articles: {}, tagMeta: {}, folders: [], sections: [], tombstones: [], prefs: {},
    meta: { cloudRev: 7 },
    trash: [{ entry: { id: 't1', url: 'https://www.facebook.com/reel/1', title: 'x', posterUrl: 'data:image/png;base64,AAAA' }, deletedAt: '2026-12-29T10:00:00.000Z', index: 0 }]
  };
  const remote = C.mapState(state, 'u1');
  assert.equal(remote.settings.meta.trash.length, 1);
  assert.equal(remote.settings.meta.trash[0].entry.id, 't1');
  assert.equal(remote.settings.meta.trash[0].entry.posterUrl, '', 'صورة data: اتشالت من الرفع');
  assert.equal(remote.settings.meta.cloudRev, 7, 'باقي الميتا زي ما هي');
});

test('v178 rowsToState: السلة بترجع من صف settings', () => {
  const C = require('../cloud-core.js');
  const got = C.rowsToState({ settings: { prefs: {}, meta: { trash: [{ entry: { id: 'x', url: 'u' }, deletedAt: '2026-12-30T08:00:00.000Z', index: 2 }] } } });
  assert.equal(got.trash.length, 1);
  assert.equal(got.trash[0].entry.id, 'x');
  assert.equal(got.trash[0].index, 2);
});
