import type { CSSProperties } from "react";
import type { WatchFormatKey } from "../constants";

export type { WatchFormatKey };

type FormatMeta = {
  key: WatchFormatKey;
  label: string;
  ariaLabel: string;
};

const FORMAT_META: Record<WatchFormatKey, FormatMeta> = {
  home: { key: "home", label: "Home", ariaLabel: "Watched at Home" },
  theater: { key: "theater", label: "Theater", ariaLabel: "Watched in Theater" },
  airplane: { key: "airplane", label: "Airplane", ariaLabel: "Watched on Airplane" },
};

export function normalizeWatchFormat(format: string | null | undefined): FormatMeta | null {
  if (!format) return null;
  const key = format.trim().toLowerCase();
  if (key === "home" || key === "theater" || key === "airplane") {
    return FORMAT_META[key];
  }
  return null;
}

export function WatchFormatIcon({
  format,
  className = "",
}: {
  format: string | null | undefined;
  className?: string;
}) {
  const meta = normalizeWatchFormat(format);
  if (!meta) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`watch-format-icon ${className}`.trim()}
    >
      {meta.key === "home" && (
        <>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
          <path d="M9.5 21v-6h5v6" />
        </>
      )}
      {meta.key === "theater" && (
        <>
          <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a1.5 1.5 0 0 0 0 3V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a1.5 1.5 0 0 0 0-3Z" />
          <path d="M9 6v12" strokeDasharray="2 2" />
        </>
      )}
      {meta.key === "airplane" && (
        <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z" />
      )}
    </svg>
  );
}

export function WatchFormatBadge({
  format,
  className = "",
  style,
}: {
  format: string | null | undefined;
  className?: string;
  style?: CSSProperties;
}) {
  const meta = normalizeWatchFormat(format);
  if (!meta) return null;

  return (
    <span
      className={`badge watch-format-badge ${className}`.trim()}
      role="img"
      aria-label={meta.ariaLabel}
      title={meta.label}
      data-tooltip={meta.label}
      tabIndex={0}
      style={style}
    >
      <WatchFormatIcon format={meta.key} />
    </span>
  );
}
