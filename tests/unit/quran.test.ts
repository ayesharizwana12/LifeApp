import { createHash } from 'node:crypto';
import checksums from '@/content/quran/checksums.json';
import { surahs, surahText } from '@/content/quran';
import { ayatRead, isComplete, nextPlace, pathwayById, pathways, planPassage, questions, stepsFor } from '@/domain/quran';
import type { QuranSession } from '@/domain/types';

test('the bundled text is exactly the text that was cross-checked', () => {
  const hash = (k: 'arabic' | 'translation') => createHash('sha256').update(surahs.flatMap(s => surahText(s.n)[k].map((t, i) => `${s.n}|${i + 1}|${t}`)).join('\n')).digest('hex');
  expect(surahs.reduce((s, x) => s + x.ayat, 0)).toBe(6236);
  expect(hash('arabic')).toBe(checksums.arabic);
  expect(hash('translation')).toBe(checksums.translation);
});
test('the opening line is shown apart, except for surahs 1 and 9', () => {
  expect(surahText(1).bismillah).toBeNull();
  expect(surahText(9).bismillah).toBeNull();
  expect(surahText(2).bismillah).toBe(surahText(1).arabic[0]);
});
test.each(pathways.map(p => [p.id]))('%s covers its surahs from first to last ayah without gaps', id => {
  const p = pathwayById(id);
  let at = { surah: p.order[0]!, ayah: 1 }, seen = 0;
  const want = p.order.reduce((s, n) => s + surahs[n - 1]!.ayat, 0);
  for (let i = 0; i < 7000 && seen < want; i++) {
    const s = planPassage(p, at, 5);
    expect([s.surah, s.from]).toEqual([at.surah, at.ayah]);
    seen += s.to - s.from + 1;
    at = nextPlace(p, s.surah, s.to);
  }
  expect(seen).toBe(want);
  expect(at).toEqual({ surah: p.order[0], ayah: 1 });
});
test('Al-Mulk takes exactly ten days, and longer sessions hold more', () => {
  expect(surahs[66]!.ayat / pathwayById('mulk').perDay!).toBe(10);
  const len = (m: number) => { const s = planPassage(pathwayById('steady'), { surah: 2, ayah: 1 }, m); return s.to - s.from + 1; };
  expect(len(30)).toBeGreaterThan(len(5));
});
test('every question has one right answer taken from the text, for every surah', () => {
  for (const s of surahs) for (let a = 1; a <= s.ayat; a += 7) {
    const to = Math.min(s.ayat, a + 4), t = surahText(s.n);
    for (const q of questions(s.n, a, to)) {
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options).toHaveLength(3);
      const i = t.arabic.indexOf(q.arabic), right = q.options[q.answer];
      const same = t.arabic.flatMap((x, j) => (x === q.arabic ? [j] : []));
      expect(i).toBeGreaterThanOrEqual(0);
      expect(same.some(j => (q.optionsArabic ? t.arabic[j + 1] : t.translation[j]) === right)).toBe(true);
    }
    expect(questions(s.n, a, to)).toEqual(questions(s.n, a, to));
  }
});
test('reflection is never required, and only finished reading counts as read', () => {
  expect(isComplete({ steps: stepsFor(5), done_steps: ['read', 'meaning', 'check'] })).toBe(true);
  expect(isComplete({ steps: stepsFor(5), done_steps: ['read', 'reflect'] })).toBe(false);
  const s = (from_ayah: number, to_ayah: number, done_steps: string[]) => ({ surah: 1, from_ayah, to_ayah, done_steps, deleted_at: null }) as unknown as QuranSession;
  expect(ayatRead([s(1, 3, ['read']), s(2, 5, ['read']), s(6, 7, [])]).get(1)?.size).toBe(5);
});
