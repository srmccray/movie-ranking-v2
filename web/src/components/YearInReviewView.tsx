import { useCallback, useEffect, useState } from "react";
import { api, type WrappedResponse } from "../api/client";
import { useWrappedStoryTimer } from "../hooks/useWrappedStoryTimer";
import { downloadWrappedSummaryCard } from "../utils/wrappedCanvas";
import { LoadingSpinner } from "./LoadingSpinner";
import { WrappedSlideCard } from "./WrappedSlideCard";
import { WrappedBackdropWash } from "./WrappedStageVisuals";

export function YearInReviewView() {
  const [report, setReport] = useState<WrappedResponse | null>(null);
  const [query, setQuery] = useState<{ year?: number; scope: "year" | "all" }>({
    scope: "year",
  });
  const [slideIdx, setSlideIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setDownloaded(false);
    api
      .getWrapped(query)
      .then((data) => {
        if (!active) return;
        setReport(data);
        setSlideIdx(0);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load Year in Review");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const slides = report?.slides_available ?? [];
  const safeIdx = Math.min(slideIdx, Math.max(0, slides.length - 1));
  const activeSlideId = slides[safeIdx];
  const slideKey = `${report?.scope ?? "year"}-${report?.selected_year ?? "all"}-${safeIdx}`;

  const goPrev = useCallback(() => {
    setSlideIdx((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setSlideIdx((prev) => Math.min(Math.max(0, slides.length - 1), prev + 1));
  }, [slides.length]);

  const {
    isPaused,
    isEffectivelyPaused,
    progress,
    durationMs,
    togglePause,
    replayReset,
    onStagePointerDown,
    onStagePointerUp,
    consumeHoldSuppression,
  } = useWrappedStoryTimer({
    slideId: activeSlideId,
    slideKey,
    canAdvance: slides.length > 1 && safeIdx < slides.length - 1,
    onAdvance: goNext,
  });

  useEffect(() => {
    if (slides.length <= 1) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      } else if (e.key === " " || e.code === "Space") {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName ?? "";
        if (tag === "BUTTON" || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || tag === "A") {
          return;
        }
        e.preventDefault();
        togglePause();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slides.length, goPrev, goNext, togglePause]);

  async function handleDownload() {
    if (!report) return;
    setExporting(true);
    setDownloaded(false);
    try {
      await downloadWrappedSummaryCard(report);
      setDownloaded(true);
    } finally {
      setExporting(false);
    }
  }

  if (loading && !report) {
    return (
      <div className="card loading-state-card" aria-busy="true">
        <LoadingSpinner size="md" label="Building your Year in Review..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-banner" role="alert">
        {error}
      </div>
    );
  }

  if (!report) return null;

  const periodLabel =
    report.scope === "all" || report.selected_year === null
      ? "All-Time Wrapped"
      : `${report.selected_year} Wrapped`;

  return (
    <section aria-label="Year in Review Wrapped" className="wrapped-section">
      <div className="section-header">
        <h2 className="section-title">Year in Review</h2>
        <div className="header-actions" role="group" aria-label="Wrapped period">
          {report.available_years.map((yr) => {
            const active = report.scope === "year" && report.selected_year === yr;
            return (
              <button
                key={yr}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => {
                  setQuery({ year: yr, scope: "year" });
                  replayReset();
                }}
              >
                {yr}
              </button>
            );
          })}
          <button
            type="button"
            className={`btn btn-chip ${report.scope === "all" ? "btn-active" : ""}`}
            aria-pressed={report.scope === "all"}
            onClick={() => {
              setQuery({ scope: "all" });
              replayReset();
            }}
          >
            All-Time
          </button>
        </div>
      </div>

      {report.total_watches === 0 || slides.length === 0 ? (
        <div className="card">
          <h3 className="card-title">{periodLabel}</h3>
          <p className="muted">
            Log a movie watch to unlock your personalized Year in Review story deck.
          </p>
        </div>
      ) : (
        <div className="wrapped-deck-shell">
          <div
            className="wrapped-story-card"
            data-slide={slides[safeIdx]}
            data-story-paused={isEffectivelyPaused ? "true" : "false"}
            role="region"
            aria-label="Year in review story deck"
            onPointerDown={onStagePointerDown}
            onPointerUp={onStagePointerUp}
            onPointerCancel={onStagePointerUp}
          >
            <WrappedBackdropWash slideId={slides[safeIdx]} report={report} />

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  className="wrapped-tap-zone wrapped-tap-prev"
                  aria-label="Edge tap previous"
                  disabled={safeIdx === 0}
                  onClick={() => {
                    if (consumeHoldSuppression()) return;
                    goPrev();
                  }}
                />
                <button
                  type="button"
                  className="wrapped-tap-zone wrapped-tap-next"
                  aria-label="Edge tap next"
                  disabled={safeIdx >= slides.length - 1}
                  onClick={() => {
                    if (consumeHoldSuppression()) return;
                    goNext();
                  }}
                />
              </>
            )}

            <div className="wrapped-stage-inner">
              <div className="wrapped-progress" role="group" aria-label="Story progress">
                {slides.map((sId, idx) => {
                  const isFilled = idx < safeIdx || (idx === safeIdx && durationMs === null);
                  const isActive = idx === safeIdx && durationMs !== null;
                  const activeProgress =
                    isPaused && progress === 0 ? "1.0000" : Math.max(0.1, progress).toFixed(4);
                  return (
                    <button
                      key={sId}
                      type="button"
                      className={`wrapped-progress-seg ${isFilled ? "is-filled" : ""} ${isActive ? "is-active" : ""}`.trim()}
                      style={
                        isActive
                          ? ({ "--story-progress": activeProgress } as React.CSSProperties)
                          : undefined
                      }
                      aria-current={idx === safeIdx ? "step" : undefined}
                      aria-label={`Slide ${idx + 1} of ${slides.length}`}
                      onClick={() => setSlideIdx(idx)}
                    />
                  );
                })}
              </div>

              <WrappedSlideCard
                slideId={slides[safeIdx]}
                report={report}
                periodLabel={periodLabel}
                isFinalSlide={safeIdx === slides.length - 1}
                exporting={exporting}
                downloaded={downloaded}
                onDownload={handleDownload}
              />

              <div className="wrapped-deck-nav">
                {safeIdx > 0 ? (
                  <button type="button" className="btn" onClick={goPrev}>
                    Previous slide
                  </button>
                ) : (
                  <span className="wrapped-nav-spacer" aria-hidden="true" />
                )}
                <div className="header-actions">
                  <span className="muted">
                    {safeIdx + 1} / {slides.length}
                  </span>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-chip"
                      aria-label={isPaused ? "Play story timer" : "Pause story timer"}
                      aria-pressed={isPaused}
                      onClick={togglePause}
                    >
                      {isPaused ? "▶ Play" : "⏸ Pause"}
                    </button>
                  )}
                </div>
                {safeIdx < slides.length - 1 ? (
                  <button type="button" className="btn btn-primary" onClick={goNext}>
                    Next slide
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSlideIdx(0);
                      replayReset();
                    }}
                  >
                    ↺ Replay
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
