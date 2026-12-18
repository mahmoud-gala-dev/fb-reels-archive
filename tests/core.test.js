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
