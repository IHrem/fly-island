const IMAGE_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "webp", "gif", "bmp", "avif", "svg", "ico", "tiff", "tif",
]);

/** Returns true for mainstream image MIME types or file extensions. */
export function isSupportedImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_EXTENSIONS.has(ext);
}

export type StickerResult = {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  name: string;
};

/**
 * Decodes any browser-supported image file, scales it proportionally to fit within
 * `maxSize × maxSize` (default 240px), and exports a transparent PNG sticker.
 */
export async function convertImageToSticker(file: File, maxSize = 240): Promise<StickerResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Unsupported or corrupted image"));
      el.src = url;
    });

    const srcW = img.naturalWidth || maxSize;
    const srcH = img.naturalHeight || maxSize;
    const scale = Math.min(1, maxSize / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("Failed to encode sticker PNG"));
      }, "image/png");
    });

    const dataUrl = canvas.toDataURL("image/png");
    const baseName = file.name.replace(/\.[^.]+$/, "") || "sticker";
    return { blob, dataUrl, width, height, name: `${baseName}-sticker.png` };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Copies the PNG sticker to the system clipboard so it can be pasted directly into chat apps. */
export async function copyStickerToClipboard(blob: Blob): Promise<boolean> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}
