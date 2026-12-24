import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  countChars,
  countWords,
  formatDateLabel,
  formatRelativeDay,
  formatTimeShort,
  getStorageAdapter,
  getTodayDateKey,
  isValidDateKey,
  shiftDateKey,
  type JournalEntry,
} from '@/core';
import { useTheme } from '@/theme';
import { EntryEditor } from './EntryEditor';
import { useAutosaveEntry, type SaveStatus } from './useAutosaveEntry';

interface EditorViewProps {
  selectedDateKey: string;
  selectedEntryId: string | null;
  onDateChange: (dateKey: string, entryId?: string | null) => void;
  onSaveStatusChange: (status: SaveStatus) => void;
  onFlushRef: (flushFn: () => Promise<void>) => void;
}

export function EditorView({
  selectedDateKey,
  selectedEntryId,
  onDateChange,
  onSaveStatusChange,
  onFlushRef,
}: EditorViewProps) {
  const { preferences } = useTheme();
  const storage = getStorageAdapter();
  const todayKey = getTodayDateKey();

  const [dayEntries, setDayEntries] = useState<JournalEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handlePersisted = useCallback((saved: JournalEntry) => {
    setDayEntries((prev) => {
      if (saved.dateKey !== selectedDateKey) return prev;
      const idx = prev.findIndex((e) => e.id === saved.id);
      if (idx === -1) return [saved, ...prev];
      const next = [...prev];
      next[idx] = saved;
      return next;
    });
  }, [selectedDateKey]);

  const editor = useAutosaveEntry({
    dateKey: selectedDateKey,
    debounceMs: 300,
    onPersisted: handlePersisted,
  });

  useEffect(() => {
    onSaveStatusChange(editor.status);
  }, [editor.status, onSaveStatusChange]);

  useEffect(() => {
    onFlushRef(editor.flush);
  }, [editor.flush, onFlushRef]);

  useEffect(() => {
    let active = true;
    const loadForDate = async () => {
      const list = await storage.entries.getByDate(selectedDateKey);
      if (!active) return;
      setDayEntries(list);
      let target: JournalEntry | null = null;
      if (selectedEntryId) {
        target = list.find((e) => e.id === selectedEntryId) ?? null;
      } else if (list.length > 0) {
        target = list[0];
      }
      editor.loadEntry(target, selectedDateKey);
      setLoaded(true);
    };
    void loadForDate();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDateKey, selectedEntryId, storage]);

  const handleSwitchDate = async (nextDateKey: string) => {
    await editor.flush();
    onDateChange(nextDateKey, null);
  };

  const handleNewEntryForDay = async () => {
    await editor.flush();
    editor.loadEntry(null, selectedDateKey);
  };

  const handleSelectDayEntry = async (entry: JournalEntry) => {
    if (entry.id === editor.entryId) return;
    await editor.flush();
    editor.loadEntry(entry, selectedDateKey);
  };

  const handleConfirmDeleteCurrent = async () => {
    const idToDelete = editor.entryId;
    await storage.entries.delete(idToDelete);
    const remaining = await storage.entries.getByDate(selectedDateKey);
    setDayEntries(remaining);
    editor.loadEntry(remaining[0] ?? null, selectedDateKey);
    setConfirmDelete(false);
  };

  const hasPersistedCurrent = dayEntries.some((e) => e.id === editor.entryId);
  const isNewUnsavedDraft = !hasPersistedCurrent && dayEntries.length >= 1;

  const wordCount = countWords(editor.body);
  const charCount = countChars(editor.body);
  const isToday = selectedDateKey === todayKey;
  const relativeLabel = formatRelativeDay(selectedDateKey);

  return (
    <section className="editor-view" aria-label="Diary editor">
      <div className="date-toolbar">
        <div className="date-stepper" role="group" aria-label="Date navigation">
          <button
            type="button"
            className="date-step-btn"
            onClick={() => void handleSwitchDate(shiftDateKey(selectedDateKey, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="date-current-wrap">
            <span className="date-current-btn" title="Pick any date">
              <span>{formatDateLabel(selectedDateKey, preferences.dateFormat)}</span>
              {isToday && <span className="date-relative-tag">Today</span>}
              {!isToday && relativeLabel === 'Yesterday' && (
                <span className="date-relative-tag">Yesterday</span>
              )}
            </span>
            <input
              type="date"
              className="date-native-overlay"
              value={selectedDateKey}
              aria-label="Jump to date"
              onChange={(e) => {
                const next = e.target.value;
                if (isValidDateKey(next)) {
                  void handleSwitchDate(next);
                }
              }}
            />
          </div>

          <button
            type="button"
            className="date-step-btn"
            onClick={() => void handleSwitchDate(shiftDateKey(selectedDateKey, 1))}
            aria-label="Next day"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="date-toolbar-right">
          {!isToday && (
            <button
              type="button"
              className="soft-pill-btn"
              onClick={() => void handleSwitchDate(todayKey)}
            >
              Today
            </button>
          )}
          <button
            type="button"
            className="soft-pill-btn"
            onClick={() => void handleNewEntryForDay()}
            title="Start a fresh entry for this day"
          >
            <Plus size={15} />
            <span>New entry</span>
          </button>
        </div>
      </div>

      {(dayEntries.length > 1 || isNewUnsavedDraft) && (
        <div className="day-entries-strip" aria-label="Entries on this date">
          {isNewUnsavedDraft && (
            <button
              type="button"
              className="entry-chip is-active"
              aria-current="true"
            >
              New entry
            </button>
          )}
          {dayEntries.map((item, idx) => {
            const label =
              item.title?.trim() ||
              item.body.trim().slice(0, 26) ||
              `Entry ${dayEntries.length - idx}`;
            const isActive = item.id === editor.entryId;
            return (
              <button
                key={item.id}
                type="button"
                className={`entry-chip ${isActive ? 'is-active' : ''}`}
                onClick={() => void handleSelectDayEntry(item)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      <article className="canvas-card">
        <input
          type="text"
          className="canvas-title-input"
          value={editor.title}
          onChange={(e) => editor.setTitle(e.target.value)}
          placeholder="Optional title…"
          aria-label="Entry title"
        />

        <EntryEditor
          value={editor.body}
          format="plain"
          onChange={editor.setBody}
          autoFocus={loaded}
          placeholder={
            isToday
              ? 'How did today feel? A sentence or two is plenty…'
              : 'Write a quiet note for this day…'
          }
        />

        <footer className="canvas-footer">
          <div className="canvas-footer-left">
            {preferences.showWordCount && (
              <>
                <span className="canvas-meta-item">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
                <span className="canvas-meta-item" aria-hidden="true">
                  ·
                </span>
                <span className="canvas-meta-item">
                  {charCount} {charCount === 1 ? 'char' : 'chars'}
                </span>
              </>
            )}
          </div>
          <div className="canvas-footer-right">
            {editor.lastSavedAt ? (
              <span>Saved locally · {formatTimeShort(editor.lastSavedAt)}</span>
            ) : (
              <span>Stored locally on this device</span>
            )}
            {hasPersistedCurrent && (
              <button
                type="button"
                className="footer-delete-btn"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete this entry"
                title="Delete this entry"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            )}
          </div>
        </footer>
      </article>

      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editor-delete-title"
          onClick={() => setConfirmDelete(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="editor-delete-title" className="modal-title">
              Delete this entry?
            </h2>
            <p className="modal-desc">
              This will permanently remove this entry from{' '}
              <strong>{formatDateLabel(selectedDateKey, 'long')}</strong> on this device. This
              cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="soft-pill-btn"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="soft-pill-btn is-danger"
                onClick={() => void handleConfirmDeleteCurrent()}
              >
                Delete entry
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
