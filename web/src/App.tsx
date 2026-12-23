import { useEffect, useState } from "react";
import { api, onSessionExpired, type MeResponse } from "./api/client";
import { AmbientBackdrop } from "./components/AmbientBackdrop";
import { AnalyticsView } from "./components/AnalyticsView";
import { BottomNav } from "./components/BottomNav";
import { BrandLogo } from "./components/BrandLogo";
import { InlineAddMoviePanel } from "./components/InlineAddMoviePanel";
import { LibraryView } from "./components/LibraryView";
import { LoadingSpinner } from "./components/LoadingSpinner";
import { TopNavBar } from "./components/TopNavBar";
import { YearInReviewView } from "./components/YearInReviewView";
import { useBackdropTheme } from "./hooks/useBackdropTheme";
import { useTheme } from "./hooks/useTheme";
import { useWatchFeed } from "./hooks/useWatchFeed";

type TabKey = "movies" | "analytics" | "wrapped";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<TabKey>("movies");
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const { preference: themePreference, setTheme } = useTheme();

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
    bulkPatchWatches,
    changeSort,
    applyFilters,
    clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  } = useWatchFeed();

  const { backdrop, setBackdrop, snapshot, clearBackdropSnapshot } = useBackdropTheme(
    feedPage?.items ?? null,
    hasActiveFilters,
  );

  useEffect(() => {
    return onSessionExpired(() => {
      setMe(null);
      resetFeed();
      setSessionNotice("Your session expired. Please sign in again.");
      setAuthChecked(true);
    });
  }, [resetFeed]);

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((profile) => {
        if (!active) return;
        setSessionNotice(null);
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
        <AmbientBackdrop backdrop={backdrop} snapshot={snapshot} />
        <div className="card loading-state-card">
          <BrandLogo size="md" />
          <LoadingSpinner size="lg" label="Checking your session..." />
        </div>
      </main>
    );
  }

  if (!me) {
    return (
      <main className="app-shell">
        <AmbientBackdrop backdrop={backdrop} snapshot={snapshot} />
        <section className="card auth-hero-card">
          <div className="auth-hero-lockup">
            <BrandLogo size="lg" alt="Movie Ranking logo" />
            <h1 className="brand-title">Movie Ranking</h1>
          </div>
          <p className="muted">
            Fast movie watch logging, rewatch history, and personal viewing analytics.
          </p>
          {sessionNotice && (
            <div className="badge" role="status">
              {sessionNotice}
            </div>
          )}
          <a
            className="btn btn-primary"
            href="/api/v1/auth/login?return_to=/"
            onClick={() => setSigningIn(true)}
          >
            {signingIn ? (
              <LoadingSpinner size="sm" label="Redirecting to Google..." inline />
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  style={{ flexShrink: 0 }}
                >
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12z"
                  />
                  <path
                    fill="#4285F4"
                    d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.3-2.56c-.9.6-2.05.96-3.31.96-2.55 0-4.71-1.72-5.48-4.04H3.11v2.64C4.75 19.83 8.11 22 12 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.52 13.94A5.96 5.96 0 0 1 6.2 12c0-.67.12-1.32.32-1.94V7.42H3.11A9.97 9.97 0 0 0 2 12c0 1.61.39 3.13 1.11 4.58l3.41-2.64z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 6.02c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.02 14.7 2 12 2 8.11 2 4.75 4.17 3.11 7.42l3.41 2.64C7.29 7.74 9.45 6.02 12 6.02z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </a>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      {tab !== "wrapped" && <AmbientBackdrop backdrop={backdrop} snapshot={snapshot} />}
      <TopNavBar
        tab={tab}
        identityLabel={me.email ?? me.owner_id}
        signingOut={signingOut}
        themePreference={themePreference}
        onThemeChange={setTheme}
        backdropPreference={backdrop}
        onBackdropChange={setBackdrop}
        onSelectTab={setTab}
        onSignOut={async () => {
          setSigningOut(true);
          try {
            await api.logout();
            setMe(null);
            clearBackdropSnapshot();
            resetFeed();
          } finally {
            setSigningOut(false);
          }
        }}
      />

      <main>
        <div key={tab} className="view-stage">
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
                onBulkPatchWatches={bulkPatchWatches}
                onRefresh={refreshCurrent}
                onLoadMore={loadMore}
              />
            </div>
          )}
          {tab === "analytics" && (
            <AnalyticsView
              onOpenInMovies={(kind, value) => {
                const kindKey: string = kind;
                if (kindKey === "genre") {
                  applyFilters({ ...filters, genre_id: Number(value) });
                  setTab("movies");
                } else if (kindKey === "tag") {
                  applyFilters({ ...filters, tag: value });
                  setTab("movies");
                } else if (kindKey === "format") {
                  applyFilters({
                    ...filters,
                    watch_format: value as "theater" | "home" | "airplane",
                  });
                  setTab("movies");
                } else if (kindKey === "rating") {
                  applyFilters({ ...filters, rating: Number(value), min_rating: undefined });
                  setTab("movies");
                } else if (kindKey === "companion" && value !== "__solo__") {
                  applyFilters({ ...filters, watched_with: value });
                  setTab("movies");
                }
              }}
            />
          )}
          {tab === "wrapped" && <YearInReviewView />}
        </div>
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
