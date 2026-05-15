(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.QRStudioCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const shapeNames = ["square", "dot", "rounded", "diamond"];
  const defaults = {
    shape: "rounded",
    fg: "#211a1e",
    bg: "#ffffff",
    logoScale: 0.22,
  };
  const shapeMetrics = {
    square: { padRatio: 0, darkCoverage: 1 },
    rounded: { padRatio: 0.02, darkCoverage: 0.92 },
    dot: { padRatio: 0.02, darkCoverage: 0.72 },
    diamond: { padRatio: 0.02, darkCoverage: 0.74 },
  };

  function clamp(value, min, max) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return min;
    return Math.min(max, Math.max(min, numeric));
  }

  function normalizeInput(value) {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
    return "https://" + trimmed;
  }

  function validHex(value) {
    return /^#[0-9a-f]{6}$/i.test(String(value || ""));
  }

  function sanitizeOptions(options) {
    const incoming = options || {};
    const shape = shapeNames.includes(incoming.shape) ? incoming.shape : defaults.shape;

    return {
      shape,
      fg: validHex(incoming.fg) ? incoming.fg : defaults.fg,
      bg: validHex(incoming.bg) ? incoming.bg : defaults.bg,
      logoScale: clamp(incoming.logoScale ?? defaults.logoScale, 0.12, 0.32),
    };
  }

  function calculateQrGeometry(moduleCount, canvasSize, quietModules) {
    const quiet = Number.isFinite(Number(quietModules)) ? Number(quietModules) : 4;
    const size = Number(canvasSize);
    const count = Number(moduleCount);
    const moduleSize = size / (count + quiet * 2);

    return {
      margin: moduleSize * quiet,
      moduleSize,
    };
  }

  function isFinderPatternModule(row, col, moduleCount) {
    const last = moduleCount - 7;
    const inTop = row >= 0 && row < 7;
    const inLeft = col >= 0 && col < 7;
    const inRight = col >= last && col < moduleCount;
    const inBottom = row >= last && row < moduleCount;

    return (inTop && inLeft) || (inTop && inRight) || (inBottom && inLeft);
  }

  function isFunctionalPatternModule(row, col, moduleCount) {
    return isFinderPatternModule(row, col, moduleCount) || row === 6 || col === 6;
  }

  function getShapeMetrics(shape) {
    return shapeMetrics[shape] || shapeMetrics.rounded;
  }

  function calculateOverlaySize(width, height, areaPercent) {
    const safePercent = clamp(areaPercent, 0, 100);
    const shortSide = Math.min(Number(width), Number(height));
    return shortSide * (safePercent / 100);
  }

  function clampPlacement(point, qrSize, width, height) {
    const half = Number(qrSize) / 2;
    return {
      x: clamp(point.x, half, Number(width) - half),
      y: clamp(point.y, half, Number(height) - half),
    };
  }

  function luminanceAt(data, width, x, y) {
    const index = (Math.floor(y) * width + Math.floor(x)) * 4;
    return data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
  }

  function scorePatch(data, width, height, centerX, centerY, size) {
    const half = size / 2;
    const step = Math.max(2, Math.floor(size / 8));
    let sum = 0;
    let sumSquares = 0;
    let count = 0;

    for (let y = centerY - half; y <= centerY + half; y += step) {
      for (let x = centerX - half; x <= centerX + half; x += step) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const lum = luminanceAt(data, width, x, y);
        sum += lum;
        sumSquares += lum * lum;
        count += 1;
      }
    }

    if (!count) return -Infinity;

    const mean = sum / count;
    const variance = Math.max(0, sumSquares / count - mean * mean);
    const texture = Math.sqrt(variance);
    const midtone = 1 - Math.abs(mean - 128) / 128;

    return texture * 0.7 + midtone * 30;
  }

  function findBestPlacement(config) {
    const width = Number(config.width);
    const height = Number(config.height);
    const size = Number(config.size);
    const angles = config.angles && config.angles.length ? config.angles : [-12, -6, 0, 6, 12];
    const half = size / 2;
    const step = Math.max(size / 2, Math.min(width, height) / 8);
    let best = { x: width / 2, y: height / 2, rotation: 0, score: -Infinity };

    for (let y = half; y <= height - half; y += step) {
      for (let x = half; x <= width - half; x += step) {
        const patchScore = scorePatch(config.data, width, height, x, y, size);
        for (const rotation of angles) {
          const anglePenalty = Math.abs(rotation) * 0.18;
          const score = patchScore - anglePenalty;
          if (score > best.score) {
            best = { x, y, rotation, score };
          }
        }
      }
    }

    const point = clampPlacement(best, size, width, height);
    return {
      x: point.x,
      y: point.y,
      rotation: best.rotation,
      score: best.score,
    };
  }

  function sanitizeCamouflageControls(controls) {
    const incoming = controls || {};
    return {
      areaPercent: clamp(incoming.areaPercent ?? 11, 0, 100),
      rotation: clamp(incoming.rotation ?? 90, 0, 180),
      opacity: clamp(incoming.opacity ?? 68, 50, 100),
      xPercent: clamp(incoming.xPercent ?? 50, 0, 100),
      yPercent: clamp(incoming.yPercent ?? 50, 0, 100),
    };
  }

  function downloadFilename(hasPhoto) {
    return hasPhoto ? "camouflaged-qr-photo.png" : "custom-qr-code.png";
  }

  function downloadPickerOptions(hasPhoto) {
    return {
      suggestedName: downloadFilename(hasPhoto),
      startIn: "downloads",
      types: [
        {
          description: "PNG image",
          accept: { "image/png": [".png"] },
        },
      ],
    };
  }

  function sanitizeEffectControls(controls) {
    const incoming = controls || {};
    const stickerNames = ["none", "heart", "circle", "star"];
    const sticker = stickerNames.includes(incoming.sticker) ? incoming.sticker : "none";

    return {
      interference: clamp(incoming.interference ?? 35, 0, 100),
      noise: clamp(incoming.noise ?? 18, 0, 200),
      grid: clamp(incoming.grid ?? 14, 0, 200),
      embed: clamp(incoming.embed ?? 18, 0, 200),
      sticker,
      stickerSize: sticker === "none" ? 0 : clamp(incoming.stickerSize ?? 10, 0, 18),
    };
  }

  return {
    calculateQrGeometry,
    calculateOverlaySize,
    clampPlacement,
    clamp,
    downloadFilename,
    downloadPickerOptions,
    findBestPlacement,
    getShapeMetrics,
    isFinderPatternModule,
    isFunctionalPatternModule,
    normalizeInput,
    sanitizeOptions,
    sanitizeCamouflageControls,
    sanitizeEffectControls,
    shapeNames,
  };
});
