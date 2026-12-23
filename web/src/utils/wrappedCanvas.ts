import type { WrappedResponse } from "../api/client";

const FALLBACK_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function tryLoadCorsImage(url: string, timeoutMs = 800): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = url;
  });
}

function drawCardToCanvas(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  report: WrappedResponse,
  posterImages: ReadonlyArray<HTMLImageElement | null>,
  logoImg: HTMLImageElement | null,
  allowBitmaps: boolean,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#171c36");
  grad.addColorStop(0.5, "#0b0d14");
  grad.addColorStop(1, "#2a1247");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Layer 1: Taint-safe blurred #1 poster color-wash when CORS allows
  const heroPoster = allowBitmaps ? posterImages[0] : null;
  if (heroPoster) {
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.filter = "blur(32px) saturate(1.45)";
    ctx.drawImage(heroPoster, -60, -60, w + 120, h + 120);
    ctx.restore();
  }

  // Layer 2: Vignette scrim for crisp contrast
  const scrim = ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, "rgba(8, 11, 19, 0.56)");
  scrim.addColorStop(1, "rgba(8, 11, 19, 0.88)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  const label =
    report.scope === "all" || report.selected_year === null
      ? "All-Time Wrapped"
      : `${report.selected_year} Wrapped`;

  if (logoImg && allowBitmaps) {
    ctx.drawImage(logoImg, 56, 52, 42, 42);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText("MOVIE RANKING", 112, 83);
  } else {
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText("MOVIE RANKING", 56, 84);
  }

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.fillText(label, 56, 152);

  ctx.fillStyle = "#c4b5fd";
  ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(report.archetype.title, 56, 214);

  const stats = [
    ["Watches", String(report.total_watches)],
    ["Hours", `${report.total_hours.toFixed(1)}h`],
    ["Avg Rating", `${report.average_rating.toFixed(2)} ★`],
    ["Best Streak", `${report.longest_streak_days}d`],
  ];
  stats.forEach(([k, v], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 56 + col * 314;
    const y = 266 + row * 124;
    ctx.fillStyle = "rgba(18, 23, 36, 0.86)";
    ctx.fillRect(x, y, 290, 102);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText(k, x + 20, y + 36);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText(v, x + 20, y + 80);
  });

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText("Top Podium", 56, 562);

  const topThree = report.podium.slice(0, 3);
  const podiumSlots =
    topThree.length === 3
      ? [
          { movie: topThree[1], rank: 2, img: posterImages[1], x: 56, y: 632 },
          { movie: topThree[0], rank: 1, img: posterImages[0], x: 266, y: 590 },
          { movie: topThree[2], rank: 3, img: posterImages[2], x: 476, y: 644 },
        ]
      : topThree.map((movie, idx) => ({
          movie,
          rank: idx + 1,
          img: posterImages[idx],
          x: 56 + idx * 210,
          y: 604,
        }));

  podiumSlots.forEach(({ movie, rank, img, x, y }) => {
    const cardW = 188;
    const cardH = 282;
    const safeImg = allowBitmaps ? img : null;
    if (safeImg) {
      ctx.drawImage(safeImg, x, y, cardW, cardH);
    } else {
      ctx.fillStyle = "#1a2233";
      ctx.fillRect(x, y, cardW, cardH);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillText(`#${rank} · ${movie.rating}★`, x + 16, y + 44);
    }
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(`#${rank} ${movie.title.slice(0, 15)}`, x, y + cardH + 28);
  });

  if (report.genres.length > 0) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(
      `Top Genres: ${report.genres.slice(0, 3).map((g) => g.genre_name).join(" · ")}`,
      56,
      1038,
    );
  }
  if (report.top_directors.length > 0) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(`Top Director: ${report.top_directors[0].name}`, 56, 1084);
  }
  const extraAccent = report.crew?.top_companion
    ? `Top Movie Buddy: ${report.crew.top_companion.name}`
    : report.hits
      ? `5★ Hit Rate: ${report.hits.hit_rate_pct.toFixed(0)}% (${report.hits.five_star_count})`
      : null;
  if (extraAccent) {
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText(extraAccent, 56, 1126);
  }
}

export async function renderWrappedSummaryPng(report: WrappedResponse): Promise<string> {
  if (typeof document === "undefined") {
    return FALLBACK_PNG_DATA_URI;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return FALLBACK_PNG_DATA_URI;
  }

  const [logoImg, ...posterImages] = await Promise.all([
    tryLoadCorsImage("/logo-mark.png"),
    ...report.podium
      .slice(0, 3)
      .map((m) => (m.poster_url ? tryLoadCorsImage(m.poster_url) : Promise.resolve(null))),
  ]);

  try {
    drawCardToCanvas(canvas, ctx, report, posterImages, logoImg, true);
    return canvas.toDataURL("image/png");
  } catch {
    const safeCanvas = document.createElement("canvas");
    safeCanvas.width = 720;
    safeCanvas.height = 1280;
    const safeCtx = safeCanvas.getContext("2d");
    if (!safeCtx) {
      return FALLBACK_PNG_DATA_URI;
    }
    drawCardToCanvas(safeCanvas, safeCtx, report, [], null, false);
    return safeCanvas.toDataURL("image/png");
  }
}

export async function downloadWrappedSummaryCard(report: WrappedResponse): Promise<string> {
  const dataUrl = await renderWrappedSummaryPng(report);
  const label = report.scope === "all" || report.selected_year === null ? "all-time" : String(report.selected_year);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `movie-ranking-wrapped-${label}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return dataUrl;
}
