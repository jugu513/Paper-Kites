# 架构

## 成品怎么来

```
dev/src/index.template.html ┐
dev/src/styles/01–10.css    ├─ build.mjs ─→ dev/纸鸢V0.1.0.txt ─ deploy.mjs ─┬─ dev/纸鸢V0.1.0.html
dev/src/script/000–190.js   ┘                                             └─ 仓库根 纸鸢V0.1.0.html / index.html
```

版本与文件名主干看 `dev/tool/patch.mjs`（`VER`、`VER_DISPLAY`、`PKG`、`TXT`）。四份成品字节一致；`selfcheck.mjs` 审母本 `dev/纸鸢V0.1.0.txt`。改源码走 `dev/src/`，不要直接改产物。

## 分层

- `script/000–049.js`：存储门面 `BF.store`、设置、书架、导入。
- `050–099.js`：分章、章节正文、续读、分页。
- `100–149.js`：界面、统计、专注、目标、报告、AI。
- `150–190.js`：备份、ZIP、桌面服务、轻读包、传书。

`styles/01–10.css` 按模板占位符顺序切分，第 10 块是 gazette 作用域样式。`LAYERS.json` 标出 core / domain / ui / boot，只用于导航。脚本段顺序即执行顺序，不重排。

## 检查

`node dev/tool/selfcheck.mjs` 跑 14 道闸门，失败即卡住交付：

| 闸门 | 查什么 |
|---|---|
| build / deploy | 源码拼装与四份成品同步 |
| fingerprint | 成品 MD5、行数、字节与 README 声明一致 |
| gate-v2 | 18 条结构检查、写入点登记、破坏性确认 |
| acceptance / dup-scan / regress | 验收红线、重复组、行为回归 |
| build-check / src-gate / layer / service-sync / parity / boundary | 构建、源码约束、分层、服务同步、对账、资产边界 |
| release | `check-release.mjs`：核 README、README.en、校验文件.bat、pack*.mjs、MD5SUMS、dist 清单与体积红线 |

另有 12 项 L4 报告工具，只出数，不卡交付。新增闸门要先验证：修前会红、修后归零、真问题仍会红。

## 命令

```bash
node dev/tool/selfcheck.mjs           # 完整检查
node dev/tool/selfcheck.mjs --quick   # 快组
node dev/tool/gate-v2.mjs             # 18 条结构检查
node dev/tool/check-release.mjs       # 发版一致性
node dev/tool/serve.mjs 8791          # 本地服务
```

验证走 `http://127.0.0.1`。`file://` 是不透明源，Chrome 会禁 IndexedDB，书存不住。
