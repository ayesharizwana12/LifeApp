import type { TableName, Tables } from '@/domain/types';

export type Row = Tables[TableName];
export interface Stored { table: TableName; row: Row; dirty: boolean }

/** What the app needs from on-device storage. SQLite on phones, IndexedDB on web. */
export interface LocalStore {
  load(userId: string): Promise<Stored[]>;
  /** All or nothing. */
  put(items: Stored[]): Promise<void>;
  /** Clears the "not yet synced" mark, but only if the row has not changed since it was sent. */
  markSynced(items: { table: TableName; id: string; updated_at: string }[]): Promise<void>;
  /** A change that lost to a newer one from another device is kept here instead of being thrown away. */
  keepConflict(table: TableName, row: Row): Promise<void>;
  conflicts(userId: string): Promise<{ table: TableName; row: Row }[]>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string | null): Promise<void>;
  clear(userId: string): Promise<void>;
}
