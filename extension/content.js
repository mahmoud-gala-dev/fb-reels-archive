/* أرشيف ريلز — content script على أصل التطبيق:
   1) بيسلّم جلسة الأرشيف للإضافة.
   2) بيدّي الصفحة ميديا الريل كـblob (بعد ما الخلفية تنزّلها بصلاحيتها) عشان مشغل <video> كامل بشريط تقديم. */
(function () {
  'use strict';
  const GUARD = self.FRA_SESSION;
  const KEY = GUARD.KEY;

  // بنعلن وجود الإضافة للصفحة
  try {
    document.documentElement.setAttribute('data-fra-ext', '1');
    window.postMessage({ type: 'fra-ext-present' }, location.origin);
  } catch (e) { /* تجاهل */ }

  // دفعات الميديا: بنجمّعها هنا وبعدين نعمل blob في أصل الصفحة
  const inbox = {};
  function takeParts(reqId) {
    const list = inbox[reqId] || [];
    delete inbox[reqId];
    return list;
  }
  function b64ToBytes(data) {
    const bin = atob(data);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (!msg) return;
    if (msg.type === 'fra-media-chunk') {
      (inbox[msg.reqId] = inbox[msg.reqId] || []).push(msg.data);
      reply({ ok: true });
      return true;
    }
    if (msg.type === 'fra-read-session') {
      // أصل الأرشيف بالظبط + المفتاح بالظبط + توكن المشروع بالظبط، وإلا مفيش جلسة
      let session = null;
      if (GUARD.onArchive(location)) {
        try { session = GUARD.validSession(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { session = null; }
      }
      reply({ session: session });
      return true;
    }
    if (msg.type === 'fra-media-progress') {
      window.postMessage({ type: 'fra-media-progress', reqId: msg.reqId, loaded: msg.loaded, total: msg.total, stage: msg.stage }, location.origin);
      reply({ ok: true });
      return true;
    }
  });

  // خروج من التطبيق: نبلّغ الخلفية تمسح نسختها من الجلسة
  function tellCleared() {
    try { chrome.runtime.sendMessage({ type: 'fra-session-cleared' }).catch(() => {}); } catch (e) { /* تجاهل */ }
  }
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.type !== 'fra-app-signed-out') return;
    tellCleared();
  });
  window.addEventListener('storage', (ev) => {
    if (ev && ev.key === KEY && !ev.newValue) tellCleared();
  });

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.type !== 'fra-media-request') return;
    const reqId = ev.data.reqId;
    const url = ev.data.url;
    window.postMessage({ type: 'fra-media-progress', reqId: reqId, stage: 'resolve', loaded: 0, total: 0 }, location.origin);
    chrome.runtime.sendMessage({ type: 'fra-fetch-media', url: url, reqId: reqId })
      .then((res) => {
        if (!res || !res.ok) {
          takeParts(reqId);
          window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: (res && res.reason) || 'unknown', message: (res && res.message) || '' }, location.origin);
          return;
        }
        const chunks = res.chunked ? takeParts(reqId) : [];
        if (res.chunked && !chunks.length) {
          window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'transfer', message: 'الفيديو مجاش كامل' }, location.origin);
          return;
        }
        let parts;
        try {
          parts = res.chunked ? chunks.map(b64ToBytes) : [new Uint8Array(res.bytes || [])];
        } catch (e) {
          window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'transfer', message: 'ملف الفيديو وصل تالف' }, location.origin);
          return;
        }
        const blob = new Blob(parts, { type: res.mime || 'video/mp4' });
        if (res.size && blob.size !== res.size) {
          window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'transfer', message: 'الفيديو مجاش كامل (' + blob.size + ' من ' + res.size + ' بايت)' }, location.origin);
          return;
        }
        window.postMessage({ type: 'fra-media-ready', reqId: reqId, blobUrl: URL.createObjectURL(blob), mime: res.mime || 'video/mp4', size: blob.size, hasAudio: !!res.hasAudio, source: res.source || '' }, location.origin);
      })
      .catch((e) => {
        window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'bridge', message: String((e && e.message) || e) }, location.origin);
      });
  });
})();
