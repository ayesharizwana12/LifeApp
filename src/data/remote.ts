import type { SupabaseClient } from '@supabase/supabase-js';
import type { TableName } from '@/domain/types';
import type { Row } from './store';
import type { Remote } from './sync';

type Wire = Row & { created_at?: string; synced_at?: string };
const clean = ({ created_at: _c, synced_at: _s, ...row }: Wire): Row => ({ ...row, updated_at: new Date(row.updated_at).toISOString() }) as Row;
const PAGE = 500;

export function supabaseRemote(db: SupabaseClient): Remote {
  return {
    async push(table, rows) {
      const { data, error } = await db.from(table).upsert(rows.map(r => clean(r as Wire)), { onConflict: 'id' }).select('id');
      if (error) throw error;
      return (data as { id: string }[]).map(r => r.id);
    },
    async pull(table: TableName, after) {
      let q = db.from(table).select('*').order('synced_at').limit(PAGE);
      if (after) q = q.gt('synced_at', after);
      const { data, error } = await q;
      if (error) throw error;
      const rows = data as Wire[];
      return { rows: rows.map(clean), cursor: rows.length ? rows[rows.length - 1]!.synced_at! : after };
    },
    async fetch(table, ids) {
      const { data, error } = await db.from(table).select('*').in('id', ids);
      if (error) throw error;
      return (data as Wire[]).map(clean);
    },
  };
}
