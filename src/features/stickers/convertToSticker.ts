import {
  centeredOnSquare,
  fitSticker,
  isStickerPath,
  STICKER_MAX_SOURCE_BYTES,
  STICKER_SIZE,
  stickerFormatOf,
  stickerNameFor,
  sniffAnimated,
  type StickerFailure,
  type StickerFormat,
} from "./stickerImage";

/**
 * Turning a dropped picture into a sticker: decode it, scale it into a transparent square and
 * encode PNG. The work happens in the webview, whose decoders cover every format the island takes
 * (PNG, JPEG, WebP, GIF, BMP, AVIF, SVG, ICO); only the clipboard and the disk go through Rust,
 * because a webview cannot be trusted to keep a picture on the clipboard.
 */

export type StickerDraft = {
  /** The square PNG that is copied and saved. */
  png: Blob;
  /** Its file name, taken from the source. */
  name: string;
  /** The source's name as the drop gave it, for the page's own labels. */
  sourceName: string;
  width: number;
  height: number;
  /** An animated source keeps its own file: pasting an image would show only the first frame. */
  animated: boolean;
  /** Where the source came from, so an animated sticker can be copied as a file. */
  sourcePath: string | null;
};

export type StickerFailureResult = { failure: StickerFailure };

const DEFAULT_FRAME_BYTES = 4096;

/** Decodes a picture into an element the canvas can draw. */
function decode(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    image.src = url;
  });
}

type DecoderLike = {
  /** `ready` resolves once the container has been read; before that the track count is a guess. */
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  close: () => void;
};

type DecoderConstructor = new (init: { data: ArrayBuffer; type: string }) => DecoderLike;

/**
 * How many frames the file holds. `ImageDecoder` knows exactly and is asked when the webview has
 * it; otherwise the container's animation marker decides (stickerImage.sniffAnimated).
 */
async function frameCountOf(blob: Blob, format: StickerFormat): Promise<number> {
  const Constructor = (globalThis as { ImageDecoder?: DecoderConstructor }).ImageDecoder;
  if (Constructor) {
    try {
      const decoder = new Constructor({ data: await blob.arrayBuffer(), type: blob.type || "image/png" });
      // Reading the frames before the container is parsed reports one frame for every animation.
      await decoder.tracks.ready;
      const frames = decoder.tracks.selectedTrack?.frameCount ?? 1;
      decoder.close();
      return frames;
    } catch {
      // Fall through to the byte-level check below.
    }
  }
  if (format !== "gif" && format !== "webp" && format !== "png") return 1;
  const head = new Uint8Array(await blob.slice(0, DEFAULT_FRAME_BYTES).arrayBuffer());
  return sniffAnimated(head, format) ? 2 : 1;
}

/** Encodes the canvas as a PNG blob. */
function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("encode failed"));
    }, "image/png");
  });
}

export type StickerSource = {
  blob: Blob;
  name: string;
  /** Where it came from on disk; null for a file the browser handed over. */
  path: string | null;
};

/** Why this source cannot become a sticker, or null when it can. */
export function refusalOf(source: StickerSource): StickerFailure | null {
  if (!isStickerPath(source.name) && !source.blob.type.startsWith("image/")) return "unsupported";
  if (source.blob.size > STICKER_MAX_SOURCE_BYTES) return "too-large";
  return null;
}

/**
 * The sticker for one picture: scaled into a `size` square, centred on transparency, PNG.
 * An animated source still yields a still sticker (its first frame), because only a file keeps
 * the animation; the draft says so and carries the path for that file.
 */
export async function convertToSticker(
  source: StickerSource,
  size = STICKER_SIZE,
): Promise<StickerDraft | StickerFailureResult> {
  const refusal = refusalOf(source);
  if (refusal) return { failure: refusal };

  const format = stickerFormatOf(source.name, source.blob.type);
  if (!format) return { failure: "unsupported" };

  let image: HTMLImageElement;
  try {
    image = await decode(source.blob);
  } catch {
    return { failure: "decode-failed" };
  }

  // An SVG without a size of its own decodes to 0×0; it is drawn at the sticker's own size then.
  const intrinsic = {
    width: image.naturalWidth || size,
    height: image.naturalHeight || size,
  };
  const fitted = fitSticker(intrinsic, size);
  const place = centeredOnSquare(fitted, size);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return { failure: "decode-failed" };
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.clearRect(0, 0, size, size);
  context.drawImage(image, place.x, place.y, fitted.width, fitted.height);

  let png: Blob;
  try {
    png = await encode(canvas);
  } catch {
    return { failure: "decode-failed" };
  }

  return {
    png,
    name: stickerNameFor(source.name),
    sourceName: source.name,
    width: size,
    height: size,
    animated: (await frameCountOf(source.blob, format)) > 1,
    sourcePath: source.path,
  };
}
