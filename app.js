(function () {
  const core = window.QRStudioCore;
  const canvas = document.getElementById("qrCanvas");
  const ctx = canvas.getContext("2d");
  const textInput = document.getElementById("qrText");
  const photoInput = document.getElementById("photoInput");
  const fgColor = document.getElementById("fgColor");
  const bgColor = document.getElementById("bgColor");
  const logoInput = document.getElementById("logoInput");
  const logoScale = document.getElementById("logoScale");
  const qrArea = document.getElementById("qrArea");
  const qrRotation = document.getElementById("qrRotation");
  const qrOpacity = document.getElementById("qrOpacity");
  const qrX = document.getElementById("qrX");
  const qrY = document.getElementById("qrY");
  const interference = document.getElementById("interference");
  const noise = document.getElementById("noise");
  const grid = document.getElementById("grid");
  const embed = document.getElementById("embed");
  const sticker = document.getElementById("sticker");
  const stickerSize = document.getElementById("stickerSize");
  const logoSizeLabel = document.getElementById("logoSizeLabel");
  const qrAreaLabel = document.getElementById("qrAreaLabel");
  const rotationLabel = document.getElementById("rotationLabel");
  const opacityLabel = document.getElementById("opacityLabel");
  const xLabel = document.getElementById("xLabel");
  const yLabel = document.getElementById("yLabel");
  const interferenceLabel = document.getElementById("interferenceLabel");
  const noiseLabel = document.getElementById("noiseLabel");
  const gridLabel = document.getElementById("gridLabel");
  const embedLabel = document.getElementById("embedLabel");
  const stickerSizeLabel = document.getElementById("stickerSizeLabel");
  const downloadBtn = document.getElementById("downloadBtn");
  const resetBtn = document.getElementById("resetBtn");
  const autoPlaceBtn = document.getElementById("autoPlaceBtn");
  const message = document.getElementById("message");
  const statusBadge = document.getElementById("statusBadge");
  const urlParams = new URLSearchParams(window.location.search);

  let logoImage = null;
  let logoObjectUrl = "";
  let photoImage = null;
  let photoObjectUrl = "";
  let hasQr = false;

  function selectedShape() {
    return document.querySelector("input[name='shape']:checked").value;
  }

  function currentOptions() {
    return core.sanitizeOptions({
      shape: selectedShape(),
      fg: fgColor.value,
      bg: bgColor.value,
      logoScale: Number(logoScale.value) / 100,
    });
  }

  function setStatus(text, tone) {
    statusBadge.textContent = text;
    statusBadge.dataset.tone = tone || "ok";
  }

  function updateLabels() {
    const camouflage = camouflageControls();
    const effects = effectControls();
    logoSizeLabel.value = `${Math.round(Number(logoScale.value))}%`;
    qrAreaLabel.value = `${camouflage.areaPercent.toFixed(2)}%`;
    rotationLabel.value = `${Math.round(camouflage.rotation)}°`;
    opacityLabel.value = `${Math.round(camouflage.opacity)}%`;
    xLabel.value = `${Math.round(camouflage.xPercent)}%`;
    yLabel.value = `${Math.round(camouflage.yPercent)}%`;
    interferenceLabel.value = `${Math.round(effects.interference)}%`;
    noiseLabel.value = `${Math.round(effects.noise)}%`;
    gridLabel.value = `${Math.round(effects.grid)}%`;
    embedLabel.value = `${Math.round(effects.embed)}%`;
    stickerSizeLabel.value = `${Math.round(effects.stickerSize)}%`;
  }

  function camouflageControls() {
    return core.sanitizeCamouflageControls({
      areaPercent: Number(qrArea.value),
      rotation: Number(qrRotation.value),
      opacity: Number(qrOpacity.value),
      xPercent: Number(qrX.value),
      yPercent: Number(qrY.value),
    });
  }

  function effectControls() {
    return core.sanitizeEffectControls({
      interference: Number(interference.value),
      noise: Number(noise.value),
      grid: Number(grid.value),
      embed: Number(embed.value),
      sticker: sticker.value,
      stickerSize: Number(stickerSize.value),
    });
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
    context.fill();
  }

  function drawModule(context, x, y, size, shape) {
    const metrics = core.getShapeMetrics(shape);
    const pad = size * metrics.padRatio;
    const drawX = x + pad;
    const drawY = y + pad;
    const drawSize = size - pad * 2;

    if (shape === "dot") {
      context.beginPath();
      context.arc(x + size / 2, y + size / 2, drawSize / 2, 0, Math.PI * 2);
      context.fill();
      return;
    }

    if (shape === "diamond") {
      context.save();
      context.translate(x + size / 2, y + size / 2);
      context.rotate(Math.PI / 4);
      roundedRect(context, -size * 0.43, -size * 0.43, size * 0.86, size * 0.86, size * 0.08);
      context.restore();
      return;
    }

    if (shape === "rounded") {
      roundedRect(context, drawX, drawY, drawSize, drawSize, drawSize * 0.22);
      return;
    }

    context.fillRect(x, y, size, size);
  }

  function drawLogo(context, targetSize, options) {
    if (!logoImage) return;

    const logoSize = targetSize * options.logoScale;
    const x = (targetSize - logoSize) / 2;
    const y = (targetSize - logoSize) / 2;
    const quiet = logoSize + targetSize * 0.04;
    const quietX = (targetSize - quiet) / 2;
    const quietY = (targetSize - quiet) / 2;

    context.fillStyle = options.bg;
    roundedRect(context, quietX, quietY, quiet, quiet, targetSize * 0.035);
    context.save();
    roundedRect(context, x, y, logoSize, logoSize, targetSize * 0.028);
    context.clip();
    context.drawImage(logoImage, x, y, logoSize, logoSize);
    context.restore();
  }

  function drawHeart(context, size) {
    context.beginPath();
    context.moveTo(0, size * 0.28);
    context.bezierCurveTo(0, -size * 0.08, -size * 0.5, -size * 0.08, -size * 0.5, size * 0.25);
    context.bezierCurveTo(-size * 0.5, size * 0.5, -size * 0.18, size * 0.66, 0, size * 0.86);
    context.bezierCurveTo(size * 0.18, size * 0.66, size * 0.5, size * 0.5, size * 0.5, size * 0.25);
    context.bezierCurveTo(size * 0.5, -size * 0.08, 0, -size * 0.08, 0, size * 0.28);
    context.closePath();
    context.fill();
  }

  function drawStar(context, radius) {
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? radius : radius * 0.45;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
  }

  function applyQrEffects(qrCanvas, effects, options) {
    const qrCtx = qrCanvas.getContext("2d");
    const size = qrCanvas.width;
    const interferenceAlpha = effects.interference / 100;

    if (effects.embed > 0) {
      const overlay = Math.min(0.22, effects.embed / 450);
      qrCtx.save();
      qrCtx.globalAlpha = overlay;
      qrCtx.fillStyle = options.bg;
      qrCtx.fillRect(0, 0, size, size);
      qrCtx.restore();

      if (effects.embed > 35) {
        qrCtx.save();
        qrCtx.globalAlpha = Math.min(0.12, effects.embed / 900);
        qrCtx.filter = `blur(${Math.min(1.2, effects.embed / 70)}px)`;
        qrCtx.drawImage(qrCanvas, 0, 0);
        qrCtx.restore();
        qrCtx.filter = "none";
      }
    }

    if (effects.grid > 0) {
      const gap = Math.max(9, size / 28);
      qrCtx.save();
      qrCtx.globalAlpha = Math.min(0.42, (effects.grid / 200) * 0.42 * (0.55 + interferenceAlpha * 0.45));
      qrCtx.strokeStyle = options.bg;
      qrCtx.lineWidth = Math.max(1, size / 240);
      for (let x = gap * 0.5; x < size; x += gap) {
        qrCtx.beginPath();
        qrCtx.moveTo(x, 0);
        qrCtx.lineTo(x, size);
        qrCtx.stroke();
      }
      for (let y = gap * 0.5; y < size; y += gap) {
        qrCtx.beginPath();
        qrCtx.moveTo(0, y);
        qrCtx.lineTo(size, y);
        qrCtx.stroke();
      }
      qrCtx.restore();
    }

    if (effects.noise > 0) {
      const dots = Math.round((effects.noise / 200) * 620);
      qrCtx.save();
      for (let i = 0; i < dots; i += 1) {
        const x = (i * 47) % size;
        const y = (i * 83 + Math.floor(i / 7) * 19) % size;
        const radius = Math.max(0.8, size / 360) * (1 + (i % 3) * 0.35);
        qrCtx.globalAlpha = Math.min(0.32, (effects.noise / 200) * 0.32);
        qrCtx.fillStyle = i % 2 === 0 ? options.bg : options.fg;
        qrCtx.beginPath();
        qrCtx.arc(x, y, radius, 0, Math.PI * 2);
        qrCtx.fill();
      }
      qrCtx.restore();
    }

    if (effects.sticker !== "none" && effects.stickerSize > 0) {
      const stickerSide = size * (effects.stickerSize / 100);
      qrCtx.save();
      qrCtx.translate(size / 2, size / 2);
      qrCtx.fillStyle = options.bg;
      qrCtx.globalAlpha = 0.92;
      if (effects.sticker === "circle") {
        qrCtx.beginPath();
        qrCtx.arc(0, 0, stickerSide / 2, 0, Math.PI * 2);
        qrCtx.fill();
      } else if (effects.sticker === "star") {
        drawStar(qrCtx, stickerSide / 2);
      } else {
        drawHeart(qrCtx, stickerSide);
      }
      qrCtx.restore();
    }
  }

  function makeQrCanvas(targetSize, options, normalized, effects) {
    const qrCanvas = document.createElement("canvas");
    qrCanvas.width = targetSize;
    qrCanvas.height = targetSize;
    const qrCtx = qrCanvas.getContext("2d");

    qrCtx.fillStyle = options.bg;
    qrCtx.fillRect(0, 0, targetSize, targetSize);

    const qr = window.qrcode(0, "H");
    qr.addData(normalized);
    qr.make();

    const count = qr.getModuleCount();
    const geometry = core.calculateQrGeometry(count, targetSize);
    qrCtx.fillStyle = options.fg;

    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) {
          const shape = core.isFunctionalPatternModule(row, col, count) ? "square" : options.shape;
          drawModule(qrCtx, geometry.margin + col * geometry.moduleSize, geometry.margin + row * geometry.moduleSize, geometry.moduleSize, shape);
        }
      }
    }

    drawLogo(qrCtx, targetSize, options);
    applyQrEffects(qrCanvas, effects || core.sanitizeEffectControls(), options);
    return qrCanvas;
  }

  function fitCanvasToPhoto() {
    if (!photoImage) {
      canvas.width = 900;
      canvas.height = 900;
      return;
    }

    const maxSide = 1400;
    const scale = Math.min(1, maxSide / Math.max(photoImage.naturalWidth, photoImage.naturalHeight));
    canvas.width = Math.round(photoImage.naturalWidth * scale);
    canvas.height = Math.round(photoImage.naturalHeight * scale);
  }

  function drawStandaloneQr(options, normalized) {
    fitCanvasToPhoto();
    const qrCanvas = makeQrCanvas(canvas.width, options, normalized, effectControls());
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(qrCanvas, 0, 0);
    message.textContent = "已生成 QR。上傳背景照片後，可以讓它藏進照片裡。";
  }

  function drawPhotoComposition(options, normalized) {
    const camouflage = camouflageControls();
    fitCanvasToPhoto();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(photoImage, 0, 0, canvas.width, canvas.height);

    const size = core.calculateOverlaySize(canvas.width, canvas.height, camouflage.areaPercent);
    if (size <= 0) {
      message.textContent = "QR 大小目前是 0%，照片中不會顯示 QR。";
      return;
    }
    const rawPoint = {
      x: (camouflage.xPercent / 100) * canvas.width,
      y: (camouflage.yPercent / 100) * canvas.height,
    };
    const point = core.clampPlacement(rawPoint, size, canvas.width, canvas.height);
    const qrCanvas = makeQrCanvas(Math.max(1, Math.round(size)), options, normalized, effectControls());

    ctx.save();
    ctx.globalAlpha = camouflage.opacity / 100;
    ctx.translate(point.x, point.y);
    ctx.rotate((camouflage.rotation * Math.PI) / 180);
    ctx.drawImage(qrCanvas, -size / 2, -size / 2, size, size);
    ctx.restore();

    message.textContent = "已合成到照片中。若掃描變慢，請提高透明度或降低旋轉角度。";
  }

  function render() {
    updateLabels();
    const options = currentOptions();
    const normalized = core.normalizeInput(textInput.value);

    if (!normalized) {
      hasQr = false;
      downloadBtn.disabled = true;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      message.textContent = "請先貼上一段網址或文字。";
      setStatus("等待輸入", "idle");
      return;
    }

    if (typeof window.qrcode !== "function") {
      hasQr = false;
      downloadBtn.disabled = true;
      message.textContent = "QR 產生器載入失敗，請確認網路後重新整理。";
      setStatus("需重新整理", "error");
      return;
    }

    if (photoImage) {
      drawPhotoComposition(options, normalized);
      setStatus("隱蔽模式", "ok");
    } else {
      drawStandaloneQr(options, normalized);
      setStatus("可掃描", "ok");
    }

    hasQr = true;
    downloadBtn.disabled = false;
  }

  function analyzeAndPlace() {
    if (!photoImage) return;
    fitCanvasToPhoto();

    const analysisCanvas = document.createElement("canvas");
    analysisCanvas.width = canvas.width;
    analysisCanvas.height = canvas.height;
    const analysisCtx = analysisCanvas.getContext("2d");
    analysisCtx.drawImage(photoImage, 0, 0, analysisCanvas.width, analysisCanvas.height);

    const camouflage = camouflageControls();
    const size = core.calculateOverlaySize(analysisCanvas.width, analysisCanvas.height, camouflage.areaPercent);
    const imageData = analysisCtx.getImageData(0, 0, analysisCanvas.width, analysisCanvas.height);
    const placement = core.findBestPlacement({
      data: imageData.data,
      width: imageData.width,
      height: imageData.height,
      size,
      angles: [0, 30, 60, 90, 120, 150, 180],
    });

    qrX.value = Math.round((placement.x / analysisCanvas.width) * 100);
    qrY.value = Math.round((placement.y / analysisCanvas.height) * 100);
    qrRotation.value = Math.round(placement.rotation);
    render();
  }

  function updateLogo(file) {
    if (logoObjectUrl) URL.revokeObjectURL(logoObjectUrl);
    logoImage = null;
    logoObjectUrl = "";

    if (!file) {
      render();
      return;
    }

    logoObjectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      logoImage = img;
      render();
    };
    img.onerror = function () {
      message.textContent = "圖案讀取失敗，請換一張圖片。";
      render();
    };
    img.src = logoObjectUrl;
  }

  function updatePhoto(file) {
    if (photoObjectUrl) URL.revokeObjectURL(photoObjectUrl);
    photoImage = null;
    photoObjectUrl = "";
    autoPlaceBtn.disabled = true;

    if (!file) {
      render();
      return;
    }

    photoObjectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      photoImage = img;
      autoPlaceBtn.disabled = false;
      analyzeAndPlace();
    };
    img.onerror = function () {
      message.textContent = "背景照片讀取失敗，請換一張圖片。";
      render();
    };
    img.src = photoObjectUrl;
  }

  function loadPhotoFromUrl(url) {
    photoImage = null;
    photoObjectUrl = "";
    autoPlaceBtn.disabled = true;
    const img = new Image();
    img.onload = function () {
      photoImage = img;
      autoPlaceBtn.disabled = false;
      render();
    };
    img.onerror = function () {
      message.textContent = "背景照片讀取失敗，請確認圖片路徑。";
      render();
    };
    img.src = url;
  }

  function applyStealthPreset() {
    textInput.value = "https://openai.com";
    document.querySelector("input[name='shape'][value='square']").checked = true;
    fgColor.value = "#4f4d4a";
    bgColor.value = "#c9c3bb";
    logoScale.value = "12";
    qrArea.value = "50";
    qrRotation.value = "90";
    qrOpacity.value = "70";
    qrX.value = "58";
    qrY.value = "68";
    interference.value = "100";
    noise.value = "200";
    grid.value = "200";
    embed.value = "200";
    sticker.value = "heart";
    stickerSize.value = "18";
    loadPhotoFromUrl("assets/bg-photo-2.png");
  }

  function canvasToPngBlob() {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  function triggerDownload(blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = core.downloadFilename(Boolean(photoImage));
    link.href = url;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveWithPicker(blob) {
    const handle = await window.showSaveFilePicker(core.downloadPickerOptions(Boolean(photoImage)));
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
  }

  async function downloadPng() {
    if (!hasQr) return;
    const blob = await canvasToPngBlob();
      if (!blob) {
        message.textContent = "PNG 產生失敗，請重新整理後再試一次。";
        return;
      }

    if (typeof window.showSaveFilePicker === "function") {
      try {
        await saveWithPicker(blob);
        message.textContent = "PNG 已儲存。";
        return;
      } catch (error) {
        if (error && error.name === "AbortError") {
          message.textContent = "已取消存檔。";
          return;
        }
      }
    }

    triggerDownload(blob);
    message.textContent = "PNG 已送出下載。";
  }

  function savePngToServer(filename) {
    if (!hasQr) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const reader = new FileReader();
      reader.onload = async function () {
        const base64 = String(reader.result).split(",")[1] || "";
        try {
          const response = await fetch("/save-png", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filename, base64 }),
          });
          const result = await response.json();
          message.textContent = result.ok ? `PNG 已儲存：${result.path}` : "PNG 儲存失敗。";
        } catch (error) {
          message.textContent = "PNG 儲存失敗，請改用下載按鈕。";
        }
      };
      reader.readAsDataURL(blob);
    }, "image/png");
  }

  function reset() {
    textInput.value = "https://openai.com";
    fgColor.value = "#211a1e";
    bgColor.value = "#ffffff";
    logoScale.value = "22";
    qrArea.value = "11";
    qrRotation.value = "90";
    qrOpacity.value = "68";
    qrX.value = "50";
    qrY.value = "50";
    interference.value = "35";
    noise.value = "18";
    grid.value = "14";
    embed.value = "18";
    sticker.value = "none";
    stickerSize.value = "0";
    document.querySelector("input[name='shape'][value='rounded']").checked = true;
    logoInput.value = "";
    photoInput.value = "";
    updateLogo(null);
    updatePhoto(null);
  }

  document.querySelectorAll("input, textarea").forEach((element) => {
    element.addEventListener("input", render);
    element.addEventListener("change", render);
  });
  logoInput.addEventListener("change", () => updateLogo(logoInput.files[0]));
  photoInput.addEventListener("change", () => updatePhoto(photoInput.files[0]));
  autoPlaceBtn.addEventListener("click", analyzeAndPlace);
  downloadBtn.addEventListener("click", downloadPng);
  resetBtn.addEventListener("click", reset);

  render();

  if (urlParams.get("preset") === "stealth") {
    applyStealthPreset();
  }

  if (urlParams.get("autosave") === "1") {
    setTimeout(() => savePngToServer("stealth-final.png"), 900);
  }
})();
