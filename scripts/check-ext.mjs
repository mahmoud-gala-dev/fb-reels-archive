/* فحص حزمة الإضافة — بيمنع ترشيح zip ناقص أو manifest مش متوافق مع الشجرة.
   بيشتغل على ملف الـzip نفسه (مش على فولدر المصدر) وكمان بيتأكد إن الـzip محدّث مع المصدر. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const EXT = path.join(ROOT, 'extension');
const ZIP = process.env.EXT_ZIP || path.join(EXT, 'fb-reels-archive-extension.zip');
// ملفات بتتحزم مع الموقع مش مع الإضافة
const SITE_ONLY = new Set(['install.html', 'fb-reels-archive-extension.zip']);

function listZip(zipPath) {
  const out = execFileSync('python3', ['-c', `
import zipfile, json, sys
z = zipfile.ZipFile(${JSON.stringify(zipPath)})
print(json.dumps([{'name': n, 'size': z.getinfo(n).file_size} for n in z.namelist()]))
`], { encoding: 'utf8' });
  return JSON.parse(out);
}

function readZipEntry(zipPath, name) {
  return execFileSync('python3', ['-c', `
import zipfile, sys
z = zipfile.ZipFile(${JSON.stringify(zipPath)})
sys.stdout.buffer.write(z.read(${JSON.stringify(name)}))
`], { maxBuffer: 20 * 1024 * 1024 });
}

export function checkExtension(zipPath = ZIP) {
  const errors = [];
  if (!existsSync(zipPath)) return { ok: false, errors: ['الـzip مش موجود: ' + zipPath] };

  const entries = listZip(zipPath);
  const names = entries.map((e) => e.name);

  // 1) مفيش فولدر أب متداخل ولا مخلفات ماك
  if (names.every((n) => n.startsWith('fb-reels-archive-extension/') || n.startsWith('extension/'))) {
    errors.push('الـzip فيه فولدر أب متداخل — لازم manifest.json يكون في الجذر');
  }
  names.filter((n) => n.startsWith('__MACOSX') || n.endsWith('.DS_Store') || n.startsWith('._')).forEach((n) => {
    errors.push('ملف زيادة من الماك: ' + n);
  });

  // 2) manifest.json موجود وبيتقرا
  if (!names.includes('manifest.json')) return { ok: false, errors: errors.concat('manifest.json مش في جذر الـzip'), entries };
  let manifest;
  try {
    manifest = JSON.parse(readZipEntry(zipPath, 'manifest.json').toString('utf8'));
  } catch (e) {
    return { ok: false, errors: errors.concat('manifest.json مش JSON صالح: ' + e.message), entries };
  }

  // 3) اللغة: لو default_locale موجود لازم _locales/<locale>/messages.json موجود، والعكس
  if (manifest.default_locale) {
    const need = `_locales/${manifest.default_locale}/messages.json`;
    if (!names.includes(need)) errors.push(`default_locale = "${manifest.default_locale}" بس ${need} مش في الـzip`);
    const msg = names.filter((n) => /^_locales\/.+\/messages\.json$/.test(n));
    msg.forEach((m) => {
      try { JSON.parse(readZipEntry(zipPath, m).toString('utf8')); } catch (e) { errors.push(m + ' مش JSON صالح'); }
    });
    // كل __MSG_x__ لازم يكون معرّف
    const src = names.filter((n) => /\.(js|html|css|json)$/.test(n) && !n.startsWith('_locales/'));
    const used = new Set();
    src.forEach((n) => {
      const txt = readZipEntry(zipPath, n).toString('utf8');
      (txt.match(/__MSG_([A-Za-z0-9_@]+)__/g) || []).forEach((m) => used.add(m.slice(6, -2)));
    });
    if (used.size) {
      const defined = new Set();
      msg.forEach((m) => { Object.keys(JSON.parse(readZipEntry(zipPath, m).toString('utf8'))).forEach((k) => defined.add(k)); });
      used.forEach((k) => { if (!defined.has(k)) errors.push('__MSG_' + k + '__ مستخدم ومش معرّف في _locales'); });
    }
  } else {
    const stray = names.filter((n) => n.startsWith('_locales/'));
    if (stray.length) errors.push('فيه _locales بدون default_locale في المانيفست');
  }

  // 4) كل ملف بيشاور عليه المانيفست موجود
  const refs = [];
  const push = (v) => { if (typeof v === 'string' && v && !/^(https?:|\/\/)/.test(v)) refs.push(v.replace(/^\//, '')); };
  if (manifest.background) push(manifest.background.service_worker);
  if (manifest.action) { push(manifest.action.default_popup); Object.values(manifest.action.default_icon || {}).forEach(push); }
  Object.values(manifest.icons || {}).forEach(push);
  (manifest.content_scripts || []).forEach((cs) => { (cs.js || []).forEach(push); (cs.css || []).forEach(push); });
  (manifest.web_accessible_resources || []).forEach((w) => (w.resources || []).forEach(push));
  refs.forEach((r) => { if (!names.includes(r)) errors.push('ملف مذكور في المانيفست ومش موجود في الـzip: ' + r); });

  // 5) صفحات الإضافة: سكربتاتها واستايلاتها موجودة
  names.filter((n) => n.endsWith('.html')).forEach((page) => {
    const html = readZipEntry(zipPath, page).toString('utf8');
    const dir = path.posix.dirname(page);
    const re = /(?:src|href)\s*=\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(html))) {
      const href = m[1];
      if (/^(https?:|\/\/|data:|#|mailto:)/.test(href)) continue;
      const target = path.posix.normalize(path.posix.join(dir === '.' ? '' : dir, href.split('?')[0]));
      if (!names.includes(target)) errors.push(`${page} بيشاور على ${target} ومش موجود في الـzip`);
    }
  });

  // 6) الـzip محدّث مع فولدر المصدر
  const walk = (dir, base = '') => {
    let out = [];
    for (const f of readdirSync(dir)) {
      const full = path.join(dir, f);
      const rel = base ? base + '/' + f : f;
      if (SITE_ONLY.has(f) || f === path.basename(ZIP)) continue;
      if (statSync(full).isDirectory()) out = out.concat(walk(full, rel));
      else out.push(rel);
    }
    return out;
  };
  const srcFiles = walk(EXT);
  srcFiles.forEach((rel) => {
    if (!names.includes(rel)) { errors.push('ملف في المصدر ومش في الـzip: ' + rel); return; }
    const a = readFileSync(path.join(EXT, rel));
    const b = readZipEntry(zipPath, rel);
    if (Buffer.compare(a, b) !== 0) errors.push('ملف في الـzip مختلف عن المصدر (zip قديم؟): ' + rel);
  });

  return { ok: errors.length === 0, errors, manifest, entries: names };
}

if (process.argv[1] && process.argv[1].endsWith('check-ext.mjs')) {
  const res = checkExtension(process.argv[2] || ZIP);
  if (!res.ok) {
    console.error('فشل فحص الإضافة:\n - ' + res.errors.join('\n - '));
    process.exit(1);
  }
  console.log('الإضافة سليمة — ' + res.entries.length + ' ملف');
}
