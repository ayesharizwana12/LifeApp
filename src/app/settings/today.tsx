import { View } from 'react-native';
import { setPreferences, usePreferences } from '@/data/records';
import { useTheme } from '@/theme';
import { Choices, IconButton, Panel, Screen, Section, T, Toggle } from '@/ui';

const names: Record<string, string> = { worship: 'Salah', quran: 'Quran quest', actions: 'Goals and habits', circles: 'Your circles' };
export default function ArrangeToday() {
  const { c } = useTheme();
  const p = usePreferences();
  const order = [...new Set([...p.todayOrder.filter(k => k in names), ...Object.keys(names)])];
  const move = (i: number, by: number) => { const o = [...order]; [o[i], o[i + by]] = [o[i + by]!, o[i]!]; setPreferences({ todayOrder: o }); };
  return (
    <Screen back title="Arrange Today">
      <Choices label="Group goals by" value={p.todayView} onChange={todayView => setPreferences({ todayView })} options={[{ value: 'timeline', label: 'Time of day' }, { value: 'category', label: 'Area' }, { value: 'priority', label: 'Priority' }, { value: 'checklist', label: 'One list' }]} />
      <Section title="Sections"><Panel>{order.map((k, i) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: i === order.length - 1 ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1 }}><Toggle label={names[k]!} value={!p.todayHidden.includes(k)} onChange={on => setPreferences({ todayHidden: on ? p.todayHidden.filter(x => x !== k) : [...p.todayHidden, k] })} /></View>
        {i ? <IconButton icon="up" label={`Move ${names[k]} up`} onPress={() => move(i, -1)} color={c.soft} /> : <View style={{ width: 44 }} />}{i < order.length - 1 ? <IconButton icon="down" label={`Move ${names[k]} down`} onPress={() => move(i, 1)} color={c.soft} /> : <View style={{ width: 44 }} />}</View>)}</Panel>
        <T v="small" color={c.soft}>Hiding a section keeps everything in it.</T></Section>
    </Screen>
  );
}
