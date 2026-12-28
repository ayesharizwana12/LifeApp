import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setPreferences, usePreferences } from '@/data/records';
import { surahInfo, surahText } from '@/content/quran';
import { Arabic } from '@/features/Ayah';
import { space, useTheme } from '@/theme';
import { Button, Empty, IconButton, Screen, T, useToast } from '@/ui';

export default function Reader() {
  const { surah } = useLocalSearchParams<{ surah: string }>();
  const n = Number(surah);
  if (!Number.isInteger(n) || n < 1 || n > 114) return <Screen back><Empty title="There is no such surah" body="Surahs are numbered from 1 to 114." /></Screen>;
  return <Surah key={n} n={n} />;
}
function Surah({ n }: { n: number }) {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const inset = useSafeAreaInsets();
  const { ayah } = useLocalSearchParams<{ ayah?: string }>();
  const { quran } = usePreferences();
  const info = surahInfo(n);
  const text = useMemo(() => surahText(n), [n]);
  const list = useRef<FlatList<string>>(null);
  const start = Math.max(0, Math.min(info.ayat, Number(ayah) || 1) - 1);
  useEffect(() => { if (!start) return; const t = setTimeout(() => list.current?.scrollToIndex({ index: start, animated: false }), 60); return () => clearTimeout(t); }, [start]);
  const size = (d: number) => setPreferences({ quran: { ...quran, arabicSize: Math.max(22, Math.min(44, quran.arabicSize + d)) } });
  const mark = (a: number) => {
    const key = `${n}:${a}`, on = quran.bookmarks.includes(key), before = quran.bookmarks;
    setPreferences({ quran: { ...quran, bookmarks: on ? before.filter(b => b !== key) : [...before, key] } });
    toast(on ? 'Bookmark removed' : `Ayah ${a} is bookmarked`);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: inset.top, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.s, borderBottomWidth: 1, borderColor: c.line, width: '100%', maxWidth: 680, alignSelf: 'center' }}>
        <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/quran'))} />
        <View style={{ flex: 1 }}><T v="strong" center role="heading">{info.name}</T></View>
        <Button title="A−" kind="plain" onPress={() => size(-3)} style={{ paddingHorizontal: space.s }} /><Button title="A+" kind="plain" onPress={() => size(3)} style={{ paddingHorizontal: space.s }} />
      </View>
      <FlatList ref={list} data={text.arabic} keyExtractor={(_, i) => String(i)} initialNumToRender={Math.min(30, start + 8)} windowSize={9}
        onScrollToIndexFailed={e => { list.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: false }); setTimeout(() => list.current?.scrollToIndex({ index: e.index, animated: false }), 120); }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: inset.bottom + space.xxl, width: '100%', maxWidth: 680, alignSelf: 'center' }}
        ListHeaderComponent={<View style={{ paddingVertical: space.xl, gap: space.s, alignItems: 'center' }}><T color={c.soft}>{info.english}, {info.ayat} ayat, {info.place}</T>{text.bismillah ? <Arabic size={quran.arabicSize} center>{text.bismillah}</Arabic> : null}</View>}
        ListFooterComponent={<View style={{ flexDirection: 'row', gap: space.m, paddingTop: space.xl }}>{n > 1 ? <Button title={surahInfo(n - 1).name} icon="back" kind="quiet" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/quran/[surah]', params: { surah: n - 1 } })} /> : null}{n < 114 ? <Button title={surahInfo(n + 1).name} kind="quiet" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/quran/[surah]', params: { surah: n + 1 } })} /> : null}</View>}
        renderItem={({ item, index }) => {
          const on = quran.bookmarks.includes(`${n}:${index + 1}`);
          return (
            <View style={{ paddingVertical: space.l, borderBottomWidth: 1, borderColor: c.line, gap: space.s }}>
              <Arabic size={quran.arabicSize} number={index + 1}>{item}</Arabic>
              <View style={{ flexDirection: 'row', gap: space.m, alignItems: 'flex-start' }}>
                <T color={c.soft} style={{ paddingTop: 10, minWidth: 22 }}>{index + 1}</T><T style={{ flex: 1, paddingTop: 10 }}>{text.translation[index]}</T>
                <IconButton icon="bookmark" label={`${on ? 'Remove bookmark from' : 'Bookmark'} ayah ${index + 1}`} selected={on} color={on ? c.accent : c.soft} onPress={() => mark(index + 1)} />
              </View>
            </View>);
        }} />
    </View>
  );
}
