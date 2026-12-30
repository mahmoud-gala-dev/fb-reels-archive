/* أرشيف ريلز — service worker: قائمة الكليك يمين + استخراج العنوان والمصغرة من الصفحة */
importScripts('session-guard.js');
const MENU_LINK = 'fra-add-link';
const MENU_PAGE = 'fra-add-page';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_LINK, title: 'أضف لأرشيف الريلز', contexts: ['link', 'video', 'image'] });
    chrome.contextMenus.create({ id: MENU_PAGE, title: 'أضف الصفحة لأرشيف الريلز', contexts: ['page', 'selection'] });
  });
});

/* الكود ده بيتنفّذ جوه الصفحة نفسها (مش على السيرفر) عشان فيسبوك بيمنع السكرابينج */
function fraExtract() {
  const meta = (sel) => {
    const el = document.querySelector(sel);
    return el ? (el.getAttribute('content') || '') : '';
  };
  const canon = document.querySelector('link[rel="canonical"]');
  const host = location.hostname;
  const href = location.href;
  const ytId = (href.match(/[?&]v=([\w-]{11})/) || [])[1] || (href.match(/\/shorts\/([\w-]{11})/) || [])[1] || '';
  const fbId = (href.match(/\/reel\/(\d+)/) || href.match(/\/videos\/(?:[^/]+\/)?(\d+)/) || [])[1] || '';

  const clean = (v) => String(v || '')
    .replace(/\s*[-–|]\s*(YouTube|Facebook)\s*$/i, '')
    .replace(/^[\d.,]+[KM]?\s*(views?|reactions?|مشاهدة|تفاعل)\b[^|]*\|\s*/i, '')
    .replace(/^\(\d+\+?\)\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  const junk = /^(facebook|reels?|watch|video|videos|فيديو|ريلز?|ريل|منشور|instagram|see more|شاهد المزيد)$/i;
  const uiChrome = /^(like|comment|share|follow|following|log ?in|sign ?up|send|save|more|see more|إعجاب|تعليق|مشاركة|متابعة|دخول|حفظ|المزيد|شاهد المزيد|كتم|إبلاغ)$/i;
  const ok = (v) => { const t = clean(v); return t && t.length > 3 && t.length < 300 && !junk.test(t) && !uiChrome.test(t) ? t : ''; };
  const isYT = /youtube\.com$/.test(host.replace(/^www\./, ''));

  let title = '';
  let titleSource = '';
  const take = (v, src) => { if (title) return; const t = ok(v); if (t) { title = t; titleSource = src; } };

  if (isYT) {
    const h1 = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1 yt-formatted-string, #title h1');
    if (h1) take(h1.textContent, 'youtube-h1');
    take(meta('meta[name="title"]'), 'youtube-meta');
  }
  take(meta('meta[property="og:title"]'), 'og:title');
  take(meta('meta[name="twitter:title"]'), 'twitter:title');
  // وصف الرابط — في فيسبوك غالبًا فيه نص الريل نفسه
  if (!title) {
    const d = meta('meta[property="og:description"]') || meta('meta[name="description"]') || '';
    take(String(d).split(/\n/)[0], 'og:description');
  }
  // نص الكابشن الظاهر في الصفحة (ريل فيسبوك وهو داخل)
  if (!title) {
    const sels = [
      '[data-ad-preview="message"]', '[data-ad-comet-preview="message"]',
      'div[role="dialog"] div[dir="auto"]', 'div[dir="auto"] span[dir="auto"]', 'div[dir="auto"]',
      'h1 span', 'h2 span'
    ];
    for (const sel of sels) {
      const nodes = Array.from(document.querySelectorAll(sel)).slice(0, 40);
      const texts = nodes.map((n) => clean(n.textContent)).filter((t) => t && t.length > 3 && t.length < 300);
      if (!texts.length) continue;
      texts.sort((a, b) => b.length - a.length);
      const best = texts.find((t) => ok(t));
      if (best) { title = clean(best); titleSource = 'dom-caption:' + sel; break; }
    }
  }
  take(document.title, 'document.title');
  if (!title) titleSource = 'none';

  let thumb = meta('meta[property="og:image"]') || meta('meta[property="og:image:secure_url"]') || meta('meta[name="twitter:image"]') || '';
  let thumbSource = thumb ? 'page' : '';
  // v180: مبناخدش «أكبر صورة في الصفحة» كمصغرة — دي بتبقى فريم من الفيديو أو أفاتار.
  // لو مفيش og:image، البانل بيجيب غلاف الريل الحقيقي بنفسه (jina) أو يعرض placeholder محايد.
  if (!thumb && ytId) { thumb = 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg'; thumbSource = 'youtube-id'; }

  // v181: الوصف/الكابشن كمان — التعبئة التلقائية بالـAI بتقرا منه
  const desc = clean(meta('meta[property="og:description"]') || meta('meta[name="description"]') || '').slice(0, 1200);
  return { url: (canon && canon.href) || href, title: title, titleSource: titleSource, desc: desc, thumb: thumb, thumbSource: thumbSource, ytId: ytId, fbId: fbId, host: host };
}

/* v179: البيانات بتوصل للبانل في رابط النافذة نفسها (base64 في الهاش) —
   مفيش أي اعتماد على chrome.storage.session (مش موجود في كروم أقدم من 102،
   وكان بيخلي الكليك يمين يعمل «ولا حاجة» من غير أي رسالة). */
function packPayload(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data || {}));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* أي فشل لازم يبان: شارة حمراء على أيقونة الإضافة + عنوان فيه السبب + رسالة جوه البانل */
/* v182: تاب الأرشيف المفتوح — منه بنقرا store التطبيق الحقيقي */
const ARCHIVE_ORIGIN = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/';
function archiveTab() {
  return new Promise((resolve) => {
    try {
      chrome.tabs.query({ url: [ARCHIVE_ORIGIN + '*'] }, (tabs) => {
        if (chrome.runtime.lastError || !tabs || !tabs.length) { resolve(null); return; }
        resolve(tabs[0]);
      });
    } catch (e) { resolve(null); }
  });
}

function flagError(msg) {
  try {
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#dc2626' });
    chrome.action.setTitle({ title: 'أرشيف ريلز — ' + msg });
  } catch (e) { /* تجاهل */ }
}

function clearFlag() {
  try {
    chrome.action.setBadgeText({ text: '' });
    chrome.action.setTitle({ title: 'أضف لأرشيف الريلز' });
  } catch (e) { /* تجاهل */ }
}

function openPanel(data) {
  const token = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let rel = 'panel.html?token=' + token;
  try {
    const packed = packPayload(data);
    if (packed.length < 6000) {
      rel += '#p=' + packed; // الحالة الأساسية: مفيش أي storage
    } else {
      // حمولة كبيرة (مصغرة data:) — بنحطها في التخزين المحلي ونمسحها بعد ١٠ دقايق
      chrome.storage.local.set({ ['fra.ext.pending.' + token]: data });
      setTimeout(() => { try { chrome.storage.local.remove('fra.ext.pending.' + token); } catch (e) { /* تجاهل */ } }, 10 * 60 * 1000);
    }
  } catch (e) {
    flagError('مش قادر أجهّز بيانات الريل');
  }
  const url = chrome.runtime.getURL(rel);
  const fallbackTab = () => {
    try {
      chrome.tabs.create({ url: url }, (t) => {
        if (chrome.runtime.lastError || !t) flagError('مش قادر أفتح نافذة الإضافة');
      });
    } catch (e) { flagError('مش قادر أفتح نافذة الإضافة'); }
  };
  try {
    chrome.windows.create({ url: url, type: 'popup', width: 430, height: 660 }, (w) => {
      if (chrome.runtime.lastError || !w) fallbackTab();
    });
  } catch (e) { fallbackTab(); }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || info.srcUrl || (tab && tab.url) || '';
  let data = { url: url, title: '', titleSource: 'none', thumb: '', thumbSource: '', host: '' };
  try {
    if (tab && tab.id) {
      const res = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: fraExtract });
      const got = res && res[0] && res[0].result;
      if (got) {
        data = Object.assign(data, got);
        if (info.linkUrl && !/facebook\.com|youtube\.com/.test(info.linkUrl)) data.url = info.linkUrl;
      }
    }
  } catch (e) {
    data.error = String((e && e.message) || e);
    flagError('مقدرتش أقرا الصفحة');
  }
  if (!data.url) { data.error = 'مفيش رابط في الصفحة دي'; flagError('مفيش رابط في الصفحة دي'); }
  clearFlag();
  openPanel(data);
});

chrome.action.onClicked.addListener(async (tab) => {
  let data = { url: (tab && tab.url) || '', title: '', titleSource: 'none', thumb: '', thumbSource: '' };
  try {
    if (tab && tab.id) {
      const res = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: fraExtract });
      if (res && res[0] && res[0].result) data = res[0].result;
    }
  } catch (e) { data.error = String((e && e.message) || e); flagError('مقدرتش أقرا الصفحة'); }
  if (!data.url) { data.error = 'مفيش رابط في الصفحة دي'; flagError('مفيش رابط في الصفحة دي'); }
  openPanel(data);
});

const APP_TABS = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/*';
const APP_URL = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/';

/* الجلسة بتيجي من content script على أصل الأرشيف بس — مفيش أي بحث عام في localStorage أو IndexedDB.
   (البحث العام كان ممكن يلمّ جلسة تطبيق تاني على نفس الهوست.) */
const GUARD = self.FRA_SESSION;

async function readSessionFromTab(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'fra-read-session' });
    const s = GUARD.validSession(res && res.session);
    if (s) return s;
  } catch (e) { /* مفيش content script (تاب قديم قبل تثبيت الإضافة) — محتاج reload */ }
  return null;
}

/* جلسة التطبيق: من تاب مفتوح، أو بنفتح تاب في الخلفية ونقفله بعد ما نقرا */
async function appSessionFromTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: [APP_TABS] });
    for (const t of tabs) {
      const s = await readSessionFromTab(t.id);
      if (s) return { session: s, tabId: t.id, opened: false };
    }
  } catch (e) { /* تجاهل */ }
  let tempId = null;
  try {
    const tab = await chrome.tabs.create({ url: APP_URL, active: false });
    tempId = tab && tab.id;
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 700));
      const s = await readSessionFromTab(tempId);
      if (s) { try { await chrome.tabs.remove(tempId); } catch (e) {} return { session: s, tabId: null, opened: true }; }
    }
  } catch (e) { /* تجاهل */ }
  if (tempId != null) { try { await chrome.tabs.remove(tempId); } catch (e) {} }
  return { session: null };
}

/* ===== ميديا الريل: بنجيب رابط التشغيل من صفحة فيسبوك بجلسته، وبعدين ننزّل البايتات ===== */
function unescAll(v) {
  return String(v || '').replace(/\\u0025/g, '%').replace(/\\\//g, '/').replace(/\\u0026/g, '&').replace(/\\u003D/g, '=');
}

/* v183: رابط الميديا من صفحة الريل بجلسة المستخدم + غلاف + صلاحية + كاش */
async function resolveFbMediaDeep(url) {
  const cacheKey = 'fra.media.' + String(url || '');
  try {
    const got = await chrome.storage.local.get(cacheKey);
    const row = got && got[cacheKey];
    if (row && row.video && Number(row.exp || 0) > Date.now() + 30000) return Object.assign({}, row, { cached: true });
  } catch (e) { /* تجاهل */ }
  const first = await resolveFbMedia(url);
  let out = { ok: false, reason: 'no-media', status: first.status, video: first.video, audio: first.audio };
  // رابط مشاركة: بنقرا الصفحة ونطلع الرابط الأصلي منها ونعيد المحاولة
  if (!first.video) {
    try {
      const res = await fetch(url, { credentials: 'include' });
      const html = await res.text();
      const canon = (/"canonical":"([^"]+)"/.exec(html) || /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/.exec(html) || [])[1];
      if (canon) {
        const second = await resolveFbMedia(unescAll(canon));
        if (second.video) out = { ok: true, status: second.status, video: second.video, audio: second.audio, page: unescAll(canon) };
      }
    } catch (e) { /* تجاهل */ }
  } else {
    out = { ok: true, status: first.status, video: first.video, audio: first.audio, page: url };
  }
  if (!out.ok) return out;
  // الغلاف من صفحة الريل نفسها
  let poster = '';
  try {
    const res = await fetch(url, { credentials: 'include' });
    const html = await res.text();
    poster = unescAll((/"preferred_thumbnail":\{[^}]*"uri":"([^"]+)"/.exec(html) || /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/.exec(html) || [])[1] || '');
  } catch (e) { /* تجاهل */ }
  const exp = mediaExpiry(out.video);
  const row = { ok: true, video: out.video, audio: out.audio || '', poster: poster, exp: exp, page: out.page || url, via: 'ext' };
  try { await chrome.storage.local.set({ [cacheKey]: row }); } catch (e) { /* تجاهل */ }
  return row;
}

/* صلاحية رابط فيسبوك: وقت الانتهاء hex في باراميتر oe، وإلا ٤٥ دقيقة */
function mediaExpiry(src) {
  const now = Date.now();
  const m = /[?&]oe=([0-9a-fA-F]{8})(?:&|$)/.exec(String(src || ''));
  if (!m) return now + 45 * 60 * 1000;
  const at = parseInt(m[1], 16) * 1000;
  if (!at || at <= now) return now;
  return Math.min(at - 60000, now + 6 * 60 * 60 * 1000);
}

async function resolveFbMedia(url) {
  const res = await fetch(url, { credentials: 'include', headers: { 'Accept': 'text/html,application/xhtml+xml' } });
  const html = await res.text();
  const unesc = (v) => String(v || '').replace(/\\u0025/g, '%').replace(/\\\//g, '/').replace(/\\u0026/g, '&');
  const grab = (re) => {
    const m = html.match(re);
    return m ? unesc(m[1]) : '';
  };
  const video = grab(/"playable_url_quality_hd":"([^"]+)"/) || grab(/"playable_url":"([^"]+)"/) ||
    grab(/"browser_native_hd_url":"([^"]+)"/) || grab(/"browser_native_sd_url":"([^"]+)"/) ||
    grab(/<meta[^>]+property="og:video:url"[^>]+content="([^"]+)"/) || grab(/<meta[^>]+property="og:video"[^>]+content="([^"]+)"/);
  const audio = grab(/"audio_playable_url":"([^"]+)"/);
  // فيسبوك بقى بيقدّم الريل كـDASH: مسار فيديو لوحده (tag=dash_…) + مسار صوت منفصل.
  // الرابط اللي بنجيبه من غير صوت، فلازم نقول ده بصراحة بدل ما المشغل يطلع ساكت.
  const dashOnly = /dash/i.test(video) && !audio;
  const progressive = /progressive|\.mp4/i.test(video) && !/dash/i.test(video);
  return { status: res.status, video: video, audio: audio, progressive: progressive, dashOnly: dashOnly, htmlLength: html.length };
}

async function fetchMediaBytes(url, tabId, reqId) {
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) return { ok: false, reason: 'http-' + res.status, message: 'السيرفر رفض تنزيل الفيديو' };
  const total = Number(res.headers.get('content-length') || 0);
  if (total && total > 140 * 1024 * 1024) return { ok: false, reason: 'too-large', message: 'الفيديو أكبر من 140 ميجا' };
  if (!res.body || !res.body.getReader) {
    const buf = await res.arrayBuffer();
    return { ok: true, bytes: buf, mime: res.headers.get('content-type') || 'video/mp4' };
  }
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  let last = 0;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    chunks.push(step.value);
    loaded += step.value.length;
    if (loaded > 140 * 1024 * 1024) return { ok: false, reason: 'too-large', message: 'الفيديو أكبر من 140 ميجا' };
    const now = Date.now();
    if (tabId != null && now - last > 300) {
      last = now;
      chrome.tabs.sendMessage(tabId, { type: 'fra-media-progress', reqId: reqId, loaded: loaded, total: total, stage: 'download' }).catch(() => {});
    }
  }
  const all = new Uint8Array(loaded);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.length; }
  return { ok: true, bytes: all, mime: res.headers.get('content-type') || 'video/mp4', size: loaded };
}

/* رسائل الإضافة بتمر JSON، فمينفعش نبعت Uint8Array زي ما هو — بنقطّعه base64 على دفعات */
function b64(u8) {
  let s = '';
  const STEP = 0x8000;
  for (let i = 0; i < u8.length; i += STEP) {
    s += String.fromCharCode.apply(null, u8.subarray(i, i + STEP));
  }
  return btoa(s);
}

const MEDIA_CHUNK = 1024 * 1024;

async function shipBytes(tabId, reqId, bytes) {
  if (tabId == null || !bytes || !bytes.length) return false;
  for (let off = 0; off < bytes.length; off += MEDIA_CHUNK) {
    const part = bytes.subarray(off, off + MEDIA_CHUNK);
    await chrome.tabs.sendMessage(tabId, { type: 'fra-media-chunk', reqId: reqId, data: b64(part) });
  }
  return true;
}

async function prepareMedia(url, tabId, reqId) {
  const info = await resolveFbMedia(url);
  if (!info.video) {
    return { ok: false, reason: 'no-source', message: 'مقدرتش ألاقي رابط الفيديو في الصفحة (' + info.status + ')' };
  }
  if (info.audio && !info.progressive) {
    // مسار الصوت منفصل: بننزّل الفيديو بس ونقول بصراحة إن الصوت مش معاه
    const v = await fetchMediaBytes(info.video, tabId, reqId);
    if (!v.ok) return v;
    return Object.assign({}, v, { hasAudio: false, source: 'video-only' });
  }
  const v = await fetchMediaBytes(info.video, tabId, reqId);
  if (!v.ok) return v;
  // dashOnly = المسار اللي جبناه فيديو بس (DASH) — الصوت مسار تاني مش بنجيبه
  return Object.assign({}, v, { hasAudio: !info.dashOnly, source: info.dashOnly ? 'video-only' : 'progressive' });
}

/* v139: الميديا بتتطلب من تاب الأرشيف بس، وللنطاقات المسموحة بس —
   كده أي صفحة تانية (أو سكربت اتزرع في صفحة) ما يقدرش يستخدم الإضافة كوسيط لجلب فيسبوك/يوتيوب. */
const MEDIA_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(facebook\.com|fbcdn\.net|youtube\.com|youtu\.be)\/[^\s]*$/i;

function fromArchiveTab(sender) {
  const url = (sender && sender.tab && sender.tab.url) || '';
  return /^https:\/\/mahmoud-gala-dev\.github\.io\/fb-reels-archive\//.test(url);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.type === 'fra-fetch-media') {
    const tabId = sender && sender.tab ? sender.tab.id : null;
    if (!fromArchiveTab(sender)) { reply({ ok: false, reason: 'forbidden', message: '' }); return true; }
    if (!MEDIA_HOSTS.test(String(msg.url || ''))) { reply({ ok: false, reason: 'bad-url', message: '' }); return true; }
    prepareMedia(msg.url, tabId, msg.reqId).then(async (res) => {
      if (!res || !res.ok) { reply(res || { ok: false, reason: 'unknown', message: '' }); return; }
      try {
        const shipped = await shipBytes(tabId, msg.reqId, res.bytes);
        reply({ ok: true, chunked: shipped, mime: res.mime, size: res.size || (res.bytes ? res.bytes.length : 0), hasAudio: !!res.hasAudio, source: res.source || '' });
      } catch (e) {
        reply({ ok: false, reason: 'transfer', message: 'نقل الفيديو للصفحة فشل' });
      }
    }).catch((e) => reply({ ok: false, reason: 'fetch', message: String((e && e.message) || e) }));
    return true;
  }
  if (msg && msg.type === 'fra-session-cleared') {
    // خروج من الأرشيف = الإضافة تمسح نسختها، والباقي يتبعت للبانل لو مفتوح
    chrome.storage.local.remove('fra.ext.session').then(() => {
      chrome.runtime.sendMessage({ type: 'fra-session-cleared' }).catch(() => {});
      reply({ ok: true });
    }).catch(() => reply({ ok: false }));
    return true;
  }
  if (msg && msg.type === 'fra-app-session') {
    appSessionFromTabs().then(reply);
    return true;
  }
  if (msg && msg.type === 'fra-resolve-media') {
    const version = (function () { try { return String((chrome.runtime.getManifest() || {}).version || ''); } catch (e) { return ''; } })();
    (async () => {
      // ١) هل المتصفح أصلاً داخل فيسبوك؟ (كوكي c_user = جلسة)
      let hasSession = false;
      try {
        const ck = await chrome.cookies.get({ url: 'https://www.facebook.com/', name: 'c_user' });
        hasSession = !!(ck && ck.value);
      } catch (e) { hasSession = false; }
      if (!hasSession) return { ok: false, reason: 'no-fb-session', extVersion: version };
      // ٢) الحل نفسه
      const r = await resolveFbMediaDeep(msg.url);
      if (r && r.ok && r.video) return Object.assign({}, r, { extVersion: version });
      // ٣) ليه فشل؟ login wall ولا ريل مش متاح
      let loginWall = false;
      try {
        const res = await fetch(msg.url, { credentials: 'include' });
        const html = await res.text();
        loginWall = /id="login_form"|"login_page"|name="login_form"/.test(html) && !/"playable_url"/.test(html);
      } catch (e) { /* تجاهل */ }
      return { ok: false, reason: loginWall ? 'login-wall' : 'no-media', extVersion: version, status: r && r.status };
    })().then((r) => reply(r)).catch((e) => reply({ ok: false, reason: 'error', message: String((e && e.message) || e), extVersion: version }));
    return true;
  }
  if (msg && msg.type === 'fra-archive-state') {
    archiveTab().then((tab) => {
      if (!tab) { reply({ ok: false, reason: 'no-tab' }); return; }
      try {
        chrome.tabs.sendMessage(tab.id, { type: 'fra-read-state' }, (res) => {
          if (chrome.runtime.lastError || !res) reply({ ok: false, reason: 'no-answer' });
          else reply(res);
        });
      } catch (e) { reply({ ok: false, reason: 'no-answer' }); }
    });
    return true;
  }
  if (msg && msg.type === 'fra-archive-refresh') {
    archiveTab().then((tab) => {
      if (!tab) { reply({ ok: false, reason: 'no-tab' }); return; }
      if (String(tab.url || '').indexOf('#/watch/') > -1) { reply({ ok: false, reason: 'watching' }); return; }
      try {
        chrome.tabs.reload(tab.id, () => {
          if (chrome.runtime.lastError) reply({ ok: false, reason: 'reload-failed' });
          else reply({ ok: true });
        });
      } catch (e) { reply({ ok: false, reason: 'reload-failed' }); }
    });
    return true;
  }
  if (!msg || msg.type !== 'fra-pending') return;
  chrome.storage.local.get('fra.ext.pending.' + msg.token).then((all) => {
    reply((all && all['fra.ext.pending.' + msg.token]) || null);
  }).catch(() => reply(null));
  return true;
});
