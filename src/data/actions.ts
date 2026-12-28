import { randomUUID } from 'expo-crypto';
import { deviceTimezone, today, type Day } from '@/domain/dates';
import { categorySeeds, type GoalTemplate } from '@/domain/defaults';
import { checkId, excuseId, prayerId, questId, revisionId } from '@/domain/ids';
import { isComplete, nextPlace, pathwayById, planPassage, startPlace, stepsFor } from '@/domain/quran';
import { dayResult, facts, revisionOn, type GoalFacts } from '@/domain/tracking';
import type { Category, Entry, Goal, GoalRevision, PrayerStatus, QuestStep, QuranSession, Recurrence, Routine, Worship } from '@/domain/types';
import { preferencesOf, remove, rowsOf, setPreferences, useRecords, write, type Change } from './records';

const state = () => useRecords.getState().rows;
const strip = <R extends { user_id: string; updated_at: string }>({ user_id: _u, updated_at: _t, ...r }: R) => r;
const stripPartial = <R extends object>(r: R) => { const { user_id: _u, updated_at: _t, ...rest } = r as R & { user_id?: string; updated_at?: string }; return rest; };

export function factsFor(goal: Goal): GoalFacts {
  const rows = state();
  return facts(goal, rowsOf(rows, 'goal_revisions').filter(r => r.goal_id === goal.id), rowsOf(rows, 'entries').filter(e => e.goal_id === goal.id));
}

export interface GoalInput {
  title: string; why: string | null; category_id: string | null; parent_id: string | null; routine_id: string | null;
  kind: Goal['kind']; horizon: Goal['horizon']; tracking: Goal['tracking']; time_of_day: Goal['time_of_day']; is_priority: boolean;
  recurrence: Recurrence; target: number; start_value: number; unit: string | null;
}
export function createGoal(input: GoalInput, from: Day = today()): string {
  const id = randomUUID();
  const { recurrence, target, start_value, unit, ...goal } = input;
  write([
    { table: 'goals', row: { id, ...goal, sort: Date.now() % 1e9, achieved_on: null, archived_at: null } },
    { table: 'goal_revisions', row: { id: revisionId(id, from), goal_id: id, effective_from: from, recurrence, target, start_value, unit } },
  ]);
  return id;
}
/** Changing the schedule or target starts a new version today. Everything before today keeps its old target. */
export function updateGoal(goal: Goal, input: GoalInput) {
  const { recurrence, target, start_value, unit, ...fields } = input;
  const day = today();
  const current = revisionOn(factsFor(goal).revisions, day);
  const changes: Change[] = [{ table: 'goals', row: { ...strip(goal), ...fields } }];
  const same = current && JSON.stringify(current.recurrence) === JSON.stringify(recurrence) && current.target === target && current.unit === unit && current.start_value === start_value;
  if (!same) changes.push({ table: 'goal_revisions', row: { id: revisionId(goal.id, day), goal_id: goal.id, effective_from: day, recurrence, target, start_value, unit } });
  return write(changes);
}
export const setGoal = (goal: Goal, patch: Partial<Goal>) => write([{ table: 'goals', row: { ...strip(goal), ...patch } }]);
export function deleteGoal(goal: Goal) {
  const children = rowsOf(state(), 'goals').filter(g => g.parent_id === goal.id);
  return write([
    ...children.map((c): Change => ({ table: 'goals', row: { ...strip(c), parent_id: null } })),
    { table: 'goals', row: { ...strip(goal), deleted_at: new Date().toISOString() } },
  ]);
}

const newEntry = (goal: Goal, day: Day, e: Partial<Entry>): Change => ({
  table: 'entries', row: { id: randomUUID(), goal_id: goal.id, local_date: day, status: 'done', value: 1, note: null, occurred_at: new Date().toISOString(), timezone: deviceTimezone(), ...e },
});
/** One tap. Finishes the day's action, or clears it if it was already finished. */
export function toggle(goal: Goal, day: Day) {
  const f = factsFor(goal);
  const r = dayResult(f, day);
  if (r.state === 'done') return clearDay(goal, day);
  const changes: Change[] = [];
  const excused = state().entries[excuseId(goal.id, day)];
  if (excused && !excused.deleted_at) changes.push({ table: 'entries', row: { ...strip(excused), deleted_at: new Date().toISOString() } });
  if (goal.tracking === 'check') changes.push(newEntry(goal, day, { id: checkId(goal.id, day) }));
  else changes.push(newEntry(goal, day, { value: Math.round((r.target - r.value) * 100) / 100 }));
  if (goal.kind === 'task') changes.push({ table: 'goals', row: { ...strip(goal), achieved_on: day } });
  return write(changes);
}
function clearDay(goal: Goal, day: Day) {
  const done = factsFor(goal).entries.filter(e => e.local_date === day);
  const at = new Date().toISOString();
  const changes: Change[] = done.map(e => ({ table: 'entries', row: { ...strip(e), deleted_at: at } }));
  if (goal.kind === 'task') changes.push({ table: 'goals', row: { ...strip(goal), achieved_on: null } });
  return write(changes);
}
export const logValue = (goal: Goal, day: Day, value: number, note: string | null = null) => write([newEntry(goal, day, { value, note })]);
export const editEntry = (e: Entry, patch: Pick<Entry, 'value' | 'note'>) => write([{ table: 'entries', row: { ...strip(e), ...patch } }]);
export const deleteEntry = (e: Entry) => remove('entries', [e]);
export function excuse(goal: Goal, day: Day) {
  const id = excuseId(goal.id, day), old = state().entries[id];
  if (old && !old.deleted_at) return remove('entries', [old]);
  return write([newEntry(goal, day, { id, status: 'excused', value: 0 })]);
}
export function reschedule(goal: Goal, day: Day) {
  const rev = revisionOn(factsFor(goal).revisions, day);
  if (!rev) return () => {};
  return write([{ table: 'goal_revisions', row: { ...strip(rev), recurrence: { type: 'once', date: day } } }]);
}
/** Finishes everything still open in a routine with one tap, and undoes it with one tap. */
export function completeAll(goals: Goal[], day: Day) {
  const undos = goals.filter(g => dayResult(factsFor(g), day).state !== 'done').map(g => toggle(g, day));
  return () => undos.reverse().forEach(u => u());
}

export function saveCategory(c: Partial<Category> & Pick<Category, 'name' | 'icon' | 'color' | 'is_sensitive'>): string {
  const id = c.id ?? randomUUID();
  write([{ table: 'categories', row: { template: null, sort: rowsOf(state(), 'categories').length, archived_at: null, ...stripPartial(c), id } }]);
  return id;
}
export function reorderCategories(ordered: Category[]) {
  const moved = ordered.map((c, i) => ({ c, i })).filter(({ c, i }) => c.sort !== i);
  return write(moved.map(({ c, i }) => ({ table: 'categories', row: { ...strip(c), sort: i } })));
}
export function saveRoutine(r: Partial<Routine> & Pick<Routine, 'name' | 'time_of_day'>): string {
  const id = r.id ?? randomUUID();
  write([{ table: 'routines', row: { sort: rowsOf(state(), 'routines').length, ...stripPartial(r), id } }]);
  return id;
}
export function deleteRoutine(r: Routine) {
  const members = rowsOf(state(), 'goals').filter(g => g.routine_id === r.id);
  return write([...members.map((g): Change => ({ table: 'goals', row: { ...strip(g), routine_id: null } })), { table: 'routines', row: { ...strip(r), deleted_at: new Date().toISOString() } }]);
}

export function finishOnboarding(picked: { templates: string[]; goals: GoalTemplate[]; preferences: Parameters<typeof setPreferences>[0] }) {
  const day = today();
  const changes: Change[] = [];
  const ids = new Map<string, string>();
  const wanted = categorySeeds.filter(c => picked.templates.includes(c.template) || picked.goals.some(g => g.category === c.template));
  wanted.forEach((c, i) => {
    const id = randomUUID();
    ids.set(c.template, id);
    changes.push({ table: 'categories', row: { id, name: c.name, icon: c.icon, color: c.color, template: c.template, is_sensitive: c.is_sensitive, sort: i, archived_at: null } });
  });
  picked.goals.forEach((g, i) => {
    const id = randomUUID();
    changes.push({ table: 'goals', row: { id, title: g.title, why: null, category_id: ids.get(g.category) ?? null, parent_id: null, routine_id: null, kind: g.kind, horizon: g.kind === 'outcome' ? 'year' : 'none', tracking: g.tracking, time_of_day: g.time_of_day, is_priority: false, sort: i, achieved_on: null, archived_at: null } });
    changes.push({ table: 'goal_revisions', row: { id: revisionId(id, day), goal_id: id, effective_from: day, recurrence: g.recurrence, target: g.target, start_value: 0, unit: g.unit } });
  });
  if (changes.length) write(changes);
  setPreferences({ ...picked.preferences, onboarded: true });
}

export function logPrayer(day: Day, prayer: Worship, status: PrayerStatus | null) {
  const { userId } = useRecords.getState();
  const id = prayerId(userId!, day, prayer), old = state().prayer_logs[id];
  if (status === null) return old ? remove('prayer_logs', [old]) : () => {};
  return write([{ table: 'prayer_logs', row: { id, local_date: day, prayer, status } }]);
}
export function logPrayers(day: Day, prayers: readonly Worship[], status: PrayerStatus | null) {
  const undos = prayers.map(p => logPrayer(day, p, status));
  return () => undos.forEach(u => u());
}

/** Today's session: an unfinished one is resumed, however many days ago it was opened. */
export function openQuest(day: Day): QuranSession | null {
  const { quran } = preferencesOf(state());
  return rowsOf(state(), 'quran_sessions').filter(s => s.pathway === quran.pathway && !s.completed_at).sort((a, b) => b.local_date.localeCompare(a.local_date))[0]
    ?? rowsOf(state(), 'quran_sessions').filter(s => s.pathway === quran.pathway && s.local_date === day).sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? ''))[0] ?? null;
}
export function startQuest(day: Day): string {
  const { userId } = useRecords.getState();
  const { quran } = preferencesOf(state());
  const p = pathwayById(quran.pathway);
  const s = planPassage(p, quran.place[p.id] ?? startPlace(p), quran.minutes);
  const n = Object.values(state().quran_sessions).filter(x => x.local_date === day && x.pathway === p.id).length;
  const id = questId(userId!, day, p.id, n);
  write([{ table: 'quran_sessions', row: { id, local_date: day, pathway: p.id, minutes: quran.minutes, surah: s.surah, from_ayah: s.from, to_ayah: s.to, steps: stepsFor(quran.minutes), done_steps: [], answers: {}, reflection: null, completed_at: null } }]);
  return id;
}
export function advanceQuest(session: QuranSession, step: QuestStep, patch: Partial<Pick<QuranSession, 'answers' | 'reflection'>> = {}) {
  const done_steps = session.done_steps.includes(step) ? session.done_steps : [...session.done_steps, step];
  const finished = isComplete({ steps: session.steps, done_steps });
  const undo = write([{ table: 'quran_sessions', row: { ...strip(session), ...patch, done_steps, completed_at: session.completed_at ?? (finished ? new Date().toISOString() : null) } }]);
  if (finished && !session.completed_at) {
    const { quran } = preferencesOf(state());
    setPreferences({ quran: { ...quran, place: { ...quran.place, [session.pathway]: nextPlace(pathwayById(session.pathway), session.surah, session.to_ayah) } } });
  }
  return undo;
}
export type { GoalRevision };
