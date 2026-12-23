import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../constants";

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function useRafInterpolatedState<T>(
  targets: T,
  durationMs: number,
  isEqual: (a: T, b: T) => boolean,
  cloneValue: (val: T) => T,
  interpolate: (from: T, to: T, factor: number) => T,
): T {
  const [current, setCurrent] = useState<T>(() => cloneValue(targets));
  const currentRef = useRef<T>(current);
  const prevTargetRef = useRef<T>(targets);

  useEffect(() => {
    if (isEqual(prevTargetRef.current, targets)) return;
    prevTargetRef.current = targets;

    if (
      prefersReducedMotion() ||
      durationMs <= 0 ||
      typeof requestAnimationFrame !== "function"
    ) {
      const snapped = cloneValue(targets);
      currentRef.current = snapped;
      setCurrent(snapped);
      return;
    }

    const from = cloneValue(currentRef.current);
    const start = performance.now();
    let rafId = 0;

    // Seed the first ease-out frame immediately so state transitions are observable on frame 0.
    const seed = interpolate(from, targets, 0.08);
    currentRef.current = seed;
    setCurrent(seed);

    function step() {
      const elapsed = performance.now() - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = Math.max(0.08, easeOutCubic(progress));
      const next = interpolate(from, targets, eased);
      currentRef.current = next;
      setCurrent(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    }

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targets, durationMs, isEqual, cloneValue, interpolate]);

  return current;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function cloneNumberArray(vals: readonly number[]): number[] {
  return [...vals];
}

function interpolateNumberArray(
  from: readonly number[],
  to: readonly number[],
  factor: number,
): number[] {
  const base = from.length === to.length ? from : to;
  return to.map((target, idx) => {
    const startVal = base[idx] ?? target;
    return startVal + (target - startVal) * factor;
  });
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

function cloneNumberRecord<T extends Record<string, number>>(val: T): T {
  return { ...val };
}

function interpolateNumberRecord<T extends Record<string, number>>(
  from: T,
  to: T,
  factor: number,
): T {
  const next = { ...to };
  for (const key of Object.keys(to) as Array<keyof T>) {
    const startVal = typeof from[key] === "number" ? from[key] : to[key];
    next[key] = (startVal + (to[key] - startVal) * factor) as T[keyof T];
  }
  return next;
}

/**
 * Interpolate an array of numeric values over `durationMs` using rAF.
 * Initializes synchronously to `targets` on first render and snaps immediately
 * when `prefers-reduced-motion: reduce` is active.
 */
export function useAnimatedNumberArray(
  targets: readonly number[],
  durationMs = 540,
): number[] {
  return useRafInterpolatedState(
    targets as number[],
    durationMs,
    arraysEqual,
    cloneNumberArray,
    interpolateNumberArray,
  );
}

/**
 * Interpolate a flat numeric record over `durationMs` using rAF.
 * Initializes synchronously to `targets` on first render and snaps immediately
 * when `prefers-reduced-motion: reduce` is active.
 */
export function useAnimatedNumbers<T extends Record<string, number>>(
  targets: T,
  durationMs = 540,
): T {
  return useRafInterpolatedState(
    targets,
    durationMs,
    objectsEqual,
    cloneNumberRecord,
    interpolateNumberRecord,
  );
}
