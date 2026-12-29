import { useEffect, useState } from "react";
import type { BackdropPreference, BackdropSnapshot } from "../../hooks/useBackdropTheme";

type Props = {
  backdrop: BackdropPreference;
  snapshot: BackdropSnapshot;
};

export function AmbientBackdrop({ backdrop, snapshot }: Props) {
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setFailedUrls(new Set());
  }, [snapshot.latestPosterUrl, snapshot.mosaicPosterUrls]);

  const latestOk = Boolean(snapshot.latestPosterUrl && !failedUrls.has(snapshot.latestPosterUrl));
  const mosaicUrls = snapshot.mosaicPosterUrls.filter((u) => !failedUrls.has(u)).slice(0, 12);
  const showPhotoVignette =
    (backdrop === "latest_poster" && latestOk) ||
    (backdrop === "poster_mosaic" && mosaicUrls.length > 0);

  return (
    <div
      className={`ambient-backdrop is-${backdrop} mood-${snapshot.genreMood}`}
      aria-hidden="true"
    >
      {backdrop === "latest_poster" && latestOk && snapshot.latestPosterUrl && (
        <img
          src={snapshot.latestPosterUrl}
          alt=""
          className="ambient-latest-img"
          decoding="async"
          onError={() =>
            setFailedUrls((prev) => new Set(prev).add(snapshot.latestPosterUrl!))
          }
        />
      )}

      {backdrop === "poster_mosaic" && mosaicUrls.length > 0 && (
        <div className="ambient-mosaic-grid">
          {mosaicUrls.map((url) => (
            <img
              key={url}
              src={url}
              alt=""
              className="ambient-mosaic-tile"
              decoding="async"
              onError={() => setFailedUrls((prev) => new Set(prev).add(url))}
            />
          ))}
        </div>
      )}

      {showPhotoVignette && <div className="ambient-vignette" />}
    </div>
  );
}
