import { useEffect, useId, useMemo, useRef, useState } from "react";
import { refractionParams } from "./glassRefraction";
import { refractionMaps } from "./glassBendMap";
import { paintGlassBend } from "./glassBendPaint";

/*
 * The pane's edge refraction, after Apple's liquid glass: a displacement map bends the picture
 * behind the pane along its rim, and a slight channel split colours the fringe.
 *
 * The bend is a filter over a canvas the island keeps for it, not a backdrop-filter: a layer that
 * asks for a backdrop inside the island gets none, and the filter then bends nothing at all
 * (glassBendPaint.ts). That canvas holds the pane's part of the picture Rust captures
 * (useGlassCapture.ts), so the bend lands on the desktop rather than on a flat tint.
 *
 * The filter region is given in pixels, never as a percentage: a percentage region resolves
 * against the backdrop rather than the layer, and the displaced picture then spreads across the
 * whole window instead of staying inside the pane (checked in Chromium).
 *
 * Only the rim is painted. The band mask is a CSS mask rather than two more filter stages: as
 * `feImage` + `feComposite` it cost three of the filter's twelve stages on every redraw, and its
 * last stage put the raw copy back over the whole pane — which hid the contrast veil and the grain
 * underneath, so the glass read as too clear and too pale. Masked, the middle is simply not painted
 * and the veiled picture shows through (2026-12-05, owner).
 *
 * Size: the map and the canvas are built for the box, so both are rebuilt when the box changes —
 * once per whole pixel, and nothing at rest. While the shape moves the layer is hidden, so a box
 * still catching up costs no paint.
 */

/** One channel out of a displaced copy, so three of them can be screened back together. */
const CHANNEL = {
  red: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  green: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  blue: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
};

export function GlassBend({ intensity }: { intensity: number }) {
  const params = refractionParams(intensity);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { width, height } = size;
  // The id has to survive url(#…) inside an attribute value: React's ids carry colons.
  const filterId = `island-bend-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const maps = useMemo(
    () => (width > 0 && height > 0 ? refractionMaps({ width, height }, params.band) : null),
    [width, height, params.band],
  );
  const ready = maps !== null && maps.displacement !== "";

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const { width: boxWidth, height: boxHeight } = entry.contentRect;
      // Whole pixels: the island's spring changes this box on every frame, and each change rebuilds
      // the map and the canvas.
      const snapped = { width: Math.round(boxWidth), height: Math.round(boxHeight) };
      setSize((current) => (current.width === snapped.width && current.height === snapped.height ? current : snapped));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0 || height === 0) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Resizing clears it: the copy has to be made again, from the picture as it is now. Forced,
    // or a box that changes within one paint gap would keep a copy of the old size.
    paintGlassBend({ force: true });
  }, [width, height]);

  return (
    <>
      <span
        ref={hostRef}
        className="island__glass-bend"
        style={ready && maps
          ? {
            filter: `url(#${filterId})`,
            // The band mask: painted inside the bands, clear everywhere else, so the pane's veiled
            // picture underneath is what the middle shows.
            maskImage: `url("${maps.mask}")`,
            maskSize: "100% 100%",
            maskRepeat: "no-repeat",
            WebkitMaskImage: `url("${maps.mask}")`,
            WebkitMaskSize: "100% 100%",
            WebkitMaskRepeat: "no-repeat",
          }
          : undefined}
        aria-hidden="true"
      >
        <canvas ref={canvasRef} />
      </span>
      {ready && maps && (
        <svg className="island__glass-bend-map" aria-hidden="true" focusable="false">
          <defs>
            {/* Pixels, not percentages: the images are drawn at the pane's own size. */}
            <filter
              id={filterId}
              filterUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={width}
              height={height}
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={maps.displacement}
                x="0"
                y="0"
                width={width}
                height={height}
                preserveAspectRatio="none"
                result="map"
              />
              {params.fringe ? (
                <>
                  <feDisplacementMap in="SourceGraphic" in2="map" scale={params.scale - params.aberration}
                    xChannelSelector="R" yChannelSelector="G" result="redShift" />
                  <feDisplacementMap in="SourceGraphic" in2="map" scale={params.scale}
                    xChannelSelector="R" yChannelSelector="G" result="greenShift" />
                  <feDisplacementMap in="SourceGraphic" in2="map" scale={params.scale + params.aberration}
                    xChannelSelector="R" yChannelSelector="G" result="blueShift" />
                  <feColorMatrix in="redShift" type="matrix" values={CHANNEL.red} result="redOnly" />
                  <feColorMatrix in="greenShift" type="matrix" values={CHANNEL.green} result="greenOnly" />
                  <feColorMatrix in="blueShift" type="matrix" values={CHANNEL.blue} result="blueOnly" />
                  {/* Screen: each copy is opaque in one channel only, so the three rejoin unchanged. */}
                  <feBlend in="redOnly" in2="greenOnly" mode="screen" result="redGreen" />
                  <feBlend in="redGreen" in2="blueOnly" mode="screen" result="bent" />
                </>
              ) : (
                <feDisplacementMap in="SourceGraphic" in2="map" scale={params.scale}
                  xChannelSelector="R" yChannelSelector="G" result="bent" />
              )}
            </filter>
          </defs>
        </svg>
      )}
    </>
  );
}
