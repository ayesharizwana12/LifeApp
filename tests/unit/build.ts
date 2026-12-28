import type { Entry, Goal, GoalRevision, Recurrence } from '@/domain/types';
import { facts } from '@/domain/tracking';
const base = { user_id: 'u', updated_at: '2026-01-01T00:00:00.000Z', deleted_at: null };
let n = 0;
export const goal = (g: Partial<Goal> = {}): Goal => ({ ...base, id: 'g', title: 'Goal', why: null, category_id: null, parent_id: null, routine_id: null, kind: 'habit', horizon: 'none', tracking: 'check', time_of_day: 'anytime', is_priority: false, sort: 0, achieved_on: null, archived_at: null, ...g });
export const rev = (effective_from: string, recurrence: Recurrence, r: Partial<GoalRevision> = {}): GoalRevision => ({ ...base, id: `r${n++}`, goal_id: 'g', effective_from, recurrence, target: 1, start_value: 0, unit: null, ...r });
export const entry = (local_date: string, e: Partial<Entry> = {}): Entry => ({ ...base, id: `e${n++}`, goal_id: 'g', local_date, status: 'done', value: 1, note: null, occurred_at: `${local_date}T12:00:00.000Z`, timezone: null, ...e });
export const f = (g: Goal, r: GoalRevision[], e: Entry[] = []) => facts(g, r, e);
