import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { codeFor } from '../mail';

// The local stack's public defaults. They only work against `supabase start` on this machine.
export const URL = process.env.TEST_SUPABASE_URL ?? 'http://127.0.0.1:54321';
export const KEY = process.env.TEST_SUPABASE_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export interface Person { id: string; email: string; db: SupabaseClient }

export function client(): SupabaseClient {
  return createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function person(name: string): Promise<Person> {
  const db = client();
  const email = `${name.toLowerCase()}-${randomUUID()}@example.test`;
  const { data, error } = await db.auth.signUp({ email, password: 'correct-horse-battery', options: { data: { display_name: name } } });
  if (error || !data.user) throw error ?? new Error('no user');
  const code = await codeFor(email, 'Your confirmation code');
  await ok(db.auth.verifyOtp({ email, token: code, type: 'signup' }));
  return { id: data.user.id, email, db };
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
