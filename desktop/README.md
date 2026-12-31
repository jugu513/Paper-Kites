# 纸鸢桌面版

Windows 原生桌面绿色免安装版的壳工程，源码在 [tauri/](tauri/)。

用 Tauri 2 + 系统 WebView2 打开独立窗口，本机服务由随包携带的 Python 运行时跑 `纸鸢服务.py`，页面就是仓库根的 `纸鸢V0.1.0.html`，逻辑一字不改。

```text
desktop/
  tauri/
    src/main.rs            壳：单实例、数据目录、起服务、关窗清理
    tauri.conf.json        窗口与标识
    icons/icon.ico         应用图标
    pkg/                   桌面包内 README / 使用说明 / data 说明模板
    build-windows.sh       交叉编译脚本
```

编译：`cd desktop/tauri && ./build-windows.sh`（需要 Rust + `x86_64-pc-windows-gnu` + mingw-w64），产物改名 `纸鸢.exe` 后与 `WebView2Loader.dll`、`app/`、`data/` 一起组装成 `dist/纸鸢V0.1.0-Desktop-Tauri.zip`。

历史：早先的 Electron 桌面版（`main.cjs` / `service.cjs` / `electron-builder.yml` 等）已随 Tauri 版上线移除，不再维护。
