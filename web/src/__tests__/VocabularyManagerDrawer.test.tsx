import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { VocabularyManagerDrawer } from "../components/VocabularyManagerDrawer";

describe("VocabularyManagerDrawer", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renames people, switches to tags, filters, and deletes with two-step confirmation", async () => {
    vi.spyOn(api, "getVocabulary").mockResolvedValue({
      tags: [{ value: "scifi", count: 2 }],
      watched_with: [{ value: "alice", count: 3 }],
      watchlist_tags: [],
      recommended_by: [],
      watch_platforms: [],
    });
    const renameSpy = vi.spyOn(api, "renameVocabulary").mockResolvedValue({
      kind: "person",
      updated_watches: 2,
      updated_library_entries: 0,
      updated_watchlist_entries: 1,
      total_updated: 3,
      vocabulary: {
        tags: [{ value: "scifi", count: 2 }],
        watched_with: [{ value: "Alice", count: 3 }],
        watchlist_tags: [],
        recommended_by: [],
        watch_platforms: [],
      },
    });
    const deleteSpy = vi.spyOn(api, "deleteVocabulary").mockResolvedValue({
      kind: "tag",
      updated_watches: 0,
      updated_library_entries: 2,
      updated_watchlist_entries: 0,
      total_updated: 2,
      vocabulary: {
        tags: [],
        watched_with: [{ value: "Alice", count: 3 }],
        watchlist_tags: [],
        recommended_by: [],
        watch_platforms: [],
      },
    });
    const onMutated = vi.fn();

    render(<VocabularyManagerDrawer open={true} onMutated={onMutated} onClose={vi.fn()} />);

    await waitFor(() => expect(screen.getByText(/alice/i)).toBeTruthy());

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const renameInput = screen.getByLabelText("Rename alice");
    fireEvent.change(renameInput, { target: { value: "Alice" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(renameSpy).toHaveBeenCalledWith({ kind: "person", source: "alice", target: "Alice" }),
    );
    expect(onMutated).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Updated 3 entries/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tags/i }));
    fireEvent.change(screen.getByLabelText("Filter people and tags"), {
      target: { value: "scifi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() =>
      expect(deleteSpy).toHaveBeenCalledWith({ kind: "tag", value: "scifi" }),
    );
    expect(onMutated).toHaveBeenCalledTimes(2);
  });
});
