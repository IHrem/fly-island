import { Check, Copy, Download, ImagePlus, RotateCcw, Smile } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useTranslation } from "../../i18n";
import { useSticker, type StickerController } from "./useSticker";
import { STICKER_MAX_SOURCE_BYTES, STICKER_SIZE } from "./stickerImage";
import "./StickerPanel.css";

/** An object URL for the picture, replaced and released as the picture changes. */
function usePreviewUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);

  return url;
}

/**
 * The sticker page: drop a picture on the island and it comes back as a square, transparent PNG
 * already on the clipboard, ready to paste into a chat. The conversion happens once per drop; the
 * page then keeps the result for a second copy, a save, or another picture.
 *
 * A drop reaches this page two ways. On the desktop the island takes the drop itself
 * (windows/island/useIslandDrop.ts) and hands the paths down, because the window receives files as
 * paths rather than as a drop event. In the browser demo there is no such channel, so the page
 * also takes a plain file drop and offers a picker; both end in the same controller.
 */
export function StickerPanel({ controller, isDropTarget }: {
  controller?: StickerController;
  /** A picture is being dragged over the island. */
  isDropTarget: boolean;
}) {
  const t = useTranslation();
  const own = useSticker();
  const sticker = controller ?? own;
  const { view } = sticker;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const preview = usePreviewUrl(view.phase === "ready" ? view.draft.png : null);

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = [...event.dataTransfer.files][0];
    if (file) void sticker.takeFile(file);
  };

  const pick = () => inputRef.current?.click();

  const failureText = (failure: "unsupported" | "too-large" | "decode-failed", name: string) => {
    if (failure === "unsupported") return t.sticker.unsupported(name);
    if (failure === "too-large") return t.sticker.tooLarge(name);
    return t.sticker.decodeFailed(name);
  };

  const megabyteLimit = STICKER_MAX_SOURCE_BYTES / 1024 / 1024;

  return (
    <section
      className="sticker-page"
      aria-label={t.sticker.title}
      data-dropping={dragging || isDropTarget || undefined}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,image/svg+xml,image/x-icon"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void sticker.takeFile(file);
          event.target.value = "";
        }}
      />

      {view.phase === "idle" && (
        <button type="button" className="sticker-page__invite" onClick={pick}>
          <span className="sticker-page__art" aria-hidden>
            <Smile size={26} strokeWidth={1.6} />
          </span>
          <span className="sticker-page__copy">
            <span className="sticker-page__title">{t.sticker.emptyTitle}</span>
            <span className="sticker-page__hint">{t.sticker.emptyFormats}</span>
            <span className="sticker-page__hint">{t.sticker.emptyLimits(megabyteLimit, STICKER_SIZE)}</span>
          </span>
        </button>
      )}

      {view.phase === "working" && (
        <div className="sticker-page__working" role="status">
          <span className="sticker-page__spinner" aria-hidden />
          <span>{t.sticker.working(view.sourceName)}</span>
        </div>
      )}

      {view.phase === "error" && (
        <div className="sticker-page__error" role="alert">
          <p>{failureText(view.failure, view.sourceName)}</p>
          <div className="sticker-page__actions">
            <button type="button" className="sticker-page__button" onClick={pick}>
              <ImagePlus size={13} aria-hidden />
              <span>{t.sticker.replace}</span>
            </button>
            <button type="button" className="sticker-page__button" onClick={sticker.reset}>
              <RotateCcw size={13} aria-hidden />
              <span>{t.sticker.clear}</span>
            </button>
          </div>
        </div>
      )}

      {view.phase === "ready" && (
        <div className="sticker-page__ready">
          <div className="sticker-page__result">
            <span className="sticker-page__frame" aria-hidden>
              {preview && <img className="sticker-page__preview" src={preview} alt="" />}
            </span>
            <div className="sticker-page__details">
              <span className="sticker-page__meta">
                {view.draft.width}×{view.draft.height} · PNG
                {view.draft.animated ? ` · ${t.sticker.animated}` : ""}
              </span>
              <div className="sticker-page__actions">
                <button
                  type="button"
                  className="sticker-page__button sticker-page__button--primary"
                  onClick={() => void sticker.copy()}
                >
                  {view.copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  <span>{view.copied ? t.sticker.copied : t.sticker.copy}</span>
                </button>
                <button
                  type="button"
                  className="sticker-page__button sticker-page__button--icon"
                  aria-label={t.sticker.save}
                  title={t.sticker.save}
                  onClick={() => void sticker.save()}
                >
                  <Download size={13} aria-hidden />
                </button>
                <button
                  type="button"
                  className="sticker-page__button sticker-page__button--icon"
                  aria-label={t.sticker.replace}
                  title={t.sticker.replace}
                  onClick={pick}
                >
                  <ImagePlus size={13} aria-hidden />
                </button>
                <button
                  type="button"
                  className="sticker-page__button sticker-page__button--icon"
                  aria-label={t.sticker.clear}
                  title={t.sticker.clear}
                  onClick={sticker.reset}
                >
                  <RotateCcw size={13} aria-hidden />
                </button>
              </div>
            </div>
          </div>
          {view.draft.animated && (
            <div className="sticker-page__animated">
              <span>{t.sticker.animatedHint}</span>
              <button type="button" className="sticker-page__link" onClick={() => void sticker.copySourceFile()}>
                {view.fileCopied ? t.sticker.animatedFileCopied : t.sticker.copyAnimatedFile}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
