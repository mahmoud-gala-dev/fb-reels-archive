/* أرشيف ريلز — منطق نقي قابل للاختبار (بدون DOM) */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FRA = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FB_BASE_HOSTS = ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'];

  function stripTashkeel(s) {
    return String(s == null ? '' : s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
  }

  // توحيد الحروف العربية عشان البحث يلاقي "احمد" و"أحمد" و"على" و"علي"
  function normArabic(s) {
    return stripTashkeel(s)
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0640/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function baseHost(host) {
    return String(host || '')
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^(www|m|web|mbasic|touch|mobile)\./, '');
  }

  function isFacebookHost(host) {
    const h = baseHost(host);
    return FB_BASE_HOSTS.some((b) => h === b || h.endsWith('.' + b));
  }

  // ===== يوتيوب =====
  function ytIdFromUrl(u) {
    const host = baseHost(u.hostname);
    const path = u.pathname || '';
    if (host === 'youtu.be') {
      const m = path.match(/^\/([A-Za-z0-9_-]{6,})/);
      return m ? m[1] : '';
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{6,}$/.test(v)) return v;
      const m = path.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{6,})/);
      if (m) return m[1];
    }
    return '';
  }

  function isYouTubeHost(host) {
    const h = baseHost(host);
    return h === 'youtu.be' || h === 'youtube.com' || h === 'youtube-nocookie.com' || h === 'm.youtube.com';
  }

  function ytThumb(id, quality) {
    return 'https://i.ytimg.com/vi/' + id + '/' + (quality || 'maxresdefault') + '.jpg';
  }

  function ytEmbed(id, opts) {
    const o = opts || {};
    const p = new URLSearchParams();
    p.set('rel', '0');
    p.set('playsinline', '1');
    p.set('enablejsapi', '1');
    if (o.origin) p.set('origin', o.origin);
    if (o.autoplay !== false) p.set('autoplay', '1');
    return 'https://www.youtube-nocookie.com/embed/' + id + '?' + p.toString();
  }

  function guessKind(pathname) {
    const p = String(pathname || '').toLowerCase();
    if (/\/(reel|reels)\//.test(p)) return 'reel';
    if (p.indexOf('/watch') === 0) return 'watch';
    if (p.indexOf('/videos/') === 0) return 'video';
    if (/\/(share|r)\//.test(p)) return 'share';
    if (p.indexOf('/story') === 0) return 'story';
    if (p.indexOf('/photo') === 0) return 'photo';
    return 'link';
  }

  /**
   * ترجع { ok, url, isFacebook, kind, id, note }
   * ok=false لما الرابط ميبقاش رابط خالص.
   */
  function normalizeUrl(raw) {
    let text = String(raw == null ? '' : raw).trim();
    if (!text) return { ok: false, reason: 'empty', url: '' };
    // لو اتلصق كلام حوالين الرابط، خد أول حاجة شكلها لينك
    const m = text.match(/https?:\/\/[^\s<>"']+/i) ||
      text.match(/(?:www\.|m\.|web\.)?(?:facebook\.com|fb\.watch|fb\.me)\/[^\s<>"']+/i);
    if (m) text = m[0];
    if (!/^https?:\/\//i.test(text)) text = 'https://' + text.replace(/^\/+/, '');

    let u;
    try {
      u = new URL(text);
    } catch (e) {
      return { ok: false, reason: 'bad', url: '' };
    }
    if (!u.hostname || u.hostname.indexOf('.') === -1) return { ok: false, reason: 'bad', url: '' };

    if (isYouTubeHost(u.hostname)) {
      const yid = ytIdFromUrl(u);
      if (!yid) return { ok: false, reason: 'bad', url: '' };
      const ypath = u.pathname || '';
      const kind = /\/shorts\//.test(ypath) ? 'shorts' : /\/live\//.test(ypath) ? 'live' : 'youtube';
      return {
        ok: true,
        url: 'https://www.youtube.com/watch?v=' + yid,
        isFacebook: false,
        isYouTube: true,
        source: 'youtube',
        kind,
        id: yid,
        note: ''
      };
    }

    if (!isFacebookHost(u.hostname)) {
      // رابط مش فيسبوك: بنحفظه زي ما هو (ممكن يبقى مصدر تاني لنفس الريل)
      u.hash = '';
      return { ok: true, url: u.toString(), isFacebook: false, isYouTube: false, source: 'other', kind: 'other', id: '', note: 'not-facebook' };
    }

    const host = baseHost(u.hostname);
    u.protocol = 'https:';
    u.hostname = host === 'fb.watch' || host === 'fb.me' ? host : 'www.facebook.com';

    // بنشيل بارامترات التتبع ونسيب بس اللي محتاجينه
    const kept = new URLSearchParams();
    ['v', 'story_fbid', 'id'].forEach((k) => {
      const v = u.searchParams.get(k);
      if (v) kept.set(k, v);
    });
    u.search = kept.toString();
    u.hash = '';

    let path = u.pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '');
    if (!path) path = '/';
    u.pathname = path;

    let id = '';
    const reel = path.match(/\/(?:reel|reels)\/(\d+)/i);
    const video = path.match(/\/videos\/(?:[^/]+\/)?(\d+)/i);
    const share = path.match(/\/(?:share|r)\/([A-Za-z0-9_-]+)/i);
    if (reel) id = reel[1];
    else if (video) id = video[1];
    else if (kept.get('v')) id = kept.get('v');
    else if (share) id = share[1];

    const kind = guessKind(path);
    const short = /\/share\/|\/r\//i.test(path) || host === 'fb.watch' || host === 'fb.me';

    return { ok: true, url: u.toString(), isFacebook: true, isYouTube: false, source: 'facebook', kind, id, note: short ? 'short-link' : '' };
  }

  function deriveTitle(info) {
    const id = info && info.id;
    switch (info && info.kind) {
      case 'reel':
        return id ? 'ريل ' + id : 'ريل';
      case 'watch':
      case 'video':
        return id ? 'فيديو ' + id : 'فيديو';
      case 'story':
        return 'ستوري';
      case 'photo':
        return 'صورة';
      case 'share':
        return 'ريل مشارك';
      case 'shorts':
        return 'شورتس يوتيوب';
      case 'live':
        return 'بث يوتيوب';
      case 'youtube':
        return 'فيديو يوتيوب';
      case 'other':
        return 'رابط خارجي';
      default:
        return 'ريل';
    }
  }

  /** رابط مشغل فيسبوك الرسمي (plugins/video.php) */
  function embedUrl(entry, opts) {
    const o = opts || {};
    const info = normalizeUrl(entry && entry.url);
    if (!info.ok) return '';
    if (info.isYouTube) return ytEmbed(info.id, { autoplay: o.autoplay !== false, origin: o.origin });
    if (!info.isFacebook) return '';
    if (info.kind === 'other' || info.kind === 'photo' || info.kind === 'story') return '';
    const params = new URLSearchParams();
    params.set('href', info.url);
    params.set('show_text', 'false');
    params.set('width', String(o.width || 400));
    params.set('height', String(o.height || 700));
    params.set('autoplay', o.autoplay === false ? 'false' : 'true');
    params.set('lazy', 'false');
    return 'https://www.facebook.com/plugins/video.php?' + params.toString();
  }

  function isPortrait(entry) {
    const info = normalizeUrl(entry && entry.url);
    return info.kind === 'reel' || info.kind === 'share' || info.kind === 'story' || info.kind === 'shorts';
  }

  function sourceOf(entry) {
    const info = normalizeUrl(entry && entry.url);
    if (info.isYouTube) return 'youtube';
    if (info.isFacebook) return 'facebook';
    return 'other';
  }

  function sourceLabel(entry) {
    const info = normalizeUrl(entry && entry.url);
    if (info.isYouTube) return info.kind === 'shorts' ? 'شورتس' : 'يوتيوب';
    if (info.isFacebook) return info.kind === 'reel' || info.kind === 'share' ? 'ريلز' : 'فيسبوك';
    return 'رابط';
  }

  /** عنوان فيسبوك جاي طويل: "344K views · 3.2K reactions | نص البوست | اسم الصفحة" */
  function cleanFbTitle(raw) {
    let t = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!t) return '';
    const parts = t.split('|').map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1) {
      const junk = /^(?:\d[\d.,]*\s*[KM]?\s*(?:views|reactions|comments|shares|مشاهدة|تفاعل|تعليق)|·)/i;
      const useful = parts.filter((p) => !junk.test(p));
      if (useful.length) {
        useful.sort((a, b) => b.length - a.length);
        t = useful[0];
      } else {
        t = parts[parts.length - 1];
      }
    }
    t = t.replace(/\s*https?:\/\/\S+/g, '').trim();
    return t.length > 120 ? t.slice(0, 117).trim() + '…' : t;
  }

  function decodeEntities(s) {
    return String(s == null ? '' : s)
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&#x27;/gi, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
  }

  /** بيطلع og:title / og:description / og:image من HTML صفحة (من غير DOM) */
  function parseMetaTags(html) {
    const out = { title: '', desc: '', image: '' };
    const metas = String(html == null ? '' : html).match(/<meta\b[^>]*>/gi) || [];
    const attr = (tag, name) => {
      const re = new RegExp(name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i');
      const m = tag.match(re);
      if (!m) return '';
      return m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] || '';
    };
    const pick = (keys) => {
      for (let k = 0; k < keys.length; k += 1) {
        for (let i = 0; i < metas.length; i += 1) {
          const tag = metas[i];
          const prop = (attr(tag, 'property') || attr(tag, 'name') || '').toLowerCase();
          if (prop === keys[k]) {
            const content = attr(tag, 'content');
            if (content) return decodeEntities(content).trim();
          }
        }
      }
      return '';
    };
    out.title = pick(['og:title', 'twitter:title']);
    out.desc = pick(['og:description', 'twitter:description', 'description']);
    out.image = pick(['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']);
    return out;
  }

  const TAG_SEP = /[,،;؛\n\r\t]+/;

  function cleanTag(t) {
    return String(t == null ? '' : t)
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^#+/, '')
      .trim()
      .slice(0, 24);
  }

  function parseTags(input) {
    const parts = Array.isArray(input) ? input : String(input == null ? '' : input).split(TAG_SEP);
    const out = [];
    const seen = new Set();
    parts.forEach((p) => {
      const tag = cleanTag(p);
      if (!tag) return;
      const key = normArabic(tag);
      if (seen.has(key)) return;
      seen.add(key);
      out.push(tag);
    });
    return out.slice(0, 12);
  }

  function tagKey(tag) {
    return normArabic(tag);
  }

  function commentTexts(entry) {
    const list = (entry && entry.comments) || [];
    return list.map((c) => (c && c.text) || '').join(' ');
  }

  function entryHaystack(entry) {
    return normArabic([entry.title, commentTexts(entry), entry.comment, entry.desc, entry.url, (entry.tags || []).join(' ')].join(' '));
  }

  /** ترحيل من الإصدار القديم (تعليق واحد) لتعليقات متعددة */
  function migrateEntry(entry) {
    if (!entry || typeof entry !== 'object') return entry;
    if (!Array.isArray(entry.comments)) {
      entry.comments = entry.comment
        ? [{ id: 'c_' + String(entry.id || 'x'), text: String(entry.comment), createdAt: entry.createdAt || new Date().toISOString() }]
        : [];
    }
    if (!Array.isArray(entry.tags)) entry.tags = parseTags(entry.tags || []);
    return entry;
  }

  function migrateState(data) {
    const out = { entries: [], prefs: {} };
    if (!data) return out;
    out.entries = (Array.isArray(data.entries) ? data.entries : []).filter((e) => e && e.url).map(migrateEntry);
    out.prefs = data.prefs && typeof data.prefs === 'object' ? data.prefs : {};
    return out;
  }

  function addComment(entry, text, nowIso, author) {
    const value = String(text == null ? '' : text).trim();
    if (!entry || !value) return null;
    if (!Array.isArray(entry.comments)) entry.comments = [];
    const who = String(author == null ? '' : author).trim().slice(0, 40);
    const comment = { id: uid(), text: value.slice(0, 1000), author: who, createdAt: nowIso || new Date().toISOString() };
    entry.comments.push(comment);
    entry.updatedAt = comment.createdAt;
    return comment;
  }

  function removeComment(entry, commentId) {
    if (!entry || !Array.isArray(entry.comments)) return false;
    const i = entry.comments.findIndex((c) => c && c.id === commentId);
    if (i === -1) return false;
    entry.comments.splice(i, 1);
    entry.updatedAt = new Date().toISOString();
    return true;
  }

  /** #/  أو  #/watch/<id> */
  function parseRoute(hash) {
    const raw = String(hash == null ? '' : hash).replace(/^#/, '');
    const m = raw.match(/^\/watch\/([A-Za-z0-9_-]+)/);
    if (m) return { view: 'watch', id: m[1] };
    const am = raw.match(/^\/article\/([A-Za-z0-9_-]+)(\/edit)?/);
    if (am) return { view: 'article', id: am[1], edit: !!am[2] };
    if (/^\/add(\?|$)/.test(raw)) {
      const q = raw.split('?')[1] || '';
      return { view: 'add', id: '', q: q };
    }
    if (/^\/search(\?|$)/.test(raw)) {
      const q = raw.split('?')[1] || '';
      return { view: 'search', id: '', q: q };
    }
    return { view: 'grid', id: '' };
  }

  /** سطور الإضافة المتعددة: كل سطر → {url, ok, normalized, reason} */
  function parseBulkLines(text) {
    const lines = String(text == null ? '' : text).split(/\r?\n/);
    const out = [];
    lines.forEach((line) => {
      const raw = line.trim();
      if (!raw) return;
      const info = normalizeUrl(raw);
      out.push({ raw, url: info.ok ? info.url : '', ok: !!info.ok, reason: info.ok ? '' : info.reason || 'bad' });
    });
    return out;
  }

  function stepId(ids, currentId, delta) {
    const list = ids || [];
    if (!list.length) return '';
    const i = list.indexOf(currentId);
    if (i === -1) return list[0];
    const next = i + delta;
    if (next < 0 || next >= list.length) return currentId;
    return list[next];
  }

  // ===== بحث متقدم: tag: / is:fav / has:cover / after: / before: / sort: =====
  const SORT_ALIASES = {
    new: 'new', newest: 'new', 'الأحدث': 'new',
    old: 'old', oldest: 'old', 'الأقدم': 'old',
    title: 'title', az: 'title', 'أبجدي': 'title',
    comments: 'comments', 'الأكثر-تعليقات': 'comments'
  };

  function parseSearch(input) {
    const out = { text: '', tags: [], fav: false, cover: '', after: '', before: '', sort: '', source: '' };
    const raw = String(input == null ? '' : input);
    const parts = raw.split(/\s+/);
    const words = [];
    parts.forEach((part) => {
      const m = part.match(/^([a-z]+):(.*)$/i);
      if (!m) { if (part) words.push(part); return; }
      const key = m[1].toLowerCase();
      const val = m[2].replace(/^["']|["']$/g, '');
      if (!val) return;
      if (key === 'tag') {
        val.split(/[|,،]/).forEach((t) => { const clean = cleanTag(t); if (clean) out.tags.push(clean); });
      } else if (key === 'is') {
        if (val.toLowerCase() === 'fav' || val === 'مفضلة') out.fav = true;
      } else if (key === 'has') {
        const v = val.toLowerCase();
        if (v === 'cover' || v === 'غلاف') out.cover = 'yes';
        else if (v === 'nocover' || v === 'بدون-غلاف') out.cover = 'no';
      } else if (key === 'after' || key === 'before') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(val)) out[key] = val;
      } else if (key === 'source') {
        const v = val.toLowerCase();
        if (v === 'youtube' || v === 'yt' || v === 'يوتيوب') out.source = 'youtube';
        else if (v === 'facebook' || v === 'fb' || v === 'فيسبوك') out.source = 'facebook';
        else if (v === 'reels' || v === 'ريلز') out.source = 'reels';
      } else if (key === 'sort') {
        out.sort = SORT_ALIASES[val.toLowerCase()] || '';
      } else {
        words.push(part);
      }
    });
    out.text = words.join(' ').trim();
    return out;
  }

  function dateOf(entry) {
    const d = String((entry && entry.createdAt) || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  }

  function filterAdvanced(entries, opts) {
    const o = opts || {};
    const q = normArabic(o.text || '');
    const tags = (o.tags || []).map(tagKey);
    const mode = o.tagMode === 'and' ? 'and' : 'or';
    const cover = o.cover || '';
    return (entries || []).filter((e) => {
      if (o.onlyFav && !e.fav) return false;
      if (o.source) {
        const info = normalizeUrl(e.url);
        const src = info.isYouTube ? 'youtube' : info.isFacebook ? 'facebook' : 'other';
        if (o.source === 'reels') {
          if (!(src === 'facebook' && (info.kind === 'reel' || info.kind === 'share'))) return false;
        } else if (src !== o.source) return false;
      }
      if (o.hasCover === true && !o.posterIds) { /* المعرفة من التطبيق */ }
      if (cover === 'yes' && o.posterIds && !o.posterIds.has(e.id)) return false;
      if (cover === 'no' && o.posterIds && o.posterIds.has(e.id)) return false;
      if (o.after && dateOf(e) < o.after) return false;
      if (o.before && dateOf(e) > o.before) return false;
      if (tags.length) {
        const keys = (e.tags || []).map(tagKey);
        const hit = mode === 'and' ? tags.every((t) => keys.indexOf(t) !== -1) : tags.some((t) => keys.indexOf(t) !== -1);
        if (!hit) return false;
      }
      if (q && entryHaystack(e).indexOf(q) === -1) return false;
      return true;
    });
  }

  function sortAdvanced(entries, mode) {
    const list = (entries || []).slice();
    const byNew = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
    if (mode === 'old') return list.sort((a, b) => byNew(b, a));
    if (mode === 'title') return list.sort((a, b) => normArabic(a.title || '').localeCompare(normArabic(b.title || ''), 'ar'));
    if (mode === 'comments') {
      return list.sort((a, b) => ((b.comments || []).length - (a.comments || []).length) || byNew(a, b));
    }
    if (mode === 'tags') return list.sort((a, b) => (b.tags || []).length - (a.tags || []).length || byNew(a, b));
    return list.sort(byNew);
  }

  function paginate(list, page, size) {
    const total = (list || []).length;
    const per = Number(size) > 0 ? Number(size) : total || 1;
    const pages = Math.max(1, Math.ceil(total / per));
    const current = Math.min(Math.max(1, Number(page) || 1), pages);
    const start = (current - 1) * per;
    const items = (list || []).slice(start, start + per);
    return { items, page: current, pages, size: per, total, from: total ? start + 1 : 0, to: start + items.length };
  }

  /** أرقام الصفحات بنمط 1 … 4 5 6 … 12 */
  function pageRange(page, pages, span) {
    const gap = span || 1;
    if (pages <= 7) {
      const all = [];
      for (let i = 1; i <= pages; i += 1) all.push(i);
      return all;
    }
    const out = [1];
    const left = Math.max(2, page - gap);
    const right = Math.min(pages - 1, page + gap);
    if (left > 2) out.push('…');
    for (let i = left; i <= right; i += 1) out.push(i);
    if (right < pages - 1) out.push('…');
    out.push(pages);
    return out;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  /** تظليل كلمة البحث في نص (بيرجع HTML آمن) — بيتحمل الهمزات والتاء المربوطة */
  function highlight(text, query) {
    const src = String(text == null ? '' : text);
    const q = String(query || '').trim();
    if (!q) return escapeHtml(src);
    const normQ = normArabic(q);
    if (!normQ) return escapeHtml(src);
    let norm = '';
    const map = [];
    for (let i = 0; i < src.length; i += 1) {
      const piece = normArabic(src[i]);
      if (!piece) continue;
      norm += piece;
      for (let k = 0; k < piece.length; k += 1) map.push(i);
    }
    const idx = norm.indexOf(normQ);
    if (idx === -1) return escapeHtml(src);
    const startSrc = map[idx];
    const endSrc = map[Math.min(map.length - 1, idx + normQ.length - 1)] + 1;
    return escapeHtml(src.slice(0, startSrc)) +
      '<mark>' + escapeHtml(src.slice(startSrc, endSrc)) + '</mark>' +
      escapeHtml(src.slice(endSrc));
  }

  function filterEntries(entries, opts) {
    const o = opts || {};
    const q = normArabic(o.query || '');
    const tags = (o.tags || []).map(tagKey);
    const onlyFav = !!o.onlyFav;
    return (entries || []).filter((e) => {
      if (onlyFav && !e.fav) return false;
      if (tags.length) {
        const keys = (e.tags || []).map(tagKey);
        if (!tags.some((t) => keys.indexOf(t) !== -1)) return false;
      }
      if (q && entryHaystack(e).indexOf(q) === -1) return false;
      return true;
    });
  }

  function sortEntries(entries, mode) {
    const list = (entries || []).slice();
    const byNew = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));
    if (mode === 'old') return list.sort((a, b) => byNew(b, a));
    if (mode === 'title') {
      return list.sort((a, b) => normArabic(a.title || '').localeCompare(normArabic(b.title || ''), 'ar'));
    }
    if (mode === 'tags') return list.sort((a, b) => (b.tags || []).length - (a.tags || []).length || byNew(a, b));
    return list.sort(byNew);
  }

  // لوحة ألوان ثابتة للتاجات (بتشتغل على الداكن والفاتح)
  const TAG_PALETTE = ['#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#06b6d4', '#ef4444', '#a855f7'];

  function tagHash(key) {
    const s = normArabic(key);
    let h = 7;
    for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return h;
  }

  function autoTagColor(tag) {
    return TAG_PALETTE[tagHash(tag) % TAG_PALETTE.length];
  }

  function tagMetaFor(meta, tag) {
    const m = (meta || {})[tagKey(tag)];
    return m && typeof m === 'object' ? m : {};
  }

  function tagColor(meta, tag) {
    const m = tagMetaFor(meta, tag);
    return m.color || autoTagColor(tag);
  }

  /** قائمة التاجات مع اللون والعدد والتثبيت والإخفاء */
  function tagList(entries, meta) {
    const map = new Map();
    (entries || []).forEach((e) => {
      (e.tags || []).forEach((t) => {
        const k = tagKey(t);
        const cur = map.get(k);
        if (cur) cur.count += 1;
        else map.set(k, { key: k, tag: t, count: 1 });
      });
    });
    const out = Array.from(map.values()).map((item) => {
      const m = tagMetaFor(meta, item.tag);
      return Object.assign({}, item, {
        color: m.color || autoTagColor(item.tag),
        pinned: !!m.pinned,
        hidden: !!m.hidden
      });
    });
    return out.sort((a, b) => (b.pinned - a.pinned) || (b.count - a.count) || normArabic(a.tag).localeCompare(normArabic(b.tag), 'ar'));
  }

  function untaggedCount(entries) {
    return (entries || []).filter((e) => !(e.tags || []).length).length;
  }

  function withTagMeta(meta, tag, patch) {
    const next = Object.assign({}, meta || {});
    const key = tagKey(tag);
    next[key] = Object.assign({}, next[key] || {}, patch);
    return next;
  }

  /** إعادة تسمية تاج في كل الريلز + نقل إعداداته */
  function renameTag(entries, meta, oldTag, newTag) {
    const from = tagKey(oldTag);
    const clean = cleanTag(newTag);
    if (!clean) return { entries: entries || [], meta: meta || {}, changed: false };
    const to = tagKey(clean);
    const nextEntries = (entries || []).map((e) => {
      const tags = e.tags || [];
      if (!tags.some((t) => tagKey(t) === from)) return e;
      const mapped = [];
      tags.forEach((t) => {
        const key = tagKey(t) === from ? to : tagKey(t);
        if (!mapped.some((x) => tagKey(x) === key)) mapped.push(tagKey(t) === from ? clean : t);
      });
      return Object.assign({}, e, { tags: mapped });
    });
    const nextMeta = Object.assign({}, meta || {});
    if (from !== to && nextMeta[from]) {
      nextMeta[to] = Object.assign({}, nextMeta[from], nextMeta[to] || {});
      delete nextMeta[from];
    }
    return { entries: nextEntries, meta: nextMeta, changed: true };
  }

  /** حذف تاج من كل الريلز + إعداداته */
  function deleteTag(entries, meta, tag) {
    const key = tagKey(tag);
    const nextEntries = (entries || []).map((e) => {
      const tags = e.tags || [];
      if (!tags.some((t) => tagKey(t) === key)) return e;
      return Object.assign({}, e, { tags: tags.filter((t) => tagKey(t) !== key) });
    });
    const nextMeta = Object.assign({}, meta || {});
    delete nextMeta[key];
    return { entries: nextEntries, meta: nextMeta };
  }

  function statsFor(entries, postersCount) {
    const list = entries || [];
    const tags = new Set();
    let comments = 0;
    let fav = 0;
    list.forEach((e) => {
      (e.tags || []).forEach((t) => tags.add(tagKey(t)));
      comments += (e.comments || []).length;
      if (e.fav) fav += 1;
    });
    return {
      entries: list.length,
      tags: tags.size,
      comments,
      fav,
      untagged: untaggedCount(list),
      withPoster: postersCount || 0
    };
  }

  function tagCounts(entries) {
    const map = new Map();
    (entries || []).forEach((e) => {
      (e.tags || []).forEach((t) => {
        const k = tagKey(t);
        const cur = map.get(k);
        if (cur) cur.count += 1;
        else map.set(k, { tag: t, count: 1 });
      });
    });
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || normArabic(a.tag).localeCompare(normArabic(b.tag), 'ar')
    );
  }

  function uid() {
    return 'e_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function makeEntry(data, nowIso) {
    const info = normalizeUrl(data && data.url);
    if (!info.ok) return null;
    const now = nowIso || new Date().toISOString();
    const typedTitle = String((data && data.title) || '').trim();
    return {
      id: (data && data.id) || uid(),
      url: info.url,
      title: typedTitle || deriveTitle(info),
      titleTyped: !!typedTitle,
      desc: String((data && data.desc) || '').trim(),
      comments: (function () {
        const text = String((data && data.comment) || '').trim();
        if (Array.isArray(data && data.comments)) return data.comments.slice();
        return text ? [{ id: 'c_' + now, text: text, createdAt: now }] : [];
      })(),
      tags: parseTags((data && data.tags) || []),
      fav: !!(data && data.fav),
      kind: info.kind,
      source: info.isYouTube ? 'youtube' : info.isFacebook ? 'facebook' : 'other',
      ytId: info.isYouTube ? info.id : '',
      createdAt: (data && data.createdAt) || now,
      updatedAt: now
    };
  }

  function mergeEntries(existing, incoming) {
    const list = (existing || []).slice();
    const urls = new Set(list.map((e) => e.url));
    let added = 0;
    let skipped = 0;
    (incoming || []).forEach((raw) => {
      const info = normalizeUrl(raw && raw.url);
      if (!info.ok || urls.has(info.url)) {
        skipped += 1;
        return;
      }
      const entry = makeEntry(Object.assign({}, raw, { url: info.url }));
      if (!entry) {
        skipped += 1;
        return;
      }
      urls.add(entry.url);
      list.push(entry);
      added += 1;
    });
    return { entries: list, added, skipped };
  }

  /** أفاتار محلي بالكامل: حروف أولى + لون ثابت مشتق من الاسم */
  function avatarFor(name) {
    const raw = String(name == null ? '' : name).trim();
    const words = raw.split(/\s+/).filter(Boolean);
    let initials = words.slice(0, 2).map((w) => Array.from(w)[0] || '').join('');
    if (words.length === 1) initials = Array.from(words[0]).slice(0, 1).join('');
    if (!initials) initials = '؟';
    let h = 0;
    for (const ch of Array.from(raw || '?')) h = (h * 31 + ch.codePointAt(0)) % 100003;
    return { initials: Array.from(initials).slice(0, 2).join(''), color: TAG_PALETTE[h % TAG_PALETTE.length], hue: h % 360, variant: Math.floor(h / 7) % 3 === 0 ? 1 : 0 };
  }

  let LOCALE = 'ar-EG';

  /** وقت نسبي بالعربي: دلوقتي / من 5 دقيقة / امبارح / من 3 أيام / التاريخ */
  function relativeTime(iso, nowIso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const n = nowIso ? new Date(nowIso) : new Date();
    const diff = Math.max(0, n.getTime() - d.getTime());
    const plural = (n, one, two, few, many) => {
      if (n === 1) return one;
      if (n === 2) return two;
      if (n >= 3 && n <= 10) return n + ' ' + few;
      return n + ' ' + many;
    };
    const mins = Math.floor(diff / 60000);
    if (/^en/i.test(LOCALE)) {
      const en = (n, word) => n + ' ' + word + (n === 1 ? '' : 's') + ' ago';
      if (mins < 1) return 'just now';
      if (mins < 60) return en(mins, 'minute');
      const h = Math.floor(mins / 60);
      if (h < 24) return en(h, 'hour');
      const dd = Math.floor(h / 24);
      if (dd === 1) return 'yesterday';
      if (dd < 7) return en(dd, 'day');
      return formatDate(iso);
    }
    if (mins < 1) return 'دلوقتي';
    if (mins < 60) return 'من ' + plural(mins, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
    const hours = Math.floor(mins / 60);
    if (hours < 24) return 'من ' + plural(hours, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    const days = Math.floor(hours / 24);
    if (days === 1) return 'امبارح';
    if (days < 7) return 'من ' + plural(days, '', 'يومين', 'أيام', 'يوم');
    return formatDate(iso);
  }

  /** لغة تنسيق التواريخ والأرقام — 'ar-EG' أو 'en-GB' */
  function setLocale(next) {
    LOCALE = /^en/i.test(String(next || '')) ? 'en-GB' : 'ar-EG';
    return LOCALE;
  }

  function formatDate(iso, locale) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(locale || LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function toMarkdown(entries) {
    const lines = ['# أرشيف ريلز', ''];
    sortEntries(entries, 'new').forEach((e) => {
      lines.push('## ' + (e.title || 'ريل'));
      lines.push('- الرابط: ' + e.url);
      (e.comments || []).forEach((cm) => lines.push('- تعليقي: ' + cm.text));
      if ((e.tags || []).length) lines.push('- تاجات: ' + e.tags.join('، '));
      lines.push('- تاريخ الحفظ: ' + String(e.createdAt).slice(0, 10));
      lines.push('');
    });
    return lines.join('\n');
  }

  function toLinkList(entries) {
    return sortEntries(entries, 'new').map((e) => e.url).join('\n');
  }

  return {
    normalizeUrl,
    deriveTitle,
    embedUrl,
    ytThumb,
    ytEmbed,
    sourceOf,
    sourceLabel,
    isPortrait,
    cleanFbTitle,
    parseMetaTags,
    decodeEntities,
    parseTags,
    tagKey,
    filterEntries,
    parseSearch,
    filterAdvanced,
    sortAdvanced,
    paginate,
    pageRange,
    highlight,
    escapeHtml,
    sortEntries,
    tagCounts,
    TAG_PALETTE,
    autoTagColor,
    tagColor,
    tagMetaFor,
    tagList,
    untaggedCount,
    withTagMeta,
    renameTag,
    deleteTag,
    statsFor,
    makeEntry,
    mergeEntries,
    migrateEntry,
    migrateState,
    addComment,
    removeComment,
    avatarFor,
    relativeTime,
    commentTexts,
    parseRoute,
    parseBulkLines,
    stepId,
    formatDate,
    setLocale,
    toMarkdown,
    toLinkList,
    normArabic,
    uid
  };
});
