import { addDays, daysBetween, daysInMonth, range, weekday, weekStart, type Day } from './dates';
import type { Entry, Goal, GoalRevision, Recurrence } from './types';

/** Everything the rules need to know about one goal. Entries must already exclude deleted rows. */
export interface GoalFacts { goal: Goal; revisions: GoalRevision[]; entries: Entry[]; byDay?: Map<Day, Entry[]> }

export function facts(goal: Goal, revisions: GoalRevision[], entries: Entry[]): GoalFacts {
  const byDay = new Map<Day, Entry[]>();
  for (const e of entries) { const l = byDay.get(e.local_date); if (l) l.push(e); else byDay.set(e.local_date, [e]); }
  return { goal, revisions, entries, byDay };
}

export function revisionOn(revisions: GoalRevision[], day: Day): GoalRevision | null {
  let best: GoalRevision | null = null;
  let first: GoalRevision | null = null;
  for (const r of revisions) {
    if (!first || r.effective_from < first.effective_from) first = r;
    if (r.effective_from <= day && (!best || r.effective_from > best.effective_from)) best = r;
  }
  return best ?? first;
}
export const startOf = (revisions: GoalRevision[]): Day | null =>
  revisions.reduce<Day | null>((m, r) => (!m || r.effective_from < m ? r.effective_from : m), null);

/** Whether a goal asks for something on this day. Weekly-frequency goals are open every day of the week. */
export function isDue(rec: Recurrence, day: Day, anchor: Day): boolean {
  if (rec.type === 'once') return rec.date === day;
  if (day < anchor) return false;
  switch (rec.type) {
    case 'none': return false;
    case 'daily': return true;
    case 'per_week': return true;
    case 'weekdays': return rec.days.includes(weekday(day));
    case 'every_n_days': return daysBetween(anchor, day) % rec.n === 0;
    // The 31st means the last day in shorter months, so the habit never skips February.
    case 'monthly': return +day.slice(8, 10) === Math.min(rec.day, daysInMonth(day));
  }
}

export type DayState = 'done' | 'partial' | 'open' | 'excused' | 'off';
export interface DayResult { state: DayState; value: number; target: number }

export function dayResult(f: GoalFacts, day: Day): DayResult {
  const rev = revisionOn(f.revisions, day);
  const anchor = startOf(f.revisions);
  const target = f.goal.tracking === 'check' ? 1 : (rev?.target ?? 1);
  if (!rev || !anchor) return { state: 'off', value: 0, target };
  let value = 0, excused = false;
  for (const e of f.byDay ? (f.byDay.get(day) ?? []) : f.entries) {
    if (e.local_date !== day) continue;
    if (e.status === 'excused') excused = true;
    else value += e.value;
  }
  value = round(value);
  if (value >= target) return { state: 'done', value, target };
  if (excused) return { state: 'excused', value, target };
  if (!isScheduled(f, day)) return { state: value > 0 ? 'partial' : 'off', value, target };
  return { state: value > 0 ? 'partial' : 'open', value, target };
}

export interface WeekResult { done: number; target: number; met: boolean; excusedDays: number }
/** For "four times a week" goals: which days does not matter, only how many. Excused days lower the bar. */
export function weekResult(f: GoalFacts, day: Day): WeekResult | null {
  const start = weekStart(day);
  const rev = revisionOn(f.revisions, addDays(start, 6));
  if (rev?.recurrence.type !== 'per_week') return null;
  let done = 0, excusedDays = 0;
  for (const d of range(start, addDays(start, 6))) {
    const s = dayResult(f, d).state;
    if (s === 'done') done++;
    else if (s === 'excused') excusedDays++;
  }
  const target = Math.min(rev.recurrence.times, 7 - excusedDays);
  return { done, target, met: done >= target, excusedDays };
}

export interface Streak { current: number; best: number; unit: 'day' | 'week' }
/** Days off and excused days neither extend nor break a streak. Today only counts once it is done. */
export function streak(f: GoalFacts, today: Day): Streak {
  const start = startOf(f.revisions);
  const weekly = revisionOn(f.revisions, today)?.recurrence.type === 'per_week';
  const unit = weekly ? 'week' : 'day';
  if (!start || start > today) return { current: 0, best: 0, unit };
  let run = 0, best = 0;
  if (weekly) {
    for (let w = weekStart(start); w <= today; w = addDays(w, 7)) {
      const r = weekResult(f, w);
      if (!r) continue;
      const thisWeek = w === weekStart(today);
      if (r.excusedDays === 7) continue;
      if (r.met) run++;
      else if (!thisWeek && !(start > w)) run = 0; // a week the goal began part-way through is not held against it
      best = Math.max(best, run);
    }
    return { current: run, best, unit };
  }
  for (const d of range(start, today)) {
    const s = dayResult(f, d).state;
    if (s === 'done') run++;
    else if ((s === 'open' || s === 'partial') && d !== today) run = isScheduled(f, d) ? 0 : run;
    best = Math.max(best, run);
  }
  return { current: run, best, unit };
}
function isScheduled(f: GoalFacts, d: Day): boolean {
  const rev = revisionOn(f.revisions, d), a = startOf(f.revisions);
  return !!rev && !!a && isDue(rev.recurrence, d, rev.recurrence.type === 'every_n_days' && rev.effective_from > a ? rev.effective_from : a);
}

export interface Consistency { done: number; expected: number; excused: number; percent: number | null }
/** Done out of what was asked. Excused days leave the denominator; an unfinished today is not counted against you. */
export function consistency(f: GoalFacts, from: Day, to: Day, today: Day): Consistency {
  let done = 0, expected = 0, excused = 0;
  const start = startOf(f.revisions);
  if (!start) return { done, expected, excused, percent: null };
  const end = to < today ? to : today;
  for (let d = from > start ? from : start; d <= end; d = addDays(d, 1)) {
    const rev = revisionOn(f.revisions, d);
    if (rev?.recurrence.type === 'per_week') {
      const r = weekResult(f, d)!;
      const last = addDays(weekStart(d), 6);
      const partial = weekStart(d) < start || last > end || weekStart(d) < from;
      excused += r.excusedDays;
      done += Math.min(r.done, r.target);
      // A week that is only partly inside the period cannot show a shortfall yet.
      expected += partial ? Math.min(r.done, r.target) : r.target;
      d = last;
      continue;
    }
    const s = dayResult(f, d).state;
    if (s === 'excused') excused++;
    else if (s === 'done') { done++; expected++; }
    else if (s !== 'off' && d !== today && isScheduled(f, d)) expected++;
  }
  return { done, expected, excused, percent: expected ? Math.round((done / expected) * 100) : null };
}

export interface OutcomeResult { value: number; start: number; target: number; percent: number; reached: boolean; unit: string | null }
/** Progress towards a result. Only its own measurements move it; finishing linked habits never does. */
export function outcome(f: GoalFacts, day: Day): OutcomeResult {
  const rev = revisionOn(f.revisions, day);
  const start = rev?.start_value ?? 0, target = rev?.target ?? 1;
  const seen = f.entries.filter(e => e.status === 'done' && e.local_date <= day);
  let value = start;
  if (f.goal.tracking === 'measure') {
    const last = seen.reduce<Entry | null>((m, e) => (!m || `${e.local_date}${e.occurred_at}` > `${m.local_date}${m.occurred_at}` ? e : m), null);
    if (last) value = last.value;
  } else value = start + seen.reduce((s, e) => s + e.value, 0);
  value = round(value);
  const span = target - start;
  const ratio = span === 0 ? (value >= target ? 1 : 0) : (value - start) / span;
  return { value, start, target, percent: Math.max(0, Math.min(100, Math.floor(ratio * 100))), reached: ratio >= 1, unit: rev?.unit ?? null };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** A goal may not end up inside itself. */
export function wouldLoop(goals: Pick<Goal, 'id' | 'parent_id'>[], id: string, parentId: string | null): boolean {
  const parent = new Map(goals.map(g => [g.id, g.parent_id]));
  const seen = new Set<string>();
  for (let p = parentId; p && !seen.has(p); p = parent.get(p) ?? null) { if (p === id) return true; seen.add(p); }
  return false;
}

const NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function describeRecurrence(r: Recurrence): string {
  switch (r.type) {
    case 'none': return 'No schedule';
    case 'once': return 'Once';
    case 'daily': return 'Every day';
    case 'per_week': return r.times === 1 ? 'Once a week' : `${r.times} times a week`;
    case 'every_n_days': return r.n === 1 ? 'Every day' : `Every ${r.n} days`;
    case 'monthly': return `Monthly, on day ${r.day}`;
    case 'weekdays': {
      const k = [...r.days].sort().join('');
      return k === '12345' ? 'Weekdays' : k === '67' ? 'Weekends' : k === '1234567' ? 'Every day' : [...r.days].sort((a, b) => a - b).map(d => NAMES[d]).join(', ');
    }
  }
}
