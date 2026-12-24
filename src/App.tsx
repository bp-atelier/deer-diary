import { useCallback, useEffect, useRef, useState } from 'react';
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

const VALID_ROUTES = new Set<AppRoute>(['write', 'entries', 'settings']);

function getRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'write';
  const hash = window.location.hash.replace(/^#/, '') as AppRoute;
  return VALID_ROUTES.has(hash) ? hash : 'write';
}

function DiaryShell() {
  const { isDark, setThemeMode } = useTheme();
  const [route, setRoute] = useState<AppRoute>(getRouteFromLocation);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => getTodayDateKey());
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved-local');
  const flushRef = useRef<() => Promise<void>>(async () => {});
  const routeRef = useRef<AppRoute>(route);
  routeRef.current = route;

  const registerFlush = useCallback((fn: () => Promise<void>) => {
    flushRef.current = fn;
  }, []);

  // Ensure initial history state matches the starting route so Back works cleanly
  useEffect(() => {
    const initial = getRouteFromLocation();
    window.history.replaceState({ route: initial }, '', `${window.location.pathname}${window.location.search}#${initial}`);
  }, []);

  // Handle Android / browser Back & Forward navigation between tabs
  useEffect(() => {
    const onPopState = () => {
      const next = getRouteFromLocation();
      if (next === routeRef.current) return;
      if (routeRef.current === 'write' && next !== 'write') {
        void flushRef.current().finally(() => setRoute(next));
      } else {
        setRoute(next);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback(
    async (next: AppRoute) => {
      if (next === route) return;
      if (route === 'write' && next !== 'write') {
        await flushRef.current();
      }
      window.history.pushState({ route: next }, '', `${window.location.pathname}${window.location.search}#${next}`);
      setRoute(next);
    },
    [route]
  );

  const handleDateChange = useCallback((dateKey: string, entryId?: string | null) => {
    setSelectedDateKey(dateKey);
    setSelectedEntryId(entryId ?? null);
  }, []);

  const handleOpenEntry = useCallback(
    (entry: JournalEntry) => {
      setSelectedDateKey(entry.dateKey);
      setSelectedEntryId(entry.id);
      void handleNavigate('write');
    },
    [handleNavigate]
  );

  const handleCreateForDate = useCallback(
    (dateKey: string) => {
      setSelectedDateKey(dateKey);
      setSelectedEntryId(null);
      void handleNavigate('write');
    },
    [handleNavigate]
  );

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
