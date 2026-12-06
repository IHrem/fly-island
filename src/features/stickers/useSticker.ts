import { useCallback, useRef, useState } from "react";
import { copyStickerFile, copyStickerImage, readStickerSource, saveStickerImage, stickerBlobOf } from "./api";
import { convertToSticker, type StickerDraft } from "./convertToSticker";
import { fileNameOf, type StickerFailure } from "./stickerImage";

/**
 * The sticker page's one piece of state: what was dropped, what came of it, and whether the
 * result has reached the clipboard yet. A drop is converted and copied in one step, because a
 * sticker is made to be sent; the page then offers to copy it again, save it, or take another.
 */

export type StickerView =
  | { phase: "idle" }
  | { phase: "working"; sourceName: string }
  | { phase: "ready"; draft: StickerDraft; copied: boolean; savedAs: string | null; fileCopied: boolean }
  | { phase: "error"; failure: StickerFailure; sourceName: string };

export type StickerController = {
  view: StickerView;
  /** A drop of paths from the desktop, the first picture among them wins. */
  takePaths: (paths: readonly string[]) => Promise<void>;
  /** A file the webview itself handed over (the page's picker, or the browser demo). */
  takeFile: (file: File) => Promise<void>;
  copy: () => Promise<void>;
  /** Puts the animated original on the clipboard as a file, the only way an animation is sent. */
  copySourceFile: () => Promise<void>;
  save: () => Promise<void>;
  reset: () => void;
};

/**
 * The page's height for what it shows. The island sizes itself around the card, so a result with
 * its preview and actions is taller than the invitation, and an animated sticker adds a line.
 */
export function stickerPageHeight(view: StickerView): number {
  if (view.phase === "ready") return view.draft.animated ? 244 : 214;
  if (view.phase === "error") return 184;
  return 168;
}

export function useSticker(): StickerController {
  const [view, setView] = useState<StickerView>({ phase: "idle" });
  // The newest conversion wins: an earlier one that lands late is dropped, not shown.
  const requestRef = useRef(0);
  const draftRef = useRef<StickerDraft | null>(null);

  const run = useCallback(async (sourceName: string, load: () => Promise<StickerDraft | { failure: StickerFailure }>) => {
    requestRef.current += 1;
    const request = requestRef.current;
    draftRef.current = null;
    setView({ phase: "working", sourceName });
    const result = await load();
    if (request !== requestRef.current) return;
    if ("failure" in result) {
      setView({ phase: "error", failure: result.failure, sourceName });
      return;
    }
    draftRef.current = result;
    const copied = await copyStickerImage(result.png);
    if (request !== requestRef.current) return;
    setView({ phase: "ready", draft: result, copied, savedAs: null, fileCopied: false });
  }, []);

  const takePaths = useCallback(async (paths: readonly string[]) => {
    // The window hands over paths; the bytes come from Rust, which the webview cannot read.
    const path = paths[0];
    if (!path) return;
    await run(fileNameOf(path), async () => {
      try {
        const payload = await readStickerSource(path);
        const converted = await convertToSticker({ blob: stickerBlobOf(payload), name: payload.name, path });
        return converted;
      } catch {
        return { failure: "decode-failed" as const };
      }
    });
  }, [run]);

  const takeFile = useCallback(async (file: File) => {
    await run(file.name, () => convertToSticker({ blob: file, name: file.name, path: null }));
  }, [run]);

  const copy = useCallback(async () => {
    const draft = draftRef.current;
    if (!draft) return;
    const copied = await copyStickerImage(draft.png);
    setView((current) => (current.phase === "ready" && draftRef.current === draft ? { ...current, copied } : current));
  }, []);

  const copySourceFile = useCallback(async () => {
    const draft = draftRef.current;
    if (!draft?.sourcePath) return;
    const fileCopied = await copyStickerFile(draft.sourcePath);
    setView((current) => (current.phase === "ready" && draftRef.current === draft ? { ...current, fileCopied } : current));
  }, []);

  const save = useCallback(async () => {
    const draft = draftRef.current;
    if (!draft) return;
    const savedAs = await saveStickerImage(draft.png, draft.name);
    setView((current) => (current.phase === "ready" && draftRef.current === draft ? { ...current, savedAs } : current));
  }, []);

  const reset = useCallback(() => {
    requestRef.current += 1;
    draftRef.current = null;
    setView({ phase: "idle" });
  }, []);

  return { view, takePaths, takeFile, copy, copySourceFile, save, reset };
}
