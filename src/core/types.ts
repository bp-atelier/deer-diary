export type EntryFormat = 'plain';

export interface JournalEntry {
  id: string;                 // UUID v4
  dateKey: string;            // ISO local date "YYYY-MM-DD" (primary grouping key)
  title?: string;             // Optional; omitted in ultra-minimal view if blank
  body: string;               // Plain text / markdown-safe text in v1
  format: EntryFormat;        // Reserved for 'rich' | 'doc' in Deer Diary Plus
  createdAt: number;          // Epoch ms
  updatedAt: number;          // Epoch ms
  wordCount: number;
  // Forward-compatible optional slots (unused in Deer Diary UI):
  mood?: string;
  tags?: string[];
  attachments?: string[];
  pluginData?: Record<string, unknown>;
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemePresetId = 'meadow-light' | 'moonlit-moss';
export type FontScale = 'compact' | 'comfortable' | 'relaxed';
export type DateFormat = 'long' | 'short' | 'iso';

export interface UserPreferences {
  themeMode: ThemeMode;
  lightThemeId: ThemePresetId;
  darkThemeId: ThemePresetId;
  fontScale: FontScale;
  dateFormat: DateFormat;
  showWordCount: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  themeMode: 'system',
  lightThemeId: 'meadow-light',
  darkThemeId: 'moonlit-moss',
  fontScale: 'comfortable',
  dateFormat: 'long',
  showWordCount: true,
};

export interface MetaRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

export interface EntryQueryOptions {
  dateKey?: string;
  fromDateKey?: string;
  toDateKey?: string;
  search?: string;
  limit?: number;
}

export interface ExportSnapshot {
  app: 'deer-diary';
  schemaVersion: number;
  exportedAt: number;
  exportedAtIso: string;
  entryCount: number;
  entries: JournalEntry[];
  preferences?: Partial<UserPreferences>;
}

export type ConflictResolution = 'keep-existing' | 'replace-with-import' | 'keep-both';

export interface ImportConflict {
  existing: JournalEntry;
  incoming: JournalEntry;
  reason: 'same-id' | 'same-date';
}

export interface ImportPlan {
  snapshot: ExportSnapshot;
  toAdd: JournalEntry[];
  identical: JournalEntry[];
  conflicts: ImportConflict[];
}

export interface StorageUsage {
  entryCount: number;
  totalWords: number;
  totalBytesEstimate: number;
  quotaBytes?: number;
  usageBytes?: number;
}

export interface EntriesRepository {
  getById(id: string): Promise<JournalEntry | undefined>;
  getByDate(dateKey: string): Promise<JournalEntry[]>;
  getLatestForDate(dateKey: string): Promise<JournalEntry | undefined>;
  list(options?: EntryQueryOptions): Promise<JournalEntry[]>;
  save(entry: JournalEntry): Promise<JournalEntry>;
  delete(id: string): Promise<void>;
  bulkPut(entries: JournalEntry[]): Promise<void>;
  count(): Promise<number>;
}

export interface PreferencesRepository {
  get(): Promise<UserPreferences>;
  update(patch: Partial<UserPreferences>): Promise<UserPreferences>;
  reset(): Promise<UserPreferences>;
}

export interface MetaRepository {
  getSchemaVersion(): Promise<number>;
  get<T = unknown>(key: string): Promise<T | undefined>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  exportSnapshot(): Promise<ExportSnapshot>;
  importSnapshot(
    snapshot: ExportSnapshot,
    resolutions?: Record<string, ConflictResolution>
  ): Promise<{ added: number; updated: number; skipped: number }>;
  getStorageUsage(): Promise<StorageUsage>;
}

export interface StorageAdapter {
  readonly schemaVersion: number;
  readonly entries: EntriesRepository;
  readonly preferences: PreferencesRepository;
  readonly meta: MetaRepository;
  ready(): Promise<void>;
}

export type EntryEvent =
  | { type: 'entry:saved'; entry: JournalEntry }
  | { type: 'entry:deleted'; id: string; dateKey?: string }
  | { type: 'entries:imported'; added: number; updated: number; skipped: number }
  | { type: 'preferences:changed'; preferences: UserPreferences };
