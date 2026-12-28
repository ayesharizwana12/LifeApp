import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { usePreferences, useRecords } from '@/data/records';
import { readAvatar } from '@/domain/avatar';
import { AvatarBust } from '@/scene/Avatar';
import { space, useTheme } from '@/theme';
import { KeyNote, Panel, Row, Screen, Section, SyncNote, T } from '@/ui';

export default function Me() {
  const { c, theme } = useTheme();
  const router = useRouter();
  const p = usePreferences();
  const { mode, sync } = useRecords();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.l }}>
        <AvatarBust a={readAvatar(p.avatar)} size={112} label="Your avatar" />
        <View style={{ flex: 1, paddingBottom: space.m }}><T v="hero">{p.name || 'You'}</T><T color={c.soft}>{mode === 'guest' ? 'On this device only' : sync === 'synced' ? 'Everything is saved to your account' : sync === 'offline' ? 'Offline' : 'Saving to your account'}</T></View>
      </View>
      <SyncNote /><KeyNote />
      {p.wordOfYear || p.promise ? <View style={{ gap: space.xs, borderLeftWidth: 2, borderColor: c.lamp, paddingLeft: space.l }}>{p.wordOfYear ? <T v="title">{p.wordOfYear}</T> : null}{p.promise ? <T>{p.promise}</T> : null}</View> : null}
      <Section title="You"><Panel>
        <Row icon="person" title={mode === 'guest' ? 'Join your family' : 'Name, promise and key'} detail={mode === 'guest' ? 'Enter a code or your key' : p.keySaved ? null : 'Save your key so you can get back in'} onPress={() => router.push('/settings/profile')} />
        <Row icon="brush" title="Avatar" onPress={() => router.push('/settings/avatar')} last />
      </Panel></Section>
      <Section title="Your app"><Panel>
        <Row icon="eye" title="Appearance" detail={theme.name} onPress={() => router.push('/settings/appearance')} />
        <Row icon="sun" title="Arrange Today" onPress={() => router.push('/settings/today')} />
        <Row icon="leaf" title="Areas of life" onPress={() => router.push('/settings/categories')} />
        <Row icon="repeat" title="Routines" onPress={() => router.push('/routines')} />
        <Row icon="crescent" title="Faith and prayer times" onPress={() => router.push('/settings/faith')} last />
      </Panel></Section>
      <Section title="Trust"><Panel>
        <Row icon="lock" title="Privacy and your data" onPress={() => router.push('/settings/privacy')} />
        <Row icon="book" title="Sources and licences" onPress={() => router.push('/settings/sources')} last />
      </Panel></Section>
    </Screen>
  );
}
