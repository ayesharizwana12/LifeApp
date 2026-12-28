import type { TableName } from '@/domain/types';
import type { LocalStore, Row, Stored } from './store';

/** The few calls used here exist in both expo-sqlite and Node's SQLite, so tests run the same SQL as phones. */
export interface Driver {
  exec(sql: string): Promise<void>;
  run(sql: string, params: (string | number | null)[]): Promise<void>;
  all<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
  transaction(work: () => Promise<void>): Promise<void>;
}

export async function sqliteStore(db: Driver): Promise<LocalStore> {
  await db.exec(`
    pragma journal_mode = wal;
    create table if not exists records (tbl text not null, id text not null, user_id text not null, updated_at text not null, dirty integer not null, data text not null, primary key (tbl, id));
    create index if not exists records_user on records (user_id, dirty);
    create table if not exists conflicts (n integer primary key autoincrement, tbl text not null, user_id text not null, data text not null);
    create table if not exists meta (key text primary key, value text not null);
  `);
  return {
    async load(userId) {
      const rows = await db.all<{ tbl: TableName; data: string; dirty: number }>('select tbl, data, dirty from records where user_id = ?', [userId]);
      return rows.map(r => ({ table: r.tbl, row: JSON.parse(r.data) as Row, dirty: r.dirty === 1 }));
    },
    async put(items) {
      await db.transaction(async () => {
        for (const { table, row, dirty } of items)
          await db.run('insert into records (tbl, id, user_id, updated_at, dirty, data) values (?,?,?,?,?,?) on conflict (tbl, id) do update set user_id = excluded.user_id, updated_at = excluded.updated_at, dirty = excluded.dirty, data = excluded.data',
            [table, row.id, row.user_id, row.updated_at, dirty ? 1 : 0, JSON.stringify(row)]);
      });
    },
    async markSynced(items) {
      await db.transaction(async () => {
        for (const i of items) await db.run('update records set dirty = 0 where tbl = ? and id = ? and updated_at = ?', [i.table, i.id, i.updated_at]);
      });
    },
    keepConflict: (table, row) => db.run('insert into conflicts (tbl, user_id, data) values (?,?,?)', [table, row.user_id, JSON.stringify(row)]),
    async conflicts(userId) {
      return (await db.all<{ tbl: TableName; data: string }>('select tbl, data from conflicts where user_id = ? order by n', [userId])).map(r => ({ table: r.tbl, row: JSON.parse(r.data) as Row }));
    },
    async getMeta(key) { return (await db.all<{ value: string }>('select value from meta where key = ?', [key]))[0]?.value ?? null; },
    setMeta: (key, value) => (value === null ? db.run('delete from meta where key = ?', [key]) : db.run('insert into meta (key, value) values (?,?) on conflict (key) do update set value = excluded.value', [key, value])),
    async clear(userId) {
      await db.transaction(async () => {
        await db.run('delete from records where user_id = ?', [userId]);
        await db.run('delete from conflicts where user_id = ?', [userId]);
        await db.run('delete from meta where key = ?', [`cursor:${userId}`]);
      });
    },
  };
}
export type { Stored };
