import type { LocalStore, Stored } from './store';

/** Browser storage for the web build, which exists for testing and previews. Phones use SQLite. */
let opened: Promise<LocalStore> | null = null;
const done = (t: IDBTransaction) => new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error ?? new Error('Storage failed')); });
const got = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export function openStore(): Promise<LocalStore> { opened ??= open().catch(() => memoryStore()); return opened; }
export let isTemporary = false;

async function open(): Promise<LocalStore> {
  const req = indexedDB.open('tracker', 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore('records', { keyPath: ['table', 'id'] }).createIndex('user', 'user');
    req.result.createObjectStore('conflicts', { autoIncrement: true }).createIndex('user', 'user');
    req.result.createObjectStore('meta');
  };
  const db = await got(req);
  type Rec = Stored & { id: string; user: string };
  return {
    async load(u) { return (await got(db.transaction('records').objectStore('records').index('user').getAll(u))) as Rec[]; },
    async put(items) { const t = db.transaction('records', 'readwrite'); for (const i of items) t.objectStore('records').put({ ...i, id: i.row.id, user: i.row.user_id }); await done(t); },
    async markSynced(items) {
      const t = db.transaction('records', 'readwrite'), s = t.objectStore('records');
      for (const i of items) { const q = s.get([i.table, i.id]); q.onsuccess = () => { const r = q.result as Rec | undefined; if (r && r.row.updated_at === i.updated_at) s.put({ ...r, dirty: false }); }; }
      await done(t);
    },
    async keepConflict(table, row) { const t = db.transaction('conflicts', 'readwrite'); t.objectStore('conflicts').add({ table, row, user: row.user_id }); await done(t); },
    async conflicts(u) { return (await got(db.transaction('conflicts').objectStore('conflicts').index('user').getAll(u))) as { table: Stored['table']; row: Stored['row'] }[]; },
    async getMeta(k) { return ((await got(db.transaction('meta').objectStore('meta').get(k))) as string | undefined) ?? null; },
    async setMeta(k, v) { const t = db.transaction('meta', 'readwrite'); if (v === null) t.objectStore('meta').delete(k); else t.objectStore('meta').put(v, k); await done(t); },
    async clear(u) {
      const t = db.transaction(['records', 'conflicts', 'meta'], 'readwrite');
      for (const name of ['records', 'conflicts'] as const) { const s = t.objectStore(name), q = s.index('user').getAllKeys(u); q.onsuccess = () => q.result.forEach(k => s.delete(k)); }
      t.objectStore('meta').delete(`cursor:${u}`);
      await done(t);
    },
  };
}

/** Some embedded browsers refuse storage. The app then works until the page closes, and says so. */
function memoryStore(): LocalStore {
  isTemporary = true;
  const rec = new Map<string, Stored>(), meta = new Map<string, string>(), lost: { table: Stored['table']; row: Stored['row'] }[] = [];
  return {
    async load(u) { return [...rec.values()].filter(r => r.row.user_id === u); },
    async put(items) { for (const i of items) rec.set(`${i.table}/${i.row.id}`, i); },
    async markSynced(items) { for (const i of items) { const r = rec.get(`${i.table}/${i.id}`); if (r && r.row.updated_at === i.updated_at) rec.set(`${i.table}/${i.id}`, { ...r, dirty: false }); } },
    async keepConflict(table, row) { lost.push({ table, row }); },
    async conflicts(u) { return lost.filter(l => l.row.user_id === u); },
    async getMeta(k) { return meta.get(k) ?? null; },
    async setMeta(k, v) { if (v === null) meta.delete(k); else meta.set(k, v); },
    async clear(u) { for (const [k, r] of rec) if (r.row.user_id === u) rec.delete(k); meta.delete(`cursor:${u}`); },
  };
}
