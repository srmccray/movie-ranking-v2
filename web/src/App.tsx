import { useCallback, useEffect, useState } from "react";
import { api, type LibraryEntry, type LibraryPage, type MeResponse } from "./api/client";
import { AnalyticsView } from "./components/AnalyticsView";
import { InlineAddMoviePanel, type SelectedMovieTarget } from "./components/InlineAddMoviePanel";
import { LibraryView, type LibrarySort } from "./components/LibraryView";

type TabKey = "movies" | "analytics";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<TabKey>("movies");
  const [sort, setSort] = useState<LibrarySort>("recent");
  const [libraryPage, setLibraryPage] = useState<LibraryPage | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [rewatchTarget, setRewatchTarget] = useState<SelectedMovieTarget | null>(null);

  const loadLibrary = useCallback(async (page = 1, sortMode: LibrarySort = sort) => {
    setLoadingLib(true);
    try {
      const data = await api.listLibrary(page, 12, sortMode);
      setLibraryPage(data);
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
        setMe(profile);
        setAuthChecked(true);
        void loadLibrary(1, "recent");
      })
      .catch(() => {
        if (!active) return;
        setMe(null);
        setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [loadLibrary]);

  if (!authChecked) {
    return (
      <main className="app-shell" aria-busy="true" aria-label="Loading session">
        <div className="skeleton" />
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
          <a className="btn btn-primary" href="/api/v1/auth/login?return_to=/">
            Sign in with Identity Service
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
            onClick={async () => {
              await api.logout();
              setMe(null);
            }}
          >
            Sign Out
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
            <InlineAddMoviePanel
              rewatchTarget={rewatchTarget}
              onClearRewatch={() => setRewatchTarget(null)}
              onSaved={async () => {
                await loadLibrary(1, sort);
              }}
            />
            <LibraryView
              pageData={libraryPage}
              loading={loadingLib}
              sort={sort}
              onSortChange={(nextSort) => {
                setSort(nextSort);
                void loadLibrary(1, nextSort);
              }}
              onRefresh={loadLibrary}
              onRewatch={(entry: LibraryEntry) => {
                setRewatchTarget({
                  tmdb_id: entry.tmdb_id,
                  title: entry.title,
                  year: entry.year ?? null,
                  poster_url: entry.poster_url ?? null,
                  current_rating: entry.current_rating,
                  watch_count: entry.watch_count,
                });
                if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            />
          </div>
        )}
        {tab === "analytics" && <AnalyticsView />}
      </main>
    </div>
  );
}
