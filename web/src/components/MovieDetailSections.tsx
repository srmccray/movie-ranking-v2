import type { MovieDetailResponse } from "../api/client";
import { formatRating } from "../constants";
import { WatchPillsRow } from "./WatchPillsRow";

function formatCurrency(amount: number | null | undefined): string | null {
  if (!amount || amount <= 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function MovieDetailSections({ detail }: { detail: MovieDetailResponse }) {
  const budgetLabel = formatCurrency(detail.budget);
  const revenueLabel = formatCurrency(detail.revenue);

  return (
    <>
      {detail.watchlist_id && (
        <div>
          <h3 className="drawer-section-heading">Recommendation</h3>
          <div className="card" style={{ padding: "12px 14px" }}>
            <p className="muted" style={{ margin: 0 }}>
              {(detail.recommended_by?.length ?? 0) > 0 ? (
                <>
                  Recommended by 👤 <strong>{(detail.recommended_by ?? []).join(", ")}</strong>
                </>
              ) : (
                "Saved on Watchlist"
              )}
              {detail.recommended_at ? ` on ${detail.recommended_at.slice(0, 10)}` : ""}
            </p>
            {detail.recommendation_notes && (
              <p className="watch-note-preview" style={{ marginTop: 8 }}>
                {detail.recommendation_notes}
              </p>
            )}
          </div>
        </div>
      )}

      {detail.overview && (
        <div>
          <h3 className="drawer-section-heading">Synopsis</h3>
          <p className="drawer-overview">{detail.overview}</p>
        </div>
      )}

      {(detail.top_cast?.length ?? 0) > 0 && (
        <div>
          <h3 className="drawer-section-heading">Top Cast</h3>
          <div className="header-actions">
            {(detail.top_cast ?? []).map((actor) => (
              <span key={actor} className="badge">
                {actor}
              </span>
            ))}
          </div>
        </div>
      )}

      {(budgetLabel || revenueLabel) && (
        <div className="drawer-financials">
          {budgetLabel && (
            <div className="card">
              <span className="muted">Budget</span>
              <strong>{budgetLabel}</strong>
            </div>
          )}
          {revenueLabel && (
            <div className="card">
              <span className="muted">Box Office</span>
              <strong>{revenueLabel}</strong>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="drawer-section-heading">Watch History ({detail.watch_count})</h3>
        {detail.watches.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Not watched yet — on your Watchlist.
          </p>
        ) : (
          <ul className="drawer-watch-list">
            {detail.watches.map((w, idx) => (
              <li key={w.id} className="drawer-watch-row">
                <div>
                  <div>
                    Watch #{detail.watches.length - idx} · {w.watched_at.slice(0, 10)}
                    <WatchPillsRow
                      watchFormat={w.watch_format}
                      wouldNotRewatch={w.would_not_rewatch}
                      watchedWith={w.watched_with}
                      showTags={false}
                      inlineMargin
                    />
                  </div>
                  {w.notes && (
                    <p className="watch-note-preview" style={{ marginTop: 4 }}>
                      {w.notes}
                    </p>
                  )}
                </div>
                <span className="rating-pill">{formatRating(w.rating)} ★</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
