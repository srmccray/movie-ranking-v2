import { useState, type RefObject } from "react";

type Props = {
  value: number;
  onChange?: (rating: number) => void;
  readonly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  label?: string;
  firstRadioRef?: RefObject<HTMLButtonElement>;
};

function StarSvg({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
      />
    </svg>
  );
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
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue ?? value;
  const interactive = !readonly && Boolean(onChange);

  if (!interactive) {
    return (
      <div
        className={`star-rating ${size}`}
        role="img"
        aria-label={`Rated ${value} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`star ${star <= value ? "star-filled" : "star-empty"}`}
          >
            <StarSvg filled={star <= value} />
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={`star-rating ${size}`} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          ref={star === 1 ? firstRadioRef : undefined}
          type="button"
          className={`star star-btn ${star <= displayValue ? "star-filled" : "star-empty"}`}
          role="radio"
          aria-checked={star === value}
          aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
          disabled={disabled}
          onClick={() => {
            if (!disabled) onChange?.(star);
          }}
          onMouseEnter={() => {
            if (!disabled) setHoverValue(star);
          }}
          onMouseLeave={() => setHoverValue(null)}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "ArrowRight" && star < 5) {
              e.preventDefault();
              onChange?.(star + 1);
            } else if (e.key === "ArrowLeft" && star > 1) {
              e.preventDefault();
              onChange?.(star - 1);
            }
          }}
        >
          <StarSvg filled={star <= displayValue} />
        </button>
      ))}
    </div>
  );
}
