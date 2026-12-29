import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { TopNavBar } from "../components/common/TopNavBar";

describe("TopNavBar Personal Data Vault export", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("triggers JSON and CSV vault downloads from the Account menu", async () => {
    const createObjectURL = vi.fn(() => "blob:mock-vault");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true });

    const exportSpy = vi.spyOn(api, "exportVault").mockImplementation(async (fmt) => ({
      filename: `movie-ranking-vault.${fmt}`,
      blob: new Blob(["ok"], { type: fmt === "json" ? "application/json" : "text/csv" }),
    }));

    render(
      <TopNavBar
        tab="movies"
        identityLabel="sam@example.com"
        signingOut={false}
        onSelectTab={vi.fn()}
        onSignOut={vi.fn(async () => undefined)}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByText("Personal Data Vault")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Export JSON" }));
    await waitFor(() => expect(exportSpy).toHaveBeenCalledWith("json"));

    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => expect(exportSpy).toHaveBeenCalledWith("csv"));
    expect(createObjectURL).toHaveBeenCalledTimes(2);
  });
});
