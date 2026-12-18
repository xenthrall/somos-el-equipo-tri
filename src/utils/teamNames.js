import rawCompaneros from "../../companeros.json";

// Soft, elegant pastel palette for the 35 teammates (refined & non-distracting)
export const TEAM_COLORS = [
  "#d8b4fe", // soft moonlight lavender
  "#bae6fd", // misty sky blue
  "#fbcfe8", // dusty blush rose
  "#fde68a", // pale champagne gold
  "#bbf7d0", // soft sage mint
  "#fed7aa", // warm muted peach
  "#c7d2fe", // periwinkle mist
  "#e2e8f0", // frosted pearl
];

function formatPrettyName(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  // Gently convert ALL-CAPS entries (e.g. "YOHANNA") to Title Case for visual harmony
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 1) {
    return trimmed
      .toLowerCase()
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
  return trimmed;
}

export const COMPANEROS = Array.isArray(rawCompaneros)
  ? rawCompaneros
      .map((item) => (typeof item === "string" ? formatPrettyName(item) : ""))
      .filter(Boolean)
  : [];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getNameColor(name, index = 0) {
  const hash = hashString(`${name}-${index}`);
  return TEAM_COLORS[(hash + index * 3) % TEAM_COLORS.length];
}

/**
 * Distributes any number of teammates (including 35+) cleanly across the outer
 * safe zones of the welcome screen (left wing, right wing, top & bottom strips)
 * with organic jitter so names don't clump or hide behind the center card.
 */
export function getScatteredWelcomeNames(names) {
  if (!names || names.length === 0) return [];

  const total = names.length;
  // Build well-spaced slots across 4 outer zones:
  // ~40% left wing, ~40% right wing, ~10% top strip, ~10% bottom strip
  const slots = [];
  const topCount = Math.max(1, Math.min(4, Math.round(total * 0.12)));
  const bottomCount = Math.max(1, Math.min(4, Math.round(total * 0.12)));
  const sideTotal = Math.max(0, total - topCount - bottomCount);
  const leftCount = Math.ceil(sideTotal / 2);
  const rightCount = sideTotal - leftCount;

  // Left wing (2 staggered columns)
  for (let i = 0; i < leftCount; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rowsInCol = Math.ceil((leftCount - col) / 2);
    const x = col === 0 ? 9 : 22;
    const y = 13 + ((row + 0.5) / Math.max(1, rowsInCol)) * 74;
    slots.push({ x, y });
  }

  // Right wing (2 staggered columns)
  for (let i = 0; i < rightCount; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rowsInCol = Math.ceil((rightCount - col) / 2);
    const x = col === 0 ? 78 : 91;
    const y = 13 + ((row + 0.5) / Math.max(1, rowsInCol)) * 74;
    slots.push({ x, y });
  }

  // Top strip
  for (let i = 0; i < topCount; i++) {
    const x = 30 + ((i + 0.5) / topCount) * 40;
    const y = 7.5;
    slots.push({ x, y });
  }

  // Bottom strip
  for (let i = 0; i < bottomCount; i++) {
    const x = 30 + ((i + 0.5) / bottomCount) * 40;
    const y = 92.5;
    slots.push({ x, y });
  }

  return names.map((name, idx) => {
    const h = hashString(`${name}#${idx}`);
    const slot = slots[idx % slots.length];
    const jitterX = ((h % 7) - 3) * 0.85;
    const jitterY = (((h >> 4) % 7) - 3) * 0.8;
    const x = Math.max(5, Math.min(95, slot.x + jitterX));
    const y = Math.max(5, Math.min(95, slot.y + jitterY));

    const rotate = ((h % 11) - 5) * 0.65;
    const duration = 6 + (h % 5);
    const delay = -((h % 70) / 10);
    const scale = total > 20 ? 0.86 + ((h >> 6) % 16) / 100 : 0.94 + ((h >> 6) % 18) / 100;

    return {
      name,
      color: getNameColor(name, idx),
      x,
      y,
      rotate,
      duration,
      delay,
      scale,
    };
  });
}

/**
 * Returns ONLY the teammates from companeros.json (never duplicating the active
 * user's name at the bottom).
 */
export function buildPosterTeamList() {
  return COMPANEROS.map((name, idx) => ({
    name,
    color: getNameColor(name, idx),
  }));
}

/**
 * Splits teammates into balanced, evenly distributed rows for Canvas & SVG rendering,
 * with golden dot separators and dynamic height expansion so nothing ever collides
 * with the footer.
 */
export function layoutTeamNamesForPoster(teamItems, maxWidth = 2040) {
  const count = teamItems.length;
  if (count === 0) {
    return {
      fontSize: 34,
      sepGap: 48,
      lineHeight: 54,
      panelPadY: 32,
      rows: [],
      panelHeight: 0,
      extraHeight: 0,
    };
  }

  let fontSize = 32;
  let sepGap = 46;
  let lineHeight = 50;

  if (count > 42) {
    fontSize = 23;
    sepGap = 34;
    lineHeight = 40;
  } else if (count > 24) {
    fontSize = 26;
    sepGap = 38;
    lineHeight = 46;
  } else if (count > 12) {
    fontSize = 29;
    sepGap = 42;
    lineHeight = 48;
  }

  const estimateWidth = (text) => Math.max(fontSize * 1.4, text.length * fontSize * 0.56);

  // Determine how many rows are needed so every row fits comfortably within maxWidth
  const itemsWithW = teamItems.map((item) => ({ ...item, width: estimateWidth(item.name) }));
  const totalSingleLineW =
    itemsWithW.reduce((sum, item) => sum + item.width, 0) + sepGap * Math.max(0, count - 1);

  let numRows = Math.max(1, Math.ceil(totalSingleLineW / (maxWidth * 0.92)));
  // Distribute items evenly across numRows so rows are visually balanced (e.g., 9-9-9-8 for 35)
  const buildBalancedRows = (rCount) => {
    const out = [];
    const baseSize = Math.floor(count / rCount);
    const remainder = count % rCount;
    let cursor = 0;
    for (let r = 0; r < rCount; r++) {
      const size = baseSize + (r < remainder ? 1 : 0);
      const slice = itemsWithW.slice(cursor, cursor + size);
      cursor += size;
      const totalW =
        slice.reduce((sum, it) => sum + it.width, 0) + sepGap * Math.max(0, slice.length - 1);
      out.push({ items: slice, totalW });
    }
    return out;
  };

  let rows = buildBalancedRows(numRows);
  while (rows.some((r) => r.totalW > maxWidth) && numRows < count) {
    numRows += 1;
    rows = buildBalancedRows(numRows);
  }

  const panelPadY = 18;
  const panelHeight = panelPadY * 2 + rows.length * lineHeight;
  // Base poster reserves ~130px for the names area; add extra height cleanly for taller blocks
  const extraHeight = Math.max(0, panelHeight - 125);

  return {
    fontSize,
    sepGap,
    lineHeight,
    panelPadY,
    rows,
    panelHeight,
    extraHeight,
  };
}
