import { useCallback, useEffect, useState } from "react";
import { api, type MeResponse, type WatchFeedPage } from "./api/client";
import { AnalyticsView } from "./components/AnalyticsView";
import { InlineAddMoviePanel } from "./components/InlineAddMoviePanel";
import { LibraryView, type WatchSort } from "./components/LibraryView";
import { LoadingSpinner } from "./components/LoadingSpinner";

type TabKey = "movies" | "analytics";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<TabKey>("movies");
  const [sort, setSort] = useState<WatchSort>("recent");
  const [feedPage, setFeedPage] = useState<WatchFeedPage | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const loadWatches = useCallback(async (page = 1, sortMode: WatchSort = sort) => {
    setLoadingLib(true);
    try {
      const data = await api.listWatches(page, 12, sortMode);
      setFeedPage(data);
    } finally {
      setLoadingLib(false);
    }
  }, [sort]);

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
  }, [loadWatches]);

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
        {(["movies", "analytics"] as TabKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn ${tab === key ? "btn-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {key === "movies" ? "Movies" : "Analytics"}
          </button>
        ))}
      </nav>

      <main>
        {tab === "movies" && (
          <div className="movies-page-stack">
            <InlineAddMoviePanel onSaved={() => loadWatches(1, sort)} />
            <LibraryView
              pageData={feedPage}
              loading={loadingLib}
              sort={sort}
              onSortChange={(nextSort) => {
                setSort(nextSort);
                void loadWatches(1, nextSort);
              }}
              onRefresh={loadWatches}
            />
          </div>
        )}
        {tab === "analytics" && <AnalyticsView />}
      </main>
    </div>
  );
}
