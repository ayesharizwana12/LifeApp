import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addDays, format, weekStart } from '@/domain/dates';
import { consistency, dayResult, streak } from '@/domain/tracking';
import { Heat } from '@/features/Heat';
import { useCategories, useFacts, useToday } from '@/features/useDay';
import { radius, space, swatch, useTheme } from '@/theme';
import { Bar, Choices, Empty, Icon, Panel, Press, Row, Screen, Section, T, Tabs } from '@/ui';

const spans = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '365', label: 'A year' }] as const;
export default function Insights() {
  const { c, dark } = useTheme();
  const router = useRouter();
  const day = useToday();
  const all = useFacts();
  const categories = useCategories();
  const [span, setSpan] = useState<'7' | '30' | '365'>('30');
  const [area, setArea] = useState('');
  const habits = useMemo(() => all.filter(f => f.goal.kind === 'habit' && !f.goal.archived_at && (!area || f.goal.category_id === area)), [all, area]);
  const from = addDays(day, 1 - Number(span));
  const rows = useMemo(() => habits.map(f => ({ f, con: consistency(f, from, day, day), st: streak(f, day) })), [habits, from, day]);
  const done = rows.reduce((s, r) => s + r.con.done, 0), expected = rows.reduce((s, r) => s + r.con.expected, 0), excused = rows.reduce((s, r) => s + r.con.excused, 0);
  const percent = expected ? Math.round((done / expected) * 100) : null;
  const counts = useMemo(() => { const m = new Map<string, number>(); for (const f of habits) for (const d of f.byDay?.keys() ?? []) if (dayResult(f, d).state === 'done') m.set(d, (m.get(d) ?? 0) + 1); return m; }, [habits]);
  const max = Math.max(1, ...counts.values());
  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => { const s = addDays(weekStart(day), (i - 7) * 7); return { s, n: Array.from({ length: 7 }, (_, d) => counts.get(addDays(s, d)) ?? 0).reduce((a, b) => a + b, 0) }; }), [counts, day]);
  const top = Math.max(1, ...weeks.map(w => w.n));
  const used = categories.filter(x => all.some(f => f.goal.category_id === x.id && f.goal.kind === 'habit' && !f.goal.archived_at));
  return (
    <Screen back title="Insights">
      <Tabs value={span} onChange={setSpan} options={spans} />
      {used.length > 1 ? <Choices label="Area" value={area} onChange={setArea} options={[{ value: '', label: 'Everything' }, ...used.map(x => ({ value: x.id, label: x.name, icon: x.icon }))]} /> : null}
      {!habits.length ? <Empty title="Nothing to show yet" body="Insights grow from the habits you log. Add one and come back in a few days." action="Add a habit" onAction={() => router.push('/goal/new')} /> : <>
        <View style={{ gap: space.m }}>
          <T v="title">{percent == null ? 'Your first days are still ahead' : `You kept ${percent}% of what you planned`}</T>
          {percent != null ? <Bar percent={percent} label="Kept" /> : null}
          <T v="small" color={c.soft}>{`${done} completed out of ${expected} planned.${excused ? ` ${excused} excused, not counted.` : ''} An unfinished today and an unfinished week are left out until they end. Acts of worship logged under Salah are not measured here.`}</T>
        </View>
        <Section title="Completed each week">
          <View role="img" aria-label={`Completed actions per week: ${weeks.map(w => `${format(w.s, { month: 'short', day: 'numeric' })} ${w.n}`).join(', ')}`} style={{ flexDirection: 'row', gap: space.s, alignItems: 'flex-end' }}>
            {weeks.map(w => <View key={w.s} style={{ flex: 1, alignItems: 'center', gap: 4 }}><T v="small" color={c.soft}>{w.n || ''}</T><View style={{ width: '70%', maxWidth: 34, height: Math.max(3, (w.n / top) * 96), borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: w.n ? c.lamp : c.line }} /><T v="small" color={c.soft} style={{ fontSize: 11 }} numberOfLines={1}>{format(w.s, { month: 'short', day: 'numeric' })}</T></View>)}
          </View>
        </Section>
        <Section title="Sixteen weeks"><Heat day={day} level={d => (counts.get(d) ? counts.get(d)! / max : null)} describe={`Calendar of completed actions. Busiest day: ${max}.`} /></Section>
        <Section title="Habit by habit"><Panel>{rows.map((r, i) => <Row key={r.f.goal.id} title={r.f.goal.title} detail={`${r.con.done} of ${r.con.expected}. Run: ${r.st.current} ${r.st.unit}s, best ${r.st.best}`} right={<T v="strong">{r.con.percent == null ? '' : `${r.con.percent}%`}</T>} last={i === rows.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: r.f.goal.id } })} />)}</Panel></Section>
        {!area && used.length > 1 ? <Section title="By area"><View style={{ gap: space.m }}>{used.map(x => {
          const mine = rows.filter(r => r.f.goal.category_id === x.id), e = mine.reduce((s, r) => s + r.con.expected, 0), p = e ? Math.round((mine.reduce((s, r) => s + r.con.done, 0) / e) * 100) : 0;
          return <Press key={x.id} label={`${x.name}, ${p}%`} onPress={() => setArea(x.id)} style={{ gap: 6 }}><View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}><Icon name={x.icon} size={18} color={swatch(x.color, dark)} /><T style={{ flex: 1 }}>{x.name}</T><T v="strong">{e ? `${p}%` : 'Too early'}</T></View><View style={{ height: 6, borderRadius: radius.round, backgroundColor: c.sunken }}><View style={{ height: 6, borderRadius: radius.round, width: `${p}%`, backgroundColor: swatch(x.color, dark) }} /></View></Press>;
        })}</View></Section> : null}
      </>}
    </Screen>
  );
}
