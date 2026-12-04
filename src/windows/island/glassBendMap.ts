import { edgeBands, refractionDepth, type EdgeBand, type RefractionSize } from "./glassRefraction";

/**
 * The two images the pane's edge refraction needs (GlassBend.tsx), both built for one pane size:
 *
 * - the displacement map: neutral everywhere except four bands along the edges, red carrying the
 *   horizontal push and green the vertical, which is what the filter's channel selectors read;
 * - the edge mask: opaque where those bands are, clear in the middle, so the filter puts the bent
 *   picture round the rim and the untouched picture everywhere else. Without it the whole pane
 *   would be resampled: the map's neutral value is 128, which is half a step off centre and
 *   displaces the picture by a fraction of a pixel, and a fraction of a pixel is all it takes to
 *   soften text's neighbours and to move a pixel check.
 *
 * They are raster images, not SVG: `feImage` does not reliably rasterize an SVG data URI, and a
 * filter whose map never arrives quietly leaves the picture unbent. Both are drawn at a reduced
 * size and stretched back by the filter — these ramps are smooth, so their resolution never shows,
 * while a full-size PNG of a large pane costs milliseconds to encode.
 */

/** Longest side of either image. Well past what the smooth ramps can show. */
const MAP_MAX_SIDE = 320;

export type RefractionMaps = { displacement: string; mask: string };

/** One edge's ramp, from a full push at the rim back to none at the band's inner end. */
function push(context: CanvasRenderingContext2D, { axis, from, to, inward }: EdgeBand) {
  const gradient =
    axis === "x"
      ? context.createLinearGradient(from, 0, to, 0)
      : context.createLinearGradient(0, from, 0, to);
  // The panes on the left and the top pull their picture inwards, which is a positive offset; the
  // right and bottom edges need the opposite sign, or they would sample from beyond the pane and
  // smear its own edge colour inwards.
  const peak = inward > 0 ? 255 : 0;
  const channel = (value: number) =>
    axis === "x" ? `rgb(${value},128,128)` : `rgb(128,${value},128)`;
  gradient.addColorStop(0, channel(peak));
  gradient.addColorStop(0.45, channel(128 + 60 * inward));
  gradient.addColorStop(1, channel(128));
  return gradient;
}

/** The same ramp as alpha: solid at the rim, clear where the picture is left alone. */
function veil(context: CanvasRenderingContext2D, { axis, from, to }: EdgeBand) {
  const gradient =
    axis === "x"
      ? context.createLinearGradient(from, 0, to, 0)
      : context.createLinearGradient(0, from, 0, to);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.8)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  return gradient;
}

function canvasFor(w: number, h: number) {
  const image = document.createElement("canvas");
  const ratio = Math.min(1, MAP_MAX_SIDE / Math.max(w, h));
  image.width = Math.max(2, Math.round(w * ratio));
  image.height = Math.max(2, Math.round(h * ratio));
  const context = image.getContext("2d");
  if (!context) return null;
  context.scale(image.width / w, image.height / h);
  return { image, context };
}

export function refractionMaps({ width, height }: RefractionSize, band: number): RefractionMaps {
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  const depth = refractionDepth({ width: w, height: h }, band);
  const displaced = canvasFor(w, h);
  const masked = canvasFor(w, h);
  if (!displaced || !masked) return { displacement: "", mask: "" };

  displaced.context.fillStyle = "rgb(128,128,128)";
  displaced.context.fillRect(0, 0, w, h);
  const bands = edgeBands(depth, w, h);
  // The sides are drawn last so they keep their push where the bands cross at the corners; the
  // island's own clip rounds those corners away.
  for (const band of bands) {
    displaced.context.fillStyle = push(displaced.context, band);
    displaced.context.fillRect(band.x, band.y, band.width, band.height);
  }
  for (const band of bands) {
    masked.context.fillStyle = veil(masked.context, band);
    masked.context.fillRect(band.x, band.y, band.width, band.height);
  }
  return { displacement: displaced.image.toDataURL("image/png"), mask: masked.image.toDataURL("image/png") };
}
