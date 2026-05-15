import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const core = require("../src/app-core.js");

test("normalizeInput trims text and adds https scheme to plain hostnames", () => {
  assert.equal(core.normalizeInput("  example.com/path  "), "https://example.com/path");
});

test("normalizeInput keeps existing URL schemes", () => {
  assert.equal(core.normalizeInput("mailto:hello@example.com"), "mailto:hello@example.com");
  assert.equal(core.normalizeInput("https://openai.com"), "https://openai.com");
});

test("sanitizeOptions falls back to safe defaults", () => {
  assert.deepEqual(core.sanitizeOptions({ shape: "star", fg: "", bg: "" }), {
    shape: "rounded",
    fg: "#211a1e",
    bg: "#ffffff",
    logoScale: 0.22,
  });
});

test("sanitizeOptions accepts supported shapes and clamps logo scale", () => {
  assert.equal(core.sanitizeOptions({ shape: "dot", logoScale: 0.8 }).logoScale, 0.32);
  assert.equal(core.sanitizeOptions({ shape: "diamond", logoScale: 0.02 }).logoScale, 0.12);
  assert.equal(core.sanitizeOptions({ shape: "square", logoScale: 0.2 }).shape, "square");
});

test("calculateQrGeometry preserves a four module quiet zone", () => {
  const geometry = core.calculateQrGeometry(33, 900);

  assert.equal(Math.round(geometry.margin / geometry.moduleSize), 4);
  assert.equal(Math.round(geometry.moduleSize * (33 + 8)), 900);
});

test("isFinderPatternModule identifies the three finder areas", () => {
  assert.equal(core.isFinderPatternModule(0, 0, 33), true);
  assert.equal(core.isFinderPatternModule(6, 6, 33), true);
  assert.equal(core.isFinderPatternModule(0, 26, 33), true);
  assert.equal(core.isFinderPatternModule(26, 0, 33), true);
  assert.equal(core.isFinderPatternModule(16, 16, 33), false);
});

test("isFunctionalPatternModule keeps timing lines square", () => {
  assert.equal(core.isFunctionalPatternModule(6, 12, 33), true);
  assert.equal(core.isFunctionalPatternModule(12, 6, 33), true);
  assert.equal(core.isFunctionalPatternModule(12, 12, 33), false);
});

test("getShapeMetrics uses scan-safe dark coverage", () => {
  assert.equal(core.getShapeMetrics("square").padRatio, 0);
  assert.equal(core.getShapeMetrics("rounded").padRatio, 0.02);
  assert.equal(core.getShapeMetrics("dot").padRatio, 0.02);
  assert.equal(core.getShapeMetrics("diamond").padRatio, 0.02);
  assert.ok(core.getShapeMetrics("dot").darkCoverage >= 0.7);
  assert.ok(core.getShapeMetrics("diamond").darkCoverage >= 0.7);
});

test("calculateOverlaySize uses background short-side percentage", () => {
  const min = core.calculateOverlaySize(1000, 1000, 0);
  const max = core.calculateOverlaySize(1000, 1000, 100);
  const low = core.calculateOverlaySize(1000, 1000, -5);
  const high = core.calculateOverlaySize(1000, 1000, 130);
  const wide = core.calculateOverlaySize(1200, 800, 50);

  assert.equal(Math.round(min), 0);
  assert.equal(Math.round(max), 1000);
  assert.equal(Math.round(low), 0);
  assert.equal(Math.round(high), 1000);
  assert.equal(Math.round(wide), 400);
});

test("clampPlacement keeps QR box inside image bounds", () => {
  assert.deepEqual(core.clampPlacement({ x: 10, y: 990 }, 200, 1000, 1000), {
    x: 100,
    y: 900,
  });
});

test("findBestPlacement returns a bounded candidate with supported angle", () => {
  const data = new Uint8ClampedArray(100 * 100 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const pixel = (i / 4) % 100;
    const value = pixel < 50 ? 90 : 180;
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
    data[i + 3] = 255;
  }

  const placement = core.findBestPlacement({
    data,
    width: 100,
    height: 100,
    size: 30,
    angles: [-10, 0, 10],
  });

  assert.ok(placement.x >= 15 && placement.x <= 85);
  assert.ok(placement.y >= 15 && placement.y <= 85);
  assert.ok([-10, 0, 10].includes(placement.rotation));
});

test("sanitizeCamouflageControls clamps QR size and full rotation range", () => {
  assert.deepEqual(core.sanitizeCamouflageControls({ areaPercent: 1, rotation: -20 }), {
    areaPercent: 1,
    rotation: 0,
    opacity: 68,
    xPercent: 50,
    yPercent: 50,
  });

  assert.deepEqual(core.sanitizeCamouflageControls({ areaPercent: 130, rotation: 220, opacity: 40, xPercent: -8, yPercent: 130 }), {
    areaPercent: 100,
    rotation: 180,
    opacity: 50,
    xPercent: 0,
    yPercent: 100,
  });

  assert.equal(core.sanitizeCamouflageControls({ areaPercent: -1 }).areaPercent, 0);
});

test("downloadFilename chooses the right PNG name", () => {
  assert.equal(core.downloadFilename(false), "custom-qr-code.png");
  assert.equal(core.downloadFilename(true), "camouflaged-qr-photo.png");
});

test("downloadPickerOptions opens a PNG save dialog in Downloads", () => {
  assert.deepEqual(core.downloadPickerOptions(false), {
    suggestedName: "custom-qr-code.png",
    startIn: "downloads",
    types: [
      {
        description: "PNG image",
        accept: { "image/png": [".png"] },
      },
    ],
  });

  assert.equal(core.downloadPickerOptions(true).suggestedName, "camouflaged-qr-photo.png");
});

test("sanitizeEffectControls clamps visual interference settings", () => {
  assert.deepEqual(core.sanitizeEffectControls({ interference: -5, noise: 220, grid: 240, embed: 260, sticker: "heart", stickerSize: 30 }), {
    interference: 0,
    noise: 200,
    grid: 200,
    embed: 200,
    sticker: "heart",
    stickerSize: 18,
  });

  assert.deepEqual(core.sanitizeEffectControls({ sticker: "triangle" }), {
    interference: 35,
    noise: 18,
    grid: 14,
    embed: 18,
    sticker: "none",
    stickerSize: 0,
  });
});
