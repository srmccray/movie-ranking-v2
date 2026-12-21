import { useEffect, useState } from "react";
import { api, type MeResponse } from "./api/client";
import { AnalyticsView } from "./components/AnalyticsView";
import { BottomNav } from "./components/BottomNav";
import { InlineAddMoviePanel } from "./components/InlineAddMoviePanel";
import { LibraryView } from "./components/LibraryView";
import { LoadingSpinner } from "./components/LoadingSpinner";
import { YearInReviewView } from "./components/YearInReviewView";
import { useWatchFeed } from "./hooks/useWatchFeed";

type TabKey = "movies" | "analytics" | "wrapped";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<TabKey>("movies");
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const {
    sort,
    filters,
    hasActiveFilters,
    feedPage,
    loadingLib,
    loadingMore,
    rewatchPick,
    rewatchPickError,
    pickingRewatch,
    setLoadingLib,
    loadWatches,
    loadMore,
    refreshCurrent,
    patchWatchOptimistically,
    changeSort,
    applyFilters,
    clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  } = useWatchFeed();

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((profile) => {
        if (!active) return;
        setLoadingLib(true);
        setMe(profile);
        setAuthChecked(true);
        void loadWatches(1, "recent");
      })
      .catch(() => {
        if (!active) return;
        setMe(null);
        setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [loadWatches, setLoadingLib]);

  if (!authChecked) {
    return (
      <main className="app-shell" aria-busy="true" aria-label="Loading session">
        <div className="card">
          <LoadingSpinner size="lg" label="Checking your session..." />
        </div>
      </main>
    );
  }

  if (!me) {
    return (
      <main className="app-shell">
        <section className="card" style={{ maxWidth: 460, margin: "64px auto" }}>
          <h1 className="brand-title">Movie Ranking</h1>
          <p className="muted">
            Fast movie watch logging, rewatch history, and personal viewing analytics.
          </p>
          <a
            className="btn btn-primary"
            href="/api/v1/auth/login?return_to=/"
            onClick={() => setSigningIn(true)}
          >
            {signingIn ? (
              <LoadingSpinner size="sm" label="Redirecting to Identity Service..." inline />
            ) : (
              "Sign in with Identity Service"
            )}
          </a>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="top-header">
        <div>
          <h1 className="brand-title">Movie Ranking</h1>
          <div className="muted">{me.email ?? me.owner_id}</div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn"
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              try {
                await api.logout();
                setMe(null);
                resetFeed();
              } finally {
                setSigningOut(false);
              }
            }}
          >
            {signingOut ? <LoadingSpinner size="sm" label="Signing out..." inline /> : "Sign Out"}
          </button>
        </div>
      </header>

      <nav className="tab-nav" aria-label="Primary sections">
        {(["movies", "analytics", "wrapped"] as TabKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn ${tab === key ? "btn-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {key === "movies" ? "Movies" : key === "analytics" ? "Analytics" : "Wrapped"}
          </button>
        ))}
      </nav>

      <main>
        {tab === "movies" && (
          <div className="movies-page-stack">
            <InlineAddMoviePanel onSaved={() => refreshCurrent()} />
            <LibraryView
              pageData={feedPage}
              loading={loadingLib}
              loadingMore={loadingMore}
              sort={sort}
              filters={filters}
              hasActiveFilters={hasActiveFilters}
              rewatchPick={rewatchPick}
              rewatchPickError={rewatchPickError}
              pickingRewatch={pickingRewatch}
              onSortChange={changeSort}
              onFiltersChange={applyFilters}
              onClearFilters={clearFilters}
              onPickRewatch={triggerRewatchPick}
              onDismissRewatchPick={dismissRewatchPick}
              onPatchWatch={patchWatchOptimistically}
              onRefresh={refreshCurrent}
              onLoadMore={loadMore}
            />
          </div>
        )}
        {tab === "analytics" && <AnalyticsView />}
        {tab === "wrapped" && <YearInReviewView />}
      </main>

      <BottomNav
        tab={tab}
        showWrapped
        onSelectTab={setTab}
        onQuickLog={() => {
          setTab("movies");
          window.setTimeout(() => {
            const combo = document.querySelector<HTMLInputElement>('input[role="combobox"]');
            combo?.focus();
            combo?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 0);
        }}
      />
    </div>
  );
}
