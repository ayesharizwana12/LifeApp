import { create } from 'zustand';
import { mergePreferences } from '@/domain/defaults';
import { preferencesId, prayerId } from '@/domain/ids';
import { TABLES, type Preferences, type PreferencesRow, type PrayerLog, type TableName, type Tables } from '@/domain/types';
import { openStore } from './openStore';
import type { LocalStore, Stored } from './store';

export const GUEST = '00000000-0000-4000-8000-000000000000';
type Rows = { [T in TableName]: Record<string, Tables[T]> };
const none = (): Rows => Object.fromEntries(TABLES.map(t => [t, {}])) as unknown as Rows;

export type SyncState = 'off' | 'waiting' | 'syncing' | 'synced' | 'offline' | 'failed' | 'sign_in_needed';
interface State {
  mode: 'loading' | 'signed_out' | 'guest' | 'account';
  userId: string | null;
  rows: Rows;
  waiting: number;
  sync: SyncState;
  syncMessage: string | null;
  storageError: string | null;
}
export const useRecords = create<State>(() => ({ mode: 'loading', userId: null, rows: none(), waiting: 0, sync: 'off', syncMessage: null, storageError: null }));

export type Change = { [T in TableName]: { table: T; row: Omit<Tables[T], 'user_id' | 'updated_at' | 'deleted_at'> & { deleted_at?: string | null } } }[TableName];

let store: LocalStore | null = null;
const dirty = new Set<string>();
let onWrite = () => {};
/** Called after each local change so a sync can be scheduled. */
export const setOnWrite = (fn: () => void) => { onWrite = fn; };
export async function getStore() { return (store ??= await openStore()); }

function merge(items: Stored[], replace = false) {
  useRecords.setState(s => {
    const rows = replace ? none() : { ...s.rows };
    const touched = new Set<TableName>();
    for (const { table, row, dirty: d } of items) {
      if (!touched.has(table)) { (rows as Record<string, unknown>)[table] = { ...rows[table] }; touched.add(table); }
      (rows[table] as Record<string, unknown>)[row.id] = row;
      if (d) dirty.add(`${table}/${row.id}`); else dirty.delete(`${table}/${row.id}`);
    }
    return { rows, waiting: dirty.size };
  });
}

/** Loads one person's records. Everything on screen reads from memory, so the app never waits for the network. */
export async function activate(userId: string, mode: 'guest' | 'account') {
  const s = await getStore();
  dirty.clear();
  const items = await s.load(userId);
  merge(items, true);
  await s.setMeta('active', JSON.stringify({ userId, mode }));
  useRecords.setState({ mode, userId, sync: mode === 'guest' ? 'off' : 'waiting', syncMessage: null });
}
export async function lastActive(): Promise<{ userId: string; mode: 'guest' | 'account' } | null> {
  const v = await (await getStore()).getMeta('active');
  return v ? (JSON.parse(v) as { userId: string; mode: 'guest' | 'account' }) : null;
}
export async function deactivate(options: { erase: boolean }) {
  const s = await getStore();
  const { userId } = useRecords.getState();
  if (userId && options.erase) await s.clear(userId);
  await s.setMeta('active', null);
  dirty.clear();
  useRecords.setState({ mode: 'signed_out', userId: null, rows: none(), waiting: 0, sync: 'off', syncMessage: null });
}
export async function refreshFromStore() {
  const { userId } = useRecords.getState();
  if (!userId) return;
  // A tap during the read would be missing from it, so read again until nothing moved underneath.
  for (;;) {
    const seen = writes;
    await saving;
    const items = await (await getStore()).load(userId);
    if (useRecords.getState().userId !== userId) return;
    if (seen !== writes) continue;
    dirty.clear();
    merge(items, true);
    return;
  }
}
let writes = 0;
let saving: Promise<void> = Promise.resolve();

let last = 0;
/** Strictly increasing, so two quick taps can never tie. */
function stamp(previous?: string): string {
  last = Math.max(Date.now(), last + 1, previous ? Date.parse(previous) + 1 : 0);
  return new Date(last).toISOString();
}

/** Applies changes to the screen at once, saves them, and returns a function that undoes them. */
export function write(changes: Change[]): () => void {
  const { userId, rows } = useRecords.getState();
  if (!userId) throw new Error('No one is signed in');
  const before = changes.map(c => ({ table: c.table, id: c.row.id, row: rows[c.table][c.row.id] as Tables[TableName] | undefined }));
  const items = changes.map(c => ({
    table: c.table, dirty: true,
    row: { deleted_at: null, ...c.row, user_id: userId, updated_at: stamp((rows[c.table][c.row.id] as Tables[TableName] | undefined)?.updated_at) },
  })) as Stored[];
  save(items);
  return () => {
    const now = useRecords.getState();
    if (now.userId !== userId) return;
    save(before.map((b, i) => {
      const current = now.rows[b.table][b.id] as Tables[TableName];
      const updated_at = stamp(current.updated_at);
      return { table: b.table, dirty: true, row: b.row ? { ...b.row, updated_at } : { ...items[i]!.row, deleted_at: updated_at, updated_at } } as Stored;
    }));
  };
}
function save(items: Stored[]) {
  merge(items);
  writes++;
  saving = saving.then(getStore).then(s => s.put(items)).then(() => { if (useRecords.getState().storageError) useRecords.setState({ storageError: null }); onWrite(); })
    .catch((e: unknown) => useRecords.setState({ storageError: `Your last change could not be saved on this device. ${e instanceof Error ? e.message : ''}`.trim() }));
}
export const remove = <T extends TableName>(table: T, rows: Tables[T][]) => write(rows.map(row => ({ table, row: { ...row, deleted_at: new Date().toISOString() } }) as unknown as Change));

/** Moves what was tracked on this device before signing up into the new account. */
export async function adoptGuest(userId: string): Promise<number> {
  const s = await getStore();
  const guest = await s.load(GUEST);
  if (!guest.length) return 0;
  const moved = guest.map(({ table, row }) => {
    const id = table === 'preferences' ? preferencesId(userId) : table === 'prayer_logs' ? prayerId(userId, (row as PrayerLog).local_date, (row as PrayerLog).prayer) : row.id;
    return { table, dirty: true, row: { ...row, id, user_id: userId } } as Stored;
  });
  // Rows are keyed by id, so records whose id is kept change owner in place. The rest of the guest copy is then removed.
  await s.put(moved);
  await s.clear(GUEST);
  return moved.length;
}

const live = <R extends { deleted_at: string | null }>(r: Record<string, R>) => Object.values(r).filter(x => !x.deleted_at);
const cache = new WeakMap<object, unknown[]>();
/** Rows of one table that are not deleted. The same input gives the same array, so screens do not redraw needlessly. */
export function rowsOf<T extends TableName>(rows: Rows, table: T): Tables[T][] {
  const key = rows[table];
  let v = cache.get(key) as Tables[T][] | undefined;
  if (!v) { v = live(key as Record<string, Tables[T]>); cache.set(key, v); }
  return v;
}
export const useTable = <T extends TableName>(table: T): Tables[T][] => useRecords(s => rowsOf(s.rows, table));

const prefCache = new WeakMap<object, Preferences>();
const fallback = mergePreferences(undefined);
export function preferencesOf(rows: Rows): Preferences {
  const row = Object.values(rows.preferences)[0] as PreferencesRow | undefined;
  if (!row) return fallback;
  let v = prefCache.get(row);
  if (!v) { v = mergePreferences(row.data); prefCache.set(row, v); }
  return v;
}
export const usePreferences = (): Preferences => useRecords(s => preferencesOf(s.rows));
export function setPreferences(patch: Partial<Preferences>) {
  const { rows, userId } = useRecords.getState();
  const row = Object.values(rows.preferences)[0] as PreferencesRow | undefined;
  return write([{ table: 'preferences', row: { id: row?.id ?? preferencesId(userId!), data: { ...row?.data, ...patch } } }]);
}
