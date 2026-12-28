import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addDays } from '@/domain/dates';
import { consistency, describeRecurrence, outcome, revisionOn, type GoalFacts } from '@/domain/tracking';
import type { Horizon } from '@/domain/types';
import { amount } from '@/features/ActionRow';
import { useCategories, useFacts, useToday } from '@/features/useDay';
import { space, swatch, useTheme } from '@/theme';
import { Bar, Empty, Icon, IconButton, Panel, Press, Screen, Section, T, Tabs } from '@/ui';

type View_ = 'area' | 'plan' | 'done';
const horizons: { id: Horizon; name: string }[] = [{ id: 'life', name: 'Life vision' }, { id: 'year', name: 'This year' }, { id: 'quarter', name: 'This quarter' }, { id: 'month', name: 'This month' }, { id: 'week', name: 'This week' }, { id: 'none', name: 'Ongoing' }];

export default function Goals() {
  const { c, dark } = useTheme();
  const router = useRouter();
  const day = useToday();
  const all = useFacts();
  const categories = useCategories();
  const [view, setView] = useState<View_>('area');
  const active = all.filter(f => !f.goal.archived_at && !(f.goal.kind !== 'habit' && f.goal.achieved_on));
  const past = all.filter(f => f.goal.archived_at || (f.goal.kind !== 'habit' && f.goal.achieved_on));
  const kids = useMemo(() => { const m = new Map<string, GoalFacts[]>(); for (const f of active) if (f.goal.parent_id) m.set(f.goal.parent_id, [...(m.get(f.goal.parent_id) ?? []), f]); return m; }, [active]);
  const ids = new Set(active.map(f => f.goal.id));

  const line = (f: GoalFacts, depth: number, last: boolean) => {
    const { goal } = f, rev = revisionOn(f.revisions, day);
    const cat = categories.find(x => x.id === goal.category_id);
    const o = goal.kind === 'outcome' ? outcome(f, day) : null;
    const con = goal.kind === 'habit' ? consistency(f, addDays(day, -29), day, day) : null;
    const detail = o ? `${amount(o.value, null)} of ${amount(o.target, o.unit)}` : goal.kind === 'task' ? (rev?.recurrence.type === 'once' ? 'To do' : 'No date yet') : `${rev ? describeRecurrence(rev.recurrence) : ''}${con?.percent != null ? `, kept ${con.percent}%` : ''}`;
    return (
      <Press key={goal.id} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })} label={`${goal.title}, ${detail}`} style={{ minHeight: 60, paddingVertical: space.m, paddingLeft: depth * 22, borderBottomWidth: last ? 0 : 1, borderColor: c.line, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Icon name={cat?.icon ?? 'target'} color={swatch(cat?.color ?? 'slate', dark)} />
          <View style={{ flex: 1 }}><T>{goal.title}</T><T v="small" color={c.soft}>{detail}</T></View>
          <Icon name="next" size={18} color={c.soft} />
        </View>
        {o ? <View style={{ paddingLeft: 34 }}><Bar percent={o.percent} label={goal.title} /></View> : null}
      </Press>
    );
  };
  const tree = (f: GoalFacts, depth: number): [GoalFacts, number][] => [[f, depth], ...(depth < 6 ? (kids.get(f.goal.id) ?? []).flatMap(k => tree(k, depth + 1)) : [])];
  const list = (items: [GoalFacts, number][]) => <Panel>{items.map(([f, d], i) => line(f, d, i === items.length - 1))}</Panel>;

  return (
    <Screen title="Goals" right={<IconButton icon="plus" label="Add a goal" onPress={() => router.push('/goal/new')} color={c.accent} />}>
      <Tabs value={view} onChange={setView} options={[{ value: 'area', label: 'By area' }, { value: 'plan', label: 'Big picture' }, { value: 'done', label: 'Finished' }]} />
      {view !== 'done' && !active.length ? <Empty title="No goals yet" body="A goal can be a habit you repeat, a task you do once, or a result you want to reach." action="Add your first goal" onAction={() => router.push('/goal/new')} /> : null}
      {view === 'area' ? [...categories.filter(x => !x.archived_at), null].map(cat => {
        const items = active.filter(f => (cat ? f.goal.category_id === cat.id : !categories.some(x => x.id === f.goal.category_id && !x.archived_at)));
        return items.length ? <Section key={cat?.id ?? 'none'} title={cat?.name ?? 'No area'} action="Add" onAction={() => router.push({ pathname: '/goal/new', params: cat ? { category: cat.id } : {} })}>{list(items.map(f => [f, 0]))}</Section> : null;
      }) : null}
      {view === 'plan' ? horizons.map(h => {
        const roots = active.filter(f => f.goal.horizon === h.id && !(f.goal.parent_id && ids.has(f.goal.parent_id)));
        return roots.length ? <Section key={h.id} title={h.name}>{list(roots.flatMap(f => tree(f, 0)))}</Section> : null;
      }) : null}
      {view === 'done' ? past.length ? list(past.map(f => [f, 0])) : <Empty title="Nothing finished yet" body="Reached goals, completed tasks and archived habits are kept here with their history." /> : null}
    </Screen>
  );
}
