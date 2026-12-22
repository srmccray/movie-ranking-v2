import { useEffect, useState } from "react";
import { api, onSessionExpired, type MeResponse } from "./api/client";
import { AnalyticsView } from "./components/AnalyticsView";
import { BottomNav } from "./components/BottomNav";
import { BrandLogo } from "./components/BrandLogo";
import { InlineAddMoviePanel } from "./components/InlineAddMoviePanel";
import { LibraryView } from "./components/LibraryView";
import { LoadingSpinner } from "./components/LoadingSpinner";
import { TopNavBar } from "./components/TopNavBar";
import { YearInReviewView } from "./components/YearInReviewView";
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
    changeSort,
    applyFilters,
    clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  } = useWatchFeed();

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
      <TopNavBar
        tab={tab}
        identityLabel={me.email ?? me.owner_id}
        signingOut={signingOut}
        themePreference={themePreference}
        onThemeChange={setTheme}
        onSelectTab={setTab}
        onSignOut={async () => {
          setSigningOut(true);
          try {
            await api.logout();
            setMe(null);
            resetFeed();
          } finally {
            setSigningOut(false);
          }
        }}
      />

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
