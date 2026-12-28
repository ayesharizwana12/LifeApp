import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { usePreferences } from '@/data/records';
import { addDays, daysBetween, format } from '@/domain/dates';
import { consistency, dayResult, outcome, streak } from '@/domain/tracking';
import { useCategories, useFacts, useToday } from '@/features/useDay';
import { Scene } from '@/scene/Scene';
import { space, swatch, useTheme } from '@/theme';
import { Bar, Button, Empty, Icon, Panel, Press, Row, Screen, Section, T } from '@/ui';

export default function Journey() {
  const { c, dark } = useTheme();
  const router = useRouter();
  const day = useToday();
  const all = useFacts();
  const p = usePreferences();
  const categories = useCategories();
  const year = day.slice(0, 4), first = `${year}-01-01`;
  const reached = useMemo(() => all.filter(f => f.goal.achieved_on).sort((a, b) => b.goal.achieved_on!.localeCompare(a.goal.achieved_on!)), [all]);
  const results = all.filter(f => f.goal.kind === 'outcome' && !f.goal.archived_at && !f.goal.achieved_on).map(f => ({ f, o: outcome(f, day) })).sort((a, b) => b.o.percent - a.o.percent);
  const runs = all.filter(f => f.goal.kind === 'habit' && !f.goal.archived_at).map(f => ({ f, s: streak(f, day), k: consistency(f, addDays(day, -29), day, day) })).filter(x => x.s.best >= 2).sort((a, b) => b.s.current - a.s.current).slice(0, 5);
  const done = useMemo(() => all.reduce((n, f) => n + [...(f.byDay?.keys() ?? [])].filter(d => d >= first && d <= day && dayResult(f, d).state === 'done').length, 0), [all, first, day]);
  const icon = (id: string | null) => { const x = categories.find(k => k.id === id); return { icon: x?.icon ?? 'target', iconColor: swatch(x?.color ?? 'slate', dark) }; };
  return (
    <Screen header={<Scene lit={Math.min(8, reached.length + 1)} height={230} />}>
      <View style={{ gap: space.s }}>
        <T v="hero">{p.wordOfYear || `Your ${year}`}</T>
        <T color={c.soft}>{done ? `${done.toLocaleString()} ${done === 1 ? 'action' : 'actions'} completed since January. ${daysBetween(day, `${year}-12-31`)} days of ${year} are still ahead.` : 'Every action you complete adds to this page.'}</T>
        {p.promise ? <T>{p.promise}</T> : null}
      </View>
      {!all.length ? <Empty title="Your story starts with one goal" body="Add something you want to do or reach." action="Add a goal" onAction={() => router.push('/goal/new')} /> : null}
      {results.length ? <Section title="On the way"><Panel>{results.map(({ f, o }, i) => <Press key={f.goal.id} label={`${f.goal.title}, ${o.percent}%`} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: f.goal.id } })} style={{ paddingVertical: space.m, gap: space.s, borderBottomWidth: i === results.length - 1 ? 0 : 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', gap: space.m, alignItems: 'center' }}><Icon name={icon(f.goal.category_id).icon} color={icon(f.goal.category_id).iconColor} /><T style={{ flex: 1 }}>{f.goal.title}</T><T v="strong">{o.percent}%</T></View><Bar percent={o.percent} label={f.goal.title} /></Press>)}</Panel></Section> : null}
      {runs.length ? <Section title="Steady habits"><Panel>{runs.map(({ f, s }, i) => <Row key={f.goal.id} {...icon(f.goal.category_id)} title={f.goal.title} detail={`Best run ${s.best} ${s.unit}s`} right={<T v="strong">{s.current} {s.unit}{s.current === 1 ? '' : 's'}</T>} last={i === runs.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: f.goal.id } })} />)}</Panel></Section> : null}
      {all.length ? <Section title="Reached">{reached.length ? <Panel>{reached.map((f, i) => <Row key={f.goal.id} {...icon(f.goal.category_id)} title={f.goal.title} detail={format(f.goal.achieved_on!, { month: 'long', day: 'numeric', year: 'numeric' })} last={i === reached.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: f.goal.id } })} />)}</Panel> : <T color={c.soft}>Goals you reach are kept here, and each one lights a window.</T>}</Section> : null}
      <Button title="Open insights" icon="chart" kind="quiet" onPress={() => router.push('/insights')} />
    </Screen>
  );
}
