import { useCallback, useRef, useState } from "react";
import { api, type MovieDetailResponse } from "../api/client";

export function useMovieDetailInspector() {
  const [open, setOpen] = useState(false);
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MovieDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [triggerEl, setTriggerEl] = useState<HTMLElement | null>(null);
  const reqSeqRef = useRef(0);

  const inspectMovie = useCallback(async (movieId: string, sourceEl: HTMLElement | null) => {
    const reqId = ++reqSeqRef.current;
    setTriggerEl(sourceEl);
    setSelectedMovieId(movieId);
    setOpen(true);
    setDetail(null);
    setError(null);
    setLoading(true);
    try {
      const data = await api.getMovieDetail(movieId);
      if (reqId === reqSeqRef.current) {
        setDetail(data);
      }
    } catch (err) {
      if (reqId === reqSeqRef.current) {
        setError(err instanceof Error ? err.message : "Failed to load movie details");
      }
    } finally {
      if (reqId === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const clearSelection = useCallback(() => {
    reqSeqRef.current += 1;
    setSelectedMovieId(null);
    setDetail(null);
    setError(null);
    setLoading(false);
  }, []);

  const closeInspector = useCallback(() => {
    reqSeqRef.current += 1;
    setOpen(false);
    setSelectedMovieId(null);
    setLoading(false);
  }, []);

  const refreshMovie = useCallback(async (movieId: string) => {
    const data = await api.getMovieDetail(movieId, true);
    setDetail(data);
  }, []);

  return {
    open,
    selectedMovieId,
    detail,
    loading,
    error,
    triggerEl,
    inspectMovie,
    refreshMovie,
    clearSelection,
    closeInspector,
  };
}
