# 纸鸢桌面壳（Tauri 2）

Windows 绿色免安装版用的桌面壳。它只负责起内置服务、开 WebView2 窗口、管理数据目录和退出清理，不改变 `纸鸢V0.1.0.html` 的应用逻辑。

目录布局（与绿色包内一致）：

```
纸鸢/
  纸鸢.exe                  本壳编译产物
  WebView2Loader.dll        WebView2 加载器
  app/
    index.html             纸鸢单文件本体
    service.py             纸鸢服务.py
    runtime/python/        自带 Python 3.12 运行时
  data/                    书、进度、笔记、设置、WebView2 本地存储
```

启动顺序：解析数据目录（`ZHIYUAN_DATA_DIR` → `app/data-dir.txt` → `exe/data`）→ 检查 `data/app-data` 可写 → 单实例检查 → 分配回环端口 → 启动 `app/runtime/python/python.exe app/service.py <port> <html> <appdir>` → 轮询 `/api/boot` 直到 `mode: dir` → 打开 `http://127.0.0.1:<port>/index.html`，WebView2 用户目录设为 `data/app-data`。子进程挂在 Windows Job Object 上，父进程退出或崩溃时一起结束；页面调 `/api/ctl/quit` 时窗口随服务退出。

编译：

```bash
./build-windows.sh    # 需要 Rust + x86_64-pc-windows-gnu + mingw-w64
```

产物 `zhiyuan-desktop.exe` 改名为 `纸鸢.exe`，连同 `WebView2Loader.dll` 放进绿色包根目录。图标用仓库根的 `纸鸢.ico`。
