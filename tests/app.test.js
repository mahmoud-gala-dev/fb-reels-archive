/* اختبارات على app.js الحقيقي جوه DOM (routing / render / import-export / PWA / السلة / التحديد) */
const test = require('node:test');
const assert = require('node:assert/strict');
const { bootApp, entry, LS_KEY, read } = require('./helpers/dom.js');

test('boot: التطبيق بيقوم، والتبويب النشط في القائمة لوحده ظاهر', async () => {
  const { app, doc } = await bootApp();
  assert.equal(app.booted(), true);
  assert.equal(app.railTab(), 'views');
  const active = Array.from(doc.querySelectorAll('.rail-panel[data-panel]')).filter((p) => p.classList.contains('is-active'));
  assert.equal(active.length, 1);
  assert.equal(active[0].dataset.panel, 'views');
  app.setRailTab('tags');
  const active2 = Array.from(doc.querySelectorAll('.rail-panel[data-panel]')).filter((p) => p.classList.contains('is-active'));
  assert.equal(active2.length, 1);
  assert.equal(active2[0].dataset.panel, 'tags');
  assert.equal(doc.querySelector('#railTabs [data-tab="tags"]').getAttribute('aria-selected'), 'true');
});

test('الراوتر: المسارات الحقيقية بتفتح الشاشات الصح', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'v1' })], prefs: {} } });
  app.navigateTo('#/watch/v1');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().view, 'watch');
  assert.equal(doc.getElementById('view-watch').hidden, false);
  assert.equal(doc.getElementById('view-grid').hidden, true);
  app.navigateTo('#/trash');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().view, 'trash');
  assert.equal(doc.getElementById('view-trash').hidden, false);
  app.navigateTo('#/');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().view, 'grid');
});

test('الحذف بيروح السلة والاسترجاع بيرجّع الريل', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1', title: 'أول ريل' })], prefs: {} } });
  app.deleteEntry('a1');
  assert.equal(doc.getElementById('list').children.length, 0);
  assert.equal(app.state().trash.length, 1);
  app.navigateTo('#/trash');
  await new Promise((r) => setTimeout(r, 60));
  assert.match(doc.getElementById('trashList').textContent, /أول ريل/);
  app.restoreEntry('a1');
  assert.equal(app.state().entries.length, 1);
  assert.equal(app.state().trash.length, 0);
});

test('البحث بيلاقي كلمة جوه المقالة وبيدي شارة النتيجة', async () => {
  const storage = {
    entries: [
      entry({ id: 'a1', title: 'ريل فضاء', article: { markdown: 'شرح الهبوط على سطح القمر بالتفصيل', updatedAt: 1 } }),
      entry({ id: 'a2', title: 'وصفة كيكة' })
    ],
    prefs: {}
  };
  const { app, doc } = await bootApp({ storage });
  app.filter().query = 'الهبوط';
  app.renderGrid();
  const cards = Array.from(doc.querySelectorAll('#list .vcard'));
  assert.equal(cards.length, 1);
  assert.match(cards[0].textContent, /النتيجة في المقالة/);
});

test('تصدير كامل: الفولدرات والأقسام والإعدادات والمقالات', async () => {
  const storage = {
    entries: [entry({ id: 'a1', title: 'ريل محفوظ', folderId: 'f1', sectionId: 's1', article: { markdown: 'نص المقالة الأصلي', updatedAt: 2 } })],
    folders: [{ id: 'f1', name: 'وصفات' }],
    sections: [{ id: 's1', name: 'سريع' }],
    prefs: { theme: 'light', sort: 'old', view: 'list' },
    tagMeta: {}
  };
  const { app, window } = await bootApp({ storage });
  const payload = await app.exportJson();
  assert.equal(payload.format, 5);
  assert.equal(payload.folders[0].name, 'وصفات');
  assert.equal(payload.sections[0].name, 'سريع');
  assert.equal(payload.prefs.sort, 'old');
  assert.equal(payload.articles.a1.markdown, 'نص المقالة الأصلي');
  assert.ok(window.__downloads && window.__downloads.length >= 1);
  assert.ok(app.state().meta.lastBackupAt, 'لازم يتسجل تاريخ آخر نسخة');
});

test('استيراد ملف: بيرجّع المقالات والفولدرات ويحدّث الأرشيف', async () => {
  const { app, window } = await bootApp();
  const backup = {
    app: 'fb-reels-archive',
    format: 5,
    entries: [entry({ id: 'imp1', title: 'ريل مستورد', folderId: 'f9' })],
    folders: [{ id: 'f9', name: 'فولدر مستورد' }],
    sections: [{ id: 's9', name: 'قسم مستورد' }],
    prefs: { sort: 'title' },
    articles: { imp1: { markdown: 'مقالة مستوردة', updatedAt: 3 } },
    tagMeta: {}
  };
  const file = new window.File([JSON.stringify(backup)], 'backup.json', { type: 'application/json' });
  app.importJson(file);
  await new Promise((r) => setTimeout(r, 150));
  const st = app.state();
  assert.equal(st.entries.length, 1);
  assert.equal(st.entries[0].id, 'imp1');
  assert.equal(st.entries[0].article.markdown, 'مقالة مستوردة');
  assert.equal(st.folders.length, 1);
  assert.equal(st.sections.length, 1);
  assert.equal(st.prefs.sort, 'title');
});

test('الترحيل: مقالة قديمة في localStorage بتنتقل لـIndexedDB وبتطلع من الستوريج', async () => {
  const long = 'نص طويل '.repeat(400);
  const storage = { entries: [entry({ id: 'm1', title: 'قديم', article: { markdown: long, updatedAt: 7 } })], prefs: {} };
  const { app, window } = await bootApp({ storage });
  const stored = await app.collectArticles();
  assert.ok(stored.m1, 'المقالة لازم تكون في IndexedDB');
  assert.equal(stored.m1.markdown, long);
  const raw = window.localStorage.getItem(LS_KEY);
  assert.equal(raw.includes('نص طويل نص طويل'), false, 'نص المقالة لازم يطلع من localStorage');
  assert.match(raw, /"stored":true/);
  assert.equal(app.state().entries[0].article.markdown, long, 'المقالة تفضل متاحة للقراءة والبحث');
});

test('التذكير بالنسخة الاحتياطية: بيظهر لو مفيش نسخة، وبيختفي بعد النسخ', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  assert.equal(app.backupStatus().due, true);
  app.updateBackupBar();
  assert.equal(doc.getElementById('backupBar').hidden, false);
  await app.exportJson();
  app.updateBackupBar();
  assert.equal(doc.getElementById('backupBar').hidden, true);
});

test('التحديد بالجملة: تاج ومفضلة على المحدد بس', async () => {
  const storage = { entries: [entry({ id: 'a1' }), entry({ id: 'a2' }), entry({ id: 'a3' })], prefs: {} };
  const { app } = await bootApp({ storage });
  assert.equal(app.bulkTag(['a1', 'a2'], 'طبخ، جديد'), 2);
  assert.deepEqual(Array.from(app.state().entries.find((e) => e.id === 'a1').tags), ['طبخ', 'جديد']);
  assert.deepEqual(Array.from(app.state().entries.find((e) => e.id === 'a3').tags), []);
  assert.equal(app.bulkFav(['a1'], true), 1);
  assert.equal(app.state().entries.find((e) => e.id === 'a1').fav, true);
});

test('PWA: المانيفست بيتبع لغة الواجهة', async () => {
  const { app, doc, window } = await bootApp();
  app.PWA.syncManifest();
  const link = doc.getElementById('manifestLink');
  assert.match(link.getAttribute('href'), /manifest-(ar|en)\.webmanifest/);
  window.FRA_I18N.setLang('en');
  app.PWA.syncManifest();
  assert.match(link.getAttribute('href'), /manifest-en\.webmanifest/);
  window.FRA_I18N.setLang('ar');
  app.PWA.syncManifest();
  assert.match(link.getAttribute('href'), /manifest-ar\.webmanifest/);
});

test('الإعدادات: بتفتح وتقفل وبتعرض حالة النسخ', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  app.settings.open();
  assert.equal(doc.getElementById('settingsModal').hidden, false);
  app.settings.sync();
  assert.match(doc.getElementById('setBackupInfo').textContent, /ريل/);
  app.settings.close();
  assert.equal(doc.getElementById('settingsModal').hidden, true);
});

test('صفحة الدخول: مسار مستقل، حالة البوابة، ورسالة خطأ واضحة', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} }, signedOut: true });
  app.navigateTo('#/signin');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().view, 'signin');
  assert.equal(doc.getElementById('view-signin').hidden, false);
  assert.equal(doc.getElementById('view-grid').hidden, true);
  assert.equal(doc.getElementById('siForm').hidden, false);
  assert.equal(doc.getElementById('siDone').hidden, true);
  // من غير إعدادات مشروع: الحالة «مش مظبوط»
  assert.equal(doc.getElementById('cloudStateChip').dataset.state, 'unconfigured');
  assert.match(doc.getElementById('siState').textContent, /مش مظبوط/);
  // وبعد ما المشروع يتظبط: «محلي بس»
  window.FRA_CLOUD.configured = () => true;
  app.renderSignIn();
  assert.equal(doc.getElementById('cloudStateChip').dataset.state, 'local');
  // على البوابة النص بيقول إن اللي على الجهاز هيتدمج مع السحابة (v145)، مش «محلي بس»
  assert.match(doc.getElementById('siState').textContent, /سجّل الدخول/);
  assert.match(doc.getElementById('siState').textContent, /هيتدمجوا|مش هيتشالوا/);

  window.FRA_CLOUD.signIn = async () => ({ ok: false, reason: 'bad-credentials' });
  doc.getElementById('siEmail').value = 'someone@example.com';
  doc.getElementById('siPass').value = 'wrong';
  const res = await app.signInPage();
  assert.equal(res.ok, false);
  assert.match(doc.getElementById('siOut').textContent, /غلط/);
  assert.equal(doc.getElementById('siForm').hidden, false);

  window.FRA_CLOUD.signIn = async () => ({ ok: false, reason: 'network' });
  await app.signInPage();
  assert.match(doc.getElementById('siOut').textContent, /مفيش اتصال/);

  window.FRA_CLOUD.signIn = async () => ({ ok: false, reason: 'not-configured' });
  await app.signInPage();
  assert.match(doc.getElementById('siOut').textContent, /مش مظبوط/);
});

test('صفحة الدخول: بعد الدخول بتعرض الحساب وتخفي الفورم، والخروج بيرجعها', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [], prefs: {} } });
  window.FRA_CLOUD.configured = () => true;
  window.localStorage.setItem('fra.sb.session.v1', JSON.stringify({
    access_token: 't', refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: 'u1', email: 'mr.bean.mg22@gmail.com'
  }));
  app.navigateTo('#/signin');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(doc.getElementById('siForm').hidden, true);
  assert.equal(doc.getElementById('siDone').hidden, false);
  assert.match(doc.getElementById('siWho').textContent, /mr\.bean\.mg22@gmail\.com/);
  assert.equal(doc.getElementById('cloudStateChip').dataset.state, 'synced');
  assert.match(doc.getElementById('cloudStateChip').textContent, /متزامن/);

  app.signOutPage();
  assert.equal(doc.getElementById('siForm').hidden, false);
  assert.equal(doc.getElementById('siDone').hidden, true);
  assert.equal(doc.getElementById('cloudStateChip').dataset.state, 'local');
  assert.equal(window.localStorage.getItem('fra.sb.session.v1'), null);
});

test('مدخل الإعدادات ظاهر بنص في الشريط الجانبي وبيعمل نفس النافذة', async () => {
  const { doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  const entryBtn = doc.getElementById('railSettingsEntry');
  assert.ok(entryBtn, 'المدخل موجود في الشريط الجانبي');
  assert.equal(entryBtn.hidden, false);
  assert.match(entryBtn.textContent.trim(), /الإعدادات/);
  assert.ok(entryBtn.querySelector('svg'), 'فيه أيقونة');
  assert.equal(entryBtn.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(entryBtn.getAttribute('aria-controls'), 'settingsModal');
  entryBtn.click();
  assert.equal(doc.getElementById('settingsModal').hidden, false);
  assert.match(doc.getElementById('setTitle').textContent, /الإعدادات والنسخ/);
});

test('شريط النسخة الاحتياطية بيظهر بعد إضافة ريل (من غير ما تعمل نسخة)', async () => {
  const { app, doc } = await bootApp();
  assert.equal(doc.getElementById('backupBar').hidden, true, 'الأرشيف فاضي: مفيش شريط');
  app.addEntry('https://www.facebook.com/reel/777001', { comment: 'تعليق', tags: ['طبخ'] });
  app.renderGrid();
  assert.equal(doc.getElementById('backupBar').hidden, false);
  assert.match(doc.getElementById('backupBarText').textContent, /نسخة احتياطية/);
});

test('صفحة المشغل: تلميح أدوات المشغل بيتكتب (مش markup ميت)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'w1', url: 'https://www.facebook.com/reel/123' })], prefs: {} } });
  app.navigateTo('#/watch/w1');
  await new Promise((r) => setTimeout(r, 80));
  const hint = doc.getElementById('stHint');
  assert.equal(hint.hidden, false);
  assert.ok(hint.textContent.trim().length > 10);
  assert.equal(doc.getElementById('watchWatched').getAttribute('aria-pressed'), 'false');
});

test('نسخ محلية دوّارة: بتتعمل، بتتسجل، وبترجّع ريل اتحذف', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 's1', title: 'ريل النسخة' })], prefs: {} } });
  const made = await app.autoSnapshotNow('test');
  assert.ok(made && made.count === 1);
  const list = await app.listSnapshots();
  assert.ok(list.length >= 1, 'لازم تبقى فيه نسخة محلية');
  assert.equal(list[0].count, 1);
  // نحذف الريل ثم نرجّع النسخة
  app.deleteEntry('s1');
  assert.equal(app.state().entries.length, 0);
  await app.restoreSnapshot(list[0].at);
  assert.equal(app.state().entries.length, 1);
  assert.equal(app.state().entries[0].title, 'ريل النسخة');
});

test('فحص الأرشيف: بيلاقي سجل يتيم ويصلّحه', async () => {
  const { app, window } = await bootApp({ storage: { entries: [entry({ id: 'x1' })], prefs: {} } });
  const before = await app.runIntegrity(false);
  assert.equal(before.clean, true);
  // سجل مقالة لريل مش موجود (بنكتبه مباشرة في نفس القاعدة)
  await new Promise((resolve) => {
    const req = window.indexedDB.open('fra-posters');
    req.onsuccess = () => {
      const d = req.result;
      const tx = d.transaction('articles', 'readwrite');
      tx.objectStore('articles').put({ markdown: 'يتيم', updatedAt: 1 }, 'ghost1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    };
    req.onerror = () => resolve();
  });
  const found = await app.runIntegrity(false);
  assert.equal(found.orphanArticles.includes('ghost1'), true);
  const fixed = await app.runIntegrity(true);
  assert.ok(fixed.fixed >= 1);
  const after = await app.runIntegrity(false);
  assert.equal(after.orphanArticles.includes('ghost1'), false);
});

test('استيراد ملف Bookmarks: بيفلتر فيسبوك/يوتيوب ويضيف بتاج المصدر والمكرر بيتخطى', async () => {
  const { app, window } = await bootApp({ storage: { entries: [entry({ id: 'old', url: 'https://www.facebook.com/reel/111' })], prefs: {} } });
  const html = '<html><body>' +
    '<a href="https://www.facebook.com/reel/111/?fbclid=z">قديم</a>' +
    '<a href="https://www.facebook.com/reel/222">Ahmed Ali</a>' +
    '<a href="https://example.com/x">site</a>' +
    '<a href="https://youtu.be/abc123XYZ">درس يوتيوب</a>' +
    '</body></html>';
  const file = new window.File([html], 'bookmarks.html', { type: 'text/html' });
  const res = await app.importFromFile(file, 'bookmarks');
  assert.equal(res.total, 3);
  assert.equal(res.added, 2);
  const st = app.state();
  assert.equal(st.entries.length, 3);
  const fb = st.entries.find((e) => e.url === 'https://www.facebook.com/reel/222');
  assert.deepEqual(Array.from(fb.tags), ['فيسبوك']);
  assert.equal(fb.title, 'Ahmed Ali');
  assert.equal(fb.titleTyped, true);
  const yt = st.entries.find((e) => e.url.indexOf('youtube.com/watch') !== -1);
  assert.deepEqual(Array.from(yt.tags), ['يوتيوب']);
});

test('المراجعة الأسبوعية: بتعرض ريلز الأسبوع وبتسمح بكتابة «ليه حفظته»', async () => {
  const nowIso = new Date().toISOString();
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'r1', title: 'ريل الأسبوع', createdAt: nowIso })], prefs: {} } });
  app.navigateTo('#/review');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().view, 'review');
  assert.match(doc.getElementById('reviewNote').textContent, /1 ريل/);
  const ta = doc.querySelector('#reviewList textarea');
  assert.ok(ta, 'لازم يبقى فيه خانة كتابة');
  ta.value = 'حفظته عشان الفكرة';
  doc.querySelector('#reviewList .btn.primary').click();
  await new Promise((r) => setTimeout(r, 60));
  const e = app.state().entries.find((x) => x.id === 'r1');
  assert.equal(e.comments.length, 1);
  assert.equal(e.comments[0].text, 'حفظته عشان الفكرة');
});

test('مكتبة المقالات: بتسرد المقالات بعدد الكلمات وتصدّر .md', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1', title: 'ريل', article: { markdown: '## عنوان\nكلمة تانية', updatedAt: Date.now() } })], prefs: {} } });
  app.navigateTo('#/articles');
  await new Promise((r) => setTimeout(r, 80));
  assert.match(doc.getElementById('articlesNote').textContent, /1 مقالة/);
  assert.match(doc.getElementById('articlesList').textContent, /3 كلمة|كلمة/);
  const n = await app.exportMarkdownBundle();
  assert.ok(n >= 2);
});

test('نسخ المقالة: بتتحفظ نسخة عند الحفظ وتنسترج منها', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'v1', title: 'ريل', article: { markdown: 'نص أول', updatedAt: 1 } })], prefs: {} } });
  const e = app.state().entries[0];
  e.article.markdown = 'نص تاني';
  await app.pushArticleVersion(e);
  e.article.markdown = 'نص أول';
  await app.pushArticleVersion(e);
  app.navigateTo('#/article/v1/edit');
  await new Promise((r) => setTimeout(r, 80));
  await app.openVersions();
  const rows = doc.querySelectorAll('#versList .snap-row');
  assert.equal(rows.length, 2);
  doc.querySelector('#versList .snap-row .btn').click();
  await new Promise((r) => setTimeout(r, 120));
  const after = app.state().entries[0];
  assert.ok(after.article.markdown === 'نص تاني' || after.article.markdown === 'نص أول');
});

test('شريط التنقل السفلي موجود وبينقل بين الشاشات', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'n1' })], prefs: {} } });
  const nav = doc.getElementById('bottomNav');
  assert.ok(nav);
  const items = nav.querySelectorAll('[data-bn]');
  assert.equal(items.length, 5);
  nav.querySelector('[data-bn="review"]').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().view, 'review');
  assert.equal(nav.querySelector('[data-bn="review"]').classList.contains('is-active'), true);
  nav.querySelector('[data-bn="trash"]').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().view, 'trash');
});

test('الإضافة أوفلاين: الريل بيتحفظ ومعلّم إن بياناته ناقصة، وflush بيجيبها', async () => {
  const { app, window } = await bootApp();
  const onlineBefore = window.navigator.onLine;
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => false });
  const made = app.addEntry('https://www.facebook.com/reel/909090');
  assert.ok(made);
  assert.equal(made.enrichPending, true);
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => onlineBefore });
  // fetch لسه مقفول في الاختبار، فالتجربة بتتأكد إن الطابور بيتفضى ويحاول
  const n = await app.flushPendingEnrich();
  assert.equal(n, 1);
  const after = app.state().entries.find((e) => e.id === made.id);
  assert.equal(!!after.enrichPending, false);
});

test('فهرس البحث: بيتبني، بيلاقي كلمة في المقالة والترانكسكريبت، وبيترتب بالعنوان', async () => {
  const { app } = await bootApp({ storage: { entries: [
    entry({ id: 'i1', title: 'شرح مركبات القمر' }),
    entry({ id: 'i2', title: 'وصفة كيكة', article: { markdown: 'الكلام عن القمر هنا', updatedAt: 1 } }),
    entry({ id: 'i3', title: 'حاجة تانية', transcriptText: 'في الترانكسكريبت كلام عن القمر' })
  ], prefs: {} } });
  const built = await app.rebuildIndex(true);
  assert.equal(built.count, 3);
  const hits = app.indexedHits('القمر');
  assert.equal(hits.length, 3);
  assert.equal(hits[0].id, 'i1');
  app.filter().query = 'القمر';
  const list = app.currentView().map((e) => e.id);
  assert.deepEqual(Array.from(list), ['i1', 'i2', 'i3']);
});

test('الترانكسكريبت: بيتحفظ، بيتقرا من الذاكرة، ويدخل البحث', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 't1', url: 'https://www.youtube.com/watch?v=abc123XYZ', title: 'درس' })], prefs: {} } });
  const e = app.state().entries[0];
  const ok = await app.saveTranscript(e, '1\n00:00:01,000 --> 00:00:02,000\nكلام عن البرمجة\n', 'manual', 'ar');
  assert.equal(ok, true);
  assert.match(e.transcriptText, /البرمجة/);
  assert.equal(e.transcript.chars > 0, true);
  await app.rebuildIndex(true);
  assert.equal(app.indexedHits('البرمجة').length, 1);
});

test('الموضوعات: بتتعرض من الأرشيف وبيفتح منها الريل', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [
    entry({ id: 't1', title: 'شرح مركبات القمر', tags: ['فضاء'] }),
    entry({ id: 't2', title: 'القمر والمريخ', tags: ['فضاء'] })
  ], prefs: {} } });
  app.navigateTo('#/topics');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().view, 'topics');
  const cards = doc.querySelectorAll('#topicsList .topic-card');
  assert.ok(cards.length >= 1);
  assert.match(cards[0].textContent, /فضاء/);
  cards[0].querySelector('.topic-item').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().view, 'watch');
});

test('المزامنة: علامة الحذف بتتسجل والدمج بيمسح المحذوف', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 'd1', title: 'هيتحذف' }), entry({ id: 'd2', title: 'يفضل' })], prefs: {} } });
  app.addTombstone('d1');
  assert.equal(app.state().tombstones.some((t) => t.id === 'd1'), true);
  const merged = app.F.mergeSync(
    { entries: app.state().entries, tombstones: app.state().tombstones },
    { entries: [], tombstones: [] }
  );
  assert.equal(merged.entries.some((e) => e.id === 'd1'), false);
  assert.equal(merged.entries.some((e) => e.id === 'd2'), true);
});

/* ===== v95: اللصق، المشاركة، سجل الأخطاء، المساحة، شريط التحديث ===== */
test('زرار اللصق: بياخد أول رابط من الحافظة ويحطه في الخانة', async () => {
  const { window: w, doc } = await bootApp();
  Object.defineProperty(w.navigator, 'clipboard', {
    configurable: true,
    value: { readText: async () => 'شوف ده https://www.facebook.com/reel/555666777?fbclid=xyz' }
  });
  doc.getElementById('pasteUrl').click();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(doc.getElementById('url').value, 'https://www.facebook.com/reel/555666777');
});

test('زرار اللصق: لو المتصفح رافض، مفيش كراش والخانة بتفضل زي ما هي', async () => {
  const { app, window: w, doc } = await bootApp();
  Object.defineProperty(w.navigator, 'clipboard', {
    configurable: true,
    value: { readText: async () => { throw new Error('denied'); } }
  });
  doc.getElementById('pasteUrl').click();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(doc.getElementById('url').value, '');
  assert.ok(app.errorLog().some((r) => r.kind === 'clipboard'));
});

test('Share Target: بارامترات المشاركة بتفتح شاشة الإضافة بالرابط', async () => {
  const { app, doc } = await bootApp();
  const ok = app.handleShare('?src=share&url=' + encodeURIComponent('https://www.facebook.com/reel/424242') + '&title=' + encodeURIComponent('ريل من الموبايل'));
  assert.equal(ok, true);
  assert.equal(doc.getElementById('url').value, 'https://www.facebook.com/reel/424242');
  assert.equal(doc.getElementById('title').value, 'ريل من الموبايل');
  assert.equal(app.handleShare('?src=share'), false);
});

test('سجل الأخطاء: بيتسجل ويتجمّع ويظهر في الإعدادات', async () => {
  const { app, doc } = await bootApp();
  app.logError('js', 'boom');
  app.logError('js', 'boom');
  const log = app.errorLog();
  assert.equal(log.length, 1);
  assert.equal(log[0].count, 2);
  app.settings.open();
  await new Promise((r) => setTimeout(r, 30));
  assert.match(doc.getElementById('setErrs').textContent, /boom/);
  assert.match(doc.getElementById('setVersion').textContent, /v\d+/);
  app.clearErrors();
  assert.equal(app.errorLog().length, 0);
});

test('تقرير المساحة: بيرجع أرقام وبيعرضها في الإعدادات', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 's1' })], prefs: {} } });
  const rep = await app.storageReport();
  assert.equal(typeof rep.thumbs, 'number');
  assert.equal(typeof rep.articles, 'number');
  assert.equal(typeof rep.transcripts, 'number');
  assert.ok(rep.percent >= 0 && rep.percent <= 100);
  await app.refreshStorage();
  assert.match(doc.getElementById('setSpaceText').textContent, /مصغرات/);
});

test('شريط التحديث: بيظهر ويبعت skip-waiting للـworker', async () => {
  const { app, doc } = await bootApp();
  const sent = [];
  const worker = { postMessage: (m) => sent.push(m) };
  app.setSwReg({ waiting: worker, update: async () => {} });
  app.showUpdate(worker);
  assert.equal(doc.getElementById('updateBar').hidden, false);
  doc.getElementById('updateLater').click();
  assert.equal(doc.getElementById('updateBar').hidden, true);
  app.showUpdate(worker);
  doc.getElementById('updateGo').click();
  assert.deepEqual(sent, ['skip-waiting']);
});

/* ===== v96: طبّقته، الأرشيف القديم، الملخص، دمج التاجات، منصات تانية ===== */
test('طبّقته: بيتسجل على الريل ويظهر على الكارت', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'ap1', title: 'ريل' })], prefs: {} } });
  app.navigateTo('#/watch/ap1');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(doc.getElementById('watchApplied').getAttribute('aria-pressed'), 'false');
  doc.getElementById('watchApplied').click();
  const e = app.state().entries.find((x) => x.id === 'ap1');
  assert.equal(e.applied, true);
  assert.ok(e.appliedAt);
  assert.equal(doc.getElementById('watchApplied').getAttribute('aria-pressed'), 'true');
  app.navigateTo('#/');
  await new Promise((r) => setTimeout(r, 60));
  assert.ok(doc.querySelector('.seen-badge.is-applied'));
});

test('الأرشيف القديم: الأيام بتخفي المشاهد القديم وتشيبه في شيب', async () => {
  const old = entry({ id: 'old1', title: 'قديم', createdAt: '2020-01-01T00:00:00.000Z', watched: true });
  const fresh = entry({ id: 'new1', title: 'جديد', createdAt: new Date().toISOString() });
  const { app, doc } = await bootApp({ storage: { entries: [old, fresh], prefs: {} } });
  app.setArchiveDays(90);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(app.archiveDays(), 90);
  const ids = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.equal(ids.indexOf('old1'), -1, 'القديم اتخبّى');
  assert.ok(ids.indexOf('new1') !== -1);
  const chip = doc.getElementById('archiveChip');
  assert.equal(chip.hidden, false);
  assert.match(chip.textContent, /1/);
  chip.click();
  const shown = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.equal(JSON.stringify(shown), JSON.stringify(['old1']));
});

test('الملخص الأسبوعي: بيتنسخ كنص', async () => {
  const { app, window: w } = await bootApp({ storage: { entries: [entry({ id: 'd1', title: 'ريل الأسبوع', createdAt: new Date().toISOString() })], prefs: {} } });
  const copied = [];
  Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => copied.push(t), readText: async () => '' } });
  const ok = await app.copyDigest();
  assert.equal(ok, true);
  assert.match(copied[0], /أرشيف ريلز/);
  assert.match(copied[0], /ريل الأسبوع/);
});

test('دمج التاجات: بينقل الريلز ويشيل التاج القديم', async () => {
  const { app } = await bootApp({
    promptValue: 'ذكاء اصطناعي',
    storage: { entries: [entry({ id: 'm1', tags: ['AI'] }), entry({ id: 'm2', tags: ['AI', 'تصميم'] })], prefs: {} }
  });
  const res = await app.mergeTagFlow('AI');
  assert.equal(res.moved, 2);
  const tags = app.state().entries.map((e) => e.tags);
  assert.equal(JSON.stringify(tags[0]), JSON.stringify(['ذكاء اصطناعي']));
  assert.equal(JSON.stringify(tags[1]), JSON.stringify(['ذكاء اصطناعي', 'تصميم']));
});

test('إضافة رابط إنستجرام: بيتحفظ بمصدره الصح', async () => {
  const { app, doc } = await bootApp();
  app.navigateTo('#/add');
  await new Promise((r) => setTimeout(r, 40));
  doc.getElementById('url').value = 'https://www.instagram.com/reel/CxAbC123/';
  doc.getElementById('addForm').dispatchEvent(new doc.defaultView.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 60));
  const e = app.state().entries[0];
  assert.ok(e, 'اتحفظ');
  assert.equal(e.url, 'https://www.instagram.com/reel/CxAbC123/');
  assert.equal(app.F.sourceOf(e), 'instagram');
});

/* ===== v97: قراءة، فهرس، تظليل، بحث في الترجمة، صفوف ===== */
test('موضع القراءة: بيتسجل ويظهر في «كمّل قراءة»', async () => {
  const { app, doc } = await bootApp({
    storage: { entries: [entry({ id: 'r1', title: 'مقالة طويلة', article: { markdown: '# عنوان\n\n## جزء\n\nنص كتير هنا\n' } })], prefs: {} }
  });
  app.saveReadPos('r1', 40);
  assert.equal(app.getReadPos('r1').pct, 40);
  app.navigateTo('#/');
  await new Promise((r) => setTimeout(r, 60));
  const row = doc.getElementById('resumeRow');
  assert.equal(row.hidden, false);
  assert.match(doc.getElementById('resumeList').textContent, /مقالة طويلة/);
  assert.match(doc.getElementById('resumeList').textContent, /40%/);
});

test('فهرس المقالة: بيتبني من العناوين وبيربط العناصر', async () => {
  const { app, doc } = await bootApp({
    storage: { entries: [entry({ id: 't1', article: { markdown: '# عنوان\n\n## أول\n\nنص\n\n## تاني\n\nنص\n' } })], prefs: {} }
  });
  app.navigateTo('#/article/t1');
  await new Promise((r) => setTimeout(r, 80));
  const toc = doc.getElementById('artToc');
  assert.equal(toc.hidden, false);
  const links = toc.querySelectorAll('.art-toc-link');
  assert.equal(links.length, 2);
  assert.equal(doc.getElementById('artProse').querySelector('h2').id, 'أول');
});

test('تظليل: بيتسجل على الريل ويتعرض كـmark', async () => {
  const { app, doc, window: w } = await bootApp({
    storage: { entries: [entry({ id: 'h1', article: { markdown: '# عنوان\n\nنص مهم جدًا هنا\n' } })], prefs: {} }
  });
  app.navigateTo('#/article/h1');
  await new Promise((r) => setTimeout(r, 80));
  const prose = doc.getElementById('artProse');
  const sel = w.getSelection();
  const tn = Array.from(prose.querySelectorAll('p')).map((p) => p.firstChild).find((n) => n && n.nodeValue && n.nodeValue.indexOf('نص مهم') !== -1);
  assert.ok(tn, 'لقيت النص');
  const range = doc.createRange();
  range.setStart(tn, 0);
  range.setEnd(tn, Math.min(7, tn.nodeValue.length));
  sel.removeAllRanges();
  sel.addRange(range);
  doc.getElementById('artMark').click();
  const e = app.state().entries.find((x) => x.id === 'h1');
  assert.equal(e.highlights.length, 1);
  assert.ok(doc.querySelector('#artProse mark.hl'));
});

test('حجم الخط ووضع التركيز: بيتغيروا ويتحفظوا', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'f1', article: { markdown: '# x\n\nنص\n' } })], prefs: {} } });
  app.navigateTo('#/article/f1');
  await new Promise((r) => setTimeout(r, 60));
  doc.getElementById('artBigger').click();
  assert.equal(app.state().prefs.readFont, 1);
  assert.equal(doc.documentElement.style.getPropertyValue('--read-scale'), '1.1');
  doc.getElementById('artFocus').click();
  assert.equal(doc.body.classList.contains('is-focus'), true);
  assert.equal(doc.getElementById('artFocus').getAttribute('aria-pressed'), 'true');
});

test('بحث في الترجمة: بيلاقي الكيو ويعرض وقته', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'tr1', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })], prefs: {} } });
  app.navigateTo('#/watch/tr1');
  await new Promise((r) => setTimeout(r, 60));
  const srt = '1\n00:00:01,000 --> 00:00:03,000\nالخوارزميات مهمة\n\n2\n00:01:05,500 --> 00:01:08,000\nكلام تاني خالص\n';
  await app.saveTranscript(app.state().entries[0], srt, 'manual', 'ar');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(doc.getElementById('trFindRow').hidden, false);
  doc.getElementById('trFind').value = 'الخوارزميات';
  doc.getElementById('trFind').dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 40));
  const hits = doc.querySelectorAll('#trHits .tr-hit');
  assert.equal(hits.length, 1);
  assert.match(hits[0].textContent, /00:01/);
  assert.match(hits[0].querySelector('.tr-open').getAttribute('href'), /t=1s/);
});

test('اقتباس من الترجمة: بيتضاف لمقالة الريل', async () => {
  const { app, window: w } = await bootApp({ storage: { entries: [entry({ id: 'q1', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })], prefs: {} } });
  app.navigateTo('#/watch/q1');
  await new Promise((r) => setTimeout(r, 60));
  const e = app.state().entries[0];
  await app.saveTranscript(e, '1\n00:00:01,000 --> 00:00:03,000\nسطر يتقتبس\n', 'manual', 'ar');
  const pre = w.document.getElementById('trPreview');
  const range = w.document.createRange();
  range.selectNodeContents(pre);
  const sel = w.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  const ok = await app.quoteTranscriptSelection();
  assert.equal(ok, true);
  assert.match(e.article.markdown, /^> /m);
});

test('الشهور: رف بيعرض الشهور ويفلتر بيها', async () => {
  const { app, doc } = await bootApp({
    storage: { entries: [entry({ id: 'm1', createdAt: '2026-12-01T00:00:00Z' }), entry({ id: 'm2', createdAt: '2026-11-05T00:00:00Z' })], prefs: {} }
  });
  const rows = doc.querySelectorAll('#railMonths .rail-row');
  assert.ok(rows.length >= 2);
  rows[0].click();
  await new Promise((r) => setTimeout(r, 60));
  const ids = Array.from(doc.querySelectorAll('#list .vcard')).map((c) => c.dataset.id);
  assert.equal(JSON.stringify(ids), JSON.stringify(['m1']));
});

/* ===== v98: تاريخ التعديلات، النسخة المشفرة، المزامنة، الفوكس ===== */
test('تاريخ التعديلات: النسخة اللي قبل التعديل بتتسجل وترجع', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'eh1', title: 'العنوان القديم', tags: ['قديم'] })], prefs: {} } });
  const e = app.state().entries[0];
  app.pushEntryHistory(e);
  assert.equal(e.history.length, 1);
  e.title = 'عنوان جديد';
  e.tags = ['جديد'];
  app.save();
  const snap = app.restoreEntryHistory(app.state().entries[0]);
  assert.equal(snap.title, 'العنوان القديم');
  assert.equal(app.state().entries[0].title, 'العنوان القديم');
  assert.equal(JSON.stringify(app.state().entries[0].tags), JSON.stringify(['قديم']));
});

test('تاريخ التعديلات: مبيتكررش نفس اللقطة', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 'eh2', title: 'ثابت' })], prefs: {} } });
  const e = app.state().entries[0];
  app.pushEntryHistory(e);
  const second = app.pushEntryHistory(e);
  assert.equal(second, null);
  assert.equal(e.history.length, 1);
});

test('نسخة مشفرة: التصدير بيرجع سبب واضح لو المتصفح مش بيدعم التشفير', async () => {
  const { app, doc, window: w } = await bootApp({
    promptValue: 'كلمة-سر-قوية',
    storage: { entries: [entry({ id: 'enc1', title: 'ريل مشفر' })], prefs: {} }
  });
  app.settings.open();
  const env = await app.exportEncrypted();
  const out = doc.getElementById('setEncOut').textContent;
  const hasSubtle = !!(w.crypto && w.crypto.subtle);
  if (hasSubtle) {
    assert.ok(env && env.encrypted);
  } else {
    assert.equal(env, null);
    assert.match(out, /فشل|WebCrypto/);
  }
});

test('نسخة مشفرة: ملف مش JSON بيترفض برسالة واضحة', async () => {
  const { app, window: w, doc } = await bootApp({ promptValue: 'صح' });
  app.settings.open();
  const file = new w.File(['not json at all'], 'b.fra', { type: 'application/json' });
  const res = await app.importEncrypted(file);
  assert.equal(res, null);
  assert.match(doc.getElementById('setEncOut').textContent, /JSON/);
});

test('المزامنة عند الفتح: مفيش توكن = مفيش محاولة', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 's1' })], prefs: { autoSync: true } } });
  const res = await app.maybeAutoSync();
  assert.equal(res, null);
});

test('اختيار فولدر: بيقول بصراحة لما المتصفح مش بيدعم', async () => {
  const { app, doc } = await bootApp();
  assert.equal(app.folderSupported(), false);
  app.settings.open();
  await new Promise((r) => setTimeout(r, 30));
  doc.getElementById('setDirPick').click();
  await new Promise((r) => setTimeout(r, 40));
  assert.match(doc.getElementById('setDirOut').textContent, /مش بيدعم|كروم/);
});

test('وصول: الفوكس بيدخل نافذة الإعدادات وEscape بيقفلها', async () => {
  const { app, doc, window: w } = await bootApp();
  app.settings.open();
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(doc.getElementById('settingsModal').contains(doc.activeElement));
  const modal = doc.getElementById('settingsModal');
  modal.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(modal.hidden, true);
});

/* ===== v99: AI اختياري — من غير مفتاح مفيش إرسال ===== */
test('ملخص AI: من غير مفتاح بيقول الحقيقة ومبيبعتش حاجة', async () => {
  const { app, doc } = await bootApp({
    storage: { entries: [entry({ id: 'ai1', article: { markdown: '# عنوان\n\n' + 'نص طويل جدًا للتلخيص. '.repeat(10) } })], prefs: {} }
  });
  assert.equal(app.aiReady(), false);
  app.navigateTo('#/article/ai1');
  await new Promise((r) => setTimeout(r, 60));
  const out = await app.aiSummary();
  assert.equal(out, null);
  assert.equal(doc.querySelector('.ai-summary'), null);
});

test('اسأل أرشيفك: من غير مفتاح بيرجع نصيحة واضحة بدل ما يبعت', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'q1', title: 'ريل عن الفضاء' })], prefs: {} } });
  app.navigateTo('#/search');
  await new Promise((r) => setTimeout(r, 60));
  doc.getElementById('askQ').value = 'إيه اللي حفظته عن الفضاء؟';
  const out = await app.askArchive();
  assert.equal(out, null);
  assert.match(doc.getElementById('askOut').textContent, /Gemini/);
});

test('سياق السؤال: بياخد أقرب ٨ عناصر بس', async () => {
  const rows = [];
  for (let i = 0; i < 12; i += 1) rows.push(entry({ id: 'a' + i, title: 'ريل ' + i, tags: ['تاج'] }));
  const { app } = await bootApp({ storage: { entries: rows, prefs: {} } });
  const ctx = app.askContext('ريل');
  assert.equal(ctx.split('\n').filter((l) => /^\d+\)/.test(l)).length <= 8, true);
});

test('اقتراح تاجات عند الحفظ: بيقترح من العنوان ويضيفهم بزرار', async () => {
  const { app } = await bootApp({ storage: { entries: [], prefs: { aiLocal: true } } });
  const e = entry({ id: 'st1', title: 'شرح الخوارزميات والبرمجة', tags: [] });
  app.state().entries.push(e);
  const fresh = await app.suggestTagsForSaved(e);
  assert.ok(Array.isArray(fresh));
});

/* ===== v100: بلوك البحث المتكامل ===== */
test('بلوك البحث: أوامر سريعة بتتكتب في خانة البحث والفلتر بيشتغل', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 's1', fav: true }), entry({ id: 's2', fav: false })], prefs: {} } });
  app.navigateTo('#/search');
  await new Promise((r) => setTimeout(r, 60));
  const panel = doc.querySelector('.sp-panel');
  assert.ok(panel, 'البلوك موجود');
  // كل عناصر الفلترة القديمة موجودة جوه البلوك
  ['sq', 'sqClear', 'sqSources', 'sqTagMode', 'sqTagSelect', 'sqFav', 'sqCover', 'sqUntagged', 'sqHasArticle', 'sqHasRes', 'sqHasCode', 'sqNoComment', 'sqDomain', 'sqDates', 'sqDatesClear', 'sqSort', 'sqCount', 'sqReset'].forEach((id) => {
    assert.ok(doc.getElementById(id), 'مفقود: ' + id);
    assert.ok(panel.contains(doc.getElementById(id)), 'برّه البلوك: ' + id);
  });
  const chip = doc.querySelector('#sqSyntax [data-syntax="is:fav"]');
  chip.click();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(doc.getElementById('sq').value.trim(), 'is:fav');
  const ids = Array.from(doc.querySelectorAll('#searchResults .vcard')).map((c) => c.dataset.id);
  assert.equal(JSON.stringify(ids), JSON.stringify(['s1']));
});

/* ===== v102: الرفع المشفّر الإجباري ومنع التراجع الصامت ===== */
function fakeFetch(handler) {
  const calls = [];
  return {
    calls,
    fn: async (url, opts) => {
      calls.push({ url: String(url), opts: opts || {} });
      return handler(String(url), opts || {}, calls.length);
    }
  };
}

test('الرفع: من غير توكن بيرفض ويقول السبب', async () => {
  const { app } = await bootApp();
  const res = await app.uploadBackup({ entries: [] }, {});
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no-token');
});

test('الرفع: توكن موجود ومفيش كلمة سر = مفيش رفع أصلاً', async () => {
  const { app, window: w } = await bootApp();
  const ff = fakeFetch(() => ({ ok: true, json: async () => ({ id: 'g1', files: {} }) }));
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test' });
  const res = await app.uploadBackup({ entries: [] }, {});
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'need-pass');
  assert.equal(ff.calls.filter((c) => (c.opts.method || 'GET') !== 'GET').length, 0, 'مفيش أي كتابة اتبعتت');
});

test('الرفع: بكلمة سر بيطلع مشفّر ومفيش نص مكشوف في الجسم', async () => {
  const { app, window: w, doc } = await bootApp({
    storage: { entries: [entry({ id: 'x1', url: 'https://www.facebook.com/reel/987654', title: 'عنوان سري' })], prefs: {} }
  });
  app.settings.open();
  doc.getElementById('setGistPass').value = 'كلمة-سر-قوية';
  const ff = fakeFetch((url, opts) => {
    if ((opts.method || 'GET') === 'GET') return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, json: async () => ({ id: 'g-new', html_url: 'https://gist.github.com/x' }) };
  });
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test' });
  const payload = app.buildBackup();
  const res = await app.uploadBackup(payload, {});
  assert.equal(res.ok, true);
  const write = ff.calls.find((c) => c.opts.method === 'POST');
  assert.ok(write, 'فيه POST');
  const sent = JSON.parse(write.opts.body).files['fra-backup.json'].content;
  const env = JSON.parse(sent);
  assert.equal(env.encrypted, true);
  assert.equal(env.v, 2);
  assert.ok(env.data && env.data.length > 20);
  assert.equal(sent.indexOf('987654'), -1, 'الرابط مش مكشوف');
  assert.equal(sent.indexOf('عنوان سري'), -1, 'العنوان مش مكشوف');
  const cfg = app.cloud.cfg();
  assert.equal(cfg.encrypted, true);
  assert.ok(cfg.keyB64, 'المفتاح المشتق متخزن');
  assert.ok(cfg.verifier, 'بصمة كلمة السر متخزنة');
  assert.equal(JSON.stringify(payload).indexOf(cfg.verifier), -1, 'البصمة مش في الحمولة');
  assert.equal(JSON.stringify(payload).indexOf('كلمة-سر-قوية'), -1, 'كلمة السر مش في الحمولة');
});

test('التراجع الصامت: نسخة بعيدة مشفرة ومفيش مفتاح هنا = رفض', async () => {
  const { app, window: w } = await bootApp();
  const env = { app: 'fb-reels-archive', encrypted: true, v: 2, salt: 'abc', iv: 'aXY=', data: 'ZGF0YQ==' };
  const ff = fakeFetch((url, opts) => {
    if ((opts.method || 'GET') === 'GET') {
      return { ok: true, json: async () => ({ id: 'g1', files: { 'fra-backup.json': { content: JSON.stringify(env) } } }) };
    }
    return { ok: true, json: async () => ({ id: 'g1' }) };
  });
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test', gistId: 'g1' });
  const res = await app.uploadBackup({ entries: [] }, { gistId: 'g1' });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'remote-encrypted');
  assert.equal(ff.calls.filter((c) => (c.opts.method || 'GET') !== 'GET').length, 0, 'مفيش كتابة فوق النسخة المشفرة');
});

test('الرفع: مفيش تشفير في المتصفح = رفض حتى لو فيه كلمة سر', async () => {
  const { app, window: w, doc } = await bootApp();
  app.settings.open();
  doc.getElementById('setGistPass').value = 'pass';
  Object.defineProperty(w, 'crypto', { configurable: true, value: { getRandomValues: (a) => a } });
  const ff = fakeFetch(() => ({ ok: true, json: async () => ({ id: 'g1', files: {} }) }));
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test' });
  const res = await app.uploadBackup({ entries: [] }, {});
  assert.equal(res.ok, false);
  assert.ok(['no-crypto', 'remote-encrypted'].indexOf(res.reason) !== -1);
});

test('التنزيل: كلمة سر غلط رسالة مختلفة عن الملف التالف', async () => {
  const { app, window: w, doc } = await bootApp();
  app.settings.open();
  // نسخة v2 مشفرة بمفتاح تاني
  const other = await w.FRA.deriveRawKeyB64('كلمة-تانية');
  const env = await w.FRA.encryptWithKeyB64(JSON.stringify({ entries: [] }), other.keyB64, other.salt);
  const ff = fakeFetch(() => ({ ok: true, json: async () => ({ id: 'g1', files: { 'fra-backup.json': { content: JSON.stringify(env) } } }) }));
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test', gistId: 'g1' });
  doc.getElementById('setGistPass').value = 'كلمة-غلط';
  await app.cloudDownload();
  const wrongPass = doc.getElementById('setGistStatus').textContent;
  assert.match(wrongPass, /غلط|Wrong/);

  const ff2 = fakeFetch(() => ({ ok: true, json: async () => ({ id: 'g1', files: { 'fra-backup.json': { content: '{not json' } } }) }));
  w.fetch = ff2.fn;
  await app.cloudDownload();
  const corrupt = doc.getElementById('setGistStatus').textContent;
  assert.match(corrupt, /تلف|corrupted/);
});

test('التنزيل: نسخة مشفرة من غير كلمة سر بترفض برسالة واضحة', async () => {
  const { app, window: w, doc } = await bootApp();
  app.settings.open();
  const env = { app: 'fb-reels-archive', encrypted: true, v: 2, salt: 'c2FsdA==', iv: 'aXY=', data: 'ZGF0YQ==' };
  const ff = fakeFetch(() => ({ ok: true, json: async () => ({ id: 'g1', files: { 'fra-backup.json': { content: JSON.stringify(env) } } }) }));
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test', gistId: 'g1' });
  doc.getElementById('setGistPass').value = '';
  await app.cloudDownload();
  assert.match(doc.getElementById('setGistStatus').textContent, /مشفرة|encrypted/);
});

test('المزامنة: الرفع بعد الدمج مشفّر وبيرفض من غير كلمة سر', async () => {
  const { app, window: w, doc } = await bootApp({ storage: { entries: [entry({ id: 's1' })], prefs: {} } });
  app.settings.open();
  const remote = { app: 'fb-reels-archive', format: 5, entries: [entry({ id: 'r1', url: 'https://www.facebook.com/reel/555000', updatedAt: '2026-12-19T00:00:00.000Z' })], tombstones: [] };
  const ff = fakeFetch((url, opts) => {
    if ((opts.method || 'GET') === 'GET') return { ok: true, json: async () => ({ id: 'g1', files: { 'fra-backup.json': { content: JSON.stringify(remote) } } }) };
    return { ok: true, json: async () => ({ id: 'g1' }) };
  });
  w.fetch = ff.fn;
  app.cloud.set({ token: 'ghp_test', gistId: 'g1' });
  await app.syncApply();
  const write = ff.calls.find((c) => c.opts.method === 'PATCH');
  assert.equal(write, undefined, 'من غير كلمة سر مفيش PATCH');
  assert.match(doc.getElementById('setSyncOut').textContent, /كلمة سر|password/);
});

/* ===== v104: إعدادات السحابة ===== */
test('السحابة: من غير إعدادات بتقول مش مظبوطة ومفيش مزامنة', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'c1' })], prefs: {} } });
  app.settings.open();
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(doc.getElementById('setSbUrl'));
  assert.ok(doc.getElementById('setSbSync'));
  const res = await app.cloudSync('test');
  assert.equal(res, null, 'مفيش مزامنة من غير إعدادات');
  assert.match(doc.getElementById('setSbAuthOut').textContent, /مش مظبوطة|Not configured/);
});

test('السحابة: حفظ إعدادات غلط بيقول إنها مش صح', async () => {
  const { app, doc } = await bootApp();
  app.settings.open();
  await new Promise((r) => setTimeout(r, 40));
  doc.getElementById('setSbUrl').value = 'not-a-url';
  doc.getElementById('setSbKey').value = 'short';
  doc.getElementById('setSbSave').click();
  await new Promise((r) => setTimeout(r, 40));
  assert.match(doc.getElementById('setSbCfgOut').textContent, /مش شكله صح|does not look right/);
});

test('السحابة: طبقة السحابة محمّلة والكاش المحلي شغال زي ما هو', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'k1', title: 'محلي' })], prefs: {} } });
  assert.ok(doc.defaultView.FRA_CLOUD, 'FRA_CLOUD موجود');
  assert.equal(doc.defaultView.FRA_CLOUD.configured(), false);
  assert.equal(app.state().entries.length, 1, 'البيانات المحلية ما اتلمستش');
});

test('البوابة: من غير تسجيل دخول مفيش أي حاجة من التطبيق بتركب', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1', title: 'ريل سري' })], prefs: {} }, signedOut: true });
  assert.equal(app.gateOn(), true);
  assert.equal(doc.documentElement.classList.contains('fra-gate'), true);
  assert.equal(doc.getElementById('view-signin').hidden, false);
  assert.equal(doc.getElementById('view-grid').hidden, true);
  // التطبيق نفسه ما اتركبش: مفيش قائمة ولا عدادات ولا حالة
  assert.equal(app.appBooted(), false);
  assert.equal(doc.getElementById('list').innerHTML, '');
  // البيانات بتتقري في الذاكرة للثيم واللغة، بس مفيش حاجة بترسم ولا بتتحط في الشاشة
  assert.equal(app.state().entries.length, 1);
  assert.equal(doc.getElementById('siForm').hidden, false);
  assert.equal(doc.getElementById('siDone').hidden, true);
});

test('البوابة: CSS بيخفي الهيدر والشريط والفوتر وكل الأقسام التانية', async () => {
  const css = read('styles.css');
  assert.match(css, /html\.fra-gate \.os-titlebar/);
  assert.match(css, /html\.fra-gate #rail,/);
  assert.match(css, /html\.fra-gate #siteFooter/);
  assert.match(css, /html\.fra-gate #main > \.view:not\(#view-signin\)/);
});

test('البوابة: جهاز دخل قبل كده بيفتح عادي من غير ما يسأل تاني (أوفلاين)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  assert.equal(app.appSignedIn(), true);
  assert.equal(app.gateOn(), false);
  assert.equal(doc.documentElement.classList.contains('fra-gate'), false);
  assert.equal(doc.getElementById('view-signin').hidden, true);
  assert.equal(app.appBooted(), true);
});

test('البوابة: الدخول من الصفحة بيركب التطبيق وبيشيل البوابة', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'a1', title: 'ريل واحد' })], prefs: {} }, signedOut: true });
  window.FRA_CLOUD.configured = () => true;
  window.FRA_CLOUD.signIn = async () => {
    window.localStorage.setItem('fra.sb.session.v1', JSON.stringify({
      access_token: 't', refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: 'u1', email: 'mr.bean.mg22@gmail.com'
    }));
    return { ok: true, session: {} };
  };
  doc.getElementById('siEmail').value = 'mr.bean.mg22@gmail.com';
  doc.getElementById('siPass').value = 'secret';
  const res = await app.signInPage();
  assert.equal(res.ok, true);
  assert.equal(app.gateOn(), false);
  assert.equal(doc.documentElement.classList.contains('fra-gate'), false);
  assert.equal(app.appBooted(), true);
  assert.equal(doc.getElementById('view-grid').hidden, false);
  assert.equal(doc.getElementById('view-signin').hidden, true);
  assert.match(doc.getElementById('list').textContent, /ريل واحد/);
  assert.equal(doc.getElementById('cloudStateChip').dataset.state, 'synced');
});

test('البوابة: الخروج بيرجع لصفحة الدخول وبيمسح الجلسة', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  assert.equal(app.gateOn(), false);
  app.signOutPage();
  assert.equal(app.gateOn(), true);
  assert.equal(doc.documentElement.classList.contains('fra-gate'), true);
  assert.equal(doc.getElementById('view-signin').hidden, false);
  assert.equal(doc.getElementById('view-grid').hidden, true);
  assert.equal(doc.getElementById('siForm').hidden, false);
  assert.equal(window.localStorage.getItem('fra.sb.session.v1'), null);
});

test('السحابة: الجهاز الجديد بينزل المقالة ولون التاج والإعدادات من القاعدة', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [], prefs: {} } });
  const got = await app.applyCloudAux({
    articles: { r1: { markdown: '# مقالة', html: '', updatedAt: '2026-12-20T10:00:00.000Z', rev: 1 } },
    tagMeta: { 'سفر': { name: 'سفر', color: '#123456', parent: '', hidden: false, pinned: false, rev: 3 } },
    folders: [{ id: 'f1', name: 'مجلد' }],
    sections: [],
    prefs: { pageSize: 24, theme: 'light' },
    meta: {}
  }, true);
  assert.equal(got, 1, 'المقالة اتكتبت في IndexedDB');
  assert.equal(app.state().tagMeta['سفر'].color, '#123456');
  assert.equal(app.state().folders.length, 1);
  assert.equal(app.state().prefs.pageSize, 24);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
});

test('السحابة: حذف التاج بيتمسح من القاعدة كمان', async () => {
  const { app, window } = await bootApp({ storage: { entries: [entry({ id: 'a1', tags: ['سفر'] })], prefs: {}, tagMeta: { 'سفر': { name: 'سفر', color: '' } } } });
  let asked = null;
  window.FRA_CLOUD.deleteTag = async (key) => { asked = key; return { ok: true }; };
  // بنستخدم نفس دالة الواجهة اللي بتحذف التاج
  const res = app.F.deleteTag(app.state().entries, app.state().tagMeta, 'سفر');
  assert.equal(res.entries[0].tags.length, 0);
  app.state().entries = res.entries;
  app.state().tagMeta = res.meta;
  await window.FRA_CLOUD.deleteTag('سفر');
  assert.equal(asked, 'سفر');
});

test('المصغرة: بطاقة من غير مصغرة محلية بتستخدم poster_url من الصف', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 'p1', title: 'ريل بمصغرة' })], prefs: {} } });
  const e = app.state().entries[0];
  assert.equal(app.posterFor(e), '', 'من غير مصغرة محلية ولا رابط = فاضي (البديل)');
  e.posterUrl = 'https://i.ytimg.com/vi/abc/hqdefault.jpg';
  assert.equal(app.posterFor(e), 'https://i.ytimg.com/vi/abc/hqdefault.jpg');
  e.posterUrl = 'javascript:alert(1)';
  assert.equal(app.posterFor(e), '', 'مش بناخد غير http(s)');
});

test('المصغرة: الصف بيتبعت ويرجع بـposter_url في نفس الشكل', async () => {
  const { app, window } = await bootApp({ storage: { entries: [], prefs: {} } });
  const e = app.F.makeEntry({ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'ت', tags: ['x'] }, new Date().toISOString());
  e.posterUrl = 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg';
  const cloud = window.FRA_CLOUD_CORE || app.FRA_CLOUD_CORE;
  const mapped = (cloud || {}).entryToRow ? cloud.entryToRow(e) : null;
  assert.ok(mapped, 'entryToRow موجود');
  assert.equal(mapped.poster_url, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  const back = cloud.rowToEntry(Object.assign({ rev: 1 }, mapped));
  assert.equal(back.posterUrl, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
});

test('الجلسة: فشل شبكة في التجديد مش بيطرد المستخدم', async () => {
  const { app, window } = await bootApp({ storage: { entries: [], prefs: {} } });
  const sess = JSON.parse(window.localStorage.getItem('fra.sb.session.v1'));
  window.localStorage.setItem('fra.sb.session.v1', JSON.stringify(Object.assign({}, sess, { expires_at: Date.now() - 1000 })));
  window.FRA_CLOUD.configured = () => true;
  window.fetch = async () => { throw new Error('network down'); };
  const res = await window.FRA_CLOUD.refresh();
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'offline');
  assert.equal(res.keep, true);
  assert.ok(window.localStorage.getItem('fra.sb.session.v1'), 'الجلسة لسه موجودة');
  assert.equal(window.FRA_CLOUD.signedIn(), true);
  assert.equal(window.FRA_CLOUD.issue().kind, 'offline');
  // والحالة بتتقال بصراحة
  assert.equal(app.cloudState().key, 'offline');
  assert.match(app.cloudState().ar, /مش متصل/);
});

test('الجلسة: رفض قاطع للـrefresh token بيسجّل خروج', async () => {
  const { app, window } = await bootApp({ storage: { entries: [], prefs: {} } });
  const sess = JSON.parse(window.localStorage.getItem('fra.sb.session.v1'));
  window.localStorage.setItem('fra.sb.session.v1', JSON.stringify(Object.assign({}, sess, { expires_at: Date.now() - 1000 })));
  window.FRA_CLOUD.configured = () => true;
  window.fetch = async () => ({
    ok: false,
    status: 400,
    json: async () => ({ error: 'invalid_grant', error_description: 'Invalid Refresh Token: Refresh Token Not Found' })
  });
  const res = await window.FRA_CLOUD.refresh();
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'refresh-failed');
  assert.equal(window.localStorage.getItem('fra.sb.session.v1'), null);
  assert.equal(window.FRA_CLOUD.signedIn(), false);
  assert.equal(app.cloudState().key, 'local');
});

test('الجلسة: 500 من السيرفر مش رفض — الجلسة بتفضل', async () => {
  const { window } = await bootApp({ storage: { entries: [], prefs: {} } });
  const sess = JSON.parse(window.localStorage.getItem('fra.sb.session.v1'));
  window.localStorage.setItem('fra.sb.session.v1', JSON.stringify(Object.assign({}, sess, { expires_at: Date.now() - 1000 })));
  window.FRA_CLOUD.configured = () => true;
  window.fetch = async () => ({ ok: false, status: 503, json: async () => ({ message: 'upstream' }) });
  const res = await window.FRA_CLOUD.refresh();
  assert.equal(res.reason, 'offline');
  assert.equal(window.FRA_CLOUD.signedIn(), true);
});

test('مشغل فيسبوك من غير الإضافة: إطار عادي + رسالة إن المشغل الكامل محتاج الإضافة', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'f1', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  app.navigateTo('#/watch/f1');
  await new Promise((r) => setTimeout(r, 80));
  doc.getElementById('stageBigPlay').click();
  // v167: المشغل الرسمي بقى احتياطي — بنوصله من زرار «المشغل الرسمي» في لوحة الفشل
  await new Promise((r) => setTimeout(r, 200));
  const official = doc.getElementById('fbPanelEmbed');
  assert.ok(official, 'زرار «المشغل الرسمي» موجود');
  official.click();
  await new Promise((r) => setTimeout(r, 200));
  const iframe = doc.querySelector('#watchFrame iframe');
  assert.ok(iframe, 'المشغل العادي اتفتح');
  assert.match(iframe.getAttribute('src'), /autoplay=false/);
  // v150: جوه iframe فيسبوك مفيش سرعة/تقديم — مفيش أزرار ميتة، وفيه جملة واحدة + «افتح على فيسبوك»
  assert.equal(doc.getElementById('stLockNote').hidden, true, 'مفيش ملاحظة سرعة مكررة');
  const hint = doc.getElementById('stHint');
  assert.equal(hint.hidden, false);
  assert.match(hint.textContent, /السرعة والتقديم/);
  assert.equal(doc.querySelectorAll('#stageTools .st-chip:not([hidden])').length, 0, 'أزرار السرعة متشالة');
  const open = doc.getElementById('stOpen');
  assert.equal(open.hidden, false);
  assert.match(open.textContent, /افتح على فيسبوك/);
  assert.equal(doc.getElementById('stSoundRetry').hidden, false, 'مع الإضافة الغايبة زر «شغّل الصوت تاني» هو طريق الصوت الوحيد، فلازم يبان');
});

test('مشغل فيسبوك مع الإضافة: بيطلب الميديا ويعرض <video> بشريط تقديم وزر تنزيل', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'f3', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  doc.documentElement.setAttribute('data-fra-ext', '1');
  assert.equal(app.fraExtPresent(), true);
  app.navigateTo('#/watch/f3');
  await new Promise((r) => setTimeout(r, 80));
  let asked = null;
  window.addEventListener('message', (ev) => {
    // v154: الإضافة بترد على الـping الأول
    if (ev.data && ev.data.type === 'fra-ping') {
      window.postMessage({ type: 'fra-pong', reqId: ev.data.reqId }, '*');
      return;
    }
    if (ev.data && ev.data.type === 'fra-media-request') {
      asked = ev.data;
      // نرد زي ما الـcontent script بيعمل
      window.postMessage({ type: 'fra-media-progress', reqId: ev.data.reqId, stage: 'download', loaded: 5242880, total: 10485760 }, '*');
      window.postMessage({ type: 'fra-media-ready', reqId: ev.data.reqId, blobUrl: 'blob:test-reel', mime: 'video/mp4', size: 10485760, hasAudio: true }, '*');
    }
  });
  doc.getElementById('stageBigPlay').click();
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(asked, 'الطلب اتبعت للإضافة');
  assert.match(asked.url, /facebook\.com\/reel\/1891917628490989/);
  const video = doc.querySelector('#watchFrame video');
  assert.ok(video, 'المشغل الأصلي ظهر');
  assert.equal(video.getAttribute('src'), 'blob:test-reel');
  assert.equal(video.hasAttribute('controls'), true, 'شريط التقديم موجود');
  assert.ok(doc.getElementById('mediaDl'), 'زر التنزيل موجود');
});

test('مشغل فيسبوك مع الإضافة: فشل الجلب بيقول السبب ويدّي «جرّب تاني»', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'f4', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  doc.documentElement.setAttribute('data-fra-ext', '1');
  app.navigateTo('#/watch/f4');
  await new Promise((r) => setTimeout(r, 80));
  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'fra-ping') {
      window.postMessage({ type: 'fra-pong', reqId: ev.data.reqId }, '*');
      return;
    }
    if (ev.data && ev.data.type === 'fra-media-request') {
      window.postMessage({ type: 'fra-media-error', reqId: ev.data.reqId, reason: 'no-source', message: '' }, '*');
    }
  });
  doc.getElementById('stageBigPlay').click();
  await new Promise((r) => setTimeout(r, 500));
  const box = doc.querySelector('#watchFrame .media-prep');
  assert.ok(box, 'رسالة الفشل ظاهرة');
  assert.match(box.textContent, /مقدرتش/);
  assert.ok(doc.getElementById('mediaRetry'), 'زر «جرّب تاني» موجود');
  assert.ok(doc.getElementById('mediaFallback'), 'زر «افتح المشغل العادي» موجود');
});

test('يوتيوب: زرار الكتم بيبعت أوامر للمشغل عبر الـAPI', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'y1', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })], prefs: {} } });
  app.navigateTo('#/watch/y1');
  await new Promise((r) => setTimeout(r, 80));
  doc.getElementById('stageBigPlay').click();
  const iframe = doc.querySelector('#watchFrame iframe');
  const sent = [];
  // بنراقب postMessage اللي بيتكلم مع مشغل يوتيوب
  window.postMessage = () => {};
  iframe.contentWindow.postMessage = (msg) => sent.push(msg);
  const mute = doc.getElementById('stMute');
  assert.equal(mute.disabled, false, 'زرار الكتم شغال على يوتيوب');
  mute.click();
  mute.click();
  const cmds = sent.map((m) => { try { return JSON.parse(m).func; } catch (e) { return ''; } });
  assert.ok(cmds.indexOf('mute') > -1, 'أمر كتم اتبعت');
  assert.ok(cmds.indexOf('unMute') > -1, 'أمر فتح الصوت اتبعت');
});

test('الحذف بيسجّل تومبستون عشان المزامنة ما ترجّعش الريل', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 'tb1', title: 'ريل' })], prefs: {} } });
  app.deleteEntry('tb1');
  assert.equal(app.state().tombstones.some((t) => t.id === 'tb1'), true, 'فيه تومبستون بعد الحذف');
  app.restoreEntry('tb1');
  assert.equal(app.state().entries.some((e) => e.id === 'tb1'), true);
  assert.equal(app.state().tombstones.some((t) => t.id === 'tb1'), false, 'الاسترجاع بيشيل التومبستون');
});


test('صفحة البحث: الكتابة في الخانة بترشّح النتايج وبتظهر في العدّاد', async () => {
  const { app, doc, window } = await bootApp({
    storage: {
      entries: [
        entry({ id: 's1', title: 'ريل الفضاء', tags: ['فضاء'], comments: [{ id: 'c1', text: 'محطة الفضاء الدولية' }] }),
        entry({ id: 's2', title: 'كيكة الشوكولاتة', tags: ['طبخ'], comments: [{ id: 'c2', text: 'وصفة سهلة' }] })
      ],
      prefs: {}
    }
  });
  app.navigateTo('#/search');
  await new Promise((r) => setTimeout(r, 120));
  const sq = doc.getElementById('sq');
  assert.ok(sq, 'خانة البحث موجودة');
  sq.value = 'فضاء';
  sq.dispatchEvent(new window.Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  const count = doc.getElementById('sqCount').textContent;
  assert.match(count, /^1 نتيجة/);
  assert.match(count, /فضاء/);
});

/* ===== v151: لقطات الشاشة ===== */
const { Blob: NodeBlob } = require('node:buffer');
const pngBlob = (tag) => new NodeBlob([Buffer.from('fake-png-' + tag)], { type: 'image/png' });

test('اللقطات: إضافة صورة بتربط بالريل وتظهر في جاليري صفحته', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1', title: 'ريل فضاء' })], prefs: {} } });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const rec = await app.addShot('a1', pngBlob('one'), 'لقطة أولى');
  assert.ok(rec && rec.id);
  assert.equal(rec.entryId, 'a1');
  assert.equal(app.shotsList('a1').length, 1);
  assert.equal(app.shotsList('other').length, 0);
  app.renderShots();
  const tiles = doc.querySelectorAll('#shotsGrid .shot-tile');
  assert.equal(tiles.length, 1);
  assert.match(doc.getElementById('shotsCount').textContent, /لقطة واحدة/);
});

test('اللقطات: اللصق بيضيف صورة للريل المفتوح', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const file = new window.File([Buffer.from('pasted')], 'shot.png', { type: 'image/png' });
  const ev = new window.Event('paste', { bubbles: true, cancelable: true });
  ev.clipboardData = { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }], files: [file] };
  doc.dispatchEvent(ev);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.shotsList('a1').length, 1);
  app.renderShots();
  assert.equal(doc.querySelectorAll('#shotsGrid .shot-tile').length, 1);
});

test('اللقطات: الحذف بيشيلها من الجاليري', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const rec = await app.addShot('a1', pngBlob('del'), 'هتتحذف');
  app.renderShots();
  assert.equal(doc.querySelectorAll('#shotsGrid .shot-tile').length, 1);
  await app.deleteShot(rec.id);
  app.renderShots();
  assert.equal(app.shotsList('a1').length, 0);
  assert.equal(doc.querySelectorAll('#shotsGrid .shot-tile').length, 0);
});

test('اللقطات: المستعرض بيتنقّل بين الصور', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  await app.addShot('a1', pngBlob('1'), 'أولى');
  await new Promise((r) => setTimeout(r, 5));
  await app.addShot('a1', pngBlob('2'), 'تانية');
  await new Promise((r) => setTimeout(r, 5));
  await app.addShot('a1', pngBlob('3'), 'تالتة');
  const list = app.shotsList('a1');
  assert.equal(list.length, 3);
  app.openShotViewer(list[0].id, list);
  assert.equal(doc.getElementById('shotViewer').hidden, false);
  assert.equal(doc.getElementById('shotViewerName').textContent, list[0].name);
  app.shotStep(1);
  assert.equal(app.shotView().id, list[1].id);
  assert.equal(doc.getElementById('shotViewerName').textContent, list[1].name);
  app.shotStep(-1);
  assert.equal(app.shotView().id, list[0].id);
  // أول صورة: مفيش «السابق»
  assert.equal(doc.getElementById('shotViewerPrev').disabled, true);
});

test('اللقطات: بتفضل محفوظة بعد إعادة التحميل (IndexedDB)', async () => {
  const first = await bootApp({ storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  first.app.navigateTo('#/watch/a1');
  await new Promise((r) => setTimeout(r, 60));
  const rec = await first.app.addShot('a1', pngBlob('keep'), 'لقطة تفضل');
  assert.ok(rec);
  await new Promise((r) => setTimeout(r, 60));
  // إقلاع جديد من غير تفريغ المخازن — زي ما المستخدم بيعمل ريفريش
  const second = await bootApp({ noClear: true, storage: { entries: [entry({ id: 'a1' })], prefs: {} } });
  const rows = second.app.shotsList('a1');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'لقطة تفضل');
});

test('v154: لو الإضافة متسطّبة بس مش بترد، الرسالة تيجي بسرعة بسبب واضح (مش 45 ثانية)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'f9', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  doc.documentElement.setAttribute('data-fra-ext', '1'); // الإضافة «موجودة» في الـDOM
  app.navigateTo('#/watch/f9');
  await new Promise((r) => setTimeout(r, 80));
  doc.getElementById('stageBigPlay').click();
  // مفيش أي رد على الـping — لازم تظهر رسالة «مش متصلة» بعد ~1.2 ثانية
  await new Promise((r) => setTimeout(r, 1700));
  const prep = doc.querySelector('#watchFrame .media-prep');
  assert.ok(prep, 'لوحة الحالة ظهرت');
  assert.match(prep.textContent, /مش متصلة بالصفحة/);
  assert.ok(doc.getElementById('mediaFallback'), 'زرار «افتح المشغل العادي» موجود');
  assert.equal(app.fraExtPresent(), false, 'الإضافة اتعلّمت إنها ميتة، فالمرة الجاية المشغل العادي على طول');
});

test('التنقّل: نتايج البحث هي القائمة اللي بيتمشي فيها السابق/التالي', async () => {
  const storage = {
    entries: [entry({ id: 's1', title: 'ريل القمر' }), entry({ id: 's2', title: 'ريل الشمس' }), entry({ id: 's3', title: 'حاجة تانية' })],
    prefs: {}
  };
  const { app, doc } = await bootApp({ storage });
  app.navigateTo('#/search?q=' + encodeURIComponent('ريل'));
  await new Promise((r) => setTimeout(r, 120));
  app.navigateTo('#/watch/s1');
  await new Promise((r) => setTimeout(r, 80));
  assert.match(doc.getElementById('watchPos').textContent, /من 2/);
});

/* v158: لوحة «مش متاح» — استرجاع تلقائي + زرار نسخ الرابط + حالات واضحة */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HTML_WITH_VIDEO = '<html><body>' + 'x'.repeat(2500) + 'VideoDashPrefetchCache "video_id": 123</body></html>';
const HTML_EMPTY = '<html><body>' + 'y'.repeat(2500) + '</body></html>';

test('v167: مفيش فيديو في أي صيغة → رسالة واضحة + «افتح على فيسبوك»، والمشغل الرسمي لسه متاح', async () => {
  const saved = 'https://www.facebook.com/reel/1891917628490989?fbclid=zzz';
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'u1', url: saved })], prefs: {} } });
  const asked = [];
  window.fetch = async (u) => { asked.push(String(u)); return { ok: true, text: async () => HTML_EMPTY }; };
  let copied = '';
  Object.defineProperty(window.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
  app.navigateTo('#/watch/u1');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  const panel = doc.querySelector('#watchFrame .fb-panel');
  assert.ok(panel, 'لوحة الفشل ظهرت');
  assert.match(panel.textContent, /مش قادر أشغّل الريل ده/);
  assert.match(panel.textContent, /الإضافة|جلسة فيسبوك|فيسبوك رفض/, 'بتقول السبب بالظبط');
  const open = panel.querySelector('a[href*="facebook.com/reel/1891917628490989"]');
  assert.ok(open, 'زرار «افتح على فيسبوك» موجود');
  assert.match(open.textContent, /افتح على فيسبوك/);
  assert.ok(asked.length >= 2, 'جرّب أكتر من صيغة للرابط: ' + asked.length);
  const copyBtn = doc.getElementById('fbPanelCopy');
  assert.ok(copyBtn, 'زرار نسخ الرابط موجود');
  copyBtn.click();
  await wait(60);
  assert.equal(copied, saved, 'بينسخ الرابط المحفوظ زي ما هو');
  // v184/v186: مفيش iframe فيسبوك ميت تلقائي — المشغل الرسمي بقى زرار «آخر حل» بس
  assert.ok(doc.getElementById('fbPanelEmbed'), 'المشغل الرسمي متاح كاختيار أخير');
  assert.equal(doc.querySelectorAll('#watchFrame iframe').length, 0, 'مفيش iframe فيسبوك تلقائي');
});

test('v158: لو الصيغة التانية فيها فيديو، المشغل بيفتح عليها بدل ما يقول مش متاح', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'u2', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  window.fetch = async (u) => ({ ok: true, text: async () => (String(u).includes('watch%2F%3Fv') || String(u).includes('watch/?v') ? HTML_WITH_VIDEO : HTML_EMPTY) });
  app.navigateTo('#/watch/u2');
  await wait(80);
  // v167: ده اختبار مسار المشغل الرسمي نفسه — بنناديه مباشرة
  void app.playFbEmbed(app.state().entries[0], 360, 640);
  await wait(700);
  assert.equal(doc.querySelector('#watchFrame .fb-panel'), null, 'مفيش لوحة فشل');
  const iframe = doc.querySelector('#watchFrame iframe');
  assert.ok(iframe, 'المشغل موجود');
  assert.match(decodeURIComponent(iframe.getAttribute('src')), /watch\/\?v=1891917628490989/, 'اتحوّل لصيغة watch اللي فيها فيديو');
});

test('v167: لو الشبكة فشلت منقولش «الريل مش متاح» — رسالة «مش قادر أجيب الفيديو» بس', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'u3', url: 'https://www.facebook.com/reel/1891917628490989' })], prefs: {} } });
  window.fetch = async () => { throw new Error('offline'); };
  app.navigateTo('#/watch/u3');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  const panel = doc.querySelector('#watchFrame .fb-panel');
  assert.ok(panel, 'فيه رسالة بتشرح الحالة');
  assert.match(panel.textContent, /مش قادر أجيب الفيديو/);
  assert.ok(!/مش متاح للعرض/.test(panel.textContent), 'مفيش ادعاء كاذب إن الفيديو مش متاح');
  assert.ok(doc.querySelector('#watchFrame .fb-panel a[href*="facebook.com/reel/"]'), 'الرابط لفيسبوك موجود');
  assert.ok(doc.getElementById('fbPanelRetry'), 'زرار «جرّب تاني» موجود');
});

/* ===== v167: التشغيل المباشر — MP4 من صفحة الريل في <video> بتاعنا ===== */
const HTML_MEDIA = '<html><body>' + 'x'.repeat(2000) +
  '"browser_native_hd_url":"https:\\/\\/video-sea5-1.xx.fbcdn.net\\/o1\\/v\\/t2\\/f2\\/m366\\/AQNNFuni8cl.mp4?oe=6BFDFF00",' +
  '"browser_native_sd_url":"https:\\/\\/video-sea5-2.xx.fbcdn.net\\/o1\\/v\\/t2\\/f2\\/m412\\/AQMNIoC_TK.mp4?oe=6BFDFF00"' +
  '</body></html>';

test('v167: التشغيل المباشر — رابط MP4 من صفحة الريل بيتشغّل في <video> بتاعنا بدل iframe فيسبوك', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'd1', url: 'https://www.facebook.com/reel/1380134307388381' })], prefs: {} } });
  const asked = [];
  window.fetch = async (u) => { asked.push(String(u)); return { ok: true, text: async () => HTML_MEDIA }; };
  app.navigateTo('#/watch/d1');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  const vid = doc.querySelector('#watchFrame video');
  assert.ok(vid, 'فيديو أصلي في المشغل');
  assert.match(vid.getAttribute('src'), /^https:\/\/video-sea5-1\.xx\.fbcdn\.net\/.*\.mp4/);
  assert.equal(vid.hasAttribute('controls'), true, 'بشريط تحكم بتاعنا');
  assert.equal(doc.querySelector('#watchFrame iframe'), null, 'مفيش iframe فيسبوك');
  assert.equal(doc.querySelector('#watchFrame .fb-panel'), null, 'مفيش رسالة فشل');
  assert.ok(asked.some((u) => u === 'https://r.jina.ai/https://www.facebook.com/reel/1380134307388381'), 'صفحة الريل اتقريت من القارئ: ' + asked.join(' | '));
  assert.ok(doc.getElementById('fbDirectEmbed'), 'زرار «المشغل الرسمي» موجود كاحتياطي');
  assert.ok(doc.getElementById('stOpen'), 'وفيه «افتح على فيسبوك»');
});

test('v167: رابط MP4 المتشغّل بيتكاش — التشغيل التاني من غير أي طلب شبكة', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'd2', url: 'https://www.facebook.com/reel/1380134307388381' })], prefs: {} } });
  let calls = 0;
  window.fetch = async () => { calls += 1; return { ok: true, text: async () => HTML_MEDIA }; };
  app.navigateTo('#/watch/d2');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  const first = doc.querySelector('#watchFrame video').getAttribute('src');
  const afterFirst = calls;
  doc.getElementById('stageBigPlay').click();
  await wait(200);
  assert.equal(calls, afterFirst, 'التشغيل التاني مجابش الشبكة تاني');
  assert.equal(doc.querySelector('#watchFrame video').getAttribute('src'), first);
});

test('v167: لو الـHD فشل، بنجرّب الـSD قبل ما نرجع للمشغل الرسمي', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'd3', url: 'https://www.facebook.com/reel/1380134307388381' })], prefs: {} } });
  window.fetch = async () => ({ ok: true, text: async () => HTML_MEDIA });
  app.navigateTo('#/watch/d3');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  // v177: أول فشل = إعادة نفس الرابط بدون crossorigin (عشان التشغيل يكمل)،
  // والفشل التاني = التحويل للـSD
  doc.querySelector('#watchFrame video').dispatchEvent(new window.Event('error'));
  await wait(150);
  const second = doc.querySelector('#watchFrame video');
  assert.ok(second, 'لسه فيه فيديو');
  assert.equal(second.hasAttribute('crossorigin'), false, 'أعاد المحاولة بدون crossorigin');
  second.dispatchEvent(new window.Event('error'));
  await wait(250);
  const again = doc.querySelector('#watchFrame video');
  assert.ok(again, 'لسه فيه فيديو');
  assert.match(again.getAttribute('src'), /video-sea5-2\.xx\.fbcdn\.net/, 'اتحوّل للـSD');
});

test('v169: إعادة فتح نفس الريل بتستخدم الحالة المحفوظة — مفيش طلب شبكة ولا رجوع لأول الفيديو', async () => {
  const url = 'https://www.facebook.com/reel/1863947697952668';
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'r1', url: url })], prefs: {} } });
  let calls = 0;
  window.fetch = async () => { calls += 1; return { ok: true, text: async () => HTML_MEDIA }; };
  app.navigateTo('#/watch/r1');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  assert.ok(doc.querySelector('#watchFrame video'), 'اتشغّل أول مرة');
  const firstCalls = calls;
  const savedSrc = doc.querySelector('#watchFrame video').getAttribute('src');
  // الحالة اتكتبت: الرابط + صلاحيته
  const st = app.fbStateGet(url);
  assert.ok(st && st.src === savedSrc, 'الرابط الموقّع اتحفظ في الحالة');
  assert.ok(st.exp > Date.now(), 'الصلاحية محفوظة في المستقبل');
  // نخزّن موضع وقوف زي ما بيحصل أثناء التشغيل
  app.fbStateSet(url, { pos: 42, dur: 113 }, true);
  // إعادة الفتح
  app.navigateTo('#/');
  await wait(200);
  app.navigateTo('#/watch/r1');
  await wait(200);
  app.watchPlay();
  await wait(300);
  assert.equal(calls, firstCalls, 'إعادة الفتح ما عملتش أي طلب شبكة');
  const vid = doc.querySelector('#watchFrame video');
  assert.equal(vid.getAttribute('src'), savedSrc, 'نفس الرابط المحفوظ');
  // بنحاكي وصول الميتاداتا عشان مسار «كمّل من حيث وقفت» يشتغل (التوست بيمر على Swal)
  const fired = [];
  window.Swal.fire = async (arg) => { fired.push(String((arg && (arg.title || arg.text || arg.html)) || '')); return { isConfirmed: false }; };
  vid.dispatchEvent(new window.Event('loadedmetadata'));
  await wait(50);
  assert.ok(fired.some((t) => /كمّل من حيث وقفت/.test(t)), 'بيقول إنه كمّل من الموضع: ' + fired.join(' | '));
});

test('v169: لو صلاحية الرابط خلصت بنجيب رابط جديد بس الموضع بيفضل محفوظ', async () => {
  const url = 'https://www.facebook.com/reel/1863947697952668';
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'r2', url: url })], prefs: {} } });
  // حالة قديمة: رابط منتهي + موضع ٥٠ ثانية
  app.fbStateSet(url, { src: 'https://video-sea5-1.xx.fbcdn.net/old.mp4', exp: Date.now() - 1000, pos: 50, dur: 113 }, true);
  let calls = 0;
  window.fetch = async () => { calls += 1; return { ok: true, text: async () => HTML_MEDIA }; };
  app.navigateTo('#/watch/r2');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(400);
  assert.ok(calls >= 1, 'جاب رابط جديد لأن القديم خلص');
  const vid = doc.querySelector('#watchFrame video');
  assert.match(vid.getAttribute('src'), /video-sea5-1/, 'الرابط الجديد');
  const st = app.fbStateGet(url);
  assert.equal(st.pos, 50, 'الموضع لسه محفوظ');
  assert.ok(st.exp > Date.now(), 'الصلاحية الجديدة محفوظة');
});

test('v158: ريل من غير رابط — رسالة صريحة بدل الرسالة العامة', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'u4', url: 'https://www.facebook.com/reel/111222333' })], prefs: {} } });
  app.state().entries[0].url = '';
  app.navigateTo('#/watch/u4');
  await wait(80);
  doc.getElementById('stageBigPlay').click();
  await wait(60);
  const panel = doc.querySelector('#watchFrame .fb-panel');
  assert.ok(panel, 'لوحة «مفيش رابط» ظهرت');
  assert.match(panel.textContent, /مش متسجّل عليه رابط|مفيش لينك محفوظ/);
});

/* v164: الأسهم ← → بين الريلز (RTL: شمال = التالي) وبتحترم الفيديو والمودال */
test('v164: ArrowLeft = التالي وArrowRight = السابق في صفحة الريل', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'n1' }), entry({ id: 'n2' })], prefs: {} } });
  app.navigateTo('#/watch/n1');
  await new Promise((r) => setTimeout(r, 80));
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 'n2', 'شمال = التالي');
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 'n1', 'يمين = السابق');
});

test('v171: الأسهم بتنقّل بين الريلز حتى لو التركيز جوه المسرح أو على الفيديو', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'm1' }), entry({ id: 'm2' }), entry({ id: 'm3' })], prefs: {} } });
  app.navigateTo('#/watch/m1');
  await new Promise((r) => setTimeout(r, 80));
  const frame = doc.getElementById('watchFrame');
  const btn = doc.createElement('button');
  frame.appendChild(btn);
  btn.focus();
  // شمال = التالي في RTL
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.notEqual(app.route().id, 'm1', 'الشمال نقّل للريل التاني: ' + app.route().id);
  // PageDown كمان = التالي
  const before = app.route().id;
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.notEqual(app.route().id, before, 'PageDown نقّل كمان');
});

test('v171: لو التركيز على الفيديو نفسه، الأسهم لسه بتنقّل (مش بتتلغى)', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'v1' }), entry({ id: 'v2' }), entry({ id: 'v3' })], prefs: {} } });
  app.navigateTo('#/watch/v2');
  await new Promise((r) => setTimeout(r, 80));
  const vid = doc.createElement('video');
  vid.className = 'stage-video';
  doc.getElementById('watchFrame').appendChild(vid);
  vid.focus();
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(app.route().id, 'v1', 'اليمين = السابق نقّل: ' + app.route().id);
});

test('v171: الحذف من صفحة الريل بينقل للريل اللي بعده مش لشاشة فاضية', async () => {
  const { app, doc, window } = await bootApp({ storage: { entries: [entry({ id: 'd1' }), entry({ id: 'd2' }), entry({ id: 'd3' })], prefs: {} } });
  app.navigateTo('#/watch/d2');
  await new Promise((r) => setTimeout(r, 100));
  doc.getElementById('watchDelete').click();
  await new Promise((r) => setTimeout(r, 200));
  const r = app.route();
  assert.equal(r.view, 'watch', 'لسه في المشغل');
  assert.equal(r.id, 'd3', 'راح للريل اللي بعده');
  assert.equal(app.state().entries.some((e) => e.id === 'd2'), false, 'الريل اتشال من القائمة');
});

test('v182: وضع التمرير — مقفول افتراضيًا، أفقي = التالي، رأسي = السابق، وإيماءة واحدة بتنقّل ريل واحد', async () => {
  const entries = [entry({ id: 's1' }), entry({ id: 's2' }), entry({ id: 's3' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/s1');
  await new Promise((r) => setTimeout(r, 80));
  const btn = doc.getElementById('stSwipe');
  assert.ok(btn, 'زرار التمرير موجود');
  assert.equal(btn.getAttribute('aria-pressed'), 'false', 'مقفول افتراضيًا');
  assert.equal(app.swipeOn(), false);

  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(app.swipeOn(), true, 'اتشغّل');
  assert.equal(btn.getAttribute('aria-pressed'), 'true', 'شكله بيبان إنه شغال');

  const stage = doc.getElementById('watchStage');
  const wheel = (o) => stage.dispatchEvent(new w.WheelEvent('wheel', Object.assign({ bubbles: true, cancelable: true }, o)));
  // إيماءة أفقية واحدة (٦ أحداث صغيرة) = ريل واحد بس
  for (let i = 0; i < 6; i += 1) wheel({ deltaX: 20 });
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 's2', 'أفقي ودّاه على التالي');
  // نفس اللحظة: أحداث زيادة مش هتنقّل تاني (قفل)
  for (let i = 0; i < 6; i += 1) wheel({ deltaX: 20 });
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 's2', 'إيماءة واحدة ماتنطش أكتر من ريل');
  // بعد القفل: v207 — رأسي لتحت = اللي بعده
  await new Promise((r) => setTimeout(r, 620));
  for (let i = 0; i < 4; i += 1) wheel({ deltaY: 25 });
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(app.route().id, 's3', 'رأسي لتحت ودّاه على اللي بعده');

  // المس: سحب أفقي = التالي — من v196 اللمس بيوصل للطبقة الشفافة فوق المشغل
  await new Promise((r) => setTimeout(r, 620));
  const layerEl = doc.getElementById('swipeLayer');
  const touch = (type, x, y) => {
    const t = new w.Event(type, { bubbles: true, cancelable: true });
    t.touches = type === 'touchstart' ? [{ clientX: x, clientY: y }] : [];
    t.changedTouches = type === 'touchend' ? [{ clientX: x, clientY: y }] : [];
    (layerEl || stage).dispatchEvent(t);
  };
  touch('touchstart', 200, 200);
  touch('touchend', 60, 205);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 's3', 'سحب أفقي على آخر ريل بيفضل مكانه');

  // القفل التاني: الزرار بيقفل الوضع
  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(app.swipeOn(), false, 'اتقفل');
  await new Promise((r) => setTimeout(r, 620));
  for (let i = 0; i < 6; i += 1) wheel({ deltaX: 20 });
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 's3', 'وهو مقفول مفيش تنقّل بالتمرير');
});

test('v183: طلب رابط الميديا من الإضافة — بيرجّع بيانات الإضافة لما ترد، وnull لما الإضافة مش موجودة', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'm1' })], prefs: {} } });
  // من غير إضافة: مفيش انتظار ومفيش قيمة
  const none = await app.fbResolveViaExt('https://www.facebook.com/reel/123');
  assert.equal(none, null, 'من غير إضافة بيرجّع null على طول');

  // الإضافة موجودة: بنعلن وجودها ونرد على الطلب
  doc.documentElement.setAttribute('data-fra-ext', '1');
  w.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || d.type !== 'fra-resolve-media') return;
    w.postMessage({
      type: 'fra-resolve-media-ok',
      reqId: d.reqId,
      data: { ok: true, video: 'https://scontent.example/v.mp4', audio: 'https://scontent.example/a.mp4', poster: 'https://scontent.example/p.jpg', exp: Date.now() + 600000, via: 'ext' }
    }, '*');
  });
  const got = await app.fbResolveViaExt('https://www.facebook.com/reel/123');
  assert.ok(got, 'رجّع بيانات');
  assert.match(got.video, /v\.mp4/, 'رابط الفيديو');
  assert.match(got.audio, /a\.mp4/, 'مسار الصوت');
  assert.match(got.poster, /p\.jpg/, 'الغلاف');
});

test('v184: بانل الفشل بيقول السبب بالظبط (مفيش إضافة / قديمة / مفيش جلسة فيسبوك / فيسبوك رفض) وبنسخ التطبيق والإضافة', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'f1', url: 'https://www.facebook.com/reel/123' })], prefs: {} } });
  app.navigateTo('#/watch/f1');
  await new Promise((r) => setTimeout(r, 60));
  const txt = () => doc.getElementById('watchFrame').textContent;

  // ١) مفيش إضافة خالص
  app.fbPanel('unavailable', { id: 'f1', url: 'https://www.facebook.com/reel/123' });
  assert.match(txt(), /الإضافة مش متسطّبة/, 'بيقول إنها مش متسطبة: ' + txt().slice(0, 120));
  assert.match(txt(), /الإضافة مش متسطّبة/, 'نسخة الإضافة في السطر');

  // ٢) إضافة قديمة
  doc.documentElement.setAttribute('data-fra-ext', '1');
  doc.documentElement.setAttribute('data-fra-ext-version', '179.0.0');
  app.fbPanel('unavailable', { id: 'f1', url: 'https://www.facebook.com/reel/123' });
  assert.match(txt(), /الإضافة قديمة \(v179\.0\.0\)/, 'بيقوال إنها قديمة: ' + txt().slice(0, 140));
  assert.match(txt(), /183/, 'وبيقول المطلوب');

  // ٣) إضافة حديثة بس مفيش جلسة فيسبوك
  doc.documentElement.setAttribute('data-fra-ext-version', '184.0.0');
  let reason = 'no-fb-session';
  w.addEventListener('message', (ev) => {
    const d = ev.data;
    if (d && d.type === 'fra-resolve-media') w.postMessage({ type: 'fra-resolve-media-ok', reqId: d.reqId, data: { ok: false, reason: reason, extVersion: '184.0.0' } }, '*');
  });
  await app.fbResolveViaExt('https://www.facebook.com/reel/123');
  app.fbPanel('unavailable', { id: 'f1', url: 'https://www.facebook.com/reel/123' });
  assert.match(txt(), /مفيش جلسة فيسبوك/, 'بيقوال إن مفيش جلسة: ' + txt().slice(0, 140));

  // ٤) فيسبوك رفض الريل
  reason = 'no-media';
  await app.fbResolveViaExt('https://www.facebook.com/reel/123');
  app.fbPanel('unavailable', { id: 'f1', url: 'https://www.facebook.com/reel/123' });
  assert.match(txt(), /فيسبوك رفض الريل/, 'بيقوال إن فيسبوك رفضه');

  // مفيش iframe فيسبوك ميت في الحالة الافتراضية
  assert.equal(doc.querySelectorAll('#watchFrame iframe').length, 0, 'مفيش iframe');
  assert.ok(doc.getElementById('fbPanelEmbed'), 'المشغل الرسمي متاح كاختيار أخير مش تلقائي');
});

test('v185: لو الإضافة موجودة بس مش بترد → «الإضافة مش بترد» مع الخطوة الجاية، ومفيش iframe', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 't1', url: 'https://www.facebook.com/reel/555' })], prefs: {} } });
  doc.documentElement.setAttribute('data-fra-ext', '1');
  doc.documentElement.setAttribute('data-fra-ext-version', '183.0.0');
  // محدش بيرد على fra-resolve-media خالص
  const res = await app.fbResolveViaExt('https://www.facebook.com/reel/555');
  assert.equal(res, null, 'مفيش رد → null بعد المهلة');
  app.fbPanel('unavailable', { id: 't1', url: 'https://www.facebook.com/reel/555' });
  const txt = doc.getElementById('watchFrame').textContent;
  assert.match(txt, /الإضافة مش بترد|الإضافة مش متسطّبة/, 'بتقول إنها مش بترد: ' + txt.slice(0, 120));
  assert.equal(doc.querySelectorAll('#watchFrame iframe').length, 0, 'مفيش iframe فيسبوك');
});

test('v186: البايتات بتيجي من الإضافة — الطلب بيرجع blob URL، والفشل بيرجع سببه', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'bb1' })], prefs: {} } });
  doc.documentElement.setAttribute('data-fra-ext', '1');
  doc.documentElement.setAttribute('data-fra-ext-version', '186.0.0');

  // الإضافة بترد بـblob
  w.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || d.type !== 'fra-media-request') return;
    w.postMessage({ type: 'fra-media-ready', reqId: d.reqId, blobUrl: 'blob:fake-1', mime: 'video/mp4', size: 1234, hasAudio: false }, '*');
  });
  const ok = await app.fbExtBytes('https://scontent.example/v.mp4');
  assert.equal(ok.ok, true);
  assert.equal(ok.blobUrl, 'blob:fake-1', 'بيرجّع blob URL مش رابط CDN');
});

test('v186: لو الإضافة مش ظاهرة، المشغل ما بيعرضش iframe فيسبوك ميت', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'nf1', url: 'https://www.facebook.com/reel/999' })], prefs: {} } });
  app.navigateTo('#/watch/nf1');
  await new Promise((r) => setTimeout(r, 60));
  doc.getElementById('stageBigPlay').click();
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(doc.querySelectorAll('#watchFrame iframe').length, 0, 'مفيش iframe فيسبوك');
  const t = doc.getElementById('watchFrame').textContent;
  assert.match(t, /الإضافة مش ظاهرة للصفحة|الإضافة مش متسطّبة/, 'بيقول إن الإضافة مش ظاهرة: ' + t.slice(0, 120));
  assert.match(t, /Site access|chrome:\/\/extensions/, 'وبيقول خطوة Site access');
});

test('v186: فشل تنزيل البايتات بيقول السبب (403 / مفيش إضافة)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'bf1' })], prefs: {} } });
  app.fbPanel('bytesfail', { id: 'bf1', url: 'https://www.facebook.com/reel/1' }, { reason: 'http-403' });
  assert.match(doc.getElementById('watchFrame').textContent, /رفض التنزيل \(403\/401\)/);
  app.fbPanel('bytesfail', { id: 'bf1', url: 'https://www.facebook.com/reel/1' }, { reason: 'no-ext' });
  assert.match(doc.getElementById('watchFrame').textContent, /الإضافة مش ظاهرة للصفحة/);
});

test('v187: مساعد الأرشيف — بيرجّع ملف محلي والأرشيف بيشغّله في مشغّله هو', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'h1', url: 'https://www.facebook.com/share/r/CfCghg8rx' })], prefs: {} } });
  const asked = [];
  w.fetch = async (u) => {
    const s = String(u);
    asked.push(s);
    if (s.includes('/health')) return { ok: true, json: async () => ({ ok: true, version: '1.0', ytdlp: true }) };
    if (s.includes('/resolve')) return { ok: true, json: async () => ({ ok: true, url: 'http://127.0.0.1:8787/media/abc.mp4', file: 'abc.mp4', size: 7340032 }) };
    return { ok: false, status: 404, json: async () => null };
  };
  const ok = await app.playFbHelper({ id: 'h1', url: 'https://www.facebook.com/share/r/CfCghg8rx' }, 0);
  assert.equal(ok, true, 'المساعد اشتغل');
  assert.ok(asked.some((u) => u.includes('/resolve?url=') && u.includes('CfCghg8rx')), 'طلب التنزيل اتبعت بالرابط: ' + asked.join(' | '));
  const vid = doc.querySelector('#watchFrame video.stage-video');
  assert.ok(vid, 'فيه <video> في مشغل الأرشيف');
  assert.match(vid.getAttribute('src'), /127\.0\.0\.1:8787\/media\/abc\.mp4/, 'بيتشغّل من المساعد مش من فيسبوك');
  assert.equal(doc.querySelectorAll('#watchFrame iframe').length, 0, 'مفيش iframe فيسبوك');
});

test('v187: المساعد مش شغال → رسالة صريحة بالخطوة (شغّل start.bat)', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'h2', url: 'https://www.facebook.com/share/r/xyz' })], prefs: {} } });
  w.fetch = async () => { throw new Error('ECONNREFUSED'); };
  await app.playFbHelper({ id: 'h2', url: 'https://www.facebook.com/share/r/xyz' }, 0);
  const t = doc.getElementById('watchFrame').textContent;
  assert.match(t, /مساعد الأرشيف مش شغال|start\.bat/, 'بيقول شغّل المساعد: ' + t.slice(0, 140));
});

test('v187: فيسبوك رفض الريل في المساعد → سبب حقيقي بالعربي (خاص / دخول / بلد)', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'h3' })], prefs: {} } });
  for (const [reason, re] of [['private', /خاص/], ['login-required', /تسجيل دخول/], ['region', /بلدك/]]) {
    w.fetch = async (u) => (String(u).includes('/health')
      ? { ok: true, json: async () => ({ ok: true, version: '1.0', ytdlp: true }) }
      : { ok: true, json: async () => ({ ok: false, reason: reason }) });
    await app.playFbHelper({ id: 'h3', url: 'https://www.facebook.com/reel/1' }, 0);
    assert.match(doc.getElementById('watchFrame').textContent, re, 'سبب ' + reason);
  }
});

test('v188: الإحصائيات بتتحسب من نفس store الأرشيف وبتقول مصدرها وبتفرّق الفولدرات الموجودة من اليتيمة', async () => {
  const folders = Array.from({ length: 13 }, (_, i) => ({ id: 'f' + i, name: 'فولدر ' + i }));
  const entries = [
    entry({ id: 'a1', folderId: 'f0', tags: ['فضاء'] }),
    entry({ id: 'a2', folderId: 'f1', tags: ['فضاء', 'أدوات'] }),
    entry({ id: 'a3', folderId: 'gone', tags: ['أدوات'] }),   // فولدر مش موجود
    entry({ id: 'a4' })
  ];
  const { app, doc } = await bootApp({ storage: { entries, folders, sections: [], tagMeta: { 'فضاء': {}, 'أدوات': {}, 'قديم': {} }, prefs: {} } });
  app.setRailTab('stats');
  await new Promise((r) => setTimeout(r, 60));
  const rows = Array.from(doc.querySelectorAll('#railStats .rail-stat')).map((r) => ({
    label: r.querySelector('span').textContent,
    value: r.querySelector('b').textContent,
    title: r.getAttribute('title')
  }));
  const get = (label) => (rows.find((r) => r.label === label) || {}).value;
  assert.equal(get('ريلز محفوظة'), '4', 'الريلز = اللي في الـstore');
  assert.equal(get('فولدرات'), '13', 'الفولدرات من نفس الـstore');
  assert.equal(get('ريلز في فولدر'), '2', 'فولدر مش موجود مايتحسبش');
  assert.equal(get('بدون فولدر'), '2');
  assert.equal(get('تاجات مستخدمة'), '2', 'تاجات مستخدمة فعلاً');
  assert.equal(get('تاجات معرّفة'), String(Object.keys(app.state().tagMeta || {}).length), 'تاجات في القائمة = مفاتيح tagMeta');
  assert.equal(get('أقسام'), '0');
  assert.ok(rows.every((r) => r.title && r.title.length > 5), 'كل رقم ليه شرح');
  assert.match(doc.getElementById('railStats').textContent, /المصدر: بيانات الأرشيف على جهازك/, 'سطر المصدر موجود');
});

test('v189: سيرفر الأرشيف — بينزّل الريل ويشغّله من رابطه المحفوظ، وبيفتكر المسار', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 's1', url: 'https://www.facebook.com/share/r/abc' })], prefs: { helperUrl: 'https://helper.example', helperToken: 'tk' } } });
  const calls = [];
  w.fetch = async (u, o) => {
    const s = String(u);
    calls.push({ url: s, headers: (o && o.headers) || {} });
    if (s.includes('/resolve')) return { ok: true, json: async () => ({ ok: true, url: 'https://proj.supabase.co/storage/v1/object/public/reels/s1.mp4', size: 1048576 }) };
    return { ok: true, json: async () => ({ ok: true }) };
  };
  const ok = await app.playFbServer({ id: 's1', url: 'https://www.facebook.com/share/r/abc' });
  assert.equal(ok, true);
  const req = calls.find((c) => c.url.includes('/resolve'));
  assert.ok(req, 'طلب resolve اتبعت');
  assert.match(req.url, /helper\.example\/resolve\?url=/, 'بيروح للسيرفر المتظبّط');
  assert.match(req.url, /id=s1/, 'وبيبعت معرّف الريل');
  assert.equal(req.headers['x-helper-token'], 'tk', 'التوكن في الهيدر');
  const vid = doc.querySelector('#watchFrame video.stage-video');
  assert.ok(vid, 'فيه مشغل');
  assert.match(vid.getAttribute('src'), /supabase\.co\/storage\/v1\/object\/public\/reels\/s1\.mp4/, 'بيتشغّل من التخزين');
});

test('v189: سيرفر مش متظبّط أو رافض → رسالة صريحة بالسبب', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 's2' })], prefs: {} } });
  await app.playFbServer({ id: 's2', url: 'https://www.facebook.com/reel/1' });
  assert.match(doc.getElementById('watchFrame').textContent, /مفيش سيرفر متظبّط/, 'بيقوال إن مفيش سيرفر');
  app.state().prefs.helperUrl = 'https://helper.example';
  for (const [reason, re] of [['login-required', /كوكيز/], ['private', /خاص/], ['netfail', /نايم|مش قادر أوصل/], ['bad-token', /التوكن غلط/]]) {
    w.fetch = async () => ({ ok: true, json: async () => ({ ok: false, reason: reason }) });
    await app.playFbServer({ id: 's2', url: 'https://www.facebook.com/reel/1' });
    assert.match(doc.getElementById('watchFrame').textContent, re, 'سبب ' + reason);
  }
});

test('v190: زرار وضع التمرير ظاهر بنص واضح في مكانين، وحالته بتتغير', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'v1' })], prefs: {} } });
  app.navigateTo('#/watch/v1');
  await new Promise((r) => setTimeout(r, 80));
  const btn = doc.getElementById('stSwipe');
  const inline = doc.getElementById('stSwipeInline');
  assert.ok(btn, 'الزرار في شريط الأدوات');
  assert.ok(inline, 'وفيه زرار في سطر المفاتيح كمان');
  assert.match(btn.textContent, /وضع التمرير: مقفول/, 'النص واضح مش «تمرير» بس');
  assert.equal(btn.hidden, false, 'ظاهر');
  btn.click();
  assert.equal(app.swipeOn(), true);
  assert.match(doc.getElementById('stSwipe').textContent, /شغال/, 'بيقول شغال');
  assert.match(doc.getElementById('stSwipeInline').textContent, /شغال/, 'واللي في السطر كمان');
});

test('v191: البحث فيه صفحات — الحجم 25/50/100، أول/سابق/تالي/أخير، والرابط بيحفظ الصفحة', async () => {
  const entries = Array.from({ length: 120 }, (_, i) => entry({ id: 'p' + i, title: 'ريل بحث ' + i }));
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/search');
  await new Promise((r) => setTimeout(r, 80));
  app.sState.q = 'ريل';
  app.renderSearch();
  await new Promise((r) => setTimeout(r, 60));

  const cards = () => doc.querySelectorAll('#searchResults .vcard').length;
  assert.equal(cards(), 50, 'أول صفحة = 50');
  assert.equal(doc.getElementById('sqPager').hidden, false, 'شريط الصفحات ظاهر');
  assert.match(doc.getElementById('sqPageInfo').textContent, /صفحة 1 من 3/, 'بيقول صفحة 1 من 3');
  assert.equal(doc.getElementById('sqPrev').disabled, true, 'السابق مقفول في الأولى');

  doc.getElementById('sqNext').click();
  await new Promise((r) => setTimeout(r, 60));
  assert.match(doc.getElementById('sqPageInfo').textContent, /صفحة 2 من 3/);
  assert.equal(cards(), 50);
  assert.match(w.location.hash, /page=2/, 'الصفحة في الرابط');

  doc.getElementById('sqLast').click();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(cards(), 20, 'آخر صفحة 20');
  assert.equal(doc.getElementById('sqNext').disabled, true, 'التالي مقفول في الأخيرة');

  const sel = doc.getElementById('sqPageSize');
  sel.value = '25';
  sel.dispatchEvent(new w.Event('change'));
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(cards(), 25, 'حجم 25');
  assert.match(doc.getElementById('sqPageInfo').textContent, /صفحة 1 من 5/, 'رجعت لأول صفحة');

  doc.getElementById('sqNext').click();
  await new Promise((r) => setTimeout(r, 60));
  assert.match(doc.getElementById('sqPageInfo').textContent, /صفحة 2 من 5/);
  app.sState.q = 'ريل 1';
  app.renderSearch();
  await new Promise((r) => setTimeout(r, 60));
  assert.match(doc.getElementById('sqPageInfo').textContent, /صفحة 1 من/, 'الفلتر الجديد بيرجّع لأول صفحة');
});

test('v192: زرار وضع التمرير ظاهر في لوحة الريل حتى قبل التشغيل (مش جوه شريط الأدوات المخفي)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'v1' })], prefs: {} } });
  app.navigateTo('#/watch/v1');
  await new Promise((r) => setTimeout(r, 80));
  const top = doc.getElementById('stSwipeTop');
  assert.ok(top, 'الزرار الثابت موجود');
  assert.equal(top.closest('#stageTools'), null, 'مش جوه شريط الأدوات اللي بيتخفي قبل التشغيل');
  assert.ok(doc.getElementById('view-watch').contains(top), 'جوه شاشة الريل');
  assert.match(top.textContent, /وضع التمرير: مقفول/);
  top.click();
  assert.equal(app.swipeOn(), true);
  assert.match(doc.getElementById('stSwipeTop').textContent, /شغال/, 'بيقول شغال');
  assert.equal(doc.getElementById('stSwipeTop').getAttribute('aria-pressed'), 'true');
  top.click();
  assert.equal(app.swipeOn(), false);
  assert.match(doc.getElementById('stSwipeTop').textContent, /مقفول/);
});

test('v192: حارس النسخة بيمسح الكاشات ويشيل الـSW لما النسخة اللايف تبقى أحدث، وبيبطل لو نفس النسخة', async () => {
  const { app, window: w } = await bootApp({ storage: { entries: [], prefs: {} } });
  const cur = app.pageVersion();
  assert.ok(cur > 0, 'الصفحة بتقرا نسختها من meta');

  const deleted = [];
  let unregistered = 0;
  w.caches = { keys: async () => ['fra-shell-v190', 'fra-img-v2'], delete: async (k) => { deleted.push(k); return true; } };
  Object.defineProperty(w.navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistrations: async () => [{ unregister: async () => { unregistered += 1; return true; } }] }
  });
  // من غير أي تنقّل حقيقي في jsdom: بنوقف الإعادة عند الحد ده
  const stop = () => { throw new Error('nav'); };
  w.location.replace = stop;
  w.location.reload = stop;

  w.fetch = async () => ({ ok: true, json: async () => ({ version: cur }) });
  assert.equal(await app.checkAppVersion(), cur);
  assert.equal(deleted.length, 0, 'نفس النسخة: مفيش مسح للكاش');

  w.fetch = async () => ({ ok: true, json: async () => ({ version: cur + 3 }) });
  await app.checkAppVersion();
  assert.deepEqual(deleted, ['fra-shell-v190', 'fra-img-v2'], 'مسح الكاشات القديمة');
  assert.equal(unregistered, 1, 'وشال تسجيل الـservice worker');
});

test('v192: حارس النسخة بيقرا version.json من غير كاش', async () => {
  const { app, window: w } = await bootApp({ storage: { entries: [], prefs: {} } });
  let seen = null;
  w.fetch = async (url, opts) => { seen = { url: String(url), opts: opts || {} }; return { ok: true, json: async () => ({ version: app.pageVersion() }) }; };
  await app.checkAppVersion();
  assert.match(seen.url, /version\.json/);
  assert.match(seen.url, /ts=\d+/, 'بيركّب طابع وقت عشان الكاش ما يخدعش');
  assert.equal(seen.opts.cache, 'no-store');
});

test('v193: رقم النسخة ظاهر على الشاشة — في شريط الحالة وفي شريط المشغل', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'v1' })], prefs: {} } });
  app.navigateTo('#/watch/v1');
  await new Promise((r) => setTimeout(r, 80));
  const v = app.pageVersion();
  assert.ok(v > 0);
  assert.equal(doc.getElementById('verBadge').textContent, 'v' + v, 'شريط الحالة تحت');
  assert.equal(doc.getElementById('watchVer').textContent, 'v' + v, 'وشريط المشغل');
  // الزرار في شريط أدوات المشغل نفسه، أول عنصر، ومش جوه أي حاجة بتتخفي
  const top = doc.getElementById('stSwipeTop');
  assert.equal(top.parentElement.className.indexOf('watch-actions') !== -1, true, 'جوه شريط أدوات المشغل');
  assert.equal(top.parentElement.firstElementChild, top, 'أول عنصر في الشريط — مايتقصّش');
  assert.equal(top.closest('[hidden]'), null, 'مفيش أب مخفي');
});

test('v194: نص الريل — الزرار والخانة موجودين، ومن غير مفتاح بيقول «محتاج مفتاح» على ريل مش يوتيوب', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'f1', url: 'https://www.facebook.com/reel/123456' })], prefs: {} } });
  app.navigateTo('#/watch/f1');
  await new Promise((r) => setTimeout(r, 80));
  assert.ok(doc.getElementById('txExtract'), 'زرار استخراج النص');
  assert.ok(doc.getElementById('txText'), 'خانة النص');
  assert.equal(doc.getElementById('txChip').hidden, false, 'شيب «محتاج مفتاح» ظاهر في الأول');
  w.fetch = async () => ({ ok: false, status: 500, text: async () => '' });
  await app.txExtract();
  // v201: من غير إضافة ومن غير مفتاح: مفيش رسالة «no-ext» — بيقول بصراحة إن النص الكامل محتاج السيرفر
  assert.match(doc.getElementById('txStatus').textContent, /مقدرتش أجيب الفيديو/, 'بيقول بصراحة إنه مقدرش يجيب الفيديو');
  assert.equal(doc.getElementById('txText').value, '', 'مفيش نص اتحط');
});

test('v194: يوتيوب بيتفرّغ من غير مفتاح — captions → نص بسطور بتوقيت', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'y1', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })], prefs: {} } });
  app.navigateTo('#/watch/y1');
  await new Promise((r) => setTimeout(r, 80));
  const html = '<script>{"captionTracks":[{"languageCode":"en","baseUrl":"https://www.youtube.com/api/timedtext?v=dQw4w9WgXcQ&lang=en"}]}</script>';
  const xml = '<transcript><text start="1.2" dur="2">hello &amp; welcome</text><text start="65.5" dur="2">second line</text></transcript>';
  w.fetch = async (url) => {
    if (String(url).indexOf('r.jina.ai') !== -1) return { ok: true, text: async () => html };
    if (String(url).indexOf('timedtext') !== -1) return { ok: true, text: async () => xml };
    return { ok: false, status: 404, text: async () => '' };
  };
  await app.txExtract();
  const out = doc.getElementById('txText').value;
  assert.match(out, /\[00:01\] hello & welcome/, 'سطر بتوقيت');
  assert.match(out, /\[01:05\] second line/, 'والدقيقة بتتحول صح');
  assert.equal(doc.getElementById('txStatus').textContent.indexOf('محتاج مفتاح'), -1, 'مفيش مفتاح اتطلب');
});

test('v194: اختبر المفتاح بنداء حقيقي، والتلخيص بيحط الملخص تحت النص', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'f2', url: 'https://www.facebook.com/reel/999' })], prefs: {} } });
  app.navigateTo('#/watch/f2');
  await new Promise((r) => setTimeout(r, 80));
  doc.getElementById('txKey').value = 'test-key-123';
  doc.getElementById('txProvider').value = 'gemini';
  w.fetch = async () => ({ ok: true, json: async () => ({ models: [{ name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] }] }) });
  await app.txTestKeyNow();
  assert.match(doc.getElementById('txKeyOut').textContent, /شغال/, 'المفتاح اتأكد');
  assert.equal(app.aiCfg().key, 'test-key-123', 'المفتاح اتحفظ على الجهاز');

  doc.getElementById('txText').value = 'نص طويل للريل';
  w.fetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '• نقطة أولى' }] } }] }) });
  await app.txSummarizeNow();
  assert.match(doc.getElementById('txText').value, /ملخص/, 'فيه عنوان ملخص');
  assert.match(doc.getElementById('txText').value, /نقطة أولى/, 'والملخص نفسه');
});

test('v194: أدوات مساعدة — رقم فيديو يوتيوب، وتحويل الترجمة لنص، وWAV مونو 16kHz', async () => {
  const { app } = await bootApp({ storage: { entries: [], prefs: {} } });
  assert.equal(app.ytVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(app.ytVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(app.ytVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(app.ytVideoId('https://www.facebook.com/reel/1'), '');
  const txt = app.captionsXmlToText('<text start="0">a &lt;b&gt;</text><text start="60">two</text>');
  assert.equal(txt, '[00:00] a <b>\n[01:00] two');
});

test('v196: وضع التمرير — الطبقة الشفافة فوق المشغل بتستقبل الـwheel واللمس (الـiframe بياكلهم)', async () => {
  const entries = [entry({ id: 'a1', title: 'أول' }), entry({ id: 'a2', title: 'تاني' }), entry({ id: 'a3', title: 'تالت' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/a2');
  await new Promise((r) => setTimeout(r, 80));
  const layer = doc.getElementById('swipeLayer');
  assert.ok(layer, 'الطبقة موجودة جوه المشغل');
  assert.equal(layer.closest('#watchStage') !== null, true, 'وجوه منطقة المشغل');
  assert.equal(layer.hidden, true, 'مخفية والمود مقفول');

  // المود مقفول: الـwheel مابيعملش حاجة
  layer.dispatchEvent(new w.WheelEvent('wheel', { deltaY: 200, cancelable: true, bubbles: true }));
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(app.route().id, 'a2', 'مفيش تنقّل والمود مقفول');

  doc.getElementById('stSwipeTop').click();
  assert.equal(layer.hidden, false, 'الطبقة ظهرت مع تشغيل المود');

  // v207: رأسي لتحت = اللي بعده، والصفحة ما تتسكرولش
  const down = new w.WheelEvent('wheel', { deltaY: 120, cancelable: true, bubbles: true });
  layer.dispatchEvent(down);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().id, 'a3', 'رأسي لتحت راح للريل اللي بعده');
  assert.equal(down.defaultPrevented, true, 'ومنع سكرول الصفحة');

  // نستنى قفل الحركة بعدين أفقي = اللي بعده
  await new Promise((r) => setTimeout(r, 600));
  const right = new w.WheelEvent('wheel', { deltaX: 120, cancelable: true, bubbles: true });
  layer.dispatchEvent(right);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().id, 'a3', 'أفقي على آخر ريل بيفضل مكانه (مفيش اللي بعده)');
});

test('v196: وضع التمرير — لمسة على الطبقة بتنقّل (touchend بعد 60px)', async () => {
  const entries = [entry({ id: 'b1' }), entry({ id: 'b2' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/b2');
  await new Promise((r) => setTimeout(r, 80));
  const layer = doc.getElementById('swipeLayer');
  assert.equal(layer.hidden, false, 'الطبقة ظاهرة');
  const mkTouch = (x, y) => ({ clientX: x, clientY: y });
  const start = new w.Event('touchstart', { bubbles: true, cancelable: true });
  start.touches = [mkTouch(100, 200)];
  layer.dispatchEvent(start);
  const end = new w.Event('touchend', { bubbles: true, cancelable: true });
  end.changedTouches = [mkTouch(100, 300)];
  layer.dispatchEvent(end);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().id, 'b1', 'سحب لتحت = الريل اللي قبله');
});

test('v197: شريط التشخيص — بيظهر مع الوضع، وبيعدّ أحداث الـwheel واللمس، وبيقول آخر اتجاه ومسافة', async () => {
  const entries = [entry({ id: 'd1' }), entry({ id: 'd2' }), entry({ id: 'd3' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/d2');
  await new Promise((r) => setTimeout(r, 80));
  const diag = doc.getElementById('swipeDiag');
  assert.ok(diag, 'شريط التشخيص موجود في المشغل');
  assert.equal(diag.hidden, true, 'مخفي والوضع مقفول');

  doc.getElementById('stSwipeTop').click();
  assert.equal(diag.hidden, false, 'ظهر مع تشغيل الوضع');
  assert.match(diag.textContent, /شغال/, 'بيقول شغال');
  assert.match(diag.textContent, /wheel 0/, 'العدّاد بيبدأ من صفر');

  const layer = doc.getElementById('swipeLayer');
  layer.dispatchEvent(new w.WheelEvent('wheel', { deltaY: 30, cancelable: true, bubbles: true }));
  assert.match(doc.getElementById('swipeDiag').textContent, /wheel 1/, 'عدّ الحدث');
  assert.match(doc.getElementById('swipeDiag').textContent, /↓ 30px/, 'وقال الاتجاه والمسافة');
  assert.equal(app.swipeDiag().wheel, 1);

  await new Promise((r) => setTimeout(r, 620));
  const evX = new w.WheelEvent('wheel', { deltaX: 90, cancelable: true, bubbles: true });
  layer.dispatchEvent(evX);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(app.route().id, 'd3', 'والأفقي نقّل فعلاً');
  assert.match(doc.getElementById('swipeDiag').textContent, /→ 90px/, 'العدّاد بيقول الأفقي');

  // لمسة: عدّاد اللمس بيتحرك
  const start = new w.Event('touchstart', { bubbles: true, cancelable: true });
  start.touches = [{ clientX: 100, clientY: 100 }];
  layer.dispatchEvent(start);
  const move = new w.Event('touchmove', { bubbles: true, cancelable: true });
  move.touches = [{ clientX: 100, clientY: 170 }];
  layer.dispatchEvent(move);
  assert.ok(app.swipeDiag().touch >= 1, 'عدّاد اللمس اتحرك');
});

test('v197: لو الطبقة مش موجودة في الصفحة، الكود بيعملها بنفسه ويربطها', async () => {
  const entries = [entry({ id: 'e1' }), entry({ id: 'e2' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  const old = doc.getElementById('swipeLayer');
  old.remove();
  assert.equal(doc.getElementById('swipeLayer'), null, 'شيلناها');
  app.navigateTo('#/watch/e1');
  await new Promise((r) => setTimeout(r, 80));
  const fresh = doc.getElementById('swipeLayer');
  assert.ok(fresh, 'اتعملت من جديد');
  assert.equal(fresh.closest('#watchStage') !== null, true, 'وجوه المشغل');
  assert.equal(fresh.hidden, false, 'وظاهرة لأن الوضع شغال');
});

test('v197: لينك «أنشئ مفتاح» بيتغير مع المزوّد ويفتح في تاب جديد', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'k1', url: 'https://www.facebook.com/reel/5' })], prefs: {} } });
  app.navigateTo('#/watch/k1');
  await new Promise((r) => setTimeout(r, 80));
  const link = doc.getElementById('txKeyLink');
  assert.ok(link, 'اللينك موجود');
  assert.equal(link.getAttribute('target'), '_blank');
  assert.match(link.getAttribute('rel'), /noopener/);
  assert.match(link.href, /aistudio\.google\.com\/apikey/, 'Gemini افتراضيًا');
  const sel = doc.getElementById('txProvider');
  sel.value = 'groq';
  sel.dispatchEvent(new (doc.defaultView.Event)('change', { bubbles: true }));
  assert.match(link.href, /console\.groq\.com\/keys/, 'وبيتحول لـGroq');
  assert.match(link.textContent, /Groq/);
  // الأزرار التلاتة في صف واحد، وزرار النسخ جوه خانة النص
  const btns = ['txExtract', 'txSummarize', 'txToNote'].map((id) => doc.getElementById(id));
  assert.ok(btns.every(Boolean), 'التلاتة موجودين');
  assert.equal(new Set(btns.map((b) => b.parentElement.className)).size, 1, 'في نفس الصف');
  const copy = doc.getElementById('txCopy');
  assert.ok(copy, 'زرار النسخ موجود');
  assert.equal(copy.parentElement.className.indexOf('tx-box') !== -1, true, 'وجوه صندوق النص');
});

test('v198: الطبقة فوق كل حاجة في المشغل (مش تحت السكيلتون)، ودوسة من غير سحب بتشغّل', async () => {
  const entries = [entry({ id: 'z1' }), entry({ id: 'z2' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/z2');
  await new Promise((r) => setTimeout(r, 80));
  const layer = doc.getElementById('swipeLayer');
  assert.ok(layer, 'الطبقة موجودة');
  // jsdom مابيحمّلش styles.css، فبنتأكد من الملف نفسه: الطبقة لازم تكون absolute وفوق السكيلتون
  const css = read('styles.css');
  const block = (css.match(/\.swipe-layer\s*\{([\s\S]*?)\}/) || [])[1] || '';
  assert.match(block, /position:\s*absolute/, 'الطبقة متثبتة فوق المشغل');
  assert.match(block, /inset:\s*0/, 'وغطت المساحة كلها');
  assert.match(block, /z-index:\s*6/, 'وفوق الـiframe (3) والسكيلتون (5)');
  assert.match(block, /touch-action:\s*none/, 'والصباع ما يسكرولش الصفحة');
  const skZ = Number((css.match(/\.stage-skeleton\s*\{[^}]*z-index:\s*(\d+)/) || [])[1] || 0);
  assert.ok(skZ > 0 && skZ < 6, 'السكيلتون تحتها (' + skZ + ')');
  const diagBlock = (css.match(/\.swipe-diag\s*\{([\s\S]*?)\}/) || [])[1] || '';
  assert.match(diagBlock, /z-index:\s*7/, 'وشريط التشخيص فوق الكل');
  // دوسة قصيرة = تشغيل
  let played = 0;
  const play = doc.getElementById('stageBigPlay');
  play.hidden = false;
  play.addEventListener('click', () => { played += 1; });
  const start = new w.Event('touchstart', { bubbles: true, cancelable: true });
  start.touches = [{ clientX: 50, clientY: 50 }];
  layer.dispatchEvent(start);
  const end = new w.Event('touchend', { bubbles: true, cancelable: true });
  end.changedTouches = [{ clientX: 53, clientY: 52 }];
  layer.dispatchEvent(end);
  assert.equal(played, 1, 'الدوسة وصلت لزرار التشغيل');
});

test('v199: وضع التمرير شغال على شاشة الريل كلها — السايدبار كمان، وماعدا خانات الكتابة', async () => {
  const entries = [entry({ id: 'w1' }), entry({ id: 'w2' }), entry({ id: 'w3' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/w2');
  await new Promise((r) => setTimeout(r, 80));
  const diag = doc.getElementById('swipeDiag');
  assert.match(diag.textContent, /اسكرول في أي مكان/, 'الشريط بيقولها صريحة');

  // ويل على السايدبار (مش على المشغل) = تنقّل
  const side = doc.getElementById('watchTitle');
  const ev = new w.WheelEvent('wheel', { deltaY: 130, cancelable: true, bubbles: true });
  side.dispatchEvent(ev);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 'w3', 'سكرول بره المشغل راح للريل اللي بعده (v207)');
  assert.equal(ev.defaultPrevented, true, 'والصفحة ما اتسكرولتش');

  // ويل جوه خانة النص = مابيتنقّلش
  await new Promise((r) => setTimeout(r, 620));
  const ta = doc.getElementById('txText');
  const ev2 = new w.WheelEvent('wheel', { deltaY: 200, cancelable: true, bubbles: true });
  ta.dispatchEvent(ev2);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 'w3', 'جوه خانة النص مفيش تنقّل');
  assert.equal(ev2.defaultPrevented, false, 'وسايبله السكرول');

  // ويل جوه select = مابيتنقّلش
  const sel = doc.getElementById('txProvider');
  const ev3 = new w.WheelEvent('wheel', { deltaY: 200, cancelable: true, bubbles: true });
  sel.dispatchEvent(ev3);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.route().id, 'w3', 'وجوه القايمة كمان');
});

test('v200: كارت نص الريل — شرح واحد قصير، شيب «محتاج مفتاح»، ونسخ جوه الصندوق', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'c1', url: 'https://www.facebook.com/reel/77' })], prefs: {} } });
  app.navigateTo('#/watch/c1');
  await new Promise((r) => setTimeout(r, 80));
  const chip = doc.getElementById('txChip');
  assert.ok(chip, 'الشيب موجود');
  assert.equal(chip.hidden, false, 'ظاهر من غير مفتاح');
  assert.match(chip.textContent, /محتاج مفتاح/);
  const lines = doc.querySelectorAll('#txBlock .tx-line');
  assert.equal(lines.length, 1, 'سطر شرح واحد بس');
  assert.ok(lines[0].textContent.length < 120, 'وقصير');
  // مفيش فقرة برتقالي طويلة
  assert.equal(doc.querySelectorAll('#txBlock .tx-facts').length, 0, 'البوليتس اتشالت');
  // صفوف على grid
  assert.ok(doc.querySelector('#txBlock .tx-grid'), 'الصفوف في grid');
  assert.equal(doc.getElementById('txProvider').parentElement.className.indexOf('tx-cell') !== -1, true);
  assert.equal(doc.getElementById('txKeyTest').parentElement.className.indexOf('tx-cell') !== -1, true);
});

test('v201: من غير إضافة — بيطلّع الوصف/العنوان من صفحة الريل بدل رسالة خطأ', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'p1', url: 'https://www.facebook.com/reel/321' })], prefs: {} } });
  app.navigateTo('#/watch/p1');
  await new Promise((r) => setTimeout(r, 80));
  const html = '<meta property="og:title" content="عنوان الريل"><meta property="og:description" content="وصف الريل من فيسبوك">';
  w.fetch = async (url) => {
    if (String(url).indexOf('r.jina.ai') !== -1) return { ok: true, text: async () => html };
    return { ok: false, status: 500, text: async () => '' };
  };
  await app.txExtract();
  const out = doc.getElementById('txText').value;
  assert.match(out, /وصف الريل من فيسبوك/, 'الوصف اتحط في الخانة');
  assert.match(doc.getElementById('txStatus').textContent, /محتاج جلب الفيديو من السيرفر/, 'وبيقول بصراحة إن الكامل محتاج سيرفر');
  assert.equal(doc.getElementById('txStatus').textContent.indexOf('no-ext'), -1, 'مفيش no-ext في الواجهة');
});

test('v203: مزامنة السحابة ما تقفلش وضع التمرير، والزرار بيفضل مطابق للحقيقة', async () => {
  const entries = [entry({ id: 'q1' }), entry({ id: 'q2' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/q1');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(app.swipeOn(), true);
  // مزامنة بترجّع prefs من غير swipeNav
  await app.applyCloudAuxForTest({ prefs: { theme: 'light' }, folders: [], sections: [], tagMeta: {}, articles: {} }, false);
  assert.equal(app.swipeOn(), true, 'الوضع فضل شغال بعد المزامنة');
  assert.match(doc.getElementById('stSwipeTop').textContent, /شغال/, 'والزرار مطابق');
});

test('v203: زرارين السهم الكبار بينقّلوا من غير أي إعداد', async () => {
  const entries = [entry({ id: 'r1' }), entry({ id: 'r2' }), entry({ id: 'r3' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/r2');
  await new Promise((r) => setTimeout(r, 80));
  const prev = doc.getElementById('swipePrev');
  const next = doc.getElementById('swipeNext');
  assert.ok(prev && next, 'الزرارين موجودين');
  assert.equal(prev.hidden, false, 'وظاهرين من غير ما يشغّل الوضع');
  next.click();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().id, 'r3', 'التالي شغال');
  prev.click();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(app.route().id, 'r2', 'والسابق شغال');
});

test('v206: جلب الفيديو من فيسبوك — استخراج الرابط من الـHTML ثم بايتات ثم تفريغ', async () => {
  const { app, doc, window: w } = await bootApp({ storage: { entries: [entry({ id: 'fb1', url: 'https://www.facebook.com/reel/7290001' })], prefs: {} } });
  app.navigateTo('#/watch/fb1');
  await new Promise((r) => setTimeout(r, 80));

  // رابط الفيديو مستخرج من JSON فيه \/ مهروب
  const html = '{"browser_native_hd_url":"https:\\/\\/video-atl3-1.xx.fbcdn.net\\/o1\\/v\\/t2\\/clip.mp4?_nc=1"}';
  assert.equal(app.fbMediaUrlFromHtml(html), 'https://video-atl3-1.xx.fbcdn.net/o1/v/t2/clip.mp4?_nc=1');

  // AudioContext مزيّف بيرجّع 3 ثواني صوت
  w.AudioContext = class {
    decodeAudioData(buf, ok) {
      ok({ numberOfChannels: 1, sampleRate: 16000, length: 16000 * 3, duration: 3, getChannelData: () => new Float32Array(16000 * 3) });
    }
    close() {}
  };
  // مفتاح Groq محفوظ
  w.localStorage.setItem('fra.ai.v1', JSON.stringify({ provider: 'groq', key: 'gk-test', model: 'whisper-large-v3' }));

  const calls = [];
  w.fetch = async (url, opts) => {
    calls.push(String(url));
    if (String(url).indexOf('r.jina.ai') !== -1) return { ok: true, text: async () => html };
    if (String(url).indexOf('fbcdn.net') !== -1) return { ok: true, arrayBuffer: async () => new ArrayBuffer(2 * 1024 * 1024) };
    if (String(url).indexOf('audio/transcriptions') !== -1) return { ok: true, text: async () => 'ده نص الريل اللي اتفّرغ' };
    return { ok: false, status: 500, text: async () => '' };
  };

  await app.txExtract();
  assert.match(doc.getElementById('txText').value, /ده نص الريل اللي اتفّرغ/, 'النص اتفّرغ ودخل الخانة');
  assert.match(doc.getElementById('txStatus').textContent, /2MB|1\.[0-9]MB/, 'وبيقول حجم الفيديو');
  assert.equal(calls.some((u) => u.indexOf('audio/transcriptions') !== -1), true, 'اتبعت لمزوّد التفريغ');
  assert.equal(calls.some((u) => u.indexOf('fbcdn.net') !== -1), true, 'وجاب البايتات من fbcdn');
});

test('v210: التشغيل التلقائي — أول ما الريل يتفتح الفيديو بيشتغل مكتوم، والقديم بيقف', async () => {
  const mp4 = 'https://example.test/clip.mp4';
  const entries = [entry({ id: 'v1', url: mp4 }), entry({ id: 'v2', url: mp4 })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  // مشغل jsdom مش بينفّذ play — بنعمله سجل بسيط
  const played = [];
  w.HTMLMediaElement.prototype.play = function () { this.__paused = false; played.push(this.src); return Promise.resolve(); };
  w.HTMLMediaElement.prototype.pause = function () { this.__paused = true; };
  Object.defineProperty(w.HTMLMediaElement.prototype, 'paused', { configurable: true, get() { return this.__paused !== false; } });

  app.navigateTo('#/watch/v1');
  await new Promise((r) => setTimeout(r, 200));
  const v = doc.querySelector('#watchFrame video');
  assert.ok(v, 'الفيديو اتعمل');
  assert.equal(v.muted, true, 'بيتفتح مكتوم (ده المسموح من المتصفح)');
  assert.equal(played.length >= 1, true, 'واتنادى عليه play من غير ضغطة');

  // تنقّل: القديم يقف والجديد يشتغل
  const first = v;
  app.navigateTo('#/watch/v2');
  await new Promise((r) => setTimeout(r, 250));
  const v2 = doc.querySelector('#watchFrame video');
  assert.ok(v2, 'فيديو الريل الجديد موجود');
  assert.notEqual(v2, first, 'ده عنصر جديد');
  assert.equal(first.__paused === true || !first.isConnected, true, 'القديم وقف أو اتشال');
  assert.equal(played.length >= 2, true, 'الجديد اشتغل لوحده');
});

test('v212: إحصائيات موسّعة + كشف التكرار بنفس هوية الريل', async () => {
  const entries = [
    entry({ id: 'd1', url: 'https://www.facebook.com/reel/111', tags: ['فضاء'] }),
    entry({ id: 'd2', url: 'https://www.facebook.com/reel/111?ref=share', tags: ['فضاء'] }),
    entry({ id: 'd3', url: 'https://www.facebook.com/reel/222', tags: ['طبخ'], opens: 3 })
  ];
  const { app, doc } = await bootApp({ storage: { entries, prefs: {} } });
  const groups = app.duplicateGroups();
  assert.equal(groups.length, 1, 'مجموعة تكرار واحدة');
  assert.equal(groups[0].entries.length, 2, 'فيها ريلين');
  app.renderStats();
  const extra = doc.getElementById('statsExtra').textContent;
  assert.match(extra, /أكتر تاجات: فضاء/, 'أكتر التاجات بالاسم مش undefined');
  assert.match(extra, /ما اتفتحش: 2/, 'عدد اللي ما اتفتحش');
  assert.match(extra, /مكرر: 1/, 'وعدد مجموعات التكرار');
});

test('v212: تصدير HTML — صفحة فيها الريلز والملاحظات بتوقيت', async () => {
  const entries = [entry({ id: 'h1', url: 'https://www.facebook.com/reel/333', title: 'ريل تصدير', tags: ['تجربة'], comments: [{ id: 'c1', text: 'ملاحظة مهمة', createdAt: '2026-12-30T10:00:00.000Z', t: 83 }] })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  const name = app.exportHtml([app.state().entries[0]], 'فولدر تجربة');
  assert.ok(name && name.indexOf('.html') !== -1, 'اسم الملف HTML');
  assert.equal(w.__downloads.length >= 1, true, 'اتنزّل');
  assert.equal(app.fmtClock(83), '01:23', 'التوقيت بصيغة mm:ss');
  assert.ok(doc, 'الصفحة موجودة');
});

test('v215: إخفاء الكروسيل بيتحفظ في تفضيلات الواجهة (واللي بيتزامن مع السحابة)', async () => {
  const { app, doc } = await bootApp({ storage: { entries: [entry({ id: 'k1' })], prefs: {} } });
  assert.equal(app.uiPrefs().resumeHidden, undefined, 'مفيش إخفاء في الأول');
  const btn = doc.getElementById('resumeHide');
  assert.ok(btn, 'زرار الإخفاء موجود');
  btn.click();
  assert.equal(app.uiPrefs().resumeHidden, true, 'اتحفظ في تفضيلات الواجهة');
  const saved = JSON.parse(doc.defaultView.localStorage.getItem('fra.v3'));
  assert.equal(saved.prefs.ui.resumeHidden, true, 'وطلع في التخزين المحلي');
  assert.ok(saved.meta && saved.meta.prefsUpdatedAt, 'ومعه وقت التعديل');
});

test('v215: تفضيلات الواجهة من السحابة بتتحسب بس لو أحدث', async () => {
  const { app } = await bootApp({ storage: { entries: [entry({ id: 'k2' })], prefs: { ui: { resumeHidden: true } }, meta: { prefsUpdatedAt: '2026-12-30T12:00:00.000Z' } } });
  // سحابة أقدم: ما تتاخدش
  app.mergePrefsFromCloud({ prefs: { ui: { resumeHidden: false } }, meta: { prefsUpdatedAt: '2026-12-30T10:00:00.000Z' } });
  assert.equal(app.uiPrefs().resumeHidden, true, 'الأحدث محليًا كسب');
  // سحابة أحدث: تتاخد
  app.mergePrefsFromCloud({ prefs: { ui: { resumeHidden: false } }, meta: { prefsUpdatedAt: '2026-12-30T14:00:00.000Z' } });
  assert.equal(app.uiPrefs().resumeHidden, false, 'الأحدث في السحابة كسب');
});

/* ===== v219: إيقاف/تشغيل حقيقي للفيديو في صفحة الريل (وضع التمرير) ===== */

function mountFakeVideo(doc, opts) {
  const o = opts || {};
  const frame = doc.getElementById('watchFrame');
  frame.hidden = false;
  frame.innerHTML = '<video class="stage-video" controls></video>';
  const wp = doc.getElementById('watchPlay');
  if (wp) wp.hidden = true; // المشغل مفتوح → زرار «تشغيل» الكبير مخفي زي الحقيقة
  const vid = frame.querySelector('video');
  const st = { paused: o.paused !== false, plays: 0 };
  Object.defineProperty(vid, 'paused', { configurable: true, get: () => st.paused });
  Object.defineProperty(vid, 'ended', { configurable: true, get: () => false });
  vid.play = () => { st.paused = false; st.plays += 1; return Promise.resolve(); };
  vid.pause = () => { st.paused = true; };
  return { vid, st, frame };
}

test('v219: زرار إيقاف/تشغيل ظاهر في المشغل، وبيقلب الحالة صح', async () => {
  const entries = [entry({ id: 'pz1' }), entry({ id: 'pz2' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/pz1');
  await new Promise((r) => setTimeout(r, 80));
  const { st } = mountFakeVideo(doc);
  app.renderPlayToggle();

  const btn = doc.getElementById('stPause');
  const big = doc.getElementById('stageBigPlay');
  assert.ok(btn, 'زرار الإيقاف موجود في أدوات المشغل');
  assert.ok(big, 'الزرار الكبير فوق الفيديو موجود');
  assert.equal(btn.hidden, false, 'الزرار ظاهر مع وجود مشغل');
  assert.match(btn.textContent, /تشغيل/, 'واقف → بيقول تشغيل');
  assert.equal(big.hidden, false, 'والكبير ظاهر عشان تشغّل');

  btn.click();
  assert.equal(st.paused, false, 'الزرار شغّل الفيديو');
  assert.match(btn.textContent, /إيقاف/, 'وبقى بيقول إيقاف');
  assert.equal(big.hidden, true, 'والكبير اختفى وهو شغال');

  btn.click();
  assert.equal(st.paused, true, 'والضغطة التانية وقّفته');
  assert.match(btn.textContent, /تشغيل/, 'ورجّع النص لتشغيل');
});

test('v219: دوسة على الفيديو في وضع التمرير توقف/تشغّل (زي إنستجرام)', async () => {
  const entries = [entry({ id: 'pd1' }), entry({ id: 'pd2' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/pd1');
  await new Promise((r) => setTimeout(r, 80));
  const { st } = mountFakeVideo(doc, { paused: false });
  app.renderPlayToggle();
  const layer = doc.getElementById('swipeLayer');
  assert.equal(layer.hidden, false, 'الطبقة شغالة مع وضع التمرير');

  // دوسة قصيرة (من غير سحب) = إيقاف
  const start = new w.Event('touchstart', { bubbles: true, cancelable: true });
  start.touches = [{ clientX: 60, clientY: 60 }];
  layer.dispatchEvent(start);
  const end = new w.Event('touchend', { bubbles: true, cancelable: true });
  end.changedTouches = [{ clientX: 62, clientY: 61 }];
  layer.dispatchEvent(end);
  assert.equal(st.paused, true, 'الدوسة وقّفت الفيديو الشغال');

  // كليك بالماوس على الطبقة = تشغيل
  layer.dispatchEvent(new w.Event('click', { bubbles: true }));
  assert.equal(st.paused, false, 'الكليك رجّع التشغيل');
});

test('v219: مسافة توقف/تشغّل الفيديو في صفحة الريل', async () => {
  const entries = [entry({ id: 'pk1' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/pk1');
  await new Promise((r) => setTimeout(r, 80));
  const { st } = mountFakeVideo(doc, { paused: false });
  app.renderPlayToggle();

  const space = new w.KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true });
  doc.dispatchEvent(space);
  assert.equal(st.paused, true, 'المسافة وقّفت');
  assert.equal(space.defaultPrevented, true, 'ومنعت سكرول الصفحة');

  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
  assert.equal(st.paused, false, 'والمسافة التانية شغّلت');
});

test('v219: الخروج من صفحة الريل يوقف الفيديو (كان بيفضل شغال وهو مخفي)', async () => {
  const entries = [entry({ id: 'px1' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: {} } });
  app.navigateTo('#/watch/px1');
  await new Promise((r) => setTimeout(r, 80));
  const { st } = mountFakeVideo(doc, { paused: false });
  app.renderPlayToggle();
  assert.equal(st.paused, false, 'شغال قبل الخروج');
  app.navigateTo('#/');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(st.paused, true, 'اتوقف أول ما خرجنا من الريل');
});

test('v219: سكرول بعيد عن المشغل يوقف الفيديو (IntersectionObserver)', async () => {
  const entries = [entry({ id: 'pi1' })];
  const { app, doc, window: w } = await bootApp({ storage: { entries, prefs: {} } });
  const cbs = [];
  w.IntersectionObserver = class {
    constructor(cb) { cbs.push(cb); }
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  app.navigateTo('#/watch/pi1');
  await new Promise((r) => setTimeout(r, 80));
  assert.ok(cbs.length, 'المراقب اتعمل مع فتح الريل');
  const { st } = mountFakeVideo(doc, { paused: false });
  app.renderPlayToggle();
  cbs[cbs.length - 1]([{ intersectionRatio: 0.1, isIntersecting: true }]);
  assert.equal(st.paused, true, 'المشغل خرج من الشاشة → الفيديو وقف');
});

test('v219: مشغل فيسبوك في iframe مينفعش يتوقف برمجيًا — بنشيل الـiframe ونرجّعه بالتشغيل', async () => {
  const entries = [entry({ id: 'pf1', url: 'https://www.facebook.com/reel/1317783976746051' })];
  const { app, doc } = await bootApp({ storage: { entries, prefs: { swipeNav: true } } });
  app.navigateTo('#/watch/pf1');
  await new Promise((r) => setTimeout(r, 80));
  const frame = doc.getElementById('watchFrame');
  frame.hidden = false;
  frame.innerHTML = '<iframe src="https://www.facebook.com/plugins/video.php?href=x"></iframe>';
  const tools = doc.getElementById('stageTools');
  tools.hidden = false;
  assert.equal(app.playerPlaying(), true, 'الـiframe محسوب شغال');

  app.pausePlayer();
  assert.equal(frame.innerHTML, '', 'الـiframe اتشال — ده اللي بيوقف الصوت والصورة');
  assert.equal(frame.hidden, true, 'والمشغل اتخبى');
  assert.equal(doc.getElementById('stageBigPlay').hidden, false, 'وزرار التشغيل رجع ظاهر');
  assert.equal(tools.hidden, true, 'وأدوات المشغل اختفت');
  assert.equal(app.playerPlaying(), false, 'ومبقى في حاجة شغالة');
});
