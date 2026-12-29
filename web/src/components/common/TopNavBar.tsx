import { useEffect, useRef, useState } from "react";
import { api, triggerBlobDownload } from "../../api/client";
import { NAV_TABS, type NavTabKey } from "../../constants";
import {
  BACKDROP_OPTIONS,
  type BackdropPreference,
} from "../../hooks/useBackdropTheme";
import { useExitPresence, setInertOnElement } from "../../hooks/useExitPresence";
import type { ThemePreference } from "../../hooks/useTheme";
import { BrandLogo } from "./BrandLogo";
import { LoadingSpinner } from "./LoadingSpinner";
import { VocabularyManagerDrawer } from "../library/VocabularyManagerDrawer";

type Props = {
  tab: NavTabKey;
  identityLabel: string;
  signingOut: boolean;
  themePreference?: ThemePreference;
  onThemeChange?: (next: ThemePreference) => void;
  backdropPreference?: BackdropPreference;
  onBackdropChange?: (next: BackdropPreference) => void;
  onSelectTab: (tab: NavTabKey) => void;
  onVocabularyMutated?: () => Promise<void> | void;
  onSignOut: () => Promise<void>;
};

function shortHandle(identity: string): string {
  const atIdx = identity.indexOf("@");
  const base = atIdx > 0 ? identity.slice(0, atIdx) : identity;
  return base.length > 16 ? `${base.slice(0, 14)}…` : base;
}

export function TopNavBar({
  tab,
  identityLabel,
  signingOut,
  themePreference = "system",
  onThemeChange,
  backdropPreference = "genre_aura",
  onBackdropChange,
  onSelectTab,
  onVocabularyMutated,
  onSignOut,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [vocabOpen, setVocabOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<"json" | "csv" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const {
    mounted: popoverMounted,
    phase: popoverPhase,
    isClosing: popoverClosing,
  } = useExitPresence(menuOpen, 160);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(e: MouseEvent) {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [menuOpen]);

  const initial = (identityLabel.trim()[0] ?? "M").toUpperCase();

  return (
    <header className="top-bar">
      <button
        type="button"
        className="top-bar-brand top-bar-brand-btn"
        aria-label="Movie Ranking home"
        onClick={() => {
          setMenuOpen(false);
          onSelectTab("movies");
        }}
      >
        <BrandLogo size="sm" />
        <h1 className="brand-title">Movie Ranking</h1>
      </button>

      <nav className="tab-nav top-nav-tabs" aria-label="Primary sections">
        {NAV_TABS.map(({ key, label }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              className={`top-nav-pill ${active ? "is-active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                setMenuOpen(false);
                onSelectTab(key);
              }}
            >
              {label}
            </button>
          );
        })}
      </nav>

      <div
        className="account-menu-wrap"
        ref={menuWrapRef}
        onBlur={(e) => {
          if (menuOpen && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
            setMenuOpen(false);
          }
        }}
      >
        <button
          ref={triggerRef}
          type="button"
          className="account-pill"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          aria-label="Account menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="account-avatar" aria-hidden="true">
            {initial}
          </span>
          <span className="account-handle">{shortHandle(identityLabel)}</span>
        </button>

        {popoverMounted && (
          <div
            ref={(el) => setInertOnElement(el, popoverClosing)}
            className="account-popover"
            data-state={popoverPhase}
            aria-hidden={popoverClosing || undefined}
            style={popoverClosing ? { pointerEvents: "none" } : undefined}
            role="region"
            aria-label="Account details"
          >
            <div className="account-popover-email">{identityLabel}</div>
            {onThemeChange && (
              <div className="account-theme-section">
                <span className="account-theme-label">Theme</span>
                <div className="theme-segmented" role="group" aria-label="Color theme">
                  {(
                    [
                      ["system", "System"],
                      ["dark", "Dark"],
                      ["light", "Light"],
                    ] as const
                  ).map(([key, label]) => {
                    const active = themePreference === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`btn btn-chip theme-seg-btn ${active ? "btn-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => onThemeChange(key)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {onBackdropChange && (
              <div className="account-theme-section">
                <span className="account-theme-label">Backdrop</span>
                <div className="backdrop-grid" role="group" aria-label="Background atmosphere">
                  {BACKDROP_OPTIONS.map((opt) => {
                    const active = backdropPreference === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className={`btn btn-chip backdrop-chip-btn ${active ? "btn-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => onBackdropChange(opt.key)}
                      >
                        <span
                          className="backdrop-swatch"
                          style={{ background: opt.swatch }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="account-theme-section">
              <span className="account-theme-label">Personal Data Vault</span>
              <div className="header-actions">
                <button
                  type="button"
                  className="btn btn-chip"
                  disabled={exportingFormat !== null}
                  onClick={async () => {
                    setExportingFormat("json");
                    setExportError(null);
                    try {
                      const { filename, blob } = await api.exportVault("json");
                      triggerBlobDownload(filename, blob);
                    } catch (err) {
                      setExportError(err instanceof Error ? err.message : "Export failed");
                    } finally {
                      setExportingFormat(null);
                    }
                  }}
                >
                  {exportingFormat === "json" ? "Exporting…" : "Export JSON"}
                </button>
                <button
                  type="button"
                  className="btn btn-chip"
                  disabled={exportingFormat !== null}
                  onClick={async () => {
                    setExportingFormat("csv");
                    setExportError(null);
                    try {
                      const { filename, blob } = await api.exportVault("csv");
                      triggerBlobDownload(filename, blob);
                    } catch (err) {
                      setExportError(err instanceof Error ? err.message : "Export failed");
                    } finally {
                      setExportingFormat(null);
                    }
                  }}
                >
                  {exportingFormat === "csv" ? "Exporting…" : "Export CSV"}
                </button>
              </div>
              {exportError && (
                <div className="error-banner" role="alert">
                  {exportError}
                </div>
              )}
              <button
                type="button"
                className="btn btn-chip"
                onClick={() => {
                  setMenuOpen(false);
                  setVocabOpen(true);
                }}
              >
                Manage People &amp; Tags
              </button>
            </div>
            <button
              type="button"
              className="btn btn-danger account-signout-btn"
              disabled={signingOut}
              onClick={() => void onSignOut()}
            >
              {signingOut ? <LoadingSpinner size="sm" label="Signing out..." inline /> : "Sign Out"}
            </button>
          </div>
        )}
      </div>
      <VocabularyManagerDrawer
        open={vocabOpen}
        returnFocusTo={triggerRef}
        onMutated={onVocabularyMutated}
        onClose={() => setVocabOpen(false)}
      />
    </header>
  );
}
