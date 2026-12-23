import { useEffect, useState } from "react";
import { api, type LibraryVocabulary } from "../api/client";

const EMPTY_VOCAB: LibraryVocabulary = { tags: [], watched_with: [] };

export function useLibraryVocabulary(enabled = true): LibraryVocabulary {
  const [vocab, setVocab] = useState<LibraryVocabulary>(EMPTY_VOCAB);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api
      .getVocabulary()
      .then((data) => {
        if (active) setVocab(data);
      })
      .catch(() => {
        // Non-blocking: freeform entry still works if vocabulary fetch fails
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return vocab;
}
