export const POSTER_WIDTH = 1600;
export const POSTER_HEIGHT = 1260;
export const MAX_POLAROIDS = 6;
export const PHRASE = "Cuando nos unimos, todo es posible <3";

const LETTER_COLORS = ["#c084fc", "#38bdf8", "#f472b6", "#facc15", "#4ade80"];
const POLAROID_ANGLES = [-0.046, 0.033, -0.026, 0.036, -0.037, 0.028];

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
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 190" width="220" height="190">
      <rect x="0" y="0" width="220" height="190" rx="22" fill="#ffffff"/>
      <g fill="#5b2c83">
        <path d="M28 32 H102 V50 H76 V108 C76 122 84 129 97 129 C102 129 107 128 111 125 V145 C105 148 97 149 88 149 C64 149 54 133 54 109 V50 H28 Z"/>
        <path d="M118 65 H139 V82 C144 70 154 63 167 63 C170 63 172 63 175 64 V84 C171 83 167 83 164 83 C149 83 140 93 140 110 V147 H118 Z"/>
        <rect x="181" y="65" width="22" height="82" rx="3"/>
        <circle cx="192" cy="43" r="12.5"/>
      </g>
      <text x="110" y="174" text-anchor="middle" fill="#5e4b73" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="700" letter-spacing="1.4">TALENT · RECRUITMENT · INNOVATION</text>
    </svg>
  `.trim();
  return loadImageElement("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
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

function drawCoverImage(ctx, img, x, y, w, h, verticalBias = 0.35) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * verticalBias;
  }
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

function drawBackground(ctx, bgImage) {
  if (bgImage) {
    drawCoverImage(ctx, bgImage, 0, 0, POSTER_WIDTH, POSTER_HEIGHT, 0.5);
  } else {
    const fallback = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT);
    fallback.addColorStop(0, "#0b0b29");
    fallback.addColorStop(0.5, "#171447");
    fallback.addColorStop(1, "#121036");
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  }

  // Atmospheric indigo veil so foreground typography & polaroids remain crisp
  const veil = ctx.createLinearGradient(0, 0, 0, POSTER_HEIGHT);
  veil.addColorStop(0, "rgba(11, 10, 38, 0.42)");
  veil.addColorStop(0.45, "rgba(18, 15, 56, 0.52)");
  veil.addColorStop(0.75, "rgba(18, 15, 56, 0.48)");
  veil.addColorStop(1, "rgba(10, 9, 34, 0.72)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Soft center radial glow
  const glow = ctx.createRadialGradient(
    POSTER_WIDTH / 2,
    430,
    60,
    POSTER_WIDTH / 2,
    430,
    620
  );
  glow.addColorStop(0, "rgba(106, 78, 198, 0.16)");
  glow.addColorStop(1, "rgba(16, 14, 48, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
}

function drawGoldenFrame(ctx) {
  const outer = 32;
  const inner = 42;

  ctx.save();
  ctx.strokeStyle = "rgba(235, 208, 130, 0.85)";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(outer, outer, POSTER_WIDTH - outer * 2, POSTER_HEIGHT - outer * 2);

  ctx.strokeStyle = "rgba(235, 208, 130, 0.36)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(inner, inner, POSTER_WIDTH - inner * 2, POSTER_HEIGHT - inner * 2);

  const corners = [
    [outer, outer],
    [POSTER_WIDTH - outer, outer],
    [outer, POSTER_HEIGHT - outer],
    [POSTER_WIDTH - outer, POSTER_HEIGHT - outer],
  ];
  for (const [cx, cy] of corners) {
    drawFourPointStar(ctx, cx, cy, 15, 4, "#f7e2a0");
  }
  ctx.restore();
}

function drawHeaderAndName(ctx, name, logoImage) {
  const cx = POSTER_WIDTH / 2;

  // White rounded Tri badge
  const logoW = 162;
  const logoH = 140;
  const logoX = cx - logoW / 2;
  const logoY = 64;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 9;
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
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#f4ead4";
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 8;
  ctx.textAlign = "right";
  ctx.fillText("T R I   C O N E C T A D O S", cx - 30, 242);
  ctx.textAlign = "left";
  ctx.fillText("N A V I D A D   2 0 2 6", cx + 30, 242);
  ctx.shadowBlur = 0;
  drawFourPointStar(ctx, cx, 241, 11.5, 3.2, "#f2d684");
  ctx.restore();

  // "El poder de estar unidos"
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = 'italic 700 78px "Playfair Display", Georgia, serif';
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 18;
  ctx.fillText("El poder de estar unidos", cx, 316);
  ctx.restore();

  // "RECONOCIMIENTO A LA SOLIDARIDAD"
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ebdcb9";
  ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
  ctx.shadowBlur = 8;
  drawSpacedText(ctx, "RECONOCIMIENTO A LA SOLIDARIDAD", cx, 384, 3.2);
  ctx.restore();

  // Dynamic Teammate Name (auto-scales smoothly)
  const displayName = (name || "Tu Nombre").trim();
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fontSize = 84;
  ctx.font = `700 ${fontSize}px "Playfair Display", Georgia, serif`;
  while (ctx.measureText(displayName).width > POSTER_WIDTH - 220 && fontSize > 42) {
    fontSize -= 2;
    ctx.font = `700 ${fontSize}px "Playfair Display", Georgia, serif`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(255, 255, 255, 0.25)";
  ctx.shadowBlur = 24;
  ctx.fillText(displayName, cx, 468);
  ctx.restore();

  // Subtitles
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 10;

  ctx.font = '700 29px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Gracias por poner tu talento al servicio del equipo.", cx, 538);

  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#dde0f4";
  ctx.fillText("Esta frase lleva un pedacito de cada uno de nosotros.", cx, 582);
  ctx.restore();
}

function drawColorfulPhrase(ctx) {
  const y = 660;
  const chars = Array.from(PHRASE);
  const cellW = 35;
  const spaceW = 28;

  const totalW = chars.reduce((acc, ch) => acc + (ch === " " ? spaceW : cellW), 0);
  let x = (POSTER_WIDTH - totalW) / 2;
  let colorIdx = 0;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 37px "JetBrains Mono", monospace';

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
      ctx.shadowBlur = 12;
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
      ctx.shadowBlur = 10;
      ctx.fillText(ch, cx, y);
      ctx.shadowBlur = 0;

      // Colored underline bar
      ctx.fillStyle = color;
      ctx.fillRect(cx - 12, y + 23, 24, 3.6);
    }

    x += cellW;
  }
  ctx.restore();
}

function drawPolaroids(ctx, photos) {
  const hitboxes = [];
  const hasPhotos = photos.length > 0;
  const count = hasPhotos ? photos.length : MAX_POLAROIDS;

  const frameW = 224;
  const frameH = 238;
  const gap = 16;
  const totalW = count * frameW + (count - 1) * gap;
  const startX = (POSTER_WIDTH - totalW) / 2;
  const centerY = 828;

  for (let i = 0; i < count; i++) {
    const centerX = startX + i * (frameW + gap) + frameW / 2;
    const angle = POLAROID_ANGLES[i % POLAROID_ANGLES.length];

    hitboxes.push({
      x: centerX - frameW / 2,
      y: centerY - frameH / 2,
      w: frameW,
      h: frameH,
      slot: i,
    });

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);

    // Polaroid card
    ctx.shadowColor = "rgba(3, 3, 20, 0.62)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#fbf9f3";
    ctx.fillRect(-frameW / 2, -frameH / 2, frameW, frameH);
    ctx.shadowColor = "transparent";

    const padSide = 10;
    const padTop = 10;
    const padBottom = 26;
    const photoX = -frameW / 2 + padSide;
    const photoY = -frameH / 2 + padTop;
    const photoW = frameW - padSide * 2;
    const photoH = frameH - padTop - padBottom;

    if (hasPhotos && photos[i]?.img) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(photoX, photoY, photoW, photoH);
      ctx.clip();
      drawCoverImage(ctx, photos[i].img, photoX, photoY, photoW, photoH, 0.35);
      ctx.restore();
    } else {
      const phGrad = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
      phGrad.addColorStop(0, "#1c1a4d");
      phGrad.addColorStop(1, "#30286e");
      ctx.fillStyle = phGrad;
      ctx.fillRect(photoX, photoY, photoW, photoH);

      drawFourPointStar(ctx, 0, photoY + photoH / 2 - 18, 18, 5, "rgba(235, 208, 130, 0.7)");
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Foto ${i + 1}`, 0, photoY + photoH / 2 + 20);
      ctx.fillStyle = "rgba(214, 216, 235, 0.6)";
      ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("carpeta fotos/", 0, photoY + photoH / 2 + 42);
    }

    ctx.restore();
  }

  return hitboxes;
}

function drawBottomSection(ctx, name) {
  const cx = POSTER_WIDTH / 2;

  // ✦ TODOS GANAMOS ✦
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 12;
  ctx.fillText("TODOS GANAMOS", cx, 998);
  ctx.shadowBlur = 0;

  drawFourPointStar(ctx, cx - 176, 997, 15, 4.2, "#f5da8c");
  drawFourPointStar(ctx, cx + 176, 997, 15, 4.2, "#f5da8c");
  ctx.restore();

  // Festive colored team values + teammate name centered in sky blue
  const values = [
    { text: "Solidaridad", color: "#f472b6", x: 295 },
    { text: "Unión", color: "#4ade80", x: 625 },
    { text: "Talento", color: "#c084fc", x: 975 },
    { text: "Alegría", color: "#facc15", x: 1305 },
  ];

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  for (const item of values) {
    ctx.fillStyle = item.color;
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 10;
    ctx.fillText(item.text, item.x, 1054);
  }

  const displayName = (name || "Tu Nombre").trim();
  ctx.fillStyle = "#38bdf8";
  ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
  ctx.shadowBlur = 12;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(displayName, cx, 1102);
  ctx.restore();

  // Footer
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = "#e8eaf8";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 10;
  ctx.fillText("TRI DIGITAL   ·   17 de diciembre de 2026   ·   Una misión. Un equipo.", cx, 1178);
  ctx.restore();
}

export function renderPoster(canvas, { name, photos, bgImage, logoImage }) {
  const ctx = canvas.getContext("2d");
  drawBackground(ctx, bgImage);
  drawGoldenFrame(ctx);
  drawHeaderAndName(ctx, name, logoImage);
  drawColorfulPhrase(ctx);
  const hitboxes = drawPolaroids(ctx, photos);
  drawBottomSection(ctx, name);
  return hitboxes;
}
