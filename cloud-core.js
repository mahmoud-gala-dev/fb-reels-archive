/* أرشيف ريلز — منطق السحابة النقي (بدون DOM وبدون شبكة): تحويل الحالة لصفوف،
   ودمج مش بنظام «آخر واحد يكسب»: بنعرف الحقول اللي اتغيّرت محليًا ونسيب الباقي
   من النسخة البعيدة، وأي حقل اتغيّر في الاتنين بيتسجل تعارض بدل ما يضيع. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FRA_CLOUD_CORE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const SCHEMA = 'public';
  const TABLES = ['reels', 'articles', 'tags', 'folders', 'sections', 'settings', 'tombstones'];

  /** الحقول اللي بتتزامن لكل صف */
  const REEL_FIELDS = ['url', 'title', 'description', 'kind', 'tags', 'fav', 'watched', 'applied', 'watched_at', 'applied_at', 'keep_active', 'folder_id', 'section_id', 'comments', 'resources', 'highlights', 'history', 'transcript', 'poster_url'];

  function iso(v) {
    if (!v) return '';
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
  }

  function tagsOf(entry) {
    return Array.isArray(entry && entry.tags) ? entry.tags.slice() : [];
  }

  function entryToRow(e) {
    return {
      id: String(e.id),
      url: String(e.url || ''),
      title: String(e.title || ''),
      description: String(e.desc || ''),
      kind: String(e.kind || ''),
      tags: tagsOf(e),
      fav: !!e.fav,
      watched: !!e.watched,
      applied: !!e.applied,
      watched_at: String(e.watchedAt || ''),
      applied_at: String(e.appliedAt || ''),
      keep_active: !!e.keepActive,
      folder_id: String(e.folderId || ''),
      section_id: String(e.sectionId || ''),
      comments: Array.isArray(e.comments) ? e.comments : [],
      resources: Array.isArray(e.resources) ? e.resources : [],
      highlights: Array.isArray(e.highlights) ? e.highlights : [],
      history: Array.isArray(e.history) ? e.history : [],
      transcript: e.transcript || null,
      poster_url: String(e.posterUrl || ''),
      article_meta: e.article ? { stored: true, updatedAt: e.article.updatedAt || '', title: e.article.title || '', words: e.article.words || 0 } : null,
      created_at: iso(e.createdAt) || new Date(0).toISOString(),
      updated_at: iso(e.updatedAt || e.createdAt) || new Date(0).toISOString(),
      rev: Number(e.rev) || 0
    };
  }

  function rowToEntry(r) {
    return {
      id: String(r.id),
      url: String(r.url || ''),
      title: String(r.title || ''),
      desc: String(r.description || ''),
      kind: String(r.kind || ''),
      tags: Array.isArray(r.tags) ? r.tags.slice() : [],
      fav: !!r.fav,
      watched: !!r.watched,
      applied: !!r.applied,
      watchedAt: String(r.watched_at || ''),
      appliedAt: String(r.applied_at || ''),
      keepActive: !!r.keep_active,
      folderId: String(r.folder_id || ''),
      sectionId: String(r.section_id || ''),
      comments: Array.isArray(r.comments) ? r.comments : [],
      resources: Array.isArray(r.resources) ? r.resources : [],
      highlights: Array.isArray(r.highlights) ? r.highlights : [],
      history: Array.isArray(r.history) ? r.history : [],
      transcript: r.transcript || undefined,
      posterUrl: String(r.poster_url || ''),
      createdAt: iso(r.created_at),
      updatedAt: iso(r.updated_at),
      rev: Number(r.rev) || 0
    };
  }

  /** حالة التطبيق → صفوف جاهزة للـupsert */
  function mapState(state, userId) {
    const s = state || {};
    const entries = Array.isArray(s.entries) ? s.entries : [];
    const reels = entries.map(entryToRow);
    const articles = [];
    entries.forEach((e) => {
      const a = e && e.article;
      if (!a || (!a.markdown && !a.html)) return;
      articles.push({
        reel_id: String(e.id),
        markdown: String(a.markdown || ''),
        html: String(a.html || ''),
        title: String(a.title || ''),
        updated_at: iso(a.updatedAt) || iso(e.updatedAt) || new Date(0).toISOString(),
        rev: Number(a.rev) || 0
      });
    });
    const tags = Object.keys(s.tagMeta || {}).map((key) => {
      const m = s.tagMeta[key] || {};
      return {
        key: key,
        name: String(m.name || key),
        color: String(m.color || ''),
        parent: String(m.parent || ''),
        hidden: !!m.hidden,
        pinned: !!m.pinned,
        rev: Number(m.rev) || 0
      };
    });
    const folders = (Array.isArray(s.folders) ? s.folders : []).map((f) => ({ id: String(f.id), name: String(f.name || ''), created_at: iso(f.createdAt) || new Date(0).toISOString(), rev: Number(f.rev) || 0 }));
    const sections = (Array.isArray(s.sections) ? s.sections : []).map((f) => ({ id: String(f.id), name: String(f.name || ''), created_at: iso(f.createdAt) || new Date(0).toISOString(), rev: Number(f.rev) || 0 }));
    // v142: العلامة المحلية بتتخزن بـat مش deletedAt — من غير كده التاريخ بيطلع 1970
    const tombstones = (Array.isArray(s.tombstones) ? s.tombstones : []).map((t) => ({ reel_id: String(t.id), deleted_at: iso(t.deletedAt || t.at) || new Date(0).toISOString() }));
    // v178: سلة المحذوفات بتسافر مع صف settings (meta.trash) — من غير جدول جديد،
    // فالحذف على جهاز بيبان في السلة على الجهاز التاني، والاسترجاع شغال في الاتجاهين.
    const trash = (Array.isArray(s.trash) ? s.trash : []).slice(0, 200).map((row) => {
      const entry = Object.assign({}, (row && row.entry) || {});
      // مش بنرفع صور كبيرة مع السلة (data: URLs) — بنسيب الروابط العادية بس
      if (/^data:/i.test(String(entry.posterUrl || ''))) entry.posterUrl = '';
      delete entry.poster;
      return { entry: entry, deletedAt: iso(row && row.deletedAt) || new Date().toISOString(), index: Number(row && row.index) || 0 };
    });
    const settings = { prefs: s.prefs || {}, meta: Object.assign({}, s.meta || {}, { trash: trash }), rev: Number((s.meta && s.meta.cloudRev) || 0) };
    return { reels: reels, articles: articles, tags: tags, folders: folders, sections: sections, tombstones: tombstones, settings: settings, userId: userId || '' };
  }

  /** صفوف السحابة → أجزاء الحالة (من غير ما نلمس الحالة نفسها) */
  function rowsToState(rows) {
    const r = rows || {};
    const entries = (r.reels || []).map(rowToEntry);
    const articles = {};
    (r.articles || []).forEach((a) => {
      articles[String(a.reel_id)] = { markdown: a.markdown || '', html: a.html || '', title: a.title || '', updatedAt: iso(a.updated_at), rev: Number(a.rev) || 0 };
    });
    const tagMeta = {};
    (r.tags || []).forEach((t) => {
      tagMeta[String(t.key)] = { name: t.name || t.key, color: t.color || '', parent: t.parent || '', hidden: !!t.hidden, pinned: !!t.pinned, rev: Number(t.rev) || 0 };
    });
    const folders = (r.folders || []).map((f) => ({ id: String(f.id), name: String(f.name || ''), createdAt: iso(f.created_at) }));
    const sections = (r.sections || []).map((f) => ({ id: String(f.id), name: String(f.name || ''), createdAt: iso(f.created_at) }));
    const tombstones = (r.tombstones || []).map((t) => ({ id: String(t.reel_id), deletedAt: iso(t.deleted_at) }));
    const settingsRow = Array.isArray(r.settings) ? r.settings[0] : r.settings;
    return {
      entries: entries,
      articles: articles,
      tagMeta: tagMeta,
      folders: folders,
      sections: sections,
      tombstones: tombstones,
      prefs: (settingsRow && settingsRow.prefs) || {},
      meta: (settingsRow && settingsRow.meta) || {},
      trash: ((settingsRow && settingsRow.meta && settingsRow.meta.trash) || []).map((row) => ({
        entry: (row && row.entry) || null,
        deletedAt: iso(row && row.deletedAt) || new Date(0).toISOString(),
        index: Number(row && row.index) || 0
      })).filter((row) => row.entry && row.entry.id)
    };
  }

  /** الحقول اللي اتغيّرت بين نسختين من صف ريل */
  function diffFields(prev, next) {
    const a = prev || {};
    const b = next || {};
    const out = [];
    REEL_FIELDS.forEach((f) => {
      const va = JSON.stringify(a[f] === undefined ? null : a[f]);
      const vb = JSON.stringify(b[f] === undefined ? null : b[f]);
      if (va !== vb) out.push(f);
    });
    return out;
  }

  /**
   * دمج صف محلي مع صف بعيد:
   * - الحقول اللي انا مش لمستها بتاخد نسخة السحابة (مهما كان الأحدث)
   * - الحقول اللي لمستها والسحابة كمان اتغيّرت بعد آخر مزامنة = تعارض مسجّل
   * - لو السحابة مش اتغيّرت، نسختي تكسب في الحقول اللي لمستها
   */
  function mergeConflict(local, remote, touchedFields, baseRemote) {
    const touched = Array.isArray(touchedFields) ? touchedFields : [];
    const merged = Object.assign({}, remote || {});
    const conflicts = [];
    const remoteChanged = !!remote && !!baseRemote && Number(remote.rev) !== Number(baseRemote.rev);
    touched.forEach((f) => {
      if (remoteChanged && JSON.stringify(remote[f]) !== JSON.stringify(baseRemote[f])) {
        conflicts.push(f);
        merged[f] = local[f]; // بنحتفظ بنسختي وبنسجل التعارض — مفيش ضياع
      } else {
        merged[f] = local[f];
      }
    });
    return { merged: merged, conflicts: conflicts };
  }

  /** خطة المزامنة: إيه يترفع، إيه ينزل، وإيه متعارض */
  function planSync(local, remote, opts) {
    const o = opts || {};
    const touched = o.touched || {};
    const localRows = Array.isArray(local) ? local : [];
    const remoteRows = Array.isArray(remote) ? remote : [];
    const byId = new Map(remoteRows.map((r) => [String(r.id), r]));
    const plan = { push: [], pull: [], conflicts: [], unchanged: 0 };
    localRows.forEach((l) => {
      const id = String(l.id);
      const r = byId.get(id);
      if (!r) {
        plan.push.push({ row: l, reason: 'insert' });
        byId.delete(id);
        return;
      }
      byId.delete(id);
      const localDirty = Array.isArray(touched[id]) ? touched[id].length > 0 : false;
      if (!localDirty) {
        if (Number(r.rev) !== Number(l.rev)) plan.pull.push(r);
        else plan.unchanged += 1;
        return;
      }
      const remoteNewer = Number(r.rev) !== Number(l.rev);
      if (!remoteNewer) {
        plan.push.push({ row: l, reason: 'update', expectedRev: Number(r.rev) });
        return;
      }
      const m = mergeConflict(l, r, touched[id], o.base ? o.base[id] : null);
      plan.push.push({ row: m.merged, reason: 'merge', expectedRev: Number(r.rev) });
      if (m.conflicts.length) plan.conflicts.push({ id: id, fields: m.conflicts, local: l, remote: r });
    });
    byId.forEach((r) => plan.pull.push(r));
    return plan;
  }

  /** دمج نتيجة السحب في الحالة: الأحدث من ناحية updatedAt، والمحذوف مايرجعش */
  function applyPull(state, pulled, tombstones) {
    const s = state || {};
    // التومبستون المحلي والبعيد بيتجمعوا: الحذف المحلي ما يترجعش حتى قبل ما يتزامن
    const dead = new Set();
    (s.tombstones || []).forEach((t) => dead.add(String(t.id || t.reel_id)));
    (tombstones || []).forEach((t) => dead.add(String(t.id || t.reel_id)));
    // v139: المحذوف على جهاز تاني لازم يتشال من هنا كمان، مش بس يتجاهل القادم
    const removedIds = [];
    const entries = (Array.isArray(s.entries) ? s.entries : []).filter((e) => {
      if (e && dead.has(String(e.id))) { removedIds.push(String(e.id)); return false; }
      return true;
    });
    const byId = new Map(entries.map((e) => [String(e.id), e]));
    let added = 0;
    let updated = 0;
    (pulled || []).forEach((row) => {
      const id = String(row.id);
      if (dead.has(id)) return;
      const incoming = rowToEntry(row);
      const cur = byId.get(id);
      if (!cur) {
        entries.push(incoming);
        byId.set(id, incoming);
        added += 1;
        return;
      }
      if (iso(incoming.updatedAt) > iso(cur.updatedAt)) {
        Object.assign(cur, incoming);
        updated += 1;
      }
    });
    return { entries: entries, added: added, updated: updated, removed: removedIds.length, removedIds: removedIds };
  }

  /* v178: دمج سلة المحذوفات بين الأجهزة.
     - الأحدث (deletedAt) بيكسب لو نفس الريل موجود في الاتنين.
     - أي ريل رجع للأرشيف (موجود في entries) بيتشال من السلة — الاسترجاع بيفضل شغال.
     - المحذوف نهائيًا (تومبستون) ما بيرجعش.
     - اللي عدّى ٣٠ يوم بيتشال. */
  const TRASH_KEEP_MS = 30 * 24 * 60 * 60 * 1000;

  function mergeTrash(localTrash, remoteTrash, liveIds, deadIds, nowMs) {
    const now = Number(nowMs) || Date.now();
    const live = liveIds instanceof Set ? liveIds : new Set((liveIds || []).map(String));
    const dead = deadIds instanceof Set ? deadIds : new Set((deadIds || []).map(String));
    const byId = new Map();
    const put = (row) => {
      if (!row || !row.entry || !row.entry.id) return;
      const id = String(row.entry.id);
      if (live.has(id) || dead.has(id)) return;
      const at = iso(row.deletedAt) || new Date(now).toISOString();
      if (now - Date.parse(at) > TRASH_KEEP_MS) return;
      const prev = byId.get(id);
      if (!prev || Date.parse(at) > Date.parse(iso(prev.deletedAt) || 0)) {
        byId.set(id, { entry: row.entry, deletedAt: at, index: Number(row.index) || 0 });
      }
    };
    (Array.isArray(localTrash) ? localTrash : []).forEach(put);
    (Array.isArray(remoteTrash) ? remoteTrash : []).forEach(put);
    const rows = Array.from(byId.values()).sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt));
    return rows.slice(0, 200);
  }

  function outboxAdd(list, item) {
    const rows = Array.isArray(list) ? list : [];
    if (!item || !item.id) return rows;
    const idx = rows.findIndex((r) => String(r.id) === String(item.id));
    const prev = idx === -1 ? null : rows[idx];
    const merged = {
      id: String(item.id),
      fields: Array.from(new Set([].concat(prev ? prev.fields || [] : [], item.fields || []))),
      at: item.at || new Date().toISOString()
    };
    if (idx === -1) return rows.concat([merged]);
    const copy = rows.slice();
    copy[idx] = merged;
    return copy;
  }

  function outboxClear(list, ids) {
    const drop = new Set((ids || []).map(String));
    return (Array.isArray(list) ? list : []).filter((r) => !drop.has(String(r.id)));
  }

  return {
    SCHEMA: SCHEMA,
    TABLES: TABLES,
    REEL_FIELDS: REEL_FIELDS,
    entryToRow: entryToRow,
    rowToEntry: rowToEntry,
    mapState: mapState,
    rowsToState: rowsToState,
    diffFields: diffFields,
    mergeConflict: mergeConflict,
    planSync: planSync,
    applyPull: applyPull,
    mergeTrash,
    TRASH_KEEP_MS,
    outboxAdd: outboxAdd,
    outboxClear: outboxClear
  };
});
