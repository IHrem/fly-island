# 表情包

全局方向见 [DESIGN.md](../../DESIGN.md)。文件中转见 [file-shelf.md](./file-shelf.md)。

## 一句话

把图片拖到岛上，出来一张 240×240 方形透明底的 PNG，并且已经在剪贴板里——切到聊天窗口直接粘贴就能发。

## 入口

- 顶栏一个页面胶囊（`PageDot = "sticker"`，图标 `Smile`，和待办、借还、文件中转同一排），和其它胶囊一样可拖动排序、悬停放大、显示名字。旧的页面顺序里没有它，`normalizeOrder` 读回时补在末尾，老用户升级后也能看到。
- 设置 → 功能 → 表情包，一个开关（`stickerEnabled`，默认开）。关掉后岛上不显示入口，拖图片到岛上也不再被接管。
- 为什么不做浮层：一开始写过「拖到岛上就地弹卡片」，但文件和文件中转一样是通过窗口拖放拿到的，收起态弹浮层就要处理「浮层比岛大」和「拖拽结束的回调落空」两件事。改成**展开到表情包页**，和文件中转拖入时展开到货架一致，逻辑只有一份，岛的高度也照常由页面高度算出来。

## 拖放归谁（关键设计）

窗口只发一次拖放事件（`onDragDropEvent`，给的是**路径**，不是 `File`），所以只能有一个地方接。`windows/island/useIslandDrop.ts` 统一仲裁：

1. 文件货架**已经打开**时，拖进来的东西仍归货架——用户此时在归档，不在发表情。
2. 否则若**每个**路径都是图片，且表情包开着 → 归表情包，展开到表情包页。
3. 否则 → 归货架（和以前完全一样，非图片、混合拖拽行为不变）。
4. 两边都没开 → 不理。

`enter` 时记下这是谁的拖拽、并把岛恢复到原状的办法；`drop` 交给对应的一方；`leave` 复原（收起 / 贴边 / 回到原页面）。货架的「拖出再拖回」不算新文件，判断沿用 `isDraggingOut()`。

**为什么不能用 HTML 拖放**：Tauri 开着 `dragDropEnabled`（默认），文件拖放被系统层截获，webview 收不到 `dataTransfer.files`。原来的实现挂在 `onDrop` 上，在浏览器里能跑，在真机上永远不触发。面板里仍保留 HTML 拖放与「选择图片」按钮，供 web-demo 与无 Rust 环境使用，两条入口都进同一个控制器。

## 转换

`features/stickers/` 下：`stickerImage.ts`（纯函数，可单测）、`convertToSticker.ts`（解码 + 画布）、`useSticker.ts`（状态机）、`StickerPanel.tsx`（页面）。

- **解码在 webview**，不在 Rust：WebView2 是 Chromium，PNG / JPG / WebP / GIF / BMP / AVIF / SVG / ICO 都能解，`image` crate 反而要多开一堆 feature 且不支持 SVG、AVIF 要额外依赖。Rust 只负责剪贴板、读写文件和系统对话框。
- **比例**：最长边缩到 240，**不放大**（放大会糊）；居中画在 240×240 透明画布上，所以窄图两边留空，粘贴出去是规整的方块。
- **尺寸取 240**：微信自定义表情就是这个规格；聊天软件自己会再缩，做大没有意义。
- **EXIF 方向**：交给 webview 的默认 `image-orientation: from-image`，不重复实现。
- **单文件上限 48 MB**（`STICKER_MAX_SOURCE_BYTES`），Rust 侧同一数值，两道闸。
- TIFF / HEIC 明确不支持：两个 webview 都解不了，与其转出一张黑图不如直接说「不是支持的图片格式」。

## 动图

GIF / 动画 WebP / APNG 会识别出来（`ImageDecoder` 的帧数为准，失败时读容器标记 `NETSCAPE2.0` / `ANIM` / `acTL`），并且：

- 仍然给出**首帧**的方形 PNG，可以直接粘贴（很多场景就是要静图）。
- 结果卡片多一行说明和一个「复制动图文件」——剪贴板里的图片只带一帧，动画只能以**文件**形式发出去。Windows 用 `clipboard_win` 写 `CF_HDROP`，和文件中转「复制文件」同一条路径。

`ImageDecoder` 有个坑：`tracks` 在 `tracks.ready` 兑现之前读到的是 1 帧，动画会被当成静图。必须 `await tracks.ready`。

## 剪贴板

- 桌面端走 Rust `sticker_copy_image` → `screenshot::capture::copy_png_to_clipboard`（截图复制用的同一段 `arboard` 代码，只加了 `pub(crate)` 转出，没有第二份实现）。
- 浏览器演示没有 Rust，退回 `navigator.clipboard.write(ClipboardItem)`。
- 剪贴板写失败不当作转换失败：预览照常给，按钮停在「复制表情包」，用户可以再点一次或保存。

## 页面

空态、转换中、结果、失败四个状态；高度由 `stickerPageHeight()` 给出（空态 168 / 失败 184 / 结果 214 / 动图 244），岛照常按页面高度长。提示拆成两行（格式一行、规格一行），避免「最大 48」和「MB」被拆到两行。透明底用棋盘格衬出来，让人看得出哪里是透明的。结果卡片上的四个动作：复制（主）、保存 PNG、换一张、清空。

## 未验证

- **Rust 侧没在本机编译**：本机是 macOS，`clipboard_win` / `windows` crate 只在 Windows 上编。四个命令（`sticker_read_image`、`sticker_copy_image`、`sticker_copy_file`、`sticker_save_image`）照抄了 `todo_icon.rs` 与 `screenshot` 的既有写法，仍需在 Windows 上 `cargo build` 确认一次。
- **真机拖放没跑过**：拖放仲裁是照 `file-shelf` 的既有事件写的，但「拖图片到收起态的岛」这条路径只能在装 Rust 的 Windows 机器上验。
- 浏览器里验过：空态、真实 PNG 转换并复制（240×240、透明棋盘格正常）、动图识别与「复制动图文件」按钮、中英文两种排版、减弱动效。
