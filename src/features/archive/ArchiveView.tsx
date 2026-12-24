import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildMonthGrid,
  createSnippet,
  formatDateLabel,
  formatMonthHeading,
  formatRelativeDay,
  formatTimeShort,
  getStorageAdapter,
  getTodayDateKey,
  type JournalEntry,
} from '@/core';
import { DeerMark } from '@/components/DeerMark';
import { useTheme } from '@/theme';

interface ArchiveViewProps {
  onOpenEntry: (entry: JournalEntry) => void;
  onCreateForDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ArchiveView({ onOpenEntry, onCreateForDate }: ArchiveViewProps) {
  const { preferences } = useTheme();
  const storage = getStorageAdapter();
  const todayKey = getTodayDateKey();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<JournalEntry | null>(null);

  const now = new Date();
  const [calendarYear, setCalendarYear] = useState(now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(now.getMonth());

  const loadEntries = useCallback(async () => {
    const list = await storage.entries.list({
      search: searchQuery.trim() || undefined,
      dateKey: selectedDateFilter ?? undefined,
    });
    setEntries(list);
  }, [storage, searchQuery, selectedDateFilter]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const [allDateKeys, setAllDateKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    storage.entries.list().then((all) => {
      setAllDateKeys(new Set(all.map((e) => e.dateKey)));
    });
  }, [storage, entries]);

  const calendarCells = useMemo(
    () => buildMonthGrid(calendarYear, calendarMonth),
    [calendarYear, calendarMonth]
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(calendarYear, calendarMonth + delta, 1);
    setCalendarYear(next.getFullYear());
    setCalendarMonth(next.getMonth());
  };

  const isFiltering = Boolean(searchQuery.trim() || selectedDateFilter);
  const isViewingCurrentMonth =
    calendarYear === now.getFullYear() && calendarMonth === now.getMonth();

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await storage.entries.delete(pendingDelete.id);
    setPendingDelete(null);
    await loadEntries();
  };

  return (
    <section className="archive-view" aria-label="Previous entries">
      <div className="section-header">
        <div>
          <h1 className="section-title">Entries</h1>
          <p className="section-subtitle">
            {entries.length}{' '}
            {isFiltering
              ? entries.length === 1
                ? 'matching moment'
                : 'matching moments'
              : entries.length === 1
                ? 'quiet moment'
                : 'quiet moments'}
            {selectedDateFilter ? ` on ${formatDateLabel(selectedDateFilter, 'short')}` : ''}
          </p>
        </div>

        <button
          type="button"
          className={`soft-pill-btn ${showCalendar ? 'is-accent' : ''}`}
          onClick={() => setShowCalendar((v) => !v)}
        >
          <Calendar size={15} />
          <span>Calendar</span>
        </button>
      </div>

      <div className="search-row">
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by words or date (YYYY-MM-DD)…"
            aria-label="Search entries"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              style={{ color: 'var(--text-tertiary)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        {selectedDateFilter && (
          <button
            type="button"
            className="soft-pill-btn"
            onClick={() => setSelectedDateFilter(null)}
          >
            <X size={14} />
            <span>Clear date</span>
          </button>
        )}
      </div>

      {showCalendar && (
        <div className="calendar-card" aria-label="Month calendar">
          <div className="calendar-head">
            <button
              type="button"
              className="date-step-btn"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={16} />
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className="calendar-month-label">
                {formatMonthHeading(calendarYear, calendarMonth)}
              </span>
              {!isViewingCurrentMonth && (
                <button
                  type="button"
                  className="date-relative-tag"
                  onClick={() => {
                    const today = new Date();
                    setCalendarYear(today.getFullYear());
                    setCalendarMonth(today.getMonth());
                  }}
                >
                  Today
                </button>
              )}
            </div>
            <button
              type="button"
              className="date-step-btn"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="calendar-weekdays">
            {WEEKDAYS.map((day) => (
              <span key={day} className="calendar-weekday">
                {day}
              </span>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarCells.map((cell) => {
              const hasEntry = allDateKeys.has(cell.dateKey);
              const isSelected = selectedDateFilter === cell.dateKey;
              const isToday = cell.dateKey === todayKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={[
                    'calendar-day',
                    !cell.inCurrentMonth ? 'is-outside' : '',
                    isToday ? 'is-today' : '',
                    isSelected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => {
                    if (selectedDateFilter === cell.dateKey) {
                      setSelectedDateFilter(null);
                    } else {
                      setSelectedDateFilter(cell.dateKey);
                    }
                  }}
                >
                  <span>{cell.day}</span>
                  {hasEntry && <span className="calendar-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="empty-state">
          <div className="empty-medallion" aria-hidden="true">
            <DeerMark size={26} />
          </div>
          <p className="empty-state-title">
            {isFiltering ? 'No matching entries' : 'Your meadow is quiet'}
          </p>
          <p className="empty-state-text">
            {isFiltering
              ? 'Try another word, clear your filter, or write something new for this day.'
              : 'Every entry you write stays private and local on this device.'}
          </p>
          <button
            type="button"
            className="soft-pill-btn is-accent"
            onClick={() => onCreateForDate(selectedDateFilter ?? todayKey)}
          >
            Write an entry
          </button>
        </div>
      ) : (
        <div className="entries-list">
          {entries.map((entry) => {
            const rel = formatRelativeDay(entry.dateKey);
            const isNamedDay = rel === 'Today' || rel === 'Yesterday' || rel === 'Tomorrow';
            const primaryDate = formatDateLabel(entry.dateKey, preferences.dateFormat);
            return (
              <div key={entry.id} className="entry-card">
                <div className="entry-card-head">
                  <button
                    type="button"
                    className="entry-card-date"
                    onClick={() => onOpenEntry(entry)}
                  >
                    {isNamedDay ? (
                      <>
                        <span>{rel}</span>
                        <span className="entry-card-date-muted">{primaryDate}</span>
                      </>
                    ) : (
                      <span>{primaryDate}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    className="icon-pill-btn"
                    style={{ width: 30, height: 30 }}
                    onClick={() => setPendingDelete(entry)}
                    aria-label={`Delete entry from ${entry.dateKey}`}
                    title="Delete entry"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  {entry.title && <h2 className="entry-card-title">{entry.title}</h2>}
                  <p className="entry-card-snippet">{createSnippet(entry.body)}</p>
                </button>

                <div className="entry-card-footer">
                  <span className="entry-card-meta">
                    {entry.wordCount} {entry.wordCount === 1 ? 'word' : 'words'}
                  </span>
                  <span className="entry-card-meta">{formatTimeShort(entry.updatedAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pendingDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => setPendingDelete(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 id="delete-modal-title" className="modal-title">
              Delete this entry?
            </h2>
            <p className="modal-desc">
              This will permanently remove your entry from{' '}
              <strong>{formatDateLabel(pendingDelete.dateKey, 'long')}</strong> on this device.
              This cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="soft-pill-btn"
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="soft-pill-btn is-danger"
                onClick={() => void handleConfirmDelete()}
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
