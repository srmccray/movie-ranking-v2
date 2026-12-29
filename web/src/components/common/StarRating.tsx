import { useId, useState, type RefObject } from "react";
import { formatRating } from "../../constants";

type Props = {
  value: number;
  onChange?: (rating: number) => void;
  readonly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  label?: string;
  firstRadioRef?: RefObject<HTMLButtonElement>;
};

const STAR_PATH =
  "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z";

type StarFillState = "full" | "half" | "empty";

function resolveStarFill(star: number, activeValue: number): StarFillState {
  if (activeValue >= star) return "full";
  if (activeValue >= star - 0.5) return "half";
  return "empty";
}

function StarSvg({ fill, clipId }: { fill: StarFillState; clipId: string }) {
  if (fill === "half") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
        <path
          d={STAR_PATH}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={STAR_PATH} fill="currentColor" clipPath={`url(#${clipId})`} />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill={fill === "full" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={fill === "full" ? 0 : 2}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={STAR_PATH} />
    </svg>
  );
}

function resolvePointerRating(e: React.MouseEvent<HTMLButtonElement>, star: number): number {
  const rect = e.currentTarget.getBoundingClientRect();
  if (rect.width > 0) {
    return e.clientX - rect.left < rect.width / 2 ? star - 0.5 : star;
  }
  return star;
}

export function StarRating({
  value,
  onChange,
  readonly = false,
  disabled = false,
  size = "md",
  label = "Your rating",
  firstRadioRef,
}: Props) {
  const baseClipId = useId();
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue ?? value;
  const interactive = !readonly && Boolean(onChange);

  if (!interactive) {
    return (
      <div
        className={`star-rating ${size}`}
        role="img"
        aria-label={`Rated ${formatRating(value)} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = resolveStarFill(star, value);
          const stateClass =
            fill === "full" ? "star-filled" : fill === "half" ? "star-filled star-half" : "star-empty";
          return (
            <span key={star} className={`star ${stateClass}`}>
              <StarSvg fill={fill} clipId={`${baseClipId}-${star}`} />
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`star-rating ${size}`}
      role="radiogroup"
      aria-label={label}
      data-rating-value={value}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = resolveStarFill(star, displayValue);
        const stateClass =
          fill === "full" ? "star-filled" : fill === "half" ? "star-filled star-half" : "star-empty";
        return (
          <button
            key={star}
            ref={star === 1 ? firstRadioRef : undefined}
            type="button"
            className={`star star-btn ${stateClass}`}
            role="radio"
            aria-checked={value > 0 && Math.ceil(value) === star}
            aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
            disabled={disabled}
            onClick={(e) => {
              if (disabled) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width > 0 && e.detail > 0) {
                const target = resolvePointerRating(e, star);
                onChange?.(target === star && value === star ? star - 0.5 : target);
              } else {
                onChange?.(value === star ? star - 0.5 : star);
              }
            }}
            onMouseMove={(e) => {
              if (!disabled) setHoverValue(resolvePointerRating(e, star));
            }}
            onMouseLeave={() => setHoverValue(null)}
            onKeyDown={(e) => {
              if (disabled) return;
              if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                const next = value <= 0 ? 0.5 : Math.min(5, Math.round((value + 0.5) * 2) / 2);
                onChange?.(next);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                const next = value <= 0.5 ? 0.5 : Math.max(0.5, Math.round((value - 0.5) * 2) / 2);
                onChange?.(next);
              }
            }}
          >
            <StarSvg fill={fill} clipId={`${baseClipId}-${star}`} />
          </button>
        );
      })}
    </div>
  );
}
