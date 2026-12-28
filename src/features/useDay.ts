import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { rowsOf, useRecords } from '@/data/records';
import { addDays, today as todayIn, type Day } from '@/domain/dates';
import { dayResult, facts, revisionOn, streak, weekResult, type DayResult, type GoalFacts, type Streak, type WeekResult } from '@/domain/tracking';
import type { Category, Entry, GoalRevision, TimeOfDay } from '@/domain/types';

/** The current day, corrected at midnight, on return to the app and after travel. */
export function useToday(): Day {
  const [d, setD] = useState(() => todayIn());
  useEffect(() => {
    const check = () => setD(todayIn());
    const t = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', check);
    return () => { clearInterval(t); sub.remove(); };
  }, []);
  return d;
}
const group = <X extends { goal_id: string }>(xs: X[]) => { const m = new Map<string, X[]>(); for (const x of xs) { const l = m.get(x.goal_id); if (l) l.push(x); else m.set(x.goal_id, [x]); } return m; };
export function useFacts(): GoalFacts[] {
  const rows = useRecords(s => s.rows);
  const { goals, goal_revisions, entries } = rows;
  return useMemo(() => {
    const rev = group<GoalRevision>(rowsOf(rows, 'goal_revisions')), ent = group<Entry>(rowsOf(rows, 'entries'));
    return rowsOf(rows, 'goals').map(g => facts(g, rev.get(g.id) ?? [], ent.get(g.id) ?? [])).sort((a, b) => a.goal.sort - b.goal.sort);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only these three tables matter
  }, [goals, goal_revisions, entries]);
}
export function useCategories(): Category[] {
  const rows = useRecords(s => s.rows.categories);
  return useMemo(() => Object.values(rows).filter(c => !c.deleted_at).sort((a, b) => a.sort - b.sort), [rows]);
}

export interface Action { f: GoalFacts; result: DayResult; week: WeekResult | null; streak: Streak; overdue: boolean; counts: boolean; worship: boolean }
export function useDay(day: Day): { actions: Action[]; done: number; total: number; lit: number } {
  const all = useFacts();
  const categories = useCategories();
  return useMemo(() => {
    const faith = new Set(categories.filter(c => c.template === 'faith').map(c => c.id));
    const actions: Action[] = [];
    for (const f of all) {
      const { goal } = f;
      if (goal.archived_at || goal.kind === 'outcome') continue;
      const rev = revisionOn(f.revisions, day);
      if (!rev) continue;
      const result = dayResult(f, day);
      const overdue = goal.kind === 'task' && !goal.achieved_on && rev.recurrence.type === 'once' && rev.recurrence.date < day;
      const undated = goal.kind === 'task' && rev.recurrence.type === 'none' && !goal.achieved_on;
      if (result.state === 'off' && !overdue && !undated) continue;
      const week = weekResult(f, day);
      const counts = result.state !== 'excused' && !(week?.met && result.state !== 'done') && !undated;
      actions.push({ f, result: overdue || undated ? { ...result, state: 'open' } : result, week, streak: streak(f, day), overdue, counts, worship: faith.has(goal.category_id ?? '') });
    }
    const total = actions.filter(a => a.counts), done = total.filter(a => a.result.state === 'done');
    // Acts of worship are left out of the lights: they are never turned into a game reward.
    const t = total.filter(a => !a.worship), d = t.filter(a => a.result.state === 'done');
    return { actions, done: done.length, total: total.length, lit: t.length ? Math.max(d.length ? 1 : 0, Math.floor((d.length / t.length) * 8)) : 0 };
  }, [all, categories, day]);
}
export const timesOfDay: { id: TimeOfDay; name: string }[] = [{ id: 'morning', name: 'Morning' }, { id: 'afternoon', name: 'Afternoon' }, { id: 'evening', name: 'Evening' }, { id: 'anytime', name: 'Any time' }];
export { addDays };
