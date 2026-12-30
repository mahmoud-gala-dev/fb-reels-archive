/* مساعد الأرشيف على Cloudflare Worker — نفس عقد /health و /resolve
   Secrets المطلوبة: FB_COOKIES (كوكيز فيسبوك Netscape أو "k=v; k2=v2")
                      SUPABASE_SERVICE_KEY
   Vars: SUPABASE_URL, SUPABASE_BUCKET, HELPER_TOKEN */
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function cors(extra) {
  return Object.assign({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'x-helper-token, content-type',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Cache-Control': 'no-store'
  }, extra || {});
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: cors({ 'Content-Type': 'application/json; charset=utf-8' }) });
}
function cookieHeader(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.indexOf('\t') === -1) return s; // أصلاً "k=v; k2=v2"
  return s.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => {
    const p = l.split('\t');
    return p.length >= 7 ? p[5] + '=' + p[6] : '';
  }).filter(Boolean).join('; ');
}
function unesc(v) {
  return String(v || '').replace(/\\u0025/g, '%').replace(/\\\//g, '/').replace(/\\u0026/g, '&').replace(/\\u003D/g, '=');
}
function mediaFromHtml(html) {
  const grab = (re) => { const m = html.match(re); return m ? unesc(m[1]) : ''; };
  const hd = grab(/"playable_url_quality_hd":"([^"]+)"/) || grab(/"browser_native_hd_url":"([^"]+)"/) || grab(/"playable_url":"([^"]+)"/);
  const sd = grab(/"browser_native_sd_url":"([^"]+)"/);
  const poster = grab(/"preferred_thumbnail":\{[^}]*"uri":"([^"]+)"/) || grab(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);
  return { src: hd || sd, hd, sd, poster };
}
function explain(text) {
  const t = String(text || '');
  if (/login|log in|sign in|checkpoint/i.test(t)) return 'login-required';
  if (/private/i.test(t)) return 'private';
  if (/country|region|geo/i.test(t)) return 'region';
  if (/not available|unavailable|removed|deleted/i.test(t)) return 'unavailable';
  return 'failed';
}
async function canonical(target, cookie) {
  if (!/facebook\.com\/share\/|fb\.watch/i.test(target)) return target;
  try {
    const r = await fetch(target, { redirect: 'follow', headers: Object.assign({ 'user-agent': UA }, cookie ? { cookie } : {}) });
    const html = await r.text();
    const m = /"canonical":"(https:[^"]+)"/.exec(html) || /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/.exec(html);
    if (m) return unesc(m[1]);
  } catch (e) { /* تجاهل */ }
  return target;
}

export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    if (u.pathname === '/health') {
      return json({ ok: true, version: '1.0', runtime: 'cloudflare-worker', cookies: !!env.FB_COOKIES, storage: !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_KEY) });
    }
    if (u.pathname === '/') return json({ ok: true, name: 'fb-helper-worker', endpoints: ['/health', '/resolve?url=&id='] });

    const token = request.headers.get('x-helper-token') || u.searchParams.get('token') || '';
    if (env.HELPER_TOKEN && token !== env.HELPER_TOKEN) return json({ ok: false, reason: 'bad-token' }, 401);
    if (u.pathname !== '/resolve') return json({ ok: false, reason: 'unknown-path' }, 404);

    const target0 = u.searchParams.get('url');
    const id = (u.searchParams.get('id') || 'reel').replace(/[^\w.-]/g, '_');
    if (!target0) return json({ ok: false, reason: 'no-url' }, 400);
    if (!env.FB_COOKIES) return json({ ok: false, reason: 'no-cookies' });
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) return json({ ok: false, reason: 'no-storage' });

    const cookie = cookieHeader(env.FB_COOKIES);
    const target = await canonical(target0, cookie);
    let page;
    try {
      page = await fetch(target, { redirect: 'follow', headers: { 'user-agent': UA, cookie, accept: 'text/html,application/xhtml+xml' } });
    } catch (e) { return json({ ok: false, reason: 'netfail' }); }
    const html = await page.text();
    const media = mediaFromHtml(html);
    if (!media.src) {
      const reason = /id="login_form"|"login_page"/.test(html) ? 'login-required' : explain(html.slice(0, 4000));
      return json({ ok: false, reason: reason === 'failed' ? 'no-media' : reason });
    }
    // بنبثّ الملف من فيسبوك للتخزين على طول — من غير ما نجمّعه في الذاكرة (حد العامل 128MB)
    let mr;
    try {
      mr = await fetch(media.src, { headers: { 'user-agent': UA, cookie, referer: target } });
    } catch (e) { return json({ ok: false, reason: 'netfail' }); }
    if (!mr.ok) return json({ ok: false, reason: 'http-' + mr.status });
    const len = Number(mr.headers.get('content-length') || 0);
    if (len && len > 45 * 1024 * 1024) return json({ ok: false, reason: 'too-large', size: len });

    const name = id + '.mp4';
    const sbUrl = String(env.SUPABASE_URL).replace(/\/+$/, '');
    const bucket = env.SUPABASE_BUCKET || 'reels';
    const up = await fetch(sbUrl + '/storage/v1/object/' + bucket + '/' + encodeURIComponent(name), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY, 'Content-Type': 'video/mp4', 'x-upsert': 'true' },
      body: mr.body,
      duplex: 'half'
    });
    if (!up.ok) {
      let d = '';
      try { d = (await up.text()).slice(0, 200); } catch (e) {}
      return json({ ok: false, reason: 'upload-failed', status: up.status, detail: d });
    }
    return json({ ok: true, url: sbUrl + '/storage/v1/object/public/' + bucket + '/' + encodeURIComponent(name), size: len || 0, poster: media.poster || '' });
  }
};
