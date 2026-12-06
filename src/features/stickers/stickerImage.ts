/**
 * The sticker conversion's arithmetic and file sniffing, kept away from the DOM so it can be
 * tested: which files are stickers at all, how a picture fits a square, and whether a file is
 * animated (an animated sticker cannot be sent as an image, only as a file).
 */

/** The sticker's side: Chinese chat apps show a custom sticker at about this size. */
export const STICKER_SIZE = 240;

/** Past this, a dropped file is more likely a mistake than a sticker. */
export const STICKER_MAX_SOURCE_BYTES = 48 * 1024 * 1024;

/** Formats the island takes in. The webview decodes every one of them. */
export type StickerFormat = "png" | "jpeg" | "webp" | "gif" | "bmp" | "avif" | "svg" | "ico";

const FORMATS_BY_EXTENSION: Readonly<Record<string, StickerFormat>> = {
  png: "png",
  apng: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  jpe: "jpeg",
  jfif: "jpeg",
  webp: "webp",
  gif: "gif",
  bmp: "bmp",
  dib: "bmp",
  avif: "avif",
  svg: "svg",
  ico: "ico",
  cur: "ico",
};

const FORMATS_BY_MIME: Readonly<Record<string, StickerFormat>> = {
  "image/png": "png",
  "image/apng": "png",
  "image/jpeg": "jpeg",
  "image/pjpeg": "jpeg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/x-bmp": "bmp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "image/ico": "ico",
};

/**
 * The extension's format, or null. A dropped file is judged by its extension first: the drag
 * carries a path, not a MIME type, and an extension is what a person recognizes anyway.
 */
export function stickerFormatOf(name: string, mime?: string): StickerFormat | null {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const byExtension = FORMATS_BY_EXTENSION[extension];
  if (byExtension) return byExtension;
  // A file without a usable extension still gets a chance if the caller knows its type.
  return mime ? (FORMATS_BY_MIME[mime.toLowerCase()] ?? null) : null;
}

/** The last segment of a path, on either separator. */
export function fileNameOf(path: string): string {
  return path.split(/[\\/]/).pop() ?? "";
}

/** Whether a dropped path names a picture the island converts. */
export function isStickerPath(path: string): boolean {
  return stickerFormatOf(fileNameOf(path)) !== null;
}

/** Whether every dropped path is a picture: what decides whether a drop goes to the stickers. */
export function areStickerPaths(paths: readonly string[]): boolean {
  return paths.length > 0 && paths.every(isStickerPath);
}

export type StickerBox = { width: number; height: number };

/**
 * The picture scaled down to fit a `size` square, keeping its proportions. A picture smaller than
 * the square is left alone: blowing it up would only make it soft.
 */
export function fitSticker({ width, height }: StickerBox, size = STICKER_SIZE): StickerBox {
  if (width <= 0 || height <= 0) return { width: size, height: size };
  const scale = Math.min(1, size / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Where a fitted picture sits on the transparent square, so that it is centred. */
export function centeredOnSquare({ width, height }: StickerBox, size = STICKER_SIZE) {
  return {
    x: Math.round((size - Math.min(size, width)) / 2),
    y: Math.round((size - Math.min(size, height)) / 2),
    side: size,
  };
}

/** A sticker's file name: the source's stem, with the sticker's own extension. */
export function stickerNameFor(sourceName: string): string {
  const stem = fileNameOf(sourceName).replace(/\.[^.]+$/, "").trim();
  return `${stem || "sticker"}.png`;
}

/** First index of `needle` in `haystack`, or -1. */
function indexOfBytes(haystack: Uint8Array, needle: string): number {
  const pattern = [...needle].map((character) => character.charCodeAt(0));
  const last = haystack.length - pattern.length;
  for (let start = 0; start <= last; start += 1) {
    let matched = true;
    for (let offset = 0; offset < pattern.length; offset += 1) {
      if (haystack[start + offset] !== pattern[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return start;
  }
  return -1;
}

/**
 * Whether the file holds more than one frame. The webview's `ImageDecoder` answers exactly and is
 * asked first (convertToSticker.ts); this reads the container's animation marker instead, so the
 * answer survives where `ImageDecoder` is missing and can be tested without a browser.
 */
export function sniffAnimated(bytes: Uint8Array, format: StickerFormat): boolean {
  if (format === "gif") return indexOfBytes(bytes, "NETSCAPE2.0") >= 0;
  if (format === "webp") return indexOfBytes(bytes, "ANIM") >= 0;
  if (format === "png") return indexOfBytes(bytes, "acTL") >= 0;
  return false;
}

/** Why a drop did not become a sticker; the page turns each into a sentence. */
export type StickerFailure = "unsupported" | "too-large" | "decode-failed";
