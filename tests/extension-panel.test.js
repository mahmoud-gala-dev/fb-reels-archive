/* v180: اختبار البانل في سياق صفحة حقيقي (jsdom) — يثبت إن التاجات والفولدرات والأقسام
   بتيجي من بيانات الأرشيف فعلًا، وإن الحفظ بيبعت العنوان/الرابط/المصغرة/التاجات/الفولدر/القسم/الملاحظات. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..', 'extension');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const TAGS = [{ key: 'فضاء', name: 'فضاء', color: '#3b82f6', hidden: false }, { key: 'أدوات', name: 'أدوات', color: '', hidden: false }];
const REELS = [{ tags: ['فضاء', 'أدوات'] }, { tags: ['فضاء'] }, { tags: [] }];
const FOLDERS = [{ id: 'f1', name: 'علوم' }, { id: 'f2', name: 'شغل' }];
const SECTIONS = [{ id: 's1', name: 'مراجعة' }];

function makeFetch(log, opts) {
  const o = opts || {};
  return async (url, init) => {
    const u = String(url);
    const method = String((init && init.method) || 'GET').toUpperCase();
    if (log) log.push({ url: u, method: method, body: init && init.body });
    const reply = (data, status) => ({ ok: (status || 200) < 400, status: status || 200, json: async () => data, text: async () => JSON.stringify(data) });
    if (/\/rest\/v1\/tags\?/.test(u)) return o.signedOut ? reply({ message: 'jwt' }, 401) : reply(TAGS);
    if (/\/rest\/v1\/reels\?select=tags/.test(u)) return reply(REELS);
    if (/\/rest\/v1\/folders\?/.test(u) && method === 'GET') return reply(FOLDERS);
    if (/\/rest\/v1\/sections\?/.test(u) && method === 'GET') return reply(SECTIONS);
    if (/\/rest\/v1\/folders\?/.test(u) && method === 'POST') return reply([{ id: 'f9', name: 'جديد' }]);
    if (/\/rest\/v1\/sections\?/.test(u) && method === 'POST') return reply([{ id: 's9', name: 'قسم جديد' }]);
    if (/\/rest\/v1\/reels\?on_conflict=id/.test(u) && method === 'POST') return reply([{ id: 'e1' }]);
    if (/\/rest\/v1\/reels\?/.test(u) && method === 'PATCH') return reply([{ id: 'e1' }]);
    if (/r\.jina\.ai/.test(u)) return { ok: true, status: 200, text: async () => '<meta property="og:image" content="https://scontent.example/cover.jpg">' };
    return reply([]);
  };
}

async function boot(opts) {
  const o = opts || {};
  const html = read('panel.html').replace(/<script[\s\S]*?<\/script>/gi, '');
  const payload = { url: 'https://www.facebook.com/reel/1863947697952668', title: 'ريل القمر', thumb: '', thumbSource: '', host: 'www.facebook.com' };
  const packed = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dom = new JSDOM(html, { url: 'https://panel.test/panel.html#p=' + packed, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  const store = {};
  if (!o.signedOut) store['fra.ext.session'] = { access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() + 3600e3, user_id: 'u1', email: 'me@example.com' };
  w.chrome = {
    runtime: { sendMessage: async (m) => { if (m && m.type === 'fra-archive-state') return o.live || { ok: false, reason: 'no-tab' }; if (m && m.type === 'fra-archive-refresh') return o.refresh || { ok: true }; return null; }, onMessage: { addListener() {} }, lastError: null },
    storage: {
      local: {
        get: async (k) => ({ [k]: store[k] }),
        set: async (obj) => { Object.assign(store, obj); },
        remove: async (k) => { delete store[k]; }
      }
    }
  };
  const log = [];
  w.fetch = makeFetch(log, o);
  ['lib/config.js', 'lib/core.js', 'lib/cloud-core.js', 'lib/net.js', 'panel.js'].forEach((f) => w.eval(read(f)));
  await new Promise((r) => setTimeout(r, 350));
  return { w, doc: w.document, log };
}

test('v180: تاجات البانل بتيجي من الأرشيف الحقيقي ومعاها العدّاد (مش قايمة ثابتة)', async () => {
  const { doc } = await boot();
  const chips = Array.from(doc.querySelectorAll('#tagList .chip'));
  const labels = chips.map((c) => c.textContent.replace(/\s+/g, ' ').trim());
  assert.equal(chips.length, 2, 'عدد التاجات = اللي في الأرشيف: ' + labels.join(' | '));
  assert.match(labels[0], /فضاء/, 'الترتيب بالعدّاد: فضاء أولًا');
  assert.match(labels[0], /2/, 'عدّاد «فضاء» = 2');
  assert.match(labels[1], /أدوات/, 'التاني «أدوات»');
  assert.match(labels[1], /1/, 'عدّاده 1');
  assert.match(doc.getElementById('tagsNote').textContent, /نسخة السحابة|الأرشيف المفتوح/);
});

test('v180: الفولدرات والأقسام بتتحمّل من الأرشيف في قوائم الاختيار', async () => {
  const { doc } = await boot();
  const folders = Array.from(doc.getElementById('folderSel').options).map((o) => o.textContent);
  const sections = Array.from(doc.getElementById('sectionSel').options).map((o) => o.textContent);
  assert.deepEqual(folders, ['بدون فولدر', 'علوم', 'شغل'], 'فولدرات الأرشيف: ' + folders.join(','));
  assert.deepEqual(sections, ['بدون قسم', 'مراجعة'], 'أقسام الأرشيف: ' + sections.join(','));
});

test('v180: من غير جلسة — مفيش تاجات مخترعة، ورسالة صريحة إنه محتاج دخول', async () => {
  const { doc } = await boot({ signedOut: true });
  assert.equal(doc.querySelectorAll('#tagList .chip').length, 0, 'مفيش أي تاج معروض');
  const note = doc.getElementById('tagsNote').textContent;
  assert.match(note, /مش داخل|مش قادر أوصل/, 'بيقول الحقيقة: ' + note);
});

test('v180: الحفظ بيبعت العنوان والرابط والمصغرة والتاجات والفولدر والقسم والملاحظات', async () => {
  const { doc, w, log } = await boot();
  doc.getElementById('title').value = 'ريل القمر';
  doc.getElementById('notes').value = 'ملاحظة من الإضافة';
  doc.getElementById('folderSel').value = 'f1';
  doc.getElementById('sectionSel').value = 's1';
  // اختيار تاج من الأرشيف
  doc.querySelector('#tagList .chip').dispatchEvent(new w.Event('click'));
  const saveBtn = doc.getElementById('save');
  saveBtn.dispatchEvent(new w.Event('click'));
  await new Promise((r) => setTimeout(r, 400));
  const post = log.find((x) => x.method === 'POST' && /\/rest\/v1\/reels/.test(x.url));
  assert.ok(post, 'فيه POST لجدول reels');
  const row = JSON.parse(post.body)[0];
  assert.equal(row.title, 'ريل القمر');
  assert.match(row.url, /facebook\.com\/reel\/1863947697952668/);
  assert.deepEqual(row.tags, ['فضاء'], 'التاج اللي اتختار من الأرشيف');
  assert.equal(row.folder_id, 'f1', 'الفولدر اتبعت');
  assert.equal(row.section_id, 's1', 'القسم اتبعت');
  assert.ok(Array.isArray(row.comments) && row.comments[0] && /ملاحظة من الإضافة/.test(row.comments[0].text), 'الملاحظات اتبعتت');
  assert.match(String(row.poster_url || ''), /scontent\.example\/cover\.jpg/, 'المصغرة بقت غلاف الريل من og:image');
});


/* v182: الحقيقة من store التطبيق نفسه (localStorage fra.v3) مش من السحابة */
const LIVE = {
  ok: true,
  entries: 3,
  savedAt: '2026-12-30T08:00:00.000Z',
  tags: [{ key: 'علوم', name: 'علوم', color: '#22c55e', hidden: false, count: 3 }, { key: 'سفر', name: 'سفر', color: '', hidden: false, count: 1 }],
  folders: [{ id: 'lf1', name: 'علوم الفضاء' }, { id: 'lf2', name: 'شغل' }, { id: 'lf3', name: 'أفكار' }],
  sections: [{ id: 'ls1', name: 'مراجعة' }, { id: 'ls2', name: 'منشور' }]
};

test('v182: البانل بياخد التاجات والفولدرات والأقسام من الأرشيف المفتوح نفسه', async () => {
  const { doc } = await boot({ live: LIVE });
  const chips = Array.from(doc.querySelectorAll('#tagList .chip')).map((c) => c.textContent.replace(/\s+/g, ' ').trim());
  assert.equal(chips.length, 2, 'تاجات الأرشيف المفتوح: ' + chips.join(' | '));
  assert.match(chips[0], /علوم/);
  assert.match(doc.getElementById('tagsNote').textContent, /الأرشيف المفتوح/, 'بيقول المصدر: ' + doc.getElementById('tagsNote').textContent);
  const folders = Array.from(doc.getElementById('folderSel').options).map((o) => o.textContent);
  const sections = Array.from(doc.getElementById('sectionSel').options).map((o) => o.textContent);
  assert.deepEqual(folders, ['بدون فولدر', 'علوم الفضاء', 'شغل', 'أفكار'], 'فولدرات التطبيق مش السحابة: ' + folders.join(','));
  assert.deepEqual(sections, ['بدون قسم', 'مراجعة', 'منشور']);
  assert.match(doc.getElementById('folderNote').textContent, /الأرشيف المفتوح/);
});

test('v182: لو مفيش تاب أرشيف، بيقع على السحابة وبيقوال إنها نسخة السحابة', async () => {
  const { doc } = await boot();
  const folders = Array.from(doc.getElementById('folderSel').options).map((o) => o.textContent);
  assert.deepEqual(folders, ['بدون فولدر', 'علوم', 'شغل'], 'سحابة: ' + folders.join(','));
  assert.match(doc.getElementById('folderNote').textContent, /السحابة/, 'بيقول إنها السحابة');
});

test('v182: بعد الحفظ البانل بيطلب تحديث تاب الأرشيف', async () => {
  const calls = [];
  const { doc, w } = await boot({ live: LIVE });
  const orig = w.chrome.runtime.sendMessage;
  w.chrome.runtime.sendMessage = async (m) => { calls.push(m && m.type); return orig(m); };
  doc.getElementById('title').value = 'ريل القمر';
  doc.getElementById('save').dispatchEvent(new w.Event('click'));
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(calls.indexOf('fra-archive-refresh') > -1, 'طلبت تحديث التاب: ' + calls.join(','));
});
