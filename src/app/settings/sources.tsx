import { Linking, View } from 'react-native';
import { sources } from '@/content/quran';
import { space, useTheme } from '@/theme';
import { Press, Screen, Section, T } from '@/ui';

export default function Sources() {
  const { c } = useTheme();
  return (
    <Screen back title="Sources and licences">
      {Object.values(sources).map(s => <View key={s.title} style={{ gap: space.xs }}><T v="heading">{s.title}</T><T>{s.by}</T><T v="small" color={c.soft}>{s.note}</T><Press role="link" label={`Open ${s.url}`} onPress={() => void Linking.openURL(s.url)}><T v="label" color={c.accent}>{s.url.replace('https://', '')}</T></Press></View>)}
      <Section title="Prayer times"><T>Calculated on this device with the open-source Adhan library (MIT licence).</T></Section>
      <Section title="Typefaces"><T>Quranic text is set in KFGQPC HAFS Uthmanic Script, by the King Fahd Glorious Quran Printing Complex, used unchanged. Marcellus and Figtree are under the SIL Open Font License.</T></Section>
      <Section title="What is not here"><T color={c.soft}>There is no tafsir, hadith, recitation audio or word-by-word meaning in this version, because none has been licensed or reviewed yet. No Quranic text, translation or explanation in the app was written by an AI.</T></Section>
    </Screen>
  );
}
