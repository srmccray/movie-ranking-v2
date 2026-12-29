import { useEffect, useState } from "react";
import { api, type LibraryVocabulary, type VocabularyKind } from "../../api/client";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { DrawerShell } from "../common/DrawerShell";
import { LoadingSpinner } from "../common/LoadingSpinner";

type Props = {
  open: boolean;
  returnFocusTo?: ReturnFocusTarget;
  onMutated?: () => Promise<void> | void;
  onClose: () => void;
};

export function VocabularyManagerDrawer({
  open,
  returnFocusTo = null,
  onMutated,
  onClose,
}: Props) {
  const [kind, setKind] = useState<VocabularyKind>("person");
  const [search, setSearch] = useState("");
  const [vocab, setVocab] = useState<LibraryVocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyToken, setBusyToken] = useState<string | null>(null);
  const [editingToken, setEditingToken] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirmDeleteToken, setConfirmDeleteToken] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    setStatusMessage(null);
    setEditingToken(null);
    setConfirmDeleteToken(null);
    api
      .getVocabulary(true)
      .then((data) => {
        if (active) setVocab(data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load vocabulary");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const items = kind === "person" ? (vocab?.watched_with ?? []) : (vocab?.tags ?? []);
  const q = search.trim().toLowerCase();
  const filtered = q ? items.filter((item) => item.value.toLowerCase().includes(q)) : items;

  async function handleRename(source: string) {
    const target = draftName.trim();
    if (!target) return;
    setBusyToken(source);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await api.renameVocabulary({ kind, source, target });
      setVocab(res.vocabulary);
      setEditingToken(null);
      setDraftName("");
      setStatusMessage(
        `Updated ${res.total_updated} ${res.total_updated === 1 ? "entry" : "entries"}.`,
      );
      await onMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rename failed");
    } finally {
      setBusyToken(null);
    }
  }

  async function handleDelete(value: string) {
    setBusyToken(value);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await api.deleteVocabulary({ kind, value });
      setVocab(res.vocabulary);
      setConfirmDeleteToken(null);
      setStatusMessage(
        `Removed from ${res.total_updated} ${res.total_updated === 1 ? "entry" : "entries"}.`,
      );
      await onMutated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyToken(null);
    }
  }

  return (
    <DrawerShell
      open={open}
      title="Manage People & Tags"
      closeLabel="Close vocabulary manager"
      closeButtonContent="✕"
      closeButtonClassName="btn log-watch-close"
      backdropClassName="drawer-backdrop-form"
      panelClassName="filter-flyout-panel"
      bodyClassName="filter-flyout-body"
      returnFocusTo={returnFocusTo}
      onClose={onClose}
      footer={
        <div className="filter-flyout-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      }
    >
      <div className="filter-modal-section">
        <div className="theme-segmented" role="group" aria-label="Vocabulary type">
          <button
            type="button"
            className={`btn btn-chip theme-seg-btn ${kind === "person" ? "btn-active" : ""}`}
            aria-pressed={kind === "person"}
            onClick={() => {
              setKind("person");
              setEditingToken(null);
              setConfirmDeleteToken(null);
            }}
          >
            People ({vocab?.watched_with.length ?? 0})
          </button>
          <button
            type="button"
            className={`btn btn-chip theme-seg-btn ${kind === "tag" ? "btn-active" : ""}`}
            aria-pressed={kind === "tag"}
            onClick={() => {
              setKind("tag");
              setEditingToken(null);
              setConfirmDeleteToken(null);
            }}
          >
            Tags ({vocab?.tags.length ?? 0})
          </button>
        </div>
      </div>

      <div className="filter-modal-section">
        <input
          type="search"
          className="input"
          aria-label="Filter people and tags"
          placeholder={`Search ${kind === "person" ? "companions & recommenders" : "tags"}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {statusMessage && (
        <div className="badge" role="status">
          {statusMessage}
        </div>
      )}
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state-card" aria-busy="true">
          <LoadingSpinner size="sm" label="Loading vocabulary..." />
        </div>
      ) : filtered.length === 0 ? (
        <p className="muted">No matching {kind === "person" ? "people" : "tags"} found.</p>
      ) : (
        <div className="filter-modal-section" role="list" aria-label="Vocabulary entries">
          {filtered.map((item) => {
            const isEditing = editingToken === item.value;
            const isConfirming = confirmDeleteToken === item.value;
            const busy = busyToken === item.value;
            return (
              <div
                key={item.value}
                role="listitem"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  padding: "8px 0",
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <span>
                    {kind === "tag" ? `#${item.value}` : `👤 ${item.value}`}{" "}
                    <span className="muted">({item.count})</span>
                  </span>
                  <div className="header-actions">
                    <button
                      type="button"
                      className="btn btn-chip"
                      disabled={busyToken !== null}
                      onClick={() => {
                        setEditingToken(item.value);
                        setDraftName(item.value);
                        setConfirmDeleteToken(null);
                      }}
                    >
                      Rename
                    </button>
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busy}
                          onClick={() => void handleDelete(item.value)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="btn btn-chip"
                          disabled={busy}
                          onClick={() => setConfirmDeleteToken(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-chip"
                        disabled={busyToken !== null}
                        onClick={() => {
                          setConfirmDeleteToken(item.value);
                          setEditingToken(null);
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                {isEditing && (
                  <div className="header-actions">
                    <input
                      type="text"
                      className="input"
                      aria-label={`Rename ${item.value}`}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy || !draftName.trim()}
                      onClick={() => void handleRename(item.value)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-chip"
                      disabled={busy}
                      onClick={() => {
                        setEditingToken(null);
                        setDraftName("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DrawerShell>
  );
}
