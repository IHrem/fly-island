import assert from "node:assert/strict";
import test from "node:test";
import {
  areStickerPaths,
  centeredOnSquare,
  fileNameOf,
  fitSticker,
  isStickerPath,
  sniffAnimated,
  STICKER_SIZE,
  stickerFormatOf,
  stickerNameFor,
} from "../../src/features/stickers/stickerImage.ts";

test("the formats a chat app takes are recognized by extension", () => {
  assert.equal(stickerFormatOf("cat.png"), "png");
  assert.equal(stickerFormatOf("cat.JPG"), "jpeg");
  assert.equal(stickerFormatOf("cat.jpeg"), "jpeg");
  assert.equal(stickerFormatOf("cat.webp"), "webp");
  assert.equal(stickerFormatOf("cat.gif"), "gif");
  assert.equal(stickerFormatOf("cat.bmp"), "bmp");
  assert.equal(stickerFormatOf("cat.avif"), "avif");
  assert.equal(stickerFormatOf("cat.svg"), "svg");
  assert.equal(stickerFormatOf("cat.ico"), "ico");
  // A Windows path keeps its extension when only the last segment is read.
  assert.equal(stickerFormatOf("C:\\pictures\\cat.png"), "png");
});

test("anything else is not a picture to convert", () => {
  for (const name of ["notes.txt", "movie.mp4", "archive.zip", "cat", "cat.png.exe"]) {
    assert.equal(stickerFormatOf(name), null, name);
    assert.equal(isStickerPath(name), false, name);
  }
});

test("a file with an unusable extension can still be known by its type", () => {
  assert.equal(stickerFormatOf("clip", "image/webp"), "webp");
  assert.equal(stickerFormatOf("clip", "IMAGE/GIF"), "gif");
  assert.equal(stickerFormatOf("clip", "application/pdf"), null);
});

test("a drop goes to the stickers only when every file in it is a picture", () => {
  assert.equal(areStickerPaths(["a.png"]), true);
  assert.equal(areStickerPaths(["a.png", "b.gif"]), true);
  assert.equal(areStickerPaths(["a.png", "b.pdf"]), false);
  assert.equal(areStickerPaths([]), false);
});

test("a picture is scaled down to the square and never blown up", () => {
  assert.deepEqual(fitSticker({ width: 480, height: 240 }), { width: 240, height: 120 });
  assert.deepEqual(fitSticker({ width: 100, height: 100 }), { width: 100, height: 100 });
  assert.deepEqual(fitSticker({ width: 100, height: 400 }), { width: 60, height: 240 });
  // A degenerate measurement still lands on something the canvas can draw.
  assert.deepEqual(fitSticker({ width: 0, height: 0 }), { width: STICKER_SIZE, height: STICKER_SIZE });
});

test("a fitted picture is centred on the transparent square", () => {
  assert.deepEqual(centeredOnSquare({ width: 240, height: 120 }), { x: 0, y: 60, side: 240 });
  assert.deepEqual(centeredOnSquare({ width: 120, height: 240 }), { x: 60, y: 0, side: 240 });
  assert.deepEqual(centeredOnSquare({ width: 240, height: 240 }), { x: 0, y: 0, side: 240 });
});

test("the sticker keeps the source's name and takes the PNG extension", () => {
  assert.equal(stickerNameFor("cat.gif"), "cat.png");
  assert.equal(stickerNameFor("C:\\pics\\funny cat.jpg"), "funny cat.png");
  assert.equal(stickerNameFor(".png"), "sticker.png");
  assert.equal(stickerNameFor("   "), "sticker.png");
  // Only the last segment of a path is used, never the folders above it.
  assert.equal(fileNameOf("/a/b/c.png"), "c.png");
  assert.equal(fileNameOf("C:\\a\\b"), "b");
});

test("an animation is recognized from the container's own marker", () => {
  const bytes = (text) => new TextEncoder().encode(text);
  assert.equal(sniffAnimated(bytes("GIF89a....NETSCAPE2.0...."), "gif"), true);
  assert.equal(sniffAnimated(bytes("GIF89a.....one frame...."), "gif"), false);
  assert.equal(sniffAnimated(bytes("RIFF....WEBPVP8X....ANIM...."), "webp"), true);
  assert.equal(sniffAnimated(bytes("RIFF....WEBPVP8 ....still...."), "webp"), false);
  assert.equal(sniffAnimated(bytes("\x89PNG....acTL...."), "png"), true);
  assert.equal(sniffAnimated(bytes("\x89PNG....IDAT...."), "png"), false);
  // Formats that cannot carry more than one frame are never animated.
  for (const format of ["jpeg", "bmp", "avif", "svg", "ico"]) {
    assert.equal(sniffAnimated(bytes("NETSCAPE2.0 ANIM acTL"), format), false, format);
  }
});
