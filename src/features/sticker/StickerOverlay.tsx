import { Check, Copy, Download, Image as ImageIcon, X } from "lucide-react";
import { useState } from "react";
import { copyStickerToClipboard, type StickerResult } from "./convertToSticker";
import "./StickerOverlay.css";

export function StickerOverlay({
  dragging,
  sticker,
  error,
  copied,
  onCopiedChange,
  onClose,
}: {
  dragging: boolean;
  sticker: StickerResult | null;
  error: string | null;
  copied: boolean;
  onCopiedChange: (copied: boolean) => void;
  onClose: () => void;
}) {
  const [copying, setCopying] = useState(false);

  if (!dragging && !sticker && !error) return null;

  const handleCopy = async () => {
    if (!sticker || copying) return;
    setCopying(true);
    const ok = await copyStickerToClipboard(sticker.blob);
    onCopiedChange(ok);
    setCopying(false);
  };

  const handleDownload = () => {
    if (!sticker) return;
    const link = document.createElement("a");
    link.href = sticker.dataUrl;
    link.download = sticker.name;
    link.click();
  };

  return (
    <div className="sticker-overlay" role="dialog" aria-label="表情包转换">
      {dragging && !sticker && (
        <div className="sticker-overlay__drop-hint">
          <ImageIcon size={20} aria-hidden />
          <span>松开即可转为可发送表情包</span>
        </div>
      )}

      {error && (
        <div className="sticker-overlay__card">
          <p className="sticker-overlay__error">{error}</p>
          <button type="button" className="sticker-overlay__close" onClick={onClose} aria-label="关闭">
            <X size={14} aria-hidden />
          </button>
        </div>
      )}

      {sticker && (
        <div className="sticker-overlay__card">
          <img className="sticker-overlay__preview" src={sticker.dataUrl} alt={sticker.name} />
          <div className="sticker-overlay__info">
            <span className="sticker-overlay__meta">{sticker.width}×{sticker.height} PNG</span>
            <div className="sticker-overlay__actions">
              <button type="button" className="sticker-overlay__btn sticker-overlay__btn--primary" onClick={handleCopy}>
                {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
                <span>{copied ? "已复制，可粘贴发送" : "复制表情包"}</span>
              </button>
              <button type="button" className="sticker-overlay__btn" onClick={handleDownload} aria-label="保存 PNG">
                <Download size={12} aria-hidden />
              </button>
            </div>
          </div>
          <button type="button" className="sticker-overlay__close" onClick={onClose} aria-label="关闭">
            <X size={14} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
