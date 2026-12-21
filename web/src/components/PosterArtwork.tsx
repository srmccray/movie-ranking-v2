import { useEffect, useState } from "react";

type Props = {
  posterUrl: string | null | undefined;
  title: string;
  size?: "sm" | "md" | "wall";
};

export function PosterArtwork({ posterUrl, title, size = "md" }: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [posterUrl]);

  const showImg = Boolean(posterUrl) && !failed;

  return (
    <div className={`poster-frame poster-${size}`}>
      {showImg ? (
        <img
          src={posterUrl ?? undefined}
          alt={`${title} poster`}
          className="poster-img"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className="poster-placeholder"
          role="img"
          aria-label={`No poster available for ${title}`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="9.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </div>
      )}
    </div>
  );
}
