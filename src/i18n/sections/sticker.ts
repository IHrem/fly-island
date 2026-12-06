/**
 * The sticker page: a picture dropped on the island comes back as a square, transparent PNG
 * already on the clipboard. The limit and the side are passed in rather than written into the
 * sentences, so the numbers live in stickerImage.ts alone.
 */
export type StickerText = {
  title: string;
  /** The header dot's tip and the settings switch. */
  pageName: string;
  emptyTitle: string;
  /** The formats taken, on a line of its own so the lists never wrap mid-word. */
  emptyFormats: string;
  /** Under it: the square, the transparency and the source size limit. */
  emptyLimits: (maxMegabytes: number, side: number) => string;
  pick: string;
  working: (name: string) => string;
  copy: string;
  copied: string;
  save: string;
  replace: string;
  clear: string;
  animated: string;
  animatedHint: string;
  copyAnimatedFile: string;
  animatedFileCopied: string;
  unsupported: (name: string) => string;
  tooLarge: (name: string) => string;
  decodeFailed: (name: string) => string;
};

export const zhCN: StickerText = {
  title: "表情包",
  pageName: "表情包",
  emptyTitle: "把图片拖到岛上，变成表情包",
  emptyFormats: "PNG · JPG · WebP · GIF · BMP · AVIF · SVG",
  emptyLimits: (maxMegabytes, side) => `${side}×${side} 方形，透明底，最大 ${maxMegabytes} MB`,
  pick: "选择图片",
  working: (name) => `正在转换 ${name}…`,
  copy: "复制表情包",
  copied: "已复制，去聊天窗口粘贴",
  save: "保存 PNG",
  replace: "换一张",
  clear: "清空",
  animated: "动图",
  animatedHint: "动图粘贴只会发出第一帧，要保留动画请复制原文件",
  copyAnimatedFile: "复制动图文件",
  animatedFileCopied: "已复制原文件",
  unsupported: (name) => `${name} 不是支持的图片格式`,
  tooLarge: (name) => `${name} 太大了，换一张小一点的`,
  decodeFailed: (name) => `${name} 读不出来，可能已损坏`,
};

export const en: StickerText = {
  title: "Stickers",
  pageName: "Stickers",
  emptyTitle: "Drop a picture on the island to make a sticker",
  emptyFormats: "PNG · JPG · WebP · GIF · BMP · AVIF · SVG",
  emptyLimits: (maxMegabytes, side) => `${side}×${side} square, transparent, up to ${maxMegabytes} MB`,
  pick: "Choose a picture",
  working: (name) => `Turning ${name} into a sticker…`,
  copy: "Copy sticker",
  copied: "Copied, paste it in a chat",
  save: "Save PNG",
  replace: "Another picture",
  clear: "Clear",
  animated: "animated",
  animatedHint: "A pasted animation loses its frames; copy the file to keep them",
  copyAnimatedFile: "Copy the animated file",
  animatedFileCopied: "Original file copied",
  unsupported: (name) => `${name} is not a supported picture`,
  tooLarge: (name) => `${name} is too large, try a smaller one`,
  decodeFailed: (name) => `${name} could not be read, it may be damaged`,
};
