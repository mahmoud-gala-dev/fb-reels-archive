/* أرشيف ريلز — content script على أصل التطبيق:
   1) بيسلّم جلسة الأرشيف للإضافة.
   2) بيدّي الصفحة ميديا الريل كـblob (بعد ما الخلفية تنزّلها بصلاحيتها) عشان مشغل <video> كامل بشريط تقديم. */
(function () {
  'use strict';
  const GUARD = self.FRA_SESSION;
  const KEY = GUARD.KEY;

  // بنعلن وجود الإضافة للصفحة، وبنكرر الإعلان — الصفحة بتفتكر الإضافة حيّة بآخر إعلان شافته
  const EXT_VERSION = (function () {
    try { return String((chrome.runtime.getManifest() || {}).version || ''); } catch (e) { return ''; }
  })();

  function announce() {
    try {
      document.documentElement.setAttribute('data-fra-ext', '1');
      document.documentElement.setAttribute('data-fra-ext-version', EXT_VERSION);
      window.postMessage({ type: 'fra-ext-present' }, location.origin);
    } catch (e) { /* تجاهل */ }
  }
  announce();
  setInterval(announce, 4000);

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
    if (msg.type === 'fra-read-state') {
      // v182: الحقيقة هي store التطبيق نفسه (localStorage fra.v3) — مش نسخة السحابة
      let out = { ok: false, reason: 'no-state' };
      if (GUARD.onArchive(location)) {
        try {
          const raw = localStorage.getItem('fra.v3') || localStorage.getItem('fra.v2') || '';
          const st = JSON.parse(raw || 'null');
          if (st && typeof st === 'object') {
            const counts = {};
            (st.entries || []).forEach((e) => {
              (Array.isArray(e && e.tags) ? e.tags : []).forEach((t) => {
                const k = String(t || '').trim();
                if (k) counts[k] = (counts[k] || 0) + 1;
              });
            });
            const meta = st.tagMeta && typeof st.tagMeta === 'object' ? st.tagMeta : {};
            const tags = Object.keys(counts).map((k) => ({
              key: k,
              name: (meta[k] && meta[k].name) || k,
              color: (meta[k] && meta[k].color) || '',
              hidden: !!(meta[k] && meta[k].hidden),
              count: counts[k]
            }));
            Object.keys(meta).forEach((k) => {
              if (!counts[k]) tags.push({ key: k, name: (meta[k] && meta[k].name) || k, color: (meta[k] && meta[k].color) || '', hidden: !!(meta[k] && meta[k].hidden), count: 0 });
            });
            out = {
              ok: true,
              savedAt: (st.meta && st.meta.lastChangeAt) || '',
              entries: (st.entries || []).length,
              tags: tags,
              folders: (Array.isArray(st.folders) ? st.folders : []).filter((f) => f && f.id && f.name).map((f) => ({ id: f.id, name: f.name })),
              sections: (Array.isArray(st.sections) ? st.sections : []).filter((f) => f && f.id && f.name).map((f) => ({ id: f.id, name: f.name }))
            };
          }
        } catch (e) { out = { ok: false, reason: 'bad-state' }; }
      }
      reply(out);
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
    if (!ev.data || ev.data.type !== 'fra-app-signed-out') return;
    tellCleared();
  });
  window.addEventListener('storage', (ev) => {
    if (ev && ev.key === KEY && !ev.newValue) tellCleared();
  });

  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d) return;
    // v154: «إنت موجودة؟» — الصفحة بتسأل الأول قبل ما تستنى دقيقة كاملة على الفاضي.
    // ملاحظة: مقارنة ev.source بـwindow مش موثوقة جوه الـisolated world، فبنعتمد على شكل الرسالة بس.
    if (d.type === 'fra-ping') {
      window.postMessage({ type: 'fra-pong', reqId: d.reqId, version: EXT_VERSION }, location.origin);
      return;
    }
    // v183: الصفحة بتطلب من الإضافة تجيب رابط الميديا نفسه (بجلسة فيسبوك بتاعته)
    if (d.type === 'fra-resolve-media') {
      const rid = d.reqId;
      Promise.resolve(chrome.runtime.sendMessage({ type: 'fra-resolve-media', url: d.url }))
        .then((res) => window.postMessage({ type: 'fra-resolve-media-ok', reqId: rid, data: res || { ok: false, reason: 'no-answer' } }, location.origin))
        .catch((e) => window.postMessage({ type: 'fra-resolve-media-ok', reqId: rid, data: { ok: false, reason: 'bridge', message: String((e && e.message) || e) } }, location.origin));
      return;
    }
    if (d.type !== 'fra-media-request') return;
    const reqId = d.reqId;
    const url = d.url;
    window.postMessage({ type: 'fra-media-progress', reqId: reqId, stage: 'resolve', loaded: 0, total: 0 }, location.origin);
    // لو الإضافة اتحدّثت والصفحة قديمة، sendMessage بيرمي فورًا ومحدش بيرد — بنحوّل ده لرسالة واضحة
    let sent = null;
    try {
      sent = chrome.runtime.sendMessage({ type: 'fra-fetch-media', url: url, reqId: reqId });
    } catch (e) {
      window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'context', message: String((e && e.message) || e) }, location.origin);
      return;
    }
    // سقف زمني: لو مفيش رد خالص، بنقول للصفحة بدل ما تعلّق
    const guard = setTimeout(() => {
      window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: 'timeout', message: '' }, location.origin);
    }, 4500);
    Promise.resolve(sent)
      .then((res) => {
        clearTimeout(guard);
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
        clearTimeout(guard);
        const msg = String((e && e.message) || e);
        const ctx = /context invalidated|Extension context/i.test(msg);
        window.postMessage({ type: 'fra-media-error', reqId: reqId, reason: ctx ? 'context' : 'bridge', message: msg }, location.origin);
      });
  });
})();
