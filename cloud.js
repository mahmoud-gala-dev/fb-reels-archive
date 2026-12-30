/* أرشيف ريلز — طبقة Supabase: مصادقة مستخدم واحد، وقراءة/كتابة بمزامنة
   تحترم التعارض (مش آخر واحد يكسب). الكاش المحلي هو المصدر الأول دايمًا:
   التطبيق بيقرا من localStorage فورًا، والسحابة بتتزامن في الخلفية لما تكون متاحة. */
(function () {
  'use strict';

  const C = window.FRA_CLOUD_CORE;
  const CFG_KEY = 'fra.sb.cfg.v1';
  const SESSION_KEY = 'fra.sb.session.v1';
  const OUTBOX_KEY = 'fra.sb.outbox.v1';
  const BASE_KEY = 'fra.sb.base.v1';
  const LOCK_KEY = 'fra.sb.lock.v1';
  const OWNER_KEY = 'fra.sb.owner.v1';
  const LOCK_MS = 25000;
  const CHANNEL = 'fra-cloud';

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function del(key) { try { localStorage.removeItem(key); } catch (e) { /* تجاهل */ } }

  function cfg() {
    const base = (window.FRA_SUPABASE_CONFIG || {});
    const saved = read(CFG_KEY, {}) || {};
    return {
      url: String(saved.url || base.url || '').replace(/\/+$/, ''),
      anonKey: String(saved.anonKey || base.anonKey || '')
    };
  }
  function setCfg(next) {
    const cur = cfg();
    const merged = { url: String((next && next.url) || cur.url || '').replace(/\/+$/, ''), anonKey: String((next && next.anonKey) || cur.anonKey || '') };
    write(CFG_KEY, merged);
    return merged;
  }
  function configured() {
    const c = cfg();
    return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(c.url) && c.anonKey.length > 20;
  }

  /* v124: فشل تجديد التوكن مش معناه خروج. بنحتفظ بالجلسة ونجرب تاني بتباعد،
     وبنعتبره خروج بس لو السيرفر رفض الـrefresh token نفسه. */
  let issue = null;
  function issueState() { return issue; }
  function clearIssue() { issue = null; }
  function markTransient(reason) {
    const tries = ((issue && issue.tries) || 0) + 1;
    const delay = Math.min(300000, 30000 * Math.pow(2, Math.min(tries - 1, 4)));
    issue = { kind: 'offline', at: Date.now(), tries: tries, nextAt: Date.now() + delay, reason: reason || 'network' };
    return issue;
  }
  function retryInMs() {
    if (!issue) return 0;
    return Math.max(0, Number(issue.nextAt || 0) - Date.now());
  }

  /* v139: صاحب الكاش المحلي. لو الحساب اللي دخل مختلف عن اللي كان، التطبيق بيمسح
     الكاش القديم قبل أي مزامنة — عشان أرشيف حساب ما يظهرش لحساب تاني على نفس المتصفح. */
  function owner() {
    try { return localStorage.getItem(OWNER_KEY) || ''; } catch (e) { return ''; }
  }
  function setOwner(id) {
    try { if (id) localStorage.setItem(OWNER_KEY, String(id)); else localStorage.removeItem(OWNER_KEY); } catch (e) { /* تجاهل */ }
  }

  function session() { return read(SESSION_KEY, null); }
  function setSession(s) { if (s) write(SESSION_KEY, s); else del(SESSION_KEY); }
  function signedIn() {
    const s = session();
    return !!(s && s.access_token && s.user_id);
  }

  function headers(extra) {
    const c = cfg();
    const s = session();
    return Object.assign({
      apikey: c.anonKey,
      Authorization: 'Bearer ' + (s && s.access_token ? s.access_token : c.anonKey),
      'Content-Type': 'application/json'
    }, extra || {});
  }

  /** v201: جسم الطلب — بنتحقق قبل ما نرسل، عشان PostgREST ما يردّش PGRST102 «Empty or invalid json» */
  function payloadOf(method, body) {
    const write = method === 'POST' || method === 'PATCH' || method === 'PUT';
    if (!write) return { ok: true, body: body === undefined ? undefined : JSON.stringify(body) };
    if (body === undefined || body === null) return { ok: false };
    let text;
    try { text = JSON.stringify(body); } catch (e) { return { ok: false }; }
    if (text === undefined || text === 'undefined' || text === 'null' || text === '' || text === '{}' || text === '[]') return { ok: false };
    return { ok: true, body: text };
  }

  async function call(path, opts) {
    const c = cfg();
    if (!configured()) return { ok: false, reason: 'not-configured' };
    const o = opts || {};
    const method = o.method || 'GET';
    const pay = payloadOf(method, o.body);
    if (!pay.ok) return { ok: false, reason: 'empty-body', status: 0, message: 'empty or invalid json' };
    try {
      const res = await fetch(c.url + path, {
        method: method,
        headers: headers(o.headers),
        body: pay.body
      });
      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
      if (!res.ok && res.status === 401 && !o.__retried) {
        // v201: توكن منتهي/باظ — بنجدده مرة وبنعيد المحاولة بدل ما كل حفظ يفشل بـ401
        const r = await refresh();
        if (r && r.ok) {
          const again = Object.assign({}, o, { __retried: true });
          return await call(path, again);
        }
        return { ok: false, status: 401, reason: 'refresh-failed', message: (json && (json.message || json.msg)) || 'unauthorized', json: json };
      }
      if (!res.ok) {
        const msg = (json && (json.message || json.error_description || json.msg)) || ('HTTP ' + res.status);
        // PGRST102: جسم فاضي/مش سليم — بنقولها بسبب واضح بدل نص PostgREST
        if (json && (json.code === 'PGRST102' || /invalid json/i.test(String(msg)))) {
          return { ok: false, status: res.status, reason: 'empty-body', message: msg, json: json };
        }
        return { ok: false, status: res.status, reason: 'http-' + res.status, message: msg, json: json };
      }
      return { ok: true, status: res.status, json: json, count: res.headers.get('content-range') };
    } catch (e) {
      return { ok: false, reason: 'network', message: String((e && e.message) || e) };
    }
  }

  async function signIn(email, password) {
    const c = cfg();
    if (!configured()) return { ok: false, reason: 'not-configured' };
    if (!email || !password) return { ok: false, reason: 'missing-fields' };
    try {
      const res = await fetch(c.url + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: c.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: password })
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) return { ok: false, reason: res.status === 400 ? 'bad-credentials' : 'http-' + res.status, message: (j && (j.error_description || j.msg || j.message)) || '' };
      const s = {
        access_token: j.access_token,
        refresh_token: j.refresh_token,
        expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000,
        user_id: (j.user && j.user.id) || '',
        email: (j.user && j.user.email) || email
      };
      const prev = owner();
      const switched = !!(prev && String(prev) !== String(s.user_id));
      setSession(s);
      setOwner(s.user_id);
      return { ok: true, session: s, switched: switched, previousUserId: switched ? prev : '' };
    } catch (e) {
      return { ok: false, reason: 'network', message: String((e && e.message) || e) };
    }
  }

  async function refresh() {
    const s = session();
    if (!s || !s.refresh_token) return { ok: false, reason: 'no-session' };
    const c = cfg();
    let res = null;
    let j = null;
    try {
      res = await fetch(c.url + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: c.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token })
      });
      j = await res.json().catch(() => null);
    } catch (e) {
      // شبكة واقعة أو timeout: الجلسة بتفضل، وهنحاول تاني لوحدنا
      markTransient('network');
      return { ok: false, reason: 'offline', keep: true, message: String((e && e.message) || e) };
    }
    if (!res.ok || !j || !j.access_token) {
      const msg = String((j && (j.error_description || j.error || j.msg || j.message)) || '');
      const authoritative = (res.status === 400 || res.status === 401 || res.status === 403) && /invalid|expired|revoked|not found|missing/i.test(msg);
      if (!authoritative) {
        // 429/5xx/غريب: مش رفض قاطع، فمش بنطرد المستخدم
        markTransient('http-' + res.status);
        return { ok: false, reason: 'offline', keep: true, status: res.status, message: msg };
      }
      setSession(null);
      clearIssue();
      return { ok: false, reason: 'refresh-failed', rejected: true, status: res.status, message: msg };
    }
    {
      const next = {
        access_token: j.access_token,
        refresh_token: j.refresh_token || s.refresh_token,
        expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000,
        user_id: (j.user && j.user.id) || s.user_id,
        email: (j.user && j.user.email) || s.email
      };
      const prev = owner();
      const switched = !!(prev && String(prev) !== String(next.user_id));
      setSession(next);
      setOwner(next.user_id);
      clearIssue();
      return { ok: true, session: next, switched: switched, previousUserId: switched ? prev : '' };
    }
  }

  async function ensureSession() {
    const s = session();
    if (!s) return { ok: false, reason: 'no-session' };
    if (Number(s.expires_at) - Date.now() > 60000) return { ok: true, session: s };
    if (issue && Date.now() < Number(issue.nextAt || 0)) return { ok: false, reason: 'offline', keep: true, retryIn: retryInMs() };
    return await refresh();
  }

  function signOut() {
    setSession(null);
    // الإضافة بتمسح نسختها من الجلسة لما تسمع الرسالة دي
    try { window.postMessage({ type: 'fra-app-signed-out' }, window.location.origin); } catch (e) { /* تجاهل */ }
  }

  /* ===== قفل بسيط بين التابات ===== */
  function lockOwner() {
    const l = read(LOCK_KEY, null);
    if (!l || !l.at || Date.now() - Number(l.at) > LOCK_MS) return null;
    return l.id;
  }
  function takeLock(id) {
    const owner = lockOwner();
    if (owner && owner !== id) return false;
    write(LOCK_KEY, { id: id, at: Date.now() });
    return true;
  }
  function releaseLock(id) {
    const l = read(LOCK_KEY, null);
    if (l && l.id === id) del(LOCK_KEY);
  }

  function channel() {
    try { return typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL) : null; } catch (e) { return null; }
  }

  /* ===== سحب ورفع ===== */
  async function pullAll() {
    const out = {};
    for (const t of ['reels', 'articles', 'tags', 'folders', 'sections', 'tombstones', 'settings']) {
      const q = t === 'settings' ? '?select=*' : '?select=*';
      const res = await call('/rest/v1/' + t + q);
      if (!res.ok) return { ok: false, reason: res.reason, message: res.message, table: t };
      out[t] = Array.isArray(res.json) ? res.json : [];
    }
    return { ok: true, rows: out };
  }

  /** v201: بننضّف الصفوف — بنشيل undefined/الفاضي عشان ما يتبعتش جسم مش سليم */
  function cleanRows(rows) {
    if (!Array.isArray(rows)) return [];
    const out = [];
    rows.forEach((row) => {
      if (!row || typeof row !== 'object') return;
      let copy;
      try { copy = JSON.parse(JSON.stringify(row)); } catch (e) { return; }
      if (!copy || !Object.keys(copy).length) return;
      out.push(copy);
    });
    return out;
  }

  async function upsert(table, rows, conflictTarget, opts) {
    const clean = cleanRows(rows);
    if (!clean.length) return { ok: true, count: 0 };
    rows = clean;
    const o = opts || {};
    const q = conflictTarget ? '?on_conflict=' + encodeURIComponent(conflictTarget) : '';
    const res = await call('/rest/v1/' + table + q, {
      method: 'POST',
      // v141: tombstones مالها سياسة UPDATE في RLS، فـmerge-duplicates بيرفض —
      // العلامة مش بتتعدّل أصلًا، فإدخال بس (ignore) هو الصح
      headers: { Prefer: o.ignore ? 'resolution=ignore-duplicates,return=minimal' : 'resolution=merge-duplicates,return=representation' },
      body: rows
    });
    return res.ok ? { ok: true, count: rows.length, rows: res.json } : { ok: false, status: res.status, reason: res.reason, message: res.message };
  }

  /** تحديث بشرط rev — لو الصف اتغيّر في مكان تاني، الرد فاضي = تعارض */
  async function updateIfRev(table, row, expectedRev) {
    if (!row || typeof row !== 'object' || !row.id) return { ok: false, reason: 'empty-body' };
    const q = '?id=eq.' + encodeURIComponent(row.id) + '&rev=eq.' + Number(expectedRev);
    const res = await call('/rest/v1/' + table + q, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: row
    });
    if (!res.ok) return { ok: false, status: res.status, reason: res.reason, message: res.message };
    const rows = Array.isArray(res.json) ? res.json : [];
    if (!rows.length) return { ok: false, reason: 'stale-rev' };
    return { ok: true, row: rows[0] };
  }

  /** صف بنفس الرابط موجود بالفعل (بقايا ريل اتحذف أو اتحفظ من مكان تاني) —
      بنشيله هو والتومبستون والمقالة بتاعته، وبنرفع الصف الجديد مكانه. */
  async function replaceByUrl(row) {
    const got = await call('/rest/v1/reels?select=id&url=eq.' + encodeURIComponent(row.url));
    if (!got.ok || !Array.isArray(got.json) || !got.json.length) return false;
    for (const old of got.json) {
      if (String(old.id) === String(row.id)) continue;
      const del = await call('/rest/v1/reels?id=eq.' + encodeURIComponent(old.id), { method: 'DELETE' });
      if (!del.ok) return false;
      await call('/rest/v1/tombstones?reel_id=eq.' + encodeURIComponent(old.id), { method: 'DELETE' });
      await call('/rest/v1/articles?reel_id=eq.' + encodeURIComponent(old.id), { method: 'DELETE' });
    }
    const retry = await upsert('reels', [row], 'id');
    return retry.ok;
  }

  /**
   * مزامنة كاملة. بترجّع خطة مطبقة + الصفوف اللي لازم تتطبق محليًا،
   * والمستدعي هو اللي بيحفظ الحالة (الكاش المحلي يفضل المصدر الأول).
   */
  async function syncNow(state, opts) {
    const o = opts || {};
    const clientId = o.clientId || Math.random().toString(36).slice(2);
    if (!configured()) return { ok: false, reason: 'not-configured' };
    const auth = await ensureSession();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    if (!takeLock(clientId)) return { ok: false, reason: 'busy' };
    try {
      const remote = await pullAll();
      if (!remote.ok) return { ok: false, reason: remote.reason, table: remote.table, message: remote.message };
      const local = C.mapState(state, auth.session.user_id);
      const outbox = read(OUTBOX_KEY, []) || [];
      const base = read(BASE_KEY, {}) || {};
      const touched = {};
      outbox.forEach((r) => { touched[r.id] = r.fields || []; });
      // لو مفيش outbox مسجّل، بنحسب المتغيّر بمقارنة الصف بآخر نسخة عرفناها — مفيش داعي لكل نقطة تعديل تعلّم
      const baseReels = base.reels || {};
      local.reels.forEach((row) => {
        const id = String(row.id);
        if (touched[id] && touched[id].length) return;
        const prev = baseReels[id];
        if (!prev) { touched[id] = C.REEL_FIELDS.slice(); return; }
        const d = C.diffFields(prev, row);
        if (d.length) touched[id] = d;
      });
      const plan = C.planSync(local.reels, remote.rows.reels, { touched: touched, base: baseReels });

      const pushed = [];
      const conflicts = [];
      const deadIds = new Set((remote.rows.tombstones || []).map((t) => String(t.reel_id || t.id)));
      for (const item of plan.push) {
        const id = String(item.row.id);
        // محذوف على جهاز تاني: ما نرجّعهوش للسحابة تاني
        if (deadIds.has(id)) continue;
        if (item.reason === 'insert') {
          const res = await upsert('reels', [item.row], 'id');
          if (res.ok) { pushed.push(id); continue; }
          // v139: نفس الرابط لسه في القاعدة (اتحذف قبل كده) — بنستبدله بدل ما المزامنة تفشل للأبد
          if (res.status === 409 || res.status === 400) {
            if (await replaceByUrl(item.row)) { pushed.push(id); continue; }
          }
          return { ok: false, reason: res.reason, message: res.message, stage: 'insert' };
        }
        const res = await updateIfRev('reels', item.row, item.expectedRev);
        if (res.ok) { pushed.push(id); continue; }
        if (res.reason !== 'stale-rev') return { ok: false, reason: res.reason, message: res.message, stage: 'update' };
        // v139: الصف اتغيّر بعد ما قريناه — بنقراه تاني، بندمج بالحقول، وبنحاول مرة واحدة
        const got = await call('/rest/v1/reels?id=eq.' + encodeURIComponent(id) + '&select=*');
        const remoteRow = got.ok && Array.isArray(got.json) ? got.json[0] : null;
        if (!remoteRow) {
          const ins = await upsert('reels', [item.row], 'id');
          if (ins.ok) { pushed.push(id); continue; }
          return { ok: false, reason: ins.reason, message: ins.message, stage: 'insert' };
        }
        const m = C.mergeConflict(item.row, remoteRow, touched[id] || [], baseReels[id] || null);
        const retry = await updateIfRev('reels', m.merged, Number(remoteRow.rev));
        if (retry.ok) {
          pushed.push(id);
          if (m.conflicts.length) conflicts.push({ id: id, fields: m.conflicts, local: item.row, remote: remoteRow });
          continue;
        }
        conflicts.push({ id: id, fields: m.conflicts.length ? m.conflicts : C.diffFields(item.row, remoteRow), local: item.row, remote: remoteRow });
      }

      // جداول مساعدة: upsert كامل (صغيرة ومفيش فيها تعارض حقيقي).
      // v139: أخطاؤها بتتجمّع وتتبلّغ بدل ما تختفي في السكوت.
      const auxErrors = [];
      const aux = [
        ['articles', local.articles, 'user_id,reel_id'],
        ['tags', local.tags, 'user_id,key'],
        ['folders', local.folders, 'user_id,id'],
        ['sections', local.sections, 'user_id,id'],
        ['tombstones', local.tombstones, 'user_id,reel_id', { ignore: true }],
        ['settings', [Object.assign({}, local.settings, { user_id: auth.session.user_id })], 'user_id']
      ];
      for (const row of aux) {
        const r = await upsert(row[0], row[1], row[2], row[3]);
        if (!r.ok) auxErrors.push({ table: row[0], reason: r.reason || 'error' });
      }

      const conflictRows = plan.conflicts.map((c) => ({ reel_id: c.id, local_row: c.local, remote_row: c.remote }))
        .concat(conflicts.map((c) => ({ reel_id: c.id, local_row: c.local, remote_row: c.remote })));
      if (conflictRows.length) {
        const cr = await call('/rest/v1/conflicts', { method: 'POST', body: conflictRows });
        if (!cr.ok) auxErrors.push({ table: 'conflicts', reason: cr.reason || 'error' });
      }

      const pulled = C.applyPull(state, plan.pull, remote.rows.tombstones);
      // v178: السلة بتتدمج بعد السحب — من غير ما ترجّع أي ريل محذوف أو تمسح اللي لسه في السلة
      try {
        const remoteTrash = (remote.rows.settings && (Array.isArray(remote.rows.settings) ? remote.rows.settings[0] : remote.rows.settings) || {}).meta;
        const remoteTrashRows = (remoteTrash && Array.isArray(remoteTrash.trash)) ? remoteTrash.trash : [];
        const liveIds = new Set(pulled.entries.map((e) => String(e.id)));
        const deadIds = new Set((remote.rows.tombstones || []).map((t) => String(t.reel_id || t.id))
          .concat((state.tombstones || []).map((t) => String(t.id))));
        state.trash = C.mergeTrash(state.trash, remoteTrashRows, liveIds, deadIds, Date.now());
      } catch (e) { logError('sync', 'trash merge failed'); }
      write(OUTBOX_KEY, C.outboxClear(outbox, pushed));
      // v139: الأساس بيتكتب من الحالة بعد السحب كمان، عشان اللي نزل ما يترفعش تاني من غير داعي
      const baseNext = { reels: {}, at: new Date().toISOString() };
      pulled.entries.forEach((e) => { const r = C.entryToRow(e); baseNext.reels[String(r.id)] = r; });
      write(BASE_KEY, baseNext);

      const ch = channel();
      if (ch) { ch.postMessage({ type: 'synced', at: new Date().toISOString() }); ch.close(); }

      return {
        ok: true,
        pushed: pushed.length,
        pulled: plan.pull.length,
        added: pulled.added,
        updated: pulled.updated,
        removed: pulled.removed || 0,
        removedIds: pulled.removedIds || [],
        conflicts: conflictRows.length,
        entries: pulled.entries,
        auxErrors: auxErrors,
        // v117: كل الجداول المساعدة زي ما هي في السحابة — المستدعي بياخد منها اللي ناقص عنده بس
        remoteState: C.rowsToState(remote.rows)
      };
    } finally {
      releaseLock(clientId);
    }
  }

  /** حذف تاج من السحابة — من غير كده الصف بيفضل ويرجع تاني على أي جهاز تاني */
  async function deleteTag(key) {
    if (!configured()) return { ok: false, reason: 'not-configured' };
    const auth = await ensureSession();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    const res = await call('/rest/v1/tags?user_id=eq.' + auth.session.user_id + '&key=eq.' + encodeURIComponent(key), { method: 'DELETE' });
    return res.ok ? { ok: true } : { ok: false, reason: res.reason, message: res.message };
  }

  /** شيل علامة الحذف من السحابة — لما الريل يرجع من السلة */
  async function dropTombstone(id) {
    if (!configured() || !id) return { ok: false, reason: 'not-configured' };
    const auth = await ensureSession();
    if (!auth.ok) return { ok: false, reason: auth.reason };
    const res = await call('/rest/v1/tombstones?reel_id=eq.' + encodeURIComponent(String(id)), { method: 'DELETE' });
    return res.ok ? { ok: true } : { ok: false, reason: res.reason, message: res.message };
  }

  function markTouched(id, fields) {
    const list = read(OUTBOX_KEY, []) || [];
    write(OUTBOX_KEY, C.outboxAdd(list, { id: id, fields: fields, at: new Date().toISOString() }));
  }

  function outbox() { return read(OUTBOX_KEY, []) || []; }
  function pendingCount() { return outbox().length; }

  window.FRA_CLOUD = {
    cfg: cfg,
    setCfg: setCfg,
    configured: configured,
    session: session,
    signedIn: signedIn,
    signIn: signIn,
    signOut: signOut,
    refresh: refresh,
    syncNow: syncNow,
    pullAll: pullAll,
    markTouched: markTouched,
    deleteTag: deleteTag,
    dropTombstone: dropTombstone,
    owner: owner,
    outbox: outbox,
    pendingCount: pendingCount,
    channel: channel,
    issue: issueState,
    retryInMs: retryInMs,
    clearIssue: clearIssue
  };
})();
