import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { deleteEntry, deleteGoal, editEntry, logValue, setGoal, toggle } from '@/data/actions';
import { useRecords } from '@/data/records';
import { useMyShares } from '@/data/social';
import { addDays, format } from '@/domain/dates';
import { consistency, dayResult, describeRecurrence, outcome, revisionOn, streak, weekResult } from '@/domain/tracking';
import type { Entry } from '@/domain/types';
import { amount, LogAmount } from '@/features/ActionRow';
import { goalLevel, Heat } from '@/features/Heat';
import { useCategories, useFacts, useToday } from '@/features/useDay';
import { space, useTheme } from '@/theme';
import { Bar, Button, Confirm, Empty, Field, IconButton, Panel, Press, Row, Screen, Section, T, useToast } from '@/ui';

export default function GoalDetail() {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const day = useToday();
  const all = useFacts();
  const categories = useCategories();
  const account = useRecords(s => s.mode === 'account');
  const shares = useMyShares(id);
  const [logDay, setLogDay] = useState(day);
  const [showAll, setShowAll] = useState(false);
  const f = all.find(x => x.goal.id === id);
  if (!f) return <Screen back><Empty title="This goal is gone" body="It may have been deleted on another device." /></Screen>;
  const { goal } = f, rev = revisionOn(f.revisions, day), numeric = goal.tracking !== 'check';
  const o = outcome(f, day), st = streak(f, day), con = consistency(f, addDays(day, -29), day, day), week = weekResult(f, day);
  const children = all.filter(x => x.goal.parent_id === id), parent = all.find(x => x.goal.id === goal.parent_id);
  const category = categories.find(x => x.id === goal.category_id);
  const history = [...f.entries].sort((a, b) => `${b.local_date}${b.occurred_at}`.localeCompare(`${a.local_date}${a.occurred_at}`));
  const outcomeGoal = goal.kind === 'outcome';
  const log = (v: number) => { const undo = logValue(goal, logDay, v); toast(`${goal.tracking === 'measure' ? 'Recorded' : 'Added'} ${amount(v, rev?.unit ?? null)}`, undo); };
  const days = [0, 1, 2].map(n => addDays(day, -n));

  return (
    <Screen back title={goal.title} right={<View style={{ flexDirection: 'row' }}>{account ? <IconButton icon="share" label="Share with a circle" onPress={() => router.push({ pathname: '/goal/share', params: { id } })} /> : null}<IconButton icon="edit" label="Edit goal" onPress={() => router.push({ pathname: '/goal/edit', params: { id } })} /></View>}>
      <View style={{ gap: space.xs, marginTop: -space.m }}>
        <T color={c.soft}>{[category?.name, goal.kind === 'habit' && rev ? describeRecurrence(rev.recurrence) : null].filter(Boolean).join(', ')}</T>
        {goal.why ? <T>{goal.why}</T> : null}
        <T v="small" color={c.soft}>{shares.data?.length ? `Shared with ${shares.data.length} ${shares.data.length === 1 ? 'circle' : 'circles'}` : 'Only you can see this goal'}</T>
      </View>

      {outcomeGoal ? <View style={{ gap: space.m }}>
        <T v="title">{amount(o.value, null)} of {amount(o.target, o.unit)}</T><Bar percent={o.percent} label="Progress" />
        {o.reached && !goal.achieved_on ? <Button title="Mark as reached" icon="check" onPress={() => toast('You reached it', setGoal(goal, { achieved_on: day }))} /> : null}
        {goal.achieved_on ? <T color={c.good}>Reached on {format(goal.achieved_on, { month: 'long', day: 'numeric', year: 'numeric' })}</T> : null}
        {children.some(x => x.goal.kind === 'habit') ? <T v="small" color={c.soft}>Linked habits show your practice. Only results you record here move this bar.</T> : null}
      </View> : goal.kind === 'habit' ? <Panel>
        {week ? <Row title="This week" right={<T v="strong">{week.done} of {week.target}</T>} /> : null}
        <Row title="Current run" right={<T v="strong">{st.current} {st.unit}{st.current === 1 ? '' : 's'}</T>} />
        <Row title="Best run" right={<T v="strong">{st.best} {st.unit}{st.best === 1 ? '' : 's'}</T>} />
        <Row title="Kept in the last 30 days" detail={con.expected ? `${con.done} of ${con.expected} planned${con.excused ? `, ${con.excused} excused and not counted` : ''}` : 'Not enough days yet'} right={con.percent != null ? <T v="strong">{con.percent}%</T> : undefined} last />
      </Panel> : null}

      {!goal.archived_at ? numeric || outcomeGoal ? <Section title={goal.tracking === 'measure' ? 'Record a result' : 'Add progress'}>
        <View style={{ flexDirection: 'row', gap: space.l }} role="radiogroup" aria-label="Day">{days.map((d, i) => <Press key={d} role="radio" checked={d === logDay} label={i === 0 ? 'Today' : format(d, { weekday: 'long' })} onPress={() => setLogDay(d)}><T v="label" color={d === logDay ? c.accent : c.soft} style={d === logDay && { textDecorationLine: 'underline' }}>{i === 0 ? 'Today' : format(d, { weekday: 'long' })}</T></Press>)}</View>
        <LogAmount unit={rev?.unit ?? null} suggestions={[]} onLog={log} />
      </Section> : <Section title="The last seven days">
        <View style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: 7 }, (_, i) => addDays(day, i - 6)).map(d => {
          const s = dayResult(f, d).state;
          return <Press key={d} role="checkbox" checked={s === 'done'} label={format(d, { weekday: 'long', month: 'long', day: 'numeric' })} onPress={() => toast(s === 'done' ? 'Day reopened' : 'Day completed', toggle(goal, d))} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <T v="small" color={c.soft}>{format(d, { weekday: 'narrow' })}</T>
            <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: s === 'done' ? c.lamp : c.line, borderStyle: s === 'excused' ? 'dashed' : 'solid', backgroundColor: s === 'done' ? c.lamp : 'transparent' }}><T v="small" color={s === 'done' ? '#1B1408' : c.soft}>{+d.slice(8)}</T></View>
          </Press>;
        })}</View>
      </Section> : null}

      {goal.kind === 'habit' ? <Section title="Sixteen weeks"><Heat day={day} level={goalLevel(f)} describe={`Calendar of the last sixteen weeks. ${con.done} completed in the last 30 days.`} /></Section> : null}
      {children.length || parent || goal.kind !== 'task' ? <Section title="Connected goals" action={goal.kind !== 'task' ? 'Add a step' : undefined} onAction={() => router.push({ pathname: '/goal/new', params: { parent: id } })}>
        {children.length || parent ? <Panel>{[...(parent ? [parent] : []), ...children].map((x, i, l) => <Row key={x.goal.id} icon={x === parent ? 'up' : 'down'} title={x.goal.title} detail={x === parent ? 'This is part of it' : x.goal.kind === 'outcome' ? `${outcome(x, day).percent}%` : 'A step towards this'} last={i === l.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: x.goal.id } })} />)}</Panel> : <T color={c.soft}>Break this into habits or smaller results.</T>}
      </Section> : null}

      <Section title="History">
        {history.length ? <Panel>{(showAll ? history : history.slice(0, 8)).map((e, i, l) => <EntryRow key={e.id} e={e} unit={rev?.unit ?? null} numeric={numeric} last={i === l.length - 1} />)}</Panel> : <T color={c.soft}>What you log appears here, and you can correct it later.</T>}
        {history.length > 8 ? <Press onPress={() => setShowAll(!showAll)} label={showAll ? 'Show less' : `Show all ${history.length}`}><T v="label" color={c.accent}>{showAll ? 'Show less' : `Show all ${history.length}`}</T></Press> : null}
      </Section>

      <View style={{ gap: space.m }}>
        <Button title={goal.archived_at ? 'Bring back' : 'Archive'} kind="quiet" onPress={() => { toast(goal.archived_at ? `${goal.title} is active again` : `${goal.title} is archived with its history`, setGoal(goal, { archived_at: goal.archived_at ? null : new Date().toISOString() })); if (!goal.archived_at) router.back(); }} />
        <Confirm title="Delete goal" body="This removes the goal and its history from all your devices and circles. Archive it instead if you may want it back." action="Delete" onConfirm={() => { toast(`${goal.title} is deleted`, deleteGoal(goal)); router.back(); }} />
      </View>
    </Screen>
  );
}

function EntryRow({ e, unit, numeric, last }: { e: Entry; unit: string | null; numeric: boolean; last: boolean }) {
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [value, setValue] = useState(String(e.value));
  const [note, setNote] = useState(e.note ?? '');
  const n = Number(value.replace(',', '.'));
  if (!edit) return <Row title={format(e.local_date, { weekday: 'short', month: 'short', day: 'numeric' })} detail={e.note} last={last} right={<View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="strong">{e.status === 'excused' ? 'Excused' : numeric ? amount(e.value, unit) : 'Done'}</T><IconButton icon="edit" label="Correct this entry" onPress={() => setEdit(true)} /></View>} />;
  return (
    <View style={{ paddingVertical: space.m, gap: space.m }}>
      {numeric && e.status === 'done' ? <Field label="Amount" value={value} onChangeText={setValue} keyboardType="decimal-pad" error={Number.isFinite(n) && value ? undefined : 'Enter a number'} /> : null}
      <Field label="Note" value={note} onChangeText={setNote} maxLength={1000} multiline />
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <Button title="Delete" kind="danger" style={{ flex: 1 }} onPress={() => toast('Entry deleted', deleteEntry(e))} />
        <Button title="Save" style={{ flex: 1 }} disabled={!Number.isFinite(n)} onPress={() => { toast('Entry corrected', editEntry(e, { value: Math.round(n * 100) / 100, note: note.trim() || null })); setEdit(false); }} />
      </View>
    </View>
  );
}
