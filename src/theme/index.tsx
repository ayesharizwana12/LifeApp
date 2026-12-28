import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { usePreferences } from '@/data/records';
import { colorsFor, phaseOf, seasonalTheme, themes, type Colors, type Phase, type Theme } from './tokens';

interface Value { c: Colors; dark: boolean; theme: Theme; reduced: boolean; phase: Phase }
const Ctx = createContext<Value>({ c: themes.becoming.light, dark: false, theme: themes.becoming, reduced: false, phase: 'day' });
export const useTheme = () => useContext(Ctx);

export function AppTheme({ children }: { children: ReactNode }) {
  const p = usePreferences();
  const scheme = useColorScheme();
  const [systemReduced, setSystemReduced] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    const t = setInterval(() => setNow(new Date()), 5 * 60_000);
    return () => { sub.remove(); clearInterval(t); };
  }, []);
  const dark = p.appearance === 'dark' || (p.appearance === 'system' && scheme === 'dark');
  const reduced = p.motion === 'reduced' || (p.motion === 'system' && systemReduced);
  const theme = themes[p.followSeasons ? seasonalTheme(now.getMonth() + 1) : p.theme] ?? themes.becoming;
  const phase = phaseOf(now.getHours());
  const value = useMemo(() => ({ c: colorsFor(theme, dark, p.accent), dark, theme, reduced, phase }), [theme, dark, p.accent, reduced, phase]);
  useEffect(() => { void SystemUI.setBackgroundColorAsync(value.c.bg).catch(() => {}); }, [value.c.bg]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export * from './tokens';
