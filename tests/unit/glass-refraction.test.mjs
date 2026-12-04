import assert from "node:assert/strict";
import test from "node:test";
import { edgeBands, refractionDepth, refractionParams } from "../../src/windows/island/glassRefraction.ts";
import { BEND_PAINT_GAP, bendPaintDue } from "../../src/windows/island/glassBendPaint.ts";

test("a stronger liquid glass bends further, deeper and with a wider fringe", () => {
  const off = refractionParams(0);
  const half = refractionParams(50);
  const full = refractionParams(100);
  assert.ok(off.scale < half.scale && half.scale < full.scale);
  assert.ok(off.band < half.band && half.band < full.band);
  assert.ok(off.aberration < half.aberration && half.aberration < full.aberration);
  assert.equal(off.fringe, false);
  assert.equal(half.fringe, true);
});

test("the strength is clamped: a value outside 0-100 is read as the nearest end", () => {
  assert.deepEqual(refractionParams(-40), refractionParams(0));
  assert.deepEqual(refractionParams(260), refractionParams(100));
  assert.deepEqual(refractionParams(Number.NaN), refractionParams(0));
});

test("a thin pane gets a shorter band so its ends do not bend into each other", () => {
  // The collapsed bar is 46px tall: half of it, not the full 22px a wide pane takes.
  const bar = refractionDepth({ width: 340, height: 46 }, 22);
  assert.ok(bar < 22);
  assert.ok(bar <= 46 * 0.35 + Number.EPSILON);
  // A page panel is tall enough for the whole band.
  assert.equal(refractionDepth({ width: 560, height: 296 }, 22), 22);
  // Never nothing at all: the map would be flat and the glass would not bend.
  assert.ok(refractionDepth({ width: 2, height: 2 }, 22) >= 1);
});

test("every band sits inside the pane with a real area, on its own edge", () => {
  const width = 560;
  const height = 296;
  const depth = 22;
  const bands = edgeBands(depth, width, height);
  assert.equal(bands.length, 4);
  for (const band of bands) {
    // A band that degenerate-fills nothing leaves the picture unbent on that edge.
    assert.ok(band.width > 0 && band.height > 0, `empty band ${band.axis}`);
    assert.ok(band.x >= 0 && band.y >= 0);
    assert.ok(band.x + band.width <= width);
    assert.ok(band.y + band.height <= height);
    // The ramp starts at the rim and ends inside: the reverse would bend the pane's middle.
    assert.equal(band.from, band.axis === "x" ? (band.inward > 0 ? 0 : width) : (band.inward > 0 ? 0 : height));
  }
  // Top and bottom run the full width; the sides the full height.
  const [top, bottom, left, right] = bands;
  assert.deepEqual([top.width, top.height, top.y], [width, depth, 0]);
  assert.deepEqual([bottom.width, bottom.y], [width, height - depth]);
  assert.deepEqual([left.width, left.height, left.x], [depth, height, 0]);
  assert.deepEqual([right.width, right.x], [depth, width - depth]);
  // Only the top and left pull inwards.
  assert.deepEqual(bands.map((band) => band.inward), [1, -1, 1, -1]);
});

test("the bend is redrawn no faster than the capture sends frames", () => {
  // The capture tops out at thirty a second; redrawing on every composited frame re-ran the whole
  // displacement filter twice as often and held the island at 38fps (2026-12-05, owner).
  assert.ok(BEND_PAINT_GAP >= 30, `${BEND_PAINT_GAP}ms allows more than thirty redraws a second`);
  assert.equal(bendPaintDue(Number.NEGATIVE_INFINITY, 1000), true);
  assert.equal(bendPaintDue(1000, 1000 + BEND_PAINT_GAP - 1), false);
  assert.equal(bendPaintDue(1000, 1000 + BEND_PAINT_GAP), true);
  // A clock that cannot be trusted must not freeze the rim for good.
  assert.equal(bendPaintDue(1000, Number.NaN), true);
});
