import { useCallback, useState } from "react";
import { api } from "../api/client";
import { todayDateInput } from "../constants";
import type { ReturnFocusTarget } from "./useDialogLifecycle";
import type { SelectedWatchMovie } from "../components/LogWatchModal";
import {
  applyDraftToLogWatchPayload,
  sortPillsAlphabetically,
  type WatchEnrichmentDraft,
} from "../components/WatchEnrichmentFields";

export const DEFAULT_NEW_WATCH_ENRICHMENT: WatchEnrichmentDraft = {
  notes: "",
  wouldNotRewatch: false,
  watchFormat: "home",
  watchPlatform: "",
  standoutAspects: [],
  hasExactDate: true,
  isFavorite: false,
  tagsText: "",
  watchedWithText: "",
  recommendedByText: "",
};

export function useLogWatchComposer(
  onSaved: (savedMovieId: string) => Promise<void> | void,
  defaultReturnFocusTo?: ReturnFocusTarget,
) {
  const [selected, setSelected] = useState<SelectedWatchMovie | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [watchDate, setWatchDate] = useState<string>(todayDateInput());
  const [showDetails, setShowDetails] = useState(false);
  const [enrichment, setEnrichment] = useState<WatchEnrichmentDraft>(
    DEFAULT_NEW_WATCH_ENRICHMENT,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null);

  const openForMovie = useCallback((movie: SelectedWatchMovie, sourceEl: HTMLElement | null = null) => {
    setTriggerEl(sourceEl);
    setSelected(movie);
    setRating(0);
    setWatchDate(todayDateInput());
    setShowDetails(false);
    setEnrichment({
      ...DEFAULT_NEW_WATCH_ENRICHMENT,
      recommendedByText: sortPillsAlphabetically(movie.recommended_by).join(", "),
    });
    setError(null);
  }, []);

  const closeAndReset = useCallback(() => {
    setSelected(null);
    setRating(0);
    setShowDetails(false);
    setEnrichment(DEFAULT_NEW_WATCH_ENRICHMENT);
    setError(null);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selected || rating < 0.5 || rating > 5) return;
      setSaving(true);
      setError(null);
      try {
        const payload = applyDraftToLogWatchPayload(
          {
            tmdb_id: selected.tmdb_id,
            rating,
            watched_at: `${watchDate}T12:00:00Z`,
          },
          enrichment,
        );
        const entry = await api.logWatch(payload);
        setSelected(null);
        setRating(0);
        setWatchDate(todayDateInput());
        setShowDetails(false);
        setEnrichment(DEFAULT_NEW_WATCH_ENRICHMENT);
        await onSaved(entry.movie_id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save watch.");
      } finally {
        setSaving(false);
      }
    },
    [selected, rating, watchDate, enrichment, onSaved],
  );

  return {
    openForMovie,
    closeAndReset,
    modalProps: {
      open: selected !== null,
      movie: selected,
      rating,
      watchDate,
      maxDate: todayDateInput(),
      showDetails,
      enrichment,
      saving,
      error,
      returnFocusTo: defaultReturnFocusTo ?? triggerEl,
      onRatingChange: setRating,
      onWatchDateChange: setWatchDate,
      onToggleDetails: () => setShowDetails((prev) => !prev),
      onEnrichmentChange: setEnrichment,
      onSubmit: handleSubmit,
      onClose: closeAndReset,
    },
  };
}
