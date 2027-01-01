# Paper Kites (纸鸢)

An offline Chinese reader in one ~3.3 MB HTML file. Bookshelf, reading, notes, read-aloud, reading cards, yearly reports and an AI assistant are all inside; double-click to read, no network needed.

[中文说明](README.md)

## Downloads

| Build | File | How to use |
|---|---|---|
| Windows desktop | [V0.1.0-Windows-Green-Portable-Tauri.zip](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable-Tauri.zip) | Unzip, run `纸鸢.exe`; standalone window, ~13.9 MB, needs WebView2 |
| Windows portable | [V0.1.0-Windows-Green-Portable.zip](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable.zip) | Unzip, run `一键启动纸鸢.bat`; ~11.7 MB with bundled Python runtime, no registry writes |
| Single HTML | [V0.1.0.html](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0.html) | Open in a browser, ~3.3 MB, data stays in the browser |

Both Windows builds embed the same `纸鸢V0.1.0.html`. The desktop build uses Tauri 2 with system WebView2 and keeps data in `data/` beside the exe.

## Using it

Drag TXT, EPUB, PDF, MOBI, AZW3, PRC, PDB, DOCX, ODT, HTML, FB2, MD, RTF or CBZ onto the shelf. On an empty shelf, "先读示例书" loads five public-domain Chinese classics. The reader has paginated and scrolling modes, font, line height and margin controls, light / dark / paper / eye-care themes, accent colours, vertical text and grayscale.

Select text to highlight, annotate, bookmark or render a cinnabar-sealed reading card (3:4 portrait, 1:1 square, 16:9 wide; drawn locally). The shelf menu exports a light pack: one book with highlights, notes and progress as a single HTML file to send to a friend. Over the same Wi-Fi, "扫码传书" sends it to your phone. Read-aloud uses local Chinese voices by default; online voices need a forwarder and your own credentials. Focus timer, white noise and reading stats live on the "我的" page.

![Reader](docs/screenshots/01-reader.webp)

## AI assistant

The assistant calls local tools across the shelf: find books, analyse plots, generate reading cards, search and jump chapters, take notes, change settings. Write operations ask first and can be undone. The built-in free model needs no registration or key, but it is a shared quota that can be rate-limited or stop working; switch to your own provider in Settings → AI 服务. Keys stay on this machine; exports and backups leave them out unless you tick the "include AI keys and PIN" box.

## Interface

Colour and layout are separate: themes and accent colours under "外观", structural options under "界面", both in Settings → 外观. Two layout styles, "经典" and a print-editorial "刊 · GAZETTE", switch without restarting. A dropdown at the top of Settings applies scene presets. In the reader, "更多 → 快捷设置" opens a panel for common formatting options.

## Windows portable zip

```text
纸鸢V0.1.0/
├── 一键启动纸鸢.bat       double-click to start (bundled runtime)
├── 诊断纸鸢.bat           diagnose ports, runtime, service and logs
├── 打开纸鸢.url           generated after start; fallback shortcut
└── 程序/
    ├── 纸鸢V0.1.0.html
    ├── 纸鸢服务.py
    ├── 启动纸鸢.bat / 启动纸鸢.sh
    ├── 运行时/python/
    └── README.md / LICENSE / THIRD-PARTY-NOTICES.md / icon…
```

The launcher clears download marks, starts a loopback-only service on `127.0.0.1`, opens the browser and enables the same-origin proxy. It writes nothing to the registry and stops when you close the "纸鸢·本机服务" window. Data is mirrored to `data/` beside the launcher and restored if browser storage is cleared. Override the data root with `ZHIYUAN_DATA_DIR` or `data-dir.txt`.

With Python or Node already installed, `程序/启动纸鸢.bat` works too. `程序/创建桌面快捷方式.bat` adds a desktop shortcut, `程序/校验文件.bat` checks the file hash, and `诊断纸鸢.bat` diagnoses startup problems.

## Windows desktop build

```text
纸鸢/
  纸鸢.exe                Tauri 2 + WebView2 window
  WebView2Loader.dll
  app/
    index.html            the single-file app
    service.py            local service (bundled Python runtime in app/runtime/python/)
  data/                   books, progress, notes, settings, WebView2 storage
  使用说明.md / README.md / LICENSE / THIRD-PARTY-NOTICES.md
```

Requires Windows 10 1809+ / 11 and Microsoft Edge WebView2 Runtime. Nothing is written to the registry, no startup entry is added, and the local service exits with the window. Override the data root with `ZHIYUAN_DATA_DIR`. The shell source is in `desktop/tauri/`.

## Verify

```bash
md5sum 纸鸢V0.1.0.html
# expected: 33b06ec9a0da7ebc8081cdb4bbee851e
wc -lc 纸鸢V0.1.0.html
# expected: 56003 lines / 3449523 bytes
```

## Build from source

Editable source is in `dev/src/` (template, CSS blocks, 190 JS segments, `LAYERS.json`); tools in `dev/tool/` rebuild and verify it.

```bash
node dev/tool/build.mjs          # assemble the single-file build
node dev/tool/selfcheck.mjs      # rebuild + gates + regression suite
node dev/tool/regress-gate.mjs   # behaviour regression
node dev/tool/pack.mjs           # build the Windows portable zip
```

See [dev/docs/ARCHITECTURE.md](dev/docs/ARCHITECTURE.md).

## Limitations

No cloud sync; copy `data/` or export a backup when switching devices. Opening the HTML directly keeps data in the browser, so clearing browser storage loses it; the launcher mirrors data to `data/`. Online TTS voices need a forwarder and your own credentials, otherwise local voices are used. The built-in free model can be rate-limited or stop working; Q&A can be disabled in settings if you do not want text sent out.

## Related

For a programmable terminal and script-driven operations, see Beifeng: <https://github.com/jugu513/beifeng-reader>.

## Feedback

Open a [GitHub Issue](https://github.com/jugu513/Paper-Kites/issues/new) or email **bytelate@163.com** (also reachable from "我的 → 关于 → 联系作者" in the app). Include which build you used, OS and browser version, steps to reproduce and a screenshot if possible.

## Tip jar

If it helps, you can buy me a milk tea.

<img src="docs/assets/收款码.png" alt="WeChat QR" width="200"> <img src="docs/assets/收款码-支付宝.jpg" alt="Alipay QR" width="200">

## License

MIT. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
