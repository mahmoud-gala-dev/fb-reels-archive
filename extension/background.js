/* أرشيف ريلز — service worker: قائمة الكليك يمين + استخراج العنوان والمصغرة من الصفحة */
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
  if (!thumb) {
    // مفيش og:image (فيسبوك بيمنعها للزائر) — بناخد أكبر صورة ظاهرة في الصفحة
    let best = null;
    let bestArea = 0;
    document.querySelectorAll('img').forEach((im) => {
      const src = im.currentSrc || im.src || '';
      const w = im.naturalWidth || 0;
      const h = im.naturalHeight || 0;
      if (!/^https?:/i.test(src) || w < 200 || h < 100) return;
      if (w * h > bestArea) { best = src; bestArea = w * h; }
    });
    if (best) { thumb = best; thumbSource = 'largest-image'; }
  }
  if (!thumb && ytId) { thumb = 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg'; thumbSource = 'youtube-id'; }

  return { url: (canon && canon.href) || href, title: title, titleSource: titleSource, thumb: thumb, thumbSource: thumbSource, ytId: ytId, fbId: fbId, host: host };
}

function openPanel(data) {
  const token = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  chrome.storage.session.set({ ['fra.ext.pending.' + token]: data }).then(() => {
    chrome.windows.create({
      url: chrome.runtime.getURL('panel.html?token=' + token),
      type: 'popup',
      width: 430,
      height: 640
    });
  });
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
  }
  openPanel(data);
});

chrome.action.onClicked.addListener(async (tab) => {
  let data = { url: (tab && tab.url) || '', title: '', titleSource: 'none', thumb: '', thumbSource: '' };
  try {
    if (tab && tab.id) {
      const res = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: fraExtract });
      if (res && res[0] && res[0].result) data = res[0].result;
    }
  } catch (e) { data.error = String((e && e.message) || e); }
  openPanel(data);
});

const APP_TABS = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/*';
const APP_URL = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/';

/* بتتنفّذ جوه تاب الأرشيف: بتقرا الجلسة من localStorage أو IndexedDB */
function readSessionInPage() {
  const pick = (obj) => (obj && obj.access_token && obj.user_id ? obj : null);
  try {
    const direct = pick(JSON.parse(localStorage.getItem('fra.sb.session.v1') || 'null'));
    if (direct) return direct;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      try {
        const v = JSON.parse(localStorage.getItem(k) || 'null');
        const s = pick(v);
        if (s) return s;
        if (v && typeof v === 'object') {
          for (const kk of Object.keys(v)) { const s2 = pick(v[kk]); if (s2) return s2; }
        }
      } catch (e) { /* مش JSON */ }
    }
  } catch (e) { /* تجاهل */ }
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v || null); } };
    setTimeout(() => finish(null), 1500);
    try {
      if (!indexedDB || !indexedDB.databases) return finish(null);
      indexedDB.databases().then((dbs) => {
        const names = (dbs || []).map((d) => d.name).filter(Boolean);
        let i = 0;
        const next = () => {
          if (i >= names.length) return finish(null);
          const name = names[i++];
          const req = indexedDB.open(name);
          req.onerror = next;
          req.onsuccess = () => {
            const db = req.result;
            const stores = Array.from(db.objectStoreNames);
            let j = 0;
            const nextStore = () => {
              if (j >= stores.length) { db.close(); return next(); }
              const st = stores[j++];
              try {
                const tx = db.transaction(st, 'readonly');
                const all = tx.objectStore(st).getAll();
                all.onerror = nextStore;
                all.onsuccess = () => {
                  const rows = all.result || [];
                  for (const r of rows) {
                    const s = pick(r) || (r && typeof r === 'object' ? pick(r.session) : null);
                    if (s) { db.close(); return finish(s); }
                  }
                  nextStore();
                };
              } catch (e) { nextStore(); }
            };
            nextStore();
          };
        };
        next();
      }).catch(() => finish(null));
    } catch (e) { finish(null); }
  });
}

async function readSessionFromTab(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'fra-read-session' });
    if (res && res.session && res.session.access_token) return res.session;
  } catch (e) { /* مفيش content script (تاب قديم) — بنقرا بالحقن */ }
  try {
    const out = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: readSessionInPage });
    const s = out && out[0] && out[0].result;
    if (s && s.access_token) return s;
  } catch (e) { /* تجاهل */ }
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
  const progressive = /progressive|\.mp4/i.test(video) && !/dash/i.test(video);
  return { status: res.status, video: video, audio: audio, progressive: progressive, htmlLength: html.length };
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
  return Object.assign({}, v, { hasAudio: true, source: 'progressive' });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.type === 'fra-fetch-media') {
    const tabId = sender && sender.tab ? sender.tab.id : null;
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
  if (msg && msg.type === 'fra-app-session') {
    appSessionFromTabs().then(reply);
    return true;
  }
  if (!msg || msg.type !== 'fra-pending') return;
  chrome.storage.session.get('fra.ext.pending.' + msg.token).then((all) => {
    reply((all && all['fra.ext.pending.' + msg.token]) || null);
  });
  return true;
});
