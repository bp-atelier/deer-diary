import { useCallback, useEffect, useRef, useState } from 'react';
import {
  countWords,
  generateId,
  getStorageAdapter,
  type JournalEntry,
} from '@/core';

export type SaveStatus = 'saved' | 'saving' | 'saved-local';

interface UseAutosaveOptions {
  dateKey: string;
  initialEntry?: JournalEntry | null;
  debounceMs?: number;
  onPersisted?: (entry: JournalEntry) => void;
}

interface UseAutosaveResult {
  entryId: string;
  title: string;
  body: string;
  status: SaveStatus;
  lastSavedAt: number | null;
  isDirty: boolean;
  setTitle: (value: string) => void;
  setBody: (value: string) => void;
  flush: () => Promise<void>;
  loadEntry: (entry: JournalEntry | null, nextDateKey: string) => void;
}

export function useAutosaveEntry({
  dateKey,
  initialEntry,
  debounceMs = 300,
  onPersisted,
}: UseAutosaveOptions): UseAutosaveResult {
  const storage = getStorageAdapter();

  const [entryId, setEntryId] = useState<string>(() => initialEntry?.id ?? generateId());
  const [title, setTitleState] = useState<string>(initialEntry?.title ?? '');
  const [body, setBodyState] = useState<string>(initialEntry?.body ?? '');
  const [status, setStatus] = useState<SaveStatus>('saved-local');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    initialEntry?.updatedAt ?? null
  );
  const [isDirty, setIsDirty] = useState(false);

  const timerRef = useRef<number | null>(null);
  const latestRef = useRef({
    id: initialEntry?.id ?? entryId,
    dateKey,
    title: initialEntry?.title ?? '',
    body: initialEntry?.body ?? '',
    createdAt: initialEntry?.createdAt ?? Date.now(),
    existsInDb: Boolean(initialEntry),
    dirty: false,
  });

  const onPersistedRef = useRef(onPersisted);
  onPersistedRef.current = onPersisted;

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const persistNow = useCallback(async () => {
    clearTimer();
    const state = latestRef.current;
    if (!state.dirty) return;

    const hasContent = state.body.trim().length > 0 || state.title.trim().length > 0;
    if (!hasContent && !state.existsInDb) {
      state.dirty = false;
      setIsDirty(false);
      setStatus('saved-local');
      return;
    }

    const now = Date.now();
    const record: JournalEntry = {
      id: state.id,
      dateKey: state.dateKey,
      title: state.title.trim() ? state.title : undefined,
      body: state.body,
      format: 'plain',
      createdAt: state.createdAt,
      updatedAt: now,
      wordCount: countWords(state.body),
    };

    setStatus('saving');
    try {
      const saved = await storage.entries.save(record);
      if (latestRef.current.id === saved.id) {
        // Clear dirty only if nothing newer was typed while saving
        const unchanged =
          latestRef.current.body === saved.body &&
          (latestRef.current.title.trim() || '') === (saved.title ?? '');
        latestRef.current.existsInDb = true;
        if (unchanged) {
          latestRef.current.dirty = false;
          setIsDirty(false);
          setStatus('saved');
        }
        setLastSavedAt(saved.updatedAt);
      }
      onPersistedRef.current?.(saved);
    } catch (err) {
      console.error('[deer-diary] autosave failed:', err);
      setStatus('saved-local');
    }
  }, [storage]);

  const scheduleSave = useCallback(() => {
    clearTimer();
    setStatus('saving');
    timerRef.current = window.setTimeout(() => {
      void persistNow();
    }, debounceMs);
  }, [debounceMs, persistNow]);

  const setTitle = useCallback(
    (next: string) => {
      latestRef.current.title = next;
      latestRef.current.dirty = true;
      setTitleState(next);
      setIsDirty(true);
      scheduleSave();
    },
    [scheduleSave]
  );

  const setBody = useCallback(
    (next: string) => {
      latestRef.current.body = next;
      latestRef.current.dirty = true;
      setBodyState(next);
      setIsDirty(true);
      scheduleSave();
    },
    [scheduleSave]
  );

  const loadEntry = useCallback((entry: JournalEntry | null, nextDateKey: string) => {
    clearTimer();
    const id = entry?.id ?? generateId();
    const createdAt = entry?.createdAt ?? Date.now();
    const nextTitle = entry?.title ?? '';
    const nextBody = entry?.body ?? '';

    latestRef.current = {
      id,
      dateKey: nextDateKey,
      title: nextTitle,
      body: nextBody,
      createdAt,
      existsInDb: Boolean(entry),
      dirty: false,
    };

    setEntryId(id);
    setTitleState(nextTitle);
    setBodyState(nextBody);
    setLastSavedAt(entry?.updatedAt ?? null);
    setIsDirty(false);
    setStatus(entry ? 'saved' : 'saved-local');
  }, []);

  // Flush immediately when leaving the page or tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void persistNow();
      }
    };
    const handlePageHide = () => {
      void persistNow();
    };
    const handleBeforeUnload = () => {
      void persistNow();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void persistNow();
    };
  }, [persistNow]);

  return {
    entryId,
    title,
    body,
    status,
    lastSavedAt,
    isDirty,
    setTitle,
    setBody,
    flush: persistNow,
    loadEntry,
  };
}
