# 纸鸢

一个离线中文阅读器，程序是一个约 3.3 MB 的 HTML 文件。书架、阅读、笔记、听书、读书卡片、年度报告和 AI 助手都在里面，双击就能读，断网也能读。

[English](README.en.md)

## 下载

| 形态 | 文件 | 怎么用 |
|---|---|---|
| Windows 桌面绿色版 | [V0.1.0-Windows-Green-Portable-Tauri.zip](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable-Tauri.zip) | 解压双击 `纸鸢.exe`，独立窗口，约 13.2 MB，需 WebView2 |
| Windows 轻量绿色版 | [V0.1.0-Windows-Green-Portable.zip](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable.zip) | 解压双击 `一键启动纸鸢.bat`，约 11.7 MB，自带 Python 运行时，不写注册表 |
| 单文件 HTML | [V0.1.0.html](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0.html) | 浏览器打开，约 3.3 MB，数据存在浏览器里 |

两种 Windows 包里是同一份 `纸鸢V0.1.0.html`。桌面版用 Tauri 2 + 系统 WebView2，独立窗口、不写注册表，数据落在 `data/`；轻量版用系统浏览器，体积略小。

## 怎么用

把 TXT、EPUB、PDF、MOBI、AZW3、PRC、PDB、DOCX、ODT、HTML、FB2、MD、RTF、CBZ 拖进书架就能读。空书架可以点「先读示例书」看内置的五篇公版古文。阅读器支持分页和滚动、字号行距页边距、白天 / 夜晚 / 纸质 / 护眼、强调色、竖排、黑白模式。

选中正文可以划线、批注、加书签，或生成带朱砂印章的读书卡片（竖 3:4 / 方 1:1 / 横 16:9，图片只在本机画）。书架菜单能导出轻读包：一本书连划线、便签和进度打成一个 HTML 发给朋友；同一 Wi-Fi 下也能扫码传书到手机。听书默认用本地中文语音，在线音色需要自己配转发器和凭据。番茄钟、白噪音和专注统计在「我的」页。

| 读书卡片 | 年度报告 |
|---|---|
| ![读书卡片](docs/screenshots/12-card.webp) | ![阅读报告](docs/screenshots/13-report.webp) |

| 阅读器 | 书架 |
|---|---|
| ![阅读器](docs/screenshots/01-reader.webp) | ![书架](docs/screenshots/06-shelf.webp) |

## AI 助手

AI 助手能调用本机工具，围着整个书架干活：找书、分析剧情、生成读书卡片、按书检索和跳章、记笔记、改设置。写入类操作会先问一句，改完可以撤回。程序自带一个免费模型，不用注册也不用填密钥；要用别的服务商，在「设置 → AI 服务」填自己的密钥，密钥只存本机，导出设置或备份时也会一起带出去。

想要脚本终端和可编程的进阶能力，看北风阅读器：<https://github.com/jugu513/beifeng-reader>。

## 界面

外观和界面分开设置：调色在「外观」，骨架在「界面」，都在「设置 → 外观」下切换。界面方案有「经典」和「刊 · GAZETTE」两套，切换不用重启。设置面板顶部的下拉是场景预设（沉浸阅读 / 深夜护眼 / 纸感浅色 / 紧凑速读），选一个会同时套一组排版配色。阅读器点「更多 → 快捷设置」打开遥控器改常用项。

| 笔记统计 | 设置 |
|---|---|
| ![笔记统计](docs/screenshots/05-notes.webp) | ![设置](docs/screenshots/03-settings.webp) |

## Windows 绿色免安装版

解压后的目录：

```text
纸鸢V0.1.0/
├── 一键启动纸鸢.bat      双击启动，自带运行时
├── 诊断纸鸢.bat          查端口、运行时、服务和日志
├── 打开纸鸢.url          启动后自动生成，浏览器没弹出时双击
└── 程序/
    ├── 纸鸢V0.1.0.html
    ├── 纸鸢服务.py
    ├── 启动纸鸢.bat / 启动纸鸢.sh
    ├── 运行时/python/
    └── README.md / LICENSE / THIRD-PARTY-NOTICES.md / 图标…
```

`一键启动纸鸢.bat` 会清掉下载标记、起一个只绑 `127.0.0.1` 的本机服务、打开网页并开启同源转发器；不写注册表、不开机自启，关掉「纸鸢·本机服务」窗口就停。数据镜像到解压目录旁的 `data/`，清浏览器缓存后能自动恢复。想换数据目录，用环境变量 `ZHIYUAN_DATA_DIR` 或 `data-dir.txt`。

已有 Python 或 Node 的话，也可以直接双击 `程序/启动纸鸢.bat`。要桌面图标双击 `程序/创建桌面快捷方式.bat`，校验文件双击 `程序/校验文件.bat`，启动出问题双击最外层的 `诊断纸鸢.bat`。

从浏览器下载的 zip 会带 `Zone.Identifier`，触发 SmartScreen 提示。右键 zip → 属性 → 解除锁定后再解压，或首次双击时点「更多信息 → 仍要运行」；启动器也会自动清掉本目录的下载标记。

## Windows 桌面版

桌面版解压后是这样：

```text
纸鸢/
  纸鸢.exe                Tauri 2 + WebView2 窗口
  WebView2Loader.dll
  app/
    index.html           纸鸢单文件本体
    service.py           本机服务（自带 Python 运行时在 app/runtime/python/）
  data/                  书、进度、笔记、设置、WebView2 本地存储
  使用说明.md / README.md / LICENSE / THIRD-PARTY-NOTICES.md
```

双击 `纸鸢.exe` 启动，需要 Windows 10 1809+ / 11 和 Edge WebView2 Runtime（Win11 和多数 Win10 已预装）。不写注册表、不开机自启，关窗时内置服务一起退；数据目录可用 `ZHIYUAN_DATA_DIR` 改位置。桌面壳源码在 `desktop/tauri/`。

## 校验

```sh
md5sum 纸鸢V0.1.0.html
# 期望：27bc42270403403cd01ee8a461e77acd
wc -lc 纸鸢V0.1.0.html
# 期望：55545 行 / 3422616 字节
```

仓库根的 `纸鸢V0.1.0.html` 与 `index.html` 字节完全相同。

## 改代码

源码拆在 `dev/src/`（页面骨架、样式块和 190 段 JS），由工具拼回单文件；改代码的人编辑 `dev/src/`，使用者只拿成品。

```sh
node dev/tool/build.mjs          # 拼装成品
node dev/tool/selfcheck.mjs      # 构建 + 闸门 + 行为回归
node dev/tool/regress-gate.mjs   # 行为回归
node dev/tool/pack.mjs           # 打 Windows 绿色免安装版
node dev/tool/serve.mjs 8791     # 本地预览
```

架构说明见 [dev/docs/ARCHITECTURE.md](dev/docs/ARCHITECTURE.md)。

## 限制

没有云同步，换设备要拷 `data/` 或导出再导入。直接双击 HTML 时数据存在浏览器里，清缓存会丢；用启动器打开有目录镜像兜底。3.3 MB 的首屏解析在慢机器上要等一下。在线语音和在线音色需要转发器和自己的凭据，不配就用本地语音。问答配备免费模型，内置免费档不用注册也不填密钥，服务商会限流；介意正文外发可以在设置里停用问答。

## 反馈

问题开 [GitHub Issue](https://github.com/jugu513/Paper-Kites/issues/new)，或写信到 **bytelate@163.com**（程序里「我的 → 关于 → 联系作者」可直接打开邮件）。说清楚用的哪个包、系统与浏览器版本、怎么复现，最好带截图。

## 许可

MIT。留个出处就好，详见 [LICENSE](LICENSE) 与 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
