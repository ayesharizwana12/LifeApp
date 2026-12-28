import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Modal, Share, View } from 'react-native';
import { brand } from '@/config/brand';
import { canShare } from '@/data/install';
import { keepKey, useFreshKey } from '@/data/session';
import { groupCode } from '@/domain/codes';
import { radius, space, useTheme } from '@/theme';
import { Button, Screen, T, Toggle } from '@/ui';

/** Covers the app after joining or making a new key, because this is the only time the key can be seen. */
export function SaveKey() {
  const { key } = useFreshKey();
  return <Modal visible={!!key} animationType="none" onRequestClose={() => {}}>{key ? <Card key={key} text={groupCode(key)} /> : null}</Modal>;
}
function Card({ text }: { text: string }) {
  const { c } = useTheme();
  const { circle, waiting } = useFreshKey();
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  return (
    <Screen footer={<Button title="Continue" disabled={!saved} onPress={keepKey} />}>
      <View style={{ gap: space.s }}>
        <T v="hero">Save your key</T>
        {circle ? <T>{waiting ? `You have asked to join ${circle}. Someone who looks after it has to let you in, and you can use everything else while you wait.` : `You are in ${circle}.`}</T> : null}
        <T color={c.soft}>There is no password. This key is how you get back in if you lose or change your phone, or delete the app. It is shown only now.</T>
      </View>
      <View style={{ backgroundColor: c.tint, borderRadius: radius.panel, padding: space.xl }}><T v="title" center selectable testID="key">{text.slice(0, 12)}{'\n'}{text.slice(12)}</T></View>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <Button title={copied ?? 'Copy key'} kind="quiet" style={{ flex: 1 }} onPress={() => void Clipboard.setStringAsync(text).then(() => setCopied('Copied'), () => setCopied('Select it above'))} />
        {canShare ? <Button title="Send to myself" kind="quiet" style={{ flex: 1 }} onPress={() => void Share.share({ message: `My ${brand.name} key: ${text}` }).catch(() => {})} /> : null}
      </View>
      <T color={c.soft}>Your Notes app is a good place. Anyone who has this key can open your account, so do not share it, even with family.</T>
      <Toggle label="I saved my key outside this app" value={saved} onChange={setSaved} />
    </Screen>
  );
}
