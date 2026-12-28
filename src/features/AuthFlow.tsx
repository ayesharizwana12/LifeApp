import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import { brand } from '@/config/brand';
import { server } from '@/config/env';
import { needsInstall } from '@/data/install';
import { continueOnDevice, eraseDevice, joinWithCode, returnWithKey } from '@/data/session';
import { cleanCode, KEY_LENGTH } from '@/domain/codes';
import { Scene } from '@/scene/Scene';
import { space, useTheme } from '@/theme';
import { Button, Confirm, Failure, Field, Panel, Press, Row, Screen, T } from '@/ui';

type Mode = 'start' | 'join' | 'back';
type Values = { name: string; code: string; key: string };
const schemas = {
  start: z.object({}),
  join: z.object({ code: z.string().refine(s => cleanCode(s).length === 10, 'A code has 10 letters and numbers'), name: z.string().trim().min(1, 'Enter a name your family will know').max(40, 'Use 40 characters or fewer') }),
  back: z.object({ key: z.string().refine(s => cleanCode(s).length === KEY_LENGTH, `A key has ${KEY_LENGTH} letters and numbers`) }),
} as const;

/**
 * Joining with a code and coming back with a key. `guest` is set when someone already uses the app on this device,
 * `signedOut` when this phone lost its connection to the account whose data it shows.
 */
export function AuthFlow({ guest, signedOut }: { guest?: boolean; signedOut?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>(signedOut ? 'back' : 'start');
  const [error, setError] = useState<string | null>(null);
  const [install, setInstall] = useState(() => !guest && !signedOut && needsInstall());
  const { control, handleSubmit, getValues, formState: { isSubmitting } } = useForm<Values>({
    defaultValues: { name: '', code: '', key: '' },
    resolver: ((v: Values, x: unknown, o: never) => zodResolver(schemas[mode] as unknown as z.ZodType<Values, Values>)(v, x, o)) as never,
  });
  const go = (m: Mode) => { setError(null); setMode(m); };
  const done = () => (guest || signedOut ? router.dismissTo('/today') : router.replace('/'));
  const submit = handleSubmit(async () => {
    setError(null);
    const v = getValues();
    try {
      if (mode === 'join') await joinWithCode(v.name.trim(), v.code); else await returnWithKey(v.key);
      done();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  });
  const field = (key: keyof Values, label: string, props: object = {}) => (
    <Controller control={control} name={key} render={({ field: f, fieldState }) => <Field label={label} value={f.value} onChangeText={f.onChange} onBlur={f.onBlur} error={fieldState.error?.message} onSubmitEditing={() => void submit()} {...props} />} />
  );
  const typed = { autoCapitalize: 'characters', autoCorrect: false, autoComplete: 'off', spellCheck: false, maxLength: 60 };
  const [title, body] = install ? [`Put ${brand.name} on your Home Screen`, 'On an iPhone, do this before you enter a code. The app then opens full screen, works offline and keeps its own data.']
    : mode === 'join' ? ['Join with a code', 'Type the code you were sent and the name your family knows you by. You need no email or password.']
    : mode === 'back' ? [signedOut ? 'Connect this phone again' : 'Welcome back', signedOut ? 'This phone was signed out of your account. Nothing on it is lost. Enter your key to continue.' : 'Enter the key you saved when you joined.']
    : guest ? ['Join your family', 'You are using the app on this device only.'] : [brand.name, brand.line];
  return (
    <Screen back={guest || signedOut} header={guest || signedOut ? undefined : <Scene height={mode === 'start' && !install ? 400 : 200} lit={mode === 'start' ? 5 : 2}><View style={{ height: inset.top }} /></Scene>}>
      <View style={{ gap: space.s }}><T v="hero">{title}</T><T color={c.soft}>{body}</T></View>
      {install ? (
        <View style={{ gap: space.l }}>
          <Panel>
            <Row title="1. Tap Share in Safari" detail="The square with an arrow pointing up. If you do not see it, tap the three dots first." />
            <Row title="2. Tap Add to Home Screen" detail="Scroll down in the list to find it, then tap Add." />
            <Row title={`3. Open ${brand.name} from your Home Screen`} detail="Enter your code or your key there." last />
          </Panel>
          <Button title="Continue in the browser" kind="plain" onPress={() => setInstall(false)} />
        </View>
      ) : mode === 'start' ? (
        <View style={{ gap: space.m }}>
          {server ? <><Button title="Join with a code" onPress={() => go('join')} /><Button title="I have a key" kind="quiet" onPress={() => go('back')} /></> : null}
          {guest ? <><T v="small" color={c.soft}>{server ? 'With a code, everything you tracked here comes with you. A key opens the account you already have instead.' : 'This copy is not connected to a server, so circles are switched off.'}</T>
            <Confirm title="Erase this device" body="Every goal, entry and setting on this device is deleted. There is no other copy." action="Erase" onConfirm={() => void eraseDevice().then(() => router.replace('/'))} /></> : <>
          <Button title={server ? 'Try it on this phone only' : 'Start on this device'} kind={server ? 'plain' : 'primary'} onPress={() => void continueOnDevice().then(done)} />
          <T v="small" color={c.soft} center>{server ? 'You can join later and keep what you tracked.' : 'This copy is not connected to a server, so circles are switched off. What you track stays on this device.'}</T></>}
        </View>
      ) : (
        <View style={{ gap: space.l }}>
          {mode === 'join' ? <>{field('code', 'Code', { ...typed, help: 'Capitals and dashes do not matter.' })}{field('name', 'Name', { autoComplete: 'name', maxLength: 40, help: 'People in your circles see this name.' })}</> : field('key', 'Your key', { ...typed, help: 'Capitals and dashes do not matter.' })}
          {error ? <Failure message={error} /> : null}
          <Button title={mode === 'join' ? 'Join' : 'Open my account'} onPress={() => void submit()} busy={isSubmitting} />
          {mode === 'back' ? <T v="small" color={c.soft}>{'Lost your key? If another phone still has your account open, make a new key there under Me. Otherwise ask the person who runs your family\'s server.'}</T> : null}
          {signedOut ? null : <Press onPress={() => go('start')} label="Back"><T v="label" color={c.soft} center>Back</T></Press>}
        </View>
      )}
    </Screen>
  );
}
