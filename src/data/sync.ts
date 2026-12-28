import { TABLES, type TableName } from '@/domain/types';
import type { LocalStore, Row, Stored } from './store';

/** The server side of sync, small enough to fake in a test. */
export interface Remote {
  /** Returns the ids the server accepted. A missing id means the server already holds a newer version. */
  push(table: TableName, rows: Row[]): Promise<string[]>;
  pull(table: TableName, after: string | null): Promise<{ rows: Row[]; cursor: string | null }>;
  fetch(table: TableName, ids: string[]): Promise<Row[]>;
}
export interface SyncResult { pushed: number; pulled: number; failed: { table: TableName; id: string; message: string }[]; changed: Stored[] }

const time = (r: Row) => Date.parse(r.updated_at);
const chunk = <T>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** One full pass: send what is waiting, then fetch what is new. Safe to interrupt and repeat at any point. */
export async function syncOnce(store: LocalStore, remote: Remote, userId: string): Promise<SyncResult> {
  const result: SyncResult = { pushed: 0, pulled: 0, failed: [], changed: [] };
  const local = new Map((await store.load(userId)).map(s => [`${s.table}/${s.row.id}`, s]));

  const accept = async (table: TableName, incoming: Row[]) => {
    const take: Stored[] = [];
    // Read again: the person may have kept tapping while the network was busy.
    const fresh = new Map((await store.load(userId)).filter(s => s.table === table).map(s => [s.row.id, s]));
    for (const row of incoming) {
      const mine = fresh.get(row.id);
      if (mine?.dirty) {
        if (time(mine.row) >= time(row)) continue;
        await store.keepConflict(table, mine.row);
      } else if (mine && time(mine.row) === time(row)) continue;
      take.push({ table, row, dirty: false });
    }
    if (take.length) await store.put(take);
    result.pulled += take.length;
    result.changed.push(...take);
  };

  for (const table of TABLES) {
    const waiting = [...local.values()].filter(s => s.table === table && s.dirty).map(s => s.row);
    for (const rows of chunk(waiting, 200)) {
      let accepted: string[];
      try { accepted = await remote.push(table, rows); }
      catch (e) {
        if (isOffline(e)) throw e;
        // One bad row must not hold back the rest.
        accepted = [];
        for (const row of rows) {
          try { accepted.push(...(await remote.push(table, [row]))); }
          catch (e2) { if (isOffline(e2)) throw e2; result.failed.push({ table, id: row.id, message: messageOf(e2) }); }
        }
      }
      const ok = new Set(accepted), bad = new Set(result.failed.map(f => f.id));
      await store.markSynced(rows.filter(r => ok.has(r.id)).map(r => ({ table, id: r.id, updated_at: r.updated_at })));
      result.pushed += ok.size;
      const older = rows.filter(r => !ok.has(r.id) && !bad.has(r.id));
      if (older.length) await accept(table, await remote.fetch(table, older.map(r => r.id)));
    }
  }

  const key = `cursor:${userId}`;
  const cursors = JSON.parse((await store.getMeta(key)) ?? '{}') as Partial<Record<TableName, string>>;
  for (const table of TABLES) {
    let after = cursors[table] ?? null;
    for (;;) {
      const page = await remote.pull(table, after);
      if (page.rows.length) await accept(table, page.rows);
      if (!page.cursor || page.cursor === after) break;
      after = page.cursor;
    }
    // Step back a little: a slower write may commit just after a later one was read.
    if (after) cursors[table] = new Date(Date.parse(after) - 10_000).toISOString();
  }
  await store.setMeta(key, JSON.stringify(cursors));
  return result;
}

export const messageOf = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String(e.message) : String(e));
export const isOffline = (e: unknown) => /network|failed to fetch|fetch failed|load failed|timed? ?out|aborted/i.test(messageOf(e));
