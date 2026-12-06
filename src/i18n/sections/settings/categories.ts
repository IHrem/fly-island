export type SettingsCategoriesText = {
  label: string;
  groups: {
    basics: string;
    features: string;
    agents: string;
  };
  general: string;
  appearance: string;
  shortcuts: string;
  todos: string;
  translation: string;
  /** The file shelf's own page. */
  shelf: string;
  /** The sticker page. */
  sticker: string;
  /** The AI Agent group's pages. */
  agents: string;
  agentConnect: string;
  plugins: string;
  about: string;
};

export const zhCN: SettingsCategoriesText = {
  label: "设置分类",
  groups: {
    basics: "基础",
    features: "功能",
    agents: "AI Agent",
  },
  general: "通用",
  appearance: "外观",
  shortcuts: "快捷键",
  todos: "待办",
  translation: "翻译",
  shelf: "文件中转",
  sticker: "表情包",
  agents: "AI 会话",
  agentConnect: "接入 AI 工具",
  plugins: "插件",
  about: "关于",
};

export const en: SettingsCategoriesText = {
  label: "Settings categories",
  groups: {
    basics: "Basics",
    features: "Features",
    agents: "AI Agent",
  },
  general: "General",
  appearance: "Appearance",
  shortcuts: "Shortcuts",
  todos: "Todos",
  translation: "Translation",
  shelf: "File shelf",
  sticker: "Stickers",
  agents: "AI sessions",
  agentConnect: "Connect AI tools",
  plugins: "Plugins",
  about: "About",
};
