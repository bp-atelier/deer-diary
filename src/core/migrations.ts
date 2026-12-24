import type { IDBPDatabase, IDBPTransaction, StoreNames } from 'idb';
import type { JournalEntry, MetaRecord } from './types';

export const DB_NAME = 'deer-diary-db';
export const CURRENT_SCHEMA_VERSION = 1;

export interface DeerDiarySchema {
  entries: {
    key: string;
    value: JournalEntry;
    indexes: {
      'by-date': string;
      'by-updated': number;
    };
  };
  preferences: {
    key: string;
    value: {
      key: string;
      value: unknown;
      updatedAt: number;
    };
  };
  meta: {
    key: string;
    value: MetaRecord;
  };
}

export interface Migration {
  version: number;
  name: string;
  run: (
    db: IDBPDatabase<DeerDiarySchema>,
    tx: IDBPTransaction<DeerDiarySchema, StoreNames<DeerDiarySchema>[], 'versionchange'>
  ) => void;
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial-schema',
    run: (db) => {
      if (!db.objectStoreNames.contains('entries')) {
        const entryStore = db.createObjectStore('entries', { keyPath: 'id' });
        entryStore.createIndex('by-date', 'dateKey');
        entryStore.createIndex('by-updated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('preferences')) {
        db.createObjectStore('preferences', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    },
  },
];

export function runMigrations(
  db: IDBPDatabase<DeerDiarySchema>,
  oldVersion: number,
  newVersion: number | null,
  tx: IDBPTransaction<DeerDiarySchema, StoreNames<DeerDiarySchema>[], 'versionchange'>
): void {
  const target = newVersion ?? CURRENT_SCHEMA_VERSION;
  const pending = MIGRATIONS.filter((m) => m.version > oldVersion && m.version <= target).sort(
    (a, b) => a.version - b.version
  );

  for (const migration of pending) {
    migration.run(db, tx);
  }
}
