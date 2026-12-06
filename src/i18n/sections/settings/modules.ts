export type SettingsModulesText = {
  title: string;
  hint: string;
  todo: string;
  borrow: string;
  agents: string;
  shelf: string;
  sticker: string;
  translation: string;
};

export const zhCN: SettingsModulesText = {
  title: "功能开关",
  hint: "关闭后，岛上不再显示这个功能的入口，后台也停止运行；已有数据会保留。",
  todo: "启用待办",
  borrow: "启用物品借还",
  agents: "启用 AI Agent 状态灯",
  shelf: "启用文件中转",
  sticker: "启用表情包",
  translation: "启用快捷翻译",
};

export const en: SettingsModulesText = {
  title: "Module",
  hint: "When off, the island hides this module and stops its background work. Your data is kept.",
  todo: "Enable todos",
  borrow: "Enable borrowed items",
  agents: "Enable the AI Agent status light",
  shelf: "Enable the file shelf",
  sticker: "Enable stickers",
  translation: "Enable quick translation",
};
