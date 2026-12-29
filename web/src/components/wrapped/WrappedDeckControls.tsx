import type { CSSProperties, ReactNode } from "react";

type Props = {
  slides: readonly string[];
  safeIdx: number;
  isPaused: boolean;
  progress: number;
  durationMs: number | null;
  onSelectSlide: (idx: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onReplay: () => void;
  consumeHoldSuppression: () => boolean;
  children: ReactNode;
};

export function WrappedDeckControls({
  slides,
  safeIdx,
  isPaused,
  progress,
  durationMs,
  onSelectSlide,
  onPrev,
  onNext,
  onTogglePause,
  onReplay,
  consumeHoldSuppression,
  children,
}: Props) {
  return (
    <>
      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="wrapped-tap-zone wrapped-tap-prev"
            aria-label="Edge tap previous"
            tabIndex={-1}
            disabled={safeIdx === 0}
            onClick={() => {
              if (consumeHoldSuppression()) return;
              onPrev();
            }}
          />
          <button
            type="button"
            className="wrapped-tap-zone wrapped-tap-next"
            aria-label="Edge tap next"
            tabIndex={-1}
            disabled={safeIdx >= slides.length - 1}
            onClick={() => {
              if (consumeHoldSuppression()) return;
              onNext();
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
                    ? ({ "--story-progress": activeProgress } as CSSProperties)
                    : undefined
                }
                aria-current={idx === safeIdx ? "step" : undefined}
                aria-label={`Slide ${idx + 1} of ${slides.length}`}
                onClick={() => onSelectSlide(idx)}
              />
            );
          })}
        </div>

        {children}

        <div className="wrapped-deck-nav">
          {safeIdx > 0 ? (
            <button type="button" className="btn" onClick={onPrev}>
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
                onClick={onTogglePause}
              >
                {isPaused ? "▶ Play" : "⏸ Pause"}
              </button>
            )}
          </div>
          {safeIdx < slides.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={onNext}>
              Next slide
            </button>
          ) : (
            <button type="button" className="btn" onClick={onReplay}>
              ↺ Replay
            </button>
          )}
        </div>
      </div>
    </>
  );
}
