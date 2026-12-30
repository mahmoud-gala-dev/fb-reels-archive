/* v179: بيانات الكليك يمين بتروح للبانل في رابط النافذة (base64) — مش في storage.session.
   الاختبار ده بيقفل الدايرة بين اللي بيحزم في background واللي بيفك في panel. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', 'extension');
const bg = fs.readFileSync(path.join(ROOT, 'background.js'), 'utf8');
const panel = fs.readFileSync(path.join(ROOT, 'panel.js'), 'utf8');

function grabFn(src, name) {
  const start = src.indexOf('function ' + name);
  if (start === -1) return '';
  let i = src.indexOf('{', start);
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') { depth--; if (!depth) return src.slice(start, j + 1); }
  }
  return '';
}

function loadPack() {
  const src = grabFn(bg, 'packPayload');
  assert.ok(src, 'packPayload موجودة في background.js');
  return new Function(src + '; return packPayload;')();
}

function decodeLikePanel(packed) {
  // نفس الكود اللي في panel.js (btoa → base64url → atob → UTF-8)
  const bin = Buffer.from(packed.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('binary');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

test('v179: الحمولة بتتحزم في background وتتفك في البانل — عربي وإيموجي وروابط طويلة', () => {
  const pack = loadPack();
  const payload = {
    url: 'https://www.facebook.com/share/r/19xdjNZefJ?fbclid=abc&mibextid=xyz',
    title: 'ريل مشارك — تجربة «العلامات» 🎬 مع نص عربي طويل شوية',
    thumb: 'https://scontent.xx.fbcdn.net/v/t15.5256-10/preview.jpg?_nc_cat=1&oh=00_abc',
    thumbSource: 'og:image',
    host: 'www.facebook.com'
  };
  const packed = pack(payload);
  assert.match(packed, /^[A-Za-z0-9_-]+$/, 'base64url من غير + / =');
  assert.deepEqual(decodeLikePanel(packed), payload, 'اللي اتحزم هو اللي اتفك');
});

test('v179: مفيش أي اعتماد على chrome.storage.session في الكود التنفيذي', () => {
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.equal(/chrome\.storage\.session/.test(strip(bg)), false, 'background مبيستخدمش storage.session');
  assert.equal(/chrome\.storage\.session/.test(strip(panel)), false, 'panel مبيستخدمش storage.session');
});

test('v179: البانل بيقرا الحمولة من الهاش قبل أي رسالة، وفيه مسار خطأ ظاهر', () => {
  assert.match(panel, /#p=\(\[A-Za-z0-9_-\]\+\)/, 'بيقرا #p من الرابط');
  assert.match(panel, /pending\.error/, 'بيعرض رسالة الخطأ اللي جاية من الإضافة');
  assert.match(bg, /function flagError/, 'الإضافة بتعلم على أي فشل بشارة حمراء');
});
