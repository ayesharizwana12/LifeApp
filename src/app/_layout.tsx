import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Marcellus_400Regular } from '@expo-google-fonts/marcellus/400Regular';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { usePreferences, useRecords } from '@/data/records';
import { start } from '@/data/session';
import { SaveKey } from '@/features/SaveKey';
import { AppTheme, useTheme } from '@/theme';
import { ToastHost } from '@/ui';

// The Quranic text is written for these King Fahd Complex fonts. Another Arabic font draws some of its vowel marks wrongly.
const hafs = require('../../assets/fonts/UthmanicHafs_V22.ttf') as number;
const hafsImala = require('../../assets/fonts/UthmanicHafs_2011.otf') as number;
void SplashScreen.preventAutoHideAsync();
const queries = new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } });

export default function Root() {
  const [fonts, fontError] = useFonts({ UthmanicHafs: hafs, UthmanicHafsImala: hafsImala, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Marcellus_400Regular });
  const [failed, setFailed] = useState<string | null>(null);
  const mode = useRecords(s => s.mode);
  useEffect(() => { start().catch((e: unknown) => setFailed(e instanceof Error ? e.message : String(e))); }, []);
  const ready = (fonts || !!fontError) && (mode !== 'loading' || !!failed);
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  if (failed) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text style={{ fontSize: 17 }}>The app could not open its storage on this device. Close it and open it again. If that does not help, restart the phone.{'\n\n'}{failed}</Text></View>;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queries}>
          <AppTheme><ToastHost><Navigator /></ToastHost></AppTheme>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Navigator() {
  const { c, dark, reduced } = useTheme();
  const mode = useRecords(s => s.mode);
  const onboarded = usePreferences().onboarded;
  const user = useRecords(s => s.userId);
  // Cached circle data belongs to one person and must not outlive their session.
  useEffect(() => () => queries.clear(), [user]);
  const inside = mode === 'guest' || mode === 'account';
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: reduced ? 'none' : 'default' }}>
        <Stack.Protected guard={!inside} redirectTo="/">
          <Stack.Screen name="welcome" />
        </Stack.Protected>
        <Stack.Protected guard={inside && !onboarded} redirectTo="/">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={inside && onboarded} redirectTo="/">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="goal/new" /><Stack.Screen name="goal/[id]" /><Stack.Screen name="goal/edit" /><Stack.Screen name="goal/share" />
          <Stack.Screen name="routines" /><Stack.Screen name="insights" /><Stack.Screen name="faith" />
          <Stack.Screen name="quran/index" /><Stack.Screen name="quran/[surah]" /><Stack.Screen name="quran/quest" />
          <Stack.Screen name="circle/new" /><Stack.Screen name="circle/join" /><Stack.Screen name="circle/[id]" /><Stack.Screen name="circle/manage" />
          <Stack.Screen name="post/[id]" /><Stack.Screen name="challenge/new" />
          <Stack.Screen name="settings/appearance" /><Stack.Screen name="settings/avatar" /><Stack.Screen name="settings/categories" /><Stack.Screen name="settings/today" /><Stack.Screen name="settings/privacy" /><Stack.Screen name="settings/faith" /><Stack.Screen name="settings/profile" /><Stack.Screen name="settings/sources" />
        </Stack.Protected>
      </Stack>
      <SaveKey />
    </>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text style={{ fontSize: 22 }}>This screen stopped working</Text>
      <Text style={{ fontSize: 16 }}>Your saved data is safe. {error.message}</Text>
      <Text role="button" onPress={() => void retry()} style={{ fontSize: 17, textDecorationLine: 'underline' }}>Open it again</Text>
    </View>
  );
}
