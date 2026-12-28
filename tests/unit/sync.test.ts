import { DatabaseSync } from 'node:sqlite';
import { sqliteStore } from '@/data/sqliteStore';
import type { LocalStore, Row } from '@/data/store';
import { syncOnce, type Remote } from '@/data/sync';
import { checkId } from '@/domain/ids';
import type { TableName } from '@/domain/types';
import { entry } from './build';

export function nodeStore(): Promise<LocalStore> {
  const db = new DatabaseSync(':memory:');
  return sqliteStore({
    exec: async s => { db.exec(s); }, run: async (s, p) => { db.prepare(s).run(...p); }, all: async (s, p) => db.prepare(s).all(...p) as never,
    transaction: async w => { db.exec('begin'); try { await w(); db.exec('commit'); } catch (e) { db.exec('rollback'); throw e; } },
  });
}
class FakeServer implements Remote {
  rows = new Map<string, { row: Row; at: string }>(); tick = Date.parse('2026-01-01T00:00:00Z'); offline = false; dropReply = false; poison = '';
  private check() { if (this.offline) throw new TypeError('Network request failed'); }
  async push(table: TableName, rows: Row[]) {
    this.check();
    if (rows.some(r => r.id === this.poison)) throw new Error('violates check constraint');
    const ok: string[] = [];
    for (const row of rows) {
      const old = this.rows.get(`${table}/${row.id}`);
      if (old && old.row.updated_at > row.updated_at) continue;
      this.rows.set(`${table}/${row.id}`, { row, at: new Date((this.tick += 60_000)).toISOString() });
      ok.push(row.id);
    }
    if (this.dropReply) { this.dropReply = false; throw new TypeError('Network request failed'); }
    return ok;
  }
  async pull(table: TableName, after: string | null) {
    this.check();
    const r = [...this.rows].filter(([k, v]) => k.startsWith(`${table}/`) && (!after || v.at > after)).sort((a, b) => a[1].at.localeCompare(b[1].at)).slice(0, 2);
    return { rows: r.map(x => x[1].row), cursor: r.at(-1)?.[1].at ?? after };
  }
  async fetch(table: TableName, ids: string[]) { this.check(); return ids.flatMap(i => this.rows.get(`${table}/${i}`)?.row ?? []); }
}
const add = (s: LocalStore, row: Row) => s.put([{ table: 'entries', row, dirty: true }]);
const all = async (s: LocalStore) => (await s.load('u')).map(x => x.row as ReturnType<typeof entry>).sort((a, b) => a.id.localeCompare(b.id));

test('the same habit ticked on two offline phones becomes one entry', async () => {
  const [a, b, server] = [await nodeStore(), await nodeStore(), new FakeServer()];
  const id = checkId('g', '2026-03-02');
  await add(a, entry('2026-03-02', { id, updated_at: '2026-03-02T08:00:00.000Z' }));
  await add(b, entry('2026-03-02', { id, updated_at: '2026-03-02T09:00:00.000Z' }));
  await syncOnce(a, server, 'u'); await syncOnce(b, server, 'u'); await syncOnce(a, server, 'u');
  expect(await all(a)).toHaveLength(1);
  expect(await all(a)).toEqual(await all(b));
});
test('a reply lost half-way is retried without a duplicate', async () => {
  const [a, server] = [await nodeStore(), new FakeServer()];
  await add(a, entry('2026-03-02', { id: 'x' }));
  server.dropReply = true;
  await expect(syncOnce(a, server, 'u')).rejects.toThrow('Network');
  expect((await a.load('u'))[0]!.dirty).toBe(true);
  await syncOnce(a, server, 'u');
  expect(server.rows.size).toBe(1);
  expect((await a.load('u'))[0]!.dirty).toBe(false);
});
test('the newer change wins and the older one is kept as a conflict', async () => {
  const [a, b, server] = [await nodeStore(), await nodeStore(), new FakeServer()];
  await add(a, entry('2026-03-02', { id: 'x', value: 5, updated_at: '2026-03-02T10:00:00.000Z' }));
  await syncOnce(a, server, 'u');
  await add(b, entry('2026-03-02', { id: 'x', value: 3, updated_at: '2026-03-02T09:00:00.000Z' }));
  await syncOnce(b, server, 'u');
  expect((await all(b))[0]!.value).toBe(5);
  expect((await b.conflicts('u')).map(c => (c.row as ReturnType<typeof entry>).value)).toEqual([3]);
  expect((await b.load('u')).every(r => !r.dirty)).toBe(true);
});
test('an edit made while a sync is running stays queued', async () => {
  const [a, server] = [await nodeStore(), new FakeServer()];
  await add(a, entry('2026-03-02', { id: 'x', value: 1, updated_at: '2026-03-02T09:00:00.000Z' }));
  const push = server.push.bind(server);
  server.push = async (t, r) => { const out = await push(t, r); if (t === 'entries') { server.push = push; await add(a, entry('2026-03-02', { id: 'x', value: 2, updated_at: '2026-03-02T09:00:01.000Z' })); } return out; };
  await syncOnce(a, server, 'u');
  expect((await a.load('u'))[0]).toMatchObject({ dirty: true, row: { value: 2 } });
  await syncOnce(a, server, 'u');
  expect((server.rows.get('entries/x')!.row as ReturnType<typeof entry>).value).toBe(2);
});
test('one rejected row does not hold back the others, and is reported', async () => {
  const [a, server] = [await nodeStore(), new FakeServer()];
  for (const id of ['a', 'bad', 'c']) await add(a, entry('2026-03-02', { id }));
  server.poison = 'bad';
  const r = await syncOnce(a, server, 'u');
  expect(r.failed.map(f => f.id)).toEqual(['bad']);
  expect([...server.rows.keys()].sort()).toEqual(['entries/a', 'entries/c']);
  expect((await a.load('u')).filter(x => x.dirty).map(x => x.row.id)).toEqual(['bad']);
});
test('a new phone receives everything, page by page, and deletions travel too', async () => {
  const [a, b, server] = [await nodeStore(), await nodeStore(), new FakeServer()];
  for (let i = 0; i < 7; i++) await add(a, entry(`2026-03-0${i + 1}`, { id: `e${i}` }));
  await syncOnce(a, server, 'u'); await syncOnce(b, server, 'u');
  expect(await all(b)).toHaveLength(7);
  await add(a, entry('2026-03-01', { id: 'e0', deleted_at: '2026-04-01T00:00:00.000Z', updated_at: '2026-04-01T00:00:00.000Z' }));
  await syncOnce(a, server, 'u'); await syncOnce(b, server, 'u');
  expect((await all(b))[0]!.deleted_at).not.toBeNull();
});
test('signing out clears only that person', async () => {
  const a = await nodeStore();
  await add(a, entry('2026-03-02', { id: 'x' })); await add(a, entry('2026-03-02', { id: 'y', user_id: 'v' }));
  await a.clear('u');
  expect(await a.load('u')).toHaveLength(0);
  expect(await a.load('v')).toHaveLength(1);
});
