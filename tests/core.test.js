const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../core.js');

test('normalizeUrl: ينضف بارامترات التتبع ويحتفظ بمعرف الريل', () => {
  const r = F.normalizeUrl(
    'https://www.facebook.com/reel/1863947697952668/?s=copy&fbclid=IwAR123&mibextid=abc&__tn__=%2CO'
  );
  assert.equal(r.ok, true);
  assert.equal(r.isFacebook, true);
  assert.equal(r.kind, 'reel');
  assert.equal(r.id, '1863947697952668');
  assert.equal(r.url, 'https://www.facebook.com/reel/1863947697952668');
});

test('normalizeUrl: بيضيف https ويوحّد الدومين', () => {
  assert.equal(F.normalizeUrl('facebook.com/reel/123').url, 'https://www.facebook.com/reel/123');
  assert.equal(F.normalizeUrl('m.facebook.com/reel/123/').url, 'https://www.facebook.com/reel/123');
  assert.equal(F.normalizeUrl('https://web.facebook.com/watch/?v=555&ref=sharing').url, 'https://www.facebook.com/watch?v=555');
});

test('normalizeUrl: fb.watch بيفضل زي ما هو', () => {
  const r = F.normalizeUrl('https://fb.watch/abcDEF123/');
  assert.equal(r.ok, true);
  assert.equal(r.note, 'short-link');
  assert.equal(r.url, 'https://fb.watch/abcDEF123');
});

test('normalizeUrl: بياخد الرابط من وسط كلام متلصق', () => {
  const r = F.normalizeUrl('شوف الريل ده https://www.facebook.com/reel/999/ جامد');
  assert.equal(r.id, '999');
});

test('normalizeUrl: روابط غير فيسبوك بتتحفظ زي ما هي', () => {
  const r = F.normalizeUrl('https://example.com/video/1');
  assert.equal(r.ok, true);
  assert.equal(r.isFacebook, false);
  assert.equal(r.kind, 'other');
});

test('normalizeUrl: المدخلات الغلط بترجع ok=false', () => {
  assert.equal(F.normalizeUrl('').ok, false);
  assert.equal(F.normalizeUrl('   ').ok, false);
  assert.equal(F.normalizeUrl('كلام عادي بدون لينك').ok, false);
});

test('cleanFbTitle: بيشيل عدادات المشاهدات ويسيب النص المفيد', () => {
  const t = F.cleanFbTitle(
    '344K views · 3.2K reactions | There is a lot of ground to cover when building a Moon Base. | NASA - National Aeronautics and Space Administration'
  );
  assert.match(t, /Moon Base/);
  assert.doesNotMatch(t, /344K views/);
});

test('parseTags: فاصلة عربي/إنجليزي، تكرار، وهاشتاج', () => {
  assert.deepEqual(F.parseTags('برمجة، تصميم, #برمجة\nفضاء'), ['برمجة', 'تصميم', 'فضاء']);
  assert.deepEqual(F.parseTags('   '), []);
  assert.deepEqual(F.parseTags(['a', 'A', 'b']), ['a', 'b']);
});

test('filterAdvanced: بحث عربي متسامح مع الهمزات والتاء المربوطة', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'أحمد بيسوق', comment: '', tags: ['قيادة'], createdAt: '2026-01-02' },
    { id: '2', url: 'https://x/2', title: 'وصفة كيكة', comment: 'سهلة', tags: ['طبخ'], createdAt: '2026-01-01' }
  ];
  assert.equal(F.filterAdvanced(entries, { text: 'احمد' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { text: 'كيكه' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { tags: ['طبخ'] }).length, 1);
  assert.equal(F.filterAdvanced(entries, { tags: ['قيادة', 'طبخ'] }).length, 2);
  assert.equal(F.filterAdvanced(entries, { text: 'مفيش' }).length, 0);
});

test('filterAdvanced: المفضلة بس + اللي اتشاف', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'a', tags: [], fav: true, watched: true, createdAt: '2026-01-02' },
    { id: '2', url: 'https://x/2', title: 'b', tags: [], fav: false, createdAt: '2026-01-01' }
  ];
  assert.equal(F.filterAdvanced(entries, { onlyFav: true }).length, 1);
  assert.equal(F.filterAdvanced(entries, { watched: 'yes' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { watched: 'no' }).length, 1);
});

test('sortAdvanced: الأحدث/الأقدم/العنوان', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'ب', tags: [], createdAt: '2026-01-02T00:00:00Z' },
    { id: '2', url: 'https://x/2', title: 'أ', tags: [], createdAt: '2026-01-03T00:00:00Z' }
  ];
  assert.equal(F.sortAdvanced(entries, 'new')[0].id, '2');
  assert.equal(F.sortAdvanced(entries, 'old')[0].id, '1');
  assert.equal(F.sortAdvanced(entries, 'title')[0].title, 'أ');
});

test('makeEntry + mergeEntries: منع التكرار بنفس الرابط', () => {
  const e = F.makeEntry({ url: 'https://www.facebook.com/reel/1/', comment: 'تعليق', tags: 'a، b' });
  assert.equal(e.url, 'https://www.facebook.com/reel/1');
  assert.equal(e.titleTyped, false);
  assert.match(e.title, /ريل/);

  const merged = F.mergeEntries([e], [
    { url: 'https://www.facebook.com/reel/1?fbclid=zzz' },
    { url: 'https://www.facebook.com/reel/2' },
    { url: 'مش رابط' }
  ]);
  assert.equal(merged.added, 1);
  assert.equal(merged.skipped, 2);
  assert.equal(merged.entries.length, 2);
});

test('embedUrl: مشغل فيسبوك للريل، وفاضي لغير الفيديو', () => {
  const url = F.embedUrl({ url: 'https://www.facebook.com/reel/1863947697952668/' });
  assert.match(url, /^https:\/\/www\.facebook\.com\/plugins\/video\.php\?/);
  const params = new URL(url).searchParams;
  assert.equal(params.get('href'), 'https://www.facebook.com/reel/1863947697952668');
  assert.equal(params.get('show_text'), 'false');
  assert.equal(params.get('autoplay'), 'true');
  assert.equal(F.embedUrl({ url: 'https://example.com/v' }), '');
});

test('fbEmbedTarget: كل أشكال روابط فيسبوك بتبقى رابط مشغل أصلي', () => {
  // أشكال فيها معرّف رقمي: بنبني منها رابط أصلي على طول
  const reel = F.fbEmbedTarget('https://m.facebook.com/reel/1863947697952668/?s=copy&fbclid=zz');
  assert.equal(reel.ok, true);
  assert.equal(reel.needsResolve, false);
  assert.equal(reel.href, 'https://www.facebook.com/reel/1863947697952668');

  const watch = F.fbEmbedTarget('https://www.facebook.com/watch/?v=1863947697952668');
  assert.equal(watch.href, 'https://www.facebook.com/watch/?v=1863947697952668');
  assert.equal(watch.needsResolve, false);

  const videos = F.fbEmbedTarget('https://web.facebook.com/somepage/videos/1234567890/');
  assert.equal(videos.href, 'https://www.facebook.com/watch/?v=1234567890');
  assert.equal(videos.needsResolve, false);

  const bareV = F.fbEmbedTarget('https://www.facebook.com/?v=1234567890');
  assert.equal(bareV.href, 'https://www.facebook.com/watch/?v=1234567890');

  // روابط المشاركة/المختصرة: معرّف مش رقمي → لازم تتحول لرابط أصلي الأول
  ['https://www.facebook.com/share/r/1AbCdEfGhIjK/', 'https://www.facebook.com/share/v/1AbCdEfGhIjK/', 'https://fb.watch/abcdEFG123/', 'https://fb.me/abcdEFG123'].forEach((u) => {
    const t = F.fbEmbedTarget(u);
    assert.equal(t.ok, true, u);
    assert.equal(t.needsResolve, true, u);
    assert.equal(t.href, '', u);
  });

  // مش فيديو خالص
  assert.equal(F.fbEmbedTarget('https://www.facebook.com/photo?fbid=1').ok, false);
  assert.equal(F.fbEmbedTarget('https://example.com/reel/1').ok, false);
});

test('embedUrl: رابط المشاركة مبيتبنيش غير بعد ما يتحول، والرابط الأصلي بيتبني صح', () => {
  // من غير تحويل: مفيش رابط مشغل خالص (بدل ما نبعت رابط المشغل بيرفضه ويقول «غير متوفر»)
  assert.equal(F.embedUrl({ url: 'https://www.facebook.com/share/r/1AbCdEfGhIjK/' }), '');
  assert.equal(F.embedUrl({ url: 'https://fb.watch/abcdEFG123/' }), '');

  // بعد التحويل: المشغل بياخد الرابط الأصلي
  const fixed = F.embedUrl({ url: 'https://www.facebook.com/share/r/1AbCdEfGhIjK/' }, { href: 'https://www.facebook.com/reel/1863947697952668' });
  const params = new URL(fixed).searchParams;
  assert.equal(params.get('href'), 'https://www.facebook.com/reel/1863947697952668');

  // watch?v= بيفضل زي ما هو، والمقاسات مبتنزلش تحت 220 (حد فيسبوك)
  const small = new URL(F.embedUrl({ url: 'https://www.facebook.com/watch/?v=1234567890' }, { width: 200, height: 120, autoplay: false })).searchParams;
  assert.equal(small.get('href'), 'https://www.facebook.com/watch/?v=1234567890');
  assert.equal(small.get('width'), '220');
  assert.equal(small.get('height'), '220');
  assert.equal(small.get('autoplay'), 'false');
});

test('isPortrait: الريل طولي والفيديو أفقي', () => {
  assert.equal(F.isPortrait({ url: 'https://www.facebook.com/reel/1/' }), true);
  assert.equal(F.isPortrait({ url: 'https://www.facebook.com/watch/?v=5' }), false);
});

test('toMarkdown و toLinkList', () => {
  const entries = [
    { url: 'https://www.facebook.com/reel/2', title: 'ريل 2', comment: 'ملاحظة', tags: ['تاج'], createdAt: '2026-01-02T00:00:00Z' }
  ];
  const md = F.toMarkdown(entries);
  assert.match(md, /# أرشيف ريلز/);
  assert.match(md, /الرابط: https:\/\/www\.facebook\.com\/reel\/2/);
  assert.equal(F.toLinkList(entries), 'https://www.facebook.com/reel/2');
});

test('tagCounts: بيرتب التاجات حسب التكرار', () => {
  const counts = F.tagCounts([
    { tags: ['a', 'b'] },
    { tags: ['a'] }
  ]);
  assert.equal(counts[0].tag, 'a');
  assert.equal(counts[0].count, 2);
});

test('parseMetaTags: بيطلع og tags ويفك الـentities', () => {
  const html = `<html><head>
    <meta property="og:title" content="عنوان &amp; حاجة">
    <meta property="og:image" content="https://scontent.xx.fbcdn.net/a.jpg?x=1&amp;y=2">
    <meta name="og:description" content="وصف&#39; بكلمة">
    <meta property="og:image:secure_url" content="https://secure/x.jpg">
  </head></html>`;
  const og = F.parseMetaTags(html);
  assert.equal(og.title, 'عنوان & حاجة');
  assert.equal(og.image, 'https://secure/x.jpg');
  assert.match(og.desc, /وصف/);
});

test('parseMetaTags: بيرجع فاضي لو مفيش og', () => {
  assert.deepEqual(F.parseMetaTags('<html><body>hi</body></html>'), { title: '', desc: '', image: '' });
  assert.deepEqual(F.parseMetaTags(null), { title: '', desc: '', image: '' });
});

test('migrateState + addComment + removeComment', () => {
  const s = F.migrateState({
    entries: [{ id: 'a', url: 'https://www.facebook.com/reel/1/', comment: 'قديم', createdAt: '2026-01-01T00:00:00Z' }],
    prefs: { sort: 'old' }
  });
  assert.equal(s.entries[0].comments.length, 1);
  assert.equal(s.entries[0].comments[0].text, 'قديم');
  assert.equal(s.prefs.sort, 'old');
  const entry = s.entries[0];
  const c = F.addComment(entry, 'تعليق تاني', '2026-02-02T00:00:00Z');
  assert.ok(c && c.id);
  assert.equal(entry.comments.length, 2);
  assert.equal(F.removeComment(entry, c.id), true);
  assert.equal(entry.comments.length, 1);
  assert.equal(F.removeComment(entry, 'nope'), false);
  assert.equal(F.addComment(entry, '   '), null);
});

test('parseRoute + stepId', () => {
  assert.deepEqual(F.parseRoute('#/'), { view: 'grid', id: '' });
  assert.deepEqual(F.parseRoute('#/watch/abc123'), { view: 'watch', id: 'abc123' });
  assert.deepEqual(F.parseRoute(''), { view: 'grid', id: '' });
  const ids = ['a', 'b', 'c'];
  assert.equal(F.stepId(ids, 'a', 1), 'b');
  assert.equal(F.stepId(ids, 'c', 1), 'c');
  assert.equal(F.stepId(ids, 'a', -1), 'a');
  assert.equal(F.stepId(ids, 'x', 1), 'a');
  assert.equal(F.stepId([], 'a', 1), '');
});

test('parseBulkLines: حالة كل سطر', () => {
  const rows = F.parseBulkLines('https://www.facebook.com/reel/1/?fbclid=z\n\nكلام\nhttps://fb.watch/x1/');
  assert.equal(rows.length, 3);
  assert.equal(rows[0].ok, true);
  assert.equal(rows[0].url, 'https://www.facebook.com/reel/1');
  assert.equal(rows[1].ok, false);
  assert.equal(rows[2].ok, true);
  assert.equal(rows[2].url, 'https://fb.watch/x1');
});

test('البحث بيشمل كل التعليقات', () => {
  const entry = F.migrateEntry({ id: 'a', url: 'https://x/1', title: 't', comments: [{ id: 'c1', text: 'كلام مهم' }, { id: 'c2', text: 'حاجة تانية' }], tags: [], createdAt: '2026-01-01' });
  assert.equal(F.filterAdvanced([entry], { text: 'تانيه' }).length, 1);
  assert.equal(F.filterAdvanced([entry], { text: 'مهم' }).length, 1);
});

test('ألوان التاجات: ثابتة تلقائيًا وقابلة للتخصيص', () => {
  const a = F.autoTagColor('فضاء');
  const b = F.autoTagColor('فضاء');
  assert.equal(a, b);
  assert.ok(F.TAG_PALETTE.includes(a));
  const meta = F.withTagMeta({}, 'فضاء', { color: '#123456', pinned: true });
  assert.equal(F.tagColor(meta, 'فضاء'), '#123456');
  assert.equal(F.tagColor({}, 'تاج جديد'), F.autoTagColor('تاج جديد'));
});

test('tagList: التثبيت الأول ثم العدد', () => {
  const entries = [{ tags: ['أ', 'ب'] }, { tags: ['أ'] }, { tags: ['ج'] }];
  const meta = F.withTagMeta({}, 'ج', { pinned: true });
  const list = F.tagList(entries, meta);
  assert.equal(list[0].tag, 'ج');
  assert.equal(list[0].pinned, true);
  assert.equal(list[1].tag, 'أ');
  assert.equal(list[1].count, 2);
  assert.ok(list[1].color);
});

test('renameTag: بيغيّر الاسم في كل الريلز وينقل الإعدادات', () => {
  const entries = [{ tags: ['فضاء', 'علوم'] }, { tags: ['فضاء'] }];
  const meta = F.withTagMeta({}, 'فضاء', { color: '#abcdef' });
  const res = F.renameTag(entries, meta, 'فضاء', 'سما');
  assert.equal(res.changed, true);
  assert.deepEqual(res.entries[0].tags, ['سما', 'علوم']);
  assert.deepEqual(res.entries[1].tags, ['سما']);
  assert.equal(res.meta[F.tagKey('سما')].color, '#abcdef');
  assert.equal(res.meta[F.tagKey('فضاء')], undefined);
});

test('deleteTag + untaggedCount + statsFor', () => {
  const entries = [{ tags: ['أ'], comments: [{ id: '1', text: 'x' }], fav: true }, { tags: [] }];
  const res = F.deleteTag(entries, F.withTagMeta({}, 'أ', { color: '#111' }), 'أ');
  assert.deepEqual(res.entries[0].tags, []);
  assert.equal(res.meta[F.tagKey('أ')], undefined);
  assert.equal(res.entries.filter((e) => !(e.tags || []).length).length, 2);
  const s = F.statsFor(entries, 1);
  assert.equal(s.entries, 2);
  assert.equal(s.tags, 1);
  assert.equal(s.comments, 1);
  assert.equal(s.fav, 1);
  assert.equal(s.untagged, 1);
  assert.equal(s.withPoster, 1);
});

test('parseSearch: بارامترات tag:/is:fav/has:cover/after:/sort:', () => {
  const q = F.parseSearch('كيك tag:طبخ|حلويات is:fav has:cover after:2026-12-01 sort:comments');
  assert.equal(q.text, 'كيك');
  assert.deepEqual(q.tags, ['طبخ', 'حلويات']);
  assert.equal(q.fav, true);
  assert.equal(q.cover, 'yes');
  assert.equal(q.after, '2026-12-01');
  assert.equal(q.sort, 'comments');
  assert.equal(F.parseSearch('كلام عادي').text, 'كلام عادي');
});

test('filterAdvanced: AND/OR + غلاف + تواريخ', () => {
  const entries = [
    { id: '1', title: 'أ', tags: ['س', 'ص'], createdAt: '2026-12-10T00:00:00Z', fav: true, comments: [] },
    { id: '2', title: 'ب', tags: ['س'], createdAt: '2026-12-15T00:00:00Z', fav: false, comments: [] }
  ];
  const posterIds = new Set(['1']);
  assert.equal(F.filterAdvanced(entries, { tags: ['س'], tagMode: 'or' }).length, 2);
  assert.equal(F.filterAdvanced(entries, { tags: ['س', 'ص'], tagMode: 'and' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { cover: 'yes', posterIds }).length, 1);
  assert.equal(F.filterAdvanced(entries, { cover: 'no', posterIds }).length, 1);
  assert.equal(F.filterAdvanced(entries, { after: '2026-12-12' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { before: '2026-12-11' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { onlyFav: true }).length, 1);
});

test('paginate + pageRange', () => {
  const list = Array.from({ length: 50 }, (_, i) => ({ id: String(i) }));
  const p2 = F.paginate(list, 2, 12);
  assert.equal(p2.page, 2);
  assert.equal(p2.pages, 5);
  assert.equal(p2.from, 13);
  assert.equal(p2.to, 24);
  assert.equal(p2.items.length, 12);
  assert.equal(F.paginate(list, 99, 12).page, 5);
  assert.equal(F.paginate([], 1, 12).pages, 1);
  assert.deepEqual(F.pageRange(5, 12), [1, '…', 4, 5, 6, '…', 12]);
  assert.deepEqual(F.pageRange(2, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(F.pageRange(1, 12), [1, 2, '…', 12]);
});

test('highlight: تظليل آمن', () => {
  assert.equal(F.highlight('وصفة كيك سريعة', 'كيك'), 'وصفة <mark>كيك</mark> سريعة');
  assert.equal(F.highlight('<b>كيك</b>', 'كيك'), '&lt;b&gt;<mark>كيك</mark>&lt;/b&gt;');
  assert.equal(F.highlight('مفيش', ''), 'مفيش');
  assert.equal(F.highlight('احمد', 'أحمد'), '<mark>احمد</mark>');
});

test('يوتيوب: تطبيع كل أشكال الروابط', () => {
  const a = F.normalizeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s');
  assert.equal(a.source, 'youtube');
  assert.equal(a.id, 'dQw4w9WgXcQ');
  assert.equal(a.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(F.normalizeUrl('https://youtu.be/dQw4w9WgXcQ?si=abc').id, 'dQw4w9WgXcQ');
  assert.equal(F.normalizeUrl('https://www.youtube.com/shorts/abc123XYZ').kind, 'shorts');
  assert.equal(F.normalizeUrl('https://www.youtube.com/embed/abc123XYZ').id, 'abc123XYZ');
  assert.equal(F.normalizeUrl('https://m.youtube.com/live/abc123XYZ').kind, 'live');
  assert.equal(F.normalizeUrl('https://www.youtube.com/').ok, false);
});

test('يوتيوب: مصغرة + مشغل + مصدر', () => {
  assert.equal(F.ytThumb('abc'), 'https://i.ytimg.com/vi/abc/maxresdefault.jpg');
  assert.equal(F.ytThumb('abc', 'hqdefault'), 'https://i.ytimg.com/vi/abc/hqdefault.jpg');
  const entry = { url: 'https://youtu.be/abc123XYZ' };
  assert.match(F.embedUrl(entry), /youtube-nocookie\.com\/embed\/abc123XYZ/);
  assert.match(F.embedUrl(entry), /enablejsapi=1/);
  assert.equal(F.sourceOf(entry), 'youtube');
  assert.equal(F.sourceOf({ url: 'https://www.facebook.com/reel/123/' }), 'facebook');
  assert.equal(F.sourceOf({ url: 'https://example.com/x' }), 'other');
  assert.equal(F.isPortrait({ url: 'https://www.youtube.com/shorts/abc123XYZ' }), true);
  assert.equal(F.isPortrait({ url: 'https://www.youtube.com/watch?v=abc123XYZ' }), false);
});

test('فلتر المصدر: source:youtube / facebook / reels', () => {
  const entries = [
    { id: '1', url: 'https://www.youtube.com/watch?v=abc123XYZ', tags: [], comments: [] },
    { id: '2', url: 'https://www.facebook.com/reel/123/', tags: [], comments: [] },
    { id: '3', url: 'https://www.facebook.com/watch/?v=999', tags: [], comments: [] }
  ];
  assert.equal(F.parseSearch('source:youtube').source, 'youtube');
  assert.equal(F.filterAdvanced(entries, { source: 'youtube' }).length, 1);
  assert.equal(F.filterAdvanced(entries, { source: 'facebook' }).length, 2);
  assert.equal(F.filterAdvanced(entries, { source: 'reels' }).length, 1);
});

test('avatarFor: حروف أولى عربية + لون ثابت لنفس الاسم', () => {
  const a = F.avatarFor('محمود جلال');
  assert.equal(a.initials, 'مج');
  assert.match(a.color, /^#[0-9a-f]{6}$/i);
  assert.deepEqual(F.avatarFor('محمود جلال'), a);
  assert.equal(F.avatarFor('شسي').initials, 'ش');
  assert.notEqual(F.avatarFor('سارة').initials, a.initials);
  assert.equal(F.avatarFor('').initials, '؟');
});

test('relativeTime: دلوقتي / دقايق / ساعات / امبارح / أيام / تاريخ', () => {
  const now = '2026-12-19T12:00:00.000Z';
  assert.equal(F.relativeTime('2026-12-19T11:59:40.000Z', now), 'دلوقتي');
  assert.equal(F.relativeTime('2026-12-19T11:30:00.000Z', now), 'من 30 دقيقة');
  assert.equal(F.relativeTime('2026-12-19T08:00:00.000Z', now), 'من 4 ساعات');
  assert.equal(F.relativeTime('2026-12-18T09:00:00.000Z', now), 'امبارح');
  assert.equal(F.relativeTime('2026-12-16T12:00:00.000Z', now), 'من 3 أيام');
  assert.equal(F.relativeTime('2026-12-17T12:00:00.000Z', now), 'من يومين');
  assert.equal(F.relativeTime('2026-12-19T10:00:00.000Z', now), 'من ساعتين');
  assert.match(F.relativeTime('2026-11-01T12:00:00.000Z', now), /2026|نوفمبر/);
});

test('addComment: بيحفظ اسم صاحب التعليق', () => {
  const entry = { comments: [] };
  const c = F.addComment(entry, 'تعليق', '2026-12-19T12:00:00.000Z', 'محمود');
  assert.equal(c.author, 'محمود');
  assert.equal(entry.comments.length, 1);
  const d = F.addComment(entry, 'بدون اسم');
  assert.equal(d.author, '');
  assert.equal(F.removeComment(entry, c.id), true);
  assert.equal(entry.comments.length, 1);
});

/* ===== v84: البحث داخل المقالات والموارد ===== */
test('entryHaystack: بيشمل نص المقالة والموارد', () => {
  const entry = {
    id: 'a', url: 'https://www.facebook.com/reel/1', title: 'ريل فضاء', tags: [], comments: [],
    article: { markdown: '## مركبات القمر\nشرح طويل عن الهبوط على سطح القمر' },
    resources: [{ id: 'r1', kind: 'code', title: 'كود الحساب', code: 'function rocketSpeed() {}' }]
  };
  assert.equal(F.filterAdvanced([entry], { text: 'الهبوط' }).length, 1);
  assert.equal(F.filterAdvanced([entry], { text: 'rocketSpeed' }).length, 1);
  assert.equal(F.matchSource(entry, 'الهبوط'), 'article');
  assert.equal(F.matchSource(entry, 'rocketSpeed'), 'resource');
  assert.equal(F.matchSource(entry, 'فضاء'), '');
  assert.equal(F.matchSource(entry, 'كلمة مش موجودة'), '');
});

test('countWords: بيعدي الأكواد والعناوين', () => {
  assert.equal(F.countWords('## عنوان\n\nكلمة تانية'), 3);
  assert.equal(F.countWords(''), 0);
});

/* ===== v84: فصل المقالات عن localStorage ===== */
test('splitArticles + attachArticles: مفيش ضياع للمقالات وقت الترحيل', () => {
  const legacy = {
    entries: [
      { id: '1', url: 'https://x/1', title: 'a', tags: [], comments: [], article: { markdown: '# عنوان\n' + 'نص طويل بيتكرر. '.repeat(300), updatedAt: 5 } },
      { id: '2', url: 'https://x/2', title: 'b', tags: [], comments: [] }
    ],
    prefs: { theme: 'dark' }
  };
  const split = F.splitArticles(legacy);
  // نصوص المقالات طلعت من الحالة اللي بتتحفظ
  assert.equal(split.state.entries[0].article.markdown, undefined);
  assert.equal(split.state.entries[0].article.stored, true);
  assert.equal(split.state.entries[1].article, undefined);
  assert.equal(split.articles.length, 1);
  assert.equal(split.articles[0].id, '1');
  assert.match(split.articles[0].article.markdown, /^# عنوان\nنص طويل/);
  // الحجم قل
  assert.ok(JSON.stringify(split.state).length < JSON.stringify(legacy).length);
  // وبعد التحميل من IDB رجع زي ما كان
  F.attachArticles(split.state, split.articles);
  assert.equal(split.state.entries[0].article.markdown, split.articles[0].article.markdown);
  assert.match(split.state.entries[0].article.markdown, /^# عنوان/);
  assert.equal(split.state.prefs.theme, 'dark');
});

test('attachArticles: بيعلم المقالة اللي سجلها مش موجود', () => {
  const st = { entries: [{ id: '1', url: 'https://x/1', article: { stored: true } }] };
  F.attachArticles(st, []);
  assert.equal(st.entries[0].article.missing, true);
});

/* ===== v84: النسخة الاحتياطية الشاملة ===== */
test('buildBackup + readBackup: الفولدرات والأقسام والإعدادات والمقالات بترجع كاملة', () => {
  const state = {
    entries: [
      { id: '1', url: 'https://x/1', title: 'a', tags: ['طبخ'], comments: [], folderId: 'f1', sectionId: 's1', article: { markdown: 'نص المقالة', updatedAt: 9 } }
    ],
    tagMeta: { [F.tagKey('طبخ')]: { color: '#123456' } },
    folders: [{ id: 'f1', name: 'وصفات' }],
    sections: [{ id: 's1', name: 'سريع' }],
    prefs: { theme: 'dark', sort: 'old', view: 'list', onlyFav: true },
    meta: { lastBackupAt: '2026-12-01T00:00:00.000Z' },
    trash: [{ entry: { id: 'z', url: 'https://x/z' }, deletedAt: '2026-12-02T00:00:00.000Z', index: 0 }]
  };
  const backup = F.buildBackup(state, { posters: { 1: 'data:image/png;base64,AA' } });
  const json = JSON.stringify(backup);
  assert.ok(!json.includes('نص المقالة') || backup.articles['1'].markdown === 'نص المقالة');
  const back = F.readBackup(JSON.parse(json));
  assert.equal(back.ok, true);
  assert.equal(back.entries.length, 1);
  assert.equal(back.entries[0].folderId, 'f1');
  assert.equal(back.folders[0].name, 'وصفات');
  assert.equal(back.sections[0].name, 'سريع');
  assert.equal(back.prefs.theme, 'dark');
  assert.equal(back.prefs.sort, 'old');
  assert.equal(back.meta.lastBackupAt, '2026-12-01T00:00:00.000Z');
  assert.equal(back.trash.length, 1);
  assert.equal(back.articles['1'].markdown, 'نص المقالة');
  assert.equal(back.posters['1'], 'data:image/png;base64,AA');
  assert.equal(back.tagMeta[F.tagKey('طبخ')].color, '#123456');
});

test('readBackup: بيقبل نسخة قديمة (مصفوفة ريلز)', () => {
  const old = [{ url: 'https://www.facebook.com/reel/1', title: 'x', tags: ['a'], createdAt: '2026-01-01' }];
  const back = F.readBackup(old);
  assert.equal(back.ok, true);
  assert.equal(back.entries.length, 1);
  assert.equal(back.folders.length, 0);
  assert.equal(F.readBackup({}).ok, false);
  assert.equal(F.readBackup(null).ok, false);
});

test('backupStatus: التذكير بعد ٧ أيام + التأجيل', () => {
  const now = '2026-12-19T12:00:00.000Z';
  assert.equal(F.backupStatus({}, now).due, true);
  assert.equal(F.backupStatus({ lastBackupAt: '2026-12-18T12:00:00.000Z' }, now).due, false);
  assert.equal(F.backupStatus({ lastBackupAt: '2026-12-01T12:00:00.000Z' }, now).days, 18);
  assert.equal(F.backupStatus({ lastBackupAt: '2026-12-01T12:00:00.000Z' }, now).due, true);
  assert.equal(F.backupStatus({ lastBackupAt: '2026-12-01T12:00:00.000Z', backupSnoozeUntil: '2026-12-25T00:00:00.000Z' }, now).due, false);
});

/* ===== v84: السلة ===== */
test('السلة: حذف بيروح للسلة والاسترجاع بيرجّعه لمكانه', () => {
  const state = {
    entries: [
      { id: '1', url: 'https://x/1', title: 'a' },
      { id: '2', url: 'https://x/2', title: 'b' },
      { id: '3', url: 'https://x/3', title: 'c' }
    ]
  };
  const moved = F.moveToTrash(state, '2', '2026-12-19T00:00:00.000Z');
  assert.equal(moved.id, '2');
  assert.deepEqual(state.entries.map((e) => e.id), ['1', '3']);
  assert.equal(F.trashCount(state), 1);
  const back = F.restoreFromTrash(state, '2');
  assert.equal(back.id, '2');
  assert.deepEqual(state.entries.map((e) => e.id), ['1', '2', '3']);
  assert.equal(F.trashCount(state), 0);
  assert.equal(F.restoreFromTrash(state, '2'), null);
});

test('السلة: التمسح التلقائي بعد ٣٠ يوم', () => {
  const state = {
    entries: [],
    trash: [
      { entry: { id: 'old' }, deletedAt: '2026-11-01T00:00:00.000Z' },
      { entry: { id: 'new' }, deletedAt: '2026-12-18T00:00:00.000Z' }
    ]
  };
  const gone = F.purgeTrash(state, 30, '2026-12-19T00:00:00.000Z');
  assert.equal(gone.length, 1);
  assert.equal(state.trash.length, 1);
  assert.equal(state.trash[0].entry.id, 'new');
});

/* ===== v84: تعديل بالجملة + طابور المشاهدة ===== */
test('bulkTag + bulkFav: بيشتغلوا على المحدد بس ويرجّعوا عدد اللي اتغير', () => {
  const entries = [
    { id: '1', url: 'https://x/1', tags: ['قديم'] },
    { id: '2', url: 'https://x/2', tags: [] },
    { id: '3', url: 'https://x/3', tags: [] }
  ];
  assert.equal(F.bulkTag(entries, ['1', '2'], 'جديد، طبخ', '2026-12-19T00:00:00.000Z'), 2);
  assert.deepEqual(entries[0].tags, ['قديم', 'جديد', 'طبخ']);
  assert.deepEqual(entries[1].tags, ['جديد', 'طبخ']);
  assert.deepEqual(entries[2].tags, []);
  // نفس التاج تاني مش بيتكرر
  assert.equal(F.bulkTag(entries, ['1'], 'جديد'), 0);
  assert.equal(F.bulkFav(entries, ['2', '3'], true), 2);
  assert.equal(entries[1].fav, true);
  assert.equal(F.bulkFav(entries, ['2'], true), 0);
});

test('طابور المشاهدة: أول واحد لسه ما اتشافش', () => {
  const entries = [
    { id: '1', url: 'https://x/1', createdAt: '2026-01-01', watched: true },
    { id: '2', url: 'https://x/2', createdAt: '2026-01-03' },
    { id: '3', url: 'https://x/3', createdAt: '2026-01-02' }
  ];
  assert.equal(F.watchStats(entries).watched, 1);
  assert.equal(F.watchStats(entries).left, 2);
  assert.equal(F.nextUnwatched(entries).id, '2');
  assert.equal(F.nextUnwatched([{ id: '9', url: 'https://x/9', watched: true }]), null);
});

/* ===== v84: تاجات مقترحة + تصدير مجموعة ===== */
test('suggestTags: بيقترح من العنوان وبيفضّل تاجات الأرشيف', () => {
  const known = ['فضاء', 'تكنولوجيا'];
  const tags = F.suggestTags({ title: 'شرح مركبات القمر التابعة لناسا — فضاء وتكنولوجيا', tags: [] }, { known: known, max: 4 });
  assert.ok(tags.includes('فضاء'));
  assert.ok(tags.length <= 4);
  assert.equal(F.suggestTags({ title: 'شرح مركبات القمر', tags: ['القمر'] }).includes('القمر'), false);
  assert.deepEqual(F.suggestTags({ title: '', tags: [] }), []);
});

test('selectionBundle: ملف واحد بالمقالات والموارد والغلاف', () => {
  const state = {
    entries: [
      { id: '1', url: 'https://x/1', title: 'a', tags: ['t'], comments: [], resources: [{ id: 'r1', url: 'https://r/1' }], folderId: 'f1', article: { markdown: 'م', updatedAt: 1 } },
      { id: '2', url: 'https://x/2', title: 'b', tags: [] }
    ],
    folders: [{ id: 'f1', name: 'f' }],
    tagMeta: {}
  };
  const bundle = F.selectionBundle(state, ['1'], { posters: { 1: 'data:image/png;base64,AA', 2: 'x' } });
  assert.equal(bundle.count, 1);
  assert.equal(bundle.entries.length, 1);
  assert.equal(bundle.entries[0].resources.length, 1);
  assert.equal(bundle.articles['1'].markdown, 'م');
  assert.equal(bundle.posters['2'], undefined);
  assert.equal(bundle.folders.length, 1);
  // وبينفع يتستورد زي أي نسخة
  assert.equal(F.readBackup(bundle).ok, true);
});

test('keepInline: لو IndexedDB مش متاح، المقالة تفضل في التخزين الأساسي', () => {
  const st = { entries: [{ id: '1', url: 'https://x/1', article: { markdown: 'نص', keepInline: true, updatedAt: 1 } }] };
  const split = F.splitArticles(st);
  assert.equal(split.articles.length, 0);
  assert.equal(split.state.entries[0].article.markdown, 'نص');
});

/* ===== v86: كل اللينكات في النص، مش أول واحد ===== */
test('parseBulkLines: بياخد كل اللينكات حتى لو كذا واحد في سطر', () => {
  const rows = F.parseBulkLines('شوف ده https://fb.watch/x1 وده https://fb.watch/x2\nhttps://www.youtube.com/watch?v=abc123XYZ');
  assert.equal(rows.filter((r) => r.ok).length, 3);
  assert.deepEqual(rows.filter((r) => r.ok).map((r) => r.url), [
    'https://fb.watch/x1',
    'https://fb.watch/x2',
    'https://www.youtube.com/watch?v=abc123XYZ'
  ]);
  assert.equal(rows[0].raw, 'https://fb.watch/x1');
});

test('parseBulkLines: سطر من غير لينك بيبقى صف مرفوض، والتكرار بيتشال', () => {
  const rows = F.parseBulkLines('كلام عادي\nhttps://www.facebook.com/reel/1\nhttps://www.facebook.com/reel/1?fbclid=zz');
  assert.equal(rows[0].ok, false);
  assert.equal(rows[0].reason, 'no-link');
  assert.equal(rows.filter((r) => r.ok).length, 1);
});

test('extractUrls: بينضف علامات الترقيم ونهايات الأقواس', () => {
  const urls = F.extractUrls('(شوف https://www.facebook.com/reel/99/). وبعدين https://youtu.be/abc123،');
  assert.deepEqual(urls.map((u) => u.url), ['https://www.facebook.com/reel/99', 'https://www.youtube.com/watch?v=abc123']);
  assert.equal(urls[0].isFacebook, true);
  assert.equal(urls[1].isYouTube, true);
});

/* ===== v86: نسخ محلية دوّارة + فحص السلامة ===== */
test('snapshotDue: نسخة كل ٢٤ ساعة', () => {
  const now = '2026-12-19T12:00:00.000Z';
  assert.equal(F.snapshotDue({}, now).due, true);
  assert.equal(F.snapshotDue({ lastAutoSnapshotAt: '2026-12-19T06:00:00.000Z' }, now).due, false);
  assert.equal(F.snapshotDue({ lastAutoSnapshotAt: '2026-12-18T06:00:00.000Z' }, now).due, true);
});

test('trimSnapshots: بيسيب الأحدث بس', () => {
  const list = ['1', '2', '3', '4', '5', '6'].map((n) => ({ at: '2026-12-0' + n + 'T00:00:00.000Z' }));
  const kept = F.trimSnapshots(list, 5);
  assert.equal(kept.length, 5);
  assert.equal(kept[0].at, '2026-12-06T00:00:00.000Z');
  assert.equal(kept.some((x) => x.at === '2026-12-01T00:00:00.000Z'), false);
});

test('integrityReport: بيشم كل حالات الكسر', () => {
  const state = {
    entries: [
      { id: 'a', url: 'https://x/a', article: { stored: true } },
      { id: 'a', url: 'https://x/a' },
      { id: 'b', url: '' },
      { id: 'c', url: 'https://x/c', article: { stored: true } }
    ],
    trash: [{ entry: { id: 't1' } }]
  };
  const r = F.integrityReport(state, { articleIds: ['a', 't1', 'orphan'], posterIds: ['b', 'ghost'] });
  assert.deepEqual(r.dupes, ['a']);
  assert.deepEqual(r.noUrl, ['b']);
  assert.deepEqual(r.missingArticles, ['c']);
  assert.deepEqual(r.orphanArticles, ['orphan']);
  assert.deepEqual(r.orphanPosters, ['ghost']);
  assert.equal(r.clean, false);
  // ولما كل حاجة سليمة
  const ok = F.integrityReport({ entries: [{ id: 'a', url: 'https://x/a', article: { stored: true } }], trash: [] }, { articleIds: ['a'], posterIds: [] });
  assert.equal(ok.clean, true);
});

/* ===== v87: فلاتر المحتوى + الدومين + تاجات أب وابن ===== */
test('filterAdvanced: فلاتر المحتوى (مقالة/موارد/كود/بدون تعليق)', () => {
  const entries = [
    { id: '1', url: 'https://x/1', tags: [], comments: [], article: { markdown: 'نص' }, resources: [{ kind: 'code', domain: 'github.com' }] },
    { id: '2', url: 'https://x/2', tags: [], comments: [{ id: 'c', text: 'تعليق' }], resources: [{ kind: 'link', domain: 'figma.com' }] },
    { id: '3', url: 'https://x/3', tags: [], comments: [] }
  ];
  assert.deepEqual(F.filterAdvanced(entries, { hasArticle: true }).map((e) => e.id), ['1']);
  assert.deepEqual(F.filterAdvanced(entries, { hasResources: true }).map((e) => e.id), ['1', '2']);
  assert.deepEqual(F.filterAdvanced(entries, { hasCode: true }).map((e) => e.id), ['1']);
  assert.deepEqual(F.filterAdvanced(entries, { noComment: true }).map((e) => e.id), ['1', '3']);
  assert.deepEqual(F.filterAdvanced(entries, { resourceDomain: 'figma.com' }).map((e) => e.id), ['2']);
});

test('tags أب وابن: الفلتر بالأب بيشمل الأبناء', () => {
  const meta = {};
  meta[F.tagKey('تصميم')] = {};
  meta[F.tagKey('Figma')] = { parent: 'تصميم' };
  meta[F.tagKey('UI')] = { parent: 'Figma' };
  assert.equal(F.tagParent(meta, 'Figma'), 'تصميم');
  assert.deepEqual(F.tagDescendants(meta, 'تصميم').sort(), [F.tagKey('Figma'), F.tagKey('UI')].sort());
  const entries = [
    { id: '1', url: 'https://x/1', tags: ['Figma'] },
    { id: '2', url: 'https://x/2', tags: ['UI'] },
    { id: '3', url: 'https://x/3', tags: ['طبخ'] }
  ];
  assert.equal(F.filterAdvanced(entries, { tags: ['تصميم'], tagMeta: meta }).length, 2);
  assert.equal(F.filterAdvanced(entries, { tags: ['Figma'], tagMeta: meta }).length, 2);
  assert.equal(F.filterAdvanced(entries, { tags: ['تصميم'] }).length, 0);
});

/* ===== v87: المراجعة الأسبوعية + حزمة Markdown + ZIP ===== */
test('reviewQueue: ريلز آخر ٧ أيام واللي من غير تعليق', () => {
  const now = '2026-12-19T12:00:00.000Z';
  const entries = [
    { id: '1', url: 'https://x/1', createdAt: '2026-12-18T00:00:00.000Z', comments: [] },
    { id: '2', url: 'https://x/2', createdAt: '2026-12-17T00:00:00.000Z', comments: [{ text: 'ليه حفظته' }] },
    { id: '3', url: 'https://x/3', createdAt: '2026-11-01T00:00:00.000Z', comments: [] }
  ];
  const q = F.reviewQueue(entries, { days: 7, nowIso: now });
  assert.equal(q.total, 2);
  assert.equal(q.missingCount, 1);
  assert.deepEqual(q.missing.map((e) => e.id), ['1']);
});

test('weekDigest: عدد الريلز والكلمات والتاجات', () => {
  const now = '2026-12-19T12:00:00.000Z';
  const entries = [
    { id: '1', url: 'https://x/1', createdAt: '2026-12-18T00:00:00.000Z', tags: ['فضاء'], article: { markdown: 'كلمة تانية تالتة' } },
    { id: '2', url: 'https://x/2', createdAt: '2026-12-18T00:00:00.000Z', tags: ['فضاء', 'علوم'], watched: true }
  ];
  const d = F.weekDigest(entries, now);
  assert.equal(d.count, 2);
  assert.equal(d.watched, 1);
  assert.equal(d.words, 3);
  assert.equal(d.topTags[0].count, 2);
});

test('toObsidianBundle: front-matter + مقالة + موارد', () => {
  const files = F.toObsidianBundle([
    { id: '1', url: 'https://www.facebook.com/reel/9', title: 'مركبات القمر', tags: ['فضاء'], createdAt: '2026-12-01T10:00:00.000Z', comments: [{ text: 'مفيد' }], article: { markdown: '## نص' }, resources: [{ kind: 'link', url: 'https://x/y', title: 'مصدر', domain: 'x' }] }
  ]);
  assert.equal(files.length, 1);
  assert.match(files[0].name, /\.md$/);
  const text = files[0].text;
  assert.match(text, /^---/);
  assert.match(text, /tags: \["فضاء"\]/);
  assert.match(text, /url: "https:\/\/www\.facebook\.com\/reel\/9"/);
  assert.match(text, /## نص/);
  assert.match(text, /مصدر/);
});

test('zipStore: ملف ZIP صالح فيه كل الملفات', () => {
  const bytes = F.zipStore([{ name: 'a.md', text: 'مرحبا' }, { name: 'b.md', text: 'hello' }]);
  assert.deepEqual(Array.from(bytes.slice(0, 4)), [0x50, 0x4b, 0x03, 0x04]);
  const end = bytes.slice(bytes.length - 22);
  assert.deepEqual(Array.from(end.slice(0, 4)), [0x50, 0x4b, 0x05, 0x06]);
  // عدد الملفات في الـEOCD = 2
  assert.equal(end[10], 2);
  assert.equal(end[8], 2);
});

/* ===== v87: تشفير النسخة السحابية ===== */
test('encryptJson/decryptJson: بترجع النص، وكلمة السر الغلط بترفض', async () => {
  const text = JSON.stringify({ entries: [{ id: '1', title: 'ريل' }] });
  const env = await F.encryptJson(text, 'كلمة سر قوية');
  assert.equal(env.encrypted, true);
  assert.ok(env.salt && env.iv && env.data);
  assert.equal(env.data.indexOf('ريل') === -1, true, 'النص مش ظاهر في المظروف');
  assert.equal(await F.decryptJson(env, 'كلمة سر قوية'), text);
  await assert.rejects(() => F.decryptJson(env, 'غلط'));
  // مظروفين لنفس النص مختلفين (salt/iv عشوائيين)
  const env2 = await F.encryptJson(text, 'كلمة سر قوية');
  assert.notEqual(env.data, env2.data);
});

/* ===== v88: الترانكسكريبت + فهرس البحث ===== */
test('parseCaptionText: SRT وVTT وXML وjson3', () => {
  assert.equal(F.parseCaptionText('1\n00:00:01,000 --> 00:00:02,000\nمرحبا\n').text, 'مرحبا');
  assert.equal(F.parseCaptionText('WEBVTT\n\n00:01.000 --> 00:02.000\nhello world\n').text, 'hello world');
  assert.equal(F.parseCaptionText('<transcript><text start="0">a &amp; b</text></transcript>').text, 'a & b');
  assert.equal(F.parseCaptionText('{"events":[{"segs":[{"utf8":"hi there"}]}]}').text, 'hi there');
  assert.equal(F.parseCaptionText('').text, '');
});

test('extractCaptionTracks + pickCaptionTrack: العربي الأول', () => {
  const html = '{"captionTracks":[{"baseUrl":"https://x/a?x=1\\u0026y=2","languageCode":"en"},{"baseUrl":"https://x/b","languageCode":"ar","kind":"asr"}]}';
  const tracks = F.extractCaptionTracks(html);
  assert.equal(tracks.length, 2);
  assert.equal(tracks[0].url, 'https://x/a?x=1&y=2');
  assert.equal(F.pickCaptionTrack(tracks).lang, 'ar');
  assert.equal(F.pickCaptionTrack([]), null);
});

test('tokenize: تطبيع عربي + شيل «ال» التعريف', () => {
  assert.deepEqual(F.tokenize('الكيكة الشهية'), ['كيكه', 'شهيه']);
  assert.deepEqual(F.tokenize('أحمد، إبراهيم'), ['احمد', 'ابراهيم']);
  assert.deepEqual(F.tokenize('a'), []);
});

test('buildSearchIndex + searchIndex: ترتيب، عنوان، مقتطف، وتغطية المقالة والترانكسكريبت', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'شرح مركبات القمر', comments: [{ text: 'مفيد' }] },
    { id: '2', url: 'https://x/2', title: 'وصفة كيكة', article: { markdown: 'عن القمر كلام كتير' } },
    { id: '3', url: 'https://x/3', title: 'حاجة', transcriptText: 'في الترانكسكريبت كلام عن القمر' },
    { id: '4', url: 'https://x/4', title: 'مفيش صلة' }
  ];
  const idx = F.buildSearchIndex(entries);
  assert.equal(idx.count, 4);
  const raw = {};
  entries.forEach((e) => { raw[e.id] = F.entryIndexText(e); });
  const hits = F.searchIndex(idx, 'القمر', { raw: raw });
  assert.deepEqual(hits.map((h) => h.id).sort(), ['1', '2', '3']);
  assert.equal(hits[0].id, '1', 'العنوان بيتقدّم');
  assert.ok(hits[0].snippet.indexOf('القمر') !== -1);
  assert.equal(F.searchIndex(idx, 'الكيكه', { raw: raw }).length, 1);
  assert.equal(F.searchIndex(idx, 'زرقاء', { raw: raw }).length, 0);
});

test('indexStamp: بيتغير لما البيانات تتغير', () => {
  const a = [{ id: '1', url: 'u', createdAt: '2026-01-01' }];
  const b = [{ id: '1', url: 'u', createdAt: '2026-01-01', updatedAt: '2026-02-02' }];
  assert.equal(F.indexStamp(a), F.indexStamp(a));
  assert.notEqual(F.indexStamp(a), F.indexStamp(b));
  assert.notEqual(F.indexStamp(a), F.indexStamp([].concat(a, [{ id: '2', url: 'v' }])));
});

/* ===== v88: الموضوعات والمزامنة ===== */
test('clusterEntries: موضوعات من التاجات والدومينات وكلمات العنوان', () => {
  const entries = [
    { id: '1', url: 'u', title: 'شرح مركبات القمر', tags: ['فضاء'] },
    { id: '2', url: 'u', title: 'القمر والمريخ', tags: ['فضاء'] },
    { id: '3', url: 'u', title: 'تصميم على figma', resources: [{ domain: 'figma.com' }] },
    { id: '4', url: 'u', title: 'كورس figma', resources: [{ domain: 'figma.com' }] },
    { id: '5', url: 'u', title: 'حاجة لوحدها' }
  ];
  const clusters = F.clusterEntries(entries);
  const byLabel = new Map(clusters.map((c) => [c.label, c]));
  assert.equal(byLabel.get('فضاء').ids.length, 2);
  assert.equal(byLabel.get('figma.com').ids.length, 2);
  assert.ok(clusters.every((c) => c.ids.length >= 2), 'الموضوع بيظهر من ريلين');
  assert.equal(clusters.some((c) => c.label === 'حاجة'), false);
});

test('mergeSync: آخر تعديل بيكسب والحذف بيكسب لو أحدث', () => {
  const local = { entries: [{ id: 'a', url: 'u', updatedAt: '2026-12-01' }, { id: 'b', url: 'u', updatedAt: '2026-12-01' }], tombstones: [] };
  const remote = { entries: [{ id: 'a', url: 'u', updatedAt: '2026-12-02', title: 'أحدث' }, { id: 'c', url: 'u', updatedAt: '2026-12-01' }], tombstones: [{ id: 'b', at: '2026-12-05' }] };
  const m = F.mergeSync(local, remote);
  const ids = m.entries.map((e) => e.id).sort();
  assert.deepEqual(ids, ['a', 'c']);
  assert.equal(m.entries.find((e) => e.id === 'a').title, 'أحدث');
  assert.equal(m.stats.addedLocal, 1);
  assert.equal(m.stats.updatedLocal, 1);
  assert.equal(m.stats.deletedLocal, 1);
  assert.equal(m.tombstones.some((t) => t.id === 'b'), true);
});

test('mergeSync: تعديل أحدث من علامة الحذف بيرجّع الريل', () => {
  const local = { entries: [{ id: 'x', url: 'u', updatedAt: '2026-12-09', title: 'رجعت' }], tombstones: [] };
  const remote = { entries: [], tombstones: [{ id: 'x', at: '2026-12-05' }] };
  const m = F.mergeSync(local, remote);
  assert.equal(m.entries.length, 1);
  assert.equal(m.tombstones.length, 0);
});

test('mergeSync: بدون تغيير بيرجع changed = 0', () => {
  const same = { entries: [{ id: 'a', url: 'u', updatedAt: '2026-12-01' }], tombstones: [] };
  assert.equal(F.mergeSync(same, JSON.parse(JSON.stringify(same))).changed, 0);
});

/* ===== v88: رفض غلاف jina ===== */
test('stripJinaWrapper + looksLikeCaptions: بيفرق بين ترجمة حقيقية وغلاف فاضي', () => {
  const wrapper = 'Title: \n\nURL Source: https://www.youtube.com/api/timedtext?v=x&lang=en\n\nMarkdown Content:\n';
  assert.equal(F.looksLikeCaptions(wrapper), false);
  assert.equal(F.stripJinaWrapper(wrapper), '');
  const real = 'Title: x\n\nURL Source: y\n\nMarkdown Content:\n1\n00:00:01,000 --> 00:00:03,000\nhello there friend, this is the first caption line of the video\n\n2\n00:00:03,000 --> 00:00:05,000\nand this is the second caption line that keeps going\n';
  assert.equal(F.looksLikeCaptions(real), true);
  assert.match(F.stripJinaWrapper(real), /^1\n00:00:01/);
  assert.equal(F.looksLikeCaptions('<transcript><text start="0">hi</text></transcript>'), false, 'قصير جدًا');
});

/* ===== v95: المساحة، سجل الأخطاء، Share Target ===== */
test('formatBytes: بيقرا الأرقام بوحدات مفهومة', () => {
  assert.equal(F.formatBytes(0), '0 B');
  assert.equal(F.formatBytes(512), '512 B');
  assert.equal(F.formatBytes(2048), '2.0 KB');
  assert.equal(F.formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(F.formatBytes(3 * 1024 * 1024 * 1024), '3.0 GB');
});

test('storagePercent: مقصوص بين 0 و100 وبيتعامل مع الغياب', () => {
  assert.equal(F.storagePercent(5, 10), 50);
  assert.equal(F.storagePercent(0, 0), 0);
  assert.equal(F.storagePercent(30, 10), 100);
  assert.equal(F.storagePercent(1, 3), 33.3);
});

test('pushErrorLog: الأحدث الأول، سقف، ونفس الخطأ بيتجمّع بعدّاد', () => {
  let log = [];
  log = F.pushErrorLog(log, { at: '2026-12-20T01:00:00Z', kind: 'js', msg: 'boom' }, 3);
  log = F.pushErrorLog(log, { at: '2026-12-20T01:01:00Z', kind: 'js', msg: 'boom' }, 3);
  assert.equal(log.length, 1);
  assert.equal(log[0].count, 2);
  assert.equal(log[0].at, '2026-12-20T01:01:00Z');
  log = F.pushErrorLog(log, { at: '2026-12-20T01:02:00Z', kind: 'js', msg: 'other' }, 3);
  assert.equal(log.length, 2);
  assert.equal(log[0].msg, 'other');
  log = F.pushErrorLog(log, { msg: '' }, 3);
  assert.equal(log.length, 2, 'بدون رسالة مبيتسجلش');
  log = F.pushErrorLog(log, { at: 'a', msg: '3' }, 3);
  log = F.pushErrorLog(log, { at: 'b', msg: '4' }, 3);
  assert.equal(log.length, 3, 'السقف شغال');
});

test('shareTargetParams: بياخد الرابط من url أو من أول رابط جوه text', () => {
  const direct = F.shareTargetParams('?src=share&url=' + encodeURIComponent('https://www.facebook.com/reel/123456?fbclid=abc') + '&title=ريل');
  assert.equal(direct.ok, true);
  assert.equal(direct.url, 'https://www.facebook.com/reel/123456');
  assert.equal(direct.title, 'ريل');
  const fromText = F.shareTargetParams('?text=' + encodeURIComponent('شوف الريل ده https://youtu.be/dQw4w9WgXcQ حلو'));
  assert.equal(fromText.ok, true);
  assert.equal(fromText.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(F.shareTargetParams('?src=share').ok, false);
  assert.equal(F.shareTargetParams('').ok, false);
  assert.equal(F.shareTargetParams('?url=not-a-url').ok, false);
});

/* ===== v96: منصات تانية، تكرار، أرشيف، ملخص، دمج تاجات ===== */
test('normalizeUrl: إنستجرام وتيك توك وإكس ليهم تطبيع ومعرّف ونوع', () => {
  const ig = F.normalizeUrl('https://www.instagram.com/reel/CxAbC123/?igsh=abc');
  assert.equal(ig.ok, true);
  assert.equal(ig.url, 'https://www.instagram.com/reel/CxAbC123/');
  assert.equal(ig.kind, 'igreel');
  assert.equal(ig.id, 'CxAbC123');
  assert.equal(ig.source, 'instagram');
  const igp = F.normalizeUrl('https://instagram.com/p/XYZ987/');
  assert.equal(igp.url, 'https://www.instagram.com/p/XYZ987/');
  assert.equal(igp.kind, 'igpost');
  const tt = F.normalizeUrl('https://www.tiktok.com/@user.name/video/7312345678901234567?is_from_webapp=1');
  assert.equal(tt.ok, true);
  assert.equal(tt.url, 'https://www.tiktok.com/@user.name/video/7312345678901234567');
  assert.equal(tt.kind, 'ttvideo');
  assert.equal(tt.source, 'tiktok');
  const x = F.normalizeUrl('https://twitter.com/someone/status/1234567890?s=20');
  assert.equal(x.ok, true);
  assert.equal(x.url, 'https://x.com/someone/status/1234567890');
  assert.equal(x.source, 'x');
  assert.equal(F.normalizeUrl('https://www.instagram.com/explore/').ok, true, 'صفحة مش ريل بتفضل رابط عادي');
});

test('embedUrl: إنستجرام وتيك توك ليهم مشغل، وإكس لأ (بصراحة)', () => {
  assert.equal(F.embedUrl({ url: 'https://www.instagram.com/reel/CxAbC123/' }), 'https://www.instagram.com/reel/CxAbC123/embed/');
  assert.equal(F.embedUrl({ url: 'https://www.tiktok.com/@u/video/7312345678901234567' }), 'https://www.tiktok.com/embed/v2/7312345678901234567');
  assert.equal(F.embedUrl({ url: 'https://x.com/someone/status/1234567890' }), '');
  assert.equal(F.sourceKeyOf({ url: 'https://x.com/a/status/1' }), 'x');
});

test('dupeKey/findDupe: نفس الريل بروابط مختلفة بيتلاقي', () => {
  const list = [{ id: 'a', url: 'https://www.facebook.com/reel/123456' }];
  assert.equal(F.dupeKey('https://m.facebook.com/reel/123456/?fbclid=zz'), 'facebook:123456');
  assert.equal(F.findDupe(list, 'https://www.facebook.com/reel/123456?mibextid=x').id, 'a');
  assert.equal(F.findDupe(list, 'https://www.facebook.com/reel/999'), null);
  const yt = [{ id: 'y', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }];
  assert.equal(F.findDupe(yt, 'https://youtu.be/dQw4w9WgXcQ').id, 'y');
});

test('findSimilar: عنوان مطابق بعد تطبيع الحروف', () => {
  const list = [{ id: 'a', title: 'أحمد بيكلم عن الذكاء الاصطناعي' }];
  assert.equal(F.findSimilar(list, { title: 'احمد بيكلم عن الذكاء الاصطناعي' }).id, 'a');
  assert.equal(F.findSimilar(list, { title: 'احمد بيكلم عن الذكاء الاصطناعي', skipId: 'a' }), null);
  assert.equal(F.findSimilar(list, { title: 'قصير' }), null);
});

test('isAutoArchived/archivedCount: المشاهد القديم بس، والمتثبت مش بيتأرشف', () => {
  const now = '2026-12-20T00:00:00.000Z';
  const old = { id: 'a', watched: true, createdAt: '2026-01-01T00:00:00.000Z' };
  const fresh = { id: 'b', watched: true, createdAt: '2026-12-19T00:00:00.000Z' };
  const notWatched = { id: 'c', watched: false, createdAt: '2026-01-01T00:00:00.000Z' };
  const pinned = { id: 'd', watched: true, keepActive: true, createdAt: '2026-01-01T00:00:00.000Z' };
  assert.equal(F.isAutoArchived(old, 90, now), true);
  assert.equal(F.isAutoArchived(fresh, 90, now), false);
  assert.equal(F.isAutoArchived(notWatched, 90, now), false);
  assert.equal(F.isAutoArchived(pinned, 90, now), false);
  assert.equal(F.isAutoArchived(old, 0, now), false, 'مقفول');
  assert.equal(F.archivedCount([old, fresh, notWatched, pinned], 90, now), 1);
});

test('filterAdvanced: is:applied و is:archived والوضع الافتراضي بيخفي المؤرشف', () => {
  const now = '2026-12-20T00:00:00.000Z';
  const list = [
    { id: 'a', watched: true, applied: true, createdAt: '2026-01-01T00:00:00.000Z', tags: [] },
    { id: 'b', watched: true, applied: false, createdAt: '2026-12-19T00:00:00.000Z', tags: [] }
  ];
  const applied = F.parseSearch('is:applied');
  assert.equal(applied.applied, true);
  assert.deepEqual(F.filterAdvanced(list, { applied: true }).map((e) => e.id), ['a']);
  assert.deepEqual(F.filterAdvanced(list, { archiveDays: 90, nowIso: now }).map((e) => e.id), ['b'], 'المؤرشف بيتخبّى');
  assert.deepEqual(F.filterAdvanced(list, { archived: 'only', archiveDays: 90, nowIso: now }).map((e) => e.id), ['a']);
  assert.equal(F.parseSearch('is:archived').archived, true);
});

test('digestText: نص ملخص فيه العدد والتاجات والروابط', () => {
  const txt = F.digestText([
    { title: 'ريل أول', url: 'https://x.test/1', createdAt: '2026-12-18T00:00:00.000Z', watched: true, applied: true, tags: ['فضاء'], comments: [{ text: 'ليه حفظته' }] }
  ], { days: 7, nowIso: '2026-12-20T00:00:00.000Z' });
  assert.match(txt, /أرشيف ريلز/);
  assert.match(txt, /1 ريل/);
  assert.match(txt, /فضاء/);
  assert.match(txt, /ريل أول — ليه حفظته/);
  assert.match(txt, /https:\/\/x\.test\/1/);
});

test('mergeTag: بينقل التاجات ويشيل الأصل ويرث اللون', () => {
  const st = {
    entries: [{ tags: ['AI', 'تصميم'] }, { tags: ['ذكاء اصطناعي'] }, { tags: ['ai'] }],
    tagMeta: { 'ai': { color: '#123456' }, 'تصميم': { color: '#abcdef' } }
  };
  const res = F.mergeTag(st, 'AI', 'ذكاء اصطناعي');
  assert.equal(res.moved, 2);
  assert.deepEqual(st.entries[0].tags, ['ذكاء اصطناعي', 'تصميم']);
  assert.equal(st.entries[2].tags.length, 1);
  assert.equal(st.tagMeta['ai'], undefined);
  assert.equal(F.mergeTag(st, 'تصميم', 'تصميم').moved, 0);
});

/* ===== v97: قراءة، أوقات الترجمة، اقتراحات ===== */
test('parseCaptionText: الكيوهات بأوقاتها من SRT وVTT وXML', () => {
  const srt = '1\n00:00:01,000 --> 00:00:03,000\nhello there friend\n\n2\n00:01:05,500 --> 00:01:08,000\nsecond line here\n';
  const r = F.parseCaptionText(srt);
  assert.equal(r.cues, 2);
  assert.equal(r.cueList.length, 2);
  assert.equal(r.cueList[0].t, 1);
  assert.equal(r.cueList[1].t, 66);
  assert.equal(r.text, 'hello there friend second line here');
  const vtt = 'WEBVTT\n\n00:00:02.000 --> 00:00:04.000\nvtt line one\n\n00:00:05.000 --> 00:00:06.000\nvtt line two\n';
  assert.equal(F.parseCaptionText(vtt).cueList[1].t, 5);
  const xml = '<transcript><text start="12.5">مرحبا</text><text start="20">بيك</text></transcript>';
  assert.equal(F.parseCaptionText(xml).cueList[0].t, 13);
  assert.equal(F.timeLabel(66), '01:06');
  assert.equal(F.timeLabel(5), '00:05');
});

test('headingsOf: فهرس بعمق ومعرّفات فريدة', () => {
  const h = F.headingsOf('# عنوان\n\n## جزء\n\nنص\n\n## جزء\n');
  assert.equal(h.length, 3);
  assert.equal(h[0].level, 1);
  assert.equal(h[1].id, 'جزء');
  assert.equal(h[2].id, 'جزء-2');
});

test('addHighlight/removeHighlight: بدون تكرار وبسقف', () => {
  let list = F.addHighlight([], 'نص مهم هنا', 'a');
  assert.equal(list.length, 1);
  list = F.addHighlight(list, 'نص مهم هنا', 'b');
  assert.equal(list.length, 1);
  list = F.addHighlight(list, ' ab ', 'c');
  assert.equal(list.length, 1, 'قصير جدًا مبيتسجلش');
  list = F.addHighlight(list, 'سطر تاني', 'd', 1);
  assert.equal(list.length, 1);
  assert.equal(F.removeHighlight(list, 'سطر تاني').length, 0);
});

test('onThisDay/monthBuckets/monthRange', () => {
  const list = [{ createdAt: '2024-12-20T00:00:00Z' }, { createdAt: '2026-12-20T00:00:00Z' }, { createdAt: '2025-12-21T00:00:00Z' }];
  assert.equal(F.onThisDay(list, '2026-12-20T10:00:00Z').length, 1);
  assert.equal(F.onThisDay(list, '2026-12-22T10:00:00Z').length, 0);
  const buckets = F.monthBuckets([{ createdAt: '2026-12-01' }, { createdAt: '2026-11-02' }, { createdAt: '2026-12-09' }]);
  assert.equal(buckets[0].key, '2026-12');
  assert.equal(buckets[0].count, 2);
  assert.equal(F.monthRange('2026-02').before, '2026-02-28');
});

/* ===== دمج الدخول مع السحابة: اتحاد بالـid (v143) ===== */
test('mergeById: الريل اللي على الجهاز بس بيفضل موجود بعد السحب', () => {
  const local = [{ id: 'a', url: 'https://www.facebook.com/reel/1', title: 'محلي', updatedAt: '2026-12-20T10:00:00.000Z' }];
  const remote = [{ id: 'b', url: 'https://www.facebook.com/reel/2', title: 'سحابي', updatedAt: '2026-12-21T10:00:00.000Z' }];
  const r = F.mergeById(local, remote);
  assert.equal(r.entries.length, 2);
  assert.deepEqual(r.entries.map((e) => e.id).sort(), ['a', 'b']);
  assert.equal(r.added, 1);
});

test('mergeById: ريل موجود في السحابة بس بيتضاف من غير ما يمسح المحلي', () => {
  const local = [];
  const remote = [{ id: 'c', url: 'https://www.facebook.com/reel/3', title: 'من السحابة', updatedAt: '2026-12-22T10:00:00.000Z' }];
  const r = F.mergeById(local, remote);
  assert.equal(r.entries.length, 1);
  assert.equal(r.entries[0].title, 'من السحابة');
  assert.equal(r.added, 1);
});

test('mergeById: نفس الـid في الاتنين — الأحدث بيفوز ومفيش تكرار', () => {
  const local = [{ id: 'd', url: 'https://www.facebook.com/reel/4', title: 'قديم محلي', updatedAt: '2026-12-20T10:00:00.000Z', tags: ['قديم'] }];
  const newer = [{ id: 'd', url: 'https://www.facebook.com/reel/4', title: 'معدّل على جهاز تاني', updatedAt: '2026-12-23T10:00:00.000Z', tags: ['جديد'] }];
  const r = F.mergeById(local, newer);
  assert.equal(r.entries.length, 1);
  assert.equal(r.entries[0].title, 'معدّل على جهاز تاني');
  assert.deepEqual(r.entries[0].tags, ['جديد']);
  assert.equal(r.updated, 1);

  // والعكس: المحلي الأحدث بيفضل زي ما هو
  const r2 = F.mergeById(newer, local);
  assert.equal(r2.entries.length, 1);
  assert.equal(r2.entries[0].title, 'معدّل على جهاز تاني');
});

test('parseRoute: صفحة كل اللقطات', () => {
  assert.equal(F.parseRoute('#/shots').view, 'shots');
  assert.equal(F.parseRoute('#/watch/x1').view, 'watch');
});

test('اللقطات: مفاتيح وربط بالريل وترتيب وبحث وتنقّل', () => {
  assert.equal(F.shotKey('e1', 's9'), 'e1:s9');
  const rows = [
    { id: 's1', entryId: 'e1', name: 'لقطة الفجر', entryTitle: 'ريل الفضاء', at: 100 },
    { id: 's2', entryId: 'e1', name: 'صورة تانية', entryTitle: 'ريل الفضاء', at: 300 },
    { id: 's3', entryId: 'e2', name: 'حاجة تانية', entryTitle: 'ريل كيكة', at: 200 }
  ];
  const e1 = F.shotsFor(rows, 'e1');
  assert.deepEqual(e1.map((r) => r.id), ['s2', 's1'], 'الأحدث الأول وبس ريل e1');
  assert.equal(F.shotsFor(rows, 'e2').length, 1);

  // بحث عربي متسامح مع الهمزات/التاء المربوطة
  assert.equal(F.searchShots(rows, 'الفضاء').length, 2);
  assert.equal(F.searchShots(rows, 'كيكه')[0].id, 's3');
  assert.equal(F.searchShots(rows, '').length, 3);

  const nb = F.shotNeighbors(e1, 's2');
  assert.equal(nb.index, 0);
  assert.equal(nb.prev, null);
  assert.equal(nb.next.id, 's1');
  const nb2 = F.shotNeighbors(e1, 's1');
  assert.equal(nb2.next, null);
  assert.equal(nb2.prev.id, 's2');
  assert.equal(F.shotNeighbors(e1, 'nope').index, -1);
});

test('v158: صيغ الرابط اللي بنجرّبها قبل «مش متاح»', () => {
  const F = require('../core.js');
  const reel = F.fbHrefVariants('https://www.facebook.com/reel/1234567890?fbclid=abc&mibextid=xyz');
  assert.equal(reel[0].href, 'https://www.facebook.com/reel/1234567890');
  assert.equal(reel[0].why, 'reel');
  assert.equal(reel[1].href, 'https://www.facebook.com/watch/?v=1234567890');
  assert.equal(reel[1].why, 'watch');
  // كل الصيغ نضيفة من باراميترات التتبع (المكرر بيتشال تلقائيًا)
  reel.forEach((c) => assert.ok(!/fbclid|mibextid/.test(c.href), 'باراميترات التتبع اتشالت: ' + c.href));
  assert.ok(reel.every((c) => c.why), 'كل صيغة معاها سبب');
  // رابط مشاركة مختصر: مفيش معرّف، فبنرجّع الصيغة المنقّاة بس
  const share = F.fbHrefVariants('https://www.facebook.com/share/r/AbCdEf123/?mibextid=xyz');
  assert.ok(share.length >= 1);
  assert.equal(share[0].why, 'stripped');
  assert.equal(F.fbHrefVariants('https://example.com/x').length, 0);
});

test('fbTriesLine: بيلخّص كل محاولة (الصيغة → النتيجة) في سطر واحد', () => {
  const line = F.fbTriesLine([
    { href: 'https://www.facebook.com/reel/1', why: 'reel', verdict: 'no' },
    { href: 'https://www.facebook.com/watch/?v=1', why: 'watch', verdict: 'no' },
    { href: 'https://www.facebook.com/reel/1', why: 'reel+fresh', verdict: 'unknown' }
  ]);
  assert.equal(line, 'reel → مفيش فيديو · watch → مفيش فيديو · reel+fresh → مش متأكد');
  assert.equal(F.fbTriesLine([]), '');
  assert.equal(F.fbTriesLine(null), '');
});

test('navKeyBlocked: الأسهم بتسيب الفيديو/المسرح/المودال لوحدهم', () => {
  assert.equal(F.navKeyBlocked({ tag: 'VIDEO' }), true);
  assert.equal(F.navKeyBlocked({ tag: 'AUDIO' }), true);
  assert.equal(F.navKeyBlocked({ tag: 'BUTTON', inStage: true }), true);
  assert.equal(F.navKeyBlocked({ tag: 'BODY', modal: true }), true);
  assert.equal(F.navKeyBlocked({ tag: 'BODY' }), false);
  assert.equal(F.navKeyBlocked(null), false);
});

/* ===== v167: استخراج رابط MP4 من صفحة الريل (التشغيل المباشر) ===== */
test('fbMediaFromHtml: بيستخرج رابط HD من JSON الصفحة ويفك الـescape', () => {
  const html = '{"x":1,"browser_native_hd_url":"https:\\/\\/video-sea5-1.xx.fbcdn.net\\/o1\\/v\\/AQNNFuni.mp4?oe=6BFDFF00","browser_native_sd_url":"https:\\/\\/video-sea5-2.xx.fbcdn.net\\/o1\\/v\\/AQMNIoC.mp4?oe=6BFDFF00"}';
  const got = F.fbMediaFromHtml(html);
  assert.equal(got.ok, true);
  assert.equal(got.hd, 'https://video-sea5-1.xx.fbcdn.net/o1/v/AQNNFuni.mp4?oe=6BFDFF00');
  assert.equal(got.sd, 'https://video-sea5-2.xx.fbcdn.net/o1/v/AQMNIoC.mp4?oe=6BFDFF00');
  assert.equal(got.src, got.hd);
});

test('fbMediaFromHtml: لو مفيش HD بيرجع SD، ولو مفيش أي فيديو بيرجع ok=false', () => {
  const sdOnly = F.fbMediaFromHtml('"browser_native_sd_url":"https:\\/\\/video-sea5-2.xx.fbcdn.net\\/o1\\/v\\/SD.mp4"');
  assert.equal(sdOnly.ok, true);
  assert.equal(sdOnly.src, 'https://video-sea5-2.xx.fbcdn.net/o1/v/SD.mp4');
  const playable = F.fbMediaFromHtml('"playable_url":"https:\\/\\/scontent.xx.fbcdn.net\\/v\\/t42.1790-2\\/play.mp4?efg=abc"');
  assert.equal(playable.ok, true);
  assert.match(playable.src, /scontent\.xx\.fbcdn\.net/);
  const none = F.fbMediaFromHtml('<html><body>لا يوجد فيديو هنا</body></html>');
  assert.equal(none.ok, false);
  assert.equal(none.src, '');
});

test('fbMediaExpiry: بيحترم وقت الانتهاء oe، وبيرجع ٤٥ دقيقة لو مش موجود', () => {
  const now = Date.parse('2026-12-29T22:00:00Z');
  const withOe = F.fbMediaExpiry('https://x.fbcdn.net/a.mp4?oh=1&oe=6BFDFF00', now);
  assert.ok(withOe > now, 'صلاحية في المستقبل');
  assert.ok(withOe <= parseInt('6BFDFF00', 16) * 1000, 'مش بعد وقت الانتهاء اللي فيسبوك قاله');
  assert.equal(F.fbMediaExpiry('https://x.fbcdn.net/a.mp4', now), now + 45 * 60 * 1000);
  assert.ok(F.fbMediaExpiry('https://x.fbcdn.net/a.mp4?oe=5A000000', now) <= now, 'رابط منتهي يبقى منتهي');
});
