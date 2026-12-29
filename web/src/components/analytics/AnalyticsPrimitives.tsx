import type { ReactNode } from "react";
import { PosterArtwork } from "../common/PosterArtwork";

type BarVariant = "decade" | "weekday" | "genre";

const VARIANT_CLASSES: Record<
  BarVariant,
  { row: string; btn: string; label: string; meta: string }
> = {
  decade: {
    row: "decade-row",
    btn: "decade-row decade-row-btn",
    label: "decade-label",
    meta: "muted decade-meta",
  },
  weekday: {
    row: "bar-row",
    btn: "bar-row bar-row-btn",
    label: "weekday-name",
    meta: "weekday-count",
  },
  genre: {
    row: "genre-bar-btn",
    btn: "genre-bar-btn",
    label: "genre-bar-label",
    meta: "muted",
  },
};

export function AnalyticsBarRow({
  label,
  labelClassName,
  fillPct,
  meta,
  variant = "decade",
  ariaLabel,
  onClick,
}: {
  label: ReactNode;
  labelClassName?: string;
  fillPct: number;
  meta: ReactNode;
  variant?: BarVariant;
  ariaLabel?: string;
  onClick?: (triggerEl: HTMLElement) => void;
}) {
  const cls = VARIANT_CLASSES[variant];
  const labelClasses = [cls.label, labelClassName].filter(Boolean).join(" ") || undefined;
  const content = (
    <>
      <span className={labelClasses}>{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${fillPct}%` }} />
      </div>
      <span className={cls.meta}>{meta}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={cls.btn}
        aria-label={ariaLabel}
        onClick={(e) => onClick(e.currentTarget)}
      >
        {content}
      </button>
    );
  }
  return <div className={cls.row}>{content}</div>;
}

export function PosterCalloutButton({
  posterUrl,
  posterTitle,
  badge,
  title,
  meta,
  subMeta,
  ariaLabel,
  onClick,
}: {
  posterUrl: string | null | undefined;
  posterTitle: string;
  badge?: ReactNode;
  title: ReactNode;
  meta: ReactNode;
  subMeta?: ReactNode;
  ariaLabel: string;
  onClick: (triggerEl: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      className="deep-dive-poster-btn"
      aria-label={ariaLabel}
      onClick={(e) => onClick(e.currentTarget)}
    >
      <PosterArtwork posterUrl={posterUrl} title={posterTitle} size="sm" />
      <div className="deep-dive-poster-meta">
        {badge && <span className="badge">{badge}</span>}
        <strong>{title}</strong>
        <span className="muted">{meta}</span>
        {subMeta && <span className="muted">{subMeta}</span>}
      </div>
    </button>
  );
}
