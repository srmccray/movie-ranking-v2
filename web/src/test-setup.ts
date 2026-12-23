import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { clearTestCookies } from "./__tests__/testHelpers";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearTestCookies();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.backdrop;
  delete document.documentElement.dataset.genreMood;
  try {
    window.localStorage?.clear?.();
  } catch {
    // Ignore read-only localStorage stubs in tests that replace it.
  }
});
