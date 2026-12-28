import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';
import type { GoalInput } from '@/data/actions';
import { useTable } from '@/data/records';
import { addDays, today, weekday } from '@/domain/dates';
import { wouldLoop } from '@/domain/tracking';
import type { Goal, Recurrence } from '@/domain/types';
import { space, swatch, useTheme } from '@/theme';
import { Button, Chip, Choices, Field, Press, T, Toggle, Wrap } from '@/ui';
import { timesOfDay, useCategories } from './useDay';

const number = (what: string) => z.string().trim().refine(v => { const n = Number(v.replace(',', '.')); return v !== '' && Number.isFinite(n) && Math.abs(n) < 1e9; }, `Enter ${what} as a number`);
const schema = z.object({
  title: z.string().trim().min(1, 'Give it a name').max(120, 'Use 120 characters or fewer'),
  target: number('the target').refine(v => Number(v.replace(',', '.')) > 0, 'The target has to be more than zero'),
  start: number('the starting point'), unit: z.string().trim().max(20, 'Use 20 characters or fewer'), why: z.string().max(500, 'Use 500 characters or fewer'),
});
const num = (v: string) => Math.round(Number(v.replace(',', '.')) * 100) / 100;
const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function GoalForm({ initial, editing, submit, onSubmit }: { initial: GoalInput; editing?: Goal; submit: string; onSubmit: (g: GoalInput) => void }) {
  const { c, dark } = useTheme();
  const categories = useCategories().filter(x => !x.archived_at);
  const routines = useTable('routines');
  const goals = useTable('goals');
  const [g, setG] = useState(initial);
  const [more, setMore] = useState(!!(initial.parent_id || initial.why || initial.routine_id));
  const set = (p: Partial<GoalInput>) => setG(x => ({ ...x, ...p }));
  const { control, handleSubmit } = useForm({ resolver: zodResolver(schema), defaultValues: { title: initial.title, target: String(initial.target), start: String(initial.start_value), unit: initial.unit ?? '', why: initial.why ?? '' } });
  const parents = useMemo(() => goals.filter(x => !x.archived_at && x.kind !== 'task' && x.id !== editing?.id && !(editing && wouldLoop(goals, editing.id, x.id))), [goals, editing]);
  const rec = g.recurrence, numeric = g.tracking !== 'check';
  const field = (name: 'title' | 'target' | 'start' | 'unit' | 'why', label: string, props: object = {}) => <Controller control={control} name={name} render={({ field: f, fieldState }) => <Field label={label} value={f.value} onChangeText={f.onChange} onBlur={f.onBlur} error={fieldState.error?.message} {...props} />} />;
  const schedule = (type: Recurrence['type']) => {
    const next: Record<Recurrence['type'], Recurrence> = { none: { type: 'none' }, once: { type: 'once', date: today() }, daily: { type: 'daily' }, weekdays: { type: 'weekdays', days: [weekday(today())] }, per_week: { type: 'per_week', times: 3 }, every_n_days: { type: 'every_n_days', n: 2 }, monthly: { type: 'monthly', day: +today().slice(8) } };
    set({ recurrence: next[type] });
  };
  const save = handleSubmit(v => onSubmit({ ...g, title: v.title.trim(), why: v.why.trim() || null, target: numeric ? num(v.target) : 1, start_value: g.kind === 'outcome' ? num(v.start) : 0, unit: numeric ? v.unit.trim() || null : null }));
  const stepper = (value: number, min: number, max: number, change: (n: number) => void, text: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <Button title="Less" kind="quiet" disabled={value <= min} onPress={() => change(value - 1)} /><T v="strong" style={{ minWidth: 120, textAlign: 'center' }} role="status">{text}</T><Button title="More" kind="quiet" disabled={value >= max} onPress={() => change(value + 1)} />
    </View>
  );
  return (
    <View style={{ gap: space.xl }}>
      {field('title', 'What do you want to do?', { placeholder: g.kind === 'outcome' ? 'Five unassisted pull-ups' : g.kind === 'task' ? 'Book the dentist' : 'Go to the gym', autoFocus: !editing })}
      {!editing ? <Choices label="What kind of goal is it?" value={g.kind} onChange={kind => set({ kind, tracking: kind === 'outcome' ? 'measure' : 'check', horizon: kind === 'outcome' ? 'year' : 'none', recurrence: kind === 'habit' ? { type: 'daily' } : kind === 'task' ? { type: 'once', date: today() } : { type: 'none' } })}
        options={[{ value: 'habit', label: 'Something I repeat' }, { value: 'task', label: 'Something to do once' }, { value: 'outcome', label: 'A result to reach' }]} /> : null}
      <View style={{ gap: space.s }} role="radiogroup" aria-label="Area"><T v="label">Area</T><Wrap>{categories.map(x => <Chip key={x.id} label={x.name} icon={x.icon} color={swatch(x.color, dark)} selected={g.category_id === x.id} onPress={() => set({ category_id: g.category_id === x.id ? null : x.id })} />)}</Wrap></View>

      {g.kind === 'habit' ? <View style={{ gap: space.m }}>
        <Choices label="How often?" value={rec.type} onChange={schedule} options={[{ value: 'daily', label: 'Every day' }, { value: 'per_week', label: 'Times a week' }, { value: 'weekdays', label: 'Certain days' }, { value: 'every_n_days', label: 'Every few days' }, { value: 'monthly', label: 'Monthly' }]} />
        {rec.type === 'per_week' ? stepper(rec.times, 1, 7, times => set({ recurrence: { type: 'per_week', times } }), rec.times === 1 ? 'Once a week' : `${rec.times} times a week`) : null}
        {rec.type === 'every_n_days' ? stepper(rec.n, 2, 60, n => set({ recurrence: { type: 'every_n_days', n } }), `Every ${rec.n} days`) : null}
        {rec.type === 'monthly' ? stepper(rec.day, 1, 31, day => set({ recurrence: { type: 'monthly', day } }), `On day ${rec.day}`) : null}
        {rec.type === 'weekdays' ? <Wrap gap={6}>{dayNames.map((n, i) => { const d = i + 1, on = rec.days.includes(d); return <Chip key={n} role="checkbox" label={n} selected={on} onPress={() => { const days = on ? rec.days.filter(x => x !== d) : [...rec.days, d]; if (days.length) set({ recurrence: { type: 'weekdays', days } }); }} />; })}</Wrap> : null}
      </View> : null}
      {g.kind === 'task' ? <Choices label="When?" value={rec.type === 'once' ? (rec.date === today() ? 'today' : rec.date === addDays(today(), 1) ? 'tomorrow' : rec.date === addDays(today(), 7) ? 'week' : 'other') : 'someday'} onChange={v => set({ recurrence: v === 'someday' ? { type: 'none' } : { type: 'once', date: v === 'today' ? today() : addDays(today(), v === 'tomorrow' ? 1 : 7) } })}
        options={[{ value: 'today', label: 'Today' }, { value: 'tomorrow', label: 'Tomorrow' }, { value: 'week', label: 'In a week' }, { value: 'someday', label: 'No date' }]} /> : null}

      {!editing ? <Choices label="How do you want to track it?" value={g.tracking} onChange={tracking => set({ tracking })} options={g.kind === 'outcome'
        ? [{ value: 'measure', label: 'My latest result' }, { value: 'count', label: 'A growing count' }, { value: 'amount', label: 'Money added up' }]
        : [{ value: 'check', label: 'Just tick it' }, { value: 'count', label: 'Count' }, { value: 'duration', label: 'Minutes' }, { value: 'amount', label: 'Money' }]} /> : null}
      {numeric ? <View style={{ flexDirection: 'row', gap: space.m }}>
        <View style={{ flex: 1 }}>{field('target', g.kind === 'outcome' ? 'Target' : 'Daily target', { keyboardType: 'decimal-pad' })}</View>
        <View style={{ flex: 1 }}>{field('unit', 'Unit', { placeholder: g.tracking === 'duration' ? 'minutes' : g.tracking === 'amount' ? 'CAD' : 'pages' })}</View>
      </View> : null}
      {g.kind === 'outcome' && g.tracking === 'measure' ? field('start', 'Where are you starting from?', { keyboardType: 'decimal-pad' }) : null}
      {editing ? <T v="small" color={c.soft}>A new target or schedule applies from today. Your past days keep the target they had.</T> : null}

      <Press onPress={() => setMore(!more)} expanded={more} label={more ? 'Fewer options' : 'More options'}><T v="label" color={c.accent}>{more ? 'Fewer options' : 'More options'}</T></Press>
      {more ? <>
        {g.kind !== 'outcome' ? <Choices label="Time of day" value={g.time_of_day} onChange={time_of_day => set({ time_of_day })} options={timesOfDay.map(t => ({ value: t.id, label: t.name }))} /> : null}
        {g.kind === 'habit' && routines.length ? <Choices label="Routine" value={g.routine_id ?? ''} onChange={v => set({ routine_id: v || null })} options={[{ value: '', label: 'None' }, ...routines.map(r => ({ value: r.id, label: r.name }))]} /> : null}
        {g.kind !== 'task' ? <Choices label="Time frame" value={g.horizon} onChange={horizon => set({ horizon })} options={[{ value: 'none', label: 'Open' }, { value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }, { value: 'quarter', label: 'This quarter' }, { value: 'year', label: 'This year' }, { value: 'life', label: 'Life vision' }]} /> : null}
        {parents.length ? <Choices label="Part of a bigger goal" value={g.parent_id ?? ''} onChange={v => set({ parent_id: v || null })} options={[{ value: '', label: 'None' }, ...parents.map(x => ({ value: x.id, label: x.title }))]} /> : null}
        {field('why', 'Why does it matter to you?', { multiline: true })}
        <Toggle label="Put it first" help="Shows at the top of the Priority view." value={g.is_priority} onChange={is_priority => set({ is_priority })} />
      </> : null}
      <Button title={submit} onPress={() => void save()} />
    </View>
  );
}
export const blankGoal: GoalInput = { title: '', why: null, category_id: null, parent_id: null, routine_id: null, kind: 'habit', horizon: 'none', tracking: 'check', time_of_day: 'anytime', is_priority: false, recurrence: { type: 'daily' }, target: 1, start_value: 0, unit: null };
