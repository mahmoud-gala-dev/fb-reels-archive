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

  const IG_HOSTS = ['instagram.com', 'instagr.am'];
  const TT_HOSTS = ['tiktok.com'];
  const X_HOSTS = ['x.com', 'twitter.com'];

  function hostIn(host, list) {
    const h = String(host || '').toLowerCase().replace(/^(www|m)\./, '');
    return list.some((b) => h === b || h.endsWith('.' + b));
  }

  /** إنستجرام / تيك توك / إكس: تطبيع الرابط + المعرّف + النوع (v96) */
  function socialInfo(u) {
    const host = String((u && u.hostname) || '').toLowerCase();
    const path = String((u && u.pathname) || '').replace(/\/{2,}/g, '/');
    if (hostIn(host, IG_HOSTS)) {
      const m = path.match(/\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
      if (!m) return null;
      const code = m[2];
      const isReel = /^reels?$/i.test(m[1]);
      return {
        ok: true,
        url: 'https://www.instagram.com/' + (isReel ? 'reel' : 'p') + '/' + code + '/',
        isFacebook: false, isYouTube: false, isInstagram: true, isTikTok: false, isX: false,
        source: 'instagram', kind: isReel ? 'igreel' : 'igpost', id: code, note: ''
      };
    }
    if (hostIn(host, TT_HOSTS)) {
      const withUser = path.match(/\/@([^/]+)\/video\/(\d+)/i);
      const bare = path.match(/\/video\/(\d+)/i);
      if (!withUser && !bare) return null;
      const id = withUser ? withUser[2] : bare[1];
      const user = withUser ? withUser[1] : '';
      return {
        ok: true,
        url: 'https://www.tiktok.com/' + (user ? '@' + user + '/video/' : 'video/') + id,
        isFacebook: false, isYouTube: false, isInstagram: false, isTikTok: true, isX: false,
        source: 'tiktok', kind: 'ttvideo', id: id, note: user ? '' : 'no-user'
      };
    }
    if (hostIn(host, X_HOSTS)) {
      const m = path.match(/\/([^/]+)\/status\/(\d+)/i);
      if (!m) return null;
      return {
        ok: true,
        url: 'https://x.com/' + m[1] + '/status/' + m[2],
        isFacebook: false, isYouTube: false, isInstagram: false, isTikTok: false, isX: true,
        source: 'x', kind: 'xpost', id: m[2], note: ''
      };
    }
    return null;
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

    const social = socialInfo(u);
    if (social) return social;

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
      case 'igreel':
        return 'ريل إنستجرام';
      case 'igpost':
        return 'بوست إنستجرام';
      case 'ttvideo':
        return 'فيديو تيك توك';
      case 'xpost':
        return 'بوست إكس';
      default:
        return 'ريل';
    }
  }

  /** الرابط اللي مشغل فيسبوك (plugins/video.php) بيقبله فعلًا.

      اتأكدت منه على سيرفر فيسبوك نفسه (ديسمبر 2026):
      - `facebook.com/reel/<id>` و `facebook.com/watch/?v=<id>` → الرد بيرجع فيه بيانات الفيديو
        (prefetch cache فيه لينكات الستريم)، يعني المشغل هيشتغل.
      - `facebook.com/share/r/<token>` و `share/v/<token>` و `fb.watch/<token>` → الرد بيرجع
        قشرة فاضية من غير أي بيانات فيديو، مهما كان التوكن صحيح، والمشغل بيعرض «الفيديو غير متوفر».
        يعني فيسبوك مش بيمشي ورا تحويلات روابط المشاركة جوه المشغل — لازم تتحول لرابط أصلي الأول.

      بيرجع { ok, href, form, id, needsResolve }:
      - href جاهز للمشغل، أو فاضي لو الرابط محتاج تحويل (needsResolve) أو مش فيديو (form: unsupported). */
  function fbEmbedTarget(url) {
    const info = normalizeUrl(url);
    if (!info || !info.ok || !info.isFacebook) return { ok: false, href: '', form: 'none', id: '', needsResolve: false };
    if (info.kind === 'other' || info.kind === 'photo' || info.kind === 'story') {
      return { ok: false, href: '', form: 'unsupported', id: info.id || '', needsResolve: false };
    }
    const id = String(info.id || '');
    // روابط المشاركة/المختصرة: التوكن مش معرّف فيديو، فمينفعش نبني منه رابط
    if (info.note === 'short-link' || !/^\d{6,}$/.test(id)) {
      return { ok: true, href: '', form: 'short', id: id, needsResolve: true };
    }
    const href = info.kind === 'reel'
      ? 'https://www.facebook.com/reel/' + id
      : 'https://www.facebook.com/watch/?v=' + id;
    return { ok: true, href: href, form: info.kind, id: id, needsResolve: false };
  }

  /* v158: صيغ الرابط اللي بنجرّبها قبل ما نقول «مش متاح» —
     كل صيغة معاها سبب (why) بيتسجل في تقرير المحاولات ويظهر للمستخدم مختصرًا.
     الترتيب = الأفضل أولًا: reel، بعدها watch?v=، وبعدها نفس الرابط من غير باراميترات تتبع. */
  const FB_TRACK_PARAMS = ['fbclid', 'mibextid', 'rdid', 'share_url', '_rdr', 'ref', 'refsrc', 'sfnsn', 'acontext', 'eav', 'extid', 'paipv', 'hc_ref', 'notif_id', 'notif_t', '__tn__'];

  function fbStripTracking(raw) {
    try {
      const u = new URL(String(raw || ''));
      FB_TRACK_PARAMS.forEach((k) => u.searchParams.delete(k));
      return u.toString();
    } catch (e) { return ''; }
  }

  function fbHrefVariants(url) {
    const out = [];
    const push = (href, why) => { if (href && out.every((c) => c.href !== href)) out.push({ href: href, why: why }); };
    const info = normalizeUrl(url);
    if (!info || !info.ok || !info.isFacebook) return out;
    const id = String(info.id || '');
    if (/^\d{6,}$/.test(id)) {
      push('https://www.facebook.com/reel/' + id, 'reel');
      push('https://www.facebook.com/watch/?v=' + id, 'watch');
    }
    push(fbStripTracking(info.url), 'stripped');
    return out;
  }

  /* v170: ترتيب عشوائي ثابت — بنخلط بقيمة بذرة، فالترتيب بيبان عشوائي
     بس ما بيتغيرش مع كل رسم (التاجات ما تنطش قدام المستخدم). */
  function shuffleSeeded(list, seed) {
    const out = (list || []).slice();
    let s = (Number(seed) || 1) >>> 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = out[i];
      out[i] = out[j];
      out[j] = t;
    }
    return out;
  }

  function seedFromText(txt) {
    const s = String(txt || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h || 1;
  }

  /* v167: تشغيل مباشر — استخراج رابط MP4 من HTML صفحة الريل.
     فيسبوك بيحط روابط الفيديو الموقّعة جوه JSON الصفحة:
     "browser_native_hd_url" (HD) و"browser_native_sd_url" (SD)، وفي نسخ تانية
     "playable_url" / "hd_src" / "sd_src". بندوّر عليهم بالترتيب وبنفكّ الـJSON escape
     (\/ و \u0025 و \u0026) عشان الرابط يبقى صالح للـ<video>. */
  const FB_MEDIA_HD_KEYS = ['browser_native_hd_url', 'playable_url_hd', 'playable_url', 'hd_src'];
  const FB_MEDIA_SD_KEYS = ['browser_native_sd_url', 'playable_url_sd', 'sd_src'];

  function fbJsonField(html, key) {
    const src = String(html || '');
    const re = new RegExp('"' + key + '"\\s*:\\s*"([^"]{8,})"');
    const m = re.exec(src);
    if (!m) return '';
    const url = m[1]
      .replace(/\\u0025/gi, '%')
      .replace(/\\u0026/gi, '&')
      .replace(/\\u003d/gi, '=')
      .replace(/\\u003f/gi, '?')
      .replace(/\\\//g, '/');
    return /^https:\/\//i.test(url) ? url : '';
  }

  function fbMediaFromHtml(html) {
    const first = (keys) => {
      for (let i = 0; i < keys.length; i++) {
        const u = fbJsonField(html, keys[i]);
        if (u) return u;
      }
      return '';
    };
    const hd = first(FB_MEDIA_HD_KEYS);
    let sd = first(FB_MEDIA_SD_KEYS);
    if (sd && sd === hd) sd = '';
    return { ok: !!(hd || sd), hd: hd, sd: sd, src: hd || sd };
  }

  /* صلاحية رابط الفيديو: فيسبوك بيحط وقت الانتهاء (hex) في باراميتر oe.
     لو مش موجود، بنفترض ٤٥ دقيقة — أقصر من أي صلاحية معتادة، فمش بنستخدم رابط ميت. */
  function fbMediaExpiry(src, now) {
    const t = Number(now) || Date.now();
    const fallback = t + 45 * 60 * 1000;
    const m = /[?&]oe=([0-9a-fA-F]{8})(?:&|$)/.exec(String(src || ''));
    if (!m) return fallback;
    const at = parseInt(m[1], 16) * 1000;
    if (!at || at <= t) return t;
    return Math.min(at - 60 * 1000, t + 6 * 60 * 60 * 1000);
  }

  /* v164: هل نسيب الأسهم للعنصر اللي عليه التركيز بدل ما ننقّل بين الريلز؟
     فيديو/صوت شغال، أو أي عنصر جوه المسرح، أو مودال مفتوح = نسيبها له. */
  function navKeyBlocked(o) {
    const tag = String((o && o.tag) || '').toUpperCase();
    if (tag === 'VIDEO' || tag === 'AUDIO') return true;
    if (o && o.inStage) return true;
    return !!(o && o.modal);
  }

  /* v160: سطر واحد بيلخّص محاولات الرابط (صيغة → نتيجة) للعرض في «تفاصيل تقنية» */
  const FB_VERDICT_AR = { ok: 'شغال', no: 'مفيش فيديو', unknown: 'مش متأكد', aborted: 'اتلغت' };
  function fbTriesLine(tried) {
    return (tried || []).map(function (c) {
      const why = String((c && c.why) || '?');
      const v = FB_VERDICT_AR[c && c.verdict] || String((c && c.verdict) || '?');
      return why + ' → ' + v;
    }).join(' · ');
  }

  /** رابط مشغل فيسبوك الرسمي (plugins/video.php) */
  function embedUrl(entry, opts) {
    const o = opts || {};
    const info = normalizeUrl(entry && entry.url);
    if (!info.ok) return '';
    if (info.isYouTube) return ytEmbed(info.id, { autoplay: o.autoplay !== false, origin: o.origin });
    // إنستجرام وتيك توك عندهم embed عام (إكس لأ — بيحتاج widgets.js)
    if (info.isInstagram) return 'https://www.instagram.com/' + (info.kind === 'igreel' ? 'reel' : 'p') + '/' + info.id + '/embed/';
    if (info.isTikTok) return 'https://www.tiktok.com/embed/v2/' + info.id;
    if (info.isX) return '';
    if (!info.isFacebook) return '';
    const target = fbEmbedTarget(entry && entry.url);
    if (!target.ok) return '';
    const href = String(o.href || target.href || '');
    if (!href) return ''; // رابط مشاركة لسه ما اتحولش — من غير الرابط الأصلي المشغل بيقول «غير متوفر»
    const width = Math.round(Number(o.width) || 400);
    const height = Math.round(Number(o.height) || 700);
    const params = new URLSearchParams();
    params.set('href', href);
    params.set('show_text', 'false');
    params.set('width', String(width > 0 ? Math.max(220, width) : 400));
    params.set('height', String(height > 0 ? Math.max(220, height) : 700));
    params.set('autoplay', o.autoplay === false ? 'false' : 'true');
    params.set('lazy', 'false');
    return 'https://www.facebook.com/plugins/video.php?' + params.toString();
  }

  /* ===== v151: لقطات الشاشة — منطق نقي (مفاتيح، فلترة، تنقّل) ===== */
  function shotKey(entryId, id) { return String(entryId || '') + ':' + String(id || ''); }

  /** لقطات ريل واحد، الأحدث الأول */
  function shotsFor(rows, entryId) {
    return (rows || []).filter((r) => r && r.entryId === entryId).sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  }

  /** بحث في اللقطات بالاسم أو عنوان الريل */
  function searchShots(rows, q) {
    const list = (rows || []).slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
    const needle = normArabic(q);
    if (!needle) return list;
    return list.filter((r) => normArabic(r.name || '').includes(needle) || normArabic(r.entryTitle || '').includes(needle));
  }

  /** اللقطة اللي قبل واللي بعد — للتنقّل بالسهم جوه المستعرض */
  function shotNeighbors(rows, id) {
    const list = rows || [];
    const i = list.findIndex((r) => r && r.id === id);
    return { index: i, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
  }

  function isPortrait(entry) {
    const info = normalizeUrl(entry && entry.url);
    return info.kind === 'reel' || info.kind === 'share' || info.kind === 'story' || info.kind === 'shorts' || info.kind === 'igreel' || info.kind === 'ttvideo';
  }

  function sourceOf(entry) {
    return sourceKeyOf(entry);
  }

  /** مفتاح المصدر: facebook / youtube / instagram / tiktok / x / other */
  function sourceKeyOf(entry) {
    const info = normalizeUrl(entry && entry.url);
    if (info.isYouTube) return 'youtube';
    if (info.isFacebook) return 'facebook';
    if (info.isInstagram) return 'instagram';
    if (info.isTikTok) return 'tiktok';
    if (info.isX) return 'x';
    return 'other';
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

  /* v87: تاجات أب وابن — الفلتر بالأب بيشمل الأبناء */
  function tagParent(meta, tag) {
    const m = tagMetaFor(meta, tag);
    return m.parent ? String(m.parent) : '';
  }

  function tagDescendants(meta, tag, depth) {
    const key = tagKey(tag);
    const out = [];
    const walk = (parentKey, level) => {
      if (level > 6) return;
      Object.keys(meta || {}).forEach((k) => {
        const m = meta[k];
        if (!m || !m.parent) return;
        if (tagKey(m.parent) !== parentKey) return;
        out.push(k);
        walk(k, level + 1);
      });
    };
    walk(key, 0);
    return out;
  }

  /** يوسّع قايمة التاجات بكل الأبناء (يرجّع مفاتيح موحّدة) */
  function expandTags(tags, meta) {
    const set = new Set();
    (tags || []).forEach((t) => {
      set.add(tagKey(t));
      tagDescendants(meta, t).forEach((k) => set.add(k));
    });
    return Array.from(set);
  }

  function commentTexts(entry) {
    const list = (entry && entry.comments) || [];
    return list.map((c) => (c && c.text) || '').join(' ');
  }

  /** نص المقالة (عنوان + Markdown) — بيدخل في البحث من v84 */
  function articleText(entry) {
    const a = entry && entry.article;
    if (!a || typeof a !== 'object') return '';
    return [a.title, a.markdown].filter((x) => typeof x === 'string' && x).join(' ');
  }

  /** نص الموارد: العنوان والرابط والكود والملاحظة + أي نسخة محفوظة للقراءة */
  function resourcesText(entry) {
    const list = entry && Array.isArray(entry.resources) ? entry.resources : [];
    return list.map((r) => (r ? [r.title, r.url, r.domain, r.lang, r.code, r.note, r.snapshot && r.snapshot.text].filter((x) => typeof x === 'string' && x).join(' ') : '')).join(' ');
  }

  function entryBaseHaystack(entry) {
    return normArabic([entry.title, commentTexts(entry), entry.comment, entry.desc, entry.url, (entry.tags || []).join(' ')].join(' '));
  }

  function transcriptText(entry) {
    return entry && typeof entry.transcriptText === 'string' ? entry.transcriptText : '';
  }

  function entryHaystack(entry) {
    return normArabic([entryBaseHaystack(entry), articleText(entry), resourcesText(entry), transcriptText(entry)].join(' '));
  }

  /** فين اتلاقت الكلمة: '' يعني في العنوان/التعليق، أو article / resource */
  function matchSource(entry, query) {
    const q = normArabic(query || '');
    if (!q || !entry) return '';
    if (entryBaseHaystack(entry).indexOf(q) !== -1) return '';
    if (normArabic(articleText(entry)).indexOf(q) !== -1) return 'article';
    if (normArabic(resourcesText(entry)).indexOf(q) !== -1) return 'resource';
    if (normArabic(transcriptText(entry)).indexOf(q) !== -1) return 'transcript';
    return '';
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
    if (/^\/trash(\?|$)/.test(raw)) return { view: 'trash', id: '' };
    if (/^\/review(\?|$)/.test(raw)) return { view: 'review', id: '' };
    if (/^\/articles(\?|$)/.test(raw)) return { view: 'articles', id: '' };
    if (/^\/topics(\?|$)/.test(raw)) return { view: 'topics', id: '' };
    if (/^\/shots(\?|$)/.test(raw)) return { view: 'shots', id: '' };
    if (/^\/signin(\?|$)/.test(raw)) return { view: 'signin', id: '' };
    return { view: 'grid', id: '' };
  }

  /* v86: استخراج كل اللينكات من نص — مش أول واحد بس */
  const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'\u0600-\u06FF]+|(?:facebook\.com|fb\.watch|fb\.me|fb\.com|m\.facebook\.com|web\.facebook\.com|youtube\.com|youtu\.be|youtube-nocookie\.com)\/[^\s<>"'\u0600-\u06FF]*/gi;

  /** كل اللينكات في نص واحد، من غير تكرار، بنفس ترتيب ظهورها */
  function extractUrls(text) {
    const src = String(text == null ? '' : text);
    const found = src.match(URL_RE) || [];
    const out = [];
    const seen = new Set();
    found.forEach((raw) => {
      const clean = String(raw).replace(/[.,;:!?\u060C\u061B]+$/, '').replace(/\)+$/, '');
      const info = normalizeUrl(clean);
      if (!info.ok) return;
      const key = info.url;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ raw: clean, url: info.url, kind: info.kind, isFacebook: info.isFacebook, isYouTube: info.isYouTube });
    });
    return out;
  }

  /** سطور الإضافة المتعددة: كل لينك في النص بقى سطر لوحده — حتى لو كذا لينك في سطر واحد */
  function parseBulkLines(text) {
    const lines = String(text == null ? '' : text).split(/\r?\n/);
    const out = [];
    const seen = new Set();
    lines.forEach((line) => {
      const raw = line.trim();
      if (!raw) return;
      const found = extractUrls(raw);
      if (!found.length) {
        out.push({ raw: raw, url: '', ok: false, reason: 'no-link' });
        return;
      }
      found.forEach((hit) => {
        if (seen.has(hit.url)) return;
        seen.add(hit.url);
        out.push({ raw: hit.raw, url: hit.url, ok: true, reason: '' });
      });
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
    const out = { text: '', tags: [], fav: false, cover: '', after: '', before: '', sort: '', source: '', applied: false, archived: false, watched: '' };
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
        const v = val.toLowerCase();
        if (v === 'fav' || val === 'مفضلة') out.fav = true;
        else if (v === 'applied' || val === 'طبقت' || val === 'طبّقته') out.applied = true;
        else if (v === 'archived' || val === 'ارشيف' || val === 'أرشيف') out.archived = true;
        else if (v === 'watched' || val === 'شاف') out.watched = 'yes';
        else if (v === 'unwatched' || val === 'مش-شاف') out.watched = 'no';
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
        else if (v === 'instagram' || v === 'ig' || v === 'انستجرام' || v === 'إنستجرام') out.source = 'instagram';
        else if (v === 'tiktok' || v === 'tt' || v === 'تيكتوك' || v === 'تيك-توك') out.source = 'tiktok';
        else if (v === 'x' || v === 'twitter' || v === 'تويتر') out.source = 'x';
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
      if (o.applied && !e.applied) return false;
      if (o.archived === 'only') {
        if (!isAutoArchived(e, o.archiveDays, o.nowIso)) return false;
      } else if (Number(o.archiveDays) > 0 && isAutoArchived(e, o.archiveDays, o.nowIso)) return false;
      if (o.source) {
        const info = normalizeUrl(e.url);
        const src = sourceKeyOf(e);
        if (o.source === 'reels') {
          if (!(src === 'facebook' && (info.kind === 'reel' || info.kind === 'share'))) return false;
        } else if (src !== o.source) return false;
      }
      if (o.hasCover === true && !o.posterIds) { /* المعرفة من التطبيق */ }
      if (cover === 'yes' && o.posterIds && !o.posterIds.has(e.id)) return false;
      if (cover === 'no' && o.posterIds && o.posterIds.has(e.id)) return false;
      if (o.after && dateOf(e) < o.after) return false;
      if (o.before && dateOf(e) > o.before) return false;
      if (o.watched === 'yes' && !e.watched) return false;
      if (o.watched === 'no' && e.watched) return false;
      if (o.hasArticle && !(e.article && (e.article.markdown || e.article.html || e.article.stored))) return false;
      if (o.hasResources && !((e.resources || []).length)) return false;
      if (o.hasCode && !((e.resources || []).some((r) => r && r.kind === 'code'))) return false;
      if (o.noComment && (e.comments || []).length) return false;
      if (o.resourceDomain && !((e.resources || []).some((r) => r && String(r.domain || '').toLowerCase() === String(o.resourceDomain).toLowerCase()))) return false;
      if (tags.length) {
        const keys = (e.tags || []).map(tagKey);
        // لو الفلتر بأب، بنضيف أبناءه (v87)
        const wanted = o.tagMeta ? expandTags(o.tags || [], o.tagMeta) : tags;
        const hit = mode === 'and' ? wanted.every((t) => keys.indexOf(t) !== -1) : wanted.some((t) => keys.indexOf(t) !== -1);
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
      untagged: list.filter((e) => !(e.tags || []).length).length,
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

  /**
   * دمج اتحاد (union) بالـid بين الأرشيف المحلي والنسخة السحابية.
   * مفيش حذف من أي ناحية: المحلي اللي مش في السحابة بيفضل زي ما هو،
   * والسحابي اللي مش موجود محليًا بيتضاف. ولو الـid موجود في الاتنين،
   * الأحدث تعديلًا هو اللي بيفوز (والسحابة عند التعادل) من غير أي إعادة تسمية.
   * ولو السحابة فيها نفس الرابط بـid تاني، بنتخطاه عشان مفيش تكرار في الواجهة.
   */
  function mergeById(local, remote) {
    const list = (local || []).filter(Boolean).slice();
    const byId = new Map();
    const urls = new Set();
    list.forEach((e) => {
      if (e.id) byId.set(String(e.id), e);
      if (e.url) urls.add(e.url);
    });
    let added = 0;
    let updated = 0;
    let skipped = 0;
    (remote || []).forEach((raw) => {
      if (!raw) { skipped += 1; return; }
      const id = raw.id ? String(raw.id) : '';
      const cur = id ? byId.get(id) : null;
      if (cur) {
        const lt = Date.parse(cur.updatedAt || cur.createdAt || '') || 0;
        const rt = Date.parse(raw.updatedAt || raw.createdAt || '') || 0;
        if (rt > lt) {
          const merged = Object.assign({}, cur, raw);
          const idx = list.indexOf(cur);
          if (idx >= 0) list[idx] = merged;
          else list.push(merged);
          byId.set(id, merged);
          updated += 1;
        } else {
          skipped += 1;
        }
        return;
      }
      if (raw.url && urls.has(raw.url)) { skipped += 1; return; }
      list.push(raw);
      if (id) byId.set(id, raw);
      if (raw.url) urls.add(raw.url);
      added += 1;
    });
    return { entries: list, added: added, updated: updated, skipped: skipped };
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
    sortAdvanced(entries, 'new').forEach((e) => {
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
    return sortAdvanced(entries, 'new').map((e) => e.url).join('\n');
  }

  /* ===== v84: تخزين المقالات في IndexedDB ===== */
  /** عدد كلمات نص Markdown (من غير الأكواد والعناوين) */
  function countWords(md) {
    const t = String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`\-\[\]()!]/g, ' ');
    const words = t.split(/\s+/).filter((w) => w && /[\u0600-\u06FF\w]/.test(w));
    return words.length;
  }

  /** المقالة بشكلها القابل للتخزين، أو null لو مفيهاش محتوى */
  function articleRecord(entry) {
    const a = entry && entry.article;
    if (!a || typeof a !== 'object' || a.stored) return null;
    const md = typeof a.markdown === 'string' ? a.markdown : '';
    const html = typeof a.html === 'string' ? a.html : '';
    if (!md.trim() && !html.trim()) return null;
    return {
      markdown: md,
      html: html,
      title: typeof a.title === 'string' ? a.title : '',
      updatedAt: Number(a.updatedAt) || 0
    };
  }

  /** يفصل المقالات عن حالة الـlocalStorage: بيرجع {state, articles} */
  function splitArticles(src) {
    const s = src && typeof src === 'object' ? src : {};
    const entries = Array.isArray(s.entries) ? s.entries : [];
    const kept = [];
    const articles = [];
    entries.forEach((e) => {
      if (!e || typeof e !== 'object') return;
      const keepInline = !!(e.article && e.article.keepInline);
      const rec = keepInline ? null : articleRecord(e);
      const copy = Object.assign({}, e);
      if (rec) {
        articles.push({ id: e.id, article: rec });
        copy.article = { stored: true, updatedAt: rec.updatedAt, title: rec.title, words: countWords(rec.markdown) };
      } else if (!keepInline) {
        delete copy.article;
      }
      delete copy.transcriptText;
      kept.push(copy);
    });
    return { state: Object.assign({}, s, { entries: kept }), articles: articles };
  }

  /** يرجّع المقالات على الحالة من سجلات IDB */
  function attachArticles(state, list) {
    const byId = new Map();
    (list || []).forEach((r) => { if (r && r.id) byId.set(r.id, r.article); });
    ((state && state.entries) || []).forEach((e) => {
      if (!e) return;
      if (byId.has(e.id)) e.article = Object.assign({}, byId.get(e.id));
      else if (e.article && e.article.stored) e.article = Object.assign({ stored: true, missing: true }, e.article);
    });
    return state;
  }

  /* ===== v84: نسخة احتياطية شاملة ===== */
  const BACKUP_FORMAT = 5;

  function collFilter(list) {
    return (Array.isArray(list) ? list : []).filter((f) => f && f.id && f.name).map((f) => ({ id: String(f.id), name: String(f.name), createdAt: f.createdAt || '' }));
  }

  /** النسخة الكاملة: ريلز + تاجات + فولدرات + أقسام + إعدادات + سلة + مقالات */
  function buildBackup(state, extras) {
    const s = state || {};
    const ex = extras || {};
    const articles = {};
    const entries = [];
    (s.entries || []).forEach((e) => {
      if (!e || typeof e !== 'object') return;
      const copy = Object.assign({}, e);
      const rec = articleRecord(e);
      if (rec) {
        articles[e.id] = rec;
        copy.article = { stored: true, updatedAt: rec.updatedAt, title: rec.title, words: countWords(rec.markdown) };
      } else if (copy.article) {
        delete copy.article;
      }
      entries.push(copy);
    });
    Object.keys(ex.articles || {}).forEach((id) => {
      const a = ex.articles[id];
      if (a && (a.markdown || a.html)) articles[id] = a;
    });
    return {
      app: 'fb-reels-archive',
      format: BACKUP_FORMAT,
      exportedAt: new Date().toISOString(),
      entries: entries,
      tagMeta: s.tagMeta || {},
      folders: collFilter(s.folders),
      sections: collFilter(s.sections),
      prefs: s.prefs || {},
      meta: s.meta || {},
      trash: Array.isArray(s.trash) ? s.trash : [],
      tombstones: Array.isArray(s.tombstones) ? s.tombstones : [],
      articles: articles,
      posters: ex.posters || {}
    };
  }

  /** يقرا أي نسخة (قديمة أو جديدة) ويرجّع أجزاءها من غير ما يلمس الحالة */
  function readBackup(data) {
    if (!data) return { ok: false, reason: 'empty' };
    const src = Array.isArray(data) ? { entries: data } : data;
    if (!src || typeof src !== 'object' || !Array.isArray(src.entries)) return { ok: false, reason: 'no-entries' };
    const articles = {};
    if (src.articles && typeof src.articles === 'object') {
      Object.keys(src.articles).forEach((id) => {
        const a = src.articles[id];
        if (a && typeof a === 'object') articles[id] = { markdown: String(a.markdown || ''), html: String(a.html || ''), title: String(a.title || ''), updatedAt: Number(a.updatedAt) || 0 };
      });
    }
    src.entries.forEach((e) => {
      const rec = articleRecord(e);
      if (rec && e.id && !articles[e.id]) articles[e.id] = rec;
    });
    return {
      ok: true,
      format: Number(src.format) || 1,
      entries: src.entries.filter((e) => e && typeof e === 'object').map(migrateEntry),
      tagMeta: src.tagMeta && typeof src.tagMeta === 'object' ? src.tagMeta : {},
      folders: collFilter(src.folders),
      sections: collFilter(src.sections),
      prefs: src.prefs && typeof src.prefs === 'object' ? src.prefs : {},
      meta: src.meta && typeof src.meta === 'object' ? src.meta : {},
      trash: Array.isArray(src.trash) ? src.trash.filter((r) => r && r.entry && r.entry.id) : [],
      tombstones: Array.isArray(src.tombstones) ? src.tombstones.filter((t) => t && t.id) : [],
      articles: articles,
      posters: src.posters && typeof src.posters === 'object' ? src.posters : {}
    };
  }

  /* ===== v84: تذكير النسخة الاحتياطية ===== */
  const BACKUP_DUE_DAYS = 7;

  function backupStatus(meta, nowIso) {
    const m = meta || {};
    const now = nowIso ? Date.parse(nowIso) : Date.now();
    const last = m.lastBackupAt ? Date.parse(m.lastBackupAt) : 0;
    const days = last ? Math.floor((now - last) / 86400000) : null;
    const snooze = m.backupSnoozeUntil ? Date.parse(m.backupSnoozeUntil) : 0;
    return {
      lastBackupAt: m.lastBackupAt || '',
      days: days,
      due: !(snooze > now) && (!last || (now - last) >= BACKUP_DUE_DAYS * 86400000),
      snoozed: snooze > now,
      limitDays: BACKUP_DUE_DAYS
    };
  }

  /* ===== v84: سلة المحذوفات ===== */
  const TRASH_LIMIT = 200;
  const TRASH_DAYS = 30;

  function moveToTrash(state, id, nowIso) {
    if (!state || !Array.isArray(state.entries)) return null;
    const idx = state.entries.findIndex((e) => e && e.id === id);
    if (idx === -1) return null;
    const entry = state.entries.splice(idx, 1)[0];
    if (!Array.isArray(state.trash)) state.trash = [];
    state.trash.unshift({ entry: entry, deletedAt: nowIso || new Date().toISOString(), index: idx });
    state.trash = state.trash.slice(0, TRASH_LIMIT);
    return entry;
  }

  function restoreFromTrash(state, id) {
    if (!state) return null;
    if (!Array.isArray(state.trash)) return null;
    const i = state.trash.findIndex((r) => r && r.entry && r.entry.id === id);
    if (i === -1) return null;
    const rec = state.trash.splice(i, 1)[0];
    if (!Array.isArray(state.entries)) state.entries = [];
    if (state.entries.some((e) => e && e.id === rec.entry.id)) return null;
    const at = Math.max(0, Math.min(Number(rec.index) || 0, state.entries.length));
    state.entries.splice(at, 0, rec.entry);
    return rec.entry;
  }

  /** يشيل من السلة كل اللي عدّى المدة (افتراضي 30 يوم) ويرجّع المحذوف */
  function purgeTrash(state, days, nowIso) {
    if (!state || !Array.isArray(state.trash)) return [];
    const span = Number(days) > 0 ? Number(days) : TRASH_DAYS;
    const now = nowIso ? Date.parse(nowIso) : Date.now();
    const gone = [];
    state.trash = state.trash.filter((r) => {
      const at = r && r.deletedAt ? Date.parse(r.deletedAt) : now;
      if (now - at >= span * 86400000) { gone.push(r); return false; }
      return true;
    });
    return gone;
  }

  function trashCount(state) {
    return Array.isArray(state && state.trash) ? state.trash.length : 0;
  }

  /* ===== v84: تعديل بالجملة ===== */
  function bulkTag(entries, ids, tags, nowIso) {
    const want = parseTags(tags || []);
    if (!want.length) return 0;
    const set = new Set(ids || []);
    const at = nowIso || new Date().toISOString();
    let changed = 0;
    (entries || []).forEach((e) => {
      if (!e || !set.has(e.id)) return;
      const cur = Array.isArray(e.tags) ? e.tags.slice() : [];
      let added = 0;
      want.forEach((t) => {
        if (!cur.some((x) => tagKey(x) === tagKey(t))) { cur.push(t); added += 1; }
      });
      if (added) {
        e.tags = cur;
        e.updatedAt = at;
        changed += 1;
      }
    });
    return changed;
  }

  function bulkFav(entries, ids, fav, nowIso) {
    const set = new Set(ids || []);
    const at = nowIso || new Date().toISOString();
    let changed = 0;
    (entries || []).forEach((e) => {
      if (!e || !set.has(e.id)) return;
      const want = !!fav;
      if (!!e.fav !== want) {
        e.fav = want;
        e.updatedAt = at;
        changed += 1;
      }
    });
    return changed;
  }

  /* ===== v84: طابور المشاهدة ===== */
  function watchStats(entries) {
    const list = entries || [];
    const watched = list.filter((e) => e && e.watched).length;
    return { total: list.length, watched: watched, left: list.length - watched };
  }

  /** أول ريل لسه ما اتشافش (الأحدث الأول) */
  function nextUnwatched(entries) {
    const list = sortAdvanced((entries || []).filter((e) => e && !e.watched), 'new');
    return list.length ? list[0] : null;
  }

  /* ===== v84: تاجات مقترحة (محليًا، من غير إنترنت) ===== */
  const STOP_WORDS = ('the a an and or of to in on for with this that these those is are was were be been it its as at by from ' +
    'you your we our they their he she his her not no but if then than so very just more most about into over under can will ' +
    'would should could do does did have has had how what when where why who which also new video watch facebook reel reels shorts ' +
    'www http https com').split(/\s+/);

  const STOP_AR = ('في من على عن إلى الى مع هذا هذه ذلك التي الذي اللي كان كانت يكون ان أن إن لا ما هو هي انا أنت كل بعض حتى بين ' +
    'قبل بعد عند لكن او أو ثم قد لقد جدا جدًا كمان برضو زي ازاي إزاي ليه ليش ايه إيه ده دي كده من غير عشان علشان دة دا فيديو ' +
    'ريل ريلز شوف شاهد مشاهدة الرابط الفيديو صفحة').split(/\s+/);

  function suggestTags(entry, opts) {
    const o = opts || {};
    const max = Number(o.max) > 0 ? Number(o.max) : 5;
    const text = [entry && entry.title, entry && entry.desc, articleText(entry)].filter(Boolean).join(' ');
    if (!text.trim()) return [];
    const have = ((entry && entry.tags) || []).map(tagKey);
    const known = Array.isArray(o.known) ? o.known : [];
    const norm = normArabic(text);
    const out = [];
    const seen = new Set(have);
    const push = (t) => {
      const k = tagKey(t);
      if (!k || seen.has(k) || out.length >= max) return;
      seen.add(k);
      out.push(t);
    };
    known.forEach((t) => {
      const k = tagKey(t);
      if (k && k.length > 1 && norm.indexOf(k) !== -1) push(t);
    });
    const counts = new Map();
    const words = String(text).split(/[^\p{L}\p{N}_]+/u);
    words.forEach((raw) => {
      const w = raw.trim();
      if (w.length < 3 || w.length > 24) return;
      if (/^\d+$/.test(w)) return;
      const low = w.toLowerCase();
      if (STOP_WORDS.indexOf(low) !== -1) return;
      if (STOP_AR.indexOf(low) !== -1) return;
      const key = tagKey(w);
      if (!key || seen.has(key)) return;
      const cur = counts.get(key);
      if (cur) cur.n += 1;
      else counts.set(key, { w: w, n: 1 });
    });
    Array.from(counts.values())
      .sort((a, b) => (b.n - a.n) || (b.w.length - a.w.length))
      .forEach((row) => push(row.w));
    return out;
  }

  /* ===== v87: استيراد من ملفات (فيسبوك / Bookmarks) ===== */
  function stripTags(html) {
    return String(html == null ? '' : html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
  }

  function decodeEntitiesLite(str) {
    return String(str == null ? '' : str)
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&#x27;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');
  }

  /** كل <a href> في HTML مع نص اللينك */
  function parseAnchorLinks(html) {
    const out = [];
    const re = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
    const src = String(html == null ? '' : html);
    let m;
    while ((m = re.exec(src)) !== null) {
      const href = decodeEntitiesLite(m[1] !== undefined ? m[1] : m[2]);
      const title = decodeEntitiesLite(stripTags(m[3])).slice(0, 120);
      if (href) out.push({ url: href, title: title });
    }
    return out;
  }

  /** مرشحين للاستيراد من نص/HTML: كل اللينكات + عناوينها، مفلترين بالمصدر */
  function importCandidates(text, opts) {
    const o = opts || {};
    const sources = Array.isArray(o.sources) && o.sources.length ? o.sources : ['facebook', 'youtube'];
    const raw = String(text == null ? '' : text);
    const byUrl = new Map();
    const add = (url, title) => {
      const info = normalizeUrl(url);
      if (!info.ok) return;
      const src = info.isYouTube ? 'youtube' : info.isFacebook ? 'facebook' : 'other';
      if (sources.indexOf(src) === -1) return;
      const cleanTitle = String(title || '').trim();
      const cur = byUrl.get(info.url);
      if (!cur) byUrl.set(info.url, { url: info.url, title: cleanTitle, source: src });
      else if (!cur.title && cleanTitle) cur.title = cleanTitle;
    };
    parseAnchorLinks(raw).forEach((a) => add(a.url, a.title));
    extractUrls(stripTags(raw)).forEach((hit) => add(hit.url, ''));
    return { total: byUrl.size, list: Array.from(byUrl.values()) };
  }

  /** عنوان مفيد ولا عام (اسم الموقع بس) */
  function usefulImportTitle(title) {
    const t = String(title || '').trim();
    if (t.length < 3) return false;
    return !/^(facebook|فيسبوك|watch|video|reel|reels|يوتيوب|youtube|home|الرئيسية|شاهد)$/i.test(t);
  }

  /** jina بيرجّع غلاف نصي حوالين المحتوى — بنشيله قبل قراءة الترجمة */
  function stripJinaWrapper(text) {
    const src = String(text == null ? '' : text);
    const i = src.indexOf('Markdown Content:');
    if (i !== -1) return src.slice(i + 'Markdown Content:'.length).trim();
    if (/^\s*Title:/.test(src) && /URL Source:/.test(src)) {
      const j = src.indexOf('\n\n');
      return j === -1 ? '' : src.slice(j).trim();
    }
    return src;
  }

  /** النص ده ترجمة حقيقية ولا غلاف فاضي؟ */
  function looksLikeCaptions(raw) {
    const text = stripJinaWrapper(raw);
    if (!text) return false;
    const parsed = parseCaptionText(text);
    if (!parsed.text) return false;
    if (/^URL Source:|^Title:\s*$/m.test(parsed.text)) return false;
    return parsed.text.length >= 60 && parsed.cues >= 2;
  }

  /* ===== v88: تجميع الأرشيف في موضوعات (40) ===== */
  const CLUSTER_STOP = ('the and for with that this from have your you are was were will would could should about into over under ' +
    'during when what which who how why not but all any more most some such than then there their them they been being just like ' +
    'also very much many make made does did can may might must our out his her its one two three first phase development ' +
    'فيديو ريل ريلز شرح كلام حاجة تانية ازاي إزاي عن في من على مع هذا هذه اللي اللي بيقول ممكن عشان كمان بردو يعني كلها').split(/\s+/);

  /** موضوعات محلية من التاجات والدومينات وكلمات العنوان — من غير أي مفتاح */
  function clusterEntries(entries, opts) {
    const o = opts || {};
    const max = Number(o.max) > 0 ? Number(o.max) : 12;
    const list = (entries || []).filter((e) => e && e.id);
    const topics = new Map();
    const bump = (key, label, kind, id) => {
      const cur = topics.get(key);
      if (cur) { if (cur.ids.indexOf(id) === -1) cur.ids.push(id); return; }
      topics.set(key, { key: key, label: label, kind: kind, ids: [id] });
    };
    const termDf = new Map();
    list.forEach((e) => {
      const terms = new Set(tokenize(String(e.title || '')).filter((t) => t.length >= 3 && CLUSTER_STOP.indexOf(t) === -1));
      terms.forEach((t) => termDf.set(t, (termDf.get(t) || 0) + 1));
    });
    list.forEach((e) => {
      (e.tags || []).forEach((t) => {
        const label = String(t).trim();
        if (label) bump('tag:' + tagKey(label), label, 'tag', e.id);
      });
      const domains = new Set();
      (e.resources || []).forEach((r) => { if (r && r.domain) domains.add(String(r.domain).toLowerCase()); });
      domains.forEach((d) => bump('domain:' + d, d, 'domain', e.id));
      const terms = new Set(tokenize(String(e.title || '')).filter((t) => t.length >= 3 && CLUSTER_STOP.indexOf(t) === -1));
      terms.forEach((t) => { if ((termDf.get(t) || 0) >= 2) bump('term:' + t, t, 'term', e.id); });
    });
    const out = Array.from(topics.values()).filter((t) => t.ids.length >= 2);
    out.sort((a, b) => (b.ids.length - a.ids.length) || (a.kind === 'tag' ? -1 : 1));
    return out.slice(0, max);
  }

  /* ===== v88: مزامنة اتجاهين (38) ===== */
  const SYNC_VERSION = 1;

  function tombstoneSet(tombstones) {
    const map = new Map();
    (tombstones || []).forEach((t) => { if (t && t.id) map.set(t.id, String(t.at || '')); });
    return map;
  }

  /**
   * دمج محلي + بعيد: آخر تعديل بيكسب، والحذف (tombstone) بيكسب لو أحدث من التعديل.
   * local/remote: {entries, tombstones, tagMeta, folders, sections}
   */
  function mergeSync(local, remote, opts) {
    const o = opts || {};
    const l = local || {};
    const r = remote || {};
    const localEntries = new Map((l.entries || []).map((e) => [e.id, e]));
    const remoteEntries = new Map((r.entries || []).map((e) => [e.id, e]));
    const stones = new Map();
    tombstoneSet(l.tombstones).forEach((at, id) => stones.set(id, at));
    tombstoneSet(r.tombstones).forEach((at, id) => { if (!stones.has(id) || at > stones.get(id)) stones.set(id, at); });
    // تعديل جديد بيلغي علامة الحذف القديمة
    const newer = (a, b) => String(a || '') > String(b || '');
    localEntries.forEach((e, id) => {
      const at = stones.get(id);
      if (at && !newer(e.updatedAt || e.createdAt, at)) return;
      if (at) stones.delete(id);
    });
    remoteEntries.forEach((e, id) => {
      const at = stones.get(id);
      if (at && !newer(e.updatedAt || e.createdAt, at)) return;
      if (at) stones.delete(id);
    });

    const merged = new Map();
    const stats = { addedLocal: 0, updatedLocal: 0, deletedLocal: 0, remoteOnly: 0, keptLocal: 0, deletedRemote: 0 };
    const ids = new Set(Array.from(localEntries.keys()).concat(Array.from(remoteEntries.keys())));
    ids.forEach((id) => {
      if (stones.has(id)) {
        if (localEntries.has(id)) stats.deletedLocal += 1;
        if (remoteEntries.has(id)) stats.deletedRemote += 1;
        return;
      }
      const le = localEntries.get(id);
      const re = remoteEntries.get(id);
      if (le && re) {
        if (newer(re.updatedAt || re.createdAt, le.updatedAt || le.createdAt)) { merged.set(id, re); stats.updatedLocal += 1; }
        else { merged.set(id, le); stats.keptLocal += 1; }
      } else if (le) {
        merged.set(id, le);
        stats.remoteOnly += 1; // موجود محليًا بس → هيتدفع للسحابة
      } else if (re) {
        merged.set(id, re);
        stats.addedLocal += 1;
      }
    });
    return {
      entries: Array.from(merged.values()),
      tombstones: Array.from(stones.entries()).map(([id, at]) => ({ id: id, at: at })),
      stats: stats,
      changed: stats.addedLocal + stats.updatedLocal + stats.deletedLocal + stats.remoteOnly + stats.deletedRemote
    };
  }

  /* ===== v88: فهرس البحث الحقيقي (37) ===== */
  const INDEX_VERSION = 1;

  function tokenize(text) {
    const norm = normArabic(String(text == null ? '' : text));
    return norm.split(/[^\p{L}\p{N}]+/u)
      .filter((t) => t.length >= 2 && t.length <= 40)
      // «ال» التعريف بتتشال من الطرفين عشان البحث يلاقي «الكيكة» و«كيكة» (v88)
      .map((t) => (t.length > 3 && t.slice(0, 2) === 'ال' ? t.slice(2) : t));
  }

  /** كل النص اللي بيدخل الفهرس لريل واحد */
  function entryIndexText(entry) {
    if (!entry) return '';
    const parts = [
      entry.title || '',
      commentTexts(entry),
      entry.desc || '',
      articleText(entry),
      resourcesText(entry),
      transcriptText(entry),
      (entry.tags || []).join(' ')
    ];
    return parts.filter(Boolean).join(' \n ');
  }

  /** فهرس مقلوب: token → {id: عدد مرات} + df + طول كل مستند */
  function buildSearchIndex(entries) {
    const inv = Object.create(null);
    const df = Object.create(null);
    const docs = Object.create(null);
    const list = (entries || []).filter((e) => e && e.id);
    list.forEach((e) => {
      const text = entryIndexText(e);
      const tokens = tokenize(text);
      const tf = Object.create(null);
      tokens.forEach((t) => { tf[t] = (tf[t] || 0) + 1; });
      Object.keys(tf).forEach((t) => {
        if (!inv[t]) inv[t] = Object.create(null);
        inv[t][e.id] = tf[t];
        df[t] = (df[t] || 0) + 1;
      });
      docs[e.id] = {
        len: tokens.length,
        title: normArabic(String(e.title || '')),
        updatedAt: String(e.updatedAt || e.createdAt || '')
      };
    });
    return { v: INDEX_VERSION, at: new Date().toISOString(), count: list.length, inv: inv, df: df, docs: docs, raw: Object.create(null) };
  }

  function indexStamp(entries) {
    const list = entries || [];
    let newest = '';
    list.forEach((e) => {
      const u = String((e && (e.updatedAt || e.createdAt)) || '');
      if (u > newest) newest = u;
    });
    return list.length + '|' + newest;
  }

  function snippetFor(text, query, span) {
    const src = String(text || '').replace(/\s+/g, ' ').trim();
    const tokens = tokenize(query);
    if (!src || !tokens.length) return '';
    const words = src.split(' ');
    const normWords = words.map((w) => normArabic(w));
    let hit = -1;
    for (let i = 0; i < normWords.length; i += 1) {
      if (tokens.some((t) => normWords[i].indexOf(t) !== -1)) { hit = i; break; }
    }
    if (hit === -1) return '';
    const width = span || 18;
    const from = Math.max(0, hit - Math.floor(width / 3));
    const to = Math.min(words.length, from + width);
    return (from > 0 ? '…' : '') + words.slice(from, to).join(' ') + (to < words.length ? '…' : '');
  }

  /** بحث في الفهرس: ترتيب tf·idf + دفعة للعنوان + مقتطف */
  function searchIndex(index, query, opts) {
    const o = opts || {};
    const tokens = tokenize(query);
    if (!index || !tokens.length) return [];
    const total = Math.max(1, index.count || 1);
    const scores = new Map();
    tokens.forEach((t) => {
      const posting = index.inv[t];
      if (!posting) return;
      const idf = Math.log(1 + total / Math.max(1, index.df[t] || 1));
      Object.keys(posting).forEach((id) => {
        const tf = posting[id] || 1;
        const doc = index.docs[id] || {};
        const titleHit = doc.title && doc.title.indexOf(t) !== -1 ? 3 : 0;
        const boost = 1 + (tf / (tf + 1.2)) + titleHit;
        scores.set(id, (scores.get(id) || 0) + idf * boost);
      });
    });
    const out = [];
    scores.forEach((score, id) => out.push({ id: id, score: score }));
    out.sort((a, b) => b.score - a.score);
    if (o.raw) {
      out.forEach((row) => { row.snippet = snippetFor(o.raw[row.id] || '', query, o.span); });
    }
    return out.slice(0, o.limit || 500);
  }

  /* ===== v88: الترانكسكريبت (39) ===== */
  /** SRT / VTT / timedtext XML / json3 → نص عادي + إشارات وقت */
  /** تحويل ثواني لـmm:ss */
  function timeLabel(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(n / 60);
    const s = n % 60;
    return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
  }

  /** "00:01:02,500" أو "62.5" → ثواني */
  function parseTimeToken(tok) {
    const t = String(tok || '').trim().replace(',', '.');
    if (!t) return 0;
    if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
    const parts = t.split(':').map(Number);
    if (parts.some((n) => !Number.isFinite(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  }

  function parseCaptionText(raw) {
    const text = String(raw == null ? '' : raw);
    if (!text.trim()) return { text: '', cues: 0, cueList: [] };
    const out = [];
    const cueList = [];
    let cues = 0;
    const push = (line, sec) => {
      if (!line) return;
      out.push(line);
      cues += 1;
      cueList.push({ t: Math.max(0, Math.round(Number(sec) || 0)), text: line });
    };
    // XML (timedtext)
    if (/<transcript|<text\b/i.test(text)) {
      const re = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi;
      let m;
      while ((m = re.exec(text)) !== null) {
        const attrs = m[1] || '';
        const startM = attrs.match(/\bstart\s*=\s*"([^"]+)"/i);
        const line = decodeEntitiesLite(stripTags(m[2])).replace(/\s+/g, ' ').trim();
        push(line, startM ? parseTimeToken(startM[1]) : 0);
      }
      return { text: out.join(' ').replace(/\s+/g, ' ').trim(), cues: cues, cueList: cueList };
    }
    // json3
    if (/^\s*\{/.test(text)) {
      try {
        const j = JSON.parse(text);
        (j.events || []).forEach((ev) => {
          const line = (ev.segs || []).map((seg) => seg.utf8 || '').join('').replace(/\s+/g, ' ').trim();
          push(line, (Number(ev.tStartMs) || 0) / 1000);
        });
        return { text: out.join(' ').replace(/\s+/g, ' ').trim(), cues: cues, cueList: cueList };
      } catch (e) { /* نكمل كـSRT/VTT */ }
    }
    // SRT / VTT: بلوكات (رقم / وقت / نص)
    const blocks = text.split(/\r?\n\s*\r?\n/);
    blocks.forEach((block) => {
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return;
      let sec = 0;
      let body = [];
      let sawTime = false;
      lines.forEach((line) => {
        if (/^WEBVTT/i.test(line) || /^NOTE\b/i.test(line)) return;
        if (/-->/.test(line)) {
          sawTime = true;
          sec = parseTimeToken(line.split('-->')[0].trim());
          return;
        }
        if (/^\d+$/.test(line) && !body.length && !sawTime) return; // رقم الكيو
        body.push(line);
      });
      if (!body.length) return;
      const clean = body.map((l) => decodeEntitiesLite(stripTags(l)).replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ').trim();
      push(clean, sec);
    });
    return { text: out.join(' ').replace(/\s+/g, ' ').trim(), cues: cues, cueList: cueList };
  }

  /** اختيار أفضل مسار ترجمة: عربي الأول، وبعده إنجليزي */
  function pickCaptionTrack(tracks) {
    const list = Array.isArray(tracks) ? tracks : [];
    if (!list.length) return null;
    const score = (t) => {
      const lang = String((t && (t.languageCode || t.lang || t.code)) || '').toLowerCase();
      let s = 0;
      if (lang.indexOf('ar') === 0) s += 100;
      else if (lang.indexOf('en') === 0) s += 50;
      if (t && (t.kind === 'asr' || t.auto)) s -= 5;
      return s;
    };
    return list.slice().sort((a, b) => score(b) - score(a))[0];
  }

  /** بيطلع مسارات الترجمة من HTML صفحة يوتيوب */
  function extractCaptionTracks(html) {
    const src = String(html == null ? '' : html);
    const m = src.match(/"captionTracks":(\[[\s\S]*?\])\s*,\s*"/) || src.match(/"captionTracks":(\[[\s\S]*?\}\])/);
    if (!m) return [];
    try {
      const list = JSON.parse(m[1].replace(/\\u0026/g, '&').replace(/\\"/g, '"'));
      return Array.isArray(list) ? list.map((t) => ({
        url: t.baseUrl || t.url || '',
        lang: t.languageCode || t.lang || '',
        name: (t.name && (t.name.simpleText || t.name.runs && t.name.runs[0] && t.name.runs[0].text)) || '',
        auto: t.kind === 'asr'
      })).filter((t) => t.url) : [];
    } catch (e) {
      return [];
    }
  }

  /* ===== v87: حزمة Markdown لأدوات الملاحظات ===== */
  function slugify(str, fallback) {
    const t = String(str == null ? '' : str)
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    return t || (fallback || 'note');
  }

  /** كل ريل → ملف Markdown بـfront-matter + مقالته + موارده */
  function toObsidianBundle(entries, opts) {
    const o = opts || {};
    const used = new Set();
    const files = [];
    sortAdvanced(entries || [], 'new').forEach((e) => {
      if (!e || !e.url) return;
      const info = normalizeUrl(e.url);
      const src = info.isYouTube ? 'youtube' : info.isFacebook ? 'facebook' : 'other';
      const title = (e.title || deriveTitle(info)).replace(/\s+/g, ' ').trim();
      let base = slugify(title, 'reel-' + String(e.id || ''));
      let name = base;
      let n = 2;
      while (used.has(name)) { name = base + '-' + n; n += 1; }
      used.add(name);
      const tags = (e.tags || []).map((t) => String(t).replace(/[\\n,]/g, ' ').trim()).filter(Boolean);
      const lines = ['---'];
      lines.push('title: "' + title.replace(/"/g, '\\"') + '"');
      lines.push('url: "' + String(e.url).replace(/"/g, '\\"') + '"');
      lines.push('source: ' + src);
      if (e.createdAt) lines.push('saved: ' + String(e.createdAt).slice(0, 10));
      lines.push('tags: [' + tags.map((t) => '"' + t.replace(/"/g, '\\"') + '"').join(', ') + ']');
      if (e.fav) lines.push('favourite: true');
      if (e.watched) lines.push('watched: true');
      lines.push('---', '');
      (e.comments || []).forEach((c) => { if (c && c.text) lines.push('> ' + String(c.text).replace(/\\n/g, ' ') + ''); });
      if ((e.comments || []).length) lines.push('');
      const art = e.article && typeof e.article === 'object' ? e.article : null;
      if (art && (art.markdown || '').trim()) {
        lines.push(String(art.markdown).trim(), '');
      }
      const res = Array.isArray(e.resources) ? e.resources : [];
      if (res.length) {
        lines.push('## الموارد', '');
        res.forEach((r) => {
          if (!r) return;
          if (r.kind === 'code') {
            lines.push('### ' + (r.title || 'كود') + ' (' + (r.lang || 'code') + ')', '```' + (r.lang || ''), String(r.code || ''), '```', '');
          } else {
            lines.push('- [' + (r.title || r.domain || r.url) + '](' + r.url + ')');
          }
        });
        lines.push('');
      }
      files.push({ name: name + '.md', text: lines.join('\n') });
    });
    return files;
  }

  /* ===== v87: ZIP بسيط (store بدون ضغط) ===== */
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    const out = [];
    const s = String(str);
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }

  /** يبني ملف ZIP (store) من [{name, text}] ويرجّع Uint8Array */
  function zipStore(files) {
    const list = (files || []).map((f) => ({ name: String(f.name || 'file.txt'), data: utf8(f.text || '') }));
    const chunks = [];
    const central = [];
    let offset = 0;
    const u16 = (n) => [n & 0xFF, (n >> 8) & 0xFF];
    const u32 = (n) => [n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF, (n >>> 24) & 0xFF];
    const push = (arr) => { chunks.push(new Uint8Array(arr)); offset += arr.length; };

    list.forEach((f) => {
      const nameBytes = utf8(f.name);
      const crc = crc32(f.data);
      const local = [].concat(
        u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
        u32(crc), u32(f.data.length), u32(f.data.length), u16(nameBytes.length), u16(0)
      );
      const headerOffset = offset;
      push(local);
      push(nameBytes);
      push(f.data);
      central.push({ nameBytes: nameBytes, crc: crc, size: f.data.length, headerOffset: headerOffset });
    });

    const centralStart = offset;
    central.forEach((c) => {
      const row = [].concat(
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
        u32(c.crc), u32(c.size), u32(c.size), u16(c.nameBytes.length), u16(0), u16(0),
        u16(0), u16(0), u32(0), u32(c.headerOffset)
      );
      push(row);
      push(c.nameBytes);
    });
    const centralSize = offset - centralStart;
    push([].concat(u32(0x06054b50), u16(0), u16(0), u16(central.length), u16(central.length), u32(centralSize), u32(centralStart), u16(0)));

    const total = chunks.reduce((n, c) => n + c.length, 0);
    const out = new Uint8Array(total);
    let at = 0;
    chunks.forEach((c) => { out.set(c, at); at += c.length; });
    return out;
  }

  /* ===== v87: المراجعة الأسبوعية ===== */
  function daysAgoIso(days, nowIso) {
    const now = nowIso ? Date.parse(nowIso) : Date.now();
    return new Date(now - (Number(days) || 7) * 86400000).toISOString();
  }

  /** ريلز آخر ٧ أيام، ومعاها اللي لسه من غير تعليق (يعني من غير «ليه حفظته») */
  function reviewQueue(entries, opts) {
    const o = opts || {};
    const since = daysAgoIso(o.days || 7, o.nowIso);
    const list = (entries || []).filter((e) => e && e.url && String(e.createdAt || '') >= since);
    list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const missing = list.filter((e) => !(e.comments || []).some((c) => c && String(c.text || '').trim()));
    return { all: list, missing: missing, total: list.length, missingCount: missing.length };
  }

  /** ملخص آخر ٧ أيام للأرشيف كله */
  function weekDigest(entries, nowIso) {
    const since = daysAgoIso(7, nowIso);
    const list = (entries || []).filter((e) => e && String(e.createdAt || '') >= since);
    const tags = new Map();
    let words = 0;
    list.forEach((e) => {
      (e.tags || []).forEach((t) => tags.set(tagKey(t), (tags.get(tagKey(t)) || 0) + 1));
      if (e.article && typeof e.article.markdown === 'string') words += countWords(e.article.markdown);
    });
    const top = Array.from(tags.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => ({ key: k, count: n }));
    return { count: list.length, words: words, topTags: top, watched: list.filter((e) => e.watched).length };
  }

  /* ===== v87: تشفير النسخة السحابية (WebCrypto) ===== */
  const CRYPTO_ITER = 120000;

  function b64(bytes) {
    let out = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i += 1) out += String.fromCharCode(arr[i]);
    if (typeof btoa === 'function') return btoa(out);
    return Buffer.from(arr).toString('base64');
  }

  function unb64(str) {
    const raw = String(str || '');
    let bin = '';
    if (typeof atob === 'function') bin = atob(raw);
    else bin = Buffer.from(raw, 'base64').toString('binary');
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  function cryptoApi() {
    const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
    return c && c.subtle ? c : null;
  }

  async function deriveKey(passphrase, salt, usage) {
    const c = cryptoApi();
    if (!c) throw new Error('مفيش WebCrypto في المتصفح ده');
    const base = await c.subtle.importKey('raw', utf8(String(passphrase)), 'PBKDF2', false, ['deriveKey']);
    return await c.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: CRYPTO_ITER, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      [usage]
    );
  }

  /** يشفر نص JSON بكلمة سر → مظروف جاهز للرفع */
  async function encryptJson(text, passphrase) {
    const c = cryptoApi();
    if (!c) throw new Error('مفيش WebCrypto');
    if (!String(passphrase || '').length) throw new Error('محتاج كلمة سر');
    const salt = c.getRandomValues(new Uint8Array(16));
    const iv = c.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt, 'encrypt');
    const data = await c.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, utf8(text));
    return {
      app: 'fb-reels-archive',
      encrypted: true,
      v: 1,
      iter: CRYPTO_ITER,
      salt: b64(salt),
      iv: b64(iv),
      data: b64(data)
    };
  }

  /** يفك المظروف المشفر ويرجّع النص */
  async function decryptJson(envelope, passphrase) {
    const c = cryptoApi();
    if (!c) throw new Error('مفيش WebCrypto');
    if (!envelope || !envelope.encrypted) throw new Error('الملف مش مشفر');
    const salt = unb64(envelope.salt);
    const iv = unb64(envelope.iv);
    const key = await deriveKey(passphrase, salt, 'decrypt');
    let plain;
    try {
      plain = await c.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, unb64(envelope.data));
    } catch (e) {
      throw new Error('كلمة السر غلط');
    }
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(plain);
    return Buffer.from(new Uint8Array(plain)).toString('utf8');
  }

  /* ===== v102: مفتاح مزامنة ثابت (بنخزّن المفتاح المشتق مش كلمة السر) ===== */
  function hasCrypto() {
    return !!cryptoApi();
  }

  /** يشتق مفتاح AES من كلمة سر + ملح ثابت، ويرجّع المفتاح الخام base64 */
  async function deriveRawKeyB64(passphrase, saltB64) {
    const c = cryptoApi();
    if (!c) throw new Error('no-crypto');
    if (!String(passphrase || '').length) throw new Error('no-pass');
    const salt = saltB64 ? unb64(saltB64) : c.getRandomValues(new Uint8Array(16));
    const base = await c.subtle.importKey('raw', utf8(String(passphrase)), 'PBKDF2', false, ['deriveBits']);
    const bits = await c.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: CRYPTO_ITER, hash: 'SHA-256' }, base, 256);
    return { keyB64: b64(new Uint8Array(bits)), salt: b64(salt) };
  }

  /** بصمة كلمة السر للتحقق بس (مختلفة عن مفتاح التشفير، ومش بتدخل أي حمولة) */
  async function passVerifierB64(passphrase, saltB64) {
    const c = cryptoApi();
    if (!c) throw new Error('no-crypto');
    if (!String(passphrase || '').length) throw new Error('no-pass');
    const salt = saltB64 ? unb64(saltB64) : c.getRandomValues(new Uint8Array(16));
    const base = await c.subtle.importKey('raw', utf8('verify:' + String(passphrase)), 'PBKDF2', false, ['deriveBits']);
    const bits = await c.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: CRYPTO_ITER, hash: 'SHA-256' }, base, 256);
    return { verifier: b64(new Uint8Array(bits)), salt: b64(salt) };
  }

  async function encryptWithKeyB64(text, keyB64, saltB64) {
    const c = cryptoApi();
    if (!c) throw new Error('no-crypto');
    if (!keyB64) throw new Error('no-key');
    const iv = c.getRandomValues(new Uint8Array(12));
    const key = await c.subtle.importKey('raw', unb64(keyB64), { name: 'AES-GCM' }, false, ['encrypt']);
    const data = await c.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, utf8(String(text)));
    return { app: 'fb-reels-archive', encrypted: true, v: 2, alg: 'AES-GCM', iter: CRYPTO_ITER, salt: saltB64 || '', iv: b64(iv), data: b64(data) };
  }

  async function decryptWithKeyB64(envelope, keyB64) {
    const c = cryptoApi();
    if (!c) throw new Error('no-crypto');
    if (!envelope || envelope.encrypted !== true || !envelope.data) throw new Error('bad-envelope');
    if (!keyB64) throw new Error('no-key');
    const key = await c.subtle.importKey('raw', unb64(keyB64), { name: 'AES-GCM' }, false, ['decrypt']);
    let plain;
    try {
      plain = await c.subtle.decrypt({ name: 'AES-GCM', iv: unb64(envelope.iv) }, key, unb64(envelope.data));
    } catch (e) {
      throw new Error('wrong-key');
    }
    return typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(plain) : Buffer.from(new Uint8Array(plain)).toString('utf8');
  }

  function isEncryptedEnvelope(obj) {
    return !!(obj && typeof obj === 'object' && obj.encrypted === true && typeof obj.data === 'string');
  }

  /* ===== v86: نسخ محلية دوّارة ===== */
  const AUTO_SNAPSHOT_KEEP = 5;
  const AUTO_SNAPSHOT_HOURS = 24;

  function snapshotDue(meta, nowIso, hours) {
    const m = meta || {};
    const now = nowIso ? Date.parse(nowIso) : Date.now();
    const last = m.lastAutoSnapshotAt ? Date.parse(m.lastAutoSnapshotAt) : 0;
    const gap = (Number(hours) > 0 ? Number(hours) : AUTO_SNAPSHOT_HOURS) * 3600000;
    return { due: !last || (now - last) >= gap, lastAt: m.lastAutoSnapshotAt || '' };
  }

  /** آخر keep نسخ بس (الأحدث الأول) */
  function trimSnapshots(list, keep) {
    const k = Number(keep) > 0 ? Number(keep) : AUTO_SNAPSHOT_KEEP;
    return (list || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, k);
  }

  /* ===== v86: فحص السلامة ===== */
  function integrityReport(state, facts) {
    const f = facts || {};
    const entries = (state && state.entries) || [];
    const trash = (state && state.trash) || [];
    const articleIds = new Set(f.articleIds || []);
    const posterIds = new Set(f.posterIds || []);
    const live = new Set();
    const trashIds = new Set();
    trash.forEach((r) => { if (r && r.entry && r.entry.id) trashIds.add(r.entry.id); });
    const dupes = [];
    const noUrl = [];
    const missingArticles = [];
    entries.forEach((e) => {
      if (!e || !e.id) return;
      if (live.has(e.id)) dupes.push(e.id);
      live.add(e.id);
      if (!e.url) noUrl.push(e.id);
      if (e.article && e.article.stored && !e.article.missing && !articleIds.has(e.id)) missingArticles.push(e.id);
    });
    const known = new Set(Array.from(live).concat(Array.from(trashIds)));
    const orphanArticles = Array.from(articleIds).filter((id) => !known.has(id));
    const orphanPosters = Array.from(posterIds).filter((id) => !known.has(id));
    return {
      entries: entries.length,
      trash: trashIds.size,
      dupes: dupes,
      noUrl: noUrl,
      missingArticles: missingArticles,
      orphanArticles: orphanArticles,
      orphanPosters: orphanPosters,
      clean: !dupes.length && !noUrl.length && !missingArticles.length && !orphanArticles.length && !orphanPosters.length
    };
  }

  /* ===== v84: تصدير مجموعة مختارة ===== */
  function selectionBundle(state, ids, extras) {
    const s = state || {};
    const set = new Set(ids || []);
    const picked = (s.entries || []).filter((e) => e && set.has(e.id));
    const articles = {};
    const entries = picked.map((e) => {
      const copy = Object.assign({}, e);
      const rec = articleRecord(e);
      if (rec) {
        articles[e.id] = rec;
        copy.article = { stored: true, updatedAt: rec.updatedAt, title: rec.title, words: countWords(rec.markdown) };
      } else if (copy.article) {
        delete copy.article;
      }
      return copy;
    });
    const posters = {};
    const src = (extras && extras.posters) || {};
    Object.keys(src).forEach((id) => { if (set.has(id)) posters[id] = src[id]; });
    return {
      app: 'fb-reels-archive',
      kind: 'selection',
      format: BACKUP_FORMAT,
      exportedAt: new Date().toISOString(),
      count: entries.length,
      entries: entries,
      articles: articles,
      posters: posters,
      tagMeta: s.tagMeta || {},
      folders: collFilter(s.folders).filter((f) => picked.some((e) => e.folderId === f.id)),
      sections: collFilter(s.sections).filter((f) => picked.some((e) => e.sectionId === f.id))
    };
  }

  /* ===== v95: أدوات الإصدار والمساحة وسجل الأخطاء والمشاركة ===== */
  function formatBytes(n) {
    const v = Math.max(0, Number(n) || 0);
    if (v < 1024) return Math.round(v) + ' B';
    const kb = v / 1024;
    if (kb < 1024) return (kb < 10 ? kb.toFixed(1) : String(Math.round(kb))) + ' KB';
    const mb = kb / 1024;
    if (mb < 1024) return (mb < 10 ? mb.toFixed(1) : String(Math.round(mb))) + ' MB';
    return (mb / 1024).toFixed(1) + ' GB';
  }

  /** نسبة المستخدم من المساحة، مقصوصة بين 0 و100 */
  function storagePercent(usage, quota) {
    const q = Number(quota) || 0;
    const u = Number(usage) || 0;
    if (q <= 0) return 0;
    const pct = (u / q) * 100;
    if (!Number.isFinite(pct) || pct <= 0) return 0;
    return Math.min(100, Math.round(pct * 10) / 10);
  }

  /** سجل أخطاء صغير: الأحدث الأول، سقف، ونفس الخطأ المتكرر بيتجمّع بعدّاد */
  function pushErrorLog(list, item, max) {
    const cap = Number.isFinite(max) && max > 0 ? Math.floor(max) : 20;
    const rows = (Array.isArray(list) ? list : []).filter((r) => r && r.msg).slice(0, cap);
    if (!item || !item.msg) return rows;
    const sig = String(item.kind || '') + '|' + String(item.msg).slice(0, 200);
    const prev = rows[0];
    if (prev && (String(prev.kind || '') + '|' + String(prev.msg).slice(0, 200)) === sig) {
      const merged = Object.assign({}, prev, { at: item.at || prev.at, count: (prev.count || 1) + 1 });
      return [merged].concat(rows.slice(1)).slice(0, cap);
    }
    return [Object.assign({ count: 1 }, item)].concat(rows).slice(0, cap);
  }

  /** بارامترات Share Target: بناخد الرابط من url أو من أول رابط جوه text */
  function shareTargetParams(search) {
    const out = { ok: false, url: '', title: '', text: '', kind: 'none' };
    const q = String(search == null ? '' : search).replace(/^\?/, '').trim();
    if (!q) return out;
    let params = null;
    try { params = new URLSearchParams(q); } catch (e) { return out; }
    const text = String(params.get('text') || '').trim();
    const title = String(params.get('title') || '').trim();
    let raw = String(params.get('url') || '').trim();
    if (!raw && text) {
      const found = extractUrls(text);
      raw = found.length ? String(found[0].url || '') : '';
    }
    if (!raw) return out;
    const info = normalizeUrl(raw);
    if (!info.ok) return out;
    return { ok: true, url: info.url, title: title, text: text, kind: info.kind || 'link' };
  }

  /* ===== v96: تكرار، أرشيف قديم، ملخص أسبوعي، دمج تاجات ===== */
  /** مفتاح موحّد للرابط: المصدر + المعرف، أو الرابط من غير بارامترات */
  function dupeKey(url) {
    const info = normalizeUrl(url);
    if (!info.ok) return '';
    const src = info.source || 'other';
    if (info.id) return src + ':' + String(info.id);
    return 'url:' + String(info.url || '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
  }

  function findDupe(entries, url) {
    const key = dupeKey(url);
    if (!key) return null;
    return (entries || []).find((e) => e && dupeKey(e.url) === key) || null;
  }

  /** عنوان مطابق حرفيًا (بعد تطبيع الحروف) لريل تاني */
  function findSimilar(entries, opts) {
    const o = opts || {};
    const title = normArabic(String(o.title || ''));
    if (title.length < 6) return null;
    return (entries || []).find((e) => e && e.id !== o.skipId && normArabic(String(e.title || '')) === title) || null;
  }

  function archiveCutoff(days, nowIso) {
    const d = Number(days) || 0;
    if (d <= 0) return '';
    const now = nowIso ? new Date(nowIso) : new Date();
    const base = Number.isNaN(now.getTime()) ? new Date() : now;
    return new Date(base.getTime() - d * 86400000).toISOString();
  }

  /** الريل المشاهد اللي عدّى عليه المدة بيتحوّل تلقائي للأرشيف القديم (إلا لو متثبت) */
  function isAutoArchived(entry, days, nowIso) {
    const cut = archiveCutoff(days, nowIso);
    if (!cut || !entry || !entry.watched || entry.keepActive) return false;
    return String(entry.createdAt || '') < cut;
  }

  function archivedCount(entries, days, nowIso) {
    return (entries || []).filter((e) => isAutoArchived(e, days, nowIso)).length;
  }

  /** ملخص أسبوعي كنص جاهز للنسخ أو المشاركة */
  function digestText(entries, opts) {
    const o = opts || {};
    const nowIso = o.nowIso || new Date().toISOString();
    const days = Number(o.days) || 7;
    const since = daysAgoIso(days, nowIso);
    const list = (entries || []).filter((e) => e && String(e.createdAt || '') >= since);
    const lines = [];
    lines.push('أرشيف ريلز — ملخص آخر ' + days + ' أيام');
    lines.push(list.length + ' ريل · ' + list.filter((e) => e.watched).length + ' اتشاف · ' + list.filter((e) => e.applied).length + ' اتطبّق');
    const tags = new Map();
    list.forEach((e) => (e.tags || []).forEach((t) => tags.set(t, (tags.get(t) || 0) + 1)));
    const top = Array.from(tags.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (top.length) lines.push('أكتر تاجات: ' + top.map(([t, n]) => t + ' (' + n + ')').join(' · '));
    lines.push('');
    list.slice(0, 20).forEach((e, i) => {
      const note = (e.comments || []).map((c) => (c && c.text) || '').filter(Boolean).slice(0, 1).join(' ');
      lines.push(i + 1 + ') ' + (e.title || 'ريل') + (note ? ' — ' + note.slice(0, 120) : ''));
      if (e.url) lines.push('   ' + e.url);
    });
    if (list.length > 20) lines.push('… و' + (list.length - 20) + ' كمان في الأرشيف');
    return lines.join('\n');
  }

  /** دمج تاج في تاج: بيتنقل على الريلز، ولون الهدف بيتوارث لو مالوش لون */
  function mergeTag(state, from, to) {
    const src = String(from || '').trim();
    const dst = String(to || '').trim();
    if (!state || !src || !dst || tagKey(src) === tagKey(dst)) return { moved: 0, entries: 0 };
    let moved = 0;
    let touched = 0;
    (state.entries || []).forEach((e) => {
      const tags = Array.isArray(e && e.tags) ? e.tags : [];
      let hit = false;
      const next = [];
      tags.forEach((t) => {
        if (tagKey(t) === tagKey(src)) {
          hit = true;
          moved += 1;
          if (next.every((x) => tagKey(x) !== tagKey(dst))) next.push(dst);
        } else if (next.every((x) => tagKey(x) !== tagKey(t))) next.push(t);
      });
      if (hit) { e.tags = next; touched += 1; }
    });
    if (state.tagMeta && typeof state.tagMeta === 'object') {
      const fromMeta = state.tagMeta[tagKey(src)];
      const toMeta = state.tagMeta[tagKey(dst)];
      if (fromMeta && !toMeta) state.tagMeta[tagKey(dst)] = Object.assign({}, fromMeta);
      delete state.tagMeta[tagKey(src)];
      Object.keys(state.tagMeta).forEach((k) => {
        const m = state.tagMeta[k];
        if (m && typeof m === 'object' && m.parent && tagKey(m.parent) === tagKey(src)) m.parent = dst;
      });
    }
    return { moved: moved, entries: touched };
  }

  /* ===== v97: قراءة (فهرس، تظليل)، ترانكسكريبت بأوقات، «في مثل هذا اليوم»، رف الشهور ===== */
  /** عناوين Markdown بعمقها + معرّف للربط */
  function headingsOf(markdown) {
    const out = [];
    const seen = new Map();
    String(markdown || '').split(/\r?\n/).forEach((line) => {
      const m = line.match(/^(#{1,4})\s+(.+?)\s*$/);
      if (!m) return;
      const text = m[2].replace(/[*_`]/g, '').trim();
      if (!text) return;
      let id = slugify(text) || 'h' + out.length;
      const n = seen.get(id) || 0;
      seen.set(id, n + 1);
      if (n) id = id + '-' + (n + 1);
      out.push({ level: m[1].length, text: text, id: id });
    });
    return out;
  }

  /** تظليل: نص واحد مكرر مايتسجلش مرتين، وسقف ٦٠ */
  function addHighlight(list, text, at, max) {
    const cap = Number.isFinite(max) && max > 0 ? Math.floor(max) : 60;
    const rows = (Array.isArray(list) ? list : []).filter((h) => h && h.text);
    const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (clean.length < 3) return rows;
    if (rows.some((h) => h.text === clean)) return rows;
    return [{ text: clean, at: at || new Date().toISOString() }].concat(rows).slice(0, cap);
  }

  function removeHighlight(list, text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return (Array.isArray(list) ? list : []).filter((h) => h && h.text && h.text !== clean);
  }

  /** ريلز نفس اليوم والشهر من سنين فاتت */
  function onThisDay(entries, nowIso) {
    const now = nowIso ? new Date(nowIso) : new Date();
    const base = Number.isNaN(now.getTime()) ? new Date() : now;
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    const year = base.getFullYear();
    return (entries || []).filter((e) => {
      const d = String((e && e.createdAt) || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
      if (d.slice(5) !== mm + '-' + dd) return false;
      return Number(d.slice(0, 4)) < year;
    });
  }

  /** رف الشهور: كل شهر وعدّاد الريلز فيه، الأحدث الأول */
  function monthBuckets(entries) {
    const map = new Map();
    (entries || []).forEach((e) => {
      const d = String((e && e.createdAt) || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(d)) return;
      map.set(d, (map.get(d) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([key, count]) => ({ key: key, count: count }));
  }

  /** حدود الشهر عشان فلتر after/before */
  function monthRange(key) {
    const m = String(key || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return { after: '', before: '' };
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return { after: m[1] + '-' + m[2] + '-01', before: m[1] + '-' + m[2] + '-' + String(last).padStart(2, '0') };
  }

  return {
    normalizeUrl,
    formatBytes,
    storagePercent,
    pushErrorLog,
    shareTargetParams,
    socialInfo,
    sourceKeyOf,
    dupeKey,
    findDupe,
    findSimilar,
    archiveCutoff,
    isAutoArchived,
    archivedCount,
    digestText,
    mergeTag,
    deriveTitle,
    embedUrl,
    fbEmbedTarget,
    fbTriesLine,
    navKeyBlocked,
    fbHrefVariants,
    shuffleSeeded,
    seedFromText,
    fbMediaFromHtml,
    fbMediaExpiry,
    fbStripTracking,
    shotKey,
    shotsFor,
    searchShots,
    shotNeighbors,
    ytThumb,
    sourceOf,
    isPortrait,
    cleanFbTitle,
    parseMetaTags,
    parseTags,
    tagKey,
    parseSearch,
    filterAdvanced,
    sortAdvanced,
    paginate,
    pageRange,
    highlight,
    tagCounts,
    TAG_PALETTE,
    autoTagColor,
    tagColor,
    tagMetaFor,
    tagParent,
    tagDescendants,
    expandTags,
    tagList,
    withTagMeta,
    renameTag,
    deleteTag,
    statsFor,
    makeEntry,
    mergeEntries,
    mergeById,
    migrateEntry,
    migrateState,
    addComment,
    removeComment,
    avatarFor,
    relativeTime,
    parseRoute,
    parseBulkLines,
    extractUrls,
    stripTags,
    parseAnchorLinks,
    importCandidates,
    usefulImportTitle,
    slugify,
    toObsidianBundle,
    tokenize,
    stripJinaWrapper,
    looksLikeCaptions,
    clusterEntries,
    mergeSync,
    SYNC_VERSION,
    entryIndexText,
    buildSearchIndex,
    indexStamp,
    searchIndex,
    snippetFor,
    parseCaptionText,
    parseTimeToken,
    timeLabel,
    headingsOf,
    addHighlight,
    removeHighlight,
    onThisDay,
    monthBuckets,
    monthRange,
    pickCaptionTrack,
    extractCaptionTracks,
    zipStore,
    crc32,
    stepId,
    formatDate,
    setLocale,
    toMarkdown,
    toLinkList,
    normArabic,
    uid,
    articleText,
    resourcesText,
    matchSource,
    transcriptText,
    countWords,
    articleRecord,
    splitArticles,
    attachArticles,
    BACKUP_FORMAT,
    buildBackup,
    readBackup,
    BACKUP_DUE_DAYS,
    backupStatus,
    TRASH_LIMIT,
    TRASH_DAYS,
    moveToTrash,
    restoreFromTrash,
    purgeTrash,
    trashCount,
    bulkTag,
    bulkFav,
    watchStats,
    nextUnwatched,
    suggestTags,
    selectionBundle,
    AUTO_SNAPSHOT_KEEP,
    AUTO_SNAPSHOT_HOURS,
    snapshotDue,
    trimSnapshots,
    integrityReport,
    daysAgoIso,
    reviewQueue,
    weekDigest,
    encryptJson,
    decryptJson,
    hasCrypto,
    deriveRawKeyB64,
    passVerifierB64,
    encryptWithKeyB64,
    decryptWithKeyB64,
    isEncryptedEnvelope
  };
});
