import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  installLocalStorageMock,
  installMatchMediaMock,
} from "./testHelpers";

describe("Semantic Theme System & Account Popover Switcher (TASK-0038)", () => {
  let media: ReturnType<typeof installMatchMediaMock>;

  beforeEach(() => {
    installLocalStorageMock();
    document.documentElement.removeAttribute("data-theme");
    media = installMatchMediaMock(true);
  });

  it("defaults to System, tracks matchMedia changes, and switches System/Dark/Light in account popover", async () => {
    const user = userEvent.setup();
    createMockApiFetch();

    render(<App />);
    await screen.findByRole("button", { name: /Account menu/i });
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    await user.click(screen.getByRole("button", { name: /Account menu/i }));
    const sysBtn = screen.getByRole("button", { name: "System" });
    const darkBtn = screen.getByRole("button", { name: "Dark" });
    const lightBtn = screen.getByRole("button", { name: "Light" });
    expect(sysBtn).toHaveAttribute("aria-pressed", "true");

    media.setDark(false);
    act(() => {});
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    await user.click(darkBtn);
    expect(darkBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem("mr_theme")).toBe("dark");

    await user.click(lightBtn);
    expect(lightBtn).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(window.localStorage.getItem("mr_theme")).toBe("light");
  });
});
