#!/usr/bin/env node
/* 发布资产清单 —— 「本地打包产物」与「Release 上给用户看的资源」的唯一对照表。
   线上名一律 ASCII 且自带形态词（Green-Portable / Tauri / Html），中文说明放 README 与 Release 正文。
   用法：node dev/tool/release-manifest.mjs [--md5] */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, VER_DISPLAY, PKG } from './patch.mjs';

const REPO = path.dirname(ROOT);

export const ASSETS = [
  {
    file: PKG + '.html',
    asset: VER_DISPLAY + '.html',
    label: '单文件 HTML：浏览器打开即用，数据存在浏览器里',
    audience: '只想读，不想装',
  },
  {
    file: 'dist/' + PKG + '-win.zip',
    asset: VER_DISPLAY + '-Windows-Green-Portable.zip',
    label: 'Windows 轻量绿色版：解压双击「一键启动纸鸢.bat」，自带 Python 运行时',
    audience: 'Windows，不想装',
  },
  {
    file: 'dist/' + PKG + '-Desktop-Tauri.zip',
    asset: VER_DISPLAY + '-Windows-Green-Portable-Tauri.zip',
    label: 'Windows 桌面绿色版：解压双击「纸鸢.exe」，Tauri 2 + WebView2 独立窗口，自带 Python 运行时',
    audience: 'Windows，想要独立窗口又不想安装',
  },
];

const md5 = (p) => crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) main();

function main() {
  const wantMd5 = process.argv.includes('--md5');
  console.log('【发布资产清单】' + VER_DISPLAY + '（本地 dist/ ↔ Release 资源名）\n');
  let bad = 0;
  const rows = [];
  for (const a of ASSETS) {
    const abs = path.join(REPO, a.file);
    if (!fs.existsSync(abs)) {
      console.log('  ✗ 缺产物 ' + a.file + '（发布前必须补齐）');
      bad++;
      continue;
    }
    const size = fs.statSync(abs).size;
    const h = md5(abs);
    rows.push({ ...a, size, md5: h, local: a.file });
    console.log('  ✓ ' + a.asset);
    console.log('      本地 ' + a.file + ' · ' + (size / 1048576).toFixed(1) + ' MB · MD5 ' + h);
    console.log('      ' + a.label);
  }
  if (wantMd5) {
    console.log('\n【MD5 汇总】');
    for (const r of rows) console.log('  ' + r.md5 + '  ' + r.asset);
  }
  if (bad > 0) {
    console.error('\n✗ 发布资产不齐：' + bad + ' 项缺失');
    process.exit(1);
  }
  console.log('\n✓ 发布资产齐备：' + rows.length + ' 个用户资产');
}
