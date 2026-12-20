import { useCallback, useEffect, useState } from "react";
import { api, type LibraryEntry, type LibraryPage, type MeResponse } from "./api/client";
import { AnalyticsView } from "./components/AnalyticsView";
import { ImportView } from "./components/ImportView";
import { LibraryView } from "./components/LibraryView";
import { QuickAddModal } from "./components/QuickAddModal";

type TabKey = "library" | "analytics" | "import";

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [tab, setTab] = useState<TabKey>("library");
  const [libraryPage, setLibraryPage] = useState<LibraryPage | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [quickAddTarget, setQuickAddTarget] = useState<{
    open: boolean;
    movie: { tmdb_id: number; title: string; year: number | null } | null;
  }>({ open: false, movie: null });

  const loadLibrary = useCallback(async (page = 1) => {
    setLoadingLib(true);
    try {
      const data = await api.listLibrary(page, 12, "recent");
      setLibraryPage(data);
    } finally {
      setLoadingLib(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getMe()
      .then((profile) => {
        if (!active) return;
        setMe(profile);
        setAuthChecked(true);
        void loadLibrary(1);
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
            className="btn btn-primary"
            onClick={() => setQuickAddTarget({ open: true, movie: null })}
          >
            + Log Watch
          </button>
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
        {(["library", "analytics", "import"] as TabKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn ${tab === key ? "btn-active" : ""}`}
            onClick={() => setTab(key)}
          >
            {key === "library" ? "Library" : key === "analytics" ? "Analytics" : "Import"}
          </button>
        ))}
      </nav>

      <main>
        {tab === "library" && (
          <LibraryView
            pageData={libraryPage}
            loading={loadingLib}
            onRefresh={loadLibrary}
            onRewatch={(entry: LibraryEntry) =>
              setQuickAddTarget({
                open: true,
                movie: { tmdb_id: entry.tmdb_id, title: entry.title, year: entry.year ?? null },
              })
            }
          />
        )}
        {tab === "analytics" && <AnalyticsView />}
        {tab === "import" && <ImportView onImported={() => loadLibrary(1)} />}
      </main>

      {quickAddTarget.open && (
        <QuickAddModal
          initialMovie={quickAddTarget.movie}
          onClose={() => setQuickAddTarget({ open: false, movie: null })}
          onSaved={async () => {
            await loadLibrary(1);
            setTab("library");
          }}
        />
      )}
    </div>
  );
}
