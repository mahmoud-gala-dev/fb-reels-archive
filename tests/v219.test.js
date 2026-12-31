/* v219: معلومات الريل، التقييم/الأولوية، الخلاصة، التقدّم، الإحصاء، التبويبات، تشغيل النتايج */
const test = require('node:test');
const assert = require('node:assert/strict');
const { bootApp, entry } = require('./helpers/dom.js');

const RX = {
  a1: {
    rating: 4, priority: 'soon', takeaway: 'أقلل السكر لنص كوباية',
    opens: 3, watchSec: 240, lastOpenAt: '2026-12-30T21:00:00.000Z',
    durMs: 46000, posMs: 21000,
    info: { views: '346K', reactions: '3.2K', publishedAt: '2026-10-20T10:00:00.000Z', summary: 'ملخص تجريبي للريل.' }
  },
  a2: { rating: 2, priority: 'later', durMs: 90000 }
};

function storage() {
  return {
    entries: [
      entry({ id: 'a1', title: 'ريل أول', tags: ['وصفات'], comments: [{ id: 'c1', text: 'ملاحظة', createdAt: '2026-12-29T10:00:00.000Z' }] }),
      entry({ id: 'a2', title: 'ريل تاني', tags: ['برمجة'] }),
      entry({ id: 'a3', title: 'ريل تالت' })
    ],
    prefs: { theme: '', sort: 'new', onlyFav: false, sidebar: {}, reelx: RX }
  };
}

test('v219: صفحة الريل بتعرض المشاهدات والتفاعلات والتاريخ والمدة والملخص', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const info = doc.getElementById('watchInfo');
  assert.equal(info.hidden, false);
  assert.match(info.textContent, /346K/);
  assert.match(info.textContent, /3.2K/);
  assert.match(info.textContent, /0:46/);
  assert.match(info.textContent, /ملخص تجريبي للريل/);
});

test('v219: شريط «كمّل من» والتقييم والخلاصة والإحصاء ظاهرين', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const prog = doc.getElementById('watchProgress');
  assert.equal(prog.hidden, false);
  assert.match(prog.textContent, /كمّل من 0:21/);
  assert.match(prog.querySelector('.wp-fill').style.width, /46%/);
  assert.equal(doc.getElementById('watchRating').hidden, false);
  assert.equal(doc.querySelectorAll('#watchRating .wr-star.on').length, 4);
  assert.equal(doc.querySelector('#watchRating .wr-prio button[aria-pressed="true"]').textContent, 'شوفه قريب');
  assert.equal(doc.getElementById('watchTake').hidden, false);
  assert.equal(doc.querySelector('#watchTakeText').value, 'أقلل السكر لنص كوباية');
  assert.match(doc.getElementById('watchStats').textContent, /فتحته [34]/);
});

test('v219: تقييم من صفحة الريل بيتحفظ وبيظهر نجوم على الكارت', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.navigateTo('#/watch/a2');
  await new Promise((r) => setTimeout(r, 60));
  const stars = doc.querySelectorAll('#watchRating .wr-star');
  stars[4].click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(app.state().prefs.reelx.a2.rating, 5);
  app.navigateTo('#/');
  await new Promise((r) => setTimeout(r, 60));
  const card = doc.querySelector('#list .vcard[data-id="a2"]');
  assert.equal(card.querySelector('.card-rating').textContent, '★★★★★');
});

test('v219: فلتر «المهم» بيعرض الريلز اللي أولويتها شوفه قريب بس', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.filter().priority = 'soon';
  app.renderGrid();
  await new Promise((r) => setTimeout(r, 30));
  const ids = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.deepEqual(ids, ['a1']);
  app.filter().priority = '';
});

test('v219: الترتيب بالأعلى تقييمًا والأطول مدة', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.state().prefs.sort = 'rating';
  app.renderGrid();
  await new Promise((r) => setTimeout(r, 30));
  let ids = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.equal(ids[0], 'a1');
  app.state().prefs.sort = 'longest';
  app.renderGrid();
  await new Promise((r) => setTimeout(r, 30));
  ids = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.equal(ids[0], 'a2');
  app.state().prefs.sort = 'new';
});

test('v219: الكارت بيعرض المدة وشريط التقدم والخلاصة', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.renderGrid();
  await new Promise((r) => setTimeout(r, 30));
  const card = doc.querySelector('#list .vcard[data-id="a1"]');
  assert.equal(card.querySelector('.dur-badge').textContent, '0:46');
  assert.match(card.querySelector('.card-progress i').style.width, /46%/);
  assert.match(card.querySelector('.vcard-take').textContent, /أقلل السكر/);
});

test('v219: تبويبات صفحة الريل بتخفي وتظهر الأقسام', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const tab = (k) => doc.querySelector('#watchTabs .wt-tab[data-wtab="' + k + '"]');
  tab('notes').click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(doc.getElementById('comments').classList.contains('wtab-off'), false);
  assert.equal(doc.getElementById('trBlock').classList.contains('wtab-off'), true);
  assert.equal(doc.getElementById('shotsBlock').classList.contains('wtab-off'), true);
  tab('all').click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(doc.getElementById('trBlock').classList.contains('wtab-off'), false);
  assert.equal(doc.getElementById('shotsBlock').classList.contains('wtab-off'), false);
});

test('v219: أدوات المشغل مقفولة افتراضيًا وبتفتح بالزرار', async () => {
  const { app, doc } = await bootApp({ storage: storage() });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(doc.getElementById('stageTools').hidden, true);
  assert.equal(app.state().prefs.ui.toolsOpen, undefined);
  app.state().prefs.ui.toolsOpen = true;
  app.renderGrid();
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.state().prefs.ui.toolsOpen, true);
});

test('v219: نتيجة البحث في الترانكسكريبت بتدي زر يقفز للثانية', async () => {
  const st = storage();
  st.entries = st.entries.map((e) => (e.id === 'a2'
    ? Object.assign({}, e, { title: 'auto-fit و auto-fill في CSS', transcriptText: 'كلام عن الشبكة auto-fit بيتمدد', transcript: { text: 'كلام عن الشبكة auto-fit بيتمدد', cueList: [{ t: 42, text: 'auto-fit بيتمدد' }, { t: 90, text: 'حاجة تانية' }] } })
    : e));
  const { app, doc } = await bootApp({ storage: st });
  app.filter().query = 'auto-fit';
  app.renderGrid();
  await new Promise((r) => setTimeout(r, 80));
  const chip = doc.querySelector('#list .vcard[data-id="a2"] .tr-jump');
  assert.ok(chip, 'لازم يبقى في زر وقت');
  assert.match(chip.textContent, /0:42/);
  chip.click();
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(app.route().view, 'watch');
  assert.equal(app.route().id, 'a2');
});

test('v221: نص البطاقة فيه العنوان والخلاصة والتاجات والرابط', async () => {
  const { app } = await bootApp({ storage: storage() });
  const e = app.state().entries.find((x) => x.id === 'a1');
  const lines = app.cardLines(e);
  assert.equal(lines[0], 'ريل أول');
  assert.match(lines.join(' | '), /أقلل السكر/);
  assert.match(lines.join(' | '), /#وصفات/);
  assert.match(lines.join(' | '), /facebook\.com\/reel/);
});

test('v221: الاقتباس بياخد نص الترانكسكريبت عند الثانية الصح', async () => {
  const st = storage();
  st.entries = st.entries.map((e) => (e.id === 'a2'
    ? Object.assign({}, e, { transcript: { cueList: [{ t: 5, text: 'أول جملة' }, { t: 40, text: 'الجملة اللي عند الأربعين' }, { t: 90, text: 'الجملة الأخيرة' }] } })
    : e));
  const { app } = await bootApp({ storage: st });
  const e = app.state().entries.find((x) => x.id === 'a2');
  assert.equal(app.cueAt(e, 45), 'الجملة اللي عند الأربعين');
  assert.equal(app.cueAt(e, 3), '');
});

test('v221: مساعد التنضيف بيلاقي التكرار والمهمل', async () => {
  const old = new Date(Date.now() - 240 * 86400000).toISOString();
  const st = {
    entries: [
      entry({ id: 'd1', title: 'وصفة كيكة التمر' }),
      entry({ id: 'd2', title: 'وصفة كيكة التمر' }),
      entry({ id: 's1', title: 'ريل قديم', createdAt: old }),
      entry({ id: 'w1', title: 'ريل قديم مشاهَد', createdAt: old, watched: true })
    ],
    prefs: { theme: '', sort: 'new', onlyFav: false, sidebar: {} }
  };
  const { app } = await bootApp({ storage: st });
  const g = app.cleanGroups();
  assert.equal(g.dupes.length, 1);
  assert.equal(g.dupes[0].list.length, 2);
  assert.equal(g.stale.map((e) => e.id).join(','), 's1');
});

test('v221: صفحة المراجعة بترسم صفوف التنضيف والأرشفة بتشتغل', async () => {
  const old = new Date(Date.now() - 240 * 86400000).toISOString();
  const st = {
    entries: [entry({ id: 'd1', title: 'ريل مكرر' }), entry({ id: 'd2', title: 'ريل مكرر' }), entry({ id: 's1', title: 'قديم', createdAt: old })],
    prefs: { theme: '', sort: 'new', onlyFav: false, sidebar: {} }
  };
  const { app, doc } = await bootApp({ storage: st });
  app.navigateTo('#/review');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(doc.getElementById('cleanBlock').hidden, false);
  assert.match(doc.getElementById('cleanNote').textContent, /1 مجموعة مكررة/);
  const arc = Array.from(doc.querySelectorAll('#cleanList .clean-item')).find((r) => r.textContent.includes('قديم')).querySelector('button.btn.ghost.small');
  arc.click();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(app.state().entries.find((e) => e.id === 's1').watched, true);
});
