import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { excuse, logValue, reschedule, toggle } from '@/data/actions';
import { addDays, type Day } from '@/domain/dates';
import { describeRecurrence, revisionOn } from '@/domain/tracking';
import { fonts, radius, space, useTheme } from '@/theme';
import { Button, Chip, Icon, Press, T, useHaptic, useToast, Wrap } from '@/ui';
import type { Action } from './useDay';

export const amount = (n: number, unit: string | null) => `${n.toLocaleString()}${unit ? ` ${unit}` : ''}`;

export function ActionRow({ a, day, color, last, compact }: { a: Action; day: Day; color: string; last?: boolean; compact?: boolean }) {
  const { c, reduced } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const haptic = useHaptic();
  const [open, setOpen] = useState(false);
  const swipe = useRef<SwipeableMethods>(null);
  const { goal } = a.f;
  const rev = revisionOn(a.f.revisions, day)!;
  const done = a.result.state === 'done', excused = a.result.state === 'excused', numeric = goal.tracking !== 'check';
  const pop = useSharedValue(1);
  useEffect(() => { if (done && !reduced) pop.value = withSequence(withTiming(1.18, { duration: 110 }), withTiming(1, { duration: 140 })); }, [done, pop, reduced]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  const tap = () => { haptic(done ? 'tap' : 'done'); const undo = toggle(goal, day); toast(done ? `${goal.title} is open again` : `${goal.title} is done`, undo); };
  const rest = () => { haptic(); const undo = excuse(goal, day); toast(excused ? `${goal.title} is back on today` : `${goal.title} is excused today. Your streak is safe.`, undo); };
  const facts = [
    excused ? 'Excused today' : null,
    numeric ? `${amount(a.result.value, null)} of ${amount(a.result.target, rev.unit)}` : null,
    a.week ? (a.week.met && !done ? 'Enough for this week' : `${a.week.done} of ${a.week.target} this week`) : a.overdue && rev.recurrence.type === 'once' ? 'From an earlier day' : goal.kind === 'habit' && rev.recurrence.type !== 'daily' ? describeRecurrence(rev.recurrence) : null,
    a.streak.current > 1 ? `${a.streak.current} ${a.streak.unit}s running` : null,
  ].filter(Boolean).join(', ');

  const row = (
    <View style={{ backgroundColor: c.surface, borderBottomWidth: last && !open ? 0 : 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: compact ? 52 : 64 }}>
        <Press role="checkbox" checked={done ? true : a.result.state === 'partial' ? 'mixed' : false} label={goal.title} hint={facts} onPress={tap} testID={`tick-${goal.title}`} style={{ width: 44, height: 44, alignItems: 'center' }}>
          <Animated.View style={[{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: done ? c.lamp : excused ? c.line : color, backgroundColor: done ? c.lamp : 'transparent', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, popStyle]}>
            {!done && a.result.value > 0 ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${(a.result.value / a.result.target) * 100}%`, backgroundColor: c.lamp, opacity: 0.45 }} /> : null}
            {done ? <Icon name="check" size={18} color="#1B1408" /> : excused ? <Icon name="rest" size={16} color={c.soft} /> : null}
          </Animated.View>
        </Press>
        <Press onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })} label={`Open ${goal.title}`} style={{ flex: 1, paddingVertical: 8 }}>
          <T color={excused ? c.soft : c.ink}>{goal.title}</T>
          {!compact && facts ? <T v="small" color={c.soft}>{facts}</T> : null}
        </Press>
        {goal.is_priority && !compact ? <Icon name="flag" size={16} color={c.accent} /> : null}
        <Press onPress={() => setOpen(!open)} expanded={open} label={`More for ${goal.title}`} style={{ width: 44, height: 44, alignItems: 'center' }}><Icon name={numeric && !done ? 'plus' : 'more'} color={c.soft} /></Press>
      </View>
      {open ? (
        <View style={{ paddingBottom: space.l, paddingLeft: 56, gap: space.m }}>
          {numeric ? <LogAmount unit={rev.unit} suggestions={suggest(a.result.target)} onLog={v => { haptic('done'); toast(`Added ${amount(v, rev.unit)}`, logValue(goal, day, v)); setOpen(false); }} /> : null}
          <Wrap>
            {!done ? <Chip role="checkbox" label={excused ? 'Not excused' : 'Excuse today'} icon="rest" selected={excused} onPress={() => { rest(); setOpen(false); }} /> : null}
            {goal.kind === 'task' && !done ? <Chip role="checkbox" label="Move to tomorrow" icon="next" selected={false} onPress={() => { toast(`${goal.title} moved to tomorrow`, reschedule(goal, addDays(day, 1))); setOpen(false); }} /> : null}
          </Wrap>
        </View>
      ) : null}
    </View>
  );
  if (compact) return row;
  return (
    <Swipeable ref={swipe} friction={2} leftThreshold={64} rightThreshold={64} renderLeftActions={() => <Reveal text={done ? 'Reopen' : 'Done'} />} renderRightActions={() => <Reveal text={excused ? 'Not excused' : 'Excuse'} end />}
      onSwipeableOpen={dir => { swipe.current?.close(); if (String(dir) === 'right') tap(); else if (!done) rest(); }}>
      {row}
    </Swipeable>
  );
}
function Reveal({ text, end }: { text: string; end?: boolean }) {
  const { c } = useTheme();
  return <View style={{ backgroundColor: c.tint, justifyContent: 'center', paddingHorizontal: space.l, alignItems: end ? 'flex-end' : 'flex-start' }}><T v="label" color={c.accent}>{text}</T></View>;
}
const suggest = (target: number) => [...new Set([Math.max(1, Math.round(target / 4)), Math.max(1, Math.round(target / 2)), target])].filter(n => n <= target);

export function LogAmount({ unit, suggestions, onLog }: { unit: string | null; suggestions: number[]; onLog: (v: number) => void }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const n = Number(text.replace(',', '.'));
  const ok = text.trim() !== '' && Number.isFinite(n) && n !== 0 && Math.abs(n) < 1e9;
  return (
    <View style={{ gap: space.s }}>
      {suggestions.length ? <Wrap>{suggestions.map(s => <Chip key={s} role="checkbox" label={`+${s.toLocaleString()}`} selected={false} onPress={() => onLog(s)} />)}</Wrap> : null}
      <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
        <TextInput value={text} onChangeText={setText} keyboardType="decimal-pad" accessibilityLabel={`Amount${unit ? ` in ${unit}` : ''}`} placeholder={suggestions.length ? 'Other' : 'Amount'} placeholderTextColor={c.soft} onSubmitEditing={() => { if (ok) onLog(Math.round(n * 100) / 100); }}
          style={{ flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: radius.control, paddingHorizontal: 14, color: c.ink, fontFamily: fonts.body, fontSize: 16, backgroundColor: c.bg }} />
        {unit ? <T color={c.soft}>{unit}</T> : null}
        <Button title="Add" kind="quiet" disabled={!ok} onPress={() => onLog(Math.round(n * 100) / 100)} />
      </View>
    </View>
  );
}
