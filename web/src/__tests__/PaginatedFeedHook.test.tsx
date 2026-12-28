import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePaginatedFeed } from "../hooks/usePaginatedFeed";

type Item = { id: string; title: string };
type Page = { items: Item[]; total: number };
type Sort = "recent" | "title";
type Filters = { q?: string };

function deferred<T>() {
  let resolve!: (val: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("usePaginatedFeed (US-0166)", () => {
  it("ignores stale out-of-order responses and commits only the latest request", async () => {
    const first = deferred<Page>();
    const second = deferred<Page>();
    const fetchPage = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() =>
      usePaginatedFeed<Item, Page, Sort, Filters>({
        initialSort: "recent",
        initialFilters: {},
        pageSize: 2,
        fetchPage,
        getItemId: (item) => item.id,
        loadErrorMessage: "Failed load",
        loadMoreErrorMessage: "Failed loadMore",
      }),
    );

    act(() => {
      void result.current.loadPage(1, "recent", 2);
      void result.current.loadPage(1, "title", 2);
    });

    await act(async () => {
      second.resolve({ items: [{ id: "2", title: "Newer" }], total: 1 });
      await second.promise;
    });
    expect(result.current.feedPage?.items.map((i) => i.id)).toEqual(["2"]);

    await act(async () => {
      first.resolve({ items: [{ id: "1", title: "Stale" }], total: 1 });
      await first.promise;
    });
    expect(result.current.feedPage?.items.map((i) => i.id)).toEqual(["2"]);
  });

  it("deduplicates overlapping item IDs on loadMore and preserves window size on refreshCurrent", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce({
        items: [
          { id: "a", title: "Alpha" },
          { id: "b", title: "Beta" },
        ],
        total: 3,
      })
      .mockResolvedValueOnce({
        items: [
          { id: "b", title: "Beta" },
          { id: "c", title: "Gamma" },
        ],
        total: 3,
      })
      .mockResolvedValueOnce({
        items: [
          { id: "a", title: "Alpha" },
          { id: "b", title: "Beta" },
          { id: "c", title: "Gamma" },
        ],
        total: 3,
      });

    const { result } = renderHook(() =>
      usePaginatedFeed<Item, Page, Sort, Filters>({
        initialSort: "recent",
        initialFilters: {},
        pageSize: 2,
        fetchPage,
        getItemId: (item) => item.id,
        loadErrorMessage: "Failed load",
        loadMoreErrorMessage: "Failed loadMore",
      }),
    );

    await act(async () => {
      await result.current.loadPage(1, "recent", 2);
    });
    await act(async () => {
      await result.current.loadMore();
    });
    expect(result.current.feedPage?.items.map((i) => i.id)).toEqual(["a", "b", "c"]);

    await act(async () => {
      await result.current.refreshCurrent();
    });
    expect(fetchPage).toHaveBeenLastCalledWith(1, 3, "recent", expect.any(AbortSignal), {});
  });
});
