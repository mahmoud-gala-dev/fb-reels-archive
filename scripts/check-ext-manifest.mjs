#!/usr/bin/env node
/* فحص مانيفست الإضافة قبل الشحن: أنماط المضيفين لازم تكون صحيحة عند كروم،
   وإلا كروم بيرفض المانيفست كله والإضافة ما بتتسجّلش (زي video.*.fbcdn.net). */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const m = JSON.parse(readFileSync(join(ROOT, 'extension', 'manifest.json'), 'utf8'));
const problems = [];

function checkPattern(p, where) {
  const s = String(p || '');
  const mm = /^(https?|\*):\/\/([^/]+)(\/.*)?$/.exec(s);
  if (!mm) { problems.push(where + ': نمط مش صالح «' + s + '»'); return; }
  const host = mm[2];
  if (host === '*') { problems.push(where + ': «*» لوحده مرفوض — استخدم *.domain'); return; }
  if (host.startsWith('*.')) {
    const rest = host.slice(2);
    if (rest.includes('*')) problems.push(where + ': نجمة في نص النطاق «' + host + '» مرفوضة — استخدم *.' + rest.split('*').pop());
    if (!/^[a-z0-9.-]+$/i.test(rest)) problems.push(where + ': نطاق فيه حروف مش صالحة «' + host + '»');
    return;
  }
  if (host.includes('*')) problems.push(where + ': نجمة في نص النطاق «' + host + '» مرفوضة');
}

(m.host_permissions || []).forEach((p) => checkPattern(p, 'host_permissions'));
((m.content_scripts || [])[0] || {}).matches?.forEach((p) => checkPattern(p, 'content_scripts.matches'));
(m.permissions || []).forEach((p) => { if (/\*/.test(p) || p.includes('/')) problems.push('permissions: «' + p + '» مش صلاحية صالحة'); });

const required = ['https://*.facebook.com/*', 'https://*.fbcdn.net/*'];
required.forEach((r) => { if (!(m.host_permissions || []).includes(r)) problems.push('ناقص: ' + r); });
if (!m.background || !m.background.service_worker) problems.push('background.service_worker ناقص');

if (problems.length) {
  console.error('مانيفست الإضافة فيه مشاكل:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('مانيفست الإضافة سليم — ' + (m.host_permissions || []).length + ' نمط مضيف، كلها صالحة.');
