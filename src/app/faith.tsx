import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { logPrayer, logPrayers, openQuest } from '@/data/actions';
import { usePreferences, useTable } from '@/data/records';
import { surahInfo } from '@/content/quran';
import { addDays, format } from '@/domain/dates';
import { clock, nextPrayer, prayerTimes, worshipNames, worshipState, type WorshipState } from '@/domain/prayer';
import { pathwayById } from '@/domain/quran';
import { PRAYERS, type Worship } from '@/domain/types';
import { useToday } from '@/features/useDay';
import { space, useTheme } from '@/theme';
import { Button, Choices, Icon, IconButton, Panel, Press, Row, Screen, Section, T, useHaptic, useToast } from '@/ui';

const words: Record<WorshipState, string> = { completed: 'Completed', excused: 'Excused', not_applicable: 'Not applicable', pending: 'Not logged yet', not_logged: 'Nothing recorded' };

export default function Faith() {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const haptic = useHaptic();
  const today = useToday();
  const { faith, quran } = usePreferences();
  const logs = useTable('prayer_logs');
  useTable('quran_sessions');
  const [day, setDay] = useState(today);
  const [open, setOpen] = useState<Worship | null>(null);
  const find = (d: string, p: Worship) => logs.find(l => l.local_date === d && l.prayer === p);
  const times = prayerTimes(faith, day);
  const next = times && day === today ? nextPrayer(times, new Date()) : null;
  const excused = PRAYERS.every(p => find(day, p)?.status === 'excused');
  const quest = openQuest(today);
  const flip = (p: Worship) => { const on = find(day, p)?.status === 'completed'; haptic(on ? 'tap' : 'done'); toast(`${worshipNames[p]} is ${on ? 'not logged' : 'logged'}`, logPrayer(day, p, on ? null : 'completed')); };
  const line = (p: Worship, last: boolean, time?: Date) => {
    const state = worshipState(find(day, p), day, today), on = state === 'completed';
    return (
      <View key={p} style={{ borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 }}>
          <Press role="checkbox" checked={on} label={`${worshipNames[p]}, ${words[state]}`} onPress={() => flip(p)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, justifyContent: 'flex-start' }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: on || p === next ? c.accent : c.line, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={16} color={c.onAccent} /> : state === 'excused' || state === 'not_applicable' ? <Icon name="rest" size={14} color={c.soft} /> : null}</View>
            <View style={{ flex: 1 }}><T>{worshipNames[p]}</T><T v="small" color={c.soft}>{p === next && state === 'pending' ? 'Next' : words[state]}</T></View>
            {time ? <T color={c.soft}>{clock(time, faith.place!.timeZone)}</T> : null}
          </Press>
          <IconButton icon={open === p ? 'close' : 'more'} label={`More for ${worshipNames[p]}`} onPress={() => setOpen(open === p ? null : p)} color={c.soft} />
        </View>
        {open === p ? <View style={{ paddingBottom: space.l }}><Choices value={(find(day, p)?.status ?? 'none') as string} onChange={v => { toast(`${worshipNames[p]} is updated`, logPrayer(day, p, v === 'none' ? null : (v as 'completed'))); setOpen(null); }} options={[{ value: 'completed', label: 'Completed' }, { value: 'excused', label: 'Excused' }, { value: 'not_applicable', label: 'Not applicable' }, { value: 'none', label: 'Clear' }]} /></View> : null}
      </View>);
  };
  return (
    <Screen back title="Faith" right={<IconButton icon="gear" label="Faith settings" onPress={() => router.push('/settings/faith')} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="back" label="Previous day" onPress={() => setDay(addDays(day, -1))} />
        <T v="heading" role="status">{day === today ? 'Today' : format(day, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
        {day < today ? <IconButton icon="next" label="Next day" onPress={() => setDay(addDays(day, 1))} /> : <View style={{ width: 44 }} />}
      </View>
      <View style={{ gap: space.m }}>
        <Panel>{PRAYERS.map((p, i) => line(p, i === 4, times?.[p]))}</Panel>
        {times ? <T v="small" color={c.soft}>{`Calculated for ${faith.place!.name}. Mosques may differ by a few minutes, and you can adjust each time in settings.`}</T> : <Button title="Set a city to see prayer times" kind="quiet" onPress={() => router.push('/settings/faith')} />}
        <Button title={excused ? 'Open this day again' : 'Mark this day as excused'} icon="rest" kind="plain" onPress={() => toast(excused ? 'The day is open again' : 'The day is marked as excused', logPrayers(day, PRAYERS, excused ? null : 'excused'))} />
      </View>
      {faith.extras.length ? <Section title="Also today"><Panel>{faith.extras.map((p, i, l) => line(p, i === l.length - 1))}</Panel></Section> : null}
      {quran.enabled ? <Section title="Quran"><Panel>
        <Row icon="book" title="Today's quest" detail={quest ? `${surahInfo(quest.surah).name}, ${quest.completed_at ? 'finished' : 'in progress'}` : pathwayById(quran.pathway).name} onPress={() => router.push('/quran/quest')} />
        <Row icon="bookmark" title="Read and learn" detail="All 114 surahs, bookmarks and pathways" last onPress={() => router.push('/quran')} />
      </Panel></Section> : null}
      <Section title="The last two weeks">
        <View style={{ gap: 6 }} role="img" aria-label="Record of the last fourteen days. Filled means completed, dashed means excused, empty means nothing was recorded.">
          {PRAYERS.map(p => <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T v="small" color={c.soft} style={{ width: 62 }}>{worshipNames[p]}</T>{Array.from({ length: 14 }, (_, i) => { const s = find(addDays(today, i - 13), p)?.status; return <View key={i} style={{ flex: 1, aspectRatio: 1, borderRadius: 99, borderWidth: 1.5, borderColor: s === 'completed' ? c.accent : c.line, borderStyle: s === 'excused' || s === 'not_applicable' ? 'dashed' : 'solid', backgroundColor: s === 'completed' ? c.accent : 'transparent' }} />; })}</View>)}
        </View>
        <T v="small" color={c.soft}>An empty circle only means nothing was recorded. Use the arrows above to fill in an earlier day.</T>
      </Section>
      <View style={{ flexDirection: 'row', gap: space.s }}><Icon name="lock" size={18} color={c.soft} /><T v="small" color={c.soft} style={{ flex: 1 }}>Only you can see this. It is never scored, compared or shown in a circle.</T></View>
    </Screen>
  );
}
