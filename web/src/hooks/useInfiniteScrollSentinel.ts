import { useEffect, useRef } from "react";

export function useInfiniteScrollSentinel(
  hasMore: boolean,
  onLoadMore: (() => Promise<void> | void) | undefined,
  itemCount?: number,
) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasMore || !onLoadMore || typeof IntersectionObserver === "undefined") {
      return;
    }
    const target = sentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void onLoadMore();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, itemCount]);

  return sentinelRef;
}
