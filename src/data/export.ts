import { Platform } from 'react-native';
import { brand } from '@/config/brand';
import { today } from '@/domain/dates';
import { TABLES } from '@/domain/types';
import { rowsOf, useRecords } from './records';
import { db } from './supabase';

/** Everything the person has written, as one readable JSON file. Circle content is added when online. */
export async function exportData(): Promise<{ circlesIncluded: boolean }> {
  const { rows, mode, userId } = useRecords.getState();
  const personal = Object.fromEntries(TABLES.map(t => [t, rowsOf(rows, t)]));
  let circles: Record<string, unknown> | null = null;
  if (mode === 'account') {
    const own = async (table: string, column: string) => { const { data, error } = await db().from(table).select('*').eq(column, userId!); if (error) throw error; return data as unknown; };
    try {
      const [posts, comments, shares, contributions] = await Promise.all([own('posts', 'author_id'), own('comments', 'author_id'), own('goal_shares', 'user_id'), own('challenge_entries', 'user_id')]);
      circles = { posts, comments, shares, contributions };
    } catch { /* offline: the personal part is still complete */ }
  }
  const text = JSON.stringify({ app: brand.name, exported_at: new Date().toISOString(), personal, circles }, null, 2);
  const name = `${brand.name.toLowerCase()}-${today()}.json`;
  if (Platform.OS === 'web') {
    const file = new window.File([text], name, { type: 'application/json' });
    // A Home Screen app on an iPhone has no downloads list, so the share sheet offers "Save to Files" there.
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
      const shared = await navigator.share({ files: [file] }).then(() => true, (e: Error) => e.name === 'AbortError');
      if (shared) return { circlesIncluded: mode !== 'account' || !!circles };
    }
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } else {
    const [{ File, Paths }, Sharing] = await Promise.all([import('expo-file-system'), import('expo-sharing')]);
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    file.write(text);
    try { await Sharing.shareAsync(file.uri, { mimeType: 'application/json' }); } finally { file.delete(); }
  }
  return { circlesIncluded: mode !== 'account' || !!circles };
}
