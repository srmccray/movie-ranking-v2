import type { NavTabKey } from "../../constants";

type Props = {
  tab: NavTabKey;
  onSelectTab: (tab: NavTabKey) => void;
  onQuickLog: () => void;
  onQuickAddWatchlist?: () => void;
};

export function BottomNav({ tab, onSelectTab, onQuickLog, onQuickAddWatchlist }: Props) {
  const isWatchlist = tab === "watchlist";

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`bottom-nav-btn ${tab === "movies" ? "is-active" : ""}`}
        aria-current={tab === "movies" ? "page" : undefined}
        onClick={() => onSelectTab("movies")}
      >
        Movies
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${isWatchlist ? "is-active" : ""}`}
        aria-current={isWatchlist ? "page" : undefined}
        onClick={() => onSelectTab("watchlist")}
      >
        Watchlist
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${tab === "analytics" ? "is-active" : ""}`}
        aria-current={tab === "analytics" ? "page" : undefined}
        onClick={() => onSelectTab("analytics")}
      >
        Analytics
      </button>

      <button
        type="button"
        className={`bottom-nav-btn ${tab === "wrapped" ? "is-active" : ""}`}
        aria-current={tab === "wrapped" ? "page" : undefined}
        onClick={() => onSelectTab("wrapped")}
      >
        Wrapped
      </button>

      <button
        type="button"
        className="bottom-nav-btn is-accent"
        onClick={isWatchlist ? (onQuickAddWatchlist ?? onQuickLog) : onQuickLog}
      >
        {isWatchlist ? "+ Add" : "+ Log"}
      </button>
    </nav>
  );
}
