/* مساعد الأرشيف على سيرفر مجاني (Render) — نسخة التحقق الصغيرة
   GET /health              → { ok, ytdlp, cookies, storage }
   GET /resolve?url=...&id= → ينزّل الريل ويحطه في Supabase Storage ويرجّع رابطه
   الحماية: لازم HELPER_TOKEN في الهيدر x-helper-token (أو ?token=)
*/
const http = require('node:http');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = Number(process.env.PORT || 10000);
const TOKEN = process.env.HELPER_TOKEN || '';
const COOKIES_B64 = process.env.FB_COOKIES_B64 || '';
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || '';
const BUCKET = process.env.SUPABASE_BUCKET || 'reels';
const TMP = path.join(os.tmpdir(), 'fbhelper');

fs.mkdirSync(TMP, { recursive: true });

function cookiesFile() {
  if (!COOKIES_B64) return '';
  const f = path.join(TMP, 'cookies.txt');
  if (!fs.existsSync(f)) fs.writeFileSync(f, Buffer.from(COOKIES_B64, 'base64').toString('utf8'), { mode: 0o600 });
  return f;
}

function ytdlpVersion() {
  return new Promise((resolve) => {
    execFile('yt-dlp', ['--version'], { timeout: 20000 }, (err, out) => resolve(err ? '' : String(out).trim()));
  });
}

function explain(text) {
  const t = String(text || '');
  if (/login|log in|sign in|requires authentication|cookies/i.test(t)) return 'login-required';
  if (/private/i.test(t)) return 'private';
  if (/country|region|geo/i.test(t)) return 'region';
  if (/not available|unavailable|removed|deleted/i.test(t)) return 'unavailable';
  if (/Unsupported URL/i.test(t)) return 'unsupported';
  return 'failed';
}

/* بنجرّب الملف الجاهز (mp4 مباشر) الأول — أسرع وبدون دمج.
   لو مش متاح، بننزّل فيديو+صوت وندمجهم بـffmpeg (لازم يكون متسطّب على السيرفر). */
function runYtdlp(args, out, ms) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    execFile('yt-dlp', args, { timeout: ms, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ err, stderr: String(stderr || ''), ms: Date.now() - t0, made: fs.existsSync(out) });
    });
  });
}

/* روابط share/r و fb.watch مش مدعومة مباشرة في yt-dlp — بنقرا الصفحة ونطلع الرابط الأصلي */
async function canonicalUrl(url) {
  if (!/facebook\.com\/share\/|fb\.watch/i.test(String(url))) return url;
  try {
    const cf = cookiesFile();
    let cookieHeader = '';
    if (cf) {
      cookieHeader = fs.readFileSync(cf, 'utf8').split('\n')
        .filter((l) => l && !l.startsWith('#'))
        .map((l) => { const p = l.split('\t'); return p.length >= 7 ? p[5] + '=' + p[6] : ''; })
        .filter(Boolean).join('; ');
    }
    const res = await fetch(url, { redirect: 'follow', headers: cookieHeader ? { cookie: cookieHeader } : {} });
    const html = await res.text();
    const m = /"canonical":"(https:[^"]+)"/.exec(html) || /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/.exec(html);
    if (m) return m[1].replace(/\\u0025/g, '%').replace(/\\\//g, '/').replace(/\\u0026/g, '&');
  } catch (e) { /* تجاهل */ }
  return url;
}

async function download(url, id) {
  const out = path.join(TMP, (id || 'reel') + '.mp4');
  try { fs.unlinkSync(out); } catch (e) {}
  const target = await canonicalUrl(url);
  const base = ['--no-playlist', '--no-warnings', '--no-progress', '--no-part',
    '--max-filesize', String(Number(process.env.MAX_MB || 90) * 1024 * 1024), '-o', out, target];
  const cf = cookiesFile();
  const cookieArgs = cf ? ['--cookies', cf] : [];
  const tries = [
    ['-f', 'b[ext=mp4]/b', '--merge-output-format', 'mp4'],
    ['-f', 'bv*+ba/b', '--merge-output-format', 'mp4']
  ];
  let last = null;
  for (const fmt of tries) {
    const r = await runYtdlp(cookieArgs.concat(base, fmt), out, 240000);
    if (!r.err && r.made) {
      const size = fs.statSync(out).size;
      return { ok: true, file: out, size, ms: r.ms };
    }
    last = r;
    try { fs.unlinkSync(out); } catch (e) {}
  }
  return {
    ok: false,
    reason: explain(String((last && last.stderr) || '')),
    detail: String((last && last.stderr) || '').split('\n').filter(Boolean).slice(-4).join(' ').slice(0, 400),
    ms: last && last.ms
  };
}

async function upload(file, id) {
  if (!SB_URL || !SB_KEY) return { ok: false, reason: 'no-storage' };
  const name = String(id || path.basename(file)).replace(/[^\w.-]/g, '_') + '.mp4';
  const body = fs.readFileSync(file);
  const res = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${name}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'video/mp4',
      'x-upsert': 'true'
    },
    body
  });
  if (!res.ok) {
    let d = '';
    try { d = (await res.text()).slice(0, 300); } catch (e) {}
    return { ok: false, reason: 'upload-failed', status: res.status, detail: d };
  }
  const publicUrl = `${SB_URL}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(name)}`;
  return { ok: true, url: publicUrl, name, size: body.length };
}

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'x-helper-token, content-type',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { send(res, 204, {}); return; }
  if (u.pathname === '/health') {
    send(res, 200, { ok: true, version: '1.0', ytdlp: await ytdlpVersion(), cookies: !!COOKIES_B64, storage: !!(SB_URL && SB_KEY) });
    return;
  }
  const token = req.headers['x-helper-token'] || u.searchParams.get('token') || '';
  if (TOKEN && token !== TOKEN) { send(res, 401, { ok: false, reason: 'bad-token' }); return; }
  if (u.pathname === '/resolve') {
    const url = u.searchParams.get('url');
    const id = u.searchParams.get('id') || '';
    if (!url) { send(res, 400, { ok: false, reason: 'no-url' }); return; }
    const got = await download(url, id);
    if (!got.ok) { send(res, 200, got); return; }
    const up = await upload(got.file, id);
    try { fs.unlinkSync(got.file); } catch (e) {}
    if (!up.ok) { send(res, 200, { ok: false, reason: up.reason, status: up.status, detail: up.detail, downloaded: true, size: got.size }); return; }
    send(res, 200, { ok: true, url: up.url, size: up.size, ms: got.ms, storage: true });
    return;
  }
  send(res, 404, { ok: false, reason: 'unknown-path' });
});

server.listen(PORT, () => console.log('fb-helper server on ' + PORT));
