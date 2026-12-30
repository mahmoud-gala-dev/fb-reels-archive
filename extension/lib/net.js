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

  root.FRA_NET = {
    cfg: CFG, configured: configured, session: session, signedIn: signedIn,
    signIn: signIn, refresh: refresh, ensure: ensure, signOut: signOut,
    listTags: listTags, listFolders: listFolders, listSections: listSections,
    createFolder: createFolder, createSection: createSection, fetchPoster: fetchPoster,
    saveItem: saveItem, fallbackThumb: fallbackThumb, req: req,
    appSession: appSession, current: current,
    issue: issueState, retryInMs: retryInMs
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
