import { useCallback, useEffect, useRef, useState } from "react";

const OPENING_DURATION_MS = 6000;
const CHAPTER_DURATION_MS = 7500;
const HOLD_THRESHOLD_MS = 200;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Adaptive chapter duration in milliseconds.
 * - `opening`: 6000ms
 * - `podium` / missing: `null` (terminal stop)
 * - Middle chapters (`rhythm | genres | hits | duds | hot_takes | credits | crew | eras`): 7500ms
 */
export function getWrappedSlideDurationMs(slideId: string | undefined): number | null {
  if (!slideId || slideId === "podium") {
    return null;
  }
  if (slideId === "opening") {
    return OPENING_DURATION_MS;
  }
  return CHAPTER_DURATION_MS;
}

type Params = {
  slideId: string | undefined;
  slideKey: string;
  canAdvance: boolean;
  onAdvance: () => void;
};

export function useWrappedStoryTimer({
  slideId,
  slideKey,
  canAdvance,
  onAdvance,
}: Params) {
  const durationMs = canAdvance ? getWrappedSlideDurationMs(slideId) : null;
  const [isPaused, setIsPaused] = useState<boolean>(() => prefersReducedMotion());
  const [isHolding, setIsHolding] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== "undefined" ? Boolean(document.hidden) : false,
  );
  const [progressState, setProgressState] = useState<{ key: string; value: number }>(() => ({
    key: slideKey,
    value: durationMs === null ? 1 : 0,
  }));

  const remainingMsRef = useRef<number>(durationMs ?? 0);
  const startedAtRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;

  const isEffectivelyPaused = isPaused || isHolding || isTabHidden || durationMs === null;
  const progress =
    progressState.key === slideKey ? progressState.value : durationMs === null ? 1 : 0;

  useEffect(() => {
    remainingMsRef.current = durationMs ?? 0;
    startedAtRef.current = null;
    setProgressState({ key: slideKey, value: durationMs === null ? 1 : 0 });
  }, [slideKey, durationMs]);

  useEffect(() => {
    function onVisibilityChange() {
      const hidden = Boolean(document.hidden);
      if (hidden && startedAtRef.current !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
        startedAtRef.current = null;
      }
      setIsTabHidden(hidden);
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    if (durationMs === null || isPaused || isHolding || isTabHidden) {
      if (startedAtRef.current !== null && durationMs !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
        startedAtRef.current = null;
        setProgressState({
          key: slideKey,
          value: Math.min(1, Math.max(0, 1 - remainingMsRef.current / durationMs)),
        });
      }
      return;
    }

    const total = durationMs;
    const remaining = Math.max(0, remainingMsRef.current);
    if (remaining <= 0) {
      onAdvanceRef.current();
      return;
    }

    startedAtRef.current = Date.now();
    const timerId = window.setTimeout(() => {
      remainingMsRef.current = 0;
      startedAtRef.current = null;
      setProgressState({ key: slideKey, value: 1 });
      onAdvanceRef.current();
    }, remaining);

    let rafId = 0;
    function updateProgress() {
      if (startedAtRef.current === null) return;
      const elapsed = Date.now() - startedAtRef.current;
      const left = Math.max(0, remaining - elapsed);
      setProgressState({
        key: slideKey,
        value: Math.min(1, Math.max(0, 1 - left / total)),
      });
      if (left > 0) {
        rafId = requestAnimationFrame(updateProgress);
      }
    }
    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(updateProgress);
    }

    return () => {
      window.clearTimeout(timerId);
      if (rafId && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      if (startedAtRef.current !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(0, remaining - elapsed);
        startedAtRef.current = null;
      }
    };
  }, [slideKey, durationMs, isPaused, isHolding, isTabHidden]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const replayReset = useCallback(() => {
    setIsPaused(prefersReducedMotion());
    setIsHolding(false);
    suppressClickRef.current = false;
  }, []);

  const onStagePointerDown = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
    }
    suppressClickRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      suppressClickRef.current = true;
      setIsHolding(true);
    }, HOLD_THRESHOLD_MS);
  }, []);

  const onStagePointerUp = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHolding(false);
  }, []);

  const consumeHoldSuppression = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  return {
    isPaused,
    isEffectivelyPaused,
    progress,
    durationMs,
    togglePause,
    replayReset,
    onStagePointerDown,
    onStagePointerUp,
    consumeHoldSuppression,
  };
}
