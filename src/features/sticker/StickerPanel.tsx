import { Check, Copy, Download, ImagePlus, RotateCcw, Smile } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { convertImageToSticker, copyStickerToClipboard, isSupportedImageFile, type StickerResult } from "./convertToSticker";
import "./StickerPanel.css";

export function StickerPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [sticker, setSticker] = useState<StickerResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File | undefined) => {
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      setError("请使用主流图片格式（PNG / JPG / WebP / GIF / BMP / AVIF / SVG 等）");
      return;
    }
    try {
      setError(null);
      const result = await convertImageToSticker(file);
      const ok = await copyStickerToClipboard(result.blob);
      setSticker(result);
      setCopied(ok);
    } catch {
      setError("图片解析失败，请尝试其他图片");
    }
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    void processFile([...(event.dataTransfer?.files ?? [])][0]);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void processFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleCopy = async () => {
    if (!sticker) return;
    const ok = await copyStickerToClipboard(sticker.blob);
    setCopied(ok);
  };

  const handleDownload = () => {
    if (!sticker) return;
    const link = document.createElement("a");
    link.href = sticker.dataUrl;
    link.download = sticker.name;
    link.click();
  };

  return (
    <section
      className="sticker-panel"
      aria-label="表情包转换"
      data-dragging={dragging || undefined}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,.svg,.ico,.tiff,.tif"
        hidden
        onChange={handleFileChange}
      />

      {!sticker
        ? (
          <button type="button" className="sticker-panel__dropzone" onClick={() => inputRef.current?.click()}>
            <Smile size={22} className="sticker-panel__icon" aria-hidden />
            <span className="sticker-panel__title">拖入图片或点击选择</span>
            <span className="sticker-panel__hint">自动转为 240×240 PNG 表情包并复制</span>
          </button>
        )
        : (
          <div className="sticker-panel__result">
            <img className="sticker-panel__preview" src={sticker.dataUrl} alt={sticker.name} />
            <div className="sticker-panel__details">
              <span className="sticker-panel__meta">{sticker.width}×{sticker.height} PNG</span>
              <div className="sticker-panel__actions">
                <button type="button" className="sticker-panel__btn sticker-panel__btn--primary" onClick={handleCopy}>
                  {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                  <span>{copied ? "已复制，可粘贴发送" : "复制表情包"}</span>
                </button>
                <button type="button" className="sticker-panel__btn" onClick={handleDownload} aria-label="保存 PNG">
                  <Download size={12} aria-hidden />
                </button>
                <button type="button" className="sticker-panel__btn" onClick={() => inputRef.current?.click()} aria-label="换一张">
                  <ImagePlus size={12} aria-hidden />
                </button>
                <button type="button" className="sticker-panel__btn" onClick={() => { setSticker(null); setCopied(false); setError(null); }} aria-label="清空">
                  <RotateCcw size={12} aria-hidden />
                </button>
              </div>
            </div>
          </div>
        )}

      {error && <p className="sticker-panel__error" role="alert">{error}</p>}
    </section>
  );
}
