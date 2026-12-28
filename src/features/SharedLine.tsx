import { View } from 'react-native';
import type { SharedProgress } from '@/domain/sharing';
import { space, useTheme } from '@/theme';
import { Bar, T } from '@/ui';

export function SharedLine({ s, who, last }: { s: SharedProgress; who?: string; last?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingVertical: space.m, gap: 6, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
      <T>{who ? `${who}: ` : ''}{s.title}</T>
      {s.percent != null ? <Bar percent={s.percent} label={s.title} /> : null}
      <T v="small" color={c.soft}>{[s.percent != null ? `${s.percent}%` : null, s.detail, s.milestone].filter(Boolean).join(', ')}</T>
    </View>
  );
}
