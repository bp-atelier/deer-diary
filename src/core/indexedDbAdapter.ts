import { openDB, type IDBPDatabase } from 'idb';
import {
  DEFAULT_PREFERENCES,
  type ConflictResolution,
  type EntryQueryOptions,
  type ExportSnapshot,
  type JournalEntry,
  type StorageAdapter,
  type StorageUsage,
  type UserPreferences,
} from './types';
import {
  CURRENT_SCHEMA_VERSION,
  DB_NAME,
  runMigrations,
  type DeerDiarySchema,
} from './migrations';
import { countWords, generateId } from './text';
import { diaryEvents } from './events';

const PREFERENCES_KEY = 'user-preferences';
const SCHEMA_META_KEY = 'schema-version';

function normalizeEntry(entry: JournalEntry): JournalEntry {
  return {
    ...entry,
    format: 'plain',
    title: entry.title?.trim() ? entry.title : undefined,
    wordCount: countWords(entry.body),
  };
}

function matchesSearch(entry: JournalEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (entry.dateKey.toLowerCase().includes(q)) return true;
  if (entry.title && entry.title.toLowerCase().includes(q)) return true;
  if (entry.body.toLowerCase().includes(q)) return true;
  return false;
}

export class IndexedDbStorageAdapter implements StorageAdapter {
  readonly schemaVersion = CURRENT_SCHEMA_VERSION;
  private dbPromise: Promise<IDBPDatabase<DeerDiarySchema>> | null = null;

  private getDb(): Promise<IDBPDatabase<DeerDiarySchema>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<DeerDiarySchema>(DB_NAME, CURRENT_SCHEMA_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          runMigrations(db, oldVersion, newVersion, transaction);
        },
      }).then(async (db) => {
        const existingVersion = await db.get('meta', SCHEMA_META_KEY);
        if (!existingVersion || existingVersion.value !== CURRENT_SCHEMA_VERSION) {
          await db.put('meta', {
            key: SCHEMA_META_KEY,
            value: CURRENT_SCHEMA_VERSION,
            updatedAt: Date.now(),
          });
        }
        return db;
      });
    }
    return this.dbPromise;
  }

  async ready(): Promise<void> {
    await this.getDb();
  }

  readonly entries = {
    getById: async (id: string): Promise<JournalEntry | undefined> => {
      const db = await this.getDb();
      return db.get('entries', id);
    },

    getByDate: async (dateKey: string): Promise<JournalEntry[]> => {
      const db = await this.getDb();
      const items = await db.getAllFromIndex('entries', 'by-date', dateKey);
      return items.sort((a, b) => b.updatedAt - a.updatedAt);
    },

    getLatestForDate: async (dateKey: string): Promise<JournalEntry | undefined> => {
      const items = await this.entries.getByDate(dateKey);
      return items[0];
    },

    list: async (options: EntryQueryOptions = {}): Promise<JournalEntry[]> => {
      const db = await this.getDb();
      let items: JournalEntry[];

      if (options.dateKey) {
        items = await db.getAllFromIndex('entries', 'by-date', options.dateKey);
      } else {
        items = await db.getAll('entries');
      }

      if (options.fromDateKey) {
        items = items.filter((e) => e.dateKey >= options.fromDateKey!);
      }
      if (options.toDateKey) {
        items = items.filter((e) => e.dateKey <= options.toDateKey!);
      }
      if (options.search) {
        items = items.filter((e) => matchesSearch(e, options.search!));
      }

      items.sort((a, b) => {
        if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
        return b.updatedAt - a.updatedAt;
      });

      if (options.limit && options.limit > 0) {
        items = items.slice(0, options.limit);
      }

      return items;
    },

    save: async (raw: JournalEntry): Promise<JournalEntry> => {
      const db = await this.getDb();
      const normalized = normalizeEntry(raw);
      await db.put('entries', normalized);
      diaryEvents.emit({ type: 'entry:saved', entry: normalized });
      return normalized;
    },

    delete: async (id: string): Promise<void> => {
      const db = await this.getDb();
      const existing = await db.get('entries', id);
      await db.delete('entries', id);
      diaryEvents.emit({ type: 'entry:deleted', id, dateKey: existing?.dateKey });
    },

    bulkPut: async (rawEntries: JournalEntry[]): Promise<void> => {
      if (rawEntries.length === 0) return;
      const db = await this.getDb();
      const tx = db.transaction('entries', 'readwrite');
      for (const raw of rawEntries) {
        await tx.store.put(normalizeEntry(raw));
      }
      await tx.done;
    },

    count: async (): Promise<number> => {
      const db = await this.getDb();
      return db.count('entries');
    },
  };

  readonly preferences = {
    get: async (): Promise<UserPreferences> => {
      const db = await this.getDb();
      const record = await db.get('preferences', PREFERENCES_KEY);
      if (!record || typeof record.value !== 'object' || record.value === null) {
        return { ...DEFAULT_PREFERENCES };
      }
      return {
        ...DEFAULT_PREFERENCES,
        ...(record.value as Partial<UserPreferences>),
      };
    },

    update: async (patch: Partial<UserPreferences>): Promise<UserPreferences> => {
      const db = await this.getDb();
      const current = await this.preferences.get();
      const next: UserPreferences = { ...current, ...patch };
      await db.put('preferences', {
        key: PREFERENCES_KEY,
        value: next,
        updatedAt: Date.now(),
      });
      diaryEvents.emit({ type: 'preferences:changed', preferences: next });
      return next;
    },

    reset: async (): Promise<UserPreferences> => {
      const db = await this.getDb();
      const next: UserPreferences = { ...DEFAULT_PREFERENCES };
      await db.put('preferences', {
        key: PREFERENCES_KEY,
        value: next,
        updatedAt: Date.now(),
      });
      diaryEvents.emit({ type: 'preferences:changed', preferences: next });
      return next;
    },
  };

  readonly meta = {
    getSchemaVersion: async (): Promise<number> => {
      const db = await this.getDb();
      const record = await db.get('meta', SCHEMA_META_KEY);
      return typeof record?.value === 'number' ? record.value : CURRENT_SCHEMA_VERSION;
    },

    get: async <T = unknown>(key: string): Promise<T | undefined> => {
      const db = await this.getDb();
      const record = await db.get('meta', key);
      return record?.value as T | undefined;
    },

    set: async <T = unknown>(key: string, value: T): Promise<void> => {
      const db = await this.getDb();
      await db.put('meta', {
        key,
        value,
        updatedAt: Date.now(),
      });
    },

    exportSnapshot: async (): Promise<ExportSnapshot> => {
      const [entries, preferences] = await Promise.all([
        this.entries.list(),
        this.preferences.get(),
      ]);
      const now = Date.now();
      return {
        app: 'deer-diary',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        exportedAt: now,
        exportedAtIso: new Date(now).toISOString(),
        entryCount: entries.length,
        entries,
        preferences,
      };
    },

    importSnapshot: async (
      snapshot: ExportSnapshot,
      resolutions: Record<string, ConflictResolution> = {}
    ): Promise<{ added: number; updated: number; skipped: number }> => {
      const existingList = await this.entries.list();
      const existingById = new Map(existingList.map((e) => [e.id, e]));
      const toWrite: JournalEntry[] = [];
      let added = 0;
      let updated = 0;
      let skipped = 0;

      for (const incoming of snapshot.entries) {
        const sameId = existingById.get(incoming.id);
        if (!sameId) {
          toWrite.push(normalizeEntry(incoming));
          added += 1;
          continue;
        }

        const isIdentical =
          sameId.dateKey === incoming.dateKey &&
          (sameId.title ?? '') === (incoming.title ?? '') &&
          sameId.body === incoming.body;

        if (isIdentical) {
          skipped += 1;
          continue;
        }

        const resolution = resolutions[incoming.id] ?? 'keep-existing';
        if (resolution === 'replace-with-import') {
          toWrite.push(normalizeEntry(incoming));
          updated += 1;
        } else if (resolution === 'keep-both') {
          toWrite.push(
            normalizeEntry({
              ...incoming,
              id: generateId(),
              createdAt: incoming.createdAt || Date.now(),
              updatedAt: Date.now(),
            })
          );
          added += 1;
        } else {
          skipped += 1;
        }
      }

      if (toWrite.length > 0) {
        await this.entries.bulkPut(toWrite);
      }

      diaryEvents.emit({ type: 'entries:imported', added, updated, skipped });
      return { added, updated, skipped };
    },

    getStorageUsage: async (): Promise<StorageUsage> => {
      const entries = await this.entries.list();
      const totalWords = entries.reduce((sum, e) => sum + e.wordCount, 0);
      const serialized = JSON.stringify(entries);
      const totalBytesEstimate = new TextEncoder().encode(serialized).length;

      let quotaBytes: number | undefined;
      let usageBytes: number | undefined;

      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        try {
          const estimate = await navigator.storage.estimate();
          quotaBytes = estimate.quota;
          usageBytes = estimate.usage;
        } catch {
          // Ignore estimate errors in restricted contexts
        }
      }

      return {
        entryCount: entries.length,
        totalWords,
        totalBytesEstimate,
        quotaBytes,
        usageBytes,
      };
    },
  };
}

let singletonAdapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (!singletonAdapter) {
    singletonAdapter = new IndexedDbStorageAdapter();
  }
  return singletonAdapter;
}
