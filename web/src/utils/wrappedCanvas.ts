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
  grad.addColorStop(0, "#141a29");
  grad.addColorStop(0.55, "#0b0d12");
  grad.addColorStop(1, "#25143f");
  ctx.fillStyle = grad;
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
    const y = 270 + row * 124;
    ctx.fillStyle = "#121722";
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
  ctx.fillText("Top Podium", 56, 574);

  const topThree = report.podium.slice(0, 3);
  topThree.forEach((movie, idx) => {
    const cardW = 188;
    const cardH = 282;
    const x = 56 + idx * 210;
    const y = 604;
    const img = allowBitmaps ? posterImages[idx] : null;
    if (img) {
      ctx.drawImage(img, x, y, cardW, cardH);
    } else {
      ctx.fillStyle = "#1a2233";
      ctx.fillRect(x, y, cardW, cardH);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.fillText(`#${idx + 1} · ${movie.rating}★`, x + 16, y + 44);
    }
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText(movie.title.slice(0, 18), x, y + cardH + 30);
  });

  if (report.genres.length > 0) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(
      `Top Genres: ${report.genres.slice(0, 3).map((g) => g.genre_name).join(" · ")}`,
      56,
      1020,
    );
  }
  if (report.top_directors.length > 0) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText(`Top Director: ${report.top_directors[0].name}`, 56, 1068);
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
