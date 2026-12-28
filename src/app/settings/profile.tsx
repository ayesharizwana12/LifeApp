import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { deleteAccount, replaceKey, signOut } from '@/data/session';
import { setPreferences, usePreferences, useRecords } from '@/data/records';
import { AuthFlow } from '@/features/AuthFlow';
import { space, useTheme } from '@/theme';
import { Button, Confirm, Failure, Field, Screen, Section, T, useToast } from '@/ui';

export default function Profile() {
  const guest = useRecords(s => s.mode === 'guest');
  const signedOut = useRecords(s => s.mode === 'account' && s.sync === 'sign_in_needed');
  return guest ? <AuthFlow guest /> : signedOut ? <AuthFlow signedOut /> : <Account />;
}
function Account() {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const p = usePreferences();
  const [name, setName] = useState(p.name);
  const [word, setWord] = useState(p.wordOfYear);
  const [promise, setPromise] = useState(p.promise);
  const [unsaved, setUnsaved] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = (f: () => Promise<unknown>) => { setBusy(true); setError(null); f().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e))).finally(() => setBusy(false)); };
  const leave = (force: boolean) => run(async () => { const n = await signOut(force); if (n) setUnsaved(n); else router.replace('/'); });
  const changed = name.trim() !== p.name || word.trim() !== p.wordOfYear || promise.trim() !== p.promise;
  return (
    <Screen back title="You and your key">
      <Field label="Name" value={name} onChangeText={setName} maxLength={40} help="People in your circles see this name." error={name.trim() ? undefined : 'Enter a name'} />
      <Field label="Word of the year" value={word} onChangeText={setWord} maxLength={24} help="Private to you." />
      <Field label="A promise to yourself" value={promise} onChangeText={setPromise} maxLength={200} multiline help="Private to you." />
      {changed ? <Button title="Save" disabled={!name.trim()} onPress={() => { setPreferences({ name: name.trim(), wordOfYear: word.trim(), promise: promise.trim() }); toast('Saved'); }} /> : null}
      {error ? <Failure message={error} /> : null}
      <Section title="Your key">
        <T color={c.soft}>{p.keySaved ? 'Your key is the only way back in if you lose or change your phone, or sign out. The app does not keep a copy, so if yours is gone, make a new one now.' : 'You have not saved a key yet. Without one you can not get back in if you lose this phone or delete the app.'}</T>
        {p.keySaved ? <Confirm title="Make a new key" body="Your old key stops working, and any other phone that uses your account is signed out." action="Make it" busy={busy} onConfirm={() => run(replaceKey)} /> : <Button title="Make a key" busy={busy} onPress={() => run(replaceKey)} />}
      </Section>
      <Section title="Leave">
        {unsaved ? <View style={{ gap: space.m }}><Failure message={`${unsaved === 1 ? '1 change has' : `${unsaved} changes have`} not reached your account yet. If you sign out now they are lost.`} /><Button title="Stay signed in" onPress={() => setUnsaved(0)} /><Button title="Sign out and lose them" kind="danger" busy={busy} onPress={() => leave(true)} /></View>
          : <View style={{ gap: space.m }}>{p.keySaved ? <Confirm title="Sign out" body="Your data is removed from this phone and stays on the server. You need your key to come back. Do you have it?" action="Sign out" busy={busy} onConfirm={() => leave(false)} /> : <T v="small" color={c.soft}>To sign out, save a key first.</T>}
            <Confirm title="Delete account" body="Your goals, history, Salah and Quran records, posts and comments are deleted for good, here and on the server. Circles you own pass to another member, or are deleted if you are the only one. You can export your data first under Privacy." action="Delete for good" busy={busy} onConfirm={() => run(async () => { await deleteAccount(); router.replace('/'); })} /></View>}
      </Section>
    </Screen>
  );
}
