import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { server } from '@/config/env';
import { authStorage } from './authStorage';

export const supabase: SupabaseClient | null = server
  ? createClient(server.url, server.key, { auth: { storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null;
export function db(): SupabaseClient {
  if (!supabase) throw new Error('This copy of the app is not connected to a server.');
  return supabase;
}
