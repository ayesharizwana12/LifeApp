import type { Category, Kind, Preferences, Recurrence, TimeOfDay, Tracking } from './types';

export const defaultPreferences: Preferences = {
  onboarded: false, keySaved: false, name: '', avatar: null, wordOfYear: '', promise: '',
  theme: 'becoming', followSeasons: false, appearance: 'system', accent: null, motion: 'system', haptics: true,
  todayView: 'timeline', todayHidden: [], todayOrder: ['worship', 'quran', 'actions', 'circles'],
  faith: { enabled: true, place: null, method: 'NorthAmerica', asr: 'standard', adjust: {}, extras: [] },
  quran: { enabled: true, pathway: 'steady', minutes: 5, place: {}, bookmarks: [], arabicSize: 28 },
};
export function mergePreferences(p: Partial<Preferences> | undefined): Preferences {
  const d = defaultPreferences;
  return { ...d, ...p, faith: { ...d.faith, ...p?.faith }, quran: { ...d.quran, ...p?.quran } };
}

type CategorySeed = Pick<Category, 'name' | 'icon' | 'color' | 'is_sensitive'> & { template: string; suggested: boolean };
export const categorySeeds: CategorySeed[] = [
  { template: 'fitness', name: 'Gym and fitness', icon: 'dumbbell', color: 'coral', is_sensitive: false, suggested: true },
  { template: 'faith', name: 'Faith and spirituality', icon: 'crescent', color: 'emerald', is_sensitive: true, suggested: true },
  { template: 'health', name: 'Health and wellness', icon: 'drop', color: 'sky', is_sensitive: true, suggested: true },
  { template: 'finance', name: 'Personal finance', icon: 'coin', color: 'amber', is_sensitive: true, suggested: true },
  { template: 'career', name: 'Career and business', icon: 'briefcase', color: 'slate', is_sensitive: false, suggested: true },
  { template: 'reading', name: 'Reading and knowledge', icon: 'book', color: 'garnet', is_sensitive: false, suggested: true },
  { template: 'skills', name: 'Courses and skills', icon: 'spark', color: 'violet', is_sensitive: false, suggested: false },
  { template: 'family', name: 'Family and relationships', icon: 'people', color: 'rose', is_sensitive: false, suggested: true },
  { template: 'creative', name: 'Hobbies and creativity', icon: 'brush', color: 'coral', is_sensitive: false, suggested: false },
  { template: 'growth', name: 'Personal growth', icon: 'leaf', color: 'moss', is_sensitive: false, suggested: true },
  { template: 'travel', name: 'Travel and bucket list', icon: 'compass', color: 'sky', is_sensitive: false, suggested: false },
  { template: 'home', name: 'Home and responsibilities', icon: 'home', color: 'slate', is_sensitive: false, suggested: false },
  { template: 'journal', name: 'Personal journal', icon: 'pen', color: 'violet', is_sensitive: true, suggested: false },
];

export interface GoalTemplate {
  id: string; category: string; title: string; kind: Kind; tracking: Tracking; recurrence: Recurrence;
  target: number; unit: string | null; time_of_day: TimeOfDay;
}
const habit = (id: string, category: string, title: string, recurrence: Recurrence, more: Partial<GoalTemplate> = {}): GoalTemplate =>
  ({ id, category, title, kind: 'habit', tracking: 'check', recurrence, target: 1, unit: null, time_of_day: 'anytime', ...more });
const outcome = (id: string, category: string, title: string, target: number, unit: string, tracking: Tracking): GoalTemplate =>
  ({ id, category, title, kind: 'outcome', tracking, recurrence: { type: 'none' }, target, unit, time_of_day: 'anytime' });

export const goalTemplates: GoalTemplate[] = [
  habit('gym4', 'fitness', 'Go to the gym', { type: 'per_week', times: 4 }),
  outcome('pullups', 'fitness', 'Five unassisted pull-ups', 5, 'pull-ups', 'measure'),
  outcome('pushups', 'fitness', 'Twenty push-ups in a row', 20, 'push-ups', 'measure'),
  habit('water', 'health', 'Drink water', { type: 'daily' }, { tracking: 'count', target: 8, unit: 'glasses' }),
  habit('sleep', 'health', 'Lights out by eleven', { type: 'daily' }, { time_of_day: 'evening' }),
  habit('save', 'finance', 'Move money to savings', { type: 'per_week', times: 1 }),
  outcome('fund', 'finance', 'Annual savings', 13780, 'CAD', 'amount'),
  habit('read', 'reading', 'Read', { type: 'daily' }, { tracking: 'count', target: 10, unit: 'pages', time_of_day: 'evening' }),
  outcome('books', 'reading', 'Read 24 books', 24, 'books', 'count'),
  habit('deep', 'career', 'Focused work on my business', { type: 'weekdays', days: [1, 2, 3, 4, 5] }, { tracking: 'duration', target: 30, unit: 'minutes', time_of_day: 'morning' }),
  habit('study', 'skills', 'Study a course', { type: 'per_week', times: 3 }, { tracking: 'duration', target: 25, unit: 'minutes' }),
  habit('call', 'family', 'Call someone I love', { type: 'per_week', times: 2 }),
  habit('note', 'growth', 'Write three good things', { type: 'daily' }, { time_of_day: 'evening' }),
  habit('tidy', 'home', 'Ten-minute tidy', { type: 'daily' }, { time_of_day: 'evening', tracking: 'duration', target: 10, unit: 'minutes' }),
  habit('make', 'creative', 'Make something', { type: 'per_week', times: 2 }),
];
