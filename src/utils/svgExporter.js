import {
  LETTER_COLORS,
  MAX_POLAROIDS,
  PHRASE,
  POSTER_WIDTH,
  computePolaroidSlots,
  getLayoutConfig,
} from "./posterRenderer";
import { buildPosterTeamList, layoutTeamNamesForPoster } from "./teamNames";

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function starPolygonPoints(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(" ");
}

/**
 * Converts an HTMLImageElement into an optimized high-res JPEG data URL
 * cropped cleanly to the target aspect ratio with progressive downscaling.
 */
function imageToCroppedDataUrl(img, targetW, targetH, verticalBias = 0.62, quality = 0.92) {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const imgRatio = imgW / imgH;
  const boxRatio = targetW / targetH;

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

  // Export at 2x target slot resolution (capped at source size) for crisp zooming inside SVG
  const outW = Math.min(Math.round(sw), Math.round(targetW * 2));
  const outH = Math.min(Math.round(sh), Math.round(targetH * 2));

  const c = document.createElement("canvas");
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  return c.toDataURL("image/jpeg", quality);
}

export function buildStandaloneSvg({ name, photos, bgImage, layoutId = "strip6x1" }) {
  const layout = getLayoutConfig(layoutId);
  const teamItems = buildPosterTeamList();
  const teamLayout = layoutTeamNamesForPoster(teamItems, POSTER_WIDTH - 340);
  const W = layout.width;
  const H = layout.height + teamLayout.extraHeight;
  const cx = W / 2;
  const displayName = (name || "Tu Nombre").trim();

  // Scale long names to fit cleanly
  let nameFontSize = 126;
  if (displayName.length > 22) {
    nameFontSize = Math.max(70, Math.round(126 * (22 / displayName.length)));
  }

  const bgDataUrl = bgImage ? imageToCroppedDataUrl(bgImage, W, H, 0.5, 0.9) : "";

  // Colorful underlined phrase elements
  const chars = Array.from(PHRASE);
  const cellW = 52;
  const spaceW = 42;
  const totalPhraseW = chars.reduce((acc, ch) => acc + (ch === " " ? spaceW : cellW), 0);
  let px = (W - totalPhraseW) / 2;
  let colorIdx = 0;
  const phraseNodes = [];

  for (const ch of chars) {
    if (ch === " ") {
      px += spaceW;
      continue;
    }
    const charCx = px + cellW / 2;
    const isHeart = ch === "<" || ch === "3";
    const isPunct = ch === "," || ch === "." || isHeart;

    if (isHeart) {
      phraseNodes.push(
        `<text x="${charCx.toFixed(1)}" y="968" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-weight="700" font-size="55" fill="#f472b6">${escapeXml(ch)}</text>`
      );
    } else if (isPunct) {
      phraseNodes.push(
        `<text x="${charCx.toFixed(1)}" y="968" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-weight="700" font-size="55" fill="#eef0fb">${escapeXml(ch)}</text>`
      );
    } else {
      const color = LETTER_COLORS[colorIdx % LETTER_COLORS.length];
      colorIdx++;
      phraseNodes.push(
        `<text x="${charCx.toFixed(1)}" y="968" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono', monospace" font-weight="700" font-size="55" fill="${color}">${escapeXml(ch)}</text>`
      );
      phraseNodes.push(
        `<rect x="${(charCx - 18).toFixed(1)}" y="1002" width="36" height="5.4" fill="${color}" />`
      );
    }
    px += cellW;
  }

  // Polaroids
  const hasPhotos = photos.length > 0;
  const maxForLayout = layout.maxPhotos || MAX_POLAROIDS;
  const count = hasPhotos ? Math.min(photos.length, maxForLayout) : maxForLayout;
  const slots = computePolaroidSlots(count, layoutId);
  const polaroidClips = [];
  const polaroidNodes = [];

  if (layoutId === "single1x1") {
    const accents = [
      [715, 1145, 22, 5.5, "#f7e2a0", 1],
      [665, 1215, 12, 3.2, "#f7e2a0", 0.7],
      [1685, 1170, 20, 5, "#f7e2a0", 1],
      [1725, 1245, 11, 3, "#f472b6", 0.75],
      [700, 1915, 16, 4.2, "#38bdf8", 0.8],
      [1705, 1930, 22, 5.5, "#f7e2a0", 1],
    ];
    for (const [sx, sy, outR, inR, col, op] of accents) {
      polaroidNodes.push(
        `<polygon points="${starPolygonPoints(sx, sy, outR, inR)}" fill="${col}" fill-opacity="${op}" />`
      );
    }
  }

  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const deg = ((s.angle * 180) / Math.PI).toFixed(2);
    const photoX = -s.frameW / 2 + s.padSide;
    const photoY = -s.frameH / 2 + s.padTop;
    const photoW = s.frameW - s.padSide * 2;
    const photoH = s.frameH - s.padTop - s.padBottom;
    const clipId = `polaroid-clip-${i}`;

    polaroidClips.push(
      `<clipPath id="${clipId}"><rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" /></clipPath>`
    );

    let innerContent = "";
    if (hasPhotos && photos[i]?.img) {
      const bias = layoutId === "grid3x2" ? 0.88 : 0.72;
      const photoDataUrl = imageToCroppedDataUrl(photos[i].img, photoW, photoH, bias, 0.92);
      innerContent = `<image href="${photoDataUrl}" x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />`;
    } else {
      innerContent = `
        <rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" fill="#221e58" />
        <text x="0" y="${photoY + photoH / 2}" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="600" font-size="24" fill="#e2e5f5">Foto ${i + 1}</text>
      `;
    }

    polaroidNodes.push(`
      <g transform="translate(${s.centerX.toFixed(1)}, ${s.centerY.toFixed(1)}) rotate(${deg})" filter="url(#card-shadow)">
        <rect x="${(-s.frameW / 2).toFixed(1)}" y="${(-s.frameH / 2).toFixed(1)}" width="${s.frameW}" height="${s.frameH}" fill="#fbf9f3" />
        ${innerContent}
      </g>
    `);
  }

  const outer = 48;
  const inner = 62;
  const corners = [
    [outer, outer],
    [W - outer, outer],
    [outer, H - outer],
    [W - outer, H - outer],
  ];

  const baseY = layout.bottomSectionY;
  const firstRowY = baseY + 56 + teamLayout.lineHeight / 2;
  const teamNodes = [];

  if (teamLayout.rows.length > 0) {
    for (let r = 0; r < teamLayout.rows.length; r++) {
      const row = teamLayout.rows[r];
      const rowY = firstRowY + r * teamLayout.lineHeight;
      let x = cx - row.totalW / 2;
      for (let i = 0; i < row.items.length; i++) {
        const item = row.items[i];
        const itemCx = x + item.width / 2;
        teamNodes.push(
          `<text x="${itemCx.toFixed(1)}" y="${rowY.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="500" font-size="${teamLayout.fontSize}" fill="${item.color}" fill-opacity="0.82">${escapeXml(item.name)}</text>`
        );
        x += item.width;
        if (i < row.items.length - 1) {
          teamNodes.push(
            `<text x="${(x + teamLayout.sepGap / 2).toFixed(1)}" y="${rowY.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="500" font-size="${teamLayout.fontSize}" fill="#ebd082" fill-opacity="0.36">·</text>`
          );
          x += teamLayout.sepGap;
        }
      }
    }
  }

  const teamValuesSvg = teamNodes.join("\n    ");
  const footerY = layout.footerY + teamLayout.extraHeight;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700&amp;family=Playfair+Display:ital,wght@0,700;1,700&amp;family=Plus+Jakarta+Sans:wght@500;600;700;800&amp;display=swap');
    </style>
    <linearGradient id="bg-veil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0a26" stop-opacity="0.42" />
      <stop offset="45%" stop-color="#120f38" stop-opacity="0.52" />
      <stop offset="76%" stop-color="#120f38" stop-opacity="0.48" />
      <stop offset="100%" stop-color="#0a0922" stop-opacity="0.74" />
    </linearGradient>
    <linearGradient id="footer-divider" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ebd082" stop-opacity="0" />
      <stop offset="50%" stop-color="#ebd082" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#ebd082" stop-opacity="0" />
    </linearGradient>
    <filter id="card-shadow" x="-15%" y="-15%" width="130%" height="135%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#030314" flood-opacity="0.62" />
    </filter>
    <filter id="text-shadow" x="-10%" y="-20%" width="120%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000000" flood-opacity="0.55" />
    </filter>
    ${polaroidClips.join("\n    ")}
  </defs>

  <!-- Fondo pixel-art navideño -->
  <rect width="${W}" height="${H}" fill="#0e0d30" />
  ${bgDataUrl ? `<image href="${bgDataUrl}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" />` : ""}
  <rect width="${W}" height="${H}" fill="url(#bg-veil)" />

  <!-- Marco dorado doble y estrellas de esquina -->
  <rect x="${outer}" y="${outer}" width="${W - outer * 2}" height="${H - outer * 2}" fill="none" stroke="#ebd082" stroke-opacity="0.85" stroke-width="3.5" />
  <rect x="${inner}" y="${inner}" width="${W - inner * 2}" height="${H - inner * 2}" fill="none" stroke="#ebd082" stroke-opacity="0.36" stroke-width="1.6" />
  ${corners.map(([sx, sy]) => `<polygon points="${starPolygonPoints(sx, sy, 22, 6)}" fill="#f7e2a0" />`).join("\n  ")}

  <!-- Logo Tri vectorial -->
  <g transform="translate(${cx - 141}, 88) scale(1.0846)" filter="url(#card-shadow)">
    <rect x="0" y="0" width="260" height="205" rx="24" fill="#ffffff" />
    <g fill="#5b2c83" transform="translate(20, 4)">
      <path d="M28 30 H102 V48 H76 V106 C76 120 84 127 97 127 C102 127 107 126 111 123 V143 C105 146 97 147 88 147 C64 147 54 131 54 107 V48 H28 Z" />
      <path d="M118 63 H139 V80 C144 68 154 61 167 61 C170 61 172 61 175 62 V82 C171 81 167 81 164 81 C149 81 140 91 140 108 V145 H118 Z" />
      <rect x="181" y="63" width="22" height="82" rx="3" />
      <circle cx="192" cy="41" r="12.5" />
    </g>
    <text x="130" y="180" text-anchor="middle" fill="#4a276b" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="10.2" font-weight="700" letter-spacing="1.05">TALENT · RECRUITMENT · INNOVATION</text>
  </g>

  <!-- Encabezado y nombre -->
  <g filter="url(#text-shadow)">
    <text x="${cx - 44}" y="362" text-anchor="end" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="35" fill="#f4ead4">T R I   C O N E C T A D O S</text>
    <text x="${cx + 44}" y="362" text-anchor="start" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="35" fill="#f4ead4">N A V I D A D   2 0 2 6</text>
    <polygon points="${starPolygonPoints(cx, 360, 17, 4.8)}" fill="#f2d684" />

    <text x="${cx}" y="472" text-anchor="middle" dominant-baseline="central" font-family="'Playfair Display', Georgia, serif" font-style="italic" font-weight="700" font-size="116" fill="#ffffff">El poder de estar unidos</text>

    <text x="${cx}" y="574" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="33" letter-spacing="4.8" fill="#ebdcb9">RECONOCIMIENTO A LA SOLIDARIDAD</text>

    <text x="${cx}" y="698" text-anchor="middle" dominant-baseline="central" font-family="'Playfair Display', Georgia, serif" font-weight="700" font-size="${nameFontSize}" fill="#ffffff">${escapeXml(displayName)}</text>

    <text x="${cx}" y="804" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="43" fill="#ffffff">Gracias por poner tu talento al servicio del equipo.</text>
    <text x="${cx}" y="868" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="500" font-size="38" fill="#dde0f4">Esta frase lleva un pedacito de cada uno de nosotros.</text>
  </g>

  <!-- Frase colorida -->
  <g>
    ${phraseNodes.join("\n    ")}
  </g>

  <!-- Polaroids -->
  ${polaroidNodes.join("\n")}

  <!-- Sección inferior -->
  <g filter="url(#text-shadow)">
    <text x="${cx}" y="${baseY}" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="48" fill="#ffffff">TODOS GANAMOS</text>
    <polygon points="${starPolygonPoints(cx - 262, baseY - 2, 22, 6)}" fill="#f5da8c" />
    <polygon points="${starPolygonPoints(cx + 262, baseY - 2, 22, 6)}" fill="#f5da8c" />

    ${teamValuesSvg}

    <line x1="${cx - 460}" y1="${footerY - 46}" x2="${cx + 460}" y2="${footerY - 46}" stroke="url(#footer-divider)" stroke-width="1.5" />
    <text x="${cx}" y="${footerY}" text-anchor="middle" dominant-baseline="central" font-family="'Plus Jakarta Sans', sans-serif" font-weight="600" font-size="34" fill="#e8eaf8">TRI DIGITAL   ·   18 de diciembre de 2026   ·   Una misión. Un equipo.</text>
  </g>
</svg>`;
}
