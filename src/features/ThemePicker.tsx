import { View } from 'react-native';
import { Scene } from '@/scene/Scene';
import { radius, space, themeList, useTheme } from '@/theme';
import type { ThemeId } from '@/domain/types';
import { Press, T, Wrap } from '@/ui';

export function ThemePicker({ value, onChange }: { value: ThemeId; onChange: (id: ThemeId) => void }) {
  const { c } = useTheme();
  return (
    <View role="radiogroup" aria-label="Theme">
      <Wrap gap={space.m}>
        {themeList.map(t => (
          <Press key={t.id} role="radio" checked={t.id === value} label={`${t.name}. ${t.mood}`} onPress={() => onChange(t.id)} style={{ width: '47%', flexGrow: 1, justifyContent: 'flex-start' }}>
            <View style={{ borderRadius: radius.control, overflow: 'hidden', borderWidth: 3, borderColor: t.id === value ? c.accent : 'transparent' }}><Scene theme={t} phase={t.id === 'ramadan' ? 'night' : 'dusk'} lit={4} height={104} still /></View>
            <T v="strong" style={{ marginTop: 6 }}>{t.name}</T><T v="small" color={c.soft}>{t.mood}</T>
          </Press>
        ))}
      </Wrap>
    </View>
  );
}
