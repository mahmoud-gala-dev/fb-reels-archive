#!/usr/bin/env node
/* يزوّد رقم الإصدار في version.json ويبني — الاستخدام: node scripts/release.mjs [--to N] */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const vPath = join(ROOT, 'version.json');
const data = JSON.parse(readFileSync(vPath, 'utf8'));
const toIdx = process.argv.indexOf('--to');
const next = toIdx > -1 ? Number(process.argv[toIdx + 1]) : Number(data.version) + 1;
if (!Number.isInteger(next) || next < 1) { console.error('رقم إصدار غير صحيح'); process.exit(1); }
data.version = next;
writeFileSync(vPath, JSON.stringify(data, null, 2) + '\n');
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], { stdio: 'inherit' });
const pkgPath = join(ROOT, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
pkg.version = next + '.0.0';
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
// نسخة الإضافة تمشي في نفس خطوة نسخة التطبيق
const manPath = join(ROOT, 'extension', 'manifest.json');
const man = JSON.parse(readFileSync(manPath, 'utf8'));
man.version = pkg.version;
writeFileSync(manPath, JSON.stringify(man, null, 2) + '\n');
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-ext.mjs')], { stdio: 'inherit' });
console.log('الإصدار الجديد: ' + next + ' — الإضافة ' + man.version);
