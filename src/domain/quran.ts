import { surahInfo, surahs, surahText } from '@/content/quran';
import type { QuestStep, QuranSession } from './types';

export interface Pathway { id: string; name: string; about: string; order: number[]; perDay?: number }
const down = (a: number, b: number) => Array.from({ length: a - b + 1 }, (_, i) => a - i);
export const pathways: Pathway[] = [
  { id: 'steady', name: 'Steady reading', about: 'Read from Al-Faatiha onwards, a few ayat a day.', order: surahs.map(s => s.n) },
  { id: 'short', name: 'Short surahs', about: 'Al-Faatiha, then the short surahs from An-Naas back to Ad-Dhuhaa.', order: [1, ...down(114, 93)] },
  { id: 'mulk', name: 'Al-Mulk in ten days', about: 'Three ayat a day from surah 67.', order: [67], perDay: 3 },
];
/** Shown as unavailable in the app. Each needs material from a licensed or reviewed source first. */
export const plannedPathways = [
  { name: 'Listening and recitation', needs: 'recitation audio with permission to stream' },
  { name: 'Word-by-word vocabulary', needs: 'a verified word list with a suitable licence' },
  { name: 'Explanation (tafsir) and context', needs: 'a licensed tafsir edition' },
  { name: 'Tajweed fundamentals', needs: 'lessons reviewed by a qualified teacher' },
  { name: 'Stories, themes and duas', needs: 'a reviewed selection of ayat' },
];
export const pathwayById = (id: string): Pathway => pathways.find(p => p.id === id) ?? pathways[0]!;

export interface Place { surah: number; ayah: number }
export const startPlace = (p: Pathway): Place => ({ surah: p.order[0]!, ayah: 1 });

/** Arabic words per planned minute. Leaves about half of the time for the meaning and the questions. */
const WORDS_PER_MINUTE = 25;
export function planPassage(p: Pathway, at: Place, minutes: number): { surah: number; from: number; to: number } {
  const place = p.order.includes(at.surah) && at.ayah <= surahInfo(at.surah).ayat ? at : startPlace(p);
  const { words, ayat } = surahInfo(place.surah);
  if (p.perDay) return { surah: place.surah, from: place.ayah, to: Math.min(ayat, place.ayah + p.perDay - 1) };
  let to = place.ayah, sum = words[place.ayah - 1]!;
  while (to < ayat && sum + words[to]! <= minutes * WORDS_PER_MINUTE) sum += words[to++]!;
  return { surah: place.surah, from: place.ayah, to };
}
/** Where the next session begins. After the last ayah of a pathway it returns to the start. */
export function nextPlace(p: Pathway, surah: number, to: number): Place {
  if (to < surahInfo(surah).ayat) return { surah, ayah: to + 1 };
  const next = p.order[p.order.indexOf(surah) + 1];
  return next ? { surah: next, ayah: 1 } : startPlace(p);
}
export const stepsFor = (minutes: number): QuestStep[] => (minutes < 10 ? ['read', 'meaning', 'check', 'reflect'] : ['read', 'meaning', 'check', 'recall', 'reflect']);
/** Reflection is an invitation, never a condition. */
export const isComplete = (s: Pick<QuranSession, 'steps' | 'done_steps'>) => s.steps.every(x => x === 'reflect' || s.done_steps.includes(x));

export interface Question { id: string; ask: string; arabic: string; options: string[]; answer: number; optionsArabic: boolean }
function seeded(seed: number) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
function pick(n: number, pool: string[], right: string, rnd: () => number): string[] {
  const left = [...new Set(pool)].filter(t => t !== right);
  const out: string[] = [];
  while (out.length < n && left.length) out.push(left.splice(Math.floor(rnd() * left.length), 1)[0]!);
  return out;
}
/** Questions are assembled from the bundled text only. Nothing here is written or interpreted by the app. */
export function questions(surah: number, from: number, to: number): Question[] {
  const text = surahText(surah);
  const rnd = seeded(surah * 1000 + from);
  const near = (list: (t: { arabic: string[]; translation: string[] }) => string[], keep: number) => {
    const own = list(text);
    return new Set(own).size > keep ? own : [...own, ...list(surahText(surah === 114 ? 113 : surah + 1))];
  };
  const place = (options: string[], right: string) => { const at = Math.floor(rnd() * (options.length + 1)); return { options: [...options.slice(0, at), right, ...options.slice(at)], answer: at }; };
  const at = from + Math.floor(rnd() * (to - from + 1));
  const meaning = text.translation[at - 1]!;
  const out: Question[] = [{ id: `meaning-${surah}-${at}`, ask: 'Which translation belongs to this ayah?', arabic: text.arabic[at - 1]!, optionsArabic: false, ...place(pick(2, near(t => t.translation, 3), meaning, rnd), meaning) }];
  const before = from < to ? from + Math.floor(rnd() * (to - from)) : from - 1;
  if (before >= 1) {
    const next = text.arabic[before]!;
    // A line that appears twice in the surah would make "what comes next" ambiguous.
    if (text.arabic.filter(a => a === text.arabic[before - 1]).length === 1)
      out.push({ id: `next-${surah}-${before}`, ask: 'Which ayah comes next?', arabic: text.arabic[before - 1]!, optionsArabic: true, ...place(pick(2, near(t => t.arabic, 3), next, rnd), next) });
  }
  return out;
}

export function ayatRead(sessions: QuranSession[]): Map<number, Set<number>> {
  const m = new Map<number, Set<number>>();
  for (const s of sessions) {
    if (s.deleted_at || !s.done_steps.includes('read')) continue;
    const set = m.get(s.surah) ?? new Set<number>();
    for (let a = s.from_ayah; a <= s.to_ayah; a++) set.add(a);
    m.set(s.surah, set);
  }
  return m;
}
