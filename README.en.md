# Paper Kites (纸鸢)

> Offline Chinese reader, shipped as one ~3.3 MB HTML file.

Single HTML / Windows portable zip · no sign-up · works offline

Paper Kites puts a bookshelf, reader, notes, read-aloud, reading cards, yearly reading reports and an AI assistant into one ~3.3 MB HTML file. Copy it to a USB stick, send it to a friend, double-click to read. Books, progress, highlights and notes stay on your device by default; there is no built-in server address and no outbound path for your book text. For a private data folder and a local service, use the Windows portable zip and double-click the one-click launcher.

[中文说明](README.md)

## Downloads

| Way to open | File | Size | Notes |
|---|---|---|---|
| Windows portable (recommended) | [`V0.1.0-Windows-Green-Portable.zip`](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0-Windows-Green-Portable.zip) | 11.8 MB | Unzip and double-click `一键启动纸鸢.bat`; bundled Python runtime, no registry writes, data in `data/` beside the launcher |
| Single file | [`V0.1.0.html`](https://github.com/jugu513/Paper-Kites/releases/latest/download/V0.1.0.html) | 3.3 MB | Open in any modern browser; data stays in the browser |

## Features

- **Bookshelf** — TXT, EPUB, PDF, MOBI, AZW3, DOCX, HTML, FB2, Markdown, RTF, CBZ, PDB, ODT; progress, chapters, tags and grouping.
- **Reader** — paginated or scrolling, font size, line height, margins, light/dark/paper themes, accent colours, vertical text, grayscale.
- **Notes & cards** — highlights, margin notes, bookmarks, vocabulary; cinnabar-sealed reading cards in three layouts, rendered locally.
- **Read aloud** — local Chinese voices plus optional online voices; speed, sleep timer, background playback.
- **Reports & sharing** — yearly/monthly reading reports, light packs (one book with notes and progress), QR handoff over the same Wi-Fi.
- **Atmosphere** — focus timer, white noise, reading goals.
- **AI assistant** — calls local tools across the whole shelf: find books, analyse plots, generate reading cards, search and jump chapters, take notes, change settings with confirmation and undo. A built-in free model works out of the box; bring your own OpenAI-compatible endpoint in Settings if you prefer.
- **Data & repair** — two-panel workbench for backups, import, self-healing, logs and diagnostic reports.

![Reader](docs/screenshots/01-reader.webp)

For a programmable terminal and script-driven advanced operations, see Beifeng: <https://github.com/jugu513/beifeng-reader>.

## Windows portable zip

```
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

The one-click launcher clears download marks, starts a loopback-only service on `127.0.0.1`, opens your browser and enables the same-origin proxy. It writes nothing to the registry and stops when you close the "纸鸢·本机服务" window. Data is mirrored to `data/` beside the launcher; override the data root with `ZHIYUAN_DATA_DIR` or `data-dir.txt`.

## Verify your download

```bash
md5sum 纸鸢V0.1.0.html
# expected: 27bc42270403403cd01ee8a461e77acd
wc -lc 纸鸢V0.1.0.html
# expected: 55545 lines / 3422616 bytes
```

## Build from source

Editable source lives in `dev/src/` (template, CSS blocks, 190 JS segments and `LAYERS.json`); tools in `dev/tool/` rebuild and verify it.

```bash
node dev/tool/build.mjs          # assemble the single-file build
node dev/tool/selfcheck.mjs      # rebuild + gates + full regression suite
node dev/tool/regress-gate.mjs   # behaviour regression
node dev/tool/pack.mjs           # build the Windows portable zip
```

## Limitations

- Data is local by default; there is no cloud sync. Move devices by copying `data/` or exporting/importing a backup.
- Opening the HTML directly via `file://` keeps data in the browser, so clearing browser storage loses it. The launcher mirrors data to `data/` and restores it after a cache clear.
- Online TTS voices need a configured forwarder and your own credentials; otherwise local voices are used.
- Question-answering sends only the excerpt you choose to the provider you configure; the built-in free tier is rate-limited and can be disabled in settings.

## Feedback

Bugs and ideas: open a [GitHub Issue](https://github.com/jugu513/Paper-Kites/issues/new) or email **bytelate@163.com**. Include (1) which package, OS and browser version, (2) steps to reproduce or a screenshot, and (3) whether you launched via the launcher.

## License

MIT. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
