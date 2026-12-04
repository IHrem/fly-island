/**
 * The pane's bent picture (GlassBend.tsx, glassRefraction.ts).
 *
 * The edge refraction is a filter over the pane's backdrop, and `backdrop-filter` cannot be used
 * for it here: a layer inside the island that asks for a backdrop gets none (the island isolates
 * its own painting), so the filter would have nothing to bend. Instead the island keeps a second
 * canvas the size of the pane, this copies the pane's part of the captured picture into it, and
 * the filter bends that copy — a filter over an element's own content, with no backdrop involved.
 *
 * Both canvases are device-pixel sized; only the placement of the pane inside the captured picture
 * has to be worked out, which their boxes already say.
 */
/**
 * The capture sends at most thirty frames a second (island/glass_capture.rs), and the bend only has
 * to keep up with it: every redraw re-runs the whole displacement filter over the pane, which cost
 * about 17ms a frame and held the island at 38fps while the picture moved (2026-12-05, owner:
 * 不觉得很卡吗). Just under the capture's own interval, so that a frame arriving on a 30Hz beat is
 * never skipped for being a hair early.
 */
export const BEND_PAINT_GAP = 1000 / 32;

let lastPaint = Number.NEGATIVE_INFINITY;

/** Whether a redraw is due. Split out of the drawing so it can be checked without a document. */
export function bendPaintDue(last: number, now: number, gap = BEND_PAINT_GAP): boolean {
  if (!Number.isFinite(now)) return true;
  return now - last >= gap;
}

/**
 * `force` redraws now: the pane's box changed, so the copy no longer matches what is under it and
 * waiting for the gap would leave a stale picture stretched across the new size.
 */
export function paintGlassBend({ force = false }: { force?: boolean } = {}) {
  const now = performance.now();
  if (!force && !bendPaintDue(lastPaint, now)) return;
  const base = document.querySelector<HTMLCanvasElement>(".island__glass-backdrop canvas");
  const bend = document.querySelector<HTMLCanvasElement>(".island__glass-bend canvas");
  if (!base || !bend || base.width === 0 || base.height === 0 || bend.width === 0 || bend.height === 0) return;
  const source = base.getBoundingClientRect();
  const target = bend.getBoundingClientRect();
  if (source.width === 0 || source.height === 0 || target.width === 0 || target.height === 0) return;
  const context = bend.getContext("2d");
  if (!context) return;
  // Device pixels per CSS pixel: the canvas is the picture's own size, the box its place on screen.
  const scale = base.width / source.width;
  context.drawImage(
    base,
    (target.left - source.left) * scale,
    (target.top - source.top) * scale,
    target.width * scale,
    target.height * scale,
    0,
    0,
    bend.width,
    bend.height,
  );
  lastPaint = now;
}
