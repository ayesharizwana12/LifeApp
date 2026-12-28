import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useTheme } from '@/theme';
import { Icon } from '@/ui';

const tabs = [['today', 'Today', 'sun'], ['goals', 'Goals', 'target'], ['circles', 'Circles', 'people'], ['journey', 'Journey', 'path'], ['me', 'Me', 'person']] as const;
/** Five tabs. The sixth experience, Insights, opens from Journey, Today and each goal. */
export default function TabLayout() {
  const { c } = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.soft, tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 62 + inset.bottom, paddingTop: 4 }, tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 }, sceneStyle: { backgroundColor: c.bg } }}>
      {tabs.map(([name, title, icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={String(color)} /> }} />)}
    </Tabs>
  );
}
