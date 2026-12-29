import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryFilterBar } from "../components/library/LibraryFilterBar";
import { MissingDetailsFilterSection } from "../components/library/MissingDetailsFilterSection";

describe("MissingDetailsFilterSection & LibraryFilterBar", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("toggles missing detail options and renders removable active filter pills", () => {
    const onChange = vi.fn();
    render(<MissingDetailsFilterSection value={undefined} onChange={onChange} />);

    expect(screen.queryByRole("button", { name: "Missing platform" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Missing format" }));
    expect(onChange).toHaveBeenCalledWith("format");
    cleanup();

    const onFiltersChange = vi.fn();
    render(
      <LibraryFilterBar
        filters={{ missing: "undated_or_migrated" }}
        hasActiveFilters={true}
        onFiltersChange={onFiltersChange}
        onClearFilters={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Filters · 1" })).toBeTruthy();
    expect(screen.getByText("Undated / Migrated")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove Undated / Migrated filter" }));
    expect(onFiltersChange).toHaveBeenCalledWith({ missing: undefined });
  });
});
