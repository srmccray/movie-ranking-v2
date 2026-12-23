import { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function objectsEqual<T extends Record<string, number>>(a: T, b: T): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

/**
 * Interpolate an array of numeric values over `durationMs` using rAF.
 * Initializes synchronously to `targets` on first render and snaps immediately
 * when `prefers-reduced-motion: reduce` is active.
 */
export function useAnimatedNumberArray(
  targets: readonly number[],
  durationMs = 260,
): number[] {
  const [current, setCurrent] = useState<number[]>(() => [...targets]);
  const currentRef = useRef<number[]>(current);
  const prevTargetRef = useRef<readonly number[]>(targets);

  useEffect(() => {
    if (arraysEqual(prevTargetRef.current, targets)) return;
    prevTargetRef.current = targets;

    if (
      prefersReducedMotion() ||
      durationMs <= 0 ||
      typeof requestAnimationFrame !== "function"
    ) {
      const snapped = [...targets];
      currentRef.current = snapped;
      setCurrent(snapped);
      return;
    }

    const from =
      currentRef.current.length === targets.length
        ? [...currentRef.current]
        : [...targets];
    const start = performance.now();
    let rafId = 0;

    // Seed the first ease-out frame immediately so state transitions are observable on frame 0.
    const seed = targets.map((target, idx) => {
      const startVal = from[idx] ?? target;
      return startVal + (target - startVal) * 0.08;
    });
    currentRef.current = seed;
    setCurrent(seed);

    function step() {
      const elapsed = performance.now() - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = Math.max(0.08, easeOutCubic(progress));
      const next = targets.map((target, idx) => {
        const startVal = from[idx] ?? target;
        return startVal + (target - startVal) * eased;
      });
      currentRef.current = next;
      setCurrent(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targets, durationMs]);

  return current;
}

/**
 * Interpolate a flat numeric record over `durationMs` using rAF.
 * Initializes synchronously to `targets` on first render and snaps immediately
 * when `prefers-reduced-motion: reduce` is active.
 */
export function useAnimatedNumbers<T extends Record<string, number>>(
  targets: T,
  durationMs = 260,
): T {
  const [current, setCurrent] = useState<T>(() => ({ ...targets }));
  const currentRef = useRef<T>(current);
  const prevTargetRef = useRef<T>(targets);

  useEffect(() => {
    if (objectsEqual(prevTargetRef.current, targets)) return;
    prevTargetRef.current = targets;

    if (
      prefersReducedMotion() ||
      durationMs <= 0 ||
      typeof requestAnimationFrame !== "function"
    ) {
      const snapped = { ...targets };
      currentRef.current = snapped;
      setCurrent(snapped);
      return;
    }

    const from = { ...currentRef.current };
    const keys = Object.keys(targets) as Array<keyof T>;
    const start = performance.now();
    let rafId = 0;

    const seed = { ...targets };
    for (const key of keys) {
      const startVal = typeof from[key] === "number" ? from[key] : targets[key];
      seed[key] = (startVal + (targets[key] - startVal) * 0.08) as T[keyof T];
    }
    currentRef.current = seed;
    setCurrent(seed);

    function step() {
      const elapsed = performance.now() - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = Math.max(0.08, easeOutCubic(progress));
      const next = { ...targets };
      for (const key of keys) {
        const startVal = typeof from[key] === "number" ? from[key] : targets[key];
        next[key] = (startVal + (targets[key] - startVal) * eased) as T[keyof T];
      }
      currentRef.current = next;
      setCurrent(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targets, durationMs]);

  return current;
}
