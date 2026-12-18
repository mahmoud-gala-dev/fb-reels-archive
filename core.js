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

    if (!isFacebookHost(u.hostname)) {
      // رابط مش فيسبوك: بنحفظه زي ما هو (ممكن يبقى مصدر تاني لنفس الريل)
      u.hash = '';
      return { ok: true, url: u.toString(), isFacebook: false, kind: 'other', id: '', note: 'not-facebook' };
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

    return { ok: true, url: u.toString(), isFacebook: true, kind, id, note: short ? 'short-link' : '' };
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
    if (!info.ok || !info.isFacebook) return '';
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
    return info.kind === 'reel' || info.kind === 'share' || info.kind === 'story';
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

  function entryHaystack(entry) {
    return normArabic([entry.title, entry.comment, entry.desc, entry.url, (entry.tags || []).join(' ')].join(' '));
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
      comment: String((data && data.comment) || '').trim(),
      tags: parseTags((data && data.tags) || []),
      fav: !!(data && data.fav),
      kind: info.kind,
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

  function formatDate(iso, locale) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat(locale || 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function toMarkdown(entries) {
    const lines = ['# أرشيف ريلز', ''];
    sortEntries(entries, 'new').forEach((e) => {
      lines.push('## ' + (e.title || 'ريل'));
      lines.push('- الرابط: ' + e.url);
      if (e.comment) lines.push('- تعليقي: ' + e.comment);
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
    isPortrait,
    cleanFbTitle,
    parseMetaTags,
    decodeEntities,
    parseTags,
    tagKey,
    filterEntries,
    sortEntries,
    tagCounts,
    makeEntry,
    mergeEntries,
    formatDate,
    toMarkdown,
    toLinkList,
    normArabic,
    uid
  };
});
