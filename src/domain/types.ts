import type { Day } from './dates';

/** Fields every synced record carries. */
export interface Base { id: string; user_id: string; updated_at: string; deleted_at: string | null }

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';
export type Horizon = 'life' | 'year' | 'quarter' | 'month' | 'week' | 'none';
export type Kind = 'habit' | 'task' | 'outcome';
/** count/duration/amount add up over time; measure is a level where the latest reading is what counts. */
export type Tracking = 'check' | 'count' | 'duration' | 'amount' | 'measure';

export type Recurrence =
  | { type: 'none' }
  | { type: 'once'; date: Day }
  | { type: 'daily' }
  | { type: 'weekdays'; days: number[] }
  | { type: 'per_week'; times: number }
  | { type: 'every_n_days'; n: number }
  | { type: 'monthly'; day: number };

export interface Category extends Base { name: string; icon: string; color: string; template: string | null; is_sensitive: boolean; sort: number; archived_at: string | null }
export interface Routine extends Base { name: string; time_of_day: TimeOfDay; sort: number }
export interface Goal extends Base {
  title: string; why: string | null; category_id: string | null; parent_id: string | null; routine_id: string | null;
  kind: Kind; horizon: Horizon; tracking: Tracking; time_of_day: TimeOfDay; is_priority: boolean; sort: number;
  achieved_on: Day | null; archived_at: string | null;
}
export interface GoalRevision extends Base { goal_id: string; effective_from: Day; recurrence: Recurrence; target: number; start_value: number; unit: string | null }
export interface Entry extends Base { goal_id: string; local_date: Day; status: 'done' | 'excused'; value: number; note: string | null; occurred_at: string; timezone: string | null }

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export const EXTRA_WORSHIP = ['sunnah', 'witr', 'tahajjud', 'adhkar_morning', 'adhkar_evening'] as const;
export type FivePrayer = (typeof PRAYERS)[number];
export type Worship = FivePrayer | (typeof EXTRA_WORSHIP)[number];
export type PrayerStatus = 'completed' | 'excused' | 'not_applicable';
export interface PrayerLog extends Base { local_date: Day; prayer: Worship; status: PrayerStatus }

export type QuestStep = 'read' | 'meaning' | 'check' | 'recall' | 'reflect';
export interface QuranSession extends Base {
  local_date: Day; pathway: string; minutes: number; surah: number; from_ayah: number; to_ayah: number;
  steps: QuestStep[]; done_steps: QuestStep[]; answers: Record<string, string>; reflection: string | null; completed_at: string | null;
}

export type MethodId = 'NorthAmerica' | 'MuslimWorldLeague' | 'Egyptian' | 'Karachi' | 'UmmAlQura' | 'Dubai' | 'MoonsightingCommittee' | 'Kuwait' | 'Qatar' | 'Singapore' | 'Turkey' | 'Tehran';
export interface Preferences {
  onboarded: boolean;
  /** Whether this person says they kept their key. The key itself is never stored. */
  keySaved: boolean;
  /** Name and avatar live here so they work offline; the sync copies them to the profile that circles can see. */
  name: string; avatar: unknown;
  wordOfYear: string; promise: string;
  theme: ThemeId; followSeasons: boolean; appearance: 'system' | 'light' | 'dark'; accent: string | null;
  motion: 'system' | 'reduced' | 'full'; haptics: boolean;
  todayView: 'timeline' | 'category' | 'priority' | 'checklist';
  todayHidden: string[]; todayOrder: string[];
  faith: { enabled: boolean; place: { name: string; lat: number; lng: number; timeZone: string } | null; method: MethodId; asr: 'standard' | 'hanafi'; adjust: Partial<Record<FivePrayer, number>>; extras: Worship[] };
  quran: { enabled: boolean; pathway: string; minutes: number; place: Record<string, { surah: number; ayah: number }>; bookmarks: string[]; arabicSize: number };
}
export interface PreferencesRow extends Base { data: Partial<Preferences> }
export type ThemeId = 'becoming' | 'bloom' | 'adventure' | 'harvest' | 'reflection' | 'ramadan';

export interface Tables {
  preferences: PreferencesRow; categories: Category; routines: Routine; goals: Goal; goal_revisions: GoalRevision;
  entries: Entry; prayer_logs: PrayerLog; quran_sessions: QuranSession;
}
export type TableName = keyof Tables;
/** Parents before children, so a push never refers to a row the server has not seen. */
export const TABLES: TableName[] = ['preferences', 'categories', 'routines', 'goals', 'goal_revisions', 'entries', 'prayer_logs', 'quran_sessions'];
