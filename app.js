/* أرشيف ريلز — نظام المشاهدة (v3) */
(function () {
  'use strict';

  const F = window.FRA;
  const LS_KEY = 'fra.v3';
  const LS_KEY_OLD = 'fra.v2';
  const IDB_NAME = 'fra-posters';
  const IDB_VERSION = 7;
  const IDB_STORE = 'thumbs';
  const IDB_LEGACY = 'posters';
  const ART_STORE = 'articles';
  const SNAP_STORE = 'snaps';
  const BAK_STORE = 'autobak';
  const VER_STORE = 'artvers';
  const TR_STORE = 'transcripts';
  const SHOT_STORE = 'shots';
  const IDX_STORE = 'idx';
  const MAX_THUMBS = 300;
  const MAX_BYTES = 50 * 1024 * 1024;
  const MAX_POSTER_W = 480;
  const POSTER_QUALITY = 0.72;

  const ICON_FILM = '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M10 9.2v5.6l5-2.8z"/></svg>';

  const DEMO = [
    {
      url: 'https://www.facebook.com/reel/1863947697952668/',
      comments: [{ text: 'شرح مركبات القمر بتاعة ناسا — مفيد كمرجع سريع للتصميم الصناعي.', createdAt: '2026-12-18T19:00:00.000Z' }],
      tags: ['فضاء', 'تكنولوجيا']
    },
    {
      url: 'https://www.facebook.com/reel/1380134307388381/',
      comments: [{ text: 'رائد فضاء بيحكي عن تجاربه في محطة الفضاء — أحفظه للاستماع في الطريق.', createdAt: '2026-12-18T19:05:00.000Z' }],
      tags: ['فضاء', 'علوم']
    },
    {
      url: 'https://www.facebook.com/reel/10153231379946729/',
      comments: [{ text: 'طريقة مشاركة بوست مع الأصدقاء بس — إعدادات الخصوصية بتتشرح بسرعة.', createdAt: '2026-12-18T19:10:00.000Z' }],
      tags: ['فيسبوك', 'إعدادات']
    }
  ];

  const I18 = window.FRA_I18N || { t: (x) => x, lang: () => 'ar', locale: () => 'ar-EG', setLang: () => {}, localize: () => {} };
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const els = {};
  function cacheEls() {
    [
      'stats', 'search', 'themeToggle', 'menuBtn', 'menu', 'railTags', 'railViews', 'railStats', 'railSourcesTitle', 'ctxMenu',
      'railTagCount', 'tagManageBtn', 'railToggle', 'railClose', 'railBackdrop', 'rail', 'railSearch', 'railTabs', 'railSources',
      'tagManager', 'tagManagerList', 'tagManagerClose',
      'viewGrid', 'viewWatch', 'composer', 'addToggle', 'addBack', 'pvThumb', 'pvImg', 'pvBadge', 'pvTitle', 'pvMeta', 'pvTags', 'addRecent', 'addRecentList', 'langToggle', 'addForm', 'url', 'urlHint',
      'title', 'comment', 'tags', 'tagChipsComposer', 'tagSuggest', 'bulkToggle', 'bulkBox', 'bulk',
      'bulkRows', 'bulkSave', 'bulkClear', 'bulkHint', 'resetBtn', 'tagBar', 'onlyFav', 'sort',
      'clearFilters', 'filterNote', 'list', 'empty', 'emptyTitle', 'emptyText', 'emptyDemo',
      'pager', 'pageNums', 'prevPage', 'nextPage', 'rangeNote', 'pageSize', 'tagMode', 'cacheNote',
      'toasts', 'fab', 'watchBack', 'watchCrumb', 'watchFav', 'watchEdit', 'watchDelete',
      'watchStage', 'watchPoster', 'watchPh', 'watchPlay', 'watchFrame', 'watchBadge',
      'watchSkeleton', 'watchSideSkeleton', 'watchTitle', 'watchMeta', 'watchLink', 'watchTags',
      'commentList', 'commentCount', 'commentAdd', 'watchDescBlock', 'watchDesc', 'viewSearch', 'stageTools', 'stLockNote', 'stOpen', 'stHint', 'sqTagSelect', 'sqDates', 'sqDatesClear',
      'watchPrev', 'watchNext', 'watchPos', 'watchOpen', 'watchNote', 'watchDescHead', 'statusLeft', 'stSwipe', 'stSwipeTop', 'stSwipeHint', 'watchStage',
      'selBar', 'selCount', 'selFolder', 'selSection', 'selDelete', 'selClear', 'selToggle',
      'selAll', 'orgBtn', 'playCollection', 'watchPlaylist', 'watchPlaylistKind', 'watchPlaylistName',
      'watchPlaylistPos', 'watchPlaylistAuto', 'watchPlaylistStop',
      'watchFolder', 'watchSection', 'watchTagInput', 'tagChipsWatch', 'watchTagSuggest', 'related', 'relatedList',
      'txExtract', 'txSummarize', 'txCopy', 'txToNote', 'txStatus', 'txKeyBox', 'txProvider', 'txKey', 'txKeyTest', 'txKeyOut', 'txText', 'txDrop', 'txPick', 'txFile',
      'resBlock', 'resList', 'resForm', 'resUrl', 'resUrlRow', 'resLang', 'resCode', 'resCodeRow', 'resTitleIn', 'resSave', 'resCancel', 'resHint', 'resToggle', 'resAddLink', 'resAddCode', 'resCount',
      'artCard', 'artCardEmpty', 'artCardHas', 'artCardTitle', 'artCardExcerpt', 'artAdd', 'artOpen', 'artEditCard', 'artBack', 'artSaved', 'artRead', 'artEdit', 'artFull', 'artReadView', 'artTitle', 'artMeta', 'artProse', 'artEditor', 'artMd', 'artPreview', 'artWords', 'artImport', 'artImportInfo', 'artImportPeek', 'artImportBase', 'artImportOk', 'artImportPlain', 'artImportNo', 'artToolbar', 'installBtn', 'collectNewRow', 'collectNewName', 'collectNewSave', 'collectNewCancel', 'railFolders', 'railSections',
      'collectNewRow', 'collectNewName', 'collectNewSave', 'collectNewCancel', 'watchFolderNew', 'watchSectionNew',
      'watchEditor', 'editForm', 'editUrl', 'editTitleInput', 'editTags', 'tagChipsEdit',
      'editPoster', 'editPosterFile', 'editPosterClear', 'editPosterFetch', 'editPosterPreview',
      'editPosterHint', 'editCancel', 'editCancel2', 'importFile',
      'trashList', 'trashEmpty', 'trashNote', 'trashBack',
      'backupBar', 'backupBarText', 'backupNow', 'backupLater',
      'selTag', 'selFav', 'selExport', 'railSettings', 'railSettingsEntry',
      'settingsModal', 'settingsClose', 'setBackupInfo', 'setBackupNow', 'setRestore',
      'impFb', 'impBm', 'impOut',
      'viewReview', 'reviewList', 'reviewNote', 'reviewDigest', 'reviewBack',
      'viewTopics', 'topicsList', 'topicsNote', 'topicsBack', 'topicsAi', 'setSyncPreview', 'setSyncApply', 'setSyncOut',
      'viewArticles', 'articlesList', 'articlesNote', 'articlesBack', 'articlesBundle',
      'bottomNav', 'setGistPass', 'trBlock', 'trCount', 'trFetch', 'trPaste', 'trClear', 'trHint', 'trForm', 'trInput', 'trSave', 'trCancel', 'trPreview', 'setPiped', 'setInvidious', 'setTrStatus', 'versModal', 'versClose', 'versList', 'versNote', 'artVers', 'setBundle',
      'setSnapNow', 'setSnaps', 'setCheck', 'setRepair', 'setCheckOut',
      'setGistToken', 'setGistUp', 'setGistDown', 'setGistForget', 'setGistStatus',
      'setProvJina', 'setProvMicrolink', 'setProvNoembed', 'setAiLocal', 'setAiKey', 'setAiStatus',
      'readerModal', 'readerClose', 'readerTitle', 'readerText', 'readerMeta',
      'watchWatched',
      'updateBar', 'updateText', 'updateGo', 'updateLater', 'pasteUrl',
      'setSpaceFill', 'setSpaceText', 'setSpaceRefresh', 'setVersion', 'setErrs', 'setErrCopy', 'setErrClear',
      'watchApplied', 'reviewCopy', 'setArchiveDays', 'setArchiveOut', 'archiveChip',
      'watchInfo', 'watchProgress', 'watchRating', 'watchTake', 'watchStats', 'stageToolsToggle', 'watchTabs', 'playFiltered', 'prioBtn', 'watchCard', 'stQuote', 'cleanBlock', 'cleanList', 'cleanNote',
      'artSmaller', 'artBigger', 'artWidth', 'artFocus', 'artSpeak', 'artMark', 'artToc',
      'trFindRow', 'trFind', 'trFindOut', 'trHits', 'trQuote',
      'resumeRow', 'resumeList', 'onDayRow', 'onDayList', 'railMonths',
      'setEncExport', 'setEncImport', 'setEncOut', 'setDirPick', 'setDirForget', 'setDirOut', 'setAutoSync', 'setAutoSyncOut', 'editHistory',
      'artAi', 'askQ', 'askGo', 'askOut', 'askAnswer', 'askBox',
      'setSbUrl', 'setSbKey', 'setSbSave', 'setSbCfgOut', 'setSbEmail', 'setSbPass', 'setSbSignIn', 'setSbSignOut', 'setSbAuthOut', 'setSbSync', 'setSbSyncOut',
      'setSbOpenSignIn', 'viewSignin', 'cloudStateChip', 'siState', 'siForm', 'siEmail', 'siPass', 'siGo', 'siOut', 'siDone', 'siWho', 'siSyncNow', 'siSignOut', 'siSyncOut', 'siCfgOut', 'siBack', 'siLang', 'siTheme'
    ].forEach((id) => { els[id] = document.getElementById(id); });
    els.viewGrid = document.getElementById('view-grid');
    els.viewWatch = document.getElementById('view-watch');
    els.viewSearch = document.getElementById('view-search');
    els.viewArticle = document.getElementById('view-article');
    els.artToolbar = document.querySelector('.art-toolbar');
    els.viewAdd = document.getElementById('view-add');
    els.viewTrash = document.getElementById('view-trash');
    els.viewReview = document.getElementById('view-review');
    els.viewArticles = document.getElementById('view-articles');
    els.viewTopics = document.getElementById('view-topics');
    els.viewSignin = document.getElementById('view-signin');
    els.stageTools = document.getElementById('stageTools');
    /* v222: زرار التشغيل القديم اتشال — بقى زرار واحد (#stageBigPlay).
       بنحتفظ بعنصر منفصل مش متحط في الصفحة عشان مسارات قديمة بتقرا .hidden / .querySelector ما تقعش. */
    if (!els.watchPlay) {
      const ghost = document.createElement('button');
      ghost.type = 'button';
      ghost.hidden = true;
      const lbl = document.createElement('span');
      lbl.className = 'stage-play-label';
      ghost.appendChild(lbl);
      els.watchPlay = ghost;
    }
  }

  /* ===== الحالة ===== */
  let state = { entries: [], prefs: { theme: '', sort: 'new', onlyFav: false, sidebar: {} }, tagMeta: {}, folders: [], sections: [], trash: [], meta: {}, tombstones: [] };
  const posters = new Map();
  /* v122: مصغرة الصف من القاعدة (poster_url) لو مفيش مصغرة محلية — عشان جهاز جديد يبان فيه الصور */
  function posterFor(entry) {
    if (!entry) return '';
    const local = posters.get(entry.id);
    if (local) return local;
    const remote = String(entry.posterUrl || '');
    return /^https?:\/\//i.test(remote) ? remote : '';
  }
  const busy = new Set();
  let filter = { query: '', tags: [], untagged: false, tagMode: 'or', cover: '', after: '', before: '', page: 1, size: 12, source: '', folder: '', section: '', archived: '', noSection: false, noFolder: false, priority: '' };
  let viewIds = [];
  let route = { view: 'grid', id: '' };
  let editState = { id: null, poster: null, clear: false, file: '' };
  let playingId = '';
  let pendingEditId = '';
  let railQuery = '';
  let railTab = 'views';

  /* ===== تخزين المصغرات ===== */
  // ===== تخزين المصغرات كـ Blob في IndexedDB (نسخة 2) =====
  const thumbBlobs = new Map(); // id -> {blob, at, size}
  const shotRows = new Map(); // 'entryId:shotId' -> {id, entryId, name, at, size, w, h, blob}

  const idb = (function () {
    let dbp = null;
    function open() {
      if (!dbp) {
        dbp = new Promise((resolve, reject) => {
          if (!window.indexedDB) return reject(new Error('no idb'));
          const req = indexedDB.open(IDB_NAME, IDB_VERSION);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
            if (!db.objectStoreNames.contains(IDB_LEGACY)) db.createObjectStore(IDB_LEGACY);
            if (!db.objectStoreNames.contains(ART_STORE)) db.createObjectStore(ART_STORE);
            if (!db.objectStoreNames.contains(SNAP_STORE)) db.createObjectStore(SNAP_STORE);
            if (!db.objectStoreNames.contains(BAK_STORE)) db.createObjectStore(BAK_STORE);
            if (!db.objectStoreNames.contains(VER_STORE)) db.createObjectStore(VER_STORE);
            if (!db.objectStoreNames.contains(TR_STORE)) db.createObjectStore(TR_STORE);
            if (!db.objectStoreNames.contains(IDX_STORE)) db.createObjectStore(IDX_STORE);
            if (!db.objectStoreNames.contains(SHOT_STORE)) db.createObjectStore(SHOT_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return dbp;
    }
    async function tx(store, mode, fn) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const t = db.transaction(store, mode);
        let out;
        try { out = fn(t.objectStore(store)); } catch (e) { reject(e); return; }
        t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    }
    return {
      async get(store, k) { try { return await tx(store, 'readonly', (s) => s.get(k)); } catch (e) { return null; } },
      async set(store, k, v) { try { await tx(store, 'readwrite', (s) => s.put(v, k)); return true; } catch (e) { return false; } },
      async del(store, k) { try { await tx(store, 'readwrite', (s) => s.delete(k)); return true; } catch (e) { return false; } },
      async all(store) {
        try {
          const keys = await tx(store, 'readonly', (s) => s.getAllKeys());
          const vals = await tx(store, 'readonly', (s) => s.getAll());
          const map = new Map();
          (keys || []).forEach((k, i) => map.set(k, vals[i]));
          return map;
        } catch (e) { return new Map(); }
      }
    };
  })();

  async function pruneThumbs() {
    const list = Array.from(thumbBlobs.entries()).map(([id, rec]) => ({ id, at: rec.at || 0, size: rec.size || 0 }));
    let total = list.reduce((s, r) => s + r.size, 0);
    if (list.length <= MAX_THUMBS && total <= MAX_BYTES) return 0;
    list.sort((x, y) => x.at - y.at);
    let removed = 0;
    for (const row of list) {
      if (thumbBlobs.size <= MAX_THUMBS && total <= MAX_BYTES) break;
      const rec = thumbBlobs.get(row.id);
      if (rec && rec.url) URL.revokeObjectURL(rec.url);
      thumbBlobs.delete(row.id);
      posters.delete(row.id);
      total -= row.size;
      removed += 1;
      void idb.del(IDB_STORE, row.id);
    }
    if (removed) saveThumbIndex();
    return removed;
  }

  function saveThumbIndex() {
    // فهرس خفيف (من غير الصور) للعرض في الإحصائيات
    try {
      const idx = Array.from(thumbBlobs.values()).reduce((s, r) => s + (r.size || 0), 0);
      localStorage.setItem('fra.thumbs.bytes', String(idx));
      localStorage.setItem('fra.thumbs.count', String(thumbBlobs.size));
    } catch (e) { /* تجاهل */ }
  }

  function thumbStats() {
    let bytes = 0;
    thumbBlobs.forEach((r) => { bytes += r.size || 0; });
    return { count: thumbBlobs.size, bytes };
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  async function dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return await res.blob();
  }

  /* ===== تحميل/حفظ ===== */
  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY) || localStorage.getItem(LS_KEY_OLD);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const migrated = F.migrateState(parsed);
      state.entries = migrated.entries;
      state.prefs = Object.assign(state.prefs, migrated.prefs);
      state.tagMeta = parsed && parsed.tagMeta && typeof parsed.tagMeta === 'object' ? parsed.tagMeta : {};
      state.folders = Array.isArray(parsed && parsed.folders) ? parsed.folders.filter((f) => f && f.id && f.name) : [];
      state.sections = Array.isArray(parsed && parsed.sections) ? parsed.sections.filter((f) => f && f.id && f.name) : [];
      state.trash = Array.isArray(parsed && parsed.trash) ? parsed.trash.filter((r) => r && r.entry && r.entry.id) : [];
      state.meta = parsed && parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {};
      if (!localStorage.getItem(LS_KEY) && localStorage.getItem(LS_KEY_OLD)) {
        state.meta.fromOldKey = state.meta.fromOldKey || new Date().toISOString();
      }
      state.tombstones = Array.isArray(parsed && parsed.tombstones) ? parsed.tombstones.filter((t) => t && t.id) : [];
    } catch (e) { console.warn('load failed', e); }
  }

  /** الحالة زي ما بتتخزن: من غير نصوص المقالات (بتتخزن في IndexedDB من v84) */
  function storageState() {
    return F.splitArticles(state).state;
  }

  function save() {
    try {
      state.meta = state.meta || {};
      state.meta.lastChangeAt = new Date().toISOString();
      localStorage.setItem(LS_KEY, JSON.stringify(storageState()));
      scheduleIndexRebuild();
      return true;
    } catch (e) {
      logError('save', 'localStorage quota: ' + ((e && e.name) || 'error'));
      toast('مقدرتش أحفظ في المتصفح — المساحة مليانة. صدّر نسخة احتياطية بسرعة.', 'bad', 8000);
      return false;
    }
  }

  /* ===== المقالات: IndexedDB (v84) ===== */
  async function persistArticle(entry) {
    if (!entry || !entry.id) return false;
    const rec = F.articleRecord(entry);
    if (!rec) { void idb.del(ART_STORE, entry.id); return true; }
    const ok = await idb.set(ART_STORE, entry.id, rec);
    if (!ok && entry.article) {
      // IDB مش متاح (وضع خاص مثلًا): بنسيب النص في localStorage بدل ما يضيع
      entry.article.keepInline = true;
      save();
      toast(L('مقدرتش أخزن المقالة في قاعدة البيانات — هتفضل في تخزين المتصفح الأساسي.', 'Could not store the article in the database — it stays in basic browser storage.'), 'warn', 6000);
    } else if (ok && entry.article) {
      delete entry.article.keepInline;
    }
    return ok;
  }

  /** ترحيل مقالات النسخة القديمة من localStorage لـIndexedDB + تحميل الباقي */
  async function migrateArticles() {
    const legacy = [];
    state.entries.forEach((e) => {
      const rec = F.articleRecord(e);
      if (rec) legacy.push({ id: e.id, article: rec });
    });
    let moved = 0;
    for (const row of legacy) {
      if (await idb.set(ART_STORE, row.id, row.article)) moved += 1;
    }
    if (moved && moved === legacy.length) {
      // بنحفظ تاني بعد الفصل، فالنصوص بتطلع من localStorage وبتفضل في IDB
      state.meta = state.meta || {};
      state.meta.articlesMigratedAt = new Date().toISOString();
      save();
    } else if (moved) {
      // جزء فشل: بنسيب الباقي inline عشان مايضيعش
      legacy.forEach((row) => {
        const e = findEntry(row.id);
        if (e && e.article) e.article.keepInline = true;
      });
      save();
    }
    const stored = await idb.all(ART_STORE);
    const rows = [];
    stored.forEach((a, id) => rows.push({ id: id, article: a }));
    F.attachArticles(state, rows);
    return { moved: moved, stored: rows.length };
  }

  function applyTheme() {
    const pref = state.prefs.theme;
    const systemLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = pref || (systemLight ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f6fb' : '#0f1117');
    if (window.FRA_PWA) window.FRA_PWA.syncManifest();
  }

  function setStatus(text) { if (els.statusLeft) els.statusLeft.innerHTML = text; }

  /* ===== توست ===== */
  /* ===== SweetAlert2: كل الحوارات والتوستات من مكان واحد ===== */
  const L = (ar, en) => (I18.lang() === 'en' ? en : ar);
  // الأرقام اللي فيها فاصل (: / –) لازم تتعزل LTR عشان مايتقلبوش في RTL
  const bdi = (v) => '<bdi dir="ltr">' + esc(String(v)) + '</bdi>';
  function setHTML(el, html) { if (el) el.innerHTML = html; }
  function swalOn() { return !!(window.Swal && typeof window.Swal.fire === 'function'); }
  function swalPalette() {
    // الألوان بتيجي من CSS vars بتاعة التطبيق عشان تتبع الثيم تلقائيًا
    return {};
  }
  function swalOpts(extra) {
    const rtl = (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl';
    return Object.assign({
      buttonsStyling: false,
      reverseButtons: rtl,
      focusCancel: true,
      customClass: {
        popup: 'fra-swal',
        title: 'fra-swal-title',
        htmlContainer: 'fra-swal-text',
        actions: 'fra-swal-actions',
        confirmButton: 'fra-swal-btn fra-swal-ok',
        cancelButton: 'fra-swal-btn fra-swal-cancel',
        denyButton: 'fra-swal-btn fra-swal-danger',
        container: 'fra-swal-container'
      },
      didOpen: (pop) => { pop.setAttribute('dir', rtl ? 'rtl' : 'ltr'); }
    }, swalPalette(), extra || {});
  }

  /** تأكيد حقيقي (مش confirm الأصلي) — بيرجع true/false */
  async function swConfirm(o) {
    const opt = o || {};
    if (!swalOn()) return false;
    const danger = opt.danger !== false;
    const res = await Swal.fire(swalOpts({
      icon: danger ? 'warning' : 'question',
      title: opt.title || L('متأكد؟', 'Are you sure?'),
      html: opt.text ? '<span>' + esc(opt.text) + '</span>' : undefined,
      showCancelButton: true,
      confirmButtonText: opt.confirmText || (danger ? L('احذف', 'Delete') : L('تأكيد', 'Confirm')),
      cancelButtonText: opt.cancelText || L('إلغاء', 'Cancel'),
      customClass: Object.assign(swalOpts().customClass, {
        confirmButton: 'fra-swal-btn ' + (danger ? 'fra-swal-danger' : 'fra-swal-ok')
      }),
      didOpen: (pop) => {
        pop.setAttribute('dir', (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl' ? 'rtl' : 'ltr');
        const cancel = Swal.getCancelButton();
        if (cancel) cancel.focus();
      }
    }));
    flushToasts();
    return !!res.isConfirmed;
  }

  /** إدخال نص (بديل prompt) */
  async function swPrompt(o) {
    const opt = o || {};
    if (!swalOn()) return null;
    const res = await Swal.fire(swalOpts({
      title: opt.title || '',
      input: 'text',
      inputValue: opt.value || '',
      inputPlaceholder: opt.placeholder || '',
      showCancelButton: true,
      confirmButtonText: opt.confirmText || L('حفظ', 'Save'),
      cancelButtonText: opt.cancelText || L('إلغاء', 'Cancel'),
      customClass: Object.assign(swalOpts().customClass, { confirmButton: 'fra-swal-btn fra-swal-ok' }),
      inputValidator: (v) => (v && String(v).trim() ? undefined : L('اكتب اسم الأول.', 'Type a name first.'))
    }));
    flushToasts();
    return res.isConfirmed ? String(res.value || '').trim() : null;
  }

  const SWAL_ICON = { ok: 'success', warn: 'warning', bad: 'error' };

  function swalToastFire(message, kind, ms, action) {
    const rtl = (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl';
    const base = swalOpts({
      title: message,
      toast: true,
      position: rtl ? 'bottom-start' : 'bottom-end',
      showConfirmButton: !!action,
      confirmButtonText: action ? action.label : undefined,
      showCloseButton: false,
      timer: action ? Math.max(ms || 6000, 7000) : (ms || 3200),
      timerProgressBar: true,
      customClass: {
        popup: 'fra-toast',
        title: 'fra-toast-title',
        confirmButton: 'fra-toast-btn',
        container: 'fra-toast-container',
        actions: 'fra-toast-actions'
      },
      didOpen: (el) => {
        el.setAttribute('dir', rtl ? 'rtl' : 'ltr');
        el.addEventListener('mouseenter', Swal.stopTimer);
        el.addEventListener('mouseleave', Swal.resumeTimer);
      }
    });
    if (action) base.preConfirm = () => { try { action.fn(); } catch (e) {} return true; };
    if (kind && SWAL_ICON[kind]) base.icon = SWAL_ICON[kind];
    return Swal.fire(base).then(() => {});
  }

  const toastQueue = [];
  function modalOpen() {
    const pop = window.Swal && Swal.getPopup && Swal.getPopup();
    return !!(pop && Swal.isVisible && Swal.isVisible() && !pop.classList.contains('swal2-toast'));
  }
  let flushTries = 0;
  function flushToasts() {
    if (!toastQueue.length) { flushTries = 0; return; }
    if (modalOpen() && flushTries < 25) { flushTries += 1; setTimeout(flushToasts, 200); return; }
    flushTries = 0;
    const next = toastQueue.shift();
    if (!next) return;
    swalToastFire(next.message, next.kind, next.ms, next.action);
    if (toastQueue.length) setTimeout(flushToasts, 300);
  }

  function toast(message, kind, ms) {
    if (!swalOn()) return { text() { return this; }, action() { return this; }, close() {} };
    if (modalOpen()) { toastQueue.push({ message, kind, ms, action: null }); setTimeout(flushToasts, 260); return toastApi(message, kind, ms); }
    swalToastFire(message, kind, ms, null);
    return toastApi(message, kind, ms);
  }

  function toastApi(message, kind, ms) {
    const api = {
      el: null,
      text(next) { if (swalOn() && Swal.getPopup()) { const t = Swal.getPopup().querySelector('.fra-toast-title, .swal2-title'); if (t) t.textContent = next; } return api; },
      action(label, fn) {
        if (!swalOn()) return api;
        if (modalOpen()) { toastQueue.push({ message, kind, ms, action: { label, fn } }); setTimeout(flushToasts, 260); return api; }
        Swal.close();
        swalToastFire(message, kind, ms, { label, fn });
        return api;
      },
      close() { if (swalOn()) Swal.close(); }
    };
    return api;
  }

  /* ===== أدوات ===== */
  const findEntry = (id) => state.entries.find((e) => e.id === id) || null;

  function kindText(kind) {
    return ({
      reel: 'ريل', share: 'ريل مشارك', watch: 'فيديو', video: 'فيديو', story: 'ستوري', photo: 'صورة',
      shorts: 'شورتس', live: 'بث مباشر', youtube: 'يوتيوب', other: 'رابط'
    })[kind] || 'ريل';
  }

  function sourceInfo(entry) {
    const src = F.sourceOf(entry);
    if (src === 'youtube') {
      const isShorts = F.normalizeUrl(entry.url).kind === 'shorts';
      return { key: 'youtube', label: isShorts ? 'يوتيوب · شورتس' : 'يوتيوب', short: 'يوتيوب' };
    }
    if (src === 'facebook') {
      const kind = F.normalizeUrl(entry.url).kind;
      const isReel = kind === 'reel' || kind === 'share';
      return { key: 'facebook', label: isReel ? 'فيسبوك · ريلز' : 'فيسبوك', short: isReel ? 'ريلز' : 'فيسبوك' };
    }
    if (src === 'instagram') {
      const isReel = F.normalizeUrl(entry.url).kind === 'igreel';
      return { key: 'instagram', label: isReel ? 'إنستجرام · ريلز' : 'إنستجرام', short: 'إنستجرام' };
    }
    if (src === 'tiktok') return { key: 'tiktok', label: 'تيك توك', short: 'تيك توك' };
    if (src === 'x') return { key: 'x', label: 'إكس (تويتر)', short: 'إكس' };
    return { key: 'other', label: 'رابط خارجي', short: 'رابط' };
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function todayStamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove(); return ok;
      } catch (err) { return false; }
    }
  }

  /* ===== جلب البيانات والمصغرات ===== */
  const META_TIMEOUT = 9000;

  function metaProviders() {
    const p = (state.prefs && state.prefs.meta) || {};
    return { jina: p.jina !== false, microlink: p.microlink !== false, noembed: p.noembed !== false };
  }

  async function fetchWithTimeout(url, opts, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctl) { try { ctl.abort(); } catch (e) {} } }, ms || META_TIMEOUT);
    try {
      return await fetch(url, Object.assign({}, opts || {}, ctl ? { signal: ctl.signal } : {}));
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchMetaJina(url) {
    const res = await fetchWithTimeout('https://r.jina.ai/' + url, { headers: { 'X-Return-Format': 'html' } });
    if (!res.ok) throw new Error('jina HTTP ' + res.status);
    const html = await res.text();
    const og = F.parseMetaTags(html);
    if (!og.title && !og.image) throw new Error('jina: مفيش og tags');
    return { title: F.cleanFbTitle(og.title || ''), desc: String(og.desc || '').replace(/\s+/g, ' ').trim().slice(0, 400), image: og.image || '' };
  }

  async function fetchMetaMicrolink(url) {
    const res = await fetchWithTimeout('https://api.microlink.io/?meta=true&url=' + encodeURIComponent(url), { mode: 'cors' });
    if (!res.ok) throw new Error('microlink HTTP ' + res.status);
    const json = await res.json();
    if (!json || json.status !== 'success' || !json.data) throw new Error((json && json.message) || 'microlink فشل');
    const d = json.data;
    return { title: F.cleanFbTitle(d.title || ''), desc: String(d.description || '').replace(/\s+/g, ' ').trim().slice(0, 400), image: (d.image && d.image.url) || '' };
  }

  /** noembed: عنوان وكاتب وصورة لأغلب المواقع (يوتيوب ومواقع تانية) — من غير مفتاح */
  async function fetchMetaNoembed(url) {
    const res = await fetchWithTimeout('https://noembed.com/embed?url=' + encodeURIComponent(url), { mode: 'cors' });
    if (!res.ok) throw new Error('noembed HTTP ' + res.status);
    const j = await res.json();
    if (!j || j.error) throw new Error((j && j.error) || 'noembed فشل');
    const title = F.cleanFbTitle(j.title || '');
    if (!title && !j.thumbnail_url) throw new Error('noembed: مفيش بيانات');
    return {
      title: title,
      desc: String(j.author_name || '').replace(/\s+/g, ' ').trim().slice(0, 400),
      image: j.thumbnail_url || ''
    };
  }

  async function fetchYouTubeMeta(url) {
    const info = F.normalizeUrl(url);
    if (!info.isYouTube) throw new Error('مش يوتيوب');
    let title = '';
    let author = '';
    try {
      const res = await fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent(info.url) + '&format=json', { mode: 'cors' });
      if (res.ok) {
        const j = await res.json();
        title = String(j.title || '').trim();
        author = String(j.author_name || '').trim();
      }
    } catch (e) { /* نكمل بالمصغرة */ }
    if (!title) {
      try {
        const html = await (await fetch('https://r.jina.ai/' + info.url, { headers: { 'X-Return-Format': 'html' } })).text();
        const og = F.parseMetaTags(html);
        title = og.title || '';
        author = author || '';
      } catch (e) { /* تجاهل */ }
    }
    return {
      title: title || '',
      desc: author ? 'قناة: ' + author : '',
      image: F.ytThumb(info.id, 'maxresdefault'),
      imageFallback: F.ytThumb(info.id, 'hqdefault'),
      author
    };
  }

  /** سلسلة المصادر: يوتيوب oEmbed ← jina ← Microlink ← noembed ← عنوان من الرابط نفسه */
  async function fetchMeta(url) {
    const info = F.normalizeUrl(url);
    if (info.isYouTube) {
      try {
        const yt = await fetchYouTubeMeta(url);
        if (yt && (yt.title || yt.image)) return yt;
      } catch (e) { /* نكمل بالسلسلة */ }
    }
    const enabled = metaProviders();
    const chain = [];
    if (enabled.jina) chain.push(fetchMetaJina);
    if (enabled.microlink) chain.push(fetchMetaMicrolink);
    if (enabled.noembed) chain.push(fetchMetaNoembed);
    const errors = [];
    let best = null;
    for (const source of chain) {
      try {
        const meta = await source(url);
        if (meta && (meta.title || meta.image)) {
          if (!best) best = meta;
          else {
            if (!best.image && meta.image) best.image = meta.image;
            if (!best.title && meta.title) best.title = meta.title;
            if (!best.desc && meta.desc) best.desc = meta.desc;
          }
          if (best.image && best.title) return best;
        } else errors.push(source.name + ': فاضي');
      } catch (e) { errors.push(source.name + ': ' + (e && e.message ? e.message : 'خطأ')); }
    }
    if (best) return best;
    if (info.ok) {
      // مفيش إنترنت أو كل المصادر فشلت: بنكمل بعنوان من الرابط نفسه بدل ما الإضافة تفشل
      return { title: F.deriveTitle(info), desc: '', image: '', fallback: true, errors: errors.join(' · ') };
    }
    throw new Error(errors.join(' · ') || 'مش قادر أجيب بيانات الرابط');
  }

  async function blobToPoster(blob) {
    const bmp = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_POSTER_W / bmp.width);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const encode = (type) => new Promise((resolve) => {
      if (!canvas.toBlob) { resolve(null); return; }
      canvas.toBlob((b) => resolve(b), type, POSTER_QUALITY);
    });
    // v95: WebP الأول (أخف بكتير من JPEG)، ولو المتصفح مش بيدعمه بنرجع لـJPEG
    const webp = await encode('image/webp');
    if (webp && /^image\/webp/.test(webp.type || '')) return webp;
    return await encode('image/jpeg');
  }

  async function fetchPoster(imageUrl) {
    const sources = [
      'https://wsrv.nl/?url=' + encodeURIComponent(imageUrl) + '&w=' + MAX_POSTER_W + '&output=jpg&q=72&we',
      imageUrl
    ];
    for (const src of sources) {
      try {
        const res = await fetch(src, { mode: 'cors', cache: 'force-cache' });
        if (!res.ok) continue;
        const blob = await res.blob();
        if (!/^image\//.test(blob.type)) continue;
        return await blobToPoster(blob);
      } catch (e) { /* المصدر اللي بعده */ }
    }
    return '';
  }

  async function setPoster(id, blob) {
    const prev = thumbBlobs.get(id);
    if (prev && prev.url) URL.revokeObjectURL(prev.url);
    if (blob && blob.size) {
      const url = URL.createObjectURL(blob);
      const rec = { blob, url, at: Date.now(), size: blob.size };
      thumbBlobs.set(id, rec);
      posters.set(id, url);
      await idb.set(IDB_STORE, id, { blob, at: rec.at, size: rec.size });
      saveThumbIndex();
      await pruneThumbs();
    } else {
      thumbBlobs.delete(id);
      posters.delete(id);
      await idb.del(IDB_STORE, id);
      saveThumbIndex();
    }
  }

  async function enrich(id) {
    const entry = findEntry(id);
    if (!entry || busy.has(id)) return;
    busy.add(id);
    refreshCurrentView();
    try {
      const meta = await fetchMeta(entry.url);
      if (!entry.titleTyped && meta.title && !meta.fallback) entry.title = meta.title;
      if (meta.fallback) entry.enrichFallback = true; else delete entry.enrichFallback;
      if (meta.desc) entry.desc = meta.desc;
      if (meta.image) {
        let poster = await fetchPoster(meta.image);
        if (!poster && meta.imageFallback) poster = await fetchPoster(meta.imageFallback);
        if (!poster) poster = await fetchPoster(meta.image.replace('maxresdefault', 'hqdefault'));
        if (poster) await setPoster(entry.id, poster);
      }
      entry.enrichedAt = new Date().toISOString();
      delete entry.enrichError;
      save();
    } catch (e) {
      entry.enrichError = String((e && e.message) || e);
      // أوفلاين: بنعلّمه عشان يتجاب تاني أول ما النت يرجع (v87)
      if (!navigator.onLine) entry.enrichPending = true;
    } finally {
      busy.delete(id);
      refreshCurrentView();
    }
  }

  /** الريلز اللي اتضافت أوفلاين: بنجيب بياناتها أول ما النت يرجع */
  async function flushPendingEnrich() {
    const pending = state.entries.filter((e) => e && e.enrichPending);
    if (!pending.length || !navigator.onLine) return 0;
    let done = 0;
    for (const e of pending) {
      delete e.enrichPending;
      await enrich(e.id);
      done += 1;
    }
    save();
    refreshCurrentView();
    if (done) toast(L('النت رجع — اتجابت بيانات ' + done + ' ريل.', 'Back online — metadata fetched for ' + done + ' reels.'), 'ok', 4500);
    return done;
  }

  function bindOffline() {
    window.addEventListener('online', () => { void flushPendingEnrich(); });
    if (!navigator.onLine) document.documentElement.classList.add('is-offline');
    window.addEventListener('offline', () => {
      document.documentElement.classList.add('is-offline');
      toast(L('مفيش نت — الإضافة شغالة، والعنوان والمصغرة هيتجيبوا أول ما يرجع.', 'Offline — adding still works; titles and thumbnails will fill in when you are back.'), 'warn', 6000);
    });
    window.addEventListener('online', () => document.documentElement.classList.remove('is-offline'));
  }

  async function fetchMissingPosters() {
    const missing = state.entries.filter((e) => !posters.get(e.id) && !busy.has(e.id));
    if (!missing.length) { toast('كل الريلز عندها مصغرات بالفعل.', 'ok'); return; }
    const t = toast('بجيب المصغرات… 0/' + missing.length);
    let ok = 0;
    for (let i = 0; i < missing.length; i += 1) {
      t.text(L('بجيب المصغرات… ', 'Fetching thumbnails… ') + (i + 1) + '/' + missing.length);
      setStatus(L('بجيب المصغرة ', 'Fetching thumbnail ') + bdi((i + 1) + '/' + missing.length));
      await enrich(missing[i].id);
      if (posters.get(missing[i].id)) ok += 1;
    }
    t.text('خلصت: ' + ok + ' مصغرة من ' + missing.length, 'ok');
    setStatus('جاهز');
  }

  /* ===== راوتر ===== */
  let hashBound = false;
  function bindHash() {
    if (hashBound) return;
    hashBound = true;
    window.addEventListener('hashchange', routeNow);
  }

  function navigateTo(hash) {
    if (location.hash === hash) routeNow();
    else location.hash = hash;
  }

  function routeNow() {
    if (gateMode) {
      const r = F.parseRoute(location.hash || '#/');
      route = r;
      Array.prototype.forEach.call(document.querySelectorAll('#main > .view'), (v) => { v.hidden = v.id !== 'view-signin'; });
      if (els.viewSignin) els.viewSignin.hidden = false;
      renderSignIn();
      return;
    }
    route = F.parseRoute(location.hash);
    if (route.view === 'grid') {
      readHashFilters();
      els.search.value = filter.query;
      els.onlyFav.checked = !!state.prefs.onlyFav;
      if (els.pageSize) els.pageSize.value = String(filter.size || 12);
      if (els.tagMode) {
        els.tagMode.textContent = 'تاجات: ' + (filter.tagMode === 'and' ? 'و (AND)' : 'أو (OR)');
        els.tagMode.setAttribute('aria-pressed', filter.tagMode === 'and' ? 'true' : 'false');
      }
    }
    const entry = route.view === 'watch' ? findEntry(route.id) : null;
    if (route.view === 'watch' && !entry) {
      route = { view: 'grid', id: '' };
      toast('الريل ده مش موجود.', 'warn');
    }
    els.viewGrid.hidden = route.view !== 'grid';
    els.viewWatch.hidden = route.view !== 'watch';
    syncSwipeLayer();
    /* v219: خرجت من صفحة الريل → الفيديو يقف (كان بيفضل شغال وهو مخفي) */
    if (route.view !== 'watch') pausePlayer({ silent: true });
    else watchStageObserver();
    if (els.viewTrash) els.viewTrash.hidden = route.view !== 'trash';
    if (els.viewReview) els.viewReview.hidden = route.view !== 'review';
    if (els.viewArticles) els.viewArticles.hidden = route.view !== 'articles';
    if (els.viewTopics) els.viewTopics.hidden = route.view !== 'topics';
    if (els.viewArticle) els.viewArticle.hidden = route.view !== 'article';
    if (els.viewAdd) els.viewAdd.hidden = route.view !== 'add';
    if (els.viewSearch) els.viewSearch.hidden = route.view !== 'search';
    if (els.viewSignin) els.viewSignin.hidden = route.view !== 'signin';
    const vShots = document.getElementById('view-shots');
    if (vShots) vShots.hidden = route.view !== 'shots';
    if (route.view === 'watch') {
      recordOpen(entry);
      renderWatch(entry);
      /* v210: تشغيل تلقائي مرة واحدة لكل ريل عند فتحه — مش مع كل إعادة رسم */
      const rid = entry && entry.id;
      if (rid && AUTOPLAY.lastId !== rid) {
        AUTOPLAY.lastId = rid;
        setTimeout(() => { if (route.id === rid) autoplayWatch(); }, 80);
      }
    }
    else if (route.view === 'article') {
      const ae = findEntry(route.id);
      if (!ae) { route = { view: 'grid', id: '' }; toast('الفيديو ده مش موجود.', 'warn'); els.viewGrid.hidden = false; renderGrid(); }
      else { artMode = route.edit ? 'edit' : 'read'; renderArticle(ae); }
    }
    else if (route.view === 'signin') renderSignIn();
    else if (route.view === 'trash') renderTrash();
    else if (route.view === 'review') renderReview();
    else if (route.view === 'articles') renderArticles();
    else if (route.view === 'topics') renderTopics();
    else if (route.view === 'shots') renderShotsPage();
    else if (route.view === 'add') renderAddPage();
    else if (route.view === 'search') {
      if (route.q) {
        const qp = new URLSearchParams(route.q);
        const qv = qp.get('q');
        if (qv != null && qv !== sState.q) sState.q = qv;
        // v191: الصفحة وحجمها في الرابط — الرجوع من ريل بيرجّعك لنفس الصفحة
        const pv = Number(qp.get('page') || 0);
        sState.page = pv > 0 ? pv : 1;
        const sv = Number(qp.get('size') || 0);
        if (sv === 25 || sv === 50 || sv === 100) sState.size = sv;
      }
      renderSearch();
    }
    else renderGrid();
    renderSidebar();
    renderStats();
    syncBottomNav();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function syncBottomNav() {
    if (!els.bottomNav) return;
    const cur = route.view === 'grid' ? 'grid' : route.view;
    $$('#bottomNav [data-bn]').forEach((b) => {
      const on = b.dataset.bn === cur || (cur === 'watch' && b.dataset.bn === 'grid') || (cur === 'articles' && b.dataset.bn === 'review');
      b.classList.toggle('is-active', !!on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }

  function refreshCurrentView() {
    if (route.view === 'watch') renderWatch(findEntry(route.id));
    else if (route.view === 'shots') renderShotsPage();
    else if (route.view === 'add') renderAddPage();
    else if (route.view === 'search') {
      if (route.q) {
        const qp = new URLSearchParams(route.q);
        const qv = qp.get('q');
        if (qv != null && qv !== sState.q) sState.q = qv;
        // v191: الصفحة وحجمها في الرابط — الرجوع من ريل بيرجّعك لنفس الصفحة
        const pv = Number(qp.get('page') || 0);
        sState.page = pv > 0 ? pv : 1;
        const sv = Number(qp.get('size') || 0);
        if (sv === 25 || sv === 50 || sv === 100) sState.size = sv;
      }
      renderSearch();
    }
    else renderGrid();
  }

  /* ===== صفحة البحث والفلترة ===== */
  const sState = { q: '', tags: [], source: '', fav: false, cover: false, untagged: false, after: '', before: '', sort: 'new', mode: 'or', view: 'large', hasArticle: false, hasRes: false, hasCode: false, noComment: false, domain: '', page: 1, size: 50, sig: '' };

  /* v191: تقليب صفحات البحث — التقطيع في الذاكرة، وتغيير أي فلتر يرجّع لأول صفحة */
  function sSig() {
    return JSON.stringify([sState.q, sState.tags, sState.source, sState.fav, sState.cover, sState.untagged, sState.after, sState.before, sState.sort, sState.mode, sState.hasArticle, sState.hasRes, sState.hasCode, sState.noComment, sState.domain]);
  }
  function sPageCount(total) { return Math.max(1, Math.ceil(total / Math.max(1, sState.size))); }
  function sGo(page) {
    const total = searchView().length;
    const max = sPageCount(total);
    sState.page = Math.min(Math.max(1, Math.round(page)), max);
    renderSearch();
  }

  function searchView() {
    const parsed = F.parseSearch(sState.q);
    const tags = sState.tags.slice();
    (parsed.tags || []).forEach((t) => { if (!tags.some((x) => F.tagKey(x) === F.tagKey(t))) tags.push(t); });
    const useIdxS = !!(searchIdx && parsed.text);
    let list = F.filterAdvanced(state.entries, {
      text: useIdxS ? '' : parsed.text,
      tags: tags,
      tagMode: sState.mode,
      source: sState.source || parsed.source || '',
      onlyFav: sState.fav || parsed.fav,
      cover: sState.cover ? 'yes' : (parsed.cover || ''),
      posterIds: new Set(thumbBlobs.keys()),
      after: sState.after || parsed.after,
      before: sState.before || parsed.before,
      hasArticle: sState.hasArticle,
      hasResources: sState.hasRes,
      hasCode: sState.hasCode,
      noComment: sState.noComment,
      resourceDomain: sState.domain,
      applied: parsed.applied,
      archived: parsed.archived ? 'only' : '',
      archiveDays: archiveDays(),
      nowIso: new Date().toISOString(),
      tagMeta: state.tagMeta
    });
    if (sState.untagged) list = list.filter((e) => !(e.tags || []).length);
    if (useIdxS && !parsed.sort) {
      const ranked = applyIndexToList(list, parsed.text);
      if (ranked) return ranked;
    }
    list = F.sortAdvanced(list, parsed.sort || sState.sort);
    return list;
  }

  function renderSearchFacets() {
    const srcBox = document.getElementById('sqSources');
    if (srcBox) {
      srcBox.innerHTML = '';
      [['', 'الكل'], ['youtube', 'يوتيوب'], ['facebook', 'فيسبوك'], ['other', 'روابط تانية']].forEach(([key, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.setAttribute('aria-pressed', sState.source === key ? 'true' : 'false');
        b.textContent = label;
        b.addEventListener('click', () => { sState.source = key; renderSearch(); });
        srcBox.appendChild(b);
      });
    }
    if (tagSelect) {
      const tags = F.tagList(state.entries, state.tagMeta).filter((t) => !t.hidden);
      tagSelect.clearOptions();
      tags.forEach((t) => tagSelect.addOption({ value: t.tag, text: t.tag + ' · ' + t.count }));
      const wanted = sState.tags.map((x) => String(x));
      const current = tagSelect.getValue();
      const same = current.length === wanted.length && current.every((v, i) => v === wanted[i]);
      if (!same) tagSelect.setValue(wanted, true);
      tagSelect.refreshOptions(false);
    }
    const domSel = document.getElementById('sqDomain');
    if (domSel) {
      const counts = new Map();
      state.entries.forEach((e) => (e.resources || []).forEach((r) => {
        const d = String((r && r.domain) || '').toLowerCase();
        if (d) counts.set(d, (counts.get(d) || 0) + 1);
      }));
      const list = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 40);
      const keep = domSel.value;
      domSel.innerHTML = '';
      const all = document.createElement('option');
      all.value = '';
      all.textContent = 'كل المواقع';
      domSel.appendChild(all);
      list.forEach(([d, n]) => {
        const o = document.createElement('option');
        o.value = d;
        o.textContent = d + ' · ' + n;
        domSel.appendChild(o);
      });
      domSel.value = list.some(([d]) => d === keep) ? keep : '';
    }
    const tm = document.getElementById('sqTagMode');
    if (tm) tm.textContent = sState.mode === 'and' ? 'و (AND)' : 'أو (OR)';
  }

  function renderSearch() {
    if (!els.viewSearch) return;
    const input = document.getElementById('sq');
    if (input && input.value !== sState.q) input.value = sState.q;
    const fav = document.getElementById('sqFav');
    if (fav) fav.checked = sState.fav;
    const cover = document.getElementById('sqCover');
    if (cover) cover.checked = sState.cover;
    const untagged = document.getElementById('sqUntagged');
    if (untagged) untagged.checked = sState.untagged;
    const sync = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
    sync('sqHasArticle', sState.hasArticle);
    sync('sqHasRes', sState.hasRes);
    sync('sqHasCode', sState.hasCode);
    sync('sqNoComment', sState.noComment);
    const domSel = document.getElementById('sqDomain');
    if (domSel && domSel.value !== sState.domain) domSel.value = sState.domain;
    syncDates();
    const sort = document.getElementById('sqSort');
    if (sort) sort.value = sState.sort;
    $$('[data-sview]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sview === sState.view ? 'true' : 'false'));

    renderSearchFacets();
    const all = searchView();
    const sig = sSig();
    if (sig !== sState.sig) { sState.sig = sig; sState.page = 1; }
    const pages = sPageCount(all.length);
    if (sState.page > pages) sState.page = pages;
    if (sState.page < 1) sState.page = 1;
    const start = (sState.page - 1) * sState.size;
    const list = all.slice(start, start + sState.size);
    // v156: التنقّل جوه صفحة الريل يتبع نتايج البحث كلها (مش الصفحة بس)
    viewIds = all.map((e) => e.id);
    const box = document.getElementById('searchResults');
    box.dataset.view = sState.view;
    box.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((e) => frag.appendChild(cardEl(e)));
    box.appendChild(frag);
    const empty = document.getElementById('sqEmpty');
    if (empty) empty.hidden = list.length > 0;
    const pager = document.getElementById('sqPager');
    if (pager) {
      pager.hidden = all.length <= sState.size && sState.page === 1;
      const info = document.getElementById('sqPageInfo');
      if (info) {
        const from = all.length ? start + 1 : 0;
        const to = Math.min(start + sState.size, all.length);
        info.textContent = L('صفحة ' + sState.page + ' من ' + pages + ' · ' + from + '–' + to + ' من ' + all.length, 'Page ' + sState.page + ' of ' + pages + ' · ' + from + '–' + to + ' of ' + all.length);
      }
      const first = document.getElementById('sqFirst');
      const prev = document.getElementById('sqPrev');
      const next = document.getElementById('sqNext');
      const last = document.getElementById('sqLast');
      if (first) first.disabled = sState.page <= 1;
      if (prev) prev.disabled = sState.page <= 1;
      if (next) next.disabled = sState.page >= pages;
      if (last) last.disabled = sState.page >= pages;
      const sizeSel = document.getElementById('sqPageSize');
      if (sizeSel && sizeSel.value !== String(sState.size)) sizeSel.value = String(sState.size);
    }
    const count = document.getElementById('sqCount');
    if (count) {
      const bits = [];
      if (sState.q) bits.push('«' + sState.q + '»');
      if (sState.tags.length) bits.push('تاجات: ' + sState.tags.join('، '));
      if (sState.source) bits.push('المصدر: ' + ({ youtube: 'يوتيوب', facebook: 'فيسبوك', other: 'روابط تانية' }[sState.source] || sState.source));
      if (sState.fav) bits.push('المفضلة');
      if (sState.cover) bits.push('بغلاف');
      if (sState.untagged) bits.push('بدون تاج');
      if (sState.after) bits.push('من ' + sState.after);
      if (sState.before) bits.push('إلى ' + sState.before);
      count.textContent = all.length + ' نتيجة من ' + state.entries.length + (bits.length ? ' — ' + bits.join(' · ') : '');
    }
    const qp2 = new URLSearchParams();
    if (sState.q) qp2.set('q', sState.q);
    if (sState.page > 1) qp2.set('page', String(sState.page));
    if (sState.size !== 50) qp2.set('size', String(sState.size));
    const qs = qp2.toString();
    const hash = '#/search' + (qs ? '?' + qs : '');
    if (location.hash !== hash) history.replaceState(null, '', hash);
    setStatus(L('بحث: ', 'Search: ') + all.length + L(' نتيجة', ' results') + (pages > 1 ? L(' — صفحة ' + sState.page + ' من ' + pages, ' — page ' + sState.page + ' of ' + pages) : ''));
  }

  /* ===== الشبكة ===== */
  function parsedQuery() {
    return F.parseSearch(filter.query);
  }

  /** عدد أيام الأرشيف التلقائي (0 = مقفول) */
  function archiveDays() {
    const d = Number((state.prefs && state.prefs.archiveAfterDays) || 0);
    return Number.isFinite(d) && d > 0 ? Math.floor(d) : 0;
  }

  function currentView() {
    const parsed = parsedQuery();
    const tags = filter.tags.concat(parsed.tags);
    const useIdx = !!(searchIdx && parsed.text);
    let list = F.filterAdvanced(state.entries, {
      text: useIdx ? '' : parsed.text,
      tags,
      tagMode: filter.tagMode,
      onlyFav: state.prefs.onlyFav || parsed.fav,
      cover: filter.cover || parsed.cover,
      after: filter.after || parsed.after,
      before: filter.before || parsed.before,
      posterIds: new Set(thumbBlobs.keys()),
      source: filter.source || parsed.source,
      applied: parsed.applied,
      archived: filter.archived === 'only' || parsed.archived ? 'only' : '',
      archiveDays: archiveDays(),
      nowIso: new Date().toISOString(),
      tagMeta: state.tagMeta
    });
    if (filter.untagged) list = list.filter((e) => !(e.tags || []).length);
    if (filter.folder) list = list.filter((e) => (e.folderId || '') === filter.folder);
    if (filter.section) list = list.filter((e) => (e.sectionId || '') === filter.section);
    /* v216: فلترة التنظيم — «بدون قسم/فولدر بس» أو إخفاء اللي من غيرهم */
    if (filter.noSection) list = list.filter((e) => !(e.sectionId || ''));
    else if (state.prefs && state.prefs.hideNoSection) list = list.filter((e) => !!(e.sectionId || ''));
    if (filter.noFolder) list = list.filter((e) => !(e.folderId || ''));
    else if (state.prefs && state.prefs.hideNoFolder) list = list.filter((e) => !!(e.folderId || ''));
    if (filter.priority) list = list.filter((e) => rx(e).priority === filter.priority);
    if (useIdx && !parsed.sort) {
      const ranked = applyIndexToList(list, parsed.text);
      if (ranked) return ranked;
    }
    const sortKey = parsed.sort || state.prefs.sort;
    if (sortKey === 'rating') {
      return F.sortAdvanced(list, 'new').slice().sort((a, b) => (Number(rx(b).rating) || 0) - (Number(rx(a).rating) || 0) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    }
    if (sortKey === 'priority') {
      const w = (e) => (rx(e).priority === 'soon' ? 0 : rx(e).priority === 'later' ? 2 : 1);
      return F.sortAdvanced(list, 'new').slice().sort((a, b) => w(a) - w(b));
    }
    if (sortKey === 'longest') {
      return F.sortAdvanced(list, 'new').slice().sort((a, b) => rxDurMs(b) - rxDurMs(a));
    }
    return F.sortAdvanced(list, sortKey);
  }

  /* ===== الصفحة في الراوت ===== */
  function readHashFilters() {
    const raw = String(location.hash || '');
    const qi = raw.indexOf('?');
    if (qi === -1) return;
    const params = new URLSearchParams(raw.slice(qi + 1));
    const num = (k, def) => { const v = Number(params.get(k)); return v > 0 ? v : def; };
    filter.page = num('p', 1);
    filter.size = num('s', filter.size || 12);
    if (params.has('q')) filter.query = params.get('q') || '';
    if (params.has('tags')) filter.tags = (params.get('tags') || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (params.has('mode')) filter.tagMode = params.get('mode') === 'and' ? 'and' : 'or';
    if (params.has('fav')) state.prefs.onlyFav = params.get('fav') === '1';
    if (params.has('cover')) filter.cover = params.get('cover') || '';
    if (params.has('after')) filter.after = params.get('after') || '';
    if (params.has('before')) filter.before = params.get('before') || '';
    if (params.has('sort')) state.prefs.sort = params.get('sort') || state.prefs.sort;
    if (params.has('source')) filter.source = params.get('source') || '';
  }

  function writeHashFilters() {
    if (route.view === 'watch') return;
    const params = new URLSearchParams();
    if (filter.page > 1) params.set('p', String(filter.page));
    if (filter.size && filter.size !== 12) params.set('s', String(filter.size));
    if (filter.query) params.set('q', filter.query);
    if (filter.tags.length) params.set('tags', filter.tags.join(','));
    if (filter.tagMode === 'and') params.set('mode', 'and');
    if (state.prefs.onlyFav) params.set('fav', '1');
    if (filter.cover) params.set('cover', filter.cover);
    if (filter.after) params.set('after', filter.after);
    if (filter.before) params.set('before', filter.before);
    if (state.prefs.sort && state.prefs.sort !== 'new') params.set('sort', state.prefs.sort);
    if (filter.source) params.set('source', filter.source);
    const qs = params.toString();
    const next = '#/' + (qs ? '?' + qs : '');
    if (location.hash !== next) {
      try { history.replaceState(null, '', next); } catch (e) { location.hash = next; }
    }
  }

  /* ===== شرائح التاجات الملوّنة ===== */
  function tagChipEl(tag, opts) {
    const o = opts || {};
    const color = F.tagColor(state.tagMeta, tag);
    const el = document.createElement(o.as || 'button');
    el.className = 'chip tag-link colored' + (o.pinned ? ' is-pinned' : '');
    el.style.setProperty('--tc', color);
    if (o.as !== 'span') {
      el.type = 'button';
      if (o.act) el.dataset.act = o.act;
      el.dataset.tag = tag;
    }
    const dot = document.createElement('span');
    dot.className = 'tag-dot';
    dot.setAttribute('aria-hidden', 'true');
    el.appendChild(dot);
    const name = document.createElement('span');
    name.textContent = tag;
    el.appendChild(name);
    if (typeof o.count === 'number') {
      const c = document.createElement('span');
      c.className = 'count';
      c.textContent = o.count;
      el.appendChild(c);
    }
    return el;
  }

  function renderStats() {
    const total = state.entries.length;
    const tags = F.tagCounts(state.entries).length;
    if (!total) { els.stats.textContent = 'لسه فاضي'; return; }
    const newest = state.entries.reduce((a, b) => (String(a.createdAt) > String(b.createdAt) ? a : b));
    els.stats.textContent = total + ' ريل · ' + tags + ' تاج · آخر إضافة ' + F.formatDate(newest.createdAt);
    const top = F.tagCounts(state.entries).slice(0, 5).map((t) => t.tag + ' ' + t.count).join(' · ');
    const never = state.entries.filter((e) => !Number(e.opens)).length;
    const dups = duplicateGroups().length;
    const line = [];
    if (top) line.push(L('أكتر تاجات: ' + top, 'Top tags: ' + top));
    line.push(L('ما اتفتحش: ' + never + ' ريل', 'Never opened: ' + never));
    line.push(L('مكرر: ' + dups + ' مجموعة', 'Duplicates: ' + dups + ' groups'));
    const box = document.getElementById('statsExtra');
    if (box) box.textContent = line.join(' · ');
  }

  /* ===== v212: كشف التكرار — بنفس هوية الريل (الرابط المطبَّع) ===== */
  function reelKey(url) {
    try {
      const n = F.normalizeUrl(url);
      if (!n || !n.ok) return '';
      if (n.id) return String(n.id);
      /* مفيش id (رابط مش ريل): بنقارن بالمسار من غير باراميترات التتبع */
      try {
        const u = new URL(n.url);
        return (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/+$/, '');
      } catch (e) { return String(n.url || ''); }
    } catch (e) { return ''; }
  }

  function duplicateGroups() {
    const map = new Map();
    state.entries.forEach((e) => {
      const k = reelKey(e.url);
      if (!k) return;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(e);
    });
    const out = [];
    map.forEach((list, k) => { if (list.length > 1) out.push({ key: k, entries: list }); });
    return out;
  }

  function sidebarOpen(section) {
    const s = state.prefs.sidebar || {};
    return s[section] !== false;
  }

  function applySidebarSections() {
    $$('.rail-sec').forEach((sec) => {
      const open = sidebarOpen(sec.dataset.sec);
      sec.classList.toggle('is-collapsed', !open);
      const head = $('.rail-sec-head', sec);
      if (head) head.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // كل تاج بياخد لون من اللوحة مرة واحدة ويثبت (عشان مفيش تاجين بنفس اللون)
  function ensureTagColors() {
    const list = F.tagList(state.entries, state.tagMeta);
    const used = new Set();
    list.forEach((t) => {
      const m = F.tagMetaFor(state.tagMeta, t.tag);
      if (m.color) used.add(String(m.color).toLowerCase());
    });
    let changed = false;
    list.forEach((t) => {
      const m = F.tagMetaFor(state.tagMeta, t.tag);
      if (m.color) return;
      const color = F.TAG_PALETTE.find((c) => !used.has(c.toLowerCase())) || F.autoTagColor(t.tag);
      used.add(color.toLowerCase());
      state.tagMeta = F.withTagMeta(state.tagMeta, t.tag, { color });
      changed = true;
    });
    if (changed) save();
  }

  function renderSidebar() {
    renderCollections();
    ensureTagColors();
    const stats = F.statsFor(state.entries, posters.size);
    const q = F.normArabic(railQuery);
    const all = F.tagList(state.entries, state.tagMeta).filter((t) => !t.hidden);
    const tags = q ? all.filter((t) => F.normArabic(t.tag).indexOf(q) !== -1) : all;

    // الوجهات
    const views = [
      { rail: 'all', label: 'كل الريلز', count: stats.entries, active: !state.prefs.onlyFav && !filter.untagged && !filter.tags.length },
      { rail: 'fav', label: 'المفضلة', count: stats.fav, active: !!state.prefs.onlyFav },
      { rail: 'untagged', label: 'بدون تاج', count: stats.untagged, active: !!filter.untagged }
    ];
    els.railViews.innerHTML = '';
    views.forEach((v) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rail-item';
      b.dataset.rail = v.rail;
      b.setAttribute('aria-pressed', v.active ? 'true' : 'false');
      b.innerHTML = '<span class="rail-ico" aria-hidden="true">' + (v.rail === 'fav' ? '★' : v.rail === 'untagged' ? '◇' : '▦') + '</span>' +
        '<span class="rail-item-label">' + esc(v.label) + '</span><span class="count">' + v.count + '</span>';
      els.railViews.appendChild(b);
    });
    const searchBtn = document.createElement('button');
    searchBtn.type = 'button';
    searchBtn.className = 'rail-item';
    searchBtn.dataset.rail = 'search';
    searchBtn.setAttribute('aria-pressed', route.view === 'search' ? 'true' : 'false');
    searchBtn.innerHTML = '<span class="rail-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></span><span class="rail-item-label">بحث وفلترة</span><span class="kbd-hint">↵</span>';
    searchBtn.addEventListener('click', () => navigateTo('#/search'));
    els.railViews.appendChild(searchBtn);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'rail-item rail-add';
    addBtn.dataset.rail = 'add';
    addBtn.innerHTML = '<span class="rail-ico" aria-hidden="true">＋</span><span class="rail-item-label">ضيف ريل</span><span class="kbd-hint">N</span>';
    els.railViews.appendChild(addBtn);

    // كمّل من حيث وقفت (v84)
    const nextUp = F.nextUnwatched(state.entries);
    if (nextUp) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.className = 'rail-item rail-continue';
      cont.dataset.rail = 'continue';
      const ws = F.watchStats(state.entries);
      cont.innerHTML = '<span class="rail-ico" aria-hidden="true">▶</span><span class="rail-item-label">كمّل من حيث وقفت</span><span class="count">' + ws.left + '</span>';
      cont.title = nextUp.title || '';
      cont.addEventListener('click', () => { closeRailDrawer(); navigateTo('#/watch/' + nextUp.id); });
      els.railViews.appendChild(cont);
    }

    // السلة (v84)
    // مراجعة الأسبوع + المقالات (v87)
    const review = F.reviewQueue(state.entries, { days: 7, nowIso: new Date().toISOString() });
    const revBtn = document.createElement('button');
    revBtn.type = 'button';
    revBtn.className = 'rail-item';
    revBtn.dataset.rail = 'review';
    revBtn.setAttribute('aria-pressed', route.view === 'review' ? 'true' : 'false');
    revBtn.innerHTML = '<span class="rail-ico" aria-hidden="true">✎</span><span class="rail-item-label">مراجعة الأسبوع</span><span class="count">' + (review.missingCount || '') + '</span>';
    revBtn.addEventListener('click', () => { closeRailDrawer(); navigateTo('#/review'); });
    els.railViews.appendChild(revBtn);

    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'rail-item';
    topBtn.dataset.rail = 'topics';
    topBtn.setAttribute('aria-pressed', route.view === 'topics' ? 'true' : 'false');
    topBtn.innerHTML = '<span class="rail-ico" aria-hidden="true">✦</span><span class="rail-item-label">الموضوعات</span>';
    topBtn.addEventListener('click', () => { closeRailDrawer(); navigateTo('#/topics'); });
    els.railViews.appendChild(topBtn);

    const arts = articleEntries();
    const artBtn = document.createElement('button');
    artBtn.type = 'button';
    artBtn.className = 'rail-item';
    artBtn.dataset.rail = 'articles';
    artBtn.setAttribute('aria-pressed', route.view === 'articles' ? 'true' : 'false');
    artBtn.innerHTML = '<span class="rail-ico" aria-hidden="true">✍</span><span class="rail-item-label">مكتبة المقالات</span><span class="count">' + (arts.length || '') + '</span>';
    artBtn.addEventListener('click', () => { closeRailDrawer(); navigateTo('#/articles'); });
    els.railViews.appendChild(artBtn);

    const trashBtn = document.createElement('button');
    trashBtn.type = 'button';
    trashBtn.className = 'rail-item rail-trash';
    trashBtn.dataset.rail = 'trash';
    trashBtn.setAttribute('aria-pressed', route.view === 'trash' ? 'true' : 'false');
    const tn = F.trashCount(state);
    trashBtn.innerHTML = '<span class="rail-ico" aria-hidden="true">🗑</span><span class="rail-item-label">السلة</span><span class="count">' + (tn || '') + '</span>';
    trashBtn.addEventListener('click', () => { closeRailDrawer(); navigateTo('#/trash'); });
    els.railViews.appendChild(trashBtn);

    // المصادر (مش بنعرضها في صفحة العنصر عشان الصفحة تخص عنصر واحد بس)
    const hideSources = route.view === 'watch';
    if (els.railSourcesTitle) els.railSourcesTitle.hidden = hideSources;
    if (els.railSources) {
      els.railSources.hidden = hideSources;
      const counts = { youtube: 0, facebook: 0, other: 0 };
      state.entries.forEach((e) => {
        const s = F.sourceOf(e);
        counts[s] = (counts[s] || 0) + 1;
      });
      els.railSources.innerHTML = '';
      [['youtube', 'يوتيوب'], ['facebook', 'فيسبوك'], ['other', 'روابط تانية']].forEach(([key, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rail-item src-' + key;
        b.dataset.source = key;
        b.setAttribute('aria-pressed', filter.source === key ? 'true' : 'false');
        b.innerHTML = '<span class="src-dot" aria-hidden="true"></span><span class="rail-item-label">' + label + '</span><span class="count">' + (counts[key] || 0) + '</span>';
        b.addEventListener('click', () => {
          filter.source = filter.source === key ? '' : key;
          filter.page = 1;
          if (route.view === 'watch') navigateTo('#/');
          else renderGrid();
        });
        els.railSources.appendChild(b);
      });
    }

    // التاجات: مجموعتين
    els.railTags.innerHTML = '';
    const pinned = tags.filter((t) => t.pinned);
    const rest = tags.filter((t) => !t.pinned);
    const addGroup = (title, list, countLabel, secKey) => {
      const sec = document.createElement('section');
      sec.className = 'rail-sec';
      sec.dataset.sec = secKey;
      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'rail-sec-head rail-grp-head';
      head.dataset.secToggle = secKey;
      head.setAttribute('aria-expanded', 'true');
      head.innerHTML = '<span class="rail-sec-label">' + esc(title) + '</span>' +
        (countLabel ? '<span class="count">' + countLabel + '</span>' : '') +
        '<svg class="chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      sec.appendChild(head);
      const body = document.createElement('div');
      body.className = 'rail-sec-body';
      sec.appendChild(body);
      els.railTags.appendChild(sec);
      if (!list.length) {
        const empty = document.createElement('p');
        empty.className = 'rail-empty';
        empty.textContent = q ? 'مفيش تاج بالاسم ده' : 'مفيش تاجات هنا';
        body.appendChild(empty);
        return;
      }
      list.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rail-tag' + (t.pinned ? ' is-pinned' : '');
        b.style.setProperty('--tc', t.color);
        b.setAttribute('aria-pressed', filter.tags.some((x) => F.tagKey(x) === F.tagKey(t.tag)) ? 'true' : 'false');
        b.innerHTML =
          '<span class="tag-dot" aria-hidden="true"></span>' +
          '<span class="rail-tag-name">' + esc(t.tag) + '</span>' +
          (t.pinned ? '<span class="kbd-hint">مثبّت</span>' : '') +
          '<span class="count">' + t.count + '</span>';
        b.addEventListener('click', () => toggleTag(t.tag));
        body.appendChild(b);
      });
    };
    if (pinned.length) addGroup('مثبّتة', pinned, '', 'tagsPinned');
    addGroup('كل التاجات', rest, q ? tags.length + ' نتيجة' : all.length, 'tagsAll');

    // الإحصائيات
    els.railStats.innerHTML = '';
    // v176: توزيع الأرشيف على الفولدرات والأقسام — أرقام جاهزة بدل ما تتحسب بالإيد
    const allEntries = state.entries || [];
    const folders = state.folders || [];
    const sections = state.sections || [];
    /* v188: كل رقم متحسوب من نفس الـstore اللي الأرشيف شايفه (state) — وكل سطر بيقول بيعدّ إيه بالظبط،
       وأي رقم مش ممكن يتحسب بيتكتب «مش متاح» بدل صفر كدّاب. */
    const folderIds = new Set(folders.map((f) => f && f.id).filter(Boolean));
    const sectionIds = new Set(sections.map((s) => s && s.id).filter(Boolean));
    /* v217: أرقام الفولدرات بتتحسب جوّه القسم المختار، وأرقام الأقسام جوّه الفولدر المختار */
    const folderScope = collScope('folder');
    const sectionScope = collScope('section');
    const inFolder = folderScope.filter((e) => e.folderId && folderIds.has(e.folderId)).length;
    const inSection = sectionScope.filter((e) => e.sectionId && sectionIds.has(e.sectionId)).length;
    const scopeBits = scopeDescBits();
    const scopeEntries = orgScopeEntries();
    const scopeSuffix = scopeBits.length ? L(' (' + scopeBits.join(' + ') + ')', ' (' + scopeBits.join(' + ') + ')') : '';
    const usedTags = new Set();
    allEntries.forEach((e) => (Array.isArray(e.tags) ? e.tags : []).forEach((t) => { const k = F.tagKey(t); if (k) usedTags.add(k); }));
    const definedTags = Object.keys(state.tagMeta || {}).length;
    let cacheText = 'مش متاح';
    try { cacheText = (thumbStats().bytes / (1024 * 1024)).toFixed(1) + ' م.ب'; } catch (e) { cacheText = 'مش متاح'; }
    const savedAt = (state.meta && state.meta.lastChangeAt) ? new Date(state.meta.lastChangeAt) : null;
    /* v217: شريط بيقول الأرقام جوّه إيه، وزرار يرجع لكل الأرشيف */
    if (scopeBits.length) {
      const chip = document.createElement('div');
      chip.className = 'rail-scope rail-scope-stats';
      chip.id = 'railScopeChip';
      const txt = document.createElement('span');
      txt.className = 'rail-scope-text';
      txt.textContent = L('جوّه: ' + scopeBits.join(' + ') + ' · ' + scopeEntries.length + ' ريل',
        'Inside: ' + scopeBits.join(' + ') + ' · ' + scopeEntries.length + ' reels');
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'rail-scope-clear';
      clear.textContent = L('كل الأرشيف', 'All');
      clear.title = L('شيل فلتر القسم/الفولدر', 'Clear the section/folder filter');
      clear.addEventListener('click', () => clearScopeFilters());
      chip.appendChild(txt);
      chip.appendChild(clear);
      els.railStats.appendChild(chip);
    }
    const rows = [];
    if (scopeBits.length) rows.push(['ريلز في النطاق', scopeEntries.length, 'عدد الريلز اللي فلتر القسم/الفولدر الحالي بيعرضهم']);
    rows.push(
      ['ريلز محفوظة', allEntries.length, 'عدد الريلز في أرشيفك على الجهاز (بعد استبعاد المحذوف)'],
      ['تاجات مستخدمة', usedTags.size, 'تاجات مختلفة مستخدمة فعلاً على ريل واحد على الأقل'],
      ['تاجات معرّفة', definedTags, 'تاجات في قائمة التاجات، حتى لو مش مستخدمة على أي ريل'],
      ['تعليقات', stats.comments, 'مجموع التعليقات المكتوبة على كل الريلز'],
      ['مفضلة', stats.fav, 'ريلز معلّمة «مفضلة»'],
      ['بدون غلاف', Math.max(0, allEntries.length - stats.withPoster), 'ريلز مفيهاش صورة غلاف محفوظة'],
      ['فولدرات', folders.length, 'فولدرات معرّفة في الأرشيف'],
      ['ريلز في فولدر', inFolder, 'ريلز مرتبطة بفولدر موجود فعلاً' + scopeSuffix],
      ['بدون فولدر', folderScope.length - inFolder, 'ريلز مش مرتبطة بأي فولدر (أو فولدرها اتحذف)' + scopeSuffix],
      ['أقسام', sections.length, 'أقسام معرّفة في الأرشيف'],
      ['ريلز في قسم', inSection, (sections.length ? 'ريلز مرتبطة بقسم موجود فعلاً' : 'مفيش أقسام معرّفة — الرقم ده لازم يبقى صفر') + scopeSuffix],
      ['بدون قسم', sectionScope.length - inSection, 'ريلز مش مرتبطة بأي قسم' + scopeSuffix],
      ['كاش المصغرات', cacheText, 'حجم صور المصغرات المحفوظة في المتصفح']
    );
    rows.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'rail-stat' + (r[0] === 'ريلز في النطاق' ? ' is-scope-total' : '');
      row.title = r[2];
      row.innerHTML = '<span>' + esc(r[0]) + '</span><b>' + esc(String(r[1])) + '</b>';
      els.railStats.appendChild(row);
    });
    const src = document.createElement('p');
    src.className = 'rail-empty';
    src.textContent = L(
      'المصدر: بيانات الأرشيف على جهازك (نفس اللي شايفه في الصفحة)' + (savedAt ? ' · آخر حفظ ' + savedAt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''),
      'Source: the archive data on this device (the same data the page shows)'
    );
    els.railStats.appendChild(src);

    const dl = document.createElement('button');
    dl.type = 'button';
    dl.className = 'rail-manage-btn';
    dl.textContent = 'تنزيل المصغرات الناقصة';
    dl.addEventListener('click', () => { closeRailDrawer(); fetchMissingPosters(); });
    els.railStats.appendChild(dl);

    applySidebarSections();
  }

  /* v170: بذرة ترتيب عشوائي لكل تحميل — الترتيب عشوائي بس ثابت في الجلسة */
  let tagSeed = 0;
  function tagOrderSeed() {
    if (!tagSeed) tagSeed = (Math.floor(Math.random() * 2147483646) + 1) >>> 0;
    return tagSeed;
  }

  function renderTagBar() {
    const counts = F.shuffleSeeded(F.tagList(state.entries, state.tagMeta).filter((t) => !t.hidden), tagOrderSeed());
    els.tagBar.innerHTML = '';
    counts.forEach(({ tag, count, color }) => {
      const b = tagChipEl(tag, { count });
      b.style.setProperty('--tc', color);
      b.setAttribute('aria-pressed', filter.tags.some((t) => F.tagKey(t) === F.tagKey(tag)) ? 'true' : 'false');
      b.addEventListener('click', () => toggleTag(tag));
      els.tagBar.appendChild(b);
    });
  }

  function renderSuggest() {
    const counts = F.tagCounts(state.entries).slice(0, 8);
    els.tagSuggest.innerHTML = '';
    counts.forEach(({ tag }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip tag-link';
      b.textContent = tag;
      b.addEventListener('click', () => composerTags.add(tag));
      els.tagSuggest.appendChild(b);
    });
  }

  function skeletonCard() {
    const art = document.createElement('article');
    art.className = 'vcard is-skeleton';
    art.innerHTML =
      '<div class="thumb sk"><span class="sk-block"></span></div>' +
      '<div class="vcard-body"><span class="sk sk-line w80"></span><span class="sk sk-line w50"></span><span class="sk sk-line w60"></span></div>';
    return art;
  }

  function cardEl(entry) {
    const poster = posterFor(entry);
    const activeQuery = (route.view === 'search' ? sState.q : filter.query) || '';
    const where = activeQuery ? F.matchSource(entry, activeQuery) : '';
    const loading = busy.has(entry.id);
    const _r = rx(entry);
    const _durMs = rxDurMs(entry);
    const _pct = rxProgress(entry);
    const _rating = Number(_r.rating) || 0;
    const art = document.createElement('article');
    art.className = 'vcard' + (entry.fav ? ' is-fav' : '') + (loading ? ' is-loading' : '');
    art.dataset.id = entry.id;
    art.tabIndex = -1;
    art.draggable = true;
    art.addEventListener('dragstart', (ev) => {
      try { ev.dataTransfer.setData('text/plain', entry.id); ev.dataTransfer.effectAllowed = 'copy'; } catch (e) {}
      art.classList.add('is-dragging');
    });
    art.addEventListener('dragend', () => art.classList.remove('is-dragging'));
    if (selectMode) {
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'pick';
      pick.dataset.act = 'pick';
      pick.setAttribute('aria-pressed', selection.has(entry.id) ? 'true' : 'false');
      pick.setAttribute('aria-label', 'تحديد');
      pick.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>';
      art.appendChild(pick);
      if (selection.has(entry.id)) art.classList.add('is-picked');
    }

    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'thumb';
    thumb.dataset.act = 'open';
    thumb.setAttribute('aria-label', 'افتح مشغل: ' + (entry.title || 'ريل'));
    thumb.innerHTML =
      (poster ? '<img src="' + poster + '" alt="" loading="lazy" decoding="async">' : '<div class="thumb-ph">' + ICON_FILM + '</div>') +
      (loading ? '<span class="sk sk-block thumb-sk" aria-hidden="true"></span>' : '') +
      '<span class="kind-badge src-' + esc(sourceInfo(entry).key) + '">' + esc(sourceInfo(entry).short) + '</span>' +
      (entry.fav ? '<span class="fav-badge" aria-hidden="true">★</span>' : '') +
      (entry.watched ? '<span class="seen-badge" aria-hidden="true">✓</span>' : '') +
      (entry.applied ? '<span class="seen-badge is-applied" aria-hidden="true">✓✓</span>' : '') +
      '<span class="play-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></span>' +
      (_durMs ? '<span class="dur-badge">' + fbClock(_durMs / 1000) + '</span>' : '') +
      (_pct ? '<span class="card-progress" aria-hidden="true"><i style="width:' + _pct + '%"></i></span>' : '');
    art.appendChild(thumb);

    const body = document.createElement('div');
    body.className = 'vcard-body';

    const title = document.createElement('h3');
    title.className = 'vcard-title';
    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.dataset.act = 'open';
    titleBtn.innerHTML = F.highlight(entry.title || 'ريل', parsedQuery().text);
    titleBtn.setAttribute('data-raw', '1');
    title.appendChild(titleBtn);
    body.appendChild(title);

    if (_r.takeaway) {
      const tk = document.createElement('p');
      tk.className = 'vcard-take';
      tk.textContent = _r.takeaway;
      tk.setAttribute('data-raw', '1');
      body.appendChild(tk);
    }

    if ((entry.tags || []).length) {
      const chips = document.createElement('div');
      chips.className = 'chips small';
      chips.setAttribute('data-raw', '1');
      // v170: تاجات الكارت بترتيب عشوائي ثابت لنفس الريل
      F.shuffleSeeded(entry.tags, F.seedFromText(entry.id || entry.url)).forEach((tag) => {
        chips.appendChild(tagChipEl(tag, { act: 'tag' }));
      });
      body.appendChild(chips);
    }

    if (!poster && !loading) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'chip tag-link retry-chip';
      retry.dataset.act = 'poster';
      retry.textContent = 'جيب المصغرة';
      body.appendChild(retry);
    }

    if (where) {
      const hit = document.createElement('span');
      hit.className = 'match-chip';
      hit.textContent = where === 'article' ? L('النتيجة في المقالة', 'match in the article')
        : where === 'transcript' ? L('النتيجة في الترانكسكريبت', 'match in the transcript')
          : L('النتيجة في الموارد', 'match in the resources');
      body.appendChild(hit);
    }
    const _cueLists = [transcriptRec(entry), entry.transcript].filter((r) => r && Array.isArray(r.cueList) && r.cueList.length);
    if (activeQuery && _cueLists.length) {
      const qn = F.normArabic(activeQuery);
      const cues = _cueLists.reduce((all, r) => all.concat(r.cueList), []).filter((c) => c && F.normArabic(c.text).indexOf(qn) !== -1).slice(0, 3);
      if (cues.length) {
        const row = document.createElement('div');
        row.className = 'chips small tr-jumps';
        cues.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip tr-jump';
          b.textContent = '▶ ' + F.timeLabel(c.t);
          b.title = 'افتح الريل عند ' + F.timeLabel(c.t);
          b.addEventListener('click', (ev) => { ev.stopPropagation(); jumpToMoment(entry, c.t); });
          row.appendChild(b);
        });
        body.appendChild(row);
      }
    }
    const snip = activeQuery ? lastSearchSnippets.get(entry.id) : '';
    if (snip) {
      const s2 = document.createElement('p');
      s2.className = 'match-snippet';
      s2.textContent = snip;
      body.appendChild(s2);
    }

    const firstComment = (entry.comments || [])[0];
    if (firstComment) {
      const p = document.createElement('p');
      p.className = 'vcard-comment';
      p.setAttribute('data-raw', '1');
      p.innerHTML = F.highlight(firstComment.text, parsedQuery().text);
      body.appendChild(p);
    }

    const foot = document.createElement('div');
    foot.className = 'vcard-foot';
    const date = document.createElement('span');
    date.className = 'vcard-date';
    date.textContent = F.formatDate(entry.createdAt) + (entry.watched ? ' · ' + L('اتشاف', 'watched') : '');
    foot.appendChild(date);
    if (_rating) {
      const st = document.createElement('span');
      st.className = 'card-rating';
      st.textContent = '★'.repeat(_rating);
      st.title = 'تقييمك: ' + _rating + ' من ٥';
      foot.appendChild(st);
    }
    if (_r.priority) {
      const pb = document.createElement('span');
      pb.className = 'prio-badge ' + (_r.priority === 'soon' ? 'is-soon' : 'is-later');
      pb.textContent = _r.priority === 'soon' ? 'شوفه قريب' : 'مؤجل';
      foot.appendChild(pb);
    }

    const actions = document.createElement('div');
    actions.className = 'vcard-actions';
    const actBtn = (act, label, glyph) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.act = act; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = glyph;
      return b;
    };
    const favBtn = actBtn('fav', 'مفضلة', '★');
    favBtn.setAttribute('aria-pressed', entry.fav ? 'true' : 'false');
    actions.appendChild(favBtn);
    actions.appendChild(actBtn('copy', 'انسخ الرابط', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6a2 2 0 0 0-2 2v7.5A2.5 2.5 0 0 0 6.5 15"/></svg>'));
    actions.appendChild(actBtn('edit', 'تعديل', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 5.5l4 4"/></svg>'));
    actions.appendChild(actBtn('del', 'حذف', '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9L18 7"/></svg>'));
    foot.appendChild(actions);
    body.appendChild(foot);
    art.appendChild(body);
    return art;
  }

  // عدادات الفوتر
  function renderFooter() {
    const footStats = document.getElementById('footStats');
    if (!footStats) return;
    const st = F.statsFor(state.entries, posters.size);
    const tagCount = F.tagList(state.entries, state.tagMeta).length;
    const commentCount = state.entries.reduce((n, e) => n + ((e.comments || []).length), 0);
    footStats.innerHTML = '';
    [['ريل', st.entries], ['تاج', tagCount], ['تعليق', commentCount], ['مفضلة', st.fav]].forEach(([label, n]) => {
      const s = document.createElement('span');
      s.textContent = label + ' ' + n;
      footStats.appendChild(s);
    });
  }

  /* ===== طريقة العرض + قائمة السياق ===== */
  const VIEW_MODES = ['large', 'compact', 'list', 'feed', 'wall'];

  function currentViewMode() {
    const v = state.prefs && state.prefs.view;
    return VIEW_MODES.indexOf(v) >= 0 ? v : 'large';
  }

  function applyViewMode() {
    const mode = currentViewMode();
    if (els.list) els.list.dataset.view = mode;
    $$('.view-btn').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === mode ? 'true' : 'false'));
  }

  function closeCtx() {
    if (els.ctxMenu) { els.ctxMenu.hidden = true; els.ctxMenu.innerHTML = ''; }
  }

  function openCtx(x, y, entry) {
    if (!els.ctxMenu) return;
    const menu = els.ctxMenu;
    menu.innerHTML = '';
    const item = (label, fn, cls) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ctx-item' + (cls ? ' ' + cls : '');
      b.setAttribute('role', 'menuitem');
      b.textContent = label;
      b.addEventListener('click', () => { closeCtx(); fn(); });
      menu.appendChild(b);
    };
    const sep = () => {
      const d = document.createElement('div');
      d.className = 'ctx-sep';
      menu.appendChild(d);
    };
    if (entry) {
      item('افتح المشغل', () => navigateTo('#/watch/' + entry.id));
      item('تعديل الريل', () => openEdit(entry.id));
      item('نسخ اللينك', async () => {
        try { await navigator.clipboard.writeText(entry.url); toast('اتنسخ اللينك.', 'ok', 2500); }
        catch (e) { toast('المتصفح منع النسخ — افتح الريل وانسخه من العنوان.', 'warn', 4000); }
      });
      item(entry.fav ? 'شيل من المفضلة' : 'ضيف للمفضلة', () => toggleFav(entry.id));
      item('نسخ كل التاجات', async () => {
        const t = (entry.tags || []).join('، ');
        if (!t) { toast('الريل ده مفيهوش تاجات.', 'warn', 2500); return; }
        try { await navigator.clipboard.writeText(t); toast('اتنسخت التاجات.', 'ok', 2500); }
        catch (e) { toast('المتصفح منع النسخ.', 'warn', 3000); }
      });
      sep();
      item('حذف الريل', () => deleteEntry(entry.id), 'danger');
      const hint = document.createElement('div');
      hint.className = 'ctx-hint';
      hint.textContent = entry.url.replace(/^https?:\/\//, '').slice(0, 34);
      menu.appendChild(hint);
    } else {
      item('بحث وفلترة (صفحة كاملة)', () => navigateTo('#/search'));
      item('ضيف ريل جديد', () => els.addToggle.click());
      sep();
      item('كل الريلز', () => { state.prefs.onlyFav = false; filter.untagged = false; filter.tags = []; filter.source = ''; filter.page = 1; navigateTo('#/'); });
      item('المفضلة', () => { state.prefs.onlyFav = true; navigateTo('#/'); });
      item('بدون تاج', () => { filter.untagged = true; state.prefs.onlyFav = false; navigateTo('#/'); });
      if (filter.query || filter.tags.length || filter.source || filter.untagged || state.prefs.onlyFav) item('إلغاء الفلتر', () => els.clearFilters.click());
      sep();
      item('طريقة العرض: شبكة كبيرة', () => { setViewMode('large'); navigateTo('#/'); });
      item('طريقة العرض: شبكة مصغّرة', () => { setViewMode('compact'); navigateTo('#/'); });
      item('طريقة العرض: قايمة', () => { setViewMode('list'); navigateTo('#/'); });
      sep();
      item('تبديل الوضع الليلي/النهاري', () => els.themeToggle.click());
      item('نسخة احتياطية (JSON)', () => { const m = document.querySelector('[data-menu="export"]'); if (m) m.click(); });
      item('تنزيل المصغرات الناقصة', () => { const m = document.querySelector('[data-menu="posters"]'); if (m) m.click(); });
    }
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    const px = Math.max(8, Math.min(x, window.innerWidth - r.width - 8));
    const py = Math.max(8, Math.min(y, window.innerHeight - r.height - 8));
    menu.style.left = px + 'px';
    menu.style.top = py + 'px';
  }

  function setViewMode(mode) {
    state.prefs.view = VIEW_MODES.indexOf(mode) >= 0 ? mode : 'large';
    save();
    applyViewMode();
  }

  function renderSelBar() {
    if (!els.selBar) return;
    els.selBar.hidden = !selectMode;
    if (els.selToggle) els.selToggle.setAttribute('aria-pressed', selectMode ? 'true' : 'false');
    if (els.selCount) els.selCount.textContent = selection.size + ' محدد';
    if (els.selAll) {
      const total = selectMode ? viewIds.length : 0;
      els.selAll.disabled = total === 0;
      els.selAll.textContent = total && selection.size >= total ? 'إلغاء تحديد الكل' : 'تحديد الكل';
    }
    [els.selFolder, els.selSection, els.selDelete, els.selTag, els.selFav, els.selExport].forEach((b) => { if (b) b.disabled = selection.size === 0; });
  }

  function toggleSelectMode(on) {
    selectMode = typeof on === 'boolean' ? on : !selectMode;
    if (!selectMode) selection.clear();
    renderSelBar();
    if (route.view === 'grid') renderGrid();
    else if (route.view === 'search') renderSearch();
  }

  function togglePick(id) {
    if (selection.has(id)) selection.delete(id); else selection.add(id);
    const card = els.list && els.list.querySelector('[data-id="' + id + '"]');
    if (card) {
      card.classList.toggle('is-picked', selection.has(id));
      const p = card.querySelector('.pick');
      if (p) p.setAttribute('aria-pressed', selection.has(id) ? 'true' : 'false');
    }
    renderSelBar();
  }

  function openCollMenu(kind, x, y) {
    const menu = els.ctxMenu;
    if (!menu) return;
    menu.innerHTML = '';
    const list = collList(kind);
    const item = (label, fn, cls) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      if (cls) b.className = cls;
      b.textContent = label;
      b.addEventListener('click', () => { closeCtx(); fn(); });
      menu.appendChild(b);
    };
    const apply = (cid, name) => {
      const ids = Array.from(selection);
      if (!ids.length) return;
      const before = bulkAssign(kind, cid, ids);
      selection.clear(); renderSelBar(); refreshCurrentView();
      toastUndo((kind === 'folder' ? 'اتحفظ في فولدر: ' : 'اتحفظ في قسم: ') + name + ' · ' + before.length + ' ريل', () => {
        undoBulkAssign(kind, before);
        refreshCurrentView();
      });
    };
    item(kind === 'folder' ? 'بدون فولدر (شيلهم من الفولدر)' : 'بدون قسم (شيلهم من القسم)', () => apply('', kind === 'folder' ? 'بدون فولدر' : 'بدون قسم'));
    if (list.length) { const hr = document.createElement('hr'); menu.appendChild(hr); }
    list.forEach((c) => item(c.name + ' · ' + collCount(kind, c.id), () => apply(c.id, c.name)));
    if (list.length) { const hr2 = document.createElement('hr'); menu.appendChild(hr2); }
    item(kind === 'folder' ? '＋ فولدر جديد' : '＋ قسم جديد', async () => {
      const name = await swPrompt({ title: kind === 'folder' ? L('اسم الفولدر الجديد', 'New folder name') : L('اسم القسم الجديد', 'New section name') });
      if (!name) return;
      const made = collCreate(kind, name);
      if (!made) return;
      apply(made.id, made.name);
    });
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - r.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y - r.height - 8, window.innerHeight - r.height - 8)) + 'px';
  }

  function renderGrid() {
    if (typeof renderFilterPlayBtn === 'function') setTimeout(() => renderFilterPlayBtn(), 0);
    renderArchiveChip();
    renderCollectionPlay();
    renderOrgBtn();
    renderResumeRow();
    renderOnDayRow();
    renderMonths();
    const all = currentView();
    const paged = F.paginate(all, filter.page, filter.size);
    filter.page = paged.page;
    const view = paged.items;
    viewIds = all.map((e) => e.id);
    els.list.innerHTML = '';
    applyViewMode();
    const frag = document.createDocumentFragment();
    view.forEach((e) => frag.appendChild(cardEl(e)));
    els.list.appendChild(frag);
    renderPager(paged);
    renderSelBar();
    writeHashFilters();
    renderFooter();

    const hasEntries = state.entries.length > 0;
    const filtered = hasEntries && paged.total === 0;
    els.empty.hidden = view.length > 0;
    if (filtered) {
      els.emptyTitle.textContent = 'مفيش نتايج للفلتر ده';
      els.emptyText.textContent = 'جرّب كلمة تانية أو الغِ فلتر التاجات.';
      els.emptyDemo.hidden = true;
      $('.art-empty', els.empty).firstElementChild.setAttribute('href', '#art-search');
    } else {
      els.emptyTitle.textContent = 'مفيش ريلز لسه';
      els.emptyText.textContent = 'الصق أول رابط ريل فوق وابدأ تبني أرشيفك.';
      els.emptyDemo.hidden = false;
      $('.art-empty', els.empty).firstElementChild.setAttribute('href', '#art-reel');
    }

    const active = filter.tags.length > 0 || !!filter.query || state.prefs.onlyFav || !!filter.source || orgFilterOn() || !!filter.folder || !!filter.section;
    els.clearFilters.hidden = !active;
    if (active && hasEntries) {
      els.filterNote.hidden = false;
      const bits = [];
      if (filter.query) bits.push('بحث: «' + filter.query + '»');
      if (filter.tags.length) bits.push('تاجات: ' + filter.tags.join('، '));
      if (state.prefs.onlyFav) bits.push('المفضلة بس');
      if (filter.folder) bits.push('فولدر: ' + (collName('folder', filter.folder) || '—'));
      if (filter.section) bits.push('قسم: ' + (collName('section', filter.section) || '—'));
      if (filter.noSection) bits.push('بدون قسم بس');
      if (filter.noFolder) bits.push('بدون فولدر بس');
      if (state.prefs.hideNoSection && !filter.noSection) bits.push('مخفي: اللي من غير قسم');
      if (state.prefs.hideNoFolder && !filter.noFolder) bits.push('مخفي: اللي من غير فولدر');
      if (filter.source) bits.push('المصدر: ' + ({ youtube: 'يوتيوب', facebook: 'فيسبوك', reels: 'ريلز' }[filter.source] || filter.source));
      els.filterNote.innerHTML = L('بتعرض ', 'Showing ') + bdi(paged.from + '–' + paged.to) + L(' من ', ' of ') + paged.total + L(' (من ' + state.entries.length + ')', ' (of ' + state.entries.length + ')') + ' — ' + esc(bits.join(' · '));
    } else {
      els.filterNote.hidden = true;
    }

    renderStats();
    renderSidebar();
    renderTagBar();
    renderSuggest();
    updateBackupBar();
    setStatus(hasEntries
      ? L('بتعرض ', 'Showing ') + bdi(paged.from + '–' + paged.to) + L(' من ', ' of ') + paged.total + L(' ريل · صفحة ', ' reels · page ') + bdi(paged.page + '/' + paged.pages)
      : L('الأرشيف فاضي', 'The archive is empty'));
  }

  function renderPager(paged) {
    if (!els.pager) return;
    els.pager.hidden = paged.pages <= 1;
    els.prevPage.disabled = paged.page <= 1;
    els.nextPage.disabled = paged.page >= paged.pages;
    els.pageNums.innerHTML = '';
    F.pageRange(paged.page, paged.pages).forEach((n) => {
      if (n === '…') {
        const span = document.createElement('span');
        span.className = 'gap';
        span.textContent = '…';
        els.pageNums.appendChild(span);
        return;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'page-num' + (n === paged.page ? ' is-current' : '');
      b.textContent = String(n);
      b.setAttribute('aria-current', n === paged.page ? 'page' : 'false');
      b.addEventListener('click', () => gotoPage(n));
      els.pageNums.appendChild(b);
    });
    if (els.rangeNote) {
      els.rangeNote.hidden = !paged.total;
      els.rangeNote.innerHTML = L('بتعرض ', 'Showing ') + bdi(paged.from + '–' + paged.to) + L(' من ', ' of ') + paged.total + L(' ريل', ' reels');
    }
  }

  function gotoPage(n) {
    const all = currentView();
    const pages = Math.max(1, Math.ceil(all.length / (filter.size || all.length || 1)));
    filter.page = Math.min(Math.max(1, Number(n) || 1), pages);
    renderGrid();
    const top = els.list.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function toggleTag(tag) {
    filter.untagged = false;
    const key = F.tagKey(tag);
    const i = filter.tags.findIndex((t) => F.tagKey(t) === key);
    if (i === -1) filter.tags.push(tag);
    else filter.tags.splice(i, 1);
    filter.page = 1;
    if (route.view === 'watch') navigateTo('#/');
    else renderGrid();
  }

  function clearFilters() {
    filter = { query: '', tags: [], untagged: false, tagMode: 'or', cover: '', after: '', before: '', page: 1, size: filter.size || 12, source: '', noSection: false, noFolder: false };
    state.prefs.onlyFav = false;
    state.prefs.hideNoSection = false;
    state.prefs.hideNoFolder = false;
    els.search.value = '';
    els.onlyFav.checked = false;
    save();
    renderGrid();
  }

  /* ===== إضافة ===== */
  function updateUrlHint() {
    const raw = els.url.value.trim();
    if (!raw) { els.urlHint.textContent = ''; els.urlHint.className = 'hint'; els.url.removeAttribute('aria-invalid'); return; }
    const info = F.normalizeUrl(raw);
    if (!info.ok) {
      els.urlHint.textContent = 'ده مش رابط صالح. الصق رابط الريل من فيسبوك.';
      els.urlHint.className = 'hint bad';
      els.url.setAttribute('aria-invalid', 'true');
      return;
    }
    els.url.removeAttribute('aria-invalid');
    const dup = state.entries.find((e) => e.url === info.url);
    if (dup) {
      els.urlHint.textContent = 'الرابط ده محفوظ قبل كده: «' + (dup.title || 'ريل') + '»';
      els.urlHint.className = 'hint warn';
      return;
    }
    const notes = [];
    if (!info.isFacebook) notes.push('مش رابط فيسبوك — هيتحفظ زي ما هو ومش هيتشغل جوه المشغل');
    if (info.note === 'short-link') notes.push('رابط مختصر (fb.watch / share) — المصغرة ممكن متتجابش');
    els.urlHint.textContent = notes.length ? notes.join(' · ') : 'تمام — الرابط هيتنضف من بارامترات التتبع.';
    els.urlHint.className = 'hint' + (notes.length ? ' warn' : ' good');
  }

  function addEntry(urlInfo, opts) {
    const o = opts || {};
    const info = typeof urlInfo === 'string' ? F.normalizeUrl(urlInfo) : urlInfo;
    if (!info || !info.ok) return null;
    if (state.entries.some((e) => e.url === info.url)) return null;
    const entry = F.makeEntry({ url: info.url, title: o.title || '', comment: o.comment || '', tags: o.tags || [] });
    if (!entry) return null;
    entry.comments = o.comment ? [{ id: F.uid(), text: String(o.comment).trim(), createdAt: entry.createdAt }] : [];
    if (!navigator.onLine) entry.enrichPending = true; // v87: بيتجاب أول ما النت يرجع
    state.entries.unshift(entry);
    return entry;
  }

  function addEntryFromForm(ev) {
    ev.preventDefault();
    const info = F.normalizeUrl(els.url.value);
    if (!info.ok) {
      els.urlHint.textContent = 'اكتب رابط ريل صالح الأول.';
      els.urlHint.className = 'hint bad';
      els.url.setAttribute('aria-invalid', 'true');
      els.url.focus();
      return;
    }
    const dup = F.findDupe(state.entries, info.url);
    if (dup) { toast('الرابط ده محفوظ بالفعل.', 'warn').action('افتحه', () => navigateTo('#/watch/' + dup.id)); return; }
    const similar = F.findSimilar(state.entries, { title: els.title.value });
    const entry = addEntry(info, { title: els.title.value, comment: els.comment.value, tags: composerTags.get() });
    if (!entry) { toast('مقدرتش أحفظ الرابط ده.', 'bad'); return; }
    if (similar) toast('اتحفظ، بس فيه ريل بنفس العنوان: «' + (similar.title || 'ريل') + '».', 'warn', 6000).action('افتحه', () => navigateTo('#/watch/' + similar.id));
    save();
    els.addForm.reset();
    composerTags.set([]);
    els.urlHint.textContent = '';
    els.urlHint.className = 'hint';
    els.bulkBox.hidden = true;
    els.bulkToggle.setAttribute('aria-expanded', 'false');
    if (route.view === 'add') { renderAddPage(); renderGrid(); } else renderGrid();
    toast('اتحفظ: ' + entry.title, 'ok').action('شغّله', () => navigateTo('#/watch/' + entry.id));
    enrich(entry.id);
    void suggestTagsForSaved(entry);
    els.url.focus();
  }

  /* ===== سطور الإضافة المتعددة ===== */
  function renderBulkRows() {
    const rows = F.parseBulkLines(els.bulk.value);
    els.bulkRows.innerHTML = '';
    let fresh = 0;
    rows.forEach((row, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'bulk-row';
      const known = row.ok && state.entries.some((e) => e.url === row.url);
      if (row.ok && !known) fresh += 1;
      wrap.dataset.index = String(i);
      const label = document.createElement('span');
      label.className = 'bulk-url';
      label.textContent = row.ok ? row.url : row.raw;
      const state_ = document.createElement('span');
      state_.className = 'bulk-state ' + (!row.ok ? 'bad' : known ? 'warn' : 'ok');
      state_.textContent = !row.ok ? (row.reason === 'no-link' ? 'مفيش رابط' : 'رابط غلط') : known ? 'محفوظ' : 'جديد';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ghost small';
      btn.textContent = 'أضف';
      btn.disabled = !row.ok || known;
      btn.dataset.bulkAdd = String(i);
      wrap.appendChild(state_);
      wrap.appendChild(label);
      wrap.appendChild(btn);
      els.bulkRows.appendChild(wrap);
    });
    els.bulkHint.textContent = rows.length ? fresh + ' رابط جديد من ' + rows.length : '';
    els.bulkSave.disabled = !fresh;
  }

  function addBulkRow(index) {
    const rows = F.parseBulkLines(els.bulk.value);
    const row = rows[index];
    if (!row || !row.ok) return;
    const entry = addEntry(row.url, { comment: els.comment.value, tags: composerTags.get() });
    if (!entry) { toast('الرابط ده محفوظ بالفعل.', 'warn'); renderBulkRows(); return; }
    save();
    renderBulkRows();
    renderGrid();
    toast('اتحفظ: ' + entry.title, 'ok', 4000).action('شغّله', () => navigateTo('#/watch/' + entry.id));
    enrich(entry.id);
  }

  function addAllBulk() {
    const rows = F.parseBulkLines(els.bulk.value);
    let added = 0;
    let skipped = 0;
    rows.forEach((row) => {
      if (!row.ok) { skipped += 1; return; }
      const entry = addEntry(row.url, { comment: els.comment.value, tags: composerTags.get() });
      if (entry) added += 1;
      else skipped += 1;
    });
    if (!added) { toast('مفيش روابط جديدة تضيفها.', 'warn'); return; }
    save();
    els.bulk.value = '';
    renderBulkRows();
    renderGrid();
    toast('اتحفظ ' + added + ' ريل' + (skipped ? ' · اتخطى ' + skipped : ''), 'ok', 6000);
    fetchMissingPosters();
  }

  /* ===== صفحة المشغل ===== */
  // اسم صاحب التعليق الافتراضي (بيتحفظ في التفضيلات)
  function me() {
    const v = String((state.prefs && state.prefs.commentAuthor) || '').trim();
    return v || 'أنا';
  }

  // توست بزرار تراجع
  function toastUndo(msg, onUndo) {
    return toast(msg, 'warn', 7000).action(L('تراجع', 'Undo'), onUndo);
  }

  function fillCollectSelects(entry) {
    [['folder', els.watchFolder], ['section', els.watchSection]].forEach(([kind, sel]) => {
      if (!sel) return;
      const cur = (entry && entry[collField(kind)]) || '';
      sel.innerHTML = '';
      const none = document.createElement('option');
      none.value = '';
      none.textContent = kind === 'folder' ? 'بدون فولدر' : 'بدون قسم';
      sel.appendChild(none);
      collList(kind).forEach((c) => {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.name;
        sel.appendChild(o);
      });
      sel.value = cur;
    });
  }

  function renderWatchTags(entry) {
    if (!els.tagChipsWatch) return;
    els.tagChipsWatch.innerHTML = '';
    (entry.tags || []).forEach((tag) => {
      const chip = document.createElement('span');
      chip.className = 'chip tag-chip';
      chip.style.setProperty('--tc', F.tagColor(state.tagMeta, tag));
      chip.setAttribute('data-raw', '1');
      const label = document.createElement('span');
      label.textContent = tag;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'chip-x';
      x.setAttribute('aria-label', 'شيل التاج ' + tag);
      x.textContent = '×';
      x.addEventListener('click', () => {
        entry.tags = (entry.tags || []).filter((t) => F.tagKey(t) !== F.tagKey(tag));
        save(); renderWatch(entry);
      });
      chip.appendChild(label);
      chip.appendChild(x);
      els.tagChipsWatch.appendChild(chip);
    });
    if (els.watchTagSuggest) {
      els.watchTagSuggest.innerHTML = '';
      const have = new Set((entry.tags || []).map((t) => F.tagKey(t)));
      // مقترحات من العنوان والمقالة (v84) قبل التاجات الموجودة
      const known = F.tagList(state.entries, state.tagMeta).map((t) => t.tag);
      F.suggestTags(entry, { known: known, max: 5 }).forEach((tag) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip tag-suggest';
        b.style.setProperty('--tc', F.tagColor(state.tagMeta, tag));
        b.textContent = '✨ ' + tag;
        b.setAttribute('data-raw', '1');
        b.title = L('تاج مقترح — اضغط تضيفه', 'Suggested tag — click to add');
        b.addEventListener('click', () => {
          entry.tags = (entry.tags || []).concat([tag]);
          entry.updatedAt = new Date().toISOString();
          save(); renderWatch(entry);
        });
        els.watchTagSuggest.appendChild(b);
      });
      F.tagList(state.entries, state.tagMeta).filter((t) => !t.hidden && !have.has(F.tagKey(t.tag))).slice(0, 8).forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.style.setProperty('--tc', t.color);
        b.textContent = t.tag;
        b.setAttribute('data-raw', '1');
        b.addEventListener('click', () => {
          entry.tags = (entry.tags || []).concat([t.tag]);
          save(); renderWatch(entry);
        });
        els.watchTagSuggest.appendChild(b);
      });
    }
  }

  function renderRelated(entry) {
    if (!els.related || !els.relatedList) return;
    const list = relatedFor(entry, 6);
    els.related.hidden = !list.length;
    els.relatedList.innerHTML = '';
    list.forEach((e) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rel-card';
      b.dataset.rel = e.id;
      const thumb = document.createElement('span');
      thumb.className = 'rel-thumb';
      const poster = posterFor(e);
      thumb.innerHTML = poster ? '<img src="' + poster + '" alt="" loading="lazy">' : ICON_FILM;
      const t = document.createElement('span');
      t.className = 'rel-title';
      t.textContent = e.title || 'ريل';
      t.setAttribute('data-raw', '1');
      const m = document.createElement('span');
      m.className = 'rel-meta muted small';
      m.textContent = sourceInfo(e).short + ' · ' + F.formatDate(e.createdAt);
      b.appendChild(thumb); b.appendChild(t); b.appendChild(m);
      b.addEventListener('click', () => navigateTo('#/watch/' + e.id));
      els.relatedList.appendChild(b);
    });
  }

  function renderWatch(entry) {
    if (!entry) { navigateTo('#/'); return; }
    const idx = viewIds.indexOf(entry.id);
    const poster = posterFor(entry);
    els.watchEditor.hidden = true;
    const crumbSrc = sourceInfo(entry);
    const crumbEn = { youtube: 'YouTube', facebook: 'Facebook', other: 'Link' };
    const crumbName = I18.lang() === 'en' ? (crumbEn[crumbSrc.key] || 'Link') : crumbSrc.short;
    const rawTitle = (entry.title || 'ريل').replace(/\s+/g, ' ').trim();
    const shortTitle = rawTitle.length > 44 ? rawTitle.slice(0, 44).replace(/\s+\S*$/, '') + '…' : rawTitle;
    els.watchCrumb.textContent = crumbName ? crumbName + ' · ' + shortTitle : shortTitle;
    if (entry.title) els.watchCrumb.setAttribute('data-raw', '1'); else els.watchCrumb.removeAttribute('data-raw');
    els.watchTitle.textContent = entry.title || 'ريل';
    if (entry.title) els.watchTitle.setAttribute('data-raw', '1'); else els.watchTitle.removeAttribute('data-raw');
    const bits = [kindText(entry.kind), 'محفوظ ' + F.formatDate(entry.createdAt)];
    const cCount = (entry.comments || []).length;
    if (cCount) bits.push(cCount === 1 ? 'تعليق واحد' : cCount + ' تعليقات');
    els.watchMeta.textContent = bits.join(' · ');
    els.watchLink.textContent = entry.url;
    els.watchLink.href = entry.url;
    els.watchOpen.href = entry.url;
    els.watchBadge.textContent = sourceInfo(entry).label;
    els.watchBadge.className = 'stage-badge src-' + sourceInfo(entry).key;
    const sKey = sourceInfo(entry).key;
    const sName = sKey === 'youtube' ? 'يوتيوب' : 'فيسبوك';
    // v169: لو المشغل بتاعنا هو اللي شغال (video)، الأدوات والملاحظات تبقى على أساسه
    // مش على أساس مشغل فيسبوك — كانت بتطلع ملاحظة «السرعة مش متاحة» فوق فيديو شغال.
    const ownVideo = !!(els.watchFrame && els.watchFrame.querySelector('video.stage-video'));
    const capsNow = ownVideo ? { kind: 'file', rate: true, loop: true, mute: true, src: '', raw: (entry && entry.url) || '' } : mediaCaps(entry);
    if (els.watchNote) {
      if (capsNow.kind === 'file') els.watchNote.textContent = 'ده فيديو مباشر — بيتشغل جوه الصفحة بأدوات المتصفح، والسرعة والتكرار شغالين.';
      else if (capsNow.kind === 'none') els.watchNote.textContent = 'الرابط ده مش فيديو مدعوم جوه المشغل — افتحه على المصدر.';
      else els.watchNote.textContent = 'المشغل ده هو مشغل ' + sName + ' الرسمي جوه الصفحة. لو معلّق أو طلب تسجيل دخول، اضغط «افتح على ' + sName + '».';
    }
    els.watchOpen.textContent = 'افتح على ' + sName + ' ↗';
    if (els.watchDescHead) els.watchDescHead.textContent = 'الوصف من ' + sName;
    els.watchStage.setAttribute('data-shape', F.isPortrait(entry) ? 'portrait' : 'landscape');
    els.watchStage.classList.remove('is-own');
    els.watchFav.textContent = entry.fav ? '★ في المفضلة' : 'مفضلة';
    els.watchFav.setAttribute('aria-pressed', entry.fav ? 'true' : 'false');
    if (els.watchWatched) {
      els.watchWatched.textContent = entry.watched ? L('اتشاف ✓', 'Watched ✓') : L('شوفته', 'Mark watched');
      els.watchWatched.setAttribute('aria-pressed', entry.watched ? 'true' : 'false');
      els.watchWatched.classList.toggle('is-on', !!entry.watched);
    }
    if (els.watchApplied) {
      els.watchApplied.textContent = entry.applied ? L('اتطبّق ✓', 'Applied ✓') : L('طبّقته', 'Mark applied');
      els.watchApplied.setAttribute('aria-pressed', entry.applied ? 'true' : 'false');
      els.watchApplied.classList.toggle('is-on', !!entry.applied);
    }
    if (els.stHint) {
      const hint = capsNow.kind === 'youtube'
        ? L('السرعة والتكرار بيتحكموا في مشغل يوتيوب نفسه — أزرار السرعة فوق بتشتغل عليه برضه.', 'Speed and loop live inside the YouTube player — the speed chips above drive it too.')
        : capsNow.kind === 'file'
          ? L('الملف ده بيتشغل بأدوات المتصفح — السرعة والتكرار شغالين.', 'This file plays natively — speed and loop work.')
          : capsNow.kind === 'facebook'
            ? L('السرعة والتقديم جوه مشغل فيسبوك مش متاحين من برّه — افتحه على فيسبوك لو محتاج.', 'Speed and seeking are not available outside Facebook\u2019s own player — open it on Facebook if you need them.')
            : L('الرابط ده مش متاح جوه المشغل — استخدم «افتح على المصدر».', 'This link cannot play in the page — use "Open on the source".');
      els.stHint.textContent = hint;
      els.stHint.hidden = false;
    }

    // البوستر والسكيلتون (بنحافظ على المشغل لو نفس الريل شغال)
    // v167: مشغلنا الأصلي (video) بيفضل محسوب «شغال» زي الـiframe — منمسحوش عند إعادة الرسم
    const isPlaying = playingId === entry.id && !!(els.watchFrame.querySelector('iframe') || els.watchFrame.querySelector('video.stage-video'));
    if (isPlaying && els.watchFrame.querySelector('video.stage-video') && els.watchStage) els.watchStage.classList.add('is-own');
    if (els.stageTools) {
      els.stageTools.hidden = !isPlaying || !uiPrefs().toolsOpen;
      if (isPlaying) applyTools(capsNow);
    }
    if (els.stageToolsToggle) {
      els.stageToolsToggle.hidden = !isPlaying;
      els.stageToolsToggle.setAttribute('aria-pressed', uiPrefs().toolsOpen ? 'true' : 'false');
    }
    if (!isPlaying) {
      els.watchFrame.hidden = true;
      els.watchFrame.innerHTML = '';
      playingId = '';
      els.watchPlay.hidden = false;
    } else {
      els.watchFrame.hidden = false;
      els.watchPlay.hidden = true;
    }
    renderPlayToggle();
    els.watchSkeleton.hidden = !!poster || busy.has(entry.id);
    els.watchSideSkeleton.hidden = true;
    if (poster) {
      els.watchPoster.src = poster;
      els.watchPoster.hidden = !!isPlaying;
      els.watchPh.hidden = true;
    } else {
      els.watchPoster.removeAttribute('src');
      els.watchPoster.hidden = true;
      els.watchPh.hidden = busy.has(entry.id);
    }
    const _caps = mediaCaps(entry);
    const _has = _caps.kind !== 'none';
    const _fb = _caps.kind === 'facebook';
    els.watchPlay.querySelector('.stage-play-label').textContent = !_has
      ? 'مش متاح جوه المشغل'
      : (_fb ? 'شغّل بالصوت 🔊' : 'تشغيل الريل');
    els.watchPlay.classList.toggle('is-sound', _fb);

    fillCollectSelects(entry);
    renderWatchTags(entry);
    if (aiCfg().key && (state.prefs && state.prefs.aiLocal) !== false) {
      const wantId = entry.id;
      void aiSuggestTags(entry).then((tags) => {
        if (!tags.length || !els.watchTagSuggest || route.id !== wantId) return;
        const have = new Set((entry.tags || []).map((t) => F.tagKey(t)));
        tags.filter((t) => !have.has(F.tagKey(t))).forEach((tag) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip tag-suggest';
          b.style.setProperty('--tc', F.tagColor(state.tagMeta, tag));
          b.textContent = '🤖 ' + tag;
          b.setAttribute('data-raw', '1');
          b.addEventListener('click', () => {
            entry.tags = (entry.tags || []).concat([tag]);
            entry.updatedAt = new Date().toISOString();
            save();
            renderWatch(entry);
          });
          els.watchTagSuggest.appendChild(b);
        });
      });
    }
    renderShots();
    renderRelated(entry);
    renderResources(entry);
    renderTranscript(entry);
    renderArticleCard(entry);
    // التاجات
    els.watchTags.innerHTML = '';
    (entry.tags || []).forEach((tag) => {
      const b = tagChipEl(tag, { act: 'watchtag' });
      b.addEventListener('click', () => toggleTag(tag));
      els.watchTags.appendChild(b);
    });
    if (!(entry.tags || []).length) {
      const s = document.createElement('span');
      s.className = 'muted small';
      s.textContent = 'مفيش تاجات';
      els.watchTags.appendChild(s);
    }

    // التعليقات
    const comments = (entry.comments || []).slice().sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
    els.commentCount.textContent = comments.length ? (comments.length === 1 ? L('تعليق واحد', '1 comment') : L(comments.length + ' تعليقات', comments.length + ' comments')) : L('لسه فاضي', 'Empty');
    els.commentList.innerHTML = '';
    if (!comments.length) {
      const empty = document.createElement('li');
      empty.className = 'comment-empty';
      empty.innerHTML = '<svg viewBox="0 0 64 48" width="88" height="66" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M8 10h34a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H22l-9 7v-7h-5a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z"/>' +
        '<path d="M14 18h22M14 25h14"/>' +
        '<circle cx="50" cy="34" r="6"/><path d="M48 34h4M50 32v4"/></svg>' +
        '<p>' + L('مفيش تعليقات هنا لسه — اضغط ✎ فوق واكتب أول واحد.', 'No comments yet — tap ✎ above and write the first one.') + '</p>';
      els.commentList.appendChild(empty);
    }
    comments.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'comment';
      const who = String(c.author || '').trim() || me();
      const av = F.avatarFor(who);
      const avatar = document.createElement('span');
      avatar.className = 'cmt-avatar';
      avatar.style.setProperty('--av', av.color);
      if (av.variant) avatar.classList.add('av-glasses-on');
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#art-avatar"/></svg>';

      const body = document.createElement('div');
      body.className = 'comment-body';

      const head = document.createElement('div');
      head.className = 'cmt-head';
      const name = document.createElement('span');
      name.className = 'cmt-name';
      name.textContent = who;
      const time = document.createElement('time');
      time.className = 'cmt-time';
      time.dateTime = c.createdAt || '';
      time.textContent = F.relativeTime(c.createdAt);
      time.title = F.formatDate(c.createdAt);
      head.appendChild(name);
      head.appendChild(time);

      const p = document.createElement('p');
      p.className = 'cmt-text';
      p.textContent = c.text;
      p.setAttribute('data-raw', '1');

      const acts = document.createElement('div');
      acts.className = 'cmt-acts';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'cmt-act';
      copyBtn.textContent = 'نسخ';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(c.text);
          toast('اتنسخ التعليق.', 'ok', 2500);
        } catch (e) { toast('المتصفح منع النسخ — حدد النص وانسخه يدوي.', 'warn', 4000); }
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'cmt-act danger';
      del.setAttribute('aria-label', 'احذف التعليق');
      del.textContent = 'احذف';
      del.addEventListener('click', async () => {
        if (!(await swConfirm({ title: L('تحذف التعليق ده؟', 'Delete this comment?'), text: L('تقدر ترجّعه من التوست بعد الحذف.', 'You can undo it from the toast right after.'), confirmText: L('احذف', 'Delete') }))) return;
        const idx = (entry.comments || []).findIndex((x) => x && x.id === c.id);
        F.removeComment(entry, c.id);
        save();
        renderWatch(entry);
        toastUndo('اتحذف التعليق.', () => {
          if (!Array.isArray(entry.comments)) entry.comments = [];
          entry.comments.splice(Math.max(0, idx), 0, c);
          save();
          renderWatch(entry);
          toast('رجّعت التعليق.', 'ok', 2500);
        });
      });
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'cmt-act';
      editBtn.textContent = L('تعديل', 'Edit');
      editBtn.addEventListener('click', () => openCommentModal(c));
      acts.appendChild(copyBtn);
      acts.appendChild(editBtn);
      acts.appendChild(del);
      if (c && Number(c.t) > 0) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'cmt-at';
        chip.textContent = fmtClock(c.t);
        chip.title = L('روح للحظة دي', 'Jump to this moment');
        chip.addEventListener('click', () => seekWatch(Number(c.t)));
        head.appendChild(chip);
      }

      body.appendChild(head);
      body.appendChild(p);
      body.appendChild(acts);
      li.appendChild(avatar);
      li.appendChild(body);
      els.commentList.appendChild(li);
    });

    // أفاتار صاحب التعليق (الشكل بس — الاسم بيتحفظ من تفضيلات التعليق)

    // الوصف
    if (entry.desc) { els.watchDescBlock.hidden = false; els.watchDesc.textContent = entry.desc; els.watchDesc.setAttribute('data-raw', '1'); }
    else els.watchDescBlock.hidden = true;

    // التنقّل (v156: القائمة بتتحسب وقت الحاجة — الريفريش على صفحة ريل مايملاهاش)
    const navs = navIds(entry);
    const i = navs.indexOf(entry.id);
    els.watchPos.textContent = watchPosText(navs, i);
    els.watchPrev.disabled = i <= 0;
    els.watchNext.disabled = i === -1 || i >= navs.length - 1;
    els.watchPrev.title = i <= 0 ? (navs.length > 1 ? 'ده أول ريل في القائمة' : 'مفيش ريلز تانية في القائمة') : 'الريل اللي قبله';
    els.watchNext.title = i === -1
      ? 'الريل ده مش جوه القائمة الحالية — ارجع للشبكة'
      : (i >= navs.length - 1 ? 'ده آخر ريل في القائمة' : 'الريل اللي بعده');
    renderPlaylistBar();
    if (pendingEditId && pendingEditId === entry.id) {
      pendingEditId = '';
      openEdit(entry.id);
    }
    setStatus(esc(entry.title || 'ريل') + (i >= 0 ? ' · ' + bdi((i + 1) + '/' + navs.length) : ''));
    renderWatchExtras(entry);
  }

  /** قدرات المشغل للرابط الحالي: سرعة/تكرار/كتم + مصدر التشغيل */
  function mediaCaps(entry) {
    if (!entry) return { kind: 'none', rate: false, loop: false, mute: false, src: '', raw: '' };
    const info = F.normalizeUrl(entry.url);
    const url = (info && info.ok) ? info.url : entry.url;
    if (/\.(mp4|webm|ogg|m4v|mov)(\?|#|$)/i.test(url || '')) {
      return { kind: 'file', rate: true, loop: true, mute: true, src: url, raw: url };
    }
    // v129: مشغل فيسبوك بيبدأ مكتوم لو اشتغل لوحده (سياسة الأوتوبلاي في كروم)،
    // فبنفتحه من غير autoplay: أول ضغطة تشغيل جوه المشغل = صوت شغال.
    const src = F.embedUrl(entry, { autoplay: !(info && info.isFacebook) });
    if (info && info.isYouTube && src) return { kind: 'youtube', rate: true, loop: true, mute: true, src: src, raw: url };
    if (info && info.isFacebook) {
      // v148: رابط مشاركة/مختصر محتاج يتحول لرابط أصلي الأول — لسه مدعوم، بس src فاضي لحد التحويل
      const target = F.fbEmbedTarget(entry.url);
      if (target.ok) return { kind: 'facebook', rate: false, loop: false, mute: false, src: src, raw: url, needsResolve: !!target.needsResolve };
    }
    return { kind: 'none', rate: false, loop: false, mute: false, src: '', raw: url || '' };
  }

  function nativeVideo() {
    return els.watchFrame ? els.watchFrame.querySelector('video') : null;
  }

  /** يعرض/يقفل أدوات المشغل حسب قدرات المصدر — من غير أي زر بيعمل خطأ */
  function applyTools(caps) {
    if (!els.stageTools) return;
    const rateOk = !!(caps && caps.rate);
    const isFb = caps && caps.kind === 'facebook';
    // v150: جوه iframe فيسبوك مفيش سرعة ولا تقديم من الصفحة الأم (cross-origin)،
    // فمبنعرضش أزرار ميتة — بنعرض «افتح على فيسبوك» وجملة واحدة بتشرح ليه.
    const fbIframe = !!isFb && !fraExtPresent();
    const lockNote = document.getElementById('stLockNote');
    const openLink = document.getElementById('stOpen');
    const rateBox = els.stageTools.querySelector('.st-rate');
    const rateLabel = els.stageTools.querySelector('.st-label');
    if (els.stageTools) els.stageTools.classList.toggle('is-fb', fbIframe);
    if (rateLabel) rateLabel.hidden = fbIframe;
    $$('.st-chip').forEach((c) => {
      c.hidden = fbIframe;
      c.disabled = !rateOk;
      c.setAttribute('aria-disabled', rateOk ? 'false' : 'true');
    });
    if (rateBox) rateBox.classList.toggle('is-locked', !rateOk || fbIframe);
    if (lockNote) {
      lockNote.hidden = fbIframe ? true : !isFb && rateOk;
      lockNote.textContent = isFb
        ? L('المشغل الكامل شغال — التقديم والسرعة من شريط الفيديو.', 'Full player active — seek and speed come from the video bar.')
        : (rateOk ? '' : 'السرعة من داخل المشغل');
    }
    const snd = document.getElementById('stSoundRetry');
    if (snd) snd.hidden = !isFb || fraExtPresent();
    renderSwipe();
    ['stLoop', 'stMute'].forEach((id) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.hidden = fbIframe;
      const ok = id === 'stLoop' ? !!(caps && caps.loop) : !!(caps && caps.mute);
      b.disabled = !ok;
      b.setAttribute('aria-disabled', ok ? 'false' : 'true');
      if (!ok) b.setAttribute('aria-pressed', 'false');
    });
    if (openLink) {
      const need = fbIframe || (!rateOk && caps && caps.raw);
      openLink.hidden = !need;
      if (need) {
        openLink.href = (caps && caps.raw) || '#';
        openLink.textContent = isFb
          ? L('افتح على فيسبوك ↗', 'Open on Facebook ↗')
          : L('افتح في تاب جديد ↗', 'Open in a new tab ↗');
      }
    }
    renderPlayToggle();
  }

  function setRateChips(rate) {
    $$('.st-chip').forEach((c) => c.setAttribute('aria-pressed', Number(c.dataset.rate) === rate ? 'true' : 'false'));
  }

  function applyRate(rate) {
    const vid = nativeVideo();
    if (vid) { try { vid.playbackRate = rate; } catch (e) {} return true; }
    return ytCmd('setPlaybackRate', [rate]);
  }

  // أمر لمشغل يوتيوب عبر postMessage (المشغل لازم يكون مفتوح بـenablejsapi=1)
  function ytCmd(func, args) {
    const frame = els.watchFrame && els.watchFrame.querySelector('iframe');
    if (!frame || !frame.contentWindow) return false;
    if (!/youtube(-nocookie)?\.com/.test(frame.src)) return false;
    frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
    return true;
  }

  /* ===== مقالة الفيديو: Markdown + معاينة + لصق من الويب ===== */
  function articleOf(entry) {
    if (!entry.article || typeof entry.article !== 'object') entry.article = { title: '', markdown: '', updatedAt: 0 };
    if (typeof entry.article.markdown !== 'string') entry.article.markdown = '';
    return entry.article;
  }
  function wordCount(md) {
    const t = String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`\-\[\]()!]/g, ' ');
    const words = t.split(/\s+/).filter((w) => w && /[\u0600-\u06FF\w]/.test(w));
    return words.length;
  }

  function mdInline(t) {
    let s = esc(t);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^\w*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, '<img src="$2" alt="$1" loading="lazy">');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return s;
  }

  function mdToHtml(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    const ul = [], ol = [];
    const flush = () => {
      if (ul.length) { out.push('<ul>' + ul.map((x) => '<li>' + mdInline(x) + '</li>').join('') + '</ul>'); ul.length = 0; }
      if (ol.length) { out.push('<ol>' + ol.map((x) => '<li>' + mdInline(x) + '</li>').join('') + '</ol>'); ol.length = 0; }
    };
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        flush();
        const lang = line.replace(/^\s*```/, '').trim();
        const buf = [];
        i += 1;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
        i += 1;
        out.push('<pre class="art-pre"><code>' + hlCode(buf.join('\n'), lang) + '</code></pre>');
        continue;
      }
      if (/^\s*$/.test(line)) { flush(); i += 1; continue; }
      const h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) { flush(); const lv = Math.min(4, h[1].length); out.push('<h' + lv + '>' + mdInline(h[2]) + '</h' + lv + '>'); i += 1; continue; }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) { flush(); out.push('<hr>'); i += 1; continue; }
      if (/^\s*>\s?/.test(line)) { flush(); out.push('<blockquote>' + mdInline(line.replace(/^\s*>\s?/, '')) + '</blockquote>'); i += 1; continue; }
      const ulm = line.match(/^\s*[-*+]\s+(.*)$/);
      if (ulm) { if (ol.length) flush(); ul.push(ulm[1]); i += 1; continue; }
      const olm = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (olm) { if (ul.length) flush(); ol.push(olm[1]); i += 1; continue; }
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        flush();
        const head = line.split('|').slice(1, -1).map((c) => c.trim());
        const rows = [];
        i += 2;
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i].split('|').slice(1, -1).map((c) => c.trim())); i += 1; }
        out.push('<div class="art-table-wrap"><table><thead><tr>' + head.map((c) => '<th>' + mdInline(c) + '</th>').join('') + '</tr></thead><tbody>' +
          rows.map((r) => '<tr>' + r.map((c) => '<td>' + mdInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
        continue;
      }
      flush();
      out.push('<p>' + mdInline(line) + '</p>');
      i += 1;
    }
    flush();
    return out.join('\n');
  }

  function htmlToMd(html, baseUrl) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const baseEl = doc.querySelector('base[href]');
    const base = baseUrl || (baseEl ? baseEl.getAttribute('href') : '');
    const abs = (u) => { try { return new URL(u, base || undefined).href; } catch (e) { return u; } };
    const kill = 'script,style,noscript,nav,header,footer,aside,form,iframe,svg,button,input,select,textarea,[role="navigation"],[role="banner"],[role="complementary"],[aria-hidden="true"],' +
      '.cookie,.cookies,.ad,.ads,.advert,.newsletter,.subscribe,.share,.social,.comments,.related,.sidebar,.popup,.modal,.banner,' +
      '[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[class*="banner" i],[class*="advert" i],[class*="promo" i],[class*="newsletter" i],[class*="subscribe" i],[class*="share" i],[class*="social" i],[class*="related" i],[class*="sidebar" i],[class*="popup" i],[class*="modal" i]';
    try { doc.querySelectorAll(kill).forEach((n) => n.remove()); } catch (e) { /* ignore */ }

    const walk = (node, depth) => {
      let out = '';
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, ' '); if (t.trim()) out += t; return; }
        if (n.nodeType !== 1) return;
        const tag = n.tagName.toLowerCase();
        const inner = () => walk(n, depth);
        if (/^h[1-6]$/.test(tag)) {
          const lv = Math.min(4, Number(tag[1]) + (depth > 0 ? 1 : 0));
          out += '\n\n' + '#'.repeat(lv) + ' ' + inner().trim().replace(/\s+/g, ' ') + '\n\n';
        } else if (tag === 'p') out += '\n\n' + inner().trim() + '\n\n';
        else if (tag === 'br') out += '  \n';
        else if (tag === 'strong' || tag === 'b') { const t = inner().trim(); if (t) out += '**' + t + '**'; }
        else if (tag === 'em' || tag === 'i') { const t = inner().trim(); if (t) out += '*' + t + '*'; }
        else if (tag === 'code') out += '`' + inner().replace(/\n/g, ' ') + '`';
        else if (tag === 'pre') out += '\n\n```\n' + n.textContent.replace(/\n+$/, '') + '\n```\n\n';
        else if (tag === 'blockquote') out += '\n\n> ' + inner().trim().replace(/\n+/g, '\n> ') + '\n\n';
        else if (tag === 'a') {
          const href = abs(n.getAttribute('href') || '');
          const t = inner().trim() || href;
          out += (href && !/^javascript:/i.test(href)) ? '[' + t + '](' + href + ')' : t;
        } else if (tag === 'img') {
          const src = abs(n.getAttribute('src') || n.getAttribute('data-src') || '');
          const alt = (n.getAttribute('alt') || '').replace(/[\[\]]/g, '');
          if (src && !/^data:/.test(src)) out += '![' + alt + '](' + src + ')';
        } else if (tag === 'ul' || tag === 'ol') {
          const items = [...n.children].filter((c) => c.tagName.toLowerCase() === 'li');
          out += '\n\n' + items.map((li, idx) => (tag === 'ol' ? (idx + 1) + '. ' : '- ') + walk(li, depth + 1).trim().replace(/\n+/g, ' ')).join('\n') + '\n\n';
        } else if (tag === 'li') out += inner();
        else if (tag === 'table') {
          const rows = [...n.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => td.textContent.replace(/\s+/g, ' ').trim()));
          if (rows.length) {
            const width = Math.max.apply(null, rows.map((r) => r.length));
            const pad = (r) => r.concat(Array(Math.max(0, width - r.length)).fill(''));
            out += '\n\n| ' + pad(rows[0]).join(' | ') + ' |\n| ' + Array(width).fill('---').join(' | ') + ' |\n' +
              rows.slice(1).map((r) => '| ' + pad(r).join(' | ') + ' |').join('\n') + '\n\n';
          }
        } else if (tag === 'hr') out += '\n\n---\n\n';
        else out += inner();
      });
      return out;
    };
    const body = doc.body || doc.documentElement;
    let md = walk(body, 0);
    md = md.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return md;
  }

  let artMode = 'read';
  let artSaveTimer = null;
  let artImportMd = null;
  let artImportHtml = '';

  function setArtSaved(html) { if (els.artSaved) els.artSaved.innerHTML = html || ''; }
  function artStamp(ts) {
    const t = new Date(ts).toLocaleTimeString(I18.locale(), { hour: '2-digit', minute: '2-digit' });
    return L('محفوظ · ', 'Saved · ') + bdi(t);
  }

  function artTitleOf(a) {
    const md = a.markdown || '';
    const m = md.match(/^#{1,4}\s+(.+)$/m);
    return a.title || (m ? m[1].trim().slice(0, 120) : '') || L('مقالة بدون عنوان', 'Untitled article');
  }

  function renderArticleCard(entry) {
    if (!els.artCard) return;
    const a = articleOf(entry);
    const has = !!(a.markdown || '').trim();
    els.artCardEmpty.hidden = has;
    els.artCardHas.hidden = !has;
    if (has) {
      els.artCardTitle.textContent = artTitleOf(a);
      const plain = a.markdown.replace(/[#>*_`\-\[\]!]/g, ' ').replace(/\s+/g, ' ').trim();
      els.artCardExcerpt.textContent = plain.slice(0, 160) + (plain.length > 160 ? '…' : '');
    }
    if (I18.localize) I18.localize(els.artCard);
  }

  function renderArticle(entry) {
    if (!entry) return;
    applyReadPrefs();
    const a = articleOf(entry);
    const editing = artMode === 'edit' || !!(route && route.edit);
    if (els.artReadView) els.artReadView.hidden = editing;
    if (els.artEditor) els.artEditor.hidden = !editing;
    if (els.artRead) els.artRead.hidden = !editing;
    if (els.artEdit) els.artEdit.hidden = editing;
    if (editing) {
      if (els.artMd && els.artMd.value !== a.markdown) els.artMd.value = a.markdown || '';
      if (els.artMd) els.artMd.setAttribute('dir', /[\u0600-\u06FF]/.test(a.markdown || '') ? 'rtl' : 'ltr');
      renderArtPreview();
      setArtSaved(a.updatedAt ? artStamp(a.updatedAt) : L('لسه مفيش حفظ', 'Not saved yet'));
    } else {
      const md = (a.markdown || '').trim();
      els.artTitle.textContent = artTitleOf(a);
      const wc = wordCount(md);
      els.artMeta.textContent = wc ? L(wc + ' كلمة', wc + ' words') + (a.updatedAt ? ' · ' + F.formatDate(a.updatedAt) : '') : L('مقالة فاضية', 'Empty article');
      const bodyMd = md.replace(/^\s*#\s+[^\n]*\n+/, '');
      const stored = a.stored && a.missing ? '' : (a.html || '');
      els.artProse.innerHTML = md ? mdToHtml(bodyMd || md) : (stored || '<p class="art-empty">' + L('لسه مفيش محتوى. اضغط «تعديل» وابدأ تكتب أو تلصق.', 'Nothing here yet. Press Edit and start writing or paste an article.') + '</p>');
      const isAr = /[\u0600-\u06FF]/.test(md);
      els.artProse.setAttribute('dir', isAr ? 'rtl' : 'ltr');
      els.artProse.classList.toggle('is-ar', isAr);
      setArtSaved('');
      renderToc(md);
      applyHighlights(entry);
      restoreReading(entry.id);
    }
    if (els.artBack) els.artBack.textContent = L('→ رجوع للفيديو', '→ Back to the video');
    if (I18.localize) I18.localize(els.viewArticle);
  }

  function renderArtPreview() {
    if (!els.artPreview) return;
    const md = els.artMd ? els.artMd.value : '';
    els.artPreview.innerHTML = md.trim() ? mdToHtml(md) : '<p class="art-empty">' + L('المعاينة هتظهر هنا.', 'Preview shows up here.') + '</p>';
    els.artPreview.setAttribute('dir', /[\u0600-\u06FF]/.test(md) ? 'rtl' : 'ltr');
    if (els.artWords) els.artWords.textContent = L(wordCount(md) + ' كلمة', wordCount(md) + ' words');
  }

  function queueArticleSave(entry) {
    const a = articleOf(entry);
    if (els.artMd) a.markdown = els.artMd.value;
    setArtSaved(L('بيتحفظ…', 'Saving…'));
    clearTimeout(artSaveTimer);
    artSaveTimer = setTimeout(() => {
      a.updatedAt = Date.now();
      a.html = a.markdown.trim() ? mdToHtml(a.markdown) : '';
      void pushArticleVersion(entry);
      persistArticle(entry);
      save();
      setArtSaved(artStamp(a.updatedAt));
      renderArticleCard(entry);
    }, 700);
  }

  function mdInsert(kind) {
    const ta = els.artMd;
    if (!ta) return;
    const start = ta.selectionStart, end = ta.selectionEnd;
    const sel = ta.value.slice(start, end);
    let text = '';
    if (kind === 'h2') text = '\n## ' + (sel || L('عنوان', 'Heading')) + '\n';
    else if (kind === 'b') text = '**' + (sel || L('نص', 'text')) + '**';
    else if (kind === 'i') text = '*' + (sel || L('نص', 'text')) + '*';
    else if (kind === 'ul') text = '\n- ' + (sel || L('عنصر', 'item')) + '\n';
    else if (kind === 'link') text = '[' + (sel || L('نص الرابط', 'link text')) + '](https://)';
    else if (kind === 'img') text = '![' + (sel || L('وصف الصورة', 'image alt')) + '](https://)';
    else if (kind === 'code') text = '\n```\n' + (sel || '') + '\n```\n';
    ta.setRangeText(text, start, end, 'end');
    ta.focus();
    const entry = findEntry(route.id);
    if (entry) queueArticleSave(entry);
    renderArtPreview();
  }

  function openArticle(id, edit) {
    const entry = findEntry(id);
    if (!entry) { toast(L('الفيديو ده مش موجود.', 'That video is not here.'), 'warn'); return; }
    articleOf(entry);
    navigateTo('#/article/' + id + (edit ? '/edit' : ''));
  }

  function applyImport(entry, a, before, md) {
    a.markdown = md;
    a.updatedAt = Date.now();
    a.html = mdToHtml(md);
    if (!a.title) {
      const firstH = md.match(/^#{1,4}\s+(.+)$/m);
      if (firstH) a.title = firstH[1].trim().slice(0, 120);
    }
    persistArticle(entry);
    save();
    if (els.artMd) els.artMd.value = md;
    renderArtPreview();
    if (els.artImport) els.artImport.hidden = true;
    artImportMd = null;
    artImportHtml = '';
    setArtSaved(artStamp(a.updatedAt));
    renderArticleCard(entry);
    toastUndo(L('اتستبدل النص بـ Markdown نضيف.', 'Text replaced with clean Markdown.'), () => {
      a.markdown = before;
      a.updatedAt = Date.now();
      a.html = mdToHtml(before);
      persistArticle(entry);
      save();
      if (els.artMd) els.artMd.value = before;
      renderArtPreview();
      renderArticleCard(entry);
      toast(L('رجّعت النص القديم.', 'Old text restored.'), 'ok', 2400);
    });
  }

  function bindArticle() {
    if (els.artAdd) els.artAdd.addEventListener('click', () => openArticle(route.id, true));
    if (els.artOpen) els.artOpen.addEventListener('click', () => openArticle(route.id, false));
    if (els.artEditCard) els.artEditCard.addEventListener('click', () => openArticle(route.id, true));
    if (els.artBack) els.artBack.addEventListener('click', () => navigateTo('#/watch/' + route.id));
    if (els.artRead) els.artRead.addEventListener('click', () => { artMode = 'read'; navigateTo('#/article/' + route.id); });
    if (els.artEdit) els.artEdit.addEventListener('click', () => { artMode = 'edit'; navigateTo('#/article/' + route.id + '/edit'); });
    if (els.artFull) els.artFull.addEventListener('click', () => {
      const on = els.viewArticle.classList.toggle('is-full');
      els.artFull.setAttribute('aria-pressed', String(on));
      els.artFull.textContent = on ? L('خروج من ملء الشاشة', 'Exit full screen') : L('ملء الشاشة', 'Full screen');
    });
    if (els.artToolbar) els.artToolbar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-md]');
      if (b) mdInsert(b.dataset.md);
    });
    if (els.artMd) {
      els.artMd.addEventListener('input', () => {
        const entry = findEntry(route.id);
        if (entry) queueArticleSave(entry);
        renderArtPreview();
      });
      els.artMd.addEventListener('paste', (ev) => {
        const dt = ev.clipboardData;
        if (!dt) return;
        const html = dt.getData('text/html');
        if (!html || html.length < 40) return;
        ev.preventDefault();
        const baseGuess = (html.match(/<base[^>]+href=["']([^"']+)["']/i) || [])[1] || '';
        const md = htmlToMd(html, baseGuess);
        if (!md) return;
        artImportHtml = html;
        artImportMd = md;
        if (els.artImportBase) els.artImportBase.value = baseGuess;
        const words = wordCount(md);
        if (els.artImport) els.artImport.hidden = false;
        if (els.artImportInfo) els.artImportInfo.textContent = L('هيتحوّل لـ ' + words + ' كلمة Markdown نضيف (عنوان، فقرات، قوائم، لينكات، صور، أكواد، جداول). راجع اللي تحت قبل ما تستبدل.', 'This becomes ' + words + ' words of clean Markdown (headings, paragraphs, lists, links, images, code, tables). Check the preview below before replacing.');
        if (els.artImportPeek) els.artImportPeek.textContent = md.slice(0, 600) + (md.length > 600 ? '\n…' : '');
        if (els.artImportOk) els.artImportOk.focus();
      });
    }
    if (els.artImportOk) els.artImportOk.addEventListener('click', () => {
      const entry = findEntry(route.id);
      if (!entry || !artImportMd) return;
      const a = articleOf(entry);
      const before = a.markdown || '';
      const md = artImportMd;
      if (!before.trim()) { applyImport(entry, a, before, md); return; }
      swConfirm({
        title: L('تستبدل النص الحالي؟', 'Replace the current text?'),
        text: L('المقالة فيها نص بالفعل. الاستبدال هيمسحه — وتقدر ترجّعه من التوست.', 'The article already has text. Replacing removes it — you can undo from the toast.'),
        confirmText: L('استبدل', 'Replace')
      }).then((ok) => { if (ok) applyImport(entry, a, before, md); });
    });
    if (els.artImportBase) els.artImportBase.addEventListener('input', () => {
      if (!artImportHtml) return;
      const md = htmlToMd(artImportHtml, els.artImportBase.value.trim());
      if (!md) return;
      artImportMd = md;
      const words = wordCount(md);
      if (els.artImportInfo) els.artImportInfo.textContent = L('هيتحوّل لـ ' + words + ' كلمة Markdown نضيف (عنوان، فقرات، قوائم، لينكات، صور، أكواد، جداول). راجع اللي تحت قبل ما تستبدل.', 'This becomes ' + words + ' words of clean Markdown (headings, paragraphs, lists, links, images, code, tables). Check the preview below before replacing.');
      if (els.artImportPeek) els.artImportPeek.textContent = md.slice(0, 600) + (md.length > 600 ? '\n…' : '');
    });
    if (els.artImportPlain) els.artImportPlain.addEventListener('click', () => {
      if (els.artImport) els.artImport.hidden = true;
      artImportMd = null;
      toast(L('اللصق العادي شغال — Ctrl+V تاني.', 'Plain paste is on — press Ctrl+V again.'), 'ok', 3000);
    });
    if (els.artImportNo) els.artImportNo.addEventListener('click', () => { if (els.artImport) els.artImport.hidden = true; artImportMd = null; });
  }

  /* ===== v194: استخراج نص الريل + تلخيص =====
     يوتيوب: من غير مفتاح — بنقرا HTML صفحة الريل من قارئ jina (x-respond-with: html)،
     نطلّع مسارات الترجمة (captionTracks)، ونجيب الـXML بتاع المسار (مباشر وبعدها بروكسي).
     الباقي (فيسبوك/إنستجرام/تيك توك): بنفكّ صوت الريل ونبعته للمزوّد اللي مفتاحه متسجّل على الجهاز.
     مفيش أي حفظ تلقائي — النص بيقعد في الخانة، وهو اللي بيقرر يحفظ أو لأ. */
  const TX_WAV_MAX_SEC = 180;

  /* نفس مخزن مفتاح الـAI اللي في الإعدادات (fra.ai.v1) — مفتاح واحد للتطبيق كله */
  function txCfg() {
    const c = aiCfg() || {};
    return { provider: c.provider || 'gemini', key: c.key || '', model: c.model || '' };
  }

  function txCfgSave(next) {
    const c = aiCfg() || {};
    setAiCfg(Object.assign(c, next || {}));
  }

  function aiDefaultModel(provider) {
    return provider === 'groq' ? 'llama-3.1-8b-instant' : 'gemini-2.0-flash';
  }

  function txStatus(msg, kind) {
    if (!els.txStatus) return;
    els.txStatus.textContent = msg || '';
    els.txStatus.dataset.kind = kind || '';
  }

  function txKeyBox(show) {
    /* v200: صفوف المفتاح بقت ظاهرة دايمًا في الكارت — بنعمل focus بدل ما نخفي/نظهر */
    if (show && els.txKey && els.txKey.focus) { try { els.txKey.focus(); } catch (e) { /* تجاهل */ } }
  }

  function txKeyOut(msg, kind) {
    if (!els.txKeyOut) return;
    els.txKeyOut.textContent = msg || '';
    els.txKeyOut.dataset.kind = kind || '';
  }

  const TX_KEY_LINKS = {
    gemini: 'https://aistudio.google.com/apikey',
    groq: 'https://console.groq.com/keys'
  };

  function txSyncKeyLink() {
    const a = document.getElementById('txKeyLink');
    if (!a) return;
    const provider = (els.txProvider && els.txProvider.value) || 'gemini';
    a.href = TX_KEY_LINKS[provider] || TX_KEY_LINKS.gemini;
    a.textContent = provider === 'groq' ? L('أنشئ مفتاح Groq ↗', 'Create a Groq key ↗') : L('أنشئ مفتاح Gemini ↗', 'Create a Gemini key ↗');
  }

  function txChip(on) {
    const el = document.getElementById('txChip');
    if (el) el.hidden = !on;
  }

  function txSyncKeyBox() {
    const cfg = txCfg();
    txSyncKeyLink();
    txChip(!cfg.key);
    if (els.txProvider) els.txProvider.value = cfg.provider || 'gemini';
    if (els.txKey) els.txKey.value = cfg.key || '';
    txKeyOut(cfg.key ? L('مفتاح محفوظ على الجهاز ده — دوس «اختبر المفتاح» للتأكد.', 'Key saved on this device — press "Test key" to check.') : '');
  }

  function txReadKey() {
    const provider = (els.txProvider && els.txProvider.value) || 'gemini';
    const key = String((els.txKey && els.txKey.value) || '').trim();
    if (key) {
      const prev = aiCfg() || {};
      const model = (!prev.model || (prev.provider || 'gemini') !== provider) ? aiDefaultModel(provider) : prev.model;
      txCfgSave({ provider: provider, key: key, model: model });
    }
    return { provider: provider, key: key, model: (txCfg().model || aiDefaultModel(provider)) };
  }

  function txSetText(t) {
    if (els.txText) els.txText.value = t || '';
  }

  function txGetText() {
    return els.txText ? String(els.txText.value || '') : '';
  }

  function unescapeXml(s) {
    return String(s || '')
      .replace(/&#(\d+);/g, (m, d) => String.fromCharCode(Number(d)))
      .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }

  /** [mm:ss] لكل سطر — نفس الشكل اللي بيخلي الملاحظات بالتوقيت تنطّ على اللحظة */
  function txStamp(sec) {
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    return '[' + String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0') + ']';
  }

  function captionsXmlToText(xml) {
    const out = [];
    const re = /<text[^>]*\bstart="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g;
    let m;
    while ((m = re.exec(String(xml || '')))) {
      const line = unescapeXml(m[2]).replace(/\s+/g, ' ').trim();
      if (!line) continue;
      out.push(txStamp(m[1]) + ' ' + line);
    }
    return out.join('\n');
  }

  function ytVideoId(url) {
    const u = String(url || '');
    const m = u.match(/[?&]v=([A-Za-z0-9_-]{6,})/) ||
      u.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/) ||
      u.match(/\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : '';
  }

  /** بيجرّب الرابط مباشرة وبعدين بروكسيين — أول واحد بيرجّع نص بيكسب */
  async function txFetchText(url) {
    /* مباشر الأول (بيشتغل من نت البيت)، وبعده بروكسي CORS كخطة ب —
       اتأكدت لايف إن corsproxy بقى بيطلب مفتاح، فاتشال. */
    const tries = [
      url,
      'https://api.allorigins.win/raw?url=' + encodeURIComponent(url)
    ];
    for (let i = 0; i < tries.length; i += 1) {
      try {
        const res = await fetch(tries[i], { cache: 'no-store' });
        if (!res || !res.ok) continue;
        const text = await res.text();
        if (text && text.trim()) return text;
      } catch (e) { /* جرّب اللي بعده */ }
    }
    return '';
  }

  function pickTrack(tracks) {
    if (!Array.isArray(tracks) || !tracks.length) return null;
    const byLang = (re) => tracks.find((t) => re.test(String(t.languageCode || '')));
    return byLang(/^ar/i) || byLang(/^en/i) || tracks[0];
  }

  async function txYoutubeCaptions(entry) {
    const id = ytVideoId(entry && entry.url);
    if (!id) return { ok: false, reason: 'noid' };
    txStatus(L('بقرا صفحة الريل من يوتيوب…', 'Reading the YouTube page…'));
    let html = '';
    try {
      const res = await fetch('https://r.jina.ai/' + String(entry.url), {
        headers: { 'x-respond-with': 'html' },
        cache: 'no-store'
      });
      if (res && res.ok) html = await res.text();
    } catch (e) { html = ''; }
    if (!html) return { ok: false, reason: 'nopage' };
    const m = html.match(/"captionTracks":(\[[\s\S]*?\])/);
    if (!m) return { ok: false, reason: 'nocaptions' };
    let tracks = [];
    try { tracks = JSON.parse(m[1]); } catch (e) { tracks = []; }
    const track = pickTrack(tracks);
    if (!track || !track.baseUrl) return { ok: false, reason: 'nocaptions' };
    txStatus(L('بجيب الترجمة…', 'Fetching the captions…'));
    const xml = await txFetchText(track.baseUrl);
    const text = captionsXmlToText(xml);
    if (!text) return { ok: false, reason: 'nocaptions' };
    return { ok: true, text: text, lang: track.languageCode || '', auto: track.kind === 'asr' };
  }

  /** WAV مونو 16kHz — صغير ومقبول عند Gemini وGroq */
  function audioBufferToWav(buf, maxSec) {
    const src = buf.getChannelData(0);
    const srcRate = buf.sampleRate || 48000;
    const wantRate = 16000;
    const srcLen = Math.min(src.length, Math.floor(srcRate * (maxSec || TX_WAV_MAX_SEC)));
    const outLen = Math.max(1, Math.floor(srcLen * wantRate / srcRate));
    const bytes = 44 + outLen * 2;
    const ab = new ArrayBuffer(bytes);
    const view = new DataView(ab);
    const str = (off, s) => { for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, wantRate, true); view.setUint32(28, wantRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    str(36, 'data'); view.setUint32(40, outLen * 2, true);
    const ratio = srcRate / wantRate;
    for (let i = 0; i < outLen; i += 1) {
      const pos = i * ratio;
      const i0 = Math.floor(pos);
      const i1 = Math.min(srcLen - 1, i0 + 1);
      const frac = pos - i0;
      const sample = (src[i0] || 0) * (1 - frac) + (src[i1] || 0) * frac;
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    }
    return ab;
  }

  function abToBase64(ab) {
    const bytes = new Uint8Array(ab);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  /** بيفكّ صوت الريل من البايتات اللي بتيجي من الإضافة (أو من رابط مباشر) */
  async function txGrabAudio(entry) {
    let ab = null;
    const got = await fbExtBytes(entry.url, 90000);
    if (got && got.ok && got.blobUrl) {
      const res = await fetch(got.blobUrl);
      ab = await res.arrayBuffer();
    } else if (entry && /^https?:\/\//i.test(String(entry.mediaUrl || ''))) {
      const res = await fetch(entry.mediaUrl);
      ab = await res.arrayBuffer();
    }
    if (!ab) return { ok: false, reason: (got && got.reason) || 'nobytes' };
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return { ok: false, reason: 'noaudio' };
    const ctx = new Ctx();
    let decoded = null;
    try { decoded = await new Promise((resolve, reject) => { ctx.decodeAudioData(ab.slice(0), resolve, reject); }); }
    catch (e) { decoded = null; }
    try { if (ctx.close) ctx.close(); } catch (e) { /* تجاهل */ }
    if (!decoded) return { ok: false, reason: 'noaudio' };
    return { ok: true, wav: audioBufferToWav(decoded, TX_WAV_MAX_SEC) };
  }

  async function aiTestKey(provider, key, model) {
    try {
      if (provider === 'groq') {
        const res = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + key } });
        if (!res || !res.ok) return { ok: false, reason: 'bad-key' };
        const j = await res.json();
        const ids = (j.data || []).map((m) => m.id).filter(Boolean);
        const pick = ids.find((id) => /whisper/.test(id)) || ids[0] || model;
        return { ok: true, models: ids.length, model: pick };
      }
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key));
      if (!res || !res.ok) return { ok: false, reason: 'bad-key' };
      const j = await res.json();
      const ids = (j.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).indexOf('generateContent') !== -1)
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter(Boolean);
      const pick = ids.find((id) => /flash/.test(id)) || ids[0] || model;
      return { ok: true, models: ids.length, model: pick };
    } catch (e) {
      return { ok: false, reason: 'net' };
    }
  }

  async function aiTranscribe(cfg, wavAb) {
    const b64 = abToBase64(wavAb);
    if (cfg.provider === 'groq') {
      const fd = new FormData();
      fd.append('file', new Blob([wavAb], { type: 'audio/wav' }), 'reel.wav');
      fd.append('model', 'whisper-large-v3');
      fd.append('response_format', 'text');
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key }, body: fd
      });
      if (!res || !res.ok) return { ok: false, reason: res && res.status === 401 ? 'bad-key' : 'fail' };
      const text = (await res.text() || '').trim();
      return text ? { ok: true, text: text } : { ok: false, reason: 'empty' };
    }
    const model = cfg.model || aiDefaultModel('gemini');
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [
          { text: 'فرّغ الصوت ده نصًا حرفيًا بنفس لغته. اكتب النص بس، من غير أي مقدمة أو تعليق.' },
          { inline_data: { mime_type: 'audio/wav', data: b64 } }
        ] }]
      })
    });
    if (!res || !res.ok) return { ok: false, reason: res && (res.status === 400 || res.status === 403) ? 'bad-key' : 'fail' };
    const j = await res.json();
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    return text ? { ok: true, text: text } : { ok: false, reason: 'empty' };
  }

  async function aiSummarize(cfg, text) {
    const prompt = 'لخّص النص ده في 3 لـ5 نقط قصيرة بالعربي، كل نقطة في سطر يبدأ بـ•. من غير مقدمات.\n\n' + String(text).slice(0, 12000);
    if (cfg.provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.key },
        body: JSON.stringify({ model: cfg.model || aiDefaultModel('groq'), messages: [{ role: 'user', content: prompt }] })
      });
      if (!res || !res.ok) return { ok: false, reason: 'fail' };
      const j = await res.json();
      const text2 = ((((j.choices || [])[0] || {}).message || {}).content || '').trim();
      return text2 ? { ok: true, text: text2 } : { ok: false, reason: 'empty' };
    }
    const model = cfg.model || aiDefaultModel('gemini');
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    if (!res || !res.ok) return { ok: false, reason: 'fail' };
    const j = await res.json();
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const text2 = parts.map((p) => p.text || '').join('').trim();
    return text2 ? { ok: true, text: text2 } : { ok: false, reason: 'empty' };
  }

  const TX_REASONS = {
    nocaptions: ['مفيش ترجمة جاهزة للريل ده — ينفع يتفرّغ بمفتاح.', 'No captions on this reel — it can be transcribed with a key.'],
    noid: ['مش عارف أطلّع رقم الفيديو من الرابط ده.', 'Could not read the video id from this link.'],
    nopage: ['صفحة يوتيوب مجابتش حاجة — جرّب تاني.', 'The YouTube page returned nothing — try again.'],
    nobytes: ['محتاج بايتات الريل من الإضافة الأول (أو ملف محفوظ عندك).', 'The reel bytes are needed first (extension or a saved file).'],
    noaudio: ['الريل ده مفيهوش مسار صوت أقدر أفكّه.', 'This reel has no audio track I can decode.'],
    'bad-key': ['المفتاح مرفوض — اتأكد منه أو جرّب مزوّد تاني.', 'The key was rejected — check it or try another provider.'],
    empty: ['المزوّد رجّع نص فاضي — جرّب تاني.', 'The provider returned empty text — try again.'],
    fail: ['الطلب فشل — جرّب تاني بعد شوية.', 'The request failed — try again in a bit.']
  };

  function txReasonText(reason) {
    const r = TX_REASONS[reason];
    if (!r) return L('مش عارف أكمّل (' + (reason || '?') + ') — جرّب تاني.', 'Could not continue (' + (reason || '?') + ') — try again.');
    return L(r[0], r[1]);
  }

  /* ===== v206: جلب بايتات الفيديو من فيسبوك على طول — من غير إضافة ومن غير رفع يدوي =====
     فيسبوك بيرفض أي طلب من سيرفر مجهول (بيرجّعه لصفحة تسجيل دخول)، لكن صفحة الريل عن طريق قارئ jina
     بترجّع الـHTML وفيه browser_native_hd_url/sd_url. والرابط الموقّع بتاع fbcdn بيرجّع
     access-control-allow-origin: * وRange، فالمتصفح بيجيب البايتات مباشرة. (متحقق منه بـcurl.) */
  function fbMediaUrlFromHtml(html) {
    const grab = (key) => {
      const m = String(html || '').match(new RegExp('"' + key + '":"(.*?)"'));
      if (!m) return '';
      let v = m[1];
      try { v = JSON.parse('"' + v + '"'); } catch (e) { v = v.replace(/\\\//g, '/'); }
      return /^https?:\/\//i.test(v) ? v : '';
    };
    return grab('browser_native_hd_url') || grab('browser_native_sd_url') ||
      grab('playable_url_quality_hd') || grab('playable_url') || '';
  }

  async function txFbPageHtml(entry) {
    const res = await fetch('https://r.jina.ai/' + String(entry.url), {
      headers: { 'x-respond-with': 'html' },
      cache: 'no-store'
    });
    if (!res || !res.ok) return '';
    return await res.text();
  }

  /** بايتات الريل + الصوت المفكوك — كله في الذاكرة، مفيش تخزين */
  async function txFbAudio(entry) {
    const html = await txFbPageHtml(entry);
    if (!html) return { ok: false, reason: 'nopage' };
    const mediaUrl = fbMediaUrlFromHtml(html);
    if (!mediaUrl) return { ok: false, reason: 'nomedia' };
    let ab = null;
    try {
      const vr = await fetch(mediaUrl, { cache: 'no-store' });
      if (!vr || !vr.ok) return { ok: false, reason: 'bytesfail', status: vr && vr.status };
      ab = await vr.arrayBuffer();
    } catch (e) { return { ok: false, reason: 'bytesfail' }; }
    const bytes = ab ? ab.byteLength : 0;
    if (!bytes) return { ok: false, reason: 'bytesfail' };
    if (bytes > 120 * 1024 * 1024) return { ok: false, reason: 'toobig', bytes: bytes };
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return { ok: false, reason: 'noaudio', bytes: bytes };
    const ctx = new Ctx();
    let decoded = null;
    try { decoded = await new Promise((resolve, reject) => { ctx.decodeAudioData(ab.slice(0), resolve, reject); }); }
    catch (e) { decoded = null; }
    try { if (ctx.close) ctx.close(); } catch (e) { /* تجاهل */ }
    ab = null;
    if (!decoded) return { ok: false, reason: 'noaudio', bytes: bytes };
    return { ok: true, bytes: bytes, seconds: Math.round(decoded.duration || 0), wav: audioBufferToWav(decoded, TX_WAV_MAX_SEC) };
  }

  /** v201: من غير إضافة ومفيش بايتات — بنطلّع المتاح من صفحة الريل (عنوان/وصف/كابشن) */
  async function txPageText(entry) {
    const bits = [];
    const localDesc = String((entry && (entry.desc || entry.description || entry.comment)) || '').trim();
    try {
      const res = await fetch('https://r.jina.ai/' + String(entry.url), {
        headers: { 'x-respond-with': 'html' },
        cache: 'no-store'
      });
      if (res && res.ok) {
        const html = await res.text();
        const pick = (re) => { const m = html.match(re); return m ? unescapeXml(m[1]).replace(/\s+/g, ' ').trim() : ''; };
        const title = pick(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i);
        const desc = pick(/<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i) || pick(/"description"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        if (title && title !== String(entry.title || '').trim()) bits.push(L('العنوان من الصفحة: ', 'Title from the page: ') + title);
        if (desc) bits.push(L('الوصف من الصفحة: ', 'Description from the page: ') + desc);
      }
    } catch (e) { /* تجاهل — بنكمل بالمتاح */ }
    if (!bits.length && localDesc) bits.push(L('الوصف المحفوظ عندك: ', 'Your saved description: ') + localDesc);
    return bits.length ? { ok: true, text: bits.join('\n') } : { ok: false };
  }

  /* ===== v202: ارفع فيديو من جهازك — فك الصوت في المتصفح وتفريغه، والملف بيتقرا في الذاكرة وخلاص ===== */
  const TX_UPLOAD_MAX = 100 * 1024 * 1024;
  const TX_UPLOAD_EXT = ['mp4', 'webm', 'mkv', 'mov', 'm4a', 'mp3', 'aac', 'ogg', 'wav'];

  function txFileExt(name) {
    const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  /** فحص الملف قبل أي قراءة — رسائل عربية واضحة */
  function txFileCheck(file) {
    if (!file) return { ok: false, msg: L('مفيش ملف.', 'No file.') };
    const ext = txFileExt(file.name);
    if (TX_UPLOAD_EXT.indexOf(ext) === -1) {
      return { ok: false, msg: L('الامتداد ده مش مدعوم — استخدم mp4 أو webm أو mkv أو mov أو m4a أو mp3.', 'That file type is not supported — use mp4, webm, mkv, mov, m4a or mp3.') };
    }
    if (Number(file.size) > TX_UPLOAD_MAX) {
      return { ok: false, msg: L('الملف أكبر من 100MB (' + Math.round(Number(file.size) / (1024 * 1024)) + 'MB) — قصّه أو استخدم ريل أقصر، عشان المتصفح بيفك الصوت في الذاكرة.', 'The file is over 100MB (' + Math.round(Number(file.size) / (1024 * 1024)) + 'MB) — trim it or use a shorter reel, since the browser decodes the audio in memory.') };
    }
    if (!Number(file.size)) return { ok: false, msg: L('الملف فاضي.', 'The file is empty.') };
    return { ok: true };
  }

  /** فك الصوت من الملف → WAV مونو 16kHz (من غير أي رفع لأي مكان) */
  async function txAudioFromFile(file) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return { ok: false, reason: 'noaudio' };
    let ab = null;
    try { ab = await file.arrayBuffer(); } catch (e) { return { ok: false, reason: 'readfail' }; }
    const ctx = new Ctx();
    let decoded = null;
    try { decoded = await new Promise((resolve, reject) => { ctx.decodeAudioData(ab.slice(0), resolve, reject); }); }
    catch (e) { decoded = null; }
    try { if (ctx.close) ctx.close(); } catch (e) { /* تجاهل */ }
    ab = null;
    if (!decoded) return { ok: false, reason: 'noaudio' };
    const wav = audioBufferToWav(decoded, TX_WAV_MAX_SEC);
    return { ok: true, wav: wav };
  }

  async function txUploadFile(file) {
    const check = txFileCheck(file);
    if (!check.ok) { txStatus(check.msg, 'warn'); return { ok: false, reason: 'file' }; }
    const cfg = txCfg();
    if (!cfg.key) {
      txChip(true);
      txStatus(L('محتاج مفتاح للتفريغ — حطه في صف المفتاح فوق، ولو محتاج مفتاح Groq اضغط «أنشئ مفتاح».', 'A key is needed to transcribe — add it in the key row above; use "Create key" if you need a Groq one.'), 'warn');
      if (els.txKey && els.txKey.focus) { try { els.txKey.focus(); } catch (e) { /* تجاهل */ } }
      return { ok: false, reason: 'nokey' };
    }
    txStatus(L('بفك صوت الملف في المتصفح… (' + Math.round(Number(file.size) / (1024 * 1024) * 10) / 10 + 'MB)', 'Decoding the audio in the browser… (' + Math.round(Number(file.size) / (1024 * 1024) * 10) / 10 + 'MB)'));
    const audio = await txAudioFromFile(file);
    if (!audio.ok) {
      txStatus(L('مقدرتش أفك صوت الملف ده — جرّب mp4 أو m4a أو mp3.', 'Could not decode the audio in this file — try mp4, m4a or mp3.'), 'bad');
      return { ok: false, reason: audio.reason };
    }
    txStatus(L('بفرّغ الصوت… (بيتبعت للمزوّد اللي مفتاحه عندك بس)', 'Transcribing… (sent only to your own provider)'));
    const got = await aiTranscribe(cfg, audio.wav);
    if (!got.ok) { txStatus(txReasonText(got.reason), 'bad'); return { ok: false, reason: got.reason }; }
    txSetText(got.text);
    txStatus(L('النص اتفّرغ من الملف — عدّله وبعدها «حطّه في الملاحظات». الملف نفسه مش متخزّن في أي مكان.', 'Transcribed from the file — edit it, then "put it in the notes". The file itself is not stored anywhere.'), 'ok');
    return { ok: true, text: got.text };
  }

  function txWireUpload() {
    if (els.txPick && els.txFile) {
      els.txPick.addEventListener('click', () => { els.txFile.click(); });
      els.txFile.addEventListener('change', () => {
        const f = els.txFile.files && els.txFile.files[0];
        if (f) void txUploadFile(f);
        try { els.txFile.value = ''; } catch (e) { /* تجاهل */ }
      });
    }
    const drop = els.txDrop || document.getElementById('txDrop');
    if (!drop) return;
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    drop.addEventListener('dragover', (ev) => { stop(ev); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', (ev) => { stop(ev); drop.classList.remove('is-over'); });
    drop.addEventListener('drop', (ev) => {
      stop(ev);
      drop.classList.remove('is-over');
      const dt = ev.dataTransfer;
      const f = dt && dt.files && dt.files[0];
      if (f) void txUploadFile(f);
    });
  }

  async function txExtract() {
    const entry = findEntry(route.id);
    if (!entry) return;
    const src = sourceInfo(entry).key;
    txStatus(L('بجرّب…', 'Working…'));
    if (src === 'youtube') {
      const got = await txYoutubeCaptions(entry);
      if (got.ok) {
        txSetText(got.text);
        txStatus(L('النص اتستخرج من ترجمة يوتيوب' + (got.lang ? ' (' + got.lang + ')' : '') + ' — عدّله وبعدها «حطّه في الملاحظات». مفيش حفظ تلقائي.', 'Extracted from YouTube captions' + (got.lang ? ' (' + got.lang + ')' : '') + ' — edit it, then "put it in the notes". Nothing auto-saves.'), 'ok');
        return;
      }
      txStatus(txReasonText(got.reason), 'warn');
      txKeyBox(true);
      return;
    }
    const cfg = txCfg();
    // ١) بايتات الريل من فيسبوك (مفيش إضافة ومفيش رفع يدوي)
    txStatus(L('بجيب الفيديو من فيسبوك…', 'Fetching the video from Facebook…'));
    const media = await txFbAudio(entry);
    if (media.ok) {
      if (!cfg.key) {
        txChip(true);
        txStatus(L('وصل الفيديو (' + Math.round(media.bytes / 1024 / 1024 * 10) / 10 + 'MB · ' + media.seconds + 'ث) — محتاج مفتاح للتفريغ في صف المفتاح فوق.', 'Video fetched (' + Math.round(media.bytes / 1024 / 1024 * 10) / 10 + 'MB · ' + media.seconds + 's) — a key is needed to transcribe, in the key row above.'), 'warn');
        return;
      }
      txStatus(L('بفرّغ الصوت… (الريل الطويل بياخد شوية)', 'Transcribing… (long reels take a moment)'));
      const got = await aiTranscribe(cfg, media.wav);
      if (got.ok) {
        txSetText(got.text);
        txStatus(L('النص اتفّرغ من فيديو فيسبوك (' + Math.round(media.bytes / 1024 / 1024 * 10) / 10 + 'MB · ' + media.seconds + 'ث) — عدّله وبعدها «حطّه في الملاحظات».', 'Transcribed from the Facebook video (' + Math.round(media.bytes / 1024 / 1024 * 10) / 10 + 'MB · ' + media.seconds + 's) — edit it, then "put it in the notes".'), 'ok');
        return;
      }
      txStatus(txReasonText(got.reason), 'bad');
      return;
    }
    // ٢) فيسبوك مردّش رابط فيديو (ريل قديم/محتاج جلسة) — المتاح من الصفحة
    txStatus(L('فيسبوك مردّش رابط الفيديو (' + (media.reason || '') + ') — بجيب المتاح من الصفحة…', 'Facebook did not return a video link (' + (media.reason || '') + ') — taking what the page has…'));
    const partial = await txPageText(entry);
    if (partial.ok) {
      txSetText(partial.text);
      txStatus(L('ده اللي متاح من غير جلب الفيديو: عنوان ووصف الريل. النص الكامل (تفريغ الصوت) محتاج جلب الفيديو من السيرفر.', 'This is what is available without fetching the video: the reel title and description. The full text (audio transcript) needs the video fetched by the server.'), 'ok');
      return;
    }
    txStatus(L('مقدرتش أجيب الفيديو ولا وصفه — فيسبوك ممكن يكون بيطلب تسجيل دخول للريل ده. جرّب «ارفع فيديو» كخطة بديلة.', 'Could not fetch the video or its description — Facebook may be asking for a login for this reel. Try "Upload video" as a fallback.'), 'warn');
    return;
  }

  async function txSummarizeNow() {
    const text = txGetText().trim();
    if (!text) { txStatus(L('مفيش نص ألخّصه — استخرج النص الأول.', 'Nothing to summarize — extract the text first.'), 'warn'); return; }
    const cfg = txCfg();
    if (!cfg.key) {
      txKeyBox(true);
      txSyncKeyBox();
      txStatus(L('محتاج مفتاح للتلخيص — حطه تحت ودوس «اختبر المفتاح».', 'Summarizing needs a key — add it below and press "Test key".'), 'warn');
      return;
    }
    txStatus(L('بلخّص…', 'Summarizing…'));
    const got = await aiSummarize(cfg, text);
    if (!got.ok) { txStatus(txReasonText(got.reason), 'bad'); return; }
    const box = L('— ملخص —', '— summary —');
    txSetText(text + '\n\n' + box + '\n' + got.text);
    txStatus(L('الملخص اتحط تحت النص — راجعه وعدّله زي ما تحب.', 'The summary is under the text — review and edit it.'), 'ok');
  }

  async function txTestKeyNow() {
    const cfg = txReadKey();
    if (!cfg.key) { txKeyOut(L('اكتب المفتاح الأول.', 'Type the key first.'), 'bad'); return; }
    txKeyOut(L('بجرّب المفتاح نداء حقيقي…', 'Testing the key with a real call…'));
    const res = await aiTestKey(cfg.provider, cfg.key, cfg.model);
    if (!res.ok) { txKeyOut(L('المفتاح مرفوض أو الشبكة واقفة — اتأكد منه.', 'The key was rejected or the network failed — check it.'), 'bad'); return; }
    txCfgSave({ provider: cfg.provider, key: cfg.key, model: res.model || cfg.model });
    const c = txCfg();
    txChip(false);
    txKeyOut(L('المفتاح شغال ✓ — ' + res.models + ' موديل متاح، والمستخدم: ' + c.model, 'Key works ✓ — ' + res.models + ' models available, using: ' + c.model), 'ok');
    txStatus(L('المفتاح جاهز — دوس «استخرج النص» تاني.', 'Key ready — press "Extract text" again.'), 'ok');
  }

  async function txCopyText() {
    const text = txGetText();
    if (!text.trim()) { txStatus(L('مفيش نص تنسخه.', 'Nothing to copy.'), 'warn'); return; }
    const ok = await copyText(text);
    txStatus(ok ? L('اتنسخ ✓', 'Copied ✓') : L('النسخ مش متاح في المتصفح ده.', 'Copy is not available in this browser.'), ok ? 'ok' : 'warn');
  }

  function txToNotes() {
    const text = txGetText().trim();
    if (!text) { txStatus(L('مفيش نص تحطه في الملاحظات.', 'Nothing to put in the notes.'), 'warn'); return; }
    openCommentModal(null, text);
    txStatus(L('النص اتحط في نافذة الملاحظة — عدّله واضغط حفظ (أول ' + CMT_MAX + ' حرف).', 'The text is in the note window — edit it and press save (first ' + CMT_MAX + ' characters).'), 'ok');
  }

  function txWire() {
    if (els.txExtract) els.txExtract.addEventListener('click', () => { void txExtract(); });
    if (els.txSummarize) els.txSummarize.addEventListener('click', () => { void txSummarizeNow(); });
    if (els.txKeyTest) els.txKeyTest.addEventListener('click', () => { void txTestKeyNow(); });
    if (els.txProvider) els.txProvider.addEventListener('change', () => { txSyncKeyLink(); });
    txWireUpload();
    const sp = document.getElementById('swipePrev');
    if (sp) sp.addEventListener('click', () => stepWatch(-1));
    const sn = document.getElementById('swipeNext');
    if (sn) sn.addEventListener('click', () => stepWatch(1));
    if (els.txCopy) els.txCopy.addEventListener('click', () => { void txCopyText(); });
    if (els.txToNote) els.txToNote.addEventListener('click', () => { txToNotes(); });
    txSyncKeyBox();
  }

  /* ===== v212: ملاحظات بتوقيت ===== */
  function fmtClock(sec) {
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  }

  function watchClock() {
    const v = nativeVideo();
    if (!v || !v.currentTime) return 0;
    return Math.round(Number(v.currentTime) || 0);
  }

  function seekWatch(sec) {
    const v = nativeVideo();
    if (!v) { toast(L('الريل ده مش بيتشغّل في مشغلنا — التوقيت مش متاح.', 'This reel is not playing in our own player — seeking is unavailable.'), 'warn', 4000); return false; }
    try { v.currentTime = Math.max(0, Number(sec) || 0); if (v.paused) v.play().catch(() => {}); return true; }
    catch (e) { return false; }
  }

  /* ===== نافذة كتابة/تعديل التعليق ===== */
  const CMT_MAX = 500;

  async function openCommentModal(comment, preset) {
    const entry = findEntry(route.id);
    if (!entry) return;
    if (!swalOn()) return;
    const editing = !!(comment && comment.id);
    const rtl = (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl';
    const name0 = (state.prefs && state.prefs.commentAuthor) || me();
    const value = editing ? String(comment.text || '') : String(preset || '').slice(0, CMT_MAX);
    const author0 = editing ? String(comment.author || name0) : name0;

    const res = await Swal.fire(swalOpts({
      title: editing ? L('عدّل التعليق', 'Edit the comment') : L('اكتب تعليق', 'Write a comment'),
      html: '<div class="cmt-modal">' +
        '<label class="cmt-field"><span>' + L('اسمك', 'Your name') + '</span>' +
        '<input id="cmtName" type="text" maxlength="40" autocomplete="off" value="' + esc(author0) + '"></label>' +
        '<label class="cmt-field"><span>' + L('التعليق', 'Comment') + '</span>' +
        '<textarea id="cmtText" rows="4" maxlength="' + CMT_MAX + '" placeholder="' + L('اكتب تعليق…', 'Write a comment…') + '">' + esc(value) + '</textarea></label>' +
        '<div class="cmt-foot"><span id="cmtLen">' + value.length + '/' + CMT_MAX + '</span><span class="cmt-hint">' + L('Ctrl+Enter للحفظ', 'Ctrl+Enter to save') + '</span></div>' +
        '</div>',
      showCancelButton: true,
      confirmButtonText: editing ? L('احفظ', 'Save') : L('ضيف', 'Add'),
      cancelButtonText: L('إلغاء', 'Cancel'),
      focusCancel: false,
      customClass: Object.assign(swalOpts().customClass, { confirmButton: 'fra-swal-btn fra-swal-ok', popup: 'fra-swal fra-swal-cmt' }),
      didOpen: (pop) => {
        pop.setAttribute('dir', rtl ? 'rtl' : 'ltr');
        const ta = pop.querySelector('#cmtText');
        const nm = pop.querySelector('#cmtName');
        const len = pop.querySelector('#cmtLen');
        const sync = () => { if (len && ta) len.textContent = ta.value.length + '/' + CMT_MAX; };
        if (ta) {
          ta.addEventListener('input', sync);
          ta.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); Swal.clickConfirm(); }
          });
          sync();
          setTimeout(() => { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }, 40);
        }
        if (nm) nm.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); Swal.clickConfirm(); } });
      },
      preConfirm: () => {
        const pop = Swal.getPopup();
        const ta = pop.querySelector('#cmtText');
        const nm = pop.querySelector('#cmtName');
        const text = String(ta && ta.value || '').trim();
        if (!text) { Swal.showValidationMessage(L('اكتب التعليق الأول.', 'Write the comment first.')); return false; }
        return { text: text, author: String(nm && nm.value || '').trim() || me() };
      }
    }));

    if (!res.isConfirmed || !res.value) return;
    const out = res.value;
    if (out.author && out.author !== me()) state.prefs.commentAuthor = out.author;

    if (editing) {
      const target = (entry.comments || []).find((x) => x && x.id === comment.id);
      if (!target) return;
      const before = { text: target.text, author: target.author };
      target.text = out.text;
      target.author = out.author;
      save();
      renderWatch(entry);
      toastUndo(L('اتحدّث التعليق.', 'Comment updated.'), () => {
        target.text = before.text;
        target.author = before.author;
        save();
        renderWatch(entry);
      });
      return;
    }

    F.addComment(entry, out.text, undefined, out.author);
    const at = watchClock();
    if (at > 0) {
      const just = (entry.comments || []).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
      if (just && just.text === out.text) just.t = at;
    }
    save();
    renderWatch(entry);
    toastUndo(L('اتضاف التعليق.', 'Comment added.'), () => {
      const made = (entry.comments || []).find((x) => x && x.text === out.text && x.author === out.author);
      if (!made) return;
      F.removeComment(entry, made.id);
      save();
      renderWatch(entry);
    });
  }

  /* ===== موارد الفيديو: لينكات + أكواد ===== */
  function resOf(entry) { if (!Array.isArray(entry.resources)) entry.resources = []; return entry.resources; }
  function resId() { return 'r_' + Math.random().toString(36).slice(2, 9); }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function faviconFor(domain) { return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain || 'example.com') + '&sz=64'; }
  function ytThumb(id) { return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }

  const HL_KW = {
    js: 'const let var function return if else for while do class new async await import from export default try catch throw typeof instanceof of in null true false undefined this super extends yield delete void',
    ts: 'const let var function return if else for while class new async await import from export default try catch throw typeof interface type enum implements readonly private public extends',
    py: 'def class return if elif else for while import from as with try except finally lambda None True False and or not in is pass raise yield global nonlocal assert del',
    html: 'div span section article header footer nav main aside a p ul ol li img svg path button input form label table tr td th thead tbody script style link meta',
    css: 'display position color background border margin padding flex grid gap width height font transform transition animation content',
    sql: 'select from where join left right inner outer group by order having limit insert update delete into values create table alter drop index on as and or not null',
    bash: 'if then else fi for do done while case esac function echo cd export local return sudo npm node git'
  };
  const HL_ALIAS = { javascript: 'js', jsx: 'js', tsx: 'ts', typescript: 'ts', python: 'py', sh: 'bash', shell: 'bash', zsh: 'bash', json: 'js', xml: 'html' };

  function hlCode(code, lang) {
    const raw = String(code || '');
    const key = HL_ALIAS[(lang || '').toLowerCase()] || (lang || '').toLowerCase();
    const words = HL_KW[key] ? new Set(HL_KW[key].split(' ')) : null;
    const re = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(raw)) !== null) {
      out += esc(raw.slice(last, m.index));
      if (m[1]) out += '<span class="tk-c">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="tk-n">' + esc(m[3]) + '</span>';
      else out += (words && words.has(m[4])) ? '<span class="tk-k">' + esc(m[4]) + '</span>' : esc(m[4]);
      last = m.index + m[0].length;
      if (re.lastIndex === m.index) re.lastIndex += 1;
    }
    return out + esc(raw.slice(last));
  }

  let resFormMode = 'link';
  let resEditId = null;

  function resOpen() { return !(state.prefs && state.prefs.resClosed); }

  function setResOpen(open) {
    if (!state.prefs) state.prefs = {};
    state.prefs.resClosed = !open;
    save();
    if (els.resList) els.resList.hidden = !open;
    if (els.resToggle) {
      els.resToggle.setAttribute('aria-expanded', String(open));
      els.resToggle.textContent = open ? L('اطوي', 'Collapse') : L('وسّع', 'Expand');
    }
  }

  function resCard(r) {
    const card = document.createElement('div');
    card.className = 'res-card' + (r.kind === 'code' ? ' res-code' : '');
    card.dataset.res = r.id;
    if (r.kind === 'code') {
      const lines = String(r.code || '').split('\n');
      const long = lines.length > 10;
      card.innerHTML =
        '<div class="res-code-head">' +
          '<span class="res-lang">' + esc((r.lang || 'code').toUpperCase()) + '</span>' +
          '<span class="res-code-title">' + esc(r.title || '') + '</span>' +
          '<div class="res-acts">' +
            '<button type="button" class="res-mini" data-res-copy="1">' + L('نسخ', 'Copy') + '</button>' +
            (long ? '<button type="button" class="res-mini" data-res-more="1">' + L('وسّع', 'Expand') + '</button>' : '') +
            '<button type="button" class="res-mini" data-res-edit="1">' + L('تعديل', 'Edit') + '</button>' +
            '<button type="button" class="res-mini danger" data-res-del="1">' + L('حذف', 'Delete') + '</button>' +
          '</div>' +
        '</div>' +
        '<pre class="res-pre' + (long ? ' is-clamped' : '') + '"><code>' + hlCode(r.code, r.lang) + '</code></pre>';
      return card;
    }
    const title = r.title || r.domain || r.url;
    card.innerHTML =
      '<a class="res-thumb" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' +
        (r.image ? '<img src="' + esc(r.image) + '" alt="" loading="lazy">' : '<span class="res-thumb-ph">' + ICON_FILM + '</span>') +
      '</a>' +
      '<div class="res-body">' +
        '<a class="res-title" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(title) + '</a>' +
        '<div class="res-meta">' +
          '<img class="res-fav" src="' + esc(r.favicon || faviconFor(r.domain)) + '" alt="" loading="lazy" width="16" height="16">' +
          '<span>' + esc(r.domain || '') + '</span>' +
          (r.source === 'youtube' ? '<span class="res-badge">YouTube</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="res-acts">' +
        (r.snapshot ? '<button type="button" class="res-mini" data-res-read="1">' + L('اقرأ', 'Read') + '</button>' : '') +
        '<button type="button" class="res-mini" data-res-snap="1" title="' + L('حفظ نسخة للقراءة أوفلاين', 'Save a copy for offline reading') + '">' + (r.snapshot ? '↻' : '⤓') + '</button>' +
        '<button type="button" class="res-mini" data-res-edit="1">' + L('تعديل', 'Edit') + '</button>' +
        '<button type="button" class="res-mini danger" data-res-del="1">' + L('حذف', 'Delete') + '</button>' +
      '</div>';
    return card;
  }

  function renderResources(entry) {
    if (!els.resList || !els.resBlock) return;
    const list = resOf(entry);
    els.resBlock.hidden = false;
    if (els.resCount) els.resCount.textContent = list.length ? String(list.length) : '';
    els.resList.innerHTML = '';
    if (!list.length) {
      const p = document.createElement('p');
      p.className = 'res-empty';
      p.textContent = L('لسه مفيش موارد — ضيف لينك أو كود يفضل مع الفيديو.', 'No resources yet — add a link or a code snippet to keep with this video.');
      els.resList.appendChild(p);
    } else {
      list.forEach((r) => els.resList.appendChild(resCard(r)));
    }
    els.resList.hidden = !resOpen();
    if (els.resToggle) {
      els.resToggle.setAttribute('aria-expanded', String(resOpen()));
      els.resToggle.textContent = resOpen() ? L('اطوي', 'Collapse') : L('وسّع', 'Expand');
    }
    if (I18.localize) I18.localize(els.resBlock);
  }

  function openResForm(mode, res) {
    resFormMode = mode;
    resEditId = res ? res.id : null;
    if (!els.resForm) return;
    els.resForm.hidden = false;
    els.resUrlRow.hidden = mode !== 'link';
    els.resCodeRow.hidden = mode !== 'code';
    els.resTitleIn.value = res ? (res.title || '') : '';
    els.resUrl.value = res && mode === 'link' ? res.url : '';
    els.resLang.value = res && mode === 'code' ? (res.lang || '') : '';
    els.resCode.value = res && mode === 'code' ? (res.code || '') : '';
    els.resHint.textContent = '';
    if (els.resList) els.resList.hidden = false;
    setTimeout(() => { (mode === 'link' ? els.resUrl : els.resCode).focus(); }, 60);
  }

  function closeResForm() {
    if (!els.resForm) return;
    els.resForm.hidden = true;
    resEditId = null;
    els.resHint.textContent = '';
  }

  async function saveResForm() {
    const entry = findEntry(route.id);
    if (!entry) return;
    const list = resOf(entry);
    const title = (els.resTitleIn.value || '').trim();
    if (resFormMode === 'link') {
      const raw = (els.resUrl.value || '').trim();
      if (!raw) { els.resHint.textContent = L('الصق رابط الأول.', 'Paste a link first.'); return; }
      const n = F.normalizeUrl(raw);
      if (!n.ok) { els.resHint.textContent = L('الرابط ده مش صالح.', 'That link is not valid.'); return; }
      if (F.normalizeUrl(entry.url).url === n.url) { els.resHint.textContent = L('ده نفس رابط الفيديو — مش هيتضاف كموارد.', 'That is this video\'s own link — it is not added as a resource.'); return; }
      if (resEditId) {
        const cur = list.find((x) => x.id === resEditId);
        if (!cur) return;
        cur.url = n.url; cur.domain = hostOf(n.url); cur.title = title || cur.title;
        if (n.isYouTube) { cur.image = ytThumb(n.id); cur.source = 'youtube'; cur.favicon = faviconFor('youtube.com'); }
        save(); renderResources(entry); closeResForm();
        toast(L('اتحدّث الرابط.', 'Link updated.'), 'ok');
        return;
      }
      if (list.some((x) => x.kind === 'link' && x.url === n.url)) { els.resHint.textContent = L('الرابط ده موجود بالفعل.', 'That link is already here.'); return; }
      const base = { id: resId(), kind: 'link', url: n.url, domain: hostOf(n.url), title: title, favicon: faviconFor(hostOf(n.url)), at: Date.now() };
      if (n.isYouTube) { base.image = ytThumb(n.id); base.source = 'youtube'; base.favicon = faviconFor('youtube.com'); base.title = title || L('فيديو يوتيوب', 'YouTube video'); }
      list.unshift(base);
      save(); renderResources(entry); closeResForm();
      toast(L('اتضاف الرابط.', 'Link added.'), 'ok');
      if (!n.isYouTube) enrichRes(entry, base.id, n.url);
      return;
    }
    const code = els.resCode.value || '';
    if (!code.trim()) { els.resHint.textContent = L('الصق الكود الأول.', 'Paste the code first.'); return; }
    const lang = (els.resLang.value || '').trim();
    if (resEditId) {
      const cur = list.find((x) => x.id === resEditId);
      if (!cur) return;
      cur.code = code; cur.lang = lang; cur.title = title;
      save(); renderResources(entry); closeResForm();
      toast(L('اتحدّث الكود.', 'Snippet updated.'), 'ok');
      return;
    }
    list.unshift({ id: resId(), kind: 'code', code, lang, title, at: Date.now() });
    save(); renderResources(entry); closeResForm();
    toast(L('اتضاف الكود.', 'Snippet added.'), 'ok');
  }

  // بنحاول نجيب صورة/عنوان الصفحة — لو الموقع مانع، بنسيب الكارت البسيط
  async function enrichRes(entry, id, url) {
    // 1) يوتيوب: صورة وعنوان من oEmbed
    const n = F.normalizeUrl(url);
    if (n.isYouTube) {
      try {
        const y = await fetchYouTubeMeta(n.url);
        const cur = resOf(entry).find((x) => x.id === id);
        if (cur) {
          if (y.image) cur.image = y.image;
          if (!cur.title && y.title) cur.title = y.title.slice(0, 120);
          save();
          if (route.id === entry.id) renderResources(entry);
        }
        return;
      } catch (e) { /* نكمل */ }
    }
    // 2) صفحات عادية: microlink (بيدي og:image و title)
    try {
      const meta = await fetchMetaMicrolink(url);
      const cur = resOf(entry).find((x) => x.id === id);
      if (cur && (meta.image || meta.title)) {
        if (meta.image) cur.image = meta.image;
        if (!cur.title && meta.title) cur.title = meta.title.slice(0, 120);
        save();
        if (route.id === entry.id) renderResources(entry);
        return;
      }
    } catch (e) { /* 3) محاولة مباشرة */ }
    let html = '';
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(url, { signal: ctrl.signal, credentials: 'omit' });
      clearTimeout(t);
      if (res && res.ok) html = (await res.text()).slice(0, 200000);
    } catch (e) { html = ''; }
    if (!html) return;
    const pick = (re) => { const m = html.match(re); return m ? m[1].trim() : ''; };
    const ogImg = pick(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || pick(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    const ogTitle = pick(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) || pick(/<title[^>]*>([^<]+)<\/title>/i);
    const cur = resOf(entry).find((x) => x.id === id);
    if (!cur) return;
    if (ogImg) { try { cur.image = new URL(ogImg, url).href; } catch (e) { cur.image = ogImg; } }
    if (!cur.title && ogTitle) cur.title = ogTitle.slice(0, 120);
    save();
    if (route.id === entry.id) renderResources(entry);
  }

  function resDelete(entry, id) {
    const list = resOf(entry);
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const backup = list[idx];
    list.splice(idx, 1);
    save(); renderResources(entry);
    toastUndo(L('اتحذف المورد.', 'Resource deleted.'), () => {
      resOf(entry).splice(Math.min(idx, resOf(entry).length), 0, backup);
      save(); renderResources(entry);
      toast(L('رجّعت المورد.', 'Resource restored.'), 'ok', 2200);
    });
  }

  function bindResources() {
    if (!els.resBlock) return;
    if (els.resAddLink) els.resAddLink.addEventListener('click', () => openResForm('link'));
    if (els.resAddCode) els.resAddCode.addEventListener('click', () => openResForm('code'));
    if (els.resToggle) els.resToggle.addEventListener('click', () => setResOpen(!resOpen()));
    if (els.resSave) els.resSave.addEventListener('click', saveResForm);
    if (els.resCancel) els.resCancel.addEventListener('click', closeResForm);
    if (els.resList) els.resList.addEventListener('click', (ev) => {
      const card = ev.target.closest('[data-res]');
      if (!card) return;
      const entry = findEntry(route.id);
      if (!entry) return;
      const id = card.dataset.res;
      const res = resOf(entry).find((x) => x.id === id);
      if (!res) return;
      if (ev.target.closest('[data-res-del]')) { resDelete(entry, id); return; }
      if (ev.target.closest('[data-res-edit]')) { openResForm(res.kind === 'code' ? 'code' : 'link', res); return; }
      if (ev.target.closest('[data-res-more]')) {
        const pre = card.querySelector('.res-pre');
        if (pre) {
          const clamped = pre.classList.toggle('is-clamped');
          const b = ev.target.closest('[data-res-more]');
          b.textContent = clamped ? L('وسّع', 'Expand') : L('اطوي', 'Collapse');
        }
        return;
      }
      if (ev.target.closest('[data-res-snap]')) { void saveResourceSnapshot(entry, res); return; }
      if (ev.target.closest('[data-res-read]')) { void readResourceSnapshot(entry, res); return; }
      if (ev.target.closest('[data-res-copy]')) {
        copyText(res.code || '').then((ok) => toast(ok ? L('اتنسخ الكود.', 'Snippet copied.') : L('المتصفح منع النسخ — حدد الكود وانسخه.', 'The browser blocked copying — select and copy manually.'), ok ? 'ok' : 'warn'));
        return;
      }
    });
  }

  /** نسخة نصية من صفحة المورد تتقرا أوفلاين (v84) */
  async function saveResourceSnapshot(entry, r) {
    if (!r || !r.url) return;
    const t = toast(L('بحفظ نسخة…', 'Saving a copy…'), 'ok', 20000);
    try {
      const res = await fetchWithTimeout('https://r.jina.ai/' + r.url, {}, 30000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = (await res.text() || '').trim();
      if (!text) throw new Error(L('الصفحة رجعت فاضية.', 'The page came back empty.'));
      const cut = text.slice(0, 400000);
      await idb.set(SNAP_STORE, entry.id + ':' + r.id, { text: cut, at: Date.now(), url: r.url, title: r.title || '' });
      r.snapshot = { at: Date.now(), chars: cut.length };
      entry.updatedAt = new Date().toISOString();
      save();
      renderResources(entry);
      t.close();
      toast(L('اتحفظت نسخة للقراءة أوفلاين (' + Math.round(cut.length / 1024) + ' ك.ب).', 'Offline copy saved (' + Math.round(cut.length / 1024) + ' KB).'), 'ok', 4500);
    } catch (e) {
      t.close();
      toast(L('مقدرتش أحفظ نسخة: ', 'Could not save a copy: ') + ((e && e.message) || e), 'warn', 6000);
    }
  }

  async function readResourceSnapshot(entry, r) {
    const rec = await idb.get(SNAP_STORE, entry.id + ':' + r.id);
    if (!rec || !rec.text) { toast(L('مفيش نسخة محفوظة للمورد ده.', 'No saved copy for this resource.'), 'warn'); return; }
    openReader(r.title || r.domain || r.url, rec.text, L('نسخة محفوظة ' + F.formatDate(new Date(rec.at).toISOString()) + ' · ' + Math.round(rec.text.length / 1024) + ' ك.ب', 'Saved ' + F.formatDate(new Date(rec.at).toISOString()) + ' · ' + Math.round(rec.text.length / 1024) + ' KB'));
  }

  /* ===== v131: مشغل كامل للريل عبر الإضافة (blob + <video controls>) ===== */
  let extDead = false;
  function fraExtPresent() {
    return document.documentElement.getAttribute('data-fra-ext') === '1' && !extDead;
  }

  /* v184: نسخة الإضافة اللي المتصفح شايفها — عشان نقول للمستخدم بالظبط إيه اللي ناقص */
  const EXT_REQUIRED = '183';
  function fbExtVersion() {
    try { return String(document.documentElement.getAttribute('data-fra-ext-version') || ''); } catch (e) { return ''; }
  }
  function fbExtOlder() {
    const v = fbExtVersion();
    if (!v) return false;
    const a = Number(String(v).split('.')[0]) || 0;
    return a < Number(EXT_REQUIRED);
  }
  /* سبب آخر محاولة من الإضافة: no-fb-session | login-wall | no-media | error | none */
  let fbLastExt = { reason: '', version: '' };

  /* v183: الإضافة بجلسة فيسبوك بتاعته هي اللي تجيب رابط الميديا نفسه (فيديو + صوت + غلاف).
     الوسيط الخارجي (jina) بيفشل مع الريلز اللي محتاجة دخول، فالإضافة هي الطريق الأول. */
  function fbResolveViaExt(url) {
    return new Promise((resolve) => {
      if (!url || !fraExtPresent()) { resolve(null); return; }
      const reqId = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', onMsg);
        resolve(val);
      };
      const onMsg = (ev) => {
        const d = ev && ev.data;
        if (!d || d.type !== 'fra-resolve-media-ok' || d.reqId !== reqId) return;
        const data = d.data || {};
        fbLastExt = { reason: data.ok ? '' : String(data.reason || 'error'), version: String(data.extVersion || fbExtVersion() || '') };
        done(data.ok ? data : null);
      };
      window.addEventListener('message', onMsg);
      try { window.postMessage({ type: 'fra-resolve-media', url: url, reqId: reqId }, '*'); } catch (e) { fbLastExt = { reason: 'timeout', version: fbExtVersion() }; done(null); return; }
      setTimeout(() => { fbLastExt = { reason: 'timeout', version: fbExtVersion() }; done(null); }, 6000);
    });
  }

  /* ===== v187: مساعد الأرشيف المحلي (fb-helper) — لآخر الريلز اللي فيسبوك بيقفلها =====
     سيرفر صغير على 127.0.0.1:8787 بينزّل الريل بجلسة كروم صاحبه وبيقدّمه للأرشيف. */
  const FB_HELPER = 'http://127.0.0.1:8787';
  let fbHelperUp = null;

  function fbHelperFetch(path, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (e) {} }, ms) : 0;
    return fetch(FB_HELPER + path, { signal: ctl ? ctl.signal : undefined, cache: 'no-store' })
      .then((r) => (r && r.ok ? r.json() : null))
      .catch(() => null)
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  /* up = المساعد رد رد صح | down = المنفذ مقفول | unknown = في حاجة ردت بس مش مساعدنا */
  async function fbHelperHealth() {
    let raw = null;
    try {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (e) {} }, 2500) : 0;
      const res = await fetch(FB_HELPER + '/health', { signal: ctl ? ctl.signal : undefined, cache: 'no-store' });
      if (timer) clearTimeout(timer);
      if (!res) { fbHelperUp = false; return 'down'; }
      if (!res.ok) { fbHelperUp = false; return 'down'; }
      try { raw = await res.json(); } catch (e) { fbHelperUp = null; return 'unknown'; }
      if (!raw || raw.ok !== true) { fbHelperUp = null; return 'unknown'; }
    } catch (e) { fbHelperUp = false; return 'down'; }
    fbHelperUp = !!(raw && raw.ok);
    return fbHelperUp ? 'up' : 'unknown';
  }

  async function fbHelperResolve(url, id) {
    if (!url) return null;
    const j = await fbHelperFetch('/resolve?url=' + encodeURIComponent(url) + (id ? '&id=' + encodeURIComponent(id) : ''), 240000);
    if (j && j.ok && j.url) { fbHelperUp = true; return j; }
    if (j && !j.ok) fbHelperUp = true; // شغال بس رفض الريل
    return j;
  }

  /* بينزّل الريل من المساعد ويشغّله في مشغّلنا. بيرجّع true لو نجح. */
  async function playFbHelper(entry, token) {
    const info = F.normalizeUrl(entry && entry.url);
    const target = (info && info.url) || (entry && entry.url) || '';
    if (!target) return false;
    mediaPrep('<div class="media-prep" role="status" aria-live="polite">' +
      '<p class="media-prep-t">' + L('بنجهّز الريل من مساعد الأرشيف…', 'Preparing the reel from the local helper…') + '</p>' +
      '<div class="media-bar"><i></i></div>' +
      '<p class="media-prep-n">' + L('بينزّله بجلسة كروم على جهازك — أول مرة بس، بعدها من الكاش.', 'It downloads with your Chrome session on your machine — first time only, then cached.') + '</p></div>');
    const state0 = await fbHelperHealth();
    if (state0 === 'unknown') return false;      // في حاجة على المنفذ بس مش مساعدنا — منلمسهاش
    if (state0 === 'down') {
      fbPanel('helperfail', entry, { reason: 'not-running', copy: L('مساعد الأرشيف مش شغال — شغّله من فولدر fb-helper (دوبل كليك على start.bat) وسيب نافذته مفتوحة، وبعدها «جرّب تاني».', 'The local helper is not running — start it from the fb-helper folder (double-click start.bat), keep its window open, then retry.') });
      return true;
    }
    const got = await fbHelperResolve(target, entry && entry.id);
    if (token && token !== fbDirectToken) return true;
    if (!got || !got.ok || !got.url) {
      const why = got && got.reason ? String(got.reason) : 'not-running';
      const copy = why === 'private' ? L('الريل ده خاص — فيسبوك مش بيسمح بيه غير لصاحبه.', 'This reel is private — Facebook only shows it to its owner.')
        : why === 'login-required' ? L('فيسبوك طلب تسجيل دخول — افتح facebook.com في كروم وسجّل دخول وبعدها جرّب تاني.', 'Facebook asked for a login — sign in to facebook.com in Chrome and try again.')
        : why === 'region' ? L('الريل ده مقفول في بلدك.', 'This reel is region-restricted.')
        : why === 'unavailable' ? L('فيسبوك بيقول الريل مش متاح (اتشال أو اتقفل).', 'Facebook says the reel is unavailable (removed or disabled).')
        : why === 'unsupported' ? L('المساعد مش عارف ينزّل النوع ده من الروابط.', 'The helper cannot handle this kind of link.')
        : L('مساعد الأرشيف مش شغال — شغّله من فولدر fb-helper (start.bat) وجرّب تاني.', 'The local helper is not running — start it from the fb-helper folder (start.bat) and retry.');
      fbPanel('helperfail', entry, { reason: why, copy: copy });
      return true;
    }
    const key = (info && info.url) || String(entry.url || '');
    fbMediaCacheSet(key, got.url);
    fbStateSet(key, { path: 'helper', file: got.file || '', size: Number(got.size) || 0, exp: Date.now() + 30 * 24 * 3600 * 1000 }, true);
    fbDirectMount(entry, got.url, {
      fromHelper: true,
      onFallback: () => { mediaFallback(entry); },
      onError: () => { fbMediaCacheDrop(key); fbPanel('helperfail', entry, { reason: 'playback', copy: L('المساعد نزّل الملف بس المتصفح مش قادر يشغّله — جرّب تاني أو افتحه على فيسبوك.', 'The helper downloaded the file but the browser could not play it — retry or open on Facebook.') }); }
    });
    if (els.watchNote) {
      const mb = got.size ? (Math.round((Number(got.size) / (1024 * 1024)) * 10) / 10) + ' ميجا' : '';
      els.watchNote.textContent = L('بيتشغّل من مساعد الأرشيف على جهازك' + (mb ? ' — الملف ' + mb + ' ومحفوظ عندك' : '') + '.', 'Playing from the local helper' + (mb ? ' — ' + mb + ' saved on your disk' : '') + '.');
    }
    return true;
  }

  /* ===== v189: سيرفر الأرشيف (Render) — للريلز اللي فيسبوك بيقفلها، والتشغيل من رابط التخزين ===== */
  function serverCfg() {
    const p = state.prefs || {};
    return { url: String(p.helperUrl || '').replace(/\/+$/, ''), token: String(p.helperToken || '') };
  }

  async function serverFetch(path, ms) {
    const cfg = serverCfg();
    if (!cfg.url) return { ok: false, reason: 'not-configured' };
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (e) {} }, ms) : 0;
    try {
      const res = await fetch(cfg.url + path, {
        headers: cfg.token ? { 'x-helper-token': cfg.token } : {},
        signal: ctl ? ctl.signal : undefined,
        cache: 'no-store'
      });
      if (!res) return { ok: false, reason: 'netfail' };
      const j = await res.json().catch(() => null);
      return j && typeof j === 'object' ? j : { ok: false, reason: 'bad-answer' };
    } catch (e) {
      return { ok: false, reason: 'netfail' };
    } finally { if (timer) clearTimeout(timer); }
  }

  async function serverHealth() { return serverFetch('/health', 15000); }

  /* بينزّل الريل عن طريق السيرفر ويشغّله من رابطه — وبيفتكر إن الريل ده مساره السيرفر */
  async function playFbServer(entry) {
    const cfg = serverCfg();
    if (!cfg.url) { fbPanel('serverfail', entry, { reason: 'not-configured' }); return false; }
    const info = F.normalizeUrl(entry && entry.url);
    const target = (info && info.url) || (entry && entry.url) || '';
    mediaPrep('<div class="media-prep" role="status" aria-live="polite">' +
      '<p class="media-prep-t">' + L('بنجهّز الريل من سيرفر الأرشيف…', 'Preparing the reel on the archive server…') + '</p>' +
      '<div class="media-bar"><i></i></div>' +
      '<p class="media-prep-n">' + L('بينزّله مرة واحدة ويحفظه، بعدها بيتشغّل من التخزين على طول.', 'It downloads once and stores it, then it plays from storage.') + '</p></div>');
    const got = await serverFetch('/resolve?url=' + encodeURIComponent(target) + '&id=' + encodeURIComponent(entry && entry.id || ''), 260000);
    if (!got || !got.ok || !got.url) {
      fbPanel('serverfail', entry, { reason: (got && got.reason) || 'failed' });
      return true;
    }
    const key = (info && info.url) || String(entry.url || '');
    fbStateSet(key, { path: 'server', url: got.url, size: Number(got.size) || 0, exp: Date.now() + 365 * 24 * 3600 * 1000 }, true);
    fbDirectMount(entry, got.url, {
      onFallback: () => { mediaFallback(entry); },
      onError: () => { fbStateSet(key, { path: '', url: '' }, true); fbPanel('serverfail', entry, { reason: 'playback' }); }
    });
    if (els.watchNote) els.watchNote.textContent = L('بيتشغّل من سيرفر الأرشيف — الريل اتحفظ مرة واحدة وخلاص.', 'Playing from the archive server — downloaded once, stored for good.');
    return true;
  }

  /* v186: الإضافة بتنزّل البايتات بنفسها (صلاحياتها + كوكيز جلسة فيسبوك) وبعدين الصفحة
     بتعمل blob URL وتشغّله. مفيش CDN URL خام للصفحة، فمفيش CORS ولا referer ولا رابط منتهي. */
  const fbBlobCache = new Map();   // مفتاح الريل → { video, audio, at }

  function fbExtBytes(url, ms) {
    return new Promise((resolve) => {
      if (!url || !fraExtPresent()) { resolve({ ok: false, reason: 'no-ext' }); return; }
      const reqId = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      let settled = false;
      const finish = (v) => { if (settled) return; settled = true; window.removeEventListener('message', onMsg); resolve(v); };
      const onMsg = (ev) => {
        const d = ev && ev.data;
        if (!d || d.reqId !== reqId) return;
        if (d.type === 'fra-media-ready') finish({ ok: true, blobUrl: d.blobUrl, mime: d.mime, size: d.size, hasAudio: !!d.hasAudio });
        else if (d.type === 'fra-media-error') finish({ ok: false, reason: d.reason || 'error', message: d.message || '' });
      };
      window.addEventListener('message', onMsg);
      try { window.postMessage({ type: 'fra-media-request', url: url, reqId: reqId }, '*'); } catch (e) { finish({ ok: false, reason: 'bridge' }); return; }
      setTimeout(() => finish({ ok: false, reason: 'timeout' }), Number(ms) || 90000);
    });
  }

  /* v154: الإضافة ممكن تكون متسطّبة بس مش بترد (الكونتنت سكريبت مات بعد تحديث الإضافة،
     أو الإضافة اتشالت من غير ريفريش). بنسألها «إنت موجودة؟» قبل ما نستناها 45 ثانية. */
  const EXT_PING_MS = 1200;
  const EXT_FIRST_REPLY_MS = 5000;

  function extPing() {
    return new Promise((resolve) => {
      const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      let settled = false;
      const onMsg = (ev) => {
        const d = ev.data;
        if (!d || d.type !== 'fra-pong' || d.reqId !== id) return;
        settled = true;
        window.removeEventListener('message', onMsg);
        resolve(true);
      };
      window.addEventListener('message', onMsg);
      try { window.postMessage({ type: 'fra-ping', reqId: id }, '*'); } catch (e) { /* تجاهل */ }
      setTimeout(() => {
        if (settled) return;
        window.removeEventListener('message', onMsg);
        resolve(false);
      }, EXT_PING_MS);
    });
  }

  let mediaWait = null;
  function toolsToTop(on) {
    if (!els.stageTools) return;
    // مع مشغلنا الأصلي، شريط أدواتنا بيتنقل فوق عشان شريط التقديم بتاع كروم يبان تحت الفيديو
    els.stageTools.style.bottom = on ? 'auto' : '';
    els.stageTools.style.top = on ? '52px' : '';
  }

  function mediaPrep(html) {
    if (els.watchSkeleton) els.watchSkeleton.hidden = true;
    if (els.watchStage) els.watchStage.classList.add('is-own');
    toolsToTop(true);
    els.watchFrame.hidden = false;
    els.watchFrame.innerHTML = html;
  }

  function playFbMedia(entry) {
    const reqId = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    mediaPrep('<div class="media-prep" role="status" aria-live="polite">' +
      '<p class="media-prep-t">بجهّز الفيديو من الإضافة…</p>' +
      '<div class="media-bar"><i></i></div>' +
      '<p class="media-prep-n"><span class="media-pct">0%</span> · <span class="media-size"></span></p>' +
      '</div>');
    const bar = els.watchFrame.querySelector('.media-bar i');
    const pct = els.watchFrame.querySelector('.media-pct');
    const sizeEl = els.watchFrame.querySelector('.media-size');
    const t = els.watchFrame.querySelector('.media-prep-t');
    const fail = (msg) => {
      if (mediaWait) { window.removeEventListener('message', mediaWait); mediaWait = null; }
      if (firstWatch) { clearTimeout(firstWatch); firstWatch = 0; }
      mediaPrep('<div class="media-prep is-bad">' +
        '<p class="media-prep-t">' + esc(msg) + '</p>' +
        '<div class="media-prep-row">' +
        '<button type="button" class="btn ghost small" id="mediaRetry">جرّب تاني</button>' +
        '<button type="button" class="btn ghost small" id="mediaFallback">افتح المشغل العادي</button>' +
        '</div></div>');
      const r = document.getElementById('mediaRetry');
      if (r) r.addEventListener('click', () => playFbMedia(entry));
      const f = document.getElementById('mediaFallback');
      if (f) f.addEventListener('click', () => { mediaFallback(entry); });
      // v186: مفيش فتح تلقائي لمشغل فيسبوك — بانل فشل صريح، والمشغل الرسمي اختيار المستخدم
      setTimeout(() => {
        if (!document.querySelector('.media-prep.is-bad')) return;
        fbPanel('bytesfail', entry, { reason: 'download-failed' });
      }, 1200);
    };
    const done = (data) => {
      if (mediaWait) { window.removeEventListener('message', mediaWait); mediaWait = null; }
      const hasAudio = data.hasAudio !== false;
      if (els.watchSkeleton) els.watchSkeleton.hidden = true;
      els.watchFrame.innerHTML =
        '<video class="stage-video" controls playsinline autoplay src="' + esc(data.blobUrl) + '"></video>' +
        '<div class="media-foot">' +
        (hasAudio ? '' : '<p class="media-warn">فيسبوك بيبعت الريل كمسار فيديو من غير صوت (الصوت مسار منفصل) — الفيديو ده شغال من غير صوت. افتحه على فيسبوك لو محتاج تسمعه.</p>') +
        '<button type="button" class="btn ghost small" id="mediaDl">⬇ نزّل الفيديو</button>' +
        '</div>';
      const dl = document.getElementById('mediaDl');
      if (dl) dl.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = data.blobUrl;
        a.download = 'reel-' + (entry.id || Date.now()) + '.mp4';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast(L('اتنزّل الفيديو بالصوت.', 'Video downloaded with its audio.'), 'ok');
      });
      const vid = nativeVideo();
      if (vid) {
        const rate = Number(state.prefs && state.prefs.rate) || 1;
        try { vid.playbackRate = rate; } catch (e) { /* تجاهل */ }
        vid.addEventListener('loadedmetadata', () => setRateChips(vid.playbackRate));
        vid.addEventListener('ratechange', () => setRateChips(vid.playbackRate));
      }
    };
    if (mediaWait) window.removeEventListener('message', mediaWait);
    let gotReply = false;
    let firstWatch = 0;
    mediaWait = (ev) => {
      const d = ev.data;
      if (!d) return;
      if (d.type === 'fra-pong' || d.type === 'fra-ext-present') { extDead = false; return; }
      if (d.reqId !== reqId) return;
      if (!gotReply) {
        gotReply = true;
        if (firstWatch) { clearTimeout(firstWatch); firstWatch = 0; }
      }
      if (d.type === 'fra-media-progress') {
        if (d.stage === 'resolve' && t) t.textContent = 'بدوّر على رابط الفيديو…';
        if (d.stage === 'download') {
          if (t) t.textContent = 'بنزّل الفيديو…';
          const p = d.total ? Math.min(100, Math.round((d.loaded / d.total) * 100)) : 0;
          if (bar) bar.style.width = (p ? p + '%' : '35%');
          if (pct) pct.textContent = p ? p + '%' : '—';
          if (sizeEl && d.loaded) sizeEl.textContent = (d.loaded / 1048576).toFixed(1) + ' م.ب';
        }
        return;
      }
      if (d.type === 'fra-media-ready') { done(d); return; }
      if (d.type === 'fra-media-error') {
        const why = d.reason === 'no-source' ? 'مقدرتش ألاقي رابط الفيديو في الصفحة (ممكن الريل يكون خاص أو محذوف).'
          : d.reason === 'too-large' ? 'الفيديو كبير أوي (أكبر من 140 ميجا).'
          : d.reason === 'http-403' || d.reason === 'http-401' ? 'فيسبوك رفض تنزيل الفيديو — افتح الريل في تاب فيسبوك مرة وسيب الجلسة شغالة.'
          : d.reason === 'context' ? 'الإضافة اتحدّثت والصفحة دي قديمة — اعمل ريفريش للصفحة (F5) وجرب تاني.'
          : d.reason === 'timeout' || d.reason === 'bridge' ? 'الإضافة مش بترد — اقفل تاب الأرشيف وافتحه تاني.'
          : 'مقدرتش أجيب الفيديو' + (d.message ? ': ' + d.message : '');
        fail(why);
      }
    };
    // 1) نتأكد إن الإضافة موجودة فعلًا (١.٢ ثانية بالكتير) قبل ما نستنى أي رد
    void extPing().then((alive) => {
      if (!alive) {
        extDead = true;
        fail('الإضافة مش متصلة بالصفحة — اعمل ريفريش للصفحة (F5) بعد تسطيبها، أو اتأكد إنها متسطّبة ومفعّلة من chrome://extensions.');
        return;
      }
      extDead = false;
      window.addEventListener('message', mediaWait);
      window.postMessage({ type: 'fra-media-request', url: entry.url, reqId: reqId }, '*');
      // 2) أول رد لازم ييجي في ٥ ثواني، وإلا نقول السبب بسرعة بدل ما نعلّقه ٤٥ ثانية
      firstWatch = setTimeout(() => {
        if (gotReply) return;
        fail('الإضافة موجودة بس مش بترد — اقفل تاب الأرشيف وافتحه تاني (أو شيل الإضافة وأعد تحميلها).');
      }, EXT_FIRST_REPLY_MS);
    });
  }

  function mediaFallback(entry) {
    const box = els.watchStage.getBoundingClientRect();
    const width = Math.max(200, Math.round(box.width || 360));
    const height = Math.max(300, Math.round(box.height || 640));
    if (els.watchStage) els.watchStage.classList.remove('is-own');
    toolsToTop(false);
    els.watchFrame.hidden = false;
    // v160: المسار العادي (بيحوّل روابط المشاركة ويجرّب الصيغ) بدل iframe من غير رابط
    void playFbEmbed(entry, width, height);
  }

  /* ===== v148: مشغل فيسبوك لروابط المشاركة + رسايل متفرقة =====
     سبب العطل اللي كان بيخلي كل الفيديوهات تقول «الفيديو غير متوفر»:
     المشغل (plugins/video.php) بيرفض روابط المشاركة/المختصرة (share/r، share/v، fb.watch)
     وبيرجع صفحة «الفيديو غير متوفر» حتى لو الريل عام وشغال على فيسبوك.
     الحل: نحوّل الرابط لرابط أصلي (reel/<id> أو watch/?v=<id>) قبل ما نبني المشغل،
     وبنفرّق بين «الرابط مختصر» و«الفيديو نفسه مش متاح». */
  const FB_RESOLVE_KEY = 'fra.fb.resolve.v1';
  const FB_PROBE_KEY = 'fra.fb.probe.v1';
  const FB_RESOLVE_TTL = 30 * 24 * 60 * 60 * 1000;
  const FB_PROBE_TTL = 6 * 60 * 60 * 1000;
  let fbPlayToken = 0;

  function fbCacheAll(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; }
  }
  function fbCacheGet(key, id, ttl) {
    const row = fbCacheAll(key)[id];
    if (!row || typeof row !== 'object') return '';
    if (ttl && Date.now() - (Number(row.at) || 0) > ttl) return '';
    return String(row.v || '');
  }
  function fbCacheSet(key, id, value) {
    const all = fbCacheAll(key);
    all[id] = { v: String(value || ''), at: Date.now() };
    const ids = Object.keys(all);
    if (ids.length > 200) {
      ids.sort((a, b) => (Number(all[a].at) || 0) - (Number(all[b].at) || 0));
      ids.slice(0, ids.length - 200).forEach((k) => { delete all[k]; });
    }
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }
  function fbCacheDrop(key, id) {
    const all = fbCacheAll(key);
    delete all[id];
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }

  /* رابط مشاركة/مختصر → الرابط الأصلي.
     v164: كان النداء لـjina من غير أي سقف زمني — لو الشبكة بلعته (زي ما بيحصل عند
     محمود) اللوحة تفضل «بندوّر على الرابط الأصلي» للأبد. بقى لكل محوّل سقف،
     وفيه محوّل بديل لو الأول فشل. */
  const FB_RESOLVE_MS = 6000;
  const FB_RESOLVERS = [
    {
      name: 'jina',
      url: (u) => 'https://r.jina.ai/' + u,
      headers: { 'X-Return-Format': 'markdown' },
      pick: (txt) => {
        const m = txt.match(/^Final URL:\s*(\S+)/m) || txt.match(/^URL Source:\s*(\S+)/m);
        return m ? m[1] : '';
      }
    },
    {
      name: 'microlink',
      url: (u) => 'https://api.microlink.io/?meta=false&url=' + encodeURIComponent(u),
      headers: {},
      pick: (txt) => {
        try {
          const j = JSON.parse(txt);
          const d = (j && j.data) || {};
          return d.url || (d.response && d.response.url) || '';
        } catch (e) { return ''; }
      }
    }
  ];

  /* fetch بنص + سقف زمني — بيرجع '' لو عدّى الوقت أو الشبكة رفضت */
  async function fbFetchText(url, headers, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (e) { /* تجاهل */ } }, ms) : 0;
    try {
      const res = await fetch(url, { headers: headers || {}, signal: ctl ? ctl.signal : undefined });
      if (!res.ok) return '';
      return await res.text();
    } catch (e) {
      return '';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function fbResolveShare(shortUrl) {
    for (let i = 0; i < FB_RESOLVERS.length; i++) {
      const r = FB_RESOLVERS[i];
      const txt = await fbFetchText(r.url(shortUrl), r.headers, FB_RESOLVE_MS);
      if (!txt) continue;
      const target = F.fbEmbedTarget(r.pick(txt));
      if (target.ok && target.href) return target.href;
    }
    logError('fb-resolve', 'all resolvers failed');
    return '';
  }

  /* هل المشغل هيلاقي فيديو للرابط ده؟ بنسأل نفس صفحة المشغل ونبص جواها.
     لو الرد فيه بيانات فيديو (prefetch cache) يبقى هيلعب؛ قشرة فاضية = مش متاح. */
  async function fbProbeEmbeddable(href, opts) {
    const fresh = !!(opts && opts.fresh);
    if (!fresh) {
      const known = fbCacheGet(FB_PROBE_KEY, href, FB_PROBE_TTL);
      if (known === 'ok' || known === 'no') return known;
    }
    const plugin = F.embedUrl({ url: href }, { width: 400, height: 700, autoplay: false });
    if (!plugin) return 'unknown';
    try {
      // x-no-cache: jina أحيانًا بيكاش قشرة فاضية، وساعتها بنقول «مش متاح» غلط
      const res = await fetch('https://r.jina.ai/' + plugin, { headers: { 'X-Return-Format': 'html', 'x-no-cache': fresh ? 'true' : 'false' } });
      if (!res.ok) return 'unknown';
      const html = await res.text();
      if (html.length < 2000) return 'unknown';
      const playable = /VideoDashPrefetchCache|"video_id"\s*:/.test(html);
      fbCacheSet(FB_PROBE_KEY, href, playable ? 'ok' : 'no');
      return playable ? 'ok' : 'no';
    } catch (e) {
      return 'unknown';
    }
  }

  /* v158: عدد المحاولات بالعربي الصح (٢ = صيغتين، ٣-١٠ = صيغ) */
  function fbTriesText(n) {
    if (n === 2) return 'جرّبت صيغتين للرابط — الاتنين رجّعوا نفس النتيجة.';
    return 'جرّبت ' + n + ' صيغ للرابط — كلها رجّعت نفس النتيجة.';
  }

  /* لوحة بديلة جوه المسرح: سبب واضح + زرار يفتح على فيسبوك */
  function fbPanel(state, entry, pick) {
    if (!els.watchFrame) return;
    const openUrl = (entry && entry.url) || '';
    const copy = state === 'resolving'
      ? {
        t: L('بندوّر على الرابط الأصلي للفيديو…', 'Looking up the original video link…'),
        d: L('الرابط اللي محفوظ رابط مشاركة مختصر، ومشغل فيسبوك مش بيعرضه على طول.', 'The saved link is a short share link, and Facebook\u2019s player does not accept it directly.'),
        retry: false
      }
      : state === 'nolink'
        ? {
          t: L('الريل ده مش متسجّل عليه رابط', 'This reel has no saved link'),
          d: L('مفيش لينك محفوظ للريل ده، فمفيش حاجة نعرضها. ضيف الرابط من «تعديل» أو احذف الريل.', 'There is no saved link for this reel, so there is nothing to play. Add the link from Edit, or delete the reel.'),
          retry: false
        }
      : state === 'short'
        ? {
          t: L('الرابط ده رابط مشاركة مختصر', 'This is a short share link'),
          d: L('مشغل فيسبوك بيرفض روابط share/‏fb.watch جوه أي صفحة، حتى لو الفيديو عام. افتحه على فيسبوك، أو الصق الرابط الأصلي (facebook.com/reel/… أو watch?v=…) من «تعديل».', 'Facebook\u2019s player rejects share/fb.watch links inside any page, even for public videos. Open it on Facebook, or paste the original link (facebook.com/reel/… or watch?v=…) from Edit.'),
          retry: true
        }
        : state === 'netfail'
          ? {
            t: L('مش قادر أجيب الفيديو دلوقتي', 'Cannot fetch the video right now'),
            d: L('الطلب لفيسبوك فشل (الشبكة أو المصدر رفض). جرّب تاني بعد شوية، أو افتحه على فيسبوك — الرابط نفسه شغال.', 'The request to Facebook failed (network or source refused). Try again in a moment, or open it on Facebook — the link itself works.'),
            retry: true
          }
          : state === 'serverfail'
            ? {
              t: L('سيرفر الأرشيف مش قادر يجيب الريل', 'The archive server could not fetch this reel'),
              d: (function () {
                const r = String((pick && pick.reason) || '');
                return r === 'not-configured' ? L('مفيش سيرفر متظبّط — حط عنوانه والتوكن في الإعدادات (سيرفر الأرشيف).', 'No server configured — set its URL and token in Settings.')
                  : r === 'bad-token' ? L('التوكن غلط — راجع HELPER_TOKEN في الإعدادات.', 'Wrong token — check HELPER_TOKEN in Settings.')
                  : r === 'private' ? L('الريل ده خاص — فيسبوك مش بيسمح بيه.', 'This reel is private.')
                  : r === 'login-required' ? L('السيرفر محتاج كوكيز فيسبوك جديدة — حدّث FB_COOKIES_B64 على السيرفر.', 'The server needs fresh Facebook cookies — update FB_COOKIES_B64.')
                  : r === 'region' ? L('الريل مقفول في بلد السيرفر.', 'The reel is region-locked for the server.')
                  : r === 'netfail' ? L('مش قادر أوصل للسيرفر — يمكن نايم (الخطة المجانية بتنام بعد 15 دقيقة)؛ جرّب تاني بعد دقيقة.', 'Cannot reach the server — free plans sleep after 15 minutes; retry in a minute.')
                  : r === 'no-storage' ? L('السيرفر نزّل الريل بس مفيهوش تخزين متظبّط (Supabase).', 'The server downloaded it but storage is not configured (Supabase).')
                  : L('فشل (' + (r || 'غير معروف') + ') — جرّب تاني أو افتحه على فيسبوك.', 'Failed (' + (r || 'unknown') + ') — retry or open on Facebook.');
              })(),
              retry: true
            }
          : state === 'helperfail'
            ? {
              t: L('مش قادر أشغّل الريل ده حتى بمساعد الأرشيف', 'Even the local helper could not play this reel'),
              d: String((pick && pick.copy) || L('جرّب تاني، أو افتحه على فيسبوك.', 'Retry, or open it on Facebook.')),
              retry: true
            }
          : state === 'bytesfail'
            ? {
              t: L('مش قادر أنزّل الفيديو من فيسبوك', 'Cannot download the video from Facebook'),
              d: (function () {
                const r = String((pick && pick.reason) || '');
                const why = r === 'http-403' || r === 'http-401'
                  ? L('فيسبوك رفض التنزيل (403/401) — يعني الريل ده مش متاح لحسابك أو محتاج دخول تاني.', 'Facebook refused the download (403/401) — this reel is not available to your account or needs a fresh sign-in.')
                  : r === 'no-ext'
                    ? L('الإضافة مش ظاهرة للصفحة — اتأكد إنها متسطّبة وإن Site access عليها On، وبعدها refresh.', 'The extension is not visible to the page — check it is installed and Site access is On, then refresh.')
                    : r === 'timeout'
                      ? L('التنزيل واخد وقت طويل — جرّب تاني، أو افتحه على فيسبوك.', 'The download timed out — try again, or open it on Facebook.')
                      : L('التنزيل فشل (' + (r || 'شبكة') + '). جرّب تاني، أو افتحه على فيسبوك.', 'The download failed (' + (r || 'network') + '). Try again, or open it on Facebook.');
                return why + ' · ' + L('التطبيق v' + (appVersion() || ''), 'App v' + (appVersion() || ''));
              })(),
              retry: true
            }
          : (() => {
            /* v184: سبب واحد واضح بالعربي + نسخ التطبيق والإضافة — بدل مشغل فيسبوك ميت */
            const extV = fbExtVersion();
            const present = fraExtPresent();
            const older = present && fbExtOlder();
            const asleep = !present && !!document.documentElement.getAttribute('data-fra-ext');
            const why = asleep || fbLastExt.reason === 'timeout'
              ? L('الإضافة مش بترد — اعمل refresh للصفحة دي، ولو لسه: شيل الإضافة من chrome://extensions وثبّتها من جديد (v' + EXT_REQUIRED + ' أو أحدث).', 'The extension is not answering — refresh this page; if it persists, remove and re-install the extension (v' + EXT_REQUIRED + ' or newer).')
              : !present
              ? L('الإضافة مش ظاهرة للصفحة — ثبّتها من الأرشيف، وفي chrome://extensions افتح تفاصيلها وتأكد إن Site access عليها On، وبعدها refresh للصفحة.', 'The extension is not visible to this page — install it, then in chrome://extensions open its details and make sure Site access is On, then refresh.')
              : older
                ? L('الإضافة قديمة (v' + extV + ') — حدّثها لـv' + EXT_REQUIRED + ' من الأرشيف واعمل refresh.', 'The extension is old (v' + extV + ') — update it to v' + EXT_REQUIRED + ' and refresh.')
                : fbLastExt.reason === 'no-fb-session' || fbLastExt.reason === 'login-wall'
                  ? L('مفيش جلسة فيسبوك في المتصفح — افتح facebook.com وسجّل دخول، وبعدها «جرّب تاني».', 'No Facebook session in this browser — open facebook.com, sign in, then press Try again.')
                  : L('فيسبوك رفض الريل ده — ممكن يكون خاص أو محذوف أو مش متاح في بلدك. «افتح على فيسبوك» بيوريك الحقيقة.', 'Facebook refused this reel — it may be private, deleted or unavailable in your country. Open on Facebook shows the truth.');
            const answering = present && fbLastExt.reason !== 'timeout';
            const verLine = L('التطبيق v' + (appVersion() || '183') + ' · الإضافة ' + (present ? 'v' + (extV || '؟') + (older ? ' (قديمة)' : (answering ? ' (ردّت)' : ' (مش بترد)')) : 'مش متسطّبة'),
              'App v' + (appVersion() || '183') + ' · extension ' + (present ? 'v' + (extV || '?') + (older ? ' (old)' : ' (answered)') : 'not installed'));
            return {
              t: L('مش قادر أشغّل الريل ده جوه الأرشيف', 'Cannot play this reel inside the archive'),
              d: why + ' · ' + verLine,
              retry: true
            };
          })();
    // v186: لو الإضافة مش ظاهرة للصفحة، دي غالبًا السبب الحقيقي — بنضيفها لكل رسالة فشل
    if (fbHelperUp === false && (state === 'unavailable' || state === 'netfail' || state === 'bytesfail' || state === 'helperfail')) {
      copy.d = copy.d + ' · ' + L('ومساعد الأرشيف مش شغال على جهازك — شغّله (start.bat) عشان الريلز اللي فيسبوك بيقفلها تشتغل.', 'And the local helper is not running — start it (start.bat) so Facebook-blocked reels can play.');
    }
    if (!fraExtPresent() && (state === 'unavailable' || state === 'netfail' || state === 'bytesfail')) {
      copy.d = copy.d + ' · ' + L('والإضافة مش ظاهرة للصفحة — اتأكد إنها متسطّبة وإن Site access عليها On من chrome://extensions، وبعدها refresh.', 'Also the extension is not visible to this page — check it is installed and Site access is On in chrome://extensions, then refresh.');
    }
    if (els.watchSkeleton) els.watchSkeleton.hidden = true;
    if (els.stageTools) els.stageTools.hidden = true;
    if (els.watchStage) els.watchStage.classList.remove('is-own');
    els.watchFrame.hidden = false;
    els.watchFrame.innerHTML =
      '<div class="fb-panel is-' + esc(state) + '" role="status" aria-live="polite">' +
      '<svg class="fb-panel-art" aria-hidden="true"><use href="#art-monitor"/></svg>' +
      '<p class="fb-panel-t">' + esc(copy.t) + '</p>' +
      '<p class="fb-panel-d">' + esc(copy.d) + '</p>' +
      (pick && pick.tried && pick.tried.length > 1
        ? '<p class="fb-panel-d fb-panel-tries">' + esc(L(fbTriesText(pick.tried.length), 'Tried ' + pick.tried.length + ' link variants — all gave the same result.')) + '</p>'
        : '') +
      '<div class="fb-panel-row">' +
      (openUrl ? '<a class="btn primary small" href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">' + L('افتح على فيسبوك ↗', 'Open on Facebook ↗') + '</a>' : '') +
      (openUrl ? '<button type="button" class="btn ghost small" id="fbPanelCopy">' + L('انسخ الرابط', 'Copy link') + '</button>' : '') +
      (copy.retry ? '<button type="button" class="btn ghost small" id="fbPanelRetry">' + L('جرّب تاني', 'Try again') + '</button>' : '') +
      ((state === 'unavailable' || state === 'netfail' || state === 'bytesfail' || state === 'helperfail' || state === 'serverfail') && serverCfg().url ? '<button type="button" class="btn primary small" id="fbPanelServer">' + L('جرّب سيرفر الأرشيف', 'Try the archive server') + '</button>' : '') +
      ((state === 'unavailable' || state === 'netfail' || state === 'bytesfail' || state === 'helperfail') ? '<button type="button" class="btn primary small" id="fbPanelDownload">' + L('نزّل الريل ده على جهازك', 'Download this reel locally') + '</button>' : '') +
      ((state === 'unavailable' || state === 'netfail' || state === 'bytesfail' || state === 'helperfail') ? '<button type="button" class="btn ghost small" id="fbPanelEmbed">' + L('المشغل الرسمي (آخر حل)', 'Official player (last resort)') + '</button>' : '') +
      '</div></div>';
    // v158: «انسخ الرابط» — ينسخ الرابط المحفوظ زي ما هو (عشان المستخدم يبعته بضغطة)
    const copyBtn = document.getElementById('fbPanelCopy');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(openUrl);
        toast(ok ? L('اتنسخ الرابط — ابعته زي ما هو.', 'Link copied — send it as it is.') : L('المتصفح منع النسخ — علّم على الرابط وانسخه يدوي.', 'The browser blocked copying — select the link and copy it manually.'), ok ? 'ok' : 'warn', 4000);
      });
    }
    const srvBtn = document.getElementById('fbPanelServer');
    if (srvBtn) srvBtn.addEventListener('click', () => { void playFbServer(entry); });
    const dlBtn = document.getElementById('fbPanelDownload');
    if (dlBtn) {
      dlBtn.addEventListener('click', () => { void playFbHelper(entry, 0); });
    }
    const retry = document.getElementById('fbPanelRetry');
    if (retry) {
      retry.addEventListener('click', () => {
        const target = F.fbEmbedTarget(entry && entry.url);
        if (target.needsResolve) fbCacheDrop(FB_RESOLVE_KEY, F.normalizeUrl(entry.url).url);
        // v158: نصفّر نتيجة كل صيغ الرابط، مش الصيغة الأصلية بس
        F.fbHrefVariants(entry && entry.url).forEach((c) => fbCacheDrop(FB_PROBE_KEY, c.href));
        if (target.href) fbCacheDrop(FB_PROBE_KEY, target.href);
        const info2 = F.normalizeUrl(entry && entry.url);
        if (info2 && info2.url) fbMediaCacheDrop(info2.url);
        const box = els.watchStage.getBoundingClientRect();
        void playFbDirect(entry, Math.round(box.width || 360), Math.round(box.height || 640));
      });
    }
    const embedBtn = document.getElementById('fbPanelEmbed');
    if (embedBtn) embedBtn.addEventListener('click', () => { mediaFallback(entry); });
  }

  /* v160: بانر فوق المشغل بدل ما نشيله — لو فيسبوك مش بيرجّع فيديو للرابط،
     بنقول السبب وزرار «افتح على فيسبوك»، والمشغل يفضل معروض تحت (يمكن يشتغل). */
  function fbHintClear() {
    const old = document.getElementById('fbHint');
    if (old) old.remove();
  }

  function fbHint(entry, pick) {
    if (!els.watchFrame) return;
    fbHintClear();
    const openUrl = (entry && entry.url) || '';
    const frame = els.watchFrame.querySelector('iframe');
    const embed = frame ? frame.getAttribute('src') : '';
    const box = document.createElement('div');
    box.className = 'fb-hint';
    box.id = 'fbHint';
    box.setAttribute('role', 'status');
    box.innerHTML =
      '<p class="fb-hint-t">' + L('فيسبوك مش بيرجّع فيديو للرابط ده', 'Facebook returns no video for this link') + '</p>' +
      '<p class="fb-hint-d">' + L('ممكن يكون خاص، أو اتحذف، أو التضمين مقفول. لو الفيديو اللي تحت شغال، تجاهل الرسالة دي.', 'It may be private, deleted, or embedding-disabled. If the video below plays, ignore this message.') + '</p>' +
      '<div class="fb-hint-row">' +
      (openUrl ? '<a class="btn primary small" href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">' + L('افتح على فيسبوك ↗', 'Open on Facebook ↗') + '</a>' : '') +
      (openUrl ? '<button type="button" class="btn ghost small" id="fbHintCopy">' + L('انسخ الرابط', 'Copy link') + '</button>' : '') +
      '<button type="button" class="btn ghost small" id="fbHintClose">' + L('إخفاء', 'Hide') + '</button>' +
      '</div>' +
      '<details class="fb-hint-x"><summary>' + L('تفاصيل تقنية', 'Technical details') + '</summary>' +
      '<button type="button" class="btn ghost small" id="fbHintTry">' + L('جرّب صيغة تانية', 'Try another form') + '</button>' +
      '<code>' + esc(F.fbTriesLine(pick && pick.tried)) + '</code>' +
      (embed ? '<code>' + esc(embed) + '</code>' : '') +
      '</details>';
    els.watchFrame.appendChild(box);
    const close = document.getElementById('fbHintClose');
    if (close) close.addEventListener('click', fbHintClear);
    const copyBtn = document.getElementById('fbHintCopy');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(openUrl);
        toast(ok ? L('اتنسخ الرابط — ابعته زي ما هو.', 'Link copied — send it as it is.') : L('المتصفح منع النسخ — علّم على الرابط وانسخه يدوي.', 'The browser blocked copying — select the link and copy it manually.'), ok ? 'ok' : 'warn', 4000);
      });
    }
    const again = document.getElementById('fbHintTry');
    if (again) {
      again.addEventListener('click', () => {
        F.fbHrefVariants(entry && entry.url).forEach((c) => fbCacheDrop(FB_PROBE_KEY, c.href));
        const stageBox = els.watchStage.getBoundingClientRect();
        void playFbEmbed(entry, Math.round(stageBox.width || 360), Math.round(stageBox.height || 640));
      });
    }
  }

  function fbMount(entry, href, width, height) {
    const src = F.embedUrl({ url: href }, { href: href, width: width, height: height, autoplay: false });
    if (!src) { fbPanel('short', entry); return; }
    if (els.watchSkeleton) els.watchSkeleton.hidden = true;
    if (els.watchStage) els.watchStage.classList.remove('is-own');
    toolsToTop(false);
    els.watchFrame.hidden = false;
    els.watchFrame.innerHTML = '<iframe src="' + esc(src) + '" title="مشغل فيسبوك" scrolling="no" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    if (els.stageTools) { els.stageTools.hidden = false; applyTools(mediaCaps(entry)); }
  }

  /* ===== v167: تشغيل مباشر — MP4 في <video> بدل iframe فيسبوك =====
     المشكلة الحقيقية (اتأكدت منها على الموقع اللايف): مشغل فيسبوك (plugins/video.php)
     بيعرض غلاف الريل وزرار «تشغيل الريل» جواه، والتشغيل نفسه بيحتاج ضغطة جوه iframe
     فيسبوك (وكثير من الريلز بتطلب جلسة تسجيل دخول)، فالفيديو ما بيبدأش في صفحتنا أبدًا.
     الحل: بنقرأ صفحة الريل من خلال قارئ jina (CORS مسموح — نفس المصدر اللي بنجيب بيه
     المصغرات)، بنستخرج رابط MP4 الموقّع من JSON الصفحة، وبنشغّله في <video controls>
     بتاعنا. مشغل فيسبوك بقى احتياطي بس (زرار «المشغل الرسمي»). */
  const FB_MEDIA_KEY = 'fra.fb.media.v1';
  // v172: كل طلب ليه سقف ١٢ ثانية، والمجموع كله ٣٠ ثانية — بعدها بنقول الحقيقة
  // بدل ما الشاشة تفضل «بجهّز الفيديو» للأبد (زي ما كان بيحصل مع روابط المشاركة).
  const FB_MEDIA_MS = 12000;
  const FB_MEDIA_TOTAL_MS = 30000;
  let fbDirectToken = 0;

  function fbMediaCacheGet(url) {
    const row = fbCacheAll(FB_MEDIA_KEY)[url];
    if (!row || !row.v) return '';
    const exp = Number(row.exp) || 0;
    if (exp && Date.now() > exp) return '';
    return String(row.v);
  }

  /* v183: مسار الصوت لما فيسبوك يبعته لوحده (DASH) — بنشغّله متزامن مع الفيديو */
  function fbMediaCacheGetAudio(url) {
    const row = fbCacheAll(FB_MEDIA_KEY)[url];
    if (!row || !row.a) return '';
    const exp = Number(row.exp) || 0;
    if (exp && Date.now() > exp) return '';
    return String(row.a);
  }

  function fbMediaCacheSet(url, src, audio) {
    const all = fbCacheAll(FB_MEDIA_KEY);
    all[url] = { v: String(src), a: audio ? String(audio) : '', at: Date.now(), exp: F.fbMediaExpiry(src, Date.now()) };
    const ids = Object.keys(all);
    if (ids.length > 200) {
      ids.sort((a, b) => (Number(all[a].at) || 0) - (Number(all[b].at) || 0));
      ids.slice(0, ids.length - 200).forEach((k) => { delete all[k]; });
    }
    try { localStorage.setItem(FB_MEDIA_KEY, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }

  function fbMediaCacheDrop(url) {
    const all = fbCacheAll(FB_MEDIA_KEY);
    delete all[url];
    try { localStorage.setItem(FB_MEDIA_KEY, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }

  /* ===== v169: حالة المشغل بتتحفظ =====
     الرابط الموقّع + موضع الوقوف + المدة + السرعة، في سجل واحد لكل ريل.
     فتح الريل تاني بياخد الحالة المحفوظة على طول: مفيش طلب شبكة جديد، والفيديو
     بيكمّل من نفس الثانية بدل ما يبدأ من الأول. لو صلاحية الرابط خلصت بس، بنجيب
     رابط جديد والموضع بيفضل زي ما هو. */
  const FB_STATE_KEY = 'fra.fb.state.v1';
  let fbStateSaveAt = 0;

  function fbStateAll() {
    try { return JSON.parse(localStorage.getItem(FB_STATE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function fbStateGet(url) {
    if (!url) return null;
    const row = fbStateAll()[url];
    if (!row || typeof row !== 'object') return null;
    const out = Object.assign({}, row);
    const exp = Number(out.exp) || 0;
    if (out.src && exp && Date.now() > exp) { out.src = ''; out.exp = 0; } // الرابط خلص — الموضع لسه محفوظ
    return out;
  }

  function fbStateSet(url, patch, force) {
    if (!url) return;
    const now = Date.now();
    if (!force && now - fbStateSaveAt < 4000) return; // مش بنكتب على localStorage مع كل تكة
    fbStateSaveAt = now;
    const all = fbStateAll();
    const row = Object.assign({ at: now }, all[url] || {}, patch || {}, { at: now });
    all[url] = row;
    const ids = Object.keys(all);
    if (ids.length > 200) {
      ids.sort((a, b) => (Number(all[a].at) || 0) - (Number(all[b].at) || 0));
      ids.slice(0, ids.length - 200).forEach((k) => { delete all[k]; });
    }
    try { localStorage.setItem(FB_STATE_KEY, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }

  /* بيمسح الرابط الموقّع بس (المنتهي/الفاشل) ويسيب الموضع */
  function fbStateDropSrc(url) {
    if (!url) return;
    const all = fbStateAll();
    if (!all[url]) return;
    all[url].src = '';
    all[url].exp = 0;
    try { localStorage.setItem(FB_STATE_KEY, JSON.stringify(all)); } catch (e) { /* تجاهل */ }
  }

  function fbClock(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  /* fetch بيرجّع { ok, text } — عشان نفرّق بين «الشبكة/المصدر رفض» و«الصفحة مفيهاش فيديو» */
  async function fbFetchHtml(url, headers, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => { try { ctl.abort(); } catch (e) { /* تجاهل */ } }, ms) : 0;
    try {
      const res = await fetch(url, { headers: headers || {}, signal: ctl ? ctl.signal : undefined });
      if (!res.ok) return { ok: false, status: res.status, text: '' };
      return { ok: true, status: res.status, text: await res.text() };
    } catch (e) {
      return { ok: false, status: 0, text: '' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* بنجرّب كل صيغ رابط الريل (reel/<id>، watch?v=<id>) لحد ما صفحة ترجّع رابط MP4 */
  async function fbFetchDirectMedia(entry) {
    const info = F.normalizeUrl(entry && entry.url);
    // v183: الإضافة الأول — بتقرا صفحة الريل بجلسة المستخدم وترجّع الميديا + الغلاف
    const viaExt = await fbResolveViaExt((info && info.url) || (entry && entry.url));
    if (viaExt && viaExt.video) {
      return { src: viaExt.video, audio: viaExt.audio || '', hd: viaExt.video, sd: '', poster: viaExt.poster || '', exp: Number(viaExt.exp) || 0, page: viaExt.page || '', reached: true, via: 'ext' };
    }
    const target = F.fbEmbedTarget(entry && entry.url);
    const pages = [];
    const push = (u) => { if (u && pages.indexOf(u) === -1) pages.push(u); };
    if (target.ok && target.href) push(target.href);
    if (target.needsResolve) {
      const got = await fbResolveShare(info.url);
      if (got) push(got);
    }
    F.fbHrefVariants(entry && entry.url).forEach((c) => push(c.href));
    // v172: صفحة رابط المشاركة نفسها فيها بيانات الفيديو (اتأكدت منها)، فبنجرّبها كخطة أخيرة
    // بدل ما نقعد نستنى تحويل الرابط — وده اللي كان بيسيب ريلز المشاركة معلّقة على «بجهّز الفيديو».
    if (info && info.url) push(info.url);
    let reached = false;
    const started = Date.now();
    for (let i = 0; i < pages.length; i++) {
      const left = FB_MEDIA_TOTAL_MS - (Date.now() - started);
      if (left < 3000) break;
      const res = await fbFetchHtml('https://r.jina.ai/' + pages[i], { 'X-Return-Format': 'html' }, Math.min(FB_MEDIA_MS, left));
      if (!res.ok || !res.text) continue;
      reached = true;
      const got = F.fbMediaFromHtml(res.text);
      if (got.ok) return { src: got.src, hd: got.hd, sd: got.sd, page: pages[i], reached: true };
    }
    return { src: '', reached: reached };
  }

  function fbDirectMount(entry, src, opts) {
    if (!els.watchFrame) return;
    const o = opts || {};
    if (els.watchSkeleton) els.watchSkeleton.hidden = true;
    if (els.watchStage) els.watchStage.classList.add('is-own');
    toolsToTop(true);
    els.watchFrame.hidden = false;
    const poster = posterFor(entry);
    const openUrl = (entry && entry.url) || '';
    els.watchFrame.innerHTML =
      '<video class="stage-video" controls playsinline autoplay preload="metadata"' +
      (o.noCors ? '' : ' crossorigin="anonymous"') +
      (poster ? ' poster="' + esc(poster) + '"' : '') +
      ' src="' + esc(src) + '"></video>' +
      '<button type="button" class="direct-play" id="fbDirectPlay" hidden>' +
      '<span class="direct-play-ico" aria-hidden="true">▶</span>' +
      '<span class="direct-play-t">' + L('تشغيل', 'Play') + '</span>' +
      '</button>' +
      '<div class="media-foot direct-foot">' +
      '<button type="button" class="btn ghost small" id="fbDirectEmbed">' + L('المشغل الرسمي', 'Official player') + '</button>' +
      (openUrl ? '<a class="btn ghost small" href="' + esc(openUrl) + '" target="_blank" rel="noopener noreferrer">' + L('افتح على فيسبوك ↗', 'Open on Facebook ↗') + '</a>' : '') +
      '</div>';
    // المشغل بتاعنا بيشغّل الفيديو بنفسه — فأدوات السرعة/التكرار بقت شغالة
    applyTools({ kind: 'file', rate: true, loop: true, mute: true, src: src, raw: openUrl });
    // v170: وأي ملاحظة على المسرح تتكلم عن مشغلنا، مش عن مشغل فيسبوك
    if (els.stHint) {
      els.stHint.textContent = L('الملف ده بيتشغل بأدوات المتصفح — السرعة والتكرار شغالين.', 'This file plays natively — speed and loop work.');
      els.stHint.hidden = false;
    }
    if (els.watchNote) els.watchNote.textContent = L('ده فيديو مباشر — بيتشغل جوه الصفحة بأدوات المتصفح، والسرعة والتكرار شغالين.', 'Direct video — it plays in the page with the browser controls, and speed and loop work.');
    const embedBtn = document.getElementById('fbDirectEmbed');
    if (embedBtn) {
      embedBtn.addEventListener('click', () => {
        if (o.onFallback) { o.onFallback(); return; }
        mediaFallback(entry);
      });
    }
    const vid = nativeVideo();
    if (!vid) return;
    /* v183: فيسبوك بيبعت الفيديو والصوت مسارين منفصلين في الريلز الجديدة.
       بنشغّل مسار الصوت في عنصر صوت متزامن مع الصورة، بدل ما نرجع لمشغل فيسبوك اللي بيطلب دخول. */
    const audioSrc = o.audio ? String(o.audio) : '';
    if (audioSrc && els.watchFrame) {
      let aud = els.watchFrame.querySelector('audio#fbAudioTrack');
      if (!aud) {
        aud = document.createElement('audio');
        aud.id = 'fbAudioTrack';
        aud.preload = 'auto';
        aud.src = audioSrc;
        els.watchFrame.appendChild(aud);
      }
      const syncAudio = (force) => {
        try {
          if (force || Math.abs((Number(aud.currentTime) || 0) - (Number(vid.currentTime) || 0)) > 0.35) aud.currentTime = vid.currentTime;
        } catch (e) { /* تجاهل */ }
      };
      vid.muted = true;
      vid.addEventListener('play', () => { syncAudio(true); try { aud.play().catch(() => {}); } catch (e) { /* تجاهل */ } });
      vid.addEventListener('playing', () => { syncAudio(true); try { aud.play().catch(() => {}); } catch (e) { /* تجاهل */ } });
      vid.addEventListener('pause', () => { try { aud.pause(); } catch (e) { /* تجاهل */ } });
      vid.addEventListener('seeking', () => syncAudio(true));
      vid.addEventListener('seeked', () => syncAudio(true));
      vid.addEventListener('timeupdate', () => syncAudio(false));
      vid.addEventListener('ended', () => { try { aud.pause(); } catch (e) { /* تجاهل */ } });
      vid.addEventListener('ratechange', () => { try { aud.playbackRate = vid.playbackRate; } catch (e) { /* تجاهل */ } });
      vid.addEventListener('volumechange', () => { try { aud.volume = vid.volume; aud.muted = vid.muted; } catch (e) { /* تجاهل */ } });
      if (els.stHint) {
        els.stHint.textContent = L('فيديو وصوت الريل من فيسبوك مباشرة — متزامنين جوه مشغل الأرشيف.', 'The reel video and audio stream directly, synced in the archive player.');
        els.stHint.hidden = false;
      }
    }
    const rate = Number(state.prefs && state.prefs.rate) || 1;
    const info = F.normalizeUrl(entry && entry.url);
    const key = (info && info.url) || String((entry && entry.url) || '');
    const saved = fbStateGet(key) || {};
    let resumedAt = 0;
    vid.addEventListener('loadedmetadata', () => {
      try { vid.playbackRate = rate; } catch (e) { /* تجاهل */ }
      setRateChips(vid.playbackRate);
      if (state.prefs && state.prefs.loop) {
        vid.loop = true;
        const b = document.getElementById('stLoop');
        if (b) b.setAttribute('aria-pressed', 'true');
      }
      // v169: بنكمّل من الموضع المحفوظ لو لسه في نص الفيديو
      const pos = Number(saved.pos) || 0;
      const dur = Number(vid.duration) || 0;
      if (pos > 3 && (!dur || pos < dur - 3)) {
        try { vid.currentTime = pos; resumedAt = pos; } catch (e) { /* تجاهل */ }
        toast(L('كمّل من حيث وقفت — ' + fbClock(pos), 'Resumed where you left off — ' + fbClock(pos)), 'ok', 4000);
      }
      fbStateSet(key, { dur: dur, src: String(vid.currentSrc || vid.src || '').slice(0, 400), exp: Number(saved.exp) || 0 }, true);
    });
    // بنحفظ الموضع وهو شغال (كل ~٤ ثواني بالكتير) وعند الإيقاف/الخروج
    const savePos = (force) => {
      if (!vid.duration) return;
      const pos = vid.ended ? 0 : Number(vid.currentTime) || 0;
      fbStateSet(key, { pos: pos, dur: Number(vid.duration) || 0 }, !!force);
    };
    vid.addEventListener('timeupdate', () => { savePos(false); trackWatch(entry, vid); });
    vid.addEventListener('seeked', () => savePos(true));
    vid.addEventListener('pause', () => savePos(true));
    vid.addEventListener('ended', () => { savePos(true); });
    vid.addEventListener('ratechange', () => fbStateSet(key, { rate: vid.playbackRate }, true));
    window.addEventListener('pagehide', () => savePos(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(true); });
    vid.addEventListener('ratechange', () => setRateChips(vid.playbackRate));
    vid.addEventListener('error', () => {
      // v177: لو الفيديو ما اشتغلش بسبب crossorigin، بنشغّله من غيره (التشغيل أهم من اللقطة)
      if (!o.noCors && o.retryNoCors !== false) {
        fbDirectMount(entry, src, Object.assign({}, o, { noCors: true, retryNoCors: false }));
        return;
      }
      if (o.onError) o.onError();
    }, { once: true });
    // v168: لو المتصفح رفض التشغيل التلقائي (سياسة الصوت في كروم)، بنعرض زرار تشغيل
    // كبير فوق الفيديو — ضغطة واحدة وبيشتغل بالصوت، بدل ما يفضل واقف على أول فريم.
    const playBtn = document.getElementById('fbDirectPlay');
    const hidePlayBtn = () => { if (playBtn) playBtn.hidden = true; };
    const start = () => {
      let p = null;
      try { p = vid.play(); } catch (e) { p = null; }
      if (p && p.catch) p.catch(() => { if (playBtn) playBtn.hidden = false; });
      if (!p) { if (playBtn) playBtn.hidden = false; }
    };
    if (playBtn) {
      playBtn.addEventListener('click', () => { hidePlayBtn(); vid.muted = false; start(); });
    }
    vid.addEventListener('playing', hidePlayBtn);
    vid.addEventListener('play', hidePlayBtn);
    start();
  }

  async function playFbDirect(entry, width, height) {
    if (!entry || !els.watchFrame) return;
    if (!entry.url || !String(entry.url).trim()) { fbPanel('nolink', entry); return; }
    // v184: إضافة قديمة = مفيش حل للميديا أصلاً، فمنلفّش وندوّر — بنقولها على طول
    if (fraExtPresent() && fbExtOlder()) {
      fbLastExt = { reason: '', version: fbExtVersion() };
      fbPanel('unavailable', entry);
      return;
    }
    const token = ++fbDirectToken;
    ++fbPlayToken; // بنلغي أي probe قديم للمشغل الرسمي
    const info = F.normalizeUrl(entry.url);
    const key = (info && info.url) || String(entry.url || '');
    const savedState = fbStateGet(key) || {};
    // v189: الريل اللي اتحفظ على السيرفر بيتشغّل من رابطه المحفوظ — مفيش تنزيل تاني
    if (savedState.path === 'server' && savedState.url) {
      fbDirectMount(entry, savedState.url, {
        onFallback: () => { mediaFallback(entry); },
        onError: () => { fbStateSet(key, { path: '', url: '' }, true); void playFbDirect(entry, width, height); }
      });
      if (els.watchNote) els.watchNote.textContent = L('بيتشغّل من سيرفر الأرشيف.', 'Playing from the archive server.');
      return;
    }
    // v187: الريل اللي اتنزّل عند المستخدم بيتشغّل من ملفه المحلي على طول — مفيش شبكة
    if (savedState.path === 'helper' && savedState.file) {
      const localUrl = FB_HELPER + '/media/' + encodeURIComponent(savedState.file);
      fbDirectMount(entry, localUrl, {
        fromHelper: true,
        onFallback: () => { mediaFallback(entry); },
        onError: () => { fbStateSet(key, { path: '', file: '' }, true); void playFbDirect(entry, width, height); }
      });
      if (els.watchNote) els.watchNote.textContent = L('بيتشغّل من الملف المحفوظ على جهازك.', 'Playing from the file saved on your machine.');
      return;
    }
    const cached = savedState.src || fbMediaCacheGet(key);
    const cachedAudio = fbMediaCacheGetAudio(key);
    if (cached) {
      // v169: مفيش طلب شبكة خالص — بنشغّل من الحالة المحفوظة (الرابط + الموضع)
      fbDirectMount(entry, cached, {
        audio: cachedAudio,
        onFallback: () => { fbStateDropSrc(key); fbMediaCacheDrop(key); mediaFallback(entry); },
        onError: () => { fbStateDropSrc(key); fbMediaCacheDrop(key); void playFbDirect(entry, width, height); }
      });
      return;
    }
    mediaPrep('<div class="media-prep" role="status" aria-live="polite">' +
      '<p class="media-prep-t">' + L('بجهّز الفيديو…', 'Preparing the video…') + '</p>' +
      '<div class="media-bar"><i></i></div>' +
      '<p class="media-prep-n">' + L('بنجيب رابط الفيديو من فيسبوك', 'Fetching the video from Facebook') + '</p>' +
      '</div>');
    const got = await fbFetchDirectMedia(entry);
    if (token !== fbDirectToken) return;
    if (!got.src) {
      if (!got.reached) fbPanel('netfail', entry);
      else fbPanel('unavailable', entry);
      return;
    }
    fbMediaCacheSet(key, got.src, got.audio);
    fbStateSet(key, { src: got.src, exp: Number(got.exp) || F.fbMediaExpiry(got.src, Date.now()) }, true);
    const alt = got.sd && got.sd !== got.src ? got.sd : '';
    /* v186: بنجيب البايتات من الإضافة الأول (تشغيل مضمون)، والرابط الخام بيفضل احتياطي
       بس لو الفيديو أكبر من حد التنزيل — عشان ما نعرضش مشغل ميت ولا نعلّق الصفحة. */
    if (fraExtPresent() && got.via === 'ext') {
      mediaPrep('<div class="media-prep" role="status" aria-live="polite">' +
        '<p class="media-prep-t">' + L('بننزّل الفيديو من فيسبوك…', 'Downloading the video from Facebook…') + '</p>' +
        '<div class="media-bar"><i></i></div>' +
        '<p class="media-prep-n">' + L('الإضافة بتنزّله بجلسة المتصفح — أول مرة بس، بعدها بيتشغّل من الكاش.', 'The extension downloads it with your browser session — first time only, then it plays from cache.') +
        '</p></div>');
      const cachedBlob = fbBlobCache.get(key);
      let vBytes = cachedBlob && cachedBlob.video ? { ok: true, blobUrl: cachedBlob.video } : null;
      if (!vBytes) vBytes = await fbExtBytes(got.src);
      if (token !== fbDirectToken) return;
      if (vBytes && vBytes.ok) {
        let aBlob = cachedBlob && cachedBlob.audio ? cachedBlob.audio : '';
        if (got.audio && !aBlob) {
          const a = await fbExtBytes(got.audio);
          if (a && a.ok) aBlob = a.blobUrl;
        }
        fbBlobCache.set(key, { video: vBytes.blobUrl, audio: aBlob, at: Date.now() });
        fbDirectMount(entry, vBytes.blobUrl, {
          audio: aBlob,
          viaBytes: true,
          onFallback: () => { mediaFallback(entry); },
          onError: () => { fbBlobCache.delete(key); fbMediaCacheDrop(key); mediaFallback(entry); }
        });
        if (els.watchNote) els.watchNote.textContent = L('الفيديو اتنزّل من فيسبوك بجلسة المتصفح وبيتشغّل من كاش الصفحة — مفيش اعتماد على مشغل فيسبوك.', 'Downloaded with your browser session and played from the page cache — no Facebook player involved.');
        return;
      }
      // التنزيل نفسه اترفض: نقول السبب بصراحة بدل مشغل ميت
      if (vBytes && vBytes.reason && vBytes.reason !== 'too-large') {
        fbPanel('bytesfail', entry, { reason: vBytes.reason, message: vBytes.message });
        return;
      }
      // كبير أوي للتنزيل → بنجرّب الرابط الخام (بث) قبل ما نستسلم
    }
    fbDirectMount(entry, got.src, {
      audio: got.audio || '',
      onFallback: () => { fbMediaCacheDrop(key); mediaFallback(entry); },
      onError: () => {
        if (alt) {
          fbMediaCacheSet(key, alt);
          fbDirectMount(entry, alt, {
            onFallback: () => { fbMediaCacheDrop(key); mediaFallback(entry); },
            onError: () => { fbMediaCacheDrop(key); mediaFallback(entry); }
          });
          return;
        }
        fbMediaCacheDrop(key);
        mediaFallback(entry);
      }
    });
  }

  /* v158: بنجرّب كل صيغ الرابط المعروفة قبل ما نقول «مش متاح»، وبعدها محاولة واحدة
     بدون كاش. verdict: ok | no | unknown | aborted — وكل محاولة بتتسجل في tried بسببها. */
  async function fbPickPlayable(entry, seedHref, token) {
    const tried = [];
    const cands = F.fbHrefVariants(entry && entry.url).slice();
    if (seedHref && cands.every((c) => c.href !== seedHref)) cands.unshift({ href: seedHref, why: 'resolved' });
    for (const c of cands) {
      const v = await fbProbeEmbeddable(c.href);
      if (token !== fbPlayToken) return { verdict: 'aborted', href: seedHref, tried: tried };
      tried.push({ href: c.href, why: c.why, verdict: v });
      if (v === 'ok') return { verdict: 'ok', href: c.href, tried: tried };
    }
    const first = cands[0];
    if (!first) return { verdict: 'unknown', href: seedHref, tried: tried };
    const again = await fbProbeEmbeddable(first.href, { fresh: true });
    if (token !== fbPlayToken) return { verdict: 'aborted', href: seedHref, tried: tried };
    tried.push({ href: first.href, why: first.why + '+fresh', verdict: again });
    if (again === 'ok') return { verdict: 'ok', href: first.href, tried: tried };
    if (again === 'unknown') return { verdict: 'unknown', href: seedHref, tried: tried };
    return { verdict: 'no', href: seedHref, tried: tried };
  }

  async function playFbEmbed(entry, width, height) {
    if (!entry || !els.watchFrame) return;
    const token = ++fbPlayToken;
    if (!entry.url || !String(entry.url).trim()) { fbPanel('nolink', entry); return; }
    const target = F.fbEmbedTarget(entry.url);
    if (!target.ok) {
      toast(L('الرابط ده مش فيديو مدعوم جوه المشغل — افتحه على فيسبوك.', 'This link cannot play in the page — open it on Facebook.'), 'warn', 6000);
      return;
    }
    const info = F.normalizeUrl(entry.url);
    let href = target.href;
    if (target.needsResolve) {
      const cached = fbCacheGet(FB_RESOLVE_KEY, info.url, FB_RESOLVE_TTL);
      if (cached) href = cached;
      else {
        fbPanel('resolving', entry);
        const got = await fbResolveShare(info.url);
        if (token !== fbPlayToken) return;
        if (!got) { fbPanel('short', entry); return; }
        fbCacheSet(FB_RESOLVE_KEY, info.url, got);
        href = got;
      }
    }
    if (token !== fbPlayToken) return;
    // v160: المشغل بيتحمّل الأول ودايمًا — الحكم على الرابط (probe) مبقاش يمنع
    // العرض، لأنه كان بيقدر يشيل مشغل شغال ويحط مكانه «مش متاح» بالغلط.
    fbMount(entry, href, width, height);
    const pick = await fbPickPlayable(entry, href, token);
    if (token !== fbPlayToken || pick.verdict === 'aborted') return;
    if (pick.verdict === 'ok') {
      if (pick.href !== href) fbMount(entry, pick.href, width, height);
      fbHintClear();
      return;
    }
    // unknown = مقدرناش نتأكد — مفيش أي رسالة، المشغل ظاهر زي ما هو
    if (pick.verdict === 'no') fbHint(entry, pick);
  }

  /* ============================================================
     v151: لقطات الشاشة — كلها محلية (IndexedDB)، مفيش أي رفع لأي سيرفر
     ============================================================ */
  let shotView = { list: [], id: '' };

  function shotObjectUrl(rec) {
    if (!rec) return '';
    if (!rec.__url && rec.blob) rec.__url = URL.createObjectURL(rec.blob);
    return rec.__url || '';
  }

  function shotsList(entryId) {
    const rows = Array.from(shotRows.values()).filter((r) => r && r.blob && (!entryId || r.entryId === entryId));
    return rows.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  }

  function shotFilesFromData(dt) {
    const out = [];
    if (!dt) return out;
    Array.from(dt.items || []).forEach((it) => {
      if (it && it.kind === 'file' && /^image\//.test(it.type || '')) {
        const f = it.getAsFile();
        if (f) out.push(f);
      }
    });
    if (!out.length && dt.files) {
      Array.from(dt.files).forEach((f) => { if (/^image\//.test(f.type || '')) out.push(f); });
    }
    return out;
  }

  async function addShot(entryId, blob, name) {
    if (!entryId || !blob || !/^image\//.test(blob.type || '')) return null;
    const entry = findEntry(entryId);
    let w = 0;
    let h = 0;
    try {
      if (window.createImageBitmap) {
        const bm = await window.createImageBitmap(blob);
        w = bm.width || 0;
        h = bm.height || 0;
        if (bm.close) bm.close();
      }
    } catch (e) { /* الأبعاد اختيارية */ }
    const id = 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const rec = {
      id: id,
      entryId: entryId,
      entryTitle: (entry && entry.title) || '',
      name: String(name || 'لقطة').slice(0, 120),
      at: Date.now(),
      size: blob.size || 0,
      w: w,
      h: h,
      blob: blob
    };
    shotRows.set(F.shotKey(entryId, id), rec);
    await idb.set(SHOT_STORE, F.shotKey(entryId, id), rec);
    return rec;
  }

  async function addShotFiles(entryId, files) {
    if (!entryId || !files || !files.length) return 0;
    let n = 0;
    for (const f of files) {
      const nm = f && f.name && !/^image\.(png|jpe?g)$/i.test(f.name) ? f.name : 'صورة ملصوقة';
      const rec = await addShot(entryId, f, nm);
      if (rec) n += 1;
    }
    if (n) {
      renderShots();
      renderShotsPage();
      toast(n === 1 ? L('اتضافت صورة للريل.', 'Image added to the reel.') : L('اتضافت ' + n + ' صور.', n + ' images added.'), 'ok');
    } else {
      toast(L('الملف ده مش صورة.', 'That file is not an image.'), 'warn', 5000);
    }
    return n;
  }

  /* التقاط تاب: الطريقة الوحيدة اللي بتشتغل مع iframe فيسبوك (cross-origin) */
  /* v177: لقطة من الفيديو نفسه — من غير اختيار شاشة ولا رفع صورة.
     بنرسم الفريم الحالي على canvas بمقاس الفيديو الحقيقي (فالأبعاد صح)،
     ولو الفريم لسه أسود (الفيديو ما اترسمش) بنستنى/نقدّم جزء صغير ونجرب تاني. */
  function videoFrameBlob(vid, attempt) {
    return new Promise((resolve, reject) => {
      const w = vid.videoWidth || 0;
      const h = vid.videoHeight || 0;
      if (!w || !h) return reject(new Error('no-frame'));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      try { ctx.drawImage(vid, 0, 0, w, h); } catch (e) { return reject(e); }
      // فحص سريع للفريم: لو كله أسود، بنقدّم الفيديو شوية ونجرب مرة واحدة كمان
      let dark = false;
      try {
        const probe = document.createElement('canvas');
        probe.width = 32; probe.height = 32;
        const pctx = probe.getContext('2d');
        pctx.drawImage(canvas, 0, 0, 32, 32);
        const data = pctx.getImageData(0, 0, 32, 32).data;
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
        dark = (sum / (data.length / 4)) < 8;
      } catch (e) {
        return reject(e); // canvas ملوّث (الفيديو مش CORS-clean)
      }
      if (dark && !attempt) {
        const seekTo = Math.min(0.4, (Number(vid.duration) || 1) / 2);
        const after = () => {
          vid.removeEventListener('seeked', after);
          setTimeout(() => { videoFrameBlob(vid, 1).then(resolve, reject); }, 220);
        };
        vid.addEventListener('seeked', after);
        try { vid.currentTime = seekTo; } catch (e) { /* تجاهل */ }
        setTimeout(after, 800);
        return;
      }
      canvas.toBlob((blob) => { if (blob) resolve(blob); else reject(new Error('no-blob')); }, 'image/png');
    });
  }

  async function captureShot(entryId) {
    const id = entryId || (route && route.id) || '';
    if (!id) return null;
    const vid = nativeVideo();
    if (!vid) {
      toast(L('اللقطة المباشرة محتاجة الريل شغال — شغّله الأول، أو استخدم «ارفع صورة».', 'Live capture needs the reel playing — start it first, or use "Upload image".'), 'warn', 7000);
      return null;
    }
    try {
      const blob = await videoFrameBlob(vid, 0);
      const name = 'لقطة ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      const rec = await addShot(id, blob, name);
      if (rec) {
        renderShots();
        renderShotsPage();
        toast(L('اتحفظت اللقطة من الفيديو نفسه.', 'Shot saved from the video itself.'), 'ok');
        return rec;
      }
      return null;
    } catch (e) {
      logError('shot-capture', String((e && e.message) || e));
      const why = String((e && e.message) || '');
      toast(why === 'no-frame'
        ? L('الفيديو لسه ما اتحمّلش — استنى ثانية وجرّب تاني.', 'The video has not loaded yet — wait a second and retry.')
        : L('المتصفح رفض قراءة الفريم (الفيديو مش مسموح للـcanvas) — جرّب تعيد تشغيل الريل، أو ارفع صورة.', 'The browser refused to read the frame (video not canvas-readable) — restart the reel, or upload an image.'), 'warn', 8000);
      return null;
    }
  }

  /* eslint-disable-next-line no-unused-vars */
  async function captureShotLegacy(entryId) {
    const id = entryId || (route && route.id) || '';
    if (!id) return null;
    const md = navigator.mediaDevices;
    if (!md || typeof md.getDisplayMedia !== 'function') {
      toast(L('المتصفح ده مش بيدعم التقاط تاب — الصق صورة أو ارفعها بدل كده.', 'This browser cannot capture a tab — paste or upload an image instead.'), 'warn', 7000);
      return null;
    }
    let stream = null;
    try {
      stream = await md.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      try { await video.play(); } catch (e) { /* بعض المتصفحات بتحتاج ضغطة */ }
      await new Promise((r) => setTimeout(r, 600));
      const w = video.videoWidth || 1280;
      const h = video.videoHeight || 720;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(video, 0, 0, w, h);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      if (!blob) throw new Error('no-blob');
      const name = 'لقطة ' + new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      const rec = await addShot(id, blob, name);
      if (rec) {
        renderShots();
        renderShotsPage();
        toast(L('اتحفظت اللقطة على الجهاز.', 'Screenshot saved on this device.'), 'ok');
      }
      return rec;
    } catch (e) {
      const nm = (e && e.name) || '';
      if (nm === 'NotAllowedError' || nm === 'AbortError') toast(L('اتلغى الالتقاط.', 'Capture cancelled.'), 'warn', 3000);
      else toast(L('مقدرتش ألتقط — جرّب اللصق (Ctrl+V) أو ارفع صورة.', 'Could not capture — try pasting (Ctrl+V) or uploading an image.'), 'warn', 6000);
      return null;
    } finally {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    }
  }

  function shotTile(rec, list) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shot-tile';
    b.dataset.id = rec.id;
    b.title = rec.name || 'لقطة';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = rec.name || 'لقطة';
    img.src = shotObjectUrl(rec);
    const meta = document.createElement('span');
    meta.className = 'shot-meta';
    meta.textContent = F.formatBytes(rec.size || 0);
    b.appendChild(img);
    b.appendChild(meta);
    b.addEventListener('click', () => openShotViewer(rec.id, list));
    return b;
  }

  function renderShots() {
    const grid = document.getElementById('shotsGrid');
    if (!grid) return;
    const rows = route && route.id ? shotsList(route.id) : [];
    const count = document.getElementById('shotsCount');
    if (count) count.textContent = rows.length ? (rows.length === 1 ? 'لقطة واحدة' : rows.length + ' لقطات') : '';
    grid.innerHTML = '';
    if (!rows.length) {
      const p = document.createElement('p');
      p.className = 'shots-empty';
      p.textContent = 'لسه مفيش لقطات للريل ده — «التقط لقطة»، أو الصق صورة (Ctrl+V)، أو اسحبها على المشغل.';
      grid.appendChild(p);
      return;
    }
    rows.forEach((rec) => grid.appendChild(shotTile(rec, rows)));
  }

  function renderShotsPage() {
    const grid = document.getElementById('shotsAllGrid');
    if (!grid) return;
    const all = shotsList();
    const railCount = document.getElementById('railShotsCount');
    if (railCount) railCount.textContent = String(all.length);
    const sel = document.getElementById('shotsFilter');
    if (sel) {
      const cur = sel.value;
      const ids = [];
      all.forEach((r) => { if (!ids.some((x) => x.entryId === r.entryId)) ids.push({ entryId: r.entryId, title: r.entryTitle || r.entryId }); });
      sel.innerHTML = '<option value="">كل الريلز</option>' + ids.map((x) => '<option value="' + esc(x.entryId) + '">' + esc(x.title) + '</option>').join('');
      sel.value = ids.some((x) => x.entryId === cur) ? cur : '';
    }
    const q = (document.getElementById('shotsSearch') || {}).value || '';
    const entryId = sel ? sel.value : '';
    const rows = F.searchShots(entryId ? all.filter((r) => r.entryId === entryId) : all, q);
    grid.innerHTML = '';
    rows.forEach((rec) => grid.appendChild(shotTile(rec, rows)));
    const empty = document.getElementById('shotsAllEmpty');
    if (empty) empty.hidden = rows.length > 0;
  }

  function openShotViewer(id, list) {
    shotView = { list: list && list.length ? list : shotsList(route && route.id), id: id };
    const box = document.getElementById('shotViewer');
    if (!box) return;
    box.hidden = false;
    document.body.classList.add('is-modal');
    paintShotViewer();
    const close = document.getElementById('shotViewerClose');
    if (close) close.focus();
  }

  function paintShotViewer() {
    const box = document.getElementById('shotViewer');
    const rec = shotView.list.find((r) => r && r.id === shotView.id);
    if (!box || !rec) { closeShotViewer(); return; }
    const img = document.getElementById('shotViewerImg');
    if (img) { img.src = shotObjectUrl(rec); img.alt = rec.name || 'لقطة'; }
    const nm = document.getElementById('shotViewerName');
    if (nm) nm.textContent = rec.name || 'لقطة';
    const nb = F.shotNeighbors(shotView.list, rec.id);
    const meta = document.getElementById('shotViewerMeta');
    if (meta) {
      meta.textContent = [
        F.formatDate(new Date(rec.at).toISOString()),
        F.formatBytes(rec.size || 0),
        rec.w && rec.h ? rec.w + '×' + rec.h : '',
        nb.index >= 0 ? (nb.index + 1) + ' / ' + shotView.list.length : ''
      ].filter(Boolean).join(' · ');
    }
    const prev = document.getElementById('shotViewerPrev');
    const next = document.getElementById('shotViewerNext');
    if (prev) prev.disabled = !nb.prev;
    if (next) next.disabled = !nb.next;
  }

  function closeShotViewer() {
    const box = document.getElementById('shotViewer');
    if (box) box.hidden = true;
    shotView = { list: [], id: '' };
    if (!document.getElementById('settingsModal') || document.getElementById('settingsModal').hidden) document.body.classList.remove('is-modal');
  }

  function shotStep(dir) {
    const nb = F.shotNeighbors(shotView.list, shotView.id);
    const target = dir > 0 ? nb.next : nb.prev;
    if (!target) return;
    shotView.id = target.id;
    paintShotViewer();
  }

  async function deleteShot(id) {
    const rec = Array.from(shotRows.values()).find((r) => r && r.id === id);
    if (!rec) return false;
    shotRows.delete(F.shotKey(rec.entryId, rec.id));
    if (rec.__url) URL.revokeObjectURL(rec.__url);
    await idb.del(SHOT_STORE, F.shotKey(rec.entryId, rec.id));
    renderShots();
    renderShotsPage();
    return true;
  }

  function downloadShot(rec) {
    if (!rec || !rec.blob) return;
    const url = shotObjectUrl(rec);
    const a = document.createElement('a');
    a.href = url;
    a.download = (rec.name || 'shot').replace(/[\\/:*?"<>|]+/g, '-') + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function wireShots() {
    const cap = document.getElementById('shotCapture');
    if (cap) cap.addEventListener('click', () => { void captureShot(route && route.id); });
    const pick = document.getElementById('shotPick');
    const file = document.getElementById('shotFile');
    if (pick && file) {
      pick.addEventListener('click', () => file.click());
      file.addEventListener('change', async () => {
        const files = Array.from(file.files || []);
        file.value = '';
        if (files.length && route && route.id) await addShotFiles(route.id, files);
      });
    }
    const allBtn = document.getElementById('shotAll');
    if (allBtn) allBtn.addEventListener('click', () => navigateTo('#/shots'));
    const railShots = document.getElementById('railShots');
    if (railShots) railShots.addEventListener('click', () => navigateTo('#/shots'));

    const vBox = document.getElementById('shotViewer');
    if (vBox) {
      vBox.addEventListener('click', (ev) => { if (ev.target === vBox) closeShotViewer(); });
      const close = document.getElementById('shotViewerClose');
      if (close) close.addEventListener('click', () => closeShotViewer());
      const prev = document.getElementById('shotViewerPrev');
      if (prev) prev.addEventListener('click', () => shotStep(-1));
      const next = document.getElementById('shotViewerNext');
      if (next) next.addEventListener('click', () => shotStep(1));
      const dl = document.getElementById('shotViewerDownload');
      if (dl) dl.addEventListener('click', () => downloadShot(shotView.list.find((r) => r && r.id === shotView.id)));
      const del = document.getElementById('shotViewerDelete');
      if (del) del.addEventListener('click', async () => {
        const rec = shotView.list.find((r) => r && r.id === shotView.id);
        if (!rec) return;
        const nb = F.shotNeighbors(shotView.list, rec.id);
        const goTo = nb.next || nb.prev;
        await deleteShot(rec.id);
        if (goTo) { shotView = { list: shotView.list.filter((r) => r.id !== rec.id), id: goTo.id }; paintShotViewer(); }
        else closeShotViewer();
        toast(L('اتحذفت اللقطة.', 'Screenshot deleted.'), 'ok', 2500);
      });
      document.addEventListener('keydown', (ev) => {
        if (vBox.hidden) return;
        if (ev.key === 'Escape') { ev.preventDefault(); closeShotViewer(); }
        else if (ev.key === 'ArrowRight') { ev.preventDefault(); shotStep(-1); }
        else if (ev.key === 'ArrowLeft') { ev.preventDefault(); shotStep(1); }
      });
    }

    // لصق أي صورة من الكليبورد على الريل المفتوح
    document.addEventListener('paste', (ev) => {
      if (!route || route.view !== 'watch' || !route.id) return;
      const files = shotFilesFromData(ev.clipboardData);
      if (!files.length) return;
      ev.preventDefault();
      void addShotFiles(route.id, files);
    });

    // سحب وإفلات صورة على المشغل
    const stage = document.getElementById('watchStage');
    if (stage) {
      ['dragenter', 'dragover'].forEach((t) => stage.addEventListener(t, (ev) => {
        if (!shotFilesFromData(ev.dataTransfer).length) return;
        ev.preventDefault();
        stage.classList.add('is-drop');
      }));
      ['dragleave', 'dragend'].forEach((t) => stage.addEventListener(t, () => stage.classList.remove('is-drop')));
      stage.addEventListener('drop', (ev) => {
        const files = shotFilesFromData(ev.dataTransfer);
        stage.classList.remove('is-drop');
        if (!files.length) return;
        ev.preventDefault();
        if (route && route.view === 'watch' && route.id) void addShotFiles(route.id, files);
      });
    }

    const sSearch = document.getElementById('shotsSearch');
    if (sSearch) sSearch.addEventListener('input', () => renderShotsPage());
    const sFilter = document.getElementById('shotsFilter');
    if (sFilter) sFilter.addEventListener('change', () => renderShotsPage());
  }

  /* ===== v210: تشغيل تلقائي زي فيسبوك — أول ما الريل يتفتح وأول ما يتنقّل ===== */
  const AUTOPLAY = { lastId: '', blocked: 0 };

  function autoplayVideoEl(v) {
    if (!v || !v.play) return;
    try { v.muted = true; v.playsInline = true; } catch (e) { /* تجاهل */ }
    const p = v.play();
    if (p && p.catch) {
      p.catch(() => {
        AUTOPLAY.blocked += 1;
        SWIPE_DIAG.autoplay = 'ممنوع';
        swipeDiagPaint();
      });
    }
    /* لو المستخدم عمل أي تفاعل في الصفحة، بنحاول نشيل الكتم — ولو اترفض بيفضل مكتوم والفيديو شغال */
    try {
      const ua = navigator.userActivation;
      if (ua && ua.hasBeenActive) {
        v.muted = false;
        const p2 = v.play();
        if (p2 && p2.catch) p2.catch(() => { v.muted = true; });
      }
    } catch (e) { /* تجاهل */ }
  }

  /** بينادي التشغيل لوحده لو مفيش حاجة شغالة — من غير ما يقطع تشغيل شغال */
  function autoplayWatch() {
    if (!route || route.view !== 'watch') return false;
    const entry = findEntry(route.id);
    if (!entry) return false;
    const frame = els.watchFrame;
    if (!frame || frame.hidden) {
      try { watchPlay(); } catch (e) { return false; }
      return true;
    }
    const v = frame.querySelector('video');
    if (v) {
      if (v.paused) autoplayVideoEl(v);
      AUTOPLAY.lastId = entry.id;
      return true;
    }
    const ifr = frame.querySelector('iframe');
    if (ifr) {
      const src = ifr.getAttribute('src') || '';
      if (src && !/[?&]autoplay=/.test(src)) {
        ifr.setAttribute('src', src + (src.indexOf('?') === -1 ? '?' : '&') + 'autoplay=true');
      }
      AUTOPLAY.lastId = entry.id;
      return true;
    }
    return false;
  }

  /** أي فيديو قديم يقف — واحد شغال بس */
  function pauseStaleVideos(keep) {
    const vids = document.querySelectorAll('video');
    Array.prototype.forEach.call(vids, (v) => { if (v !== keep && !v.paused) { try { v.pause(); } catch (e) { /* تجاهل */ } } });
  }

  /* ===== v219: إيقاف/تشغيل حقيقي للفيديو — وضع التمرير كان بيقفل كل طرق الإيقاف =====
     في وضع التمرير الطبقة الشفافة #swipeLayer بتغطي المشغل عشان تستقبل السكرول، وبكده
     شريط أدوات المتصفح (play/pause/seek) بقى تحتها ومينفعش يتداس عليه، ومفيش زرار إيقاف
     ولا مسافة — الفيديو كان بيفضل شغال ومفيش طريقة توقفه.
     الحل: زرار إيقاف/تشغيل ظاهر في أدوات المشغل + دوسة على الفيديو نفسه (زي إنستجرام)
     + مسافة + إيقاف تلقائي عند الخروج من الريل أو سكرول بعيد عن المشغل. */
  const PLAYCTL = { ytPaused: false, fbStopped: '' };

  function playerParts() {
    const frame = els.watchFrame;
    if (!frame || frame.hidden) return { vid: null, ifr: null };
    return { vid: frame.querySelector('video'), ifr: frame.querySelector('iframe') };
  }

  function playerActive() {
    const p = playerParts();
    return !!(p.vid || p.ifr);
  }

  function playerPlaying() {
    const p = playerParts();
    if (p.vid) return !p.vid.paused && !p.vid.ended;
    if (p.ifr) {
      const src = p.ifr.getAttribute('src') || '';
      if (/youtube(-nocookie)?\.com/.test(src)) return !PLAYCTL.ytPaused;
      return true; // مشغل فيسبوك: مفيش طريقة نسأله، وبيفضل شغال طول ما هو موجود
    }
    return false;
  }

  function renderPlayToggle() {
    const btn = document.getElementById('stPause');
    const big = document.getElementById('stageBigPlay');
    const active = playerActive();
    const playing = active && playerPlaying();
    if (btn) {
      btn.hidden = !active;
      btn.setAttribute('aria-pressed', playing ? 'false' : 'true');
      btn.textContent = playing ? L('⏸ إيقاف', '⏸ Pause') : L('▶ تشغيل', '▶ Play');
      btn.title = playing ? L('إيقاف الفيديو (مسافة)', 'Pause (Space)') : L('تشغيل الفيديو (مسافة)', 'Play (Space)');
    }
    /* v222: زرار واحد كبير — بيظهر على صفحة الريل طول ما الفيديو واقف (قبل التشغيل أو بعد الإيقاف) */
    const onWatch = !!(route && route.view === 'watch' && findEntry(route.id));
    if (big) big.hidden = !(onWatch && !playing);
    return playing;
  }

  function pausePlayer(opts) {
    const o = opts || {};
    const p = playerParts();
    if (!p.vid && !p.ifr) return false;
    if (p.vid) {
      if (!p.vid.paused) { try { p.vid.pause(); } catch (e) { /* تجاهل */ } }
      const aud = els.watchFrame.querySelector('audio#fbAudioTrack');
      if (aud) { try { aud.pause(); } catch (e) { /* تجاهل */ } }
    } else {
      const src = p.ifr.getAttribute('src') || '';
      if (/youtube(-nocookie)?\.com/.test(src)) {
        ytCmd('pauseVideo', []);
        PLAYCTL.ytPaused = true;
      } else {
        /* iframe فيسبوك cross-origin: مفيش أمر إيقاف من برّه. الحل المتاح: نشيل الـiframe
           نفسه — ده اللي بيوقف الصورة والصوت فعلًا — والمشغل يترجع من زرار التشغيل. */
        PLAYCTL.fbStopped = src;
        els.watchFrame.innerHTML = '';
        els.watchFrame.hidden = true;
        playingId = '';
        if (els.stageTools) els.stageTools.hidden = true;
        if (els.watchPoster && els.watchPoster.getAttribute('src')) els.watchPoster.hidden = false;
        if (els.watchPlay) els.watchPlay.hidden = false;
        if (!o.silent) toast(L('مشغل فيسبوك اتوقف — «تشغيل» بيرجّعه من الأول.', 'Facebook player stopped — Play reloads it.'), 'ok', 4500);
      }
    }
    renderPlayToggle();
    return true;
  }

  function resumePlayer() {
    const p = playerParts();
    if (p.vid) {
      const pr = p.vid.play();
      if (pr && pr.catch) pr.catch(() => { renderPlayToggle(); });
      renderPlayToggle();
      return true;
    }
    if (p.ifr) {
      const src = p.ifr.getAttribute('src') || '';
      if (/youtube(-nocookie)?\.com/.test(src)) {
        ytCmd('playVideo', []);
        PLAYCTL.ytPaused = false;
        renderPlayToggle();
        return true;
      }
      return false;
    }
    if (PLAYCTL.fbStopped) {
      PLAYCTL.fbStopped = '';
      try { watchPlay(); } catch (e) { /* تجاهل */ }
      return true;
    }
    return false;
  }

  /** زرار/دوسة/مسافة: إيقاف لو شغال، تشغيل لو واقف، وفتح المشغل لو لسه مقفول */
  function togglePlayer() {
    if (!route || route.view !== 'watch') return false;
    if (!playerActive()) { try { watchPlay(); } catch (e) { /* تجاهل */ } return true; }
    if (playerPlaying()) return pausePlayer();
    return resumePlayer();
  }

  /* إيقاف تلقائي لما المشغل يخرج من الشاشة (سكرول بعيد عنه) */
  let stageWatchIO = null;
  function watchStageObserver() {
    if (typeof IntersectionObserver === 'undefined' || !els.watchStage) return;
    if (!stageWatchIO) {
      stageWatchIO = new IntersectionObserver((rows) => {
        rows.forEach((row) => {
          if (!route || route.view !== 'watch') return;
          if (row.intersectionRatio < 0.35 && playerPlaying()) pausePlayer({ silent: true });
        });
      }, { threshold: [0, 0.35, 1] });
    }
    try { stageWatchIO.observe(els.watchStage); } catch (e) { /* تجاهل */ }
  }

  function watchPlay() {
    const entry = findEntry(route.id);
    if (!entry) return;
    const box = els.watchStage.getBoundingClientRect();
    const width = Math.max(200, Math.round(box.width || 360));
    const height = Math.max(300, Math.round(box.height || 640));
    const caps = mediaCaps(entry);
    // v158: مفيش رابط محفوظ أصلاً — نقولها صريحة بدل الرسالة العامة
    if (!entry.url || !String(entry.url).trim()) { fbPanel('nolink', entry); return; }
    // الضغطة دي تفعيل مستخدم، فبنفتح فيسبوك بـautoplay=true — أقرب طريقة للصوت من غير ما يفتح مكتوم
    const src = caps.src || F.embedUrl(entry, { width, height, autoplay: true });
    if (!src && caps.kind !== 'facebook') { toast('الرابط ده مش فيديو مدعوم جوه المشغل — افتحه على ' + (sourceInfo(entry).key === 'youtube' ? 'يوتيوب' : 'فيسبوك') + '.', 'warn', 6000); return; }
    playingId = entry.id;
    if (els.stageTools) els.stageTools.hidden = !uiPrefs().toolsOpen;
    if (els.stageToolsToggle) { els.stageToolsToggle.hidden = false; els.stageToolsToggle.setAttribute('aria-pressed', uiPrefs().toolsOpen ? 'true' : 'false'); }
    els.watchFrame.hidden = false;
    applyTools(caps);
    // فيسبوك + الإضافة موجودة: مشغلنا الكامل بشريط تقديم وصوت
    if (caps.kind === 'facebook') {
      els.watchPlay.hidden = true;
      els.watchPoster.hidden = true;
      els.watchPh.hidden = true;
      // المسار (١) مع الإضافة: تنزيل البايتات وإدّتها للصفحة كـblob
      if (fraExtPresent()) { playFbMedia(entry); return; }
      // من غير إضافة: بنجرّب الحل الخارجي (مسار ٤) — ولو فشل بيطلع بانل فشل صريح، مفيش iframe تلقائي
      fbLastExt = { reason: '', version: '' };
      void playFbDirect(entry, width, height);
      return;
    }
    if (caps.kind === 'file') {
      els.watchFrame.innerHTML =
        '<video class="stage-video" controls playsinline preload="metadata" src="' + esc(caps.src) + '"></video>';
      const vid = nativeVideo();
      if (vid) { pauseStaleVideos(vid); autoplayVideoEl(vid); }
      if (vid) {
        vid.addEventListener('loadedmetadata', () => {
          const rate = Number(state.prefs && state.prefs.rate) || 1;
          try { vid.playbackRate = rate; } catch (e) {}
          setRateChips(rate);
          if (state.prefs && state.prefs.loop) { vid.loop = true; const b = document.getElementById('stLoop'); if (b) b.setAttribute('aria-pressed', 'true'); }
        });
        vid.addEventListener('ratechange', () => setRateChips(vid.playbackRate));
      }
    } else {
      els.watchFrame.innerHTML =
        '<iframe src="' + esc(caps.src || src) + '" title="مشغل ' + (sourceInfo(entry).key === 'youtube' ? 'يوتيوب' : 'فيسبوك') + '" scrolling="no" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>';
    }
    els.watchPlay.hidden = true;
    els.watchPoster.hidden = true;
    els.watchPh.hidden = true;
    // طبّق السرعة/التكرار المحفوظين على مشغل يوتيوب
    const frame = els.watchFrame.querySelector('iframe');
    if (frame && caps.kind === 'youtube') {
      const apply = () => {
        const rate = Number(state.prefs && state.prefs.rate) || 1;
        ytCmd('setPlaybackRate', [rate]);
        if (state.prefs && state.prefs.loop) ytCmd('setLoop', [1]);
      };
      const unmute = () => {
        const b = document.getElementById('stMute');
        const muted = b && b.getAttribute('aria-pressed') === 'true';
        if (!muted) { ytCmd('unMute', []); }
      };
      frame.addEventListener('load', () => { apply(); unmute(); setTimeout(() => { apply(); unmute(); }, 900); });
      setTimeout(() => { apply(); unmute(); }, 1200);
    }
  }

  /** v156: قائمة التنقّل — لو الذاكرة فاضية أو الريل مش جواها (ريفريش/فلتر) بنحسبها من العرض الحالي */
  function navIds(entry) {
    const id = (entry && entry.id) || route.id;
    /* v216: لو في فولدر/قسم شغّال، التنقّل بيفضل جواه لحد ما يتوقف */
    if (playlistActive() && playlist.ids.indexOf(id) !== -1) return playlist.ids;
    if (viewIds.length && viewIds.indexOf(id) !== -1) return viewIds;
    const ids = currentView().map((e) => e.id);
    if (ids.indexOf(id) !== -1 || !viewIds.length) viewIds = ids;
    return viewIds;
  }

  function watchPosText(navs, i) {
    if (!navs.length) return 'مفيش ريلز في القائمة';
    if (i === -1) return 'مش جوه القائمة الحالية';
    const base = (i + 1) + ' من ' + navs.length;
    if (navs.length === 1) return base + ' · مفيش ريلز تانية في القائمة';
    if (i === 0) return base + ' · أول ريل';
    if (i === navs.length - 1) return base + ' · آخر ريل';
    return base;
  }

  function stepWatch(delta) {
    const entry = findEntry(route.id);
    let ids = navIds(entry);
    // v203: لو القائمة الحالية فيها ريل واحد (فتح من لينك أو من فلتر ضيّق) بنكمّل على كل الأرشيف
    if (!playlistActive() && ids.length <= 1 && state.entries.length > 1) {
      const all = state.entries.map((e) => e.id);
      const at = all.indexOf(String(route.id));
      ids = at > -1 ? all : all;
    }
    /* v204: الراوت ممكن يكون #/watch?u=<لينك> من غير id — فبنستخدم id الريل نفسه،
       وإلا stepId بيرجع null والتمرير ما بيعملش حاجة (ده اللي كان بيحصل معاه). */
    const cur = (entry && entry.id) || route.id;
    const next = F.stepId(ids, cur, delta);
    if (next && next !== cur) {
      navigateTo('#/watch/' + next);
      SWIPE_DIAG.moved = (SWIPE_DIAG.moved || 0) + 1;
      swipeDiagPaint();
      return true;
    }
    if (ids.length <= 1) toast(L('مفيش ريلز تانية في الأرشيف.', 'No other reels in the archive.'), 'warn', 3000);
    return false;
  }

  /* ===== v182: وضع التمرير — أفقي = التالي، رأسي = السابق، مقفول افتراضيًا =====
     عتبة ٧٠px للماوس/التراكباد و٥٠px للمس + قفل ٥٥٠ms عشان إيماءة واحدة ماتنطش أكتر من ريل. */
  const SWIPE = { accX: 0, accY: 0, lockUntil: 0, sx: 0, sy: 0, resetTimer: 0, skip: false };
  function swipeOn() { return !!(state.prefs && state.prefs.swipeNav); }

  function renderSwipe() {
    const on = swipeOn();
    const label = on ? L('وضع التمرير: شغال ✓', 'Swipe mode: ON ✓') : L('وضع التمرير: مقفول', 'Swipe mode: off');
    if (els.stSwipe) {
      els.stSwipe.setAttribute('aria-pressed', on ? 'true' : 'false');
      els.stSwipe.textContent = label;
      els.stSwipe.title = on
        ? 'وضع التمرير شغال — دوس تاني عشان تقفله'
        : 'وضع التمرير: تمرير أفقي = الريل التالي، رأسي = اللي قبله';
    }
    if (els.stSwipeHint) els.stSwipeHint.hidden = !on;
    syncSwipeLayer();
    const inline = document.getElementById('stSwipeInline');
    if (inline) { inline.setAttribute('aria-pressed', on ? 'true' : 'false'); inline.textContent = label; }
    /* v192: نسخة ثابتة في لوحة الريل — بتظهر من غير تشغيل، لأن شريط أدوات المشغل بيتخفي لحد ما الفيديو يشتغل */
    if (els.stSwipeTop) {
      els.stSwipeTop.setAttribute('aria-pressed', on ? 'true' : 'false');
      els.stSwipeTop.textContent = label;
      els.stSwipeTop.classList.toggle('is-on', on);
      els.stSwipeTop.title = on
        ? 'وضع التمرير شغال — دوس تاني عشان تقفله'
        : 'وضع التمرير: تمرير أفقي = الريل التالي، رأسي = اللي قبله';
    }
  }

  function setSwipe(on) {
    state.prefs.swipeNav = !!on;
    SWIPE.accX = 0; SWIPE.accY = 0; SWIPE.lockUntil = 0;
    renderSwipe();
    save();
    toast(on ? L('وضع التمرير شغال — أفقي للتالي، رأسي للسابق.', 'Swipe mode on — horizontal next, vertical previous.') : L('وضع التمرير اتقفل.', 'Swipe mode off.'), on ? 'ok' : '', 2500);
  }

  function swipeFire(dir) {
    const now = Date.now();
    if (now < SWIPE.lockUntil) return false;
    SWIPE.lockUntil = now + 550;
    SWIPE.accX = 0; SWIPE.accY = 0;
    stepWatch(dir);
    return true;
  }

  function swipeAllowed(ev) {
    if (!swipeOn() || route.view !== 'watch') return false;
    const t = ev && ev.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return false;
    return true;
  }

  /* v196: المشغل بيتغطى بـiframe فيسبوك، والـiframe بياكل الـwheel واللمس (الأحداث مش بتطلع للأب)،
     فمستحيل نستقبلها على document. الحل: طبقة شفافة (#swipeLayer) فوق المشغل جوه #watchStage،
     بتستقبل الـwheel واللمس، بتوقف سكرول الصفحة، وبتنفّذ نفس منطق العتبة. */
  function swipeLayerEl() { return document.getElementById('swipeLayer'); }

  /* v197: عدّاد تشخيص ظاهر في المشغل — بيقولنا الأحداث بتوصل ولا لأ، وإيه أعلى عنصر على المشغل */
  const SWIPE_DIAG = { wheel: 0, touch: 0, last: '', top: '', timer: 0 };

  function swipeDiagPaint() {
    const el = document.getElementById('swipeDiag');
    if (!el) return;
    const armed = !!(swipeOn() && route && route.view === 'watch');
    el.hidden = !armed;
    if (!armed) return;
    el.textContent = L('وضع التمرير شغال — اسكرول في أي مكان في الشاشة', 'Swipe is on — scroll anywhere on this screen') +
      (SWIPE_DIAG.moved ? ' · ' + L('آخر تنقّل: ' + (route.id || ''), 'last move: ' + (route.id || '')) : '') +
      (SWIPE_DIAG.autoplay ? ' · ' + L('التشغيل التلقائي: ' + SWIPE_DIAG.autoplay, 'autoplay: ' + SWIPE_DIAG.autoplay) : '') +
      ' · wheel ' + SWIPE_DIAG.wheel +
      ' · touch ' + SWIPE_DIAG.touch +
      (SWIPE_DIAG.last ? ' · ' + SWIPE_DIAG.last : '') +
      (SWIPE_DIAG.top ? ' · ' + SWIPE_DIAG.top : '');
  }

  /** إيه أعلى عنصر في نص المشغل بالظبط — لو مش الطبقة يبقى الـiframe لسه فوقها */
  function swipeTopAtCentre() {
    const stage = document.getElementById('watchStage');
    if (!stage || !document.elementFromPoint) return '';
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return '';
    const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
    if (!el) return 'none';
    const cls = (typeof el.className === 'string' && el.className) ? '.' + el.className.split(' ')[0] : '';
    return (el.id ? '#' + el.id : el.tagName.toLowerCase()) + cls;
  }

  /** لو الطبقة مش موجودة في الـHTML لأي سبب، بنعملها ونربطها بنفسنا */
  function ensureSwipeLayer() {
    const stage = document.getElementById('watchStage');
    if (!stage) return null;
    let layer = document.getElementById('swipeLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'swipeLayer';
      layer.className = 'swipe-layer';
      layer.setAttribute('aria-hidden', 'true');
      stage.appendChild(layer);
    }
    if (!layer.dataset.wired) {
      layer.dataset.wired = '1';
      layer.addEventListener('wheel', onLayerWheel, { passive: false });
      /* v219: كليك بالماوس على الطبقة = تشغيل/إيقاف (الماوس مكانش بيعمل حاجة غير السكرول) */
      layer.addEventListener('click', () => {
        if (!swipeOn() || !route || route.view !== 'watch') return;
        const play = document.getElementById('stageBigPlay');
        if (play && !play.hidden) { play.click(); return; }
        togglePlayer();
      });
      layer.addEventListener('touchstart', swipeTouchStart, { passive: true });
      layer.addEventListener('touchmove', swipeTouchMove, { passive: false });
      layer.addEventListener('touchend', swipeTouchEnd, { passive: true });
      layer.addEventListener('touchcancel', swipeTouchCancel, { passive: true });
    }
    let diag = document.getElementById('swipeDiag');
    if (!diag) {
      diag = document.createElement('div');
      diag.id = 'swipeDiag';
      diag.className = 'swipe-diag';
      diag.setAttribute('aria-live', 'polite');
      stage.appendChild(diag);
    }
    return layer;
  }

  function syncSwipeLayer() {
    const layer = ensureSwipeLayer();
    if (!layer) return;
    const armed = !!(swipeOn() && route && route.view === 'watch');
    layer.hidden = !armed;
    if (armed) {
      SWIPE_DIAG.top = swipeTopAtCentre();
      swipeDiagPaint();
      if (!SWIPE_DIAG.timer) {
        SWIPE_DIAG.timer = setInterval(() => {
          if (!(swipeOn() && route && route.view === 'watch')) {
            clearInterval(SWIPE_DIAG.timer);
            SWIPE_DIAG.timer = 0;
            swipeDiagPaint();
            return;
          }
          SWIPE_DIAG.top = swipeTopAtCentre();
          swipeDiagPaint();
        }, 1500);
      }
    } else {
      swipeDiagPaint();
    }
  }

  /** لُبّ الحركة — واحد للطبقة وواحد احتياطي على الصفحة */
  function swipeWheelCore(ev) {
    if (!swipeOn() || !route || route.view !== 'watch') return false;
    /* v205: نفس حدث الـwheel بيوصل من window (capture) ومن document — بننفّذه مرة واحدة بس،
       وإلا إيماءة واحدة تنقّل ريلين (كانت بتعمل قفزة رايح جاي) */
    if (ev.__fraHandled) return true;
    ev.__fraHandled = true;
    const dx = Number(ev.deltaX || 0);
    const dy = Number(ev.deltaY || 0);
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (!ev.__fraCounted) {
      ev.__fraCounted = true;
      SWIPE_DIAG.wheel += 1;
    }
    if (Math.max(adx, ady) >= 4) {
      SWIPE_DIAG.last = (adx > ady ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑')) + ' ' + Math.round(Math.max(adx, ady)) + 'px';
    }
    swipeDiagPaint();
    if (Math.max(adx, ady) < 4) return false;
    if (ev.cancelable) ev.preventDefault();
    if (Date.now() < SWIPE.lockUntil) return true;
    if (adx > ady) {
      SWIPE.accX += dx;
      if (Math.abs(SWIPE.accX) >= 70) swipeFire(1);
    } else {
      /* v207: زي ما هو طالب بالحرف — عجلة لتحت (deltaY موجب) = الريل التالي، ولفوق = اللي قبله */
      SWIPE.accY += dy;
      if (Math.abs(SWIPE.accY) >= 70) swipeFire(dy > 0 ? 1 : -1);
    }
    clearTimeout(SWIPE.resetTimer);
    SWIPE.resetTimer = setTimeout(() => { SWIPE.accX = 0; SWIPE.accY = 0; }, 400);
    return true;
  }

  /** v199: الوضع شغال على شاشة الريل كلها — ماعدا خانات الكتابة والقوايم */
  const SWIPE_SKIP = 'input, textarea, select, [contenteditable="true"], [contenteditable=""], .swipe-skip';

  function swipeSkipped(ev) {
    const t = ev && ev.target;
    return !!(t && t.closest && t.closest(SWIPE_SKIP));
  }

  function onSwipeWheel(ev) {
    if (!swipeOn() || !route || route.view !== 'watch') return;
    if (swipeSkipped(ev)) return;            // عايز يكتب أو يختار: سيبله السكرول
    swipeWheelCore(ev);
  }

  function onLayerWheel(ev) { swipeWheelCore(ev); }

  function swipeTouchStart(ev) {
    if (!swipeOn() || !route || route.view !== 'watch') return;
    /* v219: نفس اللمسة بتوصل من الطبقة ومن document — بنعالجها مرة واحدة،
       وإلا دوسة واحدة بتقلب التشغيل مرتين (تشغيل ثم إيقاف) ومابانش حاجة */
    if (ev.__fraTouchHandled) return;
    ev.__fraTouchHandled = true;
    if (swipeSkipped(ev)) { SWIPE.skip = true; return; }
    SWIPE.skip = false;
    const t = (ev.touches || [])[0];
    if (!t) return;
    SWIPE.sx = t.clientX; SWIPE.sy = t.clientY;
  }

  function swipeTouchMove(ev) {
    if (!swipeOn() || !route || route.view !== 'watch') return;
    if (ev.__fraTouchMoveHandled) return;
    ev.__fraTouchMoveHandled = true;
    if (SWIPE.skip || swipeSkipped(ev)) return;
    if (ev.cancelable) ev.preventDefault(); // المود شغال: الصفحة ما تتسكرولش
    const t = (ev.touches || [])[0];
    if (!t) return;
    const dx = t.clientX - SWIPE.sx;
    const dy = t.clientY - SWIPE.sy;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    SWIPE_DIAG.touch += 1;
    if (Math.max(adx, ady) >= 4) {
      SWIPE_DIAG.last = (adx > ady ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑')) + ' ' + Math.round(Math.max(adx, ady)) + 'px';
    }
    swipeDiagPaint();
    if (Math.max(adx, ady) < 50) return;
    SWIPE.sx = t.clientX; SWIPE.sy = t.clientY;
    swipeFire(adx > ady ? 1 : -1);
  }

  function swipeTouchEnd(ev) {
    if (!swipeOn()) return;
    if (ev.__fraTouchHandled) return;
    ev.__fraTouchHandled = true;
    if (SWIPE.skip) { SWIPE.skip = false; return; }
    if (swipeSkipped(ev)) return;
    const t = (ev.changedTouches || [])[0];
    if (!t) return;
    const dx = t.clientX - SWIPE.sx;
    const dy = t.clientY - SWIPE.sy;
    SWIPE_DIAG.touch += 1;
    swipeDiagPaint();
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) {
      /* دوسة من غير سحب = تشغيل/إيقاف (زي إنستجرام)، ولو المشغل لسه مقفول = زرار التشغيل */
      const play = document.getElementById('stageBigPlay');
      if (play && !play.hidden) { play.click(); return; }
      togglePlayer();
      return;
    }
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    swipeFire(Math.abs(dx) > Math.abs(dy) ? 1 : -1);
  }

  function swipeTouchCancel() { SWIPE.sx = 0; SWIPE.sy = 0; }

  /* ===== إدارة التاجات ===== */
  function renderTagManager() {
    const tags = F.tagList(state.entries, state.tagMeta);
    els.tagManagerList.innerHTML = '';
    if (!tags.length) {
      const p = document.createElement('p');
      p.className = 'rail-empty';
      p.textContent = 'مفيش تاجات لسه — ضيف ريل بتاج الأول.';
      els.tagManagerList.appendChild(p);
      return;
    }
    tags.forEach((t) => {
      const row = document.createElement('div');
      row.className = 'tag-row';
      row.dataset.tag = t.tag;
      row.style.setProperty('--tc', t.color);

      const head = document.createElement('div');
      head.className = 'tag-row-head';
      const dot = document.createElement('span');
      dot.className = 'tag-dot';
      dot.setAttribute('aria-hidden', 'true');
      const name = document.createElement('input');
      name.type = 'text';
      name.value = t.tag;
      name.dataset.rename = t.tag;
      name.setAttribute('aria-label', 'اسم التاج');
      name.className = 'tag-name-input';
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = t.count + ' ريل';
      head.appendChild(dot);
      head.appendChild(name);
      head.appendChild(count);
      row.appendChild(head);

      // الأب (v87): تاج تحت تاج — الفلتر بالأب بيشمل الأبناء
      const parentRow = document.createElement('div');
      parentRow.className = 'tag-parent-row';
      const pLabel = document.createElement('span');
      pLabel.className = 'tag-parent-label';
      pLabel.textContent = L('تحت', 'Under');
      const pSel = document.createElement('select');
      pSel.className = 'tag-parent-select';
      pSel.setAttribute('aria-label', L('التاج الأب', 'Parent tag'));
      const noneOpt = document.createElement('option');
      noneOpt.value = '';
      noneOpt.textContent = L('بدون أب', 'No parent');
      pSel.appendChild(noneOpt);
      const curParent = F.tagParent(state.tagMeta, t.tag);
      const descendants = new Set(F.tagDescendants(state.tagMeta, t.tag));
      tags.forEach((other) => {
        if (F.tagKey(other.tag) === F.tagKey(t.tag)) return;
        if (descendants.has(F.tagKey(other.tag))) return; // منع الدواير
        const o = document.createElement('option');
        o.value = other.tag;
        o.textContent = other.tag;
        pSel.appendChild(o);
      });
      pSel.value = curParent;
      pSel.addEventListener('change', () => {
        const val = pSel.value;
        state.tagMeta = F.withTagMeta(state.tagMeta, t.tag, { parent: val || '' });
        save();
        renderTagManager();
        renderSidebar();
        if (route.view === 'grid') renderGrid();
        else if (route.view === 'search') renderSearch();
      });
      parentRow.appendChild(pLabel);
      parentRow.appendChild(pSel);
      row.appendChild(parentRow);

      const swatches = document.createElement('div');
      swatches.className = 'swatches';
      F.TAG_PALETTE.forEach((color) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch' + (String(color).toLowerCase() === String(t.color).toLowerCase() ? ' is-active' : '');
        b.style.setProperty('--sw', color);
        b.dataset.color = color;
        b.setAttribute('aria-label', 'لون ' + color);
        swatches.appendChild(b);
      });
      row.appendChild(swatches);

      const actions = document.createElement('div');
      actions.className = 'tag-row-actions';
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'btn ghost small';
      pin.dataset.pin = '1';
      pin.setAttribute('aria-pressed', t.pinned ? 'true' : 'false');
      pin.textContent = t.pinned ? '★ مثبّت' : '☆ ثبّت';
      const hide = document.createElement('button');
      hide.type = 'button';
      hide.className = 'btn ghost small';
      hide.dataset.hide = '1';
      hide.setAttribute('aria-pressed', t.hidden ? 'true' : 'false');
      hide.textContent = t.hidden ? 'مخفي' : 'إخفاء';
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn ghost small danger';
      del.dataset.del = '1';
      del.textContent = 'حذف';
      const merge = document.createElement('button');
      merge.type = 'button';
      merge.className = 'btn ghost small';
      merge.dataset.merge = '1';
      merge.textContent = L('دمج في…', 'Merge into…');
      actions.appendChild(pin);
      actions.appendChild(hide);
      actions.appendChild(merge);
      actions.appendChild(del);
      row.appendChild(actions);
      els.tagManagerList.appendChild(row);
    });
  }

  function openTagManager() {
    renderTagManager();
    els.tagManager.hidden = false;
    if (window.matchMedia('(max-width: 860px)').matches) openRailDrawer();
    els.tagManager.scrollIntoView({ block: 'nearest' });
  }

  function setRailTab(name) {
    railTab = name;
    $$('#railTabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false'));
    $$('.rail-panel[data-panel]').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === name));
  }

  function openRailDrawer() {
    els.rail.classList.add('is-open');
    setRailTab(railTab || 'views');
    els.railBackdrop.hidden = false;
    els.railToggle.setAttribute('aria-expanded', 'true');
  }

  function closeRailDrawer() {
    els.rail.classList.remove('is-open');
    els.railBackdrop.hidden = true;
    els.railToggle.setAttribute('aria-expanded', 'false');
  }

  /* ===== تعديل ===== */
  function openEdit(id) {
    const entry = findEntry(id);
    if (!entry) return;
    if (route.view !== 'watch' || route.id !== id) { pendingEditId = id; navigateTo('#/watch/' + id); return; }
    editState = { id, poster: posters.get(id) || null, clear: false, file: '' };
    els.editUrl.value = entry.url;
    els.editTitleInput.value = entry.title || '';
    editTags.set(entry.tags || []);
    els.editPoster.value = '';
    els.editPosterFile.value = '';
    els.editPosterHint.textContent = '';
    if (els.editPosterFetch) els.editPosterFetch.textContent = 'جيب من ' + (sourceInfo(entry).key === 'youtube' ? 'يوتيوب' : 'فيسبوك');
    if (editState.poster) { els.editPosterPreview.src = editState.poster; els.editPosterPreview.hidden = false; }
    else { els.editPosterPreview.removeAttribute('src'); els.editPosterPreview.hidden = true; }
    els.watchEditor.hidden = false;
    els.watchEditor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => els.editTitleInput.focus(), 120);    if (els.editHistory) {
      const n = Array.isArray(entry.history) ? entry.history.length : 0;
      els.editHistory.hidden = !n;
      els.editHistory.textContent = n ? L('استرجع النسخة اللي قبل كده (' + n + ')', 'Restore previous version (' + n + ')') : '';
    }
  }


  async function saveEdit(ev) {
    ev.preventDefault();
    const entry = findEntry(editState.id);
    if (!entry) return;
    const info = F.normalizeUrl(els.editUrl.value);
    if (!info.ok) { els.editPosterHint.textContent = 'الرابط مش صالح.'; els.editPosterHint.className = 'hint bad'; return; }
    if (state.entries.some((e) => e.url === info.url && e.id !== entry.id)) {
      els.editPosterHint.textContent = 'فيه ريل تاني محفوظ بنفس الرابط.';
      els.editPosterHint.className = 'hint bad';
      return;
    }
    pushEntryHistory(entry);
    entry.url = info.url;
    entry.kind = info.kind;
    entry.titleTyped = !!els.editTitleInput.value.trim();
    entry.title = els.editTitleInput.value.trim() || F.deriveTitle(info);
    entry.tags = editTags.get();
    entry.updatedAt = new Date().toISOString();
    save();
    els.watchEditor.hidden = true;

    if (editState.file) await setPoster(entry.id, editState.file);
    else if (editState.clear) await setPoster(entry.id, '');
    else if (els.editPoster.value.trim()) {
      const poster = await fetchPoster(els.editPoster.value.trim());
      if (poster) await setPoster(entry.id, poster);
      else toast('مقدرتش أجيب الصورة من الرابط ده.', 'warn');
    }
    refreshCurrentView();
    toast('اتعدّل.', 'ok');
  }

  function deleteEntry(id) {
    const entry = findEntry(id);
    if (!entry) return;
    // v171: لو بتحذف من صفحة الريل، بنروح للريل اللي بعده في نفس القائمة مش لشاشة فاضية
    const wasWatching = route.view === 'watch' && route.id === id;
    let nextId = '';
    if (wasWatching) {
      const ids = navIds(entry);
      const idx = ids.indexOf(id);
      if (idx !== -1 && ids.length > 1) nextId = ids[idx + 1] || ids[idx - 1] || '';
      if (nextId === id) nextId = '';
    }
    F.moveToTrash(state, id, new Date().toISOString());
    // v139: الحذف لازم يتعلّم بتومبستون، وإلا المزامنة بتنزّل الريل تاني بعد دقيقة
    addTombstone(id);
    save();
    updateTrashBadge();
    if (wasWatching) { if (nextId) navigateTo('#/watch/' + nextId); else navigateTo('#/'); }
    else if (route.view === 'trash') renderTrash();
    else renderGrid();
    toast(L('اتحذف: ' + (entry.title || 'ريل') + ' — في السلة', 'Deleted: ' + (entry.title || 'reel') + ' — in the trash'), 'warn', 8000).action(L('تراجع', 'Undo'), () => {
      F.restoreFromTrash(state, id);
      removeTombstone(id);
      save();
      updateTrashBadge();
      refreshCurrentView();
    });
  }

  /* ===== سلة المحذوفات (v84) ===== */
  function updateTrashBadge() {
    const n = F.trashCount(state);
    const count = document.querySelector('.rail-trash .count');
    if (count) count.textContent = n ? String(n) : '';
    const btn = document.querySelector('.rail-trash');
    if (btn) btn.classList.toggle('has-items', n > 0);
  }

  function renderTrash() {
    if (!els.trashList) return;
    purgeOldTrash(false);
    const rows = Array.isArray(state.trash) ? state.trash : [];
    els.trashList.innerHTML = '';
    if (!rows.length) {
      els.trashEmpty.hidden = true;
      const p = document.createElement('li');
      p.className = 'trash-empty';
      p.textContent = L('السلة فاضية. أي ريل تحذفه هييجي هنا ويقعد ٣٠ يوم قبل ما يتمسح نهائي.', 'The trash is empty. Deleted reels stay here for 30 days before they are gone for good.');
      els.trashList.appendChild(p);
    } else {
      els.trashEmpty.hidden = false;
      rows.forEach((row) => {
        const e = row.entry;
        const li = document.createElement('li');
        li.className = 'trash-row';
        li.dataset.id = e.id;
        const poster = posterFor(e);
        const thumb = document.createElement(poster ? 'img' : 'span');
        thumb.className = 'trash-thumb';
        if (poster) { thumb.src = poster; thumb.alt = ''; }
        else thumb.innerHTML = ICON_FILM;
        const body = document.createElement('div');
        body.className = 'trash-body';
        const title = document.createElement('span');
        title.className = 'trash-title';
        title.textContent = e.title || 'ريل';
        const meta = document.createElement('span');
        meta.className = 'trash-meta muted small';
        const at = row.deletedAt ? F.formatDate(row.deletedAt) : '';
        meta.textContent = (e.tags || []).join('، ') ? (e.tags || []).join('، ') + ' · ' + at : at;
        body.appendChild(title);
        body.appendChild(meta);
        const acts = document.createElement('div');
        acts.className = 'trash-acts-row';
        const restore = document.createElement('button');
        restore.type = 'button';
        restore.className = 'btn ghost small';
        restore.textContent = L('رجّعه', 'Restore');
        restore.addEventListener('click', () => {
          const back = F.restoreFromTrash(state, e.id);
          if (!back) { toast(L('الريل ده رجع بالفعل.', 'That reel is already back.'), 'warn'); return; }
          removeTombstone(e.id);
          save();
          updateTrashBadge();
          renderTrash();
          toast(L('رجع الأرشيف: ' + (back.title || 'ريل'), 'Restored: ' + (back.title || 'reel')), 'ok', 4000);
        });
        const kill = document.createElement('button');
        kill.type = 'button';
        kill.className = 'btn ghost small danger';
        kill.textContent = L('امسح نهائي', 'Delete forever');
        kill.addEventListener('click', async () => {
          if (!(await swConfirm({ title: L('تمسحه نهائي؟', 'Delete forever?'), text: L('مش هينفع ترجّعه بعد كده.', 'This cannot be undone.'), confirmText: L('امسح نهائي', 'Delete forever') }))) return;
          state.trash = (state.trash || []).filter((r) => !(r.entry && r.entry.id === e.id));
          addTombstone(e.id);
          void setPoster(e.id, '');
          void idb.del(ART_STORE, e.id);
          void idb.del(SNAP_STORE, e.id);
          save();
          updateTrashBadge();
          renderTrash();
          toast(L('اتمسح نهائي.', 'Deleted for good.'), 'warn', 4000);
        });
        acts.appendChild(restore);
        acts.appendChild(kill);
        li.appendChild(thumb);
        li.appendChild(body);
        li.appendChild(acts);
        els.trashList.appendChild(li);
      });
    }
    const st = F.backupStatus(state.meta, new Date().toISOString());
    if (els.trashNote) {
      els.trashNote.textContent = L('بيتمسح تلقائي بعد ' + F.TRASH_DAYS + ' يوم.' + (st.lastBackupAt ? ' آخر نسخة احتياطية: ' + F.formatDate(st.lastBackupAt) : ''), 'Rows are removed automatically after ' + F.TRASH_DAYS + ' days.');
    }
  }

  function purgeOldTrash(announce) {
    const gone = F.purgeTrash(state, F.TRASH_DAYS, new Date().toISOString());
    if (!gone.length) return 0;
    gone.forEach((row) => {
      const id = row.entry && row.entry.id;
      if (!id) return;
      addTombstone(id);
      void setPoster(id, '');
      void idb.del(ART_STORE, id);
      void idb.del(SNAP_STORE, id);
    });
    save();
    updateTrashBadge();
    if (announce) toast(L('اتمسح ' + gone.length + ' من السلة (عدّى عليهم ٣٠ يوم).', gone.length + ' old trash rows were removed.'), 'warn', 5000);
    return gone.length;
  }

  async function emptyTrash() {
    const n = F.trashCount(state);
    if (!n) { toast(L('السلة فاضية.', 'The trash is empty.'), 'warn'); return; }
    if (!(await swConfirm({ title: L('تفريغ السلة؟', 'Empty the trash?'), text: L('هيتمسح ' + n + ' ريل نهائي مع مصغراتهم.', n + ' reels and their thumbnails are deleted for good.'), confirmText: L('فرّغ السلة', 'Empty trash') }))) return;
    const rows = (state.trash || []).slice();
    rows.forEach((row) => {
      const id = row.entry && row.entry.id;
      if (!id) return;
      addTombstone(id);
      void setPoster(id, '');
      void idb.del(ART_STORE, id);
      void idb.del(SNAP_STORE, id);
    });
    state.trash = [];
    save();
    updateTrashBadge();
    renderTrash();
    toast(L('اتفرّغت السلة.', 'Trash emptied.'), 'warn', 5000);
  }

  /* ===== تذكير النسخة الاحتياطية (v84) ===== */
  function updateBackupBar() {
    if (!els.backupBar) return;
    const st = F.backupStatus(state.meta, new Date().toISOString());
    const show = state.entries.length > 0 && st.due;
    els.backupBar.hidden = !show;
    if (!show || !els.backupBarText) return;
    let line;
    if (!st.lastBackupAt) line = L('ماخدتش نسخة احتياطية لسه — كل حاجة على المتصفح ده بس.', 'No backup yet — everything lives in this browser only.');
    else if (st.days <= 0) line = L('آخر نسخة احتياطية النهاردة.', 'Last backup was today.');
    else line = L('آخر نسخة احتياطية من ' + st.days + ' يوم.', 'Last backup was ' + st.days + ' days ago.');
    els.backupBarText.textContent = line;
  }

  function snoozeBackup(days) {
    state.meta = state.meta || {};
    state.meta.backupSnoozeUntil = new Date(Date.now() + (Number(days) || 7) * 86400000).toISOString();
    save();
    updateBackupBar();
    toast(L('هفتكرك تاني بعد ' + (Number(days) || 7) + ' يوم.', 'I will remind you again in ' + (Number(days) || 7) + ' days.'), 'ok', 3500);
  }

  function toggleFav(id) {
    const entry = findEntry(id);
    if (!entry) return;
    entry.fav = !entry.fav;
    entry.updatedAt = new Date().toISOString();
    save();
    refreshCurrentView();
  }

  /* ===== استيراد/تصدير ===== */
  async function collectPosters() {
    const postersOut = {};
    for (const [id, rec] of thumbBlobs.entries()) {
      if (rec && rec.blob) postersOut[id] = await blobToDataUrl(rec.blob);
    }
    return postersOut;
  }

  async function collectArticles() {
    const out = {};
    const stored = await idb.all(ART_STORE);
    stored.forEach((a, id) => { out[id] = a; });
    state.entries.forEach((e) => {
      const rec = F.articleRecord(e);
      if (rec) out[e.id] = rec;
    });
    return out;
  }

  /* ===== v212: تصدير HTML — صفحة واحدة تشتغل من غير نت ===== */
  function htmlEscape(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function exportHtml(entries, title) {
    const list = (entries || []).slice();
    if (!list.length) { toast(L('مفيش ريلز تتصدّر.', 'Nothing to export.'), 'warn', 3000); return null; }
    const cards = list.map((e) => {
      const tags = (e.tags || []).map((t) => '<span class="tag">' + htmlEscape(t) + '</span>').join('');
      const notes = (e.comments || []).map((c) => '<li>' + (Number(c.t) > 0 ? '<b>' + fmtClock(c.t) + '</b> ' : '') + htmlEscape(c.text) + '</li>').join('');
      return '<article><h2>' + htmlEscape(e.title || e.url) + '</h2>' +
        '<p class="meta">' + htmlEscape(F.formatDate(e.createdAt || '')) + '</p>' +
        '<p><a href="' + htmlEscape(e.url) + '" target="_blank" rel="noopener noreferrer">' + htmlEscape(e.url) + '</a></p>' +
        (tags ? '<p class="tags">' + tags + '</p>' : '') +
        (notes ? '<ul class="notes">' + notes + '</ul>' : '') + '</article>';
    }).join('\n');
    const html = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>' + htmlEscape(title || 'أرشيف الريلز') + '</title>' +
      '<style>body{font-family:system-ui,Segoe UI,Arial;margin:24px;background:#0f1117;color:#e8ecf4;line-height:1.8}' +
      'article{border:1px solid #2a3140;border-radius:12px;padding:14px;margin:0 0 14px}h2{font-size:17px;margin:0 0 6px}' +
      '.meta{color:#8b93a3;font-size:12px;margin:0 0 6px}a{color:#7aa2ff;word-break:break-all}' +
      '.tag{display:inline-block;background:#1b2230;border-radius:999px;padding:2px 8px;margin:0 4px 4px 0;font-size:12px}' +
      '.notes{margin:8px 0 0;padding-inline-start:18px;font-size:13px}</style>' +
      '<h1>' + htmlEscape(title || 'أرشيف الريلز') + ' <small>(' + list.length + ')</small></h1>' + cards + '</html>';
    const name = 'fb-reels-' + (title ? title.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 30) : 'all') + '-' + todayStamp() + '.html';
    download(name, html, 'text/html;charset=utf-8');
    toast(L('اتنزّلت صفحة HTML فيها ' + list.length + ' ريل.', 'Exported an HTML page with ' + list.length + ' reels.'), 'ok', 4000);
    return name;
  }

  async function exportJson() {
    const payload = F.buildBackup(state, { posters: await collectPosters(), articles: await collectArticles() });
    download('fb-reels-' + todayStamp() + '.json', JSON.stringify(payload, null, 2));
    state.meta = state.meta || {};
    state.meta.lastBackupAt = new Date().toISOString();
    state.meta.lastBackupCount = state.entries.length;
    state.meta.backupSnoozeUntil = '';
    save();
    updateBackupBar();
    toast(L('اتنزّلت نسخة كاملة: ' + payload.entries.length + ' ريل + ' + payload.folders.length + ' فولدر + الإعدادات والمقالات.', 'Full backup saved: ' + payload.entries.length + ' reels, ' + payload.folders.length + ' folders, settings and articles.'), 'ok', 6500);
    return payload;
  }

  function applyBackupParts(data, opts) {
    const o = opts || {};
    const res = F.mergeEntries(state.entries, data.entries);
    state.entries = res.entries.map(F.migrateEntry);
    if (Object.keys(data.tagMeta || {}).length) state.tagMeta = Object.assign({}, state.tagMeta, data.tagMeta);
    if (o.settings !== false) {
      if (data.folders.length) state.folders = mergeColl(state.folders, data.folders);
      if (data.sections.length) state.sections = mergeColl(state.sections, data.sections);
      if (data.prefs && typeof data.prefs === 'object') {
        const keep = {};
        ['theme', 'sort', 'view', 'sidebar', 'resClosed', 'tagMode'].forEach((k) => { if (k in data.prefs) keep[k] = data.prefs[k]; });
        state.prefs = Object.assign({}, state.prefs, keep);
      }
      if (data.meta && data.meta.lastBackupAt) {
        state.meta = state.meta || {};
        if (!state.meta.lastBackupAt || String(data.meta.lastBackupAt) > String(state.meta.lastBackupAt)) state.meta.lastBackupAt = data.meta.lastBackupAt;
      }
      if (data.trash && data.trash.length) {
        const have = new Set((state.trash || []).map((r) => r.entry && r.entry.id));
        const add = data.trash.filter((r) => r && r.entry && !have.has(r.entry.id));
        state.trash = add.concat(state.trash || []).slice(0, F.TRASH_LIMIT);
      }
    }
    return res;
  }

  function mergeColl(current, incoming) {
    const out = (current || []).slice();
    (incoming || []).forEach((c) => { if (c && c.id && c.name && !out.some((x) => x.id === c.id)) out.push(c); });
    return out;
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { toast('الملف ده مش JSON صالح.', 'bad'); return; }
      await importBackupData(data);
    };
    reader.readAsText(file);
  }

  async function importBackupData(data) {
    {
      const parsed = F.readBackup(data);
      if (!parsed.ok) { toast(L('الملف مفيهوش ريلز.', 'That file has no reels.'), 'bad'); return; }
      const res = applyBackupParts(parsed);
      save();
      // المقالات
      let arts = 0;
      for (const [id, a] of Object.entries(parsed.articles || {})) {
        const entry = findEntry(id);
        if (!entry) continue;
        entry.article = Object.assign({}, a);
        persistArticle(entry);
        arts += 1;
      }
      // المصغرات
      let postersN = 0;
      for (const [id, dataUrl] of Object.entries(parsed.posters || {})) {
        if (findEntry(id) && typeof dataUrl === 'string' && dataUrl.startsWith('data:image')) {
          try { await setPoster(id, await dataUrlToBlob(dataUrl)); postersN += 1; } catch (e) { /* تجاهل */ }
        }
      }
      refreshCurrentView();
      updateTrashBadge();
      updateBackupBar();
      const bits = [L('اتضاف ' + res.added + ' ريل', res.added + ' reels added')];
      if (res.skipped) bits.push(L('اتخطى ' + res.skipped, res.skipped + ' skipped'));
      if (arts) bits.push(L(arts + ' مقالة', arts + ' articles'));
      if (postersN) bits.push(L(postersN + ' مصغرة', postersN + ' thumbnails'));
      if (parsed.folders.length || parsed.sections.length) bits.push(L('فولدرات وأقسام', 'folders and sections'));
      toast(bits.join(' · '), res.added || arts ? 'ok' : 'warn', 7000);
      return { added: res.added, skipped: res.skipped, articles: arts, posters: postersN };
    }
  }

  function loadDemo() {
    const res = F.mergeEntries(state.entries, DEMO);
    state.entries = res.entries.map(F.migrateEntry);
    save();
    if (route.view === 'add') navigateTo('#/');
    refreshCurrentView();
    if (!res.added) { toast('الأمثلة موجودة بالفعل.', 'warn'); return; }
    toast('اتضافت ' + res.added + ' أمثلة.', 'ok');
    fetchMissingPosters();
  }

  async function wipeAll() {
    if (!state.entries.length) { toast('الأرشيف فاضي أصلاً.', 'warn'); return; }
    if (!(await swConfirm({ title: L('هتمسح كل الأرشيف؟', 'Delete the whole archive?'), text: L('هيتحذف ' + state.entries.length + ' ريل والمصغرات.', state.entries.length + ' reels and their thumbnails will be deleted.'), confirmText: L('امسح كل حاجة', 'Delete everything') }))) return;
    const backup = state.entries.slice();
    state.entries = [];
    state.trash = [];
    thumbBlobs.forEach((rec, k) => { if (rec.url) URL.revokeObjectURL(rec.url); void idb.del(IDB_STORE, k); });
    thumbBlobs.clear();
    posters.clear();
    void idb.all(ART_STORE).then((m) => m.forEach((v, k) => idb.del(ART_STORE, k)));
    void idb.all(SNAP_STORE).then((m) => m.forEach((v, k) => idb.del(SNAP_STORE, k)));
    save();
    updateTrashBadge();
    navigateTo('#/');
    toast('اتمسح كله.', 'warn', 8000).action('تراجع', () => {
      state.entries = backup;
      save();
      renderGrid();
    });
  }

  /* ===== مكوّن إدخال التاجات (chips) ===== */
  function makeTagInput(chipsEl, inputEl) {
    let tags = [];
    function render() {
      chipsEl.innerHTML = '';
      tags.forEach((tag) => {
        const chip = document.createElement('span');
        chip.className = 'tag-chip';
        chip.style.setProperty('--tc', F.tagColor(state.tagMeta, tag));
        const text = document.createElement('span');
        text.textContent = tag;
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'x';
        x.setAttribute('aria-label', 'شيل التاج ' + tag);
        x.textContent = '×';
        x.addEventListener('click', () => { tags = tags.filter((t) => t !== tag); render(); inputEl.focus(); });
        chip.appendChild(text);
        chip.appendChild(x);
        chipsEl.appendChild(chip);
      });
    }
    function add(raw) {
      const parsed = F.parseTags(String(raw || ''));
      parsed.forEach((t) => { if (!tags.some((x) => F.tagKey(x) === F.tagKey(t))) tags.push(t); });
      render();
    }
    function commit() {
      const value = inputEl.value.trim();
      if (!value) return;
      add(value);
      inputEl.value = '';
    }
    inputEl.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ',' || ev.key === '،') { ev.preventDefault(); commit(); }
      else if (ev.key === 'Backspace' && !inputEl.value && tags.length) { tags.pop(); render(); }
    });
    inputEl.addEventListener('blur', commit);
    return {
      get: () => tags.slice(),
      set(next) { tags = F.parseTags(next || []); render(); },
      add,
      commit
    };
  }

  let composerTags = null;
  let editTags = null;

  /* ===== إظهار/إخفاء الفورم ===== */
  function setComposer(open, focus) {
    if (open) {
      if (route.view !== 'add') navigateTo('#/add');
      else renderAddPage();
      if (focus) setTimeout(() => { try { els.url.focus({ preventScroll: true }); } catch (e) {} }, 180);
    } else if (route.view === 'add') {
      navigateTo('#/');
    }
  }

  /* ===== ربط الأحداث ===== */
  /* ===== v88: الموضوعات (40) ===== */
  let lastClusters = [];

  async function renderTopics() {
    if (!els.topicsList) return;
    const clusters = F.clusterEntries(state.entries, { max: 12 });
    lastClusters = clusters;
    if (els.topicsNote) {
      els.topicsNote.textContent = clusters.length
        ? L(clusters.length + ' موضوع من تاجاتك ودومينات مواردك وكلمات عناوينك.', clusters.length + ' topics from your tags, resource domains and titles.')
        : L('محتاج ريلز أكتر — الموضوع بيظهر لما ريلين على الأقل يشتركوا في تاج أو دومين أو كلمة.', 'Need a few more reels — a topic shows once two share a tag, domain or word.');
    }
    if (els.topicsAi) els.topicsAi.hidden = !aiCfg().key;
    els.topicsList.innerHTML = '';
    clusters.forEach((c) => {
      const card = document.createElement('section');
      card.className = 'topic-card';
      const head = document.createElement('div');
      head.className = 'topic-head';
      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'topic-label';
      label.innerHTML = '<span class="topic-kind">' + esc(c.kind === 'tag' ? '#' : c.kind === 'domain' ? '⧉' : '⌘') + '</span> ' + esc(c.label);
      const count = document.createElement('span');
      count.className = 'muted small';
      count.textContent = c.ids.length + L(' ريل', ' reels');
      head.appendChild(label);
      head.appendChild(count);
      card.appendChild(head);
      const list = document.createElement('div');
      list.className = 'topic-items';
      list.hidden = true;
      c.ids.forEach((id) => {
        const e = findEntry(id);
        if (!e) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'topic-item';
        b.textContent = e.title || 'ريل';
        b.addEventListener('click', () => navigateTo('#/watch/' + id));
        list.appendChild(b);
      });
      label.addEventListener('click', () => { list.hidden = !list.hidden; });
      card.appendChild(list);
      els.topicsList.appendChild(card);
    });
  }

  /** اختياري: دمج وإعادة تسمية الموضوعات بمفتاح Gemini — من غيره المحلي شغال */
  async function refineTopicsWithAi() {
    const cfg = aiCfg();
    if (!cfg.key) { toast(L('محتاج مفتاح Gemini في الإعدادات.', 'Add a Gemini key in Settings first.'), 'warn'); return 0; }
    const clusters = lastClusters.length ? lastClusters : F.clusterEntries(state.entries, { max: 12 });
    if (!clusters.length) return 0;
    const model = cfg.model || 'gemini-2.0-flash';
    const prompt = 'عندي موضوعات في أرشيف ريلز. دمج المتشابه منها وأعطني أسماء عربية قصيرة. رد بـJSON فقط بالشكل: [{"label":"اسم","keys":["tag:..","domain:.."]}].\n' +
      JSON.stringify(clusters.map((c) => ({ key: c.key, label: c.label, count: c.ids.length })));
    try {
      const res = await fetchWithTimeout('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }, 25000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const text = (((j.candidates || [])[0] || {}).content || {}).parts.map((p) => p.text || '').join(' ');
      const m = text.match(/\[[\s\S]*\]/);
      if (!m) throw new Error('رد مش مفهوم');
      const groups = JSON.parse(m[0]);
      const byKey = new Map(clusters.map((c) => [c.key, c]));
      const merged = [];
      groups.forEach((g) => {
        const ids = new Set();
        (g.keys || []).forEach((k) => { const c = byKey.get(k); if (c) c.ids.forEach((id) => ids.add(id)); });
        if (ids.size >= 2) merged.push({ key: 'ai:' + String(g.label || '').slice(0, 40), label: String(g.label || '').slice(0, 40), kind: 'ai', ids: Array.from(ids) });
      });
      if (!merged.length) throw new Error('مفيش مجموعات');
      lastClusters = merged.sort((a, b) => b.ids.length - a.ids.length).slice(0, 12);
      if (els.topicsNote) els.topicsNote.textContent = L('موضوعات مدموجة بالـAI.', 'Topics merged with AI.');
      els.topicsList.innerHTML = '';
      lastClusters.forEach((c) => {
        const card = document.createElement('section');
        card.className = 'topic-card';
        const head = document.createElement('div');
        head.className = 'topic-head';
        head.innerHTML = '<span class="topic-label"><span class="topic-kind">✦</span> ' + esc(c.label) + '</span><span class="muted small">' + c.ids.length + L(' ريل', ' reels') + '</span>';
        card.appendChild(head);
        const list = document.createElement('div');
        list.className = 'topic-items';
        c.ids.forEach((id) => {
          const e = findEntry(id);
          if (!e) return;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'topic-item';
          b.textContent = e.title || 'ريل';
          b.addEventListener('click', () => navigateTo('#/watch/' + id));
          list.appendChild(b);
        });
        card.appendChild(list);
        els.topicsList.appendChild(card);
      });
      toast(L('اتحسّنت الموضوعات بالـAI.', 'Topics refined with AI.'), 'ok', 4000);
      return lastClusters.length;
    } catch (e) {
      toast(L('الـAI مش متاح دلوقتي — الموضوعات المحلية شغالة زي ما هي.', 'AI unavailable — the local topics stay as they are.'), 'warn', 5000);
      return 0;
    }
  }

  /* ===== v88: مزامنة اتجاهين (38) ===== */
  /** v139: تراجع عن الحذف — نشيل العلامة محليًا ومن السحابة كمان */
  function removeTombstone(id) {
    if (!id) return;
    state.tombstones = (state.tombstones || []).filter((t) => String(t.id) !== String(id));
    const api = cloudApi();
    if (api && api.dropTombstone && api.signedIn && api.signedIn()) void api.dropTombstone(id);
  }

  function addTombstone(id) {
    if (!id) return;
    state.tombstones = (state.tombstones || []).filter((t) => t.id !== id);
    state.tombstones.push({ id: id, at: new Date().toISOString() });
    if (state.tombstones.length > 2000) state.tombstones = state.tombstones.slice(-2000);
  }

  async function pullRemoteBackup() {
    const token = cloudToken();
    const cfg = cloudCfg();
    if (!token) throw new Error(L('محتاج توكن GitHub في الإعدادات.', 'A GitHub token is needed in Settings.'));
    let gistId = cfg.gistId;
    if (!gistId) {
      const listRes = await fetchWithTimeout('https://api.github.com/gists?per_page=100', { headers: ghHeaders(token) }, 30000);
      if (!listRes.ok) throw new Error('HTTP ' + listRes.status);
      const list = await listRes.json();
      const hit = (Array.isArray(list) ? list : []).find((g) => g && g.files && g.files['fra-backup.json']);
      if (!hit) throw new Error(L('مفيش نسخة على الحساب ده.', 'No cloud copy on this account.'));
      gistId = hit.id;
    }
    const res = await fetchWithTimeout('https://api.github.com/gists/' + gistId, { headers: ghHeaders(token) }, 30000);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    const file = j && j.files && j.files['fra-backup.json'];
    if (!file) throw new Error(L('الـGist مفيهوش ملف النسخة.', 'That gist has no backup file.'));
    let content = file.content;
    if (file.truncated && file.raw_url) content = await (await fetchWithTimeout(file.raw_url, { headers: ghHeaders(token) }, 30000)).text();
    let json = JSON.parse(content);
    if (json && json.encrypted) {
      const pass = els.setGistPass ? els.setGistPass.value : '';
      if (!pass) throw new Error(L('النسخة مشفرة — اكتب كلمة السر.', 'The cloud copy is encrypted — type the passphrase.'));
      json = JSON.parse(await F.decryptJson(json, pass));
    }
    const parsed = F.readBackup(json);
    if (!parsed.ok) throw new Error(L('النسخة السحابية مش صالحة.', 'The cloud copy is not valid.'));
    return { parsed: parsed, gistId: gistId };
  }

  let pendingSync = null;

  async function syncPreview() {
    if (!els.setSyncOut) return null;
    setHint(els.setSyncOut, L('بقارن المحلي بالسحابة…', 'Comparing local and cloud…'), '');
    try {
      const remote = await pullRemoteBackup();
      const local = { entries: state.entries, tombstones: state.tombstones || [] };
      const merged = F.mergeSync(local, { entries: remote.parsed.entries, tombstones: remote.parsed.tombstones || [] });
      pendingSync = { merged: merged, parsed: remote.parsed, gistId: remote.gistId };
      const s = merged.stats;
      setHint(els.setSyncOut,
        L('هيتضاف عندك ' + s.addedLocal + ' · هيتحدّث ' + s.updatedLocal + ' · هيتشال من عندك ' + s.deletedLocal + ' · هيتدفع للسحابة ' + s.remoteOnly,
          s.addedLocal + ' to add · ' + s.updatedLocal + ' to update · ' + s.deletedLocal + ' to remove · ' + s.remoteOnly + ' to push'),
        merged.changed ? '' : 'good');
      return merged;
    } catch (e) {
      setHint(els.setSyncOut, L('المقارنة فشلت: ', 'Compare failed: ') + ((e && e.message) || e), 'bad');
      return null;
    }
  }

  async function syncApply() {
    if (!els.setSyncOut) return 0;
    if (!pendingSync) {
      const p = await syncPreview();
      if (!p) return 0;
    }
    const merged = pendingSync.merged;
    if (!merged.changed) {
      setHint(els.setSyncOut, L('مفيش أي تغيير — المحلي والسحابة متطابقين.', 'No changes — local and cloud match.'), 'good');
      return 0;
    }
    // نسخة محلية قبل أي كتابة
    const snap = await autoSnapshotNow('pre-sync');
    const token = cloudToken();
    const local = { entries: state.entries, tombstones: state.tombstones || [] };
    const merged2 = F.mergeSync(local, { entries: pendingSync.parsed.entries, tombstones: pendingSync.parsed.tombstones || [] });
    state.entries = merged2.entries.map(F.migrateEntry);
    state.tombstones = merged2.tombstones;
    for (const [id, a] of Object.entries(pendingSync.parsed.articles || {})) {
      const entry = findEntry(id);
      if (!entry) continue;
      entry.article = Object.assign({}, a);
      await persistArticle(entry);
    }
    state.meta = state.meta || {};
    state.meta.lastSyncAt = new Date().toISOString();
    save();
    refreshCurrentView();
    updateTrashBadge();
    await rebuildIndex(true);
    // نرفع النسخة المدمجة (مشفّرة إجباريًا)
    {
      const payload = F.buildBackup(state, { posters: {}, articles: await collectArticles() });
      const up = await uploadBackup(payload, { gistId: pendingSync.gistId, description: 'أرشيف ريلز — مزامنة ' + todayStamp() });
      if (up.ok) {
        setHint(els.setSyncOut, L('اتزامن ✓ (مشفّر) · نسخة محلية قبلها: ' + (snap ? 'أيوه' : 'لأ'), 'Synced ✓ (encrypted)'), 'good');
        toast(L('المزامنة خلصت: اتضاف ' + merged2.stats.addedLocal + ' واتحدّث ' + merged2.stats.updatedLocal + '.', 'Sync done: ' + merged2.stats.addedLocal + ' added, ' + merged2.stats.updatedLocal + ' updated.'), 'ok', 5000);
      } else {
        setHint(els.setSyncOut, L('اتطبّق محليًا بس الرفع اتوقف: ', 'Applied locally but the upload was stopped: ') + syncFailMessage(up.reason), 'bad');
      }
    }
    pendingSync = null;
    return merged2.changed;
  }

  /* ===== v88: فهرس البحث في IndexedDB (37) ===== */
  let searchIdx = null;
  let searchIdxRaw = null;
  let searchIdxStamp = '';
  let idxTimer = 0;

  async function rebuildIndex(force) {
    const stamp = F.indexStamp(state.entries);
    if (!force && searchIdx && searchIdxStamp === stamp) return { built: false, count: searchIdx.count };
    const index = F.buildSearchIndex(state.entries);
    const raw = Object.create(null);
    state.entries.forEach((e) => { raw[e.id] = F.entryIndexText(e); });
    searchIdx = index;
    searchIdxRaw = raw;
    searchIdxStamp = stamp;
    await idb.set(IDX_STORE, 'main', { stamp: stamp, index: index, raw: raw });
    return { built: true, count: index.count };
  }

  function scheduleIndexRebuild() {
    clearTimeout(idxTimer);
    idxTimer = setTimeout(() => { void rebuildIndex(false); }, 1800);
  }

  async function loadIndex() {
    const saved = await idb.get(IDX_STORE, 'main');
    const stamp = F.indexStamp(state.entries);
    if (saved && saved.stamp === stamp && saved.index && saved.index.v === 1) {
      searchIdx = saved.index;
      searchIdxRaw = saved.raw || Object.create(null);
      searchIdxStamp = stamp;
      return { fromCache: true, count: searchIdx.count };
    }
    return await rebuildIndex(true);
  }

  /** بترتب نتايج البحث بالفهرس؛ لو مش جاهز بترجّع null */
  function indexedHits(text) {
    if (!searchIdx || !text || !String(text).trim()) return null;
    const hits = F.searchIndex(searchIdx, text, { raw: searchIdxRaw || {}, limit: 3000 });
    return hits;
  }

  function applyIndexToList(list, text) {
    const hits = indexedHits(text);
    if (!hits) return null;
    if (!hits.length) return [];
    const order = new Map();
    const snips = new Map();
    hits.forEach((h, i) => { order.set(h.id, i); if (h.snippet) snips.set(h.id, h.snippet); });
    lastSearchSnippets = snips;
    return list.filter((e) => order.has(e.id)).sort((a, b) => order.get(a.id) - order.get(b.id));
  }

  let lastSearchSnippets = new Map();

  /* ===== v88: ترانكسكريبت يوتيوب (39) ===== */
  const transcripts = new Map(); // id -> {text, lang, source, at, chars}
  const TR_CFG_KEY = 'fra.tr.v1';

  function trCfg() { return readJsonLS(TR_CFG_KEY); }
  function setTrCfg(next) { writeJsonLS(TR_CFG_KEY, next); }

  async function loadTranscripts() {
    const all = await idb.all(TR_STORE);
    all.forEach((v, id) => {
      if (!v || !v.text) return;
      transcripts.set(id, v);
      const e = findEntry(id);
      if (e) e.transcriptText = v.text;
    });
    return all.size;
  }

  async function saveTranscript(entry, raw, source, lang) {
    if (!entry) return false;
    const parsed = F.parseCaptionText(F.stripJinaWrapper(raw));
    if (!parsed.text) { toast(L('النص ده فاضي — مفيش كلام أتحفظ.', 'That text is empty.'), 'warn'); return false; }
    if (/^URL Source:|^Title:\s*$/m.test(parsed.text) && parsed.text.length < 200) {
      toast(L('ده مش ترانكسكريبت — ده غلاف صفحة.', 'That is a page wrapper, not a transcript.'), 'warn', 5000);
      return false;
    }
    const rec = { text: parsed.text, lang: lang || '', source: source || 'manual', at: Date.now(), chars: parsed.text.length, cues: parsed.cues, cueList: (parsed.cueList || []).slice(0, 4000) };
    const ok = await idb.set(TR_STORE, entry.id, rec);
    transcripts.set(entry.id, rec);
    entry.transcriptText = rec.text;
    entry.transcript = { lang: rec.lang, source: rec.source, at: rec.at, chars: rec.chars };
    entry.updatedAt = new Date().toISOString();
    save();
    if (!ok) toast(L('اتحفظ في الذاكرة بس — IndexedDB رفض.', 'Kept in memory only — IndexedDB refused.'), 'warn', 5000);
    renderTranscript(entry);
    return true;
  }

  async function clearTranscript(entry) {
    if (!entry) return;
    transcripts.delete(entry.id);
    delete entry.transcriptText;
    delete entry.transcript;
    await idb.del(TR_STORE, entry.id);
    entry.updatedAt = new Date().toISOString();
    save();
    renderTranscript(entry);
  }

  /** سلسلة جلب الترجمة — كل مسار معزول وبيقول سبب فشله */
  async function fetchTranscript(entry) {
    const info = F.normalizeUrl(entry.url);
    if (!info.isYouTube) return { ok: false, reasons: [L('الترانكسكريبت متاح ليوتيوب بس.', 'Transcripts are YouTube only.')] };
    const cfg = trCfg();
    const reasons = [];

    // 1) صفحة يوتيوب عبر jina → مسارات الترجمة
    try {
      const res = await fetchWithTimeout('https://r.jina.ai/' + info.url, { headers: { 'X-Return-Format': 'html' } }, 35000);
      if (!res.ok) reasons.push('jina page HTTP ' + res.status);
      else {
        const html = await res.text();
        const tracks = F.extractCaptionTracks(html);
        const pick = F.pickCaptionTrack(tracks);
        if (!pick) reasons.push(L('مفيش مسارات ترجمة في الصفحة.', 'No caption tracks in the page.'));
        else {
          let got = '';
          try {
            const direct = await fetchWithTimeout(pick.url, {}, 20000);
            if (direct.ok) {
              const txt = await direct.text();
              if (F.looksLikeCaptions(txt)) got = txt;
              else if (F.parseCaptionText(txt).text) reasons.push(L('الرد المباشر مش ترجمة حقيقية.', 'The direct response was not real captions.'));
            }
          } catch (e) { reasons.push(L('تحميل الترجمة مباشرة اتمنع (CORS).', 'Direct caption fetch blocked (CORS).')); }
          if (!got) {
            try {
              const viaJina = await fetchWithTimeout('https://r.jina.ai/' + pick.url, {}, 35000);
              if (viaJina.ok) {
                const txt = await viaJina.text();
                if (F.looksLikeCaptions(txt)) got = F.stripJinaWrapper(txt);
                else reasons.push(L('الترجمة عبر jina مش ترجمة حقيقية (غلاف فاضي أو توقيع مربوط بـIP تاني).', 'Caption via jina was not real captions (empty wrapper or IP-bound signature).'));
              } else reasons.push('jina captions HTTP ' + viaJina.status);
            } catch (e) { reasons.push('jina captions: ' + ((e && e.message) || e)); }
          }
          if (got) return { ok: true, text: got, lang: pick.lang, source: 'youtube' };
        }
      }
    } catch (e) { reasons.push('jina: ' + ((e && e.message) || e)); }

    // 2) Piped (لو العنوان متسجل)
    if (cfg.piped) {
      try {
        const base = String(cfg.piped).replace(/\/+$/, '');
        const res = await fetchWithTimeout(base + '/streams/' + info.id, {}, 25000);
        if (!res.ok) reasons.push('Piped HTTP ' + res.status);
        else {
          const j = await res.json();
          const subs = (j && (j.subtitles || j.subtitlesList)) || [];
          const pick = F.pickCaptionTrack(subs.map((x) => ({ url: x.url, languageCode: x.code || x.languageCode, name: x.name })));
          if (!pick || !pick.url) reasons.push(L('Piped مفيهوش ترجمة للفيديو ده.', 'Piped has no captions for this video.'));
          else {
            const cap = await fetchWithTimeout(pick.url, {}, 25000);
            if (cap.ok) {
              const txt = await cap.text();
              if (F.looksLikeCaptions(txt)) return { ok: true, text: F.stripJinaWrapper(txt), lang: pick.lang, source: 'piped' };
            }
            reasons.push(L('Piped رجّع ترجمة فاضية.', 'Piped returned empty captions.'));
          }
        }
      } catch (e) { reasons.push('Piped: ' + ((e && e.message) || e)); }
    }

    // 3) Invidious
    if (cfg.invidious) {
      try {
        const base = String(cfg.invidious).replace(/\/+$/, '');
        const listRes = await fetchWithTimeout(base + '/api/v1/captions/' + info.id, {}, 25000);
        if (!listRes.ok) reasons.push('Invidious HTTP ' + listRes.status);
        else {
          const list = await listRes.json();
          const pick = F.pickCaptionTrack((Array.isArray(list) ? list : []).map((x) => ({ languageCode: x.language_code || x.languageCode, name: x.label })));
          if (!pick) reasons.push(L('Invidious مفيهوش ترجمة للفيديو ده.', 'Invidious has no captions for this video.'));
          else {
            const cap = await fetchWithTimeout(base + '/api/v1/captions/' + info.id + '?label=' + encodeURIComponent(pick.name || pick.lang || ''), {}, 25000);
            if (cap.ok) {
              const txt = await cap.text();
              if (F.looksLikeCaptions(txt)) return { ok: true, text: F.stripJinaWrapper(txt), lang: pick.lang, source: 'invidious' };
            }
            reasons.push(L('Invidious رجّع ترجمة فاضية.', 'Invidious returned empty captions.'));
          }
        }
      } catch (e) { reasons.push('Invidious: ' + ((e && e.message) || e)); }
    }

    return { ok: false, reasons: reasons };
  }

  function renderTranscript(entry) {
    if (!els.trBlock || !entry) return;
    const rec = transcripts.get(entry.id) || (entry.transcriptText ? { text: entry.transcriptText, chars: entry.transcriptText.length } : null);
    const info = F.normalizeUrl(entry.url);
    els.trBlock.hidden = !info.isYouTube;
    if (els.trBlock.hidden) return;
    if (els.trCount) els.trCount.textContent = rec ? String(Math.round((rec.chars || 0) / 1000)) + 'k' : '';
    if (els.trClear) els.trClear.hidden = !rec;
    if (els.trPreview) {
      if (rec) {
        els.trPreview.hidden = false;
        els.trPreview.textContent = String(rec.text || entry.transcriptText || '').slice(0, 400) + ((rec.chars || 0) > 400 ? '…' : '');
      } else els.trPreview.hidden = true;
    }
    if (els.trHint) {
      const meta = entry.transcript || null;
      if (rec) {
        els.trHint.textContent = L('محفوظ · ' + (rec.chars || 0).toLocaleString(I18.locale()) + ' حرف' + (meta && meta.lang ? ' · ' + meta.lang : '') + (meta && meta.source ? ' · ' + meta.source : ''), 'Saved · ' + (rec.chars || 0) + ' chars');
        els.trHint.className = 'res-hint good';
      } else {
        els.trHint.textContent = L('مفيش نص محفوظ — «جيب النص» بيحاول يجيبه، أو الصقه بنفسك من يوتيوب (زرار «...» ← إظهار النص ← نسخ).', 'No transcript yet — try Fetch, or paste it from YouTube yourself.');
        els.trHint.className = 'res-hint';
      }
    }
    if (els.trFindRow) els.trFindRow.hidden = !rec;
    if (els.trQuote) els.trQuote.hidden = !rec;
    renderTrHits(entry);
  }

  function transcriptRec(entry) {
    if (!entry) return null;
    return transcripts.get(entry.id) || (entry.transcriptText ? { text: entry.transcriptText, chars: entry.transcriptText.length, cueList: [] } : null);
  }

  function renderTrHits(entry) {
    if (!els.trHits || !els.trFindRow) return;
    const rec = transcriptRec(entry);
    const q = els.trFind ? F.normArabic(els.trFind.value || '') : '';
    if (!rec || !q) {
      els.trHits.hidden = true;
      els.trHits.innerHTML = '';
      if (els.trFindOut) els.trFindOut.textContent = '';
      return;
    }
    const cues = (rec.cueList || []).filter((c) => c && F.normArabic(c.text).indexOf(q) !== -1).slice(0, 20);
    els.trHits.innerHTML = '';
    els.trHits.hidden = false;
    if (els.trFindOut) els.trFindOut.textContent = cues.length ? L(cues.length + ' نتيجة', cues.length + ' hits') : L('مفيش نتيجة', 'No hits');
    if (!cues.length) return;
    const info = F.normalizeUrl(entry.url);
    cues.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'tr-hit';
      const t = document.createElement('span');
      t.className = 'tr-time';
      t.textContent = F.timeLabel(c.t);
      const txt = document.createElement('span');
      txt.className = 'tr-hit-text';
      txt.textContent = c.text;
      txt.setAttribute('data-raw', '1');
      li.appendChild(t);
      li.appendChild(txt);
      if (info.isYouTube) {
        const a = document.createElement('a');
        a.className = 'tr-open';
        a.href = 'https://www.youtube.com/watch?v=' + info.id + '&t=' + c.t + 's';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = L('افتح عند ' + F.timeLabel(c.t), 'Open at ' + F.timeLabel(c.t));
        li.appendChild(a);
      }
      els.trHits.appendChild(li);
    });
  }

  async function quoteTranscriptSelection() {
    const entry = findEntry(route.id);
    if (!entry) return false;
    const sel = window.getSelection ? String(window.getSelection().toString() || '') : '';
    const text = sel.replace(/\s+/g, ' ').trim();
    if (text.length < 3) {
      toast(L('حدّد سطر من النص الأول.', 'Select a line from the transcript first.'), 'warn');
      return false;
    }
    const a = articleOf(entry);
    a.markdown = (a.markdown ? String(a.markdown).replace(/\s*$/, '\n\n') : '') + '> ' + text + '\n\n';
    a.updatedAt = new Date().toISOString();
    await persistArticle(entry);
    save();
    if (els.artMd) els.artMd.value = a.markdown;
    toast(L('اتضاف الاقتباس لمقالة الريل.', 'Quote added to the reel article.'), 'ok', 6000).action(L('افتح المقالة', 'Open article'), () => navigateTo('#/article/' + entry.id));
    return true;
  }

  /* ===== v87: المراجعة الأسبوعية (50) ===== */
  function renderReview() {
    if (!els.reviewList) return;
    renderClean();
    const q = F.reviewQueue(state.entries, { days: 7, nowIso: new Date().toISOString() });
    const digest = F.weekDigest(state.entries, new Date().toISOString());
    if (els.reviewNote) {
      els.reviewNote.textContent = L(
        q.total + ' ريل في آخر ٧ أيام · ' + q.missingCount + ' لسه من غير «ليه حفظته»' + (digest.words ? ' · كتبت ' + digest.words + ' كلمة' : ''),
        q.total + ' reels this week · ' + q.missingCount + ' without a "why I saved it" line'
      );
    }
    if (els.reviewDigest) {
      els.reviewDigest.innerHTML = '';
      const bits = [
        [L('ريلز الأسبوع', 'This week'), q.total],
        [L('اتشافت', 'Watched'), digest.watched],
        [L('كلمات مكتوبة', 'Words written'), digest.words]
      ];
      bits.forEach(([label, val]) => {
        const box = document.createElement('div');
        box.className = 'review-stat';
        box.innerHTML = '<b>' + esc(String(val)) + '</b><span>' + esc(label) + '</span>';
        els.reviewDigest.appendChild(box);
      });
    }
    els.reviewList.innerHTML = '';
    if (!q.all.length) {
      const li = document.createElement('li');
      li.className = 'trash-empty';
      li.textContent = L('مفيش ريلز جديدة الأسبوع ده.', 'Nothing new this week.');
      els.reviewList.appendChild(li);
      return;
    }
    q.all.forEach((e) => {
      const li = document.createElement('li');
      li.className = 'review-row' + (q.missing.indexOf(e) === -1 ? ' is-done' : '');
      const head = document.createElement('div');
      head.className = 'review-head';
      const title = document.createElement('button');
      title.type = 'button';
      title.className = 'review-title';
      title.textContent = e.title || 'ريل';
      title.addEventListener('click', () => navigateTo('#/watch/' + e.id));
      const meta = document.createElement('span');
      meta.className = 'muted small';
      meta.textContent = F.formatDate(e.createdAt) + ((e.tags || []).length ? ' · ' + e.tags.join('، ') : '');
      head.appendChild(title);
      head.appendChild(meta);
      li.appendChild(head);
      const first = (e.comments || []).find((c) => c && String(c.text || '').trim());
      const ta = document.createElement('textarea');
      ta.className = 'review-input';
      ta.rows = 2;
      ta.placeholder = L('ليه حفظت الريل ده؟ سطر واحد يكفي.', 'Why did you save this? One line is enough.');
      ta.value = first ? String(first.text) : '';
      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'btn primary small';
      save.textContent = L('حفظ', 'Save');
      save.addEventListener('click', () => {
        const text = ta.value.trim();
        if (!text) { toast(L('اكتب سطر الأول.', 'Write a line first.'), 'warn'); return; }
        if (first) {
          first.text = text.slice(0, 1000);
          first.createdAt = first.createdAt || new Date().toISOString();
        } else {
          F.addComment(e, text, new Date().toISOString(), me());
        }
        e.updatedAt = new Date().toISOString();
        save();
        renderReview();
        toast(L('اتحفظ.', 'Saved.'), 'ok', 2500);
      });
      li.appendChild(ta);
      li.appendChild(save);
      els.reviewList.appendChild(li);
    });
  }

  /* ===== v87: مكتبة المقالات (51) ===== */
  function articleEntries() {
    return state.entries
      .filter((e) => e && e.article && typeof e.article === 'object' && (e.article.markdown || e.article.html || e.article.stored))
      .map((e) => ({ entry: e, words: F.countWords((e.article && e.article.markdown) || ''), at: Number((e.article && e.article.updatedAt) || 0) }))
      .sort((a, b) => b.at - a.at);
  }

  function renderArticles() {
    if (!els.articlesList) return;
    const list = articleEntries();
    const words = list.reduce((n, x) => n + x.words, 0);
    if (els.articlesNote) {
      els.articlesNote.textContent = L(list.length + ' مقالة · ' + words + ' كلمة إجمالي', list.length + ' articles · ' + words + ' words');
    }
    els.articlesList.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'trash-empty';
      li.textContent = L('لسه مفيش مقالات — افتح أي ريل واكتب مقالته.', 'No articles yet — open a reel and write its article.');
      els.articlesList.appendChild(li);
      return;
    }
    list.forEach((row) => {
      const e = row.entry;
      const li = document.createElement('li');
      li.className = 'review-row';
      const head = document.createElement('div');
      head.className = 'review-head';
      const title = document.createElement('button');
      title.type = 'button';
      title.className = 'review-title';
      title.textContent = artTitleOf(articleOf(e));
      title.addEventListener('click', () => openArticle(e.id, false));
      const meta = document.createElement('span');
      meta.className = 'muted small';
      meta.textContent = row.words + L(' كلمة', ' words') + (row.at ? ' · ' + F.formatDate(new Date(row.at).toISOString()) : '');
      head.appendChild(title);
      head.appendChild(meta);
      const acts = document.createElement('div');
      acts.className = 'trash-acts-row';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn ghost small';
      edit.textContent = L('تعديل', 'Edit');
      edit.addEventListener('click', () => openArticle(e.id, true));
      const md = document.createElement('button');
      md.type = 'button';
      md.className = 'btn ghost small';
      md.textContent = '.md';
      md.addEventListener('click', () => {
        const a = articleOf(e);
        const name = F.slugify(artTitleOf(a), 'article-' + e.id) + '.md';
        download(name, String(a.markdown || ''), 'text/markdown;charset=utf-8');
      });
      acts.appendChild(edit);
      acts.appendChild(md);
      head.appendChild(acts);
      li.appendChild(head);
      els.articlesList.appendChild(li);
    });
  }

  /* ===== v87: حزمة Markdown (53) ===== */
  async function exportMarkdownBundle(ids) {
    const pool = Array.isArray(ids) && ids.length
      ? state.entries.filter((e) => ids.indexOf(e.id) !== -1)
      : state.entries;
    if (!pool.length) { toast(L('مفيش حاجة تصدّرها.', 'Nothing to export.'), 'warn'); return 0; }
    const files = F.toObsidianBundle(pool, {});
    const readme = ['# أرشيف ريلز', '', 'اتصدّر ' + new Date().toISOString().slice(0, 10) + ' · ' + pool.length + ' ريل.', '',
      'كل ملف فيه front-matter (tags / url / saved) — Obsidian وNotion بيقروا التاجات منه على طول.', ''].join('\n');
    files.unshift({ name: 'README.md', text: readme });
    const bytes = F.zipStore(files);
    const blob = new Blob([bytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reels-markdown-' + todayStamp() + '.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast(L('اتصدّرت حزمة ' + files.length + ' ملف Markdown.', files.length + ' Markdown files exported.'), 'ok', 5000);
    return files.length;
  }

  /* ===== v87: نسخ المقالة (52) ===== */
  const VERS_KEEP = 10;

  async function pushArticleVersion(entry) {
    if (!entry || !entry.id) return 0;
    const md = (entry.article && entry.article.markdown) || '';
    if (!md.trim()) return 0;
    const key = entry.id;
    const list = (await idb.get(VER_STORE, key)) || [];
    const arr = Array.isArray(list) ? list.slice() : [];
    if (arr.length && arr[0].markdown === md) return 0;
    arr.unshift({ at: new Date().toISOString(), markdown: md });
    const keep = arr.slice(0, VERS_KEEP);
    await idb.set(VER_STORE, key, keep);
    return keep.length;
  }

  async function openVersions() {
    const entry = findEntry(route.id);
    if (!entry || !els.versModal) return;
    const list = (await idb.get(VER_STORE, entry.id)) || [];
    const arr = Array.isArray(list) ? list : [];
    if (els.versNote) els.versNote.textContent = arr.length ? L('آخر ' + arr.length + ' نسخة محفوظة.', 'Last ' + arr.length + ' versions.') : L('لسه مفيش نسخ — النسخة بتتحفظ أول ما تعدّل.', 'No versions yet — one is kept as soon as you edit.');
    els.versList.innerHTML = '';
    arr.forEach((v, i) => {
      const li = document.createElement('li');
      li.className = 'snap-row';
      const when = document.createElement('span');
      when.className = 'snap-when';
      when.textContent = F.formatDate(v.at) + ' · ' + new Date(v.at).toLocaleTimeString(I18.locale(), { hour: '2-digit', minute: '2-digit' }) + ' · ' + F.countWords(v.markdown) + L(' كلمة', ' words');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ghost small';
      btn.textContent = L('استرجع', 'Restore');
      btn.addEventListener('click', async () => {
        if (!(await swConfirm({ title: L('ترجّع النسخة دي؟', 'Restore this version?'), text: L('النص الحالي هيتحفظ كنسخة قبل الاسترجاع.', 'The current text is kept as a version first.'), confirmText: L('استرجع', 'Restore'), danger: false }))) return;
        const a = articleOf(entry);
        await pushArticleVersion(entry);
        a.markdown = v.markdown;
        a.html = mdToHtml(v.markdown);
        a.updatedAt = Date.now();
        await persistArticle(entry);
        save();
        if (els.artMd) els.artMd.value = v.markdown;
        renderArticle(entry);
        renderArticleCard(entry);
        closeVersions();
        toast(L('اترجعت نسخة ' + F.formatDate(v.at) + '.', 'Restored the version from ' + F.formatDate(v.at) + '.'), 'ok', 4000);
      });
      li.appendChild(when);
      li.appendChild(btn);
      els.versList.appendChild(li);
    });
    els.versModal.hidden = false;
    document.body.classList.add('is-modal');
  }

  function closeVersions() {
    if (!els.versModal) return;
    els.versModal.hidden = true;
    document.body.classList.remove('is-modal');
  }

  /* ===== v87: استيراد من ملف فيسبوك أو Bookmarks ===== */
  function readTextFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('read failed'));
      reader.readAsText(file);
    });
  }

  async function importFromFile(file, kind) {
    if (!file) return null;
    setHint(els.impOut, L('بقرا الملف…', 'Reading the file…'), '');
    let text = '';
    try { text = await readTextFile(file); } catch (e) { setHint(els.impOut, L('مقدرتش أقرا الملف.', 'Could not read the file.'), 'bad'); return null; }
    const found = F.importCandidates(text, { sources: ['facebook', 'youtube'] });
    if (!found.list.length) {
      setHint(els.impOut, L('مفيش روابط فيسبوك أو يوتيوب في الملف ده.', 'No Facebook or YouTube links in that file.'), 'bad');
      return { added: 0, skipped: 0, total: 0 };
    }
    const incoming = found.list.map((row) => {
      const srcTag = kind === 'bookmarks' ? (row.source === 'youtube' ? 'يوتيوب' : 'فيسبوك') : '';
      const title = F.usefulImportTitle(row.title) ? row.title : '';
      const made = F.makeEntry({ url: row.url, title: title, tags: srcTag ? [srcTag] : [] }, new Date().toISOString());
      if (title) made.titleTyped = true;
      return made;
    });
    const res = F.mergeEntries(state.entries, incoming);
    state.entries = res.entries.map(F.migrateEntry);
    save();
    refreshCurrentView();
    updateBackupBar();
    const line = L('الملف فيه ' + found.total + ' رابط · اتضاف ' + res.added + ' · اتخطى ' + res.skipped + ' (مكرر أو مش صالح).', found.total + ' links found · ' + res.added + ' added · ' + res.skipped + ' skipped.');
    setHint(els.impOut, line, res.added ? 'good' : '');
    toast(line, res.added ? 'ok' : 'warn', 7000);
    if (res.added) fetchMissingPosters();
    return { added: res.added, skipped: res.skipped, total: found.total };
  }

  /* ===== v86: نسخ محلية دوّارة (آخر ٥) ===== */
  async function autoSnapshotNow(reason) {
    const articles = await collectArticles();
    const payload = F.buildBackup(state, { posters: {}, articles: articles });
    const at = new Date().toISOString();
    const row = { at: at, count: payload.entries.length, reason: reason || 'auto', payload: payload };
    const ok = await idb.set(BAK_STORE, at, row);
    if (!ok) return null;
    const all = await idb.all(BAK_STORE);
    const list = [];
    all.forEach((v, k) => { if (v && v.at) list.push({ at: v.at, count: v.count || 0 }); });
    const keep = F.trimSnapshots(list, F.AUTO_SNAPSHOT_KEEP);
    const keepSet = new Set(keep.map((x) => x.at));
    const drop = list.filter((x) => !keepSet.has(x.at));
    for (const x of drop) await idb.del(BAK_STORE, x.at);
    state.meta = state.meta || {};
    state.meta.lastAutoSnapshotAt = at;
    save();
    void writeDirBackup(payload);
    return { at: at, count: row.count, dropped: drop.length };
  }

  async function maybeAutoSnapshot() {
    const st = F.snapshotDue(state.meta, new Date().toISOString(), F.AUTO_SNAPSHOT_HOURS);
    if (!st.due) return null;
    if (!state.entries.length) return null;
    return await autoSnapshotNow('auto');
  }

  async function listSnapshots() {
    const all = await idb.all(BAK_STORE);
    const list = [];
    all.forEach((v, k) => {
      if (v && v.at) list.push({ at: v.at, count: v.count || 0, size: JSON.stringify(v.payload || {}).length });
    });
    return list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }

  async function restoreSnapshot(at) {
    const row = await idb.get(BAK_STORE, at);
    if (!row || !row.payload) { toast(L('النسخة دي مش موجودة.', 'That snapshot is gone.'), 'warn'); return 0; }
    const parsed = F.readBackup(row.payload);
    if (!parsed.ok) { toast(L('النسخة دي مش صالحة.', 'That snapshot is not valid.'), 'bad'); return 0; }
    const res = applyBackupParts(parsed);
    let arts = 0;
    for (const [id, a] of Object.entries(parsed.articles || {})) {
      const entry = findEntry(id);
      if (!entry) continue;
      entry.article = Object.assign({}, a);
      await persistArticle(entry);
      arts += 1;
    }
    save();
    refreshCurrentView();
    updateTrashBadge();
    toast(L('اترجعت نسخة ' + F.formatDate(at) + ' — اتضاف ' + res.added + ' ريل' + (arts ? ' و' + arts + ' مقالة' : '') + '.', 'Restored the ' + F.formatDate(at) + ' snapshot.'), 'ok', 6500);
    return res.added;
  }

  /* ===== v86: فحص وإصلاح ===== */
  async function runIntegrity(repair) {
    const artMap = await idb.all(ART_STORE);
    const snapMap = await idb.all(SNAP_STORE);
    const report = F.integrityReport(state, { articleIds: Array.from(artMap.keys()), posterIds: Array.from(thumbBlobs.keys()) });
    if (!repair) return report;
    let fixed = 0;
    // سجلات يتيمة
    for (const id of report.orphanArticles) { await idb.del(ART_STORE, id); fixed += 1; }
    for (const id of report.orphanPosters) { await idb.del(IDB_STORE, id); fixed += 1; }
    // مقالات ضاعت: بنشيل علامة التخزين عشان الواجهة تقول الحقيقة بدل ما تفترض وجودها
    for (const id of report.missingArticles) {
      const e = findEntry(id);
      if (e && e.article) { e.article = Object.assign({}, e.article, { stored: true, missing: true }); fixed += 1; }
    }
    // سجلات موردين لمقالة/ريل مش موجود
    const live = new Set(state.entries.map((e) => e.id));
    (state.trash || []).forEach((r) => { if (r && r.entry) live.add(r.entry.id); });
    snapMap.forEach((v, k) => {
      const id = String(k).split(':')[0];
      if (!live.has(id)) { void idb.del(SNAP_STORE, k); fixed += 1; }
    });
    // تكرار نفس المعرف: بنسيب الأول ونحوّل الباقي لمعرف جديد
    report.dupes.forEach((id) => {
      const seen = new Set();
      state.entries = state.entries.filter((e) => {
        if (!e || e.id !== id) return true;
        if (!seen.has(id)) { seen.add(id); return true; }
        e.id = F.uid();
        fixed += 1;
        return true;
      });
    });
    if (fixed) save();
    return Object.assign({}, report, { fixed: fixed });
  }

  /* ===== v84: إعدادات + نسخة سحابية (Gist) + قارئ أوفلاين ===== */
  const CLOUD_KEY = 'fra.cloud.v1';
  const AI_KEY_STORE = 'fra.ai.v1';

  function readJsonLS(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeJsonLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val || {})); } catch (e) { /* تجاهل */ }
  }
  function cloudCfg() { return readJsonLS(CLOUD_KEY); }
  function setCloudCfg(next) { writeJsonLS(CLOUD_KEY, next); }
  function aiCfg() { return readJsonLS(AI_KEY_STORE); }
  function setAiCfg(next) { writeJsonLS(AI_KEY_STORE, next); }

  function integrityLine(r) {
    if (r.clean) return L('الأرشيف سليم: ' + r.entries + ' ريل، مفيش مقالات ضايعة ولا سجلات يتيمة.', 'Archive is clean: ' + r.entries + ' reels, no missing articles or orphan records.');
    const bits = [];
    if (r.missingArticles.length) bits.push(L(r.missingArticles.length + ' مقالة ضايعة', r.missingArticles.length + ' missing articles'));
    if (r.orphanArticles.length) bits.push(L(r.orphanArticles.length + ' مقالة يتيمة', r.orphanArticles.length + ' orphan articles'));
    if (r.orphanPosters.length) bits.push(L(r.orphanPosters.length + ' مصغرة يتيمة', r.orphanPosters.length + ' orphan posters'));
    if (r.dupes.length) bits.push(L(r.dupes.length + ' معرف مكرر', r.dupes.length + ' duplicate ids'));
    if (r.noUrl.length) bits.push(L(r.noUrl.length + ' ريل بدون رابط', r.noUrl.length + ' reels without a URL'));
    return L('لقيت: ', 'Found: ') + bits.join(' · ');
  }

  function setHint(el, text, kind) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'set-hint' + (kind ? ' ' + kind : '');
  }

  function ghHeaders(token) {
    return {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
  }

  function cloudToken() {
    const typed = els.setGistToken ? els.setGistToken.value.trim() : '';
    return typed || cloudCfg().token || '';
  }

  /* ===== v102: رفع مشفّر إجباري — مسار واحد للرفع ===== */
  function syncPassTyped() {
    return els.setGistPass ? String(els.setGistPass.value || '').trim() : '';
  }

  /** يجيب النسخة البعيدة ويقول مشفرة ولا لأ (من غير ما يفكها) */
  async function peekRemote(token, gistId) {
    if (!token || !gistId) return null;
    try {
      const res = await fetchWithTimeout('https://api.github.com/gists/' + gistId, { headers: ghHeaders(token) }, 20000);
      if (!res.ok) return null;
      const j = await res.json();
      const file = j && j.files && j.files['fra-backup.json'];
      if (!file) return { exists: false, encrypted: false, json: null };
      let content = file.content;
      if (file.truncated && file.raw_url) {
        content = await (await fetchWithTimeout(file.raw_url, { headers: ghHeaders(token) }, 20000)).text();
      }
      let json = null;
      try { json = JSON.parse(content); } catch (e) { json = null; }
      return { exists: true, encrypted: F.isEncryptedEnvelope(json), json: json };
    } catch (e) {
      return null;
    }
  }

  /** المفتاح المشتق متخزن على الجهاز، وكلمة السر بتتحقق ببصمة — الاتنين مش بيدخلوا النسخة */
  async function ensureSyncKey(remoteSalt) {
    const cfg = cloudCfg();
    const salt = remoteSalt || cfg.keySalt || '';
    if (cfg.keyB64 && (!salt || !cfg.keySalt || cfg.keySalt === salt)) return { ok: true, keyB64: cfg.keyB64, salt: cfg.keySalt || '', from: 'cache' };
    const typed = syncPassTyped();
    if (!typed) return { ok: false, reason: 'need-pass' };
    if (!F.hasCrypto()) return { ok: false, reason: 'no-crypto' };
    try {
      const derived = await F.deriveRawKeyB64(typed, salt);
      const ver = await F.passVerifierB64(typed, cfg.verSalt || '');
      setCloudCfg(Object.assign({}, cfg, {
        keyB64: derived.keyB64,
        keySalt: derived.salt,
        verifier: ver.verifier,
        verSalt: ver.salt
      }));
      return { ok: true, keyB64: derived.keyB64, salt: derived.salt, from: 'typed' };
    } catch (e) {
      return { ok: false, reason: (e && e.message) === 'no-crypto' ? 'no-crypto' : 'derive-failed' };
    }
  }

  function syncFailMessage(reason) {
    switch (reason) {
      case 'no-token': return L('محتاج توكن GitHub بصلاحية gist الأول.', 'Needs a GitHub token with the gist scope first.');
      case 'no-crypto': return L('المتصفح ده مش بيوفّر تشفير (WebCrypto) — الرفع مقفول عشان مايطلعش مكشوف. جرّب كروم أو فايرفوكس.', 'This browser has no WebCrypto — uploading is blocked so nothing goes out in the clear. Try Chrome or Firefox.');
      case 'need-pass': return L('الرفع مشفّر إجباري — اكتب كلمة سر المزامنة الأول.', 'Uploads must be encrypted — type the sync password first.');
      case 'derive-failed': return L('مقدرتش أشتق المفتاح من كلمة السر.', 'Could not derive the key from the password.');
      case 'remote-encrypted': return L('النسخة على السحابة مشفرة، والتشفير مش متاح هنا — مش هكتب فوقها بنسخة مكشوفة.', 'The cloud copy is encrypted and encryption is unavailable here — refusing to overwrite it with a plaintext copy.');
      case 'http-401': return L('التوكن مش صح (401).', 'The token is not valid (401).');
      case 'http-403': return L('التوكن مش معاه صلاحية gist (403).', 'The token lacks the gist scope (403).');
      default: return L('الرفع فشل.', 'Upload failed.');
    }
  }

  /** المسار الوحيد للرفع: لازم تشفير، ومفيش تراجع صامت */
  async function uploadBackup(payload, opts) {
    const o = opts || {};
    const token = cloudToken();
    if (!token) return { ok: false, reason: 'no-token' };
    const cfg = cloudCfg();
    if (!F.hasCrypto()) {
      const remote = await peekRemote(token, cfg.gistId);
      return { ok: false, reason: remote && remote.encrypted ? 'remote-encrypted' : 'no-crypto' };
    }
    const remote = await peekRemote(token, cfg.gistId);
    const remoteSalt = remote && remote.json && remote.json.v === 2 ? String(remote.json.salt || '') : '';
    const key = await ensureSyncKey(remoteSalt);
    if (!key.ok) {
      if (remote && remote.encrypted) return { ok: false, reason: 'remote-encrypted' };
      return { ok: false, reason: key.reason };
    }
    let content = '';
    try {
      content = JSON.stringify(await F.encryptWithKeyB64(JSON.stringify(payload), key.keyB64, key.salt || ''));
    } catch (e) {
      return { ok: false, reason: 'encrypt-failed' };
    }
    const body = JSON.stringify({
      description: (o.description || 'أرشيف ريلز — ' + todayStamp()) + ' · مشفّر',
      public: false,
      files: { 'fra-backup.json': { content: content } }
    });
    try {
      const res = o.gistId
        ? await fetchWithTimeout('https://api.github.com/gists/' + o.gistId, { method: 'PATCH', headers: ghHeaders(token), body: body }, 30000)
        : await fetchWithTimeout('https://api.github.com/gists', { method: 'POST', headers: ghHeaders(token), body: body }, 30000);
      if (!res.ok) return { ok: false, reason: res.status === 401 ? 'http-401' : res.status === 403 ? 'http-403' : 'http-' + res.status };
      const j = await res.json();
      const next = Object.assign({}, cloudCfg(), { token: token, gistId: j.id, encrypted: true, lastUploadAt: new Date().toISOString() });
      setCloudCfg(next);
      return { ok: true, gistId: j.id, url: j.html_url || '', bytes: content.length };
    } catch (e) {
      return { ok: false, reason: 'network' };
    }
  }

  async function cloudUpload() {
    setHint(els.setGistStatus, L('برفع (مشفّر)…', 'Uploading (encrypted)…'));
    const cfg = cloudCfg();
    const payload = F.buildBackup(state, { posters: {}, articles: await collectArticles() });
    const res = await uploadBackup(payload, { gistId: cfg.gistId });
    if (!res.ok) {
      setHint(els.setGistStatus, syncFailMessage(res.reason), 'bad');
      return res;
    }
    state.meta = state.meta || {};
    state.meta.lastBackupAt = new Date().toISOString();
    state.meta.lastBackupCount = state.entries.length;
    save();
    updateBackupBar();
    setHint(els.setGistStatus, L('اترفعت مشفرة ✓ · ' + Math.round(res.bytes / 1024) + ' ك.ب · ' + (res.url || ''), 'Uploaded encrypted ✓ · ' + Math.round(res.bytes / 1024) + ' KB'), 'good');
    toast(L('النسخة اترفعت على السحابة — مشفرة.', 'Cloud copy uploaded — encrypted.'), 'ok', 4500);
    return res;
  }

  async function cloudDownload() {
    const token = cloudToken();
    const cfg = cloudCfg();
    if (!token) { setHint(els.setGistStatus, L('الصق التوكن الأول (أو ارفع نسخة قبل كده).', 'Paste the token first (or upload once).'), 'bad'); return; }
    setHint(els.setGistStatus, L('بنزّل…', 'Downloading…'));
    try {
      let gistId = cfg.gistId;
      if (!gistId) {
        const listRes = await fetchWithTimeout('https://api.github.com/gists?per_page=100', { headers: ghHeaders(token) }, 30000);
        if (!listRes.ok) throw new Error('HTTP ' + listRes.status);
        const list = await listRes.json();
        const hit = (Array.isArray(list) ? list : []).find((g) => g && g.files && g.files['fra-backup.json']);
        if (!hit) throw new Error(L('مفيش نسخة على الحساب ده.', 'No backup found on this account.'));
        gistId = hit.id;
      }
      const res = await fetchWithTimeout('https://api.github.com/gists/' + gistId, { headers: ghHeaders(token) }, 30000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const file = j && j.files && j.files['fra-backup.json'];
      if (!file) throw new Error(L('الـGist مفيهوش ملف النسخة.', 'That gist has no backup file.'));
      let content = file.content;
      if (file.truncated && file.raw_url) {
        content = await (await fetchWithTimeout(file.raw_url, { headers: ghHeaders(token) }, 30000)).text();
      }
      let rawJson = null;
      try { rawJson = JSON.parse(content); }
      catch (e) { throw new Error(L('الملف على السحابة مش JSON صالح — ممكن يكون اتلف.', 'The cloud file is not valid JSON — it may be corrupted.')); }
      if (F.isEncryptedEnvelope(rawJson)) {
        const cfgNow = cloudCfg();
        if (rawJson.v === 2) {
          let keyB64 = cfgNow.keyB64 && cfgNow.keySalt === String(rawJson.salt || '') ? cfgNow.keyB64 : '';
          if (!keyB64) {
            const typed = syncPassTyped();
            if (!typed) throw new Error(L('النسخة مشفرة — اكتب كلمة سر المزامنة الأول.', 'This backup is encrypted — type the sync password first.'));
            const derived = await F.deriveRawKeyB64(typed, String(rawJson.salt || ''));
            keyB64 = derived.keyB64;
            setCloudCfg(Object.assign({}, cfgNow, { keyB64: keyB64, keySalt: derived.salt }));
          }
          try { rawJson = JSON.parse(await F.decryptWithKeyB64(rawJson, keyB64)); }
          catch (e) {
            const m = (e && e.message) || '';
            throw new Error(m === 'wrong-key' ? L('كلمة السر غلط.', 'Wrong password.') : m === 'bad-envelope' ? L('الملف المشفر تلف.', 'The encrypted file is corrupted.') : L('فك التشفير فشل.', 'Decryption failed.'));
          }
        } else {
          const typed = syncPassTyped();
          if (!typed) throw new Error(L('النسخة مشفرة — اكتب كلمة السر الأول.', 'This backup is encrypted — type the passphrase first.'));
          try { rawJson = JSON.parse(await F.decryptJson(rawJson, typed)); }
          catch (e) { throw new Error(L('كلمة السر غلط.', 'Wrong password.')); }
        }
      }
      const parsed = F.readBackup(rawJson);
      if (!parsed.ok) throw new Error(L('الملف مش نسخة صالحة.', 'Not a valid backup.'));
      const merged = applyBackupParts(parsed);
      for (const [id, a] of Object.entries(parsed.articles || {})) {
        const entry = findEntry(id);
        if (!entry) continue;
        entry.article = Object.assign({}, a);
        persistArticle(entry);
      }
      save();
      setCloudCfg(Object.assign({}, cfg, { token: token, gistId: gistId }));
      refreshCurrentView();
      updateTrashBadge();
      setHint(els.setGistStatus, L('اتنزّلت: ' + merged.added + ' ريل جديد.', 'Downloaded: ' + merged.added + ' new reels.'), 'good');
      toast(L('اتنزّلت نسخة السحابة (اتضاف ' + merged.added + ' ريل).', 'Cloud backup downloaded (' + merged.added + ' new reels).'), 'ok', 5000);
    } catch (e) {
      setHint(els.setGistStatus, L('التنزيل فشل: ', 'Download failed: ') + ((e && e.message) || e), 'bad');
    }
  }

  function openReader(title, text, meta) {
    if (!els.readerModal) return;
    els.readerTitle.textContent = title || L('قراءة', 'Reader');
    els.readerText.textContent = text || '';
    setHint(els.readerMeta, meta || '', '');
    els.readerModal.hidden = false;
    document.body.classList.add('is-modal');
  }

  function closeReader() {
    if (!els.readerModal) return;
    els.readerModal.hidden = true;
    els.readerText.textContent = '';
    document.body.classList.remove('is-modal');
  }

  async function renderSnapshots() {
    if (!els.setSnaps) return;
    const list = await listSnapshots();
    els.setSnaps.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'snap-empty';
      li.textContent = L('مفيش نسخ محلية لسه.', 'No local snapshots yet.');
      els.setSnaps.appendChild(li);
      return;
    }
    list.forEach((row) => {
      const li = document.createElement('li');
      li.className = 'snap-row';
      const when = document.createElement('span');
      when.className = 'snap-when';
      when.textContent = F.formatDate(row.at) + ' · ' + row.count + L(' ريل', ' reels') + ' · ' + Math.round(row.size / 1024) + ' ك.ب';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ghost small';
      btn.textContent = L('استرجع', 'Restore');
      btn.addEventListener('click', async () => {
        if (!(await swConfirm({ title: L('ترجّع النسخة دي؟', 'Restore this snapshot?'), text: L('الريلز اللي اتضافت بعدها هتفضل موجودة — الاسترجاع بيدمج مش بيمسح.', 'Reels added after it stay — restoring merges, it does not delete.'), confirmText: L('استرجع', 'Restore'), danger: false }))) return;
        await restoreSnapshot(row.at);
        renderSnapshots();
      });
      li.appendChild(when);
      li.appendChild(btn);
      els.setSnaps.appendChild(li);
    });
  }

  function syncSettingsUI() {
    const cfg = cloudCfg();
    if (els.setGistToken) els.setGistToken.value = cfg.token || '';
    if (els.setGistPass) els.setGistPass.value = '';
    const encState = cfg.encrypted ? L('مشفّرة ✓', 'encrypted ✓') : L('لسه مرفعتش مشفّرة', 'not uploaded encrypted yet');
    const keyState = cfg.keyB64 ? L('مفتاح الجهاز متخزن', 'device key saved') : L('هتحتاج تكتب كلمة السر مرة واحدة على الجهاز ده', 'you will type the password once on this device');
    setHint(els.setGistStatus, (cfg.lastUploadAt ? L('آخر رفع: ' + F.formatDate(cfg.lastUploadAt), 'Last upload: ' + F.formatDate(cfg.lastUploadAt)) : L('لسه مرفعتش نسخة.', 'No cloud copy yet.')) + ' · ' + encState + ' · ' + keyState, cfg.encrypted ? 'good' : '');
    const p = (state.prefs && state.prefs.meta) || {};
    if (els.setProvJina) els.setProvJina.checked = p.jina !== false;
    if (els.setProvMicrolink) els.setProvMicrolink.checked = p.microlink !== false;
    if (els.setProvNoembed) els.setProvNoembed.checked = p.noembed !== false;
    const trc = trCfg();
    if (els.setPiped) els.setPiped.value = trc.piped || '';
    if (els.setInvidious) els.setInvidious.value = trc.invidious || '';
    setHint(els.setTrStatus, trc.piped || trc.invidious ? L('مسارات بديلة متسجلة.', 'Fallback providers configured.') : L('من غير عنوان بديل، «جيب النص» بيجرب يوتيوب وjina بس.', 'Without a fallback URL, only YouTube and jina are tried.'), '');
    if (els.setAiLocal) els.setAiLocal.checked = (state.prefs && state.prefs.aiLocal) !== false;
    if (els.setAutoSync) {
      const on = !!(state.prefs && state.prefs.autoSync);
      els.setAutoSync.checked = on;
      setHint(els.setAutoSyncOut, cfg.token ? (on ? L('مفعّل — بيراجع السحابة أول ما تفتح.', 'On — checks the cloud when the app opens.') : L('مقفول.', 'Off.')) : L('محتاج توكن Gist الأول.', 'Needs a Gist token first.'), cfg.token ? '' : 'warn');
    }
    if (els.setDirOut) {
      const last = (state.meta && state.meta.lastDirBackupAt) || '';
      setHint(els.setDirOut, folderSupported() ? (last ? L('آخر نسخة على الفولدر: ' + F.formatDate(last), 'Last folder copy: ' + F.formatDate(last)) : L('لسه مختارتش فولدر.', 'No folder chosen yet.')) : L('المتصفح ده مش بيدعم اختيار فولدر — كروم على الديسكتوب بس.', 'This browser cannot pick a folder — Chrome desktop only.'), folderSupported() ? '' : 'warn');
    }
    if (els.setArchiveDays) {
      const d = archiveDays();
      els.setArchiveDays.value = String(d);
      setHint(els.setArchiveOut, d ? L('مفعّل: ' + d + ' يوم', 'On: ' + d + ' days') : L('مقفول — مفيش ريل بيتخبّى.', 'Off — nothing is hidden.'), '');
    }
    if (els.setAiKey) els.setAiKey.value = aiCfg().key || '';
    setHint(els.setAiStatus, aiCfg().key ? L('مفتاح محفوظ على الجهاز.', 'Key saved on this device.') : L('من غير مفتاح، الاقتراح محلي بس.', 'Without a key, suggestions are local only.'), '');
    if (els.setBackupInfo) {
      const st = F.backupStatus(state.meta, new Date().toISOString());
      els.setBackupInfo.textContent = (st.lastBackupAt ? L('آخر نسخة: ' + F.formatDate(st.lastBackupAt) + ' (' + st.days + ' يوم)', 'Last backup: ' + F.formatDate(st.lastBackupAt) + ' (' + st.days + ' days)') : L('ماخدتش نسخة احتياطية لسه.', 'No backup yet.')) +
        ' · ' + L(state.entries.length + ' ريل · ' + F.trashCount(state) + ' في السلة', state.entries.length + ' reels · ' + F.trashCount(state) + ' in trash');
    }
  }

  function openSettings() {
    if (!els.settingsModal) return;
    syncSettingsUI();
    renderErrors();
    renderVersionLine();
    void renderHelperBox();
    if ($('setServerUrl')) $('setServerUrl').value = serverCfg().url;
    if ($('setServerToken')) $('setServerToken').value = serverCfg().token;
    renderCloudSettings();
    void refreshStorage();
    void renderSnapshots();
    els.settingsModal.hidden = false;
    document.body.classList.add('is-modal');
    trapFocus(els.settingsModal);
    const items = focusables(els.settingsModal);
    if (items.length) items[0].focus();
  }

  function closeSettings() {
    if (!els.settingsModal) return;
    els.settingsModal.hidden = true;
    document.body.classList.remove('is-modal');
  }

  function setMetaPref(key, on) {
    state.prefs = state.prefs || {};
    state.prefs.meta = Object.assign({}, state.prefs.meta || {});
    state.prefs.meta[key] = !!on;
    save();
  }

  /* ===== v84: اقتراح تاجات بالـAI (اختياري — محتاج مفتاح Gemini من الإعدادات) ===== */
  const aiTagCache = new Map();

  async function aiSuggestTags(entry) {
    const cfg = aiCfg();
    if (!cfg.key || !entry) return [];
    const model = cfg.model || 'gemini-2.0-flash';
    const key = entry.id + '|' + (entry.title || '').slice(0, 80);
    if (aiTagCache.has(key)) return aiTagCache.get(key);
    const prompt = 'اقترح 3 إلى 5 تاجات قصيرة بالعربي (كلمة أو كلمتين) لريل محفوظ بالعنوان ده: "' +
      String(entry.title || '').slice(0, 300) + '". رد بس بالتاجات مفصولة بفواصل، من غير أي كلام تاني.';
    try {
      const res = await fetchWithTimeout('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }, 20000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const text = (((j.candidates || [])[0] || {}).content || {}).parts.map((p) => p.text || '').join(' ');
      const tags = F.parseTags(String(text || '').replace(/[\n*]/g, '،')).slice(0, 5);
      aiTagCache.set(key, tags);
      return tags;
    } catch (e) {
      aiTagCache.set(key, []);
      return [];
    }
  }

  /* ===== v84: ربط عناصر النسخة الاحتياطية والتحديد بالجملة والإعدادات ===== */
  function bindV84() {
    if (els.backupNow) els.backupNow.addEventListener('click', () => exportJson());
    if (els.backupLater) els.backupLater.addEventListener('click', () => snoozeBackup(7));
    if (els.trashBack) els.trashBack.addEventListener('click', () => navigateTo('#/'));
    if (els.trashEmpty) els.trashEmpty.addEventListener('click', emptyTrash);
    if (els.railSettings) els.railSettings.addEventListener('click', openSettings);
    if (els.railSettingsEntry) els.railSettingsEntry.addEventListener('click', () => { closeRailDrawer(); openSettings(); });
    if (els.settingsClose) els.settingsClose.addEventListener('click', closeSettings);
    if (els.settingsModal) els.settingsModal.addEventListener('click', (ev) => { if (ev.target === els.settingsModal) closeSettings(); });
    if (els.readerModal) els.readerModal.addEventListener('click', (ev) => { if (ev.target === els.readerModal) closeReader(); });
    if (els.readerClose) els.readerClose.addEventListener('click', closeReader);
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (els.versModal && !els.versModal.hidden) closeVersions();
      else if (els.readerModal && !els.readerModal.hidden) closeReader();
      else if (els.settingsModal && !els.settingsModal.hidden) closeSettings();
    });
    if (els.setBackupNow) els.setBackupNow.addEventListener('click', () => exportJson());
    if (els.bottomNav) {
      const map = { grid: '#/', search: '#/search', add: '#/add', review: '#/review', trash: '#/trash' };
      els.bottomNav.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-bn]');
        if (!b) return;
        navigateTo(map[b.dataset.bn] || '#/');
      });
    }
    if (els.trPaste) els.trPaste.addEventListener('click', () => {
      if (!els.trForm) return;
      els.trForm.hidden = false;
      if (els.trInput) { els.trInput.value = ''; els.trInput.focus(); }
    });
    if (els.trCancel) els.trCancel.addEventListener('click', () => { if (els.trForm) els.trForm.hidden = true; });
    if (els.trSave) els.trSave.addEventListener('click', async () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      const ok = await saveTranscript(entry, els.trInput ? els.trInput.value : '', 'manual', '');
      if (ok) {
        els.trForm.hidden = true;
        renderTranscript(entry);
        renderWatch(entry);
        toast(L('اتحفظ النص — بقى داخل البحث.', 'Transcript saved — it is searchable now.'), 'ok', 4000);
      }
    });
    if (els.trFetch) els.trFetch.addEventListener('click', async () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      if (els.trFetch.disabled) return;
      els.trFetch.disabled = true;
      if (els.trHint) { els.trHint.textContent = L('بجرب أجيب الترجمة…', 'Trying to fetch captions…'); els.trHint.className = 'res-hint'; }
      const res = await fetchTranscript(entry);
      els.trFetch.disabled = false;
      if (res.ok) {
        await saveTranscript(entry, res.text, res.source, res.lang);
        renderTranscript(entry);
        renderWatch(entry);
        toast(L('اتجاب النص (' + res.source + ').', 'Transcript fetched (' + res.source + ').'), 'ok', 4000);
      } else {
        if (els.trHint) {
          els.trHint.textContent = L('مقدرتش أجيبه أوتوماتيك: ', 'Could not fetch automatically: ') + (res.reasons || []).join(' · ') + L(' — الصقه بنفسك من يوتيوب (زرار «...» ← إظهار النص ← نسخ).', ' — paste it yourself from YouTube.');
          els.trHint.className = 'res-hint warn';
        }
      }
    });
    if (els.trClear) els.trClear.addEventListener('click', async () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      if (!(await swConfirm({ title: L('تمسح النص المحفوظ؟', 'Delete the saved transcript?'), text: L('النص نفسه في يوتيوب، بس المحفوظ عندك هيتشال من البحث.', 'It stays on YouTube; the copy here is removed from search.'), confirmText: L('امسح', 'Delete') }))) return;
      await clearTranscript(entry);
      renderTranscript(entry);
      renderWatch(entry);
    });
    if (els.setPiped) els.setPiped.addEventListener('change', () => {
      const cfg = trCfg();
      setTrCfg(Object.assign({}, cfg, { piped: els.setPiped.value.trim() }));
      setHint(els.setTrStatus, els.setPiped.value.trim() ? L('اتحفظ عنوان Piped.', 'Piped URL saved.') : L('اتشال عنوان Piped.', 'Piped URL cleared.'), '');
    });
    if (els.setInvidious) els.setInvidious.addEventListener('change', () => {
      const cfg = trCfg();
      setTrCfg(Object.assign({}, cfg, { invidious: els.setInvidious.value.trim() }));
      setHint(els.setTrStatus, els.setInvidious.value.trim() ? L('اتحفظ عنوان Invidious.', 'Invidious URL saved.') : L('اتشال عنوان Invidious.', 'Invidious URL cleared.'), '');
    });
    if (els.topicsBack) els.topicsBack.addEventListener('click', () => navigateTo('#/'));
    if (els.topicsAi) els.topicsAi.addEventListener('click', () => { void refineTopicsWithAi(); });
    if (els.setSyncPreview) els.setSyncPreview.addEventListener('click', () => { pendingSync = null; void syncPreview(); });
    if (els.setSyncApply) els.setSyncApply.addEventListener('click', () => { void syncApply(); });
    if (els.reviewBack) els.reviewBack.addEventListener('click', () => navigateTo('#/'));
    if (els.articlesBack) els.articlesBack.addEventListener('click', () => navigateTo('#/'));
    if (els.articlesBundle) els.articlesBundle.addEventListener('click', () => exportMarkdownBundle(articleEntries().map((x) => x.entry.id)));
    if (els.setBundle) els.setBundle.addEventListener('click', () => exportMarkdownBundle());
    if (els.artVers) els.artVers.addEventListener('click', () => { void openVersions(); });
    if (els.versClose) els.versClose.addEventListener('click', closeVersions);
    if (els.versModal) els.versModal.addEventListener('click', (ev) => { if (ev.target === els.versModal) closeVersions(); });
    if (els.impFb) els.impFb.addEventListener('change', async () => {
      const f = els.impFb.files && els.impFb.files[0];
      await importFromFile(f, 'facebook');
      els.impFb.value = '';
    });
    if (els.impBm) els.impBm.addEventListener('change', async () => {
      const f = els.impBm.files && els.impBm.files[0];
      await importFromFile(f, 'bookmarks');
      els.impBm.value = '';
    });
    if (els.setSnapNow) els.setSnapNow.addEventListener('click', async () => {
      const made = await autoSnapshotNow('manual');
      if (!made) { setHint(els.setCheckOut, L('مقدرتش أعمل نسخة محلية.', 'Could not write a local snapshot.'), 'bad'); return; }
      await renderSnapshots();
      toast(L('اتعملت نسخة محلية (' + made.count + ' ريل).', 'Local snapshot saved (' + made.count + ' reels).'), 'ok', 4000);
    });
    if (els.setCheck) els.setCheck.addEventListener('click', async () => {
      const r = await runIntegrity(false);
      setHint(els.setCheckOut, integrityLine(r), r.clean ? 'good' : 'bad');
    });
    if (els.setRepair) els.setRepair.addEventListener('click', async () => {
      const r = await runIntegrity(true);
      setHint(els.setCheckOut, integrityLine(r) + (r.fixed ? L(' · اتصلّح ' + r.fixed + ' حاجة.', ' · fixed ' + r.fixed + ' items.') : ''), r.fixed || r.clean ? 'good' : 'bad');
      if (r.fixed) { refreshCurrentView(); updateTrashBadge(); }
    });
    if (els.setRestore) els.setRestore.addEventListener('click', () => { if (els.importFile) els.importFile.click(); });
    if (els.setGistUp) els.setGistUp.addEventListener('click', cloudUpload);
    if (els.setGistDown) els.setGistDown.addEventListener('click', cloudDownload);
    if (els.setGistForget) els.setGistForget.addEventListener('click', async () => {
      if (!(await swConfirm({ title: L('تمسح التوكن من الجهاز؟', 'Forget the token?'), text: L('النسخة اللي على السحابة هتفضل موجودة، بس محتاج تلصق التوكن تاني عشان توصلها.', 'The cloud copy stays, but you will need the token again.'), confirmText: L('امسح', 'Forget') }))) return;
      setCloudCfg({});
      if (els.setGistToken) els.setGistToken.value = '';
      setHint(els.setGistStatus, L('اتمسح التوكن.', 'Token forgotten.'), '');
    });
    if (els.setGistToken) els.setGistToken.addEventListener('change', () => {
      const cfg = cloudCfg();
      const v = els.setGistToken.value.trim();
      if (v) setCloudCfg(Object.assign({}, cfg, { token: v }));
    });
    [['setProvJina', 'jina'], ['setProvMicrolink', 'microlink'], ['setProvNoembed', 'noembed']].forEach(([id, key]) => {
      const el = els[id];
      if (el) el.addEventListener('change', () => setMetaPref(key, el.checked));
    });
    if (els.setAiLocal) els.setAiLocal.addEventListener('change', () => {
      state.prefs = state.prefs || {};
      state.prefs.aiLocal = !!els.setAiLocal.checked;
      save();
    });
    if (els.setAiKey) els.setAiKey.addEventListener('change', () => {
      const v = els.setAiKey.value.trim();
      setAiCfg(v ? { key: v } : {});
      setHint(els.setAiStatus, v ? L('اتحفظ المفتاح على الجهاز.', 'Key saved on this device.') : L('اتمسح المفتاح.', 'Key cleared.'), '');
    });

    // التحديد بالجملة: تاج + مفضلة + تصدير
    if (els.selTag) els.selTag.addEventListener('click', async () => {
      const ids = Array.from(selection);
      if (!ids.length) return;
      const raw = await swPrompt({ title: L('تاج لكل المحدد (' + ids.length + ')', 'Tag all ' + ids.length + ' selected'), placeholder: L('تاجات بفاصلة: طبخ، تصميم', 'comma separated') });
      if (!raw) return;
      const before = new Map(ids.map((id) => { const e = findEntry(id); return [id, e ? (e.tags || []).slice() : []]; }));
      const n = F.bulkTag(state.entries, ids, raw, new Date().toISOString());
      save();
      refreshCurrentView();
      if (!n) { toast(L('التاج موجود على المحدد بالفعل.', 'That tag is already on them.'), 'warn'); return; }
      toast(L('اتضاف تاج على ' + n + ' ريل.', 'Tagged ' + n + ' reels.'), 'ok', 6000).action(L('تراجع', 'Undo'), () => {
        before.forEach((tags, id) => { const e = findEntry(id); if (e) e.tags = tags; });
        save(); refreshCurrentView();
      });
    });
    if (els.selFav) els.selFav.addEventListener('click', () => {
      const ids = Array.from(selection);
      if (!ids.length) return;
      const before = new Map(ids.map((id) => { const e = findEntry(id); return [id, !!(e && e.fav)]; }));
      const allFav = ids.every((id) => { const e = findEntry(id); return e && e.fav; });
      const n = F.bulkFav(state.entries, ids, !allFav, new Date().toISOString());
      save();
      refreshCurrentView();
      toast(!allFav ? L('اتضاف ' + n + ' للمفضلة.', n + ' added to favourites.') : L('اتشال ' + n + ' من المفضلة.', n + ' removed from favourites.'), 'ok', 6000).action(L('تراجع', 'Undo'), () => {
        before.forEach((fav, id) => { const e = findEntry(id); if (e) e.fav = fav; });
        save(); refreshCurrentView();
      });
    });
    if (els.selExport) els.selExport.addEventListener('click', async () => {
      const ids = Array.from(selection);
      if (!ids.length) return;
      const postersOut = {};
      for (const id of ids) {
        const rec = thumbBlobs.get(id);
        if (rec && rec.blob) postersOut[id] = await blobToDataUrl(rec.blob);
      }
      const articles = await collectArticles();
      const bundle = F.selectionBundle(state, ids, { posters: postersOut });
      Object.keys(bundle.articles).forEach((id) => { if (articles[id]) bundle.articles[id] = articles[id]; });
      download('reels-selection-' + todayStamp() + '.json', JSON.stringify(bundle, null, 2));
      toast(L('اتصدّر ' + ids.length + ' ريل بمواردهم ومقالاتهم في ملف واحد.', ids.length + ' reels exported with their articles and resources in one file.'), 'ok', 6000);
    });

    // شوفته
    if (els.watchWatched) els.watchWatched.addEventListener('click', () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      entry.watched = !entry.watched;
      entry.watchedAt = entry.watched ? new Date().toISOString() : '';
      save();
      renderWatch(entry);
      renderSidebar();
      if (entry.watched) {
        const nxt = F.nextUnwatched(state.entries);
        toast(L('اتعلّم كمشاهد ✓', 'Marked watched ✓'), 'ok', 6000).action(nxt ? L('اللي بعده', 'Next one') : L('خلصوا كلهم', 'All done'), () => { if (nxt) navigateTo('#/watch/' + nxt.id); });
      }
    });
  }

  function bind() {
    bindResources();
    bindArticle();
    els.url.addEventListener('input', updateUrlHint);
    els.addForm.addEventListener('submit', addEntryFromForm);
    els.resetBtn.addEventListener('click', () => {
      els.urlHint.textContent = ''; els.urlHint.className = 'hint';
      els.url.removeAttribute('aria-invalid');
      composerTags.set([]);
    });
    els.bulkToggle.addEventListener('click', () => {
      const open = els.bulkBox.hidden;
      els.bulkBox.hidden = !open;
      els.bulkToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { renderBulkRows(); els.bulk.focus(); }
    });
    els.bulk.addEventListener('input', renderBulkRows);
    els.bulk.addEventListener('paste', () => setTimeout(renderBulkRows, 30));
    els.bulkSave.addEventListener('click', addAllBulk);
    els.bulkClear.addEventListener('click', () => { els.bulk.value = ''; renderBulkRows(); });
    els.bulkRows.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-bulk-add]');
      if (btn) addBulkRow(Number(btn.dataset.bulkAdd));
    });

    els.search.addEventListener('input', () => {
      filter.query = els.search.value.trim();
      filter.page = 1;
      if (route.view === 'watch') navigateTo('#/');
      else renderGrid();
    });

    els.onlyFav.addEventListener('change', () => {
      state.prefs.onlyFav = els.onlyFav.checked;
      save();
      if (route.view === 'watch') navigateTo('#/');
      else renderGrid();
    });

    els.sort.addEventListener('change', () => { state.prefs.sort = els.sort.value; filter.page = 1; save(); renderGrid(); });
    if (els.pageSize) els.pageSize.addEventListener('change', () => {
      filter.size = Number(els.pageSize.value) || 0;
      filter.page = 1;
      renderGrid();
    });
    if (els.tagMode) els.tagMode.addEventListener('click', () => {
      filter.tagMode = filter.tagMode === 'and' ? 'or' : 'and';
      els.tagMode.textContent = 'تاجات: ' + (filter.tagMode === 'and' ? 'و (AND)' : 'أو (OR)');
      els.tagMode.setAttribute('aria-pressed', filter.tagMode === 'and' ? 'true' : 'false');
      filter.page = 1;
      renderGrid();
    });
    if (els.prevPage) els.prevPage.addEventListener('click', () => gotoPage(filter.page - 1));
    if (els.nextPage) els.nextPage.addEventListener('click', () => gotoPage(filter.page + 1));
    els.clearFilters.addEventListener('click', clearFilters);

    els.themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      state.prefs.theme = current === 'dark' ? 'light' : 'dark';
      save();
      applyTheme();
    });

    els.menuBtn.addEventListener('click', () => {
      const open = els.menu.hidden;
      els.menu.hidden = !open;
      els.menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', (ev) => {
      if (!els.menu.hidden && !els.menu.contains(ev.target) && !els.menuBtn.contains(ev.target)) {
        els.menu.hidden = true;
        els.menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
    els.menu.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-menu]');
      if (!btn) return;
      els.menu.hidden = true;
      els.menuBtn.setAttribute('aria-expanded', 'false');
      const action = btn.dataset.menu;
      if (action === 'export') exportJson();
      else if (action === 'import') els.importFile.click();
      else if (action === 'markdown') {
        download('fb-reels-' + todayStamp() + '.md', F.toMarkdown(state.entries), 'text/markdown;charset=utf-8');
        toast('اتنزّل ملف Markdown.', 'ok');
      } else if (action === 'copyall') {
        copyText(F.toLinkList(state.entries)).then((ok) => toast(ok ? 'اتنسخوا كل الروابط.' : 'مقدرتش أنسخ.', ok ? 'ok' : 'bad'));
      } else if (action === 'html') exportHtml(currentView(), '');
      else if (action === 'posters') fetchMissingPosters();
      else if (action === 'demo') loadDemo();
      else if (action === 'wipe') wipeAll();
    });

    const rHide = document.getElementById('resumeHide');
    if (rHide) rHide.addEventListener('click', () => { setUiPref('resumeHidden', true); renderResumeRow(); toast(L('الشريط اتخبّى — هيفضل مخفي على كل أجهزتك.', 'Row hidden — it stays hidden on all your devices.'), 'ok', 3500); });
    const oHide = document.getElementById('onDayHide');
    if (oHide) oHide.addEventListener('click', () => { setUiPref('onDayHidden', true); renderOnDayRow(); toast(L('الشريط اتخبّى.', 'Row hidden.'), 'ok', 3000); });
    els.importFile.addEventListener('change', () => {
      const file = els.importFile.files && els.importFile.files[0];
      if (file) importJson(file);
      els.importFile.value = '';
    });

    els.list.addEventListener('click', (ev) => {
      const target = ev.target.closest('[data-act]');
      if (!target) return;
      const card = target.closest('.vcard');
      if (!card) return;
      const id = card.dataset.id;
      const act = target.dataset.act;
      if (act === 'pick') { togglePick(id); return; }
      if (act === 'open') navigateTo('#/watch/' + id);
      else if (act === 'fav') toggleFav(id);
      else if (act === 'copy') {
        const entry = findEntry(id);
        copyText(entry.url).then((ok) => toast(ok ? 'اتنسخ الرابط.' : 'مقدرتش أنسخ.', ok ? 'ok' : 'bad', 2200));
      } else if (act === 'poster') enrich(id);
      else if (act === 'edit') openEdit(id);
      else if (act === 'del') deleteEntry(id);
      else if (act === 'tag') {
        filter.tags = [target.dataset.tag];
        filter.query = '';
        els.search.value = '';
        renderGrid();
      }
    });

    // ===== تحديد متعدد + فولدرات/أقسام =====
    if (els.selToggle) els.selToggle.addEventListener('click', () => toggleSelectMode());
    if (els.selClear) els.selClear.addEventListener('click', () => toggleSelectMode(false));
    if (els.selFolder) els.selFolder.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!selection.size) return;
      const r = ev.currentTarget.getBoundingClientRect();
      setTimeout(() => openCollMenu('folder', r.left, r.top), 0);
    });
    if (els.selSection) els.selSection.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!selection.size) return;
      const r = ev.currentTarget.getBoundingClientRect();
      setTimeout(() => openCollMenu('section', r.left, r.top), 0);
    });
    if (els.selAll) els.selAll.addEventListener('click', () => {
      const ids = viewIds.slice();
      if (!ids.length) return;
      if (selection.size >= ids.length) selection.clear();
      else ids.forEach((id) => selection.add(id));
      if (route.view === 'search') renderSearch(); else renderGrid();
    });
    if (els.playCollection) els.playCollection.addEventListener('click', () => {
      const kind = els.playCollection.dataset.kind;
      const id = els.playCollection.dataset.id;
      if (kind && id) playCollection(kind, id);
    });
    if (els.orgBtn) els.orgBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const r = ev.currentTarget.getBoundingClientRect();
      setTimeout(() => openOrgMenu(r.left, r.bottom), 0);
    });
    if (els.watchPlaylistAuto) els.watchPlaylistAuto.addEventListener('click', togglePlaylistAuto);
    if (els.watchPlaylistStop) els.watchPlaylistStop.addEventListener('click', stopPlaylist);
    /* v216: التشغيل المتواصل — لما فيديو مباشر يخلص، نكمّل على اللي بعده في نفس الفولدر/القسم.
       مشغل فيسبوك في iframe مبيعلّمش بالنهاية، فالسهم/زرار التالي هو اللي بيكمّل معاه. */
    document.addEventListener('ended', (ev) => {
      const v = ev.target;
      if (!v || v.tagName !== 'VIDEO') return;
      if (!playlistActive() || !playlist.auto) return;
      if (route.view !== 'watch') return;
      const i = playlist.ids.indexOf(route.id);
      if (i === -1 || i >= playlist.ids.length - 1) return;
      setTimeout(() => { if (route.view === 'watch') stepWatch(1); }, 700);
    }, true);
    if (els.selDelete) els.selDelete.addEventListener('click', async () => {
      const ids = Array.from(selection);
      if (!ids.length) return;
      if (!(await swConfirm({ title: L('تحذف ' + ids.length + ' ريل؟', 'Delete ' + ids.length + ' reels?'), text: L('هيروحوا السلة، وتقدر ترجّعهم من هناك في أي وقت خلال ٣٠ يوم.', 'They go to the trash and can be restored for 30 days.'), confirmText: L('احذف', 'Delete') }))) return;
      const backup = ids.map((id) => findEntry(id)).filter(Boolean);
      ids.forEach((id) => F.moveToTrash(state, id, new Date().toISOString()));
      save();
      updateTrashBadge();
      selection.clear(); renderSelBar(); refreshCurrentView();
      toastUndo('اتحذف ' + backup.length + ' ريل.', () => {
        state.entries = backup.concat(state.entries);
        save(); refreshCurrentView();
      });
    });

    // سحب وإفلات على الفولدرات/الأقسام
    [['folder', 'railFolders'], ['section', 'railSections']].forEach(([kind, boxId]) => {
      const box = document.getElementById(boxId);
      if (!box) return;
      box.addEventListener('dragover', (ev) => {
        const row = ev.target.closest('[data-coll]');
        if (!row) return;
        ev.preventDefault();
        row.classList.add('is-drop');
      });
      box.addEventListener('dragleave', (ev) => {
        const row = ev.target.closest('[data-coll]');
        if (row) row.classList.remove('is-drop');
      });
      box.addEventListener('drop', (ev) => {
        const row = ev.target.closest('[data-coll]');
        if (!row) return;
        ev.preventDefault();
        row.classList.remove('is-drop');
        const id = ev.dataTransfer.getData('text/plain');
        if (!id) return;
        const cid = row.dataset.coll.split(':')[1];
        collAssign(kind, cid, [id]);
        const c = collFind(kind, cid);
        toast((kind === 'folder' ? 'اتحفظ في فولدر: ' : 'اتحفظ في قسم: ') + (c ? c.name : ''), 'ok', 2600);
        refreshCurrentView();
      });
    });

    const mkNew = async (kind) => {
      const name = await swPrompt({ title: kind === 'folder' ? L('اسم الفولدر الجديد', 'New folder name') : L('اسم القسم الجديد', 'New section name') });
      if (!name) return;
      const made = collCreate(kind, name);
      if (!made) return;
      renderCollections();
      toast((kind === 'folder' ? 'اتعمل فولدر: ' : 'اتعمل قسم: ') + made.name, 'ok', 2600);
    };
    const nfBtn = document.getElementById('newFolderBtn');
    if (nfBtn) nfBtn.addEventListener('click', () => mkNew('folder'));
    const nsBtn = document.getElementById('newSectionBtn');
    if (nsBtn) nsBtn.addEventListener('click', () => mkNew('section'));

    els.railViews.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-rail]');
      if (!btn) return;
      const rail = btn.dataset.rail;
      closeRailDrawer();
      if (rail === 'add') { navigateTo('#/add'); setTimeout(() => { try { els.url.focus({ preventScroll: true }); } catch (e) {} }, 200); return; }
      if (rail === 'fav') {
        state.prefs.onlyFav = !state.prefs.onlyFav;
        els.onlyFav.checked = state.prefs.onlyFav;
        filter.untagged = false;
        save();
        navigateTo('#/');
        renderGrid();
        return;
      }
      if (rail === 'untagged') {
        filter.untagged = !filter.untagged;
        filter.tags = [];
        state.prefs.onlyFav = false;
        els.onlyFav.checked = false;
        navigateTo('#/');
        renderGrid();
        return;
      }
      clearFilters();
      navigateTo('#/');
    });

    // فتح/قفل أقسام الشريط الجانبي — مستمع واحد مفوّض يشتغل مع الأقسام المبنية من JS كمان
    els.rail.addEventListener('click', (ev) => {
      const head = ev.target.closest('[data-sec-toggle]');
      if (!head || !els.rail.contains(head)) return;
      ev.preventDefault();
      const name = head.dataset.secToggle;
      state.prefs.sidebar = Object.assign({}, state.prefs.sidebar || {});
      state.prefs.sidebar[name] = !sidebarOpen(name);
      save();
      applySidebarSections();
    });

    els.tagManageBtn.addEventListener('click', () => { openTagManager(); });
    els.railSearch.addEventListener('input', () => {
      railQuery = els.railSearch.value.trim();
      renderSidebar();
      if (railQuery && window.matchMedia('(max-width: 860px)').matches) setRailTab('tags');
    });
    els.railTabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-tab]');
      if (btn) setRailTab(btn.dataset.tab);
    });
    els.railToggle.addEventListener('click', () => openRailDrawer());
    els.railClose.addEventListener('click', () => closeRailDrawer());
    els.railBackdrop.addEventListener('click', () => closeRailDrawer());
    els.tagManagerClose.addEventListener('click', () => { els.tagManager.hidden = true; });

    els.tagManagerList.addEventListener('click', async (ev) => {
      const sw = ev.target.closest('[data-color]');
      const pin = ev.target.closest('[data-pin]');
      const hide = ev.target.closest('[data-hide]');
      const del = ev.target.closest('[data-del]');
      if (sw) {
        const tag = sw.closest('[data-tag]').dataset.tag;
        state.tagMeta = F.withTagMeta(state.tagMeta, tag, { color: sw.dataset.color });
        save(); renderGrid(); renderTagManager();
      } else if (pin) {
        const tag = pin.closest('[data-tag]').dataset.tag;
        const cur = F.tagMetaFor(state.tagMeta, tag).pinned;
        state.tagMeta = F.withTagMeta(state.tagMeta, tag, { pinned: !cur });
        save(); renderGrid(); renderTagManager();
      } else if (hide) {
        const tag = hide.closest('[data-tag]').dataset.tag;
        const cur = F.tagMetaFor(state.tagMeta, tag).hidden;
        state.tagMeta = F.withTagMeta(state.tagMeta, tag, { hidden: !cur });
        save(); renderGrid(); renderTagManager();
      } else if (del) {
        const tag = del.closest('[data-tag]').dataset.tag;
        if (!(await swConfirm({ title: L('تحذف التاج «' + tag + '»؟', 'Delete the tag "' + tag + '"?'), text: L('هيتشال من كل الريلز.', 'It will be removed from every reel.'), confirmText: L('احذف', 'Delete') }))) return;
        const res = F.deleteTag(state.entries, state.tagMeta, tag);
        state.entries = res.entries;
        state.tagMeta = res.meta;
        filter.tags = filter.tags.filter((t) => F.tagKey(t) !== F.tagKey(tag));
        save(); refreshCurrentView(); renderTagManager();
        toast('اتحذف التاج من كل الريلز.', 'warn');
        const api = cloudApi();
        if (api && api.signedIn() && api.deleteTag) void api.deleteTag(tag);
      }
    });

    els.tagManagerList.addEventListener('change', (ev) => {
      const input = ev.target.closest('[data-rename]');
      if (!input) return;
      const oldTag = input.dataset.rename;
      const next = input.value.trim();
      if (!next || F.tagKey(next) === F.tagKey(oldTag)) { input.value = oldTag; return; }
      const res = F.renameTag(state.entries, state.tagMeta, oldTag, next);
      state.entries = res.entries;
      state.tagMeta = res.meta;
      filter.tags = filter.tags.map((t) => (F.tagKey(t) === F.tagKey(oldTag) ? next : t));
      save(); refreshCurrentView(); renderTagManager();
      toast('اتغيّر اسم التاج لـ«' + next + '».', 'ok');
    });

    els.watchBack.addEventListener('click', () => navigateTo('#/'));
    els.watchPlay.addEventListener('click', watchPlay);
    els.watchFav.addEventListener('click', () => toggleFav(route.id));
    els.watchEdit.addEventListener('click', () => openEdit(route.id));
    els.watchDelete.addEventListener('click', () => deleteEntry(route.id));
    els.watchPrev.addEventListener('click', () => stepWatch(-1));
    els.watchNext.addEventListener('click', () => stepWatch(1));
    renderFooter();
    $$('.foot-link').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.footView) {
          state.prefs.onlyFav = b.dataset.footView === 'fav';
          filter.untagged = b.dataset.footView === 'untagged';
          filter.tags = []; filter.source = ''; filter.query = ''; filter.page = 1;
          if (els.search) els.search.value = '';
          if (route.view === 'watch') navigateTo('#/'); else renderGrid();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (b.dataset.footSrc) {
          filter.source = b.dataset.footSrc === 'other' ? '' : b.dataset.footSrc;
          filter.page = 1;
          if (b.dataset.footSrc === 'other') { filter.source = ''; filter.query = 'source:other'; }
          if (route.view === 'watch') navigateTo('#/'); else renderGrid();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (b.dataset.footSearch) { navigateTo('#/search'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        if (b.dataset.footAdd) { navigateTo('#/add'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        if (b.dataset.foot) {
          const target = document.querySelector('[data-menu="' + b.dataset.foot + '"]');
          if (target) target.click();
        }
      });
    });
    const footTheme = document.getElementById('footTheme');
    if (footTheme && els.themeToggle) footTheme.addEventListener('click', () => els.themeToggle.click());

    // ===== صفحة البحث والفلترة =====
    const sq = document.getElementById('sq');
    if (sq) {
      sq.addEventListener('input', () => { sState.q = sq.value; renderSearch(); });
      sq.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { sq.value = ''; sState.q = ''; renderSearch(); } });
    }
    const sqClear = document.getElementById('sqClear');
    if (sqClear) sqClear.addEventListener('click', () => { sState.q = ''; renderSearch(); if (sq) sq.focus(); });
    const sqFav = document.getElementById('sqFav');
    if (sqFav) sqFav.addEventListener('change', () => { sState.fav = sqFav.checked; renderSearch(); });
    const sqCover = document.getElementById('sqCover');
    if (sqCover) sqCover.addEventListener('change', () => { sState.cover = sqCover.checked; renderSearch(); });
    const sqUntagged = document.getElementById('sqUntagged');
    if (sqUntagged) sqUntagged.addEventListener('change', () => { sState.untagged = sqUntagged.checked; renderSearch(); });
    [['sqHasArticle', 'hasArticle'], ['sqHasRes', 'hasRes'], ['sqHasCode', 'hasCode'], ['sqNoComment', 'noComment']].forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { sState[key] = el.checked; renderSearch(); });
    });
    const sqDomainEl = document.getElementById('sqDomain');
    if (sqDomainEl) sqDomainEl.addEventListener('change', () => { sState.domain = sqDomainEl.value; renderSearch(); });
    const sqDatesClear = document.getElementById('sqDatesClear');
    if (sqDatesClear) sqDatesClear.addEventListener('click', () => {
      sState.after = ''; sState.before = '';
      if (datePicker) datePicker.clear();
      renderSearch();
    });
    const sqSort = document.getElementById('sqSort');
    if (sqSort) sqSort.addEventListener('change', () => { sState.sort = sqSort.value; renderSearch(); });
    const sqTagMode = document.getElementById('sqTagMode');
    if (sqTagMode) sqTagMode.addEventListener('click', () => { sState.mode = sState.mode === 'and' ? 'or' : 'and'; renderSearch(); });
    const sqReset = document.getElementById('sqReset');
    if (sqReset) sqReset.addEventListener('click', () => {
      Object.assign(sState, { q: '', tags: [], source: '', fav: false, cover: false, untagged: false, after: '', before: '', sort: 'new', mode: 'or' });
      if (datePicker) datePicker.clear();
      if (tagSelect) tagSelect.setValue([], true);
      renderSearch();
    });
    $$('[data-sview]').forEach((b) => b.addEventListener('click', () => { sState.view = b.dataset.sview; renderSearch(); }));
    // Enter في بحث الهيدر → صفحة البحث الكاملة
    if (els.search) {
      els.search.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          sState.q = els.search.value;
          navigateTo('#/search' + (sState.q ? '?q=' + encodeURIComponent(sState.q) : ''));
        }
      });
    }

    // ===== أدوات المشغل =====
    $$('.st-chip').forEach((c) => {
      c.addEventListener('click', () => {
        if (c.disabled) return;
        const rate = Number(c.dataset.rate) || 1;
        state.prefs.rate = rate;
        save();
        setRateChips(rate);
        applyRate(rate);
      });
    });
    const stLoop = document.getElementById('stLoop');
    if (stLoop) stLoop.addEventListener('click', () => {
      if (stLoop.disabled) return;
      const on = stLoop.getAttribute('aria-pressed') !== 'true';
      stLoop.setAttribute('aria-pressed', on ? 'true' : 'false');
      state.prefs.loop = on; save();
      const vid = nativeVideo();
      if (vid) vid.loop = on;
      else ytCmd('setLoop', [on ? 1 : 0]);
    });
    const stMute = document.getElementById('stMute');
    if (stMute) stMute.addEventListener('click', () => {
      if (stMute.disabled) return;
      const on = stMute.getAttribute('aria-pressed') !== 'true';
      stMute.setAttribute('aria-pressed', on ? 'true' : 'false');
      const vid = nativeVideo();
      if (vid) {
        vid.muted = on;
        if (!on) { try { void vid.play(); } catch (e) { /* تجاهل */ } }
        return;
      }
      // يوتيوب شغال في iframe — الأوامر بتمر عبر الـAPI
      ytCmd(on ? 'mute' : 'unMute', []);
      if (!on) ytCmd('playVideo', []);
    });
    const sndRetry = document.getElementById('stSoundRetry');
    if (sndRetry) sndRetry.addEventListener('click', () => {
      // إعادة تحميل إطار فيسبوك من جديد جوه ضغطة المستخدم — أفضل فرصة للصوت
      const entry = findEntry(route.id);
      if (!entry) return;
      const box = els.watchStage.getBoundingClientRect();
      const width = Math.max(200, Math.round(box.width || 360));
      const height = Math.max(300, Math.round(box.height || 640));
      const src = F.embedUrl(entry, { width: width, height: height, autoplay: false });
      els.watchFrame.innerHTML = '<iframe src="' + esc(src) + '&_r=' + Date.now() +
        '" title="مشغل فيسبوك" scrolling="no" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>';
    });
    const stReload = document.getElementById('stReload');
    if (stReload) stReload.addEventListener('click', () => watchPlay());
    /* v219: إيقاف/تشغيل — الزرار + الزرار الكبير فوق الفيديو + حالة الأزرار مع أحداث الفيديو */
    const stPauseBtn = document.getElementById('stPause');
    if (stPauseBtn) stPauseBtn.addEventListener('click', () => { togglePlayer(); });
    const stageBigPlay = document.getElementById('stageBigPlay');
    if (stageBigPlay) stageBigPlay.addEventListener('click', () => { togglePlayer(); });
    if (els.watchFrame) {
      ['play', 'pause', 'ended', 'loadedmetadata'].forEach((name) => {
        els.watchFrame.addEventListener(name, () => { renderPlayToggle(); }, true);
      });
    }
    const sSave = document.getElementById('setServerSave');
    if (sSave) sSave.addEventListener('click', () => {
      state.prefs.helperUrl = String(($('setServerUrl') || {}).value || '').trim().replace(/\/+$/, '');
      state.prefs.helperToken = String(($('setServerToken') || {}).value || '').trim();
      save();
      const h = document.getElementById('setServerHint');
      if (h) { h.textContent = L('اتحفظ.', 'Saved.'); h.dataset.kind = 'ok'; }
    });
    const sTest = document.getElementById('setServerTest');
    if (sTest) sTest.addEventListener('click', async () => {
      const h = document.getElementById('setServerHint');
      if (h) { h.textContent = L('بجرّب…', 'Testing…'); h.dataset.kind = ''; }
      const j = await serverHealth();
      if (h) {
        h.textContent = j && j.ok
          ? L('السيرفر شغال ✓ · yt-dlp: ' + (j.ytdlp || '؟') + ' · كوكيز: ' + (j.cookies ? 'موجودة' : 'مش موجودة') + ' · تخزين: ' + (j.storage ? 'جاهز' : 'مش متظبّط'), 'Server is up ✓')
          : L('السيرفر مش بيرد (' + ((j && j.reason) || 'netfail') + ') — اتأكد من العنوان والتوكن.', 'Server did not answer.');
        h.dataset.kind = j && j.ok ? 'ok' : 'bad';
      }
    });
    const hRefresh = document.getElementById('helperRefresh');
    if (hRefresh) hRefresh.addEventListener('click', () => { void renderHelperBox(); });
    const hClear = document.getElementById('helperClear');
    if (hClear) hClear.addEventListener('click', async () => {
      const r = await fbHelperFetch('/clear', 30000);
      toast(r && r.ok ? L('اتمسح ' + (r.removed || 0) + ' ملف (' + (Math.round((Number(r.bytes || 0) / (1024 * 1024)) * 10) / 10) + ' ميجا).', 'Removed ' + (r.removed || 0) + ' file(s).') : L('مقدرتش أمسح الملفات — المساعد شغال؟', 'Could not clear the files — is the helper running?'), r && r.ok ? 'ok' : 'warn', 4000);
      void renderHelperBox();
    });
    const sqFirst = document.getElementById('sqFirst');
    if (sqFirst) sqFirst.addEventListener('click', () => sGo(1));
    const sqPrev = document.getElementById('sqPrev');
    if (sqPrev) sqPrev.addEventListener('click', () => sGo(sState.page - 1));
    const sqNext = document.getElementById('sqNext');
    if (sqNext) sqNext.addEventListener('click', () => sGo(sState.page + 1));
    const sqLast = document.getElementById('sqLast');
    if (sqLast) sqLast.addEventListener('click', () => sGo(sPageCount(searchView().length)));
    const sqSize = document.getElementById('sqPageSize');
    if (sqSize) sqSize.addEventListener('change', () => { sState.size = Number(sqSize.value) || 50; sState.page = 1; renderSearch(); });
    if (els.stSwipe) els.stSwipe.addEventListener('click', () => setSwipe(!swipeOn()));
    if (els.stSwipeTop) els.stSwipeTop.addEventListener('click', () => setSwipe(!swipeOn()));
    txWire();
    const swipeInline = document.getElementById('stSwipeInline');
    if (swipeInline) swipeInline.addEventListener('click', () => setSwipe(!swipeOn()));
    const stDl = document.getElementById('stDownload');
    if (stDl) stDl.addEventListener('click', () => { const e = findEntry(route.id); if (e) void playFbHelper(e, 0); });
    document.addEventListener('wheel', onSwipeWheel, { passive: false });
    // v203: capture على window كمان — لو أي عنصر عمل stopPropagation على الـwheel، ده بيلقطه الأول
    window.addEventListener('wheel', (ev) => {
      if (!swipeOn() || !route || route.view !== 'watch') return;
      if (swipeSkipped(ev)) return;
      swipeWheelCore(ev);
    }, { passive: false, capture: true });
    document.addEventListener('touchstart', swipeTouchStart, { passive: true });
    document.addEventListener('touchmove', swipeTouchMove, { passive: false });
    document.addEventListener('touchend', swipeTouchEnd, { passive: true });
    document.addEventListener('touchcancel', swipeTouchCancel, { passive: true });
    ensureSwipeLayer();
    syncSwipeLayer();
    renderSwipe();
    const stCinema = document.getElementById('stCinema');
    if (stCinema) stCinema.addEventListener('click', () => {
      const on = !els.watchStage.classList.contains('is-cinema');
      els.watchStage.classList.toggle('is-cinema', on);
      stCinema.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const stFull = document.getElementById('stFull');
    if (stFull) stFull.addEventListener('click', () => {
      const el = els.watchStage;
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    });

    $$('.view-btn').forEach((b) => {
      b.addEventListener('click', () => { setViewMode(b.dataset.view); renderGrid(); });
    });
    if (els.ctxMenu) {
      document.addEventListener('click', (e) => { if (!els.ctxMenu.contains(e.target)) closeCtx(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCtx(); });
      document.addEventListener('scroll', closeCtx, true);
      document.addEventListener('contextmenu', (ev) => {
        const t = ev.target;
        if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
        const card = t && t.closest ? t.closest('.vcard') : null;
        ev.preventDefault();
        openCtx(ev.clientX, ev.clientY, card ? findEntry(card.dataset.id) : null);
      });
    }
    if (els.commentAdd) els.commentAdd.addEventListener('click', () => openCommentModal());

    els.editCancel.addEventListener('click', () => { els.watchEditor.hidden = true; });
    els.editCancel2.addEventListener('click', () => { els.watchEditor.hidden = true; });
    els.editForm.addEventListener('submit', saveEdit);
    els.editPosterClear.addEventListener('click', () => {
      editState.clear = true; editState.file = '';
      els.editPosterPreview.hidden = true;
      els.editPosterPreview.removeAttribute('src');
      els.editPosterHint.textContent = 'الغلاف هيتمسح لما تحفظ.';
      els.editPosterHint.className = 'hint warn';
    });
    els.editPosterFile.addEventListener('change', async () => {
      const file = els.editPosterFile.files && els.editPosterFile.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) { els.editPosterHint.textContent = 'الملف ده مش صورة.'; els.editPosterHint.className = 'hint bad'; return; }
      try {
        const poster = await blobToPoster(file);
        editState.file = poster; editState.clear = false;
        els.editPosterPreview.src = poster; els.editPosterPreview.hidden = false;
        els.editPosterHint.textContent = 'الصورة هتتحفظ مع الريل لما تدوس حفظ.';
        els.editPosterHint.className = 'hint good';
      } catch (e) {
        els.editPosterHint.textContent = 'مقدرتش أقرا الصورة دي.';
        els.editPosterHint.className = 'hint bad';
      }
    });
    els.editPosterFetch.addEventListener('click', async () => {
      els.editPosterHint.textContent = 'بجيب الغلاف من فيسبوك…';
      els.editPosterHint.className = 'hint';
      try {
        const meta = await fetchMeta(els.editUrl.value.trim());
        if (!meta.image) throw new Error('مفيش صورة');
        const poster = await fetchPoster(meta.image);
        if (!poster) throw new Error('مفيش صورة');
        editState.file = poster; editState.clear = false;
        els.editPosterPreview.src = poster; els.editPosterPreview.hidden = false;
        els.editPosterHint.textContent = 'جبت الغلاف. دوس حفظ.';
        els.editPosterHint.className = 'hint good';
      } catch (e) {
        els.editPosterHint.textContent = 'مقدرتش أجيب الغلاف من فيسبوك. الزق رابط صورة أو ارفع واحدة.';
        els.editPosterHint.className = 'hint warn';
      }
    });

    els.addToggle.addEventListener('click', () => setComposer(true, true));
    els.emptyDemo.addEventListener('click', loadDemo);
    els.fab.addEventListener('click', () => {
      navigateTo('#/add');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => { try { els.url.focus({ preventScroll: true }); } catch (e) {} }, 220);
    });
    if (els.addBack) els.addBack.addEventListener('click', () => navigateTo('#/'));

    // ===== صفحة المشاهدة: فولدر/قسم + تاجات =====
    let newKind = '';
    const showNewRow = (kind) => {
      newKind = kind;
      if (!els.collectNewRow) return;
      els.collectNewRow.hidden = false;
      if (els.collectNewName) { els.collectNewName.value = ''; els.collectNewName.placeholder = kind === 'folder' ? 'اسم الفولدر الجديد' : 'اسم القسم الجديد'; els.collectNewName.focus(); }
    };
    if (els.watchFolder) els.watchFolder.addEventListener('change', () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      entry.folderId = els.watchFolder.value || '';
      save();
      renderCollections();
      toast(entry.folderId ? 'اتحفظ في فولدر: ' + collName('folder', entry.folderId) : 'اتشال من الفولدر', 'ok', 2200);
    });
    if (els.watchSection) els.watchSection.addEventListener('change', () => {
      const entry = findEntry(route.id);
      if (!entry) return;
      entry.sectionId = els.watchSection.value || '';
      save();
      renderCollections();
      toast(entry.sectionId ? 'اتحفظ في قسم: ' + collName('section', entry.sectionId) : 'اتشال من القسم', 'ok', 2200);
    });
    if (els.watchFolderNew) els.watchFolderNew.addEventListener('click', () => showNewRow('folder'));
    if (els.watchSectionNew) els.watchSectionNew.addEventListener('click', () => showNewRow('section'));
    if (els.collectNewCancel) els.collectNewCancel.addEventListener('click', () => { if (els.collectNewRow) els.collectNewRow.hidden = true; });
    if (els.collectNewSave) els.collectNewSave.addEventListener('click', () => {
      const name = els.collectNewName ? els.collectNewName.value : '';
      const made = collCreate(newKind, name);
      if (!made) return;
      const entry = findEntry(route.id);
      if (entry) { entry[collField(newKind)] = made.id; save(); }
      if (els.collectNewRow) els.collectNewRow.hidden = true;
      renderCollections();
      renderWatch(entry);
      toast((newKind === 'folder' ? 'اتعمل فولدر واتحفظ: ' : 'اتعمل قسم واتحفظ: ') + made.name, 'ok', 3000);
    });
    if (els.collectNewName) els.collectNewName.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); if (els.collectNewSave) els.collectNewSave.click(); }
    });
    if (els.watchTagInput) els.watchTagInput.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ',') return;
      ev.preventDefault();
      const raw = els.watchTagInput.value.trim().replace(/[,،]$/, '');
      if (!raw) return;
      const entry = findEntry(route.id);
      if (!entry) return;
      const next = F.parseTags((entry.tags || []).concat([raw]));
      entry.tags = next;
      els.watchTagInput.value = '';
      save();
      renderWatch(entry);
    });
    if (els.relatedList) els.relatedList.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-rel]');
      if (b) navigateTo('#/watch/' + b.dataset.rel);
    });
    if (els.langToggle) els.langToggle.addEventListener('click', () => {
      const I = window.FRA_I18N;
      if (!I) return;
      I.setLang(I.lang() === 'en' ? 'ar' : 'en');
      if (window.FRA_PWA) window.FRA_PWA.syncManifest();
      F.setLocale(I.locale());
      state.prefs.lang = I.lang();
      save();
      refreshLibLang();
      routeNow();
    });
    [els.url, els.title].forEach((el) => { if (el) el.addEventListener('input', updatePreview); });
    if (els.addRecentList) els.addRecentList.addEventListener('click', (ev) => {
      const row = ev.target.closest('[data-open]');
      if (row) navigateTo('#/watch/' + row.dataset.open);
    });


    bindHash();

    document.addEventListener('keydown', (ev) => {
      const meta = ev.ctrlKey || ev.metaKey;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement && document.activeElement.tagName) || '');
      if (meta && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        els.search.focus(); els.search.select();
        return;
      }
      if (meta && ev.key === 'Enter' && els.addForm.contains(document.activeElement)) { els.addForm.requestSubmit(); return; }
      if (!meta && ev.key === '/' && !typing) { ev.preventDefault(); els.railSearch.focus(); if (window.matchMedia('(max-width: 860px)').matches) openRailDrawer(); return; }
      if (ev.key === 'Escape' && els.rail.classList.contains('is-open')) { closeRailDrawer(); return; }
      if (ev.key === 'Escape' && route.view === 'watch') { navigateTo('#/'); return; }
      if (typing) return;
      /* v219: مسافة = إيقاف/تشغيل في صفحة الريل (كان مفيش أي طريقة توقف الفيديو) */
      if (route.view === 'watch' && (ev.key === ' ' || ev.code === 'Space') && !document.querySelector('.swal2-container')) {
        const ae0 = document.activeElement;
        const tag0 = (ae0 && ae0.tagName ? ae0.tagName : '').toUpperCase();
        if (tag0 === 'BUTTON' || tag0 === 'A') return; // سيبها للزرار نفسه
        ev.preventDefault();
        togglePlayer();
        return;
      }
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        // v164: الأسهم مينفعش تسحب الصفحة وانت جوه مشغل/فيديو شغال أو مودال مفتوح
        const ae = document.activeElement;
        const tag = (ae && ae.tagName ? ae.tagName : '').toUpperCase();
        const inStage = !!(ae && ae.closest && ae.closest('#watchFrame'));
        const modal = !!document.querySelector('.swal2-container');
        // v171: في صفحة الريل الأسهم بتنقّل بين الريلز حتى لو التركيز على الفيديو أو جوه المشغل
        // (قبل كده كانت بتتلغى لو الفيديو عليه focus، فكانت بتبان «مش شغالة»)
        if (modal) return;
        if (route.view !== 'watch' && F.navKeyBlocked({ tag: tag, inStage: inStage, modal: modal })) return;
        const delta = ev.key === 'ArrowLeft' ? 1 : -1; // RTL: شمال = التالي
        if (route.view === 'watch') { ev.preventDefault(); stepWatch(delta); }
        else if (state.entries.length) {
          ev.preventDefault();
          const cards = $$('.vcard', els.list);
          if (!cards.length) return;
          const active = document.activeElement && document.activeElement.closest('.vcard');
          const i = active ? cards.indexOf(active) : -1;
          const nextIndex = i === -1 ? 0 : Math.min(cards.length - 1, Math.max(0, i + delta));
          cards[nextIndex].focus();
          cards[nextIndex].scrollIntoView({ block: 'nearest' });
        }
      }
      if (route.view === 'watch' && (ev.key === 'PageDown' || ev.key === ']')) { ev.preventDefault(); stepWatch(1); return; }
      if (route.view === 'watch' && (ev.key === 'PageUp' || ev.key === '[')) { ev.preventDefault(); stepWatch(-1); return; }
      if (route.view === 'grid' && (ev.key === 'PageDown' || ev.key === ']')) { ev.preventDefault(); gotoPage(filter.page + 1); return; }
      if (route.view === 'grid' && (ev.key === 'PageUp' || ev.key === '[')) { ev.preventDefault(); gotoPage(filter.page - 1); return; }
      if (ev.key === 'Enter' && route.view === 'grid' && document.activeElement && document.activeElement.classList.contains('vcard')) {
        const btn = document.activeElement.querySelector('[data-act="open"]');
        if (btn) btn.click();
      }
    });
  }

  /* ===== الفولدرات والأقسام ===== */
  let selection = new Set();
  let selectMode = false;

  function collList(kind) {
    if (kind === 'folder') { if (!Array.isArray(state.folders)) state.folders = []; return state.folders; }
    if (!Array.isArray(state.sections)) state.sections = [];
    return state.sections;
  }

  function collField(kind) { return kind === 'folder' ? 'folderId' : 'sectionId'; }

  function collFind(kind, id) { return collList(kind).find((c) => c.id === id) || null; }

  function collName(kind, id) { const c = collFind(kind, id); return c ? c.name : ''; }

  function collCreate(kind, name) {
    const clean = String(name || '').trim().slice(0, 40);
    if (!clean) return null;
    const list = collList(kind);
    const dup = list.find((c) => c.name.toLowerCase() === clean.toLowerCase());
    if (dup) return dup;
    const item = { id: 'col_' + F.uid(), name: clean, createdAt: new Date().toISOString() };
    list.push(item);
    save();
    return item;
  }

  function collAssign(kind, id, ids) {
    const field = collField(kind);
    (ids || []).forEach((eid) => {
      const e = findEntry(eid);
      if (e) e[field] = id || '';
    });
    save();
  }

  /** العدد الكلي للفولدر/القسم من غير أي فلتر — ده اللي التشغيل بيشغّله فعلًا */
  function collTotal(kind, id) {
    const field = collField(kind);
    return (state.entries || []).filter((e) => (e[field] || '') === id).length;
  }

  /* ===== v217: أرقام الشريط الجانبي بتتبع القسم/الفولدر المختار =====
     الفولدرات بتتحسب جوّه القسم المختار، والأقسام بتتحسب جوّه الفولدر المختار،
     و«بدون قسم / بدون فولدر» بيتحسبوا جوّه نفس النطاق — فكل رقم بيطابق اللي في الشبكة. */
  function collScope(kind) {
    const other = kind === 'folder'
      ? { field: 'sectionId', id: filter.section || '', none: !!filter.noSection, hide: !!(state.prefs && state.prefs.hideNoSection) }
      : { field: 'folderId', id: filter.folder || '', none: !!filter.noFolder, hide: !!(state.prefs && state.prefs.hideNoFolder) };
    const list = state.entries || [];
    if (other.id) return list.filter((e) => (e[other.field] || '') === other.id);
    if (other.none) return list.filter((e) => !(e[other.field] || ''));
    if (other.hide) return list.filter((e) => !!(e[other.field] || ''));
    return list;
  }

  /** وصف فلتر القسم/الفولدر الشغّال — بيظهر فوق الأرقام عشان تعرف الأرقام جوّه إيه */
  function scopeDescBits() {
    const bits = [];
    if (filter.section) bits.push(L('قسم «' + (collName('section', filter.section) || '—') + '»', 'section "' + (collName('section', filter.section) || '—') + '"'));
    if (filter.folder) bits.push(L('فولدر «' + (collName('folder', filter.folder) || '—') + '»', 'folder "' + (collName('folder', filter.folder) || '—') + '"'));
    if (filter.noSection) bits.push(L('بدون قسم', 'no section'));
    if (filter.noFolder) bits.push(L('بدون فولدر', 'no folder'));
    return bits;
  }

  /** النطاق اللي أرقام النوع ده بتتحسب جوّه (البُعد التاني) */
  function collScopeLabel(kind) {
    const isFolder = kind === 'folder';
    const otherId = isFolder ? filter.section : filter.folder;
    const otherNone = isFolder ? filter.noSection : filter.noFolder;
    if (otherId) {
      const name = collName(isFolder ? 'section' : 'folder', otherId) || '—';
      return L('جوّه ' + (isFolder ? 'قسم' : 'فولدر') + ' «' + name + '»', 'Inside ' + (isFolder ? 'section' : 'folder') + ' "' + name + '"');
    }
    if (otherNone) return isFolder ? L('جوّه اللي من غير قسم', 'Inside reels with no section') : L('جوّه اللي من غير فولدر', 'Inside reels with no folder');
    return '';
  }

  /** الريلز اللي فلتر القسم/الفولدر بيعرضهم — نفس منطق currentView في التنظيم */
  function orgScopeEntries() {
    let list = state.entries || [];
    if (filter.folder) list = list.filter((e) => (e.folderId || '') === filter.folder);
    if (filter.section) list = list.filter((e) => (e.sectionId || '') === filter.section);
    if (filter.noSection) list = list.filter((e) => !(e.sectionId || ''));
    else if (state.prefs && state.prefs.hideNoSection) list = list.filter((e) => !!(e.sectionId || ''));
    if (filter.noFolder) list = list.filter((e) => !(e.folderId || ''));
    else if (state.prefs && state.prefs.hideNoFolder) list = list.filter((e) => !!(e.folderId || ''));
    return list;
  }

  /** «كل الأرشيف» — بيمسح فلتر القسم/الفولدر بس، وسايب إخفاء اللي من غير قسم/فولدر زي ما هو */
  function clearScopeFilters() {
    filter.section = '';
    filter.folder = '';
    filter.noSection = false;
    filter.noFolder = false;
    filter.page = 1;
    renderGrid();
  }

  function collCount(kind, id) {
    const field = collField(kind);
    return collScope(kind).filter((e) => (e[field] || '') === id).length;
  }

  /* ===== v216: تشغيل فولدر/قسم + فلترة التنظيم + إسناد جماعي بتراجع ===== */
  let playlist = null;

  function unassignedCount(kind) {
    const field = collField(kind);
    return collScope(kind).filter((e) => !(e[field] || '')).length;
  }

  function filterCollection(kind, id) {
    if (kind === 'folder') {
      filter.folder = filter.folder === id ? '' : id;
      if (filter.folder) filter.noFolder = false;
    } else {
      filter.section = filter.section === id ? '' : id;
      if (filter.section) filter.noSection = false;
    }
    filter.page = 1;
    navigateTo('#/');
    renderGrid();
  }

  function toggleUnassigned(kind) {
    const key = kind === 'folder' ? 'noFolder' : 'noSection';
    filter[key] = !filter[key];
    if (filter[key]) {
      if (kind === 'folder') { filter.folder = ''; filter.noSection = false; }
      else { filter.section = ''; filter.noFolder = false; }
    }
    filter.page = 1;
    navigateTo('#/');
    renderGrid();
    toast(filter[key]
      ? (kind === 'folder' ? 'بتعرض اللي من غير فولدر بس' : 'بتعرض اللي من غير قسم بس')
      : 'رجعت تعرض الكل', 'ok', 2400);
  }

  function toggleHide(kind) {
    state.prefs = state.prefs || {};
    const key = kind === 'folder' ? 'hideNoFolder' : 'hideNoSection';
    state.prefs[key] = !state.prefs[key];
    if (state.prefs[key]) {
      if (kind === 'folder') filter.noFolder = false; else filter.noSection = false;
    }
    save();
    filter.page = 1;
    renderGrid();
    toast((state.prefs[key] ? 'بخفي ' : 'برجّع ') + (kind === 'folder' ? 'اللي من غير فولدر' : 'اللي من غير قسم'), 'ok', 2400);
  }

  function clearOrgFilter() {
    filter.noSection = false;
    filter.noFolder = false;
    if (state.prefs) { state.prefs.hideNoSection = false; state.prefs.hideNoFolder = false; }
    save();
    filter.page = 1;
    renderGrid();
  }

  function orgFilterOn() {
    return !!(filter.noSection || filter.noFolder ||
      (state.prefs && (state.prefs.hideNoSection || state.prefs.hideNoFolder)));
  }

  function renderOrgBtn() {
    if (!els.orgBtn) return;
    const on = orgFilterOn();
    els.orgBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.orgBtn.textContent = on ? 'تنظيم · مفعّل' : 'تنظيم';
  }

  function openOrgMenu(x, y) {
    const menu = els.ctxMenu;
    if (!menu) return;
    menu.innerHTML = '';
    const item = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemcheckbox');
      b.textContent = label;
      b.addEventListener('click', () => { closeCtx(); fn(); });
      menu.appendChild(b);
    };
    const hr = () => { const h = document.createElement('hr'); menu.appendChild(h); };
    const hideS = !!(state.prefs && state.prefs.hideNoSection);
    const hideF = !!(state.prefs && state.prefs.hideNoFolder);
    item((filter.noSection ? '✓ ' : '') + 'اللي من غير قسم بس (' + unassignedCount('section') + ')', () => toggleUnassigned('section'));
    item((filter.noFolder ? '✓ ' : '') + 'اللي من غير فولدر بس (' + unassignedCount('folder') + ')', () => toggleUnassigned('folder'));
    hr();
    item((hideS ? '✓ ' : '') + 'إخفاء اللي من غير قسم', () => toggleHide('section'));
    item((hideF ? '✓ ' : '') + 'إخفاء اللي من غير فولدر', () => toggleHide('folder'));
    hr();
    item('مسح فلتر التنظيم', () => clearOrgFilter());
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - r.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y + 8, window.innerHeight - r.height - 8)) + 'px';
  }

  function playlistActive() { return !!(playlist && playlist.ids && playlist.ids.length); }

  function renderPlaylistBar() {
    const box = els.watchPlaylist;
    if (!box) return;
    const on = playlistActive() && route.view === 'watch' && playlist.ids.indexOf(route.id) !== -1;
    box.hidden = !on;
    if (!on) return;
    const i = playlist.ids.indexOf(route.id);
    if (els.watchPlaylistKind) els.watchPlaylistKind.textContent = playlist.kind === 'folder' ? 'فولدر' : playlist.kind === 'section' ? 'قسم' : 'قايمة';
    if (els.watchPlaylistName) els.watchPlaylistName.textContent = playlist.name;
    if (els.watchPlaylistPos) els.watchPlaylistPos.textContent = (i + 1) + ' من ' + playlist.ids.length;
    if (els.watchPlaylistAuto) {
      els.watchPlaylistAuto.setAttribute('aria-pressed', playlist.auto ? 'true' : 'false');
      els.watchPlaylistAuto.textContent = playlist.auto ? 'التشغيل المتواصل: شغال' : 'التشغيل المتواصل: مقفول';
    }
  }

  /** شغّل كل ريلز فولدر أو قسم بالترتيب، من الأول */
  function playCollection(kind, id) {
    const c = collFind(kind, id);
    if (!c) return false;
    filter.folder = kind === 'folder' ? id : '';
    filter.section = kind === 'section' ? id : '';
    filter.noSection = false;
    filter.noFolder = false;
    filter.page = 1;
    const ids = currentView().map((e) => e.id);
    if (!ids.length) {
      toast(kind === 'folder' ? 'الفولدر ده مفيهوش ريلز لسه.' : 'القسم ده مفيهوش ريلز لسه.', 'warn', 3000);
      renderGrid();
      return false;
    }
    playlist = { kind: kind, id: id, name: c.name, ids: ids.slice(), auto: !(state.prefs && state.prefs.playlistAuto === false) };
    renderGrid();
    navigateTo('#/watch/' + ids[0]);
    toast((kind === 'folder' ? 'شغّال الفولدر: ' : 'شغّال القسم: ') + c.name + ' · ' + ids.length + ' ريل', 'ok', 3000);
    return true;
  }

  function stopPlaylist() {
    playlist = null;
    renderPlaylistBar();
    toast('قفلت التشغيل المتواصل.', 'ok', 2200);
  }

  function togglePlaylistAuto() {
    if (!playlist) return;
    playlist.auto = !playlist.auto;
    state.prefs = state.prefs || {};
    state.prefs.playlistAuto = playlist.auto;
    save();
    renderPlaylistBar();
  }

  /** إسناد جماعي بتراجع: بيرجّع القيم القديمة لكل ريل */
  function bulkAssign(kind, id, ids) {
    const field = collField(kind);
    const before = (ids || []).map((eid) => {
      const e = findEntry(eid);
      return e ? { id: e.id, was: e[field] || '' } : null;
    }).filter(Boolean);
    collAssign(kind, id, ids);
    return before;
  }

  function undoBulkAssign(kind, before) {
    const field = collField(kind);
    (before || []).forEach((b) => { const e = findEntry(b.id); if (e) e[field] = b.was; });
    save();
  }

  function renderCollectionPlay() {
    const btn = els.playCollection;
    if (!btn) return;
    const kind = filter.folder ? 'folder' : (filter.section ? 'section' : '');
    const id = kind === 'folder' ? filter.folder : filter.section;
    const c = kind ? collFind(kind, id) : null;
    if (!c) { btn.hidden = true; btn.textContent = ''; btn.dataset.kind = ''; btn.dataset.id = ''; return; }
    const n = collTotal(kind, id);
    btn.hidden = false;
    btn.disabled = n === 0;
    btn.dataset.kind = kind;
    btn.dataset.id = id;
    btn.textContent = '▶ شغّل ' + (kind === 'folder' ? 'الفولدر' : 'القسم') + ' «' + c.name + '» · ' + n;
    btn.title = 'تشغيل كل ريلز ' + (kind === 'folder' ? 'الفولدر' : 'القسم') + ' بالترتيب'; 
  }

  function renderCollections() {
    [['folder', 'railFolders'], ['section', 'railSections']].forEach(([kind, boxId]) => {
      const box = document.getElementById(boxId);
      if (!box) return;
      box.innerHTML = '';
      /* v217: شريط بيقول الأرقام جوّه إيه — بيظهر بس لما يكون في فلتر قسم/فولدر شغّال */
      const scopeLabel = collScopeLabel(kind);
      const scoped = !!scopeLabel;
      box.classList.toggle('is-scoped', scoped);
      if (scoped) {
        const chip = document.createElement('div');
        chip.className = 'rail-scope';
        chip.dataset.scope = kind;
        const txt = document.createElement('span');
        txt.className = 'rail-scope-text';
        txt.textContent = collScopeLabel(kind);
        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'rail-scope-clear';
        clear.textContent = L('كل الأرشيف', 'All');
        clear.title = L('شيل فلتر ' + (kind === 'folder' ? 'القسم' : 'الفولدر'), 'Clear the ' + (kind === 'folder' ? 'section' : 'folder') + ' filter');
        clear.addEventListener('click', () => clearScopeFilters());
        chip.appendChild(txt);
        chip.appendChild(clear);
        box.appendChild(chip);
      }
      const list = collList(kind);
      if (!list.length) {
        const p = document.createElement('p');
        p.className = 'rail-hint';
        p.textContent = kind === 'folder' ? 'مفيش فولدرات لسه — اضغط ＋' : 'مفيش أقسام لسه — اضغط ＋';
        box.appendChild(p);
      }
      list.forEach((c) => {
        const wrap = document.createElement('div');
        wrap.className = 'rail-collect-row';
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'rail-item rail-collect-item';
        row.dataset.coll = kind + ':' + c.id;
        const active = (kind === 'folder' ? filter.folder : filter.section) === c.id;
        if (active) row.classList.add('is-active');
        row.setAttribute('aria-pressed', active ? 'true' : 'false');
        const n = collCount(kind, c.id);
        const total = collTotal(kind, c.id);
        row.innerHTML = '<span class="rail-ico" aria-hidden="true">' + (kind === 'folder' ? '▤' : '◆') + '</span>' +
          '<span class="rail-item-label"><span class="coll-name"></span></span>' +
          '<span class="rail-count">' + n + '</span>';
        row.querySelector('.coll-name').textContent = c.name;
        if (scoped) {
          row.title = L(c.name + ' · ' + n + ' ' + scopeLabel + ' · ' + total + ' في الأرشيف كله',
            c.name + ' · ' + n + ' ' + scopeLabel + ' · ' + total + ' in the whole archive');
        }
        row.addEventListener('click', () => filterCollection(kind, c.id));
        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'rail-play';
        play.dataset.play = kind + ':' + c.id;
        play.textContent = '▶';
        play.title = (kind === 'folder' ? 'شغّل الفولدر' : 'شغّل القسم') + ' · ' + collTotal(kind, c.id) + ' ريل';
        play.setAttribute('aria-label', play.title);
        play.addEventListener('click', (ev) => { ev.stopPropagation(); playCollection(kind, c.id); });
        wrap.appendChild(row);
        wrap.appendChild(play);
        box.appendChild(wrap);
      });
      // v216: صف سريع لللي من غير قسم/فولدر — أسرع طريق للإسناد
      const un = document.createElement('div');
      un.className = 'rail-collect-row';
      const urow = document.createElement('button');
      urow.type = 'button';
      urow.className = 'rail-item rail-collect-item rail-unassigned';
      urow.dataset.unassigned = kind;
      const on = kind === 'folder' ? !!filter.noFolder : !!filter.noSection;
      if (on) urow.classList.add('is-active');
      urow.setAttribute('aria-pressed', on ? 'true' : 'false');
      urow.innerHTML = '<span class="rail-ico" aria-hidden="true">' + (kind === 'folder' ? '▢' : '◇') + '</span>' +
        '<span class="rail-item-label"><span class="coll-name"></span></span>' +
        '<span class="rail-count">' + unassignedCount(kind) + '</span>';
      urow.querySelector('.coll-name').textContent = kind === 'folder' ? 'بدون فولدر' : 'بدون قسم';
      urow.title = 'اعرض اللي لسه من غير ' + (kind === 'folder' ? 'فولدر' : 'قسم') + ' بس' + (scoped ? ' — ' + collScopeLabel(kind) : '');
      urow.addEventListener('click', () => toggleUnassigned(kind));
      un.appendChild(urow);
      box.appendChild(un);
    });
  }

  /** اقتراحات «لها علاقة»: تاجات مشتركة + نفس المصدر + كلمات مشتركة في العنوان */
  function relatedFor(entry, max) {
    if (!entry) return [];
    const myTags = new Set((entry.tags || []).map((t) => F.tagKey(t)));
    const words = new Set(String(entry.title || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));
    const mySrc = sourceInfo(entry).key;
    const scored = [];
    state.entries.forEach((e) => {
      if (e.id === entry.id) return;
      let score = 0;
      (e.tags || []).forEach((t) => { if (myTags.has(F.tagKey(t))) score += 4; });
      if (sourceInfo(e).key === mySrc) score += 1;
      String(e.title || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).forEach((w) => { if (w.length > 2 && words.has(w)) score += 2; });
      if (score > 0) scored.push({ e: e, score: score });
    });
    scored.sort((a, b) => b.score - a.score || String(b.e.createdAt).localeCompare(String(a.e.createdAt)));
    return scored.slice(0, max || 6).map((x) => x.e);
  }

  /* ===== مكتبات الفلترة والتاريخ ===== */
  let tagSelect = null;
  let datePicker = null;

  function isoDay(d) {
    if (!d) return '';
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function syncDates() {
    if (!datePicker) return;
    const want = sState.after || sState.before ? [sState.after || null, sState.before || null] : [];
    const cur = (datePicker.selectedDates || []).map(isoDay);
    const same = String(cur[0] || '') === String(sState.after || '') && String(cur[1] || '') === String(sState.before || '');
    if (same) return;
    if (!want.length) datePicker.clear();
    else datePicker.setDate(want, false);
  }

  function filterPlaceholder() {
    const en = I18.lang() === 'en';
    return { tags: en ? 'Pick tags…' : 'اختار تاجات…', dates: en ? 'Pick a date range' : 'اختار مدى التواريخ' };
  }

  function refreshLibLang() {
    const ph = filterPlaceholder();
    if (tagSelect) { tagSelect.settings.placeholder = ph.tags; tagSelect.inputState(); }
    const dEl = document.getElementById('sqDates');
    if (dEl) dEl.setAttribute('placeholder', ph.dates);
    if (datePicker) {
      datePicker.set('locale', I18.lang() === 'en' ? 'default' : (window.flatpickr.l10ns && window.flatpickr.l10ns.ar ? window.flatpickr.l10ns.ar : 'default'));
      datePicker.set('altFormat', I18.lang() === 'en' ? 'j M Y' : 'j F Y');
    }
  }

  function initFilterLibs() {
    const sel = document.getElementById('sqTagSelect');
    if (sel && window.TomSelect && !tagSelect) {
      const ph = filterPlaceholder();
      tagSelect = new window.TomSelect(sel, {
        plugins: ['remove_button', 'clear_button'],
        maxItems: null,
        placeholder: ph.tags,
        hidePlaceholder: false,
        onChange: (vals) => {
          const list = Array.isArray(vals) ? vals.slice() : (vals ? [vals] : []);
          sState.tags = list;
          renderSearch();
        }
      });
    }
    const dEl = document.getElementById('sqDates');
    if (dEl && window.flatpickr && !datePicker) {
      datePicker = window.flatpickr(dEl, {
        mode: 'range',
        dateFormat: 'Y-m-d',
        altInput: true,
        altFormat: I18.lang() === 'en' ? 'j M Y' : 'j F Y',
        locale: I18.lang() === 'en' ? 'default' : (window.flatpickr.l10ns && window.flatpickr.l10ns.ar ? window.flatpickr.l10ns.ar : 'default'),
        disableMobile: true,
        onChange: (dates) => {
          sState.after = dates[0] ? isoDay(dates[0]) : '';
          sState.before = dates[1] ? isoDay(dates[1]) : '';
          renderSearch();
        }
      });
    }
  }

  /* ===== صفحة إضافة ريل ===== */
  function updatePreview() {
    if (!els.pvThumb || !els.url) return;
    const raw = (els.url.value || '').trim();
    const tags = composerTags ? composerTags.get() : [];
    els.pvTags.innerHTML = '';
    tags.forEach((tag) => {
      const c = tagChipEl(tag, {});
      if (c) { c.setAttribute('data-raw', '1'); els.pvTags.appendChild(c); }
    });
    const info = raw ? F.normalizeUrl(raw) : null;
    const src = info && info.ok ? sourceInfo({ url: info.url }) : null;
    els.pvBadge.hidden = !src;
    if (src) {
      els.pvBadge.textContent = src.short;
      els.pvBadge.className = 'pv-badge src-' + src.key;
    }
    els.pvImg.hidden = true;
    els.pvThumb.classList.toggle('is-ready', !!(info && info.ok));
    if (!raw) {
      els.pvTitle.textContent = 'لسه مفيش رابط';
      els.pvTitle.removeAttribute('data-raw');
      els.pvMeta.textContent = 'الصق الرابط وهتشوف هنا نوعه ومصدره.';
      return;
    }
    if (!info.ok) {
      els.pvTitle.textContent = 'الرابط مش صالح';
      els.pvTitle.removeAttribute('data-raw');
      els.pvMeta.textContent = 'الصق رابط ريل من فيسبوك أو فيديو من يوتيوب.';
      return;
    }
    const dup = state.entries.find((e) => e.url === info.url);
    const typed = (els.title.value || '').trim();
    const shown = typed || (dup && dup.title) || '';
    els.pvTitle.textContent = shown || kindText(info.kind);
    if (shown) els.pvTitle.setAttribute('data-raw', '1');
    else els.pvTitle.removeAttribute('data-raw');
    els.pvMeta.textContent = dup ? 'الرابط ده محفوظ قبل كده' : (info.isFacebook ? 'هيتشغل جوه المشغل' : 'هيتحفظ كرابط خارجي');
  }

  function renderRecent() {
    if (!els.addRecent || !els.addRecentList) return;
    const list = state.entries.slice(0, 3);
    els.addRecent.hidden = !list.length;
    els.addRecentList.innerHTML = '';
    list.forEach((e) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'recent-row';
      row.dataset.open = e.id;
      const t = document.createElement('span');
      t.className = 'recent-title';
      t.textContent = e.title || 'ريل';
      t.setAttribute('data-raw', '1');
      const m = document.createElement('span');
      m.className = 'recent-meta muted small';
      m.textContent = sourceInfo(e).short + ' · ' + F.formatDate(e.createdAt);
      row.appendChild(t);
      row.appendChild(m);
      els.addRecentList.appendChild(row);
    });
  }

  function renderAddPage() {
    updatePreview();
    renderRecent();
  }

  // متابعة سرعة يوتيوب الحقيقية من رسائل المشغل
  window.addEventListener('message', (ev) => {
    if (!/youtube(-nocookie)?\.com$/.test((() => { try { return new URL(ev.origin).host; } catch (e) { return ''; } })())) return;
    let data = ev.data;
    try { if (typeof data === 'string') data = JSON.parse(data); } catch (e) { return; }
    const info = data && (data.info || (data.infoDelivery && data.infoDelivery.data));
    if (info && typeof info.playbackRate === 'number' && info.playbackRate > 0) setRateChips(info.playbackRate);
  });

  /* ===== v95: تحديث النسخة، سجل الأخطاء، المساحة، المشاركة، اللصق ===== */
  const ERR_KEY = 'fra.errlog.v1';
  const ERR_MAX = 20;

  function errorLog() {
    const raw = readJsonLS(ERR_KEY);
    return Array.isArray(raw) ? raw.filter((r) => r && r.msg) : [];
  }

  function logError(kind, msg, extra) {
    try {
      const text = String(msg == null ? '' : msg).slice(0, 300);
      if (!text) return errorLog();
      const item = Object.assign({ at: new Date().toISOString(), kind: String(kind || 'app'), msg: text }, extra || {});
      writeJsonLS(ERR_KEY, F.pushErrorLog(errorLog(), item, ERR_MAX));
      if (els.setErrs) renderErrors();
      return errorLog();
    } catch (e) { return []; }
  }

  function clearErrors() {
    writeJsonLS(ERR_KEY, []);
    renderErrors();
    renderVersionLine();
    toast(L('اتمسح سجل الأخطاء.', 'Error log cleared.'), 'ok');
  }

  function renderErrors() {
    if (!els.setErrs) return;
    const list = errorLog();
    els.setErrs.innerHTML = '';
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'err-row muted small';
      li.textContent = L('مفيش أخطاء مسجلة.', 'No errors logged.');
      els.setErrs.appendChild(li);
      return;
    }
    list.slice(0, 8).forEach((row) => {
      const li = document.createElement('li');
      li.className = 'err-row';
      const when = document.createElement('span');
      when.className = 'err-when';
      when.textContent = (row.at ? F.formatDate(row.at) : '') + (row.count > 1 ? ' ×' + row.count : '');
      const what = document.createElement('span');
      what.className = 'err-msg';
      what.textContent = (row.kind ? row.kind + ': ' : '') + row.msg;
      li.appendChild(when);
      li.appendChild(what);
      els.setErrs.appendChild(li);
    });
  }

  function errorsText() {
    return errorLog().map((r) => (r.at || '') + ' · ' + (r.kind || '') + ' · ' + r.msg + (r.count > 1 ? ' ×' + r.count : '')).join('\n');
  }

  function appVersion() {
    const meta = document.querySelector('meta[name="app-version"]');
    if (meta) {
      const v = String(meta.getAttribute('content') || '').trim();
      if (v) return v;
    }
    const src = Array.from(document.querySelectorAll('script[src]'))
      .map((s) => s.getAttribute('src') || '')
      .find((s) => /app\.js/.test(s));
    const m = src && src.match(/[?&]v=(\d+)/);
    return m ? m[1] : '';
  }

  /* v187: قسم «مساعد الأرشيف» في الإعدادات — الفولدر، الملفات المحفوظة، وحجمها */
  async function renderHelperBox() {
    const st = document.getElementById('helperState');
    const folder = document.getElementById('helperFolder');
    const list = document.getElementById('helperFiles');
    if (!st || !folder || !list) return;
    const up = await fbHelperHealth();
    if (up !== 'up') {
      st.textContent = L('المساعد مش شغال دلوقتي — شغّله من فولدر fb-helper (دوبل كليك على start.bat) وسيب نافذته مفتوحة.', 'The helper is not running — start it from the fb-helper folder (double-click start.bat) and keep its window open.');
      st.dataset.kind = 'bad';
      folder.textContent = '';
      list.innerHTML = '';
      return;
    }
    st.textContent = L('المساعد شغال ✓', 'The helper is running ✓');
    st.dataset.kind = 'ok';
    const j = await fbHelperFetch('/status', 6000);
    const dir = (j && j.dir) || '';
    const files = (j && j.files) || [];
    const total = Number((j && j.totalBytes) || 0);
    folder.textContent = L('الفولدر: ' + (dir || '—') + ' · ' + files.length + ' ريل · ' + (Math.round((total / (1024 * 1024)) * 10) / 10) + ' ميجا',
      'Folder: ' + (dir || '—') + ' · ' + files.length + ' reels · ' + (Math.round((total / (1024 * 1024)) * 10) / 10) + ' MB');
    list.innerHTML = '';
    files.slice(0, 12).forEach((f) => {
      const li = document.createElement('li');
      const entryId = String(f.id || '').replace(/\.mp4$/i, '');
      const e = findEntry(entryId);
      const title = e && e.title ? e.title : (f.id || f.file || '');
      li.textContent = title + ' — ' + (Math.round((Number(f.size || 0) / (1024 * 1024)) * 10) / 10) + ' ميجا';
      list.appendChild(li);
    });
  }

  function renderVersionLine() {
    if (!els.setVersion) return;
    const v = appVersion();
    const m = state.meta || {};
    const bits = [];
    bits.push(v ? L('الإصدار v' + v, 'Version v' + v) : L('إصدار غير معروف', 'Version unknown'));
    if (m.fromOldKey) bits.push(L('اترقّى من fra.v2 في ' + F.formatDate(m.fromOldKey), 'Upgraded from fra.v2 on ' + F.formatDate(m.fromOldKey)));
    if (m.articlesMigratedAt) bits.push(L('ترحيل المقالات: ' + F.formatDate(m.articlesMigratedAt), 'Articles migrated: ' + F.formatDate(m.articlesMigratedAt)));
    bits.push(L(errorLog().length + ' خطأ مسجل', errorLog().length + ' errors logged'));
    els.setVersion.textContent = bits.join(' · ');
  }

  async function storeBytes(store) {
    const all = await idb.all(store);
    let bytes = 0;
    all.forEach((v) => { try { bytes += JSON.stringify(v).length; } catch (e) { /* تجاهل */ } });
    return { count: all.size, bytes: bytes };
  }

  async function storageReport() {
    const out = { usage: 0, quota: 0, percent: 0, available: false, thumbs: 0, thumbBytes: 0, articles: 0, articleBytes: 0, transcripts: 0, transcriptBytes: 0, snaps: 0, snapBytes: 0 };
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        out.usage = Number(est && est.usage) || 0;
        out.quota = Number(est && est.quota) || 0;
        out.percent = F.storagePercent(out.usage, out.quota);
        out.available = out.quota > 0;
      }
    } catch (e) { logError('storage', 'estimate failed'); }
    const t = thumbStats();
    out.thumbs = t.count;
    out.thumbBytes = t.bytes;
    const arts = await storeBytes(ART_STORE);
    out.articles = arts.count; out.articleBytes = arts.bytes;
    const trs = await storeBytes(TR_STORE);
    out.transcripts = trs.count; out.transcriptBytes = trs.bytes;
    const sn = await storeBytes(SNAP_STORE);
    out.snaps = sn.count; out.snapBytes = sn.bytes;
    return out;
  }

  function renderStorage(rep) {
    const r = rep || {};
    if (els.setSpaceFill) els.setSpaceFill.style.width = Math.max(1, Math.min(100, r.percent || 0)) + '%';
    if (!els.setSpaceText) return;
    const bits = [];
    if (r.available) bits.push(L('مستخدم ' + F.formatBytes(r.usage) + ' من ' + F.formatBytes(r.quota) + ' (' + r.percent + '%)', 'Using ' + F.formatBytes(r.usage) + ' of ' + F.formatBytes(r.quota) + ' (' + r.percent + '%)'));
    else bits.push(L('المتصفح مش بيقول المساحة المتاحة.', 'The browser does not report available space.'));
    bits.push(L('مصغرات: ' + r.thumbs + ' (' + F.formatBytes(r.thumbBytes) + ')', 'Thumbnails: ' + r.thumbs + ' (' + F.formatBytes(r.thumbBytes) + ')'));
    bits.push(L('مقالات: ' + r.articles + ' (' + F.formatBytes(r.articleBytes) + ')', 'Articles: ' + r.articles + ' (' + F.formatBytes(r.articleBytes) + ')'));
    bits.push(L('ترجمات: ' + r.transcripts + ' (' + F.formatBytes(r.transcriptBytes) + ')', 'Transcripts: ' + r.transcripts + ' (' + F.formatBytes(r.transcriptBytes) + ')'));
    bits.push(L('نسخ محلية: ' + r.snaps + ' (' + F.formatBytes(r.snapBytes) + ')', 'Snapshots: ' + r.snaps + ' (' + F.formatBytes(r.snapBytes) + ')'));
    els.setSpaceText.textContent = bits.join(' · ');
  }

  async function refreshStorage() {
    const rep = await storageReport();
    renderStorage(rep);
    return rep;
  }

  /* شريط «نسخة جديدة متاحة» */
  let swReg = null;
  let pendingWorker = null;
  let swReloading = false;
  let swShouldReload = false;

  function showUpdate(worker) {
    pendingWorker = worker || null;
    if (gateMode) return; // على البوابة مفيش أي حاجة غير صفحة الدخول
    if (els.updateBar) els.updateBar.hidden = false;
  }

  function hideUpdate() {
    if (els.updateBar) els.updateBar.hidden = true;
  }

  function applyUpdate() {
    const w = pendingWorker || (swReg && swReg.waiting);
    swShouldReload = true;
    if (w && w.postMessage) {
      try { w.postMessage('skip-waiting'); } catch (e) { logError('sw', 'skip-waiting failed'); }
    }
    setTimeout(() => { try { location.reload(); } catch (e) { /* تجاهل */ } }, 500);
  }

  /* v175: نسخة جديدة تتطبّق لوحدها — من غير ما المستخدم يدوس «تحديث».
     قبل كده لو الصفحة مفتوحة من قبل النشر، كانت تفضل شغالة بالكود القديم،
     فإصلاح زي ريلز روابط المشاركة ما كانش بيوصله غير بعد ريفريش يدوي. */
  function autoApplyUpdate(worker) {
    if (!worker || !worker.postMessage) return;
    if (document.querySelector('.swal2-container')) return; // مبنقطعش مودال مفتوح
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '')) return; // ولا بنقطع كتابة
    try { worker.postMessage('skip-waiting'); } catch (e) { logError('sw', 'skip-waiting auto failed'); }
    swShouldReload = true;
  }

  function watchSw(reg) {
    if (!reg) return;
    if (reg.waiting && navigator.serviceWorker && navigator.serviceWorker.controller) {
      showUpdate(reg.waiting);
      autoApplyUpdate(reg.waiting);
    }
    if (typeof reg.addEventListener !== 'function') return;
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w || typeof w.addEventListener !== 'function') return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker && navigator.serviceWorker.controller) {
          showUpdate(w);
          autoApplyUpdate(w);
        }
      });
    });
  }

  /* Share Target: من شير شيت الموبايل للتطبيق */
  function handleShare(search) {
    const p = F.shareTargetParams(search);
    if (!p.ok) return false;
    navigateTo('#/add');
    if (els.url) {
      els.url.value = p.url;
      els.url.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (els.title && p.title && !els.title.value) els.title.value = p.title.slice(0, 160);
    if (els.comment && p.text && !els.comment.value && p.text !== p.url) els.comment.value = p.text.slice(0, 500);
    try { history.replaceState(null, '', location.pathname + '#/add'); } catch (e) { /* تجاهل */ }
    toast(L('الرابط جاهز — اكتب تعليقك واحفظ.', 'Link ready — add your note and save.'), 'ok');
    return true;
  }

  async function pasteFromClipboard() {
    const clip = navigator.clipboard;
    if (!clip || !clip.readText) {
      toast(L('المتصفح مش بيسمح باللصق من الزرار ده. الصق يدوي في الخانة.', 'This browser does not allow paste from a button. Paste manually.'), 'warn', 6000);
      return false;
    }
    let text = '';
    try { text = await clip.readText(); }
    catch (e) {
      logError('clipboard', 'read denied');
      toast(L('مقدرتش أقرا الحافظة — اسمح باللصق أو الصق يدوي.', 'Could not read the clipboard — allow paste or paste manually.'), 'warn', 6000);
      return false;
    }
    const p = F.shareTargetParams('?text=' + encodeURIComponent(text || ''));
    const url = p.ok ? p.url : String(text || '').trim();
    if (!url) {
      toast(L('الحافظة فاضية.', 'The clipboard is empty.'), 'warn');
      return false;
    }
    if (els.url) {
      els.url.value = url;
      els.url.dispatchEvent(new Event('input', { bubbles: true }));
    }
    toast(L('اتلصق الرابط.', 'Link pasted.'), 'ok');
    return true;
  }

  function bindV95() {
    if (els.pasteUrl) els.pasteUrl.addEventListener('click', () => { void pasteFromClipboard(); });
    if (els.updateGo) els.updateGo.addEventListener('click', applyUpdate);
    if (els.updateLater) els.updateLater.addEventListener('click', hideUpdate);
    if (els.setSpaceRefresh) els.setSpaceRefresh.addEventListener('click', () => { void refreshStorage(); });
    if (els.setErrCopy) els.setErrCopy.addEventListener('click', async () => {
      const txt = errorsText();
      if (!txt) { toast(L('السجل فاضي.', 'The log is empty.'), 'warn'); return; }
      const ok = await copyText(txt);
      toast(ok ? L('اتنسخ السجل.', 'Log copied.') : L('مقدرتش أنسخ.', 'Could not copy.'), ok ? 'ok' : 'bad');
    });
    if (els.setErrClear) els.setErrClear.addEventListener('click', clearErrors);
    window.addEventListener('error', (ev) => { logError('js', (ev && ev.message) || 'script error'); });
    window.addEventListener('unhandledrejection', (ev) => {
      const r = ev && ev.reason;
      logError('promise', (r && (r.message || String(r))) || 'unhandled rejection');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && swReg && typeof swReg.update === 'function') swReg.update().catch(() => {});
    });
  }

  /* ===== v96: طبّقته، الأرشيف القديم، ملخص قابل للنسخ، دمج التاجات ===== */
  function toggleApplied() {
    const entry = findEntry(route.id);
    if (!entry) return null;
    entry.applied = !entry.applied;
    entry.appliedAt = entry.applied ? new Date().toISOString() : '';
    save();
    renderWatch(entry);
    toast(entry.applied ? L('اتسجل: طبّقته ✓', 'Marked: applied ✓') : L('اتشال علم «طبّقته».', 'Removed the applied mark.'), 'ok');
    return entry;
  }

  function renderArchiveChip() {
    if (!els.archiveChip) return;
    const days = archiveDays();
    const n = days ? F.archivedCount(state.entries, days, new Date().toISOString()) : 0;
    const only = filter.archived === 'only';
    if (!days) {
      els.archiveChip.hidden = true;
      els.archiveChip.textContent = '';
      return;
    }
    els.archiveChip.hidden = false;
    els.archiveChip.setAttribute('aria-pressed', only ? 'true' : 'false');
    els.archiveChip.textContent = only
      ? L('ارجع للشبكة', 'Back to grid')
      : L('الأرشيف القديم (' + n + ')', 'Old archive (' + n + ')');
  }

  function toggleArchiveView() {
    filter.archived = filter.archived === 'only' ? '' : 'only';
    filter.page = 1;
    renderGrid();
  }

  function setArchiveDays(value) {
    const n = Math.max(0, Math.min(3650, Math.floor(Number(value) || 0)));
    state.prefs = state.prefs || {};
    state.prefs.archiveAfterDays = n;
    save();
    filter.archived = '';
    renderGrid();
    renderSidebar();
    if (els.setArchiveOut) {
      const count = n ? F.archivedCount(state.entries, n, new Date().toISOString()) : 0;
      setHint(els.setArchiveOut, n ? L('مفعّل: ' + n + ' يوم · ' + count + ' ريل في الأرشيف القديم دلوقتي', 'On: ' + n + ' days · ' + count + ' reels in the old archive now') : L('مقفول — مفيش ريل بيتخبّى.', 'Off — nothing is hidden.'), '');
    }
    return n;
  }

  async function copyDigest() {
    const txt = F.digestText(state.entries, { days: 7, nowIso: new Date().toISOString() });
    const ok = await copyText(txt);
    toast(ok ? L('اتنسخ ملخص الأسبوع — جاهز للصق في أي مكان.', 'Weekly digest copied — ready to paste anywhere.') : L('مقدرتش أنسخ.', 'Could not copy.'), ok ? 'ok' : 'bad');
    return ok;
  }

  async function mergeTagFlow(from) {
    const tags = F.tagList(state.entries, state.tagMeta).map((t) => t.tag).filter((t) => F.tagKey(t) !== F.tagKey(from));
    if (!tags.length) {
      toast(L('مفيش تاج تاني تدمج فيه.', 'No other tag to merge into.'), 'warn');
      return null;
    }
    const to = await swPrompt(L('تدمج «' + from + '» في أي تاج؟', 'Merge “' + from + '” into which tag?'), tags.join('، '));
    const target = String(to == null ? '' : to).trim();
    if (!target) return null;
    const res = F.mergeTag(state, from, target);
    save();
    renderTagManager();
    renderSidebar();
    renderGrid();
    toast(L('اتدمج: ' + res.moved + ' ريل من «' + from + '» لـ«' + target + '».', 'Merged: ' + res.moved + ' reels from “' + from + '” into “' + target + '”.'), 'ok', 6000);
    return res;
  }

  function bindV96() {
    if (els.watchApplied) els.watchApplied.addEventListener('click', toggleApplied);
    if (els.reviewCopy) els.reviewCopy.addEventListener('click', () => { void copyDigest(); });
    if (els.archiveChip) els.archiveChip.addEventListener('click', toggleArchiveView);
    if (els.setArchiveDays) {
      els.setArchiveDays.addEventListener('change', () => setArchiveDays(els.setArchiveDays.value));
    }
    if (els.tagManagerList) {
      els.tagManagerList.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-merge]') : null;
        if (!btn) return;
        const row = btn.closest('.tag-row');
        const nameInput = row && row.querySelector('[data-rename]');
        const from = nameInput ? nameInput.value : (row && row.dataset.tag) || '';
        if (!from) return;
        ev.preventDefault();
        void mergeTagFlow(from);
      });
    }
  }

  /* ===== v97: موضع القراءة، في مثل هذا اليوم، رف الشهور ===== */
  const READ_KEY = 'fra.readpos.v1';

  function readPositions() {
    const raw = readJsonLS(READ_KEY);
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function saveReadPos(id, pct) {
    if (!id) return;
    const all = readPositions();
    const v = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    all[id] = { pct: v, at: new Date().toISOString() };
    writeJsonLS(READ_KEY, all);
  }

  function getReadPos(id) {
    const all = readPositions();
    return (id && all[id]) || null;
  }

  function scrollPct() {
    const el = document.scrollingElement || document.documentElement;
    const max = (el.scrollHeight || 0) - (el.clientHeight || 0);
    if (max <= 0) return 0;
    return (el.scrollTop / max) * 100;
  }

  function trackReading() {
    if (route.view !== 'article' || !route.id) return;
    saveReadPos(route.id, scrollPct());
  }

  function restoreReading(id) {
    const pos = getReadPos(id);
    if (!pos || pos.pct < 3) return;
    setTimeout(() => {
      const el = document.scrollingElement || document.documentElement;
      const max = (el.scrollHeight || 0) - (el.clientHeight || 0);
      if (max > 0) window.scrollTo(0, Math.round((pos.pct / 100) * max));
    }, 120);
  }

  /* ===== v215: تفضيلات واجهة محفوظة في قاعدة البيانات ===== */
  function uiPrefs() {
    state.prefs = state.prefs || {};
    if (!state.prefs.ui || typeof state.prefs.ui !== 'object') state.prefs.ui = {};
    return state.prefs.ui;
  }

  function setUiPref(key, value) {
    const ui = uiPrefs();
    ui[key] = value;
    state.meta = state.meta || {};
    state.meta.prefsUpdatedAt = new Date().toISOString();
    save();
    if (typeof cloudSync === 'function') setTimeout(() => { void cloudSync('prefs'); }, 400);
    return ui;
  }

  function renderResumeRow() {
    if (!els.resumeRow || !els.resumeList) return;
    if (uiPrefs().resumeHidden) { els.resumeRow.hidden = true; els.resumeList.innerHTML = ''; return; }
    const all = readPositions();
    const rows = Object.keys(all)
      .map((id) => ({ id: id, pos: all[id], entry: findEntry(id) }))
      .filter((r) => r.entry && r.pos && r.pos.pct >= 3 && r.pos.pct <= 97)
      .sort((a, b) => String(b.pos.at).localeCompare(String(a.pos.at)))
      .slice(0, 4);
    els.resumeRow.hidden = !rows.length;
    els.resumeList.innerHTML = '';
    rows.forEach((r) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'resume-card';
      b.dataset.id = r.id;
      const t = document.createElement('span');
      t.className = 'resume-title';
      t.textContent = r.entry.title || 'ريل';
      t.setAttribute('data-raw', '1');
      const m = document.createElement('span');
      m.className = 'resume-meta';
      m.textContent = L('وصلت ' + r.pos.pct + '%', r.pos.pct + '% read');
      b.appendChild(t);
      b.appendChild(m);
      b.addEventListener('click', () => navigateTo('#/article/' + r.id));
      els.resumeList.appendChild(b);
    });
  }

  function renderOnDayRow() {
    if (!els.onDayRow || !els.onDayList) return;
    if (uiPrefs().onDayHidden) { els.onDayRow.hidden = true; els.onDayList.innerHTML = ''; return; }
    const list = F.onThisDay(state.entries, new Date().toISOString()).slice(0, 4);
    els.onDayRow.hidden = !list.length;
    els.onDayList.innerHTML = '';
    list.forEach((e) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'resume-card';
      b.dataset.id = e.id;
      const t = document.createElement('span');
      t.className = 'resume-title';
      t.textContent = e.title || 'ريل';
      t.setAttribute('data-raw', '1');
      const m = document.createElement('span');
      m.className = 'resume-meta';
      m.textContent = F.formatDate(e.createdAt);
      b.appendChild(t);
      b.appendChild(m);
      b.addEventListener('click', () => navigateTo('#/watch/' + e.id));
      els.onDayList.appendChild(b);
    });
  }

  function renderMonths() {
    if (!els.railMonths) return;
    const buckets = F.monthBuckets(state.entries).slice(0, 24);
    els.railMonths.innerHTML = '';
    if (!buckets.length) {
      const p = document.createElement('p');
      p.className = 'rail-empty';
      p.textContent = L('مفيش شهور لسه.', 'No months yet.');
      els.railMonths.appendChild(p);
      return;
    }
    buckets.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rail-row';
      btn.dataset.month = b.key;
      const label = document.createElement('span');
      label.className = 'rail-row-label';
      label.textContent = b.key;
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = b.count;
      btn.appendChild(label);
      btn.appendChild(count);
      btn.addEventListener('click', () => {
        const range = F.monthRange(b.key);
        filter.after = range.after;
        filter.before = range.before;
        filter.archived = '';
        filter.page = 1;
        renderGrid();
        toast(L('بتعرض شهر ' + b.key + ' (' + b.count + ' ريل)', 'Showing ' + b.key + ' (' + b.count + ' reels)'), 'ok');
      });
      els.railMonths.appendChild(btn);
    });
  }

  function bindV97() {
    let t = 0;
    window.addEventListener('scroll', () => {
      if (t) return;
      t = setTimeout(() => { t = 0; trackReading(); }, 500);
    }, { passive: true });
    if (els.artSmaller) els.artSmaller.addEventListener('click', () => setReadPref('readFont', Math.max(0, readPrefs().font - 1)));
    if (els.artBigger) els.artBigger.addEventListener('click', () => setReadPref('readFont', Math.min(2, readPrefs().font + 1)));
    if (els.artWidth) els.artWidth.addEventListener('click', () => setReadPref('readWidth', !readPrefs().wide));
    if (els.artFocus) els.artFocus.addEventListener('click', () => { setReadPref('readFocus', !readPrefs().focus); });
    if (els.artSpeak) els.artSpeak.addEventListener('click', toggleSpeak);
    if (els.artMark) els.artMark.addEventListener('click', markSelection);
    if (els.trFind) els.trFind.addEventListener('input', () => renderTrHits(findEntry(route.id)));
    if (els.trQuote) els.trQuote.addEventListener('click', () => { void quoteTranscriptSelection(); });
  }

  /* ===== v97: فهرس، حجم الخط، وضع التركيز، قراءة صوتية، تظليل ===== */
  function readPrefs() {
    const p = state.prefs || {};
    return { font: Math.max(0, Math.min(2, Number(p.readFont) || 0)), wide: !!p.readWidth, focus: !!p.readFocus };
  }

  function applyReadPrefs() {
    const r = readPrefs();
    document.documentElement.style.setProperty('--read-scale', String(1 + r.font * 0.1));
    if (els.viewArticle) els.viewArticle.classList.toggle('is-wide', r.wide);
    document.body.classList.toggle('is-focus', r.focus && route.view === 'article');
    if (els.artWidth) els.artWidth.setAttribute('aria-pressed', r.wide ? 'true' : 'false');
    if (els.artFocus) els.artFocus.setAttribute('aria-pressed', r.focus ? 'true' : 'false');
  }

  function setReadPref(key, value) {
    state.prefs = state.prefs || {};
    state.prefs[key] = value;
    save();
    applyReadPrefs();
  }

  function renderToc(md) {
    if (!els.artToc) return;
    els.artToc.innerHTML = '';
    const nodes = els.artProse ? Array.from(els.artProse.querySelectorAll('h1,h2,h3,h4')) : [];
    if (nodes.length < 2) { els.artToc.hidden = true; return; }
    els.artToc.hidden = false;
    const title = document.createElement('p');
    title.className = 'art-toc-title';
    title.textContent = L('فهرس المقالة', 'Contents');
    els.artToc.appendChild(title);
    const used = new Map();
    nodes.forEach((node) => {
      const text = String(node.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) return;
      let id = F.slugify(text) || 'h' + used.size;
      const n = used.get(id) || 0;
      used.set(id, n + 1);
      if (n) id = id + '-' + (n + 1);
      node.id = id;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'art-toc-link lvl-' + (node.tagName === 'H1' ? 1 : node.tagName === 'H2' ? 2 : node.tagName === 'H3' ? 3 : 4);
      b.textContent = text;
      b.setAttribute('data-raw', '1');
      b.addEventListener('click', () => node.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      els.artToc.appendChild(b);
    });
  }

  function applyHighlights(entry) {
    const list = (entry && entry.highlights) || [];
    if (!els.artProse || !list.length) return;
    const phrases = list.map((h) => h.text).filter((t) => t && t.length >= 3);
    if (!phrases.length) return;
    const walker = document.createTreeWalker(els.artProse, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n = walker.nextNode();
    while (n) { nodes.push(n); n = walker.nextNode(); }
    nodes.forEach((node) => {
      const text = node.nodeValue || '';
      let hit = null;
      phrases.forEach((p) => { if (!hit && text.indexOf(p) !== -1) hit = p; });
      if (!hit) return;
      const parts = text.split(hit);
      const frag = document.createDocumentFragment();
      parts.forEach((part, i) => {
        if (i) {
          const mark = document.createElement('mark');
          mark.className = 'hl';
          mark.textContent = hit;
          frag.appendChild(mark);
        }
        if (part) frag.appendChild(document.createTextNode(part));
      });
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
  }

  function markSelection() {
    const entry = findEntry(route.id);
    if (!entry) return null;
    const sel = window.getSelection ? window.getSelection() : null;
    const text = sel ? String(sel.toString() || '').replace(/\s+/g, ' ').trim() : '';
    if (text.length < 3) { toast(L('حدّد نص من المقالة الأول.', 'Select some text in the article first.'), 'warn'); return null; }
    entry.highlights = F.addHighlight(entry.highlights, text, new Date().toISOString());
    save();
    renderArticle(entry);
    toast(L('اتظلّل.', 'Highlighted.'), 'ok');
    return text;
  }

  function readAloudText(entry) {
    const a = articleOf(entry);
    return String((a && a.markdown) || '').replace(/[#*_>`]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function toggleSpeak() {
    const entry = findEntry(route.id);
    if (!entry || !window.speechSynthesis) { toast(L('المتصفح مش بيدعم القراءة الصوتية.', 'This browser has no speech support.'), 'warn'); return; }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (els.artSpeak) els.artSpeak.setAttribute('aria-pressed', 'false');
      return;
    }
    const text = readAloudText(entry);
    if (!text) { toast(L('مفيش نص يتقري.', 'Nothing to read.'), 'warn'); return; }
    const u = new SpeechSynthesisUtterance(text.slice(0, 30000));
    const ar = /[\u0600-\u06FF]/.test(text);
    u.lang = ar ? 'ar-EG' : 'en-US';
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const match = voices.find((v) => v.lang && v.lang.toLowerCase().indexOf(ar ? 'ar' : 'en') === 0);
    if (match) u.voice = match;
    else if (ar) toast(L('مفيش صوت عربي على الجهاز — هيقرا بصوت المتصفح الافتراضي.', 'No Arabic voice on this device — the default voice will read it.'), 'warn', 5000);
    u.onend = () => { if (els.artSpeak) els.artSpeak.setAttribute('aria-pressed', 'false'); };
    window.speechSynthesis.speak(u);
    if (els.artSpeak) els.artSpeak.setAttribute('aria-pressed', 'true');
  }

  /* ===== v98: نسخة مشفرة، فولدر أوتوماتيك، مزامنة عند الفتح، تاريخ تعديلات، وصول ===== */
  function pushEntryHistory(entry) {
    if (!entry) return null;
    const snap = {
      at: new Date().toISOString(),
      title: entry.title || '',
      tags: (entry.tags || []).slice(),
      comments: (entry.comments || []).map((c) => ({ text: c.text, createdAt: c.createdAt }))
    };
    const prev = Array.isArray(entry.history) ? entry.history : [];
    const last = prev[0];
    if (last && last.title === snap.title && JSON.stringify(last.tags) === JSON.stringify(snap.tags) && JSON.stringify(last.comments) === JSON.stringify(snap.comments)) return null;
    entry.history = [snap].concat(prev).slice(0, 5);
    return snap;
  }

  function restoreEntryHistory(entry) {
    if (!entry || !Array.isArray(entry.history) || !entry.history.length) return null;
    const snap = entry.history.shift();
    entry.title = snap.title || entry.title;
    entry.tags = (snap.tags || []).slice();
    entry.comments = (snap.comments || []).slice();
    entry.updatedAt = new Date().toISOString();
    save();
    return snap;
  }

  async function exportEncrypted() {
    const pass = await swPrompt(L('كلمة سر الملف المشفر', 'Password for the encrypted file'), L('اكتب كلمة سر قوية', 'Type a strong password'));
    if (!pass) return null;
    setHint(els.setEncOut, L('بشفّر…', 'Encrypting…'), '');
    try {
      const payload = F.buildBackup(state, { posters: await collectPosters(), articles: await collectArticles() });
      const env = await F.encryptJson(JSON.stringify(payload), pass);
      download('fb-reels-' + todayStamp() + '.fra', JSON.stringify(env));
      setHint(els.setEncOut, L('اتنزّل ملف مشفر فيه ' + payload.entries.length + ' ريل.', 'Encrypted file saved with ' + payload.entries.length + ' reels.'), 'good');
      return env;
    } catch (e) {
      logError('crypto', 'encrypt failed');
      setHint(els.setEncOut, L('التشفير فشل — جرّب تاني.', 'Encryption failed — try again.'), 'bad');
      return null;
    }
  }

  async function importEncrypted(file) {
    if (!file) return null;
    setHint(els.setEncOut, L('بقرا الملف…', 'Reading the file…'), '');
    let env = null;
    try { env = JSON.parse(await readTextFile(file)); }
    catch (e) { setHint(els.setEncOut, L('الملف مش JSON صالح.', 'That is not a valid JSON file.'), 'bad'); return null; }
    const pass = await swPrompt(L('كلمة سر الملف', 'File password'), '');
    if (!pass) return null;
    let plain = '';
    try { plain = await F.decryptJson(env, pass); }
    catch (e) { setHint(els.setEncOut, L('كلمة السر غلط أو الملف تلف.', 'Wrong password or a damaged file.'), 'bad'); return null; }
    let data = null;
    try { data = JSON.parse(plain); }
    catch (e) { setHint(els.setEncOut, L('جوه الملف مفيش نسخة صالحة.', 'No valid backup inside.'), 'bad'); return null; }
    const res = await importBackupData(data);
    setHint(els.setEncOut, res ? L('اتضاف ' + res.added + ' ريل من الملف المشفر.', 'Added ' + res.added + ' reels from the encrypted file.') : L('مفيش حاجة اتضافت.', 'Nothing was added.'), res && res.added ? 'good' : 'bad');
    return res;
  }

  /* فولدر نسخ احتياطي: قاعدة صغيرة لوحدها عشان منلمسش قاعدة التطبيق */
  const FS_DB = 'fra-fs';
  function fsOpen() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(FS_DB, 1);
        req.onupgradeneeded = () => { try { req.result.createObjectStore('h'); } catch (e) { /* موجود */ } };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  async function fsGet(key) {
    const db = await fsOpen();
    if (!db) return null;
    return await new Promise((resolve) => {
      try {
        const r = db.transaction('h', 'readonly').objectStore('h').get(key);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  async function fsSet(key, val) {
    const db = await fsOpen();
    if (!db) return false;
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction('h', 'readwrite');
        tx.objectStore('h').put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  async function fsDel(key) {
    const db = await fsOpen();
    if (!db) return false;
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction('h', 'readwrite');
        tx.objectStore('h').delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  function folderSupported() {
    return typeof window.showDirectoryPicker === 'function';
  }

  async function chooseBackupDir() {
    if (!folderSupported()) {
      setHint(els.setDirOut, L('المتصفح ده مش بيدعم اختيار فولدر — كروم على الديسكتوب بس.', 'This browser cannot pick a folder — Chrome desktop only.'), 'bad');
      return null;
    }
    try {
      const handle = await window.showDirectoryPicker({ id: 'fra-backups', mode: 'readwrite' });
      await fsSet('dir', handle);
      setHint(els.setDirOut, L('الفولدر متسجل: ' + handle.name, 'Folder set: ' + handle.name), 'good');
      return handle;
    } catch (e) { return null; }
  }

  async function forgetBackupDir() {
    await fsDel('dir');
    setHint(els.setDirOut, L('اتقفل الفولدر.', 'Folder disconnected.'), '');
  }

  async function writeDirBackup(payload) {
    const handle = await fsGet('dir');
    if (!handle || !payload) return false;
    try {
      const perm = handle.requestPermission ? await handle.requestPermission({ mode: 'readwrite' }) : 'granted';
      if (perm !== 'granted') return false;
      const fh = await handle.getFileHandle('fra-backup-' + todayStamp() + '.json', { create: true });
      const w = await fh.createWritable();
      await w.write(JSON.stringify(payload));
      await w.close();
      state.meta = state.meta || {};
      state.meta.lastDirBackupAt = new Date().toISOString();
      save();
      return true;
    } catch (e) {
      logError('dirbackup', 'write failed');
      return false;
    }
  }

  async function maybeAutoSync() {
    if (!(state.prefs && state.prefs.autoSync)) return null;
    if (!cloudCfg().token) return null;
    await new Promise((r) => setTimeout(r, 2500));
    try {
      const merged = await syncPreview();
      if (merged && merged.changed) {
        toast(L('فيه تغييرات على السحابة — راجعها قبل التطبيق.', 'The cloud copy has changes — review before applying.'), 'warn', 9000)
          .action(L('راجع', 'Review'), () => { openSettings(); void syncPreview(); });
      }
      return merged;
    } catch (e) {
      logError('sync', 'auto preview failed');
      return null;
    }
  }

  /* وصول: الفوكس يدخل النافذة، Escape يقفلها، ويرجع مكانه */
  function focusables(root) {
    if (!root) return [];
    return Array.from(root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.hidden && !el.closest('[hidden]') && el.getAttribute('aria-hidden') !== 'true');
  }

  function trapFocus(modal) {
    if (!modal || modal.dataset.trapped) return;
    modal.dataset.trapped = '1';
    const prev = document.activeElement;
    modal.__prevFocus = prev;
    modal.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); modal.hidden = true; document.body.classList.remove('is-modal'); if (prev && prev.focus) prev.focus(); return; }
      if (ev.key !== 'Tab') return;
      const list = focusables(modal);
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
  }

  function bindV98() {
    if (els.setEncExport) els.setEncExport.addEventListener('click', () => { void exportEncrypted(); });
    if (els.setEncImport) els.setEncImport.addEventListener('change', () => {
      const f = els.setEncImport.files && els.setEncImport.files[0];
      if (f) void importEncrypted(f);
      els.setEncImport.value = '';
    });
    if (els.setDirPick) els.setDirPick.addEventListener('click', () => { void chooseBackupDir(); });
    if (els.setDirForget) els.setDirForget.addEventListener('click', () => { void forgetBackupDir(); });
    if (els.setAutoSync) els.setAutoSync.addEventListener('change', () => {
      setMetaPref('autoSync', els.setAutoSync.checked);
      setHint(els.setAutoSyncOut, els.setAutoSync.checked ? L('هيراجع السحابة أول ما تفتح التطبيق.', 'It will check the cloud when the app opens.') : L('مقفول.', 'Off.'), '');
    });
    if (els.editHistory) els.editHistory.addEventListener('click', () => {
      const entry = findEntry(editState.id);
      const snap = restoreEntryHistory(entry);
      if (!snap) return;
      if (els.watchEditor) els.watchEditor.hidden = true;
      refreshCurrentView();
      toast(L('اترجعت النسخة اللي قبل كده.', 'Restored the previous version.'), 'ok');
    });
    ['settingsModal', 'versModal', 'readerModal'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) trapFocus(el);
    });
  }

  /* ===== v99: AI اختياري — ملخص، اقتراح تاجات عند الحفظ، اسأل أرشيفك ===== */
  function aiReady() {
    return !!(aiCfg() && aiCfg().key);
  }

  function aiHonestHint(target) {
    const msg = L('الفيتشر ده محتاج مفتاح Gemini — الإعدادات ← «تاجات مقترحة». من غير مفتاح مفيش حاجة بتتبعت لأي مكان.', 'This needs a Gemini key — Settings → suggested tags. Without a key nothing is sent anywhere.');
    if (target) setHint(target, msg, 'warn');
    else toast(msg, 'warn', 7000);
  }

  async function aiGenerate(prompt, timeout) {
    const cfg = aiCfg();
    if (!cfg.key) return { ok: false, reason: 'no-key' };
    const model = cfg.model || 'gemini-2.0-flash';
    try {
      const res = await fetchWithTimeout('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }, timeout || 25000);
      if (!res.ok) return { ok: false, reason: 'HTTP ' + res.status };
      const j = await res.json();
      const text = (((j.candidates || [])[0] || {}).content || {}).parts.map((p) => p.text || '').join(' ').trim();
      return text ? { ok: true, text: text } : { ok: false, reason: 'empty' };
    } catch (e) {
      logError('ai', 'request failed');
      return { ok: false, reason: 'network' };
    }
  }

  function sourceTextFor(entry) {
    const a = articleOf(entry);
    const md = String((a && a.markdown) || '');
    const tr = String(entry.transcriptText || '');
    return (md || tr || '').replace(/\s+/g, ' ').trim().slice(0, 12000);
  }

  async function aiSummary() {
    const entry = findEntry(route.id);
    if (!entry) return null;
    if (!aiReady()) { aiHonestHint(null); return null; }
    const body = sourceTextFor(entry);
    if (body.length < 40) { toast(L('مفيش نص كفاية في المقالة أو الترجمة عشان يتلخص.', 'Not enough text in the article or transcript to summarise.'), 'warn'); return null; }
    toast(L('بلخص…', 'Summarising…'), 'ok', 4000);
    const prompt = 'لخص النص ده في ٥ نقاط قصيرة بالعربي، وبعدهم سطر واحد «الخلاصة». متضيفش أي معلومة مش موجودة في النص.\n\n' + body;
    const res = await aiGenerate(prompt);
    if (!res.ok) { toast(L('الملخص فشل: ' + res.reason, 'Summary failed: ' + res.reason), 'bad', 6000); return null; }
    const box = document.createElement('div');
    box.className = 'ai-summary';
    const h = document.createElement('strong');
    h.textContent = L('ملخص AI (بمفتاحك)', 'AI summary (your key)');
    const p = document.createElement('p');
    p.textContent = res.text;
    p.setAttribute('data-raw', '1');
    box.appendChild(h);
    box.appendChild(p);
    if (els.artReadView && els.artReadView.parentNode) els.artReadView.parentNode.insertBefore(box, els.artReadView);
    toast(L('الملخص ظهر فوق المقالة — مش متحفظ في الأرشيف.', 'Summary shown above the article — not saved into the archive.'), 'ok', 6000).action(L('انسخه', 'Copy it'), () => { void copyText(res.text); });
    return res.text;
  }

  async function suggestTagsForSaved(entry) {
    if (!entry) return [];
    if ((state.prefs && state.prefs.aiLocal) === false) return [];
    const local = F.suggestTags(entry, state.entries);
    const tags = (local || []).slice(0, 4);
    if (!tags.length) return [];
    const fresh = tags.filter((t) => !(entry.tags || []).some((x) => F.tagKey(x) === F.tagKey(t)));
    if (!fresh.length) return [];
    toast(L('تاجات مقترحة: ' + fresh.join('، '), 'Suggested tags: ' + fresh.join(', ')), 'ok', 8000)
      .action(L('ضيفهم', 'Add them'), () => {
        entry.tags = (entry.tags || []).concat(fresh);
        entry.updatedAt = new Date().toISOString();
        save();
        refreshCurrentView();
        toast(L('اتضافت التاجات.', 'Tags added.'), 'ok');
      });
    return fresh;
  }

  function askContext(query) {
    const parsed = F.parseSearch(query);
    const pool = searchIdx ? (applyIndexToList(currentView(), parsed.text) || currentView()) : currentView();
    const rows = (pool.length ? pool : state.entries).slice(0, 8);
    return rows.map((e, i) => {
      const note = (e.comments || []).map((c) => c.text).filter(Boolean).join(' / ').slice(0, 200);
      const tags = (e.tags || []).join('، ');
      return (i + 1) + ') ' + (e.title || 'ريل') + ' — ' + e.url + (tags ? ' [ ' + tags + ' ]' : '') + (note ? '\n   تعليقي: ' + note : '');
    }).join('\n');
  }

  async function askArchive(question) {
    const q = String(question == null ? (els.askQ ? els.askQ.value : '') : question).trim();
    if (!q) { setHint(els.askOut, L('اكتب سؤال الأول.', 'Type a question first.'), 'warn'); return null; }
    if (!aiReady()) {
      aiHonestHint(els.askOut);
      return null;
    }
    setHint(els.askOut, L('بدوّر في أرشيفك وبسأل…', 'Searching your archive and asking…'), '');
    const ctx = askContext(q);
    const prompt = 'عندي أرشيف شخصي لريلز محفوظة. تحت قائمة أقرب العناصر للسؤال. جاوب بالعربي في ٣-٦ سطور، واستخدم بس اللي في القائمة، ولو المعلومة مش موجودة قول كده بصراحة. اذكر أرقام العناصر اللي استندت عليها.\n\nالسؤال: ' + q + '\n\nالعناصر:\n' + ctx;
    const res = await aiGenerate(prompt, 30000);
    if (!res.ok) { setHint(els.askOut, L('الطلب فشل: ' + res.reason, 'Request failed: ' + res.reason), 'bad'); return null; }
    setHint(els.askOut, L('الرد مبني على ' + Math.min(8, state.entries.length) + ' عنصر من أرشيفك — راجع المصادر تحت.', 'Answer based on ' + Math.min(8, state.entries.length) + ' items from your archive — check the sources below.'), 'good');
    if (els.askAnswer) {
      els.askAnswer.hidden = false;
      els.askAnswer.textContent = res.text;
      els.askAnswer.setAttribute('data-raw', '1');
    }
    return res.text;
  }

  function bindV99() {
    if (els.artAi) els.artAi.addEventListener('click', () => { void aiSummary(); });
    if (els.askGo) els.askGo.addEventListener('click', () => { void askArchive(); });
    if (els.askQ) els.askQ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); void askArchive(); } });
  }

  /* ===== v100: أوامر البحث السريعة في البلوك ===== */
  function bindV100() {
    const syn = document.getElementById('sqSyntax');
    const input = document.getElementById('sq');
    if (!syn || !input) return;
    syn.addEventListener('click', (ev) => {
      const b = ev.target && ev.target.closest ? ev.target.closest('[data-syntax]') : null;
      if (!b) return;
      const token = b.getAttribute('data-syntax') || '';
      const cur = String(input.value || '').trim();
      input.value = (cur ? cur + ' ' : '') + token;
      input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  /* ===== v104: سحابة Supabase — التزامن في الخلفية والكاش المحلي أولاً ===== */
  let cloudTimer = 0;
  let cloudBusy = false;

  function cloudApi() { return window.FRA_CLOUD || null; }

  /* ===== v115: بوابة الدخول — مفيش أي حاجة من التطبيق ظاهرة قبل تسجيل الدخول ===== */
  let gateMode = false;
  let appBooted = false;

  function appSignedIn() {
    const api = cloudApi();
    try { return !!(api && typeof api.signedIn === 'function' && api.signedIn()); } catch (e) { return false; }
  }

  function enterGate() {
    gateMode = true;
    document.documentElement.classList.add('fra-gate');
    document.body.classList.remove('is-focus');
    if (document.body.classList.contains('is-modal')) closeSettings();
    const views = document.querySelectorAll('#main > .view');
    Array.prototype.forEach.call(views, (v) => { v.hidden = v.id !== 'view-signin'; });
    if (els.viewSignin) els.viewSignin.hidden = false;
    renderSignIn();
    if (els.siForm && !els.siForm.hidden) {
      try { if (els.siEmail && !els.siEmail.value) els.siEmail.focus(); } catch (e) { /* تجاهل */ }
    }
  }

  function exitGate() {
    gateMode = false;
    document.documentElement.classList.remove('fra-gate');
  }

  function gateOn() { return gateMode; }

  /* بعد نجاح الدخول: نطلّع التطبيق لأول مرة، أو نرجّعه زي ما هو لو كان اتفتح قبل كده */
  async function openApp() {
    exitGate();
    if (!appBooted) await bootApp();
    else { renderCloudSettings(); refreshCurrentView(); }
    if (pendingWorker) showUpdate(pendingWorker);
    routeNow();
  }

  function cloudStatusLine() {
    const api = cloudApi();
    if (!api) return L('طبقة السحابة مش محمّلة.', 'Cloud layer not loaded.');
    if (!api.configured()) return L('مش مظبوطة — محتاج عنوان المشروع والمفتاح العام.', 'Not configured — needs the project URL and anon key.');
    if (!api.signedIn()) return L('مظبوطة بس مش داخل بحساب.', 'Configured but not signed in.');
    const s = api.session() || {};
    return L('داخل كـ' + (s.email || '—') + ' · ' + api.pendingCount() + ' تغيير مستني رفع', 'Signed in as ' + (s.email || '—') + ' · ' + api.pendingCount() + ' pending changes');
  }

  /* ===== صفحة الدخول (v110) ===== */
  function cloudState() {
    const api = cloudApi();
    if (!api || !api.configured()) return { key: 'unconfigured', ar: 'مش مظبوط', en: 'Not set up' };
    if (!api.signedIn()) return { key: 'local', ar: 'محلي بس', en: 'Local only' };
    // v124: فشل مؤقت في التجديد مش خروج — بنقول الحقيقة: مش متصل
    const issue = api.issue ? api.issue() : null;
    if (issue) return { key: 'offline', ar: 'مش متصل', en: 'Offline' };
    return { key: 'synced', ar: 'متزامن', en: 'Synced' };
  }

  function renderCloudChip() {
    const chip = els.cloudStateChip;
    if (!chip) return;
    const st = cloudState();
    chip.dataset.state = st.key;
    chip.setAttribute('aria-label', L('حالة المزامنة: ' + st.ar, 'Sync state: ' + st.en));
    chip.setAttribute('title', L('حالة المزامنة: ' + st.ar + ' — اضغط للدخول', 'Sync state: ' + st.en + ' — click to sign in'));
    const lab = chip.querySelector('.cloud-chip-label');
    if (lab) lab.textContent = L(st.ar, st.en);
  }

  /** v139: مسح الكاش المحلي لما حساب مختلف يدخل على نفس المتصفح.
      الأرشيف كله في السحابة، فبعد المسح بنعيد التحميل والتطبيق بينزّل أرشيف الحساب الجديد. */
  async function wipeForAccountSwitch() {
    const keep = ['fra.sb.session.v1', 'fra.sb.owner.v1', 'fra.sb.cfg.v1', 'fra.sb.lock.v1', 'fra.lang'];
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.indexOf('fra.') === 0 && keep.indexOf(k) === -1) localStorage.removeItem(k);
      });
    } catch (e) { /* تجاهل */ }
    try {
      if (window.indexedDB) indexedDB.deleteDatabase(IDB_NAME);
    } catch (e) { /* تجاهل */ }
    thumbBlobs.clear();
    posters.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* تجاهل */ } });
    posters.clear();
    location.reload();
  }

  function renderSignIn() {
    const api = cloudApi();
    const st = cloudState();
    if (els.siState) {
      els.siState.dataset.state = st.key;
      els.siState.textContent = st.key === 'synced'
        ? L('متزامن — الشغل بيتحفظ على السحابة كمان.', 'Synced — your work is saved to the cloud too.')
        : st.key === 'offline'
          ? L('مش متصل دلوقتي — الجلسة محفوظة وهجرب لوحدي.', 'Offline right now — the session is kept and I will retry on my own.')
        : st.key === 'local'
          ? L('محلي بس — كل حاجة على الجهاز ده، ومفيش رفع للسحابة.', 'Local only — everything stays on this device, nothing is uploaded.')
          : L('مش مظبوط — عنوان المشروع أو المفتاح العام ناقص.', 'Not set up — the project URL or anon key is missing.');
    }
    if (gateMode && els.siState) {
      els.siState.dataset.state = 'gate';
      const localCount = (state.entries || []).length;
      els.siState.textContent = st.key === 'unconfigured'
        ? L('مش مظبوط — عنوان المشروع أو المفتاح العام ناقص.', 'Not set up — the project URL or anon key is missing.')
        : localCount
          ? L('سجّل الدخول — عندك ' + localCount + ' ريل محفوظين على الجهاز ده، وهيتدمجوا مع السحابة عند الدخول ومش هيتشالوا.', 'Sign in — ' + localCount + ' reel(s) are saved on this device; they merge with the cloud on sign-in and nothing is removed.')
          : L('سجّل الدخول الأول — مفيش أي حاجة من الأرشيف ظاهرة قبل كده.', 'Sign in first — nothing from the archive opens before that.');
    }
    const signed = !!(api && api.signedIn());
    if (els.siBack) els.siBack.hidden = gateMode && !signed;
    if (els.siForm) els.siForm.hidden = signed;
    if (els.siDone) els.siDone.hidden = !signed;
    if (signed) {
      const s = api.session() || {};
      if (els.siWho) els.siWho.textContent = L('داخل كـ ' + (s.email || '—'), 'Signed in as ' + (s.email || '—'));
    }
    if (els.siCfgOut) {
      const c = api ? api.cfg() : { url: '' };
      els.siCfgOut.textContent = c.url
        ? L('المشروع: ' + c.url.replace(/^https:\/\//, '') + ' — المفتاح العام محفوظ.', 'Project: ' + c.url.replace(/^https:\/\//, '') + ' — anon key saved.')
        : L('مفيش مشروع مظبوط — حطه من الإعدادات.', 'No project configured — set it in settings.');
    }
    renderCloudChip();
  }

  function signInError(res) {
    if (res.reason === 'bad-credentials') return L('الإيميل أو كلمة السر غلط. راجعهم وجرب تاني.', 'Wrong email or password. Check them and try again.');
    if (res.reason === 'network') return L('مفيش اتصال بالنت. التطبيق شغال عادي محليًا — جرب لما النت يرجع.', 'No network connection. The app keeps working locally — try again when you are back online.');
    if (res.reason === 'not-configured') return L('المشروع مش مظبوط في التطبيق — العنوان أو المفتاح العام ناقص.', 'The project is not configured — the URL or anon key is missing.');
    if (res.reason === 'missing-fields') return L('اكتب الإيميل وكلمة السر الأول.', 'Enter the email and the password first.');
    if (res.reason === 'http-429' || /rate|too many/i.test(res.message || '')) return L('محاولات كتير في وقت قصير — استنى دقيقة وجرب تاني.', 'Too many attempts — wait a minute and try again.');
    if (res.reason === 'http-400') return L('البيانات مش مقبولة من السيرفر. راجع الإيميل وكلمة السر.', 'The server rejected the details. Check the email and password.');
    if (res.reason === 'http-500' || res.reason === 'http-503') return L('السيرفر واقع دلوقتي — جرب بعد شوية.', 'The server is down right now — try again shortly.');
    return L('الدخول فشل: ' + (res.message || res.reason), 'Sign-in failed: ' + (res.message || res.reason));
  }

  async function signInPage() {
    const api = cloudApi();
    if (!api) return null;
    const email = ((els.siEmail && els.siEmail.value) || '').trim();
    const pass = (els.siPass && els.siPass.value) || '';
    if (els.siGo) { els.siGo.disabled = true; els.siGo.textContent = L('بدخّل…', 'Signing in…'); }
    setHint(els.siOut, '', '');
    let res;
    try {
      res = await api.signIn(email, pass);
    } finally {
      if (els.siGo) { els.siGo.disabled = false; els.siGo.textContent = L('دخول', 'Sign in'); }
    }
    if (!res || !res.ok) {
      setHint(els.siOut, signInError(res || { reason: 'unknown' }), 'bad');
      renderCloudChip();
      return res;
    }
    if (res.switched) {
      // v139: حساب تاني على نفس المتصفح — الكاش القديم يتشال قبل أي مزامنة
      await wipeForAccountSwitch();
      return res;
    }
    if (els.siPass) els.siPass.value = '';
    setHint(els.siOut, L('تم الدخول ✓', 'Signed in ✓'), 'good');
    renderSignIn();
    renderCloudSettings();
    toast(L('اتسجّل الدخول — هزامن في الخلفية.', 'Signed in — syncing in the background.'), 'ok');
    await openApp();
    void cloudSync('signin');
    return res;
  }

  function signOutPage() {
    const api = cloudApi();
    if (api) api.signOut();
    enterGate();
    renderCloudSettings();
    toast(L('اتسجل الخروج — رجعت لصفحة الدخول.', 'Signed out — back to the sign-in page.'), 'ok');
  }

  function renderCloudSettings() {
    const api = cloudApi();
    if (els.setSbCfgOut) setHint(els.setSbCfgOut, api ? (api.configured() ? L('الإعدادات محفوظة ✓', 'Settings saved ✓') : L('ناقص عنوان أو مفتاح.', 'URL or key missing.')) : L('مش متاح.', 'Unavailable.'), api && api.configured() ? 'good' : '');
    if (els.setSbAuthOut) setHint(els.setSbAuthOut, cloudStatusLine(), api && api.signedIn() ? 'good' : '');
    if (els.setSbSyncOut && !els.setSbSyncOut.textContent) setHint(els.setSbSyncOut, api && api.configured() ? L('جاهز.', 'Ready.') : L('محتاج الإعدادات الأول.', 'Needs config first.'), '');
    if (els.setSbUrl && !els.setSbUrl.value) els.setSbUrl.value = api ? api.cfg().url : '';
    if (els.setSbKey && !els.setSbKey.value) els.setSbKey.value = api ? api.cfg().anonKey : '';
    renderCloudChip();
  }

  async function cloudSignIn() {
    const api = cloudApi();
    if (!api) return null;
    const email = (els.setSbEmail && els.setSbEmail.value || '').trim();
    const pass = els.setSbPass && els.setSbPass.value || '';
    setHint(els.setSbAuthOut, L('بدخّل…', 'Signing in…'), '');
    const res = await api.signIn(email, pass);
    if (!res.ok) {
      const msg = res.reason === 'bad-credentials' ? L('الإيميل أو كلمة السر غلط.', 'Wrong email or password.')
        : res.reason === 'not-configured' ? L('الإعدادات ناقصة.', 'Configuration missing.')
        : res.reason === 'network' ? L('مفيش اتصال.', 'No connection.')
        : L('الدخول فشل: ' + (res.message || res.reason), 'Sign-in failed: ' + (res.message || res.reason));
      setHint(els.setSbAuthOut, msg, 'bad');
      return res;
    }
    if (els.setSbPass) els.setSbPass.value = '';
    renderCloudSettings();
    toast(L('اتسجّل الدخول — هزامن في الخلفية.', 'Signed in — syncing in the background.'), 'ok');
    void cloudSync('signin');
    return res;
  }

  /* v117: الجداول المساعدة بتنزل من السحابة كمان — مقالة، تاجات بلونها، فولدرز، إعدادات.
     بناخد اللي ناقص عندنا بس (أو أحدث)، عشان الجهاز اللي شغال عليه ميتغلبش على السحابة. */
  /** v215: دمج تفضيلات السحابة — آخر تعديل يكسب، ووضع التمرير يفضل إعداد جهاز */
  function mergePrefsFromCloud(remote) {
    if (!remote || !remote.prefs) return false;
    const keepSwipe = !!(state.prefs && state.prefs.swipeNav);
    const localAt = Date.parse((state.meta && state.meta.prefsUpdatedAt) || '') || 0;
    const remoteAt = Date.parse((remote.meta && remote.meta.prefsUpdatedAt) || '') || 0;
    const takeRemote = remoteAt > localAt;
    const localUi = (state.prefs && state.prefs.ui) || {};
    state.prefs = Object.assign({}, state.prefs, remote.prefs);
    if (!takeRemote) state.prefs.ui = localUi;
    state.prefs.swipeNav = keepSwipe;
    return takeRemote;
  }

  async function applyCloudAux(remote, freshDevice) {
    if (!remote) return 0;
    let artsGot = 0;
    const arts = remote.articles || {};
    for (const id of Object.keys(arts)) {
      const row = arts[id] || {};
      if (!row.markdown && !row.html) continue;
      const cur = await idb.get(ART_STORE, id);
      const remoteAt = Date.parse(row.updatedAt || '') || 0;
      const curAt = cur ? (Date.parse(cur.updatedAt || '') || 0) : 0;
      if (!cur || (remoteAt && remoteAt > curAt + 1000)) {
        await idb.set(ART_STORE, id, {
          markdown: row.markdown || '', html: row.html || '',
          updatedAt: row.updatedAt || new Date().toISOString(), fromCloud: true
        });
        artsGot += 1;
      }
    }
    if (artsGot || Object.keys(arts).length) {
      // v139: المقالة اللي نزلت من السحابة تتعلّق بالريل فورًا — كانت مش بتظهر في المكتبة غير بعد إعادة تحميل
      const stored = await idb.all(ART_STORE);
      const rows = [];
      stored.forEach((a, id) => rows.push({ id: id, article: a }));
      if (rows.length) F.attachArticles(state, rows);
    }
    const tags = remote.tagMeta || {};
    Object.keys(tags).forEach((k) => {
      const row = tags[k] || {};
      const cur = state.tagMeta[k];
      const remoteRev = Number(row.rev) || 0;
      const curRev = Number(cur && cur.rev) || 0;
      if (!cur || remoteRev > curRev) {
        state.tagMeta[k] = Object.assign({}, cur || {}, {
          name: row.name || k, color: row.color || '', parent: row.parent || '',
          hidden: !!row.hidden, pinned: !!row.pinned, rev: remoteRev
        });
      }
    });
    (remote.folders || []).forEach((f) => {
      if (!state.folders.some((x) => String(x.id) === String(f.id))) state.folders.push(f);
    });
    (remote.sections || []).forEach((f) => {
      if (!state.sections.some((x) => String(x.id) === String(f.id))) state.sections.push(f);
    });
    if (freshDevice && remote.prefs && Object.keys(remote.prefs).length) {
      // v203: وضع التمرير إعداد خاص بالجهاز — مزامنة السحابة ما تقلبوش (كانت بتقفله والزرار يفضل شكله شغال)
      mergePrefsFromCloud(remote);
      renderSwipe();
      applyTheme();
      if (els.pageSize && state.prefs.pageSize) els.pageSize.value = String(state.prefs.pageSize);
      if (els.sort && state.prefs.sort) els.sort.value = state.prefs.sort;
      if (els.onlyFav) els.onlyFav.checked = !!state.prefs.onlyFav;
    }
    save();
    if (artsGot) refreshCurrentView();
    return artsGot;
  }

  let cloudRetryTimer = 0;
  function scheduleCloudRetry() {
    if (cloudRetryTimer) return;
    const api = cloudApi();
    const wait = Math.max(20000, (api && api.retryInMs ? api.retryInMs() : 60000) || 60000);
    cloudRetryTimer = setTimeout(() => {
      cloudRetryTimer = 0;
      void cloudSync('retry');
    }, wait);
  }

  async function cloudSync(reason) {
    const api = cloudApi();
    if (!api || !api.configured() || !api.signedIn() || cloudBusy) return null;
    cloudBusy = true;
    const freshDevice = !state.entries.length && !(state.meta && state.meta.cloudHydratedAt);
    if (els.setSbSyncOut) setHint(els.setSbSyncOut, L('بزامن…', 'Syncing…'), '');
    try {
      const res = await api.syncNow(state, { clientId: 'tab-' + Math.random().toString(36).slice(2, 8) });
      if (!res.ok) {
        const msg = res.reason === 'busy' ? L('تاب تاني بزامن دلوقتي.', 'Another tab is syncing.')
          : res.reason === 'offline' ? L('مش متصل — هجرب تاني لوحدي، والشغل محفوظ هنا.', 'Offline — I will retry on my own; your work is saved here.')
          : res.reason === 'no-session' || res.reason === 'refresh-failed' ? L('محتاج تدخل تاني.', 'Sign in again.')
          : res.reason === 'not-configured' ? L('الإعدادات ناقصة.', 'Configuration missing.')
          : res.reason === 'network' ? L('مفيش اتصال — شغال من الكاش.', 'Offline — working from cache.')
          : res.reason === 'empty-body' ? L('مفيش بيانات سليمة تتبعت للسحابة — الريل محفوظ على الجهاز، ولو الخلل كرر نفسه ابعتلي.', 'Nothing valid to send to the cloud — the reel is saved on this device; tell me if it keeps happening.')
          : res.reason === 'http-401' ? L('الجلسة انتهت — سجّل دخول تاني عشان المزامنة ترجع.', 'Session expired — sign in again to resume syncing.')
          : L('المزامنة فشلت: ' + (res.message || res.reason), 'Sync failed: ' + (res.message || res.reason));
        setHint(els.setSbSyncOut, msg, res.reason === 'busy' || res.reason === 'offline' ? '' : 'bad');
        if (res.reason === 'offline') scheduleCloudRetry();
        else if ((res.reason === 'no-session' || res.reason === 'refresh-failed') && !appSignedIn()) enterGate();
        return res;
      }
      if (Array.isArray(res.entries)) {
        const incoming = res.entries.map(F.migrateEntry);
        // قبل أي سحب من السحابة: نسخة محلية تلقائية عشان أي سحب غلط يترجع
        // (نسخة واحدة كل ١٠ دقايق كفاية، والنسخ الدوارة بتحتفظ بآخر ٥).
        const lastSnap = Date.parse((state.meta && state.meta.lastAutoSnapshotAt) || '') || 0;
        if (state.entries.length && Date.now() - lastSnap > 10 * 60 * 1000) {
          try { await autoSnapshotNow('pre-cloud'); } catch (e) { /* النسخة مش بتوقف المزامنة */ }
        }
        // دمج اتحاد بالـid: مفيش استبدال صامت ومفيش حذف من أي ناحية،
        // ما عدا اللي اتحذف فعلاً على جهاز تاني (res.removedIds) فبنسحبه زي ما هو.
        const removed = new Set((res.removedIds || []).map(String));
        const mergedEntries = F.mergeById(state.entries, incoming);
        mergedEntries.entries = mergedEntries.entries.filter((e) => !removed.has(String(e.id)));
        const keptIds = new Set(mergedEntries.entries.map((e) => String(e.id)));
        const before = state.entries.length;
        state.entries = mergedEntries.entries;
        const localOnly = mergedEntries.entries.filter((e) => !incoming.some((r) => String(r.id) === String(e.id))).length;
        if (localOnly) {
          toast(L('الدمج خلص — ' + localOnly + ' ريل على الجهاز مكانوش على السحابة، فضلوا زي ما هم.', 'Merge done — ' + localOnly + ' reel(s) on this device were not in the cloud; they stayed as they are.'), 'ok', 7000);
        }
        if (mergedEntries.added || mergedEntries.updated) {
          state.meta = state.meta || {};
          state.meta.lastCloudMerge = { at: new Date().toISOString(), added: mergedEntries.added, updated: mergedEntries.updated, localOnly: Math.max(0, before - (incoming.length - mergedEntries.added)) };
        }
        (res.removedIds || []).forEach((id) => {
          // اللي لسه موجود محليًا بعد الدمج مش بنمسح صورته ولا مقاله
          if (keptIds.has(String(id))) return;
          // v139: الريل اللي اتحذف على جهاز تاني بيتشال مع مصغرته ومقالته هنا كمان
          void setPoster(id, '');
          void idb.del(ART_STORE, id);
          void idb.del(SNAP_STORE, id);
        });
        save();
        refreshCurrentView();
      }
      if (res.remoteState) {
        await applyCloudAux(res.remoteState, freshDevice);
        state.meta = state.meta || {};
        if (!state.meta.cloudHydratedAt) state.meta.cloudHydratedAt = new Date().toISOString();
        save();
      }
      const bits = [L('رفعت ' + res.pushed, res.pushed + ' pushed'), L('نزّلت ' + res.pulled, res.pulled + ' pulled')];
      if (res.added) bits.push(L('جديد ' + res.added, res.added + ' new'));
      if (res.updated) bits.push(L('اتحدّث ' + res.updated, res.updated + ' updated'));
      if (res.removed) bits.push(L('اتشال ' + res.removed, res.removed + ' removed'));
      if (res.conflicts) bits.push(L('تعارضات ' + res.conflicts + ' (مسجلة)', res.conflicts + ' conflicts (logged)'));
      const auxBad = Array.isArray(res.auxErrors) ? res.auxErrors : [];
      if (auxBad.length) bits.push(L('جداول ما اترفعتش: ' + auxBad.map((x) => x.table).join('، '), 'tables not uploaded: ' + auxBad.map((x) => x.table).join(', ')));
      setHint(els.setSbSyncOut, bits.join(' · ') + ' · ' + new Date().toLocaleTimeString(I18.locale()), res.conflicts || auxBad.length ? 'warn' : 'good');
      if (res.conflicts) toast(L('فيه ' + res.conflicts + ' تعارض — مسجلين ومفيش حاجة ضاعت.', res.conflicts + ' conflicts — logged, nothing lost.'), 'warn', 7000);
      if (auxBad.length) toast(L('المزامنة نجحت للريلز، بس ' + auxBad.map((x) => x.table).join('، ') + ' ما اترفعتش — هحاول تاني في المزامنة الجاية.', 'Reels synced, but these tables failed to upload: ' + auxBad.map((x) => x.table).join(', ') + ' — retrying next sync.'), 'warn', 8000);
      return res;
    } finally {
      cloudBusy = false;
      renderCloudSettings();
    }
  }

  function startCloudAuto() {
    const api = cloudApi();
    if (!api) return;
    // مفيش مؤقتات ولا قنوات بين التابات غير لما تكون السحابة مظبوطة فعلاً
    if (!api.configured()) return;
    const tick = () => {
      if (document.visibilityState === 'hidden') return;
      void cloudSync('auto');
    };
    setTimeout(tick, 5000);
    // v126: كل دقيقة بدل 5، وكل مرة يرجع للتاب — عشان اللي بيتضاف من الإضافة يبان بسرعة
    cloudTimer = setInterval(tick, 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void cloudSync('visible');
    });
    window.addEventListener('focus', () => { void cloudSync('focus'); });
    const ch = api.channel();
    if (ch) {
      ch.onmessage = (ev) => {
        if (!ev || !ev.data || ev.data.type !== 'synced') return;
        load();
        refreshCurrentView();
        toast(L('تاب تاني زامن — اتحدّثت البيانات هنا.', 'Another tab synced — data refreshed here.'), 'ok');
      };
    }
  }

  function bindV104() {
    if (els.setSbSave) els.setSbSave.addEventListener('click', () => {
      const api = cloudApi();
      if (!api) return;
      const next = api.setCfg({ url: (els.setSbUrl && els.setSbUrl.value || '').trim(), anonKey: (els.setSbKey && els.setSbKey.value || '').trim() });
      renderCloudSettings();
      setHint(els.setSbCfgOut, api.configured() ? L('اتحفظت ✓', 'Saved ✓') : L('العنوان أو المفتاح مش شكله صح.', 'The URL or key does not look right.'), api.configured() ? 'good' : 'bad');
      if (next.url) startCloudAuto();
    });
    if (els.setSbSignIn) els.setSbSignIn.addEventListener('click', () => { void cloudSignIn(); });
    if (els.setSbSignOut) els.setSbSignOut.addEventListener('click', () => {
      closeSettings();
      signOutPage();
    });
    if (els.setSbSync) els.setSbSync.addEventListener('click', () => { void cloudSync('manual'); });
    if (els.setSbOpenSignIn) els.setSbOpenSignIn.addEventListener('click', () => { closeSettings(); navigateTo('#/signin'); });
    if (els.siForm) els.siForm.addEventListener('submit', (ev) => { ev.preventDefault(); void signInPage(); });
    if (els.siSignOut) els.siSignOut.addEventListener('click', signOutPage);
    if (els.siSyncNow) els.siSyncNow.addEventListener('click', () => { void cloudSync('manual'); });
    if (els.siBack) els.siBack.addEventListener('click', () => { if (gateMode) return; navigateTo('#/'); });
    if (els.siLang) els.siLang.addEventListener('click', () => {
      const I = window.FRA_I18N;
      if (!I) return;
      I.setLang(I.lang() === 'en' ? 'ar' : 'en');
      if (window.FRA_PWA) window.FRA_PWA.syncManifest();
      F.setLocale(I.locale());
      state.prefs.lang = I.lang();
      save();
      const lab = els.siLang.querySelector('.lang-label');
      if (lab) lab.textContent = I.lang() === 'en' ? 'ع' : 'EN';
      els.siLang.setAttribute('aria-label', I.lang() === 'en' ? 'التبديل للعربي' : 'Switch to English');
      renderSignIn();
    });
    if (els.siTheme) els.siTheme.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      state.prefs.theme = current === 'dark' ? 'light' : 'dark';
      save();
      applyTheme();
    });
    if (els.cloudStateChip) els.cloudStateChip.addEventListener('click', () => navigateTo('#/signin'));
    startCloudAuto();
  }

  /* ===== التشغيل ===== */
  /* البوابة: مفيش أي حاجة من التطبيق بتتركب قبل تسجيل الدخول */
  async function boot() {
    if (F.setLocale) F.setLocale('ar-EG');
    cacheEls();
    load();
    applyTheme();
    bindV104();
    bindHash();
    if (!appSignedIn()) { enterGate(); routeNow(); return; }
    await bootApp();
  }

  async function bootApp() {
    composerTags = makeTagInput(els.tagChipsComposer, els.tags);
    editTags = makeTagInput(els.tagChipsEdit, els.editTags);
    await migrateArticles();
    await loadTranscripts();
    await loadIndex();
    void maybeAutoSnapshot();
    els.onlyFav.checked = !!state.prefs.onlyFav;
    els.sort.value = state.prefs.sort || 'new';
    wireShots();
    renderShotsPage();
    // 0) لقطات الشاشة (v151) — Blob في IndexedDB، مربوطة بالريل
    try {
      const shots = await idb.all(SHOT_STORE);
      shots.forEach((v, k) => { if (v && v.blob) shotRows.set(k, v); });
    } catch (e) { /* تجاهل */ }
    // 1) المصغرات المحفوظة كـBlob
    const stored = await idb.all(IDB_STORE);
    stored.forEach((v, k) => {
      if (v && v.blob) {
        const rec = { blob: v.blob, url: URL.createObjectURL(v.blob), at: v.at || 0, size: v.size || v.blob.size || 0 };
        thumbBlobs.set(k, rec);
        posters.set(k, rec.url);
      }
    });
    // 2) ترحيل النسخة القديمة (data URL نصّي) لمرة واحدة
    try {
      const legacy = await idb.all(IDB_LEGACY);
      for (const [k, v] of legacy.entries()) {
        if (typeof v === 'string' && v.startsWith('data:image') && !thumbBlobs.has(k)) {
          try {
            const blob = await dataUrlToBlob(v);
            await setPoster(k, blob);
          } catch (e) { /* تجاهل */ }
        }
        await idb.del(IDB_LEGACY, k);
      }
    } catch (e) { /* مفيش نسخة قديمة */ }
    await pruneThumbs();
    saveThumbIndex();
    bind();
    bindV84();
    bindV95();
    bindV96();
    bindV97();
    bindV98();
    bindV99();
    bindV100();
    bindV219();
    bindOffline();
    void flushPendingEnrich();
    initFilterLibs();
    setRailTab(railTab || 'views');
    purgeOldTrash(false);
    updateTrashBadge();
    updateBackupBar();
    if (window.FRA_PWA) window.FRA_PWA.init();
    routeNow();
    handleShare(location.search);
    try { performance.mark('fra-boot'); } catch (e) { /* تجاهل */ }
    void maybeAutoSync();
    appBooted = true;
  }

  /* ===== PWA: مانيفست بلغة الواجهة + زرار التثبيت + وضع standalone ===== */
  const PWA = {
    deferred: null,
    shown: false,
    standalone() {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    },
    isIOS() {
      const ua = navigator.userAgent || '';
      return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    },
    syncManifest() {
      const link = document.getElementById('manifestLink');
      const en = I18.lang() === 'en';
      if (link) link.setAttribute('href', en ? './manifest-en.webmanifest' : './manifest-ar.webmanifest');
      const title = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (title) title.setAttribute('content', en ? 'Reels Archive' : 'أرشيف ريلز');
      const appName = document.querySelector('meta[name="application-name"]');
      if (appName) appName.setAttribute('content', en ? 'Reels Archive' : 'أرشيف ريلز');
      const bar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      if (bar) bar.setAttribute('content', light ? 'default' : 'black-translucent');
    },
    hide() {
      PWA.shown = false;
      if (els.installBtn) { els.installBtn.hidden = true; els.installBtn.setAttribute('aria-hidden', 'true'); }
    },
    reveal() {
      if (!els.installBtn || PWA.standalone()) return;
      PWA.shown = true;
      els.installBtn.hidden = false;
      els.installBtn.removeAttribute('aria-hidden');
      els.installBtn.classList.add('is-ready');
    },
    async install() {
      const en = I18.lang() === 'en';
      if (PWA.deferred) {
        PWA.deferred.prompt();
        const choice = await PWA.deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
        PWA.deferred = null;
        if (choice && choice.outcome === 'accepted') { toast(en ? 'Installing the app…' : 'بيتثبت التطبيق…', 'ok'); PWA.hide(); }
        else toast(en ? 'Install cancelled — the button stays here.' : 'التثبيت اتلغى — الزرار موجود لو غيرت رأيك.', 'warn');
        return;
      }
      if (PWA.isIOS()) {
        toast(en ? 'On iPhone: Share → Add to Home Screen.' : 'على الآيفون: زر المشاركة ← «إضافة إلى الشاشة الرئيسية».', 'ok', 7000);
        return;
      }
      toast(en ? 'Open the browser menu → Install app.' : 'من قائمة المتصفح ← «تثبيت التطبيق».', 'ok', 6000);
    },
    init() {
      if (!els.installBtn) return;
      els.installBtn.addEventListener('click', PWA.install);
      if (PWA.standalone()) { PWA.hide(); return; }
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        PWA.deferred = e;
        PWA.reveal();
      });
      window.addEventListener('appinstalled', () => {
        PWA.hide();
        toast(I18.lang() === 'en' ? 'Installed. Open it from your home screen.' : 'اتثبّت. افتحه من الشاشة الرئيسية.', 'ok', 5000);
      });
      if (PWA.isIOS()) setTimeout(() => { if (!PWA.standalone()) PWA.reveal(); }, 1500);
      PWA.syncManifest();
    }
  };
  window.FRA_PWA = PWA;

  /* ===== v192: حارس النسخة — تبويب مفتوح من قبل النشر ما يفضلش شغال بكود قديم =====
     بيقرأ version.json (بـno-store) ويقارنه بـmeta app-version اللي في الصفحة.
     لو النسخة اللايف أحدث: يمسح الكاشات، يشيل تسجيل الـSW، ويعيد التحميل بـ?v=<النسخة> — من غير أي خطوة يدوية. */
  const VER = { healing: false, last: 0 };

  function pageVersion() {
    const m = document.querySelector('meta[name="app-version"]');
    const n = Number((m && m.content) || 0);
    return Number.isFinite(n) ? n : 0;
  }

  /* رقم النسخة الشغالة ظاهر على الشاشة — في شريط الحالة تحت وفي شريط المشغل */
  function paintVersion() {
    const v = pageVersion();
    const txt = v ? 'v' + v : 'v—';
    ['verBadge', 'watchVer'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
  }

  async function healToVersion(v) {
    if (VER.healing) return false;
    VER.healing = true;
    try {
      if (window.caches && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
    } catch (e) { /* تجاهل */ }
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
    } catch (e) { /* تجاهل */ }
    try {
      const u = new URL(location.href);
      u.searchParams.set('v', String(v || Date.now()));
      location.replace(u.toString());
    } catch (e) {
      try { location.reload(); } catch (e2) { /* تجاهل */ }
    }
    return true;
  }

  async function checkAppVersion() {
    if (VER.healing) return 0;
    let live = 0;
    try {
      const res = await fetch('./version.json?ts=' + Date.now(), { cache: 'no-store' });
      if (res && res.ok) {
        const j = await res.json();
        live = Number(j && j.version) || 0;
      }
    } catch (e) { return 0; }
    VER.last = live;
    const cur = pageVersion();
    if (live && cur && live > cur) { await healToVersion(live); }
    return live;
  }

  function startVersionWatch() {
    paintVersion();
    /* بنفحص وقت الفتح، وكل مرة التاب يرجع للواجهة — يعني بالظبط لما هو بيبص على الشاشة.
       مفيش مؤقت دوري عشان مايفضلش شغال في الخلفية بلا داعي. */
    checkAppVersion().catch(() => {});
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      checkAppVersion().catch(() => {});
      if (swReg && swReg.update) { try { swReg.update(); } catch (e) { /* تجاهل */ } }
    });
  }

  startVersionWatch();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        swReg = reg;
        watchSw(reg);
        reg.update().catch(() => {});
      }).catch(() => { /* مش مشكلة لو مش متاح */ });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!swShouldReload || swReloading) return;
      swReloading = true;
      try { location.reload(); } catch (e) { /* تجاهل */ }
    });
  }

  /* واجهة للاختبارات الآلية بس (مش مستخدمة في الواجهة ولا بتظهر للمستخدم) */

  /* ===== v219: معلومات الريل + التقييم + الخلاصة + التقدّم + الإحصاء + التبويبات ===== */
  function reelx() {
    state.prefs = state.prefs || {};
    if (!state.prefs.reelx || typeof state.prefs.reelx !== 'object') state.prefs.reelx = {};
    return state.prefs.reelx;
  }
  function rx(entry) {
    if (!entry || !entry.id) return {};
    const row = reelx()[entry.id];
    return row && typeof row === 'object' ? row : {};
  }
  function setRx(entry, patch, quiet) {
    if (!entry || !entry.id) return;
    const all = reelx();
    all[entry.id] = Object.assign({}, all[entry.id] || {}, patch || {}, { at: new Date().toISOString() });
    if (!quiet) save();
  }
  function fbKeyOf(entry) {
    const info = entry ? F.normalizeUrl(entry.url) : null;
    return (info && info.ok && info.url) || String((entry && entry.url) || '');
  }
  function rxDurMs(entry) {
    const d = Number(rx(entry).durMs) || 0;
    if (d) return d;
    const st = fbStateGet(fbKeyOf(entry)) || {};
    return Math.round((Number(st.dur) || 0) * 1000);
  }
  function rxPosMs(entry) {
    const p = Number(rx(entry).posMs) || 0;
    if (p) return p;
    const st = fbStateGet(fbKeyOf(entry)) || {};
    return Math.round((Number(st.pos) || 0) * 1000);
  }
  function rxProgress(entry) {
    const p = rxPosMs(entry);
    const d = rxDurMs(entry);
    if (!d || p < 3000 || p > d - 3000) return 0;
    return Math.max(1, Math.min(99, Math.round((p / d) * 100)));
  }
  function jsonUnesc(v) {
    try { return JSON.parse('"' + String(v).replace(/"/g, '\\"') + '"'); } catch (e) { return String(v); }
  }

  /** سجّل فتحة للريل (مرة واحدة كل ٣٠ ثانية عشان الريفريش ما يعدّش) */
  function recordOpen(entry) {
    if (!entry) return;
    const r = rx(entry);
    const now = Date.now();
    if (r.lastOpenAt && now - Date.parse(r.lastOpenAt) < 30000) return;
    setRx(entry, { opens: (Number(r.opens) || 0) + 1, lastOpenAt: new Date(now).toISOString() }, true);
  }

  /* ثواني المشاهدة الفعلية من مشغلنا (فيسبوك MP4) */
  const watchTrack = { id: '', sec: 0, last: 0 };
  function trackWatch(entry, vid) {
    if (!entry || !vid) return;
    const now = Date.now();
    if (watchTrack.id !== entry.id) { watchTrack.id = entry.id; watchTrack.sec = 0; watchTrack.last = now; return; }
    if (!vid.paused && watchTrack.last) watchTrack.sec += Math.min(5, Math.max(0, (now - watchTrack.last) / 1000));
    watchTrack.last = now;
    if (watchTrack.sec >= 20) {
      const add = Math.round(watchTrack.sec);
      watchTrack.sec = 0;
      const r = rx(entry);
      setRx(entry, {
        watchSec: (Number(r.watchSec) || 0) + add,
        posMs: Math.round((Number(vid.currentTime) || 0) * 1000),
        durMs: Math.round((Number(vid.duration) || 0) * 1000)
      }, true);
    }
  }

  /* ===== جلب معلومات الريل من صفحته (مشاهدات/تفاعلات/تاريخ/مدة/ملخص) ===== */
  async function fetchReelInfo(entry, btn) {
    if (!entry) return;
    const info = F.normalizeUrl(entry.url);
    if (btn) { btn.disabled = true; btn.textContent = 'بجيب…'; }
    try {
      const patch = { info: Object.assign({}, rx(entry).info || {}) };
      if (info && info.isYouTube) {
        const res = await fetchWithTimeout('https://www.youtube.com/oembed?url=' + encodeURIComponent(entry.url) + '&format=json', { mode: 'cors' });
        if (res.ok) {
          const j = await res.json();
          if (j.author_name) patch.info.author = String(j.author_name);
          if (j.title && !entry.titleTyped) patch.info.seoTitle = String(j.title);
        }
      } else {
        const res = await fetchWithTimeout('https://r.jina.ai/' + entry.url, { headers: { 'X-Return-Format': 'html' } });
        if (!res.ok) throw new Error('jina HTTP ' + res.status);
        const html = await res.text();
        const og = F.parseMetaTags(html);
        const m = String((og && og.title) || '').match(/([\d.,]+\s*[KM]?)\s*views\s*·\s*([\d.,]+\s*[KM]?)\s*reactions/i);
        if (m) { patch.info.views = m[1].trim(); patch.info.reactions = m[2].trim(); }
        const dur = html.match(/(?:playable_duration_in_ms|duration_in_ms)\\?":(\d{2,9})/);
        if (dur) patch.durMs = Number(dur[1]);
        const pub = html.match(/(?:publish_time|creation_time)\\?":(\d{10})/);
        if (pub) patch.info.publishedAt = new Date(Number(pub[1]) * 1000).toISOString();
        const seo = html.match(/"seo_llm_content":\{"title":"((?:[^"\\]|\\.)*)","summary":"((?:[^"\\]|\\.)*)"/);
        if (seo) {
          patch.info.seoTitle = jsonUnesc(seo[1]);
          patch.info.summary = jsonUnesc(seo[2]).slice(0, 1200);
        }
      }
      patch.infoAt = new Date().toISOString();
      setRx(entry, patch);
      renderWatchExtras(entry);
      toast('اتجابت معلومات الريل ✓', 'ok', 2500);
    } catch (e) {
      toast(L('مش قادر أجيب المعلومات دلوقتي — جرّب تاني بعد شوية.', 'Could not fetch the reel info right now — try again.'), 'warn', 4500);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'تحديث المعلومات'; }
    }
  }

  /* ===== تبويبات صفحة الريل (الكل/التعليقات/النص/الموارد/اللقطات) ===== */
  const WTAB_SECTIONS = { all: ['shotsBlock', 'comments', 'artCard', 'trBlock', 'resBlock', 'related'], notes: ['comments', 'artCard'], text: ['trBlock'], res: ['resBlock'], shots: ['shotsBlock'] };
  function renderWatchTabs() {
    const nav = els.watchTabs;
    if (!nav) return;
    const cur = uiPrefs().watchTab || 'all';
    Array.prototype.forEach.call(nav.querySelectorAll('.wt-tab'), (b) => {
      b.setAttribute('aria-pressed', b.dataset.wtab === cur ? 'true' : 'false');
    });
    if (!nav.dataset.bound) {
      nav.dataset.bound = '1';
      nav.addEventListener('click', (ev) => {
        const b = ev.target.closest('.wt-tab');
        if (!b) return;
        setUiPref('watchTab', b.dataset.wtab || 'all');
        renderWatchTabs();
      });
    }
    const keep = WTAB_SECTIONS[cur] || WTAB_SECTIONS.all;
    Object.keys(WTAB_SECTIONS).forEach((k) => {
      (WTAB_SECTIONS[k] || []).forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('wtab-off', keep.indexOf(id) === -1);
      });
    });
  }

  /* ===== أدوات المشغل: مصغّرة وتفتح عند الطلب ===== */
  function setToolsOpen(open) {
    setUiPref('toolsOpen', !!open);
    if (els.stageTools) els.stageTools.hidden = !open || !playingId;
    if (els.stageToolsToggle) {
      els.stageToolsToggle.hidden = !playingId;
      els.stageToolsToggle.setAttribute('aria-pressed', open ? 'true' : 'false');
      els.stageToolsToggle.textContent = open ? '× أدوات' : '⚙ أدوات';
    }
  }
  function bindToolsToggle() {
    const b = els.stageToolsToggle;
    if (!b || b.dataset.bound) return;
    b.dataset.bound = '1';
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-pressed') === 'true';
      setToolsOpen(!open);
    });
  }

  /* ===== القفز للحظة من نتيجة بحث ===== */
  let pendingSeekMs = 0;
  function applyPendingSeek() {
    if (!pendingSeekMs) return;
    const ms = pendingSeekMs;
    pendingSeekMs = 0;
    if (!nativeVideo()) watchPlay();
    setTimeout(() => { seekWatch(ms / 1000); }, 1400);
  }
  function jumpToMoment(entry, sec) {
    if (!entry) return;
    pendingSeekMs = Math.max(0, Math.round((Number(sec) || 0) * 1000));
    if (route.view === 'watch' && route.id === entry.id) { applyPendingSeek(); return; }
    navigateTo('#/watch/' + entry.id);
  }

  /* ===== رسم الإضافات على صفحة الريل ===== */
  function renderWatchExtras(entry) {
    if (!entry) return;
    bindToolsToggle();
    renderWatchTabs();
    const r = rx(entry);
    const info = r.info || {};
    const durMs = rxDurMs(entry);
    const posMs = rxPosMs(entry);
    const pct = rxProgress(entry);

    if (els.watchInfo) {
      const box = els.watchInfo;
      box.innerHTML = '';
      const chip = (k, v) => {
        const sp = document.createElement('span');
        sp.className = 'wi-chip';
        sp.innerHTML = esc(k) + ' <b data-raw="1">' + esc(v) + '</b>';
        box.appendChild(sp);
      };
      if (info.views) chip('مشاهدات', info.views);
      if (info.reactions) chip('تفاعلات', info.reactions);
      if (info.author) chip('من', info.author);
      if (info.publishedAt) chip('اتنشر', F.formatDate(info.publishedAt));
      if (durMs) chip('المدة', fbClock(durMs / 1000));
      if (!box.children.length) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ghost small wi-btn';
        b.textContent = 'جيب معلومات الريل';
        b.title = 'مشاهدات وتفاعلات وتاريخ نشر ومدة وملخص من صفحة الريل';
        b.addEventListener('click', () => { void fetchReelInfo(entry, b); });
        box.appendChild(b);
      } else {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn ghost small wi-btn';
        b.textContent = 'تحديث';
        b.title = 'حدّث المعلومات من فيسبوك';
        b.addEventListener('click', () => { void fetchReelInfo(entry, b); });
        box.appendChild(b);
      }
      if (info.summary) {
        const d = document.createElement('details');
        d.className = 'wi-summary';
        const sm = document.createElement('summary');
        sm.textContent = 'ملخص الريل من فيسبوك';
        const p = document.createElement('p');
        p.textContent = info.summary;
        p.setAttribute('data-raw', '1');
        d.appendChild(sm);
        d.appendChild(p);
        box.appendChild(d);
      }
      box.hidden = false;
    }

    if (els.watchProgress) {
      const box = els.watchProgress;
      box.innerHTML = '';
      if (pct) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'resume-chip';
        b.textContent = '▶ كمّل من ' + fbClock(posMs / 1000) + (durMs ? ' · من ' + fbClock(durMs / 1000) : '');
        b.addEventListener('click', () => {
          if (!nativeVideo()) watchPlay();
          setTimeout(() => { seekWatch(posMs / 1000); }, 1200);
        });
        const track = document.createElement('span');
        track.className = 'wp-track';
        const fill = document.createElement('i');
        fill.className = 'wp-fill';
        fill.style.width = pct + '%';
        track.appendChild(fill);
        box.appendChild(b);
        box.appendChild(track);
        box.hidden = false;
      } else box.hidden = true;
    }

    if (els.watchRating) {
      const box = els.watchRating;
      box.innerHTML = '';
      const cur = Number(r.rating) || 0;
      const lab = document.createElement('span');
      lab.className = 'wr-label';
      lab.textContent = 'تقييمك';
      const stars = document.createElement('span');
      stars.className = 'wr-stars';
      for (let i = 1; i <= 5; i += 1) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wr-star' + (i <= cur ? ' on' : '');
        b.textContent = '★';
        b.title = i + ' من ٥';
        b.setAttribute('aria-label', 'تقييم ' + i + ' من ٥');
        b.setAttribute('aria-pressed', i <= cur ? 'true' : 'false');
        b.addEventListener('click', () => {
          setRx(entry, { rating: cur === i ? 0 : i });
          renderWatchExtras(entry);
          refreshCurrentView();
        });
        stars.appendChild(b);
      }
      const prio = document.createElement('span');
      prio.className = 'wr-prio';
      [['soon', 'شوفه قريب'], ['later', 'مؤجل']].forEach(([k, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-pressed', r.priority === k ? 'true' : 'false');
        b.addEventListener('click', () => {
          setRx(entry, { priority: r.priority === k ? '' : k });
          renderWatchExtras(entry);
          refreshCurrentView();
        });
        prio.appendChild(b);
      });
      box.appendChild(lab);
      box.appendChild(stars);
      box.appendChild(prio);
      box.hidden = false;
    }

    if (els.watchTake) {
      const box = els.watchTake;
      if (!box.dataset.built) {
        box.dataset.built = '1';
        const label = document.createElement('label');
        label.setAttribute('for', 'watchTakeText');
        label.textContent = 'الخلاصة / اللي هطبقه';
        const ta = document.createElement('textarea');
        ta.id = 'watchTakeText';
        ta.rows = 2;
        ta.placeholder = 'سطر واحد بس: أهم حاجة في الريل…';
        let timer = 0;
        ta.addEventListener('input', () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            const cur2 = findEntry(entry.id) || entry;
            setRx(cur2, { takeaway: ta.value.trim().slice(0, 300) });
          }, 800);
        });
        ta.addEventListener('blur', () => {
          clearTimeout(timer);
          const cur2 = findEntry(entry.id) || entry;
          setRx(cur2, { takeaway: ta.value.trim().slice(0, 300) });
        });
        box.appendChild(label);
        box.appendChild(ta);
      }
      const ta = box.querySelector('#watchTakeText');
      if (ta) ta.value = String(r.takeaway || '');
      box.hidden = false;
    }

    if (els.watchStats) {
      const parts = [];
      const opens = Number(r.opens) || 0;
      const sec = Number(r.watchSec) || 0;
      if (opens) parts.push('فتحته ' + opens + (opens === 1 ? ' مرة' : ' مرات'));
      if (sec >= 30) parts.push('شفت ' + Math.max(1, Math.round(sec / 60)) + ' دقيقة');
      if (r.lastOpenAt) parts.push('آخر مرة ' + F.relativeTime(r.lastOpenAt));
      if (parts.length) { els.watchStats.textContent = parts.join(' · '); els.watchStats.hidden = false; } else els.watchStats.hidden = true;
    }
    applyPendingSeek();
  }

  /* ===== تشغيل نتايج الفلتر كقايمة ===== */
  function filterLabel() {
    if (filter.query) return 'بحث: ' + filter.query;
    if (filter.tags.length) return 'تاج: ' + filter.tags.join(' + ');
    if (filter.folder) { const c = collFind('folder', filter.folder); return c ? 'فولدر ' + c.name : 'فولدر'; }
    if (filter.section) { const c = collFind('section', filter.section); return c ? 'قسم ' + c.name : 'قسم'; }
    if (filter.priority) return filter.priority === 'soon' ? 'المهم' : 'المؤجل';
    if (state.prefs.onlyFav) return 'المفضلة';
    return 'الأرشيف';
  }
  function playFiltered() {
    const list = currentView();
    if (!list.length) { toast('مفيش ريلز تشتغل في الفلتر ده.', 'warn', 3000); return false; }
    playlist = { kind: 'filter', id: '', name: filterLabel(), ids: list.map((e) => e.id), auto: !(state.prefs && state.prefs.playlistAuto === false) };
    navigateTo('#/watch/' + playlist.ids[0]);
    toast('شغّال ' + list.length + ' ريل بالترتيب.', 'ok', 3000);
    return true;
  }
  function renderFilterPlayBtn() {
    const btn = els.playFiltered;
    if (!btn) return;
    const n = currentView().length;
    const active = !!(filter.query || filter.tags.length || filter.folder || filter.section || filter.source || filter.priority || filter.untagged || state.prefs.onlyFav);
    btn.hidden = !active || n < 2;
    if (!btn.hidden) btn.textContent = '▶ شغّل النتايج · ' + n;
  }



  /* ===== v221: بطاقة مشاركة (PNG/HTML) ===== */
  function cardLines(entry) {
    const r = rx(entry);
    const lines = [entry.title || 'ريل'];
    if (r.takeaway) lines.push('الخلاصة: ' + r.takeaway);
    const c = (entry.comments || []).slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
    if (c && c.text) lines.push('ملاحظة: ' + c.text);
    if ((entry.tags || []).length) lines.push('#' + entry.tags.join(' #'));
    const dur = rxDurMs(entry);
    if (dur) lines.push('المدة ' + fbClock(dur / 1000));
    lines.push(entry.url);
    return lines;
  }
  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const out = [];
    let line = '';
    words.forEach((w) => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = w; } else line = test;
    });
    if (line) out.push(line);
    if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].slice(0, Math.max(4, out[maxLines - 1].length - 1)) + '…'; }
    return out;
  }
  async function drawShareCard(entry) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0f1117');
    grad.addColorStop(1, '#1b2440');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    const pad = 64;
    const imgH = 560;
    const poster = posterFor(entry);
    if (poster) {
      const img = await new Promise((res) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = poster;
      });
      if (img) {
        try {
          const scale = Math.max((W - pad * 2) / img.width, imgH / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.save();
          if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(pad, pad, W - pad * 2, imgH, 26); ctx.clip(); }
          ctx.drawImage(img, pad + (W - pad * 2 - dw) / 2, pad + (imgH - dh) / 2, dw, dh);
          ctx.restore();
        } catch (e) { /* صورة مش مسموحة للـcanvas — بنكمل من غيرها */ }
      }
    }
    const r = rx(entry);
    let y = pad + imgH + 78;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '600 50px Alexandria, "Segoe UI", sans-serif';
    wrapCanvasText(ctx, entry.title || 'ريل', W - pad * 2, 3).forEach((line) => { ctx.fillText(line, W - pad, y); y += 62; });
    if (r.takeaway) {
      y += 12;
      ctx.fillStyle = '#93c5fd';
      ctx.font = '400 32px Alexandria, "Segoe UI", sans-serif';
      wrapCanvasText(ctx, 'الخلاصة: ' + r.takeaway, W - pad * 2, 3).forEach((line) => { ctx.fillText(line, W - pad, y); y += 46; });
    }
    const c = (entry.comments || [])[0];
    if (c && c.text) {
      y += 8;
      ctx.fillStyle = '#98a2b8';
      ctx.font = '400 28px Alexandria, "Segoe UI", sans-serif';
      wrapCanvasText(ctx, c.text, W - pad * 2, 2).forEach((line) => { ctx.fillText(line, W - pad, y); y += 40; });
    }
    if ((entry.tags || []).length) {
      ctx.fillStyle = '#60a5fa';
      ctx.font = '400 28px Alexandria, "Segoe UI", sans-serif';
      ctx.fillText('#' + entry.tags.join('  #'), W - pad, H - 150);
    }
    ctx.fillStyle = '#98a2b8';
    ctx.font = '400 26px Alexandria, "Segoe UI", sans-serif';
    const dur = rxDurMs(entry);
    ctx.fillText('أرشيف ريلز · ' + F.formatDate(entry.createdAt) + (dur ? ' · ' + fbClock(dur / 1000) : ''), W - pad, H - 92);
    return canvas;
  }
  async function shareCard(entry) {
    if (!entry) return;
    const canvas = await drawShareCard(entry);
    if (!canvas) { toast('مش قادر أجهّز البطاقة على المتصفح ده.', 'warn'); return; }
    const text = cardLines(entry).join('\n');
    const html = '<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><title>' + esc(entry.title || 'ريل') + '</title>' +
      '<style>body{font-family:Alexandria,system-ui,sans-serif;background:#0f1117;color:#e8ecf4;margin:0;padding:32px}main{max-width:720px;margin:auto;background:#191d29;border:1px solid #2a3040;border-radius:18px;padding:24px}img{width:100%;border-radius:12px;margin-bottom:16px}h1{font-size:22px;margin:0 0 10px}.take{color:#93c5fd;font-size:15px;margin:0 0 10px}.note{color:#98a2b8;font-size:14px}.tags{color:#60a5fa;font-size:13px;margin-top:12px}a{color:#93c5fd;word-break:break-all;font-size:12px}</style>' +
      '<main>' + (posterFor(entry) ? '<img src="' + esc(posterFor(entry)) + '" alt="">' : '') +
      '<h1>' + esc(entry.title || 'ريل') + '</h1>' +
      (rx(entry).takeaway ? '<p class="take">الخلاصة: ' + esc(rx(entry).takeaway) + '</p>' : '') +
      ((entry.comments || [])[0] ? '<p class="note">' + esc((entry.comments || [])[0].text) + '</p>' : '') +
      ((entry.tags || []).length ? '<p class="tags">#' + esc(entry.tags.join(' #')) + '</p>' : '') +
      '<p><a href="' + esc(entry.url) + '">' + esc(entry.url) + '</a></p></main></html>';
    const swal = window.Swal;
    if (swal && swal.fire) {
      const res = await swal.fire({
        title: 'بطاقة الريل',
        html: '<p class="muted small">صورة جاهزة ١٠٨٠×١٣٥٠ فيها الغلاف وعنوانك وخلاصتك وملاحظاتك وتاجاتك.</p>',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'نزّل PNG',
        denyButtonText: 'نزّل HTML',
        cancelButtonText: 'انسخ النص'
      });
      if (res.isConfirmed) {
        canvas.toBlob((blob) => { if (blob) downloadBlob(blob, 'reel-card.png'); }, 'image/png');
        return;
      }
      if (res.isDenied) {
        downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), 'reel-card.html');
        return;
      }
    }
    try { await navigator.clipboard.writeText(text); toast('اتنسخ نص البطاقة.', 'ok'); } catch (e) { toast('المتصفح منع النسخ.', 'warn'); }
  }

  /* ===== v221: اقتباس من ثانية ===== */
  function cueAt(entry, sec) {
    const recs = [transcriptRec(entry), entry.transcript].filter((r) => r && Array.isArray(r.cueList) && r.cueList.length);
    const all = recs.reduce((a, r) => a.concat(r.cueList), []);
    if (!all.length) return '';
    let best = null;
    all.forEach((c) => { if (Number(c.t) <= sec + 0.5 && (!best || Number(c.t) > Number(best.t))) best = c; });
    return best ? String(best.text || '') : '';
  }
  async function quoteMoment(entry) {
    if (!entry) return;
    const vid = nativeVideo();
    if (!vid) { toast('شغّل الريل الأول وبعدين اضغط «اقتبس».', 'warn', 4000); return; }
    const sec = Math.round(Number(vid.currentTime) || 0);
    const line = cueAt(entry, sec);
    const stamp = fbClock(sec);
    let shot = null;
    try { shot = await captureShot(entry.id); } catch (e) { /* اللقطة اختيارية */ }
    const text = 'اقتباس ' + stamp + (line ? ': ' + line : '');
    const c = { id: 'c_' + Date.now().toString(36), text: text.slice(0, 1000), createdAt: new Date().toISOString(), author: me(), t: sec };
    if (!Array.isArray(entry.comments)) entry.comments = [];
    entry.comments.push(c);
    entry.updatedAt = c.createdAt;
    save();
    renderWatch(entry);
    try { await navigator.clipboard.writeText(text); } catch (e) { /* النسخ اختياري */ }
    toast('اتحفظ الاقتباس في الملاحظات' + (shot ? ' ومعاه لقطة' : '') + ' — واتنسخ.', 'ok', 4000);
  }

  /* ===== v221: مساعد التنضيف ===== */
  function cleanGroups() {
    const now = Date.now();
    const norm = (v) => F.normArabic(String(v || '')).trim();
    const byTitle = new Map();
    const byText = new Map();
    state.entries.forEach((e) => {
      const t = norm(e.title);
      if (t && t.length >= 6) byTitle.set(t, (byTitle.get(t) || []).concat([e]));
      const tx = norm(e.transcriptText || (e.transcript && e.transcript.text) || '');
      if (tx.length > 40) {
        const key = tx.split(/\s+/).slice(0, 20).join(' ');
        byText.set(key, (byText.get(key) || []).concat([e]));
      }
    });
    const dupes = [];
    const seen = new Set();
    const pushDup = (list, why) => {
      if (list.length < 2) return;
      const key = list.map((e) => e.id).sort().join('|');
      if (seen.has(key)) return;
      seen.add(key);
      dupes.push({ list: list, why: why });
    };
    byTitle.forEach((list) => pushDup(list, 'نفس العنوان'));
    byText.forEach((list) => pushDup(list, 'نفس أول الكلام في النص'));
    const stale = state.entries.filter((e) => !e.watched && e.createdAt && (now - Date.parse(e.createdAt)) > 180 * 86400000);
    return { dupes: dupes, stale: stale };
  }
  function renderClean() {
    const box = els.cleanList;
    if (!box) return;
    const g = cleanGroups();
    box.innerHTML = '';
    if (els.cleanNote) {
      els.cleanNote.textContent = g.dupes.length + ' مجموعة مكررة · ' + g.stale.length + ' ريل مشفتوش من ٦ شهور';
    }
    if (!g.dupes.length && !g.stale.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = 'نضيف — مفيش تكرار ولا ريلز مهملة.';
      box.appendChild(p);
      return;
    }
    const row = (label, list, why) => {
      const wrap = document.createElement('div');
      wrap.className = 'clean-row';
      const head = document.createElement('div');
      head.className = 'clean-row-head';
      head.innerHTML = '<b>' + esc(label) + '</b><span class="muted small">' + esc(why || '') + '</span>';
      wrap.appendChild(head);
      list.slice(0, 6).forEach((e) => {
        const line = document.createElement('div');
        line.className = 'clean-item';
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'clean-title';
        open.textContent = e.title || 'ريل';
        open.addEventListener('click', () => navigateTo('#/watch/' + e.id));
        const meta = document.createElement('span');
        meta.className = 'muted small';
        meta.textContent = F.formatDate(e.createdAt) + (e.watched ? ' · اتشاف' : '');
        const arc = document.createElement('button');
        arc.type = 'button';
        arc.className = 'btn ghost small';
        arc.textContent = 'أرشفة';
        arc.title = 'يتعلّم كمشاهد ويروح الأرشيف القديم';
        arc.addEventListener('click', () => { e.watched = true; e.watchedAt = new Date().toISOString(); save(); renderClean(); renderReview(); toast('اتأرشف.', 'ok', 2000); });
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'btn ghost small danger';
        del.textContent = 'حذف';
        del.addEventListener('click', () => {
          const id = e.id;
          deleteEntry(id);
          renderClean();
          renderReview();
          toastUndo('اتحذف — تقدر ترجّعه.', () => { restoreEntry(id); renderClean(); renderReview(); });
        });
        line.appendChild(open);
        line.appendChild(meta);
        line.appendChild(arc);
        line.appendChild(del);
        wrap.appendChild(line);
      });
      box.appendChild(wrap);
    };
    g.dupes.forEach((d, i) => row('تكرار #' + (i + 1), d.list, d.why));
    if (g.stale.length) row('مشفتوش من ٦ شهور', g.stale, 'أرشفة سريعة أو حذف');
  }

  function bindV219() {
    if (els.watchCard && !els.watchCard.dataset.bound) {
      els.watchCard.dataset.bound = '1';
      els.watchCard.addEventListener('click', () => { void shareCard(findEntry(route.id)); });
    }
    if (els.stQuote && !els.stQuote.dataset.bound) {
      els.stQuote.dataset.bound = '1';
      els.stQuote.addEventListener('click', () => { void quoteMoment(findEntry(route.id)); });
    }
    if (els.playFiltered && !els.playFiltered.dataset.bound) {
      els.playFiltered.dataset.bound = '1';
      els.playFiltered.addEventListener('click', () => playFiltered());
    }
    if (els.prioBtn && !els.prioBtn.dataset.bound) {
      els.prioBtn.dataset.bound = '1';
      els.prioBtn.addEventListener('click', () => {
        filter.priority = filter.priority === '' ? 'soon' : filter.priority === 'soon' ? 'later' : '';
        filter.page = 1;
        els.prioBtn.textContent = filter.priority === 'soon' ? 'المهم ✓' : filter.priority === 'later' ? 'المؤجل ✓' : 'المهم';
        els.prioBtn.setAttribute('aria-pressed', filter.priority ? 'true' : 'false');
        renderGrid();
      });
    }
    bindToolsToggle();
  }

  window.FRA_APP = {
    booted: () => !!bootedOnce,
    swipeOn: swipeOn,
    fbResolveViaExt: fbResolveViaExt,
    fbPanel: fbPanel,
    fbExtBytes: fbExtBytes,
    playFbHelper: playFbHelper,
    playFbServer: playFbServer,
    serverCfg: serverCfg,
    pageVersion: pageVersion,
    syncSwipeLayer: syncSwipeLayer,
    applyCloudAuxForTest: applyCloudAux,
    swipeDiag: function () { return { wheel: SWIPE_DIAG.wheel, touch: SWIPE_DIAG.touch, last: SWIPE_DIAG.last, top: swipeTopAtCentre(), armed: !!(swipeOn() && route && route.view === 'watch') }; },
    togglePlayer: togglePlayer,
    watchPlay: watchPlay,
    pausePlayer: pausePlayer,
    resumePlayer: resumePlayer,
    renderPlayToggle: renderPlayToggle,
    playerPlaying: playerPlaying,
    watchStageObserver: watchStageObserver,
    swipeTopAtCentre: swipeTopAtCentre,
    swipeWheelCore: swipeWheelCore,
    txExtract: txExtract,
    txPageText: txPageText,
    txUploadFile: txUploadFile,
    txFbAudio: txFbAudio,
    autoplayWatch: autoplayWatch,
    exportHtml: exportHtml,
    renderStats: renderStats,
    setUiPref: setUiPref,
    mergePrefsFromCloud: mergePrefsFromCloud,
    uiPrefs: uiPrefs,
    duplicateGroups: duplicateGroups,
    fmtClock: fmtClock,
    seekWatch: seekWatch,
    autoplayVideoEl: autoplayVideoEl,
    fbMediaUrlFromHtml: fbMediaUrlFromHtml,
    txFileCheck: txFileCheck,
    txSummarizeNow: txSummarizeNow,
    txTestKeyNow: txTestKeyNow,
    txGetText: txGetText,
    aiCfg: function () { return aiCfg(); },
    captionsXmlToText: captionsXmlToText,
    ytVideoId: ytVideoId,
    audioBufferToWav: audioBufferToWav,
    paintVersion: paintVersion,
    checkAppVersion: checkAppVersion,
    healToVersion: healToVersion,
    fbHelperHealth: fbHelperHealth,
    fbExtVersion: fbExtVersion,
    setSwipe: setSwipe,
    stepWatch: stepWatch,
    playCollection: playCollection,
    shareCard: shareCard,
    cardLines: cardLines,
    cueAt: cueAt,
    quoteMoment: quoteMoment,
    cleanGroups: cleanGroups,
    renderClean: renderClean,
    jumpToMoment: jumpToMoment,
    playlist: () => playlist,
    stopPlaylist: stopPlaylist,
    togglePlaylistAuto: togglePlaylistAuto,
    collCreate: collCreate,
    collAssign: collAssign,
    bulkAssign: bulkAssign,
    undoBulkAssign: undoBulkAssign,
    unassignedCount: unassignedCount,
    collCount: collCount,
    collTotal: collTotal,
    collScope: collScope,
    orgScopeEntries: orgScopeEntries,
    clearScopeFilters: clearScopeFilters,
    scopeDescBits: scopeDescBits,
    toggleUnassigned: toggleUnassigned,
    toggleHide: toggleHide,
    clearOrgFilter: clearOrgFilter,
    renderCollections: renderCollections,
    selection: () => selection,
    toggleSelectMode: toggleSelectMode,
    state: () => state,
    route: () => route,
    filter: () => filter,
    searchView: searchView,
    renderSearch: renderSearch,
    sState: sState,
    sGo: sGo,
    currentView: currentView,
    renderGrid: renderGrid,
    routeNow: routeNow,
    navigateTo: navigateTo,
    save: save,
    storageState: storageState,
    addEntry: addEntry,
    deleteEntry: deleteEntry,
    restoreEntry: (id) => { const e = F.restoreFromTrash(state, id); if (e) removeTombstone(id); save(); return e; },
    emptyTrash: emptyTrash,
    purgeOldTrash: purgeOldTrash,
    exportJson: exportJson,
    importJson: importJson,
    applyBackupParts: applyBackupParts,
    migrateArticles: migrateArticles,
    autoSnapshotNow: autoSnapshotNow,
    maybeAutoSnapshot: maybeAutoSnapshot,
    listSnapshots: listSnapshots,
    restoreSnapshot: restoreSnapshot,
    runIntegrity: runIntegrity,
    importFromFile: importFromFile,
    renderReview: renderReview,
    renderArticles: renderArticles,
    articleEntries: articleEntries,
    exportMarkdownBundle: exportMarkdownBundle,
    pushArticleVersion: pushArticleVersion,
    openVersions: openVersions,
    flushPendingEnrich: flushPendingEnrich,
    fetchTranscript: fetchTranscript,
    saveTranscript: saveTranscript,
    transcripts: transcripts,
    rebuildIndex: rebuildIndex,
    indexedHits: indexedHits,
    searchIdx: () => searchIdx,
    renderTopics: renderTopics,
    syncPreview: syncPreview,
    syncApply: syncApply,
    addTombstone: addTombstone,
    collectArticles: collectArticles,
    buildBackup: () => F.buildBackup(state, { posters: {}, articles: {} }),
    backupStatus: () => F.backupStatus(state.meta, new Date().toISOString()),
    bulkTag: (ids, tags) => F.bulkTag(state.entries, ids, tags, new Date().toISOString()),
    bulkFav: (ids, on) => F.bulkFav(state.entries, ids, on, new Date().toISOString()),
    setRailTab: setRailTab,
    railTab: () => railTab,
    updateBackupBar: updateBackupBar,
    renderTrash: renderTrash,
    settings: { open: openSettings, close: closeSettings, sync: syncSettingsUI },
    toggleApplied: toggleApplied,
    markSelection: markSelection,
    toggleSpeak: toggleSpeak,
    setReadPref: setReadPref,
    applyReadPrefs: applyReadPrefs,
    renderToc: renderToc,
    renderTrHits: renderTrHits,
    quoteTranscriptSelection: quoteTranscriptSelection,
    saveReadPos: saveReadPos,
    getReadPos: getReadPos,
    renderMonths: renderMonths,
    renderResumeRow: renderResumeRow,
    renderOnDayRow: renderOnDayRow,
    pushEntryHistory: pushEntryHistory,
    restoreEntryHistory: restoreEntryHistory,
    exportEncrypted: exportEncrypted,
    importEncrypted: importEncrypted,
    chooseBackupDir: chooseBackupDir,
    writeDirBackup: writeDirBackup,
    maybeAutoSync: maybeAutoSync,
    folderSupported: folderSupported,
    trapFocus: trapFocus,
    aiSummary: aiSummary,
    aiReady: aiReady,
    askArchive: askArchive,
    askContext: askContext,
    suggestTagsForSaved: suggestTagsForSaved,
    playFbMedia: playFbMedia,
    fraExtPresent: fraExtPresent,
    mediaFallback: mediaFallback,
    cloudSync: cloudSync,
    scheduleCloudRetry: scheduleCloudRetry,
    applyCloudAux: applyCloudAux,
    cloudSignIn: cloudSignIn,
    signInPage: signInPage,
    signOutPage: signOutPage,
    gateOn: gateOn,
    appSignedIn: appSignedIn,
    enterGate: enterGate,
    exitGate: exitGate,
    openApp: openApp,
    appBooted: () => appBooted,
    renderSignIn: renderSignIn,
    cloudState: cloudState,
    cloudStatusLine: cloudStatusLine,
    startCloudAuto: startCloudAuto,
    bindV100: bindV100,
    setArchiveDays: setArchiveDays,
    archiveDays: archiveDays,
    copyDigest: copyDigest,
    mergeTagFlow: mergeTagFlow,
    toggleArchiveView: toggleArchiveView,
    logError: logError,
    errorLog: errorLog,
    errorsText: errorsText,
    clearErrors: clearErrors,
    storageReport: storageReport,
    refreshStorage: refreshStorage,
    handleShare: handleShare,
    pasteFromClipboard: pasteFromClipboard,
    showUpdate: showUpdate,
    applyUpdate: applyUpdate,
    setSwReg: (reg) => { swReg = reg; },
    appVersion: appVersion,
    cloud: { cfg: cloudCfg, set: setCloudCfg },
    uploadBackup: uploadBackup,
    peekRemote: peekRemote,
    ensureSyncKey: ensureSyncKey,
    syncFailMessage: syncFailMessage,
    cloudUpload: cloudUpload,
    cloudDownload: cloudDownload,
    syncApply: syncApply,
    syncPreview: syncPreview,
    PWA: PWA,
    els: els,
    posterFor: posterFor,
    playFbEmbed: playFbEmbed,
    playFbDirect: playFbDirect,
    fbStateGet: fbStateGet,
    fbStateSet: fbStateSet,
    fbStateDropSrc: fbStateDropSrc,
    fbFetchDirectMedia: fbFetchDirectMedia,
    fbPanel: fbPanel,
    shotsList: shotsList,
    addShot: addShot,
    addShotFiles: addShotFiles,
    captureShot: captureShot,
    deleteShot: deleteShot,
    renderShots: renderShots,
    renderShotsPage: renderShotsPage,
    openShotViewer: openShotViewer,
    shotStep: shotStep,
    shotView: () => shotView,
    fbResolveShare: fbResolveShare,
    fbProbeEmbeddable: fbProbeEmbeddable,
    F: F
  };

  let bootedOnce = false;
  const bootAndFlag = async () => {
    await boot();
    bootedOnce = true;
    window.FRA_APP.ready = true;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAndFlag);
  else bootAndFlag();
})();
