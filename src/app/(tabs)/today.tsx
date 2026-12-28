import { useRouter } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { completeAll, openQuest } from '@/data/actions';
import { setPreferences, usePreferences, useRecords, useTable } from '@/data/records';
import { syncNow } from '@/data/session';
import { useCircles, useMyChallenges } from '@/data/social';
import { surahInfo } from '@/content/quran';
import { readAvatar } from '@/domain/avatar';
import { format } from '@/domain/dates';
import { pathwayById, planPassage, startPlace } from '@/domain/quran';
import type { Preferences } from '@/domain/types';
import { ActionRow } from '@/features/ActionRow';
import { PrayerStrip } from '@/features/PrayerStrip';
import { timesOfDay, useCategories, useDay, useToday, type Action } from '@/features/useDay';
import { AvatarBust } from '@/scene/Avatar';
import { Scene } from '@/scene/Scene';
import { radius, space, swatch, useTheme } from '@/theme';
import { Button, Empty, Icon, IconButton, KeyNote, Panel, Press, Row, Screen, Section, SyncNote, T, Tabs, useToast } from '@/ui';

const views: { value: Preferences['todayView']; label: string }[] = [{ value: 'timeline', label: 'Time' }, { value: 'category', label: 'Area' }, { value: 'priority', label: 'Priority' }, { value: 'checklist', label: 'List' }];

export default function Today() {
  const { c, phase } = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const p = usePreferences();
  const day = useToday();
  const { actions, done, total, lit } = useDay(day);
  const [busy, setBusy] = useState(false);
  const hello = phase === 'dawn' ? 'Good morning' : phase === 'day' ? (new Date().getHours() < 12 ? 'Good morning' : 'Good afternoon') : phase === 'dusk' ? 'Good evening' : 'A quiet night';
  const onSky = phase === 'night' || phase === 'dusk' ? '#FFFFFF' : '#14272B';
  const summary = total === 0 ? 'Nothing is planned yet' : done === total ? 'Everything you planned is done' : `${done} of ${total} done`;

  const widgets: Record<string, ReactNode> = {
    worship: p.faith.enabled ? <PrayerStrip key="worship" day={day} /> : null,
    quran: p.quran.enabled ? <QuestCard key="quran" day={day} /> : null,
    actions: <Actions key="actions" actions={actions} day={day} />,
    circles: <CircleNews key="circles" />,
  };
  const order = [...new Set([...p.todayOrder, ...Object.keys(widgets)])].filter(k => k in widgets && !p.todayHidden.includes(k));
  return (
    <View style={{ flex: 1 }}>
      <Screen refresh={{ busy, run: () => { setBusy(true); void syncNow().finally(() => setBusy(false)); } }} header={
        <Scene lit={lit} height={300 + inset.top}>
          <View style={{ position: 'absolute', left: 20, right: 20, top: inset.top + space.m }}>
            <T v="label" color={onSky}>{format(day, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
            <T v="title" color={onSky} style={{ maxWidth: 300 }}>{hello}{p.name ? `, ${p.name}` : ''}</T>
          </View>
          <Press onPress={() => router.push('/settings/avatar')} label="Edit your avatar" style={{ position: 'absolute', left: 16, bottom: 0 }}><AvatarBust a={readAvatar(p.avatar)} size={112} label="Your avatar" /></Press>
        </Scene>}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: -space.s }}>
          <T v="heading" style={{ flex: 1 }} role="status">{summary}</T>
          <IconButton icon="chart" label="Insights" onPress={() => router.push('/insights')} color={c.soft} />
          <IconButton icon="gear" label="Arrange Today" onPress={() => router.push('/settings/today')} color={c.soft} />
        </View>
        <SyncNote /><KeyNote />
        {order.map(k => widgets[k])}
        <View style={{ height: 40 }} />
      </Screen>
      <Press onPress={() => router.push('/goal/new')} label="Add a goal, habit or task" style={{ position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: radius.round, backgroundColor: c.accent, alignItems: 'center' }}><Icon name="plus" size={26} color={c.onAccent} /></Press>
    </View>
  );
}

function Actions({ actions, day }: { actions: Action[]; day: string }) {
  const { c, dark } = useTheme();
  const { todayView: view } = usePreferences();
  const router = useRouter();
  const toast = useToast();
  const categories = useCategories();
  const routines = useTable('routines');
  const byId = useMemo(() => new Map(categories.map(x => [x.id, x])), [categories]);
  const color = (a: Action) => swatch(byId.get(a.f.goal.category_id ?? '')?.color ?? 'slate', dark);
  if (!actions.length) return <Empty title="Plan your first action" body="Add a habit, a task or a result you want to reach. One is enough to begin." action="Add something" onAction={() => router.push('/goal/new')} />;

  type Group = { key: string; name: string; items: Action[]; batch?: boolean };
  let groups: Group[];
  if (view === 'category') groups = [...categories.map(x => ({ key: x.id, name: x.name, items: actions.filter(a => a.f.goal.category_id === x.id) })), { key: 'none', name: 'No area', items: actions.filter(a => !byId.has(a.f.goal.category_id ?? '')) }];
  else if (view === 'priority') groups = [{ key: 'p', name: 'First', items: actions.filter(a => a.f.goal.is_priority || a.overdue) }, { key: 'o', name: 'Then', items: actions.filter(a => !a.f.goal.is_priority && !a.overdue) }];
  else if (view === 'checklist') groups = [{ key: 'all', name: '', items: [...actions].sort((a, b) => Number(a.result.state === 'done') - Number(b.result.state === 'done')) }];
  else groups = timesOfDay.flatMap((t): Group[] => [
    ...routines.filter(r => r.time_of_day === t.id).sort((a, b) => a.sort - b.sort).map(r => ({ key: r.id, name: r.name, items: actions.filter(a => a.f.goal.routine_id === r.id), batch: true })),
    { key: t.id, name: t.name, items: actions.filter(a => a.f.goal.time_of_day === t.id && !routines.some(r => r.id === a.f.goal.routine_id)) },
  ]);
  return (
    <View style={{ gap: space.l }}>
      <Tabs value={view} options={views} onChange={todayView => setPreferences({ todayView })} />
      {groups.filter(g => g.items.length).map(g => {
        const open = g.items.filter(a => a.result.state !== 'done' && a.result.state !== 'excused');
        const rows = <Panel style={{ paddingLeft: 6, paddingRight: 6, overflow: 'hidden' }}>{g.items.map((a, i) => <ActionRow key={a.f.goal.id} a={a} day={day} color={color(a)} last={i === g.items.length - 1} compact={view === 'checklist'} />)}</Panel>;
        return g.name ? <Section key={g.key} title={g.name} action={g.batch && open.length > 1 ? 'Finish all' : undefined} onAction={() => toast(`${g.name} is done`, completeAll(open.map(a => a.f.goal), day))}>{rows}</Section> : <View key={g.key}>{rows}</View>;
      })}
      <Press onPress={() => router.push('/routines')} label="Edit routines"><View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}><Icon name="repeat" size={18} color={c.accent} /><T v="label" color={c.accent}>Edit routines</T></View></Press>
    </View>
  );
}

function QuestCard({ day }: { day: string }) {
  const { c } = useTheme();
  const router = useRouter();
  const { quran } = usePreferences();
  useTable('quran_sessions'); // redraw when a session changes
  const s = openQuest(day);
  const path = pathwayById(quran.pathway);
  const next = planPassage(path, quran.place[path.id] ?? startPlace(path), quran.minutes);
  const at = s ? { surah: s.surah, from: s.from_ayah, to: s.to_ayah } : next;
  const finished = !!s?.completed_at;
  return (
    <Panel style={{ paddingVertical: space.l, gap: space.m, backgroundColor: c.tint, borderColor: c.tint }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <View style={{ flex: 1 }}>
          <T v="heading">Today&apos;s Quran quest</T>
          <T color={c.soft}>{surahInfo(at.surah).name}, {at.from === at.to ? `ayah ${at.from}` : `ayat ${at.from} to ${at.to}`}</T>
        </View>
        <IconButton icon="book" label="Open Quran" onPress={() => router.push('/quran')} color={c.accent} />
      </View>
      <Button title={finished ? 'Read it again' : s?.done_steps.length ? 'Continue' : `Begin, about ${quran.minutes} minutes`} icon={finished ? 'check' : undefined} kind={finished ? 'plain' : 'primary'} onPress={() => router.push('/quran/quest')} />
    </Panel>
  );
}

function CircleNews() {
  const router = useRouter();
  const account = useRecords(s => s.mode === 'account');
  const circles = useCircles();
  const challenges = useMyChallenges();
  if (!account || !circles.data?.length) return null;
  return (
    <Section title="Your circles" action="See all" onAction={() => router.push('/circles')}>
      <Panel>
        {(challenges.data ?? []).map(ch => <Row key={ch.id} icon="flag" title={ch.title} detail={`Together ${ch.group_total.toLocaleString()} of ${ch.group_target.toLocaleString()} ${ch.unit}`} onPress={() => router.push({ pathname: '/circle/[id]', params: { id: ch.circle_id, tab: 'challenges' } })} />)}
        {circles.data.slice(0, 3).map((x, i, l) => <Row key={x.id} icon="people" title={x.name} detail={x.latest ? `${x.latest.author}: ${x.latest.text}` : 'No posts yet'} last={i === l.length - 1} onPress={() => router.push({ pathname: '/circle/[id]', params: { id: x.id } })} />)}
      </Panel>
    </Section>
  );
}
