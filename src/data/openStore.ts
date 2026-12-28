import * as SQLite from 'expo-sqlite';
import { sqliteStore } from './sqliteStore';
import type { LocalStore } from './store';

let opened: Promise<LocalStore> | null = null;
export function openStore(): Promise<LocalStore> {
  opened ??= (async () => {
    const db = await SQLite.openDatabaseAsync('tracker.db');
    // expo-sqlite runs statements from anywhere on one connection, so transactions wait their turn.
    let queue: Promise<unknown> = Promise.resolve();
    return sqliteStore({
      exec: sql => db.execAsync(sql),
      run: async (sql, params) => { await db.runAsync(sql, params); },
      all: (sql, params) => db.getAllAsync(sql, params),
      transaction: work => { const next = queue.then(() => db.withTransactionAsync(work)); queue = next.catch(() => {}); return next; },
    });
  })();
  return opened;
}
