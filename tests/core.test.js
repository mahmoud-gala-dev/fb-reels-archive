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

test('filterEntries: بحث عربي متسامح مع الهمزات والتاء المربوطة', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'أحمد بيسوق', comment: '', tags: ['قيادة'], createdAt: '2026-01-02' },
    { id: '2', url: 'https://x/2', title: 'وصفة كيكة', comment: 'سهلة', tags: ['طبخ'], createdAt: '2026-01-01' }
  ];
  assert.equal(F.filterEntries(entries, { query: 'احمد' }).length, 1);
  assert.equal(F.filterEntries(entries, { query: 'كيكه' }).length, 1);
  assert.equal(F.filterEntries(entries, { tags: ['طبخ'] }).length, 1);
  assert.equal(F.filterEntries(entries, { tags: ['قيادة', 'طبخ'] }).length, 2);
  assert.equal(F.filterEntries(entries, { query: 'مفيش' }).length, 0);
});

test('filterEntries: المفضلة بس', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'a', tags: [], fav: true, createdAt: '2026-01-02' },
    { id: '2', url: 'https://x/2', title: 'b', tags: [], fav: false, createdAt: '2026-01-01' }
  ];
  assert.equal(F.filterEntries(entries, { onlyFav: true }).length, 1);
});

test('sortEntries: الأحدث/الأقدم/العنوان', () => {
  const entries = [
    { id: '1', url: 'https://x/1', title: 'ب', tags: [], createdAt: '2026-01-02T00:00:00Z' },
    { id: '2', url: 'https://x/2', title: 'أ', tags: [], createdAt: '2026-01-03T00:00:00Z' }
  ];
  assert.equal(F.sortEntries(entries, 'new')[0].id, '2');
  assert.equal(F.sortEntries(entries, 'old')[0].id, '1');
  assert.equal(F.sortEntries(entries, 'title')[0].title, 'أ');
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
  assert.equal(F.filterEntries([entry], { query: 'تانيه' }).length, 1);
  assert.equal(F.filterEntries([entry], { query: 'مهم' }).length, 1);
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
  assert.equal(F.untaggedCount(res.entries), 2);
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
  assert.match(F.ytEmbed('abc'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/abc\?/);
  const entry = { url: 'https://youtu.be/abc123XYZ' };
  assert.match(F.embedUrl(entry), /youtube-nocookie\.com\/embed\/abc123XYZ/);
  assert.equal(F.sourceOf(entry), 'youtube');
  assert.equal(F.sourceLabel(entry), 'يوتيوب');
  assert.equal(F.sourceOf({ url: 'https://www.facebook.com/reel/123/' }), 'facebook');
  assert.equal(F.sourceLabel({ url: 'https://www.facebook.com/reel/123/' }), 'ريلز');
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
