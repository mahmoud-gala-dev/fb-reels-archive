/* الإصدار بيتولد من مكان واحد: version.json → index.html + sw.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('index.html وsw.js متزامنين مع version.json', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs'), '--check'], { stdio: 'pipe' });
});

test('كل مراجع الأصول في index.html على نفس رقم الإصدار', () => {
  const v = JSON.parse(read('version.json')).version;
  const vers = Array.from(read('index.html').matchAll(/\?v=(\d+)/g)).map((m) => Number(m[1]));
  assert.ok(vers.length > 0);
  vers.forEach((n) => assert.equal(n, v));
});

test('sw.js فيه رقم الإصدار وقايمة الأصول وسقف لكاش الصور', () => {
  const v = JSON.parse(read('version.json')).version;
  const sw = read('sw.js');
  assert.match(sw, new RegExp("const VERSION = 'v" + v + "'"));
  assert.match(sw, /IMG_MAX_ENTRIES = \d+/);
  assert.match(sw, /trimImageCache/);
  assert.equal(/'v=\d+'/.test(sw), false);
});
