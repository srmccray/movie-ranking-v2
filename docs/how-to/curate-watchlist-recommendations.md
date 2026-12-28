---
title: Curate Watchlist Recommendations & Top Recommenders
diataxis_type: how-to
---

# How to Curate Watchlist Recommendations & Top Recommenders

The **Watchlist** tab tracks unseen movie recommendations alongside who recommended them, when they were recommended, tags, and notes.

## 1. Save or Merge a Recommendation (`+1 Recommender`)
1. Open **Watchlist** (or tap **`+ Add`** on mobile).
2. Search for a title in **Add to Watchlist**:
   - Already-watched titles are guarded so your Watchlist stays focused on unseen movies.
   - Titles already on your Watchlist display an **`On Watchlist`** badge; selecting them opens your existing entry so you can merge additional recommenders, tags, or notes without creating duplicates.
3. Enter **Recommended by**, **Tags**, and **Recommendation notes**, then click **Save to Watchlist**.

## 2. Filter, Pick a Watch & Bulk Edit
- Use the status chips (**`Unwatched`**, **`Watched`**, **`All`**) or click **`Filters`** to narrow by genre, recommender, or tag.
- Click **`Pick a Watch`** to randomly select an unwatched recommendation matching your active filters.
- Switch between **Detailed Feed**, **Compact List** (for inline editing and multi-select bulk recommender/tag enrichment or removal via `PATCH /api/v1/library/watchlist/bulk`), and **Poster Wall**.

## 3. Automatic Watched Sync & Tag Carry-Over
When you log your first watch for a Watchlist movie (from **Movies**, the **Watchlist** card **`+ Log Watch`** button, or **`MovieDetailDrawer`**):
- Any tags on the Watchlist entry automatically carry over onto the new `LibraryEntry` alongside the watch's tags.
- `is_watched` is derived from `LibraryEntry` existence, so the recommendation automatically moves from **`Unwatched`** into **`Watched`** with your rating while preserving its `"Recommended by …"` provenance in **`MovieDetailDrawer`**.

## 4. Explore Top Recommenders in Analytics
Open **Analytics** to inspect the **Recommendations & Top Recommenders** Bento card:
- Click **`Watched`** or **`Unwatched`** split pills, or any recommender row, to open **`AnalyticsDrilldownDrawer`** showing rated watched films and **`Still on Your Watchlist`** items.
- Click **`Open in Watchlist →`** inside the drawer to jump directly to **Watchlist** filtered to that recommender or status.
