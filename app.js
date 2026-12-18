/* أرشيف ريلز — واجهة التطبيق */
(function () {
  'use strict';

  const F = window.FRA;
  const LS_KEY = 'fra.v2';
  const IDB_NAME = 'fra-posters';
  const IDB_STORE = 'posters';
  const MAX_POSTER_W = 480;
  const POSTER_QUALITY = 0.72;

  const ICON_FILM = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M10 9.2v5.6l5-2.8z"/></svg>';

  const DEMO = [
    {
      url: 'https://www.facebook.com/reel/1863947697952668/',
      comment: 'شرح مركبات القمر بتاعة ناسا — مفيد كمرجع سريع للتصميم الصناعي.',
      tags: ['فضاء', 'تكنولوجيا']
    },
    {
      url: 'https://www.facebook.com/reel/1380134307388381/',
      comment: 'رائد فضاء بيحكي عن تجاربه في محطة الفضاء — أحفظه للاستماع في الطريق.',
      tags: ['فضاء', 'علوم']
    },
    {
      url: 'https://www.facebook.com/reel/10153231379946729/',
      comment: 'طريقة مشاركة بوست مع الأصدقاء بس — إعدادات الخصوصية بتتشرح بسرعة.',
      tags: ['فيسبوك', 'إعدادات']
    }
  ];

  /* ===== DOM ===== */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const els = {
    stats: $('#stats'),
    search: $('#search'),
    themeToggle: $('#themeToggle'),
    menuBtn: $('#menuBtn'),
    menu: $('#menu'),
    composer: $('#composer'),
    composerClose: $('#composerClose'),
    addToggle: $('#addToggle'),
    addForm: $('#addForm'),
    url: $('#url'),
    urlHint: $('#urlHint'),
    title: $('#title'),
    comment: $('#comment'),
    tags: $('#tags'),
    tagSuggest: $('#tagSuggest'),
    bulkToggle: $('#bulkToggle'),
    bulkBox: $('#bulkBox'),
    bulk: $('#bulk'),
    bulkSave: $('#bulkSave'),
    resetBtn: $('#resetBtn'),
    tagBar: $('#tagBar'),
    onlyFav: $('#onlyFav'),
    sort: $('#sort'),
    clearFilters: $('#clearFilters'),
    filterNote: $('#filterNote'),
    list: $('#list'),
    empty: $('#empty'),
    emptyTitle: $('#emptyTitle'),
    emptyText: $('#emptyText'),
    emptyDemo: $('#emptyDemo'),
    toasts: $('#toasts'),
    fab: $('#fab'),
    player: $('#player'),
    stage: $('#stage'),
    stagePoster: $('#stagePoster'),
    stagePh: $('#stagePh'),
    stagePlay: $('#stagePlay'),
    stageFrame: $('#stageFrame'),
    stageBadge: $('#stageBadge'),
    stageLoading: $('#stageLoading'),
    playerTitle: $('#playerTitle'),
    playerMeta: $('#playerMeta'),
    playerLink: $('#playerLink'),
    playerComment: $('#playerComment'),
    playerTags: $('#playerTags'),
    playerDesc: $('#playerDesc'),
    playerDescBlock: $('#playerDescBlock'),
    playerOpen: $('#playerOpen'),
    playerFav: $('#playerFav'),
    playerEdit: $('#playerEdit'),
    playerDelete: $('#playerDelete'),
    playerClose: $('#playerClose'),
    stageClose: $('#stageClose'),
    playerPos: $('#playerPos'),
    prevBtn: $('#prevBtn'),
    nextBtn: $('#nextBtn'),
    editDialog: $('#editDialog'),
    editForm: $('#editForm'),
    editUrl: $('#editUrl'),
    editTitleInput: $('#editTitleInput'),
    editComment: $('#editComment'),
    editTags: $('#editTags'),
    editPoster: $('#editPoster'),
    editPosterFile: $('#editPosterFile'),
    editPosterClear: $('#editPosterClear'),
    editPosterFetch: $('#editPosterFetch'),
    editPosterPreview: $('#editPosterPreview'),
    editPosterHint: $('#editPosterHint'),
    editCancel: $('#editCancel'),
    importFile: $('#importFile')
  };

  /* ===== الحالة ===== */
  let state = { entries: [], prefs: { theme: '', sort: 'new', onlyFav: false } };
  const posters = new Map();
  const busy = new Set();
  let filter = { query: '', tags: [] };
  let viewIds = [];
  let currentId = null;
  let editState = { id: null, poster: null, clear: false, file: '' };

  /* ===== تخزين المصغرات (IndexedDB) ===== */
  const idb = (function () {
    let dbp = null;
    function open() {
      if (!dbp) {
        dbp = new Promise((resolve, reject) => {
          if (!window.indexedDB) return reject(new Error('no idb'));
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      return dbp;
    }
    async function tx(mode, fn) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const t = db.transaction(IDB_STORE, mode);
        const store = t.objectStore(IDB_STORE);
        let out;
        try {
          out = fn(store);
        } catch (e) {
          reject(e);
          return;
        }
        t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      });
    }
    return {
      async get(key) {
        try {
          return await tx('readonly', (s) => s.get(key));
        } catch (e) {
          return null;
        }
      },
      async set(key, val) {
        try {
          await tx('readwrite', (s) => s.put(val, key));
          return true;
        } catch (e) {
          return false;
        }
      },
      async del(key) {
        try {
          await tx('readwrite', (s) => s.delete(key));
          return true;
        } catch (e) {
          return false;
        }
      },
      async all() {
        try {
          const keys = await tx('readonly', (s) => s.getAllKeys());
          const vals = await tx('readonly', (s) => s.getAll());
          const map = new Map();
          (keys || []).forEach((k, i) => map.set(k, vals[i]));
          return map;
        } catch (e) {
          return new Map();
        }
      }
    };
  })();

  /* ===== تحميل/حفظ ===== */
  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.entries)) {
          state.entries = data.entries.filter((e) => e && typeof e.url === 'string');
        }
        if (data && data.prefs) state.prefs = Object.assign(state.prefs, data.prefs);
      }
    } catch (e) {
      console.warn('load failed', e);
    }
  }

  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      toast('مقدرتش أحفظ في المتصفح — المساحة مليانة. صدّر نسخة احتياطية بسرعة.', 'bad', 8000);
      return false;
    }
  }

  function applyTheme() {
    const pref = state.prefs.theme;
    const systemLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    const theme = pref || (systemLight ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f6fb' : '#0f1117');
  }

  /* ===== توست ===== */
  function toast(message, kind, ms) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    els.toasts.appendChild(el);
    const ttl = ms || 3600;
    let timer = setTimeout(() => el.remove(), ttl);
    return {
      el,
      text(next) {
        span.textContent = next;
        clearTimeout(timer);
        timer = setTimeout(() => el.remove(), ttl);
      },
      action(label, fn) {
        clearTimeout(timer);
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => {
          el.remove();
          fn();
        });
        el.appendChild(b);
        timer = setTimeout(() => el.remove(), Math.max(ttl, 9000));
        return this;
      },
      close() {
        clearTimeout(timer);
        el.remove();
      }
    };
  }

  /* ===== أدوات ===== */
  function findEntry(id) {
    return state.entries.find((e) => e.id === id) || null;
  }

  function kindText(kind) {
    switch (kind) {
      case 'reel':
        return 'ريل';
      case 'share':
        return 'ريل مشارك';
      case 'watch':
      case 'video':
        return 'فيديو';
      case 'story':
        return 'ستوري';
      case 'photo':
        return 'صورة';
      case 'other':
        return 'رابط';
      default:
        return 'ريل';
    }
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
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (err) {
        return false;
      }
    }
  }

  /* ===== جلب البيانات والمصغرات ===== */
  // مصدر أول: قارئ jina بيرجع HTML الصفحة (فيه og:image و og:title) وبيسمح بالـCORS
  async function fetchMetaJina(url) {
    const res = await fetch('https://r.jina.ai/' + url, { headers: { 'X-Return-Format': 'html' } });
    if (!res.ok) throw new Error('jina HTTP ' + res.status);
    const html = await res.text();
    const og = F.parseMetaTags(html);
    if (!og.title && !og.image) throw new Error('jina: مفيش og tags');
    return {
      title: F.cleanFbTitle(og.title || ''),
      desc: String(og.desc || '').replace(/\s+/g, ' ').trim().slice(0, 400),
      image: og.image || ''
    };
  }

  // مصدر تاني: microlink (حدود استخدام يومية)
  async function fetchMetaMicrolink(url) {
    const res = await fetch('https://api.microlink.io/?meta=true&url=' + encodeURIComponent(url), { mode: 'cors' });
    if (!res.ok) throw new Error('microlink HTTP ' + res.status);
    const json = await res.json();
    if (!json || json.status !== 'success' || !json.data) throw new Error((json && json.message) || 'microlink فشل');
    const d = json.data;
    return {
      title: F.cleanFbTitle(d.title || ''),
      desc: String(d.description || '').replace(/\s+/g, ' ').trim().slice(0, 400),
      image: (d.image && d.image.url) || ''
    };
  }

  async function fetchMeta(url) {
    const errors = [];
    let best = null;
    const sources = [fetchMetaJina, fetchMetaMicrolink];
    for (const source of sources) {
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
        } else {
          errors.push(source.name + ': فاضي');
        }
      } catch (e) {
        errors.push(source.name + ': ' + (e && e.message ? e.message : 'خطأ'));
      }
    }
    if (best) return best;
    throw new Error(errors.join(' · '));
  }

  async function blobToPoster(blob) {
    const bmp = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_POSTER_W / bmp.width);
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    return canvas.toDataURL('image/jpeg', POSTER_QUALITY);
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
      } catch (e) {
        /* جرّب المصدر اللي بعده */
      }
    }
    return '';
  }

  async function setPoster(id, dataUrl) {
    if (dataUrl) {
      posters.set(id, dataUrl);
      await idb.set(id, dataUrl);
    } else {
      posters.delete(id);
      await idb.del(id);
    }
  }

  async function enrich(id) {
    const entry = findEntry(id);
    if (!entry || busy.has(id)) return;
    busy.add(id);
    renderList();
    try {
      const meta = await fetchMeta(entry.url);
      if (!entry.titleTyped && meta.title) entry.title = meta.title;
      if (meta.desc) entry.desc = meta.desc;
      if (meta.image) {
        const poster = await fetchPoster(meta.image);
        if (poster) await setPoster(entry.id, poster);
      }
      entry.enrichedAt = new Date().toISOString();
      save();
    } catch (e) {
      entry.enrichError = String(e && e.message ? e.message : e);
    } finally {
      busy.delete(id);
      renderAll();
      if (els.player.open && currentId === id) fillSide(findEntry(id));
    }
  }

  async function fetchMissingPosters() {
    const missing = state.entries.filter((e) => !posters.get(e.id) && !busy.has(e.id));
    if (!missing.length) {
      toast('كل الريلز عندها مصغرات بالفعل.', 'ok');
      return;
    }
    const t = toast('بجيب المصغرات… 0/' + missing.length);
    let ok = 0;
    for (let i = 0; i < missing.length; i += 1) {
      const e = missing[i];
      t.text('بجيب المصغرات… ' + (i + 1) + '/' + missing.length + ' — ' + (e.title || ''));
      await enrich(e.id);
      if (posters.get(e.id)) ok += 1;
    }
    t.text('خلصت: ' + ok + ' مصغرة من ' + missing.length, 'ok');
  }

  /* ===== الرسم ===== */
  function renderStats() {
    const total = state.entries.length;
    const tags = F.tagCounts(state.entries).length;
    if (!total) {
      els.stats.textContent = 'لسه فاضي';
      return;
    }
    const newest = state.entries.reduce((a, b) => (String(a.createdAt) > String(b.createdAt) ? a : b));
    els.stats.textContent = total + ' ريل · ' + tags + ' تاج · آخر إضافة ' + F.formatDate(newest.createdAt);
  }

  function renderTagBar() {
    const counts = F.tagCounts(state.entries);
    els.tagBar.innerHTML = '';
    if (!counts.length) return;
    counts.forEach(({ tag, count }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('aria-pressed', filter.tags.some((t) => F.tagKey(t) === F.tagKey(tag)) ? 'true' : 'false');
      b.innerHTML = '<span>' + esc(tag) + '</span><span class="count">' + count + '</span>';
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
      b.addEventListener('click', () => {
        const current = F.parseTags(els.tags.value);
        if (!current.some((t) => F.tagKey(t) === F.tagKey(tag))) current.push(tag);
        els.tags.value = current.join('، ');
        els.tags.focus();
      });
      els.tagSuggest.appendChild(b);
    });
  }

  function cardEl(entry, index) {
    const poster = posters.get(entry.id);
    const art = document.createElement('article');
    art.className = 'vcard' + (entry.fav ? ' is-fav' : '');
    art.dataset.id = entry.id;

    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'thumb';
    thumb.dataset.act = 'play';
    thumb.setAttribute('aria-label', 'شغّل: ' + (entry.title || 'ريل'));
    thumb.innerHTML =
      (poster ? '<img src="' + poster + '" alt="" loading="lazy" decoding="async">' : '<div class="thumb-ph">' + ICON_FILM + '</div>') +
      '<span class="kind-badge">' + esc(kindText(entry.kind)) + '</span>' +
      (entry.fav ? '<span class="fav-badge" aria-hidden="true">★</span>' : '') +
      '<span class="play-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></span>' +
      (busy.has(entry.id) ? '<span class="spinner" aria-hidden="true"></span>' : '');
    art.appendChild(thumb);

    const body = document.createElement('div');
    body.className = 'vcard-body';

    const title = document.createElement('h3');
    title.className = 'vcard-title';
    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.dataset.act = 'play';
    titleBtn.textContent = entry.title || 'ريل';
    title.appendChild(titleBtn);
    body.appendChild(title);

    if ((entry.tags || []).length) {
      const chips = document.createElement('div');
      chips.className = 'chips small';
      entry.tags.forEach((tag) => {
        const c = document.createElement('button');
        c.type = 'button';
        c.className = 'chip tag-link';
        c.dataset.act = 'tag';
        c.dataset.tag = tag;
        c.textContent = tag;
        chips.appendChild(c);
      });
      body.appendChild(chips);
    }

    if (!posters.get(entry.id) && !busy.has(entry.id)) {
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'chip tag-link retry-chip';
      retry.dataset.act = 'poster';
      retry.textContent = 'جيب المصغرة';
      body.appendChild(retry);
    }

    if (entry.comment) {
      const p = document.createElement('p');
      p.className = 'vcard-comment';
      p.textContent = entry.comment;
      body.appendChild(p);
    }

    const foot = document.createElement('div');
    foot.className = 'vcard-foot';
    const date = document.createElement('span');
    date.className = 'vcard-date';
    date.textContent = F.formatDate(entry.createdAt);
    foot.appendChild(date);

    const actions = document.createElement('div');
    actions.className = 'vcard-actions';
    const actBtn = (act, label, glyph) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.act = act;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.innerHTML = glyph;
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
    art.dataset.index = String(index);
    return art;
  }

  function renderList() {
    const view = F.sortEntries(
      F.filterEntries(state.entries, { query: filter.query, tags: filter.tags, onlyFav: state.prefs.onlyFav }),
      state.prefs.sort
    );
    viewIds = view.map((e) => e.id);
    els.list.innerHTML = '';
    const frag = document.createDocumentFragment();
    view.forEach((e, i) => frag.appendChild(cardEl(e, i)));
    els.list.appendChild(frag);

    const hasEntries = state.entries.length > 0;
    const filtered = hasEntries && view.length === 0;
    els.empty.hidden = view.length > 0;
    if (filtered) {
      els.emptyTitle.textContent = 'مفيش نتايج للفلتر ده';
      els.emptyText.textContent = 'جرّب كلمة تانية أو الغِ فلتر التاجات.';
      els.emptyDemo.hidden = true;
    } else {
      els.emptyTitle.textContent = 'مفيش ريلز لسه';
      els.emptyText.textContent = 'الصق أول رابط ريل فوق وابدأ تبني أرشيفك.';
      els.emptyDemo.hidden = false;
    }

    const active = filter.tags.length > 0 || !!filter.query || state.prefs.onlyFav;
    els.clearFilters.hidden = !active;
    if (active && hasEntries) {
      els.filterNote.hidden = false;
      const bits = [];
      if (filter.query) bits.push('بحث: «' + filter.query + '»');
      if (filter.tags.length) bits.push('تاجات: ' + filter.tags.join('، '));
      if (state.prefs.onlyFav) bits.push('المفضلة بس');
      els.filterNote.textContent = 'بتعرض ' + view.length + ' من ' + state.entries.length + ' — ' + bits.join(' · ');
    } else {
      els.filterNote.hidden = true;
    }
  }

  function renderAll() {
    renderStats();
    renderTagBar();
    renderSuggest();
    renderList();
  }

  /* ===== فلترة ===== */
  function toggleTag(tag) {
    const key = F.tagKey(tag);
    const idx = filter.tags.findIndex((t) => F.tagKey(t) === key);
    if (idx === -1) filter.tags.push(tag);
    else filter.tags.splice(idx, 1);
    renderAll();
  }

  function clearFilters() {
    filter = { query: '', tags: [] };
    state.prefs.onlyFav = false;
    els.search.value = '';
    els.onlyFav.checked = false;
    save();
    renderAll();
  }

  /* ===== إضافة ===== */
  function updateUrlHint() {
    const raw = els.url.value.trim();
    if (!raw) {
      els.urlHint.textContent = '';
      els.urlHint.className = 'hint';
      els.url.removeAttribute('aria-invalid');
      return;
    }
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
    if (state.entries.some((e) => e.url === info.url)) {
      const dup = state.entries.find((e) => e.url === info.url);
      toast('الرابط ده محفوظ بالفعل.', 'warn').action('افتحه', () => openPlayer(dup.id));
      return;
    }
    const entry = F.makeEntry({
      url: info.url,
      title: els.title.value,
      comment: els.comment.value,
      tags: els.tags.value
    });
    if (!entry) {
      toast('مقدرتش أحفظ الرابط ده.', 'bad');
      return;
    }
    state.entries.unshift(entry);
    save();
    els.addForm.reset();
    els.urlHint.textContent = '';
    els.urlHint.className = 'hint';
    els.bulkBox.hidden = true;
    els.bulkToggle.setAttribute('aria-expanded', 'false');
    renderAll();
    toast('اتحفظ: ' + entry.title, 'ok').action('شغّله', () => openPlayer(entry.id));
    enrich(entry.id);
    els.url.focus();
  }

  function bulkAdd() {
    const lines = els.bulk.value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) {
      toast('مفيش روابط في الخانة.', 'warn');
      return;
    }
    const tags = els.tags.value;
    const comment = els.comment.value;
    const title = els.title.value;
    const incoming = lines.map((url) => ({ url, tags, comment, title: '' }));
    const res = F.mergeEntries(state.entries, incoming);
    state.entries = res.entries;
    save();
    renderAll();
    els.bulk.value = '';
    els.addForm.reset();
    toast('اتحفظ ' + res.added + ' ريل' + (res.skipped ? ' · اتخطى ' + res.skipped + ' (متكرر أو مش صالح)' : ''), res.added ? 'ok' : 'warn', 6000);
    if (res.added) {
      const t = toast('بجيب المصغرات…').text.bind(null);
      void t;
      fetchMissingPosters();
    }
  }

  /* ===== المشغل ===== */
  function fillSide(entry) {
    if (!entry) return;
    els.playerTitle.textContent = entry.title || 'ريل';
    const bits = [kindText(entry.kind), 'محفوظ ' + F.formatDate(entry.createdAt)];
    if ((entry.tags || []).length) bits.push((entry.tags.length === 1 ? 'تاج واحد' : entry.tags.length + ' تاجات'));
    els.playerMeta.textContent = bits.join(' · ');
    els.playerLink.textContent = entry.url;
    els.playerLink.href = entry.url;
    els.playerComment.textContent = entry.comment || 'مفيش تعليق — اضغط «تعديل» واكتب ملاحظتك.';
    els.playerComment.classList.toggle('muted-text', !entry.comment);
    els.playerTags.innerHTML = '';
    (entry.tags || []).forEach((tag) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip tag-link';
      b.textContent = tag;
      b.addEventListener('click', () => {
        els.player.close();
        filter.tags = [tag];
        filter.query = '';
        els.search.value = '';
        renderAll();
      });
      els.playerTags.appendChild(b);
    });
    if (!(entry.tags || []).length) {
      const span = document.createElement('span');
      span.className = 'muted-text small';
      span.textContent = 'مفيش تاجات';
      els.playerTags.appendChild(span);
    }
    if (entry.desc) {
      els.playerDescBlock.hidden = false;
      els.playerDesc.textContent = entry.desc;
    } else {
      els.playerDescBlock.hidden = true;
    }
    els.playerOpen.href = entry.url;
    els.playerFav.textContent = entry.fav ? '★ في المفضلة' : 'مفضلة';
    els.playerFav.setAttribute('aria-pressed', entry.fav ? 'true' : 'false');
    els.stage.setAttribute('data-shape', F.isPortrait(entry) ? 'portrait' : 'landscape');
    els.stageBadge.textContent = kindText(entry.kind);
    els.stagePlay.querySelector('.stage-play-label').textContent = F.embedUrl(entry) ? 'تشغيل الريل' : 'مش متاح جوه المشغل';
  }

  function resetStage(entry) {
    els.stageFrame.hidden = true;
    els.stageFrame.innerHTML = '';
    els.stageLoading.hidden = true;
    const poster = posters.get(entry.id);
    if (poster) {
      els.stagePoster.src = poster;
      els.stagePoster.hidden = false;
      els.stagePh.hidden = true;
    } else {
      els.stagePoster.removeAttribute('src');
      els.stagePoster.hidden = true;
      els.stagePh.hidden = false;
    }
    els.stagePlay.hidden = false;
  }

  function updateNav() {
    const i = viewIds.indexOf(currentId);
    const total = viewIds.length;
    els.playerPos.textContent = total ? i + 1 + ' من ' + total : '';
    els.prevBtn.disabled = i <= 0;
    els.nextBtn.disabled = i === -1 || i >= total - 1;
  }

  function openPlayer(id) {
    const entry = findEntry(id);
    if (!entry) return;
    currentId = id;
    resetStage(entry);
    fillSide(entry);
    updateNav();
    if (!els.player.open) els.player.showModal();
    els.playerClose.focus();
  }

  function playCurrent() {
    const entry = findEntry(currentId);
    if (!entry) return;
    const box = els.stage.getBoundingClientRect();
    const width = Math.max(200, Math.round(box.width || 360));
    const height = Math.max(300, Math.round(box.height || 640));
    const src = F.embedUrl(entry, { width, height, autoplay: true });
    if (!src) {
      toast('الرابط ده مش فيديو فيسبوك، فمش هيتشغل جوه المشغل. افتحه من الزرار.', 'warn', 6000);
      return;
    }
    els.stageFrame.hidden = false;
    els.stageLoading.hidden = false;
    els.stageFrame.innerHTML =
      '<iframe src="' + esc(src) + '" title="مشغل فيسبوك" scrolling="no" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>';
    els.stagePlay.hidden = true;
    els.stagePoster.hidden = true;
    els.stagePh.hidden = true;
    setTimeout(() => {
      els.stageLoading.hidden = true;
    }, 1800);
  }

  function navigate(delta) {
    const i = viewIds.indexOf(currentId);
    if (i === -1) return;
    const next = viewIds[i + delta];
    if (next) openPlayer(next);
  }

  /* ===== تعديل ===== */
  function openEdit(id) {
    const entry = findEntry(id);
    if (!entry) return;
    editState = { id, poster: posters.get(id) || null, clear: false, file: '' };
    els.editUrl.value = entry.url;
    els.editTitleInput.value = entry.title || '';
    els.editComment.value = entry.comment || '';
    els.editTags.value = (entry.tags || []).join('، ');
    els.editPoster.value = '';
    els.editPosterFile.value = '';
    els.editPosterHint.textContent = '';
    if (editState.poster) {
      els.editPosterPreview.src = editState.poster;
      els.editPosterPreview.hidden = false;
    } else {
      els.editPosterPreview.removeAttribute('src');
      els.editPosterPreview.hidden = true;
    }
    if (!els.editDialog.open) els.editDialog.showModal();
  }

  async function saveEdit(ev) {
    ev.preventDefault();
    const entry = findEntry(editState.id);
    if (!entry) return;
    const info = F.normalizeUrl(els.editUrl.value);
    if (!info.ok) {
      els.editPosterHint.textContent = 'الرابط مش صالح.';
      els.editPosterHint.className = 'hint bad';
      return;
    }
    const dup = state.entries.find((e) => e.url === info.url && e.id !== entry.id);
    if (dup) {
      els.editPosterHint.textContent = 'فيه ريل تاني محفوظ بنفس الرابط.';
      els.editPosterHint.className = 'hint bad';
      return;
    }
    entry.url = info.url;
    entry.kind = info.kind;
    entry.titleTyped = !!els.editTitleInput.value.trim();
    entry.title = els.editTitleInput.value.trim() || F.deriveTitle(info);
    entry.comment = els.editComment.value.trim();
    entry.tags = F.parseTags(els.editTags.value);
    entry.updatedAt = new Date().toISOString();
    save();
    els.editDialog.close();

    if (editState.file) {
      await setPoster(entry.id, editState.file);
    } else if (editState.clear) {
      await setPoster(entry.id, '');
    } else if (els.editPoster.value.trim()) {
      const url = els.editPoster.value.trim();
      const poster = await fetchPoster(url);
      if (poster) await setPoster(entry.id, poster);
      else toast('مقدرتش أجيب الصورة من الرابط ده.', 'warn');
    }
    renderAll();
    if (els.player.open && currentId === entry.id) {
      resetStage(entry);
      fillSide(entry);
    }
    toast('اتعدّل.', 'ok');
  }

  function deleteEntry(id) {
    const idx = state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const entry = state.entries[idx];
    const poster = posters.get(id);
    state.entries.splice(idx, 1);
    void setPoster(id, '');
    save();
    if (els.player.open && currentId === id) els.player.close();
    renderAll();
    toast('اتحذف: ' + (entry.title || 'ريل'), 'warn', 8000).action('تراجع', () => {
      state.entries.splice(idx, 0, entry);
      if (poster) void setPoster(id, poster);
      save();
      renderAll();
    });
  }

  function toggleFav(id) {
    const entry = findEntry(id);
    if (!entry) return;
    entry.fav = !entry.fav;
    entry.updatedAt = new Date().toISOString();
    save();
    renderAll();
    if (els.player.open && currentId === id) fillSide(entry);
  }

  /* ===== استيراد/تصدير ===== */
  function exportJson() {
    const payload = {
      app: 'fb-reels-archive',
      version: 2,
      exportedAt: new Date().toISOString(),
      entries: state.entries,
      posters: Object.fromEntries(posters)
    };
    download('fb-reels-' + todayStamp() + '.json', JSON.stringify(payload, null, 2));
    toast('اتنزّلت نسخة احتياطية فيها ' + state.entries.length + ' ريل والمصغرات.', 'ok');
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try {
        data = JSON.parse(String(reader.result));
      } catch (e) {
        toast('الملف ده مش JSON صالح.', 'bad');
        return;
      }
      const incoming = Array.isArray(data) ? data : data && data.entries;
      if (!Array.isArray(incoming)) {
        toast('الملف مفيهوش ريلز.', 'bad');
        return;
      }
      const res = F.mergeEntries(state.entries, incoming);
      state.entries = res.entries;
      save();
      if (data && data.posters && typeof data.posters === 'object') {
        for (const [id, dataUrl] of Object.entries(data.posters)) {
          if (findEntry(id) && typeof dataUrl === 'string' && dataUrl.startsWith('data:image')) {
            await setPoster(id, dataUrl);
          }
        }
      }
      renderAll();
      toast('اتضاف ' + res.added + ' ريل' + (res.skipped ? ' · اتخطى ' + res.skipped : ''), res.added ? 'ok' : 'warn', 6000);
    };
    reader.readAsText(file);
  }

  function loadDemo() {
    const res = F.mergeEntries(state.entries, DEMO);
    state.entries = res.entries;
    save();
    renderAll();
    if (!res.added) {
      toast('الأمثلة موجودة بالفعل.', 'warn');
      return;
    }
    toast('اتضافت ' + res.added + ' أمثلة.', 'ok');
    setComposer(false);
    fetchMissingPosters();
  }

  function wipeAll() {
    if (!state.entries.length) {
      toast('الأرشيف فاضي أصلاً.', 'warn');
      return;
    }
    if (!window.confirm('هتمسح كل الأرشيف (' + state.entries.length + ' ريل) والمصغرات. متأكد؟')) return;
    const backup = state.entries.slice();
    state.entries = [];
    posters.forEach((v, k) => void idb.del(k));
    posters.clear();
    save();
    renderAll();
    toast('اتمسح كله.', 'warn', 8000).action('تراجع', () => {
      state.entries = backup;
      save();
      renderAll();
    });
  }

  /* ===== إظهار/إخفاء فورم الإضافة ===== */
  function setComposer(open, focus) {
    els.composer.hidden = !open;
    els.addToggle.hidden = !!open;
    if (open && focus) setTimeout(() => els.url.focus({ preventScroll: false }), 60);
  }

  /* ===== ربط الأحداث ===== */
  function bind() {
    els.addToggle.addEventListener('click', () => {
      setComposer(true, true);
      els.composer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    els.composerClose.addEventListener('click', () => setComposer(false));
    els.url.addEventListener('input', updateUrlHint);
    els.addForm.addEventListener('submit', addEntryFromForm);
    els.resetBtn.addEventListener('click', () => {
      els.urlHint.textContent = '';
      els.urlHint.className = 'hint';
      els.url.removeAttribute('aria-invalid');
    });
    els.bulkToggle.addEventListener('click', () => {
      const open = els.bulkBox.hidden;
      els.bulkBox.hidden = !open;
      els.bulkToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) els.bulk.focus();
    });
    els.bulkSave.addEventListener('click', bulkAdd);

    els.search.addEventListener('input', () => {
      filter.query = els.search.value.trim();
      renderList();
    });

    els.onlyFav.addEventListener('change', () => {
      state.prefs.onlyFav = els.onlyFav.checked;
      save();
      renderList();
    });

    els.sort.addEventListener('change', () => {
      state.prefs.sort = els.sort.value;
      save();
      renderList();
    });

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
        copyText(F.toLinkList(state.entries)).then((ok) =>
          toast(ok ? 'اتنسخوا كل الروابط.' : 'مقدرتش أنسخ.', ok ? 'ok' : 'bad')
        );
      } else if (action === 'posters') fetchMissingPosters();
      else if (action === 'demo') loadDemo();
      else if (action === 'wipe') wipeAll();
    });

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
      if (act === 'play') openPlayer(id);
      else if (act === 'fav') toggleFav(id);
      else if (act === 'copy') {
        const entry = findEntry(id);
        copyText(entry.url).then((ok) => toast(ok ? 'اتنسخ الرابط.' : 'مقدرتش أنسخ.', ok ? 'ok' : 'bad', 2200));
      } else if (act === 'edit') openEdit(id);
      else if (act === 'del') deleteEntry(id);
      else if (act === 'tag') {
        filter.tags = [target.dataset.tag];
        filter.query = '';
        els.search.value = '';
        renderAll();
      }
    });

    els.stagePlay.addEventListener('click', playCurrent);
    els.playerClose.addEventListener('click', () => els.player.close());
    els.stageClose.addEventListener('click', () => els.player.close());
    els.player.addEventListener('close', () => {
      els.stageFrame.innerHTML = '';
      els.stageFrame.hidden = true;
      currentId = null;
    });
    els.prevBtn.addEventListener('click', () => navigate(-1));
    els.nextBtn.addEventListener('click', () => navigate(1));
    els.playerFav.addEventListener('click', () => currentId && toggleFav(currentId));
    els.playerEdit.addEventListener('click', () => {
      const id = currentId;
      if (!id) return;
      els.player.close();
      openEdit(id);
    });
    els.playerDelete.addEventListener('click', () => {
      if (currentId) deleteEntry(currentId);
    });

    els.editCancel.addEventListener('click', () => els.editDialog.close());
    els.editForm.addEventListener('submit', saveEdit);
    els.editPosterClear.addEventListener('click', () => {
      editState.clear = true;
      editState.file = '';
      els.editPosterPreview.hidden = true;
      els.editPosterPreview.removeAttribute('src');
      els.editPosterHint.textContent = 'الغلاف هيتمسح لما تحفظ.';
      els.editPosterHint.className = 'hint warn';
    });
    els.editPosterFile.addEventListener('change', async () => {
      const file = els.editPosterFile.files && els.editPosterFile.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        els.editPosterHint.textContent = 'الملف ده مش صورة.';
        els.editPosterHint.className = 'hint bad';
        return;
      }
      try {
        const poster = await blobToPoster(file);
        editState.file = poster;
        editState.clear = false;
        els.editPosterPreview.src = poster;
        els.editPosterPreview.hidden = false;
        els.editPosterHint.textContent = 'الصورة هتتحفظ مع الريل لما تدوس حفظ.';
        els.editPosterHint.className = 'hint good';
      } catch (e) {
        els.editPosterHint.textContent = 'مقدرتش أقرا الصورة دي.';
        els.editPosterHint.className = 'hint bad';
      }
    });
    els.editPosterFetch.addEventListener('click', async () => {
      const url = els.editUrl.value.trim();
      els.editPosterHint.textContent = 'بجيب الغلاف من فيسبوك…';
      els.editPosterHint.className = 'hint';
      try {
        const meta = await fetchMeta(url);
        if (!meta.image) throw new Error('مفيش صورة');
        const poster = await fetchPoster(meta.image);
        if (!poster) throw new Error('مفيش صورة');
        editState.file = poster;
        editState.clear = false;
        els.editPosterPreview.src = poster;
        els.editPosterPreview.hidden = false;
        els.editPosterHint.textContent = 'جبت الغلاف. دوس حفظ.';
        els.editPosterHint.className = 'hint good';
      } catch (e) {
        els.editPosterHint.textContent = 'مقدرتش أجيب الغلاف من فيسبوك. الزق رابط صورة أو ارفع واحدة.';
        els.editPosterHint.className = 'hint warn';
      }
    });

    els.emptyDemo.addEventListener('click', loadDemo);
    els.fab.addEventListener('click', () => {
      setComposer(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => els.url.focus({ preventScroll: true }), 220);
    });

    document.addEventListener('keydown', (ev) => {
      const meta = ev.ctrlKey || ev.metaKey;
      if (meta && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        els.search.focus();
        els.search.select();
      }
      if (meta && ev.key === 'Enter' && document.activeElement && els.addForm.contains(document.activeElement)) {
        els.addForm.requestSubmit();
      }
      if (els.player.open) {
        if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          navigate(1);
        } else if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          navigate(-1);
        }
      }
    });
  }

  /* ===== التشغيل ===== */
  async function boot() {
    load();
    applyTheme();
    els.onlyFav.checked = !!state.prefs.onlyFav;
    els.sort.value = state.prefs.sort || 'new';
    const stored = await idb.all();
    stored.forEach((v, k) => {
      if (typeof v === 'string') posters.set(k, v);
    });
    renderAll();
    bind();
    setComposer(state.entries.length === 0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
