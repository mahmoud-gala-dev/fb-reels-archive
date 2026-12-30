/* أرشيف ريلز — شبكة الإضافة: دخول واحد، جلسة في chrome.storage.local، وحفظ بنفس شكل صفوف التطبيق.
   المنطق النقي (توحيد الرابط، شكل الصف) بيتاخد من core.js و cloud-core.js بتوع التطبيق نفسه. */
(function (root) {
  'use strict';
  const CFG = root.FRA_EXT_CONFIG || { url: '', anonKey: '' };
  const SKEY = 'fra.ext.session';

  const hasExt = () => !!(root.chrome && chrome.storage && chrome.storage.local);
  const store = {
    get(key) {
      if (hasExt()) return chrome.storage.local.get(key).then((o) => (o ? o[key] : null));
      try { return Promise.resolve(JSON.parse(localStorage.getItem(key) || 'null')); } catch (e) { return Promise.resolve(null); }
    },
    set(key, val) {
      if (hasExt()) return chrome.storage.local.set({ [key]: val });
      try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* تجاهل */ }
      return Promise.resolve();
    }
  };

  const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(CFG.url || '') && (CFG.anonKey || '').length > 20;

  /* ===== جلسة الأرشيف ===== */
  const APP_KEY = 'fra.sb.session.v1';
  const GUARD = root.FRA_SESSION;
  const check = (s) => (GUARD ? GUARD.validSession(s) : (s && s.access_token ? s : null));

  /** جلسة التطبيق: من تاب الأرشيف المفتوح (content script) أو من نفس الأصل لو إحنا صفحة عليه */
  async function appSession() {
    if (hasExt() && root.chrome.runtime && root.chrome.runtime.sendMessage) {
      try {
        const res = await root.chrome.runtime.sendMessage({ type: 'fra-app-session' });
        return check(res && res.session);
      } catch (e) { /* مفيش تاب للأرشيف */ }
      return null;
    }
    try {
      const raw = root.localStorage ? root.localStorage.getItem(APP_KEY) : null;
      const s = raw ? JSON.parse(raw) : null;
      return check(s);
    } catch (e) { return null; }
  }

  /** أحسن جلسة متاحة: اللي في الإضافة أو اللي في الأرشيف، الأحدث تفعيلًا */
  async function current() {
    let mine = check(await session());
    if (!mine && (await session())) await setSession(null);   // نسخة قديمة/غريبة تتشال
    const app = await appSession();
    let best = mine || null;
    let fromApp = false;
    if (app && (!mine || Number(app.expires_at || 0) > Number(mine.expires_at || 0))) { best = app; fromApp = true; }
    // بنخزّنها في الإضافة كمان، فبعد كده بتتجدد لوحدها ومحتاجش تاب الأرشيف تاني
    if (best) await setSession(best);
    return best ? { session: best, fromApp: fromApp } : null;
  }

  async function session() { return check(await store.get(SKEY)); }
  async function setSession(s) { await store.set(SKEY, s || null); }
  async function signedIn() { const c = await current(); return !!(c && c.session && c.session.access_token && c.session.user_id); }

  function headers(s) {
    return {
      apikey: CFG.anonKey,
      Authorization: 'Bearer ' + ((s && s.access_token) || CFG.anonKey),
      'Content-Type': 'application/json'
    };
  }

  async function req(path, opts) {
    const o = opts || {};
    const s = o.session || (await session());
    try {
      const res = await fetch(CFG.url + path, {
        method: o.method || 'GET',
        headers: Object.assign(headers(s), o.headers || {}),
        body: o.body === undefined ? undefined : JSON.stringify(o.body)
      });
      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
      return { ok: res.ok, status: res.status, json: json, text: text };
    } catch (e) {
      return { ok: false, status: 0, reason: 'network', message: String((e && e.message) || e) };
    }
  }

  async function signIn(email, password) {
    if (!configured()) return { ok: false, reason: 'not-configured' };
    if (!email || !password) return { ok: false, reason: 'missing-fields' };
    let res;
    try {
      res = await fetch(CFG.url + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: CFG.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: password })
      });
    } catch (e) {
      return { ok: false, reason: 'network', message: String((e && e.message) || e) };
    }
    const j = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, reason: res.status === 400 ? 'bad-credentials' : 'http-' + res.status, message: (j && (j.error_description || j.msg || j.message)) || '' };
    }
    const s = {
      access_token: j.access_token,
      refresh_token: j.refresh_token,
      expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000,
      user_id: (j.user && j.user.id) || '',
      email: (j.user && j.user.email) || email
    };
    await setSession(s);
    return { ok: true, session: s };
  }

  /* نفس قاعدة التطبيق: فشل شبكة أو 5xx مش خروج، والجلسة بتفضل لحد رفض قاطع من السيرفر */
  let issue = null;
  function markTransient(reason) {
    const tries = ((issue && issue.tries) || 0) + 1;
    const delay = Math.min(300000, 30000 * Math.pow(2, Math.min(tries - 1, 4)));
    issue = { kind: 'offline', at: Date.now(), tries: tries, nextAt: Date.now() + delay, reason: reason || 'network' };
    return issue;
  }
  function issueState() { return issue; }
  function retryInMs() { return issue ? Math.max(0, Number(issue.nextAt || 0) - Date.now()) : 0; }

  async function refresh() {
    const s = await session();
    if (!s || !s.refresh_token) return { ok: false, reason: 'no-session' };
    let res = null;
    try {
      res = await fetch(CFG.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: CFG.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
    } catch (e) {
      markTransient('network');
      return { ok: false, reason: 'offline', keep: true };
    }
    const j = await res.json().catch(() => null);
    if (!res.ok || !j || !j.access_token) {
      const msg = String((j && (j.error_description || j.error || j.msg || j.message)) || '');
      const authoritative = (res.status === 400 || res.status === 401 || res.status === 403) && /invalid|expired|revoked|not found|missing/i.test(msg);
      if (!authoritative) {
        markTransient('http-' + res.status);
        return { ok: false, reason: 'offline', keep: true, status: res.status, message: msg };
      }
      await setSession(null);
      issue = null;
      return { ok: false, reason: 'refresh-failed', rejected: true, status: res.status, message: msg };
    }
    issue = null;
    const next = Object.assign({}, s, {
      access_token: j.access_token,
      refresh_token: j.refresh_token || s.refresh_token,
      expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000
    });
    await setSession(next);
    return { ok: true, session: next };
  }

  async function ensure() {
    const cur = await current();
    const s = cur && cur.session;
    if (!s) return { ok: false, reason: 'no-session' };
    if (Number(s.expires_at) - Date.now() > 60000) return { ok: true, session: s };
    if (issue && Date.now() < Number(issue.nextAt || 0)) return { ok: false, reason: 'offline', keep: true, retryIn: retryInMs() };
    return await refresh();
  }

  async function signOut() { await setSession(null); }

  /* v180: تاجات الأرشيف الحقيقية = جدول tags (الاسم/اللون/الإخفاء) + كل التاجات اللي
     مستخدمة في الريلز (عشان اللي في الأرشيف أكتر من جدول tagMeta)، ومعاها العدّاد. */
  async function listTags() {
    const r = await req('/rest/v1/tags?select=key,name,color,hidden&order=key.asc');
    if (!r.ok) return { ok: false, reason: r.reason || 'http-' + r.status, status: r.status };
    const meta = Array.isArray(r.json) ? r.json : [];
    const counts = {};
    const reels = await req('/rest/v1/reels?select=tags');
    if (reels.ok && Array.isArray(reels.json)) {
      reels.json.forEach((row) => {
        (Array.isArray(row.tags) ? row.tags : []).forEach((t) => {
          const k = String(t || '').trim();
          if (k) counts[k] = (counts[k] || 0) + 1;
        });
      });
    }
    const byKey = new Map();
    meta.forEach((t) => {
      const key = String(t.key || '').trim();
      if (!key) return;
      byKey.set(key, { key: key, name: t.name || key, color: t.color || '', hidden: !!t.hidden, count: counts[key] || 0 });
    });
    Object.keys(counts).forEach((key) => {
      if (!byKey.has(key)) byKey.set(key, { key: key, name: key, color: '', hidden: false, count: counts[key] });
    });
    const tags = Array.from(byKey.values())
      .filter((t) => !t.hidden)
      .sort((a, b) => (b.count - a.count) || a.key.localeCompare(b.key));
    return { ok: true, tags: tags, fromArchive: true };
  }

  async function listFolders() {
    const r = await req('/rest/v1/folders?select=id,name&order=name.asc');
    if (!r.ok) return { ok: false, reason: r.reason || 'http-' + r.status };
    return { ok: true, folders: Array.isArray(r.json) ? r.json : [] };
  }

  async function listSections() {
    const r = await req('/rest/v1/sections?select=id,name&order=name.asc');
    if (!r.ok) return { ok: false, reason: r.reason || 'http-' + r.status };
    return { ok: true, sections: Array.isArray(r.json) ? r.json : [] };
  }

  async function createFolder(name) {
    const auth = await ensure();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    const clean = String(name || '').trim();
    if (!clean) return { ok: false, reason: 'empty' };
    const row = { id: 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: clean, created_at: new Date().toISOString(), user_id: auth.session.user_id };
    const r = await req('/rest/v1/folders?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: [row], session: auth.session });
    if (!r.ok) return { ok: false, reason: 'http-' + r.status, message: r.text };
    return { ok: true, folder: { id: row.id, name: clean } };
  }

  async function createSection(name) {
    const auth = await ensure();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    const clean = String(name || '').trim();
    if (!clean) return { ok: false, reason: 'empty' };
    const row = { id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: clean, created_at: new Date().toISOString(), user_id: auth.session.user_id };
    const r = await req('/rest/v1/sections?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: [row], session: auth.session });
    if (!r.ok) return { ok: false, reason: 'http-' + r.status, message: r.text };
    return { ok: true, section: { id: row.id, name: clean } };
  }

  /* v180: المصغرة الحقيقية للريل — نفس مصدر التطبيق (og:image من صفحة الريل عن طريق jina).
     لو مفيش، بنرجع '' (والبانل يعرض placeholder محايد) بدل أي فريم عشوائي. */
  async function fetchPoster(url) {
    try {
      const info = root.FRA.normalizeUrl(url || '');
      if (!info || !info.ok) return '';
      const target = root.FRA.fbEmbedTarget ? root.FRA.fbEmbedTarget(info.url) : null;
      const page = (target && target.ok && target.href) ? target.href : info.url;
      const res = await fetch('https://r.jina.ai/' + page, { headers: { 'X-Return-Format': 'html' } });
      if (!res.ok) return '';
      const html = await res.text();
      const m = /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i.exec(html) ||
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(html);
      return m ? m[1] : '';
    } catch (e) { return ''; }
  }

  /** حفظ عنصر جديد — نفس شكل صف التطبيق بالحرف (entryToRow من cloud-core.js) */
  async function saveItem(input) {
    if (!configured()) return { ok: false, reason: 'not-configured' };
    const auth = await ensure();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    const info = root.FRA.normalizeUrl(input.url || '');
    if (!info || !info.ok) return { ok: false, reason: 'bad-url' };
    const now = new Date().toISOString();
    const thumb = String(input.thumb || '');
    const entry = root.FRA.makeEntry({
      url: info.url,
      title: input.title || '',
      desc: input.desc || '',
      tags: Array.isArray(input.tags) ? input.tags : [],
    }, now);
    if (!entry) return { ok: false, reason: 'bad-url' };
    entry.posterUrl = /^https?:\/\//i.test(thumb) && thumb.length < 2048 ? thumb : '';
    // v180: الفولدر/القسم/الملاحظات كمان — البانل بقى جسر كامل للأرشيف
    entry.folderId = String(input.folderId || '');
    entry.sectionId = String(input.sectionId || '');
    if (input.notes) entry.comments = [{ id: 'c_' + now, text: String(input.notes).slice(0, 4000), createdAt: now }];
    const row = root.FRA_CLOUD_CORE.entryToRow(entry);
    row.user_id = auth.session.user_id;
    row.rev = 1; // نفس بداية التطبيق، عشان الدمج مايتلخبطش

    const ins = await req('/rest/v1/reels?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: [row],
      session: auth.session
    });

    if (!ins.ok) {
      // الرابط موجود بالفعل (فهرس unique على user_id+url) — بنحدّث الصف القديم بدل ما نفشل
      const dup = ins.status === 409 || /duplicate|unique/i.test(ins.text || '');
      if (!dup) return { ok: false, reason: 'http-' + ins.status, message: (ins.json && ins.json.message) || ins.text };
      const found = await req('/rest/v1/reels?select=id,rev,title,tags&url=eq.' + encodeURIComponent(info.url), { session: auth.session });
      const old = found.ok && Array.isArray(found.json) ? found.json[0] : null;
      if (!old) return { ok: false, reason: 'duplicate' };
      // لو الصف ده كان محذوف (عليه tombstone) بنشيل الـtombstone عشان يرجع للأرشيف
      await req('/rest/v1/tombstones?reel_id=eq.' + encodeURIComponent(old.id), { method: 'DELETE', session: auth.session });
      const merged = Array.from(new Set([].concat(old.tags || [], entry.tags || [])));
      const patch = await req('/rest/v1/reels?id=eq.' + encodeURIComponent(old.id), {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: { title: entry.title || old.title || '', tags: merged, updated_at: now },
        session: auth.session
      });
      if (!patch.ok) return { ok: false, reason: 'http-' + patch.status, message: (patch.json && patch.json.message) || patch.text };
      await saveTags(entry.tags, auth.session);
      return { ok: true, id: old.id, url: info.url, already: true, tags: merged };
    }

    await saveTags(entry.tags, auth.session);
    return { ok: true, id: entry.id, url: info.url, already: false, tags: entry.tags };
  }

  /** التاجات الجديدة بتتضاف لجدول tags بنفس شكل التطبيق (key/name/color/parent/hidden/pinned) */
  async function saveTags(tags, sess) {
    const list = (tags || []).filter(Boolean);
    if (!list.length) return { ok: true };
    const rows = list.map((t) => ({ key: String(t), name: String(t), color: '', parent: '', hidden: false, pinned: false }));
    // v139: ignore-duplicates — تاج موجود بالفعل بيفضل بلونه وحالته زي ما التطبيق سايبهم
    return await req('/rest/v1/tags?on_conflict=user_id,key', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: rows,
      session: sess
    });
  }

  /** مصغرة بديلة من الرابط نفسه لما الصفحة ميكونش فيها صورة */
  function fallbackThumb(url) {
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { host = 'link'; }
    const label = host.split('.')[0].slice(0, 2).toUpperCase();
    const colors = [['#3b82f6', '#1e3a8a'], ['#8b5cf6', '#4c1d95'], ['#f97316', '#7c2d12'], ['#10b981', '#064e3b']];
    const pick = colors[Math.abs(host.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % colors.length];
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pick[0] + '"/><stop offset="1" stop-color="' + pick[1] + '"/></linearGradient></defs>' +
      '<rect width="320" height="180" fill="url(#g)"/><text x="160" y="96" font-family="system-ui,sans-serif" font-size="44" font-weight="700" fill="#ffffff" text-anchor="middle">' + label + '</text>' +
      '<text x="160" y="132" font-family="system-ui,sans-serif" font-size="15" fill="#ffffff" fill-opacity="0.85" text-anchor="middle">' + host + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }


  /* v182: قراءة التاجات/الفولدرات/الأقسام من التطبيق نفسه (تاب الأرشيف المفتوح) */
  async function appState() {
    try {
      if (!(root.chrome && chrome.runtime && chrome.runtime.sendMessage)) return { ok: false, reason: 'no-ext' };
      const res = await chrome.runtime.sendMessage({ type: 'fra-archive-state' });
      return res && typeof res === 'object' ? res : { ok: false, reason: 'no-answer' };
    } catch (e) { return { ok: false, reason: 'no-answer' }; }
  }

  async function refreshArchiveTab() {
    try {
      if (!(root.chrome && chrome.runtime && chrome.runtime.sendMessage)) return { ok: false, reason: 'no-ext' };
      return await chrome.runtime.sendMessage({ type: 'fra-archive-refresh' });
    } catch (e) { return { ok: false, reason: 'no-answer' }; }
  }

  /* ===== v181: AI — مزوّد + مفتاح + اختبار حقيقي + تعبئة تلقائية ===== */
  const AI_STORE = 'fra.ext.ai';
  const PROVIDERS = {
    gemini: { label: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta', list: 'gemini', chat: 'gemini', model: 'gemini-2.0-flash' },
    openai: { label: 'OpenAI', base: 'https://api.openai.com/v1', list: 'openai', chat: 'openai', model: 'gpt-4o-mini' },
    groq: { label: 'Groq', base: 'https://api.groq.com/openai/v1', list: 'openai', chat: 'openai', model: 'llama-3.3-70b-versatile' },
    openrouter: { label: 'OpenRouter', base: 'https://openrouter.ai/api/v1', list: 'openrouter', chat: 'openai', model: 'openai/gpt-4o-mini' }
  };

  async function aiConfig() {
    const cfg = await store.get(AI_STORE);
    return cfg && typeof cfg === 'object' ? cfg : null;
  }
  async function setAiConfig(cfg) { await store.set(AI_STORE, cfg || null); }

  function aiErr(res, body) {
    const s = res ? res.status : 0;
    if (s === 401 || s === 403) return { ok: false, reason: 'bad-key', message: 'المفتاح مرفوض (HTTP ' + s + ')' };
    if (s === 429) return { ok: false, reason: 'rate-limit', message: 'المفتاح شغال بس عليه ضغط دلوقتي (429)' };
    if (s === 400) return { ok: false, reason: 'bad-request', message: 'الطلب مرفوض — غالبًا اسم الموديل (HTTP 400)' };
    if (!s) return { ok: false, reason: 'netfail', message: 'مش قادر أوصل للمزوّد — اتأكد من النت' };
    return { ok: false, reason: 'http-' + s, message: 'فشل (HTTP ' + s + ')' + (body ? ': ' + String(body).slice(0, 160) : '') };
  }

  async function listModels(provider, key) {
    const pr = PROVIDERS[provider] || PROVIDERS.gemini;
    if (!key) return { ok: false, reason: 'no-key', message: 'مفيش مفتاح' };
    try {
      let url = pr.base + '/models';
      const headers = {};
      if (pr.list === 'gemini') { url += '?pageSize=200&key=' + encodeURIComponent(key); }
      else {
        headers.Authorization = 'Bearer ' + key;
        if (provider === 'openrouter') { headers['HTTP-Referer'] = 'https://mahmoud-gala-dev.github.io/fb-reels-archive/'; }
      }
      const res = await fetch(url, { method: 'GET', headers: headers });
      let j = null;
      try { j = await res.json(); } catch (e) { j = null; }
      if (!res.ok) return aiErr(res, j && (j.error && (j.error.message || j.error)) );
      let models = [];
      if (pr.list === 'gemini') {
        models = ((j && j.models) || [])
          .filter((mm) => (mm.supportedGenerationMethods || []).indexOf('generateContent') > -1)
          .map((mm) => ({ id: String(mm.name || '').replace(/^models\//, ''), label: mm.displayName || String(mm.name || '').replace(/^models\//, '') }))
          .filter((mm) => mm.id && !/embedding|aqa/i.test(mm.id));
      } else if (pr.list === 'openrouter') {
        models = ((j && j.data) || []).map((mm) => ({ id: mm.id, label: mm.name || mm.id }));
      } else {
        models = ((j && j.data) || []).map((mm) => ({ id: mm.id, label: mm.id })).filter((mm) => !/embedding|whisper|tts|dall-e|moderation/i.test(mm.id));
      }
      models.sort((a, b) => String(a.id).localeCompare(String(b.id)));
      if (!models.length) return { ok: false, reason: 'no-models', message: 'المفتاح اترفض أو مفيش موديلات متاحة' };
      return { ok: true, models: models.slice(0, 120) };
    } catch (e) {
      return { ok: false, reason: 'netfail', message: 'مش قادر أوصل للمزوّد — اتأكد من النت' };
    }
  }

  /* اختبار المفتاح = نداء حقيقي بيجرّب توليد، مش بس قراءة قايمة الموديلات */
  async function testKey(provider, key, model) {
    const pr = PROVIDERS[provider] || PROVIDERS.gemini;
    const list = await listModels(provider, key);
    if (!list.ok) return list;
    const useModel = model && list.models.some((mm) => mm.id === model) ? model : (list.models.some((mm) => mm.id === pr.model) ? pr.model : list.models[0].id);
    const probe = await aiChat(provider, key, useModel, 'رد بكلمة واحدة: تمام', 8);
    if (!probe.ok) return Object.assign({ models: list.models, model: useModel }, probe);
    return { ok: true, models: list.models, model: useModel, sample: String(probe.text || '').slice(0, 40) };
  }

  async function aiChat(provider, key, model, prompt, maxTokens) {
    const pr = PROVIDERS[provider] || PROVIDERS.gemini;
    try {
      if (pr.chat === 'gemini') {
        const res = await fetch(pr.base + '/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens || 900, responseMimeType: 'application/json' }
          })
        });
        let j = null; try { j = await res.json(); } catch (e) { j = null; }
        if (!res.ok) return aiErr(res, j && j.error && j.error.message);
        const text = ((((j || {}).candidates || [])[0] || {}).content || {}).parts;
        return { ok: true, text: (text || []).map((x) => x.text || '').join('') };
      }
      const res = await fetch(pr.base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model: model,
          temperature: 0.2,
          max_tokens: maxTokens || 900,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }]
        })
      });
      let j = null; try { j = await res.json(); } catch (e) { j = null; }
      if (!res.ok) return aiErr(res, j && j.error && j.error.message);
      return { ok: true, text: ((((j || {}).choices || [])[0] || {}).message || {}).content || '' };
    } catch (e) {
      return { ok: false, reason: 'netfail', message: 'مش قادر أوصل للمزوّد — اتأكد من النت' };
    }
  }

  /* تعبئة تلقائية: تاجات من أرشيفه الأول، وفولدر/قسم/ملاحظة — ومفيش حفظ تلقائي */
  async function aiFill(input) {
    const cfg = (await aiConfig()) || {};
    const provider = input.provider || cfg.provider || 'gemini';
    const key = input.key || cfg.key || '';
    const model = input.model || cfg.model || '';
    if (!key) return { ok: false, reason: 'no-key', message: 'محتاج مفتاح AI الأول' };
    const known = (input.tags || []).map((t) => t.key);
    const folders = (input.folders || []).map((f) => f.name);
    const sections = (input.sections || []).map((s) => s.name);
    const prompt = [
      'إنت بتساعد صاحب أرشيف ريلز يصنّف ريل جديد.',
      'بيانات الريل:',
      'العنوان: ' + String(input.title || '').slice(0, 300),
      'الوصف: ' + String(input.desc || '').slice(0, 800),
      'الرابط: ' + String(input.url || ''),
      'تاجاته الموجودة في الأرشيف: ' + JSON.stringify(known),
      'فولدراته الموجودة: ' + JSON.stringify(folders),
      'أقسامه الموجودة: ' + JSON.stringify(sections),
      'اختار من الموجود الأول. اقترح تاج جديد بس لو مفيش موجود يناسب.',
      'رد بـJSON فقط بالشكل: {"tags":[".."],"folder":"","section":"","note":"سطر أو اتنين عربي"}',
      'folder و section لازم يكونوا من القوايم الموجودة أو فاضي ""، وnote قصير جدًا.'
    ].join('\n');
    const r = await aiChat(provider, key, model || PROVIDERS[provider].model, prompt, 700);
    if (!r.ok) return r;
    let data = null;
    const txt = String(r.text || '');
    const mm = txt.match(/\{[\s\S]*\}/);
    try { data = JSON.parse(mm ? mm[0] : txt); } catch (e) { data = null; }
    if (!data || typeof data !== 'object') return { ok: false, reason: 'bad-json', message: 'رد الموديل مش JSON مفهوم' };
    const outTags = (Array.isArray(data.tags) ? data.tags : []).map((t) => String(t || '').trim()).filter(Boolean).slice(0, 6);
    const folder = String(data.folder || '').trim();
    const section = String(data.section || '').trim();
    return {
      ok: true,
      tags: outTags,
      folder: folders.indexOf(folder) > -1 ? folder : '',
      folderHint: folder && folders.indexOf(folder) === -1 ? folder : '',
      section: sections.indexOf(section) > -1 ? section : '',
      sectionHint: section && sections.indexOf(section) === -1 ? section : '',
      note: String(data.note || '').slice(0, 400)
    };
  }

  root.FRA_NET = {
    cfg: CFG, configured: configured, session: session, signedIn: signedIn,
    signIn: signIn, refresh: refresh, ensure: ensure, signOut: signOut,
    listTags: listTags, listFolders: listFolders, listSections: listSections,
    createFolder: createFolder, createSection: createSection, fetchPoster: fetchPoster,
    saveItem: saveItem, fallbackThumb: fallbackThumb, req: req,
    appState: appState, refreshArchiveTab: refreshArchiveTab,
    PROVIDERS: PROVIDERS, aiConfig: aiConfig, setAiConfig: setAiConfig,
    listModels: listModels, testKey: testKey, aiFill: aiFill,
    appSession: appSession, current: current,
    issue: issueState, retryInMs: retryInMs
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
