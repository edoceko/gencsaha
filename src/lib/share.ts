import { formatFriendlyGroupTitle, formatMatchDateTime } from "./selectors";
import { APP_SHARE_META, getShareAppUrl, getShareCtaLines } from "./shareConfig";
import { resolveTeamLogo } from "./teamLogos";
import { resolveVenueInfo } from "./venues";
import {
  APP_ICON_LOGO,
  KASIMPASA_CREST,
  type Match,
  type StandingRow,
} from "../types/gencsaha";

export type ShareKind = "MATCH" | "STANDINGS" | "NEWS";

export interface SharePayload {
  kind: ShareKind;
  title: string;
  text: string;
  filename: string;
  renderCard: () => Promise<Blob | null>;
}

/**
 * Completed/walkover matches are always shareable (final score).
 * Upcoming/scheduled matches are shareable when date & time are confirmed.
 */
export function canShareMatch(m: Match): boolean {
  if (m.status === "COMPLETED" || m.status === "WALKOVER") {
    return true;
  }
  const rawDate = m.scheduled_at?.trim() ?? "";
  if (!rawDate) return false;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return true;
}

const CARD_SIZE = 1080;

function slugifyFilename(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ı", "i")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function loadLocalImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadImageWithFallback(src: string): Promise<HTMLImageElement | null> {
  if (src.startsWith("/")) {
    const loaded = await loadLocalImage(src);
    if (loaded) return loaded;
  }
  return loadLocalImage(APP_ICON_LOGO);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] = truncateTextToWidth(ctx, `${last}…`, maxWidth);
        return lines;
      }
      current = word;
    } else {
      lines.push(truncateTextToWidth(ctx, word, maxWidth));
      if (lines.length === maxLines) return lines;
    }
  }
  if (current) {
    lines.push(truncateTextToWidth(ctx, current, maxWidth));
  }
  return lines;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
}

async function drawCardFrame(
  ctx: CanvasRenderingContext2D,
  badgeText: string
): Promise<void> {
  const bgGrad = ctx.createLinearGradient(0, 0, CARD_SIZE, CARD_SIZE);
  bgGrad.addColorStop(0, "#000000");
  bgGrad.addColorStop(0.5, "#141416");
  bgGrad.addColorStop(1, "#000000");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  // Subtle Kasımpaşa Navy glow
  const glow = ctx.createRadialGradient(
    CARD_SIZE * 0.5,
    180,
    40,
    CARD_SIZE * 0.5,
    180,
    560
  );
  glow.addColorStop(0, "rgba(13, 43, 107, 0.45)");
  glow.addColorStop(1, "rgba(13, 43, 107, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);

  // Top header bar
  const crestLogo =
    (await loadLocalImage(KASIMPASA_CREST)) ??
    (await loadLocalImage(APP_ICON_LOGO));
  if (crestLogo) {
    ctx.drawImage(crestLogo, 64, 54, 78, 78);
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px Montserrat, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("GENCSAHA", 158, 92);

  ctx.fillStyle = "#93C5FD";
  ctx.font = "700 20px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("KASIMPAŞA SK ALTYAPI", 158, 122);

  // Top-right pill badge
  ctx.font = "800 22px 'Plus Jakarta Sans', sans-serif";
  const badgeW = Math.min(380, ctx.measureText(badgeText).width + 48);
  drawRoundedRect(ctx, CARD_SIZE - 64 - badgeW, 66, badgeW, 54, 27);
  ctx.fillStyle = "#0D2B6B";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.fillText(badgeText, CARD_SIZE - 64 - badgeW / 2, 101);

  // Footer CTA bar
  drawRoundedRect(ctx, 64, CARD_SIZE - 126, CARD_SIZE - 128, 72, 20);
  ctx.fillStyle = "#222224";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 22px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(APP_SHARE_META.webBadgeLabel, 94, CARD_SIZE - 82);

  const appUrl = getShareAppUrl().replace(/^https?:\/\//, "");
  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 20px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(appUrl || APP_SHARE_META.tagline, CARD_SIZE - 94, CARD_SIZE - 82);
}

async function renderMatchCard(match: Match): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isCompleted =
    (match.status === "COMPLETED" || match.status === "WALKOVER") &&
    match.home_goals !== null &&
    match.away_goals !== null;

  await drawCardFrame(ctx, isCompleted ? "MAÇ SONUCU" : "YAKLAŞAN MÜSABAKA");

  const groupTitle = formatFriendlyGroupTitle(
    match.category_name,
    match.group_name
  );
  const dateLabel = formatMatchDateTime(match.scheduled_at);

  ctx.textAlign = "center";
  ctx.fillStyle = "#93C5FD";
  ctx.font = "800 30px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(
    truncateTextToWidth(ctx, groupTitle.toUpperCase(), CARD_SIZE - 140),
    CARD_SIZE / 2,
    220
  );

  ctx.fillStyle = "#9CA3AF";
  ctx.font = "600 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(
    match.round_label ? `${match.round_label} • ${dateLabel}` : dateLabel,
    CARD_SIZE / 2,
    262
  );

  // Main match card container
  drawRoundedRect(ctx, 64, 310, CARD_SIZE - 128, 450, 36);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  const [homeImg, awayImg] = await Promise.all([
    loadImageWithFallback(resolveTeamLogo(match.home_team_name)),
    loadImageWithFallback(resolveTeamLogo(match.away_team_name)),
  ]);

  const drawLogoCircle = (img: HTMLImageElement | null, cx: number, cy: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fillStyle = "#F8F9FA";
    ctx.fill();
    ctx.strokeStyle = "#E5E7EB";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();
    if (img) {
      ctx.drawImage(img, cx - 56, cy - 56, 112, 112);
    }
    ctx.restore();
  };

  drawLogoCircle(homeImg, 250, 470);
  drawLogoCircle(awayImg, CARD_SIZE - 250, 470);

  // Score or VS center pill
  drawRoundedRect(ctx, CARD_SIZE / 2 - 120, 412, 240, 116, 28);
  ctx.fillStyle = "#0D2B6B";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 64px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    isCompleted ? `${match.home_goals} - ${match.away_goals}` : "VS",
    CARD_SIZE / 2,
    492
  );

  // Team names
  ctx.fillStyle = "#111111";
  ctx.font = "800 28px 'Plus Jakarta Sans', sans-serif";
  const homeLines = wrapTextLines(ctx, match.home_team_name, 300, 2);
  homeLines.forEach((line, idx) => {
    ctx.fillText(line, 250, 598 + idx * 36);
  });

  const awayLines = wrapTextLines(ctx, match.away_team_name, 300, 2);
  awayLines.forEach((line, idx) => {
    ctx.fillText(line, CARD_SIZE - 250, 598 + idx * 36);
  });

  // Venue or TFF info at bottom of white card
  const venue = resolveVenueInfo(match.venue_name);
  ctx.fillStyle = "#6B7280";
  ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(
    venue
      ? truncateTextToWidth(ctx, `📍 ${venue.fullName}`, CARD_SIZE - 200)
      : "⚽ TFF Resmi Gelişim Ligi Müsabakası",
    CARD_SIZE / 2,
    720
  );

  return canvasToPngBlob(canvas);
}

async function renderStandingsCard(
  groupTitle: string,
  rows: StandingRow[],
  highlightTeamId?: string
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  await drawCardFrame(ctx, "PUAN DURUMU");

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 34px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(truncateTextToWidth(ctx, groupTitle, CARD_SIZE - 140), 68, 210);

  drawRoundedRect(ctx, 64, 240, CARD_SIZE - 128, 670, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  // Table header
  ctx.fillStyle = "#6B7280";
  ctx.font = "700 20px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("#", 94, 286);
  ctx.fillText("TAKIM", 145, 286);
  ctx.textAlign = "center";
  ctx.fillText("O", 650, 286);
  ctx.fillText("G", 715, 286);
  ctx.fillText("B", 780, 286);
  ctx.fillText("M", 845, 286);
  ctx.fillText("AV", 910, 286);
  ctx.textAlign = "right";
  ctx.fillText("P", 982, 286);

  ctx.strokeStyle = "#E5E7EB";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(86, 304);
  ctx.lineTo(CARD_SIZE - 86, 304);
  ctx.stroke();

  const maxRows = 10;
  let displayRows = rows.slice(0, maxRows);
  if (
    highlightTeamId &&
    rows.length > maxRows &&
    !displayRows.some((r) => r.team_id === highlightTeamId)
  ) {
    const target = rows.find((r) => r.team_id === highlightTeamId);
    if (target) {
      displayRows = [...rows.slice(0, maxRows - 1), target];
    }
  }

  let y = 348;
  for (const row of displayRows) {
    const isHL = row.team_id === highlightTeamId;
    if (isHL) {
      drawRoundedRect(ctx, 82, y - 34, CARD_SIZE - 164, 50, 12);
      ctx.fillStyle = "#DBEAFE";
      ctx.fill();
    }

    ctx.fillStyle = isHL ? "#111111" : "#6B7280";
    ctx.font = `${isHL ? "800" : "700"} 22px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(String(row.rank), 94, y);

    ctx.fillStyle = "#111111";
    ctx.fillText(truncateTextToWidth(ctx, row.team_name, 460), 145, y);

    ctx.textAlign = "center";
    ctx.fillStyle = "#374151";
    ctx.fillText(String(row.played), 650, y);
    ctx.fillStyle = "#059669";
    ctx.fillText(String(row.won), 715, y);
    ctx.fillStyle = "#D97706";
    ctx.fillText(String(row.drawn), 780, y);
    ctx.fillStyle = "#DC2626";
    ctx.fillText(String(row.lost), 845, y);
    ctx.fillStyle = "#4B5563";
    ctx.fillText(row.goal_diff > 0 ? `+${row.goal_diff}` : String(row.goal_diff), 910, y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#111111";
    ctx.font = "800 24px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(String(row.points), 982, y);

    y += 58;
  }

  return canvasToPngBlob(canvas);
}

async function renderNewsCard(item: {
  categoryLabel: string;
  ageGroupTag: string;
  title: string;
  summary: string;
}): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_SIZE;
  canvas.height = CARD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  await drawCardFrame(ctx, item.categoryLabel.toUpperCase());

  drawRoundedRect(ctx, 64, 210, CARD_SIZE - 128, 690, 32);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0D2B6B";
  ctx.font = "800 24px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(item.ageGroupTag.toUpperCase(), 112, 286);

  ctx.fillStyle = "#111111";
  ctx.font = "800 42px 'Plus Jakarta Sans', sans-serif";
  const titleLines = wrapTextLines(ctx, item.title, CARD_SIZE - 224, 4);
  let y = 360;
  for (const line of titleLines) {
    ctx.fillText(line, 112, y);
    y += 56;
  }

  ctx.fillStyle = "#4B5563";
  ctx.font = "500 28px 'Plus Jakarta Sans', sans-serif";
  const summaryLines = wrapTextLines(ctx, item.summary, CARD_SIZE - 224, 7);
  y += 28;
  for (const line of summaryLines) {
    ctx.fillText(line, 112, y);
    y += 42;
  }

  return canvasToPngBlob(canvas);
}

export function buildMatchSharePayload(match: Match): SharePayload {
  const groupTitle = formatFriendlyGroupTitle(
    match.category_name,
    match.group_name
  );
  const isCompleted =
    (match.status === "COMPLETED" || match.status === "WALKOVER") &&
    match.home_goals !== null &&
    match.away_goals !== null;

  const lines: string[] = [
    `⚽ ${groupTitle}`,
    isCompleted
      ? `🏁 ${match.home_team_name} ${match.home_goals} - ${match.away_goals} ${match.away_team_name}`
      : `📅 ${match.home_team_name} - ${match.away_team_name}`,
  ];

  if (match.scheduled_at) {
    lines.push(`🕒 ${formatMatchDateTime(match.scheduled_at)}`);
  }
  if (match.venue_name) {
    lines.push(`📍 ${match.venue_name}`);
  }
  lines.push("", ...getShareCtaLines());

  return {
    kind: "MATCH",
    title: `${match.home_team_name} - ${match.away_team_name}`,
    text: lines.join("\n"),
    filename: `gencsaha-${slugifyFilename(`${match.home_team_name}-${match.away_team_name}`)}.png`,
    renderCard: () => renderMatchCard(match),
  };
}

export function buildStandingsSharePayload(
  groupTitle: string,
  rows: StandingRow[],
  highlightTeamId?: string
): SharePayload {
  const topLines = rows
    .slice(0, 8)
    .map(
      (r) =>
        `${r.rank}. ${r.team_name} (${r.played}O • ${r.won}G ${r.drawn}B ${r.lost}M • ${r.points} P)`
    );

  const lines = [
    `🏆 ${groupTitle} — Puan Durumu`,
    "",
    ...topLines,
    "",
    ...getShareCtaLines(),
  ];

  return {
    kind: "STANDINGS",
    title: `${groupTitle} Puan Durumu`,
    text: lines.join("\n"),
    filename: `gencsaha-puan-${slugifyFilename(groupTitle)}.png`,
    renderCard: () => renderStandingsCard(groupTitle, rows, highlightTeamId),
  };
}

export function buildNewsSharePayload(item: {
  categoryLabel: string;
  ageGroupTag: string;
  title: string;
  summary: string;
}): SharePayload {
  const lines = [
    `📰 ${item.categoryLabel} (${item.ageGroupTag})`,
    item.title,
    "",
    item.summary,
    "",
    ...getShareCtaLines(),
  ];

  return {
    kind: "NEWS",
    title: item.title,
    text: lines.join("\n"),
    filename: `gencsaha-haber-${slugifyFilename(item.title)}.png`,
    renderCard: () => renderNewsCard(item),
  };
}
