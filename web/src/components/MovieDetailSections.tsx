import type { MovieDetailResponse } from "../api/client";
import { DrawerWatchHistoryRow, type DrawerFilterTarget } from "./DrawerWatchHistoryRow";

export type { DrawerFilterTarget };

function formatCurrency(amount: number | null | undefined): string | null {
  if (!amount || amount <= 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

type Props = {
  detail: MovieDetailResponse;
  onMutated?: () => Promise<void>;
  onFilterLink?: (link: DrawerFilterTarget) => void;
};

export function MovieDetailSections({ detail, onMutated, onFilterLink }: Props) {
  const budgetLabel = formatCurrency(detail.budget);
  const revenueLabel = formatCurrency(detail.revenue);

  return (
    <>
      {detail.watchlist_id && (
        <div>
          <h3 className="drawer-section-heading">Recommendation</h3>
          <div className="card" style={{ padding: "12px 14px" }}>
            <div className="header-actions">
              {(detail.recommended_by?.length ?? 0) > 0 ? (
                <>
                  <span className="muted">Recommended by</span>
                  {onFilterLink ? (
                    (detail.recommended_by ?? []).map((rec) => (
                      <button
                        key={rec}
                        type="button"
                        className="badge companion-pill tag-pill-btn"
                        aria-label={`Filter watchlist by recommender ${rec}`}
                        onClick={() =>
                          onFilterLink({
                            target: "watchlist",
                            filters: { status: "all", recommended_by: rec },
                          })
                        }
                      >
                        👤 {rec}
                      </button>
                    ))
                  ) : (
                    <strong>{(detail.recommended_by ?? []).join(", ")}</strong>
                  )}
                </>
              ) : (
                <span className="muted">Saved on Watchlist</span>
              )}
              {detail.recommended_at && (
                <span className="muted">on {detail.recommended_at.slice(0, 10)}</span>
              )}
            </div>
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
            {(detail.top_cast ?? []).map((actor) =>
              onFilterLink ? (
                <button
                  key={actor}
                  type="button"
                  className="badge tag-pill-btn"
                  aria-label={`Filter movies by cast ${actor}`}
                  onClick={() => onFilterLink({ target: "movies", filters: { q: actor } })}
                >
                  {actor}
                </button>
              ) : (
                <span key={actor} className="badge">
                  {actor}
                </span>
              ),
            )}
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
              <DrawerWatchHistoryRow
                key={w.id}
                watch={w}
                watchNumber={detail.watches.length - idx}
                detail={detail}
                canMutate={Boolean(onMutated)}
                onMutated={onMutated ?? (async () => {})}
                onFilterLink={onFilterLink}
              />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
