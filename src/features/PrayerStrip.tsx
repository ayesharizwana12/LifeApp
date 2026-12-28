import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { logPrayer, logPrayers } from '@/data/actions';
import { usePreferences, useTable } from '@/data/records';
import type { Day } from '@/domain/dates';
import { clock, nextPrayer, prayerTimes, worshipNames } from '@/domain/prayer';
import { PRAYERS } from '@/domain/types';
import { radius, space, useTheme } from '@/theme';
import { Icon, Panel, Press, Section, T, useHaptic, useToast } from '@/ui';

/** Five prayers, one tap each. No score, no streak, no colour for something not recorded. */
export function PrayerStrip({ day }: { day: Day }) {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const haptic = useHaptic();
  const { faith } = usePreferences();
  const logs = useTable('prayer_logs').filter(l => l.local_date === day);
  const times = prayerTimes(faith, day);
  const next = times ? nextPrayer(times, new Date()) : null;
  const resting = PRAYERS.every(p => logs.some(l => l.prayer === p && l.status === 'excused'));
  return (
    <Section title="Salah" action="Open" onAction={() => router.push('/faith')}>
      <Panel style={{ paddingHorizontal: space.s, paddingVertical: space.m }}>
        {resting ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.s }}><Icon name="rest" color={c.soft} /><T style={{ flex: 1 }}>Today is marked as excused.</T><Press label="Change" onPress={() => toast('Today is open again', logPrayers(day, PRAYERS, null))}><T v="label" color={c.accent}>Change</T></Press></View>
        ) : (
          <View style={{ flexDirection: 'row' }}>
            {PRAYERS.map(p => {
              const log = logs.find(l => l.prayer === p), on = log?.status === 'completed', other = log && !on;
              return (
                <Press key={p} role="checkbox" checked={on} testID={`prayer-${p}`} label={`${worshipNames[p]}${times ? `, ${clock(times[p], faith.place!.timeZone)}` : ''}${other ? ', excused' : ''}`}
                  onPress={() => { haptic(on ? 'tap' : 'done'); toast(on ? `${worshipNames[p]} is not logged` : `${worshipNames[p]} is logged`, logPrayer(day, p, on ? null : 'completed')); }}
                  style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4 }}>
                  <View style={{ width: 38, height: 38, borderRadius: radius.round, borderWidth: 2, borderColor: on ? c.accent : p === next ? c.accent : c.line, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={18} color={c.onAccent} /> : other ? <Icon name="rest" size={16} color={c.soft} /> : null}</View>
                  <T v="label" style={{ fontSize: 13 }}>{worshipNames[p]}</T>
                  {times ? <T v="small" color={c.soft} style={{ fontSize: 12, lineHeight: 15 }}>{clock(times[p], faith.place!.timeZone).replace(/\s?[ap]\.?m\.?$/i, '')}</T> : null}
                </Press>
              );
            })}
          </View>
        )}
      </Panel>
      {!times ? <Press onPress={() => router.push('/settings/faith')} label="Set a city to see prayer times"><T v="label" color={c.accent}>Set a city to see prayer times</T></Press> : null}
    </Section>
  );
}
