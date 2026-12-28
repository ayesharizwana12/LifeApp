import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { addressOf, newKey } from '../../src/domain/codes';

// The local stack's public defaults. They only work against `supabase start` on this machine.
export const URL = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
export const KEY = process.env.TEST_SUPABASE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export const DB = process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
export interface Person { id: string; key: string; db: SupabaseClient }

export function client(): SupabaseClient {
  return createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
/** Runs one line the way the owner of the server does in the SQL Editor. */
export async function sql<T>(query: string, values: unknown[] = []): Promise<T[]> {
  const pg = new Client({ connectionString: DB });
  await pg.connect();
  try { return (await pg.query(query, values)).rows as T[]; } finally { await pg.end(); }
}
export const firstCode = async () => (await sql<{ code: string }>('select private.first_code() as code'))[0]!.code;
export const signUp = (db: SupabaseClient, name: string, code: string | undefined, key = newKey(randomBytes)) =>
  db.auth.signUp({ email: addressOf(key), password: key, options: { data: { display_name: name, code } } });
export async function person(name: string, code?: string): Promise<Person> {
  const db = client(), key = newKey(randomBytes);
  const { data, error } = await signUp(db, name, code ?? (await firstCode()), key);
  if (error || !data.session) throw error ?? new Error('no session');
  return { id: data.session.user.id, key, db };
}
export async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}
export async function row(p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<Record<string, unknown>> {
  const d = await ok(p);
  if (!d || typeof d !== 'object') throw new Error('no row');
  return d as Record<string, unknown>;
}
export async function denied(p: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<void> {
  const { data, error } = await p;
  if (!error && !(Array.isArray(data) && data.length === 0)) throw new Error(`expected refusal, got ${JSON.stringify(data)}`);
}
export const now = () => new Date().toISOString();
export { randomUUID };
