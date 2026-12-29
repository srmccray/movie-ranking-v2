import { useEffect, useRef, useState } from "react";
import { api, onLibraryMutated, onSessionExpired, type MeResponse } from "./api/client";
import { prefersReducedMotion, type NavTabKey } from "./constants";
import { resolveDrilldownMoviesTarget } from "./utils/drilldownFilters";
import { AmbientBackdrop } from "./components/common/AmbientBackdrop";
import { AnalyticsView } from "./components/analytics/AnalyticsView";
import { BottomNav } from "./components/common/BottomNav";
import { BrandLogo } from "./components/common/BrandLogo";
import { InlineAddMoviePanel } from "./components/library/InlineAddMoviePanel";
import { InlineAddWatchlistPanel } from "./components/watchlist/InlineAddWatchlistPanel";
import { LibraryView } from "./components/library/LibraryView";
import { LoadingSpinner } from "./components/common/LoadingSpinner";
import { TopNavBar } from "./components/common/TopNavBar";
import { WatchlistView } from "./components/watchlist/WatchlistView";
import { YearInReviewView } from "./components/wrapped/YearInReviewView";
import { useBackdropTheme } from "./hooks/useBackdropTheme";
import { useTheme } from "./hooks/useTheme";
import { useWatchFeed } from "./hooks/useWatchFeed";
import { useWatchlistFeed } from "./hooks/useWatchlistFeed";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<NavTabKey>("movies");
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const watchlistSearchInputRef = useRef<HTMLInputElement | null>(null);
  const { preference: themePreference, setTheme } = useTheme();

  const {
    sort,
    filters,
    hasActiveFilters,
    feedPage,
    feedError,
    loadingLib,
    loadingMore,
    rewatchPick,
    rewatchPickError,
    pickingRewatch,
    setLoadingLib,
    loadWatches,
    loadMore,
    refreshCurrent,
    markStale: markWatchesStale,
    ensureLoaded: ensureWatchesLoaded,
    patchWatchOptimistically,
    bulkPatchWatches,
    changeSort,
    applyFilters,
    clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  } = useWatchFeed();

  const watchlist = useWatchlistFeed();
  const { resetFeed: resetWatchlistFeed, ensureLoaded: ensureWatchlistLoaded, markStale: markWatchlistStale } =
    watchlist;
  const tabRef = useRef<NavTabKey>(tab);
  tabRef.current = tab;

  const { backdrop, setBackdrop, snapshot, clearBackdropSnapshot } = useBackdropTheme(
    feedPage?.items ?? null,
    hasActiveFilters,
  );

  useEffect(() => {
    return onLibraryMutated((scope) => {
      if ((scope === "watches" || scope === "vocabulary") && tabRef.current !== "movies") {
        markWatchesStale();
      }
      if ((scope === "watchlist" || scope === "watches") && tabRef.current !== "watchlist") {
        markWatchlistStale();
      }
    });
  }, [markWatchesStale, markWatchlistStale]);

  useEffect(() => {
    return onSessionExpired(() => {
      setMe(null);
      resetFeed();
      resetWatchlistFeed();
      setSessionNotice("Your session expired. Please sign in again.");
      setAuthChecked(true);
    });
  }, [resetFeed, resetWatchlistFeed]);

  useEffect(() => {
    if (me && tab === "movies") {
      ensureWatchesLoaded();
    } else if (me && tab === "watchlist") {
      ensureWatchlistLoaded();
    }
  }, [me, tab, ensureWatchesLoaded, ensureWatchlistLoaded]);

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

  function selectTab(nextTab: NavTabKey) {
    setTab(nextTab);
    if (nextTab !== tab && typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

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
      <AmbientBackdrop backdrop={backdrop} snapshot={snapshot} />
      <TopNavBar
        tab={tab}
        identityLabel={me.email ?? me.sub}
        signingOut={signingOut}
        themePreference={themePreference}
        onThemeChange={setTheme}
        backdropPreference={backdrop}
        onBackdropChange={setBackdrop}
        onSelectTab={selectTab}
        onVocabularyMutated={async () => {
          watchlist.markStale();
          await refreshCurrent();
          if (tab === "watchlist") {
            await watchlist.refreshCurrent();
          }
        }}
        onSignOut={async () => {
          setSigningOut(true);
          try {
            await api.logout();
            setMe(null);
            clearBackdropSnapshot();
            resetFeed();
            watchlist.resetFeed();
          } finally {
            setSigningOut(false);
          }
        }}
      />

      <main>
        <div key={tab} className="view-stage">
          {tab === "movies" && (
            <div className="movies-page-stack">
              <InlineAddMoviePanel
                searchInputRef={searchInputRef}
                onSaved={async () => {
                  watchlist.markStale();
                  await refreshCurrent();
                }}
              />
              <LibraryView
                pageData={feedPage}
                feedError={feedError}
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
                onOpenWatchlistFilters={(nextWatchlistFilters) => {
                  watchlist.applyFilters(nextWatchlistFilters);
                  selectTab("watchlist");
                }}
                onClearFilters={clearFilters}
                onPickRewatch={triggerRewatchPick}
                onDismissRewatchPick={dismissRewatchPick}
                onPatchWatch={async (watchId, entryId, payload) => {
                  watchlist.markStale();
                  await patchWatchOptimistically(watchId, entryId, payload);
                }}
                onBulkPatchWatches={async (payload) => {
                  watchlist.markStale();
                  await bulkPatchWatches(payload);
                }}
                onRefresh={async () => {
                  watchlist.markStale();
                  await refreshCurrent();
                }}
                onRetry={() => loadWatches(1, sort)}
                onLoadMore={loadMore}
              />
            </div>
          )}
          {tab === "watchlist" && (
            <div className="movies-page-stack">
              <InlineAddWatchlistPanel
                searchInputRef={watchlistSearchInputRef}
                existingItems={watchlist.feedPage?.items}
                onSaved={() => watchlist.refreshCurrent()}
              />
              <WatchlistView
                pageData={watchlist.feedPage}
                feedError={watchlist.feedError}
                loading={watchlist.loading}
                loadingMore={watchlist.loadingMore}
                hasActiveFilters={watchlist.hasActiveFilters}
                sort={watchlist.sort}
                filters={watchlist.filters}
                pickItem={watchlist.pickItem}
                pickError={watchlist.pickError}
                picking={watchlist.picking}
                onSortChange={watchlist.changeSort}
                onFiltersChange={watchlist.applyFilters}
                onOpenMoviesFilters={(nextMoviesFilters) => {
                  applyFilters(nextMoviesFilters);
                  selectTab("movies");
                }}
                onClearFilters={watchlist.clearFilters}
                onPickWatch={watchlist.triggerPick}
                onDismissPick={watchlist.dismissPick}
                onRefresh={watchlist.refreshCurrent}
                onRetry={() => watchlist.loadWatchlist(1, watchlist.sort)}
                onLoadMore={watchlist.loadMore}
                onBulkPatchWatchlist={watchlist.bulkPatchWatchlist}
                onWatchLogged={refreshCurrent}
              />
            </div>
          )}
          {tab === "analytics" && (
            <AnalyticsView
              onOpenInMovies={(kind, value) => {
                const target = resolveDrilldownMoviesTarget(filters, kind, value);
                if (target) {
                  applyFilters(target.filters);
                  if (target.sort) {
                    changeSort(target.sort);
                  }
                  selectTab("movies");
                }
              }}
              onOpenMoviesFilters={(nextMoviesFilters) => {
                applyFilters(nextMoviesFilters);
                selectTab("movies");
              }}
              onOpenInWatchlist={(nextWatchlistFilters) => {
                watchlist.applyFilters(nextWatchlistFilters);
                selectTab("watchlist");
              }}
            />
          )}
          {tab === "wrapped" && <YearInReviewView />}
        </div>
      </main>

      <BottomNav
        tab={tab}
        onSelectTab={selectTab}
        onQuickLog={() => {
          selectTab("movies");
          window.setTimeout(() => {
            searchInputRef.current?.focus();
            searchInputRef.current?.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "center",
            });
          }, 0);
        }}
        onQuickAddWatchlist={() => {
          selectTab("watchlist");
          window.setTimeout(() => {
            watchlistSearchInputRef.current?.focus();
            watchlistSearchInputRef.current?.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "center",
            });
          }, 0);
        }}
      />
    </div>
  );
}
