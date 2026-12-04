# 品牌图标

以下 AI Agent 图标于 2026-11-04 取得，用于在小岛上标识正在运行的 Agent：

| 文件 | 官网 | 原始资源 |
| --- | --- | --- |
| `claude-code.png` | [Claude](https://claude.ai/) | [官网 Apple Touch 图标](https://claude.ai/apple-touch-icon.png) |
| `codex.webp` | [ChatGPT / Codex](https://chatgpt.com/) | [官网 Apple Touch 图标](https://cdn.oaistatic.com/assets/apple-touch-icon-mz9nytnj.webp) |
| `deepseek.png` | [DeepSeek](https://www.deepseek.com/) | [官网 favicon](https://www.deepseek.com/favicon.ico)（225×225 PNG 转 180×180；浅色圆角底由界面 CSS 提供） |
| `workbuddy.png` | [WorkBuddy](https://www.workbuddy.cn/) | 2026-11-13 取自本机安装的 WorkBuddy 5.9.3 的应用磁贴图标（`Assets/Square44x44Logo.targetsize-256_altform-unplated.png`，256×256 缩小到 64×64） |

Claude 标识归 Anthropic 所有，OpenAI 标识归 OpenAI 所有，DeepSeek 标识归杭州深度求索所有，WorkBuddy 标识归腾讯所有。图标随应用打包，不在运行时请求远程图片。

以下插件市场图标于 2026-11-18 取得，统一做成方形磁贴（SVG），用于插件卡片与 Agent 会话：

| 文件 | 来源 |
| --- | --- |
| `kimi-code.svg` | [LobeHub Icons](https://github.com/lobehub/lobe-icons)（MIT）`kimi.svg`，白色标记配黑底 |
| `zcode.svg` | xiaotang-daozai `assets/ai-icons/zcode.svg`，改为方形深色底 |
| `cursor.svg` | LobeHub Icons `cursor.svg`，浅色标记配深色底 |
| `hermes.svg` | LobeHub Icons `nousresearch.svg`（Hermes Agent 由 Nous Research 出品），白色标记配黑底 |

以下图标于 2026-11-26 取自各产品官网，用于插件卡片、分组标题与小岛上的 Agent 会话。官网都未附单独的图标许可证：

| 文件 | 来源与处理 |
| --- | --- |
| `codebuddy.svg` | [CodeBuddy 官网](https://www.codebuddy.cn/) 的站点图标 <https://download.codebuddy.cn/web/website/83dd563b5dca63a0481155ad7d02b2e59064ac39/assets/logo.svg>，原样使用 |
| `antigravity.svg` | [Antigravity 官网](https://antigravity.google/) 的矢量站点图标 <https://antigravity.google/favicon.svg>，原样使用（自带随系统深浅色切换的圆形底） |
| `minimax.png` | [MiniMax Code 官网](https://code.minimax.io/) 的 Apple Touch 图标 <https://code.minimax.io/assets/logo/apple-touch_v2.png?v=5>（1024×1024）缩小到 128×128；官网没有提供 SVG 图标 |

没有自己品牌的功能插件（时间与天气、日历标记、护眼提醒、设备电量与音频）用本项目手绘的 SVG 应用图标，在 `src/assets/plugins/`。插件图标规则见 [插件设置归类规范](../../../docs/design/settings.md#插件设置归类规范长期)。

额度环中央使用 `marks/` 下的纯品牌标志（2026-11-26），不带 App 磁贴底板：Claude / Codex 分别取自 [LobeHub Icons 的 claude.svg](https://github.com/lobehub/lobe-icons/blob/master/packages/static-svg/icons/claude.svg) 和 [openai.svg](https://github.com/lobehub/lobe-icons/blob/master/packages/static-svg/icons/openai.svg)，MIT 许可证保存在 `marks/LICENSE-lobe-icons.txt`；Kimi Code / Z Code / Antigravity 从本目录原有 SVG 去除底板并收紧 viewBox。WorkBuddy 从 [官网 SVG](https://assets.workbuddy.cn/web/workbuddy/12e78bfff102e46c6565bcaf655f6d09f711cd97/assets/logo.svg) 移除背景与裁切，保留完整机器人标志。DeepSeek 取自 [LobeHub Icons 的 deepseek-color.svg](https://github.com/lobehub/lobe-icons/blob/master/packages/static-svg/icons/deepseek-color.svg)，MIT；保留蓝色主体，将内部中空部分填白，外部保持透明。Claude / Codex / WorkBuddy 的细笔画按小尺寸加实，Antigravity 移除模糊与半透明叠层，改用不透明渐变。纯色标志按岛屿文字颜色显示，彩色标志保留原色；不改会话列表和插件卡片的原始应用图标。

Kimi、Z Code（智谱）、Cursor（Anysphere）、Nous Research、CodeBuddy（腾讯）、Antigravity（Google）、MiniMax 的标识及相关权利归各自权利人所有，仅用于标识对应产品，不在运行时请求远程图片。
