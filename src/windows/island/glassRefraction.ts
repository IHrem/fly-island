/**
 * The liquid glass pane's edge refraction (GlassBend.tsx, glassBendMap.ts, IslandGlass.css): how
 * strongly the rim is applied, and how deep the bend reaches.
 *
 * The bend comes from an SVG filter over the pane's own picture (glassBendPaint.ts), not from a
 * `backdrop-filter`: a layer asking for a backdrop inside the island gets none, so the filter
 * would have nothing to bend. Chromium also refuses `backdrop-filter: url(#…)` outright.
 */

export type RefractionSize = { width: number; height: number };

/** What the pane's edge does, all in CSS px. */
export type RefractionParams = {
  /** Peak displacement inside the band. */
  scale: number;
  /** How far the red and the blue channel part; this is the colour fringe along the edge. */
  aberration: number;
  /** How deep the bend reaches in from the edge. */
  band: number;
  /**
   * Whether the edge parts into colour. Two more displacement passes go with it, so a weak glass
   * skips them: below a quarter strength the fringe is a pixel wide and not worth a third pass.
   */
  fringe: boolean;
};

/**
 * The strength setting drives all three: a stronger glass bends further and deeper, with a wider
 * fringe. Kept modest on purpose — at a larger scale the rim of a 560px pane turns into a funhouse
 * mirror rather than glass.
 */
export function refractionParams(intensity: number): RefractionParams {
  const value = Number.isFinite(intensity) ? intensity : 0;
  const strength = Math.min(1, Math.max(0, value / 100));
  return {
    scale: 6 + strength * 20,
    aberration: 0.3 + strength * 1.8,
    band: 10 + strength * 14,
    fringe: strength >= 0.25,
  };
}

/**
 * How far in the bend reaches. A 46px bar cannot take a 22px band at both ends without bending end
 * to end, so a thin pane gets a proportionally shorter band.
 */
export function refractionDepth({ width, height }: RefractionSize, band: number): number {
  return Math.max(1, Math.min(band, Math.min(width, height) * 0.35));
}

/** Where one edge's band sits, and which way its ramp pushes. */
export type EdgeBand = {
  axis: "x" | "y";
  /** The ramp's ends along `axis`: the rim first, the band's inner edge second. */
  from: number;
  to: number;
  /** +1 pulls the picture inwards, -1 pushes it out. */
  inward: 1 | -1;
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * The four bands, in draw order: top, bottom, then the two sides. Both of the filter's images are
 * drawn from this one list, so a band can never sit in one and somewhere else in the other — that
 * had happened, through a destructured hole, and the mask came out empty while the map looked fine.
 * The sides come last so they keep their push where the bands cross at the corners; the island's own
 * clip rounds those corners away.
 */
export function edgeBands(depth: number, width: number, height: number): EdgeBand[] {
  return [
    { axis: "y", from: 0, to: depth, inward: 1, x: 0, y: 0, width, height: depth },
    { axis: "y", from: height, to: height - depth, inward: -1, x: 0, y: height - depth, width, height: depth },
    { axis: "x", from: 0, to: depth, inward: 1, x: 0, y: 0, width: depth, height },
    { axis: "x", from: width, to: width - depth, inward: -1, x: width - depth, y: 0, width: depth, height },
  ];
}
