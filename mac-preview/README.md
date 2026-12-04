# Mac 预览版

在 Mac 上以原生窗口看一眼小岛的界面。**这不是能用的 App**：没有原生后端，所有数据都是
`web-demo/mocks.ts` 编出来的（假消息、假音乐、假待办），界面上的每个操作都不会真的作用于系统。

它的用途只有一个——在 Mac 上看看这个界面长什么样、交互是什么手感，不必开 Windows 虚拟机。

## 怎么来的

`web-demo/` 本来就是官网用的在线演示：真的 `IslandApp`，原生侧换成 JS 的 mock。这里只是把
那份构建产物（`dist-web-demo/`）塞进一个 Tauri 窗口，窗口透明、无边框、置顶，和 Windows 上
那个岛看起来一样。

## 构建

需要 Xcode Command Line Tools 和 Rust。

```bash
pnpm install                 # 根目录，提供 tauri CLI
pnpm build:web-demo          # 生成 dist-web-demo/
cd mac-preview
../node_modules/.bin/tauri build
```

产物：`mac-preview/src-tauri/target/release/bundle/macos/fly-island preview.app`

首次编译要拉 Tauri 的依赖，约 5–10 分钟；之后改动只重编这个壳，几十秒。

## 打开与关闭

双击 `.app`，或：

```bash
open "mac-preview/src-tauri/target/release/bundle/macos/fly-island preview.app"
```

窗口无边框、置顶，所以没有关闭按钮，退出用 **Cmd + Q**。

窗口固定 1100×640（主程序靠原生侧实时调整窗口尺寸，预览版没有这半边）。岛屿居中偏上，
四周的透明区域仍然会吃掉鼠标点击，这是固定尺寸窗口的代价——真机上那个岛是窗口贴合内容大小。

## 为什么不能直接用 Mac 打包出真正的 App

主程序的原生层整个是 Windows 的，`src-tauri/` 里没有任何 macOS 分支：

- `win32/` 52 个文件、6,150 行（DWM 圆角与毛玻璃、桌面复制、剪贴板、注册表、Job 对象）
- 114 个文件直接调 `windows` crate
- 前端调用的 228 个原生命令全部依赖 Windows API
- 微信 / QQ 消息捕获走 Windows UI Automation 和通知数据库，macOS 没有对应机制
- OCR 用 WinRT `Media.Ocr`，毛玻璃用 DWM，密码存 Windows 凭据管理器

真要移植，是把这半边重写一遍，不是加个 CI job。这个预览版绕开的正是那半边。
