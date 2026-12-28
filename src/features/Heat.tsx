import { View } from 'react-native';
import { addDays, format, weekday, weekStart, type Day } from '@/domain/dates';
import { dayResult, type GoalFacts } from '@/domain/tracking';
import { mix, space, useTheme } from '@/theme';
import { T } from '@/ui';

/** Weeks as columns, Monday at the top. A blank day is simply blank. */
export function Heat({ day, weeks = 16, level, describe }: { day: Day; weeks?: number; level: (d: Day) => number | null; describe: string }) {
  const { c } = useTheme();
  const start = addDays(weekStart(day), -(weeks - 1) * 7);
  return (
    <View role="img" aria-label={describe} accessibilityLabel={describe} style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: weeks }, (_, w) => (
          <View key={w} style={{ flex: 1, gap: 3 }}>
            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(start, w * 7 + i), v = d > day ? null : level(d);
              return <View key={i} style={{ aspectRatio: 1, borderRadius: 4, backgroundColor: d > day ? 'transparent' : v ? mix(c.sunken, c.lamp, 0.3 + v * 0.7) : c.sunken, borderWidth: d === day ? 1.5 : 0, borderColor: c.ink }} />;
            })}
          </View>))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs }}><T v="small" color={c.soft}>{format(start, { month: 'short', day: 'numeric' })}</T><T v="small" color={c.soft}>Today</T></View>
    </View>
  );
}
export const goalLevel = (f: GoalFacts) => (d: Day) => { const r = dayResult(f, d); return r.state === 'done' ? 1 : r.value > 0 ? (r.value / r.target) * 0.7 : null; };
export { weekday };
