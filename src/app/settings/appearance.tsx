import { View } from 'react-native';
import { setPreferences, usePreferences } from '@/data/records';
import { ThemePicker } from '@/features/ThemePicker';
import { space, swatches, useTheme } from '@/theme';
import { Choices, Icon, Press, Screen, Section, T, Toggle, Wrap } from '@/ui';

const names: Record<string, string> = { garnet: 'Garnet', rose: 'Rose', coral: 'Coral', amber: 'Amber', moss: 'Moss', emerald: 'Emerald', sky: 'Sky', slate: 'Slate', violet: 'Violet' };
export default function Appearance() {
  const { c, dark } = useTheme();
  const p = usePreferences();
  return (
    <Screen back title="Appearance">
      <Choices label="Light or dark" value={p.appearance} onChange={appearance => setPreferences({ appearance })} options={[{ value: 'system', label: 'Like my phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      <Section title="Theme"><Toggle label="Change with the seasons" help="Winter, spring, summer and autumn in the northern hemisphere." value={p.followSeasons} onChange={followSeasons => setPreferences({ followSeasons })} />{p.followSeasons ? null : <ThemePicker value={p.theme} onChange={theme => setPreferences({ theme })} />}</Section>
      <View style={{ gap: space.s }} role="radiogroup" aria-label="Accent colour"><T v="label">Accent colour</T>
        <Wrap>{[null, ...Object.keys(swatches)].map(k => { const on = p.accent === k; return <Press key={k ?? 'theme'} role="radio" checked={on} label={k ? names[k] : 'From the theme'} onPress={() => setPreferences({ accent: k })} style={{ minWidth: 48, height: 48, borderRadius: 24, alignItems: 'center', borderWidth: 2.5, borderColor: on ? c.ink : 'transparent' }}>{k ? <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: swatches[k]![dark ? 1 : 0], alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={18} color={c.onAccent} /> : null}</View> : <T v="label" style={{ paddingHorizontal: 14 }}>From the theme</T>}</Press>; })}</Wrap></View>
      <Choices label="Movement" value={p.motion} onChange={motion => setPreferences({ motion })} options={[{ value: 'system', label: 'Like my phone' }, { value: 'reduced', label: 'Less' }, { value: 'full', label: 'Full' }]} />
      <Toggle label="Vibration" help="A small tap when you complete something." value={p.haptics} onChange={haptics => setPreferences({ haptics })} />
    </Screen>
  );
}
