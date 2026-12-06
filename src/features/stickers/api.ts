import { invoke, isTauri } from "@tauri-apps/api/core";

/**
 * The parts of a sticker that leave the webview: reading the dropped file off the disk, and
 * putting the finished PNG on the clipboard, on the disk, or (for an animated sticker) the
 * original file on the clipboard. In the browser demo there is no Rust side, so each call has a
 * web equivalent and the page still works.
 */

/** 与 src-tauri/src/stickers/mod.rs 中的 StickerSource 对应。 */
export type StickerSourcePayload = {
  name: string;
  /** The type the file's own bytes declare, e.g. `image/gif`; `application/octet-stream` if unknown. */
  mime: string;
  /** The file's bytes, base64. */
  base64: string;
};

export function readStickerSource(path: string) {
  return invoke<StickerSourcePayload>("sticker_read_image", { path });
}

/** A payload's bytes as the blob the webview can decode. */
export function stickerBlobOf(payload: StickerSourcePayload): Blob {
  const binary = atob(payload.base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: payload.mime });
}

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      // The reader hands back a data URL; the command wants the bytes alone.
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(blob);
  });
}

/** Writes a PNG to the clipboard so that it can be pasted into a chat as a picture. */
export async function copyStickerImage(png: Blob): Promise<boolean> {
  if (isTauri()) {
    try {
      await invoke("sticker_copy_image", { png: await base64Of(png) });
      return true;
    } catch {
      return false;
    }
  }
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Puts the animated original on the clipboard as a file: pasting an animation only survives that
 * way, because an image on the clipboard carries its first frame alone.
 */
export async function copyStickerFile(path: string): Promise<boolean> {
  if (!isTauri()) return false;
  try {
    await invoke("sticker_copy_file", { path });
    return true;
  } catch {
    return false;
  }
}

/** Saves the PNG where the user says; returns the path, or null when they cancelled. */
export async function saveStickerImage(png: Blob, fileName: string): Promise<string | null> {
  if (isTauri()) {
    try {
      return await invoke<string | null>("sticker_save_image", { png: await base64Of(png), fileName });
    } catch {
      return null;
    }
  }
  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
  return fileName;
}
