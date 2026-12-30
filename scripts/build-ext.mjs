/* بيبني إضافة كروم: بينسخ منطق التطبيق نفسه (core.js + cloud-core.js) ويحقن إعدادات المشروع، وبعدين يعمل zip */
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const EXT = path.join(ROOT, 'extension');
const OUT = process.env.EXT_ZIP || '/downloads/fb-reels-archive-extension.zip';
const REPO_ZIP = path.join(EXT, 'fb-reels-archive-extension.zip');

// v185: مانيفست غلط = كروم بيرفض الإضافة كلها (زي video.*.fbcdn.net) — بنفحص قبل الشحن
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'check-ext-manifest.mjs')], { stdio: 'inherit' });

const cfgSrc = readFileSync(path.join(ROOT, 'supabase.config.js'), 'utf8');
const url = (cfgSrc.match(/url:\s*'([^']+)'/) || [])[1] || '';
const key = (cfgSrc.match(/anonKey:\s*'([^']+)'/) || [])[1] || '';
if (!url || !key) throw new Error('supabase.config.js: مفيش url/anonKey');

mkdirSync(path.join(EXT, 'lib'), { recursive: true });
writeFileSync(path.join(EXT, 'lib', 'config.js'),
  '/* مولّد من supabase.config.js — المفتاح العام مش سر */\n' +
  'window.FRA_EXT_CONFIG = ' + JSON.stringify({ url: url.replace(/\/+$/, ''), anonKey: key }, null, 2) + ';\n');
copyFileSync(path.join(ROOT, 'core.js'), path.join(EXT, 'lib', 'core.js'));
copyFileSync(path.join(ROOT, 'cloud-core.js'), path.join(EXT, 'lib', 'cloud-core.js'));

for (const f of [OUT, REPO_ZIP]) if (existsSync(f)) execFileSync('rm', ['-f', f]);
execFileSync('python3', ['-c', `
import zipfile, os
root = ${JSON.stringify(EXT)}
out = ${JSON.stringify(OUT)}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    skip = {'fb-reels-archive-extension.zip', 'install.html'}
    for base, dirs, files in os.walk(root):
        for f in sorted(files):
            if f in skip: continue
            p = os.path.join(base, f)
            z.write(p, os.path.relpath(p, root))
print('zip:', out)
import shutil
shutil.copyfile(out, ${JSON.stringify(REPO_ZIP)})
`], { stdio: 'inherit' });
console.log('الإضافة اتبنت — الإصدار', JSON.parse(readFileSync(path.join(EXT, 'manifest.json'), 'utf8')).version);
