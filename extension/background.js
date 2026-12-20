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

  let title = '';
  if (/youtube\.com$/.test(host.replace(/^www\./, ''))) {
    const h1 = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1 yt-formatted-string, #title h1');
    if (h1) title = (h1.textContent || '').trim();
    if (!title) title = meta('meta[name="title"]');
  }
  if (!title) title = meta('meta[property="og:title"]') || meta('meta[name="twitter:title"]') || (document.title || '');
  title = title
    .replace(/\s*[-–|]\s*(YouTube|Facebook)\s*$/i, '')
    .replace(/^[\d.,]+[KM]?\s*(views?|reactions?)\b[^|]*\|\s*/i, '')
    .replace(/^\(\d+\+?\)\s*/,'')
    .trim();
  // عناوين فيسبوك بتبقى «Facebook» أو «(20+) Facebook» أو فاضية — مش عنوان فيديو
  const junk = /^(facebook|reels?|watch|video|فيديو|ريلز?)$/i;
  if (!title || junk.test(title)) {
    const node = document.querySelector('[data-ad-preview="message"], div[dir="auto"] span, h1 span');
    const text = node ? String(node.textContent || '').trim() : '';
    title = text && text.length > 3 && text.length < 300 && !junk.test(text) ? text : '';
  }
  if (!title) title = '';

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

  return { url: (canon && canon.href) || href, title: title, thumb: thumb, thumbSource: thumbSource, ytId: ytId, fbId: fbId, host: host };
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
  let data = { url: url, title: '', thumb: '', thumbSource: '', host: '' };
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
  let data = { url: (tab && tab.url) || '', title: '', thumb: '', thumbSource: '' };
  try {
    if (tab && tab.id) {
      const res = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: fraExtract });
      if (res && res[0] && res[0].result) data = res[0].result;
    }
  } catch (e) { data.error = String((e && e.message) || e); }
  openPanel(data);
});

const APP_TABS = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/*';

/* بنجيب جلسة التطبيق من تاب الأرشيف المفتوح — مفيش تسجيل دخول تاني */
async function appSessionFromTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: [APP_TABS] });
    for (const t of tabs) {
      try {
        const res = await chrome.tabs.sendMessage(t.id, { type: 'fra-read-session' });
        if (res && res.session && res.session.access_token) return { session: res.session, tabId: t.id };
      } catch (e) { /* التاب مفتوح قبل تركيب الإضافة — محتاج ريلود */ }
    }
  } catch (e) { /* تجاهل */ }
  return { session: null };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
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
