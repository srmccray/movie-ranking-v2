import { useEffect, useRef, useState } from "react";
import {
  BACKDROP_OPTIONS,
  type BackdropPreference,
} from "../hooks/useBackdropTheme";
import type { ThemePreference } from "../hooks/useTheme";
import { BrandLogo } from "./BrandLogo";
import { LoadingSpinner } from "./LoadingSpinner";

export type NavTabKey = "movies" | "analytics" | "wrapped";

type Props = {
  tab: NavTabKey;
  identityLabel: string;
  signingOut: boolean;
  themePreference?: ThemePreference;
  onThemeChange?: (next: ThemePreference) => void;
  backdropPreference?: BackdropPreference;
  onBackdropChange?: (next: BackdropPreference) => void;
  onSelectTab: (tab: NavTabKey) => void;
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
  onSignOut,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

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
        onClick={() => onSelectTab("movies")}
      >
        <BrandLogo size="sm" />
        <h1 className="brand-title">Movie Ranking</h1>
      </button>

      <nav className="tab-nav top-nav-tabs" aria-label="Primary sections">
        {(["movies", "analytics", "wrapped"] as NavTabKey[]).map((key) => {
          const active = tab === key;
          const label = key === "movies" ? "Movies" : key === "analytics" ? "Analytics" : "Wrapped";
          return (
            <button
              key={key}
              type="button"
              className={`top-nav-pill ${active ? "is-active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => onSelectTab(key)}
            >
              {label}
            </button>
          );
        })}
      </nav>

      <div className="account-menu-wrap" ref={menuWrapRef}>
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

        {menuOpen && (
          <div className="account-popover" role="region" aria-label="Account details">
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
    </header>
  );
}
