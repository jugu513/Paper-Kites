# 纸鸢

> 离线中文阅读器，成品是一个约 3.3 MB 的 HTML 文件。

单文件 HTML / Windows 绿色免安装版 · 不注册 · 断网能读

书架、阅读、笔记、听书、读书卡片、年度阅读报告和 AI 助手都在一个 HTML 文件里。拷进 U 盘、发到微信、双击打开就能读；书、进度、划线和笔记默认只在本机，程序里没有内置服务器地址，正文没有外发路径。想要独立的数据目录和本机服务，用 Windows 绿色免安装版，双击一键启动即可。

[English](README.en.md)

## 下载

| 打开方式 | 文件 | 大小 | 说明 |
|---|---|---|---|
| Windows 绿色免安装版（推荐） | [`V0.1.0-Windows-Green-Portable.zip`](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable.zip) | 11.8 MB | 解压后双击 `一键启动纸鸢.bat`，自带 Python 运行时，不写注册表，数据落在解压目录的 `data/` |
| 单文件 HTML | [`V0.1.0.html`](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0.html) | 3.3 MB | 不装，浏览器打开即用，数据存在浏览器里 |

## 开始使用

把 TXT / EPUB / PDF / MOBI / AZW3 / PRC / PDB / DOCX / ODT / HTML / FB2 / MD / RTF / CBZ 拖进书架就能读。正文里选中一句话，可以划线、批注、问书，或生成带朱砂印章的读书卡片（竖版 3:4 / 方版 1:1 / 横版 16:9）。书架空时点「先读示例书」可直接试读内置的五篇公版古文。

[![阅读器](docs/screenshots/01-reader.webp)](docs/screenshots/01-reader.webp)

- **听书**：离线中文语音与在线音色可选，支持定时、睡眠与后台续播
- **读书卡片与年度报告**：图片只在本机生成，不上传
- **轻读包与隔空传书**：一本书连同划线、便签和进度导成单个文件；同一 Wi-Fi 下扫码接着读
- **氛围工具**：番茄钟、白噪音、专注统计，都在「我的」页
- **数据与修复**：备份、导入、自愈、运行日志与诊断报告导出，收在「数据与修复」两栏里

| 读书卡片 · 三种版式 | 年度 / 月度阅读报告 |
|---|---|
| ![读书卡片](docs/screenshots/12-card.webp) | ![阅读报告](docs/screenshots/13-report.webp) |

| 扫码传书 | 配方库 |
|---|---|
| ![扫码传书](docs/screenshots/14-transfer.webp) | ![配方库](docs/screenshots/15-recipes.webp) |

## AI 助手

AI 助手可调用本地工具，围绕整个书架工作：找书、分析剧情、生成读书卡片、按书检索与跳章、记笔记、改设置（写入类操作先确认、可撤回）。程序已配备免费模型（纸鸢内置免费档），开箱即用，无需注册或填写；要用其它服务商或付费模型，在「设置 → AI 服务」自行填密钥，密钥只存本机，导出设置或备份即等于交出密钥。

想要可编程终端与脚本驱动的进阶能力，可看北风阅读器：<https://github.com/jugu513/beifeng-reader>。

## 界面

界面分两根相互独立的轴：**外观**管调色（明暗档、色板、强调色），**界面**管骨架（界面方案、材质、黑白简约）。设置面板顶部下拉可一键套用场景预设（沉浸阅读 / 深夜护眼 / 纸感浅色 / 紧凑速读）。

设置 →「外观」下分段切换外观 / 界面口味 / 界面；另一套「刊 · GAZETTE」是印刷编辑风，功能和配色不变，无需重启。阅读器点「更多 → 快捷设置」打开遥控器，集中放排版、字号、配色和朗读常用项。

| 阅读器 | 书架 |
|---|---|
| ![阅读器](docs/screenshots/01-reader.webp) | ![书架](docs/screenshots/06-shelf.webp) |

| 笔记统计 | 设置 |
|---|---|
| ![笔记统计](docs/screenshots/05-notes.webp) | ![设置](docs/screenshots/03-settings.webp) |

## Windows 绿色免安装版

解压后的目录如下，启动器在最外层，双击即可；其余文件在 `程序/` 里：

```
纸鸢V0.1.0/
├── 一键启动纸鸢.bat      双击启动（自带运行时，免安装）
├── 诊断纸鸢.bat          出问题时双击，自查端口、运行时、服务和日志
├── 打开纸鸢.url          启动后自动生成；浏览器没弹出时双击它
└── 程序/
    ├── 纸鸢V0.1.0.html
    ├── 纸鸢服务.py
    ├── 启动纸鸢.bat / 启动纸鸢.sh
    ├── 运行时/python/
    └── README.md / LICENSE / THIRD-PARTY-NOTICES.md / 图标…
```

`一键启动纸鸢.bat` 会解除下载印记、起一个只绑 `127.0.0.1` 的本机服务、打开网页并开启同源转发器；不写注册表、不开机自启，关掉「纸鸢·本机服务」窗口即停止。数据镜像到解压目录的 `data/` 目录，清浏览器缓存后能自动恢复。数据根可用环境变量 `ZHIYUAN_DATA_DIR` 或 `data-dir.txt` 改位置。

| 用途 | 操作 |
|---|---|
| 一键启动 | 双击 `一键启动纸鸢.bat`，自带运行时，不依赖本机 Python 或 Node |
| 已有 Python / Node | 双击 `程序/启动纸鸢.bat`，自动选择系统引擎 |
| 只要单文件 | 双击 `纸鸢V0.1.0.html`，浏览器直接打开，数据存在浏览器里 |
| 桌面图标 | 双击 `程序/创建桌面快捷方式.bat`，图标用 `纸鸢.ico` |
| 校验文件 | 双击 `程序/校验文件.bat`，比对官方指纹 |
| 启动出问题 | 双击最外层的 `诊断纸鸢.bat`，检查端口、运行时、服务和日志 |

从浏览器下载的 zip 会被 Windows 打上 `Zone.Identifier` 标记，触发 SmartScreen 提示。文件本身没坏：右键下载的 zip → 属性 → 勾选「解除锁定」后解压，或首次双击时点「更多信息」→「仍要运行」；启动器也会自动清掉本目录所有文件的印记。

## 校验成品

双击 `校验文件.bat`，或手动核对：

```sh
md5sum 纸鸢V0.1.0.html
# 期望：27bc42270403403cd01ee8a461e77acd
wc -lc 纸鸢V0.1.0.html
# 期望：55545 行 / 3422616 字节
```

仓库根的 `纸鸢V0.1.0.html` 与 `index.html` 字节完全相同；`dev/` 里的契约副本由 `selfcheck` 自动验证。

## 改代码

源码拆成 `dev/src/` 下的页面骨架、样式块与 190 段 JS，再由工具逐字节拼回单文件；改代码的人编辑 `dev/src/`，使用者只拿成品。

```sh
node dev/tool/build.mjs          # 从 src 拼装成品
node dev/tool/selfcheck.mjs      # 唯一签字入口（构建 + 闸门 + 回归）
node dev/tool/regress-gate.mjs   # 行为回归
node dev/tool/pack.mjs           # 打 Windows 绿色免安装版
node dev/tool/serve.mjs 8791     # 本地预览服务
```

编辑源与工具分布见 `dev/src/`、`dev/tool/`，架构说明见 [dev/docs/ARCHITECTURE.md](dev/docs/ARCHITECTURE.md)。

## 反馈

有问题开 [GitHub Issue](https://github.com/jugu513/Paper-Kites/issues/new)，或写信到 **bytelate@163.com**（程序里「我的 → 关于 → 联系作者」可直接打开邮件）。附上用的哪个包、系统与浏览器版本、复现步骤或截图，以及是否用启动器打开。

## 限制

- 数据默认只在这台设备，没有云同步。换设备要自己拷 `data/` 目录或导出再导入。
- 直接双击 HTML 时数据存在浏览器里，清缓存会丢；用启动器打开有目录镜像兜底。
- 文件约 3.3 MB，首屏会有很短的解析时间。
- 在线语音与在线音色需要转发器和自己配置的凭据；不配置就只有本地语音。
- 问答默认走已配备的免费模型，免费档受平台流控限制；介意正文外发可在设置里停用问答。

## 许可

MIT。做点什么都行，留个出处就好。详见 [LICENSE](LICENSE) 与 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

## English

See [README.en.md](README.en.md).
