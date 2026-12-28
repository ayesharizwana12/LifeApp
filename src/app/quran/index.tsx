import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { openQuest } from '@/data/actions';
import { setPreferences, usePreferences, useTable } from '@/data/records';
import { surahInfo, surahs } from '@/content/quran';
import { ayatRead, pathwayById, pathways, planPassage, plannedPathways, startPlace } from '@/domain/quran';
import { useToday } from '@/features/useDay';
import { fonts, space, useTheme } from '@/theme';
import { Button, Choices, Empty, Field, Icon, Panel, Press, Row, Screen, Section, T, Tabs } from '@/ui';

export default function Quran() {
  const { c } = useTheme();
  const router = useRouter();
  const day = useToday();
  const { quran } = usePreferences();
  const sessions = useTable('quran_sessions');
  const [tab, setTab] = useState<'learn' | 'read' | 'saved'>('learn');
  const [find, setFind] = useState('');
  const read = useMemo(() => ayatRead(sessions), [sessions]);
  const ayat = [...read.values()].reduce((s, x) => s + x.size, 0);
  const finished = sessions.filter(s => s.completed_at);
  const path = pathwayById(quran.pathway), quest = openQuest(day);
  const at = quest ? { surah: quest.surah, from: quest.from_ayah, to: quest.to_ayah } : planPassage(path, quran.place[path.id] ?? startPlace(path), quran.minutes);
  const reflections = finished.filter(s => s.reflection).sort((a, b) => b.local_date.localeCompare(a.local_date));
  const q = find.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const list = surahs.filter(s => !q || String(s.n) === q || `${s.name}${s.english}`.toLowerCase().replace(/[^a-z0-9]/g, '').includes(q));
  const set = (p: Partial<typeof quran>) => setPreferences({ quran: { ...quran, ...p } });
  return (
    <Screen back title="Quran">
      <Tabs value={tab} onChange={setTab} options={[{ value: 'learn', label: 'Learn' }, { value: 'read', label: 'Read' }, { value: 'saved', label: 'Saved' }]} />
      {tab === 'learn' ? <>
        <View style={{ gap: space.m }}>
          <T v="title">{surahInfo(at.surah).name}, {at.from === at.to ? `ayah ${at.from}` : `ayat ${at.from} to ${at.to}`}</T>
          <T color={c.soft}>{path.name}. {quest?.completed_at ? 'You finished this today.' : 'This is your next passage.'}</T>
          <Button title={quest?.completed_at ? 'Read it again' : quest?.done_steps.length ? 'Continue' : 'Begin'} onPress={() => router.push('/quran/quest')} />
        </View>
        <Section title="Your learning"><Panel>
          <Row title="Sessions finished" right={<T v="strong">{finished.length}</T>} />
          <Row title="Ayat read in quests" right={<T v="strong">{ayat} of 6,236</T>} />
          <Row title="Surahs read in full" right={<T v="strong">{[...read].filter(([n, s]) => s.size === surahInfo(n).ayat).length} of 114</T>} last />
        </Panel></Section>
        <Section title="Pathway">
          <Panel>{pathways.map((p, i) => <Press key={p.id} role="radio" checked={p.id === path.id} label={`${p.name}. ${p.about}`} onPress={() => set({ pathway: p.id })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, borderBottomWidth: i === pathways.length - 1 ? 0 : 1, borderColor: c.line }}>
            <View style={{ flex: 1 }}><T>{p.name}</T><T v="small" color={c.soft}>{p.about}</T></View>{p.id === path.id ? <Icon name="check" color={c.accent} /> : <View style={{ width: 22 }} />}</Press>)}</Panel>
          <T v="small" color={c.soft}>Each pathway remembers where you were.</T>
        </Section>
        <Choices label="Time for each session" value={String(quran.minutes)} onChange={v => set({ minutes: Number(v) })} options={[5, 10, 15, 30].map(m => ({ value: String(m), label: `${m} minutes` }))} />
        <Section title="Not available yet"><T color={c.soft}>These need verified material that this app does not have, so they stay closed rather than filled with something unchecked.</T><Panel>{plannedPathways.map((p, i, l) => <Row key={p.name} icon="lock" title={p.name} detail={`Needs ${p.needs}`} last={i === l.length - 1} />)}</Panel></Section>
        <Press label="About the text and translation" onPress={() => router.push('/settings/sources')}><T v="label" color={c.accent}>About the text and translation</T></Press>
      </> : null}
      {tab === 'read' ? <>
        <Field label="Find a surah" value={find} onChangeText={setFind} placeholder="Name or number" autoCorrect={false} />
        {list.length ? <Panel>{list.map((s, i) => <Press key={s.n} label={`Surah ${s.n}, ${s.name}, ${s.english}, ${s.ayat} ayat`} onPress={() => router.push({ pathname: '/quran/[surah]', params: { surah: s.n } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderColor: c.line }}>
          <T color={c.soft} style={{ width: 32 }}>{s.n}</T><View style={{ flex: 1 }}><T>{s.name}</T><T v="small" color={c.soft}>{s.english}, {s.ayat} ayat</T></View><T style={{ fontFamily: fonts.arabic, fontSize: 21, lineHeight: 42 }}>{s.arabic}</T></Press>)}</Panel> : <Empty title="No surah found" body="Try part of the name, or a number from 1 to 114." />}
      </> : null}
      {tab === 'saved' ? <>
        <Section title="Bookmarks">{quran.bookmarks.length ? <Panel>{quran.bookmarks.map((b, i, l) => { const [s, a] = b.split(':').map(Number) as [number, number]; return <Row key={b} icon="bookmark" title={`${surahInfo(s).name}, ayah ${a}`} last={i === l.length - 1} onPress={() => router.push({ pathname: '/quran/[surah]', params: { surah: s, ayah: a } })} />; })}</Panel> : <T color={c.soft}>Tap the bookmark beside an ayah while reading to keep it here.</T>}</Section>
        <Section title="Reflections">{reflections.length ? reflections.map(s => <View key={s.id} style={{ gap: space.xs, borderLeftWidth: 2, borderColor: c.lamp, paddingLeft: space.m, marginBottom: space.m }}><T v="small" color={c.soft}>{surahInfo(s.surah).name} {s.from_ayah} to {s.to_ayah}, {s.local_date}</T><T>{s.reflection}</T></View>) : <T color={c.soft}>What you write at the end of a quest is kept here, private to you.</T>}</Section>
      </> : null}
    </Screen>
  );
}
