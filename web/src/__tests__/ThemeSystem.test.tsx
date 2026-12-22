import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Semantic Theme System & Account Popover Switcher (TASK-0038)", () => {
  let darkMatches = true;
  let changeListeners: Array<() => void> = [];
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => {
          store[k] = String(v);
        },
        removeItem: (k: string) => {
          delete store[k];
        },
        clear: () => {
          store = {};
        },
      },
    });
    document.documentElement.removeAttribute("data-theme");
    darkMatches = true;
    changeListeners = [];
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      get matches() {
        return query.includes("dark") ? darkMatches : !darkMatches;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_evt: string, fn: EventListenerOrEventListenerObject) => {
        if (typeof fn === "function") changeListeners.push(fn as () => void);
      },
      removeEventListener: (_evt: string, fn: EventListenerOrEventListenerObject) => {
        changeListeners = changeListeners.filter((f) => f !== fn);
      },
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to System, tracks matchMedia changes, and switches System/Dark/Light in account popover", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    await screen.findByRole("button", { name: /Account menu/i });
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    // Open account popover -> System is active by default
    await user.click(screen.getByRole("button", { name: /Account menu/i }));
    const sysBtn = screen.getByRole("button", { name: "System" });
    const darkBtn = screen.getByRole("button", { name: "Dark" });
    const lightBtn = screen.getByRole("button", { name: "Light" });
    expect(sysBtn).toHaveAttribute("aria-pressed", "true");

    // OS changes to light while System is selected
    darkMatches = false;
    act(() => {
      changeListeners.forEach((fn) => fn());
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    // Explicit Dark override persists
    await user.click(darkBtn);
    expect(darkBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem("mr_theme")).toBe("dark");

    // Explicit Light override persists
    await user.click(lightBtn);
    expect(lightBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem("mr_theme")).toBe("light");
  });
});