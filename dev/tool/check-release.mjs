#!/usr/bin/env node
/* 发版一致性检查 + 体积红线：从成品 HTML 实算指纹、行数、字节，核所有手工同步处。
   指纹散在 README、README.en、pack.mjs、MD5SUMS 里，另核 dist 清单与体积上限。
   用法：node dev/tool/check-release.mjs（selfcheck 第 14 道闸门）
   退出码 0 全过，1 有不一致。 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT, VER, VER_DISPLAY, PKG } from './patch.mjs';

const PUB = path.dirname(ROOT);
let pass = 0;
const fails = [];
function ok(name, cond, detail = '') {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fails.push(name + (detail ? ' — ' + detail : '')); console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
function rel(p) { return path.relative(PUB, p).split(path.sep).join('/'); }
function read(p) { return fs.readFileSync(p, 'utf8'); }
function exists(p) { return fs.existsSync(p); }
function linesWith(file, re) {
  const out = [];
  if (!exists(file)) return out;
  read(file).split(/\r?\n/).forEach((l, i) => { if (re.test(l)) out.push({ line: i + 1, text: l }); });
  return out;
}
function md5(p) { return crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex'); }

console.log('纸鸢 · 发版一致性检查');
const pubHtml = path.join(PUB, PKG + '.html');
if (!exists(pubHtml)) { console.log('  FAIL 缺少发布成品 ' + rel(pubHtml)); process.exit(1); }
const buf = fs.readFileSync(pubHtml);
const digest = crypto.createHash('md5').update(buf).digest('hex');
const lineCount = buf.toString('utf8').split('\n').length - 1;
const byteCount = buf.length;
console.log('  成品 ' + rel(pubHtml) + ' · ' + digest + ' · ' + lineCount + ' 行 / ' + byteCount + ' 字节');

/* 1. 指纹与行列 */
function expectAll(label, file, re, rx, value) {
  const hits = linesWith(file, re);
  ok(label + ' 存在', hits.length > 0, rel(file));
  for (const h of hits) {
    const got = (h.text.match(rx) || [])[1];
    ok(label + ' ' + rel(file) + ':' + h.line, got === value, '实算 ' + value + '，声明 ' + got);
  }
}
expectAll('MD5', path.join(PUB, 'README.md'), /^#\s*期望：[0-9a-f]{32}/, /期望：([0-9a-f]{32})/, digest);
expectAll('MD5', path.join(PUB, 'README.en.md'), /^#\s*expected:\s*[0-9a-f]{32}/, /expected:\s*([0-9a-f]{32})/, digest);
expectAll('MD5', path.join(PUB, '校验文件.bat'), /set EXPECT=/, /set EXPECT=([0-9a-f]{32})/i, digest);
for (const f of ['pack.mjs', 'pack-installer.mjs', 'pack-unix.mjs']) {
  expectAll('MD5', path.join(ROOT, 'tool', f), /EXPECT_MD5\s*=/, /EXPECT_MD5\s*=\s*'([0-9a-f]{32})'/, digest);
}
for (const [file, re, rx] of [
  ['README.md', /^#\s*期望：\s*\d+\s*行/, /期望：(\d+)\s*行\s*\/\s*(\d+)\s*字节/],
  ['README.en.md', /^#\s*expected:\s*\d+\s*lines/, /expected:\s*(\d+)\s*lines\s*\/\s*(\d+)\s*bytes/],
]) {
  const hits = linesWith(path.join(PUB, file), re);
  ok(file + ' 行列声明唯一', hits.length === 1, rel(path.join(PUB, file)));
  for (const h of hits) {
    const m = h.text.match(rx);
    ok(file + ':' + h.line + ' 行列', m && +m[1] === lineCount && +m[2] === byteCount,
      '实算 ' + lineCount + ' 行 / ' + byteCount + ' 字节，声明 ' + (m ? m[1] + ' / ' + m[2] : '无'));
  }
}

/* 2. MD5SUMS 与 dist 清单 */
const sumsPath = path.join(PUB, 'MD5SUMS');
const sums = new Map();
if (exists(sumsPath)) {
  for (const l of read(sumsPath).split(/\r?\n/)) {
    const m = /^([0-9a-f]{32})\s+(.+)$/.exec(l.trim());
    if (m) sums.set(m[2].trim(), m[1]);
  }
}
ok('MD5SUMS 存在', sums.size > 0, rel(sumsPath));
const LOCAL_FOR = {
  'V0.1.0.html': '纸鸢V0.1.0.html',
  'V0.1.0-Windows-Green-Portable.zip': 'dist/纸鸢V0.1.0-win.zip',
  'V0.1.0-Windows-Green-Portable-Tauri.zip': 'dist/纸鸢V0.1.0-Desktop-Tauri.zip',
};
const DIST_FILES = ['纸鸢V0.1.0.html', 'index.html', 'V0.1.0.html',
  'dist/纸鸢V0.1.0-win.zip', 'V0.1.0-Windows-Green-Portable.zip',
  'dist/纸鸢V0.1.0-Desktop-Tauri.zip', 'V0.1.0-Windows-Green-Portable-Tauri.zip'];
for (const name of DIST_FILES) {
  ok('MD5SUMS 含 ' + name, sums.has(name));
  const local = LOCAL_FOR[name] || name;
  const fp = path.join(PUB, local);
  if (sums.has(name) && exists(fp)) {
    ok('MD5SUMS 校验 ' + name, sums.get(name) === md5(fp), '声明 ' + sums.get(name) + '，实算 ' + md5(fp));
  }
}
const distDir = path.join(PUB, 'dist');
const distActual = exists(distDir) ? fs.readdirSync(distDir).filter((f) => fs.statSync(path.join(distDir, f)).isFile()).sort() : [];
const distExpect = ['纸鸢V0.1.0-win.zip', '纸鸢V0.1.0-Desktop-Tauri.zip'];
ok('dist 无清单外旧文件', distActual.every((f) => distExpect.includes(f)), distActual.filter((f) => !distExpect.includes(f)).join(', '));

/* 3. 版本号与文档引用 */
const confPath = path.join(PUB, 'desktop/tauri/tauri.conf.json');
ok('tauri.conf.json 版本与 VER 一致', exists(confPath) && JSON.parse(read(confPath)).version === VER, VER);
for (const f of ['README.md', 'README.en.md']) {
  const fp = path.join(PUB, f);
  ok(f + ' 含 VER_DISPLAY', exists(fp) && read(fp).includes(VER_DISPLAY), rel(fp));
}
ok('dev/tool/pack.mjs 引用版本真源 PKG', exists(path.join(ROOT, 'tool/pack.mjs')) && read(path.join(ROOT, 'tool/pack.mjs')).includes('PKG'));
const RUNTIME_NAMES = new Set(['纸鸢.exe', 'data/snapshot.json', 'data-dir.txt', 'LAYERS.json',
  '程序/启动纸鸢.bat', '程序/创建桌面快捷方式.bat', '程序/校验文件.bat']);
for (const f of ['README.md', 'README.en.md']) {
  const fp = path.join(PUB, f);
  const refs = [...read(fp).matchAll(/`([^`\n]+\.(?:md|html|bat|sh|py|js|mjs|json|zip|exe|txt|png|jpg))`/g)]
    .map((m) => m[1]).filter((s) => !/^https?:\/\//.test(s) && !s.includes('*') && !s.includes(' ') && !RUNTIME_NAMES.has(s));
  const missing = [...new Set(refs)].filter((r) => ![path.join(PUB, r), path.join(ROOT, r)].some(exists));
  ok(f + ' 本地路径引用', missing.length === 0, missing.join(', '));
}

/* 4. 体积红线：单 HTML ≤ 3.5 MB，桌面包 ≤ 15 MB，dev/ 下不许有成品 HTML */
ok('单 HTML ≤ 3.5 MB', byteCount <= 3.5 * 1048576, (byteCount / 1048576).toFixed(2) + ' MiB');
const tauriZip = path.join(distDir, '纸鸢V0.1.0-Desktop-Tauri.zip');
if (exists(tauriZip)) ok('桌面包 ≤ 15 MB', fs.statSync(tauriZip).size <= 15 * 1048576,
  (fs.statSync(tauriZip).size / 1048576).toFixed(2) + ' MiB');
let tracked = [];
try {
  tracked = execFileSync('git', ['ls-files', 'dev/'], { cwd: PUB, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
} catch (e) { ok('git ls-files 可用', false, String(e.message).slice(0, 80)); }
const stray = tracked.filter((f) => /(?:V\d+\.\d+\.\d+.*|index)\.html$/.test(f) && !/index\.template\.html$/.test(f));
ok('dev/ 下无成品 HTML', stray.length === 0, stray.join(', '));

console.log('');
if (fails.length) {
  console.log('结果：' + pass + ' 通过，' + fails.length + ' 失败');
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
console.log('结果：' + pass + ' 通过，0 失败');
