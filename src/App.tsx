import { useCallback, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getTodayDateKey, type JournalEntry } from '@/core';
import { ThemeProvider, useTheme } from '@/theme';
import { DeerMark } from '@/components/DeerMark';
import { FloatingNav, type AppRoute } from '@/components/FloatingNav';
import { EditorView } from '@/features/editor/EditorView';
import type { SaveStatus } from '@/features/editor/useAutosaveEntry';
import { ArchiveView } from '@/features/archive/ArchiveView';
import { SettingsView } from '@/features/settings/SettingsView';
import { UpdatePill } from '@/pwa/UpdatePill';

function SaveStatusPill({ status }: { status: SaveStatus }) {
  const label =
    status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : 'Saved locally';

  return (
    <div className="status-pill" aria-live="polite">
      <span className={`status-dot ${status === 'saving' ? 'is-saving' : ''}`} />
      <span>{label}</span>
    </div>
  );
}

function DiaryShell() {
  const { isDark, setThemeMode } = useTheme();
  const [route, setRoute] = useState<AppRoute>('write');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayDateKey());
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved-local');
  const flushRef = useRef<() => Promise<void>>(async () => {});

  const registerFlush = useCallback((fn: () => Promise<void>) => {
    flushRef.current = fn;
  }, []);

  const handleNavigate = useCallback(
    async (next: AppRoute) => {
      if (route === 'write' && next !== 'write') {
        await flushRef.current();
      }
      setRoute(next);
    },
    [route]
  );

  const handleDateChange = useCallback((dateKey: string, entryId?: string | null) => {
    setSelectedDateKey(dateKey);
    setSelectedEntryId(entryId ?? null);
  }, []);

  const handleOpenEntry = useCallback((entry: JournalEntry) => {
    setSelectedDateKey(entry.dateKey);
    setSelectedEntryId(entry.id);
    setRoute('write');
  }, []);

  const handleCreateForDate = useCallback((dateKey: string) => {
    setSelectedDateKey(dateKey);
    setSelectedEntryId(null);
    setRoute('write');
  }, []);

  return (
    <div className="app-shell">
      <UpdatePill />

      <header className="app-header">
        <button
          type="button"
          className="brand"
          onClick={() => {
            setSelectedDateKey(getTodayDateKey());
            setSelectedEntryId(null);
            void handleNavigate('write');
          }}
        >
          <span className="brand-badge">
            <DeerMark size={19} />
          </span>
          <span>Deer Diary</span>
        </button>

        <div className="header-actions">
          {route === 'write' && <SaveStatusPill status={saveStatus} />}
          <button
            type="button"
            className="icon-pill-btn"
            onClick={() => void setThemeMode(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to Meadow Light theme' : 'Switch to Moonlit Moss theme'}
            title={isDark ? 'Meadow Light' : 'Moonlit Moss'}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <main className="app-main">
        {route === 'write' && (
          <EditorView
            selectedDateKey={selectedDateKey}
            selectedEntryId={selectedEntryId}
            onDateChange={handleDateChange}
            onSaveStatusChange={setSaveStatus}
            onFlushRef={registerFlush}
          />
        )}
        {route === 'entries' && (
          <ArchiveView
            onOpenEntry={handleOpenEntry}
            onCreateForDate={handleCreateForDate}
          />
        )}
        {route === 'settings' && <SettingsView />}
      </main>

      <FloatingNav active={route} onChange={(next) => void handleNavigate(next)} />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <DiaryShell />
    </ThemeProvider>
  );
}

export default App;
