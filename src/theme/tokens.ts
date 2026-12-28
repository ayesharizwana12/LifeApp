import type { ThemeId } from '@/domain/types';

export interface Colors {
  bg: string; surface: string; sunken: string; ink: string; soft: string; line: string;
  accent: string; onAccent: string; tint: string; lamp: string; good: string; danger: string;
}
export type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export type Decoration = 'none' | 'petals' | 'gulls' | 'leaves' | 'snow' | 'lanterns';
export interface Landscape { sky: Record<Phase, [string, string, string]>; hills: [string, string, string]; decoration: Decoration; decorationColors: string[] }
export interface Theme { id: ThemeId; name: string; mood: string; light: Colors; dark: Colors; scene: Landscape }

const day = { good: '#23694A', danger: '#A3262A' };
const night = { good: '#86D1A8', danger: '#FFA9A3' };

export const themes: Record<ThemeId, Theme> = {
  becoming: {
    id: 'becoming', name: 'Becoming', mood: 'Pine, garnet and lamplight',
    light: { bg: '#EEF3F1', surface: '#FBFDFC', sunken: '#E0E8E5', ink: '#13302F', soft: '#48605E', line: '#C9D6D2', accent: '#8A2B45', onAccent: '#FFFFFF', tint: '#F3E1E6', lamp: '#D9952B', ...day },
    dark: { bg: '#0F2326', surface: '#173136', sunken: '#0A1A1D', ink: '#E9F1EE', soft: '#A6BBB7', line: '#2C4A4E', accent: '#F0A3B3', onAccent: '#350C19', tint: '#3A2832', lamp: '#F0B957', ...night },
    scene: { sky: { dawn: ['#7C93A8', '#D9B7B0', '#F1DCC0'], day: ['#8FB9C4', '#BFD8D8', '#E4ECE2'], dusk: ['#3E4C73', '#A9617A', '#EBA67C'], night: ['#0B1B2B', '#14303D', '#24505A'] }, hills: ['#7FA09B', '#3F6E68', '#1D4644'], decoration: 'none', decorationColors: [] },
  },
  bloom: {
    id: 'bloom', name: 'Bloom', mood: 'Spring blossom and new leaves',
    light: { bg: '#F4F0F6', surface: '#FFFCFF', sunken: '#E9E1EC', ink: '#35223B', soft: '#66516B', line: '#D8CBDC', accent: '#A02F63', onAccent: '#FFFFFF', tint: '#F8DFEA', lamp: '#D9952B', ...day },
    dark: { bg: '#241A2A', surface: '#33263A', sunken: '#1A121F', ink: '#F5ECF6', soft: '#C0AEC5', line: '#4C3A54', accent: '#F7A8C8', onAccent: '#3D0A24', tint: '#4B2A3C', lamp: '#F0B957', ...night },
    scene: { sky: { dawn: ['#A9A6CF', '#EBC3D3', '#FBE6DC'], day: ['#A3CBE0', '#D5E4EE', '#F7E6EE'], dusk: ['#6B5B95', '#CB7FA0', '#F6C1A9'], night: ['#1C1633', '#352650', '#5A3F6B'] }, hills: ['#A9C2A0', '#6F9A72', '#3F6B51'], decoration: 'petals', decorationColors: ['#F6BFD3', '#FBDDE7', '#E995B5'] },
  },
  adventure: {
    id: 'adventure', name: 'Adventure', mood: 'Summer coast and open water',
    light: { bg: '#EBF4F7', surface: '#FBFEFF', sunken: '#DAE9EE', ink: '#0D3244', soft: '#436272', line: '#C0D8E0', accent: '#0A6680', onAccent: '#FFFFFF', tint: '#D5EDF3', lamp: '#DE7A3A', ...day },
    dark: { bg: '#0B2431', surface: '#133443', sunken: '#071A24', ink: '#E6F3F8', soft: '#9DBAC7', line: '#264B5C', accent: '#7FD3EA', onAccent: '#04222C', tint: '#17424F', lamp: '#FFAE78', ...night },
    scene: { sky: { dawn: ['#7FA9C9', '#F2C6A5', '#FCE6C4'], day: ['#4FA6CF', '#95CFE3', '#DDF0EC'], dusk: ['#345A8C', '#E08163', '#F9C27F'], night: ['#061B33', '#0E3A56', '#1F6076'] }, hills: ['#6FB3B8', '#2C7F8E', '#D9BE8C'], decoration: 'gulls', decorationColors: ['#FFFFFF'] },
  },
  harvest: {
    id: 'harvest', name: 'Harvest', mood: 'Autumn leaves and a warm café',
    light: { bg: '#EEF0E4', surface: '#FCFDF7', sunken: '#E0E3D2', ink: '#2F2E1B', soft: '#5C5A42', line: '#CDD0BA', accent: '#8F3F17', onAccent: '#FFFFFF', tint: '#F3DFD0', lamp: '#D08A1E', ...day },
    dark: { bg: '#23221A', surface: '#323126', sunken: '#191811', ink: '#F3F1E2', soft: '#BDB99F', line: '#4B4938', accent: '#F5AE82', onAccent: '#3A1604', tint: '#4B3323', lamp: '#F2BB55', ...night },
    scene: { sky: { dawn: ['#9A9BA6', '#E3B98F', '#F6DDB0'], day: ['#A8BFC2', '#DAD9C2', '#F3E3BF'], dusk: ['#5B4A66', '#C2643C', '#F0A24F'], night: ['#1B1A2C', '#3C2C3A', '#6B4338'] }, hills: ['#C69A5B', '#A3602F', '#5A4A2A'], decoration: 'leaves', decorationColors: ['#C8602A', '#E0A03A', '#8F3F17'] },
  },
  reflection: {
    id: 'reflection', name: 'Reflection', mood: 'Snowfall, candles and quiet',
    light: { bg: '#EDF1F7', surface: '#FCFDFF', sunken: '#DEE5EF', ink: '#1C2944', soft: '#4D5B78', line: '#C8D2E1', accent: '#38518B', onAccent: '#FFFFFF', tint: '#DDE5F6', lamp: '#D9952B', ...day },
    dark: { bg: '#141D30', surface: '#1E2A42', sunken: '#0D1423', ink: '#EAF0FA', soft: '#A8B5CD', line: '#34425F', accent: '#A9C2FA', onAccent: '#0D1B3E', tint: '#2A3A5E', lamp: '#F3BF62', ...night },
    scene: { sky: { dawn: ['#8C9CBE', '#D3C5D6', '#F1E3DF'], day: ['#A9BDD6', '#CEDAE8', '#EDF1F6'], dusk: ['#3E4A79', '#8D7BA3', '#E3B4A2'], night: ['#0C1428', '#1D2C4C', '#3A4D74'] }, hills: ['#C6D3E3', '#A5B7CF', '#E9EFF6'], decoration: 'snow', decorationColors: ['#FFFFFF'] },
  },
  ramadan: {
    id: 'ramadan', name: 'Ramadan', mood: 'Lanterns, crescent and calm',
    light: { bg: '#EBF2EF', surface: '#FBFEFC', sunken: '#DBE7E2', ink: '#112A3C', soft: '#466070', line: '#C2D5CE', accent: '#0E614C', onAccent: '#FFFFFF', tint: '#D5EBE2', lamp: '#C98B1F', ...day },
    dark: { bg: '#0E1C33', surface: '#182A47', sunken: '#091426', ink: '#EEF2F7', soft: '#A9B8CC', line: '#2E4365', accent: '#8ADDBF', onAccent: '#04281D', tint: '#1B4145', lamp: '#F2C15B', ...night },
    scene: { sky: { dawn: ['#53679A', '#C99BA8', '#F3D3B0'], day: ['#7FAFC4', '#B9D6D6', '#E9EFDC'], dusk: ['#27315F', '#7D4F7F', '#E39A6C'], night: ['#0A1230', '#17265A', '#2F4482'] }, hills: ['#5F8F92', '#2B5F6A', '#143E48'], decoration: 'lanterns', decorationColors: ['#F2C15B', '#E39A3B'] },
  },
};
export const themeList = Object.values(themes);

/** Northern-hemisphere seasons. Ramadan is never switched on automatically: its dates depend on moon sighting. */
export function seasonalTheme(month: number): ThemeId {
  return month <= 2 || month === 12 ? 'reflection' : month <= 5 ? 'bloom' : month <= 8 ? 'adventure' : 'harvest';
}

/** Colours a person can pick for categories. [light mode, dark mode] */
export const swatches: Record<string, [string, string]> = {
  garnet: ['#8A2B45', '#F0A3B3'], rose: ['#A93A6B', '#F5A9CB'], coral: ['#A8431F', '#FFB08F'], amber: ['#80590A', '#EFC06A'],
  moss: ['#4F6A1D', '#BFD884'], emerald: ['#0E614C', '#8ADDBF'], sky: ['#0A6680', '#7FD3EA'], slate: ['#43596B', '#B5C8D8'], violet: ['#5F4495', '#CBB6F7'],
};
export const swatch = (name: string, dark: boolean) => (swatches[name] ?? swatches.slate!)[dark ? 1 : 0];

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;
export const radius = { control: 14, panel: 22, round: 999 } as const;
export const fonts = { display: 'Marcellus_400Regular', body: 'Figtree_400Regular', medium: 'Figtree_500Medium', strong: 'Figtree_600SemiBold', arabic: 'UthmanicHafs', arabicImala: 'UthmanicHafsImala' } as const;
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: fonts.display, fontSize: 25, lineHeight: 31 },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
} as const;

const channel = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex: string) => 0.2126 * channel(parseInt(hex.slice(1, 3), 16)) + 0.7152 * channel(parseInt(hex.slice(3, 5), 16)) + 0.0722 * channel(parseInt(hex.slice(5, 7), 16));
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function mix(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map(i => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0')).join('')}`;
}
export function colorsFor(theme: Theme, dark: boolean, accent: string | null): Colors {
  const base = dark ? theme.dark : theme.light;
  if (!accent || !swatches[accent]) return base;
  const a = swatch(accent, dark);
  return { ...base, accent: a, onAccent: dark ? '#14181A' : '#FFFFFF', tint: mix(base.surface, a, dark ? 0.15 : 0.12) };
}
export function phaseOf(hour: number): Phase {
  return hour < 5 || hour >= 20 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk';
}
