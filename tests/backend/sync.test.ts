import { createClient } from '@supabase/supabase-js';
import { DatabaseSync } from 'node:sqlite';
import { sqliteStore } from '@/data/sqliteStore';
import { supabaseRemote } from '@/data/remote';
import { syncOnce } from '@/data/sync';
import type { LocalStore, Row, Stored } from '@/data/store';
import { categorySeeds } from '@/domain/defaults';
import { checkId, prayerId, preferencesId, revisionId } from '@/domain/ids';
import type { TableName } from '@/domain/types';
import { client, ok, person, randomUUID, type Person } from './helpers';

const device = (): Promise<LocalStore> => {
  const db = new DatabaseSync(':memory:');
  return sqliteStore({ exec: async s => { db.exec(s); }, run: async (s, p) => { db.prepare(s).run(...p); }, all: async (s, p) => db.prepare(s).all(...p) as never,
    transaction: async w => { db.exec('begin'); await w(); db.exec('commit'); } });
};
const put = (s: LocalStore, table: TableName, row: Record<string, unknown>, at: string) => s.put([{ table, dirty: true, row: { deleted_at: null, ...row, updated_at: at } as unknown as Row } as Stored]);
const T = (m: number) => new Date(Date.UTC(2026, 2, 2, 8, m)).toISOString();

let who: Person, phone: LocalStore, tablet: LocalStore;
const goal = randomUUID(), cat = randomUUID();
beforeAll(async () => { who = await person('Amina'); [phone, tablet] = [await device(), await device()]; });

test('every table the app writes is accepted by the real database and comes back identical', async () => {
  const u = { user_id: who.id };
  const c = categorySeeds[3]!;
  await put(phone, 'preferences', { ...u, id: preferencesId(who.id), data: { promise: 'Keep going' } }, T(0));
  await put(phone, 'categories', { ...u, id: cat, name: c.name, icon: c.icon, color: c.color, template: c.template, is_sensitive: true, sort: 0, archived_at: null }, T(1));
  const routine = randomUUID();
  await put(phone, 'routines', { ...u, id: routine, name: 'Morning', time_of_day: 'morning', sort: 0 }, T(2));
  // The child is saved before its parent on purpose.
  await put(phone, 'goals', { ...u, id: randomUUID(), title: 'Weekly transfer', why: null, category_id: cat, parent_id: goal, routine_id: routine, kind: 'habit', horizon: 'none', tracking: 'check', time_of_day: 'morning', is_priority: false, sort: 0, achieved_on: null, archived_at: null }, T(3));
  await put(phone, 'goals', { ...u, id: goal, title: 'Save', why: 'A calm year', category_id: cat, parent_id: null, routine_id: null, kind: 'outcome', horizon: 'year', tracking: 'amount', time_of_day: 'anytime', is_priority: true, sort: 1, achieved_on: null, archived_at: null }, T(4));
  await put(phone, 'goal_revisions', { ...u, id: revisionId(goal, '2026-03-02'), goal_id: goal, effective_from: '2026-03-02', recurrence: { type: 'none' }, target: 13780, start_value: 0, unit: 'CAD' }, T(5));
  await put(phone, 'entries', { ...u, id: randomUUID(), goal_id: goal, local_date: '2026-03-02', status: 'done', value: 265.5, note: 'first', occurred_at: T(6), timezone: 'America/Toronto' }, T(6));
  await put(phone, 'prayer_logs', { ...u, id: prayerId(who.id, '2026-03-02', 'fajr'), local_date: '2026-03-02', prayer: 'fajr', status: 'completed' }, T(7));
  await put(phone, 'quran_sessions', { ...u, id: randomUUID(), local_date: '2026-03-02', pathway: 'steady', minutes: 5, surah: 1, from_ayah: 1, to_ayah: 7, steps: ['read', 'meaning', 'check', 'reflect'], done_steps: ['read'], answers: { a: 'b' }, reflection: null, completed_at: null }, T(8));
  const remote = supabaseRemote(who.db);
  expect(await syncOnce(phone, remote, who.id)).toMatchObject({ pushed: 9, failed: [] });
  expect(await syncOnce(tablet, remote, who.id)).toMatchObject({ pulled: 9, failed: [] });
  const dump = async (s: LocalStore) => (await s.load(who.id)).map(r => {
    const row = r.row as unknown as Record<string, unknown>;
    if (typeof row.occurred_at === 'string') row.occurred_at = new Date(row.occurred_at).toISOString();
    return [r.table, Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)))] as const;
  }).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  expect(await dump(tablet)).toEqual(await dump(phone));
});

test('one habit ticked on two offline devices is stored once', async () => {
  const id = checkId(goal, '2026-03-03');
  const tick = { id, user_id: who.id, goal_id: goal, local_date: '2026-03-03', status: 'done', value: 1, note: null, timezone: null };
  await put(phone, 'entries', { ...tick, occurred_at: T(20) }, T(20));
  await put(tablet, 'entries', { ...tick, occurred_at: T(21) }, T(21));
  await syncOnce(tablet, supabaseRemote(who.db), who.id);
  const late = await syncOnce(phone, supabaseRemote(who.db), who.id);
  expect(late.failed).toEqual([]);
  expect(await ok(who.db.from('entries').select('id').eq('local_date', '2026-03-03'))).toHaveLength(1);
  expect(await phone.conflicts(who.id)).toHaveLength(1);
});

test('without a connection nothing is lost', async () => {
  const dead = createClient('http://127.0.0.1:9', 'x', { auth: { persistSession: false }, db: { retry: false } as never });
  await put(phone, 'entries', { id: randomUUID(), user_id: who.id, goal_id: goal, local_date: '2026-03-04', status: 'done', value: 10, note: null, occurred_at: T(30), timezone: null }, T(30));
  await expect(syncOnce(phone, supabaseRemote(dead), who.id)).rejects.toBeTruthy();
  expect((await phone.load(who.id)).filter(r => r.dirty)).toHaveLength(1);
  expect(await syncOnce(phone, supabaseRemote(who.db), who.id)).toMatchObject({ pushed: 1 });
});

test('an expired or missing session cannot write', async () => {
  const s = await device();
  await put(s, 'categories', { id: randomUUID(), user_id: who.id, name: 'x', icon: 'leaf', color: 'moss', template: null, is_sensitive: false, sort: 0, archived_at: null }, T(40));
  expect((await syncOnce(s, supabaseRemote(client()), who.id).catch(e => ({ failed: [e] }))).failed).toHaveLength(1);
});
