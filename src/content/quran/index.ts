import surahsJson from './surahs.json';
import { loadSurah } from './loaders';

export interface SurahInfo { n: number; ayat: number; arabic: string; name: string; english: string; place: 'Meccan' | 'Medinan'; words: number[] }
export interface SurahText { n: number; bismillah: string | null; arabic: string[]; translation: string[] }

export const surahs = surahsJson as SurahInfo[];
export const surahInfo = (n: number): SurahInfo => {
  const s = surahs[n - 1];
  if (!s) throw new Error(`There is no surah ${n}`);
  return s;
};
/** Bundled with the app, so reading works offline. Loaded one surah at a time. */
export const surahText = (n: number): SurahText => {
  const load = loadSurah[n];
  if (!load) throw new Error(`There is no surah ${n}`);
  return load() as SurahText;
};

export const sources = {
  arabic: { title: 'Quranic text', by: 'The Noble Quran Encyclopedia (QuranEnc.com)', url: 'https://quranenc.com', note: 'Uthmani script, Hafs from Asim. Shown exactly as published.' },
  translation: { title: 'English translation', by: 'Marmaduke Pickthall, The Meaning of the Glorious Koran (1930)', url: 'https://tanzil.net/trans/', note: 'A 1930 translation in older English. Digital copy from Tanzil.net.' },
  metadata: { title: 'Surah names and numbering', by: 'Tanzil Project (tanzil.net)', url: 'https://tanzil.net', note: 'Creative Commons Attribution.' },
} as const;
