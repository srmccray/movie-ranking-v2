import type { NavTabKey } from "../constants";

type Props = {
  tab: NavTabKey;
  showWrapped?: boolean;
  onSelectTab: (tab: NavTabKey) => void;
  onQuickLog: () => void;
};

export function BottomNav({ tab, showWrapped = false, onSelectTab, onQuickLog }: Props) {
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
        className={`bottom-nav-btn ${tab === "analytics" ? "is-active" : ""}`}
        aria-current={tab === "analytics" ? "page" : undefined}
        onClick={() => onSelectTab("analytics")}
      >
        Analytics
      </button>

      {showWrapped && (
        <button
          type="button"
          className={`bottom-nav-btn ${tab === "wrapped" ? "is-active" : ""}`}
          aria-current={tab === "wrapped" ? "page" : undefined}
          onClick={() => onSelectTab("wrapped")}
        >
          Wrapped
        </button>
      )}

      <button type="button" className="bottom-nav-btn is-accent" onClick={onQuickLog}>
        + Log
      </button>
    </nav>
  );
}
