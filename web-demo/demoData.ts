// Localized sample content for the website demo. The promo track and file examples are shared
// with the README screenshots. The tour types the strings under `tour`.
export type DemoLanguage = "zh" | "en";

export const demoData = {
  zh: {
    sessions: [
      { title: "重做官网首页", cwd: "D:\\Projects\\fly-island-website", message: "正在把真实的小岛放进官网…" },
      { title: "修复剪贴板图片预览", cwd: "D:\\Projects\\fly-island", message: "已修复，回归页全部通过。" },
      { title: "整理 3.5 发布说明", cwd: "D:\\Projects\\fly-island", message: "草稿写好了，要我按版本号提交吗？" },
    ],
    todos: ["整理下个版本的需求", "回复设计评审邮件", "给官网换上新截图"],
    translation: { offline: "官网演示不连接翻译服务。安装后，这里显示真实的译文。" },
    tour: {
      todo: "给官网录一段演示",
      borrow: "投影仪，1，张三",
      search: "PDF",
      translate: "常用的，就在上方",
      translated: "Your essentials, up top",
    },
  },
  en: {
    sessions: [
      { title: "Redesign the website hero", cwd: "D:\\Projects\\fly-island-website", message: "Putting the real island on the website…" },
      { title: "Fix clipboard image previews", cwd: "D:\\Projects\\fly-island", message: "Fixed. Every regression page passes." },
      { title: "Draft the 3.5 release notes", cwd: "D:\\Projects\\fly-island", message: "The draft is ready. Commit it under the version tag?" },
    ],
    todos: ["Scope the next release", "Reply to the design review", "New screenshots for the website"],
    translation: { offline: "The website demo isn't connected to a translation service. Once installed, the real translation shows here." },
    tour: {
      todo: "Record a demo for the website",
      borrow: "Projector, 1, Alex",
      search: "PDF",
      translate: "Your essentials, up top",
      translated: "常用的，就在上方",
    },
  },
} satisfies Record<DemoLanguage, unknown>;

export type DemoContent = (typeof demoData)[DemoLanguage];
