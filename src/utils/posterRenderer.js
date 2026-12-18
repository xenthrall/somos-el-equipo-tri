import { buildPosterTeamList, layoutTeamNamesForPoster } from "./teamNames";

export const POSTER_WIDTH = 2400;
export const MAX_POLAROIDS = 6;
export const PHRASE = "Cuando nos unimos, todo es posible <3";

export const LETTER_COLORS = ["#c084fc", "#38bdf8", "#f472b6", "#facc15", "#4ade80"];

export const LAYOUTS = {
  strip6x1: {
    id: "strip6x1",
    label: "6×1 Clásico",
    maxPhotos: 6,
    width: 2400,
    height: 1920,
    polaroidsStartY: 1035,
    bottomSectionY: 1560,
    footerY: 1810,
  },
  grid3x2: {
    id: "grid3x2",
    label: "3×2 Grande (HD)",
    maxPhotos: 6,
    width: 2400,
    height: 2540,
    polaroidsStartY: 1040,
    bottomSectionY: 2205,
    footerY: 2440,
  },
  single1x1: {
    id: "single1x1",
    label: "1 Foto",
    maxPhotos: 1,
    width: 2400,
    height: 2450,
    polaroidsStartY: 1045,
    bottomSectionY: 2120,
    footerY: 2358,
  },
};

const ANGLES_6X1 = [-0.042, 0.03, -0.024, 0.032, -0.034, 0.026];
const ANGLES_3X2 = [-0.022, 0.014, -0.018, 0.018, -0.015, 0.022];

export function getLayoutConfig(layoutId) {
  return LAYOUTS[layoutId] || LAYOUTS.strip6x1;
}

export function encodeAssetPath(src) {
  return src
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export function loadImageElement(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function loadTriLogoImage() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 205" width="260" height="205">
      <rect x="0" y="0" width="260" height="205" rx="24" fill="#ffffff"/>
      <g fill="#5b2c83" transform="translate(20, 4)">
        <path d="M28 30 H102 V48 H76 V106 C76 120 84 127 97 127 C102 127 107 126 111 123 V143 C105 146 97 147 88 147 C64 147 54 131 54 107 V48 H28 Z"/>
        <path d="M118 63 H139 V80 C144 68 154 61 167 61 C170 61 172 61 175 62 V82 C171 81 167 81 164 81 C149 81 140 91 140 108 V145 H118 Z"/>
        <rect x="181" y="63" width="22" height="82" rx="3"/>
        <circle cx="192" cy="41" r="12.5"/>
      </g>
      <text x="130" y="180" text-anchor="middle" fill="#4a276b" font-family="Arial, Helvetica, sans-serif" font-size="10.2" font-weight="700" letter-spacing="1.05">TALENT · RECRUITMENT · INNOVATION</text>
    </svg>
  `.trim();
  return loadImageElement("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
}

/**
 * Computes the polaroid slots geometry shared between Canvas renderer and SVG exporter.
 */
export function computePolaroidSlots(count, layoutId) {
  const safeCount = Math.max(1, count);
  if (layoutId === "single1x1") {
    const frameW = 810;
    const frameH = 985;
    const centerX = POSTER_WIDTH / 2;
    const centerY = 1545;
    return [
      {
        slot: 0,
        centerX,
        centerY,
        frameW,
        frameH,
        padSide: 24,
        padTop: 24,
        padBottom: 62,
        angle: -0.014,
        x: centerX - frameW / 2,
        y: centerY - frameH / 2,
        w: frameW,
        h: frameH,
      },
    ];
  }

  if (layoutId === "grid3x2") {
    const cols = Math.min(3, safeCount);
    const rows = Math.ceil(safeCount / 3);
    const frameW = 550;
    const frameH = 528;
    const gapX = 46;
    const gapY = 34;
    const startY = 1045;
    const slots = [];

    for (let i = 0; i < safeCount; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const itemsInRow = row === rows - 1 ? safeCount - row * 3 : cols;
      const rowW = itemsInRow * frameW + (itemsInRow - 1) * gapX;
      const startX = (POSTER_WIDTH - rowW) / 2;
      const centerX = startX + col * (frameW + gapX) + frameW / 2;
      const centerY = startY + row * (frameH + gapY) + frameH / 2;

      slots.push({
        slot: i,
        centerX,
        centerY,
        frameW,
        frameH,
        padSide: 16,
        padTop: 16,
        padBottom: 38,
        angle: ANGLES_3X2[i % ANGLES_3X2.length],
        x: centerX - frameW / 2,
        y: centerY - frameH / 2,
        w: frameW,
        h: frameH,
      });
    }
    return slots;
  }

  // 6x1 Clásico (taller 3:4-friendly polaroids at Ultra-HD 2400px width)
  const frameW = 344;
  const frameH = 408;
  const gap = 22;
  const totalW = safeCount * frameW + (safeCount - 1) * gap;
  const startX = (POSTER_WIDTH - totalW) / 2;
  const centerY = 1255;

  return Array.from({ length: safeCount }, (_, i) => {
    const centerX = startX + i * (frameW + gap) + frameW / 2;
    return {
      slot: i,
      centerX,
      centerY,
      frameW,
      frameH,
      padSide: 14,
      padTop: 14,
      padBottom: 34,
      angle: ANGLES_6X1[i % ANGLES_6X1.length],
      x: centerX - frameW / 2,
      y: centerY - frameH / 2,
      w: frameW,
      h: frameH,
    };
  });
}

function drawFourPointStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Progressive multi-step downscaling to avoid single-pass Canvas aliasing
 * when shrinking 4000px+ photos down to polaroid size.
 */
function drawCrispCoverImage(ctx, img, x, y, w, h, verticalBias = 0.6) {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  if (!imgW || !imgH) return;

  const imgRatio = imgW / imgH;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (imgRatio > boxRatio) {
    sw = imgH * boxRatio;
    sx = (imgW - sw) / 2;
  } else {
    sh = imgW / boxRatio;
    sy = (imgH - sh) * verticalBias;
  }

  // If downscaling by more than 2x, step down progressively by 0.5x per pass
  if (sw > w * 2 && sh > h * 2) {
    let curW = Math.round(sw);
    let curH = Math.round(sh);
    let srcCanvas = document.createElement("canvas");
    srcCanvas.width = Math.max(Math.round(w * 2), Math.round(curW * 0.5));
    srcCanvas.height = Math.max(Math.round(h * 2), Math.round(curH * 0.5));
    let sctx = srcCanvas.getContext("2d");
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(img, sx, sy, sw, sh, 0, 0, srcCanvas.width, srcCanvas.height);

    curW = srcCanvas.width;
    curH = srcCanvas.height;

    while (curW > w * 2 && curH > h * 2) {
      const nextW = Math.max(Math.round(w), Math.round(curW * 0.5));
      const nextH = Math.max(Math.round(h), Math.round(curH * 0.5));
      const nextCanvas = document.createElement("canvas");
      nextCanvas.width = nextW;
      nextCanvas.height = nextH;
      const nctx = nextCanvas.getContext("2d");
      nctx.imageSmoothingEnabled = true;
      nctx.imageSmoothingQuality = "high";
      nctx.drawImage(srcCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
      srcCanvas = nextCanvas;
      curW = nextW;
      curH = nextH;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(srcCanvas, 0, 0, curW, curH, x, y, w, h);
    return;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawSpacedText(ctx, text, centerX, y, letterSpacing) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
  let x = centerX - totalWidth / 2;
  ctx.textAlign = "left";
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + letterSpacing;
  }
}

/**
 * Draws the 16:9 pixel-art Christmas landscape full-width across any poster height
 * by anchoring the starry sky + crescent moon at the top and the mountains +
 * Christmas tree + snowy village at the bottom, joined by a seamless royal-indigo
 * night sky bridge. Exported so the SVG exporter uses the exact same composition.
 */
export function drawBackground(ctx, bgImage, height) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, "#050731");
  skyGrad.addColorStop(0.32, "#0a0c44");
  skyGrad.addColorStop(0.65, "#0c0e48");
  skyGrad.addColorStop(1, "#090a36");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, POSTER_WIDTH, height);

  if (bgImage) {
    const imgW = bgImage.naturalWidth || bgImage.width;
    const imgH = bgImage.naturalHeight || bgImage.height;
    const scale = POSTER_WIDTH / imgW;
    const fullScaledH = imgH * scale;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (fullScaledH >= height) {
      drawCrispCoverImage(ctx, bgImage, 0, 0, POSTER_WIDTH, height, 0.5);
    } else {
      // Split at 33.5% height (clean sky band between upper clouds/moon and lower mountain peaks)
      const splitRatio = 0.335;
      const srcSplitY = Math.round(imgH * splitRatio);
      const topDestH = Math.round(srcSplitY * scale);
      const bottomSrcH = imgH - srcSplitY;
      const bottomDestH = Math.round(bottomSrcH * scale);
      const bottomDestY = height - bottomDestH;

      // Top starry sky + crescent moon + upper clouds
      ctx.drawImage(bgImage, 0, 0, imgW, srcSplitY, 0, 0, POSTER_WIDTH, topDestH);

      // Bottom mountains + glowing Christmas tree + snowy village
      ctx.drawImage(
        bgImage,
        0,
        srcSplitY,
        imgW,
        bottomSrcH,
        0,
        bottomDestY,
        POSTER_WIDTH,
        bottomDestH
      );

      // Soft feathered transitions into the middle royal-indigo sky bridge
      const topFeather = ctx.createLinearGradient(0, topDestH - 110, 0, topDestH + 20);
      topFeather.addColorStop(0, "rgba(10, 12, 68, 0)");
      topFeather.addColorStop(1, "rgba(10, 12, 68, 1)");
      ctx.fillStyle = topFeather;
      ctx.fillRect(0, topDestH - 110, POSTER_WIDTH, 130);

      const bottomFeather = ctx.createLinearGradient(0, bottomDestY - 20, 0, bottomDestY + 115);
      bottomFeather.addColorStop(0, "rgba(11, 13, 69, 1)");
      bottomFeather.addColorStop(1, "rgba(11, 13, 69, 0)");
      ctx.fillStyle = bottomFeather;
      ctx.fillRect(0, bottomDestY - 20, POSTER_WIDTH, 135);
    }
    ctx.restore();
  }

  // Atmospheric veil: keeps moon & tree luminous while ensuring crisp legibility over the bright snow
  const veil = ctx.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, "rgba(6, 7, 34, 0.18)");
  veil.addColorStop(0.28, "rgba(9, 10, 44, 0.24)");
  veil.addColorStop(0.62, "rgba(10, 11, 46, 0.34)");
  veil.addColorStop(0.82, "rgba(8, 9, 36, 0.68)");
  veil.addColorStop(1, "rgba(7, 8, 30, 0.84)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, POSTER_WIDTH, height);

  // Soft center radial glow behind the main header & name
  const glow = ctx.createRadialGradient(POSTER_WIDTH / 2, 560, 80, POSTER_WIDTH / 2, 560, 940);
  glow.addColorStop(0, "rgba(96, 78, 196, 0.16)");
  glow.addColorStop(1, "rgba(10, 11, 46, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, POSTER_WIDTH, height);
}

function drawGoldenFrame(ctx, height) {
  const outer = 48;
  const inner = 62;

  ctx.save();
  ctx.strokeStyle = "rgba(235, 208, 130, 0.85)";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(outer, outer, POSTER_WIDTH - outer * 2, height - outer * 2);

  ctx.strokeStyle = "rgba(235, 208, 130, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(inner, inner, POSTER_WIDTH - inner * 2, height - inner * 2);

  const corners = [
    [outer, outer],
    [POSTER_WIDTH - outer, outer],
    [outer, height - outer],
    [POSTER_WIDTH - outer, height - outer],
  ];
  for (const [cx, cy] of corners) {
    drawFourPointStar(ctx, cx, cy, 22, 6, "#f7e2a0");
  }
  ctx.restore();
}

function drawHeaderAndName(ctx, name, logoImage) {
  const cx = POSTER_WIDTH / 2;

  // White rounded Tri badge (extra horizontal & bottom breathing room for tagline)
  const logoW = 282;
  const logoH = 222;
  const logoX = cx - logoW / 2;
  const logoY = 88;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 14;
  if (logoImage) {
    ctx.drawImage(logoImage, logoX, logoY, logoW, logoH);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(logoX, logoY, logoW, logoH);
  }
  ctx.restore();

  // TRI CONECTADOS ✦ NAVIDAD 2026
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.font = '700 35px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#f4ead4";
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 12;
  ctx.textAlign = "right";
  ctx.fillText("T R I   C O N E C T A D O S", cx - 44, 362);
  ctx.textAlign = "left";
  ctx.fillText("N A V I D A D   2 0 2 6", cx + 44, 362);
  ctx.shadowBlur = 0;
  drawFourPointStar(ctx, cx, 360, 17, 4.8, "#f2d684");
  ctx.restore();

  // "El poder de estar unidos"
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'italic 700 116px "Playfair Display", Georgia, serif';
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 26;
  ctx.fillText("El poder de estar unidos", cx, 472);
  ctx.restore();

  // "RECONOCIMIENTO A LA SOLIDARIDAD"
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.font = '700 33px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ebdcb9";
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 12;
  drawSpacedText(ctx, "RECONOCIMIENTO A LA SOLIDARIDAD", cx, 574, 4.8);
  ctx.restore();

  // Dynamic Teammate Name (auto-scales smoothly)
  const displayName = (name || "Tu Nombre").trim();
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fontSize = 126;
  ctx.font = `700 ${fontSize}px "Playfair Display", Georgia, serif`;
  while (ctx.measureText(displayName).width > POSTER_WIDTH - 320 && fontSize > 64) {
    fontSize -= 3;
    ctx.font = `700 ${fontSize}px "Playfair Display", Georgia, serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(255, 255, 255, 0.25)";
  ctx.shadowBlur = 34;
  ctx.fillText(displayName, cx, 698);
  ctx.restore();

  // Subtitles
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 14;

  ctx.font = '700 43px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Gracias por poner tu talento al servicio del equipo.", cx, 804);

  ctx.font = '500 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#dde0f4";
  ctx.fillText("Esta frase lleva un pedacito de cada uno de nosotros.", cx, 868);
  ctx.restore();
}

function drawColorfulPhrase(ctx) {
  const y = 968;
  const chars = Array.from(PHRASE);
  const cellW = 52;
  const spaceW = 42;

  const totalW = chars.reduce((acc, ch) => acc + (ch === " " ? spaceW : cellW), 0);
  let x = (POSTER_WIDTH - totalW) / 2;
  let colorIdx = 0;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 55px "JetBrains Mono", monospace';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === " ") {
      x += spaceW;
      continue;
    }

    const cx = x + cellW / 2;
    const isHeart = ch === "<" || ch === "3";
    const isPunct = ch === "," || ch === "." || isHeart;

    if (isHeart) {
      ctx.fillStyle = "#f472b6";
      ctx.shadowColor = "rgba(244, 114, 182, 0.6)";
      ctx.shadowBlur = 16;
      ctx.fillText(ch, cx, y);
      ctx.shadowBlur = 0;
    } else if (isPunct) {
      ctx.fillStyle = "#eef0fb";
      ctx.fillText(ch, cx, y);
    } else {
      const color = LETTER_COLORS[colorIdx % LETTER_COLORS.length];
      colorIdx++;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillText(ch, cx, y);
      ctx.shadowBlur = 0;

      ctx.fillStyle = color;
      ctx.fillRect(cx - 18, y + 34, 36, 5.4);
    }

    x += cellW;
  }
  ctx.restore();
}

function drawPolaroids(ctx, photos, layoutId) {
  const layout = getLayoutConfig(layoutId);
  const hasPhotos = photos.length > 0;
  const count = hasPhotos
    ? Math.min(photos.length, layout.maxPhotos || MAX_POLAROIDS)
    : layout.maxPhotos || MAX_POLAROIDS;
  const slots = computePolaroidSlots(count, layoutId);

  // Subtle decorative golden sparkles flanking the centerpiece 1-photo polaroid
  if (layoutId === "single1x1") {
    const accents = [
      [715, 1145, 22, 5.5, "#f7e2a0"],
      [665, 1215, 12, 3.2, "rgba(247, 226, 160, 0.7)"],
      [1685, 1170, 20, 5, "#f7e2a0"],
      [1725, 1245, 11, 3, "rgba(244, 114, 182, 0.75)"],
      [700, 1915, 16, 4.2, "rgba(56, 189, 248, 0.8)"],
      [1705, 1930, 22, 5.5, "#f7e2a0"],
    ];
    for (const [sx, sy, outR, inR, col] of accents) {
      drawFourPointStar(ctx, sx, sy, outR, inR, col);
    }
  }

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];

    ctx.save();
    ctx.translate(s.centerX, s.centerY);
    ctx.rotate(s.angle);

    // Polaroid frame
    ctx.shadowColor = "rgba(3, 3, 20, 0.64)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = "#fbf9f3";
    ctx.fillRect(-s.frameW / 2, -s.frameH / 2, s.frameW, s.frameH);
    ctx.shadowColor = "transparent";

    const photoX = -s.frameW / 2 + s.padSide;
    const photoY = -s.frameH / 2 + s.padTop;
    const photoW = s.frameW - s.padSide * 2;
    const photoH = s.frameH - s.padTop - s.padBottom;

    if (hasPhotos && photos[i]?.img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(photoX, photoY, photoW, photoH);
      ctx.clip();
      // Prioritize the lower portion in 3x2 so full bodies & faces are cleanly visible instead of excess sky
      const bias = layoutId === "grid3x2" ? 0.88 : 0.72;
      drawCrispCoverImage(ctx, photos[i].img, photoX, photoY, photoW, photoH, bias);
      ctx.restore();
    } else {
      const phGrad = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
      phGrad.addColorStop(0, "#1c1a4d");
      phGrad.addColorStop(1, "#2a235e");
      ctx.fillStyle = phGrad;
      ctx.fillRect(photoX, photoY, photoW, photoH);
      drawFourPointStar(ctx, 0, photoY + photoH / 2, 22, 6, "rgba(235, 208, 130, 0.45)");
    }

    ctx.restore();
  }

  return slots;
}

function drawBottomSection(ctx, layout, teamLayout) {
  const cx = POSTER_WIDTH / 2;
  const baseY = layout.bottomSectionY;

  // ✦ TODOS GANAMOS ✦
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 16;
  ctx.fillText("TODOS GANAMOS", cx, baseY);
  ctx.shadowBlur = 0;

  drawFourPointStar(ctx, cx - 256, baseY - 2, 20, 5.5, "#f5da8c");
  drawFourPointStar(ctx, cx + 256, baseY - 2, 20, 5.5, "#f5da8c");
  ctx.restore();

  // Soft, borderless floating rows of teammates directly over the winter village
  if (teamLayout.rows.length > 0) {
    const firstRowY = baseY + 56 + teamLayout.lineHeight / 2;
    ctx.save();
    ctx.textBaseline = "middle";

    for (let r = 0; r < teamLayout.rows.length; r++) {
      const row = teamLayout.rows[r];
      const rowY = firstRowY + r * teamLayout.lineHeight;
      ctx.font = `500 ${teamLayout.fontSize}px "Plus Jakarta Sans", sans-serif`;

      const exactWidths = row.items.map((item) => ctx.measureText(item.name).width);
      const totalExactW =
        exactWidths.reduce((sum, w) => sum + w, 0) +
        teamLayout.sepGap * Math.max(0, row.items.length - 1);

      let x = cx - totalExactW / 2;
      for (let i = 0; i < row.items.length; i++) {
        const item = row.items[i];
        ctx.globalAlpha = 0.82;
        ctx.textAlign = "left";
        ctx.fillStyle = item.color;
        ctx.shadowColor = "rgba(6, 5, 24, 0.92)";
        ctx.shadowBlur = 10;
        ctx.fillText(item.name, x, rowY);

        x += exactWidths[i];
        if (i < row.items.length - 1) {
          ctx.globalAlpha = 0.36;
          ctx.textAlign = "center";
          ctx.fillStyle = "#ebd082";
          ctx.shadowBlur = 0;
          ctx.fillText("·", x + teamLayout.sepGap / 2, rowY);
          x += teamLayout.sepGap;
        }
      }
    }
    ctx.restore();
  }

  // Subtle golden divider above footer
  const footerY = layout.footerY + teamLayout.extraHeight;
  ctx.save();
  const lineGrad = ctx.createLinearGradient(cx - 420, 0, cx + 420, 0);
  lineGrad.addColorStop(0, "rgba(235, 208, 130, 0)");
  lineGrad.addColorStop(0.5, "rgba(235, 208, 130, 0.28)");
  lineGrad.addColorStop(1, "rgba(235, 208, 130, 0)");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 420, footerY - 44);
  ctx.lineTo(cx + 420, footerY - 44);
  ctx.stroke();
  ctx.restore();

  // Footer
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 33px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#e8eaf8";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 14;
  ctx.fillText(
    "TRI DIGITAL   ·   18 de diciembre de 2026   ·   Una misión. Un equipo.",
    cx,
    footerY
  );
  ctx.restore();
}

export function renderPoster(canvas, { name, photos, bgImage, logoImage, layoutId = "strip6x1" }) {
  const layout = getLayoutConfig(layoutId);
  const teamItems = buildPosterTeamList();
  const teamLayout = layoutTeamNamesForPoster(teamItems, POSTER_WIDTH - 340);
  const totalHeight = layout.height + teamLayout.extraHeight;

  if (canvas.width !== layout.width || canvas.height !== totalHeight) {
    canvas.width = layout.width;
    canvas.height = totalHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  drawBackground(ctx, bgImage, totalHeight);
  drawGoldenFrame(ctx, totalHeight);
  drawHeaderAndName(ctx, name, logoImage);
  drawColorfulPhrase(ctx);
  const hitboxes = drawPolaroids(ctx, photos, layoutId);
  drawBottomSection(ctx, layout, teamLayout);
  return { hitboxes, width: layout.width, height: totalHeight };
}
